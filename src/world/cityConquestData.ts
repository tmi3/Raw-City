import * as THREE from 'three';
import {
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestHouseSubtype,
  CityConquestPurchasedBuilding,
  CityConquestShopSubtype,
  CityConquestStationId,
  CityConquestTaxRate,
  CityConquestWallTier,
} from '../types/game';

export const CITY_CONQUEST_CENTER = { x: 0, y: 0, z: 196 } as const;
export const CITY_CONQUEST_HALF = 84;
export const CITY_CONQUEST_WALL_HEIGHT = 8.4;
export const CITY_CONQUEST_BOUNDS = {
  minX: CITY_CONQUEST_CENTER.x - CITY_CONQUEST_HALF,
  maxX: CITY_CONQUEST_CENTER.x + CITY_CONQUEST_HALF,
  minZ: CITY_CONQUEST_CENTER.z - CITY_CONQUEST_HALF,
  maxZ: CITY_CONQUEST_CENTER.z + CITY_CONQUEST_HALF,
} as const;

// Actual city interior perimeter + main gate forecourt threshold (z: 118..272, x: -76..76)
export const CITY_CONQUEST_INSIDE_BOUNDS = {
  minX: -76,
  maxX: 76,
  minZ: 118,
  maxZ: 272,
} as const;

// Main Gate directly faces KIRO CITY South Gate (z = 69) across a 55m connecting Royal Highway
export const CITY_CONQUEST_MAIN_GATE_WORLD = new THREE.Vector3(0, 0, 124);
export const CITY_CONQUEST_SURFACE_PORTAL = new THREE.Vector3(0, 0, 124);
export const CITY_CONQUEST_SURFACE_BEACON = new THREE.Vector3(0, 22, 124);
export const CITY_CONQUEST_RETURN_SPAWN = new THREE.Vector3(0, 0.14, 62);

// Fast-travel / entry spawn just inside CITY CONQUEST Main Gate facing South toward the Palace
export const CITY_CONQUEST_ENTRY_SPAWN = new THREE.Vector3(0, 0.14, 134);

// King's Sovereign Arena / Great Hall front
export const CITY_CONQUEST_KING_HOME = { x: 0, z: -20 } as const;

// Dedicated City Administration Office Pavilion in Royal Forecourt (local coords)
export const CITY_ADMIN_BUILDING_SPOT = {
  x: 18,
  z: -14,
  width: 6.4,
  depth: 5.2,
  interactX: 18,
  interactZ: -10.4,
} as const;

export const CITY_EDITOR_UNLOCK_COST = 1_000_000;
export const CITY_CONQUEST_BASE_POPULATION = 16;

// CITY CONQUEST root is rotated 180° around Y so local +Z (Main Gate) faces world -Z (North toward KIRO CITY)
export function ccWorldX(lx: number): number {
  return CITY_CONQUEST_CENTER.x - lx;
}

export function ccWorldZ(lz: number): number {
  return CITY_CONQUEST_CENTER.z - lz;
}

export function ccWorldPos(lx: number, ly: number, lz: number, target = new THREE.Vector3()): THREE.Vector3 {
  return target.set(ccWorldX(lx), CITY_CONQUEST_CENTER.y + ly, ccWorldZ(lz));
}

export function worldToLocalCc(wx: number, wz: number): { x: number; z: number } {
  return {
    x: Number((CITY_CONQUEST_CENTER.x - wx).toFixed(2)),
    z: Number((CITY_CONQUEST_CENTER.z - wz).toFixed(2)),
  };
}

export interface CityConquestStationSpec {
  id: CityConquestStationId;
  nameAr: string;
  x: number;
  z: number;
  radius: number;
  patrolPoints: Array<{ x: number; z: number }>;
}

