import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  clearSessionCookie,
  getAuthenticatedUser,
  hasClaimedInvestigator,
  hasEnvAdminConfigured,
  hashPassword,
  requireAuth,
  requireRole,
  setSessionCookie,
  toPublicUser,
  verifyCsrfOrigin,
  verifyPassword,
} from './server/auth';
import { analyzeIncidentWithGemini } from './server/geminiAnalyzer';
import {
  generateCaseNumber,
  loadDb,
  resolveSafeUploadPath,
  saveDb,
  saveVideoBuffer,
} from './server/storage';
import {
  getBotStatus,
  sendTelegramReplyToCitizen,
  startTelegramBotIfConfigured,
} from './server/telegramBot';
import { UZBEKISTAN_REGIONS } from './src/data/uzbekistanRegions';
import { AuthUser, BotLanguage, IncidentReport, LegalDocument } from './src/types';
import { findDistrictCoordinates } from './src/utils/caseLogic';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));
  app.use('/api', verifyCsrfOrigin);

  // Auth status & current session check (supports auto-login after first sign-in)
  app.get('/api/auth/status', (req, res) => {
    const user = getAuthenticatedUser(req);
    res.json({
      user,
      investigatorClaimRequired: !hasEnvAdminConfigured() && !hasClaimedInvestigator(),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: "Sessiya topilmadi" });
      return;
    }
    res.json({ user });
  });

  // One-time bootstrap for first Investigator profile when ADMIN_PASSCODE env is not set
  app.post('/api/auth/investigator/claim', (req, res) => {
    if (hasEnvAdminConfigured() || hasClaimedInvestigator()) {
      res.status(403).json({
        error: "Tergovchi profili allaqachon sozlangan. Login va parol bilan kiring.",
      });
      return;
    }

    const { login, password, fullName, title } = req.body as {
      login?: string;
      password?: string;
      fullName?: string;
      title?: string;
    };

    const cleanLogin = (login || '').trim().toLowerCase();
    const cleanName = (fullName || '').trim();
    const cleanTitle = (title || 'Mas’ul tergovchi').trim();

    if (cleanLogin.length < 3 || !password || password.length < 6 || cleanName.length < 2) {
      res.status(400).json({
        error: "Login (kamida 3 belgi), F.I.Sh. va parol (kamida 6 belgi) to'liq kiritilishi shart.",
      });
      return;
    }

    const db = loadDb();
    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `inv-${Date.now()}`,
      role: 'investigator' as const,
      login: cleanLogin,
      fullName: cleanName,
      titleOrPhone: cleanTitle,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);

    const publicUser = toPublicUser(newUser);
    setSessionCookie(req, res, publicUser);
    res.status(201).json({ user: publicUser });
  });

  app.post('/api/auth/investigator/login', (req, res) => {
    const { login, password } = req.body as { login?: string; password?: string };
    const cleanLogin = (login || '').trim().toLowerCase();
    if (!cleanLogin || !password) {
      res.status(400).json({ error: "Login va parolni kiriting." });
      return;
    }

    // Optional env-configured administrator credential check
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    const envLogin = (process.env.ADMIN_LOGIN || 'admin').trim().toLowerCase();
    if (envPass && cleanLogin === envLogin && password === envPass) {
      const envUser: AuthUser = {
        id: 'inv-env-admin',
        role: 'investigator',
        login: envLogin,
        fullName: "Bosh Tergovchi (Administrator)",
        titleOrPhone: "Markaziy 911 Tergov Bo'limi",
        createdAt: new Date().toISOString(),
      };
      setSessionCookie(req, res, envUser);
      res.json({ user: envUser });
      return;
    }

    const db = loadDb();
    const found = db.users.find(
      (u) => u.role === 'investigator' && u.login.toLowerCase() === cleanLogin
    );
    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: "Tergovchi logini yoki paroli noto'g'ri." });
      return;
    }

    const publicUser = toPublicUser(found);
    setSessionCookie(req, res, publicUser);
    res.json({ user: publicUser });
  });

  app.post('/api/auth/citizen/register', (req, res) => {
    const { fullName, phone, login, password } = req.body as {
      fullName?: string;
      phone?: string;
      login?: string;
      password?: string;
    };

    const cleanLogin = (login || phone || '').trim().toLowerCase();
    const cleanName = (fullName || '').trim();
    const cleanPhone = (phone || login || '').trim();

    if (cleanName.length < 2 || cleanLogin.length < 4 || !password || password.length < 6) {
      res.status(400).json({
        error: "Ism-familiya, telefon/login (kamida 4 belgi) va parol (kamida 6 belgi) kiritilishi shart.",
      });
      return;
    }

    const db = loadDb();
    const exists = db.users.some((u) => u.login.toLowerCase() === cleanLogin);
    if (exists) {
      res.status(409).json({
        error: "Bu login yoki telefon raqami allaqachon ro'yxatdan o'tgan. Kirish oynasidan foydalaning.",
      });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newCitizen = {
      id: `cit-${Date.now()}`,
      role: 'citizen' as const,
      login: cleanLogin,
      fullName: cleanName,
      titleOrPhone: cleanPhone,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newCitizen);
    saveDb(db);

    const publicUser = toPublicUser(newCitizen);
    setSessionCookie(req, res, publicUser);
    res.status(201).json({ user: publicUser });
  });

  app.post('/api/auth/citizen/login', (req, res) => {
    const { login, password } = req.body as { login?: string; password?: string };
    const cleanLogin = (login || '').trim().toLowerCase();
    if (!cleanLogin || !password) {
      res.status(400).json({ error: "Login (yoki telefon) va parolni kiriting." });
      return;
    }

    const db = loadDb();
    const found = db.users.find(
      (u) => u.role === 'citizen' && u.login.toLowerCase() === cleanLogin
    );
    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: "Fuqaro logini yoki paroli noto'g'ri." });
      return;
    }

    const publicUser = toPublicUser(found);
    setSessionCookie(req, res, publicUser);
    res.json({ user: publicUser });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Investigator: list all incidents
  app.get('/api/incidents', requireRole('investigator'), (_req, res) => {
    const db = loadDb();
    res.json({ incidents: db.incidents });
  });

  // Citizen: list only their own incidents
  app.get('/api/my/incidents', requireAuth, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUser }).authUser;
    const db = loadDb();
    const mine = db.incidents.filter((inc) => inc.citizenUserId === authUser.id);
    res.json({ incidents: mine });
  });

  // Submit new incident (Citizen portal OR Investigator Bot Simulator)
  app.post('/api/incidents/submit', requireAuth, async (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUser }).authUser;
    const body = req.body as {
      applicantName?: string;
      phoneNumber?: string;
      language?: BotLanguage;
      regionId?: string;
      districtName?: string;
      mfyName?: string;
      lat?: number;
      lng?: number;
      permissionGranted?: boolean;
      purpose?: string;
      description?: string;
      videoBase64?: string;
      videoMimeType?: string;
      isCircularVideo?: boolean;
      source?: 'telegram_bot' | 'web_portal';
      telegramUsername?: string;
    };

    const region = UZBEKISTAN_REGIONS.find((r) => r.id === body.regionId);
    if (!region || !body.districtName || !body.mfyName || !body.purpose) {
      res.status(400).json({
        error: "Viloyat, tuman/shahar, MFY va murojaat maqsadi to'liq ko'rsatilishi shart.",
      });
      return;
    }

    const applicantName = (body.applicantName || authUser.fullName).trim();
    const phoneNumber = (body.phoneNumber || authUser.titleOrPhone).trim();
    if (applicantName.length < 2 || phoneNumber.length < 4) {
      res.status(400).json({ error: "Arizachi ismi va telefon raqami majburiy." });
      return;
    }

    let videoFilename: string | undefined;
    let videoMimeType: string | undefined;
    if (body.videoBase64 && typeof body.videoBase64 === 'string') {
      const cleanB64 = body.videoBase64.includes(',')
        ? body.videoBase64.split(',')[1]
        : body.videoBase64;
      const buf = Buffer.from(cleanB64, 'base64');
      if (buf.length > 0 && buf.length <= 20 * 1024 * 1024) {
        const mime = body.videoMimeType || 'video/webm';
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        videoFilename = saveVideoBuffer(buf, ext);
        videoMimeType = mime;
      }
    }

    const fallbackCoords = findDistrictCoordinates(region.id, body.districtName);
    const lat = typeof body.lat === 'number' && !Number.isNaN(body.lat)
      ? body.lat
      : (fallbackCoords?.lat ?? region.centerLat);
    const lng = typeof body.lng === 'number' && !Number.isNaN(body.lng)
      ? body.lng
      : (fallbackCoords?.lng ?? region.centerLng);

    const db = loadDb();
    const caseNumber = generateCaseNumber(db);
    const now = new Date().toISOString();

    const incident: IncidentReport = {
      id: `inc-${Date.now()}`,
      caseNumber,
      source: body.source === 'telegram_bot' ? 'telegram_bot' : 'web_portal',
      citizenUserId: authUser.role === 'citizen' ? authUser.id : undefined,
      telegramUsername: body.telegramUsername?.trim() || undefined,
      applicantName,
      phoneNumber,
      language: body.language || 'uz',
      purpose: body.purpose.trim(),
      description:
        (body.description || '').trim() ||
        "Dumaloq video murojaat yuborildi. Dastlabki AI tahlili kutilmoqda.",
      location: {
        regionId: region.id,
        regionName: region.name,
        districtName: body.districtName.trim(),
        mfyName: body.mfyName.trim(),
        lat,
        lng,
        accuracyMeters: body.permissionGranted ? 15 : 250,
        permissionGranted: Boolean(body.permissionGranted),
      },
      videoFilename,
      videoMimeType,
      isCircularVideo: body.isCircularVideo !== false,
      status: 'analyzing',
      aiAnalysis: null,
      replies: [],
      createdAt: now,
      updatedAt: now,
    };

    db.incidents.unshift(incident);
    saveDb(db);

    try {
      const analysis = await analyzeIncidentWithGemini(incident, db.legalDocs);
      incident.aiAnalysis = analysis;
      incident.status = 'reviewed';
    } catch (err) {
      incident.aiError =
        err instanceof Error ? err.message : "AI tahlilini bajarishda xatolik yuz berdi.";
      incident.status = 'new';
    }
    incident.updatedAt = new Date().toISOString();
    saveDb(db);

    res.status(201).json({ incident });
  });

  // Investigator: trigger or re-run Gemini AI Legal Analysis
  app.post('/api/incidents/:id/analyze', requireRole('investigator'), async (req, res) => {
    const db = loadDb();
    const incident = db.incidents.find((inc) => inc.id === req.params.id);
    if (!incident) {
      res.status(404).json({ error: "Murojaat topilmadi." });
      return;
    }

    try {
      const analysis = await analyzeIncidentWithGemini(incident, db.legalDocs);
      incident.aiAnalysis = analysis;
      incident.aiError = undefined;
      if (incident.status === 'new' || incident.status === 'analyzing') {
        incident.status = 'reviewed';
      }
      incident.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ incident });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI tahlil xatoligi.";
      incident.aiError = msg;
      saveDb(db);
      res.status(502).json({ error: msg, incident });
    }
  });

  // Investigator: send official response (stored on platform + sent via Telegram Bot if chatId exists)
  app.post('/api/incidents/:id/reply', requireRole('investigator'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUser }).authUser;
    const { message } = req.body as { message?: string };
    const cleanMsg = (message || '').trim();
    if (cleanMsg.length < 3) {
      res.status(400).json({ error: "Javob matni kamida 3 ta belgidan iborat bo'lishi kerak." });
      return;
    }

    const db = loadDb();
    const incident = db.incidents.find((inc) => inc.id === req.params.id);
    if (!incident) {
      res.status(404).json({ error: "Murojaat topilmadi." });
      return;
    }

    let deliveredToTelegram = false;
    let telegramStatusNote = "Veb-portal profiliga yetkazildi";

    if (incident.telegramChatId) {
      const delivery = await sendTelegramReplyToCitizen(
        incident.telegramChatId,
        incident.caseNumber,
        authUser.fullName,
        cleanMsg
      );
      deliveredToTelegram = delivery.delivered;
      telegramStatusNote = delivery.note;
    } else if (incident.source === 'telegram_bot') {
      telegramStatusNote =
        "Simulyatsiya qilingan Telegram murojaati — javob tizimda qayd etildi";
    }

    incident.replies.push({
      id: `rep-${Date.now()}`,
      investigatorName: authUser.fullName,
      message: cleanMsg,
      sentAt: new Date().toISOString(),
      deliveredToTelegram,
      telegramStatusNote,
    });
    incident.status = 'responded';
    incident.updatedAt = new Date().toISOString();
    saveDb(db);

    res.json({ incident });
  });

  // Protected video streaming route (only investigators or the owning citizen)
  app.get('/api/videos/:filename', requireAuth, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUser }).authUser;
    const filename = req.params.filename;
    const resolved = resolveSafeUploadPath(filename);
    if (!resolved) {
      res.status(404).json({ error: "Video fayl topilmadi." });
      return;
    }

    const db = loadDb();
    const incident = db.incidents.find((inc) => inc.videoFilename === filename);
    if (!incident) {
      res.status(404).json({ error: "Video murojaat topilmadi." });
      return;
    }
    if (authUser.role !== 'investigator' && incident.citizenUserId !== authUser.id) {
      res.status(403).json({ error: "Ushbu videoni ko'rishga ruxsatingiz yo'q." });
      return;
    }

    res.setHeader('Content-Type', incident.videoMimeType || 'video/webm');
    res.setHeader('Cache-Control', 'private, no-store');
    fs.createReadStream(resolved).pipe(res);
  });

  // Uzbekistan Legal Knowledge Base routes
  app.get('/api/legal-docs', requireRole('investigator'), (_req, res) => {
    const db = loadDb();
    res.json({ legalDocs: db.legalDocs });
  });

  app.post('/api/legal-docs', requireRole('investigator'), (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUser }).authUser;
    const { title, codeType, articleRef, content, keywords } = req.body as {
      title?: string;
      codeType?: LegalDocument['codeType'];
      articleRef?: string;
      content?: string;
      keywords?: string[] | string;
    };

    if (!title?.trim() || !articleRef?.trim() || !content?.trim()) {
      res.status(400).json({
        error: "Hujjat nomi, modda raqami va matni kiritilishi shart.",
      });
      return;
    }

    const kwArray = Array.isArray(keywords)
      ? keywords.map((k) => k.trim()).filter(Boolean)
      : typeof keywords === 'string'
        ? keywords.split(',').map((k) => k.trim()).filter(Boolean)
        : [];

    const doc: LegalDocument = {
      id: `doc-${Date.now()}`,
      title: title.trim(),
      codeType: codeType || 'Boshqa adabiyot',
      articleRef: articleRef.trim(),
      content: content.trim(),
      keywords: kwArray,
      addedBy: authUser.fullName,
      createdAt: new Date().toISOString(),
    };

    const db = loadDb();
    db.legalDocs.unshift(doc);
    saveDb(db);
    res.status(201).json({ doc });
  });

  app.delete('/api/legal-docs/:id', requireRole('investigator'), (req, res) => {
    const db = loadDb();
    const before = db.legalDocs.length;
    db.legalDocs = db.legalDocs.filter((d) => d.id !== req.params.id);
    if (db.legalDocs.length === before) {
      res.status(404).json({ error: "Hujjat topilmadi." });
      return;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Telegram bot status (read-only, never exposes token)
  app.get('/api/bot/status', requireRole('investigator'), (_req, res) => {
    res.json({ bot: getBotStatus() });
  });

  // Vite middleware in dev or static files in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`911 Platform server listening on http://localhost:${PORT}`);
    void startTelegramBotIfConfigured();
  });
}

void startServer();
