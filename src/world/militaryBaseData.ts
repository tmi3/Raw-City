import {
  MilitaryBaseSaveState,
  MilitaryBuildingHealthState,
  MilitaryBuildingId,
  MilitaryDefenseSystemId,
  MilitaryDefenseSystemSpec,
  MilitaryDepotInventory,
  MilitaryEventLogEntry,
  MilitaryGearId,
  MilitaryGearSpec,
  MilitaryMissileId,
  MilitaryMissileSpec,
  MilitaryPostId,
  MilitaryRank,
  MilitaryShadowAssignment,
  MilitarySoldierState,
  MilitaryTargetRegionId,
  MilitaryTargetRegionState,
  MilitaryWeaponId,
  MilitaryWeaponSpec,
} from '../types/game';

export const MILITARY_BASE_BOUNDS = {
  minX: 18,
  maxX: 66,
  minZ: 72,
  maxZ: 114,
} as const;

export const MILITARY_BASE_CENTER = {
  x: (MILITARY_BASE_BOUNDS.minX + MILITARY_BASE_BOUNDS.maxX) * 0.5, // 42
  z: (MILITARY_BASE_BOUNDS.minZ + MILITARY_BASE_BOUNDS.maxZ) * 0.5, // 93
} as const;

export const MILITARY_BASE_GATE_POS = {
  x: MILITARY_BASE_BOUNDS.minX, // 18
  z: 92,
  outsideSpawnX: 13.5,
  outsideSpawnZ: 92,
  insideSpawnX: 23.5,
  insideSpawnZ: 92,
} as const;

export const MILITARY_BASE_BEACON_WORLD = {
  x: 58,
  y: 13.5,
  z: 88,
} as const;

export const MILITARY_COMMAND_ROOM_POS = {
  x: 58.2,
  y: 0.25,
  z: 88,
  minX: 52.5,
  maxX: 64.5,
  minZ: 76.5,
  maxZ: 99.5,
} as const;

export const MILITARY_ARMORY_TERMINAL_POS = {
  x: 34.5,
  y: 0.15,
  z: 100.5,
} as const;

export const MILITARY_TRAINING_YARD_POS = {
  x: 33,
  y: 0.15,
  z: 81.5,
} as const;

export const MILITARY_SILO_POSITIONS = [
  { x: 25.5, y: 0.6, z: 106.5 },
  { x: 33.0, y: 0.6, z: 106.5 },
  { x: 40.5, y: 0.6, z: 106.5 },
] as const;

export const MILITARY_POST_ANCHORS: Record<
  MilitaryPostId,
  { id: MilitaryPostId; nameAr: string; x: number; y: number; z: number }
> = {
  gate: { id: 'gate', nameAr: 'بوابة الحراسة الرئيسية', x: 20.6, y: 0.1, z: 92 },
  watchtower_nw: { id: 'watchtower_nw', nameAr: 'برج المراقبة الشمالي الغربي', x: 20.2, y: 6.1, z: 74.2 },
  watchtower_ne: { id: 'watchtower_ne', nameAr: 'برج المراقبة الشمالي الشرقي', x: 63.8, y: 6.1, z: 74.2 },
  watchtower_sw: { id: 'watchtower_sw', nameAr: 'برج المراقبة الجنوبي الغربي', x: 20.2, y: 6.1, z: 111.8 },
  watchtower_se: { id: 'watchtower_se', nameAr: 'برج المراقبة الجنوبي الشرقي', x: 63.8, y: 6.1, z: 111.8 },
  training_yard: { id: 'training_yard', nameAr: 'ساحة التدريب العسكري', x: 33, y: 0.1, z: 81.5 },
  command_hq: { id: 'command_hq', nameAr: 'مجمع الثكنات وغرفة القيادة', x: 47.2, y: 0.1, z: 88 },
  patrol: { id: 'patrol', nameAr: 'دورية الساحة والأسوار', x: 38, y: 0.1, z: 92 },
  armory: { id: 'armory', nameAr: 'مستودع الذخيرة والصواريخ', x: 33, y: 0.1, z: 101.5 },
};