export const CITY_CONQUEST_STATIONS: Record<CityConquestStationId, CityConquestStationSpec> = {
  palace: {
    id: 'palace',
    nameAr: 'حماية القصر الملكي',
    x: 0,
    z: -28,
    radius: 14,
    patrolPoints: [
      { x: -12, z: -24 },
      { x: 12, z: -24 },
      { x: 14, z: -40 },
      { x: -14, z: -40 },
    ],
  },
  north_wall: {
    id: 'north_wall',
    nameAr: 'حماية السور الخلفي',
    x: 0,
    z: -68,
    radius: 18,
    patrolPoints: [
      { x: -34, z: -68 },
      { x: 0, z: -68 },
      { x: 34, z: -68 },
    ],
  },
  south_wall: {
    id: 'south_wall',
    nameAr: 'حماية السور الأمامي',
    x: 0,
    z: 66,
    radius: 18,
    patrolPoints: [
      { x: -36, z: 66 },
      { x: -16, z: 66 },
      { x: 16, z: 66 },
      { x: 36, z: 66 },
    ],
  },
  east_wall: {
    id: 'east_wall',
    nameAr: 'حماية السور الشرقي',
    x: 68,
    z: 0,
    radius: 18,
    patrolPoints: [
      { x: 68, z: -36 },
      { x: 68, z: 0 },
      { x: 68, z: 36 },
    ],
  },
  west_wall: {
    id: 'west_wall',
    nameAr: 'حماية السور الغربي',
    x: -68,
    z: 0,
    radius: 18,
    patrolPoints: [
      { x: -68, z: -36 },
      { x: -68, z: 0 },
      { x: -68, z: 36 },
    ],
  },
  towers: {
    id: 'towers',
    nameAr: 'حماية الأبراج الملكية',
    x: 0,
    z: 0,
    radius: 10,
    patrolPoints: [
      { x: -62, z: -62 },
      { x: 62, z: -62 },
      { x: 62, z: 62 },
      { x: -62, z: 62 },
    ],
  },
  main_gate: {
    id: 'main_gate',
    nameAr: 'حماية البوابة والمدخل الرئيسي',
    x: 0,
    z: 64,
    radius: 12,
    patrolPoints: [
      { x: -6, z: 67 },
      { x: 6, z: 67 },
      { x: 0, z: 58 },
    ],
  },
  plaza: {
    id: 'plaza',
    nameAr: 'ساحة النصر والنافورة',
    x: 0,
    z: 10,
    radius: 15,
    patrolPoints: [
      { x: -12, z: 10 },
      { x: 0, z: 22 },
      { x: 12, z: 10 },
      { x: 0, z: -2 },
    ],
  },
  follow_player: {
    id: 'follow_player',
    nameAr: 'مرافقة الملك (اللاعب)',
    x: 0,
    z: 20,
    radius: 6,
    patrolPoints: [{ x: 0, z: 20 }],
  },
  attack_mission: {
    id: 'attack_mission',
    nameAr: 'مهمة هجوم وتأمين نقطة محددة',
    x: 0,
    z: 10,
    radius: 8,
    patrolPoints: [{ x: 0, z: 10 }],
  },
};

export interface PalaceUpgradeTierSpec {
  level: 1 | 2 | 3;
  titleAr: string;
  subtitleAr: string;
  goldCost: number;
  woodCost: number;
  stoneCost: number;
  population: number;
  goldPerMinBase: number;
  woodPerMin: number;
  stonePerMin: number;
  armyBonusHpPct: number;
  perksAr: string[];
}

export const PALACE_UPGRADE_TIERS: Record<1 | 2 | 3, PalaceUpgradeTierSpec> = {
  1: {
    level: 1,
    titleAr: 'القصر الملكي · المستوى 1',
    subtitleAr: 'البنية التأسيسية للعرش وغرفة القيادة والخزينة والأجنحة',
    goldCost: 0,
    woodCost: 0,
    stoneCost: 0,
    population: 16,
    goldPerMinBase: 420,
    woodPerMin: 28,
    stonePerMin: 24,
    armyBonusHpPct: 0,
    perksAr: [
      'قاعة العرش + غرفة القيادة + إدارة المدينة والخزينة + الغرف الملكية',
      'إدارة الضرائب الملكية وموارد الخشب والحجر',
      'إنتاج مستمر للذهب والخشب والحجر',
    ],
  },
  2: {
    level: 2,
    titleAr: 'القصر الملكي المُعظّم · المستوى 2',
    subtitleAr: 'توسعة الأجنحة الجانبية ورفع القبة المذهّبة وتعزيز الجيش',
    goldCost: 18_000,
    woodCost: 400,
    stoneCost: 400,
    population: 16,
    goldPerMinBase: 920,
    woodPerMin: 60,
    stonePerMin: 52,
    armyBonusHpPct: 35,
    perksAr: [
      'فتح القبة المذهّبة والأروقة الملكية الموسّعة',
      'مضاعفة عوائد البلاط الملكي والموارد',
      '+35% صحة وقوة لوحدات الجيش الملكي واستعادة الفرسان',
    ],
  },
  3: {
    level: 3,
    titleAr: 'القصر الإمبراطوري الخالد · المستوى 3',
    subtitleAr: 'قمة المجد الملكي: مسلات ذهبية، تاج سماوي، وأقصى عائد اقتصادي',
    goldCost: 45_000,
    woodCost: 900,
    stoneCost: 900,
    population: 16,
    goldPerMinBase: 1950,
    woodPerMin: 125,
    stonePerMin: 110,
    armyBonusHpPct: 80,
    perksAr: [
      'إضافة المسلات الذهبية والتاج الإمبراطوري المضيء وتماثيل الحرس',
      'أعلى عائد ملكي للذهب والموارد وتدفق الضرائب',
      '+80% قوة وصلابة للجيش الملكي وتجديد كامل للكتائب',
    ],
  },
};

