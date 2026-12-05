import React, { useMemo, useState } from 'react';
import { Heart, Package, Snowflake, Thermometer, Utensils, X } from 'lucide-react';
import { getItemImageUrl } from '../systems/itemThumbnails';
import { GameItem } from '../types/game';
import { JASMINE_TEA_ID, QAMAR_DRINK_ID } from '../world/items';

interface FridgeModalProps {
  hp: number;
  maxHp: number;
  inventory: GameItem[];
  onEatFromFridge: (itemId: string) => void;
  onClose: () => void;
}

const DRINK_IDS = new Set<string>([JASMINE_TEA_ID, QAMAR_DRINK_ID]);

export const FridgeModal: React.FC<FridgeModalProps> = ({
  hp,
  maxHp,
  inventory,
  onEatFromFridge,
  onClose,
}) => {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const foodItems = useMemo(
    () =>
      inventory.filter(
        (item) =>
          item.quantity > 0 &&
          (item.category === 'food' ||
            item.id === 'jasmine-tonic' ||
            (item.stats.healHp ?? 0) > 0),
      ),
    [inventory],
  );

  const drinks = useMemo(
    () =>
      foodItems.filter(
        (item) => DRINK_IDS.has(item.id) || item.id === 'jasmine-tonic',
      ),
    [foodItems],
  );

  const meals = useMemo(
    () =>
      foodItems.filter(
        (item) => !DRINK_IDS.has(item.id) && item.id !== 'jasmine-tonic',
      ),
    [foodItems],
  );

  const totalCount = useMemo(
    () => foodItems.reduce((sum, item) => sum + item.quantity, 0),
    [foodItems],
  );

  const handleEat = (itemId: string) => {
    onEatFromFridge(itemId);
    onClose();
  };

  return (
    <div
      dir="rtl"
      data-testid="fridge-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#05080f]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-gradient-to-b from-[#0f1d2e] via-[#0b1624] to-[#08101b] border-2 border-[#38bdf8]/45 shadow-[0_24px_70px_rgba(14,165,233,0.22)] overflow-hidden flex flex-col">
        {/* Smart Fridge Top Header */}
        <header className="px-5 py-3.5 bg-[#0c1a2a] border-b border-[#38bdf8]/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0e2d47] border border-[#38bdf8]/55 flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.28)] shrink-0">
              <Snowflake className="w-5 h-5 text-[#7dd3fc]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#f0f9ff] truncate">
                براد قصر الماستر الذكي
              </h2>
              <p className="text-[11px] text-[#7dd3fc]/85 truncate">
                يحتوي على جميع الأطعمة والمشروبات التي اشتريتها · تناول بيدك مباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#092033] border border-[#38bdf8]/30 text-xs font-mono-tabular text-[#bae6fd]">
              <Thermometer className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>4°C</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#10241e] border border-[#34d399]/35 text-xs font-mono-tabular font-bold text-[#6ee7b7]">
              <Heart className="w-3.5 h-3.5 fill-[#34d399]" />
              <span>
                {hp}/{maxHp}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق البراد"
              className="w-9 h-9 rounded-lg bg-[#13263c] hover:bg-[#1b3552] border border-[#38bdf8]/30 text-[#bae6fd] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Illuminated Chilled Interior Shelves */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.12),transparent_65%)]">
          {foodItems.length === 0 ? (
            <div className="min-h-[260px] rounded-xl border border-[#38bdf8]/20 bg-[#0a1624]/80 flex flex-col items-center justify-center text-center p-6 gap-3">
              <Utensils className="w-11 h-11 text-[#38bdf8]/70" />
              <h3 className="text-sm sm:text-base font-bold text-[#e0f2fe]">
                البراد فارغ حالياً
              </h3>
              <p className="text-xs text-[#94a3b8] max-w-sm leading-relaxed">
                اذهب إلى قسم الطعام والمشروبات في المتجر واشترِ ما تحب، وستظهر الأطعمة هنا داخل البراد وتستطيع تناولها بيدك متى شئت.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-[#bae6fd] px-1">
                <span className="font-bold">الأطعمة المحفوظة داخل البراد: {totalCount} قطعة</span>
                <span className="text-[11px] text-[#7dd3fc]">اختر وجبة لتناولها بيدك الآن</span>
              </div>

              {meals.length > 0 && (
                <section className="rounded-xl bg-[#0b1827]/90 border border-[#38bdf8]/25 p-3.5 flex flex-col gap-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#38bdf8]/15 pb-2">
                    <span className="text-xs font-extrabold text-[#e0f2fe]">
                      رف الوجبات والحلويات الطازجة
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#7dd3fc]">
                      {meals.reduce((s, i) => s + i.quantity, 0)} قطعة
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {meals.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#102236] border border-[#38bdf8]/25 p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-12 h-12 rounded-lg bg-[#081320] border border-[#38bdf8]/20 flex items-center justify-center shrink-0 overflow-hidden p-1">
                            {!imgErrors[item.id] ? (
                              <img
                                src={getItemImageUrl(item.id)}
                                alt={item.nameAr}
                                onError={() =>
                                  setImgErrors((p) => ({ ...p, [item.id]: true }))
                                }
                                className="w-full h-full object-contain rounded"
                              />
                            ) : (
                              <Package className="w-6 h-6 text-[#38bdf8]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-extrabold text-[#f0f9ff] truncate">
                              {item.nameAr}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] mt-0.5">
                              <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                +{item.stats.healHp ?? 25} صحة
                              </span>
                              <span className="font-mono-tabular text-[#bae6fd]">
                                ×{item.quantity}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEat(item.id)}
                          className="w-full py-2 px-3 rounded-lg bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] hover:from-[#0ea5e9] hover:to-[#38bdf8] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          <span>تناول بيدك الآن</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {drinks.length > 0 && (
                <section className="rounded-xl bg-[#0b1827]/90 border border-[#38bdf8]/25 p-3.5 flex flex-col gap-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#38bdf8]/15 pb-2">
                    <span className="text-xs font-extrabold text-[#e0f2fe]">
                      باب التبريد · المشروبات والعصائر
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#7dd3fc]">
                      {drinks.reduce((s, i) => s + i.quantity, 0)} عبوة
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {drinks.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#102236] border border-[#38bdf8]/25 p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-12 h-12 rounded-lg bg-[#081320] border border-[#38bdf8]/20 flex items-center justify-center shrink-0 overflow-hidden p-1">
                            {!imgErrors[item.id] ? (
                              <img
                                src={getItemImageUrl(item.id)}
                                alt={item.nameAr}
                                onError={() =>
                                  setImgErrors((p) => ({ ...p, [item.id]: true }))
                                }
                                className="w-full h-full object-contain rounded"
                              />
                            ) : (
                              <Package className="w-6 h-6 text-[#38bdf8]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-extrabold text-[#f0f9ff] truncate">
                              {item.nameAr}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] mt-0.5">
                              <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                +{item.stats.healHp ?? 25} صحة
                              </span>
                              <span className="font-mono-tabular text-[#bae6fd]">
                                ×{item.quantity}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEat(item.id)}
                          className="w-full py-2 px-3 rounded-lg bg-gradient-to-l from-[#0d9488] to-[#14b8a6] hover:from-[#14b8a6] hover:to-[#2dd4bf] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          <span>شرب بيدك الآن</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
