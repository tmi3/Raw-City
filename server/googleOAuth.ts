import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const GOOGLE_SESSION_COOKIE_NAME = 'kiro_google_session';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;
const OWNER_TRUSTED_EMAIL = 'haifaamohamed862@gmail.com';
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ACCOUNTS_PATH = path.join(DATA_DIR, 'google-accounts.json');
const SESSIONS_PATH = path.join(DATA_DIR, 'google-sessions.json');

export interface PendingOAuthState {
  nonceHash: string;
  oidcNonce: string;
  codeVerifier: string;
  redirectUri: string;
  expiresAt: number;
}

export interface LinkedGoogleAccount {
  /** Stable canonical player ID derived strictly from immutable Google `sub`: `g_<sub...>` */
  accountId: string;
  googleSub: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoURL: string | null;
  isOwner: boolean;
  linkedFirebaseUids: string[];
  createdAt: number;
  lastLoginAt: number;
}

export interface GoogleOAuthSessionRecord {
  sessionId: string;
  googleSub: string;
  accountId: string;
  email: string;
  expiresAt: number;
  createdAt: number;
  /** Kept strictly server-side in memory/session store for optional Firebase credential bridge; NEVER sent to postMessage */
  googleIdToken?: string;
}

interface GoogleAccountsStoreFile {
  byGoogleSub: Record<string, LinkedGoogleAccount>;
  byFirebaseUid: Record<string, string>;
}

interface GoogleSessionsStoreFile {
  bySessionId: Record<string, Omit<GoogleOAuthSessionRecord, 'googleIdToken'>>;
}

interface CachedGoogleJwk {
  kid?: string;
  kty: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

interface JwksCacheEntry {
  keys: CachedGoogleJwk[];
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __kiroOAuthPendingStates?: Map<string, PendingOAuthState>;
  __kiroGoogleSessions?: Map<string, GoogleOAuthSessionRecord>;
  __kiroGoogleAccountsCache?: GoogleAccountsStoreFile;
  __kiroGoogleJwksCache?: JwksCacheEntry;
};

const pendingStates = (globalStore.__kiroOAuthPendingStates ??= new Map());
const sessionMemoryCache = (globalStore.__kiroGoogleSessions ??= new Map());

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || `http://localhost:${process.env['PORT'] || '3000'}`;
  return raw.trim().replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return `http://localhost:${process.env['PORT'] || '3000'}`;
  }
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

export function getGoogleOAuthServerConfig(): {
  clientId: string;
  clientSecret: string;
  configured: boolean;
  redirectUri: string;
  expectedOrigin: string;
  expectedHost: string;
} {
  const clientId = (process.env['GOOGLE_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['GOOGLE_CLIENT_SECRET'] || '').trim();
  const expectedOrigin = getExpectedOrigin();
  let expectedHost = 'localhost';
  try {
    expectedHost = new URL(expectedOrigin).hostname;
  } catch {
    expectedHost = 'localhost';
  }
  return {
    clientId,
    clientSecret,
    configured: Boolean(clientId && clientSecret),
    redirectUri: getRedirectUri('/auth/callback'),
    expectedOrigin,
    expectedHost,
  };
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64UrlEncode(buf: Buffer): string {
  return buf.toString('base64url');
}

export function createOAuthState(redirectUri: string): {
  state: string;
  nonce: string;
  oidcNonce: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const oidcNonce = crypto.randomBytes(24).toString('base64url');
  const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(codeVerifier, 'ascii').digest(),
  );

  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    oidcNonce,
    codeVerifier,
    redirectUri,
    expiresAt: now + STATE_TTL_MS,
  });

  return { state, nonce, oidcNonce, codeVerifier, codeChallenge };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): PendingOAuthState | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }
  return entry;
}

function loadAccountsStore(storePath = ACCOUNTS_PATH): GoogleAccountsStoreFile {
  if (storePath === ACCOUNTS_PATH && globalStore.__kiroGoogleAccountsCache) {
    return globalStore.__kiroGoogleAccountsCache;
  }
  ensureDataDir();
  if (!fs.existsSync(storePath)) {
    const fresh: GoogleAccountsStoreFile = { byGoogleSub: {}, byFirebaseUid: {} };
    atomicWriteJson(storePath, fresh);
    if (storePath === ACCOUNTS_PATH) globalStore.__kiroGoogleAccountsCache = fresh;
    return fresh;
  }
  try {
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<GoogleAccountsStoreFile>;
    const normalized: GoogleAccountsStoreFile = {
      byGoogleSub:
        parsed && parsed.byGoogleSub && typeof parsed.byGoogleSub === 'object'
          ? parsed.byGoogleSub
          : {},
      byFirebaseUid:
        parsed && parsed.byFirebaseUid && typeof parsed.byFirebaseUid === 'object'
          ? parsed.byFirebaseUid
          : {},
    };
    if (storePath === ACCOUNTS_PATH) globalStore.__kiroGoogleAccountsCache = normalized;
    return normalized;
  } catch {
    const fresh: GoogleAccountsStoreFile = { byGoogleSub: {}, byFirebaseUid: {} };
    atomicWriteJson(storePath, fresh);
    if (storePath === ACCOUNTS_PATH) globalStore.__kiroGoogleAccountsCache = fresh;
    return fresh;
  }
}

