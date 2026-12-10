import React, { useEffect, useRef } from 'react';

const GOJO_DOMAIN_VIDEO_PATH =
  '/assets/aistudio/GOJO_USES_HIS_DOMAIN_EXPANSION___Jujutsu_Kaisen_-_4K_f513e8d4.mp4';

interface UnlimitedVoidOverlayProps {
  active: boolean;
  labelAr?: string;
  titleAr?: string;
  subtitleAr?: string;
  source?: 'boss' | 'player';
  startedAtMs?: number;
}

export const UnlimitedVoidOverlay: React.FC<UnlimitedVoidOverlayProps> = ({
  active,
  labelAr,
  titleAr,
  subtitleAr,
  source = 'boss',
  startedAtMs = 0,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (active) {
      try {
        vid.currentTime = 0;
        const p = vid.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // Ignore playback errors
      }
    } else {
      try {
        vid.pause();
      } catch {
        // Ignore
      }
    }
  }, [active, startedAtMs]);

  if (!active) return null;

  const isPlayer = source === 'player';

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden transition-opacity duration-300">
      <video
        ref={videoRef}
        src={GOJO_DOMAIN_VIDEO_PATH}
        muted
        playsInline
        preload="auto"
        className={`h-full w-full object-cover mix-blend-screen ${
          isPlayer ? 'opacity-42' : 'opacity-55'
        }`}
      />
      <div
        className={`absolute inset-0 ${
          isPlayer
            ? 'bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.12)_0%,rgba(30,27,75,0.45)_68%,rgba(3,5,15,0.75)_100%)]'
            : 'bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.08)_0%,rgba(12,18,44,0.52)_68%,rgba(3,5,15,0.82)_100%)]'
        }`}
      />
      <div className="absolute inset-x-0 top-14 flex justify-center px-4">
        <div
          dir="rtl"
          className={`rounded-xl border px-6 py-2.5 text-center shadow-2xl ${
            isPlayer
              ? 'border-indigo-400/75 bg-slate-950/80 shadow-[0_0_28px_rgba(99,102,241,0.45)]'
              : 'border-sky-300/70 bg-slate-950/80 shadow-[0_0_32px_rgba(56,189,248,0.45)]'
          }`}
        >
          <p className="text-[11px] font-black tracking-[0.26em] text-sky-300 uppercase">
            {isPlayer
              ? 'INFINITY · اللانهائية المطلقة (ضرر ×2)'
              : 'M-RANK SATORU GOJO · DOMAIN EXPANSION'}
          </p>
          <h2 className="mt-0.5 text-lg font-black text-white sm:text-2xl">
            {titleAr || labelAr || 'UNLIMITED VOID · الفراغ اللانهائي'}
          </h2>
          {subtitleAr && (
            <p className="mt-0.5 text-xs font-bold text-sky-200/90">{subtitleAr}</p>
          )}
        </div>
      </div>
    </div>
  );
};
