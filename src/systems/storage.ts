import {
  ActiveHomeId,
  CityConquestArmyOrder,
  CityConquestArmyRole,
  CityConquestArmyUnitState,
  CityConquestFormation,
  CityConquestHouseSubtype,
  CityConquestPurchasedBuilding,
  CityConquestSaveState,
  CityConquestShadowAssignment,
  CityConquestShopSubtype,
  CityConquestStationId,
  CityConquestTaxRate,
  CityConquestUnitKind,
  CityConquestUnitRank,
  CityConquestWallTier,
  GameItem,
  GameSettings,
  GuardOrder,
  HouseId,
  KingdomDefenseSaveState,
  KingdomDefenseWallSide,
  KingdomWarPhase,
  KingdomWarSaveState,
  MilitaryBaseSaveState,
  PreservedFrontierProjectileState,
  PreservedFrontierRaiderState,
  PreservedWarBossState,
  PreservedWarCommanderState,
  PreservedWarEnemyCommanderState,
  PreservedWarGuardState,
  PreservedWarMonsterState,
  PreservedWarProjectileState,
  PreservedWarRemnantState,
  RedeemCodeHistoryEntry,
  RedeemSaveState,
  SaveData,
  ShadowCompanion,
  ShadowRank,
  TojiInvasionSaveState,
  Vec3Tuple,
  WarBossId,
  WarMonsterType,
} from '../types/game';
import {
  BROOKS_SWORD_DAMAGE_BY_LEVEL,
  BROOKS_SWORD_ID,
  DARKNESS_KING_HOODIE_ID,
  DARKNESS_KING_HOODIE_ITEM,
  DARKNESS_KING_HOODIE_MAX_HP,
  getAllShopItems,
  getLevelGatedSwordSpec,
  GOJO_OUTFIT_ID,
  GOJO_OUTFIT_ITEM,
  GOJO_SWORD_DAMAGE_BY_LEVEL,
  GOJO_SWORD_ID,
  ITEM_CATALOG,
  MUZAN_TOKEN_ID,
  MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL,
  MUZAN_TWIN_BLADES_ID,
  normalizeSavedItem,
  ODO_SWORD_DAMAGE_BY_LEVEL,
  ODO_SWORD_ID,
  PRO_HOODIE_ID,
  PRO_HOODIE_SECOND_UPGRADE_CONFIG,
  RAGNA_TOKEN_ID,
  RINNEGAN_EYE_ID,
  VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL,
  VOID_DESTROYER_SWORD_HP_BONUS_PCT,
  VOID_DESTROYER_SWORD_ID,
  VOID_DESTROYER_SWORD_PRICE,
  VOID_DESTROYER_SWORD_SPEED_BONUS_PCT,
} from '../world/items';
import {
  createDefaultRandomGateState,
  normalizeRandomGateState,
} from '../world/randomGates';
import {
  createCanonicalStarterShadows,
  DARKNESS_KING_SHADOW_ID,
  DARKNESS_KING_SOURCE_ID,
  getMaxActiveShadowsForLevel,
  GIANT_MAIN_SOURCE_ID,
  GIANT_SMALL_SOURCE_ID,
  SHADOW_RANK_LABELS,
  SHADOW_SELL_VALUES_BY_RANK,
  STARTER_S_SHADOW_ID,
  STARTER_SUPPORT_SHADOW_ID,
  TOJI_BOSS_SOURCE_ID,
  MAX_SHADOW_POWER_MULTIPLIER,
  TOJI_SHADOW_BASE_ATTACK,
  TOJI_SHADOW_ID,
  TOJI_SHADOW_LEVEL_ATTACK_BONUS,
  TOJI_SHADOW_MAX_HP,
  TOJI_SHADOW_MAX_LEVEL,
  VARKON_BOSS_SOURCE_ID,
  VARKON_SHADOW_ID,
} from '../world/shadows';
import {
  createDefaultRawCityLifeState,
  normalizeRawCityLifeState,
} from '../world/rawCityLifeData';
import {
  createDefaultMilitaryBaseState,
  normalizeMilitaryBaseState,
} from '../world/militaryBaseData';
import {
  createDefaultDailyMissionsState,
  normalizeDailyMissionsState,
} from './dailyMissions';
import {
  createDefaultPlayerRankState,
  DEFAULT_PLAYER_RANK,
  DEFAULT_PLAYER_RANK_INDEX,
  normalizePlayerRankState,
} from '../world/playerRank';
import {
  createInitialCitadelSaveState,
  normalizeCitadelSaveState,
} from '../world/citadelData';

export const CURRENT_SAVE_SCHEMA_VERSION = 6;

const SETTINGS_KEY = 'raw_city_settings_v1';
const SAVE_KEY = 'raw_city_save_v1';
const SAVE_BACKUP_KEY = 'raw_city_save_backup_v1';
const SAVE_HEALTHY_CHECKPOINT_KEY = 'raw_city_save_healthy_checkpoint_v1';
const UID_SAVE_KEY_PREFIX = 'raw_city_save_uid_v1_';
const UID_BACKUP_KEY_PREFIX = 'raw_city_save_uid_backup_v1_';
const UID_HEALTHY_CHECKPOINT_KEY_PREFIX = 'raw_city_save_uid_healthy_checkpoint_v1_';
const LEGACY_SAVE_KEYS = [
  'raw_city_save_v4',
  'raw_city_save_v3',
  'raw_city_save_v2',
  'raw_city_save_v0',
  'raw_city_save',
];
const STABLE_PLAYER_ID_KEY = 'raw_city_player_id_v1';
const INTRO_SEEN_KEY = 'raw_city_intro_seen_v1';
const IDB_NAME = 'raw_city_persistent_saves_v1';
const IDB_STORE = 'saves';

export function isGuestOrUnclaimedPlayerId(playerId: string | null | undefined): boolean {
  return !playerId || playerId.startsWith('plr_');
}

export function isFirebaseUid(playerId: string | null | undefined): playerId is string {
  return (
    typeof playerId === 'string' &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(playerId) &&
    !playerId.startsWith('plr_')
  );
}

export function isForeignFirebaseUid(
  localPlayerId: string | null | undefined,
  remotePlayerId: string | null | undefined,
): boolean {
  return (
    isFirebaseUid(localPlayerId) &&
    isFirebaseUid(remotePlayerId) &&
    localPlayerId !== remotePlayerId
  );
}

export function getUidSaveStorageKey(uid: string): string {
  return `${UID_SAVE_KEY_PREFIX}${uid}`;
}

export function getUidBackupStorageKey(uid: string): string {
  return `${UID_BACKUP_KEY_PREFIX}${uid}`;
}

export function getUidHealthyCheckpointStorageKey(uid: string): string {
  return `${UID_HEALTHY_CHECKPOINT_KEY_PREFIX}${uid}`;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  adaptiveQuality: true,
  showFpsCounter: true,
  shadowsEnabled: true,
  fov: 58,
  mouseSensitivity: 1.0,
  masterVolume: 0.75,
  ambientVolume: 0.65,
  timeOfDay: 'golden',
  showControlHints: true,
  controlMode: 'auto',
};

export const STARTING_POSITION = { x: 0, y: 0.12, z: 16 };

export const WAR_COUNTDOWN_DURATION_MS = 2 * 60 * 60 * 1000;

export function createDefaultKingdomWarState(nowMs = Date.now()): KingdomWarSaveState {
  return {
    wave: 1,
    phase: 'countdown',
    attackStartAtEpochMs: nowMs + WAR_COUNTDOWN_DURATION_MS,
    warningBroadcastedWave: 0,
    defeatedBossIds: [],
    bossExtractionAttemptedIds: [],
    bossRewardClaimedIds: [],
    guardOrder: 'defend',
    commanderSummoned: false,
    commanderLevel: 1,
    commanderRank: 'S',
    kingdomIntegrity: 100,
    rebuildProgress: 0,
    occupiedDistrictsCleared: [],
    warOutcomeProcessedWave: 0,
    attackPaused: false,
    pauseStateManaged: true,
    pausedCountdownRemainingMs: null,
    pausedMonstersRemaining: null,
    level5AttackTriggered: false,
    level5VictoryRewardClaimed: false,
    enemyCommanderDefeated: false,
    preservedEnemyCommander: null,
  };
}

export function createDefaultKingdomDefenseState(): KingdomDefenseSaveState {
  return {
    raiderSeq: 1,
    frontierCycleIdx: 0,
    frontierSpawnTimer: 6.5,
    totalKills: 0,
    interceptedProjectiles: 0,
    raiders: [],
    frontierProjectiles: [],
  };
}

export const TOJI_INVASION_MAX_HP = 75_000_000;

export function createDefaultTojiInvasionState(): TojiInvasionSaveState {
  return {
    triggered: false,
    active: false,
    defeated: false,
    rewardClaimed: false,
    savedHp: TOJI_INVASION_MAX_HP,
    maxHp: TOJI_INVASION_MAX_HP,
    elapsedSec: 0,
    escalationLevel: 1,
    wallBreached: false,
    pos: { x: 18, y: 0.12, z: 124 },
  };
}

export function normalizeTojiInvasionState(raw: unknown): TojiInvasionSaveState {
  const def = createDefaultTojiInvasionState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
  const r = raw as Partial<TojiInvasionSaveState>;
  const defeated = Boolean(r.defeated);
  const triggered = defeated || Boolean(r.triggered);
  const active = defeated ? false : Boolean(r.active && triggered);
  const rewardClaimed = Boolean(r.rewardClaimed);
  const maxHp = TOJI_INVASION_MAX_HP;
  const savedHp = defeated
    ? 0
    : typeof r.savedHp === 'number' && Number.isFinite(r.savedHp)
      ? Math.max(1, Math.min(maxHp, Math.round(r.savedHp)))
      : maxHp;
  const elapsedSec =
    typeof r.elapsedSec === 'number' && Number.isFinite(r.elapsedSec)
      ? Math.max(0, Math.min(86400, Number(r.elapsedSec.toFixed(2))))
      : 0;
  const escalationLevel =
    typeof r.escalationLevel === 'number' && Number.isFinite(r.escalationLevel)
      ? Math.max(1, Math.min(6, Math.floor(r.escalationLevel)))
      : 1;
  return {
    triggered,
    active,
    defeated,
    rewardClaimed,
    savedHp,
    maxHp,
    elapsedSec,
    escalationLevel,
    wallBreached: Boolean(r.wallBreached),
    pos: normalizeVec3(r.pos, def.pos),
  };
}

export const CITY_CONQUEST_KING_MAX_HP = 200_000_000;

export function createDefaultCityConquestArmyUnits(): CityConquestArmyUnitState[] {
  const units: CityConquestArmyUnitState[] = [];
  const squads: Array<{
    role: CityConquestArmyRole;
    rank: CityConquestUnitRank;
    unitKind: CityConquestUnitKind;
    nameAr: string;
    hp: number;
    station: CityConquestStationId;
    coords: Array<[number, number]>;
  }> = [
    // Rank S — Front Gate & Perimeter Defenders (24 units)
    {
      role: 'soldier',
      rank: 'S',
      unitKind: 'soldier',
      nameAr: 'رمّاح السور الملكي',
      hp: 4_800,
      station: 'main_gate',
      coords: [
        [-11, 63], [-6.5, 65], [6.5, 65], [11, 63], [-16, 56], [16, 56],
      ],
    },
    {
      role: 'archer',
      rank: 'S',
      unitKind: 'archer',
      nameAr: 'رامي الأبراج النخبة',
      hp: 4_200,
      station: 'towers',
      coords: [
        [-18, 52], [18, 52], [-48, 22], [48, 22], [-48, -22], [48, -22],
      ],
    },
    {
      role: 'knight',
      rank: 'S',
      unitKind: 'knight',
      nameAr: 'فارس الدرع الملكي',
      hp: 6_400,
      station: 'plaza',
      coords: [
        [-12, 26], [12, 26], [-15, 10], [15, 10], [-11, -4], [11, -4],
      ],
    },
    {
      role: 'soldier',
      rank: 'S',
      unitKind: 'beast',
      nameAr: 'ذئب الصيد الملكي',
      hp: 5_600,
      station: 'south_wall',
      coords: [
        [-24, 42], [24, 42], [-24, 18], [24, 18], [-22, 50], [22, 50],
      ],
    },
    // Rank SS — Royal Wardens, Armored Golems & Court Sharpshooters (14 units)
    {
      role: 'elite',
      rank: 'SS',
      unitKind: 'elite',
      nameAr: 'قائد كتيبة النخبة',
      hp: 12_500,
      station: 'plaza',
      coords: [
        [-8, 34], [8, 34], [-9, -14], [9, -14],
      ],
    },
    {
      role: 'archer',
      rank: 'SS',
      unitKind: 'archer',
      nameAr: 'قناص البلاط الملكي',
      hp: 9_800,
      station: 'north_wall',
      coords: [
        [-14, 4], [14, 4], [-16, -26], [16, -26],
      ],
    },
    {
      role: 'knight',
      rank: 'SS',
      unitKind: 'knight',
      nameAr: 'فارس الطليعة المدرّع',
      hp: 13_800,
      station: 'palace',
      coords: [
        [-7, -18], [7, -18], [0, 44],
      ],
    },
    {
      role: 'knight',
      rank: 'SS',
      unitKind: 'golem',
      nameAr: 'عملاق الحصن الفولاذي',
      hp: 16_500,
      station: 'main_gate',
      coords: [
        [-4.5, 48], [4.5, 48], [0, 18],
      ],
    },
    // Rank SSS — Sovereign Champions, Abyssal Behemoths & Court Marksmen (6 units)
    {
      role: 'elite',
      rank: 'SSS',
      unitKind: 'champion',
      nameAr: 'بطل الحرس الإمبراطوري',
      hp: 28_000,
      station: 'palace',
      coords: [
        [-6, -22], [6, -22],
      ],
    },
    {
      role: 'elite',
      rank: 'SSS',
      unitKind: 'colossus',
      nameAr: 'وحش الهاوية الحارس',
      hp: 34_000,
      station: 'palace',
      coords: [
        [-12, -20], [12, -20],
      ],
    },
    {
      role: 'archer',
      rank: 'SSS',
      unitKind: 'champion',
      nameAr: 'سيد قناصة العرش',
      hp: 22_000,
      station: 'palace',
      coords: [
        [-10, -29], [10, -29],
      ],
    },
  ];
  let seq = 1;
  for (const grp of squads) {
    grp.coords.forEach(([x, z], i) => {
      units.push({
        id: `cc-army-${grp.rank.toLowerCase()}-${grp.unitKind}-${seq++}`,
        nameAr: `${grp.nameAr} ${i + 1}`,
        role: grp.role,
        rank: grp.rank,
        unitKind: grp.unitKind,
        station: grp.station,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        hp: grp.hp,
        maxHp: grp.hp,
      });
    });
  }
  return units;
}

export function createDefaultCityConquestState(nowMs = Date.now()): CityConquestSaveState {
  return {
    conquered: false,
    kingHp: CITY_CONQUEST_KING_MAX_HP,
    kingMaxHp: CITY_CONQUEST_KING_MAX_HP,
    palaceLevel: 1,
    treasuryGold: 5000,
    wood: 250,
    stone: 250,
    taxRate: 'normal',
    economyLastTickAt: nowMs,
    armyFormation: 'line',
    armyOrder: 'guard_palace',
    customTarget: null,
    armyUnits: createDefaultCityConquestArmyUnits(),
    shadowAssignments: [],
    wallTier: 'none',
    ownedWallTiers: [],
    purchasedBuildings: [],
    cityEditorUnlocked: false,
    citizenPopulation: 16,
    citizenDeaths: 0,
  };
}

export function createFreshSave(): SaveData {
  const starters = createCanonicalStarterShadows();
  return {
    version: CURRENT_SAVE_SCHEMA_VERSION,
    playerPosition: { ...STARTING_POSITION },
    playerRotationY: Math.PI,
    cameraYaw: Math.PI,
    cameraPitch: 0.28,
    currentDistrict: 'باب السلام وساحة الياسمين',
    discoveredLandmarks: ['sahat-al-yasmin'],
    playTimeSeconds: 0,
    lastSavedAt: Date.now(),
    hp: 100,
    maxHp: 100,
    energy: 100,
    maxEnergy: 100,
    coins: 120,
    xp: 0,
    level: 1,
    inventory: [],
    equipped: {
      hoodieId: null,
      shirtId: null,
      pantsId: null,
      shoesId: null,
      swordId: null,
      crownId: null,
    },
    starterChestOpened: false,
    starterChestClaimed: false,
    arsenalChestClaimed: false,
    preBossGiftOpened: false,
    preBossGiftClaimed: false,
    completedMissionIds: [],
    firstGuardianDefeated: false,
    guardianClearCount: 0,
    secondBossDefeated: false,
    darknessKingClearCount: 0,
    darknessKingIntroSeen: false,
    sasukeClearCount: 0,
    ragnaClearCount: 0,
    elementalClearCount: 0,
    muzanGuardClearCount: 0,
    itachiClearCount: 0,
    coinsBoost2xRemainingSec: 0,
    xpBoost2xRemainingSec: 0,
    astralTitanDefeated: false,
    astralTitanClearCount: 0,
    astralTitanRewardClaimed: false,
    astralTitanShadowExtracted: false,
    astralTitanSavedHp: 10_000_000,
    astralTitanPortalUnlocked: false,
    unlockedAchievements: [],
    shadows: starters,
    summonedShadowIds: [STARTER_SUPPORT_SHADOW_ID],
    equippedShadowId: STARTER_SUPPORT_SHADOW_ID,
    shadowShards: 0,
    claimedBossShardRewardIds: [],
    bossRewardRunSeq: 0,
    retiredStarterShadowIds: [],
    varkonShadowFirstClearAttemptUsed: false,
    bossExtractionAttempts: {},
    kingdomWar: createDefaultKingdomWarState(),
    kingdomDefense: createDefaultKingdomDefenseState(),
    devCoinsClaimed: false,
    voidSwordShopNotified: false,
    randomGates: createDefaultRandomGateState(),
    ownedHouses: [],
    activeHomeId: 'default',
    masterGateGuardShadowIds: [null, null],
    cityConquest: createDefaultCityConquestState(),
    rawCityLife: createDefaultRawCityLifeState(),
    militaryBase: createDefaultMilitaryBaseState(),
    tojiInvasion: createDefaultTojiInvasionState(),
    dailyMissions: createDefaultDailyMissionsState(),
    redeemState: createDefaultRedeemState(),
    playerRank: createDefaultPlayerRankState(),
    citadel: createInitialCitadelSaveState(),
  };
}

