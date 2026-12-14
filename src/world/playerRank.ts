import type {
  GameItem,
  PlayerRank,
  PlayerRankConditionProgress,
  PlayerRankHudSnapshot,
  PlayerRankSaveState,
  ShadowCompanion,
  ShadowRank,
} from '../types/game';
import { getEffectiveSwordDamage } from './items';

export const PLAYER_RANK_ORDER: readonly PlayerRank[] = [
  'E',
  'D',
  'C',
  'B',
  'A',
  'S',
  'SS',
  'SSS',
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
] as const;

export interface PlayerRankTransitionRequirement {
  fromRank: PlayerRank;
  toRank: PlayerRank;
  shadowRank: ShadowRank;
  shadowCount: number;
  minSwordPower: number;
  minPlayerPower: number;
  minAchievements: number;
}

export interface PlayerRankTierVisual {
  rank: PlayerRank;
  titleAr: string;
  accentHex: string;
  badgeClass: string;
  glowClass: string;
}

export const PLAYER_RANK_TITLES_AR: Record<PlayerRank, string> = {
  E: 'رتبة E · مبتدئ مدينة كيرو',
  D: 'رتبة D · صياد ناشئ',
  C: 'رتبة C · محارب الساحات',
  B: 'رتبة B · طليعة القلعة',
  A: 'رتبة A · نخبة النصر',
  S: 'رتبة S · قائد الظلال',
  SS: 'رتبة SS · خارق الحدود',
  SSS: 'رتبة SSS · أسطوري مطلق',
  K: 'رتبة K · السيادة الأولى',
  'K+': 'رتبة K+ · قاهر العرش',
  M: 'رتبة M · سليل الملوك',
  'M+': 'رتبة M+ · هجين مطلق',
  'M++': 'رتبة M++ · ذروة العواصف',
  N: 'رتبة N · سديم البُعد',
  'N+': 'رتبة N+ · نجم متوهج',
  G: 'رتبة G · حارس المجرة',
  'G+': 'رتبة G+ · عاهل الكواكب',
  T: 'رتبة T · جبروت العمالقة',
  'T+': 'رتبة T+ · متجاوز الفناء',
  'T++': 'رتبة T++ · هيمنة الأزل',
  Z: 'رتبة Z · سيد النهايات',
  'Z+': 'رتبة Z+ · القمة الأبدية المطلقة',
};

