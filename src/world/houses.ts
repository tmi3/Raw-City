import { ActiveHomeId, CityCameraChannelId, HouseId, Vec3Tuple } from '../types/game';

export interface HouseSpec {
  id: HouseId;
  nameAr: string;
  subtitleAr: string;
  badgeAr: string;
  price: number;
  floors: 1 | 2;
  districtAr: string;
  center: { x: number; z: number };
  compoundBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  doorPos: Vec3Tuple;
  outsideSpot: Vec3Tuple;
  insideSpawn: Vec3Tuple;
  mapX: number;
  mapZ: number;
  featuresAr: string[];
  accentColor: string;
}

export const MEDIUM_HOUSE_SPEC: HouseSpec = {
  id: 'medium-house',
  nameAr: 'البيت المتوسط (دار الياسمين)',
  subtitleAr: 'منزل متوسط مصمم بذوق دمشقي دافئ مع غرفة جلوس ونوم وخزانة خاصة',
  badgeAr: 'متوسط · طابق واحد',
  price: 220_000,
  floors: 1,
  districtAr: 'سوق الحرير وخان الجمرك',
  center: { x: -36, z: 36.2 },
  compoundBounds: { minX: -42, maxX: -30, minZ: 31.2, maxZ: 41.2 },
  doorPos: { x: -36, y: 0.2, z: 31.2 },
  outsideSpot: { x: -36, y: 0.12, z: 28.6 },
  insideSpawn: { x: -36, y: 0.2, z: 35.6 },
  mapX: -36,
  mapZ: 36.2,
  featuresAr: [
    'تصميم دمشقي متوسط مريح بواجهة حجرية ونوافذ مضاءة',
    'غرفة جلوس مزينة بسجاد دمشقي وديوان شرقي',
    'غرفة نوم مريحة للاستراحة واستعادة الصحة 100%',
    'خزانة شخصية لتبديل الملابس والسيوف وحفظ التقدم',
    'يكون مقفلاً في المدينة حتى تقوم بشرائه ثم ترسبن داخله تلقائياً',
  ],
  accentColor: '#38bdf8',
};

export const MASTER_HOUSE_SPEC: HouseSpec = {
  id: 'master-house',
  nameAr: 'بيت الماستر الملكي',
  subtitleAr: 'قصر من طابقين مع حديقة ومسبح وكاميرات المدينة في كل غرفة جلوس وبراد ذكي وحراسة ظلال',
  badgeAr: 'ماستر · طابقان + حديقة ومسبح',
  price: 580_000,
  floors: 2,
  districtAr: 'ضفاف نهر حماة والنواعير',
  center: { x: 81.75, z: 49.5 },
  compoundBounds: { minX: 73.5, maxX: 90.0, minZ: 33.5, maxZ: 65.5 },
  doorPos: { x: 81.75, y: 0.0, z: 33.5 },
  outsideSpot: { x: 81.75, y: 0.12, z: 29.8 },
  insideSpawn: { x: 81.75, y: 0.25, z: 50.2 },
  mapX: 81.75,
  mapZ: 49.5,
  featuresAr: [
    'طابقان كاملان: في كل طابق غرفة نوم خاصة وغرفة جلوس فاخرة',
    'تلفاز ذكي في كل غرفة جلوس يعرض كاميرات المدينة المباشرة',
    'الجلوس على الكنبة في أي طابق وفتح الكاميرات ومراقبة المدينة',
    'مطبخ في الطابق السفلي مع براد كبير يعرض طعامك الحقيقي الذي اشتريته',
    'حديقة خضراء مضاءة ومسبح فيروزي متكامل داخل فناء القصر',
    'ظلّان من اختيارك يحرسان البوابة ويمنعان دخول أي غريب عداك',
  ],
  accentColor: '#f59e0b',
};

export const HOUSE_CATALOG: HouseSpec[] = [MEDIUM_HOUSE_SPEC, MASTER_HOUSE_SPEC];

export function getHouseSpec(id: HouseId): HouseSpec {
  return id === 'master-house' ? MASTER_HOUSE_SPEC : MEDIUM_HOUSE_SPEC;
}

export function getHouseInsideSpawn(homeId: ActiveHomeId): Vec3Tuple {
  if (homeId === 'master-house') return { ...MASTER_HOUSE_SPEC.insideSpawn };
  if (homeId === 'medium-house') return { ...MEDIUM_HOUSE_SPEC.insideSpawn };
  return { x: 44.5, y: 0.16, z: 38.2 };
}

