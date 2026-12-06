import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpCircle,
  CheckCircle2,
  Coins,
  Crown,
  GitMerge,
  Ghost,
  Heart,
  Lock,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sword,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { getItemImageUrl } from '../systems/itemThumbnails';
import { GameItem, ShadowCompanion, ShadowRank } from '../types/game';
import { SASUKE_SWORD_ID, SHARINGAN_EYE_ID } from '../world/items';
import {
  canEvolveShadowToK,
  DARKNESS_KING_SOURCE_ID,
  evaluateShadowSellEligibility,
  EVOLVE_TO_K_SHARD_COST,
  getMergedShadowPower,
  getNebulaWingNextRankUpgrade,
  getNextMergeRank,
  getProjectedRankKStats,
  getRankLabelAr,
  getShadowRankIndex,
  isNebulaWingShadow,
  MERGE_SHADOW_SHARD_COST,
  SASUKE_BOSS_SOURCE_ID,
  SASUKE_SHADOW_BASE_ATTACK,
  SASUKE_SHADOW_EYE_REQ,
  SASUKE_SHADOW_ID,
  SASUKE_SHADOW_SWORD_REQ,
  SHADOW_SELL_VALUES_BY_RANK,
  UPGRADE_TO_S_SHARD_COST,
} from '../world/shadows';

interface ShadowEvolutionModalProps {
  shadows: ShadowCompanion[];
  shadowShards: number;
  coins: number;
  inventory?: GameItem[];
  infiniteCoins?: boolean;
  isOwner?: boolean;
  summonedShadowIds: string[];
  equippedShadowId: string | null;
  onUpgradeToS: (shadowId: string) => { ok: boolean; messageAr: string };
  onUpgradeNebulaWing?: (shadowId: string) => { ok: boolean; messageAr: string };
  onMergeShadows: (
    primaryId: string,
    secondaryId: string,
  ) => { ok: boolean; messageAr: string };
  onEvolveToK: (shadowId: string) => { ok: boolean; messageAr: string };
  onSellShadow: (
    shadowId: string,
    confirmProtectedBossSale?: boolean,
  ) => { ok: boolean; coinsEarned: number; messageAr: string };
  onUnlockSasukeShadow?: () => { ok: boolean; messageAr: string };
  onClose: () => void;
}

const RANK_STYLE: Record<ShadowRank, string> = {
  'M+': 'bg-gradient-to-l from-[#3b0764] via-[#4c0519] to-[#78350f] border-[#e879f9] text-[#fae8ff] shadow-[0_0_14px_rgba(232,121,249,0.35)]',
  K: 'bg-gradient-to-l from-[#4c0519] via-[#581c87] to-[#713f12] border-[#facc15] text-[#fef08a] shadow-[0_0_12px_rgba(250,204,21,0.3)]',
  SSS: 'bg-gradient-to-l from-[#3a0d2e] via-[#2c124f] to-[#4a2b09] border-[#fbbf24] text-[#fef08a]',
  SS: 'bg-[#3b0d2c] border-[#f43f5e] text-[#ffe4e6]',
  S: 'bg-[#2a1448] border-[#a855f7] text-[#e9d5ff]',
  A: 'bg-[#1e1b4b] border-[#818cf8] text-[#e0e7ff]',
  B: 'bg-[#1c1642] border-[#9333ea] text-[#d8b4fe]',
  C: 'bg-[#131c3d] border-[#6366f1] text-[#c7d2fe]',
  D: 'bg-[#101c3b] border-[#3b82f6] text-[#bfdbfe]',
  E: 'bg-[#0f172a] border-[#2563eb] text-[#93c5fd]',
};

const MERGE_LADDER: Array<[ShadowRank, ShadowRank]> = [
  ['E', 'D'],
  ['D', 'C'],
  ['C', 'B'],
  ['B', 'A'],
  ['A', 'S'],
  ['S', 'SS'],
  ['SS', 'SSS'],
];

const RANK_K_ABILITY_PREVIEW: string[] = [
  'زئير العرش المظلم — كل ضربة ثالثة تطلق دمار K (1.65× ضرر مع موجة صدمة)',
  'سلاسل الهاوية القرمزية — مدى قتالي أوسع (+0.85م)',
  'سرعة وهجوم سيادي معزّز (تبريد 0.76ث · سرعة حركة 8.6)',
  'تاج هالة ذهبي-قرمزي، ختم أرضي مزدوج، و6 شظايا هاوية مدارية',
];

type EvolutionTab = 'upgrade' | 'merge' | 'rankK' | 'shop' | 'sell';