export const MILITARY_RANK_TABLE: ReadonlyArray<{
  rank: MilitaryRank;
  nameAr: string;
  minLevel: number;
  powerMultiplier: number;
  hpBonus: number;
  color: string;
}> = [
  { rank: 'recruit', nameAr: 'مجند', minLevel: 1, powerMultiplier: 1.0, hpBonus: 0, color: '#94a3b8' },
  { rank: 'corporal', nameAr: 'عريف', minLevel: 3, powerMultiplier: 1.25, hpBonus: 60, color: '#38bdf8' },
  { rank: 'sergeant', nameAr: 'رقيب', minLevel: 6, powerMultiplier: 1.55, hpBonus: 140, color: '#34d399' },
  { rank: 'lieutenant', nameAr: 'ملازم', minLevel: 10, powerMultiplier: 1.95, hpBonus: 260, color: '#fbbf24' },
  { rank: 'captain', nameAr: 'نقيب', minLevel: 15, powerMultiplier: 2.45, hpBonus: 420, color: '#f97316' },
  { rank: 'major', nameAr: 'رائد', minLevel: 21, powerMultiplier: 3.05, hpBonus: 620, color: '#e879f9' },
  { rank: 'colonel', nameAr: 'عقيد', minLevel: 28, powerMultiplier: 3.8, hpBonus: 880, color: '#f43f5e' },
  { rank: 'general', nameAr: 'لواء', minLevel: 36, powerMultiplier: 4.8, hpBonus: 1200, color: '#fde047' },
];

export function getMilitaryRankSpec(rank: MilitaryRank) {
  return MILITARY_RANK_TABLE.find((r) => r.rank === rank) ?? MILITARY_RANK_TABLE[0];
}

export function resolveMilitaryRankForLevel(level: number): MilitaryRank {
  let matched: MilitaryRank = 'recruit';
  for (const row of MILITARY_RANK_TABLE) {
    if (level >= row.minLevel) matched = row.rank;
  }
  return matched;
}

export function getSoldierXpForNextLevel(level: number): number {
  return Math.round(90 + level * 45 + Math.pow(level, 1.35) * 18);
}

export const MILITARY_WEAPONS_CATALOG: Record<MilitaryWeaponId, MilitaryWeaponSpec> = {
  'carbine-mk1': {
    id: 'carbine-mk1',
    nameAr: 'بندقية كاربين تكتيكية MK-1',
    descriptionAr: 'سلاح قياسي دقيق لتسليح المجندين والدوريات.',
    price: 450,
    attackBonus: 34,
    range: 28,
    fireRateSec: 1.05,
    accentHex: 0x94a3b8,
  },
  'pulse-rifle': {
    id: 'pulse-rifle',
    nameAr: 'بندقية نبض كهرومغناطيسي',
    descriptionAr: 'مقذوفات طاقة مركزة تخترق دروع المهاجمين.',
    price: 1150,
    attackBonus: 62,
    range: 34,
    fireRateSec: 0.85,
    accentHex: 0x38bdf8,
  },
  'heavy-railgun': {
    id: 'heavy-railgun',
    nameAr: 'مدفع السكة الحديدية المحمول',
    descriptionAr: 'سلاح قنص عسكري بعيد المدى لإسقاط الوحوش المدرعة.',
    price: 2400,
    attackBonus: 112,
    range: 44,
    fireRateSec: 1.25,
    accentHex: 0xf59e0b,
  },
  'plasma-lance': {
    id: 'plasma-lance',
    nameAr: 'رمح البلازما الاستراتيجي',
    descriptionAr: 'أرقى سلاح مشاة ناري يضاعف قوة وحدات النخبة.',
    price: 4200,
    attackBonus: 175,
    range: 48,
    fireRateSec: 0.78,
    accentHex: 0xf43f5e,
  },
};

