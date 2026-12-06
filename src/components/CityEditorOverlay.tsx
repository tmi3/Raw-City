import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Move,
  RotateCw,
  X,
} from 'lucide-react';
import { CityConquestHudSnapshot } from '../types/game';

interface CityEditorOverlayProps {
  conquest: CityConquestHudSnapshot;
  onSelectBuilding: (buildingId: string) => void;
  onNudge: (dx: number, dz: number) => void;
  onRotate: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const CityEditorOverlay: React.FC<CityEditorOverlayProps> = ({
  conquest,
  onSelectBuilding,
  onNudge,
  onRotate,
  onConfirm,
  onCancel,
}) => {
  const { editor, purchasedBuildings } = conquest;
  if (!editor.active) return null;

  return (
    <div dir="rtl" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-2xl rounded-xl bg-[#0f0c09]/95 border border-[#f59e0b]/45 shadow-2xl p-3 flex flex-col gap-2.5">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f5f0e8]/10 pb-2">
          <div className="flex items-center gap-2">
            <Move className="w-4 h-4 text-[#fbbf24] shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-bold text-[#f5f0e8]">
                محرر المدينة المباشر · CITY EDITOR
              </div>
              <div className="text-[11px] text-[#b8ae9e]">
                انقر على الأرض لنقل «{editor.selectedBuildingNameAr ?? 'مبنى'}» · اسحب بالزر الأيمن لتدوير الكاميرا
              </div>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
              editor.isValidPlacement
                ? 'bg-[#064e3b] border-[#34d399]/60 text-[#d1fae5]'
                : 'bg-[#4c0519] border-[#fb7185]/60 text-[#ffe4e6]'
            }`}
          >
            {editor.isValidPlacement ? 'موقع صالح للبناء (نقل مجاني)' : editor.invalidReasonAr ?? 'موقع غير صالح'}
          </div>
        </div>

        {/* Building Picker Strip */}
        {purchasedBuildings.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {purchasedBuildings.map((b) => {
              const selected = b.id === editor.selectedBuildingId;
              return (
                <button
                  key={b.id}
                  onClick={() => onSelectBuilding(b.id)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                    selected
                      ? 'bg-[#78350f] border-[#fbbf24] text-[#fef3c7]'
                      : 'bg-[#1a1410] border-[#f5f0e8]/10 text-[#cbd5e1] hover:bg-[#261e17]'
                  }`}
                >
                  {b.nameAr}
                </button>
              );
            })}
          </div>
        )}

        {/* Controls: Directional Nudge + Rotate + Confirm / Cancel */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onNudge(0, -1.5)}
              title="تحريك للأمام"
              className="min-w-[40px] min-h-[40px] rounded-lg bg-[#1d1711] hover:bg-[#2b2218] border border-[#f5f0e8]/15 text-[#f5f0e8] flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNudge(0, 1.5)}
              title="تحريك للخلف"
              className="min-w-[40px] min-h-[40px] rounded-lg bg-[#1d1711] hover:bg-[#2b2218] border border-[#f5f0e8]/15 text-[#f5f0e8] flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNudge(-1.5, 0)}
              title="تحريك يمين"
              className="min-w-[40px] min-h-[40px] rounded-lg bg-[#1d1711] hover:bg-[#2b2218] border border-[#f5f0e8]/15 text-[#f5f0e8] flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNudge(1.5, 0)}
              title="تحريك يسار"
              className="min-w-[40px] min-h-[40px] rounded-lg bg-[#1d1711] hover:bg-[#2b2218] border border-[#f5f0e8]/15 text-[#f5f0e8] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              onClick={onRotate}
              className="min-h-[40px] px-3 rounded-lg bg-[#1d1711] hover:bg-[#2b2218] border border-[#fbbf24]/35 text-[#fde68a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>تدوير 90° (R)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              className="min-h-[42px] px-3.5 rounded-lg bg-[#27201b] hover:bg-[#382d25] border border-[#f5f0e8]/15 text-[#e2e8f0] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>إلغاء</span>
            </button>
            <button
              disabled={!editor.isValidPlacement}
              onClick={onConfirm}
              className="min-h-[42px] px-4 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>تأكيد النقل (مجاني)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