export function createDefaultRedeemState(): RedeemSaveState {
  return {
    redeemedCodes: [],
    redeemHistory: [],
    luckBoost2xRemainingSec: 0,
    powerBoost50RemainingSec: 0,
    damageBoost25RemainingSec: 0,
    lifelongCoinBonusPct: 0,
    temporaryInfinityExpiresAtMs: 0,
    temporaryGojoOutfitExpiresAtMs: 0,
  };
}

export function normalizeRedeemState(raw: unknown): RedeemSaveState {
  const fresh = createDefaultRedeemState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fresh;
  }
  const obj = raw as Partial<RedeemSaveState>;
  const redeemedSet = new Set<string>();
  const redeemedCodes: string[] = [];
  if (Array.isArray(obj.redeemedCodes)) {
    for (const c of obj.redeemedCodes) {
      if (typeof c === 'string') {
        const clean = c.trim().toUpperCase();
        if (clean.length >= 3 && clean.length <= 32 && !redeemedSet.has(clean)) {
          redeemedSet.add(clean);
          redeemedCodes.push(clean);
          if (redeemedCodes.length >= 64) break;
        }
      }
    }
  }
  const redeemHistory: RedeemCodeHistoryEntry[] = Array.isArray(obj.redeemHistory)
    ? (obj.redeemHistory as RedeemCodeHistoryEntry[])
        .filter((h) => h && typeof h.code === 'string' && typeof h.redeemedAt === 'number')
        .slice(0, 64)
    : [];
  const safeSec = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  const safeMs = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

  return {
    redeemedCodes,
    redeemHistory,
    luckBoost2xRemainingSec: safeSec(obj.luckBoost2xRemainingSec, 86_400),
    powerBoost50RemainingSec: safeSec(obj.powerBoost50RemainingSec, 86_400),
    damageBoost25RemainingSec: safeSec(obj.damageBoost25RemainingSec, 86_400),
    lifelongCoinBonusPct:
      typeof obj.lifelongCoinBonusPct === 'number' && Number.isFinite(obj.lifelongCoinBonusPct)
        ? Math.max(0, Math.min(500, Math.floor(obj.lifelongCoinBonusPct)))
        : 0,
    temporaryInfinityExpiresAtMs: safeMs(obj.temporaryInfinityExpiresAtMs),
    temporaryGojoOutfitExpiresAtMs: safeMs(obj.temporaryGojoOutfitExpiresAtMs),
  };
}

export function normalizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }
  const parsed = raw as Partial<GameSettings> & { graphicsQuality?: string };
  const rawQ = parsed.graphicsQuality;
  const migratedQuality: GameSettings['graphicsQuality'] =
    rawQ === 'low' || rawQ === 'high' || rawQ === 'ultra'
      ? rawQ
      : rawQ === 'medium'
        ? 'high'
        : DEFAULT_SETTINGS.graphicsQuality;
  const timeOfDay: GameSettings['timeOfDay'] =
    parsed.timeOfDay === 'dawn' ||
    parsed.timeOfDay === 'noon' ||
    parsed.timeOfDay === 'golden' ||
    parsed.timeOfDay === 'dusk'
      ? parsed.timeOfDay
      : DEFAULT_SETTINGS.timeOfDay;
  const controlMode: GameSettings['controlMode'] =
    parsed.controlMode === 'auto' || parsed.controlMode === 'pc' || parsed.controlMode === 'mobile'
      ? parsed.controlMode
      : DEFAULT_SETTINGS.controlMode;
  const clampNum = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;

  return {
    graphicsQuality: migratedQuality,
    adaptiveQuality:
      typeof parsed.adaptiveQuality === 'boolean'
        ? parsed.adaptiveQuality
        : DEFAULT_SETTINGS.adaptiveQuality,
    showFpsCounter:
      typeof parsed.showFpsCounter === 'boolean'
        ? parsed.showFpsCounter
        : DEFAULT_SETTINGS.showFpsCounter,
    shadowsEnabled:
      typeof parsed.shadowsEnabled === 'boolean'
        ? parsed.shadowsEnabled
        : DEFAULT_SETTINGS.shadowsEnabled,
    fov: Math.round(clampNum(parsed.fov, 48, 75, DEFAULT_SETTINGS.fov)),
    mouseSensitivity: Number(
      clampNum(parsed.mouseSensitivity, 0.4, 2.2, DEFAULT_SETTINGS.mouseSensitivity).toFixed(2),
    ),
    masterVolume: Number(
      clampNum(parsed.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume).toFixed(2),
    ),
    ambientVolume: Number(
      clampNum(parsed.ambientVolume, 0, 1, DEFAULT_SETTINGS.ambientVolume).toFixed(2),
    ),
    timeOfDay,
    showControlHints:
      typeof parsed.showControlHints === 'boolean'
        ? parsed.showControlHints
        : DEFAULT_SETTINGS.showControlHints,
    controlMode,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Safely migrates older v1/v2/v3/v4 saves without wiping existing player progress,
 * position, starter chest status, coins, upgrades, or claimed items.
 */
function migrateLegacyItem(raw: Partial<GameItem>): GameItem {
  const catalogMatch = raw.id ? ITEM_CATALOG[raw.id] : undefined;
  const isHoodie = raw.id === 'basic-hoodie' || raw.category === 'hoodie';
  const rawUpgrade =
    typeof raw.upgradeLevel === 'number' && Number.isFinite(raw.upgradeLevel)
      ? Math.max(0, Math.floor(raw.upgradeLevel))
      : 0;
  const upgradeLevel = rawUpgrade;
  const powerMult =
    typeof raw.powerMultiplier === 'number' &&
    Number.isFinite(raw.powerMultiplier) &&
    raw.powerMultiplier > 1
      ? Math.max(1, Math.round(raw.powerMultiplier))
      : undefined;
  const citadelEnhanceCount =
    typeof raw.citadelEnhanceCount === 'number' &&
    Number.isFinite(raw.citadelEnhanceCount) &&
    raw.citadelEnhanceCount > 0
      ? Math.floor(raw.citadelEnhanceCount)
      : undefined;
  const citadelDamageBonusPct =
    typeof raw.citadelDamageBonusPct === 'number' &&
    Number.isFinite(raw.citadelDamageBonusPct) &&
    raw.citadelDamageBonusPct > 0
      ? raw.citadelDamageBonusPct
      : undefined;
  const extraCitadelFields = {
    ...(citadelEnhanceCount !== undefined ? { citadelEnhanceCount } : {}),
    ...(citadelDamageBonusPct !== undefined ? { citadelDamageBonusPct } : {}),
  };

  if (raw.id === DARKNESS_KING_HOODIE_ID) {
    const baseDef = DARKNESS_KING_HOODIE_ITEM.stats.defense ?? 35;
    const expectedDef = baseDef + Math.min(3, upgradeLevel) * 10;
    const preservedDefense =
      typeof raw.stats?.defense === 'number' && Number.isFinite(raw.stats.defense)
        ? Math.max(expectedDef, raw.stats.defense)
        : expectedDef;
    const rawStats = raw.stats ? { ...raw.stats } : { weightKg: 0.7 };
    delete rawStats.hpMultiplier;
    return {
      ...DARKNESS_KING_HOODIE_ITEM,
      ...raw,
      id: DARKNESS_KING_HOODIE_ID,
      name: DARKNESS_KING_HOODIE_ITEM.name,
      nameAr: DARKNESS_KING_HOODIE_ITEM.nameAr,
      description: DARKNESS_KING_HOODIE_ITEM.description,
      descriptionAr: DARKNESS_KING_HOODIE_ITEM.descriptionAr,
      rarity: DARKNESS_KING_HOODIE_ITEM.rarity,
      rarityAr: DARKNESS_KING_HOODIE_ITEM.rarityAr,
      category: 'hoodie',
      stats: {
        ...rawStats,
        defense: preservedDefense,
        fixedMaxHp: DARKNESS_KING_HOODIE_MAX_HP,
        speedBonusPct: DARKNESS_KING_HOODIE_ITEM.stats.speedBonusPct,
        weightKg: DARKNESS_KING_HOODIE_ITEM.stats.weightKg,
      },
      specialAbility: null,
      sellPrice: raw.sellPrice ?? DARKNESS_KING_HOODIE_ITEM.sellPrice,
      quantity: Math.max(1, Math.floor(typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : 1)),
      upgradeLevel: Math.min(3, upgradeLevel),
      maxUpgradeLevel: DARKNESS_KING_HOODIE_ITEM.maxUpgradeLevel,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }

  // Upgrade existing saves to latest catalog & upgrade curve specs while preserving
  // player's earned upgradeLevel, powerMultiplier, and Citadel enhancements.
  if (raw.id === VOID_DESTROYER_SWORD_ID && catalogMatch) {
    const maxLvl = VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLvl, Math.floor(upgradeLevel)));
    const dmg =
      VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ??
      VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
        speedBonusPct: VOID_DESTROYER_SWORD_SPEED_BONUS_PCT,
        maxHpBonusPct: VOID_DESTROYER_SWORD_HP_BONUS_PCT,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      buyPrice: VOID_DESTROYER_SWORD_PRICE,
      quantity: 1,
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLvl,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === ODO_SWORD_ID && catalogMatch) {
    const maxLvl = ODO_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLvl, Math.floor(upgradeLevel)));
    const dmg = ODO_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? ODO_SWORD_DAMAGE_BY_LEVEL[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLvl,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === MUZAN_TWIN_BLADES_ID && catalogMatch) {
    const maxLvl = MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLvl, Math.floor(upgradeLevel)));
    const dmg =
      MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[clampedLevel] ??
      MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      requiredTokens: catalogMatch.requiredTokens ? { ...catalogMatch.requiredTokens } : undefined,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLvl,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === GOJO_SWORD_ID && catalogMatch) {
    const maxLvl = GOJO_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLvl, Math.floor(upgradeLevel)));
    const dmg =
      GOJO_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ??
      GOJO_SWORD_DAMAGE_BY_LEVEL[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLvl,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === GOJO_OUTFIT_ID && catalogMatch) {
    return normalizeSavedItem({
      ...GOJO_OUTFIT_ITEM,
      ...raw,
      stats: {
        ...GOJO_OUTFIT_ITEM.stats,
        ...raw.stats,
        bonusHp: Math.max(
          GOJO_OUTFIT_ITEM.stats.bonusHp ?? 20_000,
          typeof raw.stats?.bonusHp === 'number' && Number.isFinite(raw.stats.bonusHp)
            ? raw.stats.bonusHp
            : 0,
        ),
      },
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    });
  }
  if (raw.id === MUZAN_TOKEN_ID && catalogMatch) {
    return {
      ...catalogMatch,
      stats: { ...catalogMatch.stats },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
    };
  }
  const gatedSpec = raw.id ? getLevelGatedSwordSpec(raw.id) : undefined;
  if (gatedSpec && catalogMatch) {
    const maxLvl = gatedSpec.damageByLevel.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLvl, Math.floor(upgradeLevel)));
    const dmg = gatedSpec.damageByLevel[clampedLevel] ?? gatedSpec.damageByLevel[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      buyPrice: gatedSpec.buyPrice,
      requiredLevel: gatedSpec.requiredLevel,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLvl,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === BROOKS_SWORD_ID && catalogMatch) {
    const clampedLevel = Math.max(0, Math.min(2, upgradeLevel));
    const dmg = BROOKS_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? BROOKS_SWORD_DAMAGE_BY_LEVEL[0];
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        damage: dmg,
      },
      specialAbility: catalogMatch.specialAbility ? { ...catalogMatch.specialAbility } : null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: 2,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === PRO_HOODIE_ID && catalogMatch) {
    const clampedLevel = Math.max(0, Math.min(2, upgradeLevel));
    const baseDef = catalogMatch.stats.defense ?? 18;
    const minDef =
      baseDef +
      (clampedLevel >= 1 ? 5 : 0) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.defenseDelta : 0);
    const minBonusHp =
      (catalogMatch.stats.bonusHp ?? 600) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.bonusHpDelta : 0);
    const minSpeedPct =
      (catalogMatch.stats.speedBonusPct ?? 20) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.speedBonusPctDelta : 0);
    const minSwordPct =
      (catalogMatch.stats.swordDamagePct ?? 20) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.swordDamagePctDelta : 0);
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        ...raw.stats,
        defense: Math.max(minDef, raw.stats?.defense ?? minDef),
        bonusHp: Math.max(minBonusHp, raw.stats?.bonusHp ?? minBonusHp),
        speedBonusPct: Math.max(minSpeedPct, raw.stats?.speedBonusPct ?? minSpeedPct),
        swordDamagePct: Math.max(minSwordPct, raw.stats?.swordDamagePct ?? minSwordPct),
      },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: 2,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }
  if (raw.id === 'guardian-hunter-hoodie' && catalogMatch) {
    const bonusPerLvl = catalogMatch.rarity === 'Legendary' ? 5 : 4;
    const rawDef =
      typeof raw.stats?.defense === 'number' && Number.isFinite(raw.stats.defense)
        ? raw.stats.defense
        : 0;
    const minDef = (catalogMatch.stats.defense ?? 18) + Math.min(5, upgradeLevel) * bonusPerLvl;
    return {
      ...catalogMatch,
      stats: {
        ...catalogMatch.stats,
        ...raw.stats,
        defense: Math.max(minDef, rawDef),
        bonusHp: Math.max(catalogMatch.stats.bonusHp ?? 320, raw.stats?.bonusHp ?? 0),
        defensePct: Math.max(catalogMatch.stats.defensePct ?? 24, raw.stats?.defensePct ?? 0),
      },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(raw.quantity ?? 1)),
      upgradeLevel: Math.min(catalogMatch.maxUpgradeLevel ?? 5, upgradeLevel),
      maxUpgradeLevel: catalogMatch.maxUpgradeLevel ?? 5,
      ...(powerMult ? { powerMultiplier: powerMult } : {}),
      ...extraCitadelFields,
    };
  }

  const fallbackItem: GameItem = {
    id: raw.id ?? (isHoodie ? 'basic-hoodie' : 'basic-sword'),
    name: raw.name ?? catalogMatch?.name ?? (isHoodie ? 'Basic Hoodie' : 'Basic Sword'),
    nameAr:
      raw.nameAr ??
      catalogMatch?.nameAr ??
      (raw.id === 'basic-hoodie'
        ? 'السترة الأساسية'
        : raw.id === 'basic-sword'
          ? 'السيف الأساسي'
          : raw.name ?? 'غرض'),
    rarity: raw.rarity ?? catalogMatch?.rarity ?? 'Common',
    rarityAr:
      raw.rarityAr ??
      catalogMatch?.rarityAr ??
      (raw.rarity === 'Legendary'
        ? 'أسطوري'
        : raw.rarity === 'Epic'
          ? 'ملحمي'
          : raw.rarity === 'Rare'
            ? 'نادر'
            : 'شائع'),
    category: raw.category ?? catalogMatch?.category ?? (isHoodie ? 'hoodie' : 'sword'),
    description: raw.description ?? catalogMatch?.description ?? '',
    descriptionAr:
      raw.descriptionAr ??
      catalogMatch?.descriptionAr ??
      (raw.id === 'basic-hoodie'
        ? 'أبسط سترة قطنية سوداء في مدينة كيرو. تمنح حماية ودفئاً أساسياً دون قدرات خاصة.'
        : raw.id === 'basic-sword'
          ? 'سيف فولاذي بسيط بمقبض جلدي. يسبب ضرراً أساسياً منخفضاً ويمتلك طعنة فولاذية خفيفة.'
          : raw.description ?? ''),
    stats: raw.stats ? { ...catalogMatch?.stats, ...raw.stats } : catalogMatch?.stats ?? { weightKg: 1.0 },
    specialAbility:
      raw.id === 'basic-sword' || raw.id === 'guardian-sword'
        ? catalogMatch?.specialAbility ?? null
        : raw.specialAbility !== undefined
          ? raw.specialAbility
          : catalogMatch?.specialAbility ?? null,
    buyPrice: raw.buyPrice ?? catalogMatch?.buyPrice,
    sellPrice: raw.sellPrice ?? catalogMatch?.sellPrice ?? (isHoodie ? 18 : 25),
    requiredLevel: raw.requiredLevel ?? catalogMatch?.requiredLevel,
    quantity: Math.max(1, Math.floor(typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : 1)),
    upgradeLevel,
    maxUpgradeLevel: raw.maxUpgradeLevel ?? catalogMatch?.maxUpgradeLevel,
    ...(powerMult ? { powerMultiplier: powerMult } : {}),
    ...extraCitadelFields,
  };

  const normalized = normalizeSavedItem(fallbackItem);
  if (normalized.powerMultiplier === undefined) {
    delete normalized.powerMultiplier;
  }
  return normalized;
}

const UNIQUE_EQUIPMENT_CATEGORIES = new Set<GameItem['category']>([
  'sword',
  'hoodie',
  'crown',
  'shirt',
  'pants',
  'shoes',
]);

function isUniqueShadowBagId(itemId: string): boolean {
  return (
    itemId === 'varkon-shadow' ||
    itemId.startsWith('varkon-shadow-') ||
    itemId === 'darkness-king-shadow' ||
    itemId.startsWith('darkness-king-shadow-') ||
    itemId === 'astral-titan-shadow' ||
    itemId === 'gojo-shadow-m-rank' ||
    itemId === 'itachi-shadow-m-plus' ||
    itemId.startsWith('itachi-shadow-m-plus-') ||
    itemId === 'muzan-shadow-k-plus' ||
    itemId === 'ragna-shadow-m-plus' ||
    itemId === 'toji-shadow' ||
    itemId === 'sasuke-shadow-k-plus' ||
    itemId === 'k-plus-shadow' ||
    itemId === 'elemental-monster-shadow' ||
    itemId.startsWith('redeem-') ||
    itemId.startsWith('shadow-war-boss-') ||
    itemId.startsWith('shadow-enemy-') ||
    itemId.startsWith('shadow-giant-') ||
    itemId.startsWith('shadow-citadel-')
  );
}

/**
 * Deduplicates inventory entries by item ID so restoring backups or syncing saves
 * never creates duplicate swords, hoodies, or stackable resources while always
 * keeping the highest upgrade level, powerMultiplier, and stats.
 */
