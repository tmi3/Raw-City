import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  Coins,
  Crosshair,
  Ghost,
  Hammer,
  HeartPulse,
  Lock,
  PackageOpen,
  Pin,
  Radio,
  Rocket,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Unlock,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { getMilitaryItemThumbnail } from '../systems/militaryThumbnails';
import {
  MilitaryBaseHudSnapshot,
  MilitaryBuildingId,
  MilitaryDefenseSystemId,
  MilitaryFacilityId,
  MilitaryGearId,
  MilitaryMissileId,
  MilitaryMissionType,
  MilitaryPostId,
  MilitaryTargetRegionId,
  MilitaryWeaponId,
  RawCityCitizenState,
  ShadowCompanion,
} from '../types/game';
import {
  getMilitaryRankSpec,
  getSoldierXpForNextLevel,
  MILITARY_ARMORY_DRAWER_SPECS,
  MILITARY_DEFENSE_SYSTEMS_CATALOG,
  MILITARY_GEAR_CATALOG,
  MILITARY_MISSILES_CATALOG,
  MILITARY_MISSIONS_CATALOG,
  MILITARY_POST_ANCHORS,
  MILITARY_WEAPONS_CATALOG,
} from '../world/militaryBaseData';

export type MilitaryBaseModalTab =
  | 'command'
  | 'missiles'
  | 'armory'
  | 'soldiers'
  | 'shadows'
  | 'expansion'
  | 'logs'
  | 'shop'
  | 'buildings';

interface MilitaryCommandModalProps {
  military: MilitaryBaseHudSnapshot;
  citizens: RawCityCitizenState[];
  ownedShadows: ShadowCompanion[];
  playerCoins: number;
  infiniteCoins: boolean;
  evacuationReasonAr: string | null;
  initialTab?: MilitaryBaseModalTab;
  onBuyStockItem: (
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    quantity: number,
  ) => void;
  onUpgradeDrills: () => void;
  onRecruitCitizen: (
    citizenId: string,
    nameAr: string,
    districtAr: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
    post: MilitaryPostId,
  ) => void;
  onAssignSoldierPost: (soldierId: string, post: MilitaryPostId) => void;
  onReequipSoldier: (
    soldierId: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
  ) => void;
  onTrainSoldierManual: (soldierId: string) => void;
  onDeploySoldiers: (
    soldierIds: string[],
    missionType: MilitaryMissionType,
    targetId?: MilitaryTargetRegionId,
  ) => void;
  onRecallSoldiers: (soldierIds: string[]) => void;
  onAssignShadow: (shadowId: string, post: MilitaryPostId) => void;
  onRemoveShadow: (shadowId: string) => void;
  onLaunchMissile: (
    missileId: MilitaryMissileId,
    targetId: MilitaryTargetRegionId,
  ) => void;
  onLaunchManualDefense: (
    missileId: MilitaryMissileId,
    options: { threatId?: string; buildingId?: MilitaryBuildingId },
  ) => void;
  onTriggerAttackEvent: (targetBuildingId?: MilitaryBuildingId) => void;
  onRepairBuilding: (buildingId: MilitaryBuildingId) => void;
  onToggleGateLock: () => void;
  onSetAutoDefense: (enabled: boolean) => void;
  onSelectTarget: (targetId: MilitaryTargetRegionId) => void;
  onSelectCityZone: (buildingId: MilitaryBuildingId) => void;
  onSelectMissile: (missileId: MilitaryMissileId) => void;
  onSetAudioSettings: (volume: number, muted: boolean) => void;
  onToggleEvacuation: (active: boolean) => void;
  onSetOpenDrawer: (drawerId: string | null) => void;
  onTakeArmoryItem: (
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    qty: number,
  ) => void;
  onReturnArmoryItem: (
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    qty: number,
  ) => void;
  onReorderArmoryItem: (
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    dir: 'up' | 'down',
  ) => void;
  onAutoSortArmory: (kind: 'weapon' | 'gear' | 'missile' | 'defense') => void;
  onPinDrawer: (drawerId: string | null) => void;
  onBuildOrUpgradeFacility: (facilityId: MilitaryFacilityId) => void;
  onAdjustFacilityStaff: (facilityId: MilitaryFacilityId, delta: number) => void;
  onToggleFacilityActive: (facilityId: MilitaryFacilityId) => void;
  onPayPayroll: () => void;
  onDepositBudget: (amount: number) => void;
  onClearAlarm: () => void;
  onClose: () => void;
}

const POST_OPTIONS = Object.entries(MILITARY_POST_ANCHORS).map(([id, spec]) => ({
  id: id as MilitaryPostId,
  nameAr: spec.nameAr,
}));

const MISSION_LIST = Object.values(MILITARY_MISSIONS_CATALOG);
const MISSILE_LIST = Object.values(MILITARY_MISSILES_CATALOG);

function normalizeModalTab(tab: MilitaryBaseModalTab): Exclude<MilitaryBaseModalTab, 'shop' | 'buildings'> {
  if (tab === 'shop') return 'armory';
  if (tab === 'buildings') return 'expansion';
  return tab;
}

type PendingMissileConfirm =
  | { mode: 'offense'; targetId: MilitaryTargetRegionId; targetLabel: string }
  | { mode: 'defense_threat'; threatId: string; targetLabel: string }
  | { mode: 'defense_zone'; buildingId: MilitaryBuildingId; targetLabel: string };

