import React from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  Crown,
  Ghost,
  Lock,
  ShieldCheck,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import {
  PlayerRankConditionProgress,
  PlayerRankHudSnapshot,
} from '../types/game';
import {
  getNextTransitionForRank,
  PLAYER_RANK_ORDER,
  PLAYER_RANK_STYLES,
} from '../world/playerRank';

interface PlayerRankModalProps {
  playerRank: PlayerRankHudSnapshot;
  onClose: () => void;
}

const CONDITION_ICON: Record<PlayerRankConditionProgress['key'], React.ReactNode> = {
  shadows: <Ghost className="w-4 h-4 text-[#c084fc] shrink-0" />,
  swordPower: <Sword className="w-4 h-4 text-[#fbbf24] shrink-0" />,
  playerPower: <Zap className="w-4 h-4 text-[#38bdf8] shrink-0" />,
  achievements: <Award className="w-4 h-4 text-[#34d399] shrink-0" />,
};

export const PlayerRankModal: React.FC<PlayerRankModalProps> = ({
  playerRank,
  onClose,
}) => {
  const currentStyle = PLAYER_RANK_STYLES[playerRank.currentRank];
  const nextStyle = playerRank.nextRank
    ? PLAYER_RANK_STYLES[playerRank.nextRank]
    : null;

  return (
    <div
      dir="rtl"
      data-testid="player-rank-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#050309]/85 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-[#0a0614] border border-[#a855f7]/45 rounded-2xl shadow-[0_24px_70px_rgba(5,3,9,0.92)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-l from-[#1c0f33] via-[#120922] to-[#0a0614] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center font-mono-tabular font-black text-base shrink-0 ${currentStyle.badgeClass} ${currentStyle.glowClass}`}
            >
              {playerRank.currentRank}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-black text-[#f4f1fb] truncate">
                  نظام رتب اللاعب
                </h2>
                <span className="text-[11px] font-mono-tabular font-bold px-2 py-0.5 rounded bg-white/10 text-[#d8b4fe] shrink-0">
                  {playerRank.currentRankIndex + 1} / {playerRank.totalRanks}
                </span>
              </div>
              <p className="text-xs text-[#c4b5fd] truncate">
                {playerRank.currentTitleAr}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-player-rank-modal"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#e9d5ff] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5">
          {/* Current Rank & Permanence Guarantee */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#120b22]/90 border border-[#a855f7]/35 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#c084fc]">
                    رتبتك الحالية الدائمة
                  </span>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      data-testid="player-rank-current-badge"
                      className={`px-3 py-1 rounded-lg border-2 font-mono-tabular font-black text-lg ${currentStyle.badgeClass} ${currentStyle.glowClass}`}
                    >
                      {playerRank.currentRank}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-[#f4f1fb]">
                      {playerRank.currentTitleAr}
                    </span>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="text-[10px] text-[#9b8eb8]">الترقيات المحققة</div>
                  <div className="text-lg font-mono-tabular font-black text-[#fde68a]">
                    {playerRank.rankUpCount}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0b1f1a]/80 border border-[#34d399]/35 flex items-start gap-2 text-xs text-[#a7f3d0]">
                <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  الرتب المكتسبة دائمة بالكامل؛ بيع أو دمج الظلال القديمة لا يخفض رتبتك أبداً، ولا يلزم الاحتفاظ بها بعد إتمام الترقية.
                </p>
              </div>
            </div>

            {/* Live Player Stats Snapshot */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#110b20] border border-white/10 flex flex-col justify-between">
                <span className="text-[11px] text-[#b7aad6] flex items-center gap-1.5">
                  <Sword className="w-3.5 h-3.5 text-[#fbbf24]" />
                  <span>قوة السيوف</span>
                </span>
                <div className="mt-1">
                  <div className="text-base sm:text-lg font-mono-tabular font-black text-[#fde68a]">
                    {playerRank.bestSwordPower.toLocaleString('en-US')}
                  </div>
                  <div className="text-[10px] text-[#9b8eb8] truncate">
                    {playerRank.bestSwordNameAr ?? 'لا يوجد سيف بعد'}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#110b20] border border-white/10 flex flex-col justify-between">
                <span className="text-[11px] text-[#b7aad6] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>قوة اللاعب</span>
                </span>
                <div className="mt-1">
                  <div className="text-base sm:text-lg font-mono-tabular font-black text-[#bae6fd]">
                    {playerRank.playerPower.toLocaleString('en-US')}
                  </div>
                  <div className="text-[10px] text-[#9b8eb8]">
                    المستوى · الصحة · الدفاع
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#110b20] border border-white/10 flex flex-col justify-between">
                <span className="text-[11px] text-[#b7aad6] flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#34d399]" />
                  <span>الإنجازات</span>
                </span>
                <div className="mt-1">
                  <div className="text-base sm:text-lg font-mono-tabular font-black text-[#a7f3d0]">
                    {playerRank.unlockedAchievementsCount.toLocaleString('en-US')}
                  </div>
                  <div className="text-[10px] text-[#9b8eb8]">
                    إنجازاً مفتوحاً
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#110b20] border border-white/10 flex flex-col justify-between">
                <span className="text-[11px] text-[#b7aad6] flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-[#e879f9]" />
                  <span>الترقية القادمة</span>
                </span>
                <div className="mt-1">
                  <div className="text-base sm:text-lg font-mono-tabular font-black text-[#f0abfc]">
                    {playerRank.nextRank ?? 'Z+'}
                  </div>
                  <div className="text-[10px] text-[#9b8eb8]">
                    {playerRank.isMaxRank
                      ? 'أعلى رتبة مطلقة'
                      : `جاهزية ${playerRank.readyProgressPct}%`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Next Rank Conditions */}
          {playerRank.isMaxRank ? (
            <div className="p-5 rounded-xl bg-gradient-to-l from-[#3b0764]/65 via-[#451a03]/45 to-[#120b22] border border-[#fde047]/65 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#fde047]/15 border border-[#fde047]/60 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-[#fde047]" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-base font-black text-[#fef08a]">
                  وصلت إلى القمة الأبدية المطلقة · رتبة Z+
                </h3>
                <p className="text-xs text-[#fde68a]/90 leading-relaxed">
                  أكملت جميع الرتب بنجاح في KIRO CITY من رتبة E حتى Z+ وستظل هذه الرتبة محفوظة بشكل دائم في حسابك.
                </p>
              </div>
            </div>
          ) : (
            playerRank.nextRank &&
            nextStyle && (
              <div className="p-4 sm:p-5 rounded-xl bg-[#120b22] border border-[#a855f7]/35 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Sparkles className="w-4 h-4 text-[#e879f9] shrink-0" />
                    <h3 className="text-sm sm:text-base font-extrabold text-[#f4f1fb]">
                      شروط الترقية التلقائية إلى:
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded border font-mono-tabular text-xs font-black ${currentStyle.badgeClass}`}
                      >
                        {playerRank.currentRank}
                      </span>
                      <ChevronLeft className="w-4 h-4 text-[#c084fc]" />
                      <span
                        data-testid="player-rank-next-badge"
                        className={`px-2.5 py-0.5 rounded border font-mono-tabular text-xs font-black ${nextStyle.badgeClass} ${nextStyle.glowClass}`}
                      >
                        {playerRank.nextRank}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono-tabular font-bold text-[#e9d5ff]">
                    التقدم الإجمالي {playerRank.readyProgressPct}%
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {playerRank.nextConditions.map((cond) => {
                    const pct =
                      cond.required <= 0
                        ? 100
                        : Math.max(
                            0,
                            Math.min(100, Math.round((cond.current / cond.required) * 100)),
                          );
                    return (
                      <div
                        key={cond.key}
                        data-testid={`rank-cond-${cond.key}`}
                        className={`p-3.5 rounded-xl border transition-colors flex flex-col gap-2 ${
                          cond.met
                            ? 'bg-[#091f1a]/80 border-[#34d399]/45'
                            : 'bg-[#0d0818] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {CONDITION_ICON[cond.key]}
                            <span className="text-xs sm:text-sm font-bold text-[#f4f1fb] truncate">
                              {cond.labelAr}
                            </span>
                          </div>
                          {cond.met ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#34d399] shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>مكتمل</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-mono-tabular font-bold text-[#d8b4fe] shrink-0">
                              {pct}%
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                          <span className={cond.met ? 'text-[#a7f3d0] font-bold' : 'text-[#f4f1fb] font-bold'}>
                            {cond.current.toLocaleString('en-US')}
                          </span>
                          <span className="text-[#9b8eb8]">
                            المطلوب: {cond.required.toLocaleString('en-US')}
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              cond.met
                                ? 'bg-gradient-to-l from-[#34d399] to-[#10b981]'
                                : 'bg-gradient-to-l from-[#e879f9] via-[#a855f7] to-[#6366f1]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <p className="text-[11px] text-[#b7aad6] leading-snug">
                          {cond.detailAr}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-[#c4b5fd]/90 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
                  <span>
                    تتم الترقية تلقائياً فور اكتمال الشروط الأربعة، ثم يبدأ فحص شروط الرتبة التي تليها فقط.
                  </span>
                </div>
              </div>
            )
          )}

          {/* Complete 22-Rank Ladder */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#f4f1fb]">
                سلسلة الرتب الكاملة (E → Z+)
              </h3>
              <span className="text-[11px] text-[#9b8eb8]">
                22 رتبة دائمة
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {PLAYER_RANK_ORDER.map((rank, idx) => {
                const style = PLAYER_RANK_STYLES[rank];
                const isUnlocked = idx <= playerRank.currentRankIndex;
                const isCurrent = idx === playerRank.currentRankIndex;
                const isNext = rank === playerRank.nextRank;
                const prevRank = idx > 0 ? PLAYER_RANK_ORDER[idx - 1] : null;
                const incomingReq = prevRank
                  ? getNextTransitionForRank(prevRank)
                  : null;

                return (
                  <div
                    key={rank}
                    className={`p-2.5 rounded-xl border flex flex-col gap-1.5 transition-all ${
                      isCurrent
                        ? 'bg-[#21113b] border-[#e879f9] shadow-[0_0_18px_rgba(192,132,252,0.3)]'
                        : isNext
                          ? 'bg-[#170e29] border-[#a855f7]/65'
                          : isUnlocked
                            ? 'bg-[#0b1c17]/75 border-[#34d399]/35'
                            : 'bg-[#0d0917]/80 border-white/10 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`px-2 py-0.5 rounded border font-mono-tabular text-xs font-black ${style.badgeClass}`}
                      >
                        {rank}
                      </span>
                      {isCurrent ? (
                        <span className="text-[10px] font-extrabold text-[#f0abfc]">
                          الحالية
                        </span>
                      ) : isNext ? (
                        <span className="text-[10px] font-extrabold text-[#fde68a]">
                          التالية
                        </span>
                      ) : isUnlocked ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399]" />
                      ) : (
                        <Lock className="w-3 h-3 text-[#7c6f99]" />
                      )}
                    </div>

                    <div className="text-[10.5px] font-semibold text-[#e9d5ff] truncate">
                      {incomingReq
                        ? `${incomingReq.shadowCount}× ظل ${incomingReq.shadowRank}`
                        : 'رتبة البداية'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#090512] border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#b7aad6]">
            يتم حفظ رتبتك تلقائياً محلياً وسحابياً مع كل تقدم.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            متابعة اللعب
          </button>
        </div>
      </div>
    </div>
  );
};