export const TAX_RATE_CONFIG: Record<
  CityConquestTaxRate,
  { labelAr: string; multiplier: number; noteAr: string; perCitizenPerMin: number }
> = {
  low: {
    labelAr: 'منخفضة (×0.75)',
    multiplier: 0.75,
    noteAr: 'رضا شعبي مرتفع ونمو سكاني أسرع',
    perCitizenPerMin: 18,
  },
  normal: {
    labelAr: 'متوازنة (×1.0)',
    multiplier: 1.0,
    noteAr: 'توازن مثالي بين الرعية والخزينة',
    perCitizenPerMin: 26,
  },
  high: {
    labelAr: 'مرتفعة (×1.45)',
    multiplier: 1.45,
    noteAr: 'أقصى إيرادات ضريبية للخزينة من السكان',
    perCitizenPerMin: 38,
  },
  extreme_200: {
    labelAr: 'تعبئة قصوى (200%)',
    multiplier: 2.0,
    noteAr: 'رفع الضرائب بنسبة 200% لتعظيم موارد الخزينة الملكية فوراً',
    perCitizenPerMin: 56,
  },
};

export interface WallTierSpec {
  tier: CityConquestWallTier;
  nameAr: string;
  nameEn: string;
  price: number;
  defenseRating: number;
  durability: number;
  upkeepPerMin: number;
  descriptionAr: string;
  wallColorHex: number;
  trimColorHex: number;
  accentColorHex: number;
}

export const WALL_TIER_ORDER: CityConquestWallTier[] = [
  'stone',
  'reinforced',
  'royal_armored',
  'legendary',
];

export const WALL_TIER_SPECS: Record<CityConquestWallTier, WallTierSpec> = {
  none: {
    tier: 'none',
    nameAr: 'الأسوار الأصلية',
    nameEn: 'Original Walls',
    price: 0,
    defenseRating: 100,
    durability: 10_000,
    upkeepPerMin: 0,
    descriptionAr: 'الأسوار الحجرية التقليدية المحيطة بمدينة الغزو.',
    wallColorHex: 0xc2b296,
    trimColorHex: 0xe6dbc6,
    accentColorHex: 0x94a3b8,
  },
  stone: {
    tier: 'stone',
    nameAr: 'سور حجري',
    nameEn: 'Stone Wall',
    price: 150_000,
    defenseRating: 260,
    durability: 35_000,
    upkeepPerMin: 45,
    descriptionAr: 'دعامات حجرية ثقيلة وشرفات دفاعية سميكة تقوّي خط الدفاع الأول.',
    wallColorHex: 0x9ca3af,
    trimColorHex: 0xd6d3d1,
    accentColorHex: 0x78716c,
  },
  reinforced: {
    tier: 'reinforced',
    nameAr: 'سور مقوّى',
    nameEn: 'Reinforced Wall',
    price: 375_000,
    defenseRating: 540,
    durability: 85_000,
    upkeepPerMin: 95,
    descriptionAr: 'بازلت داكن مدعّم بألواح حديدية مسنّنة ورماح صد دفاعية.',
    wallColorHex: 0x475569,
    trimColorHex: 0x94a3b8,
    accentColorHex: 0x38bdf8,
  },
  royal_armored: {
    tier: 'royal_armored',
    nameAr: 'سور ملكي مدرّع',
    nameEn: 'Royal Armored Wall',
    price: 750_000,
    defenseRating: 1050,
    durability: 190_000,
    upkeepPerMin: 180,
    descriptionAr: 'دروع فولاذية مذهّبة وأبراج شعارات ملكية وتحصين كامل للأسوار.',
    wallColorHex: 0x292524,
    trimColorHex: 0xf59e0b,
    accentColorHex: 0xfbbf24,
  },
  legendary: {
    tier: 'legendary',
    nameAr: 'سور أسطوري',
    nameEn: 'Legendary Wall',
    price: 1_500_000,
    defenseRating: 2200,
    durability: 450_000,
    upkeepPerMin: 320,
    descriptionAr: 'حصن أوبسيديان وذهب متوهّج بمسلات كريستال ورونز طاقية لا تُخترق.',
    wallColorHex: 0x1e1b4b,
    trimColorHex: 0xfbbf24,
    accentColorHex: 0x10b981,
  },
};

