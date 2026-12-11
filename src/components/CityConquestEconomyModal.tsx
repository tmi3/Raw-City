import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Building2,
  CheckCircle2,
  Coins,
  Crown,
  Hammer,
  Home,
  Lock,
  Mountain,
  Move,
  Shield,
  Skull,
  Store,
  Trees,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  CityConquestHouseSubtype,
  CityConquestHudSnapshot,
  CityConquestShopSubtype,
  CityConquestTaxRate,
  CityConquestWallTier,
} from '../types/game';
import {
  CITY_EDITOR_UNLOCK_COST,
  HOUSE_BUILDING_LIST,
  PALACE_UPGRADE_TIERS,
  SHOP_BUILDING_LIST,
  TAX_RATE_CONFIG,
  WALL_TIER_ORDER,
  WALL_TIER_SPECS,
} from '../world/cityConquestData';
import { WallPreview3D } from './WallPreview3D';

export type CityAdminTab = 'economy' | 'shop' | 'council';
type ShopSubTab = 'walls' | 'houses' | 'shops';

interface CityConquestEconomyModalProps {
  conquest: CityConquestHudSnapshot;
  playerCoins: number;
  isOwner?: boolean;
  initialTab?: CityAdminTab;
  onSetTaxRate: (rate: CityConquestTaxRate) => void;
  onCollectTreasury: () => void;
  onUpgradePalace: () => void;
  onBuyWallTier: (tier: CityConquestWallTier) => void;
  onBuyHouse: (subtype: CityConquestHouseSubtype) => void;
  onBuyShop: (subtype: CityConquestShopSubtype) => void;
  onUnlockCityEditor: () => void;
  onStartCityEditor: (buildingId?: string) => void;
  onClose: () => void;
}

