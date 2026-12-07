import React, { useMemo, useState } from 'react';
import {
  Compass,
  Crown,
  Ghost,
  Lock,
  Shield,
  Sword,
  Target,
  Users,
  X,
} from 'lucide-react';
import {
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestHudSnapshot,
  CityConquestStationId,
  ShadowCompanion,
} from '../types/game';
import {
  CITY_CONQUEST_STATIONS,
  FORMATION_LABELS_AR,
  ORDER_LABELS_AR,
} from '../world/cityConquestData';

interface CityConquestCommandModalProps {
  conquest: CityConquestHudSnapshot;
  shadows: ShadowCompanion[];
  onAssignShadowStation: (
    shadowId: string,
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ) => void;
  onAssignAllShadowsStation: (
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ) => void;
  onUnassignShadow: (shadowId: string) => void;
  onSetArmyFormation: (formation: CityConquestFormation) => void;
  onSetArmyOrder: (order: CityConquestArmyOrder, customTarget?: { x: number; z: number } | null) => void;
  onAssignArmyUnitStation: (
    unitId: string,
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ) => void;
  onClose: () => void;
}

const STATION_LIST: Array<{ id: CityConquestStationId; labelAr: string }> = [
  { id: 'palace', labelAr: 'حماية القصر' },
  { id: 'north_wall', labelAr: 'السور الشمالي' },
  { id: 'south_wall', labelAr: 'السور الجنوبي' },
  { id: 'east_wall', labelAr: 'السور الشرقي' },
  { id: 'west_wall', labelAr: 'السور الغربي' },
  { id: 'towers', labelAr: 'حماية الأبراج' },
  { id: 'main_gate', labelAr: 'حماية البوابة والمداخل' },
  { id: 'plaza', labelAr: 'ساحة النصر' },
  { id: 'follow_player', labelAr: 'مرافقة الملك (أنت)' },
];

