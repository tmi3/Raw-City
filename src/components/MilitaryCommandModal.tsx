import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Flame,
  Ghost,
  Hammer,
  Lock,
  Radio,
  Rocket,
  ScrollText,
  Shield,
  ShoppingCart,
  Sparkles,
  Unlock,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  MilitaryBaseHudSnapshot,
  MilitaryBuildingId,
  MilitaryGearId,
  MilitaryMissileId,
  MilitaryPostId,
  MilitaryTargetRegionId,
  MilitaryWeaponId,
  RawCityCitizenState,
  ShadowCompanion,
} from '../types/game';
import {
  getMilitaryRankSpec,
  getSoldierXpForNextLevel,
  MILITARY_DEFENSE_SYSTEMS_CATALOG,
  MILITARY_GEAR_CATALOG,
  MILITARY_MISSILES_CATALOG,
  MILITARY_POST_ANCHORS,
  MILITARY_WEAPONS_CATALOG,
} from '../world/militaryBaseData';

export type MilitaryBaseModalTab =
  | 'command'
  | 'soldiers'
  | 'shadows'
  | 'shop'
  | 'buildings'
  | 'logs';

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
  onAssignShadow: (shadowId: string, post: MilitaryPostId) => void;
  onRemoveShadow: (shadowId: string) => void;
  onLaunchMissile: (
    missileId: MilitaryMissileId,
    targetId: MilitaryTargetRegionId,
  ) => void;
  onFireDefenseMissile: () => void;
  onTriggerAttackEvent: (targetBuildingId?: MilitaryBuildingId) => void;
  onRepairBuilding: (buildingId: MilitaryBuildingId) => void;
  onToggleGateLock: () => void;
  onSetAutoDefense: (enabled: boolean) => void;
  onSetAutoIntercept: (enabled: boolean) => void;
  onSelectTarget: (targetId: MilitaryTargetRegionId) => void;
  onSelectMissile: (missileId: MilitaryMissileId) => void;
  onClearAlarm: () => void;
  onClose: () => void;
}

const POST_OPTIONS = Object.entries(MILITARY_POST_ANCHORS).map(([id, spec]) => ({
  id: id as MilitaryPostId,
  nameAr: spec.nameAr,
}));

