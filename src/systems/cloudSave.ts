import {
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type FieldValue,
} from 'firebase/firestore';
import type {
  CitadelSaveState,
  CityConquestSaveState,
  DailyMissionsSaveState,
  GameSettings,
  KingdomDefenseSaveState,
  KingdomWarSaveState,
  MilitaryBaseSaveState,
  PlayerRankSaveState,
  RandomGateSaveState,
  RawCityLifeSaveState,
  RedeemSaveState,
  SaveData,
  TojiInvasionSaveState,
} from '../types/game';
import { TEMPORARY_ALL_PLAYERS_LEVEL_35 } from '../types/game';
import {
  auth,
  db,
  firebaseProjectId,
  firestoreDatabaseId,
  getDocFresh,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  isOfflineError,
  isQuotaExceededError,
  OperationType,
} from './firebase';
import {
  archiveLocalBackupSave,
  chooseSafestSave,
  createDefaultCityConquestState,
  createDefaultKingdomDefenseState,
  createDefaultKingdomWarState,
  createDefaultTojiInvasionState,
  createFreshSave,
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  hasRealProgress,
  isForeignFirebaseUid,
  isUntouchedDefaultSave,
  loadSettings,
  normalizeCityConquestState,
  normalizeRedeemState,
  normalizeSaveData,
  normalizeSettings,
  normalizeTojiInvasionState,
  persistSaveData,
  saveSettings,
} from './storage';
import { createDefaultRandomGateState } from '../world/randomGates';
import { normalizeDailyMissionsState } from './dailyMissions';
import {
  createDefaultRawCityLifeState,
  normalizeRawCityLifeState,
} from '../world/rawCityLifeData';
import {
  createDefaultMilitaryBaseState,
  normalizeMilitaryBaseState,
} from '../world/militaryBaseData';
import { normalizePlayerRankState } from '../world/playerRank';
import { normalizeCitadelSaveState } from '../world/citadelData';
import {
  getAllCatalogItems,
  syncOwnerCatalogInventory,
} from '../world/items';
import {
  clampUtf8String,
  isVerifiedActiveOwnerIdentity,
  isVerifiedCloudOwnerIdentity,
  isVerifiedFirebaseOwner,
  OWNER_EMAIL,
  OWNER_FULL_PERMISSIONS,
  PLAYER_DEFAULT_PERMISSIONS,
  syncOwnerAdminDocInFirestore,
  type OwnerAdminPermissions,
} from './ownerAccount';

export type CloudWriteKind =
  | 'autosave'
  | 'manual'
  | 'migration'
  | 'backup'
  | 'explicit_reset'
  | 'restore';

export type CloudSyncStatus =
  | 'unconfigured'
  | 'signed_out'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'quota_exceeded'
  | 'error';

export interface CloudUserIdentity {
  uid: string;
  displayName: string;
  email: string | null;
  emailVerified: boolean;
  photoURL: string | null;
  providerId: string | null;
  googleVerifiedEmail: string | null;
  isVerifiedOwner: boolean;
  isAnonymous?: boolean;
  hasGoogleLinked?: boolean;
  authSource?: 'firebase' | 'server_oauth';
}

export interface CloudSaveFlags {
  starterChestOpened: boolean;
  starterChestClaimed: boolean;
  arsenalChestClaimed: boolean;
  preBossGiftOpened: boolean;
  preBossGiftClaimed: boolean;
  firstGuardianDefeated: boolean;
  guardianClearCount: number;
  secondBossDefeated: boolean;
  darknessKingClearCount: number;
  darknessKingIntroSeen: boolean;
  sasukeClearCount: number;
  varkonShadowFirstClearAttemptUsed: boolean;
  bossRewardRunSeq: number;
  devCoinsClaimed: boolean;
  voidSwordShopNotified: boolean;
}

export interface MutableCloudSaveFields {
  schemaVersion: number;
  saveRevision: number;
  lastWriteKind: CloudWriteKind;
  migratedFromLegacy: boolean;
  lastSavedAt: number;
  updatedAt: FieldValue;
  version: number;
  currentDistrict: string;
  playTimeSeconds: number;
  level: number;
  xp: number;
  coins: number;
  shadowShards: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  playerPosition: { x: number; y: number; z: number };
  playerRotationY: number;
  cameraYaw: number;
  cameraPitch: number;
  equipped: {
    hoodieId: string | null;
    shirtId: string | null;
    pantsId: string | null;
    shoesId: string | null;
    swordId: string | null;
    crownId: string | null;
  };
  inventory: Record<string, unknown>[];
  shadows: Record<string, unknown>[];
  summonedShadowIds: string[];
  equippedShadowId: string | null;
  retiredStarterShadowIds: string[];
  discoveredLandmarks: string[];
  completedMissionIds: string[];
  unlockedAchievements: string[];
  claimedBossShardRewardIds: string[];
  bossExtractionAttempts: Record<string, number>;
  flags: CloudSaveFlags;
  settings: GameSettings;
  kingdomWar: Record<string, unknown>;
  kingdomDefense: Record<string, unknown>;
  randomGates: Record<string, unknown>;
}

export interface FullCloudSaveDoc extends MutableCloudSaveFields {
  ownerUid: string;
  playerId: string;
  slotId: string;
  createdAt: FieldValue;
}

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeSlotId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'main';
}

export function getPrivateMapSlotId(mapId: string): string {
  return sanitizeSlotId(`private_${mapId}`);
}

export function toCloudUserIdentity(user: User): CloudUserIdentity {
  const googleProviderInfo = Array.isArray(user.providerData)
    ? user.providerData.find((p) => p.providerId === 'google.com')
    : undefined;
  const providerId = googleProviderInfo?.providerId ?? user.providerData?.[0]?.providerId ?? null;
  const googleVerifiedEmail = googleProviderInfo?.email ?? user.email ?? null;
  const base = {
    uid: user.uid,
    displayName: clampUtf8String(
      user.displayName || user.email?.split('@')[0],
      80,
      'لاعب مدينة كيرو',
    ),
    email: user.email ?? null,
    emailVerified: Boolean(user.emailVerified),
    photoURL: user.photoURL ?? null,
    providerId,
    googleVerifiedEmail,
    isAnonymous: Boolean(user.isAnonymous),
    hasGoogleLinked: Boolean(googleProviderInfo),
  };
  return {
    ...base,
    isVerifiedOwner:
      isVerifiedFirebaseOwner(user) &&
      isVerifiedCloudOwnerIdentity({
        ...base,
        isAnonymous: user.isAnonymous,
      }),
  };
}

export function buildPlayerProfileRoleFields(identity: CloudUserIdentity): {
  role: 'OWNER' | 'PLAYER';
  isOwner: boolean;
  unlimitedCoins: boolean;
  permissions: OwnerAdminPermissions;
} {
  const liveOwner = isVerifiedActiveOwnerIdentity(identity);
  if (liveOwner) {
    return {
      role: 'OWNER',
      isOwner: true,
      unlimitedCoins: true,
      permissions: { ...OWNER_FULL_PERMISSIONS },
    };
  }
  return {
    role: 'PLAYER',
    isOwner: false,
    unlimitedCoins: false,
    permissions: { ...PLAYER_DEFAULT_PERMISSIONS },
  };
}

function toSafeInt(val: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.trunc(Math.round(val)) : fallback;
  return Math.max(min, Math.min(max, n));
}

function toSafeNum(val: unknown, fallback: number, min = -1e12, max = 1e12): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Recursively strips undefined, NaN, Infinity, and functions so every map/list
 * stored in Firestore is valid native Firestore data (zero JSON strings).
 */
export function stripUndefinedForFirestore<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as T;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((entry) => entry !== undefined && typeof entry !== 'function')
      .map((entry) => stripUndefinedForFirestore(entry)) as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function') continue;
      out[k] = stripUndefinedForFirestore(v);
    }
    return out as T;
  }
  return value;
}

function boundKingdomWar(raw: KingdomWarSaveState | undefined): Record<string, unknown> {
  const base = raw ?? createDefaultKingdomWarState();
  const bounded: KingdomWarSaveState = {
    ...base,
    attackPaused: false,
    pauseStateManaged: true,
    pausedCountdownRemainingMs: null,
    pausedMonstersRemaining: null,
    ...(Array.isArray(base.preservedMonsters)
      ? { preservedMonsters: base.preservedMonsters.slice(0, 120) }
      : {}),
    ...(Array.isArray(base.preservedBosses)
      ? { preservedBosses: base.preservedBosses.slice(0, 10) }
      : {}),
    ...(Array.isArray(base.preservedProjectiles)
      ? { preservedProjectiles: base.preservedProjectiles.slice(0, 60) }
      : {}),
    ...(Array.isArray(base.preservedRemnants)
      ? { preservedRemnants: base.preservedRemnants.slice(0, 12) }
      : {}),
    ...(Array.isArray(base.preservedGuards)
      ? { preservedGuards: base.preservedGuards.slice(0, 40) }
      : {}),
    occupiedDistrictsCleared: (base.occupiedDistrictsCleared ?? []).slice(0, 40),
  };
  return stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
}

function boundKingdomDefense(raw: KingdomDefenseSaveState | undefined): Record<string, unknown> {
  const base = raw ?? createDefaultKingdomDefenseState();
  const bounded: KingdomDefenseSaveState = {
    ...base,
    raiders: (base.raiders ?? []).slice(0, 40),
    frontierProjectiles: (base.frontierProjectiles ?? []).slice(0, 40),
  };
  return stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
}

function boundCityConquest(raw: CityConquestSaveState | undefined): Record<string, unknown> {
  const base = raw ? normalizeCityConquestState(raw) : createDefaultCityConquestState();
  const bounded: CityConquestSaveState = {
    ...base,
    armyUnits: (base.armyUnits ?? []).slice(0, 64),
    shadowAssignments: (base.shadowAssignments ?? []).slice(0, 40),
    ownedWallTiers: (base.ownedWallTiers ?? []).slice(0, 8),
    purchasedBuildings: (base.purchasedBuildings ?? []).slice(0, 48),
  };
  return stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
}

function boundRawCityLife(raw: RawCityLifeSaveState | undefined): Record<string, unknown> {
  const base = raw ? normalizeRawCityLifeState(raw) : createDefaultRawCityLifeState();
  const bounded: RawCityLifeSaveState = {
    ...base,
    houses: (base.houses ?? []).slice(0, 20),
    families: (base.families ?? []).slice(0, 24),
    citizens: (base.citizens ?? []).slice(0, 40),
    shops: (base.shops ?? []).slice(0, 12),
    ledger: (base.ledger ?? []).slice(0, 60),
  };
  return stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
}

function boundMilitaryBase(raw: MilitaryBaseSaveState | undefined): Record<string, unknown> {
  const base = raw ? normalizeMilitaryBaseState(raw) : createDefaultMilitaryBaseState();
  const bounded: MilitaryBaseSaveState = {
    ...base,
    soldiers: (base.soldiers ?? []).slice(0, 32),
    shadowAssignments: (base.shadowAssignments ?? []).slice(0, 20),
    buildings: (base.buildings ?? []).slice(0, 16),
    targets: (base.targets ?? []).slice(0, 10),
    facilities: (base.facilities ?? []).slice(0, 5),
    missionResults: (base.missionResults ?? []).slice(-20),
    incomingThreats: (base.incomingThreats ?? []).slice(0, 8),
    logs: (base.logs ?? []).slice(-45),
  };
  return stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
}

function boundTojiInvasion(raw: TojiInvasionSaveState | undefined): Record<string, unknown> {
  const base = raw ? normalizeTojiInvasionState(raw) : createDefaultTojiInvasionState();
  return stripUndefinedForFirestore(base) as unknown as Record<string, unknown>;
}

function boundRandomGates(
  raw: RandomGateSaveState | undefined,
  cityConquest?: CityConquestSaveState,
  rawCityLife?: RawCityLifeSaveState,
  militaryBase?: MilitaryBaseSaveState,
  tojiInvasion?: TojiInvasionSaveState,
  playerBoosts?: { coinsBoost2xRemainingSec: number; xpBoost2xRemainingSec: number },
  dailyMissions?: DailyMissionsSaveState,
  playerSeedHint?: string,
  gojoState?: { gojoClearCount: number; infinityAbilityUnlocked: boolean },
  redeemState?: RedeemSaveState,
  itachiState?: { itachiClearCount: number },
  playerRank?: PlayerRankSaveState,
  citadel?: CitadelSaveState,
): Record<string, unknown> {
  const base = raw ?? createDefaultRandomGateState();
  const bounded: RandomGateSaveState = {
    ...base,
    claimedEventIds: (base.claimedEventIds ?? []).slice(-100),
    activeGate: base.activeGate
      ? {
          ...base.activeGate,
          monsters: (base.activeGate.monsters ?? []).slice(0, 60),
        }
      : null,
  };
  const out = stripUndefinedForFirestore(bounded) as unknown as Record<string, unknown>;
  out.__cityConquest = boundCityConquest(cityConquest);
  out.__rawCityLife = boundRawCityLife(rawCityLife);
  out.__militaryBase = boundMilitaryBase(militaryBase);
  out.__tojiInvasion = boundTojiInvasion(tojiInvasion);
  out.__dailyMissions = stripUndefinedForFirestore(
    normalizeDailyMissionsState(dailyMissions, playerSeedHint),
  );
  if (playerBoosts) {
    out.__playerBoosts = {
      coinsBoost2xRemainingSec: toSafeInt(playerBoosts.coinsBoost2xRemainingSec, 0, 0, 86400),
      xpBoost2xRemainingSec: toSafeInt(playerBoosts.xpBoost2xRemainingSec, 0, 0, 86400),
    };
  }
  if (gojoState) {
    out.__gojoState = {
      gojoClearCount: toSafeInt(gojoState.gojoClearCount, 0, 0, 100000),
      infinityAbilityUnlocked: Boolean(gojoState.infinityAbilityUnlocked),
    };
  }
  if (redeemState) {
    const cleanRedeem = normalizeRedeemState(redeemState);
    out.__redeemState = stripUndefinedForFirestore({
      redeemedCodes: cleanRedeem.redeemedCodes,
      luckBoost2xRemainingSec: cleanRedeem.luckBoost2xRemainingSec,
      powerBoost50RemainingSec: cleanRedeem.powerBoost50RemainingSec,
      damageBoost25RemainingSec: cleanRedeem.damageBoost25RemainingSec,
      lifelongCoinBonusPct: cleanRedeem.lifelongCoinBonusPct,
      temporaryInfinityExpiresAtMs: cleanRedeem.temporaryInfinityExpiresAtMs,
      temporaryGojoOutfitExpiresAtMs: cleanRedeem.temporaryGojoOutfitExpiresAtMs,
    });
  }
  if (itachiState) {
    out.__itachiState = {
      itachiClearCount: toSafeInt(itachiState.itachiClearCount, 0, 0, 100000),
    };
  }
  if (playerRank) {
    out.__playerRank = stripUndefinedForFirestore(normalizePlayerRankState(playerRank));
  }
  if (citadel) {
    out.__citadelTower = stripUndefinedForFirestore(normalizeCitadelSaveState(citadel));
  }
  return out;
}

function boundExtractionAttempts(raw: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 100) break;
    if (typeof k === 'string' && k.length > 0 && k.length <= 128) {
      out[k] = toSafeInt(v, 0, 0, 10_000_000);
      count++;
    }
  }
  return out;
}

const ASTRAL_FLAG_DEFEATED = 'flag:astral-titan-defeated';
const ASTRAL_FLAG_REWARD = 'flag:astral-titan-reward-claimed';
const ASTRAL_FLAG_EXTRACTED = 'flag:astral-titan-shadow-extracted';
const ASTRAL_FLAG_PORTAL = 'flag:astral-titan-portal-unlocked';
const LEGACY_ASTRAL_FLAG_DEFEATED = '__flag:astral-titan-defeated';
const LEGACY_ASTRAL_FLAG_REWARD = '__flag:astral-titan-reward-claimed';
const LEGACY_ASTRAL_FLAG_EXTRACTED = '__flag:astral-titan-shadow-extracted';
const LEGACY_ASTRAL_FLAG_PORTAL = '__flag:astral-titan-portal-unlocked';
const ALL_ASTRAL_FLAG_IDS = new Set([
  ASTRAL_FLAG_DEFEATED,
  ASTRAL_FLAG_REWARD,
  ASTRAL_FLAG_EXTRACTED,
  ASTRAL_FLAG_PORTAL,
  LEGACY_ASTRAL_FLAG_DEFEATED,
  LEGACY_ASTRAL_FLAG_REWARD,
  LEGACY_ASTRAL_FLAG_EXTRACTED,
  LEGACY_ASTRAL_FLAG_PORTAL,
]);
const ASTRAL_KEY_CLEARS = 'astral-titan-clear-count';
const ASTRAL_KEY_SAVED_HP = 'astral-titan-saved-hp';
const LEGACY_ASTRAL_KEY_CLEARS = '__astral-titan-clear-count';
const LEGACY_ASTRAL_KEY_SAVED_HP = '__astral-titan-saved-hp';
const RAGNA_KEY_CLEARS = 'ragna-clear-count';
const ELEMENTAL_KEY_CLEARS = 'elemental-clear-count';
const MUZAN_KEY_CLEARS = 'muzan-clear-count';

