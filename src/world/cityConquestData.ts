import * as THREE from 'three';
import {
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestStationId,
  CityConquestTaxRate,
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

// Main Gate directly faces RAW CITY South Gate (z = 69) across a 55m connecting Royal Highway
export const CITY_CONQUEST_MAIN_GATE_WORLD = new THREE.Vector3(0, 0, 124);
export const CITY_CONQUEST_SURFACE_PORTAL = new THREE.Vector3(0, 0, 124);
export const CITY_CONQUEST_SURFACE_BEACON = new THREE.Vector3(0, 22, 124);
export const CITY_CONQUEST_RETURN_SPAWN = new THREE.Vector3(0, 0.14, 62);

// Fast-travel / entry spawn just inside CITY CONQUEST Main Gate facing South toward the Palace
export const CITY_CONQUEST_ENTRY_SPAWN = new THREE.Vector3(0, 0.14, 134);

// King's Sovereign Arena / Great Hall front
export const CITY_CONQUEST_KING_HOME = { x: 0, z: -20 } as const;

// CITY CONQUEST root is rotated 180° around Y so local +Z (Main Gate) faces world -Z (North toward RAW CITY)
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
    population: 1200,
    goldPerMinBase: 420,
    woodPerMin: 28,
    stonePerMin: 24,
    armyBonusHpPct: 0,
    perksAr: [
      'قاعة العرش + غرفة القيادة + الخزينة + الغرف الملكية',
      '1,200 مواطن دافع للضرائب الملكية',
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
    population: 2600,
    goldPerMinBase: 920,
    woodPerMin: 60,
    stonePerMin: 52,
    armyBonusHpPct: 35,
    perksAr: [
      'فتح القبة المذهّبة والأروقة الملكية الموسّعة',
      'زيادة السكان إلى 2,600 مواطن ومضاعفة الضرائب',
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
    population: 5000,
    goldPerMinBase: 1950,
    woodPerMin: 125,
    stonePerMin: 110,
    armyBonusHpPct: 80,
    perksAr: [
      'إضافة المسلات الذهبية والتاج الإمبراطوري المضيء وتماثيل الحرس',
      'زيادة السكان إلى 5,000 مواطن بأعلى عائد ضرائب وموارد',
      '+80% قوة وصلابة للجيش الملكي وتجديد كامل للكتائب',
    ],
  },
};

export const TAX_RATE_CONFIG: Record<
  CityConquestTaxRate,
  { labelAr: string; multiplier: number; noteAr: string }
> = {
  low: { labelAr: 'منخفضة (×0.75)', multiplier: 0.75, noteAr: 'رضا شعبي مرتفع ونمو مستقر' },
  normal: { labelAr: 'متوازنة (×1.0)', multiplier: 1.0, noteAr: 'توازن مثالي بين الرعية والخزينة' },
  high: { labelAr: 'مرتفعة (×1.45)', multiplier: 1.45, noteAr: 'أقصى إيرادات ذهبية للخزينة' },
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
    nameAr: 'خزينة القصر الملكي',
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