export const PLAYER_RANK_STYLES: Record<PlayerRank, PlayerRankTierVisual> = {
  E: {
    rank: 'E',
    titleAr: PLAYER_RANK_TITLES_AR.E,
    accentHex: '#60a5fa',
    badgeClass: 'bg-[#0f172a] border-[#3b82f6]/60 text-[#93c5fd]',
    glowClass: 'shadow-[0_0_12px_rgba(59,130,246,0.28)]',
  },
  D: {
    rank: 'D',
    titleAr: PLAYER_RANK_TITLES_AR.D,
    accentHex: '#38bdf8',
    badgeClass: 'bg-[#0c1e3a] border-[#38bdf8]/65 text-[#bae6fd]',
    glowClass: 'shadow-[0_0_12px_rgba(56,189,248,0.3)]',
  },
  C: {
    rank: 'C',
    titleAr: PLAYER_RANK_TITLES_AR.C,
    accentHex: '#818cf8',
    badgeClass: 'bg-[#131c3d] border-[#6366f1]/65 text-[#c7d2fe]',
    glowClass: 'shadow-[0_0_12px_rgba(99,102,241,0.3)]',
  },
  B: {
    rank: 'B',
    titleAr: PLAYER_RANK_TITLES_AR.B,
    accentHex: '#a855f7',
    badgeClass: 'bg-[#1c1642] border-[#9333ea]/70 text-[#d8b4fe]',
    glowClass: 'shadow-[0_0_14px_rgba(147,51,234,0.35)]',
  },
  A: {
    rank: 'A',
    titleAr: PLAYER_RANK_TITLES_AR.A,
    accentHex: '#c084fc',
    badgeClass: 'bg-[#1e1b4b] border-[#a855f7]/75 text-[#e9d5ff]',
    glowClass: 'shadow-[0_0_14px_rgba(168,85,247,0.38)]',
  },
  S: {
    rank: 'S',
    titleAr: PLAYER_RANK_TITLES_AR.S,
    accentHex: '#d946ef',
    badgeClass: 'bg-[#2a1448] border-[#c084fc]/80 text-[#f3e8ff]',
    glowClass: 'shadow-[0_0_16px_rgba(192,132,252,0.42)]',
  },
  SS: {
    rank: 'SS',
    titleAr: PLAYER_RANK_TITLES_AR.SS,
    accentHex: '#f43f5e',
    badgeClass: 'bg-[#3b0d2c] border-[#f43f5e]/80 text-[#ffe4e6]',
    glowClass: 'shadow-[0_0_16px_rgba(244,63,94,0.42)]',
  },
  SSS: {
    rank: 'SSS',
    titleAr: PLAYER_RANK_TITLES_AR.SSS,
    accentHex: '#fbbf24',
    badgeClass: 'bg-gradient-to-l from-[#3a0d2e] via-[#2c124f] to-[#4a2b09] border-[#fbbf24] text-[#fef08a]',
    glowClass: 'shadow-[0_0_18px_rgba(251,191,36,0.45)]',
  },
  K: {
    rank: 'K',
    titleAr: PLAYER_RANK_TITLES_AR.K,
    accentHex: '#facc15',
    badgeClass: 'bg-gradient-to-l from-[#4c0519] via-[#581c87] to-[#713f12] border-[#facc15] text-[#fef08a]',
    glowClass: 'shadow-[0_0_18px_rgba(250,204,21,0.48)]',
  },
  'K+': {
    rank: 'K+',
    titleAr: PLAYER_RANK_TITLES_AR['K+'],
    accentHex: '#fb7185',
    badgeClass: 'bg-gradient-to-l from-[#4c0519] via-[#9f1239] to-[#1e1b4b] border-[#fb7185] text-[#ffe4e6]',
    glowClass: 'shadow-[0_0_18px_rgba(244,63,94,0.5)]',
  },
  M: {
    rank: 'M',
    titleAr: PLAYER_RANK_TITLES_AR.M,
    accentHex: '#e879f9',
    badgeClass: 'bg-gradient-to-l from-[#3b0764] via-[#581c87] to-[#1e1b4b] border-[#d946ef] text-[#fae8ff]',
    glowClass: 'shadow-[0_0_18px_rgba(217,70,239,0.48)]',
  },
  'M+': {
    rank: 'M+',
    titleAr: PLAYER_RANK_TITLES_AR['M+'],
    accentHex: '#f0abfc',
    badgeClass: 'bg-gradient-to-l from-[#3b0764] via-[#4c0519] to-[#78350f] border-[#e879f9] text-[#fae8ff]',
    glowClass: 'shadow-[0_0_20px_rgba(232,121,249,0.5)]',
  },
  'M++': {
    rank: 'M++',
    titleAr: PLAYER_RANK_TITLES_AR['M++'],
    accentHex: '#f87171',
    badgeClass: 'bg-gradient-to-l from-[#7f1d1d] via-[#991b1b] to-[#b45309] border-[#fbbf24] text-[#fef3c7]',
    glowClass: 'shadow-[0_0_20px_rgba(248,113,113,0.55)]',
  },
  N: {
    rank: 'N',
    titleAr: PLAYER_RANK_TITLES_AR.N,
    accentHex: '#22d3ee',
    badgeClass: 'bg-gradient-to-l from-[#083344] via-[#0e7490] to-[#1e1b4b] border-[#22d3ee] text-[#cffafe]',
    glowClass: 'shadow-[0_0_20px_rgba(34,211,238,0.5)]',
  },
  'N+': {
    rank: 'N+',
    titleAr: PLAYER_RANK_TITLES_AR['N+'],
    accentHex: '#34d399',
    badgeClass: 'bg-gradient-to-l from-[#064e3b] via-[#0e7490] to-[#164e63] border-[#34d399] text-[#d1fae5]',
    glowClass: 'shadow-[0_0_20px_rgba(52,211,153,0.5)]',
  },
  G: {
    rank: 'G',
    titleAr: PLAYER_RANK_TITLES_AR.G,
    accentHex: '#4ade80',
    badgeClass: 'bg-gradient-to-l from-[#14532d] via-[#047857] to-[#0f172a] border-[#4ade80] text-[#dcfce7]',
    glowClass: 'shadow-[0_0_20px_rgba(74,222,128,0.52)]',
  },
  'G+': {
    rank: 'G+',
    titleAr: PLAYER_RANK_TITLES_AR['G+'],
    accentHex: '#a3e635',
    badgeClass: 'bg-gradient-to-l from-[#365314] via-[#15803d] to-[#0f172a] border-[#a3e635] text-[#ecfccb]',
    glowClass: 'shadow-[0_0_22px_rgba(163,230,53,0.55)]',
  },
  T: {
    rank: 'T',
    titleAr: PLAYER_RANK_TITLES_AR.T,
    accentHex: '#fb923c',
    badgeClass: 'bg-gradient-to-l from-[#7c2d12] via-[#b45309] to-[#451a03] border-[#fb923c] text-[#ffedd5]',
    glowClass: 'shadow-[0_0_22px_rgba(251,146,60,0.55)]',
  },
  'T+': {
    rank: 'T+',
    titleAr: PLAYER_RANK_TITLES_AR['T+'],
    accentHex: '#f97316',
    badgeClass: 'bg-gradient-to-l from-[#9a3412] via-[#c2410c] to-[#7f1d1d] border-[#fdba74] text-[#fff7ed]',
    glowClass: 'shadow-[0_0_24px_rgba(249,115,22,0.58)]',
  },
  'T++': {
    rank: 'T++',
    titleAr: PLAYER_RANK_TITLES_AR['T++'],
    accentHex: '#ef4444',
    badgeClass: 'bg-gradient-to-l from-[#7f1d1d] via-[#b91c1c] to-[#7c2d12] border-[#fca5a5] text-[#fef2f2]',
    glowClass: 'shadow-[0_0_24px_rgba(239,68,68,0.62)]',
  },
  Z: {
    rank: 'Z',
    titleAr: PLAYER_RANK_TITLES_AR.Z,
    accentHex: '#fde047',
    badgeClass: 'bg-gradient-to-l from-[#450a0a] via-[#581c87] to-[#713f12] border-[#fde047] text-[#fef9c3]',
    glowClass: 'shadow-[0_0_26px_rgba(253,224,71,0.65)]',
  },
  'Z+': {
    rank: 'Z+',
    titleAr: PLAYER_RANK_TITLES_AR['Z+'],
    accentHex: '#fffbeb',
    badgeClass: 'bg-gradient-to-l from-[#7f1d1d] via-[#6d28d9] to-[#d97706] border-[#fef08a] text-white',
    glowClass: 'shadow-[0_0_28px_rgba(250,204,21,0.75)]',
  },
};

