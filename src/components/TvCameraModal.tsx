import React, { useEffect, useRef } from 'react';
import { Camera, Radio, Tv, UserCheck, X } from 'lucide-react';
import { CityCameraChannelId } from '../types/game';
import { CITY_TV_CAMERAS } from '../world/houses';

interface TvCameraModalProps {
  activeChannelId: CityCameraChannelId;
  isSitting: boolean;
  sittingFloor: 1 | 2 | null;
  registerFeedCanvas: (canvas: HTMLCanvasElement | null) => void;
  onSelectChannel: (channelId: CityCameraChannelId) => void;
  onStandUp: () => void;
  onClose: () => void;
}

export const TvCameraModal: React.FC<TvCameraModalProps> = ({
  activeChannelId,
  isSitting,
  sittingFloor,
  registerFeedCanvas,
  onSelectChannel,
  onStandUp,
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

  const activeCamera =
    CITY_TV_CAMERAS.find((c) => c.id === activeChannelId) ?? CITY_TV_CAMERAS[0];

  return (
    <div
      dir="rtl"
      data-testid="tv-camera-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 bg-[#04060c]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-5xl max-h-[94vh] rounded-2xl bg-[#0b0e18] border-2 border-[#38bdf8]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col">
        {/* TV Top Bezel */}
        <header className="px-4 sm:px-5 py-3 bg-[#101524] border-b border-[#38bdf8]/20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#11243b] border border-[#38bdf8]/55 flex items-center justify-center shrink-0">
              <Tv className="w-5 h-5 text-[#38bdf8]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-extrabold text-[#f8fafc] truncate">
                تلفاز قصر الماستر · شبكة كاميرات المدينة
              </h2>
              <p className="text-[11px] text-[#94a3b8] truncate">
                {isSitting
                  ? `تشاهد الآن وأنت جالس على الكنبة (${sittingFloor === 2 ? 'غرفة جلوس الطابق الثاني' : 'غرفة جلوس الطابق الأول'})`
                  : 'بث مباشر عالي الدقة من كافة كاميرات المراقبة في المدينة'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSitting && (
              <button
                type="button"
                onClick={() => {
                  onStandUp();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1d2c44] hover:bg-[#273c5c] border border-[#38bdf8]/40 text-xs font-bold text-[#e0f2fe] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>النهوض عن الكنبة</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق التلفاز"
              className="px-3 py-1.5 rounded-lg bg-[#1c2133] hover:bg-[#272e47] border border-[#f8fafc]/15 text-xs font-bold text-[#e2e8f0] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
              <span>إغلاق التلفاز</span>
            </button>
          </div>
        </header>

        {/* Main Screen + Channel Switcher */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Live Screen Area */}
          <div className="flex-1 p-3 sm:p-4 flex flex-col gap-3 bg-[#070910] min-w-0">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-[#1e293b] bg-black shadow-[0_0_40px_rgba(14,165,233,0.16)]">
              <canvas
                ref={canvasRef}
                width={640}
                height={360}
                data-testid="tv-camera-live-canvas"
                className="w-full h-full block object-cover"
              />

              {/* Broadcast Reticle & Live Status */}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/75 via-transparent to-black/45" />
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] pointer-events-none">
                <span className="px-2.5 py-1 rounded bg-[#090d16]/85 border border-[#ef4444]/60 text-[#fecaca] font-mono-tabular font-bold flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-[#ef4444]" />
                  <span>LIVE · REC</span>
                </span>
                <span className="px-2.5 py-1 rounded bg-[#090d16]/85 border border-[#38bdf8]/45 text-[#bae6fd] font-bold">
                  {activeCamera.nameAr}
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <div className="px-3 py-1.5 rounded-lg bg-[#090d16]/85 border border-[#f8fafc]/10">
                  <div className="text-xs font-extrabold text-[#f8fafc]">
                    {activeCamera.nameAr}
                  </div>
                  <div className="text-[10px] text-[#94a3b8]">
                    {activeCamera.subtitleAr}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Remote Control Channels List */}
          <aside className="lg:w-72 xl:w-80 shrink-0 bg-[#0d111d] border-t lg:border-t-0 lg:border-r border-[#38bdf8]/20 p-3 sm:p-4 lg:overflow-y-auto flex flex-col gap-2">
            <div className="flex items-center justify-between px-1 pb-1 border-b border-[#f8fafc]/10">
              <span className="text-xs font-extrabold text-[#bae6fd] flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#38bdf8]" />
                <span>قنوات كاميرات المدينة ({CITY_TV_CAMERAS.length})</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
              {CITY_TV_CAMERAS.map((cam) => {
                const active = cam.id === activeCamera.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectChannel(cam.id)}
                    className={`text-right p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-0.5 ${
                      active
                        ? 'bg-[#122a45] border-[#38bdf8] shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                        : 'bg-[#111626] hover:bg-[#171f33] border-[#f8fafc]/8 hover:border-[#38bdf8]/35'
                    }`}
                  >
                    <span
                      className={`text-xs font-extrabold ${
                        active ? 'text-[#e0f2fe]' : 'text-[#e2e8f0]'
                      }`}
                    >
                      {cam.nameAr}
                    </span>
                    <span className="text-[10px] text-[#94a3b8] line-clamp-1">
                      {cam.subtitleAr}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
