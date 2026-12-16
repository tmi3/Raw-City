import * as THREE from 'three';
import {
  ActiveCombatShadowHud,
  FoundingExtractionSnapshot,
  FoundingExtractionStage,
  RedeemRewardPayload,
  RescuePhase,
  ShadowCompanion,
  ShadowExtractionFeedback,
  ShadowRank,
  ShadowRemnantSnapshot,
} from '../types/game';
import { ARENA_CENTER, BossArenaSystem } from './bossArena';
import { CombatVfxSystem } from './combatVfx';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import { DarknessKingBoss, DARKNESS_KING_SOURCE_ID } from './darknessKing';
import { buildDarknessKingRig, DarknessKingRig } from './darknessKingModel';
import { BossUpdateCallbacks, FirstGuardianBoss } from './firstGuardian';
import {
  GiantInvasionCallbacks,
  GiantInvasionManager,
  GiantUnit,
} from './giantInvasion';
import {
  createEnemyVisualRig,
  EnemyActor,
  EnemyVisualRig,
  NpcManager,
} from './npcs';
import { ProceduralTextureSet } from './textures';
import { CollisionWorld } from './physics';
import { ArmoredGiantRig, buildArmoredGiantRig } from './giantModels';
import { SECOND_ARENA_CENTER } from './secondBossGate';
import { buildFoundingTitanShadowRig, FoundingTitanShadowRig } from './titanModels';
import { WarArmyModelPool, WarArticulatedRig } from './warArmyModels';
import { createSasukeRig, SasukeRig } from './sasukeModel';
import { SasukeBoss } from './sasukeBoss';
import { ElementalMonsterBoss } from './elementalMonsterBoss';
import { createElementalMonsterRig, ElementalMonsterRig } from './elementalMonsterModel';
import { MuzanTunnelGuardBoss } from './muzanTunnelGuard';
import { createMuzanGuardRig, MuzanGuardRig } from './muzanGuardModel';
import { GojoBoss } from './gojoBoss';
import { createGojoRig, GojoRig } from './gojoModel';
import { MUZAN_TUNNEL_FLOOR_Y, MuzanTunnelArena } from './muzanTunnelArena';
import { buildKPlusOverlordRig, K_PLUS_ARENA_FLOOR_Y, KPlusGateArena, KPlusOverlordRig } from './kPlusGateArena';
import { AstralTitanBoss, ASTRAL_TITAN_SOURCE_ID } from './astralTitanBoss';
import { AstralTitanRig, buildAstralTitanRig } from './astralTitanModel';
import { ASTRAL_ARENA_CENTER, ASTRAL_ARENA_RADIUS } from './astralPortalArena';
import { createRagnaRig, RagnaRig } from './ragnaModel';
import { RagnaBoss } from './ragnaBoss';
import { RagnaUndergroundArena } from './ragnaArena';
import { createTojiRig, TojiRig } from './tojiModel';
import { ItachiBoss } from './itachiBoss';
import { ITACHI_ARENA_FLOOR_Y, ItachiArenaSystem } from './itachiArena';
import { createItachiSusanooRig, ItachiRig } from './itachiModel';
import {
  buildNocturneLord50BossRig,
  CitadelMonsterVisualRig,
} from './citadelMonsters';
import { WarBossId, WarMonsterType } from '../types/game';

export const MAX_ACTIVE_SHADOWS = 8;
export const MAX_SHADOW_INVENTORY = 50;

export function getMaxActiveShadowsForLevel(playerLevel: number): number {
  const lvl = Number.isFinite(playerLevel) ? Math.floor(playerLevel) : 1;
  if (lvl >= 20) return 8;
  if (lvl >= 15) return 6;
  if (lvl >= 10) return 5;
  return 4;
}

export function getShadowEffectivePower(
  shadow: Pick<ShadowCompanion, 'attackPower' | 'powerMultiplier'>,
): number {
  return Math.round((shadow.attackPower || 0) * Math.max(1, shadow.powerMultiplier ?? 1));
}
export const BOSS_REPEAT_EXTRACTION_CHANCE_PCT = 45;
export const UPGRADE_TO_S_SHARD_COST = 10;
export const MERGE_SHADOW_SHARD_COST = 20;
export const MIN_MERGED_SHADOW_POWER = 60;
export const MAX_MERGED_SHADOW_POWER = 200_000_000;
export const MAX_MERGED_SHADOW_HP = 3_000_000;
export const MAX_SHADOW_POWER_MULTIPLIER = 4;
export const EVOLVE_TO_K_SHARD_COST = 120;
export const FOUNDER_GIANT_SHARD_REWARD = 40;
export const DARKNESS_KING_SHARD_REWARD = 100;

export function getMergedShadowPower(
  primaryAttack: number,
  secondaryAttack: number,
  targetRank?: ShadowRank,
): number {
  const p = Math.max(1, Number.isFinite(primaryAttack) ? primaryAttack : 1);
  const s = Math.max(1, Number.isFinite(secondaryAttack) ? secondaryAttack : 1);
  const hi = Math.max(p, s);
  const lo = Math.min(p, s);
  const rankIdx = targetRank ? getShadowRankIndex(targetRank) : -1;
  const hiMult =
    rankIdx >= getShadowRankIndex('K')
      ? 1.24
      : rankIdx >= getShadowRankIndex('SSS')
        ? 1.3
        : rankIdx >= 0
          ? 1.42
          : 1.38;
  const raw = Math.round(hi * hiMult + lo * 0.25);
  return Math.min(MAX_MERGED_SHADOW_POWER, Math.max(MIN_MERGED_SHADOW_POWER, raw));
}

export const SHADOW_RANK_ORDER: readonly ShadowRank[] = [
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
];
export const SHADOW_RANK_LABELS: Record<ShadowRank, string> = {
  E: 'رتبة E',
  D: 'رتبة D',
  C: 'رتبة C',
  B: 'رتبة B',
  A: 'رتبة A',
  S: 'رتبة S',
  SS: 'رتبة SS · خارق',
  SSS: 'رتبة SSS · أسطوري مطلق',
  'SSS+': 'رتبة SSS+ · أسطوري فائق',
  K: 'رتبة K · السيادة المطلقة',
  'K+': 'رتبة K+ · السيادة العليا',
  M: 'رتبة M · سليل الملوك',
  'M+': 'رتبة M+ · هجين مطلق',
  'M++': 'رتبة M++ · القمة المطلقة',
  N: 'رتبة N · سديم البُعد',
  'N+': 'رتبة N+ · نجم متوهج',
  G: 'رتبة G · حارس المجرة',
  'G+': 'رتبة G+ · عاهل الكواكب',
  T: 'رتبة T · جبروت العمالقة',
  'T+': 'رتبة T+ · متجاوز الفناء',
  'T++': 'رتبة T++ · هيمنة الأزل',
  Z: 'رتبة Z · سيد النهايات',
  'Z+': 'رتبة Z+ · القمة الأبدية',
};

export const SHADOW_SELL_VALUES_BY_RANK: Record<ShadowRank, number> = {
  E: 120,
  D: 220,
  C: 380,
  B: 650,
  A: 1100,
  S: 2000,
  SS: 4200,
  SSS: 8500,
  'SSS+': 13500,
  K: 18000,
  'K+': 32000,
  M: 42000,
  'M+': 50000,
  'M++': 120000,
  N: 180000,
  'N+': 260000,
  G: 360000,
  'G+': 500000,
  T: 700000,
  'T+': 950000,
  'T++': 1300000,
  Z: 1800000,
  'Z+': 2500000,
};

export function getShadowRankIndex(rank: ShadowRank): number {
  const idx = SHADOW_RANK_ORDER.indexOf(rank);
  return idx === -1 ? 0 : idx;
}

export function getNextShadowRank(rank: ShadowRank): ShadowRank | null {
  const idx = getShadowRankIndex(rank);
  if (idx < 0 || idx >= SHADOW_RANK_ORDER.length - 1) return null;
  return SHADOW_RANK_ORDER[idx + 1];
}

/** Full fusion ladder from E all the way up to Z+. */
export function getNextMergeRank(rank: ShadowRank): ShadowRank | null {
  const idx = getShadowRankIndex(rank);
  if (idx < 0 || idx >= SHADOW_RANK_ORDER.length - 1) return null;
  return SHADOW_RANK_ORDER[idx + 1];
}

export const STARTER_S_SHADOW_ID = 'starter-shadow-s-rank';
export const STARTER_SUPPORT_SHADOW_ID = 'starter-shadow-support';
export const VARKON_SHADOW_ID = 'varkon-shadow';
export const VARKON_BOSS_SOURCE_ID = 'varkon-boss';
export const DARKNESS_KING_SHADOW_ID = 'darkness-king-shadow';
export const ASTRAL_TITAN_SHADOW_ID = 'astral-titan-shadow';
export const SASUKE_SHADOW_ID = 'sasuke-shadow-k-plus';
export const SASUKE_BOSS_SOURCE_ID = 'sasuke-boss';
export const SASUKE_SHADOW_BASE_ATTACK = 400_000;
export const SASUKE_SHADOW_MAX_HP = 180_000;
export const SASUKE_SHADOW_SWORD_REQ = 1;
export const SASUKE_SHADOW_EYE_REQ = 3;
export const RAGNA_SHADOW_ID = 'ragna-shadow-m-plus';
export const RAGNA_BOSS_SOURCE_ID = 'ragna-boss';
export const RAGNA_SHADOW_BASE_ATTACK = 850_000;
export const RAGNA_SHADOW_LEVEL_ATTACK_BONUS = 150_000;
export const RAGNA_SHADOW_MAX_HP = 480_000;
export const RAGNA_SHADOW_MAX_LEVEL = 10;
export const TOJI_SHADOW_ID = 'toji-shadow';
export const TOJI_BOSS_SOURCE_ID = 'toji-boss';
export const TOJI_SHADOW_BASE_ATTACK = 260_000;
export const TOJI_SHADOW_LEVEL_ATTACK_BONUS = 45_000;
export const TOJI_SHADOW_MAX_HP = 220_000;
export const TOJI_SHADOW_MAX_LEVEL = 10;
export const MUZAN_SHADOW_ID = 'muzan-shadow-k-plus';
export const MUZAN_BOSS_SOURCE_ID = 'muzan-guard';
export const MUZAN_SHADOW_BASE_ATTACK = 620_000;
export const MUZAN_SHADOW_LEVEL_ATTACK_BONUS = 110_000;
export const MUZAN_SHADOW_MAX_HP = 420_000;
export const MUZAN_SHADOW_MAX_LEVEL = 10;
export const GOJO_SHADOW_ID = 'gojo-shadow-m-rank';
export const GOJO_BOSS_SOURCE_ID = 'm-rank-gojo';
export const GOJO_SHADOW_BASE_ATTACK = 1_150_000;
export const GOJO_SHADOW_LEVEL_ATTACK_BONUS = 200_000;
export const GOJO_SHADOW_MAX_HP = 580_000;
export const GOJO_SHADOW_MAX_LEVEL = 10;
export const FOUNDING_40_SHADOW_BASE_ATTACK = 750_000;
export const FOUNDING_40_SHADOW_MAX_HP = 600_000;
export const NOCTURNE_50_SHADOW_ID = 'shadow-citadel-boss-50';
export const NOCTURNE_50_BOSS_SOURCE_ID = 'citadel-boss-50';
export const NOCTURNE_50_SHADOW_BASE_ATTACK = 10_000_000;
export const NOCTURNE_50_SHADOW_MAX_HP = 3_500_000;
export const ITACHI_SHADOW_ID = 'itachi-shadow-m-plus';
export const ITACHI_BOSS_SOURCE_ID = 'itachi-boss';
export const ITACHI_SHADOW_M_DAMAGE = 50_000_000;
export const ITACHI_SHADOW_BASE_ATTACK = 50_000_000;
export const ITACHI_SHADOW_M_PLUS_DAMAGE = 100_000_000;
export const ITACHI_SHADOW_M_PLUS_PLUS_DAMAGE = 100_000_000;
export const ITACHI_SHADOW_LEVEL_ATTACK_BONUS = 5_000_000;
export const ITACHI_SHADOW_MAX_HP = 900_000;
export const ITACHI_SHADOW_MAX_LEVEL = 10;
export const K_PLUS_SHADOW_ID = 'k-plus-shadow';
export const K_PLUS_BOSS_SOURCE_ID = 'k-plus-boss';
export const ELEMENTAL_SHADOW_ID = 'elemental-monster-shadow';
export const ELEMENTAL_BOSS_SOURCE_ID = 'elemental-monster';
export const GIANT_MAIN_SHADOW_ID = 'shadow-giant-main';
export const GIANT_MAIN_SOURCE_ID = 'giant-main';
export const GIANT_SMALL_SHADOW_ID = 'shadow-giant-small';
export const GIANT_SMALL_SOURCE_ID = 'giant-small';
export { DARKNESS_KING_SOURCE_ID, ASTRAL_TITAN_SOURCE_ID };

export function isCitadelFloor41To50Source(sourceEnemyId: string): boolean {
  return (
    sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID ||
    /^citadel-mob-f4[1-9]$/.test(sourceEnemyId)
  );
}

export function isAboveSRank(rank: ShadowRank): boolean {
  return getShadowRankIndex(rank) > getShadowRankIndex('S');
}

export function isItachiShadow(
  shadow: Pick<ShadowCompanion, 'id' | 'sourceEnemyId'>,
): boolean {
  return (
    shadow.sourceEnemyId === ITACHI_BOSS_SOURCE_ID ||
    shadow.id === ITACHI_SHADOW_ID ||
    shadow.id.startsWith(`${ITACHI_SHADOW_ID}-`)
  );
}

export function isGojoShadowCheck(
  shadow: Pick<ShadowCompanion, 'id' | 'sourceEnemyId'>,
): boolean {
  return (
    shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID ||
    shadow.id === GOJO_SHADOW_ID ||
    shadow.id.startsWith(`${GOJO_SHADOW_ID}-`)
  );
}

export function isMuzanShadowCheck(
  shadow: Pick<ShadowCompanion, 'id' | 'sourceEnemyId'>,
): boolean {
  return (
    shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID ||
    shadow.id === MUZAN_SHADOW_ID ||
    shadow.id.startsWith(`${MUZAN_SHADOW_ID}-`)
  );
}

export function isRagnaShadowCheck(
  shadow: Pick<ShadowCompanion, 'id' | 'sourceEnemyId'>,
): boolean {
  return (
    shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID ||
    shadow.id === RAGNA_SHADOW_ID ||
    shadow.id.startsWith(`${RAGNA_SHADOW_ID}-`)
  );
}

export function getItachiShadowAbilities(rank: ShadowRank): string[] {
  const isApex = rank === 'M+' || rank === 'M++';
  const dmgText = (isApex ? ITACHI_SHADOW_M_PLUS_DAMAGE : ITACHI_SHADOW_M_DAMAGE).toLocaleString('en-US');
  const apexText = ITACHI_SHADOW_M_PLUS_DAMAGE.toLocaleString('en-US');
  return [
    `سيف توتسوكا القرمزي (${dmgText} ضرر أساسي للضربة الواحدة بدون تطوير)`,
    'لهب الأمانتيراسو الأسود ودرع السوسانو القرمزي',
    isApex
      ? 'تسوكيومي القمر القرمزي · أعلى رتبة لإيتاتشي (M+ لا يمكن دمجه مجدداً)'
      : `قابل للدمج مع نسخة ثانية من ظل إيتاتشي M لإنتاج M+ (${apexText} ضرر)`,
  ];
}

export function canMergeShadowPair(
  primary: Pick<ShadowCompanion, 'id' | 'sourceEnemyId' | 'rank' | 'attackPower'> & { level?: number },
  secondary: Pick<ShadowCompanion, 'id' | 'sourceEnemyId' | 'rank' | 'attackPower'> & { level?: number },
): {
  allowed: boolean;
  nextRank: ShadowRank | null;
  nextPower: number;
  reasonAr?: string;
} {
  if (!primary || !secondary || primary.id === secondary.id) {
    return {
      allowed: false,
      nextRank: null,
      nextPower: 0,
      reasonAr: 'اختر ظلين مختلفين لإتمام الدمج',
    };
  }
  if (primary.rank !== secondary.rank) {
    return {
      allowed: false,
      nextRank: null,
      nextPower: 0,
      reasonAr: `يجب أن يكون الظلان بنفس الرتبة للدمج (${primary.rank} ≠ ${secondary.rank})`,
    };
  }
  if (isItachiShadow(primary) || isItachiShadow(secondary)) {
    if (!isItachiShadow(primary) || !isItachiShadow(secondary)) {
      return {
        allowed: false,
        nextRank: null,
        nextPower: 0,
        reasonAr: 'ظل إيتاتشي يُدمج فقط مع نسخة ثانية من ظل إيتاتشي',
      };
    }
    if (getShadowRankIndex(primary.rank) >= getShadowRankIndex('M+')) {
      return {
        allowed: false,
        nextRank: null,
        nextPower: 0,
        reasonAr: 'بلغ ظل إيتاتشي أعلى رتبة (M+) ولا يمكن دمجه مجدداً',
      };
    }
    if (primary.rank === 'M') {
      const mergedLevel = Math.max(1, primary.level ?? 1, secondary.level ?? 1);
      const nextPower =
        ITACHI_SHADOW_M_PLUS_DAMAGE + (mergedLevel - 1) * ITACHI_SHADOW_LEVEL_ATTACK_BONUS;
      return {
        allowed: true,
        nextRank: 'M+',
        nextPower,
      };
    }
  }
  const isGojoPair = isGojoShadowCheck(primary) || isGojoShadowCheck(secondary);
  const isMuzanPair = isMuzanShadowCheck(primary) || isMuzanShadowCheck(secondary);
  const isRagnaPair = isRagnaShadowCheck(primary) || isRagnaShadowCheck(secondary);
  if (isGojoPair || isMuzanPair || isRagnaPair) {
    const sameBossSource =
      (isGojoShadowCheck(primary) && isGojoShadowCheck(secondary)) ||
      (isMuzanShadowCheck(primary) && isMuzanShadowCheck(secondary)) ||
      (isRagnaShadowCheck(primary) && isRagnaShadowCheck(secondary));
    if (!sameBossSource) {
      return {
        allowed: false,
        nextRank: null,
        nextPower: 0,
        reasonAr: 'يُدمج هذا الظل فقط مع نسخة مطابقة من نفس الزعيم',
      };
    }
    if (getShadowRankIndex(primary.rank) >= getShadowRankIndex('M')) {
      return {
        allowed: false,
        nextRank: null,
        nextPower: 0,
        reasonAr: 'بلغ هذا الظل رتبة M ولا يمكن دمجه مجدداً',
      };
    }
    if (primary.rank === 'K+') {
      return {
        allowed: true,
        nextRank: 'M',
        nextPower: getMergedShadowPower(primary.attackPower, secondary.attackPower, 'M'),
      };
    }
  }
  if (primary.rank === 'Z+') {
    return {
      allowed: false,
      nextRank: null,
      nextPower: 0,
      reasonAr: 'الرتبة Z+ هي أعلى رتبة في اللعبة ولا يمكن دمجها مجدداً',
    };
  }
  const nextRank = getNextMergeRank(primary.rank);
  if (!nextRank) {
    return {
      allowed: false,
      nextRank: null,
      nextPower: 0,
      reasonAr: 'هذا الظل بلغ أقصى رتبة دمج ممكنة (Z+)',
    };
  }
  return {
    allowed: true,
    nextRank,
    nextPower: getMergedShadowPower(primary.attackPower, secondary.attackPower, nextRank),
  };
}

export function getRankLabelAr(rank: ShadowRank): string {
  switch (rank) {
    case 'E':
      return 'رتبة E';
    case 'D':
      return 'رتبة D';
    case 'C':
      return 'رتبة C';
    case 'B':
      return 'رتبة B';
    case 'A':
      return 'رتبة A';
    case 'S':
      return 'الرتبة S · خاص';
    case 'SS':
      return 'الرتبة SS · خارق';
    case 'SSS':
      return 'الرتبة SSS · أسطوري';
    case 'SSS+':
      return 'الرتبة SSS+ · أسطوري فائق';
    case 'K':
      return 'الرتبة K · السيادة المطلقة';
    case 'K+':
      return 'الرتبة K+ · السيادة العليا';
    case 'M':
      return 'الرتبة M · سليل الملوك';
    case 'M+':
      return 'الرتبة M+ · هجين مطلق';
    case 'M++':
      return 'الرتبة M++ · القمة المطلقة';
    case 'N':
      return 'الرتبة N · سديم البُعد';
    case 'N+':
      return 'الرتبة N+ · نجم متوهج';
    case 'G':
      return 'الرتبة G · حارس المجرة';
    case 'G+':
      return 'الرتبة G+ · عاهل الكواكب';
    case 'T':
      return 'الرتبة T · جبروت العمالقة';
    case 'T+':
      return 'الرتبة T+ · متجاوز الفناء';
    case 'T++':
      return 'الرتبة T++ · هيمنة الأزل';
    case 'Z':
      return 'الرتبة Z · سيد النهايات';
    case 'Z+':
      return 'الرتبة Z+ · القمة الأبدية';
  }
}

export function isMajorUniqueBossShadow(shadow: ShadowCompanion): boolean {
  return Boolean(
    shadow.sourceEnemyId === VARKON_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID ||
      shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID ||
      isItachiShadow(shadow) ||
      shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === ELEMENTAL_BOSS_SOURCE_ID ||
      shadow.id === VARKON_SHADOW_ID ||
      shadow.id.startsWith(`${VARKON_SHADOW_ID}-`) ||
      shadow.id === ASTRAL_TITAN_SHADOW_ID ||
      shadow.id === RAGNA_SHADOW_ID ||
      shadow.id.startsWith(`${RAGNA_SHADOW_ID}-`) ||
      shadow.id === TOJI_SHADOW_ID ||
      shadow.id.startsWith(`${TOJI_SHADOW_ID}-`) ||
      shadow.id === MUZAN_SHADOW_ID ||
      shadow.id.startsWith(`${MUZAN_SHADOW_ID}-`) ||
      shadow.id === GOJO_SHADOW_ID ||
      shadow.id.startsWith(`${GOJO_SHADOW_ID}-`) ||
      shadow.id === SASUKE_SHADOW_ID ||
      shadow.id.startsWith(`${SASUKE_SHADOW_ID}-`) ||
      shadow.id === K_PLUS_SHADOW_ID ||
      shadow.id.startsWith(`${K_PLUS_SHADOW_ID}-`) ||
      shadow.id === ELEMENTAL_SHADOW_ID ||
      shadow.id.startsWith(`${ELEMENTAL_SHADOW_ID}-`),
  );
}

export const NEBULA_WING_MAX_DIRECT_HEAL_PCT = 0.25;

export const NEBULA_WING_HEAL_BY_RANK: Record<
  ShadowRank,
  { directHealPct: number; flatMinHeal: number; cooldownSec: number }
> = {
  E: { directHealPct: 0.06, flatMinHeal: 15, cooldownSec: 16 },
  D: { directHealPct: 0.08, flatMinHeal: 25, cooldownSec: 15.5 },
  C: { directHealPct: 0.1, flatMinHeal: 40, cooldownSec: 15 },
  B: { directHealPct: 0.12, flatMinHeal: 60, cooldownSec: 14.5 },
  A: { directHealPct: 0.15, flatMinHeal: 90, cooldownSec: 14 },
  S: { directHealPct: 0.18, flatMinHeal: 140, cooldownSec: 13.5 },
  SS: { directHealPct: 0.21, flatMinHeal: 220, cooldownSec: 13 },
  SSS: { directHealPct: 0.25, flatMinHeal: 320, cooldownSec: 12 },
  'SSS+': { directHealPct: 0.25, flatMinHeal: 320, cooldownSec: 12 },
  K: { directHealPct: 0.25, flatMinHeal: 320, cooldownSec: 12 },
  'K+': { directHealPct: 0.25, flatMinHeal: 380, cooldownSec: 11.5 },
  M: { directHealPct: 0.25, flatMinHeal: 420, cooldownSec: 11 },
  'M+': { directHealPct: 0.25, flatMinHeal: 450, cooldownSec: 11 },
  'M++': { directHealPct: 0.25, flatMinHeal: 480, cooldownSec: 10.8 },
  N: { directHealPct: 0.25, flatMinHeal: 520, cooldownSec: 10.5 },
  'N+': { directHealPct: 0.25, flatMinHeal: 560, cooldownSec: 10.3 },
  G: { directHealPct: 0.25, flatMinHeal: 620, cooldownSec: 10 },
  'G+': { directHealPct: 0.25, flatMinHeal: 680, cooldownSec: 9.8 },
  T: { directHealPct: 0.25, flatMinHeal: 750, cooldownSec: 9.6 },
  'T+': { directHealPct: 0.25, flatMinHeal: 850, cooldownSec: 9.5 },
  'T++': { directHealPct: 0.25, flatMinHeal: 950, cooldownSec: 9.5 },
  Z: { directHealPct: 0.25, flatMinHeal: 1100, cooldownSec: 9.5 },
  'Z+': { directHealPct: 0.25, flatMinHeal: 1300, cooldownSec: 9.5 },
};

export function isNebulaWingShadow(
  shadow: Pick<ShadowCompanion, 'id' | 'kind' | 'sourceEnemyId'>,
): boolean {
  return (
    shadow.kind === 'rescue-support' ||
    shadow.id === STARTER_SUPPORT_SHADOW_ID ||
    shadow.sourceEnemyId === STARTER_SUPPORT_SHADOW_ID
  );
}

export function getNebulaWingHealStats(
  rank: ShadowRank,
  level = 1,
  playerMaxHp = 100,
): {
  directHealPct: number;
  flatMinHeal: number;
  cooldownSec: number;
  directHealAmount: number;
  pctLabel: string;
} {
  const table = NEBULA_WING_HEAL_BY_RANK[rank] ?? NEBULA_WING_HEAL_BY_RANK.E;
  const safeLevel = Math.max(1, Math.min(10, Math.floor(level || 1)));
  // Level slightly reduces direct-heal cooldown while keeping the rank's direct heal % capped at 25% at SSS
  const directHealPct = Math.min(NEBULA_WING_MAX_DIRECT_HEAL_PCT, table.directHealPct);
  const cooldownSec = Number(Math.max(9.5, table.cooldownSec - (safeLevel - 1) * 0.2).toFixed(1));
  const safeMaxHp = Math.max(1, playerMaxHp || 100);
  const directHealAmount = Math.max(
    table.flatMinHeal,
    Math.round(safeMaxHp * directHealPct),
  );
  const pctLabel = `${(directHealPct * 100).toFixed(1).replace(/\.0$/, '')}%`;
  return {
    directHealPct,
    flatMinHeal: table.flatMinHeal,
    cooldownSec,
    directHealAmount,
    pctLabel,
  };
}

export function getNebulaWingAbilities(rank: ShadowRank, level = 1): string[] {
  const stats = getNebulaWingHealStats(rank, level, 100);
  return [
    `شفاء مباشر: ${stats.pctLabel} صحة كل ${stats.cooldownSec}ث (حد أدنى +${stats.flatMinHeal})`,
    'أقوى تطويرة (SSS) تمنح شفاءً مباشراً بنسبة 25% دون علاج مستمر بالثانية',
    'إنقاذ تلقائي داخل ساحات الزعماء يمنح شفاءً مباشراً محدوداً حسب الرتبة',
  ];
}

export function getNebulaWingNextRankUpgrade(shadow: ShadowCompanion): {
  canUpgrade: boolean;
  nextRank: ShadowRank | null;
  shardCost: number;
  projectedAttack: number;
  projectedMaxHp: number;
  currentPctLabel: string;
  nextPctLabel: string | null;
} {
  const curStats = getNebulaWingHealStats(shadow.rank, shadow.level, 100);
  const currentPctLabel = `${curStats.pctLabel} شفاء مباشر`;
  if (!isNebulaWingShadow(shadow)) {
    return {
      canUpgrade: false,
      nextRank: null,
      shardCost: 0,
      projectedAttack: shadow.attackPower,
      projectedMaxHp: shadow.maxHp,
      currentPctLabel,
      nextPctLabel: null,
    };
  }
  const rankIdx = getShadowRankIndex(shadow.rank);
  const sIdx = getShadowRankIndex('S');
  const ssIdx = getShadowRankIndex('SS');
  const sssIdx = getShadowRankIndex('SSS');

  if (rankIdx >= sssIdx) {
    return {
      canUpgrade: false,
      nextRank: null,
      shardCost: 0,
      projectedAttack: shadow.attackPower,
      projectedMaxHp: shadow.maxHp,
      currentPctLabel,
      nextPctLabel: null,
    };
  }

  let nextRank: ShadowRank;
  let shardCost: number;
  let multAtk: number;
  let multHp: number;
  if (rankIdx < sIdx) {
    nextRank = 'S';
    shardCost = UPGRADE_TO_S_SHARD_COST;
    multAtk = 1.9;
    multHp = 1.9;
  } else if (rankIdx < ssIdx) {
    nextRank = 'SS';
    shardCost = 25;
    multAtk = 1.85;
    multHp = 1.75;
  } else {
    nextRank = 'SSS';
    shardCost = 45;
    multAtk = 2.0;
    multHp = 1.9;
  }

  const nextStats = getNebulaWingHealStats(nextRank, shadow.level, 100);
  const nextPctLabel = `${nextStats.pctLabel} شفاء مباشر`;
  return {
    canUpgrade: true,
    nextRank,
    shardCost,
    projectedAttack: Math.max(54, Math.round(shadow.attackPower * multAtk)),
    projectedMaxHp: Math.max(480, Math.round(shadow.maxHp * multHp)),
    currentPctLabel,
    nextPctLabel,
  };
}

/** Non-exploitable coin valuation matching game economy (upgrade costs 180 * level). */
export function getShadowSellValue(shadow: ShadowCompanion): number {
  const base = SHADOW_SELL_VALUES_BY_RANK[shadow.rank] ?? SHADOW_SELL_VALUES_BY_RANK.E;
  const isBoss =
    Boolean(shadow.isBossShadow) ||
    isMajorUniqueBossShadow(shadow) ||
    shadow.id === SASUKE_SHADOW_ID ||
    shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID ||
    shadow.sourceEnemyId.startsWith('war-boss-');
  const adjustedBase = isBoss ? Math.round(base * 1.25) : base;
  const levelBonus = Math.max(0, Math.floor((shadow.level || 1) - 1)) * 50;
  return adjustedBase + levelBonus;
}

export type ShadowSellReasonCode =
  | 'ok'
  | 'equipped'
  | 'summoned'
  | 'permanent-starter'
  | 'unique-boss-protected'
  | 'high-risk-boss'
  | 'not-sellable';

export interface ShadowSellEligibility {
  canSell: boolean;
  requiresHighRiskConfirm: boolean;
  reasonCode: ShadowSellReasonCode;
  reasonAr: string;
  sellValue: number;
  copyCount: number;
  isCurrentlyActive?: boolean;
  isCurrentlyEquipped?: boolean;
}

export function evaluateShadowSellEligibility(
  shadow: ShadowCompanion,
  allShadows: readonly ShadowCompanion[],
  summonedIds: readonly string[],
  equippedShadowId: string | null,
): ShadowSellEligibility {
  const copyCount = allShadows.filter((s) => s.sourceEnemyId === shadow.sourceEnemyId).length;
  const isCurrentlyEquipped = equippedShadowId === shadow.id;
  const isCurrentlyActive = summonedIds.includes(shadow.id);
  const sellValue = SHADOW_SELL_VALUES_BY_RANK[shadow.rank] ?? 500;
  const requiresHighRiskConfirm = Boolean(shadow.isBossShadow || isMajorUniqueBossShadow(shadow));

  return {
    canSell: true,
    requiresHighRiskConfirm,
    reasonCode: requiresHighRiskConfirm ? 'high-risk-boss' : 'ok',
    reasonAr: requiresHighRiskConfirm
      ? 'ظل زعيم مميز — يمكن بيعه مقابل العملات بعد التأكيد.'
      : 'متاح للبيع مقابل العملات من حقيبة الظلال.',
    sellValue,
    copyCount,
    isCurrentlyActive,
    isCurrentlyEquipped,
  };
}

export function getProjectedRankKStats(shadow: ShadowCompanion): {
  attackPower: number;
  maxHp: number;
} {
  return {
    attackPower: Math.max(850, Math.round(shadow.attackPower * 2.35)),
    maxHp: Math.max(9600, Math.round(shadow.maxHp * 2.2)),
  };
}

export function canEvolveShadowToK(_shadow: ShadowCompanion): {
  eligible: boolean;
  reasonAr: string;
} {
  return {
    eligible: false,
    reasonAr: 'تمت إزالة ظل ملك الظلام من نظام ظلال اللاعب',
  };
}

export function createCanonicalStarterShadows(): ShadowCompanion[] {
  const normalSupport: ShadowCompanion = {
    id: STARTER_SUPPORT_SHADOW_ID,
    sourceEnemyId: STARTER_SUPPORT_SHADOW_ID,
    nameEn: 'UMBRA WING — SKY SAVIOR',
    nameAr: 'جناح السديم — ظل الإنقاذ',
    roleAr: 'ظل دعم وإنقاذ · شفاء مباشر يصل إلى 25% عند رتبة SSS',
    rank: 'E',
    rankAr: 'رتبة عادية · دعم',
    kind: 'rescue-support',
    permanentStarter: true,
    isBossShadow: false,
    attackPower: 14,
    hp: 360,
    maxHp: 360,
    level: 1,
    extractedAt: 1,
    accentHex: 0x38bdf8,
    abilities: getNebulaWingAbilities('E', 1),
  };

  return [normalSupport];
}

export function buildDeveloperTestShadows(existingShadows: readonly ShadowCompanion[]): ShadowCompanion[] {
  const result = existingShadows.map((s) => ({
    ...s,
    ...(Array.isArray(s.abilities) ? { abilities: [...s.abilities] } : {}),
  }));
  const seenIds = new Set(result.map((s) => s.id));
  const seenSources = new Set(result.map((s) => s.sourceEnemyId));
  let seq = 1;

  for (const tpl of Object.values(SHADOW_TEMPLATES)) {
    if (seenIds.has(tpl.id) || seenSources.has(tpl.sourceEnemyId)) continue;
    seenIds.add(tpl.id);
    seenSources.add(tpl.sourceEnemyId);
    result.push({
      id: tpl.id,
      sourceEnemyId: tpl.sourceEnemyId,
      nameEn: tpl.nameEn,
      nameAr: tpl.nameAr,
      roleAr: tpl.roleAr,
      rank: tpl.rank,
      rankAr: tpl.rankAr,
      kind: 'extracted',
      isBossShadow: tpl.isBossShadow,
      attackPower: tpl.attackPower,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      level: 1,
      extractedAt: seq++,
      accentHex: tpl.accentHex,
    });
  }

  if (!seenIds.has(SASUKE_SHADOW_ID) && !seenSources.has(SASUKE_BOSS_SOURCE_ID)) {
    seenIds.add(SASUKE_SHADOW_ID);
    seenSources.add(SASUKE_BOSS_SOURCE_ID);
    result.push({
      id: SASUKE_SHADOW_ID,
      sourceEnemyId: SASUKE_BOSS_SOURCE_ID,
      nameEn: 'Sasuke Shadow K',
      nameAr: 'ظل ساسكي K (Sasuke Shadow K)',
      roleAr: 'مقاتل أوتشيها أسطوري · نصل كوساناغي وتشيدوري',
      rank: 'K',
      rankAr: getRankLabelAr('K'),
      kind: 'extracted',
      isBossShadow: true,
      attackPower: SASUKE_SHADOW_BASE_ATTACK,
      hp: SASUKE_SHADOW_MAX_HP,
      maxHp: SASUKE_SHADOW_MAX_HP,
      level: 1,
      extractedAt: seq++,
      accentHex: 0x38bdf8,
      abilities: [
        `سلسلة كوساناغي المدمجة (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
        'اندفاع تشيدوري الكهربائي — كل ضربة ثالثة تطلق برقاً صاعقاً',
        'مناورة نينجا فائقة السرعة واستدعاء/إخفاء فوري',
      ],
    });
  }

  const devSssId = 'dev-test-shadow-sss';
  if (!seenIds.has(devSssId) && !result.some((s) => s.rank === 'SSS' && !s.isBossShadow)) {
    seenIds.add(devSssId);
    result.push({
      id: devSssId,
      sourceEnemyId: 'enemy-citadel-1',
      nameEn: 'ABYSSAL VANGUARD — SSS',
      nameAr: 'طليعة الهاوية — رتبة SSS',
      roleAr: 'فارس ظل أسطوري من رتبة SSS',
      rank: 'SSS',
      rankAr: SHADOW_RANK_LABELS.SSS,
      kind: 'extracted',
      isBossShadow: false,
      attackPower: 1850,
      hp: 4200,
      maxHp: 4200,
      level: 1,
      extractedAt: seq++,
      accentHex: 0xf43f5e,
    });
  }

  return result;
}

export interface ShadowTemplate {
  id: string;
  sourceEnemyId: string;
  nameEn: string;
  nameAr: string;
  roleAr: string;
  rank: ShadowRank;
  rankAr: string;
  isBossShadow: boolean;
  giantVariant?: 'main' | 'small';
  attackPower: number;
  maxHp: number;
  maxAttempts: number;
  successChancePct: number;
  accentHex: number;
}

export const SHADOW_TEMPLATES: Record<string, ShadowTemplate> = {
  'enemy-bab-1': {
    id: 'shadow-enemy-bab-1',
    sourceEnemyId: 'enemy-bab-1',
    nameEn: 'SHADOW DUELIST OF BAB AL-SALAM',
    nameAr: 'ظل مبارز باب السلام',
    roleAr: 'مبارز الظل السريع',
    rank: 'E',
    rankAr: 'رتبة E',
    isBossShadow: false,
    attackPower: 18,
    maxHp: 150,
    maxAttempts: 1,
    successChancePct: 75,
    accentHex: 0x3b82f6,
  },
  'enemy-hama-1': {
    id: 'shadow-enemy-hama-1',
    sourceEnemyId: 'enemy-hama-1',
    nameEn: 'SHADOW RAIDER OF ORONTES',
    nameAr: 'ظل قاطع ضفة العاصي',
    roleAr: 'مغير ضفاف النهر',
    rank: 'D',
    rankAr: 'رتبة D',
    isBossShadow: false,
    attackPower: 22,
    maxHp: 185,
    maxAttempts: 1,
    successChancePct: 70,
    accentHex: 0x6366f1,
  },
  'enemy-modern-1': {
    id: 'shadow-enemy-modern-1',
    sourceEnemyId: 'enemy-modern-1',
    nameEn: 'SHADOW SENTINEL OF AL-JALAA',
    nameAr: 'ظل حارس الجادة',
    roleAr: 'حارس الظل القتالي',
    rank: 'C',
    rankAr: 'رتبة C',
    isBossShadow: false,
    attackPower: 27,
    maxHp: 225,
    maxAttempts: 1,
    successChancePct: 62,
    accentHex: 0x7c3aed,
  },
  'enemy-citadel-1': {
    id: 'shadow-enemy-citadel-1',
    sourceEnemyId: 'enemy-citadel-1',
    nameEn: 'SHADOW KNIGHT OF ALEPPO',
    nameAr: 'ظل فارس قلعة حلب',
    roleAr: 'فارس الظل النخبوي',
    rank: 'B',
    rankAr: 'رتبة B',
    isBossShadow: false,
    attackPower: 35,
    maxHp: 290,
    maxAttempts: 1,
    successChancePct: 54,
    accentHex: 0x9333ea,
  },
  [GIANT_SMALL_SOURCE_ID]: {
    id: GIANT_SMALL_SHADOW_ID,
    sourceEnemyId: GIANT_SMALL_SOURCE_ID,
    nameEn: 'STONE RAIDER — WALL GIANT',
    nameAr: 'ظل عملاق الحجر الأصغر',
    roleAr: 'مقاتل السقف والجدران الصخري',
    rank: 'B',
    rankAr: 'رتبة B',
    isBossShadow: false,
    giantVariant: 'small',
    attackPower: 40,
    maxHp: 340,
    maxAttempts: 1,
    successChancePct: 52,
    accentHex: 0x6366f1,
  },
  [GIANT_MAIN_SOURCE_ID]: {
    id: GIANT_MAIN_SHADOW_ID,
    sourceEnemyId: GIANT_MAIN_SOURCE_ID,
    nameEn: 'IRONBOUND TITAN — WALL COLOSSUS',
    nameAr: 'ظل عملاق السور المدرع',
    roleAr: 'عملاق الحجر المظلم · محطم الصفوف',
    rank: 'A',
    rankAr: 'رتبة A · نخبة',
    isBossShadow: false,
    giantVariant: 'main',
    attackPower: 58,
    maxHp: 560,
    maxAttempts: 1,
    successChancePct: 45,
    accentHex: 0x8b5cf6,
  },
  [VARKON_BOSS_SOURCE_ID]: {
    id: VARKON_SHADOW_ID,
    sourceEnemyId: VARKON_BOSS_SOURCE_ID,
    nameEn: 'VARKON — SHADOW OF KIRO',
    nameAr: 'فاركون — ظل كيرو',
    roleAr: 'العملاق المؤسس المظلم · قائد الظلال',
    rank: 'S',
    rankAr: 'رتبة S · خاص',
    isBossShadow: true,
    attackPower: 78,
    maxHp: 720,
    maxAttempts: 1,
    successChancePct: 45,
    accentHex: 0xa855f7,
  },
  'war-boss-destruction': {
    id: 'shadow-war-boss-destruction',
    sourceEnemyId: 'war-boss-destruction',
    nameEn: 'DESTRUCTION OVERLORD SHADOW',
    nameAr: 'ظل زعيم التدمير البركاني',
    roleAr: 'زعيم حرب أسطوري · سحق ساحق واسع المدى (كومبو 6,000 → 15,000)',
    rank: 'S',
    rankAr: 'الرتبة S · زعيم حرب',
    isBossShadow: true,
    attackPower: 6000,
    maxHp: 2600,
    maxAttempts: 1,
    successChancePct: 42,
    accentHex: 0xff5a1f,
  },
  'war-boss-hunter': {
    id: 'shadow-war-boss-hunter',
    sourceEnemyId: 'war-boss-hunter',
    nameEn: 'CRIMSON HUNTER SHADOW',
    nameAr: 'ظل زعيم الصياد القرمزي',
    roleAr: 'زعيم حرب أسطوري · اندفاع سريع ومناجل مزدوجة (كومبو 6,000 → 15,000)',
    rank: 'S',
    rankAr: 'الرتبة S · زعيم حرب',
    isBossShadow: true,
    attackPower: 6000,
    maxHp: 2400,
    maxAttempts: 1,
    successChancePct: 42,
    accentHex: 0xf43f5e,
  },
  'war-boss-darkness': {
    id: 'shadow-war-boss-darkness',
    sourceEnemyId: 'war-boss-darkness',
    nameEn: 'SOVEREIGN OF DARKNESS SHADOW',
    nameAr: 'ظل زعيم الظلام الملكي',
    roleAr: 'زعيم حرب أسطوري · سيف الظلام وأمواج الهاوية (كومبو 6,000 → 15,000)',
    rank: 'S',
    rankAr: 'الرتبة S · زعيم حرب',
    isBossShadow: true,
    attackPower: 6000,
    maxHp: 2800,
    maxAttempts: 1,
    successChancePct: 42,
    accentHex: 0xa855f7,
  },
  'war-monster-fast': {
    id: 'shadow-war-monster-fast',
    sourceEnemyId: 'war-monster-fast',
    nameEn: 'WAR STALKER SHADOW',
    nameAr: 'ظل متعقب الحرب السريع',
    roleAr: 'مقاتل حرب سريع الانقضاض',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 220,
    maxHp: 900,
    maxAttempts: 1,
    successChancePct: 58,
    accentHex: 0x38bdf8,
  },
  'war-monster-ranged': {
    id: 'shadow-war-monster-ranged',
    sourceEnemyId: 'war-monster-ranged',
    nameEn: 'WAR ARCANIST SHADOW',
    nameAr: 'ظل رامي الحرب البعيد',
    roleAr: 'قناص طاقة الحرب بعيد المدى',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 260,
    maxHp: 820,
    maxAttempts: 1,
    successChancePct: 56,
    accentHex: 0x818cf8,
  },
  'war-monster-armored': {
    id: 'shadow-war-monster-armored',
    sourceEnemyId: 'war-monster-armored',
    nameEn: 'WAR IRONCLAD SHADOW',
    nameAr: 'ظل مدرع الحرب الصلب',
    roleAr: 'مقاتل حرب مدرع ثقيل',
    rank: 'B',
    rankAr: getRankLabelAr('B'),
    isBossShadow: false,
    attackPower: 420,
    maxHp: 1650,
    maxAttempts: 1,
    successChancePct: 50,
    accentHex: 0x9333ea,
  },
  'war-monster-massive': {
    id: 'shadow-war-monster-massive',
    sourceEnemyId: 'war-monster-massive',
    nameEn: 'WAR COLOSSUS SHADOW',
    nameAr: 'ظل وحش الحرب الضخم',
    roleAr: 'وحش حرب ثقيل الهجمات',
    rank: 'A',
    rankAr: getRankLabelAr('A'),
    isBossShadow: false,
    attackPower: 850,
    maxHp: 3200,
    maxAttempts: 1,
    successChancePct: 44,
    accentHex: 0xf43f5e,
  },
  'war-enemy-commander': {
    id: 'shadow-war-enemy-commander',
    sourceEnemyId: 'war-enemy-commander',
    nameEn: 'WAR LEGION COMMANDER SHADOW',
    nameAr: 'ظل قائد فيلق الحرب',
    roleAr: 'قائد ميداني من رتبة S',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: false,
    attackPower: 2400,
    maxHp: 6400,
    maxAttempts: 1,
    successChancePct: 38,
    accentHex: 0xa855f7,
  },
  'frontier-monster-fast': {
    id: 'shadow-frontier-monster-fast',
    sourceEnemyId: 'frontier-monster-fast',
    nameEn: 'FRONTIER STALKER SHADOW',
    nameAr: 'ظل مغير الحدود السريع',
    roleAr: 'مقاتل حدودي خاطف الهجمات',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 200,
    maxHp: 820,
    maxAttempts: 1,
    successChancePct: 58,
    accentHex: 0x38bdf8,
  },
  'frontier-monster-ranged': {
    id: 'shadow-frontier-monster-ranged',
    sourceEnemyId: 'frontier-monster-ranged',
    nameEn: 'FRONTIER MARKSMAN SHADOW',
    nameAr: 'ظل قناص الحدود',
    roleAr: 'رامي طاقة حدودي',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 240,
    maxHp: 760,
    maxAttempts: 1,
    successChancePct: 56,
    accentHex: 0x818cf8,
  },
  'frontier-monster-armored': {
    id: 'shadow-frontier-monster-armored',
    sourceEnemyId: 'frontier-monster-armored',
    nameEn: 'FRONTIER GUARDIAN SHADOW',
    nameAr: 'ظل حارس الحدود المدرع',
    roleAr: 'محارب حدودي صلب الدفاع',
    rank: 'B',
    rankAr: getRankLabelAr('B'),
    isBossShadow: false,
    attackPower: 390,
    maxHp: 1500,
    maxAttempts: 1,
    successChancePct: 50,
    accentHex: 0x9333ea,
  },
  'frontier-monster-massive': {
    id: 'shadow-frontier-monster-massive',
    sourceEnemyId: 'frontier-monster-massive',
    nameEn: 'FRONTIER BEHEMOTH SHADOW',
    nameAr: 'ظل عملاق الحدود الهائل',
    roleAr: 'وحش حدودي ساحق',
    rank: 'A',
    rankAr: getRankLabelAr('A'),
    isBossShadow: false,
    attackPower: 780,
    maxHp: 2900,
    maxAttempts: 1,
    successChancePct: 44,
    accentHex: 0xf43f5e,
  },
  'random-gate-e': {
    id: 'shadow-random-gate-e',
    sourceEnemyId: 'random-gate-e',
    nameEn: 'GATE STRAY SHADOW (E)',
    nameAr: 'ظل وحش البوابة (E)',
    roleAr: 'مخلوق صدع من رتبة E',
    rank: 'E',
    rankAr: getRankLabelAr('E'),
    isBossShadow: false,
    attackPower: 38,
    maxHp: 260,
    maxAttempts: 1,
    successChancePct: 72,
    accentHex: 0x94a3b8,
  },
  'random-gate-d': {
    id: 'shadow-random-gate-d',
    sourceEnemyId: 'random-gate-d',
    nameEn: 'GATE CRAWLER SHADOW (D)',
    nameAr: 'ظل وحش البوابة (D)',
    roleAr: 'مخلوق صدع من رتبة D',
    rank: 'D',
    rankAr: getRankLabelAr('D'),
    isBossShadow: false,
    attackPower: 95,
    maxHp: 520,
    maxAttempts: 1,
    successChancePct: 65,
    accentHex: 0x38bdf8,
  },
  'random-gate-c': {
    id: 'shadow-random-gate-c',
    sourceEnemyId: 'random-gate-c',
    nameEn: 'GATE FIEND SHADOW (C)',
    nameAr: 'ظل وحش البوابة (C)',
    roleAr: 'مخلوق صدع من رتبة C',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 260,
    maxHp: 1100,
    maxAttempts: 1,
    successChancePct: 58,
    accentHex: 0x22c55e,
  },
  'random-gate-b': {
    id: 'shadow-random-gate-b',
    sourceEnemyId: 'random-gate-b',
    nameEn: 'GATE REAPER SHADOW (B)',
    nameAr: 'ظل وحش البوابة (B)',
    roleAr: 'مخلوق صدع من رتبة B',
    rank: 'B',
    rankAr: getRankLabelAr('B'),
    isBossShadow: false,
    attackPower: 680,
    maxHp: 2400,
    maxAttempts: 1,
    successChancePct: 50,
    accentHex: 0xa855f7,
  },
  'random-gate-a': {
    id: 'shadow-random-gate-a',
    sourceEnemyId: 'random-gate-a',
    nameEn: 'GATE TITAN SHADOW (A)',
    nameAr: 'ظل وحش البوابة (A)',
    roleAr: 'مخلوق صدع من رتبة A',
    rank: 'A',
    rankAr: getRankLabelAr('A'),
    isBossShadow: false,
    attackPower: 1850,
    maxHp: 5200,
    maxAttempts: 1,
    successChancePct: 44,
    accentHex: 0xf59e0b,
  },
  'random-gate-s': {
    id: 'shadow-random-gate-s',
    sourceEnemyId: 'random-gate-s',
    nameEn: 'GATE SOVEREIGN SHADOW (S)',
    nameAr: 'ظل حارس البوابة (S)',
    roleAr: 'مخلوق صدع من رتبة S',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: false,
    attackPower: 6200,
    maxHp: 14000,
    maxAttempts: 1,
    successChancePct: 38,
    accentHex: 0xf43f5e,
  },
  'random-gate-ss': {
    id: 'shadow-random-gate-ss',
    sourceEnemyId: 'random-gate-ss',
    nameEn: 'GATE ABYSS WYRM SHADOW (SS)',
    nameAr: 'ظل عملاق البوابة (SS)',
    roleAr: 'مخلوق صدع نادر من رتبة SS',
    rank: 'SS',
    rankAr: getRankLabelAr('SS'),
    isBossShadow: false,
    attackPower: 18000,
    maxHp: 32000,
    maxAttempts: 1,
    successChancePct: 32,
    accentHex: 0xd946ef,
  },
  'city-conquest-soldier-c': {
    id: 'shadow-city-conquest-soldier-c',
    sourceEnemyId: 'city-conquest-soldier-c',
    nameEn: 'ROYAL GUARD SHADOW (C)',
    nameAr: 'ظل الحرس الملكي (C)',
    roleAr: 'جندي حراسة القلعة المحتلة',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 320,
    maxHp: 1250,
    maxAttempts: 1,
    successChancePct: 58,
    accentHex: 0x38bdf8,
  },
  'city-conquest-soldier-b': {
    id: 'shadow-city-conquest-soldier-b',
    sourceEnemyId: 'city-conquest-soldier-b',
    nameEn: 'ROYAL LANCER SHADOW (B)',
    nameAr: 'ظل الحرس الملكي (B)',
    roleAr: 'محارب حراسة القلعة المحتلة',
    rank: 'B',
    rankAr: getRankLabelAr('B'),
    isBossShadow: false,
    attackPower: 760,
    maxHp: 2600,
    maxAttempts: 1,
    successChancePct: 50,
    accentHex: 0x9333ea,
  },
  'city-conquest-soldier-a': {
    id: 'shadow-city-conquest-soldier-a',
    sourceEnemyId: 'city-conquest-soldier-a',
    nameEn: 'ROYAL PALADIN SHADOW (A)',
    nameAr: 'ظل الحرس الملكي (A)',
    roleAr: 'فارس نخبوي من القلعة المحتلة',
    rank: 'A',
    rankAr: getRankLabelAr('A'),
    isBossShadow: false,
    attackPower: 2100,
    maxHp: 5800,
    maxAttempts: 1,
    successChancePct: 44,
    accentHex: 0xf59e0b,
  },
  'city-conquest-soldier-s': {
    id: 'shadow-city-conquest-soldier-s',
    sourceEnemyId: 'city-conquest-soldier-s',
    nameEn: 'ROYAL TEMPLAR SHADOW (S)',
    nameAr: 'ظل الحرس الملكي (S)',
    roleAr: 'حارس العرش النخبوي',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: false,
    attackPower: 7500,
    maxHp: 16500,
    maxAttempts: 1,
    successChancePct: 38,
    accentHex: 0xf43f5e,
  },
  'city-conquest-king': {
    id: 'shadow-city-conquest-king',
    sourceEnemyId: 'city-conquest-king',
    nameEn: 'FALLOUT SOVEREIGN KING SHADOW',
    nameAr: 'ظل ملك المدينة المحتلة (SSS)',
    roleAr: 'زعيم عرش المدينة · قوة سيادية',
    rank: 'SSS',
    rankAr: getRankLabelAr('SSS'),
    isBossShadow: true,
    attackPower: 95000,
    maxHp: 110000,
    maxAttempts: 1,
    successChancePct: 32,
    accentHex: 0xfacc15,
  },
  [ASTRAL_TITAN_SOURCE_ID]: {
    id: ASTRAL_TITAN_SHADOW_ID,
    sourceEnemyId: ASTRAL_TITAN_SOURCE_ID,
    nameEn: 'ASTRAL TITAN — SHADOW',
    nameAr: 'العملاق النجمي — ظل الفضاء',
    roleAr: 'الزعيم النجمي الأسطوري · سيف الطاقة والعين البُعدية ASTRAL EYE',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: true,
    attackPower: 85000,
    maxHp: 48000,
    maxAttempts: 1,
    successChancePct: 45,
    accentHex: 0xa855f7,
  },
  [RAGNA_BOSS_SOURCE_ID]: {
    id: RAGNA_SHADOW_ID,
    sourceEnemyId: RAGNA_BOSS_SOURCE_ID,
    nameEn: 'RAGNA SHADOW K+',
    nameAr: 'ظل راغنا K+ (RAGNA SHADOW K+)',
    roleAr: `ظل الزعيم راغنا · السيف العملاق المتصدع والسلاسل القرمزية (${RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
    rank: 'K+',
    rankAr: getRankLabelAr('K+'),
    isBossShadow: true,
    attackPower: RAGNA_SHADOW_BASE_ATTACK,
    maxHp: RAGNA_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 22,
    accentHex: 0xf43f5e,
  },
  [TOJI_BOSS_SOURCE_ID]: {
    id: TOJI_SHADOW_ID,
    sourceEnemyId: TOJI_BOSS_SOURCE_ID,
    nameEn: 'TOJI SHADOW SSS+',
    nameAr: 'ظل توجي SSS+ (TOJI SHADOW)',
    roleAr: 'صياد اللعنات السريع · الرمح المقلوب والسريع الخاطف (قابل للتطوير)',
    rank: 'SSS+',
    rankAr: getRankLabelAr('SSS+'),
    isBossShadow: true,
    attackPower: TOJI_SHADOW_BASE_ATTACK,
    maxHp: TOJI_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 30,
    accentHex: 0xe11d48,
  },
  [MUZAN_BOSS_SOURCE_ID]: {
    id: MUZAN_SHADOW_ID,
    sourceEnemyId: MUZAN_BOSS_SOURCE_ID,
    nameEn: 'MUZAN SHADOW K+',
    nameAr: 'ظل موزان +K (MUZAN SHADOW K+)',
    roleAr: 'شيطان الدم الأعلى · سياط الجسد والذراعين وقدرة DEMONIC EXPANSION',
    rank: 'K+',
    rankAr: getRankLabelAr('K+'),
    isBossShadow: true,
    attackPower: MUZAN_SHADOW_BASE_ATTACK,
    maxHp: MUZAN_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 22,
    accentHex: 0xe11d48,
  },
  [GOJO_BOSS_SOURCE_ID]: {
    id: GOJO_SHADOW_ID,
    sourceEnemyId: GOJO_BOSS_SOURCE_ID,
    nameEn: 'GOJO SHADOW K+',
    nameAr: 'ظل غوجو K+ (GOJO SHADOW K+)',
    roleAr: 'الأقوى بلا منازع · تقنيات Blue و Red و Hollow Purple وقدرة INFINITY',
    rank: 'K+',
    rankAr: getRankLabelAr('K+'),
    isBossShadow: true,
    attackPower: GOJO_SHADOW_BASE_ATTACK,
    maxHp: GOJO_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 22,
    accentHex: 0x38bdf8,
  },
  [ITACHI_BOSS_SOURCE_ID]: {
    id: ITACHI_SHADOW_ID,
    sourceEnemyId: ITACHI_BOSS_SOURCE_ID,
    nameEn: 'ITACHI SUSANOO SHADOW M',
    nameAr: 'ظل إيتاتشي M (السوسانو القرمزي)',
    roleAr: 'ظل إيتاتشي أوتشيها · السوسانو القرمزي وسيف توتسوكا والأمانتيراسو',
    rank: 'M',
    rankAr: getRankLabelAr('M'),
    isBossShadow: true,
    attackPower: ITACHI_SHADOW_M_DAMAGE,
    maxHp: ITACHI_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 16,
    accentHex: 0xdc2626,
  },
  [SASUKE_BOSS_SOURCE_ID]: {
    id: SASUKE_SHADOW_ID,
    sourceEnemyId: SASUKE_BOSS_SOURCE_ID,
    nameEn: 'Sasuke Shadow K',
    nameAr: 'ظل ساسكي K (Sasuke Shadow K)',
    roleAr: 'مقاتل أوتشيها أسطوري · نصل كوساناغي وتشيدوري',
    rank: 'K',
    rankAr: getRankLabelAr('K'),
    isBossShadow: true,
    attackPower: SASUKE_SHADOW_BASE_ATTACK,
    maxHp: SASUKE_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 26,
    accentHex: 0x38bdf8,
  },
  [K_PLUS_BOSS_SOURCE_ID]: {
    id: K_PLUS_SHADOW_ID,
    sourceEnemyId: K_PLUS_BOSS_SOURCE_ID,
    nameEn: 'KAELOR SHADOW SSS',
    nameAr: 'ظل كايلور (SSS)',
    roleAr: 'الإمبراطور القرمزي · نصل الصدع السيادي وهالة SSS',
    rank: 'SSS',
    rankAr: getRankLabelAr('SSS'),
    isBossShadow: true,
    attackPower: 180_000,
    maxHp: 140_000,
    maxAttempts: 1,
    successChancePct: 36,
    accentHex: 0xf43f5e,
  },
  [ELEMENTAL_BOSS_SOURCE_ID]: {
    id: ELEMENTAL_SHADOW_ID,
    sourceEnemyId: ELEMENTAL_BOSS_SOURCE_ID,
    nameEn: 'ELEMENTAL MONSTER SHADOW',
    nameAr: 'ظل وحش العناصر الأربعة',
    roleAr: 'سيد العناصر الأربعة · النار والماء والريح والصاعقة',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: true,
    attackPower: 24_000,
    maxHp: 28_000,
    maxAttempts: 1,
    successChancePct: 44,
    accentHex: 0x38bdf8,
  },
  'citadel-mob-e': {
    id: 'shadow-citadel-mob-e',
    sourceEnemyId: 'citadel-mob-e',
    nameEn: 'Citadel Sentry Shadow',
    nameAr: 'ظل حارس القلعة (E)',
    roleAr: 'حرس الطوابق السفلى بالقلعة',
    rank: 'E',
    rankAr: getRankLabelAr('E'),
    isBossShadow: false,
    attackPower: 22,
    maxHp: 90,
    maxAttempts: 1,
    successChancePct: 68,
    accentHex: 0x94a3b8,
  },
  'citadel-mob-d': {
    id: 'shadow-citadel-mob-d',
    sourceEnemyId: 'citadel-mob-d',
    nameEn: 'Citadel Pike Shadow',
    nameAr: 'ظل حامل الرمح (D)',
    roleAr: 'مقاتل رماح القلعة',
    rank: 'D',
    rankAr: getRankLabelAr('D'),
    isBossShadow: false,
    attackPower: 65,
    maxHp: 210,
    maxAttempts: 1,
    successChancePct: 62,
    accentHex: 0x38bdf8,
  },
  'citadel-mob-c': {
    id: 'shadow-citadel-mob-c',
    sourceEnemyId: 'citadel-mob-c',
    nameEn: 'Citadel Duelist Shadow',
    nameAr: 'ظل مبارز الرماد (C)',
    roleAr: 'فارس القلعة المدرع',
    rank: 'C',
    rankAr: getRankLabelAr('C'),
    isBossShadow: false,
    attackPower: 180,
    maxHp: 520,
    maxAttempts: 1,
    successChancePct: 56,
    accentHex: 0x22c55e,
  },
  'citadel-mob-b': {
    id: 'shadow-citadel-mob-b',
    sourceEnemyId: 'citadel-mob-b',
    nameEn: 'Citadel Storm Shadow',
    nameAr: 'ظل قاطع العاصفة (B)',
    roleAr: 'سفاح الطوابق الوسطى بالقلعة',
    rank: 'B',
    rankAr: getRankLabelAr('B'),
    isBossShadow: false,
    attackPower: 520,
    maxHp: 1_400,
    maxAttempts: 1,
    successChancePct: 50,
    accentHex: 0xa855f7,
  },
  'citadel-mob-a': {
    id: 'shadow-citadel-mob-a',
    sourceEnemyId: 'citadel-mob-a',
    nameEn: 'Citadel Vanguard Shadow',
    nameAr: 'ظل حارس النخبة (A)',
    roleAr: 'طليعة القلعة الذهبية',
    rank: 'A',
    rankAr: getRankLabelAr('A'),
    isBossShadow: false,
    attackPower: 1_500,
    maxHp: 3_600,
    maxAttempts: 1,
    successChancePct: 45,
    accentHex: 0xf59e0b,
  },
  'citadel-mob-s': {
    id: 'shadow-citadel-mob-s',
    sourceEnemyId: 'citadel-mob-s',
    nameEn: 'Citadel Infernal Shadow',
    nameAr: 'ظل القائد القرمزي (S)',
    roleAr: 'قائد جيش الطبقة الثانية بالقلعة',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: false,
    attackPower: 5_200,
    maxHp: 11_000,
    maxAttempts: 1,
    successChancePct: 40,
    accentHex: 0xf43f5e,
  },
  'citadel-mob-ss': {
    id: 'shadow-citadel-mob-ss',
    sourceEnemyId: 'citadel-mob-ss',
    nameEn: 'Citadel Wyrm Shadow',
    nameAr: 'ظل تنين الهاوية (SS)',
    roleAr: 'حارس الطوابق العليا بالقلعة',
    rank: 'SS',
    rankAr: getRankLabelAr('SS'),
    isBossShadow: false,
    attackPower: 16_000,
    maxHp: 28_000,
    maxAttempts: 1,
    successChancePct: 34,
    accentHex: 0xd946ef,
  },
  'citadel-mob-sss': {
    id: 'shadow-citadel-mob-sss',
    sourceEnemyId: 'citadel-mob-sss',
    nameEn: 'Citadel Chaos Shadow',
    nameAr: 'ظل فارس الفوضى (SSS)',
    roleAr: 'نخبة الحرس الإمبراطوري بالقلعة',
    rank: 'SSS',
    rankAr: getRankLabelAr('SSS'),
    isBossShadow: false,
    attackPower: 48_000,
    maxHp: 75_000,
    maxAttempts: 1,
    successChancePct: 28,
    accentHex: 0xfacc15,
  },
  'citadel-boss-10': {
    id: 'shadow-citadel-boss-10',
    sourceEnemyId: 'citadel-boss-10',
    nameEn: 'VALGOR SHADOW',
    nameAr: 'ظل فالغور — حارس البوابة العاشرة (S)',
    roleAr: 'زعيم الطابق العاشر بالقلعة · قاهر البوابة الأولى',
    rank: 'S',
    rankAr: getRankLabelAr('S'),
    isBossShadow: true,
    attackPower: 22_000,
    maxHp: 45_000,
    maxAttempts: 1,
    successChancePct: 45,
    accentHex: 0xef4444,
  },
  'citadel-boss-20': {
    id: 'shadow-citadel-boss-20',
    sourceEnemyId: 'citadel-boss-20',
    nameEn: 'AZRAEL SHADOW',
    nameAr: 'ظل أزرائيل — حاكم الطابق 20 (SSS)',
    roleAr: 'زعيم الطابق العشرين بالقلعة · سيف السيادة SSS',
    rank: 'SSS',
    rankAr: getRankLabelAr('SSS'),
    isBossShadow: true,
    attackPower: 180_000,
    maxHp: 220_000,
    maxAttempts: 1,
    successChancePct: 34,
    accentHex: 0xfacc15,
  },
  'citadel-mob-k': {
    id: 'shadow-citadel-mob-k',
    sourceEnemyId: 'citadel-mob-k',
    nameEn: 'CITADEL ABYSSAL KNIGHT (K)',
    nameAr: 'فارس الهاوية الملكي (قلعة K)',
    roleAr: 'حارس الطوابق 31–34 بالقلعة · قتال سريع ومراوغة تكتيكية',
    rank: 'K',
    rankAr: getRankLabelAr('K'),
    isBossShadow: false,
    attackPower: 145_000,
    maxHp: 210_000,
    maxAttempts: 1,
    successChancePct: 26,
    accentHex: 0xf43f5e,
  },
  'citadel-mob-k-plus': {
    id: 'shadow-citadel-mob-k-plus',
    sourceEnemyId: 'citadel-mob-k-plus',
    nameEn: 'CITADEL SOVEREIGN SERAPH (K+)',
    nameAr: 'سيرافيم العرش الأعلى (قلعة +K)',
    roleAr: 'حارس الطوابق 35–39 بالقلعة · هجوم جماعي ومهارات فراغية',
    rank: 'K+',
    rankAr: getRankLabelAr('K+'),
    isBossShadow: false,
    attackPower: 280_000,
    maxHp: 390_000,
    maxAttempts: 1,
    successChancePct: 22,
    accentHex: 0xfacc15,
  },
  'citadel-boss-30': {
    id: 'shadow-citadel-boss-30',
    sourceEnemyId: 'citadel-boss-30',
    nameEn: 'SASUKE UCHIHA SHADOW (CITADEL F30)',
    nameAr: 'ظل ساسكي أوتشيها — القمة 30 (SSS+)',
    roleAr: `زعيم الطابق الثلاثين بالقلعة · ${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير`,
    rank: 'SSS+',
    rankAr: getRankLabelAr('SSS+'),
    isBossShadow: true,
    attackPower: SASUKE_SHADOW_BASE_ATTACK,
    maxHp: 280_000,
    maxAttempts: 1,
    successChancePct: 28,
    accentHex: 0xdc2626,
  },
  'citadel-boss-40': {
    id: 'shadow-citadel-boss-40',
    sourceEnemyId: 'citadel-boss-40',
    nameEn: 'FOUNDING TITAN SHADOW (CITADEL F40)',
    nameAr: 'ظل العملاق المؤسس — القمة 40 (M)',
    roleAr: `زعيم الطابق الأربعين بالقلعة · ${FOUNDING_40_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير`,
    rank: 'M',
    rankAr: getRankLabelAr('M'),
    isBossShadow: true,
    attackPower: FOUNDING_40_SHADOW_BASE_ATTACK,
    maxHp: FOUNDING_40_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 18,
    accentHex: 0xf43f5e,
  },
  'citadel-mob-f41': {
    id: 'shadow-citadel-mob-f41',
    sourceEnemyId: 'citadel-mob-f41',
    nameEn: 'ABYSSAL SPEAR SHADOW (F41)',
    nameAr: 'ظل حارس الهاوية الأرجواني (ط 41 · M)',
    roleAr: 'حارس الطابق 41 بالقلعة · طعنات هاوية سريعة',
    rank: 'M',
    rankAr: getRankLabelAr('M'),
    isBossShadow: false,
    attackPower: 900_000,
    maxHp: 1_150_000,
    maxAttempts: 1,
    successChancePct: 18,
    accentHex: 0xc026d3,
  },
  'citadel-mob-f42': {
    id: 'shadow-citadel-mob-f42',
    sourceEnemyId: 'citadel-mob-f42',
    nameEn: 'CRIMSON REAPER SHADOW (F42)',
    nameAr: 'ظل حاصد القرمزي (ط 42 · M)',
    roleAr: 'حارس الطابق 42 بالقلعة · منجل قرمزي قاتل',
    rank: 'M',
    rankAr: getRankLabelAr('M'),
    isBossShadow: false,
    attackPower: 1_150_000,
    maxHp: 1_350_000,
    maxAttempts: 1,
    successChancePct: 18,
    accentHex: 0xf43f5e,
  },
  'citadel-mob-f43': {
    id: 'shadow-citadel-mob-f43',
    sourceEnemyId: 'citadel-mob-f43',
    nameEn: 'PHANTOM VANGUARD SHADOW (F43)',
    nameAr: 'ظل طليعة الشبح (ط 43 · M)',
    roleAr: 'حارس الطابق 43 بالقلعة · سرعة شبحية وهجوم مزدوج',
    rank: 'M',
    rankAr: getRankLabelAr('M'),
    isBossShadow: false,
    attackPower: 1_450_000,
    maxHp: 1_600_000,
    maxAttempts: 1,
    successChancePct: 17,
    accentHex: 0x38bdf8,
  },
  'citadel-mob-f44': {
    id: 'shadow-citadel-mob-f44',
    sourceEnemyId: 'citadel-mob-f44',
    nameEn: 'ECLIPSE JUGGERNAUT SHADOW (F44)',
    nameAr: 'ظل جبار الكسوف (ط 44 · +M)',
    roleAr: 'حارس الطابق 44 بالقلعة · درع ثقيل وضربات ساحقة',
    rank: 'M+',
    rankAr: getRankLabelAr('M+'),
    isBossShadow: false,
    attackPower: 1_900_000,
    maxHp: 1_950_000,
    maxAttempts: 1,
    successChancePct: 15,
    accentHex: 0x10b981,
  },
  'citadel-mob-f45': {
    id: 'shadow-citadel-mob-f45',
    sourceEnemyId: 'citadel-mob-f45',
    nameEn: 'INFERNO DRAKE SHADOW (F45)',
    nameAr: 'ظل تنين الجحيم (ط 45 · +M)',
    roleAr: 'حارس الطابق 45 بالقلعة · زئير ناري ونصل مشتعل',
    rank: 'M+',
    rankAr: getRankLabelAr('M+'),
    isBossShadow: false,
    attackPower: 2_400_000,
    maxHp: 2_250_000,
    maxAttempts: 1,
    successChancePct: 15,
    accentHex: 0xef4444,
  },
  'citadel-mob-f46': {
    id: 'shadow-citadel-mob-f46',
    sourceEnemyId: 'citadel-mob-f46',
    nameEn: 'VOID CASTER SHADOW (F46)',
    nameAr: 'ظل ساحر الفراغ (ط 46 · +M)',
    roleAr: 'حارس الطابق 46 بالقلعة · طاقة فراغية متفجرة',
    rank: 'M+',
    rankAr: getRankLabelAr('M+'),
    isBossShadow: false,
    attackPower: 3_000_000,
    maxHp: 2_550_000,
    maxAttempts: 1,
    successChancePct: 14,
    accentHex: 0xa855f7,
  },
  'citadel-mob-f47': {
    id: 'shadow-citadel-mob-f47',
    sourceEnemyId: 'citadel-mob-f47',
    nameEn: 'STORM ASSASSIN SHADOW (F47)',
    nameAr: 'ظل قاتل العواصف (ط 47 · ++M)',
    roleAr: 'حارس الطابق 47 بالقلعة · وميض برقي خاطف',
    rank: 'M++',
    rankAr: getRankLabelAr('M++'),
    isBossShadow: false,
    attackPower: 3_800_000,
    maxHp: 2_800_000,
    maxAttempts: 1,
    successChancePct: 12,
    accentHex: 0xf97316,
  },
  'citadel-mob-f48': {
    id: 'shadow-citadel-mob-f48',
    sourceEnemyId: 'citadel-mob-f48',
    nameEn: 'ABYSS SERAPH SHADOW (F48)',
    nameAr: 'ظل سيرافيم الهاوية (ط 48 · ++M)',
    roleAr: 'حارس الطابق 48 بالقلعة · أجنحة الكسوف وسيوف متعددة',
    rank: 'M++',
    rankAr: getRankLabelAr('M++'),
    isBossShadow: false,
    attackPower: 4_700_000,
    maxHp: 3_050_000,
    maxAttempts: 1,
    successChancePct: 12,
    accentHex: 0x8b5cf6,
  },
  'citadel-mob-f49': {
    id: 'shadow-citadel-mob-f49',
    sourceEnemyId: 'citadel-mob-f49',
    nameEn: 'VOID COLOSSUS SHADOW (F49)',
    nameAr: 'ظل عملاق الفراغ (ط 49 · N)',
    roleAr: 'حارس البوابة 49 بالقلعة · قوة رتبة N الساحقة',
    rank: 'N',
    rankAr: getRankLabelAr('N'),
    isBossShadow: false,
    attackPower: 6_200_000,
    maxHp: 3_300_000,
    maxAttempts: 1,
    successChancePct: 10,
    accentHex: 0x22d3ee,
  },
  'citadel-boss-50': {
    id: NOCTURNE_50_SHADOW_ID,
    sourceEnemyId: NOCTURNE_50_BOSS_SOURCE_ID,
    nameEn: 'NOCTURNE LORD SHADOW (CITADEL F50)',
    nameAr: 'ظل لورد الكسوف نوكتورن — القمة 50 (N)',
    roleAr: `زعيم الطابق الخمسين بالقلعة · ${NOCTURNE_50_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير`,
    rank: 'N',
    rankAr: getRankLabelAr('N'),
    isBossShadow: true,
    attackPower: NOCTURNE_50_SHADOW_BASE_ATTACK,
    maxHp: NOCTURNE_50_SHADOW_MAX_HP,
    maxAttempts: 1,
    successChancePct: 100,
    accentHex: 0x14b8a6,
  },
};

export interface ShadowShopOffer {
  sourceEnemyId: string;
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  descriptionAr: string;
  rank: ShadowRank;
  rankAr: string;
  attackPower: number;
  maxHp: number;
  buyPrice: number;
  isBossShadow: boolean;
  uniqueOwned: boolean;
  accentHex: number;
  abilities: string[];
}

export const SHADOW_SHOP_CATALOG: ShadowShopOffer[] = [
  {
    sourceEnemyId: 'enemy-bab-1',
    id: SHADOW_TEMPLATES['enemy-bab-1'].id,
    nameAr: SHADOW_TEMPLATES['enemy-bab-1'].nameAr,
    nameEn: SHADOW_TEMPLATES['enemy-bab-1'].nameEn,
    roleAr: SHADOW_TEMPLATES['enemy-bab-1'].roleAr,
    descriptionAr: 'مقاتل ظل سريع وخفيف الهجوم من أزقة باب السلام، مثالي لبداية جيش الظلال.',
    rank: SHADOW_TEMPLATES['enemy-bab-1'].rank,
    rankAr: SHADOW_TEMPLATES['enemy-bab-1'].rankAr,
    attackPower: SHADOW_TEMPLATES['enemy-bab-1'].attackPower,
    maxHp: SHADOW_TEMPLATES['enemy-bab-1'].maxHp,
    buyPrice: 350,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['enemy-bab-1'].accentHex,
    abilities: ['اندفاع ظل سريع نحو الخصوم القريبين', 'هجمات سيف خفيفة متواصلة'],
  },
  {
    sourceEnemyId: 'enemy-hama-1',
    id: SHADOW_TEMPLATES['enemy-hama-1'].id,
    nameAr: SHADOW_TEMPLATES['enemy-hama-1'].nameAr,
    nameEn: SHADOW_TEMPLATES['enemy-hama-1'].nameEn,
    roleAr: SHADOW_TEMPLATES['enemy-hama-1'].roleAr,
    descriptionAr: 'محارب ظل شرس يحمي الجوانب ويلاحق الأعداء بقدرة تحمل أعلى.',
    rank: SHADOW_TEMPLATES['enemy-hama-1'].rank,
    rankAr: SHADOW_TEMPLATES['enemy-hama-1'].rankAr,
    attackPower: SHADOW_TEMPLATES['enemy-hama-1'].attackPower,
    maxHp: SHADOW_TEMPLATES['enemy-hama-1'].maxHp,
    buyPrice: 650,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['enemy-hama-1'].accentHex,
    abilities: ['ضربات مزدوجة من الأجنحة', 'ملاحقة الأعداء السريعين'],
  },
  {
    sourceEnemyId: 'enemy-modern-1',
    id: SHADOW_TEMPLATES['enemy-modern-1'].id,
    nameAr: SHADOW_TEMPLATES['enemy-modern-1'].nameAr,
    nameEn: SHADOW_TEMPLATES['enemy-modern-1'].nameEn,
    roleAr: SHADOW_TEMPLATES['enemy-modern-1'].roleAr,
    descriptionAr: 'حارس قتالي متوازن يشتبك مع الأعداء ويثبّت خط الهجوم الأمامي.',
    rank: SHADOW_TEMPLATES['enemy-modern-1'].rank,
    rankAr: SHADOW_TEMPLATES['enemy-modern-1'].rankAr,
    attackPower: SHADOW_TEMPLATES['enemy-modern-1'].attackPower,
    maxHp: SHADOW_TEMPLATES['enemy-modern-1'].maxHp,
    buyPrice: 1100,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['enemy-modern-1'].accentHex,
    abilities: ['هجمة حارس متوازنة', 'درع صمود قتالي في الساحات'],
  },
  {
    sourceEnemyId: 'enemy-citadel-1',
    id: SHADOW_TEMPLATES['enemy-citadel-1'].id,
    nameAr: SHADOW_TEMPLATES['enemy-citadel-1'].nameAr,
    nameEn: SHADOW_TEMPLATES['enemy-citadel-1'].nameEn,
    roleAr: SHADOW_TEMPLATES['enemy-citadel-1'].roleAr,
    descriptionAr: 'فارس ظل نخبوي مدرع من قلعة حلب بصلابة عالية وضربات قاطعة.',
    rank: SHADOW_TEMPLATES['enemy-citadel-1'].rank,
    rankAr: SHADOW_TEMPLATES['enemy-citadel-1'].rankAr,
    attackPower: SHADOW_TEMPLATES['enemy-citadel-1'].attackPower,
    maxHp: SHADOW_TEMPLATES['enemy-citadel-1'].maxHp,
    buyPrice: 1750,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['enemy-citadel-1'].accentHex,
    abilities: ['ضربة فارس القلعة الثقيلة', 'دفاع متماسك أمام الهجمات'],
  },
  {
    sourceEnemyId: GIANT_SMALL_SOURCE_ID,
    id: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].id,
    nameAr: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].nameAr,
    nameEn: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].nameEn,
    roleAr: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].roleAr,
    descriptionAr: 'عملاق حجري سريع الانتشار يحطم تجمعات الأعداء بقبضاته الصخرية.',
    rank: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].rank,
    rankAr: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].rankAr,
    attackPower: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].attackPower,
    maxHp: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].maxHp,
    buyPrice: 2800,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES[GIANT_SMALL_SOURCE_ID].accentHex,
    abilities: ['سحق صخري قريب المدى', 'صحة مرتفعة لتحمل الصدمات'],
  },
  {
    sourceEnemyId: GIANT_MAIN_SOURCE_ID,
    id: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].id,
    nameAr: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].nameAr,
    nameEn: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].nameEn,
    roleAr: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].roleAr,
    descriptionAr: 'عملاق مدرع ضخم من رتبة A يفتح الثغرات في صفوف الغزاة والزعماء.',
    rank: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].rank,
    rankAr: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].rankAr,
    attackPower: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].attackPower,
    maxHp: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].maxHp,
    buyPrice: 5400,
    isBossShadow: false,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES[GIANT_MAIN_SOURCE_ID].accentHex,
    abilities: ['زلزال العملاق المدرع', 'تحطيم دفاعات الخصوم'],
  },
  {
    sourceEnemyId: VARKON_BOSS_SOURCE_ID,
    id: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].id,
    nameAr: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].nameAr,
    nameEn: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].nameEn,
    roleAr: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].roleAr,
    descriptionAr: 'العملاق المؤسس فاركون من رتبة S؛ يستدعى بمشهد سينمائي مهيب ويقود الظلال.',
    rank: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].rank,
    rankAr: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].rankAr,
    attackPower: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].attackPower,
    maxHp: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].maxHp,
    buyPrice: 15000,
    isBossShadow: true,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID].accentHex,
    abilities: ['استدعاء العملاق المؤسس السينمائي', 'ضربات أرضية عملاقة واسعة المدى'],
  },
  {
    sourceEnemyId: 'war-boss-destruction',
    id: SHADOW_TEMPLATES['war-boss-destruction'].id,
    nameAr: SHADOW_TEMPLATES['war-boss-destruction'].nameAr,
    nameEn: SHADOW_TEMPLATES['war-boss-destruction'].nameEn,
    roleAr: SHADOW_TEMPLATES['war-boss-destruction'].roleAr,
    descriptionAr: 'ظل زعيم التدمير البركاني بمطرقة الحمم الساحقة وضرر كومبو يبدأ من 6,000.',
    rank: SHADOW_TEMPLATES['war-boss-destruction'].rank,
    rankAr: SHADOW_TEMPLATES['war-boss-destruction'].rankAr,
    attackPower: SHADOW_TEMPLATES['war-boss-destruction'].attackPower,
    maxHp: SHADOW_TEMPLATES['war-boss-destruction'].maxHp,
    buyPrice: 24000,
    isBossShadow: true,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['war-boss-destruction'].accentHex,
    abilities: ['مطرقة التدمير البركانية', 'ضرر كومبو هائل (6,000 → 15,000)'],
  },
  {
    sourceEnemyId: 'war-boss-hunter',
    id: SHADOW_TEMPLATES['war-boss-hunter'].id,
    nameAr: SHADOW_TEMPLATES['war-boss-hunter'].nameAr,
    nameEn: SHADOW_TEMPLATES['war-boss-hunter'].nameEn,
    roleAr: SHADOW_TEMPLATES['war-boss-hunter'].roleAr,
    descriptionAr: 'ظل زعيم الصياد القرمزي السريع بالمناجل المزدوجة وهجمات الانقضاض الخاطف.',
    rank: SHADOW_TEMPLATES['war-boss-hunter'].rank,
    rankAr: SHADOW_TEMPLATES['war-boss-hunter'].rankAr,
    attackPower: SHADOW_TEMPLATES['war-boss-hunter'].attackPower,
    maxHp: SHADOW_TEMPLATES['war-boss-hunter'].maxHp,
    buyPrice: 24000,
    isBossShadow: true,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['war-boss-hunter'].accentHex,
    abilities: ['اندفاع المناجل القرمزية', 'ضرر كومبو خاطف (6,000 → 15,000)'],
  },
  {
    sourceEnemyId: 'war-boss-darkness',
    id: SHADOW_TEMPLATES['war-boss-darkness'].id,
    nameAr: SHADOW_TEMPLATES['war-boss-darkness'].nameAr,
    nameEn: SHADOW_TEMPLATES['war-boss-darkness'].nameEn,
    roleAr: SHADOW_TEMPLATES['war-boss-darkness'].roleAr,
    descriptionAr: 'ظل زعيم الظلام الملكي بسيف الهاوية وأمواج الظلام القاتلة.',
    rank: SHADOW_TEMPLATES['war-boss-darkness'].rank,
    rankAr: SHADOW_TEMPLATES['war-boss-darkness'].rankAr,
    attackPower: SHADOW_TEMPLATES['war-boss-darkness'].attackPower,
    maxHp: SHADOW_TEMPLATES['war-boss-darkness'].maxHp,
    buyPrice: 28000,
    isBossShadow: true,
    uniqueOwned: false,
    accentHex: SHADOW_TEMPLATES['war-boss-darkness'].accentHex,
    abilities: ['أمواج الهاوية البنفسجية', 'ضربات ملكية قاطعة (6,000 → 15,000)'],
  },
  {
    sourceEnemyId: SASUKE_BOSS_SOURCE_ID,
    id: SASUKE_SHADOW_ID,
    nameAr: 'ظل ساسكي K (Sasuke Shadow K)',
    nameEn: 'Sasuke Shadow K',
    roleAr: 'مقاتل أوتشيها أسطوري · نصل كوساناغي وتشيدوري',
    descriptionAr: `مقاتل نينجا من رتبة K بقوة هجوم أساسية ${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} وسلسلة كوساناغي وتشيدوري الصاعقة.`,
    rank: 'K',
    rankAr: 'الرتبة K · السيادة المطلقة',
    attackPower: SASUKE_SHADOW_BASE_ATTACK,
    maxHp: SASUKE_SHADOW_MAX_HP,
    buyPrice: 110000,
    isBossShadow: true,
    uniqueOwned: true,
    accentHex: 0x38bdf8,
    abilities: [
      `سلسلة كوساناغي المدمجة (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
      'اندفاع تشيدوري الكهربائي كل ثالث ضربة',
    ],
  },
  {
    sourceEnemyId: ASTRAL_TITAN_SOURCE_ID,
    id: ASTRAL_TITAN_SHADOW_ID,
    nameAr: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].nameAr,
    nameEn: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].nameEn,
    roleAr: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].roleAr,
    descriptionAr: 'العملاق النجمي من رتبة S بقوة 85,000 وسيف الطاقة والعين البُعدية ASTRAL EYE.',
    rank: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].rank,
    rankAr: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].rankAr,
    attackPower: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].attackPower,
    maxHp: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].maxHp,
    buyPrice: 165000,
    isBossShadow: true,
    uniqueOwned: true,
    accentHex: SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID].accentHex,
    abilities: ['سيف الطاقة النجمي الكاسح (85,000 ضرر)', 'توهج العين البُعدية ASTRAL EYE'],
  },
];

export const WAR_BOSS_SHADOW_SOURCE_IDS = [
  'war-boss-destruction',
  'war-boss-hunter',
  'war-boss-darkness',
] as const;
export const WAR_BOSS_SHADOW_BASE_COMBO_DAMAGE = 6000;
export const WAR_BOSS_SHADOW_MAX_COMBO_DAMAGE = 15000;
export const WAR_BOSS_SHADOW_MAX_LEVEL = 10;
export const WAR_BOSS_SHADOW_DAMAGE_BY_LEVEL = [
  6000, 7000, 8000, 9000, 10000, 11000, 12000, 13000, 14000, 15000,
] as const;

export function isWarBossShadowSource(sourceEnemyId: string | undefined): boolean {
  return (
    sourceEnemyId === 'war-boss-destruction' ||
    sourceEnemyId === 'war-boss-hunter' ||
    sourceEnemyId === 'war-boss-darkness'
  );
}

export function getShadowUpgradeCoinCost(
  shadow: Pick<ShadowCompanion, 'sourceEnemyId' | 'level'>,
): number {
  const lvl = Math.max(1, shadow.level || 1);
  if (shadow.sourceEnemyId === ITACHI_BOSS_SOURCE_ID) {
    return 25_000 * lvl;
  }
  if (shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID) {
    return 15_000 * lvl;
  }
  if (shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID) {
    return 15_000 * lvl;
  }
  if (shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID) {
    return 12_000 * lvl;
  }
  if (shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID) {
    return 10_000 * lvl;
  }
  if (shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID) {
    return 8_000 * lvl;
  }
  if (isWarBossShadowSource(shadow.sourceEnemyId)) {
    return 2_000 * lvl;
  }
  return 180 * lvl;
}

export function getWarBossShadowComboDamage(level: number): number {
  const clamped = Math.max(
    1,
    Math.min(WAR_BOSS_SHADOW_MAX_LEVEL, Math.floor(Number.isFinite(level) ? level : 1)),
  );
  return WAR_BOSS_SHADOW_DAMAGE_BY_LEVEL[clamped - 1];
}

export function isEligibleShadowSource(sourceEnemyId: string): boolean {
  return Boolean(SHADOW_TEMPLATES[sourceEnemyId]);
}

export type RemnantZoneTag = 'surface' | 'boss_arena' | 'random_gate' | 'city_conquest';

interface ActiveRemnant {
  id: string;
  instanceKey?: string;
  mandatoryInvasionGate?: boolean;
  template: ShadowTemplate;
  position: THREE.Vector3;
  inBossArena: boolean;
  zoneTag: RemnantZoneTag;
  attemptsRemaining: number;
  maxAttempts: number;
  successChancePct: number;
  lifeRemaining: number;
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  coreMesh: THREE.Mesh;
  plumes: THREE.Mesh[];
  moteAngles: number[];
}

interface SCombatExtraRig {
  capeGroup: THREE.Group;
  runeOrbitGroup: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  bladeMat: THREE.MeshStandardMaterial;
  currentHp: number;
  dodgeCooldown: number;
  dodgeTimer: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  comboIndex: number;
  strafeDir: number;
  strafeSwitchTimer: number;
  recoverTimer: number;
  repositionBurstTimer: number;
}

interface RescueFlyingRig {
  normalGroup: THREE.Group;
  flyingGroup: THREE.Group;
  wingLeftInner: THREE.Group;
  wingLeftOuter: THREE.Group;
  wingRightInner: THREE.Group;
  wingRightOuter: THREE.Group;
  tailGroup: THREE.Group;
  talonLeft: THREE.Group;
  talonRight: THREE.Group;
  carryAnchor: THREE.Object3D;
  eyeMat: THREE.MeshStandardMaterial;
  flapPhase: number;
}

export interface RescueControlOverride {
  active: boolean;
  phase: RescuePhase;
  wingWorldPos: THREE.Vector3;
  wingYaw: number;
  wingPitch: number;
  wingBank: number;
  transformed: boolean;
  carrying: boolean;
  flapSpeed: number;
}

interface RankKVisualExtra {
  haloGroup: THREE.Group;
  groundSealInner: THREE.Mesh;
  groundSealOuter: THREE.Mesh;
  orbitShards: THREE.Mesh[];
  fadeMats: THREE.Material[];
  dispose: () => void;
}

interface ShadowMaterialFadeEntry {
  mat: THREE.Material & { opacity: number; transparent: boolean };
  baseOpacity: number;
  baseTransparent: boolean;
}

interface ShadowAuraHandle {
  group: THREE.Group;
  pool: THREE.Mesh;
  wisps: THREE.Mesh[];
  wispBaseY: number[];
  wispRadius: number[];
  wispAngles: number[];
  maxHeight: number;
  fadeMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number }>;
  dispose: () => void;
}

interface SummonedShadowRig {
  shadowId: string;
  data: ShadowCompanion;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  foundingRig?: FoundingTitanShadowRig;
  darknessRig?: DarknessKingRig;
  rankKExtra?: RankKVisualExtra;
  giantRig?: ArmoredGiantRig;
  enemyVisualRig?: EnemyVisualRig;
  warBossRig?: WarArticulatedRig;
  elementalRig?: ElementalMonsterRig;
  fadeEntries?: ShadowMaterialFadeEntry[];
  clonedMaterialsForDispose?: THREE.Material[];
  extraTexturesForDispose?: THREE.Texture[];
  shadowAura?: ShadowAuraHandle;
  sCombatExtra?: SCombatExtraRig;
  rescueRig?: RescueFlyingRig;
  sasukeRig?: SasukeRig;
  astralRig?: AstralTitanRig;
  ragnaRig?: RagnaRig;
  tojiRig?: TojiRig;
  muzanRig?: MuzanGuardRig;
  gojoRig?: GojoRig;
  itachiRig?: ItachiRig;
  kPlusRig?: KPlusOverlordRig;
  nocturne50Rig?: CitadelMonsterVisualRig;
  muzanEntranceTimer?: number;
  muzanEntranceBurstFired?: boolean;
  auraRing: THREE.Mesh;
  position: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  attackCooldown: number;
  attackCounter?: number;
  entranceBurstFired?: boolean;
  swingTimer: number;
  emergeTimer: number;
  dismissTimer: number;
  inArena: boolean;
}

export interface ShadowCombatHooks {
  physics: CollisionWorld;
  npcs: NpcManager;
  bossArena: BossArenaSystem;
  firstGuardian: FirstGuardianBoss;
  bossCallbacks: BossUpdateCallbacks;
  darknessKing?: DarknessKingBoss;
  inSecondBossWorld?: boolean;
  inRandomGateWorld?: boolean;
  randomGateArenaY?: number;
  resolveRandomGateConstraints?: (pos: THREE.Vector3, radius: number) => void;
  onDarknessBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isHeavy: boolean,
    labelAr: string,
  ) => void;
  onDarknessMinionHit?: (
    minionId: string,
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  sasukeBoss?: SasukeBoss;
  onSasukeBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  elementalBoss?: ElementalMonsterBoss;
  onElementalBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  muzanGuard?: MuzanTunnelGuardBoss;
  muzanTunnelArena?: MuzanTunnelArena;
  inMuzanTunnel?: boolean;
  onMuzanGuardHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  gojoBoss?: GojoBoss;
  onGojoBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  itachiBoss?: ItachiBoss;
  itachiArena?: ItachiArenaSystem;
  inItachiArena?: boolean;
  onItachiBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  kPlusGateArena?: KPlusGateArena;
  inKPlusGateArena?: boolean;
  onKPlusBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  astralTitan?: AstralTitanBoss;
  inAstralDimension?: boolean;
  onAstralBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  onAstralExtractionComplete?: (companion: ShadowCompanion) => void;
  ragnaBoss?: RagnaBoss;
  ragnaArena?: RagnaUndergroundArena;
  inRagnaArena?: boolean;
  onRagnaBossHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => void;
  tojiInvasion?: {
    isFightable: () => boolean;
    getCombatPosition: (out: THREE.Vector3) => THREE.Vector3;
    getCombatRadius: () => number;
    applyHit: (rawDamage: number, attackerPos: THREE.Vector3, labelAr: string) => void;
  };
  giantInvasion?: GiantInvasionManager;
  giantCallbacks?: GiantInvasionCallbacks;
  combatVfx: CombatVfxSystem;
  inBossArena: boolean;
  rescueActive?: boolean;
  playerPos: THREE.Vector3;
  playerRotY: number;
  onEnemyDefeated: (enemy: EnemyActor) => void;
  onBossDefeatStart: () => void;
  onFloatingDamage: (
    pos: THREE.Vector3,
    damage: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ) => void;
  onShadowAttackSound: () => void;
  onSRankSlashSound?: (comboIndex: number) => void;
  onSRankDodgeSound?: () => void;
  onFoundingSummonCommand?: (meta?: BossSummonMeta) => void;
  onFoundingSummonVortex?: (meta?: BossSummonMeta) => void;
  onFoundingSummonRise?: (meta?: BossSummonMeta) => void;
  onFoundingSummonScream?: (sequenceId: string, meta?: BossSummonMeta) => void;
  onFoundingSummonImpact?: (meta?: BossSummonMeta) => void;
  onFoundingSummonComplete?: (meta?: BossSummonMeta) => void;
  onFoundingExtractionSinkProgress?: (progress: number) => void;
  onFoundingExtractionImpact?: () => void;
  onFoundingExtractionSuccessSfx?: () => void;
  onFoundingExtractionComplete?: () => void;
  findWarTarget?: (origin: THREE.Vector3, maxRange: number) => THREE.Vector3 | null;
  onHitWarTarget?: (
    origin: THREE.Vector3,
    range: number,
    damage: number,
    attackerPos: THREE.Vector3,
    labelAr: string,
  ) => boolean;
  inGojoVoidDomain?: boolean;
  inCityConquest?: boolean;
  gojoVoidCenter?: THREE.Vector3;
  gojoVoidRadius?: number;
  getGojoVoidTargetPos?: () => THREE.Vector3 | null;
  onGojoVoidTargetHit?: (
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isHeavy: boolean,
    labelAr: string,
  ) => void;
}

export interface BossSummonMeta {
  shadowId: string;
  sourceEnemyId: string;
  shadowNameAr: string;
  shadowNameEn: string;
  isDarknessKing: boolean;
  isAstralTitan?: boolean;
  isRankK: boolean;
}

export interface ShadowToggleOutcome {
  ok: boolean;
  summoned: boolean;
  messageAr: string;
  startedFoundingSummon?: boolean;
  dismissedFoundingTitan?: boolean;
  foundingSequenceId?: string;
}

export interface FoundingSummonSnapshot {
  mode: 'summon' | 'extract';
  active: boolean;
  elapsed: number;
  duration: number;
  sequenceId: string;
  playerPos: THREE.Vector3;
  spawnPos: THREE.Vector3;
  playerAimYaw: number;
  facingYaw: number;
  shadowNameAr?: string;
  sourceEnemyId?: string;
  isDarknessKing?: boolean;
  isRankK?: boolean;
}

export interface ShadowExtractOutcome {
  attempted: boolean;
  success: boolean;
  startedFoundingExtraction?: boolean;
  failedFoundingGateExtraction?: boolean;
  completedFoundingGateAttempt?: boolean;
  foundingSequenceId?: string;
  extractedShadow?: ShadowCompanion;
  feedback: ShadowExtractionFeedback | null;
}

/**
 * Calibrated target heights:
 * - Player character height in world space is ~2.10–2.22m.
 * - Standard & humanoid shadows stand slightly taller (~2.36–2.42m).
 * - Colossal bosses & wall giants are proportionally scaled down (~2.46–2.72m)
 *   so they remain imposing without obstructing movement or camera visibility.
 */
export const NORMALIZED_SHADOW_TARGET_HEIGHT = 2.38;
export const ASTRAL_SHADOW_RAW_HEIGHT = 10.95;
export const ASTRAL_SHADOW_TARGET_HEIGHT = 2.72;
export const ASTRAL_SHADOW_RIG_SCALE = ASTRAL_SHADOW_TARGET_HEIGHT / ASTRAL_SHADOW_RAW_HEIGHT;

const _normBox = new THREE.Box3();
const _normMeshBox = new THREE.Box3();
const _normSize = new THREE.Vector3();

function getTargetShadowHeight(shadow: ShadowCompanion): number {
  const src = shadow.sourceEnemyId;
  if (shadow.id === NOCTURNE_50_SHADOW_ID || src === NOCTURNE_50_BOSS_SOURCE_ID) return 2.78;
  if (shadow.id === ASTRAL_TITAN_SHADOW_ID || src === ASTRAL_TITAN_SOURCE_ID) return 2.72;
  if (shadow.id === DARKNESS_KING_SHADOW_ID || src === DARKNESS_KING_SOURCE_ID) return 2.7;
  if (shadow.id === VARKON_SHADOW_ID || src === VARKON_BOSS_SOURCE_ID) return 2.68;
  if (src === 'war-boss-destruction') return 2.64;
  if (shadow.id === K_PLUS_SHADOW_ID || src === K_PLUS_BOSS_SOURCE_ID) return 2.62;
  if (shadow.id === GIANT_MAIN_SHADOW_ID || src === GIANT_MAIN_SOURCE_ID) return 2.62;
  if (src === 'war-boss-darkness') return 2.6;
  if (src === 'elemental-monster' || src.includes('elemental')) return 2.58;
  if (src === 'war-monster-massive') return 2.56;
  if (shadow.id === RAGNA_SHADOW_ID || src === RAGNA_BOSS_SOURCE_ID) return 2.54;
  if (src === 'war-boss-hunter') return 2.48;
  if (shadow.id === GIANT_SMALL_SHADOW_ID || src === GIANT_SMALL_SOURCE_ID) return 2.46;
  if (isItachiShadow(shadow)) return shadow.rank === 'M++' ? 2.74 : 2.58;
  if (shadow.id === GOJO_SHADOW_ID || src === GOJO_BOSS_SOURCE_ID) return 2.42;
  if (
    shadow.id === MUZAN_SHADOW_ID ||
    src === MUZAN_BOSS_SOURCE_ID ||
    shadow.id === TOJI_SHADOW_ID ||
    src === TOJI_BOSS_SOURCE_ID ||
    shadow.id === SASUKE_SHADOW_ID ||
    src === SASUKE_BOSS_SOURCE_ID ||
    shadow.id === STARTER_S_SHADOW_ID
  ) {
    return 2.4;
  }
  if (shadow.id === STARTER_SUPPORT_SHADOW_ID) return 2.36;
  if (shadow.isBossShadow) return 2.58;
  return NORMALIZED_SHADOW_TARGET_HEIGHT;
}

function measureObjectStandingBounds(obj: THREE.Object3D): {
  minY: number;
  maxY: number;
  height: number;
  spanXZ: number;
} {
  obj.updateMatrixWorld(true);
  _normBox.makeEmpty();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    if (!mesh.geometry.boundingBox) {
      mesh.geometry.computeBoundingBox();
    }
    const localBox = mesh.geometry.boundingBox;
    if (!localBox) return;
    _normMeshBox.copy(localBox).applyMatrix4(mesh.matrixWorld);
    // Ignore thin horizontal ground pools/aura discs when computing standing silhouette height
    const mHeight = _normMeshBox.max.y - _normMeshBox.min.y;
    const mSpanXZ = Math.max(
      _normMeshBox.max.x - _normMeshBox.min.x,
      _normMeshBox.max.z - _normMeshBox.min.z,
    );
    if (mHeight < 0.035 && mSpanXZ > 0.35) return;
    _normBox.union(_normMeshBox);
  });
  if (_normBox.isEmpty()) {
    return { minY: 0, maxY: 2.0, height: 2.0, spanXZ: 0.9 };
  }
  _normBox.getSize(_normSize);
  return {
    minY: _normBox.min.y,
    maxY: _normBox.max.y,
    height: Math.max(0.25, _normSize.y),
    spanXZ: Math.max(0.45, Math.max(_normSize.x, _normSize.z)),
  };
}

function normalizeShadowModelScale(
  modelRoot: THREE.Object3D,
  targetHeight: number,
  groundBiasY = 0.015,
): { height: number; radius: number } {
  const bounds = measureObjectStandingBounds(modelRoot);
  const ratio = targetHeight / bounds.height;
  modelRoot.scale.multiplyScalar(ratio);
  const baseOffset = THREE.MathUtils.clamp(-bounds.minY * ratio + groundBiasY, 0.005, 0.24);
  modelRoot.position.y += baseOffset;
  return {
    height: targetHeight,
    radius: THREE.MathUtils.clamp(bounds.spanXZ * ratio * 0.5, 0.56, 1.32),
  };
}

function createShadowPoolCanvasTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(6, 5, 12, 0.78)');
    g.addColorStop(0.46, 'rgba(12, 9, 22, 0.52)');
    g.addColorStop(0.76, 'rgba(20, 14, 38, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShadowWispCanvasTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 54, 4, 32, 48, 34);
    g.addColorStop(0, 'rgba(10, 8, 18, 0.75)');
    g.addColorStop(0.55, 'rgba(16, 12, 30, 0.34)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 96);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes a clean non-overlapping rear/side formation offset behind the player
 * so player-owned shadows stay visible beside/behind without obstructing the front view.
 */
export function computeShadowFormationOffset(
  index: number,
  total: number,
  playerRotY: number,
): { x: number; z: number } {
  const safeTotal = Math.max(1, total);
  const rearBase = playerRotY + Math.PI;

  if (safeTotal === 1) {
    // Slightly offset behind-right so a single companion never sits directly on the camera ray
    const ang = rearBase + 0.62;
    return { x: Math.sin(ang) * 2.45, z: Math.cos(ang) * 2.45 };
  }
  if (safeTotal === 2) {
    const ang = rearBase + (index === 0 ? -0.72 : 0.72);
    return { x: Math.sin(ang) * 2.45, z: Math.cos(ang) * 2.45 };
  }

  // Multi-row rear hemisphere fan: row capacities [5, 6, 5, 7, ...]
  const baseCaps = [5, 6, 5];
  let rem = index;
  let row = 0;
  let rowCap = baseCaps[0];
  while (rem >= rowCap) {
    rem -= rowCap;
    row += 1;
    rowCap = row < baseCaps.length ? baseCaps[row] : 7;
  }

  let beforeRow = 0;
  for (let r = 0; r < row; r++) {
    beforeRow += r < baseCaps.length ? baseCaps[r] : 7;
  }
  const slotsInRow = Math.min(rowCap, Math.max(1, safeTotal - beforeRow));
  const radius = 2.55 + row * 1.48;
  const maxHalfSpan = row === 0 ? 1.52 : row === 1 ? 1.62 : 1.56;
  const minStep = 1.48 / radius;
  const halfSpan =
    slotsInRow <= 1
      ? 0
      : Math.min(maxHalfSpan, Math.max(0.65, ((slotsInRow - 1) * minStep) * 0.62));

  // Offset odd single-slot rows slightly to the side so the player's rear camera line stays clean
  const t = slotsInRow <= 1 ? 0.35 : (rem / (slotsInRow - 1)) * 2 - 1;
  const rowJitter = row % 2 === 1 && slotsInRow % 2 === 1 ? 0.14 : 0;
  const ang = rearBase + t * halfSpan + rowJitter;
  return { x: Math.sin(ang) * radius, z: Math.cos(ang) * radius };
}

export const FOUNDING_SUMMON_DURATION = 6.85;
export const FOUNDING_SUMMON_RISE_AT = 3.85;
export const FOUNDING_SUMMON_SCREAM_AT = 4.75;
export const FOUNDING_SUMMON_SETTLE_AT = 6.2;

export const FOUNDING_EXTRACT_DURATION = 6.65;
export const FOUNDING_EXTRACT_VORTEX_AT = 1.25;
export const FOUNDING_EXTRACT_RISE_AT = 3.25;
export const FOUNDING_EXTRACT_SCREAM_AT = 4.05;
export const FOUNDING_EXTRACT_NOTIFY_AT = 4.95;
export const FOUNDING_EXTRACT_SETTLE_AT = 6.05;

const _projTmp = new THREE.Vector3();
const _targetTmp = new THREE.Vector3();
const _spawnCand = new THREE.Vector3();
const _carryTmp = new THREE.Vector3();

/**
 * Manages KIRO SHADOWS:
 * - Post-defeat Dark-Blue & Purple Shadow Remnants (strictly eligible monsters & VARKON)
 * - Shadow Extraction attempts, permanent collection, and duplicate VARKON prevention
 * - 3D Shadow Companion actors with autonomous obstacle-safe follow & combat AI
 */
export class ShadowSystem {
  public readonly root = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly warRigPool = new WarArmyModelPool();
  private readonly textures?: ProceduralTextureSet;
  private readonly shadowPoolTex: THREE.CanvasTexture | null;
  private readonly shadowWispTex: THREE.CanvasTexture | null;
  private readonly shadowPoolGeo: THREE.CircleGeometry;
  private readonly shadowWispGeo: THREE.PlaneGeometry;

  private ownedShadows: ShadowCompanion[] = [];
  private summonedIds: string[] = [];
  private equippedShadowId: string | null = null;
  private retiredStarterIds = new Set<string>();
  private soldShadowIds = new Set<string>();
  private shadowInstanceSeq = 1;
  private currentPlayerLevel = 1;
  private varkonFirstClearAttemptUsed = false;
  private bossExtractionAttempts = new Map<string, number>();
  private globalShadowPowerMultiplier = 1;
  private luckMultiplier = 1;

  public setGlobalShadowPowerMultiplier(mult: number): void {
    this.globalShadowPowerMultiplier =
      typeof mult === 'number' && Number.isFinite(mult) && mult >= 1 ? mult : 1;
  }

  public setLuckMultiplier(mult: number): void {
    this.luckMultiplier =
      typeof mult === 'number' && Number.isFinite(mult) && mult >= 1 ? mult : 1;
  }

  public setPlayerLevel(playerLevel: number): void {
    this.currentPlayerLevel = Math.max(1, Math.floor(playerLevel || 1));
  }

  public getActiveShadowLimit(playerLevel?: number): number {
    const lvl = playerLevel !== undefined ? playerLevel : this.currentPlayerLevel;
    return Math.min(MAX_ACTIVE_SHADOWS, getMaxActiveShadowsForLevel(lvl));
  }

  private remnants: ActiveRemnant[] = [];
  private summonedRigs: SummonedShadowRig[] = [];
  private dismissingRigs: SummonedShadowRig[] = [];
  private readonly desaturatedTexCache = new Map<string, THREE.Texture>();
  private pendingSpawnQueue: Array<{
    shadowId: string;
    index: number;
    total: number;
    inBossArena: boolean;
    playerRotY: number;
  }> = [];
  private registryDirty = false;
  private remnantSeq = 1;
  private feedbackSeq = 1;
  private summonSeq = 1;
  private lastFeedback: ShadowExtractionFeedback | null = null;
  private feedbackTimer = 0;
  private rescueOverride: RescueControlOverride | null = null;
  private onShadowStateMutated?: () => void;

  public consumeRegistryDirty(): boolean {
    if (!this.registryDirty) return false;
    this.registryDirty = false;
    return true;
  }

  public setOnShadowStateMutated(cb: (() => void) | undefined): void {
    this.onShadowStateMutated = cb;
  }

  // Dedicated Founding Titan Summoning Sequence State
  private foundingSummonActive = false;
  private foundingSummonElapsed = 0;
  private foundingSummonSeqId = '';
  private activeFoundingSummonShadowId: string | null = null;
  private readonly foundingSummonPlayerPos = new THREE.Vector3();
  private readonly foundingSummonSpawnPos = new THREE.Vector3();
  private foundingSummonPlayerYaw = 0;
  private foundingSummonFacingYaw = 0;
  private summonFiredCommand = false;
  private summonFiredTendrils = false;
  private summonFiredRingSweep = false;
  private summonFiredVortex = false;
  private summonFiredRise = false;
  private summonFiredScream = false;
  private summonFiredImpact = false;
  private summonVortexPulseTimer = 0;

  // Dedicated Founding Titan / Astral Titan Post-Defeat Shadow Extraction Sequence State
  private foundingExtractionActive = false;
  private foundingExtractionKind: 'varkon' | 'astral-titan' = 'varkon';
  private pendingAstralShadow: ShadowCompanion | null = null;
  private astralExtractPreviewRig: AstralTitanRig | null = null;
  private astralExtractPreviewTextures: THREE.Texture[] = [];
  private foundingExtractionElapsed = 0;
  private foundingExtractionSeqId = '';
  private activeFoundingExtractionShadowId: string | null = null;
  private foundingExtractionIsReplay = false;
  private foundingExtractionLevel = 1;
  private readonly foundingExtractionPlayerPos = new THREE.Vector3();
  private readonly foundingExtractionSpawnPos = new THREE.Vector3();
  private foundingExtractionPlayerYaw = 0;
  private foundingExtractionFacingYaw = 0;
  private extractFiredCommand = false;
  private extractFiredTendrils = false;
  private extractFiredVortex = false;
  private extractFiredRise = false;
  private extractFiredScream = false;
  private extractFiredNotify = false;
  private extractVortexPulseTimer = 0;

  private readonly summonSealGroup: THREE.Group;
  private readonly summonSealOuterRing: THREE.Mesh;
  private readonly summonSealInnerRing: THREE.Mesh;
  private readonly summonSealOuterMat: THREE.MeshBasicMaterial;
  private readonly summonSealInnerMat: THREE.MeshBasicMaterial;
  private readonly summonStageLight: THREE.PointLight;

  // Shared materials & geometries for remnants & shadow rigs
  private readonly obsidianMat: THREE.MeshStandardMaterial;
  private readonly darkArmorMat: THREE.MeshStandardMaterial;
  private readonly blueGlowMat: THREE.MeshStandardMaterial;
  private readonly purpleGlowMat: THREE.MeshStandardMaterial;
  private readonly varkonCoreMat: THREE.MeshStandardMaterial;
  private readonly ringBlueMat: THREE.MeshBasicMaterial;
  private readonly ringPurpleMat: THREE.MeshBasicMaterial;
  private readonly bladeMat: THREE.MeshStandardMaterial;

  private readonly outerRingGeo: THREE.RingGeometry;
  private readonly innerRingGeo: THREE.RingGeometry;
  private readonly coreOrbGeo: THREE.OctahedronGeometry;
  private readonly moteGeo: THREE.OctahedronGeometry;
  private readonly auraDiscGeo: THREE.RingGeometry;

  constructor(textures?: ProceduralTextureSet) {
    this.textures = textures;
    this.shadowPoolTex = createShadowPoolCanvasTexture();
    this.shadowWispTex = createShadowWispCanvasTexture();
    this.shadowPoolGeo = this.regGeo(new THREE.CircleGeometry(1, 28));
    this.shadowPoolGeo.rotateX(-Math.PI / 2);
    this.shadowWispGeo = this.regGeo(new THREE.PlaneGeometry(0.38, 0.62));
    this.obsidianMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x090b12,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        roughness: 0.42,
        metalness: 0.62,
        clearcoat: 0.25,
        clearcoatRoughness: 0.35,
        envMapIntensity: 1.35,
      }),
    );
    this.darkArmorMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x111626,
        emissive: 0x1e3a8a,
        emissiveIntensity: 0.28,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        roughness: 0.36,
        metalness: 0.72,
        clearcoat: 0.28,
        clearcoatRoughness: 0.28,
        envMapIntensity: 1.4,
      }),
    );
    this.blueGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x2563eb,
        emissiveIntensity: 1.95,
        roughness: 0.18,
        toneMapped: false,
      }),
    );
    this.purpleGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x6d28d9,
        emissive: 0x9333ea,
        emissiveIntensity: 2.1,
        roughness: 0.18,
        toneMapped: false,
      }),
    );
    this.varkonCoreMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x581c87,
        emissive: 0xa855f7,
        emissiveIntensity: 2.5,
        roughness: 0.16,
        toneMapped: false,
      }),
    );
    this.bladeMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        emissive: 0x6366f1,
        emissiveIntensity: 1.0,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        metalness: 0.9,
        roughness: 0.18,
        clearcoat: 0.45,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.6,
      }),
    );
    this.ringBlueMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.ringPurpleMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x9333ea,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );

    this.outerRingGeo = this.regGeo(new THREE.RingGeometry(0.68, 0.92, 24));
    this.outerRingGeo.rotateX(-Math.PI / 2);
    this.innerRingGeo = this.regGeo(new THREE.RingGeometry(0.36, 0.52, 20));
    this.innerRingGeo.rotateX(-Math.PI / 2);
    this.coreOrbGeo = this.regGeo(new THREE.OctahedronGeometry(0.22, 0));
    this.moteGeo = this.regGeo(new THREE.OctahedronGeometry(0.075, 0));
    this.auraDiscGeo = this.regGeo(new THREE.RingGeometry(0.42, 0.62, 20));
    this.auraDiscGeo.rotateX(-Math.PI / 2);

    // Magic Summoning Seal & Stage Light (visible only during Founding Titan summon cinematic)
    this.summonSealGroup = new THREE.Group();
    this.summonSealGroup.visible = false;
    const sealOuterGeo = this.regGeo(new THREE.RingGeometry(1.75, 2.15, 36));
    sealOuterGeo.rotateX(-Math.PI / 2);
    const sealInnerGeo = this.regGeo(new THREE.RingGeometry(0.95, 1.28, 28));
    sealInnerGeo.rotateX(-Math.PI / 2);
    this.summonSealOuterMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.summonSealInnerMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x9333ea,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.summonSealOuterRing = new THREE.Mesh(sealOuterGeo, this.summonSealOuterMat);
    this.summonSealInnerRing = new THREE.Mesh(sealInnerGeo, this.summonSealInnerMat);
    this.summonSealInnerRing.position.y = 0.03;
    this.summonSealGroup.add(this.summonSealOuterRing, this.summonSealInnerRing);

    this.summonStageLight = new THREE.PointLight(0x60a5fa, 0, 22, 1.4);
    this.summonStageLight.visible = false;
    this.summonStageLight.position.set(0, 2.2, 0);
    this.summonStageLight.userData.lightPriorityBoost = 50;
    this.summonSealGroup.add(this.summonStageLight);
    this.root.add(this.summonSealGroup);
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private isBossShadowCompanion(shadow: ShadowCompanion): boolean {
    return Boolean(
      shadow.isBossShadow ||
        shadow.id === VARKON_SHADOW_ID ||
        shadow.id.startsWith(`${VARKON_SHADOW_ID}-`) ||
        shadow.id === DARKNESS_KING_SHADOW_ID ||
        shadow.id.startsWith(`${DARKNESS_KING_SHADOW_ID}-`) ||
        shadow.id === ASTRAL_TITAN_SHADOW_ID ||
        shadow.id === RAGNA_SHADOW_ID ||
        shadow.id === TOJI_SHADOW_ID ||
        shadow.id === MUZAN_SHADOW_ID ||
        shadow.id === GOJO_SHADOW_ID ||
        shadow.id === ITACHI_SHADOW_ID ||
        shadow.id.startsWith(`${ITACHI_SHADOW_ID}-`) ||
        shadow.id === SASUKE_SHADOW_ID ||
        shadow.id === K_PLUS_SHADOW_ID ||
        shadow.id === ELEMENTAL_SHADOW_ID ||
        shadow.sourceEnemyId === VARKON_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === DARKNESS_KING_SOURCE_ID ||
        shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID ||
        shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === ITACHI_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId === ELEMENTAL_BOSS_SOURCE_ID ||
        shadow.sourceEnemyId.startsWith('war-boss-'),
    );
  }

  public hasActiveBossCopySummoned(sourceEnemyId: string, excludeShadowId?: string): boolean {
    for (let i = 0; i < this.summonedIds.length; i++) {
      const id = this.summonedIds[i];
      if (excludeShadowId && id === excludeShadowId) continue;
      const owned = this.ownedShadows.find((s) => s.id === id);
      if (owned && this.isBossShadowCompanion(owned) && owned.sourceEnemyId === sourceEnemyId) {
        return true;
      }
    }
    return false;
  }

  public getBossExtractionChancePct(_sourceEnemyId: string): number {
    return 100;
  }

  public loadFromSave(
    shadows: ShadowCompanion[],
    summonedIds: string[],
    equippedShadowId: string | null,
    varkonFirstClearUsed: boolean,
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    retiredStarterIds: string[] = [],
    bossExtractionAttempts?: Record<string, number>,
    playerLevel = 1,
  ): void {
    this.clearAllRemnants();
    this.disposeDismissingRigs();
    this.setPlayerLevel(playerLevel);
    this.retiredStarterIds = new Set(retiredStarterIds);
    this.soldShadowIds.clear();
    this.bossExtractionAttempts.clear();
    if (bossExtractionAttempts) {
      for (const [k, v] of Object.entries(bossExtractionAttempts)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          this.bossExtractionAttempts.set(k, Math.floor(v));
        }
      }
    }
    if (varkonFirstClearUsed && !this.bossExtractionAttempts.has(VARKON_BOSS_SOURCE_ID)) {
      this.bossExtractionAttempts.set(VARKON_BOSS_SOURCE_ID, 1);
    }

    const canonicalStarters = createCanonicalStarterShadows();
    const starterSupport = canonicalStarters.find((st) => st.id === STARTER_SUPPORT_SHADOW_ID);
    const seenIds = new Set<string>();
    const cleanShadows: ShadowCompanion[] = [];

    for (const s of shadows) {
      if (!s || !s.id || seenIds.has(s.id)) continue;
      if (
        s.id === STARTER_S_SHADOW_ID ||
        s.sourceEnemyId === STARTER_S_SHADOW_ID ||
        s.id === 'citadel-eternal-guardian' ||
        s.sourceEnemyId === 'citadel-eternal-guardian' ||
        s.sourceEnemyId === 'citadel-guardian'
      ) {
        continue;
      }
      seenIds.add(s.id);
      const enhanceCount = Math.max(0, Math.min(10, Math.floor(s.citadelEnhanceCount ?? 0)));
      const enhanceAtkMult = Math.pow(1.12, enhanceCount);
      const enhanceHpMult = Math.pow(1.15, enhanceCount);
      const clampedTokenMult =
        typeof s.powerMultiplier === 'number' && s.powerMultiplier > 1
          ? Math.min(MAX_SHADOW_POWER_MULTIPLIER, Math.round(s.powerMultiplier))
          : undefined;
      if (s.id === RAGNA_SHADOW_ID || s.sourceEnemyId === RAGNA_BOSS_SOURCE_ID) {
        const clampedLvl = Math.max(1, Math.min(RAGNA_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)));
        const minRagnaAtk = RAGNA_SHADOW_BASE_ATTACK + (clampedLvl - 1) * RAGNA_SHADOW_LEVEL_ATTACK_BONUS;
        const maxRagnaAtk = Math.round(minRagnaAtk * enhanceAtkMult);
        const ragnaAtk = Math.min(maxRagnaAtk, Math.max(minRagnaAtk, Math.round(s.attackPower || minRagnaAtk)));
        const minRagnaHp = RAGNA_SHADOW_MAX_HP + (clampedLvl - 1) * 35_000;
        const maxRagnaHp = Math.round(minRagnaHp * enhanceHpMult);
        const preservedMaxHp = Math.min(maxRagnaHp, Math.max(minRagnaHp, Math.round(s.maxHp || minRagnaHp)));
        const ragnaRank: ShadowRank =
          getShadowRankIndex(s.rank) > getShadowRankIndex('M+') ? s.rank : 'M+';
        cleanShadows.push({
          ...s,
          id: RAGNA_SHADOW_ID,
          sourceEnemyId: RAGNA_BOSS_SOURCE_ID,
          nameEn: 'RAGNA SHADOW M+',
          nameAr: 'ظل راغنا M+ (RAGNA SHADOW M+)',
          roleAr: 'ظل الزعيم السري راغنا · السيف المتصدع والسلاسل القرمزية',
          rank: ragnaRank,
          rankAr: getRankLabelAr(ragnaRank),
          kind: 'extracted',
          isBossShadow: true,
          level: clampedLvl,
          attackPower: ragnaAtk,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          accentHex: 0xf43f5e,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: [
            `ضربات السيف العملاق المتصدع والسلاسل (${RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
            'قابل للتطوير حتى المستوى +10 (بدون تكلفة دمج أو شراء)',
            'إعصار السلاسل القرمزية كل ثالث ضربة',
          ],
        });
      } else if (s.id === TOJI_SHADOW_ID || s.sourceEnemyId === TOJI_BOSS_SOURCE_ID) {
        const clampedLvl = Math.max(1, Math.min(TOJI_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)));
        const minTojiAtk = TOJI_SHADOW_BASE_ATTACK + (clampedLvl - 1) * TOJI_SHADOW_LEVEL_ATTACK_BONUS;
        const maxTojiAtk = Math.round(minTojiAtk * enhanceAtkMult);
        const tojiAtk = Math.min(maxTojiAtk, Math.max(minTojiAtk, Math.round(s.attackPower || minTojiAtk)));
        const minTojiHp = TOJI_SHADOW_MAX_HP + (clampedLvl - 1) * 25_000;
        const maxTojiHp = Math.round(minTojiHp * enhanceHpMult);
        const preservedMaxHp = Math.min(maxTojiHp, Math.max(minTojiHp, Math.round(s.maxHp || minTojiHp)));
        const tojiRank: ShadowRank =
          getShadowRankIndex(s.rank) > getShadowRankIndex('K') ? s.rank : 'K';
        cleanShadows.push({
          ...s,
          id: TOJI_SHADOW_ID,
          sourceEnemyId: TOJI_BOSS_SOURCE_ID,
          nameEn: 'TOJI SHADOW',
          nameAr: 'ظل توجي (TOJI SHADOW)',
          roleAr: 'صياد اللعنات السريع · الرمح المقلوب والوميض القرمزي (قابل للتطوير)',
          rank: tojiRank,
          rankAr: tojiRank === 'K' ? 'الرتبة K · صياد اللعنات' : getRankLabelAr(tojiRank),
          kind: 'extracted',
          isBossShadow: true,
          level: clampedLvl,
          attackPower: tojiAtk,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          accentHex: 0xe11d48,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: [
            `وميض الرمح المقلوب السريع (${TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
            `قابل للتطوير حتى المستوى +10 (+${TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
            'هجمة الوميض والطلقة القاضية كل ثالث ضربة',
          ],
        });
      } else if (s.id === MUZAN_SHADOW_ID || s.sourceEnemyId === MUZAN_BOSS_SOURCE_ID) {
        const clampedLvl = Math.max(1, Math.min(MUZAN_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)));
        const minMuzanAtk = MUZAN_SHADOW_BASE_ATTACK + (clampedLvl - 1) * MUZAN_SHADOW_LEVEL_ATTACK_BONUS;
        const maxMuzanAtk = Math.round(minMuzanAtk * enhanceAtkMult);
        const muzanAtk = Math.min(maxMuzanAtk, Math.max(minMuzanAtk, Math.round(s.attackPower || minMuzanAtk)));
        const minMuzanHp = MUZAN_SHADOW_MAX_HP + (clampedLvl - 1) * 35_000;
        const maxMuzanHp = Math.round(minMuzanHp * enhanceHpMult);
        const preservedMaxHp = Math.min(maxMuzanHp, Math.max(minMuzanHp, Math.round(s.maxHp || minMuzanHp)));
        const muzanRank: ShadowRank =
          getShadowRankIndex(s.rank) > getShadowRankIndex('K+') ? s.rank : 'K+';
        cleanShadows.push({
          ...s,
          id: MUZAN_SHADOW_ID,
          sourceEnemyId: MUZAN_BOSS_SOURCE_ID,
          nameEn: 'MUZAN SHADOW K+',
          nameAr: 'ظل موزان +K (MUZAN SHADOW K+)',
          roleAr: 'شيطان الدم الأعلى · سياط الجسد والذراعين وقدرة DEMONIC EXPANSION',
          rank: muzanRank,
          rankAr: getRankLabelAr(muzanRank),
          kind: 'extracted',
          isBossShadow: true,
          level: clampedLvl,
          attackPower: muzanAtk,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          accentHex: 0xe11d48,
          specialEntrancePlayed: Boolean(s.specialEntrancePlayed),
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: [
            `مخالب وسياط الجسد والذراعين (${MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
            'DEMONIC EXPANSION · انفجار قرمزي كل ثالث ضربة',
            `قابل للتطوير حتى المستوى +10 (+${MUZAN_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
          ],
        });
      } else if (s.id === GOJO_SHADOW_ID || s.sourceEnemyId === GOJO_BOSS_SOURCE_ID) {
        const clampedLvl = Math.max(1, Math.min(GOJO_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)));
        const minGojoAtk = GOJO_SHADOW_BASE_ATTACK + (clampedLvl - 1) * GOJO_SHADOW_LEVEL_ATTACK_BONUS;
        const maxGojoAtk = Math.round(minGojoAtk * enhanceAtkMult);
        const gojoAtk = Math.min(maxGojoAtk, Math.max(minGojoAtk, Math.round(s.attackPower || minGojoAtk)));
        const minGojoHp = GOJO_SHADOW_MAX_HP + (clampedLvl - 1) * 45_000;
        const maxGojoHp = Math.round(minGojoHp * enhanceHpMult);
        const preservedMaxHp = Math.min(maxGojoHp, Math.max(minGojoHp, Math.round(s.maxHp || minGojoHp)));
        const gojoRank: ShadowRank =
          getShadowRankIndex(s.rank) > getShadowRankIndex('M+') ? s.rank : 'M+';
        cleanShadows.push({
          ...s,
          id: GOJO_SHADOW_ID,
          sourceEnemyId: GOJO_BOSS_SOURCE_ID,
          nameEn: 'GOJO SHADOW M+',
          nameAr: 'ظل غوجو M+ (GOJO SHADOW M+)',
          roleAr: 'الأقوى بلا منازع · تقنيات Blue و Red و Hollow Purple وقدرة INFINITY',
          rank: gojoRank,
          rankAr: getRankLabelAr(gojoRank),
          kind: 'extracted',
          isBossShadow: true,
          level: clampedLvl,
          attackPower: gojoAtk,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          accentHex: 0x38bdf8,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: [
            `تقنيات اللانهاية BLUE و RED (${GOJO_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
            'HOLLOW PURPLE · انفجار فراغي كل ثالث ضربة',
            `قابل للتطوير حتى المستوى +10 (+${GOJO_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
          ],
        });
      } else if (isItachiShadow(s)) {
        const preservedRank: ShadowRank =
          getShadowRankIndex(s.rank) >= getShadowRankIndex('M++') ? s.rank : 'M+';
        const isApex = getShadowRankIndex(preservedRank) >= getShadowRankIndex('M++');
        const clampedLvl = Math.max(1, Math.min(ITACHI_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)));
        const baseForRank = isApex ? ITACHI_SHADOW_M_PLUS_PLUS_DAMAGE : ITACHI_SHADOW_M_PLUS_DAMAGE;
        const minItachiAtk = baseForRank + (clampedLvl - 1) * ITACHI_SHADOW_LEVEL_ATTACK_BONUS;
        const maxItachiAtk = Math.round(minItachiAtk * enhanceAtkMult);
        const itachiAtk = Math.min(maxItachiAtk, Math.max(minItachiAtk, Math.round(s.attackPower || minItachiAtk)));
        const defaultMaxHp = (isApex ? ITACHI_SHADOW_MAX_HP * 2 : ITACHI_SHADOW_MAX_HP) + (clampedLvl - 1) * 75_000;
        const maxItachiHp = Math.min(
          Math.round(MAX_MERGED_SHADOW_HP * enhanceHpMult),
          Math.round(defaultMaxHp * enhanceHpMult),
        );
        const preservedMaxHp = Math.min(maxItachiHp, Math.max(defaultMaxHp, Math.round(s.maxHp || defaultMaxHp)));
        cleanShadows.push({
          ...s,
          id: s.id,
          sourceEnemyId: ITACHI_BOSS_SOURCE_ID,
          nameEn: isApex ? 'ITACHI SUSANOO SHADOW M++' : 'ITACHI SUSANOO SHADOW M+',
          nameAr: isApex
            ? 'ظل إيتاتشي M++ (السوسانو القرمزي الأعلى)'
            : 'ظل إيتاتشي M+ (السوسانو القرمزي)',
          roleAr: 'ظل إيتاتشي أوتشيها · السوسانو القرمزي وسيف توتسوكا والأمانتيراسو',
          rank: preservedRank,
          rankAr: getRankLabelAr(preservedRank),
          kind: 'extracted',
          isBossShadow: true,
          level: clampedLvl,
          attackPower: itachiAtk,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          accentHex: 0xdc2626,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: getItachiShadowAbilities(preservedRank),
        });
      } else if (s.id === SASUKE_SHADOW_ID || s.sourceEnemyId === SASUKE_BOSS_SOURCE_ID) {
        const clampedLvl = Math.max(1, Math.min(10, Math.floor(s.level || 1)));
        const lvlAtkCap = Math.pow(1.16, clampedLvl - 1) * enhanceAtkMult * 1.1;
        const maxSasukeAtk = Math.round(SASUKE_SHADOW_BASE_ATTACK * lvlAtkCap);
        const preservedAttack = Math.min(
          maxSasukeAtk,
          Math.max(SASUKE_SHADOW_BASE_ATTACK, Math.round(s.attackPower || SASUKE_SHADOW_BASE_ATTACK)),
        );
        const lvlHpCap = Math.pow(1.13, clampedLvl - 1) * enhanceHpMult * 1.15;
        const maxSasukeHp = Math.round(SASUKE_SHADOW_MAX_HP * lvlHpCap);
        const preservedMaxHp = Math.min(maxSasukeHp, Math.max(SASUKE_SHADOW_MAX_HP, Math.round(s.maxHp || SASUKE_SHADOW_MAX_HP)));
        const sasukeRank: ShadowRank =
          getShadowRankIndex(s.rank) > getShadowRankIndex('K') ? s.rank : 'K';
        cleanShadows.push({
          ...s,
          id: SASUKE_SHADOW_ID,
          sourceEnemyId: SASUKE_BOSS_SOURCE_ID,
          nameEn: 'Sasuke Shadow K+',
          nameAr: 'ظل ساسكي +K (Sasuke Shadow K+)',
          roleAr: 'مقاتل أوتشيها أسطوري · نصل كوساناغي وتشيدوري',
          rank: sasukeRank,
          rankAr: getRankLabelAr(sasukeRank),
          kind: 'extracted',
          isBossShadow: true,
          attackPower: preservedAttack,
          maxHp: preservedMaxHp,
          hp: Math.min(preservedMaxHp, Math.max(1, s.hp ?? preservedMaxHp)),
          level: clampedLvl,
          accentHex: 0x38bdf8,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          abilities: [
            `سلسلة كوساناغي المدمجة (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
            'اندفاع تشيدوري الكهربائي — كل ضربة ثالثة تطلق برقاً صاعقاً',
            'مناورة نينجا فائقة السرعة واستدعاء/إخفاء فوري',
          ],
        });
      } else if (this.isBossShadowCompanion(s)) {
        const preservedRank = SHADOW_RANK_ORDER.includes(s.rank) ? s.rank : 'S';
        const tpl = SHADOW_TEMPLATES[s.sourceEnemyId];
        const isWarBoss = isWarBossShadowSource(s.sourceEnemyId);
        const clampedLvl = isWarBoss
          ? Math.max(1, Math.min(WAR_BOSS_SHADOW_MAX_LEVEL, Math.floor(s.level || 1)))
          : Math.max(1, Math.min(10, Math.floor(s.level || 1)));
        const isCitadelSasuke30 = s.sourceEnemyId === 'citadel-boss-30';
        const isCitadelFounding40 = s.sourceEnemyId === 'citadel-boss-40';
        const isCitadelNocturne50 =
          s.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID || s.id === NOCTURNE_50_SHADOW_ID;
        const maxGenericAtk = Math.round(MAX_MERGED_SHADOW_POWER * enhanceAtkMult);
        const citadelLvlAtkCap = Math.pow(1.16, clampedLvl - 1) * enhanceAtkMult * 1.1;
        const citadelLvlHpCap = Math.pow(1.13, clampedLvl - 1) * enhanceHpMult * 1.15;
        const baseWarAtk = isWarBoss ? getWarBossShadowComboDamage(clampedLvl) : 0;
        const normalizedAttackPower = isWarBoss
          ? Math.min(Math.round(baseWarAtk * enhanceAtkMult), Math.max(baseWarAtk, Math.round(s.attackPower || baseWarAtk)))
          : isCitadelNocturne50
            ? Math.min(
                Math.round(NOCTURNE_50_SHADOW_BASE_ATTACK * citadelLvlAtkCap),
                Math.max(NOCTURNE_50_SHADOW_BASE_ATTACK, Math.round(s.attackPower || NOCTURNE_50_SHADOW_BASE_ATTACK)),
              )
            : isCitadelFounding40
              ? Math.min(
                  Math.round(FOUNDING_40_SHADOW_BASE_ATTACK * citadelLvlAtkCap),
                  Math.max(FOUNDING_40_SHADOW_BASE_ATTACK, Math.round(s.attackPower || FOUNDING_40_SHADOW_BASE_ATTACK)),
                )
              : isCitadelSasuke30
                ? Math.min(
                    Math.round(SASUKE_SHADOW_BASE_ATTACK * citadelLvlAtkCap),
                    Math.max(SASUKE_SHADOW_BASE_ATTACK, Math.round(s.attackPower || SASUKE_SHADOW_BASE_ATTACK)),
                  )
                : Math.min(maxGenericAtk, Math.max(1, Math.round(s.attackPower || 1)));
        const maxGenericHp = Math.round(MAX_MERGED_SHADOW_HP * enhanceHpMult);
        const normalizedMaxHp =
          isWarBoss && tpl
            ? Math.min(maxGenericHp, Math.max(tpl.maxHp, s.maxHp || tpl.maxHp))
            : isCitadelNocturne50
              ? Math.min(
                  Math.max(maxGenericHp, Math.round(NOCTURNE_50_SHADOW_MAX_HP * citadelLvlHpCap)),
                  Math.max(NOCTURNE_50_SHADOW_MAX_HP, Math.round(s.maxHp || NOCTURNE_50_SHADOW_MAX_HP)),
                )
              : isCitadelFounding40
                ? Math.min(
                    Math.min(maxGenericHp, Math.round(FOUNDING_40_SHADOW_MAX_HP * citadelLvlHpCap)),
                    Math.max(FOUNDING_40_SHADOW_MAX_HP, Math.round(s.maxHp || FOUNDING_40_SHADOW_MAX_HP)),
                  )
                : isCitadelSasuke30
                  ? Math.min(
                      Math.min(maxGenericHp, Math.round(280_000 * citadelLvlHpCap)),
                      Math.max(280_000, Math.round(s.maxHp || 280_000)),
                    )
                  : Math.min(maxGenericHp, Math.max(1, Math.round(s.maxHp || 1)));
        cleanShadows.push({
          ...s,
          sourceEnemyId: s.sourceEnemyId || VARKON_BOSS_SOURCE_ID,
          isBossShadow: true,
          level: clampedLvl,
          attackPower: normalizedAttackPower,
          maxHp: normalizedMaxHp,
          hp: Math.min(normalizedMaxHp, Math.max(s.hp || normalizedMaxHp, 1)),
          rank: preservedRank,
          rankAr: s.rankAr || SHADOW_RANK_LABELS[preservedRank],
          kind: 'extracted',
          nameEn:
            !s.nameEn || s.nameEn === 'VARKON — SHADOW OF RAW'
              ? tpl?.nameEn || 'VARKON — SHADOW OF KIRO'
              : s.nameEn,
          nameAr:
            !s.nameAr || s.nameAr === 'فاركون — ظل راو'
              ? tpl?.nameAr || 'فاركون — ظل كيرو'
              : s.nameAr,
          roleAr: isWarBoss && tpl ? tpl.roleAr : s.roleAr,
          abilities: Array.isArray(s.abilities) ? [...s.abilities] : undefined,
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
          evolvedToKAt:
            typeof s.evolvedToKAt === 'number' && Number.isFinite(s.evolvedToKAt)
              ? s.evolvedToKAt
              : preservedRank === 'K'
                ? s.extractedAt || 1
                : undefined,
        });
      } else if (s.id === STARTER_SUPPORT_SHADOW_ID) {
        const preservedRank = SHADOW_RANK_ORDER.includes(s.rank)
          ? s.rank
          : (starterSupport?.rank ?? 'E');
        const preservedLevel = Math.max(1, Math.min(10, Math.floor(s.level || 1)));
        cleanShadows.push({
          ...(starterSupport ?? {}),
          ...s,
          id: STARTER_SUPPORT_SHADOW_ID,
          sourceEnemyId: STARTER_SUPPORT_SHADOW_ID,
          nameEn: s.nameEn || starterSupport?.nameEn || 'UMBRA WING — SKY SAVIOR',
          nameAr: s.nameAr || starterSupport?.nameAr || 'جناح السديم — ظل الإنقاذ',
          rank: preservedRank,
          rankAr: s.rankAr || getRankLabelAr(preservedRank),
          roleAr: 'ظل دعم وإنقاذ · شفاء مباشر يصل إلى 25% عند رتبة SSS',
          kind: 'rescue-support',
          permanentStarter: true,
          level: preservedLevel,
          abilities: getNebulaWingAbilities(preservedRank, preservedLevel),
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
        });
      } else if (
        s.id === 'citadel-eternal-guardian' ||
        s.sourceEnemyId === 'citadel-eternal-guardian' ||
        s.sourceEnemyId === 'citadel-guardian'
      ) {
        // Citadel Eternal Guardian is completely isolated and can never belong to the player
        continue;
      } else {
        const preservedRank = SHADOW_RANK_ORDER.includes(s.rank) ? s.rank : 'E';
        const maxOtherAtk = Math.round(MAX_MERGED_SHADOW_POWER * enhanceAtkMult);
        const maxOtherHp = Math.round(MAX_MERGED_SHADOW_HP * enhanceHpMult);
        const clampedAtk = Math.min(maxOtherAtk, Math.max(1, Math.round(s.attackPower || 1)));
        const clampedHp = Math.min(maxOtherHp, Math.max(1, Math.round(s.maxHp || 1)));
        cleanShadows.push({
          ...s,
          rank: preservedRank,
          rankAr: s.rankAr || SHADOW_RANK_LABELS[preservedRank],
          attackPower: clampedAtk,
          maxHp: clampedHp,
          hp: Math.min(clampedHp, Math.max(1, s.hp ?? clampedHp)),
          ...(clampedTokenMult ? { powerMultiplier: clampedTokenMult } : {}),
        });
      }
    }

    // Deduplicate by normalized output ID in case a legacy entry remapped to a canonical boss/starter ID
    const dedupedCleanShadows: ShadowCompanion[] = [];
    const normalizedSeenIds = new Set<string>();
    for (const sh of cleanShadows) {
      if (!sh || !sh.id || normalizedSeenIds.has(sh.id)) continue;
      normalizedSeenIds.add(sh.id);
      dedupedCleanShadows.push(sh);
    }
    cleanShadows.length = 0;
    cleanShadows.push(...dedupedCleanShadows);
    seenIds.clear();
    for (const id of normalizedSeenIds) seenIds.add(id);

    // Ensure non-retired canonical starting shadows exist permanently without wiping player data
    const addedStarterIds: string[] = [];
    for (const starter of canonicalStarters) {
      if (!seenIds.has(starter.id) && !this.retiredStarterIds.has(starter.id)) {
        seenIds.add(starter.id);
        cleanShadows.unshift({
          ...starter,
          ...(Array.isArray(starter.abilities) ? { abilities: [...starter.abilities] } : {}),
        });
        addedStarterIds.push(starter.id);
      }
    }

    this.ownedShadows = cleanShadows;
    const seenBossSources = new Set<string>();
    const mergedSummoned: string[] = [];
    for (const id of summonedIds) {
      if (!seenIds.has(id) || mergedSummoned.includes(id)) continue;
      const match = cleanShadows.find((s) => s.id === id);
      if (match && this.isBossShadowCompanion(match)) {
        if (seenBossSources.has(match.sourceEnemyId)) continue;
        seenBossSources.add(match.sourceEnemyId);
      }
      mergedSummoned.push(id);
    }
    const maxActive = this.getActiveShadowLimit();
    for (const addId of addedStarterIds) {
      if (!mergedSummoned.includes(addId) && mergedSummoned.length < maxActive) {
        mergedSummoned.push(addId);
      }
    }
    this.summonedIds = mergedSummoned.slice(0, maxActive);

    if (equippedShadowId && seenIds.has(equippedShadowId)) {
      this.equippedShadowId = equippedShadowId;
    } else if (seenIds.has(STARTER_SUPPORT_SHADOW_ID)) {
      this.equippedShadowId = STARTER_SUPPORT_SHADOW_ID;
    } else {
      const firstBoss = cleanShadows.find((s) => this.isBossShadowCompanion(s));
      this.equippedShadowId = firstBoss?.id ?? cleanShadows[0]?.id ?? null;
    }

    this.extractedCitadelSourceIds.clear();
    this.extractedInstanceKeys.clear();
    for (const s of cleanShadows) {
      if (
        s.sourceEnemyId &&
        s.sourceEnemyId.startsWith('citadel-') &&
        (!isCitadelFloor41To50Source(s.sourceEnemyId) || s.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID)
      ) {
        this.extractedCitadelSourceIds.add(s.sourceEnemyId);
      }
    }

    this.varkonFirstClearAttemptUsed = varkonFirstClearUsed;
    this.lastFeedback = null;
    this.feedbackTimer = 0;
    this.rescueOverride = null;
    this.cancelFoundingSummonCinematic();
    this.rebuildSummonedRigs(playerPos, inBossArena, 0, true);
  }

  public ensureRescueSupportReady(playerPos: THREE.Vector3, inBossArena: boolean): void {
    if (!this.ownedShadows.some((s) => s.id === STARTER_SUPPORT_SHADOW_ID)) return;
    if (!this.summonedIds.includes(STARTER_SUPPORT_SHADOW_ID)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length >= maxActive) {
        const dropIdx = this.summonedIds.findIndex((id) => id !== STARTER_S_SHADOW_ID);
        if (dropIdx !== -1) {
          const [dropped] = this.summonedIds.splice(dropIdx, 1);
          this.queueRigDismissal(dropped);
        } else {
          const dropped = this.summonedIds.shift();
          if (dropped) this.queueRigDismissal(dropped);
        }
      }
      this.summonedIds.push(STARTER_SUPPORT_SHADOW_ID);
      this.rebuildSummonedRigs(playerPos, inBossArena);
    }
  }

  public ensureSRankCombatReady(playerPos: THREE.Vector3, inBossArena: boolean): void {
    if (!this.ownedShadows.some((s) => s.id === STARTER_S_SHADOW_ID)) return;
    if (!this.summonedIds.includes(STARTER_S_SHADOW_ID)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length >= maxActive) {
        const dropIdx = this.summonedIds.findIndex((id) => id !== STARTER_SUPPORT_SHADOW_ID);
        if (dropIdx !== -1) {
          const [dropped] = this.summonedIds.splice(dropIdx, 1);
          this.queueRigDismissal(dropped);
        } else {
          const dropped = this.summonedIds.pop();
          if (dropped) this.queueRigDismissal(dropped);
        }
      }
      this.summonedIds.unshift(STARTER_S_SHADOW_ID);
      this.rebuildSummonedRigs(playerPos, inBossArena);
    }
  }

  private readonly rescueOverrideBuf: RescueControlOverride = {
    active: false,
    phase: 'approaching',
    transformed: false,
    carrying: false,
    wingWorldPos: new THREE.Vector3(),
    wingYaw: 0,
    wingPitch: 0,
    wingBank: 0,
    flapSpeed: 1,
  };

  public setRescueControlOverride(override: RescueControlOverride | null): void {
    if (!override) {
      this.rescueOverride = null;
      return;
    }
    this.rescueOverrideBuf.active = override.active;
    this.rescueOverrideBuf.phase = override.phase;
    this.rescueOverrideBuf.transformed = override.transformed;
    this.rescueOverrideBuf.carrying = override.carrying;
    this.rescueOverrideBuf.wingWorldPos.copy(override.wingWorldPos);
    this.rescueOverrideBuf.wingYaw = override.wingYaw;
    this.rescueOverrideBuf.wingPitch = override.wingPitch;
    this.rescueOverrideBuf.wingBank = override.wingBank;
    this.rescueOverrideBuf.flapSpeed = override.flapSpeed;
    this.rescueOverride = this.rescueOverrideBuf;
  }

  public getSupportShadowWorldPos(out: THREE.Vector3): boolean {
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_SUPPORT_SHADOW_ID);
    if (!rig) return false;
    out.copy(rig.position);
    return true;
  }

  public getCarryPlayerWorldPos(out: THREE.Vector3): boolean {
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_SUPPORT_SHADOW_ID);
    if (!rig?.rescueRig) return false;
    rig.root.updateMatrixWorld(true);
    rig.rescueRig.carryAnchor.getWorldPosition(_carryTmp);
    out.copy(_carryTmp);
    return true;
  }

  public getSRankCombatTarget(): { pos: THREE.Vector3; radius: number } | null {
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_S_SHADOW_ID);
    if (!rig || !rig.sCombatExtra || rig.sCombatExtra.recoverTimer > 0) return null;
    return { pos: rig.position, radius: 0.95 };
  }

  public applyDamageToSRankShadow(
    rawDamage: number,
    combatVfx: CombatVfxSystem,
    onDamaged?: (dmg: number) => void,
  ): number {
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_S_SHADOW_ID);
    if (!rig?.sCombatExtra) return 0;
    const extra = rig.sCombatExtra;
    if (extra.recoverTimer > 0) return 0;

    // Tactical dodge reduces incoming burst damage cleanly
    const dodgeMult = extra.dodgeTimer > 0 ? 0.25 : 1.0;
    const dmg = Math.max(4, Math.round(rawDamage * dodgeMult));
    extra.currentHp = Math.max(0, extra.currentHp - dmg);
    const owned = this.ownedShadows.find((s) => s.id === STARTER_S_SHADOW_ID);
    if (owned) owned.hp = extra.currentHp;

    combatVfx.spawnHitSparks(rig.position, 'combo', extra.dodgeTimer > 0 ? 0x38bdf8 : 0xf43f5e);
    onDamaged?.(dmg);

    if (extra.currentHp <= 0) {
      extra.recoverTimer = 6.5;
      combatVfx.spawnShadowExtractBurst(rig.position, false, false);
    }
    return dmg;
  }

  public applyDamageToActiveShadow(
    shadowId: string,
    rawDamage: number,
    combatVfx: CombatVfxSystem,
  ): number {
    if (shadowId === STARTER_S_SHADOW_ID) {
      return this.applyDamageToSRankShadow(rawDamage, combatVfx);
    }
    const rig = this.summonedRigs.find((r) => r.shadowId === shadowId);
    if (!rig || !rig.root.visible) return 0;
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) return 0;
    const dmg = Math.max(12, Math.round(rawDamage));
    owned.hp = Math.max(1, Math.round((owned.hp || owned.maxHp) - dmg));
    rig.attackCooldown = Math.max(rig.attackCooldown, 0.45);
    combatVfx.spawnHitSparks(rig.position, 'normal', 0xe11d48);
    return dmg;
  }

  public healSRankShadowOutOfBattle(dt: number): void {
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_S_SHADOW_ID);
    if (!rig?.sCombatExtra) return;
    if (rig.sCombatExtra.currentHp < rig.data.maxHp) {
      rig.sCombatExtra.currentHp = Math.min(
        rig.data.maxHp,
        rig.sCombatExtra.currentHp + rig.data.maxHp * 0.08 * dt,
      );
      const owned = this.ownedShadows.find((s) => s.id === STARTER_S_SHADOW_ID);
      if (owned) owned.hp = Math.round(rig.sCombatExtra.currentHp);
    }
  }

  public getSRankCombatShadowHud(
    inBossArena: boolean,
    bossStatus: string | undefined,
    isSecondBoss = false,
  ): ActiveCombatShadowHud | null {
    const owned = this.ownedShadows.find((s) => s.id === STARTER_S_SHADOW_ID);
    if (!owned) return null;
    const rig = this.summonedRigs.find((r) => r.shadowId === STARTER_S_SHADOW_ID);
    const currentHp = Math.round(rig?.sCombatExtra?.currentHp ?? owned.hp ?? owned.maxHp);
    const maxHp = owned.maxHp;
    const recovering = (rig?.sCombatExtra?.recoverTimer ?? 0) > 0;
    const isFightingBoss = inBossArena && bossStatus === 'fighting';
    const statusAr = recovering
      ? 'إعادة تشكيل الظل...'
      : isFightingBoss
        ? isSecondBoss
          ? 'يشتبك مع ملك الظلام'
          : 'يشتبك مع العملاق المؤسس'
        : this.summonedIds.includes(STARTER_S_SHADOW_ID)
          ? 'مستعد للمواجهة'
          : 'في عالم الظلال';

    return {
      id: owned.id,
      nameAr: owned.nameAr,
      nameEn: owned.nameEn,
      rank: owned.rank,
      rankAr: owned.rankAr,
      hp: Math.max(0, Math.min(maxHp, currentHp)),
      maxHp,
      statusAr,
      isFightingBoss,
    };
  }

  public exportState(): {
    shadows: ShadowCompanion[];
    summonedShadowIds: string[];
    equippedShadowId: string | null;
    retiredStarterShadowIds: string[];
    varkonShadowFirstClearAttemptUsed: boolean;
    bossExtractionAttempts: Record<string, number>;
  } {
    // Sync latest S-rank HP before exporting save
    for (const rig of this.summonedRigs) {
      if (rig.shadowId === STARTER_S_SHADOW_ID && rig.sCombatExtra) {
        const owned = this.ownedShadows.find((s) => s.id === STARTER_S_SHADOW_ID);
        if (owned) owned.hp = Math.round(rig.sCombatExtra.currentHp);
      }
    }
    return {
      shadows: this.ownedShadows.map((s) => ({
        ...s,
        ...(Array.isArray(s.abilities) ? { abilities: [...s.abilities] } : {}),
      })),
      summonedShadowIds: [...this.summonedIds],
      equippedShadowId: this.equippedShadowId,
      retiredStarterShadowIds: Array.from(this.retiredStarterIds),
      varkonShadowFirstClearAttemptUsed: this.varkonFirstClearAttemptUsed,
      bossExtractionAttempts: Object.fromEntries(this.bossExtractionAttempts),
    };
  }

  public getOwnedShadows(): ShadowCompanion[] {
    return this.ownedShadows.map((s) => ({ ...s }));
  }

  public getSummonedShadowIds(): string[] {
    return [...this.summonedIds];
  }

  public getEquippedShadowId(): string | null {
    return this.equippedShadowId;
  }

  public equipShadow(shadowId: string): { ok: boolean; messageAr: string } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, messageAr: 'هذا الظل غير مملوك بعد' };
    }
    this.equippedShadowId = shadowId;
    return { ok: true, messageAr: `تم تجهيز ${owned.nameAr} للاستدعاء السريع` };
  }

  public getUpgradeCost(shadow: ShadowCompanion): number {
    return getShadowUpgradeCoinCost(shadow);
  }

  public getActiveShadowTargetPositions(): Array<{ id: string; pos: THREE.Vector3 }> {
    const out: Array<{ id: string; pos: THREE.Vector3 }> = [];
    for (const rig of this.summonedRigs) {
      if (rig.sCombatExtra && rig.sCombatExtra.recoverTimer > 0) continue;
      if (!rig.root.visible) continue;
      out.push({ id: rig.shadowId, pos: rig.position });
    }
    return out;
  }

  public upgradeShadow(
    shadowId: string,
    availableCoins: number,
  ): { ok: boolean; cost: number; messageAr: string } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, cost: 0, messageAr: 'هذا الظل غير مملوك بعد' };
    }
    if (owned.level >= WAR_BOSS_SHADOW_MAX_LEVEL) {
      return { ok: false, cost: 0, messageAr: `${owned.nameAr} وصل إلى الحد الأقصى للترقية` };
    }
    const cost = IS_DEVELOPER_TEST_MODE ? 0 : this.getUpgradeCost(owned);
    if (!IS_DEVELOPER_TEST_MODE && availableCoins < cost) {
      return {
        ok: false,
        cost: 0,
        messageAr: `تحتاج إلى ${cost.toLocaleString('en-US')} د.س لترقية ${owned.nameAr}`,
      };
    }

    const prevLevel = owned.level;
    const enhanceCount = Math.max(0, Math.floor(owned.citadelEnhanceCount ?? 0));
    owned.level += 1;
    if (isItachiShadow(owned)) {
      const baseAtk =
        owned.rank === 'M++' ? ITACHI_SHADOW_M_PLUS_PLUS_DAMAGE : ITACHI_SHADOW_M_PLUS_DAMAGE;
      const prevBaseAtk = baseAtk + (prevLevel - 1) * ITACHI_SHADOW_LEVEL_ATTACK_BONUS;
      const nextBaseAtk = baseAtk + (owned.level - 1) * ITACHI_SHADOW_LEVEL_ATTACK_BONUS;
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(
        owned.attackPower + ITACHI_SHADOW_LEVEL_ATTACK_BONUS,
        Math.round(nextBaseAtk * enhFactor),
      );
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, owned.maxHp + 75_000);
      owned.hp = owned.maxHp;
    } else if (owned.id === GOJO_SHADOW_ID || owned.sourceEnemyId === GOJO_BOSS_SOURCE_ID) {
      const prevBaseAtk = GOJO_SHADOW_BASE_ATTACK + (prevLevel - 1) * GOJO_SHADOW_LEVEL_ATTACK_BONUS;
      const nextBaseAtk = GOJO_SHADOW_BASE_ATTACK + (owned.level - 1) * GOJO_SHADOW_LEVEL_ATTACK_BONUS;
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(nextBaseAtk, Math.round(nextBaseAtk * enhFactor));
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, owned.maxHp + 45_000);
      owned.hp = owned.maxHp;
    } else if (owned.id === RAGNA_SHADOW_ID || owned.sourceEnemyId === RAGNA_BOSS_SOURCE_ID) {
      const prevBaseAtk = RAGNA_SHADOW_BASE_ATTACK + (prevLevel - 1) * RAGNA_SHADOW_LEVEL_ATTACK_BONUS;
      const nextBaseAtk = RAGNA_SHADOW_BASE_ATTACK + (owned.level - 1) * RAGNA_SHADOW_LEVEL_ATTACK_BONUS;
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(
        owned.attackPower + RAGNA_SHADOW_LEVEL_ATTACK_BONUS,
        Math.round(nextBaseAtk * enhFactor),
      );
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, owned.maxHp + 35_000);
      owned.hp = owned.maxHp;
    } else if (owned.id === MUZAN_SHADOW_ID || owned.sourceEnemyId === MUZAN_BOSS_SOURCE_ID) {
      const prevBaseAtk = MUZAN_SHADOW_BASE_ATTACK + (prevLevel - 1) * MUZAN_SHADOW_LEVEL_ATTACK_BONUS;
      const nextBaseAtk = MUZAN_SHADOW_BASE_ATTACK + (owned.level - 1) * MUZAN_SHADOW_LEVEL_ATTACK_BONUS;
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(nextBaseAtk, Math.round(nextBaseAtk * enhFactor));
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, owned.maxHp + 35_000);
      owned.hp = owned.maxHp;
    } else if (owned.id === TOJI_SHADOW_ID || owned.sourceEnemyId === TOJI_BOSS_SOURCE_ID) {
      const prevBaseAtk = TOJI_SHADOW_BASE_ATTACK + (prevLevel - 1) * TOJI_SHADOW_LEVEL_ATTACK_BONUS;
      const nextBaseAtk = TOJI_SHADOW_BASE_ATTACK + (owned.level - 1) * TOJI_SHADOW_LEVEL_ATTACK_BONUS;
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(
        owned.attackPower + TOJI_SHADOW_LEVEL_ATTACK_BONUS,
        Math.round(nextBaseAtk * enhFactor),
      );
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, owned.maxHp + 25_000);
      owned.hp = owned.maxHp;
    } else if (isWarBossShadowSource(owned.sourceEnemyId)) {
      const prevBaseAtk = getWarBossShadowComboDamage(prevLevel);
      const nextBaseAtk = getWarBossShadowComboDamage(owned.level);
      const enhFactor = enhanceCount > 0 ? Math.max(1, owned.attackPower / Math.max(1, prevBaseAtk)) : 1;
      owned.attackPower = Math.max(nextBaseAtk, Math.round(nextBaseAtk * enhFactor));
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, Math.round(owned.maxHp * 1.1) + 120);
      owned.hp = owned.maxHp;
    } else {
      owned.attackPower = Math.min(MAX_MERGED_SHADOW_POWER, Math.round(owned.attackPower * 1.15) + 2);
      owned.maxHp = Math.min(MAX_MERGED_SHADOW_HP, Math.round(owned.maxHp * 1.12) + 15);
      owned.hp = owned.maxHp;
    }

    if (isNebulaWingShadow(owned)) {
      owned.abilities = getNebulaWingAbilities(owned.rank, owned.level);
    }

    for (const rig of this.summonedRigs) {
      if (rig.shadowId === shadowId) {
        rig.data = { ...owned };
      }
    }

    return {
      ok: true,
      cost,
      messageAr: `تمت ترقية ${owned.nameAr} إلى المستوى +${owned.level} (هجوم ${Math.round(owned.attackPower * (owned.powerMultiplier ?? 1)).toLocaleString('en-US')})!`,
    };
  }

  public applyCitadelShadowEnhance(
    targetShadowId: string | null,
    atkBonusPct: number,
    hpBonusPct: number,
    maxCount = 10,
  ): { ok: boolean; shadow?: ShadowCompanion; messageAr: string } {
    if (this.ownedShadows.length === 0) {
      return { ok: false, messageAr: 'لا تمتلك أي ظل لتطويره حالياً!' };
    }
    let target =
      (targetShadowId ? this.ownedShadows.find((s) => s.id === targetShadowId) : undefined) ??
      (this.equippedShadowId
        ? this.ownedShadows.find((s) => s.id === this.equippedShadowId)
        : undefined) ??
      (this.summonedIds.length > 0
        ? this.ownedShadows.find((s) => s.id === this.summonedIds[0])
        : undefined);
    if (!target) {
      target = [...this.ownedShadows].sort((a, b) => b.attackPower - a.attackPower)[0];
    }
    const curCount = Math.max(0, Math.floor(target.citadelEnhanceCount ?? 0));
    if (curCount >= maxCount) {
      return {
        ok: false,
        shadow: { ...target },
        messageAr: `وصل ${target.nameAr} إلى الحد الأقصى لتطوير القلعة (${maxCount}/${maxCount})!`,
      };
    }
    const safeAtkPct = Math.max(1, Math.min(12, atkBonusPct));
    const safeHpPct = Math.max(1, Math.min(15, hpBonusPct));
    target.attackPower = Math.max(
      target.attackPower + 5,
      Math.round(target.attackPower * (1 + safeAtkPct / 100)),
    );
    target.maxHp = Math.max(
      target.maxHp + 20,
      Math.round(target.maxHp * (1 + safeHpPct / 100)),
    );
    target.hp = target.maxHp;
    target.citadelEnhanceCount = curCount + 1;

    for (const rig of this.summonedRigs) {
      if (rig.shadowId === target.id) {
        rig.data = { ...target };
      }
    }

    return {
      ok: true,
      shadow: { ...target },
      messageAr: `تم صقل ${target.nameAr} (+${safeAtkPct}% هجوم، +${safeHpPct}% صحة) · تطوير القلعة ${target.citadelEnhanceCount}/${maxCount}!`,
    };
  }

  public upgradeShadowToS(
    shadowId: string,
    availableShards: number,
  ): {
    ok: boolean;
    shardsSpent: number;
    updated?: ShadowCompanion;
    messageAr: string;
  } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, shardsSpent: 0, messageAr: 'الظل المحدد غير مملوك' };
    }
    if (getShadowRankIndex(owned.rank) >= getShadowRankIndex('S')) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `${owned.nameAr} يحمل بالفعل رتبة S أو أعلى!`,
      };
    }
    if (!IS_DEVELOPER_TEST_MODE && availableShards < UPGRADE_TO_S_SHARD_COST) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `تحتاج إلى ${UPGRADE_TO_S_SHARD_COST} من شظايا الظلال لترقية هذا الظل إلى S`,
      };
    }

    // Preserve shadow's identity, level, abilities, and existing data while elevating rank directly to S
    owned.rank = 'S';
    owned.rankAr = getRankLabelAr('S');
    owned.attackPower = Math.max(54, Math.round(owned.attackPower * 1.9));
    owned.maxHp = Math.max(480, Math.round(owned.maxHp * 1.9));
    owned.hp = owned.maxHp;
    if (isNebulaWingShadow(owned)) {
      owned.abilities = getNebulaWingAbilities(owned.rank, owned.level);
    }

    this.refreshActiveRigForShadow(owned);

    return {
      ok: true,
      shardsSpent: IS_DEVELOPER_TEST_MODE ? 0 : UPGRADE_TO_S_SHARD_COST,
      updated: { ...owned },
      messageAr: `تمت ترقية ${owned.nameAr} مباشرة إلى الرتبة S!`,
    };
  }

  /** Direct shard rank evolution for Nebula Wing (جناح السديم) all the way up to SSS. */
  public upgradeNebulaWingRank(
    shadowId: string,
    availableShards: number,
  ): {
    ok: boolean;
    shardsSpent: number;
    updated?: ShadowCompanion;
    messageAr: string;
  } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned || !isNebulaWingShadow(owned)) {
      return { ok: false, shardsSpent: 0, messageAr: 'ظل جناح السديم غير مملوك حالياً' };
    }
    const plan = getNebulaWingNextRankUpgrade(owned);
    if (!plan.canUpgrade || !plan.nextRank) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: 'وصل ظل جناح السديم بالفعل إلى أقصى رتبة (SSS)!',
      };
    }
    if (!IS_DEVELOPER_TEST_MODE && availableShards < plan.shardCost) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `تحتاج إلى ${plan.shardCost} شظية ظلال لتطوير جناح السديم إلى رتبة ${plan.nextRank}`,
      };
    }

    owned.rank = plan.nextRank;
    owned.rankAr = getRankLabelAr(plan.nextRank);
    owned.attackPower = plan.projectedAttack;
    owned.maxHp = plan.projectedMaxHp;
    owned.hp = plan.projectedMaxHp;
    owned.abilities = getNebulaWingAbilities(owned.rank, owned.level);

    this.refreshActiveRigForShadow(owned);

    return {
      ok: true,
      shardsSpent: IS_DEVELOPER_TEST_MODE ? 0 : plan.shardCost,
      updated: { ...owned },
      messageAr: `ارتقى ${owned.nameAr} إلى ${owned.rankAr}! الشفاء المباشر الآن ${plan.nextPctLabel}`,
    };
  }

  public hasNebulaWingShadow(): boolean {
    return this.ownedShadows.some((s) => isNebulaWingShadow(s));
  }

  /**
   * Returns at most ONE active summoned Nebula Wing shadow (highest rank/level)
   * so continuous healing never duplicates or stacks erroneously.
   */
  public getActiveNebulaWingShadow(): ShadowCompanion | null {
    let best: ShadowCompanion | null = null;
    for (const id of this.summonedIds) {
      const owned = this.ownedShadows.find((s) => s.id === id);
      if (!owned || !isNebulaWingShadow(owned)) continue;
      if (!best) {
        best = owned;
      } else {
        const rd = getShadowRankIndex(owned.rank) - getShadowRankIndex(best.rank);
        if (rd > 0 || (rd === 0 && (owned.level || 1) > (best.level || 1))) {
          best = owned;
        }
      }
    }
    return best;
  }

  public mergeShadows(
    primaryId: string,
    secondaryId: string,
    availableShards: number,
    playerPos: THREE.Vector3,
    inBossArena: boolean,
  ): {
    ok: boolean;
    shardsSpent: number;
    merged?: ShadowCompanion;
    messageAr: string;
  } {
    if (!primaryId || !secondaryId || primaryId === secondaryId) {
      return { ok: false, shardsSpent: 0, messageAr: 'اختر ظلين مختلفين لإتمام الدمج' };
    }
    const primaryIdx = this.ownedShadows.findIndex((s) => s.id === primaryId);
    const secondaryIdx = this.ownedShadows.findIndex((s) => s.id === secondaryId);
    if (primaryIdx === -1 || secondaryIdx === -1) {
      return { ok: false, shardsSpent: 0, messageAr: 'يجب أن تمتلك كلا الظلين قبل الدمج' };
    }

    const primary = this.ownedShadows[primaryIdx];
    const secondary = this.ownedShadows[secondaryIdx];

    const mergePlan = canMergeShadowPair(primary, secondary);
    if (!mergePlan.allowed || !mergePlan.nextRank) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: mergePlan.reasonAr || 'تعذر دمج الظلين المختارين',
      };
    }
    const nextRank = mergePlan.nextRank;
    const isItachiApexMerge = nextRank === 'M++' && isItachiShadow(primary);

    if (!IS_DEVELOPER_TEST_MODE && availableShards < MERGE_SHADOW_SHARD_COST) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `تحتاج إلى ${MERGE_SHADOW_SHARD_COST} من شظايا الظلال لإتمام الدمج`,
      };
    }

    const mergedPower = mergePlan.nextPower;
    const mergedMaxHp = Math.min(
      MAX_MERGED_SHADOW_HP,
      isItachiApexMerge
        ? Math.max(ITACHI_SHADOW_MAX_HP * 2, Math.round(Math.max(primary.maxHp, secondary.maxHp) * 1.55))
        : Math.round(Math.max(primary.maxHp, secondary.maxHp) * 1.35),
    );
    const mergedLevel = Math.max(primary.level, secondary.level);
    const mergedCompanion: ShadowCompanion = {
      ...primary,
      nameEn: isItachiApexMerge ? 'ITACHI SUSANOO SHADOW M++' : primary.nameEn,
      nameAr: isItachiApexMerge ? 'ظل إيتاتشي M++ (السوسانو القرمزي الأعلى)' : primary.nameAr,
      rank: nextRank,
      rankAr: getRankLabelAr(nextRank),
      attackPower: mergedPower,
      maxHp: mergedMaxHp,
      hp: mergedMaxHp,
      level: mergedLevel,
      abilities: isItachiApexMerge
        ? getItachiShadowAbilities('M++')
        : isNebulaWingShadow(primary)
          ? getNebulaWingAbilities(nextRank, mergedLevel)
          : primary.abilities
            ? [...primary.abilities]
            : undefined,
    };

    // Consume secondary shadow and update primary in-place (preserving slot order, never duplicating)
    this.ownedShadows[primaryIdx] = mergedCompanion;
    this.ownedShadows.splice(secondaryIdx, 1);

    if (secondary.id === STARTER_S_SHADOW_ID || secondary.id === STARTER_SUPPORT_SHADOW_ID) {
      this.retiredStarterIds.add(secondary.id);
    }

    this.summonedIds = this.summonedIds.filter((id) => id !== secondary.id);
    if (this.equippedShadowId === secondary.id) {
      this.equippedShadowId = mergedCompanion.id;
    }

    this.queueRigDismissal(secondary.id);
    if (isItachiApexMerge) {
      this.refreshActiveRigForShadow(mergedCompanion);
    }
    this.rebuildSummonedRigs(playerPos, inBossArena);

    return {
      ok: true,
      shardsSpent: IS_DEVELOPER_TEST_MODE ? 0 : MERGE_SHADOW_SHARD_COST,
      merged: { ...mergedCompanion },
      messageAr: isItachiApexMerge
        ? `نجح الدمج الأسطوري! ارتقى ظل إيتاتشي إلى أعلى رتبة ${mergedCompanion.rankAr} بضرر ${mergedCompanion.attackPower.toLocaleString('en-US')}!`
        : `نجح الدمج! تطور ${mergedCompanion.nameAr} إلى ${mergedCompanion.rankAr} بقوة ${mergedCompanion.attackPower.toLocaleString('en-US')}`,
    };
  }

  public evolveDarknessKingToK(
    shadowId: string,
    availableShards: number,
  ): {
    ok: boolean;
    shardsSpent: number;
    evolved?: ShadowCompanion;
    messageAr: string;
  } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, shardsSpent: 0, messageAr: 'الظل المحدد غير مملوك' };
    }
    const check = canEvolveShadowToK(owned);
    if (!check.eligible) {
      return { ok: false, shardsSpent: 0, messageAr: check.reasonAr };
    }
    if (!IS_DEVELOPER_TEST_MODE && availableShards < EVOLVE_TO_K_SHARD_COST) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `تحتاج إلى ${EVOLVE_TO_K_SHARD_COST} شظية ظلال لتطوير ملك الظلام إلى رتبة K`,
      };
    }

    const projected = getProjectedRankKStats(owned);
    owned.rank = 'K';
    owned.rankAr = getRankLabelAr('K');
    owned.roleAr = 'ملك الظلام المطلق · السيادة الكونية (رتبة K)';
    owned.attackPower = projected.attackPower;
    owned.maxHp = projected.maxHp;
    owned.hp = projected.maxHp;
    owned.accentHex = 0xff2a6d;
    owned.evolvedToKAt = Date.now();
    owned.abilities = [
      'زئير العرش المظلم — كل ضربة ثالثة تطلق دمار K (1.65× ضرر)',
      'سلاسل الهاوية القرمزية — مدى قتالي أوسع (+0.85م)',
      'سرعة وهجوم سيادي معزّز (تبريد 0.76ث · حركة 8.6)',
      'هالة التاج الأبدي الذهبية وشظايا الهاوية المدارية',
    ];

    this.refreshActiveRigForShadow(owned);

    return {
      ok: true,
      shardsSpent: IS_DEVELOPER_TEST_MODE ? 0 : EVOLVE_TO_K_SHARD_COST,
      evolved: { ...owned },
      messageAr: `تطور أسطوري! ارتقى ${owned.nameAr} إلى الرتبة السيادية K (هجوم ${owned.attackPower})!`,
    };
  }

  public hasRagnaShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === RAGNA_SHADOW_ID || s.sourceEnemyId === RAGNA_BOSS_SOURCE_ID,
    );
  }

  /**
   * Grants RAGNA SHADOW M+ directly and for free upon defeating RAGNA (never duplicated).
   */
  public grantRagnaShadowFree(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): {
    granted: boolean;
    shadow?: ShadowCompanion;
  } {
    if (this.hasRagnaShadow()) {
      return { granted: false };
    }
    if (!this.hasShadowInventorySpace()) {
      return { granted: false };
    }

    const companion: ShadowCompanion = {
      id: RAGNA_SHADOW_ID,
      sourceEnemyId: RAGNA_BOSS_SOURCE_ID,
      nameEn: 'RAGNA SHADOW M+',
      nameAr: 'ظل راغنا M+ (RAGNA SHADOW M+)',
      roleAr: 'ظل الزعيم السري راغنا · السيف المتصدع والسلاسل القرمزية',
      rank: 'M+',
      rankAr: getRankLabelAr('M+'),
      kind: 'extracted',
      isBossShadow: true,
      attackPower: RAGNA_SHADOW_BASE_ATTACK,
      hp: RAGNA_SHADOW_MAX_HP,
      maxHp: RAGNA_SHADOW_MAX_HP,
      level: 1,
      extractedAt: Date.now(),
      accentHex: 0xf43f5e,
      abilities: [
        `ضربات السيف العملاق المتصدع والسلاسل (${RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
        'قابل للتطوير حتى المستوى +10 (بدون تكلفة دمج أو شراء)',
        'إعصار السلاسل القرمزية كل ثالث ضربة',
      ],
    };

    this.soldShadowIds.delete(RAGNA_SHADOW_ID);
    this.ownedShadows.push(companion);
    this.equippedShadowId = companion.id;
    if (!this.summonedIds.includes(companion.id)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length < maxActive) {
        this.summonedIds.push(companion.id);
      } else {
        const replaced = this.summonedIds.pop();
        if (replaced) this.queueRigDismissal(replaced);
        this.summonedIds.push(companion.id);
      }
    }
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);

    return {
      granted: true,
      shadow: { ...companion },
    };
  }

  public hasTojiShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === TOJI_SHADOW_ID || s.sourceEnemyId === TOJI_BOSS_SOURCE_ID,
    );
  }

  /**
   * Grants TOJI SHADOW directly and for free upon defeating TOJI INVASION (never duplicated).
   */
  public grantTojiShadowFree(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): {
    granted: boolean;
    shadow?: ShadowCompanion;
  } {
    if (this.hasTojiShadow()) {
      return { granted: false };
    }
    if (!this.hasShadowInventorySpace()) {
      return { granted: false };
    }

    const companion: ShadowCompanion = {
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
      extractedAt: Date.now(),
      accentHex: 0xe11d48,
      abilities: [
        `وميض الرمح المقلوب السريع (${TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
        `قابل للتطوير حتى المستوى +10 (+${TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
        'هجمة الوميض والطلقة القاضية كل ثالث ضربة',
      ],
    };

    this.soldShadowIds.delete(TOJI_SHADOW_ID);
    this.ownedShadows.push(companion);
    this.equippedShadowId = companion.id;
    if (!this.summonedIds.includes(companion.id)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length < maxActive) {
        this.summonedIds.push(companion.id);
      } else {
        const replaced = this.summonedIds.pop();
        if (replaced) this.queueRigDismissal(replaced);
        this.summonedIds.push(companion.id);
      }
    }
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);

    return {
      granted: true,
      shadow: { ...companion },
    };
  }

  public hasGojoShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === GOJO_SHADOW_ID || s.sourceEnemyId === GOJO_BOSS_SOURCE_ID,
    );
  }

  public hasOwnedShadowBySource(sourceEnemyId: string): boolean {
    const tpl = SHADOW_TEMPLATES[sourceEnemyId];
    return this.ownedShadows.some(
      (s) => s.sourceEnemyId === sourceEnemyId || (tpl ? s.id === tpl.id : false),
    );
  }

  public getOwnedShadowById(id: string): ShadowCompanion | null {
    const match = this.ownedShadows.find((s) => s.id === id);
    return match ? { ...match } : null;
  }

  public hasMuzanShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === MUZAN_SHADOW_ID || s.sourceEnemyId === MUZAN_BOSS_SOURCE_ID,
    );
  }

  /**
   * Grants MUZAN SHADOW K+ guaranteed (100%) (used only if called directly; boss defeats now require EXTRACT).
   */
  public grantMuzanShadowFree(): {
    granted: boolean;
    shadow?: ShadowCompanion;
  } {
    if (this.hasMuzanShadow()) {
      return { granted: false };
    }
    if (!this.hasShadowInventorySpace()) {
      return { granted: false };
    }

    const companion: ShadowCompanion = {
      id: MUZAN_SHADOW_ID,
      sourceEnemyId: MUZAN_BOSS_SOURCE_ID,
      nameEn: 'MUZAN SHADOW K+',
      nameAr: 'ظل موزان +K (MUZAN SHADOW K+)',
      roleAr: 'شيطان الدم الأعلى · سياط الجسد والذراعين وقدرة DEMONIC EXPANSION',
      rank: 'K+',
      rankAr: getRankLabelAr('K+'),
      kind: 'extracted',
      isBossShadow: true,
      attackPower: MUZAN_SHADOW_BASE_ATTACK,
      hp: MUZAN_SHADOW_MAX_HP,
      maxHp: MUZAN_SHADOW_MAX_HP,
      level: 1,
      extractedAt: Date.now(),
      accentHex: 0xe11d48,
      specialEntrancePlayed: false,
      abilities: [
        `مخالب وسياط الجسد والذراعين (${MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
        'DEMONIC EXPANSION · انفجار قرمزي كل ثالث ضربة',
        `قابل للتطوير حتى المستوى +10 (+${MUZAN_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
      ],
    };

    this.soldShadowIds.delete(MUZAN_SHADOW_ID);
    this.ownedShadows.push(companion);
    this.equippedShadowId = companion.id;

    return {
      granted: true,
      shadow: { ...companion },
    };
  }

  /**
   * Doubles (×2) an owned shadow's combat damage using a RAGNA TOKEN (capped at ×4).
   */
  public applyRagnaTokenToShadow(shadowId: string): {
    ok: boolean;
    updated?: ShadowCompanion;
    messageAr: string;
  } {
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, messageAr: 'الظل المحدد غير مملوك' };
    }
    const prevMult = Math.max(1, owned.powerMultiplier ?? 1);
    if (prevMult >= MAX_SHADOW_POWER_MULTIPLIER) {
      return {
        ok: false,
        updated: { ...owned },
        messageAr: `${owned.nameAr} وصل بالفعل إلى الحد الأقصى لمضاعف راغنا (×${MAX_SHADOW_POWER_MULTIPLIER})!`,
      };
    }
    const nextMult = Math.min(MAX_SHADOW_POWER_MULTIPLIER, prevMult * 2);
    owned.powerMultiplier = nextMult;
    this.refreshActiveRigForShadow(owned);
    const effective = Math.round(owned.attackPower * nextMult).toLocaleString('en-US');
    return {
      ok: true,
      updated: { ...owned },
      messageAr: `تم مضاعفة قوة ${owned.nameAr} إلى ×${nextMult}! القوة الفعالة الآن: ${effective}`,
    };
  }

  public hasSasukeShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === SASUKE_SHADOW_ID || s.sourceEnemyId === SASUKE_BOSS_SOURCE_ID,
    );
  }

  public grantSasukeShadowFromShop(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): {
    ok: boolean;
    shadow?: ShadowCompanion;
    messageAr: string;
  } {
    if (this.hasSasukeShadow()) {
      return {
        ok: false,
        messageAr: 'تمتلك Sasuke Shadow K+ بالفعل ولا يمكن الحصول عليه مجدداً',
      };
    }
    if (!this.hasShadowInventorySpace()) {
      return {
        ok: false,
        messageAr: this.getShadowInventoryFullMessageAr(),
      };
    }

    const companion: ShadowCompanion = {
      id: SASUKE_SHADOW_ID,
      sourceEnemyId: SASUKE_BOSS_SOURCE_ID,
      nameEn: 'Sasuke Shadow K+',
      nameAr: 'ظل ساسكي +K (Sasuke Shadow K+)',
      roleAr: 'مقاتل أوتشيها أسطوري · نصل كوساناغي وتشيدوري',
      rank: 'K',
      rankAr: getRankLabelAr('K'),
      kind: 'extracted',
      isBossShadow: true,
      attackPower: SASUKE_SHADOW_BASE_ATTACK,
      hp: SASUKE_SHADOW_MAX_HP,
      maxHp: SASUKE_SHADOW_MAX_HP,
      level: 1,
      extractedAt: Date.now(),
      accentHex: 0x38bdf8,
      abilities: [
        `سلسلة كوساناغي المدمجة (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
        'اندفاع تشيدوري الكهربائي — كل ضربة ثالثة تطلق برقاً صاعقاً',
        'مناورة نينجا فائقة السرعة واستدعاء/إخفاء فوري',
      ],
    };

    this.soldShadowIds.delete(SASUKE_SHADOW_ID);
    this.ownedShadows.push(companion);
    this.equippedShadowId = companion.id;
    if (!this.summonedIds.includes(companion.id)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length < maxActive) {
        this.summonedIds.push(companion.id);
      } else {
        const replaced = this.summonedIds.pop();
        if (replaced) this.queueRigDismissal(replaced);
        this.summonedIds.push(companion.id);
      }
    }
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);

    return {
      ok: true,
      shadow: { ...companion },
      messageAr: 'تم فتح Sasuke Shadow K+ بنجاح وإضافته إلى ظلالك!',
    };
  }

  public grantRedeemedShadow(
    grant: NonNullable<RedeemRewardPayload['shadowGrant']>,
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): {
    shadow: ShadowCompanion;
    upgradedExisting: boolean;
    summoned: boolean;
  } {
    if (grant.templateKey === 'toji') {
      const existingIdx = this.ownedShadows.findIndex(
        (s) => s.id === TOJI_SHADOW_ID || s.sourceEnemyId === TOJI_BOSS_SOURCE_ID,
      );
      if (existingIdx !== -1) {
        const existing = this.ownedShadows[existingIdx];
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
        this.refreshActiveRigForShadow(existing);
        return {
          shadow: { ...existing },
          upgradedExisting: true,
          summoned: this.summonedIds.includes(existing.id),
        };
      }

      const tojiCompanion: ShadowCompanion = {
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
        extractedAt: Date.now(),
        accentHex: 0xe11d48,
        abilities: [
          `وميض الرمح المقلوب السريع (${TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
          `قابل للتطوير حتى المستوى +10 (+${TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
          'هجمة الوميض والطلقة القاضية كل ثالث ضربة',
        ],
      };
      this.soldShadowIds.delete(TOJI_SHADOW_ID);
      this.ownedShadows.push(tojiCompanion);
      this.equippedShadowId = tojiCompanion.id;
      let summoned = false;
      if (!this.summonedIds.includes(tojiCompanion.id)) {
        const maxActive = this.getActiveShadowLimit();
        if (this.summonedIds.length < maxActive) {
          this.summonedIds.push(tojiCompanion.id);
          summoned = true;
        }
      }
      if (summoned) {
        this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
      }
      return {
        shadow: { ...tojiCompanion },
        upgradedExisting: false,
        summoned,
      };
    }

    const isTitanSss = grant.templateKey === 'attack_titan_sss';
    const sourcePoolByS: readonly string[] = ['enemy-citadel-1', 'enemy-modern-1', 'enemy-hama-1'];
    const sourceEnemyId = isTitanSss
      ? VARKON_BOSS_SOURCE_ID
      : grant.rank === 'SSS'
        ? GIANT_MAIN_SOURCE_ID
        : grant.rank === 'SS'
          ? GIANT_SMALL_SOURCE_ID
          : sourcePoolByS[Math.abs(grant.variantIndex) % sourcePoolByS.length];

    let uniqueId = grant.shadowId || `redeem-${grant.rank.toLowerCase()}-${Date.now().toString(36)}`;
    while (this.ownedShadows.some((s) => s.id === uniqueId)) {
      uniqueId = `${uniqueId}-${Math.floor(Math.random() * 1000)}`;
    }

    const companion: ShadowCompanion = {
      id: uniqueId,
      sourceEnemyId,
      nameEn: grant.nameEn,
      nameAr: grant.nameAr,
      roleAr: isTitanSss
        ? 'العملاق المهاجم المطلق رتبة SSS · ضرر هائل 100,000 للضربة'
        : `ظل مستدعى من رتبة ${grant.rank}`,
      rank: grant.rank,
      rankAr: getRankLabelAr(grant.rank),
      kind: isTitanSss ? 'extracted' : 's-combat',
      isBossShadow: isTitanSss,
      attackPower: Math.max(100, Math.round(grant.attackPower)),
      hp: Math.max(1000, Math.round(grant.hp)),
      maxHp: Math.max(1000, Math.round(grant.hp)),
      level: 1,
      extractedAt: Date.now(),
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

    this.ownedShadows.push(companion);
    if (!this.equippedShadowId) {
      this.equippedShadowId = companion.id;
    }

    let summoned = false;
    const bossConflict = isTitanSss && this.hasActiveBossCopySummoned(VARKON_BOSS_SOURCE_ID);
    const maxActive = this.getActiveShadowLimit();
    if (!bossConflict && this.summonedIds.length < maxActive) {
      this.summonedIds.push(companion.id);
      summoned = true;
      this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    }

    return {
      shadow: { ...companion },
      upgradedExisting: false,
      summoned,
    };
  }

  public grantShadowFromShop(
    sourceEnemyId: string,
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): {
    ok: boolean;
    shadow?: ShadowCompanion;
    buyPrice?: number;
    messageAr: string;
  } {
    const offer = SHADOW_SHOP_CATALOG.find(
      (o) => o.sourceEnemyId === sourceEnemyId || o.id === sourceEnemyId,
    );
    if (!offer) {
      return {
        ok: false,
        messageAr: 'هذا الظل غير متاح في متجر الظلال حالياً.',
      };
    }

    if (
      offer.uniqueOwned &&
      (this.hasOwnedShadowBySource(offer.sourceEnemyId) ||
        this.ownedShadows.some((s) => s.id === offer.id))
    ) {
      return {
        ok: false,
        messageAr: `تمتلك ${offer.nameAr} بالفعل ولا يمكن شراء نسخة أخرى منه.`,
      };
    }

    if (!this.hasShadowInventorySpace()) {
      return {
        ok: false,
        messageAr: this.getShadowInventoryFullMessageAr(),
      };
    }

    const idAlreadyOwned = this.ownedShadows.some((s) => s.id === offer.id);
    const companionId = idAlreadyOwned
      ? `${offer.id}-${Date.now().toString(36)}-${this.shadowInstanceSeq++}`
      : offer.id;

    const companion: ShadowCompanion = {
      id: companionId,
      sourceEnemyId: offer.sourceEnemyId,
      nameEn: offer.nameEn,
      nameAr: offer.nameAr,
      roleAr: offer.roleAr,
      rank: offer.rank,
      rankAr: offer.rankAr,
      kind: offer.isBossShadow ? 'extracted' : undefined,
      isBossShadow: offer.isBossShadow,
      attackPower: offer.attackPower,
      hp: offer.maxHp,
      maxHp: offer.maxHp,
      level: 1,
      extractedAt: Date.now(),
      accentHex: offer.accentHex,
      abilities: [...offer.abilities],
      ...(offer.sourceEnemyId === MUZAN_BOSS_SOURCE_ID ? { specialEntrancePlayed: false } : {}),
    };

    this.soldShadowIds.delete(companion.id);
    this.ownedShadows.push(companion);

    if (!this.equippedShadowId) {
      this.equippedShadowId = companion.id;
    }

    const bossConflict =
      offer.isBossShadow && this.hasActiveBossCopySummoned(offer.sourceEnemyId, companion.id);
    if (!bossConflict && this.summonedIds.length < this.getActiveShadowLimit()) {
      this.summonedIds.push(companion.id);
      this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    }

    return {
      ok: true,
      shadow: { ...companion },
      buyPrice: offer.buyPrice,
      messageAr: `تم شراء ${companion.nameAr} بنجاح وإضافته إلى حقيبتك!`,
    };
  }

  public sellShadow(
    shadowId: string,
    playerPos?: THREE.Vector3,
    inBossArena = false,
  ): {
    ok: boolean;
    coinsEarned: number;
    soldShadow?: ShadowCompanion;
    messageAr: string;
  } {
    const idx = this.ownedShadows.findIndex((s) => s.id === shadowId);
    if (idx === -1) {
      return {
        ok: false,
        coinsEarned: 0,
        messageAr: 'الظل المحدد غير موجود في حقيبة الظلال.',
      };
    }

    const owned = this.ownedShadows[idx];
    const coinsEarned = SHADOW_SELL_VALUES_BY_RANK[owned.rank] ?? 500;
    this.ownedShadows.splice(idx, 1);

    if (owned.id === STARTER_S_SHADOW_ID || owned.id === STARTER_SUPPORT_SHADOW_ID) {
      this.retiredStarterIds.add(owned.id);
    }

    const wasSummoned = this.summonedIds.includes(shadowId);
    if (wasSummoned) {
      this.summonedIds = this.summonedIds.filter((id) => id !== shadowId);
      this.queueRigDismissal(shadowId);
    }

    if (this.equippedShadowId === shadowId) {
      const nextBest = [...this.ownedShadows].sort(
        (a, b) => getShadowEffectivePower(b) - getShadowEffectivePower(a),
      )[0];
      this.equippedShadowId = nextBest?.id ?? null;
    }

    if (wasSummoned && playerPos) {
      this.rebuildSummonedRigs(playerPos, inBossArena);
    }

    return {
      ok: true,
      coinsEarned,
      soldShadow: { ...owned },
      messageAr: `تم بيع ${owned.nameAr} من الحقيبة مقابل ${coinsEarned.toLocaleString('en-US')} د.س`,
    };
  }

  private refreshActiveRigForShadow(shadow: ShadowCompanion): void {
    const rigIdx = this.summonedRigs.findIndex((r) => r.shadowId === shadow.id);
    if (rigIdx === -1) return;
    const oldRig = this.summonedRigs[rigIdx];
    const keepPos = oldRig.position.clone();
    const keepYaw = oldRig.yaw;
    const keepArena = oldRig.inArena;
    this.disposeRigResources(oldRig);
    const rebuilt = this.buildShadowRig(shadow, keepPos, keepArena);
    rebuilt.yaw = keepYaw;
    rebuilt.root.rotation.y = keepYaw;
    this.summonedRigs[rigIdx] = rebuilt;
  }

  public hasVarkonShadow(): boolean {
    return this.ownedShadows.some(
      (s) => this.isBossShadowCompanion(s) && s.sourceEnemyId === VARKON_BOSS_SOURCE_ID,
    );
  }

  public isShadowSummoned(shadowId: string): boolean {
    return this.summonedIds.includes(shadowId);
  }

  public isFoundingSummonCinematicActive(): boolean {
    return this.foundingSummonActive || this.foundingExtractionActive;
  }

  public isFoundingExtractionActive(): boolean {
    return this.foundingExtractionActive;
  }

  public getFoundingExtractionHudSnapshot(): FoundingExtractionSnapshot | null {
    if (!this.foundingExtractionActive) return null;
    const et = this.foundingExtractionElapsed;
    let stage: Exclude<FoundingExtractionStage, 'idle'> = 'command';
    if (et >= FOUNDING_EXTRACT_NOTIFY_AT) {
      stage = 'notification';
    } else if (et >= FOUNDING_EXTRACT_RISE_AT) {
      stage = 'arise';
    } else if (et >= FOUNDING_EXTRACT_VORTEX_AT) {
      stage = 'vortex';
    }
    const isAstral = this.foundingExtractionKind === 'astral-titan';
    const tpl = SHADOW_TEMPLATES[isAstral ? ASTRAL_TITAN_SOURCE_ID : VARKON_BOSS_SOURCE_ID];
    return {
      active: true,
      stage,
      progress: THREE.MathUtils.clamp(et / FOUNDING_EXTRACT_DURATION, 0, 1),
      elapsed: Number(et.toFixed(2)),
      duration: FOUNDING_EXTRACT_DURATION,
      isReplay: this.foundingExtractionIsReplay,
      shadowNameAr: tpl.nameAr,
      shadowNameEn: tpl.nameEn,
      rankAr: tpl.rankAr,
      empoweredLevel: this.foundingExtractionLevel,
      ...(isAstral
        ? {
            theme: 'astral' as const,
            headerTitleAr: 'استخراج ظل العملاق النجمي · مضمون 100%',
            vortexLabelAr: 'سحب جوهر الظل الكوني من العملاق النجمي ASTRAL TITAN...',
            footerNoteAr:
              'تم استخراج ظل العملاق النجمي بنجاح مضمون 100% — سيُضاف الآن إلى مخزون ظلالك ويُحفظ تلقائياً!',
          }
        : {}),
    };
  }

  private getActiveSummonMeta(): BossSummonMeta | undefined {
    const id = this.activeFoundingSummonShadowId;
    if (!id) return undefined;
    const owned = this.ownedShadows.find((s) => s.id === id);
    if (!owned) return undefined;
    return {
      shadowId: owned.id,
      sourceEnemyId: owned.sourceEnemyId,
      shadowNameAr: owned.nameAr,
      shadowNameEn: owned.nameEn,
      isDarknessKing: owned.sourceEnemyId === DARKNESS_KING_SOURCE_ID,
      isAstralTitan: owned.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID,
      isRankK: owned.rank === 'K',
    };
  }

  private setBossRigFade(rig: SummonedShadowRig, alpha: number): void {
    const clamped = THREE.MathUtils.clamp(alpha, 0, 1);
    if (rig.foundingRig) {
      rig.foundingRig.setFade(clamped);
    }
    if (rig.astralRig) {
      rig.astralRig.setFade(clamped);
    }
    if (rig.enemyVisualRig) {
      rig.enemyVisualRig.setFade(clamped);
    }
    if (rig.fadeEntries) {
      this.applyFadeEntries(rig.fadeEntries, clamped);
    }
    if (rig.rankKExtra) {
      for (const m of rig.rankKExtra.fadeMats) {
        (m as THREE.MeshBasicMaterial).opacity = clamped * 0.85;
      }
    }
    if (rig.shadowAura) {
      for (const fm of rig.shadowAura.fadeMats) {
        fm.mat.opacity = clamped * fm.baseOpacity;
      }
    }
  }

  public getFoundingSummonSnapshot(): FoundingSummonSnapshot | null {
    if (this.foundingExtractionActive) {
      const isAstral = this.foundingExtractionKind === 'astral-titan';
      const tpl = SHADOW_TEMPLATES[isAstral ? ASTRAL_TITAN_SOURCE_ID : VARKON_BOSS_SOURCE_ID];
      return {
        mode: 'extract',
        active: true,
        elapsed: this.foundingExtractionElapsed,
        duration: FOUNDING_EXTRACT_DURATION,
        sequenceId: this.foundingExtractionSeqId,
        playerPos: this.foundingExtractionPlayerPos,
        spawnPos: this.foundingExtractionSpawnPos,
        playerAimYaw: this.foundingExtractionPlayerYaw,
        facingYaw: this.foundingExtractionFacingYaw,
        shadowNameAr: tpl?.nameAr ?? (isAstral ? 'العملاق النجمي — ظل الفضاء' : 'فاركون — ظل كيرو'),
        sourceEnemyId: isAstral ? ASTRAL_TITAN_SOURCE_ID : VARKON_BOSS_SOURCE_ID,
        isDarknessKing: false,
        isRankK: isAstral,
      };
    }
    if (!this.foundingSummonActive) return null;
    const meta = this.getActiveSummonMeta();
    return {
      mode: 'summon',
      active: true,
      elapsed: this.foundingSummonElapsed,
      duration: FOUNDING_SUMMON_DURATION,
      sequenceId: this.foundingSummonSeqId,
      playerPos: this.foundingSummonPlayerPos,
      spawnPos: this.foundingSummonSpawnPos,
      playerAimYaw: this.foundingSummonPlayerYaw,
      facingYaw: this.foundingSummonFacingYaw,
      shadowNameAr: meta?.shadowNameAr,
      sourceEnemyId: meta?.sourceEnemyId,
      isDarknessKing: meta?.isDarknessKing ?? false,
      isRankK: meta?.isRankK ?? false,
    };
  }

  public cancelFoundingSummonCinematic(): void {
    this.foundingSummonActive = false;
    this.foundingSummonElapsed = 0;
    this.foundingExtractionActive = false;
    this.foundingExtractionElapsed = 0;
    this.activeFoundingSummonShadowId = null;
    this.activeFoundingExtractionShadowId = null;
    this.summonSealGroup.visible = false;
    this.summonStageLight.intensity = 0;
    this.summonStageLight.visible = false;
    for (const rig of this.summonedRigs) {
      if (
        rig.foundingRig ||
        rig.darknessRig ||
        rig.warBossRig ||
        rig.astralRig ||
        rig.gojoRig ||
        rig.itachiRig ||
        rig.kPlusRig ||
        rig.ragnaRig ||
        rig.tojiRig ||
        rig.muzanRig ||
        rig.sasukeRig ||
        rig.elementalRig
      ) {
        rig.root.visible = true;
        rig.root.scale.setScalar(1);
        this.setBossRigFade(rig, 1);
      }
    }
  }

  public hasVarkonRemnant(): boolean {
    return this.remnants.some((r) => r.template.id === VARKON_SHADOW_ID);
  }

  public hasDarknessKingRemnant(): boolean {
    return this.remnants.some((r) => r.template.sourceEnemyId === DARKNESS_KING_SOURCE_ID);
  }

  public getFeedback(): ShadowExtractionFeedback | null {
    return this.lastFeedback;
  }

  public clearArenaRemnants(): void {
    for (let i = this.remnants.length - 1; i >= 0; i--) {
      if (this.remnants[i].inBossArena) {
        this.root.remove(this.remnants[i].group);
        this.remnants.splice(i, 1);
      }
    }
  }

  public clearAllRemnants(): void {
    for (const r of this.remnants) {
      this.root.remove(r.group);
    }
    this.remnants.length = 0;
  }

  private readonly extractedInstanceKeys = new Set<string>();
  private readonly extractedCitadelSourceIds = new Set<string>();

  public hasShadowInventorySpace(): boolean {
    return this.ownedShadows.length < MAX_SHADOW_INVENTORY;
  }

  public getShadowInventoryFullMessageAr(): string {
    return `حقيبة الظلال ممتلئة (${this.ownedShadows.length}/${MAX_SHADOW_INVENTORY})! قم ببيع بعض الظلال من المتجر لتحرير مساحة.`;
  }

  public syncExtractedCitadelSourceIds(sourceIds: readonly string[]): void {
    for (const id of sourceIds) {
      if (
        typeof id === 'string' &&
        id.startsWith('citadel-') &&
        (!isCitadelFloor41To50Source(id) || id === NOCTURNE_50_BOSS_SOURCE_ID)
      ) {
        this.extractedCitadelSourceIds.add(id);
      }
    }
    for (const s of this.ownedShadows) {
      if (
        s.sourceEnemyId &&
        s.sourceEnemyId.startsWith('citadel-') &&
        (!isCitadelFloor41To50Source(s.sourceEnemyId) || s.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID)
      ) {
        this.extractedCitadelSourceIds.add(s.sourceEnemyId);
      }
    }
  }

  public hasExtractedCitadelSource(sourceEnemyId: string): boolean {
    if (isCitadelFloor41To50Source(sourceEnemyId) && sourceEnemyId !== NOCTURNE_50_BOSS_SOURCE_ID) {
      return false;
    }
    return (
      this.extractedCitadelSourceIds.has(sourceEnemyId) ||
      this.hasOwnedShadowBySource(sourceEnemyId)
    );
  }

  public clearCitadelRemnants(): void {
    for (let i = this.remnants.length - 1; i >= 0; i--) {
      if (this.remnants[i].template.sourceEnemyId.startsWith('citadel-')) {
        this.root.remove(this.remnants[i].group);
        this.remnants.splice(i, 1);
      }
    }
  }

  public spawnMonsterRemnant(
    sourceEnemyId: string,
    pos: THREE.Vector3,
    inBossArena: boolean,
    _isFirstBossClear = false,
    instanceKey?: string,
  ): boolean {
    if (
      sourceEnemyId === 'citadel-eternal-guardian' ||
      sourceEnemyId === 'citadel-guardian'
    ) {
      return false;
    }
    const template = SHADOW_TEMPLATES[sourceEnemyId];
    if (!template) return false;
    if (instanceKey && this.extractedInstanceKeys.has(instanceKey)) {
      return false;
    }

    // Strictly prevent duplicate extraction of Citadel Floors 1-40 monsters and Floor 50 Boss;
    // Citadel Floors 41-49 allow every monster instance to spawn its own manual remnant once.
    if (
      sourceEnemyId.startsWith('citadel-') &&
      (!isCitadelFloor41To50Source(sourceEnemyId) || template.isBossShadow) &&
      this.hasExtractedCitadelSource(sourceEnemyId)
    ) {
      return false;
    }

    // Prevent duplicate remnant or duplicate boss shadow
    if (template.isBossShadow) {
      if (
        this.hasOwnedShadowBySource(sourceEnemyId) ||
        this.remnants.some((r) => r.template.sourceEnemyId === sourceEnemyId)
      ) {
        return false;
      }
    }

    // For non-boss enemies, replace stale remnant for the same enemy instance (or sourceEnemyId if no instanceKey)
    if (!template.isBossShadow) {
      for (let i = this.remnants.length - 1; i >= 0; i--) {
        const existing = this.remnants[i];
        const sameTarget = instanceKey
          ? existing.instanceKey === instanceKey
          : existing.template.sourceEnemyId === sourceEnemyId;
        if (sameTarget) {
          this.root.remove(existing.group);
          this.remnants.splice(i, 1);
        }
      }
    }

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.04, pos.z);
    const scaleMult = template.isBossShadow
      ? 1.75
      : template.giantVariant === 'main'
        ? 1.48
        : template.giantVariant === 'small'
          ? 1.18
          : 1.0;

    const outerRing = new THREE.Mesh(this.outerRingGeo, this.ringBlueMat);
    outerRing.scale.setScalar(scaleMult);
    group.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeo, this.ringPurpleMat);
    innerRing.position.y = 0.02;
    innerRing.scale.setScalar(scaleMult);
    group.add(innerRing);

    const coreMesh = new THREE.Mesh(
      this.coreOrbGeo,
      template.isBossShadow || template.giantVariant === 'main' ? this.varkonCoreMat : this.purpleGlowMat,
    );
    coreMesh.position.y = template.isBossShadow ? 1.25 : template.giantVariant === 'main' ? 1.08 : 0.78;
    coreMesh.scale.setScalar(template.isBossShadow ? 1.45 : template.giantVariant === 'main' ? 1.28 : 1.0);
    group.add(coreMesh);

    const plumes: THREE.Mesh[] = [];
    const moteAngles: number[] = [];
    const plumeCount = template.isBossShadow || template.giantVariant === 'main' ? 8 : 5;
    for (let i = 0; i < plumeCount; i++) {
      const m = new THREE.Mesh(
        this.moteGeo,
        i % 2 === 0 ? this.blueGlowMat : this.purpleGlowMat,
      );
      const ang = (i / plumeCount) * Math.PI * 2;
      moteAngles.push(ang);
      m.position.set(
        Math.cos(ang) * 0.52 * scaleMult,
        0.25 + (i % 3) * 0.25,
        Math.sin(ang) * 0.52 * scaleMult,
      );
      group.add(m);
      plumes.push(m);
    }

    this.root.add(group);

    // Every boss shadow extraction is 100% guaranteed using EXTRACT
    const bossChance = template.isBossShadow ? 100 : template.successChancePct;

    this.remnants.push({
      id: `remnant-${this.remnantSeq++}`,
      instanceKey,
      template,
      position: pos.clone(),
      inBossArena,
      zoneTag: inBossArena ? 'boss_arena' : 'surface',
      attemptsRemaining: template.maxAttempts,
      maxAttempts: template.maxAttempts,
      successChancePct: bossChance,
      lifeRemaining:
        template.isBossShadow || inBossArena
          ? 99999
          : sourceEnemyId.startsWith('citadel-')
            ? 120.0
            : 21.0,
      group,
      outerRing,
      innerRing,
      coreMesh,
      plumes,
      moteAngles,
    });

    return true;
  }

  /**
   * Spawns a 100%-guaranteed extractable remnant for any defeated boss if not already owned.
   */
  public spawnBossRemnant(
    sourceEnemyId: string,
    pos: THREE.Vector3,
    inBossArena: boolean,
  ): boolean {
    const template = SHADOW_TEMPLATES[sourceEnemyId];
    if (!template) return false;
    // Itachi M+ shadows allow collecting multiple copies so players can merge 2 × M+ into M++
    if (sourceEnemyId !== ITACHI_BOSS_SOURCE_ID && this.hasOwnedShadowBySource(sourceEnemyId)) {
      return false;
    }
    if (this.remnants.some((r) => r.template.sourceEnemyId === sourceEnemyId)) return false;

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.05, pos.z);
    const scaleMult = 2.05;

    const isCyanBoss = sourceEnemyId === GOJO_BOSS_SOURCE_ID || sourceEnemyId === SASUKE_BOSS_SOURCE_ID;
    const outerRing = new THREE.Mesh(
      this.outerRingGeo,
      isCyanBoss ? this.ringBlueMat : this.ringPurpleMat,
    );
    outerRing.scale.setScalar(scaleMult);
    group.add(outerRing);

    const innerRing = new THREE.Mesh(
      this.innerRingGeo,
      isCyanBoss ? this.ringPurpleMat : this.ringBlueMat,
    );
    innerRing.position.y = 0.03;
    innerRing.scale.setScalar(scaleMult);
    group.add(innerRing);

    const coreMesh = new THREE.Mesh(
      this.coreOrbGeo,
      isCyanBoss ? this.blueGlowMat : this.purpleGlowMat,
    );
    coreMesh.position.y = 1.45;
    coreMesh.scale.setScalar(1.65);
    group.add(coreMesh);

    const plumes: THREE.Mesh[] = [];
    const moteAngles: number[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        this.moteGeo,
        i % 2 === 0 ? this.blueGlowMat : this.purpleGlowMat,
      );
      const ang = (i / 10) * Math.PI * 2;
      moteAngles.push(ang);
      m.position.set(
        Math.cos(ang) * 0.62 * scaleMult,
        0.28 + (i % 3) * 0.28,
        Math.sin(ang) * 0.62 * scaleMult,
      );
      group.add(m);
      plumes.push(m);
    }

    this.root.add(group);

    this.remnants.push({
      id: `remnant-${this.remnantSeq++}`,
      instanceKey: `${sourceEnemyId}-boss-remnant`,
      template,
      position: pos.clone(),
      inBossArena,
      zoneTag: inBossArena ? 'boss_arena' : 'surface',
      attemptsRemaining: 1,
      maxAttempts: 1,
      successChancePct: 100,
      lifeRemaining: 99999,
      group,
      outerRing,
      innerRing,
      coreMesh,
      plumes,
      moteAngles,
    });

    return true;
  }

  /**
   * Spawns the mandatory Founding Titan Shadow Extraction remnant immediately
   * upon Founding Titan defeat so the player must extract its shadow before
   * the ceiling & wall giants descend. Works with 100% guaranteed success (never duplicated).
   */
  public spawnFoundingBossInvasionRemnant(
    pos: THREE.Vector3,
    _isFirstBossClear: boolean,
  ): boolean {
    if (this.hasOwnedShadowBySource(VARKON_BOSS_SOURCE_ID)) return false;
    const template = SHADOW_TEMPLATES[VARKON_BOSS_SOURCE_ID];
    if (!template) return false;

    for (let i = this.remnants.length - 1; i >= 0; i--) {
      if (this.remnants[i].template.isBossShadow) {
        this.root.remove(this.remnants[i].group);
        this.remnants.splice(i, 1);
      }
    }

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.05, pos.z);
    const scaleMult = 2.05;

    const outerRing = new THREE.Mesh(this.outerRingGeo, this.ringBlueMat);
    outerRing.scale.setScalar(scaleMult);
    group.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeo, this.ringPurpleMat);
    innerRing.position.y = 0.03;
    innerRing.scale.setScalar(scaleMult);
    group.add(innerRing);

    const coreMesh = new THREE.Mesh(this.coreOrbGeo, this.blueGlowMat);
    coreMesh.position.y = 1.45;
    coreMesh.scale.setScalar(1.65);
    group.add(coreMesh);

    const plumes: THREE.Mesh[] = [];
    const moteAngles: number[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        this.moteGeo,
        i % 2 === 0 ? this.blueGlowMat : this.purpleGlowMat,
      );
      const ang = (i / 10) * Math.PI * 2;
      moteAngles.push(ang);
      m.position.set(
        Math.cos(ang) * 0.62 * scaleMult,
        0.28 + (i % 3) * 0.28,
        Math.sin(ang) * 0.62 * scaleMult,
      );
      group.add(m);
      plumes.push(m);
    }

    this.root.add(group);

    this.remnants.push({
      id: `remnant-${this.remnantSeq++}`,
      instanceKey: 'founding-invasion-gate',
      mandatoryInvasionGate: true,
      template,
      position: pos.clone(),
      inBossArena: true,
      zoneTag: 'boss_arena',
      attemptsRemaining: 1,
      maxAttempts: 1,
      successChancePct: 100,
      lifeRemaining: 99999,
      group,
      outerRing,
      innerRing,
      coreMesh,
      plumes,
      moteAngles,
    });

    return true;
  }

  public spawnDarknessBossRemnant(pos: THREE.Vector3): boolean {
    if (this.hasOwnedShadowBySource(DARKNESS_KING_SOURCE_ID)) return false;
    const template = SHADOW_TEMPLATES[DARKNESS_KING_SOURCE_ID];
    if (!template) return false;

    for (let i = this.remnants.length - 1; i >= 0; i--) {
      if (this.remnants[i].template.sourceEnemyId === DARKNESS_KING_SOURCE_ID) {
        this.root.remove(this.remnants[i].group);
        this.remnants.splice(i, 1);
      }
    }

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.05, pos.z);
    const scaleMult = 2.05;

    const outerRing = new THREE.Mesh(this.outerRingGeo, this.ringPurpleMat);
    outerRing.scale.setScalar(scaleMult);
    group.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeo, this.ringBlueMat);
    innerRing.position.y = 0.03;
    innerRing.scale.setScalar(scaleMult);
    group.add(innerRing);

    const coreMesh = new THREE.Mesh(this.coreOrbGeo, this.purpleGlowMat);
    coreMesh.position.y = 1.45;
    coreMesh.scale.setScalar(1.65);
    group.add(coreMesh);

    const plumes: THREE.Mesh[] = [];
    const moteAngles: number[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        this.moteGeo,
        i % 2 === 0 ? this.purpleGlowMat : this.blueGlowMat,
      );
      const ang = (i / 10) * Math.PI * 2;
      moteAngles.push(ang);
      m.position.set(
        Math.cos(ang) * 0.62 * scaleMult,
        0.28 + (i % 3) * 0.28,
        Math.sin(ang) * 0.62 * scaleMult,
      );
      group.add(m);
      plumes.push(m);
    }

    this.root.add(group);

    this.remnants.push({
      id: `remnant-${this.remnantSeq++}`,
      instanceKey: 'darkness-king-boss-remnant',
      template,
      position: pos.clone(),
      inBossArena: true,
      zoneTag: 'boss_arena',
      attemptsRemaining: 1,
      maxAttempts: 1,
      successChancePct: 100,
      lifeRemaining: 99999,
      group,
      outerRing,
      innerRing,
      coreMesh,
      plumes,
      moteAngles,
    });

    return true;
  }

  public hasAstralTitanShadow(): boolean {
    return this.ownedShadows.some(
      (s) => s.id === ASTRAL_TITAN_SHADOW_ID || s.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID,
    );
  }

  public hasAstralTitanRemnant(): boolean {
    return this.remnants.some((r) => r.template.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID);
  }

  public isAstralExtractionActive(): boolean {
    return this.foundingExtractionActive && this.foundingExtractionKind === 'astral-titan';
  }

  public spawnAstralTitanRemnant(pos: THREE.Vector3, inDimension: boolean): boolean {
    // Prevent duplicate shadow extraction if already owned or extraction is in progress
    if (this.hasAstralTitanShadow() || this.pendingAstralShadow) return false;
    const template = SHADOW_TEMPLATES[ASTRAL_TITAN_SOURCE_ID];
    if (!template) return false;

    for (let i = this.remnants.length - 1; i >= 0; i--) {
      if (this.remnants[i].template.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID) {
        this.root.remove(this.remnants[i].group);
        this.remnants.splice(i, 1);
      }
    }

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.08, pos.z);
    const scaleMult = 2.35;

    const outerRing = new THREE.Mesh(this.outerRingGeo, this.ringPurpleMat);
    outerRing.scale.setScalar(scaleMult);
    group.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeo, this.ringBlueMat);
    innerRing.position.y = 0.04;
    innerRing.scale.setScalar(scaleMult);
    group.add(innerRing);

    const coreMesh = new THREE.Mesh(this.coreOrbGeo, this.purpleGlowMat);
    coreMesh.position.y = 1.65;
    coreMesh.scale.setScalar(1.85);
    group.add(coreMesh);

    const plumes: THREE.Mesh[] = [];
    const moteAngles: number[] = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(
        this.moteGeo,
        i % 2 === 0 ? this.purpleGlowMat : this.blueGlowMat,
      );
      const ang = (i / 12) * Math.PI * 2;
      moteAngles.push(ang);
      m.position.set(
        Math.cos(ang) * 0.65 * scaleMult,
        0.3 + (i % 3) * 0.32,
        Math.sin(ang) * 0.65 * scaleMult,
      );
      group.add(m);
      plumes.push(m);
    }

    this.root.add(group);

    this.remnants.push({
      id: `remnant-${this.remnantSeq++}`,
      instanceKey: 'astral-titan-boss-remnant',
      template,
      position: pos.clone(),
      inBossArena: inDimension,
      zoneTag: inDimension ? 'boss_arena' : 'surface',
      attemptsRemaining: 1,
      maxAttempts: 1,
      successChancePct: 100,
      lifeRemaining: 999999,
      group,
      outerRing,
      innerRing,
      coreMesh,
      plumes,
      moteAngles,
    });

    return true;
  }

  /** Pulls every currently summoned shadow cleanly into a new zone (e.g., Astral Portal pull). */
  public teleportSummonedShadowsTo(
    centerPos: THREE.Vector3,
    facingYaw: number,
    inArena: boolean,
  ): void {
    const count = this.summonedRigs.length;
    for (let i = 0; i < count; i++) {
      const rig = this.summonedRigs[i];
      const formOff = computeShadowFormationOffset(i, count, facingYaw);
      const tx = centerPos.x + formOff.x;
      const tz = centerPos.z + formOff.z;
      const ty = centerPos.y;
      rig.position.set(tx, ty, tz);
      rig.yaw = facingYaw;
      rig.inArena = inArena;
      rig.root.position.set(tx, ty, tz);
      rig.root.rotation.y = facingYaw;
      rig.root.visible = true;
    }
  }

  private disposeAstralExtractPreview(): void {
    if (this.astralExtractPreviewRig) {
      this.root.remove(this.astralExtractPreviewRig.root);
      this.astralExtractPreviewRig.dispose();
      this.astralExtractPreviewRig = null;
    }
    for (const tex of this.astralExtractPreviewTextures) {
      tex.dispose();
    }
    this.astralExtractPreviewTextures.length = 0;
  }

  public getNearestRemnant(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
  ): ActiveRemnant | null {
    let best: ActiveRemnant | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.remnants.length; i++) {
      const r = this.remnants[i];
      if (r.inBossArena !== inBossArena) continue;
      if (Math.abs(r.position.y - playerPos.y) > 4.2) continue;
      const d = Math.hypot(r.position.x - playerPos.x, r.position.z - playerPos.z);
      const reach =
        r.mandatoryInvasionGate || r.template.isBossShadow
          ? 5.8
          : r.template.giantVariant === 'main'
            ? 4.8
            : r.template.giantVariant === 'small'
              ? 4.1
              : 3.7;
      if (d <= reach && d < bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  }

  private beginFoundingExtractionCinematic(
    corpsePos: THREE.Vector3,
    playerPos: THREE.Vector3,
    playerRotY: number,
    isReplay: boolean,
    empoweredLevel: number,
    targetShadowId: string,
    kind: 'varkon' | 'astral-titan' = 'varkon',
  ): string {
    const dx = playerPos.x - corpsePos.x;
    const dz = playerPos.z - corpsePos.z;
    const dist = Math.hypot(dx, dz);
    const spawnPos = corpsePos.clone();
    spawnPos.y = playerPos.y;
    const facingYaw = dist > 0.05 ? Math.atan2(dx, dz) : playerRotY + Math.PI;
    const playerAimYaw = dist > 0.05 ? Math.atan2(-dx, -dz) : playerRotY;

    this.foundingSummonActive = false;
    this.foundingExtractionActive = true;
    this.foundingExtractionKind = kind;
    this.foundingExtractionElapsed = 0;
    this.foundingExtractionSeqId = `${kind}-extract-${this.summonSeq++}`;
    this.activeFoundingExtractionShadowId = targetShadowId;
    this.foundingExtractionIsReplay = isReplay;
    this.foundingExtractionLevel = empoweredLevel;
    this.foundingExtractionPlayerPos.copy(playerPos);
    this.foundingExtractionSpawnPos.copy(spawnPos);
    this.foundingExtractionPlayerYaw = playerAimYaw;
    this.foundingExtractionFacingYaw = facingYaw;
    this.extractFiredCommand = false;
    this.extractFiredTendrils = false;
    this.extractFiredVortex = false;
    this.extractFiredRise = false;
    this.extractFiredScream = false;
    this.extractFiredNotify = false;
    this.extractVortexPulseTimer = 0;

    this.summonSealGroup.position.set(spawnPos.x, spawnPos.y + 0.05, spawnPos.z);
    this.summonSealGroup.scale.setScalar(0.55);
    this.summonSealOuterMat.opacity = 0;
    this.summonSealInnerMat.opacity = 0;
    this.summonStageLight.intensity = 0;
    this.summonStageLight.visible = false;
    this.summonSealGroup.visible = true;

    const rig = this.summonedRigs.find((r) => r.shadowId === targetShadowId);
    if (rig) {
      rig.position.copy(spawnPos);
      rig.yaw = facingYaw;
      rig.emergeTimer = 0;
      rig.swingTimer = 0;
      rig.attackCooldown = 1.4;
      rig.inArena = true;
      rig.root.position.copy(spawnPos);
      rig.root.rotation.y = facingYaw;
      rig.root.scale.setScalar(1);
      rig.root.visible = false;
      if (rig.foundingRig) {
        rig.foundingRig.setFade(0);
      }
    }

    return this.foundingExtractionSeqId;
  }

  public attemptExtractNearest(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    combatVfx: CombatVfxSystem,
    playerRotY = 0,
  ): ShadowExtractOutcome {
    const remnant = this.getNearestRemnant(playerPos, inBossArena);
    if (!remnant) {
      return { attempted: false, success: false, feedback: null };
    }

    const tpl = remnant.template;

    if (
      tpl.sourceEnemyId === 'citadel-eternal-guardian' ||
      tpl.sourceEnemyId === 'citadel-guardian'
    ) {
      this.removeRemnant(remnant.id);
      return { attempted: false, success: false, feedback: null };
    }

    if (
      tpl.sourceEnemyId.startsWith('citadel-') &&
      (!isCitadelFloor41To50Source(tpl.sourceEnemyId) || tpl.isBossShadow) &&
      this.hasExtractedCitadelSource(tpl.sourceEnemyId)
    ) {
      this.removeRemnant(remnant.id);
      return { attempted: false, success: false, feedback: null };
    }

    // ASTRAL TITAN Guaranteed 100% Shadow Extraction — uses exact Founding Titan animation,
    // and commits the shadow to the player's inventory ONLY AFTER the extraction animation completes!
    if (tpl.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID) {
      if (this.hasAstralTitanShadow() || this.pendingAstralShadow) {
        this.removeRemnant(remnant.id);
        return { attempted: false, success: false, feedback: null };
      }

      const remnantPos = remnant.position.clone();
      this.removeRemnant(remnant.id);

      // Hold companion in pendingAstralShadow until FOUNDING_EXTRACT_DURATION completes
      const pendingCompanion: ShadowCompanion = {
        id: ASTRAL_TITAN_SHADOW_ID,
        sourceEnemyId: ASTRAL_TITAN_SOURCE_ID,
        nameEn: tpl.nameEn,
        nameAr: tpl.nameAr,
        roleAr: tpl.roleAr,
        rank: tpl.rank,
        rankAr: tpl.rankAr,
        kind: 'extracted',
        isBossShadow: true,
        attackPower: tpl.attackPower,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        level: 1,
        extractedAt: Date.now(),
        evolvedToKAt: Date.now(),
        accentHex: tpl.accentHex,
        abilities: ['سيف الطاقة الكوني', 'العين البُعدية ASTRAL EYE'],
      };
      this.pendingAstralShadow = pendingCompanion;

      // Spawn temporary rising 3D Astral Titan shadow silhouette matching normalized companion height (~2.36m)
      this.disposeAstralExtractPreview();
      const preview = buildAstralTitanRig({ variant: 'shadow', withLight: false });
      const previewStyle = this.applySoloLevelingShadowPalette(preview.root);
      this.astralExtractPreviewTextures.push(...previewStyle.extraTextures);
      this.lockAstralShadowPhaseVisuals(preview);
      preview.root.scale.setScalar(ASTRAL_SHADOW_RIG_SCALE);
      preview.root.position.set(remnantPos.x, playerPos.y - 2.2, remnantPos.z);
      const dx = playerPos.x - remnantPos.x;
      const dz = playerPos.z - remnantPos.z;
      preview.root.rotation.y = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : playerRotY + Math.PI;
      preview.setFade(0);
      preview.root.visible = false;
      this.root.add(preview.root);
      this.astralExtractPreviewRig = preview;

      combatVfx.spawnFoundingExtractionTendrils(remnantPos, 2.6, 1.25);
      const seqId = this.beginFoundingExtractionCinematic(
        remnantPos,
        playerPos,
        playerRotY,
        false,
        1,
        ASTRAL_TITAN_SHADOW_ID,
        'astral-titan',
      );

      return {
        attempted: true,
        success: true,
        startedFoundingExtraction: true,
        foundingSequenceId: seqId,
        feedback: null,
      };
    }

    // Mandatory Founding Titan Boss Shadow Extraction Gate (triggers Solo Leveling cinematic -> Wall Giants!)
    if (remnant.mandatoryInvasionGate && tpl.isBossShadow) {
      const remnantPos = remnant.position.clone();
      this.removeRemnant(remnant.id);
      this.varkonFirstClearAttemptUsed = true;

      const prevAttempts = this.bossExtractionAttempts.get(tpl.sourceEnemyId) ?? 0;
      const nextAttempts = prevAttempts + 1;
      this.bossExtractionAttempts.set(tpl.sourceEnemyId, nextAttempts);

      const effectiveChancePct = Math.min(100, remnant.successChancePct * this.luckMultiplier);
      const chancePct = prevAttempts < 2 ? 100 : effectiveChancePct;
      const succeeded = chancePct >= 100 || Math.random() * 100 <= chancePct;

      if (!succeeded) {
        combatVfx.spawnShadowExtractBurst(remnantPos, false, true);
        const feedback: ShadowExtractionFeedback = {
          key: this.feedbackSeq++,
          success: false,
          nameAr: tpl.nameAr,
          nameEn: tpl.nameEn,
          rank: tpl.rank,
          rankAr: tpl.rankAr,
          isBossShadow: true,
          messageAr: `فشل استخراج نسخة إضافية من ${tpl.nameAr} (${Math.round(chancePct)}%) — يمكنك تحدي الزعيم مجدداً!`,
        };
        this.lastFeedback = feedback;
        this.feedbackTimer = 4.5;
        return {
          attempted: true,
          success: false,
          failedFoundingGateExtraction: true,
          feedback,
        };
      }

      const existingCopies = this.ownedShadows.filter(
        (s) => s.sourceEnemyId === tpl.sourceEnemyId || s.id === tpl.id,
      );
      const isDuplicateCopy = existingCopies.length > 0;
      const companion: ShadowCompanion = isDuplicateCopy
        ? existingCopies[0]
        : {
            id: tpl.id,
            sourceEnemyId: tpl.sourceEnemyId,
            nameEn: tpl.nameEn,
            nameAr: tpl.nameAr,
            roleAr: tpl.roleAr,
            rank: tpl.rank,
            rankAr: tpl.rankAr,
            kind: 'extracted',
            isBossShadow: true,
            attackPower: tpl.attackPower,
            hp: tpl.maxHp,
            maxHp: tpl.maxHp,
            level: 1,
            extractedAt: Date.now(),
            accentHex: tpl.accentHex,
          };
      if (!isDuplicateCopy) {
        this.soldShadowIds.delete(companion.id);
        this.ownedShadows.push(companion);
      }

      // Enforce max 1 active summoned copy per boss sourceEnemyId
      const alreadyHasActiveCopy = this.hasActiveBossCopySummoned(
        companion.sourceEnemyId,
        companion.id,
      );
      if (!alreadyHasActiveCopy) {
        this.equippedShadowId = companion.id;
        if (!this.summonedIds.includes(companion.id)) {
          const maxActive = this.getActiveShadowLimit();
          if (this.summonedIds.length < maxActive) {
            this.summonedIds.push(companion.id);
          } else {
            const dropIdx = this.summonedIds.findIndex((id) => {
              const s = this.ownedShadows.find((x) => x.id === id);
              return !s || !this.isBossShadowCompanion(s);
            });
            if (dropIdx !== -1) {
              const [dropped] = this.summonedIds.splice(dropIdx, 1);
              this.queueRigDismissal(dropped);
            } else {
              const dropped = this.summonedIds.shift();
              if (dropped) this.queueRigDismissal(dropped);
            }
            this.summonedIds.push(companion.id);
          }
        }
      }

      this.rebuildSummonedRigs(playerPos, inBossArena);

      // Anchor the extraction rise cinematic on the newly summoned copy (or existing active copy if capped to 1)
      const cinematicTargetId =
        this.summonedIds.find((id) => {
          const s = this.ownedShadows.find((x) => x.id === id);
          return s && this.isBossShadowCompanion(s) && s.sourceEnemyId === companion.sourceEnemyId;
        }) ?? companion.id;

      combatVfx.spawnFoundingExtractionTendrils(remnantPos, 2.3, 1.1);
      const seqId = this.beginFoundingExtractionCinematic(
        remnantPos,
        playerPos,
        playerRotY,
        isDuplicateCopy,
        1,
        cinematicTargetId,
      );

      const feedback: ShadowExtractionFeedback = {
        key: this.feedbackSeq++,
        success: true,
        nameAr: companion.nameAr,
        nameEn: companion.nameEn,
        rank: companion.rank,
        rankAr: companion.rankAr,
        isBossShadow: true,
        messageAr: `أَنهَض! انضم ${companion.nameAr} (${companion.nameEn}) إلى الحقيبة وقائمة الظلال!`,
      };
      this.lastFeedback = feedback;
      this.feedbackTimer = 6.8;

      return {
        attempted: true,
        success: true,
        startedFoundingExtraction: true,
        foundingSequenceId: seqId,
        extractedShadow: { ...companion },
        feedback,
      };
    }

    const preExistingMatch = this.ownedShadows.find(
      (s) => s.id === tpl.id || s.sourceEnemyId === tpl.sourceEnemyId,
    );
    const isUniqueCitadel =
      tpl.sourceEnemyId.startsWith('citadel-') &&
      (!isCitadelFloor41To50Source(tpl.sourceEnemyId) || tpl.isBossShadow);
    const willReuseExisting =
      (tpl.isBossShadow || isUniqueCitadel) &&
      Boolean(preExistingMatch) &&
      tpl.sourceEnemyId !== ITACHI_BOSS_SOURCE_ID;
    if (!willReuseExisting && !this.hasShadowInventorySpace()) {
      const fullMsg = this.getShadowInventoryFullMessageAr();
      const feedback: ShadowExtractionFeedback = {
        key: this.feedbackSeq++,
        success: false,
        nameAr: tpl.nameAr,
        nameEn: tpl.nameEn,
        rank: tpl.rank,
        rankAr: tpl.rankAr,
        isBossShadow: tpl.isBossShadow,
        messageAr: fullMsg,
      };
      this.lastFeedback = feedback;
      this.feedbackTimer = 4.2;
      return { attempted: true, success: false, feedback };
    }

    if (tpl.isBossShadow) {
      this.varkonFirstClearAttemptUsed = true;
      const prevAttempts = this.bossExtractionAttempts.get(tpl.sourceEnemyId) ?? 0;
      this.bossExtractionAttempts.set(tpl.sourceEnemyId, prevAttempts + 1);
    }

    remnant.attemptsRemaining = Math.max(0, remnant.attemptsRemaining - 1);
    const effectiveChancePct = Math.min(100, remnant.successChancePct * this.luckMultiplier);
    const roll = Math.random() * 100;
    const succeeded = tpl.isBossShadow || effectiveChancePct >= 100 || roll <= effectiveChancePct;

    if (succeeded) {
      combatVfx.spawnShadowExtractBurst(remnant.position, true, tpl.isBossShadow);

      const existingMatch = preExistingMatch;
      const existingSameId = Boolean(existingMatch);

      let companion: ShadowCompanion;
      if (
        (tpl.isBossShadow || isUniqueCitadel) &&
        existingMatch &&
        tpl.sourceEnemyId !== ITACHI_BOSS_SOURCE_ID
      ) {
        companion = existingMatch;
      } else {
        const newId = existingSameId
          ? `${tpl.id}-${Date.now().toString(36)}-${this.shadowInstanceSeq++}`
          : tpl.id;
        const bossAbilities: string[] | undefined =
          tpl.sourceEnemyId === ITACHI_BOSS_SOURCE_ID
            ? getItachiShadowAbilities('M+')
            : tpl.sourceEnemyId === GOJO_BOSS_SOURCE_ID
            ? [
                `تقنيات اللانهاية BLUE و RED (${GOJO_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
                'HOLLOW PURPLE · انفجار فراغي كل ثالث ضربة',
                `قابل للتطوير حتى المستوى +10 (+${GOJO_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
              ]
            : tpl.sourceEnemyId === MUZAN_BOSS_SOURCE_ID
              ? [
                  `مخالب وسياط الجسد والذراعين (${MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
                  'DEMONIC EXPANSION · انفجار قرمزي كل ثالث ضربة',
                  `قابل للتطوير حتى المستوى +10 (+${MUZAN_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
                ]
              : tpl.sourceEnemyId === RAGNA_BOSS_SOURCE_ID
                ? [
                    `ضربات السيف العملاق المتصدع والسلاسل (${RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
                    'قابل للتطوير حتى المستوى +10 (بدون تكلفة دمج أو شراء)',
                    'إعصار السلاسل القرمزية كل ثالث ضربة',
                  ]
                : tpl.sourceEnemyId === TOJI_BOSS_SOURCE_ID
                  ? [
                      `وميض الرمح المقلوب السريع (${TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي)`,
                      `قابل للتطوير حتى المستوى +10 (+${TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} ضرر/مستوى)`,
                      'هجمة الوميض والطلقة القاضية كل ثالث ضربة',
                    ]
                  : tpl.sourceEnemyId === SASUKE_BOSS_SOURCE_ID
                    ? [
                        `سلسلة كوساناغي المدمجة (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
                        'اندفاع تشيدوري الكهربائي — كل ضربة ثالثة تطلق برقاً صاعقاً',
                        'مناورة نينجا فائقة السرعة واستدعاء/إخفاء فوري',
                      ]
                    : tpl.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID
                      ? [
                          'نصل الصدع القرمزي السيادي (180,000 ضرر أساسي)',
                          'صدمة الصدع الملكي كل ثالث ضربة',
                        ]
                      : tpl.sourceEnemyId === ELEMENTAL_BOSS_SOURCE_ID
                        ? [
                            'قوى العناصر الأربعة المتكاملة (24,000 ضرر أساسي)',
                            'صاعقة البرق الكاسحة',
                          ]
                        : tpl.sourceEnemyId === 'citadel-boss-10'
                          ? [
                              'درع البوابة العاشرة الثقيل',
                              'سحق فالغور الملكي (22,000 ضرر أساسي)',
                            ]
                          : tpl.sourceEnemyId === 'citadel-boss-20'
                            ? [
                                'صولجان السيادة العشرين SSS (180,000 ضرر أساسي)',
                                'موجة العرش الساحقة كل ثالث ضربة',
                              ]
                            : tpl.sourceEnemyId === 'citadel-boss-30'
                              ? [
                                  `نصل كوساناغي والسوسانو القرمزي (${SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
                                  'برق تشيدوري وأماتيراس كل ثالث ضربة',
                                  'سيد الشارينغان — القمة 30 بالقلعة',
                                ]
                              : tpl.sourceEnemyId === 'citadel-boss-40'
                                ? [
                                    `قبضة العملاق المؤسس السيادية (${FOUNDING_40_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي بدون تطوير)`,
                                    'زئير العمالقة والاندفاع الساحق كل ثالث ضربة',
                                    'زعيم الطابق الأربعين بالقلعة — رتبة M',
                                  ]
                                : tpl.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID
                                  ? [
                                      `نصل لورد الكسوف (${NOCTURNE_50_SHADOW_BASE_ATTACK.toLocaleString('en-US')} ضرر أساسي للضربة بدون تطوير)`,
                                      'خسوف الهاوية القاطع كل ثالث ضربة (+45% ضرر وصدمة طيفية)',
                                      'زعيم الطابق الخمسين بالقلعة — رتبة N',
                                    ]
                                  : undefined;
        companion = {
          id: newId,
          sourceEnemyId: tpl.sourceEnemyId,
          nameEn: tpl.nameEn,
          nameAr: tpl.nameAr,
          roleAr: tpl.roleAr,
          rank: tpl.rank,
          rankAr: tpl.rankAr,
          kind: tpl.isBossShadow ? 'extracted' : undefined,
          isBossShadow: tpl.isBossShadow,
          attackPower: tpl.attackPower,
          hp: tpl.maxHp,
          maxHp: tpl.maxHp,
          level: 1,
          extractedAt: Date.now(),
          accentHex: tpl.accentHex,
          ...(tpl.sourceEnemyId === MUZAN_BOSS_SOURCE_ID ? { specialEntrancePlayed: false } : {}),
          ...(bossAbilities ? { abilities: bossAbilities } : {}),
        };
        this.soldShadowIds.delete(companion.id);
        this.ownedShadows.push(companion);
      }

      const blockedBySameBossLimit =
        companion.isBossShadow &&
        this.hasActiveBossCopySummoned(companion.sourceEnemyId, companion.id);

      if (!blockedBySameBossLimit && (!this.equippedShadowId || companion.isBossShadow)) {
        this.equippedShadowId = companion.id;
      }

      // Automatically summon newly extracted shadow if allowed & under active companion cap
      if (!blockedBySameBossLimit && !this.summonedIds.includes(companion.id)) {
        const maxActive = this.getActiveShadowLimit();
        if (this.summonedIds.length < maxActive) {
          this.summonedIds.push(companion.id);
        } else if (companion.isBossShadow && maxActive > 0) {
          const replaced = this.summonedIds[this.summonedIds.length - 1];
          if (replaced) this.queueRigDismissal(replaced);
          this.summonedIds[this.summonedIds.length - 1] = companion.id;
        }
      }
      this.rebuildSummonedRigs(playerPos, inBossArena);

      const messageAr =
        tpl.sourceEnemyId === ITACHI_BOSS_SOURCE_ID && existingSameId
          ? `تم استخراج نسخة جديدة من ${tpl.nameAr} — ادمج نسختين للحصول على رتبة M++ (${ITACHI_SHADOW_M_PLUS_PLUS_DAMAGE.toLocaleString('en-US')} ضرر)!`
          : tpl.isBossShadow
            ? `تم استخراج ${tpl.nameAr} بنجاح وإضافته إلى الحقيبة وقائمة الظلال!`
            : existingSameId
              ? `تم استخراج نسخة جديدة من ${tpl.nameAr} (${tpl.rankAr}) — يمكنك دمجها في بيت تطوير الظلال!`
              : `تم استخراج ${tpl.nameAr} بنجاح وإضافته إلى رفاق الظل!`;

      if (remnant.instanceKey) {
        this.extractedInstanceKeys.add(remnant.instanceKey);
      }
      if (
        tpl.sourceEnemyId.startsWith('citadel-') &&
        (!isCitadelFloor41To50Source(tpl.sourceEnemyId) || tpl.isBossShadow)
      ) {
        this.extractedCitadelSourceIds.add(tpl.sourceEnemyId);
        // Purge any other unextracted remnants of this unique Citadel source so it cannot be extracted twice
        for (let i = this.remnants.length - 1; i >= 0; i--) {
          if (this.remnants[i].template.sourceEnemyId === tpl.sourceEnemyId) {
            this.root.remove(this.remnants[i].group);
            this.remnants.splice(i, 1);
          }
        }
      } else {
        this.removeRemnant(remnant.id);
      }
      const feedback: ShadowExtractionFeedback = {
        key: this.feedbackSeq++,
        success: true,
        nameAr: companion.nameAr,
        nameEn: companion.nameEn,
        rank: companion.rank,
        rankAr: companion.rankAr,
        isBossShadow: companion.isBossShadow,
        messageAr,
      };
      this.lastFeedback = feedback;
      this.feedbackTimer = 4.2;
      return { attempted: true, success: true, extractedShadow: { ...companion }, feedback };
    }

    // Extraction failed
    combatVfx.spawnShadowExtractBurst(remnant.position, false, tpl.isBossShadow);

    const exhausted = remnant.attemptsRemaining <= 0;
    if (exhausted) {
      if (remnant.instanceKey) {
        this.extractedInstanceKeys.add(remnant.instanceKey);
      }
      this.removeRemnant(remnant.id);
    }

    const failMsg = tpl.isBossShadow
      ? tpl.sourceEnemyId === DARKNESS_KING_SOURCE_ID
        ? 'فشل استخراج ظل ملك الظلام — احتفظت بمكافآت المعركة ويمكنك تحديه مجدداً لإعادة المحاولة'
        : 'فشل استخراج ظل فاركون — احتفظت بمكافآت الزعيم ويمكنك تحديه مجدداً لإعادة المحاولة'
      : exhausted
        ? `فشل استخراج الظل — تلاشت طاقة ${tpl.nameAr} المظلمة`
        : `فشلت المحاولة — تبقّت ${remnant.attemptsRemaining} محاولات لاستخراج الظل`;

    const feedback: ShadowExtractionFeedback = {
      key: this.feedbackSeq++,
      success: false,
      nameAr: tpl.nameAr,
      nameEn: tpl.nameEn,
      rank: tpl.rank,
      rankAr: tpl.rankAr,
      isBossShadow: tpl.isBossShadow,
      messageAr: failMsg,
    };
    this.lastFeedback = feedback;
    this.feedbackTimer = 3.4;

    return { attempted: true, success: false, feedback };
  }

  public addExtractedWarBossShadow(
    bossId: WarBossId,
    playerPos: THREE.Vector3,
  ): ShadowCompanion | null {
    const tpl = SHADOW_TEMPLATES[bossId];
    if (!tpl) return null;

    const existing = this.ownedShadows.find(
      (s) => s.id === tpl.id || s.sourceEnemyId === tpl.sourceEnemyId,
    );
    if (existing) {
      this.lastFeedback = {
        key: this.feedbackSeq++,
        success: true,
        nameAr: existing.nameAr,
        nameEn: existing.nameEn,
        rank: existing.rank,
        rankAr: existing.rankAr,
        isBossShadow: true,
        messageAr: `${existing.nameAr} موجود بالفعل في الحقيبة وقائمة الظلال!`,
      };
      this.feedbackTimer = 4.2;
      return { ...existing };
    }
    if (!this.hasShadowInventorySpace()) {
      return null;
    }

    const companion: ShadowCompanion = {
      id: tpl.id,
      sourceEnemyId: tpl.sourceEnemyId,
      nameEn: tpl.nameEn,
      nameAr: tpl.nameAr,
      roleAr: tpl.roleAr,
      rank: tpl.rank,
      rankAr: tpl.rankAr,
      kind: 'extracted',
      isBossShadow: true,
      attackPower: tpl.attackPower,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      level: 1,
      extractedAt: Date.now(),
      accentHex: tpl.accentHex,
    };
    this.soldShadowIds.delete(companion.id);
    this.ownedShadows.push(companion);

    const blockedBySameBossLimit = this.hasActiveBossCopySummoned(
      companion.sourceEnemyId,
      companion.id,
    );
    if (!blockedBySameBossLimit && !this.summonedIds.includes(companion.id)) {
      const maxActive = this.getActiveShadowLimit();
      if (this.summonedIds.length < maxActive) {
        this.summonedIds.push(companion.id);
      }
      this.equippedShadowId = companion.id;
    }
    this.rebuildSummonedRigs(playerPos, false);

    this.lastFeedback = {
      key: this.feedbackSeq++,
      success: true,
      nameAr: companion.nameAr,
      nameEn: companion.nameEn,
      rank: companion.rank,
      rankAr: companion.rankAr,
      isBossShadow: true,
      messageAr: `أَنهَض! استخرجت ${companion.nameAr} وأُضيف إلى الحقيبة وقائمة الظلال!`,
    };
    this.feedbackTimer = 5.2;
    return { ...companion };
  }

  private findSafeFoundingSpawnPos(
    playerPos: THREE.Vector3,
    playerRotY: number,
    inBossArena: boolean,
    physics?: CollisionWorld,
    bossArena?: BossArenaSystem,
  ): THREE.Vector3 {
    const dists = [3.85, 3.15, 4.45, 2.45];
    const angleOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.25, -1.25, Math.PI];

    for (let dIdx = 0; dIdx < dists.length; dIdx++) {
      const dist = dists[dIdx];
      for (let aIdx = 0; aIdx < angleOffsets.length; aIdx++) {
        const ang = playerRotY + angleOffsets[aIdx];
        _spawnCand.set(
          playerPos.x + Math.sin(ang) * dist,
          playerPos.y,
          playerPos.z + Math.cos(ang) * dist,
        );

        if (inBossArena) {
          if (playerPos.z <= -260) {
            const dx = _spawnCand.x - SECOND_ARENA_CENTER.x;
            const dz = _spawnCand.z - SECOND_ARENA_CENTER.z;
            const d = Math.hypot(dx, dz);
            if (d > 30 && d > 0.001) {
              _spawnCand.x = SECOND_ARENA_CENTER.x + (dx / d) * 30;
              _spawnCand.z = SECOND_ARENA_CENTER.z + (dz / d) * 30;
            }
          } else if (bossArena) {
            bossArena.resolveArenaConstraints(_spawnCand, 0.95, false);
          }
          _spawnCand.y = playerPos.y;
          const playerGap = Math.hypot(_spawnCand.x - playerPos.x, _spawnCand.z - playerPos.z);
          if (playerGap >= 2.25) {
            return _spawnCand.clone();
          }
        } else if (physics) {
          if (physics.isRiverWater(_spawnCand.x, _spawnCand.z, playerPos.y)) continue;
          const ground = physics.getGroundAt(_spawnCand.x, _spawnCand.z, playerPos.y + 1.4);
          if (Math.abs(ground.height - playerPos.y) > 2.2) continue;
          _spawnCand.y = ground.height;
          if (!physics.isPointBlocked(_spawnCand.x, _spawnCand.z, _spawnCand.y, 0.85, 2.8)) {
            return _spawnCand.clone();
          }
        } else {
          return _spawnCand.clone();
        }
      }
    }

    return new THREE.Vector3(
      playerPos.x + Math.sin(playerRotY) * 3.4,
      playerPos.y,
      playerPos.z + Math.cos(playerRotY) * 3.4,
    );
  }

  private beginFoundingSummonCinematic(
    targetShadowId: string,
    playerPos: THREE.Vector3,
    playerRotY: number,
    inBossArena: boolean,
    physics?: CollisionWorld,
    bossArena?: BossArenaSystem,
  ): string {
    const safeSpawn = this.findSafeFoundingSpawnPos(
      playerPos,
      playerRotY,
      inBossArena,
      physics,
      bossArena,
    );
    const dx = playerPos.x - safeSpawn.x;
    const dz = playerPos.z - safeSpawn.z;
    const facingYaw = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : playerRotY + Math.PI;
    const playerAimYaw = Math.hypot(dx, dz) > 0.05 ? Math.atan2(-dx, -dz) : playerRotY;

    this.foundingSummonActive = true;
    this.foundingSummonElapsed = 0;
    this.activeFoundingSummonShadowId = targetShadowId;
    const meta = this.getActiveSummonMeta();
    const seqPrefix = meta?.isDarknessKing ? 'darkness-summon' : 'varkon-summon';
    this.foundingSummonSeqId = `${seqPrefix}-${this.summonSeq++}`;
    this.foundingSummonPlayerPos.copy(playerPos);
    this.foundingSummonSpawnPos.copy(safeSpawn);
    this.foundingSummonPlayerYaw = playerAimYaw;
    this.foundingSummonFacingYaw = facingYaw;
    this.summonFiredCommand = false;
    this.summonFiredTendrils = false;
    this.summonFiredRingSweep = false;
    this.summonFiredVortex = false;
    this.summonFiredRise = false;
    this.summonFiredScream = false;
    this.summonFiredImpact = false;
    this.summonVortexPulseTimer = 0;

    // Tint the shared ground seal to preserve each boss shadow's visual identity
    if (meta?.isAstralTitan) {
      this.summonSealOuterMat.color.setHex(0xc084fc);
      this.summonSealInnerMat.color.setHex(0xf43f5e);
    } else if (meta?.isDarknessKing) {
      this.summonSealOuterMat.color.setHex(meta.isRankK ? 0xfacc15 : 0xc084fc);
      this.summonSealInnerMat.color.setHex(meta.isRankK ? 0xff2a6d : 0x7e22ce);
    } else {
      this.summonSealOuterMat.color.setHex(0x38bdf8);
      this.summonSealInnerMat.color.setHex(0x9333ea);
    }

    this.summonSealGroup.position.set(safeSpawn.x, safeSpawn.y + 0.05, safeSpawn.z);
    this.summonSealGroup.scale.setScalar(0.35);
    this.summonSealOuterMat.opacity = 0;
    this.summonSealInnerMat.opacity = 0;
    this.summonStageLight.intensity = 0;
    this.summonStageLight.visible = false;
    this.summonSealGroup.visible = true;

    const rig = this.summonedRigs.find((r) => r.shadowId === targetShadowId);
    if (rig) {
      rig.position.copy(safeSpawn);
      rig.yaw = facingYaw;
      rig.emergeTimer = 0;
      rig.swingTimer = 0;
      rig.attackCooldown = 1.2;
      rig.root.position.copy(safeSpawn);
      rig.root.rotation.y = facingYaw;
      rig.root.scale.setScalar(1);
      rig.root.visible = false;
      this.setBossRigFade(rig, 0);
    }

    return this.foundingSummonSeqId;
  }

  public toggleSummon(
    shadowId: string,
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
    physics?: CollisionWorld,
    bossArena?: BossArenaSystem,
    playerLevel?: number,
  ): ShadowToggleOutcome {
    if (playerLevel !== undefined) {
      this.setPlayerLevel(playerLevel);
    }
    const owned = this.ownedShadows.find((s) => s.id === shadowId);
    if (!owned) {
      return { ok: false, summoned: false, messageAr: 'هذا الظل غير مملوك بعد' };
    }

    if (this.foundingSummonActive) {
      return {
        ok: false,
        summoned: false,
        messageAr: 'طقوس استدعاء الظل قيد التنفيذ بالفعل',
      };
    }

    const isBoss = this.isBossShadowCompanion(owned);
    const idx = this.summonedIds.indexOf(shadowId);
    if (idx !== -1) {
      this.summonedIds.splice(idx, 1);
      this.queueRigDismissal(shadowId);
      this.rebuildSummonedRigs(playerPos, inBossArena);
      return {
        ok: true,
        summoned: false,
        dismissedFoundingTitan: isBoss,
        messageAr: `تم إرجاع ${owned.nameAr} إلى عالم الظلال`,
      };
    }

    // Strict summoning restriction: never summon a second active copy of the same boss
    if (isBoss && this.hasActiveBossCopySummoned(owned.sourceEnemyId, owned.id)) {
      return {
        ok: false,
        summoned: false,
        messageAr: `لا يمكن استدعاء أكثر من نسخة واحدة من ${owned.nameAr} في نفس الوقت — أرجِع النسخة النشطة أولاً`,
      };
    }

    const maxActive = this.getActiveShadowLimit(playerLevel);
    if (this.summonedIds.length >= maxActive) {
      return {
        ok: false,
        summoned: false,
        messageAr: `الحد الأقصى للظلال في مستواك (${this.currentPlayerLevel}) هو ${maxActive} ظلال — قم بإرجاع ظل أولاً`,
      };
    }

    this.summonedIds.push(shadowId);
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    void physics;
    void bossArena;

    if (owned.id === MUZAN_SHADOW_ID) {
      this.activateMuzanSummonEntranceIfFirst(owned);
    }

    return { ok: true, summoned: true, messageAr: `تم استدعاء ${owned.nameAr} للقتال بجانبك` };
  }

  private activateMuzanSummonEntranceIfFirst(owned: ShadowCompanion): boolean {
    if (owned.id !== MUZAN_SHADOW_ID) return false;
    const muzanRigEntry = this.summonedRigs.find((r) => r.shadowId === MUZAN_SHADOW_ID);
    if (muzanRigEntry) {
      muzanRigEntry.muzanEntranceTimer = 0;
      muzanRigEntry.emergeTimer = 0.44;
    }
    return false;
  }

  public toggleSummonEquippedShadow(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
    physics?: CollisionWorld,
    bossArena?: BossArenaSystem,
    playerLevel?: number,
  ): ShadowToggleOutcome {
    if (playerLevel !== undefined) {
      this.setPlayerLevel(playerLevel);
    }
    if (this.ownedShadows.length === 0) {
      return {
        ok: false,
        summoned: false,
        messageAr: 'لا تملك ظلالاً مستخرجة بعد — اهزم الأعداء أو الزعيم واستخرج ظلهم (F)',
      };
    }

    if (this.foundingSummonActive) {
      return {
        ok: false,
        summoned: false,
        messageAr: 'طقوس استدعاء الظل قيد التنفيذ بالفعل',
      };
    }

    const firstBoss = this.ownedShadows.find((s) => this.isBossShadowCompanion(s));
    const targetId =
      this.equippedShadowId && this.ownedShadows.some((s) => s.id === this.equippedShadowId)
        ? this.equippedShadowId
        : (firstBoss?.id ?? this.ownedShadows[0].id);

    this.equippedShadowId = targetId;
    const owned = this.ownedShadows.find((s) => s.id === targetId)!;
    const isBoss = this.isBossShadowCompanion(owned);

    const existingIdx = this.summonedIds.indexOf(targetId);
    if (existingIdx !== -1) {
      this.summonedIds.splice(existingIdx, 1);
      this.queueRigDismissal(targetId);
      this.rebuildSummonedRigs(playerPos, inBossArena);
      return {
        ok: true,
        summoned: false,
        dismissedFoundingTitan: isBoss,
        messageAr: `تم إرجاع ${owned.nameAr} إلى عالم الظلال`,
      };
    }

    if (isBoss && this.hasActiveBossCopySummoned(owned.sourceEnemyId, owned.id)) {
      return {
        ok: false,
        summoned: false,
        messageAr: `لا يمكن استدعاء أكثر من نسخة واحدة من ${owned.nameAr} في نفس الوقت — أرجِع النسخة النشطة أولاً`,
      };
    }

    const maxActive = this.getActiveShadowLimit(playerLevel);
    while (this.summonedIds.length >= maxActive) {
      const dropId = this.summonedIds.shift();
      if (dropId) this.queueRigDismissal(dropId);
    }

    this.summonedIds.push(targetId);
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    void physics;
    void bossArena;

    if (owned.id === MUZAN_SHADOW_ID) {
      this.activateMuzanSummonEntranceIfFirst(owned);
    }

    return { ok: true, summoned: true, messageAr: `تم استدعاء ${owned.nameAr} للقتال بجانبك!` };
  }

  public toggleSummonAllShadows(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
    physics?: CollisionWorld,
    bossArena?: BossArenaSystem,
    playerLevel?: number,
  ): ShadowToggleOutcome {
    if (playerLevel !== undefined) {
      this.setPlayerLevel(playerLevel);
    }
    if (this.ownedShadows.length === 0) {
      return {
        ok: false,
        summoned: false,
        messageAr: 'لا تملك ظلالاً بعد — اهزم الأعداء أو الزعيم واستخرج ظلهم (F)',
      };
    }

    if (this.foundingSummonActive) {
      return {
        ok: false,
        summoned: false,
        messageAr: 'طقوس استدعاء الظل قيد التنفيذ بالفعل',
      };
    }

    // If any shadows are currently visible, hide ALL of them without resetting stats, ownership, ranks, levels, or HP
    if (this.summonedIds.length > 0) {
      const hadVarkon = this.summonedIds.some((id) => {
        const s = this.ownedShadows.find((x) => x.id === id);
        return s ? this.isBossShadowCompanion(s) : false;
      });
      const idsToHide = [...this.summonedIds];
      this.summonedIds = [];
      for (const id of idsToHide) {
        this.queueRigDismissal(id);
      }
      this.rebuildSummonedRigs(playerPos, inBossArena);
      return {
        ok: true,
        summoned: false,
        dismissedFoundingTitan: hadVarkon,
        messageAr: `تم إخفاء جميع الظلال (${idsToHide.length}) في عالم الظلال`,
      };
    }

    // Summon owned shadows up to player level cap while strictly preventing duplicate copies
    const maxActive = this.getActiveShadowLimit(playerLevel);
    const nextSummoned: string[] = [];
    const seenBossSources = new Set<string>();
    const equippedBoss = this.equippedShadowId
      ? this.ownedShadows.find((s) => s.id === this.equippedShadowId && this.isBossShadowCompanion(s))
      : undefined;
    if (equippedBoss && nextSummoned.length < maxActive) {
      nextSummoned.push(equippedBoss.id);
      seenBossSources.add(equippedBoss.sourceEnemyId);
    }
    for (const s of this.ownedShadows) {
      if (nextSummoned.length >= maxActive) break;
      if (nextSummoned.includes(s.id)) continue;
      if (this.isBossShadowCompanion(s)) {
        if (seenBossSources.has(s.sourceEnemyId)) continue;
        seenBossSources.add(s.sourceEnemyId);
      }
      nextSummoned.push(s.id);
    }

    this.summonedIds = nextSummoned;
    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    this.repositionRigsNearPlayer(playerPos, inBossArena, playerRotY);
    for (const r of this.summonedRigs) {
      if (
        r.foundingRig ||
        r.darknessRig ||
        r.warBossRig ||
        r.astralRig ||
        r.gojoRig ||
        r.itachiRig ||
        r.kPlusRig ||
        r.ragnaRig ||
        r.tojiRig ||
        r.muzanRig ||
        r.sasukeRig ||
        r.elementalRig
      ) {
        r.root.visible = true;
        this.setBossRigFade(r, 1);
        r.emergeTimer = 0.52;
      }
    }
    const muzanOwned = this.ownedShadows.find((s) => s.id === MUZAN_SHADOW_ID);
    if (muzanOwned && nextSummoned.includes(MUZAN_SHADOW_ID)) {
      this.activateMuzanSummonEntranceIfFirst(muzanOwned);
    }
    void physics;
    void bossArena;

    return {
      ok: true,
      summoned: true,
      messageAr: `تم استدعاء الظلال (${this.summonedIds.length}/${maxActive}) للقتال بجانبك!`,
    };
  }

  public autoAssignBestShadows(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
    playerLevel?: number,
    bagShadowIds?: Set<string>,
  ): {
    ok: boolean;
    assignedIds: string[];
    maxAllowed: number;
    messageAr: string;
  } {
    if (playerLevel !== undefined) {
      this.setPlayerLevel(playerLevel);
    }
    const maxAllowed = this.getActiveShadowLimit(playerLevel);

    if (this.ownedShadows.length === 0) {
      return {
        ok: false,
        assignedIds: [],
        maxAllowed,
        messageAr: 'لا توجد ظلال في حقيبتك لتجهيزها تلقائياً — اهزم الأعداء أو الزعماء واستخرج ظلهم (F)',
      };
    }

    if (this.foundingSummonActive) {
      return {
        ok: false,
        assignedIds: [...this.summonedIds],
        maxAllowed,
        messageAr: 'طقوس استدعاء الظل قيد التنفيذ بالفعل — انتظر اكتمالها',
      };
    }

    const candidates =
      bagShadowIds && bagShadowIds.size > 0
        ? [
            ...this.ownedShadows.filter((s) => bagShadowIds.has(s.id)),
            ...this.ownedShadows.filter((s) => !bagShadowIds.has(s.id)),
          ]
        : [...this.ownedShadows];

    const ranked = [...candidates].sort((a, b) => {
      const powerDiff = getShadowEffectivePower(b) - getShadowEffectivePower(a);
      if (powerDiff !== 0) return powerDiff;
      const rankDiff = getShadowRankIndex(b.rank) - getShadowRankIndex(a.rank);
      if (rankDiff !== 0) return rankDiff;
      const levelDiff = (b.level || 1) - (a.level || 1);
      if (levelDiff !== 0) return levelDiff;
      return (b.maxHp || 0) - (a.maxHp || 0);
    });

    const selectedIds: string[] = [];
    const seenIds = new Set<string>();
    const seenSources = new Set<string>();

    for (const s of ranked) {
      if (selectedIds.length >= maxAllowed) break;
      if (!s || !s.id || seenIds.has(s.id)) continue;
      const sourceKey = (s.sourceEnemyId || s.nameEn || s.id).trim().toLowerCase();
      if (seenSources.has(sourceKey)) continue;
      seenIds.add(s.id);
      seenSources.add(sourceKey);
      selectedIds.push(s.id);
    }

    const prevSummoned = [...this.summonedIds];
    for (const prevId of prevSummoned) {
      if (!seenIds.has(prevId)) {
        this.queueRigDismissal(prevId);
      }
    }

    this.summonedIds = selectedIds;
    this.equippedShadowId = selectedIds[0] ?? this.equippedShadowId;

    this.rebuildSummonedRigs(playerPos, inBossArena, playerRotY);
    this.repositionRigsNearPlayer(playerPos, inBossArena, playerRotY);
    for (const r of this.summonedRigs) {
      if (
        r.foundingRig ||
        r.darknessRig ||
        r.warBossRig ||
        r.astralRig ||
        r.gojoRig ||
        r.itachiRig ||
        r.kPlusRig ||
        r.ragnaRig ||
        r.tojiRig ||
        r.muzanRig ||
        r.sasukeRig ||
        r.elementalRig
      ) {
        r.root.visible = true;
        this.setBossRigFade(r, 1);
        r.emergeTimer = 0.52;
      }
    }

    const muzanOwned = this.ownedShadows.find((s) => s.id === MUZAN_SHADOW_ID);
    if (muzanOwned && selectedIds.includes(MUZAN_SHADOW_ID)) {
      this.activateMuzanSummonEntranceIfFirst(muzanOwned);
    }

    return {
      ok: true,
      assignedIds: [...selectedIds],
      maxAllowed,
      messageAr: `AUTO ASSIGN: تم تجهيز أقوى ${selectedIds.length} / ${maxAllowed} ظلال تلقائياً دون تكرار!`,
    };
  }

  public syncPlayerZoneTransition(playerPos: THREE.Vector3, inBossArena: boolean): void {
    this.cancelFoundingSummonCinematic();
    this.repositionRigsNearPlayer(playerPos, inBossArena);
  }

  private disposeRigResources(rig: SummonedShadowRig): void {
    this.root.remove(rig.root);
    rig.shadowAura?.dispose();
    rig.rankKExtra?.dispose();
    rig.foundingRig?.dispose();
    rig.darknessRig?.dispose();
    rig.giantRig?.dispose();
    rig.enemyVisualRig?.dispose();
    rig.elementalRig?.dispose();
    rig.sasukeRig?.dispose();
    rig.astralRig?.dispose();
    rig.ragnaRig?.dispose();
    rig.tojiRig?.dispose();
    rig.muzanRig?.dispose();
    rig.gojoRig?.dispose();
    rig.itachiRig?.dispose();
    rig.kPlusRig?.dispose();
    rig.nocturne50Rig?.dispose();
    if (rig.clonedMaterialsForDispose) {
      for (const mat of rig.clonedMaterialsForDispose) {
        mat.dispose();
      }
    }
    if (rig.extraTexturesForDispose) {
      for (const tex of rig.extraTexturesForDispose) {
        tex.dispose();
      }
    }
  }

  private disposeDismissingRigs(): void {
    for (const d of this.dismissingRigs) {
      this.disposeRigResources(d);
    }
    this.dismissingRigs.length = 0;
  }

  private queueRigDismissal(shadowId: string): void {
    const rigIdx = this.summonedRigs.findIndex((r) => r.shadowId === shadowId);
    if (rigIdx === -1) return;
    const [rig] = this.summonedRigs.splice(rigIdx, 1);
    if (rig.sCombatExtra) {
      const owned = this.ownedShadows.find((s) => s.id === shadowId);
      if (owned) {
        owned.hp = Math.max(0, Math.min(owned.maxHp, Math.round(rig.sCombatExtra.currentHp)));
      }
    }
    rig.dismissTimer = 0.42;
    this.dismissingRigs.push(rig);
  }

  private removeRemnant(id: string): void {
    const idx = this.remnants.findIndex((r) => r.id === id);
    if (idx !== -1) {
      this.root.remove(this.remnants[idx].group);
      this.remnants.splice(idx, 1);
    }
  }

  private captureFadeEntries(
    target: THREE.Object3D,
    skipMats?: Set<THREE.Material>,
  ): ShadowMaterialFadeEntry[] {
    const entries: ShadowMaterialFadeEntry[] = [];
    const seen = new Set<THREE.Material>();
    target.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const rawMat of matList) {
        if (!rawMat || seen.has(rawMat) || skipMats?.has(rawMat)) continue;
        seen.add(rawMat);
        const m = rawMat as THREE.Material & { opacity?: number; transparent?: boolean };
        if (typeof m.opacity === 'number') {
          entries.push({
            mat: m as THREE.Material & { opacity: number; transparent: boolean },
            baseOpacity: m.opacity,
            baseTransparent: Boolean(m.transparent),
          });
        }
      }
    });
    return entries;
  }

  private applyFadeEntries(entries: ShadowMaterialFadeEntry[], alpha: number): void {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      e.mat.transparent = alpha < 0.999 ? true : e.baseTransparent;
      e.mat.opacity = e.baseOpacity * alpha;
    }
  }

  private createSubtleShadowAura(
    root: THREE.Group,
    radius: number,
    maxHeight: number,
    rank: ShadowRank,
  ): { auraRing: THREE.Mesh; shadowAura: ShadowAuraHandle } {
    const group = new THREE.Group();
    const rankScale =
      rank === 'M++' || rank === 'M+' || rank === 'K+' || rank === 'K'
        ? 1.12
        : rank === 'SSS' || rank === 'SS'
          ? 1.07
          : 1.0;

    const ringOpacity = 0.38;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3b1d6a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: ringOpacity,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const auraRing = new THREE.Mesh(this.auraDiscGeo, ringMat);
    auraRing.scale.setScalar(radius * 1.12 * rankScale);
    auraRing.position.y = 0.026;
    group.add(auraRing);

    const poolOpacity = 0.58;
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      ...(this.shadowPoolTex ? { map: this.shadowPoolTex } : {}),
      transparent: true,
      opacity: poolOpacity,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    if (!this.shadowPoolTex) {
      poolMat.color.setHex(0x090710);
    }
    const pool = new THREE.Mesh(this.shadowPoolGeo, poolMat);
    pool.scale.setScalar(radius * 1.28 * rankScale);
    pool.position.y = 0.018;
    group.add(pool);

    const wispOpacity = 0.28;
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0x261542,
      ...(this.shadowWispTex ? { map: this.shadowWispTex } : {}),
      transparent: true,
      opacity: wispOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const wisps: THREE.Mesh[] = [];
    const wispBaseY: number[] = [];
    const wispRadius: number[] = [];
    const wispAngles: number[] = [];
    const wispCount = 5;
    for (let wi = 0; wi < wispCount; wi++) {
      const ang = (wi / wispCount) * Math.PI * 2 + 0.35;
      const rad = radius * (1.02 + (wi % 2) * 0.14) * rankScale;
      const baseY = 0.14 + (wi % 3) * 0.12;
      const wisp = new THREE.Mesh(this.shadowWispGeo, wispMat);
      wisp.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      wisp.rotation.y = -ang + Math.PI * 0.5;
      group.add(wisp);
      wisps.push(wisp);
      wispBaseY.push(baseY);
      wispRadius.push(rad);
      wispAngles.push(ang);
    }

    root.add(group);
    const fadeMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number }> = [
      { mat: ringMat, baseOpacity: ringOpacity },
      { mat: poolMat, baseOpacity: poolOpacity },
      { mat: wispMat, baseOpacity: wispOpacity },
    ];
    return {
      auraRing,
      shadowAura: {
        group,
        pool,
        wisps,
        wispBaseY,
        wispRadius,
        wispAngles,
        maxHeight,
        fadeMats,
        dispose: () => {
          ringMat.dispose();
          poolMat.dispose();
          wispMat.dispose();
        },
      },
    };
  }

  private animateShadowAura(rig: SummonedShadowRig, elapsed: number, seed: number): void {
    const aura = rig.shadowAura;
    if (!aura) return;
    aura.pool.rotation.z = elapsed * 0.45 + seed;
    const wisps = aura.wisps;
    for (let w = 0; w < wisps.length; w++) {
      const wisp = wisps[w];
      const ang = aura.wispAngles[w] + elapsed * 0.82;
      const cycle = (elapsed * 0.62 + w * 0.21 + seed) % 1;
      const rad = aura.wispRadius[w] * (0.95 + Math.sin(elapsed * 2.0 + w) * 0.06);
      wisp.position.set(
        Math.cos(ang) * rad,
        aura.wispBaseY[w] + cycle * Math.min(0.68, aura.maxHeight * 0.3),
        Math.sin(ang) * rad,
      );
      wisp.rotation.y = -ang + Math.PI * 0.5;
      const s = 0.72 + Math.sin(cycle * Math.PI) * 0.36;
      wisp.scale.set(s, s * 1.12, 1);
    }
  }

  private getSharedTexturesSet(): Set<THREE.Texture> {
    const shared = new Set<THREE.Texture>();
    if (this.textures) {
      for (const val of Object.values(this.textures)) {
        if (val && typeof val === 'object' && 'isTexture' in val) {
          shared.add(val as THREE.Texture);
        }
      }
    }
    if (this.shadowPoolTex) shared.add(this.shadowPoolTex);
    if (this.shadowWispTex) shared.add(this.shadowWispTex);
    return shared;
  }

  private desaturateShadowTexture(
    tex: THREE.Texture,
    sharedTextures: Set<THREE.Texture>,
    cache: Map<string, THREE.Texture>,
    _extraTexturesOut: THREE.Texture[],
  ): THREE.Texture {
    if (sharedTextures.has(tex)) return tex;
    const globalCached = this.desaturatedTexCache.get(tex.uuid);
    if (globalCached) return globalCached;
    const cached = cache.get(tex.uuid);
    if (cached) return cached;
    if (typeof document === 'undefined') return tex;
    const img = tex.image as
      | HTMLCanvasElement
      | HTMLImageElement
      | ImageBitmap
      | OffscreenCanvas
      | undefined;
    if (!img) return tex;
    const w = (img as { width?: number }).width ?? 0;
    const h = (img as { height?: number }).height ?? 0;
    if (w <= 0 || h <= 0) return tex;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return tex;
    try {
      ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let p = 0; p < d.length; p += 4) {
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const maxCh = Math.max(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Preserve sharp luminance for vivid reds/cyans (Tomoe, Six Eyes, armor fissures) without bright hue bleed
        const v = Math.min(255, Math.round(Math.max(lum, maxCh * 0.64)));
        d[p] = v;
        d[p + 1] = v;
        d[p + 2] = Math.min(255, Math.round(v * 1.05));
      }
      ctx.putImageData(imgData, 0, 0);
    } catch {
      return tex;
    }

    const outTex = new THREE.CanvasTexture(canvas);
    outTex.wrapS = tex.wrapS;
    outTex.wrapT = tex.wrapT;
    outTex.repeat.copy(tex.repeat);
    outTex.offset.copy(tex.offset);
    outTex.center.copy(tex.center);
    outTex.rotation = tex.rotation;
    outTex.flipY = tex.flipY;
    outTex.colorSpace = tex.colorSpace;
    outTex.needsUpdate = true;

    cache.set(tex.uuid, outTex);
    this.desaturatedTexCache.set(tex.uuid, outTex);
    return outTex;
  }

  private applySoloLevelingShadowPalette(
    target: THREE.Object3D,
    options?: { cloneMaterials?: boolean },
  ): { clonedMaterials: THREE.Material[]; extraTextures: THREE.Texture[] } {
    const cloneMaterials = Boolean(options?.cloneMaterials);
    const sharedTextures = this.getSharedTexturesSet();
    const texCache = this.desaturatedTexCache;
    const matCache = new Map<THREE.Material, THREE.Material>();
    const clonedMaterials: THREE.Material[] = [];
    const extraTextures: THREE.Texture[] = [];
    const srgbCol = new THREE.Color();

    const toSrgbLum = (c: THREE.Color): number => {
      c.getRGB(srgbCol, THREE.SRGBColorSpace);
      return 0.299 * srgbCol.r + 0.587 * srgbCol.g + 0.114 * srgbCol.b;
    };

    const setShadowGray = (c: THREE.Color, tNorm: number) => {
      const t = THREE.MathUtils.clamp(tNorm, 0, 1);
      // Solo Leveling shadow palette: rich obsidian (#13151d) through dark charcoal (#2b303f) to cool ash-slate (#586075)
      const gBase = (19 + t * 72) / 255;
      c.setRGB(
        Math.min(1, gBase * 0.94),
        Math.min(1, gBase * 0.96),
        Math.min(1, gBase * 1.1),
        THREE.SRGBColorSpace,
      );
    };

    const processMaterial = (orig: THREE.Material): THREE.Material => {
      const cached = matCache.get(orig);
      if (cached) return cached;

      const mat = cloneMaterials ? orig.clone() : orig;
      if (cloneMaterials) {
        clonedMaterials.push(mat);
      }
      matCache.set(orig, mat);

      if (mat instanceof THREE.MeshBasicMaterial) {
        if (mat.map) {
          mat.map = this.desaturateShadowTexture(mat.map, sharedTextures, texCache, extraTextures);
        }
        const lum = toSrgbLum(mat.color);
        if (mat.blending === THREE.AdditiveBlending || mat.transparent) {
          mat.color.setHex(lum > 0.72 ? 0x9f7aea : 0x7c3aed);
          mat.opacity = Math.min(mat.opacity, mat.blending === THREE.AdditiveBlending ? 0.5 : 0.65);
        } else if (mat.map) {
          mat.color.setHex(0xa78bfa);
        } else if (lum > 0.92) {
          // Eye specular catchlights remain sharp cool silver-violet
          mat.color.setHex(0xc4b5fd);
        } else {
          setShadowGray(mat.color, lum);
        }
        mat.needsUpdate = true;
        return mat;
      }

      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        if (mat.map) {
          mat.map = this.desaturateShadowTexture(mat.map, sharedTextures, texCache, extraTextures);
        }
        if (mat.emissiveMap) {
          mat.emissiveMap = this.desaturateShadowTexture(
            mat.emissiveMap,
            sharedTextures,
            texCache,
            extraTextures,
          );
        }

        const colLum = toSrgbLum(mat.color);
        const emLum = toSrgbLum(mat.emissive);
        const emInt = mat.emissiveIntensity ?? 1;
        const glowStrength = emLum * emInt;

        if (mat.emissiveMap) {
          if (colLum > 0.45) {
            mat.color.setHex(0xc4b5fd);
            mat.emissive.setHex(0x7c3aed);
            mat.emissiveIntensity = THREE.MathUtils.clamp(emInt * 0.72, 0.6, 1.2);
          } else {
            mat.color.setHex(0x11141d);
            mat.emissive.setHex(0x6d28d9);
            mat.emissiveIntensity = THREE.MathUtils.clamp(emInt * 0.65, 0.4, 1.05);
          }
        } else if (glowStrength >= 0.24 && emInt >= 0.45) {
          if (emInt >= 1.05 || emLum >= 0.35) {
            mat.color.setHex(colLum > 0.55 ? 0xa78bfa : 0x261f3d);
            mat.emissive.setHex(0x7c3aed);
            mat.emissiveIntensity = THREE.MathUtils.clamp(emInt * 0.62, 0.65, 1.35);
          } else {
            setShadowGray(mat.color, colLum);
            mat.emissive.setHex(0x2c194a);
            mat.emissiveIntensity = 0.26;
          }
        } else {
          setShadowGray(mat.color, colLum);
          mat.emissive.setHex(0x151123);
          mat.emissiveIntensity = 0.18 + colLum * 0.12;
        }
        mat.needsUpdate = true;
        return mat;
      }

      return mat;
    };

    target.traverse((obj) => {
      if (obj instanceof THREE.PointLight) {
        obj.color.setHex(0x6d28d9);
        obj.intensity = Math.min(obj.intensity, 1.85);
        return;
      }
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(processMaterial);
      } else {
        mesh.material = processMaterial(mesh.material);
      }
    });

    return { clonedMaterials, extraTextures };
  }

  private lockAstralShadowPhaseVisuals(astralRig: AstralTitanRig): void {
    const lockedStates: Array<{
      mat: THREE.Material;
      colorHex?: number;
      emissiveHex?: number;
      emissiveIntensity?: number;
      opacity?: number;
    }> = [];
    const seen = new Set<THREE.Material>();
    astralRig.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        if (m instanceof THREE.MeshStandardMaterial) {
          lockedStates.push({
            mat: m,
            colorHex: m.color.getHex(),
            emissiveHex: m.emissive.getHex(),
            emissiveIntensity: m.emissiveIntensity,
          });
        } else if (m instanceof THREE.MeshBasicMaterial) {
          lockedStates.push({
            mat: m,
            colorHex: m.color.getHex(),
            opacity: m.opacity,
          });
        }
      }
    });
    const origSetPhaseVisuals = astralRig.setPhaseVisuals;
    astralRig.setPhaseVisuals = (_phase, time) => {
      origSetPhaseVisuals(1, time);
      for (let sIdx = 0; sIdx < lockedStates.length; sIdx++) {
        const st = lockedStates[sIdx];
        if (st.mat instanceof THREE.MeshStandardMaterial) {
          if (st.colorHex !== undefined) st.mat.color.setHex(st.colorHex);
          if (st.emissiveHex !== undefined) st.mat.emissive.setHex(st.emissiveHex);
          if (st.emissiveIntensity !== undefined) st.mat.emissiveIntensity = st.emissiveIntensity;
        } else if (st.mat instanceof THREE.MeshBasicMaterial) {
          if (st.colorHex !== undefined) st.mat.color.setHex(st.colorHex);
          if (st.opacity !== undefined) st.mat.opacity = Math.min(st.mat.opacity, st.opacity);
        }
      }
    };
  }

  private buildShadowRig(shadow: ShadowCompanion, spawnPos: THREE.Vector3, inArena: boolean): SummonedShadowRig {
    const targetHeight = getTargetShadowHeight(shadow);

    // Dedicated ITACHI SUSANOO SHADOW (M+ & M++) rig faithfully matching the Dark Crimson Skeletal Susanoo artwork
    if (isItachiShadow(shadow)) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const itachiRig = createItachiSusanooRig({
        variant: shadow.rank === 'M++' ? 'shadow-m-plus-plus' : 'shadow-m-plus',
        scale: 1.0,
      });
      itachiRig.setSusanooForm(true);
      const norm = normalizeShadowModelScale(itachiRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(itachiRig.root);
      root.add(itachiRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: itachiRig.root,
        leftArm: itachiRig.leftArmPivot,
        rightArm: itachiRig.rightArmPivot,
        leftLeg: new THREE.Group(),
        rightLeg: new THREE.Group(),
        itachiRig,
        fadeEntries,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.24,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.46,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated GOJO SHADOW M+ rig: Infinity dome/circle visuals removed exclusively on Gojo Shadow,
    // while keeping Solo Leveling dark/grey shadow palette & Gojo's Six Eyes / hair / hakama identity
    if (shadow.id === GOJO_SHADOW_ID || shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const gojoRig = createGojoRig();
      gojoRig.auraRing.visible = false;
      gojoRig.infinityDome.visible = false;
      gojoRig.infinityRing.visible = false;
      gojoRig.setTechniqueVisuals({ infinity: 0, timeSec: 0 });
      gojoRig.setHandPose({ mode: 'idle', infinityLevel: 0, timeSec: 0 });
      const style = this.applySoloLevelingShadowPalette(gojoRig.root);
      const norm = normalizeShadowModelScale(gojoRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(gojoRig.root);
      root.add(gojoRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: gojoRig.root,
        leftArm: gojoRig.leftShoulder,
        rightArm: gojoRig.rightShoulder,
        leftLeg: gojoRig.leftHip,
        rightLeg: gojoRig.rightHip,
        gojoRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.24,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.44,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated K+ Overlord Sovereign rig in Solo Leveling shadow palette
    if (shadow.id === K_PLUS_SHADOW_ID || shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const kPlusRig = buildKPlusOverlordRig();
      const style = this.applySoloLevelingShadowPalette(kPlusRig.root);
      const norm = normalizeShadowModelScale(kPlusRig.root, targetHeight, 0.018);
      const fadeEntries = this.captureFadeEntries(kPlusRig.root);
      root.add(kPlusRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: kPlusRig.root,
        leftArm: kPlusRig.leftShoulder,
        rightArm: kPlusRig.rightShoulder,
        leftLeg: kPlusRig.leftHip,
        rightLeg: kPlusRig.rightHip,
        kPlusRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.28,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.46,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated MUZAN SHADOW K+ rig preserving Muzan's silhouette, clothing & whips in Solo Leveling palette
    if (shadow.id === MUZAN_SHADOW_ID || shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const muzanRig = createMuzanGuardRig({ isShadow: true });
      const style = this.applySoloLevelingShadowPalette(muzanRig.root);
      const norm = normalizeShadowModelScale(muzanRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(muzanRig.root);
      root.add(muzanRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: muzanRig.root,
        leftArm: muzanRig.leftShoulder,
        rightArm: muzanRig.rightShoulder,
        leftLeg: muzanRig.leftHip,
        rightLeg: muzanRig.rightHip,
        muzanRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.24,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.44,
        muzanEntranceTimer: 0,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated TOJI SHADOW rig preserving outfit, Inventory Curse & Inverted Spear in Solo Leveling palette
    if (shadow.id === TOJI_SHADOW_ID || shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const tojiRig = createTojiRig({ variant: 'shadow' });
      const style = this.applySoloLevelingShadowPalette(tojiRig.root);
      const norm = normalizeShadowModelScale(tojiRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(tojiRig.root);
      root.add(tojiRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: tojiRig.root,
        leftArm: tojiRig.leftShoulder,
        rightArm: tojiRig.rightShoulder,
        leftLeg: tojiRig.leftHip,
        rightLeg: tojiRig.rightHip,
        tojiRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.22,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.42,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated RAGNA SHADOW M+ rig preserving hair, armor, chains & greatsword in Solo Leveling palette
    if (shadow.id === RAGNA_SHADOW_ID || shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const ragnaRig = createRagnaRig({ variant: 'shadow' });
      ragnaRig.setWeaponDrawn(true);
      const style = this.applySoloLevelingShadowPalette(ragnaRig.root);
      const norm = normalizeShadowModelScale(ragnaRig.root, targetHeight, 0.018);
      const fadeEntries = this.captureFadeEntries(ragnaRig.root);
      root.add(ragnaRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: ragnaRig.root,
        leftArm: ragnaRig.leftShoulder,
        rightArm: ragnaRig.rightShoulder,
        leftLeg: ragnaRig.leftHip,
        rightLeg: ragnaRig.rightHip,
        ragnaRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.25,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.46,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated Floor 50 Boss Shadow — Nocturne Eclipse Lord (N Rank, 10M base damage)
    if (
      shadow.id === NOCTURNE_50_SHADOW_ID ||
      shadow.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID ||
      shadow.id.startsWith(`${NOCTURNE_50_SHADOW_ID}-`)
    ) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const nocturne50Rig = buildNocturneLord50BossRig({ variant: 'shadow' });
      const norm = normalizeShadowModelScale(nocturne50Rig.root, targetHeight, 0.02);
      const fadeEntries = this.captureFadeEntries(nocturne50Rig.root);
      root.add(nocturne50Rig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: nocturne50Rig.bodyPivot,
        leftArm: nocturne50Rig.leftArm,
        rightArm: nocturne50Rig.rightArm,
        leftLeg: nocturne50Rig.leftLeg,
        rightLeg: nocturne50Rig.rightLeg,
        nocturne50Rig,
        fadeEntries,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.28,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.85,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated Sasuke Shadow K+ & Citadel F30 Sasuke rig preserving Uchiha outfit, Sharingan patterns, hair & Kusanagi in Solo Leveling palette
    if (
      shadow.id === SASUKE_SHADOW_ID ||
      shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID ||
      shadow.sourceEnemyId === 'citadel-boss-30'
    ) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const sasukeRig = createSasukeRig({ variant: 'shadow' });
      sasukeRig.setWeaponDrawn(true);
      if (sasukeRig.auraRing) {
        sasukeRig.auraRing.visible = false;
      }
      const style = this.applySoloLevelingShadowPalette(sasukeRig.root);
      const norm = normalizeShadowModelScale(sasukeRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(sasukeRig.root);
      root.add(sasukeRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: sasukeRig.root,
        leftArm: sasukeRig.leftShoulder,
        rightArm: sasukeRig.rightShoulder,
        leftLeg: sasukeRig.leftHip,
        rightLeg: sasukeRig.rightHip,
        sasukeRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.25,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.44,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated ASTRAL TITAN Shadow Companion Rig in unified Solo Leveling palette (phase visuals locked)
    if (shadow.id === ASTRAL_TITAN_SHADOW_ID || shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const astralRig = buildAstralTitanRig({ variant: 'shadow', withLight: false });
      const style = this.applySoloLevelingShadowPalette(astralRig.root);
      this.lockAstralShadowPhaseVisuals(astralRig);
      const norm = normalizeShadowModelScale(astralRig.root, targetHeight, 0.02);
      root.add(astralRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: astralRig.bodyPivot,
        leftArm: astralRig.leftShoulder,
        rightArm: astralRig.rightShoulder,
        leftLeg: astralRig.leftHip,
        rightLeg: astralRig.rightHip,
        astralRig,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.3,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.48,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated War Boss 3D Shadow Rig (cloned materials so shared war pool colors stay intact)
    if (
      shadow.sourceEnemyId === 'war-boss-destruction' ||
      shadow.sourceEnemyId === 'war-boss-hunter' ||
      shadow.sourceEnemyId === 'war-boss-darkness'
    ) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const warBossRig = this.warRigPool.createWarBossRig(shadow.sourceEnemyId, false);
      if (warBossRig.auraRing) {
        warBossRig.auraRing.visible = false;
      }
      const style = this.applySoloLevelingShadowPalette(warBossRig.root, { cloneMaterials: true });
      const norm = normalizeShadowModelScale(warBossRig.root, targetHeight, 0.018);
      const fadeEntries = this.captureFadeEntries(warBossRig.root);
      root.add(warBossRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: warBossRig.bodyPivot,
        leftArm: warBossRig.leftArm,
        rightArm: warBossRig.rightArm,
        leftLeg: warBossRig.leftLeg,
        rightLeg: warBossRig.rightLeg,
        warBossRig,
        fadeEntries,
        clonedMaterialsForDispose: style.clonedMaterials,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.35,
        swingTimer: 0,
        emergeTimer: 0.45,
        dismissTimer: 0,
        inArena,
      };
    }

    // Future War Monster classes (cloned materials so shared war pool colors stay intact)
    if (shadow.sourceEnemyId.startsWith('war-monster-')) {
      const rawType = shadow.sourceEnemyId.slice('war-monster-'.length);
      const monsterType: WarMonsterType =
        rawType === 'fast' || rawType === 'massive' || rawType === 'ranged' || rawType === 'armored'
          ? rawType
          : 'armored';
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const warMonsterRig = this.warRigPool.createWarMonsterRig(monsterType);
      if (warMonsterRig.auraRing) {
        warMonsterRig.auraRing.visible = false;
      }
      const style = this.applySoloLevelingShadowPalette(warMonsterRig.root, { cloneMaterials: true });
      const norm = normalizeShadowModelScale(warMonsterRig.root, targetHeight, 0.015);
      const fadeEntries = this.captureFadeEntries(warMonsterRig.root);
      root.add(warMonsterRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: warMonsterRig.bodyPivot,
        leftArm: warMonsterRig.leftArm,
        rightArm: warMonsterRig.rightArm,
        leftLeg: warMonsterRig.leftLeg,
        rightLeg: warMonsterRig.rightLeg,
        warBossRig: warMonsterRig,
        fadeEntries,
        clonedMaterialsForDispose: style.clonedMaterials,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.35,
        swingTimer: 0,
        emergeTimer: 0.44,
        dismissTimer: 0,
        inArena,
      };
    }

    // Future Elemental Monster shadow preserving original silhouette in Solo Leveling shadow palette
    if (shadow.sourceEnemyId === 'elemental-monster' || shadow.sourceEnemyId.includes('elemental')) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const elementalRig = createElementalMonsterRig();
      const style = this.applySoloLevelingShadowPalette(elementalRig.root);
      const norm = normalizeShadowModelScale(elementalRig.root, targetHeight, 0.018);
      const fadeEntries = this.captureFadeEntries(elementalRig.root);
      root.add(elementalRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: elementalRig.root,
        leftArm: elementalRig.leftShoulder,
        rightArm: elementalRig.rightShoulder,
        leftLeg: elementalRig.leftHip,
        rightLeg: elementalRig.rightHip,
        elementalRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.32,
        swingTimer: 0,
        emergeTimer: 0.46,
        dismissTimer: 0,
        inArena,
      };
    }

    // THE DARKNESS KING — preserve full silhouette, fissures, chains & spire crown in Solo Leveling palette
    if (
      shadow.sourceEnemyId === DARKNESS_KING_SOURCE_ID ||
      shadow.id === DARKNESS_KING_SHADOW_ID ||
      shadow.id.startsWith(`${DARKNESS_KING_SHADOW_ID}-`)
    ) {
      const isRankK = shadow.rank === 'K';
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const darknessRig = buildDarknessKingRig();
      darknessRig.phase3SpireGroup.visible = true;
      const norm = normalizeShadowModelScale(darknessRig.root, targetHeight, 0.02);

      let rankKExtra: RankKVisualExtra | undefined;
      if (isRankK) {
        darknessRig.auraLight.intensity = 2.0;
        darknessRig.auraLight.distance = 13;
        darknessRig.eyeLight.intensity = 1.6;
        darknessRig.eyeLight.distance = 7.0;

        const extraGeos: THREE.BufferGeometry[] = [];
        const extraMats: THREE.Material[] = [];

        const haloGroup = new THREE.Group();
        haloGroup.position.set(0, 0.48, -0.45);
        const haloRingGeo = new THREE.TorusGeometry(0.95, 0.055, 10, 32);
        const haloGoldMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        extraGeos.push(haloRingGeo);
        extraMats.push(haloGoldMat);
        haloGroup.add(new THREE.Mesh(haloRingGeo, haloGoldMat));

        const haloInnerGeo = new THREE.TorusGeometry(0.68, 0.036, 8, 24);
        const haloCrimsonMat = new THREE.MeshBasicMaterial({
          color: 0xff2a6d,
          transparent: true,
          opacity: 0.86,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        extraGeos.push(haloInnerGeo);
        extraMats.push(haloCrimsonMat);
        haloGroup.add(new THREE.Mesh(haloInnerGeo, haloCrimsonMat));

        const spikeGeo = new THREE.ConeGeometry(0.08, 0.34, 5);
        extraGeos.push(spikeGeo);
        for (let si = 0; si < 8; si++) {
          const ang = (si / 8) * Math.PI * 2;
          const sp = new THREE.Mesh(spikeGeo, si % 2 === 0 ? haloGoldMat : haloCrimsonMat);
          sp.position.set(Math.cos(ang) * 1.12, Math.sin(ang) * 1.12, 0);
          sp.rotation.z = ang - Math.PI / 2;
          haloGroup.add(sp);
        }
        darknessRig.headGroup.add(haloGroup);

        const outerSealGeo = new THREE.RingGeometry(0.76, 0.94, 36);
        outerSealGeo.rotateX(-Math.PI / 2);
        const outerSealMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const groundSealOuter = new THREE.Mesh(outerSealGeo, outerSealMat);
        groundSealOuter.position.y = 0.05;
        root.add(groundSealOuter);

        const innerSealGeo = new THREE.RingGeometry(0.48, 0.64, 6);
        innerSealGeo.rotateX(-Math.PI / 2);
        const innerSealMat = new THREE.MeshBasicMaterial({
          color: 0xff2a6d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        });
        const groundSealInner = new THREE.Mesh(innerSealGeo, innerSealMat);
        groundSealInner.position.y = 0.065;
        root.add(groundSealInner);
        extraGeos.push(outerSealGeo, innerSealGeo);
        extraMats.push(outerSealMat, innerSealMat);

        const shardGeo = new THREE.OctahedronGeometry(0.08, 0);
        const shardMatGold = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const shardMatCrimson = new THREE.MeshBasicMaterial({
          color: 0xff2a6d,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        extraGeos.push(shardGeo);
        extraMats.push(shardMatGold, shardMatCrimson);
        const orbitShards: THREE.Mesh[] = [];
        for (let oi = 0; oi < 6; oi++) {
          const shard = new THREE.Mesh(shardGeo, oi % 2 === 0 ? shardMatGold : shardMatCrimson);
          shard.scale.set(0.75, 1.75, 0.75);
          shard.position.set(Math.cos((oi / 6) * Math.PI * 2) * 0.78, 1.05, Math.sin((oi / 6) * Math.PI * 2) * 0.78);
          root.add(shard);
          orbitShards.push(shard);
        }

        rankKExtra = {
          haloGroup,
          groundSealInner,
          groundSealOuter,
          orbitShards,
          fadeMats: extraMats,
          dispose: () => {
            for (const g of extraGeos) g.dispose();
            for (const m of extraMats) m.dispose();
          },
        };
      }

      root.add(darknessRig.root);
      // Apply Solo Leveling palette across both darknessRig and rankKExtra seals/halos/shards
      const style = this.applySoloLevelingShadowPalette(root);
      const fadeEntries = this.captureFadeEntries(darknessRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: darknessRig.root,
        leftArm: darknessRig.leftShoulder,
        rightArm: darknessRig.rightShoulder,
        leftLeg: darknessRig.leftHip,
        rightLeg: darknessRig.rightHip,
        darknessRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        rankKExtra,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.35,
        attackCounter: 0,
        swingTimer: 0,
        emergeTimer: 0.48,
        dismissTimer: 0,
        inArena,
      };
    }

    const isCitadelHumanoidBoss =
      shadow.sourceEnemyId === 'citadel-boss-10' ||
      shadow.sourceEnemyId === 'citadel-boss-20';
    const isBoss =
      !isCitadelHumanoidBoss &&
      (shadow.isBossShadow ||
        shadow.id === VARKON_SHADOW_ID ||
        shadow.id.startsWith(`${VARKON_SHADOW_ID}-`) ||
        shadow.sourceEnemyId === VARKON_BOSS_SOURCE_ID);

    // Dedicated Founding Titan rig for VARKON / Citadel Floor 40 Boss in Solo Leveling palette
    if (isBoss) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const foundingRig = buildFoundingTitanShadowRig(shadow.accentHex);
      const style = this.applySoloLevelingShadowPalette(foundingRig.root);
      const norm = normalizeShadowModelScale(foundingRig.root, targetHeight, 0.02);
      root.add(foundingRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: foundingRig.root,
        leftArm: foundingRig.leftShoulder,
        rightArm: foundingRig.rightShoulder,
        leftLeg: foundingRig.leftHip,
        rightLeg: foundingRig.rightHip,
        foundingRig,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.35,
        swingTimer: 0,
        emergeTimer: 0.48,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated Armored Stone Giant Shadow Rig in Solo Leveling palette
    const giantVariant: 'main' | 'small' | null =
      shadow.id === GIANT_MAIN_SHADOW_ID || shadow.sourceEnemyId === GIANT_MAIN_SOURCE_ID
        ? 'main'
        : shadow.id === GIANT_SMALL_SHADOW_ID || shadow.sourceEnemyId === GIANT_SMALL_SOURCE_ID
          ? 'small'
          : null;

    if (giantVariant) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const gRig = buildArmoredGiantRig(giantVariant, giantVariant === 'main' ? 1.0 : 0.56);
      const style = this.applySoloLevelingShadowPalette(gRig.root);
      const norm = normalizeShadowModelScale(gRig.root, targetHeight, 0.018);
      const fadeEntries = this.captureFadeEntries(gRig.root);
      root.add(gRig.root);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot: gRig.root,
        leftArm: gRig.leftShoulder,
        rightArm: gRig.rightShoulder,
        leftLeg: gRig.leftHip,
        rightLeg: gRig.rightHip,
        giantRig: gRig,
        fadeEntries,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0.35,
        swingTimer: 0,
        emergeTimer: 0.46,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated S-Rank Abyss Dragon Knight Rig (Azrael) in unified Solo Leveling palette
    if (shadow.id === STARTER_S_SHADOW_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const sCrimsonMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: 0x9f7aea,
          emissive: 0x7c3aed,
          emissiveIntensity: 1.25,
          roughness: 0.22,
          toneMapped: false,
        }),
      );
      const sBladeMat = this.regMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x1e222e,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.95,
          normalMap: this.textures?.metalBrushedNormal ?? null,
          normalScale: new THREE.Vector2(0.35, 0.35),
          roughnessMap: this.textures?.metalBrushedRoughness ?? null,
          metalness: 0.9,
          roughness: 0.18,
          clearcoat: 0.45,
          clearcoatRoughness: 0.15,
          envMapIntensity: 1.55,
        }),
      );
      const sObsidianArmor = this.regMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x151822,
          emissive: 0x1a132c,
          emissiveIntensity: 0.26,
          normalMap: this.textures?.metalBrushedNormal ?? null,
          normalScale: new THREE.Vector2(0.48, 0.48),
          roughnessMap: this.textures?.metalBrushedRoughness ?? null,
          metalness: 0.76,
          roughness: 0.3,
          clearcoat: 0.28,
          clearcoatRoughness: 0.28,
          envMapIntensity: 1.38,
        }),
      );

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const legGeo = this.regGeo(new THREE.BoxGeometry(0.16, 0.78, 0.18));
      const buildSLeg = (xOff: number) => {
        const leg = new THREE.Group();
        leg.position.set(xOff, 0.82, 0);
        const shin = new THREE.Mesh(legGeo, sObsidianArmor);
        shin.position.y = -0.39;
        shin.castShadow = true;
        const knee = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.085, 0)), sCrimsonMat);
        knee.position.set(0, -0.25, 0.08);
        leg.add(shin, knee);
        return leg;
      };
      const leftLeg = buildSLeg(-0.14);
      const rightLeg = buildSLeg(0.14);

      const torso = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.72, 8)),
        sObsidianArmor,
      );
      torso.position.y = 1.18;
      torso.scale.set(1.15, 1, 0.78);
      torso.castShadow = true;

      const core = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.11, 0)), sCrimsonMat);
      core.position.set(0, 1.24, 0.19);

      const capeGroup = new THREE.Group();
      capeGroup.position.set(0, 1.48, -0.15);
      const mainCape = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.62, 1.12, 0.045)),
        sObsidianArmor,
      );
      mainCape.position.set(0, -0.56, -0.05);
      mainCape.rotation.x = 0.16;
      const capeTrim = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.66, 0.08, 0.055)),
        sCrimsonMat,
      );
      capeTrim.position.set(0, -1.1, -0.13);
      capeGroup.add(mainCape, capeTrim);

      const runeOrbitGroup = new THREE.Group();
      runeOrbitGroup.position.y = 1.22;
      const runeGeo = this.regGeo(new THREE.OctahedronGeometry(0.075, 0));
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const ang = (rIdx / 3) * Math.PI * 2;
        const rMesh = new THREE.Mesh(runeGeo, sCrimsonMat);
        rMesh.position.set(Math.cos(ang) * 0.68, 0, Math.sin(ang) * 0.68);
        runeOrbitGroup.add(rMesh);
      }

      const helm = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.28, 0.3, 0.3)), sObsidianArmor);
      helm.position.set(0, 1.72, 0.02);
      const visor = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.2, 0.045, 0.05)), sCrimsonMat);
      visor.position.set(0, 1.73, 0.165);
      const hornGeo = this.regGeo(new THREE.ConeGeometry(0.055, 0.38, 6));
      const hornL = new THREE.Mesh(hornGeo, sCrimsonMat);
      hornL.position.set(-0.14, 1.94, -0.04);
      hornL.rotation.set(-0.35, 0, 0.42);
      const hornR = new THREE.Mesh(hornGeo, sCrimsonMat);
      hornR.position.set(0.14, 1.94, -0.04);
      hornR.rotation.set(-0.35, 0, -0.42);

      const buildSArm = (xOff: number) => {
        const arm = new THREE.Group();
        arm.position.set(xOff, 1.48, 0);
        const pauldron = new THREE.Mesh(
          this.regGeo(new THREE.ConeGeometry(0.16, 0.3, 6)),
          sObsidianArmor,
        );
        pauldron.position.set(Math.sign(xOff) * 0.06, 0.06, 0);
        pauldron.rotation.z = -Math.sign(xOff) * 0.55;
        const limb = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.14, 0.6, 0.15)), sObsidianArmor);
        limb.position.y = -0.3;
        const scytheBlade = new THREE.Mesh(
          this.regGeo(new THREE.BoxGeometry(0.05, 0.96, 0.12)),
          sBladeMat,
        );
        scytheBlade.position.set(0, -0.58, 0.44);
        scytheBlade.rotation.x = Math.PI * 0.44;
        arm.add(pauldron, limb, scytheBlade);
        return arm;
      };
      const leftArm = buildSArm(-0.37);
      const rightArm = buildSArm(0.37);

      bodyPivot.add(
        leftLeg,
        rightLeg,
        torso,
        core,
        capeGroup,
        runeOrbitGroup,
        helm,
        visor,
        hornL,
        hornR,
        leftArm,
        rightArm,
      );
      const norm = normalizeShadowModelScale(bodyPivot, targetHeight, 0.015);
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
      this.root.add(root);

      const initialHp = Math.min(shadow.maxHp, shadow.hp ?? shadow.maxHp);
      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        sCombatExtra: {
          capeGroup,
          runeOrbitGroup,
          coreMat: sCrimsonMat,
          bladeMat: sBladeMat,
          currentHp: initialHp,
          dodgeCooldown: 0.4,
          dodgeTimer: 0,
          dodgeDirX: 1,
          dodgeDirZ: 0,
          comboIndex: 0,
          strafeDir: 1,
          strafeSwitchTimer: 2.2,
          recoverTimer: initialHp <= 0 ? 4.0 : 0,
          repositionBurstTimer: 0,
        },
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: 0,
        attackCooldown: 0.35,
        swingTimer: 0,
        emergeTimer: 0.45,
        dismissTimer: 0,
        inArena,
      };
    }

    // Dedicated Normal-Rank Rescue Support Shadow (Umbra Wing — Hovering Raven Spirit + Huge Winged Rescue Creature)
    if (shadow.id === STARTER_SUPPORT_SHADOW_ID) {
      const root = new THREE.Group();
      root.position.copy(spawnPos);

      const eyeMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: 0xa78bfa,
          emissive: 0x7c3aed,
          emissiveIntensity: 1.25,
          roughness: 0.18,
          toneMapped: false,
        }),
      );
      const wingFeatherMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: 0x161923,
          emissive: 0x1e1435,
          emissiveIntensity: 0.32,
          roughness: 0.5,
          metalness: 0.32,
          side: THREE.DoubleSide,
        }),
      );

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      // 1. Compact Normal Form (agile hooded dark shadow bird-spirit hovering near player)
      const normalGroup = new THREE.Group();
      const sTorso = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.22, 0.72, 8)),
        this.obsidianMat,
      );
      sTorso.position.y = 1.25;
      const sHood = new THREE.Mesh(
        this.regGeo(new THREE.SphereGeometry(0.16, 10, 8)),
        this.darkArmorMat,
      );
      sHood.position.set(0, 1.66, 0.03);
      const sEyeL = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.04, 0.025, 0.03)), eyeMat);
      sEyeL.position.set(-0.05, 1.67, 0.17);
      const sEyeR = sEyeL.clone();
      sEyeR.position.x = 0.05;
      const smallWingGeo = this.regGeo(new THREE.BoxGeometry(0.55, 0.04, 0.24));
      const smallWingL = new THREE.Mesh(smallWingGeo, wingFeatherMat);
      smallWingL.position.set(-0.34, 1.45, -0.08);
      smallWingL.rotation.set(0.25, 0, -0.35);
      const smallWingR = new THREE.Mesh(smallWingGeo, wingFeatherMat);
      smallWingR.position.set(0.34, 1.45, -0.08);
      smallWingR.rotation.set(0.25, 0, 0.35);
      normalGroup.add(sTorso, sHood, sEyeL, sEyeR, smallWingL, smallWingR);
      normalGroup.scale.setScalar(targetHeight / 1.82);
      bodyPivot.add(normalGroup);

      // 2. Transformed Large Dark Flying Rescue Creature (5.4m wingspan + lower talons + carryAnchor)
      const flyingGroup = new THREE.Group();
      flyingGroup.visible = false;

      const fBody = new THREE.Mesh(
        this.regGeo(new THREE.CapsuleGeometry(0.42, 1.45, 8, 12)),
        this.obsidianMat,
      );
      fBody.rotation.x = Math.PI * 0.5;
      fBody.castShadow = true;
      flyingGroup.add(fBody);

      const fChestPlate = new THREE.Mesh(
        this.regGeo(new THREE.OctahedronGeometry(0.36, 0)),
        this.purpleGlowMat,
      );
      fChestPlate.scale.set(1.1, 0.72, 1.4);
      fChestPlate.position.set(0, -0.12, 0.42);
      flyingGroup.add(fChestPlate);

      const fNeck = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(0.2, 0.34, 0.85, 8)),
        this.obsidianMat,
      );
      fNeck.rotation.x = Math.PI * 0.35;
      fNeck.position.set(0, 0.32, 0.96);
      flyingGroup.add(fNeck);

      const fHead = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.28, 0.78, 6)),
        this.darkArmorMat,
      );
      fHead.rotation.x = Math.PI * 0.54;
      fHead.position.set(0, 0.56, 1.45);
      flyingGroup.add(fHead);

      const fEyeGeo = this.regGeo(new THREE.BoxGeometry(0.08, 0.045, 0.06));
      const fEyeL = new THREE.Mesh(fEyeGeo, eyeMat);
      fEyeL.position.set(-0.13, 0.58, 1.56);
      const fEyeR = new THREE.Mesh(fEyeGeo, eyeMat);
      fEyeR.position.set(0.13, 0.58, 1.56);
      flyingGroup.add(fEyeL, fEyeR);

      const buildFlightWing = (side: -1 | 1) => {
        const inner = new THREE.Group();
        inner.position.set(side * 0.36, 0.22, 0.22);
        const innerMesh = new THREE.Mesh(
          this.regGeo(new THREE.BoxGeometry(1.45, 0.08, 0.92)),
          wingFeatherMat,
        );
        innerMesh.position.set(side * 0.72, 0, -0.15);
        innerMesh.castShadow = true;
        const spar = new THREE.Mesh(
          this.regGeo(new THREE.BoxGeometry(1.48, 0.1, 0.14)),
          this.darkArmorMat,
        );
        spar.position.set(side * 0.74, 0.02, 0.28);
        inner.add(innerMesh, spar);

        const outer = new THREE.Group();
        outer.position.set(side * 1.42, 0, 0);
        const outerMesh = new THREE.Mesh(
          this.regGeo(new THREE.BoxGeometry(1.42, 0.06, 0.76)),
          wingFeatherMat,
        );
        outerMesh.position.set(side * 0.7, 0, -0.2);
        outerMesh.castShadow = true;
        const tipGlow = new THREE.Mesh(
          this.regGeo(new THREE.ConeGeometry(0.12, 0.45, 4)),
          eyeMat,
        );
        tipGlow.rotation.z = -side * Math.PI * 0.5;
        tipGlow.position.set(side * 1.52, 0, -0.05);
        outer.add(outerMesh, tipGlow);
        inner.add(outer);
        return { inner, outer };
      };

      const leftW = buildFlightWing(-1);
      const rightW = buildFlightWing(1);
      flyingGroup.add(leftW.inner, rightW.inner);

      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.02, -0.92);
      const tailMesh = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.24, 1.55, 6)),
        wingFeatherMat,
      );
      tailMesh.rotation.x = -Math.PI * 0.5;
      tailMesh.position.z = -0.75;
      tailGroup.add(tailMesh);
      flyingGroup.add(tailGroup);

      const buildTalon = (xOff: number) => {
        const t = new THREE.Group();
        t.position.set(xOff, -0.34, 0.08);
        const leg = new THREE.Mesh(
          this.regGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.65, 6)),
          this.darkArmorMat,
        );
        leg.position.y = -0.32;
        const claw = new THREE.Mesh(
          this.regGeo(new THREE.ConeGeometry(0.1, 0.28, 5)),
          eyeMat,
        );
        claw.position.set(0, -0.68, 0.08);
        claw.rotation.x = 0.6;
        t.add(leg, claw);
        return t;
      };
      const talonLeft = buildTalon(-0.28);
      const talonRight = buildTalon(0.28);
      flyingGroup.add(talonLeft, talonRight);

      const carryAnchor = new THREE.Object3D();
      carryAnchor.position.set(0, -1.62, 0.05);
      flyingGroup.add(carryAnchor);

      bodyPivot.add(flyingGroup);
      const style = this.applySoloLevelingShadowPalette(bodyPivot, { cloneMaterials: true });
      const { auraRing, shadowAura } = this.createSubtleShadowAura(root, 0.62, targetHeight, shadow.rank);
      this.root.add(root);

      const dummyArmL = new THREE.Group();
      const dummyArmR = new THREE.Group();
      const dummyLegL = new THREE.Group();
      const dummyLegR = new THREE.Group();

      return {
        shadowId: shadow.id,
        data: { ...shadow },
        root,
        bodyPivot,
        leftArm: dummyArmL,
        rightArm: dummyArmR,
        leftLeg: dummyLegL,
        rightLeg: dummyLegR,
        rescueRig: {
          normalGroup,
          flyingGroup,
          wingLeftInner: leftW.inner,
          wingLeftOuter: leftW.outer,
          wingRightInner: rightW.inner,
          wingRightOuter: rightW.outer,
          tailGroup,
          talonLeft,
          talonRight,
          carryAnchor,
          eyeMat,
          flapPhase: 0,
        },
        clonedMaterialsForDispose: style.clonedMaterials,
        extraTexturesForDispose: style.extraTextures,
        shadowAura,
        auraRing,
        position: spawnPos.clone(),
        yaw: 0,
        walkPhase: 0,
        attackCooldown: 0.5,
        swingTimer: 0,
        emergeTimer: 0.35,
        dismissTimer: 0,
        inArena,
      };
    }

    // Standard & Future City Enemies (enemy-bab-1, enemy-hama-1, enemy-modern-1, enemy-citadel-1, and any enemy-*)
    // Preserves 3D sculpted warrior details (face, beard, helm, crest, armor, shield & sword) in Solo Leveling palette
    const root = new THREE.Group();
    root.position.copy(spawnPos);

    const enemyVisualRig = createEnemyVisualRig(shadow.sourceEnemyId, this.textures);
    const style = this.applySoloLevelingShadowPalette(enemyVisualRig.root);
    const norm = normalizeShadowModelScale(enemyVisualRig.root, targetHeight, 0.015);
    const fadeEntries = this.captureFadeEntries(enemyVisualRig.root);
    root.add(enemyVisualRig.root);
    const { auraRing, shadowAura } = this.createSubtleShadowAura(root, norm.radius, norm.height, shadow.rank);
    this.root.add(root);

    return {
      shadowId: shadow.id,
      data: { ...shadow },
      root,
      bodyPivot: enemyVisualRig.bodyPivot,
      leftArm: enemyVisualRig.leftArm,
      rightArm: enemyVisualRig.rightArm,
      leftLeg: enemyVisualRig.leftLeg,
      rightLeg: enemyVisualRig.rightLeg,
      enemyVisualRig,
      fadeEntries,
      extraTexturesForDispose: style.extraTextures,
      shadowAura,
      auraRing,
      position: spawnPos.clone(),
      yaw: 0,
      walkPhase: Math.random() * Math.PI * 2,
      attackCooldown: 0.4,
      swingTimer: 0,
      emergeTimer: 0.44,
      dismissTimer: 0,
      inArena,
    };
  }

  private rebuildSummonedRigs(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
    stagger = false,
  ): void {
    // Keep existing rigs that are still summoned to prevent re-spawning duplicates!
    this.pendingSpawnQueue.length = 0;
    const desiredSet = new Set(this.summonedIds);
    for (let i = this.summonedRigs.length - 1; i >= 0; i--) {
      if (!desiredSet.has(this.summonedRigs[i].shadowId)) {
        this.disposeRigResources(this.summonedRigs[i]);
        this.summonedRigs.splice(i, 1);
      } else {
        const updated = this.ownedShadows.find((s) => s.id === this.summonedRigs[i].shadowId);
        if (updated) {
          this.summonedRigs[i].data = { ...updated };
        }
      }
    }

    const activeIds = new Set(this.summonedRigs.map((r) => r.shadowId));
    const missing: Array<{ shadowId: string; index: number; data: ShadowCompanion }> = [];
    for (let i = 0; i < this.summonedIds.length; i++) {
      const id = this.summonedIds[i];
      if (activeIds.has(id)) continue;
      const data = this.ownedShadows.find((s) => s.id === id);
      if (!data) continue;
      missing.push({ shadowId: id, index: i, data });
    }

    if (missing.length === 0) return;

    const total = this.summonedIds.length;
    if (!stagger || missing.length <= 1) {
      for (const item of missing) {
        const off = computeShadowFormationOffset(item.index, total, playerRotY);
        const spawn = new THREE.Vector3(playerPos.x + off.x, playerPos.y, playerPos.z + off.z);
        this.summonedRigs.push(this.buildShadowRig(item.data, spawn, inBossArena));
      }
      this.registryDirty = true;
      return;
    }

    // Build only the primary/equipped shadow rig synchronously on Spawn so the player sees it
    // immediately without frame hitching, and stagger companion rigs 1 per frame cleanly.
    let immediateIdx = missing.findIndex((m) => m.shadowId === this.equippedShadowId);
    if (immediateIdx < 0) immediateIdx = 0;
    const immediateItem = missing[immediateIdx];
    const off0 = computeShadowFormationOffset(immediateItem.index, total, playerRotY);
    const spawn0 = new THREE.Vector3(playerPos.x + off0.x, playerPos.y, playerPos.z + off0.z);
    this.summonedRigs.push(this.buildShadowRig(immediateItem.data, spawn0, inBossArena));
    this.registryDirty = true;

    for (let k = 0; k < missing.length; k++) {
      if (k === immediateIdx) continue;
      const item = missing[k];
      this.pendingSpawnQueue.push({
        shadowId: item.shadowId,
        index: item.index,
        total,
        inBossArena,
        playerRotY,
      });
    }
  }

  private repositionRigsNearPlayer(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    playerRotY = 0,
  ): void {
    const total = this.summonedRigs.length;
    for (let i = 0; i < total; i++) {
      const rig = this.summonedRigs[i];
      const off = computeShadowFormationOffset(i, total, playerRotY);
      rig.position.set(playerPos.x + off.x, playerPos.y, playerPos.z + off.z);
      rig.yaw = playerRotY;
      rig.inArena = inBossArena;
      rig.root.position.copy(rig.position);
      rig.root.rotation.y = rig.yaw;
    }
  }

  public update(delta: number, elapsed: number, hooks: ShadowCombatHooks): void {
    const dt = Math.min(delta, 0.05);

    if (this.pendingSpawnQueue.length > 0) {
      const nextItem = this.pendingSpawnQueue.shift();
      if (
        nextItem &&
        this.summonedIds.includes(nextItem.shadowId) &&
        !this.summonedRigs.some((r) => r.shadowId === nextItem.shadowId)
      ) {
        const data = this.ownedShadows.find((s) => s.id === nextItem.shadowId);
        if (data) {
          const off = computeShadowFormationOffset(
            nextItem.index,
            Math.max(1, this.summonedIds.length),
            nextItem.playerRotY,
          );
          const spawn = new THREE.Vector3(
            hooks.playerPos.x + off.x,
            hooks.playerPos.y,
            hooks.playerPos.z + off.z,
          );
          this.summonedRigs.push(
            this.buildShadowRig(data, spawn, hooks.inBossArena || nextItem.inBossArena),
          );
          this.registryDirty = true;
        }
      }
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer <= 0) {
        this.lastFeedback = null;
      }
    }

    // 1. Animate and expire active shadow remnants
    for (let i = this.remnants.length - 1; i >= 0; i--) {
      const r = this.remnants[i];
      r.lifeRemaining -= dt;
      if (r.lifeRemaining <= 0) {
        this.root.remove(r.group);
        this.remnants.splice(i, 1);
        continue;
      }
      const playerInAnyArena =
        hooks.inBossArena ||
        Boolean(hooks.inSecondBossWorld) ||
        Boolean(hooks.inAstralDimension) ||
        Boolean(hooks.inRagnaArena) ||
        Boolean(hooks.inItachiArena) ||
        Boolean(hooks.inMuzanTunnel) ||
        Boolean(hooks.inKPlusGateArena);
      r.group.visible =
        r.inBossArena === playerInAnyArena &&
        !hooks.inRandomGateWorld &&
        !hooks.inGojoVoidDomain &&
        Math.abs(r.position.y - hooks.playerPos.y) <= 18;
      if (!r.group.visible) continue;

      r.outerRing.rotation.z += dt * 1.35;
      r.innerRing.rotation.z -= dt * 2.1;
      r.coreMesh.rotation.y += dt * 2.4;
      r.coreMesh.position.y =
        (r.template.isBossShadow ? 1.25 : 0.78) + Math.sin(elapsed * 3.1 + i) * 0.14;
      const scaleMult = r.template.isBossShadow ? 1.75 : 1.0;

      for (let m = 0; m < r.plumes.length; m++) {
        const ang = r.moteAngles[m] + elapsed * 1.9;
        const rise = ((elapsed * 1.15 + m * 0.37) % 1.0);
        r.plumes[m].position.set(
          Math.cos(ang) * (0.48 + (1 - rise) * 0.18) * scaleMult,
          (0.18 + rise * 1.45) * (r.template.isBossShadow ? 1.3 : 1.0),
          Math.sin(ang) * (0.48 + (1 - rise) * 0.18) * scaleMult,
        );
        r.plumes[m].scale.setScalar(1.15 - rise * 0.6);
      }
    }

    // 1b. Animate dismissing rigs sinking & fading cleanly before disposal
    for (let i = this.dismissingRigs.length - 1; i >= 0; i--) {
      const d = this.dismissingRigs[i];
      d.dismissTimer -= dt;
      if (d.dismissTimer <= 0) {
        this.disposeRigResources(d);
        this.dismissingRigs.splice(i, 1);
        continue;
      }
      const fadeRatio = THREE.MathUtils.clamp(d.dismissTimer / 0.42, 0, 1);
      d.root.scale.setScalar(0.35 + fadeRatio * 0.65);
      d.root.position.y = d.position.y - (1 - fadeRatio) * 1.1;
      d.auraRing.rotation.z -= dt * 4.5;
      this.setBossRigFade(d, fadeRatio);
    }

    // 1c. Advance Shared Boss Summoning Cinematic Sequence (Founding Titan, Darkness King, & War Bosses)
    if (this.foundingSummonActive) {
      this.foundingSummonElapsed += dt;
      const st = this.foundingSummonElapsed;
      const spawn = this.foundingSummonSpawnPos;
      const summonMeta = this.getActiveSummonMeta();
      const isDk = Boolean(summonMeta?.isDarknessKing);
      const isDkK = Boolean(summonMeta?.isDarknessKing && summonMeta?.isRankK);

      this.summonSealGroup.position.set(spawn.x, spawn.y + 0.05, spawn.z);
      this.summonSealOuterRing.rotation.z += dt * (st >= 2.35 ? 3.8 : 1.5);
      this.summonSealInnerRing.rotation.z -= dt * (st >= 2.35 ? 5.2 : 2.3);

      if (!this.summonFiredCommand) {
        this.summonFiredCommand = true;
        hooks.onFoundingSummonCommand?.(summonMeta);
      }
      if (st >= 1.15 && !this.summonFiredTendrils) {
        this.summonFiredTendrils = true;
        hooks.combatVfx.spawnFoundingSummonTendrils(this.foundingSummonPlayerPos, 1.35, 0.85);
        hooks.combatVfx.spawnFoundingSummonTendrils(spawn, 2.1, 1.15);
      }
      if (st >= 1.85 && !this.summonFiredRingSweep) {
        this.summonFiredRingSweep = true;
        hooks.combatVfx.spawnFoundingSummonTendrils(spawn, 2.35, 1.35);
        hooks.combatVfx.spawnFoundingSummonVortex(spawn, 0.8);
      }
      if (st >= 2.35 && !this.summonFiredVortex) {
        this.summonFiredVortex = true;
        this.summonVortexPulseTimer = 0.28;
        hooks.onFoundingSummonVortex?.(summonMeta);
        hooks.combatVfx.spawnFoundingSummonVortex(spawn, 1.35);
        if (isDk) {
          hooks.combatVfx.spawnBossShockwave(spawn, isDkK ? 0xfacc15 : 0xa855f7, 4.5);
        }
      }
      if (st >= 2.35 && st < FOUNDING_SUMMON_RISE_AT) {
        this.summonVortexPulseTimer -= dt;
        if (this.summonVortexPulseTimer <= 0) {
          this.summonVortexPulseTimer = 0.3;
          hooks.combatVfx.spawnFoundingSummonVortex(spawn, 1.05);
        }
      }
      if (st >= FOUNDING_SUMMON_RISE_AT && !this.summonFiredRise) {
        this.summonFiredRise = true;
        hooks.onFoundingSummonRise?.(summonMeta);
        hooks.combatVfx.spawnFoundingSummonTendrils(spawn, 2.5, 1.55);
        hooks.combatVfx.spawnFoundingEntrancePillar(spawn, 1.25);
        if (isDk) {
          hooks.combatVfx.spawnBossShockwave(spawn, isDkK ? 0xff2a6d : 0x9333ea, 6.2);
        }
      }
      if (st >= FOUNDING_SUMMON_SCREAM_AT && !this.summonFiredScream) {
        this.summonFiredScream = true;
        hooks.onFoundingSummonScream?.(this.foundingSummonSeqId, summonMeta);
        hooks.combatVfx.spawnFoundingSummonScreamShockwave(spawn);
        hooks.combatVfx.spawnFoundingEntrancePillar(spawn, 1.45);
        if (isDk) {
          hooks.combatVfx.spawnBossShockwave(spawn, isDkK ? 0xfacc15 : 0xc084fc, 8.0);
        }
      }
      if (st >= FOUNDING_SUMMON_SETTLE_AT && !this.summonFiredImpact) {
        this.summonFiredImpact = true;
        hooks.onFoundingSummonImpact?.(summonMeta);
      }

      // Dynamic seal & lighting envelope
      const sealScale = st < 1.85
        ? THREE.MathUtils.lerp(0.35, 1.05, Math.min(1, st / 1.85))
        : st < FOUNDING_SUMMON_SETTLE_AT
          ? 1.15 + Math.sin(st * 12) * 0.05
          : THREE.MathUtils.lerp(1.15, 0.85, (st - FOUNDING_SUMMON_SETTLE_AT) / (FOUNDING_SUMMON_DURATION - FOUNDING_SUMMON_SETTLE_AT));
      this.summonSealGroup.scale.setScalar(sealScale);
      const sealAlpha = st < 0.6
        ? st / 0.6
        : st >= FOUNDING_SUMMON_SETTLE_AT
          ? Math.max(0, 1 - (st - FOUNDING_SUMMON_SETTLE_AT) / (FOUNDING_SUMMON_DURATION - FOUNDING_SUMMON_SETTLE_AT))
          : 1.0;
      this.summonSealOuterMat.opacity = 0.85 * sealAlpha;
      this.summonSealInnerMat.opacity = 0.82 * sealAlpha;

      const lightIntensity =
        st < 1.15
          ? (st / 1.15) * 1.8
          : st < 2.35
            ? 2.2
            : st < FOUNDING_SUMMON_RISE_AT
              ? 3.8 + Math.sin(st * 28) * 1.1
              : st < FOUNDING_SUMMON_SETTLE_AT
                ? 5.6 + Math.sin(st * 18) * 0.8
                : Math.max(0, 5.6 * (1 - (st - FOUNDING_SUMMON_SETTLE_AT) / (FOUNDING_SUMMON_DURATION - FOUNDING_SUMMON_SETTLE_AT)));
      this.summonStageLight.intensity = lightIntensity;
      this.summonStageLight.visible = lightIntensity > 0.01;
      if (isDk) {
        this.summonStageLight.color.setHex(
          st >= FOUNDING_SUMMON_SCREAM_AT
            ? (isDkK ? 0xfacc15 : 0xc084fc)
            : (isDkK ? 0xff2a6d : 0x7e22ce),
        );
      } else {
        this.summonStageLight.color.setHex(st >= FOUNDING_SUMMON_SCREAM_AT ? 0x93c5fd : 0x7c3aed);
      }

      if (st >= FOUNDING_SUMMON_DURATION) {
        const activeRig = this.summonedRigs.find((r) => r.shadowId === this.activeFoundingSummonShadowId);
        if (activeRig) {
          activeRig.root.visible = true;
          activeRig.root.scale.setScalar(1);
          this.setBossRigFade(activeRig, 1);
        }
        this.foundingSummonActive = false;
        this.activeFoundingSummonShadowId = null;
        this.summonSealGroup.visible = false;
        this.summonStageLight.intensity = 0;
        this.summonStageLight.visible = false;
        hooks.onFoundingSummonComplete?.(summonMeta);
      }
    }

    // 1d. Advance Founding Titan Post-Defeat Shadow Extraction Sequence ("ARISE" -> Vortex -> Rise -> Notification)
    if (this.foundingExtractionActive) {
      this.foundingExtractionElapsed += dt;
      const et = this.foundingExtractionElapsed;
      const spawn = this.foundingExtractionSpawnPos;

      this.summonSealGroup.position.set(spawn.x, spawn.y + 0.05, spawn.z);
      this.summonSealOuterRing.rotation.z += dt * (et >= FOUNDING_EXTRACT_VORTEX_AT ? 4.4 : 1.8);
      this.summonSealInnerRing.rotation.z -= dt * (et >= FOUNDING_EXTRACT_VORTEX_AT ? 5.8 : 2.6);

      if (!this.extractFiredCommand) {
        this.extractFiredCommand = true;
        hooks.onFoundingSummonCommand?.();
        hooks.combatVfx.spawnFoundingExtractionTendrils(this.foundingExtractionPlayerPos, 1.55, 0.9);
        hooks.combatVfx.spawnFoundingExtractionTendrils(spawn, 2.4, 1.2);
      }
      if (et >= 0.65 && !this.extractFiredTendrils) {
        this.extractFiredTendrils = true;
        hooks.combatVfx.spawnFoundingExtractionTendrils(spawn, 2.7, 1.45);
      }
      if (et >= FOUNDING_EXTRACT_VORTEX_AT && !this.extractFiredVortex) {
        this.extractFiredVortex = true;
        this.extractVortexPulseTimer = 0.25;
        hooks.onFoundingSummonVortex?.();
        hooks.combatVfx.spawnFoundingExtractionVortex(spawn, 1.4);
      }
      const isAstralExtract = this.foundingExtractionKind === 'astral-titan';
      if (et >= FOUNDING_EXTRACT_VORTEX_AT && et < FOUNDING_EXTRACT_RISE_AT) {
        this.extractVortexPulseTimer -= dt;
        if (this.extractVortexPulseTimer <= 0) {
          this.extractVortexPulseTimer = 0.28;
          hooks.combatVfx.spawnFoundingExtractionVortex(spawn, 1.25);
        }
        // Sink/dissolve fallen physical Founding Titan smoothly into the shadow extraction vortex
        if (!isAstralExtract) {
          const sinkP = THREE.MathUtils.clamp((et - 1.75) / 1.35, 0, 1);
          hooks.onFoundingExtractionSinkProgress?.(sinkP);
        }
      }
      if (et >= FOUNDING_EXTRACT_RISE_AT && !this.extractFiredRise) {
        this.extractFiredRise = true;
        if (!isAstralExtract) {
          hooks.onFoundingExtractionSinkProgress?.(1);
        }
        hooks.onFoundingSummonRise?.();
        hooks.combatVfx.spawnFoundingExtractionTendrils(spawn, 2.8, 1.65);
        hooks.combatVfx.spawnFoundingEntrancePillar(spawn, 1.35);
      }
      if (isAstralExtract && this.astralExtractPreviewRig && et >= FOUNDING_EXTRACT_RISE_AT) {
        const riseP = THREE.MathUtils.clamp(
          (et - FOUNDING_EXTRACT_RISE_AT) / 1.35,
          0,
          1,
        );
        const eased = 1 - Math.pow(1 - riseP, 3);
        this.astralExtractPreviewRig.root.visible = true;
        this.astralExtractPreviewRig.root.position.set(
          spawn.x,
          spawn.y - 2.4 * (1 - eased),
          spawn.z,
        );
        this.astralExtractPreviewRig.setFade(Math.min(1, riseP * 1.35));
        this.astralExtractPreviewRig.setEyeBurst(0.6 + Math.sin(et * 8) * 0.25, et);
        this.astralExtractPreviewRig.animateAmbient(et, dt, 3);
      }
      if (et >= FOUNDING_EXTRACT_SCREAM_AT && !this.extractFiredScream) {
        this.extractFiredScream = true;
        // Do NOT play human/titan vocal scream for Astral Titan (strict audio rule)
        if (!isAstralExtract) {
          hooks.onFoundingSummonScream?.(this.foundingExtractionSeqId);
        }
        hooks.combatVfx.spawnFoundingSummonScreamShockwave(spawn);
        hooks.combatVfx.spawnFoundingEntrancePillar(spawn, 1.55);
        hooks.onFoundingExtractionImpact?.();
      }
      if (et >= FOUNDING_EXTRACT_NOTIFY_AT && !this.extractFiredNotify) {
        this.extractFiredNotify = true;
        hooks.onFoundingExtractionSuccessSfx?.();
      }

      const sealScale = et < FOUNDING_EXTRACT_VORTEX_AT
        ? THREE.MathUtils.lerp(0.55, 1.22, et / FOUNDING_EXTRACT_VORTEX_AT)
        : et < FOUNDING_EXTRACT_SETTLE_AT
          ? 1.32 + Math.sin(et * 14) * 0.06
          : THREE.MathUtils.lerp(
              1.32,
              0.92,
              (et - FOUNDING_EXTRACT_SETTLE_AT) / (FOUNDING_EXTRACT_DURATION - FOUNDING_EXTRACT_SETTLE_AT),
            );
      this.summonSealGroup.scale.setScalar(sealScale);

      const sealAlpha = et < 0.45
        ? et / 0.45
        : et >= FOUNDING_EXTRACT_SETTLE_AT
          ? Math.max(0, 1 - (et - FOUNDING_EXTRACT_SETTLE_AT) / (FOUNDING_EXTRACT_DURATION - FOUNDING_EXTRACT_SETTLE_AT))
          : 1.0;
      this.summonSealOuterMat.opacity = 0.92 * sealAlpha;
      this.summonSealInnerMat.opacity = 0.85 * sealAlpha;

      const lightIntensity =
        et < FOUNDING_EXTRACT_VORTEX_AT
          ? 2.2
          : et < FOUNDING_EXTRACT_RISE_AT
            ? 4.6 + Math.sin(et * 30) * 1.2
            : et < FOUNDING_EXTRACT_SETTLE_AT
              ? 6.4 + Math.sin(et * 20) * 0.9
              : Math.max(0, 6.4 * (1 - (et - FOUNDING_EXTRACT_SETTLE_AT) / (FOUNDING_EXTRACT_DURATION - FOUNDING_EXTRACT_SETTLE_AT)));
      this.summonStageLight.intensity = lightIntensity;
      this.summonStageLight.visible = lightIntensity > 0.01;
      this.summonStageLight.color.setHex(
        isAstralExtract
          ? et >= FOUNDING_EXTRACT_RISE_AT
            ? 0xc084fc
            : 0xf43f5e
          : et >= FOUNDING_EXTRACT_RISE_AT
            ? 0x38bdf8
            : 0x0ea5e9,
      );

      if (et >= FOUNDING_EXTRACT_DURATION) {
        this.foundingExtractionActive = false;
        this.summonSealGroup.visible = false;
        this.summonStageLight.intensity = 0;
        this.summonStageLight.visible = false;

        if (isAstralExtract) {
          this.disposeAstralExtractPreview();
          const committed = this.pendingAstralShadow;
          this.pendingAstralShadow = null;
          this.foundingExtractionKind = 'varkon';
          // Add ASTRAL TITAN shadow to inventory ONLY AFTER the extraction animation completes!
          if (committed && !this.hasAstralTitanShadow()) {
            this.soldShadowIds.delete(committed.id);
            this.ownedShadows.push(committed);
            const feedback: ShadowExtractionFeedback = {
              key: this.feedbackSeq++,
              success: true,
              nameAr: committed.nameAr,
              nameEn: committed.nameEn,
              rank: committed.rank,
              rankAr: committed.rankAr,
              isBossShadow: true,
              messageAr: `أَنهَض! تمت إضافة ${committed.nameAr} إلى مخزون الظلال وحفظه بشكل دائم!`,
            };
            this.lastFeedback = feedback;
            this.feedbackTimer = 5.5;
            hooks.onAstralExtractionComplete?.(committed);
          }
        } else {
          hooks.onFoundingExtractionComplete?.();
        }
      }
    }

    // 2. Update active summoned Shadow Companions
    for (let i = 0; i < this.summonedRigs.length; i++) {
      const rig = this.summonedRigs[i];

      // Dedicated Normal-Rank Support Rescue Creature Choreography
      if (rig.rescueRig) {
        const rRig = rig.rescueRig;
        if (this.rescueOverride && this.rescueOverride.active) {
          const ov = this.rescueOverride;
          rig.inArena = hooks.inBossArena || Boolean(hooks.inSecondBossWorld);
          rig.position.copy(ov.wingWorldPos);
          rig.yaw = ov.wingYaw;
          rig.root.visible = true;
          rig.root.position.copy(ov.wingWorldPos);
          rig.root.rotation.set(0, ov.wingYaw, 0);
          rig.bodyPivot.rotation.set(ov.wingPitch, 0, ov.wingBank);

          rRig.normalGroup.visible = !ov.transformed;
          rRig.flyingGroup.visible = ov.transformed;
          rig.auraRing.visible = !ov.transformed;
          if (rig.shadowAura) {
            rig.shadowAura.group.visible = !ov.transformed;
          }
          rig.auraRing.rotation.z += dt * 3.8;

          if (ov.transformed) {
            rRig.flapPhase += dt * ov.flapSpeed;
            const flap = Math.sin(rRig.flapPhase);
            const outerLag = Math.sin(rRig.flapPhase - 0.55);
            rRig.wingLeftInner.rotation.z = flap * 0.62 - 0.08;
            rRig.wingLeftOuter.rotation.z = outerLag * 0.44;
            rRig.wingRightInner.rotation.z = -flap * 0.62 + 0.08;
            rRig.wingRightOuter.rotation.z = -outerLag * 0.44;
            rRig.tailGroup.rotation.x = Math.sin(rRig.flapPhase * 0.5) * 0.14 - 0.12;
            const gripPitch = ov.carrying ? -0.35 : 0.25;
            rRig.talonLeft.rotation.x = gripPitch;
            rRig.talonRight.rotation.x = gripPitch;
            rRig.eyeMat.emissiveIntensity = 2.8 + Math.abs(flap) * 0.7;
          } else {
            rRig.normalGroup.position.y = Math.sin(elapsed * 5.2) * 0.14;
            this.animateShadowAura(rig, elapsed, i * 0.7);
          }
          continue;
        } else {
          // Non-rescue mode: actively participate in combat when threats are present, or stay alert beside player
          rRig.normalGroup.visible = true;
          rRig.flyingGroup.visible = rig.swingTimer > 0;
          rig.auraRing.visible = true;
          if (rig.shadowAura) {
            rig.shadowAura.group.visible = true;
            this.animateShadowAura(rig, elapsed, i * 0.7);
          }
          if (rig.attackCooldown > 0) rig.attackCooldown = Math.max(0, rig.attackCooldown - dt);
          if (rig.swingTimer > 0) rig.swingTimer = Math.max(0, rig.swingTimer - dt);

          if (rig.inArena !== hooks.inBossArena && !hooks.rescueActive) {
            this.repositionRigsNearPlayer(hooks.playerPos, hooks.inBossArena);
          }

          let supportEnemy: EnemyActor | null = null;
          let supportBoss = false;
          let supportDarknessBoss = false;
          let supportSasukeBoss = false;
          let supportElementalBoss = false;
          let supportMuzanGuard = false;
          let supportAstralBoss = false;
          let supportGojoVoidTarget = false;
          let supportDarknessMinionId: string | null = null;
          let supportDarknessMinionRadius = 0.7;
          let supportGiant: GiantUnit | null = null;
          let supportWarTarget = false;

          if (hooks.inGojoVoidDomain) {
            const voidTarget = hooks.getGojoVoidTargetPos?.();
            if (voidTarget) {
              supportGojoVoidTarget = true;
              _targetTmp.copy(voidTarget);
            }
          } else if (hooks.inAstralDimension && hooks.astralTitan) {
            if (hooks.astralTitan.isFightable(true) && hooks.astralTitan.status === 'fighting') {
              supportAstralBoss = true;
              hooks.astralTitan.getCombatPosition(_targetTmp);
            }
          } else if (hooks.inSecondBossWorld && hooks.darknessKing) {
            if (hooks.darknessKing.status === 'fighting') {
              supportDarknessBoss = true;
              _targetTmp.copy(hooks.darknessKing.position);
            } else {
              const minions = hooks.darknessKing.getAliveMinions();
              let bestD = Infinity;
              for (const m of minions) {
                const dM = Math.hypot(m.position.x - rig.position.x, m.position.z - rig.position.z);
                if (dM < bestD) {
                  bestD = dM;
                  supportDarknessMinionId = m.id;
                  supportDarknessMinionRadius = 0.65;
                  _targetTmp.copy(m.position);
                }
              }
            }
          } else if (hooks.inBossArena) {
            if (hooks.firstGuardian.status === 'fighting') {
              supportBoss = true;
              _targetTmp.copy(hooks.firstGuardian.position);
            } else if (hooks.giantInvasion && hooks.giantInvasion.isCombatActive()) {
              let bestDist = Infinity;
              for (let gIdx = 0; gIdx < hooks.giantInvasion.allGiants.length; gIdx++) {
                const g = hooks.giantInvasion.allGiants[gIdx];
                if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
                const dG = Math.hypot(g.position.x - rig.position.x, g.position.z - rig.position.z);
                if (dG < bestDist) {
                  bestDist = dG;
                  supportGiant = g;
                }
              }
              if (supportGiant) _targetTmp.copy(supportGiant.position);
            }
          } else if (hooks.inRandomGateWorld) {
            const gateTarget =
              hooks.findWarTarget?.(rig.position, 28) ??
              hooks.findWarTarget?.(hooks.playerPos, 28);
            if (gateTarget) {
              supportWarTarget = true;
              _targetTmp.copy(gateTarget);
            }
          } else if (
            hooks.astralTitan &&
            hooks.astralTitan.isFightable(false) &&
            hooks.astralTitan.status === 'fighting' &&
            Math.hypot(
              hooks.playerPos.x - hooks.astralTitan.position.x,
              hooks.playerPos.z - hooks.astralTitan.position.z,
            ) < 34
          ) {
            supportAstralBoss = true;
            hooks.astralTitan.getCombatPosition(_targetTmp);
          } else if (
            hooks.sasukeBoss &&
            hooks.sasukeBoss.isAlive() &&
            hooks.sasukeBoss.getStatus() === 'fighting' &&
            hooks.sasukeBoss.isPlayerNearArena(hooks.playerPos)
          ) {
            supportSasukeBoss = true;
            hooks.sasukeBoss.getCombatPosition(_targetTmp);
          } else if (
            hooks.elementalBoss &&
            hooks.elementalBoss.isAlive() &&
            hooks.elementalBoss.getStatus() === 'fighting' &&
            hooks.elementalBoss.isPlayerNearArena(hooks.playerPos)
          ) {
            supportElementalBoss = true;
            hooks.elementalBoss.getCombatPosition(_targetTmp);
          } else if (
            hooks.muzanGuard &&
            hooks.muzanGuard.isAlive() &&
            hooks.muzanGuard.getStatus() === 'fighting' &&
            hooks.muzanGuard.isPlayerNearArena(hooks.playerPos)
          ) {
            supportMuzanGuard = true;
            hooks.muzanGuard.getCombatPosition(_targetTmp);
          } else {
            let bestDist = 15.5;
            for (let eIdx = 0; eIdx < hooks.npcs.enemies.length; eIdx++) {
              const enemy = hooks.npcs.enemies[eIdx];
              if (enemy.state === 'defeated') continue;
              const distFromPlayer = Math.hypot(
                enemy.position.x - hooks.playerPos.x,
                enemy.position.z - hooks.playerPos.z,
              );
              if (distFromPlayer > 17.5 || Math.abs(enemy.position.y - hooks.playerPos.y) > 4.0) continue;
              const distFromRig = Math.hypot(
                enemy.position.x - rig.position.x,
                enemy.position.z - rig.position.z,
              );
              if (distFromRig < bestDist) {
                bestDist = distFromRig;
                supportEnemy = enemy;
              }
            }
            if (supportEnemy) _targetTmp.copy(supportEnemy.position);
          }

          if (
            supportBoss ||
            supportDarknessBoss ||
            supportAstralBoss ||
            supportSasukeBoss ||
            supportElementalBoss ||
            supportMuzanGuard ||
            supportGojoVoidTarget ||
            supportDarknessMinionId ||
            supportGiant ||
            supportWarTarget ||
            supportEnemy
          ) {
            const dx = _targetTmp.x - rig.position.x;
            const dz = _targetTmp.z - rig.position.z;
            const distT = Math.hypot(dx, dz);
            const combatReach = supportGojoVoidTarget
              ? 2.85
              : supportAstralBoss && hooks.astralTitan
              ? hooks.astralTitan.getCombatRadius() + 2.5
              : supportDarknessBoss && hooks.darknessKing
                ? hooks.darknessKing.getCombatRadius() + 2.35
                : supportSasukeBoss && hooks.sasukeBoss
                  ? hooks.sasukeBoss.getCombatRadius() + 2.1
                  : supportElementalBoss && hooks.elementalBoss
                    ? hooks.elementalBoss.getCombatRadius() + 2.35
                    : supportMuzanGuard && hooks.muzanGuard
                      ? hooks.muzanGuard.getCombatRadius() + 2.1
                      : supportDarknessMinionId
                  ? supportDarknessMinionRadius + 1.85
                  : supportBoss
                    ? hooks.firstGuardian.getCombatRadius() + 2.35
                    : supportGiant
                      ? supportGiant.radius + 1.85
                      : supportWarTarget
                        ? 2.85
                        : 2.35;

            const desiredYaw = Math.atan2(dx, dz);
            let yDiff = desiredYaw - rig.yaw;
            while (yDiff > Math.PI) yDiff -= Math.PI * 2;
            while (yDiff < -Math.PI) yDiff += Math.PI * 2;
            rig.yaw += yDiff * (1 - Math.exp(-13 * dt));

            // Dart in to skirmish, flank orthogonally between cooldowns so Support Shadow stays mobile
            if (distT > combatReach + 0.3) {
              const approachSpd = Math.min(9.8, 6.2 + distT * 0.25);
              const nx = rig.position.x + Math.sin(rig.yaw) * approachSpd * dt;
              const nz = rig.position.z + Math.cos(rig.yaw) * approachSpd * dt;
              if (
                hooks.inGojoVoidDomain ||
                hooks.inBossArena ||
                hooks.inSecondBossWorld ||
                hooks.inAstralDimension ||
                hooks.inRandomGateWorld ||
                (!hooks.physics.isRiverWater(nx, nz, rig.position.y) &&
                  !hooks.physics.isPointBlocked(nx, nz, rig.position.y, 0.36, 1.7))
              ) {
                rig.position.x = nx;
                rig.position.z = nz;
              }
            } else {
              const len = Math.max(0.1, distT);
              const orbitSpd = rig.swingTimer > 0 ? 5.8 : 4.2;
              const side = Math.sin(elapsed * 0.9) >= 0 ? 1 : -1;
              rig.position.x += (-dz / len) * orbitSpd * side * dt;
              rig.position.z += (dx / len) * orbitSpd * side * dt;
            }

            if (distT <= combatReach + 1.1 && rig.attackCooldown <= 0) {
              rig.attackCooldown = 1.38;
              rig.swingTimer = 0.34;
              hooks.onShadowAttackSound();
              const hitDmg = Math.max(10, rig.data.attackPower);

              if (supportGojoVoidTarget && hooks.onGojoVoidTargetHit) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onGojoVoidTargetHit(hitDmg, rig.position, false, rig.data.nameAr);
              } else if (supportAstralBoss && hooks.astralTitan && hooks.astralTitan.isFightable(Boolean(hooks.inAstralDimension))) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onAstralBossHit?.(hitDmg, rig.position, rig.data.nameAr);
              } else if (supportDarknessBoss && hooks.darknessKing && hooks.darknessKing.status === 'fighting') {
                hooks.combatVfx.spawnShadowSlash(hooks.darknessKing.position, rig.yaw, false);
                hooks.onDarknessBossHit?.(hitDmg, rig.position, false, rig.data.nameAr);
              } else if (supportSasukeBoss && hooks.sasukeBoss && hooks.sasukeBoss.isAlive()) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onSasukeBossHit?.(hitDmg, rig.position, rig.data.nameAr);
              } else if (supportElementalBoss && hooks.elementalBoss && hooks.elementalBoss.isAlive()) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onElementalBossHit?.(hitDmg, rig.position, rig.data.nameAr);
              } else if (supportMuzanGuard && hooks.muzanGuard && hooks.muzanGuard.isAlive()) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onMuzanGuardHit?.(hitDmg, rig.position, rig.data.nameAr);
              } else if (supportDarknessMinionId) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onDarknessMinionHit?.(supportDarknessMinionId, hitDmg, rig.position, rig.data.nameAr);
              } else if (supportBoss && hooks.firstGuardian.status === 'fighting') {
                hooks.combatVfx.spawnShadowSlash(hooks.firstGuardian.position, rig.yaw, false);
                const res = hooks.firstGuardian.applyHit(
                  hitDmg,
                  rig.position,
                  false,
                  hooks.bossArena,
                  hooks.bossCallbacks,
                  hooks.onBossDefeatStart,
                  'other',
                );
                if (res.hitApplied) {
                  hooks.onFloatingDamage(
                    hooks.firstGuardian.position,
                    res.finalDamage,
                    rig.data.nameAr,
                    'combo',
                  );
                }
              } else if (supportGiant && hooks.giantInvasion && hooks.giantCallbacks) {
                hooks.combatVfx.spawnShadowSlash(supportGiant.position, rig.yaw, false);
                const res = hooks.giantInvasion.applyHit(
                  supportGiant.id,
                  hitDmg,
                  rig.position,
                  false,
                  hooks.bossArena,
                  hooks.giantCallbacks,
                );
                if (res.appliedDamage > 0) {
                  hooks.onFloatingDamage(
                    supportGiant.position,
                    res.appliedDamage,
                    rig.data.nameAr,
                    'combo',
                  );
                }
              } else if (supportWarTarget && hooks.onHitWarTarget) {
                hooks.combatVfx.spawnShadowSlash(_targetTmp, rig.yaw, false);
                hooks.onHitWarTarget(_targetTmp, 3.2, hitDmg, rig.position, rig.data.nameAr);
              } else if (supportEnemy && supportEnemy.state !== 'defeated') {
                hooks.combatVfx.spawnShadowSlash(supportEnemy.position, rig.yaw, false);
                const res = hooks.npcs.applyEnemyHit(
                  supportEnemy,
                  hitDmg,
                  rig.position,
                  false,
                  hooks.onEnemyDefeated,
                  (pos) => hooks.combatVfx.spawnDefeatPuff(pos),
                );
                if (res.hitApplied) {
                  hooks.onFloatingDamage(
                    supportEnemy.position,
                    res.finalDamage,
                    rig.data.nameAr,
                    'combo',
                  );
                }
              }
            }
          } else {
            const formAngle = hooks.playerRotY - Math.PI * 0.72;
            const goalX = hooks.playerPos.x + Math.sin(formAngle) * 1.95;
            const goalZ = hooks.playerPos.z + Math.cos(formAngle) * 1.95;
            const dx = goalX - rig.position.x;
            const dz = goalZ - rig.position.z;
            const d = Math.hypot(dx, dz);
            if (d > 22 || Math.abs(hooks.playerPos.y - rig.position.y) > 7) {
              rig.position.set(goalX, hooks.playerPos.y, goalZ);
            } else if (d > 0.35) {
              const spd = Math.min(8.5, 4.0 + d * 1.1);
              rig.position.x += (dx / d) * spd * dt;
              rig.position.z += (dz / d) * spd * dt;
              rig.yaw = Math.atan2(dx, dz);
            } else {
              rig.yaw = hooks.playerRotY;
            }
          }

          if (hooks.inGojoVoidDomain && hooks.gojoVoidCenter) {
            const dxV = rig.position.x - hooks.gojoVoidCenter.x;
            const dzV = rig.position.z - hooks.gojoVoidCenter.z;
            const dV = Math.hypot(dxV, dzV);
            const maxR = Math.max(2, (hooks.gojoVoidRadius ?? 18.5) - 1.4);
            if (dV > maxR && dV > 0.0001) {
              rig.position.x = hooks.gojoVoidCenter.x + (dxV / dV) * maxR;
              rig.position.z = hooks.gojoVoidCenter.z + (dzV / dV) * maxR;
            }
            rig.position.y = hooks.gojoVoidCenter.y + (rig.swingTimer > 0 ? 1.1 : 0.45);
          } else if (hooks.inAstralDimension) {
            const dxA = rig.position.x - ASTRAL_ARENA_CENTER.x;
            const dzA = rig.position.z - ASTRAL_ARENA_CENTER.z;
            const dA = Math.hypot(dxA, dzA);
            const maxR = ASTRAL_ARENA_RADIUS - 2.0;
            if (dA > maxR) {
              rig.position.x = ASTRAL_ARENA_CENTER.x + (dxA / dA) * maxR;
              rig.position.z = ASTRAL_ARENA_CENTER.z + (dzA / dA) * maxR;
            }
            rig.position.y = ASTRAL_ARENA_CENTER.y + (rig.swingTimer > 0 ? 1.1 : 0.45);
          } else if (hooks.inSecondBossWorld) {
            const dx2 = rig.position.x - SECOND_ARENA_CENTER.x;
            const dz2 = rig.position.z - SECOND_ARENA_CENTER.z;
            const d2 = Math.hypot(dx2, dz2);
            if (d2 > 30) {
              rig.position.x = SECOND_ARENA_CENTER.x + (dx2 / d2) * 30;
              rig.position.z = SECOND_ARENA_CENTER.z + (dz2 / d2) * 30;
            }
            rig.position.y = SECOND_ARENA_CENTER.y + (rig.swingTimer > 0 ? 1.1 : 0.45);
          } else if (hooks.inBossArena) {
            hooks.bossArena.resolveArenaConstraints(rig.position, 0.42, false);
            rig.position.y = ARENA_CENTER.y + (rig.swingTimer > 0 ? 1.1 : 0.45);
          } else if (hooks.inRandomGateWorld) {
            hooks.resolveRandomGateConstraints?.(rig.position, 0.42);
            rig.position.y =
              (hooks.randomGateArenaY ?? rig.position.y) + (rig.swingTimer > 0 ? 1.1 : 0.45);
          } else {
            hooks.physics.resolveHorizontal(rig.position, 0.36, 1.75);
            rig.position.y = hooks.physics.getGroundAt(rig.position.x, rig.position.z, rig.position.y + 1.2).height;
          }

          if (rig.swingTimer > 0) {
            rRig.flapPhase += dt * 1.9;
            const flap = Math.sin(rRig.flapPhase);
            rRig.wingLeftInner.rotation.z = flap * 0.55 - 0.1;
            rRig.wingLeftOuter.rotation.z = Math.sin(rRig.flapPhase - 0.5) * 0.35;
            rRig.wingRightInner.rotation.z = -flap * 0.55 + 0.1;
            rRig.wingRightOuter.rotation.z = -Math.sin(rRig.flapPhase - 0.5) * 0.35;
            rig.bodyPivot.rotation.set(0.24, 0, Math.sin(elapsed * 8) * 0.14);
          } else {
            rig.bodyPivot.rotation.set(0, 0, 0);
            rRig.normalGroup.position.y = Math.sin(elapsed * 3.4) * 0.12;
          }
          rig.auraRing.rotation.z += dt * (rig.swingTimer > 0 ? 3.2 : 1.5);
          rig.root.position.copy(rig.position);
          rig.root.rotation.y = rig.yaw;
          continue;
        }
      }

      const isActiveBossSummonRig =
        this.foundingSummonActive &&
        rig.shadowId === this.activeFoundingSummonShadowId &&
        Boolean(rig.foundingRig || rig.darknessRig || rig.warBossRig || rig.astralRig);
      const isActiveFoundingExtractRig =
        this.foundingExtractionActive &&
        rig.shadowId === this.activeFoundingExtractionShadowId &&
        Boolean(rig.foundingRig);
      const isActiveFoundingCinematicRig = isActiveBossSummonRig || isActiveFoundingExtractRig;

      if (
        rig.inArena !== hooks.inBossArena &&
        !isActiveFoundingCinematicRig &&
        !(rig.sCombatExtra && hooks.rescueActive)
      ) {
        this.repositionRigsNearPlayer(hooks.playerPos, hooks.inBossArena, hooks.playerRotY);
      }

      // Shared Boss Shadow Summoning / Extraction Emergence Pose (STRICTLY NO COMBAT/FOLLOW until done)
      if (isActiveFoundingCinematicRig) {
        const isExtract = isActiveFoundingExtractRig;
        const st = isExtract ? this.foundingExtractionElapsed : this.foundingSummonElapsed;
        const riseAt = isExtract ? FOUNDING_EXTRACT_RISE_AT : FOUNDING_SUMMON_RISE_AT;
        const screamAt = isExtract ? FOUNDING_EXTRACT_SCREAM_AT : FOUNDING_SUMMON_SCREAM_AT;
        const settleAt = isExtract ? FOUNDING_EXTRACT_SETTLE_AT : FOUNDING_SUMMON_SETTLE_AT;
        const totalDur = isExtract ? FOUNDING_EXTRACT_DURATION : FOUNDING_SUMMON_DURATION;

        rig.position.copy(isExtract ? this.foundingExtractionSpawnPos : this.foundingSummonSpawnPos);
        rig.yaw = isExtract ? this.foundingExtractionFacingYaw : this.foundingSummonFacingYaw;
        rig.root.position.copy(rig.position);
        rig.root.rotation.y = rig.yaw;
        rig.auraRing.rotation.z += dt * 4.5;

        if (rig.foundingRig) {
          const fRig = rig.foundingRig;
          if (st < riseAt) {
            rig.root.visible = false;
            fRig.setFade(0);
          } else {
            rig.root.visible = true;
            const riseElapsed = st - riseAt;
            const riseDur = screamAt - riseAt;
            const fadeIn = Math.min(1, riseElapsed / 0.32);
            rig.root.scale.setScalar(1);
            fRig.setFade(fadeIn);

            if (st < screamAt) {
              // Kneeling inside shadow vortex -> surging upright
              const rp = Math.min(1, riseElapsed / riseDur);
              if (rp < 0.52) {
                const kp = rp / 0.52;
                const kEase = 1 - Math.pow(1 - kp, 2);
                fRig.hips.position.y = THREE.MathUtils.lerp(1.78, 2.08, kEase);
                fRig.leftHip.rotation.x = THREE.MathUtils.lerp(-1.42, -1.22, kEase);
                fRig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.42, 1.32, kEase);
                fRig.rightHip.rotation.x = THREE.MathUtils.lerp(0.25, 0.14, kEase);
                fRig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.35, 1.15, kEase);
                fRig.lowerSpine.rotation.set(THREE.MathUtils.lerp(0.48, 0.32, kEase), 0, 0);
                fRig.upperSpine.rotation.set(THREE.MathUtils.lerp(0.38, 0.22, kEase), 0, 0);
                fRig.head.rotation.set(THREE.MathUtils.lerp(0.42, 0.15, kEase), 0, 0);
                fRig.jawPivot.rotation.x = 0.06;
                fRig.leftShoulder.rotation.set(-0.22, 0, 0.48);
                fRig.rightShoulder.rotation.set(-0.22, 0, -0.48);
                fRig.leftElbow.rotation.x = -0.75;
                fRig.rightElbow.rotation.x = -0.75;
              } else {
                const sp = (rp - 0.52) / 0.48;
                const standEase = 1 - Math.pow(1 - sp, 3);
                fRig.hips.position.y = THREE.MathUtils.lerp(2.08, 3.55, standEase);
                fRig.leftHip.rotation.x = THREE.MathUtils.lerp(-1.22, -0.04, standEase);
                fRig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.32, 0.08, standEase);
                fRig.rightHip.rotation.x = THREE.MathUtils.lerp(0.14, -0.04, standEase);
                fRig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.15, 0.08, standEase);
                fRig.lowerSpine.rotation.set(THREE.MathUtils.lerp(0.32, -0.06, standEase), 0, 0);
                fRig.upperSpine.rotation.set(THREE.MathUtils.lerp(0.22, -0.14, standEase), 0, 0);
                fRig.head.rotation.set(THREE.MathUtils.lerp(0.15, -0.18, standEase), 0, 0);
                fRig.jawPivot.rotation.x = THREE.MathUtils.lerp(0.06, 0.24, standEase);
                fRig.leftShoulder.rotation.set(-0.35, 0, THREE.MathUtils.lerp(0.48, 0.72, standEase));
                fRig.rightShoulder.rotation.set(-0.35, 0, THREE.MathUtils.lerp(-0.48, -0.72, standEase));
                fRig.leftElbow.rotation.x = -0.62;
                fRig.rightElbow.rotation.x = -0.62;
              }
              fRig.coreMat.emissiveIntensity = 3.0;
              fRig.eyeMat.emissiveIntensity = 3.8;
            } else if (st < settleAt) {
              // Jaw snaps open wide in full Founding Titan roar
              const roarP = (st - screamAt) / (settleAt - screamAt);
              const vib = Math.sin(st * 44) * 0.028;
              fRig.hips.position.y = 3.55;
              fRig.leftHip.rotation.x = -0.06;
              fRig.leftKnee.rotation.x = 0.08;
              fRig.rightHip.rotation.x = -0.06;
              fRig.rightKnee.rotation.x = 0.08;
              fRig.lowerSpine.rotation.set(-0.08, 0, 0);
              fRig.upperSpine.rotation.set(-0.24 + vib, 0, 0);
              fRig.head.rotation.set(-0.34 + vib * 1.4, 0, 0);
              fRig.jawPivot.rotation.x = 0.68 + Math.sin(st * 36) * 0.04;
              fRig.leftShoulder.rotation.set(-0.58, 0, 0.96 + Math.sin(roarP * Math.PI) * 0.14);
              fRig.rightShoulder.rotation.set(-0.58, 0, -0.96 - Math.sin(roarP * Math.PI) * 0.14);
              fRig.leftElbow.rotation.x = -0.46;
              fRig.rightElbow.rotation.x = -0.46;
              fRig.coreMat.emissiveIntensity = 4.1 + Math.sin(st * 22) * 0.45;
              fRig.eyeMat.emissiveIntensity = 4.9;
            } else {
              // Settle smoothly into combat-ready stance
              const sp = (st - settleAt) / (totalDur - settleAt);
              const ease = 1 - Math.pow(1 - Math.min(1, sp), 2);
              fRig.hips.position.y = 3.55;
              fRig.lowerSpine.rotation.set(THREE.MathUtils.lerp(-0.08, 0.08, ease), 0, 0);
              fRig.upperSpine.rotation.set(THREE.MathUtils.lerp(-0.24, 0.06, ease), 0, 0);
              fRig.head.rotation.set(THREE.MathUtils.lerp(-0.34, 0, ease), 0, 0);
              fRig.jawPivot.rotation.x = THREE.MathUtils.lerp(0.68, 0.12, ease);
              fRig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.58, -0.22, ease), 0, THREE.MathUtils.lerp(0.96, 0.24, ease));
              fRig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.58, -0.22, ease), 0, THREE.MathUtils.lerp(-0.96, -0.24, ease));
              fRig.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.46, -0.35, ease);
              fRig.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.46, -0.35, ease);
              fRig.coreMat.emissiveIntensity = THREE.MathUtils.lerp(4.1, 1.8, ease);
              fRig.eyeMat.emissiveIntensity = THREE.MathUtils.lerp(4.9, 2.8, ease);
              fRig.mawGlowMat.emissiveIntensity = THREE.MathUtils.lerp(4.2, 1.2, ease);
            }
            const auraBoost = st < screamAt ? 1.8 : st < settleAt ? 2.6 : 1.25;
            if (st >= screamAt && st < settleAt) {
              fRig.mawGlowMat.emissiveIntensity = 4.6 + Math.sin(st * 28) * 0.6;
            } else if (st < screamAt) {
              fRig.mawGlowMat.emissiveIntensity = 2.0 + Math.sin(st * 16) * 0.4;
            }
            fRig.updateAura(elapsed, dt, auraBoost);
          }
        } else if (rig.darknessRig) {
          // Reuse identical Founding summon timing & choreography for THE DARKNESS KING
          const dRig = rig.darknessRig;
          const isRankK = rig.data.rank === 'K';
          if (st < riseAt) {
            rig.root.visible = false;
            this.setBossRigFade(rig, 0);
          } else {
            rig.root.visible = true;
            const riseElapsed = st - riseAt;
            const riseDur = screamAt - riseAt;
            const fadeIn = Math.min(1, riseElapsed / 0.32);
            rig.root.scale.setScalar(1);
            this.setBossRigFade(rig, fadeIn);

            dRig.chestCore.rotation.y = elapsed * (isRankK ? 5.2 : 3.4);
            for (let wi = 0; wi < dRig.auraWisps.length; wi++) {
              const w = dRig.auraWisps[wi];
              const p = (isRankK ? 1.22 : 1.02) + Math.sin(elapsed * 5.2 + wi * 0.85) * 0.28;
              w.scale.set(p, p * 1.12, 1);
            }
            if (rig.rankKExtra) {
              const rk = rig.rankKExtra;
              rk.haloGroup.rotation.z += dt * 3.4;
              rk.haloGroup.scale.setScalar(1.06 + Math.sin(elapsed * 6.0) * 0.08);
              rk.groundSealOuter.rotation.z += dt * 2.8;
              rk.groundSealInner.rotation.z -= dt * 4.2;
              for (let oi = 0; oi < rk.orbitShards.length; oi++) {
                const ang = elapsed * 3.6 + (oi / rk.orbitShards.length) * Math.PI * 2;
                const rad = 0.82 + Math.sin(elapsed * 4.0 + oi) * 0.08;
                const sh = rk.orbitShards[oi];
                sh.position.set(
                  Math.cos(ang) * rad,
                  1.05 + Math.sin(elapsed * 3.8 + oi * 1.15) * 0.24,
                  Math.sin(ang) * rad,
                );
                sh.rotation.y = -ang + elapsed * 2.5;
              }
              for (let fi = 0; fi < dRig.phase3Flames.length; fi++) {
                const fl = dRig.phase3Flames[fi];
                const fp = 1.25 + Math.sin(elapsed * 9.0 + fi * 1.3) * 0.3;
                fl.scale.set(fp, fp * 1.35, fp);
              }
            }

            if (st < screamAt) {
              const rp = Math.min(1, riseElapsed / riseDur);
              if (rp < 0.52) {
                const kp = rp / 0.52;
                const kEase = 1 - Math.pow(1 - kp, 2);
                dRig.hipPivot.position.y = THREE.MathUtils.lerp(1.82, 2.15, kEase);
                dRig.leftHip.rotation.x = THREE.MathUtils.lerp(-1.38, -1.18, kEase);
                dRig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.38, 1.28, kEase);
                dRig.rightHip.rotation.x = THREE.MathUtils.lerp(0.24, 0.14, kEase);
                dRig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.32, 1.12, kEase);
                dRig.torsoGroup.rotation.set(THREE.MathUtils.lerp(0.55, 0.36, kEase), 0, 0);
                dRig.headGroup.rotation.set(THREE.MathUtils.lerp(0.42, 0.14, kEase), 0, 0);
                dRig.jawGroup.rotation.x = 0.08;
                dRig.leftShoulder.rotation.set(-0.25, 0, -0.48);
                dRig.rightShoulder.rotation.set(-0.25, 0, 0.48);
                dRig.leftElbow.rotation.x = -0.72;
                dRig.rightElbow.rotation.x = -0.72;
              } else {
                const sp = (rp - 0.52) / 0.48;
                const standEase = 1 - Math.pow(1 - sp, 3);
                dRig.hipPivot.position.y = THREE.MathUtils.lerp(2.15, 3.55, standEase);
                dRig.leftHip.rotation.x = THREE.MathUtils.lerp(-1.18, 0, standEase);
                dRig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.28, 0, standEase);
                dRig.rightHip.rotation.x = THREE.MathUtils.lerp(0.14, 0, standEase);
                dRig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.12, 0, standEase);
                dRig.torsoGroup.rotation.set(THREE.MathUtils.lerp(0.36, -0.14, standEase), 0, 0);
                dRig.headGroup.rotation.set(THREE.MathUtils.lerp(0.14, -0.18, standEase), 0, 0);
                dRig.jawGroup.rotation.x = THREE.MathUtils.lerp(0.08, 0.28, standEase);
                dRig.leftShoulder.rotation.set(-0.35, 0, THREE.MathUtils.lerp(-0.48, -0.78, standEase));
                dRig.rightShoulder.rotation.set(-0.35, 0, THREE.MathUtils.lerp(0.48, 0.78, standEase));
                dRig.leftElbow.rotation.x = -0.58;
                dRig.rightElbow.rotation.x = -0.58;
              }
              dRig.auraLight.intensity = isRankK ? 4.8 : 3.4;
            } else if (st < settleAt) {
              const roarP = (st - screamAt) / (settleAt - screamAt);
              const vib = Math.sin(st * 44) * 0.028;
              dRig.hipPivot.position.y = 3.55;
              dRig.leftHip.rotation.x = -0.05;
              dRig.leftKnee.rotation.x = 0.06;
              dRig.rightHip.rotation.x = -0.05;
              dRig.rightKnee.rotation.x = 0.06;
              dRig.torsoGroup.rotation.set(-0.24 + vib, 0, 0);
              dRig.headGroup.rotation.set(-0.32 + vib * 1.4, 0, 0);
              dRig.jawGroup.rotation.x = 0.72 + Math.sin(st * 36) * 0.04;
              dRig.leftShoulder.rotation.set(-0.55, 0, -1.02 - Math.sin(roarP * Math.PI) * 0.14);
              dRig.rightShoulder.rotation.set(-0.55, 0, 1.02 + Math.sin(roarP * Math.PI) * 0.14);
              dRig.leftElbow.rotation.x = -0.44;
              dRig.rightElbow.rotation.x = -0.44;
              dRig.auraLight.intensity = (isRankK ? 6.4 : 4.8) + Math.sin(st * 22) * 0.6;
            } else {
              const sp = (st - settleAt) / (totalDur - settleAt);
              const ease = 1 - Math.pow(1 - Math.min(1, sp), 2);
              dRig.hipPivot.position.y = 3.55;
              dRig.leftHip.rotation.x = THREE.MathUtils.lerp(-0.05, 0, ease);
              dRig.rightHip.rotation.x = THREE.MathUtils.lerp(-0.05, 0, ease);
              dRig.leftKnee.rotation.x = THREE.MathUtils.lerp(0.06, 0, ease);
              dRig.rightKnee.rotation.x = THREE.MathUtils.lerp(0.06, 0, ease);
              dRig.torsoGroup.rotation.set(THREE.MathUtils.lerp(-0.24, 0.06, ease), 0, 0);
              dRig.headGroup.rotation.set(THREE.MathUtils.lerp(-0.32, 0, ease), 0, 0);
              dRig.jawGroup.rotation.x = THREE.MathUtils.lerp(0.72, 0.1, ease);
              dRig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.55, 0.12, ease), 0, THREE.MathUtils.lerp(-1.02, -0.18, ease));
              dRig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.55, 0.12, ease), 0, THREE.MathUtils.lerp(1.02, 0.18, ease));
              dRig.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.44, 0, ease);
              dRig.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.44, 0, ease);
              dRig.auraLight.intensity = THREE.MathUtils.lerp(isRankK ? 6.4 : 4.8, isRankK ? 3.6 : 2.2, ease);
            }
          }
        } else if (rig.warBossRig) {
          // Ensure War Boss shadow rigs also emerge cleanly during shared boss summon cinematic
          if (st < riseAt) {
            rig.root.visible = false;
          } else {
            rig.root.visible = true;
            const riseElapsed = st - riseAt;
            const rp = Math.min(1, riseElapsed / Math.max(0.25, screamAt - riseAt));
            const ease = 1 - Math.pow(1 - rp, 3);
            rig.root.scale.setScalar(0.35 + ease * 0.65);
            rig.root.position.y = rig.position.y - (1 - ease) * 0.65;
            if (st >= screamAt && st < settleAt) {
              rig.leftArm.rotation.set(-0.65, 0, -0.55);
              rig.rightArm.rotation.set(-0.65, 0, 0.55);
            } else if (st >= settleAt) {
              rig.root.scale.setScalar(1);
              rig.root.position.y = rig.position.y;
              rig.leftArm.rotation.set(0, 0, 0);
              rig.rightArm.rotation.set(0, 0, 0);
            }
          }
        } else if (rig.astralRig) {
          // Shared Founding-style rise, wing flare & settle choreography for ASTRAL TITAN shadow
          const aRig = rig.astralRig;
          if (st < riseAt) {
            rig.root.visible = false;
            aRig.setFade(0);
          } else {
            rig.root.visible = true;
            const rp = Math.min(1, (st - riseAt) / Math.max(0.25, screamAt - riseAt));
            const ease = 1 - Math.pow(1 - rp, 3);
            rig.root.scale.setScalar(1);
            rig.root.position.y = rig.position.y - (1 - ease) * 1.35;
            aRig.setFade(Math.min(1, rp * 1.45));
            aRig.setPhaseVisuals(st >= screamAt && st < settleAt ? 3 : 2, elapsed);
            aRig.animateAmbient(elapsed, dt, st >= screamAt && st < settleAt ? 3 : 2);
            if (st < screamAt) {
              aRig.torso.rotation.set(THREE.MathUtils.lerp(0.32, -0.1, ease), 0, 0);
              aRig.leftShoulder.rotation.set(-0.35, 0, -0.5 * ease);
              aRig.rightShoulder.rotation.set(-0.65 * ease, 0, 0.5 * ease);
              aRig.setEyeBurst(0.35 + ease * 0.55, elapsed);
              aRig.setSwordOvercharge(0.55 + ease * 0.45, elapsed);
            } else if (st < settleAt) {
              aRig.torso.rotation.set(-0.18, 0, 0);
              aRig.leftShoulder.rotation.set(-0.52, 0, -0.95);
              aRig.rightShoulder.rotation.set(-1.25, 0, 0.78);
              aRig.setEyeBurst(1.05, elapsed);
              aRig.setSwordOvercharge(1.2, elapsed);
            } else {
              const sp = Math.min(1, (st - settleAt) / Math.max(0.1, totalDur - settleAt));
              const se = 1 - Math.pow(1 - sp, 2);
              rig.root.position.y = rig.position.y;
              aRig.torso.rotation.set(THREE.MathUtils.lerp(-0.18, 0.04, se), 0, 0);
              aRig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.52, 0.06, se), 0, THREE.MathUtils.lerp(-0.95, -0.18, se));
              aRig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-1.25, -0.18, se), 0, THREE.MathUtils.lerp(0.78, 0.22, se));
              aRig.setEyeBurst(THREE.MathUtils.lerp(1.05, 0.2, se), elapsed);
              aRig.setSwordOvercharge(THREE.MathUtils.lerp(1.2, 0.45, se), elapsed);
            }
          }
        }
        continue;
      }

      if (rig.attackCooldown > 0) rig.attackCooldown = Math.max(0, rig.attackCooldown - dt);
      if (rig.swingTimer > 0) rig.swingTimer = Math.max(0, rig.swingTimer - dt);
      if (rig.emergeTimer > 0) rig.emergeTimer = Math.max(0, rig.emergeTimer - dt);
      if (rig.muzanEntranceTimer && rig.muzanEntranceTimer > 0) {
        rig.muzanEntranceTimer = Math.max(0, rig.muzanEntranceTimer - dt);
      }

      rig.auraRing.rotation.z += dt * 1.6;
      this.animateShadowAura(rig, elapsed, i * 0.7);

      // S-Rank Abyss Dragon Knight tactical timers & recovery state
      if (rig.sCombatExtra) {
        const extra = rig.sCombatExtra;
        if (extra.dodgeCooldown > 0) extra.dodgeCooldown = Math.max(0, extra.dodgeCooldown - dt);
        if (extra.dodgeTimer > 0) extra.dodgeTimer = Math.max(0, extra.dodgeTimer - dt);
        if (extra.repositionBurstTimer > 0) extra.repositionBurstTimer = Math.max(0, extra.repositionBurstTimer - dt);
        extra.strafeSwitchTimer -= dt;
        if (extra.strafeSwitchTimer <= 0) {
          extra.strafeDir *= -1;
          extra.strafeSwitchTimer = 1.9 + Math.random() * 1.4;
        }
        extra.runeOrbitGroup.rotation.y += dt * 2.4;

        if (extra.recoverTimer > 0) {
          extra.recoverTimer = Math.max(0, extra.recoverTimer - dt);
          rig.root.scale.setScalar(0.55);
          rig.bodyPivot.position.y = -0.35 + Math.sin(elapsed * 5) * 0.06;
          extra.coreMat.emissiveIntensity = 0.6;
          if (extra.recoverTimer === 0) {
            extra.currentHp = Math.round(rig.data.maxHp * 0.72);
            const owned = this.ownedShadows.find((s) => s.id === STARTER_S_SHADOW_ID);
            if (owned) owned.hp = extra.currentHp;
            rig.emergeTimer = 0.45;
            hooks.combatVfx.spawnShadowExtractBurst(rig.position, true, false);
          }
          rig.root.position.copy(rig.position);
          rig.root.rotation.y = rig.yaw;
          continue;
        }
      }

      // Determine combat target (STRICTLY enemies, fighting boss, or active giants; NEVER civilians)
      // S-Rank keeps fighting Founding Titan uninterrupted even while rescue is active on the city gate!
      const sRankLockedInBossArena =
        !hooks.inGojoVoidDomain &&
        Boolean(rig.sCombatExtra) &&
        hooks.firstGuardian.status === 'fighting' &&
        (hooks.inBossArena || hooks.rescueActive);

      let combatEnemy: EnemyActor | null = null;
      let combatBoss = false;
      let combatDarknessBoss = false;
      let combatAstralBoss = false;
      let combatRagnaBoss = false;
      let combatItachiBoss = false;
      let combatTojiBoss = false;
      let combatGojoBoss = false;
      let combatSasukeBoss = false;
      let combatElementalBoss = false;
      let combatMuzanGuard = false;
      let combatKPlusBoss = false;
      let combatGojoVoidTarget = false;
      let combatDarknessMinionId: string | null = null;
      let combatDarknessMinionRadius = 0.7;
      let combatGiant: GiantUnit | null = null;
      let combatWarTarget = false;

      if (hooks.inGojoVoidDomain) {
        const voidTarget = hooks.getGojoVoidTargetPos?.();
        if (voidTarget) {
          combatGojoVoidTarget = true;
          _targetTmp.copy(voidTarget);
        }
      } else if (hooks.inItachiArena && hooks.itachiBoss) {
        if (hooks.itachiBoss.isFightable(true)) {
          combatItachiBoss = true;
          hooks.itachiBoss.getCombatPosition(_targetTmp);
        }
      } else if (hooks.inKPlusGateArena && hooks.kPlusGateArena) {
        if (hooks.kPlusGateArena.isFightable()) {
          combatKPlusBoss = true;
          hooks.kPlusGateArena.getCombatPosition(_targetTmp);
        }
      } else if (hooks.inMuzanTunnel && hooks.muzanGuard) {
        if (hooks.muzanGuard.isAlive() && hooks.muzanGuard.getStatus() === 'fighting') {
          combatMuzanGuard = true;
          hooks.muzanGuard.getCombatPosition(_targetTmp);
        }
      } else if (hooks.inRagnaArena && hooks.ragnaBoss) {
        if (hooks.ragnaBoss.isFightable(true)) {
          combatRagnaBoss = true;
          hooks.ragnaBoss.getCombatPosition(_targetTmp);
        }
      } else if (hooks.inAstralDimension && hooks.astralTitan) {
        if (hooks.astralTitan.isFightable(true) && hooks.astralTitan.status === 'fighting') {
          combatAstralBoss = true;
          hooks.astralTitan.getCombatPosition(_targetTmp);
        }
      } else if (hooks.inSecondBossWorld && hooks.darknessKing) {
        const minions = hooks.darknessKing.getAliveMinions();
        let bestM: { id: string; position: THREE.Vector3 } | null = null;
        let bestMDist = Infinity;
        for (const m of minions) {
          const dM = Math.hypot(m.position.x - rig.position.x, m.position.z - rig.position.z);
          if (dM < bestMDist) {
            bestMDist = dM;
            bestM = m;
          }
        }
        if (bestM && (hooks.darknessKing.status !== 'fighting' || bestMDist < 8.5)) {
          combatDarknessMinionId = bestM.id;
          combatDarknessMinionRadius = 0.65;
          _targetTmp.copy(bestM.position);
        } else if (hooks.darknessKing.status === 'fighting') {
          combatDarknessBoss = true;
          _targetTmp.copy(hooks.darknessKing.position);
        }
      } else if (hooks.inBossArena || sRankLockedInBossArena) {
        if (hooks.firstGuardian.status === 'fighting') {
          combatBoss = true;
          _targetTmp.copy(hooks.firstGuardian.position);
        } else if (hooks.giantInvasion && hooks.giantInvasion.isCombatActive()) {
          let bestDist = Infinity;
          for (let gIdx = 0; gIdx < hooks.giantInvasion.allGiants.length; gIdx++) {
            const g = hooks.giantInvasion.allGiants[gIdx];
            if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
            const dG = Math.hypot(g.position.x - rig.position.x, g.position.z - rig.position.z);
            if (dG < bestDist) {
              bestDist = dG;
              combatGiant = g;
            }
          }
          if (combatGiant) {
            _targetTmp.copy(combatGiant.position);
          }
        }
      } else if (hooks.inRandomGateWorld) {
        const playerThreat = hooks.findWarTarget?.(hooks.playerPos, 28);
        const gateTarget = playerThreat ?? hooks.findWarTarget?.(rig.position, 28);
        if (gateTarget) {
          combatWarTarget = true;
          _targetTmp.copy(gateTarget);
        }
      } else {
        // Protect the player first if any hostile war soldier/boss closes in within 10m;
        // otherwise check open-air Gojo / Sasuke / Elemental Boss arenas, war enemies, or street enemies.
        const playerThreat = hooks.findWarTarget?.(hooks.playerPos, 10.5);
        const warTarget = playerThreat ?? hooks.findWarTarget?.(rig.position, 26);
        if (warTarget) {
          combatWarTarget = true;
          _targetTmp.copy(warTarget);
        } else if (hooks.tojiInvasion && hooks.tojiInvasion.isFightable()) {
          combatTojiBoss = true;
          hooks.tojiInvasion.getCombatPosition(_targetTmp);
        } else if (
          hooks.astralTitan &&
          hooks.astralTitan.isFightable(false) &&
          hooks.astralTitan.status === 'fighting' &&
          Math.hypot(
            hooks.playerPos.x - hooks.astralTitan.position.x,
            hooks.playerPos.z - hooks.astralTitan.position.z,
          ) < 34
        ) {
          combatAstralBoss = true;
          hooks.astralTitan.getCombatPosition(_targetTmp);
        } else if (
          hooks.gojoBoss &&
          hooks.gojoBoss.isAlive() &&
          hooks.gojoBoss.getStatus() === 'fighting' &&
          hooks.gojoBoss.isPlayerNearArena(hooks.playerPos)
        ) {
          combatGojoBoss = true;
          hooks.gojoBoss.getCombatPosition(_targetTmp);
        } else if (
          hooks.sasukeBoss &&
          hooks.sasukeBoss.isAlive() &&
          hooks.sasukeBoss.getStatus() === 'fighting' &&
          hooks.sasukeBoss.isPlayerNearArena(hooks.playerPos)
        ) {
          combatSasukeBoss = true;
          hooks.sasukeBoss.getCombatPosition(_targetTmp);
        } else if (
          hooks.elementalBoss &&
          hooks.elementalBoss.isAlive() &&
          hooks.elementalBoss.getStatus() === 'fighting' &&
          hooks.elementalBoss.isPlayerNearArena(hooks.playerPos)
        ) {
          combatElementalBoss = true;
          hooks.elementalBoss.getCombatPosition(_targetTmp);
        } else {
          let bestDist = 15.0;
          for (let eIdx = 0; eIdx < hooks.npcs.enemies.length; eIdx++) {
            const enemy = hooks.npcs.enemies[eIdx];
            if (enemy.state === 'defeated') continue;
            const distFromPlayer = Math.hypot(
              enemy.position.x - hooks.playerPos.x,
              enemy.position.z - hooks.playerPos.z,
            );
            if (distFromPlayer > 17.5 || Math.abs(enemy.position.y - hooks.playerPos.y) > 4.0) continue;
            const distFromRig = Math.hypot(
              enemy.position.x - rig.position.x,
              enemy.position.z - rig.position.z,
            );
            if (distFromRig < bestDist) {
              bestDist = distFromRig;
              combatEnemy = enemy;
            }
          }
          if (combatEnemy) {
            _targetTmp.copy(combatEnemy.position);
          }
        }
      }

      let moveSpeed = 0;
      const distPlayer = Math.hypot(
        hooks.playerPos.x - rig.position.x,
        hooks.playerPos.z - rig.position.z,
      );

      // Leash teleport if player teleported or moved very far away (NEVER teleport S-rank away during rescue!)
      if (!sRankLockedInBossArena && !hooks.rescueActive && (distPlayer > 24 || Math.abs(hooks.playerPos.y - rig.position.y) > 7.5)) {
        const ang = hooks.playerRotY + Math.PI + (i - 1) * 0.9;
        rig.position.set(
          hooks.playerPos.x + Math.sin(ang) * 2.4,
          hooks.playerPos.y,
          hooks.playerPos.z + Math.cos(ang) * 2.4,
        );
      } else if (
        combatBoss ||
        combatDarknessBoss ||
        combatAstralBoss ||
        combatRagnaBoss ||
        combatItachiBoss ||
        combatTojiBoss ||
        combatGojoBoss ||
        combatSasukeBoss ||
        combatElementalBoss ||
        combatMuzanGuard ||
        combatKPlusBoss ||
        combatGojoVoidTarget ||
        combatDarknessMinionId ||
        combatGiant ||
        combatEnemy ||
        combatWarTarget
      ) {
        const dx = _targetTmp.x - rig.position.x;
        const dz = _targetTmp.z - rig.position.z;
        const distT = Math.hypot(dx, dz);
        const isRankKDarkness = Boolean(rig.darknessRig && rig.data.rank === 'K');
        const isSasukeShadow = Boolean(rig.sasukeRig);
        const isAstralShadow = Boolean(rig.astralRig);
        const isRagnaShadow = Boolean(rig.ragnaRig);
        const isItachiRig = Boolean(rig.itachiRig);
        const isTojiShadow = Boolean(rig.tojiRig);
        const isMuzanShadow = Boolean(rig.muzanRig);
        const isGojoShadow = Boolean(rig.gojoRig);
        const isKPlusShadow = Boolean(rig.kPlusRig);
        const isNocturne50Shadow = Boolean(rig.nocturne50Rig);
        const reachBase = combatGojoVoidTarget
          ? 2.85
          : combatItachiBoss && hooks.itachiBoss
            ? hooks.itachiBoss.getCombatRadius() + (isItachiRig ? 2.5 : 2.1)
            : combatKPlusBoss && hooks.kPlusGateArena
          ? hooks.kPlusGateArena.getCombatRadius() + 2.2
          : combatRagnaBoss && hooks.ragnaBoss
            ? hooks.ragnaBoss.getCombatRadius() + (isRagnaShadow ? 2.6 : 2.15)
            : combatTojiBoss && hooks.tojiInvasion
              ? hooks.tojiInvasion.getCombatRadius() + (isTojiShadow ? 2.45 : 2.05)
              : combatAstralBoss && hooks.astralTitan
                ? hooks.astralTitan.getCombatRadius() + (isAstralShadow ? 2.6 : 2.15)
                : combatDarknessBoss && hooks.darknessKing
                  ? hooks.darknessKing.getCombatRadius() + (rig.sCombatExtra ? 2.15 : 1.8)
                  : combatGojoBoss && hooks.gojoBoss
                    ? hooks.gojoBoss.getCombatRadius() + 2.1
                    : combatSasukeBoss && hooks.sasukeBoss
                      ? hooks.sasukeBoss.getCombatRadius() + 1.9
                      : combatElementalBoss && hooks.elementalBoss
                        ? hooks.elementalBoss.getCombatRadius() + 2.25
                        : combatMuzanGuard && hooks.muzanGuard
                          ? hooks.muzanGuard.getCombatRadius() + 1.95
                          : combatDarknessMinionId
                        ? combatDarknessMinionRadius + 1.65
                        : combatBoss
                          ? hooks.firstGuardian.getCombatRadius() + (rig.sCombatExtra ? 2.15 : 1.8)
                          : combatGiant
                            ? combatGiant.radius + 1.65
                            : combatWarTarget
                              ? 3.1
                              : 2.3;
        const reach =
          reachBase +
          (isRankKDarkness ||
          isSasukeShadow ||
          isAstralShadow ||
          isRagnaShadow ||
          isItachiRig ||
          isTojiShadow ||
          isMuzanShadow ||
          isGojoShadow ||
          isKPlusShadow ||
          isNocturne50Shadow
            ? 0.95
            : 0);

        const desiredYaw = Math.atan2(dx, dz);
        let yDiff = desiredYaw - rig.yaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        rig.yaw += yDiff * (1 - Math.exp(-12 * dt));

        // Tactical dodge-step if S-rank sees Founding Titan telegraphing heavy attack
        if (rig.sCombatExtra && combatBoss) {
          const extra = rig.sCombatExtra;
          if (
            extra.dodgeTimer <= 0 &&
            extra.dodgeCooldown <= 0 &&
            hooks.firstGuardian.isTelegraphingAttack() &&
            distT < reach + 4.2
          ) {
            extra.dodgeTimer = 0.34;
            extra.dodgeCooldown = 2.6;
            const len = Math.max(0.1, distT);
            // Evade radially outward + lateral flank
            const perpX = -dz / len;
            const perpZ = dx / len;
            extra.dodgeDirX = perpX * extra.strafeDir * 0.72 - (dx / len) * 0.68;
            extra.dodgeDirZ = perpZ * extra.strafeDir * 0.72 - (dz / len) * 0.68;
            hooks.onSRankDodgeSound?.();
          }

          if (extra.dodgeTimer > 0) {
            const dodgeSpd = 14.5;
            rig.position.x += extra.dodgeDirX * dodgeSpd * dt;
            rig.position.z += extra.dodgeDirZ * dodgeSpd * dt;
            moveSpeed = dodgeSpd;
          }
        }

        if ((!rig.sCombatExtra || rig.sCombatExtra.dodgeTimer <= 0) && distT > reach) {
          const stepSpd = isItachiRig
            ? 10.8
            : isNocturne50Shadow
              ? 10.6
              : isTojiShadow
                ? 10.6
                : isGojoShadow
                  ? 10.2
                  : isMuzanShadow
                    ? 9.8
                    : isRagnaShadow
                      ? 9.6
                      : isKPlusShadow
                        ? 9.0
                        : isSasukeShadow
                          ? 8.9
                          : isRankKDarkness
                            ? 8.6
                            : isAstralShadow
                              ? 8.3
                              : rig.sCombatExtra
                                ? 8.2
                                : rig.data.isBossShadow
                                  ? 7.0
                                  : 5.9;
          const nx = rig.position.x + Math.sin(rig.yaw) * stepSpd * dt;
          const nz = rig.position.z + Math.cos(rig.yaw) * stepSpd * dt;
          if (
            hooks.inGojoVoidDomain ||
            hooks.inBossArena ||
            hooks.inSecondBossWorld ||
            hooks.inAstralDimension ||
            hooks.inRagnaArena ||
            hooks.inItachiArena ||
            hooks.inMuzanTunnel ||
            hooks.inKPlusGateArena ||
            hooks.inRandomGateWorld ||
            sRankLockedInBossArena ||
            (!hooks.physics.isRiverWater(nx, nz, rig.position.y) &&
              !hooks.physics.isPointBlocked(nx, nz, rig.position.y, 0.4, 1.75))
          ) {
            rig.position.x = nx;
            rig.position.z = nz;
            moveSpeed = stepSpd;
          }
        } else if (rig.sCombatExtra && rig.sCombatExtra.dodgeTimer <= 0 && rig.attackCooldown > 0) {
          // Tactical flank/circle around Founding Titan between strikes so it pressures from changing angles
          const len = Math.max(0.1, distT);
          const strafeSpd = 4.2 * rig.sCombatExtra.strafeDir;
          rig.position.x += (-dz / len) * strafeSpd * dt;
          rig.position.z += (dx / len) * strafeSpd * dt;
          moveSpeed = Math.abs(strafeSpd);
        }

        if (distT <= reach + 0.6 && rig.attackCooldown <= 0 && (!rig.sCombatExtra || rig.sCombatExtra.dodgeTimer <= 0)) {
          rig.attackCounter = (rig.attackCounter ?? 0) + 1;
          const isRankKFinisher = isRankKDarkness && rig.attackCounter % 3 === 0;
          const isSasukeChidoriFinisher = isSasukeShadow && rig.attackCounter % 3 === 0;
          const isAstralEclipseFinisher = isAstralShadow && rig.attackCounter % 3 === 0;
          const isRagnaChainFinisher = isRagnaShadow && rig.attackCounter % 3 === 0;
          const isItachiSkillFinisher = isItachiRig && rig.attackCounter % 3 === 0;
          const isTojiFlashFinisher = isTojiShadow && rig.attackCounter % 3 === 0;
          const isMuzanDemonicExpansion = isMuzanShadow && rig.attackCounter % 3 === 0;
          const isGojoHollowPurple = isGojoShadow && rig.attackCounter % 3 === 0;
          const isKPlusFinisher = isKPlusShadow && rig.attackCounter % 3 === 0;
          const isNocturne50Finisher = isNocturne50Shadow && rig.attackCounter % 3 === 0;
          const isFoundingHeavySlam = Boolean(rig.foundingRig) && rig.attackCounter % 3 === 0;

          if (rig.sCombatExtra) {
            rig.sCombatExtra.comboIndex = (rig.sCombatExtra.comboIndex + 1) % 3;
            const isFinisher = rig.sCombatExtra.comboIndex === 2;
            rig.attackCooldown = isFinisher ? 1.38 : 0.72;
            rig.swingTimer = isFinisher ? 0.42 : 0.3;
            hooks.onSRankSlashSound?.(rig.sCombatExtra.comboIndex);
          } else if (isNocturne50Shadow) {
            rig.attackCooldown = isNocturne50Finisher ? 0.84 : 0.62;
            rig.swingTimer = isNocturne50Finisher ? 0.44 : 0.34;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isItachiRig) {
            rig.attackCooldown = isItachiSkillFinisher ? 0.78 : 0.56;
            rig.swingTimer = isItachiSkillFinisher ? 0.42 : 0.34;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isGojoShadow) {
            rig.attackCooldown = isGojoHollowPurple ? 0.78 : 0.56;
            rig.swingTimer = isGojoHollowPurple ? 0.42 : 0.32;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isMuzanShadow) {
            rig.attackCooldown = isMuzanDemonicExpansion ? 0.78 : 0.56;
            rig.swingTimer = isMuzanDemonicExpansion ? 0.42 : 0.32;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isTojiShadow) {
            rig.attackCooldown = isTojiFlashFinisher ? 0.7 : 0.54;
            rig.swingTimer = isTojiFlashFinisher ? 0.34 : 0.28;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isRagnaShadow) {
            rig.attackCooldown = isRagnaChainFinisher ? 0.85 : 0.68;
            rig.swingTimer = isRagnaChainFinisher ? 0.4 : 0.34;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isKPlusShadow) {
            rig.attackCooldown = isKPlusFinisher ? 0.85 : 0.65;
            rig.swingTimer = isKPlusFinisher ? 0.4 : 0.32;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isSasukeShadow) {
            rig.attackCooldown = isSasukeChidoriFinisher ? 0.84 : 0.66;
            rig.swingTimer = 0.34;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else if (isAstralShadow) {
            rig.attackCooldown = isAstralEclipseFinisher ? 0.94 : 0.74;
            rig.swingTimer = isAstralEclipseFinisher ? 0.4 : 0.34;
            hooks.onSRankSlashSound?.((rig.attackCounter - 1) % 3);
          } else {
            rig.attackCooldown = isRankKDarkness
              ? 0.76
              : rig.data.isBossShadow
                ? 1.0
                : 1.25;
            rig.swingTimer = isRankKFinisher || isFoundingHeavySlam ? 0.4 : 0.34;
            hooks.onShadowAttackSound();
          }

          const isWarBossShadow = isWarBossShadowSource(rig.data.sourceEnemyId);
          const warBossComboStep = ((rig.attackCounter - 1) % 3) + 1;
          const tokenMult = Math.min(
            MAX_SHADOW_POWER_MULTIPLIER,
            Math.max(1, rig.data.powerMultiplier ?? 1),
          );
          const itachiFloorAtk =
            rig.data.rank === 'M++' ? ITACHI_SHADOW_M_PLUS_PLUS_DAMAGE : ITACHI_SHADOW_M_PLUS_DAMAGE;
          // Apply capped RAGNA TOKEN powerMultiplier (up to ×4) across every summoned shadow cleanly
          const rawBaseAtk = isItachiRig
            ? Math.round(Math.max(itachiFloorAtk, rig.data.attackPower) * (isItachiSkillFinisher ? 1.35 : 1.0))
            : isNocturne50Shadow || rig.data.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID
              ? Math.round(Math.max(NOCTURNE_50_SHADOW_BASE_ATTACK, rig.data.attackPower) * (isNocturne50Finisher ? 1.45 : 1.0))
              : isGojoShadow
                ? Math.round(Math.max(GOJO_SHADOW_BASE_ATTACK, rig.data.attackPower) * (isGojoHollowPurple ? 1.45 : 1.0))
                : isMuzanShadow
                  ? Math.round(Math.max(MUZAN_SHADOW_BASE_ATTACK, rig.data.attackPower) * (isMuzanDemonicExpansion ? 1.4 : 1.0))
                  : isTojiShadow
                    ? Math.round(Math.max(TOJI_SHADOW_BASE_ATTACK, rig.data.attackPower) * (isTojiFlashFinisher ? 1.35 : 1.0))
                    : isRagnaShadow
                      ? Math.round(Math.max(RAGNA_SHADOW_BASE_ATTACK, rig.data.attackPower) * (isRagnaChainFinisher ? 1.35 : 1.0))
                      : isKPlusShadow
                        ? Math.round(rig.data.attackPower * (isKPlusFinisher ? 1.4 : 1.0))
                        : isSasukeShadow
                          ? Math.max(SASUKE_SHADOW_BASE_ATTACK, rig.data.attackPower)
                          : isWarBossShadow
                            ? getWarBossShadowComboDamage(rig.data.level)
                            : rig.sCombatExtra
                              ? Math.round(rig.data.attackPower * (rig.sCombatExtra.comboIndex === 2 ? 1.32 : 0.92))
                              : isAstralEclipseFinisher
                                ? Math.round(rig.data.attackPower * 1.45)
                                : isRankKFinisher
                                  ? Math.round(rig.data.attackPower * 1.65)
                                  : rig.data.sourceEnemyId === 'citadel-boss-40'
                                    ? Math.max(FOUNDING_40_SHADOW_BASE_ATTACK, rig.data.attackPower)
                                    : isFoundingHeavySlam
                                      ? Math.round(rig.data.attackPower * 1.22)
                                      : rig.data.attackPower;
          const baseAtk = Math.round(rawBaseAtk * tokenMult * this.globalShadowPowerMultiplier);
          const hitLabel = isNocturne50Shadow
            ? isNocturne50Finisher
              ? `${rig.data.nameAr} · خسوف الهاوية القاطع!`
              : `${rig.data.nameAr} · نصل الكسوف`
            : isItachiRig
              ? isItachiSkillFinisher
                ? `${rig.data.nameAr} · تسوكيومي!`
                : (rig.attackCounter ?? 0) % 2 === 0
                  ? `${rig.data.nameAr} · الأمانتيراسو`
                  : `${rig.data.nameAr} · سيف توتسوكا`
              : isGojoShadow
                ? isGojoHollowPurple
                  ? 'GOJO SHADOW M+ · HOLLOW PURPLE!'
                  : (rig.attackCounter ?? 0) % 2 === 0
                    ? `${rig.data.nameAr} · تقنية RED`
                    : `${rig.data.nameAr} · تقنية BLUE`
                : isMuzanShadow
                  ? isMuzanDemonicExpansion
                    ? 'MUZAN SHADOW K+ · DEMONIC EXPANSION!'
                    : `${rig.data.nameAr} · سياط الدم`
                  : isTojiShadow
                    ? isTojiFlashFinisher
                      ? `${rig.data.nameAr} · الوميض والطلقة القاضية!`
                      : `${rig.data.nameAr} · الرمح المقلوب`
                    : isRagnaShadow
                      ? isRagnaChainFinisher
                        ? `${rig.data.nameAr} · إعصار السلاسل!`
                        : `${rig.data.nameAr} · النصل القرمزي`
                      : isKPlusShadow
                        ? isKPlusFinisher
                          ? `${rig.data.nameAr} · صدع K+`
                          : `${rig.data.nameAr} · نصل قرمزي`
                        : isSasukeShadow
                          ? isSasukeChidoriFinisher
                            ? 'Sasuke Shadow K+ · تشيدوري!'
                            : 'Sasuke Shadow K+ · كوساناغي'
                          : isAstralShadow
                            ? isAstralEclipseFinisher
                              ? `${rig.data.nameAr} · ASTRAL EYE!`
                              : `${rig.data.nameAr} · سيف الطاقة`
                            : isRankKFinisher
                              ? `${rig.data.nameAr} · دمار K`
                              : isFoundingHeavySlam
                                ? `${rig.data.nameAr} · سحق أسطوري`
                                : isWarBossShadow
                                  ? `${rig.data.nameAr} · كومبو ${warBossComboStep}`
                                  : rig.data.nameAr;

          const spawnImpactVfx = (pos: THREE.Vector3, heavySlash: boolean) => {
            if (isNocturne50Shadow) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, true);
              if (isNocturne50Finisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0x14b8a6, 5.4);
              }
            } else if (isItachiRig) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, true);
              hooks.combatVfx.spawnBossShockwave(
                pos,
                isItachiSkillFinisher ? 0x991b1b : 0xff5a1f,
                isItachiSkillFinisher ? 5.6 : 4.2,
              );
            } else if (isGojoShadow) {
              if (isGojoHollowPurple) {
                hooks.combatVfx.spawnGojoHollowPurple(pos);
                hooks.combatVfx.spawnGojoInfinityPulse(rig.position);
              } else if ((rig.attackCounter ?? 0) % 2 === 0) {
                hooks.combatVfx.spawnGojoRedBlast(pos);
              } else {
                hooks.combatVfx.spawnGojoBlueVortex(pos);
              }
            } else if (isMuzanShadow) {
              if (isMuzanDemonicExpansion) {
                hooks.combatVfx.spawnDemonicExpansion(pos, 5.2);
              } else {
                hooks.combatVfx.spawnSlashTrail(pos, rig.yaw, 1, 'muzan-twin-slash');
              }
            } else if (isTojiShadow) {
              hooks.combatVfx.spawnSlashTrail(pos, rig.yaw, 1, 'toji-inverted-spear');
              if (isTojiFlashFinisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0xe11d48, 4.6);
              }
            } else if (isRagnaShadow) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, true);
              if (isRagnaChainFinisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0xf43f5e, 5.2);
              }
            } else if (isKPlusShadow) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, isKPlusFinisher);
              if (isKPlusFinisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0xf43f5e, 4.6);
              }
            } else if (isSasukeShadow) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, isSasukeChidoriFinisher);
              if (isSasukeChidoriFinisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0x38bdf8, 4.2);
              }
            } else if (isAstralShadow) {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, isAstralEclipseFinisher);
              if (isAstralEclipseFinisher) {
                hooks.combatVfx.spawnBossShockwave(pos, 0xa855f7, 4.4);
              }
            } else if (isRankKDarkness) {
              hooks.combatVfx.spawnRankKAttackBurst(pos, rig.yaw, isRankKFinisher);
            } else if (rig.foundingRig) {
              hooks.combatVfx.spawnFoundingShadowAttackBurst(pos, rig.yaw, isFoundingHeavySlam);
            } else {
              hooks.combatVfx.spawnShadowSlash(pos, rig.yaw, heavySlash);
            }
          };

          if (combatGojoVoidTarget && hooks.onGojoVoidTargetHit) {
            const isHeavyShadowHit = Boolean(
              rig.data.isBossShadow ||
                isSasukeShadow ||
                isItachiRig ||
                isNocturne50Shadow ||
                isRankKFinisher ||
                isRagnaChainFinisher ||
                isTojiFlashFinisher ||
                isMuzanDemonicExpansion ||
                isGojoHollowPurple ||
                isKPlusFinisher ||
                isFoundingHeavySlam,
            );
            spawnImpactVfx(_targetTmp, isHeavyShadowHit);
            hooks.onGojoVoidTargetHit(baseAtk, rig.position, isHeavyShadowHit, hitLabel);
          } else if (combatItachiBoss && hooks.itachiBoss && hooks.itachiBoss.isFightable(Boolean(hooks.inItachiArena))) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onItachiBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatTojiBoss && hooks.tojiInvasion && hooks.tojiInvasion.isFightable()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.tojiInvasion.applyHit(baseAtk, rig.position, hitLabel);
          } else if (combatKPlusBoss && hooks.kPlusGateArena && hooks.kPlusGateArena.isFightable()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onKPlusBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatRagnaBoss && hooks.ragnaBoss && hooks.ragnaBoss.isFightable(Boolean(hooks.inRagnaArena))) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onRagnaBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatAstralBoss && hooks.astralTitan && hooks.astralTitan.isFightable(Boolean(hooks.inAstralDimension))) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onAstralBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatDarknessBoss && hooks.darknessKing && hooks.darknessKing.status === 'fighting') {
            spawnImpactVfx(hooks.darknessKing.position, true);
            hooks.onDarknessBossHit?.(
              baseAtk,
              rig.position,
              rig.data.isBossShadow || Boolean(rig.sCombatExtra) || isSasukeShadow,
              hitLabel,
            );
          } else if (combatGojoBoss && hooks.gojoBoss && hooks.gojoBoss.isAlive()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onGojoBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatSasukeBoss && hooks.sasukeBoss && hooks.sasukeBoss.isAlive()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onSasukeBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatElementalBoss && hooks.elementalBoss && hooks.elementalBoss.isAlive()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onElementalBossHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatMuzanGuard && hooks.muzanGuard && hooks.muzanGuard.isAlive()) {
            spawnImpactVfx(_targetTmp, true);
            hooks.onMuzanGuardHit?.(baseAtk, rig.position, hitLabel);
          } else if (combatDarknessMinionId) {
            spawnImpactVfx(_targetTmp, rig.data.isBossShadow || isSasukeShadow);
            hooks.onDarknessMinionHit?.(
              combatDarknessMinionId,
              baseAtk,
              rig.position,
              hitLabel,
            );
          } else if (combatBoss && hooks.firstGuardian.status === 'fighting') {
            spawnImpactVfx(hooks.firstGuardian.position, true);
            const res = hooks.firstGuardian.applyHit(
              baseAtk,
              rig.position,
              rig.data.isBossShadow || Boolean(rig.sCombatExtra) || isSasukeShadow,
              hooks.bossArena,
              hooks.bossCallbacks,
              hooks.onBossDefeatStart,
              rig.sCombatExtra ? 's-rank-shadow' : 'other',
            );
            if (res.hitApplied) {
              hooks.onFloatingDamage(
                hooks.firstGuardian.position,
                res.finalDamage,
                hitLabel,
                rig.data.isBossShadow || Boolean(rig.sCombatExtra) || isSasukeShadow ? 'special' : 'combo',
              );
            }
          } else if (combatGiant && hooks.giantInvasion && hooks.giantCallbacks) {
            spawnImpactVfx(combatGiant.position, rig.data.isBossShadow || isSasukeShadow);
            const res = hooks.giantInvasion.applyHit(
              combatGiant.id,
              baseAtk,
              rig.position,
              rig.data.isBossShadow || isSasukeShadow,
              hooks.bossArena,
              hooks.giantCallbacks,
            );
            if (res.appliedDamage > 0) {
              hooks.onFloatingDamage(
                combatGiant.position,
                res.appliedDamage,
                hitLabel,
                rig.data.isBossShadow || isSasukeShadow ? 'special' : 'combo',
              );
            }
          } else if (combatWarTarget && hooks.onHitWarTarget) {
            spawnImpactVfx(_targetTmp, rig.data.isBossShadow || isSasukeShadow);
            hooks.onHitWarTarget(
              _targetTmp,
              isRankKFinisher || isSasukeChidoriFinisher || isRagnaChainFinisher ? 5.2 : isFoundingHeavySlam ? 4.4 : 3.4,
              baseAtk,
              rig.position,
              hitLabel,
            );
          } else if (combatEnemy && combatEnemy.state !== 'defeated') {
            spawnImpactVfx(combatEnemy.position, rig.data.isBossShadow || isSasukeShadow);
            const res = hooks.npcs.applyEnemyHit(
              combatEnemy,
              baseAtk,
              rig.position,
              rig.data.isBossShadow || isSasukeShadow,
              hooks.onEnemyDefeated,
              (pos) => hooks.combatVfx.spawnDefeatPuff(pos),
            );
            if (res.hitApplied) {
              hooks.onFloatingDamage(
                combatEnemy.position,
                res.finalDamage,
                hitLabel,
                rig.data.isBossShadow || isSasukeShadow ? 'special' : 'combo',
              );
            }
          }
        }
      } else {
        // Follow player smoothly in a multi-row rear/side formation keeping the player's front view clear
        const formOff = computeShadowFormationOffset(
          i,
          this.summonedRigs.length,
          hooks.playerRotY,
        );
        const goalX = hooks.playerPos.x + formOff.x;
        const goalZ = hooks.playerPos.z + formOff.z;
        const dx = goalX - rig.position.x;
        const dz = goalZ - rig.position.z;
        const distG = Math.hypot(dx, dz);

        if (distG > 0.45) {
          const desiredYaw = Math.atan2(dx, dz);
          let yDiff = desiredYaw - rig.yaw;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          rig.yaw += yDiff * (1 - Math.exp(-10 * dt));

          const followSpd = distG > 5.0 ? 7.6 : distG > 2.2 ? 5.6 : 3.8;
          const nx = rig.position.x + Math.sin(rig.yaw) * followSpd * dt;
          const nz = rig.position.z + Math.cos(rig.yaw) * followSpd * dt;
          if (
            hooks.inGojoVoidDomain ||
            hooks.inBossArena ||
            hooks.inSecondBossWorld ||
            hooks.inAstralDimension ||
            hooks.inRagnaArena ||
            hooks.inItachiArena ||
            hooks.inMuzanTunnel ||
            hooks.inKPlusGateArena ||
            hooks.inRandomGateWorld ||
            (!hooks.physics.isRiverWater(nx, nz, rig.position.y) &&
              !hooks.physics.isPointBlocked(nx, nz, rig.position.y, 0.36, 1.7))
          ) {
            rig.position.x = nx;
            rig.position.z = nz;
            moveSpeed = followSpd;
          }
        } else {
          let yDiff = hooks.playerRotY - rig.yaw;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          rig.yaw += yDiff * (1 - Math.exp(-6 * dt));
        }
      }

      // Yield personal space around player so summoned shadows never overlap, cover, or block player
      const pDx = rig.position.x - hooks.playerPos.x;
      const pDz = rig.position.z - hooks.playerPos.z;
      const pDist = Math.hypot(pDx, pDz);
      const minPersonalRadius = 1.65;
      if (pDist < minPersonalRadius) {
        const pushDirX = pDist > 0.001 ? pDx / pDist : Math.sin(hooks.playerRotY + Math.PI + i * 0.7);
        const pushDirZ = pDist > 0.001 ? pDz / pDist : Math.cos(hooks.playerRotY + Math.PI + i * 0.7);
        const pushOut = (minPersonalRadius - pDist) * Math.min(1, dt * 10);
        rig.position.x += pushDirX * pushOut;
        rig.position.z += pushDirZ * pushOut;
      }

      // Grounding & obstacle bounds
      if (hooks.inGojoVoidDomain && hooks.gojoVoidCenter) {
        const dxV = rig.position.x - hooks.gojoVoidCenter.x;
        const dzV = rig.position.z - hooks.gojoVoidCenter.z;
        const dV = Math.hypot(dxV, dzV);
        const maxR = Math.max(2, (hooks.gojoVoidRadius ?? 18.5) - 1.4);
        if (dV > maxR && dV > 0.0001) {
          rig.position.x = hooks.gojoVoidCenter.x + (dxV / dV) * maxR;
          rig.position.z = hooks.gojoVoidCenter.z + (dzV / dV) * maxR;
        }
        rig.position.y = hooks.gojoVoidCenter.y;
      } else if (hooks.inKPlusGateArena && hooks.kPlusGateArena) {
        hooks.kPlusGateArena.resolveArenaConstraints(rig.position, 0.45);
        rig.position.y = K_PLUS_ARENA_FLOOR_Y;
      } else if (hooks.inMuzanTunnel && hooks.muzanTunnelArena) {
        hooks.muzanTunnelArena.resolveArenaConstraints(rig.position, 0.45);
        rig.position.y = MUZAN_TUNNEL_FLOOR_Y;
      } else if (hooks.inItachiArena && hooks.itachiArena) {
        hooks.itachiArena.clampPlayerInsideArena(rig.position);
        rig.position.y = ITACHI_ARENA_FLOOR_Y;
      } else if (hooks.inRagnaArena && hooks.ragnaArena) {
        hooks.ragnaArena.resolveArenaConstraints(rig.position, 0.45);
      } else if (hooks.inAstralDimension) {
        const dxA = rig.position.x - ASTRAL_ARENA_CENTER.x;
        const dzA = rig.position.z - ASTRAL_ARENA_CENTER.z;
        const dA = Math.hypot(dxA, dzA);
        const maxR = ASTRAL_ARENA_RADIUS - 2.0;
        if (dA > maxR) {
          rig.position.x = ASTRAL_ARENA_CENTER.x + (dxA / dA) * maxR;
          rig.position.z = ASTRAL_ARENA_CENTER.z + (dzA / dA) * maxR;
        }
        rig.position.y = ASTRAL_ARENA_CENTER.y;
      } else if (hooks.inSecondBossWorld) {
        const dx2 = rig.position.x - SECOND_ARENA_CENTER.x;
        const dz2 = rig.position.z - SECOND_ARENA_CENTER.z;
        const d2 = Math.hypot(dx2, dz2);
        if (d2 > 30) {
          rig.position.x = SECOND_ARENA_CENTER.x + (dx2 / d2) * 30;
          rig.position.z = SECOND_ARENA_CENTER.z + (dz2 / d2) * 30;
        }
        rig.position.y = SECOND_ARENA_CENTER.y;
      } else if (hooks.inBossArena || (rig.sCombatExtra && hooks.rescueActive && hooks.firstGuardian.status === 'fighting')) {
        hooks.bossArena.resolveArenaConstraints(rig.position, 0.45, false);
        const dxA = rig.position.x - ARENA_CENTER.x;
        const dzA = rig.position.z - ARENA_CENTER.z;
        if (Math.hypot(dxA, dzA) < 25) {
          rig.position.y = -40;
        }
      } else if (hooks.inRandomGateWorld) {
        hooks.resolveRandomGateConstraints?.(rig.position, 0.45);
        if (hooks.randomGateArenaY !== undefined) {
          rig.position.y = hooks.randomGateArenaY;
        }
      } else {
        hooks.physics.resolveHorizontal(rig.position, 0.36, 1.75);
        rig.position.y = hooks.physics.getGroundAt(rig.position.x, rig.position.z, rig.position.y + 1.2).height;
      }

      // Emerge/Summon Animation curve (Muzan first summon plays special entrance once; subsequent summons use shared emergeTimer)
      if (rig.muzanEntranceTimer && rig.muzanEntranceTimer > 0) {
        if (!rig.muzanEntranceBurstFired) {
          rig.muzanEntranceBurstFired = true;
          hooks.combatVfx.spawnDemonicExpansion(rig.position, 5.0);
        }
        const mp = 1 - rig.muzanEntranceTimer / 1.65;
        const scale = THREE.MathUtils.lerp(0.18, 1.0, Math.min(1, mp * 1.45));
        rig.root.scale.setScalar(scale);
        rig.position.y += Math.sin(Math.min(1, mp) * Math.PI) * 0.24;
      } else if (rig.emergeTimer > 0) {
        if (!rig.entranceBurstFired) {
          rig.entranceBurstFired = true;
          hooks.combatVfx.spawnShadowSummonEnergy(rig.position);
          if (rig.nocturne50Rig) {
            hooks.combatVfx.spawnBossShockwave(rig.position, 0x14b8a6, 4.8);
          }
        }
        const emergeDur = rig.nocturne50Rig ? 0.85 : rig.foundingRig ? 0.52 : 0.48;
        const ep = THREE.MathUtils.clamp(1 - rig.emergeTimer / emergeDur, 0, 1);
        const s = 0.28 + ep * 0.72;
        rig.root.scale.setScalar(s);
        rig.position.y -= (1 - ep) * 0.45;
      } else {
        rig.root.scale.setScalar(1);
      }

      // Limb & Skeletal Animations (idle, walk, run, attack, summon)
      if (rig.darknessRig) {
        const dRig = rig.darknessRig;
        const isRankK = rig.data.rank === 'K';
        dRig.chestCore.rotation.y = elapsed * (isRankK ? 3.8 : 2.2);
        for (let wi = 0; wi < dRig.auraWisps.length; wi++) {
          const w = dRig.auraWisps[wi];
          const amp = isRankK ? 0.34 : 0.22;
          const p = (isRankK ? 1.08 : 0.88) + Math.sin(elapsed * 3.5 + wi * 0.85) * amp;
          w.scale.set(p, (isRankK ? 1.12 : 0.92) + Math.cos(elapsed * 4.0 + wi) * amp, 1);
        }
        if (rig.rankKExtra) {
          const rk = rig.rankKExtra;
          rk.haloGroup.rotation.z += dt * (rig.swingTimer > 0 ? 3.2 : 1.15);
          rk.haloGroup.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.055);
          rk.groundSealOuter.rotation.z += dt * (rig.swingTimer > 0 ? 2.6 : 0.95);
          rk.groundSealInner.rotation.z -= dt * (rig.swingTimer > 0 ? 3.8 : 1.55);
          for (let oi = 0; oi < rk.orbitShards.length; oi++) {
            const ang = elapsed * (rig.swingTimer > 0 ? 3.4 : 1.75) + (oi / rk.orbitShards.length) * Math.PI * 2;
            const rad = 0.78 + Math.sin(elapsed * 2.8 + oi) * 0.08;
            const sh = rk.orbitShards[oi];
            sh.position.set(
              Math.cos(ang) * rad,
              1.05 + Math.sin(elapsed * 3.1 + oi * 1.15) * 0.24,
              Math.sin(ang) * rad,
            );
            sh.rotation.y = -ang + elapsed * 2.2;
            sh.rotation.x = Math.sin(elapsed * 2.4 + oi) * 0.35;
          }
          for (let fi = 0; fi < dRig.phase3Flames.length; fi++) {
            const fl = dRig.phase3Flames[fi];
            const fp = 1.1 + Math.sin(elapsed * 7.5 + fi * 1.3) * 0.28;
            fl.scale.set(fp, fp * 1.25, fp);
          }
          dRig.auraLight.intensity = (rig.swingTimer > 0 ? 5.2 : 3.6) + Math.sin(elapsed * 6.0) * 0.55;
        }
        if (rig.emergeTimer > 0) {
          const ep = 1 - rig.emergeTimer / 0.48;
          dRig.torsoGroup.rotation.set(THREE.MathUtils.lerp(0.35, -0.18 * Math.sin(ep * Math.PI), ep), 0, 0);
          dRig.jawGroup.rotation.x = 0.48 * Math.sin(ep * Math.PI);
          dRig.leftShoulder.rotation.set(-0.35, 0, -0.65);
          dRig.rightShoulder.rotation.set(-0.35, 0, 0.65);
        } else if (moveSpeed > 0.25) {
          rig.walkPhase += dt * (isRankK ? 9.0 : 7.8);
          const sw = Math.sin(rig.walkPhase) * 0.44;
          dRig.hipPivot.position.y = 3.55 + Math.abs(sw) * 0.14;
          dRig.leftHip.rotation.x = sw;
          dRig.rightHip.rotation.x = -sw;
          dRig.torsoGroup.rotation.set(0.12, -sw * 0.14, 0);
          dRig.leftShoulder.rotation.set(-sw * 0.4, 0, -0.18);
          if (rig.swingTimer <= 0) {
            dRig.rightShoulder.rotation.set(sw * 0.4, 0, 0.18);
          }
        } else {
          const heave = Math.sin(elapsed * 2.2 + i);
          dRig.hipPivot.position.y = 3.55 + heave * 0.06;
          dRig.leftHip.rotation.x = THREE.MathUtils.damp(dRig.leftHip.rotation.x, 0, 8, dt);
          dRig.rightHip.rotation.x = THREE.MathUtils.damp(dRig.rightHip.rotation.x, 0, 8, dt);
          dRig.torsoGroup.rotation.set(0.06 + heave * 0.04, 0, 0);
          dRig.jawGroup.rotation.x = 0.1 + Math.max(0, heave) * 0.1;
          dRig.leftShoulder.rotation.set(0.12, 0, -0.18);
          if (rig.swingTimer <= 0) {
            dRig.rightShoulder.rotation.set(0.12, 0, 0.18);
          }
        }
        if (rig.swingTimer > 0) {
          const isFinisher = isRankK && (rig.attackCounter ?? 0) % 3 === 0;
          const dur = isFinisher ? 0.4 : 0.34;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          if (isFinisher) {
            // Empowered Sovereign Roar double-arm rend
            dRig.torsoGroup.rotation.set(
              sp < 0.38 ? -0.34 : THREE.MathUtils.lerp(-0.34, 0.28, (sp - 0.38) / 0.62),
              0,
              0,
            );
            dRig.rightShoulder.rotation.set(
              sp < 0.38 ? -2.05 : THREE.MathUtils.lerp(-2.05, 0.95, (sp - 0.38) / 0.62),
              0,
              sp < 0.38 ? 1.08 : -0.36,
            );
            dRig.leftShoulder.rotation.set(
              sp < 0.38 ? -2.05 : THREE.MathUtils.lerp(-2.05, 0.95, (sp - 0.38) / 0.62),
              0,
              sp < 0.38 ? -1.08 : 0.36,
            );
            dRig.jawGroup.rotation.x = 0.72;
          } else {
            dRig.torsoGroup.rotation.y = sp < 0.35 ? -0.45 : THREE.MathUtils.lerp(-0.45, 0.55, (sp - 0.35) / 0.65);
            dRig.rightShoulder.rotation.set(
              sp < 0.35 ? -1.45 : THREE.MathUtils.lerp(-1.45, 0.85, (sp - 0.35) / 0.65),
              0,
              sp < 0.35 ? 0.95 : -0.3,
            );
            dRig.leftShoulder.rotation.set(
              sp < 0.35 ? -1.15 : THREE.MathUtils.lerp(-1.15, 0.55, (sp - 0.35) / 0.65),
              0,
              -0.3,
            );
            dRig.jawGroup.rotation.x = 0.46;
          }
        }
      } else if (rig.warBossRig) {
        const sp = rig.swingTimer > 0 ? 1 - rig.swingTimer / 0.38 : 0;
        this.warRigPool.animateRig(rig.warBossRig, moveSpeed, sp, elapsed, i * 0.9, dt);
      } else if (rig.elementalRig) {
        const eRig = rig.elementalRig;
        eRig.setActiveElement(rig.swingTimer > 0 ? 'lightning' : 'idle', rig.swingTimer > 0 ? 1.15 : 0.75);
        eRig.updateEffects(dt, elapsed);
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 8.4;
          const sw = Math.sin(rig.walkPhase) * 0.5;
          eRig.hips.position.y = 0.94 + Math.abs(Math.cos(rig.walkPhase)) * 0.04;
          eRig.leftHip.rotation.x = sw;
          eRig.rightHip.rotation.x = -sw;
          eRig.leftKnee.rotation.x = Math.max(0, -sw * 0.6);
          eRig.rightKnee.rotation.x = Math.max(0, sw * 0.6);
          eRig.leftShoulder.rotation.set(-sw * 0.55, 0, 0.14);
          if (rig.swingTimer <= 0) {
            eRig.rightShoulder.rotation.set(sw * 0.55, 0, -0.14);
          }
          eRig.torso.rotation.x = 0.12;
        } else {
          const b = Math.sin(elapsed * 2.4 + i);
          eRig.hips.position.y = 0.94 + b * 0.015;
          eRig.leftHip.rotation.x = THREE.MathUtils.damp(eRig.leftHip.rotation.x, 0, 10, dt);
          eRig.rightHip.rotation.x = THREE.MathUtils.damp(eRig.rightHip.rotation.x, 0, 10, dt);
          eRig.leftShoulder.rotation.set(b * 0.04, 0, 0.14);
          if (rig.swingTimer <= 0) {
            eRig.rightShoulder.rotation.set(-0.14 - b * 0.04, 0, -0.14);
          }
          eRig.torso.rotation.x = b * 0.03;
        }
        if (rig.swingTimer > 0) {
          const sp = 1 - rig.swingTimer / 0.34;
          eRig.rightShoulder.rotation.x = sp < 0.35 ? -1.9 : THREE.MathUtils.lerp(-1.9, 0.72, (sp - 0.35) / 0.65);
          eRig.torso.rotation.y = sp < 0.35 ? -0.35 : THREE.MathUtils.lerp(-0.35, 0.45, (sp - 0.35) / 0.65);
        } else {
          eRig.torso.rotation.y = THREE.MathUtils.damp(eRig.torso.rotation.y, 0, 10, dt);
        }
      } else if (rig.foundingRig) {
        const fRig = rig.foundingRig;
        const isRun = moveSpeed > 6.0;
        if (rig.emergeTimer > 0) {
          const ep = 1 - rig.emergeTimer / 0.48;
          fRig.upperSpine.rotation.x = THREE.MathUtils.lerp(0.45, -0.18 * Math.sin(ep * Math.PI), ep);
          fRig.jawPivot.rotation.x = 0.58 * Math.sin(ep * Math.PI);
          fRig.leftShoulder.rotation.set(-0.4, 0, 0.68);
          fRig.rightShoulder.rotation.set(-0.4, 0, -0.68);
          fRig.mawGlowMat.emissiveIntensity = 3.2 * Math.sin(ep * Math.PI) + 0.9;
        } else if (moveSpeed > 0.25) {
          rig.walkPhase += dt * (isRun ? 9.2 : 6.4);
          const swing = Math.sin(rig.walkPhase) * (isRun ? 0.52 : 0.38);
          fRig.leftHip.rotation.x = swing;
          fRig.leftKnee.rotation.x = Math.max(0.08, -swing * 0.65);
          fRig.rightHip.rotation.x = -swing;
          fRig.rightKnee.rotation.x = Math.max(0.08, swing * 0.65);
          fRig.lowerSpine.rotation.set(isRun ? 0.22 : 0.12, -swing * 0.14, 0);
          fRig.upperSpine.rotation.set(isRun ? 0.14 : 0.08, -swing * 0.1, 0);
          fRig.leftShoulder.rotation.set(-0.2 - swing * 0.45, 0, 0.22);
          fRig.leftElbow.rotation.x = -0.35;
          if (rig.swingTimer <= 0) {
            fRig.rightShoulder.rotation.set(-0.2 + swing * 0.45, 0, -0.22);
            fRig.rightElbow.rotation.x = -0.35;
            fRig.mawGlowMat.emissiveIntensity = 1.25 + Math.abs(swing) * 0.8;
          }
          fRig.hips.position.y = 3.5 + Math.abs(Math.cos(rig.walkPhase)) * 0.1;
        } else {
          const heave = Math.sin(elapsed * 2.2 + i);
          fRig.hips.position.y = 3.55 + heave * 0.05;
          fRig.leftHip.rotation.x = THREE.MathUtils.damp(fRig.leftHip.rotation.x, -0.04, 8, dt);
          fRig.rightHip.rotation.x = THREE.MathUtils.damp(fRig.rightHip.rotation.x, -0.04, 8, dt);
          fRig.lowerSpine.rotation.set(0.08 + heave * 0.03, 0, 0);
          fRig.upperSpine.rotation.set(0.06 + heave * 0.025, 0, 0);
          fRig.jawPivot.rotation.x = 0.12 + Math.max(0, heave) * 0.07;
          fRig.leftShoulder.rotation.set(-0.22, 0, 0.24 + heave * 0.04);
          if (rig.swingTimer <= 0) {
            fRig.rightShoulder.rotation.set(-0.22, 0, -0.24 - heave * 0.04);
            fRig.mawGlowMat.emissiveIntensity = 1.05 + Math.max(0, heave) * 0.65;
          }
        }

        if (rig.swingTimer > 0) {
          const strikeIdx = (rig.attackCounter ?? 1) % 3;
          const isHeavySlam = strikeIdx === 0;
          const dur = isHeavySlam ? 0.4 : 0.34;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          if (isHeavySlam) {
            // Double-claw overhead Founding Titan slam with full jaw roar
            fRig.upperSpine.rotation.set(
              sp < 0.38 ? -0.32 : THREE.MathUtils.lerp(-0.32, 0.34, (sp - 0.38) / 0.62),
              0,
              0,
            );
            fRig.rightShoulder.rotation.set(
              sp < 0.38 ? -2.25 : THREE.MathUtils.lerp(-2.25, 0.78, (sp - 0.38) / 0.62),
              0,
              sp < 0.38 ? -0.58 : -0.18,
            );
            fRig.leftShoulder.rotation.set(
              sp < 0.38 ? -2.25 : THREE.MathUtils.lerp(-2.25, 0.78, (sp - 0.38) / 0.62),
              0,
              sp < 0.38 ? 0.58 : 0.18,
            );
            fRig.jawPivot.rotation.x = 0.66;
            fRig.mawGlowMat.emissiveIntensity = 4.2;
          } else if (strikeIdx === 2) {
            // Alternating left-hand claw rend
            fRig.upperSpine.rotation.y = sp < 0.35 ? 0.45 : THREE.MathUtils.lerp(0.45, -0.58, (sp - 0.35) / 0.65);
            fRig.leftShoulder.rotation.set(
              sp < 0.35 ? -1.85 : THREE.MathUtils.lerp(-1.85, 0.65, (sp - 0.35) / 0.65),
              0,
              0.35,
            );
            fRig.rightShoulder.rotation.set(
              sp < 0.35 ? -1.3 : THREE.MathUtils.lerp(-1.3, 0.3, (sp - 0.35) / 0.65),
              0,
              -0.35,
            );
            fRig.jawPivot.rotation.x = 0.46;
            fRig.mawGlowMat.emissiveIntensity = 3.1;
          } else {
            // Signature right-hand claw rend (preserves original motion)
            fRig.upperSpine.rotation.y = sp < 0.35 ? -0.45 : THREE.MathUtils.lerp(-0.45, 0.58, (sp - 0.35) / 0.65);
            fRig.rightShoulder.rotation.set(
              sp < 0.35 ? -1.85 : THREE.MathUtils.lerp(-1.85, 0.65, (sp - 0.35) / 0.65),
              0,
              -0.35,
            );
            fRig.leftShoulder.rotation.set(
              sp < 0.35 ? -1.35 : THREE.MathUtils.lerp(-1.35, 0.35, (sp - 0.35) / 0.65),
              0,
              0.35,
            );
            fRig.jawPivot.rotation.x = 0.44;
            fRig.mawGlowMat.emissiveIntensity = 3.1;
          }
        }

        fRig.updateAura(
          elapsed,
          dt,
          rig.emergeTimer > 0 ? 1.9 : rig.swingTimer > 0 ? 1.85 : isRun ? 1.3 : 1.0,
        );
      } else if (rig.giantRig) {
        const gRig = rig.giantRig;
        if (rig.emergeTimer > 0) {
          const ep = 1 - rig.emergeTimer / 0.46;
          gRig.spine.rotation.x = THREE.MathUtils.lerp(0.38, -0.2 * Math.sin(ep * Math.PI), ep);
          gRig.jawPivot.rotation.x = 0.5 * Math.sin(ep * Math.PI);
          gRig.leftShoulder.rotation.set(-0.45, 0, 0.68);
          gRig.rightShoulder.rotation.set(-0.45, 0, -0.68);
        } else if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 7.2;
          const swing = Math.sin(rig.walkPhase) * 0.52;
          gRig.leftHip.rotation.x = swing;
          gRig.leftKnee.rotation.x = Math.max(0.05, -swing * 0.55 + 0.22);
          gRig.rightHip.rotation.x = -swing;
          gRig.rightKnee.rotation.x = Math.max(0.05, swing * 0.55 + 0.22);
          gRig.hips.position.y = 2.34 + Math.abs(Math.cos(rig.walkPhase)) * 0.08;
          gRig.spine.rotation.set(0.14, -swing * 0.12, 0);
          gRig.leftShoulder.rotation.set(-0.15 - swing * 0.48, 0, 0.2);
          if (rig.swingTimer <= 0) {
            gRig.rightShoulder.rotation.set(-0.15 + swing * 0.48, 0, -0.2);
          }
        } else {
          const breath = Math.sin(elapsed * 2.3 + i);
          gRig.hips.position.y = 2.36 + breath * 0.03;
          gRig.leftHip.rotation.x = THREE.MathUtils.damp(gRig.leftHip.rotation.x, 0, 8, dt);
          gRig.rightHip.rotation.x = THREE.MathUtils.damp(gRig.rightHip.rotation.x, 0, 8, dt);
          gRig.leftKnee.rotation.x = 0.08;
          gRig.rightKnee.rotation.x = 0.08;
          gRig.spine.rotation.set(0.06 + breath * 0.03, 0, 0);
          gRig.jawPivot.rotation.x = 0.08 + Math.max(0, breath) * 0.06;
          gRig.leftShoulder.rotation.set(-0.12, 0, 0.18 + breath * 0.03);
          if (rig.swingTimer <= 0) {
            gRig.rightShoulder.rotation.set(-0.12, 0, -0.18 - breath * 0.03);
          }
        }

        if (rig.swingTimer > 0) {
          const sp = 1 - rig.swingTimer / 0.34;
          gRig.spine.rotation.set(0.28, sp < 0.35 ? -0.58 : THREE.MathUtils.lerp(-0.58, 0.72, (sp - 0.35) / 0.65), 0);
          gRig.rightShoulder.rotation.set(
            sp < 0.35 ? -2.05 : THREE.MathUtils.lerp(-2.05, 0.65, (sp - 0.35) / 0.65),
            0,
            -0.32,
          );
          gRig.leftShoulder.rotation.set(
            sp < 0.35 ? -1.45 : THREE.MathUtils.lerp(-1.45, 0.3, (sp - 0.35) / 0.65),
            0,
            0.32,
          );
          gRig.jawPivot.rotation.x = 0.45;
        }
      } else if (rig.sasukeRig) {
        const sRig = rig.sasukeRig;
        const isChidoriStrike = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        sRig.setWeaponDrawn(true);
        sRig.setChidoriIntensity(isChidoriStrike ? 1.15 : 0, elapsed);
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 11.5;
          const sw = Math.sin(rig.walkPhase) * 0.62;
          sRig.hips.position.y = 0.96 + Math.abs(Math.sin(rig.walkPhase)) * 0.055;
          sRig.torso.rotation.set(0.24, 0, 0);
          sRig.leftHip.rotation.x = sw;
          sRig.rightHip.rotation.x = -sw;
          sRig.leftKnee.rotation.x = Math.max(0, -sw * 0.72);
          sRig.rightKnee.rotation.x = Math.max(0, sw * 0.72);
          sRig.leftShoulder.rotation.set(-0.2 - sw * 0.42, 0, 0.24);
          sRig.leftElbow.rotation.x = -0.45;
          if (rig.swingTimer <= 0) {
            sRig.rightShoulder.rotation.set(0.32, 0, -0.26);
            sRig.rightElbow.rotation.x = -0.3;
          }
          sRig.ropeTailL.rotation.x = 0.14 + Math.sin(rig.walkPhase) * 0.16;
          sRig.ropeTailR.rotation.x = 0.14 - Math.sin(rig.walkPhase) * 0.16;
        } else {
          const b = Math.sin(elapsed * 2.5 + i);
          sRig.hips.position.y = 0.96 + b * 0.015;
          sRig.torso.rotation.set(0.05, 0, 0);
          sRig.leftHip.rotation.x = THREE.MathUtils.damp(sRig.leftHip.rotation.x, 0, 10, dt);
          sRig.rightHip.rotation.x = THREE.MathUtils.damp(sRig.rightHip.rotation.x, 0, 10, dt);
          sRig.leftKnee.rotation.x = 0.04;
          sRig.rightKnee.rotation.x = 0.04;
          sRig.leftShoulder.rotation.set(0.08, 0, 0.18 + b * 0.02);
          sRig.leftElbow.rotation.x = -0.28;
          if (rig.swingTimer <= 0) {
            sRig.rightShoulder.rotation.set(0.18, 0, -0.22);
            sRig.rightElbow.rotation.x = -0.25;
          }
          sRig.ropeTailL.rotation.x = 0.03 + b * 0.03;
          sRig.ropeTailR.rotation.x = 0.03 - b * 0.03;
        }
        if (rig.swingTimer > 0) {
          const sp = Math.min(1, 1 - rig.swingTimer / 0.34);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          sRig.torso.rotation.y = dir * (-0.42 + sp * 0.98);
          sRig.rightShoulder.rotation.set(-1.35 + sp * 2.15, dir * 0.38, -0.32);
          sRig.rightElbow.rotation.x = -0.22;
          if (isChidoriStrike) {
            sRig.leftShoulder.rotation.set(-1.35, 0, 0.12);
            sRig.leftElbow.rotation.x = -0.1;
          }
        }
      } else if (rig.muzanRig) {
        const mRig = rig.muzanRig;
        const inSpecialEntrance = Boolean(rig.muzanEntranceTimer && rig.muzanEntranceTimer > 0);
        const isDemonicExpansion = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        mRig.setAuraIntensity(inSpecialEntrance ? 1.5 : isDemonicExpansion ? 1.45 : rig.swingTimer > 0 ? 1.1 : 0.65, elapsed);

        if (inSpecialEntrance && rig.muzanEntranceTimer) {
          const mp = 1 - rig.muzanEntranceTimer / 1.65;
          mRig.hips.position.y = 0.98 + Math.sin(mp * Math.PI) * 0.14;
          mRig.torso.rotation.set(-0.18 * Math.sin(mp * Math.PI), mp * Math.PI * 2, 0);
          mRig.head.rotation.x = 0.18 * Math.sin(mp * Math.PI);
          mRig.leftShoulder.rotation.set(-1.35 * Math.sin(mp * Math.PI), 0, 0.95 * Math.sin(mp * Math.PI));
          mRig.rightShoulder.rotation.set(-1.35 * Math.sin(mp * Math.PI), 0, -0.95 * Math.sin(mp * Math.PI));
          mRig.coatCape.rotation.x = 0.45 * Math.sin(mp * Math.PI);
          mRig.coatTailL.rotation.z = -0.28 * Math.sin(mp * Math.PI);
          mRig.coatTailR.rotation.z = 0.28 * Math.sin(mp * Math.PI);
          mRig.setTendrilAttack(1.25 * Math.sin(mp * Math.PI), elapsed * 18, 1.0, 1.3 * Math.sin(mp * Math.PI), 1.3 * Math.sin(mp * Math.PI));
        } else if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 11.8;
          const sw = Math.sin(rig.walkPhase) * 0.56;
          mRig.hips.position.y = 0.98 + Math.abs(Math.sin(rig.walkPhase)) * 0.045;
          mRig.torso.rotation.set(0.18, 0, 0);
          mRig.head.rotation.x = 0.04;
          mRig.leftHip.rotation.x = sw;
          mRig.rightHip.rotation.x = -sw;
          mRig.leftKnee.rotation.x = Math.max(0, -sw * 0.72);
          mRig.rightKnee.rotation.x = Math.max(0, sw * 0.72);
          mRig.leftShoulder.rotation.set(-0.2 - sw * 0.35, 0, 0.22);
          mRig.leftElbow.rotation.x = -0.32;
          if (rig.swingTimer <= 0) {
            mRig.rightShoulder.rotation.set(-0.2 + sw * 0.35, 0, -0.22);
            mRig.rightElbow.rotation.x = -0.32;
            mRig.setTendrilAttack(0.38, elapsed * 5.0, 0.2, 0.14, 0.14);
          }
          mRig.coatCape.rotation.x = 0.2 + Math.abs(sw) * 0.35;
        } else {
          const b = Math.sin(elapsed * 2.4 + i);
          mRig.hips.position.y = 0.98 + b * 0.016;
          mRig.torso.rotation.set(0.04, 0, 0);
          mRig.head.rotation.x = 0.05 + b * 0.025;
          mRig.leftHip.rotation.x = THREE.MathUtils.damp(mRig.leftHip.rotation.x, 0, 10, dt);
          mRig.rightHip.rotation.x = THREE.MathUtils.damp(mRig.rightHip.rotation.x, 0, 10, dt);
          mRig.leftKnee.rotation.x = 0.06;
          mRig.rightKnee.rotation.x = 0.06;
          mRig.leftShoulder.rotation.set(0.08, 0, 0.16);
          mRig.leftElbow.rotation.x = -0.24;
          if (rig.swingTimer <= 0) {
            mRig.rightShoulder.rotation.set(-0.08, 0, -0.16);
            mRig.rightElbow.rotation.x = -0.24;
            mRig.setTendrilAttack(0.24, elapsed * 2.8, 0.08, 0.08, 0.08);
          }
          mRig.coatCape.rotation.x = 0.14 + b * 0.04;
        }

        if (!inSpecialEntrance && rig.swingTimer > 0) {
          const dur = isDemonicExpansion ? 0.42 : 0.32;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          if (isDemonicExpansion) {
            mRig.hips.position.y = 1.06 + Math.sin(sp * Math.PI) * 0.1;
            mRig.torso.rotation.set(-0.12 * Math.sin(sp * Math.PI), sp * Math.PI * 2, 0);
            mRig.leftShoulder.rotation.set(-1.35 * Math.sin(sp * Math.PI), 0, 0.85);
            mRig.rightShoulder.rotation.set(-1.35 * Math.sin(sp * Math.PI), 0, -0.85);
            mRig.coatCape.rotation.x = 0.52;
            mRig.setTendrilAttack(1.32, elapsed * 24, 1.0, 1.38, 1.38);
          } else {
            mRig.torso.rotation.y = dir * (-0.52 + sp * 1.3);
            mRig.rightShoulder.rotation.set(-1.45 + sp * 2.1, dir * 0.45, -0.35);
            mRig.leftShoulder.rotation.set(-1.15 + sp * 1.65, -dir * 0.35, 0.35);
            mRig.setTendrilAttack(1.05, elapsed * 17, 0.75, 1.25, 0.95);
          }
        }
      } else if (rig.tojiRig) {
        const tRig = rig.tojiRig;
        const isFlashFinisher = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        tRig.setGunVisible(isFlashFinisher);
        tRig.setOverdrive(isFlashFinisher ? 1.45 : rig.swingTimer > 0 ? 1.0 : 0.45);
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 13.0;
          const sw = Math.sin(rig.walkPhase) * 0.68;
          tRig.hips.position.y = 0.94 + Math.abs(Math.sin(rig.walkPhase)) * 0.05;
          tRig.torso.rotation.set(0.28, 0, 0);
          tRig.leftHip.rotation.x = sw;
          tRig.rightHip.rotation.x = -sw;
          tRig.leftKnee.rotation.x = Math.max(0, -sw * 0.78);
          tRig.rightKnee.rotation.x = Math.max(0, sw * 0.78);
          tRig.leftShoulder.rotation.set(-0.25 - sw * 0.45, 0, 0.22);
          tRig.leftElbow.rotation.x = -0.38;
          if (rig.swingTimer <= 0) {
            tRig.rightShoulder.rotation.set(0.32, 0, -0.26);
            tRig.rightElbow.rotation.x = -0.28;
          }
        } else {
          const b = Math.sin(elapsed * 2.8 + i);
          tRig.hips.position.y = 0.94 + b * 0.014;
          tRig.torso.rotation.set(0.06, 0, 0);
          tRig.leftHip.rotation.x = THREE.MathUtils.damp(tRig.leftHip.rotation.x, 0, 12, dt);
          tRig.rightHip.rotation.x = THREE.MathUtils.damp(tRig.rightHip.rotation.x, 0, 12, dt);
          tRig.leftKnee.rotation.x = 0.05;
          tRig.rightKnee.rotation.x = 0.05;
          tRig.leftShoulder.rotation.set(0.08, 0, 0.16 + b * 0.02);
          tRig.leftElbow.rotation.x = -0.22;
          if (rig.swingTimer <= 0) {
            tRig.rightShoulder.rotation.set(0.18, 0, -0.22);
            tRig.rightElbow.rotation.x = -0.26;
          }
        }
        if (rig.swingTimer > 0) {
          const dur = isFlashFinisher ? 0.34 : 0.28;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          tRig.torso.rotation.y = dir * (-0.52 + sp * 1.28);
          tRig.rightShoulder.rotation.set(-1.55 + sp * 2.38, dir * 0.48, -0.32);
          tRig.rightElbow.rotation.x = -0.18;
          if (isFlashFinisher) {
            tRig.leftShoulder.rotation.set(-1.38, 0, 0.12);
            tRig.leftElbow.rotation.x = -0.06;
          }
        }
      } else if (rig.ragnaRig) {
        const rRig = rig.ragnaRig;
        const isChainFinisher = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        rRig.setWeaponDrawn(true);
        rRig.setOverdrive(isChainFinisher ? 1.55 : rig.swingTimer > 0 ? 1.05 : 0.65, elapsed);
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 11.2;
          const sw = Math.sin(rig.walkPhase) * 0.56;
          rRig.hips.position.y = 1.02 + Math.abs(Math.sin(rig.walkPhase)) * 0.055;
          rRig.torso.rotation.set(0.22, 0, 0);
          rRig.leftHip.rotation.x = sw;
          rRig.rightHip.rotation.x = -sw;
          rRig.leftKnee.rotation.x = Math.max(0, -sw * 0.7);
          rRig.rightKnee.rotation.x = Math.max(0, sw * 0.7);
          rRig.leftShoulder.rotation.set(-0.22 - sw * 0.42, 0, 0.28);
          if (rig.swingTimer <= 0) {
            rRig.rightShoulder.rotation.set(0.35, 0, -0.32);
          }
          rRig.leftChainWhip.rotation.z = Math.sin(rig.walkPhase) * 0.25;
        } else {
          const b = Math.sin(elapsed * 2.6 + i);
          rRig.hips.position.y = 1.02 + b * 0.02;
          rRig.torso.rotation.set(0.06, 0, 0);
          rRig.leftHip.rotation.x = THREE.MathUtils.damp(rRig.leftHip.rotation.x, 0, 10, dt);
          rRig.rightHip.rotation.x = THREE.MathUtils.damp(rRig.rightHip.rotation.x, 0, 10, dt);
          rRig.leftKnee.rotation.x = 0.05;
          rRig.rightKnee.rotation.x = 0.05;
          rRig.leftShoulder.rotation.set(0.12, 0, 0.26 + b * 0.03);
          if (rig.swingTimer <= 0) {
            rRig.rightShoulder.rotation.set(0.22, 0, -0.3);
          }
          rRig.leftChainWhip.rotation.z = Math.sin(elapsed * 2.4) * 0.12;
        }
        if (rig.swingTimer > 0) {
          const dur = isChainFinisher ? 0.4 : 0.34;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          rRig.torso.rotation.y = dir * (-0.5 + sp * 1.25);
          rRig.rightShoulder.rotation.set(-1.55 + sp * 2.35, dir * 0.45, -0.35);
          rRig.chainTrail.rotation.y = Math.sin(sp * Math.PI * 2) * 0.9;
          if (isChainFinisher) {
            rRig.leftShoulder.rotation.set(-1.25, 0, 1.15);
            rRig.leftChainWhip.rotation.y = sp * Math.PI * 4;
          }
        }
      } else if (rig.astralRig) {
        const aRig = rig.astralRig;
        const isEclipseFinisher = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        aRig.setPhaseVisuals(isEclipseFinisher ? 3 : 2, elapsed);
        aRig.animateAmbient(elapsed, dt, isEclipseFinisher ? 3 : 2);
        aRig.setSwordOvercharge(isEclipseFinisher ? 1.35 : rig.swingTimer > 0 ? 1.0 : 0.45, elapsed);
        aRig.setEyeBurst(isEclipseFinisher ? 0.95 : rig.swingTimer > 0 ? 0.5 : 0.18, elapsed);

        // Grounded walk/run stride cycle matching standard shadow companions while preserving Astral identity
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * Math.max(6.2, moveSpeed * 1.45);
          const sw = Math.sin(rig.walkPhase) * 0.52;
          aRig.leftHip.rotation.x = sw;
          aRig.rightHip.rotation.x = -sw;
          aRig.leftKnee.rotation.x = Math.max(0, -sw * 0.7);
          aRig.rightKnee.rotation.x = Math.max(0, sw * 0.7);
          aRig.leftShoulder.rotation.set(-sw * 0.45, 0, -0.18);
          aRig.leftElbow.rotation.x = -0.25;
          aRig.torso.rotation.x = THREE.MathUtils.damp(aRig.torso.rotation.x, 0.14, 9, dt);
          aRig.bodyPivot.position.y = Math.abs(Math.cos(rig.walkPhase)) * 0.14;
        } else {
          aRig.leftHip.rotation.x = THREE.MathUtils.damp(aRig.leftHip.rotation.x, 0, 10, dt);
          aRig.rightHip.rotation.x = THREE.MathUtils.damp(aRig.rightHip.rotation.x, 0, 10, dt);
          aRig.leftKnee.rotation.x = THREE.MathUtils.damp(aRig.leftKnee.rotation.x, 0, 10, dt);
          aRig.rightKnee.rotation.x = THREE.MathUtils.damp(aRig.rightKnee.rotation.x, 0, 10, dt);
          aRig.leftShoulder.rotation.set(
            THREE.MathUtils.damp(aRig.leftShoulder.rotation.x, 0.06, 9, dt),
            0,
            THREE.MathUtils.damp(aRig.leftShoulder.rotation.z, -0.18, 9, dt),
          );
          aRig.leftElbow.rotation.x = THREE.MathUtils.damp(aRig.leftElbow.rotation.x, -0.18, 9, dt);
          aRig.torso.rotation.x = THREE.MathUtils.damp(aRig.torso.rotation.x, 0.03, 9, dt);
          aRig.bodyPivot.position.y = Math.sin(elapsed * 2.4 + i) * 0.06;
        }

        if (rig.swingTimer > 0) {
          const dur = isEclipseFinisher ? 0.4 : 0.34;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          if (isEclipseFinisher) {
            aRig.torso.rotation.x = sp < 0.36 ? -0.28 : THREE.MathUtils.lerp(-0.28, 0.28, (sp - 0.36) / 0.64);
            aRig.torso.rotation.y = dir * (-0.42 + sp * 1.15);
            aRig.rightShoulder.rotation.set(
              sp < 0.36 ? -2.05 : THREE.MathUtils.lerp(-2.05, 0.85, (sp - 0.36) / 0.64),
              dir * 0.35,
              0.42 * dir,
            );
            aRig.leftShoulder.rotation.set(-0.95, 0, -0.55);
          } else {
            aRig.torso.rotation.y = dir * (-0.55 + sp * 1.2);
            aRig.rightShoulder.rotation.set(-1.55 + sp * 2.25, dir * 0.38, 0.45 * dir);
          }
          aRig.rightElbow.rotation.x = -0.18;
        } else {
          aRig.torso.rotation.y = THREE.MathUtils.damp(aRig.torso.rotation.y, 0, 9, dt);
          aRig.rightShoulder.rotation.set(
            THREE.MathUtils.damp(aRig.rightShoulder.rotation.x, -0.18, 9, dt),
            0,
            THREE.MathUtils.damp(aRig.rightShoulder.rotation.z, 0.22, 9, dt),
          );
          aRig.rightElbow.rotation.x = THREE.MathUtils.damp(aRig.rightElbow.rotation.x, -0.22, 9, dt);
        }
      } else if (rig.itachiRig) {
        const iRig = rig.itachiRig;
        const isSkillFinisher = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        const dur = isSkillFinisher ? 0.42 : 0.34;
        const pulse = rig.swingTimer > 0 ? Math.min(1, 1 - rig.swingTimer / dur) : 0;
        const attackKind: 'totsuka' | 'amaterasu' | 'tsukuyomi' | 'none' =
          rig.swingTimer > 0
            ? isSkillFinisher
              ? 'tsukuyomi'
              : (rig.attackCounter ?? 0) % 2 === 0
                ? 'amaterasu'
                : 'totsuka'
            : 'none';
        iRig.setSusanooForm(true);
        iRig.setYataDefense(moveSpeed <= 0.25 && rig.swingTimer <= 0);
        iRig.updateAnimation(dt, elapsed, {
          isMoving: moveSpeed > 0.25,
          attackPulse: pulse,
          attackKind,
          yataActive: moveSpeed <= 0.25 && rig.swingTimer <= 0,
        });
      } else if (rig.gojoRig) {
        const gRig = rig.gojoRig;
        const isPurpleStrike = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        const isRedStrike = rig.swingTimer > 0 && !isPurpleStrike && (rig.attackCounter ?? 0) % 2 === 0;
        const isBlueStrike = rig.swingTimer > 0 && !isPurpleStrike && (rig.attackCounter ?? 0) % 2 === 1;
        gRig.setTechniqueVisuals({
          infinity: 0,
          purple: isPurpleStrike ? 1.15 : 0,
          red: isRedStrike ? 1.0 : 0,
          blue: isBlueStrike ? 1.0 : 0,
          timeSec: elapsed,
        });
        gRig.infinityDome.visible = false;
        gRig.infinityRing.visible = false;
        gRig.auraRing.visible = false;
        gRig.setHandPose({
          mode: isPurpleStrike ? 'purple' : isRedStrike ? 'red' : isBlueStrike ? 'blue' : 'idle',
          infinityLevel: 0,
          timeSec: elapsed,
        });
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 11.4;
          const sw = Math.sin(rig.walkPhase) * 0.56;
          gRig.hips.position.y = 0.96 + Math.abs(Math.sin(rig.walkPhase)) * 0.045;
          gRig.torso.rotation.set(0.18, 0, 0);
          gRig.leftHip.rotation.x = sw;
          gRig.rightHip.rotation.x = -sw;
          gRig.leftKnee.rotation.x = Math.max(0, -sw * 0.72);
          gRig.rightKnee.rotation.x = Math.max(0, sw * 0.72);
          if (rig.swingTimer <= 0) {
            gRig.leftShoulder.rotation.set(-0.2 - sw * 0.35, 0, 0.18);
            gRig.leftElbow.rotation.x = -0.3;
            gRig.rightShoulder.rotation.set(-0.2 + sw * 0.35, 0, -0.18);
            gRig.rightElbow.rotation.x = -0.3;
          }
        } else {
          const b = Math.sin(elapsed * 2.4 + i);
          gRig.hips.position.y = 0.96 + b * 0.016;
          gRig.torso.rotation.set(0.04, 0, 0);
          gRig.leftHip.rotation.x = THREE.MathUtils.damp(gRig.leftHip.rotation.x, 0, 10, dt);
          gRig.rightHip.rotation.x = THREE.MathUtils.damp(gRig.rightHip.rotation.x, 0, 10, dt);
          gRig.leftKnee.rotation.x = 0.04;
          gRig.rightKnee.rotation.x = 0.04;
          if (rig.swingTimer <= 0) {
            gRig.leftShoulder.rotation.set(-0.18 + b * 0.03, 0, 0.16);
            gRig.leftElbow.rotation.x = -0.36;
            gRig.rightShoulder.rotation.set(-0.52 - b * 0.03, 0, -0.14);
            gRig.rightElbow.rotation.x = -0.45;
          }
        }
        if (rig.swingTimer > 0) {
          const dur = isPurpleStrike ? 0.42 : 0.32;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const dir = (rig.attackCounter ?? 0) % 2 === 0 ? 1 : -1;
          if (isPurpleStrike) {
            gRig.torso.rotation.set(-0.1, 0, 0);
            gRig.rightShoulder.rotation.set(-1.35 + sp * 0.35, 0, -0.12);
            gRig.leftShoulder.rotation.set(-1.35 + sp * 0.35, 0, 0.12);
            gRig.rightElbow.rotation.x = -0.12;
            gRig.leftElbow.rotation.x = -0.12;
          } else {
            gRig.torso.rotation.y = dir * (-0.38 + sp * 0.92);
            gRig.rightShoulder.rotation.set(-1.3 + sp * 1.1, dir * 0.25, -0.2);
            gRig.leftShoulder.rotation.set(-0.55, 0, 0.22);
            gRig.rightElbow.rotation.x = -0.16;
          }
        } else {
          gRig.torso.rotation.y = THREE.MathUtils.damp(gRig.torso.rotation.y, 0, 10, dt);
        }
      } else if (rig.kPlusRig) {
        const kRig = rig.kPlusRig;
        kRig.haloRing.rotation.z += dt * (rig.swingTimer > 0 ? 3.2 : 1.15);
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 9.0;
          const sw = Math.sin(rig.walkPhase) * 0.48;
          kRig.hips.position.y = 1.48 + Math.abs(Math.sin(rig.walkPhase)) * 0.08;
          kRig.leftHip.rotation.x = sw;
          kRig.rightHip.rotation.x = -sw;
          kRig.torso.rotation.set(0.14, 0, 0);
          kRig.leftShoulder.rotation.set(-sw * 0.42, 0, 0.16);
          if (rig.swingTimer <= 0) {
            kRig.rightShoulder.rotation.set(sw * 0.42, 0, -0.16);
          }
        } else {
          const b = Math.sin(elapsed * 2.2 + i);
          kRig.hips.position.y = 1.48 + b * 0.03;
          kRig.leftHip.rotation.x = THREE.MathUtils.damp(kRig.leftHip.rotation.x, 0, 10, dt);
          kRig.rightHip.rotation.x = THREE.MathUtils.damp(kRig.rightHip.rotation.x, 0, 10, dt);
          kRig.torso.rotation.set(0.04, 0, 0);
          kRig.leftShoulder.rotation.set(0.08, 0, 0.16);
          if (rig.swingTimer <= 0) {
            kRig.rightShoulder.rotation.set(-0.18, 0, -0.16);
          }
        }
        if (rig.swingTimer > 0) {
          const isFinisher = (rig.attackCounter ?? 0) % 3 === 0;
          const dur = isFinisher ? 0.4 : 0.32;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          kRig.torso.rotation.y = sp < 0.35 ? -0.45 : THREE.MathUtils.lerp(-0.45, 0.55, (sp - 0.35) / 0.65);
          kRig.rightShoulder.rotation.set(
            sp < 0.35 ? -1.85 : THREE.MathUtils.lerp(-1.85, 0.72, (sp - 0.35) / 0.65),
            0,
            -0.25,
          );
        } else {
          kRig.torso.rotation.y = THREE.MathUtils.damp(kRig.torso.rotation.y, 0, 10, dt);
        }
      } else if (rig.nocturne50Rig) {
        const nRig = rig.nocturne50Rig;
        const isFinisher = rig.swingTimer > 0 && (rig.attackCounter ?? 0) % 3 === 0;
        const activeNow = rig.swingTimer > 0 || moveSpeed > 0.25;
        nRig.updateExtra?.(elapsed, dt, activeNow, isFinisher ? 1.65 : rig.swingTimer > 0 ? 1.25 : 0.9);
        if (rig.emergeTimer > 0) {
          const ep = Math.min(1, Math.max(0, 1 - rig.emergeTimer / 0.85));
          nRig.updateCombatAnim?.('entry', ep, elapsed, rig.attackCounter ?? 0);
        } else if (rig.swingTimer > 0) {
          const dur = isFinisher ? 0.44 : 0.34;
          const sp = Math.min(1, 1 - rig.swingTimer / dur);
          const kind = isFinisher ? 'skill' : (rig.attackCounter ?? 0) % 2 === 0 ? 'heavy' : 'basic';
          nRig.updateCombatAnim?.(kind, sp, elapsed, rig.attackCounter ?? 0);
        } else if (moveSpeed > 0.25) {
          rig.walkPhase += dt * 9.5;
          nRig.updateCombatAnim?.('walk', rig.walkPhase, elapsed, 0);
        } else {
          nRig.updateCombatAnim?.('idle', 0, elapsed, 0);
        }
      } else {
        if (moveSpeed > 0.25) {
          rig.walkPhase += dt * moveSpeed * 2.2;
          const swing = Math.sin(rig.walkPhase) * 0.58;
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftArm.rotation.x = -swing * 0.65;
          if (rig.swingTimer <= 0) {
            rig.rightArm.rotation.x = swing * 0.65;
          }
          rig.bodyPivot.position.y = Math.abs(Math.cos(rig.walkPhase)) * 0.05;
        } else {
          rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
          rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 10, dt);
          if (rig.swingTimer <= 0) {
            rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.18, 10, dt);
          }
          rig.bodyPivot.position.y = Math.sin(elapsed * 2.4 + i) * 0.04;
        }

        if (rig.swingTimer > 0) {
          const sp = 1 - rig.swingTimer / 0.34;
          rig.rightArm.rotation.x = sp < 0.35 ? -1.9 : THREE.MathUtils.lerp(-1.9, 0.72, (sp - 0.35) / 0.65);
        }
        if (rig.sCombatExtra) {
          const extra = rig.sCombatExtra;
          const capeFlutter = moveSpeed > 0.5 ? 0.32 + Math.sin(elapsed * 11) * 0.14 : 0.14 + Math.sin(elapsed * 3.2) * 0.06;
          extra.capeGroup.rotation.x = capeFlutter;
          extra.coreMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 5.2) * 0.22;
          if (rig.swingTimer > 0) {
            const comboSpin = extra.comboIndex === 2 ? Math.sin((1 - rig.swingTimer / 0.42) * Math.PI) * 0.9 : 0;
            rig.leftArm.rotation.x = extra.comboIndex >= 1 ? rig.rightArm.rotation.x * 0.95 : -0.45;
            rig.bodyPivot.rotation.y = comboSpin;
          } else {
            rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0, 10, dt);
          }
          rig.bodyPivot.rotation.z = extra.dodgeTimer > 0 ? extra.strafeDir * 0.35 : THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 12, dt);
        }
      }

      rig.root.position.copy(rig.position);
      rig.root.rotation.y = rig.yaw;
    }

    // Soft pairwise shadow-to-shadow separation so normalized companions never overlap each other or crowd the player
    const count = this.summonedRigs.length;
    if (count > 1) {
      const blend = Math.min(1, dt * 10);
      for (let a = 0; a < count; a++) {
        const ra = this.summonedRigs[a];
        if (
          (this.foundingSummonActive && ra.shadowId === this.activeFoundingSummonShadowId) ||
          (this.foundingExtractionActive && ra.shadowId === this.activeFoundingExtractionShadowId) ||
          (ra.rescueRig && this.rescueOverride?.active)
        ) {
          continue;
        }
        for (let b = a + 1; b < count; b++) {
          const rb = this.summonedRigs[b];
          if (
            (this.foundingSummonActive && rb.shadowId === this.activeFoundingSummonShadowId) ||
            (this.foundingExtractionActive && rb.shadowId === this.activeFoundingExtractionShadowId) ||
            (rb.rescueRig && this.rescueOverride?.active)
          ) {
            continue;
          }
          const dx = rb.position.x - ra.position.x;
          const dz = rb.position.z - ra.position.z;
          const dist = Math.hypot(dx, dz);
          const minSep = ra.swingTimer > 0 || rb.swingTimer > 0 ? 1.08 : 1.32;
          if (dist < minSep) {
            const nx = dist > 0.001 ? dx / dist : Math.cos((a + b) * 1.7);
            const nz = dist > 0.001 ? dz / dist : Math.sin((a + b) * 1.7);
            const push = (minSep - dist) * 0.5 * blend;
            ra.position.x -= nx * push;
            ra.position.z -= nz * push;
            rb.position.x += nx * push;
            rb.position.z += nz * push;
          }
        }
      }
      for (let a = 0; a < count; a++) {
        const r = this.summonedRigs[a];
        if (
          (this.foundingSummonActive && r.shadowId === this.activeFoundingSummonShadowId) ||
          (this.foundingExtractionActive && r.shadowId === this.activeFoundingExtractionShadowId) ||
          (r.rescueRig && this.rescueOverride?.active)
        ) {
          continue;
        }
        // Keep separated shadows outside the player's personal space
        const pdx = r.position.x - hooks.playerPos.x;
        const pdz = r.position.z - hooks.playerPos.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < 1.55 && pdist > 0.001) {
          const pushP = 1.55 - pdist;
          r.position.x += (pdx / pdist) * pushP;
          r.position.z += (pdz / pdist) * pushP;
        }
        r.root.position.x = r.position.x;
        r.root.position.z = r.position.z;
      }
    }
  }

  public getHudRemnantData(
    playerPos: THREE.Vector3,
    inBossArena: boolean,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
  ): {
    nearShadowRemnant: ShadowRemnantSnapshot | null;
    shadowRemnantMarkers: ShadowRemnantSnapshot[];
  } {
    const nearest = this.getNearestRemnant(playerPos, inBossArena);
    let nearSnap: ShadowRemnantSnapshot | null = null;
    const markers: ShadowRemnantSnapshot[] = [];

    for (let i = 0; i < this.remnants.length; i++) {
      const r = this.remnants[i];
      if (r.inBossArena !== inBossArena) continue;
      if (Math.abs(r.position.y - playerPos.y) > 8.0) continue;
      const dist = Math.hypot(r.position.x - playerPos.x, r.position.z - playerPos.z);
      if (dist > 28) continue;

      _projTmp
        .set(
          r.position.x,
          r.position.y + (r.template.isBossShadow ? 2.45 : 1.72),
          r.position.z,
        )
        .project(camera);

      const onScreen = _projTmp.z > 0 && _projTmp.z < 1;
      const snap: ShadowRemnantSnapshot = {
        id: r.id,
        sourceEnemyId: r.template.sourceEnemyId,
        nameEn: r.template.nameEn,
        nameAr: r.template.nameAr,
        rank: r.template.rank,
        rankAr: r.template.rankAr,
        isBossShadow: r.template.isBossShadow,
        attemptsRemaining: r.attemptsRemaining,
        maxAttempts: r.maxAttempts,
        successChancePct: Math.min(100, Math.round(r.successChancePct * this.luckMultiplier)),
        alreadyOwned: this.ownedShadows.some(
          (s) => s.id === r.template.id || s.sourceEnemyId === r.template.sourceEnemyId,
        ),
        screenX: onScreen ? ((_projTmp.x + 1) * 0.5) * viewportW : -999,
        screenY: onScreen ? ((-_projTmp.y + 1) * 0.5) * viewportH : -999,
        distance: Number(dist.toFixed(1)),
      };

      if (onScreen && markers.length < 6) {
        markers.push(snap);
      }
      if (nearest && nearest.id === r.id) {
        nearSnap = snap;
      }
    }

    return { nearShadowRemnant: nearSnap, shadowRemnantMarkers: markers };
  }

  public dispose(): void {
    this.disposeAstralExtractPreview();
    this.pendingAstralShadow = null;
    this.clearAllRemnants();
    this.disposeDismissingRigs();
    for (const rig of this.summonedRigs) {
      this.disposeRigResources(rig);
    }
    this.summonedRigs.length = 0;
    this.warRigPool.dispose();
    this.shadowPoolTex?.dispose();
    this.shadowWispTex?.dispose();
    this.desaturatedTexCache.forEach((t) => t.dispose());
    this.desaturatedTexCache.clear();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