export function getHouseOutsideSpot(homeId: ActiveHomeId): Vec3Tuple {
  if (homeId === 'master-house') return { ...MASTER_HOUSE_SPEC.outsideSpot };
  if (homeId === 'medium-house') return { ...MEDIUM_HOUSE_SPEC.outsideSpot };
  return { x: 44.5, y: 0.12, z: 31.4 };
}

export interface CityTvCameraSpec {
  id: CityCameraChannelId;
  nameAr: string;
  subtitleAr: string;
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
}

export const CITY_TV_CAMERAS: CityTvCameraSpec[] = [
  {
    id: 'master-gate',
    nameAr: 'كاميرا 01 · بوابة قصر الماستر',
    subtitleAr: 'مراقبة المدخل الخارجي وحراس الظلال والمسبح',
    position: { x: 81.75, y: 5.4, z: 35.4 },
    lookAt: { x: 81.75, y: 1.5, z: 24.5 },
  },
  {
    id: 'sahat-al-yasmin',
    nameAr: 'كاميرا 02 · ساحة الياسمين والنافورة',
    subtitleAr: 'وسط دمشق القديمة وأمام المتجر الكبير',
    position: { x: 0, y: 10.5, z: 31 },
    lookAt: { x: 0, y: 1.6, z: 12 },
  },
  {
    id: 'bab-al-salam',
    nameAr: 'كاميرا 03 · بوابة باب السلام',
    subtitleAr: 'الممر الشمالي بين الساحة وجادة الجلاء',
    position: { x: 0, y: 9.2, z: -26 },
    lookAt: { x: 0, y: 2.0, z: -6 },
  },
  {
    id: 'hama-norias',
    nameAr: 'كاميرا 04 · نواعير نهر حماة والجسر',
    subtitleAr: 'الجسر المقوس والنواعير والضفة الشرقية',
    position: { x: 52, y: 11.2, z: 21 },
    lookAt: { x: 65, y: 3.5, z: 4 },
  },
  {
    id: 'aleppo-citadel',
    nameAr: 'كاميرا 05 · قلعة حلب الشهباء',
    subtitleAr: 'الهضبة الحجرية وأبراج القلعة الغربية',
    position: { x: -40, y: 13.5, z: -46 },
    lookAt: { x: -62, y: 5.2, z: -50 },
  },
  {
    id: 'al-jalaa',
    nameAr: 'كاميرا 06 · جادة الجلاء الحديثة',
    subtitleAr: 'الحي الحديث والأبراج الزجاجية وساحة ساسكي',
    position: { x: 18, y: 11.5, z: -58 },
    lookAt: { x: -4, y: 2.2, z: -39 },
  },
  {
    id: 'wall-north',
    nameAr: 'كاميرا 07 · السور الشمالي',
    subtitleAr: 'مراقبة الحدود الشمالية للمملكة',
    position: { x: 0, y: 13.0, z: -72 },
    lookAt: { x: 0, y: 2.0, z: -86 },
  },
  {
    id: 'wall-east',
    nameAr: 'كاميرا 08 · السور الشرقي',
    subtitleAr: 'مراقبة الحدود الشرقية خلف القصر',
    position: { x: 84, y: 13.0, z: -12 },
    lookAt: { x: 96, y: 2.0, z: -12 },
  },
  {
    id: 'wall-south',
    nameAr: 'كاميرا 09 · السور الجنوبي',
    subtitleAr: 'مراقبة البوابة الجنوبية وحارات دمشق',
    position: { x: 0, y: 13.0, z: 62 },
    lookAt: { x: 0, y: 2.0, z: 76 },
  },
  {
    id: 'wall-west',
    nameAr: 'كاميرا 10 · السور الغربي',
    subtitleAr: 'مراقبة الحدود الغربية خلف سوق الحرير',
    position: { x: -78, y: 13.0, z: 4 },
    lookAt: { x: -94, y: 2.0, z: 4 },
  },
  {
    id: 'watcher-auto',
    nameAr: 'كاميرا 11 · المراقب الجوي الذكي',
    subtitleAr: 'تتبع آلي لأحدث نقطة تهديد على الأسوار',
    position: { x: 0, y: 12.0, z: 0 },
    lookAt: { x: 0, y: 2.0, z: 0 },
  },
];