export function deduplicateInventoryItems(items: GameItem[]): GameItem[] {
  const byId = new Map<string, GameItem>();
  const ordered: GameItem[] = [];

  for (const item of items) {
    if (!item || typeof item.id !== 'string' || item.id.length === 0) continue;
    const isUnique =
      UNIQUE_EQUIPMENT_CATEGORIES.has(item.category) ||
      isUniqueShadowBagId(item.id) ||
      item.id.startsWith('citadel-artifact-');
    const existing = byId.get(item.id);
    if (!existing) {
      const cloned: GameItem = {
        ...item,
        stats: { ...item.stats },
        specialAbility: item.specialAbility ? { ...item.specialAbility } : null,
        quantity: isUnique
          ? 1
          : Math.max(1, Math.min(9999, Math.floor(item.quantity ?? 1))),
      };
      byId.set(item.id, cloned);
      ordered.push(cloned);
      continue;
    }

    const bestUpgrade = Math.max(existing.upgradeLevel ?? 0, item.upgradeLevel ?? 0);
    const bestMult = Math.max(existing.powerMultiplier ?? 1, item.powerMultiplier ?? 1);
    existing.upgradeLevel = bestUpgrade;
    if (bestMult > 1) {
      existing.powerMultiplier = bestMult;
    }
    const bestCitadelEnhance = Math.max(
      existing.citadelEnhanceCount ?? 0,
      item.citadelEnhanceCount ?? 0,
    );
    if (bestCitadelEnhance > 0) {
      existing.citadelEnhanceCount = bestCitadelEnhance;
    }
    const bestCitadelDmgPct = Math.max(
      existing.citadelDamageBonusPct ?? 0,
      item.citadelDamageBonusPct ?? 0,
    );
    if (bestCitadelDmgPct > 0) {
      existing.citadelDamageBonusPct = bestCitadelDmgPct;
    }
    if (item.maxUpgradeLevel !== undefined) {
      existing.maxUpgradeLevel = Math.max(existing.maxUpgradeLevel ?? 0, item.maxUpgradeLevel);
    }
    existing.stats = {
      ...existing.stats,
      ...item.stats,
      ...(typeof existing.stats.damage === 'number' || typeof item.stats.damage === 'number'
        ? { damage: Math.max(existing.stats.damage ?? 0, item.stats.damage ?? 0) }
        : {}),
      ...(typeof existing.stats.defense === 'number' || typeof item.stats.defense === 'number'
        ? { defense: Math.max(existing.stats.defense ?? 0, item.stats.defense ?? 0) }
        : {}),
      ...(typeof existing.stats.defensePct === 'number' || typeof item.stats.defensePct === 'number'
        ? { defensePct: Math.max(existing.stats.defensePct ?? 0, item.stats.defensePct ?? 0) }
        : {}),
      ...(typeof existing.stats.bonusHp === 'number' || typeof item.stats.bonusHp === 'number'
        ? { bonusHp: Math.max(existing.stats.bonusHp ?? 0, item.stats.bonusHp ?? 0) }
        : {}),
      ...(typeof existing.stats.speedBonusPct === 'number' || typeof item.stats.speedBonusPct === 'number'
        ? { speedBonusPct: Math.max(existing.stats.speedBonusPct ?? 0, item.stats.speedBonusPct ?? 0) }
        : {}),
      ...(typeof existing.stats.maxHpBonusPct === 'number' || typeof item.stats.maxHpBonusPct === 'number'
        ? { maxHpBonusPct: Math.max(existing.stats.maxHpBonusPct ?? 0, item.stats.maxHpBonusPct ?? 0) }
        : {}),
    };
    if (!isUnique) {
      const addQty = Math.max(1, Math.floor(item.quantity ?? 1));
      existing.quantity = Math.min(9999, Math.max(1, Math.floor(existing.quantity ?? 1)) + addQty);
    } else {
      existing.quantity = 1;
    }
  }

  return ordered;
}

/**
 * Deduplicates shadow companions by ID so restoring backups or syncing saves
 * never clones shadows while always retaining the stronger rank, level, and multiplier.
 */
export function deduplicateShadows(shadows: ShadowCompanion[]): ShadowCompanion[] {
  const byId = new Map<string, ShadowCompanion>();
  const ordered: ShadowCompanion[] = [];

  for (const sh of shadows) {
    if (!sh || typeof sh.id !== 'string' || sh.id.length === 0) continue;
    const existing = byId.get(sh.id);
    if (!existing) {
      const copy: ShadowCompanion = {
        ...sh,
        ...(Array.isArray(sh.abilities) ? { abilities: [...sh.abilities] } : {}),
      };
      byId.set(sh.id, copy);
      ordered.push(copy);
      continue;
    }

    const existingRankW = SHADOW_RANK_WEIGHT[existing.rank] ?? 1;
    const incomingRankW = SHADOW_RANK_WEIGHT[sh.rank] ?? 1;
    const keepIncomingRank = incomingRankW > existingRankW;
    if (keepIncomingRank) {
      existing.rank = sh.rank;
      existing.rankAr = sh.rankAr;
    }
    existing.level = Math.max(existing.level ?? 1, sh.level ?? 1);
    const bestMult = Math.max(existing.powerMultiplier ?? 1, sh.powerMultiplier ?? 1);
    if (bestMult > 1) {
      existing.powerMultiplier = bestMult;
    }
    const bestCitadelEnhance = Math.max(
      existing.citadelEnhanceCount ?? 0,
      sh.citadelEnhanceCount ?? 0,
    );
    if (bestCitadelEnhance > 0) {
      existing.citadelEnhanceCount = bestCitadelEnhance;
    }
    existing.attackPower = Math.max(existing.attackPower ?? 1, sh.attackPower ?? 1);
    existing.maxHp = Math.max(existing.maxHp ?? 1, sh.maxHp ?? 1);
    existing.hp = Math.min(
      existing.maxHp,
      Math.max(existing.hp ?? existing.maxHp, sh.hp ?? sh.maxHp),
    );
    existing.isBossShadow = Boolean(existing.isBossShadow || sh.isBossShadow);
    if (existing.specialEntrancePlayed || sh.specialEntrancePlayed) {
      existing.specialEntrancePlayed = true;
    }
    if (sh.evolvedToKAt && (!existing.evolvedToKAt || sh.evolvedToKAt < existing.evolvedToKAt)) {
      existing.evolvedToKAt = sh.evolvedToKAt;
    }
    const mergedAbilities = new Set<string>([
      ...(existing.abilities ?? []),
      ...(sh.abilities ?? []),
    ]);
    if (mergedAbilities.size > 0) {
      existing.abilities = Array.from(mergedAbilities);
    }
  }

  return ordered;
}

function mergeStarterShadows(
  rawShadows: unknown,
  rawSummoned: unknown,
  rawEquipped: unknown,
  rawRetired?: unknown,
): {
  shadows: ShadowCompanion[];
  summonedShadowIds: string[];
  equippedShadowId: string | null;
} {
  const starters = createCanonicalStarterShadows();
  const retiredIds = new Set(
    Array.isArray(rawRetired) ? (rawRetired as unknown[]).filter((x): x is string => typeof x === 'string') : [],
  );
  const rawList: ShadowCompanion[] = Array.isArray(rawShadows)
    ? rawShadows
        .filter((s): s is ShadowCompanion => {
          if (!s || typeof s !== 'object') return false;
          const sc = s as ShadowCompanion;
          if (typeof sc.id !== 'string' || sc.id.length === 0) return false;
          if (
            sc.id === STARTER_S_SHADOW_ID ||
            sc.sourceEnemyId === STARTER_S_SHADOW_ID ||
            sc.id === DARKNESS_KING_SHADOW_ID ||
            sc.id.startsWith(`${DARKNESS_KING_SHADOW_ID}-`) ||
            sc.sourceEnemyId === DARKNESS_KING_SOURCE_ID ||
            sc.id === 'dev-test-darkness-sss'
          ) {
            return false;
          }
          return true;
        })
        .map((s) => {
          const rawRank = (s as Partial<ShadowCompanion>).rank;
          const validRank: ShadowRank =
            typeof rawRank === 'string' && VALID_RANKS.has(rawRank as ShadowRank)
              ? (rawRank as ShadowRank)
              : 'E';
          const copy: ShadowCompanion = {
            ...s,
            rank: validRank,
            level:
              typeof s.level === 'number' && Number.isFinite(s.level)
                ? Math.max(1, Math.floor(s.level))
                : 1,
            attackPower:
              typeof s.attackPower === 'number' && Number.isFinite(s.attackPower)
                ? Math.max(1, s.attackPower)
                : 10,
            maxHp:
              typeof s.maxHp === 'number' && Number.isFinite(s.maxHp)
                ? Math.max(1, s.maxHp)
                : 100,
            extractedAt:
              typeof s.extractedAt === 'number' && Number.isFinite(s.extractedAt)
                ? s.extractedAt
                : Date.now(),
            accentHex:
              typeof s.accentHex === 'number' && Number.isFinite(s.accentHex)
                ? Math.floor(s.accentHex)
                : 0x60a5fa,
            ...(typeof s.specialEntrancePlayed === 'boolean'
              ? { specialEntrancePlayed: s.specialEntrancePlayed }
              : {}),
            ...(typeof s.powerMultiplier === 'number' && Number.isFinite(s.powerMultiplier) && s.powerMultiplier > 1
              ? { powerMultiplier: Math.max(1, Math.round(s.powerMultiplier)) }
              : {}),
            ...(typeof s.citadelEnhanceCount === 'number' && Number.isFinite(s.citadelEnhanceCount) && s.citadelEnhanceCount > 0
              ? { citadelEnhanceCount: Math.max(0, Math.floor(s.citadelEnhanceCount)) }
              : {}),
            ...(Array.isArray(s.abilities)
              ? { abilities: s.abilities.filter((a): a is string => typeof a === 'string') }
              : {}),
          };
          if (copy.hp !== undefined) {
            copy.hp =
              typeof copy.hp === 'number' && Number.isFinite(copy.hp)
                ? Math.max(1, Math.min(copy.maxHp, copy.hp))
                : copy.maxHp;
          }
          if (
            copy.isBossShadow ||
            copy.id === VARKON_SHADOW_ID ||
            copy.id.startsWith(`${VARKON_SHADOW_ID}-`) ||
            copy.sourceEnemyId === VARKON_BOSS_SOURCE_ID
          ) {
            copy.isBossShadow = true;
          }
          return copy;
        })
    : [];
  const list = deduplicateShadows(rawList);
  const rawSummonedList: string[] = Array.isArray(rawSummoned)
    ? (rawSummoned as unknown[]).filter((x): x is string => typeof x === 'string')
    : [];
  // Enforce at most 1 active summoned copy per boss sourceEnemyId while keeping all copies in `list`
  const seenBossSources = new Set<string>();
  const summoned: string[] = [];
  for (const id of rawSummonedList) {
    if (summoned.includes(id)) continue;
    const match = list.find((s) => s.id === id);
    if (match?.isBossShadow) {
      if (seenBossSources.has(match.sourceEnemyId)) continue;
      seenBossSources.add(match.sourceEnemyId);
    }
    summoned.push(id);
  }

  for (const starter of starters) {
    if (retiredIds.has(starter.id)) continue;
    const existing = list.find((s) => s.id === starter.id);
    if (!existing) {
      list.unshift(starter);
      if (!summoned.includes(starter.id) && summoned.length < 4) {
        summoned.push(starter.id);
      }
    } else {
      existing.kind = starter.kind;
      existing.permanentStarter = true;
      existing.abilities = [...(starter.abilities ?? [])];
      if (existing.hp === undefined) existing.hp = existing.maxHp;
    }
  }

  const equippedId =
    typeof rawEquipped === 'string' && list.some((s) => s.id === rawEquipped)
      ? rawEquipped
      : list[0]?.id ?? null;

  return {
    shadows: list,
    summonedShadowIds: summoned,
    equippedShadowId: equippedId,
  };
}

function normalizeBossExtractionAttempts(
  rawMap: unknown,
  legacyVarkonUsed?: boolean,
): Record<string, number> {
  const out: Record<string, number> = {};
  if (rawMap && typeof rawMap === 'object') {
    for (const [k, v] of Object.entries(rawMap as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = Math.floor(v);
      }
    }
  }
  if (legacyVarkonUsed && out[VARKON_BOSS_SOURCE_ID] === undefined) {
    out[VARKON_BOSS_SOURCE_ID] = 1;
  }
  return out;
}

const VALID_WAR_BOSS_IDS = new Set<WarBossId>([
  'war-boss-destruction',
  'war-boss-hunter',
  'war-boss-darkness',
]);
const VALID_GUARD_ORDERS = new Set<GuardOrder>([
  'attack',
  'defend',
  'protect_gate',
  'protect_player',
]);
const VALID_WAR_PHASES = new Set<KingdomWarPhase>([
  'countdown',
  'attack_active',
  'rebuilding',
  'occupied',
  'victory',
  'liberated',
]);
const VALID_RANKS = new Set<ShadowRank>([
  'E',
  'D',
  'C',
  'B',
  'A',
  'S',
  'SS',
  'SSS',
  'SSS+',
  'K',
  'K+',
  'M',
  'M+',
  'M++',
  'N',
  'N+',
  'G',
  'G+',
  'T',
  'T+',
  'T++',
  'Z',
  'Z+',
]);

function normalizeClaimedBossShardRewardIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' && entry.length > 0 && entry.length <= 120 && !seen.has(entry)) {
      seen.add(entry);
      out.push(entry);
    }
  }
  return out.length > 250 ? out.slice(out.length - 250) : out;
}
const VALID_MONSTER_TYPES = new Set<WarMonsterType>(['fast', 'massive', 'ranged', 'armored']);
const VALID_WALL_SIDES = new Set<KingdomDefenseWallSide>(['north', 'east', 'south', 'west']);
const VALID_TELEGRAPH_KINDS = new Set<PreservedWarBossState['telegraphKind']>([
  'none',
  'lava-smash',
  'crimson-dash',
  'dark-pillar',
]);

function normalizeVec3(raw: unknown, fallback: Vec3Tuple = { x: 0, y: 0, z: 0 }): Vec3Tuple {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const v = raw as Partial<Vec3Tuple>;
  return {
    x: typeof v.x === 'number' && Number.isFinite(v.x) ? v.x : fallback.x,
    y: typeof v.y === 'number' && Number.isFinite(v.y) ? v.y : fallback.y,
    z: typeof v.z === 'number' && Number.isFinite(v.z) ? v.z : fallback.z,
  };
}