const HOUSE_TOKEN_PREFIX = 'house:';
const HOUSE_OWNED_MEDIUM = 'house:owned:medium-house';
const HOUSE_OWNED_MASTER = 'house:owned:master-house';
const HOUSE_ACTIVE_PREFIX = 'house:active:';
const HOUSE_GUARD0_PREFIX = 'house:guard0:';
const HOUSE_GUARD1_PREFIX = 'house:guard1:';
const TOJI_FLAG_TRIGGERED = 'flag:toji-invasion-triggered';
const TOJI_FLAG_DEFEATED = 'flag:toji-invasion-defeated';
const TOJI_FLAG_REWARD = 'flag:toji-invasion-reward-claimed';
const ALL_TOJI_FLAGS = new Set([TOJI_FLAG_TRIGGERED, TOJI_FLAG_DEFEATED, TOJI_FLAG_REWARD]);

/**
 * Builds the exact mutable Firestore payload adhering strictly to
 * firebase-blueprint.json & firestore.rules.
 */
export function buildMutableCloudSavePayload(
  save: SaveData,
  saveRevision: number,
  writeKind: CloudWriteKind,
  updatedAtValue: FieldValue = serverTimestamp(),
): MutableCloudSaveFields {
  const normalized = normalizeSaveData(save);
  if (!normalized) {
    throw new Error('Cannot serialize invalid SaveData for cloud sync.');
  }

  const normalizeNullableId = (val: unknown): string | null =>
    typeof val === 'string' && val.length >= 1 && val.length <= 128 ? val : null;

  const normalizeStrList = (arr: unknown, maxLen: number): string[] => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const v of arr) {
      if (typeof v === 'string' && v.length >= 1 && v.length <= 128 && !seen.has(v)) {
        seen.add(v);
        out.push(v);
        if (out.length >= maxLen) break;
      }
    }
    return out;
  };

  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    saveRevision: toSafeInt(saveRevision, 1, 1),
    lastWriteKind: writeKind,
    migratedFromLegacy: Boolean(normalized.migratedFromLegacy || writeKind === 'migration'),
    lastSavedAt: toSafeInt(normalized.lastSavedAt || Date.now(), Date.now(), 0),
    updatedAt: updatedAtValue,
    version: toSafeInt(normalized.version, CURRENT_SAVE_SCHEMA_VERSION, 1, 100),
    currentDistrict: clampUtf8String(normalized.currentDistrict, 120, 'باب السلام وساحة الياسمين'),
    playTimeSeconds: toSafeNum(normalized.playTimeSeconds, 0, 0),
    level: toSafeInt(normalized.level, 1, 1, 10000),
    xp: toSafeNum(normalized.xp, 0, 0),
    coins: toSafeNum(normalized.coins, 120, 0),
    shadowShards: toSafeInt(normalized.shadowShards, 0, 0),
    hp: toSafeNum(normalized.hp, 100, 1),
    maxHp: toSafeNum(normalized.maxHp, 100, 1),
    energy: toSafeNum(normalized.energy, 100, 0),
    maxEnergy: toSafeNum(normalized.maxEnergy, 100, 1),
    playerPosition: {
      x: toSafeNum(normalized.playerPosition.x, 0),
      y: toSafeNum(normalized.playerPosition.y, 0.12),
      z: toSafeNum(normalized.playerPosition.z, 16),
    },
    playerRotationY: toSafeNum(normalized.playerRotationY, Math.PI),
    cameraYaw: toSafeNum(normalized.cameraYaw, Math.PI),
    cameraPitch: toSafeNum(normalized.cameraPitch, 0.28),
    equipped: {
      hoodieId: normalizeNullableId(normalized.equipped.hoodieId),
      shirtId: normalizeNullableId(normalized.equipped.shirtId),
      pantsId: normalizeNullableId(normalized.equipped.pantsId),
      shoesId: normalizeNullableId(normalized.equipped.shoesId),
      swordId: normalizeNullableId(normalized.equipped.swordId),
      crownId: normalizeNullableId(normalized.equipped.crownId),
    },
    inventory: (normalized.inventory ?? [])
      .filter((entry) => Boolean(entry && typeof entry === 'object' && !Array.isArray(entry)))
      .slice(0, 250)
      .map((item) => stripUndefinedForFirestore(item) as unknown as Record<string, unknown>),
    shadows: (normalized.shadows ?? [])
      .filter((entry) => Boolean(entry && typeof entry === 'object' && !Array.isArray(entry)))
      .slice(0, 150)
      .map((shadow) => stripUndefinedForFirestore(shadow) as unknown as Record<string, unknown>),
    summonedShadowIds: normalizeStrList(normalized.summonedShadowIds, 20),
    equippedShadowId: normalizeNullableId(normalized.equippedShadowId),
    retiredStarterShadowIds: normalizeStrList(normalized.retiredStarterShadowIds, 20),
    discoveredLandmarks: normalizeStrList(normalized.discoveredLandmarks, 100),
    completedMissionIds: normalizeStrList(normalized.completedMissionIds, 200),
    unlockedAchievements: normalizeStrList(normalized.unlockedAchievements, 100),
    claimedBossShardRewardIds: normalizeStrList(
      [
        ...(normalized.claimedBossShardRewardIds ?? []).filter(
          (id) =>
            !ALL_ASTRAL_FLAG_IDS.has(id) &&
            !ALL_TOJI_FLAGS.has(id) &&
            !id.startsWith(HOUSE_TOKEN_PREFIX),
        ),
        ...(normalized.astralTitanDefeated ? [ASTRAL_FLAG_DEFEATED] : []),
        ...(normalized.astralTitanRewardClaimed ? [ASTRAL_FLAG_REWARD] : []),
        ...(normalized.astralTitanShadowExtracted ? [ASTRAL_FLAG_EXTRACTED] : []),
        ...(normalized.astralTitanPortalUnlocked ? [ASTRAL_FLAG_PORTAL] : []),
        ...(normalized.tojiInvasion?.triggered ? [TOJI_FLAG_TRIGGERED] : []),
        ...(normalized.tojiInvasion?.defeated ? [TOJI_FLAG_DEFEATED] : []),
        ...(normalized.tojiInvasion?.rewardClaimed ? [TOJI_FLAG_REWARD] : []),
        ...(normalized.ownedHouses?.includes('medium-house') ? [HOUSE_OWNED_MEDIUM] : []),
        ...(normalized.ownedHouses?.includes('master-house') ? [HOUSE_OWNED_MASTER] : []),
        ...(normalized.activeHomeId ? [`${HOUSE_ACTIVE_PREFIX}${normalized.activeHomeId}`] : []),
        ...(normalized.masterGateGuardShadowIds?.[0]
          ? [`${HOUSE_GUARD0_PREFIX}${normalized.masterGateGuardShadowIds[0]}`]
          : []),
        ...(normalized.masterGateGuardShadowIds?.[1]
          ? [`${HOUSE_GUARD1_PREFIX}${normalized.masterGateGuardShadowIds[1]}`]
          : []),
      ],
      250,
    ),
    bossExtractionAttempts: boundExtractionAttempts({
      ...Object.fromEntries(
        Object.entries(normalized.bossExtractionAttempts ?? {}).filter(
          ([k]) =>
            k !== ASTRAL_KEY_CLEARS &&
            k !== ASTRAL_KEY_SAVED_HP &&
            k !== LEGACY_ASTRAL_KEY_CLEARS &&
            k !== LEGACY_ASTRAL_KEY_SAVED_HP &&
            k !== RAGNA_KEY_CLEARS &&
            k !== ELEMENTAL_KEY_CLEARS &&
            k !== MUZAN_KEY_CLEARS,
        ),
      ),
      [ASTRAL_KEY_CLEARS]: toSafeInt(normalized.astralTitanClearCount, 0, 0, 100000),
      [RAGNA_KEY_CLEARS]: toSafeInt(normalized.ragnaClearCount, 0, 0, 100000),
      [ELEMENTAL_KEY_CLEARS]: toSafeInt(normalized.elementalClearCount, 0, 0, 100000),
      [MUZAN_KEY_CLEARS]: toSafeInt(normalized.muzanGuardClearCount, 0, 0, 100000),
      [ASTRAL_KEY_SAVED_HP]: toSafeInt(
        normalized.astralTitanDefeated ? 0 : (normalized.astralTitanSavedHp ?? 10_000_000),
        10_000_000,
        0,
        10_000_000,
      ),
    }),
    flags: {
      starterChestOpened: Boolean(normalized.starterChestOpened),
      starterChestClaimed: Boolean(normalized.starterChestClaimed),
      arsenalChestClaimed: Boolean(normalized.arsenalChestClaimed),
      preBossGiftOpened: Boolean(normalized.preBossGiftOpened),
      preBossGiftClaimed: Boolean(normalized.preBossGiftClaimed),
      firstGuardianDefeated: Boolean(normalized.firstGuardianDefeated),
      guardianClearCount: toSafeInt(normalized.guardianClearCount, 0, 0),
      secondBossDefeated: Boolean(normalized.secondBossDefeated),
      darknessKingClearCount: toSafeInt(normalized.darknessKingClearCount, 0, 0),
      darknessKingIntroSeen: Boolean(normalized.darknessKingIntroSeen),
      sasukeClearCount: toSafeInt(normalized.sasukeClearCount, 0, 0),
      varkonShadowFirstClearAttemptUsed: Boolean(normalized.varkonShadowFirstClearAttemptUsed),
      bossRewardRunSeq: toSafeInt(normalized.bossRewardRunSeq, 0, 0),
      devCoinsClaimed: Boolean(normalized.devCoinsClaimed),
      voidSwordShopNotified: Boolean(normalized.voidSwordShopNotified),
    },
    settings: stripUndefinedForFirestore(
      normalizeSettings(normalized.settings ?? loadSettings()),
    ),
    kingdomWar: boundKingdomWar(normalized.kingdomWar),
    kingdomDefense: boundKingdomDefense(normalized.kingdomDefense),
    randomGates: boundRandomGates(
      normalized.randomGates,
      normalized.cityConquest,
      normalized.rawCityLife,
      normalized.militaryBase,
      normalized.tojiInvasion,
      {
        coinsBoost2xRemainingSec: normalized.coinsBoost2xRemainingSec ?? 0,
        xpBoost2xRemainingSec: normalized.xpBoost2xRemainingSec ?? 0,
      },
      normalized.dailyMissions,
      normalized.playerId,
      {
        gojoClearCount: normalized.gojoClearCount ?? 0,
        infinityAbilityUnlocked: Boolean(normalized.infinityAbilityUnlocked),
      },
      normalized.redeemState,
      {
        itachiClearCount: normalized.itachiClearCount ?? 0,
      },
      normalized.playerRank,
      normalized.citadel,
    ),
  };
}

/**
 * Deterministic snapshot fingerprint used to skip duplicate/no-op cloud writes
 * while ensuring every real mutation (currencies, items, upgrades, shadows,
 * quests, achievements, bosses, gates, settings) immediately invalidates it.
 */
export function computeSaveContentFingerprint(save: SaveData): string {
  const normalized = normalizeSaveData(save);
  if (!normalized) return 'invalid';
  const payload = buildMutableCloudSavePayload(normalized, 1, 'autosave', 0 as unknown as FieldValue);
  const rg = payload.randomGates ? { ...payload.randomGates } : {};
  if (rg.__rawCityLife && typeof rg.__rawCityLife === 'object') {
    const rcl = { ...(rg.__rawCityLife as Record<string, unknown>) };
    // Avoid spamming cloud writes every second solely from clock hour tick or citizen walk coordinates
    rcl.cityClockHour = Math.floor(typeof rcl.cityClockHour === 'number' ? rcl.cityClockHour : 9);
    rcl.nextGrowthCheckAtMs = 0;
    if (Array.isArray(rcl.citizens)) {
      rcl.citizens = (rcl.citizens as Array<Record<string, unknown>>).map((c) => ({
        id: c.id,
        walletCoins: Math.floor(Number(c.walletCoins) || 0),
        taxesPaid: Math.floor(Number(c.taxesPaid) || 0),
        houseId: c.houseId,
        familyId: c.familyId,
      }));
    }
    rg.__rawCityLife = rcl;
  }
  if (rg.__militaryBase && typeof rg.__militaryBase === 'object') {
    const mb = { ...(rg.__militaryBase as Record<string, unknown>) };
    mb.lastSimulationAtMs = 0;
    mb.lastTrainedAtMs = 0;
    if (Array.isArray(mb.soldiers)) {
      mb.soldiers = (mb.soldiers as Array<Record<string, unknown>>).map((s) => ({
        id: s.id,
        level: s.level,
        rank: s.rank,
        xp: Math.floor(Number(s.xp) || 0),
        hp: Math.floor(Number(s.hp) || 0),
        weaponId: s.weaponId,
        gearId: s.gearId,
        post: s.post,
        alive: s.alive,
        missionStatus: s.missionStatus,
        missionType: s.missionType,
      }));
    }
    rg.__militaryBase = mb;
  }
  if (rg.__tojiInvasion && typeof rg.__tojiInvasion === 'object') {
    const ti = { ...(rg.__tojiInvasion as Record<string, unknown>) };
    ti.elapsedSec = Math.floor(Number(ti.elapsedSec) || 0);
    ti.savedHp = Math.floor((Number(ti.savedHp) || 0) / 1000) * 1000;
    ti.pos = { x: 0, y: 0, z: 0 };
    rg.__tojiInvasion = ti;
  }
  if (rg.__playerBoosts && typeof rg.__playerBoosts === 'object') {
    const pb = { ...(rg.__playerBoosts as Record<string, unknown>) };
    pb.coinsBoost2xRemainingSec = Math.ceil((Number(pb.coinsBoost2xRemainingSec) || 0) / 60);
    pb.xpBoost2xRemainingSec = Math.ceil((Number(pb.xpBoost2xRemainingSec) || 0) / 60);
    rg.__playerBoosts = pb;
  }
  if (rg.__dailyMissions && typeof rg.__dailyMissions === 'object') {
    const dm = { ...(rg.__dailyMissions as Record<string, unknown>) };
    dm.activePlaySeconds = Math.floor((Number(dm.activePlaySeconds) || 0) / 60);
    rg.__dailyMissions = dm;
  }
  if (rg.__redeemState && typeof rg.__redeemState === 'object') {
    const rs = { ...(rg.__redeemState as Record<string, unknown>) };
    rs.luckBoost2xRemainingSec = Math.ceil((Number(rs.luckBoost2xRemainingSec) || 0) / 60);
    rs.powerBoost50RemainingSec = Math.ceil((Number(rs.powerBoost50RemainingSec) || 0) / 60);
    rs.damageBoost25RemainingSec = Math.ceil((Number(rs.damageBoost25RemainingSec) || 0) / 60);
    rg.__redeemState = rs;
  }
  const stable = {
    ...payload,
    randomGates: rg,
    lastSavedAt: 0,
    saveRevision: 0,
    lastWriteKind: 'autosave',
    updatedAt: 0,
    // Bucket idle playtime into 60s steps so standing still doesn't spam cloud writes every 12s
    playTimeSeconds: Math.floor((payload.playTimeSeconds ?? 0) / 60),
    playerPosition: {
      x: Math.round(payload.playerPosition.x),
      y: Math.round(payload.playerPosition.y),
      z: Math.round(payload.playerPosition.z),
    },
  };
  return JSON.stringify(stable);
}

export function buildFullCloudSaveDoc(
  uid: string,
  slotId: string,
  save: SaveData,
  saveRevision: number,
  writeKind: CloudWriteKind,
  createdAtValue: FieldValue = serverTimestamp(),
  updatedAtValue: FieldValue = serverTimestamp(),
): FullCloudSaveDoc {
  const safeSlot = sanitizeSlotId(slotId);
  if (!VALID_ID_PATTERN.test(uid)) {
    throw new Error('Invalid player UID for cloud save.');
  }
  return {
    ownerUid: uid,
    playerId: uid,
    slotId: safeSlot,
    createdAt: createdAtValue,
    ...buildMutableCloudSavePayload(save, saveRevision, writeKind, updatedAtValue),
  };
}

/**
 * Reconstructs a normalized SaveData object from a native Firestore save document.
 */