export interface HouseBuildingSpec {
  subtype: CityConquestHouseSubtype;
  nameAr: string;
  nameEn: string;
  price: number;
  populationGain: number;
  taxBonusPerMin: number;
  upkeepPerMin: number;
  width: number;
  depth: number;
  height: number;
  descriptionAr: string;
}

export const HOUSE_BUILDING_LIST: HouseBuildingSpec[] = [
  {
    subtype: 'small_house',
    nameAr: 'بيت صغير',
    nameEn: 'Small House',
    price: 30_000,
    populationGain: 4,
    taxBonusPerMin: 60,
    upkeepPerMin: 10,
    width: 6.2,
    depth: 5.8,
    height: 4.8,
    descriptionAr: 'منزل حجري دافئ يستوعب عائلة جديدة ويزيد السكان (+4 مواطنين).',
  },
  {
    subtype: 'family_house',
    nameAr: 'بيت عائلي',
    nameEn: 'Family House',
    price: 75_000,
    populationGain: 8,
    taxBonusPerMin: 140,
    upkeepPerMin: 22,
    width: 7.6,
    depth: 7.0,
    height: 6.4,
    descriptionAr: 'منزل من طابقين مع شرفة خشبية يوسّع الحي السكني (+8 مواطنين).',
  },
  {
    subtype: 'large_house',
    nameAr: 'بيت كبير',
    nameEn: 'Large House',
    price: 150_000,
    populationGain: 14,
    taxBonusPerMin: 270,
    upkeepPerMin: 40,
    width: 9.2,
    depth: 8.2,
    height: 8.0,
    descriptionAr: 'إقامة نبلاء فسيحة بفناء وأقواس دمشقية تضيف (+14 مواطناً).',
  },
  {
    subtype: 'luxury_house',
    nameAr: 'بيت فاخر',
    nameEn: 'Luxury House',
    price: 300_000,
    populationGain: 24,
    taxBonusPerMin: 520,
    upkeepPerMin: 75,
    width: 10.8,
    depth: 9.4,
    height: 9.8,
    descriptionAr: 'قصر سكني فاخر بقبة مذهّبة يضاعف النمو السكاني (+24 مواطناً).',
  },
];

export const HOUSE_BUILDING_SPECS: Record<CityConquestHouseSubtype, HouseBuildingSpec> = {
  small_house: HOUSE_BUILDING_LIST[0],
  family_house: HOUSE_BUILDING_LIST[1],
  large_house: HOUSE_BUILDING_LIST[2],
  luxury_house: HOUSE_BUILDING_LIST[3],
};

export interface ShopBuildingSpec {
  subtype: CityConquestShopSubtype;
  nameAr: string;
  nameEn: string;
  price: number;
  incomePerMin: number;
  upkeepPerMin: number;
  width: number;
  depth: number;
  height: number;
  awningColorHex: number;
  wallColorHex: number;
  descriptionAr: string;
}