function numOr(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function normalizeKingdomWarState(raw: unknown): KingdomWarSaveState {
  const nowMs = Date.now();
  const def = createDefaultKingdomWarState(nowMs);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<KingdomWarSaveState>;
  const filterBossList = (arr: unknown): WarBossId[] => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<WarBossId>();
    for (const entry of arr) {
      if (typeof entry === 'string' && VALID_WAR_BOSS_IDS.has(entry as WarBossId)) {
        seen.add(entry as WarBossId);
      }
    }
    return Array.from(seen);
  };

  const phase: KingdomWarPhase =
    typeof r.phase === 'string' && VALID_WAR_PHASES.has(r.phase as KingdomWarPhase)
      ? (r.phase as KingdomWarPhase)
      : def.phase;
  const rawAttackStartAtEpochMs =
    typeof r.attackStartAtEpochMs === 'number' && Number.isFinite(r.attackStartAtEpochMs)
      ? r.attackStartAtEpochMs
      : def.attackStartAtEpochMs;

  const legacyPausedRemainingMs =
    r.attackPaused === true &&
    phase === 'countdown' &&
    typeof r.pausedCountdownRemainingMs === 'number' &&
    Number.isFinite(r.pausedCountdownRemainingMs) &&
    r.pausedCountdownRemainingMs >= 0
      ? Math.floor(r.pausedCountdownRemainingMs)
      : null;

  const attackStartAtEpochMs =
    legacyPausedRemainingMs !== null ? nowMs + legacyPausedRemainingMs : rawAttackStartAtEpochMs;

  // Kingdom Attack runs strictly automatically without manual pause/stop controls.
  const attackPaused = false;
  const pausedCountdownRemainingMs: number | null = null;

  const preservedMonsters: PreservedWarMonsterState[] | undefined = Array.isArray(
    r.preservedMonsters,
  )
    ? r.preservedMonsters
        .filter((entry): entry is PreservedWarMonsterState => Boolean(entry && typeof entry === 'object'))
        .map((m, idx) => ({
          id: typeof m.id === 'string' ? m.id : `war-mob-saved-${idx + 1}`,
          type:
            typeof m.type === 'string' && VALID_MONSTER_TYPES.has(m.type) ? m.type : 'fast',
          ...(typeof m.districtId === 'string' ? { districtId: m.districtId } : {}),
          pos: normalizeVec3(m.pos),
          yaw: numOr(m.yaw, 0),
          hp: Math.max(0, numOr(m.hp, 250)),
          maxHp: Math.max(1, numOr(m.maxHp, 250)),
          damage: Math.max(1, numOr(m.damage, 26)),
          moveSpeed: Math.max(0.5, numOr(m.moveSpeed, 5)),
          armorReduction: Math.max(0, Math.min(0.95, numOr(m.armorReduction, 0))),
          attackRange: Math.max(0.5, numOr(m.attackRange, 2.2)),
          attackCooldown: Math.max(0, numOr(m.attackCooldown, 0)),
          swingTimer: Math.max(0, numOr(m.swingTimer, 0)),
          hitFlashTimer: Math.max(0, numOr(m.hitFlashTimer, 0)),
          targetStructureIdx: Math.max(0, Math.floor(numOr(m.targetStructureIdx, 0))),
          phaseOffset: numOr(m.phaseOffset, 0),
          alive: Boolean(m.alive),
          ...(typeof m.squadId === 'number' && Number.isFinite(m.squadId)
            ? { squadId: Math.max(0, Math.floor(m.squadId)) }
            : {}),
          ...(typeof m.squadSlot === 'number' && Number.isFinite(m.squadSlot)
            ? { squadSlot: Math.max(0, Math.floor(m.squadSlot)) }
            : {}),
          ...(m.squadRole === 'player' ||
          m.squadRole === 'shadows' ||
          m.squadRole === 'guards' ||
          m.squadRole === 'structures'
            ? { squadRole: m.squadRole }
            : {}),
        }))
    : undefined;

  const preservedBosses: PreservedWarBossState[] | undefined = Array.isArray(r.preservedBosses)
    ? r.preservedBosses
        .filter(
          (entry): entry is PreservedWarBossState =>
            Boolean(entry && typeof entry === 'object' && VALID_WAR_BOSS_IDS.has(entry.id)),
        )
        .map((b) => ({
          id: b.id,
          pos: normalizeVec3(b.pos),
          yaw: numOr(b.yaw, 0),
          hp: Math.max(0, numOr(b.hp, 6000)),
          maxHp: Math.max(1, numOr(b.maxHp, 6000)),
          attackCooldown: Math.max(0, numOr(b.attackCooldown, 0)),
          skillCooldown: Math.max(0, numOr(b.skillCooldown, 4)),
          swingTimer: Math.max(0, numOr(b.swingTimer, 0)),
          telegraphTimer: Math.max(0, numOr(b.telegraphTimer, 0)),
          telegraphKind:
            typeof b.telegraphKind === 'string' && VALID_TELEGRAPH_KINDS.has(b.telegraphKind)
              ? b.telegraphKind
              : 'none',
          telegraphPos: normalizeVec3(b.telegraphPos),
          hitFlashTimer: Math.max(0, numOr(b.hitFlashTimer, 0)),
          targetStructureIdx: Math.max(0, Math.floor(numOr(b.targetStructureIdx, 0))),
          phaseOffset: numOr(b.phaseOffset, 0),
          alive: Boolean(b.alive),
          ...(typeof b.districtId === 'string' ? { districtId: b.districtId } : {}),
        }))
    : undefined;

  const preservedProjectiles: PreservedWarProjectileState[] | undefined = Array.isArray(
    r.preservedProjectiles,
  )
    ? r.preservedProjectiles
        .filter((entry): entry is PreservedWarProjectileState => Boolean(entry && typeof entry === 'object'))
        .map((p) => ({
          pos: normalizeVec3(p.pos),
          vel: normalizeVec3(p.vel),
          damage: Math.max(1, numOr(p.damage, 20)),
          fromEnemy: p.fromEnemy !== false,
          life: Math.max(0, numOr(p.life, 1)),
          isBoss: Boolean(p.isBoss),
        }))
    : undefined;

  const preservedRemnants: PreservedWarRemnantState[] | undefined = Array.isArray(
    r.preservedRemnants,
  )
    ? r.preservedRemnants
        .filter(
          (entry): entry is PreservedWarRemnantState =>
            Boolean(entry && typeof entry === 'object' && VALID_WAR_BOSS_IDS.has(entry.bossId)),
        )
        .map((rem) => ({
          bossId: rem.bossId,
          pos: normalizeVec3(rem.pos),
          chancePct: Math.max(1, Math.min(100, numOr(rem.chancePct, 50))),
        }))
    : undefined;

  const preservedGuards: PreservedWarGuardState[] | undefined = Array.isArray(r.preservedGuards)
    ? r.preservedGuards
        .filter((entry): entry is PreservedWarGuardState => Boolean(entry && typeof entry === 'object'))
        .map((g, idx) => ({
          id: typeof g.id === 'string' ? g.id : `royal-guard-${idx + 1}`,
          index: Math.max(0, Math.floor(numOr(g.index, idx))),
          pos: normalizeVec3(g.pos),
          yaw: numOr(g.yaw, Math.PI),
          hp: Math.max(0, numOr(g.hp, 460)),
          maxHp: Math.max(1, numOr(g.maxHp, 460)),
          damage: Math.max(1, numOr(g.damage, 46)),
          attackCooldown: Math.max(0, numOr(g.attackCooldown, 0)),
          swingTimer: Math.max(0, numOr(g.swingTimer, 0)),
          respawnTimer: Math.max(0, numOr(g.respawnTimer, 0)),
          phaseOffset: numOr(g.phaseOffset, 0),
        }))
    : undefined;

  const preservedCommander: PreservedWarCommanderState | null | undefined =
    r.preservedCommander === null
      ? null
      : r.preservedCommander && typeof r.preservedCommander === 'object'
        ? {
            pos: normalizeVec3(r.preservedCommander.pos, { x: 0, y: 0, z: 2 }),
            yaw: numOr(r.preservedCommander.yaw, Math.PI),
            hp: Math.max(0, numOr(r.preservedCommander.hp, 2400)),
            maxHp: Math.max(1, numOr(r.preservedCommander.maxHp, 2400)),
            attackCooldown: Math.max(0, numOr(r.preservedCommander.attackCooldown, 0)),
            skillCooldown: Math.max(0, numOr(r.preservedCommander.skillCooldown, 4.5)),
            warCryCooldown: Math.max(0, numOr(r.preservedCommander.warCryCooldown, 9)),
            warCryBuffTimer: Math.max(0, numOr(r.preservedCommander.warCryBuffTimer, 0)),
            swingTimer: Math.max(0, numOr(r.preservedCommander.swingTimer, 0)),
            respawnTimer: Math.max(0, numOr(r.preservedCommander.respawnTimer, 0)),
            phaseOffset: numOr(r.preservedCommander.phaseOffset, 0.4),
          }
        : undefined;

  const preservedEnemyCommander: PreservedWarEnemyCommanderState | null | undefined =
    r.preservedEnemyCommander === null
      ? null
      : r.preservedEnemyCommander && typeof r.preservedEnemyCommander === 'object'
        ? {
            pos: normalizeVec3(r.preservedEnemyCommander.pos, { x: 0, y: 0, z: -99 }),
            yaw: numOr(r.preservedEnemyCommander.yaw, 0),
            hp: Math.max(0, numOr(r.preservedEnemyCommander.hp, 9000)),
            maxHp: Math.max(1, numOr(r.preservedEnemyCommander.maxHp, 9000)),
            attackCooldown: Math.max(0, numOr(r.preservedEnemyCommander.attackCooldown, 1.0)),
            skillCooldown: Math.max(0, numOr(r.preservedEnemyCommander.skillCooldown, 5.0)),
            swingTimer: Math.max(0, numOr(r.preservedEnemyCommander.swingTimer, 0)),
            telegraphTimer: Math.max(0, numOr(r.preservedEnemyCommander.telegraphTimer, 0)),
            telegraphPos: normalizeVec3(r.preservedEnemyCommander.telegraphPos),
            hitFlashTimer: Math.max(0, numOr(r.preservedEnemyCommander.hitFlashTimer, 0)),
            phaseOffset: numOr(r.preservedEnemyCommander.phaseOffset, 0.7),
            alive: Boolean(r.preservedEnemyCommander.alive),
          }
        : undefined;

  return {
    wave: r.wave === 2 ? 2 : 1,
    phase,
    attackStartAtEpochMs,
    warningBroadcastedWave:
      typeof r.warningBroadcastedWave === 'number' && Number.isFinite(r.warningBroadcastedWave)
        ? Math.max(0, Math.floor(r.warningBroadcastedWave))
        : 0,
    defeatedBossIds: filterBossList(r.defeatedBossIds),
    bossExtractionAttemptedIds: filterBossList(r.bossExtractionAttemptedIds),
    bossRewardClaimedIds: filterBossList(r.bossRewardClaimedIds),
    guardOrder:
      typeof r.guardOrder === 'string' && VALID_GUARD_ORDERS.has(r.guardOrder as GuardOrder)
        ? (r.guardOrder as GuardOrder)
        : 'defend',
    commanderSummoned: Boolean(r.commanderSummoned),
    commanderLevel:
      typeof r.commanderLevel === 'number' && Number.isFinite(r.commanderLevel)
        ? Math.max(1, Math.min(10, Math.floor(r.commanderLevel)))
        : 1,
    commanderRank:
      typeof r.commanderRank === 'string' && VALID_RANKS.has(r.commanderRank as ShadowRank)
        ? (r.commanderRank as ShadowRank)
        : 'S',
    kingdomIntegrity:
      typeof r.kingdomIntegrity === 'number' && Number.isFinite(r.kingdomIntegrity)
        ? Math.max(0, Math.min(100, numOr(r.kingdomIntegrity, 100)))
        : 100,
    rebuildProgress:
      typeof r.rebuildProgress === 'number' && Number.isFinite(r.rebuildProgress)
        ? Math.max(0, Math.min(100, Math.round(r.rebuildProgress)))
        : 0,
    occupiedDistrictsCleared: Array.isArray(r.occupiedDistrictsCleared)
      ? Array.from(
          new Set(
            r.occupiedDistrictsCleared.filter((x): x is string => typeof x === 'string'),
          ),
        )
      : [],
    warOutcomeProcessedWave:
      typeof r.warOutcomeProcessedWave === 'number' && Number.isFinite(r.warOutcomeProcessedWave)
        ? Math.max(0, Math.floor(r.warOutcomeProcessedWave))
        : 0,
    attackPaused,
    pauseStateManaged: true,
    pausedCountdownRemainingMs,
    pausedMonstersRemaining: null,
    elapsedSeconds: typeof r.elapsedSeconds === 'number' && Number.isFinite(r.elapsedSeconds) ? Math.max(0, r.elapsedSeconds) : 0,
    ambienceTimer: typeof r.ambienceTimer === 'number' && Number.isFinite(r.ambienceTimer) ? Math.max(0, r.ambienceTimer) : 8,
    spawnSequenceSeed:
      typeof r.spawnSequenceSeed === 'number' && Number.isFinite(r.spawnSequenceSeed)
        ? Math.max(1, Math.floor(r.spawnSequenceSeed))
        : 1,
    ...(preservedMonsters !== undefined ? { preservedMonsters } : {}),
    ...(preservedBosses !== undefined ? { preservedBosses } : {}),
    ...(preservedProjectiles !== undefined ? { preservedProjectiles } : {}),
    ...(preservedRemnants !== undefined ? { preservedRemnants } : {}),
    ...(preservedGuards !== undefined ? { preservedGuards } : {}),
    ...(preservedCommander !== undefined ? { preservedCommander } : {}),
    level5AttackTriggered: Boolean(r.level5AttackTriggered),
    level5VictoryRewardClaimed: Boolean(r.level5VictoryRewardClaimed),
    enemyCommanderDefeated: Boolean(r.enemyCommanderDefeated),
    ...(preservedEnemyCommander !== undefined ? { preservedEnemyCommander } : {}),
  };
}

function normalizeKingdomDefenseState(raw: unknown): KingdomDefenseSaveState {
  const def = createDefaultKingdomDefenseState();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<KingdomDefenseSaveState>;
  const raiders: PreservedFrontierRaiderState[] = Array.isArray(r.raiders)
    ? r.raiders
        .filter((entry): entry is PreservedFrontierRaiderState => Boolean(entry && typeof entry === 'object'))
        .map((raider, idx) => ({
          id: typeof raider.id === 'string' ? raider.id : `frontier-saved-${idx + 1}`,
          type:
            typeof raider.type === 'string' && VALID_MONSTER_TYPES.has(raider.type)
              ? raider.type
              : 'fast',
          nameAr: typeof raider.nameAr === 'string' ? raider.nameAr : 'مغير الطليعة',
          side:
            typeof raider.side === 'string' && VALID_WALL_SIDES.has(raider.side)
              ? raider.side
              : 'north',
          pos: normalizeVec3(raider.pos),
          yaw: numOr(raider.yaw, 0),
          hp: Math.max(0, numOr(raider.hp, 210)),
          maxHp: Math.max(1, numOr(raider.maxHp, 210)),
          speed: Math.max(0.5, numOr(raider.speed, 3.5)),
          attackCooldown: Math.max(0, numOr(raider.attackCooldown, 1)),
          swingTimer: Math.max(0, numOr(raider.swingTimer, 0)),
          hitFlashTimer: Math.max(0, numOr(raider.hitFlashTimer, 0)),
          phaseOffset: numOr(raider.phaseOffset, 0),
          alive: Boolean(raider.alive),
        }))
    : [];

  const frontierProjectiles: PreservedFrontierProjectileState[] = Array.isArray(
    r.frontierProjectiles,
  )
    ? r.frontierProjectiles
        .filter((entry): entry is PreservedFrontierProjectileState => Boolean(entry && typeof entry === 'object'))
        .map((p) => ({
          pos: normalizeVec3(p.pos),
          vel: normalizeVec3(p.vel),
          life: Math.max(0, numOr(p.life, 1)),
        }))
    : [];

  return {
    raiderSeq: Math.max(1, Math.floor(numOr(r.raiderSeq, 1))),
    frontierCycleIdx: Math.max(0, Math.floor(numOr(r.frontierCycleIdx, 0))),
    frontierSpawnTimer: Math.max(0, numOr(r.frontierSpawnTimer, 6.5)),
    totalKills: Math.max(0, Math.floor(numOr(r.totalKills, 0))),
    interceptedProjectiles: Math.max(0, Math.floor(numOr(r.interceptedProjectiles, 0))),
    raiders,
    frontierProjectiles,
  };
}

const VALID_CC_ROLES = new Set<CityConquestArmyRole>(['knight', 'archer', 'elite', 'soldier']);
const VALID_CC_FORMATIONS = new Set<CityConquestFormation>(['line', 'wedge', 'ring', 'patrol']);
const VALID_CC_ORDERS = new Set<CityConquestArmyOrder>([
  'guard_palace',
  'hold_walls',
  'patrol_streets',
  'follow_player',
  'charge_target',
]);
const VALID_CC_STATIONS = new Set<CityConquestStationId>([
  'palace',
  'north_wall',
  'south_wall',
  'east_wall',
  'west_wall',
  'towers',
  'main_gate',
  'plaza',
  'follow_player',
  'attack_mission',
]);
const VALID_CC_TAX = new Set<CityConquestTaxRate>(['low', 'normal', 'high', 'extreme_200']);
const VALID_CC_WALL_TIERS = new Set<CityConquestWallTier>([
  'none',
  'stone',
  'reinforced',
  'royal_armored',
  'legendary',
]);
const VALID_CC_HOUSE_SUBTYPES = new Set<CityConquestHouseSubtype>([
  'small_house',
  'family_house',
  'large_house',
  'luxury_house',
]);
const VALID_CC_SHOP_SUBTYPES = new Set<CityConquestShopSubtype>([
  'grocery',
  'bakery',
  'restaurant',
  'clothing_store',
  'weapon_shop',
  'equipment_shop',
  'pharmacy',
  'blacksmith',
  'building_materials',
  'grand_market',
]);

const VALID_CC_UNIT_RANKS = new Set<CityConquestUnitRank>(['S', 'SS', 'SSS']);
const VALID_CC_UNIT_KINDS = new Set<CityConquestUnitKind>([
  'soldier',
  'knight',
  'archer',
  'elite',
  'champion',
  'beast',
  'golem',
  'colossus',
]);

export function normalizeCityConquestState(raw: unknown): CityConquestSaveState {
  const def = createDefaultCityConquestState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
  const r = raw as Partial<CityConquestSaveState>;
  const conquered = Boolean(r.conquered);
  const kingMaxHp = CITY_CONQUEST_KING_MAX_HP;
  const wasLegacyFullHp =
    !conquered &&
    r.kingHp === 50_000_000 &&
    (!r.kingMaxHp || r.kingMaxHp === 50_000_000);
  const rawKingHp = wasLegacyFullHp
    ? kingMaxHp
    : typeof r.kingHp === 'number' && Number.isFinite(r.kingHp)
      ? Math.max(0, Math.min(kingMaxHp, Math.round(r.kingHp)))
      : conquered
        ? 0
        : kingMaxHp;
  const kingHp = conquered ? 0 : rawKingHp;
  const palaceLevel: 1 | 2 | 3 = r.palaceLevel === 3 ? 3 : r.palaceLevel === 2 ? 2 : 1;

  const isLegacyUnrankedRoster =
    !conquered &&
    Array.isArray(r.armyUnits) &&
    r.armyUnits.length > 0 &&
    r.armyUnits.length <= 20 &&
    r.armyUnits.every((u) => !u || !(u as CityConquestArmyUnitState).rank);

  const armyUnits: CityConquestArmyUnitState[] =
    Array.isArray(r.armyUnits) && r.armyUnits.length > 0 && !isLegacyUnrankedRoster
      ? r.armyUnits
          .filter((u): u is CityConquestArmyUnitState => Boolean(u && typeof u === 'object'))
          .slice(0, 64)
          .map((u, idx) => {
            const role: CityConquestArmyRole = VALID_CC_ROLES.has(u.role) ? u.role : 'soldier';
            const rank: CityConquestUnitRank = VALID_CC_UNIT_RANKS.has(u.rank as CityConquestUnitRank)
              ? (u.rank as CityConquestUnitRank)
              : role === 'elite'
                ? 'SS'
                : 'S';
            const unitKind: CityConquestUnitKind = VALID_CC_UNIT_KINDS.has(u.unitKind as CityConquestUnitKind)
              ? (u.unitKind as CityConquestUnitKind)
              : role;
            const station: CityConquestStationId = VALID_CC_STATIONS.has(u.station)
              ? u.station
              : 'palace';
            const minBaseHp = rank === 'SSS' ? 20_000 : rank === 'SS' ? 9_000 : 4_000;
            const maxHp = Math.max(minBaseHp, Math.round(numOr(u.maxHp, minBaseHp)));
            const hp = Math.max(0, Math.min(maxHp, Math.round(numOr(u.hp, maxHp))));
            return {
              id: typeof u.id === 'string' && u.id.length > 0 ? u.id.slice(0, 64) : `cc-army-${idx + 1}`,
              nameAr: typeof u.nameAr === 'string' && u.nameAr.length > 0 ? u.nameAr.slice(0, 64) : 'مقاتل ملكي',
              role,
              rank,
              unitKind,
              station,
              x: Math.max(-78, Math.min(78, numOr(u.x, 0))),
              z: Math.max(-78, Math.min(78, numOr(u.z, 0))),
              hp,
              maxHp,
            };
          })
      : def.armyUnits;

  const seenShadows = new Set<string>();
  const shadowAssignments: CityConquestShadowAssignment[] = Array.isArray(r.shadowAssignments)
    ? r.shadowAssignments
        .filter((sa): sa is CityConquestShadowAssignment => Boolean(sa && typeof sa === 'object'))
        .filter((sa) => {
          if (typeof sa.shadowId !== 'string' || sa.shadowId.length === 0 || seenShadows.has(sa.shadowId)) {
            return false;
          }
          seenShadows.add(sa.shadowId);
          return true;
        })
        .slice(0, 40)
        .map((sa) => ({
          shadowId: sa.shadowId.slice(0, 128),
          station: VALID_CC_STATIONS.has(sa.station) ? sa.station : 'palace',
          targetX: Math.max(-78, Math.min(78, numOr(sa.targetX, 0))),
          targetZ: Math.max(-78, Math.min(78, numOr(sa.targetZ, 0))),
        }))
    : [];

  const customTarget =
    r.customTarget &&
    typeof r.customTarget === 'object' &&
    typeof r.customTarget.x === 'number' &&
    typeof r.customTarget.z === 'number' &&
    Number.isFinite(r.customTarget.x) &&
    Number.isFinite(r.customTarget.z)
      ? {
          x: Math.max(-76, Math.min(76, Number(r.customTarget.x.toFixed(2)))),
          z: Math.max(-76, Math.min(76, Number(r.customTarget.z.toFixed(2)))),
        }
      : null;

  const wallTier: CityConquestWallTier = VALID_CC_WALL_TIERS.has(r.wallTier as CityConquestWallTier)
    ? (r.wallTier as CityConquestWallTier)
    : 'none';
  const ownedWallSet = new Set<CityConquestWallTier>();
  if (Array.isArray(r.ownedWallTiers)) {
    for (const wt of r.ownedWallTiers) {
      if (VALID_CC_WALL_TIERS.has(wt) && wt !== 'none') ownedWallSet.add(wt);
    }
  }
  if (wallTier !== 'none') ownedWallSet.add(wallTier);

  const seenBuildings = new Set<string>();
  const purchasedBuildings: CityConquestPurchasedBuilding[] = Array.isArray(r.purchasedBuildings)
    ? r.purchasedBuildings
        .filter((b): b is CityConquestPurchasedBuilding => Boolean(b && typeof b === 'object'))
        .filter((b) => {
          if (typeof b.id !== 'string' || b.id.length === 0 || seenBuildings.has(b.id)) return false;
          if (b.kind === 'house' && !VALID_CC_HOUSE_SUBTYPES.has(b.subtype as CityConquestHouseSubtype)) {
            return false;
          }
          if (b.kind === 'shop' && !VALID_CC_SHOP_SUBTYPES.has(b.subtype as CityConquestShopSubtype)) {
            return false;
          }
          if (b.kind !== 'house' && b.kind !== 'shop') return false;
          seenBuildings.add(b.id);
          return true;
        })
        .slice(0, 48)
        .map((b) => ({
          id: b.id.slice(0, 64),
          kind: b.kind,
          subtype: b.subtype,
          nameAr: typeof b.nameAr === 'string' && b.nameAr.length > 0 ? b.nameAr.slice(0, 64) : 'مبنى',
          x: Math.max(-68, Math.min(68, Number(numOr(b.x, 0).toFixed(2)))),
          z: Math.max(-68, Math.min(68, Number(numOr(b.z, 0).toFixed(2)))),
          rotationY: Number(numOr(b.rotationY, 0).toFixed(4)),
          width: Math.max(3, Math.min(18, Number(numOr(b.width, 6).toFixed(2)))),
          depth: Math.max(3, Math.min(18, Number(numOr(b.depth, 6).toFixed(2)))),
          builtAt: Math.max(0, Math.floor(numOr(b.builtAt, Date.now()))),
        }))
    : [];

  return {
    conquered,
    kingHp,
    kingMaxHp,
    palaceLevel,
    treasuryGold: Math.max(0, Math.round(numOr(r.treasuryGold, def.treasuryGold))),
    wood: Math.max(0, Math.round(numOr(r.wood, def.wood))),
    stone: Math.max(0, Math.round(numOr(r.stone, def.stone))),
    taxRate: VALID_CC_TAX.has(r.taxRate as CityConquestTaxRate)
      ? (r.taxRate as CityConquestTaxRate)
      : 'normal',
    economyLastTickAt:
      typeof r.economyLastTickAt === 'number' && Number.isFinite(r.economyLastTickAt) && r.economyLastTickAt > 0
        ? Math.floor(r.economyLastTickAt)
        : Date.now(),
    armyFormation: VALID_CC_FORMATIONS.has(r.armyFormation as CityConquestFormation)
      ? (r.armyFormation as CityConquestFormation)
      : 'line',
    armyOrder: VALID_CC_ORDERS.has(r.armyOrder as CityConquestArmyOrder)
      ? (r.armyOrder as CityConquestArmyOrder)
      : 'guard_palace',
    customTarget,
    armyUnits,
    shadowAssignments,
    wallTier,
    ownedWallTiers: Array.from(ownedWallSet),
    purchasedBuildings,
    cityEditorUnlocked: Boolean(r.cityEditorUnlocked),
    citizenPopulation: Math.max(0, Math.min(2000, Math.round(numOr(r.citizenPopulation, def.citizenPopulation)))),
    citizenDeaths: Math.max(0, Math.min(1_000_000, Math.round(numOr(r.citizenDeaths, 0)))),
  };
}