export function cloudDocToSaveData(rawDoc: Record<string, unknown> | null | undefined): SaveData | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  const flags =
    rawDoc.flags && typeof rawDoc.flags === 'object'
      ? (rawDoc.flags as Partial<CloudSaveFlags>)
      : {};

  const assembled: Partial<SaveData> = {
    version: typeof rawDoc.version === 'number' ? rawDoc.version : CURRENT_SAVE_SCHEMA_VERSION,
    playerPosition: rawDoc.playerPosition as SaveData['playerPosition'],
    playerRotationY: rawDoc.playerRotationY as number,
    cameraYaw: rawDoc.cameraYaw as number,
    cameraPitch: rawDoc.cameraPitch as number,
    currentDistrict: rawDoc.currentDistrict as string,
    discoveredLandmarks: rawDoc.discoveredLandmarks as string[],
    playTimeSeconds: rawDoc.playTimeSeconds as number,
    lastSavedAt: rawDoc.lastSavedAt as number,
    hp: rawDoc.hp as number,
    maxHp: rawDoc.maxHp as number,
    energy: rawDoc.energy as number,
    maxEnergy: rawDoc.maxEnergy as number,
    coins: rawDoc.coins as number,
    xp: rawDoc.xp as number,
    level: rawDoc.level as number,
    inventory: rawDoc.inventory as SaveData['inventory'],
    equipped: rawDoc.equipped as SaveData['equipped'],
    starterChestOpened: Boolean(flags.starterChestOpened ?? rawDoc.starterChestOpened),
    starterChestClaimed: Boolean(flags.starterChestClaimed ?? rawDoc.starterChestClaimed),
    arsenalChestClaimed: Boolean(flags.arsenalChestClaimed ?? rawDoc.arsenalChestClaimed),
    preBossGiftOpened: Boolean(flags.preBossGiftOpened ?? rawDoc.preBossGiftOpened),
    preBossGiftClaimed: Boolean(flags.preBossGiftClaimed ?? rawDoc.preBossGiftClaimed),
    completedMissionIds: rawDoc.completedMissionIds as string[],
    unlockedAchievements: rawDoc.unlockedAchievements as string[] | undefined,
    firstGuardianDefeated: Boolean(flags.firstGuardianDefeated ?? rawDoc.firstGuardianDefeated),
    guardianClearCount:
      typeof flags.guardianClearCount === 'number'
        ? flags.guardianClearCount
        : (rawDoc.guardianClearCount as number | undefined),
    secondBossDefeated: Boolean(flags.secondBossDefeated ?? rawDoc.secondBossDefeated),
    darknessKingClearCount:
      typeof flags.darknessKingClearCount === 'number'
        ? flags.darknessKingClearCount
        : (rawDoc.darknessKingClearCount as number | undefined),
    darknessKingIntroSeen: Boolean(flags.darknessKingIntroSeen ?? rawDoc.darknessKingIntroSeen),
    sasukeClearCount:
      typeof flags.sasukeClearCount === 'number'
        ? flags.sasukeClearCount
        : (rawDoc.sasukeClearCount as number | undefined),
    ragnaClearCount:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[RAGNA_KEY_CLEARS] === 'number'
          ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[RAGNA_KEY_CLEARS] ?? 0)
          : (rawDoc.ragnaClearCount as number | undefined)
        : (rawDoc.ragnaClearCount as number | undefined),
    elementalClearCount:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[ELEMENTAL_KEY_CLEARS] === 'number'
          ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[ELEMENTAL_KEY_CLEARS] ?? 0)
          : (rawDoc.elementalClearCount as number | undefined)
        : (rawDoc.elementalClearCount as number | undefined),
    muzanGuardClearCount:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[MUZAN_KEY_CLEARS] === 'number'
          ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[MUZAN_KEY_CLEARS] ?? 0)
          : (rawDoc.muzanGuardClearCount as number | undefined)
        : (rawDoc.muzanGuardClearCount as number | undefined),
    gojoClearCount: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const gs = rg?.__gojoState as Record<string, unknown> | undefined;
      return typeof gs?.gojoClearCount === 'number'
        ? gs.gojoClearCount
        : (rawDoc.gojoClearCount as number | undefined);
    })(),
    itachiClearCount: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const is = rg?.__itachiState as Record<string, unknown> | undefined;
      return typeof is?.itachiClearCount === 'number'
        ? is.itachiClearCount
        : (rawDoc.itachiClearCount as number | undefined);
    })(),
    infinityAbilityUnlocked: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const gs = rg?.__gojoState as Record<string, unknown> | undefined;
      return typeof gs?.infinityAbilityUnlocked === 'boolean'
        ? gs.infinityAbilityUnlocked
        : Boolean(rawDoc.infinityAbilityUnlocked);
    })(),
    coinsBoost2xRemainingSec: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const pb = rg?.__playerBoosts as Record<string, unknown> | undefined;
      return typeof pb?.coinsBoost2xRemainingSec === 'number'
        ? pb.coinsBoost2xRemainingSec
        : (rawDoc.coinsBoost2xRemainingSec as number | undefined);
    })(),
    xpBoost2xRemainingSec: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const pb = rg?.__playerBoosts as Record<string, unknown> | undefined;
      return typeof pb?.xpBoost2xRemainingSec === 'number'
        ? pb.xpBoost2xRemainingSec
        : (rawDoc.xpBoost2xRemainingSec as number | undefined);
    })(),
    astralTitanDefeated:
      Boolean(rawDoc.astralTitanDefeated) ||
      (Array.isArray(rawDoc.claimedBossShardRewardIds) &&
        (rawDoc.claimedBossShardRewardIds.includes(ASTRAL_FLAG_DEFEATED) ||
          rawDoc.claimedBossShardRewardIds.includes(LEGACY_ASTRAL_FLAG_DEFEATED))),
    astralTitanRewardClaimed:
      Boolean(rawDoc.astralTitanRewardClaimed) ||
      (Array.isArray(rawDoc.claimedBossShardRewardIds) &&
        (rawDoc.claimedBossShardRewardIds.includes(ASTRAL_FLAG_REWARD) ||
          rawDoc.claimedBossShardRewardIds.includes(LEGACY_ASTRAL_FLAG_REWARD))),
    astralTitanShadowExtracted:
      Boolean(rawDoc.astralTitanShadowExtracted) ||
      (Array.isArray(rawDoc.claimedBossShardRewardIds) &&
        (rawDoc.claimedBossShardRewardIds.includes(ASTRAL_FLAG_EXTRACTED) ||
          rawDoc.claimedBossShardRewardIds.includes(LEGACY_ASTRAL_FLAG_EXTRACTED))),
    astralTitanPortalUnlocked:
      Boolean(rawDoc.astralTitanPortalUnlocked) ||
      (Array.isArray(rawDoc.claimedBossShardRewardIds) &&
        (rawDoc.claimedBossShardRewardIds.includes(ASTRAL_FLAG_PORTAL) ||
          rawDoc.claimedBossShardRewardIds.includes(LEGACY_ASTRAL_FLAG_PORTAL))),
    astralTitanClearCount:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[ASTRAL_KEY_CLEARS] === 'number'
          ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[ASTRAL_KEY_CLEARS] ?? 0)
          : typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[LEGACY_ASTRAL_KEY_CLEARS] === 'number'
            ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[LEGACY_ASTRAL_KEY_CLEARS] ?? 0)
            : (rawDoc.astralTitanClearCount as number | undefined)
        : (rawDoc.astralTitanClearCount as number | undefined),
    astralTitanSavedHp:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[ASTRAL_KEY_SAVED_HP] === 'number'
          ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[ASTRAL_KEY_SAVED_HP] ?? 10_000_000)
          : typeof (rawDoc.bossExtractionAttempts as Record<string, unknown>)[LEGACY_ASTRAL_KEY_SAVED_HP] === 'number'
            ? ((rawDoc.bossExtractionAttempts as Record<string, number>)[LEGACY_ASTRAL_KEY_SAVED_HP] ?? 10_000_000)
            : (rawDoc.astralTitanSavedHp as number | undefined)
        : (rawDoc.astralTitanSavedHp as number | undefined),
    shadows: rawDoc.shadows as SaveData['shadows'],
    summonedShadowIds: rawDoc.summonedShadowIds as string[],
    equippedShadowId: (rawDoc.equippedShadowId as string | null) ?? null,
    shadowShards: rawDoc.shadowShards as number,
    claimedBossShardRewardIds: Array.isArray(rawDoc.claimedBossShardRewardIds)
      ? (rawDoc.claimedBossShardRewardIds as string[]).filter(
          (id) =>
            !ALL_ASTRAL_FLAG_IDS.has(id) &&
            !ALL_TOJI_FLAGS.has(id) &&
            !id.startsWith(HOUSE_TOKEN_PREFIX),
        )
      : undefined,
    ownedHouses: Array.isArray(rawDoc.claimedBossShardRewardIds)
      ? [
          ...((rawDoc.claimedBossShardRewardIds as string[]).includes(HOUSE_OWNED_MEDIUM)
            ? (['medium-house'] as const)
            : []),
          ...((rawDoc.claimedBossShardRewardIds as string[]).includes(HOUSE_OWNED_MASTER)
            ? (['master-house'] as const)
            : []),
        ]
      : undefined,
    activeHomeId: (() => {
      if (!Array.isArray(rawDoc.claimedBossShardRewardIds)) return undefined;
      const tok = (rawDoc.claimedBossShardRewardIds as string[]).find((id) =>
        typeof id === 'string' && id.startsWith(HOUSE_ACTIVE_PREFIX),
      );
      const val = tok ? tok.slice(HOUSE_ACTIVE_PREFIX.length) : undefined;
      return val === 'medium-house' || val === 'master-house' || val === 'default' ? val : undefined;
    })(),
    masterGateGuardShadowIds: (() => {
      if (!Array.isArray(rawDoc.claimedBossShardRewardIds)) return undefined;
      const list = rawDoc.claimedBossShardRewardIds as string[];
      const g0 = list.find((id) => typeof id === 'string' && id.startsWith(HOUSE_GUARD0_PREFIX))?.slice(HOUSE_GUARD0_PREFIX.length) ?? null;
      const g1 = list.find((id) => typeof id === 'string' && id.startsWith(HOUSE_GUARD1_PREFIX))?.slice(HOUSE_GUARD1_PREFIX.length) ?? null;
      return [g0, g1] as [string | null, string | null];
    })(),
    bossRewardRunSeq:
      typeof flags.bossRewardRunSeq === 'number'
        ? flags.bossRewardRunSeq
        : (rawDoc.bossRewardRunSeq as number | undefined),
    retiredStarterShadowIds: rawDoc.retiredStarterShadowIds as string[],
    varkonShadowFirstClearAttemptUsed: Boolean(
      flags.varkonShadowFirstClearAttemptUsed ?? rawDoc.varkonShadowFirstClearAttemptUsed,
    ),
    bossExtractionAttempts:
      rawDoc.bossExtractionAttempts && typeof rawDoc.bossExtractionAttempts === 'object'
        ? Object.fromEntries(
            Object.entries(rawDoc.bossExtractionAttempts as Record<string, number>).filter(
              ([k]) =>
                k !== ASTRAL_KEY_CLEARS &&
                k !== ASTRAL_KEY_SAVED_HP &&
                k !== LEGACY_ASTRAL_KEY_CLEARS &&
                k !== LEGACY_ASTRAL_KEY_SAVED_HP &&
                k !== RAGNA_KEY_CLEARS &&
                k !== ELEMENTAL_KEY_CLEARS &&
                k !== MUZAN_KEY_CLEARS,
            ),
          )
        : undefined,
    kingdomWar: rawDoc.kingdomWar as KingdomWarSaveState,
    kingdomDefense: rawDoc.kingdomDefense as KingdomDefenseSaveState,
    devCoinsClaimed: Boolean(flags.devCoinsClaimed ?? rawDoc.devCoinsClaimed),
    voidSwordShopNotified: Boolean(flags.voidSwordShopNotified ?? rawDoc.voidSwordShopNotified),
    randomGates: (() => {
      if (!rawDoc.randomGates || typeof rawDoc.randomGates !== 'object') return undefined;
      const clone = { ...(rawDoc.randomGates as Record<string, unknown>) };
      delete clone.__cityConquest;
      delete clone.__rawCityLife;
      delete clone.__militaryBase;
      delete clone.__tojiInvasion;
      delete clone.__playerBoosts;
      delete clone.__dailyMissions;
      delete clone.__gojoState;
      delete clone.__itachiState;
      delete clone.__redeemState;
      delete clone.__playerRank;
      delete clone.__citadelTower;
      return clone as unknown as RandomGateSaveState;
    })(),
    playerRank: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg?.__playerRank && typeof rg.__playerRank === 'object') {
        return normalizePlayerRankState(rg.__playerRank);
      }
      return rawDoc.playerRank ? normalizePlayerRankState(rawDoc.playerRank) : undefined;
    })(),
    citadel: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg?.__citadelTower && typeof rg.__citadelTower === 'object') {
        return normalizeCitadelSaveState(rg.__citadelTower as Partial<CitadelSaveState>);
      }
      return rawDoc.citadel ? normalizeCitadelSaveState(rawDoc.citadel as Partial<CitadelSaveState>) : undefined;
    })(),
    redeemState: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg?.__redeemState && typeof rg.__redeemState === 'object') {
        return normalizeRedeemState(rg.__redeemState);
      }
      return rawDoc.redeemState ? normalizeRedeemState(rawDoc.redeemState) : undefined;
    })(),
    dailyMissions: (() => {
      const seedHint = typeof rawDoc.playerId === 'string' ? rawDoc.playerId : undefined;
      if (rawDoc.dailyMissions && typeof rawDoc.dailyMissions === 'object') {
        return normalizeDailyMissionsState(rawDoc.dailyMissions, seedHint);
      }
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg && rg.__dailyMissions && typeof rg.__dailyMissions === 'object') {
        return normalizeDailyMissionsState(rg.__dailyMissions, seedHint);
      }
      return undefined;
    })(),
    cityConquest: (() => {
      if (rawDoc.cityConquest && typeof rawDoc.cityConquest === 'object') {
        return rawDoc.cityConquest as CityConquestSaveState;
      }
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg && rg.__cityConquest && typeof rg.__cityConquest === 'object') {
        return rg.__cityConquest as CityConquestSaveState;
      }
      return undefined;
    })(),
    rawCityLife: (() => {
      if (rawDoc.rawCityLife && typeof rawDoc.rawCityLife === 'object') {
        return rawDoc.rawCityLife as RawCityLifeSaveState;
      }
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg && rg.__rawCityLife && typeof rg.__rawCityLife === 'object') {
        return rg.__rawCityLife as RawCityLifeSaveState;
      }
      return undefined;
    })(),
    militaryBase: (() => {
      if (rawDoc.militaryBase && typeof rawDoc.militaryBase === 'object') {
        return rawDoc.militaryBase as MilitaryBaseSaveState;
      }
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      if (rg && rg.__militaryBase && typeof rg.__militaryBase === 'object') {
        return rg.__militaryBase as MilitaryBaseSaveState;
      }
      return undefined;
    })(),
    tojiInvasion: (() => {
      const rg = rawDoc.randomGates as Record<string, unknown> | undefined;
      const base =
        rg && rg.__tojiInvasion && typeof rg.__tojiInvasion === 'object'
          ? normalizeTojiInvasionState(rg.__tojiInvasion)
          : createDefaultTojiInvasionState();
      const flagsList = Array.isArray(rawDoc.claimedBossShardRewardIds)
        ? (rawDoc.claimedBossShardRewardIds as string[])
        : [];
      if (flagsList.includes(TOJI_FLAG_DEFEATED)) {
        base.triggered = true;
        base.defeated = true;
        base.active = false;
        base.savedHp = 0;
      } else if (flagsList.includes(TOJI_FLAG_TRIGGERED)) {
        base.triggered = true;
      }
      if (flagsList.includes(TOJI_FLAG_REWARD)) {
        base.rewardClaimed = true;
      }
      return base;
    })(),
    ...(rawDoc.settings && typeof rawDoc.settings === 'object'
      ? { settings: normalizeSettings(rawDoc.settings) }
      : {}),
    saveRevision:
      typeof rawDoc.saveRevision === 'number' && Number.isFinite(rawDoc.saveRevision)
        ? Math.max(1, Math.floor(rawDoc.saveRevision))
        : 1,
    playerId: typeof rawDoc.playerId === 'string' ? rawDoc.playerId : undefined,
    migratedFromLegacy: Boolean(rawDoc.migratedFromLegacy),
  };

  return normalizeSaveData(assembled);
}

export interface GoogleOAuthConfigResponse {
  configured: boolean;
  hasClientId: boolean;
  hasClientSecret: boolean;
  missingSecrets: string[];
  redirectUri: string;
  expectedOrigin: string;
  expectedHost: string;
  scopes: string[];
}

export interface ServerGoogleSessionResponse {
  authenticated: boolean;
  firebaseBridgeAvailable: boolean;
  user: {
    uid: string;
    googleSub: string;
    email: string;
    emailVerified: boolean;
    displayName: string;
    photoURL: string | null;
    providerId: string;
    isOwner: boolean;
    linkedFirebaseUids?: string[];
    aliasUids?: string[];
  } | null;
}

let lastFetchedOAuthConfig: GoogleOAuthConfigResponse | null = null;

export function getCachedGoogleOAuthServerConfig(): GoogleOAuthConfigResponse | null {
  return lastFetchedOAuthConfig;
}

export function canUseFirestoreForIdentity(
  identity: CloudUserIdentity | null | undefined,
): boolean {
  if (!db || !isFirebaseConfigured || !identity || !identity.emailVerified || identity.isAnonymous) {
    return false;
  }
  const fbUser = auth?.currentUser;
  if (!fbUser || fbUser.isAnonymous || !fbUser.emailVerified) {
    return false;
  }
  return fbUser.uid === identity.uid;
}

