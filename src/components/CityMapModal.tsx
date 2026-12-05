import React from 'react';
import { Crown, Home, Lock, MapPin, Navigation, Store, X } from 'lucide-react';
import { HouseId, HudSnapshot, LandmarkInfo } from '../types/game';
import { BUILDING_MAP_MARKERS, BuildingMapMarker } from '../world/buildings';
import { DISTRICTS, LANDMARKS } from '../world/cityData';
import { CITY_CONQUEST_SURFACE_PORTAL } from '../world/cityConquestData';
import { HOUSE_CATALOG } from '../world/houses';

interface CityMapModalProps {
  hud: HudSnapshot;
  onTeleport: (landmark: LandmarkInfo) => void;
  onTeleportBuilding: (building: BuildingMapMarker) => void;
  onTeleportHouse?: (houseId: HouseId) => void;
  onEnterCityConquest?: () => void;
  onExitCityConquest?: () => void;
  onClose: () => void;
}

export const CityMapModal: React.FC<CityMapModalProps> = ({
  hud,
  onTeleport,
  onTeleportBuilding,
  onTeleportHouse,
  onEnterCityConquest,
  onExitCityConquest,
  onClose,
}) => {
  const toSvgX = (val: number) => val + 88;
  const toSvgY = (val: number) => val + 78;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0a08]/88"
    >
      <div className="w-full max-w-4xl bg-[#161310] border border-[#f5f0e8]/15 rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[92vh]">
        {/* Map SVG */}
        <div className="p-6 flex-1 flex flex-col gap-3 border-b md:border-b-0 md:border-l border-[#f5f0e8]/10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5f0e8]">خريطة المدينة الخام</h2>
              <p className="text-xs text-[#9e9484]">انقر على أي معلم أو متجر للانتقال إليه مباشرة</p>
            </div>
            <span className="text-xs font-mono-tabular text-[#d4a359]">
              {hud.discoveredCount}/{hud.totalLandmarks} مكتشف
            </span>
          </div>

          <div className="relative aspect-[180/184] w-full max-w-[420px] mx-auto bg-[#1e1a15] rounded-lg border border-[#f5f0e8]/10 overflow-hidden">
            <svg viewBox="0 0 180 184" className="w-full h-full">
              {DISTRICTS.map((d) => (
                <rect
                  key={d.id}
                  x={toSvgX(d.minX)}
                  y={toSvgY(d.minZ)}
                  width={d.maxX - d.minX}
                  height={d.maxZ - d.minZ}
                  fill={d.accentColor}
                  fillOpacity={0.12}
                  stroke={d.accentColor}
                  strokeOpacity={0.32}
                  strokeWidth={0.7}
                />
              ))}

              {/* Hama River Channel (x = 56..68) & Bridges (z = -28, +26) */}
              <rect x={toSvgX(56)} y={0} width={12} height={184} fill="#255d6e" fillOpacity={0.85} />
              <rect x={toSvgX(54)} y={toSvgY(-31)} width={16} height={6} fill="#cbb999" />
              <rect x={toSvgX(54)} y={toSvgY(23)} width={16} height={6} fill="#cbb999" />

              {/* Main Roads */}
              <line x1={toSvgX(0)} y1={toSvgY(-72)} x2={toSvgX(0)} y2={toSvgY(86)} stroke="#49453e" strokeWidth={8} />
              <line x1={toSvgX(-34)} y1={toSvgY(-28)} x2={toSvgX(54)} y2={toSvgY(-28)} stroke="#49453e" strokeWidth={7} />

              {/* Aleppo Citadel Plateau */}
              <rect
                x={toSvgX(-76)}
                y={toSvgY(-64)}
                width={28}
                height={28}
                fill="#c2a97e"
                fillOpacity={0.38}
                stroke="#d9c08c"
                strokeWidth={1.1}
              />

              {/* Enterable Shops & Home */}
              {BUILDING_MAP_MARKERS.map((bm) => (
                <g
                  key={bm.id}
                  className="cursor-pointer"
                  onClick={() => onTeleportBuilding(bm)}
                >
                  <rect
                    x={toSvgX(bm.x) - 3.6}
                    y={toSvgY(bm.z) - 3.6}
                    width={7.2}
                    height={7.2}
                    rx={1.5}
                    fill={
                      bm.kind === 'home'
                        ? '#41a66a'
                        : bm.kind === 'shadow_evolution'
                          ? '#a855f7'
                          : bm.kind === 'war_commander'
                            ? '#facc15'
                            : '#69c6e8'
                    }
                    stroke="#161310"
                    strokeWidth={0.9}
                  />
                </g>
              ))}

              {/* Purchasable Real Estate Houses (Medium & Master) */}
              {HOUSE_CATALOG.map((house) => {
                const owned = hud.ownedHouses?.includes(house.id) ?? false;
                return (
                  <g
                    key={house.id}
                    className="cursor-pointer"
                    onClick={() => onTeleportHouse?.(house.id)}
                  >
                    <rect
                      x={toSvgX(house.mapX) - 4.4}
                      y={toSvgY(house.mapZ) - 4.4}
                      width={8.8}
                      height={8.8}
                      rx={2}
                      fill={owned ? house.accentColor : '#3a3444'}
                      stroke={owned ? '#ffffff' : '#94a3b8'}
                      strokeWidth={1.1}
                    />
                    <text
                      x={toSvgX(house.mapX)}
                      y={toSvgY(house.mapZ) - 6.4}
                      textAnchor="middle"
                      fontSize="5"
                      fill={owned ? '#fde68a' : '#cbd5e1'}
                      fontWeight="700"
                    >
                      {house.id === 'master-house' ? 'بيت الماستر' : 'البيت المتوسط'}
                    </text>
                  </g>
                );
              })}

              {LANDMARKS.map((lm) => {
                const discovered = hud.discoveredIds.includes(lm.id);
                const isBossGate = lm.id === 'boss-arena-gate';
                const isSecondGate = lm.id === 'second-boss-gate';
                const isSasukeArena = lm.id === 'sasuke-arena';
                const isAstralEsplanade = lm.id === 'astral-titan-esplanade';
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={() => onTeleport(lm)}
                  >
                    {isAstralEsplanade && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={8.4}
                        fill="#7e22ce"
                        fillOpacity={0.28}
                        stroke="#c084fc"
                        strokeWidth={0.9}
                        strokeDasharray="2.2 1.4"
                      />
                    )}
                    <circle
                      cx={toSvgX(lm.position.x)}
                      cy={toSvgY(lm.position.z)}
                      r={isAstralEsplanade ? 5.8 : isSecondGate ? 5.6 : isBossGate || isSasukeArena ? 5.2 : 4.5}
                      fill={
                        isAstralEsplanade
                          ? '#2e0844'
                          : isSasukeArena
                            ? '#dc2626'
                            : isSecondGate
                              ? '#c026d3'
                              : isBossGate
                                ? '#38d9ff'
                                : discovered
                                  ? '#d4a359'
                                  : '#575046'
                      }
                      stroke={
                        isAstralEsplanade
                          ? '#f43f5e'
                          : isSasukeArena
                            ? '#fca5a5'
                            : isSecondGate
                              ? '#ff4d6d'
                              : '#161310'
                      }
                      strokeWidth={isAstralEsplanade || isSecondGate || isSasukeArena ? 1.5 : 1.1}
                    />
                    {isAstralEsplanade && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={2.1}
                        fill="#f43f5e"
                      />
                    )}
                    <text
                      x={toSvgX(lm.position.x)}
                      y={toSvgY(lm.position.z) - (isAstralEsplanade ? 9.5 : 6.5)}
                      textAnchor="middle"
                      fontSize="5.2"
                      fill={
                        isAstralEsplanade
                          ? '#fecdd3'
                          : isSasukeArena
                            ? '#fca5a5'
                            : isSecondGate
                              ? '#f5b8ff'
                              : isBossGate
                                ? '#7ef3ff'
                                : '#f5f0e8'
                      }
                      fontWeight="700"
                    >
                      {lm.arabicName.split(' ').slice(0, 3).join(' ')}
                    </text>
                  </g>
                );
              })}

              {/* Royal City Conquest Surface Portal Marker */}
              <g
                className="cursor-pointer"
                onClick={() => onEnterCityConquest?.()}
              >
                <circle
                  cx={toSvgX(CITY_CONQUEST_SURFACE_PORTAL.x)}
                  cy={toSvgY(CITY_CONQUEST_SURFACE_PORTAL.z)}
                  r={7.5}
                  fill="#b45309"
                  fillOpacity={0.28}
                  stroke="#fbbf24"
                  strokeWidth={1.1}
                  strokeDasharray="2.2 1.4"
                />
                <circle
                  cx={toSvgX(CITY_CONQUEST_SURFACE_PORTAL.x)}
                  cy={toSvgY(CITY_CONQUEST_SURFACE_PORTAL.z)}
                  r={4.8}
                  fill={hud.cityConquest?.conquered ? '#15803d' : '#f59e0b'}
                  stroke="#fffbeb"
                  strokeWidth={1.2}
                />
                <text
                  x={toSvgX(CITY_CONQUEST_SURFACE_PORTAL.x)}
                  y={toSvgY(CITY_CONQUEST_SURFACE_PORTAL.z) - 8.5}
                  textAnchor="middle"
                  fontSize="5"
                  fill="#fde68a"
                  fontWeight="800"
                >
                  CITY CONQUEST
                </text>
              </g>

              <g
                transform={`translate(${toSvgX(hud.playerX)}, ${toSvgY(hud.playerZ)}) rotate(${hud.headingDeg})`}
              >
                <polygon points="0,-5.5 3.6,4 0,2 -3.6,4" fill="#ffffff" stroke="#14110d" strokeWidth={0.9} />
              </g>
            </svg>
          </div>
        </div>

        {/* Landmarks & Shops Directory */}
        <div className="w-full md:w-80 flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#f5f0e8]/10">
            <span className="text-xs font-bold text-[#b8ae9e]">المتاجر والمعالم</span>
            <button
              onClick={onClose}
              aria-label="إغلاق الخريطة"
              className="p-1 text-[#a89e8e] hover:text-[#f5f0e8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 max-h-[450px]">
            {(onEnterCityConquest || onExitCityConquest) && (
              <button
                type="button"
                onClick={() =>
                  hud.inCityConquest ? onExitCityConquest?.() : onEnterCityConquest?.()
                }
                className={`text-right p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 mb-1 ${
                  hud.inCityConquest
                    ? 'bg-[#1a1612] hover:bg-[#262018] border-[#38bdf8]/55'
                    : 'bg-gradient-to-l from-[#33220a] to-[#1e1508] hover:from-[#452e0d] hover:to-[#291d0b] border-[#fbbf24]/65'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Crown className="w-4 h-4 text-[#fbbf24] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-extrabold text-[#fef3c7] truncate">
                      {hud.inCityConquest
                        ? 'العودة إلى RAW CITY'
                        : 'دخول مدينة الغزو · CITY CONQUEST'}
                    </span>
                    <span className="text-[10px] text-[#fde68a]/80 truncate">
                      {hud.cityConquest?.conquered
                        ? 'مملوكة لك · تحكّم بالظلال والجيش'
                        : 'مدينة ملكية فخمة · زعيم: 50,000,000 HP'}
                    </span>
                  </div>
                </div>
                <Navigation className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
              </button>
            )}

            <span className="text-[11px] font-bold text-[#69c6e8] px-1">المتاجر والمنزل</span>
            {BUILDING_MAP_MARKERS.map((bm) => (
              <button
                key={bm.id}
                onClick={() => onTeleportBuilding(bm)}
                className="text-right p-2.5 rounded-lg bg-[#191612] hover:bg-[#241f19] border border-[#f5f0e8]/10 transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-[#f5f0e8] flex items-center gap-1.5">
                  <Store
                    className={`w-3.5 h-3.5 ${
                      bm.kind === 'home'
                        ? 'text-[#6bd498]'
                        : bm.kind === 'shadow_evolution'
                          ? 'text-[#c084fc]'
                          : bm.kind === 'war_commander'
                            ? 'text-[#facc15]'
                            : 'text-[#69c6e8]'
                    }`}
                  />
                  {bm.nameAr}
                </span>
                <Navigation className="w-3 h-3 text-[#9e9484] shrink-0" />
              </button>
            ))}

            <span className="text-[11px] font-bold text-[#fbbf24] px-1 pt-2">
              المنازل والعقارات
            </span>
            {HOUSE_CATALOG.map((house) => {
              const owned = hud.ownedHouses?.includes(house.id) ?? false;
              const isActive = hud.activeHomeId === house.id;
              return (
                <button
                  key={house.id}
                  onClick={() => onTeleportHouse?.(house.id)}
                  className="text-right p-2.5 rounded-lg bg-[#191612] hover:bg-[#241f19] border border-[#f5f0e8]/10 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-[#f5f0e8] flex items-center gap-1.5 min-w-0">
                    {owned ? (
                      <Home
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: house.accentColor }}
                      />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#94a3b8] shrink-0" />
                    )}
                    <span className="truncate">{house.nameAr}</span>
                  </span>
                  <span className="text-[10px] font-bold shrink-0 text-[#d4a359]">
                    {isActive ? 'الرسبون' : owned ? 'مملوك' : 'مقفل'}
                  </span>
                </button>
              );
            })}

            <span className="text-[11px] font-bold text-[#d4a359] px-1 pt-2">المعالم والأحياء</span>
            {LANDMARKS.map((lm) => {
              const discovered = hud.discoveredIds.includes(lm.id);
              const isSecondGate = lm.id === 'second-boss-gate';
              const isSasukeArena = lm.id === 'sasuke-arena';
              const isAstralEsplanade = lm.id === 'astral-titan-esplanade';
              return (
                <button
                  key={lm.id}
                  onClick={() => onTeleport(lm)}
                  className={`text-right p-3 rounded-lg transition-colors cursor-pointer flex flex-col gap-1 border ${
                    isAstralEsplanade
                      ? 'bg-gradient-to-l from-[#260836] to-[#1a081d] hover:from-[#340b4a] hover:to-[#240a28] border-[#f43f5e]/65'
                      : isSasukeArena
                        ? 'bg-[#281014] hover:bg-[#38141a] border-[#ef4444]/55'
                        : isSecondGate
                          ? 'bg-[#22112a] hover:bg-[#2d1638] border-[#c026d3]/55'
                          : 'bg-[#1d1915] hover:bg-[#26211c] border-[#f5f0e8]/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f5f0e8] flex items-center gap-1.5">
                      <MapPin
                        className={`w-3.5 h-3.5 ${
                          isAstralEsplanade
                            ? 'text-[#f43f5e]'
                            : isSasukeArena
                              ? 'text-[#f87171]'
                              : isSecondGate
                                ? 'text-[#e879f9]'
                                : discovered
                                  ? 'text-[#d4a359]'
                                  : 'text-[#6e665b]'
                        }`}
                      />
                      {lm.arabicName}
                    </span>
                    <Navigation className="w-3 h-3 text-[#9e9484] shrink-0" />
                  </div>
                  <span className="text-[11px] text-[#9e9484] leading-snug">
                    {lm.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
