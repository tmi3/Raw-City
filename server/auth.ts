import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { AccountRole, SessionRole } from '../src/types/collab.ts';
import { getCollabStore, type StoredAccount } from './store.ts';

export const OWNER_TRUSTED_EMAIL = 'haifaamohamed862@gmail.com';

function resolveFirebaseProjectId(): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Fallback below
  }
  const gcpProject = process.env.GOOGLE_CLOUD_PROJECT?.trim();
  if (gcpProject) return gcpProject;
  return 'sincere-yeti-skpm1';
}

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp({ projectId: resolveFirebaseProjectId() });
}

export async function verifyGoogleOwnerFirebaseIdToken(
  idToken: string,
): Promise<
  | { ok: true; uid: string; email: string; displayName: string }
  | { ok: false; status: number; error: string }
> {
  if (typeof idToken !== 'string' || idToken.trim().length < 20) {
    return { ok: false, status: 401, error: 'رمز التحقق من Google مفقود أو غير صالح' };
  }
  try {
    const app = getFirebaseAdminApp();
    const decoded = await getAuth(app).verifyIdToken(idToken.trim());
    const email = (decoded.email ?? '').trim().toLowerCase();
    const signInProvider = decoded.firebase?.sign_in_provider;

    if (
      typeof decoded.uid !== 'string' ||
      decoded.uid.length === 0 ||
      email !== OWNER_TRUSTED_EMAIL ||
      decoded.email_verified !== true ||
      signInProvider !== 'google.com'
    ) {
      return {
        ok: false,
        status: 403,
        error: 'تم رفض الوصول: هذا الحساب ليس المالك الموثق عبر Google Authentication',
      };
    }

    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim().length > 0
        ? decoded.name.trim().slice(0, 60)
        : 'KIRO CITY OWNER';

    return {
      ok: true,
      uid: decoded.uid,
      email: OWNER_TRUSTED_EMAIL,
      displayName,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'تعذر التحقق من رمز Google Authentication أو انتهت صلاحيته',
    };
  }
}

export async function verifyFirebasePlayerIdToken(
  idToken: string,
): Promise<
  | { ok: true; uid: string; email: string | null; emailVerified: boolean; displayName: string }
  | { ok: false; status: number; error: string }
> {
  if (typeof idToken !== 'string' || idToken.trim().length < 20) {
    return { ok: false, status: 401, error: 'يرجى تسجيل الدخول بحسابك أولاً لاستبدال الأكواد' };
  }
  try {
    const app = getFirebaseAdminApp();
    const decoded = await getAuth(app).verifyIdToken(idToken.trim());
    if (typeof decoded.uid !== 'string' || decoded.uid.length === 0 || decoded.uid.length > 128) {
      return { ok: false, status: 401, error: 'بيانات الحساب غير صالحة' };
    }
    const email =
      typeof decoded.email === 'string' && decoded.email.trim().length > 0
        ? decoded.email.trim().toLowerCase()
        : null;
    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim().length > 0
        ? decoded.name.trim().slice(0, 60)
        : email ?? 'لاعب مدينة كيرو';
    return {
      ok: true,
      uid: decoded.uid,
      email,
      emailVerified: decoded.email_verified === true,
      displayName,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'انتهت صلاحية جلسة الحساب، يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى',
    };
  }
}

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface VerifiedSessionPayload {
  sub: string;
  role: SessionRole;
  name: string;
  playerKey?: string;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  session?: VerifiedSessionPayload;
  account?: StoredAccount;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function verifyEnvOwnerPasscode(candidate: string): boolean {
  const expected = process.env.OWNER_ACCESS_KEY?.trim() ?? '';
  const actual = typeof candidate === 'string' ? candidate.trim() : '';
  if (!expected || !actual) return false;
  try {
    const a = Buffer.from(actual, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function signSessionToken(payload: Omit<VerifiedSessionPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 12): string {
  const full: VerifiedSessionPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): VerifiedSessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as VerifiedSessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function requireSession(roles?: SessionRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'يلزم تسجيل الدخول أولاً للمتابعة' });
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'انتهت صلاحية الجلسة أو الرمز غير صالح' });
      return;
    }
    if (roles && !roles.includes(payload.role)) {
      res.status(403).json({ error: 'ليست لديك الصلاحية الكافية لتنفيذ هذا الإجراء' });
      return;
    }

    if (payload.role === 'OWNER' || payload.role === 'DEVELOPER') {
      const store = getCollabStore();
      const account = store.accounts.find((a) => a.id === payload.sub);
      if (!account || account.status !== 'active') {
        res.status(403).json({ error: 'تم تعطيل هذا الحساب أو إزالته من المشروع' });
        return;
      }
      if (account.role === 'OWNER' && account.email.toLowerCase() !== OWNER_TRUSTED_EMAIL) {
        res.status(403).json({ error: 'تم حظر الجلسة: صلاحية المالك محصورة بحساب Google الموثق فقط' });
        return;
      }
      if (account.role !== payload.role) {
        res.status(403).json({ error: 'تغيّرت صلاحيات الحساب، يرجى تسجيل الدخول مجدداً' });
        return;
      }
      req.account = account;
    }

    req.session = payload;
    next();
  };
}

export function requireRole(role: AccountRole) {
  return requireSession([role]);
}

export function generateSecureAccessCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[bytes[i] % alphabet.length];
    if (i === 3) out += '-';
  }
  return `KIRO-${out}`;
}
