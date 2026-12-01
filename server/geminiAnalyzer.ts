import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { AIAnalysisResult, IncidentReport, LegalDocument } from '../src/types';
import { matchRelevantLegalDocs } from '../src/utils/caseLogic';
import { resolveSafeUploadPath } from './storage';

const DISCLAIMER_TEXT =
  "Ushbu AI tahlili yakuniy huquqiy xulosa emas, balki mas'ul tergovchi ko'rib chiqishi uchun dastlabki ma'lumotdir.";

export async function analyzeIncidentWithGemini(
  incident: IncidentReport,
  legalDocs: LegalDocument[]
): Promise<AIAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      "GEMINI_API_KEY sozlanmagan. AI tahlilchi ishlashi uchun Settings > Secrets bo'limidan GEMINI_API_KEY ni kiriting."
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const relevantDocs = matchRelevantLegalDocs(
    legalDocs,
    `${incident.purpose} ${incident.description}`,
    5
  );

  const legalContextText = relevantDocs
    .map(
      (doc) =>
        `[${doc.codeType} | ${doc.articleRef}] ${doc.title}:\n${doc.content}`
    )
    .join('\n\n');

  const promptText = `
Siz O'zbekiston Respublikasi huquqni muhofaza qiluvchi organlari uchun dastlabki tahlil tayyorlovchi AI yuridik tahlilchisiz.
Sizga fuqaro tomonidan yuborilgan murojaat ma'lumotlari (va agar mavjud bo'lsa dumaloq video) hamda O'zbekiston Respublikasi qonunchilik bazasidan parchalar berilgan.

MUHIM QOIDA: Sizning xulosangiz yakuniy huquqiy qaror yoki ayblov EMAS, balki tergovchi ko'rib chiqishi uchun dastlabki ma'lumotdir. Barcha javoblarni aniq, rasmiy va tushunarli o'zbek tilida yozing.

MUROJAAT MA'LUMOTLARI:
- Ish raqami: ${incident.caseNumber}
- Arizachi: ${incident.applicantName} (${incident.phoneNumber})
- Telegram foydalanuvchi: ${incident.telegramUsername || 'Veb-portal orqali'}
- Til: ${incident.language}
- Hudud: ${incident.location.regionName}, ${incident.location.districtName}, ${incident.location.mfyName}
- GPS koordinatalar: ${incident.location.lat.toFixed(5)}, ${incident.location.lng.toFixed(5)}
- Arizachi ko'rsatgan maqsad: ${incident.purpose}
- Qo'shimcha tavsif: ${incident.description || 'Video murojaat ilova qilingan'}

O'ZBEKISTON RESPUBLIKASI QONUNCHILIK BAZASI (KONSTITUTSIYA VA KODEKSLAR):
${legalContextText}

Quyidagi 6 ta majburiy yo'nalish bo'yicha tuzilmali JSON tahlil qaytaring:
1. videoSummary: Video nima haqida ekani.
2. applicantProfile: Arizachi kimligi va hududiy ma'lumotlari.
3. applicationPurpose: Ariza yuborishdan maqsad nima ekani.
4. visualDetails: Videoda nimalar ko'rsatilgani (agar video biriktirilgan bo'lsa undagi tasvir va nutqni tahlil qiling; aks holda tavsif asosida yozing).
5. potentialOffense: Videoda qonunbuzarlik tasvirlangan bo'lsa, u ehtimol qaysi huquqbuzarlik yoki jinoyat turiga tegishli ekani.
6. legalLiability: Tegishli O'zbekiston Respublikasi qonunchiligida qanday javobgarlik yoki jazo nazarda tutilgani (moddalar bilan).
  `.trim();

  const textPromptPart = { text: promptText };
  const mediaParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  let mediaOmittedReason: string | null = null;

  if (incident.videoFilename) {
    const filePath = resolveSafeUploadPath(incident.videoFilename);
    if (filePath) {
      const stat = fs.statSync(filePath);
      if (stat.size > 0 && stat.size <= 8 * 1024 * 1024) {
        const videoBase64 = fs.readFileSync(filePath).toString('base64');
        mediaParts.push({
          inlineData: {
            mimeType: incident.videoMimeType || 'video/mp4',
            data: videoBase64,
          },
        });
      } else if (stat.size > 8 * 1024 * 1024) {
        mediaOmittedReason = `Media fayl hajmi (${(stat.size / (1024 * 1024)).toFixed(1)} MB) katta bo'lgani uchun dastlabki matnli huquqiy tahlil bajarildi; to'liq video tergovchi panelida ko'rish uchun saqlangan.`;
      }
    }
  }

  async function callWithParts(
    partsToUse: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>
  ): Promise<{ rawText: string; modelName: string }> {
    const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const genPromise = ai.models.generateContent({
            model: modelName,
            contents: { parts: partsToUse },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction:
                "Siz O'zbekiston Respublikasi Konstitutsiyasi va amaldagi kodekslariga tayanib dastlabki murojaat tahlilini tayyorlaysiz. Faqat JSON formatida javob bering.",
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  videoSummary: { type: Type.STRING },
                  applicantProfile: { type: Type.STRING },
                  applicationPurpose: { type: Type.STRING },
                  visualDetails: { type: Type.STRING },
                  potentialOffense: { type: Type.STRING },
                  legalLiability: { type: Type.STRING },
                  urgencyLevel: { type: Type.STRING },
                  citedArticles: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
              },
            },
          });

          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('ETIMEDOUT: Gemini javobi kechikdi')), 20000)
          );
          const resp = await Promise.race([genPromise, timeoutPromise]);
          return { rawText: (resp.text ?? '{}').trim(), modelName };
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient = /503|UNAVAILABLE|429|ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg);
          if (!isTransient) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('AI tahlil xizmati vaqtincha band.');
  }

  let result: { rawText: string; modelName: string };
  if (mediaParts.length > 0) {
    try {
      result = await callWithParts([...mediaParts, textPromptPart]);
    } catch {
      mediaOmittedReason =
        "Media faylni tezkor qayta ishlash vaqti tugagani sababli tavsif va qonunchilik bazasi asosida dastlabki tahlil tayyorlandi; asl video fayl panelda mavjud.";
      result = await callWithParts([textPromptPart]);
    }
  } else {
    result = await callWithParts([textPromptPart]);
  }

  const parsed = JSON.parse(result.rawText) as Partial<AIAnalysisResult>;
  const validUrgency = ['low', 'medium', 'high', 'critical'].includes(parsed.urgencyLevel || '')
    ? (parsed.urgencyLevel as AIAnalysisResult['urgencyLevel'])
    : 'medium';

  return {
    videoSummary: parsed.videoSummary || "Video mazmuni tahlil qilindi.",
    applicantProfile:
      parsed.applicantProfile ||
      `${incident.applicantName} (${incident.location.regionName}, ${incident.location.districtName})`,
    applicationPurpose: parsed.applicationPurpose || incident.purpose,
    visualDetails:
      parsed.visualDetails ||
      mediaOmittedReason ||
      incident.description ||
      "Video tasvir ma'lumotlari qayd etildi.",
    potentialOffense: parsed.potentialOffense || "Dastlabki tekshiruv talab etiladigan holat.",
    legalLiability:
      parsed.legalLiability || "Tegishli kodeks moddalari bo'yicha tergovchi tomonidan baholanadi.",
    urgencyLevel: validUrgency,
    citedArticles:
      Array.isArray(parsed.citedArticles) && parsed.citedArticles.length > 0
        ? parsed.citedArticles
        : relevantDocs.map((d) => d.articleRef),
    disclaimer: DISCLAIMER_TEXT,
    analyzedAt: new Date().toISOString(),
    modelName: result.modelName,
  };
}
