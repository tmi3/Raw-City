import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Coins,
  Home,
  Landmark,
  ReceiptText,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  RawCityCitizenStatus,
  RawCityLedgerCategory,
  RawCityLifeHudSnapshot,
} from '../types/game';

interface CityManagementModalProps {
  life: RawCityLifeHudSnapshot;
  playerCoins: number;
  infiniteCoins?: boolean;
  militaryBudgetCoins?: number;
  onCollectTreasury: () => void;
  onWithdrawTreasury?: (amountOrAll: number | 'all') => void;
  onSetTaxRatePct?: (ratePct: number) => void;
  onBuildExtraHouse: () => void;
  onClose: () => void;
}

type DashboardTab = 'overview' | 'economy_tax' | 'families' | 'properties';
type LedgerFilter = 'all' | RawCityLedgerCategory;

function statusLabelAr(status: RawCityCitizenStatus): string {
  switch (status) {
    case 'awake_home':
      return 'يستعد للخروج';
    case 'commuting':
      return 'في طريقه للعمل';
    case 'working':
      return 'يعمل في مهنته';
    case 'shopping':
      return 'يتسوق من السوق';
    case 'playing':
      return 'يلعب في الساحة';
    case 'socializing':
      return 'يتفاعل مع الجيران';
    case 'returning_home':
      return 'عائد إلى البيت';
    case 'sleeping':
      return 'نائم في البيت';
    case 'fleeing':
      return 'يهرب نحو البيت';
    case 'sheltered':
      return 'محتمٍ داخل البيت';
  }
}

function statusTextColor(status: RawCityCitizenStatus): string {
  if (status === 'fleeing' || status === 'sheltered') return 'text-[#fda4af]';
  if (status === 'working' || status === 'shopping') return 'text-[#86efac]';
  if (status === 'playing') return 'text-[#7dd3fc]';
  if (status === 'sleeping' || status === 'returning_home') return 'text-[#cbd5e1]';
  return 'text-[#fde68a]';
}

function categoryLabelAr(cat: RawCityLedgerCategory): string {
  switch (cat) {
    case 'tax':
      return 'ضرائب';
    case 'shop_profit':
      return 'أرباح متاجر';
    case 'service_fee':
      return 'رسوم خدمات';
    case 'resource_prod':
      return 'إنتاج موارد';
    case 'wage':
      return 'أجور السكان';
    case 'trade':
      return 'تجارة';
    case 'growth':
      return 'نمو سكاني';
    case 'treasury_collect':
      return 'سحب خزينة';
    case 'investment':
      return 'بناء إسكان';
    case 'build_repair':
      return 'بناء وإصلاحات';
    case 'expense':
      return 'مصروفات';
  }
}

