import React, { useEffect, useState } from 'react';
import type { PerfTelemetrySnapshot } from '../systems/performanceMonitor';
import type { RawCityEngine } from '../world/engine';

interface FpsCounterProps {
  engineRef: React.RefObject<RawCityEngine | null>;
  visible: boolean;
}

export const FpsCounter: React.FC<FpsCounterProps> = ({ engineRef, visible }) => {
  const [snap, setSnap] = useState<PerfTelemetrySnapshot | null>(null);

  useEffect(() => {
    if (!visible) return;
    let unsub: (() => void) | null = null;
    let pollTimer: number | null = null;

    const attach = (): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      unsub = engine.subscribePerfTelemetry((nextSnap) => {
        setSnap(nextSnap);
      });
      return true;
    };

    if (!attach()) {
      pollTimer = window.setInterval(() => {
        if (attach() && pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      }, 120);
    }

    return () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      if (unsub) {
        unsub();
      }
    };
  }, [engineRef, visible]);

  if (!visible || !snap) return null;

  const fpsColorClass =
    snap.fps >= 55
      ? 'text-[#6ee7b7]'
      : snap.fps >= 35
        ? 'text-[#fbbf24]'
        : 'text-[#f87171]';

  const dotColorClass =
    snap.fps >= 55
      ? 'bg-[#34d399]'
      : snap.fps >= 35
        ? 'bg-[#f59e0b]'
        : 'bg-[#ef4444]';

  return (
    <div
      dir="ltr"
      aria-label={`FPS ${snap.fps}`}
      className="fixed top-2 right-2 z-50 pointer-events-none select-none flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0e0d0b]/86 border border-[#f5f0e8]/15 shadow-md font-mono-tabular text-[11px] leading-none"
    >
      <span className={`w-1.5 h-1.5 rounded-sm ${dotColorClass}`} />
      <span className={`font-bold tracking-tight ${fpsColorClass}`}>
        {snap.fps} FPS
      </span>
      <span className="text-[#9e9484]">
        {snap.frameTimeMs.toFixed(1)}ms
      </span>
      {snap.adaptiveEnabled && snap.adaptiveTier > 0 && (
        <span className="text-[10px] text-[#d4a359] border-l border-[#f5f0e8]/15 pl-1.5">
          A-{snap.adaptiveTier}
        </span>
      )}
    </div>
  );
};