const WEAPON_LIST = Object.values(MILITARY_WEAPONS_CATALOG);
const GEAR_LIST = Object.values(MILITARY_GEAR_CATALOG);
const MISSILE_LIST = Object.values(MILITARY_MISSILES_CATALOG);
const DEFENSE_LIST = Object.values(MILITARY_DEFENSE_SYSTEMS_CATALOG);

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
  onAssignShadow,
  onRemoveShadow,
  onLaunchMissile,
  onFireDefenseMissile,
  onTriggerAttackEvent,
  onRepairBuilding,
  onToggleGateLock,
  onSetAutoDefense,
  onSetAutoIntercept,
  onSelectTarget,
  onSelectMissile,
  onClearAlarm,
  onClose,
}) => {
  const [tab, setTab] = useState<MilitaryBaseModalTab>(initialTab);
  const [recruitWeapon, setRecruitWeapon] = useState<MilitaryWeaponId>('carbine-mk1');
  const [recruitGear, setRecruitGear] = useState<MilitaryGearId>('kevlar-vest');
  const [recruitPost, setRecruitPost] = useState<MilitaryPostId>('training_yard');
  const [citizenFilter, setCitizenFilter] = useState('');
  const [shadowPostSelection, setShadowPostSelection] = useState<Record<string, MilitaryPostId>>({});

  const selectedTarget = useMemo(
    () => military.targets.find((t) => t.id === military.selectedTargetId) ?? military.targets[0],
    [military.targets, military.selectedTargetId],
  );
  const selectedMissileSpec = MILITARY_MISSILES_CATALOG[military.selectedMissileId];

  const recruitedCitizenIds = useMemo(
    () =>
      new Set(
        military.soldiers.filter((s) => s.alive).map((s) => s.recruitedCitizenId),
      ),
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

  const drillUpgradeCost = military.trainingDrillLevel * 1800;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#06090e]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-6xl bg-[#0b111b] border border-[#38bdf8]/35 rounded-2xl shadow-[0_0_50px_rgba(14,165,233,0.22)] flex flex-col max-h-[94vh] overflow-hidden text-[#f1f5f9]">
        {/* Header Command Strip */}
        <div
          className={`px-4 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
            military.alarmActive
              ? 'bg-gradient-to-l from-[#3f0b14] via-[#220a11] to-[#0f172a] border-[#ef4444]/65'
              : 'bg-gradient-to-l from-[#0f2438] via-[#0c1829] to-[#09111d] border-[#38bdf8]/25'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                military.alarmActive
                  ? 'bg-[#ef4444]/20 border-[#ef4444]/70 text-[#fca5a5] animate-pulse'
                  : 'bg-[#0ea5e9]/15 border-[#38bdf8]/50 text-[#38bdf8]'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                غرفة القيادة الاستراتيجية · القاعدة العسكرية (RAW CITY)
                {military.alarmActive && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#dc2626] text-white animate-pulse">
                    إنذار وإخلاء نشط
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-[#94a3b8]">
                مبنى القيادة الموحد · القوة القتالية: {military.totalForcePower.toLocaleString()} ·
                الجنود: {military.aliveSoldiersCount}/24 · الظلال: {military.assignedShadowsCount} ·
                القذائف: {totalMissileCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-lg bg-[#111c2d] border border-[#f59e0b]/40 text-xs font-bold text-[#fde68a]">
              {infiniteCoins ? 'الرصيد: ∞ د.س' : `الرصيد: ${playerCoins.toLocaleString()} د.س`}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق غرفة القيادة"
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
              { id: 'command', label: 'غرفة القيادة والخريطة', Icon: Crosshair },
              { id: 'soldiers', label: `المجندون والتدريب (${military.aliveSoldiersCount})`, Icon: Users },
              { id: 'shadows', label: `الظلال (${military.assignedShadowsCount})`, Icon: Ghost },
              { id: 'shop', label: 'المتجر والمستودع', Icon: ShoppingCart },
              { id: 'buildings', label: 'المباني والإنذار', Icon: Shield },
              { id: 'logs', label: `السجل (${military.logs.length})`, Icon: ScrollText },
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

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* TAB 1: COMMAND & STRATEGIC WAR TABLE MAP */}
          {tab === 'command' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left/Main Tactical Map */}
              <div className="lg:col-span-7 bg-[#09101b] border border-[#38bdf8]/30 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#38bdf8] flex items-center gap-1.5">
                    <Crosshair className="w-4 h-4" />
                    طاولة الاستراتيجية · الخريطة التفاعلية للمدن والأهداف
                  </span>
                  <span className="text-[11px] text-[#94a3b8]">
                    انقر على أي مدينة معادية لتوجيه القذائف
                  </span>
                </div>

                <div className="relative w-full aspect-[16/10] bg-[#060b13] rounded-xl border border-[#1e293b] overflow-hidden">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    {/* Tactical Radar Grid */}
                    <defs>
                      <pattern id="mil-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                        <path
                          d="M 10 0 L 0 0 0 10"
                          fill="none"
                          stroke="#1e3a5f"
                          strokeWidth="0.25"
                          strokeOpacity="0.45"
                        />
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#mil-grid)" />
                    <circle cx="50" cy="54" r="24" fill="none" stroke="#0ea5e9" strokeOpacity="0.2" strokeWidth="0.4" />
                    <circle cx="50" cy="54" r="42" fill="none" stroke="#0ea5e9" strokeOpacity="0.15" strokeWidth="0.4" strokeDasharray="1.5 1.5" />

                    {/* Trajectory line from Base (52, 58) to selected target */}
                    {selectedTarget && (
                      <line
                        x1="52"
                        y1="58"
                        x2={selectedTarget.mapX}
                        y2={selectedTarget.mapY}
                        stroke={selectedMissileSpec ? `#${selectedMissileSpec.accentHex.toString(16).padStart(6, '0')}` : '#f97316'}
                        strokeWidth="0.9"
                        strokeDasharray="2 1.2"
                      />
                    )}

                    {/* Friendly RAW CITY & Military Base */}
                    <g>
                      <rect
                        x="42"
                        y="47"
                        width="16"
                        height="13"
                        rx="1.8"
                        fill="#0c2d48"
                        stroke="#38bdf8"
                        strokeWidth="0.6"
                      />
                      <text x="50" y="52.5" textAnchor="middle" fontSize="3.1" fill="#e0f2fe" fontWeight="800">
                        RAW CITY
                      </text>
                      <circle cx="52" cy="58" r="2.8" fill="#22c55e" stroke="#ecfdf5" strokeWidth="0.6" />
                      <text x="52" y="64" textAnchor="middle" fontSize="2.8" fill="#86efac" fontWeight="700">
                        القاعدة العسكرية
                      </text>
                    </g>

                    {/* Enemy Target Regions */}
                    {military.targets.map((t) => {
                      const isSel = t.id === military.selectedTargetId;
                      const hpPct = Math.round((t.hp / Math.max(1, t.maxHp)) * 100);
                      return (
                        <g
                          key={t.id}
                          className="cursor-pointer"
                          onClick={() => onSelectTarget(t.id)}
                        >
                          {isSel && (
                            <circle
                              cx={t.mapX}
                              cy={t.mapY}
                              r="6.2"
                              fill="none"
                              stroke="#f97316"
                              strokeWidth="0.7"
                              strokeDasharray="1.5 1"
                            />
                          )}
                          <circle
                            cx={t.mapX}
                            cy={t.mapY}
                            r="3.4"
                            fill={t.hp <= 0 ? '#334155' : isSel ? '#ef4444' : '#b91c1c'}
                            stroke={isSel ? '#fde047' : '#fca5a5'}
                            strokeWidth={isSel ? '0.8' : '0.5'}
                          />
                          <text
                            x={t.mapX}
                            y={t.mapY - 4.8}
                            textAnchor="middle"
                            fontSize="2.8"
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

                {/* Target Region Quick Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {military.targets.map((t) => {
                    const isSel = t.id === military.selectedTargetId;
                    const hpPct = Math.max(0, Math.min(100, Math.round((t.hp / Math.max(1, t.maxHp)) * 100)));
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTarget(t.id)}
                        className={`text-right p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          isSel
                            ? 'bg-[#2a1510] border-[#f97316] text-white'
                            : 'bg-[#0e1726] hover:bg-[#132033] border-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span>{t.nameAr}</span>
                          <span className="text-[10px] text-[#fca5a5]">
                            خطر {t.threatRating}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#1e293b] overflow-hidden mb-1">
                          <div
                            className={`h-full ${hpPct <= 0 ? 'bg-slate-500' : 'bg-gradient-to-l from-[#ef4444] to-[#f97316]'}`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-[#94a3b8]">
                          <span>{t.hp <= 0 ? 'محيّد مؤقتاً' : `السلامة: ${t.hp.toLocaleString()} / ${t.maxHp.toLocaleString()}`}</span>
                          <span>ضربات: {t.strikesReceived}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Command Controls & Missile Launcher */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                {/* Missile Stock & Launch Panel */}
                <div className="bg-[#0e1726] border border-[#f97316]/35 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#fdba74] flex items-center gap-1.5">
                      <Rocket className="w-4 h-4" />
                      لوحة إطلاق القذائف الاستراتيجية
                    </span>
                    <span className="text-[11px] font-bold text-[#94a3b8]">
                      الهدف: {selectedTarget?.nameAr}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {MISSILE_LIST.map((m) => {
                      const stock = military.depot.missiles[m.id] ?? 0;
                      const isSel = m.id === military.selectedMissileId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onSelectMissile(m.id)}
                          className={`text-right p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-[#2a170c] border-[#f97316] text-white'
                              : 'bg-[#09111d] hover:bg-[#131f33] border-white/10 text-[#cbd5e1]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold flex items-center gap-1.5">
                              <span>{m.nameAr}</span>
                              {m.warheads > 1 && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#f97316]/20 text-[#fdba74]">
                                  ×{m.warheads} رؤوس
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#94a3b8] truncate">
                              ضرر {m.damage.toLocaleString()} · نطاق {m.blastRadius}م · {m.descriptionAr}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded shrink-0 ${
                              stock > 0
                                ? 'bg-[#064e3b] text-[#6ee7b7]'
                                : 'bg-[#450a0a] text-[#fca5a5]'
                            }`}
                          >
                            مخزون: {stock}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={(military.depot.missiles[military.selectedMissileId] ?? 0) < 1}
                    onClick={() =>
                      selectedTarget && onLaunchMissile(military.selectedMissileId, selectedTarget.id)
                    }
                    className="w-full py-2.5 rounded-xl bg-gradient-to-l from-[#ea580c] to-[#dc2626] hover:from-[#f97316] hover:to-[#ef4444] disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Flame className="w-4 h-4" />
                    <span>
                      إطلاق {selectedMissileSpec?.nameAr} نحو {selectedTarget?.nameAr} (خصم 1 قذيفة)
                    </span>
                  </button>
                </div>

                {/* Base Automation & Emergency Controls */}
                <div className="bg-[#0e1726] border border-[#38bdf8]/25 rounded-xl p-4 flex flex-col gap-2.5">
                  <span className="text-xs font-extrabold text-[#bae6fd] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[#38bdf8]" />
                    الدفاع وحالة القاعدة والإنذار
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSetAutoDefense(!military.autoDefenseEnabled)}
                      className={`p-2 rounded-lg border text-xs font-bold cursor-pointer ${
                        military.autoDefenseEnabled
                          ? 'bg-[#064e3b]/60 border-[#10b981] text-[#a7f3d0]'
                          : 'bg-[#1e293b] border-white/10 text-[#94a3b8]'
                      }`}
                    >
                      الدفاع الآلي: {military.autoDefenseEnabled ? 'مفعّل' : 'متوقف'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetAutoIntercept(!military.autoInterceptMissiles)}
                      className={`p-2 rounded-lg border text-xs font-bold cursor-pointer ${
                        military.autoInterceptMissiles
                          ? 'bg-[#0c4a6e]/70 border-[#38bdf8] text-[#bae6fd]'
                          : 'bg-[#1e293b] border-white/10 text-[#94a3b8]'
                      }`}
                    >
                      الاعتراض الصاروخي: {military.autoInterceptMissiles ? 'تلقائي' : 'يدوي'}
                    </button>

                    <button
                      type="button"
                      onClick={onToggleGateLock}
                      className="p-2 rounded-lg border border-white/15 bg-[#111c2d] hover:bg-[#192840] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {military.gateLocked ? <Lock className="w-3.5 h-3.5 text-[#f87171]" /> : <Unlock className="w-3.5 h-3.5 text-[#4ade80]" />}
                      <span>{military.gateLocked ? 'فتح البوابة الرئيسية' : 'إغلاق البوابة أمنياً'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onFireDefenseMissile}
                      className="p-2 rounded-lg border border-[#38bdf8]/45 bg-[#0f2942] hover:bg-[#163a5c] text-[#e0f2fe] text-xs font-bold cursor-pointer"
                    >
                      اعتراض تهديد بالمدينة
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onTriggerAttackEvent()}
                      className="flex-1 py-2 px-3 rounded-lg bg-[#450a0a] hover:bg-[#691010] border border-[#ef4444]/60 text-[#fecaca] text-xs font-bold cursor-pointer"
                    >
                      محاكاة هجوم صاروخي معادٍ (اختبار الإنذار والأضرار)
                    </button>
                    {military.alarmActive && (
                      <button
                        type="button"
                        onClick={onClearAlarm}
                        className="py-2 px-3 rounded-lg bg-[#065f46] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
                      >
                        إنهاء الإنذار
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SOLDIERS, RECRUITMENT & AUTO-TRAINING */}
          {tab === 'soldiers' && (
            <div className="flex flex-col gap-5">
              {/* Auto-Training Drill Banner */}
              <div className="bg-[#0e1929] border border-[#38bdf8]/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#fbbf24]" />
                    التدريب العسكري التلقائي المستمر · مستوى {military.trainingDrillLevel}/10
                  </h3>
                  <p className="text-xs text-[#94a3b8]">
                    يتدرب جميع الجنود الأحياء ويرتقون بالخبرة والرتب تلقائياً حتى أثناء ابتعادك عن القاعدة.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={military.trainingDrillLevel >= 10}
                  onClick={onUpgradeDrills}
                  className="px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#f59e0b] disabled:opacity-45 text-black font-extrabold text-xs cursor-pointer"
                >
                  {military.trainingDrillLevel >= 10
                    ? 'الحد الأقصى للتدريب'
                    : `ترقية التدريب (${drillUpgradeCost.toLocaleString()} د.س)`}
                </button>
              </div>

              {/* Citizen Enlistment Section */}
              <div className="bg-[#0b1320] border border-white/10 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#6ee7b7] flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" />
                    تجنيد سكان RAW CITY (يُخصم السلاح والدرع تلقائياً من المستودع)
                  </span>
                  <input
                    type="text"
                    value={citizenFilter}
                    onChange={(e) => setCitizenFilter(e.target.value)}
                    placeholder="ابحث باسم المواطن أو الحي..."
                    className="px-3 py-1.5 rounded-lg bg-[#070b12] border border-white/15 text-xs text-white w-56"
                  />
                </div>

                {/* Enlistment Loadout Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#94a3b8] mb-1">السلاح القياسي للتجنيد</label>
                    <select
                      value={recruitWeapon}
                      onChange={(e) => setRecruitWeapon(e.target.value as MilitaryWeaponId)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#070c14] border border-white/15 text-xs text-white"
                    >
                      {WEAPON_LIST.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.nameAr} (بالمخزون: {military.depot.weapons[w.id] ?? 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#94a3b8] mb-1">الدرع والمعدات</label>
                    <select
                      value={recruitGear}
                      onChange={(e) => setRecruitGear(e.target.value as MilitaryGearId)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#070c14] border border-white/15 text-xs text-white"
                    >
                      {GEAR_LIST.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.nameAr} (بالمخزون: {military.depot.gear[g.id] ?? 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#94a3b8] mb-1">موقع التمركز الأولي</label>
                    <select
                      value={recruitPost}
                      onChange={(e) => setRecruitPost(e.target.value as MilitaryPostId)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#070c14] border border-white/15 text-xs text-white"
                    >
                      {POST_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Citizens List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                  {eligibleCitizens.length === 0 ? (
                    <div className="col-span-full text-center py-4 text-xs text-[#64748b]">
                      لا يوجد سكان بالغون متاحون مطابقون للبحث حالياً.
                    </div>
                  ) : (
                    eligibleCitizens.slice(0, 24).map((c) => {
                      const canEquip =
                        (military.depot.weapons[recruitWeapon] ?? 0) > 0 &&
                        (military.depot.gear[recruitGear] ?? 0) > 0;
                      return (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg bg-[#090f19] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{c.nameAr}</div>
                            <div className="text-[10px] text-[#94a3b8] truncate">
                              {c.roleAr} · {c.districtAr}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canEquip}
                            onClick={() =>
                              onRecruitCitizen(
                                c.id,
                                c.nameAr,
                                c.districtAr,
                                recruitWeapon,
                                recruitGear,
                                recruitPost,
                              )
                            }
                            className="px-2.5 py-1 rounded-md bg-[#10b981] hover:bg-[#34d399] disabled:bg-slate-700 disabled:text-slate-400 text-[#031b11] font-extrabold text-[11px] shrink-0 cursor-pointer"
                          >
                            تجنيد
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Active & Fallen Soldiers Roster */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-extrabold text-[#cbd5e1]">
                  سجل الجنود والرتب العسكرية ({military.soldiers.length})
                </h3>
                {military.soldiers.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#090f19] border border-white/10 text-center text-xs text-[#64748b]">
                    لم تجنّد أي جندي بعد — اختر مواطناً من RAW CITY أعلاه لتجهيزه وإدخاله الخدمة.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {military.soldiers.map((s) => {
                      const rankSpec = getMilitaryRankSpec(s.rank);
                      const xpNeeded = getSoldierXpForNextLevel(s.level);
                      const xpPct = Math.min(100, Math.round((s.xp / Math.max(1, xpNeeded)) * 100));
                      const hpPct = Math.min(100, Math.round((s.hp / Math.max(1, s.maxHp)) * 100));
                      return (
                        <div
                          key={s.id}
                          className={`p-3 rounded-xl border flex flex-col gap-2 ${
                            s.alive
                              ? 'bg-[#0d1624] border-[#38bdf8]/25'
                              : 'bg-[#1a0d12] border-[#ef4444]/40 opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                                <span>{s.nameAr}</span>
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] font-black"
                                  style={{
                                    backgroundColor: `${rankSpec.color}26`,
                                    color: rankSpec.color,
                                  }}
                                >
                                  {rankSpec.nameAr}
                                </span>
                                {!s.alive && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#ef4444]/25 text-[#fca5a5] text-[10px]">
                                    شهيد المعركة — عتاده مفقود نهائياً
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[#94a3b8]">
                                مستوى {s.level} · حي {s.originDistrictAr} · قتلى الأعداء: {s.kills}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono-tabular text-[#bae6fd]">
                              HP {Math.round(s.hp)}/{s.maxHp}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div>
                              <div className="flex justify-between text-[#94a3b8] mb-0.5">
                                <span>الصحة</span>
                                <span>{hpPct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div className="h-full bg-[#22c55e]" style={{ width: `${hpPct}%` }} />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-[#94a3b8] mb-0.5">
                                <span>خبرة التدريب</span>
                                <span>{xpPct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div className="h-full bg-[#38bdf8]" style={{ width: `${xpPct}%` }} />
                              </div>
                            </div>
                          </div>

                          {s.alive && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
                              <select
                                value={s.post}
                                onChange={(e) => onAssignSoldierPost(s.id, e.target.value as MilitaryPostId)}
                                className="px-2 py-1 rounded bg-[#070c14] border border-white/15 text-[11px] text-white"
                              >
                                {POST_OPTIONS.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    موقع: {p.nameAr}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={s.weaponId}
                                onChange={(e) =>
                                  onReequipSoldier(s.id, e.target.value as MilitaryWeaponId, s.gearId)
                                }
                                className="px-2 py-1 rounded bg-[#070c14] border border-white/15 text-[11px] text-white"
                              >
                                {WEAPON_LIST.map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {w.nameAr} ({military.depot.weapons[w.id] ?? 0})
                                  </option>
                                ))}
                              </select>
                              <select
                                value={s.gearId}
                                onChange={(e) =>
                                  onReequipSoldier(s.id, s.weaponId, e.target.value as MilitaryGearId)
                                }
                                className="px-2 py-1 rounded bg-[#070c14] border border-white/15 text-[11px] text-white"
                              >
                                {GEAR_LIST.map((g) => (
                                  <option key={g.id} value={g.id}>
                                    {g.nameAr} ({military.depot.gear[g.id] ?? 0})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SHADOW GUARDIANS INSIDE BASE */}
          {tab === 'shadows' && (
            <div className="flex flex-col gap-3">
              <div className="bg-[#120e24] border border-[#a855f7]/35 rounded-xl p-4">
                <h3 className="text-sm font-extrabold text-[#e9d5ff] flex items-center gap-2">
                  <Ghost className="w-4 h-4 text-[#c084fc]" />
                  إدارة وتمركز ظلال اللاعب داخل القاعدة العسكرية
                </h3>
                <p className="text-xs text-[#cbd5e1] mt-1">
                  عيّن ظلالك المملوكة في نقاط الحراسة أو القيادة أو البوابة للدفاع الآلي عن القاعدة بجانب الجنود.
                </p>
              </div>

              {ownedShadows.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#090f19] border border-white/10 text-center text-xs text-[#94a3b8]">
                  لا تمتلك ظلالاً مستخلصة بعد — اهزم الزعماء أو استخلص الظلال لتتمكن من تمركزها في القاعدة.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ownedShadows.map((sh) => {
                    const assigned = military.shadowAssignments.find((a) => a.shadowId === sh.id);
                    const targetPost = shadowPostSelection[sh.id] ?? assigned?.post ?? 'gate';
                    return (
                      <div
                        key={sh.id}
                        className={`p-3.5 rounded-xl border flex flex-col gap-2.5 ${
                          assigned
                            ? 'bg-[#1a1030] border-[#a855f7]/60'
                            : 'bg-[#0b1320] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs font-extrabold text-white flex items-center gap-2">
                              <span>{sh.nameAr}</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#a855f7]/25 text-[#e9d5ff] text-[10px]">
                                رتبة {sh.rank} · Lv.{sh.level}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#94a3b8]">
                              هجوم: {sh.attackPower.toLocaleString()} · صحة: {sh.maxHp.toLocaleString()}
                            </div>
                          </div>
                          {assigned && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#064e3b] text-[#6ee7b7]">
                              متمركز: {MILITARY_POST_ANCHORS[assigned.post].nameAr}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={targetPost}
                            onChange={(e) =>
                              setShadowPostSelection((prev) => ({
                                ...prev,
                                [sh.id]: e.target.value as MilitaryPostId,
                              }))
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#070b12] border border-white/15 text-xs text-white"
                          >
                            {POST_OPTIONS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nameAr}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onAssignShadow(sh.id, targetPost)}
                            className="px-3 py-1.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-xs font-bold cursor-pointer"
                          >
                            {assigned ? 'تغيير الموقع' : 'تمركز'}
                          </button>
                          {assigned && (
                            <button
                              type="button"
                              onClick={() => onRemoveShadow(sh.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#3f1421] hover:bg-[#5c1b2e] text-[#fecaca] text-xs font-bold cursor-pointer"
                            >
                              سحب
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MILITARY SHOP & FINITE DEPOT INVENTORY */}
          {tab === 'shop' && (
            <div className="flex flex-col gap-5">
              {/* Missiles */}
              <div className="bg-[#0c1421] border border-[#f97316]/30 rounded-xl p-4">
                <h3 className="text-sm font-extrabold text-[#fdba74] mb-3 flex items-center gap-2">
                  <Rocket className="w-4 h-4" />
                  متجر القذائف والصواريخ الخيالية (استهلاك فوري من المخزون)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {MISSILE_LIST.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-lg bg-[#080d16] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white">
                          {m.nameAr}{' '}
                          <span className="text-[#34d399]">(المخزون: {military.depot.missiles[m.id] ?? 0})</span>
                        </div>
                        <div className="text-[10px] text-[#94a3b8]">
                          ضرر {m.damage.toLocaleString()} · {m.warheads} رأس · السعر {m.price.toLocaleString()} د.س
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onBuyStockItem('missile', m.id, 1)}
                          className="px-2.5 py-1 rounded bg-[#ea580c] hover:bg-[#f97316] text-white text-[11px] font-bold cursor-pointer"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyStockItem('missile', m.id, 5)}
                          className="px-2.5 py-1 rounded bg-[#c2410c] hover:bg-[#ea580c] text-white text-[11px] font-bold cursor-pointer"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weapons */}
              <div className="bg-[#0c1421] border border-[#38bdf8]/25 rounded-xl p-4">
                <h3 className="text-sm font-extrabold text-[#bae6fd] mb-3">
                  الأسلحة العسكرية للجنود (تُخصم عند التجنيد ولا تُسترجع عند موت الجندي)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {WEAPON_LIST.map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-lg bg-[#080d16] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white">
                          {w.nameAr}{' '}
                          <span className="text-[#38bdf8]">(المخزون: {military.depot.weapons[w.id] ?? 0})</span>
                        </div>
                        <div className="text-[10px] text-[#94a3b8]">
                          هجوم +{w.attackBonus} · مدى {w.range}م · السعر {w.price.toLocaleString()} د.س
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onBuyStockItem('weapon', w.id, 1)}
                          className="px-2.5 py-1 rounded bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-[11px] font-bold cursor-pointer"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyStockItem('weapon', w.id, 5)}
                          className="px-2.5 py-1 rounded bg-[#0369a1] hover:bg-[#0284c7] text-white text-[11px] font-bold cursor-pointer"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gear & Defense Systems */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#0c1421] border border-[#10b981]/25 rounded-xl p-4">
                  <h3 className="text-sm font-extrabold text-[#6ee7b7] mb-3">دروع ومعدات الجنود</h3>
                  <div className="flex flex-col gap-2">
                    {GEAR_LIST.map((g) => (
                      <div
                        key={g.id}
                        className="p-2.5 rounded-lg bg-[#080d16] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {g.nameAr}{' '}
                            <span className="text-[#6ee7b7]">(المخزون: {military.depot.gear[g.id] ?? 0})</span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8]">
                            +{g.hpBonus} HP · دفاع +{g.defenseBonus} · {g.price.toLocaleString()} د.س
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onBuyStockItem('gear', g.id, 1)}
                            className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#10b981] text-white text-[11px] font-bold cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyStockItem('gear', g.id, 5)}
                            className="px-2.5 py-1 rounded bg-[#047857] hover:bg-[#059669] text-white text-[11px] font-bold cursor-pointer"
                          >
                            +5
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#0c1421] border border-[#a855f7]/30 rounded-xl p-4">
                  <h3 className="text-sm font-extrabold text-[#e9d5ff] mb-3">
                    أنظمة الدفاع الآلية والدرع الواقي
                  </h3>
                  <div className="flex flex-col gap-2">
                    {DEFENSE_LIST.map((d) => (
                      <div
                        key={d.id}
                        className="p-2.5 rounded-lg bg-[#080d16] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {d.nameAr}{' '}
                            <span className="text-[#c084fc]">
                              (الشحنات: {military.depot.defenses[d.id] ?? 0})
                            </span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8]">
                            +{d.maxCharges} شحنة · {d.descriptionAr} · {d.price.toLocaleString()} د.س
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBuyStockItem('defense', d.id, 1)}
                          className="px-3 py-1 rounded bg-[#7e22ce] hover:bg-[#9333ea] text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          شراء (+{d.maxCharges})
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BUILDING HEALTH, COLLAPSE & EMERGENCY EVACUATION */}
          {tab === 'buildings' && (
            <div className="flex flex-col gap-4">
              {military.alarmActive && (
                <div className="p-4 rounded-xl bg-[#3f0b14] border border-[#ef4444]/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-[#fca5a5] shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-white">
                        {military.alarmReasonAr || 'حالة طوارئ وإخلاء للسكان نشطة'}
                      </div>
                      <div className="text-[11px] text-[#fecaca]">
                        {evacuationReasonAr || 'يتجه المدنيون حالياً إلى أماكنهم الآمنة في RAW CITY.'}
                      </div>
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
                  const repairCost = Math.max(120, Math.ceil(((b.maxHp - b.hp) / 100) * b.repairCostPer100Hp));
                  return (
                    <div
                      key={b.id}
                      className={`p-3.5 rounded-xl border flex flex-col gap-2 ${
                        b.collapsed
                          ? 'bg-[#2a0c10] border-[#ef4444]/65'
                          : damaged
                            ? 'bg-[#1f190c] border-[#f59e0b]/45'
                            : 'bg-[#0b1320] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                            <Hammer className="w-3.5 h-3.5 text-[#94a3b8]" />
                            <span>{b.nameAr}</span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8]">
                            {b.zone === 'base' ? 'منشأة القاعدة العسكرية' : 'قطاع من أحياء RAW CITY'}
                          </div>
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
                          {b.collapsed ? 'منهار!' : damaged ? 'متضرر' : 'سليم'}
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${
                            b.collapsed
                              ? 'bg-[#ef4444]'
                              : pct < 50
                                ? 'bg-[#f59e0b]'
                                : 'bg-[#10b981]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#cbd5e1] font-mono-tabular">
                          الصحة: {b.hp.toLocaleString()} / {b.maxHp.toLocaleString()} ({pct}%)
                        </span>
                        {damaged && (
                          <button
                            type="button"
                            onClick={() => onRepairBuilding(b.id)}
                            className="px-2.5 py-1 rounded-md bg-[#0ea5e9] hover:bg-[#38bdf8] text-[#04101d] font-extrabold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Wrench className="w-3 h-3" />
                            <span>إصلاح ({repairCost.toLocaleString()} د.س)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: OPERATIONS & STOCK LOGS */}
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

              <div className="bg-[#090f19] border border-white/10 rounded-xl divide-y divide-white/5 max-h-[380px] overflow-y-auto">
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