export function serverSessionUserToCloudIdentity(
  user: NonNullable<ServerGoogleSessionResponse['user']>,
): CloudUserIdentity {
  const email = (user.email ?? '').trim().toLowerCase();
  const base = {
    uid: user.uid,
    displayName: clampUtf8String(
      user.displayName || email.split('@')[0],
      80,
      'لاعب مدينة كيرو',
    ),
    email: email || null,
    emailVerified: Boolean(user.emailVerified),
    photoURL: user.photoURL ?? null,
    providerId: 'google.com',
    googleVerifiedEmail: email || null,
    isAnonymous: false,
    hasGoogleLinked: true,
    authSource: 'server_oauth' as const,
  };
  return {
    ...base,
    isVerifiedOwner:
      Boolean(user.isOwner && email === OWNER_EMAIL) && isVerifiedCloudOwnerIdentity(base),
  };
}

export async function fetchGoogleOAuthServerConfig(
  force = false,
): Promise<GoogleOAuthConfigResponse | null> {
  if (!force && lastFetchedOAuthConfig) {
    return lastFetchedOAuthConfig;
  }
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch('/api/auth/google/config', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GoogleOAuthConfigResponse;
    lastFetchedOAuthConfig = data;
    return data;
  } catch {
    return lastFetchedOAuthConfig;
  }
}

export async function fetchServerGoogleSession(): Promise<{
  identity: CloudUserIdentity | null;
  firebaseBridgeAvailable: boolean;
  aliasUids: string[];
}> {
  if (typeof fetch === 'undefined') {
    return { identity: null, firebaseBridgeAvailable: false, aliasUids: [] };
  }
  try {
    const res = await fetch('/api/auth/google/session', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { identity: null, firebaseBridgeAvailable: false, aliasUids: [] };
    }
    const data = (await res.json()) as ServerGoogleSessionResponse;
    if (!data.authenticated || !data.user) {
      return { identity: null, firebaseBridgeAvailable: false, aliasUids: [] };
    }
    const identity = serverSessionUserToCloudIdentity(data.user);
    const aliasUids = Array.isArray(data.user.aliasUids)
      ? data.user.aliasUids
      : [identity.uid, ...(data.user.linkedFirebaseUids ?? [])];
    return {
      identity,
      firebaseBridgeAvailable: Boolean(data.firebaseBridgeAvailable),
      aliasUids,
    };
  } catch {
    return { identity: null, firebaseBridgeAvailable: false, aliasUids: [] };
  }
}

export async function signOutServerGoogleSession(): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    await fetch('/api/auth/google/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Ignore transient errors during logout
  }
}

async function getOptionalFirebaseBearerForIdentity(
  identity: CloudUserIdentity | null | undefined,
): Promise<string | null> {
  const fbUser = auth?.currentUser;
  if (!fbUser || !identity || fbUser.uid !== identity.uid) return null;
  try {
    return await fbUser.getIdToken();
  } catch {
    return null;
  }
}

export async function loadServerAccountSave(
  identity: CloudUserIdentity,
): Promise<{
  save: SaveData | null;
  backupSave: SaveData | null;
  saveRevision: number;
  updatedAt: number | null;
  aliasUids: string[];
} | null> {
  if (typeof fetch === 'undefined' || !identity.emailVerified) return null;
  const headers: Record<string, string> = {};
  const bearer = await getOptionalFirebaseBearerForIdentity(identity);
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }
  const res = await fetch('/api/player/save', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers,
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw createCodedAuthError(`server/save-auth-${res.status}`, 'انتهت جلسة الحساب — أعد تسجيل الدخول بحساب Google.');
    }
    throw new Error(`Failed to fetch server player save (${res.status})`);
  }
  const data = (await res.json()) as {
    save?: Record<string, unknown> | null;
    backupSave?: Record<string, unknown> | null;
    saveRevision?: number;
    updatedAt?: number | null;
    aliasUids?: string[];
  };
  return {
    save: data.save ? normalizeSaveData(data.save) : null,
    backupSave: data.backupSave ? normalizeSaveData(data.backupSave) : null,
    saveRevision:
      typeof data.saveRevision === 'number' && Number.isFinite(data.saveRevision)
        ? data.saveRevision
        : 0,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : null,
    aliasUids: Array.isArray(data.aliasUids) ? data.aliasUids : [identity.uid],
  };
}

export async function writeServerAccountSave(
  identity: CloudUserIdentity,
  save: SaveData,
  options?: { allowOverwriteWithDefault?: boolean },
): Promise<{ saved: boolean; save: SaveData; saveRevision: number; updatedAt: number | null }> {
  const normalized = normalizeSaveData(save);
  if (!normalized) {
    return { saved: false, save, saveRevision: save.saveRevision ?? 0, updatedAt: null };
  }
  const { pendingCloudSync: _dropPending, ...cleanSave } = normalized;
  const payloadSave: SaveData = {
    ...cleanSave,
    settings: normalizeSettings(cleanSave.settings ?? loadSettings()),
    playerId: identity.uid,
    lastSavedAt: Date.now(),
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const bearer = await getOptionalFirebaseBearerForIdentity(identity);
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const res = await fetch('/api/player/save', {
    method: 'PUT',
    credentials: 'include',
    headers,
    body: JSON.stringify({
      save: stripUndefinedForFirestore(payloadSave),
      allowOverwriteWithDefault: Boolean(options?.allowOverwriteWithDefault),
    }),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw createCodedAuthError(`server/save-auth-${res.status}`, 'انتهت جلسة الحساب — أعد تسجيل الدخول بحساب Google.');
    }
    throw new Error(`Failed to save player progress to server (${res.status})`);
  }
  const data = (await res.json()) as {
    saved?: boolean;
    saveRevision?: number;
    updatedAt?: number | null;
    save?: Record<string, unknown> | null;
  };
  const returnedSave = (data.save ? normalizeSaveData(data.save) : null) ?? payloadSave;
  const stampedRev =
    typeof data.saveRevision === 'number' && Number.isFinite(data.saveRevision)
      ? Math.max(1, data.saveRevision)
      : Math.max(1, payloadSave.saveRevision ?? 1);
  return {
    saved: Boolean(data.saved),
    save: {
      ...returnedSave,
      playerId: identity.uid,
      saveRevision: stampedRev,
    },
    saveRevision: stampedRev,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : null,
  };
}

export function subscribeToCloudAuth(
  callback: (user: CloudUserIdentity | null) => void,
): () => void {
  if (!auth || !isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => {
    callback(user ? toCloudUserIdentity(user) : null);
  });
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

interface CapacitorFirebaseAuthPluginLike {
  signInWithGoogle?: () => Promise<{
    credential?: {
      idToken?: string | null;
      accessToken?: string | null;
    } | null;
  }>;
}

interface CapacitorBridgeLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    FirebaseAuthentication?: CapacitorFirebaseAuthPluginLike;
  };
}

export function isCapacitorNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (globalThis as { Capacitor?: CapacitorBridgeLike }).Capacitor;
  if (cap?.isNativePlatform?.() === true) return true;
  const protocol = window.location?.protocol ?? '';
  return protocol === 'capacitor:' || protocol === 'ionic:';
}

function getCapacitorFirebaseAuthPlugin(): CapacitorFirebaseAuthPluginLike | null {
  const g = globalThis as {
    Capacitor?: CapacitorBridgeLike;
    CapacitorFirebaseAuthentication?: CapacitorFirebaseAuthPluginLike;
  };
  if (g.Capacitor?.Plugins?.FirebaseAuthentication?.signInWithGoogle) {
    return g.Capacitor.Plugins.FirebaseAuthentication;
  }
  if (g.CapacitorFirebaseAuthentication?.signInWithGoogle) {
    return g.CapacitorFirebaseAuthentication;
  }
  return null;
}

function createCodedAuthError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

function isPopupFallbackError(error: unknown): boolean {
  const code =
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code.toLowerCase()
      : '';
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment'
  );
}

function isDuplicateCredentialError(error: unknown): boolean {
  const code =
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code.toLowerCase()
      : '';
  return code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use';
}

function hasLinkedGoogleProvider(user: User | null | undefined): boolean {
  if (!user || user.isAnonymous) return false;
  return Array.isArray(user.providerData)
    ? user.providerData.some((p) => p.providerId === 'google.com')
    : false;
}

export function formatGoogleAuthError(error: unknown): {
  cancelled: boolean;
  code: string;
  messageAr: string;
} {
  const code =
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';
  const rawMsg = error instanceof Error ? error.message : String(error ?? '');
  const combined = `${code} ${rawMsg}`.toLowerCase();
  const cachedCfg = lastFetchedOAuthConfig;
  const runtimeOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : cachedCfg?.expectedOrigin || '';
  const runtimeRedirectUri =
    cachedCfg?.redirectUri || (runtimeOrigin ? `${runtimeOrigin}/auth/callback` : '/auth/callback');
  const runtimeHost =
    (typeof window !== 'undefined' && window.location?.hostname) || cachedCfg?.expectedHost || '';

  if (combined.includes('cancelled-popup-request')) {
    return {
      cancelled: true,
      code: code || 'auth/cancelled-popup-request',
      messageAr: '',
    };
  }

  if (
    combined.includes('popup-closed-by-user') ||
    combined.includes('user-cancelled') ||
    combined.includes('redirect-cancelled-by-user')
  ) {
    return {
      cancelled: true,
      code: code || 'auth/popup-closed-by-user',
      messageAr:
        'تم إغلاق نافذة تسجيل الدخول عبر Google قبل إتمام الربط. أعد المحاولة وتأكد من إكمال الموافقة.',
    };
  }

  if (code === 'oauth/not-configured' || combined.includes('oauth_not_configured')) {
    const missing =
      cachedCfg?.missingSecrets && cachedCfg.missingSecrets.length > 0
        ? cachedCfg.missingSecrets.join(' و ')
        : 'GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET';
    return {
      cancelled: false,
      code: 'oauth/not-configured',
      messageAr: `تعذر تسجيل الدخول عبر Google: بيانات الخادم غير مضبوطة (${missing}) والنطاق (${runtimeHost || runtimeOrigin}) غير مضاف في Firebase Authorized Domains. أضف المتغيرات في أسرار التطبيق مع Callback: ${runtimeRedirectUri}`,
    };
  }

  if (combined.includes('redirect_uri_mismatch')) {
    return {
      cancelled: false,
      code: code || 'redirect_uri_mismatch',
      messageAr: `عدم تطابق Redirect URI في Google Cloud Console — يجب إضافة هذا العنوان تماماً في Authorized Redirect URIs: ${runtimeRedirectUri}`,
    };
  }

  if (combined.includes('deleted_client')) {
    return {
      cancelled: false,
      code: code || 'deleted_client',
      messageAr:
        'عميل OAuth Client ID محذوف في Google Cloud Console — أنشئ عميلاً جديداً وحدّث GOOGLE_CLIENT_ID وGOOGLE_CLIENT_SECRET.',
    };
  }

  if (combined.includes('disabled_client')) {
    return {
      cancelled: false,
      code: code || 'disabled_client',
      messageAr:
        'عميل OAuth معطّل في Google Cloud Console — أعد تفعيله في Credentials.',
    };
  }

  if (combined.includes('invalid_client') || combined.includes('unauthorized_client')) {
    return {
      cancelled: false,
      code: code || 'invalid_client',
      messageAr:
        'بيانات GOOGLE_CLIENT_ID أو GOOGLE_CLIENT_SECRET غير صحيحة أو نوع التطبيق ليس Web application في Google Cloud Console.',
    };
  }

  if (combined.includes('access_denied')) {
    return {
      cancelled: false,
      code: code || 'access_denied',
      messageAr:
        'تم رفض المصادقة من Google: تحقق من أن التطبيق في OAuth Consent Screen إما منشور (In production) أو أن حسابك مضاف ضمن Test users إذا كان في وضع Testing.',
    };
  }

  if (combined.includes('org_internal') || combined.includes('admin_policy_enforced')) {
    return {
      cancelled: false,
      code: code || 'org_internal',
      messageAr:
        'تطبيق OAuth Consent Screen مضبوط على Internal — يجب تحويله إلى External ليتمكن اللاعبون من تسجيل الدخول.',
    };
  }

  if (combined.includes('invalid_state') || combined.includes('invalid_grant') || combined.includes('token_exchange_failed')) {
    return {
      cancelled: false,
      code: code || 'oauth/session_error',
      messageAr: rawMsg || 'تعذر التحقق من جلسة Google OAuth — أعد المحاولة وتأكد من تمكين الكوكيز.',
    };
  }

  if (combined.includes('capacitor-native-plugin-missing')) {
    return {
      cancelled: false,
      code: code || 'auth/capacitor-native-plugin-missing',
      messageAr:
        'تطبيق Android المثبت يفتقد ربط تسجيل الدخول الأصلي (ملف google-services.json وإضافة @capacitor-firebase/authentication وبصمة SHA-1/SHA-256). افتح اللعبة من المتصفح أو أكمل إعداد Android في Firebase.',
    };
  }

  if (combined.includes('unauthorized-domain')) {
    const missingSecretsNote =
      cachedCfg && !cachedCfg.configured
        ? ` كما يمكن تفعيل OAuth الخادمي بإضافة ${cachedCfg.missingSecrets.join(' و ')} مع Callback: ${runtimeRedirectUri}.`
        : '';
    return {
      cancelled: false,
      code: code || 'auth/unauthorized-domain',
      messageAr: runtimeHost
        ? `النطاق (${runtimeHost}) غير مضاف في Authorized domains داخل Firebase Auth.${missingSecretsNote}`
        : `النطاق الحالي غير مصرح به في Firebase Auth Authorized domains.${missingSecretsNote}`,
    };
  }

  if (combined.includes('popup-blocked')) {
    return {
      cancelled: false,
      code: code || 'auth/popup-blocked',
      messageAr: isEmbeddedIframe()
        ? 'المتصفح حظر النافذة المنبثقة لربط Google داخل الإطار المدمج — اسمح بالنوافذ المنبثقة أو افتح اللعبة في تبويب مستقل.'
        : 'حظر المتصفح نافذة تسجيل الدخول المنبثقة — يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مجدداً.',
    };
  }

  if (combined.includes('operation-not-supported-in-this-environment')) {
    return {
      cancelled: false,
      code: code || 'auth/operation-not-supported-in-this-environment',
      messageAr:
        'هذا المتصفح أو العرض المدمج لا يدعم نافذة مصادقة Google أو الكوكيز — افتح اللعبة مباشرة في Chrome أو Safari واسمح بالكوكيز.',
    };
  }

  if (combined.includes('web-storage-unsupported')) {
    return {
      cancelled: false,
      code: code || 'auth/web-storage-unsupported',
      messageAr:
        'المتصفح يحظر التخزين المحلي أو الكوكيز اللازمة لمصادقة Google (تحقق من وضع التصفح الخفي أو إعدادات الخصوصية).',
    };
  }

  if (combined.includes('credential-already-in-use') || combined.includes('email-already-in-use')) {
    return {
      cancelled: false,
      code: code || 'auth/credential-already-in-use',
      messageAr:
        'حساب Google هذا مرتبط مسبقاً بحساب لاعب آخر. تم منع إنشاء حساب مكرر حفاظاً على بياناتك.',
    };
  }

  if (combined.includes('account-exists-with-different-credential')) {
    return {
      cancelled: false,
      code: code || 'auth/account-exists-with-different-credential',
      messageAr:
        'البريد الإلكتروني لحساب Google مسجّل مسبقاً بطريقة دخول مختلفة في Firebase.',
    };
  }

  if (combined.includes('operation-not-allowed')) {
    return {
      cancelled: false,
      code: code || 'auth/operation-not-allowed',
      messageAr:
        'مزوّد تسجيل الدخول عبر Google غير مفعّل في مشروع Firebase الحالي (Sign-in providers).',
    };
  }

  if (
    combined.includes('invalid-api-key') ||
    combined.includes('app-not-authorized') ||
    combined.includes('unauthorized-continue-uri') ||
    combined.includes('invalid-continue-uri')
  ) {
    return {
      cancelled: false,
      code: code || 'auth/app-not-authorized',
      messageAr: `إعدادات OAuth Client ID أو Redirect URI (${runtimeRedirectUri}) أو النطاق (${runtimeHost}) غير متطابقة في Google Cloud Console / Firebase.`,
    };
  }

  if (combined.includes('too-many-requests')) {
    return {
      cancelled: false,
      code: code || 'auth/too-many-requests',
      messageAr: 'تم إرسال محاولات متكررة بسرعة — انتظر قليلاً ثم أعد المحاولة.',
    };
  }

  if (combined.includes('user-disabled')) {
    return {
      cancelled: false,
      code: code || 'auth/user-disabled',
      messageAr: 'تم تعطيل هذا الحساب في إعدادات Firebase Auth.',
    };
  }

  if (combined.includes('network-request-failed')) {
    return {
      cancelled: false,
      code: code || 'auth/network-request-failed',
      messageAr: 'تعذر الاتصال بخوادم Google — تحقق من اتصالك بالإنترنت ثم حاول مجدداً.',
    };
  }

  if (combined.includes('internal-error')) {
    const missingSecretsNote =
      cachedCfg && !cachedCfg.configured
        ? ` في الخادم ينقص: ${cachedCfg.missingSecrets.join(' و ')}.`
        : '';
    return {
      cancelled: false,
      code: code || 'auth/internal-error',
      messageAr: `تعذر إتمام المصادقة من خادم المصادقة: تأكد من إضافة النطاق (${runtimeHost}) في Firebase Authorized Domains أو تفعيل Google OAuth الخادمي على Callback: ${runtimeRedirectUri}.${missingSecretsNote}`,
    };
  }

  return {
    cancelled: false,
    code,
    messageAr: rawMsg && rawMsg.length > 3 && /[\u0600-\u06FF]/.test(rawMsg)
      ? rawMsg
      : code
        ? `تعذر ربط حساب Google (${code}). حاول مرة أخرى.`
        : 'تعذر ربط حساب Google. حاول مرة أخرى.',
  };
}

