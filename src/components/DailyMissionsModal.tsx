import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Gift,
  ScrollText,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import {
  DailyMissionDifficulty,
  DailyMissionsHudSnapshot,
} from '../types/game';

interface DailyMissionsModalProps {
  dailyMissions: DailyMissionsHudSnapshot;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

type DifficultyFilter = 'all' | DailyMissionDifficulty;

function formatCountdownHms(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatActivePlayDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins} د ${String(secs).padStart(2, '0')} ث`;
}

const DIFFICULTY_META: Record<
  DailyMissionDifficulty,
  {
    labelAr: string;
    badgeCls: string;
    cardBorderCls: string;
    barCls: string;
  }
> = {
  easy: {
    labelAr: 'سهلة',
    badgeCls: 'bg-[#064e3b]/80 border-[#34d399]/50 text-[#a7f3d0]',
    cardBorderCls: 'border-[#10b981]/30',
    barCls: 'from-[#10b981] to-[#34d399]',
  },
  medium: {
    labelAr: 'متوسطة',
    badgeCls: 'bg-[#78350f]/80 border-[#fbbf24]/55 text-[#fde68a]',
    cardBorderCls: 'border-[#f59e0b]/35',
    barCls: 'from-[#d97706] to-[#fbbf24]',
  },
  hard: {
    labelAr: 'صعبة',
    badgeCls: 'bg-[#4c0519]/85 border-[#f43f5e]/60 text-[#fecdd3]',
    cardBorderCls: 'border-[#f43f5e]/45',
    barCls: 'from-[#be123c] via-[#a855f7] to-[#f43f5e]',
  },
};

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  dailyMissions,
  onClaimMission,
  onClose,
}) => {
  const [filter, setFilter] = useState<DifficultyFilter>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, dailyMissions.expiresAtEpochMs - nowMs);

  const counts = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const m of dailyMissions.missions) {
      if (m.difficulty === 'easy') easy += 1;
      else if (m.difficulty === 'medium') medium += 1;
      else hard += 1;
    }
    return { easy, medium, hard };
  }, [dailyMissions.missions]);

  const filteredMissions = useMemo(() => {
    const list =
      filter === 'all'
        ? dailyMissions.missions
        : dailyMissions.missions.filter((m) => m.difficulty === filter);
    return [...list].sort((a, b) => {
      const aPri = a.canClaim ? 0 : a.claimed ? 2 : 1;
      const bPri = b.canClaim ? 0 : b.claimed ? 2 : 1;
      if (aPri !== bPri) return aPri - bPri;
      const diffOrder: Record<DailyMissionDifficulty, number> = {
        easy: 0,
        medium: 1,
        hard: 2,
      };
      return diffOrder[a.difficulty] - diffOrder[b.difficulty];
    });
  }, [dailyMissions.missions, filter]);

  return (
    <div
      dir="rtl"
      data-testid="daily-missions-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#050309]/88 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#090512] border border-[#a855f7]/45 rounded-2xl shadow-[0_0_55px_rgba(139,92,246,0.28)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-[#240b38] via-[#130921] to-[#090512] border-b border-[#a855f7]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#2d1247] border border-[#c084fc]/60 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(168,85,247,0.35)]">
              <ScrollText className="w-5 h-5 text-[#e9d5ff]" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  dir="ltr"
                  className="text-[11px] font-title font-extrabold tracking-[0.2em] uppercase text-[#c084fc]"
                >
                  DAILY MISSIONS
                </span>
                <span className="px-2 py-0.5 rounded bg-[#1b1033] border border-[#a855f7]/45 text-[10px] font-bold text-[#e9d5ff]">
                  {dailyMissions.completedCount} / {dailyMissions.missions.length} مكتملة
                </span>
                {dailyMissions.claimableCount > 0 && (
                  <span className="px-2 py-0.5 rounded bg-[#4c0519] border border-[#f43f5e]/70 text-[10px] font-extrabold text-[#ffe4e6] animate-pulse">
                    {dailyMissions.claimableCount} جاهزة للاستلام
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#f4f1fb] truncate">
                المهام اليومية · KIRO CITY
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المهام اليومية"
            className="w-9 h-9 rounded-lg bg-[#160d26] hover:bg-[#23143d] border border-[#a855f7]/40 flex items-center justify-center text-[#ede9fe] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar: 24h Renewal + Active Playtime + Difficulty Breakdown */}
        <div className="px-5 py-3 bg-[#0e081a] border-b border-[#a855f7]/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[#150d26] border border-[#a855f7]/35 flex items-center gap-2 text-xs">
              <Clock className="w-3.5 h-3.5 text-[#c084fc]" />
              <span className="text-[#c7bddb]">التجدد القادم:</span>
              <span
                dir="ltr"
                data-testid="daily-missions-countdown"
                className="font-mono-tabular font-extrabold text-[#fde68a]"
              >
                {formatCountdownHms(remainingMs)}
              </span>
            </div>

            <div className="px-3 py-1.5 rounded-lg bg-[#150d26] border border-[#38bdf8]/35 flex items-center gap-2 text-xs">
              <Timer className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="text-[#c7bddb]">وقت اللعب الفعلي اليوم:</span>
              <span className="font-mono-tabular font-bold text-[#bae6fd]">
                {formatActivePlayDuration(dailyMissions.activePlaySeconds)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="px-2 py-1 rounded bg-[#064e3b]/55 border border-[#34d399]/40 text-[#a7f3d0]">
              {counts.easy} سهلة
            </span>
            <span className="px-2 py-1 rounded bg-[#78350f]/55 border border-[#fbbf24]/40 text-[#fde68a]">
              {counts.medium} متوسطة
            </span>
            <span className="px-2 py-1 rounded bg-[#4c0519]/65 border border-[#f43f5e]/45 text-[#fecdd3]">
              {counts.hard} صعبة
            </span>
          </div>
        </div>

        {/* Difficulty Filters */}
        <div className="px-5 pt-3 pb-2 flex flex-wrap items-center gap-2 bg-[#0b0615]">
          {(
            [
              { id: 'all', label: `الكل (${dailyMissions.missions.length})` },
              { id: 'easy', label: `سهلة (${counts.easy})` },
              { id: 'medium', label: `متوسطة (${counts.medium})` },
              { id: 'hard', label: `صعبة (${counts.hard})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6d28d9] border-[#c084fc] text-white shadow-[0_0_16px_rgba(139,92,246,0.4)]'
                    : 'bg-[#130c22] hover:bg-[#1c1233] border-[#a855f7]/25 text-[#d5cde8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Mission Cards List */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#090512]">
          {filteredMissions.map((mission) => {
            const diffMeta = DIFFICULTY_META[mission.difficulty];
            const pct = Math.min(
              100,
              Math.round((mission.current / Math.max(1, mission.target)) * 100),
            );
            const currentFormatted = mission.current.toLocaleString('en-US');
            const targetFormatted = mission.target.toLocaleString('en-US');

            return (
              <div
                key={mission.id}
                data-testid={`daily-mission-card-${mission.id}`}
                data-difficulty={mission.difficulty}
                className={`p-3.5 rounded-xl bg-[#110a20]/95 border transition-colors flex flex-col justify-between gap-3 ${
                  mission.claimed
                    ? 'border-[#34d399]/35 opacity-80'
                    : mission.canClaim
                      ? 'border-[#fbbf24]/80 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
                      : diffMeta.cardBorderCls
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${diffMeta.badgeCls}`}
                      >
                        {diffMeta.labelAr}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#f4f1fb] truncate">
                        {mission.titleAr}
                      </h3>
                    </div>
                    <p className="text-xs text-[#c7bddb] leading-relaxed">
                      {mission.descriptionAr}
                    </p>
                  </div>

                  <div className="shrink-0 text-left">
                    <span
                      dir="ltr"
                      data-testid={`daily-mission-progress-${mission.id}`}
                      className={`px-2 py-1 rounded bg-[#19102e] border text-xs font-mono-tabular font-extrabold ${
                        mission.completed
                          ? 'border-[#34d399]/60 text-[#86efac]'
                          : 'border-[#a855f7]/35 text-[#e9d5ff]'
                      }`}
                    >
                      {currentFormatted} / {targetFormatted}
                      {mission.metric === 'active_play_minutes' ? ' د' : ''}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="flex flex-col gap-1.5">
                  <div className="w-full h-2 rounded-full bg-[#1a1130] border border-[#a855f7]/25 overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-l ${
                        mission.completed ? 'from-[#059669] to-[#34d399]' : diffMeta.barCls
                      } transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Rewards + Claim Action */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#a855f7]/15">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    {mission.rewardXp > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#1e1b4b] border border-[#818cf8]/45 text-[#c7d2fe] flex items-center gap-1 font-mono-tabular">
                        <Sparkles className="w-3 h-3 text-[#a5b4fc]" />
                        +{mission.rewardXp.toLocaleString('en-US')} XP
                      </span>
                    )}
                    {mission.rewardCoins > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#2b1e0a] border border-[#fbbf24]/45 text-[#fde68a] flex items-center gap-1 font-mono-tabular">
                        <Coins className="w-3 h-3 text-[#fbbf24]" />
                        +{mission.rewardCoins.toLocaleString('en-US')} Coins
                      </span>
                    )}
                    {mission.rewardShadowShards > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#3b0764]/80 border border-[#d8b4fe]/55 text-[#f3e8ff] flex items-center gap-1 font-mono-tabular">
                        <Flame className="w-3 h-3 text-[#e879f9]" />
                        +{mission.rewardShadowShards} Shadow Shards
                      </span>
                    )}
                  </div>

                  {mission.claimed ? (
                    <span className="px-3 py-1.5 rounded-lg bg-[#064e3b]/65 border border-[#34d399]/50 text-xs font-extrabold text-[#a7f3d0] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      تم الاستلام
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!mission.canClaim}
                      data-testid={`daily-mission-claim-${mission.id}`}
                      onClick={() => onClaimMission(mission.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wide transition-all flex items-center gap-1.5 ${
                        mission.canClaim
                          ? 'bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#eab308] hover:brightness-110 text-[#120902] shadow-[0_0_18px_rgba(245,158,11,0.5)] cursor-pointer'
                          : 'bg-[#1a1130] border border-[#a855f7]/25 text-[#8a7ea6] cursor-not-allowed opacity-70'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span dir="ltr">CLAIM</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#0c0717] border-t border-[#a855f7]/25 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#b7aad6]">
          <span>
            تُحتسب دقائق اللعب عند الحركة أو القتال الفعلي فقط، وتُجدد المهام تلقائياً كل 24 ساعة.
          </span>
          <span className="font-mono-tabular text-[#d5cde8]">
            {dailyMissions.claimedCount} / {dailyMissions.missions.length} مستلمة
          </span>
        </div>
      </div>
    </div>
  );
};
