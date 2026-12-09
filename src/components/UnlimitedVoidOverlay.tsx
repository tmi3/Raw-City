import React, { useEffect, useRef } from 'react';

const GOJO_DOMAIN_VIDEO_PATH =
  '/assets/aistudio/GOJO_USES_HIS_DOMAIN_EXPANSION___Jujutsu_Kaisen_-_4K_f513e8d4.mp4';

interface UnlimitedVoidOverlayProps {
  active: boolean;
  labelAr?: string;
}

export const UnlimitedVoidOverlay: React.FC<UnlimitedVoidOverlayProps> = ({
  active,
  labelAr,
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
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden transition-opacity duration-300">
      <video
        ref={videoRef}
        src={GOJO_DOMAIN_VIDEO_PATH}
        muted
        playsInline
        preload="auto"
        className="h-full w-full object-cover opacity-50 mix-blend-screen"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.08)_0%,rgba(12,18,44,0.52)_68%,rgba(3,5,15,0.82)_100%)]" />
      <div className="absolute inset-x-0 top-14 flex justify-center px-4">
        <div
          dir="rtl"
          className="border border-sky-300/60 bg-slate-950/75 px-6 py-2.5 text-center shadow-2xl"
        >
          <p className="text-[11px] font-black tracking-[0.28em] text-sky-300 uppercase">
            M-RANK SATORU GOJO · DOMAIN EXPANSION
          </p>
          <h2 className="mt-0.5 text-lg font-black text-white sm:text-2xl">
            {labelAr || 'UNLIMITED VOID · الفراغ اللانهائي'}
          </h2>
        </div>
      </div>
    </div>
  );
};