function saveAccountsStore(store: GoogleAccountsStoreFile, storePath = ACCOUNTS_PATH): void {
  if (storePath === ACCOUNTS_PATH) globalStore.__kiroGoogleAccountsCache = store;
  atomicWriteJson(storePath, store);
}

export function sanitizeGoogleSub(rawSub: string): string {
  const cleaned = rawSub.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned) {
    throw new Error('Invalid Google subject identifier');
  }
  return cleaned.slice(0, 96);
}

export function makeCanonicalGoogleAccountId(googleSub: string): string {
  const safeSub = sanitizeGoogleSub(googleSub);
  return `g_${safeSub}`.slice(0, 128);
}

/**
 * Links or updates a player account strictly keyed by immutable Google `sub`.
 * Never creates duplicate accounts for the same Google `sub` and never trusts
 * mutable display names for identity matching or ownership assignment.
 */
export function upsertLinkedGoogleAccount(
  params: {
    googleSub: string;
    email: string;
    emailVerified: boolean;
    displayName: string;
    photoURL?: string | null;
    firebaseUid?: string | null;
  },
  storePath = ACCOUNTS_PATH,
): LinkedGoogleAccount {
  const store = loadAccountsStore(storePath);
  const safeSub = sanitizeGoogleSub(params.googleSub);
  const normalizedEmail = params.email.trim().toLowerCase();
  const isOwner = Boolean(params.emailVerified && normalizedEmail === OWNER_TRUSTED_EMAIL);
  const now = Date.now();
  const cleanName = (params.displayName || normalizedEmail.split('@')[0] || 'لاعب مدينة كيرو')
    .trim()
    .slice(0, 80);

  const existing = store.byGoogleSub[safeSub];
  if (params.firebaseUid && /^[a-zA-Z0-9_-]{1,128}$/.test(params.firebaseUid)) {
    const existingOwnerSub = store.byFirebaseUid[params.firebaseUid];
    if (existingOwnerSub && existingOwnerSub !== safeSub) {
      throw new Error('Firebase UID is already linked to a different Google account');
    }
  }

  if (existing) {
    const nextLinkedUids = new Set(existing.linkedFirebaseUids || []);
    if (params.firebaseUid && /^[a-zA-Z0-9_-]{1,128}$/.test(params.firebaseUid)) {
      nextLinkedUids.add(params.firebaseUid);
      store.byFirebaseUid[params.firebaseUid] = safeSub;
    }
    const updated: LinkedGoogleAccount = {
      ...existing,
      email: normalizedEmail,
      emailVerified: Boolean(params.emailVerified),
      displayName: cleanName || existing.displayName,
      photoURL: params.photoURL ?? existing.photoURL ?? null,
      isOwner,
      linkedFirebaseUids: Array.from(nextLinkedUids),
      lastLoginAt: now,
    };
    store.byGoogleSub[safeSub] = updated;
    saveAccountsStore(store, storePath);
    return updated;
  }

  const accountId = makeCanonicalGoogleAccountId(safeSub);
  const linkedFirebaseUids: string[] = [];
  if (params.firebaseUid && /^[a-zA-Z0-9_-]{1,128}$/.test(params.firebaseUid)) {
    linkedFirebaseUids.push(params.firebaseUid);
    store.byFirebaseUid[params.firebaseUid] = safeSub;
  }
  const created: LinkedGoogleAccount = {
    accountId,
    googleSub: safeSub,
    email: normalizedEmail,
    emailVerified: Boolean(params.emailVerified),
    displayName: cleanName,
    photoURL: params.photoURL ?? null,
    isOwner,
    linkedFirebaseUids,
    createdAt: now,
    lastLoginAt: now,
  };
  store.byGoogleSub[safeSub] = created;
  saveAccountsStore(store, storePath);
  return created;
}