export const ShadowEvolutionModal: React.FC<ShadowEvolutionModalProps> = ({
  shadows,
  shadowShards,
  coins,
  inventory = [],
  infiniteCoins = true,
  isOwner = false,
  summonedShadowIds,
  equippedShadowId,
  onUpgradeToS,
  onUpgradeNebulaWing,
  onMergeShadows,
  onEvolveToK,
  onSellShadow,
  onUnlockSasukeShadow,
  onClose,
}) => {
  const [tab, setTab] = useState<EvolutionTab>('upgrade');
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
    sasukeSwordCount >= SASUKE_SHADOW_SWORD_REQ && sharinganEyeCount >= SASUKE_SHADOW_EYE_REQ;
  const [primaryId, setPrimaryId] = useState<string>('');
  const [secondaryId, setSecondaryId] = useState<string>('');
  const [confirmSellId, setConfirmSellId] = useState<string>('');
  const [highRiskUnlocked, setHighRiskUnlocked] = useState<boolean>(false);
  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false);
  const sellLockRef = useRef<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    ok: boolean;
    messageAr: string;
  } | null>(null);

  const shardThumb = useMemo(() => getItemImageUrl('shadow-shards'), []);

  const sortedShadows = useMemo(
    () =>
      [...shadows].sort((a, b) => {
        const rankDiff = getShadowRankIndex(b.rank) - getShadowRankIndex(a.rank);
        if (rankDiff !== 0) return rankDiff;
        return b.attackPower - a.attackPower;
      }),
    [shadows],
  );

  const nebulaWingShadow = useMemo(
    () => sortedShadows.find((s) => isNebulaWingShadow(s)) ?? null,
    [sortedShadows],
  );

  const upgradeCandidates = useMemo(
    () => sortedShadows.filter((s) => getShadowRankIndex(s.rank) < getShadowRankIndex('S')),
    [sortedShadows],
  );

  const alreadyTopTier = useMemo(
    () => sortedShadows.filter((s) => getShadowRankIndex(s.rank) >= getShadowRankIndex('S')),
    [sortedShadows],
  );

  const darknessKingCopies = useMemo(
    () => sortedShadows.filter((s) => s.sourceEnemyId === DARKNESS_KING_SOURCE_ID),
    [sortedShadows],
  );

  const sellEntries = useMemo(
    () =>
      sortedShadows.map((s) => ({
        shadow: s,
        eligibility: evaluateShadowSellEligibility(
          s,
          shadows,
          summonedShadowIds,
          equippedShadowId,
        ),
      })),
    [sortedShadows, shadows, summonedShadowIds, equippedShadowId],
  );

  const confirmSellEntry = useMemo(
    () => sellEntries.find((e) => e.shadow.id === confirmSellId) ?? null,
    [sellEntries, confirmSellId],
  );

  const selectedPrimary = shadows.find((s) => s.id === primaryId) ?? null;
  const selectedSecondary = shadows.find((s) => s.id === secondaryId) ?? null;

  const eligibleSecondaries = useMemo(() => {
    if (!selectedPrimary) return [];
    return sortedShadows.filter(
      (s) => s.id !== selectedPrimary.id && s.rank === selectedPrimary.rank,
    );
  }, [sortedShadows, selectedPrimary]);

  const mergeNextRank = selectedPrimary ? getNextMergeRank(selectedPrimary.rank) : null;
  const canExecuteMerge = Boolean(
    selectedPrimary &&
      selectedSecondary &&
      selectedPrimary.id !== selectedSecondary.id &&
      selectedPrimary.rank === selectedSecondary.rank &&
      mergeNextRank &&
      shadowShards >= MERGE_SHADOW_SHARD_COST,
  );

  const switchTab = (next: EvolutionTab) => {
    setTab(next);
    setStatusFeedback(null);
    setConfirmSellId('');
    setHighRiskUnlocked(false);
  };

  const handleSelectPrimary = (id: string) => {
    setPrimaryId(id);
    setStatusFeedback(null);
    const nextPrimary = shadows.find((s) => s.id === id);
    if (!nextPrimary) {
      setSecondaryId('');
      return;
    }
    if (
      !secondaryId ||
      secondaryId === id ||
      shadows.find((s) => s.id === secondaryId)?.rank !== nextPrimary.rank
    ) {
      const autoMatch = sortedShadows.find(
        (s) => s.id !== id && s.rank === nextPrimary.rank,
      );
      setSecondaryId(autoMatch?.id ?? '');
    }
  };

  const handleUpgrade = (shadowId: string) => {
    if (isProcessingAction) return;
    setIsProcessingAction(true);
    try {
      const res = onUpgradeToS(shadowId);
      setStatusFeedback(res);
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleMerge = () => {
    if (!selectedPrimary || !selectedSecondary || isProcessingAction) return;
    setIsProcessingAction(true);
    try {
      const res = onMergeShadows(selectedPrimary.id, selectedSecondary.id);
      setStatusFeedback(res);
      if (res.ok) {
        setSecondaryId('');
      }
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleEvolveK = (shadowId: string) => {
    if (isProcessingAction) return;
    setIsProcessingAction(true);
    try {
      const res = onEvolveToK(shadowId);
      setStatusFeedback(res);
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleOpenSellConfirm = (shadowId: string) => {
    setConfirmSellId(shadowId);
    setHighRiskUnlocked(false);
    setStatusFeedback(null);
  };

  const handleConfirmSell = () => {
    if (!confirmSellEntry || isProcessingAction || sellLockRef.current) return;
    const { shadow, eligibility } = confirmSellEntry;
    if (!eligibility.canSell) return;
    if (eligibility.requiresHighRiskConfirm && !highRiskUnlocked) return;

    sellLockRef.current = true;
    setIsProcessingAction(true);
    try {
      const res = onSellShadow(shadow.id, eligibility.requiresHighRiskConfirm ? highRiskUnlocked : false);
      setStatusFeedback({ ok: res.ok, messageAr: res.messageAr });
      if (res.ok) {
        setConfirmSellId('');
        setHighRiskUnlocked(false);
        if (primaryId === shadow.id) setPrimaryId('');
        if (secondaryId === shadow.id) setSecondaryId('');
      }
    } finally {
      setIsProcessingAction(false);
      sellLockRef.current = false;
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-45 flex items-center justify-center p-2.5 sm:p-4 bg-[#070812]/92"
    >
      <div className="w-full max-w-4xl bg-[#0e101f] border border-[#a855f7]/45 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-l from-[#1c1033] via-[#13142a] to-[#0e1222] border-b border-[#a855f7]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#241345] border border-[#c084fc]/60 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#d8b4fe]" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold text-[#f5f0e8] truncate">
                مركز تطوير الظلال · بيت التطوير
              </h2>
              <span className="text-[11px] sm:text-xs text-[#c4b5fd] truncate">
                تحت حراسة أومبرا الخالد · ترقية، دمج، تطوير رتبة K، وبيع الظلال
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#16122c] border border-[#38d9ff]/45 flex items-center gap-1.5">
              <img
                src={shardThumb}
                alt="شظايا الظلال"
                className="w-4 h-4 sm:w-5 sm:h-5 rounded object-cover"
              />
              <span className="hidden sm:inline text-xs text-[#bae6fd] font-bold">الشظايا:</span>
              <span className="font-mono-tabular text-xs sm:text-sm font-extrabold text-[#38d9ff]">
                {shadowShards}
              </span>
            </div>

            <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#1e1810] border border-[#d4a359]/45 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#facc15]" />
              <span className="font-mono-tabular text-xs sm:text-sm font-extrabold text-[#fde68a]">
                {isOwner || infiniteCoins ? '∞ لا نهائية' : coins.toLocaleString()}
              </span>
              {!(isOwner || infiniteCoins) && (
                <span className="text-[10px] text-[#e8be74] font-bold">د.س</span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-lg bg-[#191c33] hover:bg-[#252a4a] border border-[#f5f0e8]/15 flex items-center justify-center text-[#d5ccbe] cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2.5 bg-[#0c0e1b] border-b border-[#f5f0e8]/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => switchTab('upgrade')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'upgrade'
                  ? 'bg-[#6d28d9] text-white border border-[#c084fc]/60'
                  : 'bg-[#15182c] hover:bg-[#1e2340] text-[#cbd5e1] border border-[#f5f0e8]/10'
              }`}
            >
              <ArrowUpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>ترقية إلى S ({UPGRADE_TO_S_SHARD_COST})</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('merge')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'merge'
                  ? 'bg-[#0284c7] text-white border border-[#38d9ff]/60'
                  : 'bg-[#15182c] hover:bg-[#1e2340] text-[#cbd5e1] border border-[#f5f0e8]/10'
              }`}
            >
              <GitMerge className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>دمج الظلال ({MERGE_SHADOW_SHARD_COST})</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('rankK')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'rankK'
                  ? 'bg-gradient-to-l from-[#9f1239] via-[#7e22ce] to-[#b45309] text-[#fef08a] border border-[#facc15]/80'
                  : 'bg-[#1e1229] hover:bg-[#2c173d] text-[#fde68a] border border-[#facc15]/30'
              }`}
            >
              <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>تطوير رتبة K ({EVOLVE_TO_K_SHARD_COST})</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('shop')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'shop'
                  ? 'bg-gradient-to-l from-[#991b1b] via-[#581c87] to-[#1e3a8a] text-[#fef08a] border border-[#f87171]/80'
                  : 'bg-[#1b1224] hover:bg-[#281936] text-[#fecdd3] border border-[#dc2626]/35'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>متجر الظلال · Sasuke K+</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('sell')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'sell'
                  ? 'bg-[#b45309] text-[#fef3c7] border border-[#fbbf24]/75'
                  : 'bg-[#1a1714] hover:bg-[#292219] text-[#fde68a] border border-[#d4a359]/30'
              }`}
            >
              <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>بيع الظلال · SELL SHADOWS</span>
            </button>
          </div>

          <span className="text-[11px] text-[#94a3b8] font-mono-tabular">
            المخزون: {shadows.length} ظل
          </span>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex flex-col gap-4 sm:gap-5">
          {statusFeedback && (
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                statusFeedback.ok
                  ? 'bg-[#113324] border-[#4ade80]/55 text-[#bbf7d0]'
                  : 'bg-[#36141a] border-[#fb7185]/55 text-[#fecdd3]'
              }`}
            >
              {statusFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{statusFeedback.messageAr}</span>
            </div>
          )}

          {tab === 'upgrade' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 rounded-xl bg-[#15132b] border border-[#a855f7]/35 text-xs text-[#d8b4fe] leading-relaxed">
                اختر أي ظل دون الرتبة <strong className="text-white">S</strong> لترقيته مباشرة إلى{' '}
                <strong className="text-[#f3e8ff]">S</strong> مقابل{' '}
                <strong className="text-[#38d9ff] font-mono-tabular">
                  {UPGRADE_TO_S_SHARD_COST} شظايا ظلال
                </strong>
                . كما يمكنك تطوير <strong className="text-[#7dd3fc]">ظل جناح السديم</strong> مباشرة
                حتى رتبة <strong className="text-[#fef08a]">SSS</strong> للوصول إلى{' '}
                <strong className="text-[#6ee7b7]">25% شفاء مباشر</strong>.
              </div>

              {nebulaWingShadow && onUpgradeNebulaWing && (() => {
                const plan = getNebulaWingNextRankUpgrade(nebulaWingShadow);
                const canAfford = plan.canUpgrade && shadowShards >= plan.shardCost;
                return (
                  <div className="p-4 rounded-xl bg-gradient-to-l from-[#0d2238] via-[#10203a] to-[#1a1336] border border-[#38bdf8]/60 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="text-sm font-extrabold text-[#e0f2fe] flex items-center gap-1.5">
                          <Heart className="w-4 h-4 text-[#34d399]" />
                          تطوير ظل جناح السديم (شفاء مباشر حتى 25% عند SSS)
                        </span>
                        <span className="text-[11px] text-[#bae6fd]">
                          يمنح شفاءً مباشراً دورياً أثناء القتال وعند الإنقاذ (بحد أقصى 25% في أقوى تطويرة SSS).
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded border text-xs font-extrabold ${
                          RANK_STYLE[nebulaWingShadow.rank]
                        }`}
                      >
                        {nebulaWingShadow.rankAr}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-[#e2e8f0]">
                      <span className="text-[#6ee7b7] font-bold">
                        العلاج: {plan.currentPctLabel}
                        {plan.nextPctLabel && (
                          <>
                            {' '}← <strong className="text-[#fef08a]">{plan.nextPctLabel}</strong>
                          </>
                        )}
                      </span>
                      {plan.canUpgrade && plan.nextRank && (
                        <>
                          <span>
                            هجوم: {nebulaWingShadow.attackPower} ←{' '}
                            <strong className="text-[#e9d5ff]">{plan.projectedAttack}</strong>
                          </span>
                          <span>
                            صحة: {nebulaWingShadow.maxHp} ←{' '}
                            <strong className="text-[#bae6fd]">{plan.projectedMaxHp}</strong>
                          </span>
                        </>
                      )}
                    </div>

                    {plan.canUpgrade && plan.nextRank ? (
                      <button
                        type="button"
                        disabled={!canAfford || isProcessingAction}
                        onClick={() => {
                          if (isProcessingAction) return;
                          setIsProcessingAction(true);
                          try {
                            const res = onUpgradeNebulaWing(nebulaWingShadow.id);
                            setStatusFeedback(res);
                          } finally {
                            setIsProcessingAction(false);
                          }
                        }}
                        className={`w-full py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
                          canAfford && !isProcessingAction
                            ? 'bg-gradient-to-l from-[#0284c7] to-[#10b981] hover:brightness-110 text-white cursor-pointer'
                            : 'bg-[#1a1d2e] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                        <span>
                          تطوير جناح السديم إلى رتبة {plan.nextRank} ({plan.shardCost} شظايا ظلال)
                        </span>
                      </button>
                    ) : (
                      <div className="px-3 py-2 rounded-lg bg-[#113324] border border-[#34d399]/50 text-xs font-extrabold text-[#6ee7b7] flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>وصل جناح السديم إلى أقصى رتبة SSS · علاج {plan.currentPctLabel}</span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {upgradeCandidates.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#121629] border border-[#f5f0e8]/10 text-center flex flex-col items-center gap-2">
                  <Ghost className="w-8 h-8 text-[#a855f7]" />
                  <p className="text-xs font-bold text-[#e2e8f0]">
                    لا توجد حالياً ظلال دون الرتبة S للترقية.
                  </p>
                  <p className="text-[11px] text-[#94a3b8]">
                    استخرج ظلال المقاتلين والوحوش في المدينة (رتب E إلى A) ثم عد لترقيتها إلى S.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {upgradeCandidates.map((s) => {
                    const canAfford = shadowShards >= UPGRADE_TO_S_SHARD_COST;
                    const projectedAtk = Math.max(54, Math.round(s.attackPower * 1.9));
                    return (
                      <div
                        key={s.id}
                        className="p-4 rounded-xl bg-[#13172b] border border-[#6366f1]/40 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-extrabold text-[#f5f0e8] truncate">
                              {s.nameAr}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[#94a3b8] truncate">
                              {s.nameEn}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-extrabold shrink-0 ${
                              RANK_STYLE[s.rank]
                            }`}
                          >
                            {s.rankAr}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-mono-tabular text-[#cbd5e1]">
                          <span className="inline-flex items-center gap-1">
                            <Sword className="w-3.5 h-3.5 text-[#a855f7]" />
                            {s.attackPower} ← <strong className="text-[#e9d5ff]">{projectedAtk}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 text-[#60a5fa]" />
                            {s.maxHp}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUpgrade(s.id)}
                          disabled={!canAfford || isProcessingAction}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
                            canAfford && !isProcessingAction
                              ? 'bg-[#7c3aed] hover:bg-[#8b5cf6] text-white cursor-pointer'
                              : 'bg-[#1a1d2e] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          <ArrowUpCircle className="w-4 h-4" />
                          <span>
                            ترقية إلى رتبة S ({UPGRADE_TO_S_SHARD_COST} شظايا)
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {alreadyTopTier.length > 0 && (
                <div className="flex flex-col gap-2 pt-1">
                  <span className="text-[11px] font-bold text-[#94a3b8]">
                    ظلال برتبة S أو أعلى (استخدم الدمج لرفعها إلى SS ثم SSS، وتبويب رتبة K لملك الظلام)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {alreadyTopTier.map((s) => (
                      <div
                        key={s.id}
                        className="px-3 py-2 rounded-lg bg-[#111424] border border-[#f5f0e8]/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#e2e8f0] truncate">{s.nameAr}</span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${
                            RANK_STYLE[s.rank]
                          }`}
                        >
                          {s.rank}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'merge' && (
            <div className="flex flex-col gap-5">
              {/* Merge Rules & Ladder */}
              <div className="p-3.5 rounded-xl bg-[#0f192b] border border-[#38d9ff]/35 flex flex-col gap-2.5">
                <div className="text-xs text-[#bae6fd] leading-relaxed">
                  ادمج ظلين مملوكين من <strong className="text-white">نفس الرتبة</strong> مقابل{' '}
                  <strong className="text-[#38d9ff] font-mono-tabular">
                    {MERGE_SHADOW_SHARD_COST} شظية ظلال
                  </strong>{' '}
                  لإنتاج ظل واحد بالرتبة التالية وبـ<strong className="text-[#fde047]">ضعف القوة (بحد أدنى 1,000)</strong>{' '}
                  حتى <strong className="text-[#fef08a]">SSS</strong> (لتطوير ملك الظلام إلى{' '}
                  <strong className="text-[#facc15]">K</strong> استخدم تبويب تطوير رتبة K).
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {MERGE_LADDER.map(([from, to]) => (
                    <span
                      key={from}
                      className="px-2 py-0.5 rounded bg-[#14233b] border border-[#38bdf8]/30 text-[10px] font-mono-tabular font-bold text-[#e0f2fe]"
                    >
                      {from} + {from} ← {to}
                    </span>
                  ))}
                  <span className="px-2 py-0.5 rounded bg-[#3b0d2c] border border-[#facc15]/55 text-[10px] font-mono-tabular font-extrabold text-[#fef08a]">
                    SSS ← K (تطوير خاص)
                  </span>
                </div>
              </div>

              {/* Dual Selector Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Primary Shadow Selection */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#e9d5ff]">
                    1. الظل الأساسي (تُحفظ هويته ومظهره)
                  </span>
                  <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                    {sortedShadows.map((s) => {
                      const active = s.id === primaryId;
                      const isMaxMerge = getNextMergeRank(s.rank) === null;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectPrimary(s.id)}
                          className={`p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#241545] border-[#c084fc]'
                              : 'bg-[#121629] hover:bg-[#191f38] border-[#f5f0e8]/10'
                          }`}
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-[#f5f0e8] truncate">
                              {s.nameAr}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[#94a3b8]">
                              هجوم {s.attackPower} · مستوى {s.level}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${
                              RANK_STYLE[s.rank]
                            }`}
                          >
                            {isMaxMerge ? `${s.rank} (أقصى دمج)` : s.rank}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Secondary Shadow Selection */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#bae6fd]">
                    2. الظل المدموج (يُستهلك لإتمام الدمج)
                  </span>
                  {!selectedPrimary ? (
                    <div className="p-4 rounded-xl bg-[#111526] border border-[#f5f0e8]/10 text-xs text-[#94a3b8]">
                      اختر الظل الأساسي أولاً لعرض الظلال المطابقة لرتبته.
                    </div>
                  ) : !mergeNextRank ? (
                    <div className="p-4 rounded-xl bg-[#291722] border border-[#fbbf24]/45 text-xs text-[#fef08a] leading-relaxed flex flex-col gap-2">
                      <span>
                        {selectedPrimary.rank === 'K'
                          ? 'هذا الظل بلغ أقصى رتبة سيادية (K) ولا يمكن دمجه مجدداً.'
                          : selectedPrimary.sourceEnemyId === DARKNESS_KING_SOURCE_ID
                            ? 'ملك الظلام في رتبة SSS جاهز للارتقاء إلى الرتبة السيادية K من تبويب (تطوير رتبة K)!'
                            : 'هذا الظل يحمل أقصى رتبة للدمج العادي (SSS) ولا يمكن دمجه مجدداً.'}
                      </span>
                      {selectedPrimary.sourceEnemyId === DARKNESS_KING_SOURCE_ID &&
                        selectedPrimary.rank === 'SSS' && (
                          <button
                            type="button"
                            onClick={() => switchTab('rankK')}
                            className="self-start px-3 py-1.5 rounded-lg bg-[#9f1239] hover:bg-[#be123c] border border-[#facc15]/60 text-[11px] font-extrabold text-[#fef08a] cursor-pointer"
                          >
                            الانتقال إلى تطوير رتبة K
                          </button>
                        )}
                    </div>
                  ) : eligibleSecondaries.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#14182b] border border-[#f5f0e8]/10 text-xs text-[#cbd5e1] leading-relaxed">
                      لا تملك ظلاً ثانياً من الرتبة <strong className="text-white">{selectedPrimary.rank}</strong> حالياً.
                      استخرج ظلاً آخر أو رقِّ ظلاً إلى نفس الرتبة لإتمام الدمج.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {eligibleSecondaries.map((s) => {
                        const active = s.id === secondaryId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSecondaryId(s.id);
                              setStatusFeedback(null);
                            }}
                            className={`p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#102945] border-[#38d9ff]'
                                : 'bg-[#121629] hover:bg-[#191f38] border-[#f5f0e8]/10'
                            }`}
                          >
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-[#f5f0e8] truncate">
                                {s.nameAr}
                              </span>
                              <span className="text-[10px] font-mono-tabular text-[#94a3b8]">
                                هجوم {s.attackPower} · مستوى {s.level}
                              </span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${
                                RANK_STYLE[s.rank]
                              }`}
                            >
                              {s.rank}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Result Preview & Confirm */}
              {selectedPrimary && selectedSecondary && mergeNextRank && (
                <div className="p-4 rounded-xl bg-gradient-to-l from-[#1a1338] to-[#101c33] border border-[#38d9ff]/45 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#f5f0e8]">
                      <span>{selectedPrimary.nameAr}</span>
                      <span className={`px-2 py-0.5 rounded border text-[10px] ${RANK_STYLE[selectedPrimary.rank]}`}>
                        {selectedPrimary.rank} + {selectedSecondary.rank}
                      </span>
                      <ArrowLeft className="w-3.5 h-3.5 text-[#38d9ff]" />
                      <span className={`px-2.5 py-0.5 rounded border text-[11px] ${RANK_STYLE[mergeNextRank]}`}>
                        {getRankLabelAr(mergeNextRank)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[#cbd5e1]">
                      <span>
                        القوة الجديدة:{' '}
                        <strong className="text-[#fde047]">
                          {getMergedShadowPower(
                            selectedPrimary.attackPower,
                            selectedSecondary.attackPower,
                          ).toLocaleString('en-US')}
                        </strong>{' '}
                        (الحد الأدنى 1,000)
                      </span>
                      <span>
                        التكلفة: <strong className="text-[#38d9ff]">{MERGE_SHADOW_SHARD_COST} شظية</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleMerge}
                    disabled={!canExecuteMerge || isProcessingAction}
                    className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shrink-0 transition-colors ${
                      canExecuteMerge && !isProcessingAction
                        ? 'bg-[#38d9ff] hover:bg-[#66e3ff] text-[#07131d] cursor-pointer'
                        : 'bg-[#1a1d2e] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    <GitMerge className="w-4 h-4" />
                    <span>تنفيذ الدمج ({MERGE_SHADOW_SHARD_COST} شظية)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'rankK' && (
            <div className="flex flex-col gap-4">
              {/* Sovereign K Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-l from-[#3b071e] via-[#261042] to-[#2e1e08] border border-[#facc15]/55 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-[#facc15]" />
                    <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a]">
                      الارتقاء السيادي · رتبة K (أعلى من SSS)
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded border border-[#facc15]/70 bg-[#4c0519]/80 text-[10px] font-mono-tabular font-extrabold text-[#fef08a]">
                    E → D → C → B → A → S → SS → SSS → K
                  </span>
                </div>
                <p className="text-xs text-[#fde68a]/90 leading-relaxed">
                  التطوير إلى الرتبة <strong className="text-white">K</strong> طقس دائم وحصري لظل{' '}
                  <strong className="text-[#fda4af]">ملك الظلام (THE DARKNESS KING)</strong> بعد وصوله
                  إلى رتبة <strong className="text-[#fef08a]">SSS</strong>. التكلفة:{' '}
                  <strong className="text-[#38d9ff] font-mono-tabular">
                    {EVOLVE_TO_K_SHARD_COST} شظية ظلال
                  </strong>{' '}
                  (العملاق المؤسس يمنح 40 شظية وملك الظلام يمنح 100 شظية لكل هزيمة).
                </p>
              </div>

              {/* Abilities Preview */}
              <div className="p-3.5 rounded-xl bg-[#140f24] border border-[#f43f5e]/35 flex flex-col gap-2">
                <span className="text-xs font-extrabold text-[#fda4af]">
                  مزايا وقدرات ملك الظلام بعد الارتقاء إلى رتبة K:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#e2e8f0]">
                  {RANK_K_ABILITY_PREVIEW.map((ab) => (
                    <div
                      key={ab}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0d0a18] border border-[#facc15]/20 flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                      <span>{ab}</span>
                    </div>
                  ))}
                </div>
              </div>

              {darknessKingCopies.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#121226] border border-[#f5f0e8]/12 text-center flex flex-col items-center gap-2">
                  <Crown className="w-9 h-9 text-[#f43f5e]/75" />
                  <p className="text-xs sm:text-sm font-bold text-[#f5f0e8]">
                    لا تملك ظل ملك الظلام (THE DARKNESS KING) بعد
                  </p>
                  <p className="text-[11px] text-[#94a3b8] max-w-md leading-relaxed">
                    ادخل بوابة الزعيم الثاني واهزم ملك الظلام (+100 شظية ظلال)، استخرج ظله (SS)،
                    ادمجه مع ظل آخر من رتبة SS للوصول إلى SSS، ثم عد إلى هنا للارتقاء إلى رتبة K.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {darknessKingCopies.map((dk, idx) => {
                    const check = canEvolveShadowToK(dk);
                    const isAlreadyK = dk.rank === 'K' || Boolean(dk.evolvedToKAt);
                    const hasSSS = dk.rank === 'SSS';
                    const hasShards = shadowShards >= EVOLVE_TO_K_SHARD_COST;
                    const projected = getProjectedRankKStats(dk);
                    const canConfirm = check.eligible && hasShards && !isProcessingAction;

                    return (
                      <div
                        key={dk.id}
                        className={`p-4 rounded-xl border flex flex-col gap-3.5 ${
                          isAlreadyK
                            ? 'bg-gradient-to-l from-[#2c081a] via-[#1c0f33] to-[#241809] border-[#facc15]/80'
                            : 'bg-[#161028] border-[#f43f5e]/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
                              <span className="text-sm sm:text-base font-extrabold text-[#f5f0e8]">
                                {dk.nameAr}
                                {darknessKingCopies.length > 1 ? ` · نسخة #${idx + 1}` : ''}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono-tabular text-[#fda4af]">
                              {dk.nameEn} · مستوى {dk.level}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded border text-xs font-extrabold shrink-0 ${
                              RANK_STYLE[dk.rank]
                            }`}
                          >
                            {dk.rankAr}
                          </span>
                        </div>

                        {isAlreadyK ? (
                          <div className="p-3 rounded-lg bg-[#142a1e] border border-[#4ade80]/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[#bbf7d0] font-bold">
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              تم الارتقاء الدائم إلى الرتبة السيادية K (محفوظ ولا يمكن تكراره)
                            </span>
                            <span className="font-mono-tabular text-[#fef08a]">
                              هجوم {dk.attackPower} · صحة {dk.maxHp}
                            </span>
                          </div>
                        ) : (
                          <>
                            {/* Requirements Checklist */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bold">
                              <div className="px-3 py-2 rounded-lg bg-[#11291e] border border-[#4ade80]/40 text-[#bbf7d0] flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>ظل ملك الظلام مملوك</span>
                              </div>
                              <div
                                className={`px-3 py-2 rounded-lg border flex items-center gap-1.5 ${
                                  hasSSS
                                    ? 'bg-[#11291e] border-[#4ade80]/40 text-[#bbf7d0]'
                                    : 'bg-[#2a171c] border-[#fb7185]/40 text-[#fecdd3]'
                                }`}
                              >
                                {hasSSS ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>رتبة SSS مطلوبة (الحالية: {dk.rank})</span>
                              </div>
                              <div
                                className={`px-3 py-2 rounded-lg border flex items-center gap-1.5 font-mono-tabular ${
                                  hasShards
                                    ? 'bg-[#11291e] border-[#4ade80]/40 text-[#bbf7d0]'
                                    : 'bg-[#2a171c] border-[#fb7185]/40 text-[#fecdd3]'
                                }`}
                              >
                                {hasShards ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>
                                  الشظايا: {shadowShards} / {EVOLVE_TO_K_SHARD_COST}
                                </span>
                              </div>
                            </div>

                            {/* Stats Comparison */}
                            <div className="p-3 rounded-lg bg-[#0d0a1a] border border-[#facc15]/30 flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular">
                              <div className="flex flex-wrap items-center gap-4">
                                <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                                  <Sword className="w-4 h-4 text-[#f43f5e]" />
                                  الهجوم: {dk.attackPower}
                                  <ArrowLeft className="w-3.5 h-3.5 text-[#facc15]" />
                                  <strong className="text-[#fef08a] text-sm">
                                    {projected.attackPower}
                                  </strong>
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                                  <Heart className="w-4 h-4 text-[#c084fc]" />
                                  الصحة: {dk.maxHp}
                                  <ArrowLeft className="w-3.5 h-3.5 text-[#facc15]" />
                                  <strong className="text-[#fef08a] text-sm">
                                    {projected.maxHp}
                                  </strong>
                                </span>
                              </div>
                              <span className="text-[11px] text-[#fda4af] font-bold">
                                الحجم: 0.42 ← 0.48 · التبريد: 1.0ث ← 0.76ث
                              </span>
                            </div>

                            {/* Action */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {!hasSSS ? (
                                <button
                                  type="button"
                                  onClick={() => switchTab('merge')}
                                  className="px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
                                >
                                  <GitMerge className="w-4 h-4" />
                                  <span>ادمج {dk.rank} + {dk.rank} إلى SSS أولاً</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#fde68a]">
                                  التطوير نهائي ويُحفظ فوراً مع الحفاظ على مظهر وهوية ملك الظلام.
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleEvolveK(dk.id)}
                                disabled={!canConfirm}
                                className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-colors ${
                                  canConfirm
                                    ? 'bg-gradient-to-l from-[#be123c] via-[#7e22ce] to-[#d97706] hover:brightness-110 text-[#fef08a] border border-[#facc15] cursor-pointer'
                                    : 'bg-[#1a1d2e] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                                }`}
                              >
                                <Crown className="w-4 h-4" />
                                <span>
                                  تأكيد الارتقاء إلى رتبة K ({EVOLVE_TO_K_SHARD_COST} شظية)
                                </span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'shop' && (
            <div className="flex flex-col gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-bl from-[#220b16] via-[#13142c] to-[#0c162b] border border-[#dc2626]/55 flex flex-col gap-4">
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
                        متجر الظلال · ظل ساسكي الخاص (كوساناغي + تشيدوري البرقي)
                      </span>
                      <span className="text-[11px] text-[#cbd5e1]">
                        الضربة المدمجة الأساسية {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} بدون أي تطوير · قابل للاستدعاء والإخفاء والقتال
                      </span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold shrink-0 ${RANK_STYLE.K}`}>
                    رتبة +K
                  </span>
                </div>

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
                        <span className="text-[10px] text-[#94a3b8]">نسبة السقوط 7%</span>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-extrabold text-[#f5f0e8]">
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
                        <span className="text-[10px] text-[#94a3b8]">نسبة السقوط 15% لكل عين</span>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-extrabold text-[#f5f0e8]">
                      {sharinganEyeCount} / {SASUKE_SHADOW_EYE_REQ}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f5f0e8]/10">
                  <span className="text-[11px] text-[#cbd5e1]">
                    تُخصم المتطلبات فقط بعد نجاح تفعيل الظل، ولا يُسمح بالحصول المتكرر.
                  </span>

                  <button
                    type="button"
                    disabled={
                      hasSasukeShadowOwned ||
                      !hasSasukeRequirements ||
                      !onUnlockSasukeShadow ||
                      isProcessingAction
                    }
                    onClick={() => {
                      if (!onUnlockSasukeShadow || isProcessingAction) return;
                      setIsProcessingAction(true);
                      try {
                        const res = onUnlockSasukeShadow();
                        setStatusFeedback(res);
                      } finally {
                        setIsProcessingAction(false);
                      }
                    }}
                    className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-colors ${
                      hasSasukeShadowOwned
                        ? 'bg-[#143324] border border-[#4ade80]/50 text-[#86efac] cursor-default'
                        : hasSasukeRequirements && onUnlockSasukeShadow && !isProcessingAction
                          ? 'bg-gradient-to-l from-[#dc2626] via-[#7c3aed] to-[#0284c7] hover:brightness-110 text-white border border-[#facc15]/70 cursor-pointer'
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
                        <span>أكمل المتطلبات أولاً</span>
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
          )}

          {tab === 'sell' && (
            <div className="flex flex-col gap-4">
              {/* Economy & Protection Notice */}
              <div className="p-3.5 rounded-xl bg-[#1b160f] border border-[#d4a359]/40 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#fef08a] flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-[#facc15]" />
                    SELL SHADOWS · بيع الظلال مقابل العملات (د.س)
                  </span>
                  <span className="text-[10px] text-[#e8be74] font-bold">
                    +50 د.س لكل مستوى إضافي · 1.25× لنسخ الزعماء الإضافية
                  </span>
                </div>
                <p className="text-[11px] text-[#e5d5bc] leading-relaxed">
                  يمكنك الآن بيع <strong className="text-white">جميع الظلال</strong> مهما كانت
                  رتبتها أو نوعها، بما فيها رتب{' '}
                  <strong className="text-[#fda4af]">SS وSSS وK</strong> والظلال الفريدة وظلال
                  الزعماء والظلال الأساسية. لا يُحذف أي ظل إلا بعد عرض السعر وتأكيدك الصريح.
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tabular">
                  {(['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'K'] as ShadowRank[]).map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded bg-[#241d14] border border-[#d4a359]/30 text-[#fde68a]"
                    >
                      {r}: {SHADOW_SELL_VALUES_BY_RANK[r].toLocaleString()}
                    </span>
                  ))}
                </div>
              </div>

              {/* Explicit Confirmation Panel */}
              {confirmSellEntry && (
                <div
                  className={`p-4 rounded-xl border flex flex-col gap-3 ${
                    confirmSellEntry.eligibility.requiresHighRiskConfirm
                      ? 'bg-[#2f1018] border-[#fb7185]/80'
                      : 'bg-[#231b0e] border-[#facc15]/75'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-extrabold text-[#fef08a] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[#fbbf24]" />
                        تأكيد بيع الظل (لا يمكن التراجع بعد البيع)
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                        <span>{confirmSellEntry.shadow.nameAr}</span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] ${
                            RANK_STYLE[confirmSellEntry.shadow.rank]
                          }`}
                        >
                          {confirmSellEntry.shadow.rankAr}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#cbd5e1]">
                          مستوى {confirmSellEntry.shadow.level}
                        </span>
                      </div>
                      <span className="text-xs font-mono-tabular text-[#fde68a]">
                        قيمة البيع:{' '}
                        <strong className="text-[#4ade80] text-sm">
                          +{confirmSellEntry.eligibility.sellValue.toLocaleString()} د.س
                        </strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmSellId('');
                        setHighRiskUnlocked(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#1a1c2d] hover:bg-[#262a42] text-[11px] font-bold text-[#cbd5e1] cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>

                  {(confirmSellEntry.eligibility.isCurrentlyActive ||
                    confirmSellEntry.eligibility.isCurrentlyEquipped) && (
                    <div className="px-3 py-1.5 rounded-lg bg-[#2b1f0b] border border-[#f59e0b]/45 text-[11px] text-[#fde68a] font-bold">
                      تنبيه: هذا الظل مستدعى أو مجهّز حالياً وسيتم إرجاعه وإلغاء تجهيزه تلقائياً فور
                      تأكيد البيع.
                    </div>
                  )}

                  {confirmSellEntry.eligibility.requiresHighRiskConfirm && (
                    <label className="p-2.5 rounded-lg bg-[#1d0a10] border border-[#fb7185]/50 flex items-center gap-2.5 text-xs text-[#fecdd3] font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={highRiskUnlocked}
                        onChange={(e) => setHighRiskUnlocked(e.target.checked)}
                        className="w-4 h-4 accent-[#f43f5e] shrink-0"
                      />
                      <span>
                        أؤكد أنني أرغب في بيع هذا الظل النادر / الفريد نهائياً مقابل{' '}
                        {confirmSellEntry.eligibility.sellValue.toLocaleString()} د.س
                      </span>
                    </label>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmSellId('');
                        setHighRiskUnlocked(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#191d30] hover:bg-[#252b47] border border-[#f5f0e8]/15 text-xs font-bold text-[#e2e8f0] cursor-pointer"
                    >
                      تراجع
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmSell}
                      disabled={
                        isProcessingAction ||
                        (confirmSellEntry.eligibility.requiresHighRiskConfirm && !highRiskUnlocked)
                      }
                      className={`px-5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors ${
                        !isProcessingAction &&
                        (!confirmSellEntry.eligibility.requiresHighRiskConfirm || highRiskUnlocked)
                          ? 'bg-[#dc2626] hover:bg-[#ef4444] text-white cursor-pointer'
                          : 'bg-[#2a1f24] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>
                        تأكيد البيع (+{confirmSellEntry.eligibility.sellValue.toLocaleString()} د.س)
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Inventory Shadow List */}
              {sellEntries.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#121629] border border-[#f5f0e8]/10 text-center text-xs text-[#94a3b8]">
                  لا توجد ظلال في مخزونك حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sellEntries.map(({ shadow, eligibility }) => {
                    const isSelected = confirmSellId === shadow.id;
                    return (
                      <div
                        key={shadow.id}
                        className={`p-3.5 rounded-xl border flex flex-col gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-[#261c0f] border-[#facc15]'
                            : eligibility.canSell
                              ? 'bg-[#131729] border-[#d4a359]/35'
                              : 'bg-[#0f1220] border-[#f5f0e8]/10 opacity-80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-extrabold text-[#f5f0e8] truncate">
                              {shadow.nameAr}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[#94a3b8] truncate">
                              {shadow.nameEn}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${
                              RANK_STYLE[shadow.rank]
                            }`}
                          >
                            {shadow.rank}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                          <span className="text-[#cbd5e1]">
                            هجوم {shadow.attackPower} · مستوى {shadow.level}
                          </span>
                          <span className="inline-flex items-center gap-1 font-extrabold text-[#fde68a]">
                            <Coins className="w-3.5 h-3.5 text-[#facc15]" />
                            {eligibility.sellValue.toLocaleString()} د.س
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#f5f0e8]/8">
                          <span
                            className={`text-[10px] font-bold flex items-center gap-1 min-w-0 truncate ${
                              !eligibility.canSell
                                ? 'text-[#94a3b8]'
                                : eligibility.requiresHighRiskConfirm
                                  ? 'text-[#fda4af]'
                                  : 'text-[#86efac]'
                            }`}
                          >
                            {!eligibility.canSell ? (
                              <Lock className="w-3 h-3 shrink-0" />
                            ) : eligibility.requiresHighRiskConfirm ? (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">{eligibility.reasonAr}</span>
                          </span>

                          <button
                            type="button"
                            onClick={() => handleOpenSellConfirm(shadow.id)}
                            disabled={!eligibility.canSell || isProcessingAction}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 transition-colors ${
                              eligibility.canSell && !isProcessingAction
                                ? eligibility.requiresHighRiskConfirm
                                  ? 'bg-[#881337] hover:bg-[#9f1239] text-[#ffe4e6] border border-[#fb7185]/60 cursor-pointer'
                                  : 'bg-[#b45309] hover:bg-[#d97706] text-[#fef3c7] cursor-pointer'
                                : 'bg-[#181b2c] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                            }`}
                          >
                            {eligibility.canSell ? 'بيع الظل' : 'محمي'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
