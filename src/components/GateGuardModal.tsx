import React, { useState } from 'react';
import { Ghost, Shield, ShieldCheck, Trash2, X } from 'lucide-react';
import { getShadowImageUrl } from '../systems/itemThumbnails';
import { ShadowCompanion } from '../types/game';

interface GateGuardModalProps {
  shadows: ShadowCompanion[];
  assignedGuardIds: [string | null, string | null];
  onAssignGuards: (slot0Id: string | null, slot1Id: string | null) => void;
  onClose: () => void;
}

export const GateGuardModal: React.FC<GateGuardModalProps> = ({
  shadows,
  assignedGuardIds,
  onAssignGuards,
  onClose,
}) => {
  const [slot0, setSlot0] = useState<string | null>(assignedGuardIds[0]);
  const [slot1, setSlot1] = useState<string | null>(assignedGuardIds[1]);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const guard0 = slot0 ? shadows.find((s) => s.id === slot0) ?? null : null;
  const guard1 = slot1 ? shadows.find((s) => s.id === slot1) ?? null : null;

  const commitGuards = (next0: string | null, next1: string | null) => {
    setSlot0(next0);
    setSlot1(next1);
    onAssignGuards(next0, next1);
  };

  const assignToSlot = (shadowId: string, targetSlot: 0 | 1) => {
    if (targetSlot === 0) {
      const next1 = slot1 === shadowId ? slot0 : slot1;
      commitGuards(shadowId, next1 === shadowId ? null : next1);
      if (!slot1) setActiveSlot(1);
    } else {
      const next0 = slot0 === shadowId ? slot1 : slot0;
      commitGuards(next0 === shadowId ? null : next0, shadowId);
    }
  };

  return (
    <div
      dir="rtl"
      data-testid="gate-guard-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#06040c]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[#100b1d] border-2 border-[#a855f7]/45 shadow-[0_24px_70px_rgba(126,34,206,0.3)] overflow-hidden flex flex-col">
        {/* Header */}
        <header className="px-5 py-3.5 bg-[#150e28] border-b border-[#a855f7]/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#241342] border border-[#c084fc]/55 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#e9d5ff]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#faf5ff] truncate">
                حراسة بوابة قصر الماستر · اختيار الظلّين
              </h2>
              <p className="text-[11px] text-[#c4b5fd] truncate">
                حدّد ظلّين من جيشك لحراسة البوابة — يمنعان دخول أي غريب عداك
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg bg-[#1d1433] hover:bg-[#2a1d4a] border border-[#a855f7]/35 text-[#e9d5ff] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {/* Two Guard Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([
              { idx: 0 as const, title: 'الحارس الأيمن (البوابة 1)', guard: guard0 },
              { idx: 1 as const, title: 'الحارس الأيسر (البوابة 2)', guard: guard1 },
            ]).map(({ idx, title, guard }) => {
              const selectedSlot = activeSlot === idx;
              return (
                <div
                  key={idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveSlot(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveSlot(idx);
                    }
                  }}
                  className={`rounded-xl p-3.5 border transition-all cursor-pointer flex flex-col gap-2.5 ${
                    selectedSlot
                      ? 'bg-[#1a1133] border-[#c084fc] shadow-[0_0_18px_rgba(168,85,247,0.3)]'
                      : 'bg-[#130d24] border-[#7c3aed]/30 hover:border-[#a855f7]/55'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#e9d5ff] flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#c084fc]" />
                      <span>{title}</span>
                    </span>
                    {selectedSlot && (
                      <span className="text-[10px] font-bold text-[#fde68a]">
                        يتم الاختيار له الآن
                      </span>
                    )}
                  </div>

                  {guard ? (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0d0819] border border-[#a855f7]/30">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg bg-[#160f29] flex items-center justify-center overflow-hidden shrink-0">
                          {!imgErrors[guard.id] ? (
                            <img
                              src={getShadowImageUrl(
                                guard.sourceEnemyId || guard.id,
                                guard.rank,
                                guard.accentHex,
                              )}
                              alt={guard.nameAr}
                              onError={() =>
                                setImgErrors((p) => ({ ...p, [guard.id]: true }))
                              }
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Ghost className="w-6 h-6 text-[#c084fc]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {guard.nameAr}
                          </div>
                          <div className="text-[11px] text-[#c4b5fd] font-mono-tabular">
                            الرتبة {guard.rank} · هجوم {guard.attackPower}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (idx === 0) commitGuards(null, slot1);
                          else commitGuards(slot0, null);
                        }}
                        title="إزالة الحارس"
                        className="p-2 rounded-lg bg-[#2a1220] hover:bg-[#3f192f] text-[#fda4af] cursor-pointer transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-[#0c0817] border border-dashed border-[#7c3aed]/35 text-center text-[11px] text-[#9c90b8]">
                      اختر ظلاً من القائمة أدناه لتعيينه في هذا الموقع
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Player Shadows List */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="font-extrabold text-[#f3e8ff]">
                ظلالك المتاحة ({shadows.length})
              </span>
              <span className="text-[11px] text-[#a79bc2]">
                انقر على أي ظل لتعيينه في خانة الحارس {activeSlot + 1}
              </span>
            </div>

            {shadows.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#140e24] border border-[#7c3aed]/25 text-center flex flex-col items-center gap-2">
                <Ghost className="w-9 h-9 text-[#8b5cf6]" />
                <p className="text-xs font-bold text-[#e9d5ff]">
                  لا تملك ظلالاً في جيشك بعد
                </p>
                <p className="text-[11px] text-[#9c90b8] max-w-sm">
                  يمكنك استخراج الظلال من الأعداء المهزومين بالضغط على F أو شراء الظلال مباشرة من ركن الظلال في المتجر.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {shadows.map((shadow) => {
                  const inSlot0 = slot0 === shadow.id;
                  const inSlot1 = slot1 === shadow.id;
                  return (
                    <div
                      key={shadow.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all ${
                        inSlot0 || inSlot1
                          ? 'bg-[#1d1438] border-[#c084fc]'
                          : 'bg-[#140e24] border-[#7c3aed]/25'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg bg-[#0b0714] border border-[#7c3aed]/30 flex items-center justify-center shrink-0 overflow-hidden">
                          {!imgErrors[shadow.id] ? (
                            <img
                              src={getShadowImageUrl(
                                shadow.sourceEnemyId || shadow.id,
                                shadow.rank,
                                shadow.accentHex,
                              )}
                              alt={shadow.nameAr}
                              onError={() =>
                                setImgErrors((p) => ({ ...p, [shadow.id]: true }))
                              }
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Ghost className="w-6 h-6 text-[#a855f7]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {shadow.nameAr}
                          </div>
                          <div className="text-[10px] text-[#c4b5fd] font-mono-tabular">
                            رتبة {shadow.rank} · مستوى {shadow.level} · هجوم {shadow.attackPower}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => assignToSlot(shadow.id, 0)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                            inSlot0
                              ? 'bg-[#7e22ce] text-white'
                              : 'bg-[#21173b] hover:bg-[#2f2154] text-[#e9d5ff]'
                          }`}
                        >
                          حارس 1
                        </button>
                        <button
                          type="button"
                          onClick={() => assignToSlot(shadow.id, 1)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                            inSlot1
                              ? 'bg-[#7e22ce] text-white'
                              : 'bg-[#21173b] hover:bg-[#2f2154] text-[#e9d5ff]'
                          }`}
                        >
                          حارس 2
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <footer className="px-5 py-3 bg-[#150e28] border-t border-[#a855f7]/25 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white text-xs font-extrabold cursor-pointer transition-all"
          >
            تم والحفظ عند البوابة
          </button>
        </footer>
      </div>
    </div>
  );
};