export type GoogleAuthOutcomeStatus =
  | 'signed_in'
  | 'linked_current_account'
  | 'already_linked'
  | 'redirecting';

export interface GoogleAuthActionResult {
  status: GoogleAuthOutcomeStatus;
  identity: CloudUserIdentity | null;
  previousAnonymousUid?: string | null;
}

export interface GoogleRedirectConsumptionResult {
  identity: CloudUserIdentity | null;
  error: { cancelled: boolean; code: string; messageAr: string } | null;
  fromRedirect: boolean;
  previousAnonymousUid?: string | null;
}

let googleAuthInFlight: Promise<GoogleAuthActionResult> | null = null;
let redirectResultPromise: Promise<GoogleRedirectConsumptionResult> | null = null;

async function signInWithCapacitorNativeGoogle(
  currentUser: User | null,
  onBeforeAccountSwitch?: (previousUid: string) => void,
): Promise<GoogleAuthActionResult> {
  if (!auth) {
    throw createCodedAuthError('auth/app-not-authorized', 'Firebase Auth not initialized.');
  }
  const nativePlugin = getCapacitorFirebaseAuthPlugin();
  if (!nativePlugin?.signInWithGoogle) {
    throw createCodedAuthError(
      'auth/capacitor-native-plugin-missing',
      'Native Capacitor Google Sign-In plugin is not configured in this Android APK.',
    );
  }
  const nativeRes = await nativePlugin.signInWithGoogle();
  const idToken = nativeRes?.credential?.idToken ?? undefined;
  const accessToken = nativeRes?.credential?.accessToken ?? undefined;
  if (!idToken && !accessToken) {
    throw createCodedAuthError(
      'auth/popup-closed-by-user',
      'Native Google Sign-In cancelled or returned no credential.',
    );
  }
  const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
  if (currentUser && !hasLinkedGoogleProvider(currentUser)) {
    try {
      const linked = await linkWithPopupOrCred(currentUser, credential);
      return { status: 'linked_current_account', identity: toCloudUserIdentity(linked.user) };
    } catch (err) {
      if (isDuplicateCredentialError(err) && currentUser.isAnonymous) {
        onBeforeAccountSwitch?.(currentUser.uid);
        const switched = await signInWithCredential(auth, credential);
        return {
          status: 'signed_in',
          identity: toCloudUserIdentity(switched.user),
          previousAnonymousUid: currentUser.uid,
        };
      }
      throw err;
    }
  }
  const res = await signInWithCredential(auth, credential);
  return { status: 'signed_in', identity: toCloudUserIdentity(res.user) };
}

async function linkWithPopupOrCred(currentUser: User, credential: ReturnType<typeof GoogleAuthProvider.credential>) {
  const { linkWithCredential } = await import('firebase/auth');
  return linkWithCredential(currentUser, credential);
}

export async function consumeGoogleRedirectResult(options?: {
  onBeforeAccountSwitch?: (previousUid: string) => void;
}): Promise<GoogleRedirectConsumptionResult> {
  if (!auth || !isFirebaseConfigured || typeof window === 'undefined') {
    return { identity: null, error: null, fromRedirect: false };
  }
  if (redirectResultPromise) {
    return redirectResultPromise;
  }

  redirectResultPromise = (async (): Promise<GoogleRedirectConsumptionResult> => {
    try {
      const result = await getRedirectResult(auth);
      if (result?.user) {
        return {
          identity: toCloudUserIdentity(result.user),
          error: null,
          fromRedirect: true,
        };
      }
      return { identity: null, error: null, fromRedirect: false };
    } catch (err) {
      const activeUser = auth.currentUser;
      if (isDuplicateCredentialError(err) && activeUser?.isAnonymous) {
        const pendingCred = GoogleAuthProvider.credentialFromError(
          err as Parameters<typeof GoogleAuthProvider.credentialFromError>[0],
        );
        if (pendingCred) {
          try {
            options?.onBeforeAccountSwitch?.(activeUser.uid);
            const switched = await signInWithCredential(auth, pendingCred);
            return {
              identity: toCloudUserIdentity(switched.user),
              error: null,
              fromRedirect: true,
              previousAnonymousUid: activeUser.uid,
            };
          } catch (switchErr) {
            return {
              identity: null,
              error: formatGoogleAuthError(switchErr),
              fromRedirect: true,
            };
          }
        }
      }
      return {
        identity: null,
        error: formatGoogleAuthError(err),
        fromRedirect: true,
      };
    }
  })();

  return redirectResultPromise;
}

async function tryOptionalFirebaseLinkAfterServerOAuth(): Promise<void> {
  if (!auth || !isFirebaseConfigured || !googleProvider) return;
  try {
    const bridgeResp = await fetch('/api/auth/google/firebase-bridge', {
      method: 'POST',
      credentials: 'include',
    });
    if (!bridgeResp.ok) return;
    const bridgeData = (await bridgeResp.json()) as {
      available?: boolean;
      idToken?: string | null;
    };
    if (!bridgeData.available || !bridgeData.idToken) return;
    const cred = GoogleAuthProvider.credential(bridgeData.idToken);
    const fbRes = await signInWithCredential(auth, cred);
    const fbIdToken = await fbRes.user.getIdToken();
    await fetch('/api/auth/google/link-firebase', {
      method: 'POST',
      credentials: 'include',
      headers: { Authorization: `Bearer ${fbIdToken}` },
    });
  } catch {
    // Non-fatal: Server OAuth session remains primary and authoritative
  }
}

export async function signInWithGoogleServerOAuth(): Promise<GoogleAuthActionResult> {
  if (typeof window === 'undefined') {
    throw createCodedAuthError('auth/operation-not-supported-in-this-environment', 'Browser required');
  }

  const existingSession = await fetchServerGoogleSession();
  if (existingSession.identity) {
    return {
      status: 'already_linked',
      identity: existingSession.identity,
    };
  }

  const urlResp = await fetch('/api/auth/google/url', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });
  const urlData = (await urlResp.json().catch(() => ({}))) as {
    configured?: boolean;
    url?: string;
    errorCode?: string;
    error?: string;
  };
  if (!urlResp.ok || !urlData.configured || !urlData.url) {
    throw createCodedAuthError(
      urlData.errorCode === 'OAUTH_NOT_CONFIGURED' ? 'oauth/not-configured' : (urlData.errorCode || 'oauth/url_error'),
      urlData.error || 'تعذر تجهيز رابط تسجيل الدخول عبر Google.',
    );
  }

  const popup = window.open(
    urlData.url,
    'kiro_google_oauth',
    'width=560,height=680,menubar=no,toolbar=no,status=no',
  );
  if (!popup || popup.closed) {
    throw createCodedAuthError('auth/popup-blocked', 'Popup blocked by browser');
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
    };

    const finishOk = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const finishErr = (err: Error & { code: string }) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source && event.source !== popup) return;
      const payload = event.data as
        | { type?: string; error?: string; errorCode?: string }
        | null
        | undefined;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'OAUTH_AUTH_SUCCESS') {
        finishOk();
      } else if (payload.type === 'OAUTH_AUTH_ERROR') {
        finishErr(
          createCodedAuthError(
            payload.errorCode || 'oauth_error',
            payload.error || 'فشل تسجيل الدخول عبر Google',
          ),
        );
      }
    };

    window.addEventListener('message', onMessage);

    pollTimer = window.setInterval(() => {
      if (settled) return;
      if (popup.closed) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
        window.setTimeout(() => {
          if (settled) return;
          void fetchServerGoogleSession().then((sess) => {
            if (settled) return;
            if (sess.identity) {
              finishOk();
            } else {
              finishErr(
                createCodedAuthError(
                  'auth/popup-closed-by-user',
                  'Popup closed before completing Google authentication.',
                ),
              );
            }
          });
        }, 350);
      }
    }, 350);

    timeoutTimer = window.setTimeout(() => {
      try {
        if (!popup.closed) popup.close();
      } catch {
        // Ignore cross-origin close error
      }
      finishErr(
        createCodedAuthError(
          'auth/popup-closed-by-user',
          'انتهت مهلة نافذة تسجيل الدخول عبر Google.',
        ),
      );
    }, 5 * 60 * 1000);
  });

  const confirmed = await fetchServerGoogleSession();
  if (!confirmed.identity) {
    throw createCodedAuthError(
      'oauth/session_missing',
      'اكتملت الموافقة لكن لم يتم تثبيت جلسة Google — تأكد من السماح بالكوكيز (SameSite=None) ثم أعد المحاولة.',
    );
  }

  if (confirmed.firebaseBridgeAvailable) {
    await tryOptionalFirebaseLinkAfterServerOAuth();
  }

  return {
    status: 'signed_in',
    identity: confirmed.identity,
  };
}

export async function signInWithGoogleCloud(options?: {
  onBeforeAccountSwitch?: (previousUid: string) => void;
}): Promise<GoogleAuthActionResult> {
  if (googleAuthInFlight) {
    return googleAuthInFlight;
  }

  const run = (async (): Promise<GoogleAuthActionResult> => {
    const serverCfg = await fetchGoogleOAuthServerConfig(true);
    if (serverCfg?.configured && !isCapacitorNativePlatform()) {
      return signInWithGoogleServerOAuth();
    }

    if (!auth || !googleProvider || !isFirebaseConfigured) {
      throw createCodedAuthError(
        'oauth/not-configured',
        serverCfg?.missingSecrets?.length
          ? `إعدادات Google OAuth غير مكتملة (${serverCfg.missingSecrets.join(' و ')}).`
          : 'إعدادات المصادقة السحابية غير مكتملة.',
      );
    }

    const currentUser = auth.currentUser;

    // Prevent duplicate accounts: reuse already-linked verified Google account
    if (currentUser && hasLinkedGoogleProvider(currentUser)) {
      try {
        await currentUser.reload();
      } catch {
        // Offline or transient reload failure should not block using current verified session
      }
      return {
        status: 'already_linked',
        identity: toCloudUserIdentity(auth.currentUser ?? currentUser),
      };
    }

    if (isCapacitorNativePlatform()) {
      return signInWithCapacitorNativeGoogle(currentUser, options?.onBeforeAccountSwitch);
    }

    // Upgrade existing non-Google or anonymous Firebase user in place instead of creating a duplicate UID
    if (currentUser && !hasLinkedGoogleProvider(currentUser)) {
      try {
        const linked = await linkWithPopup(currentUser, googleProvider);
        return {
          status: 'linked_current_account',
          identity: toCloudUserIdentity(linked.user),
        };
      } catch (err) {
        if (isDuplicateCredentialError(err) && currentUser.isAnonymous) {
          const pendingCred = GoogleAuthProvider.credentialFromError(
            err as Parameters<typeof GoogleAuthProvider.credentialFromError>[0],
          );
          if (pendingCred) {
            options?.onBeforeAccountSwitch?.(currentUser.uid);
            const switched = await signInWithCredential(auth, pendingCred);
            return {
              status: 'signed_in',
              identity: toCloudUserIdentity(switched.user),
              previousAnonymousUid: currentUser.uid,
            };
          }
        }
        if (isPopupFallbackError(err) && !isEmbeddedIframe()) {
          await linkWithRedirect(currentUser, googleProvider);
          return { status: 'redirecting', identity: null };
        }
        throw err;
      }
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      return {
        status: 'signed_in',
        identity: toCloudUserIdentity(result.user),
      };
    } catch (err) {
      if (isPopupFallbackError(err) && !isEmbeddedIframe()) {
        await signInWithRedirect(auth, googleProvider);
        return { status: 'redirecting', identity: null };
      }
      throw err;
    }
  })();

  googleAuthInFlight = run;
  try {
    return await run;
  } finally {
    if (googleAuthInFlight === run) {
      googleAuthInFlight = null;
    }
  }
}

export async function signOutFromGoogleCloud(): Promise<void> {
  await signOutServerGoogleSession();
  if (!auth || !isFirebaseConfigured) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore Firebase signout error when server OAuth session was primary
  }
}

export function getQuotaUpgradeUrl(): string | null {
  if (!firebaseProjectId || !firestoreDatabaseId) return null;
  return `https://console.firebase.google.com/project/${encodeURIComponent(firebaseProjectId)}/firestore/databases/${encodeURIComponent(firestoreDatabaseId)}/data?openUpgradeDialog=true`;
}

