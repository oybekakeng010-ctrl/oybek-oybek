import { APPEAL_PURPOSES, UZBEKISTAN_REGIONS } from '../src/data/uzbekistanRegions';
import { BotLanguage, BotStatusInfo, IncidentReport } from '../src/types';
import { findDistrictCoordinates } from '../src/utils/caseLogic';
import { analyzeIncidentWithGemini } from './geminiAnalyzer';
import { generateCaseNumber, loadDb, saveDb, saveVideoBuffer } from './storage';

type BotStep =
  | 'language'
  | 'region'
  | 'district'
  | 'mfy'
  | 'location'
  | 'contact'
  | 'purpose'
  | 'video';

interface TelegramSession {
  chatId: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  step: BotStep;
  language: BotLanguage;
  regionId?: string;
  regionName?: string;
  districtName?: string;
  mfyName?: string;
  lat?: number;
  lng?: number;
  phoneNumber?: string;
  purpose?: string;
  lastIncidentId?: string;
  lastIncidentAt?: number;
}

const sessions = new Map<number, TelegramSession>();
let pollingActive = false;
let botUsername: string | null = null;
let lastError: string | null = null;
let lastUpdateId = 0;

function getToken(): string {
  return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
}

async function tgCall<T = unknown>(method: string, body?: Record<string, unknown>): Promise<T | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!json.ok) {
      lastError = json.description || `Telegram API error (${method})`;
      return null;
    }
    return json.result ?? null;
  } catch (err) {
    lastError = err instanceof Error ? err.message : `Telegram network error (${method})`;
    return null;
  }
}

function t(lang: BotLanguage, uz: string, ru: string, kaa: string): string {
  if (lang === 'ru') return ru;
  if (lang === 'kaa') return kaa;
  return uz;
}

function findNearestRegionAndDistrict(lat: number, lng: number): {
  regionId: string;
  regionName: string;
  districtName: string;
  mfyName: string;
} {
  let bestDistSq = Infinity;
  let best = {
    regionId: 'toshkent_sh',
    regionName: 'Toshkent shahri',
    districtName: 'Chilonzor tumani',
    mfyName: 'Chilonzor MFY',
  };

  for (const reg of UZBEKISTAN_REGIONS) {
    for (const d of reg.districts) {
      const dLat = d.lat - lat;
      const dLng = d.lng - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = {
          regionId: reg.id,
          regionName: reg.name,
          districtName: d.name,
          mfyName: d.mfys[0] || 'Markaziy MFY',
        };
      }
    }
  }
  return best;
}

async function sendLanguagePrompt(chatId: number) {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: "Assalomu alaykum! 911 Tezkor Murojaat Botiga xush kelibsiz.\nIltimos, muloqot tilini tanlang (yoki muammo matni, lokatsiya, rasm/video yuboring):\n\nЗдравствуйте! Выберите язык общения:\nSálem! Sóylesiw tilin tańlań:",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "O'zbekcha", callback_data: 'lang:uz' },
          { text: "Русский", callback_data: 'lang:ru' },
          { text: "Қарақалпақша", callback_data: 'lang:kaa' },
        ],
      ],
    },
  });
}

async function sendRegionPrompt(chatId: number, lang: BotLanguage) {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < UZBEKISTAN_REGIONS.length; i += 2) {
    const pair = UZBEKISTAN_REGIONS.slice(i, i + 2).map((r) => ({
      text: r.name,
      callback_data: `reg:${r.id}`,
    }));
    rows.push(pair);
  }
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      lang,
      "Hududingizni (viloyat / respublika) tanlang:",
      "Выберите ваш регион (область / республику):",
      "Aymaǵıńızdı (wálayat / respublika) tańlań:"
    ),
    reply_markup: { inline_keyboard: rows },
  });
}

