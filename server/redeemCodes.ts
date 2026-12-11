import crypto from 'node:crypto';
import type { RedeemRewardPayload } from '../src/types/game.ts';

interface RedeemCodeSpec {
  code: string;
  titleAr: string;
  summaryAr: string;
  buildReward: () => Omit<RedeemRewardPayload, 'code' | 'titleAr' | 'summaryAr'>;
}

interface ShadowRandomPoolEntry {
  nameAr: string;
  nameEn: string;
  attackPower: number;
  hp: number;
  speed: number;
}

const RANDOM_S_POOL: ShadowRandomPoolEntry[] = [
  { nameAr: 'قائد الظلال الملكي', nameEn: 'Royal Shadow Commander', attackPower: 420, hp: 5_200, speed: 9.2 },
  { nameAr: 'سيف العدم الظلي', nameEn: 'Voidblade Shadow', attackPower: 460, hp: 5_600, speed: 9.5 },
  { nameAr: 'ناب الغسق الأعلى', nameEn: 'High Dusk Fang', attackPower: 445, hp: 5_400, speed: 9.8 },
  { nameAr: 'فارس الرماد القرمزي', nameEn: 'Crimson Ash Knight', attackPower: 480, hp: 5_900, speed: 9.0 },
];

const RANDOM_SS_POOL: ShadowRandomPoolEntry[] = [
  { nameAr: 'إمبراطور العتمة', nameEn: 'Darkness Emperor', attackPower: 1_850, hp: 18_500, speed: 10.6 },
  { nameAr: 'لورد البرق الأسود', nameEn: 'Black Thunder Lord', attackPower: 2_050, hp: 17_200, speed: 11.4 },
  { nameAr: 'سياف البعد السابع', nameEn: 'Seventh Rift Sovereign', attackPower: 1_960, hp: 19_000, speed: 10.9 },
];

const RANDOM_SSS_POOL: ShadowRandomPoolEntry[] = [
  { nameAr: 'ملك الظلال المطلق', nameEn: 'Absolute Shadow Monarch', attackPower: 12_500, hp: 65_000, speed: 12.2 },
  { nameAr: 'حاكم المجرة المظلمة', nameEn: 'Dark Astral Sovereign', attackPower: 14_200, hp: 72_000, speed: 12.0 },
  { nameAr: 'سياف العرش السماوي', nameEn: 'Celestial Throne Blade', attackPower: 13_400, hp: 68_000, speed: 12.5 },
];

function pickRandomEntry<T>(pool: T[]): { entry: T; index: number } {
  const index = crypto.randomInt(0, pool.length);
  return { entry: pool[index], index };
}