const SHADOW_RANK_WEIGHT: Record<ShadowRank, number> = {
  E: 1,
  D: 2,
  C: 4,
  B: 8,
  A: 16,
  S: 32,
  SS: 64,
  SSS: 128,
  'SSS+': 190,
  K: 260,
  'K+': 360,
  M: 440,
  'M+': 520,
  'M++': 900,
  N: 1200,
  'N+': 1600,
  G: 2100,
  'G+': 2700,
  T: 3400,
  'T+': 4200,
  'T++': 5200,
  Z: 6400,
  'Z+': 8000,
};

function dedupeStrings(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of arr) {
    if (typeof entry === 'string' && entry.length > 0 && entry.length <= 128 && !seen.has(entry)) {
      seen.add(entry);
      out.push(entry);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

function hasAnyRecognizableSaveField(parsed: Record<string, unknown>): boolean {
  return (
    (parsed.playerPosition !== undefined && typeof parsed.playerPosition === 'object') ||
    typeof parsed.level === 'number' ||
    typeof parsed.xp === 'number' ||
    typeof parsed.coins === 'number' ||
    typeof parsed.shadowShards === 'number' ||
    typeof parsed.playTimeSeconds === 'number' ||
    Array.isArray(parsed.inventory) ||
    Array.isArray(parsed.shadows) ||
    Array.isArray(parsed.completedMissionIds) ||
    Array.isArray(parsed.unlockedAchievements) ||
    Array.isArray(parsed.discoveredLandmarks) ||
    (parsed.equipped !== undefined && typeof parsed.equipped === 'object') ||
    parsed.starterChestClaimed === true ||
    parsed.firstGuardianDefeated === true ||
    parsed.secondBossDefeated === true ||
    parsed.astralTitanDefeated === true ||
    parsed.astralTitanPortalUnlocked === true ||
    Array.isArray(parsed.ownedHouses) ||
    (parsed.cityConquest !== undefined && typeof parsed.cityConquest === 'object') ||
    (parsed.rawCityLife !== undefined && typeof parsed.rawCityLife === 'object') ||
    (parsed.militaryBase !== undefined && typeof parsed.militaryBase === 'object') ||
    (parsed.tojiInvasion !== undefined && typeof parsed.tojiInvasion === 'object') ||
    (parsed.dailyMissions !== undefined && typeof parsed.dailyMissions === 'object') ||
    (typeof parsed.sasukeClearCount === 'number' && parsed.sasukeClearCount > 0) ||
    (typeof parsed.ragnaClearCount === 'number' && parsed.ragnaClearCount > 0) ||
    (typeof parsed.elementalClearCount === 'number' && parsed.elementalClearCount > 0) ||
    (typeof parsed.muzanGuardClearCount === 'number' && parsed.muzanGuardClearCount > 0) ||
    (typeof parsed.coinsBoost2xRemainingSec === 'number' && parsed.coinsBoost2xRemainingSec > 0) ||
    (typeof parsed.xpBoost2xRemainingSec === 'number' && parsed.xpBoost2xRemainingSec > 0) ||
    (typeof parsed.astralTitanClearCount === 'number' && parsed.astralTitanClearCount > 0) ||
    (typeof parsed.gojoClearCount === 'number' && parsed.gojoClearCount > 0) ||
    (typeof parsed.itachiClearCount === 'number' && parsed.itachiClearCount > 0) ||
    parsed.infinityAbilityUnlocked === true ||
    (parsed.redeemState !== undefined && typeof parsed.redeemState === 'object') ||
    (parsed.playerRank !== undefined && typeof parsed.playerRank === 'object') ||
    (parsed.citadel !== undefined && typeof parsed.citadel === 'object')
  );
}

/**
 * Safely normalizes and migrates v1/v2/v3/v4/v5 saves without discarding valid
 * progress when optional or positional fields are missing/corrupted.
 */
export function normalizeSaveData(
  parsed: Partial<SaveData> | null | undefined,
  options?: { markMigratedFromLegacy?: boolean },
): SaveData | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  if (!hasAnyRecognizableSaveField(parsed as Record<string, unknown>)) {
    return null;
  }

  const fresh = createFreshSave();
  const safePos = normalizeVec3(parsed.playerPosition, STARTING_POSITION);
  const rawVersion =
    typeof parsed.version === 'number' && Number.isFinite(parsed.version)
      ? Math.floor(parsed.version)
      : 1;
  const isLegacy = rawVersion < CURRENT_SAVE_SCHEMA_VERSION || Boolean(options?.markMigratedFromLegacy);

  const mergedShadows = mergeStarterShadows(
    parsed.shadows,
    parsed.summonedShadowIds,
    parsed.equippedShadowId,
    parsed.retiredStarterShadowIds,
  );

  const rawInventory = Array.isArray(parsed.inventory)
    ? (parsed.inventory as unknown[])
        .filter((i): i is Partial<GameItem> => {
          if (!i || typeof i !== 'object' || Array.isArray(i)) return false;
          const id = (i as Partial<GameItem>).id;
          if (
            typeof id === 'string' &&
            (id === STARTER_S_SHADOW_ID ||
              id === DARKNESS_KING_SHADOW_ID ||
              id.startsWith(`${DARKNESS_KING_SHADOW_ID}-`))
          ) {
            return false;
          }
          return true;
        })
        .slice(0, 250)
        .map((i) => migrateLegacyItem(i))
    : [];
  const normalizedInventory = deduplicateInventoryItems(rawInventory);

  const discovered = dedupeStrings(parsed.discoveredLandmarks, 100);
  const finalDiscovered = discovered.length > 0 ? discovered : fresh.discoveredLandmarks;

  const equippedRaw = parsed.equipped && typeof parsed.equipped === 'object' ? parsed.equipped : null;
  const normalizeSlotId = (val: unknown): string | null =>
    typeof val === 'string' && val.length > 0 && val.length <= 128 ? val : null;

  const level =
    typeof parsed.level === 'number' && Number.isFinite(parsed.level)
      ? Math.max(1, Math.min(10000, Math.floor(parsed.level)))
      : 1;
  const xp =
    typeof parsed.xp === 'number' && Number.isFinite(parsed.xp)
      ? Math.max(0, parsed.xp)
      : 0;
  const coins =
    typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
      ? Math.max(0, parsed.coins)
      : fresh.coins;
  const shadowShards =
    typeof parsed.shadowShards === 'number' && Number.isFinite(parsed.shadowShards)
      ? Math.max(0, Math.floor(parsed.shadowShards))
      : 0;
  const maxHp =
    typeof parsed.maxHp === 'number' && Number.isFinite(parsed.maxHp)
      ? Math.max(1, parsed.maxHp)
      : fresh.maxHp;
  const hp =
    typeof parsed.hp === 'number' && Number.isFinite(parsed.hp)
      ? Math.max(1, parsed.hp)
      : maxHp;
  const maxEnergy =
    typeof parsed.maxEnergy === 'number' && Number.isFinite(parsed.maxEnergy)
      ? Math.max(100, parsed.maxEnergy)
      : fresh.maxEnergy ?? 100;
  const energy =
    typeof parsed.energy === 'number' && Number.isFinite(parsed.energy)
      ? Math.max(0, parsed.energy)
      : maxEnergy;

  const saveRevision =
    typeof parsed.saveRevision === 'number' &&
    Number.isFinite(parsed.saveRevision) &&
    parsed.saveRevision >= 1
      ? Math.floor(parsed.saveRevision)
      : undefined;

  const playerId =
    typeof parsed.playerId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(parsed.playerId)
      ? parsed.playerId
      : undefined;

  return {
    ...fresh,
    version: CURRENT_SAVE_SCHEMA_VERSION,
    playerPosition: safePos,
    playerRotationY: numOr(parsed.playerRotationY, fresh.playerRotationY),
    cameraYaw: numOr(parsed.cameraYaw, fresh.cameraYaw),
    cameraPitch: numOr(parsed.cameraPitch, fresh.cameraPitch),
    currentDistrict:
      typeof parsed.currentDistrict === 'string' && parsed.currentDistrict.trim().length > 0
        ? parsed.currentDistrict.slice(0, 120)
        : fresh.currentDistrict,
    discoveredLandmarks: finalDiscovered,
    playTimeSeconds: Math.max(0, numOr(parsed.playTimeSeconds, 0)),
    lastSavedAt:
      typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt) && parsed.lastSavedAt > 0
        ? Math.floor(parsed.lastSavedAt)
        : Date.now(),
    hp,
    maxHp,
    energy,
    maxEnergy,
    coins,
    xp,
    level,
    inventory: normalizedInventory,
    equipped: equippedRaw
      ? {
          hoodieId: normalizeSlotId(equippedRaw.hoodieId),
          shirtId: normalizeSlotId(equippedRaw.shirtId),
          pantsId: normalizeSlotId(equippedRaw.pantsId),
          shoesId: normalizeSlotId(equippedRaw.shoesId),
          swordId: normalizeSlotId(equippedRaw.swordId),
          crownId: normalizeSlotId(equippedRaw.crownId),
        }
      : { ...fresh.equipped },
    starterChestOpened: Boolean(parsed.starterChestOpened),
    starterChestClaimed: Boolean(parsed.starterChestClaimed),
    arsenalChestClaimed: Boolean(parsed.arsenalChestClaimed),
    preBossGiftOpened: Boolean(parsed.preBossGiftOpened),
    preBossGiftClaimed: Boolean(parsed.preBossGiftClaimed),
    completedMissionIds: dedupeStrings(parsed.completedMissionIds, 200),
    firstGuardianDefeated: Boolean(parsed.firstGuardianDefeated),
    guardianClearCount:
      typeof parsed.guardianClearCount === 'number' && Number.isFinite(parsed.guardianClearCount)
        ? Math.max(0, Math.floor(parsed.guardianClearCount))
        : 0,
    secondBossDefeated: Boolean(parsed.secondBossDefeated),
    darknessKingClearCount:
      typeof parsed.darknessKingClearCount === 'number' &&
      Number.isFinite(parsed.darknessKingClearCount)
        ? Math.max(0, Math.floor(parsed.darknessKingClearCount))
        : 0,
    darknessKingIntroSeen: Boolean(parsed.darknessKingIntroSeen),
    sasukeClearCount:
      typeof parsed.sasukeClearCount === 'number' && Number.isFinite(parsed.sasukeClearCount)
        ? Math.max(0, Math.floor(parsed.sasukeClearCount))
        : 0,
    ragnaClearCount:
      typeof parsed.ragnaClearCount === 'number' && Number.isFinite(parsed.ragnaClearCount)
        ? Math.max(0, Math.floor(parsed.ragnaClearCount))
        : 0,
    elementalClearCount:
      typeof parsed.elementalClearCount === 'number' && Number.isFinite(parsed.elementalClearCount)
        ? Math.max(0, Math.floor(parsed.elementalClearCount))
        : 0,
    muzanGuardClearCount:
      typeof parsed.muzanGuardClearCount === 'number' && Number.isFinite(parsed.muzanGuardClearCount)
        ? Math.max(0, Math.floor(parsed.muzanGuardClearCount))
        : 0,
    gojoClearCount:
      typeof parsed.gojoClearCount === 'number' && Number.isFinite(parsed.gojoClearCount)
        ? Math.max(0, Math.floor(parsed.gojoClearCount))
        : 0,
    itachiClearCount:
      typeof parsed.itachiClearCount === 'number' && Number.isFinite(parsed.itachiClearCount)
        ? Math.max(0, Math.floor(parsed.itachiClearCount))
        : 0,
    infinityAbilityUnlocked: Boolean(parsed.infinityAbilityUnlocked),
    coinsBoost2xRemainingSec:
      typeof parsed.coinsBoost2xRemainingSec === 'number' &&
      Number.isFinite(parsed.coinsBoost2xRemainingSec)
        ? Math.max(0, Math.min(86400, Math.floor(parsed.coinsBoost2xRemainingSec)))
        : 0,
    xpBoost2xRemainingSec:
      typeof parsed.xpBoost2xRemainingSec === 'number' && Number.isFinite(parsed.xpBoost2xRemainingSec)
        ? Math.max(0, Math.min(86400, Math.floor(parsed.xpBoost2xRemainingSec)))
        : 0,
    astralTitanDefeated: Boolean(parsed.astralTitanDefeated),
    astralTitanClearCount:
      typeof parsed.astralTitanClearCount === 'number' &&
      Number.isFinite(parsed.astralTitanClearCount)
        ? Math.max(0, Math.floor(parsed.astralTitanClearCount))
        : 0,
    astralTitanRewardClaimed: Boolean(parsed.astralTitanRewardClaimed),
    astralTitanShadowExtracted: Boolean(parsed.astralTitanShadowExtracted),
    astralTitanSavedHp:
      typeof parsed.astralTitanSavedHp === 'number' &&
      Number.isFinite(parsed.astralTitanSavedHp)
        ? Math.max(0, Math.min(10_000_000, Math.floor(parsed.astralTitanSavedHp)))
        : parsed.astralTitanDefeated
          ? 0
          : 10_000_000,
    astralTitanPortalUnlocked: Boolean(
      parsed.astralTitanPortalUnlocked ||
        parsed.astralTitanDefeated ||
        (typeof parsed.astralTitanSavedHp === 'number' &&
          parsed.astralTitanSavedHp > 0 &&
          parsed.astralTitanSavedHp <= 5_000_000),
    ),
    unlockedAchievements: dedupeStrings(parsed.unlockedAchievements, 100),
    shadows: mergedShadows.shadows.slice(0, 150),
    summonedShadowIds: mergedShadows.summonedShadowIds.slice(0, 20),
    equippedShadowId: mergedShadows.equippedShadowId,
    shadowShards,
    claimedBossShardRewardIds: normalizeClaimedBossShardRewardIds(parsed.claimedBossShardRewardIds),
    bossRewardRunSeq:
      typeof parsed.bossRewardRunSeq === 'number' && Number.isFinite(parsed.bossRewardRunSeq)
        ? Math.max(0, Math.floor(parsed.bossRewardRunSeq))
        : 0,
    retiredStarterShadowIds: dedupeStrings(parsed.retiredStarterShadowIds, 20),
    varkonShadowFirstClearAttemptUsed: Boolean(parsed.varkonShadowFirstClearAttemptUsed),
    bossExtractionAttempts: normalizeBossExtractionAttempts(
      parsed.bossExtractionAttempts,
      Boolean(parsed.varkonShadowFirstClearAttemptUsed),
    ),
    kingdomWar: normalizeKingdomWarState(parsed.kingdomWar),
    kingdomDefense: normalizeKingdomDefenseState(parsed.kingdomDefense),
    devCoinsClaimed: Boolean(parsed.devCoinsClaimed),
    voidSwordShopNotified: Boolean(parsed.voidSwordShopNotified),
    randomGates: normalizeRandomGateState(parsed.randomGates),
    ownedHouses: Array.isArray(parsed.ownedHouses)
      ? Array.from(
          new Set(
            parsed.ownedHouses.filter(
              (h): h is HouseId => h === 'medium-house' || h === 'master-house',
            ),
          ),
        )
      : [],
    activeHomeId: ((): ActiveHomeId => {
      const owned = Array.isArray(parsed.ownedHouses)
        ? parsed.ownedHouses.filter(
            (h): h is HouseId => h === 'medium-house' || h === 'master-house',
          )
        : [];
      if (
        (parsed.activeHomeId === 'medium-house' || parsed.activeHomeId === 'master-house') &&
        owned.includes(parsed.activeHomeId)
      ) {
        return parsed.activeHomeId;
      }
      if (owned.includes('master-house')) return 'master-house';
      if (owned.includes('medium-house')) return 'medium-house';
      return 'default';
    })(),
    masterGateGuardShadowIds: ((): [string | null, string | null] => {
      const raw = parsed.masterGateGuardShadowIds;
      const g0 = Array.isArray(raw) && typeof raw[0] === 'string' && raw[0].length > 0 ? raw[0] : null;
      const g1 = Array.isArray(raw) && typeof raw[1] === 'string' && raw[1].length > 0 && raw[1] !== g0 ? raw[1] : null;
      return [g0, g1];
    })(),
    cityConquest: normalizeCityConquestState(parsed.cityConquest),
    rawCityLife: normalizeRawCityLifeState(parsed.rawCityLife),
    militaryBase: normalizeMilitaryBaseState(parsed.militaryBase),
    tojiInvasion: normalizeTojiInvasionState(parsed.tojiInvasion),
    dailyMissions: normalizeDailyMissionsState(parsed.dailyMissions, playerId),
    redeemState: normalizeRedeemState(parsed.redeemState),
    playerRank: normalizePlayerRankState(parsed.playerRank),
    citadel: normalizeCitadelSaveState(parsed.citadel),
    ...(parsed.settings && typeof parsed.settings === 'object'
      ? { settings: normalizeSettings(parsed.settings) }
      : {}),
    ...(saveRevision !== undefined ? { saveRevision } : {}),
    ...(playerId !== undefined ? { playerId } : {}),
    ...(parsed.migratedFromLegacy || isLegacy ? { migratedFromLegacy: true } : {}),
    ...(parsed.pendingCloudSync === true ? { pendingCloudSync: true } : {}),
    ...(typeof parsed.explicitResetAt === 'number' &&
    Number.isFinite(parsed.explicitResetAt) &&
    parsed.explicitResetAt > 0
      ? { explicitResetAt: Math.floor(parsed.explicitResetAt) }
      : {}),
  };
}