export const CityConquestCommandModal: React.FC<CityConquestCommandModalProps> = ({
  conquest,
  shadows,
  onAssignShadowStation,
  onAssignAllShadowsStation,
  onUnassignShadow,
  onSetArmyFormation,
  onSetArmyOrder,
  onAssignArmyUnitStation,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'shadows' | 'army'>('shadows');
  const [selectedShadowId, setSelectedShadowId] = useState<string>('ALL');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('ALL');

  const assignmentByShadowId = useMemo(() => {
    const map = new Map<string, (typeof conquest.shadowAssignments)[number]>();
    for (const sa of conquest.shadowAssignments) {
      map.set(sa.shadowId, sa);
    }
    return map;
  }, [conquest.shadowAssignments]);

  const toSvg = (v: number) => v + 80;

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * 160;
    const svgY = ((e.clientY - rect.top) / rect.height) * 160;
    const lx = Math.max(-72, Math.min(72, Math.round(svgX - 80)));
    const lz = Math.max(-72, Math.min(72, Math.round(svgY - 80)));

    if (activeTab === 'shadows') {
      if (selectedShadowId === 'ALL') {
        onAssignAllShadowsStation('attack_mission', lx, lz);
      } else {
        onAssignShadowStation(selectedShadowId, 'attack_mission', lx, lz);
      }
    } else if (conquest.conquered) {
      if (selectedUnitId === 'ALL') {
        onSetArmyOrder('charge_target', { x: lx, z: lz });
      } else {
        onAssignArmyUnitStation(selectedUnitId, 'attack_mission', lx, lz);
      }
    }
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0b0907]/90">
      <div className="w-full max-w-5xl bg-[#16120e] border border-[#f59e0b]/30 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#f5f0e8]/10 bg-[#1c1610]">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#fbbf24]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#f5f0e8]">
                خريطة القيادة التكتيكية · SHADOW CITY DEFENSE & COMMAND
              </h2>
              <p className="text-[11px] text-[#b8ae9e]">
                {conquest.rulerTitleAr} · انقر على أي نقطة في الخريطة لتوجيه الظلال أو الجيش مباشرة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق خريطة القيادة"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#b8ae9e] hover:text-[#f5f0e8] hover:bg-[#2a2117] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Interactive Tactical Map */}
          <div className="lg:col-span-5 p-4 flex flex-col gap-3 border-b lg:border-b-0 lg:border-l border-[#f5f0e8]/10 bg-[#130f0c]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#fbbf24] flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                خريطة CITY CONQUEST التفاعلية
              </span>
              <span className="text-[11px] text-[#9e9484]">
                انقر لنشر {activeTab === 'shadows' ? 'الظل المحدد' : 'الجيش'}
              </span>
            </div>

            <div className="relative aspect-square w-full max-w-[380px] mx-auto bg-[#1b1712] rounded-lg border border-[#f59e0b]/25 overflow-hidden">
              <svg
                viewBox="0 0 160 160"
                className="w-full h-full cursor-crosshair select-none"
                onClick={handleMapClick}
              >
                {/* Perimeter Walls */}
                <rect
                  x={toSvg(-74)}
                  y={toSvg(-72)}
                  width={148}
                  height={144}
                  fill="#231e17"
                  stroke="#d4a359"
                  strokeWidth={2}
                />
                {/* Royal Avenues */}
                <line x1={toSvg(0)} y1={toSvg(-24)} x2={toSvg(0)} y2={toSvg(72)} stroke="#7c1d24" strokeWidth={5} />
                <line x1={toSvg(-70)} y1={toSvg(10)} x2={toSvg(70)} y2={toSvg(10)} stroke="#4c4337" strokeWidth={5} />

                {/* Royal Palace */}
                <rect
                  x={toSvg(-26)}
                  y={toSvg(-65)}
                  width={52}
                  height={40}
                  rx={2}
                  fill={conquest.conquered ? '#064e3b' : '#450a0a'}
                  fillOpacity={0.75}
                  stroke="#fbbf24"
                  strokeWidth={1.3}
                />
                <text x={toSvg(0)} y={toSvg(-44)} textAnchor="middle" fontSize="6" fill="#fde68a" fontWeight="700">
                  القصر الملكي
                </text>

                {/* Plaza Fountain */}
                <circle cx={toSvg(0)} cy={toSvg(10)} r={10} fill="#0e7490" fillOpacity={0.45} stroke="#38bdf8" strokeWidth={0.8} />
                <text x={toSvg(0)} y={toSvg(12)} textAnchor="middle" fontSize="4.8" fill="#bae6fd">
                  الساحة
                </text>

                {/* 4 Watchtowers */}
                {[
                  [-70, -70],
                  [70, -70],
                  [-70, 70],
                  [70, 70],
                ].map(([tx, tz], i) => (
                  <rect
                    key={i}
                    x={toSvg(tx) - 4}
                    y={toSvg(tz) - 4}
                    width={8}
                    height={8}
                    fill="#d97706"
                    stroke="#fef3c7"
                    strokeWidth={0.7}
                  />
                ))}

                {/* Main Gate Label */}
                <rect x={toSvg(-8)} y={toSvg(69)} width={16} height={5} fill="#fbbf24" />
                <text x={toSvg(0)} y={toSvg(66)} textAnchor="middle" fontSize="4.6" fill="#fde68a">
                  البوابة
                </text>

                {/* Custom Target Ring */}
                {conquest.customTarget && (
                  <circle
                    cx={toSvg(conquest.customTarget.x)}
                    cy={toSvg(conquest.customTarget.z)}
                    r={6}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={1.2}
                    strokeDasharray="2 1.5"
                  />
                )}

                {/* Army, King, Shadows & Player Markers */}
                {conquest.mapMarkers.map((mk) => {
                  const mx = toSvg(mk.x);
                  const mz = toSvg(mk.z);
                  if (mk.kind === 'player') {
                    return (
                      <g key={mk.id} transform={`translate(${mx}, ${mz})`}>
                        <polygon points="0,-4.5 3.4,3.5 0,1.6 -3.4,3.5" fill="#ffffff" stroke="#000" strokeWidth={0.8} />
                      </g>
                    );
                  }
                  if (mk.kind === 'king') {
                    return (
                      <g key={mk.id} transform={`translate(${mx}, ${mz})`}>
                        <circle r={4.6} fill="#dc2626" stroke="#fde047" strokeWidth={1.2} />
                      </g>
                    );
                  }
                  if (mk.kind === 'boss_shadow') {
                    return (
                      <g key={mk.id} transform={`translate(${mx}, ${mz})`}>
                        <polygon points="0,-4.2 3.8,0 0,4.2 -3.8,0" fill="#d946ef" stroke="#fdf4ff" strokeWidth={0.9} />
                      </g>
                    );
                  }
                  if (mk.kind === 'shadow') {
                    return (
                      <circle
                        key={mk.id}
                        cx={mx}
                        cy={mz}
                        r={2.8}
                        fill="#8b5cf6"
                        stroke="#ede9fe"
                        strokeWidth={0.8}
                      />
                    );
                  }
                  return (
                    <circle
                      key={mk.id}
                      cx={mx}
                      cy={mz}
                      r={2.2}
                      fill={conquest.conquered ? '#10b981' : '#f43f5e'}
                      stroke="#14110d"
                      strokeWidth={0.6}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Map Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] text-[#cbd5e1] px-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" /> أنت
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6] inline-block" /> ظل عادي
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rotate-45 bg-[#d946ef] inline-block" /> ظل زعيم
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full inline-block ${
                    conquest.conquered ? 'bg-[#10b981]' : 'bg-[#f43f5e]'
                  }`}
                />{' '}
                الجيش ({conquest.armyAlive})
              </div>
            </div>
          </div>

          {/* Right Command Panel */}
          <div className="lg:col-span-7 p-4 flex flex-col gap-3">
            {/* Tabs */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setActiveTab('shadows')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer transition-colors ${
                  activeTab === 'shadows'
                    ? 'bg-[#3b1d5e] border-[#a855f7] text-[#f3e8ff]'
                    : 'bg-[#1c1610] border-[#f5f0e8]/10 text-[#b8ae9e] hover:bg-[#251e16]'
                }`}
              >
                <Ghost className="w-4 h-4" />
                <span>دفاع وقيادة الظلال ({conquest.assignedShadowsCount}/{shadows.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('army')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer transition-colors ${
                  activeTab === 'army'
                    ? 'bg-[#064e3b] border-[#10b981] text-[#d1fae5]'
                    : 'bg-[#1c1610] border-[#f5f0e8]/10 text-[#b8ae9e] hover:bg-[#251e16]'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>قيادة الجيش الملكي ({conquest.armyAlive}/{conquest.armyTotal})</span>
              </button>
            </div>

            {activeTab === 'shadows' ? (
              <div className="flex flex-col gap-3">
                {/* Shadow Target Selector */}
                <div className="bg-[#1b1612] border border-[#f5f0e8]/10 rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#e9d5ff]">
                      1. اختر الظل أو ظل الزعيم ({shadows.length} متاح)
                    </span>
                    <button
                      onClick={() => setSelectedShadowId('ALL')}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                        selectedShadowId === 'ALL'
                          ? 'bg-[#7c3aed] text-white'
                          : 'bg-[#2a2233] text-[#d8b4fe]'
                      }`}
                    >
                      توجيه الكل معاً
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {shadows.map((sh) => {
                      const assigned = assignmentByShadowId.get(sh.id);
                      const isSelected = selectedShadowId === sh.id;
                      return (
                        <div
                          key={sh.id}
                          onClick={() => setSelectedShadowId(sh.id)}
                          className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#311c52] border-[#c084fc]'
                              : 'bg-[#141019] border-[#f5f0e8]/10 hover:bg-[#21192d]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {sh.isBossShadow && <Crown className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />}
                              <span className="text-xs font-bold text-[#f5f0e8] truncate">
                                {sh.nameAr}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#c4b5fd]">
                              رتبة {sh.rank} {sh.isBossShadow ? '· ظل زعيم' : ''} ·{' '}
                              {assigned ? CITY_CONQUEST_STATIONS[assigned.station]?.nameAr : 'غير مكلّف'}
                            </span>
                          </div>
                          {assigned && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onUnassignShadow(sh.id);
                              }}
                              className="px-2 py-1 rounded bg-[#3b151e] text-[#fda4af] text-[10px] font-bold cursor-pointer"
                            >
                              سحب
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Station Quick Assignment */}
                <div className="bg-[#1b1612] border border-[#f5f0e8]/10 rounded-lg p-3 flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#fbbf24]">
                    2. تعيين موقع ومهمة الدفاع / المرافقة
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STATION_LIST.map((st) => (
                      <button
                        key={st.id}
                        onClick={() => {
                          if (selectedShadowId === 'ALL') {
                            onAssignAllShadowsStation(st.id);
                          } else {
                            onAssignShadowStation(selectedShadowId, st.id);
                          }
                        }}
                        className="min-h-[42px] px-2.5 py-2 rounded-lg bg-[#241c2c] hover:bg-[#362745] border border-[#a855f7]/35 text-[11px] font-bold text-[#f3e8ff] cursor-pointer text-center"
                      >
                        {st.labelAr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {!conquest.conquered ? (
                  <div className="p-5 rounded-lg bg-[#291315] border border-[#f43f5e]/40 text-center flex flex-col items-center gap-2">
                    <Lock className="w-7 h-7 text-[#fda4af]" />
                    <h3 className="text-sm font-bold text-[#ffe4e6]">الجيش تحت قيادة الملك أوريليوس حالياً</h3>
                    <p className="text-xs text-[#fecdd3]">
                      اهزم الملك أوريليوس الأول (200,000,000 HP) داخل CITY CONQUEST لتنتقل قيادة الجيش الملكي الكاملة إليك تلقائياً!
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Formations */}
                    <div className="bg-[#1b1612] border border-[#f5f0e8]/10 rounded-lg p-3 flex flex-col gap-2">
                      <span className="text-xs font-bold text-[#6ee7b7] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        تشكيلة الجيش الملكي
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(Object.keys(FORMATION_LABELS_AR) as CityConquestFormation[]).map((f) => (
                          <button
                            key={f}
                            onClick={() => onSetArmyFormation(f)}
                            className={`min-h-[42px] px-2 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                              conquest.armyFormation === f
                                ? 'bg-[#065f46] border-[#34d399] text-white'
                                : 'bg-[#141a18] border-[#f5f0e8]/10 text-[#cbd5e1] hover:bg-[#1e2924]'
                            }`}
                          >
                            {FORMATION_LABELS_AR[f]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Army Orders */}
                    <div className="bg-[#1b1612] border border-[#f5f0e8]/10 rounded-lg p-3 flex flex-col gap-2">
                      <span className="text-xs font-bold text-[#fbbf24] flex items-center gap-1.5">
                        <Sword className="w-3.5 h-3.5" />
                        أوامر ومهام الكتائب
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(Object.keys(ORDER_LABELS_AR) as CityConquestArmyOrder[]).map((ord) => (
                          <button
                            key={ord}
                            onClick={() => onSetArmyOrder(ord)}
                            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer text-right ${
                              conquest.armyOrder === ord
                                ? 'bg-[#78350f] border-[#fbbf24] text-[#fef3c7]'
                                : 'bg-[#1c1712] border-[#f5f0e8]/10 text-[#d6cbb9] hover:bg-[#282119]'
                            }`}
                          >
                            {ORDER_LABELS_AR[ord]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Army Roster */}
                    <div className="bg-[#1b1612] border border-[#f5f0e8]/10 rounded-lg p-3 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#e2e8f0]">
                          الوحدات ({conquest.armyAlive} نشطة)
                          {conquest.armyRankCounts
                            ? ` · S:${conquest.armyRankCounts.S} · SS:${conquest.armyRankCounts.SS} · SSS:${conquest.armyRankCounts.SSS}`
                            : ''}
                        </span>
                        <button
                          onClick={() => setSelectedUnitId('ALL')}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            selectedUnitId === 'ALL' ? 'bg-[#059669] text-white' : 'bg-[#262626] text-[#cbd5e1]'
                          }`}
                        >
                          كل الجيش
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
                        {conquest.armyUnits.map((u) => {
                          const r = u.rank ?? 'S';
                          const rankCls =
                            r === 'SSS'
                              ? 'bg-[#701a75] text-[#f5d0fe] border-[#e879f9]/50'
                              : r === 'SS'
                                ? 'bg-[#78350f] text-[#fde68a] border-[#f59e0b]/50'
                                : 'bg-[#0c4a6e] text-[#bae6fd] border-[#38bdf8]/40';
                          return (
                            <button
                              key={u.id}
                              onClick={() => setSelectedUnitId(u.id)}
                              className={`p-1.5 rounded border text-right text-[11px] cursor-pointer ${
                                selectedUnitId === u.id
                                  ? 'bg-[#064e3b] border-[#34d399] text-white'
                                  : 'bg-[#13110f] border-[#f5f0e8]/10 text-[#d6cbb9]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold truncate">{u.nameAr}</span>
                                <span className={`px-1 rounded text-[9px] font-mono-tabular font-extrabold border shrink-0 ${rankCls}`}>
                                  {r}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#94a3b8] font-mono-tabular">
                                HP {u.hp.toLocaleString('en-US')}/{u.maxHp.toLocaleString('en-US')}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