/**
 * Exact 21 rank transitions from E -> Z+ with required shadows,
 * plus progressive tiered Sword Power, Player Power, and Achievement counts.
 */
export const PLAYER_RANK_TRANSITIONS: readonly PlayerRankTransitionRequirement[] = [
  {
    fromRank: 'E',
    toRank: 'D',
    shadowRank: 'E',
    shadowCount: 1,
    minSwordPower: 15,
    minPlayerPower: 160,
    minAchievements: 0,
  },
  {
    fromRank: 'D',
    toRank: 'C',
    shadowRank: 'D',
    shadowCount: 2,
    minSwordPower: 45,
    minPlayerPower: 260,
    minAchievements: 1,
  },
  {
    fromRank: 'C',
    toRank: 'B',
    shadowRank: 'C',
    shadowCount: 2,
    minSwordPower: 120,
    minPlayerPower: 420,
    minAchievements: 2,
  },
  {
    fromRank: 'B',
    toRank: 'A',
    shadowRank: 'B',
    shadowCount: 3,
    minSwordPower: 300,
    minPlayerPower: 650,
    minAchievements: 3,
  },
  {
    fromRank: 'A',
    toRank: 'S',
    shadowRank: 'A',
    shadowCount: 2,
    minSwordPower: 750,
    minPlayerPower: 950,
    minAchievements: 4,
  },
  {
    fromRank: 'S',
    toRank: 'SS',
    shadowRank: 'S',
    shadowCount: 3,
    minSwordPower: 1_800,
    minPlayerPower: 1_450,
    minAchievements: 5,
  },
  {
    fromRank: 'SS',
    toRank: 'SSS',
    shadowRank: 'SS',
    shadowCount: 2,
    minSwordPower: 4_500,
    minPlayerPower: 2_100,
    minAchievements: 6,
  },
  {
    fromRank: 'SSS',
    toRank: 'K',
    shadowRank: 'SSS',
    shadowCount: 3,
    minSwordPower: 12_000,
    minPlayerPower: 3_000,
    minAchievements: 7,
  },
  {
    fromRank: 'K',
    toRank: 'K+',
    shadowRank: 'K',
    shadowCount: 2,
    minSwordPower: 28_000,
    minPlayerPower: 4_200,
    minAchievements: 8,
  },
  {
    fromRank: 'K+',
    toRank: 'M',
    shadowRank: 'K+',
    shadowCount: 1,
    minSwordPower: 60_000,
    minPlayerPower: 5_600,
    minAchievements: 9,
  },
  {
    fromRank: 'M',
    toRank: 'M+',
    shadowRank: 'M',
    shadowCount: 2,
    minSwordPower: 120_000,
    minPlayerPower: 7_200,
    minAchievements: 10,
  },
  {
    fromRank: 'M+',
    toRank: 'M++',
    shadowRank: 'M+',
    shadowCount: 2,
    minSwordPower: 250_000,
    minPlayerPower: 9_000,
    minAchievements: 11,
  },
  {
    fromRank: 'M++',
    toRank: 'N',
    shadowRank: 'M++',
    shadowCount: 1,
    minSwordPower: 450_000,
    minPlayerPower: 11_000,
    minAchievements: 12,
  },
  {
    fromRank: 'N',
    toRank: 'N+',
    shadowRank: 'N',
    shadowCount: 2,
    minSwordPower: 750_000,
    minPlayerPower: 13_200,
    minAchievements: 13,
  },
  {
    fromRank: 'N+',
    toRank: 'G',
    shadowRank: 'N+',
    shadowCount: 3,
    minSwordPower: 1_250_000,
    minPlayerPower: 15_600,
    minAchievements: 14,
  },
  {
    fromRank: 'G',
    toRank: 'G+',
    shadowRank: 'G',
    shadowCount: 2,
    minSwordPower: 2_000_000,
    minPlayerPower: 18_200,
    minAchievements: 15,
  },
  {
    fromRank: 'G+',
    toRank: 'T',
    shadowRank: 'G+',
    shadowCount: 3,
    minSwordPower: 3_500_000,
    minPlayerPower: 21_000,
    minAchievements: 16,
  },
  {
    fromRank: 'T',
    toRank: 'T+',
    shadowRank: 'T',
    shadowCount: 2,
    minSwordPower: 6_000_000,
    minPlayerPower: 24_000,
    minAchievements: 17,
  },
  {
    fromRank: 'T+',
    toRank: 'T++',
    shadowRank: 'T+',
    shadowCount: 3,
    minSwordPower: 10_000_000,
    minPlayerPower: 27_500,
    minAchievements: 18,
  },
  {
    fromRank: 'T++',
    toRank: 'Z',
    shadowRank: 'T++',
    shadowCount: 2,
    minSwordPower: 16_000_000,
    minPlayerPower: 31_500,
    minAchievements: 19,
  },
  {
    fromRank: 'Z',
    toRank: 'Z+',
    shadowRank: 'Z',
    shadowCount: 3,
    minSwordPower: 24_000_000,
    minPlayerPower: 36_000,
    minAchievements: 21,
  },
] as const;