async function sendDistrictPrompt(chatId: number, session: TelegramSession) {
  const region = UZBEKISTAN_REGIONS.find((r) => r.id === session.regionId);
  if (!region) return;
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < region.districts.length; i += 2) {
    const pair = region.districts.slice(i, i + 2).map((d, idx) => ({
      text: d.name,
      callback_data: `dist:${i + idx}`,
    }));
    rows.push(pair);
  }
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      session.language,
      `${region.name} — shahar yoki tumaningizni tanlang:`,
      `${region.name} — выберите город или район:`,
      `${region.name} — qala yamasa rayonıńızdı tańlań:`
    ),
    reply_markup: { inline_keyboard: rows },
  });
}

async function sendMfyPrompt(chatId: number, session: TelegramSession) {
  const region = UZBEKISTAN_REGIONS.find((r) => r.id === session.regionId);
  const district = region?.districts.find((d) => d.name === session.districtName);
  const mfys = district?.mfys || [];
  const visibleMfys = mfys.slice(0, 40);
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < visibleMfys.length; i += 2) {
    const pair = visibleMfys.slice(i, i + 2).map((m, idx) => ({
      text: m,
      callback_data: `mfy:${i + idx}`,
    }));
    rows.push(pair);
  }
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      session.language,
      `MFY (Mahalla) nomini tanlang (${mfys.length} ta) yoki xabar sifatida yozib yuboring:`,
      `Выберите МСГ (Махаллю) (${mfys.length}) или напишите название сообщением:`,
      `MPJ (Máhelle) atamasın tańlań (${mfys.length}) yamasa xabar etip jazıp jiberiń:`
    ),
    reply_markup: rows.length > 0 ? { inline_keyboard: rows } : undefined,
  });
}

async function sendLocationPrompt(chatId: number, lang: BotLanguage) {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      lang,
      "Turgan joyingiz lokatsiyasini yuborish uchun pastdagi tugmani bosing (yoki O'tkazib yuborish tugmasini bosing):",
      "Нажмите кнопку ниже, чтобы поделиться вашей геолокацией (или пропустите):",
      "Turǵan ornıńızdıń lokaciyasın jiberiw ushın tómendegi túymeni basıń:"
    ),
    reply_markup: {
      keyboard: [
        [
          {
            text: t(lang, "Lokatsiyani yuborish", "Отправить геолокацию", "Lokaciyanı jiberiw"),
            request_location: true,
          },
        ],
        [
          {
            text: t(lang, "O'tkazib yuborish", "Пропустить", "Ótkerip jiberiw"),
          },
        ],
      ],
      resize_keyboard: true,
      one_time_keyboard: true,
    },
  });
}

async function sendContactPrompt(chatId: number, lang: BotLanguage) {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      lang,
      "Telefon raqamingizni ulashish uchun pastdagi tugmani bosing yoki raqamni yozib yuboring (+998...):",
      "Поделитесь вашим номером телефона кнопкой ниже или напишите его сообщением:",
      "Telefon nomerińizdi bólisiw ushın túymeni basıń yamasa jazıp jiberiń:"
    ),
    reply_markup: {
      keyboard: [
        [
          {
            text: t(lang, "Telefon raqamni ulashish", "Поделиться телефоном", "Telefon nomerdi bólisiw"),
            request_contact: true,
          },
        ],
        [
          {
            text: t(lang, "O'tkazib yuborish", "Пропустить", "Ótkerip jiberiw"),
          },
        ],
      ],
      resize_keyboard: true,
      one_time_keyboard: true,
    },
  });
}

async function sendPurposePrompt(chatId: number, lang: BotLanguage) {
  const rows = APPEAL_PURPOSES.map((p) => [
    { text: p.label[lang], callback_data: `purp:${p.id}` },
  ]);
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      lang,
      "Murojaat yuborish maqsadingizni tanlang:",
      "Выберите цель вашего обращения:",
      "Múrájat jiberiw maqsetińizdi tańlań:"
    ),
    reply_markup: { inline_keyboard: rows },
  });
}