export function getLinkedGoogleAccountBySub(
  googleSub: string,
  storePath = ACCOUNTS_PATH,
): LinkedGoogleAccount | null {
  const safeSub = googleSub.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeSub) return null;
  const store = loadAccountsStore(storePath);
  return store.byGoogleSub[safeSub] ?? null;
}

export function resolveCanonicalAccountIdForFirebaseUser(
  params: {
    firebaseUid: string;
    googleSub?: string | null;
    email?: string | null;
    emailVerified?: boolean;
    displayName?: string | null;
  },
  storePath = ACCOUNTS_PATH,
): { canonicalUid: string; aliasUids: string[] } {
  const store = loadAccountsStore(storePath);
  let sub = params.googleSub ? params.googleSub.trim().replace(/[^a-zA-Z0-9_-]/g, '') : '';
  if (!sub && store.byFirebaseUid[params.firebaseUid]) {
    sub = store.byFirebaseUid[params.firebaseUid];
  }
  if (sub && params.email && params.emailVerified) {
    const account = upsertLinkedGoogleAccount(
      {
        googleSub: sub,
        email: params.email,
        emailVerified: true,
        displayName: params.displayName || params.email,
        firebaseUid: params.firebaseUid,
      },
      storePath,
    );
    const aliases = Array.from(
      new Set([account.accountId, params.firebaseUid, ...account.linkedFirebaseUids]),
    );
    return { canonicalUid: account.accountId, aliasUids: aliases };
  }
  if (sub && store.byGoogleSub[sub]) {
    const account = store.byGoogleSub[sub];
    const aliases = Array.from(
      new Set([account.accountId, params.firebaseUid, ...account.linkedFirebaseUids]),
    );
    return { canonicalUid: account.accountId, aliasUids: aliases };
  }
  return { canonicalUid: params.firebaseUid, aliasUids: [params.firebaseUid] };
}

function loadSessionsDisk(sessionsPath = SESSIONS_PATH): GoogleSessionsStoreFile {
  ensureDataDir();
  if (!fs.existsSync(sessionsPath)) {
    return { bySessionId: {} };
  }
  try {
    const raw = fs.readFileSync(sessionsPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<GoogleSessionsStoreFile>;
    return {
      bySessionId:
        parsed && parsed.bySessionId && typeof parsed.bySessionId === 'object'
          ? parsed.bySessionId
          : {},
    };
  } catch {
    return { bySessionId: {} };
  }
}

function saveSessionsDisk(data: GoogleSessionsStoreFile, sessionsPath = SESSIONS_PATH): void {
  atomicWriteJson(sessionsPath, data);
}

export function createGoogleOAuthSession(
  account: LinkedGoogleAccount,
  googleIdToken?: string,
  sessionsPath = SESSIONS_PATH,
): GoogleOAuthSessionRecord {
  const now = Date.now();
  for (const [sid, entry] of sessionMemoryCache.entries()) {
    if (entry.expiresAt <= now) sessionMemoryCache.delete(sid);
  }
  while (sessionMemoryCache.size >= MAX_SESSIONS) {
    const oldestKey = sessionMemoryCache.keys().next().value;
    if (!oldestKey) break;
    sessionMemoryCache.delete(oldestKey);
  }

  const sessionId = crypto.randomBytes(32).toString('hex');
  const record: GoogleOAuthSessionRecord = {
    sessionId,
    googleSub: account.googleSub,
    accountId: account.accountId,
    email: account.email,
    expiresAt: now + SESSION_TTL_MS,
    createdAt: now,
    googleIdToken,
  };
  sessionMemoryCache.set(sessionId, record);

  const disk = loadSessionsDisk(sessionsPath);
  for (const [sid, entry] of Object.entries(disk.bySessionId)) {
    if (!entry || entry.expiresAt <= now) {
      delete disk.bySessionId[sid];
    }
  }
  const { googleIdToken: _omitSecretToken, ...diskSafeRecord } = record;
  disk.bySessionId[sessionId] = diskSafeRecord;
  saveSessionsDisk(disk, sessionsPath);

  return record;
}

export function getGoogleOAuthSession(
  sessionId: string | undefined,
  sessionsPath = SESSIONS_PATH,
): GoogleOAuthSessionRecord | null {
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length < 16) return null;
  const now = Date.now();
  const mem = sessionMemoryCache.get(sessionId);
  if (mem) {
    if (mem.expiresAt <= now) {
      sessionMemoryCache.delete(sessionId);
      return null;
    }
    return mem;
  }

  const disk = loadSessionsDisk(sessionsPath);
  const stored = disk.bySessionId[sessionId];
  if (!stored) return null;
  if (stored.expiresAt <= now) {
    delete disk.bySessionId[sessionId];
    saveSessionsDisk(disk, sessionsPath);
    return null;
  }
  sessionMemoryCache.set(sessionId, stored);
  return stored;
}