export const MILITARY_GEAR_CATALOG: Record<MilitaryGearId, MilitaryGearSpec> = {
  'kevlar-vest': {
    id: 'kevlar-vest',
    nameAr: 'درع كيفلار الميداني',
    descriptionAr: 'سترة واقية قياسية وخوذة اتصالات للجنود.',
    price: 350,
    hpBonus: 140,
    defenseBonus: 14,
    accentHex: 0x4b5563,
  },
  'tactical-rig': {
    id: 'tactical-rig',
    nameAr: 'عدة قتالية تكتيكية متكاملة',
    descriptionAr: 'درع مركب وحزام ذخيرة يعزز الصمود والقتال.',
    price: 950,
    hpBonus: 310,
    defenseBonus: 28,
    accentHex: 0x0ea5e9,
  },
  'titan-exo': {
    id: 'titan-exo',
    nameAr: 'هيكل تايتان القتالي المدرع',
    descriptionAr: 'بدلة هجومية ثقيلة مقاومة للانفجارات والوحوش.',
    price: 2100,
    hpBonus: 620,
    defenseBonus: 52,
    accentHex: 0xf59e0b,
  },
};

export const MILITARY_MISSILES_CATALOG: Record<MilitaryMissileId, MilitaryMissileSpec> = {
  'viper-tac': {
    id: 'viper-tac',
    nameAr: 'صاروخ فايبر التكتيكي',
    descriptionAr: 'صاروخ أرض-أرض سريع لضرب التجمعات المعادية والمدن المستهدفة.',
    category: 'offensive',
    price: 600,
    damage: 950,
    blastRadius: 11,
    warheads: 1,
    accentHex: 0xf97316,
    flightDurationSec: 2.1,
  },
  'bunker-buster': {
    id: 'bunker-buster',
    nameAr: 'قذيفة اختراق التحصينات الثقيلة',
    descriptionAr: 'رأس حربي خارق يدمر الأسوار والتحصينات ويهز المباني بقوة.',
    category: 'offensive',
    price: 1450,
    damage: 2400,
    blastRadius: 15,
    warheads: 1,
    accentHex: 0xef4444,
    flightDurationSec: 2.4,
  },
  'iron-interceptor': {
    id: 'iron-interceptor',
    nameAr: 'صاروخ الاعتراض الجوي (القبة الحديدية)',
    descriptionAr: 'مخصص للدفاع التلقائي وإسقاط قذائف ومغيري الحدود فوراً.',
    category: 'interceptor',
    price: 420,
    damage: 780,
    blastRadius: 9.5,
    warheads: 1,
    accentHex: 0x38bdf8,
    flightDurationSec: 1.3,
  },
  'plasma-swarm': {
    id: 'plasma-swarm',
    nameAr: 'وابل صواريخ البلازما العنقودية (×3)',
    descriptionAr: 'إطلاق ثلاثي متزامن يشعل منطقة واسعة بموجات نارية متتابعة.',
    category: 'offensive',
    price: 2600,
    damage: 1450,
    blastRadius: 12,
    warheads: 3,
    accentHex: 0xe879f9,
    flightDurationSec: 2.3,
  },
  'astral-orbital': {
    id: 'astral-orbital',
    nameAr: 'القذيفة المدارية الاستراتيجية',
    descriptionAr: 'أقوى قذيفة خيالية بموجة صدمة سينمائية ساحقة ودمار شامل للهدف.',
    category: 'orbital',
    price: 5200,
    damage: 6200,
    blastRadius: 22,
    warheads: 1,
    accentHex: 0xfacc15,
    flightDurationSec: 2.8,
  },
};

export const MILITARY_DEFENSE_SYSTEMS_CATALOG: Record<
  MilitaryDefenseSystemId,
  MilitaryDefenseSystemSpec
