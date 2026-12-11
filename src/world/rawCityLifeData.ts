import {
  RawCityCitizenState,
  RawCityDailyPhase,
  RawCityFamilyState,
  RawCityHouseState,
  RawCityLedgerCategory,
  RawCityLedgerEntry,
  RawCityLifeSaveState,
  RawCityProfessionId,
  RawCityShopEconomyState,
} from '../types/game';

export const RAW_CITY_MANAGEMENT_OFFICE = {
  id: 'bldg-city-management',
  nameAr: 'مكتب إدارة المدينة',
  subtitleAr: 'السجل المدني واقتصاد KIRO CITY والضرائب',
  cx: -16,
  cz: 37.5,
  doorX: -16,
  doorZ: 33.0,
  floorY: 0.18,
} as const;

export const RAW_CITY_MAX_POPULATION_CAP = 38;
export const RAW_CITY_MAX_EXTRA_HOUSES = 4;
export const RAW_CITY_BASE_BUILD_HOUSE_COST = 1800;

export function getDailyPhaseFromHour(hour: number): RawCityDailyPhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 11.5) return 'morning';
  if (h >= 11.5 && h < 17.5) return 'afternoon';
  if (h >= 17.5 && h < 20.0) return 'evening';
  return 'night';
}

export function getDailyPhaseLabelAr(phase: RawCityDailyPhase): string {
  if (phase === 'morning') return 'الصباح · انطلاق للعمل والأسواق';
  if (phase === 'afternoon') return 'الظهيرة · ذروة النشاط والتجارة';
  if (phase === 'evening') return 'المساء · تسوّق وعودة العائلات';
  return 'الليل · هدوء المدينة ونوم السكان';
}