export function deleteGoogleOAuthSession(
  sessionId: string | undefined,
  sessionsPath = SESSIONS_PATH,
): void {
  if (!sessionId) return;
  sessionMemoryCache.delete(sessionId);
  const disk = loadSessionsDisk(sessionsPath);
  if (disk.bySessionId[sessionId]) {
    delete disk.bySessionId[sessionId];
    saveSessionsDisk(disk, sessionsPath);
  }
}

export interface VerifiedGoogleIdTokenPayload {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
}

async function fetchGoogleJwks(forceRefresh = false): Promise<CachedGoogleJwk[]> {
  const cached = globalStore.__kiroGoogleJwksCache;
  if (!forceRefresh && cached && cached.expiresAt > Date.now() && cached.keys.length > 0) {
    return cached.keys;
  }
  const resp = await fetch(GOOGLE_JWKS_URL);
  if (!resp.ok) {
    throw new Error(`Failed to fetch Google OAuth certificates (${resp.status})`);
  }
  const data = (await resp.json()) as { keys?: CachedGoogleJwk[] };
  if (!Array.isArray(data.keys) || data.keys.length === 0) {
    throw new Error('Google JWKS response contained no keys');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;
  globalStore.__kiroGoogleJwksCache = {
    keys: data.keys,
    expiresAt: Date.now() + maxAgeSec * 1000,
  };
  return data.keys;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json) as T;
}