async function sendVideoPrompt(chatId: number, lang: BotLanguage) {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: t(
      lang,
      "Endi hodisa joyidan dumaloq video, oddiy video, rasm yoki batafsil xabar yozib yuboring:",
      "Теперь отправьте круглое видео, обычное видео, фото или подробное текстовое сообщение:",
      "Endi hádiyse ornınan dóńgelek video, ápiwayı video, súwret yamasa xabar jiberiń:"
    ),
    reply_markup: { remove_keyboard: true },
  });
}

async function downloadTelegramFile(
  fileId: string,
  fallbackExt: string
): Promise<string | undefined> {
  try {
    const fileInfo = await tgCall<{ file_path?: string }>('getFile', { file_id: fileId });
    if (fileInfo?.file_path) {
      const token = getToken();
      const fileRes = await fetch(`https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`);
      if (fileRes.ok) {
        const arrBuf = await fileRes.arrayBuffer();
        const pathExt = fileInfo.file_path.split('.').pop();
        return saveVideoBuffer(Buffer.from(arrBuf), pathExt || fallbackExt);
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'Telegram file download failed';
  }
  return undefined;
}

async function runBackgroundAiForIncident(
  incidentId: string,
  chatId?: number,
  lang: BotLanguage = 'uz'
): Promise<void> {
  const db = loadDb();
  const target = db.incidents.find((i) => i.id === incidentId);
  if (!target) return;

  try {
    const analysis = await analyzeIncidentWithGemini(target, db.legalDocs);
    target.aiAnalysis = analysis;
    target.aiError = undefined;
    if (target.status === 'analyzing' || target.status === 'new') {
      target.status = 'reviewed';
    }
  } catch (err) {
    target.aiError = err instanceof Error ? err.message : 'AI tahlilda xatolik';
    if (target.status === 'analyzing') {
      target.status = 'new';
    }
  }
  target.updatedAt = new Date().toISOString();
  saveDb(db);

  if (chatId && target.aiAnalysis) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: t(
        lang,
        `${target.caseNumber} bo'yicha AI dastlabki tahlili yakunlandi:\n• Ehtimoliy tasnif: ${target.aiAnalysis.potentialOffense}\n• Mas'ul tergovchi ko'rib chiqmoqda.`,
        `ИИ-анализ по делу ${target.caseNumber} завершён:\n• Предварительная квалификация: ${target.aiAnalysis.potentialOffense}`,
        `${target.caseNumber} boyınsha AI tallawı juwmaqlandı:\n• Dáslepki tastıyıq: ${target.aiAnalysis.potentialOffense}`
      ),
    });
  }
}