export function formatCityClockLabel(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.floor((norm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export const RAW_CITY_WORKPLACES: Record<
  RawCityProfessionId,
  { titleAr: string; districtAr: string; x: number; z: number; wagePerCycle: number }
> = {
  craftsman: { titleAr: 'صانع نحاسيات', districtAr: 'ساحة الياسمين', x: -8, z: 10, wagePerCycle: 18 },
  florist: { titleAr: 'بائعة ورد الياسمين', districtAr: 'باب السلام', x: 7.5, z: 10, wagePerCycle: 16 },
  textile_merchant: { titleAr: 'تاجر أقمشة', districtAr: 'منطقة المحلات · الشارع التجاري', x: -34, z: 14, wagePerCycle: 24 },
  fashion_designer: { titleAr: 'مصممة أزياء', districtAr: 'منطقة المحلات · الشارع التجاري', x: -56, z: 14, wagePerCycle: 22 },
  scholar: { titleAr: 'طالب علم وناسخ', districtAr: 'حارات دمشق القديمة', x: 2, z: 42, wagePerCycle: 15 },
  baker: { titleAr: 'خبازة وتاجرة مؤن', districtAr: 'منطقة المحلات · الشارع التجاري', x: -64, z: 14, wagePerCycle: 19 },
  historian: { titleAr: 'مؤرخ معماري', districtAr: 'رحبة جامع النور', x: 24, z: 10, wagePerCycle: 21 },
  engineer: { titleAr: 'مهندس نواعير', districtAr: 'ضفاف العاصي', x: 53.5, z: 4, wagePerCycle: 26 },
  painter: { titleAr: 'رسامة مناظر طبيعية', districtAr: 'حدائق حماة', x: 74, z: 16, wagePerCycle: 20 },
  professor: { titleAr: 'أستاذ جامعي', districtAr: 'جادة الجلاء', x: -16, z: -15, wagePerCycle: 28 },
  journalist: { titleAr: 'صحفية ثقافية', districtAr: 'ساحة الجلاء', x: 20, z: -38, wagePerCycle: 23 },
  tour_guide: { titleAr: 'مرشد سياحي', districtAr: 'باب السلام الشمالي', x: 0, z: -18, wagePerCycle: 20 },
  apothecary: { titleAr: 'عطار وحائك', districtAr: 'منطقة المحلات · الشارع التجاري', x: -42, z: 14, wagePerCycle: 21 },
  librarian: { titleAr: 'أمينة مكتبة', districtAr: 'جادة مكتبة حلب', x: 38, z: -10, wagePerCycle: 22 },
  artisan: { titleAr: 'طاهية ومطرزة', districtAr: 'منطقة التطويرات والظلال', x: 20, z: 26.8, wagePerCycle: 18 },
  child: { titleAr: 'طفل يلعب ويتعلم', districtAr: 'ساحة الياسمين', x: -4, z: 17, wagePerCycle: 0 },
};

export const RAW_CITY_PLAY_ZONES: Array<{ districtAr: string; x: number; z: number }> = [
  { districtAr: 'ساحة الياسمين', x: -4.5, z: 16.5 },
  { districtAr: 'ساحة الياسمين الشرقية', x: 5.5, z: 16.5 },
  { districtAr: 'حارات دمشق القديمة', x: 0, z: 44 },
  { districtAr: 'ضفاف العاصي', x: 72, z: 13 },
  { districtAr: 'جادة المعارض', x: 14, z: -14 },
  { districtAr: 'سوق الحرير', x: -24, z: 14 },
];

export const RAW_CITY_SOCIAL_SPOTS: Array<{ districtAr: string; x: number; z: number }> = [
  { districtAr: 'ساحة الياسمين', x: -7, z: 8 },
  { districtAr: 'ساحة الياسمين', x: 7, z: 8 },
  { districtAr: 'رحبة جامع النور', x: 23, z: 12 },
  { districtAr: 'منطقة المحلات · مقهى الشام', x: -73, z: 11 },
  { districtAr: 'حارات دمشق', x: 0, z: 27 },
];

export const RAW_CITY_INITIAL_HOUSES: RawCityHouseState[] = [
  {
    id: 'house-old-1',
    nameAr: 'دار الدمشقي التراثية',
    districtAr: 'حارات دمشق القديمة',
    doorX: -17,
    doorZ: 52.5,
    capacity: 5,
    occupied: true,
    familyId: 'family-damasqi',
    residentIds: ['civ-damascus-1', 'civ-damascus-2', 'civ-child-karim'],
    monthlyRentCoins: 45,
  },
  {
    id: 'house-old-2',
    nameAr: 'دار النعماني الشرقية',
    districtAr: 'حارات دمشق القديمة',
    doorX: 17,
    doorZ: 52.5,
    capacity: 4,
    occupied: true,
    familyId: 'family-nomani',
    residentIds: ['civ-mosque-1', 'civ-nomani-wife'],
    monthlyRentCoins: 45,
  },
  {
    id: 'house-old-3',
    nameAr: 'دار الحلبي الكبرى',
    districtAr: 'حارات دمشق القديمة',
    doorX: -36.5,
    doorZ: 52.5,
    capacity: 6,
    occupied: true,
    familyId: 'family-halabi',
    residentIds: ['civ-damascus-3', 'civ-halabi-wife', 'civ-citadel-1', 'civ-child-sara'],
    monthlyRentCoins: 55,
  },
  {
    id: 'house-old-4',
    nameAr: 'دار المهايني الحجرية',
    districtAr: 'حارات دمشق القديمة',
    doorX: 36.5,
    doorZ: 52.5,
    capacity: 5,
    occupied: true,
    familyId: 'family-mahayni',
    residentIds: ['civ-alley-2', 'civ-alley-1', 'civ-child-lana'],
    monthlyRentCoins: 48,
  },
  {
    id: 'house-old-5',
    nameAr: 'دار الحموي للضيافة',
    districtAr: 'حارات دمشق القديمة',
    doorX: -56,
    doorZ: 52.5,
    capacity: 5,
    occupied: true,
    familyId: 'family-hamawi',
    residentIds: ['civ-hama-1', 'civ-hama-2', 'civ-child-tamer'],
    monthlyRentCoins: 50,
  },
  {
    id: 'house-old-6',
    nameAr: 'دار القصار الغربية',
    districtAr: 'حارات دمشق القديمة',
    doorX: -67.2,
    doorZ: 59.0,
    capacity: 6,
    occupied: true,
    familyId: 'family-qassar',
    residentIds: ['civ-souq-2', 'civ-qassar-husband', 'civ-plaza-4', 'civ-child-omar'],
    monthlyRentCoins: 52,
  },
  {
    id: 'house-jalaa-1',
    nameAr: 'مساكن دار الفنون',
    districtAr: 'جادة الجلاء الحديثة',
    doorX: 20.5,
    doorZ: -14.2,
    capacity: 5,
    occupied: true,
    familyId: 'family-jalaa',
    residentIds: ['civ-modern-1', 'civ-modern-2', 'civ-child-zayd'],
    monthlyRentCoins: 65,
  },
  {
    id: 'house-jalaa-2',
    nameAr: 'شقق مقهى الشام التجارية',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    doorX: -77.5,
    doorZ: 6.2,
    capacity: 4,
    occupied: true,
    familyId: 'family-nouri',
    residentIds: ['civ-modern-3', 'civ-nouri-wife'],
    monthlyRentCoins: 60,
  },
  {
    id: 'house-vacant-1',
    nameAr: 'أجنحة فندق الياسمين السكنية',
    districtAr: 'ساحة الجلاء الحديثة',
    doorX: 42.2,
    doorZ: -43.5,
    capacity: 4,
    occupied: false,
    familyId: null,
    residentIds: [],
    monthlyRentCoins: 72,
  },
  {
    id: 'house-vacant-2',
    nameAr: 'دار خان الجمرك السكنية',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    doorX: -54,
    doorZ: 5.5,
    capacity: 4,
    occupied: false,
    familyId: null,
    residentIds: [],
    monthlyRentCoins: 54,
  },
  {
    id: 'house-vacant-3',
    nameAr: 'مبنى المركز السكني',
    districtAr: 'جادة الجلاء',
    doorX: -24,
    doorZ: -13.6,
    capacity: 4,
    occupied: false,
    familyId: null,
    residentIds: [],
    monthlyRentCoins: 68,
  },
];

export const RAW_CITY_INITIAL_FAMILIES: RawCityFamilyState[] = [
  {
    id: 'family-damasqi',
    surnameAr: 'عائلة الدمشقي',
    houseId: 'house-old-1',
    headIds: ['civ-damascus-1', 'civ-damascus-2'],
    memberIds: ['civ-damascus-1', 'civ-damascus-2', 'civ-child-karim'],
    childIds: ['civ-child-karim'],
    sharedSavings: 340,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-nomani',
    surnameAr: 'عائلة النعماني',
    houseId: 'house-old-2',
    headIds: ['civ-mosque-1', 'civ-nomani-wife'],
    memberIds: ['civ-mosque-1', 'civ-nomani-wife'],
    childIds: [],
    sharedSavings: 280,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-halabi',
    surnameAr: 'عائلة الحلبي',
    houseId: 'house-old-3',
    headIds: ['civ-damascus-3', 'civ-halabi-wife'],
    memberIds: ['civ-damascus-3', 'civ-halabi-wife', 'civ-citadel-1', 'civ-child-sara'],
    childIds: ['civ-child-sara'],
    sharedSavings: 460,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-mahayni',
    surnameAr: 'عائلة المهايني',
    houseId: 'house-old-4',
    headIds: ['civ-alley-1', 'civ-alley-2'],
    memberIds: ['civ-alley-2', 'civ-alley-1', 'civ-child-lana'],
    childIds: ['civ-child-lana'],
    sharedSavings: 310,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-hamawi',
    surnameAr: 'عائلة الحموي',
    houseId: 'house-old-5',
    headIds: ['civ-hama-1', 'civ-hama-2'],
    memberIds: ['civ-hama-1', 'civ-hama-2', 'civ-child-tamer'],
    childIds: ['civ-child-tamer'],
    sharedSavings: 390,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-qassar',
    surnameAr: 'عائلة القصار',
    houseId: 'house-old-6',
    headIds: ['civ-qassar-husband', 'civ-souq-2'],
    memberIds: ['civ-souq-2', 'civ-qassar-husband', 'civ-plaza-4', 'civ-child-omar'],
    childIds: ['civ-child-omar'],
    sharedSavings: 420,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-jalaa',
    surnameAr: 'عائلة الجلاء',
    houseId: 'house-jalaa-1',
    headIds: ['civ-modern-1', 'civ-modern-2'],
    memberIds: ['civ-modern-1', 'civ-modern-2', 'civ-child-zayd'],
    childIds: ['civ-child-zayd'],
    sharedSavings: 520,
    taxesPaidTotal: 0,
  },
  {
    id: 'family-nouri',
    surnameAr: 'عائلة النوري',
    houseId: 'house-jalaa-2',
    headIds: ['civ-modern-3', 'civ-nouri-wife'],
    memberIds: ['civ-modern-3', 'civ-nouri-wife'],
    childIds: [],
    sharedSavings: 350,
    taxesPaidTotal: 0,
  },
];

export const RAW_CITY_INITIAL_CITIZENS: RawCityCitizenState[] = [
  // All 14 existing CIVILIAN_PRESETS preserved identically in name/role/appearance
  {
    id: 'civ-damascus-1',
    nameAr: 'أبو محمود',
    roleAr: 'حرفي نحاس متقاعد',
    districtAr: 'ساحة الياسمين',
    profession: 'craftsman',
    familyId: 'family-damasqi',
    houseId: 'house-old-1',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-damascus-2',
    walletCoins: 180,
    lifetimeEarned: 180,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -8,
    targetZ: 10,
    appearance: {
      skinHex: 0xc59775,
      shirtHex: 0xd9cdb8,
      pantsHex: 0x33302c,
      headwear: 'keffiyeh',
      headwearHex: 0xf0e9dc,
      irisHex: 0x3a2618,
      hasBeard: true,
    },
  },
  {
    id: 'civ-damascus-2',
    nameAr: 'أمينة الدمشقية',
    roleAr: 'بائعة ورد الياسمين',
    districtAr: 'باب السلام',
    profession: 'florist',
    familyId: 'family-damasqi',
    houseId: 'house-old-1',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-damascus-1',
    walletCoins: 165,
    lifetimeEarned: 165,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 7.5,
    targetZ: 10,
    appearance: {
      skinHex: 0xd1a586,
      shirtHex: 0x345e5b,
      pantsHex: 0x262422,
      headwear: 'hijab',
      headwearHex: 0xe6d4b3,
      irisHex: 0x453020,
      isFemale: true,
    },
  },
  {
    id: 'civ-damascus-3',
    nameAr: 'يوسف الحلبي',
    roleAr: 'مسافر وتاجر أقمشة',
    districtAr: 'سوق الحرير',
    profession: 'textile_merchant',
    familyId: 'family-halabi',
    houseId: 'house-old-3',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-halabi-wife',
    walletCoins: 240,
    lifetimeEarned: 240,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -34,
    targetZ: 14,
    appearance: {
      skinHex: 0xc29372,
      shirtHex: 0x2a4563,
      pantsHex: 0x2a2928,
      headwear: 'hair',
      headwearHex: 0x1d1713,
      irisHex: 0x34422a,
      hasBeard: true,
    },
  },
  {
    id: 'civ-souq-2',
    nameAr: 'ندى الشامية',
    roleAr: 'مصممة أزياء',
    districtAr: 'سوق الحرير',
    profession: 'fashion_designer',
    familyId: 'family-qassar',
    houseId: 'house-old-6',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-qassar-husband',
    walletCoins: 220,
    lifetimeEarned: 220,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -24,
    targetZ: 15,
    appearance: {
      skinHex: 0xd4aa8c,
      shirtHex: 0x873f33,
      pantsHex: 0x242220,
      headwear: 'hijab',
      headwearHex: 0xf2e8d5,
      irisHex: 0x2e211a,
      isFemale: true,
    },
  },
  {
    id: 'civ-alley-1',
    nameAr: 'عماد الدين',
    roleAr: 'طالب علم',
    districtAr: 'حارات دمشق القديمة',
    profession: 'scholar',
    familyId: 'family-mahayni',
    houseId: 'house-old-4',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-alley-2',
    walletCoins: 145,
    lifetimeEarned: 145,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 2,
    targetZ: 42,
    appearance: {
      skinHex: 0xc99c7c,
      shirtHex: 0x5c6848,
      pantsHex: 0x2d2b28,
      headwear: 'hair',
      headwearHex: 0x221b16,
      irisHex: 0x3b2a1d,
    },
  },
  {
    id: 'civ-alley-2',
    nameAr: 'سعاد المهايني',
    roleAr: 'ساكنة الحي القديم',
    districtAr: 'حارات دمشق القديمة',
    profession: 'baker',
    familyId: 'family-mahayni',
    houseId: 'house-old-4',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-alley-1',
    walletCoins: 170,
    lifetimeEarned: 170,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -3,
    targetZ: 39,
    appearance: {
      skinHex: 0xd0a382,
      shirtHex: 0x73526e,
      pantsHex: 0x282524,
      headwear: 'hijab',
      headwearHex: 0xd9cbb2,
      irisHex: 0x423322,
      isFemale: true,
    },
  },
  {
    id: 'civ-mosque-1',
    nameAr: 'الشيخ عدنان',
    roleAr: 'مؤرخ معماري',
    districtAr: 'رحبة جامع النور',
    profession: 'historian',
    familyId: 'family-nomani',
    houseId: 'house-old-2',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-nomani-wife',
    walletCoins: 210,
    lifetimeEarned: 210,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 24,
    targetZ: 10,
    appearance: {
      skinHex: 0xc09270,
      shirtHex: 0xded4c3,
      pantsHex: 0x3b352f,
      headwear: 'keffiyeh',
      headwearHex: 0xf4efe4,
      irisHex: 0x2f2117,
      hasBeard: true,
    },
  },
  {
    id: 'civ-hama-1',
    nameAr: 'رامي الحموي',
    roleAr: 'مهندس نواعير',
    districtAr: 'ضفاف العاصي',
    profession: 'engineer',
    familyId: 'family-hamawi',
    houseId: 'house-old-5',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-hama-2',
    walletCoins: 230,
    lifetimeEarned: 230,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 53.5,
    targetZ: 4,
    appearance: {
      skinHex: 0xc79876,
      shirtHex: 0x8f4a2e,
      pantsHex: 0x2c2b29,
      headwear: 'cap',
      headwearHex: 0x26292e,
      irisHex: 0x3c2e1f,
    },
  },
  {
    id: 'civ-hama-2',
    nameAr: 'ليلى العاصي',
    roleAr: 'رسامة مناظر طبيعية',
    districtAr: 'حدائق حماة',
    profession: 'painter',
    familyId: 'family-hamawi',
    houseId: 'house-old-5',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-hama-1',
    walletCoins: 195,
    lifetimeEarned: 195,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 74,
    targetZ: 16,
    appearance: {
      skinHex: 0xd6ab8b,
      shirtHex: 0x456b78,
      pantsHex: 0x2c2927,
      headwear: 'hair',
      headwearHex: 0x2b1d15,
      irisHex: 0x394b34,
      isFemale: true,
    },
  },
  {
    id: 'civ-modern-1',
    nameAr: 'الدكتور فادي',
    roleAr: 'أستاذ جامعي',
    districtAr: 'جادة الجلاء الحديثة',
    profession: 'professor',
    familyId: 'family-jalaa',
    houseId: 'house-jalaa-1',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-modern-2',
    walletCoins: 280,
    lifetimeEarned: 280,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -12,
    targetZ: -38,
    appearance: {
      skinHex: 0xc99c7c,
      shirtHex: 0x3b4859,
      pantsHex: 0x1e2024,
      headwear: 'hair',
      headwearHex: 0x241e1a,
      irisHex: 0x38281d,
      hasBeard: true,
    },
  },
  {
    id: 'civ-modern-2',
    nameAr: 'مريم الجلاء',
    roleAr: 'صحفية ثقافية',
    districtAr: 'ساحة الجلاء الحديثة',
    profession: 'journalist',
    familyId: 'family-jalaa',
    houseId: 'house-jalaa-1',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-modern-1',
    walletCoins: 245,
    lifetimeEarned: 245,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 22,
    targetZ: -42,
    appearance: {
      skinHex: 0xd4aa8c,
      shirtHex: 0xa66346,
      pantsHex: 0x222326,
      headwear: 'hair',
      headwearHex: 0x362218,
      irisHex: 0x4f3521,
      isFemale: true,
    },
  },
  {
    id: 'civ-modern-3',
    nameAr: 'طلال النوري',
    roleAr: 'مرشد سياحي',
    districtAr: 'باب السلام الشمالي',
    profession: 'tour_guide',
    familyId: 'family-nouri',
    houseId: 'house-jalaa-2',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-nouri-wife',
    walletCoins: 200,
    lifetimeEarned: 200,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 0,
    targetZ: -18,
    appearance: {
      skinHex: 0xc29270,
      shirtHex: 0x2d5e48,
      pantsHex: 0x252524,
      headwear: 'cap',
      headwearHex: 0x423326,
      irisHex: 0x332419,
    },
  },
  {
    id: 'civ-citadel-1',
    nameAr: 'حازم الحلبي',
    roleAr: 'مؤرخ في قلعة حلب',
    districtAr: 'قلعة حلب',
    profession: 'historian',
    familyId: 'family-halabi',
    houseId: 'house-old-3',
    isChild: false,
    isFemale: false,
    spouseId: null,
    walletCoins: 190,
    lifetimeEarned: 190,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -62,
    targetZ: -48,
    appearance: {
      skinHex: 0xc49574,
      shirtHex: 0x474540,
      pantsHex: 0x21201f,
      headwear: 'keffiyeh',
      headwearHex: 0xc9b99c,
      irisHex: 0x3d2a1a,
      hasBeard: true,
    },
  },
  {
    id: 'civ-plaza-4',
    nameAr: 'زينب القصار',
    roleAr: 'متسوقة وذواقة فنون',
    districtAr: 'ساحة الياسمين',
    profession: 'artisan',
    familyId: 'family-qassar',
    houseId: 'house-old-6',
    isChild: false,
    isFemale: true,
    spouseId: null,
    walletCoins: 175,
    lifetimeEarned: 175,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'shopping',
    activeShopId: 'shop-souq-clothing',
    targetX: 20,
    targetZ: 28,
    appearance: {
      skinHex: 0xd1a586,
      shirtHex: 0xc2904c,
      pantsHex: 0x282726,
      headwear: 'hijab',
      headwearHex: 0x33404d,
      irisHex: 0x2f231b,
      isFemale: true,
    },
  },
  // Added spouses for rich multi-person families
  {
    id: 'civ-halabi-wife',
    nameAr: 'هند الحلبية',
    roleAr: 'حائكة حرير',
    districtAr: 'سوق الحرير',
    profession: 'apothecary',
    familyId: 'family-halabi',
    houseId: 'house-old-3',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-damascus-3',
    walletCoins: 185,
    lifetimeEarned: 185,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -40,
    targetZ: 14,
    appearance: {
      skinHex: 0xd3a787,
      shirtHex: 0x5c3c58,
      pantsHex: 0x252325,
      headwear: 'hijab',
      headwearHex: 0xe6dac5,
      irisHex: 0x3b2a1e,
      isFemale: true,
    },
  },
  {
    id: 'civ-qassar-husband',
    nameAr: 'ماهر القصار',
    roleAr: 'عطار وحائك',
    districtAr: 'سوق الحرير',
    profession: 'apothecary',
    familyId: 'family-qassar',
    houseId: 'house-old-6',
    isChild: false,
    isFemale: false,
    spouseId: 'civ-souq-2',
    walletCoins: 205,
    lifetimeEarned: 205,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: -44,
    targetZ: 14,
    appearance: {
      skinHex: 0xc49473,
      shirtHex: 0x3b584d,
      pantsHex: 0x2b2926,
      headwear: 'keffiyeh',
      headwearHex: 0xebe2d0,
      irisHex: 0x2f2218,
      hasBeard: true,
    },
  },
  {
    id: 'civ-nomani-wife',
    nameAr: 'وداد النعماني',
    roleAr: 'طاهية ومطرزة',
    districtAr: 'رحبة جامع النور',
    profession: 'artisan',
    familyId: 'family-nomani',
    houseId: 'house-old-2',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-mosque-1',
    walletCoins: 160,
    lifetimeEarned: 160,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 22,
    targetZ: 17,
    appearance: {
      skinHex: 0xcfa281,
      shirtHex: 0x9b5a3c,
      pantsHex: 0x292523,
      headwear: 'hijab',
      headwearHex: 0xf1e6d2,
      irisHex: 0x3f2d1e,
      isFemale: true,
    },
  },
  {
    id: 'civ-nouri-wife',
    nameAr: 'رنا النوري',
    roleAr: 'أمينة مكتبة',
    districtAr: 'جادة الجلاء الحديثة',
    profession: 'librarian',
    familyId: 'family-nouri',
    houseId: 'house-jalaa-2',
    isChild: false,
    isFemale: true,
    spouseId: 'civ-modern-3',
    walletCoins: 215,
    lifetimeEarned: 215,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'working',
    activeShopId: null,
    targetX: 14,
    targetZ: -48,
    appearance: {
      skinHex: 0xd8ad8d,
      shirtHex: 0x3d5c78,
      pantsHex: 0x21242b,
      headwear: 'hair',
      headwearHex: 0x2b1e16,
      irisHex: 0x364430,
      isFemale: true,
    },
  },
  // Children living in houses and playing in safe plazas
  {
    id: 'civ-child-karim',
    nameAr: 'كريم الدمشقي',
    roleAr: 'طفل · يحب اللعب في الساحة',
    districtAr: 'ساحة الياسمين',
    profession: 'child',
    familyId: 'family-damasqi',
    houseId: 'house-old-1',
    isChild: true,
    isFemale: false,
    spouseId: null,
    walletCoins: 15,
    lifetimeEarned: 15,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: -4.5,
    targetZ: 16.5,
    appearance: {
      skinHex: 0xd0a282,
      shirtHex: 0x3b82f6,
      pantsHex: 0x293241,
      headwear: 'cap',
      headwearHex: 0x1d4ed8,
      irisHex: 0x3a2618,
    },
  },
  {
    id: 'civ-child-sara',
    nameAr: 'سارة الحلبية',
    roleAr: 'طفلة · تلعب قرب السوق',
    districtAr: 'سوق الحرير',
    profession: 'child',
    familyId: 'family-halabi',
    houseId: 'house-old-3',
    isChild: true,
    isFemale: true,
    spouseId: null,
    walletCoins: 14,
    lifetimeEarned: 14,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: -24,
    targetZ: 13,
    appearance: {
      skinHex: 0xd6aa8a,
      shirtHex: 0xec4899,
      pantsHex: 0x312b38,
      headwear: 'hair',
      headwearHex: 0x2d1d14,
      irisHex: 0x3b2a1e,
      isFemale: true,
    },
  },
  {
    id: 'civ-child-omar',
    nameAr: 'عمر القصار',
    roleAr: 'طفل · يمرح في الحارة',
    districtAr: 'حارات دمشق القديمة',
    profession: 'child',
    familyId: 'family-qassar',
    houseId: 'house-old-6',
    isChild: true,
    isFemale: false,
    spouseId: null,
    walletCoins: 12,
    lifetimeEarned: 12,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: 0,
    targetZ: 44,
    appearance: {
      skinHex: 0xcaa07f,
      shirtHex: 0xeab308,
      pantsHex: 0x292524,
      headwear: 'hair',
      headwearHex: 0x231914,
      irisHex: 0x2f2218,
    },
  },
  {
    id: 'civ-child-lana',
    nameAr: 'لانا المهايني',
    roleAr: 'طفلة · تلعب قرب الساحة',
    districtAr: 'ساحة الياسمين',
    profession: 'child',
    familyId: 'family-mahayni',
    houseId: 'house-old-4',
    isChild: true,
    isFemale: true,
    spouseId: null,
    walletCoins: 16,
    lifetimeEarned: 16,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: 5.5,
    targetZ: 16.5,
    appearance: {
      skinHex: 0xd4a889,
      shirtHex: 0x10b981,
      pantsHex: 0x262928,
      headwear: 'hair',
      headwearHex: 0x332016,
      irisHex: 0x423322,
      isFemale: true,
    },
  },
  {
    id: 'civ-child-tamer',
    nameAr: 'تامر الحموي',
    roleAr: 'طفل · يلهو قرب النهر',
    districtAr: 'ضفاف العاصي',
    profession: 'child',
    familyId: 'family-hamawi',
    houseId: 'house-old-5',
    isChild: true,
    isFemale: false,
    spouseId: null,
    walletCoins: 15,
    lifetimeEarned: 15,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: 72,
    targetZ: 13,
    appearance: {
      skinHex: 0xce9f7e,
      shirtHex: 0xf97316,
      pantsHex: 0x27272a,
      headwear: 'cap',
      headwearHex: 0xb45309,
      irisHex: 0x3c2e1f,
    },
  },
  {
    id: 'civ-child-zayd',
    nameAr: 'زيد الجلاء',
    roleAr: 'طفل · يلعب في الجادة',
    districtAr: 'جادة الجلاء الحديثة',
    profession: 'child',
    familyId: 'family-jalaa',
    houseId: 'house-jalaa-1',
    isChild: true,
    isFemale: false,
    spouseId: null,
    walletCoins: 18,
    lifetimeEarned: 18,
    taxesPaid: 0,
    spentAtShops: 0,
    status: 'playing',
    activeShopId: null,
    targetX: 18,
    targetZ: -39,
    appearance: {
      skinHex: 0xd2a484,
      shirtHex: 0x06b6d4,
      pantsHex: 0x1e293b,
      headwear: 'hair',
      headwearHex: 0x241a14,
      irisHex: 0x38281d,
    },
  },
];

export interface RawCityShopVisualRoutingSpec {
  shopId: string;
  buildingId: string | null;
  keeperNpcId: string;
  doorOutside: { x: number; z: number };
  doorInside: { x: number; z: number };
  browseSpots: Array<{ x: number; z: number }>;
  counterSpot: { x: number; z: number };
  counterYaw: number;
  goodsAr: string[];
  priceRange: [number, number];
}

export const RAW_CITY_SHOP_ROUTING: Record<string, RawCityShopVisualRoutingSpec> = {
  'shop-souq-food': {
    shopId: 'shop-souq-food',
    buildingId: 'bldg-hoodie',
    keeperNpcId: 'npc-keeper-food',
    doorOutside: { x: -68, z: 20.7 },
    doorInside: { x: -68, z: 24.4 },
    browseSpots: [
      { x: -64.2, z: 27.3 },
      { x: -62.6, z: 29.9 },
      { x: -66.2, z: 28.5 },
    ],
    counterSpot: { x: -61.6, z: 27.9 },
    counterYaw: -Math.PI / 2,
    goodsAr: ['خبز دمشقي طازج', 'مؤونة وفستق حلبي', 'زيت زيتون وعسل', 'وجبة شامية ساخنة'],
    priceRange: [16, 36],
  },
  'shop-souq-clothing': {
    shopId: 'shop-souq-clothing',
    buildingId: 'bldg-hoodie',
    keeperNpcId: 'npc-keeper-clothing',
    doorOutside: { x: -68, z: 20.7 },
    doorInside: { x: -68, z: 24.4 },
    browseSpots: [
      { x: -71.8, z: 27.3 },
      { x: -73.0, z: 30.0 },
      { x: -70.0, z: 28.7 },
    ],
    counterSpot: { x: -74.4, z: 27.9 },
    counterYaw: Math.PI / 2,
    goodsAr: ['عباءة حريرية', 'هودي أزرق أنيق', 'وشاح دمشقي مطرّز', 'سترة مسائية'],
    priceRange: [24, 52],
  },
  'shop-upgrade-workshop': {
    shopId: 'shop-upgrade-workshop',
    buildingId: 'bldg-upgrade',
    keeperNpcId: 'npc-keeper-upgrade',
    doorOutside: { x: 28.5, z: 32.1 },
    doorInside: { x: 28.5, z: 35.9 },
    browseSpots: [
      { x: 30.7, z: 37.0 },
      { x: 27.7, z: 37.0 },
    ],
    counterSpot: { x: 30.0, z: 38.5 },
    counterYaw: 0,
    goodsAr: ['حجر شحذ حلبي', 'صقل نصل فولاذي', 'تلميع درع جلدي', 'أداة صيانة للسيوف'],
    priceRange: [28, 58],
  },
  'shop-khan-market': {
    shopId: 'shop-khan-market',
    buildingId: 'bldg-market',
    keeperNpcId: 'npc-keeper-market',
    doorOutside: { x: -61.5, z: 7.7 },
    doorInside: { x: -61.5, z: 4.1 },
    browseSpots: [
      { x: -63.2, z: 3.1 },
      { x: -59.8, z: 3.0 },
    ],
    counterSpot: { x: -61.5, z: 1.0 },
    counterYaw: Math.PI,
    goodsAr: ['صندوق مؤن وتوابل', 'قهوة شامية فاخرة', 'معدات سفر وتجارة', 'حزمة إمداد يومية'],
    priceRange: [22, 48],
  },
  'shop-harir-bazaar': {
    shopId: 'shop-harir-bazaar',
    buildingId: null,
    keeperNpcId: 'civ-damascus-3',
    doorOutside: { x: -26.5, z: 14.0 },
    doorInside: { x: -31.5, z: 13.8 },
    browseSpots: [
      { x: -31.0, z: 11.4 },
      { x: -35.0, z: 16.4 },
      { x: -42.5, z: 12.0 },
    ],
    counterSpot: { x: -34.5, z: 13.4 },
    counterYaw: Math.atan2(0.5, 0.6),
    goodsAr: ['قماش حريري ملون', 'مبخرة نحاسية', 'عطور دمشقية', 'تطريز يدوي فاخر'],
    priceRange: [20, 46],
  },
};

export function getShopScheduleAndTraffic(
  shopId: string,
  hour: number,
  isEmergency: boolean,
): { isOpen: boolean; demandWeight: number; targetVisitorsCap: number } {
  if (isEmergency) {
    return { isOpen: false, demandWeight: 0, targetVisitorsCap: 0 };
  }
  const h = ((hour % 24) + 24) % 24;
  // Nighttime closed window (20:00 -> 06:00) aligned with automatic Day/Night cycle
  if (h >= 20.0 || h < 6.2) {
    return { isOpen: false, demandWeight: 0, targetVisitorsCap: 0 };
  }

  switch (shopId) {
    case 'shop-souq-food': {
      // Bakeries & food stalls open earliest & peak morning + early evening
      const open = h >= 6.2 && h < 19.95;
      const weight = h < 11.5 ? 3.2 : h >= 17.0 ? 2.9 : 2.1;
      const cap = h < 11.5 || h >= 17.0 ? 3 : 2;
      return { isOpen: open, demandWeight: open ? weight : 0, targetVisitorsCap: open ? cap : 0 };
    }
    case 'shop-harir-bazaar': {
      const open = h >= 7.0 && h < 19.8;
      const weight = h >= 11.0 && h < 17.0 ? 2.8 : 2.2;
      return { isOpen: open, demandWeight: open ? weight : 0, targetVisitorsCap: open ? 2 : 0 };
    }
    case 'shop-khan-market': {
      const open = h >= 7.2 && h < 19.9;
      const weight = h >= 11.5 && h < 17.5 ? 2.9 : 2.0;
      const cap = h >= 11.5 && h < 17.5 ? 3 : 2;
      return { isOpen: open, demandWeight: open ? weight : 0, targetVisitorsCap: open ? cap : 0 };
    }
    case 'shop-upgrade-workshop': {
      // Craft forge works daytime till evening dusk
      const open = h >= 7.5 && h < 19.5;
      const weight = h >= 11.5 && h < 17.0 ? 2.5 : 1.5;
      return { isOpen: open, demandWeight: open ? weight : 0, targetVisitorsCap: open ? 2 : 0 };
    }
    case 'shop-souq-clothing': {
      // Clothing boutique peaks afternoon & early evening
      const open = h >= 8.0 && h < 19.95;
      const weight = h >= 16.5 ? 3.1 : h >= 12.0 ? 2.4 : 1.3;
      const cap = h >= 16.5 ? 3 : 2;
      return { isOpen: open, demandWeight: open ? weight : 0, targetVisitorsCap: open ? cap : 0 };
    }
    default:
      return { isOpen: true, demandWeight: 1.5, targetVisitorsCap: 2 };
  }
}

export const RAW_CITY_INITIAL_SHOPS: RawCityShopEconomyState[] = [
  {
    id: 'shop-souq-food',
    nameAr: 'ركن الطعام — المتجر الكبير',
    shopType: 'food',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    x: -61.6,
    z: 26.4,
    totalRevenue: 0,
    totalProfit: 0,
    taxPaidTotal: 0,
    resourceUnits: 45,
    transactionsCount: 0,
    lastBuyerNameAr: null,
    isOpen: true,
    activeVisitorsCount: 0,
    lastSaleAtMs: 0,
  },
  {
    id: 'shop-souq-clothing',
    nameAr: 'ركن الأزياء والهودي — المتجر',
    shopType: 'clothing',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    x: -74.4,
    z: 26.4,
    totalRevenue: 0,
    totalProfit: 0,
    taxPaidTotal: 0,
    resourceUnits: 32,
    transactionsCount: 0,
    lastBuyerNameAr: null,
    isOpen: true,
    activeVisitorsCount: 0,
    lastSaleAtMs: 0,
  },
  {
    id: 'shop-upgrade-workshop',
    nameAr: 'ورشة الصقل والتطوير',
    shopType: 'upgrade',
    districtAr: 'منطقة التطويرات والظلال',
    x: 28.5,
    z: 37.0,
    totalRevenue: 0,
    totalProfit: 0,
    taxPaidTotal: 0,
    resourceUnits: 28,
    transactionsCount: 0,
    lastBuyerNameAr: null,
    lastSaleAtMs: 0,
    isOpen: true,
    activeVisitorsCount: 0,
  },
  {
    id: 'shop-khan-market',
    nameAr: 'خان العاصي للتجارة',
    shopType: 'market',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    x: -61.5,
    z: 2.5,
    totalRevenue: 0,
    totalProfit: 0,
    taxPaidTotal: 0,
    resourceUnits: 50,
    transactionsCount: 0,
    lastBuyerNameAr: null,
    isOpen: true,
    activeVisitorsCount: 0,
    lastSaleAtMs: 0,
  },
  {
    id: 'shop-harir-bazaar',
    nameAr: 'أكشاك سوق الحرير',
    shopType: 'hoodie',
    districtAr: 'منطقة المحلات · الشارع التجاري',
    x: -34.5,
    z: 13.4,
    totalRevenue: 0,
    totalProfit: 0,
    taxPaidTotal: 0,
    resourceUnits: 38,
    transactionsCount: 0,
    lastBuyerNameAr: null,
    isOpen: true,
    activeVisitorsCount: 0,
    lastSaleAtMs: 0,
  },
];

export function createDefaultRawCityLifeState(nowMs = Date.now()): RawCityLifeSaveState {
  const houses = RAW_CITY_INITIAL_HOUSES.map((h) => ({
    ...h,
    residentIds: [...h.residentIds],
  }));
  const families = RAW_CITY_INITIAL_FAMILIES.map((f) => ({
    ...f,
    headIds: [...f.headIds],
    memberIds: [...f.memberIds],
    childIds: [...f.childIds],
  }));
  const citizens = RAW_CITY_INITIAL_CITIZENS.map((c) => ({
    ...c,
    appearance: { ...c.appearance },
  }));
  const shops = RAW_CITY_INITIAL_SHOPS.map((s) => ({ ...s }));
  const totalWallet = citizens.reduce((sum, c) => sum + c.walletCoins, 0);

  return {
    cityDay: 1,
    cityClockHour: 9.0,
    dailyPhase: 'morning',
    citizensTotalMoneyCollected: totalWallet,
    totalTaxesCollected: 0,
    totalShopProfits: 0,
    totalShopRevenue: 0,
    totalCityIncome: 0,
    treasuryAvailable: 0,
    treasuryCollectedByPlayer: 0,
    taxRatePct: 15,
    totalServiceFees: 0,
    totalResourceIncome: 0,
    totalExpenses: 0,
    todayIncome: 0,
    todayExpenses: 0,
    lastDayIncome: 0,
    lastDayExpenses: 0,
    netProfit: 0,
    commercialResources: shops.reduce((sum, s) => sum + s.resourceUnits, 0),
    baselinePopulation: citizens.length,
    baselineIncomePerCycle: 120,
    lastCycleIncome: 0,
    populationGrowthPct: 0,
    incomeGrowthPct: 0,
    lastTaxCollectionDay: 1,
    nextGrowthCheckAtMs: nowMs + 55_000,
    extraBuiltHouses: 0,
    ledgerSeq: 1,
    houses,
    families,
    citizens,
    shops,
    ledger: [
      {
        id: 'ledger-init-1',
        seq: 1,
        timestampMs: nowMs,
        dayNumber: 1,
        clockLabel: '09:00',
        category: 'growth',
        titleAr: 'افتتاح سجل إدارة KIRO CITY',
        amount: 0,
        sourceAr: 'مكتب إدارة المدينة',
      },
    ],
  };
}

function clampNum(v: unknown, fallback: number, min = 0, max = 1e12): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampInt(v: unknown, fallback: number, min = 0, max = 1e9): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.max(min, Math.min(max, n));
}

const VALID_PROFESSIONS = new Set<RawCityProfessionId>(Object.keys(RAW_CITY_WORKPLACES) as RawCityProfessionId[]);
const VALID_LEDGER_CATEGORIES = new Set<RawCityLedgerCategory>([
  'tax',
  'shop_profit',
  'wage',
  'trade',
  'growth',
  'treasury_collect',
  'investment',
  'service_fee',
  'resource_prod',
  'expense',
  'build_repair',
]);

export function makeExtraHouseSpec(index: number): RawCityHouseState {
  const idx = Math.max(1, Math.min(RAW_CITY_MAX_EXTRA_HOUSES, index));
  const spots: Array<{ nameAr: string; districtAr: string; doorX: number; doorZ: number }> = [
    { nameAr: 'شقق بوابة الياسمين الجديدة', districtAr: 'ساحة الياسمين', doorX: -28, doorZ: 48.0 },
    { nameAr: 'مجمع النور السكني الحديث', districtAr: 'رحبة جامع النور', doorX: 30, doorZ: 48.0 },
    { nameAr: 'أجنحة ضفاف العاصي السكنية', districtAr: 'ضفاف العاصي', doorX: 50, doorZ: 14 },
    { nameAr: 'أبراج الجلاء السكنية', districtAr: 'جادة الجلاء', doorX: 4, doorZ: 48.0 },
  ];
  const sp = spots[(idx - 1) % spots.length];
  return {
    id: `house-expand-${idx}`,
    nameAr: sp.nameAr,
    districtAr: sp.districtAr,
    doorX: sp.doorX,
    doorZ: sp.doorZ,
    capacity: 4,
    occupied: false,
    familyId: null,
    residentIds: [],
    monthlyRentCoins: 75 + idx * 8,
    builtByPlayer: true,
  };
}

/**
 * Deduplicates houses, families, citizens, shops, and ledger entries strictly by ID,
 * preserves all 14 canonical KIRO CITY citizens, and reconciles occupancy counters.
 */
export function normalizeRawCityLifeState(
  raw: Partial<RawCityLifeSaveState> | null | undefined,
  nowMs = Date.now(),
): RawCityLifeSaveState {
  const defaults = createDefaultRawCityLifeState(nowMs);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  // 1. Houses (canonical + player-built, strictly deduplicated by id)
  const houseMap = new Map<string, RawCityHouseState>();
  for (const baseH of defaults.houses) {
    houseMap.set(baseH.id, { ...baseH, residentIds: [] });
  }
  if (Array.isArray(raw.houses)) {
    for (const entry of raw.houses) {
      if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !entry.id) continue;
      const existing = houseMap.get(entry.id);
      if (existing) {
        houseMap.set(entry.id, {
          ...existing,
          monthlyRentCoins: clampInt(entry.monthlyRentCoins, existing.monthlyRentCoins, 10, 5000),
          builtByPlayer: Boolean(existing.builtByPlayer || entry.builtByPlayer),
          residentIds: [],
        });
      } else if (entry.id.startsWith('house-expand-') && houseMap.size < RAW_CITY_INITIAL_HOUSES.length + RAW_CITY_MAX_EXTRA_HOUSES) {
        houseMap.set(entry.id, {
          id: entry.id.slice(0, 64),
          nameAr: typeof entry.nameAr === 'string' && entry.nameAr.trim() ? entry.nameAr.slice(0, 80) : 'مبنى سكني جديد',
          districtAr: typeof entry.districtAr === 'string' && entry.districtAr.trim() ? entry.districtAr.slice(0, 60) : 'ساحة الياسمين',
          doorX: clampNum(entry.doorX, -16, -90, 90),
          doorZ: clampNum(entry.doorZ, 44, -85, 72),
          capacity: clampInt(entry.capacity, 4, 2, 8),
          occupied: false,
          familyId: null,
          residentIds: [],
          monthlyRentCoins: clampInt(entry.monthlyRentCoins, 75, 10, 5000),
          builtByPlayer: true,
        });
      }
    }
  }

  // Ensure extraBuiltHouses count also creates missing expand houses cleanly
  const extraBuilt = clampInt(raw.extraBuiltHouses, 0, 0, RAW_CITY_MAX_EXTRA_HOUSES);
  for (let i = 1; i <= extraBuilt; i++) {
    const expId = `house-expand-${i}`;
    if (!houseMap.has(expId)) {
      houseMap.set(expId, makeExtraHouseSpec(i));
    }
  }

  // 2. Families (deduplicated by id)
  const familyMap = new Map<string, RawCityFamilyState>();
  for (const baseF of defaults.families) {
    familyMap.set(baseF.id, {
      ...baseF,
      headIds: [],
      memberIds: [],
      childIds: [],
    });
  }
  if (Array.isArray(raw.families)) {
    for (const entry of raw.families) {
      if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !entry.id) continue;
      const existing = familyMap.get(entry.id);
      const validHouseId = typeof entry.houseId === 'string' && houseMap.has(entry.houseId)
        ? entry.houseId
        : (existing?.houseId ?? 'house-old-1');
      familyMap.set(entry.id, {
        id: entry.id.slice(0, 64),
        surnameAr:
          typeof entry.surnameAr === 'string' && entry.surnameAr.trim()
            ? entry.surnameAr.slice(0, 64)
            : (existing?.surnameAr ?? 'عائلة جديدة'),
        houseId: validHouseId,
        headIds: [],
        memberIds: [],
        childIds: [],
        sharedSavings: clampNum(entry.sharedSavings, existing?.sharedSavings ?? 200, 0, 1e9),
        taxesPaidTotal: clampNum(entry.taxesPaidTotal, 0, 0, 1e9),
      });
    }
  }

  // 3. Citizens (deduplicated by id, canonical defaults always preserved)
  const citizenMap = new Map<string, RawCityCitizenState>();
  const rawCitizenById = new Map<string, Partial<RawCityCitizenState>>();
  if (Array.isArray(raw.citizens)) {
    for (const c of raw.citizens) {
      if (c && typeof c === 'object' && typeof c.id === 'string' && c.id && !rawCitizenById.has(c.id)) {
        rawCitizenById.set(c.id, c);
      }
    }
  }

  // Populate all canonical citizens first (merged with saved progress)
  for (const baseC of defaults.citizens) {
    const saved = rawCitizenById.get(baseC.id);
    if (!saved) {
      citizenMap.set(baseC.id, { ...baseC, appearance: { ...baseC.appearance } });
      continue;
    }
    const validHouseId = typeof saved.houseId === 'string' && houseMap.has(saved.houseId) ? saved.houseId : baseC.houseId;
    const validFamilyId = typeof saved.familyId === 'string' && familyMap.has(saved.familyId) ? saved.familyId : baseC.familyId;
    const validProf =
      typeof saved.profession === 'string' && VALID_PROFESSIONS.has(saved.profession as RawCityProfessionId)
        ? (saved.profession as RawCityProfessionId)
        : baseC.profession;
    citizenMap.set(baseC.id, {
      ...baseC,
      familyId: validFamilyId,
      houseId: validHouseId,
      profession: validProf,
      walletCoins: clampNum(saved.walletCoins, baseC.walletCoins, 0, 1e8),
      lifetimeEarned: clampNum(saved.lifetimeEarned, baseC.lifetimeEarned, 0, 1e9),
      taxesPaid: clampNum(saved.taxesPaid, 0, 0, 1e8),
      spentAtShops: clampNum(saved.spentAtShops, 0, 0, 1e8),
      status:
        saved.status === 'awake_home' ||
        saved.status === 'commuting' ||
        saved.status === 'working' ||
        saved.status === 'shopping' ||
        saved.status === 'playing' ||
        saved.status === 'socializing' ||
        saved.status === 'returning_home' ||
        saved.status === 'sleeping' ||
        saved.status === 'fleeing' ||
        saved.status === 'sheltered'
          ? saved.status
          : baseC.status,
      activeShopId: typeof saved.activeShopId === 'string' ? saved.activeShopId : null,
      shopVisitStage:
        saved.shopVisitStage === 'to_door' ||
        saved.shopVisitStage === 'browsing' ||
        saved.shopVisitStage === 'at_counter' ||
        saved.shopVisitStage === 'exiting'
          ? saved.shopVisitStage
          : null,
      targetX: clampNum(saved.targetX, baseC.targetX, -95, 95),
      targetZ: clampNum(saved.targetZ, baseC.targetZ, -85, 72),
      appearance: { ...baseC.appearance },
    });
  }

  // Add organically grown citizens (up to RAW_CITY_MAX_POPULATION_CAP)
  for (const [cid, saved] of rawCitizenById.entries()) {
    if (citizenMap.has(cid)) continue;
    if (citizenMap.size >= RAW_CITY_MAX_POPULATION_CAP) break;
    const houseId = typeof saved.houseId === 'string' && houseMap.has(saved.houseId) ? saved.houseId : 'house-vacant-1';
    const familyId = typeof saved.familyId === 'string' && familyMap.has(saved.familyId) ? saved.familyId : 'family-damasqi';
    const isChild = Boolean(saved.isChild);
    const prof: RawCityProfessionId =
      isChild
        ? 'child'
        : typeof saved.profession === 'string' && VALID_PROFESSIONS.has(saved.profession as RawCityProfessionId)
          ? (saved.profession as RawCityProfessionId)
          : 'artisan';
    const app = saved.appearance && typeof saved.appearance === 'object' ? saved.appearance : undefined;
    citizenMap.set(cid.slice(0, 64), {
      id: cid.slice(0, 64),
      nameAr: typeof saved.nameAr === 'string' && saved.nameAr.trim() ? saved.nameAr.slice(0, 48) : 'ساكن جديد',
      roleAr: typeof saved.roleAr === 'string' && saved.roleAr.trim() ? saved.roleAr.slice(0, 48) : RAW_CITY_WORKPLACES[prof].titleAr,
      districtAr:
        typeof saved.districtAr === 'string' && saved.districtAr.trim()
          ? saved.districtAr.slice(0, 48)
          : RAW_CITY_WORKPLACES[prof].districtAr,
      profession: prof,
      familyId,
      houseId,
      isChild,
      isFemale: Boolean(saved.isFemale),
      spouseId: typeof saved.spouseId === 'string' ? saved.spouseId : null,
      walletCoins: clampNum(saved.walletCoins, isChild ? 10 : 120, 0, 1e8),
      lifetimeEarned: clampNum(saved.lifetimeEarned, isChild ? 10 : 120, 0, 1e9),
      taxesPaid: clampNum(saved.taxesPaid, 0, 0, 1e8),
      spentAtShops: clampNum(saved.spentAtShops, 0, 0, 1e8),
      status: isChild ? 'playing' : 'working',
      activeShopId: null,
      targetX: clampNum(saved.targetX, RAW_CITY_WORKPLACES[prof].x, -95, 95),
      targetZ: clampNum(saved.targetZ, RAW_CITY_WORKPLACES[prof].z, -85, 72),
      appearance: {
        skinHex: clampInt(app?.skinHex, 0xd0a282, 0, 0xffffff),
        shirtHex: clampInt(app?.shirtHex, 0x3b6359, 0, 0xffffff),
        pantsHex: clampInt(app?.pantsHex, 0x292826, 0, 0xffffff),
        headwear:
          app?.headwear === 'hair' || app?.headwear === 'keffiyeh' || app?.headwear === 'hijab' || app?.headwear === 'cap'
            ? app.headwear
            : isChild
              ? 'hair'
              : saved.isFemale
                ? 'hijab'
                : 'hair',
        headwearHex: clampInt(app?.headwearHex, 0x2c2018, 0, 0xffffff),
        irisHex: clampInt(app?.irisHex, 0x3a2618, 0, 0xffffff),
        hasBeard: !isChild && !saved.isFemale && Boolean(app?.hasBeard),
        isFemale: Boolean(saved.isFemale || app?.isFemale),
      },
    });
  }

  const citizens = Array.from(citizenMap.values());

  // Reconcile houses & families membership cleanly from deduplicated citizens
  for (const h of houseMap.values()) {
    h.residentIds = [];
    h.familyId = null;
    h.occupied = false;
  }
  for (const f of familyMap.values()) {
    f.memberIds = [];
    f.headIds = [];
    f.childIds = [];
  }
  for (const c of citizens) {
    const fam = familyMap.get(c.familyId);
    if (fam) {
      fam.memberIds.push(c.id);
      if (c.isChild) fam.childIds.push(c.id);
      else if (fam.headIds.length < 2) fam.headIds.push(c.id);
    }
    const house = houseMap.get(c.houseId);
    if (house) {
      house.residentIds.push(c.id);
      house.occupied = true;
      if (!house.familyId) house.familyId = c.familyId;
    }
  }

  // 4. Shops (deduplicated)
  const shopMap = new Map<string, RawCityShopEconomyState>();
  for (const baseS of defaults.shops) {
    shopMap.set(baseS.id, { ...baseS });
  }
  if (Array.isArray(raw.shops)) {
    for (const s of raw.shops) {
      if (!s || typeof s !== 'object' || typeof s.id !== 'string') continue;
      const existing = shopMap.get(s.id);
      if (!existing) continue;
      shopMap.set(s.id, {
        ...existing,
        totalRevenue: clampNum(s.totalRevenue, 0, 0, 1e10),
        totalProfit: clampNum(s.totalProfit, 0, 0, 1e10),
        taxPaidTotal: clampNum(s.taxPaidTotal, 0, 0, 1e10),
        resourceUnits: clampInt(s.resourceUnits, existing.resourceUnits, 0, 1e7),
        transactionsCount: clampInt(s.transactionsCount, 0, 0, 1e8),
        lastBuyerNameAr:
          typeof s.lastBuyerNameAr === 'string' && s.lastBuyerNameAr.trim()
            ? s.lastBuyerNameAr.slice(0, 48)
            : null,
        isOpen: typeof s.isOpen === 'boolean' ? s.isOpen : true,
        activeVisitorsCount: clampInt(s.activeVisitorsCount, 0, 0, 100),
        lastSaleAtMs: clampInt(s.lastSaleAtMs, 0, 0, 9e15),
      });
    }
  }

  // 5. Ledger (deduplicated by id, capped at 60)
  const ledgerMap = new Map<string, RawCityLedgerEntry>();
  if (Array.isArray(raw.ledger)) {
    for (const l of raw.ledger) {
      if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !l.id || ledgerMap.has(l.id)) continue;
      ledgerMap.set(l.id, {
        id: l.id.slice(0, 64),
        seq: clampInt(l.seq, 1, 1, 1e9),
        timestampMs: clampInt(l.timestampMs, nowMs, 0, 9e15),
        dayNumber: clampInt(l.dayNumber, 1, 1, 1e6),
        clockLabel: typeof l.clockLabel === 'string' ? l.clockLabel.slice(0, 10) : '09:00',
        category:
          typeof l.category === 'string' && VALID_LEDGER_CATEGORIES.has(l.category as RawCityLedgerCategory)
            ? (l.category as RawCityLedgerCategory)
            : 'tax',
        titleAr: typeof l.titleAr === 'string' ? l.titleAr.slice(0, 96) : 'إيراد مدني',
        amount: clampNum(l.amount, 0, 0, 1e9),
        sourceAr: typeof l.sourceAr === 'string' ? l.sourceAr.slice(0, 64) : 'KIRO CITY',
      });
    }
  }
  const ledger =
    ledgerMap.size > 0
      ? Array.from(ledgerMap.values())
          .sort((a, b) => b.seq - a.seq)
          .slice(0, 60)
      : defaults.ledger;

  const cityClockHour = clampNum(raw.cityClockHour, defaults.cityClockHour, 0, 23.99);
  const shops = Array.from(shopMap.values());
  const houses = Array.from(houseMap.values());
  const families = Array.from(familyMap.values()).filter((f) => f.memberIds.length > 0 || defaults.families.some((df) => df.id === f.id));

  const computedTotalTaxes = clampNum(raw.totalTaxesCollected, 0, 0, 1e11);
  const computedShopProfits = clampNum(raw.totalShopProfits, 0, 0, 1e11);
  const computedServiceFees = clampNum(raw.totalServiceFees, 0, 0, 1e11);
  const computedResourceIncome = clampNum(raw.totalResourceIncome, 0, 0, 1e11);
  const computedExpenses = clampNum(raw.totalExpenses, 0, 0, 1e11);
  const computedCityIncome = Math.max(
    clampNum(
      raw.totalCityIncome,
      computedTotalTaxes + computedShopProfits + computedServiceFees + computedResourceIncome,
      0,
      1e11,
    ),
    computedTotalTaxes + computedShopProfits + computedServiceFees + computedResourceIncome,
  );
  const taxRatePct = clampInt(raw.taxRatePct, 15, 0, 300);
  const todayIncome = clampNum(raw.todayIncome, 0, 0, 1e11);
  const todayExpenses = clampNum(raw.todayExpenses, 0, 0, 1e11);
  const lastDayIncome = clampNum(raw.lastDayIncome, 0, 0, 1e11);
  const lastDayExpenses = clampNum(raw.lastDayExpenses, 0, 0, 1e11);

  return {
    cityDay: clampInt(raw.cityDay, 1, 1, 1e6),
    cityClockHour,
    dailyPhase: getDailyPhaseFromHour(cityClockHour),
    citizensTotalMoneyCollected: Math.round(citizens.reduce((sum, c) => sum + c.walletCoins, 0)),
    totalTaxesCollected: Math.round(computedTotalTaxes),
    totalShopProfits: Math.round(computedShopProfits),
    totalShopRevenue: Math.round(clampNum(raw.totalShopRevenue, 0, 0, 1e11)),
    totalCityIncome: Math.round(computedCityIncome),
    treasuryAvailable: Math.round(clampNum(raw.treasuryAvailable, 0, 0, 1e11)),
    treasuryCollectedByPlayer: Math.round(clampNum(raw.treasuryCollectedByPlayer, 0, 0, 1e11)),
    taxRatePct,
    totalServiceFees: Math.round(computedServiceFees),
    totalResourceIncome: Math.round(computedResourceIncome),
    totalExpenses: Math.round(computedExpenses),
    todayIncome: Math.round(todayIncome),
    todayExpenses: Math.round(todayExpenses),
    lastDayIncome: Math.round(lastDayIncome),
    lastDayExpenses: Math.round(lastDayExpenses),
    netProfit: Math.round(computedCityIncome - computedExpenses),
    commercialResources: Math.round(
      Math.max(
        clampNum(raw.commercialResources, 0, 0, 1e9),
        shops.reduce((sum, s) => sum + s.resourceUnits, 0),
      ),
    ),
    baselinePopulation: defaults.baselinePopulation,
    baselineIncomePerCycle: defaults.baselineIncomePerCycle,
    lastCycleIncome: Math.round(clampNum(raw.lastCycleIncome, 0, 0, 1e9)),
    populationGrowthPct: Number(
      (((citizens.length - defaults.baselinePopulation) / Math.max(1, defaults.baselinePopulation)) * 100).toFixed(1),
    ),
    incomeGrowthPct: clampNum(raw.incomeGrowthPct, 0, 0, 10000),
    lastTaxCollectionDay: clampInt(raw.lastTaxCollectionDay, 1, 1, 1e6),
    nextGrowthCheckAtMs: clampInt(raw.nextGrowthCheckAtMs, nowMs + 55_000, 0, 9e15),
    extraBuiltHouses: houses.filter((h) => h.builtByPlayer).length,
    ledgerSeq: clampInt(raw.ledgerSeq, ledger.reduce((m, l) => Math.max(m, l.seq), 1), 1, 1e9),
    houses,
    families,
    citizens,
    shops,
    ledger,
  };
}