export const CityConquestEconomyModal: React.FC<CityConquestEconomyModalProps> = ({
  conquest,
  playerCoins,
  isOwner = false,
  initialTab = 'economy',
  onSetTaxRate,
  onCollectTreasury,
  onUpgradePalace,
  onBuyWallTier,
  onBuyHouse,
  onBuyShop,
  onUnlockCityEditor,
  onStartCityEditor,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CityAdminTab>(initialTab);
  const [shopTab, setShopTab] = useState<ShopSubTab>('walls');
  const [previewWallTier, setPreviewWallTier] = useState<CityConquestWallTier>(
    conquest.wallTier !== 'none' ? conquest.wallTier : 'stone',
  );

  const currentTier = PALACE_UPGRADE_TIERS[conquest.palaceLevel];
  const nextLevel = conquest.palaceLevel < 3 ? ((conquest.palaceLevel + 1) as 2 | 3) : null;
  const nextTier = nextLevel ? PALACE_UPGRADE_TIERS[nextLevel] : null;
  const canAffordUpgrade =
    nextTier !== null &&
    (IS_DEVELOPER_TEST_MODE ||
      (conquest.conquered &&
        conquest.treasuryGold >= nextTier.goldCost &&
        conquest.wood >= nextTier.woodCost &&
        conquest.stone >= nextTier.stoneCost));

  const canPay = (cost: number) => isOwner || IS_DEVELOPER_TEST_MODE || playerCoins >= cost;
  const previewSpec = WALL_TIER_SPECS[previewWallTier];

  return (
    <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#0b0907]/95">
      <div className="w-full max-w-4xl bg-[#16120e] border border-[#f59e0b]/35 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[93vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#f5f0e8]/10 bg-[#1d1710]">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-[#fbbf24] shrink-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#f5f0e8]">
                إدارة مدينة الغزو والخزينة · CITY ADMINISTRATION
              </h2>
              <p className="text-[11px] sm:text-xs text-[#b8ae9e]">
                {currentTier.titleAr} · رصيدك الشخصي:{' '}
                <span className="font-mono-tabular font-bold text-[#fbbf24]">
                  {playerCoins.toLocaleString('en-US')}
                </span>{' '}
                عملة
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="إغلاق إدارة المدينة"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#b8ae9e] hover:text-[#f5f0e8] hover:bg-[#2a2117] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 3-Tab Bar */}
        <div className="grid grid-cols-3 border-b border-[#f5f0e8]/10 bg-[#130f0b]">
          <button
            onClick={() => setActiveTab('economy')}
            className={`min-h-[44px] px-2 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'economy'
                ? 'border-[#fbbf24] text-[#fef3c7] bg-[#1d1710]'
                : 'border-transparent text-[#9e9484] hover:text-[#e2e8f0]'
            }`}
          >
            <Coins className="w-4 h-4 shrink-0" />
            <span>اقتصاد المدينة</span>
          </button>

          <button
            onClick={() => setActiveTab('shop')}
            className={`min-h-[44px] px-2 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'shop'
                ? 'border-[#10b981] text-[#d1fae5] bg-[#121c18]'
                : 'border-transparent text-[#9e9484] hover:text-[#e2e8f0]'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>متجر إدارة المدينة</span>
          </button>

          <button
            onClick={() => setActiveTab('council')}
            className={`min-h-[44px] px-2 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'council'
                ? 'border-[#38bdf8] text-[#e0f2fe] bg-[#111920]'
                : 'border-transparent text-[#9e9484] hover:text-[#e2e8f0]'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>مجلس المدينة · Editor</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {activeTab === 'economy' && (
            <>
              {!conquest.conquered && (
                <div className="p-3.5 rounded-lg bg-[#2a1215] border border-[#f43f5e]/40 flex items-center gap-3">
                  <Lock className="w-5 h-5 text-[#fda4af] shrink-0" />
                  <div className="text-xs text-[#ffe4e6]">
                    اهزم <strong>الملك أوريليوس الأول (200,000,000 HP)</strong> لتفتح خزينة القصر وضرائب السكان وتطوير القصر. يمكنك شراء الأسوار والبيوت والمتاجر من تبويب «متجر إدارة المدينة» في أي وقت!
                  </div>
                </div>
              )}

              {/* Live Economy Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg bg-[#1d1710] border border-[#f59e0b]/30">
                  <div className="flex items-center gap-1.5 text-xs text-[#fde68a] font-bold">
                    <Coins className="w-4 h-4 text-[#fbbf24]" /> خزينة القصر
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                    {conquest.treasuryGold.toLocaleString('en-US')}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#fbbf24]">
                    صافي {conquest.goldPerMin >= 0 ? '+' : ''}
                    {conquest.goldPerMin.toLocaleString('en-US')}/د
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#121c18] border border-[#10b981]/30">
                  <div className="flex items-center gap-1.5 text-xs text-[#a7f3d0] font-bold">
                    <Store className="w-4 h-4 text-[#10b981]" /> الدخل والمصروفات
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-[#34d399] mt-1">
                    دخل: +{conquest.incomePerMin.toLocaleString('en-US')}/د
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#fda4af]">
                    مصروف: -{conquest.expensesPerMin.toLocaleString('en-US')}/د
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#141a24] border border-[#38bdf8]/30">
                  <div className="flex items-center gap-1.5 text-xs text-[#bae6fd] font-bold">
                    <Users className="w-4 h-4 text-[#38bdf8]" /> السكان الفعليون
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-white mt-1">
                    {conquest.population.toLocaleString('en-US')} / {conquest.maxPopulation.toLocaleString('en-US')}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#fda4af] flex items-center gap-1">
                    <Skull className="w-3 h-3" /> الوفيات: {conquest.citizenDeaths.toLocaleString('en-US')}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#191b1f] border border-[#94a3b8]/30">
                  <div className="flex items-center gap-1.5 text-xs text-[#e2e8f0] font-bold">
                    <Shield className="w-4 h-4 text-[#fbbf24]" /> الأسوار والممتلكات
                  </div>
                  <div className="text-sm font-bold text-white mt-1 truncate">
                    {WALL_TIER_SPECS[conquest.wallTier].nameAr}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#cbd5e1]">
                    دفاع {conquest.wallDefenseRating} · مباني: {conquest.purchasedBuildings.length}
                  </div>
                </div>
              </div>

              {/* Revenue Sources Breakdown + Wood/Stone */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-[#191510] border border-[#f5f0e8]/10 flex items-center justify-between">
                  <span className="text-[#b8ae9e]">عوائد المتاجر:</span>
                  <span className="font-mono-tabular font-bold text-[#34d399]">
                    +{conquest.shopProfitsPerMin.toLocaleString('en-US')}/دقيقة
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#191510] border border-[#f5f0e8]/10 flex items-center justify-between">
                  <span className="text-[#b8ae9e]">ضرائب السكان والبيوت:</span>
                  <span className="font-mono-tabular font-bold text-[#fbbf24]">
                    +{conquest.taxesPerMin.toLocaleString('en-US')}/دقيقة
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#191510] border border-[#f5f0e8]/10 flex items-center justify-between">
                  <span className="text-[#b8ae9e] flex items-center gap-1">
                    <Trees className="w-3.5 h-3.5 text-[#84cc16]" /> خشب / <Mountain className="w-3.5 h-3.5 text-[#94a3b8]" /> حجر:
                  </span>
                  <span className="font-mono-tabular font-bold text-[#e2e8f0]">
                    {conquest.wood.toLocaleString('en-US')} / {conquest.stone.toLocaleString('en-US')}
                  </span>
                </div>
              </div>

              {/* Tax Rate & Collect Treasury */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-[#1b1611] border border-[#f5f0e8]/10 flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#fde68a]">سياسة ضرائب السكان</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(['low', 'normal', 'high', 'extreme_200'] as CityConquestTaxRate[]).map((rate) => (
                      <button
                        key={rate}
                        disabled={!conquest.conquered}
                        onClick={() => onSetTaxRate(rate)}
                        className={`min-h-[42px] px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-45 ${
                          conquest.taxRate === rate
                            ? rate === 'extreme_200'
                              ? 'bg-[#7f1d1d] border-[#ef4444] text-[#fecaca]'
                              : 'bg-[#78350f] border-[#fbbf24] text-[#fef3c7]'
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
                      انقل ذهب الخزينة إلى رصيد عملاتك لشراء الأسوار والمنازل والمتاجر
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

              {/* Palace Upgrade */}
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
            </>
          )}

          {activeTab === 'shop' && (
            <>
              {/* Shop Category Sub-Tabs */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setShopTab('walls')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    shopTab === 'walls'
                      ? 'bg-[#78350f] border-[#fbbf24] text-[#fef3c7]'
                      : 'bg-[#191510] border-[#f5f0e8]/10 text-[#cbd5e1]'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>الأسوار الدفاعية (4)</span>
                </button>
                <button
                  onClick={() => setShopTab('houses')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    shopTab === 'houses'
                      ? 'bg-[#065f46] border-[#34d399] text-white'
                      : 'bg-[#191510] border-[#f5f0e8]/10 text-[#cbd5e1]'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span>البيوت السكنية (4)</span>
                </button>
                <button
                  onClick={() => setShopTab('shops')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    shopTab === 'shops'
                      ? 'bg-[#1e3a8a] border-[#60a5fa] text-white'
                      : 'bg-[#191510] border-[#f5f0e8]/10 text-[#cbd5e1]'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>المتاجر التجارية (10)</span>
                </button>
              </div>

              {shopTab === 'walls' && (
                <div className="flex flex-col gap-3">
                  {/* Live 3D Wall Inspection Studio */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-[#191510] border border-[#fbbf24]/25">
                    <div className="md:col-span-6">
                      <WallPreview3D tier={previewWallTier} className="w-full h-48 sm:h-56" />
                    </div>
                    <div className="md:col-span-6 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-[#fef3c7]">
                            معاينة 3D: {previewSpec.nameAr}
                          </h3>
                          {conquest.wallTier === previewWallTier && (
                            <span className="px-2 py-0.5 rounded bg-[#065f46] text-[#d1fae5] text-[11px] font-bold">
                              مُفعّل حالياً
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#b8ae9e] mt-1">{previewSpec.descriptionAr}</p>
                        <p className="text-[11px] text-[#7dd3fc] mt-1">
                          تُطبَّق تلقائياً على أسوار وبوابات وأبراج المملكتين (KIRO CITY وCITY CONQUEST) مع مدافع أبراج آلية ودرع حماية!
                        </p>
                        <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                          <div className="p-2 rounded bg-[#120e0a] border border-[#f5f0e8]/10">
                            <div className="text-[10px] text-[#9e9484]">الدفاع</div>
                            <div className="text-xs font-bold font-mono-tabular text-[#38bdf8]">
                              {previewSpec.defenseRating}
                            </div>
                          </div>
                          <div className="p-2 rounded bg-[#120e0a] border border-[#f5f0e8]/10">
                            <div className="text-[10px] text-[#9e9484]">المتانة</div>
                            <div className="text-xs font-bold font-mono-tabular text-[#34d399]">
                              {previewSpec.durability.toLocaleString('en-US')}
                            </div>
                          </div>
                          <div className="p-2 rounded bg-[#120e0a] border border-[#f5f0e8]/10">
                            <div className="text-[10px] text-[#9e9484]">الصيانة/د</div>
                            <div className="text-xs font-bold font-mono-tabular text-[#fda4af]">
                              -{previewSpec.upkeepPerMin}
                            </div>
                          </div>
                        </div>
                      </div>

                      {previewWallTier !== 'none' && (
                        <button
                          disabled={
                            conquest.wallTier === previewWallTier ||
                            (!conquest.ownedWallTiers.includes(previewWallTier) &&
                              !canPay(previewSpec.price))
                          }
                          onClick={() => onBuyWallTier(previewWallTier)}
                          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] disabled:opacity-45 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {conquest.wallTier === previewWallTier
                            ? 'السور مُجهّز على المملكتين'
                            : conquest.ownedWallTiers.includes(previewWallTier)
                              ? `تجهيز ${previewSpec.nameAr} (مملوك)`
                              : `شراء وتشييد · ${previewSpec.price.toLocaleString('en-US')} عملة`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4 Defensive Wall Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {WALL_TIER_ORDER.map((tier) => {
                      const sp = WALL_TIER_SPECS[tier];
                      const owned = conquest.ownedWallTiers.includes(tier);
                      const equipped = conquest.wallTier === tier;
                      const selected = previewWallTier === tier;
                      return (
                        <div
                          key={tier}
                          onClick={() => setPreviewWallTier(tier)}
                          className={`p-3 rounded-lg border cursor-pointer flex flex-col justify-between gap-2 ${
                            selected
                              ? 'bg-[#221a12] border-[#fbbf24]'
                              : 'bg-[#191410] border-[#f5f0e8]/10 hover:border-[#f5f0e8]/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#f5f0e8]">{sp.nameAr}</span>
                            <span className="text-xs font-bold font-mono-tabular text-[#fbbf24]">
                              {owned ? 'مملوك' : `${sp.price.toLocaleString('en-US')} عملة`}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#b8ae9e]">{sp.descriptionAr}</p>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] font-mono-tabular text-[#7dd3fc]">
                              دفاع +{sp.defenseRating} · متانة {sp.durability.toLocaleString('en-US')}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewWallTier(tier);
                                onBuyWallTier(tier);
                              }}
                              disabled={equipped || (!owned && !canPay(sp.price))}
                              className="min-h-[38px] px-3 rounded-md bg-[#78350f] hover:bg-[#92400e] disabled:opacity-45 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              {equipped ? 'مُفعّل' : owned ? 'تجهيز' : 'شراء'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {shopTab === 'houses' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {HOUSE_BUILDING_LIST.map((h) => {
                    const ownedCount = conquest.purchasedBuildings.filter(
                      (b) => b.kind === 'house' && b.subtype === h.subtype,
                    ).length;
                    const affordable = canPay(h.price);
                    return (
                      <div
                        key={h.subtype}
                        className="p-3.5 rounded-xl bg-[#181512] border border-[#10b981]/25 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Home className="w-4 h-4 text-[#34d399]" />
                              <span className="text-sm font-bold text-[#f5f0e8]">{h.nameAr}</span>
                            </div>
                            <span className="text-[11px] font-mono-tabular text-[#a7f3d0]">
                              مملوك: {ownedCount}
                            </span>
                          </div>
                          <p className="text-xs text-[#b8ae9e] mt-1.5">{h.descriptionAr}</p>
                          <div className="grid grid-cols-3 gap-1.5 mt-2.5 text-[11px] font-mono-tabular">
                            <div className="p-1.5 rounded bg-[#121614] text-[#34d399]">
                              +{h.populationGain} سكان
                            </div>
                            <div className="p-1.5 rounded bg-[#121614] text-[#fbbf24]">
                              +{h.taxBonusPerMin} ضريبة/د
                            </div>
                            <div className="p-1.5 rounded bg-[#121614] text-[#fda4af]">
                              صيانة -{h.upkeepPerMin}
                            </div>
                          </div>
                        </div>

                        <button
                          disabled={!affordable}
                          onClick={() => onBuyHouse(h.subtype)}
                          className="min-h-[44px] px-4 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-45 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <Coins className="w-4 h-4" />
                          <span>شراء وبناء تلقائي · {h.price.toLocaleString('en-US')} عملة</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {shopTab === 'shops' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SHOP_BUILDING_LIST.map((s) => {
                    const ownedCount = conquest.purchasedBuildings.filter(
                      (b) => b.kind === 'shop' && b.subtype === s.subtype,
                    ).length;
                    const affordable = canPay(s.price);
                    return (
                      <div
                        key={s.subtype}
                        className="p-3.5 rounded-xl bg-[#181512] border border-[#60a5fa]/25 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Store className="w-4 h-4 text-[#60a5fa]" />
                              <span className="text-sm font-bold text-[#f5f0e8]">{s.nameAr}</span>
                            </div>
                            <span className="text-[11px] font-mono-tabular text-[#bae6fd]">
                              مفتوح: {ownedCount}
                            </span>
                          </div>
                          <p className="text-xs text-[#b8ae9e] mt-1.5">{s.descriptionAr}</p>
                          <div className="grid grid-cols-3 gap-1.5 mt-2.5 text-[11px] font-mono-tabular">
                            <div className="p-1.5 rounded bg-[#12151a] text-[#34d399]">
                              دخل +{s.incomePerMin.toLocaleString('en-US')}/د
                            </div>
                            <div className="p-1.5 rounded bg-[#12151a] text-[#fda4af]">
                              تشغيل -{s.upkeepPerMin}
                            </div>
                            <div className="p-1.5 rounded bg-[#12151a] text-[#cbd5e1]">
                              {s.width}×{s.depth}م
                            </div>
                          </div>
                        </div>

                        <button
                          disabled={!affordable}
                          onClick={() => onBuyShop(s.subtype)}
                          className="min-h-[44px] px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-45 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <Coins className="w-4 h-4" />
                          <span>شراء وبناء تلقائي · {s.price.toLocaleString('en-US')} عملة</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'council' && (
            <div className="flex flex-col gap-4">
              {/* Unlock CITY EDITOR Card */}
              <div className="p-4 rounded-xl bg-[#141a22] border border-[#38bdf8]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    {conquest.cityEditorUnlocked ? (
                      <Unlock className="w-5 h-5 text-[#34d399]" />
                    ) : (
                      <Lock className="w-5 h-5 text-[#fbbf24]" />
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-[#f5f0e8]">
                      مجلس المدينة · محرر المدينة المباشر (CITY EDITOR)
                    </h3>
                  </div>
                  <p className="text-xs text-[#cbd5e1]">
                    افتح أداة التخطيط المعماري لتحريك وتدوير البيوت والمتاجر التي اشتريتها مباشرة داخل العالم 3D بالمعاينة الخضراء/الحمراء دون أي تكلفة نقل إضافية.
                  </p>
                  <p className="text-[11px] text-[#94a3b8]">
                    المباني الأصلية والطرق والأسوار والقصر محمية ولا يمكن تعديلها أو حذفها.
                  </p>
                </div>

                {!conquest.cityEditorUnlocked ? (
                  <button
                    disabled={!canPay(CITY_EDITOR_UNLOCK_COST)}
                    onClick={onUnlockCityEditor}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-45 text-white text-xs font-bold cursor-pointer shrink-0 flex items-center gap-2 whitespace-nowrap"
                  >
                    <Coins className="w-4 h-4" />
                    <span>فتح CITY EDITOR · {CITY_EDITOR_UNLOCK_COST.toLocaleString('en-US')} عملة</span>
                  </button>
                ) : (
                  <button
                    disabled={!conquest.inCityConquest || conquest.purchasedBuildings.length === 0}
                    onClick={() => {
                      onStartCityEditor();
                      onClose();
                    }}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-45 text-white text-xs font-bold cursor-pointer shrink-0 flex items-center gap-2 whitespace-nowrap"
                  >
                    <Move className="w-4 h-4" />
                    <span>بدء التحرير في العالم 3D</span>
                  </button>
                )}
              </div>

              {/* Owned Buildings List */}
              <div className="p-4 rounded-xl bg-[#181410] border border-[#f5f0e8]/10 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#fde68a]">
                    الممتلكات التي قمت بشرائها ({conquest.purchasedBuildings.length} / 48)
                  </span>
                  {conquest.cityEditorUnlocked && (
                    <span className="text-[11px] text-[#6ee7b7] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> التحريك مجاني 100%
                    </span>
                  )}
                </div>

                {conquest.purchasedBuildings.length === 0 ? (
                  <div className="p-4 rounded-lg bg-[#120f0c] border border-[#f5f0e8]/10 text-center text-xs text-[#9e9484]">
                    لم تشترِ أي بيوت أو متاجر في مدينة الغزو بعد. توجّه إلى «متجر إدارة المدينة» لشراء أول عقار!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                    {conquest.purchasedBuildings.map((b) => (
                      <div
                        key={b.id}
                        className="p-2.5 rounded-lg bg-[#120f0c] border border-[#f5f0e8]/10 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#f5f0e8]">{b.nameAr}</div>
                          <div className="text-[10px] font-mono-tabular text-[#9e9484]">
                            الموقع ({b.x.toFixed(0)}, {b.z.toFixed(0)}) · {b.kind === 'house' ? 'سكني' : 'تجاري'}
                          </div>
                        </div>
                        <button
                          disabled={!conquest.cityEditorUnlocked || !conquest.inCityConquest}
                          onClick={() => {
                            onStartCityEditor(b.id);
                            onClose();
                          }}
                          className="min-h-[38px] px-3 rounded-md bg-[#1e3a5f] hover:bg-[#1d4ed8] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <Move className="w-3.5 h-3.5" />
                          <span>نقل 3D</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
