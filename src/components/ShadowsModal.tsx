import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Ghost,
  Heart,
  Lock,
  Shield,
  ShieldAlert,
  Sparkles,
  Skull,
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
  MUZAN_BOSS_SOURCE_ID,
  MUZAN_SHADOW_BASE_ATTACK,
  MUZAN_SHADOW_ID,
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

const RANK_STYLE: Record<string, string> = {
  'Z+': 'bg-gradient-to-l from-[#7f1d1d] via-[#6d28d9] to-[#d97706] border-[#fef08a] text-white shadow-[0_0_18px_rgba(250,204,21,0.65)]',
  Z: 'bg-gradient-to-l from-[#450a0a] via-[#581c87] to-[#713f12] border-[#fde047] text-[#fef9c3] shadow-[0_0_16px_rgba(253,224,71,0.45)]',
  'T++': 'bg-gradient-to-l from-[#7f1d1d] via-[#b91c1c] to-[#7c2d12] border-[#fca5a5] text-[#fef2f2]',
  'T+': 'bg-gradient-to-l from-[#9a3412] via-[#c2410c] to-[#7f1d1d] border-[#fdba74] text-[#fff7ed]',
  T: 'bg-gradient-to-l from-[#7c2d12] via-[#b45309] to-[#451a03] border-[#fb923c] text-[#ffedd5]',
  'G+': 'bg-gradient-to-l from-[#365314] via-[#15803d] to-[#0f172a] border-[#a3e635] text-[#ecfccb]',
  G: 'bg-gradient-to-l from-[#14532d] via-[#047857] to-[#0f172a] border-[#4ade80] text-[#dcfce7]',
  'N+': 'bg-gradient-to-l from-[#064e3b] via-[#0e7490] to-[#164e63] border-[#34d399] text-[#d1fae5]',
  N: 'bg-gradient-to-l from-[#083344] via-[#0e7490] to-[#1e1b4b] border-[#22d3ee] text-[#cffafe]',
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

  const ownedIds = new Set(shadows.map((s) => s.id));
  const ownedSourceIds = new Set(shadows.map((s) => s.sourceEnemyId));
  const summonedBossSources = new Set<string>();
  const sourceCounts = new Map<string, number>();
  const copyIndexById = new Map<string, number>();

  for (const s of shadows) {
    const count = (sourceCounts.get(s.sourceEnemyId) ?? 0) + 1;
    sourceCounts.set(s.sourceEnemyId, count);
    copyIndexById.set(s.id, count);
    if (s.isBossShadow && summonedShadowIds.includes(s.id)) {
      summonedBossSources.add(s.sourceEnemyId);
    }
  }

  const sortedShadows = [...shadows].sort((a, b) => {
    const aSpecial = a.rank === 'M++' ? 4 : a.rank === 'M+' ? 3 : a.rank === 'K+' ? 2 : a.rank === 'K' ? 1 : 0;
    const bSpecial = b.rank === 'M++' ? 4 : b.rank === 'M+' ? 3 : b.rank === 'K+' ? 2 : b.rank === 'K' ? 1 : 0;
    if (aSpecial !== bSpecial) return bSpecial - aSpecial;
    const aPriority = a.kind === 's-combat' ? 3 : a.isBossShadow ? 2 : a.kind === 'rescue-support' ? 1 : 0;
    const bPriority = b.kind === 's-combat' ? 3 : b.isBossShadow ? 2 : b.kind === 'rescue-support' ? 1 : 0;
    if (aPriority !== bPriority) return bPriority - aPriority;
    const rankDiff = getShadowRankIndex(b.rank) - getShadowRankIndex(a.rank);
    if (rankDiff !== 0) return rankDiff;
    return (
      b.attackPower * (b.powerMultiplier ?? 1) - a.attackPower * (a.powerMultiplier ?? 1)
    );
  });

  const missingTemplates = Object.values(SHADOW_TEMPLATES).filter(
    (tpl) => !ownedIds.has(tpl.id) && !ownedSourceIds.has(tpl.sourceEnemyId),
  );

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070913]/92"
    >
      <div className="w-full max-w-3xl bg-[#0e1222] border border-[#6366f1]/45 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#12162e] border-b border-[#7c3aed]/35 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#18163a] border border-[#8b5cf6]/60 flex items-center justify-center shrink-0">
              <Ghost className="w-6 h-6 text-[#a855f7]" />
            </div>
            <div className="flex flex-col">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#f5f0e8]">
                جيش الظلال · KIRO SHADOWS
              </h2>
              <span className="text-xs text-[#a5b4fc]" data-testid="shadows-cap-summary">
                المستدعون: {summonedShadowIds.length} / {maxActiveForLevel} (المستوى {playerLevel} · الحد العام {MAX_ACTIVE_SHADOWS}) · زر (G) للاستدعاء/الإخفاء
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-2.5 py-1.5 rounded-lg bg-[#191233] border border-[#a855f7]/45 flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#e9d5ff]">
              <Sparkles className="w-3.5 h-3.5 text-[#c084fc]" />
              <span>{shadowShards} شظية</span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#151829] border border-[#d4a359]/35 flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#e8be74]">
              <Coins className="w-3.5 h-3.5" />
              <span>{isOwner || infiniteCoins ? '∞ لا نهائية' : coins}</span>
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

        {/* Tabs */}
        <div className="px-6 pt-3 pb-2.5 bg-[#0c0f1d] border-b border-[#f5f0e8]/10 flex flex-wrap items-center justify-between gap-2">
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
              <span>ظلالي ({shadows.length})</span>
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
                : `المتطلبات: سيف ${sasukeSwordCount}/${SASUKE_SHADOW_SWORD_REQ} · شارينغان ${sharinganEyeCount}/${SASUKE_SHADOW_EYE_REQ}`}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex flex-col gap-5">
          {activeTab === 'owned' && (
            <div className="px-3.5 py-2 rounded-xl bg-[#0b1020] border border-[#6366f1]/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cbd5e1]">
              <span>
                حد الظلال حسب مستواك (<strong className="text-[#7dd3fc]">Lv {playerLevel}</strong>):{' '}
                <strong className="text-[#fde047] font-mono-tabular">{maxActiveForLevel} ظلال</strong>
              </span>
              <span className="text-[#94a3b8] font-mono-tabular">
                Lv 1–9: 4 · Lv 10–14: 5 · Lv 15–19: 6 · Lv 20+: 8
              </span>
            </div>
          )}

          {activeTab === 'owned' && autoAssignFeedback && (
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
          {sortedShadows.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#12172b] border border-[#3b82f6]/30 text-center flex flex-col items-center gap-2">
              <Ghost className="w-10 h-10 text-[#60a5fa]" />
              <h3 className="font-display text-base font-bold text-[#f5f0e8]">
                لا توجد ظلال مستخرجة بعد
              </h3>
              <p className="text-xs text-[#b8c4e0] max-w-md leading-relaxed">
                اهزم مقاتلي المدينة الأعداء أو زعيم الساحة وعمالقة الجدران، ثم
                اقترب من الطاقة الزرقاء والبنفسجية بعد انتهاء السقوط واضغط{' '}
                <strong className="text-[#93c5fd]">F · استخراج الظل</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {sortedShadows.map((shadow) => {
                const isSummoned = summonedShadowIds.includes(shadow.id);
                const isEquipped = equippedShadowId === shadow.id;
                const isSRankCombat = shadow.kind === 's-combat';
                const isRescueSupport = shadow.kind === 'rescue-support';
                const isRankK = shadow.rank === 'K';
                const isRankKPlus = shadow.rank === 'K+';
                const isRankMPlus = shadow.rank === 'M+';
                const isRagnaShadow =
                  shadow.id === RAGNA_SHADOW_ID ||
                  shadow.sourceEnemyId === RAGNA_BOSS_SOURCE_ID;
                const isTojiShadow =
                  shadow.id === TOJI_SHADOW_ID ||
                  shadow.sourceEnemyId === TOJI_BOSS_SOURCE_ID;
                const isMuzanShadow =
                  shadow.id === MUZAN_SHADOW_ID ||
                  shadow.sourceEnemyId === MUZAN_BOSS_SOURCE_ID;
                const effectiveAttackPower = Math.round(
                  shadow.attackPower * Math.max(1, shadow.powerMultiplier ?? 1),
                );
                const isGojoShadow =
                  shadow.id === GOJO_SHADOW_ID ||
                  shadow.sourceEnemyId === GOJO_BOSS_SOURCE_ID;
                const isKPlusShadow =
                  shadow.id === K_PLUS_SHADOW_ID ||
                  shadow.sourceEnemyId === K_PLUS_BOSS_SOURCE_ID;
                const isElementalShadow =
                  shadow.id === ELEMENTAL_SHADOW_ID ||
                  shadow.sourceEnemyId === ELEMENTAL_BOSS_SOURCE_ID;
                const isSasukeShadow =
                  shadow.id === SASUKE_SHADOW_ID ||
                  shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID;
                const isCitadelSasukeShadow = shadow.sourceEnemyId === 'citadel-boss-30';
                const isCitadelFounding40Shadow = shadow.sourceEnemyId === 'citadel-boss-40';
                const isCitadelMobShadow =
                  shadow.sourceEnemyId.startsWith('citadel-') &&
                  !isCitadelSasukeShadow &&
                  !isCitadelFounding40Shadow;
                const isAstralTitanShadow =
                  shadow.id === ASTRAL_TITAN_SHADOW_ID ||
                  shadow.sourceEnemyId === ASTRAL_TITAN_SOURCE_ID;
                const isDarknessKingShadow = shadow.sourceEnemyId === DARKNESS_KING_SOURCE_ID;
                const isWarBossShadow = shadow.sourceEnemyId.startsWith('war-boss-');
                const isFoundingShadow =
                  !isRagnaShadow &&
                  !isTojiShadow &&
                  !isMuzanShadow &&
                  !isGojoShadow &&
                  !isKPlusShadow &&
                  !isElementalShadow &&
                  !isAstralTitanShadow &&
                  !isSasukeShadow &&
                  !isCitadelSasukeShadow &&
                  !isCitadelMobShadow &&
                  !isDarknessKingShadow &&
                  !isWarBossShadow &&
                  (isCitadelFounding40Shadow ||
                    shadow.isBossShadow ||
                    shadow.id === VARKON_SHADOW_ID ||
                    shadow.id.startsWith(`${VARKON_SHADOW_ID}-`));
                const isAnyBossShadow =
                  isRagnaShadow ||
                  isTojiShadow ||
                  isMuzanShadow ||
                  isGojoShadow ||
                  isKPlusShadow ||
                  isElementalShadow ||
                  isAstralTitanShadow ||
                  isSasukeShadow ||
                  isFoundingShadow ||
                  isDarknessKingShadow ||
                  isWarBossShadow;
                const blockedByActiveBossCopy =
                  Boolean(shadow.isBossShadow) &&
                  !isSummoned &&
                  summonedBossSources.has(shadow.sourceEnemyId);
                const totalSameCopies = sourceCounts.get(shadow.sourceEnemyId) ?? 1;
                const copyIndex = copyIndexById.get(shadow.id) ?? 1;
                const isGiantShadow =
                  shadow.id === 'shadow-giant-main' || shadow.id === 'shadow-giant-small';
                const rankBadge = RANK_STYLE[shadow.rank] ?? RANK_STYLE.E;
                const upgradeCost = getShadowUpgradeCoinCost(shadow);
                const isMaxLevel = shadow.level >= 10;
                const canAffordUpgrade =
                  isOwner || infiniteCoins || IS_DEVELOPER_TEST_MODE || coins >= upgradeCost;
                const nebulaHeal = isRescueSupport
                  ? getNebulaWingHealStats(shadow.rank, shadow.level, 100)
                  : null;
                const nebulaPlan = isRescueSupport ? getNebulaWingNextRankUpgrade(shadow) : null;

                return (
                  <div
                    key={shadow.id}
                    className={`p-4 rounded-xl border flex flex-col gap-3 transition-colors ${
                      isGojoShadow
                        ? 'bg-gradient-to-bl from-[#082f49] via-[#13193b] to-[#0a0f1e] border-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                        : isCitadelSasukeShadow
                          ? 'bg-gradient-to-bl from-[#3f0717] via-[#1e0a2e] to-[#261408] border-[#facc15] shadow-[0_0_20px_rgba(250,204,21,0.35)]'
                          : isRagnaShadow || isMuzanShadow || isKPlusShadow
                            ? 'bg-gradient-to-bl from-[#380714] via-[#1c0811] to-[#11131a] border-[#f43f5e] shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                            : isAstralTitanShadow
                              ? 'bg-gradient-to-bl from-[#320726] via-[#1c0733] to-[#0f061c] border-[#f43f5e]/85 shadow-[0_0_18px_rgba(168,85,247,0.3)]'
                            : isRankK
                              ? 'bg-gradient-to-bl from-[#2c071b] via-[#1c0f36] to-[#241808] border-[#facc15]/85'
                              : isDarknessKingShadow
                                ? 'bg-[#210d2e] border-[#f43f5e]/75'
                                : isSRankCombat
                                  ? 'bg-[#1a1026] border-[#f43f5e]/75'
                                  : isFoundingShadow || isWarBossShadow || isElementalShadow
                                    ? 'bg-[#171232] border-[#a855f7]/75'
                                    : isRescueSupport
                                      ? 'bg-[#0e1b2e] border-[#38bdf8]/65'
                                      : isEquipped
                                        ? 'bg-[#121c38] border-[#38bdf8]/65'
                                        : isSummoned
                                          ? 'bg-[#121a36] border-[#60a5fa]/55'
                                          : 'bg-[#111526] border-[#f5f0e8]/12'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden ${
                            isGojoShadow
                              ? 'bg-[#082f49] border-[#38bdf8] text-[#7dd3fc]'
                              : isRagnaShadow || isMuzanShadow || isKPlusShadow
                                ? 'bg-[#2c0713] border-[#f43f5e] text-[#ffe4e6]'
                                : isAstralTitanShadow
                                  ? 'bg-[#1d052b] border-[#f43f5e] text-[#f5d0fe]'
                                  : isRankK
                                    ? 'bg-[#4c0519] border-[#facc15] text-[#fef08a]'
                                    : isDarknessKingShadow
                                      ? 'bg-[#3b0d2c] border-[#f43f5e]/85 text-[#fecdd3]'
                                      : isSRankCombat
                                        ? 'bg-[#361124] border-[#f43f5e]/80 text-[#fecdd3]'
                                        : isFoundingShadow || isWarBossShadow || isElementalShadow
                                          ? 'bg-[#281347] border-[#a855f7]/80 text-[#e9d5ff]'
                                          : isRescueSupport
                                            ? 'bg-[#0f2942] border-[#38bdf8]/75 text-[#7dd3fc]'
                                            : isGiantShadow
                                              ? 'bg-[#1f1645] border-[#8b5cf6]/70 text-[#ddd6fe]'
                                              : 'bg-[#141f3f] border-[#3b82f6]/55 text-[#93c5fd]'
                          }`}
                        >
                          {isGojoShadow ? (
                            <Crown className="w-5 h-5 text-[#38bdf8]" />
                          ) : isRagnaShadow || isMuzanShadow || isKPlusShadow ? (
                            <Skull className="w-5 h-5 text-[#fb7185]" />
                          ) : isAstralTitanShadow ? (
                            <img
                              src={ASTRAL_TITAN_REF_IMAGE}
                              alt="ASTRAL TITAN"
                              className="w-full h-full object-cover object-left-top"
                            />
                          ) : isRankK ? (
                            <Crown className="w-5 h-5 text-[#facc15]" />
                          ) : isAnyBossShadow || isGiantShadow ? (
                            <Skull className="w-5 h-5 text-[#d8b4fe]" />
                          ) : (
                            <Ghost className="w-5 h-5" />
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            {(isAnyBossShadow || isSRankCombat || isRankK || isRankKPlus || isRankMPlus) && (
                              <Crown
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isGojoShadow
                                    ? 'text-[#38bdf8]'
                                    : isRagnaShadow || isMuzanShadow || isKPlusShadow || isRankMPlus || isRankKPlus
                                      ? 'text-[#fb7185]'
                                      : isRankK
                                        ? 'text-[#facc15]'
                                        : isDarknessKingShadow || isSRankCombat
                                          ? 'text-[#fb7185]'
                                          : 'text-[#c084fc]'
                                }`}
                              />
                            )}
                            <span className="text-sm font-extrabold text-[#f5f0e8] truncate">
                              {shadow.nameAr}
                              {totalSameCopies > 1 ? ` · نسخة #${copyIndex}` : ''}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono-tabular text-[#a5b4fc] truncate">
                            {shadow.nameEn}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-extrabold shrink-0 ${rankBadge}`}
                      >
                        {shadow.rankAr}
                      </span>
                    </div>

                    {isSRankCombat && (
                      <div className="px-2.5 py-1 rounded bg-[#2d1020] border border-[#f43f5e]/45 text-[11px] text-[#fecdd3]">
                        ظل قتالي دائم · يواجه العملاق المؤسس مباشرة
                      </div>
                    )}

                    {isRescueSupport && nebulaHeal && (
                      <div className="px-2.5 py-1.5 rounded bg-[#0c233a] border border-[#38bdf8]/45 text-[11px] text-[#bae6fd] flex flex-col gap-0.5">
                        <span className="text-[#6ee7b7] font-bold">
                          شفاء مباشر أثناء القتال: {nebulaHeal.pctLabel} كل {nebulaHeal.cooldownSec}ث (حد أدنى +{nebulaHeal.flatMinHeal})
                        </span>
                        <span className="text-[10px] text-[#bae6fd]/90">
                          أقوى تطويرة (SSS): 25% شفاء مباشر · إنقاذ تحت 28% صحة
                        </span>
                      </div>
                    )}

                    {isRagnaShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#2d0a16] border border-[#f43f5e]/60 text-[11px] text-[#ffe4e6] font-bold">
                        RAGNA SHADOW M+ · مجاني من الزعيم السري · ضرر أساسي {RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US')} (+{RAGNA_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')}/مستوى)
                      </div>
                    )}

                    {isTojiShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#2b0814] border border-[#f43f5e]/65 text-[11px] text-[#ffe4e6] font-bold">
                        TOJI SHADOW · ظل حدث TOJI INVASION · ضرر أساسي {TOJI_SHADOW_BASE_ATTACK.toLocaleString('en-US')} (+{TOJI_SHADOW_LEVEL_ATTACK_BONUS.toLocaleString('en-US')} كل مستوى) وقابل للتطوير
                      </div>
                    )}

                    {isGojoShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#082f49] border border-[#38bdf8]/65 text-[11px] text-[#e0f2fe] font-bold">
                        GOJO SHADOW M+ · مضمون 100% · ضرر أساسي {GOJO_SHADOW_BASE_ATTACK.toLocaleString('en-US')} · تقنيات BLUE / RED / HOLLOW PURPLE
                      </div>
                    )}

                    {isMuzanShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#2d0715] border border-[#fb7185]/65 text-[11px] text-[#ffe4e6] font-bold">
                        MUZAN SHADOW K+ · مضمون 100% · ضرر أساسي {MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US')} · قدرة DEMONIC EXPANSION
                      </div>
                    )}

                    {isKPlusShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#2d0715] border border-[#f43f5e]/60 text-[11px] text-[#ffe4e6] font-bold">
                        ظل سيد بوابة K+ · الإمبراطور القرمزي · نصل الصدع السيادي
                      </div>
                    )}

                    {isElementalShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#0c233a] border border-[#38bdf8]/55 text-[11px] text-[#bae6fd] font-bold">
                        ظل وحش العناصر الأربعة · {shadow.roleAr}
                      </div>
                    )}

                    {isSasukeShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#141735] border border-[#38bdf8]/55 text-[11px] text-[#bae6fd] font-bold">
                        Sasuke Shadow K+ · ضربة كوساناغي المدمجة الأساسية {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')} + تشيدوري البرقي
                      </div>
                    )}

                    {isDarknessKingShadow && (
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
                    )}

                    {isWarBossShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#26142e] border border-[#c084fc]/40 text-[11px] text-[#e9d5ff]">
                        ظل زعيم حرب أسطوري · {shadow.roleAr}
                      </div>
                    )}

                    {isCitadelSasukeShadow && (
                      <div className="px-2.5 py-1 rounded bg-gradient-to-l from-[#3f0717] to-[#281238] border border-[#facc15]/70 text-[11px] text-[#fef08a] font-bold">
                        ساسكي أوتشيها (SSS+) · زعيم الطابق 30 · ضرر أساسي {SASUKE_SHADOW_BASE_ATTACK.toLocaleString('en-US')}
                      </div>
                    )}

                    {isCitadelMobShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#1b1033] border border-[#a855f7]/45 text-[11px] text-[#e9d5ff]">
                        ظل قلعة KIRO · {shadow.roleAr}
                      </div>
                    )}

                    {isFoundingShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#211542] border border-[#a855f7]/35 text-[11px] text-[#d8b4fe]">
                        ظل العملاق المؤسس الأسطوري · {shadow.roleAr}
                      </div>
                    )}

                    {isGiantShadow && (
                      <div className="px-2.5 py-1 rounded bg-[#191538] border border-[#6366f1]/40 text-[11px] text-[#c7d2fe]">
                        ظل عملاق الحجر المدرع · {shadow.roleAr}
                      </div>
                    )}

                    {!isAnyBossShadow &&
                      !isCitadelSasukeShadow &&
                      !isCitadelMobShadow &&
                      !isGiantShadow &&
                      !isSRankCombat &&
                      !isRescueSupport && (
                        <span className="text-[11px] text-[#94a3b8]">{shadow.roleAr}</span>
                      )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#cbd5e1] font-mono-tabular">
                      <span className="inline-flex items-center gap-1">
                        <Sword className="w-3.5 h-3.5 text-[#a855f7]" />
                        هجوم {effectiveAttackPower.toLocaleString('en-US')}
                        {(shadow.powerMultiplier ?? 1) > 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#4c0519] border border-[#f43f5e]/70 text-[10px] font-extrabold text-[#fda4af]">
                            ×{shadow.powerMultiplier} راغنا
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-[#60a5fa]" />
                        صحة {(shadow.hp ?? shadow.maxHp).toLocaleString('en-US')}/{shadow.maxHp.toLocaleString('en-US')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#c4b5fd]">
                        <Sparkles className="w-3.5 h-3.5" />
                        مستوى {shadow.level}/10
                      </span>
                      {(shadow.citadelEnhanceCount ?? 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#2b1047] border border-[#c084fc]/60 text-[10px] font-bold text-[#f3e8ff]">
                          صقل القلعة +{shadow.citadelEnhanceCount}/10
                        </span>
                      )}
                    </div>

                    {shadow.abilities && shadow.abilities.length > 0 && (
                      <div className="flex flex-col gap-1 px-2.5 py-2 rounded-lg bg-[#0b1020] border border-[#f5f0e8]/8 text-[10px] text-[#cbd5e1]">
                        {shadow.abilities.map((ab) => (
                          <div key={ab} className="flex items-center gap-1.5">
                            <span className="text-[#38bdf8]">•</span>
                            <span>{ab}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Equip, Upgrade & Summon Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f5f0e8]/10">
                      <button
                        type="button"
                        onClick={() => onEquipShadow(shadow.id)}
                        disabled={isEquipped}
                        className={`flex-1 min-w-[105px] px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                          isEquipped
                            ? 'bg-[#0f293d] border border-[#38bdf8]/65 text-[#7dd3fc] cursor-default'
                            : 'bg-[#19213c] hover:bg-[#232e54] border border-[#64748b]/40 text-[#e2e8f0] cursor-pointer'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEquipped ? 'مجهّز للاستدعاء' : 'تجهيز للاستدعاء'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpgradeShadow(shadow.id)}
                        disabled={isMaxLevel || !canAffordUpgrade}
                        title={
                          isMaxLevel
                            ? 'وصل الحد الأقصى'
                            : `ترقية القوة والطاقة مقابل ${upgradeCost} د.س`
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 font-mono-tabular transition-colors ${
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
                        onClick={() => onToggleSummon(shadow.id)}
                        disabled={blockedByActiveBossCopy}
                        title={
                          blockedByActiveBossCopy
                            ? 'توجد نسخة أخرى من نفس الزعيم مستدعاة حالياً'
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                          isSummoned
                            ? 'bg-[#2d1a4d] hover:bg-[#3a2263] border border-[#a855f7]/60 text-[#e9d5ff] cursor-pointer'
                            : blockedByActiveBossCopy
                              ? 'bg-[#1a1629] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                              : 'bg-[#2563eb] hover:bg-[#3b82f6] text-white cursor-pointer'
                        }`}
                      >
                        {isSummoned
                          ? 'إرجاع'
                          : blockedByActiveBossCopy
                            ? 'نشط بنسخة أخرى'
                            : 'استدعاء'}
                      </button>

                      {isRescueSupport && nebulaPlan?.canUpgrade && nebulaPlan.nextRank && onUpgradeNebulaWing && (
                        <button
                          type="button"
                          onClick={() => onUpgradeNebulaWing(shadow.id)}
                          disabled={!IS_DEVELOPER_TEST_MODE && shadowShards < nebulaPlan.shardCost}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 font-mono-tabular transition-colors ${
                            IS_DEVELOPER_TEST_MODE || shadowShards >= nebulaPlan.shardCost
                              ? 'bg-gradient-to-l from-[#0284c7] to-[#10b981] hover:brightness-110 text-white cursor-pointer'
                              : 'bg-[#161822] border border-[#f5f0e8]/10 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>
                            تطوير الرتبة ← {nebulaPlan.nextRank} ({nebulaPlan.nextPctLabel} ·{' '}
                            {nebulaPlan.shardCost} شظايا)
                          </span>
                        </button>
                      )}

                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {missingTemplates.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#94a3b8]">
                <Shield className="w-3.5 h-3.5 text-[#6366f1]" />
                <span>أهداف الظلال المتاحة في العالم ({missingTemplates.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {missingTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="px-3 py-2.5 rounded-lg bg-[#0b0e1a] border border-[#f5f0e8]/8 flex items-center justify-between gap-2 text-xs"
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
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