export const SHOP_BUILDING_LIST: ShopBuildingSpec[] = [
  {
    subtype: 'grocery',
    nameAr: 'بقالية',
    nameEn: 'Grocery',
    price: 120_000,
    incomePerMin: 280,
    upkeepPerMin: 35,
    width: 6.4,
    depth: 5.8,
    height: 4.8,
    awningColorHex: 0x16a34a,
    wallColorHex: 0xeadbc4,
    descriptionAr: 'متجر يومي للفواكه والحبوب يوفّر دخلاً مستقراً ويجذب السكان.',
  },
  {
    subtype: 'bakery',
    nameAr: 'مخبز',
    nameEn: 'Bakery',
    price: 165_000,
    incomePerMin: 390,
    upkeepPerMin: 48,
    width: 6.8,
    depth: 6.0,
    height: 5.1,
    awningColorHex: 0xd97706,
    wallColorHex: 0xf3dec2,
    descriptionAr: 'مخبز بفرن حجري ومدخنة دافئة يضاعف حركة الشوارع صباحاً.',
  },
  {
    subtype: 'pharmacy',
    nameAr: 'صيدلية',
    nameEn: 'Pharmacy',
    price: 240_000,
    incomePerMin: 560,
    upkeepPerMin: 68,
    width: 7.2,
    depth: 6.4,
    height: 5.5,
    awningColorHex: 0x0ea5e9,
    wallColorHex: 0xe6eff6,
    descriptionAr: 'صيدلية وعطارة ملكية ترفع صحة الرعية وتدر عوائد تجارية ممتازة.',
  },
  {
    subtype: 'clothing_store',
    nameAr: 'محل ملابس',
    nameEn: 'Clothing Store',
    price: 300_000,
    incomePerMin: 710,
    upkeepPerMin: 85,
    width: 7.6,
    depth: 6.8,
    height: 5.8,
    awningColorHex: 0x9333ea,
    wallColorHex: 0xede2d4,
    descriptionAr: 'معرض أقمشة وحرير بواجهات عرض أنيقة للأثواب والعباءات.',
  },
  {
    subtype: 'restaurant',
    nameAr: 'مطعم',
    nameEn: 'Restaurant',
    price: 390_000,
    incomePerMin: 940,
    upkeepPerMin: 110,
    width: 8.6,
    depth: 7.4,
    height: 6.2,
    awningColorHex: 0xdc2626,
    wallColorHex: 0xead4b8,
    descriptionAr: 'مطعم ومضافة فاخرة بشرفة ومظلات حمراء تجذب السكان والجنود.',
  },
  {
    subtype: 'equipment_shop',
    nameAr: 'متجر معدات',
    nameEn: 'Equipment Shop',
    price: 525_000,
    incomePerMin: 1_280,
    upkeepPerMin: 145,
    width: 8.6,
    depth: 7.4,
    height: 6.4,
    awningColorHex: 0x0284c7,
    wallColorHex: 0xd6d3d1,
    descriptionAr: 'متجر لتجهيز الدروع والخوذ ومعدات البناء وحماية الأسوار.',
  },
  {
    subtype: 'blacksmith',
    nameAr: 'حدادة',
    nameEn: 'Blacksmith',
    price: 675_000,
    incomePerMin: 1_660,
    upkeepPerMin: 185,
    width: 9.0,
    depth: 7.8,
    height: 6.8,
    awningColorHex: 0xea580c,
    wallColorHex: 0x78716c,
    descriptionAr: 'ورشة حدادة بأتون مشتعل وسندان فولاذي تدعم الاقتصاد والحامية.',
  },
  {
    subtype: 'weapon_shop',
    nameAr: 'متجر أسلحة',
    nameEn: 'Weapon Shop',
    price: 840_000,
    incomePerMin: 2_100,
    upkeepPerMin: 230,
    width: 9.2,
    depth: 7.8,
    height: 7.0,
    awningColorHex: 0x991b1b,
    wallColorHex: 0x44403c,
    descriptionAr: 'مستودع ومتجر للسيوف والرماح الملكية بعائد تجاري مرتفع.',
  },
  {
    subtype: 'building_materials',
    nameAr: 'متجر مواد بناء',
    nameEn: 'Building Materials Store',
    price: 1_050_000,
    incomePerMin: 2_650,
    upkeepPerMin: 280,
    width: 10.0,
    depth: 8.4,
    height: 7.2,
    awningColorHex: 0xb45309,
    wallColorHex: 0xc2b296,
    descriptionAr: 'ساحة أخشاب وأحجار مصقولة تزدهر مع كل توسعة وعمران في المدينة.',
  },
  {
    subtype: 'grand_market',
    nameAr: 'سوق تجاري كبير',
    nameEn: 'Grand Commercial Market',
    price: 1_800_000,
    incomePerMin: 4_650,
    upkeepPerMin: 460,
    width: 11.6,
    depth: 9.6,
    height: 8.6,
    awningColorHex: 0xf59e0b,
    wallColorHex: 0xf1e5cf,
    descriptionAr: 'صرح تجاري ضخم بقبة مذهّبة وأروقة متعددة يحقق أعلى أرباح للمدينة.',
  },
];

export const SHOP_BUILDING_SPECS: Record<CityConquestShopSubtype, ShopBuildingSpec> = {
  grocery: SHOP_BUILDING_LIST[0],
  bakery: SHOP_BUILDING_LIST[1],
  pharmacy: SHOP_BUILDING_LIST[2],
  clothing_store: SHOP_BUILDING_LIST[3],
  restaurant: SHOP_BUILDING_LIST[4],
  equipment_shop: SHOP_BUILDING_LIST[5],
  blacksmith: SHOP_BUILDING_LIST[6],
  weapon_shop: SHOP_BUILDING_LIST[7],
  building_materials: SHOP_BUILDING_LIST[8],
  grand_market: SHOP_BUILDING_LIST[9],
};

