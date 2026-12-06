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
  onCollectTreasury: () => void;
  onBuildExtraHouse: () => void;
  onClose: () => void;
}

type DashboardTab = 'overview' | 'families' | 'properties';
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
    case 'wage':
      return 'أجور السكان';
    case 'trade':
      return 'تجارة';
    case 'growth':
      return 'نمو سكاني';
    case 'treasury_collect':
      return 'تحصيل خزينة';
    case 'investment':
      return 'بناء إسكان';
  }
}

export const CityManagementModal: React.FC<CityManagementModalProps> = ({
  life,
  playerCoins,
  infiniteCoins = false,
  onCollectTreasury,
  onBuildExtraHouse,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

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
                مكتب إدارة مدينة RAW CITY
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

        {/* Emergency Alert Strip (Only shown during live emergency in RAW CITY) */}
        {life.isEmergency && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#2b1216] border-b border-[#f43f5e]/40 flex items-center justify-between gap-2 text-xs text-[#ffe4e6]">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-[#fb7185] shrink-0" />
              <span>حالة طوارئ نشطة في RAW CITY · {life.emergencyReasonAr}</span>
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
                      يتحدث تلقائياً مع كل عملية بيع أو ضريبة أو تحصيل أو نمو في RAW CITY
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
                      { id: 'wage', label: 'أجور السكان' },
                      { id: 'growth', label: 'النمو' },
                      { id: 'treasury_collect', label: 'التحصيل' },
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
                    filteredLedger.map((entry) => (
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
                            entry.amount > 0 ? 'text-[#86efac]' : 'text-[#cbd5e1]'
                          }`}
                        >
                          {entry.amount > 0 ? `+${entry.amount.toLocaleString('en-US')} د.س` : 'تحديث'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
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
                  <h3 className="text-sm font-bold text-[#f5f0e8]">المتاجر والأعمال التجارية في RAW CITY</h3>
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