function isShopSyncBaselineOnlyInventory(inventory: GameItem[] | null | undefined): boolean {
  if (!Array.isArray(inventory) || inventory.length === 0) return true;
  // Auto-synced starter shop baseline contains only un-upgraded starter shop items at default qty.
  // Checking subset + unmodified specs ensures future shop catalog additions do not break baseline detection.
  const defaultShopIds = new Set(
    getAllShopItems()
      .filter(
        (t) =>
          (t.requiredLevel ?? 0) <= 0 &&
          t.id !== RINNEGAN_EYE_ID &&
          t.id !== RAGNA_TOKEN_ID &&
          t.id !== MUZAN_TOKEN_ID &&
          t.id !== MUZAN_TWIN_BLADES_ID,
      )
      .map((t) => t.id),
  );
  if (inventory.length > defaultShopIds.size) {
    return false;
  }
  const seen = new Set<string>();
  for (const item of inventory) {
    if (!item || !defaultShopIds.has(item.id) || seen.has(item.id)) return false;
    seen.add(item.id);
    if ((item.upgradeLevel ?? 0) > 0 || (item.powerMultiplier ?? 1) > 1) return false;
    const isStack =
      item.category === 'food' || item.category === 'material' || item.category === 'other';
    if (isStack) {
      if ((item.quantity ?? 1) !== 10) return false;
    } else if ((item.quantity ?? 1) !== 1) {
      return false;
    }
  }
  return seen.size > 0 && seen.size <= defaultShopIds.size;
}

export function isUntouchedDefaultSave(save: SaveData | null | undefined): boolean {
  if (!save) return true;
  const level = save.level ?? 1;
  const xp = save.xp ?? 0;
  const coins = save.coins ?? 120;
  const shards = save.shadowShards ?? 0;
  const playTime = save.playTimeSeconds ?? 0;
  const inventoryBaselineOnly = isShopSyncBaselineOnlyInventory(save.inventory);
  const missionsLen = Array.isArray(save.completedMissionIds) ? save.completedMissionIds.length : 0;
  const achievementsLen = Array.isArray(save.unlockedAchievements) ? save.unlockedAchievements.length : 0;
  const landmarksLen = Array.isArray(save.discoveredLandmarks) ? save.discoveredLandmarks.length : 1;
  const hasAnyEquipped = Boolean(
    save.equipped?.swordId ||
      save.equipped?.hoodieId ||
      save.equipped?.crownId ||
      save.equipped?.shirtId ||
      save.equipped?.pantsId ||
      save.equipped?.shoesId,
  );
  const hasNonStarterShadow = Array.isArray(save.shadows)
    ? save.shadows.some((s) => s.id !== STARTER_SUPPORT_SHADOW_ID)
    : false;
  const starterShadowUpgraded = Array.isArray(save.shadows)
    ? save.shadows.some(
        (s) =>
          (s.powerMultiplier ?? 1) > 1 ||
          (s.id === STARTER_SUPPORT_SHADOW_ID && (s.level > 1 || s.rank !== 'E')),
      )
    : false;
  const militaryBudget = save.militaryBase?.militaryBudgetCoins;
  const militaryBudgetUntouched =
    militaryBudget === undefined || militaryBudget <= 0 || militaryBudget === 5000;

  return (
    level <= 1 &&
    xp <= 0 &&
    coins === 120 &&
    shards === 0 &&
    playTime <= 0 &&
    inventoryBaselineOnly &&
    !hasAnyEquipped &&
    missionsLen === 0 &&
    achievementsLen === 0 &&
    landmarksLen <= 1 &&
    !hasNonStarterShadow &&
    !starterShadowUpgraded &&
    (save.claimedBossShardRewardIds?.length ?? 0) === 0 &&
    (save.bossRewardRunSeq ?? 0) === 0 &&
    !save.starterChestOpened &&
    !save.starterChestClaimed &&
    !save.arsenalChestClaimed &&
    !save.preBossGiftOpened &&
    !save.preBossGiftClaimed &&
    !save.firstGuardianDefeated &&
    !save.secondBossDefeated &&
    (save.guardianClearCount ?? 0) === 0 &&
    (save.darknessKingClearCount ?? 0) === 0 &&
    (save.sasukeClearCount ?? 0) === 0 &&
    (save.ragnaClearCount ?? 0) === 0 &&
    (save.elementalClearCount ?? 0) === 0 &&
    (save.muzanGuardClearCount ?? 0) === 0 &&
    (save.gojoClearCount ?? 0) === 0 &&
    (save.itachiClearCount ?? 0) === 0 &&
    !save.infinityAbilityUnlocked &&
    (save.coinsBoost2xRemainingSec ?? 0) === 0 &&
    (save.xpBoost2xRemainingSec ?? 0) === 0 &&
    !save.astralTitanDefeated &&
    !save.astralTitanRewardClaimed &&
    !save.astralTitanShadowExtracted &&
    !save.astralTitanPortalUnlocked &&
    (save.ownedHouses?.length ?? 0) === 0 &&
    !save.cityConquest?.conquered &&
    (save.cityConquest?.palaceLevel ?? 1) <= 1 &&
    (save.cityConquest?.kingHp ?? CITY_CONQUEST_KING_MAX_HP) >= CITY_CONQUEST_KING_MAX_HP &&
    (save.cityConquest?.shadowAssignments?.length ?? 0) === 0 &&
    (save.cityConquest?.purchasedBuildings?.length ?? 0) === 0 &&
    (save.cityConquest?.ownedWallTiers?.length ?? 0) === 0 &&
    (save.cityConquest?.treasuryGold ?? 5000) === 5000 &&
    (!save.rawCityLife ||
      ((save.rawCityLife.totalTaxesCollected ?? 0) <= 0 &&
        (save.rawCityLife.totalShopProfits ?? 0) <= 0 &&
        (save.rawCityLife.treasuryCollectedByPlayer ?? 0) <= 0 &&
        (save.rawCityLife.extraBuiltHouses ?? 0) <= 0)) &&
    (!save.militaryBase ||
      ((save.militaryBase.totalSpentCoins ?? 0) <= 0 &&
        (save.militaryBase.totalPurchasesCount ?? 0) <= 0 &&
        (save.militaryBase.totalSalariesPaid ?? 0) <= 0 &&
        (save.militaryBase.totalMaintenancePaid ?? 0) <= 0 &&
        (save.militaryBase.totalMissilesFired ?? 0) <= 0 &&
        (save.militaryBase.totalEnemiesNeutralized ?? 0) <= 0 &&
        (save.militaryBase.soldiers?.length ?? 1) <= 1 &&
        (save.militaryBase.shadowAssignments?.length ?? 0) === 0 &&
        (save.militaryBase.missionResults?.length ?? 0) === 0 &&
        militaryBudgetUntouched &&
        !(save.militaryBase.facilities ?? []).some((f) => f.level > 0))) &&
    !save.tojiInvasion?.triggered &&
    !save.tojiInvasion?.defeated &&
    !save.tojiInvasion?.rewardClaimed &&
    (save.tojiInvasion?.savedHp ?? TOJI_INVASION_MAX_HP) >= TOJI_INVASION_MAX_HP &&
    (!save.dailyMissions ||
      ((save.dailyMissions.activePlaySeconds ?? 0) <= 0 &&
        (save.dailyMissions.claimedIds?.length ?? 0) === 0 &&
        (!save.dailyMissions.counters ||
          Object.values(save.dailyMissions.counters).every((v) => (v ?? 0) <= 0)))) &&
    (save.astralTitanClearCount ?? 0) === 0 &&
    (save.astralTitanSavedHp === undefined || save.astralTitanSavedHp >= 10_000_000) &&
    (save.redeemState?.redeemedCodes?.length ?? 0) === 0 &&
    (save.redeemState?.lifelongCoinBonusPct ?? 0) === 0 &&
    (save.redeemState?.luckBoost2xRemainingSec ?? 0) === 0 &&
    (save.redeemState?.powerBoost50RemainingSec ?? 0) === 0 &&
    (save.redeemState?.damageBoost25RemainingSec ?? 0) === 0 &&
    (save.playerRank?.highestRankIndex ?? DEFAULT_PLAYER_RANK_INDEX) <= DEFAULT_PLAYER_RANK_INDEX &&
    (save.playerRank?.currentRank ?? DEFAULT_PLAYER_RANK) === DEFAULT_PLAYER_RANK &&
    (save.citadel?.clearedFloors?.length ?? 0) === 0 &&
    (save.citadel?.claimedSecretFloors?.length ?? 0) === 0 &&
    (save.citadel?.totalCitadelKills ?? 0) === 0
  );
}

export function hasRealProgress(save: SaveData | null | undefined): boolean {
  return Boolean(save) && !isUntouchedDefaultSave(save);
}

/**
 * Computes a deterministic progression score used during legacy migration or
 * cross-origin conflict resolution so richer progress is never overwritten.
 */
export function computeSaveProgressScore(save: SaveData): number {
  const level = save.level ?? 1;
  const xp = save.xp ?? 0;
  const coins = Math.max(0, save.coins ?? 0);
  const shards = Math.max(0, save.shadowShards ?? 0);
  const inventoryScore = (save.inventory ?? []).reduce((sum, item) => {
    const rarityBonus =
      item.rarity === 'Legendary'
        ? 450
        : item.rarity === 'Epic'
          ? 200
          : item.rarity === 'Rare'
            ? 80
            : 25;
    const upgradeBonus = (item.upgradeLevel ?? 0) * 320;
    const qty = Math.min(20, Math.max(1, item.quantity ?? 1));
    return sum + rarityBonus + upgradeBonus + qty * 5;
  }, 0);
  const shadowsScore = (save.shadows ?? []).reduce((sum, sh) => {
    const isDefaultStarter =
      sh.id === STARTER_SUPPORT_SHADOW_ID && sh.level <= 1 && sh.rank === 'E';
    if (isDefaultStarter) return sum;
    const rankW = SHADOW_RANK_WEIGHT[sh.rank] ?? 1;
    return sum + rankW * 25 + Math.max(0, (sh.level ?? 1) - 1) * 40 + (sh.isBossShadow ? 500 : 0);
  }, 0);
  const missionScore = (save.completedMissionIds?.length ?? 0) * 180;
  const achievementScore = (save.unlockedAchievements?.length ?? 0) * 100;
  const landmarkScore = Math.max(0, (save.discoveredLandmarks?.length ?? 1) - 1) * 60;
  const bossScore =
    (save.firstGuardianDefeated ? 1500 : 0) +
    (save.secondBossDefeated ? 3000 : 0) +
    (save.guardianClearCount ?? 0) * 600 +
    (save.darknessKingClearCount ?? 0) * 1200 +
    (save.sasukeClearCount ?? 0) * 900 +
    (save.ragnaClearCount ?? 0) * 2400 +
    (save.elementalClearCount ?? 0) * 1200 +
    (save.muzanGuardClearCount ?? 0) * 950 +
    (save.itachiClearCount ?? 0) * 5000 +
    (save.astralTitanDefeated ? 6000 : 0) +
    (save.astralTitanShadowExtracted ? 4000 : 0) +
    (save.astralTitanPortalUnlocked ? 1200 : 0) +
    (save.astralTitanClearCount ?? 0) * 2000 +
    (save.tojiInvasion?.defeated ? 7500 : 0) +
    (save.tojiInvasion?.rewardClaimed ? 3500 : 0) +
    (save.tojiInvasion?.triggered && !save.tojiInvasion?.defeated
      ? Math.round(
          Math.max(0, TOJI_INVASION_MAX_HP - (save.tojiInvasion.savedHp ?? TOJI_INVASION_MAX_HP)) /
            1_000_000,
        ) * 25
      : 0);
  const chestScore =
    (save.starterChestClaimed ? 120 : 0) +
    (save.arsenalChestClaimed ? 250 : 0) +
    (save.preBossGiftClaimed ? 400 : 0);

  const cityConquestScore = save.cityConquest
    ? (save.cityConquest.conquered ? 8000 : 0) +
      Math.max(0, (save.cityConquest.palaceLevel ?? 1) - 1) * 1500 +
      Math.round(Math.max(0, CITY_CONQUEST_KING_MAX_HP - (save.cityConquest.kingHp ?? CITY_CONQUEST_KING_MAX_HP)) / 250000) +
      Math.min(save.cityConquest.treasuryGold ?? 0, 500000) * 0.01 +
      (save.cityConquest.shadowAssignments?.length ?? 0) * 35
    : 0;

  const rawCityLifeScore = save.rawCityLife
    ? Math.min(save.rawCityLife.totalTaxesCollected ?? 0, 500_000) * 0.02 +
      Math.min(save.rawCityLife.totalShopProfits ?? 0, 500_000) * 0.02 +
      (save.rawCityLife.extraBuiltHouses ?? 0) * 350 +
      Math.max(0, (save.rawCityLife.citizens?.length ?? 24) - 24) * 60
    : 0;

  const militaryBaseScore = save.militaryBase
    ? (save.militaryBase.soldiers?.filter((s) => s.alive).length ?? 0) * 140 +
      (save.militaryBase.totalMissilesFired ?? 0) * 65 +
      (save.militaryBase.totalEnemiesNeutralized ?? 0) * 35 +
      (save.militaryBase.shadowAssignments?.length ?? 0) * 80 +
      (save.militaryBase.facilities ?? []).reduce(
        (sum, f) => sum + (f.level > 0 ? 220 + f.level * 120 : 0),
        0,
      ) +
      (save.militaryBase.missionResults?.length ?? 0) * 75 +
      Math.min(save.militaryBase.militaryBudgetCoins ?? 0, 500_000) * 0.01
    : 0;

  const dailyMissionsScore = save.dailyMissions
    ? (save.dailyMissions.claimedIds?.length ?? 0) * 140 +
      Math.min(save.dailyMissions.activePlaySeconds ?? 0, 7200) * 0.05 +
      Object.values(save.dailyMissions.counters ?? {}).reduce(
        (s, v) => s + Math.min(200, Math.max(0, v ?? 0)),
        0,
      )
    : 0;

  return (
    Math.max(0, level - 1) * 1000 +
    Math.min(xp, 500000) * 0.25 +
    Math.min(coins, 2000000) * 0.05 +
    shards * 60 +
    inventoryScore +
    shadowsScore +
    missionScore +
    achievementScore +
    landmarkScore +
    bossScore +
    chestScore +
    cityConquestScore +
    rawCityLifeScore +
    militaryBaseScore +
    dailyMissionsScore +
    (save.redeemState?.redeemedCodes?.length ?? 0) * 100 +
    Math.max(0, (save.playerRank?.highestRankIndex ?? DEFAULT_PLAYER_RANK_INDEX) - DEFAULT_PLAYER_RANK_INDEX) * 1500 +
    (save.citadel?.clearedFloors?.length ?? 0) * 450 +
    (save.citadel?.defeatedBossFloors?.length ?? 0) * 3500 +
    (save.citadel?.claimedSecretFloors?.length ?? 0) * 220 +
    Math.min(save.playTimeSeconds ?? 0, 360000) * 0.5
  );
}

export interface SaveReconciliationResult {
  chosen: SaveData;
  source: 'local' | 'remote';
  shouldUploadLocal: boolean;
  displaced: SaveData | null;
}

/**
 * Safely reconciles a local save and a cloud/remote save without ever replacing
 * valid player progress with untouched empty defaults.
 */