const TRANSITION_BY_FROM_RANK = new Map<PlayerRank, PlayerRankTransitionRequirement>(
  PLAYER_RANK_TRANSITIONS.map((req) => [req.fromRank, req]),
);

export function getPlayerRankIndex(rank: PlayerRank): number {
  const idx = PLAYER_RANK_ORDER.indexOf(rank);
  return idx === -1 ? 0 : idx;
}

export function isValidPlayerRank(raw: unknown): raw is PlayerRank {
  return typeof raw === 'string' && PLAYER_RANK_ORDER.includes(raw as PlayerRank);
}

export const DEFAULT_PLAYER_RANK: PlayerRank = 'K+';
export const DEFAULT_PLAYER_RANK_INDEX = getPlayerRankIndex(DEFAULT_PLAYER_RANK);

export function createDefaultPlayerRankState(): PlayerRankSaveState {
  return {
    currentRank: DEFAULT_PLAYER_RANK,
    highestRankIndex: DEFAULT_PLAYER_RANK_INDEX,
    promotedAtByRank: {},
    rankUpCount: 0,
  };
}

export function normalizePlayerRankState(raw: unknown): PlayerRankSaveState {
  const fresh = createDefaultPlayerRankState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fresh;
  }
  const obj = raw as Partial<PlayerRankSaveState>;
  const rawRankIdx = isValidPlayerRank(obj.currentRank)
    ? getPlayerRankIndex(obj.currentRank)
    : DEFAULT_PLAYER_RANK_INDEX;
  const rawHighestIdx =
    typeof obj.highestRankIndex === 'number' && Number.isFinite(obj.highestRankIndex)
      ? Math.max(0, Math.min(PLAYER_RANK_ORDER.length - 1, Math.floor(obj.highestRankIndex)))
      : DEFAULT_PLAYER_RANK_INDEX;
  // Monotonic permanence with K+ baseline: never allow rank index to drop below K+ or highestRankIndex
  const highestRankIndex = Math.max(DEFAULT_PLAYER_RANK_INDEX, rawRankIdx, rawHighestIdx);
  const currentRank = PLAYER_RANK_ORDER[highestRankIndex] ?? DEFAULT_PLAYER_RANK;

  const promotedAtByRank: Partial<Record<PlayerRank, number>> = {};
  if (obj.promotedAtByRank && typeof obj.promotedAtByRank === 'object' && !Array.isArray(obj.promotedAtByRank)) {
    for (const rank of PLAYER_RANK_ORDER) {
      const ts = (obj.promotedAtByRank as Record<string, unknown>)[rank];
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        promotedAtByRank[rank] = Math.floor(ts);
      }
    }
  }

  const baseRankUps = Math.max(0, highestRankIndex - DEFAULT_PLAYER_RANK_INDEX);
  const rankUpCount =
    typeof obj.rankUpCount === 'number' && Number.isFinite(obj.rankUpCount)
      ? Math.max(baseRankUps, Math.floor(obj.rankUpCount))
      : baseRankUps;

  return {
    currentRank,
    highestRankIndex,
    promotedAtByRank,
    rankUpCount,
  };
}

