import {
  MilitaryArmoryHoldings,
  MilitaryArmoryOrganization,
  MilitaryBaseSaveState,
  MilitaryBombardmentCityScope,
  MilitaryBuildingHealthState,
  MilitaryBuildingId,
  MilitaryBuildingMaterialId,
  MilitaryBuildingMaterialsStock,
  MilitaryConsumptionStats,
  MilitaryDefenseSystemId,
  MilitaryDefenseSystemSpec,
  MilitaryDepotInventory,
  MilitaryEventLogEntry,
  MilitaryFacilityId,
  MilitaryFacilityState,
  MilitaryGearId,
  MilitaryGearSpec,
  MilitaryIncomingThreat,
  MilitaryManualStrikeTarget,
  MilitaryMissileId,
  MilitaryMissileSpec,
  MilitaryMissionResultEntry,
  MilitaryMissionType,
  MilitaryPostId,
  MilitaryRank,
  MilitaryShadowAssignment,
  MilitarySoldierState,
  MilitaryTargetRegionId,
  MilitaryTargetRegionState,
  MilitaryWeaponId,
  MilitaryWeaponSpec,
  SoldierTacticalOrder,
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

export const MILITARY_MISSILE_DESK_POS = {
  x: 55.2,
  y: 0.25,
  z: 95.5,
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

export const MILITARY_TACTICAL_ORDERS: ReadonlyArray<{
  id: SoldierTacticalOrder;
  labelAr: string;
  shortDescAr: string;
}> = [
  {
    id: 'escort',
    labelAr: 'المرافقة',
    shortDescAr: 'يتبعك الجنود بتشكيل مرافق ويهاجمون أي تهديد في محيطك.',
  },
  {
    id: 'gather',
    labelAr: 'التجمع',
    shortDescAr: 'يلتف الجنود حولك في حلقة حماية متماسكة ومركزة النيران.',
  },
  {
    id: 'scatter',
    labelAr: 'التبعثر',
    shortDescAr: 'ينتشر الجنود في محيط واسع لتطويق الأعداء ومنع الحصار.',
  },
  {
    id: 'defend',
    labelAr: 'الدفاع',
    shortDescAr: 'يثبت الجنود في نقطة تمركز الدفاع الحالية ويصدون أي هجوم.',
  },
];

export function isSoldierEligibleForCompanion(
  s: Pick<MilitarySoldierState, 'alive' | 'activeMission' | 'recruitedByPlayer' | 'trainingCount'>,
): boolean {
  return Boolean(s.alive && !s.activeMission && s.recruitedByPlayer && (s.trainingCount ?? 0) > 0);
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
    launchCost: 80,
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
    launchCost: 180,
    damage: 2400,
    blastRadius: 15,
    warheads: 1,
    accentHex: 0xef4444,
    flightDurationSec: 2.4,
  },
  'iron-interceptor': {
    id: 'iron-interceptor',
    nameAr: 'صاروخ الاعتراض الجوي (القبة الحديدية)',
    descriptionAr: 'مخصص للدفاع اليدوي من مكتب القذائف وإسقاط التهديدات والمغيرين فوراً.',
    category: 'interceptor',
    price: 420,
    launchCost: 60,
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
    launchCost: 320,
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
    launchCost: 650,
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

export interface MilitaryBuildingMaterialSpec {
  id: MilitaryBuildingMaterialId;
  nameAr: string;
  unitAr: string;
  pricePerUnit: number;
  descriptionAr: string;
  accentHex: string;
}

export const MILITARY_BUILDING_MATERIALS_CATALOG: Record<
  MilitaryBuildingMaterialId,
  MilitaryBuildingMaterialSpec
> = {
  stone: {
    id: 'stone',
    nameAr: 'حجر بناء محصّن',
    unitAr: 'طوبة حجرية',
    pricePerUnit: 25,
    descriptionAr: 'لترميم الجدران التراثية والأسوار والقلاع.',
    accentHex: '#cbd5e1',
  },
  wood: {
    id: 'wood',
    nameAr: 'خشب هندسي معالج',
    unitAr: 'لوح خشبي',
    pricePerUnit: 20,
    descriptionAr: 'لدعم الأسقف والأبواب والسقالات الميدانية.',
    accentHex: '#f59e0b',
  },
  steel: {
    id: 'steel',
    nameAr: 'فولاذ تدريع ثقيل',
    unitAr: 'سبيكة فولاذ',
    pricePerUnit: 45,
    descriptionAr: 'لإعادة بناء الثكنات والأبراج وترقية التدريع.',
    accentHex: '#38bdf8',
  },
  cement: {
    id: 'cement',
    nameAr: 'إسمنت خرساني مسلّح',
    unitAr: 'كيس إسمنت',
    pricePerUnit: 30,
    descriptionAr: 'لإغلاق الشقوق والانهيارات وإعادة صب القواعد.',
    accentHex: '#94a3b8',
  },
};

export function createDefaultBuildingMaterials(): MilitaryBuildingMaterialsStock {
  return {
    stone: 24,
    wood: 20,
    steel: 12,
    cement: 18,
  };
}

export const DEFAULT_MILITARY_BUILDINGS: ReadonlyArray<{
  id: MilitaryBuildingId;
  nameAr: string;
  zone: 'base' | 'city' | 'city_conquest';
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
  { id: 'cc-main-gate', nameAr: 'بوابة مملكة CITY CONQUEST', zone: 'city_conquest', maxHp: 5000, x: 0, z: 124, repairCostPer100Hp: 45 },
  { id: 'cc-palace-bastion', nameAr: 'القصر الملكي في CITY CONQUEST', zone: 'city_conquest', maxHp: 7500, x: 0, z: 241, repairCostPer100Hp: 55 },
  { id: 'cc-citadel-walls', nameAr: 'أسوار وأبراج CITY CONQUEST', zone: 'city_conquest', maxHp: 6000, x: -68, z: 196, repairCostPer100Hp: 42 },
  { id: 'cc-commercial-quarter', nameAr: 'الأحياء والمتاجر — CITY CONQUEST', zone: 'city_conquest', maxHp: 4200, x: 34, z: 172, repairCostPer100Hp: 38 },
];

export function computeBuildingRepairCost(
  building: MilitaryBuildingHealthState,
  workshopLevel = 0,
): { coins: number; materials: MilitaryBuildingMaterialsStock; isRebuild: boolean } {
  const missingHp = Math.max(0, building.maxHp - building.hp);
  if (missingHp <= 0 && !building.collapsed) {
    return {
      coins: 0,
      materials: { stone: 0, wood: 0, steel: 0, cement: 0 },
      isRebuild: false,
    };
  }
  const discountMult = Math.max(0.5, 1 - workshopLevel * 0.1);
  const rebuildMult = building.collapsed ? 1.25 : 1.0;
  const coins = Math.max(
    45,
    Math.round(((missingHp / 100) * building.repairCostPer100Hp * rebuildMult + (building.collapsed ? 260 : 0)) * discountMult),
  );
  const dmgRatio = Math.max(0.05, missingHp / Math.max(1, building.maxHp));
  const scale = Math.ceil(dmgRatio * (building.collapsed ? 18 : 12) * discountMult);
  return {
    coins,
    materials: {
      stone: Math.max(1, Math.ceil(scale * (building.zone === 'base' ? 0.7 : 1.0))),
      wood: Math.max(1, Math.ceil(scale * (building.zone === 'city' ? 0.9 : 0.6))),
      steel: Math.max(building.collapsed ? 2 : 1, Math.ceil(scale * (building.zone === 'base' ? 0.9 : 0.45))),
      cement: Math.max(1, Math.ceil(scale * 0.85)),
    },
    isRebuild: building.collapsed,
  };
}

export function computeBuildingUpgradeCost(
  building: MilitaryBuildingHealthState,
): { coins: number; materials: MilitaryBuildingMaterialsStock; nextLevel: number; maxHpAfter: number } {
  const curLevel = Math.max(1, Math.min(5, building.level || 1));
  const nextLevel = Math.min(5, curLevel + 1);
  const baseSpec = DEFAULT_MILITARY_BUILDINGS.find((b) => b.id === building.id);
  const baseHp = baseSpec?.maxHp ?? building.maxHp;
  const maxHpAfter = Math.round(baseHp * (1 + (nextLevel - 1) * 0.25));
  const mult = curLevel;
  return {
    coins: Math.round((850 + baseHp * 0.18) * mult),
    materials: {
      stone: 8 * mult,
      wood: 6 * mult,
      steel: 5 * mult,
      cement: 7 * mult,
    },
    nextLevel,
    maxHpAfter,
  };
}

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

export interface MilitaryMissionSpec {
  id: MilitaryMissionType;
  nameAr: string;
  descriptionAr: string;
  durationSec: number;
  baseCoinsReward: number;
  baseXpReward: number;
  riskLevelAr: string;
  casualtyRisk: number; // 0..1
}

export const MILITARY_MISSIONS_CATALOG: Record<MilitaryMissionType, MilitaryMissionSpec> = {
  city_patrol: {
    id: 'city_patrol',
    nameAr: 'تأمين أحياء KIRO CITY',
    descriptionAr: 'دورية حماية للشوارع والأسواق والمواطنين مع عائد أمني مضمون.',
    durationSec: 22,
    baseCoinsReward: 260,
    baseXpReward: 75,
    riskLevelAr: 'منخفض',
    casualtyRisk: 0.04,
  },
  border_defense: {
    id: 'border_defense',
    nameAr: 'حماية البوابات والأسوار',
    descriptionAr: 'صد المغيرين وحراسة البوابات العشوائية ومحيط القاعدة.',
    durationSec: 28,
    baseCoinsReward: 390,
    baseXpReward: 115,
    riskLevelAr: 'متوسط',
    casualtyRisk: 0.1,
  },
  war_siege: {
    id: 'war_siege',
    nameAr: 'حرب حصار CITY CONQUEST',
    descriptionAr: 'دعم حربي مباشر لمعركة المملكة وإضعاف دفاعات الملك وتحصيناته.',
    durationSec: 36,
    baseCoinsReward: 680,
    baseXpReward: 190,
    riskLevelAr: 'مرتفع',
    casualtyRisk: 0.18,
  },
  enemy_raid: {
    id: 'enemy_raid',
    nameAr: 'غارة ميدانية على معقل معادٍ',
    descriptionAr: 'اقتحام المنطقة المعادية المختارة لتحقيق غنائم كبيرة مع خطر فقدان عتاد.',
    durationSec: 42,
    baseCoinsReward: 950,
    baseXpReward: 260,
    riskLevelAr: 'حرج',
    casualtyRisk: 0.25,
  },
};

export const MILITARY_ARMORY_DRAWER_SPECS = [
  {
    id: 'drawer-weapons',
    titleAr: 'خزانة الأسلحة الفردية والثقيلة',
    subtitleAr: 'درج 01 · البنادق والمدافع ورماح البلازما',
    kind: 'weapon' as const,
    x: 27.0,
    z: 101.6,
    accentColor: '#38bdf8',
  },
  {
    id: 'drawer-gear',
    titleAr: 'خزانة الدروع والتجهيزات القتالية',
    subtitleAr: 'درج 02 · الدروع الواقية وهياكل تايتان',
    kind: 'gear' as const,
    x: 31.0,
    z: 101.6,
    accentColor: '#10b981',
  },
  {
    id: 'drawer-missiles',
    titleAr: 'مستودع القذائف والرؤوس الحربية',
    subtitleAr: 'درج 03 · الصواريخ التكتيكية والاعتراضية والمدارية',
    kind: 'missile' as const,
    x: 35.0,
    z: 101.6,
    accentColor: '#f97316',
  },
  {
    id: 'drawer-defenses',
    titleAr: 'رف منظومات الدفاع والحماية',
    subtitleAr: 'درج 04 · شحنات الأبراج والشبكة الواقية',
    kind: 'defense' as const,
    x: 39.0,
    z: 101.6,
    accentColor: '#a855f7',
  },
] as const;

export const DEFAULT_MILITARY_FACILITIES: ReadonlyArray<MilitaryFacilityState> = [
  {
    id: 'radar-array',
    nameAr: 'مركز الرادار والحرب الإلكترونية',
    descriptionAr: 'يرفع دقة الضربات الصاروخية +12% لكل مستوى ويزيد مدى الرصد المبكر.',
    level: 0,
    maxLevel: 5,
    staffCount: 2,
    maxStaff: 6,
    salaryPerStaff: 65,
    operatingCost: 80,
    active: true,
    buildCost: 1400,
    upgradeBaseCost: 1200,
    x: 42.5,
    z: 75.5,
  },
  {
    id: 'field-hospital',
    nameAr: 'المستشفى الميداني ومركز الإخلاء',
    descriptionAr: 'يعالج الجنود والمصابين تلقائياً ويحمي السكان أثناء الإخلاء.',
    level: 0,
    maxLevel: 5,
    staffCount: 3,
    maxStaff: 8,
    salaryPerStaff: 70,
    operatingCost: 95,
    active: true,
    buildCost: 1800,
    upgradeBaseCost: 1450,
    x: 41.0,
    z: 92.0,
  },
  {
    id: 'munitions-workshop',
    nameAr: 'ورشة الصيانة الهندسية والذخيرة',
    descriptionAr: 'يخفض تكلفة إصلاح المباني 10% لكل مستوى ويزود الدفاعات بشحنات صيانة.',
    level: 0,
    maxLevel: 5,
    staffCount: 3,
    maxStaff: 8,
    salaryPerStaff: 75,
    operatingCost: 110,
    active: true,
    buildCost: 2200,
    upgradeBaseCost: 1650,
    x: 44.0,
    z: 108.0,
  },
  {
    id: 'drone-helipad',
    nameAr: 'مهبط الدعم الجوي والمسيّرات',
    descriptionAr: 'يدعم مهام المجندين والحروب ويرفع الغنائم القتالية +18% لكل مستوى.',
    level: 0,
    maxLevel: 5,
    staffCount: 2,
    maxStaff: 6,
    salaryPerStaff: 85,
    operatingCost: 130,
    active: true,
    buildCost: 2600,
    upgradeBaseCost: 1900,
    x: 33.0,
    z: 92.0,
  },
  {
    id: 'bunker-shelter',
    nameAr: 'مخبأ الطوارئ المحصن للمدنيين',
    descriptionAr: 'يمتص أضرار القصف عن المباني والسكان ويوفر ملاذاً آمناً فورياً.',
    level: 0,
    maxLevel: 5,
    staffCount: 2,
    maxStaff: 6,
    salaryPerStaff: 55,
    operatingCost: 65,
    active: true,
    buildCost: 1600,
    upgradeBaseCost: 1300,
    x: 24.0,
    z: 94.0,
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

export function createDefaultHoldings(): MilitaryArmoryHoldings {
  return {
    weapons: {
      'carbine-mk1': 0,
      'pulse-rifle': 0,
      'heavy-railgun': 0,
      'plasma-lance': 0,
    },
    gear: {
      'kevlar-vest': 0,
      'tactical-rig': 0,
      'titan-exo': 0,
    },
    missiles: {
      'viper-tac': 0,
      'bunker-buster': 0,
      'iron-interceptor': 0,
      'plasma-swarm': 0,
      'astral-orbital': 0,
    },
    defenses: {
      'auto-turret-mk1': 0,
      'sam-interceptor': 0,
      'aegis-shield-grid': 0,
    },
  };
}

export function createDefaultArmoryOrganization(): MilitaryArmoryOrganization {
  return {
    weaponsOrder: ['carbine-mk1', 'pulse-rifle', 'heavy-railgun', 'plasma-lance'],
    gearOrder: ['kevlar-vest', 'tactical-rig', 'titan-exo'],
    missilesOrder: ['viper-tac', 'bunker-buster', 'iron-interceptor', 'plasma-swarm', 'astral-orbital'],
    defensesOrder: ['auto-turret-mk1', 'sam-interceptor', 'aegis-shield-grid'],
    pinnedDrawerId: null,
  };
}

export function createDefaultConsumptionStats(): MilitaryConsumptionStats {
  return {
    missilesFired: 0,
    defenseChargesUsed: 0,
    weaponsIssued: 1,
    gearIssued: 1,
    weaponsLostInAction: 0,
    gearLostInAction: 0,
  };
}

export function createDefaultFacilities(): MilitaryFacilityState[] {
  return DEFAULT_MILITARY_FACILITIES.map((f) => ({ ...f }));
}

export function createDefaultMilitaryBuildings(): MilitaryBuildingHealthState[] {
  return DEFAULT_MILITARY_BUILDINGS.map((b) => ({
    id: b.id,
    nameAr: b.nameAr,
    zone: b.zone,
    hp: b.maxHp,
    maxHp: b.maxHp,
    collapsed: false,
    level: 1,
    lastHitAtMs: 0,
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
    recruitedByPlayer: false,
    trainingCount: 0,
    accompanyingPlayer: false,
    activeMission: null,
    missionTargetId: null,
    missionStartedAtMs: 0,
    missionEndsAtMs: 0,
    missionLastReportAr: null,
  };

  return {
    baseLevel: 1,
    gateLocked: false,
    autoDefenseEnabled: true,
    autoInterceptMissiles: false, // STRICTLY MANUAL MISSILE CONTROL
    trainingDrillLevel: 1,
    alarmActive: false,
    alarmReasonAr: null,
    alarmExpiresAtMs: 0,
    evacuationActive: false,
    evacuatedCitizensCount: 0,
    fictionalInjuredCitizens: 0,
    lastSimulationAtMs: nowMs,
    lastPayrollAtMs: nowMs,
    militaryBudgetCoins: 5000,
    totalSpentCoins: 0,
    totalSalariesPaid: 0,
    totalMaintenancePaid: 0,
    totalPurchasesCount: 0,
    totalMissilesFired: 0,
    totalEnemiesNeutralized: 0,
    totalSoldiersLost: 0,
    totalGearLostValue: 0,
    militarySfxVolume: 0.85,
    militarySfxMuted: false,
    depot: createDefaultDepotInventory(),
    playerHoldings: createDefaultHoldings(),
    armoryOrder: createDefaultArmoryOrganization(),
    buildingMaterials: createDefaultBuildingMaterials(),
    consumption: createDefaultConsumptionStats(),
    facilities: createDefaultFacilities(),
    soldiers: [initialSoldier],
    shadowAssignments: [],
    buildings: createDefaultMilitaryBuildings(),
    targets: createDefaultMilitaryTargets(),
    incomingThreats: [],
    missionResults: [],
    selectedTargetId: 'frontier-raiders',
    selectedCityZoneId: 'city-al-yasmin',
    selectedMissileId: 'viper-tac',
    manualStrikeTarget: {
      cityScope: 'raw_city',
      worldX: 0,
      worldZ: 10,
      labelAr: 'حي باب السلام وساحة الياسمين — KIRO CITY',
      buildingId: 'city-al-yasmin',
    },
    companionOrder: 'escort',
    defendAnchor: null,
    eventSeq: 2,
    logs: [
      {
        id: 'mil-init-1',
        seq: 1,
        timestampMs: nowMs,
        clockLabel: '00:00',
        category: 'equip',
        titleAr: 'تأسيس القاعدة العسكرية',
        detailAr: 'تم تجهيز المستودع ومكتب القذائف اليدوي وغرفة القيادة وتمركز الرائد طارق عند البوابة.',
      },
    ],
  };
}

function normalizeOrderArray<T extends string>(raw: unknown, defaults: readonly T[]): T[] {
  const validSet = new Set<string>(defaults);
  const out: T[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && validSet.has(item) && !out.includes(item as T)) {
        out.push(item as T);
      }
    }
  }
  for (const def of defaults) {
    if (!out.includes(def)) out.push(def);
  }
  return out;
}

export function normalizeMilitaryBaseState(
  raw?: Partial<MilitaryBaseSaveState> | null,
): MilitaryBaseSaveState {
  const now = Date.now();
  const base = createDefaultMilitaryBaseState(now);
  if (!raw || typeof raw !== 'object') return base;

  const num = (val: unknown, fallback: number, min = 0, max = 1e12) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;

  const normalizeStockBlock = (src: Partial<MilitaryDepotInventory> | undefined, fallback: MilitaryDepotInventory): MilitaryDepotInventory => ({
    weapons: {
      'carbine-mk1': Math.floor(num(src?.weapons?.['carbine-mk1'], fallback.weapons['carbine-mk1'], 0, 9999)),
      'pulse-rifle': Math.floor(num(src?.weapons?.['pulse-rifle'], fallback.weapons['pulse-rifle'], 0, 9999)),
      'heavy-railgun': Math.floor(num(src?.weapons?.['heavy-railgun'], fallback.weapons['heavy-railgun'], 0, 9999)),
      'plasma-lance': Math.floor(num(src?.weapons?.['plasma-lance'], fallback.weapons['plasma-lance'], 0, 9999)),
    },
    gear: {
      'kevlar-vest': Math.floor(num(src?.gear?.['kevlar-vest'], fallback.gear['kevlar-vest'], 0, 9999)),
      'tactical-rig': Math.floor(num(src?.gear?.['tactical-rig'], fallback.gear['tactical-rig'], 0, 9999)),
      'titan-exo': Math.floor(num(src?.gear?.['titan-exo'], fallback.gear['titan-exo'], 0, 9999)),
    },
    missiles: {
      'viper-tac': Math.floor(num(src?.missiles?.['viper-tac'], fallback.missiles['viper-tac'], 0, 9999)),
      'bunker-buster': Math.floor(num(src?.missiles?.['bunker-buster'], fallback.missiles['bunker-buster'], 0, 9999)),
      'iron-interceptor': Math.floor(num(src?.missiles?.['iron-interceptor'], fallback.missiles['iron-interceptor'], 0, 9999)),
      'plasma-swarm': Math.floor(num(src?.missiles?.['plasma-swarm'], fallback.missiles['plasma-swarm'], 0, 9999)),
      'astral-orbital': Math.floor(num(src?.missiles?.['astral-orbital'], fallback.missiles['astral-orbital'], 0, 9999)),
    },
    defenses: {
      'auto-turret-mk1': Math.floor(num(src?.defenses?.['auto-turret-mk1'], fallback.defenses['auto-turret-mk1'], 0, 9999)),
      'sam-interceptor': Math.floor(num(src?.defenses?.['sam-interceptor'], fallback.defenses['sam-interceptor'], 0, 9999)),
      'aegis-shield-grid': Math.floor(num(src?.defenses?.['aegis-shield-grid'], fallback.defenses['aegis-shield-grid'], 0, 9999)),
    },
  });

  const depot = normalizeStockBlock(
    raw.depot && typeof raw.depot === 'object' ? raw.depot : undefined,
    base.depot,
  );
  const playerHoldings = normalizeStockBlock(
    raw.playerHoldings && typeof raw.playerHoldings === 'object' ? raw.playerHoldings : undefined,
    base.playerHoldings,
  );

  const defOrder = createDefaultArmoryOrganization();
  const rawOrd = (raw.armoryOrder && typeof raw.armoryOrder === 'object' ? raw.armoryOrder : {}) as Partial<MilitaryArmoryOrganization>;
  const armoryOrder: MilitaryArmoryOrganization = {
    weaponsOrder: normalizeOrderArray(rawOrd.weaponsOrder, defOrder.weaponsOrder),
    gearOrder: normalizeOrderArray(rawOrd.gearOrder, defOrder.gearOrder),
    missilesOrder: normalizeOrderArray(rawOrd.missilesOrder, defOrder.missilesOrder),
    defensesOrder: normalizeOrderArray(rawOrd.defensesOrder, defOrder.defensesOrder),
    pinnedDrawerId: typeof rawOrd.pinnedDrawerId === 'string' ? rawOrd.pinnedDrawerId.slice(0, 48) : null,
  };

  const rawCons = (raw.consumption && typeof raw.consumption === 'object' ? raw.consumption : {}) as Partial<MilitaryConsumptionStats>;
  const consumption: MilitaryConsumptionStats = {
    missilesFired: Math.floor(num(rawCons.missilesFired, num(raw.totalMissilesFired, 0), 0, 1e8)),
    defenseChargesUsed: Math.floor(num(rawCons.defenseChargesUsed, 0, 0, 1e8)),
    weaponsIssued: Math.floor(num(rawCons.weaponsIssued, 1, 0, 1e8)),
    gearIssued: Math.floor(num(rawCons.gearIssued, 1, 0, 1e8)),
    weaponsLostInAction: Math.floor(num(rawCons.weaponsLostInAction, num(raw.totalSoldiersLost, 0), 0, 1e8)),
    gearLostInAction: Math.floor(num(rawCons.gearLostInAction, num(raw.totalSoldiersLost, 0), 0, 1e8)),
  };

  const rawFacilities = Array.isArray(raw.facilities) ? raw.facilities : [];
  const facilities: MilitaryFacilityState[] = DEFAULT_MILITARY_FACILITIES.map((def) => {
    const found = rawFacilities.find((f) => f && f.id === def.id);
    if (!found) return { ...def };
    return {
      ...def,
      level: Math.floor(num(found.level, 0, 0, def.maxLevel)),
      staffCount: Math.floor(num(found.staffCount, def.staffCount, 0, def.maxStaff)),
      active: found.active !== false,
    };
  });

  const validPost = (p: unknown): p is MilitaryPostId =>
    typeof p === 'string' && p in MILITARY_POST_ANCHORS;
  const validMission = (m: unknown): m is MilitaryMissionType =>
    typeof m === 'string' && m in MILITARY_MISSIONS_CATALOG;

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
          const alive = s.alive !== false && num(s.hp, maxHp, 0, maxHp) > 0;
          return {
            id: s.id.slice(0, 64),
            recruitedCitizenId: typeof s.recruitedCitizenId === 'string' ? s.recruitedCitizenId.slice(0, 64) : '',
            nameAr: typeof s.nameAr === 'string' && s.nameAr ? s.nameAr.slice(0, 48) : 'جندي النظام',
            originDistrictAr: typeof s.originDistrictAr === 'string' ? s.originDistrictAr.slice(0, 64) : 'KIRO CITY',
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
            alive,
            recruitedByPlayer:
              s.id === 'soldier-vanguard-1' || s.recruitedCitizenId === 'npc-garrison-founder'
                ? false
                : s.recruitedByPlayer !== false,
            trainingCount: Math.floor(num(s.trainingCount, 0, 0, 100000)),
            accompanyingPlayer:
              alive &&
              !validMission(s.activeMission) &&
              !(s.id === 'soldier-vanguard-1' || s.recruitedCitizenId === 'npc-garrison-founder') &&
              s.recruitedByPlayer !== false &&
              Math.floor(num(s.trainingCount, 0, 0, 100000)) > 0 &&
              Boolean(s.accompanyingPlayer),
            activeMission: alive && validMission(s.activeMission) ? s.activeMission : null,
            missionTargetId:
              s.missionTargetId && DEFAULT_MILITARY_TARGETS.some((t) => t.id === s.missionTargetId)
                ? s.missionTargetId
                : null,
            missionStartedAtMs: Math.floor(num(s.missionStartedAtMs, 0, 0)),
            missionEndsAtMs: Math.floor(num(s.missionEndsAtMs, 0, 0)),
            missionLastReportAr:
              typeof s.missionLastReportAr === 'string' ? s.missionLastReportAr.slice(0, 160) : null,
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
    const level = Math.floor(num(found.level, 1, 1, 5));
    const maxHp = Math.round(def.maxHp * (1 + (level - 1) * 0.25));
    const hp = Math.floor(num(found.hp, maxHp, 0, maxHp));
    return {
      ...def,
      level,
      maxHp,
      hp,
      collapsed: Boolean(found.collapsed) || hp <= 0,
      lastHitAtMs: Math.floor(num(found.lastHitAtMs, 0, 0)),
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

  const incomingThreats: MilitaryIncomingThreat[] = Array.isArray(raw.incomingThreats)
    ? raw.incomingThreats
        .filter((th): th is MilitaryIncomingThreat => Boolean(th && typeof th === 'object' && typeof th.id === 'string'))
        .slice(-8)
        .map((th) => ({
          id: th.id.slice(0, 48),
          sourceNameAr: typeof th.sourceNameAr === 'string' ? th.sourceNameAr.slice(0, 80) : 'هجوم معادٍ',
          targetBuildingId: buildings.some((b) => b.id === th.targetBuildingId)
            ? th.targetBuildingId
            : 'base-perimeter-walls',
          targetNameAr: typeof th.targetNameAr === 'string' ? th.targetNameAr.slice(0, 80) : 'القاعدة',
          rawDamage: Math.floor(num(th.rawDamage, 650, 0, 50000)),
          detectedAtMs: Math.floor(num(th.detectedAtMs, now, 0)),
          impactAtMs: Math.floor(num(th.impactAtMs, now + 15000, 0)),
          intercepted: Boolean(th.intercepted),
        }))
    : [];

  const missionResults: MilitaryMissionResultEntry[] = Array.isArray(raw.missionResults)
    ? raw.missionResults
        .filter((mr): mr is MilitaryMissionResultEntry => Boolean(mr && typeof mr === 'object' && typeof mr.id === 'string'))
        .slice(-20)
        .map((mr) => ({
          id: mr.id.slice(0, 64),
          missionType: validMission(mr.missionType) ? mr.missionType : 'city_patrol',
          missionTitleAr: typeof mr.missionTitleAr === 'string' ? mr.missionTitleAr.slice(0, 80) : 'مهمة عسكرية',
          squadNamesAr: Array.isArray(mr.squadNamesAr)
            ? mr.squadNamesAr.filter((n): n is string => typeof n === 'string').slice(0, 12)
            : [],
          outcome: mr.outcome === 'victory' || mr.outcome === 'loss' ? mr.outcome : 'partial',
          summaryAr: typeof mr.summaryAr === 'string' ? mr.summaryAr.slice(0, 200) : '',
          coinsEarned: Math.floor(num(mr.coinsEarned, 0, 0, 1e7)),
          xpEarned: Math.floor(num(mr.xpEarned, 0, 0, 1e7)),
          enemiesDefeated: Math.floor(num(mr.enemiesDefeated, 0, 0, 1e5)),
          casualtiesCount: Math.floor(num(mr.casualtiesCount, 0, 0, 100)),
          gearLostAr: Array.isArray(mr.gearLostAr)
            ? mr.gearLostAr.filter((n): n is string => typeof n === 'string').slice(0, 12)
            : [],
          timestampMs: Math.floor(num(mr.timestampMs, now, 0)),
        }))
    : [];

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
  const selectedCityZoneId: MilitaryBuildingId =
    raw.selectedCityZoneId && buildings.some((b) => b.id === raw.selectedCityZoneId)
      ? raw.selectedCityZoneId
      : base.selectedCityZoneId;
  const selectedMissileId: MilitaryMissileId =
    raw.selectedMissileId && raw.selectedMissileId in MILITARY_MISSILES_CATALOG
      ? raw.selectedMissileId
      : base.selectedMissileId;

  const rawMats = (raw.buildingMaterials && typeof raw.buildingMaterials === 'object'
    ? raw.buildingMaterials
    : {}) as Partial<MilitaryBuildingMaterialsStock>;
  const buildingMaterials: MilitaryBuildingMaterialsStock = {
    stone: Math.floor(num(rawMats.stone, base.buildingMaterials.stone, 0, 99999)),
    wood: Math.floor(num(rawMats.wood, base.buildingMaterials.wood, 0, 99999)),
    steel: Math.floor(num(rawMats.steel, base.buildingMaterials.steel, 0, 99999)),
    cement: Math.floor(num(rawMats.cement, base.buildingMaterials.cement, 0, 99999)),
  };

  const validScopes = new Set<MilitaryBombardmentCityScope>([
    'raw_city',
    'city_conquest',
    'military_base',
    'all_world',
  ]);
  const rawTarget = raw.manualStrikeTarget;
  const manualStrikeTarget: MilitaryManualStrikeTarget =
    rawTarget && typeof rawTarget === 'object'
      ? {
          cityScope: validScopes.has(rawTarget.cityScope) ? rawTarget.cityScope : 'raw_city',
          worldX: num(rawTarget.worldX, 0, -280, 280),
          worldZ: num(rawTarget.worldZ, 10, -280, 320),
          labelAr:
            typeof rawTarget.labelAr === 'string' && rawTarget.labelAr.trim()
              ? rawTarget.labelAr.slice(0, 90)
              : 'ساحة الياسمين — KIRO CITY',
          buildingId:
            rawTarget.buildingId && buildings.some((b) => b.id === rawTarget.buildingId)
              ? rawTarget.buildingId
              : undefined,
          targetRegionId:
            rawTarget.targetRegionId && targets.some((t) => t.id === rawTarget.targetRegionId)
              ? rawTarget.targetRegionId
              : undefined,
        }
      : { ...base.manualStrikeTarget };

  const facilityBonusLvl = facilities.reduce((acc, f) => acc + (f.level > 0 ? 1 : 0), 0);

  const validCompanionOrders = new Set<SoldierTacticalOrder>([
    'escort',
    'gather',
    'scatter',
    'defend',
  ]);
  const companionOrder: SoldierTacticalOrder =
    typeof raw.companionOrder === 'string' && validCompanionOrders.has(raw.companionOrder as SoldierTacticalOrder)
      ? (raw.companionOrder as SoldierTacticalOrder)
      : 'escort';
  const rawAnchor = raw.defendAnchor;
  const defendAnchor =
    rawAnchor &&
    typeof rawAnchor === 'object' &&
    typeof rawAnchor.x === 'number' &&
    typeof rawAnchor.z === 'number' &&
    Number.isFinite(rawAnchor.x) &&
    Number.isFinite(rawAnchor.z)
      ? { x: num(rawAnchor.x, 0, -400, 400), z: num(rawAnchor.z, 0, -400, 400) }
      : null;

  return {
    baseLevel: Math.max(Math.floor(num(raw.baseLevel, 1, 1, 15)), 1 + facilityBonusLvl),
    gateLocked: Boolean(raw.gateLocked),
    autoDefenseEnabled: raw.autoDefenseEnabled !== false,
    autoInterceptMissiles: false, // STRICTLY MANUAL: auto-missile use is disabled
    trainingDrillLevel: Math.floor(num(raw.trainingDrillLevel, 1, 1, 10)),
    alarmActive: Boolean(raw.alarmActive) && num(raw.alarmExpiresAtMs, 0) > now,
    alarmReasonAr: typeof raw.alarmReasonAr === 'string' ? raw.alarmReasonAr.slice(0, 120) : null,
    alarmExpiresAtMs: Math.floor(num(raw.alarmExpiresAtMs, 0, 0)),
    evacuationActive: Boolean(raw.evacuationActive) && num(raw.alarmExpiresAtMs, 0) > now,
    evacuatedCitizensCount: Math.floor(num(raw.evacuatedCitizensCount, 0, 0, 5000)),
    fictionalInjuredCitizens: Math.floor(num(raw.fictionalInjuredCitizens, 0, 0, 5000)),
    lastSimulationAtMs: Math.floor(num(raw.lastSimulationAtMs, now, 0)),
    lastPayrollAtMs: Math.floor(num(raw.lastPayrollAtMs, now, 0)),
    militaryBudgetCoins: Math.floor(num(raw.militaryBudgetCoins, 5000, 0, 1e10)),
    totalSpentCoins: Math.floor(num(raw.totalSpentCoins, 0, 0)),
    totalSalariesPaid: Math.floor(num(raw.totalSalariesPaid, 0, 0)),
    totalMaintenancePaid: Math.floor(num(raw.totalMaintenancePaid, 0, 0)),
    totalPurchasesCount: Math.floor(num(raw.totalPurchasesCount, 0, 0)),
    totalMissilesFired: Math.floor(num(raw.totalMissilesFired, 0, 0)),
    totalEnemiesNeutralized: Math.floor(num(raw.totalEnemiesNeutralized, 0, 0)),
    totalSoldiersLost: Math.floor(num(raw.totalSoldiersLost, 0, 0)),
    totalGearLostValue: Math.floor(num(raw.totalGearLostValue, 0, 0)),
    militarySfxVolume: num(raw.militarySfxVolume, 0.85, 0, 1),
    militarySfxMuted: Boolean(raw.militarySfxMuted),
    depot,
    playerHoldings,
    armoryOrder,
    buildingMaterials,
    consumption,
    facilities,
    soldiers,
    shadowAssignments,
    buildings,
    targets,
    incomingThreats,
    missionResults,
    selectedTargetId,
    selectedCityZoneId,
    selectedMissileId,
    manualStrikeTarget,
    companionOrder,
    defendAnchor,
    eventSeq: Math.floor(num(raw.eventSeq, logs.length + 1, 1, 1e9)),
    logs,
  };
}
