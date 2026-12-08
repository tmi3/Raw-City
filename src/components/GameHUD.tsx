import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Clock,
  Code2,
  Coins,
  Compass,
  Crosshair,
  Crown,
  DoorOpen,
  Eye,
  Ghost,
  Hammer,
  Heart,
  Home,
  Landmark,
  Lock,
  Map,
  Menu,
  MessageSquare,
  Mountain,
  PackageOpen,
  Pause,
  Radio,
  Save,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Store,
  Sword,
  Swords,
  Trees,
  Tv,
  Wind,
  Zap,
} from 'lucide-react';
import { getItemImageUrl } from '../systems/itemThumbnails';
import {
  FloatingDamageEvent,
  GameItem,
  GameSettings,
  HudSnapshot,
  LandmarkInfo,
} from '../types/game';
import { BASIC_HOODIE_ITEM, BASIC_SWORD_ITEM, VOID_DESTROYER_SWORD_PRICE } from '../world/items';

export interface ItemCollectionNotice {
  id: number;
  item: GameItem;
  countAdded: number;
}

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  isPaused: boolean;
  isMobileMode: boolean;
  discoveredToast: LandmarkInfo | null;
  saveFeedback: string | null;
  collectedNotice: ItemCollectionNotice | null;
  floatingDamages: FloatingDamageEvent[];
  onResume: () => void;
  onPause: () => void;
  onOpenMap: () => void;
  onOpenInventory: () => void;
  onOpenShadows: () => void;
  onQuickSummonShadow: () => void;
  onOpenSettings: () => void;
  onInteractWorld: () => void;
  onExtractShadow: () => void;
  onExitBuilding: () => void;
  onClaimStarterChest: (equipImmediately: boolean) => void;
  onTriggerAttack: () => void;
  onTriggerSpecial: () => void;
  onTriggerGuardianCombo: () => void;
  onTriggerDodge: () => void;
  onManualSave: () => void;
  onReturnToMenu: () => void;
  onOpenSurveillance?: () => void;
  onOpenTvFromSofa?: () => void;
  onStandUpFromSofa?: () => void;
  worldModeLabel?: string | null;
  isCloudSignedIn?: boolean;
  onOpenDeveloperStudio?: () => void;
  onOpenOwnerAdmin?: () => void;
  onEnterCityConquest?: () => void;
  onExitCityConquest?: () => void;
  onOpenCityConquestCommand?: () => void;
  onOpenCityConquestEconomy?: () => void;
  onOpenMilitaryBase?: (
    tab?: 'command' | 'missiles' | 'armory' | 'soldiers' | 'shadows' | 'expansion' | 'build_repair' | 'shop' | 'buildings' | 'logs',
  ) => void;
  onOpenSoldierControl?: () => void;
}