async function createAndAnalyzeTelegramIncident(params: {
  session: TelegramSession;
  description: string;
  isCircular: boolean;
  savedFilename?: string;
  mimeType?: string;
}): Promise<IncidentReport> {
  const { session, description, isCircular, savedFilename, mimeType } = params;

  const db = loadDb();
  let resolvedRegionId = session.regionId;
  let resolvedRegionName = session.regionName;
  let resolvedDistrictName = session.districtName;
  let resolvedMfyName = session.mfyName;

  if ((!resolvedRegionId || !resolvedDistrictName) && session.lat && session.lng) {
    const nearest = findNearestRegionAndDistrict(session.lat, session.lng);
    resolvedRegionId = resolvedRegionId || nearest.regionId;
    resolvedRegionName = resolvedRegionName || nearest.regionName;
    resolvedDistrictName = resolvedDistrictName || nearest.districtName;
    resolvedMfyName = resolvedMfyName || nearest.mfyName;
  }

  resolvedRegionId = resolvedRegionId || 'toshkent_sh';
  resolvedRegionName = resolvedRegionName || 'Toshkent shahri';
  resolvedDistrictName = resolvedDistrictName || 'Chilonzor tumani';
  resolvedMfyName = resolvedMfyName || 'Markaziy MFY';

  const fallbackCoords = findDistrictCoordinates(resolvedRegionId, resolvedDistrictName);
  const fullName =
    [session.firstName, session.lastName].filter(Boolean).join(' ') ||
    (session.username ? `@${session.username}` : 'Telegram Fuqaro');
  const caseNumber = generateCaseNumber(db);
  const now = new Date().toISOString();

  const newIncident: IncidentReport = {
    id: `inc-${Date.now()}`,
    caseNumber,
    source: 'telegram_bot',
    telegramChatId: session.chatId,
    telegramUsername: session.username,
    applicantName: fullName,
    phoneNumber: session.phoneNumber || 'Ko‘rsatilmagan',
    language: session.language,
    purpose: session.purpose || 'Huquqbuzarlik haqida xabar berish',
    description,
    location: {
      regionId: resolvedRegionId,
      regionName: resolvedRegionName,
      districtName: resolvedDistrictName,
      mfyName: resolvedMfyName,
      lat: session.lat ?? fallbackCoords?.lat ?? 41.2995,
      lng: session.lng ?? fallbackCoords?.lng ?? 69.2401,
      accuracyMeters: session.lat && session.lng ? 20 : 250,
      permissionGranted: Boolean(session.lat && session.lng),
    },
    videoFilename: savedFilename,
    videoMimeType: mimeType,
    isCircularVideo: isCircular,
    status: 'analyzing',
    aiAnalysis: null,
    replies: [],
    createdAt: now,
    updatedAt: now,
  };

  db.incidents.unshift(newIncident);
  saveDb(db);

  session.lastIncidentId = newIncident.id;
  session.lastIncidentAt = Date.now();

  const locAsk =
    !session.lat || !session.lng
      ? t(
          session.language,
          "\n\nAniq joylashuvingizni xaritada belgilash uchun iltimos pastdagi tugma orqali lokatsiyangizni ham yuboring.",
          "\n\nДля точного отображения на карте, пожалуйста, отправьте вашу геолокацию кнопкой ниже.",
          "\n\nAnıq ornıńızdı kartada belgilew ushın lokaciyańızdı da jiberiń."
        )
      : '';

  await tgCall('sendMessage', {
    chat_id: session.chatId,
    text: t(
      session.language,
      `Murojaatingiz platformaga yuklandi!\nIsh raqami: ${caseNumber}\nHudud: ${resolvedRegionName}, ${resolvedDistrictName}\nAI dastlabki tahlili bajarilmoqda...${locAsk}\n\nMas'ul tergovchi javobi ushbu bot orqali yuboriladi. Yangi murojaat uchun /start bosing.`,
      `Ваше обращение загружено на платформу!\nНомер дела: ${caseNumber}\nРегион: ${resolvedRegionName}, ${resolvedDistrictName}\nВыполняется первичный ИИ-анализ...${locAsk}\n\nОтвет следователя поступит в этот бот.`,
      `Múrájatıńız platformaǵa júklendi!\nIs nomeri: ${caseNumber}\nAymaq: ${resolvedRegionName}, ${resolvedDistrictName}\nDáslepki AI tallawı orınlanbaqta...${locAsk}`
    ),
    reply_markup:
      !session.lat || !session.lng
        ? {
            keyboard: [
              [
                {
                  text: t(
                    session.language,
                    'Lokatsiyani yuborish',
                    'Отправить геолокацию',
                    'Lokaciyanı jiberiw'
                  ),
                  request_location: true,
                },
              ],
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
          }
        : { remove_keyboard: true },
  });

  console.log(`[TelegramBot] Saved incident ${caseNumber} from chat ${session.chatId}`);
  void runBackgroundAiForIncident(newIncident.id, session.chatId, session.language);
  return newIncident;
}

function getOrCreateSession(
  chatId: number,
  from?: { id: number; username?: string; first_name?: string; last_name?: string }
): TelegramSession {
  let session = sessions.get(chatId);
  if (!session) {
    session = {
      chatId,
      username: from?.username,
      firstName: from?.first_name,
      lastName: from?.last_name,
      step: 'language',
      language: 'uz',
    };
    sessions.set(chatId, session);
  } else if (from) {
    session.username = from.username || session.username;
    session.firstName = from.first_name || session.firstName;
    session.lastName = from.last_name || session.lastName;
  }
  return session;
}

async function handleTelegramUpdate(update: Record<string, unknown>) {
  const callbackQuery = update.callback_query as
    | {
        id: string;
        from: { id: number; username?: string; first_name?: string; last_name?: string };
        message?: { chat: { id: number } };
        data?: string;
      }
    | undefined;

  if (callbackQuery && callbackQuery.message) {
    const chatId = callbackQuery.message.chat.id;
    const data = callbackQuery.data || '';
    await tgCall('answerCallbackQuery', { callback_query_id: callbackQuery.id });

    const session = getOrCreateSession(chatId, callbackQuery.from);

    if (data.startsWith('lang:')) {
      session.language = (data.slice(5) as BotLanguage) || 'uz';
      session.step = 'region';
      await sendRegionPrompt(chatId, session.language);
      return;
    }

    if (data.startsWith('reg:')) {
      const regId = data.slice(4);
      const reg = UZBEKISTAN_REGIONS.find((r) => r.id === regId);
      if (reg) {
        session.regionId = reg.id;
        session.regionName = reg.name;
        session.step = 'district';
        await sendDistrictPrompt(chatId, session);
      }
      return;
    }

    if (data.startsWith('dist:')) {
      const idx = Number(data.slice(5));
      const reg = UZBEKISTAN_REGIONS.find((r) => r.id === session.regionId);
      const dist = reg?.districts[idx];
      if (dist) {
        session.districtName = dist.name;
        session.step = 'mfy';
        await sendMfyPrompt(chatId, session);
      }
      return;
    }

    if (data.startsWith('mfy:')) {
      const idx = Number(data.slice(4));
      const reg = UZBEKISTAN_REGIONS.find((r) => r.id === session.regionId);
      const dist = reg?.districts.find((d) => d.name === session.districtName);
      const mfy = dist?.mfys[idx];
      if (mfy) {
        session.mfyName = mfy;
        session.step = 'location';
        await sendLocationPrompt(chatId, session.language);
      }
      return;
    }

    if (data.startsWith('purp:')) {
      const purpId = data.slice(5);
      const found = APPEAL_PURPOSES.find((p) => p.id === purpId);
      if (found) {
        session.purpose = found.label[session.language];
        session.step = 'video';
        await sendVideoPrompt(chatId, session.language);
      }
      return;
    }
    return;
  }

  const msg = update.message as
    | {
        chat: { id: number };
        from?: { id: number; username?: string; first_name?: string; last_name?: string };
        text?: string;
        caption?: string;
        location?: { latitude: number; longitude: number };
        contact?: { phone_number: string; first_name?: string; last_name?: string };
        video_note?: { file_id: string };
        video?: { file_id: string; mime_type?: string };
        voice?: { file_id: string; mime_type?: string };
        photo?: Array<{ file_id: string }>;
      }
    | undefined;

  if (!msg) return;
  const chatId = msg.chat.id;
  const trimmedText = (msg.text || msg.caption || '').trim();

  if (trimmedText === '/start') {
    const fresh: TelegramSession = {
      chatId,
      username: msg.from?.username,
      firstName: msg.from?.first_name,
      lastName: msg.from?.last_name,
      step: 'language',
      language: 'uz',
    };
    sessions.set(chatId, fresh);
    await sendLanguagePrompt(chatId);
    return;
  }

  const session = getOrCreateSession(chatId, msg.from);

  // Handle Skip button during location or contact prompts
  const isSkipText = /^(o'tkazib yuborish|пропустить|ótkerip jiberiw)$/i.test(trimmedText);
  if (isSkipText) {
    if (session.step === 'location') {
      session.step = 'contact';
      await sendContactPrompt(chatId, session.language);
      return;
    }
    if (session.step === 'contact') {
      session.step = 'purpose';
      await sendPurposePrompt(chatId, session.language);
      return;
    }
  }

  // Handle GPS location anywhere in flow OR attach to a recently submitted case
  if (msg.location) {
    session.lat = msg.location.latitude;
    session.lng = msg.location.longitude;

    if (!session.regionId || !session.districtName) {
      const nearest = findNearestRegionAndDistrict(session.lat, session.lng);
      session.regionId = nearest.regionId;
      session.regionName = nearest.regionName;
      session.districtName = nearest.districtName;
      session.mfyName = session.mfyName || nearest.mfyName;
    }

    // If an appeal was recently submitted without GPS, attach coordinates to it immediately
    if (
      session.lastIncidentId &&
      session.lastIncidentAt &&
      Date.now() - session.lastIncidentAt < 15 * 60 * 1000
    ) {
      const db = loadDb();
      const target = db.incidents.find((inc) => inc.id === session.lastIncidentId);
      if (target) {
        target.location.lat = session.lat;
        target.location.lng = session.lng;
        target.location.permissionGranted = true;
        target.location.accuracyMeters = 18;
        if (session.regionId && session.regionName && session.districtName) {
          target.location.regionId = session.regionId;
          target.location.regionName = session.regionName;
          target.location.districtName = session.districtName;
        }
        target.updatedAt = new Date().toISOString();
        saveDb(db);
        await tgCall('sendMessage', {
          chat_id: chatId,
          text: t(
            session.language,
            `Lokatsiyangiz (${session.lat.toFixed(5)}, ${session.lng.toFixed(5)}) ${target.caseNumber} ishiga biriktirildi va xaritada yangilandi.`,
            `Ваша геолокация (${session.lat.toFixed(5)}, ${session.lng.toFixed(5)}) прикреплена к делу ${target.caseNumber}.`,
            `Lokaciyańız (${session.lat.toFixed(5)}, ${session.lng.toFixed(5)}) ${target.caseNumber} isine qosıldı.`
          ),
          reply_markup: { remove_keyboard: true },
        });
        return;
      }
    }

    session.step = 'contact';
    await sendContactPrompt(chatId, session.language);
    return;
  }

  if (msg.contact) {
    session.phoneNumber = msg.contact.phone_number;
    session.step = 'purpose';
    await sendPurposePrompt(chatId, session.language);
    return;
  }

  // Accept typed phone number at contact step
  if (session.step === 'contact' && /^\+?[\d\s()-]{7,18}$/.test(trimmedText)) {
    session.phoneNumber = trimmedText;
    session.step = 'purpose';
    await sendPurposePrompt(chatId, session.language);
    return;
  }

  // Accept typed MFY name at MFY step
  if (session.step === 'mfy' && trimmedText && !trimmedText.startsWith('/')) {
    session.mfyName = trimmedText;
    session.step = 'location';
    await sendLocationPrompt(chatId, session.language);
    return;
  }

  // Handle video_note / video / photo / voice at ANY step
  const videoFileId = msg.video_note?.file_id || msg.video?.file_id;
  if (videoFileId) {
    const isCircular = Boolean(msg.video_note);
    const mimeType = msg.video?.mime_type || 'video/mp4';
    const savedFilename = await downloadTelegramFile(videoFileId, 'mp4');
    await createAndAnalyzeTelegramIncident({
      session,
      description:
        trimmedText ||
        `Telegram bot orqali yuborilgan ${isCircular ? 'dumaloq ' : ''}video murojaat.`,
      isCircular,
      savedFilename,
      mimeType,
    });
    return;
  }

  if (msg.photo && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    const savedFilename = await downloadTelegramFile(largest.file_id, 'jpg');
    await createAndAnalyzeTelegramIncident({
      session,
      description: trimmedText || 'Telegram bot orqali yuborilgan foto murojaat.',
      isCircular: false,
      savedFilename,
      mimeType: 'image/jpeg',
    });
    return;
  }

  if (msg.voice?.file_id) {
    const savedFilename = await downloadTelegramFile(msg.voice.file_id, 'ogg');
    await createAndAnalyzeTelegramIncident({
      session,
      description: trimmedText || 'Telegram bot orqali yuborilgan ovozli murojaat.',
      isCircular: false,
      savedFilename,
      mimeType: msg.voice.mime_type || 'audio/ogg',
    });
    return;
  }

  // Handle descriptive text message (at video step OR direct free-form message)
  if (trimmedText && !trimmedText.startsWith('/')) {
    await createAndAnalyzeTelegramIncident({
      session,
      description: trimmedText,
      isCircular: false,
    });
  }
}

async function pollLoop() {
  while (pollingActive) {
    const token = getToken();
    if (!token) {
      pollingActive = false;
      break;
    }
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?offset=${lastUpdateId + 1}&timeout=20`
      );
      if (!res.ok) {
        let errDesc = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { description?: string };
          if (errJson.description) errDesc = errJson.description;
        } catch {
          // ignore
        }
        lastError = errDesc;
        console.warn('[TelegramBot] getUpdates error:', errDesc);
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }

      const json = (await res.json()) as { ok: boolean; result?: Array<{ update_id: number }> };
      if (json.ok && Array.isArray(json.result)) {
        lastError = null;
        for (const upd of json.result) {
          lastUpdateId = Math.max(lastUpdateId, upd.update_id);
          try {
            await handleTelegramUpdate(upd as unknown as Record<string, unknown>);
          } catch (updErr) {
            console.error('[TelegramBot] Failed handling update:', updErr);
          }
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Polling connection error';
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}

export async function startTelegramBotIfConfigured(): Promise<void> {
  // Resume any pending AI analyses from previous server restarts
  try {
    const db = loadDb();
    for (const inc of db.incidents) {
      if (inc.status === 'analyzing' && !inc.aiAnalysis) {
        void runBackgroundAiForIncident(inc.id, inc.telegramChatId, inc.language);
      }
    }
  } catch {
    // ignore startup recovery check errors
  }

  const token = getToken();
  if (!token || pollingActive) return;

  try {
    // Clear any stale webhook so getUpdates long-polling never hits 409 Conflict
    await tgCall('deleteWebhook', { drop_pending_updates: false });
    const me = await tgCall<{ username?: string }>('getMe');
    if (me) {
      botUsername = me.username || null;
      lastError = null;
      pollingActive = true;
      console.log(`[TelegramBot] Connected and polling as @${botUsername || 'bot'}`);
      void pollLoop();
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'Telegram bot initialization error';
  }
}

export async function sendTelegramReplyToCitizen(
  chatId: number,
  caseNumber: string,
  investigatorName: string,
  message: string
): Promise<{ delivered: boolean; note: string }> {
  const token = getToken();
  if (!token) {
    return {
      delivered: false,
      note: "Platformada saqlandi (jonli Telegram yetkazish uchun TELEGRAM_BOT_TOKEN talab etiladi)",
    };
  }
  const text = `911 Rasmiy Javob (${caseNumber})\nMas'ul xodim: ${investigatorName}\n\n${message}`;
  const result = await tgCall('sendMessage', { chat_id: chatId, text });
  if (result) {
    return { delivered: true, note: "Telegram bot orqali murojaatchiga yetkazildi" };
  }
  return {
    delivered: false,
    note: lastError || "Telegram API orqali yuborishda xatolik",
  };
}

export function getBotStatus(): BotStatusInfo {
  return {
    configured: Boolean(getToken()),
    pollingActive,
    botUsername,
    activeSessionsCount: sessions.size,
    lastError,
  };
}