export function chooseSafestSave(
  localSave: SaveData | null,
  remoteSave: SaveData | null,
): SaveReconciliationResult | null {
  if (!localSave && !remoteSave) return null;
  if (localSave && !remoteSave) {
    return {
      chosen: localSave,
      source: 'local',
      shouldUploadLocal: hasRealProgress(localSave),
      displaced: null,
    };
  }
  if (!localSave && remoteSave) {
    return {
      chosen: remoteSave,
      source: 'remote',
      shouldUploadLocal: false,
      displaced: null,
    };
  }

  const local = localSave!;
  const remote = remoteSave!;

  // Strict UID isolation: never let another Firebase account's local save overwrite this account
  if (isForeignFirebaseUid(local.playerId, remote.playerId)) {
    return {
      chosen: remote,
      source: 'remote',
      shouldUploadLocal: false,
      displaced: null,
    };
  }

  const localHasProg = hasRealProgress(local);
  const remoteHasProg = hasRealProgress(remote);

  if (localHasProg && !remoteHasProg) {
    return {
      chosen: local,
      source: 'local',
      shouldUploadLocal: true,
      displaced: null,
    };
  }
  if (remoteHasProg && !localHasProg) {
    return {
      chosen: remote,
      source: 'remote',
      shouldUploadLocal: false,
      displaced: null,
    };
  }

  const localRev = local.saveRevision ?? 0;
  const remoteRev = remote.saveRevision ?? 0;
  const samePlayer =
    Boolean(local.playerId) && Boolean(remote.playerId) && local.playerId === remote.playerId;

  const localScore = computeSaveProgressScore(local);
  const remoteScore = computeSaveProgressScore(remote);

  // Same synced account lineage: prefer strictly higher monotonic revision unless local has
  // unsynced offline progress that is richer or newer than remote.
  if (samePlayer && localRev > 0 && remoteRev > 0 && localRev !== remoteRev) {
    if (localRev > remoteRev) {
      return { chosen: local, source: 'local', shouldUploadLocal: true, displaced: remote };
    }
    const localHasNewerOfflineWork =
      local.pendingCloudSync === true &&
      (localScore > remoteScore + 1 || (local.lastSavedAt ?? 0) > (remote.lastSavedAt ?? 0));
    if (!localHasNewerOfflineWork) {
      return { chosen: remote, source: 'remote', shouldUploadLocal: false, displaced: local };
    }
  }

  // Cross-origin / offline conflict / legacy migration case: prefer richer progression score, then newer timestamp
  if (Math.abs(localScore - remoteScore) >= 1) {
    if (localScore > remoteScore) {
      return { chosen: local, source: 'local', shouldUploadLocal: true, displaced: remote };
    }
    return { chosen: remote, source: 'remote', shouldUploadLocal: false, displaced: local };
  }

  if ((local.lastSavedAt ?? 0) > (remote.lastSavedAt ?? 0)) {
    return { chosen: local, source: 'local', shouldUploadLocal: true, displaced: remote };
  }
  return { chosen: remote, source: 'remote', shouldUploadLocal: false, displaced: local };
}

function readSaveFromKey(storageKey: string, isLegacyKey = false): SaveData | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return normalizeSaveData(parsed, isLegacyKey ? { markMigratedFromLegacy: true } : undefined);
  } catch {
    return null;
  }
}

function pickBestValidSave(candidates: Array<SaveData | null | undefined>): SaveData | null {
  let best: SaveData | null = null;
  for (const c of candidates) {
    if (!c) continue;
    if (!best) {
      best = c;
      continue;
    }
    const picked = chooseSafestSave(best, c);
    if (picked) {
      best = picked.chosen;
    }
  }
  return best;
}

export function loadLocalBackupSave(): SaveData | null {
  const backup = readSaveFromKey(SAVE_BACKUP_KEY);
  const checkpoint = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);
  return pickBestValidSave([backup, checkpoint]);
}

export function loadBackupSaveForUid(uid: string | null | undefined): SaveData | null {
  if (isFirebaseUid(uid)) {
    const uidBackup = readSaveFromKey(getUidBackupStorageKey(uid));
    const uidCheckpoint = readSaveFromKey(getUidHealthyCheckpointStorageKey(uid));
    const globalBackup = readSaveFromKey(SAVE_BACKUP_KEY);
    const globalCheckpoint = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);
    const matchingGlobalBackup =
      globalBackup && (globalBackup.playerId === uid || isGuestOrUnclaimedPlayerId(globalBackup.playerId))
        ? globalBackup
        : null;
    const matchingGlobalCheckpoint =
      globalCheckpoint &&
      (globalCheckpoint.playerId === uid || isGuestOrUnclaimedPlayerId(globalCheckpoint.playerId))
        ? globalCheckpoint
        : null;
    return pickBestValidSave([
      uidBackup,
      uidCheckpoint,
      matchingGlobalBackup,
      matchingGlobalCheckpoint,
    ]);
  }
  return loadLocalBackupSave();
}

function readRawSaveVersion(storageKey: string): number | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return typeof parsed?.version === 'number' && Number.isFinite(parsed.version)
      ? Math.floor(parsed.version)
      : 1;
  } catch {
    return null;
  }
}

export function loadSaveDataForUid(uid: string): SaveData | null {
  if (!isFirebaseUid(uid)) return null;
  const uidKey = getUidSaveStorageKey(uid);
  const uidPrimaryRawVer = readRawSaveVersion(uidKey);
  const uidPrimary = readSaveFromKey(uidKey);
  const uidBackup = readSaveFromKey(getUidBackupStorageKey(uid));
  const uidCheckpoint = readSaveFromKey(getUidHealthyCheckpointStorageKey(uid));
  const globalPrimary = readSaveFromKey(SAVE_KEY);
  const matchingGlobal =
    globalPrimary && globalPrimary.playerId === uid ? globalPrimary : null;
  const globalBackup = readSaveFromKey(SAVE_BACKUP_KEY);
  const matchingGlobalBackup =
    globalBackup && globalBackup.playerId === uid ? globalBackup : null;
  const globalCheckpoint = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);
  const matchingGlobalCheckpoint =
    globalCheckpoint && globalCheckpoint.playerId === uid ? globalCheckpoint : null;

  // Archive pre-migration snapshot before schema upgrades modify primary and persist migrated v6 save
  if (
    uidPrimary &&
    uidPrimaryRawVer !== null &&
    uidPrimaryRawVer < CURRENT_SAVE_SCHEMA_VERSION
  ) {
    if (hasRealProgress(uidPrimary)) {
      archiveLocalBackupSave(uidPrimary);
    }
    try {
      localStorage.setItem(uidKey, JSON.stringify(uidPrimary));
      void mirrorSaveToIndexedDb(`uid_${uid}`, uidPrimary);
    } catch {
      // Ignore quota errors
    }
  }

  // Respect explicit New Game reset ONLY when primary is intentionally stamped with explicitResetAt
  // and no newer progressed save exists after that reset timestamp.
  const activePrimary = pickBestValidSave([uidPrimary, matchingGlobal]);
  if (
    activePrimary &&
    !hasRealProgress(activePrimary) &&
    activePrimary.explicitResetAt
  ) {
    const allProgressed = [
      uidBackup,
      uidCheckpoint,
      matchingGlobalBackup,
      matchingGlobalCheckpoint,
    ].filter((c): c is SaveData => Boolean(c && hasRealProgress(c) && (c.lastSavedAt ?? 0) > (activePrimary.explicitResetAt ?? 0)));
    if (allProgressed.length === 0) {
      return activePrimary;
    }
  }

  const bestCandidate = pickBestValidSave([
    uidPrimary,
    matchingGlobal,
    uidBackup && (uidBackup.playerId === uid || isGuestOrUnclaimedPlayerId(uidBackup.playerId))
      ? { ...uidBackup, playerId: uid }
      : null,
    uidCheckpoint &&
    (uidCheckpoint.playerId === uid || isGuestOrUnclaimedPlayerId(uidCheckpoint.playerId))
      ? { ...uidCheckpoint, playerId: uid }
      : null,
    matchingGlobalBackup,
    matchingGlobalCheckpoint,
  ]);

  if (
    bestCandidate &&
    hasRealProgress(bestCandidate) &&
    (!uidPrimary || !hasRealProgress(uidPrimary))
  ) {
    try {
      localStorage.setItem(uidKey, JSON.stringify(bestCandidate));
      void mirrorSaveToIndexedDb(`uid_${uid}`, bestCandidate);
    } catch {
      // Ignore quota errors
    }
  }
  return bestCandidate;
}

function archiveHealthyCheckpoint(data: SaveData | null | undefined, force = false): void {
  if (!data || !hasRealProgress(data)) return;
  const payload: SaveData = {
    ...data,
    lastSavedAt: data.lastSavedAt || Date.now(),
  };
  const newScore = computeSaveProgressScore(payload);
  try {
    const existingGlobal = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);
    if (
      force ||
      !existingGlobal ||
      !hasRealProgress(existingGlobal) ||
      newScore >= computeSaveProgressScore(existingGlobal)
    ) {
      localStorage.setItem(SAVE_HEALTHY_CHECKPOINT_KEY, JSON.stringify(payload));
      void mirrorSaveToIndexedDb('healthy_checkpoint', payload);
    }
    if (isFirebaseUid(payload.playerId)) {
      const uidKey = getUidHealthyCheckpointStorageKey(payload.playerId);
      const existingUid = readSaveFromKey(uidKey);
      if (
        force ||
        !existingUid ||
        !hasRealProgress(existingUid) ||
        newScore >= computeSaveProgressScore(existingUid)
      ) {
        localStorage.setItem(uidKey, JSON.stringify(payload));
        void mirrorSaveToIndexedDb(`uid_healthy_checkpoint_${payload.playerId}`, payload);
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function archiveLocalBackupSave(data: SaveData | null | undefined): void {
  if (!data || !hasRealProgress(data)) return;
  const payload: SaveData = {
    ...data,
    lastSavedAt: data.lastSavedAt || Date.now(),
  };
  try {
    localStorage.setItem(SAVE_BACKUP_KEY, JSON.stringify(payload));
    if (isFirebaseUid(data.playerId)) {
      localStorage.setItem(getUidBackupStorageKey(data.playerId), JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota errors
  }
  void mirrorSaveToIndexedDb('backup', payload);
  if (isFirebaseUid(data.playerId)) {
    void mirrorSaveToIndexedDb(`uid_backup_${data.playerId}`, payload);
  }
  archiveHealthyCheckpoint(payload, false);
}

function openSavesDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function mirrorSaveToIndexedDb(slotKey: string, data: SaveData): Promise<void> {
  const db = await openSavesDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, slotKey);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadSaveFromIndexedDb(slotKey: string): Promise<SaveData | null> {
  const db = await openSavesDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(slotKey);
      req.onsuccess = () => {
        const result = req.result as Partial<SaveData> | undefined;
        db.close();
        resolve(normalizeSaveData(result));
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function loadSaveFromIndexedDbForUid(
  uid: string | null | undefined,
): Promise<SaveData | null> {
  if (isFirebaseUid(uid)) {
    const [uidSave, uidBackup, uidCheckpoint, mainSave] = await Promise.all([
      loadSaveFromIndexedDb(`uid_${uid}`),
      loadSaveFromIndexedDb(`uid_backup_${uid}`),
      loadSaveFromIndexedDb(`uid_healthy_checkpoint_${uid}`),
      loadSaveFromIndexedDb('main'),
    ]);
    const matchingMain =
      mainSave && (mainSave.playerId === uid || isGuestOrUnclaimedPlayerId(mainSave.playerId))
        ? mainSave
        : null;
    return pickBestValidSave([uidSave, matchingMain, uidBackup, uidCheckpoint]);
  }
  const [mainSave, backupSave, checkpointSave] = await Promise.all([
    loadSaveFromIndexedDb('main'),
    loadSaveFromIndexedDb('backup'),
    loadSaveFromIndexedDb('healthy_checkpoint'),
  ]);
  return pickBestValidSave([mainSave, backupSave, checkpointSave]);
}

export function loadSaveData(): SaveData | null {
  const primaryRawVer = readRawSaveVersion(SAVE_KEY);
  const primary = readSaveFromKey(SAVE_KEY);
  const backup = readSaveFromKey(SAVE_BACKUP_KEY);
  const checkpoint = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);

  // If primary is valid & has progress, archive a pre-migration backup on version bumps and return it
  if (primary && hasRealProgress(primary)) {
    if (primaryRawVer !== null && primaryRawVer < CURRENT_SAVE_SCHEMA_VERSION) {
      archiveLocalBackupSave(primary);
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(primary));
        void mirrorSaveToIndexedDb('main', primary);
      } catch {
        // Ignore quota errors
      }
    }
    if (isFirebaseUid(primary.playerId)) {
      const uidSave = readSaveFromKey(getUidSaveStorageKey(primary.playerId));
      const bestForUid = pickBestValidSave([primary, uidSave]);
      if (bestForUid && bestForUid !== primary) {
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(bestForUid));
        } catch {
          // Ignore quota errors
        }
        return bestForUid;
      }
    }
    return primary;
  }

  if (primary && primaryRawVer !== null && primaryRawVer < CURRENT_SAVE_SCHEMA_VERSION) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(primary));
      void mirrorSaveToIndexedDb('main', primary);
    } catch {
      // Ignore quota errors
    }
  }

  // Respect an explicit New Game reset if primary was intentionally reset and nothing newer was saved
  if (primary && !hasRealProgress(primary) && primary.explicitResetAt) {
    return primary;
  }

  // Check legacy storage keys and backup slot for recoverable progress
  let bestLegacy: SaveData | null = null;
  for (const legacyKey of LEGACY_SAVE_KEYS) {
    const candidate = readSaveFromKey(legacyKey, true);
    if (!candidate) continue;
    if (!bestLegacy || computeSaveProgressScore(candidate) > computeSaveProgressScore(bestLegacy)) {
      bestLegacy = candidate;
    }
  }

  if (bestLegacy && hasRealProgress(bestLegacy)) {
    // Safely migrate legacy save into current primary key without deleting legacy key
    persistSaveData(bestLegacy, { skipBackupArchive: false });
    return bestLegacy;
  }

  // If primary was missing, corrupted JSON, OR an accidental untouched default without explicitResetAt
  // while backup or healthy checkpoint has real progress, automatically recover and repair primary storage.
  const recovered = pickBestValidSave([backup, checkpoint]);
  if (recovered && hasRealProgress(recovered)) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(recovered));
      void mirrorSaveToIndexedDb('main', recovered);
      if (isFirebaseUid(recovered.playerId)) {
        localStorage.setItem(getUidSaveStorageKey(recovered.playerId), JSON.stringify(recovered));
        void mirrorSaveToIndexedDb(`uid_${recovered.playerId}`, recovered);
      }
    } catch {
      // Ignore quota errors
    }
    return recovered;
  }

  return primary;
}

export function persistSaveData(
  data: SaveData,
  options?: { allowOverwriteWithDefault?: boolean; skipBackupArchive?: boolean },
): boolean {
  const normalized = normalizeSaveData(data);
  if (!normalized) return false;

  const hasProgress = hasRealProgress(normalized);
  const toStore: SaveData = {
    ...normalized,
    lastSavedAt:
      typeof data.lastSavedAt === 'number' && Number.isFinite(data.lastSavedAt) && data.lastSavedAt > 0
        ? Math.floor(data.lastSavedAt)
        : Date.now(),
  };
  if (hasProgress) {
    delete toStore.explicitResetAt;
  }

  try {
    const current = readSaveFromKey(SAVE_KEY);
    const uidTargetKey = isFirebaseUid(toStore.playerId)
      ? getUidSaveStorageKey(toStore.playerId)
      : null;
    const currentUidSave = uidTargetKey ? readSaveFromKey(uidTargetKey) : null;

    // Anti-default-overwrite guard: protect both global SAVE_KEY (same account/guest), target UID slot, and healthy backups
    if (
      currentUidSave &&
      hasRealProgress(currentUidSave) &&
      isUntouchedDefaultSave(normalized) &&
      !options?.allowOverwriteWithDefault
    ) {
      return false;
    }

    const switchingToForeignUid = Boolean(
      current && isForeignFirebaseUid(current.playerId, toStore.playerId),
    );
    if (
      current &&
      !switchingToForeignUid &&
      hasRealProgress(current) &&
      isUntouchedDefaultSave(normalized) &&
      !options?.allowOverwriteWithDefault
    ) {
      // Critical anti-overwrite guard: never replace valid player progress with empty defaults
      return false;
    }

    if (isUntouchedDefaultSave(normalized) && !options?.allowOverwriteWithDefault) {
      const existingBackup = loadBackupSaveForUid(toStore.playerId);
      if (
        existingBackup &&
        hasRealProgress(existingBackup) &&
        !isForeignFirebaseUid(existingBackup.playerId, toStore.playerId)
      ) {
        return false;
      }
    }

    // Preserve previous account's active save in its own UID slot before switching SAVE_KEY
    if (switchingToForeignUid && current && hasRealProgress(current)) {
      if (isUntouchedDefaultSave(normalized) && !options?.allowOverwriteWithDefault) {
        return false;
      }
      if (isFirebaseUid(current.playerId)) {
        try {
          localStorage.setItem(getUidSaveStorageKey(current.playerId), JSON.stringify(current));
          localStorage.setItem(getUidBackupStorageKey(current.playerId), JSON.stringify(current));
        } catch {
          // Ignore quota errors
        }
        archiveHealthyCheckpoint(current, false);
        void mirrorSaveToIndexedDb(`uid_${current.playerId}`, current);
      }
    }

    if (current && hasRealProgress(current) && !options?.skipBackupArchive) {
      try {
        localStorage.setItem(SAVE_BACKUP_KEY, JSON.stringify(current));
        if (isFirebaseUid(current.playerId)) {
          localStorage.setItem(getUidBackupStorageKey(current.playerId), JSON.stringify(current));
        }
      } catch {
        // Ignore backup quota error; still write primary
      }
      void mirrorSaveToIndexedDb('backup', current);
      if (isFirebaseUid(current.playerId)) {
        void mirrorSaveToIndexedDb(`uid_backup_${current.playerId}`, current);
      }
      archiveHealthyCheckpoint(current, false);
    }

    const serialized = JSON.stringify(toStore);
    localStorage.setItem(SAVE_KEY, serialized);
    void mirrorSaveToIndexedDb('main', toStore);
    if (uidTargetKey && isFirebaseUid(toStore.playerId)) {
      localStorage.setItem(uidTargetKey, serialized);
      void mirrorSaveToIndexedDb(`uid_${toStore.playerId}`, toStore);
    }
    if (hasProgress) {
      archiveHealthyCheckpoint(toStore, false);
    }
    return true;
  } catch {
    void mirrorSaveToIndexedDb('main', toStore);
    if (isFirebaseUid(toStore.playerId)) {
      void mirrorSaveToIndexedDb(`uid_${toStore.playerId}`, toStore);
    }
    return false;
  }
}

