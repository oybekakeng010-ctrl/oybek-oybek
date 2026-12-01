import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { AuthUser, UserRole } from '../src/types';
import { loadDb, StoredUser } from './storage';

const COOKIE_NAME = 'uz911_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const FALLBACK_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || FALLBACK_SIGNING_SECRET;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const bufA = Buffer.from(hash, 'hex');
  const bufB = Buffer.from(expectedHash, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface SessionPayload {
  userId: string;
  role: UserRole;
  login: string;
  fullName: string;
  titleOrPhone: string;
  createdAt: string;
  exp: number;
}

export function signSessionToken(user: AuthUser): string {
  const payload: SessionPayload = {
    userId: user.id,
    role: user.role,
    login: user.login,
    fullName: user.fullName,
    titleOrPhone: user.titleOrPhone,
    createdAt: user.createdAt,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AuthUser | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return {
      id: parsed.userId,
      role: parsed.role,
      login: parsed.login,
      fullName: parsed.fullName,
      titleOrPhone: parsed.titleOrPhone,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function setSessionCookie(req: Request, res: Response, user: AuthUser): void {
  const token = signSessionToken(user);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    'HttpOnly',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'HttpOnly'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function getAuthenticatedUser(req: Request): AuthUser | null {
  const cookies = parseCookies(req);
  const cookieUser = verifySessionToken(cookies[COOKIE_NAME]);
  if (cookieUser) return cookieUser;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return verifySessionToken(token);
  }
  return null;
}

export function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    role: user.role,
    login: user.login,
    fullName: user.fullName,
    titleOrPhone: user.titleOrPhone,
    createdAt: user.createdAt,
  };
}

export function hasEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function hasClaimedInvestigator(): boolean {
  const db = loadDb();
  return db.users.some((u) => u.role === 'investigator');
}

export function verifyCsrfOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  const xRequestedWith = req.headers['x-requested-with'];

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  if (xRequestedWith === 'XMLHttpRequest') {
    next();
    return;
  }
  // Allow same-origin requests without Origin header only when non-browser / curl with no cookie
  if (!origin && !req.headers.cookie) {
    next();
    return;
  }
  res.status(403).json({ error: "Xavfsizlik tekshiruvi rad etildi (CSRF)." });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: "Tizimga kirish talab etiladi." });
    return;
  }
  (req as Request & { authUser: AuthUser }).authUser = user;
  next();
}

export function requireRole(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: "Tizimga kirish talab etiladi." });
      return;
    }
    if (user.role !== role) {
      res.status(403).json({ error: "Ushbu amal uchun ruxsatingiz yetarli emas." });
      return;
    }
    (req as Request & { authUser: AuthUser }).authUser = user;
    next();
  };
}