export function getNextTransitionForRank(
  rank: PlayerRank,
): PlayerRankTransitionRequirement | null {
  return TRANSITION_BY_FROM_RANK.get(rank) ?? null;
}

export function computeBestSwordStats(
  inventory: readonly GameItem[],
  equippedSword: GameItem | null,
): { bestSwordPower: number; bestSwordNameAr: string | null } {
  let bestPower = 0;
  let bestName: string | null = null;
  const checkItem = (item: GameItem | null | undefined) => {
    if (!item || item.category !== 'sword') return;
    const dmg = getEffectiveSwordDamage(item);
    if (dmg > bestPower) {
      bestPower = dmg;
      bestName = item.nameAr;
    }
  };
  checkItem(equippedSword);
  for (const item of inventory) {
    checkItem(item);
  }
  return { bestSwordPower: bestPower, bestSwordNameAr: bestName };
}

export function computePlayerPower(params: {
  level: number;
  maxHp: number;
  totalDefense: number;
  permanentAttackPct: number;
}): number {
  const lvl = Math.max(1, Math.floor(params.level || 1));
  const hp = Math.max(100, Math.round(params.maxHp || 100));
  const def = Math.max(0, Math.round(params.totalDefense || 0));
  const atkPct = Math.max(0, Number.isFinite(params.permanentAttackPct) ? params.permanentAttackPct : 0);
  const levelPower = Math.round(lvl * 45 + Math.pow(Math.max(0, lvl - 1), 1.65) * 18);
  const statPower = Math.round(hp * 0.65 + def * 8 + atkPct * 4);
  return Math.max(100, levelPower + statPower);
}

