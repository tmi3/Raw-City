import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ServerPlayerSaveEnvelope {
  accountId: string;
  saveRevision: number;
  updatedAt: number;
  save: Record<string, unknown>;
  backupSave?: Record<string, unknown> | null;
}

interface ServerPlayerSavesFile {
  byAccountId: Record<string, ServerPlayerSaveEnvelope>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SAVES_FILE_PATH = path.join(DATA_DIR, 'player-account-saves.json');

const globalStore = globalThis as typeof globalThis & {
  __kiroServerPlayerSavesCache?: ServerPlayerSavesFile;
};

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

function loadFile(filePath = SAVES_FILE_PATH): ServerPlayerSavesFile {
  if (filePath === SAVES_FILE_PATH && globalStore.__kiroServerPlayerSavesCache) {
    return globalStore.__kiroServerPlayerSavesCache;
  }
  ensureDir(filePath);
  if (!fs.existsSync(filePath)) {
    const empty: ServerPlayerSavesFile = { byAccountId: {} };
    atomicWriteJson(filePath, empty);
    if (filePath === SAVES_FILE_PATH) globalStore.__kiroServerPlayerSavesCache = empty;
    return empty;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerPlayerSavesFile>;
    const normalized: ServerPlayerSavesFile = {
      byAccountId:
        parsed && parsed.byAccountId && typeof parsed.byAccountId === 'object'
          ? parsed.byAccountId
          : {},
    };
    if (filePath === SAVES_FILE_PATH) globalStore.__kiroServerPlayerSavesCache = normalized;
    return normalized;
  } catch {
    const empty: ServerPlayerSavesFile = { byAccountId: {} };
    atomicWriteJson(filePath, empty);
    if (filePath === SAVES_FILE_PATH) globalStore.__kiroServerPlayerSavesCache = empty;
    return empty;
  }
}

function saveFile(data: ServerPlayerSavesFile, filePath = SAVES_FILE_PATH): void {
  if (filePath === SAVES_FILE_PATH) globalStore.__kiroServerPlayerSavesCache = data;
  atomicWriteJson(filePath, data);
}

export function serverSaveHasRealProgress(save: Record<string, unknown> | null | undefined): boolean {
  if (!save || typeof save !== 'object') return false;
  const level = typeof save.level === 'number' ? save.level : 1;
  const xp = typeof save.xp === 'number' ? save.xp : 0;
  const coins = typeof save.coins === 'number' ? save.coins : 120;
  const shadowShards = typeof save.shadowShards === 'number' ? save.shadowShards : 0;
  const playTimeSeconds = typeof save.playTimeSeconds === 'number' ? save.playTimeSeconds : 0;
  const invLen = Array.isArray(save.inventory) ? save.inventory.length : 0;
  const shadowsLen = Array.isArray(save.shadows) ? save.shadows.length : 0;
  const missionsLen = Array.isArray(save.completedMissionIds) ? save.completedMissionIds.length : 0;
  const redeemedLen =
    save.redeemState &&
    typeof save.redeemState === 'object' &&
    Array.isArray((save.redeemState as { redeemedCodes?: unknown[] }).redeemedCodes)
      ? ((save.redeemState as { redeemedCodes: unknown[] }).redeemedCodes.length)
      : 0;
  return (
    level > 1 ||
    xp > 0 ||
    coins !== 120 ||
    shadowShards > 0 ||
    playTimeSeconds > 0 ||
    invLen > 0 ||
    shadowsLen > 2 ||
    missionsLen > 0 ||
    redeemedLen > 0 ||
    Boolean(save.starterChestOpened) ||
    Boolean(save.starterChestClaimed)
  );
}

export function getServerPlayerSave(
  accountIds: string[],
  filePath = SAVES_FILE_PATH,
): ServerPlayerSaveEnvelope | null {
  const store = loadFile(filePath);
  let best: ServerPlayerSaveEnvelope | null = null;
  for (const id of accountIds) {
    if (!id || !store.byAccountId[id]) continue;
    const candidate = store.byAccountId[id];
    if (!best) {
      best = candidate;
      continue;
    }
    const bestProgressed = serverSaveHasRealProgress(best.save);
    const candidateProgressed = serverSaveHasRealProgress(candidate.save);
    if (candidateProgressed && !bestProgressed) {
      best = candidate;
    } else if (candidateProgressed === bestProgressed) {
      if ((candidate.saveRevision ?? 0) > (best.saveRevision ?? 0)) {
        best = candidate;
      } else if (
        (candidate.saveRevision ?? 0) === (best.saveRevision ?? 0) &&
        (candidate.updatedAt ?? 0) > (best.updatedAt ?? 0)
      ) {
        best = candidate;
      }
    }
  }
  return best;
}

export function putServerPlayerSave(
  accountId: string,
  incomingSave: Record<string, unknown>,
  options?: { allowOverwriteWithDefault?: boolean },
  filePath = SAVES_FILE_PATH,
): { saved: boolean; envelope: ServerPlayerSaveEnvelope } {
  const store = loadFile(filePath);
  const existing = store.byAccountId[accountId];
  const incomingHasProgress = serverSaveHasRealProgress(incomingSave);

  if (
    existing &&
    serverSaveHasRealProgress(existing.save) &&
    !incomingHasProgress &&
    !options?.allowOverwriteWithDefault
  ) {
    return { saved: false, envelope: existing };
  }

  const nextRevision = Math.max(
    existing?.saveRevision ?? 0,
    typeof incomingSave.saveRevision === 'number' && Number.isFinite(incomingSave.saveRevision)
      ? Math.max(0, Math.floor(incomingSave.saveRevision))
      : 0,
  ) + 1;

  const stampedSave: Record<string, unknown> = {
    ...incomingSave,
    playerId: accountId,
    saveRevision: nextRevision,
    lastSavedAt: Date.now(),
  };

  const nextBackup =
    existing && serverSaveHasRealProgress(existing.save) && !incomingHasProgress
      ? existing.save
      : existing?.backupSave ?? (incomingHasProgress ? stampedSave : null);

  const envelope: ServerPlayerSaveEnvelope = {
    accountId,
    saveRevision: nextRevision,
    updatedAt: Date.now(),
    save: stampedSave,
    backupSave: nextBackup,
  };

  store.byAccountId[accountId] = envelope;
  saveFile(store, filePath);
  return { saved: true, envelope };
}