const GameHUDInner: React.FC<GameHUDProps> = ({
  hud,
  settings,
  isPaused,
  isMobileMode,
  discoveredToast,
  saveFeedback,
  collectedNotice,
  floatingDamages,
  onResume,
  onPause,
  onOpenMap,
  onOpenInventory,
  onOpenShadows,
  onQuickSummonShadow,
  onOpenSettings,
  onInteractWorld,
  onExtractShadow,
  onExitBuilding,
  onClaimStarterChest,
  onTriggerAttack,
  onTriggerSpecial,
  onTriggerGuardianCombo,
  onTriggerDodge,
  onManualSave,
  onReturnToMenu,
  onOpenSurveillance,
  onOpenTvFromSofa,
  onStandUpFromSofa,
  worldModeLabel,
  isCloudSignedIn = false,
  onOpenDeveloperStudio,
  onOpenOwnerAdmin,
  onExitCityConquest,
  onOpenCityConquestCommand,
  onOpenCityConquestEconomy,
  onOpenMilitaryBase,
  onOpenSoldierControl,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isPaused) setMenuOpen(false);
  }, [isPaused]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const isLowHp = hpPct <= 30;
  const energyPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const isLowEnergy = energyPct < 25;
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNextLevel)) * 100));
  const rescueActive = Boolean(hud.rescueState?.active);

  const awaitingStarterClaim = hud.starterChestOpened && !hud.starterChestClaimed;

  const cdReady = hud.abilityCooldownRemaining <= 0.05;
  const hoodieAbilityActive = hud.isGuardianAnimeComboActive || hud.isGuardianThunderActive;
  const hoodieComboReady =
    hud.isGuardianHoodieEquipped &&
    !hoodieAbilityActive &&
    hud.hoodieAbilityCooldownRemaining <= 0.05;
  const anyShadowSummoned = hud.summonedShadowIds.length > 0;
  const extractionActive = Boolean(hud.foundingExtraction?.active);
  const invasionActive = Boolean(
    hud.boss?.invasionPhase && hud.boss.invasionPhase !== 'idle' && hud.boss.invasionPhase !== 'victory',
  );
  const bossActive =
    hud.boss &&
    (((hud.boss.bossId === 'sasuke-boss' ||
      hud.boss.bossId === 'elemental-monster' ||
      hud.boss.bossId === 'muzan-guard' ||
      hud.boss.bossId === 'k-plus-boss') &&
      hud.boss.status === 'dormant') ||
      hud.boss.status === 'awakening' ||
      hud.boss.status === 'fighting' ||
      hud.boss.status === 'transforming' ||
      invasionActive ||
      Boolean(hud.boss.awaitingFoundingExtraction) ||
      Boolean(hud.boss.awaitingDarknessExtraction) ||
      Boolean(hud.boss.awaitingAstralExtraction) ||
      (hud.boss.bossId === 'muzan-guard' && hud.boss.status === 'defeated') ||
      (hud.boss.status === 'defeated' && Boolean(hud.boss.phaseBannerAr)));
  const bossHpPct = hud.boss
    ? Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))
    : 0;
  const mainGiant = hud.boss?.mainGiant ?? null;
  const mainGiantHpPct = mainGiant
    ? Math.max(0, Math.min(100, (mainGiant.hp / Math.max(1, mainGiant.maxHp)) * 100))
    : 0;
  const tojiInvasion = hud.tojiInvasion ?? null;
  const tojiInvasionActive = Boolean(
    tojiInvasion?.active &&
      !tojiInvasion.defeated &&
      !hud.inBossArena &&
      !hud.inSecondBossWorld &&
      !hud.inRandomGateWorld &&
      !hud.inAstralDimension &&
      !hud.inRagnaArena &&
      !hud.inMuzanTunnel &&
      !hud.inKPlusGateArena &&
      !hud.inCityConquest,
  );
  const tojiHpPct = tojiInvasion
    ? Math.max(0, Math.min(100, (tojiInvasion.hp / Math.max(1, tojiInvasion.maxHp)) * 100))
    : 0;
  const damagedAfterTojiCount =
    tojiInvasion?.defeated && hud.militaryBase?.buildings
      ? hud.militaryBase.buildings.filter((b) => b.collapsed || b.hp < b.maxHp).length
      : 0;

  const cinematicHidden = Boolean(hud.inBossGateCinematic || hud.astralPortalTransition?.active);

  return (
    <>
      {/* Low-HP subtle border warning vignette */}
      {!isPaused && !cinematicHidden && isLowHp && (
        <div className="fixed inset-0 z-5 pointer-events-none border-4 border-[#d93829]/45" />
      )}

      {/* Projected Screen-Space Floating Damage Numbers, NPC Speech Bubbles & Health Bars */}
      {!isPaused && !extractionActive && !cinematicHidden && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.towerBeaconScreen && (
              <div
                data-testid="tower-beacon-marker"
                style={{
                  left: `${hud.towerBeaconScreen.x}px`,
                  top: `${hud.towerBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_18px_rgba(56,217,255,0.45)] ${
                  hud.towerBeaconScreen.onScreen
                    ? 'bg-[#081726]/92 border-[#38d9ff]/80 text-[#9ff4ff]'
                    : 'bg-[#081726]/86 border-[#38d9ff]/55 text-[#7ad9f5] opacity-90'
                }`}
              >
                <Sparkles className="w-3 h-3 text-[#38d9ff] shrink-0" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  برج الزعيم
                </span>
                <span className="text-[10px] font-mono-tabular text-[#e0f9ff] whitespace-nowrap">
                  {hud.towerBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.secondBossBeaconScreen && (
              <div
                data-testid="second-boss-beacon-marker"
                style={{
                  left: `${hud.secondBossBeaconScreen.x}px`,
                  top: `${hud.secondBossBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_18px_rgba(192,38,211,0.5)] ${
                  hud.secondBossBeaconScreen.onScreen
                    ? 'bg-[#1a0724]/92 border-[#e879f9]/85 text-[#f5d0fe]'
                    : 'bg-[#1a0724]/86 border-[#dc2626]/65 text-[#fda4af] opacity-90'
                }`}
              >
                <Sparkles className="w-3 h-3 text-[#e879f9] shrink-0" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  بوابة الزعيم ٢
                </span>
                <span className="text-[10px] font-mono-tabular text-[#fae8ff] whitespace-nowrap">
                  {hud.secondBossBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.astralBeaconScreen && (
              <div
                data-testid="astral-titan-beacon-marker"
                style={{
                  left: `${hud.astralBeaconScreen.x}px`,
                  top: `${hud.astralBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_20px_rgba(244,63,94,0.52)] ${
                  hud.astralBeaconScreen.onScreen
                    ? 'bg-[#140421]/94 border-[#f43f5e]/85 text-[#fecdd3]'
                    : 'bg-[#140421]/88 border-[#a855f7]/70 text-[#e9d5ff] opacity-90'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e] border border-[#f0abfc] shrink-0 shadow-[0_0_8px_#f43f5e]" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  ASTRAL TITAN
                </span>
                <span className="text-[10px] font-mono-tabular text-[#fde4ff] whitespace-nowrap">
                  {hud.astralBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.ragnaBeaconScreen && (
              <div
                data-testid="ragna-beacon-marker"
                style={{
                  left: `${hud.ragnaBeaconScreen.x}px`,
                  top: `${hud.ragnaBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_22px_rgba(225,29,72,0.55)] ${
                  hud.ragnaBeaconScreen.onScreen
                    ? 'bg-[#2b0610]/94 border-[#f43f5e]/90 text-[#ffe4e6]'
                    : 'bg-[#2b0610]/88 border-[#dc2626]/70 text-[#fecdd3] opacity-90'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48] border border-[#e2e8f0] shrink-0 shadow-[0_0_8px_#f43f5e]" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  عرين راغنا · RAGNA
                </span>
                <span className="text-[10px] font-mono-tabular text-[#fecdd3] whitespace-nowrap">
                  {hud.ragnaBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.muzanTunnelBeaconScreen && (
              <div
                data-testid="muzan-tunnel-beacon-marker"
                style={{
                  left: `${hud.muzanTunnelBeaconScreen.x}px`,
                  top: `${hud.muzanTunnelBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_22px_rgba(225,29,72,0.55)] ${
                  hud.muzanTunnelBeaconScreen.onScreen
                    ? 'bg-[#24050c]/94 border-[#e11d48]/90 text-[#ffe4e6]'
                    : 'bg-[#24050c]/88 border-[#be123c]/70 text-[#fecdd3] opacity-90'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48] border border-[#fecdd3] shrink-0 shadow-[0_0_8px_#e11d48]" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  النفق السري · موزان (S)
                </span>
                <span className="text-[10px] font-mono-tabular text-[#fecdd3] whitespace-nowrap">
                  {hud.muzanTunnelBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.randomGate?.active &&
            hud.randomGate.screenBeacon && (
              <div
                data-testid="random-gate-beacon-marker"
                style={{
                  left: `${hud.randomGate.screenBeacon.x}px`,
                  top: `${hud.randomGate.screenBeacon.y}px`,
                  transform: 'translate(-50%, -50%)',
                  borderColor: hud.randomGate.accentHex,
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 bg-[#0e0a16]/92 text-[#f5f0ff] shadow-[0_0_18px_rgba(168,85,247,0.45)] ${
                  hud.randomGate.screenBeacon.onScreen ? 'opacity-100' : 'opacity-85'
                }`}
              >
                <span
                  style={{ backgroundColor: hud.randomGate.accentHex }}
                  className="px-1.5 py-0.5 rounded text-[9px] font-black text-[#0c0a12] leading-none"
                >
                  {hud.randomGate.difficulty}
                </span>
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  بوابة صدع
                </span>
                <span className="text-[10px] font-mono-tabular whitespace-nowrap opacity-90">
                  {hud.randomGate.distanceMeters}م
                </span>
              </div>
            )}

          {!hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.inCityConquest &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.cityConquestBeaconScreen && (
              <div
                data-testid="city-conquest-beacon-marker"
                style={{
                  left: `${hud.cityConquestBeaconScreen.x}px`,
                  top: `${hud.cityConquestBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_18px_rgba(245,158,11,0.45)] ${
                  hud.cityConquestBeaconScreen.onScreen
                    ? 'bg-[#1c1306]/92 border-[#fbbf24]/85 text-[#fef3c7]'
                    : 'bg-[#1c1306]/86 border-[#d97706]/65 text-[#fde68a] opacity-90'
                }`}
              >
                <Crown className="w-3 h-3 text-[#fbbf24] shrink-0" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  CITY CONQUEST
                </span>
                <span className="text-[10px] font-mono-tabular text-[#fef08a] whitespace-nowrap">
                  {hud.cityConquestBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.insideBuildingName &&
            !hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.inCityConquest &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.militaryBaseBeaconScreen && (
              <div
                data-testid="military-base-beacon-marker"
                style={{
                  left: `${hud.militaryBaseBeaconScreen.x}px`,
                  top: `${hud.militaryBaseBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-[0_0_18px_rgba(56,189,248,0.45)] ${
                  hud.militaryBaseBeaconScreen.onScreen
                    ? 'bg-[#081726]/92 border-[#38bdf8]/85 text-[#e0f2fe]'
                    : 'bg-[#081726]/86 border-[#0284c7]/65 text-[#bae6fd] opacity-90'
                }`}
              >
                <Shield className="w-3 h-3 text-[#38bdf8] shrink-0" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">
                  القاعدة العسكرية
                </span>
                <span className="text-[10px] font-mono-tabular text-[#7dd3fc] whitespace-nowrap">
                  {hud.militaryBaseBeaconScreen.distance}م
                </span>
              </div>
            )}

          {tojiInvasionActive && tojiInvasion && tojiInvasion.onScreen && (
            <div
              data-testid="toji-invasion-marker"
              style={{
                left: `${Math.max(54, Math.min(window.innerWidth - 54, tojiInvasion.screenX))}px`,
                top: `${Math.max(64, Math.min(window.innerHeight - 84, tojiInvasion.screenY))}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute px-2.5 py-1 rounded-full border bg-[#29050e]/92 border-[#f43f5e]/90 text-[#ffe4e6] flex items-center gap-1.5 shadow-[0_0_20px_rgba(225,29,72,0.6)]"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48] border border-white/80 animate-pulse shrink-0" />
              <span className="text-[10px] font-black whitespace-nowrap">
                TOJI · الغزو
              </span>
              <span className="text-[10px] font-mono-tabular text-[#fda4af] whitespace-nowrap">
                {Math.round(tojiInvasion.distance)}م
              </span>
            </div>
          )}
          {hud.speechBubbles.map((sb) => (
            <div
              key={sb.id}
              style={{ left: `${sb.screenX}px`, top: `${sb.screenY}px`, transform: 'translate(-50%, -100%)' }}
              className="absolute max-w-[210px] px-2.5 py-1.5 rounded-lg bg-[#161310]/94 border border-[#d4a359]/45 shadow-lg text-center"
            >
              <div className="text-[10px] font-bold text-[#d4a359]">{sb.speakerNameAr}</div>
              <div className="text-[11px] text-[#f5f0e8] leading-snug">{sb.textAr}</div>
            </div>
          ))}

          {hud.npcHealthBars.map((bar) => (
            <div
              key={bar.id}
              style={{ left: `${bar.screenX}px`, top: `${bar.screenY}px`, transform: 'translate(-50%, -100%)' }}
              className="absolute w-16 sm:w-20 flex flex-col gap-0.5 items-center"
            >
              <span
                className={`text-[9px] font-bold truncate max-w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                  bar.isEnemy ? 'text-[#ff8f82]' : 'text-[#f5f0e8]'
                }`}
              >
                {bar.nameAr}
              </span>
              <div className="w-full h-1 bg-[#12100d]/85 rounded-full overflow-hidden">
                <div
                  className={`h-full ${bar.isEnemy ? 'bg-[#e03e2f]' : 'bg-[#e05244]'}`}
                  style={{ width: `${Math.max(0, Math.min(100, (bar.hp / Math.max(1, bar.maxHp)) * 100))}%` }}
                />
              </div>
            </div>
          ))}

          {hud.shadowRemnantMarkers.map((rem) => (
            <div
              key={rem.id}
              style={{
                left: `${rem.screenX}px`,
                top: `${rem.screenY}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute px-2 py-0.5 rounded bg-[#0e152b]/85 border border-[#8b5cf6]/50 text-center"
            >
              <div className="text-[10px] font-bold text-[#c4b5fd] whitespace-nowrap">
                {rem.nameAr} · {rem.rankAr}
              </div>
            </div>
          ))}

          {hud.preBossChestLabelScreen && !hud.preBossChestClaimed && !hud.inBossArena && (
            <div
              style={{
                left: `${hud.preBossChestLabelScreen.x}px`,
                top: `${hud.preBossChestLabelScreen.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute px-2 py-0.5 rounded bg-[#0e1726]/85 border border-[#3b8eff]/50 text-[10px] font-bold text-[#7ec5ff] whitespace-nowrap"
            >
              هدية الزعيم
            </div>
          )}

          {floatingDamages.map((ev) => (
            <div
              key={ev.id}
              style={{ left: `${ev.screenX}px`, top: `${ev.screenY}px` }}
              className="absolute animate-float-damage flex flex-col items-center text-center"
            >
              {ev.labelAr && (
                <span
                  className={`text-[11px] font-bold drop-shadow ${
                    ev.damage === 0
                      ? 'text-[#e9d5ff]'
                      : ev.kind === 'special'
                        ? 'text-[#69e2ff]'
                        : 'text-[#ffd06b]'
                  }`}
                >
                  {ev.labelAr}
                </span>
              )}
              <span
                className={`font-mono-tabular font-extrabold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                  ev.damage === 0
                    ? 'text-lg text-[#c084fc]'
                    : ev.kind === 'special'
                      ? 'text-2xl text-[#ffcb57]'
                      : ev.kind === 'combo'
                        ? 'text-xl text-[#ff9d47]'
                        : 'text-lg text-[#f5f0e8]'
                }`}
              >
                {ev.damage === 0 ? '0' : `-${ev.damage}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {!isPaused && hud.secondBossGateEntering && (
        <div
          dir="rtl"
          className="fixed inset-0 z-25 pointer-events-none flex items-end justify-center pb-12 bg-gradient-to-t from-[#19051f]/55 via-transparent to-[#240610]/35"
        >
          <div className="px-4 py-1.5 rounded-md bg-[#16071d]/92 border border-[#e879f9]/65 text-xs font-extrabold text-[#f5d0fe] shadow-xl">
            {hud.inSecondBossWorld ? 'العودة عبر البوابة إلى المدينة...' : 'جاري العبور إلى عالم الزعيم الثاني...'}
          </div>
        </div>
      )}

      {!isPaused && !extractionActive && !hud.bossGateEntering && !hud.secondBossGateEntering && (
        <div
          dir="rtl"
          className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-3"
        >
          {/* Top Bar: Minimal Player Stats on Left, Compact Menu on Right */}
          <div dir="ltr" className="flex items-start justify-between gap-2">
            {/* Top-Left: Compact HP, Energy, Level, XP + Optional Building Exit / Shadow Micro-Bar */}
            <div dir="rtl" className="flex flex-col gap-1.5">
              {/* Player Health, Energy, Level, XP Compact Box */}
              <div
                className={`px-2 py-1.5 rounded-md bg-[#12100d]/78 border flex flex-col gap-1 w-[150px] sm:w-[176px] transition-colors ${
                  isLowHp ? 'border-[#e04838]/75' : 'border-[#f5f0e8]/12'
                }`}
              >
                {worldModeLabel && (
                  <span className="text-[9px] font-bold text-[#38bdf8] truncate">
                    {worldModeLabel}
                  </span>
                )}

                {/* Health */}
                <div className="flex items-center justify-between text-[10px] leading-none">
                  <Heart
                    className={`w-3 h-3 shrink-0 ${
                      isLowHp ? 'text-[#ff5c4d] fill-[#ff5c4d]' : 'text-[#d9534f] fill-[#d9534f]'
                    }`}
                  />
                  <span
                    className={`font-mono-tabular font-semibold ${
                      isLowHp ? 'text-[#ff8a7e]' : 'text-[#f5f0e8]'
                    }`}
                  >
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#26201a] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isLowHp
                        ? 'bg-[#e04030]'
                        : hpPct <= 60
                          ? 'bg-[#d99b38]'
                          : 'bg-[#41a66a]'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>

                {/* Energy */}
                <div className="flex items-center justify-between text-[10px] leading-none pt-0.5">
                  <Zap
                    className={`w-3 h-3 shrink-0 ${
                      isLowEnergy ? 'text-[#fbbf24]' : 'text-[#7dd3fc]'
                    }`}
                  />
                  <span
                    className={`font-mono-tabular font-semibold ${
                      isLowEnergy ? 'text-[#fde68a]' : 'text-[#bae6fd]'
                    }`}
                  >
                    {hud.energy}/{hud.maxEnergy}
                  </span>
                </div>
                <div className="w-full h-1 bg-[#1b2230] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isLowEnergy
                        ? 'bg-gradient-to-l from-[#fbbf24] to-[#f43f5e]'
                        : 'bg-gradient-to-l from-[#38bdf8] to-[#6366f1]'
                    }`}
                    style={{ width: `${energyPct}%` }}
                  />
                </div>

                {/* Level & XP */}
                <div className="flex items-center justify-between text-[9px] font-mono-tabular text-[#b8ae9e] leading-none pt-0.5">
                  <span className="text-[#7fdbf0] font-bold">م {hud.level}</span>
                  <span>
                    {hud.xp}/{hud.xpToNextLevel} XP
                  </span>
                </div>
                <div className="w-full h-1 bg-[#1f242c] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#38bdf8]/80 transition-all duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>

                {/* Coins */}
                <div className="flex items-center justify-between text-[10px] font-mono-tabular leading-none pt-1">
                  <Coins className="w-3 h-3 text-[#facc15] shrink-0" />
                  <span className="text-[#facc15] font-bold">
                    {hud.infiniteCoins !== false || hud.isOwnerAccount
                      ? '∞ لا نهائية'
                      : `${hud.coins.toLocaleString('en-US')} د.س`}
                  </span>
                </div>

                {((hud.coinsBoost2xRemainingSec ?? 0) > 0 || (hud.xpBoost2xRemainingSec ?? 0) > 0) && (
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {(hud.coinsBoost2xRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#2d1e07]/95 border border-[#facc15]/60 text-[9px] font-mono-tabular font-extrabold text-[#fef08a]">
                        ×2 عملات {String(Math.floor((hud.coinsBoost2xRemainingSec ?? 0) / 60)).padStart(2, '0')}:
                        {String((hud.coinsBoost2xRemainingSec ?? 0) % 60).padStart(2, '0')}
                      </span>
                    )}
                    {(hud.xpBoost2xRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#0c1f33]/95 border border-[#38bdf8]/60 text-[9px] font-mono-tabular font-extrabold text-[#7dd3fc]">
                        ×2 XP {String(Math.floor((hud.xpBoost2xRemainingSec ?? 0) / 60)).padStart(2, '0')}:
                        {String((hud.xpBoost2xRemainingSec ?? 0) % 60).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {hud.isOwnerAccount && onOpenOwnerAdmin && (
                <button
                  type="button"
                  onClick={onOpenOwnerAdmin}
                  title="لوحة تحكم المالك · عملات غير محدودة"
                  className="pointer-events-auto self-start flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#221a10]/90 hover:bg-[#302415] border border-[#facc15]/55 text-[10px] font-extrabold text-[#facc15] cursor-pointer transition-colors"
                >
                  <Crown className="w-3 h-3 text-[#facc15]" />
                  <span>OWNER · ∞</span>
                </button>
              )}

              {hud.insideBuildingName && (
                <button
                  onClick={onExitBuilding}
                  className="pointer-events-auto self-start flex items-center gap-1 px-2 py-1 rounded-md bg-[#241e17]/90 hover:bg-[#332a20] border border-[#d4a359]/45 text-[10px] font-bold text-[#f5f0e8] cursor-pointer transition-colors"
                >
                  <DoorOpen className="w-3 h-3 text-[#d4a359]" />
                  <span>خروج</span>
                </button>
              )}

              {/* Desktop-only compact shadow & shard controls (mobile has these on bottom-right) */}
              {!isMobileMode && (
                <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={onOpenShadows}
                    title="الظلال (U)"
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#141733]/85 hover:bg-[#1e234d] border border-[#7c3aed]/50 text-[10px] font-bold text-[#e9d5ff] transition-colors cursor-pointer"
                  >
                    <Ghost className="w-3 h-3 text-[#a855f7]" />
                    <span>{hud.shadows.length}</span>
                  </button>

                  <div
                    title="شظايا الظلال للتطوير والدمج"
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#17102c]/85 border border-[#a855f7]/45 text-[10px] font-mono-tabular font-bold text-[#e9d5ff]"
                  >
                    <Sparkles className="w-3 h-3 text-[#c084fc]" />
                    <span>{hud.shadowShards}</span>
                  </div>

                  <button
                    type="button"
                    onClick={onQuickSummonShadow}
                    title="استدعاء / إخفاء جميع الظلال (G)"
                    className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                      anyShadowSummoned
                        ? 'bg-[#2a174a]/90 hover:bg-[#371f61] border-[#c084fc]/70 text-[#f3e8ff]'
                        : 'bg-[#0e1b36]/85 hover:bg-[#162b54] border-[#38bdf8]/55 text-[#bae6fd]'
                    }`}
                  >
                    <Zap className="w-3 h-3 text-[#38bdf8]" />
                    <span>{anyShadowSummoned ? 'إخفاء الكل' : 'استدعاء الكل'}</span>
                  </button>
                </div>
              )}

              {/* CITY CONQUEST Sovereign Resources & Command Strip */}
              {hud.inCityConquest && hud.cityConquest && (
                <div className="pointer-events-auto flex flex-col gap-1.5 w-[176px] sm:w-[220px]">
                  <div className="px-2.5 py-1.5 rounded-md bg-[#1a130b]/88 border border-[#fbbf24]/50 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold">
                      <span className="flex items-center gap-1 text-[#fbbf24] truncate">
                        <Crown className="w-3 h-3 shrink-0" />
                        <span>
                          {hud.cityConquest.conquered ? 'الملك الحاكم' : 'CITY CONQUEST'}
                        </span>
                      </span>
                      <span className="text-[9px] font-mono-tabular text-[#fde68a] shrink-0">
                        قصر م{hud.cityConquest.palaceLevel}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 text-[9px] font-mono-tabular leading-none pt-0.5">
                      <span className="flex items-center gap-0.5 text-[#fde047]" title="ذهب الخزينة">
                        <Coins className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{hud.cityConquest.treasuryGold.toLocaleString('en-US')}</span>
                      </span>
                      <span className="flex items-center gap-0.5 text-[#86efac]" title="الخشب">
                        <Trees className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{hud.cityConquest.wood.toLocaleString('en-US')}</span>
                      </span>
                      <span className="flex items-center gap-0.5 text-[#cbd5e1]" title="الحجر">
                        <Mountain className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{hud.cityConquest.stone.toLocaleString('en-US')}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-[#d6ccb9] pt-0.5">
                      <span className="flex items-center gap-1">
                        <Shield className="w-2.5 h-2.5 text-[#fbbf24]" />
                        <span>
                          الجيش {hud.cityConquest.armyAlive}/{hud.cityConquest.armyTotal}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#7dd3fc]">
                        السكان {hud.cityConquest.population}/{hud.cityConquest.maxPopulation}
                      </span>
                      <span className="font-mono-tabular text-[#c4b5fd]">
                        الظلال {hud.cityConquest.assignedShadowsCount}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {!isMobileMode && onOpenCityConquestCommand && (
                      <button
                        type="button"
                        onClick={onOpenCityConquestCommand}
                        className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#261a0a]/90 hover:bg-[#382710] border border-[#fbbf24]/60 text-[10px] font-bold text-[#fef3c7] cursor-pointer transition-colors"
                      >
                        <Compass className="w-3 h-3 text-[#fbbf24]" />
                        <span>القيادة</span>
                      </button>
                    )}
                    {!isMobileMode && onOpenCityConquestEconomy && (
                      <button
                        type="button"
                        onClick={onOpenCityConquestEconomy}
                        className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#0f2217]/90 hover:bg-[#173322] border border-[#4ade80]/55 text-[10px] font-bold text-[#dcfce7] cursor-pointer transition-colors"
                      >
                        <Coins className="w-3 h-3 text-[#4ade80]" />
                        <span>الاقتصاد</span>
                      </button>
                    )}
                    {onExitCityConquest && (
                      <button
                        type="button"
                        onClick={onExitCityConquest}
                        className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#1b1713]/90 hover:bg-[#29221c] border border-[#38bdf8]/50 text-[10px] font-bold text-[#bae6fd] cursor-pointer transition-colors"
                      >
                        <DoorOpen className="w-3 h-3 text-[#38bdf8]" />
                        <span>RAW CITY</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Permanent Kingdom Wall Surveillance & Defense Chip (click or press N) */}
              {!hud.inBossArena &&
                !hud.inSecondBossWorld &&
                !hud.inRandomGateWorld &&
                !hud.inAstralDimension &&
                !hud.inRagnaArena &&
                !hud.inMuzanTunnel &&
                !hud.inKPlusGateArena &&
                !hud.inCityConquest &&
                hud.kingdomDefense &&
                onOpenSurveillance && (
                <button
                  type="button"
                  data-testid="surveillance-hud-chip"
                  onClick={onOpenSurveillance}
                  title="بث ظل المراقبة وحراس السور (N)"
                  className={`pointer-events-auto self-start flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                    hud.kingdomDefense.surveillance.threatActive
                      ? 'bg-[#2a1216]/90 hover:bg-[#3b181e] border-[#ef4444]/65 text-[#fecaca]'
                      : 'bg-[#0e1626]/85 hover:bg-[#152238] border-[#38bdf8]/45 text-[#bae6fd]'
                  }`}
                >
                  <Eye className="w-3 h-3 text-[#38bdf8] shrink-0" />
                  <span>
                    {hud.kingdomDefense.surveillance.threatActive
                      ? `إنذار: ${hud.kingdomDefense.surveillance.directionAr.split('—')[0].trim()}`
                      : `ظل المراقبة · ${hud.kingdomDefense.wallGuardsTotal}/12`}
                  </span>
                  <kbd className="text-[9px] font-mono-tabular opacity-75">N</kbd>
                </button>
              )}

              {/* Military Base Command Room Shortcut & Alarm Indicator */}
              {!hud.inBossArena &&
                !hud.inSecondBossWorld &&
                !hud.inRandomGateWorld &&
                !hud.inAstralDimension &&
                !hud.inRagnaArena &&
                !hud.inMuzanTunnel &&
                !hud.inKPlusGateArena &&
                !hud.inCityConquest &&
                hud.militaryBase &&
                onOpenMilitaryBase && (
                  <button
                    type="button"
                    data-testid="military-base-hud-chip"
                    onClick={() => onOpenMilitaryBase('command')}
                    className={`pointer-events-auto self-start flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                      hud.militaryBase.alarmActive
                        ? 'bg-[#3b0d14]/92 hover:bg-[#52121d] border-[#ef4444]/80 text-[#fecaca] animate-pulse'
                        : hud.militaryBase.insideBase
                          ? 'bg-[#092438]/92 hover:bg-[#0e3654] border-[#38bdf8]/80 text-[#e0f2fe]'
                          : 'bg-[#0b1523]/85 hover:bg-[#132338] border-[#38bdf8]/45 text-[#bae6fd]'
                    }`}
                  >
                    <Radio className="w-3 h-3 text-[#38bdf8] shrink-0" />
                    <span>
                      {hud.militaryBase.alarmActive
                        ? 'إنذار عسكري · غرفة القيادة'
                        : `القاعدة العسكرية · ${hud.militaryBase.aliveSoldiersCount} جندي`}
                    </span>
                  </button>
                )}

              {hud.militaryBase &&
                onOpenSoldierControl &&
                (hud.militaryBase.eligibleCompanionSoldiersCount > 0 ||
                  hud.militaryBase.accompaniedSoldiersCount > 0 ||
                  (!hud.inBossArena &&
                    !hud.inSecondBossWorld &&
                    !hud.inRandomGateWorld &&
                    !hud.inAstralDimension &&
                    !hud.inRagnaArena &&
                    !hud.inMuzanTunnel &&
                    !hud.inKPlusGateArena)) && (
                  <button
                    type="button"
                    data-testid="soldier-control-hud-chip"
                    onClick={onOpenSoldierControl}
                    className={`pointer-events-auto self-start flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                      hud.militaryBase.accompaniedSoldiersCount > 0
                        ? 'bg-[#064e3b]/90 hover:bg-[#047857] border-[#34d399]/75 text-[#d1fae5]'
                        : 'bg-[#0b1523]/85 hover:bg-[#132338] border-[#38bdf8]/45 text-[#bae6fd]'
                    }`}
                  >
                    <Swords className="w-3 h-3 text-[#34d399] shrink-0" />
                    <span className="tabular-nums">
                      {hud.militaryBase.accompaniedSoldiersCount > 0
                        ? `التحكم بالجنود · ${hud.militaryBase.accompaniedSoldiersCount} مرافق`
                        : `لوحة الجنود · ${hud.militaryBase.eligibleCompanionSoldiersCount} مؤهل`}
                    </span>
                  </button>
                )}

              {/* RAW CITY Autonomous Life Clock, Population & Emergency Strip */}
              {!hud.inBossArena &&
                !hud.inSecondBossWorld &&
                !hud.inRandomGateWorld &&
                !hud.inAstralDimension &&
                !hud.inRagnaArena &&
                !hud.inMuzanTunnel &&
                !hud.inKPlusGateArena &&
                !hud.inCityConquest &&
                hud.rawCityLife && (
                  <div
                    className={`px-2 py-1 rounded-md border flex items-center justify-between gap-2 w-[172px] sm:w-[205px] text-[10px] ${
                      hud.rawCityLife.isEmergency
                        ? 'bg-[#2a1216]/92 border-[#ef4444]/65 text-[#fecaca]'
                        : 'bg-[#12100d]/82 border-[#38bdf8]/40 text-[#e0f2fe]'
                    }`}
                  >
                    <span className="flex items-center gap-1 min-w-0 truncate font-bold">
                      <Clock className="w-3 h-3 shrink-0 text-[#38bdf8]" />
                      <span className="truncate">
                        {hud.rawCityLife.isEmergency
                          ? 'طوارئ: السكان في البيوت'
                          : `${hud.rawCityLife.dailyPhaseAr} · ${hud.rawCityLife.populationCount} نسمة`}
                      </span>
                    </span>
                    <span className="font-mono-tabular text-[9px] text-[#bae6fd] shrink-0">
                      {hud.rawCityLife.clockLabel}
                    </span>
                  </div>
                )}

              {/* Active Combat Shadow Compact Micro-Bar */}
              {hud.activeCombatShadow && (
                <div className="px-2 py-1 rounded-md bg-[#150d24]/82 border border-[#f43f5e]/45 flex flex-col gap-0.5 w-[150px] sm:w-[176px]">
                  <div className="flex items-center justify-between gap-1 text-[9px] leading-none">
                    <span className="font-bold text-[#f5f0e8] truncate">
                      {hud.activeCombatShadow.nameAr}
                    </span>
                    <span className="font-mono-tabular text-[#fda4af] shrink-0">
                      {hud.activeCombatShadow.hp}/{hud.activeCombatShadow.maxHp}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#291521] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#e11d48] transition-all duration-200"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            (hud.activeCombatShadow.hp /
                              Math.max(1, hud.activeCombatShadow.maxHp)) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right Corner: Compact Menu Button + Dropdown */}
            <div
              dir="rtl"
              className={`pointer-events-auto relative flex flex-col items-start ${
                settings.showFpsCounter ? 'mt-8 sm:mt-9' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                title="القائمة"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#12100d]/82 hover:bg-[#1e1a15] border border-[#d4a359]/40 text-[11px] font-bold text-[#f5f0e8] transition-colors cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5 text-[#d4a359]" />
                <span>القائمة</span>
              </button>

              {menuOpen && (
                <div className="absolute top-9 right-0 z-30 w-44 p-1 rounded-lg bg-[#12100d]/95 border border-[#f5f0e8]/15 shadow-xl flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenInventory();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#231e18] text-xs font-semibold text-[#f5f0e8] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Backpack className="w-3.5 h-3.5 text-[#d4a359]" />
                      <span>الحقيبة ({hud.inventory.length})</span>
                    </span>
                    <kbd className="text-[10px] font-mono-tabular text-[#9e9484]">I</kbd>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenMap();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#231e18] text-xs font-semibold text-[#f5f0e8] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Map className="w-3.5 h-3.5 text-[#d4a359]" />
                      <span>خريطة المدينة</span>
                    </span>
                    <kbd className="text-[10px] font-mono-tabular text-[#9e9484]">M</kbd>
                  </button>

                  {hud.isOwnerAccount && onOpenOwnerAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenOwnerAdmin();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-[#292013] text-xs font-bold text-[#facc15] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Crown className="w-3.5 h-3.5 text-[#facc15]" />
                        <span>لوحة تحكم المالك</span>
                      </span>
                    </button>
                  )}

                  {onOpenDeveloperStudio && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenDeveloperStudio();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-[#251d36] text-xs font-semibold text-[#e9d5ff] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Code2 className="w-3.5 h-3.5 text-[#c084fc]" />
                        <span>استوديو التطوير</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#231e18] text-xs font-semibold text-[#f5f0e8] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Settings className="w-3.5 h-3.5 text-[#b8ae9e]" />
                      <span>الإعدادات</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onManualSave();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#231e18] text-xs font-semibold text-[#f5f0e8] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Save className="w-3.5 h-3.5 text-[#74d69c]" />
                      <span>حفظ التقدم</span>
                    </span>
                    <kbd className="text-[10px] font-mono-tabular text-[#9e9484]">Ctrl+S</kbd>
                  </button>

                  <div className="my-0.5 border-t border-[#f5f0e8]/10" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onPause();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-[#2a1917] text-xs font-bold text-[#ffb4a8] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Pause className="w-3.5 h-3.5 text-[#ff8a7a]" />
                      <span>إيقاف مؤقت</span>
                    </span>
                    <kbd className="text-[10px] font-mono-tabular text-[#9e9484]">Esc</kbd>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center: Thin Short Boss Health Bar + Minimal Toasts */}
          <div className="flex flex-col items-center gap-1.5">
            {rescueActive && hud.rescueState && (
              <div className="px-2.5 py-0.5 rounded bg-[#0b1326]/85 border border-[#38bdf8]/60 text-[10px] font-bold text-[#e0f2fe]">
                {hud.rescueState.bannerAr}
              </div>
            )}

            {hud.ragnaAmbushActive && (
              <div
                data-testid="ragna-ambush-banner"
                className="px-4 py-1.5 rounded-lg bg-[#2b050d]/95 border border-[#f43f5e]/85 text-xs font-extrabold text-[#ffe4e6] shadow-[0_0_24px_rgba(225,29,72,0.55)]"
              >
                كمين مفاجئ من الخلف · راغنا يطاردك في الممر السري!
              </div>
            )}

            {tojiInvasionActive && tojiInvasion && (
              <div
                data-testid="toji-invasion-hud"
                className="w-68 sm:w-96 flex flex-col gap-1 items-center"
              >
                <div className="w-full flex items-center justify-between gap-2 text-[10px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                  <span className="font-black text-[#ffe4e6] flex items-center gap-1.5 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-[#be123c] text-white text-[9px] font-black">
                      غزو TOJI · تصعيد T{tojiInvasion.escalationLevel}
                    </span>
                    <span>TOJI INVASION</span>
                  </span>
                  <span className="font-mono-tabular text-[#fda4af] shrink-0">
                    {tojiInvasion.hp.toLocaleString('en-US')}/{tojiInvasion.maxHp.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="relative w-full h-2.5 bg-[#16050a]/95 border border-[#f43f5e]/85 rounded-full overflow-hidden shadow-[0_0_18px_rgba(225,29,72,0.55)]">
                  <div
                    className="h-full transition-all duration-150 bg-gradient-to-l from-[#fb7185] via-[#e11d48] to-[#7f1d1d]"
                    style={{ width: `${tojiHpPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-[#2b0610]/94 border border-[#f43f5e]/75 text-[#ffe4e6] font-bold">
                    {tojiInvasion.currentTargetLabelAr} ({Math.round(tojiInvasion.distance)}م)
                  </span>
                  {tojiInvasion.wallBreached && (
                    <span className="px-2 py-0.5 rounded bg-[#450a0a]/95 border border-[#ef4444]/85 text-[#fecaca] font-extrabold">
                      تم اختراق الأسوار!
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-[#0c1d33]/92 border border-[#38bdf8]/60 text-[#bae6fd] font-bold">
                    إخلاء السكان نشط
                  </span>
                </div>
                {tojiInvasion.specialPhase !== 'none' && (
                  <span className="px-3 py-0.5 rounded bg-[#3b0714]/95 border border-[#fb7185] text-[10px] font-black text-[#ffe4e6] shadow-[0_0_14px_rgba(244,63,94,0.65)]">
                    {tojiInvasion.specialPhase === 'finisher'
                      ? '⚡ هجوم TOJI الخاص: نصل السماء المعكوس + طلقة مسدس!'
                      : '⚠️ هجوم TOJI الخاص السريع — استعد للمراوغة!'}
                  </span>
                )}
              </div>
            )}

            {!tojiInvasionActive &&
              damagedAfterTojiCount > 0 &&
              !hud.inBossArena &&
              !hud.inSecondBossWorld &&
              !hud.inRandomGateWorld &&
              !hud.inAstralDimension &&
              !hud.inRagnaArena &&
              !hud.inMuzanTunnel &&
              !hud.inKPlusGateArena &&
              !hud.inCityConquest && (
                <button
                  type="button"
                  onClick={() => onOpenMilitaryBase?.('build_repair')}
                  className="pointer-events-auto px-3 py-1 rounded-lg bg-[#1c1308]/92 hover:bg-[#2b1d0b] border border-[#f59e0b]/70 text-[10px] font-extrabold text-[#fde68a] flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                >
                  <Hammer className="w-3.5 h-3.5 text-[#fbbf24]" />
                  <span>
                    توقف غزو TOJI · {damagedAfterTojiCount} منشأة/سور متضرر — افتح BUILD &amp; REPAIR للإصلاح
                  </span>
                </button>
              )}

            {/* Minimal Thin Short Boss Health Bar (Titan Boss, Darkness King, Sasuke, Astral Titan, RAGNA, Muzan S-RANK & K+ Overlord) */}
            {bossActive && hud.boss && !invasionActive && (() => {
              const isDarknessBoss = hud.boss.bossId === 'darkness-king';
              const isSasukeBoss = hud.boss.bossId === 'sasuke-boss';
              const isElementalBoss = hud.boss.bossId === 'elemental-monster';
              const isAstralBoss = hud.boss.bossId === 'astral-titan';
              const isRagnaBoss = hud.boss.bossId === 'ragna-boss';
              const isMuzanGuard = hud.boss.bossId === 'muzan-guard';
              const isKPlusBoss = hud.boss.bossId === 'k-plus-boss';
              const isCrimsonTop = isRagnaBoss || isMuzanGuard || isKPlusBoss;
              return (
                <div
                  data-testid={
                    isMuzanGuard
                      ? 'muzan-boss-health-bar'
                      : isKPlusBoss
                        ? 'k-plus-boss-health-bar'
                        : isRagnaBoss
                          ? 'ragna-boss-health-bar'
                          : isElementalBoss
                            ? 'elemental-boss-health-bar'
                            : undefined
                  }
                  className={`${isCrimsonTop ? 'w-64 sm:w-88' : isAstralBoss ? 'w-64 sm:w-80' : 'w-56 sm:w-72'} flex flex-col gap-1 items-center`}
                >
                  <div className="w-full flex items-center justify-between gap-2 text-[10px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                    <span
                      className={`font-bold truncate flex items-center gap-1.5 ${
                        isCrimsonTop
                          ? 'text-[#ffe4e6]'
                          : isAstralBoss
                            ? 'text-[#f5d0fe]'
                            : isElementalBoss
                              ? 'text-[#cffafe]'
                              : 'text-[#f5f0e8]'
                      }`}
                    >
                      {hud.boss.rankBadge && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none shrink-0 ${
                            isKPlusBoss
                              ? 'bg-[#e11d48] text-white border border-[#fda4af]/70'
                              : 'bg-[#3b0714] text-[#fda4af] border border-[#f43f5e]/75'
                          }`}
                        >
                          {hud.boss.rankBadge}
                        </span>
                      )}
                      <span className="truncate">
                        {hud.boss.nameAr}
                        {(isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) &&
                        hud.boss.phaseLabelAr
                          ? ` · ${hud.boss.phaseLabelAr}`
                          : ''}
                      </span>
                    </span>
                    <span
                      className={`font-mono-tabular shrink-0 ${
                        isCrimsonTop
                          ? 'text-[#fda4af]'
                          : isAstralBoss
                            ? 'text-[#fecdd3]'
                            : 'text-[#d5ccbe]'
                      }`}
                    >
                      {hud.boss.hp.toLocaleString('en-US')}/{hud.boss.maxHp.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div
                    className={`relative w-full ${
                      isCrimsonTop
                        ? 'h-2.5 bg-[#16050a]/95 border border-[#f43f5e]/75 shadow-[0_0_16px_rgba(225,29,72,0.5)]'
                        : isAstralBoss
                          ? 'h-2.5 bg-[#12061c]/95 border border-[#a855f7]/60 shadow-[0_0_14px_rgba(147,51,234,0.45)]'
                          : 'h-2 bg-[#1a1f2b]/90'
                    } rounded-full overflow-hidden`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isCrimsonTop
                          ? hud.boss.phase >= 4
                            ? 'bg-gradient-to-l from-[#e2e8f0] via-[#f43f5e] to-[#881337]'
                            : hud.boss.phase === 3
                              ? 'bg-gradient-to-l from-[#fb7185] via-[#dc2626] to-[#4c0519]'
                              : hud.boss.phase === 2
                                ? 'bg-gradient-to-l from-[#f43f5e] to-[#7f1d1d]'
                                : 'bg-gradient-to-l from-[#e11d48] to-[#991b1b]'
                          : isAstralBoss
                            ? hud.boss.phase === 3
                              ? 'bg-gradient-to-l from-[#f43f5e] via-[#dc2626] to-[#9333ea]'
                              : hud.boss.phase === 2
                                ? 'bg-gradient-to-l from-[#f43f5e] via-[#c026d3] to-[#7c3aed]'
                                : 'bg-gradient-to-l from-[#a855f7] to-[#6d28d9]'
                            : isElementalBoss
                              ? hud.boss.phase === 3
                                ? 'bg-gradient-to-l from-[#facc15] via-[#22d3ee] to-[#0ea5e9]'
                                : hud.boss.phase === 2
                                  ? 'bg-gradient-to-l from-[#22d3ee] via-[#0ea5e9] to-[#facc15]'
                                  : 'bg-gradient-to-l from-[#38bdf8] to-[#0284c7]'
                              : isSasukeBoss
                                ? hud.boss.phase === 3
                                  ? 'bg-gradient-to-l from-[#dc2626] via-[#991b1b] to-[#38bdf8]'
                                  : hud.boss.phase === 2
                                    ? 'bg-gradient-to-l from-[#e11d48] to-[#38bdf8]'
                                    : 'bg-[#dc2626]'
                                : isDarknessBoss
                                  ? hud.boss.phase === 3
                                    ? 'bg-gradient-to-l from-[#f43f5e] to-[#c026d3]'
                                    : hud.boss.phase === 2
                                      ? 'bg-[#a855f7]'
                                      : 'bg-[#dc2626]'
                                  : hud.boss.isEnraged
                                    ? 'bg-[#7dd3fc]'
                                    : hud.boss.phase === 2
                                      ? 'bg-[#38bdf8]'
                                      : 'bg-[#e85342]'
                      }`}
                      style={{ width: `${bossHpPct}%` }}
                    />
                    {isCrimsonTop ? (
                      <>
                        <div className="absolute top-0 bottom-0 left-[70%] w-[1.5px] bg-[#e2e8f0]/80 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-[40%] w-[1.5px] bg-[#fda4af]/85 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-[15%] w-[1.5px] bg-[#f43f5e] pointer-events-none" />
                      </>
                    ) : isAstralBoss ? (
                      <>
                        {/* 5,000,000 HP Dimensional Portal Threshold (50%) */}
                        <div className="absolute top-0 bottom-0 right-1/2 w-[1.5px] bg-[#f0abfc]/90 pointer-events-none" />
                        {/* 1,000,000 HP Final Phase Threshold (10%) */}
                        <div className="absolute top-0 bottom-0 right-[10%] w-[1.5px] bg-[#fda4af]/95 pointer-events-none" />
                      </>
                    ) : isElementalBoss ? (
                      <>
                        <div className="absolute top-0 bottom-0 left-[70%] w-[1px] bg-[#67e8f9]/75 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-[35%] w-[1px] bg-[#facc15]/85 pointer-events-none" />
                      </>
                    ) : isSasukeBoss ? (
                      <>
                        <div className="absolute top-0 bottom-0 left-[65%] w-[1px] bg-[#fca5a5]/60 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-[30%] w-[1px] bg-[#38bdf8]/75 pointer-events-none" />
                      </>
                    ) : isDarknessBoss ? (
                      <>
                        <div className="absolute top-0 bottom-0 left-[66%] w-[1px] bg-[#f5f0e8]/55 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-[33%] w-[1px] bg-[#e879f9]/70 pointer-events-none" />
                      </>
                    ) : (
                      <>
                        <div className="absolute top-0 bottom-0 right-1/2 w-[1px] bg-[#f5f0e8]/50 pointer-events-none" />
                        <div className="absolute top-0 bottom-0 right-1/4 w-[1px] bg-[#7dd3fc]/50 pointer-events-none" />
                      </>
                    )}
                  </div>
                  {isDarknessBoss && (hud.boss.minionsAlive ?? 0) > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#220b2e]/90 border border-[#c026d3]/60 text-[10px] font-bold text-[#f0abfc]">
                      وحوش الظلام المستدعاة: {hud.boss.minionsAlive}
                    </span>
                  )}
                  {(isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) && hud.boss.warningAr && (
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${
                        isCrimsonTop
                          ? 'bg-[#2b0610]/94 border-[#f43f5e]/90 text-[#ffe4e6] shadow-[0_0_14px_rgba(244,63,94,0.45)]'
                          : isAstralBoss
                            ? 'bg-[#1f0628]/94 border-[#f43f5e]/85 text-[#fecdd3] shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                            : isElementalBoss
                              ? 'bg-[#082230]/92 border-[#22d3ee]/75 text-[#cffafe] shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                              : 'bg-[#2c0913]/90 border-[#f43f5e]/70 text-[#fecdd3]'
                      }`}
                    >
                      {hud.boss.warningAr}
                    </span>
                  )}
                  {(isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) && hud.boss.phaseBannerAr && (
                    <span
                      className={`px-3 py-0.5 rounded text-[11px] font-extrabold border ${
                        isCrimsonTop
                          ? 'bg-[#29050e]/95 border-[#f43f5e]/85 text-[#ffe4e6] shadow-[0_0_16px_rgba(225,29,72,0.5)]'
                          : isAstralBoss
                            ? 'bg-[#160524]/95 border-[#f43f5e]/80 text-[#fae8ff] shadow-[0_0_16px_rgba(168,85,247,0.5)]'
                            : isElementalBoss
                              ? 'bg-[#082032]/92 border-[#38bdf8]/75 text-[#e0f2fe] shadow-[0_0_14px_rgba(56,189,248,0.4)]'
                              : isSasukeBoss
                                ? 'bg-[#2a0a10]/92 border-[#f87171]/70 text-[#fecaca]'
                                : 'bg-[#1d092b]/92 border-[#e879f9]/70 text-[#fae8ff]'
                      }`}
                    >
                      {hud.boss.phaseBannerAr}
                    </span>
                  )}
                  {isMuzanGuard && hud.boss.status === 'defeated' && (
                    <div className="px-3 py-1 rounded bg-[#16050b]/95 border border-[#f43f5e]/70 text-[10px] font-extrabold text-[#ffe4e6] flex items-center gap-2">
                      <span>
                        {hud.muzanTunnelDoorUnlocked
                          ? 'الباب الضخم مفتوح نحو بوابة K+!'
                          : 'سقط الحارس موزان'}
                      </span>
                      {(hud.muzanRespawnRemainingSec ?? 0) > 0 && (
                        <span className="font-mono-tabular text-[#fda4af]">
                          · عودة موزان خلال {Math.ceil(hud.muzanRespawnRemainingSec ?? 0)}ث
                        </span>
                      )}
                    </div>
                  )}
                  {hud.boss.awaitingFoundingExtraction && hud.boss.status === 'defeated' && (
                    <span className="text-[10px] font-bold text-[#7dd3fc] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      اضغط F عند الجثة لاستخراج الظل
                    </span>
                  )}
                  {hud.boss.awaitingDarknessExtraction && hud.boss.status === 'defeated' && (
                    <span className="text-[10px] font-bold text-[#e879f9] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      اضغط F عند هالة ملك الظلام لاستخراج ظله (محاولة واحدة)
                    </span>
                  )}
                  {hud.boss.awaitingAstralExtraction && hud.boss.status === 'defeated' && (
                    <button
                      type="button"
                      onClick={onExtractShadow}
                      className="pointer-events-auto mt-0.5 px-3 py-1 rounded-md bg-gradient-to-l from-[#be123c] to-[#7e22ce] hover:from-[#e11d48] hover:to-[#9333ea] border border-[#f5d0fe]/80 text-[10px] font-extrabold text-white shadow-[0_0_16px_rgba(192,38,211,0.55)] cursor-pointer transition-colors"
                    >
                      استخراج ظل العملاق النجمي · مضمون 100% (F)
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Minimal Thin Short Giant Invasion Health Bar */}
            {bossActive && hud.boss && invasionActive && mainGiant && (
              <div className="w-52 sm:w-64 flex flex-col gap-1 items-center">
                <div className="w-full flex items-center justify-between text-[10px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                  <span className="font-bold text-[#ffd2a6] truncate">{mainGiant.nameAr}</span>
                  <span className="font-mono-tabular text-[#f5f0e8]">
                    {mainGiant.defeated ? '0' : `${mainGiant.hp}/${mainGiant.maxHp}`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#1c1612]/90 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-200 bg-[#ea580c]"
                    style={{ width: `${mainGiantHpPct}%` }}
                  />
                </div>
              </div>
            )}

            {bossActive && hud.boss?.transformRevealActive && (
              <div className="mt-2 text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                <span
                  className={`font-display text-lg sm:text-2xl font-black ${
                    hud.boss.bossId === 'astral-titan'
                      ? 'text-[#f5d0fe]'
                      : hud.boss.bossId === 'darkness-king'
                        ? 'text-[#f0abfc]'
                        : 'text-[#bae6fd]'
                  }`}
                >
                  {hud.boss.bossId === 'astral-titan'
                    ? 'العملاق النجمي · ASTRAL TITAN'
                    : hud.boss.bossId === 'darkness-king'
                      ? 'ملك الظلام'
                      : 'العملاق المؤسس'}
                </span>
              </div>
            )}

            {/* CITY CONQUEST Sovereign King Boss Health Bar (50,000,000 HP) */}
            {hud.inCityConquest &&
              hud.cityConquest &&
              !hud.cityConquest.conquered &&
              !hud.cityConquest.king.defeated && (() => {
                const king = hud.cityConquest.king;
                const kingPct = Math.max(0, Math.min(100, (king.hp / Math.max(1, king.maxHp)) * 100));
                return (
                  <div
                    data-testid="city-conquest-king-bar"
                    className="w-64 sm:w-88 flex flex-col gap-1 items-center"
                  >
                    <div className="w-full flex items-center justify-between gap-2 text-[10px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <span className="font-extrabold text-[#fef3c7] flex items-center gap-1 truncate">
                        <Crown className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                        <span className="truncate">
                          {king.nameAr} · المرحلة {king.phase}
                        </span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#fde68a] shrink-0">
                        {king.hp.toLocaleString('en-US')}/{king.maxHp.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div className="relative w-full h-2.5 bg-[#1b1207]/95 border border-[#fbbf24]/70 rounded-full overflow-hidden shadow-[0_0_16px_rgba(245,158,11,0.45)]">
                      <div
                        className={`h-full transition-all duration-200 ${
                          king.phase === 3
                            ? 'bg-gradient-to-l from-[#ef4444] via-[#f59e0b] to-[#fbbf24]'
                            : king.phase === 2
                              ? 'bg-gradient-to-l from-[#f97316] to-[#fbbf24]'
                              : 'bg-gradient-to-l from-[#d97706] to-[#fde047]'
                        }`}
                        style={{ width: `${kingPct}%` }}
                      />
                      <div className="absolute top-0 bottom-0 left-[60%] w-[1.5px] bg-[#fffbeb]/70 pointer-events-none" />
                      <div className="absolute top-0 bottom-0 left-[25%] w-[1.5px] bg-[#fca5a5]/85 pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-[#1b1309]/88 border border-[#fbbf24]/35 text-[#fde68a] font-bold">
                        الجيش: {hud.cityConquest.armyAlive}/{hud.cityConquest.armyTotal}
                        {hud.cityConquest.armyRankCounts
                          ? ` (S:${hud.cityConquest.armyRankCounts.S} · SS:${hud.cityConquest.armyRankCounts.SS} · SSS:${hud.cityConquest.armyRankCounts.SSS})`
                          : ''}
                      </span>
                      {hud.cityConquest.tacticalStanceAr && (
                        <span className="px-2 py-0.5 rounded bg-[#1a1026]/88 border border-[#c084fc]/45 text-[#f3e8ff] font-bold">
                          التكتيك: {hud.cityConquest.tacticalStanceAr}
                        </span>
                      )}
                      {king.warningAr && (
                        <span className="px-2.5 py-0.5 rounded bg-[#2c0d0e]/92 border border-[#ef4444]/70 text-[#fecaca] font-extrabold">
                          {king.warningAr}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

            {hud.inCityConquest &&
              hud.cityConquest?.conquered &&
              hud.cityConquest.currentRoomAr && (
                <div className="px-3 py-1 rounded-md bg-[#1b1409]/90 border border-[#fbbf24]/55 text-[11px] font-extrabold text-[#fef3c7] flex items-center gap-1.5 shadow-lg">
                  <Crown className="w-3.5 h-3.5 text-[#fbbf24]" />
                  <span>داخل القصر الملكي: {hud.cityConquest.currentRoomAr}</span>
                </div>
              )}

            {/* Kingdom War Compact Top Status */}
            {!bossActive && !hud.inBossArena && !hud.inSecondBossWorld && !hud.inRandomGateWorld && !hud.inAstralDimension && !hud.inRagnaArena && !hud.inMuzanTunnel && !hud.inKPlusGateArena && !hud.inCityConquest && hud.kingdomWar && (
              <div className="flex flex-col items-center gap-1 max-w-[92vw]">
                {hud.kingdomWar.phase === 'countdown' && hud.kingdomWar.level5AttackTriggered && (
                  <div className="px-3 py-1.5 rounded-lg bg-[#1c0f12]/90 border border-[#ef4444]/55 flex flex-wrap items-center justify-center gap-2 text-[11px] shadow-lg">
                    <Clock className="w-3.5 h-3.5 text-[#f87171] shrink-0" />
                    <span className="font-bold text-[#fecaca]">
                      {`الموجة ${hud.kingdomWar.wave === 2 ? 'الثانية' : 'الأولى'} خلال`}
                    </span>
                    <span className="font-mono-tabular font-extrabold text-[#fef08a]">
                      {hud.kingdomWar.countdownFormatted}
                    </span>
                    <span className="text-[#fca5a5]/80 hidden sm:inline">
                      · {hud.kingdomWar.monstersTotal} جندي و{hud.kingdomWar.bosses.filter((b) => !b.defeated).length} زعماء
                    </span>
                  </div>
                )}

                {hud.kingdomWar.phase === 'attack_active' && (
                  <div className="px-3 py-1.5 rounded-lg bg-[#140e12]/90 border border-[#ef4444]/55 flex flex-col gap-1.5 min-w-[260px] sm:min-w-[380px] shadow-lg">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold flex-wrap">
                      <span className="text-[#fca5a5]">
                        الموجة {hud.kingdomWar.wave} · الجنود {hud.kingdomWar.monstersAlive}/{hud.kingdomWar.monstersTotal}
                      </span>
                      <span className="font-mono-tabular text-[#86efac]">
                        الحراس {hud.kingdomWar.guardsAlive}/{hud.kingdomWar.guardsTotal}
                      </span>
                      {hud.kingdomDefense?.wallTier && hud.kingdomDefense.wallTier !== 'none' && (
                        <span className="font-mono-tabular text-[#7dd3fc]">
                          درع السور {(hud.kingdomDefense.wallShieldHp ?? 0).toLocaleString('en-US')} · أبراج {hud.kingdomDefense.towerTurretsActive ?? 0}
                        </span>
                      )}
                      <span className="font-mono-tabular text-[#fde68a]">
                        المملكة {hud.kingdomWar.kingdomIntegrity}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#291519] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#22c55e] transition-all duration-200"
                        style={{ width: `${hud.kingdomWar.kingdomIntegrity}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {hud.kingdomWar.enemyCommander && !hud.kingdomWar.enemyCommander.defeated && (
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between text-[9px] text-[#fde68a]">
                            <span className="truncate font-extrabold">قائد الغزو</span>
                            <span className="font-mono-tabular shrink-0">
                              {hud.kingdomWar.enemyCommander.hp.toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="w-full h-1 bg-[#261218] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#f59e0b] transition-all duration-200"
                              style={{
                                width: `${Math.max(0, Math.min(100, (hud.kingdomWar.enemyCommander.hp / Math.max(1, hud.kingdomWar.enemyCommander.maxHp)) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {hud.kingdomWar.bosses
                        .filter((b) => !b.defeated)
                        .map((b) => (
                          <div key={b.id} className="flex flex-col gap-0.5">
                            <div className="flex items-center justify-between text-[9px] text-[#f5f0e8]/90">
                              <span className="truncate font-bold">{b.nameAr.split('—')[0]}</span>
                              <span className="font-mono-tabular shrink-0">
                                {b.hp.toLocaleString('en-US')}
                              </span>
                            </div>
                            <div className="w-full h-1 bg-[#261218] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#ef4444] transition-all duration-200"
                                style={{
                                  width: `${Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {hud.kingdomWar.phase === 'rebuilding' && (
                  <div className="px-3 py-1.5 rounded-lg bg-[#1c160c]/90 border border-[#facc15]/55 flex flex-col gap-1 min-w-[250px] shadow-lg">
                    <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-[#fef08a]">
                      <span className="flex items-center gap-1">
                        <Hammer className="w-3 h-3" />
                        <span>إعمار المملكة — اقترب من نقاط الترميم (F)</span>
                      </span>
                      <span className="font-mono-tabular">{hud.kingdomWar.rebuildProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#292112] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#facc15] transition-all duration-200"
                        style={{ width: `${hud.kingdomWar.rebuildProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud.kingdomWar.phase === 'occupied' && (
                  <div className="px-3 py-1.5 rounded-lg bg-[#1f0e13]/92 border border-[#ef4444]/60 flex flex-col gap-1 min-w-[270px] shadow-lg">
                    <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-[#fecaca]">
                      <span>
                        احتلال المملكة — حرر الأحياء لفتح المتاجر
                      </span>
                      <span className="font-mono-tabular">
                        {hud.kingdomWar.occupiedDistrictsClearedCount}/{hud.kingdomWar.occupiedDistrictsTotal}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[9px]">
                      {hud.kingdomWar.occupiedDistricts.map((d) => (
                        <span
                          key={d.id}
                          className={d.cleared ? 'text-[#86efac] line-through' : 'text-[#fca5a5] font-bold'}
                        >
                          {d.nameAr} ({d.cleared ? 'محرر' : d.enemiesAlive})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(hud.kingdomWar.warResultBannerAr || hud.kingdomWar.activeBannerAr) && (
                  <div className="px-3 py-1 rounded-md bg-[#12101a]/92 border border-[#d4a359]/55 text-[11px] font-extrabold text-[#fef08a] text-center">
                    {hud.kingdomWar.warResultBannerAr ?? hud.kingdomWar.activeBannerAr}
                  </div>
                )}
              </div>
            )}

            {!bossActive &&
              !hud.inBossArena &&
              !hud.inSecondBossWorld &&
              !hud.inMuzanTunnel &&
              !hud.inKPlusGateArena &&
              hud.randomGate?.active && (() => {
                const rg = hud.randomGate;
                const mins = Math.floor(rg.remainingSec / 60);
                const secs = rg.remainingSec % 60;
                const timerText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                const pct = Math.max(
                  0,
                  Math.min(100, (rg.remainingSec / Math.max(1, rg.durationSec)) * 100),
                );
                return (
                  <div
                    data-testid="random-gate-hud-card"
                    style={{ borderColor: `${rg.accentHex}99` }}
                    className="w-full max-w-[400px] px-3 py-1.5 rounded-lg bg-[#0f0b18]/92 border shadow-[0_0_20px_rgba(15,11,24,0.65)] flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          style={{ backgroundColor: rg.accentHex }}
                          className="px-1.5 py-0.5 rounded text-[10px] font-black text-[#0b0812] leading-none shrink-0"
                        >
                          {rg.difficulty}
                        </span>
                        <span className="font-extrabold text-[#f5f0ff] truncate">
                          {rg.titleAr} · {rg.locationNameAr}
                        </span>
                      </div>
                      <span
                        style={{ color: rg.accentHex }}
                        className="font-mono-tabular font-black flex items-center gap-1 shrink-0"
                      >
                        <Clock className="w-3 h-3" />
                        {timerText}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-[#ffffff]/12 overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: rg.accentHex }}
                        className="h-full transition-[width] duration-300"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#d6cbe6] font-mono-tabular">
                      <span>
                        الوحوش: {rg.monstersAlive}/{rg.monstersTotal}
                      </span>
                      {rg.insideRandomGate ? (
                        <span style={{ color: rg.accentHex }} className="font-sans font-bold">
                          عالم قتالي منفصل · بوابة الخروج (F)
                        </span>
                      ) : (
                        <span>المسافة: {rg.distanceMeters}م</span>
                      )}
                    </div>
                  </div>
                );
              })()}

            {hud.voidSwordShopBanner && (
              <div
                data-testid="void-sword-shop-banner"
                className="w-full max-w-[460px] px-4 py-2.5 rounded-xl bg-[#0c0614]/95 border-2 border-[#a855f7] shadow-[0_0_28px_rgba(168,85,247,0.55)] text-center flex flex-col items-center gap-1"
              >
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tracking-wide text-[#f3e8ff]">
                  <Zap className="w-4 h-4 text-[#c084fc] shrink-0" />
                  <span dir="ltr">{hud.voidSwordShopBanner}</span>
                  <Zap className="w-4 h-4 text-[#c084fc] shrink-0" />
                </div>
                <div className="text-[10px] font-semibold text-[#d8b4fe]">
                  سيف مدمّر الفراغ الأسطوري متاح الآن في السوق · {VOID_DESTROYER_SWORD_PRICE.toLocaleString('en-US')} د.س
                </div>
              </div>
            )}

            {collectedNotice && (
              <div
                key={collectedNotice.id}
                className="animate-collect-in px-2.5 py-1 rounded-md bg-[#161310]/88 border border-[#d4a359]/45 flex items-center gap-2 text-[11px]"
              >
                <img
                  src={getItemImageUrl(collectedNotice.item.id)}
                  alt={collectedNotice.item.nameAr}
                  className="w-6 h-6 rounded object-cover shrink-0"
                />
                <span className="font-bold text-[#f5f0e8]">{collectedNotice.item.nameAr}</span>
                {collectedNotice.countAdded > 1 && (
                  <span className="font-mono-tabular text-[#d4a359]">
                    ×{collectedNotice.countAdded}
                  </span>
                )}
              </div>
            )}

            {discoveredToast && !collectedNotice && (
              <div className="px-3 py-1 rounded-md bg-[#161310]/85 border border-[#d4a359]/40 text-xs font-bold text-[#f5f0e8]">
                {discoveredToast.arabicName}
              </div>
            )}

            {saveFeedback && !discoveredToast && !collectedNotice && (
              <div className="px-2.5 py-0.5 rounded bg-[#161310]/85 border border-[#f5f0e8]/15 text-[10px] text-[#f5f0e8]">
                {saveFeedback}
              </div>
            )}
          </div>

          {/* Bottom Area: Compact Prompts & Minimal Edge-Aligned Desktop Combat Controls */}
          <div className="flex flex-col items-center gap-1.5">
            {hud.nearStarterChest && !hud.starterChestOpened && !hud.starterChestClaimed && (
              <button
                onClick={onInteractWorld}
                className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171411]/92 hover:bg-[#231e19] border border-[#d4a359]/55 text-[11px] font-bold text-[#f5f0e8] cursor-pointer transition-colors"
              >
                <PackageOpen className="w-3.5 h-3.5 text-[#d4a359]" />
                <span>فتح صندوق البداية (F)</span>
              </button>
            )}

            {hud.nearArsenalChest && !hud.arsenalChestClaimed && (
              <button
                onClick={onInteractWorld}
                className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171411]/92 hover:bg-[#231e19] border border-[#d4a359]/65 text-[11px] font-bold text-[#f5f0e8] cursor-pointer transition-colors"
              >
                <PackageOpen className="w-3.5 h-3.5 text-[#d4a359]" />
                <span>فتح صندوق العتاد (F)</span>
              </button>
            )}

            {hud.nearPreBossChest && !hud.preBossChestClaimed && (
              <button
                onClick={onInteractWorld}
                className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0f1726]/92 hover:bg-[#17243b] border border-[#3b8eff]/70 text-[11px] font-bold text-[#f5f0e8] cursor-pointer transition-colors"
              >
                <PackageOpen className="w-3.5 h-3.5 text-[#5bb0ff]" />
                <span>
                  {hud.preBossChestOpened ? 'استلام هدية الزعيم (F)' : 'هدية الزعيم (F)'}
                </span>
              </button>
            )}

            {hud.nearShadowRemnant && (
              <button
                onClick={onExtractShadow}
                className={`pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md text-white text-[11px] font-bold cursor-pointer transition-colors ${
                  hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingAstralExtraction
                    ? 'bg-gradient-to-l from-[#be123c] to-[#7e22ce] hover:from-[#e11d48] hover:to-[#9333ea] border border-[#f5d0fe]/85 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                    : hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingFoundingExtraction
                      ? 'bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc]/70'
                      : hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingDarknessExtraction
                        ? 'bg-[#9333ea] hover:bg-[#a855f7] border border-[#f0abfc]/75'
                        : 'bg-[#6d28d9] hover:bg-[#7c3aed] border border-[#a855f7]/60'
                }`}
              >
                <Ghost className="w-3.5 h-3.5" />
                <span>
                  {hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingAstralExtraction
                    ? 'أَنهَض · استخراج ظل العملاق النجمي (مضمون 100%) (F)'
                    : hud.nearShadowRemnant.isBossShadow &&
                        (hud.boss?.awaitingFoundingExtraction || hud.boss?.awaitingDarknessExtraction)
                      ? `أَنهَض · استخراج الظل (${hud.nearShadowRemnant.attemptsRemaining} محاولة) (F)`
                      : `استخراج الظل ${hud.nearShadowRemnant.successChancePct}% (F)`}
                </span>
              </button>
            )}

            {hud.isSitting && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 mb-0.5">
                {onOpenTvFromSofa && (
                  <button
                    type="button"
                    onClick={onOpenTvFromSofa}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0d2238]/95 hover:bg-[#133252] border border-[#38bdf8]/75 text-xs font-extrabold text-[#e0f2fe] shadow-[0_0_16px_rgba(56,189,248,0.35)] cursor-pointer transition-colors"
                  >
                    <Tv className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>فتح كاميرات المدينة (F)</span>
                  </button>
                )}
                {onStandUpFromSofa && (
                  <button
                    type="button"
                    onClick={onStandUpFromSofa}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1c1814]/95 hover:bg-[#2a231c] border border-[#d4a359]/65 text-xs font-extrabold text-[#fde68a] cursor-pointer transition-colors"
                  >
                    <Home className="w-3.5 h-3.5 text-[#d4a359]" />
                    <span>النهوض عن الكنبة</span>
                  </button>
                )}
              </div>
            )}

            {hud.activePrompt &&
              !hud.nearShadowRemnant &&
              !(hud.nearStarterChest && !hud.starterChestClaimed) &&
              !(hud.nearArsenalChest && !hud.arsenalChestClaimed) &&
              !(hud.nearPreBossChest && !hud.preBossChestClaimed) && (
                <button
                  onClick={onInteractWorld}
                  className={`pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-bold text-[#f5f0e8] cursor-pointer transition-colors ${
                    hud.activePrompt.kind === 'ragna_arena_enter' ||
                    hud.activePrompt.kind === 'ragna_arena_exit' ||
                    hud.activePrompt.kind === 'muzan_tunnel_enter' ||
                    hud.activePrompt.kind === 'muzan_tunnel_exit' ||
                    hud.activePrompt.kind === 'k_plus_gate_enter' ||
                    hud.activePrompt.kind === 'k_plus_gate_exit' ||
                    hud.activePrompt.kind === 'k_plus_gate_sealed'
                      ? 'bg-[#2b0610]/95 hover:bg-[#3f0918] border border-[#f43f5e]/90 text-[#ffe4e6] shadow-[0_0_22px_rgba(225,29,72,0.55)]'
                      : hud.activePrompt.kind === 'astral_arena_enter' ||
                          hud.activePrompt.kind === 'astral_arena_exit'
                        ? 'bg-[#190526]/95 hover:bg-[#2a093f] border border-[#f43f5e]/85 text-[#fde4ff] shadow-[0_0_22px_rgba(168,85,247,0.55)]'
                        : hud.activePrompt.kind === 'second_arena_enter' ||
                            hud.activePrompt.kind === 'second_arena_exit'
                          ? 'bg-[#22092c]/95 hover:bg-[#320e40] border border-[#e879f9]/80 text-[#fae8ff] shadow-[0_0_20px_rgba(192,38,211,0.45)]'
                          : hud.activePrompt.kind === 'random_gate_enter'
                            ? 'bg-[#0b1f22]/95 hover:bg-[#102d31] border border-[#22d3ee]/80 text-[#ecfeff] shadow-[0_0_20px_rgba(34,211,238,0.4)]'
                            : hud.activePrompt.kind === 'random_gate_exit'
                              ? 'bg-[#230e19]/95 hover:bg-[#331324] border border-[#fb7185]/80 text-[#ffe4e6] shadow-[0_0_18px_rgba(251,113,133,0.35)]'
                              : hud.activePrompt.kind === 'shadow_evolution'
                                ? 'bg-[#1a1030]/92 hover:bg-[#261645] border border-[#c084fc]/70'
                                : hud.activePrompt.kind === 'master_tv' ||
                                    hud.activePrompt.kind === 'master_fridge'
                                  ? 'bg-[#0d1f33]/94 hover:bg-[#14304f] border border-[#38bdf8]/75 text-[#e0f2fe]'
                                  : hud.activePrompt.kind === 'master_gate_guards'
                                    ? 'bg-[#1a1033]/94 hover:bg-[#26174a] border border-[#a855f7]/75 text-[#f3e8ff]'
                                    : hud.activePrompt.kind === 'house_door_locked'
                                      ? 'bg-[#261318]/94 hover:bg-[#361a21] border border-[#fb7185]/70 text-[#ffe4e6]'
                                      : hud.activePrompt.kind === 'war_commander' ||
                                          hud.activePrompt.kind === 'war_rebuild'
                                        ? 'bg-[#1d1610]/94 hover:bg-[#2a2016] border border-[#facc15]/65'
                                        : hud.activePrompt.kind === 'city_conquest_enter' ||
                                            hud.activePrompt.kind === 'city_conquest_throne' ||
                                            hud.activePrompt.kind === 'city_conquest_command_table' ||
                                            hud.activePrompt.kind === 'city_conquest_treasury' ||
                                            hud.activePrompt.kind === 'city_conquest_admin_shop' ||
                                            hud.activePrompt.kind === 'city_conquest_royal_bed'
                                          ? 'bg-[#21170a]/95 hover:bg-[#31220e] border border-[#fbbf24]/75 text-[#fef3c7]'
                                          : hud.activePrompt.kind === 'city_conquest_exit'
                                            ? 'bg-[#131d2b]/95 hover:bg-[#1a283c] border border-[#38bdf8]/75 text-[#e0f2fe]'
                                            : hud.activePrompt.kind === 'city_management_office'
                                              ? 'bg-[#0d2229]/95 hover:bg-[#13323d] border border-[#38bdf8]/80 text-[#e0f2fe] shadow-[0_0_18px_rgba(56,189,248,0.32)]'
                                              : hud.activePrompt.kind === 'military_command_room' ||
                                                  hud.activePrompt.kind === 'military_missile_desk' ||
                                                  hud.activePrompt.kind === 'military_armory_shop' ||
                                                  hud.activePrompt.kind === 'military_training_yard' ||
                                                  hud.activePrompt.kind === 'military_base_gate'
                                                ? 'bg-[#0a1d2e]/95 hover:bg-[#0f2d47] border border-[#38bdf8]/85 text-[#e0f2fe] shadow-[0_0_18px_rgba(56,189,248,0.36)]'
                                                : 'bg-[#171411]/92 hover:bg-[#231e19] border border-[#d4a359]/60'
                  }`}
                >
                  {hud.activePrompt.kind === 'shop' ? (
                    <Store className="w-3.5 h-3.5 text-[#d4a359]" />
                  ) : hud.activePrompt.kind === 'npc' ? (
                    <MessageSquare className="w-3.5 h-3.5 text-[#d4a359]" />
                  ) : hud.activePrompt.kind === 'arena_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#38d9ff]" />
                  ) : hud.activePrompt.kind === 'ragna_arena_enter' ||
                      hud.activePrompt.kind === 'muzan_tunnel_enter' ||
                      hud.activePrompt.kind === 'k_plus_gate_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#f43f5e]" />
                  ) : hud.activePrompt.kind === 'k_plus_gate_sealed' ? (
                    <Lock className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'ragna_arena_exit' ||
                      hud.activePrompt.kind === 'muzan_tunnel_exit' ||
                      hud.activePrompt.kind === 'k_plus_gate_exit' ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'astral_arena_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#f43f5e]" />
                  ) : hud.activePrompt.kind === 'astral_arena_exit' ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#e879f9]" />
                  ) : hud.activePrompt.kind === 'second_arena_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#e879f9]" />
                  ) : hud.activePrompt.kind === 'second_arena_exit' ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#f43f5e]" />
                  ) : hud.activePrompt.kind === 'random_gate_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#22d3ee]" />
                  ) : hud.activePrompt.kind === 'random_gate_exit' ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'shadow_evolution' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#c084fc]" />
                  ) : hud.activePrompt.kind === 'war_commander' ? (
                    <Shield className="w-3.5 h-3.5 text-[#facc15]" />
                  ) : hud.activePrompt.kind === 'war_rebuild' ? (
                    <Hammer className="w-3.5 h-3.5 text-[#facc15]" />
                  ) : hud.activePrompt.kind === 'master_tv' ? (
                    <Tv className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : hud.activePrompt.kind === 'master_fridge' ? (
                    <Snowflake className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : hud.activePrompt.kind === 'master_sofa' ? (
                    <Home className="w-3.5 h-3.5 text-[#d4a359]" />
                  ) : hud.activePrompt.kind === 'master_gate_guards' ? (
                    <Shield className="w-3.5 h-3.5 text-[#c084fc]" />
                  ) : hud.activePrompt.kind === 'house_door_locked' ? (
                    <Lock className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'city_conquest_enter' ||
                      hud.activePrompt.kind === 'city_conquest_throne' ? (
                    <Crown className="w-3.5 h-3.5 text-[#fbbf24]" />
                  ) : hud.activePrompt.kind === 'city_conquest_command_table' ? (
                    <Compass className="w-3.5 h-3.5 text-[#fbbf24]" />
                  ) : hud.activePrompt.kind === 'city_conquest_treasury' ? (
                    <Coins className="w-3.5 h-3.5 text-[#4ade80]" />
                  ) : hud.activePrompt.kind === 'city_conquest_admin_shop' ? (
                    <Store className="w-3.5 h-3.5 text-[#34d399]" />
                  ) : hud.activePrompt.kind === 'city_conquest_royal_bed' ? (
                    <Home className="w-3.5 h-3.5 text-[#fde68a]" />
                  ) : hud.activePrompt.kind === 'city_conquest_exit' ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : hud.activePrompt.kind === 'city_management_office' ? (
                    <Landmark className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : hud.activePrompt.kind === 'military_command_room' ? (
                    <Radio className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : hud.activePrompt.kind === 'military_missile_desk' ? (
                    <Crosshair className="w-3.5 h-3.5 text-[#f97316]" />
                  ) : hud.activePrompt.kind === 'military_armory_shop' ? (
                    <Store className="w-3.5 h-3.5 text-[#fdba74]" />
                  ) : hud.activePrompt.kind === 'military_training_yard' ||
                      hud.activePrompt.kind === 'military_base_gate' ? (
                    <Shield className="w-3.5 h-3.5 text-[#38bdf8]" />
                  ) : (
                    <DoorOpen className="w-3.5 h-3.5 text-[#d4a359]" />
                  )}
                  <span>{hud.activePrompt.labelAr}</span>
                </button>
              )}

            {/* Open Starter Chest Compact Claim Card */}
            {awaitingStarterClaim && (
              <div className="pointer-events-auto w-full max-w-sm bg-[#161310]/94 border border-[#d4a359]/45 rounded-lg p-3 shadow-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#f5f0e8]">
                  <span>صندوق البداية</span>
                  <span className="text-[10px] text-[#d4a359]">
                    {BASIC_HOODIE_ITEM.nameAr} + {BASIC_SWORD_ITEM.nameAr}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => onClaimStarterChest(false)}
                    className="px-3 py-1.5 text-[11px] font-medium bg-[#25201a] hover:bg-[#312b23] text-[#f5f0e8] border border-[#f5f0e8]/12 rounded-md transition-colors cursor-pointer"
                  >
                    الحقيبة
                  </button>
                  <button
                    onClick={() => onClaimStarterChest(true)}
                    className="px-3 py-1.5 text-[11px] font-bold bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] rounded-md transition-colors cursor-pointer"
                  >
                    تجهيز الكل (F)
                  </button>
                </div>
              </div>
            )}

            {/* Minimal Edge-Aligned Desktop Combat Controls Only */}
            {!isMobileMode && settings.showControlHints && (
              <div className="pointer-events-auto fixed bottom-2.5 left-2.5 z-10 flex items-center gap-1">
                <button
                  type="button"
                  onClick={onTriggerAttack}
                  title="هجوم (J)"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#12100d]/78 hover:bg-[#1e1a15] border border-[#d4a359]/45 text-[10px] font-bold text-[#f5f0e8] cursor-pointer"
                >
                  <Sword className="w-3 h-3 text-[#ff9d6b]" />
                  <span>هجوم</span>
                  <kbd className="text-[9px] font-mono-tabular text-[#b8ae9e]">J</kbd>
                </button>

                {hud.activeAbility && (
                  <button
                    type="button"
                    onClick={onTriggerSpecial}
                    disabled={!cdReady}
                    title="قدرة خاصة (R)"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#12100d]/78 border text-[10px] font-bold ${
                      cdReady
                        ? 'border-[#d4a359]/50 text-[#f5f0e8] hover:bg-[#1e1a15] cursor-pointer'
                        : 'border-[#f5f0e8]/15 text-[#8f8576] cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-[#d4a359]" />
                    <span>{cdReady ? 'قدرة' : `${hud.abilityCooldownRemaining}ث`}</span>
                    <kbd className="text-[9px] font-mono-tabular text-[#b8ae9e]">R</kbd>
                  </button>
                )}

                {hud.isGuardianHoodieEquipped && (
                  <button
                    type="button"
                    onClick={onTriggerGuardianCombo}
                    disabled={!hoodieComboReady}
                    title="قدرة السترة (X)"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#12100d]/78 border text-[10px] font-bold ${
                      hoodieComboReady
                        ? 'border-[#38d9ff]/55 text-[#9beeff] hover:bg-[#122638] cursor-pointer'
                        : 'border-[#38d9ff]/20 text-[#6d7a88] cursor-not-allowed'
                    }`}
                  >
                    <Zap className="w-3 h-3 text-[#38d9ff]" />
                    <span>
                      {hoodieAbilityActive
                        ? 'نشط'
                        : hoodieComboReady
                          ? 'كومبو'
                          : `${hud.hoodieAbilityCooldownRemaining}ث`}
                    </span>
                    <kbd className="text-[9px] font-mono-tabular text-[#7ef3ff]">X</kbd>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onTriggerDodge}
                  title="مراوغة (C)"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#12100d]/78 hover:bg-[#1e1a15] border border-[#f5f0e8]/20 text-[10px] font-bold text-[#f5f0e8] cursor-pointer"
                >
                  <Wind className="w-3 h-3 text-[#9cd2df]" />
                  <span>مراوغة</span>
                  <kbd className="text-[9px] font-mono-tabular text-[#b8ae9e]">C</kbd>
                </button>
              </div>
            )}

            {/* Read-only Commander Status Badge */}
            {!isMobileMode &&
              !hud.inBossArena &&
              !hud.inSecondBossWorld &&
              !hud.inRagnaArena &&
              !hud.inMuzanTunnel &&
              !hud.inKPlusGateArena &&
              !hud.inCityConquest &&
              hud.kingdomWar?.commanderSummoned && (
              <div className="pointer-events-none fixed bottom-2.5 right-2.5 z-10 flex items-center gap-1">
                <span className="px-2 py-1 rounded-md bg-[#1c132b]/88 border border-[#a855f7]/50 text-[10px] font-mono-tabular font-bold text-[#e9d5ff]">
                  القائد {hud.kingdomWar.commanderRank}+{hud.kingdomWar.commanderLevel}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {isPaused && (
        <div
          dir="rtl"
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0a08]/80"
        >
          <div className="w-full max-w-sm bg-[#171411] border border-[#f5f0e8]/15 rounded-xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-[#d4a359] font-semibold">{hud.districtName}</span>
              <h2 className="font-display text-2xl font-bold text-[#f5f0e8]">إيقاف مؤقت</h2>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                onClick={onResume}
                className="w-full py-3 px-4 bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] font-bold text-sm rounded-lg transition-colors cursor-pointer"
              >
                متابعة اللعب
              </button>

              <button
                onClick={onOpenShadows}
                className="w-full py-2.5 px-4 bg-[#181533] hover:bg-[#231e4a] text-[#e9d5ff] border border-[#7c3aed]/40 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>جيش الظلال ({hud.shadows.length})</span>
                <Ghost className="w-4 h-4 text-[#a855f7]" />
              </button>

              <button
                onClick={onOpenInventory}
                className="w-full py-2.5 px-4 bg-[#201c17] hover:bg-[#2a251f] text-[#f5f0e8] border border-[#f5f0e8]/12 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>الحقيبة والمعدات</span>
                <Backpack className="w-4 h-4 text-[#d4a359]" />
              </button>

              <button
                onClick={onOpenMap}
                className="w-full py-2.5 px-4 bg-[#201c17] hover:bg-[#2a251f] text-[#f5f0e8] border border-[#f5f0e8]/12 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>خريطة المدينة والمعالم</span>
                <Map className="w-4 h-4 text-[#d4a359]" />
              </button>

              <button
                onClick={onManualSave}
                className="w-full py-2.5 px-4 bg-[#201c17] hover:bg-[#2a251f] text-[#f5f0e8] border border-[#f5f0e8]/12 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{isCloudSignedIn ? 'حفظ التقدم (محلي + سحابي)' : 'حفظ التقدم محلياً'}</span>
                <Save className="w-4 h-4 text-[#74d69c]" />
              </button>

              {hud.isOwnerAccount && onOpenOwnerAdmin && (
                <button
                  type="button"
                  onClick={onOpenOwnerAdmin}
                  className="w-full py-2.5 px-4 bg-[#241c10] hover:bg-[#332715] text-[#facc15] border border-[#facc15]/50 text-sm font-bold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>لوحة تحكم المالك (OWNER)</span>
                  <Crown className="w-4 h-4 text-[#facc15]" />
                </button>
              )}

              {onOpenDeveloperStudio && (
                <button
                  onClick={onOpenDeveloperStudio}
                  className="w-full py-2.5 px-4 bg-[#1c1629] hover:bg-[#281f3b] text-[#f3ebff] border border-[#a855f7]/40 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>استوديو المالك والمطورين</span>
                  <Code2 className="w-4 h-4 text-[#c084fc]" />
                </button>
              )}

              <button
                onClick={onOpenSettings}
                className="w-full py-2.5 px-4 bg-[#201c17] hover:bg-[#2a251f] text-[#f5f0e8] border border-[#f5f0e8]/12 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>الإعدادات</span>
                <Settings className="w-4 h-4 text-[#b8ae9e]" />
              </button>

              <button
                onClick={onReturnToMenu}
                className="w-full py-2.5 px-4 mt-1 bg-transparent hover:bg-[#f5f0e8]/8 text-[#c5bba9] border border-[#f5f0e8]/10 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                حفظ والعودة للقائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const GameHUD = React.memo(GameHUDInner);