export async function ensurePlayerProfile(
  identity: CloudUserIdentity,
  activeSaveRevision = 0,
  preferredSettings?: GameSettings,
): Promise<{ exists: boolean; activeSaveRevision: number; settings: GameSettings | null }> {
  if (!canUseFirestoreForIdentity(identity) || !db) {
    return { exists: false, activeSaveRevision, settings: null };
  }
  const profilePath = `players/${identity.uid}`;
  const profileRef = doc(db, 'players', identity.uid);
  let snap;
  try {
    snap = await getDocFresh(profileRef);
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, profilePath);
  }
  const roleFields = buildPlayerProfileRoleFields(identity);
  const safePreferredSettings = normalizeSettings(preferredSettings ?? loadSettings());
  if (!snap.exists()) {
    try {
      const safeRev = toSafeInt(activeSaveRevision, 0, 0);
      await setDoc(profileRef, {
        ownerUid: identity.uid,
        playerId: identity.uid,
        displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        activeSaveRevision: safeRev,
        lastPlayedAt: Date.now(),
        settings: safePreferredSettings,
        ...roleFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { exists: true, activeSaveRevision: safeRev, settings: safePreferredSettings };
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  }
  const existingData = snap.data() as Record<string, unknown>;
  const existingRev = toSafeInt(existingData.activeSaveRevision, 0, 0);
  const existingSettings =
    existingData.settings && typeof existingData.settings === 'object'
      ? normalizeSettings(existingData.settings)
      : null;
  const existingPerms = existingData.permissions as Record<string, unknown> | undefined;
  const needsRoleOrSchemaSync =
    existingData.role !== roleFields.role ||
    existingData.isOwner !== roleFields.isOwner ||
    existingData.unlimitedCoins !== roleFields.unlimitedCoins ||
    !existingPerms ||
    existingPerms.canUseOwnerAdminTools !== roleFields.permissions.canUseOwnerAdminTools ||
    !existingSettings;

  if (needsRoleOrSchemaSync) {
    const resolvedSettings = existingSettings ?? safePreferredSettings;
    try {
      await updateDoc(profileRef, {
        displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        activeSaveRevision: existingRev,
        lastPlayedAt: Date.now(),
        settings: resolvedSettings,
        ...roleFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
    return { exists: true, activeSaveRevision: existingRev, settings: resolvedSettings };
  }
  return { exists: true, activeSaveRevision: existingRev, settings: existingSettings };
}

export async function syncCloudProfileSettings(
  identity: CloudUserIdentity,
  nextSettings: GameSettings,
): Promise<boolean> {
  if (!canUseFirestoreForIdentity(identity) || !db) return false;
  const profilePath = `players/${identity.uid}`;
  const profileRef = doc(db, 'players', identity.uid);
  const cleanSettings = normalizeSettings(nextSettings);
  try {
    const profileInfo = await ensurePlayerProfile(identity, 0, cleanSettings);
    const roleFields = buildPlayerProfileRoleFields(identity);
    await updateDoc(profileRef, {
      displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      activeSaveRevision: profileInfo.activeSaveRevision,
      lastPlayedAt: Date.now(),
      settings: cleanSettings,
      ...roleFields,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export interface LoadedCloudSlot {
  exists: boolean;
  save: SaveData | null;
  revision: number;
  lastWriteKind?: CloudWriteKind;
  rawVersion?: number;
}

export async function loadCloudSaveSlot(
  uid: string,
  slotId = 'main',
): Promise<LoadedCloudSlot> {
  if (!db || !isFirebaseConfigured || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return { exists: false, save: null, revision: 0 };
  }
  const safeSlot = sanitizeSlotId(slotId);
  const slotPath = `players/${uid}/saves/${safeSlot}`;
  try {
    const snap = await getDocFresh(doc(db, 'players', uid, 'saves', safeSlot));
    if (!snap.exists()) {
      return { exists: false, save: null, revision: 0 };
    }
    const raw = snap.data() as Record<string, unknown>;
    const rawVersion =
      typeof raw.version === 'number' && Number.isFinite(raw.version)
        ? Math.floor(raw.version)
        : 1;
    const save = cloudDocToSaveData(raw);
    const revision = toSafeInt(raw.saveRevision, 1, 1);
    const rawKind = typeof raw.lastWriteKind === 'string' ? (raw.lastWriteKind as CloudWriteKind) : undefined;
    return { exists: true, save, revision, lastWriteKind: rawKind, rawVersion };
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, slotPath);
  }
}

export function subscribeToMainCloudSave(
  uid: string,
  callbacks: {
    onRemoteSave: (save: SaveData, revision: number) => void;
    onError?: (error: unknown, kind: 'offline' | 'quota_exceeded' | 'error') => void;
  },
): () => void {
  if (
    !db ||
    !isFirebaseConfigured ||
    !VALID_ID_PATTERN.test(uid) ||
    !auth?.currentUser ||
    auth.currentUser.uid !== uid
  ) {
    return () => {};
  }
  const mainPath = `players/${uid}/saves/main`;
  const mainRef = doc(db, 'players', uid, 'saves', 'main');
  return onSnapshot(
    mainRef,
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const raw = snap.data() as Record<string, unknown>;
      const parsed = cloudDocToSaveData(raw);
      if (!parsed) return;
      const rev = toSafeInt(raw.saveRevision, parsed.saveRevision ?? 1, 1);
      callbacks.onRemoteSave({ ...parsed, playerId: uid, saveRevision: rev }, rev);
    },
    (error) => {
      if (isQuotaExceededError(error)) {
        callbacks.onError?.(error, 'quota_exceeded');
        return;
      }
      if (isOfflineError(error)) {
        callbacks.onError?.(error, 'offline');
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, mainPath);
      } catch (structuredErr) {
        callbacks.onError?.(structuredErr, 'error');
      }
    },
  );
}

export async function writeCloudSaveSlot(
  identity: CloudUserIdentity,
  save: SaveData,
  options: {
    slotId?: string;
    writeKind: CloudWriteKind;
    knownExists?: boolean;
    knownRevision?: number;
    knownProfileRevision?: number;
  },
): Promise<{ saved: boolean; revision: number; save: SaveData }> {
  if (!canUseFirestoreForIdentity(identity) || !db) {
    return { saved: false, revision: options.knownRevision ?? 0, save };
  }
  const safeSlot = sanitizeSlotId(options.slotId ?? 'main');
  const slotPath = `players/${identity.uid}/saves/${safeSlot}`;
  const slotRef = doc(db, 'players', identity.uid, 'saves', safeSlot);
  const profileRef = doc(db, 'players', identity.uid);

  const normalized = normalizeSaveData(save);
  if (!normalized) {
    return { saved: false, revision: options.knownRevision ?? 0, save };
  }

  let exists = options.knownExists;
  let baseRev = options.knownRevision ?? normalized.saveRevision ?? 0;
  let knownProfileRev = options.knownProfileRevision ?? 0;
  const resolvedSettings = normalizeSettings(normalized.settings ?? loadSettings());
  let ensuredProfile: { exists: boolean; activeSaveRevision: number; settings: GameSettings | null } | null = null;

  // Never let an untouched default write skip the remote-existence check on an existing main slot
  if (
    safeSlot === 'main' &&
    isUntouchedDefaultSave(normalized) &&
    options.writeKind !== 'explicit_reset' &&
    exists === true
  ) {
    exists = undefined;
  }

  // Verify current remote doc when existence is unknown so we never overwrite valid data with empty defaults
  if (exists === undefined) {
    ensuredProfile = await ensurePlayerProfile(identity, baseRev, resolvedSettings);
    const current = await loadCloudSaveSlot(identity.uid, safeSlot);
    exists = current.exists;
    knownProfileRev = Math.max(knownProfileRev, ensuredProfile.activeSaveRevision);
    baseRev = Math.max(baseRev, current.revision, safeSlot === 'main' ? ensuredProfile.activeSaveRevision : 0);
    if (
      current.exists &&
      isUntouchedDefaultSave(normalized) &&
      options.writeKind !== 'explicit_reset'
    ) {
      return { saved: false, revision: current.revision, save: current.save ?? normalized };
    }
  } else if (!exists) {
    ensuredProfile = await ensurePlayerProfile(
      identity,
      safeSlot === 'main' ? toSafeInt(baseRev, 0, 0) + 1 : 0,
      resolvedSettings,
    );
    knownProfileRev = Math.max(knownProfileRev, ensuredProfile.activeSaveRevision);
    baseRev = Math.max(baseRev, safeSlot === 'main' ? ensuredProfile.activeSaveRevision : 0);
  }

  const nextRevision =
    Math.max(toSafeInt(baseRev, 0, 0), safeSlot === 'main' ? knownProfileRev : 0) + 1;
  const { pendingCloudSync: _dropPending, ...cleanNormalized } = normalized;
  const stampedSave: SaveData = {
    ...cleanNormalized,
    settings: resolvedSettings,
    saveRevision: nextRevision,
    playerId: identity.uid,
    lastSavedAt: Date.now(),
  };

  if (!exists) {
    const profileCheck = ensuredProfile ?? {
      exists: true,
      activeSaveRevision: knownProfileRev,
      settings: resolvedSettings,
    };
    try {
      await setDoc(
        slotRef,
        buildFullCloudSaveDoc(
          identity.uid,
          safeSlot,
          stampedSave,
          nextRevision,
          options.writeKind,
        ),
      );
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        throw error;
      }
      // Check if a concurrent sign-in/write created the slot right before setDoc executed
      let recoveredRemote: LoadedCloudSlot | null = null;
      try {
        const probe = await loadCloudSaveSlot(identity.uid, safeSlot);
        if (probe.exists) {
          recoveredRemote = probe;
        }
      } catch {
        // Ignore probe failure and surface original CREATE error below
      }
      if (!recoveredRemote) {
        handleFirestoreError(error, OperationType.CREATE, slotPath);
      }

      const mergedRev = Math.max(nextRevision, recoveredRemote.revision + 1);
      const safeChoice = chooseSafestSave(stampedSave, recoveredRemote.save);
      const chosenBase = { ...(safeChoice?.chosen ?? stampedSave) };
      delete chosenBase.pendingCloudSync;
      const docToUpdate: SaveData = {
        ...chosenBase,
        settings: normalizeSettings(chosenBase.settings ?? resolvedSettings),
        saveRevision: mergedRev,
        playerId: identity.uid,
        lastSavedAt: Date.now(),
      };
      if (
        isUntouchedDefaultSave(docToUpdate) &&
        options.writeKind !== 'explicit_reset'
      ) {
        return { saved: false, revision: recoveredRemote.revision, save: recoveredRemote.save ?? docToUpdate };
      }
      try {
        const mutable = buildMutableCloudSavePayload(docToUpdate, mergedRev, options.writeKind);
        await updateDoc(slotRef, mutable as unknown as Record<string, FieldValue | unknown>);
        if (safeSlot === 'main') {
          await updateDoc(profileRef, {
            displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
            schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
            activeSaveRevision: Math.max(profileCheck.activeSaveRevision, mergedRev),
            lastPlayedAt: docToUpdate.lastSavedAt,
            settings: docToUpdate.settings ?? resolvedSettings,
            ...buildPlayerProfileRoleFields(identity),
            updatedAt: serverTimestamp(),
          });
        }
        return { saved: true, revision: mergedRev, save: docToUpdate };
      } catch (updateErr) {
        if (isOfflineError(updateErr) || isQuotaExceededError(updateErr)) {
          throw updateErr;
        }
        handleFirestoreError(updateErr, OperationType.UPDATE, slotPath);
      }
    }
    if (safeSlot === 'main') {
      try {
        await updateDoc(profileRef, {
          displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
          schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
          activeSaveRevision: Math.max(profileCheck.activeSaveRevision, nextRevision),
          lastPlayedAt: stampedSave.lastSavedAt,
          settings: resolvedSettings,
          ...buildPlayerProfileRoleFields(identity),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (isOfflineError(error) || isQuotaExceededError(error)) {
          throw error;
        }
        handleFirestoreError(error, OperationType.UPDATE, `players/${identity.uid}`);
      }
    }
    return { saved: true, revision: nextRevision, save: stampedSave };
  }

  try {
    const mutable = buildMutableCloudSavePayload(stampedSave, nextRevision, options.writeKind);
    await updateDoc(slotRef, mutable as unknown as Record<string, FieldValue | unknown>);
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, slotPath);
  }

  if (safeSlot === 'main') {
    try {
      await updateDoc(profileRef, {
        displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        activeSaveRevision: Math.max(knownProfileRev, nextRevision),
        lastPlayedAt: stampedSave.lastSavedAt,
        settings: resolvedSettings,
        ...buildPlayerProfileRoleFields(identity),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, `players/${identity.uid}`);
    }
  }

  return { saved: true, revision: nextRevision, save: stampedSave };
}

/**
 * Atomically archives the player's current progressed save into `saves/backup`
 * BEFORE resetting `saves/main` with `lastWriteKind: 'explicit_reset'`.
 * Satisfies Firestore rule Pillar 7 (`existsAfter(.../saves/backup)`).
 */
export async function resetMainCloudSaveWithBackup(
  identity: CloudUserIdentity,
  previousSave: SaveData | null,
  freshSave: SaveData,
  knownMainRevision = 0,
): Promise<{ revision: number; save: SaveData; hasBackup: boolean }> {
  if (!canUseFirestoreForIdentity(identity) || !db) {
    if (identity.emailVerified) {
      try {
        const srvRes = await writeServerAccountSave(identity, freshSave, {
          allowOverwriteWithDefault: true,
        });
        return {
          revision: srvRes.saveRevision,
          save: srvRes.save,
          hasBackup: Boolean(previousSave && hasRealProgress(previousSave)),
        };
      } catch {
        // Fallback below
      }
    }
    return { revision: knownMainRevision + 1, save: freshSave, hasBackup: false };
  }
  const mainPath = `players/${identity.uid}/saves/main`;
  const profileRef = doc(db, 'players', identity.uid);
  const mainRef = doc(db, 'players', identity.uid, 'saves', 'main');
  const backupRef = doc(db, 'players', identity.uid, 'saves', 'backup');

  try {
    const profileInfo = await ensurePlayerProfile(identity, knownMainRevision);
    const [mainSnap, backupSnap] = await Promise.all([getDocFresh(mainRef), getDocFresh(backupRef)]);
    const remoteMain = mainSnap.exists()
      ? cloudDocToSaveData(mainSnap.data() as Record<string, unknown>)
      : null;
    const remoteMainRev = mainSnap.exists()
      ? toSafeInt(mainSnap.data().saveRevision, 1, 1)
      : 0;
    const remoteBackupRev = backupSnap.exists()
      ? toSafeInt(backupSnap.data().saveRevision, 0, 0)
      : 0;

    // Pick whichever prior save has real progress to archive into cloud backup
    const backupCandidate =
      previousSave && hasRealProgress(previousSave)
        ? previousSave
        : remoteMain && hasRealProgress(remoteMain)
          ? remoteMain
          : previousSave ?? remoteMain ?? freshSave;

    const nextMainRev = Math.max(knownMainRevision, remoteMainRev, profileInfo.activeSaveRevision, 0) + 1;
    const nextBackupRev = Math.max(remoteBackupRev, remoteMainRev, 1) + 1;

    const stampedFresh: SaveData = {
      ...freshSave,
      saveRevision: nextMainRev,
      playerId: identity.uid,
      lastSavedAt: Date.now(),
    };

    const batch = writeBatch(db);
    if (!backupSnap.exists()) {
      batch.set(
        backupRef,
        buildFullCloudSaveDoc(
          identity.uid,
          'backup',
          backupCandidate,
          nextBackupRev,
          'backup',
        ),
      );
    } else if (hasRealProgress(backupCandidate)) {
      batch.update(
        backupRef,
        buildMutableCloudSavePayload(backupCandidate, nextBackupRev, 'backup') as unknown as Record<
          string,
          unknown
        >,
      );
    }

    if (!mainSnap.exists()) {
      batch.set(
        mainRef,
        buildFullCloudSaveDoc(
          identity.uid,
          'main',
          stampedFresh,
          nextMainRev,
          'explicit_reset',
        ),
      );
    } else {
      batch.update(
        mainRef,
        buildMutableCloudSavePayload(stampedFresh, nextMainRev, 'explicit_reset') as unknown as Record<
          string,
          unknown
        >,
      );
    }

    const resolvedSettings = normalizeSettings(freshSave.settings ?? profileInfo.settings ?? loadSettings());
    batch.update(profileRef, {
      displayName: clampUtf8String(identity.displayName, 80, 'لاعب مدينة كيرو'),
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      activeSaveRevision: nextMainRev,
      lastPlayedAt: stampedFresh.lastSavedAt,
      settings: resolvedSettings,
      ...buildPlayerProfileRoleFields(identity),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    void writeServerAccountSave(identity, stampedFresh, { allowOverwriteWithDefault: true }).catch(() => {});
    return {
      revision: nextMainRev,
      save: stampedFresh,
      hasBackup: backupSnap.exists() || hasRealProgress(backupCandidate),
    };
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, mainPath);
  }
}

export async function syncCloudBackupSnapshot(
  identity: CloudUserIdentity,
  save: SaveData,
  options?: {
    knownExists?: boolean;
    knownRevision?: number;
  },
): Promise<{ saved: boolean; revision: number }> {
  if (!canUseFirestoreForIdentity(identity)) {
    return { saved: false, revision: options?.knownRevision ?? 0 };
  }
  const normalized = normalizeSaveData(save);
  if (!normalized || !hasRealProgress(normalized)) {
    return { saved: false, revision: options?.knownRevision ?? 0 };
  }

  let knownExists = options?.knownExists;
  let knownRevision = options?.knownRevision ?? 0;
  if (knownExists === undefined || knownRevision <= 0) {
    const existingBackup = await loadCloudSaveSlot(identity.uid, 'backup');
    knownExists = existingBackup.exists;
    knownRevision = Math.max(knownRevision, existingBackup.revision);
  }

  const res = await writeCloudSaveSlot(identity, normalized, {
    slotId: 'backup',
    writeKind: 'backup',
    knownExists,
    knownRevision,
  });
  return { saved: res.saved, revision: res.revision };
}

export async function restoreMainSaveFromCloudBackup(
  identity: CloudUserIdentity,
  knownMainRevision = 0,
): Promise<{ restored: boolean; save: SaveData | null; revision: number }> {
  if (!canUseFirestoreForIdentity(identity)) {
    if (identity.emailVerified) {
      const srv = await loadServerAccountSave(identity).catch(() => null);
      if (srv?.backupSave) {
        const writeSrv = await writeServerAccountSave(identity, srv.backupSave);
        persistSaveData(writeSrv.save, { allowOverwriteWithDefault: false });
        return { restored: true, save: writeSrv.save, revision: writeSrv.saveRevision };
      }
    }
    return { restored: false, save: null, revision: knownMainRevision };
  }
  await ensurePlayerProfile(identity, knownMainRevision);
  const backupSlot = await loadCloudSaveSlot(identity.uid, 'backup');
  if (!backupSlot.exists || !backupSlot.save) {
    return { restored: false, save: null, revision: knownMainRevision };
  }
  const mainSlot = await loadCloudSaveSlot(identity.uid, 'main');
  const writeRes = await writeCloudSaveSlot(identity, backupSlot.save, {
    slotId: 'main',
    writeKind: 'restore',
    knownExists: mainSlot.exists,
    knownRevision: Math.max(knownMainRevision, mainSlot.revision),
  });
  persistSaveData(writeRes.save, { allowOverwriteWithDefault: false });
  void writeServerAccountSave(identity, writeRes.save).catch(() => {});
  return { restored: writeRes.saved, save: writeRes.save, revision: writeRes.revision };
}

export interface ReconcileOnSignInResult {
  save: SaveData | null;
  source: 'local' | 'remote' | 'none';
  revision: number;
  mainExistsInCloud: boolean;
  hasCloudBackup: boolean;
  migratedLocalToCloud: boolean;
  settings: GameSettings | null;
  messageAr: string | null;
}

const reconcileInFlightByUid = new Map<string, Promise<ReconcileOnSignInResult>>();

export async function reconcileMainSaveOnSignIn(
  identity: CloudUserIdentity,
  localSave: SaveData | null,
  currentSettings?: GameSettings,
): Promise<ReconcileOnSignInResult> {
  const useFirestore = canUseFirestoreForIdentity(identity);
  const useServerSync = Boolean(identity.emailVerified && (identity.authSource === 'server_oauth' || useFirestore));
  if (!useFirestore && !useServerSync) {
    return {
      save: localSave,
      source: localSave ? 'local' : 'none',
      revision: localSave?.saveRevision ?? 0,
      mainExistsInCloud: false,
      hasCloudBackup: false,
      migratedLocalToCloud: false,
      settings: null,
      messageAr: null,
    };
  }

  const existingInFlight = reconcileInFlightByUid.get(identity.uid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const safeLocalSave =
    localSave && isForeignFirebaseUid(localSave.playerId, identity.uid)
      ? null
      : localSave;

  const run = (async (): Promise<ReconcileOnSignInResult> => {
    const fallbackSettings = normalizeSettings(currentSettings ?? loadSettings());

    const serverFetchPromise = useServerSync
      ? loadServerAccountSave(identity).catch((err) => {
          if (!useFirestore) throw err;
          return null;
        })
      : Promise.resolve(null);

    const [profileInfo, mainSlot, backupSlot, serverSaveRes] = await Promise.all([
      useFirestore
        ? ensurePlayerProfile(identity, safeLocalSave?.saveRevision ?? 0, fallbackSettings)
        : Promise.resolve({
            exists: false,
            activeSaveRevision: 0,
            settings: null as GameSettings | null,
          }),
      useFirestore
        ? loadCloudSaveSlot(identity.uid, 'main')
        : Promise.resolve<LoadedCloudSlot>({ exists: false, save: null, revision: 0 }),
      useFirestore
        ? loadCloudSaveSlot(identity.uid, 'backup')
        : Promise.resolve<LoadedCloudSlot>({ exists: false, save: null, revision: 0 }),
      serverFetchPromise,
    ]);

    const hasServerBackup = Boolean(
      serverSaveRes?.backupSave && hasRealProgress(serverSaveRes.backupSave),
    );
    const hasCloudBackup = Boolean(
      (backupSlot.exists && backupSlot.save && hasRealProgress(backupSlot.save)) || hasServerBackup,
    );
    const mainIsExplicitReset =
      mainSlot.exists &&
      mainSlot.lastWriteKind === 'explicit_reset' &&
      !hasRealProgress(mainSlot.save);

    const recoveredFromCloudBackup = Boolean(
      hasCloudBackup &&
        !mainIsExplicitReset &&
        (backupSlot.save || serverSaveRes?.backupSave) &&
        ((!mainSlot.exists || !mainSlot.save || !hasRealProgress(mainSlot.save)) &&
          (!serverSaveRes?.save || !hasRealProgress(serverSaveRes.save))),
    );
    const firestoreRemoteCandidate: SaveData | null =
      useFirestore
        ? mainIsExplicitReset && mainSlot.save
          ? { ...mainSlot.save, explicitResetAt: mainSlot.save.lastSavedAt || Date.now() }
          : mainSlot.save
        : null;
    const serverRemoteCandidate: SaveData | null = serverSaveRes?.save ?? null;
    const mergedRemoteChoice = chooseSafestSave(serverRemoteCandidate, firestoreRemoteCandidate);
    const effectiveRemoteSave: SaveData | null = recoveredFromCloudBackup
      ? (backupSlot.save ?? serverSaveRes?.backupSave ?? null)
      : mergedRemoteChoice?.chosen ?? null;

    const remoteExistsInAnyCloud = Boolean(
      mainSlot.exists || serverSaveRes?.save || recoveredFromCloudBackup,
    );

    const decision = chooseSafestSave(safeLocalSave, effectiveRemoteSave);
    const isOwnerSession = isVerifiedActiveOwnerIdentity(identity);

    if (useFirestore && isOwnerSession && auth?.currentUser) {
      const catalogIds = getAllCatalogItems().map((item) => item.id);
      void syncOwnerAdminDocInFirestore(auth.currentUser, catalogIds).catch(() => false);
    }

    if (!decision) {
      if (isOwnerSession) {
        const freshOwnerSave = createFreshSave();
        const catalogSync = syncOwnerCatalogInventory(freshOwnerSave.inventory);
        const ownerSettings =
          effectiveRemoteSave?.settings ?? profileInfo.settings ?? fallbackSettings;
        const ownerSaveWithArsenal: SaveData = {
          ...freshOwnerSave,
          level: Math.max(35, freshOwnerSave.level ?? 1),
          inventory: catalogSync.inventory,
          settings: ownerSettings,
          playerId: identity.uid,
        };
        const baseRev = Math.max(
          mainSlot.revision,
          profileInfo.activeSaveRevision,
          serverSaveRes?.saveRevision ?? 0,
          0,
        );
        let finalSave = ownerSaveWithArsenal;
        let finalRev = baseRev + 1;
        if (useFirestore) {
          const res = await writeCloudSaveSlot(identity, ownerSaveWithArsenal, {
            slotId: 'main',
            writeKind: mainSlot.exists ? 'autosave' : 'migration',
            knownExists: mainSlot.exists,
            knownRevision: baseRev,
          });
          finalSave = res.save;
          finalRev = res.revision;
          void writeServerAccountSave(identity, finalSave).catch(() => {});
        } else {
          const srvRes = await writeServerAccountSave(identity, ownerSaveWithArsenal);
          finalSave = srvRes.save;
          finalRev = srvRes.saveRevision;
        }
        persistSaveData(finalSave, { skipBackupArchive: true });
        return {
          save: finalSave,
          source: 'local',
          revision: finalRev,
          mainExistsInCloud: true,
          hasCloudBackup,
          migratedLocalToCloud: !remoteExistsInAnyCloud,
          settings: finalSave.settings ?? ownerSettings,
          messageAr: `تم تفعيل حساب المالك ومزامنة ${catalogSync.syncedIds.length} عنصراً ومورداً تلقائياً`,
        };
      }

      const restoredSettings =
        effectiveRemoteSave?.settings ?? profileInfo.settings ?? null;
      if (restoredSettings) {
        saveSettings(restoredSettings);
      }

      return {
        save: null,
        source: 'none',
        revision: Math.max(
          mainSlot.revision,
          profileInfo.activeSaveRevision,
          serverSaveRes?.saveRevision ?? 0,
        ),
        mainExistsInCloud: remoteExistsInAnyCloud,
        hasCloudBackup,
        migratedLocalToCloud: false,
        settings: restoredSettings,
        messageAr: 'تم ربط حساب Google بنجاح',
      };
    }

    if (decision.displaced && hasRealProgress(decision.displaced)) {
      archiveLocalBackupSave(decision.displaced);
    }

    let resolvedChosen = decision.chosen;
    let ownerCatalogChanged = false;
    let ownerCatalogAddedCount = 0;
    let ownerLevelChanged = false;
    if (isOwnerSession) {
      const catalogSync = syncOwnerCatalogInventory(resolvedChosen.inventory);
      if (catalogSync.changed) {
        resolvedChosen = {
          ...resolvedChosen,
          inventory: catalogSync.inventory,
        };
        ownerCatalogChanged = true;
        ownerCatalogAddedCount = catalogSync.addedItems.length;
      }
    }
    if ((TEMPORARY_ALL_PLAYERS_LEVEL_35 || isOwnerSession) && (resolvedChosen.level ?? 1) < 35) {
      resolvedChosen = {
        ...resolvedChosen,
        level: 35,
      };
      ownerLevelChanged = true;
    }

    const remoteNeedsSchemaMigration = Boolean(
      decision.source === 'remote' &&
        mainSlot.exists &&
        (mainSlot.rawVersion ?? CURRENT_SAVE_SCHEMA_VERSION) < CURRENT_SAVE_SCHEMA_VERSION &&
        hasRealProgress(resolvedChosen),
    );
    const needsRemoteWrite = Boolean(
      (decision.source === 'local' && decision.shouldUploadLocal) ||
        ownerCatalogChanged ||
        ownerLevelChanged ||
        remoteNeedsSchemaMigration ||
        (decision.source === 'remote' && recoveredFromCloudBackup) ||
        (useFirestore && !mainSlot.exists && hasRealProgress(resolvedChosen)) ||
        (!serverSaveRes?.save && hasRealProgress(resolvedChosen)),
    );

    if (needsRemoteWrite) {
      const mergedSettings = normalizeSettings(
        decision.source === 'local'
          ? (resolvedChosen.settings ?? fallbackSettings)
          : (effectiveRemoteSave?.settings ??
            mainSlot.save?.settings ??
            profileInfo.settings ??
            fallbackSettings),
      );
      const baseRev = Math.max(
        mainSlot.revision,
        profileInfo.activeSaveRevision,
        serverSaveRes?.saveRevision ?? 0,
        resolvedChosen.saveRevision ?? 0,
      );
      const writeKind: CloudWriteKind =
        decision.source === 'remote' && recoveredFromCloudBackup
          ? 'restore'
          : remoteNeedsSchemaMigration
            ? 'migration'
            : remoteExistsInAnyCloud
              ? 'autosave'
              : 'migration';
      let finalHasCloudBackup = hasCloudBackup;
      if (
        useFirestore &&
        decision.source === 'local' &&
        mainSlot.exists &&
        mainSlot.save &&
        hasRealProgress(mainSlot.save) &&
        !finalHasCloudBackup
      ) {
        try {
          const displacedBkp = await syncCloudBackupSnapshot(identity, mainSlot.save, {
            knownExists: backupSlot.exists,
            knownRevision: backupSlot.revision,
          });
          if (displacedBkp.saved) finalHasCloudBackup = true;
        } catch {
          // Non-fatal: displaced cloud snapshot is still archived locally
        }
      }

      const candidatePayload: SaveData = { ...resolvedChosen, settings: mergedSettings };
      let finalSave: SaveData = candidatePayload;
      let finalRev = baseRev + 1;
      if (useFirestore) {
        const res = await writeCloudSaveSlot(identity, candidatePayload, {
          slotId: 'main',
          writeKind,
          knownExists: mainSlot.exists,
          knownRevision: baseRev,
        });
        finalSave = { ...res.save, settings: res.save.settings ?? mergedSettings };
        finalRev = res.revision;
        void writeServerAccountSave(identity, finalSave, {
          allowOverwriteWithDefault: Boolean(finalSave.explicitResetAt),
        }).catch(() => {});
      } else {
        const srvRes = await writeServerAccountSave(identity, candidatePayload, {
          allowOverwriteWithDefault: Boolean(candidatePayload.explicitResetAt),
        });
        finalSave = { ...srvRes.save, settings: srvRes.save.settings ?? mergedSettings };
        finalRev = Math.max(baseRev, srvRes.saveRevision);
      }

      persistSaveData(finalSave, {
        skipBackupArchive: false,
        allowOverwriteWithDefault: Boolean(finalSave.explicitResetAt),
      });
      const backupNeedsSchemaMigration = Boolean(
        useFirestore &&
          backupSlot.exists &&
          (backupSlot.rawVersion ?? CURRENT_SAVE_SCHEMA_VERSION) < CURRENT_SAVE_SCHEMA_VERSION,
      );
      if (useFirestore && (!finalHasCloudBackup || backupNeedsSchemaMigration) && hasRealProgress(finalSave)) {
        try {
          const bkpRes = await syncCloudBackupSnapshot(identity, finalSave, {
            knownExists: backupSlot.exists,
            knownRevision: backupSlot.revision,
          });
          if (bkpRes.saved) finalHasCloudBackup = true;
        } catch {
          // Non-fatal: main save is already persisted
        }
      }
      return {
        save: finalSave,
        source: decision.source === 'remote' ? 'remote' : 'local',
        revision: finalRev,
        mainExistsInCloud: true,
        hasCloudBackup: finalHasCloudBackup,
        migratedLocalToCloud: !remoteExistsInAnyCloud,
        settings: finalSave.settings ?? mergedSettings,
        messageAr: ownerCatalogChanged
          ? ownerCatalogAddedCount > 0
            ? `تمت مزامنة حساب المالك وإضافة ${ownerCatalogAddedCount} عنصر ومورد إلى الحقيبة`
            : 'تمت مزامنة موارد وعناصر حساب المالك في الحقيبة'
          : recoveredFromCloudBackup
            ? `تمت استعادة تقدمك تلقائياً من النسخة السحابية (المستوى ${finalSave.level ?? 1})`
            : !remoteExistsInAnyCloud
              ? `تم ربط حساب Google وحفظ تقدمك بالكامل (المستوى ${finalSave.level ?? 1})`
              : `تمت مزامنة أحدث تقدمك مع حساب Google بنجاح (المستوى ${finalSave.level ?? 1})`,
      };
    }

    if (decision.source === 'remote') {
      const { pendingCloudSync: _dropPending, ...cleanChosen } = resolvedChosen;
      const restoredSettings =
        cleanChosen.settings ?? profileInfo.settings ?? null;
      const syncedRemote: SaveData = {
        ...cleanChosen,
        ...(restoredSettings ? { settings: normalizeSettings(restoredSettings) } : {}),
        saveRevision: Math.max(
          mainSlot.revision,
          serverSaveRes?.saveRevision ?? 0,
          resolvedChosen.saveRevision ?? 1,
        ),
        playerId: identity.uid,
      };
      if (syncedRemote.settings) {
        saveSettings(syncedRemote.settings);
      }
      persistSaveData(syncedRemote, {
        allowOverwriteWithDefault: Boolean(syncedRemote.explicitResetAt),
      });
      if (!serverSaveRes?.save && hasRealProgress(syncedRemote)) {
        void writeServerAccountSave(identity, syncedRemote).catch(() => {});
      }
      let finalHasCloudBackup = hasCloudBackup;
      if (useFirestore && !finalHasCloudBackup && hasRealProgress(syncedRemote)) {
        try {
          const bkpRes = await syncCloudBackupSnapshot(identity, syncedRemote, {
            knownExists: backupSlot.exists,
            knownRevision: backupSlot.revision,
          });
          if (bkpRes.saved) finalHasCloudBackup = true;
        } catch {
          // Non-fatal
        }
      }
      return {
        save: syncedRemote,
        source: 'remote',
        revision: Math.max(
          syncedRemote.saveRevision ?? mainSlot.revision,
          profileInfo.activeSaveRevision,
          serverSaveRes?.saveRevision ?? 0,
        ),
        mainExistsInCloud: true,
        hasCloudBackup: finalHasCloudBackup,
        migratedLocalToCloud: false,
        settings: syncedRemote.settings ?? null,
        messageAr: `تمت استعادة بيانات حساب Google المرتبط مسبقاً (المستوى ${syncedRemote.level ?? 1}) دون استبدالها`,
      };
    }

    const syncedSettings = resolvedChosen.settings ?? profileInfo.settings ?? null;
    if (syncedSettings) {
      saveSettings(syncedSettings);
    }
    let finalHasCloudBackup = hasCloudBackup;
    if (useFirestore && !finalHasCloudBackup && hasRealProgress(resolvedChosen)) {
      try {
        const bkpRes = await syncCloudBackupSnapshot(identity, resolvedChosen, {
          knownExists: backupSlot.exists,
          knownRevision: backupSlot.revision,
        });
        if (bkpRes.saved) finalHasCloudBackup = true;
      } catch {
        // Non-fatal
      }
    }
    return {
      save: resolvedChosen,
      source: decision.source,
      revision: Math.max(
        mainSlot.revision,
        profileInfo.activeSaveRevision,
        serverSaveRes?.saveRevision ?? 0,
        resolvedChosen.saveRevision ?? 0,
      ),
      mainExistsInCloud: remoteExistsInAnyCloud,
      hasCloudBackup: finalHasCloudBackup,
      migratedLocalToCloud: false,
      settings: syncedSettings,
      messageAr: 'تم ربط حساب Google ومزامنة التقدم بنجاح',
    };
  })();

  reconcileInFlightByUid.set(identity.uid, run);
  try {
    return await run;
  } finally {
    if (reconcileInFlightByUid.get(identity.uid) === run) {
      reconcileInFlightByUid.delete(identity.uid);
    }
  }
}

export type CloudFlushOutcome =
  | 'pushed'
  | 'pulled_remote'
  | 'noop'
  | 'offline'
  | 'quota_exceeded'
  | 'error';

export interface CloudFlushResult {
  ok: boolean;
  outcome: CloudFlushOutcome;
  save?: SaveData;
  revision: number;
}

/**
 * Serialized, debounced cloud save writer with content-hash deduplication,
 * offline queueing, and automatic bidirectional cross-device conflict resolution.
 */
const CLOUD_RETRY_BACKOFF_MS = [4000, 8000, 16000, 32000, 60000] as const;
const CLOUD_BACKUP_MIN_INTERVAL_MS = 3 * 60 * 1000;

export class CloudSaveCoordinator {
  private identity: CloudUserIdentity | null = null;
  private mainExists: boolean | undefined = false;
  private mainRevision = 0;
  private pendingSave: SaveData | null = null;
  private pendingKind: CloudWriteKind = 'autosave';
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private consecutiveErrorCount = 0;
  private inFlight: Promise<CloudFlushResult> | null = null;
  private lastCloudWriteAt = 0;
  private lastSyncedFingerprint: string | null = null;
  private backupExistsInCloud = false;
  private lastCloudBackupAt = 0;
  private lastBackupFingerprint: string | null = null;
  private onStateChange?: (status: CloudSyncStatus, revision: number, lastSavedAt?: number) => void;
  private onSaveStamped?: (stamped: SaveData, origin: 'pushed' | 'pulled_remote') => void;
  private onBackupStateChange?: (hasBackup: boolean) => void;

  constructor(callbacks?: {
    onStateChange?: (status: CloudSyncStatus, revision: number, lastSavedAt?: number) => void;
    onSaveStamped?: (stamped: SaveData, origin: 'pushed' | 'pulled_remote') => void;
    onBackupStateChange?: (hasBackup: boolean) => void;
  }) {
    this.onStateChange = callbacks?.onStateChange;
    this.onSaveStamped = callbacks?.onSaveStamped;
    this.onBackupStateChange = callbacks?.onBackupStateChange;
  }

  private canSyncIdentity(identity: CloudUserIdentity | null): identity is CloudUserIdentity {
    return Boolean(
      identity &&
        identity.emailVerified &&
        (identity.authSource === 'server_oauth' || isFirebaseConfigured),
    );
  }

  public setSession(
    identity: CloudUserIdentity | null,
    mainExists: boolean | undefined,
    revision: number,
    initialSyncedSave?: SaveData | null,
    hasCloudBackup = false,
  ): void {
    this.identity = identity;
    this.mainExists = mainExists;
    this.mainRevision = revision;
    this.consecutiveErrorCount = 0;
    this.backupExistsInCloud = hasCloudBackup;
    this.lastSyncedFingerprint = initialSyncedSave
      ? computeSaveContentFingerprint(initialSyncedSave)
      : null;
    if (this.retryTimer !== null) {
      globalThis.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (!identity) {
      this.pendingSave = null;
      this.lastSyncedFingerprint = null;
      this.backupExistsInCloud = false;
      this.lastBackupFingerprint = null;
      this.lastCloudBackupAt = 0;
      if (this.debounceTimer !== null) {
        globalThis.clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      const anyConfigured = Boolean(isFirebaseConfigured || lastFetchedOAuthConfig?.configured);
      this.onStateChange?.(anyConfigured ? 'signed_out' : 'unconfigured', 0);
    }
  }

  public updateKnownRevision(
    mainExists: boolean | undefined,
    revision: number,
    syncedSave?: SaveData | null,
  ): void {
    this.mainExists = mainExists;
    this.mainRevision = Math.max(this.mainRevision, revision);
    if (syncedSave) {
      this.lastSyncedFingerprint = computeSaveContentFingerprint(syncedSave);
    }
  }

  public getRevision(): number {
    return this.mainRevision;
  }

  public hasPendingSave(): boolean {
    return Boolean(this.pendingSave || this.inFlight);
  }

  public getPendingSaveSnapshot(): SaveData | null {
    return this.pendingSave;
  }

  public getConsecutiveErrorCount(): number {
    return this.consecutiveErrorCount;
  }

  private clearTimers(): void {
    if (this.debounceTimer !== null) {
      globalThis.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer !== null) {
      globalThis.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private scheduleTransientRetry(): void {
    if (!this.pendingSave || !this.identity) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (this.consecutiveErrorCount >= CLOUD_RETRY_BACKOFF_MS.length) return;
    const delayMs = CLOUD_RETRY_BACKOFF_MS[this.consecutiveErrorCount];
    this.consecutiveErrorCount += 1;
    if (this.retryTimer !== null) {
      globalThis.clearTimeout(this.retryTimer);
    }
    const actorUid = this.identity.uid;
    this.retryTimer = globalThis.setTimeout(() => {
      this.retryTimer = null;
      if (this.identity?.uid === actorUid && this.pendingSave) {
        void this.flushNow();
      }
    }, delayMs);
  }

  private maybeTriggerBackgroundCloudBackup(actor: CloudUserIdentity, saved: SaveData, contentFp: string): void {
    if (!canUseFirestoreForIdentity(actor) || !hasRealProgress(saved)) return;
    if (this.lastBackupFingerprint === contentFp && this.backupExistsInCloud) return;
    const now = Date.now();
    if (this.backupExistsInCloud && now - this.lastCloudBackupAt < CLOUD_BACKUP_MIN_INTERVAL_MS) {
      return;
    }
    this.lastCloudBackupAt = now;
    void syncCloudBackupSnapshot(actor, saved, { knownExists: this.backupExistsInCloud ? true : undefined })
      .then((bkpRes) => {
        if (bkpRes.saved && this.identity?.uid === actor.uid) {
          this.backupExistsInCloud = true;
          this.lastBackupFingerprint = contentFp;
          this.onBackupStateChange?.(true);
        }
      })
      .catch(() => {
        // Non-fatal: primary save already succeeded and local backups are intact
      });
  }

  public scheduleSave(save: SaveData, kind: CloudWriteKind = 'autosave', immediate = false): void {
    if (!this.canSyncIdentity(this.identity)) return;

    // Skip redundant automatic cloud writes when no real progress/settings changed
    if (
      kind === 'autosave' &&
      !immediate &&
      !save.pendingCloudSync &&
      this.lastSyncedFingerprint !== null &&
      computeSaveContentFingerprint(save) === this.lastSyncedFingerprint
    ) {
      return;
    }

    this.pendingSave = save;
    this.consecutiveErrorCount = 0;
    // Preserve higher-priority write kind if coalescing
    if (kind === 'manual' || kind === 'migration' || kind === 'restore') {
      this.pendingKind = kind;
    } else if (this.pendingKind === 'autosave') {
      this.pendingKind = kind;
    }

    this.clearTimers();

    if (immediate) {
      void this.flushNow();
      return;
    }

    // Coalesce burst mutations (e.g. chest claim + equip + mission) within 2.5s
    // and enforce a minimum 6s spacing for background autosaves to stay quota-friendly.
    const elapsed = Date.now() - this.lastCloudWriteAt;
    const delayMs = Math.max(2500, elapsed < 6000 ? 6000 - elapsed : 2500);
    this.debounceTimer = globalThis.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushNow();
    }, delayMs);
  }

  public async flushNow(): Promise<CloudFlushResult> {
    if (!this.canSyncIdentity(this.identity)) {
      return { ok: false, outcome: 'error', revision: this.mainRevision };
    }
    this.clearTimers();
    if (this.inFlight) {
      const prior = await this.inFlight;
      if (!this.pendingSave) return prior;
    }
    const saveToWrite = this.pendingSave;
    const writeKind = this.pendingKind;
    if (!saveToWrite) {
      return { ok: true, outcome: 'noop', revision: this.mainRevision };
    }

    const contentFp = computeSaveContentFingerprint(saveToWrite);
    if (
      writeKind === 'autosave' &&
      this.mainExists === true &&
      this.lastSyncedFingerprint !== null &&
      contentFp === this.lastSyncedFingerprint
    ) {
      this.pendingSave = null;
      this.pendingKind = 'autosave';
      this.consecutiveErrorCount = 0;
      const { pendingCloudSync: _drop, ...clean } = saveToWrite;
      persistSaveData({ ...clean, playerId: this.identity.uid, saveRevision: this.mainRevision || undefined }, { skipBackupArchive: true });
      this.onStateChange?.('synced', this.mainRevision, saveToWrite.lastSavedAt);
      return { ok: true, outcome: 'noop', save: clean, revision: this.mainRevision };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.onStateChange?.('offline', this.mainRevision);
      return { ok: false, outcome: 'offline', revision: this.mainRevision };
    }

    this.pendingSave = null;
    this.pendingKind = 'autosave';

    const actor = this.identity;
    this.onStateChange?.('syncing', this.mainRevision);

    const run = async (): Promise<CloudFlushResult> => {
      const useFirestore = canUseFirestoreForIdentity(actor);
      try {
        if (!useFirestore) {
          if (writeKind === 'manual') {
            const srvRemote = await loadServerAccountSave(actor);
            if (srvRemote?.save) {
              this.mainExists = true;
              this.mainRevision = Math.max(this.mainRevision, srvRemote.saveRevision);
              const safe = chooseSafestSave(saveToWrite, srvRemote.save);
              if (safe && safe.source === 'remote') {
                const { pendingCloudSync: _dropPending, ...cleanRemote } = srvRemote.save;
                const syncedRemote: SaveData = {
                  ...cleanRemote,
                  playerId: actor.uid,
                  saveRevision: srvRemote.saveRevision,
                };
                if (syncedRemote.settings) {
                  saveSettings(syncedRemote.settings);
                }
                persistSaveData(syncedRemote, { skipBackupArchive: true });
                this.lastSyncedFingerprint = computeSaveContentFingerprint(syncedRemote);
                this.consecutiveErrorCount = 0;
                this.onSaveStamped?.(syncedRemote, 'pulled_remote');
                this.onStateChange?.('synced', this.mainRevision, syncedRemote.lastSavedAt);
                return {
                  ok: true,
                  outcome: 'pulled_remote',
                  save: syncedRemote,
                  revision: this.mainRevision,
                };
              }
            }
          }

          const srvRes = await writeServerAccountSave(actor, saveToWrite, {
            allowOverwriteWithDefault: writeKind === 'explicit_reset',
          });
          if (this.identity?.uid !== actor.uid) {
            return { ok: false, outcome: 'error', revision: this.mainRevision };
          }
          this.mainExists = true;
          this.mainRevision = Math.max(this.mainRevision, srvRes.saveRevision);
          this.lastCloudWriteAt = Date.now();
          this.consecutiveErrorCount = 0;
          this.lastSyncedFingerprint = computeSaveContentFingerprint(srvRes.save);
          persistSaveData(srvRes.save, { skipBackupArchive: true });
          if (srvRes.saved) {
            this.onSaveStamped?.(srvRes.save, 'pushed');
            this.onStateChange?.('synced', this.mainRevision, srvRes.save.lastSavedAt);
            return { ok: true, outcome: 'pushed', save: srvRes.save, revision: this.mainRevision };
          }
          this.onSaveStamped?.(srvRes.save, 'pulled_remote');
          this.onStateChange?.('synced', this.mainRevision, srvRes.save.lastSavedAt);
          return { ok: true, outcome: 'pulled_remote', save: srvRes.save, revision: this.mainRevision };
        }

        // On manual sync, reconcile against latest server doc first so Device B pulls
        // newer Device A saves cleanly rather than colliding or reverting progress.
        if (writeKind === 'manual') {
          const remote = await loadCloudSaveSlot(actor.uid, 'main');
          if (remote.exists && remote.save) {
            this.mainExists = true;
            this.mainRevision = Math.max(this.mainRevision, remote.revision);
            const safe = chooseSafestSave(saveToWrite, remote.save);
            if (safe && safe.source === 'remote') {
              const { pendingCloudSync: _dropPending, ...cleanRemote } = remote.save;
              const syncedRemote: SaveData = {
                ...cleanRemote,
                playerId: actor.uid,
                saveRevision: remote.revision,
              };
              if (syncedRemote.settings) {
                saveSettings(syncedRemote.settings);
              }
              persistSaveData(syncedRemote, { skipBackupArchive: true });
              this.lastSyncedFingerprint = computeSaveContentFingerprint(syncedRemote);
              this.consecutiveErrorCount = 0;
              this.onSaveStamped?.(syncedRemote, 'pulled_remote');
              this.onStateChange?.('synced', this.mainRevision, syncedRemote.lastSavedAt);
              return {
                ok: true,
                outcome: 'pulled_remote',
                save: syncedRemote,
                revision: remote.revision,
              };
            }
          }
        }

        const res = await writeCloudSaveSlot(actor, saveToWrite, {
          slotId: 'main',
          writeKind,
          knownExists: this.mainExists,
          knownRevision: this.mainRevision,
        });
        if (this.identity?.uid !== actor.uid) {
          return { ok: false, outcome: 'error', revision: this.mainRevision };
        }
        this.mainExists = true;
        this.mainRevision = Math.max(this.mainRevision, res.revision);
        this.lastCloudWriteAt = Date.now();
        this.consecutiveErrorCount = 0;
        if (res.saved) {
          const savedFp = computeSaveContentFingerprint(res.save);
          this.lastSyncedFingerprint = savedFp;
          persistSaveData(res.save, { skipBackupArchive: true });
          void writeServerAccountSave(actor, res.save, {
            allowOverwriteWithDefault: writeKind === 'explicit_reset',
          }).catch(() => {});
          this.onSaveStamped?.(res.save, 'pushed');
          this.onStateChange?.('synced', this.mainRevision, res.save.lastSavedAt);
          this.maybeTriggerBackgroundCloudBackup(actor, res.save, savedFp);
          return { ok: true, outcome: 'pushed', save: res.save, revision: this.mainRevision };
        }
        // Guard prevented default overwrite — remote was preserved & returned
        this.lastSyncedFingerprint = computeSaveContentFingerprint(res.save);
        persistSaveData(res.save, { skipBackupArchive: true });
        this.onSaveStamped?.(res.save, 'pulled_remote');
        this.onStateChange?.('synced', this.mainRevision, res.save.lastSavedAt);
        return { ok: true, outcome: 'pulled_remote', save: res.save, revision: this.mainRevision };
      } catch (err) {
        if (this.identity?.uid !== actor.uid) {
          return { ok: false, outcome: 'error', revision: this.mainRevision };
        }
        if (isQuotaExceededError(err)) {
          this.pendingSave = this.pendingSave ?? saveToWrite;
          this.pendingKind = writeKind;
          this.onStateChange?.('quota_exceeded', this.mainRevision);
          return { ok: false, outcome: 'quota_exceeded', revision: this.mainRevision };
        }
        if (isOfflineError(err)) {
          // Keep pending save for next retry when back online
          this.pendingSave = this.pendingSave ?? saveToWrite;
          this.pendingKind = writeKind;
          this.onStateChange?.('offline', this.mainRevision);
          return { ok: false, outcome: 'offline', revision: this.mainRevision };
        }

        if (useFirestore) {
          // Only retry immediately when a real cross-device revision conflict or concurrent creation occurred
          try {
            const remote = await loadCloudSaveSlot(actor.uid, 'main');
            const hasRevisionConflict =
              remote.exists && (remote.revision > this.mainRevision || this.mainExists === false);
            if (hasRevisionConflict) {
              const safe = chooseSafestSave(saveToWrite, remote.save);
              if (safe && safe.source === 'local' && hasRealProgress(safe.chosen)) {
                const retryRes = await writeCloudSaveSlot(actor, safe.chosen, {
                  slotId: 'main',
                  writeKind,
                  knownExists: remote.exists,
                  knownRevision: Math.max(remote.revision, this.mainRevision),
                });
                this.mainExists = true;
                this.mainRevision = Math.max(this.mainRevision, retryRes.revision);
                this.lastCloudWriteAt = Date.now();
                this.consecutiveErrorCount = 0;
                if (retryRes.saved) {
                  const retryFp = computeSaveContentFingerprint(retryRes.save);
                  this.lastSyncedFingerprint = retryFp;
                  persistSaveData(retryRes.save, { skipBackupArchive: true });
                  this.onSaveStamped?.(retryRes.save, 'pushed');
                  this.maybeTriggerBackgroundCloudBackup(actor, retryRes.save, retryFp);
                }
                this.onStateChange?.('synced', this.mainRevision, retryRes.save.lastSavedAt);
                return {
                  ok: retryRes.saved,
                  outcome: retryRes.saved ? 'pushed' : 'noop',
                  save: retryRes.save,
                  revision: this.mainRevision,
                };
              }
              if (safe && safe.source === 'remote' && remote.save) {
                this.mainExists = true;
                this.mainRevision = remote.revision;
                this.consecutiveErrorCount = 0;
                const { pendingCloudSync: _dropPending, ...cleanRemote } = remote.save;
                const syncedRemote: SaveData = {
                  ...cleanRemote,
                  playerId: actor.uid,
                  saveRevision: remote.revision,
                };
                if (syncedRemote.settings) {
                  saveSettings(syncedRemote.settings);
                }
                persistSaveData(syncedRemote, { skipBackupArchive: true });
                this.lastSyncedFingerprint = computeSaveContentFingerprint(syncedRemote);
                this.onSaveStamped?.(syncedRemote, 'pulled_remote');
                this.onStateChange?.('synced', this.mainRevision, syncedRemote.lastSavedAt);
                return {
                  ok: true,
                  outcome: 'pulled_remote',
                  save: syncedRemote,
                  revision: this.mainRevision,
                };
              }
            }
          } catch (retryErr) {
            if (isQuotaExceededError(retryErr)) {
              this.pendingSave = this.pendingSave ?? saveToWrite;
              this.pendingKind = writeKind;
              this.onStateChange?.('quota_exceeded', this.mainRevision);
              return { ok: false, outcome: 'quota_exceeded', revision: this.mainRevision };
            }
            if (isOfflineError(retryErr)) {
              this.pendingSave = this.pendingSave ?? saveToWrite;
              this.pendingKind = writeKind;
              this.onStateChange?.('offline', this.mainRevision);
              return { ok: false, outcome: 'offline', revision: this.mainRevision };
            }
          }
        }
        // Keep last healthy pending save intact and schedule bounded automatic retry
        this.pendingSave = this.pendingSave ?? saveToWrite;
        this.pendingKind = writeKind;
        this.onStateChange?.('error', this.mainRevision);
        this.scheduleTransientRetry();
        return { ok: false, outcome: 'error', revision: this.mainRevision };
      } finally {
        this.inFlight = null;
      }
    };

    this.inFlight = run();
    const result = await this.inFlight;
    if (this.pendingSave && this.identity?.uid === actor.uid && result.ok) {
      return this.flushNow();
    }
    return result;
  }

  public dispose(): void {
    this.clearTimers();
    this.pendingSave = null;
  }
}
