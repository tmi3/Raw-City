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

function normalizeAliasUids(playerUidOrAliases: string | string[]): string[] {
  const list = Array.isArray(playerUidOrAliases) ? playerUidOrAliases : [playerUidOrAliases];
  return Array.from(new Set(list.filter((uid): uid is string => typeof uid === 'string' && uid.trim().length > 0)));
}

export function getPlayerRedeemHistory(
  playerUidOrAliases: string | string[],
  storePath = DEFAULT_STORE_PATH,
): RedeemCodeHistoryEntry[] {
  const aliases = normalizeAliasUids(playerUidOrAliases);
  if (aliases.length === 0) return [];
  const store = loadStore(storePath);
  const merged = new Map<string, RedeemCodeHistoryEntry>();
  for (const uid of aliases) {
    const userMap = store.byPlayerUid[uid];
    if (!userMap || typeof userMap !== 'object') continue;
    for (const entry of Object.values(userMap)) {
      if (entry && entry.code && !merged.has(entry.code)) {
        merged.set(entry.code, entry);
      }
    }
  }
  return Array.from(merged.values()).sort((a, b) => b.redeemedAt - a.redeemedAt);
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
  playerUidOrAliases: string | string[],
  rawCodeInput: unknown,
  storePath = DEFAULT_STORE_PATH,
): RedeemAttemptResult {
  const aliases = normalizeAliasUids(playerUidOrAliases);
  const canonicalUid = aliases[0] || '';
  const normalizedCode = normalizeRedeemCodeInput(rawCodeInput);
  if (!canonicalUid || !normalizedCode || normalizedCode.length < 3 || normalizedCode.length > 32) {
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

  // Strictly per-account one-time check across canonical ID & any linked prior Firebase UIDs
  for (const uid of aliases) {
    const aliasMap = store.byPlayerUid[uid];
    if (aliasMap && Object.prototype.hasOwnProperty.call(aliasMap, normalizedCode)) {
      return {
        ok: false,
        status: 409,
        code: 'ALREADY_REDEEMED',
        error: 'تم استبدال هذا الكود مسبقاً على حسابك ولا يمكن استخدامه مرة أخرى',
      };
    }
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

  const existingCanonicalMap = store.byPlayerUid[canonicalUid] ?? {};
  store.byPlayerUid[canonicalUid] = {
    ...existingCanonicalMap,
    [normalizedCode]: entry,
  };
  saveStore(store, storePath);

  const mergedCodes = new Set<string>();
  for (const uid of aliases) {
    const aliasMap = store.byPlayerUid[uid];
    if (aliasMap) {
      for (const code of Object.keys(aliasMap)) mergedCodes.add(code);
    }
  }

  return {
    ok: true,
    entry,
    redeemedCodes: Array.from(mergedCodes),
  };
}

export function clearRedeemStoreCacheForTests(storePath?: string): void {
  if (storePath) {
    memoryCacheByPath.delete(storePath);
  } else {
    memoryCacheByPath.clear();
  }
}