> = {
  'auto-turret-mk1': {
    id: 'auto-turret-mk1',
    nameAr: 'بطارية مدفعية أبراج آلية',
    descriptionAr: 'تزيد سرعة واستجابة أبراج المراقبة الآلية (+25 شحنة قتالية).',
    price: 900,
    maxCharges: 25,
    firepower: 160,
    accentHex: 0x38bdf8,
  },
  'sam-interceptor': {
    id: 'sam-interceptor',
    nameAr: 'منظومة دفاع صاروخي ذكية',
    descriptionAr: 'ترصد التهديدات المحيطة وتطلق اعتراضاً فورياً (+16 شحنة).',
    price: 1600,
    maxCharges: 16,
    firepower: 420,
    accentHex: 0x22d3ee,
  },
  'aegis-shield-grid': {
    id: 'aegis-shield-grid',
    nameAr: 'شبكة درع القاعدة والمباني',
    descriptionAr: 'تمتص 60% من أضرار القصف على القاعدة والمدينة (+12 شحنة حماية).',
    price: 2200,
    maxCharges: 12,
    firepower: 600,
    accentHex: 0x10b981,
  },
};

export const DEFAULT_MILITARY_BUILDINGS: ReadonlyArray<{
  id: MilitaryBuildingId;
  nameAr: string;
  zone: 'base' | 'city';
  maxHp: number;
  x: number;
  z: number;
  repairCostPer100Hp: number;
}> = [
  { id: 'base-hq-barracks', nameAr: 'مجمع القيادة والثكنات', zone: 'base', maxHp: 3500, x: 55, z: 88, repairCostPer100Hp: 40 },
  { id: 'base-armory-silos', nameAr: 'مستودع الذخيرة ومنصات الصواريخ', zone: 'base', maxHp: 3200, x: 33, z: 105, repairCostPer100Hp: 42 },
  { id: 'base-perimeter-walls', nameAr: 'أسوار القاعدة والبوابة المدرعة', zone: 'base', maxHp: 4500, x: 18, z: 92, repairCostPer100Hp: 35 },
  { id: 'base-watchtowers', nameAr: 'أبراج المراقبة الأربعة', zone: 'base', maxHp: 2800, x: 42, z: 74, repairCostPer100Hp: 38 },
  { id: 'city-al-yasmin', nameAr: 'حي باب السلام وساحة الياسمين', zone: 'city', maxHp: 4000, x: 0, z: 10, repairCostPer100Hp: 32 },
  { id: 'city-souq-harir', nameAr: 'سوق الحرير التجاري', zone: 'city', maxHp: 3400, x: -38, z: 14, repairCostPer100Hp: 32 },
  { id: 'city-citadel', nameAr: 'مرتفعات قلعة حلب', zone: 'city', maxHp: 4600, x: -62, z: -50, repairCostPer100Hp: 36 },
  { id: 'city-jalaa', nameAr: 'أبراج جادة الجلاء الحديثة', zone: 'city', maxHp: 3800, x: 25, z: -46, repairCostPer100Hp: 34 },
];