export interface PlayerRankEvaluationMetrics {
  shadows: readonly ShadowCompanion[];
  bestSwordPower: number;
  bestSwordNameAr: string | null;
  playerPower: number;
  unlockedAchievementsCount: number;
}

function buildNextConditions(
  req: PlayerRankTransitionRequirement,
  metrics: PlayerRankEvaluationMetrics,
): {
  ownedShadowCount: number;
  conditions: PlayerRankConditionProgress[];
  allMet: boolean;
  readyPct: number;
} {
  const ownedShadowCount = metrics.shadows.filter(
    (s) => s.rank === req.shadowRank,
  ).length;
  const shadowMet = ownedShadowCount >= req.shadowCount;
  const swordMet = metrics.bestSwordPower >= req.minSwordPower;
  const playerMet = metrics.playerPower >= req.minPlayerPower;
  const achMet = metrics.unlockedAchievementsCount >= req.minAchievements;

  const conditions: PlayerRankConditionProgress[] = [
    {
      key: 'shadows',
      labelAr: `ظلال رتبة ${req.shadowRank}`,
      current: ownedShadowCount,
      required: req.shadowCount,
      met: shadowMet,
      detailAr: `امتلاك ${req.shadowCount} من ظلال الرتبة ${req.shadowRank} (لا يُلزم الاحتفاظ بالظلال السابقة بعد الترقية)`,
    },
    {
      key: 'swordPower',
      labelAr: 'قوة السيوف',
      current: metrics.bestSwordPower,
      required: req.minSwordPower,
      met: swordMet,
      detailAr: metrics.bestSwordNameAr
        ? `أقوى سيف مملوك حالياً: ${metrics.bestSwordNameAr}`
        : 'احصل على سيف قوي أو طوّره لرفع قوة السيوف',
    },
    {
      key: 'playerPower',
      labelAr: 'قوة اللاعب',
      current: metrics.playerPower,
      required: req.minPlayerPower,
      met: playerMet,
      detailAr: 'تزداد برفع المستوى والصحة القصوى والدفاع وتجهيز العتاد',
    },
    {
      key: 'achievements',
      labelAr: 'الإنجازات',
      current: metrics.unlockedAchievementsCount,
      required: req.minAchievements,
      met: achMet,
      detailAr: 'افتح الإنجازات بهزيمة الزعماء وترقية العتاد والظلال والاستكشاف',
    },
  ];

  const allMet = shadowMet && swordMet && playerMet && achMet;
  const sumRatios = conditions.reduce((acc, c) => {
    if (c.required <= 0) return acc + 1;
    return acc + Math.min(1, c.current / c.required);
  }, 0);
  const readyPct = Math.max(0, Math.min(100, Math.round((sumRatios / conditions.length) * 100)));

  return { ownedShadowCount, conditions, allMet, readyPct };
}

/**
 * Evaluates ONLY the next rank's conditions starting from the player's current rank.
 * Upon promotion, advances to the next rank and only then checks the new next rank.
 * Ranks are strictly permanent and never decrease when shadows are sold or merged.
 */
