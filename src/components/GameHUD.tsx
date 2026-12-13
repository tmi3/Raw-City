import React, { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Award,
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
  Gift,
  Hammer,
  HelpCircle,
  Home,
  Landmark,
  Lock,
  Map,
  Menu,
  MessageSquare,
  PackageOpen,
  Pause,
  Radio,
  Save,
  ScrollText,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Store,
  Sword,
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
import { PLAYER_RANK_STYLES } from '../world/playerRank';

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
  onOpenDailyMissions?: () => void;
  onOpenShadows: () => void;
  onOpenPlayerRank?: () => void;
  onQuickSummonShadow: () => void;
  onOpenRedeemCodes?: () => void;
  onOpenSettings: () => void;
  onInteractWorld: () => void;
  onExtractShadow: () => void;
  onExitBuilding: () => void;
  onClaimStarterChest: (equipImmediately: boolean) => void;
  onTriggerAttack: () => void;
  onTriggerSpecial: () => void;
  onTriggerGuardianCombo: () => void;
  onTriggerPlayerInfinity?: () => void;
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
  onOpenCitadelElevator?: () => void;
}

const GameHUDInner: React.FC<GameHUDProps> = ({
  hud,
  settings,
  isPaused,
  isMobileMode,
  collectedNotice,
  floatingDamages,
  onResume,
  onPause,
  onOpenMap,
  onOpenInventory,
  onOpenDailyMissions,
  onOpenShadows,
  onOpenPlayerRank,
  onQuickSummonShadow,
  onOpenRedeemCodes,
  onOpenSettings,
  onInteractWorld,
  onExtractShadow,
  onExitBuilding,
  onClaimStarterChest,
  onTriggerAttack,
  onTriggerSpecial,
  onTriggerGuardianCombo,
  onTriggerPlayerInfinity,
  onTriggerDodge,
  onManualSave,
  onReturnToMenu,
  onOpenSurveillance,
  onOpenTvFromSofa,
  onStandUpFromSofa,
  isCloudSignedIn = false,
  onOpenDeveloperStudio,
  onOpenOwnerAdmin,
  onExitCityConquest,
  onOpenCityConquestCommand,
  onOpenCityConquestEconomy,
  onOpenMilitaryBase,
  onOpenSoldierControl,
  onOpenCitadelElevator,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isPaused) setMenuOpen(false);
  }, [isPaused]);

  const isLowHp = hud.hp / Math.max(1, hud.maxHp) <= 0.3;
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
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
      hud.boss.bossId === 'm-rank-gojo' ||
      hud.boss.bossId === 'elemental-monster' ||
      hud.boss.bossId === 'muzan-guard' ||
      hud.boss.bossId === 'k-plus-boss' ||
      hud.boss.bossId === 'itachi-boss') &&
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
      !hud.inItachiArena &&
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.towerBeaconScreen.onScreen
                    ? 'bg-[#081726]/86 border-[#38d9ff]/70 text-[#9ff4ff]'
                    : 'bg-[#081726]/78 border-[#38d9ff]/45 text-[#7ad9f5] opacity-85'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5 text-[#38d9ff] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  برج الزعيم
                </span>
                <span className="text-[9px] font-mono-tabular text-[#e0f9ff] whitespace-nowrap">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.secondBossBeaconScreen.onScreen
                    ? 'bg-[#1a0724]/86 border-[#e879f9]/75 text-[#f5d0fe]'
                    : 'bg-[#1a0724]/78 border-[#dc2626]/55 text-[#fda4af] opacity-85'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5 text-[#e879f9] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  بوابة الزعيم ٢
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fae8ff] whitespace-nowrap">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.astralBeaconScreen.onScreen
                    ? 'bg-[#140421]/88 border-[#f43f5e]/75 text-[#fecdd3]'
                    : 'bg-[#140421]/80 border-[#a855f7]/55 text-[#e9d5ff] opacity-85'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#f43f5e] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  ASTRAL TITAN
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fde4ff] whitespace-nowrap">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.ragnaBeaconScreen.onScreen
                    ? 'bg-[#2b0610]/88 border-[#f43f5e]/75 text-[#ffe4e6]'
                    : 'bg-[#2b0610]/80 border-[#dc2626]/55 text-[#fecdd3] opacity-85'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#e11d48] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  عرين راغنا · RAGNA
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fecdd3] whitespace-nowrap">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.muzanTunnelBeaconScreen.onScreen
                    ? 'bg-[#24050c]/88 border-[#e11d48]/75 text-[#ffe4e6]'
                    : 'bg-[#24050c]/80 border-[#be123c]/55 text-[#fecdd3] opacity-85'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#e11d48] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  النفق السري · موزان (S)
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fecdd3] whitespace-nowrap">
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
            !hud.inItachiArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.gojoBeaconScreen && (
              <div
                data-testid="gojo-beacon-marker"
                style={{
                  left: `${hud.gojoBeaconScreen.x}px`,
                  top: `${hud.gojoBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.gojoBeaconScreen.onScreen
                    ? 'bg-[#081b2e]/88 border-[#38bdf8]/75 text-[#e0f2fe]'
                    : 'bg-[#081b2e]/80 border-[#6366f1]/60 text-[#bae6fd] opacity-85'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  M-RANK GOJO
                </span>
                <span className="text-[9px] font-mono-tabular text-[#bae6fd] whitespace-nowrap">
                  {hud.gojoBeaconScreen.distance}م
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
            !hud.inItachiArena &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.itachiBeaconScreen && (
              <div
                data-testid="itachi-beacon-marker"
                style={{
                  left: `${hud.itachiBeaconScreen.x}px`,
                  top: `${hud.itachiBeaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.itachiBeaconScreen.onScreen
                    ? 'bg-[#2b0610]/90 border-[#ef4444]/85 text-[#ffe4e6]'
                    : 'bg-[#2b0610]/82 border-[#dc2626]/60 text-[#fecdd3] opacity-85'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#ef4444] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  بوابة إيتاتشي · M+
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fda4af] whitespace-nowrap">
                  {hud.itachiBeaconScreen.distance}م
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 bg-[#0e0a16]/86 text-[#f5f0ff] shadow-sm ${
                  hud.randomGate.screenBeacon.onScreen ? 'opacity-95' : 'opacity-80'
                }`}
              >
                <span
                  style={{ backgroundColor: hud.randomGate.accentHex }}
                  className="px-1 py-0.5 rounded text-[8.5px] font-black text-[#0c0a12] leading-none"
                >
                  {hud.randomGate.difficulty}
                </span>
                <span className="text-[9px] font-bold whitespace-nowrap">
                  بوابة صدع
                </span>
                <span className="text-[9px] font-mono-tabular whitespace-nowrap opacity-90">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.cityConquestBeaconScreen.onScreen
                    ? 'bg-[#1c1306]/86 border-[#fbbf24]/70 text-[#fef3c7]'
                    : 'bg-[#1c1306]/78 border-[#d97706]/50 text-[#fde68a] opacity-85'
                }`}
              >
                <Crown className="w-2.5 h-2.5 text-[#fbbf24] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  CITY CONQUEST
                </span>
                <span className="text-[9px] font-mono-tabular text-[#fef08a] whitespace-nowrap">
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
            !hud.inItachiArena &&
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
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.militaryBaseBeaconScreen.onScreen
                    ? 'bg-[#081726]/86 border-[#38bdf8]/70 text-[#e0f2fe]'
                    : 'bg-[#081726]/78 border-[#0284c7]/50 text-[#bae6fd] opacity-85'
                }`}
              >
                <Shield className="w-2.5 h-2.5 text-[#38bdf8] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  القاعدة العسكرية
                </span>
                <span className="text-[9px] font-mono-tabular text-[#7dd3fc] whitespace-nowrap">
                  {hud.militaryBaseBeaconScreen.distance}م
                </span>
              </div>
            )}

          {!hud.citadel?.insideCitadel &&
            !hud.insideBuildingName &&
            !hud.inBossArena &&
            !hud.inSecondBossWorld &&
            !hud.inRandomGateWorld &&
            !hud.inAstralDimension &&
            !hud.inRagnaArena &&
            !hud.inMuzanTunnel &&
            !hud.inKPlusGateArena &&
            !hud.inItachiArena &&
            !hud.inCityConquest &&
            !hud.bossGateEntering &&
            !hud.secondBossGateEntering &&
            hud.citadel?.beaconScreen && (
              <div
                data-testid="citadel-beacon-marker"
                style={{
                  left: `${hud.citadel.beaconScreen.x}px`,
                  top: `${hud.citadel.beaconScreen.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-2 py-0.5 rounded-full border backdrop-blur-xs flex items-center gap-1 shadow-sm ${
                  hud.citadel.beaconScreen.onScreen
                    ? 'bg-[#1a092e]/88 border-[#c084fc]/75 text-[#f5d0fe]'
                    : 'bg-[#1a092e]/78 border-[#a855f7]/50 text-[#e9d5ff] opacity-85'
                }`}
              >
                <Crown className="w-2.5 h-2.5 text-[#e879f9] shrink-0" />
                <span className="text-[9px] font-bold whitespace-nowrap">
                  قلعة KIRO · 100 طابق ({hud.citadel.rankRequirement})
                </span>
                <span className="text-[9px] font-mono-tabular text-[#f5d0fe] whitespace-nowrap">
                  {hud.citadel.beaconScreen.distance}م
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
          {/* Top Area: Top Corner HUD + Compact Upper-Center Status Stack */}
          <div className="flex flex-col gap-1.5">
            <div dir="ltr" className="flex items-start justify-between gap-2">
              {/* Top-Left: Compact Player HP + Shadow Energy + Coins & Contextual Shortcuts */}
              <div dir="rtl" className="flex flex-col gap-1.5 items-start">
                <div
                  data-testid="player-vitals-hud"
                  className="w-[152px] sm:w-[196px] px-2.5 py-1.5 rounded-lg bg-[#090512]/80 backdrop-blur-sm border border-white/10 shadow-[0_6px_18px_rgba(5,3,9,0.55)] flex flex-col gap-1"
                >
                  {/* Slim Player Health Bar */}
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-1 text-[9.5px] leading-none">
                      <span className="font-bold text-[#e2f7ec]">الصحة</span>
                      <span className="font-mono-tabular font-semibold text-[#f4f1fb]/90">
                        {hud.hp.toLocaleString('en-US')}/{hud.maxHp.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div
                      data-testid="player-hp-bar"
                      className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          isLowHp
                            ? 'bg-gradient-to-l from-[#fb7185] to-[#dc2626]'
                            : 'bg-gradient-to-l from-[#34d399] to-[#10b981]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Shadow Energy Bar Directly Below HP */}
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-1 text-[8.5px] leading-none">
                      <span className="font-semibold text-[#c4b5fd]">طاقة الظلال</span>
                      <span className="font-mono-tabular text-[#ddd6fe]">
                        {hud.energy.toLocaleString('en-US')}/{hud.maxEnergy.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div
                      data-testid="player-shadow-energy-bar"
                      className="w-full h-1 rounded-full bg-white/10 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full transition-all duration-150 bg-gradient-to-l from-[#38bdf8] via-[#a855f7] to-[#7c3aed]"
                        style={{ width: `${energyPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Compact Player Coins Readout */}
                  <div
                    data-testid="player-coins-hud"
                    className="pt-0.5 border-t border-white/10 flex items-center justify-between gap-1.5 text-[10px] leading-none"
                  >
                    <span className="text-[9px] font-medium text-[#d6cbe6]/80">العملات</span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular font-extrabold text-[#fde68a]">
                      <Coins className="w-3 h-3 text-[#fbbf24] shrink-0" />
                      <span>{hud.coins.toLocaleString('en-US')}</span>
                    </span>
                  </div>
                </div>

                {hud.playerRank && (() => {
                  const pr = hud.playerRank;
                  const rankVisual = PLAYER_RANK_STYLES[pr.currentRank];
                  return (
                    <button
                      type="button"
                      data-testid="hud-player-rank-btn"
                      onClick={onOpenPlayerRank}
                      title="عرض نظام الرتب وشروط الترقية التالية"
                      className="pointer-events-auto w-[152px] sm:w-[196px] px-2.5 py-1.5 rounded-lg bg-[#090512]/84 hover:bg-[#170c2b] backdrop-blur-sm border border-[#a855f7]/40 shadow-[0_6px_18px_rgba(5,3,9,0.5)] flex flex-col gap-1 cursor-pointer transition-colors text-right"
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded border font-mono-tabular text-[10px] font-black leading-none shrink-0 ${rankVisual.badgeClass}`}
                          >
                            {pr.currentRank}
                          </span>
                          <span className="text-[10px] font-bold text-[#f4f1fb] truncate">
                            {pr.isMaxRank ? 'القمة المطلقة' : `التالي: ${pr.nextRank}`}
                          </span>
                        </div>
                        <span className="text-[9.5px] font-mono-tabular font-extrabold text-[#d8b4fe] shrink-0">
                          {pr.readyProgressPct}%
                        </span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300 bg-gradient-to-l from-[#e879f9] via-[#a855f7] to-[#38bdf8]"
                          style={{ width: `${pr.readyProgressPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })()}

                {((hud.lifelongCoinBonusPct ?? 0) > 0 ||
                  (hud.powerBoost50RemainingSec ?? 0) > 0 ||
                  (hud.damageBoost25RemainingSec ?? 0) > 0 ||
                  (hud.luckBoost2xRemainingSec ?? 0) > 0 ||
                  (hud.coinsBoost2xRemainingSec ?? 0) > 0 ||
                  (hud.xpBoost2xRemainingSec ?? 0) > 0 ||
                  (hud.temporaryInfinityRemainingSec ?? 0) > 0 ||
                  (hud.temporaryGojoOutfitRemainingSec ?? 0) > 0) && (
                  <div
                    data-testid="active-redeem-boosts-hud"
                    className="flex flex-wrap gap-1 max-w-[230px]"
                  >
                    {(hud.lifelongCoinBonusPct ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#1c1306]/88 border border-[#fbbf24]/50 text-[9px] font-bold text-[#fde68a]">
                        +{hud.lifelongCoinBonusPct}% عملات
                      </span>
                    )}
                    {(hud.powerBoost50RemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#1b0d2c]/88 border border-[#c084fc]/55 text-[9px] font-bold text-[#f3e8ff]">
                        +50% قوة {Math.ceil((hud.powerBoost50RemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.damageBoost25RemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#2b0912]/88 border border-[#f43f5e]/55 text-[9px] font-bold text-[#ffe4e6]">
                        +25% ضرر {Math.ceil((hud.damageBoost25RemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.luckBoost2xRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#0a2219]/88 border border-[#34d399]/55 text-[9px] font-bold text-[#a7f3d0]">
                        ×2 حظ {Math.ceil((hud.luckBoost2xRemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.coinsBoost2xRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#211807]/88 border border-[#facc15]/55 text-[9px] font-bold text-[#fef08a]">
                        ×2 عملات {Math.ceil((hud.coinsBoost2xRemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.xpBoost2xRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#0a1b2e]/88 border border-[#38bdf8]/55 text-[9px] font-bold text-[#bae6fd]">
                        ×2 لفل {Math.ceil((hud.xpBoost2xRemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.temporaryInfinityRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#0c263f]/88 border border-[#38bdf8]/60 text-[9px] font-bold text-[#e0f2fe]">
                        لانهائية {Math.ceil((hud.temporaryInfinityRemainingSec ?? 0) / 60)}د
                      </span>
                    )}
                    {(hud.temporaryGojoOutfitRemainingSec ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#180d2d]/88 border border-[#a855f7]/60 text-[9px] font-bold text-[#e9d5ff]">
                        غوجو {Math.ceil((hud.temporaryGojoOutfitRemainingSec ?? 0) / 3600)}س
                      </span>
                    )}
                  </div>
                )}

                {hud.isOwnerAccount && onOpenOwnerAdmin && (
                  <button
                    type="button"
                    onClick={onOpenOwnerAdmin}
                    title="لوحة تحكم المالك"
                    className="pointer-events-auto self-start flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0b0614]/86 hover:bg-[#170c2b] border border-[#a855f7]/50 text-[10px] font-extrabold text-[#f4f1fb] cursor-pointer transition-colors"
                  >
                    <Crown className="w-3 h-3 text-[#f43f5e]" />
                    <span>OWNER</span>
                  </button>
                )}

                {hud.insideBuildingName && (
                  <button
                    onClick={onExitBuilding}
                    className="pointer-events-auto self-start flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0b0614]/86 hover:bg-[#170c2b] border border-[#a855f7]/45 text-[10px] font-bold text-[#f4f1fb] cursor-pointer transition-colors"
                  >
                    <DoorOpen className="w-3 h-3 text-[#c084fc]" />
                    <span>خروج</span>
                  </button>
                )}

                {/* Desktop-only interactive shadow action controls */}
                {!isMobileMode && (
                  <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={onOpenShadows}
                      title="الظلال (U)"
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0b0614]/84 hover:bg-[#170c2b] border border-[#8b5cf6]/45 text-[10px] font-bold text-[#ede9fe] transition-colors cursor-pointer"
                    >
                      <Ghost className="w-3 h-3 text-[#c084fc]" />
                      <span>الظلال</span>
                    </button>

                    <button
                      type="button"
                      onClick={onQuickSummonShadow}
                      title="استدعاء / إخفاء جميع الظلال (G)"
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                        anyShadowSummoned
                          ? 'bg-[#2a124a]/90 hover:bg-[#381863] border-[#c084fc]/65 text-[#f5f3ff]'
                          : 'bg-[#0b0614]/84 hover:bg-[#170c2b] border-[#8b5cf6]/40 text-[#d8b4fe]'
                      }`}
                    >
                      <Zap className="w-3 h-3 text-[#a855f7]" />
                      <span>{anyShadowSummoned ? 'إخفاء الكل' : 'استدعاء الكل'}</span>
                    </button>
                  </div>
                )}

                {/* CITY CONQUEST Interactive Action Buttons */}
                {hud.inCityConquest && hud.cityConquest && (
                  <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
                    {!isMobileMode && onOpenCityConquestCommand && (
                      <button
                        type="button"
                        onClick={onOpenCityConquestCommand}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0b0614]/86 hover:bg-[#170c2b] border border-[#a855f7]/50 text-[10px] font-bold text-[#f4f1fb] cursor-pointer transition-colors"
                      >
                        <Compass className="w-3 h-3 text-[#c084fc]" />
                        <span>القيادة</span>
                      </button>
                    )}
                    {!isMobileMode && onOpenCityConquestEconomy && (
                      <button
                        type="button"
                        onClick={onOpenCityConquestEconomy}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0b0614]/86 hover:bg-[#170c2b] border border-[#a855f7]/50 text-[10px] font-bold text-[#f4f1fb] cursor-pointer transition-colors"
                      >
                        <Coins className="w-3 h-3 text-[#c084fc]" />
                        <span>الاقتصاد</span>
                      </button>
                    )}
                    {onExitCityConquest && (
                      <button
                        type="button"
                        onClick={onExitCityConquest}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0b0614]/86 hover:bg-[#170c2b] border border-[#f43f5e]/50 text-[10px] font-bold text-[#ffe4e6] cursor-pointer transition-colors"
                      >
                        <DoorOpen className="w-3 h-3 text-[#f43f5e]" />
                        <span>KIRO CITY</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Top-Right Corner: Clear Inventory & Map Buttons + Compact Menu */}
              <div
                dir="rtl"
                className={`pointer-events-auto relative flex items-center gap-1 sm:gap-1.5 shrink-0 ${
                  settings.showFpsCounter ? 'mt-8 sm:mt-9' : ''
                }`}
              >
                <button
                  type="button"
                  data-testid="hud-inventory-btn"
                  onClick={onOpenInventory}
                  title="الحقيبة (I)"
                  className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#090512]/84 backdrop-blur-sm hover:bg-[#170d2c] border border-[#a855f7]/45 text-[10.5px] sm:text-[11px] font-bold text-[#f4f1fb] shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Backpack className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
                  <span>الحقيبة</span>
                  <kbd className="hidden sm:inline text-[9.5px] font-mono-tabular text-[#b7aad6]">I</kbd>
                </button>

                {onOpenRedeemCodes && (
                  <button
                    type="button"
                    data-testid="hud-redeem-btn"
                    onClick={onOpenRedeemCodes}
                    title="استبدال كود الهدايا"
                    className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#190c2b]/88 backdrop-blur-sm hover:bg-[#2a1447] border border-[#fbbf24]/50 text-[10.5px] sm:text-[11px] font-bold text-[#fde68a] shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Gift className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                    <span>🎁 استبدال كود</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="hud-map-btn"
                  onClick={onOpenMap}
                  title="الخريطة (M)"
                  className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#090512]/84 backdrop-blur-sm hover:bg-[#170d2c] border border-[#a855f7]/45 text-[10.5px] sm:text-[11px] font-bold text-[#f4f1fb] shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Map className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                  <span>الخريطة</span>
                  <kbd className="hidden sm:inline text-[9.5px] font-mono-tabular text-[#b7aad6]">M</kbd>
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  title="القائمة"
                  className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#090512]/84 backdrop-blur-sm hover:bg-[#170d2c] border border-[#a855f7]/45 text-[10.5px] sm:text-[11px] font-bold text-[#f4f1fb] shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Menu className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
                  <span>القائمة</span>
                  {(hud.dailyMissions?.claimableCount ?? 0) > 0 && (
                    <span className="px-1 py-0.2 rounded bg-[#f59e0b] text-[#140a02] text-[9.5px] font-black font-mono-tabular">
                      {hud.dailyMissions?.claimableCount}
                    </span>
                  )}
                </button>

                {menuOpen && (
                  <div className="absolute top-10 left-0 sm:right-0 sm:left-auto z-30 w-52 p-1 rounded-lg bg-[#090512]/96 border border-[#a855f7]/35 shadow-[0_12px_32px_rgba(5,3,9,0.85)] flex flex-col gap-0.5">
                    {onOpenDailyMissions && (
                      <button
                        type="button"
                        data-testid="play-menu-daily-missions"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenDailyMissions();
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#180d2d]/85 hover:bg-[#251445] border border-[#a855f7]/30 text-xs font-bold text-[#fde68a] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <ScrollText className="w-3.5 h-3.5 text-[#fbbf24]" />
                          <span>المهام اليومية</span>
                        </span>
                        {(hud.dailyMissions?.claimableCount ?? 0) > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#f59e0b] text-[#140a02] text-[10px] font-black font-mono-tabular">
                            CLAIM {hud.dailyMissions?.claimableCount}
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono-tabular text-[#c084fc]">
                            {hud.dailyMissions?.completedCount ?? 0}/10
                          </span>
                        )}
                      </button>
                    )}

                    {onOpenPlayerRank && (
                      <button
                        type="button"
                        data-testid="play-menu-player-rank"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenPlayerRank();
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#160d29]/85 hover:bg-[#231442] border border-[#a855f7]/35 text-xs font-bold text-[#e9d5ff] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Award className="w-3.5 h-3.5 text-[#e879f9]" />
                          <span>نظام الرتب</span>
                        </span>
                        <span className="text-[10px] font-mono-tabular font-black text-[#fde68a]">
                          {hud.playerRank?.currentRank ?? 'E'}
                        </span>
                      </button>
                    )}

                    {onOpenRedeemCodes && (
                      <button
                        type="button"
                        data-testid="play-menu-redeem-codes"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenRedeemCodes();
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#1b0e30]/85 hover:bg-[#2b174d] border border-[#fbbf24]/35 text-xs font-bold text-[#fde68a] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Gift className="w-3.5 h-3.5 text-[#fbbf24]" />
                          <span>🎁 استبدال كود</span>
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenInventory();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-[#190f2e] text-xs font-semibold text-[#f4f1fb] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Backpack className="w-3.5 h-3.5 text-[#c084fc]" />
                        <span>الحقيبة</span>
                      </span>
                      <kbd className="text-[10px] font-mono-tabular text-[#9b8eb8]">I</kbd>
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

            {/* Compact Upper-Center Floating Status Stack (tucked cleanly beneath top bar) */}
            <div className="flex flex-col items-center gap-1 px-1">
              {rescueActive && hud.rescueState && (
                <div className="px-2.5 py-0.5 rounded-md bg-[#0b1326]/82 backdrop-blur-sm border border-[#38bdf8]/45 text-[9.5px] font-bold text-[#e0f2fe]">
                  {hud.rescueState.bannerAr}
                </div>
              )}

              {hud.playerInfinity && hud.playerInfinity.activeRemainingSec > 0 && (
                <div
                  data-testid="player-infinity-active-banner"
                  className="px-2.5 py-0.5 rounded-full bg-gradient-to-l from-[#0c4a6e]/88 to-[#312e81]/88 backdrop-blur-sm border border-[#38bdf8]/65 text-[9.5px] font-bold text-[#e0f2fe] flex items-center gap-1"
                >
                  <Eye className="w-2.5 h-2.5 text-[#38bdf8]" />
                  <span>
                    INFINITY نشط · ضرر ×2 · {Math.ceil(hud.playerInfinity.activeRemainingSec)}ث
                  </span>
                </div>
              )}

              {hud.ragnaAmbushActive && (
                <div
                  data-testid="ragna-ambush-banner"
                  className="px-3 py-1 rounded-md bg-[#2b050d]/88 backdrop-blur-sm border border-[#f43f5e]/70 text-[10px] font-bold text-[#ffe4e6]"
                >
                  كمين مفاجئ من الخلف · راغنا يطاردك في الممر السري!
                </div>
              )}

              {hud.citadel?.insideCitadel && (
                <div
                  data-testid="citadel-hud-strip"
                  className="w-full max-w-[360px] sm:max-w-[430px] px-3 py-1.5 rounded-xl bg-[#0e061b]/88 backdrop-blur-sm border border-[#c084fc]/55 shadow-[0_8px_24px_rgba(88,28,135,0.35)] flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {hud.citadel.floorRankBadge && (
                        <span className="px-1.5 py-0.5 rounded bg-[#4c1d95] border border-[#e879f9]/65 text-[9px] font-mono-tabular font-black text-[#fae8ff] shrink-0">
                          {hud.citadel.floorRankBadge}
                        </span>
                      )}
                      <span className="font-extrabold text-[#f5f3ff] truncate">
                        {hud.citadel.inLobby
                          ? 'قلعة KIRO · الـ100 طابق · البهو'
                          : hud.citadel.floorTitleAr}
                      </span>
                    </div>
                    {onOpenCitadelElevator && hud.citadel.entryUnlocked && (
                      <button
                        type="button"
                        data-testid="citadel-hud-elevator-btn"
                        onClick={onOpenCitadelElevator}
                        className="pointer-events-auto px-2 py-0.5 rounded bg-[#6d28d9] hover:bg-[#7c3aed] border border-[#e879f9]/65 text-[9.5px] font-extrabold text-white flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <ArrowUpDown className="w-2.5 h-2.5" />
                        <span>المصعد</span>
                      </button>
                    )}
                  </div>

                  {hud.citadel.inLobby ? (
                    <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#d8b4fe]">
                      <span>
                        {hud.citadel.entryUnlocked
                          ? `الدخول مفتوح · نقطة التقدم: ط ${hud.citadel.checkpointFloor}`
                          : `مقفل · يتطلب رتبة ${hud.citadel.rankRequirement}`}
                      </span>
                      <span className="font-mono-tabular text-[#fde68a]">
                        {hud.citadel.clearedFloors.length}/{hud.citadel.implementedFloors} مكتمل
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono-tabular">
                        <span className={hud.citadel.floorCleared ? 'text-[#6ee7b7] font-bold' : 'text-[#fda4af] font-bold'}>
                          {hud.citadel.floorCleared
                            ? '✓ تم تطهير الطابق'
                            : `الوحوش: ${hud.citadel.mobsAlive}/${hud.citadel.mobsTotal}`}
                        </span>
                        <span className="text-[#c4b5fd]">
                          نقطة العودة: ط {hud.citadel.checkpointFloor}
                        </span>
                      </div>

                      {hud.citadel.activeBoss && (
                        <div className="flex flex-col gap-0.5 pt-0.5">
                          <div className="flex items-center justify-between gap-2 text-[9.5px] leading-none">
                            <span className="font-bold text-[#ffe4e6] truncate flex items-center gap-1">
                              <Crown className="w-3 h-3 text-[#facc15] shrink-0" />
                              <span className="truncate">{hud.citadel.activeBoss.nameAr}</span>
                            </span>
                            <span className="font-mono-tabular text-[#fda4af] shrink-0">
                              {hud.citadel.activeBoss.hp.toLocaleString('en-US')}/
                              {hud.citadel.activeBoss.maxHp.toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#1f0812] border border-[#f43f5e]/55 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-l from-[#facc15] via-[#f43f5e] to-[#991b1b] transition-all duration-150"
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    (hud.citadel.activeBoss.hp /
                                      Math.max(1, hud.citadel.activeBoss.maxHp)) *
                                      100,
                                  ),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="text-[9.5px] leading-snug truncate">
                        {hud.citadel.secretFoundOnCurrentFloor ? (
                          <span className="text-[#6ee7b7] font-bold">
                            ✓ تم كشف واستلام سر هذا الطابق
                          </span>
                        ) : hud.citadel.secretHintAr ? (
                          <span className="text-[#fde68a]">
                            ★ تلميح السر: {hud.citadel.secretHintAr}
                          </span>
                        ) : null}
                      </div>
                    </>
                  )}
                </div>
              )}

              {tojiInvasionActive && tojiInvasion && (
                <div
                  data-testid="toji-invasion-hud"
                  className="w-52 sm:w-72 flex flex-col gap-0.5 items-center bg-[#090512]/72 backdrop-blur-sm border border-[#f43f5e]/45 rounded-lg px-2.5 py-1"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-[9.5px] leading-none">
                    <span className="font-bold text-[#ffe4e6] flex items-center gap-1 truncate">
                      <span className="px-1 py-0.5 rounded bg-[#be123c] text-white text-[8.5px] font-black">
                        T{tojiInvasion.escalationLevel}
                      </span>
                      <span className="truncate">غزو TOJI</span>
                    </span>
                    <span className="font-mono-tabular text-[#fda4af] shrink-0">
                      {tojiInvasion.hp.toLocaleString('en-US')}/{tojiInvasion.maxHp.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="relative w-full h-1.5 bg-[#16050a]/95 rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-150 bg-gradient-to-l from-[#fb7185] via-[#e11d48] to-[#7f1d1d]"
                      style={{ width: `${tojiHpPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1 text-[9px] text-[#ffe4e6]/90">
                    <span>
                      {tojiInvasion.currentTargetLabelAr} ({Math.round(tojiInvasion.distance)}م)
                    </span>
                    {tojiInvasion.wallBreached && (
                      <span className="text-[#fca5a5] font-bold">· اختراق الأسوار</span>
                    )}
                  </div>
                  {tojiInvasion.specialPhase !== 'none' && (
                    <span className="text-[9px] font-bold text-[#fda4af]">
                      {tojiInvasion.specialPhase === 'finisher'
                        ? '⚡ نصل السماء المعكوس + طلقة مسدس!'
                        : '⚠️ هجوم TOJI السريع — راوغ!'}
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
              !hud.inItachiArena &&
              !hud.inCityConquest && (
                <button
                  type="button"
                  onClick={() => onOpenMilitaryBase?.('build_repair')}
                  className="pointer-events-auto px-2.5 py-1 rounded-md bg-[#1c1308]/88 backdrop-blur-sm hover:bg-[#2b1d0b] border border-[#f59e0b]/55 text-[9.5px] font-bold text-[#fde68a] flex items-center gap-1.5 shadow-md cursor-pointer transition-colors"
                >
                  <Hammer className="w-3 h-3 text-[#fbbf24]" />
                  <span>
                    {damagedAfterTojiCount} منشأة/سور متضرر — إصلاح
                  </span>
                </button>
              )}

            {/* Minimal Thin Short Boss Health Bar */}
            {bossActive && hud.boss && !invasionActive && (() => {
              const isDarknessBoss = hud.boss.bossId === 'darkness-king';
              const isSasukeBoss = hud.boss.bossId === 'sasuke-boss';
              const isGojoBoss = hud.boss.bossId === 'm-rank-gojo';
              const isElementalBoss = hud.boss.bossId === 'elemental-monster';
              const isAstralBoss = hud.boss.bossId === 'astral-titan';
              const isRagnaBoss = hud.boss.bossId === 'ragna-boss';
              const isMuzanGuard = hud.boss.bossId === 'muzan-guard';
              const isKPlusBoss = hud.boss.bossId === 'k-plus-boss';
              const isItachiBoss = hud.boss.bossId === 'itachi-boss';
              const isCrimsonTop = isRagnaBoss || isMuzanGuard || isKPlusBoss || isItachiBoss;
              return (
                <div
                  data-testid={
                    isGojoBoss
                      ? 'gojo-boss-health-bar'
                      : isItachiBoss
                        ? 'itachi-boss-health-bar'
                        : isMuzanGuard
                          ? 'muzan-boss-health-bar'
                          : isKPlusBoss
                            ? 'k-plus-boss-health-bar'
                            : isRagnaBoss
                              ? 'ragna-boss-health-bar'
                              : isElementalBoss
                                ? 'elemental-boss-health-bar'
                                : undefined
                  }
                  className="w-52 sm:w-68 flex flex-col gap-0.5 items-center"
                >
                  <div className="w-full flex items-center justify-between gap-2 text-[9.5px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                    <span
                      className={`font-bold truncate flex items-center gap-1 ${
                        isGojoBoss
                          ? 'text-[#e0f2fe]'
                          : isCrimsonTop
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
                          className={`px-1 py-0.5 rounded text-[8.5px] font-black leading-none shrink-0 ${
                            isGojoBoss
                              ? 'bg-[#0c4a6e] text-[#bae6fd] border border-[#38bdf8]/70'
                              : isKPlusBoss
                                ? 'bg-[#e11d48] text-white border border-[#fda4af]/65'
                                : 'bg-[#3b0714] text-[#fda4af] border border-[#f43f5e]/65'
                          }`}
                        >
                          {hud.boss.rankBadge}
                        </span>
                      )}
                      <span className="truncate">
                        {hud.boss.nameAr}
                        {(isGojoBoss || isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) &&
                        hud.boss.phaseLabelAr
                          ? ` · ${hud.boss.phaseLabelAr}`
                          : ''}
                      </span>
                    </span>
                    <span
                      className={`font-mono-tabular shrink-0 ${
                        isGojoBoss
                          ? 'text-[#7dd3fc]'
                          : isCrimsonTop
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
                      isGojoBoss
                        ? 'h-2 bg-[#061324]/92 border border-[#38bdf8]/65'
                        : isCrimsonTop
                          ? 'h-2 bg-[#16050a]/92 border border-[#f43f5e]/65'
                          : isAstralBoss
                            ? 'h-2 bg-[#12061c]/92 border border-[#a855f7]/55'
                            : 'h-1.5 bg-[#1a1f2b]/90'
                    } rounded-full overflow-hidden`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isGojoBoss
                          ? hud.boss.phase >= 2
                            ? 'bg-gradient-to-l from-[#c084fc] via-[#38bdf8] to-[#4f46e5]'
                            : 'bg-gradient-to-l from-[#38bdf8] to-[#4f46e5]'
                          : isCrimsonTop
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
                    {isGojoBoss ? (
                      <>
                        {/* 200,000,000 HP INFINITY Phase 2 Threshold (50%) */}
                        <div className="absolute top-0 bottom-0 right-1/2 w-[1.5px] bg-white/90 pointer-events-none" />
                      </>
                    ) : isCrimsonTop ? (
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
                  {(isGojoBoss || isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) && hud.boss.warningAr && (
                    <span
                      className={`px-2 py-0.5 rounded text-[9.5px] font-bold border backdrop-blur-sm ${
                        isGojoBoss
                          ? 'bg-[#081d33]/88 border-[#38bdf8]/75 text-[#e0f2fe]'
                          : isCrimsonTop
                            ? 'bg-[#2b0610]/88 border-[#f43f5e]/75 text-[#ffe4e6]'
                            : isAstralBoss
                              ? 'bg-[#1f0628]/88 border-[#f43f5e]/70 text-[#fecdd3]'
                              : isElementalBoss
                                ? 'bg-[#082230]/88 border-[#22d3ee]/65 text-[#cffafe]'
                                : 'bg-[#2c0913]/86 border-[#f43f5e]/60 text-[#fecdd3]'
                      }`}
                    >
                      {hud.boss.warningAr}
                    </span>
                  )}
                  {(isGojoBoss || isDarknessBoss || isSasukeBoss || isElementalBoss || isAstralBoss || isCrimsonTop) && hud.boss.phaseBannerAr && (
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border backdrop-blur-sm ${
                        isGojoBoss
                          ? 'bg-[#0a233d]/88 border-[#38bdf8]/75 text-[#e0f2fe]'
                          : isCrimsonTop
                            ? 'bg-[#29050e]/88 border-[#f43f5e]/75 text-[#ffe4e6]'
                            : isAstralBoss
                              ? 'bg-[#160524]/88 border-[#f43f5e]/70 text-[#fae8ff]'
                              : isElementalBoss
                                ? 'bg-[#082032]/88 border-[#38bdf8]/65 text-[#e0f2fe]'
                                : isSasukeBoss
                                  ? 'bg-[#2a0a10]/88 border-[#f87171]/60 text-[#fecaca]'
                                  : 'bg-[#1d092b]/88 border-[#e879f9]/60 text-[#fae8ff]'
                      }`}
                    >
                      {hud.boss.phaseBannerAr}
                    </span>
                  )}
                  {isMuzanGuard && hud.boss.status === 'defeated' && (
                    <div className="px-2.5 py-0.5 rounded bg-[#16050b]/88 border border-[#f43f5e]/60 text-[9.5px] font-bold text-[#ffe4e6] flex items-center gap-1.5">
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
              <div className="w-48 sm:w-60 flex flex-col gap-0.5 items-center">
                <div className="w-full flex items-center justify-between text-[9.5px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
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
              <div className="mt-1 text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                <span
                  className={`font-display text-base sm:text-xl font-black ${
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
                    className="w-52 sm:w-72 flex flex-col gap-0.5 items-center"
                  >
                    <div className="w-full flex items-center justify-between gap-2 text-[9.5px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <span className="font-extrabold text-[#fef3c7] flex items-center gap-1 truncate">
                        <Crown className="w-3 h-3 text-[#fbbf24] shrink-0" />
                        <span className="truncate">
                          {king.nameAr} · م{king.phase}
                        </span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#fde68a] shrink-0">
                        {king.hp.toLocaleString('en-US')}/{king.maxHp.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div className="relative w-full h-2 bg-[#1b1207]/92 border border-[#fbbf24]/60 rounded-full overflow-hidden">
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
                    <div className="flex flex-wrap items-center justify-center gap-1 text-[9px]">
                      <span className="px-1.5 py-0.5 rounded bg-[#1b1309]/82 border border-[#fbbf24]/30 text-[#fde68a] font-bold">
                        الجيش: {hud.cityConquest.armyAlive}/{hud.cityConquest.armyTotal}
                      </span>
                      {hud.cityConquest.tacticalStanceAr && (
                        <span className="px-1.5 py-0.5 rounded bg-[#1a1026]/82 border border-[#c084fc]/35 text-[#f3e8ff] font-bold">
                          {hud.cityConquest.tacticalStanceAr}
                        </span>
                      )}
                      {king.warningAr && (
                        <span className="px-2 py-0.5 rounded bg-[#2c0d0e]/88 border border-[#ef4444]/65 text-[#fecaca] font-bold">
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
                <div className="px-2.5 py-0.5 rounded-md bg-[#1b1409]/84 backdrop-blur-sm border border-[#fbbf24]/45 text-[10px] font-bold text-[#fef3c7] flex items-center gap-1.5">
                  <Crown className="w-3 h-3 text-[#fbbf24]" />
                  <span>القصر الملكي: {hud.cityConquest.currentRoomAr}</span>
                </div>
              )}

            {/* Kingdom War Compact Top Status */}
            {!bossActive && !hud.inBossArena && !hud.inSecondBossWorld && !hud.inRandomGateWorld && !hud.inAstralDimension && !hud.inRagnaArena && !hud.inMuzanTunnel && !hud.inKPlusGateArena && !hud.inItachiArena && !hud.inCityConquest && hud.kingdomWar && (
              <div className="flex flex-col items-center gap-1 max-w-[90vw]">
                {hud.kingdomWar.phase === 'countdown' && hud.kingdomWar.level5AttackTriggered && (
                  <div className="px-2.5 py-1 rounded-lg bg-[#140a0e]/82 backdrop-blur-sm border border-[#ef4444]/45 flex items-center justify-center gap-2 text-[10px]">
                    <Clock className="w-3 h-3 text-[#f87171] shrink-0" />
                    <span className="font-bold text-[#fecaca]">
                      {`الموجة ${hud.kingdomWar.wave === 2 ? '٢' : '١'} خلال`}
                    </span>
                    <span className="font-mono-tabular font-extrabold text-[#fef08a]">
                      {hud.kingdomWar.countdownFormatted}
                    </span>
                  </div>
                )}

                {hud.kingdomWar.phase === 'attack_active' && (
                  <div className="w-full max-w-[270px] sm:max-w-[330px] px-2.5 py-1 rounded-lg bg-[#120b10]/82 backdrop-blur-sm border border-[#ef4444]/45 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-bold flex-wrap">
                      <span className="text-[#fca5a5]">
                        م{hud.kingdomWar.wave} · {hud.kingdomWar.monstersAlive}/{hud.kingdomWar.monstersTotal}
                      </span>
                      <span className="font-mono-tabular text-[#86efac]">
                        الحراس {hud.kingdomWar.guardsAlive}/{hud.kingdomWar.guardsTotal}
                      </span>
                      <span className="font-mono-tabular text-[#fde68a]">
                        المملكة {hud.kingdomWar.kingdomIntegrity}%
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#291519] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#22c55e] transition-all duration-200"
                        style={{ width: `${hud.kingdomWar.kingdomIntegrity}%` }}
                      />
                    </div>
                    {(hud.kingdomWar.enemyCommander && !hud.kingdomWar.enemyCommander.defeated) ||
                    hud.kingdomWar.bosses.some((b) => !b.defeated) ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                        {hud.kingdomWar.enemyCommander && !hud.kingdomWar.enemyCommander.defeated && (
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center justify-between text-[8.5px] text-[#fde68a]">
                              <span className="truncate font-bold">قائد الغزو</span>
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
                              <div className="flex items-center justify-between text-[8.5px] text-[#f5f0e8]/90">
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
                    ) : null}
                  </div>
                )}

                {hud.kingdomWar.phase === 'rebuilding' && (
                  <div className="w-full max-w-[250px] px-2.5 py-1 rounded-lg bg-[#1c160c]/84 backdrop-blur-sm border border-[#facc15]/45 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold text-[#fef08a]">
                      <span className="flex items-center gap-1">
                        <Hammer className="w-3 h-3" />
                        <span>إعمار المملكة (F)</span>
                      </span>
                      <span className="font-mono-tabular">{hud.kingdomWar.rebuildProgress}%</span>
                    </div>
                    <div className="w-full h-1 bg-[#292112] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#facc15] transition-all duration-200"
                        style={{ width: `${hud.kingdomWar.rebuildProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud.kingdomWar.phase === 'occupied' && (
                  <div className="w-full max-w-[270px] px-2.5 py-1 rounded-lg bg-[#1f0e13]/84 backdrop-blur-sm border border-[#ef4444]/50 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold text-[#fecaca]">
                      <span>تحرير الأحياء</span>
                      <span className="font-mono-tabular">
                        {hud.kingdomWar.occupiedDistrictsClearedCount}/{hud.kingdomWar.occupiedDistrictsTotal}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1 text-[8.5px]">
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
                  <div className="px-2.5 py-0.5 rounded-md bg-[#12101a]/86 backdrop-blur-sm border border-[#d4a359]/45 text-[10px] font-bold text-[#fef08a] text-center">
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
              !hud.inItachiArena &&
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
                    style={{ borderColor: `${rg.accentHex}75` }}
                    className="w-full max-w-[260px] sm:max-w-[300px] px-2.5 py-1 rounded-lg bg-[#090512]/82 backdrop-blur-sm border flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[10px]">
                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          style={{ backgroundColor: rg.accentHex }}
                          className="px-1 py-0.5 rounded text-[8.5px] font-black text-[#0b0812] leading-none shrink-0"
                        >
                          {rg.difficulty}
                        </span>
                        <span className="font-bold text-[#f5f0ff] truncate">
                          {rg.titleAr} · {rg.locationNameAr}
                        </span>
                      </div>
                      <span
                        style={{ color: rg.accentHex }}
                        className="font-mono-tabular font-bold flex items-center gap-0.5 shrink-0"
                      >
                        <Clock className="w-2.5 h-2.5" />
                        {timerText}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-white/12 overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: rg.accentHex }}
                        className="h-full transition-[width] duration-300"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-[#d6cbe6] font-mono-tabular">
                      <span>
                        الوحوش: {rg.monstersAlive}/{rg.monstersTotal}
                      </span>
                      {rg.insideRandomGate ? (
                        <span style={{ color: rg.accentHex }} className="font-sans font-bold">
                          بوابة الخروج (F)
                        </span>
                      ) : (
                        <span>{rg.distanceMeters}م</span>
                      )}
                    </div>
                  </div>
                );
              })()}

            {hud.voidSwordShopBanner && (
              <div
                data-testid="void-sword-shop-banner"
                className="w-full max-w-[280px] sm:max-w-[340px] px-3 py-1.5 rounded-lg bg-[#0c0614]/88 backdrop-blur-sm border border-[#a855f7]/75 text-center flex flex-col items-center gap-0.5"
              >
                <div className="flex items-center gap-1 text-[11px] font-bold text-[#f3e8ff]">
                  <Zap className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
                  <span dir="ltr" className="truncate">{hud.voidSwordShopBanner}</span>
                </div>
                <div className="text-[9.5px] font-medium text-[#d8b4fe]">
                  متاح الآن في السوق · {VOID_DESTROYER_SWORD_PRICE.toLocaleString('en-US')} د.س
                </div>
              </div>
            )}

            {collectedNotice && (
              <div
                key={collectedNotice.id}
                className="animate-collect-in px-2 py-0.5 rounded-md bg-[#0b0614]/84 backdrop-blur-sm border border-[#a855f7]/45 flex items-center gap-1.5 text-[10px]"
              >
                <img
                  src={getItemImageUrl(collectedNotice.item.id)}
                  alt={collectedNotice.item.nameAr}
                  className="w-5 h-5 rounded object-cover shrink-0"
                />
                <span className="font-bold text-[#f4f1fb]">{collectedNotice.item.nameAr}</span>
                {collectedNotice.countAdded > 1 && (
                  <span className="font-mono-tabular text-[#c084fc]">
                    ×{collectedNotice.countAdded}
                  </span>
                )}
              </div>
            )}
            </div>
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
                type="button"
                data-testid="manual-extract-shadow-btn"
                onClick={onExtractShadow}
                className={`pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-white text-[11px] font-bold cursor-pointer transition-colors shadow-[0_0_18px_rgba(139,92,246,0.45)] ${
                  hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingAstralExtraction
                    ? 'bg-gradient-to-l from-[#be123c] to-[#7e22ce] hover:from-[#e11d48] hover:to-[#9333ea] border border-[#f5d0fe]/85 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                    : hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingFoundingExtraction
                      ? 'bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc]/70'
                      : hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingDarknessExtraction
                        ? 'bg-[#9333ea] hover:bg-[#a855f7] border border-[#f0abfc]/75'
                        : 'bg-gradient-to-l from-[#6d28d9] to-[#9333ea] hover:from-[#7c3aed] hover:to-[#a855f7] border border-[#e879f9]/75'
                }`}
              >
                <Ghost className="w-3.5 h-3.5" />
                <span>
                  {hud.nearShadowRemnant.isBossShadow && hud.boss?.awaitingAstralExtraction
                    ? 'أَنهَض · استخراج ظل العملاق النجمي (مضمون 100%) (F)'
                    : hud.nearShadowRemnant.isBossShadow &&
                        (hud.boss?.awaitingFoundingExtraction || hud.boss?.awaitingDarknessExtraction)
                      ? `أَنهَض · استخراج الظل (${hud.nearShadowRemnant.attemptsRemaining} محاولة) (F)`
                      : hud.citadel?.insideCitadel
                        ? `استخراج الظل يدوياً · ${hud.nearShadowRemnant.nameAr} (${hud.nearShadowRemnant.rankAr}) ${hud.nearShadowRemnant.successChancePct}% (F)`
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
                    hud.activePrompt.kind === 'itachi_arena_enter' ||
                    hud.activePrompt.kind === 'itachi_arena_exit' ||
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
                                                : hud.activePrompt.kind === 'citadel_elevator' ||
                                                    hud.activePrompt.kind === 'citadel_secret_puzzle' ||
                                                    hud.activePrompt.kind === 'citadel_secret_chest'
                                                  ? 'bg-[#1c0c33]/95 hover:bg-[#2a124d] border border-[#c084fc]/85 text-[#f5d0fe] shadow-[0_0_18px_rgba(168,85,247,0.38)]'
                                                  : hud.activePrompt.kind === 'citadel_locked_gate' ||
                                                      hud.activePrompt.kind === 'citadel_secret_wall'
                                                    ? 'bg-[#290814]/95 hover:bg-[#3d0c1e] border border-[#f43f5e]/85 text-[#ffe4e6] shadow-[0_0_18px_rgba(244,63,94,0.38)]'
                                                    : 'bg-[#171411]/92 hover:bg-[#231e19] border border-[#d4a359]/60'
                  }`}
                >
                  {hud.activePrompt.kind === 'shop' ? (
                    <Store className="w-3.5 h-3.5 text-[#d4a359]" />
                  ) : hud.activePrompt.kind === 'npc' ? (
                    <MessageSquare className="w-3.5 h-3.5 text-[#d4a359]" />
                  ) : hud.activePrompt.kind === 'citadel_elevator' ? (
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#e879f9]" />
                  ) : hud.activePrompt.kind === 'citadel_locked_gate' ? (
                    <Lock className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'citadel_secret_chest' ? (
                    <PackageOpen className="w-3.5 h-3.5 text-[#fde68a]" />
                  ) : hud.activePrompt.kind === 'citadel_secret_wall' ? (
                    <Sword className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'citadel_secret_puzzle' ? (
                    <HelpCircle className="w-3.5 h-3.5 text-[#e879f9]" />
                  ) : hud.activePrompt.kind === 'arena_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#38d9ff]" />
                  ) : hud.activePrompt.kind === 'itachi_arena_enter' ||
                      hud.activePrompt.kind === 'ragna_arena_enter' ||
                      hud.activePrompt.kind === 'muzan_tunnel_enter' ||
                      hud.activePrompt.kind === 'k_plus_gate_enter' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#f43f5e]" />
                  ) : hud.activePrompt.kind === 'k_plus_gate_sealed' ? (
                    <Lock className="w-3.5 h-3.5 text-[#fb7185]" />
                  ) : hud.activePrompt.kind === 'itachi_arena_exit' ||
                      hud.activePrompt.kind === 'ragna_arena_exit' ||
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
              <div className="pointer-events-auto w-full max-w-[290px] sm:max-w-xs bg-[#161310]/90 backdrop-blur-sm border border-[#d4a359]/45 rounded-lg p-2.5 shadow-xl flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#f5f0e8]">
                  <span>صندوق البداية</span>
                  <span className="text-[9.5px] text-[#d4a359] truncate">
                    {BASIC_HOODIE_ITEM.nameAr} + {BASIC_SWORD_ITEM.nameAr}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    onClick={() => onClaimStarterChest(false)}
                    className="px-2.5 py-1 text-[10.5px] font-medium bg-[#25201a] hover:bg-[#312b23] text-[#f5f0e8] border border-[#f5f0e8]/12 rounded-md transition-colors cursor-pointer"
                  >
                    الحقيبة
                  </button>
                  <button
                    onClick={() => onClaimStarterChest(true)}
                    className="px-2.5 py-1 text-[10.5px] font-bold bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] rounded-md transition-colors cursor-pointer"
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

                {hud.playerInfinity?.unlocked && (() => {
                  const inf = hud.playerInfinity;
                  const infActive = inf.activeRemainingSec > 0.05;
                  const infReady = !infActive && inf.cooldownRemainingSec <= 0.05;
                  return (
                    <button
                      type="button"
                      data-testid="player-infinity-desktop-btn"
                      onClick={onTriggerPlayerInfinity}
                      disabled={!infReady}
                      title="قدرة INFINITY · ضرر مضاعف 30ث (Z)"
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-bold ${
                        infActive
                          ? 'bg-[#0c4a6e]/90 border-[#38bdf8] text-[#e0f2fe] shadow-[0_0_12px_rgba(56,189,248,0.45)] cursor-default'
                          : infReady
                            ? 'bg-[#0b1b36]/85 border-[#38bdf8]/65 text-[#bae6fd] hover:bg-[#112a52] cursor-pointer'
                            : 'bg-[#12100d]/78 border-[#38bdf8]/20 text-[#6d7a88] cursor-not-allowed'
                      }`}
                    >
                      <Eye className="w-3 h-3 text-[#38bdf8]" />
                      <span>
                        {infActive
                          ? `${Math.ceil(inf.activeRemainingSec)}ث`
                          : infReady
                            ? 'INFINITY'
                            : `${Math.ceil(inf.cooldownRemainingSec)}ث`}
                      </span>
                      <kbd className="text-[9px] font-mono-tabular text-[#7dd3fc]">Z</kbd>
                    </button>
                  );
                })()}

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
              !hud.inItachiArena &&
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
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050309]/82 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm bg-[#090512] border border-[#a855f7]/35 rounded-xl p-6 flex flex-col gap-4 shadow-[0_0_40px_rgba(139,92,246,0.22)]">
            <div className="flex flex-col gap-1">
              <span dir="ltr" className="text-right font-title text-[11px] uppercase tracking-[0.22em] text-[#c084fc] font-semibold">
                KIRO CITY
              </span>
              <h2 className="font-display text-2xl font-bold text-[#f4f1fb]">إيقاف مؤقت</h2>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                onClick={onResume}
                className="w-full min-h-[44px] py-3 px-4 bg-gradient-to-r from-[#6d28d9] to-[#be123c] hover:from-[#7c3aed] hover:to-[#e11d48] text-white font-bold text-sm rounded-lg transition-colors cursor-pointer"
              >
                متابعة اللعب
              </button>

              {onOpenDailyMissions && (
                <button
                  type="button"
                  data-testid="pause-menu-daily-missions"
                  onClick={onOpenDailyMissions}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#1a0f2e] hover:bg-[#261645] text-[#fde68a] border border-[#fbbf24]/45 text-sm font-bold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span>المهام اليومية</span>
                    {(hud.dailyMissions?.claimableCount ?? 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#f59e0b] text-[#140a02] text-[10px] font-black font-mono-tabular">
                        CLAIM {hud.dailyMissions?.claimableCount}
                      </span>
                    )}
                  </span>
                  <ScrollText className="w-4 h-4 text-[#fbbf24]" />
                </button>
              )}

              {onOpenRedeemCodes && (
                <button
                  type="button"
                  data-testid="pause-menu-redeem-codes"
                  onClick={onOpenRedeemCodes}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#1a0f2e] hover:bg-[#2a1747] text-[#fde68a] border border-[#fbbf24]/45 text-sm font-bold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>🎁 استبدال كود</span>
                  <Gift className="w-4 h-4 text-[#fbbf24]" />
                </button>
              )}

              {onOpenPlayerRank && (
                <button
                  type="button"
                  data-testid="pause-menu-player-rank"
                  onClick={onOpenPlayerRank}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#160d29] hover:bg-[#231442] text-[#e9d5ff] border border-[#a855f7]/45 text-sm font-bold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span>نظام الرتب</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#a855f7]/25 border border-[#a855f7]/50 text-[#fde68a] text-[10px] font-black font-mono-tabular">
                      {hud.playerRank?.currentRank ?? 'E'}
                    </span>
                  </span>
                  <Award className="w-4 h-4 text-[#e879f9]" />
                </button>
              )}

              <button
                onClick={onOpenShadows}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#110a22] hover:bg-[#1b1036] text-[#ede9fe] border border-[#8b5cf6]/40 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>جيش الظلال</span>
                <Ghost className="w-4 h-4 text-[#c084fc]" />
              </button>

              <button
                onClick={onOpenInventory}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0f0a1a] hover:bg-[#19102b] text-[#f4f1fb] border border-[#a855f7]/20 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>الحقيبة والمعدات</span>
                <Backpack className="w-4 h-4 text-[#c084fc]" />
              </button>

              <button
                onClick={onOpenMap}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0f0a1a] hover:bg-[#19102b] text-[#f4f1fb] border border-[#a855f7]/20 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>خريطة المدينة والمعالم</span>
                <Map className="w-4 h-4 text-[#c084fc]" />
              </button>

              <button
                onClick={onManualSave}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0f0a1a] hover:bg-[#19102b] text-[#f4f1fb] border border-[#a855f7]/20 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{isCloudSignedIn ? 'حفظ التقدم (محلي + سحابي)' : 'حفظ التقدم محلياً'}</span>
                <Save className="w-4 h-4 text-[#a855f7]" />
              </button>

              {hud.isOwnerAccount && onOpenOwnerAdmin && (
                <button
                  type="button"
                  onClick={onOpenOwnerAdmin}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#190914] hover:bg-[#270d1f] text-[#fda4af] border border-[#f43f5e]/45 text-sm font-bold rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>لوحة تحكم المالك</span>
                  <Crown className="w-4 h-4 text-[#f43f5e]" />
                </button>
              )}

              {onOpenDeveloperStudio && (
                <button
                  onClick={onOpenDeveloperStudio}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#140b26] hover:bg-[#20123d] text-[#f3ebff] border border-[#a855f7]/40 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>استوديو المالك والمطورين</span>
                  <Code2 className="w-4 h-4 text-[#c084fc]" />
                </button>
              )}

              <button
                onClick={onOpenSettings}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0f0a1a] hover:bg-[#19102b] text-[#f4f1fb] border border-[#a855f7]/20 text-sm font-medium rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>الإعدادات</span>
                <Settings className="w-4 h-4 text-[#b7aad6]" />
              </button>

              <button
                onClick={onReturnToMenu}
                className="w-full min-h-[44px] py-2.5 px-4 mt-1 bg-transparent hover:bg-[#f43f5e]/12 text-[#d5cde8] border border-[#f43f5e]/25 text-sm font-medium rounded-lg transition-colors cursor-pointer"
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