export const DEFAULT_MILITARY_TARGETS: ReadonlyArray<{
  id: MilitaryTargetRegionId;
  nameAr: string;
  subtitleAr: string;
  distanceKm: number;
  maxHp: number;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  threatRating: number;
  mapX: number;
  mapY: number;
  worldDirX: number;
  worldDirZ: number;
}> = [
  {
    id: 'frontier-raiders',
    nameAr: 'معسكر طليعة المغيرين',
    subtitleAr: 'قطاع التهديد القريب جنوب شرق الحدود',
    distanceKm: 4.5,
    maxHp: 3200,
    threatLevel: 'medium',
    threatRating: 35,
    mapX: 28,
    mapY: 74,
    worldDirX: 0.72,
    worldDirZ: 0.69,
  },
  {
    id: 'crimson-outpost',
    nameAr: 'ثكنة الهاوية القرمزية المتقدمة',
    subtitleAr: 'نقطة إمداد معادية غرب الهضبة',
    distanceKm: 11.2,
    maxHp: 5600,
    threatLevel: 'high',
    threatRating: 62,
    mapX: 16,
    mapY: 34,
    worldDirX: -0.84,
    worldDirZ: -0.54,
  },
  {
    id: 'obsidian-fortress',
    nameAr: 'قلعة الأوبسيديان الشمالية',
    subtitleAr: 'تحصين مدفعي يطلق قصفاً بعيد المدى',
    distanceKm: 18.8,
    maxHp: 8400,
    threatLevel: 'high',
    threatRating: 78,
    mapX: 54,
    mapY: 18,
    worldDirX: 0.25,
    worldDirZ: -0.97,
  },
  {
    id: 'shadow-citadel',
    nameAr: 'مدينة الظلال المحصّنة',
    subtitleAr: 'مركز قيادة عسكري متكامل في قطاع الشرق',
    distanceKm: 26.4,
    maxHp: 12000,
    threatLevel: 'critical',
    threatRating: 92,
    mapX: 84,
    mapY: 42,
    worldDirX: 0.96,
    worldDirZ: -0.28,
  },
  {
    id: 'city-conquest-bastion',
    nameAr: 'تحصينات بوابة CITY CONQUEST',
    subtitleAr: 'قصف تكتيكي لدعم حصار المملكة الجنوبية',
    distanceKm: 1.8,
    maxHp: 9500,
    threatLevel: 'critical',
    threatRating: 85,
    mapX: 52,
    mapY: 84,
    worldDirX: -0.45,
    worldDirZ: 0.89,
  },
];

export function createDefaultDepotInventory(): MilitaryDepotInventory {
  return {
    weapons: {
      'carbine-mk1': 4,
      'pulse-rifle': 2,
      'heavy-railgun': 0,
      'plasma-lance': 0,
    },
    gear: {
      'kevlar-vest': 4,
      'tactical-rig': 2,
      'titan-exo': 0,
    },
    missiles: {
      'viper-tac': 4,
      'bunker-buster': 2,
      'iron-interceptor': 5,
      'plasma-swarm': 1,
      'astral-orbital': 0,
    },
    defenses: {
      'auto-turret-mk1': 16,
      'sam-interceptor': 8,
      'aegis-shield-grid': 6,
    },
  };
}

export function createDefaultMilitaryBuildings(): MilitaryBuildingHealthState[] {
  return DEFAULT_MILITARY_BUILDINGS.map((b) => ({
    id: b.id,
    nameAr: b.nameAr,
    zone: b.zone,
    hp: b.maxHp,
    maxHp: b.maxHp,
    collapsed: false,
    x: b.x,
    z: b.z,
    repairCostPer100Hp: b.repairCostPer100Hp,
  }));
}

export function createDefaultMilitaryTargets(): MilitaryTargetRegionState[] {
  return DEFAULT_MILITARY_TARGETS.map((t) => ({
    id: t.id,
    nameAr: t.nameAr,
    subtitleAr: t.subtitleAr,
    distanceKm: t.distanceKm,
    hp: t.maxHp,
    maxHp: t.maxHp,
    threatLevel: t.threatLevel,
    threatRating: t.threatRating,
    mapX: t.mapX,
    mapY: t.mapY,
    worldDirX: t.worldDirX,
    worldDirZ: t.worldDirZ,
    strikesReceived: 0,
    counterAttackCooldownSec: 0,
    neutralizedUntilMs: 0,
  }));
}