function makeUniqueShadowId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export const REDEEM_CODE_DEFINITIONS: Readonly<Record<string, RedeemCodeSpec>> = {
  KIRO12M: {
    code: 'KIRO12M',
    titleAr: 'حزمة البداية السريعة',
    summaryAr: '7,000 عملة + هودي E ضعيف + سيف E',
    buildReward: () => ({
      coins: 7_000,
      items: [
        { itemId: 'weak-e-hoodie', quantity: 1 },
        { itemId: 'weak-e-sword', quantity: 1 },
      ],
    }),
  },
  AA2RA: {
    code: 'AA2RA',
    titleAr: 'تعزيز النمو والحظ السريع',
    summaryAr: '12,000 عملة + ×2 لفل (XP) + ×2 عملات + ×2 حظ لمدة 10 دقائق',
    buildReward: () => ({
      coins: 12_000,
      xpBoost2xSec: 600,
      coinsBoost2xSec: 600,
      luckBoost2xSec: 600,
    }),
  },
  KH12K4: {
    code: 'KH12K4',
    titleAr: 'استدعاء ظل رتبة S',
    summaryAr: 'ظل عشوائي رتبة S',
    buildReward: () => {
      const { entry, index } = pickRandomEntry(RANDOM_S_POOL);
      return {
        shadowGrant: {
          shadowId: makeUniqueShadowId('redeem-s'),
          templateKey: 'random_s',
          rank: 'S',
          nameAr: entry.nameAr,
          nameEn: entry.nameEn,
          attackPower: entry.attackPower,
          hp: entry.hp,
          speed: entry.speed,
          variantIndex: index,
        },
      };
    },
  },
  MK12G3: {
    code: 'MK12G3',
    titleAr: 'ترسانة بروكس',
    summaryAr: '50,000 عملة + سيف بروكس',
    buildReward: () => ({
      coins: 50_000,
      items: [{ itemId: 'brooks-sword', quantity: 1 }],
    }),
  },
  KIRO009B: {
    code: 'KIRO009B',
    titleAr: 'العملاق المهاجم المطلق',
    summaryAr: 'ظل العملاق المهاجم SSS بضرر 100,000 للضربة',
    buildReward: () => ({
      shadowGrant: {
        shadowId: makeUniqueShadowId('redeem-titan-sss'),
        templateKey: 'attack_titan_sss',
        rank: 'SSS',
        nameAr: 'ظل العملاق المهاجم SSS',
        nameEn: 'Attack Titan SSS',
        attackPower: 100_000,
        hp: 320_000,
        speed: 12.5,
        variantIndex: 0,
      },
    }),
  },
  GOJO12: {
    code: 'GOJO12',
    titleAr: 'هدية اللانهائية وغوجو',
    summaryAr: 'اللانهائية ساعة (إن لم تكن مملوكة) + لبس غوجو 24 ساعة + 50,000 عملة',
    buildReward: () => ({
      coins: 50_000,
      temporaryInfinitySec: 3_600,
      temporaryGojoOutfitSec: 86_400,
    }),
  },
  MEMO121K: {
    code: 'MEMO121K',
    titleAr: 'حزمة السيادة SSS',
    summaryAr: 'ظل SSS عشوائي + 60,000 عملة',
    buildReward: () => {
      const { entry, index } = pickRandomEntry(RANDOM_SSS_POOL);
      return {
        coins: 60_000,
        shadowGrant: {
          shadowId: makeUniqueShadowId('redeem-sss'),
          templateKey: 'random_sss',
          rank: 'SSS',
          nameAr: entry.nameAr,
          nameEn: entry.nameEn,
          attackPower: entry.attackPower,
          hp: entry.hp,
          speed: entry.speed,
          variantIndex: index,
        },
      };
    },
  },
  HO1J3: {
    code: 'HO1J3',
    titleAr: 'القصر الأعظم',
    summaryAr: 'فتح البيت الماستر مجاناً',
    buildReward: () => ({
      houseId: 'master-house',
    }),
  },
  KOVO22R: {
    code: 'KOVO22R',
    titleAr: 'بركة الثراء الدائم',
    summaryAr: 'زيادة +10% على جميع العملات المكتسبة مدى الحياة',
    buildReward: () => ({
      lifelongCoinBonusPct: 10,
    }),
  },
  DOMA1: {
    code: 'DOMA1',
    titleAr: 'نصل اللانهاية',
    summaryAr: 'سيف اللانهاية',
    buildReward: () => ({
      items: [{ itemId: 'infinity-sword', quantity: 1 }],
    }),
  },
  KH2MMR12: {
    code: 'KH2MMR12',
    titleAr: 'خزينة المليون',
    summaryAr: '1,000,000 عملة',
    buildReward: () => ({
      coins: 1_000_000,
    }),
  },
  '23OI4J': {
    code: '23OI4J',
    titleAr: 'استدعاء قاتل السحرة',
    summaryAr: 'ظل توجي',
    buildReward: () => ({
      shadowGrant: {
        shadowId: makeUniqueShadowId('redeem-toji'),
        templateKey: 'toji',
        rank: 'SS',
        nameAr: 'ظل توجي',
        nameEn: 'Toji Shadow',
        attackPower: 2_600,
        hp: 24_000,
        speed: 12.0,
        variantIndex: 0,
      },
    }),
  },
  BOSS21: {
    code: 'BOSS21',
    titleAr: 'هدية الزعماء',
    summaryAr: 'صندوق حظ K',
    buildReward: () => ({
      items: [{ itemId: 'lucky-box-k', quantity: 1 }],
    }),
  },
  L24R1K: {
    code: 'L24R1K',
    titleAr: 'تجهيز التطوير',
    summaryAr: '5 توكنات تطوير للأسلحة والدروع',
    buildReward: () => ({
      items: [{ itemId: 'upgrade-token', quantity: 5 }],
    }),
  },
  KJN3K: {
    code: 'KJN3K',
    titleAr: 'طاقة الملك والظلال',
    summaryAr: 'زيادة قوة اللاعب والظلال +50% لمدة ساعتين',
    buildReward: () => ({
      powerBoost50Sec: 7_200,
    }),
  },
  KIROVIP: {
    code: 'KIROVIP',
    titleAr: 'حزمة كيرو VIP',
    summaryAr: '100,000 عملة + 25 Shadow Shards',
    buildReward: () => ({
      coins: 100_000,
      shadowShards: 25,
    }),
  },
  PURPLE77: {
    code: 'PURPLE77',
    titleAr: 'الظل البنفسجي السامي',
    summaryAr: 'ظل عشوائي رتبة SS',
    buildReward: () => {
      const { entry, index } = pickRandomEntry(RANDOM_SS_POOL);
      return {
        shadowGrant: {
          shadowId: makeUniqueShadowId('redeem-ss'),
          templateKey: 'random_ss',
          rank: 'SS',
          nameAr: entry.nameAr,
          nameEn: entry.nameEn,
          attackPower: entry.attackPower,
          hp: entry.hp,
          speed: entry.speed,
          variantIndex: index,
        },
      };
    },
  },
  DRAGONX: {
    code: 'DRAGONX',
    titleAr: 'غضب التنين',
    summaryAr: 'زيادة الضرر +25% لمدة ساعة',
    buildReward: () => ({
      damageBoost25Sec: 3_600,
    }),
  },
  KINGHOOD: {
    code: 'KINGHOOD',
    titleAr: 'زي العرش الحصري',
    summaryAr: 'هودي ملكي حصري',
    buildReward: () => ({
      items: [{ itemId: 'exclusive-royal-hoodie', quantity: 1 }],
    }),
  },
  LUCK999: {
    code: 'LUCK999',
    titleAr: 'كنز القمة الأسطوري',
    summaryAr: 'صندوق حظ SSS',
    buildReward: () => ({
      items: [{ itemId: 'lucky-box-sss', quantity: 1 }],
    }),
  },
};

export function normalizeRedeemCodeInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function resolveRedeemCodeReward(normalizedCode: string): RedeemRewardPayload | null {
  const spec = REDEEM_CODE_DEFINITIONS[normalizedCode];
  if (!spec) return null;
  return {
    code: spec.code,
    titleAr: spec.titleAr,
    summaryAr: spec.summaryAr,
    ...spec.buildReward(),
  };
}
