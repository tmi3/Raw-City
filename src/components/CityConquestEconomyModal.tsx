import React from 'react';
import { ArrowUpCircle, Coins, Crown, Hammer, Lock, Mountain, Trees, Users, X } from 'lucide-react';
import { CityConquestHudSnapshot, CityConquestTaxRate } from '../types/game';
import { PALACE_UPGRADE_TIERS, TAX_RATE_CONFIG } from '../world/cityConquestData';

interface CityConquestEconomyModalProps {
  conquest: CityConquestHudSnapshot;
  onSetTaxRate: (rate: CityConquestTaxRate) => void;
  onCollectTreasury: () => void;
  onUpgradePalace: () => void;
  onClose: () => void;
}

export const CityConquestEconomyModal: React.FC<CityConquestEconomyModalProps> = ({
  conquest,
  onSetTaxRate,
  onCollectTreasury,
  onUpgradePalace,
  onClose,
}) => {
  const currentTier = PALACE_UPGRADE_TIERS[conquest.palaceLevel];
  const nextLevel = conquest.palaceLevel < 3 ? ((conquest.palaceLevel + 1) as 2 | 3) : null;
  const nextTier = nextLevel ? PALACE_UPGRADE_TIERS[nextLevel] : null;
  const canAffordUpgrade =
    nextTier !== null &&
    conquest.conquered &&
    conquest.treasuryGold >= nextTier.goldCost &&
    conquest.wood >= nextTier.woodCost &&
    conquest.stone >= nextTier.stoneCost;

  return (
    <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0b0907]/90">
      <div className="w-full max-w-3xl bg-[#16120e] border border-[#f59e0b]/35 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f5f0e8]/10 bg-[#1d1710]">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-[#fbbf24]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5f0e8]">
                اقتصاد المدينة وتطوير القصر الملكي
              </h2>
              <p className="text-xs text-[#b8ae9e]">
                {currentTier.titleAr} · {conquest.conquered ? 'تحت حكمك الملكي' : 'مُقفلة قبل هزيمة الملك'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق إدارة الاقتصاد"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#b8ae9e] hover:text-[#f5f0e8] hover:bg-[#2a2117] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {!conquest.conquered && (
            <div className="p-4 rounded-lg bg-[#2a1215] border border-[#f43f5e]/40 flex items-center gap-3">
              <Lock className="w-6 h-6 text-[#fda4af] shrink-0" />
              <div className="text-xs text-[#ffe4e6]">
                اهزم <strong>الملك أوريليوس الأول</strong> أولاً لتفتح خزينة المدينة وضرائب السكان وتبدأ إنتاج الذهب والخشب والحجر وتطوير القصر.
              </div>
            </div>
          )}

          {/* Resources Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-lg bg-[#1d1710] border border-[#f59e0b]/30">
              <div className="flex items-center gap-1.5 text-xs text-[#fde68a] font-bold">
                <Coins className="w-4 h-4 text-[#fbbf24]" /> الذهب (الخزينة)
              </div>
              <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                {conquest.treasuryGold.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] font-mono-tabular text-[#fbbf24]">
                +{conquest.goldPerMin.toLocaleString('en-US')}/دقيقة
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#171d14] border border-[#84cc16]/30">
              <div className="flex items-center gap-1.5 text-xs text-[#bef264] font-bold">
                <Trees className="w-4 h-4 text-[#84cc16]" /> الخشب الملكي
              </div>
              <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                {conquest.wood.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] font-mono-tabular text-[#a3e635]">
                +{conquest.woodPerMin}/دقيقة
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#191b1f] border border-[#94a3b8]/30">
              <div className="flex items-center gap-1.5 text-xs text-[#e2e8f0] font-bold">
                <Mountain className="w-4 h-4 text-[#94a3b8]" /> الحجر المصقول
              </div>
              <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                {conquest.stone.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] font-mono-tabular text-[#cbd5e1]">
                +{conquest.stonePerMin}/دقيقة
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#181722] border border-[#38bdf8]/30">
              <div className="flex items-center gap-1.5 text-xs text-[#bae6fd] font-bold">
                <Users className="w-4 h-4 text-[#38bdf8]" /> السكان
              </div>
              <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                {conquest.population.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] text-[#7dd3fc]">دافعو الضرائب</div>
            </div>
          </div>

          {/* Collect Treasury Gold + Tax Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-[#1b1611] border border-[#f5f0e8]/10 flex flex-col gap-2">
              <span className="text-xs font-bold text-[#fde68a]">سياسة ضرائب السكان</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'normal', 'high'] as CityConquestTaxRate[]).map((rate) => (
                  <button
                    key={rate}
                    disabled={!conquest.conquered}
                    onClick={() => onSetTaxRate(rate)}
                    className={`min-h-[42px] px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-45 ${
                      conquest.taxRate === rate
                        ? 'bg-[#78350f] border-[#fbbf24] text-[#fef3c7]'
                        : 'bg-[#14110e] border-[#f5f0e8]/10 text-[#cbd5e1]'
                    }`}
                  >
                    {TAX_RATE_CONFIG[rate].labelAr}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#9e9484]">{TAX_RATE_CONFIG[conquest.taxRate].noteAr}</p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#1b1611] border border-[#f5f0e8]/10 flex flex-col justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#fde68a]">تحصيل عوائد الخزينة</span>
                <p className="text-[11px] text-[#9e9484] mt-0.5">
                  انقل ذهب الخزينة إلى رصيد عملاتك الشخصية للشراء أو الترقية في RAW CITY
                </p>
              </div>
              <button
                disabled={!conquest.conquered || conquest.treasuryGold <= 0}
                onClick={onCollectTreasury}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] disabled:opacity-45 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
              >
                <Coins className="w-4 h-4" />
                <span>تحصيل {conquest.treasuryGold.toLocaleString('en-US')} عملة إلى رصيدك</span>
              </button>
            </div>
          </div>

          {/* Palace Upgrade Panel */}
          <div className="p-4 rounded-lg bg-[#1a1510] border border-[#fbbf24]/30 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Hammer className="w-4 h-4 text-[#fbbf24]" />
                <span className="text-sm font-bold text-[#f5f0e8]">تطوير وتوسعة القصر الملكي</span>
              </div>
              <span className="text-xs font-bold text-[#fbbf24]">المستوى {conquest.palaceLevel} / 3</span>
            </div>

            {nextTier ? (
              <>
                <div className="text-xs text-[#fde68a] font-bold">{nextTier.titleAr}</div>
                <p className="text-xs text-[#b8ae9e]">{nextTier.subtitleAr}</p>
                <ul className="text-xs text-[#e2e8f0] space-y-1 list-disc list-inside">
                  {nextTier.perksAr.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f5f0e8]/10">
                  <div className="flex items-center gap-3 text-xs font-mono-tabular">
                    <span className={conquest.treasuryGold >= nextTier.goldCost ? 'text-[#fbbf24]' : 'text-[#fda4af]'}>
                      {nextTier.goldCost.toLocaleString('en-US')} ذهب
                    </span>
                    <span className={conquest.wood >= nextTier.woodCost ? 'text-[#a3e635]' : 'text-[#fda4af]'}>
                      {nextTier.woodCost} خشب
                    </span>
                    <span className={conquest.stone >= nextTier.stoneCost ? 'text-[#cbd5e1]' : 'text-[#fda4af]'}>
                      {nextTier.stoneCost} حجر
                    </span>
                  </div>
                  <button
                    disabled={!canAffordUpgrade}
                    onClick={onUpgradePalace}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-gradient-to-l from-[#d97706] to-[#b45309] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>توسعة وترقية القصر</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-xs text-[#6ee7b7] font-bold">
                وصل قصرك الملكي إلى المستوى الإمبراطوري الأقصى (3/3) — جميع الأجنحة والمسلات مفتوحة بالكامل!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