export function createDefaultMilitaryBaseState(nowMs = Date.now()): MilitaryBaseSaveState {
  const initialSoldier: MilitarySoldierState = {
    id: 'soldier-vanguard-1',
    recruitedCitizenId: 'npc-garrison-founder',
    nameAr: 'الرائد طارق المنصور',
    originDistrictAr: 'باب السلام وساحة الياسمين',
    level: 4,
    xp: 40,
    rank: 'corporal',
    hp: 360,
    maxHp: 360,
    weaponId: 'carbine-mk1',
    gearId: 'kevlar-vest',
    post: 'gate',
    kills: 0,
    missionsCount: 0,
    enlistedAtMs: nowMs,
    lastTrainedAtMs: nowMs,
    alive: true,
  };

  return {
    baseLevel: 1,
    gateLocked: false,
    autoDefenseEnabled: true,
    autoInterceptMissiles: true,
    trainingDrillLevel: 1,
    alarmActive: false,
    alarmReasonAr: null,
    alarmExpiresAtMs: 0,
    evacuationActive: false,
    lastSimulationAtMs: nowMs,
    totalSpentCoins: 0,
    totalMissilesFired: 0,
    totalEnemiesNeutralized: 0,
    totalSoldiersLost: 0,
    totalGearLostValue: 0,
    depot: createDefaultDepotInventory(),
    soldiers: [initialSoldier],
    shadowAssignments: [],
    buildings: createDefaultMilitaryBuildings(),
    targets: createDefaultMilitaryTargets(),
    selectedTargetId: 'frontier-raiders',
    selectedMissileId: 'viper-tac',
    eventSeq: 2,
    logs: [
      {
        id: 'mil-init-1',
        seq: 1,
        timestampMs: nowMs,
        clockLabel: '00:00',
        category: 'equip',
        titleAr: 'تأسيس القاعدة العسكرية',
        detailAr: 'تم تجهيز المستودع الابتدائي وغرفة القيادة وتمركز الرائد طارق عند البوابة.',
      },
    ],
  };
}