export function evaluateAndApplyPlayerRankPromotions(
  state: PlayerRankSaveState,
  metrics: PlayerRankEvaluationMetrics,
  nowMs = Date.now(),
): {
  nextState: PlayerRankSaveState;
  promotedRanks: PlayerRank[];
} {
  let working = normalizePlayerRankState(state);
  const promotedRanks: PlayerRank[] = [];
  const promotedAtByRank = { ...working.promotedAtByRank };
  let currentIdx = working.highestRankIndex;
  let rankUpCount = working.rankUpCount;

  while (currentIdx < PLAYER_RANK_ORDER.length - 1) {
    const curRank = PLAYER_RANK_ORDER[currentIdx];
    const req = getNextTransitionForRank(curRank);
    if (!req) break;
    const evalRes = buildNextConditions(req, metrics);
    if (!evalRes.allMet) {
      break;
    }
    const nextIdx = currentIdx + 1;
    const promotedRank = PLAYER_RANK_ORDER[nextIdx];
    currentIdx = nextIdx;
    rankUpCount += 1;
    if (!promotedAtByRank[promotedRank]) {
      promotedAtByRank[promotedRank] = nowMs;
    }
    promotedRanks.push(promotedRank);
  }

  working = {
    currentRank: PLAYER_RANK_ORDER[currentIdx] ?? DEFAULT_PLAYER_RANK,
    highestRankIndex: currentIdx,
    promotedAtByRank,
    rankUpCount,
  };

  return {
    nextState: working,
    promotedRanks,
  };
}

export function buildPlayerRankHudSnapshot(
  state: PlayerRankSaveState,
  metrics: PlayerRankEvaluationMetrics,
): PlayerRankHudSnapshot {
  const norm = normalizePlayerRankState(state);
  const currentRank = norm.currentRank;
  const currentRankIndex = norm.highestRankIndex;
  const totalRanks = PLAYER_RANK_ORDER.length;
  const req = getNextTransitionForRank(currentRank);
  const nextRank = req ? req.toRank : null;
  const isMaxRank = nextRank === null;

  if (!req || !nextRank) {
    return {
      currentRank,
      currentRankIndex,
      totalRanks,
      currentTitleAr: PLAYER_RANK_TITLES_AR[currentRank],
      nextRank: null,
      nextTitleAr: null,
      isMaxRank: true,
      rankUpCount: norm.rankUpCount,
      promotedAtByRank: { ...norm.promotedAtByRank },
      bestSwordPower: metrics.bestSwordPower,
      bestSwordNameAr: metrics.bestSwordNameAr,
      playerPower: metrics.playerPower,
      unlockedAchievementsCount: metrics.unlockedAchievementsCount,
      nextShadowCondition: null,
      nextConditions: [],
      allNextConditionsMet: true,
      readyProgressPct: 100,
    };
  }

  const evalRes = buildNextConditions(req, metrics);
  return {
    currentRank,
    currentRankIndex,
    totalRanks,
    currentTitleAr: PLAYER_RANK_TITLES_AR[currentRank],
    nextRank,
    nextTitleAr: PLAYER_RANK_TITLES_AR[nextRank],
    isMaxRank: false,
    rankUpCount: norm.rankUpCount,
    promotedAtByRank: { ...norm.promotedAtByRank },
    bestSwordPower: metrics.bestSwordPower,
    bestSwordNameAr: metrics.bestSwordNameAr,
    playerPower: metrics.playerPower,
    unlockedAchievementsCount: metrics.unlockedAchievementsCount,
    nextShadowCondition: {
      rank: req.shadowRank,
      requiredCount: req.shadowCount,
      ownedCount: evalRes.ownedShadowCount,
      met: evalRes.ownedShadowCount >= req.shadowCount,
    },
    nextConditions: evalRes.conditions,
    allNextConditionsMet: evalRes.allMet,
    readyProgressPct: evalRes.readyPct,
  };
}
