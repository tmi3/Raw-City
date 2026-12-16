import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Ghost,
  Heart,
  Layers,
  Lock,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import { getItemImageUrl } from '../systems/itemThumbnails';
import { GameItem, ShadowCompanion } from '../types/game';
import { SASUKE_SWORD_ID, SHARINGAN_EYE_ID } from '../world/items';
import { ASTRAL_TITAN_REF_IMAGE } from '../world/astralTitanModel';
import {
  ASTRAL_TITAN_SHADOW_ID,
  ASTRAL_TITAN_SOURCE_ID,
  DARKNESS_KING_SOURCE_ID,
  ELEMENTAL_BOSS_SOURCE_ID,
  ELEMENTAL_SHADOW_ID,
  getMaxActiveShadowsForLevel,
  getNebulaWingHealStats,
  getNebulaWingNextRankUpgrade,
  getShadowRankIndex,
  getShadowUpgradeCoinCost,
  GOJO_BOSS_SOURCE_ID,
  GOJO_SHADOW_BASE_ATTACK,
  GOJO_SHADOW_ID,
  K_PLUS_BOSS_SOURCE_ID,
  K_PLUS_SHADOW_ID,
  MAX_ACTIVE_SHADOWS,
  MAX_SHADOW_INVENTORY,
  MUZAN_BOSS_SOURCE_ID,
  MUZAN_SHADOW_BASE_ATTACK,
  MUZAN_SHADOW_ID,
  NOCTURNE_50_BOSS_SOURCE_ID,
  NOCTURNE_50_SHADOW_BASE_ATTACK,
  NOCTURNE_50_SHADOW_ID,
  RAGNA_BOSS_SOURCE_ID,
  RAGNA_SHADOW_BASE_ATTACK,
  RAGNA_SHADOW_ID,
  RAGNA_SHADOW_LEVEL_ATTACK_BONUS,
  SASUKE_BOSS_SOURCE_ID,
  SASUKE_SHADOW_BASE_ATTACK,
  SASUKE_SHADOW_EYE_REQ,
  SASUKE_SHADOW_ID,
  SASUKE_SHADOW_MAX_HP,
  SASUKE_SHADOW_SWORD_REQ,
  SHADOW_TEMPLATES,
  TOJI_BOSS_SOURCE_ID,
  TOJI_SHADOW_BASE_ATTACK,
  TOJI_SHADOW_ID,
  TOJI_SHADOW_LEVEL_ATTACK_BONUS,
  VARKON_SHADOW_ID,
} from '../world/shadows';

interface ShadowsModalProps {
  shadows: ShadowCompanion[];
  summonedShadowIds: string[];
  equippedShadowId: string | null;
  coins: number;
  shadowShards: number;
  playerLevel?: number;
  inventory?: GameItem[];
  infiniteCoins?: boolean;
  isOwner?: boolean;
  onToggleSummon: (shadowId: string) => void;
  onEquipShadow: (shadowId: string) => void;
  onUpgradeShadow: (shadowId: string) => void;
  onAutoAssign?: () => { ok: boolean; messageAr: string };
  onUpgradeNebulaWing?: (shadowId: string) => { ok: boolean; messageAr: string };
  onUnlockSasukeShadow?: () => { ok: boolean; messageAr: string };
  onClose: () => void;
}

type ShadowRankFilter = 'all' | 'top' | 'k-tier' | 's-tier' | 'lower';
type ShadowSortMode = 'power-desc' | 'rank-desc' | 'summoned-first' | 'level-desc';

const PAGE_SIZE = 24;

const RANK_STYLE: Record<string, string> = {
  'Z+': 'bg-gradient-to-l from-[#7f1d1d] via-[#6d28d9] to-[#d97706] border-[#fef08a] text-white shadow-[0_0_18px_rgba(250,204,21,0.65)]',
  Z: 'bg-gradient-to-l from-[#450a0a] via-[#581c87] to-[#713f12] border-[#fde047] text-[#fef9c3] shadow-[0_0_16px_rgba(253,224,71,0.45)]',
  'T++': 'bg-gradient-to-l from-[#7f1d1d] via-[#b91c1c] to-[#7c2d12] border-[#fca5a5] text-[#fef2f2]',
  'T+': 'bg-gradient-to-l from-[#9a3412] via-[#c2410c] to-[#7f1d1d] border-[#fdba74] text-[#fff7ed]',
  T: 'bg-gradient-to-l from-[#7c2d12] via-[#b45309] to-[#451a03] border-[#fb923c] text-[#ffedd5]',
  'G+': 'bg-gradient-to-l from-[#365314] via-[#15803d] to-[#0f172a] border-[#a3e635] text-[#ecfccb]',
  G: 'bg-gradient-to-l from-[#14532d] via-[#047857] to-[#0f172a] border-[#4ade80] text-[#dcfce7]',
  'N+': 'bg-gradient-to-l from-[#064e3b] via-[#0e7490] to-[#164e63] border-[#34d399] text-[#d1fae5]',
  N: 'bg-gradient-to-l from-[#083344] via-[#0e7490] to-[#1e1b4b] border-[#22d3ee] text-[#cffafe] shadow-[0_0_14px_rgba(34,211,238,0.42)]',
  'M++': 'bg-gradient-to-l from-[#7f1d1d] via-[#991b1b] to-[#b45309] border-[#fbbf24] text-[#fef3c7] shadow-[0_0_16px_rgba(248,113,113,0.45)]',
  'M+': 'bg-gradient-to-l from-[#4c0519] via-[#7f1d1d] to-[#1f2937] border-[#f43f5e] text-[#ffe4e6] shadow-[0_0_14px_rgba(244,63,94,0.45)]',
  M: 'bg-gradient-to-l from-[#3b0764] via-[#581c87] to-[#1e1b4b] border-[#d946ef] text-[#fae8ff]',
  'K+': 'bg-gradient-to-l from-[#4c0519] via-[#9f1239] to-[#1e1b4b] border-[#fb7185] text-[#ffe4e6] shadow-[0_0_14px_rgba(244,63,94,0.42)]',
  K: 'bg-gradient-to-l from-[#4c0519] via-[#581c87] to-[#713f12] border-[#facc15] text-[#fef08a] shadow-[0_0_12px_rgba(250,204,21,0.35)]',
  SSS: 'bg-[#3b0764] border-[#f472b6] text-[#fdf2f8]',
  SS: 'bg-[#31104d] border-[#e879f9] text-[#fae8ff]',
  S: 'bg-[#2a1448] border-[#a855f7] text-[#e9d5ff]',
  A: 'bg-[#1e1b4b] border-[#818cf8] text-[#e0e7ff]',
  B: 'bg-[#1c1642] border-[#9333ea] text-[#d8b4fe]',
  C: 'bg-[#131c3d] border-[#6366f1] text-[#c7d2fe]',
  D: 'bg-[#101c3b] border-[#3b82f6] text-[#bfdbfe]',
  E: 'bg-[#0f172a] border-[#2563eb] text-[#93c5fd]',
};

