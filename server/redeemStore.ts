import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { RedeemCodeHistoryEntry } from '../src/types/game.ts';
import {
  normalizeRedeemCodeInput,
  REDEEM_CODE_DEFINITIONS,
  resolveRedeemCodeReward,
} from './redeemCodes.ts';

export interface RedeemStoreData {
  byPlayerUid: Record<string, Record<string, RedeemCodeHistoryEntry>>;
}

const DEFAULT_STORE_PATH = path.resolve(process.cwd(), 'data', 'redeem-codes-store.json');
const memoryCacheByPath = new Map<string, RedeemStoreData>();

function ensureDir(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown): void {
  ensureDir(filePath);
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadStore(storePath = DEFAULT_STORE_PATH): RedeemStoreData {
  const cached = memoryCacheByPath.get(storePath);
  if (cached) return cached;
  ensureDir(storePath);
  if (!fs.existsSync(storePath)) {
    const empty: RedeemStoreData = { byPlayerUid: {} };
    atomicWriteJson(storePath, empty);
    memoryCacheByPath.set(storePath, empty);
    return empty;
  }
  try {
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<RedeemStoreData>;
    const normalized: RedeemStoreData = {
      byPlayerUid:
        parsed && parsed.byPlayerUid && typeof parsed.byPlayerUid === 'object'
          ? parsed.byPlayerUid
          : {},
    };
    memoryCacheByPath.set(storePath, normalized);
    return normalized;
  } catch {
    const empty: RedeemStoreData = { byPlayerUid: {} };
    atomicWriteJson(storePath, empty);
    memoryCacheByPath.set(storePath, empty);
    return empty;
  }
}

function saveStore(store: RedeemStoreData, storePath = DEFAULT_STORE_PATH): void {
  memoryCacheByPath.set(storePath, store);
  atomicWriteJson(storePath, store);
}

export function getPlayerRedeemHistory(
  playerUid: string,
  storePath = DEFAULT_STORE_PATH,
): RedeemCodeHistoryEntry[] {
  if (!playerUid || typeof playerUid !== 'string') return [];
  const store = loadStore(storePath);
  const userMap = store.byPlayerUid[playerUid];
  if (!userMap || typeof userMap !== 'object') return [];
  return Object.values(userMap).sort((a, b) => b.redeemedAt - a.redeemedAt);
}

export type RedeemAttemptResult =
  | {
      ok: true;
      entry: RedeemCodeHistoryEntry;
      redeemedCodes: string[];
    }
  | {
      ok: false;
      status: 400 | 404 | 409;
      code: 'INVALID_FORMAT' | 'UNKNOWN_CODE' | 'ALREADY_REDEEMED';
      error: string;
    };

export function redeemCodeForPlayer(
  playerUid: string,
  rawCodeInput: unknown,
  storePath = DEFAULT_STORE_PATH,
): RedeemAttemptResult {
  const normalizedCode = normalizeRedeemCodeInput(rawCodeInput);
  if (!normalizedCode || normalizedCode.length < 3 || normalizedCode.length > 32) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_FORMAT',
      error: 'يرجى إدخال كود صحيح لاستبداله',
    };
  }

  if (!Object.prototype.hasOwnProperty.call(REDEEM_CODE_DEFINITIONS, normalizedCode)) {
    return {
      ok: false,
      status: 404,
      code: 'UNKNOWN_CODE',
      error: 'الكود غير صحيح أو غير موجود',
    };
  }

  const store = loadStore(storePath);
  const existingUserMap = store.byPlayerUid[playerUid] ?? {};

  // Strictly per-account one-time check; no global usage limit so other players are never blocked.
  if (Object.prototype.hasOwnProperty.call(existingUserMap, normalizedCode)) {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_REDEEMED',
      error: 'تم استبدال هذا الكود مسبقاً على حسابك ولا يمكن استخدامه مرة أخرى',
    };
  }

  const reward = resolveRedeemCodeReward(normalizedCode);
  if (!reward) {
    return {
      ok: false,
      status: 404,
      code: 'UNKNOWN_CODE',
      error: 'الكود غير صحيح أو غير موجود',
    };
  }

  const entry: RedeemCodeHistoryEntry = {
    code: normalizedCode,
    redeemedAt: Date.now(),
    titleAr: reward.titleAr,
    summaryAr: reward.summaryAr,
    reward,
  };

  store.byPlayerUid[playerUid] = {
    ...existingUserMap,
    [normalizedCode]: entry,
  };
  saveStore(store, storePath);

  return {
    ok: true,
    entry,
    redeemedCodes: Object.keys(store.byPlayerUid[playerUid]),
  };
}

export function clearRedeemStoreCacheForTests(storePath?: string): void {
  if (storePath) {
    memoryCacheByPath.delete(storePath);
  } else {
    memoryCacheByPath.clear();
  }
}
