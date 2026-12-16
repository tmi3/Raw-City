import React from 'react';
import {
  ArrowUpDown,
  Award,
  CheckCircle2,
  Compass,
  Crown,
  DoorOpen,
  Flame,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { CitadelFloorConfig, CitadelHudSnapshot } from '../types/game';
import {
  CITADEL_100_FLOOR_BRACKETS,
  CITADEL_FLOORS,
  CITADEL_IMPLEMENTED_FLOORS,
  CITADEL_MIN_PLAYER_RANK,
  CITADEL_TOTAL_FLOORS,
} from '../world/citadelData';

interface CitadelElevatorModalProps {
  citadel: CitadelHudSnapshot;
  playerRankId: string;
  onSelectFloor: (floor: number) => void;
  onClose: () => void;
}

const RANK_BADGE_COLORS: Record<string, string> = {
  E: 'bg-slate-800/90 text-slate-200 border-slate-500/60',
  D: 'bg-sky-950/90 text-sky-200 border-sky-500/60',
  C: 'bg-emerald-950/90 text-emerald-200 border-emerald-500/60',
  B: 'bg-purple-950/90 text-purple-200 border-purple-500/60',
  A: 'bg-amber-950/90 text-amber-200 border-amber-500/65',
  S: 'bg-rose-950/90 text-rose-200 border-rose-500/75',
  SS: 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-500/75',
  SSS: 'bg-gradient-to-l from-[#78350f] to-[#581c87] text-[#fde68a] border-[#facc15]/80',
  'SSS+':
    'bg-gradient-to-l from-[#991b1b] via-[#581c87] to-[#b45309] text-[#fef08a] border-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.45)]',
  K: 'bg-gradient-to-l from-[#7f1d1d] to-[#3b0764] text-[#fda4af] border-[#f43f5e]/85',
  'K+': 'bg-gradient-to-l from-[#881337] via-[#4c1d95] to-[#b45309] text-[#fef08a] border-[#fbbf24]/85',
  M: 'bg-gradient-to-l from-[#450a0a] via-[#7f1d1d] to-[#701a75] text-[#fef08a] border-[#facc15] shadow-[0_0_14px_rgba(244,63,94,0.5)]',
  'M+': 'bg-gradient-to-l from-[#450a0a] via-[#991b1b] to-[#581c87] text-[#fef08a] border-[#facc15] shadow-[0_0_16px_rgba(250,204,21,0.55)]',
  'M++': 'bg-gradient-to-l from-[#7f1d1d] via-[#b45309] to-[#4c1d95] text-[#fef3c7] border-[#fbbf24] shadow-[0_0_16px_rgba(251,191,36,0.55)]',
  N: 'bg-gradient-to-l from-[#083344] via-[#0e7490] to-[#3b0764] text-[#cffafe] border-[#22d3ee] shadow-[0_0_18px_rgba(34,211,238,0.58)]',
};

export const CitadelElevatorModal: React.FC<CitadelElevatorModalProps> = ({
  citadel,
  playerRankId,
  onSelectFloor,
  onClose,
}) => {
  const boss10Defeated = citadel.defeatedBossFloors.includes(10);
  const boss20Defeated = citadel.defeatedBossFloors.includes(20);
  const boss30Defeated = citadel.defeatedBossFloors.includes(30);
  const boss40Defeated = citadel.defeatedBossFloors.includes(40);
  const implementedBrackets = CITADEL_100_FLOOR_BRACKETS.filter((b) => b.implemented);
  const plannedBrackets = CITADEL_100_FLOOR_BRACKETS.filter((b) => !b.implemented);

  const renderFloorCard = (cfg: CitadelFloorConfig) => {
    const isCleared = citadel.clearedFloors.includes(cfg.floor);
    const isCurrent = citadel.insideCitadel && citadel.currentFloor === cfg.floor;
    const isCheckpoint = citadel.checkpointFloor === cfg.floor;
    const secretClaimed = citadel.claimedSecretFloors.includes(cfg.floor);
    const unlocked = citadel.entryUnlocked && cfg.floor <= citadel.highestUnlockedFloor;
    const rankClass = RANK_BADGE_COLORS[cfg.monsterRank] ?? RANK_BADGE_COLORS.E;

    const lockReason = !citadel.entryUnlocked
      ? `يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK}`
      : cfg.floor >= 41 && !boss40Defeated
        ? 'اهزم زعيم الطابق 40 (العملاق المؤسس)'
        : cfg.floor >= 31 && !boss30Defeated
          ? 'اهزم زعيم الطابق 30 (ساسكي)'
          : cfg.floor >= 21 && !boss20Defeated
            ? 'اهزم زعيم الطابق 20 (أزرائيل)'
            : cfg.floor >= 11 && !boss10Defeated
              ? 'اهزم زعيم الطابق 10'
              : `أكمل الطابق ${cfg.floor - 1}`;

    return (
      <button
        key={cfg.floor}
        type="button"
        data-testid={`citadel-floor-btn-${cfg.floor}`}
        disabled={!unlocked}
        onClick={() => unlocked && onSelectFloor(cfg.floor)}
        className={`text-right p-3 rounded-xl border transition-all flex flex-col gap-1.5 ${
          isCurrent
            ? 'bg-[#2a1447] border-[#e879f9] shadow-[0_0_20px_rgba(217,70,239,0.28)] cursor-pointer'
            : unlocked
              ? cfg.isBossFloor
                ? 'bg-gradient-to-l from-[#2b0914] to-[#17091f] hover:from-[#3d0c1c] hover:to-[#220d2e] border-[#f43f5e]/60 cursor-pointer'
                : 'bg-[#120b22]/90 hover:bg-[#1b1133] border-[#a855f7]/35 hover:border-[#c084fc]/70 cursor-pointer'
              : 'bg-[#0b0714]/70 border-white/10 opacity-60 cursor-not-allowed'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`px-1.5 py-0.5 rounded border font-mono-tabular text-[10px] font-black leading-none shrink-0 ${rankClass}`}
            >
              {cfg.monsterRank}
            </span>
            <span className="font-mono-tabular text-xs font-extrabold text-[#f4f1fb] truncate">
              الطابق {cfg.floor}
            </span>
            {cfg.isBossFloor && <Crown className="w-3.5 h-3.5 text-[#facc15] shrink-0" />}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isCheckpoint && (
              <span className="px-1.5 py-0.5 rounded bg-[#0c2e26] border border-[#34d399]/50 text-[9px] font-bold text-[#6ee7b7]">
                نقطة عودة
              </span>
            )}
            {isCurrent ? (
              <span className="px-1.5 py-0.5 rounded bg-[#a855f7]/30 border border-[#e879f9]/60 text-[9px] font-bold text-[#f5d0fe]">
                موقعك
              </span>
            ) : isCleared ? (
              <CheckCircle2 className="w-4 h-4 text-[#34d399]" />
            ) : !unlocked ? (
              <Lock className="w-3.5 h-3.5 text-[#94a3b8]" />
            ) : null}
          </div>
        </div>

        <div className="text-[11px] font-bold text-[#e9d5ff] truncate">
          {cfg.monsterNameAr}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
          <span className="text-[#fda4af]">
            {cfg.monsterHp.toLocaleString('en-US')} HP
          </span>
          <span className="text-[#fca5a5]">
            ضرر {cfg.monsterRawDamage.toLocaleString('en-US')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10 text-[9.5px]">
          <span className={secretClaimed ? 'text-[#6ee7b7] font-bold' : 'text-[#fde68a]'}>
            {secretClaimed ? '✓ سر الغرفة مفتوح' : '★ سر مخفي بالغرفة'}
          </span>
          {!unlocked ? (
            <span className="text-[#94a3b8] truncate">{lockReason}</span>
          ) : cfg.floor === 50 ? (
            <span className="text-[#67e8f9] font-bold flex items-center gap-0.5 truncate">
              <Crown className="w-3 h-3 text-[#facc15] shrink-0" />
              250M HP · ظل 10M
            </span>
          ) : cfg.floor === 40 ? (
            <span className="text-[#fda4af] font-bold flex items-center gap-0.5 truncate">
              <Crown className="w-3 h-3 text-[#facc15] shrink-0" />
              100M HP · ظل العملاق
            </span>
          ) : cfg.floor === 30 ? (
            <span className="text-[#fde047] font-bold flex items-center gap-0.5 truncate">
              <Crown className="w-3 h-3 text-[#facc15] shrink-0" />
              1M + صندوق ساسكي
            </span>
          ) : cfg.floor === 20 ? (
            <span className="text-[#facc15] font-bold flex items-center gap-0.5">
              <Sword className="w-3 h-3" />
              سيف SSS
            </span>
          ) : cfg.challenges && cfg.challenges.length > 0 ? (
            <span className="text-[#e879f9] font-bold">
              {cfg.challenges.length} تحديات ←
            </span>
          ) : (
            <span className="text-[#c084fc] font-bold">دخول ←</span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      dir="rtl"
      data-testid="citadel-elevator-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#050309]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#0a0614] border border-[#a855f7]/45 rounded-2xl shadow-[0_24px_75px_rgba(5,3,9,0.95)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-l from-[#240f3d] via-[#130a24] to-[#0a0614] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#2a124a] border border-[#c084fc]/60 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.35)] shrink-0">
              <ArrowUpDown className="w-5 h-5 text-[#e879f9]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-black text-[#f4f1fb] truncate">
                  قلعة KIRO · الـ100 طابق (المصعد المركزي)
                </h2>
                <span
                  className={`px-2 py-0.5 rounded border text-[10.5px] font-bold shrink-0 ${
                    citadel.entryUnlocked
                      ? 'bg-[#0b2a20] border-[#34d399]/60 text-[#6ee7b7]'
                      : 'bg-[#2b0912] border-[#f43f5e]/60 text-[#fda4af]'
                  }`}
                >
                  {citadel.entryUnlocked
                    ? `مفتوح لرتبة ${playerRankId} (المطلوب ${CITADEL_MIN_PLAYER_RANK})`
                    : `مغلق · يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK} (رتبتك ${playerRankId})`}
                </span>
              </div>
              <p className="text-xs text-[#c4b5fd] truncate">
                أول {CITADEL_IMPLEMENTED_FLOORS} طابقاً متاحة الآن · الهيكل مجهز لاستيعاب {CITADEL_TOTAL_FLOORS} طابق
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-citadel-elevator"
            onClick={onClose}
            aria-label="إغلاق المصعد"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#e9d5ff] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary & Quick Travel */}
        <div className="px-4 sm:px-6 py-3 bg-[#100920]/95 border-b border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[10px] text-[#a79bc2]">الموقع الحالي</div>
              <div className="font-mono-tabular font-extrabold text-[#f4f1fb]">
                {citadel.insideCitadel && citadel.currentFloor > 0
                  ? `الطابق ${citadel.currentFloor}`
                  : 'البهو الأرضي'}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[10px] text-[#a79bc2]">أعلى طابق مفتوح</div>
              <div className="font-mono-tabular font-extrabold text-[#fde68a]">
                {citadel.highestUnlockedFloor} / {CITADEL_IMPLEMENTED_FLOORS}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[10px] text-[#a79bc2]">الطوابق المكتملة</div>
              <div className="font-mono-tabular font-extrabold text-[#6ee7b7]">
                {citadel.clearedFloors.length} / {CITADEL_IMPLEMENTED_FLOORS}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[10px] text-[#a79bc2]">الأسرار المكتشفة</div>
              <div className="font-mono-tabular font-extrabold text-[#e879f9]">
                {citadel.claimedSecretFloors.length} / {CITADEL_IMPLEMENTED_FLOORS}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="citadel-elevator-lobby-btn"
              disabled={!citadel.entryUnlocked}
              onClick={() => onSelectFloor(0)}
              className="px-3 py-2 rounded-lg bg-[#19112b] hover:bg-[#261942] disabled:opacity-50 border border-[#a855f7]/45 text-xs font-bold text-[#e9d5ff] flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <DoorOpen className="w-3.5 h-3.5 text-[#c084fc]" />
              <span>بهو القلعة</span>
            </button>
            <button
              type="button"
              data-testid="citadel-elevator-checkpoint-btn"
              disabled={!citadel.entryUnlocked}
              onClick={() => onSelectFloor(citadel.checkpointFloor)}
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#6d28d9] to-[#be123c] hover:from-[#7c3aed] hover:to-[#e11d48] disabled:opacity-50 text-xs font-extrabold text-white flex items-center gap-1.5 shadow-md cursor-pointer disabled:cursor-not-allowed"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>آخر نقطة تقدم (ط {citadel.checkpointFloor})</span>
            </button>
          </div>
        </div>

        {citadel.upgrades && (
          <div className="px-4 sm:px-6 py-2 bg-[#140b29]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-1.5 text-[#e9d5ff] font-bold">
              <Zap className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
              <span>تطويرات القلعة للمهارات:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
              <span className="px-2 py-0.5 rounded bg-[#231042] border border-[#a855f7]/45 text-[#fde68a] font-bold">
                ضرر المهارات +{citadel.upgrades.skillDamageBonusPct}% ({citadel.upgrades.skillLevel}/10)
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0c233a] border border-[#38bdf8]/45 text-[#bae6fd] font-bold">
                تقليص الانتظار -{citadel.upgrades.cooldownReductionPct}% ({citadel.upgrades.cooldownLevel}/10)
              </span>
            </div>
          </div>
        )}

        {/* Scrollable Floors & 100-Floor Directory */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6">
          {!citadel.entryUnlocked && (
            <div className="p-3.5 rounded-xl bg-[#290913] border border-[#f43f5e]/60 flex items-start gap-2.5 text-xs text-[#ffe4e6]">
              <ShieldAlert className="w-4 h-4 text-[#fb7185] shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                بوابة قلعة KIRO (100 طابق) مختومة. ارتقِ برتبة اللاعب في نظام الرتب إلى{' '}
                <strong className="text-[#fde68a] font-mono-tabular">
                  {CITADEL_MIN_PLAYER_RANK}
                </strong>{' '}
                لفتح الدخول والتنقل عبر المصعد المركزي.
              </div>
            </div>
          )}

          {/* Playable Brackets 1-10, 11-20, 21-30 & 31-40 */}
          {implementedBrackets.map((bracket) => {
            const bracketFloors = CITADEL_FLOORS.filter(
              (f) => f.bracketIndex === bracket.bracketIndex,
            );
            const bossDefeated = citadel.defeatedBossFloors.includes(bracket.bossFloor);
            const bracketLocked =
              (bracket.bracketIndex === 2 && !boss10Defeated) ||
              (bracket.bracketIndex === 3 && !boss20Defeated) ||
              (bracket.bracketIndex === 4 && !boss30Defeated) ||
              (bracket.bracketIndex === 5 && !boss40Defeated);

            return (
              <section key={bracket.bracketIndex} className="flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    {bracket.bracketIndex >= 2 ? (
                      <Flame className="w-4 h-4 text-[#f43f5e] shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#c084fc] shrink-0" />
                    )}
                    <h3 className="text-sm font-extrabold text-[#f4f1fb]">
                      {bracket.titleAr}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#1b0e2e] border border-[#a855f7]/40 text-[#e9d5ff] font-bold">
                      الزعيم (ط {bracket.bossFloor}): {bracket.bossNameAr} · {bracket.bossRank} ·{' '}
                      {bracket.plannedMaxHp.toLocaleString('en-US')} HP
                    </span>
                    {bossDefeated ? (
                      <span className="px-2 py-0.5 rounded bg-[#0c2d23] border border-[#34d399]/50 text-[#6ee7b7] font-bold">
                        مفتوح ✓
                      </span>
                    ) : bracketLocked ? (
                      <span className="px-2 py-0.5 rounded bg-[#2b0912] border border-[#f43f5e]/50 text-[#fda4af] font-bold">
                        {bracket.bracketIndex === 5
                          ? 'مغلق حتى هزيمة العملاق المؤسس (ط 40)'
                          : bracket.bracketIndex === 4
                            ? 'مغلق حتى هزيمة ساسكي (ط 30)'
                            : bracket.bracketIndex === 3
                              ? 'مغلق حتى هزيمة أزرائيل (ط 20)'
                              : 'مغلق حتى هزيمة فالغور (ط 10)'}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {bracketFloors.map(renderFloorCard)}
                </div>
              </section>
            );
          })}

          {/* Reserved 100-Floor Directory (Remaining Floors) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#fbbf24]" />
                <h3 className="text-sm font-extrabold text-[#fde68a]">
                  مخطط بقية القلعة (الطوابق {CITADEL_IMPLEMENTED_FLOORS + 1} – {CITADEL_TOTAL_FLOORS})
                </h3>
              </div>
              <span className="text-[11px] text-[#9b8eb8]">
                مسجلة في هيكل القلعة ومهيأة للتوسعة القادمة
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {plannedBrackets.map((br) => (
                <div
                  key={br.bracketIndex}
                  className="p-3 rounded-xl bg-[#0e0919]/80 border border-white/10 flex flex-col gap-1.5 opacity-80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-extrabold text-[#d8b4fe]">
                      ط {br.startFloor} – {br.endFloor}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/15 text-[9.5px] font-bold text-[#94a3b8]">
                      قريباً · الهيكل جاهز
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-[#f4f1fb] truncate">
                    {br.titleAr}
                  </div>
                  <div className="text-[10px] text-[#c4b5fd] truncate flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-[#fbbf24] shrink-0" />
                    <span>
                      زعيم ط {br.bossFloor}: {br.bossNameAr} ({br.bossRank})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