export const FORMATION_LABELS_AR: Record<CityConquestFormation, string> = {
  line: 'صف قتالي',
  wedge: 'تشكيل سهمي',
  ring: 'طوق دفاعي',
  patrol: 'دورية منتشرة',
};

export const ORDER_LABELS_AR: Record<CityConquestArmyOrder, string> = {
  guard_palace: 'حماية القصر',
  hold_walls: 'تأمين الأسوار والأبراج',
  patrol_streets: 'دورية الساحة والشوارع',
  follow_player: 'مرافقة الملك (أنت)',
  charge_target: 'تمركز في نقطة الهجوم',
};

export interface PalaceRoomZone {
  id: 'throne' | 'command' | 'treasury' | 'chambers';
  nameAr: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  interactX: number;
  interactZ: number;
}

export const PALACE_ROOMS: PalaceRoomZone[] = [
  {
    id: 'throne',
    nameAr: 'قاعة العرش الملكي',
    minX: -10,
    maxX: 10,
    minZ: -64,
    maxZ: -44,
    interactX: 0,
    interactZ: -56,
  },
  {
    id: 'command',
    nameAr: 'غرفة القيادة التكتيكية',
    minX: -25,
    maxX: -10.5,
    minZ: -58,
    maxZ: -32,
    interactX: -17.5,
    interactZ: -45,
  },
  {
    id: 'treasury',
    nameAr: 'مبنى إدارة المدينة والخزينة',
    minX: 10.5,
    maxX: 25,
    minZ: -58,
    maxZ: -32,
    interactX: 17.5,
    interactZ: -45,
  },
  {
    id: 'chambers',
    nameAr: 'الأجنحة الملكية الخاصة',
    minX: -10,
    maxX: 10,
    minZ: -44,
    maxZ: -26,
    interactX: -6.5,
    interactZ: -35,
  },
];

interface ReservedRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  reasonAr: string;
}