export const MilitaryCommandModal: React.FC<MilitaryCommandModalProps> = ({
  military,
  citizens,
  ownedShadows,
  playerCoins,
  infiniteCoins,
  evacuationReasonAr,
  initialTab = 'command',
  onBuyStockItem,
  onUpgradeDrills,
  onRecruitCitizen,
  onAssignSoldierPost,
  onReequipSoldier,
  onTrainSoldierManual,
  onDeploySoldiers,
  onRecallSoldiers,
  onAssignShadow,
  onRemoveShadow,
  onLaunchMissile,
  onLaunchManualDefense,
  onTriggerAttackEvent,
  onRepairBuilding,
  onToggleGateLock,
  onSetAutoDefense,
  onSelectTarget,
  onSelectCityZone,
  onSelectMissile,
  onSetAudioSettings,
  onToggleEvacuation,
  onSetOpenDrawer,
  onTakeArmoryItem,
  onReturnArmoryItem,
  onReorderArmoryItem,
  onAutoSortArmory,
  onPinDrawer,
  onBuildOrUpgradeFacility,
  onAdjustFacilityStaff,
  onToggleFacilityActive,
  onPayPayroll,
  onDepositBudget,
  onClearAlarm,
  onClose,
}) => {
  const [tab, setTab] = useState(() => normalizeModalTab(initialTab));
  const [openDrawerId, setOpenDrawerId] = useState<string>(
    military.armoryOrder.pinnedDrawerId ?? 'drawer-weapons',
  );
  const [confirmLaunch, setConfirmLaunch] = useState<PendingMissileConfirm | null>(null);
  const [impactVisualShake, setImpactVisualShake] = useState(false);

  // Recruit & squad states
  const [recruitWeapon, setRecruitWeapon] = useState<MilitaryWeaponId>('carbine-mk1');
  const [recruitGear, setRecruitGear] = useState<MilitaryGearId>('kevlar-vest');
  const [recruitPost, setRecruitPost] = useState<MilitaryPostId>('training_yard');
  const [citizenFilter, setCitizenFilter] = useState('');
  const [selectedSquadIds, setSelectedSquadIds] = useState<string[]>([]);
  const [selectedMissionType, setSelectedMissionType] = useState<MilitaryMissionType>('city_patrol');
  const [shadowPostSelection, setShadowPostSelection] = useState<Record<string, MilitaryPostId>>({});
  const [reequipTargetId, setReequipTargetId] = useState<string | null>(null);
  const [reequipWeapon, setReequipWeapon] = useState<MilitaryWeaponId>('carbine-mk1');
  const [reequipGear, setReequipGear] = useState<MilitaryGearId>('kevlar-vest');

  // Tick timer for countdown displays in missions and incoming threats
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Visual cinematic flash & shake when a missile launches or hits
  useEffect(() => {
    if (!military.lastImpactFlashAtMs) return;
    setImpactVisualShake(true);
    const t = window.setTimeout(() => setImpactVisualShake(false), 680);
    return () => window.clearTimeout(t);
  }, [military.lastImpactFlashAtMs]);

  useEffect(() => {
    setTab(normalizeModalTab(initialTab));
  }, [initialTab]);

  const onSetOpenDrawerRef = useRef(onSetOpenDrawer);
  onSetOpenDrawerRef.current = onSetOpenDrawer;

  useEffect(() => {
    onSetOpenDrawerRef.current(tab === 'armory' ? openDrawerId : null);
  }, [tab, openDrawerId]);

  const selectedTarget = useMemo(
    () => military.targets.find((t) => t.id === military.selectedTargetId) ?? military.targets[0],
    [military.targets, military.selectedTargetId],
  );
  const selectedCityZone = useMemo(
    () => military.buildings.find((b) => b.id === military.selectedCityZoneId) ?? military.buildings[0],
    [military.buildings, military.selectedCityZoneId],
  );
  const selectedMissileSpec = MILITARY_MISSILES_CATALOG[military.selectedMissileId];

  const pendingThreats = useMemo(
    () => military.incomingThreats.filter((th) => !th.intercepted),
    [military.incomingThreats],
  );

  const recruitedCitizenIds = useMemo(
    () => new Set(military.soldiers.filter((s) => s.alive).map((s) => s.recruitedCitizenId)),
    [military.soldiers],
  );

  const eligibleCitizens = useMemo(() => {
    const q = citizenFilter.trim();
    return citizens.filter((c) => {
      if (c.isChild || recruitedCitizenIds.has(c.id)) return false;
      if (!q) return true;
      return c.nameAr.includes(q) || c.districtAr.includes(q) || c.roleAr.includes(q);
    });
  }, [citizens, recruitedCitizenIds, citizenFilter]);

  const totalMissileCount = useMemo(
    () => Object.values(military.depot.missiles).reduce((acc, n) => acc + n, 0),
    [military.depot.missiles],
  );

  const aliveSoldiers = useMemo(
    () => military.soldiers.filter((s) => s.alive),
    [military.soldiers],
  );

  const builtFacilitiesCount = useMemo(
    () => military.facilities.filter((f) => f.level > 0).length,
    [military.facilities],
  );

  const cityZonesOnMap: Array<{ id: MilitaryBuildingId; label: string; x: number; y: number }> = [
    { id: 'city-al-yasmin', label: 'ساحة الياسمين', x: 46, y: 54 },
    { id: 'city-souq-harir', label: 'سوق الحرير', x: 35, y: 55 },
    { id: 'city-citadel', label: 'قلعة حلب', x: 26, y: 40 },
    { id: 'city-jalaa', label: 'جادة الجلاء', x: 56, y: 42 },
    { id: 'base-hq-barracks', label: 'مقر القيادة', x: 52, y: 63 },
  ];

  const handleConfirmExecuteMissile = () => {
    if (!confirmLaunch) return;
    if (confirmLaunch.mode === 'offense') {
      onLaunchMissile(military.selectedMissileId, confirmLaunch.targetId);
    } else if (confirmLaunch.mode === 'defense_threat') {
      onLaunchManualDefense(military.selectedMissileId, { threatId: confirmLaunch.threatId });
    } else {
      onLaunchManualDefense(military.selectedMissileId, { buildingId: confirmLaunch.buildingId });
    }
    setConfirmLaunch(null);
  };

  const toggleSquadMember = (id: string) => {
    setSelectedSquadIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#05080d]/90 backdrop-blur-sm"
    >
      <div
        className={`w-full max-w-6xl bg-[#0b111b] border rounded-2xl shadow-[0_0_55px_rgba(14,165,233,0.25)] flex flex-col max-h-[95vh] overflow-hidden text-[#f1f5f9] transition-transform duration-150 ${
          impactVisualShake
            ? 'border-[#f97316] ring-2 ring-[#f97316]/60 translate-x-0.5 -translate-y-0.5'
            : 'border-[#38bdf8]/35'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`px-4 sm:px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
            military.alarmActive || pendingThreats.length > 0
              ? 'bg-gradient-to-l from-[#3f0b14] via-[#220a11] to-[#0f172a] border-[#ef4444]/65'
              : 'bg-gradient-to-l from-[#0f2438] via-[#0c1829] to-[#09111d] border-[#38bdf8]/25'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                military.alarmActive || pendingThreats.length > 0
                  ? 'bg-[#ef4444]/20 border-[#ef4444]/70 text-[#fca5a5] animate-pulse'
                  : 'bg-[#0ea5e9]/15 border-[#38bdf8]/50 text-[#38bdf8]'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex flex-wrap items-center gap-2">
                مركز الإدارة العسكرية المتكامل · RAW CITY (م.{military.baseLevel})
                {(military.alarmActive || pendingThreats.length > 0) && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#dc2626] text-white animate-pulse">
                    {pendingThreats.length > 0
                      ? `تهديد جوي (${pendingThreats.length}) — تحكم يدوي`
                      : 'إنذار وإخلاء نشط'}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-[#94a3b8]">
                القوة: {military.totalForcePower.toLocaleString()} · الميزانية: {military.militaryBudgetCoins.toLocaleString()} د.س · الجنود: {military.aliveSoldiersCount}/24 (بمهام: {military.deployedSoldiersCount}) · القذائف: {totalMissileCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[#111c2d] border border-[#f59e0b]/40 text-xs font-bold text-[#fde68a]">
              {infiniteCoins ? 'رصيدك: ∞ د.س' : `رصيدك: ${playerCoins.toLocaleString()} د.س`}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المركز العسكري"
              className="p-2 rounded-lg bg-[#162133] hover:bg-[#1e2d45] border border-white/10 text-[#cbd5e1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2 bg-[#080d16] border-b border-white/10 flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'command', label: 'غرفة القيادة', Icon: Radio },
              {
                id: 'missiles',
                label: `مكتب القذائف${pendingThreats.length > 0 ? ` (${pendingThreats.length}!)` : ''}`,
                Icon: Rocket,
              },
              { id: 'armory', label: 'مستودع الأسلحة 3D', Icon: PackageOpen },
              { id: 'soldiers', label: `المجندون والمهام (${military.aliveSoldiersCount})`, Icon: Users },
              { id: 'shadows', label: `الظلال (${military.assignedShadowsCount})`, Icon: Ghost },
              { id: 'expansion', label: `تطوير القاعدة (${builtFacilitiesCount}/5)`, Icon: Building2 },
              { id: 'logs', label: `التقارير والسجل (${military.logs.length})`, Icon: ScrollText },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[#0ea5e9] text-[#04101d] shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                  : 'bg-[#121c2c] hover:bg-[#19273d] text-[#cbd5e1] border border-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* ==================== TAB 1: UNIFIED COMMAND ROOM ==================== */}
          {tab === 'command' && (
            <div className="flex flex-col gap-4">
              {/* Budget & Operations KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#f59e0b]/35">
                  <div className="text-[11px] text-[#94a3b8]">ميزانية القاعدة المتاحة</div>
                  <div className="text-lg font-extrabold text-[#fde68a] mt-0.5">
                    {military.militaryBudgetCoins.toLocaleString()} د.س
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => onDepositBudget(1000)}
                      className="px-2 py-1 rounded bg-[#b45309] hover:bg-[#d97706] text-white text-[10px] font-bold cursor-pointer"
                    >
                      تمويل +1,000
                    </button>
                    <button
                      type="button"
                      onClick={() => onDepositBudget(5000)}
                      className="px-2 py-1 rounded bg-[#92400e] hover:bg-[#b45309] text-white text-[10px] font-bold cursor-pointer"
                    >
                      +5,000
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#38bdf8]/30">
                  <div className="text-[11px] text-[#94a3b8]">المشتريات والإنفاق التراكمي</div>
                  <div className="text-lg font-extrabold text-[#7dd3fc] mt-0.5">
                    {military.totalSpentCoins.toLocaleString()} د.س
                  </div>
                  <div className="text-[11px] text-[#cbd5e1] mt-1">
                    عمليات الشراء: {military.totalPurchasesCount} · قذائف مطلقة: {military.consumption.missilesFired}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#10b981]/30">
                  <div className="text-[11px] text-[#94a3b8]">رواتب العاملين والمصاريف</div>
                  <div className="text-lg font-extrabold text-[#6ee7b7] mt-0.5">
                    {military.cyclePayrollCost.toLocaleString()} د.س / دورة
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <span className="text-[10px] text-[#94a3b8]">
                      المدفوع: {military.totalSalariesPaid.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={onPayPayroll}
                      className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#10b981] text-white text-[10px] font-bold cursor-pointer"
                    >
                      صرف الرواتب
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#f43f5e]/30">
                  <div className="text-[11px] text-[#94a3b8]">الاستهلاك والخسائر القتالية</div>
                  <div className="text-sm font-extrabold text-[#fda4af] mt-0.5">
                    صُرف: {military.consumption.weaponsIssued} سلاح · {military.consumption.gearIssued} درع
                  </div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    فُقد بالموت: {military.consumption.weaponsLostInAction} ({military.totalGearLostValue.toLocaleString()} د.س)
                  </div>
                </div>
              </div>

              {/* Unified Control Matrix & Command Shortcuts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Quick Navigation & Status Modules */}
                <div className="lg:col-span-7 bg-[#09101b] border border-[#38bdf8]/25 rounded-xl p-4 flex flex-col gap-3">
                  <h3 className="text-sm font-extrabold text-[#38bdf8] flex items-center gap-1.5">
                    <Crosshair className="w-4 h-4" />
                    طاولة القيادة الموحدة · النفاذ السريع لجميع أجنحة القاعدة
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTab('missiles')}
                      className="p-3 rounded-xl bg-[#111a2b] hover:bg-[#16233a] border border-[#f97316]/35 text-right cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#fdba74]">
                        <span>مكتب إدارة القذائف اليدوي</span>
                        <Rocket className="w-4 h-4" />
                      </div>
                      <p className="text-[11px] text-[#94a3b8] mt-1">
                        المتوفر: {totalMissileCount} قذيفة · تهديدات واردة: {pendingThreats.length}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('armory')}
                      className="p-3 rounded-xl bg-[#111a2b] hover:bg-[#16233a] border border-[#38bdf8]/35 text-right cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#7dd3fc]">
                        <span>مستودع الأسلحة والأدراج 3D</span>
                        <PackageOpen className="w-4 h-4" />
                      </div>
                      <p className="text-[11px] text-[#94a3b8] mt-1">
                        فتح الخزائن واستلام وإعادة وتنظيم الأسلحة والمعدات
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('soldiers')}
                      className="p-3 rounded-xl bg-[#111a2b] hover:bg-[#16233a] border border-[#10b981]/35 text-right cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#6ee7b7]">
                        <span>المجندون والمهام والحروب</span>
                        <Users className="w-4 h-4" />
                      </div>
                      <p className="text-[11px] text-[#94a3b8] mt-1">
                        مجندون: {military.aliveSoldiersCount} · بمهام حالياً: {military.deployedSoldiersCount}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('expansion')}
                      className="p-3 rounded-xl bg-[#111a2b] hover:bg-[#16233a] border border-[#a855f7]/35 text-right cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#e9d5ff]">
                        <span>تطوير القاعدة والمنشآت</span>
                        <Building2 className="w-4 h-4" />
                      </div>
                      <p className="text-[11px] text-[#94a3b8] mt-1">
                        منشآت مبنية: {builtFacilitiesCount}/5 · سلامة المباني وإصلاحها
                      </p>
                    </button>
                  </div>

                  {/* Base Security Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={onToggleGateLock}
                      className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-between cursor-pointer ${
                        military.gateLocked
                          ? 'bg-[#7f1d1d]/40 border-[#ef4444]/60 text-[#fecaca]'
                          : 'bg-[#064e3b]/35 border-[#10b981]/50 text-[#a7f3d0]'
                      }`}
                    >
                      <span>{military.gateLocked ? 'البوابة الرئيسية مقفلة' : 'البوابة الرئيسية مفتوحة'}</span>
                      {military.gateLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetAutoDefense(!military.autoDefenseEnabled)}
                      className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-between cursor-pointer ${
                        military.autoDefenseEnabled
                          ? 'bg-[#0c4a6e]/40 border-[#38bdf8]/60 text-[#bae6fd]'
                          : 'bg-[#1e293b]/50 border-white/15 text-[#94a3b8]'
                      }`}
                    >
                      <span>حراسة الجنود والأبراج الآلية</span>
                      <span>{military.autoDefenseEnabled ? 'نشط' : 'متوقف'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Reports Feed inside Command Room */}
                <div className="lg:col-span-5 bg-[#0e1726] border border-white/10 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-white">تقارير العمليات والمدينة</h3>
                    <span className="text-[11px] text-[#94a3b8]">
                      المدنيون بالملاجئ: {military.evacuatedCitizensCount}
                    </span>
                  </div>

                  {military.buildings.some((b) => b.hp < b.maxHp) && (
                    <div className="p-2.5 rounded-lg bg-[#3f1d0b] border border-[#f59e0b]/50 text-xs text-[#fde68a]">
                      يوجد مباني متضررة تحتاج صيانة في تبويب «تطوير القاعدة والمنشآت».
                    </div>
                  )}

                  <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                    {military.logs.slice(0, 6).map((l) => (
                      <div key={l.id} className="p-2.5 rounded-lg bg-[#080d16] border border-white/10">
                        <div className="flex justify-between text-[11px] font-bold text-[#7dd3fc]">
                          <span>{l.titleAr}</span>
                          <span className="text-[#64748b] font-mono-tabular">{l.clockLabel}</span>
                        </div>
                        <p className="text-[10px] text-[#cbd5e1] mt-0.5">{l.detailAr}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: MISSILE MANAGEMENT DESK ==================== */}
          {tab === 'missiles' && (
            <div className="flex flex-col gap-4">
              {/* Policy Banner + Audio Controls */}
              <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#f97316]/40 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Rocket className="w-5 h-5 text-[#fb923c] shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      مكتب إدارة القذائف — التحكم اليدوي الكامل (تم إيقاف الاستخدام التلقائي)
                    </div>
                    <div className="text-[11px] text-[#cbd5e1]">
                      اختر منطقة داخل RAW CITY أو هدفاً خارجياً ثم أكد الإطلاق وتكلفته يدوياً.
                    </div>
                  </div>
                </div>

                {/* Volume Slider & Mute Control */}
                <div className="flex items-center gap-2.5 bg-[#080d16] px-3 py-1.5 rounded-lg border border-white/10">
                  <button
                    type="button"
                    onClick={() => onSetAudioSettings(military.militarySfxVolume, !military.militarySfxMuted)}
                    className="p-1.5 rounded bg-[#162235] hover:bg-[#1e2f47] text-[#38bdf8] cursor-pointer"
                    title={military.militarySfxMuted ? 'تشغيل الصوت العسكري' : 'كتم الصوت العسكري'}
                  >
                    {military.militarySfxMuted ? <VolumeX className="w-4 h-4 text-[#f87171]" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(military.militarySfxVolume * 100)}
                    onChange={(e) =>
                      onSetAudioSettings(Number(e.target.value) / 100, false)
                    }
                    className="w-24 accent-[#f97316] cursor-pointer"
                  />
                  <span className="text-[11px] font-mono-tabular text-[#cbd5e1] w-8">
                    {military.militarySfxMuted ? 'كتم' : `${Math.round(military.militarySfxVolume * 100)}%`}
                  </span>
                </div>
              </div>

              {/* Confirmation Modal Overlay Box (inline) */}
              {confirmLaunch && (
                <div className="p-4 rounded-xl bg-[#2a120b] border-2 border-[#f97316] shadow-lg flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-[#fef08a]">
                      تأكيد أمر الإطلاق اليدوي للقذيفة
                    </div>
                    <div className="text-xs text-white mt-1">
                      القذيفة: <span className="text-[#fdba74] font-bold">{selectedMissileSpec.nameAr}</span> ·
                      الهدف: <span className="text-[#38bdf8] font-bold">{confirmLaunch.targetLabel}</span> ·
                      التكلفة: <span className="text-[#fde68a] font-bold">{selectedMissileSpec.launchCost} د.س</span> ·
                      المتاح بالمستودع: {military.depot.missiles[military.selectedMissileId] ?? 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmExecuteMissile}
                      className="px-4 py-2 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs font-extrabold cursor-pointer"
                    >
                      تأكيد الإطلاق الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLaunch(null)}
                      className="px-3 py-2 rounded-lg bg-[#1e293b] hover:bg-[#334155] text-[#cbd5e1] text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {/* Active Incoming Threats Requiring Manual Interception */}
              {pendingThreats.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#3a0a12] border border-[#ef4444]/75 flex flex-col gap-2">
                  <div className="text-xs font-extrabold text-[#fecaca] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 animate-pulse" />
                    تهديدات صاروخية واردة — تحتاج اعتراضاً يدوياً!
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {pendingThreats.map((th) => {
                      const secLeft = Math.max(0, Math.ceil((th.impactAtMs - nowTick) / 1000));
                      return (
                        <div
                          key={th.id}
                          className="p-2.5 rounded-lg bg-[#1f070c] border border-[#ef4444]/50 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">{th.targetNameAr}</div>
                            <div className="text-[10px] text-[#fca5a5]">
                              ضرر متوقع: {th.rawDamage} · الارتطام خلال {secLeft} ثانية
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmLaunch({
                                mode: 'defense_threat',
                                threatId: th.id,
                                targetLabel: `اعتراض تهديد فوق ${th.targetNameAr}`,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-[11px] font-extrabold cursor-pointer shrink-0"
                          >
                            اعتراض يدوي
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Interactive World & RAW CITY Tactical Map */}
                <div className="lg:col-span-7 bg-[#09101b] border border-[#38bdf8]/30 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#38bdf8]">
                      خريطة RAW CITY والمناطق الخارجية التفاعلية
                    </span>
                    <span className="text-[11px] text-[#94a3b8]">
                      انقر على أي حي أو منطقة لتحديدها
                    </span>
                  </div>

                  <div className="relative w-full aspect-[16/10] bg-[#060b13] rounded-xl border border-[#1e293b] overflow-hidden">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <defs>
                        <pattern id="missile-desk-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                          <path
                            d="M 10 0 L 0 0 0 10"
                            fill="none"
                            stroke="#1e3a5f"
                            strokeWidth="0.25"
                            strokeOpacity="0.45"
                          />
                        </pattern>
                      </defs>
                      <rect width="100" height="100" fill="url(#missile-desk-grid)" />
                      <circle cx="48" cy="54" r="22" fill="#082f49" fillOpacity="0.22" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="0.5" />
                      <circle cx="48" cy="54" r="40" fill="none" stroke="#0ea5e9" strokeOpacity="0.18" strokeWidth="0.4" strokeDasharray="1.5 1.5" />

                      {/* Trajectory to Selected Outer Target */}
                      {selectedTarget && (
                        <line
                          x1="52"
                          y1="63"
                          x2={selectedTarget.mapX}
                          y2={selectedTarget.mapY}
                          stroke="#f97316"
                          strokeWidth="0.85"
                          strokeDasharray="2 1.2"
                        />
                      )}

                      {/* Clickable RAW CITY Zones */}
                      {cityZonesOnMap.map((z) => {
                        const bState = military.buildings.find((b) => b.id === z.id);
                        const isSel = military.selectedCityZoneId === z.id;
                        const damaged = bState && (bState.hp < bState.maxHp || bState.collapsed);
                        return (
                          <g
                            key={z.id}
                            className="cursor-pointer"
                            onClick={() => onSelectCityZone(z.id)}
                          >
                            <circle
                              cx={z.x}
                              cy={z.y}
                              r={isSel ? 3.2 : 2.4}
                              fill={damaged ? '#f59e0b' : z.id === 'base-hq-barracks' ? '#22c55e' : '#0ea5e9'}
                              stroke={isSel ? '#fde047' : '#e0f2fe'}
                              strokeWidth={isSel ? '0.8' : '0.4'}
                            />
                            <text
                              x={z.x}
                              y={z.y + 5.2}
                              textAnchor="middle"
                              fontSize="2.4"
                              fill={isSel ? '#fef08a' : '#bae6fd'}
                              fontWeight="700"
                            >
                              {z.label}
                            </text>
                          </g>
                        );
                      })}

                      {/* Clickable Outer Target Regions */}
                      {military.targets.map((t) => {
                        const isSel = t.id === military.selectedTargetId;
                        const hpPct = Math.round((t.hp / Math.max(1, t.maxHp)) * 100);
                        return (
                          <g
                            key={t.id}
                            className="cursor-pointer"
                            onClick={() => onSelectTarget(t.id)}
                          >
                            <circle
                              cx={t.mapX}
                              cy={t.mapY}
                              r="3.4"
                              fill={t.hp <= 0 ? '#334155' : isSel ? '#ef4444' : '#b91c1c'}
                              stroke={isSel ? '#fde047' : '#fca5a5'}
                              strokeWidth={isSel ? '0.8' : '0.45'}
                            />
                            <text
                              x={t.mapX}
                              y={t.mapY - 4.6}
                              textAnchor="middle"
                              fontSize="2.7"
                              fill={isSel ? '#fef08a' : '#f8fafc'}
                              fontWeight="700"
                            >
                              {t.nameAr} ({hpPct}%)
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Fictional Damage & Civilian Evacuation Controls */}
                  <div className="p-3 rounded-xl bg-[#0e1726] border border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="text-xs">
                      <div className="font-extrabold text-white">
                        حالة السكان والمباني في {selectedCityZone?.nameAr}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        الإخلاء للملاجئ: {military.evacuatedCitizensCount} مواطن · إصابات خيالية: {military.fictionalInjuredCitizens}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onTriggerAttackEvent(military.selectedCityZoneId)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#991b1b] hover:bg-[#dc2626] text-white text-[11px] font-bold cursor-pointer"
                      >
                        اختبار قصف على {selectedCityZone?.nameAr}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleEvacuation(!military.evacuationActive)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          military.evacuationActive
                            ? 'bg-[#059669] hover:bg-[#10b981] text-white'
                            : 'bg-[#d97706] hover:bg-[#f59e0b] text-black'
                        }`}
                      >
                        {military.evacuationActive ? 'إنهاء الإخلاء وإرجاع السكان' : 'إخلاء السكان إلى الملاجئ'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Missile Catalog, Launch Cost & Dual Execute Buttons */}
                <div className="lg:col-span-5 flex flex-col gap-3">
                  <div className="bg-[#0e1726] border border-[#f97316]/35 rounded-xl p-4 flex flex-col gap-2.5">
                    <div className="text-xs font-extrabold text-[#fdba74]">
                      اختر نوع القذيفة (الكمية وتكلفة التشغيل)
                    </div>

                    <div className="flex flex-col gap-2">
                      {MISSILE_LIST.map((m) => {
                        const count = military.depot.missiles[m.id] ?? 0;
                        const active = m.id === military.selectedMissileId;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onSelectMissile(m.id)}
                            className={`p-2 rounded-lg border text-right flex items-center justify-between gap-2 cursor-pointer ${
                              active
                                ? 'bg-[#28150c] border-[#f97316] text-white'
                                : 'bg-[#080d16] hover:bg-[#121c2c] border-white/10 text-[#cbd5e1]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={getMilitaryItemThumbnail('missile', m.id)}
                                alt={m.nameAr}
                                className="w-10 h-10 rounded-lg border border-white/10 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{m.nameAr}</div>
                                <div className="text-[10px] text-[#94a3b8]">
                                  ضرر {m.damage.toLocaleString()} · تكلفة الاستخدام: {m.launchCost} د.س
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-extrabold shrink-0 ${
                                count > 0 ? 'bg-[#10b981]/20 text-[#6ee7b7]' : 'bg-[#ef4444]/20 text-[#fca5a5]'
                              }`}
                            >
                              ×{count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmLaunch({
                            mode: 'offense',
                            targetId: military.selectedTargetId,
                            targetLabel: selectedTarget?.nameAr ?? '',
                          })
                        }
                        className="py-2.5 px-3 rounded-xl bg-gradient-to-l from-[#ea580c] to-[#dc2626] hover:brightness-110 text-white font-extrabold text-xs cursor-pointer"
                      >
                        قصف {selectedTarget?.nameAr}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmLaunch({
                            mode: 'defense_zone',
                            buildingId: military.selectedCityZoneId,
                            targetLabel: `دفاع عن ${selectedCityZone?.nameAr ?? ''}`,
                          })
                        }
                        className="py-2.5 px-3 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] text-white font-extrabold text-xs cursor-pointer"
                      >
                        حماية {selectedCityZone?.nameAr}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: REALISTIC 3D ARMORY LOCKERS & DRAWERS ==================== */}
          {tab === 'armory' && (
            <div className="flex flex-col gap-4">
              {/* 4 Openable Military Lockers / Drawers Selector */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {MILITARY_ARMORY_DRAWER_SPECS.map((dr) => {
                  const isOpen = openDrawerId === dr.id;
                  const isPinned = military.armoryOrder.pinnedDrawerId === dr.id;
                  return (
                    <div
                      key={dr.id}
                      className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                        isOpen
                          ? 'bg-[#0f2238] border-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.22)]'
                          : 'bg-[#0c1421] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <div className="text-xs font-extrabold text-white">{dr.titleAr}</div>
                          <div className="text-[10px] text-[#94a3b8] mt-0.5">{dr.subtitleAr}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onPinDrawer(dr.id)}
                          className={`p-1 rounded cursor-pointer ${
                            isPinned ? 'text-[#fde047] bg-[#f59e0b]/20' : 'text-[#64748b] hover:text-white'
                          }`}
                          title="تثبيت الدرج"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOpenDrawerId(dr.id)}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                          isOpen
                            ? 'bg-[#38bdf8] text-[#04101d]'
                            : 'bg-[#17253a] hover:bg-[#1e324f] text-[#e0f2fe]'
                        }`}
                      >
                        {isOpen ? 'الدرج مفتوح الآن (3D)' : 'فتح الدرج واستعراضه'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Drawer Compartment Contents */}
              {(() => {
                const activeSpec =
                  MILITARY_ARMORY_DRAWER_SPECS.find((d) => d.id === openDrawerId) ??
                  MILITARY_ARMORY_DRAWER_SPECS[0];
                const kind = activeSpec.kind;
                const orderedIds =
                  kind === 'weapon'
                    ? military.armoryOrder.weaponsOrder
                    : kind === 'gear'
                      ? military.armoryOrder.gearOrder
                      : kind === 'missile'
                        ? military.armoryOrder.missilesOrder
                        : military.armoryOrder.defensesOrder;

                return (
                  <div className="bg-[#0c1421] border border-[#38bdf8]/30 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <div>
                        <h3 className="text-sm font-extrabold text-white">{activeSpec.titleAr}</h3>
                        <p className="text-[11px] text-[#94a3b8]">
                          كل عملية شراء تضيف مجسم 3D فوراً داخل الدرج بالقاعدة، والاستلام أو الاستخدام يخصمه لحظياً.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAutoSortArmory(kind)}
                        className="px-3 py-1.5 rounded-lg bg-[#16253b] hover:bg-[#1e3352] text-[#7dd3fc] text-xs font-bold cursor-pointer"
                      >
                        ترتيب الدرج حسب الكمية
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {orderedIds.map((itemId, idx) => {
                        let nameAr: string = itemId;
                        let descAr = '';
                        let price = 0;
                        let depotQty = 0;
                        let heldQty = 0;
                        let unitAdd = 1;

                        if (kind === 'weapon') {
                          const s = MILITARY_WEAPONS_CATALOG[itemId as MilitaryWeaponId];
                          nameAr = s.nameAr;
                          descAr = `هجوم +${s.attackBonus} · مدى ${s.range}م`;
                          price = s.price;
                          depotQty = military.depot.weapons[s.id] ?? 0;
                          heldQty = military.playerHoldings.weapons[s.id] ?? 0;
                        } else if (kind === 'gear') {
                          const s = MILITARY_GEAR_CATALOG[itemId as MilitaryGearId];
                          nameAr = s.nameAr;
                          descAr = `+${s.hpBonus} HP · دفاع +${s.defenseBonus}`;
                          price = s.price;
                          depotQty = military.depot.gear[s.id] ?? 0;
                          heldQty = military.playerHoldings.gear[s.id] ?? 0;
                        } else if (kind === 'missile') {
                          const s = MILITARY_MISSILES_CATALOG[itemId as MilitaryMissileId];
                          nameAr = s.nameAr;
                          descAr = `ضرر ${s.damage.toLocaleString()} · إطلاق ${s.launchCost} د.س`;
                          price = s.price;
                          depotQty = military.depot.missiles[s.id] ?? 0;
                          heldQty = military.playerHoldings.missiles[s.id] ?? 0;
                        } else {
                          const s = MILITARY_DEFENSE_SYSTEMS_CATALOG[itemId as MilitaryDefenseSystemId];
                          nameAr = s.nameAr;
                          descAr = `+${s.maxCharges} شحنة · ${s.descriptionAr}`;
                          price = s.price;
                          unitAdd = s.maxCharges;
                          depotQty = military.depot.defenses[s.id] ?? 0;
                          heldQty = military.playerHoldings.defenses[s.id] ?? 0;
                        }

                        return (
                          <div
                            key={itemId}
                            className="p-3 rounded-xl bg-[#080d16] border border-white/10 flex flex-col gap-2.5"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={getMilitaryItemThumbnail(kind, itemId)}
                                  alt={nameAr}
                                  className="w-14 h-14 rounded-lg border border-white/15 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-extrabold text-white truncate">{nameAr}</div>
                                  <div className="text-[10px] text-[#94a3b8] mt-0.5">{descAr}</div>
                                  <div className="flex flex-wrap gap-2 mt-1 text-[11px]">
                                    <span className="text-[#38bdf8] font-bold">
                                      بالمستودع 3D: {depotQty}
                                    </span>
                                    <span className="text-[#fde68a] font-bold">
                                      بحوزتك: {heldQty}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Organize Reorder Buttons */}
                              <div className="flex flex-col gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => onReorderArmoryItem(kind, itemId, 'up')}
                                  className="p-1 rounded bg-[#152033] hover:bg-[#1e2e4a] disabled:opacity-30 text-[#cbd5e1] cursor-pointer"
                                  title="نقل للأعلى"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === orderedIds.length - 1}
                                  onClick={() => onReorderArmoryItem(kind, itemId, 'down')}
                                  className="p-1 rounded bg-[#152033] hover:bg-[#1e2e4a] disabled:opacity-30 text-[#cbd5e1] cursor-pointer"
                                  title="نقل للأسفل"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-white/5">
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={depotQty < 1}
                                  onClick={() => onTakeArmoryItem(kind, itemId, 1)}
                                  className="px-2.5 py-1 rounded bg-[#0369a1] hover:bg-[#0284c7] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  استلام 1
                                </button>
                                <button
                                  type="button"
                                  disabled={heldQty < 1}
                                  onClick={() => onReturnArmoryItem(kind, itemId, 1)}
                                  className="px-2.5 py-1 rounded bg-[#065f46] hover:bg-[#059669] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  إعادة 1
                                </button>
                              </div>

                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onBuyStockItem(kind, itemId, 1)}
                                  className="px-2.5 py-1 rounded bg-[#b45309] hover:bg-[#d97706] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  شراء +{unitAdd} ({price.toLocaleString()})
                                </button>
                                {kind !== 'defense' && (
                                  <button
                                    type="button"
                                    onClick={() => onBuyStockItem(kind, itemId, 5)}
                                    className="px-2 py-1 rounded bg-[#78350f] hover:bg-[#b45309] text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    ×5
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ==================== TAB 4: RECRUITS, MISSIONS, WARS & GEAR LOSS ==================== */}
          {tab === 'soldiers' && (
            <div className="flex flex-col gap-5">
              {/* Squad Mission & War Control Desk */}
              <div className="bg-[#0e1726] border border-[#38bdf8]/35 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#7dd3fc] flex items-center gap-1.5">
                      <Swords className="w-4 h-4" />
                      إرسال المجندين في المهام والحروب والاستدعاء
                    </h3>
                    <p className="text-[11px] text-[#94a3b8]">
                      حدد الجنود من القائمة أدناه ثم أرسلهم في مهمة أو حرب. عند سقوط جندي يفقد سلاحه ودرعه نهائياً!
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#fde68a]">
                      مستوى التدريب: {military.trainingDrillLevel}/10
                    </span>
                    <button
                      type="button"
                      onClick={onUpgradeDrills}
                      disabled={military.trainingDrillLevel >= 10}
                      className="px-3 py-1.5 rounded-lg bg-[#0ea5e9] hover:bg-[#38bdf8] disabled:opacity-40 text-[#04101d] text-xs font-extrabold cursor-pointer"
                    >
                      ترقية التدريب ({(military.trainingDrillLevel * 1800).toLocaleString()} د.س)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {MISSION_LIST.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMissionType(m.id)}
                      className={`p-2.5 rounded-lg border text-right cursor-pointer ${
                        selectedMissionType === m.id
                          ? 'bg-[#0f2b42] border-[#38bdf8] text-white'
                          : 'bg-[#080d16] hover:bg-[#101a2a] border-white/10 text-[#cbd5e1]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{m.nameAr}</div>
                      <div className="text-[10px] text-[#94a3b8] mt-0.5">
                        المدة {m.durationSec}ث · {m.baseCoinsReward} د.س · خطر: {m.riskLevelAr}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={selectedSquadIds.length === 0}
                    onClick={() => {
                      onDeploySoldiers(selectedSquadIds, selectedMissionType, military.selectedTargetId);
                      setSelectedSquadIds([]);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#10b981] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                  >
                    إرسال المحددين للمهمة ({selectedSquadIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={selectedSquadIds.length === 0}
                    onClick={() => {
                      onRecallSoldiers(selectedSquadIds);
                      setSelectedSquadIds([]);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#b45309] hover:bg-[#d97706] disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استدعاء المحددين للقاعدة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSquadIds(aliveSoldiers.map((s) => s.id))}
                    className="px-3 py-2 rounded-lg bg-[#162235] hover:bg-[#1e2f4a] text-[#cbd5e1] text-xs font-bold cursor-pointer"
                  >
                    تحديد الكل ({aliveSoldiers.length})
                  </button>
                </div>
              </div>

              {/* Active Soldiers Roster */}
              <div>
                <h3 className="text-sm font-extrabold text-white mb-2.5 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#38bdf8]" />
                  قوة القاعدة ({military.aliveSoldiersCount} أحياء · {military.totalSoldiersLost} شهداء)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aliveSoldiers.map((s) => {
                    const rankSpec = getMilitaryRankSpec(s.rank);
                    const nextXp = getSoldierXpForNextLevel(s.level);
                    const wSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
                    const gSpec = MILITARY_GEAR_CATALOG[s.gearId];
                    const hpPct = Math.round((s.hp / Math.max(1, s.maxHp)) * 100);
                    const xpPct = Math.min(100, Math.round((s.xp / Math.max(1, nextXp)) * 100));
                    const isChecked = selectedSquadIds.includes(s.id);
                    const isReequipping = reequipTargetId === s.id;
                    const missionSecLeft =
                      s.activeMission && s.missionEndsAtMs > nowTick
                        ? Math.ceil((s.missionEndsAtMs - nowTick) / 1000)
                        : 0;

                    return (
                      <div
                        key={s.id}
                        className={`p-3.5 rounded-xl border flex flex-col gap-2.5 ${
                          s.activeMission
                            ? 'bg-[#1a180d] border-[#f59e0b]/45'
                            : isChecked
                              ? 'bg-[#0f2136] border-[#38bdf8]'
                              : 'bg-[#0e1726] border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSquadMember(s.id)}
                              className="w-4 h-4 accent-[#38bdf8] cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-extrabold text-white flex items-center gap-2">
                                <span>{s.nameAr}</span>
                                <span
                                  className="px-2 py-0.5 rounded text-[10px] font-black text-black"
                                  style={{ backgroundColor: rankSpec.color }}
                                >
                                  {rankSpec.nameAr} · م.{s.level}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#94a3b8]">
                                حي {s.originDistrictAr} · قتلى: {s.kills} · مهام: {s.missionsCount}
                              </div>
                            </div>
                          </label>

                          {s.activeMission ? (
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-[#f59e0b]/20 text-[#fde047] text-[10px] font-bold">
                                في مهمة ({missionSecLeft}ث)
                              </span>
                              <button
                                type="button"
                                onClick={() => onRecallSoldiers([s.id])}
                                className="px-2 py-1 rounded bg-[#b45309] hover:bg-[#d97706] text-white text-[10px] font-bold cursor-pointer"
                              >
                                استدعاء
                              </button>
                            </div>
                          ) : (
                            <select
                              value={s.post}
                              onChange={(e) => onAssignSoldierPost(s.id, e.target.value as MilitaryPostId)}
                              className="bg-[#080d16] border border-white/15 rounded-lg px-2 py-1 text-[11px] text-[#e2e8f0]"
                            >
                              {POST_OPTIONS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.nameAr}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div>
                            <div className="flex justify-between text-[#94a3b8] mb-0.5">
                              <span>الصحة</span>
                              <span>{s.hp}/{s.maxHp}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-[#10b981]" style={{ width: `${hpPct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[#94a3b8] mb-0.5">
                              <span>الخبرة</span>
                              <span>{xpPct}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-[#38bdf8]" style={{ width: `${xpPct}%` }} />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-white/5">
                          <span className="text-[#cbd5e1] truncate">
                            {wSpec.nameAr} · {gSpec.nameAr}
                          </span>
                          <div className="flex gap-1.5">
                            {!s.activeMission && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onTrainSoldierManual(s.id)}
                                  className="px-2 py-1 rounded bg-[#065f46] hover:bg-[#059669] text-[#a7f3d0] font-bold text-[10px] cursor-pointer"
                                >
                                  تدريب (+XP)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReequipTargetId(isReequipping ? null : s.id);
                                    setReequipWeapon(s.weaponId);
                                    setReequipGear(s.gearId);
                                  }}
                                  className="px-2 py-1 rounded bg-[#1e293b] hover:bg-[#334155] text-[#7dd3fc] font-bold text-[10px] cursor-pointer"
                                >
                                  تبديل العتاد
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {s.missionLastReportAr && (
                          <div className="text-[10px] text-[#94a3b8] bg-[#080d16] px-2 py-1 rounded">
                            {s.missionLastReportAr}
                          </div>
                        )}

                        {isReequipping && (
                          <div className="p-2.5 rounded-lg bg-[#080d16] border border-[#38bdf8]/40 flex flex-wrap gap-2 items-center">
                            <select
                              value={reequipWeapon}
                              onChange={(e) => setReequipWeapon(e.target.value as MilitaryWeaponId)}
                              className="bg-[#111c2d] border border-white/15 rounded px-2 py-1 text-[11px] flex-1"
                            >
                              {Object.values(MILITARY_WEAPONS_CATALOG).map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.nameAr} (متاح: {military.depot.weapons[w.id] ?? 0})
                                </option>
                              ))}
                            </select>
                            <select
                              value={reequipGear}
                              onChange={(e) => setReequipGear(e.target.value as MilitaryGearId)}
                              className="bg-[#111c2d] border border-white/15 rounded px-2 py-1 text-[11px] flex-1"
                            >
                              {Object.values(MILITARY_GEAR_CATALOG).map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.nameAr} (متاح: {military.depot.gear[g.id] ?? 0})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                onReequipSoldier(s.id, reequipWeapon, reequipGear);
                                setReequipTargetId(null);
                              }}
                              className="px-3 py-1 rounded bg-[#0ea5e9] text-[#04101d] font-bold text-[11px] cursor-pointer"
                            >
                              اعتماد
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mission Results & Gear Loss Report */}
              {military.missionResults.length > 0 && (
                <div className="bg-[#0c1421] border border-white/10 rounded-xl p-4">
                  <h3 className="text-sm font-extrabold text-white mb-2.5">
                    نتائج المهام والعمليات العسكرية الأخيرة
                  </h3>
                  <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                    {military.missionResults.map((mr) => (
                      <div
                        key={mr.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          mr.outcome === 'victory'
                            ? 'bg-[#071f17] border-[#10b981]/40'
                            : mr.outcome === 'partial'
                              ? 'bg-[#211909] border-[#f59e0b]/40'
                              : 'bg-[#280b10] border-[#ef4444]/50'
                        }`}
                      >
                        <div className="flex justify-between font-extrabold text-white">
                          <span>{mr.missionTitleAr} ({mr.squadNamesAr.join('، ')})</span>
                          <span className="text-[#fde68a]">+{mr.coinsEarned.toLocaleString()} د.س</span>
                        </div>
                        <p className="text-[11px] text-[#cbd5e1] mt-0.5">{mr.summaryAr}</p>
                        {mr.gearLostAr.length > 0 && (
                          <p className="text-[10px] text-[#fca5a5] mt-1 font-bold">
                            معدات مفقودة نهائياً: {mr.gearLostAr.join(' | ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recruit Adult Citizens */}
              <div className="bg-[#0c1421] border border-[#10b981]/30 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#6ee7b7] flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4" />
                      تجنيد سكان RAW CITY البالغين (يخصم سلاحاً ودرعاً من المستودع 3D)
                    </h3>
                  </div>
                  <input
                    type="text"
                    value={citizenFilter}
                    onChange={(e) => setCitizenFilter(e.target.value)}
                    placeholder="ابحث عن مواطن أو حي..."
                    className="bg-[#080d16] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white placeholder-[#64748b]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={recruitWeapon}
                    onChange={(e) => setRecruitWeapon(e.target.value as MilitaryWeaponId)}
                    className="bg-[#080d16] border border-white/15 rounded-lg px-2.5 py-2 text-xs"
                  >
                    {Object.values(MILITARY_WEAPONS_CATALOG).map((w) => (
                      <option key={w.id} value={w.id}>
                        سلاح: {w.nameAr} (متوفر: {military.depot.weapons[w.id] ?? 0})
                      </option>
                    ))}
                  </select>
                  <select
                    value={recruitGear}
                    onChange={(e) => setRecruitGear(e.target.value as MilitaryGearId)}
                    className="bg-[#080d16] border border-white/15 rounded-lg px-2.5 py-2 text-xs"
                  >
                    {Object.values(MILITARY_GEAR_CATALOG).map((g) => (
                      <option key={g.id} value={g.id}>
                        درع: {g.nameAr} (متوفر: {military.depot.gear[g.id] ?? 0})
                      </option>
                    ))}
                  </select>
                  <select
                    value={recruitPost}
                    onChange={(e) => setRecruitPost(e.target.value as MilitaryPostId)}
                    className="bg-[#080d16] border border-white/15 rounded-lg px-2.5 py-2 text-xs"
                  >
                    {POST_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        التمركز: {p.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                  {eligibleCitizens.slice(0, 18).map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-lg bg-[#080d16] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{c.nameAr}</div>
                        <div className="text-[10px] text-[#94a3b8] truncate">
                          {c.roleAr} · {c.districtAr}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRecruitCitizen(c.id, c.nameAr, c.districtAr, recruitWeapon, recruitGear, recruitPost)
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#10b981] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        تجنيد
                      </button>
                    </div>
                  ))}
                  {eligibleCitizens.length === 0 && (
                    <div className="text-xs text-[#94a3b8] col-span-full py-3 text-center">
                      تم تجنيد جميع السكان المتاحين حالياً أو لا توجد نتائج مطابقة.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 5: SHADOWS ASSIGNED TO BASE ==================== */}
          {tab === 'shadows' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 rounded-xl bg-[#160f29] border border-[#a855f7]/35 text-xs text-[#e9d5ff] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#c084fc] shrink-0" />
                <span>
                  كل ظل يتمركز في القاعدة يدافع تلقائياً عن البوابة والأسوار ويرفع القوة الإجمالية بمقدار +420.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ownedShadows.map((sh) => {
                  const assigned = military.shadowAssignments.find((a) => a.shadowId === sh.id);
                  const chosenPost = shadowPostSelection[sh.id] ?? assigned?.post ?? 'gate';
                  return (
                    <div
                      key={sh.id}
                      className="p-3.5 rounded-xl bg-[#0e1726] border border-white/10 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-extrabold text-white">
                            {sh.nameAr}{' '}
                            <span className="text-[10px] text-[#c084fc]">
                              ({sh.rank} · مستوى {sh.level})
                            </span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8]">
                            هجوم {sh.attackPower} · صحة {sh.maxHp}
                          </div>
                        </div>
                        {assigned && (
                          <span className="px-2 py-0.5 rounded bg-[#7e22ce]/30 text-[#e9d5ff] text-[10px] font-bold">
                            متمركز: {MILITARY_POST_ANCHORS[assigned.post].nameAr}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={chosenPost}
                          onChange={(e) =>
                            setShadowPostSelection((prev) => ({
                              ...prev,
                              [sh.id]: e.target.value as MilitaryPostId,
                            }))
                          }
                          className="bg-[#080d16] border border-white/15 rounded-lg px-2 py-1.5 text-xs flex-1"
                        >
                          {POST_OPTIONS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nameAr}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onAssignShadow(sh.id, chosenPost)}
                          className="px-3 py-1.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-xs font-bold cursor-pointer"
                        >
                          {assigned ? 'نقل' : 'تمركز'}
                        </button>
                        {assigned && (
                          <button
                            type="button"
                            onClick={() => onRemoveShadow(sh.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#334155] hover:bg-[#475569] text-white text-xs font-bold cursor-pointer"
                          >
                            سحب
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {ownedShadows.length === 0 && (
                  <div className="text-xs text-[#94a3b8] py-8 text-center col-span-full">
                    لا تملك ظلالاً مستخلصة بعد! قاتل الوحوش ثم استخلص ظلالها.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 6: BASE EXPANSION, FACILITIES & BUILDINGS ==================== */}
          {tab === 'expansion' && (
            <div className="flex flex-col gap-5">
              {/* Payroll & Facilities Banner */}
              <div className="p-3.5 rounded-xl bg-[#0e1726] border border-[#38bdf8]/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-white">
                    بناء وتطوير منشآت القاعدة وإدارة طواقم العاملين
                  </div>
                  <div className="text-[11px] text-[#94a3b8]">
                    تبقى الأسوار والبوابة وأبراج المراقبة والثكنات محمية، وتُبنى المنشآت الجديدة فورياً 3D داخل الساحة.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#6ee7b7]">
                    رواتب وتشغيل: {military.cyclePayrollCost.toLocaleString()} د.س
                  </span>
                  <button
                    type="button"
                    onClick={onPayPayroll}
                    className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10b981] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>صرف الرواتب</span>
                  </button>
                </div>
              </div>

              {/* 5 Expandable 3D Facilities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {military.facilities.map((f) => {
                  const built = f.level > 0;
                  const nextCost = built
                    ? Math.round(f.upgradeBaseCost * Math.pow(1.45, f.level - 1))
                    : f.buildCost;
                  const atMax = f.level >= f.maxLevel;
                  const upkeep = built ? f.staffCount * f.salaryPerStaff + (f.active ? f.operatingCost : 0) : 0;

                  return (
                    <div
                      key={f.id}
                      className={`p-3.5 rounded-xl border flex flex-col gap-2.5 ${
                        built
                          ? 'bg-[#0e1a29] border-[#38bdf8]/40'
                          : 'bg-[#090f19] border-white/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={getMilitaryItemThumbnail('facility', f.id)}
                          alt={f.nameAr}
                          className="w-12 h-12 rounded-lg border border-white/15 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-white">{f.nameAr}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                built ? 'bg-[#0284c7] text-white' : 'bg-[#1e293b] text-[#94a3b8]'
                              }`}
                            >
                              {built ? `م.${f.level}/${f.maxLevel}` : 'غير مبني'}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#94a3b8] mt-1">{f.descriptionAr}</p>
                        </div>
                      </div>

                      {built && (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080d16] p-2 rounded-lg border border-white/5 text-[11px]">
                          <div className="flex items-center gap-2">
                            <span className="text-[#cbd5e1]">الموظفون: {f.staffCount}/{f.maxStaff}</span>
                            <button
                              type="button"
                              onClick={() => onAdjustFacilityStaff(f.id, -1)}
                              className="px-2 py-0.5 rounded bg-[#1e293b] hover:bg-[#334155] text-white cursor-pointer"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustFacilityStaff(f.id, 1)}
                              className="px-2 py-0.5 rounded bg-[#1e293b] hover:bg-[#334155] text-white cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[#fde68a]">التكلفة: {upkeep} د.س</span>
                            <button
                              type="button"
                              onClick={() => onToggleFacilityActive(f.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                f.active ? 'bg-[#059669] text-white' : 'bg-[#475569] text-[#cbd5e1]'
                              }`}
                            >
                              {f.active ? 'يعمل' : 'متوقف'}
                            </button>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={atMax}
                        onClick={() => onBuildOrUpgradeFacility(f.id)}
                        className={`w-full py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                          atMax
                            ? 'bg-[#1e293b] text-[#94a3b8]'
                            : built
                              ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                              : 'bg-[#059669] hover:bg-[#10b981] text-white'
                        }`}
                      >
                        {atMax
                          ? 'الحد الأقصى مكتمل'
                          : built
                            ? `ترقية إلى م.${f.level + 1} (${nextCost.toLocaleString()} د.س)`
                            : `بناء المنشأة 3D (${nextCost.toLocaleString()} د.س)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Core Perimeter, Watchtowers, HQ, Silos & RAW CITY Sectors Health */}
              <div>
                <h3 className="text-sm font-extrabold text-white mb-2.5 flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-[#10b981]" />
                  سلامة الأسوار والبوابات والأبراج وأحياء RAW CITY
                </h3>

                {military.alarmActive && (
                  <div className="p-3.5 rounded-xl bg-[#3f0b14] border border-[#ef4444]/70 flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-[#fca5a5] shrink-0" />
                      <div className="text-xs font-bold text-white">
                        {military.alarmReasonAr || evacuationReasonAr || 'حالة طوارئ وإخلاء نشطة'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClearAlarm}
                      className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10b981] text-white text-xs font-bold cursor-pointer"
                    >
                      إلغاء الإنذار
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {military.buildings.map((b) => {
                    const pct = Math.max(0, Math.min(100, Math.round((b.hp / Math.max(1, b.maxHp)) * 100)));
                    const damaged = b.hp < b.maxHp;
                    const repairCost = Math.max(100, Math.ceil(((b.maxHp - b.hp) / 100) * b.repairCostPer100Hp));
                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border flex flex-col gap-2 ${
                          b.collapsed
                            ? 'bg-[#2a0c10] border-[#ef4444]/65'
                            : damaged
                              ? 'bg-[#1f190c] border-[#f59e0b]/45'
                              : 'bg-[#0b1320] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                            <Hammer className="w-3.5 h-3.5 text-[#94a3b8]" />
                            <span>{b.nameAr}</span>
                          </div>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                              b.collapsed
                                ? 'bg-[#dc2626] text-white'
                                : damaged
                                  ? 'bg-[#d97706] text-black'
                                  : 'bg-[#065f46] text-[#a7f3d0]'
                            }`}
                          >
                            {b.collapsed ? 'منهار!' : damaged ? 'متضرر' : 'سليم 100%'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${b.collapsed ? 'bg-[#ef4444]' : pct < 50 ? 'bg-[#f59e0b]' : 'bg-[#10b981]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#cbd5e1] font-mono-tabular">
                            {b.hp.toLocaleString()} / {b.maxHp.toLocaleString()} HP
                          </span>
                          {damaged ? (
                            <button
                              type="button"
                              onClick={() => onRepairBuilding(b.id)}
                              className="px-2.5 py-1 rounded bg-[#0ea5e9] hover:bg-[#38bdf8] text-[#04101d] font-extrabold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Wrench className="w-3 h-3" />
                              <span>إصلاح ({repairCost.toLocaleString()} د.س)</span>
                            </button>
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#10b981]" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 7: LOGS & REPORTS ==================== */}
          {tab === 'logs' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-[#0e1726] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">إجمالي القذائف المطلقة</div>
                  <div className="text-lg font-extrabold text-[#fdba74]">
                    {military.totalMissilesFired}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1726] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">الأعداء المحيّدون</div>
                  <div className="text-lg font-extrabold text-[#6ee7b7]">
                    {military.totalEnemiesNeutralized}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1726] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">شهداء القاعدة</div>
                  <div className="text-lg font-extrabold text-[#fca5a5]">
                    {military.totalSoldiersLost}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1726] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">قيمة العتاد المفقود بالموت</div>
                  <div className="text-lg font-extrabold text-[#f87171]">
                    {military.totalGearLostValue.toLocaleString()} د.س
                  </div>
                </div>
              </div>

              <div className="bg-[#090f19] border border-white/10 rounded-xl divide-y divide-white/5 max-h-[420px] overflow-y-auto">
                {military.logs.map((entry) => (
                  <div key={entry.id} className="p-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-extrabold text-white">{entry.titleAr}</div>
                      <div className="text-[11px] text-[#94a3b8] mt-0.5">{entry.detailAr}</div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#64748b] shrink-0">
                      {entry.clockLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
