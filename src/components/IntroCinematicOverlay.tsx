import React from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import { IntroOverlaySnapshot } from '../world/introCinematic';

interface IntroCinematicOverlayProps {
  snapshot: IntroOverlaySnapshot;
  isMuted: boolean;
  onToggleMute: () => void;
  onUnlockAudio: () => void;
  onSkip: () => void;
}

const SPEED_LINE_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15 + 5);

export const IntroCinematicOverlay: React.FC<IntroCinematicOverlayProps> = ({
  snapshot,
  isMuted,
  onToggleMute,
  onUnlockAudio,
  onSkip,
}) => {
  if (!snapshot.active) return null;

  const pct = Math.max(0, Math.min(100, snapshot.progress * 100));
  const sec = Math.min(60, Math.floor(snapshot.elapsed));
  const formattedTime = sec >= 60 ? '01:00' : `00:${String(sec).padStart(2, '0')}`;
  const sceneLabel = String(snapshot.scene).padStart(2, '0');
  const titleAlpha = snapshot.titleRevealProgress;
  const subAlpha = Math.max(0, Math.min(1, snapshot.subtitleOpacity));

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-30 overflow-hidden select-none"
      onClick={(e) => {
        if ((e.target as HTMLElement | null)?.closest('[data-intro-control="true"]')) {
          return;
        }
        if (snapshot.audioSuspended && !isMuted) {
          onUnlockAudio();
        }
      }}
    >
      {/* Subtle cinematic vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(5, 8, 16, 0) 46%, rgba(4, 6, 12, 0.56) 86%, rgba(3, 4, 8, 0.86) 100%)',
        }}
      />

      {/* Anime radial speed lines during climax scenes */}
      {snapshot.animeSpeedLines && (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-50"
        >
          {SPEED_LINE_ANGLES.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            const rInner = idx % 2 === 0 ? 315 : 360;
            const rOuter = 740;
            return (
              <line
                key={deg}
                x1={500 + Math.cos(rad) * rInner}
                y1={500 + Math.sin(rad) * rInner}
                x2={500 + Math.cos(rad) * rOuter}
                y2={500 + Math.sin(rad) * rOuter}
                stroke={idx % 3 === 0 ? '#e0f7ff' : '#38bdf8'}
                strokeWidth={idx % 2 === 0 ? '2.4' : '1.2'}
                strokeOpacity={idx % 2 === 0 ? '0.68' : '0.42'}
              />
            );
          })}
        </svg>
      )}

      {/* Beat flash layer */}
      {snapshot.flashOpacity > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: snapshot.flashColor,
            opacity: snapshot.flashOpacity,
          }}
        />
      )}

      {/* Top Letterbox Cinema Bar */}
      <header className="fixed top-0 inset-x-0 h-12 sm:h-14 bg-[#05060a]/95 border-b border-[#d4a359]/25 z-40 px-3 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="font-mono-tabular text-xs font-bold tracking-[0.2em] text-[#d4a359] shrink-0">
            {sceneLabel} / 12
          </span>
          <span className="h-3.5 w-px bg-[#f5f0e8]/20 shrink-0" aria-hidden="true" />
          <span className="font-display text-xs sm:text-sm font-bold text-[#f5f0e8] truncate">
            {snapshot.sceneTitleAr}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" data-intro-control="true">
          {snapshot.audioSuspended && !isMuted && (
            <button
              type="button"
              onClick={onUnlockAudio}
              className="min-h-[44px] px-2.5 sm:px-3 py-1.5 border border-[#38bdf8]/60 bg-[#0a192c] hover:bg-[#102642] text-[#bae6fd] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4 text-[#38bdf8]" />
              <span className="hidden sm:inline">تشغيل الموسيقى</span>
              <span className="sm:hidden">الموسيقى</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'تشغيل الموسيقى' : 'كتم الموسيقى'}
            className="min-h-[44px] min-w-[44px] px-2.5 border border-[#f5f0e8]/18 bg-[#0e0c0a] hover:bg-[#191612] text-[#d5ccbe] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#e07a68]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#d4a359]" />
            )}
          </button>

          <button
            type="button"
            onClick={onSkip}
            data-skip-intro="true"
            className="min-h-[44px] px-3 sm:px-4 py-2 border border-[#d4a359]/75 bg-[#191510] hover:bg-[#d4a359] text-[#f5f0e8] hover:text-[#14110d] font-mono-tabular text-xs font-extrabold tracking-[0.14em] uppercase flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>SKIP</span>
            <span className="font-display text-xs font-bold tracking-normal">تخطي</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Finale 55-60s: RAW CITY – RISE OF THE HOOD + YOUR LEGEND BEGINS NOW. */}
      {titleAlpha > 0.01 && (
        <div
          className="fixed inset-0 z-35 flex flex-col items-center justify-center px-4 pointer-events-none"
          style={{
            opacity: titleAlpha,
            transform: `translateY(${(1 - titleAlpha) * 16}px) scale(${0.95 + titleAlpha * 0.05})`,
          }}
        >
          <div className="px-6 sm:px-12 py-6 sm:py-8 bg-[#05060b]/82 border-y border-[#d4a359]/55 backdrop-blur-sm flex flex-col items-center text-center gap-3 max-w-3xl w-full sm:w-auto">
            <h1
              dir="ltr"
              className="font-display text-2xl sm:text-5xl md:text-6xl font-black tracking-[0.06em] text-[#f5f0e8] uppercase text-balance leading-tight"
              style={{ textShadow: '0 4px 28px rgba(212, 163, 89, 0.44)' }}
            >
              RAW CITY <span className="text-[#d4a359]">–</span> RISE OF THE HOOD
            </h1>
            <div className="w-full flex items-center justify-center gap-3">
              <span className="h-px flex-1 max-w-20 bg-gradient-to-l from-[#d4a359] to-transparent" />
              <p
                dir="ltr"
                className="font-mono-tabular text-xs sm:text-base md:text-lg font-bold tracking-[0.26em] text-[#7dd3fc] uppercase"
              >
                YOUR LEGEND BEGINS NOW.
              </p>
              <span className="h-px flex-1 max-w-20 bg-gradient-to-r from-[#d4a359] to-transparent" />
            </div>
          </div>
        </div>
      )}

      {/* 00-55s Cinematic Arabic Captions (5s per phrase, smooth fade transition) */}
      {snapshot.subtitleAr && subAlpha > 0.01 && (
        <div className="fixed bottom-14 sm:bottom-18 inset-x-0 z-35 px-4 flex justify-center pointer-events-none">
          <div
            className="max-w-3xl w-full sm:w-auto px-6 sm:px-10 py-3 sm:py-3.5 bg-[#05060b]/82 border-y border-[#d4a359]/45 backdrop-blur-sm text-center"
            style={{
              opacity: subAlpha,
              transform: `translate3d(0, ${snapshot.subtitleOffsetPx}px, 0) scale(${0.98 + subAlpha * 0.02})`,
            }}
          >
            <p className="font-display text-lg sm:text-2xl md:text-3xl font-bold text-[#f5f0e8] leading-relaxed text-balance">
              {snapshot.subtitleAr}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Letterbox Cinema Bar + 60s Timeline Progress */}
      <footer className="fixed bottom-0 inset-x-0 h-10 sm:h-12 bg-[#05060a]/95 border-t border-[#d4a359]/25 z-40 flex flex-col justify-between">
        <div className="w-full h-[3px] bg-[#16130f] overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-[#7dd3fc] via-[#d4a359] to-[#f5f0e8]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex-1 px-3 sm:px-8 flex items-center justify-between text-[11px] sm:text-xs text-[#b8ae9e]">
          <span dir="ltr" className="font-mono-tabular font-semibold tracking-[0.12em] text-[#d5ccbe] truncate">
            RAW CITY – RISE OF THE HOOD
          </span>
          <span dir="ltr" className="font-mono-tabular tracking-widest text-[#d4a359] shrink-0">
            {formattedTime} / 01:00
          </span>
        </div>
      </footer>

      {/* Smooth Cinema Fade In / Out Layer */}
      {snapshot.fadeOpacity > 0.005 && (
        <div
          className="fixed inset-0 z-50 bg-[#080706] pointer-events-none"
          style={{ opacity: snapshot.fadeOpacity }}
        />
      )}
    </div>
  );
};