// Strict spatial protection for ALL roads, entrances, Royal Palace, trees, resource yards, and original houses
export const CITY_CONQUEST_RESERVED_RECTS: ReservedRect[] = [
  // Main North-South Avenue + lamp margin
  { minX: -11.5, maxX: 11.5, minZ: -26, maxZ: 72, reasonAr: 'الطريق الملكي الرئيسي' },
  // East-West Avenue 1 (z = 10)
  { minX: -72, maxX: 72, minZ: 3.0, maxZ: 17.0, reasonAr: 'الشارع العرضي للساحة' },
  // East-West Avenue 2 (z = 38)
  { minX: -72, maxX: 72, minZ: 31.0, maxZ: 45.0, reasonAr: 'الشارع التجاري الجنوبي' },
  // Royal Palace + Front Steps + Tier 3 Obelisks
  { minX: -28.5, maxX: 28.5, minZ: -67.5, maxZ: -19.0, reasonAr: 'القصر الملكي وسلالمه' },
  // Dedicated City Administration Office Pavilion
  {
    minX: CITY_ADMIN_BUILDING_SPOT.x - CITY_ADMIN_BUILDING_SPOT.width * 0.5 - 1.5,
    maxX: CITY_ADMIN_BUILDING_SPOT.x + CITY_ADMIN_BUILDING_SPOT.width * 0.5 + 1.5,
    minZ: CITY_ADMIN_BUILDING_SPOT.z - CITY_ADMIN_BUILDING_SPOT.depth * 0.5 - 1.5,
    maxZ: CITY_ADMIN_BUILDING_SPOT.z + CITY_ADMIN_BUILDING_SPOT.depth * 0.5 + 2.5,
    reasonAr: 'مبنى إدارة المدينة',
  },
  // Wall Access Ramps (lx = ±26, lz = 51..71)
  { minX: -29.8, maxX: -22.2, minZ: 50.0, maxZ: 71.0, reasonAr: 'منحدر السور الغربي' },
  { minX: 22.2, maxX: 29.8, minZ: 50.0, maxZ: 71.0, reasonAr: 'منحدر السور الشرقي' },
  // 8 Original Civic Townhouses
  { minX: -41.2, maxX: -26.8, minZ: -19.2, maxZ: -4.8, reasonAr: 'مبنى أصلي محمي' },
  { minX: -60.8, maxX: -47.2, minZ: -19.2, maxZ: -4.8, reasonAr: 'مبنى أصلي محمي' },
  { minX: 26.8, maxX: 41.2, minZ: -19.2, maxZ: -4.8, reasonAr: 'مبنى أصلي محمي' },
  { minX: 47.2, maxX: 60.8, minZ: -19.2, maxZ: -4.8, reasonAr: 'مبنى أصلي محمي' },
  { minX: -41.2, maxX: -26.8, minZ: 17.8, maxZ: 30.2, reasonAr: 'مبنى أصلي محمي' },
  { minX: 26.8, maxX: 41.2, minZ: 17.8, maxZ: 30.2, reasonAr: 'مبنى أصلي محمي' },
  { minX: -41.2, maxX: -26.8, minZ: 47.2, maxZ: 60.8, reasonAr: 'مبنى أصلي محمي' },
  { minX: 26.8, maxX: 41.2, minZ: 47.2, maxZ: 60.8, reasonAr: 'مبنى أصلي محمي' },
  // Royal Lumber Mill & Logs
  { minX: -61.5, maxX: -44.0, minZ: 43.0, maxZ: 57.0, reasonAr: 'منشرة الخشب الملكية' },
  // Royal Stone Quarry & Block
  { minX: 44.5, maxX: 61.5, minZ: 42.5, maxZ: 57.0, reasonAr: 'مقلع الحجر الملكي' },
  // Cypress Trees bordering Plaza & Boulevards
  { minX: -20.2, maxX: -15.8, minZ: 19.8, maxZ: 24.2, reasonAr: 'أشجار الساحة' },
  { minX: 15.8, maxX: 20.2, minZ: 19.8, maxZ: 24.2, reasonAr: 'أشجار الساحة' },
  { minX: -20.2, maxX: -15.8, minZ: -4.2, maxZ: 0.2, reasonAr: 'أشجار الساحة' },
  { minX: 15.8, maxX: 20.2, minZ: -4.2, maxZ: 0.2, reasonAr: 'أشجار الساحة' },
  { minX: -30.2, maxX: -25.8, minZ: 27.8, maxZ: 32.2, reasonAr: 'أشجار الساحة' },
  { minX: 25.8, maxX: 30.2, minZ: 27.8, maxZ: 32.2, reasonAr: 'أشجار الساحة' },
  { minX: -30.2, maxX: -25.8, minZ: -5.2, maxZ: -0.8, reasonAr: 'أشجار الساحة' },
  { minX: 25.8, maxX: 30.2, minZ: -5.2, maxZ: -0.8, reasonAr: 'أشجار الساحة' },
  { minX: -48.2, maxX: -43.8, minZ: 19.8, maxZ: 24.2, reasonAr: 'أشجار الساحة' },
  { minX: 43.8, maxX: 48.2, minZ: 19.8, maxZ: 24.2, reasonAr: 'أشجار الساحة' },
  // Side Gate Entrances (East/West gates at z=10 are inside E-W Ave 1; North Rear Gate threshold)
  { minX: -8.0, maxX: 8.0, minZ: -72.0, maxZ: -64.0, reasonAr: 'البوابة الخلفية' },
];

export const CITY_CONQUEST_BUILDABLE_LIMITS = {
  minX: -67.5,
  maxX: 67.5,
  minZ: -65.5,
  maxZ: 65.5,
} as const;

export function getOrientedFootprint(
  width: number,
  depth: number,
  rotationY: number,
): { halfW: number; halfD: number } {
  const c = Math.abs(Math.cos(rotationY));
  const s = Math.abs(Math.sin(rotationY));
  const effW = width * c + depth * s;
  const effD = width * s + depth * c;
  return { halfW: effW * 0.5, halfD: effD * 0.5 };
}