export async function verifyGoogleIdTokenCryptographically(
  idToken: string,
  expectedClientId: string,
  expectedNonce?: string,
): Promise<VerifiedGoogleIdTokenPayload> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Google ID token');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Google ID token signature algorithm');
  }

  let keys = await fetchGoogleJwks(false);
  let matchedKey = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!matchedKey) {
    keys = await fetchGoogleJwks(true);
    matchedKey = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  }
  if (!matchedKey) {
    throw new Error('Google ID token signing key not found');
  }

  const publicKey = crypto.createPublicKey({ key: matchedKey as crypto.JsonWebKey, format: 'jwk' });
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`, 'ascii');
  verifier.end();

  const signatureValid = verifier.verify(publicKey, Buffer.from(sigB64, 'base64url'));
  if (!signatureValid) {
    throw new Error('Google ID token signature verification failed');
  }

  const claims = decodeBase64UrlJson<{
    iss?: string;
    aud?: string;
    azp?: string;
    sub?: string;
    nonce?: string;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
    picture?: string;
    exp?: number;
    iat?: number;
  }>(payloadB64);

  if (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') {
    throw new Error('Invalid Google ID token issuer');
  }
  if (claims.aud !== expectedClientId) {
    throw new Error('Google ID token audience mismatch');
  }
  if (expectedNonce && claims.nonce !== expectedNonce) {
    throw new Error('Google ID token nonce mismatch');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== 'number' || claims.exp < nowSec - 30) {
    throw new Error('Google ID token has expired');
  }
  if (typeof claims.sub !== 'string' || !claims.sub.trim()) {
    throw new Error('Google ID token is missing subject (sub)');
  }
  if (typeof claims.email !== 'string' || !claims.email.includes('@')) {
    throw new Error('Google ID token is missing email');
  }
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  if (!emailVerified) {
    throw new Error('Google account email is not verified');
  }

  return {
    sub: claims.sub.trim(),
    email: claims.email.trim().toLowerCase(),
    emailVerified: true,
    name: (claims.name || claims.email.split('@')[0] || 'لاعب مدينة كيرو').trim().slice(0, 80),
    picture: typeof claims.picture === 'string' ? claims.picture : null,
  };
}

export function formatServerGoogleOAuthError(
  errorCode: string,
  description?: string,
  redirectUri?: string,
): { code: string; messageAr: string } {
  const norm = `${errorCode} ${description || ''}`.toLowerCase();
  if (norm.includes('access_denied')) {
    return {
      code: 'access_denied',
      messageAr:
        'تم رفض المصادقة من Google: إما تم إلغاء الموافقة أو أن تطبيق OAuth Consent Screen في وضع Testing ولم يُضَف بريدك إلى Test users.',
    };
  }
  if (norm.includes('redirect_uri_mismatch')) {
    return {
      code: 'redirect_uri_mismatch',
      messageAr: redirectUri
        ? `عدم تطابق Redirect URI في Google Cloud Console — تأكد من إضافة العنوان الدقيق: ${redirectUri}`
        : 'عدم تطابق Redirect URI في Google Cloud Console.',
    };
  }
  if (norm.includes('deleted_client')) {
    return {
      code: 'deleted_client',
      messageAr:
        'معرّف OAuth Client ID تم حذفه في Google Cloud Console — أنشئ عميل OAuth جديداً وحدث GOOGLE_CLIENT_ID وGOOGLE_CLIENT_SECRET.',
    };
  }
  if (norm.includes('disabled_client')) {
    return {
      code: 'disabled_client',
      messageAr:
        'تم تعطيل OAuth Client في Google Cloud Console — أعد تفعيله أو استخدم عميلاً نشطاً.',
    };
  }
  if (norm.includes('invalid_client') || norm.includes('unauthorized_client')) {
    return {
      code: 'invalid_client',
      messageAr:
        'بيانات GOOGLE_CLIENT_ID أو GOOGLE_CLIENT_SECRET في الخادم غير متطابقة أو نوع التطبيق غير صحيح (يجب أن يكون Web application).',
    };
  }
  if (norm.includes('invalid_scope')) {
    return {
      code: 'invalid_scope',
      messageAr:
        'نطاقات OAuth المطلوبة (openid, email, profile) غير مفعلة في OAuth Consent Screen.',
    };
  }
  if (norm.includes('invalid_grant')) {
    return {
      code: 'invalid_grant',
      messageAr:
        'انتهت صلاحية رمز التحقق (Authorization Code) أو استُخدم مسبقاً — حاول تسجيل الدخول مرة أخرى.',
    };
  }
  if (norm.includes('admin_policy_enforced') || norm.includes('org_internal')) {
    return {
      code: 'org_internal',
      messageAr:
        'نوع التطبيق في Google OAuth Consent Screen مضبوط على Internal — يجب تحويله إلى External ليتمكن اللاعبون من تسجيل الدخول.',
    };
  }
  if (norm.includes('temporarily_unavailable') || norm.includes('server_error')) {
    return {
      code: errorCode || 'server_error',
      messageAr:
        'خوادم Google OAuth غير متاحة مؤقتاً — انتظر لحظة ثم أعد المحاولة.',
    };
  }
  return {
    code: errorCode || 'oauth_error',
    messageAr: description
      ? `فشل تسجيل الدخول عبر Google (${errorCode || 'error'}): ${description}`
      : `فشل تسجيل الدخول عبر Google (${errorCode || 'error'}).`,
  };
}

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  errorCode?: string,
  expectedOrigin?: string,
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : {
        type: 'OAUTH_AUTH_ERROR',
        error: errorMessage || 'فشل تسجيل الدخول عبر Google',
        errorCode: errorCode || 'oauth_error',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOriginJson = JSON.stringify(expectedOrigin || '').replace(/</g, '\\u003c');
  const titleText = success ? 'تم ربط حساب Google بنجاح' : 'تعذر إتمام تسجيل الدخول';
  const bodyText = success
    ? 'تم توثيق حساب Google بنجاح. سيتم إغلاق هذه النافذة تلقائياً...'
    : errorMessage || 'تعذر إتمام المصادقة. يمكنك إغلاق هذه النافذة والمحاولة مجدداً.';

  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtmlText(titleText)}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0a0712; color: #f4f1fb; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .card { max-width: 440px; background: #140e24; border: 1px solid rgba(168, 85, 247, 0.38); border-radius: 14px; padding: 24px; }
      h1 { font-size: 18px; margin: 0 0 10px; color: ${success ? '#34d399' : '#fb7185'}; }
      p { font-size: 14px; line-height: 1.7; margin: 0 0 16px; color: #d5cde8; word-break: break-word; }
      a.btn { display: inline-block; padding: 9px 18px; border-radius: 8px; background: #7c3aed; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${escapeHtmlText(titleText)}</h1>
      <p>${escapeHtmlText(bodyText)}</p>
      <a class="btn" href="/">العودة إلى اللعبة</a>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        var targetOrigin = ${safeOriginJson} || window.location.origin;
        try {
          if (window.opener) {
            window.opener.postMessage(msg, targetOrigin);
            window.close();
            return;
          }
        } catch (e) {}
        if (msg.type === 'OAUTH_AUTH_SUCCESS') {
          window.location.href = '/';
        }
      })();
    </script>
  </body>
</html>`;
}
