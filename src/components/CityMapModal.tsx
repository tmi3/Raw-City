import React from 'react';
import { Crown, Home, Lock, MapPin, Navigation, Shield, Store, X } from 'lucide-react';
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
  onOpenMilitaryBase?: () => void;
  onClose: () => void;
}

export const CityMapModal: React.FC<CityMapModalProps> = ({
  hud,
  onTeleport,
  onTeleportBuilding,
  onTeleportHouse,
  onEnterCityConquest,
  onExitCityConquest,
  onOpenMilitaryBase,
  onClose,
}) => {
  const toSvgX = (val: number) => val + 90;
  const toSvgY = (val: number) => val + 82;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0a08]/88"
    >
      <div className="w-full max-w-4xl bg-[#161310] border border-[#f5f0e8]/15 rounded-xl shadow-2xl overflow-y-auto md:overflow-hidden flex flex-col md:flex-row max-h-[92vh]">
        {/* Map SVG */}
        <div className="p-4 md:p-6 flex-1 flex flex-col gap-3 border-b md:border-b-0 md:border-l border-[#f5f0e8]/10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5f0e8]">خريطة العالم المفتوح · KIRO CITY و CITY CONQUEST</h2>
              <p className="text-xs text-[#9e9484]">المدينتان متصلتان بطريق ملكي مباشر · انقر للانتقال السريع</p>
            </div>
            <span className="text-xs font-mono-tabular text-[#d4a359]">
              {hud.discoveredCount}/{hud.totalLandmarks} مكتشف
            </span>
          </div>

          <div className="relative aspect-[184/366] w-full max-w-[195px] md:max-w-[265px] max-h-[40vh] md:max-h-[66vh] mx-auto bg-[#1e1a15] rounded-lg border border-[#f5f0e8]/10 overflow-hidden">
            <svg viewBox="0 0 184 366" className="w-full h-full">
              {/* KIRO CITY Perimeter */}
              <rect
                x={toSvgX(-78)}
                y={toSvgY(-76)}
                width={168}
                height={145}
                fill="#201b16"
                fillOpacity={0.35}
                stroke="#f5f0e8"
                strokeOpacity={0.18}
                strokeWidth={0.8}
              />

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

              {/* Hama River Channel (x = 56..68, z = -76..69) & Bridges (z = -28, +25) */}
              <rect x={toSvgX(56)} y={toSvgY(-76)} width={12} height={145} fill="#255d6e" fillOpacity={0.85} />
              <rect x={toSvgX(54)} y={toSvgY(-31)} width={16} height={6} fill="#cbb999" />
              <rect x={toSvgX(54)} y={toSvgY(22)} width={16} height={6} fill="#cbb999" />

              {/* Main Paved Asphalt Road Network & Lane Markings */}
              <line x1={toSvgX(0)} y1={toSvgY(-76)} x2={toSvgX(0)} y2={toSvgY(69)} stroke="#2b2d31" strokeWidth={10.2} />
              <line x1={toSvgX(-84)} y1={toSvgY(14)} x2={toSvgX(-18)} y2={toSvgY(14)} stroke="#2b2d31" strokeWidth={9.6} />
              <line x1={toSvgX(-52.5)} y1={toSvgY(-28)} x2={toSvgX(-52.5)} y2={toSvgY(14)} stroke="#2b2d31" strokeWidth={7.0} />
              <line x1={toSvgX(-64)} y1={toSvgY(-28.5)} x2={toSvgX(86)} y2={toSvgY(-28.5)} stroke="#2b2d31" strokeWidth={9.8} />
              <line x1={toSvgX(6)} y1={toSvgY(26.8)} x2={toSvgX(88)} y2={toSvgY(26.8)} stroke="#2b2d31" strokeWidth={7.4} />
              <line x1={toSvgX(-72)} y1={toSvgY(48.0)} x2={toSvgX(52)} y2={toSvgY(48.0)} stroke="#2b2d31" strokeWidth={8.0} />
              <line x1={toSvgX(-86)} y1={toSvgY(-10)} x2={toSvgX(-4)} y2={toSvgY(-10)} stroke="#2b2d31" strokeWidth={7.2} />
              <line x1={toSvgX(-28)} y1={toSvgY(-62)} x2={toSvgX(-28)} y2={toSvgY(-28)} stroke="#2b2d31" strokeWidth={6.0} />
              <line x1={toSvgX(38.5)} y1={toSvgY(-66)} x2={toSvgX(38.5)} y2={toSvgY(-28)} stroke="#2b2d31" strokeWidth={5.4} />

              {/* Dashed center markings */}
              <line x1={toSvgX(0)} y1={toSvgY(-74)} x2={toSvgX(0)} y2={toSvgY(68)} stroke="#f5f0e8" strokeOpacity={0.5} strokeWidth={0.55} strokeDasharray="2.5 2.5" />
              <line x1={toSvgX(-82)} y1={toSvgY(14)} x2={toSvgX(-20)} y2={toSvgY(14)} stroke="#fbbf24" strokeOpacity={0.65} strokeWidth={0.5} strokeDasharray="2.5 2.5" />
              <line x1={toSvgX(-60)} y1={toSvgY(-28.5)} x2={toSvgX(84)} y2={toSvgY(-28.5)} stroke="#f5f0e8" strokeOpacity={0.45} strokeWidth={0.5} strokeDasharray="2.5 2.5" />
              <line x1={toSvgX(8)} y1={toSvgY(26.8)} x2={toSvgX(86)} y2={toSvgY(26.8)} stroke="#c084fc" strokeOpacity={0.55} strokeWidth={0.45} strokeDasharray="2.2 2.2" />

              {/* District Labels */}
              <text x={toSvgX(-52)} y={toSvgY(0.5)} textAnchor="middle" fontSize="4.2" fill="#fcd34d" fontWeight="800">
                منطقة المحلات التجارية
              </text>
              <text x={toSvgX(20)} y={toSvgY(40.5)} textAnchor="middle" fontSize="3.9" fill="#d8b4fe" fontWeight="800">
                التطويرات والظلال
              </text>
              <text x={toSvgX(0)} y={toSvgY(-44)} textAnchor="middle" fontSize="4.3" fill="#fca5a5" fontWeight="800">
                منطقة الزعماء وساحات التحدي
              </text>

              {/* Connecting Royal Highway between KIRO CITY South Gate (z=69) and CITY CONQUEST Main Gate (z=124) */}
              <rect x={toSvgX(-7)} y={toSvgY(69)} width={14} height={56} fill="#2b2d31" />
              <rect x={toSvgX(-1.4)} y={toSvgY(69)} width={2.8} height={56} fill="#991b1b" fillOpacity={0.8} />
              <line x1={toSvgX(-7)} y1={toSvgY(69)} x2={toSvgX(-7)} y2={toSvgY(124)} stroke="#d97706" strokeWidth={0.9} />
              <line x1={toSvgX(7)} y1={toSvgY(69)} x2={toSvgX(7)} y2={toSvgY(124)} stroke="#d97706" strokeWidth={0.9} />

              {/* Military Boulevard (x: -22..18, z: 88..96) linking War Commander HQ (-16, 92) & Military Base (18..66, 72..114) */}
              <rect x={toSvgX(-22)} y={toSvgY(88)} width={40} height={8} fill="#2b2d31" />
              <line x1={toSvgX(-20)} y1={toSvgY(92)} x2={toSvgX(18)} y2={toSvgY(92)} stroke="#38bdf8" strokeOpacity={0.65} strokeWidth={0.55} strokeDasharray="2.5 2.2" />

              {/* 100-Floor Citadel Physical Structure inside KIRO CITY (x: -91..-53, z: 75..109) */}
              <line x1={toSvgX(-53)} y1={toSvgY(92)} x2={toSvgX(-7)} y2={toSvgY(92)} stroke="#a855f7" strokeOpacity={0.75} strokeWidth={3.2} />
              <rect
                x={toSvgX(-90)}
                y={toSvgY(75)}
                width={37}
                height={34}
                rx={3}
                fill="#160926"
                fillOpacity={0.94}
                stroke={hud.citadel?.entryUnlocked ? '#c084fc' : '#f43f5e'}
                strokeWidth={1.6}
              />
              <circle
                cx={toSvgX(-72)}
                cy={toSvgY(92)}
                r={7.5}
                fill="#3b0764"
                fillOpacity={0.7}
                stroke="#e879f9"
                strokeWidth={1.1}
              />
              <text
                x={toSvgX(-72)}
                y={toSvgY(83)}
                textAnchor="middle"
                fontSize="4.2"
                fill="#f5d0fe"
                fontWeight="800"
              >
                قلعة الـ100 طابق
              </text>
              <text
                x={toSvgX(-72)}
                y={toSvgY(104)}
                textAnchor="middle"
                fontSize="3.8"
                fill={hud.citadel?.entryUnlocked ? '#6ee7b7' : '#fda4af'}
                fontWeight="800"
              >
                {hud.citadel?.entryUnlocked ? 'مفتوحة (K+)' : 'مقفلة · K+'}
              </text>
              <rect
                x={toSvgX(18)}
                y={toSvgY(72)}
                width={48}
                height={42}
                rx={2}
                fill="#0b1b26"
                fillOpacity={0.92}
                stroke={hud.militaryBase?.alarmActive ? '#ef4444' : '#38bdf8'}
                strokeWidth={1.6}
              />
              {/* Integrated HQ/Command Building & Silos */}
              <rect x={toSvgX(52)} y={toSvgY(76)} width={12} height={24} fill="#1e293b" stroke="#38bdf8" strokeWidth={0.6} />
              <circle cx={toSvgX(30)} cy={toSvgY(108)} r={2.2} fill="#f97316" />
              <circle cx={toSvgX(36)} cy={toSvgY(108)} r={2.2} fill="#f97316" />
              <circle cx={toSvgX(42)} cy={toSvgY(108)} r={2.2} fill="#f97316" />
              {[
                { x: 18, z: 72 },
                { x: 66, z: 72 },
                { x: 18, z: 114 },
                { x: 66, z: 114 },
              ].map((mt, idx) => (
                <rect
                  key={`mil-tower-${idx}`}
                  x={toSvgX(mt.x) - 2}
                  y={toSvgY(mt.z) - 2}
                  width={4}
                  height={4}
                  fill="#38bdf8"
                />
              ))}
              <text
                x={toSvgX(42)}
                y={toSvgY(91)}
                textAnchor="middle"
                fontSize="4.8"
                fill="#bae6fd"
                fontWeight="800"
              >
                المنطقة العسكرية
              </text>

              {/* CITY CONQUEST Neighboring Walled Kingdom (x: -74..74, z: 124..268) */}
              <rect
                x={toSvgX(-74)}
                y={toSvgY(124)}
                width={148}
                height={144}
                rx={3}
                fill={hud.cityConquest?.conquered ? '#0d2619' : '#261a10'}
                fillOpacity={0.86}
                stroke={hud.cityConquest?.conquered ? '#10b981' : '#f59e0b'}
                strokeWidth={2.2}
              />
              {/* CITY CONQUEST Internal Boulevards */}
              <rect x={toSvgX(-6)} y={toSvgY(124)} width={12} height={106} fill="#78350f" fillOpacity={0.75} />
              <rect x={toSvgX(-64)} y={toSvgY(190)} width={128} height={12} fill="#78350f" fillOpacity={0.6} />
              {/* Central Fountain Plaza */}
              <circle cx={toSvgX(0)} cy={toSvgY(196)} r={10} fill="#0ea5e9" fillOpacity={0.35} stroke="#fbbf24" strokeWidth={0.9} />
              {/* Royal Palace */}
              <rect
                x={toSvgX(-24)}
                y={toSvgY(222)}
                width={48}
                height={34}
                rx={2}
                fill="#451a03"
                stroke="#fbbf24"
                strokeWidth={1.1}
              />
              <text
                x={toSvgX(0)}
                y={toSvgY(241)}
                textAnchor="middle"
                fontSize="5.2"
                fill="#fde68a"
                fontWeight="800"
              >
                القصر الملكي
              </text>
              {/* Fortress Corner & Gate Towers */}
              {[
                { x: -72, z: 126 },
                { x: 72, z: 126 },
                { x: -72, z: 266 },
                { x: 72, z: 266 },
                { x: -13, z: 124 },
                { x: 13, z: 124 },
              ].map((tw, idx) => (
                <rect
                  key={`cc-tower-${idx}`}
                  x={toSvgX(tw.x) - 3.2}
                  y={toSvgY(tw.z) - 3.2}
                  width={6.4}
                  height={6.4}
                  fill="#fbbf24"
                  stroke="#1c140b"
                  strokeWidth={0.8}
                />
              ))}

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

              {/* Enterable Shops, Home & City Management Office */}
              {BUILDING_MAP_MARKERS.map((bm) => (
                <g
                  key={bm.id}
                  className="cursor-pointer"
                  onClick={() => onTeleportBuilding(bm)}
                >
                  <rect
                    x={toSvgX(bm.x) - (bm.kind === 'city_management_office' ? 4.4 : 3.6)}
                    y={toSvgY(bm.z) - (bm.kind === 'city_management_office' ? 4.4 : 3.6)}
                    width={bm.kind === 'city_management_office' ? 8.8 : 7.2}
                    height={bm.kind === 'city_management_office' ? 8.8 : 7.2}
                    rx={1.5}
                    fill={
                      bm.kind === 'home'
                        ? '#41a66a'
                        : bm.kind === 'shadow_evolution'
                          ? '#a855f7'
                          : bm.kind === 'war_commander'
                            ? '#facc15'
                            : bm.kind === 'city_management_office'
                              ? '#38bdf8'
                              : '#69c6e8'
                    }
                    stroke="#161310"
                    strokeWidth={0.9}
                  />
                  {bm.kind === 'city_management_office' && (
                    <text
                      x={toSvgX(bm.x)}
                      y={toSvgY(bm.z) - 6.5}
                      textAnchor="middle"
                      fontSize="5"
                      fill="#bae6fd"
                      fontWeight="700"
                    >
                      إدارة المدينة
                    </text>
                  )}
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
                const isGojoArena = lm.id === 'm-rank-gojo-arena';
                const isAstralEsplanade = lm.id === 'astral-titan-esplanade';
                const isRagnaGate = lm.id === 'ragna-underground-gate';
                const isMuzanTunnel = lm.id === 'muzan-secret-tunnel';
                const isCitadel = lm.id === 'hundred-floor-citadel';
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={() => onTeleport(lm)}
                  >
                    {isCitadel && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={8.4}
                        fill="#581c87"
                        fillOpacity={0.35}
                        stroke="#e879f9"
                        strokeWidth={1.1}
                        strokeDasharray="2.2 1.4"
                      />
                    )}
                    {isGojoArena && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={8.4}
                        fill="#0284c7"
                        fillOpacity={0.3}
                        stroke="#38bdf8"
                        strokeWidth={1.0}
                        strokeDasharray="2.2 1.4"
                      />
                    )}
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
                    {isRagnaGate && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={8.0}
                        fill="#881337"
                        fillOpacity={0.32}
                        stroke="#f43f5e"
                        strokeWidth={0.95}
                        strokeDasharray="2 1.2"
                      />
                    )}
                    {isMuzanTunnel && (
                      <circle
                        cx={toSvgX(lm.position.x)}
                        cy={toSvgY(lm.position.z)}
                        r={8.2}
                        fill="#4c0519"
                        fillOpacity={0.42}
                        stroke="#e11d48"
                        strokeWidth={1.0}
                        strokeDasharray="2 1.2"
                      />
                    )}
                    <circle
                      cx={toSvgX(lm.position.x)}
                      cy={toSvgY(lm.position.z)}
                      r={isCitadel || isGojoArena || isAstralEsplanade || isRagnaGate || isMuzanTunnel ? 5.8 : isSecondGate ? 5.6 : isBossGate || isSasukeArena ? 5.2 : 4.5}
                      fill={
                        isCitadel
                          ? '#7e22ce'
                          : isGojoArena
                            ? '#0284c7'
                            : isMuzanTunnel
                              ? '#7f1d1d'
                              : isRagnaGate
                                ? '#9f1239'
                                : isAstralEsplanade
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
                        isCitadel
                          ? '#f5d0fe'
                          : isGojoArena
                            ? '#bae6fd'
                            : isMuzanTunnel
                              ? '#fecdd3'
                              : isRagnaGate
                                ? '#ffe4e6'
                                : isAstralEsplanade
                                  ? '#f43f5e'
                                  : isSasukeArena
                                    ? '#fca5a5'
                                    : isSecondGate
                                      ? '#ff4d6d'
                                      : '#161310'
                      }
                      strokeWidth={isCitadel || isGojoArena || isMuzanTunnel || isRagnaGate || isAstralEsplanade || isSecondGate || isSasukeArena ? 1.5 : 1.1}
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
                      x={isAstralEsplanade ? toSvgX(lm.position.x) - 8 : toSvgX(lm.position.x)}
                      y={toSvgY(lm.position.z) - (isCitadel || isGojoArena || isAstralEsplanade || isRagnaGate || isMuzanTunnel ? 9.5 : 6.5)}
                      textAnchor="middle"
                      fontSize="5.2"
                      fill={
                        isCitadel
                          ? '#f5d0fe'
                          : isGojoArena
                            ? '#7dd3fc'
                            : isMuzanTunnel
                              ? '#fecdd3'
                              : isRagnaGate
                                ? '#ffe4e6'
                                : isAstralEsplanade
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

              {/* Neighboring CITY CONQUEST Main Gate Marker */}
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
                  y={toSvgY(CITY_CONQUEST_SURFACE_PORTAL.z) + 12.5}
                  textAnchor="middle"
                  fontSize="5.4"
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
        <div className="w-full md:w-80 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-5 py-3 md:py-4 border-b border-[#f5f0e8]/10 shrink-0">
            <span className="text-xs font-bold text-[#b8ae9e]">المتاجر والمعالم</span>
            <button
              onClick={onClose}
              aria-label="إغلاق الخريطة"
              className="p-1 text-[#a89e8e] hover:text-[#f5f0e8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 max-h-[38vh] md:max-h-[540px]">
            {onOpenMilitaryBase && (
              <div className="p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 mb-1 bg-gradient-to-l from-[#0a2334] to-[#0b1320] hover:from-[#0f3147] hover:to-[#111e33] border-[#38bdf8]/65">
                <button
                  type="button"
                  onClick={() => {
                    const baseLm = LANDMARKS.find((l) => l.id === 'military-base-hq');
                    if (baseLm) onTeleport(baseLm);
                  }}
                  className="flex-1 text-right cursor-pointer flex items-center gap-2 min-w-0"
                >
                  <Shield className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-extrabold text-[#e0f2fe] truncate">
                      الانتقال السريع إلى القاعدة العسكرية
                    </span>
                    <span className="text-[10px] text-[#7dd3fc]/85 truncate">
                      مملوكة للاعب · غرفة القيادة · جنود ({hud.militaryBase?.aliveSoldiersCount ?? 0}) · قذائف
                    </span>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenMilitaryBase}
                    className="px-2 py-0.5 rounded bg-[#0ea5e9] hover:bg-[#38bdf8] text-[#04101d] text-[10px] font-extrabold cursor-pointer"
                  >
                    القيادة
                  </button>
                  <Navigation className="w-3.5 h-3.5 text-[#38bdf8] shrink-0 pointer-events-none" />
                </div>
              </div>
            )}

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
                        ? 'انتقال سريع إلى KIRO CITY'
                        : 'انتقال سريع إلى CITY CONQUEST'}
                    </span>
                    <span className="text-[10px] text-[#fde68a]/80 truncate">
                      {hud.cityConquest?.conquered
                        ? 'مملوكة لك · تحكّم بالظلال والجيش'
                        : 'مدينة مجاورة مسوّرة · زعيم: 50,000,000 HP'}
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
                            : bm.kind === 'city_management_office'
                              ? 'text-[#38bdf8]'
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
              const isGojoArena = lm.id === 'm-rank-gojo-arena';
              const isAstralEsplanade = lm.id === 'astral-titan-esplanade';
              const isRagnaGate = lm.id === 'ragna-underground-gate';
              const isMuzanTunnel = lm.id === 'muzan-secret-tunnel';
              const isCitadel = lm.id === 'hundred-floor-citadel';
              return (
                <button
                  key={lm.id}
                  onClick={() => onTeleport(lm)}
                  className={`text-right p-3 rounded-lg transition-colors cursor-pointer flex flex-col gap-1 border ${
                    isCitadel
                      ? 'bg-gradient-to-l from-[#260b47] to-[#12071f] hover:from-[#340f61] hover:to-[#1a0b2e] border-[#c084fc]/80'
                      : isGojoArena
                        ? 'bg-gradient-to-l from-[#0a2942] to-[#121833] hover:from-[#0f385c] hover:to-[#1a2247] border-[#38bdf8]/80'
                        : isMuzanTunnel
                          ? 'bg-gradient-to-l from-[#2d0611] to-[#13070b] hover:from-[#3d0817] hover:to-[#1d0a10] border-[#e11d48]/80'
                          : isRagnaGate
                            ? 'bg-gradient-to-l from-[#360714] to-[#1a0a10] hover:from-[#4a091c] hover:to-[#240d15] border-[#f43f5e]/75'
                            : isAstralEsplanade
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
                          isCitadel
                            ? 'text-[#e879f9]'
                            : isGojoArena
                              ? 'text-[#38bdf8]'
                              : isMuzanTunnel
                                ? 'text-[#fb7185]'
                                : isRagnaGate
                                  ? 'text-[#fb7185]'
                                  : isAstralEsplanade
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
                      {isCitadel && (
                        <span className="px-1.5 py-0.5 rounded bg-[#3b0764] border border-[#c084fc]/60 text-[9px] font-bold text-[#f5d0fe]">
                          {hud.citadel?.entryUnlocked ? 'مفتوحة (K+)' : 'مقفلة · K+'}
                        </span>
                      )}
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