export function validateCityConquestPlacement(
  lx: number,
  lz: number,
  width: number,
  depth: number,
  rotationY: number,
  purchasedBuildings: readonly CityConquestPurchasedBuilding[],
  ignoreBuildingId?: string | null,
): { valid: boolean; reasonAr: string | null } {
  const { halfW, halfD } = getOrientedFootprint(width, depth, rotationY);
  const minX = lx - halfW;
  const maxX = lx + halfW;
  const minZ = lz - halfD;
  const maxZ = lz + halfD;

  if (
    minX < CITY_CONQUEST_BUILDABLE_LIMITS.minX ||
    maxX > CITY_CONQUEST_BUILDABLE_LIMITS.maxX ||
    minZ < CITY_CONQUEST_BUILDABLE_LIMITS.minZ ||
    maxZ > CITY_CONQUEST_BUILDABLE_LIMITS.maxZ
  ) {
    return { valid: false, reasonAr: 'خارج حدود المدينة أو ملاصق للأسوار' };
  }

  // Plaza Fountain Circle protection (radius 18.2 around (0, 10))
  const closestPlazaX = Math.max(minX, Math.min(0, maxX));
  const closestPlazaZ = Math.max(minZ, Math.min(10, maxZ));
  if (Math.hypot(closestPlazaX, closestPlazaZ - 10) < 18.2) {
    return { valid: false, reasonAr: 'تداخل مع ساحة النصر والنافورة الملكية' };
  }

  for (const r of CITY_CONQUEST_RESERVED_RECTS) {
    if (maxX > r.minX && minX < r.maxX && maxZ > r.minZ && minZ < r.maxZ) {
      return { valid: false, reasonAr: `تداخل مع ${r.reasonAr}` };
    }
  }

  // Walkway padding around purchased buildings so NPCs and player never wedge between walls
  const pad = 1.25;
  for (const b of purchasedBuildings) {
    if (ignoreBuildingId && b.id === ignoreBuildingId) continue;
    const bf = getOrientedFootprint(b.width, b.depth, b.rotationY);
    if (
      maxX + pad > b.x - bf.halfW &&
      minX - pad < b.x + bf.halfW &&
      maxZ + pad > b.z - bf.halfD &&
      minZ - pad < b.z + bf.halfD
    ) {
      return { valid: false, reasonAr: `تداخل مع مبنى آخر (${b.nameAr})` };
    }
  }

  return { valid: true, reasonAr: null };
}

// Curated scenic district slots facing roads/plazas, checked before grid scan
const CURATED_PLACEMENT_CANDIDATES: Array<{ x: number; z: number; rotationY: number }> = [
  // Boulevard & Royal Quarter West/East
  { x: -19, z: -12, rotationY: Math.PI * 0.5 },
  { x: 19, z: -3, rotationY: -Math.PI * 0.5 },
  { x: -18, z: 54, rotationY: Math.PI * 0.5 },
  { x: 18, z: 54, rotationY: -Math.PI * 0.5 },
  { x: -48, z: 24, rotationY: 0 },
  { x: 48, z: 24, rotationY: 0 },
  { x: -60, z: 24, rotationY: 0 },
  { x: 60, z: 24, rotationY: 0 },
  { x: -45, z: 58, rotationY: Math.PI },
  { x: 45, z: 58, rotationY: Math.PI },
  // Northern Estate Quadrants (flanking Royal Palace)
  { x: -37, z: -28, rotationY: 0 },
  { x: 37, z: -28, rotationY: 0 },
  { x: -53, z: -28, rotationY: 0 },
  { x: 53, z: -28, rotationY: 0 },
  { x: -37, z: -42, rotationY: 0 },
  { x: 37, z: -42, rotationY: 0 },
  { x: -53, z: -42, rotationY: 0 },
  { x: 53, z: -42, rotationY: 0 },
  { x: -37, z: -56, rotationY: 0 },
  { x: 37, z: -56, rotationY: 0 },
  { x: -53, z: -56, rotationY: 0 },
  { x: 53, z: -56, rotationY: 0 },
  // Outer Commercial & Residential Strips
  { x: -62, z: 0, rotationY: Math.PI * 0.5 },
  { x: 62, z: 0, rotationY: -Math.PI * 0.5 },
  { x: -18, z: -16, rotationY: Math.PI * 0.5 },
  { x: -62, z: -38, rotationY: Math.PI * 0.5 },
  { x: 62, z: -38, rotationY: -Math.PI * 0.5 },
  { x: -62, z: -54, rotationY: Math.PI * 0.5 },
  { x: 62, z: -54, rotationY: -Math.PI * 0.5 },
];

export function findCityConquestAutoSlot(
  width: number,
  depth: number,
  purchasedBuildings: readonly CityConquestPurchasedBuilding[],
): { x: number; z: number; rotationY: number } | null {
  for (const cand of CURATED_PLACEMENT_CANDIDATES) {
    const check = validateCityConquestPlacement(
      cand.x,
      cand.z,
      width,
      depth,
      cand.rotationY,
      purchasedBuildings,
    );
    if (check.valid) return { ...cand };
  }

  // Fallback systematic scan across all interior quadrants (both 0 and 90° orientations)
  const orientations = [0, Math.PI * 0.5];
  for (const rotY of orientations) {
    for (let lz = -60; lz <= 60; lz += 3) {
      for (let lx = -62; lx <= 62; lx += 3) {
        const check = validateCityConquestPlacement(
          lx,
          lz,
          width,
          depth,
          rotY,
          purchasedBuildings,
        );
        if (check.valid) {
          return { x: lx, z: lz, rotationY: rotY };
        }
      }
    }
  }
  return null;
}