export const CityManagementModal: React.FC<CityManagementModalProps> = ({
  life,
  playerCoins,
  infiniteCoins = false,
  militaryBudgetCoins = 0,
  onCollectTreasury,
  onWithdrawTreasury,
  onSetTaxRatePct,
  onBuildExtraHouse,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [customTaxInput, setCustomTaxInput] = useState<number>(life.taxRatePct ?? 15);
  const [withdrawInput, setWithdrawInput] = useState<string>('500');

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return life.ledger.filter((entry) => {
      if (ledgerFilter !== 'all' && entry.category !== ledgerFilter) return false;
      if (!q) return true;
      return (
        entry.titleAr.toLowerCase().includes(q) ||
        entry.sourceAr.toLowerCase().includes(q)
      );
    });
  }, [life.ledger, ledgerFilter, searchQuery]);

  const citizenById = useMemo(
    () => new Map(life.citizens.map((c) => [c.id, c])),
    [life.citizens],
  );

  const canAffordHouse =
    life.canBuildExtraHouse && (infiniteCoins || playerCoins >= life.nextBuildHouseCost);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#0b0a08]/88"
    >
      <div className="w-full max-w-5xl bg-[#161310] border border-[#f5f0e8]/15 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#f5f0e8]/12 bg-[#1c1712]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#272017] border border-[#d4a359]/40 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-[#d4a359]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#f5f0e8] truncate">
                مكتب إدارة مدينة KIRO CITY
              </h2>
              <p className="text-[11px] sm:text-xs text-[#a89f8f] font-mono-tabular truncate">
                اليوم {life.cityDay} · {life.clockLabel} · {life.dailyPhaseAr}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق مكتب إدارة المدينة"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#b8ae9e] hover:text-[#f5f0e8] hover:bg-[#2a2219] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Emergency Alert Strip (Only shown during live emergency in KIRO CITY) */}
        {life.isEmergency && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#2b1216] border-b border-[#f43f5e]/40 flex items-center justify-between gap-2 text-xs text-[#ffe4e6]">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-[#fb7185] shrink-0" />
              <span>حالة طوارئ نشطة في KIRO CITY · {life.emergencyReasonAr}</span>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#fda4af] shrink-0">
              محتمون: {life.fleeingOrShelteredCount}/{life.populationCount}
            </span>
          </div>
        )}

        {/* Primary Tab Bar */}
        <div className="flex items-center gap-1 px-4 sm:px-6 pt-3 border-b border-[#f5f0e8]/10 bg-[#181410] overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'الإحصائيات وسجل الإيرادات' },
              { id: 'economy_tax', label: `مكتب الضرائب والاقتصاد (${life.taxRatePct}%)` },
              { id: 'families', label: `العائلات والسكان (${life.populationCount})` },
              { id: 'properties', label: `البيوت والمحلات (${life.totalHouses})` },
            ] as Array<{ id: DashboardTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#d4a359] text-[#fde68a]'
                    : 'border-transparent text-[#9e9484] hover:text-[#e6dfd3]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5">
          {activeTab === 'overview' && (
            <>
              {/* 6-Card Single-Elevation KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12">
                  <div className="flex items-center gap-1.5 text-xs text-[#b8ae9e]">
                    <Coins className="w-4 h-4 text-[#fbbf24]" />
                    <span>إجمالي الأموال التي جمعها السكان</span>
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[#f5f0e8] mt-1.5">
                    {life.citizensTotalMoneyCollected.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[11px] text-[#9e9484] mt-0.5 font-mono-tabular">
                    محافظ الأسر والأفراد النشطة
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12">
                  <div className="flex items-center gap-1.5 text-xs text-[#b8ae9e]">
                    <ReceiptText className="w-4 h-4 text-[#38bdf8]" />
                    <span>الضرائب · الأرباح · الدخل الإجمالي</span>
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[#f5f0e8] mt-1.5">
                    {life.totalCityIncome.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[11px] text-[#9e9484] mt-0.5 font-mono-tabular">
                    ضرائب {life.totalTaxesCollected.toLocaleString('en-US')} · أرباح {life.totalShopProfits.toLocaleString('en-US')}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12">
                  <div className="flex items-center gap-1.5 text-xs text-[#b8ae9e]">
                    <Users className="w-4 h-4 text-[#4ade80]" />
                    <span>عدد السكان</span>
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[#f5f0e8] mt-1.5">
                    {life.populationCount.toLocaleString('en-US')} مواطن
                  </div>
                  <div className="text-[11px] text-[#9e9484] mt-0.5 font-mono-tabular">
                    {life.familiesCount} عائلات · {life.adultsCount} بالغ · {life.childrenCount} طفل
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12">
                  <div className="flex items-center gap-1.5 text-xs text-[#b8ae9e]">
                    <Home className="w-4 h-4 text-[#d4a359]" />
                    <span>البيوت (المشغولة والفارغة)</span>
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[#f5f0e8] mt-1.5">
                    {life.totalHouses} بيتاً
                  </div>
                  <div className="text-[11px] text-[#9e9484] mt-0.5 font-mono-tabular">
                    مشغول {life.occupiedHouses} · فارغ {life.vacantHouses}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12">
                  <div className="flex items-center gap-1.5 text-xs text-[#b8ae9e]">
                    <TrendingUp className="w-4 h-4 text-[#34d399]" />
                    <span>نمو السكان والدخل</span>
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[#f5f0e8] mt-1.5">
                    +{life.incomeGrowthPct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-[#9e9484] mt-0.5 font-mono-tabular">
                    نمو السكان +{life.populationGrowthPct.toFixed(1)}% · موارد {life.commercialResources}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1c1813] border border-[#d4a359]/35 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between text-xs text-[#fde68a]">
                    <span>الخزينة الجاهزة للتحصيل</span>
                    <span className="font-mono-tabular font-bold">
                      {life.treasuryAvailable.toLocaleString('en-US')} د.س
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={life.treasuryAvailable <= 0}
                      onClick={onCollectTreasury}
                      className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#d4a359] hover:bg-[#dfb26c] disabled:opacity-40 text-[#14110d] text-xs font-bold cursor-pointer"
                    >
                      تحصيل الخزينة
                    </button>
                    <button
                      type="button"
                      disabled={!canAffordHouse}
                      onClick={onBuildExtraHouse}
                      className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#262019] hover:bg-[#332a20] disabled:opacity-40 border border-[#f5f0e8]/15 text-[#f5f0e8] text-xs font-bold cursor-pointer"
                    >
                      {life.canBuildExtraHouse
                        ? `بناء سكن (${life.nextBuildHouseCost.toLocaleString('en-US')})`
                        : 'الإسكان مكتمل'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Activity Strip (Plain Typographic Metadata) */}
              <div className="px-3.5 py-2.5 rounded-lg bg-[#191511] border border-[#f5f0e8]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b8ae9e]">
                <span className="font-mono-tabular">
                  يعمل الآن: <strong className="text-[#f5f0e8]">{life.workingCount}</strong> · يتسوق:{' '}
                  <strong className="text-[#f5f0e8]">{life.shoppingCount}</strong> · أطفال يلعبون:{' '}
                  <strong className="text-[#f5f0e8]">{life.playingCount}</strong> · نائمون:{' '}
                  <strong className="text-[#f5f0e8]">{life.sleepingCount}</strong>
                </span>
                <span className="font-mono-tabular">
                  مبيعات المتاجر: <strong className="text-[#fde68a]">{life.totalShopRevenue.toLocaleString('en-US')}</strong> · محصّل سابقاً:{' '}
                  <strong className="text-[#86efac]">{life.treasuryCollectedByPlayer.toLocaleString('en-US')}</strong> د.س
                </span>
              </div>

              {/* Revenue & Additions Ledger Table */}
              <div className="rounded-lg bg-[#1a1612] border border-[#f5f0e8]/12 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#f5f0e8]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-[#f5f0e8]">
                      سجل الإيرادات والمبالغ المضافة
                    </h3>
                    <p className="text-[11px] text-[#9e9484]">
                      يتحدث تلقائياً مع كل عملية بيع أو ضريبة أو تحصيل أو نمو في KIRO CITY
                    </p>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث في السجل..."
                    className="w-full sm:w-48 px-3 py-1.5 rounded-md bg-[#120f0c] border border-[#f5f0e8]/15 text-xs text-[#f5f0e8] placeholder-[#7f7668] focus:outline-none focus:border-[#d4a359]"
                  />
                </div>

                {/* Filter Tabs */}
                <div className="px-4 py-2 border-b border-[#f5f0e8]/10 flex items-center gap-1.5 overflow-x-auto bg-[#16130f]">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'tax', label: 'الضرائب' },
                      { id: 'shop_profit', label: 'أرباح المحلات' },
                      { id: 'resource_prod', label: 'إنتاج الموارد' },
                      { id: 'service_fee', label: 'رسوم الخدمات' },
                      { id: 'build_repair', label: 'البناء والإصلاح' },
                      { id: 'treasury_collect', label: 'السحب والتحويل' },
                      { id: 'wage', label: 'أجور السكان' },
                    ] as Array<{ id: LedgerFilter; label: string }>
                  ).map((flt) => (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setLedgerFilter(flt.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                        ledgerFilter === flt.id
                          ? 'bg-[#d4a359] text-[#14110d]'
                          : 'bg-[#221d17] text-[#b8ae9e] hover:text-[#f5f0e8]'
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-[#f5f0e8]/8">
                  {filteredLedger.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#8f8576]">
                      لا توجد قيود مطابقة للتصفية الحالية.
                    </div>
                  ) : (
                    filteredLedger.map((entry) => {
                      const isOutflow =
                        entry.category === 'expense' ||
                        entry.category === 'build_repair' ||
                        entry.category === 'investment';
                      return (
                        <div
                          key={entry.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[#211c16]"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[#f5f0e8] truncate">
                              {entry.titleAr}
                            </div>
                            <div className="text-[11px] text-[#9e9484] font-mono-tabular">
                              {categoryLabelAr(entry.category)} · يوم {entry.dayNumber} ({entry.clockLabel}) · {entry.sourceAr}
                            </div>
                          </div>
                          <div
                            className={`font-mono-tabular font-bold whitespace-nowrap ${
                              entry.amount <= 0
                                ? 'text-[#cbd5e1]'
                                : isOutflow
                                  ? 'text-[#fda4af]'
                                  : 'text-[#86efac]'
                            }`}
                          >
                            {entry.amount > 0
                              ? `${isOutflow ? '-' : '+'}${entry.amount.toLocaleString('en-US')} د.س`
                              : 'تحديث'}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'economy_tax' && (
            <div className="flex flex-col gap-4">
              {/* Auto-Updating Financial Summary KPI Dashboard */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-[#1c1813] border border-[#38bdf8]/30">
                  <div className="text-[11px] text-[#94a3b8]">الدخل اليومي (اليوم)</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-[#7dd3fc] mt-1">
                    +{life.todayIncome.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[10px] text-[#9e9484] mt-0.5">
                    أمس: +{life.lastDayIncome.toLocaleString('en-US')} د.س
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#1c1813] border border-[#10b981]/30">
                  <div className="text-[11px] text-[#94a3b8]">إجمالي الدخل التراكمي</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-[#6ee7b7] mt-1">
                    {life.totalCityIncome.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[10px] text-[#9e9484] mt-0.5">
                    ضرائب + متاجر + موارد + خدمات
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#1c1813] border border-[#f43f5e]/30">
                  <div className="text-[11px] text-[#94a3b8]">إجمالي المصروفات</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-[#fda4af] mt-1">
                    -{life.totalExpenses.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[10px] text-[#9e9484] mt-0.5">
                    اليوم: -{life.todayExpenses.toLocaleString('en-US')} د.س
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#1c1813] border border-[#d4a359]/35">
                  <div className="text-[11px] text-[#fde68a]">خزينة المدينة والميزانية</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-[#fde68a] mt-1">
                    {life.treasuryAvailable.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[10px] text-[#9e9484] mt-0.5">
                    القاعدة: {militaryBudgetCoins.toLocaleString('en-US')} د.س
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#1c1813] border border-[#a855f7]/35">
                  <div className="text-[11px] text-[#e9d5ff]">صافي الأرباح</div>
                  <div
                    className={`text-lg font-extrabold font-mono-tabular mt-1 ${
                      life.netProfit >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {life.netProfit >= 0 ? '+' : ''}
                    {life.netProfit.toLocaleString('en-US')} د.س
                  </div>
                  <div className="text-[10px] text-[#9e9484] mt-0.5">
                    محوّل لحسابك: {life.treasuryCollectedByPlayer.toLocaleString('en-US')}
                  </div>
                </div>
              </div>

              {/* Manual Tax Office + Treasury Withdrawal Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Manual Tax Rate Control (0%..300% + 200% Quick Option) */}
                <div className="p-4 rounded-xl bg-[#1a1612] border border-[#d4a359]/30 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#fde68a]">
                      مكتب إدارة الضرائب اليدوي
                    </h3>
                    <span className="px-2.5 py-0.5 rounded bg-[#2a2115] border border-[#d4a359]/45 text-xs font-mono-tabular font-bold text-[#fde68a]">
                      النسبة الحالية: {life.taxRatePct}%
                    </span>
                  </div>

                  <p className="text-[11px] text-[#b8ae9e]">
                    ارفع أو اخفض نسبة الضرائب يدوياً أو اختر نسبة 200% لزيادة الإيرادات الفورية لخزينة المدينة.
                  </p>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 15, 50, 100, 200].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setCustomTaxInput(pct);
                          onSetTaxRatePct?.(pct);
                        }}
                        className={`py-2 rounded-lg text-xs font-extrabold border cursor-pointer ${
                          life.taxRatePct === pct
                            ? pct === 200
                              ? 'bg-[#991b1b] border-[#ef4444] text-white'
                              : 'bg-[#d4a359] border-[#fde68a] text-[#14110d]'
                            : 'bg-[#120f0c] border-[#f5f0e8]/15 text-[#cbd5e1] hover:bg-[#221c15]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <input
                      type="range"
                      min={0}
                      max={300}
                      step={5}
                      value={customTaxInput}
                      onChange={(e) => setCustomTaxInput(Number(e.target.value))}
                      className="flex-1 accent-[#d4a359] cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={customTaxInput}
                      onChange={(e) =>
                        setCustomTaxInput(Math.max(0, Math.min(300, Number(e.target.value) || 0)))
                      }
                      className="w-20 px-2.5 py-1.5 rounded-md bg-[#120f0c] border border-[#f5f0e8]/20 text-xs font-mono-tabular text-center text-white"
                    />
                    <button
                      type="button"
                      onClick={() => onSetTaxRatePct?.(customTaxInput)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] text-xs font-extrabold cursor-pointer"
                    >
                      تطبيق
                    </button>
                  </div>
                </div>

                {/* Treasury Withdraw & Transfer to Personal Coins */}
                <div className="p-4 rounded-xl bg-[#1a1612] border border-[#10b981]/30 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-[#6ee7b7]">
                        خزينة المدينة والتحويل إلى الرصيد الشخصي
                      </h3>
                      <span className="text-xs font-mono-tabular font-bold text-[#fde68a]">
                        {life.treasuryAvailable.toLocaleString('en-US')} د.س
                      </span>
                    </div>
                    <p className="text-[11px] text-[#b8ae9e] mt-1">
                      تُضاف الضرائب وعوائد المحلات والموارد ورسوم الخدمات إلى خزينة المدينة، ويمكنك سحب أي مبلغ منها مباشرة إلى رصيدك الشخصي (
                      {infiniteCoins ? '∞' : playerCoins.toLocaleString('en-US')} د.س).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, life.treasuryAvailable)}
                      value={withdrawInput}
                      onChange={(e) => setWithdrawInput(e.target.value)}
                      className="w-28 px-3 py-2 rounded-lg bg-[#120f0c] border border-[#f5f0e8]/20 text-xs font-mono-tabular text-white"
                      placeholder="المبلغ"
                    />
                    <button
                      type="button"
                      disabled={life.treasuryAvailable <= 0}
                      onClick={() => {
                        const amt = Math.max(1, Math.floor(Number(withdrawInput) || 0));
                        if (onWithdrawTreasury) onWithdrawTreasury(amt);
                        else onCollectTreasury();
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#10b981] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                    >
                      سحب المبلغ المحدد
                    </button>
                    <button
                      type="button"
                      disabled={life.treasuryAvailable <= 0}
                      onClick={() => {
                        if (onWithdrawTreasury) onWithdrawTreasury('all');
                        else onCollectTreasury();
                      }}
                      className="flex-1 min-w-[140px] px-3.5 py-2 rounded-lg bg-[#d4a359] hover:bg-[#dfb26c] disabled:opacity-40 text-[#14110d] text-xs font-extrabold cursor-pointer"
                    >
                      سحب وتحويل الكل لحسابي
                    </button>
                  </div>
                </div>
              </div>

              {/* Multi-Source Revenue Breakdown */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#181410] border border-white/10">
                  <div className="text-[11px] text-[#94a3b8]">إجمالي الضرائب المحصّلة</div>
                  <div className="text-base font-extrabold font-mono-tabular text-[#fde68a] mt-1">
                    +{life.totalTaxesCollected.toLocaleString('en-US')} د.س
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181410] border border-white/10">
                  <div className="text-[11px] text-[#94a3b8]">أرباح المحلات والأسواق</div>
                  <div className="text-base font-extrabold font-mono-tabular text-[#86efac] mt-1">
                    +{life.totalShopProfits.toLocaleString('en-US')} د.س
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181410] border border-white/10">
                  <div className="text-[11px] text-[#94a3b8]">إنتاج الموارد التجارية</div>
                  <div className="text-base font-extrabold font-mono-tabular text-[#7dd3fc] mt-1">
                    +{life.totalResourceIncome.toLocaleString('en-US')} د.س
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181410] border border-white/10">
                  <div className="text-[11px] text-[#94a3b8]">رسوم الخدمات البلدية</div>
                  <div className="text-base font-extrabold font-mono-tabular text-[#c084fc] mt-1">
                    +{life.totalServiceFees.toLocaleString('en-US')} د.س
                  </div>
                </div>
              </div>

              {/* Full Financial Operations Ledger */}
              <div className="rounded-xl bg-[#181410] border border-[#f5f0e8]/12 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#f5f0e8]/10 flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#f5f0e8]">
                    سجل جميع العمليات المالية (يتحدث ويُحفظ تلقائياً)
                  </h4>
                  <span className="text-[11px] text-[#9e9484] font-mono-tabular">
                    {life.ledger.length} عملية مسجلة
                  </span>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#f5f0e8]/8">
                  {life.ledger.map((entry) => {
                    const isOutflow =
                      entry.category === 'expense' ||
                      entry.category === 'build_repair' ||
                      entry.category === 'investment';
                    return (
                      <div
                        key={entry.id}
                        className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#f5f0e8] truncate">{entry.titleAr}</div>
                          <div className="text-[10px] text-[#9e9484] font-mono-tabular">
                            {categoryLabelAr(entry.category)} · يوم {entry.dayNumber} ({entry.clockLabel}) · {entry.sourceAr}
                          </div>
                        </div>
                        <span
                          className={`font-mono-tabular font-bold shrink-0 ${
                            entry.amount <= 0
                              ? 'text-[#cbd5e1]'
                              : isOutflow
                                ? 'text-[#fda4af]'
                                : 'text-[#86efac]'
                          }`}
                        >
                          {entry.amount > 0
                            ? `${isOutflow ? '-' : '+'}${entry.amount.toLocaleString('en-US')} د.س`
                            : 'تحديث'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'families' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {life.families.map((fam) => {
                const house = life.houses.find((h) => h.id === fam.houseId);
                return (
                  <div
                    key={fam.id}
                    className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#f5f0e8]/8 pb-2">
                      <div>
                        <div className="text-sm font-bold text-[#f5f0e8]">{fam.surnameAr}</div>
                        <div className="text-[11px] text-[#9e9484]">
                          {house?.nameAr ?? 'منزل المدينة'} · {fam.memberIds.length} أفراد ({fam.childIds.length} أطفال)
                        </div>
                      </div>
                      <div className="text-left font-mono-tabular text-[11px] text-[#fde68a]">
                        مدخرات {fam.sharedSavings.toLocaleString('en-US')} د.س
                      </div>
                    </div>

                    <div className="divide-y divide-[#f5f0e8]/6">
                      {fam.memberIds.map((mid) => {
                        const member = citizenById.get(mid);
                        if (!member) return null;
                        return (
                          <div
                            key={member.id}
                            className="py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#f5f0e8]">{member.nameAr}</span>
                              <span className="text-[11px] text-[#9e9484]">
                                {' '}· {member.isChild ? 'طفل' : member.roleAr}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0 font-mono-tabular text-[11px]">
                              <span className={statusTextColor(member.status)}>
                                {statusLabelAr(member.status)}
                              </span>
                              <span className="text-[#fde68a]">
                                {member.walletCoins.toLocaleString('en-US')} د.س
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'properties' && (
            <div className="flex flex-col gap-5">
              {/* Shops Economy */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Store className="w-4 h-4 text-[#d4a359]" />
                  <h3 className="text-sm font-bold text-[#f5f0e8]">المتاجر والأعمال التجارية في KIRO CITY</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {life.shops.map((shop) => (
                    <div
                      key={shop.id}
                      className="p-3.5 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12 flex flex-col gap-1"
                    >
                      <div className="text-xs font-bold text-[#f5f0e8]">{shop.nameAr}</div>
                      <div className="text-[11px] text-[#9e9484]">{shop.districtAr}</div>
                      <div className="text-xs font-mono-tabular text-[#86efac] mt-1">
                        الأرباح: {shop.totalProfit.toLocaleString('en-US')} د.س
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#b8ae9e]">
                        مبيعات {shop.totalRevenue.toLocaleString('en-US')} · ضرائب {shop.taxPaidTotal.toLocaleString('en-US')} · موارد {shop.resourceUnits}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Houses List */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Building2 className="w-4 h-4 text-[#38bdf8]" />
                  <h3 className="text-sm font-bold text-[#f5f0e8]">
                    البيوت السكنية ({life.occupiedHouses} مشغولة · {life.vacantHouses} فارغة)
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {life.houses.map((house) => {
                    const fam = house.familyId
                      ? life.families.find((f) => f.id === house.familyId)
                      : null;
                    return (
                      <div
                        key={house.id}
                        className="p-3 rounded-lg bg-[#1c1813] border border-[#f5f0e8]/12 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#f5f0e8] truncate">
                            {house.nameAr}
                          </span>
                          <span
                            className={`text-[11px] font-bold shrink-0 ${
                              house.occupied ? 'text-[#86efac]' : 'text-[#fde68a]'
                            }`}
                          >
                            {house.occupied ? 'مشغول' : 'فارغ'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9e9484] font-mono-tabular">
                          {house.districtAr} · {house.residentIds.length}/{house.capacity} أفراد
                        </div>
                        <div className="text-[11px] text-[#cbd5e1]">
                          {fam ? fam.surnameAr : 'جاهز لاستقبال عائلة جديدة'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