export async function deleteSaveFromIndexedDb(slotKey: string): Promise<void> {
  const db = await openSavesDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(slotKey);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function clearSaveData(options?: { archiveBackup?: boolean; uid?: string | null }): void {
  try {
    const current = readSaveFromKey(SAVE_KEY);
    const uidToClear = isFirebaseUid(options?.uid)
      ? options!.uid
      : isFirebaseUid(current?.playerId)
        ? current!.playerId
        : null;
    if (options?.archiveBackup !== false) {
      if (current && hasRealProgress(current)) {
        archiveLocalBackupSave(current);
      } else if (uidToClear) {
        const uidSave = readSaveFromKey(getUidSaveStorageKey(uidToClear));
        if (uidSave && hasRealProgress(uidSave)) {
          archiveLocalBackupSave(uidSave);
        }
      }
    }
    localStorage.removeItem(SAVE_KEY);
    void deleteSaveFromIndexedDb('main');
    if (uidToClear) {
      localStorage.removeItem(getUidSaveStorageKey(uidToClear));
      void deleteSaveFromIndexedDb(`uid_${uidToClear}`);
    }
  } catch {
    // Ignore
  }
}

/**
 * Isolates UID-owned progress on explicit Google sign-out:
 * archives the user's save under `raw_city_save_uid_v1_<uid>` + IndexedDB, then
 * clears active global session keys belonging to that UID so the signed-out
 * menu does not expose that Google account's cloud save, while preserving
 * everything for instant restoration on re-sign-in or another device.
 */
export function clearActiveSessionIfBelongsToUid(uid: string): SaveData | null {
  if (!isFirebaseUid(uid)) return readSaveFromKey(SAVE_KEY);
  try {
    const current = readSaveFromKey(SAVE_KEY);
    if (current && current.playerId === uid) {
      if (hasRealProgress(current)) {
        localStorage.setItem(getUidSaveStorageKey(uid), JSON.stringify(current));
        localStorage.setItem(getUidBackupStorageKey(uid), JSON.stringify(current));
        void mirrorSaveToIndexedDb(`uid_${uid}`, current);
        void mirrorSaveToIndexedDb(`uid_backup_${uid}`, current);
        archiveHealthyCheckpoint(current, false);
      }
      localStorage.removeItem(SAVE_KEY);
    }
    const backup = readSaveFromKey(SAVE_BACKUP_KEY);
    if (backup && backup.playerId === uid) {
      if (hasRealProgress(backup)) {
        localStorage.setItem(getUidBackupStorageKey(uid), JSON.stringify(backup));
        void mirrorSaveToIndexedDb(`uid_backup_${uid}`, backup);
      }
      localStorage.removeItem(SAVE_BACKUP_KEY);
    }
    const checkpoint = readSaveFromKey(SAVE_HEALTHY_CHECKPOINT_KEY);
    if (checkpoint && checkpoint.playerId === uid) {
      if (hasRealProgress(checkpoint)) {
        localStorage.setItem(getUidHealthyCheckpointStorageKey(uid), JSON.stringify(checkpoint));
        void mirrorSaveToIndexedDb(`uid_healthy_checkpoint_${uid}`, checkpoint);
      }
      localStorage.removeItem(SAVE_HEALTHY_CHECKPOINT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  const remaining = readSaveFromKey(SAVE_KEY);
  return remaining && remaining.playerId !== uid ? remaining : null;
}

const VISITOR_ID_KEY = 'raw_city_visitor_id_v1';

export function getOrCreateStableLocalPlayerId(): string {
  try {
    const existing = localStorage.getItem(STABLE_PLAYER_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,128}$/.test(existing)) return existing;

    // Migrate existing visitor ID if present so returning players keep one consistent ID
    const legacyVisitor = localStorage.getItem(VISITOR_ID_KEY);
    if (legacyVisitor && /^[a-zA-Z0-9_-]{6,64}$/.test(legacyVisitor)) {
      localStorage.setItem(STABLE_PLAYER_ID_KEY, legacyVisitor);
      return legacyVisitor;
    }

    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        : `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    const created = `plr_${randomPart}`;
    localStorage.setItem(STABLE_PLAYER_ID_KEY, created);
    localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return `plr_${Date.now().toString(36)}`;
  }
}

export function getOrCreateVisitorClientId(): string {
  return getOrCreateStableLocalPlayerId();
}

export function normalizePrivateSave(parsed: Partial<SaveData> | null | undefined): SaveData | null {
  return normalizeSaveData(parsed);
}

export function loadPrivateSaveData(mapId: string, playerKey: string): SaveData | null {
  const key = `raw_city_private_v1_${mapId}_${playerKey}`;
  return readSaveFromKey(key);
}

export function persistPrivateSaveData(
  mapId: string,
  playerKey: string,
  data: SaveData,
  options?: { allowOverwriteWithDefault?: boolean },
): boolean {
  const normalized = normalizeSaveData(data);
  if (!normalized) return false;
  try {
    const key = `raw_city_private_v1_${mapId}_${playerKey}`;
    const current = readSaveFromKey(key);
    if (
      current &&
      hasRealProgress(current) &&
      isUntouchedDefaultSave(normalized) &&
      !options?.allowOverwriteWithDefault
    ) {
      return false;
    }
    const toStore: SaveData = {
      ...normalized,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(key, JSON.stringify(toStore));
    void mirrorSaveToIndexedDb(`private_${mapId}_${playerKey}`, toStore);
    return true;
  } catch {
    return false;
  }
}

export interface PortableSaveBackupEnvelope {
  format: 'raw-city-save-backup';
  schemaVersion: number;
  exportedAt: number;
  playerId: string;
  save: SaveData;
}

export function serializeSaveBackup(save: SaveData, playerId: string): string {
  const normalized = normalizeSaveData(save) ?? createFreshSave();
  const envelope: PortableSaveBackupEnvelope = {
    format: 'raw-city-save-backup',
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    exportedAt: Date.now(),
    playerId,
    save: normalized,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseAndMigrateSaveBackup(
  rawText: string,
): { ok: true; save: SaveData; fromLegacy: boolean } | { ok: false; errorAr: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, errorAr: 'ملف النسخة الاحتياطية فارغ.' };
  }
  if (trimmed.length > 2 * 1024 * 1024) {
    return { ok: false, errorAr: 'حجم ملف النسخة الاحتياطية كبير جداً.' };
  }
  try {
    const parsed = JSON.parse(trimmed) as Partial<PortableSaveBackupEnvelope> & Partial<SaveData>;
    const inner =
      parsed && parsed.format === 'raw-city-save-backup' && parsed.save && typeof parsed.save === 'object'
        ? parsed.save
        : parsed;
    const rawVer = typeof inner.version === 'number' ? inner.version : 1;
    const migrated = normalizeSaveData(inner, {
      markMigratedFromLegacy: rawVer < CURRENT_SAVE_SCHEMA_VERSION,
    });
    if (!migrated) {
      return { ok: false, errorAr: 'تنسيق ملف الحفظ غير صالح أو لا يحتوي على بيانات لاعب.' };
    }
    return {
      ok: true,
      save: migrated,
      fromLegacy: rawVer < CURRENT_SAVE_SCHEMA_VERSION,
    };
  } catch {
    return { ok: false, errorAr: 'تعذر قراءة الملف. تأكد أنه ملف JSON صحيح من مدينة كيرو.' };
  }
}

export function applyRedeemRewardToSaveData(
  inputSave: SaveData | null | undefined,
  entry: RedeemCodeHistoryEntry,
): { save: SaveData; applied: boolean } {
  const base = normalizeSaveData(inputSave) ?? createFreshSave();
  const redeemState = normalizeRedeemState(base.redeemState);
  const normalizedCode = entry.code.trim().toUpperCase();

  if (redeemState.redeemedCodes.includes(normalizedCode)) {
    return { save: base, applied: false };
  }

  const nowMs = Date.now();
  const reward = entry.reward;
  const nextInventory = base.inventory.map((it) => ({
    ...it,
    stats: { ...it.stats },
    specialAbility: it.specialAbility ? { ...it.specialAbility } : null,
  }));
  const nextShadows = (base.shadows ?? []).map((s) => ({ ...s }));
  const nextSummonedIds = [...(base.summonedShadowIds ?? [])];
  let nextEquippedShadowId = base.equippedShadowId ?? null;
  let nextCoins = base.coins + Math.max(0, Math.floor(reward.coins ?? 0));
  let nextShards = (base.shadowShards ?? 0) + Math.max(0, Math.floor(reward.shadowShards ?? 0));
  let nextCoinsBoost2xSec = base.coinsBoost2xRemainingSec ?? 0;
  let nextXpBoost2xSec = base.xpBoost2xRemainingSec ?? 0;
  const nextOwnedHouses = new Set<HouseId>(base.ownedHouses ?? []);
  let nextActiveHomeId: ActiveHomeId = base.activeHomeId ?? 'default';

  if (typeof reward.coinsBoost2xSec === 'number' && reward.coinsBoost2xSec > 0) {
    nextCoinsBoost2xSec = Math.min(86_400, nextCoinsBoost2xSec + Math.floor(reward.coinsBoost2xSec));
  }
  if (typeof reward.xpBoost2xSec === 'number' && reward.xpBoost2xSec > 0) {
    nextXpBoost2xSec = Math.min(86_400, nextXpBoost2xSec + Math.floor(reward.xpBoost2xSec));
  }
  if (typeof reward.luckBoost2xSec === 'number' && reward.luckBoost2xSec > 0) {
    redeemState.luckBoost2xRemainingSec = Math.min(
      86_400,
      redeemState.luckBoost2xRemainingSec + Math.floor(reward.luckBoost2xSec),
    );
  }
  if (typeof reward.powerBoost50Sec === 'number' && reward.powerBoost50Sec > 0) {
    redeemState.powerBoost50RemainingSec = Math.min(
      86_400,
      redeemState.powerBoost50RemainingSec + Math.floor(reward.powerBoost50Sec),
    );
  }
  if (typeof reward.damageBoost25Sec === 'number' && reward.damageBoost25Sec > 0) {
    redeemState.damageBoost25RemainingSec = Math.min(
      86_400,
      redeemState.damageBoost25RemainingSec + Math.floor(reward.damageBoost25Sec),
    );
  }
  if (typeof reward.lifelongCoinBonusPct === 'number' && reward.lifelongCoinBonusPct > 0) {
    redeemState.lifelongCoinBonusPct = Math.min(
      500,
      redeemState.lifelongCoinBonusPct + Math.floor(reward.lifelongCoinBonusPct),
    );
  }

  if (Array.isArray(reward.items)) {
    for (const grantItem of reward.items) {
      const tpl = ITEM_CATALOG[grantItem.itemId];
      if (!tpl) continue;
      const qty = Math.max(1, Math.floor(grantItem.quantity || 1));
      nextInventory.push(
        normalizeSavedItem({
          ...tpl,
          stats: { ...tpl.stats },
          specialAbility: tpl.specialAbility ? { ...tpl.specialAbility } : null,
          quantity: qty,
        }),
      );
    }
  }

  if (reward.houseId === 'master-house') {
    nextOwnedHouses.add('master-house');
    if (nextActiveHomeId === 'default') {
      nextActiveHomeId = 'master-house';
    }
  }

  if (
    typeof reward.temporaryInfinitySec === 'number' &&
    reward.temporaryInfinitySec > 0 &&
    !base.infinityAbilityUnlocked
  ) {
    const baseMs = Math.max(nowMs, redeemState.temporaryInfinityExpiresAtMs || 0);
    redeemState.temporaryInfinityExpiresAtMs = baseMs + Math.floor(reward.temporaryInfinitySec) * 1000;
  }

  if (
    typeof reward.temporaryGojoOutfitSec === 'number' &&
    reward.temporaryGojoOutfitSec > 0 &&
    !base.infinityAbilityUnlocked &&
    (base.gojoClearCount ?? 0) <= 0
  ) {
    const alreadyHadOutfit = nextInventory.some((it) => it.id === GOJO_OUTFIT_ID);
    const hasTempTimer = redeemState.temporaryGojoOutfitExpiresAtMs > nowMs;
    if (!alreadyHadOutfit || hasTempTimer) {
      const baseMs = Math.max(nowMs, redeemState.temporaryGojoOutfitExpiresAtMs || 0);
      redeemState.temporaryGojoOutfitExpiresAtMs =
        baseMs + Math.floor(reward.temporaryGojoOutfitSec) * 1000;
      if (!alreadyHadOutfit) {
        nextInventory.unshift(
          normalizeSavedItem({
            ...GOJO_OUTFIT_ITEM,
            stats: { ...GOJO_OUTFIT_ITEM.stats },
            specialAbility: GOJO_OUTFIT_ITEM.specialAbility
              ? { ...GOJO_OUTFIT_ITEM.specialAbility }
              : null,
            quantity: 1,
          }),
        );
      }
    }
  }

  if (reward.shadowGrant) {
    const grant = reward.shadowGrant;
    let grantedShadow: ShadowCompanion;

    if (grant.templateKey === 'toji') {
      const existingIdx = nextShadows.findIndex(
        (s) => s.id === TOJI_SHADOW_ID || s.sourceEnemyId === TOJI_BOSS_SOURCE_ID,
      );
      if (existingIdx !== -1) {
        const existing = nextShadows[existingIdx];
        existing.level = Math.min(TOJI_SHADOW_MAX_LEVEL, (existing.level || 1) + 2);
        existing.attackPower = Math.max(
          existing.attackPower,
          TOJI_SHADOW_BASE_ATTACK + (existing.level - 1) * TOJI_SHADOW_LEVEL_ATTACK_BONUS,
        );
        existing.powerMultiplier = Math.min(
          MAX_SHADOW_POWER_MULTIPLIER,
          Math.max(2, (existing.powerMultiplier ?? 1) + 1),
        );
        existing.hp = existing.maxHp;
        grantedShadow = existing;
      } else {
        grantedShadow = {
          id: TOJI_SHADOW_ID,
          sourceEnemyId: TOJI_BOSS_SOURCE_ID,
          nameEn: 'TOJI SHADOW',
          nameAr: 'ظل توجي (TOJI SHADOW)',
          roleAr: 'صياد اللعنات السريع · الرمح المقلوب والوميض القرمزي (قابل للتطوير)',
          rank: 'K',
          rankAr: 'الرتبة K · صياد اللعنات',
          kind: 'extracted',
          isBossShadow: true,
          attackPower: TOJI_SHADOW_BASE_ATTACK,
          hp: TOJI_SHADOW_MAX_HP,
          maxHp: TOJI_SHADOW_MAX_HP,
          level: 1,
          extractedAt: nowMs,
          accentHex: 0xe11d48,
          abilities: [
            `وميض الرمح المقلوب السريع (${TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
            `قابل للتطوير حتى المستوى +10 (+${TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
            'هجمة الوميض والطلقة القاضية كل ثالث ضربة',
          ],
        };
        nextShadows.push(grantedShadow);
        nextEquippedShadowId = grantedShadow.id;
        const maxActive = getMaxActiveShadowsForLevel(base.level ?? 1);
        if (!nextSummonedIds.includes(grantedShadow.id) && nextSummonedIds.length < maxActive) {
          nextSummonedIds.push(grantedShadow.id);
        }
      }
    } else {
      const isTitanSss = grant.templateKey === 'attack_titan_sss';
      const sourcePoolByS: readonly string[] = ['enemy-citadel-1', 'enemy-modern-1', 'enemy-hama-1'];
      const sourceEnemyId = isTitanSss
        ? VARKON_BOSS_SOURCE_ID
        : grant.rank === 'SSS'
          ? GIANT_MAIN_SOURCE_ID
          : grant.rank === 'SS'
            ? GIANT_SMALL_SOURCE_ID
            : sourcePoolByS[Math.abs(grant.variantIndex) % sourcePoolByS.length];
      let uniqueId =
        grant.shadowId || `redeem-${grant.rank.toLowerCase()}-${nowMs.toString(36)}`;
      while (nextShadows.some((s) => s.id === uniqueId)) {
        uniqueId = `${uniqueId}-${Math.floor(Math.random() * 1000)}`;
      }
      grantedShadow = {
        id: uniqueId,
        sourceEnemyId,
        nameEn: grant.nameEn,
        nameAr: grant.nameAr,
        roleAr: isTitanSss
          ? 'العملاق المهاجم المطلق رتبة SSS · ضرر هائل 100,000 للضربة'
          : `ظل مستدعى من رتبة ${grant.rank}`,
        rank: grant.rank,
        rankAr: SHADOW_RANK_LABELS[grant.rank] ?? `رتبة ${grant.rank}`,
        kind: isTitanSss ? 'extracted' : 's-combat',
        isBossShadow: isTitanSss,
        attackPower: Math.max(100, Math.round(grant.attackPower)),
        hp: Math.max(1000, Math.round(grant.hp)),
        maxHp: Math.max(1000, Math.round(grant.hp)),
        level: 1,
        extractedAt: nowMs,
        accentHex: isTitanSss
          ? 0xa855f7
          : grant.rank === 'SSS'
            ? 0xf43f5e
            : grant.rank === 'SS'
              ? 0x9333ea
              : 0x38bdf8,
        abilities: isTitanSss
          ? [
              'سحق العملاق المهاجم SSS (100,000 ضرر أساسي للضربة)',
              'هالة ظل ملكية متوهجة وقدرة تحمل عالية',
            ]
          : [`هجمات ظل رتبة ${grant.rank} بقوة ${grant.attackPower.toLocaleString('en-US')}`],
      };
      nextShadows.push(grantedShadow);
      if (!nextEquippedShadowId) {
        nextEquippedShadowId = grantedShadow.id;
      }
      const maxActive = getMaxActiveShadowsForLevel(base.level ?? 1);
      if (!nextSummonedIds.includes(grantedShadow.id) && nextSummonedIds.length < maxActive) {
        nextSummonedIds.push(grantedShadow.id);
      }
    }

    const effectiveDmg = Math.round(
      grantedShadow.attackPower * Math.max(1, grantedShadow.powerMultiplier ?? 1),
    );
    const sellPrice = SHADOW_SELL_VALUES_BY_RANK[grantedShadow.rank] ?? 500;
    nextInventory.push({
      id: grantedShadow.id,
      name: grantedShadow.nameEn,
      nameAr: grantedShadow.nameAr,
      rarity: 'Legendary',
      rarityAr: grantedShadow.rankAr,
      category: 'other',
      description: grantedShadow.roleAr,
      descriptionAr: `ظل (${grantedShadow.rankAr}) · ضرر أساسي ${grantedShadow.attackPower.toLocaleString('en-US')} — محفوظ في الحقيبة وقائمة الظلال.`,
      sellPrice,
      quantity: 1,
      stats: { damage: effectiveDmg, weightKg: 0 },
      specialAbility: null,
      ...(grantedShadow.powerMultiplier && grantedShadow.powerMultiplier > 1
        ? { powerMultiplier: grantedShadow.powerMultiplier }
        : {}),
    });
  }

  redeemState.redeemedCodes = [...redeemState.redeemedCodes, normalizedCode].slice(0, 64);
  redeemState.redeemHistory = [
    entry,
    ...(redeemState.redeemHistory ?? []).filter((h) => h.code !== normalizedCode),
  ].slice(0, 64);

  const dedupedInv = deduplicateInventoryItems(nextInventory);
  const nextSave: SaveData = {
    ...base,
    coins: Math.max(0, nextCoins),
    shadowShards: Math.max(0, nextShards),
    coinsBoost2xRemainingSec: nextCoinsBoost2xSec,
    xpBoost2xRemainingSec: nextXpBoost2xSec,
    inventory: dedupedInv,
    shadows: deduplicateShadows(nextShadows),
    summonedShadowIds: Array.from(new Set(nextSummonedIds)),
    equippedShadowId: nextEquippedShadowId,
    ownedHouses: Array.from(nextOwnedHouses),
    activeHomeId: nextActiveHomeId,
    redeemState,
    lastSavedAt: nowMs,
  };

  return {
    save: normalizeSaveData(nextSave) ?? nextSave,
    applied: true,
  };
}