function formatCompactAttack(value: number): string {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Number.isInteger(m) ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    return `${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return value.toLocaleString('en-US');
}

export const ShadowsModal: React.FC<ShadowsModalProps> = ({
  shadows,
  summonedShadowIds,
  equippedShadowId,
  coins,
  shadowShards,
  playerLevel = 1,
  inventory = [],
  infiniteCoins = true,
  isOwner = false,
  onToggleSummon,
  onEquipShadow,
  onUpgradeShadow,
  onAutoAssign,
  onUpgradeNebulaWing,
  onUnlockSasukeShadow,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'owned' | 'shop'>('owned');
  const [shopFeedback, setShopFeedback] = useState<{ ok: boolean; messageAr: string } | null>(null);
  const [autoAssignFeedback, setAutoAssignFeedback] = useState<{ ok: boolean; messageAr: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [rankFilter, setRankFilter] = useState<ShadowRankFilter>('all');
  const [sortMode, setSortMode] = useState<ShadowSortMode>('power-desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllPages, setShowAllPages] = useState(false);
  const [showMissingTargets, setShowMissingTargets] = useState(false);
  const [selectedShadowId, setSelectedShadowId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const maxActiveForLevel = Math.min(
    MAX_ACTIVE_SHADOWS,
    getMaxActiveShadowsForLevel(playerLevel),
  );

  const sasukeSwordCount = inventory
    .filter((i) => i.id === SASUKE_SWORD_ID)
    .reduce((sum, i) => sum + Math.max(1, i.quantity ?? 1), 0);
  const sharinganEyeCount = inventory
    .filter((i) => i.id === SHARINGAN_EYE_ID)
    .reduce((sum, i) => sum + Math.max(1, i.quantity ?? 1), 0);
  const hasSasukeShadowOwned = shadows.some(
    (s) => s.id === SASUKE_SHADOW_ID || s.sourceEnemyId === SASUKE_BOSS_SOURCE_ID,
  );
  const hasSasukeRequirements =
    IS_DEVELOPER_TEST_MODE ||
    (sasukeSwordCount >= SASUKE_SHADOW_SWORD_REQ && sharinganEyeCount >= SASUKE_SHADOW_EYE_REQ);

  const ownedIds = useMemo(() => new Set(shadows.map((s) => s.id)), [shadows]);
  const ownedSourceIds = useMemo(() => new Set(shadows.map((s) => s.sourceEnemyId)), [shadows]);

  const { summonedBossSources, sourceCounts, copyIndexById } = useMemo(() => {
    const bossSources = new Set<string>();
    const counts = new Map<string, number>();
    const copyMap = new Map<string, number>();
    for (const s of shadows) {
      const count = (counts.get(s.sourceEnemyId) ?? 0) + 1;
      counts.set(s.sourceEnemyId, count);
      copyMap.set(s.id, count);
      if (s.isBossShadow && summonedShadowIds.includes(s.id)) {
        bossSources.add(s.sourceEnemyId);
      }
    }
    return { summonedBossSources: bossSources, sourceCounts: counts, copyIndexById: copyMap };
  }, [shadows, summonedShadowIds]);

  const filteredAndSortedShadows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = shadows.filter((s) => {
      if (rankFilter === 'top') {
        if (getShadowRankIndex(s.rank) < getShadowRankIndex('M')) return false;
      } else if (rankFilter === 'k-tier') {
        if (s.rank !== 'K' && s.rank !== 'K+') return false;
      } else if (rankFilter === 's-tier') {
        if (s.rank !== 'SSS' && s.rank !== 'SS' && s.rank !== 'S') return false;
      } else if (rankFilter === 'lower') {
        if (getShadowRankIndex(s.rank) > getShadowRankIndex('A')) return false;
      }
      if (!q) return true;
      return (
        s.nameAr.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.rankAr.toLowerCase().includes(q) ||
        s.rank.toLowerCase().includes(q) ||
        s.roleAr.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const aAtk = a.attackPower * Math.max(1, a.powerMultiplier ?? 1);
      const bAtk = b.attackPower * Math.max(1, b.powerMultiplier ?? 1);
      if (sortMode === 'summoned-first') {
        const aSum = Number(summonedShadowIds.includes(a.id));
        const bSum = Number(summonedShadowIds.includes(b.id));
        if (aSum !== bSum) return bSum - aSum;
        return bAtk - aAtk;
      }
      if (sortMode === 'level-desc') {
        if (b.level !== a.level) return b.level - a.level;
        return bAtk - aAtk;
      }
      if (sortMode === 'rank-desc') {
        const rankDiff = getShadowRankIndex(b.rank) - getShadowRankIndex(a.rank);
        if (rankDiff !== 0) return rankDiff;
        return bAtk - aAtk;
      }
      // power-desc
      if (bAtk !== aAtk) return bAtk - aAtk;
      return getShadowRankIndex(b.rank) - getShadowRankIndex(a.rank);
    });
    return list;
  }, [shadows, searchQuery, rankFilter, sortMode, summonedShadowIds]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedShadows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, rankFilter, sortMode]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const displayedShadows = useMemo(() => {
    if (showAllPages) return filteredAndSortedShadows;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSortedShadows.slice(start, start + PAGE_SIZE);
  }, [filteredAndSortedShadows, showAllPages, safePage]);

  const selectedShadow = useMemo(() => {
    if (filteredAndSortedShadows.length === 0) return null;
    if (selectedShadowId) {
      const found = filteredAndSortedShadows.find((s) => s.id === selectedShadowId);
      if (found) return found;
    }
    if (equippedShadowId) {
      const eq = filteredAndSortedShadows.find((s) => s.id === equippedShadowId);
      if (eq) return eq;
    }
    return filteredAndSortedShadows[0];
  }, [filteredAndSortedShadows, selectedShadowId, equippedShadowId]);

  const missingTemplates = useMemo(
    () =>
      Object.values(SHADOW_TEMPLATES).filter(
        (tpl) => !ownedIds.has(tpl.id) && !ownedSourceIds.has(tpl.sourceEnemyId),
      ),
    [ownedIds, ownedSourceIds],
  );

  const renderShadowBadgeDetails = (shadow: ShadowCompanion) => {
    const isSRankCombat = shadow.kind === 's-combat';
    const isRescueSupport = shadow.kind === 'rescue-support';
    const isRankK = shadow.rank === 'K';
    const isRagnaShadow =
      shadow.id === RAGNA_SHADOW_ID || shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID;
    const isTojiShadow =
      shadow.id === TOJI_SHADOW_ID || shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID;
    const isMuzanShadow =
      shadow.id === MUZAN_SHADOW_ID || shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID;
    const isGojoShadow =
      shadow.id === GOJO_SHADOW_ID || shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID;
    const isKPlusShadow =
      shadow.id === K_PLUS_SHADOW_ID || shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID;
    const isElementalShadow =
      shadow.id === ELEMENTAL_SHADOW_ID || shadow.sourceEnemyId === ELEMENTAL_BOSS_SOURCE_ID;
    const isSasukeShadow =
      shadow.id === SASUKE_SHADOW_ID || shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID;
    const isNocturne50Shadow =
      shadow.id === NOCTURNE_50_SHADOW_ID || shadow.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID;
    const isCitadelSasukeShadow = shadow.sourceEnemyId === 'citadel-boss-30';
    const isCitadelFounding40Shadow = shadow.sourceEnemyId === 'citadel-boss-40';
    const isCitadelMobShadow =
      shadow.sourceEnemyId.startsWith('citadel-') &&
      !isCitadelSasukeShadow &&
      !isCitadelFounding40Shadow &&
      !isNocturne50Shadow;
    const isAstralTitanShadow =
      shadow.id === ASTRAL_TITAN_SHADOW_ID || shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID;
    const isDarknessKingShadow = shadow.sourceEnemyId === DARKNESS_KING_SOURCE_ID;
    const isWarBossShadow = shadow.sourceEnemyId.startsWith('war-boss-');
    const isGiantShadow =
      shadow.id === 'shadow-giant-main' || shadow.id === 'shadow-giant-small';
    const isFoundingShadow =
      !isRagnaShadow &&
      !isTojiShadow &&
      !isMuzanShadow &&
      !isGojoShadow &&
      !isKPlusShadow &&
      !isElementalShadow &&
      !isAstralTitanShadow &&
      !isSasukeShadow &&
      !isNocturne50Shadow &&
      !isCitadelSasukeShadow &&
      !isCitadelMobShadow &&
      !isDarknessKingShadow &&
      !isWarBossShadow &&
      (isCitadelFounding40Shadow ||
        shadow.isBossShadow ||
        shadow.id === VARKON_SHADOW_ID ||
        shadow.id.startsWith(`${VARKON_SHADOW_ID}-`));
    const nebulaHeal = isRescueSupport
      ? getNebulaWingHealStats(shadow.rank, shadow.level, 100)
      : null;

    if (isNocturne50Shadow) {
      return (
        <div className="px-2.5 py-1.5 rounded-lg bg-gradient-to-l from-[#042f2e] to-[#131836] border border-[#22d3ee]/70 text-[11px] text-[#cffafe] font-bold">
          ظل زعيم الطابق 50 (رتبة N) · ضرر أساسي {NOCTURNE_50_SHADOW_BASE_ATTACK.toLocaleString('en-US')} لكل ضربة · استدعاء وهجمات كسوف خاصة
        </div>
      );
    }
    if (isSRankCombat) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#2d1020] border border-[#f43f5e]/45 text-[11px] text-[#fecdd3]">
          ظل قتالي دائم · يواجه العملاق المؤسس مباشرة
        </div>
      );
    }
    if (isRescueSupport && nebulaHeal) {
      return (
        <div className="px-2.5 py-1.5 rounded bg-[#0c233a] border border-[#38bdf8]/45 text-[11px] text-[#bae6fd] flex flex-col gap-0.5">
          <span className="text-[#6ee7b7] font-bold">
            شفاء مباشر أثناء القتال: {nebulaHeal.pctLabel} كل {nebulaHeal.cooldownSec}ث (حد أدنى +{nebulaHeal.flatMinHeal})
          </span>
          <span className="text-[10px] text-[#bae6fd]/90">
            أقوى تطويرة (SSS): 25% شفاء مباشر · إنقاذ تحت 28% صحة
          </span>
        </div>
      );
    }
    if (isRagnaShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#2d0a16] border border-[#f43f5e]/60 text-[11px] text-[#ffe4e6] font-bold">
          RAGNA SHADOW M+ · ضرر أساسي {RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} (+{RAGNA_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')}/مستوى)
        </div>
      );
    }
    if (isTojiShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#2b0814] border border-[#f43f5e]/65 text-[11px] text-[#ffe4e6] font-bold">
          TOJI SHADOW · ضرر أساسي {TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} (+{TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} كل مستوى)
        </div>
      );
    }
    if (isGojoShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#082f49] border border-[#38bdf8]/65 text-[11px] text-[#e0f2fe] font-bold">
          GOJO SHADOW M+ · ضرر أساسي {GOJO_SHADOW_BASE_ATTACK.toLocaleString('en-US')} · تقنيات BLUE / RED / HOLLOW PURPLE
        </div>
      );
    }
    if (isMuzanShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#2d0715] border border-[#fb7185]/65 text-[11px] text-[#ffe4e6] font-bold">
          MUZAN SHADOW K+ · ضرر أساسي {MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US')} · قدرة DEMONIC EXPANSION
        </div>
      );
    }
    if (isKPlusShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#2d0715] border border-[#f43f5e]/60 text-[11px] text-[#ffe4e6] font-bold">
          ظل سيد بوابة K+ · الإمبراطور القرمزي · نصل الصدع السيادي
        </div>
      );
    }
    if (isElementalShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#0c233a] border border-[#38bdf8]/55 text-[11px] text-[#bae6fd] font-bold">
          ظل وحش العناصر الأربعة · {shadow.roleAr}
        </div>
      );
    }
    if (isSasukeShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#141735] border border-[#38bdf8]/55 text-[11px] text-[#bae6fd] font-bold">
          Sasuke Shadow K+ · ضربة كوساناغي المدمجة الأساسية {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} + تشيدوري البرقي
        </div>
      );
    }
    if (isDarknessKingShadow) {
      return (
        <div
          className={`px-2.5 py-1 rounded border text-[11px] ${
            isRankK
              ? 'bg-[#3f0921] border-[#facc15]/60 text-[#fef08a] font-bold'
              : 'bg-[#301028] border-[#f43f5e]/45 text-[#fecdd3]'
          }`}
        >
          {isRankK
            ? 'سيادة رتبة K المطلقة · ملك الظلام المتطور (تاج وهالة أبدية)'
            : `ظل ملك الظلام · ${shadow.roleAr}`}
        </div>
      );
    }
    if (isWarBossShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#26142e] border border-[#c084fc]/40 text-[11px] text-[#e9d5ff]">
          ظل زعيم حرب أسطوري · {shadow.roleAr}
        </div>
      );
    }
    if (isCitadelSasukeShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-gradient-to-l from-[#3f0717] to-[#281238] border border-[#facc15]/70 text-[11px] text-[#fef08a] font-bold">
          ساسكي أوتشيها (SSS+) · زعيم الطابق 30 · ضرر أساسي {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')}
        </div>
      );
    }
    if (isCitadelMobShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#1b1033] border border-[#a855f7]/45 text-[11px] text-[#e9d5ff]">
          ظل قلعة KIRO · {shadow.roleAr}
        </div>
      );
    }
    if (isFoundingShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#211542] border border-[#a855f7]/35 text-[11px] text-[#d8b4fe]">
          ظل العملاق المؤسس الأسطوري · {shadow.roleAr}
        </div>
      );
    }
    if (isGiantShadow) {
      return (
        <div className="px-2.5 py-1 rounded bg-[#191538] border border-[#6366f1]/40 text-[11px] text-[#c7d2fe]">
          ظل عملاق الحجر المدرع · {shadow.roleAr}
        </div>
      );
    }
    return <span className="text-[11px] text-[#94a3b8]">{shadow.roleAr}</span>;
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#060812]/92 backdrop-blur-sm"
    >
      <div className="w-full max-w-7xl bg-[#0d101f] border border-[#7c3aed]/45 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#12162d] border-b border-[#7c3aed]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#18153b] border border-[#a855f7]/65 flex items-center justify-center shrink-0">
              <Ghost className="w-5 h-5 text-[#c084fc]" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base sm:text-xl font-extrabold text-[#f5f0e8]">
                  مخزون وجيش الظلال · KIRO SHADOWS
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-[#19133a] border border-[#22d3ee]/45 text-[11px] font-mono-tabular font-extrabold text-[#67e8f9]">
                  السعة: {shadows.length} / {MAX_SHADOW_INVENTORY}
                </span>
              </div>
              <span className="text-[11px] sm:text-xs text-[#a5b4fc]" data-testid="shadows-cap-summary">
                المستدعون: {summonedShadowIds.length} / {maxActiveForLevel} (Lv {playerLevel} · الحد العام {MAX_ACTIVE_SHADOWS}) · زر (G) للاستدعاء/الإخفاء
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1.5 rounded-lg bg-[#191233] border border-[#a855f7]/45 flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#e9d5ff]">
              <Sparkles className="w-3.5 h-3.5 text-[#c084fc]" />
              <span>{shadowShards} شظية</span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-[#151829] border border-[#d4a359]/35 flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#e8be74]">
              <Coins className="w-3.5 h-3.5" />
              <span>{isOwner || infiniteCoins ? '∞ لا نهائية' : coins.toLocaleString('en-US')}</span>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-lg bg-[#161c33] hover:bg-[#1f2847] border border-[#f5f0e8]/15 flex items-center justify-center text-[#d5ccbe] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Top Tabs & Auto-Assign Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#0b0e1c] border-b border-[#f5f0e8]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('owned');
                setShopFeedback(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'owned'
                  ? 'bg-[#6d28d9] text-white border border-[#a855f7]/70'
                  : 'bg-[#151a30] hover:bg-[#1e2542] text-[#cbd5e1] border border-[#f5f0e8]/10'
              }`}
            >
              <Ghost className="w-3.5 h-3.5" />
              <span>مخزون الظلال ({shadows.length}/{MAX_SHADOW_INVENTORY})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('shop');
                setShopFeedback(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'shop'
                  ? 'bg-gradient-to-l from-[#991b1b] via-[#581c87] to-[#1e3a8a] text-[#fef08a] border border-[#f87171]/80'
                  : 'bg-[#1b1224] hover:bg-[#281936] text-[#fecdd3] border border-[#dc2626]/40'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>استدعاء خاص · Sasuke Shadow K+</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onAutoAssign && activeTab === 'owned' && (
              <button
                type="button"
                data-testid="shadows-auto-assign-btn"
                disabled={shadows.length === 0}
                onClick={() => {
                  const res = onAutoAssign();
                  setAutoAssignFeedback(res);
                }}
                title={`اختيار وتجهيز أقوى ${maxActiveForLevel} ظلال من حقيبتك دون تكرار`}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  shadows.length > 0
                    ? 'bg-gradient-to-l from-[#0284c7] via-[#6d28d9] to-[#7e22ce] hover:brightness-110 text-white border border-[#38bdf8]/60 shadow-[0_0_14px_rgba(56,189,248,0.28)] cursor-pointer'
                    : 'bg-[#161a2d] text-[#64748b] border border-[#f5f0e8]/10 cursor-not-allowed'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-[#fde047]" />
                <span>AUTO ASSIGN</span>
                <span className="px-1.5 py-0.5 rounded bg-[#090d1c]/70 text-[10px] font-mono-tabular text-[#bae6fd]">
                  أقوى {maxActiveForLevel}
                </span>
              </button>
            )}

            <span className="text-[11px] font-bold text-[#94a3b8]">
              {hasSasukeShadowOwned
                ? 'Sasuke Shadow K+ مملوك ✓'
                : `ساسكي: سيف ${sasukeSwordCount}/${SASUKE_SHADOW_SWORD_REQ} · شارينغان ${sharinganEyeCount}/${SASUKE_SHADOW_EYE_REQ}`}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4">
          {activeTab === 'shop' ? (
            <div className="flex flex-col gap-4">
              {shopFeedback && (
                <div
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                    shopFeedback.ok
                      ? 'bg-[#113324] border-[#4ade80]/55 text-[#bbf7d0]'
                      : 'bg-[#36141a] border-[#fb7185]/55 text-[#fecdd3]'
                  }`}
                >
                  {shopFeedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  )}
                  <span>{shopFeedback.messageAr}</span>
                </div>
              )}

              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-bl from-[#220b16] via-[#13142c] to-[#0c162b] border border-[#dc2626]/55 flex flex-col gap-4 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 rounded-xl bg-[#0e1220] border border-[#38bdf8]/60 overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src="/assets/aistudio/______d370be7e.png"
                        alt="Sasuke Shadow K+"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
                        <h3 className="font-display text-base sm:text-lg font-extrabold text-[#f5f0e8] truncate">
                          Sasuke Shadow K+
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-[#93c5fd]">
                        ظل ساسكي القتالي الخاص · سيف كوساناغي وتقنية تشيدوري البرقية
                      </span>
                      <span className="text-[11px] text-[#cbd5e1]">
                        مطابق لتصميم شخصية ساسكي بملابسه وحزامه الأرجواني وسيفه (دون استخدام الشارينغان على الظل نفسه)
                      </span>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold shrink-0 ${RANK_STYLE.K}`}>
                    رتبة +K
                  </span>
                </div>

                {/* Combat Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono-tabular">
                  <div className="p-3 rounded-xl bg-[#0b1020] border border-[#38bdf8]/35 flex flex-col gap-0.5">
                    <span className="text-[11px] text-[#94a3b8]">ضرر الضربة المدمجة الأساسي</span>
                    <span className="text-base font-extrabold text-[#fde047] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-[#38bdf8]" />
                      {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} (بدون تطوير)
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0b1020] border border-[#a855f7]/35 flex flex-col gap-0.5">
                    <span className="text-[11px] text-[#94a3b8]">الصحة والقتال التلقائي</span>
                    <span className="text-base font-extrabold text-[#e9d5ff]">
                      {SASUKE_SHADOW_MAX_HP.toLocaleString('en-US')} HP · قتال ذاتي كامل
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0b1020] border border-[#dc2626]/35 flex flex-col gap-0.5">
                    <span className="text-[11px] text-[#94a3b8]">القدرات الخاصة</span>
                    <span className="text-xs font-bold text-[#bae6fd] leading-snug">
                      ضربة كوساناغي المدمجة + اندفاع تشيدوري الخاطف + عاصفة السيوف
                    </span>
                  </div>
                </div>

                {/* Unlock Requirements */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-extrabold text-[#f5f0e8]">
                    متطلبات الحصول على Sasuke Shadow K+ (من قتال ساسكي في ساحة المدينة):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        sasukeSwordCount >= SASUKE_SHADOW_SWORD_REQ
                          ? 'bg-[#10291e] border-[#4ade80]/55'
                          : 'bg-[#1a1322] border-[#dc2626]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getItemImageUrl(SASUKE_SWORD_ID)}
                          alt="سيف ساسكي"
                          className="w-11 h-11 rounded-lg object-cover border border-[#f5f0e8]/20 shrink-0 bg-[#0d1016]"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-extrabold text-[#f5f0e8]">سيف ساسكي</span>
                          <span className="text-[10px] text-[#94a3b8]">نسبة السقوط: 7%</span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-extrabold shrink-0 ${
                          sasukeSwordCount >= SASUKE_SHADOW_SWORD_REQ
                            ? 'bg-[#16422d] text-[#86efac]'
                            : 'bg-[#2b141c] text-[#fda4af]'
                        }`}
                      >
                        {sasukeSwordCount} / {SASUKE_SHADOW_SWORD_REQ}
                      </span>
                    </div>

                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        sharinganEyeCount >= SASUKE_SHADOW_EYE_REQ
                          ? 'bg-[#10291e] border-[#4ade80]/55'
                          : 'bg-[#1a1322] border-[#dc2626]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getItemImageUrl(SHARINGAN_EYE_ID)}
                          alt="عين الشارينغان"
                          className="w-11 h-11 rounded-lg object-cover border border-[#f5f0e8]/20 shrink-0 bg-[#0d1016]"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-extrabold text-[#f5f0e8]">عيون الشارينغان</span>
                          <span className="text-[10px] text-[#94a3b8]">نسبة السقوط: 15% لكل عين</span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-extrabold shrink-0 ${
                          sharinganEyeCount >= SASUKE_SHADOW_EYE_REQ
                            ? 'bg-[#16422d] text-[#86efac]'
                            : 'bg-[#2b141c] text-[#fda4af]'
                        }`}
                      >
                        {sharinganEyeCount} / {SASUKE_SHADOW_EYE_REQ}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f5f0e8]/10">
                  <span className="text-[11px] text-[#cbd5e1]">
                    تُخصم المتطلبات فقط بعد نجاح تفعيل الظل، ويُمنع تكرار الحصول عليه بعد امتلاكه.
                  </span>

                  <button
                    type="button"
                    disabled={hasSasukeShadowOwned || !hasSasukeRequirements || !onUnlockSasukeShadow}
                    onClick={() => {
                      if (!onUnlockSasukeShadow) return;
                      const res = onUnlockSasukeShadow();
                      setShopFeedback(res);
                    }}
                    className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-colors ${
                      hasSasukeShadowOwned
                        ? 'bg-[#143324] border border-[#4ade80]/50 text-[#86efac] cursor-default'
                        : hasSasukeRequirements && onUnlockSasukeShadow
                          ? 'bg-gradient-to-l from-[#dc2626] via-[#7c3aed] to-[#0284c7] hover:brightness-110 text-white border border-[#facc15]/70 cursor-pointer shadow-lg'
                          : 'bg-[#1a1d2e] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    {hasSasukeShadowOwned ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>مملوك بالفعل · Sasuke Shadow K+</span>
                      </>
                    ) : !hasSasukeRequirements ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>اجمع السيف و3 عيون أولاً</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        <span>الحصول على Sasuke Shadow K+</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Level Limit & Capacity Notice */}
              <div className="px-3.5 py-2 rounded-xl bg-[#0b1020] border border-[#6366f1]/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cbd5e1]">
                <span>
                  حد الظلال حسب مستواك (<strong className="text-[#7dd3fc]">Lv {playerLevel}</strong>):{' '}
                  <strong className="text-[#fde047] font-mono-tabular">{maxActiveForLevel} ظلال مستدعاة</strong>
                  {' · '}
                  <span className="text-[#a5b4fc]">
                    سعة المخزون: <strong className="font-mono-tabular text-[#67e8f9]">{shadows.length}/{MAX_SHADOW_INVENTORY}</strong>
                  </span>
                </span>
                <span className="text-[#94a3b8] font-mono-tabular">
                  Lv 1–9: 4 · Lv 10–14: 5 · Lv 15–19: 6 · Lv 20+: 8
                </span>
              </div>

              {autoAssignFeedback && (
                <div
                  className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                    autoAssignFeedback.ok
                      ? 'bg-[#113324] border-[#4ade80]/55 text-[#bbf7d0]'
                      : 'bg-[#36141a] border-[#fb7185]/55 text-[#fecdd3]'
                  }`}
                >
                  <span>{autoAssignFeedback.messageAr}</span>
                  <button
                    type="button"
                    onClick={() => setAutoAssignFeedback(null)}
                    className="text-[11px] opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Search, Rank Filter, Sort & Pagination Controls */}
              {shadows.length > 0 && (
                <div className="p-3 rounded-xl bg-[#101427] border border-[#6366f1]/25 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث بالاسم أو الرتبة (M, N, K+, نوكتورن...)"
                        className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-[#090d1a] border border-[#6366f1]/30 focus:border-[#a855f7] outline-none text-xs text-[#f5f0e8] placeholder:text-[#64748b]"
                      />
                    </div>

                    <select
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as ShadowSortMode)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#090d1a] border border-[#6366f1]/30 text-xs font-bold text-[#e2e8f0] outline-none cursor-pointer"
                    >
                      <option value="power-desc">ترتيب: الأقوى هجوماً</option>
                      <option value="rank-desc">ترتيب: الأعلى رتبة</option>
                      <option value="summoned-first">ترتيب: المستدعون أولاً</option>
                      <option value="level-desc">ترتيب: الأعلى مستوى</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setShowAllPages((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                        showAllPages
                          ? 'bg-[#1e1b4b] border-[#38bdf8]/65 text-[#7dd3fc]'
                          : 'bg-[#090d1a] border-[#6366f1]/30 text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{showAllPages ? 'عرض بالصفحات' : `عرض الكل (${filteredAndSortedShadows.length})`}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'الكل' },
                          { id: 'top', label: 'M – Z+' },
                          { id: 'k-tier', label: 'K – K+' },
                          { id: 's-tier', label: 'SSS – S' },
                          { id: 'lower', label: 'A – E' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setRankFilter(tab.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                            rankFilter === tab.id
                              ? 'bg-[#6d28d9] border-[#a855f7] text-white'
                              : 'bg-[#090d1a] border-[#f5f0e8]/10 text-[#94a3b8] hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {!showAllPages && totalPages > 1 && (
                      <div className="flex items-center gap-1.5 text-xs font-mono-tabular">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="p-1 rounded-md bg-[#090d1a] border border-[#6366f1]/35 text-[#cbd5e1] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          aria-label="الصفحة السابقة"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <span className="px-2 py-0.5 rounded bg-[#090d1a] border border-[#6366f1]/25 text-[11px] font-bold text-[#e2e8f0]">
                          صفحة {safePage} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="p-1 rounded-md bg-[#090d1a] border border-[#6366f1]/35 text-[#cbd5e1] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          aria-label="الصفحة التالية"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {shadows.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#12172b] border border-[#3b82f6]/30 text-center flex flex-col items-center gap-2">
                  <Ghost className="w-10 h-10 text-[#60a5fa]" />
                  <h3 className="font-display text-base font-bold text-[#f5f0e8]">
                    لا توجد ظلال مستخرجة بعد
                  </h3>
                  <p className="text-xs text-[#b8c4e0] max-w-md leading-relaxed">
                    اهزم مقاتلي المدينة الأعداء أو وحوش وزعماء قلعة KIRO، ثم
                    اقترب من الطاقة الزرقاء والبنفسجية بعد السقوط واضغط{' '}
                    <strong className="text-[#93c5fd]">F · استخراج الظل</strong>.
                  </p>
                </div>
              ) : displayedShadows.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#12172b] border border-[#6366f1]/25 text-center flex flex-col items-center gap-2">
                  <Ghost className="w-9 h-9 text-[#64748b]" />
                  <p className="text-sm font-bold text-[#f5f0e8]">
                    لا توجد ظلال مطابقة لبحثك الحالي
                  </p>
                </div>
              ) : (
                <>
                  {/* Shop-Style Grid: 2 cols mobile, 3 sm, 5 md, 8 xl */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-8 gap-2.5 items-stretch">
                    {displayedShadows.map((shadow) => {
                      const isSelected = selectedShadow?.id === shadow.id;
                      const isSummoned = summonedShadowIds.includes(shadow.id);
                      const isEquipped = equippedShadowId === shadow.id;
                      const isNocturne50 =
                        shadow.id === NOCTURNE_50_SHADOW_ID ||
                        shadow.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID;
                      const isAstral =
                        shadow.id === ASTRAL_TITAN_SHADOW_ID ||
                        shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID;
                      const effectiveAttackPower = Math.round(
                        shadow.attackPower * Math.max(1, shadow.powerMultiplier ?? 1),
                      );
                      const copyIndex = copyIndexById.get(shadow.id) ?? 1;
                      const totalSameCopies = sourceCounts.get(shadow.sourceEnemyId) ?? 1;
                      const rankBadge = RANK_STYLE[shadow.rank] ?? RANK_STYLE.E;
                      const blockedByActiveBossCopy =
                        Boolean(shadow.isBossShadow) &&
                        !isSummoned &&
                        summonedBossSources.has(shadow.sourceEnemyId);

                      const thumbUrl = isAstral
                        ? ASTRAL_TITAN_REF_IMAGE
                        : getItemImageUrl(shadow.id);

                      return (
                        <div
                          key={shadow.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedShadowId(shadow.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedShadowId(shadow.id);
                            }
                          }}
                          className={`h-full p-2 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 text-center select-none ${
                            isSelected
                              ? isNocturne50
                                ? 'bg-[#0b232e] border-[#22d3ee] shadow-[0_0_20px_rgba(34,211,238,0.38)]'
                                : 'bg-[#191333] border-[#a855f7] shadow-[0_0_20px_rgba(168,85,247,0.38)]'
                              : isSummoned
                                ? 'bg-[#111c33] hover:bg-[#162340] border-[#38bdf8]/60'
                                : 'bg-[#101324] hover:bg-[#161a32] border-[#7c3aed]/25 hover:border-[#8b5cf6]/55'
                          }`}
                        >
                          {/* Image Box */}
                          <div className="relative h-20 w-full rounded-lg bg-[#080a14] border border-[#7c3aed]/25 flex items-center justify-center overflow-hidden p-1 shrink-0">
                            {!imgErrors[shadow.id] ? (
                              <img
                                src={thumbUrl}
                                alt={shadow.nameAr}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setImgErrors((prev) => ({ ...prev, [shadow.id]: true }))
                                }
                                className={`w-16 h-16 rounded-md ${
                                  isAstral ? 'object-cover object-left-top' : 'object-contain'
                                }`}
                              />
                            ) : (
                              <Ghost className="w-8 h-8 text-[#a855f7]" />
                            )}

                            {/* Rank Badge */}
                            <span
                              className={`absolute top-1 right-1 px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold leading-none ${rankBadge}`}
                            >
                              {shadow.rank}
                            </span>

                            {/* Level Badge */}
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#070913]/92 border border-[#38bdf8]/45 text-[9.5px] font-mono-tabular font-bold text-[#bae6fd] leading-none">
                              Lv {shadow.level}
                            </span>

                            {/* Summoned / Equipped Dot */}
                            {(isSummoned || isEquipped) && (
                              <span
                                className={`absolute top-1 left-1 px-1 py-0.5 rounded text-[8.5px] font-extrabold leading-none ${
                                  isSummoned
                                    ? 'bg-[#0e3a2f] border border-[#34d399]/70 text-[#6ee7b7]'
                                    : 'bg-[#0f293d] border border-[#38bdf8]/70 text-[#7dd3fc]'
                                }`}
                              >
                                {isSummoned ? 'نشط' : 'مجهز'}
                              </span>
                            )}
                          </div>

                          {/* Card Info */}
                          <div className="flex-1 flex flex-col items-center justify-start gap-0.5 min-w-0 w-full">
                            <h3 className="text-[11px] font-bold text-[#f8f6ff] line-clamp-2 leading-tight min-h-[1.85rem] flex items-center justify-center w-full">
                              {shadow.nameAr}
                              {totalSameCopies > 1 ? ` #${copyIndex}` : ''}
                            </h3>
                            <span className="text-[10.5px] font-mono-tabular font-extrabold text-[#fde047] truncate w-full">
                              {formatCompactAttack(effectiveAttackPower)} هجوم
                            </span>
                          </div>

                          {/* Quick Summon/Dismiss Button */}
                          <button
                            type="button"
                            disabled={blockedByActiveBossCopy}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedShadowId(shadow.id);
                              onToggleSummon(shadow.id);
                            }}
                            className={`w-full py-1 px-1.5 rounded-lg text-[10px] font-extrabold transition-colors cursor-pointer ${
                              isSummoned
                                ? 'bg-[#2d1a4d] hover:bg-[#3a2263] border border-[#a855f7]/65 text-[#e9d5ff]'
                                : blockedByActiveBossCopy
                                  ? 'bg-[#1a1629] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                                  : 'bg-[#2563eb] hover:bg-[#3b82f6] text-white'
                            }`}
                          >
                            {isSummoned ? 'إرجاع' : blockedByActiveBossCopy ? 'نشط بنسخة' : 'استدعاء'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Selected Shadow Inspector Panel */}
                  {selectedShadow && (() => {
                    const isSummoned = summonedShadowIds.includes(selectedShadow.id);
                    const isEquipped = equippedShadowId === selectedShadow.id;
                    const effectiveAttackPower = Math.round(
                      selectedShadow.attackPower * Math.max(1, selectedShadow.powerMultiplier ?? 1),
                    );
                    const upgradeCost = getShadowUpgradeCoinCost(selectedShadow);
                    const isMaxLevel = selectedShadow.level >= 10;
                    const canAffordUpgrade =
                      isOwner || infiniteCoins || IS_DEVELOPER_TEST_MODE || coins >= upgradeCost;
                    const isRescueSupport = selectedShadow.kind === 'rescue-support';
                    const nebulaPlan = isRescueSupport
                      ? getNebulaWingNextRankUpgrade(selectedShadow)
                      : null;
                    const blockedByActiveBossCopy =
                      Boolean(selectedShadow.isBossShadow) &&
                      !isSummoned &&
                      summonedBossSources.has(selectedShadow.sourceEnemyId);
                    const rankBadge = RANK_STYLE[selectedShadow.rank] ?? RANK_STYLE.E;
                    const isAstral =
                      selectedShadow.id === ASTRAL_TITAN_SHADOW_ID ||
                      selectedShadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID;
                    const thumbUrl = isAstral
                      ? ASTRAL_TITAN_REF_IMAGE
                      : getItemImageUrl(selectedShadow.id);

                    return (
                      <div className="p-3.5 sm:p-4 rounded-xl bg-[#12172d] border border-[#7c3aed]/45 flex flex-col gap-3">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-14 h-14 rounded-xl bg-[#090b16] border border-[#a855f7]/55 flex items-center justify-center overflow-hidden shrink-0">
                              {!imgErrors[selectedShadow.id] ? (
                                <img
                                  src={thumbUrl}
                                  alt={selectedShadow.nameAr}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setImgErrors((prev) => ({
                                      ...prev,
                                      [selectedShadow.id]: true,
                                    }))
                                  }
                                  className={`w-12 h-12 rounded-md ${
                                    isAstral ? 'object-cover object-left-top' : 'object-contain'
                                  }`}
                                />
                              ) : (
                                <Ghost className="w-7 h-7 text-[#a855f7]" />
                              )}
                            </div>

                            <div className="flex flex-col gap-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm sm:text-base font-extrabold text-[#f5f0e8]">
                                  {selectedShadow.nameAr}
                                </h3>
                                <span
                                  className={`px-2 py-0.5 rounded border text-[11px] font-extrabold ${rankBadge}`}
                                >
                                  {selectedShadow.rankAr}
                                </span>
                                {(selectedShadow.citadelEnhanceCount ?? 0) > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#2b1047] border border-[#c084fc]/60 text-[10px] font-bold text-[#f3e8ff]">
                                    صقل القلعة +{selectedShadow.citadelEnhanceCount}/10
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-[#cbd5e1] font-mono-tabular">
                                <span className="inline-flex items-center gap-1 text-[#fde047] font-bold">
                                  <Sword className="w-3.5 h-3.5 text-[#a855f7]" />
                                  هجوم {effectiveAttackPower.toLocaleString('en-US')}
                                  {(selectedShadow.powerMultiplier ?? 1) > 1 && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#4c0519] border border-[#f43f5e]/70 text-[10px] font-extrabold text-[#fda4af]">
                                      ×{selectedShadow.powerMultiplier}
                                    </span>
                                  )}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Heart className="w-3.5 h-3.5 text-[#60a5fa]" />
                                  صحة {(selectedShadow.hp ?? selectedShadow.maxHp).toLocaleString('en-US')}/
                                  {selectedShadow.maxHp.toLocaleString('en-US')}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[#c4b5fd]">
                                  <Sparkles className="w-3.5 h-3.5" />
                                  مستوى {selectedShadow.level}/10
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEquipShadow(selectedShadow.id)}
                              disabled={isEquipped}
                              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                                isEquipped
                                  ? 'bg-[#0f293d] border border-[#38bdf8]/65 text-[#7dd3fc] cursor-default'
                                  : 'bg-[#19213c] hover:bg-[#232e54] border border-[#64748b]/40 text-[#e2e8f0] cursor-pointer'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isEquipped ? 'مجهّز للاستدعاء' : 'تجهيز'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onUpgradeShadow(selectedShadow.id)}
                              disabled={isMaxLevel || !canAffordUpgrade}
                              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 font-mono-tabular transition-colors ${
                                isMaxLevel
                                  ? 'bg-[#181c2e] border border-[#6366f1]/30 text-[#94a3b8] cursor-default'
                                  : canAffordUpgrade
                                    ? 'bg-[#2a1f10] hover:bg-[#3a2b16] border border-[#d4a359]/60 text-[#f3cd86] cursor-pointer'
                                    : 'bg-[#161822] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                              }`}
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              <span>
                                {isMaxLevel
                                  ? 'الحد الأقصى'
                                  : `ترقية (${upgradeCost.toLocaleString('en-US')})`}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleSummon(selectedShadow.id)}
                              disabled={blockedByActiveBossCopy}
                              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors ${
                                isSummoned
                                  ? 'bg-[#2d1a4d] hover:bg-[#3a2263] border border-[#a855f7]/60 text-[#e9d5ff] cursor-pointer'
                                  : blockedByActiveBossCopy
                                    ? 'bg-[#1a1629] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                                    : 'bg-[#2563eb] hover:bg-[#3b82f6] text-white cursor-pointer'
                              }`}
                            >
                              {isSummoned
                                ? 'إرجاع الظل'
                                : blockedByActiveBossCopy
                                  ? 'نشط بنسخة أخرى'
                                  : 'استدعاء الظل'}
                            </button>

                            {isRescueSupport &&
                              nebulaPlan?.canUpgrade &&
                              nebulaPlan.nextRank &&
                              onUpgradeNebulaWing && (
                                <button
                                  type="button"
                                  onClick={() => onUpgradeNebulaWing(selectedShadow.id)}
                                  disabled={
                                    !IS_DEVELOPER_TEST_MODE &&
                                    shadowShards < nebulaPlan.shardCost
                                  }
                                  className={`px-3 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 font-mono-tabular transition-colors ${
                                    IS_DEVELOPER_TEST_MODE ||
                                    shadowShards >= nebulaPlan.shardCost
                                      ? 'bg-gradient-to-l from-[#0284c7] to-[#10b981] hover:brightness-110 text-white cursor-pointer'
                                      : 'bg-[#161822] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                                  }`}
                                >
                                  <Heart className="w-3.5 h-3.5" />
                                  <span>
                                    تطوير ← {nebulaPlan.nextRank} ({nebulaPlan.shardCost} شظايا)
                                  </span>
                                </button>
                              )}
                          </div>
                        </div>

                        {renderShadowBadgeDetails(selectedShadow)}

                        {selectedShadow.abilities && selectedShadow.abilities.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {selectedShadow.abilities.map((ab) => (
                              <span
                                key={ab}
                                className="px-2.5 py-1 rounded-lg bg-[#0b1020] border border-[#f5f0e8]/10 text-[10.5px] text-[#cbd5e1]"
                              >
                                • {ab}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}

              {missingTemplates.length > 0 && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMissingTargets((v) => !v)}
                    className="self-start flex items-center gap-1.5 text-xs font-bold text-[#94a3b8] hover:text-[#e2e8f0] cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#6366f1]" />
                    <span>
                      أهداف الظلال المتاحة في العالم ({missingTemplates.length}){' '}
                      {showMissingTargets ? '▲' : '▼'}
                    </span>
                  </button>
                  {showMissingTargets && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {missingTemplates.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="px-3 py-2 rounded-lg bg-[#0b0e1a] border border-[#f5f0e8]/8 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#cbd5e1] truncate">{tpl.nameAr}</span>
                            <span className="text-[10px] font-mono-tabular text-[#64748b] truncate">
                              {tpl.nameEn}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-[#141930] border border-[#6366f1]/30 text-[10px] font-bold text-[#a5b4fc] shrink-0">
                            {tpl.rankAr}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
