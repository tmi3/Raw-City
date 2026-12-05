import React, { useEffect, useRef } from 'react';
import { Compass, Eye, Shield, X } from 'lucide-react';
import { KingdomDefenseHudSnapshot, ThreatLevel } from '../types/game';

interface SurveillanceAlertModalProps {
  defense: KingdomDefenseHudSnapshot;
  registerFeedCanvas: (canvas: HTMLCanvasElement | null) => void;
  onFocusModeChange: (mode: 'auto' | 'north' | 'east' | 'south' | 'west') => void;
  onClose: () => void;
}

const THREAT_COLOR_CLASSES: Record<ThreatLevel, string> = {
  none: 'text-[#86efac]',
  low: 'text-[#7dd3fc]',
  medium: 'text-[#fde047]',
  high: 'text-[#fb923c]',
  critical: 'text-[#f87171]',
};

const BORDER_COLOR_CLASSES: Record<ThreatLevel, string> = {
  none: 'border-[#38bdf8]/45',
  low: 'border-[#38bdf8]/55',
  medium: 'border-[#eab308]/65',
  high: 'border-[#f97316]/75',
  critical: 'border-[#ef4444]/85',
};

export const SurveillanceAlertModal: React.FC<SurveillanceAlertModalProps> = ({
  defense,
  registerFeedCanvas,
  onFocusModeChange,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    registerFeedCanvas(el);
    return () => {
      registerFeedCanvas(null);
    };
  }, [registerFeedCanvas]);

  const { surveillance } = defense;
  const threatTextClass = THREAT_COLOR_CLASSES[surveillance.threatLevel];
  const borderClass = BORDER_COLOR_CLASSES[surveillance.threatLevel];

  return (
    <div
      dir="rtl"
      data-testid="surveillance-alert-modal"
      className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-[440px] pointer-events-auto select-none"
    >
      <div
        className={`rounded-lg bg-[#0d0e14]/94 border ${borderClass} shadow-[0_18px_50px_rgba(0,0,0,0.75)] overflow-hidden backdrop-blur-md`}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#141621] border-b border-[#f5f0e8]/10">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-xs font-extrabold text-[#f5f0e8] truncate">
                بث ظل المراقبة المباشر · شاشة الإنذار الذكية
              </span>
              <span className="text-[10px] text-[#94a3b8] truncate">
                {surveillance.approxLocationAr}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-surveillance-alert"
            onClick={onClose}
            title="إغلاق الإنذار (تستمر المراقبة في الخلفية) [N]"
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#232638] hover:bg-[#313650] text-[11px] font-bold text-[#e2e8f0] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">إغلاق</span>
          </button>
        </div>

        {/* Live 3D Watcher Shadow Perspective Feed */}
        <div className="relative w-full aspect-video bg-[#07090f] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={384}
            height={216}
            data-testid="watcher-live-feed-canvas"
            className="w-full h-full block object-cover"
          />

          {/* Subtle optical vignette & vector reticle HUD */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#090b10]/85 via-transparent to-[#090b10]/45" />
          <svg
            viewBox="0 0 384 216"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
          >
            <path d="M 14 28 L 14 14 L 32 14" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <path d="M 352 14 L 370 14 L 370 28" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <path d="M 14 188 L 14 202 L 32 202" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <path d="M 352 202 L 370 202 L 370 188" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <circle cx="192" cy="108" r="22" stroke="#38bdf8" strokeWidth="0.9" strokeDasharray="4 4" fill="none" />
            <line x1="184" y1="108" x2="174" y2="108" stroke="#38bdf8" strokeWidth="1.1" />
            <line x1="200" y1="108" x2="210" y2="108" stroke="#38bdf8" strokeWidth="1.1" />
          </svg>

          {/* Feed Top Overlay Info */}
          <div className="absolute top-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] pointer-events-none">
            <span className="font-mono-tabular font-bold text-[#bae6fd] drop-shadow">
              LIVE · SKY WATCHER
            </span>
            <span className={`font-extrabold drop-shadow ${threatTextClass}`}>
              مستوى التهديد: {surveillance.threatLevelAr}
            </span>
          </div>

          {/* Feed Bottom Direction & Movement Summary */}
          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none">
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] font-extrabold text-[#fef08a] flex items-center gap-1 drop-shadow">
                <Compass className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                <span>جهة الهجوم: {surveillance.directionAr}</span>
              </span>
              <span className="text-[10px] text-[#e2e8f0] drop-shadow">
                {surveillance.movementSummaryAr}
              </span>
            </div>
            {surveillance.enemyCount > 0 && (
              <span className="font-mono-tabular text-[11px] font-extrabold text-[#fca5a5] shrink-0 drop-shadow">
                {surveillance.enemyCount} عدو · {surveillance.distanceMeters}م
              </span>
            )}
          </div>
        </div>

        {/* Wall Inspection Focus Tabs + Wall Defense Telemetry */}
        <div className="px-3 py-2 bg-[#10121b] border-t border-[#f5f0e8]/10 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1 text-[10px]">
            {(
              [
                { id: 'auto', label: 'تلقائي' },
                { id: 'north', label: 'شمال' },
                { id: 'east', label: 'شرق' },
                { id: 'south', label: 'جنوب' },
                { id: 'west', label: 'غرب' },
              ] as const
            ).map((tab) => {
              const active = surveillance.focusMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFocusModeChange(tab.id)}
                  className={`flex-1 py-1 rounded text-center font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1e3a5f] text-[#e0f2fe] border border-[#38bdf8]/70'
                      : 'bg-[#181b28] hover:bg-[#222638] text-[#94a3b8] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#cbd5e1] border-t border-[#f5f0e8]/8 pt-1.5">
            <span className="flex items-center gap-1 font-bold">
              <Shield className="w-3 h-3 text-[#a855f7]" />
              <span>
                حراس السور: {defense.wallGuardsTotal}/12 ({defense.wallGuardsRankSS} SS · {defense.wallGuardsRankS} S)
              </span>
            </span>
            <span className="font-mono-tabular text-[#7dd3fc] font-bold">
              اعتراضات: {defense.interceptedProjectilesCount} · قتلى: {defense.enemiesEliminatedCount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