export function normalizeMilitaryBaseState(
  raw?: Partial<MilitaryBaseSaveState> | null,
): MilitaryBaseSaveState {
  const now = Date.now();
  const base = createDefaultMilitaryBaseState(now);
  if (!raw || typeof raw !== 'object') return base;

  const num = (val: unknown, fallback: number, min = 0, max = 1e12) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;

  const rawDepot = (raw.depot && typeof raw.depot === 'object' ? raw.depot : {}) as Partial<MilitaryDepotInventory>;
  const depot: MilitaryDepotInventory = {
    weapons: {
      'carbine-mk1': Math.floor(num(rawDepot.weapons?.['carbine-mk1'], base.depot.weapons['carbine-mk1'], 0, 9999)),
      'pulse-rifle': Math.floor(num(rawDepot.weapons?.['pulse-rifle'], base.depot.weapons['pulse-rifle'], 0, 9999)),
      'heavy-railgun': Math.floor(num(rawDepot.weapons?.['heavy-railgun'], base.depot.weapons['heavy-railgun'], 0, 9999)),
      'plasma-lance': Math.floor(num(rawDepot.weapons?.['plasma-lance'], base.depot.weapons['plasma-lance'], 0, 9999)),
    },
    gear: {
      'kevlar-vest': Math.floor(num(rawDepot.gear?.['kevlar-vest'], base.depot.gear['kevlar-vest'], 0, 9999)),
      'tactical-rig': Math.floor(num(rawDepot.gear?.['tactical-rig'], base.depot.gear['tactical-rig'], 0, 9999)),
      'titan-exo': Math.floor(num(rawDepot.gear?.['titan-exo'], base.depot.gear['titan-exo'], 0, 9999)),
    },
    missiles: {
      'viper-tac': Math.floor(num(rawDepot.missiles?.['viper-tac'], base.depot.missiles['viper-tac'], 0, 9999)),
      'bunker-buster': Math.floor(num(rawDepot.missiles?.['bunker-buster'], base.depot.missiles['bunker-buster'], 0, 9999)),
      'iron-interceptor': Math.floor(num(rawDepot.missiles?.['iron-interceptor'], base.depot.missiles['iron-interceptor'], 0, 9999)),
      'plasma-swarm': Math.floor(num(rawDepot.missiles?.['plasma-swarm'], base.depot.missiles['plasma-swarm'], 0, 9999)),
      'astral-orbital': Math.floor(num(rawDepot.missiles?.['astral-orbital'], base.depot.missiles['astral-orbital'], 0, 9999)),
    },
    defenses: {
      'auto-turret-mk1': Math.floor(num(rawDepot.defenses?.['auto-turret-mk1'], base.depot.defenses['auto-turret-mk1'], 0, 9999)),
      'sam-interceptor': Math.floor(num(rawDepot.defenses?.['sam-interceptor'], base.depot.defenses['sam-interceptor'], 0, 9999)),
      'aegis-shield-grid': Math.floor(num(rawDepot.defenses?.['aegis-shield-grid'], base.depot.defenses['aegis-shield-grid'], 0, 9999)),
    },
  };

  const validPost = (p: unknown): p is MilitaryPostId =>
    typeof p === 'string' && p in MILITARY_POST_ANCHORS;

  const soldiers: MilitarySoldierState[] = Array.isArray(raw.soldiers)
    ? raw.soldiers
        .filter((s): s is MilitarySoldierState => Boolean(s && typeof s === 'object' && typeof s.id === 'string'))
        .slice(0, 32)
        .map((s) => {
          const weaponId: MilitaryWeaponId =
            s.weaponId in MILITARY_WEAPONS_CATALOG ? s.weaponId : 'carbine-mk1';
          const gearId: MilitaryGearId =
            s.gearId in MILITARY_GEAR_CATALOG ? s.gearId : 'kevlar-vest';
          const lvl = Math.floor(num(s.level, 1, 1, 100));
          const rank = resolveMilitaryRankForLevel(lvl);
          const rankSpec = getMilitaryRankSpec(rank);
          const gearSpec = MILITARY_GEAR_CATALOG[gearId];
          const expectedMaxHp = 180 + gearSpec.hpBonus + rankSpec.hpBonus + (lvl - 1) * 28;
          const maxHp = Math.max(120, Math.floor(num(s.maxHp, expectedMaxHp, 100, 100000)));
          return {
            id: s.id.slice(0, 64),
            recruitedCitizenId: typeof s.recruitedCitizenId === 'string' ? s.recruitedCitizenId.slice(0, 64) : '',
            nameAr: typeof s.nameAr === 'string' && s.nameAr ? s.nameAr.slice(0, 48) : 'جندي النظام',
            originDistrictAr: typeof s.originDistrictAr === 'string' ? s.originDistrictAr.slice(0, 64) : 'RAW CITY',
            level: lvl,
            xp: num(s.xp, 0, 0, 1e9),
            rank,
            hp: Math.floor(num(s.hp, maxHp, 0, maxHp)),
            maxHp,
            weaponId,
            gearId,
            post: validPost(s.post) ? s.post : 'patrol',
            kills: Math.floor(num(s.kills, 0, 0, 1e6)),
            missionsCount: Math.floor(num(s.missionsCount, 0, 0, 1e6)),
            enlistedAtMs: Math.floor(num(s.enlistedAtMs, now, 0)),
            lastTrainedAtMs: Math.floor(num(s.lastTrainedAtMs, now, 0)),
            alive: s.alive !== false && num(s.hp, maxHp, 0, maxHp) > 0,
          };
        })
    : base.soldiers;

  const shadowAssignments: MilitaryShadowAssignment[] = Array.isArray(raw.shadowAssignments)
    ? raw.shadowAssignments
        .filter((sa): sa is MilitaryShadowAssignment => Boolean(sa && typeof sa === 'object' && typeof sa.shadowId === 'string'))
        .slice(0, 20)
        .map((sa) => {
          const post = validPost(sa.post) ? sa.post : 'gate';
          const anchor = MILITARY_POST_ANCHORS[post];
          return {
            shadowId: sa.shadowId.slice(0, 80),
            post,
            x: num(sa.x, anchor.x, -300, 300),
            z: num(sa.z, anchor.z, -300, 300),
          };
        })
    : [];

  const defaultBuildings = createDefaultMilitaryBuildings();
  const rawBuildings = Array.isArray(raw.buildings) ? raw.buildings : [];
  const buildings: MilitaryBuildingHealthState[] = defaultBuildings.map((def) => {
    const found = rawBuildings.find((b) => b && b.id === def.id);
    if (!found) return def;
    const hp = Math.floor(num(found.hp, def.maxHp, 0, def.maxHp));
    return {
      ...def,
      hp,
      collapsed: Boolean(found.collapsed) || hp <= 0,
    };
  });

  const defaultTargets = createDefaultMilitaryTargets();
  const rawTargets = Array.isArray(raw.targets) ? raw.targets : [];
  const targets: MilitaryTargetRegionState[] = defaultTargets.map((def) => {
    const found = rawTargets.find((t) => t && t.id === def.id);
    if (!found) return def;
    const hp = Math.floor(num(found.hp, def.maxHp, 0, def.maxHp));
    return {
      ...def,
      hp,
      strikesReceived: Math.floor(num(found.strikesReceived, 0, 0, 1e6)),
      counterAttackCooldownSec: num(found.counterAttackCooldownSec, 0, 0, 600),
      neutralizedUntilMs: Math.floor(num(found.neutralizedUntilMs, 0, 0)),
    };
  });

  const logs: MilitaryEventLogEntry[] = Array.isArray(raw.logs)
    ? raw.logs
        .filter((l): l is MilitaryEventLogEntry => Boolean(l && typeof l === 'object' && typeof l.id === 'string'))
        .slice(-45)
        .map((l) => ({
          id: l.id.slice(0, 64),
          seq: Math.floor(num(l.seq, 1, 0, 1e9)),
          timestampMs: Math.floor(num(l.timestampMs, now, 0)),
          clockLabel: typeof l.clockLabel === 'string' ? l.clockLabel.slice(0, 12) : '00:00',
          category: l.category ?? 'equip',
          titleAr: typeof l.titleAr === 'string' ? l.titleAr.slice(0, 80) : '',
          detailAr: typeof l.detailAr === 'string' ? l.detailAr.slice(0, 180) : '',
        }))
    : base.logs;

  const selectedTargetId: MilitaryTargetRegionId =
    raw.selectedTargetId && targets.some((t) => t.id === raw.selectedTargetId)
      ? raw.selectedTargetId
      : base.selectedTargetId;
  const selectedMissileId: MilitaryMissileId =
    raw.selectedMissileId && raw.selectedMissileId in MILITARY_MISSILES_CATALOG
      ? raw.selectedMissileId
      : base.selectedMissileId;

  return {
    baseLevel: Math.floor(num(raw.baseLevel, 1, 1, 10)),
    gateLocked: Boolean(raw.gateLocked),
    autoDefenseEnabled: raw.autoDefenseEnabled !== false,
    autoInterceptMissiles: raw.autoInterceptMissiles !== false,
    trainingDrillLevel: Math.floor(num(raw.trainingDrillLevel, 1, 1, 10)),
    alarmActive: Boolean(raw.alarmActive) && num(raw.alarmExpiresAtMs, 0) > now,
    alarmReasonAr: typeof raw.alarmReasonAr === 'string' ? raw.alarmReasonAr.slice(0, 120) : null,
    alarmExpiresAtMs: Math.floor(num(raw.alarmExpiresAtMs, 0, 0)),
    evacuationActive: Boolean(raw.evacuationActive) && num(raw.alarmExpiresAtMs, 0) > now,
    lastSimulationAtMs: Math.floor(num(raw.lastSimulationAtMs, now, 0)),
    totalSpentCoins: Math.floor(num(raw.totalSpentCoins, 0, 0)),
    totalMissilesFired: Math.floor(num(raw.totalMissilesFired, 0, 0)),
    totalEnemiesNeutralized: Math.floor(num(raw.totalEnemiesNeutralized, 0, 0)),
    totalSoldiersLost: Math.floor(num(raw.totalSoldiersLost, 0, 0)),
    totalGearLostValue: Math.floor(num(raw.totalGearLostValue, 0, 0)),
    depot,
    soldiers,
    shadowAssignments,
    buildings,
    targets,
    selectedTargetId,
    selectedMissileId,
    eventSeq: Math.floor(num(raw.eventSeq, logs.length + 1, 1, 1e9)),
    logs,
  };
}
