import * as THREE from 'three';
import { AudioEngine } from '../systems/audio';
import { DEV_TEST_EFFECTIVE_LEVEL, IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  AdaptiveGraphicsController,
  PerfTelemetrySnapshot,
  QualityProfileConfig,
} from '../systems/performanceMonitor';
import type { CustomMapData } from '../types/collab';
import {
  ActiveHomeId,
  ActivePromptInfo,
  ActorStateSnapshot,
  AnimeComboStage,
  BossRewardDropEntry,
  BossVictoryRewards,
  CityCameraChannelId,
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestHouseSubtype,
  CityConquestShopSubtype,
  CityConquestStationId,
  CityConquestTaxRate,
  CityConquestWallTier,
  CityMission,
  DailyMissionsSaveState,
  EquippedGear,
  FloatingDamageEvent,
  GameItem,
  GameSettings,
  HoodieAbilityId,
  HouseId,
  HudSnapshot,
  ImpactFrameSnapshot,
  LandmarkInfo,
  MilitaryBuildingId,
  MilitaryBuildingMaterialId,
  MilitaryFacilityId,
  MilitaryGearId,
  MilitaryManualStrikeTarget,
  MilitaryMissileId,
  MilitaryMissionType,
  MilitaryPostId,
  MilitaryTargetRegionId,
  MilitaryWeaponId,
  MovementState,
  NpcDialogueData,
  NpcHealthBarSnapshot,
  PlayerRankHudSnapshot,
  PlayerRankSaveState,
  RedeemCodeHistoryEntry,
  RescuePhase,
  RescueStateSnapshot,
  SaveData,
  ShadowCompanion,
  ShadowRank,
  ShopType,
  SoldierTacticalOrder,
  SpeechBubbleSnapshot,
  SurfaceMaterial,
  SwordAbilitySpec,
  TEMPORARY_ALL_PLAYERS_LEVEL_35,
  WarBossId,
} from '../types/game';
import {
  buildDailyMissionsHudSnapshot,
  claimDailyMissionInState,
  CounterDailyMissionMetric,
  createDefaultDailyMissionsState,
  ensureDailyMissionsCycleCurrent,
  normalizeDailyMissionsState,
  recordDailyMissionMetric,
  syncDailyMissionActivePlaySeconds,
} from '../systems/dailyMissions';
import { CURRENT_SAVE_SCHEMA_VERSION, normalizeRedeemState } from '../systems/storage';
import { KingdomDefenseSystem } from './kingdomDefense';
import {
  COMMANDER_SUMMON_COST,
  KingdomWarSystem,
  WarSimulationCallbacks,
} from './kingdomWar';
import { AtmosphereSystem } from './atmosphere';
import {
  ARENA_CENTER,
  ARENA_ENTRY_SPAWN,
  ARENA_RADIUS,
  ARENA_RESCUE_FACING_YAW,
  ARENA_RESCUE_PLATFORM_POS,
  BossArenaSystem,
  buildArenaSafeFlightPath,
  clampPointInsideBossArena,
  sampleArenaFlightPath,
  SURFACE_PORTAL_POS,
  SURFACE_RETURN_SPAWN,
  TOWER_BEACON_WORLD,
  TOWER_CENTER_POS,
} from './bossArena';
import { CityBuildingsSystem } from './buildings';
import { PlayerCharacter } from './character';
import { buildSyrianCity, BuiltCity } from './cityBuilder';
import {
  findDistrictAt,
  LANDMARKS,
} from './cityData';
import { CombatVfxSystem } from './combatVfx';
import { CustomMapRuntime } from './customMapRuntime';
import {
  DARKNESS_KING_NAME_AR,
  DARKNESS_KING_NAME_EN,
  DarknessKingBoss,
  DarknessKingCallbacks,
} from './darknessKing';
import { BossUpdateCallbacks, FirstGuardianBoss } from './firstGuardian';
import {
  GiantInvasionCallbacks,
  GiantInvasionManager,
} from './giantInvasion';
import {
  ALEPPO_HOODIE_ITEM,
  ALEPPO_WHETSTONE_ID,
  ALEPPO_WHETSTONE_ITEM,
  ASTRAL_TITAN_HOODIE_ID,
  ASTRAL_TITAN_HOODIE_ITEM,
  ASTRAL_TITAN_SWORD_ID,
  ASTRAL_TITAN_SWORD_ITEM,
  BASIC_HOODIE_ID,
  BASIC_HOODIE_ITEM,
  BASIC_SWORD_ID,
  BASIC_SWORD_ITEM,
  BROOKS_SWORD_DAMAGE_BY_LEVEL,
  BROOKS_SWORD_ID,
  CITADEL_AMETHYST_KATANA_ID,
  CITADEL_ARMOR_MATERIAL_SPECS,
  CITADEL_ARTIFACT_ABYSSAL_HEART_ID,
  CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID,
  CITADEL_ARTIFACT_UCHIHA_CREST_ID,
  CITADEL_BOSS_50_CHEST_ID,
  CITADEL_CHEST_EPIC_ID,
  CITADEL_CHEST_LEGENDARY_ID,
  CITADEL_CHEST_RARE_ID,
  CITADEL_CHEST_SECRET_ID,
  CITADEL_CRIMSON_GREATSWORD_ID,
  CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID,
  CITADEL_FOUNDING_GREATSWORD_ID,
  CITADEL_MAT_ARMOR_T1_ID,
  CITADEL_MAT_ARMOR_T2_ID,
  CITADEL_MAT_ARMOR_T3_ID,
  CITADEL_MAT_SHADOW_T1_ID,
  CITADEL_MAT_SHADOW_T2_ID,
  CITADEL_MAT_SHADOW_T3_ID,
  CITADEL_MAT_SKILL_T1_ID,
  CITADEL_MAT_SKILL_T2_ID,
  CITADEL_MAT_SKILL_T3_ID,
  CITADEL_MAT_SWORD_T1_ID,
  CITADEL_MAT_SWORD_T2_ID,
  CITADEL_MAT_SWORD_T3_ID,
  CITADEL_PASSIVE_ARTIFACT_SPECS,
  CITADEL_SABRE_ITEM,
  CITADEL_SASUKE_CHEST_ID,
  CITADEL_SHADOW_MATERIAL_SPECS,
  CITADEL_SKILL_MATERIAL_SPECS,
  CITADEL_SWORD_MATERIAL_SPECS,
  CITADEL_TITAN_CLEAVER_ID,
  CITADEL_UPGRADE_LIMITS,
  COINS_BOOST_2X_10M_ID,
  COINS_BOOST_2X_10M_ITEM,
  computePlayerMaxHp,
  computePlayerSpeedMultiplier,
  createEquipmentMaterials,
  DAMASCUS_SILK_ID,
  DAMASCUS_SILK_ITEM,
  DAMASCUS_SWORD_ITEM,
  DARKNESS_KING_HOODIE_ID,
  DARKNESS_KING_HOODIE_ITEM,
  DARKNESS_KING_SWORD_ID,
  DARKNESS_KING_SWORD_ITEM,
  DARKNESS_SWORD_ID,
  DIMENSION_CUTTER_SWORD_ID,
  ELEMENTAL_SWORD_ID,
  ELEMENTAL_SWORD_ITEM,
  FALAFEL_ID,
  JASMINE_TEA_ID,
  KEBAB_ID,
  KUNAFA_ID,
  QAMAR_DRINK_ID,
  SHAWARMA_ID,
  EquipmentMaterialSet,
  getEffectiveSwordDamage,
  getLevelGatedSwordSpec,
  getUpgradePreview,
  normalizeSavedItem,
  GUARDIAN_CROWN_ID,
  GUARDIAN_CROWN_ITEM,
  GUARDIAN_HOODIE_ID,
  GUARDIAN_HOODIE_ITEM,
  GUARDIAN_HUNTER_HOODIE_ID,
  GUARDIAN_HUNTER_HOODIE_ITEM,
  GUARDIAN_SLAYER_SWORD_ID,
  GUARDIAN_SLAYER_SWORD_ITEM,
  GUARDIAN_SWORD_ID,
  GUARDIAN_SWORD_ITEM,
  GOJO_OUTFIT_ID,
  GOJO_OUTFIT_ITEM,
  GOJO_SWORD_ID,
  GOJO_SWORD_ITEM,
  INFINITY_SWORD_ID,
  IRON_CHAIN_SWORD_ID,
  ITEM_CATALOG,
  JASMINE_TONIC_ID,
  KATANA_SWORD_ID,
  LUCKY_BOX_K_ID,
  LUCKY_BOX_SSS_ID,
  MUZAN_TOKEN_ID,
  MUZAN_TOKEN_ITEM,
  MUZAN_TWIN_BLADES_ID,
  ODO_SWORD_ID,
  ODO_SWORD_ITEM,
  JASMINE_TONIC_ITEM,
  PRO_HOODIE_ID,
  PRO_HOODIE_SECOND_UPGRADE_CONFIG,
  RAGNA_SWORD_ID,
  RAGNA_SWORD_ITEM,
  RAGNA_TOKEN_ID,
  RAGNA_TOKEN_ITEM,
  rollGojoSwordDrop,
  S_RANK_CHEST_RARE_ID,
  S_RANK_CHEST_RARE_ITEM,
  SASUKE_SWORD_ID,
  SASUKE_SWORD_ITEM,
  SHADOW_SWORD_ID,
  SHARINGAN_EYE_ID,
  SHARINGAN_EYE_ITEM,
  syncDeveloperTestCatalogInventory,
  syncOwnerCatalogInventory,
  syncShopCatalogInventory,
  TOJI_CURSED_SWORD_ID,
  TOJI_CURSED_SWORD_ITEM,
  TOJI_HOODIE_ID,
  TOJI_HOODIE_ITEM,
  TOTSUKA_SWORD_ID,
  TOTSUKA_SWORD_ITEM,
  UPGRADE_TOKEN_ID,
  UPGRADE_TOKEN_ITEM,
  VOID_DESTROYER_SHOP_NOTIFICATION,
  VOID_DESTROYER_SWORD_ID,
  XP_BOOST_2X_10M_ID,
  XP_BOOST_2X_10M_ITEM,
} from './items';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import { AvoidCircle, EnemyActor, NpcManager, NpcPlayerContext } from './npcs';
import { CollisionWorld } from './physics';
import { SmartPointLightManager } from './pointLightManager';
import {
  RAGNA_ARENA_BOUNDS,
  RAGNA_ARENA_CENTER,
  RAGNA_ARENA_ENTRY_SPAWN,
  RAGNA_ARENA_FLOOR_Y,
  RAGNA_BEACON_WORLD,
  RAGNA_ENTRANCE_POS,
  RAGNA_SURFACE_RETURN_POS,
  RagnaUndergroundArena,
} from './ragnaArena';
import {
  RagnaBoss,
  RagnaBossCallbacks,
  rollRagnaTokenDrop,
} from './ragnaBoss';
import {
  MUZAN_TUNNEL_BEACON_WORLD,
  MUZAN_TUNNEL_BOUNDS,
  MUZAN_TUNNEL_DOOR_Z,
  MUZAN_TUNNEL_ENTRANCE_POS,
  MUZAN_TUNNEL_ENTRY_SPAWN,
  MUZAN_TUNNEL_FLOOR_Y,
  MUZAN_TUNNEL_SURFACE_RETURN,
  MuzanTunnelArena,
} from './muzanTunnelArena';
import {
  MUZAN_BOOST_DURATION_SEC,
  MUZAN_SHADOW_SHARDS_REWARD,
  MUZAN_XP_REWARD,
  MuzanTunnelGuardBoss,
  MuzanTunnelGuardCallbacks,
} from './muzanTunnelGuard';
import {
  K_PLUS_ARENA_BOUNDS,
  K_PLUS_ARENA_ENTRY_SPAWN,
  K_PLUS_ARENA_FLOOR_Y,
  K_PLUS_BOSS_COINS_REWARD,
  K_PLUS_BOSS_SHARDS_REWARD,
  K_PLUS_BOSS_XP_REWARD,
  KPlusBossCallbacks,
  KPlusGateArena,
} from './kPlusGateArena';
import {
  ITACHI_ARENA_BOUNDS,
  ITACHI_ARENA_EXIT_POS,
  ITACHI_ARENA_FLOOR_Y,
  ITACHI_BEACON_WORLD,
  ITACHI_ENTRANCE_POS,
  ITACHI_PLAYER_SPAWN,
  ITACHI_SURFACE_RETURN_POS,
  ItachiArenaSystem,
} from './itachiArena';
import {
  ITACHI_RESPAWN_DELAY_SEC,
  ItachiBoss,
  ItachiBossCallbacks,
  rollTotsukaSwordDrop,
} from './itachiBoss';
import {
  RANDOM_GATE_ARENA_BOUNDS,
  RANDOM_GATE_ARENA_CENTER,
  RANDOM_GATE_ARENA_ENTRY_SPAWN,
  RandomGateCallbacks,
  RandomGatesSystem,
} from './randomGates';
import {
  rollSasukeBossDrops,
  SASUKE_ARENA_CENTER,
  SasukeBoss,
  SasukeBossCallbacks,
} from './sasukeBoss';
import {
  ELEMENTAL_XP_REWARD,
  ElementalMonsterBoss,
  ElementalMonsterCallbacks,
  rollElementalMonsterDrops,
} from './elementalMonsterBoss';
import {
  GOJO_ARENA_CENTER,
  GOJO_ARENA_FLOOR_Y,
  GojoBoss,
  GojoBossCallbacks,
} from './gojoBoss';
import {
  ASTRAL_ARENA_BOUNDS,
  ASTRAL_ARENA_CENTER,
  ASTRAL_ARENA_ENTRY_SPAWN,
  ASTRAL_CITY_BEACON_WORLD,
  ASTRAL_CITY_CENTER,
  ASTRAL_CITY_RETURN_SPAWN,
  AstralPortalArenaSystem,
} from './astralPortalArena';
import {
  ASTRAL_TITAN_MAX_HP,
  AstralTitanBoss,
  AstralTitanHitCallbacks,
} from './astralTitanBoss';
import {
  GOJO_VOID_BOUNDS,
  GOJO_VOID_CENTER,
  GOJO_VOID_FLOOR_Y,
  GOJO_VOID_RADIUS,
  GojoDomainOverride,
  GojoVoidArenaSystem,
} from './gojoVoidArena';
import { createAstralEyeTexture } from './astralTitanModel';
import {
  ASTRAL_TITAN_SHADOW_ID,
  buildDeveloperTestShadows,
  DARKNESS_KING_SHADOW_ID,
  DARKNESS_KING_SHARD_REWARD,
  ELEMENTAL_BOSS_SOURCE_ID,
  ELEMENTAL_SHADOW_ID,
  FOUNDER_GIANT_SHARD_REWARD,
  getNebulaWingHealStats,
  getShadowRankIndex,
  GIANT_MAIN_SHADOW_ID,
  GIANT_MAIN_SOURCE_ID,
  GIANT_SMALL_SHADOW_ID,
  GIANT_SMALL_SOURCE_ID,
  GOJO_BOSS_SOURCE_ID,
  GOJO_SHADOW_BASE_ATTACK,
  GOJO_SHADOW_ID,
  isCitadelFloor41To50Source,
  isNebulaWingShadow,
  ITACHI_BOSS_SOURCE_ID,
  ITACHI_SHADOW_BASE_ATTACK,
  ITACHI_SHADOW_ID,
  K_PLUS_BOSS_SOURCE_ID,
  K_PLUS_SHADOW_ID,
  MUZAN_BOSS_SOURCE_ID,
  MUZAN_SHADOW_BASE_ATTACK,
  MUZAN_SHADOW_ID,
  NOCTURNE_50_BOSS_SOURCE_ID,
  NOCTURNE_50_SHADOW_BASE_ATTACK,
  NOCTURNE_50_SHADOW_ID,
  RAGNA_BOSS_SOURCE_ID,
  RAGNA_SHADOW_BASE_ATTACK,
  RAGNA_SHADOW_ID,
  SASUKE_BOSS_SOURCE_ID,
  SASUKE_SHADOW_EYE_REQ,
  SASUKE_SHADOW_ID,
  SASUKE_SHADOW_SWORD_REQ,
  SHADOW_SELL_VALUES_BY_RANK,
  SHADOW_SHOP_CATALOG,
  SHADOW_TEMPLATES,
  ShadowSystem,
  TOJI_BOSS_SOURCE_ID,
  TOJI_SHADOW_BASE_ATTACK,
  TOJI_SHADOW_ID,
  VARKON_BOSS_SOURCE_ID,
  VARKON_SHADOW_ID,
} from './shadows';
import {
  buildPlayerRankHudSnapshot,
  computeBestSwordStats,
  computePlayerPower,
  createDefaultPlayerRankState,
  evaluateAndApplyPlayerRankPromotions,
  getPlayerRankIndex,
  normalizePlayerRankState,
  PLAYER_RANK_TITLES_AR,
} from './playerRank';
import {
  CITADEL_CHAMBER_BOUNDS,
  CITADEL_ENTRANCE_POS,
  CITADEL_LOBBY_SPAWN_POS,
  CITADEL_MIN_PLAYER_RANK,
  CITADEL_SSS_SOVEREIGN_SWORD_ID,
  getCitadelFloorConfig,
  getCitadelFloorElevation,
  getCitadelFloorSpawnPoint,
} from './citadelData';
import { CitadelDropCallbacks, CitadelSystem } from './citadelSystem';
import {
  ArsenalChestObject,
  PRE_BOSS_CHEST_POS,
  PreBossGiftChestObject,
  StarterChestObject,
  TrainingDummyObject,
} from './starterChest';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  SECOND_ARENA_BOUNDS,
  SECOND_ARENA_CENTER,
  SECOND_ARENA_ENTRY_SPAWN,
  SECOND_ARENA_EXIT_POS,
  SECOND_ARENA_RADIUS,
  SECOND_GATE_BEACON_WORLD,
  SECOND_GATE_CITY_RETURN_SPAWN,
  SECOND_GATE_POS,
  SECOND_GATE_PROMPT_POS,
  SecondBossGateSystem,
} from './secondBossGate';
import {
  INTRO_SCENE_META,
  INTRO_TOTAL_DURATION,
  IntroCinematicDirector,
  IntroCueEventId,
  IntroOverlaySnapshot,
  IntroSubtitleCue,
} from './introCinematic';
import {
  CITY_TV_CAMERAS,
  getHouseInsideSpawn,
  getHouseOutsideSpot,
  getHouseSpec,
} from './houses';
import { PlayerHousesSystem } from './playerHouses';
import {
  CITY_CONQUEST_ENTRY_SPAWN,
  CITY_CONQUEST_RETURN_SPAWN,
  CITY_CONQUEST_SURFACE_BEACON,
  CITY_CONQUEST_SURFACE_PORTAL,
  worldToLocalCc,
} from './cityConquestData';
import { CityConquestSystem, CityConquestSystemCallbacks } from './cityConquestSystem';
import { MILITARY_BASE_BEACON_WORLD } from './militaryBaseData';
import { MilitaryBaseSystem, MilitaryHostileTarget } from './militaryBaseSystem';
import { RawCityLifeSystem } from './rawCityLife';
import {
  TOJI_INVASION_MAX_HP,
  TOJI_TRIGGER_LEVEL,
  TojiInvasionSystem,
} from './tojiInvasion';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLandmarkDiscovered: (landmark: LandmarkInfo) => void;
  onChestOpened: () => void;
  onChestClaimed: (items: GameItem[]) => void;
  onOpenPreBossGift: () => void;
  onItemCollected: (item: GameItem, countAdded: number) => void;
  onFloatingDamage: (event: FloatingDamageEvent) => void;
  onToast: (message: string) => void;
  onGateAppeared?: (messageAr: string) => void;
  onOpenShop: (shopType: ShopType, npcNameAr: string, buildingNameAr: string) => void;
  onOpenHomeMenu: () => void;
  onOpenFridge: () => void;
  onOpenTvCameras: (initialCam?: CityCameraChannelId) => void;
  onOpenGateGuardSelect: () => void;
  onOpenShadowEvolution: () => void;
  onOpenWarCommander: () => void;
  onOpenCityConquestCommand: () => void;
  onOpenCityConquestEconomy: (initialTab?: 'economy' | 'shop' | 'council') => void;
  onOpenCityManagement: () => void;
  onOpenCitadelElevator: () => void;
  onOpenCitadelPuzzle: (floor: number) => void;
  onOpenMilitaryBase: (
    initialTab?:
      | 'command'
      | 'missiles'
      | 'armory'
      | 'soldiers'
      | 'shadows'
      | 'expansion'
      | 'logs'
      | 'shop'
      | 'buildings',
  ) => void;
  onOpenNpcDialogue: (dialogue: NpcDialogueData) => void;
  onBossVictory: (rewards: BossVictoryRewards) => void;
  onProgressChanged: (immediateCloud?: boolean) => void;
  onPauseRequested: () => void;
  onContextLost: () => void;
  onIntroFrame?: (snapshot: IntroOverlaySnapshot) => void;
  onIntroCue?: (cue: IntroCueEventId) => void;
  onIntroSubtitleStart?: (cue: IntroSubtitleCue) => void;
  onIntroCompleted?: () => void;
}

// Pre-allocated math helpers outside the render loop (Zero GC)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camOrigin = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camClamped = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _npcImpactTmp = new THREE.Vector3();
const _carryPos = new THREE.Vector3();
const _wingTargetPos = new THREE.Vector3();
const _brooksBladeWorldTmp = new THREE.Vector3();
const _sasukePosTmp = new THREE.Vector3();
const _elementalPosTmp = new THREE.Vector3();
const _gojoPosTmp = new THREE.Vector3();
const _gojoCineFacePos = new THREE.Vector3();
const _gojoCineHandPos = new THREE.Vector3();
const _gojoCineFocusMid = new THREE.Vector3();
const _astralPosTmp = new THREE.Vector3();
const _ragnaPosTmp = new THREE.Vector3();
const _tojiPosTmp = new THREE.Vector3();
const _muzanPosTmp = new THREE.Vector3();
const _kPlusPosTmp = new THREE.Vector3();
const _itachiPosTmp = new THREE.Vector3();
const GOJO_BEACON_WORLD = new THREE.Vector3(GOJO_ARENA_CENTER.x, 15.5, GOJO_ARENA_CENTER.z);
const _camProjScreenMat = new THREE.Matrix4();
const _camFrustum = new THREE.Frustum();
const _camFwdTmp = new THREE.Vector3();
const _tojiShadowsScratch: Array<{
  id: string;
  x: number;
  y: number;
  z: number;
  isBasePost?: boolean;
}> = [];
const _astralBgColor = new THREE.Color(0x090414);
const _ragnaBgColor = new THREE.Color(0x0b040a);
const _muzanBgColor = new THREE.Color(0x090307);
const _itachiBgColor = new THREE.Color(0x0b0306);

export interface PlayerDamageMitigationInput {
  rawAmount: number;
  defFlat: number;
  defPct: number;
  maxHp: number;
  currentHp: number;
  recentBurstDamage?: number;
}

export interface PlayerDamageMitigationResult {
  mitigated: number;
  cappedByAntiOsk: boolean;
  dampedByBurstWindow: boolean;
}

export const PLAYER_SINGLE_HIT_MAX_HP_RATIO = 0.52;
export const PLAYER_BURST_WINDOW_MAX_HP_RATIO = 0.68;
export const PLAYER_BURST_WINDOW_MS = 260;

export function computeMitigatedPlayerDamage(
  input: PlayerDamageMitigationInput,
): PlayerDamageMitigationResult {
  const safeRaw = Number.isFinite(input.rawAmount) ? Math.max(0, input.rawAmount) : 0;
  if (safeRaw <= 0) {
    return { mitigated: 0, cappedByAntiOsk: false, dampedByBurstWindow: false };
  }
  const safeMaxHp = Math.max(1, Number.isFinite(input.maxHp) ? input.maxHp : 100);
  const safeDefFlat = Math.max(0, Number.isFinite(input.defFlat) ? input.defFlat : 0);
  const safeDefPct = THREE.MathUtils.clamp(
    Number.isFinite(input.defPct) ? input.defPct : 0,
    0,
    68,
  );
  const pctFactor = 1 - safeDefPct / 100;
  const armorFactor = 100 / (100 + safeDefFlat * 0.65);
  const scaled = safeRaw * pctFactor * armorFactor;
  const flatChip = safeDefFlat * 0.08;
  let mitigated = Math.max(2, Math.round(scaled - flatChip));

  const singleHitCap = Math.max(10, Math.round(safeMaxHp * PLAYER_SINGLE_HIT_MAX_HP_RATIO));
  let cappedByAntiOsk = false;
  if (mitigated > singleHitCap) {
    mitigated = singleHitCap;
    cappedByAntiOsk = true;
  }

  const rawBurst = input.recentBurstDamage ?? 0;
  const priorBurst = Math.max(0, Number.isFinite(rawBurst) ? rawBurst : 0);
  const burstCap = Math.max(singleHitCap, Math.round(safeMaxHp * PLAYER_BURST_WINDOW_MAX_HP_RATIO));
  let dampedByBurstWindow = false;
  if (priorBurst > 0) {
    if (priorBurst >= burstCap) {
      return { mitigated: 0, cappedByAntiOsk, dampedByBurstWindow: true };
    }
    const damped =
      priorBurst >= safeMaxHp * 0.25 ? Math.max(2, Math.round(mitigated * 0.35)) : mitigated;
    if (damped !== mitigated) dampedByBurstWindow = true;
    const remainingBudget = Math.max(0, burstCap - priorBurst);
    if (damped > remainingBudget) {
      mitigated = remainingBudget;
      dampedByBurstWindow = true;
    } else {
      mitigated = damped;
    }
  }

  if (input.currentHp >= safeMaxHp * 0.85 && mitigated >= input.currentHp) {
    mitigated = Math.max(1, Math.floor(input.currentHp - Math.max(1, safeMaxHp * 0.12)));
    cappedByAntiOsk = true;
  }

  return { mitigated: Math.max(0, mitigated), cappedByAntiOsk, dampedByBurstWindow };
}

type GojoVoidDomainTargetKind =
  | 'boss'
  | 'giant'
  | 'darkness_boss'
  | 'darkness_minion'
  | 'sasuke_boss'
  | 'elemental_boss'
  | 'gojo_boss'
  | 'astral_boss'
  | 'ragna_boss'
  | 'muzan_boss'
  | 'kplus_boss'
  | 'itachi_boss'
  | 'toji_boss'
  | 'enemy'
  | 'war_mob'
  | 'war_boss'
  | 'war_commander'
  | 'random_gate_monster'
  | 'city_conquest_king'
  | 'city_conquest_unit';

interface GojoVoidDomainTargetCandidate {
  kind: GojoVoidDomainTargetKind;
  id?: string;
  pos: THREE.Vector3;
  yaw: number;
  nameAr: string;
  hp: number;
  maxHp: number;
  combatRadius: number;
  dist: number;
  rootObject: THREE.Object3D | null;
  reparentToArena: boolean;
}

interface GojoVoidDomainState {
  targetKind: GojoVoidDomainTargetKind;
  targetId?: string;
  targetNameAr: string;
  combatRadius: number;
  playerReturnPos: THREE.Vector3;
  playerReturnRotY: number;
  cameraReturnYaw: number;
  cameraReturnPitch: number;
  targetReturnPos: THREE.Vector3;
  targetReturnYaw: number;
  reparentedRoot: THREE.Object3D | null;
  originalParent: THREE.Object3D | null;
  priorBounds: {
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    minCameraY: number;
    floorDefaultY: number;
  };
}
const _npcPlayerCtx: NpcPlayerContext = {
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  speed: 0,
  isSprinting: false,
  hasSword: false,
  isAttacking: false,
  insideBuildingId: null,
  timeOfDay: 'noon',
};

const SECOND_ARENA_RESCUE_POS = new THREE.Vector3(14.5, SECOND_ARENA_CENTER.y + 3.6, SECOND_ARENA_CENTER.z + 18.5);
const SECOND_ARENA_RESCUE_FACING_YAW = Math.PI - 0.52;
const SECOND_ARENA_COMBAT_RETURN_POS = new THREE.Vector3(0, SECOND_ARENA_CENTER.y, -342);

function clampPointInsideSecondArena(pos: THREE.Vector3, wallMargin = 2.0): THREE.Vector3 {
  const dx = pos.x - SECOND_ARENA_CENTER.x;
  const dz = pos.z - SECOND_ARENA_CENTER.z;
  const dist = Math.hypot(dx, dz);
  const maxR = Math.max(4, SECOND_ARENA_RADIUS - wallMargin);
  if (dist > maxR && dist > 1e-4) {
    pos.x = SECOND_ARENA_CENTER.x + (dx / dist) * maxR;
    pos.z = SECOND_ARENA_CENTER.z + (dz / dist) * maxR;
  }
  pos.y = THREE.MathUtils.clamp(pos.y, SECOND_ARENA_CENTER.y, SECOND_ARENA_CENTER.y + 12.2);
  return pos;
}

function buildSecondArenaSafeFlightPath(
  from: THREE.Vector3,
  to: THREE.Vector3,
  cruiseY: number,
): THREE.Vector3[] {
  const safeCruiseY = Math.min(SECOND_ARENA_CENTER.y + 10.6, Math.max(from.y + 4.4, to.y + 4.4, cruiseY));
  const mid1 = new THREE.Vector3().lerpVectors(from, to, 0.25);
  const mid2 = new THREE.Vector3().lerpVectors(from, to, 0.5);
  const mid3 = new THREE.Vector3().lerpVectors(from, to, 0.75);
  mid1.y = safeCruiseY - 0.6;
  mid2.y = safeCruiseY;
  mid3.y = safeCruiseY - 0.4;
  return [
    clampPointInsideSecondArena(new THREE.Vector3(from.x, from.y + 2.4, from.z), 2.1),
    clampPointInsideSecondArena(mid1, 2.2),
    clampPointInsideSecondArena(mid2, 2.2),
    clampPointInsideSecondArena(mid3, 2.2),
    clampPointInsideSecondArena(new THREE.Vector3(to.x, to.y + 3.2, to.z), 2.1),
    clampPointInsideSecondArena(new THREE.Vector3(to.x, to.y + 1.85, to.z), 1.9),
  ];
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class RawCityEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly audio: AudioEngine;
  private readonly isSoftwareGl: boolean;
  private readonly perfController: AdaptiveGraphicsController;
  private readonly perfListeners = new Set<(snap: PerfTelemetrySnapshot) => void>();
  private maxGpuAnisotropy = 4;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;
  private envNightRT: THREE.WebGLRenderTarget;

  private textures: ProceduralTextureSet;
  private materials: MaterialLibrary;
  private equipMaterials: EquipmentMaterialSet;
  private physics: CollisionWorld;
  private atmosphere: AtmosphereSystem;
  private city: BuiltCity;
  private buildings: CityBuildingsSystem;
  private npcs: NpcManager;
  private starterChest: StarterChestObject;
  private arsenalChest: ArsenalChestObject;
  private preBossChest: PreBossGiftChestObject;
  private trainingDummy: TrainingDummyObject;
  private combatVfx: CombatVfxSystem;
  private character: PlayerCharacter;
  private bossArena: BossArenaSystem;
  private secondBossGate: SecondBossGateSystem;
  private firstGuardian: FirstGuardianBoss;
  private darknessKing: DarknessKingBoss;
  private sasukeBoss: SasukeBoss;
  private elementalBoss: ElementalMonsterBoss;
  private gojoBoss: GojoBoss;
  private astralEyeTex: THREE.CanvasTexture;
  private astralPortalArena: AstralPortalArenaSystem;
  private astralTitan: AstralTitanBoss;
  private ragnaArena: RagnaUndergroundArena;
  private ragnaBoss: RagnaBoss;
  private muzanTunnelArena: MuzanTunnelArena;
  private muzanGuard: MuzanTunnelGuardBoss;
  private kPlusGateArena: KPlusGateArena;
  private itachiArena: ItachiArenaSystem;
  private itachiBoss: ItachiBoss;
  private gojoVoidArena!: GojoVoidArenaSystem;
  private tojiInvasion: TojiInvasionSystem;
  private tojiLastSavedHp = TOJI_INVASION_MAX_HP;
  private giantInvasion: GiantInvasionManager;
  private shadows: ShadowSystem;
  private customMap: CustomMapRuntime;
  private war: KingdomWarSystem;
  private defense: KingdomDefenseSystem;
  private playerHouses: PlayerHousesSystem;
  private cityConquest: CityConquestSystem;
  private citadel: CitadelSystem;
  private readonly editorRaycaster = new THREE.Raycaster();
  private readonly editorNdc = new THREE.Vector2();
  private readonly editorGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly editorHitVec = new THREE.Vector3();
  private randomGates: RandomGatesSystem;
  private militaryBase: MilitaryBaseSystem;
  private readonly rawCityLife = new RawCityLifeSystem();
  private cityManagementDashboardOpen = false;
  private militaryBaseDashboardOpen = false;
  private cityConquestPanelOpen = false;
  private cityMapOpen = false;
  private soldierControlOpen = false;
  private rawCityDashboardHudAccum = 0;
  private rawCityLastEmergencyState = false;
  private pendingRawCityDirectiveSync = false;
  private lastZoneVisKey = '';
  private zoneVisCheckAccum = 0;
  private lastZoneCheckX = 0;
  private lastZoneCheckZ = 0;
  private lastSyncedBuildingsVer = -1;
  private lastInsideBldg: ReturnType<CityBuildingsSystem['getInsideBuilding']> = null;
  private pointLightManager!: SmartPointLightManager;
  private devCoinsClaimed = false;
  private voidSwordShopNotified = false;
  private voidSwordBannerTimer = 0;
  private readonly infiniteCoins = true;
  private isOwnerAccount = false;
  private isDeveloperAccount = false;
  private ownerGodMode = false;
  private ownedHouses = new Set<HouseId>();
  private activeHomeId: ActiveHomeId = 'default';
  private masterGateGuardShadowIds: [string | null, string | null] = [null, null];
  private isSittingOnSofa = false;
  private sittingFloor: 1 | 2 | null = null;
  private activeTvCameraId: CityCameraChannelId = 'master-gate';

  private hasInfiniteCoins(): boolean {
    return this.infiniteCoins || this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
  }
  private watcherCamera = new THREE.PerspectiveCamera(56, 16 / 9, 0.3, 440);
  private watcherFeedCanvas: HTMLCanvasElement | null = null;
  private militaryMonitorCamera = new THREE.PerspectiveCamera(52, 16 / 9, 0.4, 540);
  private militaryMonitorCanvas: HTMLCanvasElement | null = null;
  private militaryMonitorTargetX = 0;
  private militaryMonitorTargetZ = 196;
  private militaryMonitorPanX = 0;
  private militaryMonitorPanZ = 0;
  private militaryMonitorYaw = 0.62;
  private militaryMonitorDist = 54;
  private defenseAudioCooldown = 0;
  private readonly bossCallbacks: BossUpdateCallbacks;
  private readonly darknessCallbacks: DarknessKingCallbacks;
  private readonly sasukeCallbacks: SasukeBossCallbacks;
  private readonly elementalCallbacks: ElementalMonsterCallbacks;
  private readonly gojoCallbacks: GojoBossCallbacks;
  private readonly astralHitCallbacks: AstralTitanHitCallbacks;
  private readonly ragnaCallbacks: RagnaBossCallbacks;
  private readonly muzanCallbacks: MuzanTunnelGuardCallbacks;
  private readonly kPlusCallbacks: KPlusBossCallbacks;
  private readonly itachiCallbacks: ItachiBossCallbacks;
  private readonly giantCallbacks: GiantInvasionCallbacks;
  private readonly warCallbacks: WarSimulationCallbacks;
  private readonly randomGateCallbacks: RandomGateCallbacks;
  private cityConquestCallbacks!: CityConquestSystemCallbacks;
  private preBossModalTimer = 0;

  // Small non-blocking Training Ember Brazier inside the Upgrades & Shadows Courtyard
  private readonly brazierPos = new THREE.Vector3(19.8, 0.1, 32.5);
  private readonly brazierAvoidCircles: AvoidCircle[] = [
    { id: '__brazier__', x: 19.8, z: 32.5, y: 0.1, radius: 1.25 },
  ];
  private brazierGroup = new THREE.Group();
  private brazierGeos: THREE.BufferGeometry[] = [];
  private brazierMats: THREE.Material[] = [];
  private brazierTickCooldown = 0;

  private settings: GameSettings;
  private mode: 'menu' | 'playing' | 'paused' | 'intro' = 'menu';
  private introDirector = new IntroCinematicDirector();
  private introHudAccum = 0;
  private introLastSubtitleAr = '';
  private introLastScene = 0;

  // Player kinematics
  private playerPos = new THREE.Vector3(0, 0.12, 16);
  private playerVel = new THREE.Vector3();
  private playerRotY = Math.PI;
  private prevPlayerRotY = Math.PI;
  private sprintStreakTimer = 0;
  private isGrounded = true;
  private currentSurface: SurfaceMaterial = 'stone';
  private lastGroundHeight = 0.12;
  private movementState: MovementState = 'idle';
  private stamina = 1.0;

  // Player health, progression, currency & combat cooldowns
  private baseMaxHp = 100;
  private hp = 100;
  private maxHp = 100;
  private lastPlayerDamageAtMs = 0;
  private recentPlayerBurstDamage = 0;
  private baseMaxEnergy = 100;
  private energy = 100;
  private maxEnergy = 100;
  private coins = 120;
  private shadowShards = 0;
  private xp = 0;
  private level = TEMPORARY_ALL_PLAYERS_LEVEL_35 ? 35 : 1;
  private firstGuardianDefeated = false;
  private guardianClearCount = 0;
  private secondBossDefeated = false;
  private darknessKingClearCount = 0;
  private darknessKingIntroSeen = false;
  private sasukeClearCount = 0;
  private elementalClearCount = 0;
  private gojoClearCount = 0;
  private infinityAbilityUnlocked = false;
  private astralTitanDefeated = false;
  private astralTitanClearCount = 0;
  private astralTitanRewardClaimed = false;
  private astralTitanShadowExtracted = false;
  private astralLastSavedHp = ASTRAL_TITAN_MAX_HP;
  private ragnaClearCount = 0;
  private ragnaDefeatLock = false;
  private muzanGuardClearCount = 0;
  private muzanDefeatLock = false;
  private activeMuzanRunId: string | null = null;
  private kPlusDefeatLock = false;
  private itachiClearCount = 0;
  private itachiDefeatLock = false;
  private playerSlowTimer = 0;
  private playerSlowMult = 1;
  private coinsBoost2xRemainingSec = 0;
  private xpBoost2xRemainingSec = 0;
  private luckBoost2xRemainingSec = 0;
  private powerBoost50RemainingSec = 0;
  private damageBoost25RemainingSec = 0;
  private lifelongCoinBonusPct = 0;
  private temporaryInfinityExpiresAtMs = 0;
  private temporaryGojoOutfitExpiresAtMs = 0;
  private redeemedCodes: string[] = [];
  private redeemHistory: RedeemCodeHistoryEntry[] = [];
  private redeemTimerHudAccum = 0;
  private unlockedAchievements = new Set<string>();
  private playerRankState: PlayerRankSaveState = createDefaultPlayerRankState();
  private darknessRunRewardClaimed = false;
  private claimedBossShardRewardIds = new Set<string>();
  private bossRewardRunSeq = 0;
  private activeFounderRunRewardId: string | null = null;
  private activeDarknessRunRewardId: string | null = null;
  private activeAstralRunRewardId: string | null = null;
  private astralRunRewardClaimed = false;
  private activeSasukeRunId: string | null = null;
  private sasukeRunRewardClaimed = false;
  private activeElementalRunId: string | null = null;
  private elementalRunRewardClaimed = false;
  private activeGojoRunId: string | null = null;
  private gojoRunRewardClaimed = false;
  private founderShardRewardAwardedForRun = false;

  // Automatic Rescue Flight & Raised Stone Sanctuary state
  private rescuePhase: RescuePhase = 'idle';
  private rescueTimer = 0;
  private rescueUsedForCurrentBoss = false;
  private rescueIsIntroMode = false;
  private pendingRescueTrigger = false;
  private rescueOriginPos = new THREE.Vector3();
  private rescueSupportStartPos = new THREE.Vector3();
  private rescueReturnArenaPos = new THREE.Vector3();
  private rescueWingPos = new THREE.Vector3();
  private rescuePrevWingPos = new THREE.Vector3();
  private rescueFlightWaypoints: THREE.Vector3[] = [];
  private rescueReturnWaypoints: THREE.Vector3[] = [];
  private rescuePreHealHp = 0;
  private rescueTargetHp = 0;
  private rescueHealPctLabel = '6%';
  private rescueFlapAudioTick = 0;
  private rescueTrailTick = 0;
  private rescueHealVfxTick = 0;
  // Cooldown for Nebula Wing direct heal (max 25% direct heal at SSS)
  private nebulaDirectHealCooldown = 0;

  private abilityCooldownRemaining = 0;
  private abilityCooldownTotal = 0;
  private hoodieAbilityCooldownRemaining = 0;
  private hoodieAbilityCooldownTotal = 30;
  private playerInfinityActiveTimer = 0;
  private playerInfinityCooldownTimer = 0;
  private playerInfinityPulseAccum = 0;
  private unlimitedVoidOverlayTimer = 0;
  private unlimitedVoidOverlayState: HudSnapshot['unlimitedVoidOverlay'] = null;
  private playerVoidOverlayDelayTimer = 0;
  private pendingPlayerVoidOverlayState: HudSnapshot['unlimitedVoidOverlay'] = null;
  private gojoInfinityCineTimer = 0;
  private gojoInfinityCineDuration = 2.0;
  private gojoInfinityCineReturnTimer = 0;
  private gojoInfinityCineSource: 'boss' | 'player' = 'boss';
  private inGojoVoidDomain = false;
  private gojoVoidDomainState: GojoVoidDomainState | null = null;
  private readonly gojoDomainOverride: GojoDomainOverride = {
    center: GOJO_VOID_CENTER.clone(),
    floorY: GOJO_VOID_FLOOR_Y,
    radius: GOJO_VOID_RADIUS,
  };
  private dodgeCooldown = 0;
  private dodgeTimer = 0;
  private dodgeDir = new THREE.Vector3(0, 0, 1);
  private bossBumpCooldown = 0;
  private comboTargetPos: THREE.Vector3 | null = null;
  private comboJumpTriggered = false;
  private comboCamBlend = 0;
  private cameraShake = 0;
  private floatingDmgId = 1;

  // Guardian Anime Combo, Execution, Thunder & Boss Arena state
  private inBossArena = false;
  private bossSeqCounter = 1;
  private animeComboTarget: { kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian'; id?: string } | null = null;
  private animeCamBlend = 0;
  private animeDashTrailTimer = 0;
  private animeDashSfxPlayed = false;
  private animeAerialJumpTriggered = false;
  private animeStrikeCount = 0;

  private executionTarget: { kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian'; id?: string } | null = null;
  private executionDashSfxPlayed = false;
  private executionDashTrailTimer = 0;
  private thunderTarget: { kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian'; id?: string } | null = null;
  private brooksComboTarget: { kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian'; id?: string } | null = null;
  private brooksJumpTriggered = false;
  private brooksCamBlend = 0;
  private impactFrame: ImpactFrameSnapshot | null = null;
  private impactFrameTimer = 0;
  private impactFrameSeq = 1;
  private bossDefeatCinematicTimer = 0;
  private currentBossRunIsFirstClear = false;
  private bossRewardGrantedForRun = false;
  private rewardedGiantIdsForRun = new Set<string>();
  private varkonShadowRemnantSpawnedForRun = false;
  private foundingShadowExtractedForRun = false;
  private giantInvasionTriggeredForRun = false;
  private encounterCompletedForRun = false;
  private giantInvasionSinkProgress = 0;

  // Smooth cinematic 3rd-method Boss Gate entry state (no loading screen)
  private bossGateEntryPhase: 'idle' | 'opening' | 'walking' = 'idle';
  private bossGateEntryTimer = 0;
  private bossGateStepTick = 0;
  private bossGateStartPos = new THREE.Vector3();

  // Isolated Random Gate Pocket Dimension state
  private inRandomGateWorld = false;
  private randomGateReturnPos = new THREE.Vector3(0, 0.12, 16);
  private randomGateReturnRotY = Math.PI;

  // Isolated Royal City Conquest zone state
  private inCityConquest = false;
  private cityConquestReturnPos = CITY_CONQUEST_RETURN_SPAWN.clone();
  private cityConquestReturnRotY = Math.PI;

  // Second Boss Gate & Isolated Second Boss World state
  private inSecondBossWorld = false;
  private secondGateTransitionPhase: 'idle' | 'activating' | 'entering' | 'exiting' = 'idle';
  private secondGateTransitionTimer = 0;
  private secondGateStepTick = 0;
  private secondGateStartPos = new THREE.Vector3();

  // Isolated Astral Titan 3D Dimension state
  private inAstralDimension = false;

  // Secret Underground RAGNA Arena & Corridor Ambush state
  private inRagnaArena = false;
  private ragnaAmbushPhase: 'idle' | 'ambush_kicking' | 'ambush_flying' = 'idle';
  private ragnaAmbushTimer = 0;
  private ragnaAmbushKickApplied = false;

  // Secret Underground Tunnel (Muzan S-RANK Guard) & separate K+ Gate Arena & Itachi Susanoo Dimension state
  private inMuzanTunnel = false;
  private inKPlusGateArena = false;
  private inItachiArena = false;
  private inItachiBossUpdate = false;
  private pendingItachiDeathRespawn = false;

  // Inventory, Equipment & Missions state
  private inventory: GameItem[] = [];
  private equipped: EquippedGear = {
    hoodieId: null,
    shirtId: null,
    pantsId: null,
    shoesId: null,
    swordId: null,
    crownId: null,
  };
  private completedMissionIds = new Set<string>();

  // Third-person camera state
  private cameraYaw = Math.PI;
  private cameraPitch = 0.28;
  private cameraDistance = 5.4;
  private effectiveCamDistance = 5.4;
  private currentCamPos = new THREE.Vector3(0, 3.2, 21);
  private currentLookAt = new THREE.Vector3(0, 1.4, 16);
  private menuOrbitAngle = 0.35;

  // Discovery & progression
  private discoveredIds = new Set<string>(['sahat-al-yasmin']);
  private nearbyLandmark: LandmarkInfo | null = null;
  private playTimeSeconds = 0;
  private dailyMissionsState: DailyMissionsSaveState = createDefaultDailyMissionsState();
  private dailyActivePlayAccum = 0;
  private dailyCycleCheckAccum = 0;
  private lastActiveGameplayInputAtMs = 0;

  // Input state (PC + Mobile)
  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualSprint = false;
  private hasLastPointer = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private isPointerLocked = false;

  // Loop & timing
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudTimer = 0;
  private hudInventoryDirty = true;
  private cachedInventoryHud: GameItem[] = [];
  private hudLandmarksDirty = true;
  private cachedDiscoveredIds: string[] = [];
  private hudMissionsDirty = true;
  private cachedCompletedMissionIds: string[] = [];
  private cachedEquippedHud: EquippedGear = {
    hoodieId: null,
    shirtId: null,
    pantsId: null,
    shoesId: null,
    swordId: null,
    crownId: null,
  };
  private cachedOwnedHousesHud: HouseId[] = [];
  private cachedGateGuardIdsHud: [string | null, string | null] = [null, null];
  private cachedRedeemedCodesHud: string[] = [];
  private cachedRedeemedCodesLen = -1;
  private currentFps = 60;
  private appliedPixelRatio = 1;
  private appliedCssW = 0;
  private appliedCssH = 0;
  private shadowFrameCounter = 0;
  private shadowCadence = 1;
  private watcherFeedAccum = 0;
  private currentLightDistanceScale = 1.0;
  private currentCullDistanceScale = 1.0;
  private cityCullTick = 0;
  private cityCullLastX = Infinity;
  private cityCullLastZ = Infinity;
  private cityCullLastFwdX = 0;
  private cityCullLastFwdZ = -1;
  private lastAppliedCityCullScale = -1;
  private lastRandomGateEventId: string | null = null;
  private atmosDayNightAccum = 1.0;
  private surfaceTick = 0;
  private bossArenaSkipAccum = 0;
  private secondGateSkipAccum = 0;
  private sasukeSkipAccum = 0;
  private elemSkipAccum = 0;
  private gojoSkipAccum = 0;
  private portalArenasSkipAccum = 0;
  private astralSkipAccum = 0;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    audio: AudioEngine,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.audio = audio;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.perfController = new AdaptiveGraphicsController(
      this.settings.graphicsQuality,
      this.settings.adaptiveQuality,
      this.isSoftwareGl,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxGpuAnisotropy = Math.max(1, this.renderer.capabilities.getMaxAnisotropy());
    this.applyQualityAndSize();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.15, 650);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const bakeOutdoorEnv = (mode: 'day' | 'night'): THREE.WebGLRenderTarget => {
      const envScene = new THREE.Scene();
      const disposables: { dispose: () => void }[] = [];
      const skyGeo = new THREE.SphereGeometry(20, 16, 12);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uZenith: { value: new THREE.Color(mode === 'day' ? 0x4580bd : 0x09132b) },
          uHorizon: { value: new THREE.Color(mode === 'day' ? 0xead4b4 : 0x1d2b4d) },
          uGround: { value: new THREE.Color(mode === 'day' ? 0x8b7556 : 0x1e1816) },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vDir;
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          uniform vec3 uGround;
          void main() {
            float y = vDir.y;
            vec3 c = y >= 0.0
              ? mix(uHorizon, uZenith, pow(y, 0.55))
              : mix(uHorizon * 0.85, uGround, pow(-y, 0.65));
            gl_FragColor = vec4(c, 1.0);
          }
        `,
      });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));
      disposables.push(skyGeo, skyMat);

      // Sun / Moon specular highlight disc for crisp metallic & blade reflections
      const keyGeo = new THREE.SphereGeometry(2.4, 12, 10);
      const keyMat = new THREE.MeshBasicMaterial({
        color: mode === 'day' ? 0xfff1d4 : 0x9fc2ff,
      });
      keyMat.color.multiplyScalar(mode === 'day' ? 3.2 : 1.9);
      const keyMesh = new THREE.Mesh(keyGeo, keyMat);
      keyMesh.position.set(10, mode === 'day' ? 12 : 9, 8);
      envScene.add(keyMesh);
      disposables.push(keyGeo, keyMat);

      // Opposite warm city lantern / sky bounce card
      const fillGeo = new THREE.SphereGeometry(2.2, 10, 8);
      const fillMat = new THREE.MeshBasicMaterial({
        color: mode === 'day' ? 0x9ec4eb : 0xff9f45,
      });
      fillMat.color.multiplyScalar(mode === 'day' ? 1.4 : 1.25);
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.position.set(-10, mode === 'day' ? 7 : 3, -9);
      envScene.add(fillMesh);
      disposables.push(fillGeo, fillMat);

      const rt = pmrem.fromScene(envScene, 0.04);
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
      return rt;
    };

    this.envRT = bakeOutdoorEnv('day');
    this.envNightRT = bakeOutdoorEnv('night');
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 1.0;
    pmrem.dispose();

    const maxAniso = this.maxGpuAnisotropy;
    this.textures = createProceduralTextures(Math.min(maxAniso, this.perfController.getProfile().anisoCap));
    this.materials = createMaterialLibrary(this.textures, this.isSoftwareGl);
    this.equipMaterials = createEquipmentMaterials(Math.min(maxAniso, this.perfController.getProfile().anisoCap));
    this.physics = new CollisionWorld();
    this.atmosphere = new AtmosphereSystem(this.scene, this.isSoftwareGl);
    this.atmosphere.setEnvironmentTextures(this.envRT.texture, this.envNightRT.texture);
    this.atmosphere.setCloudDetail(this.perfController.getProfile().cloudDetail);

    this.city = buildSyrianCity(this.materials, this.physics);
    this.scene.add(this.city.root);

    this.buildings = new CityBuildingsSystem(
      this.materials,
      this.equipMaterials,
      this.physics,
    );
    this.scene.add(this.buildings.root);

    this.npcs = new NpcManager(this.buildings.getShopkeeperAnchors(), this.textures, this.physics);
    this.scene.add(this.npcs.root);

    this.starterChest = new StarterChestObject(
      this.materials,
      this.equipMaterials,
      this.physics,
    );
    this.scene.add(this.starterChest.root);

    this.arsenalChest = new ArsenalChestObject(
      this.materials,
      this.equipMaterials,
      this.physics,
    );
    this.scene.add(this.arsenalChest.root);

    this.preBossChest = new PreBossGiftChestObject(
      this.materials,
      this.equipMaterials,
      this.physics,
    );
    this.scene.add(this.preBossChest.root);

    this.trainingDummy = new TrainingDummyObject(this.materials, this.physics);
    this.scene.add(this.trainingDummy.root);

    this.buildTrainingBrazier();
    this.scene.add(this.brazierGroup);

    this.combatVfx = new CombatVfxSystem(this.textures);
    this.scene.add(this.combatVfx.root);

    this.character = new PlayerCharacter(this.textures, this.equipMaterials);
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.scene.add(this.character.root);

    this.bossArena = new BossArenaSystem(this.materials, this.physics);
    this.scene.add(this.bossArena.root);

    this.secondBossGate = new SecondBossGateSystem(this.materials, this.physics);
    this.scene.add(this.secondBossGate.root);

    this.defense = new KingdomDefenseSystem(this.materials, this.physics);
    this.scene.add(this.defense.root);

    this.playerHouses = new PlayerHousesSystem(this.materials, this.physics);
    this.scene.add(this.playerHouses.root);
    this.npcs.setMasterGateRepelCallback(() => {
      this.playerHouses.triggerGateGuardStrike();
    });

    this.cityConquest = new CityConquestSystem(this.materials, this.physics);
    this.scene.add(this.cityConquest.root);
    this.scene.add(this.cityConquest.surfacePortalGroup);

    this.citadel = new CitadelSystem(this.physics, this.textures);
    this.scene.add(this.citadel.root);

    this.militaryBase = new MilitaryBaseSystem(this.materials, this.physics, {
      onMissileLaunchSfx: (orbital) => this.audio.playMissileLaunch(orbital),
      onMissileExplosionSfx: (heavy) => this.audio.playMissileExplosion(heavy),
      onBuildingCollapseSfx: (fullCollapse) => this.audio.playBuildingCollapse(fullCollapse),
      onAlarmSirenSfx: () => this.audio.playMilitarySiren(),
      onTerminalBeepSfx: () => this.audio.playCommandTerminalBeep(),
      onArmoryDrawerSfx: (open) => this.audio.playArmoryDrawer(open),
      onAudioSettingsChanged: (vol, muted) => this.audio.setMilitaryAudioSettings(vol, muted),
      onCameraShake: (intensity) => {
        this.cameraShake = Math.max(this.cameraShake, intensity);
      },
      onExplosionVfx: (pos, colorHex, radius) => {
        this.combatVfx.spawnHitSparks(pos, 'special', colorHex);
        this.combatVfx.spawnBossShockwave(pos, colorHex, Math.max(3.5, Math.min(18, radius * 0.65)));
      },
      onDamageHostile: (targetId, damage) => this.applyMilitaryHostileDamage(targetId, damage),
      onDamageConquestTarget: (damage, worldPos) => {
        this.cityConquest.triggerBombardmentImpact(
          damage,
          worldPos ?? new THREE.Vector3(0, 0, 196),
          this.cityConquestCallbacks,
        );
      },
      onBombardmentEvacuation: (_reasonAr, worldPos) => {
        if (
          worldPos.z >= 106 &&
          worldPos.z <= 286 &&
          Math.abs(worldPos.x) <= 92
        ) {
          this.cityConquest.triggerBombardmentImpact(
            0,
            worldPos,
            this.cityConquestCallbacks,
          );
        }
        this.stepRawCityLife(0);
      },
      onRecordEconomyExpense: (titleAr, amount, sourceAr) => {
        this.rawCityLife.recordFinancialOperation(
          'build_repair',
          titleAr,
          amount,
          true,
          sourceAr,
          Date.now(),
        );
      },
      onGrantCoins: (amount) => {
        if (amount > 0) {
          this.grantEarnedCoins(amount);
          this.audio.playCoin();
        }
      },
      onToast: (msgAr) => this.callbacks.onToast(msgAr),
      onDefenseEventCompleted: () => this.recordDailyMetric('complete_defense', 1),
      onStateDirty: (immediateCloud) => this.callbacks.onProgressChanged(Boolean(immediateCloud)),
    });
    this.scene.add(this.militaryBase.root);
    this.scene.add(this.militaryBase.companionRoot);

    this.physics.buildNavGrid(this.brazierAvoidCircles);
    this.npcs.syncPopulationDirectives(
      this.rawCityLife.update(0, Date.now(), {
        isEmergency: false,
        emergencyReasonAr: null,
        paused: true,
        citizenPositions: this.npcs.getCitizenPositionsMap(),
      }),
      this.physics,
    );

    this.firstGuardian = new FirstGuardianBoss();
    this.scene.add(this.firstGuardian.root);

    this.darknessKing = new DarknessKingBoss(this.scene);

    this.sasukeBoss = new SasukeBoss(this.scene, this.physics);
    this.elementalBoss = new ElementalMonsterBoss(this.scene, this.physics);
    this.gojoBoss = new GojoBoss(this.scene, this.physics);
    this.audio.preloadGojoUnlimitedVoidAudio();
    this.gojoVoidArena = new GojoVoidArenaSystem();
    this.scene.add(this.gojoVoidArena.root);

    this.astralEyeTex = createAstralEyeTexture(512);
    this.astralPortalArena = new AstralPortalArenaSystem(this.physics, this.astralEyeTex);
    this.scene.add(this.astralPortalArena.root);

    this.astralTitan = new AstralTitanBoss(this.astralEyeTex);
    this.scene.add(this.astralTitan.root);

    this.ragnaArena = new RagnaUndergroundArena(this.physics);
    this.scene.add(this.ragnaArena.root);

    this.ragnaBoss = new RagnaBoss(this.scene);
    this.muzanTunnelArena = new MuzanTunnelArena(this.physics);
    this.scene.add(this.muzanTunnelArena.root);
    this.muzanGuard = new MuzanTunnelGuardBoss(this.scene, this.physics);
    this.kPlusGateArena = new KPlusGateArena();
    this.scene.add(this.kPlusGateArena.root);
    this.itachiArena = new ItachiArenaSystem(this.physics);
    this.scene.add(this.itachiArena.root);
    this.itachiArena.setUnlocked(IS_DEVELOPER_TEST_MODE);
    this.itachiBoss = new ItachiBoss(this.scene);
    this.tojiInvasion = new TojiInvasionSystem(this.scene);

    this.astralHitCallbacks = {
      onPortalTransitionStart: (remainingHp) => {
        this.astralPortalArena.setCityPortalOpen(true, false);
        this.astralPortalArena.triggerPortalSurge(2.0);
        this.audio.preloadAstralTitanMusic();
        this.audio.playBossSlam();
        this.triggerImpactFrame('astral-eye', 'ASTRAL EYE — فتح البوابة البُعدية!', 0.42);
        this.callbacks.onGateAppeared?.('ظهرت البوابة البُعدية للعملاق النجمي!');
        this.callbacks.onToast(
          `تفعيل العين الأسطورية ASTRAL EYE عند ${remainingHp.toLocaleString()} HP! جارٍ سحبك وظلالك إلى البوابة...`,
        );
        this.astralLastSavedHp = remainingHp;
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onFinalPhaseStart: (remainingHp) => {
        this.astralPortalArena.setDangerIntensity(1.0);
        this.astralPortalArena.triggerPortalSurge(1.8);
        this.audio.playBossSlam();
        this.triggerImpactFrame('astral-eye', 'الطور الأخير · انهيار الكسوف النجمي!', 0.38);
        this.callbacks.onToast('دخل ASTRAL TITAN الطور الأخير (1,000,000 HP)!');
        this.astralLastSavedHp = remainingHp;
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onDefeated: (worldPos, inDimension) => {
        this.handleAstralTitanDefeated(worldPos, inDimension);
      },
      onScreenShake: (intensity) => {
        this.cameraShake = Math.max(this.cameraShake, intensity * 0.48);
      },
    };

    this.ragnaCallbacks = {
      onPlayerDamaged: (amount, labelAr) => this.applyPlayerDamage(amount, labelAr),
      onRagnaBurst: (pos, colorHex) => {
        this.combatVfx.spawnHitSparks(pos, 'special', colorHex ?? 0xf43f5e);
        this.combatVfx.spawnBossShockwave(pos, colorHex ?? 0xf43f5e, 4.6);
      },
      onAmbushKickImpact: (pos) => this.handleRagnaAmbushKickImpact(pos),
      onDefeated: (pos) => this.handleRagnaBossDefeated(pos),
      onRespawned: () => {
        this.callbacks.onToast('عاد راغنا للظهور فوراً بكامل قوته (50,000,000 HP)!');
        this.emitHud();
      },
      onAudioEvent: (kind) => {
        if (kind === 'thunder') {
          this.audio.playExplosionImpact(1.05);
          this.audio.playBossSlam();
        } else if (kind === 'magic') {
          this.audio.playSkillCharge(1.05);
        }
      },
    };

    this.itachiCallbacks = {
      onPlayerDamaged: (amount, labelAr) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn || this.dodgeTimer > 0) return;
        this.applyPlayerDamage(amount, labelAr);
      },
      onPlayerSlow: (durationSec, speedMult) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn || this.dodgeTimer > 0) return;
        this.playerSlowTimer = Math.max(this.playerSlowTimer, durationSec);
        this.playerSlowMult = Math.min(this.playerSlowMult, THREE.MathUtils.clamp(speedMult, 0.3, 1));
      },
      onKnockbackPlayer: (dir, force) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn || this.dodgeTimer > 0) return;
        this.playerVel.x += dir.x * force;
        this.playerVel.z += dir.z * force;
      },
      onBurstVfx: (pos, colorHex, radius) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn) return;
        this.combatVfx.spawnHitSparks(pos, 'special', colorHex);
        this.combatVfx.spawnBossShockwave(pos, colorHex, radius ?? 4.2);
      },
      onSlashVfx: (pos, yaw, colorHex) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn) return;
        this.combatVfx.spawnSlashTrail(pos, yaw, 0, 'crimson-blood-slash');
        this.combatVfx.spawnHitSparks(pos, 'special', colorHex);
      },
      onDefeated: (pos) => this.handleItachiBossDefeated(pos),
      onRespawned: () => {
        this.itachiDefeatLock = false;
        this.callbacks.onToast('عاد إيتاتشي أوتشيها إلى الساحة بكامل قوته (1,000,000,000 HP)!');
        this.emitHud();
      },
      onAudioEvent: (kind) => {
        if (!this.inItachiArena || this.pendingItachiDeathRespawn) return;
        if (kind === 'fire' || kind === 'genjutsu') {
          this.audio.playExplosionImpact(1.1);
          this.audio.playBossSlam();
        } else if (kind === 'shield') {
          this.audio.playBlockImpact(false, 1.15);
        } else if (kind === 'clone') {
          this.audio.playShadowSummonCalm();
        }
      },
    };

    this.muzanCallbacks = {
      onPlayerDamaged: (amount, labelAr, knockDir) => {
        if (this.dodgeTimer > 0) return;
        if (knockDir) {
          this.playerVel.x += knockDir.x * 6.4;
          this.playerVel.z += knockDir.z * 6.4;
        }
        this.applyPlayerDamage(amount, labelAr);
      },
      onCrimsonBurst: (pos, radius) => {
        this.combatVfx.spawnHitSparks(pos, 'special', 0xe11d48);
        this.combatVfx.spawnBossShockwave(pos, 0xe11d48, radius ?? 4.2);
      },
      onWhipSlash: (pos, yaw) => {
        this.combatVfx.spawnShadowSlash(pos, yaw, true);
      },
      onTendrilEruption: (pos, radius) => {
        this.combatVfx.spawnBossShockwave(pos, 0xf43f5e, radius);
        this.cameraShake = Math.max(this.cameraShake, 0.36);
      },
      onFlashStep: (fromPos, toPos) => {
        this.combatVfx.spawnHitSparks(fromPos, 'special', 0xe11d48);
        this.combatVfx.spawnHitSparks(toPos, 'special', 0xf43f5e);
      },
      onDefeated: (pos) => this.handleMuzanGuardDefeated(pos),
      onRespawned: () => {
        this.muzanDefeatLock = false;
        this.bossRewardRunSeq += 1;
        this.activeMuzanRunId = `muzan-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
        this.muzanTunnelArena.setDoorUnlocked(false);
        if (this.inMuzanTunnel && this.playerPos.z < MUZAN_TUNNEL_DOOR_Z + 1.5) {
          this.playerPos.z = MUZAN_TUNNEL_DOOR_Z + 2.2;
          this.character.root.position.copy(this.playerPos);
        }
        this.callbacks.onToast('عاد حارس النفق موزان (S-RANK) إلى موقعه أمام بوابة K+!');
        this.emitHud();
      },
      onAudioEvent: (kind) => {
        if (kind === 'whip') {
          this.audio.playGuardianExecutionDash();
        } else if (kind === 'surge' || kind === 'phase') {
          this.audio.playSkillCharge(1.1);
        } else if (kind === 'dash') {
          this.audio.playGuardianExecutionDash();
        }
      },
    };

    this.kPlusCallbacks = {
      onPlayerDamaged: (amount, labelAr, knockDir) => {
        if (this.dodgeTimer > 0) return;
        if (knockDir) {
          this.playerVel.x += knockDir.x * 7.4;
          this.playerVel.z += knockDir.z * 7.4;
        }
        this.applyPlayerDamage(amount, labelAr);
      },
      onCrimsonBurst: (pos, radius, colorHex) => {
        this.combatVfx.spawnHitSparks(pos, 'special', colorHex ?? 0xf43f5e);
        this.combatVfx.spawnBossShockwave(pos, colorHex ?? 0xe11d48, radius);
      },
      onSwordSlash: (pos, yaw) => {
        this.combatVfx.spawnShadowSlash(pos, yaw, true);
      },
      onDefeated: (pos) => this.handleKPlusBossDefeated(pos),
      onRespawned: () => {
        this.kPlusDefeatLock = false;
        this.callbacks.onToast('عاد سيد بوابة K+ بكامل قوته للقتال مجدداً!');
        this.emitHud();
      },
      onAudioEvent: (kind) => {
        if (kind === 'slam' || kind === 'phase') {
          this.audio.playExplosionImpact(1.15);
          this.audio.playBossSlam();
        } else if (kind === 'dash') {
          this.audio.playGuardianExecutionDash();
        }
      },
    };

    this.giantInvasion = new GiantInvasionManager();
    this.scene.add(this.giantInvasion.root);

    this.shadows = new ShadowSystem(this.textures);
    this.shadows.setOnShadowStateMutated(() => this.callbacks.onProgressChanged(false));
    this.scene.add(this.shadows.root);

    this.customMap = new CustomMapRuntime(this.materials, this.physics);
    this.scene.add(this.customMap.root);

    this.war = new KingdomWarSystem();
    this.scene.add(this.war.root);
    this.defense.setPaused(this.war.isAttackPaused());
    this.randomGates = new RandomGatesSystem(this.scene);
    this.cityConquestCallbacks = {
      physics: this.physics,
      playerPos: this.playerPos,
      ownedShadows: [],
      onPlayerDamaged: (damage, labelAr, knockDir) => {
        if (this.dodgeTimer > 0) return;
        this.playerVel.x += knockDir.x * 7.2;
        this.playerVel.z += knockDir.z * 7.2;
        this.applyPlayerDamage(damage, labelAr);
      },
      onFloatingDamage: (worldPos, damage, labelAr, kind) => {
        this.emitProjectedDamage(worldPos, damage, labelAr, kind);
      },
      onToast: (msgAr) => this.callbacks.onToast(msgAr),
      onConquestSuccession: () => {
        this.audio.playUpgradeSuccess();
        this.grantXp(2500);
        this.recordDailyMetric('defeat_bosses', 1);
        this.triggerImpactFrame('execution', 'تتويج الملك الجديد · CITY CONQUEST ملكك!', 0.48);
        this.callbacks.onToast(
          '👑 انتصرت على الملك أوريليوس الأول! أصبحت الآن الملك الحاكم لـ CITY CONQUEST وانتقل الجيش الملكي لقيادتك!',
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onStateDirty: () => {
        this.callbacks.onProgressChanged(true);
      },
    };
    this.scene.add(this.introDirector.root);

    this.sasukeCallbacks = {
      onPlayerDamaged: (amount, labelAr) => this.applyPlayerDamage(amount, labelAr),
      onSharinganBurst: (pos) => {
        this.combatVfx.spawnHitSparks(pos, 'special', 0xdc2626);
        this.combatVfx.spawnBossShockwave(pos, 0xdc2626, 4.4);
      },
      onChidoriBurst: (pos) => {
        this.combatVfx.spawnHitSparks(pos, 'special', 0x38bdf8);
        this.combatVfx.spawnGuardianThunderStrike(pos);
      },
      onAudioEvent: (kind) => {
        if (kind === 'thunder') {
          this.audio.playGuardianThunderStrike();
        } else if (kind === 'magic') {
          this.audio.playShadowRemnantAppear();
        }
      },
      onDefeated: (pos) => this.handleSasukeBossDefeated(pos),
      onRespawned: () => {
        this.bossRewardRunSeq += 1;
        this.activeSasukeRunId = `sasuke-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
        this.sasukeRunRewardClaimed = false;
      },
    };

    this.elementalCallbacks = {
      onPlayerDamaged: (amount, labelAr) => this.applyPlayerDamage(amount, labelAr),
      onWaterComboSlash: (origin, yaw, step) => {
        this.combatVfx.spawnWaterComboSlash(origin, yaw, step, 2.2);
      },
      onWaterTidalBurst: (pos, radius) => {
        this.combatVfx.spawnWaterTidalBurst(pos, radius);
      },
      onThunderComboStrike: (targetPos, strikeNum, radius) => {
        this.combatVfx.spawnLightningThunderCombo(targetPos, strikeNum, radius);
        this.cameraShake = Math.max(this.cameraShake, 0.32);
      },
      onAirVortex: (pos, radius) => {
        this.combatVfx.spawnAirVortex(pos, radius);
      },
      onEarthQuakeSlam: (pos, radius) => {
        this.combatVfx.spawnEarthQuakeSlam(pos, radius);
        this.cameraShake = Math.max(this.cameraShake, 0.38);
      },
      onAudioEvent: (kind, step) => {
        if (kind === 'water_swing') {
          this.audio.playWaterComboSwing(step ?? 1);
        } else if (kind === 'water_burst') {
          this.audio.playWaterBurst();
        } else if (kind === 'thunder') {
          this.audio.playElementalThunderCombo(step ?? 1);
        } else if (kind === 'air') {
          this.audio.playAirVortex();
        } else if (kind === 'earth') {
          this.audio.playEarthQuakeSlam();
        }
      },
      onDefeated: (pos) => this.handleElementalBossDefeated(pos),
      onRespawned: () => {
        this.bossRewardRunSeq += 1;
        this.activeElementalRunId = `elem-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
        this.elementalRunRewardClaimed = false;
      },
    };

    this.gojoCallbacks = {
      onPlayerDamaged: (amount, labelAr) => this.applyPlayerDamage(amount, labelAr),
      onBlueBurst: (pos) => {
        this.combatVfx.spawnGojoBlueVortex(pos);
      },
      onRedBurst: (pos) => {
        this.combatVfx.spawnGojoRedBlast(pos);
        this.cameraShake = Math.max(this.cameraShake, 0.36);
      },
      onPurpleBurst: (pos) => {
        this.combatVfx.spawnGojoHollowPurple(pos);
        this.cameraShake = Math.max(this.cameraShake, 0.56);
      },
      onInfinityPulse: (pos) => {
        this.combatVfx.spawnGojoInfinityPulse(pos);
        this.cameraShake = Math.max(this.cameraShake, 0.34);
      },
      onInfinityCinematicStart: (durationSec) => {
        if (
          this.mode !== 'playing' ||
          this.inBossArena ||
          this.inSecondBossWorld ||
          this.inAstralDimension ||
          this.inRagnaArena ||
          this.inMuzanTunnel ||
          this.inKPlusGateArena ||
          this.inItachiArena ||
          this.inRandomGateWorld ||
          this.inCityConquest ||
          this.rescuePhase !== 'idle' ||
          this.shadows.isFoundingSummonCinematicActive() ||
          (!this.inGojoVoidDomain && !this.gojoBoss.isPlayerNearArena(this.playerPos))
        ) {
          return;
        }
        const dur = Math.max(1.5, durationSec);
        this.gojoInfinityCineDuration = dur;
        this.gojoInfinityCineTimer = dur;
        this.gojoInfinityCineReturnTimer = 0.72;
        this.gojoInfinityCineSource = 'boss';
        this.emitHud();
      },
      onPhase2Transition: (pos) => {
        this.combatVfx.spawnGojoInfinityPulse(pos);
        this.triggerImpactFrame('enraged', 'تفعيل INFINITY! غوجو يدخل المرحلة الثانية', 0.42);
        this.callbacks.onToast('تفعيل INFINITY! غوجو ساتورو يدخل المرحلة الثانية عند 200,000,000 HP!');
        this.emitHud();
      },
      onUnlimitedVoidStart: (_pos, durationSec) => {
        const overlayDur = Math.max(2.4, durationSec + 0.6);
        this.unlimitedVoidOverlayTimer = overlayDur;
        this.unlimitedVoidOverlayState = {
          active: true,
          source: 'boss',
          titleAr: 'UNLIMITED VOID · الفراغ اللانهائي',
          subtitleAr: 'توسع مجال M-RANK GOJO — اللانهائي يبتلع الساحة!',
          startedAtMs: Date.now(),
          durationSec: overlayDur,
        };
        this.emitHud();
      },
      onPullPlayer: (deltaPull) => {
        if (
          this.dodgeTimer <= 0 &&
          !this.character.getGuardianComboState().active &&
          !this.character.getGuardianThunderState().active
        ) {
          this.playerPos.x += deltaPull.x;
          this.playerPos.z += deltaPull.z;
          this.physics.resolveHorizontal(this.playerPos, 0.42, 1.75);
        }
      },
      onKnockbackPlayer: (dir, impulse) => {
        this.playerVel.x += dir.x * impulse;
        this.playerVel.z += dir.z * impulse;
      },
      onAudioEvent: (kind) => {
        if (kind === 'blue') {
          this.audio.playGojoBlue();
        } else if (kind === 'red') {
          this.audio.playGojoRed();
        } else if (kind === 'purple') {
          this.audio.playGojoHollowPurple();
        } else if (kind === 'infinity') {
          this.audio.playGojoInfinityActivate();
        } else if (kind === 'void') {
          this.audio.playGojoUnlimitedVoidSound();
        }
      },
      onInfinityAudioStop: () => this.audio.stopGojoInfinityAudio(),
      onDefeated: (pos) => this.handleGojoBossDefeated(pos),
      onRespawned: () => {
        this.bossRewardRunSeq += 1;
        this.activeGojoRunId = `gojo-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
        this.gojoRunRewardClaimed = false;
        this.callbacks.onToast('عاد M-RANK GOJO إلى ساحته بكامل صحته (400,000,000 HP)!');
        this.emitHud();
      },
    };

    this.bossCallbacks = {
      onBossEncounterStart: () => {
        this.audio.startBossBattleMusic();
      },
      onRoarStart: (seqId) => {
        this.audio.playBossRoarOnce(String(seqId));
      },
      onFiftyPercentHealthAudio: (seqId) => {
        this.audio.playBossTransformationOnce(`transform-${seqId}`);
      },
      onPhaseChange: (_phase, bannerAr) => {
        this.callbacks.onToast(bannerAr);
      },
      onPlayerHit: (rawDamage, reasonAr, knockbackDir) => {
        if (
          this.rescuePhase !== 'idle' ||
          this.firstGuardian.isTransformCinematicActive() ||
          this.giantInvasion.isCinematicLocked()
        ) {
          return;
        }
        if (this.dodgeTimer <= 0) {
          this.playerVel.x += knockbackDir.x * 7.5;
          this.playerVel.z += knockbackDir.z * 7.5;
        }
        this.applyPlayerDamage(rawDamage, reasonAr);
      },
      onShadowHit: (rawDamage, _reasonAr) => {
        const dmg = this.shadows.applyDamageToSRankShadow(rawDamage, this.combatVfx);
        if (dmg > 0 && !this.shadows.getSRankCombatTarget()) {
          this.callbacks.onToast('فارس الهاوية أزرايل تراجع مؤقتاً لإعادة شحن ظله!');
        }
      },
      onBossSlamVfx: (pos, radius, intensity, colorHex) => {
        this.combatVfx.spawnBossShockwave(
          pos,
          colorHex ?? 0xff5a36,
          Math.max(9, radius * 2.1 * Math.max(0.8, intensity * 0.7)),
        );
      },
      onAreaTelegraph: (pos, radius, colorHex) => {
        this.combatVfx.spawnAreaTelegraph(pos, radius, colorHex ?? 0x38bdf8);
      },
      onAdaptiveDefenseFlare: (pos) => {
        this.audio.playBossAdaptiveFlare();
        this.combatVfx.spawnBlueWhiteLightningBurst(pos, 4.6, 2);
      },
      onBossDefeatPulse: (pos, isFinal) => {
        this.combatVfx.spawnBossDefeatPulse(pos, isFinal);
        if (isFinal) {
          this.audio.playBossDefeatCollapse();
          this.triggerImpactFrame('boss-defeat', 'نهاية العملاق المؤسس!', 0.22);
        }
      },
      onCameraShake: (amount) => {
        this.cameraShake = Math.max(this.cameraShake, amount);
      },
      onParrySound: () => {},
      onSlamSound: () => {
        this.audio.playBossSlam();
      },
      onFootstep: (pos, isFounding) => {
        this.audio.playTitanFootstep(isFounding);
        this.combatVfx.spawnFootstepDust(pos, true, isFounding ? 0xdfd1b8 : 0xd5c4ae);
      },
      onAttackingStrikeSound: (kind) => {
        this.audio.playAttackingTitanAttack(kind);
      },
      onFoundingAttackSound: (kind) => {
        if (kind === 'shadow-counter') {
          this.audio.playBossCounterSlam();
          return;
        }
        this.audio.playFoundingTitanAttack(kind);
      },
      onTransformBuildup: (pos) => {
        this.combatVfx.spawnTitanTransformBurst(pos, 'buildup');
      },
      onTransformSwap: (pos) => {
        this.audio.playTitanTransformBurst();
        this.combatVfx.spawnTitanTransformBurst(pos, 'eruption');
        this.triggerImpactFrame('titan-transform', 'THE FOUNDING TITAN · العملاق المؤسس', 0.34);
      },
      onFiftyPercentElectricEvent: (pos) => {
        this.audio.playFiftyPercentElectricEvent();
        this.combatVfx.spawnBlueWhiteLightningBurst(pos, 7.6, 5);
        this.bossArena.triggerBluePulse(2.5);
        this.cameraShake = Math.max(this.cameraShake, 0.72);
        this.triggerImpactFrame('electric-surge', 'تفريغ كهربائي 50% · طاقة العملاق!', 0.24);
      },
      onPhase2BattleMusicStart: () => {
        this.audio.startBossBattleMusic();
      },
      onEnragedStart: (pos) => {
        this.audio.setFoundingBattleMusicEnraged(true);
        this.combatVfx.spawnBlueWhiteLightningBurst(pos, 7.6, 4);
        this.cameraShake = Math.max(this.cameraShake, 0.62);
        this.triggerImpactFrame('enraged', 'وضع الهيجان · ENRAGED (+15% سرعة)', 0.26);
        this.callbacks.onToast('تحذير: العملاق المؤسس دخل وضع الهيجان (+15% سرعة هجوم)!');
      },
      onLightningTelegraph: (targetPos, radius) => {
        this.combatVfx.spawnLightningTelegraph(targetPos, radius);
      },
      onFoundingLightningStrike: (targetPos) => {
        this.combatVfx.spawnFoundingLightningStrike(targetPos);
      },
      onElectricBurstVfx: (pos, radius, boltCount) => {
        this.combatVfx.spawnBlueWhiteLightningBurst(pos, radius, boltCount);
      },
      onElectricAuraSpark: (pos) => {
        this.combatVfx.spawnEnragedElectricSpark(pos, 3.0);
      },
      onSteamVfx: (pos, radius, colorHex, count) => {
        this.combatVfx.spawnTitanSteamBurst(pos, radius, colorHex, count);
      },
    };

    this.darknessCallbacks = {
      onLandingImpactAudio: (seqId, pos) => {
        this.audio.playDarknessLandingImpactOnce(seqId, pos);
      },
      onLandingImpactVfx: (pos) => {
        this.combatVfx.spawnDarknessLandingCinematicImpact(pos);
        this.cameraShake = Math.max(this.cameraShake, 0.98);
      },
      onEntranceScream: (seqId, pos) => {
        this.audio.playDarknessEntranceScreamOnce(seqId, pos);
        this.cameraShake = Math.max(this.cameraShake, 0.56);
      },
      onVoice: (category, pos, force) => {
        this.audio.playDarknessVoice(category, pos, force);
      },
      onFireSfx: (kind, pos) => {
        this.audio.playDarknessFireSfx(kind, pos);
      },
      onFireBurstVfx: (pos, radius) => {
        this.combatVfx.spawnDarknessFireBurstVfx(pos, radius);
      },
      onEvadeSfx: (pos) => {
        this.audio.playDarknessEvadeSfx(pos);
      },
      onEvadeVfx: (pos) => {
        this.combatVfx.spawnDarknessEvadeSmoke(pos);
      },
      onIntroKnockbackPlayer: (dirX, dirZ, bossPos) => {
        // Non-lethal ground shockwave stumble without hijacking camera or health
        this.playerVel.set(dirX * 8.2, 3.2, dirZ * 8.2);
        this.isGrounded = false;
        this.combatVfx.spawnBossShockwave(bossPos, 0xa855f7, 10.5);
        this.cameraShake = Math.max(this.cameraShake, 0.96);
        this.emitHud();
      },
      onIntroTriggerRescue: () => {
        // Falling entrance keeps camera independent & player in control immediately after
      },
      onIntroComplete: () => {
        this.darknessKingIntroSeen = true;
        this.hp = this.maxHp;
        this.callbacks.onProgressChanged(true);
        this.callbacks.onToast('بدأت المواجهة الحقيقية ضد ملك الظلام!');
        this.emitHud();
      },
      onPlayerDamaged: (damage, labelAr, knockbackDir) => {
        if (
          this.rescuePhase !== 'idle' ||
          this.darknessKing.isIntroActive()
        ) {
          return;
        }
        if (this.dodgeTimer <= 0 && knockbackDir) {
          this.playerVel.x += knockbackDir.x * 8.2;
          this.playerVel.z += knockbackDir.z * 8.2;
        }
        this.applyPlayerDamage(damage, labelAr);
      },
      onPhaseChanged: (newPhase, bossPos) => {
        this.audio.setSecondBossMusicIntensity(newPhase === 3 ? 'enraged' : 'battle');
        this.combatVfx.spawnBossShockwave(bossPos, newPhase === 3 ? 0xff1e56 : 0xa855f7, newPhase === 3 ? 13 : 10);
        this.cameraShake = Math.max(this.cameraShake, newPhase === 3 ? 0.68 : 0.45);
        this.callbacks.onToast(
          newPhase === 3
            ? 'تحذير أسطوري: ملك الظلام أكمل تحوّله النهائي!'
            : 'انتقل ملك الظلام إلى المرحلة الثانية · قوى الهاوية البنفسجية!',
        );
        this.emitHud();
      },
      onTransformCameraBeat: (labelAr) => {
        this.triggerImpactFrame('titan-transform', labelAr, 0.28);
        this.cameraShake = Math.max(this.cameraShake, 0.72);
      },
      onGroundImpact: (pos, radius, colorHex) => {
        this.combatVfx.spawnBossShockwave(pos, colorHex, Math.max(6, radius * 1.45));
        this.cameraShake = Math.max(this.cameraShake, 0.48);
      },
      onBossDefeated: (defeatPos) => {
        this.handleDarknessKingDefeated(defeatPos);
      },
      onMinionSpawned: (pos) => {
        this.combatVfx.spawnBossShockwave(pos, 0x9333ea, 5.2);
      },
      onToast: (msg) => {
        this.callbacks.onToast(msg);
      },
    };

    this.giantCallbacks = {
      onWallShakeStart: () => {
        this.audio.playWallShakeRumble();
        this.cameraShake = Math.max(this.cameraShake, 0.42);
        this.callbacks.onToast('تحذير: سقف وجدران الساحة تهتز بعنف!');
      },
      onWallCrackStart: () => {
        this.audio.playWallCrackShatter();
        this.cameraShake = Math.max(this.cameraShake, 0.58);
        this.callbacks.onToast('السقف والجدران تتشقق! عمالقة الحجر على وشك السقوط!');
      },
      onWallBreachImpact: (wallPos, inwardDir, isMain) => {
        this.combatVfx.spawnWallBreachDebris(wallPos, inwardDir, isMain, ARENA_CENTER.y);
        this.cameraShake = Math.max(this.cameraShake, isMain ? 0.68 : 0.42);
      },
      onMainGiantEmerge: () => {
        this.audio.playMainGiantEmergeRoar();
        this.triggerImpactFrame('giant-emerge', 'عملاق السور يسقط من السقف!', 0.28);
        this.callbacks.onToast('تحطّم السقف! عملاق السور المدرع يهبط بقوة!');
      },
      onSmallGiantEmerge: (idx) => {
        this.audio.playSmallGiantEmergeGrowl(idx);
        this.cameraShake = Math.max(this.cameraShake, 0.36);
      },
      onCeilingDropImpact: (giant) => {
        const isMain = giant.variant === 'main';
        this.audio.playGiantCeilingImpact(isMain);
        this.combatVfx.spawnGiantStompDust(giant.position, isMain ? 5.6 : 3.4, ARENA_CENTER.y);
        _npcImpactTmp.set(0, 1, 0);
        this.combatVfx.spawnWallBreachDebris(giant.position, _npcImpactTmp, isMain, ARENA_CENTER.y);
        this.cameraShake = Math.max(this.cameraShake, isMain ? 0.85 : 0.48);
      },
      onFightBegin: () => {
        this.callbacks.onToast('تصدّى لعملاق السور والعمالقة الصغار لفتح بوابة الخروج وإيقاف المعركة!');
      },
      onGiantFootstep: (isMain, pos) => {
        this.audio.playGiantFootstep(isMain);
        if (isMain) {
          this.combatVfx.spawnFootstepDust(pos, true, 0xc7bba6);
        }
      },
      onGiantAttackStart: (giant, kind) => {
        const soundKind =
          kind === 'giant-pauldron-rush'
            ? 'rush'
            : kind === 'giant-stomp-quake' || kind === 'giant-earth-slam' || kind === 'heavy-smash'
              ? 'smash'
              : kind === 'quick-swipe'
                ? 'swipe'
                : 'cleave';
        this.audio.playGiantAttack(giant.variant === 'main', soundKind);
      },
      onGiantAttackImpact: (giant, kind, damage, hitPos, isAoE, aoeRadius) => {
        if (this.giantInvasion.isCinematicLocked()) return;
        const isGroundImpact =
          isAoE ||
          kind === 'giant-stomp-quake' ||
          kind === 'giant-earth-slam' ||
          kind === 'heavy-smash';
        if (isGroundImpact) {
          this.combatVfx.spawnGiantStompDust(hitPos, aoeRadius, ARENA_CENTER.y);
          this.cameraShake = Math.max(this.cameraShake, giant.variant === 'main' ? 0.45 : 0.25);
        }

        const dx = this.playerPos.x - hitPos.x;
        const dz = this.playerPos.z - hitPos.z;
        const distToHit = Math.hypot(dx, dz);
        const reach = isAoE ? aoeRadius : Math.max(2.6, aoeRadius * 0.75);
        if (distToHit <= reach && Math.abs(this.playerPos.y - ARENA_CENTER.y) < 3.4) {
          if (this.dodgeTimer <= 0) {
            const kb = giant.variant === 'main' ? 7.2 : 4.8;
            const kLen = Math.max(0.01, Math.hypot(this.playerPos.x - giant.position.x, this.playerPos.z - giant.position.z));
            this.playerVel.x += ((this.playerPos.x - giant.position.x) / kLen) * kb;
            this.playerVel.z += ((this.playerPos.z - giant.position.z) / kLen) * kb;
          }
          this.applyPlayerDamage(damage, giant.nameAr);
        }
      },
      onGiantDamaged: (_giant, _amount, defeatedNow) => {
        if (defeatedNow) {
          this.emitHud();
        }
      },
      onGiantDefeated: (giant) => {
        this.audio.playGiantDefeat(giant.variant === 'main');
        this.combatVfx.spawnGiantStompDust(
          giant.position,
          giant.variant === 'main' ? 3.4 : 2.1,
          ARENA_CENTER.y,
        );
        this.cameraShake = Math.max(this.cameraShake, giant.variant === 'main' ? 0.56 : 0.34);

        const wallTitanRewardCoins = 500;
        let grantedWallCoins = 0;
        if (!this.rewardedGiantIdsForRun.has(giant.id)) {
          this.rewardedGiantIdsForRun.add(giant.id);
          grantedWallCoins = this.grantEarnedCoins(wallTitanRewardCoins);
          this.callbacks.onProgressChanged(true);
        }

        // Spawn extractable Shadow Remnant right where this wall giant belongs in the arena!
        if (this.inBossArena) {
          const sourceId =
            giant.variant === 'main' ? GIANT_MAIN_SOURCE_ID : GIANT_SMALL_SOURCE_ID;
          const remnantPos = (
            this.inGojoVoidDomain && this.gojoVoidDomainState
              ? this.gojoVoidDomainState.targetReturnPos
              : giant.position
          ).clone();
          remnantPos.y = ARENA_CENTER.y;
          this.bossArena.resolveArenaConstraints(remnantPos, 0.9, false);
          if (this.shadows.spawnMonsterRemnant(sourceId, remnantPos, true, false, giant.id)) {
            this.audio.playShadowRemnantAppear();
          }
        }

        const coinNote = grantedWallCoins > 0 ? ` (+${grantedWallCoins} د.س)` : '';
        this.recordDailyMetric('kill_monsters', 1);
        this.callbacks.onToast(
          giant.variant === 'main'
            ? `سقط عملاق السور المدرع${coinNote}! يمكنك استخراج ظله (F)!`
            : `تم إسقاط ${giant.nameAr}${coinNote}! اقترب لاستخراج ظله (F)`,
        );
      },
      onEncounterVictory: () => {
        this.completeFullArenaEncounter();
      },
    };

    this.warCallbacks = {
      physics: this.physics,
      combatVfx: this.combatVfx,
      playerPos: this.playerPos,
      playerRotY: this.playerRotY,
      inBossArena: this.inBossArena,
      onPlayerDamaged: (damage, reasonAr, knockDir) => {
        if (!this.inBossArena && !this.inSecondBossWorld) {
          this.applyPlayerDamage(damage, reasonAr);
          this.playerVel.x += knockDir.x * 3.8;
          this.playerVel.z += knockDir.z * 3.8;
        }
      },
      onFloatingDamage: (pos, damage, labelAr, kind) => {
        this.emitProjectedDamage(pos, damage, labelAr, kind);
      },
      onGrantBossReward: (_bossId: WarBossId, coins: number, weaponId: string, nameAr: string) => {
        const grantedCoins = this.grantEarnedCoins(coins);
        const tpl = ITEM_CATALOG[weaponId];
        let collectedCount = 0;
        if (tpl && !this.inventory.some((i) => i.id === tpl.id)) {
          const added = this.addItemToInventory(tpl, 1);
          this.callbacks.onItemCollected(added, 1);
          collectedCount += 1;
        }
        this.grantXp(260);
        this.recordDailyMetric('defeat_bosses', 1);
        if (collectedCount > 0) this.recordDailyMetric('collect_resources', collectedCount);
        this.evaluatePlayerRankPromotions(true);
        this.callbacks.onToast(
          `هزمت ${nameAr}! +${grantedCoins.toLocaleString('en-US')} عملة وسلاح أسطوري!`,
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onApplyDefeatPenalty: (wave) => {
        const coinsLost = this.hasInfiniteCoins()
          ? 0
          : Math.min(
              Math.max(0, this.coins),
              Math.round(Math.max(0, this.coins) * (wave === 2 ? 0.3 : 0.22)),
            );
        const shardsLost = IS_DEVELOPER_TEST_MODE
          ? 0
          : Math.min(
              this.shadowShards,
              Math.round(this.shadowShards * (wave === 2 ? 0.25 : 0.18)),
            );
        if (!this.hasInfiniteCoins()) {
          this.coins = Math.max(0, this.coins - coinsLost);
        }
        if (!IS_DEVELOPER_TEST_MODE) {
          this.shadowShards = Math.max(0, this.shadowShards - shardsLost);
        }
        this.audio.playPenaltyWarning();
        this.callbacks.onProgressChanged(true);
        this.emitHud();
        return { coinsLost, shardsLost };
      },
      onGrantWarVictoryBonus: (_wave, coins, shards) => {
        const grantedCoins = this.grantEarnedCoins(coins);
        this.shadowShards += shards;
        this.grantXp(500);
        this.recordDailyMetric('complete_defense', 1);
        this.audio.playUpgradeSuccess();
        this.callbacks.onToast(
          `نصر المملكة! +${grantedCoins.toLocaleString('en-US')} عملة و+${shards} شظايا ظلال`,
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onGrantLevel5VictoryReward: (xp, coins, weaponId) => {
        const grantedCoins = this.grantEarnedCoins(coins);
        const tpl = ITEM_CATALOG[weaponId] ?? ODO_SWORD_ITEM;
        let collectedCount = 0;
        if (tpl && !this.inventory.some((i) => i.id === tpl.id)) {
          const added = this.addItemToInventory(tpl, 1);
          this.callbacks.onItemCollected(added, 1);
          collectedCount += 1;
        }
        const effectiveXp = this.xpBoost2xRemainingSec > 0 ? xp * 2 : xp;
        this.grantXp(xp);
        this.recordDailyMetric('complete_defense', 1);
        if (collectedCount > 0) this.recordDailyMetric('collect_resources', collectedCount);
        this.evaluatePlayerRankPromotions(true);
        this.audio.playUpgradeSuccess();
        this.callbacks.onToast(
          `نصر المملكة الأسطوري! +${effectiveXp.toLocaleString('en-US')} XP · +${grantedCoins.toLocaleString('en-US')} عملة · ${tpl.nameAr}!`,
        );
        this.triggerVoidSwordShopNotificationOnce();
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      getPlayerShadowTargets: () => this.shadows.getActiveShadowTargetPositions(),
      getDefenseGuardTargets: () => this.defense.getWallGuardPositions(),
      onExtractBossShadow: (bossId, success, chancePct, nameAr) => {
        if (success) {
          const extracted = this.shadows.addExtractedWarBossShadow(bossId, this.playerPos);
          if (extracted) {
            this.syncExtractedShadowToInventory(extracted);
            if (extracted.rank === 'S') {
              this.recordDailyMetric('extract_shadow_s', 1);
            } else if (extracted.rank === 'K+') {
              this.recordDailyMetric('extract_shadow_k_plus', 1);
            }
          }
          this.evaluatePlayerRankPromotions(true);
          this.audio.playShadowExtractSuccess(true);
          this.callbacks.onToast(
            `نجح استخراج ظل ${nameAr} بنسبة ${chancePct}% وإضافته إلى الحقيبة وقائمة الظلال!`,
          );
        } else {
          this.audio.playShadowExtractFail();
          this.callbacks.onToast(
            `فشل استخراج ظل ${nameAr} (${chancePct}%) — انتهت المحاولة الوحيدة`,
          );
        }
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onMonsterDefeated: () => this.recordDailyMetric('kill_monsters', 1),
      onWarHornSound: () => this.audio.playWarHorn(),
      onDistantArmyAmbience: () => this.audio.playDistantWarArmyAmbience(),
      onBossSkillSound: (bossId) => {
        this.audio.playSpecialAbility(
          bossId === 'war-boss-destruction'
            ? 'seismic-lava-smash'
            : bossId === 'war-boss-hunter'
              ? 'crimson-blood-slash'
              : 'abyssal-void-cleave',
        );
      },
      onCommanderSkillSound: () => this.audio.playCommanderWarCry(),
      onRebuildSound: () => this.audio.playWarRebuild(),
      onAbsorbStructureDamage: (rawLoss) => this.defense.absorbKingdomDamage(rawLoss),
      onToast: (msgAr) => this.callbacks.onToast(msgAr),
      onStateDirty: () => {
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
    };

    this.randomGateCallbacks = {
      physics: this.physics,
      combatVfx: this.combatVfx,
      playerPos: this.playerPos,
      inBossWorld: false,
      inRandomGateWorld: false,
      onPlayerDamaged: (damage, reasonAr, knockDir) => {
        if (this.inRandomGateWorld && !this.inBossArena && !this.inSecondBossWorld) {
          this.applyPlayerDamage(damage, reasonAr);
          this.playerVel.x += knockDir.x * 3.5;
          this.playerVel.z += knockDir.z * 3.5;
        }
      },
      onFloatingDamage: (pos, damage, labelAr, kind) => {
        this.emitProjectedDamage(pos, damage, labelAr, kind);
      },
      onGateSpawned: (_difficulty, titleAr, locationNameAr) => {
        this.audio.playWarHorn();
        this.syncZoneVisibility(true);
        this.pointLightManager?.refreshRegistry();
        this.callbacks.onGateAppeared?.(`ظهرت ${titleAr} في ${locationNameAr}!`);
        this.callbacks.onToast(
          `ظهرت ${titleAr} في ${locationNameAr}! اقترب للدخول (تبقى مفتوحة 5 دقائق).`,
        );
        this.emitHud();
      },
      onGateExpired: (difficulty, locationNameAr) => {
        if (this.inGojoVoidDomain) {
          this.exitGojoVoidDomain('teleport');
        }
        if (this.inRandomGateWorld) {
          this.exitRandomGateWorld(false, 'expired');
        } else {
          this.syncZoneVisibility(true);
          this.callbacks.onToast(
            `أُغلقت بوابة الصدع (${difficulty}) في ${locationNameAr} وانتهى الوقت.`,
          );
          this.emitHud();
        }
      },
      onGateCleared: (reward) => {
        let totalCoins = reward.coins;
        let totalShards = reward.shards;
        let itemNote = '';
        if (reward.equipmentItemId) {
          const tpl = ITEM_CATALOG[reward.equipmentItemId];
          if (tpl) {
            const isStackable = tpl.category === 'food' || tpl.category === 'material';
            const alreadyOwned = this.inventory.some((i) => i.id === tpl.id);
            if (isStackable || !alreadyOwned) {
              const added = this.addItemToInventory(tpl, 1);
              this.callbacks.onItemCollected(added, 1);
              itemNote = ` · معدات نادرة: ${tpl.nameAr}!`;
            } else {
              totalCoins += reward.duplicateFallbackCoins;
              totalShards += reward.duplicateFallbackShards;
              itemNote = ` · تعويض تكرار (+${reward.duplicateFallbackCoins.toLocaleString('en-US')} د.س و+${reward.duplicateFallbackShards} شظية)`;
            }
          }
        }
        const grantedCoins = this.grantEarnedCoins(totalCoins);
        this.shadowShards += totalShards;
        const effectiveGateXp = this.xpBoost2xRemainingSec > 0 ? reward.xp * 2 : reward.xp;
        this.grantXp(reward.xp);
        this.unlockedAchievements.add('ach-random-gate');
        this.recordDailyMetric('complete_gates', 1);
        this.recordDailyMetric('collect_resources', reward.equipmentItemId ? 2 : 1);
        this.evaluatePlayerRankPromotions(true);
        this.audio.playUpgradeSuccess();
        this.callbacks.onToast(
          `تم تطهير بوابة رتبة ${reward.difficulty}! +${grantedCoins.toLocaleString('en-US')} د.س · +${effectiveGateXp.toLocaleString('en-US')} XP · +${totalShards} شظية ظل${itemNote}`,
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onGateClearedExit: () => {
        if (this.inRandomGateWorld) {
          this.exitRandomGateWorld(true, 'cleared');
        }
      },
      onMonsterDefeated: () => this.recordDailyMetric('kill_monsters', 1),
      getPlayerShadowTargets: () => this.shadows.getActiveShadowTargetPositions(),
      onStateDirty: () => {
        this.callbacks.onProgressChanged();
        this.emitHud();
      },
    };

    this.audio.preloadBossRoar();
    this.audio.preloadBossTransformationAudio();
    this.audio.preloadFoundingBattleMusic();
    this.audio.preloadSecondBossMusic();

    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
      0,
    );
    this.applyQualityAndSize();

    this.pointLightManager = new SmartPointLightManager(this.scene);
    this.pointLightManager.refreshRegistry();
    this.syncZoneVisibility(true);
    this.pointLightManager.applyBeforeRender(this.camera.position, 6, true, this.camera);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildTrainingBrazier(): void {
    this.brazierGroup.position.copy(this.brazierPos);
    const bowlGeo = new THREE.CylinderGeometry(0.46, 0.3, 0.24, 12);
    this.brazierGeos.push(bowlGeo);
    const bowl = new THREE.Mesh(bowlGeo, this.materials.wroughtIron);
    bowl.position.y = 0.12;
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    this.brazierGroup.add(bowl);

    const emberGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10);
    this.brazierGeos.push(emberGeo);
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xb83814,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.5,
      roughness: 0.75,
    });
    this.brazierMats.push(emberMat);
    const embers = new THREE.Mesh(emberGeo, emberMat);
    embers.position.y = 0.23;
    this.brazierGroup.add(embers);
  }

  private syncZoneVisibility(force = false): void {
    const onSurface =
      !this.inGojoVoidDomain &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inItachiArena;
    const ccDetailVisible = !onSurface
      ? false
      : this.inCityConquest ||
        this.camera.position.z >= 46 ||
        this.playerPos.z >= 46 ||
        Math.hypot(this.camera.position.x, this.camera.position.z - 196) <= 156;
    const mbVisible =
      onSurface &&
      (this.militaryBase.isPointInsideBase(this.playerPos.x, this.playerPos.z) ||
        Math.min(
          Math.hypot(this.playerPos.x - 42, this.playerPos.z - 93),
          Math.hypot(this.camera.position.x - 42, this.camera.position.z - 93),
        ) <= 84);
    const hasRandomGate = this.randomGates?.isGateActive?.() ?? false;
    const voidKind = this.inGojoVoidDomain ? (this.gojoVoidDomainState?.targetKind ?? '') : '';
    const visKey = `${onSurface ? 1 : 0}|${this.inGojoVoidDomain ? 1 : 0}|${voidKind}|${this.inCityConquest ? 1 : 0}|${ccDetailVisible ? 1 : 0}|${mbVisible ? 1 : 0}|${this.inBossArena ? 1 : 0}|${this.inSecondBossWorld ? 1 : 0}|${this.darknessKing?.status ?? ''}|${this.inRandomGateWorld ? 1 : 0}|${hasRandomGate ? 1 : 0}|${this.inAstralDimension ? 1 : 0}|${this.inRagnaArena ? 1 : 0}|${this.inMuzanTunnel ? 1 : 0}|${this.inKPlusGateArena ? 1 : 0}|${this.inItachiArena ? 1 : 0}|${this.itachiArena?.isUnlocked() ? 1 : 0}`;
    if (!force && visKey === this.lastZoneVisKey) {
      return;
    }
    this.lastZoneVisKey = visKey;

    this.gojoVoidArena?.setZoneVisibility(this.inGojoVoidDomain);
    if (this.city?.root) this.city.root.visible = onSurface;
    if (this.buildings?.root) this.buildings.root.visible = onSurface;
    if (this.playerHouses?.root) this.playerHouses.root.visible = onSurface;
    if (this.npcs?.root) this.npcs.root.visible = onSurface;
    if (this.starterChest?.root) this.starterChest.root.visible = onSurface;
    if (this.arsenalChest?.root) this.arsenalChest.root.visible = onSurface;
    if (this.preBossChest?.root) this.preBossChest.root.visible = onSurface;
    if (this.trainingDummy?.root) this.trainingDummy.root.visible = onSurface;
    this.brazierGroup.visible = onSurface;
    if (this.customMap?.root) this.customMap.root.visible = onSurface;
    if (this.war?.root) this.war.root.visible = onSurface;
    if (this.defense?.root) this.defense.root.visible = onSurface;
    if (this.firstGuardian?.root) {
      this.firstGuardian.root.visible =
        (this.inBossArena && !this.inGojoVoidDomain) ||
        (this.inGojoVoidDomain && voidKind === 'boss');
    }
    if (this.darknessKing?.group) {
      this.darknessKing.group.visible =
        (this.inSecondBossWorld && !this.inGojoVoidDomain && this.darknessKing.status !== 'dormant') ||
        (this.inGojoVoidDomain && (voidKind === 'darkness_boss' || voidKind === 'darkness_minion'));
    }
    if (this.giantInvasion?.root) {
      this.giantInvasion.root.visible = this.inBossArena && !this.inGojoVoidDomain;
    }
    this.bossArena?.setZoneVisibility(
      this.inBossArena && !this.inGojoVoidDomain,
      this.inGojoVoidDomain ||
        this.inSecondBossWorld ||
        this.inAstralDimension ||
        this.inRagnaArena ||
        this.inMuzanTunnel ||
        this.inKPlusGateArena ||
        this.inItachiArena,
    );
    this.secondBossGate?.setArenaVisible(this.inSecondBossWorld && !this.inGojoVoidDomain, onSurface);
    this.sasukeBoss?.setVisible(onSurface);
    this.elementalBoss?.setVisible(onSurface);
    this.gojoBoss?.setVisible(onSurface);
    this.astralPortalArena?.setZoneVisibility(this.inAstralDimension && !this.inGojoVoidDomain, onSurface);
    this.astralTitan?.setZoneVisibility(this.inAstralDimension && !this.inGojoVoidDomain, onSurface);
    this.ragnaArena?.setZoneVisibility(this.inRagnaArena && !this.inGojoVoidDomain, onSurface);
    this.ragnaBoss?.setArenaActive(this.inRagnaArena && !this.inGojoVoidDomain);
    this.muzanTunnelArena?.setZoneVisibility(this.inMuzanTunnel && !this.inGojoVoidDomain, onSurface);
    this.muzanGuard?.setVisible(this.inMuzanTunnel && !this.inGojoVoidDomain);
    this.kPlusGateArena?.setZoneVisibility(this.inKPlusGateArena && !this.inGojoVoidDomain);
    this.itachiArena?.setZoneVisibility(this.inItachiArena && !this.inGojoVoidDomain, onSurface);
    this.itachiBoss?.setArenaActive(
      (this.inItachiArena && !this.inGojoVoidDomain) ||
        (this.inGojoVoidDomain && voidKind === 'itachi_boss'),
    );
    this.randomGates?.setZoneVisibility(
      onSurface && !this.inCityConquest,
      this.inRandomGateWorld && !this.inGojoVoidDomain,
    );
    this.cityConquest?.setZoneVisibility(
      this.inCityConquest && !this.inGojoVoidDomain,
      onSurface,
      ccDetailVisible,
    );
    if (this.militaryBase?.root) this.militaryBase.root.visible = mbVisible;
    if (this.militaryBase?.companionRoot) this.militaryBase.companionRoot.visible = !this.inGojoVoidDomain;
    if (this.tojiInvasion?.root) {
      this.tojiInvasion.root.visible = onSurface && !this.inCityConquest;
    }
    if (this.citadel?.root) {
      this.citadel.root.visible = onSurface && !this.inCityConquest;
    }
  }

  public subscribePerfTelemetry(listener: (snap: PerfTelemetrySnapshot) => void): () => void {
    this.perfListeners.add(listener);
    listener(this.perfController.getSnapshot(this.renderer));
    return () => {
      this.perfListeners.delete(listener);
    };
  }

  public getPerfTelemetry(): PerfTelemetrySnapshot {
    return this.perfController.getSnapshot(this.renderer);
  }

  private applyQualityAndSize(forceSize = false): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const profile: QualityProfileConfig = this.perfController.getProfile();
    const targetDpr = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, profile.maxDpr);

    if (forceSize || Math.abs(this.appliedPixelRatio - targetDpr) > 0.01) {
      this.appliedPixelRatio = targetDpr;
      this.renderer.setPixelRatio(targetDpr);
      this.appliedCssW = 0; // force setSize refresh when pixel ratio changed
    }
    if (forceSize || this.appliedCssW !== w || this.appliedCssH !== h) {
      this.appliedCssW = w;
      this.appliedCssH = h;
      this.renderer.setSize(w, h, false);
      if (this.camera) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
      }
    }

    this.currentLightDistanceScale = profile.lightDistanceScale;
    this.currentCullDistanceScale = profile.cullDistanceScale;
    this.shadowCadence = this.isSoftwareGl ? 3 : profile.shadowCadence;
    if (!this.renderer.shadowMap.enabled || this.shadowCadence <= 1) {
      this.renderer.shadowMap.autoUpdate = true;
    } else {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.atmosphere?.setShadowQuality(profile.shadowMapSize, this.isSoftwareGl);
    this.atmosphere?.setShadowCoverage(profile.shadowCoverage);
    this.atmosphere?.setParticleScale(profile.particleScale);
    this.atmosphere?.setCloudDetail(profile.cloudDetail);
    this.combatVfx?.setParticleScale(profile.particleScale);
    this.secondBossGate?.setDetailScale(profile.particleScale, Math.min(this.maxGpuAnisotropy, profile.anisoCap));
    this.textures?.setAnisotropy(Math.min(this.maxGpuAnisotropy, profile.anisoCap));
    this.materials?.setQualityProfile(profile, this.maxGpuAnisotropy);
    this.character?.setLowPowerLights(profile.lowPowerLights);
    this.randomGates?.setLowPowerLights(profile.lowPowerLights);
    this.buildings?.setLowPowerLights(profile.lowPowerLights);
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.perfController.setPresetAndAdaptive(next.graphicsQuality, next.adaptiveQuality);
    this.camera.fov = next.fov;
    this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.shadowsEnabled;
    this.applyQualityAndSize(true);
    const derivedTod = this.rawCityLife.getDerivedTimeOfDay();
    if (this.mode === 'intro') {
      this.atmosphere.applyCinematicNightLighting(
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inGojoVoidDomain) {
      this.atmosphere.setGojoVoidDomainMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inAstralDimension) {
      this.applyAstralDimensionAtmosphere(next.shadowsEnabled);
    } else if (this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena || this.inSecondBossWorld) {
      this.atmosphere.setSecondBossWorldMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
      if (this.inItachiArena) {
        this.scene.background = _itachiBgColor;
        this.setSceneFogExp2(0x160409, 0.0042);
      } else if (this.inRagnaArena || this.inKPlusGateArena) {
        this.scene.background = _ragnaBgColor;
        this.setSceneFogExp2(this.inKPlusGateArena ? 0x18040c : 0x16050c, this.inKPlusGateArena ? 0.0044 : 0.004);
      } else if (this.inMuzanTunnel) {
        this.scene.background = _muzanBgColor;
        this.setSceneFogExp2(0x13040a, 0.0052);
      }
    } else if (this.inBossArena) {
      this.atmosphere.setUndergroundArenaMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inRandomGateWorld) {
      this.atmosphere.setRandomGateWorldMode(
        true,
        this.randomGates.getActiveDifficultyColorHex(),
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else {
      this.atmosphere.applyContinuousDayNight(
        this.rawCityLife.getClockHour(),
        this.scene,
        this.renderer,
        this.materials,
        next.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    this.audio.setVolumes(next.masterVolume, next.ambientVolume);
  }

  public applyCustomMapData(data: CustomMapData | null): void {
    this.customMap.applyMapData(data);
    if (!this.inGojoVoidDomain && !this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena) {
      this.atmosphere.applyContinuousDayNight(
        this.rawCityLife.getClockHour(),
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    this.emitHud();
  }

  public getPlayerCoordinates(): { x: number; y: number; z: number; yaw: number } {
    return {
      x: Number(this.playerPos.x.toFixed(1)),
      y: Number(this.playerPos.y.toFixed(1)),
      z: Number(this.playerPos.z.toFixed(1)),
      yaw: Number(this.playerRotY.toFixed(2)),
    };
  }

  public setMode(mode: 'menu' | 'playing' | 'paused' | 'intro'): void {
    const prevMode = this.mode;
    if (prevMode === 'intro' && mode !== 'intro') {
      this.cleanupIntroVisualState();
    }
    this.mode = mode;
    this.hasLastPointer = false;
    this.renderer.domElement.style.cursor = mode === 'playing' ? 'none' : '';
    if (prevMode === 'menu' && mode !== 'menu') {
      this.applyQualityAndSize();
    }
    if (mode === 'menu') {
      if (this.inGojoVoidDomain) {
        this.exitGojoVoidDomain('teleport');
      }
      if (this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.autoUpdate = false;
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.shadows.cancelFoundingSummonCinematic();
      this.audio.stopFoundingSummonAudio();
      this.audio.stopFoundingBattleMusic();
      this.audio.stopBossTransformationAudio();
      this.audio.stopAllDarknessVoices(0.2);
      this.audio.stopSecondBossMusic(true);
      this.audio.stopAstralTitanMusic(true);
      this.audio.stopGojoUnlimitedVoidSound();
    } else if (mode === 'intro') {
      if (this.inGojoVoidDomain) {
        this.exitGojoVoidDomain('teleport');
      }
      this.shadows.cancelFoundingSummonCinematic();
      this.audio.stopFoundingSummonAudio();
      this.audio.stopFoundingBattleMusic();
      this.audio.stopBossTransformationAudio();
      this.audio.stopSecondBossMusic(true);
      this.audio.stopAstralTitanMusic(true);
      this.audio.stopGojoUnlimitedVoidSound();
    } else {
      this.audio.setFoundingBattleMusicPaused(mode !== 'playing');
      this.audio.setSecondBossMusicPaused(mode !== 'playing');
      this.audio.setAstralTitanMusicPaused(mode !== 'playing');
    }
    if (mode === 'playing') {
      this.requestPointerLock();
    } else {
      this.keys.clear();
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.virtualSprint = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
  }

  private cleanupIntroVisualState(forMenu = false): void {
    this.introDirector.stop(this.character, this.equipped);
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.audio.stopIntroCinematicAudio();
    if (forMenu) {
      if (this.inGojoVoidDomain) {
        this.exitGojoVoidDomain('teleport');
      }
      if (this.inBossArena) {
        this.inBossArena = false;
        this.bossArena.setGateLocked(false);
        this.firstGuardian.resetToDormant();
        this.giantInvasion.reset(this.bossArena);
      }
      if (this.inSecondBossWorld) {
        this.inSecondBossWorld = false;
        this.secondBossGate.resetGateActivation();
      }
      if (this.inRandomGateWorld) {
        this.inRandomGateWorld = false;
        this.playerPos.copy(this.randomGateReturnPos);
        this.playerRotY = this.randomGateReturnRotY;
      }
      if (this.inItachiArena) {
        this.inItachiArena = false;
        this.inItachiBossUpdate = false;
        this.pendingItachiDeathRespawn = false;
        this.itachiDefeatLock = false;
        this.playerSlowTimer = 0;
        this.playerSlowMult = 1;
        this.itachiBoss.setArenaActive(false);
        this.audio.stopSecondBossMusic(true);
        this.playerPos.copy(ITACHI_SURFACE_RETURN_POS);
      }
      if (this.inAstralDimension) {
        this.inAstralDimension = false;
        this.audio.stopAstralTitanMusic(true);
        this.playerPos.copy(ASTRAL_CITY_RETURN_SPAWN);
        if (this.astralTitanDefeated) {
          this.respawnAstralTitanInCity(true);
        }
        this.currentCamPos.set(
          this.playerPos.x,
          this.playerPos.y + 2.9,
          this.playerPos.z + 5.6,
        );
        this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
        this.camera.position.copy(this.currentCamPos);
        this.camera.lookAt(this.currentLookAt);
      }
      this.physics.resetCityBounds();
    }
    this.restoreCurrentAtmosphere();
    this.syncZoneVisibility();
    this.callbacks.onIntroFrame?.({
      active: false,
      elapsed: 0,
      duration: INTRO_TOTAL_DURATION,
      progress: 0,
      scene: 1,
      sceneTitleAr: INTRO_SCENE_META[1].titleAr,
      sceneTitleEn: INTRO_SCENE_META[1].titleEn,
      subtitleAr: '',
      subtitleEn: '',
      subtitleOpacity: 0,
      subtitleOffsetPx: 0,
      fadeOpacity: 0,
      flashOpacity: 0,
      flashColor: '#e0f7ff',
      titleRevealProgress: 0,
      animeSpeedLines: false,
      audioSuspended: false,
    });
  }

  private setSceneFogExp2(colorHex: number, density: number): void {
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(colorHex);
      this.scene.fog.density = density;
    } else {
      this.scene.fog = new THREE.FogExp2(colorHex, density);
    }
  }

  private restoreCurrentAtmosphere(): void {
    const derivedTod = this.rawCityLife.getDerivedTimeOfDay();
    if (this.inGojoVoidDomain) {
      this.atmosphere.setGojoVoidDomainMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inAstralDimension) {
      this.applyAstralDimensionAtmosphere(this.settings.shadowsEnabled);
    } else if (this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena) {
      this.atmosphere.setSecondBossWorldMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
      if (this.inItachiArena) {
        this.scene.background = _itachiBgColor;
        this.setSceneFogExp2(0x160409, 0.0042);
      } else if (this.inKPlusGateArena) {
        this.scene.background = _ragnaBgColor;
        this.setSceneFogExp2(0x18040c, 0.0044);
      } else if (this.inMuzanTunnel) {
        this.scene.background = _muzanBgColor;
        this.setSceneFogExp2(0x13040a, 0.0052);
      } else {
        this.scene.background = _ragnaBgColor;
        this.setSceneFogExp2(0x16050c, 0.004);
      }
    } else if (this.inSecondBossWorld) {
      this.atmosphere.setSecondBossWorldMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inBossArena) {
      this.atmosphere.setUndergroundArenaMode(
        true,
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else if (this.inRandomGateWorld) {
      this.atmosphere.setRandomGateWorldMode(
        true,
        this.randomGates.getActiveDifficultyColorHex(),
        derivedTod,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    } else {
      this.atmosphere.applyContinuousDayNight(
        this.rawCityLife.getClockHour(),
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
  }

  public startIntroCinematic(startAtSec = 0): void {
    this.setMode('intro');
    // Ensure surface city landmarks/buildings are visible regardless of prior arena state
    this.city.root.visible = true;
    this.buildings.root.visible = true;
    this.war.root.visible = false;
    this.defense.root.visible = false;
    this.bossArena.setZoneVisibility(false, false);
    this.secondBossGate.setArenaVisible(false, true);
    this.firstGuardian.root.visible = false;
    this.darknessKing.group.visible = false;
    this.giantInvasion.root.visible = false;
    this.sasukeBoss.setVisible(false);
    this.elementalBoss.setVisible(false);
    this.gojoBoss.setVisible(false);
    this.astralPortalArena.setZoneVisibility(false, false);
    this.astralTitan.setZoneVisibility(false, false);
    this.muzanTunnelArena.setZoneVisibility(false, false);
    this.muzanGuard.setVisible(false);
    this.kPlusGateArena.setZoneVisibility(false);
    this.itachiArena.setZoneVisibility(false, false);
    this.itachiBoss.setArenaActive(false);

    this.introHudAccum = 1;
    this.introLastSubtitleAr = '';
    this.introLastScene = 0;
    this.introDirector.start(this.character, this.combatVfx, startAtSec);
    this.atmosphere.applyCinematicNightLighting(
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
      0.05,
    );
    this.audio.startIntroCinematicAudio(startAtSec);
    this.callbacks.onIntroFrame?.({
      active: true,
      elapsed: startAtSec,
      duration: INTRO_TOTAL_DURATION,
      progress: startAtSec / INTRO_TOTAL_DURATION,
      scene: 1,
      sceneTitleAr: INTRO_SCENE_META[1].titleAr,
      sceneTitleEn: INTRO_SCENE_META[1].titleEn,
      subtitleAr: '',
      subtitleEn: '',
      subtitleOpacity: 0,
      subtitleOffsetPx: 10,
      fadeOpacity: 1,
      flashOpacity: 0,
      flashColor: '#e0f7ff',
      titleRevealProgress: 0,
      animeSpeedLines: false,
      audioSuspended: this.audio.isIntroAudioSuspended(),
    });
  }

  public stopIntroCinematic(transitionToMenu = true): void {
    if (this.mode !== 'intro') {
      this.cleanupIntroVisualState(transitionToMenu);
      if (transitionToMenu) {
        this.setMode('menu');
      }
      return;
    }
    this.cleanupIntroVisualState(transitionToMenu);
    this.mode = transitionToMenu ? 'menu' : 'paused';
    this.renderer.domElement.style.cursor = '';
  }

  public loadSave(save: SaveData): void {
    if (this.inGojoVoidDomain) {
      this.exitGojoVoidDomain('teleport');
    }
    this.playerInfinityActiveTimer = 0;
    this.playerInfinityCooldownTimer = 0;
    this.playerInfinityPulseAccum = 0;
    this.unlimitedVoidOverlayTimer = 0;
    this.unlimitedVoidOverlayState = null;
    this.character.setPlayerInfinityActive(false);
    this.audio.stopGojoUnlimitedVoidSound();
    this.audio.stopFoundingBattleMusic();
    this.audio.stopBossTransformationAudio();
    this.audio.stopSecondBossMusic(true);
    this.bossArena.setEnragedAtmosphere(false);
    // Always exit boss / random gate arenas cleanly on save load so player isn't trapped in a stale dimension state
    const derivedTodOnLoad = this.rawCityLife.getDerivedTimeOfDay();
    if (this.inRandomGateWorld) {
      this.inRandomGateWorld = false;
      this.physics.resetCityBounds();
      this.atmosphere.setRandomGateWorldMode(
        false,
        0x9333ea,
        derivedTodOnLoad,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    this.inCityConquest = false;
    if (this.inSecondBossWorld) {
      this.inSecondBossWorld = false;
      this.secondBossGate.setArenaVisible(false);
      this.secondBossGate.resetGateActivation();
      this.physics.resetCityBounds();
      this.atmosphere.setSecondBossWorldMode(
        false,
        derivedTodOnLoad,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    if (this.inAstralDimension) {
      this.inAstralDimension = false;
      this.audio.stopAstralTitanMusic(true);
      this.physics.resetCityBounds();
      this.atmosphere.setSecondBossWorldMode(
        false,
        derivedTodOnLoad,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    if (this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena) {
      this.inRagnaArena = false;
      this.ragnaAmbushPhase = 'idle';
      this.ragnaAmbushTimer = 0;
      this.ragnaAmbushKickApplied = false;
      this.ragnaDefeatLock = false;
      this.ragnaBoss.setArenaActive(false);
      this.inMuzanTunnel = false;
      this.inKPlusGateArena = false;
      this.inItachiArena = false;
      this.inItachiBossUpdate = false;
      this.pendingItachiDeathRespawn = false;
      this.muzanDefeatLock = false;
      this.kPlusDefeatLock = false;
      this.itachiDefeatLock = false;
      this.playerSlowTimer = 0;
      this.playerSlowMult = 1;
      this.muzanGuard.resetToDormant();
      this.muzanTunnelArena.resetForTunnelEntry();
      this.itachiBoss.resetForRetry();
      this.itachiBoss.setArenaActive(false);
      this.audio.stopSecondBossMusic(true);
      this.physics.resetCityBounds();
      this.atmosphere.setSecondBossWorldMode(
        false,
        derivedTodOnLoad,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    if (this.inBossArena) {
      this.inBossArena = false;
      this.audio.stopBossRoar();
      this.audio.stopBossTransformationAudio();
      this.audio.stopFoundingBattleMusic();
      this.bossArena.setGateLocked(false);
      this.firstGuardian.resetToDormant();
      this.giantInvasion.reset(this.bossArena);
      this.giantInvasionTriggeredForRun = false;
      this.foundingShadowExtractedForRun = false;
      this.encounterCompletedForRun = false;
      this.giantInvasionSinkProgress = 0;
      this.physics.resetCityBounds();
      this.atmosphere.setUndergroundArenaMode(
        false,
        derivedTodOnLoad,
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
    }
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.syncZoneVisibility();

    const bounds = this.physics.getPlayBounds();
    const rawPos = save.playerPosition.y < -20 ? SURFACE_RETURN_SPAWN : save.playerPosition;
    const clampedX = THREE.MathUtils.clamp(rawPos.x, bounds.minX + 2, bounds.maxX - 2);
    const clampedZ = THREE.MathUtils.clamp(rawPos.z, bounds.minZ + 2, bounds.maxZ - 2);
    const groundAtSave = this.physics.getGroundAt(clampedX, clampedZ, rawPos.y + 3);
    const loadedY =
      clampedX !== rawPos.x || clampedZ !== rawPos.z
        ? groundAtSave.height
        : rawPos.y;
    this.playerPos.set(clampedX, loadedY, clampedZ);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.inCityConquest = this.cityConquest.isPointInsideCity(this.playerPos);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = save.playerRotationY;
    this.cameraYaw = save.cameraYaw;
    this.cameraPitch = THREE.MathUtils.clamp(save.cameraPitch, -0.25, 1.1);
    this.discoveredIds = new Set(save.discoveredLandmarks);
    this.hudLandmarksDirty = true;
    this.playTimeSeconds = save.playTimeSeconds;
    this.dailyMissionsState = normalizeDailyMissionsState(save.dailyMissions, save.playerId);
    this.dailyActivePlayAccum = this.dailyMissionsState.activePlaySeconds;
    this.dailyCycleCheckAccum = 0;
    this.lastActiveGameplayInputAtMs = 0;
    this.baseMaxHp = save.maxHp || 100;
    this.coins = typeof save.coins === 'number' && Number.isFinite(save.coins) ? save.coins : 120;
    this.shadowShards =
      typeof save.shadowShards === 'number' && Number.isFinite(save.shadowShards)
        ? Math.max(0, Math.floor(save.shadowShards))
        : 0;
    this.xp = IS_DEVELOPER_TEST_MODE
      ? 0
      : typeof save.xp === 'number' && Number.isFinite(save.xp)
        ? save.xp
        : 0;
    this.level = IS_DEVELOPER_TEST_MODE
      ? DEV_TEST_EFFECTIVE_LEVEL
      : typeof save.level === 'number' && save.level >= 1
        ? save.level
        : 1;
    if (
      !IS_DEVELOPER_TEST_MODE &&
      (TEMPORARY_ALL_PLAYERS_LEVEL_35 || this.isOwnerAccount || this.isDeveloperAccount) &&
      this.level < 35
    ) {
      this.level = 35;
    }
    this.firstGuardianDefeated = Boolean(save.firstGuardianDefeated);
    this.guardianClearCount = typeof save.guardianClearCount === 'number' ? save.guardianClearCount : 0;
    this.secondBossDefeated = Boolean(save.secondBossDefeated);
    this.darknessKingClearCount =
      typeof save.darknessKingClearCount === 'number' ? save.darknessKingClearCount : 0;
    this.darknessKingIntroSeen = Boolean(save.darknessKingIntroSeen);
    this.sasukeClearCount =
      typeof save.sasukeClearCount === 'number' && Number.isFinite(save.sasukeClearCount)
        ? Math.max(0, Math.floor(save.sasukeClearCount))
        : 0;
    this.elementalClearCount =
      typeof save.elementalClearCount === 'number' && Number.isFinite(save.elementalClearCount)
        ? Math.max(0, Math.floor(save.elementalClearCount))
        : 0;
    this.gojoClearCount =
      typeof save.gojoClearCount === 'number' && Number.isFinite(save.gojoClearCount)
        ? Math.max(0, Math.floor(save.gojoClearCount))
        : 0;
    this.itachiClearCount =
      typeof save.itachiClearCount === 'number' && Number.isFinite(save.itachiClearCount)
        ? Math.max(0, Math.floor(save.itachiClearCount))
        : 0;
    this.itachiDefeatLock = false;
    this.playerSlowTimer = 0;
    this.playerSlowMult = 1;
    // Itachi portal opens automatically after defeating Gojo in KIRO CITY (no level condition)
    this.itachiArena.setUnlocked(this.gojoClearCount > 0 || IS_DEVELOPER_TEST_MODE);
    this.infinityAbilityUnlocked = Boolean(
      save.infinityAbilityUnlocked || this.gojoClearCount > 0 || IS_DEVELOPER_TEST_MODE,
    );
    const wasAstralDefeated = Boolean(save.astralTitanDefeated);
    this.astralTitanDefeated = wasAstralDefeated;
    this.astralTitanClearCount =
      typeof save.astralTitanClearCount === 'number' && Number.isFinite(save.astralTitanClearCount)
        ? Math.max(0, Math.floor(save.astralTitanClearCount))
        : 0;
    this.astralTitanRewardClaimed = Boolean(save.astralTitanRewardClaimed);
    this.astralTitanShadowExtracted = Boolean(
      save.astralTitanShadowExtracted ||
        (Array.isArray(save.shadows) &&
          save.shadows.some((s) => s.id === ASTRAL_TITAN_SHADOW_ID || s.sourceEnemyId === 'astral-titan')),
    );
    if (wasAstralDefeated) {
      // Respawn Astral Titan in the city at full HP while keeping clear history & rewards intact
      this.astralTitan.respawnInCity();
      this.astralTitanDefeated = false;
      this.astralLastSavedHp = ASTRAL_TITAN_MAX_HP;
      if (IS_DEVELOPER_TEST_MODE) {
        this.astralTitan.applySavedBattleState({
          defeated: false,
          savedHp: ASTRAL_TITAN_MAX_HP,
          portalUnlocked: true,
        });
      }
      this.astralPortalArena.setCityPortalOpen(IS_DEVELOPER_TEST_MODE, true);
      this.astralPortalArena.setDangerIntensity(0);
    } else {
      const savedAstralHp =
        typeof save.astralTitanSavedHp === 'number' && Number.isFinite(save.astralTitanSavedHp)
          ? Math.max(1, Math.min(ASTRAL_TITAN_MAX_HP, Math.floor(save.astralTitanSavedHp)))
          : ASTRAL_TITAN_MAX_HP;
      const savedAstralPortal = Boolean(
        IS_DEVELOPER_TEST_MODE || save.astralTitanPortalUnlocked || savedAstralHp <= 5_000_000,
      );
      this.astralTitan.applySavedBattleState({
        defeated: false,
        savedHp: savedAstralHp,
        portalUnlocked: savedAstralPortal,
      });
      this.astralLastSavedHp = savedAstralHp;
      this.astralPortalArena.setCityPortalOpen(savedAstralPortal, true);
      this.astralPortalArena.setDangerIntensity(savedAstralHp <= 1_000_000 ? 1.0 : 0.0);
    }
    this.ragnaClearCount =
      typeof save.ragnaClearCount === 'number' && Number.isFinite(save.ragnaClearCount)
        ? Math.max(0, Math.floor(save.ragnaClearCount))
        : 0;
    this.ragnaDefeatLock = false;
    this.ragnaAmbushPhase = 'idle';
    this.ragnaAmbushTimer = 0;
    this.ragnaAmbushKickApplied = false;
    this.muzanGuardClearCount =
      typeof save.muzanGuardClearCount === 'number' && Number.isFinite(save.muzanGuardClearCount)
        ? Math.max(0, Math.floor(save.muzanGuardClearCount))
        : 0;
    this.coinsBoost2xRemainingSec =
      typeof save.coinsBoost2xRemainingSec === 'number' && Number.isFinite(save.coinsBoost2xRemainingSec)
        ? Math.max(0, save.coinsBoost2xRemainingSec)
        : 0;
    this.xpBoost2xRemainingSec =
      typeof save.xpBoost2xRemainingSec === 'number' && Number.isFinite(save.xpBoost2xRemainingSec)
        ? Math.max(0, save.xpBoost2xRemainingSec)
        : 0;
    const normRedeem = normalizeRedeemState(save.redeemState);
    const nowMsOnLoad = Date.now();
    this.redeemedCodes = [...normRedeem.redeemedCodes];
    this.redeemHistory = [...(normRedeem.redeemHistory ?? [])];
    this.luckBoost2xRemainingSec = normRedeem.luckBoost2xRemainingSec;
    this.powerBoost50RemainingSec = normRedeem.powerBoost50RemainingSec;
    this.damageBoost25RemainingSec = normRedeem.damageBoost25RemainingSec;
    this.lifelongCoinBonusPct = normRedeem.lifelongCoinBonusPct;
    this.temporaryInfinityExpiresAtMs =
      normRedeem.temporaryInfinityExpiresAtMs > nowMsOnLoad ? normRedeem.temporaryInfinityExpiresAtMs : 0;
    this.temporaryGojoOutfitExpiresAtMs =
      normRedeem.temporaryGojoOutfitExpiresAtMs > nowMsOnLoad ? normRedeem.temporaryGojoOutfitExpiresAtMs : 0;
    this.redeemTimerHudAccum = 0;
    this.shadows.setGlobalShadowPowerMultiplier(this.powerBoost50RemainingSec > 0 ? 1.5 : 1);
    this.shadows.setLuckMultiplier(this.luckBoost2xRemainingSec > 0 ? 2 : 1);
    this.muzanDefeatLock = false;
    this.kPlusDefeatLock = false;
    this.muzanGuard.resetToDormant();
    this.muzanTunnelArena.resetForTunnelEntry();
    this.unlockedAchievements = new Set(
      Array.isArray(save.unlockedAchievements)
        ? save.unlockedAchievements
            .filter((a): a is string => typeof a === 'string' && a.length > 0 && a.length <= 128)
            .slice(0, 100)
        : [],
    );
    this.playerRankState = normalizePlayerRankState(save.playerRank);
    this.citadel.loadState(save.citadel, this.physics, this.shadows);
    this.shadows.syncExtractedCitadelSourceIds(this.citadel.getExtractedShadowSourceIds());
    this.citadel.syncRankGateLock(this.isCitadelEntryUnlocked(), this.physics);
    this.darknessRunRewardClaimed = false;
    this.claimedBossShardRewardIds = new Set(
      Array.isArray(save.claimedBossShardRewardIds)
        ? save.claimedBossShardRewardIds.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(-250)
        : [],
    );
    this.bossRewardRunSeq =
      typeof save.bossRewardRunSeq === 'number' &&
      Number.isFinite(save.bossRewardRunSeq) &&
      save.bossRewardRunSeq >= 0
        ? Math.floor(save.bossRewardRunSeq)
        : 0;
    this.activeFounderRunRewardId = null;
    this.activeDarknessRunRewardId = null;
    this.bossRewardRunSeq += 1;
    this.activeAstralRunRewardId = `astral-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.astralRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeSasukeRunId = `sasuke-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.sasukeRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeElementalRunId = `elem-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.elementalRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeGojoRunId = `gojo-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.gojoRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeMuzanRunId = `muzan-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.founderShardRewardAwardedForRun = false;
    this.sasukeBoss.resetToDormant();
    this.elementalBoss.resetToDormant();
    this.gojoBoss.resetToDormant();
    this.darknessKing.hideAndReset();
    this.darknessKing.setIntroSeen(this.darknessKingIntroSeen);
    this.audio.stopAllDarknessVoices(0.15);
    this.audio.resetDarknessEntranceSequence();
    this.audio.stopGojoInfinityAudio();
    this.shadows.clearArenaRemnants();
    this.bossGateEntryPhase = 'idle';
    this.bossGateEntryTimer = 0;
    this.secondGateTransitionPhase = 'idle';
    this.secondGateTransitionTimer = 0;
    this.secondBossGate.resetGateActivation();
    this.bossRewardGrantedForRun = false;
    this.rewardedGiantIdsForRun.clear();
    this.bossArena.setSurfaceGateOpen(false, true);

    this.resetRescueSequenceState();
    this.rescueUsedForCurrentBoss = false;
    this.abilityCooldownRemaining = 0;
    this.abilityCooldownTotal = 0;
    this.hoodieAbilityCooldownRemaining = 0;
    this.hoodieAbilityCooldownTotal = 30;
    this.playerInfinityActiveTimer = 0;
    this.playerInfinityCooldownTimer = 0;
    this.playerInfinityPulseAccum = 0;
    this.unlimitedVoidOverlayTimer = 0;
    this.unlimitedVoidOverlayState = null;
    this.playerVoidOverlayDelayTimer = 0;
    this.pendingPlayerVoidOverlayState = null;
    this.gojoInfinityCineTimer = 0;
    this.gojoInfinityCineReturnTimer = 0;
    this.character.setPlayerInfinityActive(false);
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.executionDashSfxPlayed = false;
    this.executionDashTrailTimer = 0;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;
    this.bossDefeatCinematicTimer = 0;
    this.character.resetCombatPose();

    this.inventory = Array.isArray(save.inventory)
      ? save.inventory.map((i) => normalizeSavedItem(i))
      : [];
    this.inventory = IS_DEVELOPER_TEST_MODE
      ? syncDeveloperTestCatalogInventory(this.inventory).inventory
      : this.isOwnerAccount
        ? syncOwnerCatalogInventory(this.inventory).inventory
        : syncShopCatalogInventory(this.inventory).inventory;
    const hasPermanentGojo = this.gojoClearCount > 0 || this.infinityAbilityUnlocked;
    const hasTempGojoOutfit = this.temporaryGojoOutfitExpiresAtMs > Date.now();
    if (
      (hasPermanentGojo || hasTempGojoOutfit) &&
      !this.inventory.some((i) => i.id === GOJO_OUTFIT_ID)
    ) {
      this.inventory.unshift({
        ...GOJO_OUTFIT_ITEM,
        stats: { ...GOJO_OUTFIT_ITEM.stats },
        specialAbility: GOJO_OUTFIT_ITEM.specialAbility ? { ...GOJO_OUTFIT_ITEM.specialAbility } : null,
        quantity: 1,
      });
    } else if (!hasPermanentGojo && !hasTempGojoOutfit && normRedeem.temporaryGojoOutfitExpiresAtMs > 0) {
      this.inventory = this.inventory.filter((i) => i.id !== GOJO_OUTFIT_ID);
    }
    this.hudInventoryDirty = true;
    const rawHoodieId = save.equipped?.hoodieId ?? null;
    this.equipped = {
      hoodieId:
        rawHoodieId === GOJO_OUTFIT_ID && !hasPermanentGojo && !hasTempGojoOutfit
          ? null
          : rawHoodieId,
      shirtId: save.equipped?.shirtId ?? null,
      pantsId: save.equipped?.pantsId ?? null,
      shoesId: save.equipped?.shoesId ?? null,
      swordId: save.equipped?.swordId ?? null,
      crownId: save.equipped?.crownId ?? null,
    };
    this.completedMissionIds = new Set(save.completedMissionIds ?? []);
    this.hudMissionsDirty = true;
    this.starterChest.setState(save.starterChestOpened, save.starterChestClaimed);
    this.arsenalChest.setClaimed(Boolean(save.arsenalChestClaimed));
    this.preBossChest.setState(
      Boolean(save.preBossGiftOpened),
      Boolean(save.preBossGiftClaimed),
    );
    this.syncCharacterEquipment();
    this.syncPlayerDerivedStats(false);
    this.hp = THREE.MathUtils.clamp(save.hp ?? this.maxHp, 1, this.maxHp);
    const savedMaxEnergy = typeof save.maxEnergy === 'number' && save.maxEnergy >= 50 ? save.maxEnergy : this.maxEnergy;
    this.energy = THREE.MathUtils.clamp(
      typeof save.energy === 'number' ? (save.energy / Math.max(1, savedMaxEnergy)) * this.maxEnergy : this.maxEnergy,
      0,
      this.maxEnergy,
    );

    const savedShadows = Array.isArray(save.shadows) ? save.shadows : [];
    const effectiveShadows = IS_DEVELOPER_TEST_MODE
      ? buildDeveloperTestShadows(savedShadows)
      : savedShadows;
    this.shadows.loadFromSave(
      effectiveShadows,
      Array.isArray(save.summonedShadowIds) ? save.summonedShadowIds : [],
      save.equippedShadowId ?? null,
      Boolean(save.varkonShadowFirstClearAttemptUsed),
      this.playerPos,
      this.inBossArena,
      Array.isArray(save.retiredStarterShadowIds) ? save.retiredStarterShadowIds : [],
      save.bossExtractionAttempts,
      this.level,
    );
    this.pointLightManager?.registerSubtree(this.shadows.root);
    // If Astral Titan was previously defeated without extracting the shadow yet, keep remnant available!
    if (
      wasAstralDefeated &&
      !this.astralTitanShadowExtracted &&
      !this.shadows.hasAstralTitanShadow()
    ) {
      this.shadows.spawnAstralTitanRemnant(
        new THREE.Vector3(ASTRAL_CITY_RETURN_SPAWN.x + 2.4, 0.12, ASTRAL_CITY_RETURN_SPAWN.z - 2.6),
        false,
      );
    }
    this.syncZoneVisibility();
    this.war.loadState(save.kingdomWar);
    this.defense.loadState(save.kingdomDefense, this.war.isAttackPaused());
    this.devCoinsClaimed = Boolean(save.devCoinsClaimed);
    this.voidSwordShopNotified = Boolean(save.voidSwordShopNotified);
    this.voidSwordBannerTimer = 0;

    const validOwnedHouses = Array.isArray(save.ownedHouses)
      ? save.ownedHouses.filter((id): id is HouseId => id === 'medium-house' || id === 'master-house')
      : [];
    this.ownedHouses = new Set<HouseId>(validOwnedHouses);
    if (IS_DEVELOPER_TEST_MODE) {
      this.ownedHouses.add('medium-house');
      this.ownedHouses.add('master-house');
    }
    this.activeHomeId =
      save.activeHomeId === 'master-house' && this.ownedHouses.has('master-house')
        ? 'master-house'
        : save.activeHomeId === 'medium-house' && this.ownedHouses.has('medium-house')
          ? 'medium-house'
          : 'default';
    this.masterGateGuardShadowIds = Array.isArray(save.masterGateGuardShadowIds)
      ? [
          typeof save.masterGateGuardShadowIds[0] === 'string' ? save.masterGateGuardShadowIds[0] : null,
          typeof save.masterGateGuardShadowIds[1] === 'string' ? save.masterGateGuardShadowIds[1] : null,
        ]
      : [null, null];
    this.isSittingOnSofa = false;
    this.sittingFloor = null;
    this.character.setSpecialBodyPose(null);
    this.playerHouses.setOwnershipState(Array.from(this.ownedHouses));
    this.autoFillEmptyMasterGateGuards();
    this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    this.playerHouses.syncFridgeInventory(this.inventory);

    const onSurfaceAfterLoad =
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inItachiArena;
    this.randomGates.loadState(save.randomGates);
    this.randomGates.setZoneVisibility(onSurfaceAfterLoad, this.inRandomGateWorld);
    const loadedOwnedShadows = this.shadows.getOwnedShadows();
    this.cityConquestCallbacks.ownedShadows = loadedOwnedShadows;
    this.cityConquest.loadState(save.cityConquest, loadedOwnedShadows);
    this.defense.applyWallTier(this.cityConquest.getWallTier());
    this.inCityConquest = this.cityConquest.isPointInsideCity(this.playerPos);
    this.rawCityLife.loadState(save.rawCityLife);
    this.militaryBase.loadState(save.militaryBase);
    this.militaryBase.syncShadowRigs(this.shadows.getOwnedShadows());
    this.tojiInvasion.loadState(save.tojiInvasion, this.physics);
    this.tojiLastSavedHp = this.tojiInvasion.hp;
    if (this.tojiInvasion.isFightable()) {
      this.militaryBase.activateAlarm('تحذير: غزو TOJI في المدينة والقاعدة العسكرية!', 28);
    }
    this.rawCityLastEmergencyState = false;
    this.npcs.syncPopulationDirectives(
      this.rawCityLife.update(0, Date.now(), {
        isEmergency: false,
        emergencyReasonAr: null,
        paused: true,
        citizenPositions: this.npcs.getCitizenPositionsMap(),
      }),
      this.physics,
    );
    this.lastSyncedBuildingsVer = -1;
    this.syncZoneVisibility(true);
    this.pointLightManager?.refreshRegistry();
    this.syncDerivedAchievements();
    this.evaluatePlayerRankPromotions(false);
    this.currentBossRunIsFirstClear = false;
    this.varkonShadowRemnantSpawnedForRun = false;
    this.foundingShadowExtractedForRun = false;

    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    const dist = this.cameraDistance;
    this.currentCamPos.set(
      this.playerPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * dist,
      this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * dist,
      this.playerPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * dist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.emitHud();
  }

  private syncDerivedAchievements(): void {
    if (this.starterChest.isClaimed()) {
      this.unlockedAchievements.add('ach-first-chest');
    }
    if (this.arsenalChest.isClaimed()) {
      this.unlockedAchievements.add('ach-arsenal-chest');
    }
    if (this.preBossChest.isClaimed()) {
      this.unlockedAchievements.add('ach-pre-boss-gift');
    }
    if (this.inventory.some((i) => (i.upgradeLevel ?? 0) > 0)) {
      this.unlockedAchievements.add('ach-first-upgrade');
    }
    if (this.firstGuardianDefeated || this.guardianClearCount > 0) {
      this.unlockedAchievements.add('ach-first-guardian');
    }
    if (this.secondBossDefeated || this.darknessKingClearCount > 0) {
      this.unlockedAchievements.add('ach-darkness-king');
    }
    if (this.sasukeClearCount > 0) {
      this.unlockedAchievements.add('ach-sasuke-slayer');
    }
    if (this.shadows.hasSasukeShadow()) {
      this.unlockedAchievements.add('ach-sasuke-shadow');
    }
    if (this.elementalClearCount > 0) {
      this.unlockedAchievements.add('ach-elemental-slayer');
    }
    if (this.gojoClearCount > 0 || this.infinityAbilityUnlocked) {
      this.unlockedAchievements.add('ach-gojo-slayer');
    }
    if (this.itachiClearCount > 0) {
      this.unlockedAchievements.add('ach-itachi-slayer');
    }
    if (this.ragnaClearCount > 0) {
      this.unlockedAchievements.add('ach-ragna-slayer');
    }
    if (this.muzanGuardClearCount > 0) {
      this.unlockedAchievements.add('ach-muzan-guard');
    }
    if (this.astralTitanDefeated || this.astralTitanClearCount > 0) {
      this.unlockedAchievements.add('ach-astral-titan-slayer');
    }
    if (this.astralTitanShadowExtracted || this.shadows.hasAstralTitanShadow()) {
      this.unlockedAchievements.add('ach-astral-titan-shadow');
    }
    if (this.tojiInvasion.rewardClaimed) {
      this.unlockedAchievements.add('ach-toji-invasion');
    }
    const allShadows = this.shadows.exportState().shadows ?? [];
    if (
      allShadows.some(
        (s) => s.level > 1 || getShadowRankIndex(s.rank) >= getShadowRankIndex('S'),
      )
    ) {
      this.unlockedAchievements.add('ach-first-shadow-evolved');
    }
    if (allShadows.some((s) => getShadowRankIndex(s.rank) >= getShadowRankIndex('K'))) {
      this.unlockedAchievements.add('ach-shadow-rank-k');
    }
    if (allShadows.some((s) => getShadowRankIndex(s.rank) >= getShadowRankIndex('M'))) {
      this.unlockedAchievements.add('ach-shadow-rank-m');
    }
    if (allShadows.some((s) => getShadowRankIndex(s.rank) >= getShadowRankIndex('N'))) {
      this.unlockedAchievements.add('ach-shadow-rank-n');
    }
    if (allShadows.some((s) => getShadowRankIndex(s.rank) >= getShadowRankIndex('T'))) {
      this.unlockedAchievements.add('ach-shadow-rank-t');
    }
    if (allShadows.length >= 5) {
      this.unlockedAchievements.add('ach-shadow-army-5');
    }
    if (allShadows.length >= 10) {
      this.unlockedAchievements.add('ach-shadow-army-10');
    }
    if ((this.randomGates.exportState().claimedEventIds?.length ?? 0) > 0) {
      this.unlockedAchievements.add('ach-random-gate');
    }
    if (this.completedMissionIds.size >= 3) {
      this.unlockedAchievements.add('ach-mission-3');
    }
    if (this.discoveredIds.size >= 5) {
      this.unlockedAchievements.add('ach-explorer-5');
    }
    if (this.discoveredIds.size >= LANDMARKS.length) {
      this.unlockedAchievements.add('ach-explorer-all');
    }
    if (this.ownedHouses.size >= 1) {
      this.unlockedAchievements.add('ach-home-owner');
    }
    if (this.level >= 5) {
      this.unlockedAchievements.add('ach-level-5');
    }
    if (this.level >= 10) {
      this.unlockedAchievements.add('ach-level-10');
    }
    if (this.level >= 20) {
      this.unlockedAchievements.add('ach-level-20');
    }
    if (this.level >= 35) {
      this.unlockedAchievements.add('ach-level-35');
    }
  }

  public exportSaveData(): SaveData {
    this.syncDerivedAchievements();
    const savePos =
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.playerReturnPos
        : this.inBossArena
          ? SURFACE_RETURN_SPAWN
          : this.inSecondBossWorld
            ? SECOND_GATE_CITY_RETURN_SPAWN
            : this.inAstralDimension
              ? ASTRAL_CITY_RETURN_SPAWN
              : this.inRagnaArena
                ? RAGNA_SURFACE_RETURN_POS
                : this.inItachiArena
                  ? ITACHI_SURFACE_RETURN_POS
                  : this.inMuzanTunnel || this.inKPlusGateArena
                    ? MUZAN_TUNNEL_SURFACE_RETURN
                    : this.inRandomGateWorld
                      ? this.randomGateReturnPos
                      : this.citadel.isInsideUpperFloor()
                        ? CITADEL_LOBBY_SPAWN_POS
                        : this.playerPos;
    const district = findDistrictAt(savePos.x, savePos.z);
    const shadowExport = this.shadows.exportState();
    const astralState = this.astralTitan.exportBattleState();
    return {
      version: CURRENT_SAVE_SCHEMA_VERSION,
      playerPosition: {
        x: Number(savePos.x.toFixed(2)),
        y: Number(savePos.y.toFixed(2)),
        z: Number(savePos.z.toFixed(2)),
      },
      playerRotationY: Number(this.playerRotY.toFixed(3)),
      cameraYaw: Number(this.cameraYaw.toFixed(3)),
      cameraPitch: Number(this.cameraPitch.toFixed(3)),
      currentDistrict: district.arabicName,
      discoveredLandmarks: Array.from(this.discoveredIds),
      playTimeSeconds: Math.round(this.playTimeSeconds),
      lastSavedAt: Date.now(),
      hp: Math.round(this.hp),
      maxHp: this.baseMaxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      coins: this.coins,
      shadowShards: this.shadowShards,
      claimedBossShardRewardIds: Array.from(this.claimedBossShardRewardIds).slice(-250),
      bossRewardRunSeq: this.bossRewardRunSeq,
      xp: this.xp,
      level: this.level,
      firstGuardianDefeated: this.firstGuardianDefeated,
      guardianClearCount: this.guardianClearCount,
      secondBossDefeated: this.secondBossDefeated,
      darknessKingClearCount: this.darknessKingClearCount,
      darknessKingIntroSeen: this.darknessKingIntroSeen,
      sasukeClearCount: this.sasukeClearCount,
      elementalClearCount: this.elementalClearCount,
      gojoClearCount: this.gojoClearCount,
      infinityAbilityUnlocked: this.infinityAbilityUnlocked,
      astralTitanDefeated: this.astralTitanDefeated || astralState.defeated,
      astralTitanClearCount: this.astralTitanClearCount,
      astralTitanRewardClaimed: this.astralTitanRewardClaimed,
      astralTitanShadowExtracted:
        this.astralTitanShadowExtracted || this.shadows.hasAstralTitanShadow(),
      astralTitanSavedHp: astralState.defeated ? 0 : astralState.savedHp,
      astralTitanPortalUnlocked: astralState.portalUnlocked,
      ragnaClearCount: this.ragnaClearCount,
      muzanGuardClearCount: this.muzanGuardClearCount,
      itachiClearCount: this.itachiClearCount,
      coinsBoost2xRemainingSec: Math.max(0, Math.round(this.coinsBoost2xRemainingSec)),
      xpBoost2xRemainingSec: Math.max(0, Math.round(this.xpBoost2xRemainingSec)),
      redeemState: {
        redeemedCodes: [...this.redeemedCodes],
        redeemHistory: [...this.redeemHistory],
        luckBoost2xRemainingSec: Math.max(0, Math.round(this.luckBoost2xRemainingSec)),
        powerBoost50RemainingSec: Math.max(0, Math.round(this.powerBoost50RemainingSec)),
        damageBoost25RemainingSec: Math.max(0, Math.round(this.damageBoost25RemainingSec)),
        lifelongCoinBonusPct: Math.max(0, Math.round(this.lifelongCoinBonusPct)),
        temporaryInfinityExpiresAtMs:
          this.temporaryInfinityExpiresAtMs > Date.now() ? this.temporaryInfinityExpiresAtMs : 0,
        temporaryGojoOutfitExpiresAtMs:
          this.temporaryGojoOutfitExpiresAtMs > Date.now() ? this.temporaryGojoOutfitExpiresAtMs : 0,
      },
      unlockedAchievements: Array.from(this.unlockedAchievements).slice(0, 100),
      playerRank: {
        currentRank: this.playerRankState.currentRank,
        highestRankIndex: this.playerRankState.highestRankIndex,
        promotedAtByRank: { ...this.playerRankState.promotedAtByRank },
        rankUpCount: this.playerRankState.rankUpCount,
      },
      inventory: this.inventory.map((i) => ({
        ...i,
        stats: { ...i.stats },
        specialAbility: i.specialAbility ? { ...i.specialAbility } : null,
      })),
      equipped: { ...this.equipped },
      starterChestOpened: this.starterChest.isOpened(),
      starterChestClaimed: this.starterChest.isClaimed(),
      arsenalChestClaimed: this.arsenalChest.isClaimed(),
      preBossGiftOpened: this.preBossChest.isOpened(),
      preBossGiftClaimed: this.preBossChest.isClaimed(),
      completedMissionIds: Array.from(this.completedMissionIds),
      ...shadowExport,
      kingdomWar: this.war.exportState(),
      kingdomDefense: this.defense.exportState(),
      devCoinsClaimed: this.devCoinsClaimed,
      voidSwordShopNotified: this.voidSwordShopNotified,
      ownedHouses: Array.from(this.ownedHouses),
      activeHomeId: this.activeHomeId,
      masterGateGuardShadowIds: [...this.masterGateGuardShadowIds],
      randomGates: this.randomGates.exportState(),
      cityConquest: this.cityConquest.exportState(),
      rawCityLife: this.rawCityLife.exportState(),
      militaryBase: this.militaryBase.exportState(),
      tojiInvasion: this.tojiInvasion.exportState(),
      citadel: this.citadel.getSaveState(),
      dailyMissions: {
        ...this.dailyMissionsState,
        missionIds: [...this.dailyMissionsState.missionIds],
        counters: { ...this.dailyMissionsState.counters },
        claimedIds: [...this.dailyMissionsState.claimedIds],
      },
      settings: { ...this.settings },
    };
  }

  private getEquippedSword(): GameItem | null {
    if (!this.equipped.swordId) return null;
    return this.inventory.find((i) => i.id === this.equipped.swordId) ?? null;
  }

  private getEquippedHoodie(): GameItem | null {
    if (!this.equipped.hoodieId) return null;
    return this.inventory.find((i) => i.id === this.equipped.hoodieId) ?? null;
  }

  private getEquippedItems(): GameItem[] {
    const ids = [
      this.equipped.hoodieId,
      this.equipped.shirtId,
      this.equipped.pantsId,
      this.equipped.shoesId,
      this.equipped.swordId,
      this.equipped.crownId,
    ];
    const items: GameItem[] = [];
    for (const id of ids) {
      if (!id) continue;
      const it = this.inventory.find((i) => i.id === id);
      if (it) items.push(it);
    }
    return items;
  }

  private getActivePassiveArtifactItems(): GameItem[] {
    const out: GameItem[] = [];
    const seen = new Set<string>();
    for (const it of this.inventory) {
      if (!it || seen.has(it.id)) continue;
      if (CITADEL_PASSIVE_ARTIFACT_SPECS[it.id]) {
        seen.add(it.id);
        out.push(it);
      }
    }
    return out;
  }

  private getTotalDefense(): number {
    let total = 0;
    for (const it of this.getEquippedItems()) {
      if (it.stats.defense) total += it.stats.defense;
    }
    return total;
  }

  private getDefensePercent(): number {
    let pct = 0;
    for (const it of this.getEquippedItems()) {
      if (it.stats.defensePct) pct += it.stats.defensePct;
    }
    for (const art of this.getActivePassiveArtifactItems()) {
      const spec = CITADEL_PASSIVE_ARTIFACT_SPECS[art.id];
      if (spec) pct += spec.defensePct;
    }
    return Math.min(68, pct);
  }

  private getAttackMultiplier(): number {
    let pct = 0;
    const hasSword = Boolean(this.equipped.swordId);
    for (const it of this.getEquippedItems()) {
      if (it.stats.attackPowerPct) pct += it.stats.attackPowerPct;
      if (hasSword && it.stats.swordDamagePct) pct += it.stats.swordDamagePct;
    }
    for (const art of this.getActivePassiveArtifactItems()) {
      const spec = CITADEL_PASSIVE_ARTIFACT_SPECS[art.id];
      if (spec?.attackPowerPct) pct += spec.attackPowerPct;
    }
    const infinityDmgMult = this.playerInfinityActiveTimer > 0 ? 2 : 1;
    const powerBoostMult = this.powerBoost50RemainingSec > 0 ? 1.5 : 1;
    const damageBoostMult = this.damageBoost25RemainingSec > 0 ? 1.25 : 1;
    return (1 + pct / 100) * infinityDmgMult * powerBoostMult * damageBoostMult;
  }

  private getLuckMultiplier(): number {
    return this.luckBoost2xRemainingSec > 0 ? 2 : 1;
  }

  private getPermanentAttackPct(): number {
    let pct = 0;
    const hasSword = Boolean(this.equipped.swordId);
    for (const it of this.getEquippedItems()) {
      if (it.stats.attackPowerPct) pct += it.stats.attackPowerPct;
      if (hasSword && it.stats.swordDamagePct) pct += it.stats.swordDamagePct;
    }
    for (const art of this.getActivePassiveArtifactItems()) {
      const spec = CITADEL_PASSIVE_ARTIFACT_SPECS[art.id];
      if (spec?.attackPowerPct) pct += spec.attackPowerPct;
    }
    return pct;
  }

  private getPlayerRankMetrics() {
    const equippedSword = this.getEquippedSword();
    const { bestSwordPower, bestSwordNameAr } = computeBestSwordStats(
      this.inventory,
      equippedSword,
    );
    const playerPower = computePlayerPower({
      level: this.level,
      maxHp: this.maxHp,
      totalDefense: this.getTotalDefense(),
      permanentAttackPct: this.getPermanentAttackPct(),
    });
    return {
      shadows: this.shadows.getOwnedShadows(),
      bestSwordPower,
      bestSwordNameAr,
      playerPower,
      unlockedAchievementsCount: this.unlockedAchievements.size,
    };
  }

  private getPlayerRankHudSnapshot(): PlayerRankHudSnapshot {
    this.syncDerivedAchievements();
    return buildPlayerRankHudSnapshot(this.playerRankState, this.getPlayerRankMetrics());
  }

  private evaluatePlayerRankPromotions(notify = true): boolean {
    this.syncDerivedAchievements();
    const res = evaluateAndApplyPlayerRankPromotions(
      this.playerRankState,
      this.getPlayerRankMetrics(),
    );
    if (res.promotedRanks.length === 0) {
      this.playerRankState = res.nextState;
      this.citadel?.syncRankGateLock(this.isCitadelEntryUnlocked(), this.physics);
      return false;
    }
    this.playerRankState = res.nextState;
    this.citadel?.syncRankGateLock(this.isCitadelEntryUnlocked(), this.physics);
    if (notify) {
      const topRank = res.promotedRanks[res.promotedRanks.length - 1];
      const titleAr = PLAYER_RANK_TITLES_AR[topRank];
      this.audio.playUpgradeSuccess();
      this.triggerImpactFrame('shadow-summon', `ترقية تلقائية · ${titleAr}`, 0.34);
      this.callbacks.onToast(
        res.promotedRanks.length > 1
          ? `ترقية تلقائية متتالية! وصلت إلى ${titleAr}`
          : `تهانينا! ترقية تلقائية إلى ${titleAr}`,
      );
      this.callbacks.onProgressChanged(true);
    }
    return true;
  }

  public isCitadelEntryUnlocked(): boolean {
    return (
      getPlayerRankIndex(this.playerRankState.currentRank) >=
      getPlayerRankIndex(CITADEL_MIN_PLAYER_RANK)
    );
  }

  private getCitadelCallbacks(): CitadelDropCallbacks {
    return {
      onKillRewards: (payload) => {
        if (payload.coins > 0) {
          this.grantEarnedCoins(payload.coins);
        }
        if (payload.xp > 0) {
          this.grantXp(payload.xp);
        }
        this.recordDailyMetric('kill_monsters', 1);

        const extraDropNames: string[] = [];
        for (const mat of payload.droppedMaterials ?? []) {
          const tpl = ITEM_CATALOG[mat.itemId];
          if (!tpl) continue;
          const added = this.addItemToInventory(tpl, mat.quantity);
          this.callbacks.onItemCollected(added, mat.quantity);
          extraDropNames.push(added.nameAr);
        }
        for (const chestId of payload.droppedChests ?? []) {
          const tpl = ITEM_CATALOG[chestId];
          if (!tpl) continue;
          const added = this.addItemToInventory(tpl, 1);
          this.callbacks.onItemCollected(added, 1);
          extraDropNames.push(added.nameAr);
        }
        if (payload.bossExclusiveChestId && ITEM_CATALOG[payload.bossExclusiveChestId]) {
          const exclusiveChest = this.addItemToInventory(
            ITEM_CATALOG[payload.bossExclusiveChestId],
            1,
          );
          this.callbacks.onItemCollected(exclusiveChest, 1);
          extraDropNames.unshift(exclusiveChest.nameAr);
          this.audio.playChestOpen();
          this.audio.playUpgradeSuccess();
          this.triggerImpactFrame(
            'shadow-summon',
            `هزمت ساسكي أوتشيها (SSS+) · ${exclusiveChest.nameAr}!`,
            0.44,
          );
          this.callbacks.onToast(
            `انتصار أسطوري على ${payload.mobNameAr}! +${payload.coins.toLocaleString('en-US')} عملة + ${exclusiveChest.nameAr}!`,
          );
        } else if (payload.droppedSwordId && ITEM_CATALOG[payload.droppedSwordId]) {
          const added = this.addItemToInventory(ITEM_CATALOG[payload.droppedSwordId], 1);
          this.callbacks.onItemCollected(added, 1);
          if (payload.isSssSwordDrop) {
            this.audio.playUpgradeSuccess();
            this.triggerImpactFrame('shadow-summon', `سقوط خرافي · ${added.nameAr}!`, 0.38);
            this.callbacks.onToast(
              `سقوط أسطوري من ${payload.mobNameAr}: حصلت على ${added.nameAr}!`,
            );
          } else {
            const extraText = extraDropNames.length > 0 ? ` · ${extraDropNames.join(' + ')}` : '';
            this.callbacks.onToast(
              `هزمت ${payload.mobNameAr} · +${payload.coins.toLocaleString('en-US')} د.س · سقط: ${added.nameAr}${extraText}`,
            );
          }
        } else if (extraDropNames.length > 0) {
          this.callbacks.onToast(
            `هزمت ${payload.mobNameAr} [+${payload.rank}] · غنائم: ${extraDropNames.join(' · ')}`,
          );
        } else if (payload.mobNameAr === 'حارس القلعة الأبدي') {
          this.callbacks.onToast(
            `تراجع ${payload.mobNameAr}! +${payload.coins.toLocaleString('en-US')} عملة (الحارس السيادي غير قابل للاستخراج)`,
          );
        } else {
          this.callbacks.onToast(
            `هزمت ${payload.mobNameAr} [+${payload.rank}] · اقترب واضغط على زر استخراج الظل!`,
          );
        }
        this.evaluatePlayerRankPromotions(true);
        this.callbacks.onProgressChanged(payload.isBoss || extraDropNames.length > 0);
        this.emitHud();
      },
      onSecretClaimed: (_floor, secret) => {
        if (secret.coins && secret.coins > 0) {
          this.grantEarnedCoins(secret.coins);
        }
        if (secret.shadowShards && secret.shadowShards > 0) {
          this.shadowShards += secret.shadowShards;
        }
        if (secret.coinsBoost2xSec && secret.coinsBoost2xSec > 0) {
          this.coinsBoost2xRemainingSec += secret.coinsBoost2xSec;
        }
        if (secret.xpBoost2xSec && secret.xpBoost2xSec > 0) {
          this.xpBoost2xRemainingSec += secret.xpBoost2xSec;
        }
        if (secret.itemId && ITEM_CATALOG[secret.itemId]) {
          const qty = secret.itemQuantity ?? 1;
          const added = this.addItemToInventory(ITEM_CATALOG[secret.itemId], qty);
          this.callbacks.onItemCollected(added, qty);
        }
        this.audio.playUpgradeSuccess();
        this.triggerImpactFrame('shadow-summon', `جائزة سرية · ${secret.titleAr}`, 0.28);
        this.callbacks.onToast(`اكتشفت الجائزة السرية: ${secret.titleAr}!`);
        this.evaluatePlayerRankPromotions(true);
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onChallengeClaimed: (_floor, challenge) => {
        const notes: string[] = [];
        if (challenge.coins > 0) {
          const coins = this.grantEarnedCoins(challenge.coins);
          notes.push(`+${coins.toLocaleString('en-US')} عملة`);
        }
        if (challenge.shadowShards > 0) {
          this.shadowShards += challenge.shadowShards;
          notes.push(`+${challenge.shadowShards} شظية`);
        }
        if (challenge.materialItemId && ITEM_CATALOG[challenge.materialItemId]) {
          const qty = challenge.materialQuantity ?? 1;
          const mat = this.addItemToInventory(ITEM_CATALOG[challenge.materialItemId], qty);
          this.callbacks.onItemCollected(mat, qty);
          notes.push(mat.nameAr);
        }
        if (challenge.chestItemId && ITEM_CATALOG[challenge.chestItemId]) {
          const chest = this.addItemToInventory(ITEM_CATALOG[challenge.chestItemId], 1);
          this.callbacks.onItemCollected(chest, 1);
          notes.push(chest.nameAr);
        }
        if (
          challenge.weaponItemId &&
          ITEM_CATALOG[challenge.weaponItemId] &&
          Math.random() <= (challenge.weaponDropChance ?? 0.35)
        ) {
          const wep = this.addItemToInventory(ITEM_CATALOG[challenge.weaponItemId], 1);
          this.callbacks.onItemCollected(wep, 1);
          notes.push(wep.nameAr);
        }
        this.audio.playChestOpen();
        this.audio.playUpgradeSuccess();
        this.triggerImpactFrame('shadow-summon', `صندوق تحدٍ · ${challenge.titleAr}`, 0.3);
        this.callbacks.onToast(`أكملت ${challenge.titleAr}: ${notes.join(' · ')}`);
        this.evaluatePlayerRankPromotions(true);
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onFloorCleared: (payload) => {
        this.audio.playUpgradeSuccess();
        if (payload.isBossFloor) {
          this.triggerImpactFrame(
            'shadow-summon',
            payload.floor === 10
              ? 'انتصار! فُتحت الطوابق 11 - 20'
              : payload.floor === 20
                ? 'مجد القلعة! فُتحت الطوابق 21 - 30'
                : payload.floor === 30
                  ? 'قمة 30! هُزم ساسكي وفُتحت الطوابق 31 - 40!'
                  : payload.floor === 40
                    ? 'المجد الأعظم! سقط العملاق المؤسس وفُتحت طوابق الكسوف 41 - 50!'
                    : payload.floor === 50
                      ? 'انتصار إعجازي! سقط لورد الكسوف نوكتورن في الطابق 50!'
                      : `انتصار! تم إكمال الطابق ${payload.floor}`,
            0.44,
          );
        }

        const bonus = payload.floorClearBonus;
        if (bonus) {
          const coinsEarned = bonus.coins > 0 ? this.grantEarnedCoins(bonus.coins) : 0;
          const prevLevel = this.level;
          if (bonus.xp > 0) {
            this.grantXp(bonus.xp, true);
          }
          const leveledUp = this.level > prevLevel;
          if (bonus.shadowShards > 0) {
            this.shadowShards += bonus.shadowShards;
          }

          const dropEntries: BossRewardDropEntry[] = [];
          if (bonus.guaranteedChestId && ITEM_CATALOG[bonus.guaranteedChestId]) {
            const added = this.addItemToInventory(ITEM_CATALOG[bonus.guaranteedChestId], 1);
            this.callbacks.onItemCollected(added, 1);
            dropEntries.push({
              item: added,
              obtained: true,
              chanceLabelAr: 'مكافأة إتمام مضمونة 100%',
            });
          }
          if (bonus.rareChestId && ITEM_CATALOG[bonus.rareChestId]) {
            const chestChance = bonus.rareChestChance ?? 0.35;
            const won = Math.random() <= chestChance;
            const tpl = ITEM_CATALOG[bonus.rareChestId];
            if (won) {
              const added = this.addItemToInventory(tpl, 1);
              this.callbacks.onItemCollected(added, 1);
            }
            dropEntries.push({
              item: tpl,
              obtained: won,
              chanceLabelAr: `صندوق نادر (${Math.round(chestChance * 100)}%)`,
            });
          }
          if (bonus.rareMaterialId && ITEM_CATALOG[bonus.rareMaterialId]) {
            const qty = Math.max(1, bonus.rareMaterialQty ?? 1);
            const added = this.addItemToInventory(ITEM_CATALOG[bonus.rareMaterialId], qty);
            this.callbacks.onItemCollected(added, qty);
            dropEntries.push({
              item: { ...added, quantity: qty },
              obtained: true,
              chanceLabelAr: `خامة تطوير مضمونة ×${qty}`,
            });
          }
          if (bonus.rareWeaponId && ITEM_CATALOG[bonus.rareWeaponId]) {
            const wepChance = bonus.rareWeaponChance ?? 0.15;
            const won = Math.random() <= wepChance;
            const tpl = ITEM_CATALOG[bonus.rareWeaponId];
            if (won) {
              const added = this.addItemToInventory(tpl, 1);
              this.callbacks.onItemCollected(added, 1);
            }
            dropEntries.push({
              item: tpl,
              obtained: won,
              chanceLabelAr: `سلاح أسطوري نادر (${Math.round(wepChance * 100)}%)`,
            });
          }

          if (payload.floor === 50) {
            const alreadyOwnsNocturneShadow = this.shadows
              .getOwnedShadows()
              .some((s) => s.id === NOCTURNE_50_SHADOW_ID);
            const nocturneItem: GameItem = {
              id: NOCTURNE_50_SHADOW_ID,
              name: 'Nocturne Eclipse Shadow',
              nameAr: 'ظل لورد الكسوف نوكتورن',
              rarity: 'Legendary',
              rarityAr: 'رتبة N · زعيم الطابق 50',
              category: 'other',
              description: 'Extractable shadow of Floor 50 Boss with 10,000,000 base damage.',
              descriptionAr:
                'ظل زعيم الطابق 50 بضرر أساسي 10,000,000 لكل ضربة دون تطوير — اقترب من بقايا الزعيم واضغط زر استخراج الظل (F)!',
              buyPrice: 0,
              sellPrice: 0,
              quantity: 1,
              stats: {
                damage: NOCTURNE_50_SHADOW_BASE_ATTACK,
                weightKg: 0,
              },
              specialAbility: null,
            };
            dropEntries.push({
              item: nocturneItem,
              obtained: alreadyOwnsNocturneShadow,
              chanceLabelAr: alreadyOwnsNocturneShadow
                ? '100% مضمون · مملوك مسبقاً'
                : 'متاح عبر استخراج الظل (F) — 10,000,000 ضرر أساسي',
            });
          }

          const floorRewards: BossVictoryRewards = {
            bossId: payload.floor === 50 ? 'citadel-boss-50' : 'citadel-floor-clear',
            floorNumber: payload.floor,
            isCitadelBoss: payload.isBossFloor,
            isFirstClear: payload.isBossFloor,
            titleAr:
              payload.floor === 50
                ? `إسقاط زعيم الطابق 50 · ${payload.bossNameAr}`
                : `إتمام الطابق ${payload.floor} · ${payload.floorNameAr}`,
            accentTheme: payload.floor === 50 ? 'purple' : 'cyan',
            shadowRewardNameAr:
              payload.floor === 50
                ? 'ظل لورد الكسوف نوكتورن (10,000,000 ضرر · زر F)'
                : undefined,
            footerSummaryAr:
              payload.floor === 50
                ? 'أنهيت طوابق الكسوف بانتصار ساحق! اقترب من هالة زعيم الطابق 50 واضغط زر استخراج الظل (F) لامتلاك ظله بضرر 10,000,000، أو واصل تطوير العتاد والظلال.'
                : `تم فتح الطابق ${payload.unlockedFloor} بنجاح! يمكنك استخراج ظلال جميع وحوش هذا الطابق يدوياً عبر زر استخراج الظل (F) قبل الصعود.`,
            guaranteedCoins: bonus.coins,
            bonusCoinsWon: false,
            bonusCoinsAmount: 0,
            totalCoinsEarned: coinsEarned,
            xpEarned: bonus.xp,
            newLevel: this.level,
            leveledUp,
            shadowShardsEarned: bonus.shadowShards,
            dropEntries,
          };
          this.evaluatePlayerRankPromotions(true);
          this.callbacks.onBossVictory(floorRewards);
        } else {
          this.evaluatePlayerRankPromotions(true);
        }

        this.callbacks.onToast(
          payload.isBossFloor
            ? `تم إكمال الطابق ${payload.floor} وحفظ التقدم في نقطة العودة (${payload.checkpointFloor})!`
            : `اكتمل الطابق ${payload.floor} · فُتح الطابق ${payload.unlockedFloor}!`,
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      onDamagePlayer: (rawDamage, attackerNameAr) => {
        this.applyPlayerDamage(rawDamage, attackerNameAr);
      },
      onCitadelBossSfx: (kind) => {
        if (kind === 'entry') {
          this.audio.playCitadelBoss50Entry();
        } else if (kind === 'telegraph') {
          this.audio.playCitadelTelegraphWarning();
        } else if (kind === 'heavy_slam') {
          this.audio.playCitadelBoss50HeavySlam();
          this.cameraShake = Math.max(this.cameraShake, 0.24);
        } else if (kind === 'skill_burst') {
          this.audio.playCitadelBoss50SkillBurst();
          this.cameraShake = Math.max(this.cameraShake, 0.3);
        } else if (kind === 'death') {
          this.audio.playCitadelBoss50Death();
          this.cameraShake = Math.max(this.cameraShake, 0.4);
        }
      },
      onAutoSave: () => {
        this.callbacks.onProgressChanged(true);
      },
    };
  }

  public teleportToCitadelFloor(floor: number): boolean {
    if (!this.isCitadelEntryUnlocked()) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        `قلعة KIRO مغلقة! يجب الوصول إلى رتبة ${CITADEL_MIN_PLAYER_RANK} للدخول.`,
      );
      return false;
    }
    if (floor > 0 && !getCitadelFloorConfig(floor)) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast('الطوابق من 51 إلى 100 مجهزة بالهيكل وقيد التوسعة القادمة!');
      return false;
    }
    const ok = this.citadel.enterFloor(floor, this.physics, this.shadows);
    if (!ok) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast('هذا الطابق لم يُفتح بعد! أكمل الطوابق والزعيم السابق أولاً.');
      return false;
    }
    this.standUpFromSofa();
    if (floor <= 0) {
      this.playerPos.set(
        CITADEL_LOBBY_SPAWN_POS.x,
        CITADEL_LOBBY_SPAWN_POS.y,
        CITADEL_LOBBY_SPAWN_POS.z,
      );
      this.playerRotY = -Math.PI / 2;
      this.cameraYaw = Math.PI / 2;
    } else {
      const sp = getCitadelFloorSpawnPoint(floor);
      this.playerPos.set(sp.x, sp.y, sp.z);
      this.playerRotY = Math.PI;
      this.cameraYaw = 0;
    }
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.lastGroundHeight = this.playerPos.y;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
    this.syncZoneVisibility(true);
    this.audio.playNpcGreet();
    this.emitHud();
    return true;
  }

  public submitCitadelPuzzleAnswer(
    floor: number,
    choiceIndex: number,
  ): { correct: boolean; messageAr: string } {
    const res = this.citadel.submitPuzzleAnswer(floor, choiceIndex, this.getCitadelCallbacks());
    if (res.correct) {
      this.audio.playUpgradeSuccess();
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return res;
  }

  private getSpecialEnergyMultiplier(): number {
    let pct = this.citadel?.getUpgradesState().skillDamageBonusPct ?? 0;
    for (const it of this.getEquippedItems()) {
      if (it.stats.specialEnergyPct) pct += it.stats.specialEnergyPct;
    }
    return 1 + pct / 100;
  }

  private getCitadelCooldownMultiplier(): number {
    const cdr = this.citadel?.getUpgradesState().cooldownReductionPct ?? 0;
    return Math.max(0.7, 1 - cdr / 100);
  }

  private getSpeedMultiplier(): number {
    return computePlayerSpeedMultiplier([
      ...this.getEquippedItems(),
      ...this.getActivePassiveArtifactItems(),
    ]);
  }

  private syncPlayerDerivedStats(scaleHpDelta = true): void {
    const prevMax = this.maxHp;
    const prevMaxEnergy = this.maxEnergy;
    const equippedItems = this.getEquippedItems();
    const derivedItems = [...equippedItems, ...this.getActivePassiveArtifactItems()];
    let energyPct = 0;
    for (const it of equippedItems) {
      if (it.stats.specialEnergyPct) energyPct += it.stats.specialEnergyPct;
    }
    const nextMax = computePlayerMaxHp(this.baseMaxHp, derivedItems);
    const nextMaxEnergy = Math.max(100, Math.round(this.baseMaxEnergy * (1 + energyPct / 100)));
    this.maxHp = nextMax;
    this.maxEnergy = nextMaxEnergy;
    if (scaleHpDelta) {
      if (nextMax > prevMax) {
        this.hp = Math.min(nextMax, this.hp + (nextMax - prevMax));
      } else {
        this.hp = Math.min(nextMax, this.hp);
      }
      if (nextMaxEnergy > prevMaxEnergy) {
        this.energy = Math.min(nextMaxEnergy, this.energy + (nextMaxEnergy - prevMaxEnergy));
      } else {
        this.energy = Math.min(nextMaxEnergy, this.energy);
      }
    } else {
      this.hp = Math.min(nextMax, this.hp);
      this.energy = Math.min(nextMaxEnergy, this.energy);
    }
  }

  private consumeEnergy(amount: number): void {
    if (amount <= 0) return;
    this.energy = Math.max(0, this.energy - amount);
  }

  private isBlockingRescueCinematic(): boolean {
    if (this.shadows.isFoundingSummonCinematicActive()) return true;
    if (this.bossDefeatCinematicTimer > 0) return true;
    if (
      this.inBossArena &&
      (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked())
    ) {
      return true;
    }
    if (
      this.inSecondBossWorld &&
      (this.darknessKing.isIntroActive() || this.darknessKing.isTransformCinematicActive())
    ) {
      return true;
    }
    if (this.character.getGuardianComboState().active) return true;
    if (this.character.getGuardianThunderState().active) return true;
    if (this.character.getActiveSpecialState().id === 'guardian-execution') return true;
    if (this.character.getActiveSpecialState().id === 'brooks-fire-combo') return true;
    return false;
  }

  private canTriggerAutomaticRescueNow(): boolean {
    if (this.inGojoVoidDomain) return false;
    const inFirst = this.inBossArena && this.firstGuardian.status === 'fighting';
    const inSecond = this.inSecondBossWorld && this.darknessKing.status === 'fighting';
    return (
      this.mode === 'playing' &&
      (inFirst || inSecond) &&
      !this.rescueUsedForCurrentBoss &&
      this.rescuePhase === 'idle' &&
      this.shadows.hasNebulaWingShadow()
    );
  }

  private maybeTriggerAutomaticRescue(): void {
    if (!this.canTriggerAutomaticRescueNow()) return;
    if (this.hp <= 0 || this.hp > this.maxHp * 0.28) return;
    if (this.isBlockingRescueCinematic()) {
      this.pendingRescueTrigger = true;
      return;
    }
    this.beginAutomaticRescue(false);
  }

  private resetRescueSequenceState(): void {
    this.rescuePhase = 'idle';
    this.rescueTimer = 0;
    this.rescueIsIntroMode = false;
    this.pendingRescueTrigger = false;
    this.rescueFlightWaypoints = [];
    this.rescueReturnWaypoints = [];
    this.character.setSpecialBodyPose(null);
    this.shadows.setRescueControlOverride(null);
  }

  /**
   * Direct burst heal from summoned Nebula Wing (جناح السديم) on cooldown.
   * Weakened from continuous per-second regen to a single direct heal burst
   * scaling up to exact 25% max HP at its strongest evolution (SSS).
   */
  private stepNebulaWingContinuousHeal(dt: number): void {
    if (dt > 0 && this.nebulaDirectHealCooldown > 0) {
      this.nebulaDirectHealCooldown = Math.max(0, this.nebulaDirectHealCooldown - Math.min(dt, 0.25));
    }

    if (
      this.mode !== 'playing' ||
      this.hp <= 0 ||
      this.rescuePhase === 'healing' ||
      dt <= 0
    ) {
      return;
    }

    const activeNebula = this.shadows.getActiveNebulaWingShadow();
    if (!activeNebula) {
      return;
    }

    if (this.hp >= this.maxHp || this.nebulaDirectHealCooldown > 0) {
      return;
    }

    const stats = getNebulaWingHealStats(
      activeNebula.rank,
      activeNebula.level,
      this.maxHp,
    );
    const prevHp = this.hp;
    const directAmount = Math.min(stats.directHealAmount, Math.max(0, this.maxHp - prevHp));
    if (directAmount < 1) return;

    this.hp = Math.min(this.maxHp, prevHp + directAmount);
    const gained = Math.round(this.hp - prevHp);
    if (gained <= 0) return;

    this.nebulaDirectHealCooldown = stats.cooldownSec;
    this.combatVfx.spawnShadowHealingAura(this.playerPos);
    this.combatVfx.spawnHitSparks(this.playerPos, 'normal', 0x34d399);
    this.audio.playHeal();
    this.emitProjectedDamage(
      this.playerPos,
      gained,
      `+${gained} شفاء مباشر (${stats.pctLabel})`,
      'special',
    );
  }

  private beginAutomaticRescue(forcedIntroRescue = false): void {
    if (this.rescuePhase !== 'idle') return;
    if (!forcedIntroRescue && this.rescueUsedForCurrentBoss) return;
    const inSecond = this.inSecondBossWorld;
    this.rescueIsIntroMode = forcedIntroRescue;
    if (!forcedIntroRescue) {
      this.rescueUsedForCurrentBoss = true;
    }
    this.pendingRescueTrigger = false;
    this.rescuePhase = 'approaching';
    this.rescueTimer = 0;

    if (inSecond) {
      this.rescueOriginPos.copy(this.playerPos);
      this.rescueOriginPos.y = Math.max(SECOND_ARENA_CENTER.y, this.playerPos.y);
      clampPointInsideSecondArena(this.rescueOriginPos, 2.0);
      this.rescueReturnArenaPos.copy(SECOND_ARENA_COMBAT_RETURN_POS);
      this.secondBossGate.resolveArenaConstraints(this.rescueReturnArenaPos, 0.85);
      const cruiseY = SECOND_ARENA_CENTER.y + 8.4;
      this.rescueFlightWaypoints = buildSecondArenaSafeFlightPath(
        this.rescueOriginPos,
        SECOND_ARENA_RESCUE_POS,
        cruiseY,
      );
      this.rescueReturnWaypoints = buildSecondArenaSafeFlightPath(
        SECOND_ARENA_RESCUE_POS,
        this.rescueReturnArenaPos,
        cruiseY,
      );
    } else {
      this.rescueOriginPos.copy(this.playerPos);
      this.rescueOriginPos.y = Math.max(ARENA_CENTER.y, this.playerPos.y);
      clampPointInsideBossArena(this.rescueOriginPos, 1.85);

      this.rescueReturnArenaPos.set(
        THREE.MathUtils.clamp(this.rescueOriginPos.x, -10.5, 10.5),
        ARENA_CENTER.y,
        THREE.MathUtils.clamp(this.rescueOriginPos.z, ARENA_CENTER.z - 4, ARENA_CENTER.z + 13),
      );
      this.bossArena.resolveArenaConstraints(this.rescueReturnArenaPos, 0.85, false);

      // Build collision-safe flight waypoints strictly inside the same boss castle (clear of pillars & walls)
      const cruiseY = ARENA_CENTER.y + 8.4;
      this.rescueFlightWaypoints = buildArenaSafeFlightPath(
        this.rescueOriginPos,
        ARENA_RESCUE_PLATFORM_POS,
        cruiseY,
      );
      this.rescueReturnWaypoints = buildArenaSafeFlightPath(
        ARENA_RESCUE_PLATFORM_POS,
        this.rescueReturnArenaPos,
        cruiseY,
      );
    }

    this.shadows.ensureSRankCombatReady(this.playerPos, true);
    this.shadows.ensureRescueSupportReady(this.playerPos, true);
    if (!this.shadows.getSupportShadowWorldPos(this.rescueSupportStartPos)) {
      this.rescueSupportStartPos.set(
        this.playerPos.x + 2.8,
        this.playerPos.y,
        this.playerPos.z + 2.2,
      );
    }

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.playerVel.set(0, 0, 0);
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;

    this.rescueWingPos.copy(this.rescueSupportStartPos);
    this.rescuePrevWingPos.copy(this.rescueWingPos);
    this.rescueFlapAudioTick = 0;
    this.rescueTrailTick = 0;
    this.rescueHealVfxTick = 0;
    this.rescuePreHealHp = this.hp;
    const nebulaOwned =
      this.shadows.getActiveNebulaWingShadow() ??
      this.shadows.getOwnedShadows().find((s) => isNebulaWingShadow(s)) ??
      null;
    const rescueStats = getNebulaWingHealStats(
      nebulaOwned?.rank ?? 'E',
      nebulaOwned?.level ?? 1,
      this.maxHp,
    );
    this.rescueHealPctLabel = rescueStats.pctLabel;
    this.rescueTargetHp = Math.min(this.maxHp, this.hp + rescueStats.directHealAmount);

    this.audio.playRescueTransformCry();
    this.triggerImpactFrame('shadow-summon', 'تفعيل الإنقاذ الآلي · جناح السديم!', 0.22);
    this.callbacks.onToast('انخفضت صحتك بشكل حرج! ظل الدعم ينقذك نحو منصة القلعة الحجرية!');
    this.emitHud();
  }

  private getRescueBannerAr(): string | null {
    switch (this.rescuePhase) {
      case 'approaching':
        return 'إنقاذ تلقائي · جناح السديم يتدخل عند انخفاض الصحة!';
      case 'lifting':
      case 'flying_to_gate':
        return 'إخلاء جوي داخل القلعة · نحو المنصة الحجرية المرتفعة';
      case 'healing':
        return `المنصة الحجرية · شفاء مباشر +${this.rescueHealPctLabel} من جناح السديم!`;
      case 'pickup_return':
      case 'flying_to_battle':
      case 'landing':
        return `العودة إلى ساحة القتال بعد شفاء +${this.rescueHealPctLabel} · الظلال تواصل المواجهة!`;
      default:
        return null;
    }
  }

  private getRescueProgress(): number {
    switch (this.rescuePhase) {
      case 'approaching':
        return Math.min(1, this.rescueTimer / 0.72) * 0.1;
      case 'lifting':
        return 0.1 + Math.min(1, this.rescueTimer / 0.58) * 0.1;
      case 'flying_to_gate':
        return 0.2 + Math.min(1, this.rescueTimer / 2.2) * 0.25;
      case 'healing':
        return 0.45 + Math.min(1, this.rescueTimer / 3.0) * 0.25;
      case 'pickup_return':
        return 0.7 + Math.min(1, this.rescueTimer / 0.55) * 0.08;
      case 'flying_to_battle':
        return 0.78 + Math.min(1, this.rescueTimer / 2.1) * 0.17;
      case 'landing':
        return 0.95 + Math.min(1, this.rescueTimer / 0.45) * 0.05;
      default:
        return 0;
    }
  }

  private buildRescueHudSnapshot(): RescueStateSnapshot | null {
    if (this.rescuePhase === 'idle') return null;
    return {
      active: true,
      phase: this.rescuePhase,
      progress: this.getRescueProgress(),
      bannerAr: this.getRescueBannerAr(),
    };
  }

  private updateAutomaticRescueSequence(delta: number, elapsed: number): void {
    if (this.rescuePhase === 'idle') return;
    this.rescueTimer += delta;
    this.rescuePrevWingPos.copy(this.rescueWingPos);
    const inSecond = this.inSecondBossWorld;
    const arenaCenter = inSecond ? SECOND_ARENA_CENTER : ARENA_CENTER;
    const rescuePos = inSecond ? SECOND_ARENA_RESCUE_POS : ARENA_RESCUE_PLATFORM_POS;
    const facingYaw = inSecond ? SECOND_ARENA_RESCUE_FACING_YAW : ARENA_RESCUE_FACING_YAW;
    const clampPos = (p: THREE.Vector3, m: number) =>
      inSecond ? clampPointInsideSecondArena(p, m) : clampPointInsideBossArena(p, m);

    if (this.rescuePhase === 'approaching') {
      const dur = 0.72;
      const p = Math.min(1, this.rescueTimer / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const targetHoverY = this.rescueOriginPos.y + 1.55;
      this.rescueWingPos.set(
        THREE.MathUtils.lerp(this.rescueSupportStartPos.x, this.rescueOriginPos.x, ease),
        THREE.MathUtils.lerp(this.rescueSupportStartPos.y, targetHoverY, ease),
        THREE.MathUtils.lerp(this.rescueSupportStartPos.z, this.rescueOriginPos.z - 0.3, ease),
      );
      clampPos(this.rescueWingPos, 1.5);
      const transformed = p >= 0.4;
      if (transformed && this.rescueTimer - delta < dur * 0.4) {
        this.combatVfx.spawnRescueTransformBurst(this.rescueWingPos);
        this.cameraShake = Math.max(this.cameraShake, 0.22);
      }
      const dx = this.rescueOriginPos.x - this.rescueSupportStartPos.x;
      const dz = this.rescueOriginPos.z - this.rescueSupportStartPos.z;
      const yaw = Math.hypot(dx, dz) > 0.1 ? Math.atan2(dx, dz) : this.playerRotY + Math.PI;
      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed,
        carrying: false,
        wingWorldPos: this.rescueWingPos,
        wingYaw: yaw,
        wingPitch: 0.08,
        wingBank: 0,
        flapSpeed: 1.5,
      });
      if (this.rescueTimer >= dur) {
        this.rescuePhase = 'lifting';
        this.rescueTimer = 0;
        this.character.setSpecialBodyPose('carried');
        this.audio.playRescueWingFlap();
        this.combatVfx.spawnRescueTransformBurst(this.rescueWingPos);
      }
    } else if (this.rescuePhase === 'lifting') {
      const dur = 0.58;
      const p = Math.min(1, this.rescueTimer / dur);
      const ease = p * p * (3 - 2 * p);
      const liftStart = this.rescueFlightWaypoints[0] ?? rescuePos;
      this.rescueWingPos.set(
        THREE.MathUtils.lerp(this.rescueOriginPos.x, liftStart.x, ease),
        THREE.MathUtils.lerp(this.rescueOriginPos.y + 1.85, liftStart.y, ease),
        THREE.MathUtils.lerp(this.rescueOriginPos.z, liftStart.z, ease),
      );
      clampPos(this.rescueWingPos, 1.75);
      const flightYaw = Math.atan2(
        rescuePos.x - this.rescueOriginPos.x,
        rescuePos.z - this.rescueOriginPos.z,
      );
      this.playerRotY = flightYaw;
      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: true,
        carrying: true,
        wingWorldPos: this.rescueWingPos,
        wingYaw: flightYaw,
        wingPitch: -0.2,
        wingBank: 0,
        flapSpeed: 1.6,
      });
      if (this.shadows.getCarryPlayerWorldPos(_carryPos)) {
        this.playerPos.copy(_carryPos);
      }
      this.rescueFlapAudioTick += delta;
      if (this.rescueFlapAudioTick >= 0.24) {
        this.rescueFlapAudioTick = 0;
        this.audio.playRescueWingFlap();
      }
      if (this.rescueTimer >= dur) {
        this.rescuePhase = 'flying_to_gate';
        this.rescueTimer = 0;
        this.emitHud();
      }
    } else if (this.rescuePhase === 'flying_to_gate') {
      const dur = 2.2;
      const t = Math.min(1, this.rescueTimer / dur);
      sampleArenaFlightPath(this.rescueFlightWaypoints, t, this.rescueWingPos);
      // Descend smoothly on final approach onto the safe sanctuary platform inside the arena
      if (t > 0.72) {
        const descP = (t - 0.72) / 0.28;
        const descEase = descP * descP * (3 - 2 * descP);
        this.rescueWingPos.x = THREE.MathUtils.lerp(
          this.rescueWingPos.x,
          rescuePos.x,
          descEase,
        );
        this.rescueWingPos.z = THREE.MathUtils.lerp(
          this.rescueWingPos.z,
          rescuePos.z,
          descEase,
        );
        this.rescueWingPos.y = THREE.MathUtils.lerp(
          this.rescueWingPos.y,
          rescuePos.y + 1.85,
          descEase,
        );
      }
      clampPos(this.rescueWingPos, 1.7);

      const vx = this.rescueWingPos.x - this.rescuePrevWingPos.x;
      const vy = this.rescueWingPos.y - this.rescuePrevWingPos.y;
      const vz = this.rescueWingPos.z - this.rescuePrevWingPos.z;
      const horizV = Math.max(0.001, Math.hypot(vx, vz));
      const yaw = horizV > 0.01 ? Math.atan2(vx, vz) : facingYaw;
      const pitch = THREE.MathUtils.clamp(-vy / horizV * 0.45, -0.32, 0.32);
      const bank = Math.sin(elapsed * 2.5) * 0.12;
      this.playerRotY = yaw;

      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: true,
        carrying: true,
        wingWorldPos: this.rescueWingPos,
        wingYaw: yaw,
        wingPitch: pitch,
        wingBank: bank,
        flapSpeed: 1.45,
      });
      if (this.shadows.getCarryPlayerWorldPos(_carryPos)) {
        this.playerPos.copy(_carryPos);
      }

      this.rescueFlapAudioTick += delta;
      if (this.rescueFlapAudioTick >= 0.25) {
        this.rescueFlapAudioTick = 0;
        this.audio.playRescueWingFlap();
      }
      this.rescueTrailTick += delta;
      if (this.rescueTrailTick >= 0.06) {
        this.rescueTrailTick = 0;
        this.combatVfx.spawnRescueFlightTrail(this.rescueWingPos);
      }

      if (this.rescueTimer >= dur) {
        this.rescuePhase = 'healing';
        this.rescueTimer = 0;
        this.playerPos.copy(rescuePos);
        this.playerRotY = facingYaw;
        this.isGrounded = true;
        this.character.setSpecialBodyPose('healing');
        this.rescuePreHealHp = this.hp;
        this.audio.playShadowHealAura();
        this.combatVfx.spawnShadowHealingAura(this.playerPos);
        this.emitHud();
      }
    } else if (this.rescuePhase === 'healing') {
      const dur = inSecond && this.rescueIsIntroMode ? 2.1 : 3.0;
      const p = Math.min(1, this.rescueTimer / dur);
      const healCurve = 1 - Math.pow(1 - p, 2);
      this.playerPos.copy(rescuePos);
      this.playerRotY = facingYaw;
      this.rescueWingPos.set(
        rescuePos.x + Math.cos(elapsed * 1.25) * 2.45,
        rescuePos.y + 1.95 + Math.sin(elapsed * 2.4) * 0.24,
        rescuePos.z + Math.sin(elapsed * 1.25) * 1.95,
      );
      clampPos(this.rescueWingPos, 1.5);
      const lookYaw = Math.atan2(
        this.playerPos.x - this.rescueWingPos.x,
        this.playerPos.z - this.rescueWingPos.z,
      );
      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: true,
        carrying: false,
        wingWorldPos: this.rescueWingPos,
        wingYaw: lookYaw,
        wingPitch: 0.04,
        wingBank: 0,
        flapSpeed: 0.92,
      });

      // Apply direct heal capped at Nebula Wing rank % (up to 25% at SSS)
      this.hp = Math.min(this.maxHp, THREE.MathUtils.lerp(this.rescuePreHealHp, this.rescueTargetHp, healCurve));

      this.rescueHealVfxTick += delta;
      if (this.rescueHealVfxTick >= 0.16) {
        this.rescueHealVfxTick = 0;
        this.combatVfx.spawnShadowHealingAura(this.playerPos);
      }

      if (this.rescueTimer >= dur) {
        this.hp = Math.min(this.maxHp, this.rescueTargetHp);
        this.rescuePhase = 'pickup_return';
        this.rescueTimer = 0;
        this.character.setSpecialBodyPose('carried');
        this.audio.playRescueTransformCry();
        this.callbacks.onToast(`تم تطبيق الشفاء المباشر (+${this.rescueHealPctLabel})! العودة إلى القتال!`);
        this.emitHud();
      }
    } else if (this.rescuePhase === 'pickup_return') {
      const dur = 0.55;
      const p = Math.min(1, this.rescueTimer / dur);
      const ease = p * p * (3 - 2 * p);
      const firstReturn = this.rescueReturnWaypoints[0] ?? rescuePos;
      _wingTargetPos.set(
        THREE.MathUtils.lerp(rescuePos.x, firstReturn.x, ease),
        THREE.MathUtils.lerp(rescuePos.y + 1.85, firstReturn.y, ease),
        THREE.MathUtils.lerp(rescuePos.z, firstReturn.z, ease),
      );
      this.rescueWingPos.copy(_wingTargetPos);
      clampPos(this.rescueWingPos, 1.75);
      const flightYaw = Math.atan2(
        this.rescueReturnArenaPos.x - rescuePos.x,
        this.rescueReturnArenaPos.z - rescuePos.z,
      );
      this.playerRotY = flightYaw;
      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: true,
        carrying: true,
        wingWorldPos: this.rescueWingPos,
        wingYaw: flightYaw,
        wingPitch: -0.18,
        wingBank: 0,
        flapSpeed: 1.55,
      });
      if (this.shadows.getCarryPlayerWorldPos(_carryPos)) {
        this.playerPos.copy(_carryPos);
      }
      if (this.rescueTimer >= dur) {
        this.rescuePhase = 'flying_to_battle';
        this.rescueTimer = 0;
        this.emitHud();
      }
    } else if (this.rescuePhase === 'flying_to_battle') {
      const dur = 2.1;
      const t = Math.min(1, this.rescueTimer / dur);
      sampleArenaFlightPath(this.rescueReturnWaypoints, t, this.rescueWingPos);
      if (t > 0.72) {
        const descP = (t - 0.72) / 0.28;
        const descEase = descP * descP * (3 - 2 * descP);
        this.rescueWingPos.x = THREE.MathUtils.lerp(
          this.rescueWingPos.x,
          this.rescueReturnArenaPos.x,
          descEase,
        );
        this.rescueWingPos.z = THREE.MathUtils.lerp(
          this.rescueWingPos.z,
          this.rescueReturnArenaPos.z,
          descEase,
        );
        this.rescueWingPos.y = THREE.MathUtils.lerp(
          this.rescueWingPos.y,
          this.rescueReturnArenaPos.y + 2.2,
          descEase,
        );
      }
      clampPos(this.rescueWingPos, 1.7);

      const vx = this.rescueWingPos.x - this.rescuePrevWingPos.x;
      const vy = this.rescueWingPos.y - this.rescuePrevWingPos.y;
      const vz = this.rescueWingPos.z - this.rescuePrevWingPos.z;
      const horizV = Math.max(0.001, Math.hypot(vx, vz));
      const yaw = horizV > 0.01 ? Math.atan2(vx, vz) : facingYaw;
      const pitch = THREE.MathUtils.clamp(-vy / horizV * 0.45, -0.32, 0.32);
      const bank = -Math.sin(elapsed * 2.5) * 0.12;
      this.playerRotY = yaw;

      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: true,
        carrying: true,
        wingWorldPos: this.rescueWingPos,
        wingYaw: yaw,
        wingPitch: pitch,
        wingBank: bank,
        flapSpeed: 1.4,
      });
      if (this.shadows.getCarryPlayerWorldPos(_carryPos)) {
        this.playerPos.copy(_carryPos);
      }

      this.rescueFlapAudioTick += delta;
      if (this.rescueFlapAudioTick >= 0.26) {
        this.rescueFlapAudioTick = 0;
        this.audio.playRescueWingFlap();
      }
      this.rescueTrailTick += delta;
      if (this.rescueTrailTick >= 0.06) {
        this.rescueTrailTick = 0;
        this.combatVfx.spawnRescueFlightTrail(this.rescueWingPos);
      }

      if (this.rescueTimer >= dur) {
        this.rescuePhase = 'landing';
        this.rescueTimer = 0;
        this.combatVfx.spawnRescueTransformBurst(this.rescueReturnArenaPos);
        this.audio.playLand('stone');
        this.character.setSpecialBodyPose(null);
      }
    } else if (this.rescuePhase === 'landing') {
      const dur = 0.45;
      const p = Math.min(1, this.rescueTimer / dur);
      this.playerPos.copy(this.rescueReturnArenaPos);
      this.rescueWingPos.set(
        this.rescueReturnArenaPos.x + 2.2,
        arenaCenter.y + THREE.MathUtils.lerp(2.2, 0.85, p),
        this.rescueReturnArenaPos.z + 1.6,
      );
      clampPos(this.rescueWingPos, 1.5);
      this.shadows.setRescueControlOverride({
        active: true,
        phase: this.rescuePhase,
        transformed: p < 0.72,
        carrying: false,
        wingWorldPos: this.rescueWingPos,
        wingYaw: this.playerRotY,
        wingPitch: 0,
        wingBank: 0,
        flapSpeed: 1.1,
      });
      if (this.rescueTimer >= dur) {
        const wasIntroRescue = this.rescueIsIntroMode;
        this.resetRescueSequenceState();
        this.playerVel.set(0, 0, 0);
        this.isGrounded = true;
        if (inSecond) {
          this.playerRotY = Math.PI;
          this.cameraYaw = 0;
          if (wasIntroRescue) {
            this.rescueUsedForCurrentBoss = false;
          }
          this.callbacks.onToast(`عدت إلى القتال بعد شفاء +${this.rescueHealPctLabel}! واجه ملك الظلام!`);
        } else {
          this.callbacks.onToast(`عدت إلى المعركة بعد شفاء +${this.rescueHealPctLabel}! استكمل قتال العملاق المؤسس!`);
        }
        this.emitHud();
      }
    }
  }

  private getXpForNextLevel(lvl = this.level): number {
    return lvl * 250;
  }

  private grantEarnedCoins(baseAmount: number): number {
    if (baseAmount <= 0) return 0;
    const coins2x = this.coinsBoost2xRemainingSec > 0 ? 2 : 1;
    const lifelongMult = 1 + Math.max(0, this.lifelongCoinBonusPct) / 100;
    const effective = Math.round(baseAmount * coins2x * lifelongMult);
    this.coins += effective;
    return effective;
  }

  private grantXp(amount: number, suppressLevelUpSave = false, ignoreBoost = false): boolean {
    if (amount <= 0) return false;
    const effectiveXp =
      !ignoreBoost && this.xpBoost2xRemainingSec > 0
        ? Math.round(amount * 2)
        : Math.round(amount);
    this.xp += effectiveXp;
    let leveledUp = false;
    while (this.xp >= this.getXpForNextLevel(this.level)) {
      this.xp -= this.getXpForNextLevel(this.level);
      this.level += 1;
      leveledUp = true;
    }
    this.shadows.setPlayerLevel(this.level);
    if (
      this.level >= 5 &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      this.war.tryTriggerSuddenLevel5Attack(this.level, false)
    ) {
      this.defense.setPaused(false);
    }
    if (this.level >= 10) {
      this.unlockedAchievements.add('ach-level-10');
    }
    if (this.level >= TOJI_TRIGGER_LEVEL) {
      this.tryAutoTriggerTojiInvasion();
    }
    this.evaluatePlayerRankPromotions(true);
    if (leveledUp) {
      this.emitHud();
      if (!suppressLevelUpSave || leveledUp) {
        this.callbacks.onProgressChanged(true);
      }
    }
    return leveledUp;
  }

  private tryAutoTriggerTojiInvasion(): boolean {
    const inSurfaceCity =
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      !this.inCityConquest;
    const triggeredNow = this.tojiInvasion.tryAutoTriggerAtLevel(
      this.level,
      inSurfaceCity,
      this.physics,
    );
    if (!triggeredNow) return false;

    this.tojiLastSavedHp = TOJI_INVASION_MAX_HP;
    this.militaryBase.activateAlarm('تحذير: غزو TOJI INVASION في المدينة والقاعدة العسكرية!', 32);
    this.audio.playWarHorn();
    this.audio.playBossSlam();
    this.triggerImpactFrame('execution', 'تحذير أحمر: غزو TOJI INVASION!', 0.45);
    this.cameraShake = Math.max(this.cameraShake, 0.72);
    this.stepRawCityLife(0);
    this.callbacks.onToast(
      'تحذير! وصلت للمستوى 20 وبدأ غزو TOJI (75,000,000 HP) — يهاجم المدينة والقاعدة والجنود، والسكان يهربون للملاجئ!',
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return true;
  }

  private handleTojiInvasionDefeated(): void {
    if (this.tojiInvasion.rewardClaimed) return;
    this.tojiInvasion.rewardClaimed = true;
    this.tojiLastSavedHp = 0;

    // Immediately stop invasion & alarm, while leaving building/wall damage intact for BUILD & REPAIR
    this.militaryBase.clearAlarm();
    this.stepRawCityLife(0);

    this.combatVfx.spawnBossShockwave(this.tojiInvasion.position.clone(), 0xe11d48, 15.0);
    this.cameraShake = Math.max(this.cameraShake, 0.85);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري — إيقاف غزو TOJI!', 0.48);
    this.audio.playVictoryFanfare();

    const xpEarned = 3_500;
    const shadowShardsEarned = 10;
    this.shadowShards += shadowShardsEarned;
    const leveledUp = this.grantXp(xpEarned, true);

    const dropEntries: BossVictoryRewards['dropEntries'] = [];

    // 1. TOJI CURSED SWORD (100% guaranteed, upgradable, prevent duplicate)
    let tojiCollectedCount = 0;
    const hadSword = this.inventory.some((i) => i.id === TOJI_CURSED_SWORD_ID);
    if (!hadSword) {
      const addedSword = this.addItemToInventory(TOJI_CURSED_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(addedSword, 1);
      tojiCollectedCount += 1;
    }
    dropEntries.push({
      item: TOJI_CURSED_SWORD_ITEM,
      obtained: !hadSword,
      chanceLabelAr: hadSword
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · سيف توجي اللعناتي (قابل للتطوير)',
    });

    // 2. TOJI HOODIE (100% guaranteed Rare hoodie, upgradable, prevent duplicate)
    const hadHoodie = this.inventory.some((i) => i.id === TOJI_HOODIE_ID);
    if (!hadHoodie) {
      const addedHoodie = this.addItemToInventory(TOJI_HOODIE_ITEM, 1);
      this.callbacks.onItemCollected(addedHoodie, 1);
      tojiCollectedCount += 1;
    }
    this.recordDailyMetric('defeat_bosses', 1);
    if (tojiCollectedCount > 0) this.recordDailyMetric('collect_resources', tojiCollectedCount);
    dropEntries.push({
      item: TOJI_HOODIE_ITEM,
      obtained: !hadHoodie,
      chanceLabelAr: hadHoodie
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · هودي توجي نادر (قابل للتطوير)',
    });

    // 3. TOJI SHADOW (100% guaranteed via EXTRACT — NEVER auto-added!)
    const hadShadow = this.shadows.hasTojiShadow();
    const tojiDefeatPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : this.tojiInvasion.position
    ).clone();
    tojiDefeatPos.y = Math.max(0.08, tojiDefeatPos.y);
    const spawnedTojiRemnant = !hadShadow
      ? this.shadows.spawnBossRemnant(TOJI_BOSS_SOURCE_ID, tojiDefeatPos, false)
      : false;
    if (spawnedTojiRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const tojiShadowItem: GameItem = {
      id: TOJI_SHADOW_ID,
      name: 'TOJI SHADOW',
      nameAr: 'TOJI SHADOW (ظل توجي)',
      rarity: 'Legendary',
      rarityAr: 'رتبة K · قاتل السحرة',
      category: 'other',
      description: 'Guaranteed TOJI SHADOW via EXTRACT (F) from TOJI INVASION (upgradable).',
      descriptionAr:
        'ظل توجي الحصري من حدث غزو TOJI — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.',
      buyPrice: 0,
      sellPrice: 0,
      quantity: 1,
      stats: {
        damage: TOJI_SHADOW_BASE_ATTACK,
        weightKg: 0,
      },
      specialAbility: null,
    };
    dropEntries.push({
      item: tojiShadowItem,
      obtained: hadShadow,
      chanceLabelAr: hadShadow
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
    });

    const rewards: BossVictoryRewards = {
      bossId: 'toji-boss',
      isFirstClear: true,
      titleAr: 'هزيمة TOJI — إيقاف الغزو الأسطوري!',
      accentTheme: 'crimson',
      shadowRewardNameAr: 'TOJI SHADOW (ظل توجي · قابل للاستخراج 100%)',
      footerSummaryAr: spawnedTojiRemnant
        ? 'توقف الغزو فوراً وعاد السكان بأمان — اقترب من بقايا ظل توجي واضغط F (EXTRACT) لاستخراجه وإضافته إلى الحقيبة وقائمة الظلال!'
        : 'توقف الغزو فوراً وعاد السكان بأمان — جميع الأضرار في الأسوار والمباني قابلة للإصلاح عبر قسم BUILD & REPAIR داخل القاعدة العسكرية.',
      guaranteedCoins: 0,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      totalCoinsEarned: 0,
      xpEarned,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned,
      dropEntries,
    };

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      spawnedTojiRemnant
        ? 'تمت هزيمة TOJI وإيقاف الغزو للأبد! اقترب من بقايا الظل واضغط F (EXTRACT) لاستخراج TOJI SHADOW (مضمون 100%)!'
        : 'تمت هزيمة TOJI وإيقاف الغزو للأبد! (+3,500 XP · +10 شظايا · TOJI CURSED SWORD · TOJI HOODIE)',
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private syncCharacterEquipment(): void {
    this.character.setEquippedGear(this.equipped);
  }

  private addItemToInventory(template: GameItem, amount = template.quantity || 1): GameItem {
    this.hudInventoryDirty = true;
    const isUniqueArtifact = Boolean(CITADEL_PASSIVE_ARTIFACT_SPECS[template.id]);
    const existing = this.inventory.find((i) => i.id === template.id);
    if (existing) {
      existing.quantity = isUniqueArtifact ? 1 : (existing.quantity || 1) + amount;
      return existing;
    }
    const added: GameItem = {
      ...template,
      stats: { ...template.stats },
      specialAbility: template.specialAbility ? { ...template.specialAbility } : null,
      quantity: isUniqueArtifact ? 1 : amount,
    };
    this.inventory.push(added);
    if (isUniqueArtifact) {
      this.syncPlayerDerivedStats(true);
    }
    return added;
  }

  private getActivePrompt(): ActivePromptInfo | null {
    if (this.inGojoVoidDomain) {
      return null;
    }
    if (this.inBossArena) {
      return this.bossArena.getArenaPrompt(
        this.playerPos,
        this.encounterCompletedForRun,
      );
    }
    if (this.inSecondBossWorld) {
      return this.secondBossGate.getArenaPrompt(this.playerPos);
    }
    if (this.inAstralDimension) {
      return this.astralPortalArena.getArenaExitPrompt(
        this.playerPos,
        this.astralTitanDefeated,
        this.shadows.hasAstralTitanRemnant(),
      );
    }
    if (this.inKPlusGateArena) {
      return this.kPlusGateArena.getArenaExitPrompt(this.playerPos);
    }
    if (this.inItachiArena) {
      return this.itachiArena.getArenaExitPrompt(this.playerPos);
    }
    if (this.inMuzanTunnel) {
      return this.muzanTunnelArena.getTunnelPrompt(this.playerPos);
    }
    if (this.inRagnaArena) {
      return this.isRagnaAmbushLocked()
        ? null
        : this.ragnaArena.getArenaExitPrompt(this.playerPos);
    }
    if (this.inRandomGateWorld) {
      return this.randomGates.getArenaExitPrompt(this.playerPos);
    }
    if (this.inCityConquest) {
      return this.cityConquest.getInsidePrompt(this.playerPos);
    }
    if (this.citadel.isInsideUpperFloor()) {
      return this.citadel.getActivePrompt(this.playerPos, this.isCitadelEntryUnlocked());
    }

    const citadelLobbyPrompt = this.citadel.getActivePrompt(
      this.playerPos,
      this.isCitadelEntryUnlocked(),
    );
    if (citadelLobbyPrompt) return citadelLobbyPrompt;

    const conquestPortalPrompt = this.cityConquest.getSurfacePrompt(this.playerPos);
    if (conquestPortalPrompt) return conquestPortalPrompt;

    const portalPrompt = this.bossArena.getSurfacePrompt(this.playerPos);
    if (portalPrompt) return portalPrompt;

    const secondGatePrompt = this.secondBossGate.getCityPrompt(this.playerPos);
    if (secondGatePrompt) return secondGatePrompt;

    const astralPortalPrompt = this.astralPortalArena.getCityPortalPrompt(
      this.playerPos,
      (IS_DEVELOPER_TEST_MODE || this.astralTitan.portalUnlocked) && !this.astralTitan.isPortalTransitionActive(),
    );
    if (astralPortalPrompt) return astralPortalPrompt;

    const ragnaPrompt = this.ragnaArena.getCityPrompt(this.playerPos);
    if (ragnaPrompt) return ragnaPrompt;

    const muzanTunnelPrompt = this.muzanTunnelArena.getCityPrompt(this.playerPos);
    if (muzanTunnelPrompt) return muzanTunnelPrompt;

    const itachiPrompt = this.itachiArena.getCityPrompt(this.playerPos);
    if (itachiPrompt) return itachiPrompt;

    const randomGatePrompt = this.randomGates.getSurfacePrompt(this.playerPos);
    if (randomGatePrompt) return randomGatePrompt;

    const milPrompt = this.militaryBase.getNearestPrompt(this.playerPos);
    if (milPrompt) return milPrompt;

    const warPrompt = this.war.getNearestPrompt(this.playerPos);
    if (warPrompt) return warPrompt;

    const customPrompt = this.customMap.getNearestPrompt(this.playerPos);
    if (customPrompt) return customPrompt;

    const bPrompt = this.buildings.getNearestPrompt(this.playerPos);
    if (bPrompt) return bPrompt;

    const housePrompt = this.playerHouses.getNearestPrompt(this.playerPos);
    if (housePrompt) return housePrompt;

    const npc = this.npcs.findTalkTarget(this.playerPos);
    if (npc) {
      return {
        id: `npc-${npc.id}`,
        kind: 'npc',
        labelAr: `اضغط F · التحدث مع ${npc.nameAr}`,
        sublabelAr: npc.roleAr,
        npcId: npc.id,
      };
    }
    return null;
  }

  public enterBossArena(seamlessFromGate = false): void {
    this.audio.resume();
    this.inBossArena = true;
    this.syncZoneVisibility();
    this.bossGateEntryPhase = 'idle';
    this.bossGateEntryTimer = 0;
    this.bossArena.setSurfaceGateOpen(false, true);
    this.resetRescueSequenceState();
    this.rescueUsedForCurrentBoss = false;
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;
    this.bossDefeatCinematicTimer = 0;
    this.giantInvasionTriggeredForRun = false;
    this.foundingShadowExtractedForRun = false;
    this.encounterCompletedForRun = false;
    this.bossRewardGrantedForRun = false;
    this.bossRewardRunSeq += 1;
    this.activeFounderRunRewardId = `founder-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.founderShardRewardAwardedForRun = false;
    this.rewardedGiantIdsForRun.clear();
    this.giantInvasionSinkProgress = 0;
    this.bossArena.setGateLocked(false);
    this.bossArena.setEnragedAtmosphere(false);
    this.firstGuardian.resetToDormant();
    this.giantInvasion.reset(this.bossArena);
    this.audio.resetBossRoarSequence();
    this.audio.resetBossTransformationSequence();
    this.audio.stopFoundingBattleMusic();

    this.physics.setBounds(
      { minX: -27, maxX: 27, minZ: -206, maxZ: -145 },
      -39.5,
      -40,
    );
    this.atmosphere.setUndergroundArenaMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(ARENA_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = seamlessFromGate ? 0.16 : 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    if (seamlessFromGate) {
      // Snap camera smoothly close over shoulder behind Arena entrance for zero-cut transition
      this.effectiveCamDistance = 2.65;
      this.currentCamPos.set(
        this.playerPos.x,
        this.playerPos.y + 1.55 + Math.sin(0.16) * 2.65,
        this.playerPos.z + Math.cos(0.16) * 2.65,
      );
      this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z - 2.4);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    }

    this.shadows.clearArenaRemnants();
    this.varkonShadowRemnantSpawnedForRun = false;
    this.currentBossRunIsFirstClear = false;
    this.shadows.syncPlayerZoneTransition(this.playerPos, true);
    this.shadows.ensureSRankCombatReady(this.playerPos, true);

    if (!seamlessFromGate) {
      this.audio.playDoorOpen();
    }
    this.callbacks.onToast('دخلت عرين العملاق المهاجم · تقدم نحو الساحة');
    this.emitHud();
  }

  public startBossGateCinematicEntry(): void {
    if (
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      this.bossGateEntryPhase !== 'idle' ||
      this.shadows.isFoundingSummonCinematicActive() ||
      this.rescuePhase !== 'idle'
    ) {
      return;
    }
    this.audio.resume();
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.bossGateEntryPhase = 'opening';
    this.bossGateEntryTimer = 0;
    this.bossGateStepTick = 0;
    this.bossGateStartPos.copy(this.playerPos);
    this.bossArena.setSurfaceGateOpen(true);
    this.bossArena.triggerBluePulse(1.8);
    this.audio.playDoorOpen();
    this.emitHud();
  }

  public exitBossArena(): void {
    this.audio.resume();
    this.inBossArena = false;
    this.syncZoneVisibility();
    this.bossGateEntryPhase = 'idle';
    this.bossGateEntryTimer = 0;
    this.bossArena.setSurfaceGateOpen(false, true);
    this.resetRescueSequenceState();
    this.rescueUsedForCurrentBoss = false;
    this.audio.stopBossRoar();
    this.audio.stopBossTransformationAudio();
    this.audio.stopBossBattleMusic();
    this.bossArena.setEnragedAtmosphere(false);
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;
    this.bossDefeatCinematicTimer = 0;
    this.giantInvasionTriggeredForRun = false;
    this.foundingShadowExtractedForRun = false;
    this.encounterCompletedForRun = false;
    this.bossRewardGrantedForRun = false;
    this.activeFounderRunRewardId = null;
    this.founderShardRewardAwardedForRun = false;
    this.rewardedGiantIdsForRun.clear();
    this.giantInvasionSinkProgress = 0;
    this.bossArena.setGateLocked(false);
    this.firstGuardian.resetToDormant();
    this.giantInvasion.reset(this.bossArena);
    this.shadows.clearArenaRemnants();
    this.varkonShadowRemnantSpawnedForRun = false;

    this.physics.resetCityBounds();
    this.atmosphere.setUndergroundArenaMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(SURFACE_RETURN_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = 0;
    this.cameraYaw = Math.PI;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.shadows.syncPlayerZoneTransition(this.playerPos, false);

    this.audio.playDoorOpen();
    this.callbacks.onToast('عدت إلى رحاب مدينة كيرو');
    this.emitHud();
  }

  public startSecondBossGateEntry(): void {
    if (
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.shadows.isFoundingSummonCinematicActive() ||
      this.rescuePhase !== 'idle'
    ) {
      return;
    }
    this.audio.resume();
    this.audio.preloadDarknessVoices();
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.secondGateTransitionPhase = 'activating';
    this.secondGateTransitionTimer = 0;
    this.secondGateStepTick = 0;
    this.secondGateStartPos.copy(this.playerPos);
    this.secondBossGate.triggerGateActivationPulse(2.0);
    this.audio.playSecondGateActivate();
    this.cameraShake = Math.max(this.cameraShake, 0.22);
    this.emitHud();
  }

  private applyAstralDimensionAtmosphere(shadowsEnabled: boolean): void {
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      shadowsEnabled,
      this.isSoftwareGl,
    );
    this.scene.background = _astralBgColor;
    this.setSceneFogExp2(0x130826, 0.0028);
  }

  public enterAstralDimension(): void {
    if (this.inAstralDimension) return;
    this.audio.resume();
    this.inAstralDimension = true;
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      ASTRAL_ARENA_BOUNDS,
      ASTRAL_ARENA_CENTER.y,
      ASTRAL_ARENA_CENTER.y,
    );
    this.applyAstralDimensionAtmosphere(this.settings.shadowsEnabled);

    this.playerPos.copy(ASTRAL_ARENA_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI; // Face North (-Z) toward Astral Titan & dimensional portal
    this.cameraYaw = 0;
    this.cameraPitch = 0.2;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    // Move boss into separate 3D Astral Dimension preserving EXACT remaining HP
    if (!this.astralTitanDefeated) {
      this.astralTitan.placeInDimension(true);
      this.astralPortalArena.setDangerIntensity(this.astralTitan.phase === 3 ? 1.0 : 0.0);
    } else {
      this.astralTitan.inDimension = true;
      this.astralPortalArena.setDangerIntensity(0);
    }

    // Snap third-person camera immediately behind player inside the dimension (avoids 196m sweep)
    const isCompactViewport = this.renderer.domElement.clientWidth < 768;
    const initDist = isCompactViewport ? 5.6 : 5.4;
    this.effectiveCamDistance = initDist;
    const cosPitch = Math.cos(this.cameraPitch);
    this.currentCamPos.set(
      this.playerPos.x,
      Math.max(
        ASTRAL_ARENA_CENTER.y + 1.6,
        this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * initDist,
      ),
      this.playerPos.z + cosPitch * initDist,
    );
    const lookBossX = !this.astralTitanDefeated
      ? THREE.MathUtils.lerp(this.playerPos.x, this.astralTitan.position.x, 0.14)
      : this.playerPos.x;
    const lookBossZ = !this.astralTitanDefeated
      ? THREE.MathUtils.lerp(this.playerPos.z, this.astralTitan.position.z, 0.14)
      : this.playerPos.z - 2.0;
    this.currentLookAt.set(lookBossX, this.playerPos.y + 1.85, lookBossZ);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // Pull ALL summoned shadows into the Astral Dimension arena right alongside the player
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);
    this.astralPortalArena.triggerPortalSurge(1.8);
    this.syncZoneVisibility();

    // Start dedicated Pixabay Astral Titan music ONLY while boss is still alive
    if (!this.astralTitanDefeated) {
      this.audio.startAstralTitanMusic();
      this.callbacks.onToast(
        `دخلت العالم البُعدي مع جميع ظلالك! تستمر المعركة من ${Math.round(this.astralTitan.hp).toLocaleString()} HP`,
      );
    } else {
      this.audio.setAstralDimensionAmbienceMuted(true);
      this.callbacks.onToast('دخلت العالم البُعدي للعملاق النجمي');
    }
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private respawnAstralTitanInCity(silent = false): void {
    this.astralTitan.respawnInCity();
    this.astralTitanDefeated = false;
    this.astralLastSavedHp = ASTRAL_TITAN_MAX_HP;
    this.astralRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeAstralRunRewardId = `astral-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.astralPortalArena.setCityPortalOpen(IS_DEVELOPER_TEST_MODE, true);
    this.astralPortalArena.setDangerIntensity(0);
    this.syncZoneVisibility();
    if (!silent) {
      this.callbacks.onToast(
        'عاد العملاق النجمي ASTRAL TITAN للظهور في الساحة الجنوبية بكامل صحته (10,000,000 HP)!',
      );
    }
  }

  public exitAstralDimension(): void {
    if (!this.inAstralDimension) return;
    this.audio.resume();
    this.inAstralDimension = false;
    this.audio.stopAstralTitanMusic();
    this.astralPortalArena.setDangerIntensity(0);
    this.astralTitan.clearAllFx();

    this.physics.resetCityBounds();
    this.atmosphere.setSecondBossWorldMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(ASTRAL_CITY_RETURN_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    // Snap camera immediately at city return spawn to avoid sweeping 196m upward
    const exitDist = Math.max(3.6, this.cameraDistance);
    this.effectiveCamDistance = exitDist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * exitDist,
      this.playerPos.z + Math.cos(this.cameraPitch) * exitDist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // Return all summoned shadows alongside the player to the city
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);

    // If boss was defeated inside dimension and player exited before extracting, place remnant safely near return edge
    if (
      this.astralTitanDefeated &&
      !this.astralTitanShadowExtracted &&
      !this.shadows.hasAstralTitanShadow()
    ) {
      this.shadows.spawnAstralTitanRemnant(
        new THREE.Vector3(ASTRAL_CITY_RETURN_SPAWN.x + 2.4, 0.12, ASTRAL_CITY_RETURN_SPAWN.z - 2.6),
        false,
      );
    }

    if (this.astralTitanDefeated) {
      this.respawnAstralTitanInCity(false);
    } else {
      this.astralPortalArena.setCityPortalOpen(
        this.astralTitan.portalUnlocked || IS_DEVELOPER_TEST_MODE,
        true,
      );
      this.syncZoneVisibility();
      this.astralLastSavedHp = Math.round(this.astralTitan.hp);
    }
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private isRagnaAmbushLocked(): boolean {
    return this.inRagnaArena && this.ragnaAmbushPhase !== 'idle';
  }

  public enterRagnaArena(): void {
    if (this.inRagnaArena) return;
    this.audio.resume();
    this.inRagnaArena = true;
    this.ragnaAmbushPhase = 'ambush_kicking';
    this.ragnaAmbushTimer = 0;
    this.ragnaAmbushKickApplied = false;
    this.ragnaDefeatLock = false;

    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;
    this.resetRescueSequenceState();
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      RAGNA_ARENA_BOUNDS,
      RAGNA_ARENA_FLOOR_Y - 12,
      RAGNA_ARENA_FLOOR_Y,
    );
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.scene.background = _ragnaBgColor;
    this.setSceneFogExp2(0x16050c, 0.004);

    this.playerPos.copy(RAGNA_ARENA_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI; // Facing North (-Z) along the corridor
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.syncZoneVisibility();
    this.ragnaBoss.beginCorridorAmbush(this.ragnaCallbacks);
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);

    // Frame camera behind RAGNA & player so the surprise kick down the corridor is dramatically visible
    this.effectiveCamDistance = 5.4;
    this.currentCamPos.set(
      this.playerPos.x + 1.55,
      RAGNA_ARENA_FLOOR_Y + 2.35,
      this.playerPos.z + 5.1,
    );
    this.currentLookAt.set(
      this.playerPos.x,
      RAGNA_ARENA_FLOOR_Y + 1.55,
      this.playerPos.z - 2.2,
    );
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.callbacks.onToast('تحذير! ظهر راغنا خلفك في الممر السري تحت الأرض!');
    this.emitHud();
  }

  private handleRagnaAmbushKickImpact(bossPos: THREE.Vector3): void {
    if (!this.inRagnaArena || this.ragnaAmbushKickApplied) return;
    this.ragnaAmbushKickApplied = true;
    this.ragnaAmbushPhase = 'ambush_flying';
    this.playerVel.set(0, 8.6, -29.5);
    this.isGrounded = false;

    // Non-lethal surprise kick damage so the battle starts cleanly
    if (!(this.isOwnerAccount && this.ownerGodMode)) {
      const kickDmg = Math.min(25, Math.max(8, Math.round(this.maxHp * 0.1)));
      this.hp = Math.max(15, this.hp - kickDmg);
    }

    this.cameraShake = Math.max(this.cameraShake, 0.85);
    this.audio.playBossSlam();
    this.combatVfx.spawnBossShockwave(bossPos.clone(), 0xf43f5e, 5.4);
    this.triggerImpactFrame('execution', 'غدر راغنا! ركلة الممر السري!', 0.28);
    this.emitHud();
  }

  private completeRagnaAmbushToFight(): void {
    if (!this.inRagnaArena || this.ragnaAmbushPhase === 'idle') return;
    this.ragnaAmbushPhase = 'idle';
    this.ragnaAmbushTimer = 0;
    if (this.playerPos.z > -953.5) {
      this.playerPos.z = -954.2;
    }
    this.playerPos.y = RAGNA_ARENA_FLOOR_Y;
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);

    this.ragnaBoss.startOfficialBattle(this.ragnaCallbacks);
    this.audio.startSecondBossMusic();
    this.audio.setSecondBossMusicIntensity('enraged');
    this.callbacks.onToast('وصلت إلى نهاية الممر! بدأ قتال الزعيم راغنا رسمياً (50,000,000 HP)!');
    this.emitHud();
  }

  public exitRagnaArena(): void {
    if (!this.inRagnaArena) return;
    this.audio.resume();
    this.inRagnaArena = false;
    this.ragnaAmbushPhase = 'idle';
    this.ragnaAmbushTimer = 0;
    this.ragnaAmbushKickApplied = false;
    this.ragnaDefeatLock = false;
    this.ragnaBoss.setArenaActive(false);
    this.audio.stopSecondBossMusic(true);

    this.physics.resetCityBounds();
    this.atmosphere.setSecondBossWorldMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(RAGNA_SURFACE_RETURN_POS);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI / 2;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    const exitDist = Math.max(3.6, this.cameraDistance);
    this.effectiveCamDistance = exitDist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * exitDist,
      this.playerPos.z + Math.cos(this.cameraPitch) * exitDist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
    this.syncZoneVisibility();
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  public enterMuzanTunnel(): void {
    if (this.inMuzanTunnel || this.inKPlusGateArena) return;
    this.audio.resume();
    this.standUpFromSofa();
    this.inMuzanTunnel = true;
    this.inCityConquest = false;
    this.muzanDefeatLock = false;

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.animeComboTarget = null;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    if (this.muzanGuard.isAlive()) {
      this.muzanTunnelArena.setDoorUnlocked(IS_DEVELOPER_TEST_MODE, true);
      if (!this.activeMuzanRunId) {
        this.bossRewardRunSeq += 1;
        this.activeMuzanRunId = `muzan-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
      }
    } else {
      this.muzanTunnelArena.setDoorUnlocked(true, true);
    }

    this.physics.setBounds(
      MUZAN_TUNNEL_BOUNDS,
      MUZAN_TUNNEL_FLOOR_Y - 12,
      MUZAN_TUNNEL_FLOOR_Y,
    );
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.scene.background = _muzanBgColor;
    this.setSceneFogExp2(0x13040a, 0.0052);

    this.playerPos.copy(MUZAN_TUNNEL_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.syncZoneVisibility();
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);

    const dist = Math.max(4.4, this.cameraDistance);
    this.effectiveCamDistance = dist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.9 + Math.sin(this.cameraPitch) * dist,
      this.playerPos.z + Math.cos(this.cameraPitch) * dist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z - 2.0);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.callbacks.onToast(
      this.muzanGuard.isAlive()
        ? 'دخلت النفق السري تحت KIRO CITY — اهزم الحارس موزان (S-RANK) لفتح الباب الضخم نحو بوابة K+!'
        : 'دخلت النفق السري — الباب الضخم مفتوح الآن نحو بوابة K+!',
    );
    this.emitHud();
  }

  public exitMuzanTunnel(): void {
    if (!this.inMuzanTunnel) return;
    this.audio.resume();
    this.inMuzanTunnel = false;

    this.physics.resetCityBounds();
    this.atmosphere.setSecondBossWorldMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(MUZAN_TUNNEL_SURFACE_RETURN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    const exitDist = Math.max(3.6, this.cameraDistance);
    this.effectiveCamDistance = exitDist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * exitDist,
      this.playerPos.z + Math.cos(this.cameraPitch) * exitDist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
    this.syncZoneVisibility();
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private handleMuzanGuardDefeated(defeatPos: THREE.Vector3): void {
    if (
      this.muzanDefeatLock ||
      this.muzanGuard.getStatus() !== 'defeated' ||
      this.muzanGuard.getHp() > 0
    ) {
      return;
    }

    if (!this.activeMuzanRunId) {
      this.bossRewardRunSeq += 1;
      this.activeMuzanRunId = `muzan-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    }
    const runRewardId = this.activeMuzanRunId;
    if (this.claimedBossShardRewardIds.has(runRewardId)) {
      this.muzanDefeatLock = true;
      return;
    }

    // Strict per-defeat idempotency lock BEFORE mutating XP, shards, or inventory
    this.muzanDefeatLock = true;
    this.claimedBossShardRewardIds.add(runRewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.activeMuzanRunId = null;

    this.muzanTunnelArena.setDoorUnlocked(true);
    this.callbacks.onGateAppeared?.('ظهرت بوابة K+ في النفق السري!');
    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos.clone(), 0xe11d48, 9.8);
    this.cameraShake = Math.max(this.cameraShake, 0.72);
    this.triggerImpactFrame('boss-defeat', 'هزيمة موزان (S-RANK) — انفتح الطريق إلى بوابة K+!', 0.42);
    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();

    const isFirstClear = this.muzanGuardClearCount === 0;
    this.muzanGuardClearCount += 1;
    this.unlockedAchievements.add('ach-muzan-guard');

    const xpEarned =
      this.xpBoost2xRemainingSec > 0 ? MUZAN_XP_REWARD * 2 : MUZAN_XP_REWARD;
    const shadowShardsEarned = MUZAN_SHADOW_SHARDS_REWARD;
    this.shadowShards += shadowShardsEarned;
    const leveledUp = this.grantXp(MUZAN_XP_REWARD, true);

    // Add both 10-minute boosts directly to inventory WITHOUT auto-activating them
    const addedCoinsBoost = this.addItemToInventory(COINS_BOOST_2X_10M_ITEM, 1);
    this.callbacks.onItemCollected(addedCoinsBoost, 1);

    const addedXpBoost = this.addItemToInventory(XP_BOOST_2X_10M_ITEM, 1);
    this.callbacks.onItemCollected(addedXpBoost, 1);

    const addedChest = this.addItemToInventory(S_RANK_CHEST_RARE_ITEM, 1);
    this.callbacks.onItemCollected(addedChest, 1);

    // 1x Guaranteed MUZAN TOKEN every defeat
    const addedMuzanToken = this.addItemToInventory(MUZAN_TOKEN_ITEM, 1);
    this.callbacks.onItemCollected(addedMuzanToken, 1);

    this.recordDailyMetric('defeat_bosses', 1);
    this.recordDailyMetric('complete_gates', 1);
    this.recordDailyMetric('collect_resources', 4);

    // 100% Guaranteed MUZAN SHADOW via EXTRACT (K+ rank, non-duplicating, NEVER auto-added!)
    const hadMuzanShadow = this.shadows.hasMuzanShadow();
    const muzanRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    muzanRemnantPos.y = MUZAN_TUNNEL_FLOOR_Y;
    const spawnedMuzanRemnant = !hadMuzanShadow
      ? this.shadows.spawnBossRemnant(MUZAN_BOSS_SOURCE_ID, muzanRemnantPos, true)
      : false;
    if (spawnedMuzanRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const muzanAtkText = MUZAN_SHADOW_BASE_ATTACK.toLocaleString('en-US');
    const muzanShadowPreviewItem: GameItem = {
      id: MUZAN_SHADOW_ID,
      name: 'MUZAN SHADOW (K+)',
      nameAr: 'ظل موزان (MUZAN · رتبة K+)',
      rarity: 'Legendary',
      rarityAr: 'رتبة K+ · DEMONIC EXPANSION',
      category: 'other',
      description:
        `Guaranteed K+ Rank Muzan Shadow via EXTRACT (100%) with DEMONIC EXPANSION ability and ${muzanAtkText} base damage (upgradable).`,
      descriptionAr:
        `ظل موزان المضمون برتبة K+ — يُستخرج عبر EXTRACT (100%) ويُضاف للحقيبة وقائمة الظلال بضرر أساسي ${muzanAtkText} وقدرة DEMONIC EXPANSION.`,
      buyPrice: 0,
      sellPrice: 0,
      quantity: 1,
      stats: {
        damage: MUZAN_SHADOW_BASE_ATTACK,
        weightKg: 0,
      },
      specialAbility: null,
    };

    const dropEntries: BossRewardDropEntry[] = [
      {
        item: { ...MUZAN_TOKEN_ITEM },
        obtained: true,
        chanceLabelAr: '100% مضمون عند كل هزيمة · 3 منه + 2,000,000 د.س لـ MUZAN TWIN BLADES',
      },
      {
        item: muzanShadowPreviewItem,
        obtained: hadMuzanShadow,
        chanceLabelAr: hadMuzanShadow
          ? '100% مضمون · مملوك مسبقاً (رتبة K+ · قابل للتطوير)'
          : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
      },
      {
        item: { ...COINS_BOOST_2X_10M_ITEM },
        obtained: true,
        chanceLabelAr: 'أُضيف للمخزون · تفعيل يدوي وقت ما تشاء (10 دقائق)',
      },
      {
        item: { ...XP_BOOST_2X_10M_ITEM },
        obtained: true,
        chanceLabelAr: 'أُضيف للمخزون · تفعيل يدوي وقت ما تشاء (10 دقائق)',
      },
      {
        item: { ...S_RANK_CHEST_RARE_ITEM },
        obtained: true,
        chanceLabelAr: '100% مضمون · صندوق S-RANK نادر في المخزون',
      },
    ];

    const rewards: BossVictoryRewards = {
      bossId: 'muzan-guard',
      isFirstClear,
      titleAr: 'هزيمة الحارس موزان (S-RANK) — انفتح الطريق نحو بوابة K+!',
      accentTheme: 'crimson',
      shadowRewardNameAr: 'MUZAN SHADOW (رتبة K+ · مضمون 100% عبر EXTRACT)',
      footerSummaryAr: spawnedMuzanRemnant
        ? `انفتح الباب الضخم المؤدي إلى بوابة K+! اقترب من بقايا ظل موزان واضغط F (EXTRACT) لاستخراجه وإضافته إلى الحقيبة وقائمة الظلال (ضرر أساسي ${muzanAtkText}).`
        : 'انفتح الباب الضخم المؤدي إلى بوابة K+! حصلت على 5,000 XP، وMUZAN TOKEN، وتعزيزات ×2، وصندوق S-RANK النادر، وسيعود موزان للظهور تلقائياً لاحقاً.',
      guaranteedCoins: 0,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: 0,
      xpEarned,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned,
      dropEntries,
    };

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      spawnedMuzanRemnant
        ? `هزمت موزان! اقترب واضغط F (EXTRACT) لاستخراج ظل موزان K+ (مضمون 100% · ضرر ${muzanAtkText}) · +1 MUZAN TOKEN!`
        : `هزمت موزان! +${xpEarned.toLocaleString('en-US')} XP · +1 MUZAN TOKEN · +${shadowShardsEarned} شظايا · تعزيزات ×2 وصندوق S-RANK!`,
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  public enterKPlusGateArena(): void {
    if (this.inKPlusGateArena) return;
    if (!IS_DEVELOPER_TEST_MODE && !this.muzanTunnelArena.isDoorUnlocked()) {
      this.callbacks.onToast('الباب الضخم مختوم! اهزم حارس النفق موزان (S-RANK) أولاً.');
      return;
    }
    this.audio.resume();
    this.inMuzanTunnel = false;
    this.inKPlusGateArena = true;
    this.inCityConquest = false;
    this.kPlusDefeatLock = false;

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.animeComboTarget = null;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      K_PLUS_ARENA_BOUNDS,
      K_PLUS_ARENA_FLOOR_Y - 12,
      K_PLUS_ARENA_FLOOR_Y,
    );
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.scene.background = _ragnaBgColor;
    this.setSceneFogExp2(0x18040c, 0.0044);

    this.playerPos.copy(K_PLUS_ARENA_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.kPlusGateArena.startArenaEncounter();
    this.syncZoneVisibility();
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);

    const dist = Math.max(4.6, this.cameraDistance);
    this.effectiveCamDistance = dist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.9 + Math.sin(this.cameraPitch) * dist,
      this.playerPos.z + Math.cos(this.cameraPitch) * dist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z - 3.0);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.audio.startSecondBossMusic();
    this.callbacks.onToast('دخلت بوابة K+! واجه سيد بوابة K+ المنفصل عن حارس النفق!');
    this.emitHud();
  }

  public exitKPlusGateArena(returnedToCity = false): void {
    if (!this.inKPlusGateArena) return;
    this.audio.resume();
    this.inKPlusGateArena = false;
    this.kPlusDefeatLock = false;
    this.audio.stopSecondBossMusic(true);

    if (returnedToCity) {
      this.physics.resetCityBounds();
      this.atmosphere.setSecondBossWorldMode(
        false,
        this.rawCityLife.getDerivedTimeOfDay(),
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
      this.atmosphere.applyContinuousDayNight(
        this.rawCityLife.getClockHour(),
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
      );
      this.playerPos.copy(MUZAN_TUNNEL_SURFACE_RETURN);
      this.playerVel.set(0, 0, 0);
      this.playerRotY = Math.PI;
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
    } else {
      this.inMuzanTunnel = true;
      this.physics.setBounds(
        MUZAN_TUNNEL_BOUNDS,
        MUZAN_TUNNEL_FLOOR_Y - 12,
        MUZAN_TUNNEL_FLOOR_Y,
      );
      this.scene.background = _muzanBgColor;
      this.setSceneFogExp2(0x13040a, 0.0052);
      this.playerPos.set(0, MUZAN_TUNNEL_FLOOR_Y, MUZAN_TUNNEL_DOOR_Z - 1.6);
      this.playerVel.set(0, 0, 0);
      this.playerRotY = 0;
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);
    }

    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    const exitDist = Math.max(3.8, this.cameraDistance);
    this.effectiveCamDistance = exitDist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.8 + Math.sin(this.cameraPitch) * exitDist,
      this.playerPos.z + Math.cos(this.cameraPitch) * exitDist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.syncZoneVisibility();
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  public enterItachiArena(): void {
    if (this.inItachiArena) return;
    if (!IS_DEVELOPER_TEST_MODE && this.gojoClearCount <= 0) {
      this.callbacks.onToast('بوابة إيتاتشي مقفلة! اهزم الزعيم M-RANK GOJO أولاً لفتحها.');
      return;
    }
    this.audio.resume();
    this.inItachiArena = true;
    this.inItachiBossUpdate = false;
    this.pendingItachiDeathRespawn = false;
    this.inCityConquest = false;
    this.itachiDefeatLock = false;
    this.playerSlowTimer = 0;
    this.playerSlowMult = 1;

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.animeComboTarget = null;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      ITACHI_ARENA_BOUNDS,
      ITACHI_ARENA_FLOOR_Y - 12,
      ITACHI_ARENA_FLOOR_Y,
    );
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.scene.background = _itachiBgColor;
    this.setSceneFogExp2(0x160409, 0.0042);

    this.playerPos.copy(ITACHI_PLAYER_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.prevPlayerRotY = this.playerRotY;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.syncZoneVisibility();
    this.itachiBoss.startOfficialBattle(this.itachiCallbacks);
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);

    const dist = Math.max(4.6, this.cameraDistance);
    this.effectiveCamDistance = dist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.9 + Math.sin(this.cameraPitch) * dist,
      this.playerPos.z + Math.cos(this.cameraPitch) * dist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z - 3.0);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.audio.startSecondBossMusic();
    this.callbacks.onToast('دخلت بوابة السوسانو القرمزي! واجه إيتاتشي أوتشيها (1,000,000,000 HP)!');
    this.emitHud();
  }

  public exitItachiArena(): void {
    if (!this.inItachiArena) return;
    this.audio.resume();
    this.inItachiArena = false;
    this.itachiDefeatLock = false;
    this.pendingItachiDeathRespawn = false;
    this.playerSlowTimer = 0;
    this.playerSlowMult = 1;
    this.cameraShake = 0;

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.itachiBoss.setArenaActive(false);
    this.audio.stopSecondBossMusic(true);

    this.physics.resetCityBounds();
    this.atmosphere.setSecondBossWorldMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.playerPos.copy(ITACHI_SURFACE_RETURN_POS);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    const safeGround = this.physics.getGroundAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y + 1.5,
    );
    this.playerPos.y = safeGround.height;
    this.lastGroundHeight = safeGround.height;
    this.currentSurface = safeGround.surface;
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.prevPlayerRotY = this.playerRotY;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.movementState = 'idle';
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);

    const exitDist = Math.max(3.8, this.cameraDistance);
    this.effectiveCamDistance = exitDist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.8 + Math.sin(this.cameraPitch) * exitDist,
      this.playerPos.z + Math.cos(this.cameraPitch) * exitDist,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.syncZoneVisibility(true);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private completeItachiDeathRespawn(): void {
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.playerSlowTimer = 0;
    this.playerSlowMult = 1;
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.cameraShake = 0;
    this.exitItachiArena();
    this.callbacks.onToast('سقطت أمام إيتاتشي أوتشيها · تمت إعادتك إلى المدينة واستعادة صحتك');
    this.emitHud();
  }

  private handleItachiBossDefeated(defeatPos: THREE.Vector3): void {
    if (this.itachiDefeatLock) return;
    this.itachiDefeatLock = true;

    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos.clone(), 0xdc2626, 14.0);
    this.cameraShake = Math.max(this.cameraShake, 0.85);
    this.triggerImpactFrame('boss-defeat', 'سقوط إيتاتشي أوتشيها · السوسانو القرمزي!', 0.45);
    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();

    const isFirstClear = this.itachiClearCount === 0;
    this.itachiClearCount += 1;

    const guaranteedCoins = 1_500_000;
    const baseXp = 15_000;
    const shadowShardsEarned = 250;
    const grantedCoins = this.grantEarnedCoins(guaranteedCoins);
    const xpEarned = this.xpBoost2xRemainingSec > 0 ? baseXp * 2 : baseXp;
    this.shadowShards += shadowShardsEarned;
    const leveledUp = this.grantXp(baseXp, true);

    const dropEntries: BossVictoryRewards['dropEntries'] = [];

    const alreadyOwnedSword = this.inventory.some((i) => i.id === TOTSUKA_SWORD_ID);
    const totsukaDropped = rollTotsukaSwordDrop(
      Math.random,
      this.luckBoost2xRemainingSec > 0 ? 2 : 1,
    );
    if (totsukaDropped && !alreadyOwnedSword) {
      const addedSword = this.addItemToInventory(TOTSUKA_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(addedSword, 1);
    }
    dropEntries.push({
      item: { ...TOTSUKA_SWORD_ITEM },
      obtained: totsukaDropped && !alreadyOwnedSword,
      chanceLabelAr: alreadyOwnedSword
        ? '20% احتمال سقوط · مملوك مسبقاً'
        : totsukaDropped
          ? '20% احتمال سقوط · تم الحصول على سيف توتسوكا!'
          : '20% احتمال سقوط · لم يسقط هذه المرة',
    });

    const hadItachiShadow = this.shadows.hasOwnedShadowBySource(ITACHI_BOSS_SOURCE_ID);
    const itachiRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    itachiRemnantPos.y = ITACHI_ARENA_FLOOR_Y;
    const spawnedItachiRemnant = !hadItachiShadow
      ? this.shadows.spawnBossRemnant(ITACHI_BOSS_SOURCE_ID, itachiRemnantPos, true)
      : false;
    if (spawnedItachiRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const itachiTpl = SHADOW_TEMPLATES[ITACHI_BOSS_SOURCE_ID];
    const itachiShadowPreview: GameItem = {
      id: ITACHI_SHADOW_ID,
      name: itachiTpl.nameEn,
      nameAr: itachiTpl.nameAr,
      rarity: 'Legendary',
      rarityAr: itachiTpl.rankAr,
      category: 'other',
      description: 'ITACHI SUSANOO SHADOW M+ — guaranteed 100% extraction via EXTRACT (F).',
      descriptionAr:
        'ظل إيتاتشي M+ (السوسانو القرمزي) — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.',
      buyPrice: 0,
      sellPrice: 0,
      quantity: 1,
      stats: {
        damage: ITACHI_SHADOW_BASE_ATTACK,
        weightKg: 0,
      },
      specialAbility: null,
    };
    dropEntries.push({
      item: itachiShadowPreview,
      obtained: hadItachiShadow,
      chanceLabelAr: hadItachiShadow
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
    });

    this.recordDailyMetric('defeat_bosses', 1);
    this.recordDailyMetric('complete_gates', 1);
    if (totsukaDropped && !alreadyOwnedSword) {
      this.recordDailyMetric('collect_resources', 1);
    }

    const rewards: BossVictoryRewards = {
      bossId: 'itachi-boss',
      isFirstClear,
      titleAr: 'هزيمة إيتاتشي أوتشيها · السوسانو القرمزي (M+)',
      accentTheme: 'crimson',
      footerSummaryAr: spawnedItachiRemnant
        ? 'اقترب من بقايا ظل إيتاتشي واضغط F (EXTRACT) لاستخراج ITACHI SUSANOO SHADOW M+ بنسبة 100%!'
        : `سيعود إيتاتشي أوتشيها للقتال خلال ${ITACHI_RESPAWN_DELAY_SEC} ثوانٍ إن أردت إعادة التحدي!`,
      guaranteedCoins: grantedCoins,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: grantedCoins,
      xpEarned,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned,
      dropEntries,
    };

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      spawnedItachiRemnant
        ? 'انتصرت على إيتاتشي أوتشيها! اقترب واضغط F (EXTRACT) لاستخراج ظله M+ (100%)!'
        : `انتصرت على إيتاتشي أوتشيها! +${grantedCoins.toLocaleString('en-US')} د.س · +${xpEarned} XP · +${shadowShardsEarned} شظية ظل`,
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private handleKPlusBossDefeated(defeatPos: THREE.Vector3): void {
    if (this.kPlusDefeatLock) return;
    this.kPlusDefeatLock = true;

    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos.clone(), 0xf43f5e, 14.0);
    this.cameraShake = Math.max(this.cameraShake, 0.8);
    this.triggerImpactFrame('boss-defeat', 'سقوط سيد بوابة K+!', 0.45);
    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();

    const grantedCoins = this.grantEarnedCoins(K_PLUS_BOSS_COINS_REWARD);
    const xpEarned =
      this.xpBoost2xRemainingSec > 0 ? K_PLUS_BOSS_XP_REWARD * 2 : K_PLUS_BOSS_XP_REWARD;
    this.shadowShards += K_PLUS_BOSS_SHARDS_REWARD;
    const leveledUp = this.grantXp(K_PLUS_BOSS_XP_REWARD, true);

    const addedChest = this.addItemToInventory(S_RANK_CHEST_RARE_ITEM, 1);
    this.callbacks.onItemCollected(addedChest, 1);

    const hadKPlusShadow = this.shadows.hasOwnedShadowBySource(K_PLUS_BOSS_SOURCE_ID);
    const kPlusRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    kPlusRemnantPos.y = K_PLUS_ARENA_FLOOR_Y;
    const spawnedKPlusRemnant = !hadKPlusShadow
      ? this.shadows.spawnBossRemnant(K_PLUS_BOSS_SOURCE_ID, kPlusRemnantPos, true)
      : false;
    if (spawnedKPlusRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const kPlusTpl = SHADOW_TEMPLATES[K_PLUS_BOSS_SOURCE_ID];
    const kPlusShadowPreview: GameItem = {
      id: K_PLUS_SHADOW_ID,
      name: kPlusTpl.nameEn,
      nameAr: kPlusTpl.nameAr,
      rarity: 'Legendary',
      rarityAr: kPlusTpl.rankAr,
      category: 'other',
      description: 'K+ Gate Boss shadow — guaranteed 100% extraction via EXTRACT (F).',
      descriptionAr: 'ظل سيد بوابة K+ — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.',
      buyPrice: 0,
      sellPrice: 0,
      quantity: 1,
      stats: {
        damage: kPlusTpl.attackPower,
        weightKg: 0,
      },
      specialAbility: null,
    };

    this.recordDailyMetric('defeat_bosses', 1);
    this.recordDailyMetric('complete_gates', 1);
    this.recordDailyMetric('collect_resources', 1);

    const rewards: BossVictoryRewards = {
      bossId: 'k-plus-boss',
      isFirstClear: false,
      titleAr: 'انتصار على سيد بوابة K+ · الإمبراطور القرمزي!',
      accentTheme: 'crimson',
      footerSummaryAr: spawnedKPlusRemnant
        ? 'هزمت زعيم بوابة K+ المنفصل! اقترب من بقايا ظله واضغط F (EXTRACT) لاستخراجه بنسبة 100%!'
        : 'هزمت زعيم بوابة K+ المنفصل! سيعاد ظهوره تلقائياً بعد بضع ثوانٍ إن أردت القتال مجدداً.',
      guaranteedCoins: grantedCoins,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: grantedCoins,
      xpEarned,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned: K_PLUS_BOSS_SHARDS_REWARD,
      dropEntries: [
        {
          item: { ...S_RANK_CHEST_RARE_ITEM },
          obtained: true,
          chanceLabelAr: 'مكافأة نصر بوابة K+ · أُضيف للمخزون',
        },
        {
          item: kPlusShadowPreview,
          obtained: hadKPlusShadow,
          chanceLabelAr: hadKPlusShadow
            ? '100% مضمون · مملوك مسبقاً'
            : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
        },
      ],
    };

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      spawnedKPlusRemnant
        ? `انتصرت على سيد بوابة K+! اقترب واضغط F (EXTRACT) لاستخراج ظله (مضمون 100%)!`
        : `انتصرت على سيد بوابة K+! +${grantedCoins.toLocaleString('en-US')} د.س · +${xpEarned} XP · +${K_PLUS_BOSS_SHARDS_REWARD} شظية ظل`,
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private handleRagnaBossDefeated(defeatPos: THREE.Vector3): void {
    if (this.ragnaDefeatLock) return;
    this.ragnaDefeatLock = true;

    this.combatVfx.spawnBossShockwave(defeatPos.clone(), 0xf43f5e, 14.0);
    this.cameraShake = Math.max(this.cameraShake, 0.8);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري على راغنا!', 0.42);
    this.audio.playUpgradeSuccess();

    const isFirstClear = this.ragnaClearCount === 0;
    this.ragnaClearCount += 1;
    this.unlockedAchievements.add('ach-ragna-slayer');

    const guaranteedCoins = 50_000;
    const shadowShardsEarned = 120;
    const xpEarned = this.xpBoost2xRemainingSec > 0 ? 5_000 * 2 : 5_000;
    const totalCoinsGranted = this.grantEarnedCoins(guaranteedCoins);
    this.shadowShards += shadowShardsEarned;
    const leveledUp = this.grantXp(5_000, true);

    const dropEntries: BossVictoryRewards['dropEntries'] = [];

    // 1. RAGNA SWORD: Free boss-only drop (600,000 base damage, upgradable, prevent duplicates)
    const alreadyOwnedSword = this.inventory.some((i) => i.id === RAGNA_SWORD_ID);
    if (!alreadyOwnedSword) {
      const addedSword = this.addItemToInventory(RAGNA_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(addedSword, 1);
    }
    dropEntries.push({
      item: RAGNA_SWORD_ITEM,
      obtained: !alreadyOwnedSword,
      chanceLabelAr: alreadyOwnedSword
        ? '100% مضمون · مملوك مسبقاً (مُنع التكرار)'
        : '100% مضمون · سيف مجاني وقابل للتطوير',
    });

    // 2. RAGNA SHADOW M+: Guaranteed 100% via EXTRACT (NEVER auto-added!)
    const alreadyOwnedShadow = this.shadows.hasRagnaShadow();
    const ragnaRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    ragnaRemnantPos.y = Math.max(defeatPos.y, ragnaRemnantPos.y);
    const spawnedRagnaRemnant = !alreadyOwnedShadow
      ? this.shadows.spawnBossRemnant(RAGNA_BOSS_SOURCE_ID, ragnaRemnantPos, true)
      : false;
    if (spawnedRagnaRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const ragnaAtkText = RAGNA_SHADOW_BASE_ATTACK.toLocaleString('en-US');
    const ragnaShadowRewardItem: GameItem = {
      id: RAGNA_SHADOW_ID,
      name: 'RAGNA SHADOW M+',
      nameAr: 'RAGNA SHADOW M+ (ظل راغنا)',
      rarity: 'Legendary',
      rarityAr: 'رتبة M+ · هجين مطلق',
      category: 'other',
      description: `RAGNA SHADOW M+ with ${ragnaAtkText} base damage — guaranteed 100% extraction via EXTRACT (F).`,
      descriptionAr: alreadyOwnedShadow
        ? `ظل راغنا رتبة M+ (ضرر أساسي ${ragnaAtkText} · قابل للتطوير) — مملوك مسبقاً`
        : `ظل راغنا M+ (ضرر أساسي ${ragnaAtkText}) — اقترب واضغط F (EXTRACT) لاستخراجه وإضافته للحقيبة وقائمة الظلال.`,
      buyPrice: 0,
      sellPrice: 0,
      quantity: 1,
      stats: {
        damage: RAGNA_SHADOW_BASE_ATTACK,
        weightKg: 0,
      },
      specialAbility: null,
    };
    dropEntries.push({
      item: ragnaShadowRewardItem,
      obtained: alreadyOwnedShadow,
      chanceLabelAr: alreadyOwnedShadow
        ? '100% مضمون · مملوك مسبقاً (مُنع التكرار)'
        : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
    });

    // 3. RAGNA TOKEN: 5% drop rate, stackable consumable (doubles x2 one sword or one shadow)
    const tokenDropped = rollRagnaTokenDrop(Math.random, this.luckBoost2xRemainingSec > 0 ? 2 : 1);
    if (tokenDropped) {
      const addedToken = this.addItemToInventory(RAGNA_TOKEN_ITEM, 1);
      this.callbacks.onItemCollected(addedToken, 1);
    }
    this.recordDailyMetric('defeat_bosses', 1);
    this.recordDailyMetric('complete_gates', 1);
    const ragnaCollectedCount = (!alreadyOwnedSword ? 1 : 0) + (tokenDropped ? 1 : 0);
    if (ragnaCollectedCount > 0) this.recordDailyMetric('collect_resources', ragnaCollectedCount);
    dropEntries.push({
      item: RAGNA_TOKEN_ITEM,
      obtained: tokenDropped,
      chanceLabelAr: tokenDropped
        ? '5% احتمال سقوط · تم الحصول عليه (يضاعف سيفاً أو ظلاً ×2)'
        : '5% احتمال سقوط · لم يسقط هذه المرة',
    });

    const rewards: BossVictoryRewards = {
      bossId: 'ragna-boss',
      isFirstClear,
      titleAr: 'هزيمة الزعيم السري · RAGNA',
      accentTheme: 'crimson',
      footerSummaryAr: spawnedRagnaRemnant
        ? 'اقترب من بقايا ظل راغنا واضغط F (EXTRACT) لاستخراج RAGNA SHADOW M+ بنسبة 100% وإضافته للحقيبة وقائمة الظلال!'
        : 'تمت إضافة المكافآت المستحقة تلقائياً إلى الحقيبة بدون تكاليف دمج أو شراء مع منع التكرار — وعاد راغنا للظهور فوراً!',
      guaranteedCoins: totalCoinsGranted,
      bonusCoinsWon: false,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      bonusCoinsAmount: 0,
      totalCoinsEarned: totalCoinsGranted,
      xpEarned,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned,
      dropEntries,
    };

    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      spawnedRagnaRemnant
        ? 'انتصرت على راغنا! اقترب من بقايا ظله واضغط F (EXTRACT) لاستخراج RAGNA SHADOW M+ (مضمون 100%)!'
        : tokenDropped
          ? 'انتصرت على راغنا وحصلت على RAGNA TOKEN (5%) مع مكافآتك المجانية! عاد راغنا للظهور فوراً!'
          : !alreadyOwnedSword
            ? 'انتصرت على راغنا! أُضيف RAGNA SWORD وعاد الزعيم فوراً!'
            : `انتصرت على راغنا مجدداً! (+${guaranteedCoins.toLocaleString('en-US')} د.س · +${shadowShardsEarned} شظية ظل) — عاد راغنا فوراً!`,
    );

    // Immediate respawn upon defeat at full 50,000,000 HP
    this.ragnaBoss.resetImmediateRespawn(this.ragnaCallbacks);
    this.ragnaDefeatLock = false;
    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  private handleAstralTitanDefeated(defeatPos: THREE.Vector3, inDimension: boolean): void {
    // Strict per-defeat idempotency guard — prevents duplicate rewards for the same kill
    if (this.astralRunRewardClaimed || this.astralTitan.isAlive()) return;
    if (!this.activeAstralRunRewardId) {
      this.bossRewardRunSeq += 1;
      this.activeAstralRunRewardId = `astral-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    }
    const runRewardId = this.activeAstralRunRewardId;
    if (this.claimedBossShardRewardIds.has(runRewardId)) {
      this.astralRunRewardClaimed = true;
      this.activeAstralRunRewardId = null;
      return;
    }
    this.astralRunRewardClaimed = true;
    this.claimedBossShardRewardIds.add(runRewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.activeAstralRunRewardId = null;

    // Stop dedicated Astral Titan battle music immediately upon death!
    this.audio.stopAstralTitanMusic(false, inDimension);
    this.astralPortalArena.setDangerIntensity(0);

    this.astralTitanDefeated = true;
    this.astralTitanClearCount += 1;
    this.astralLastSavedHp = 0;
    this.unlockedAchievements.add('ach-astral-titan-slayer');

    this.audio.playBossDefeatCollapse();
    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos, 0xa855f7, 13.0);
    this.triggerImpactFrame('boss-defeat', 'انتصار كوني · سقوط ASTRAL TITAN!', 0.45);
    this.cameraShake = Math.max(this.cameraShake, 0.72);

    // Spawn guaranteed 100% Shadow Extraction remnant whenever the player does not currently own it (NEVER auto-adds!)
    const canExtract = !this.shadows.hasAstralTitanShadow();
    if (canExtract) {
      const remnantPos = (
        this.inGojoVoidDomain && this.gojoVoidDomainState
          ? this.gojoVoidDomainState.targetReturnPos
          : defeatPos
      ).clone();
      remnantPos.y = inDimension ? ASTRAL_ARENA_CENTER.y : 0.12;
      this.shadows.spawnAstralTitanRemnant(remnantPos, inDimension);
      this.audio.playShadowRemnantAppear();
    }

    const isFirstClear = !this.astralTitanRewardClaimed;
    this.astralTitanRewardClaimed = true;
    const guaranteedCoins = isFirstClear ? 250000 : 50000;
    const xpEarned = isFirstClear ? 15000 : 4000;
    const shadowShardsEarned = isFirstClear ? 250 : 80;

    // 100% Guaranteed Boss Sword & Hoodie (saved immediately; never duplicated in inventory)
    const dropEntries: BossRewardDropEntry[] = [];
    const hadSword = this.inventory.some((i) => i.id === ASTRAL_TITAN_SWORD_ID);
    if (!hadSword) {
      this.addItemToInventory(ASTRAL_TITAN_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(ASTRAL_TITAN_SWORD_ITEM, 1);
    }
    dropEntries.push({
      item: { ...ASTRAL_TITAN_SWORD_ITEM },
      obtained: true,
      chanceLabelAr: hadSword ? 'في حقيبتك بالفعل' : 'مضمون 100% (سيف أسطوري)',
    });

    const hadHoodie = this.inventory.some((i) => i.id === ASTRAL_TITAN_HOODIE_ID);
    if (!hadHoodie) {
      this.addItemToInventory(ASTRAL_TITAN_HOODIE_ITEM, 1);
      this.callbacks.onItemCollected(ASTRAL_TITAN_HOODIE_ITEM, 1);
    }
    dropEntries.push({
      item: { ...ASTRAL_TITAN_HOODIE_ITEM },
      obtained: true,
      chanceLabelAr: hadHoodie ? 'في حقيبتك بالفعل' : 'مضمونة 100% (هودي 3500 صحة)',
    });

    const grantedAstralCoins = this.grantEarnedCoins(guaranteedCoins);
    this.shadowShards += shadowShardsEarned;
    const effectiveAstralXp = this.xpBoost2xRemainingSec > 0 ? xpEarned * 2 : xpEarned;
    const leveledUp = this.grantXp(xpEarned, true);

    this.recordDailyMetric('defeat_bosses', 1);
    if (inDimension) this.recordDailyMetric('complete_gates', 1);
    const astralCollectedCount = (!hadSword ? 1 : 0) + (!hadHoodie ? 1 : 0);
    if (astralCollectedCount > 0) this.recordDailyMetric('collect_resources', astralCollectedCount);

    const rewards: BossVictoryRewards = {
      bossId: 'astral-titan',
      isFirstClear,
      titleAr: 'هزيمة العملاق النجمي · ASTRAL TITAN',
      accentTheme: 'purple',
      footerSummaryAr: canExtract
        ? 'تم حفظ سيف وهودي الزعيم (مضمون 100%). اقترب من بقايا الظل لاستخراجه، وعند الخروج من البوابة سيعود الزعيم للظهور في المدينة!'
        : 'تم حفظ جوائز الهزيمة في مخزونك. عند الخروج من البوابة سيعود الزعيم للظهور في المدينة بكامل صحته!',
      guaranteedCoins: grantedAstralCoins,
      bonusCoinsWon: false,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      bonusCoinsAmount: 0,
      totalCoinsEarned: grantedAstralCoins,
      xpEarned: effectiveAstralXp,
      newLevel: this.level,
      leveledUp,
      shadowShardsEarned,
      dropEntries,
    };
    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onBossVictory(rewards);
    this.callbacks.onToast(
      canExtract
        ? 'هزمت ASTRAL TITAN! حصلت على سيفه وهوديه (100%) — اقترب من بقايا الظل واضغط E/F لاستخراجه!'
        : `هزمت ASTRAL TITAN! (+${grantedAstralCoins.toLocaleString()} د.س · +${shadowShardsEarned} شظية ظل · سيف وهودي مضمونان)`,
    );

    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  public enterSecondBossWorld(seamlessFromGate = false): void {
    if (this.inSecondBossWorld) return;
    this.audio.resume();
    this.inSecondBossWorld = true;
    this.secondGateTransitionPhase = 'idle';
    this.secondGateTransitionTimer = 0;
    this.darknessRunRewardClaimed = false;
    this.bossRewardRunSeq += 1;
    this.activeDarknessRunRewardId = `darkness-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    this.rescueUsedForCurrentBoss = false;
    this.resetRescueSequenceState();
    this.secondBossGate.resetGateActivation();
    this.syncZoneVisibility();
    this.secondBossGate.resetArenaDestructibles();
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      SECOND_ARENA_BOUNDS,
      SECOND_ARENA_CENTER.y,
      SECOND_ARENA_CENTER.y,
    );
    this.atmosphere.setSecondBossWorldMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    const spawnPos = !this.darknessKingIntroSeen
      ? SECOND_ARENA_COMBAT_RETURN_POS
      : SECOND_ARENA_ENTRY_SPAWN;
    this.playerPos.copy(spawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = seamlessFromGate ? 0.18 : 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    if (seamlessFromGate) {
      this.effectiveCamDistance = 3.2;
      this.currentCamPos.set(
        this.playerPos.x,
        this.playerPos.y + 1.65 + Math.sin(0.18) * 3.2,
        this.playerPos.z + Math.cos(0.18) * 3.2,
      );
      this.currentLookAt.set(
        this.playerPos.x,
        this.playerPos.y + 1.5,
        this.playerPos.z - 6.0,
      );
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    }

    this.shadows.clearArenaRemnants();
    this.shadows.syncPlayerZoneTransition(this.playerPos, true);
    this.shadows.ensureSRankCombatReady(this.playerPos, true);
    this.audio.preloadDarknessVoices();
    this.audio.startSecondBossMusic();
    this.audio.setSecondBossMusicIntensity('battle');
    this.darknessKing.prepareForArenaEntry(this.playerPos, this.darknessKingIntroSeen, false, this.playerRotY);
    this.syncZoneVisibility();
    this.callbacks.onToast(
      this.darknessKingIntroSeen
        ? 'دخلت عالم الزعيم الثاني · ملك الظلام بانتظارك!'
        : 'دخلت عالم الزعيم الثاني · الهاوية القرمزية',
    );
    this.emitHud();
  }

  public startSecondBossExit(): void {
    if (
      !this.inSecondBossWorld ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.shadows.isFoundingSummonCinematicActive() ||
      this.darknessKing.isIntroActive() ||
      this.darknessKing.isTransformCinematicActive() ||
      this.rescuePhase !== 'idle'
    ) {
      return;
    }
    this.audio.resume();
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.secondGateTransitionPhase = 'exiting';
    this.secondGateTransitionTimer = 0;
    this.secondGateStepTick = 0;
    this.secondGateStartPos.copy(this.playerPos);
    this.secondBossGate.triggerGateActivationPulse(1.6);
    this.audio.playSecondPortalClose();
    this.emitHud();
  }

  public exitSecondBossWorld(seamlessFromExit = false): void {
    if (!this.inSecondBossWorld && this.secondGateTransitionPhase !== 'exiting') return;
    this.audio.resume();
    this.darknessKingIntroSeen = this.darknessKing.hasSeenIntro() || this.darknessKingIntroSeen;
    this.darknessKing.hideAndReset();
    this.inSecondBossWorld = false;
    this.activeDarknessRunRewardId = null;
    this.secondGateTransitionPhase = 'idle';
    this.secondGateTransitionTimer = 0;
    this.secondBossGate.resetGateActivation();
    this.resetRescueSequenceState();
    this.rescueUsedForCurrentBoss = false;
    this.syncZoneVisibility();
    this.audio.stopAllDarknessVoices(0.25);
    this.audio.setSecondBossMusicIntensity('ambient');
    this.audio.stopSecondBossMusic();
    this.shadows.clearArenaRemnants();
    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.resetCityBounds();
    this.atmosphere.setSecondBossWorldMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(SECOND_GATE_CITY_RETURN_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI / 2;
    this.cameraYaw = (Math.PI * 3) / 2;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    if (seamlessFromExit) {
      this.currentCamPos.set(
        this.playerPos.x - 4.2,
        this.playerPos.y + 2.4,
        this.playerPos.z,
      );
      this.currentLookAt.set(this.playerPos.x + 2, this.playerPos.y + 1.5, this.playerPos.z);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    }

    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    this.audio.playDoorOpen();
    this.callbacks.onToast('عدت بأمان إلى مدينة كيرو');
    this.emitHud();
  }

  public enterRandomGateWorld(): void {
    if (
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      !this.randomGates.isGateActive() ||
      this.randomGates.isActiveGateCleared()
    ) {
      return;
    }
    this.audio.resume();
    this.randomGateReturnPos.copy(this.playerPos);
    this.randomGateReturnRotY = this.playerRotY;
    this.inRandomGateWorld = true;
    this.syncZoneVisibility();

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.setBounds(
      RANDOM_GATE_ARENA_BOUNDS,
      RANDOM_GATE_ARENA_CENTER.y,
      RANDOM_GATE_ARENA_CENTER.y,
    );
    this.atmosphere.setRandomGateWorldMode(
      true,
      this.randomGates.getActiveDifficultyColorHex(),
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(RANDOM_GATE_ARENA_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.effectiveCamDistance = 3.2;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.65 + Math.sin(0.22) * 3.2,
      this.playerPos.z + Math.cos(0.22) * 3.2,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z - 5.5);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    this.audio.playDoorOpen();
    this.callbacks.onToast('دخلت عالم بوابة الصدع المنفصل · اهزم جميع الوحوش!');
    this.emitHud();
  }

  public exitRandomGateWorld(
    playDoorAudio = true,
    reason: 'manual' | 'cleared' | 'expired' | 'defeated' | 'teleport' = 'manual',
  ): void {
    if (!this.inRandomGateWorld) return;
    this.audio.resume();
    this.inRandomGateWorld = false;
    if (this.randomGates.isActiveGateCleared()) {
      this.randomGates.clearActiveGate();
    }
    this.syncZoneVisibility();

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.physics.resetCityBounds();
    this.atmosphere.setRandomGateWorldMode(
      false,
      0x9333ea,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.atmosphere.applyContinuousDayNight(
      this.rawCityLife.getClockHour(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    const bounds = this.physics.getPlayBounds();
    const safeX = THREE.MathUtils.clamp(this.randomGateReturnPos.x, bounds.minX + 2, bounds.maxX - 2);
    const safeZ = THREE.MathUtils.clamp(this.randomGateReturnPos.z, bounds.minZ + 2, bounds.maxZ - 2);
    const groundY = this.physics.getGroundAt(safeX, safeZ, 3).height;
    this.playerPos.set(safeX, groundY, safeZ);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = this.randomGateReturnRotY;
    this.cameraYaw = this.randomGateReturnRotY + Math.PI;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    if (playDoorAudio) {
      this.audio.playDoorOpen();
    }
    if (reason === 'cleared') {
      this.callbacks.onToast('أُغلقت البوابة بعد التطهير · عدت إلى المدينة');
    } else if (reason === 'expired') {
      this.callbacks.onToast('انتهى وقت البوابة (5 دقائق) · تمت إعادتك إلى المدينة');
    } else if (reason === 'defeated') {
      this.callbacks.onToast('سقطت داخل بوابة الصدع · تمت إعادتك إلى المدينة واستعادة صحتك');
    } else if (reason === 'manual') {
      this.callbacks.onToast('خرجت من عالم البوابة إلى المدينة');
    }
    this.emitHud();
  }

  public enterCityConquest(): void {
    if (this.inCityConquest) return;
    this.audio.resume();
    if (this.inBossArena) this.exitBossArena();
    if (this.inSecondBossWorld) this.exitSecondBossWorld(false);
    if (this.inAstralDimension) this.exitAstralDimension();
    if (this.inRandomGateWorld) this.exitRandomGateWorld(false, 'teleport');
    this.standUpFromSofa();

    const bounds = this.physics.getPlayBounds();
    if (
      this.playerPos.x >= bounds.minX &&
      this.playerPos.x <= bounds.maxX &&
      this.playerPos.z >= bounds.minZ &&
      this.playerPos.z <= bounds.maxZ
    ) {
      this.cityConquestReturnPos.copy(this.playerPos);
      this.cityConquestReturnRotY = this.playerRotY;
    } else {
      this.cityConquestReturnPos.copy(CITY_CONQUEST_RETURN_SPAWN);
      this.cityConquestReturnRotY = Math.PI;
    }

    this.inCityConquest = true;
    const owned = this.shadows.getOwnedShadows();
    this.cityConquestCallbacks.ownedShadows = owned;
    this.cityConquest.syncOwnedShadows(owned);
    this.syncZoneVisibility();

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    this.playerPos.copy(CITY_CONQUEST_ENTRY_SPAWN);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = 0; // Face South (+Z) toward Fountain Plaza and Royal Palace
    this.cameraYaw = Math.PI;
    this.cameraPitch = 0.22;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);

    this.effectiveCamDistance = 4.6;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.85 + Math.sin(0.22) * 4.6,
      this.playerPos.z - Math.cos(0.22) * 4.6,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z + 8);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    this.audio.playDoorOpen();
    this.callbacks.onToast('دخلت مدينة الغزو الملكية (CITY CONQUEST)!');
    this.emitHud();
  }

  public exitCityConquest(reason: 'manual' | 'defeated' | 'teleport' = 'manual'): void {
    if (!this.inCityConquest) return;
    this.audio.resume();
    this.inCityConquest = false;
    this.syncZoneVisibility();
    if (reason === 'teleport') {
      return;
    }

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;
    this.impactFrame = null;
    this.impactFrameTimer = 0;

    const bounds = this.physics.getPlayBounds();
    const returnTarget =
      reason === 'defeated' ? CITY_CONQUEST_RETURN_SPAWN : this.cityConquestReturnPos;
    const safeX = THREE.MathUtils.clamp(returnTarget.x, bounds.minX + 2, bounds.maxX - 2);
    const safeZ = THREE.MathUtils.clamp(returnTarget.z, bounds.minZ + 2, bounds.maxZ - 2);
    const groundY = this.physics.getGroundAt(safeX, safeZ, 3).height;
    this.playerPos.set(safeX, groundY, safeZ);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI; // Face North (-Z) back toward KIRO CITY
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    this.audio.playDoorOpen();
    if (reason === 'defeated') {
      this.callbacks.onToast('سقطت أمام حرس القصر · تمت إعادتك إلى KIRO CITY واستعادة صحتك');
    } else {
      this.callbacks.onToast('عدت عبر البوابة الملكية إلى KIRO CITY');
    }
    this.emitHud();
  }

  public syncCityConquestShadows(): void {
    const owned = this.shadows.getOwnedShadows();
    this.cityConquestCallbacks.ownedShadows = owned;
    this.cityConquest.syncOwnedShadows(owned);
    this.emitHud();
  }

  public assignConquestShadowStation(
    shadowId: string,
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ): void {
    this.cityConquest.assignShadowStation(
      shadowId,
      station,
      this.shadows.getOwnedShadows(),
      targetX,
      targetZ,
    );
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public assignAllConquestShadowsStation(
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ): void {
    this.cityConquest.assignAllShadowsStation(
      station,
      this.shadows.getOwnedShadows(),
      targetX,
      targetZ,
    );
    this.callbacks.onToast('تم نشر جميع ظلالك حسب الأمر المحدد!');
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public unassignConquestShadow(shadowId: string): void {
    this.cityConquest.unassignShadow(shadowId, this.shadows.getOwnedShadows());
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public setConquestArmyFormation(formation: CityConquestFormation): void {
    this.cityConquest.setArmyFormation(formation);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public setConquestArmyOrder(
    order: CityConquestArmyOrder,
    customTarget?: { x: number; z: number } | null,
  ): void {
    this.cityConquest.setArmyOrder(order, customTarget);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public assignConquestArmyUnitStation(
    unitId: string,
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ): void {
    this.cityConquest.assignArmyUnitStation(unitId, station, targetX, targetZ);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public setConquestTaxRate(rate: CityConquestTaxRate): void {
    this.cityConquest.setTaxRate(rate);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public collectConquestTreasuryToCoins(): number {
    const collected = this.cityConquest.collectTreasuryToCoins();
    if (collected > 0) {
      this.coins += collected;
      this.recordDailyMetric('collect_resources', 1);
      this.audio.playCoin();
      this.callbacks.onToast(`تم تحصيل ${collected.toLocaleString('en-US')} ذهب من خزينة القصر إلى عملاتك!`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
    } else {
      this.callbacks.onToast('خزينة القصر فارغة حالياً أو لم يتم احتلال المدينة بعد');
    }
    return collected;
  }

  public upgradeConquestPalace(): { ok: boolean; msgAr: string } {
    const res = this.cityConquest.upgradePalace();
    if (res.ok) {
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return res;
  }

  public buyConquestWallTier(tier: CityConquestWallTier): { ok: boolean; msgAr: string } {
    const bypassCoins = this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
    const res = this.cityConquest.buyOrEquipWallTier(tier, this.coins, bypassCoins);
    if (res.ok) {
      this.defense.applyWallTier(this.cityConquest.getWallTier());
      if (!IS_DEVELOPER_TEST_MODE && res.cost > 0) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return { ok: res.ok, msgAr: res.msgAr };
  }

  public buyConquestHouse(subtype: CityConquestHouseSubtype): { ok: boolean; msgAr: string } {
    const bypassCoins = this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
    const res = this.cityConquest.buyHouseBuilding(subtype, this.coins, bypassCoins);
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE && res.cost > 0) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return { ok: res.ok, msgAr: res.msgAr };
  }

  public buyConquestShop(subtype: CityConquestShopSubtype): { ok: boolean; msgAr: string } {
    const bypassCoins = this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
    const res = this.cityConquest.buyShopBuilding(subtype, this.coins, bypassCoins);
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE && res.cost > 0) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return { ok: res.ok, msgAr: res.msgAr };
  }

  public unlockCityConquestEditor(): { ok: boolean; msgAr: string } {
    const bypassCoins = this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
    const res = this.cityConquest.unlockCityEditor(this.coins, bypassCoins);
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE && res.cost > 0) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return { ok: res.ok, msgAr: res.msgAr };
  }

  public startCityConquestEditor(buildingId?: string): { ok: boolean; msgAr: string } {
    const res = this.cityConquest.startCityEditor(buildingId);
    if (res.ok) {
      try {
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock();
        }
      } catch {
        // ignore pointer lock exit failures
      }
      this.audio.playNpcGreet();
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return res;
  }

  public selectCityConquestEditorBuilding(buildingId: string): void {
    if (this.cityConquest.selectEditorBuilding(buildingId)) {
      this.audio.playNpcGreet();
      this.emitHud();
    }
  }

  public nudgeCityConquestEditor(dx: number, dz: number): void {
    this.cityConquest.nudgeEditor(dx, dz);
    this.emitHud();
  }

  public rotateCityConquestEditor(): void {
    this.cityConquest.rotateEditor(Math.PI * 0.5);
    this.audio.playNpcGreet();
    this.emitHud();
  }

  public confirmCityConquestEditor(): { ok: boolean; msgAr: string } {
    const res = this.cityConquest.confirmCityEditor();
    if (res.ok) {
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.msgAr);
    this.emitHud();
    return res;
  }

  public cancelCityConquestEditor(): void {
    this.cityConquest.cancelCityEditor();
    this.emitHud();
  }

  public setCityManagementDashboardOpen(open: boolean): void {
    const changed = this.cityManagementDashboardOpen !== open;
    this.cityManagementDashboardOpen = open;
    this.rawCityDashboardHudAccum = 0;
    if (open && changed) this.emitHud();
  }

  public setMilitaryBaseDashboardOpen(open: boolean): void {
    const changed = this.militaryBaseDashboardOpen !== open;
    this.militaryBaseDashboardOpen = open;
    this.rawCityDashboardHudAccum = 0;
    if (open && changed) this.emitHud();
  }

  public setCityConquestPanelOpen(open: boolean): void {
    const changed = this.cityConquestPanelOpen !== open;
    this.cityConquestPanelOpen = open;
    if (open && changed) this.emitHud();
  }

  public setCityMapOpen(open: boolean): void {
    const changed = this.cityMapOpen !== open;
    this.cityMapOpen = open;
    if (open && changed) this.emitHud();
  }

  public setSoldierControlOpen(open: boolean): void {
    const changed = this.soldierControlOpen !== open;
    this.soldierControlOpen = open;
    if (open && changed) this.emitHud();
  }

  private collectMilitaryHostiles(): MilitaryHostileTarget[] {
    const out: MilitaryHostileTarget[] = [];
    if (this.inBossArena) {
      if (this.firstGuardian.status === 'fighting') {
        out.push({
          id: 'first_guardian:boss',
          x: this.firstGuardian.position.x,
          y: this.firstGuardian.position.y,
          z: this.firstGuardian.position.z,
          damagePerSec: 32,
        });
      } else if (this.giantInvasion.isCombatActive()) {
        for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
          const g = this.giantInvasion.allGiants[i];
          if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
          out.push({
            id: `giant:${g.id}`,
            x: g.position.x,
            y: g.position.y,
            z: g.position.z,
            damagePerSec: 26,
          });
        }
      }
      return out;
    }

    if (this.inSecondBossWorld) {
      for (const m of this.darknessKing.getAliveMinions()) {
        out.push({
          id: `darkness_minion:${m.id}`,
          x: m.position.x,
          y: m.position.y,
          z: m.position.z,
          damagePerSec: 18,
        });
      }
      if (this.darknessKing.status === 'fighting') {
        out.push({
          id: 'darkness_king:boss',
          x: this.darknessKing.position.x,
          y: this.darknessKing.position.y,
          z: this.darknessKing.position.z,
          damagePerSec: 36,
        });
      }
      return out;
    }

    if (this.inAstralDimension) {
      if (this.astralTitan.isFightable(true)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        out.push({
          id: 'astral_titan:boss',
          x: aPos.x,
          y: aPos.y,
          z: aPos.z,
          damagePerSec: 38,
        });
      }
      return out;
    }

    if (this.inRagnaArena) {
      if (this.ragnaBoss.isFightable(true)) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        out.push({
          id: 'ragna:boss',
          x: rPos.x,
          y: rPos.y,
          z: rPos.z,
          damagePerSec: 38,
        });
      }
      return out;
    }

    if (this.inRandomGateWorld) {
      const gateTarget = this.randomGates.getNearestTarget(this.playerPos, 42);
      if (gateTarget) {
        out.push({
          id: 'random_gate:nearest',
          x: gateTarget.pos.x,
          y: gateTarget.pos.y,
          z: gateTarget.pos.z,
          damagePerSec: 22,
        });
      }
      return out;
    }

    if (this.inCityConquest) {
      const ccTarget = this.cityConquest.findCombatTarget(this.playerPos, 42);
      if (ccTarget) {
        out.push({
          id: 'city_conquest:nearest',
          x: ccTarget.pos.x,
          y: ccTarget.pos.y,
          z: ccTarget.pos.z,
          damagePerSec: 24,
        });
      }
      return out;
    }

    const raiders = this.defense.getActiveRaiderTargets();
    for (let i = 0; i < raiders.length; i++) {
      const r = raiders[i];
      out.push({
        id: `raider:${r.id}`,
        x: r.x,
        y: r.y,
        z: r.z,
        damagePerSec: r.damagePerSec,
      });
    }
    const warTargets = this.war.getActiveHostileTargets();
    for (let i = 0; i < warTargets.length; i++) {
      const w = warTargets[i];
      out.push({
        id: `${w.kind === 'boss' ? 'war_boss' : 'war_mob'}:${w.id}`,
        x: w.pos.x,
        y: w.pos.y,
        z: w.pos.z,
        damagePerSec: w.kind === 'boss' ? 42 : 20,
      });
    }
    for (let i = 0; i < this.npcs.enemies.length; i++) {
      const e = this.npcs.enemies[i];
      if (e.state === 'defeated') continue;
      out.push({
        id: `street:${e.id}`,
        x: e.position.x,
        y: e.position.y,
        z: e.position.z,
        damagePerSec: e.baseDamage,
      });
    }
    if (this.tojiInvasion.isFightable()) {
      const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
      out.push({
        id: 'toji:invasion',
        x: tPos.x,
        y: tPos.y,
        z: tPos.z,
        damagePerSec: 48,
      });
    }
    if (this.sasukeBoss.isFightable()) {
      const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
      out.push({
        id: 'sasuke:boss',
        x: sPos.x,
        y: sPos.y,
        z: sPos.z,
        damagePerSec: 36,
      });
    }
    if (this.elementalBoss.isFightable()) {
      const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
      out.push({
        id: 'elemental:boss',
        x: ePos.x,
        y: ePos.y,
        z: ePos.z,
        damagePerSec: 40,
      });
    }
    if (this.gojoBoss.isFightable()) {
      const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
      out.push({
        id: 'gojo:boss',
        x: gPos.x,
        y: gPos.y,
        z: gPos.z,
        damagePerSec: 44,
      });
    }
    return out;
  }

  private applyMilitaryHostileDamage(targetId: string, damage: number): boolean {
    if (targetId === 'first_guardian:boss' && this.inBossArena && this.firstGuardian.status === 'fighting') {
      const res = this.firstGuardian.applyHit(
        damage,
        this.playerPos,
        false,
        this.bossArena,
        this.bossCallbacks,
        () => this.startBossDefeatCinematic(),
        'other',
        false,
      );
      if (res.hitApplied) {
        this.emitProjectedDamage(this.firstGuardian.position, res.finalDamage, 'مساندة الجنود', 'normal');
      }
      return this.firstGuardian.status !== 'fighting';
    }
    if (targetId.startsWith('giant:') && this.inBossArena && this.giantInvasion.isCombatActive()) {
      const rawId = targetId.slice('giant:'.length);
      const g = this.giantInvasion.allGiants.find((item) => item.id === rawId);
      if (!g || g.status === 'defeated' || g.status === 'hidden') return false;
      const res = this.giantInvasion.applyHit(
        rawId,
        damage,
        this.playerPos,
        false,
        this.bossArena,
        this.giantCallbacks,
      );
      if (res.appliedDamage > 0) {
        this.emitProjectedDamage(g.position, res.appliedDamage, 'مساندة الجنود', 'normal');
      }
      return res.defeatedNow;
    }
    if (targetId.startsWith('darkness_minion:') && this.inSecondBossWorld) {
      const rawId = targetId.slice('darkness_minion:'.length);
      const m = this.darknessKing.getAliveMinions().find((item) => item.id === rawId);
      if (!m) return false;
      const res = this.darknessKing.applyMinionHit(rawId, damage, this.playerPos);
      if (res.hitApplied) {
        this.emitProjectedDamage(m.position, res.finalDamage, 'مساندة الجنود', 'normal');
      }
      return m.hp <= 0;
    }
    if (targetId === 'darkness_king:boss' && this.inSecondBossWorld && this.darknessKing.status === 'fighting') {
      const res = this.darknessKing.applyHit(
        damage,
        this.playerPos,
        false,
        this.darknessCallbacks,
        's-rank-shadow',
      );
      if (res.hitApplied) {
        this.emitProjectedDamage(this.darknessKing.position, res.finalDamage, 'مساندة الجنود', 'normal');
      }
      return this.darknessKing.status !== 'fighting';
    }
    if (targetId === 'astral_titan:boss' && this.inAstralDimension && this.astralTitan.isFightable(true)) {
      const res = this.astralTitan.applyHit(damage, this.playerPos, this.astralHitCallbacks);
      if (res.appliedDamage > 0) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        this.emitProjectedDamage(aPos, res.appliedDamage, 'مساندة الجنود', 'normal');
      }
      return !this.astralTitan.isFightable(true);
    }
    if (targetId === 'ragna:boss' && this.inRagnaArena && this.ragnaBoss.isFightable(true)) {
      const applied = this.ragnaBoss.applyHit(damage, this.playerPos, this.ragnaCallbacks);
      if (applied > 0) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        this.emitProjectedDamage(rPos, applied, 'مساندة الجنود', 'normal');
      }
      return !this.ragnaBoss.isFightable(true);
    }
    if (targetId === 'random_gate:nearest' && this.inRandomGateWorld) {
      const gateTarget = this.randomGates.getNearestTarget(this.playerPos, 48);
      if (!gateTarget) return false;
      const res = this.randomGates.applyPlayerOrShadowAoE(
        gateTarget.pos,
        3.8,
        damage,
        false,
        'مساندة الجنود',
        this.getRandomGateCallbacks(),
        3,
      );
      return res.hitsApplied > 0 && !this.randomGates.getNearestTarget(gateTarget.pos, 2.5);
    }
    if (targetId === 'city_conquest:nearest' && this.inCityConquest) {
      const ccTarget = this.cityConquest.findCombatTarget(this.playerPos, 48);
      if (!ccTarget) return false;
      this.cityConquestCallbacks.ownedShadows = this.shadows.getOwnedShadows();
      const res = this.cityConquest.applyPlayerOrShadowAttack(
        ccTarget.pos,
        4.0,
        damage,
        false,
        'مساندة الجنود',
        this.cityConquestCallbacks,
      );
      return res.hitApplied && !this.cityConquest.findCombatTarget(ccTarget.pos, 2.5);
    }
    if (targetId.startsWith('raider:')) {
      return this.defense.damageRaiderById(targetId.slice('raider:'.length), damage);
    }
    if (targetId.startsWith('war_boss:') || targetId.startsWith('war_mob:')) {
      const kind = targetId.startsWith('war_boss:') ? 'boss' : 'mob';
      const rawId = targetId.slice(kind === 'boss' ? 'war_boss:'.length : 'war_mob:'.length);
      this.war.applyDefenseDamageToTarget(
        kind,
        rawId,
        damage,
        0x38bdf8,
        'دفاع القاعدة',
        this.getWarCallbacks(),
      );
      return false;
    }
    if (targetId.startsWith('street:')) {
      const rawId = targetId.slice('street:'.length);
      const enemy = this.npcs.enemies.find((e) => e.id === rawId && e.state !== 'defeated');
      if (!enemy) return false;
      const res = this.npcs.applyEnemyHit(
        enemy,
        damage,
        this.playerPos,
        damage >= 180,
        (defeated) => this.handleEnemyDefeatedReward(defeated),
        (pos) => this.combatVfx.spawnHitSparks(pos, 'special', 0x38bdf8),
      );
      return res.defeatedNow;
    }
    if (targetId === 'toji:invasion' && this.tojiInvasion.isFightable()) {
      const hitRes = this.tojiInvasion.applyHit(
        damage,
        this.playerPos,
        this.combatVfx,
        () => this.handleTojiInvasionDefeated(),
      );
      if (hitRes.hitApplied) {
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        this.emitProjectedDamage(tPos, hitRes.finalDamage, 'دفاع القاعدة', 'normal');
      }
      return hitRes.defeatedNow;
    }
    if (targetId === 'sasuke:boss' && this.sasukeBoss.isFightable()) {
      const applied = this.sasukeBoss.applyHit(damage, this.playerPos, this.sasukeCallbacks);
      if (applied > 0) {
        const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
        this.emitProjectedDamage(sPos, applied, 'مساندة الجنود', 'normal');
      }
      return !this.sasukeBoss.isFightable();
    }
    if (targetId === 'elemental:boss' && this.elementalBoss.isFightable()) {
      const applied = this.elementalBoss.applyHit(damage, this.playerPos, this.elementalCallbacks);
      if (applied > 0) {
        const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        this.emitProjectedDamage(ePos, applied, 'مساندة الجنود', 'normal');
      }
      return !this.elementalBoss.isFightable();
    }
    if (targetId === 'gojo:boss' && this.gojoBoss.isFightable()) {
      const applied = this.gojoBoss.applyHit(damage, this.playerPos, this.gojoCallbacks);
      if (applied > 0) {
        const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
        this.emitProjectedDamage(gPos, applied, 'مساندة الجنود', 'normal');
      }
      return !this.gojoBoss.isFightable();
    }
    return false;
  }

  public buyMilitaryStockItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    quantity: number,
  ): { ok: boolean; cost: number; messageAr: string } {
    const res = this.militaryBase.buyStockItem(kind, id, quantity, this.coins, this.hasInfiniteCoins());
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
    } else {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
    }
    return res;
  }

  public upgradeMilitaryDrills(): { ok: boolean; cost: number; messageAr: string } {
    const res = this.militaryBase.upgradeTrainingDrills(this.coins, this.hasInfiniteCoins());
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
    } else {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
    }
    return res;
  }

  public recruitMilitaryCitizen(
    citizenId: string,
    nameAr: string,
    districtAr: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
    post: MilitaryPostId = 'training_yard',
  ): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.recruitCitizen(citizenId, nameAr, districtAr, weaponId, gearId, post);
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) {
      this.audio.playPenaltyWarning();
    }
    this.emitHud();
    return res;
  }

  public assignMilitarySoldierPost(soldierId: string, post: MilitaryPostId): boolean {
    const ok = this.militaryBase.assignSoldierPost(soldierId, post);
    if (ok) this.emitHud();
    return ok;
  }

  public reequipMilitarySoldier(
    soldierId: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
  ): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.reequipSoldierFromDepot(soldierId, weaponId, gearId);
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
    return res;
  }

  public assignMilitaryShadow(shadowId: string, post: MilitaryPostId): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.assignShadowToBase(shadowId, post, this.shadows.getOwnedShadows());
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
    return res;
  }

  public removeMilitaryShadow(shadowId: string): void {
    this.militaryBase.removeShadowFromBase(shadowId, this.shadows.getOwnedShadows());
    this.emitHud();
  }

  public launchMilitaryMissile(
    missileId: MilitaryMissileId,
    targetId: MilitaryTargetRegionId,
  ): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.launchOffensiveMissile(
      missileId,
      targetId,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok && res.cost > 0 && !this.hasInfiniteCoins()) {
      this.coins = Math.max(0, this.coins - res.cost);
    }
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
    return res;
  }

  public launchManualDefenseMissile(
    missileId: MilitaryMissileId,
    options: { threatId?: string; buildingId?: MilitaryBuildingId },
  ): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.launchManualDefenseStrike(
      missileId,
      options,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok && res.cost > 0 && !this.hasInfiniteCoins()) {
      this.coins = Math.max(0, this.coins - res.cost);
    }
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
    return res;
  }

  public fireDefenseMissileAtThreat(): boolean {
    const hostiles = this.collectMilitaryHostiles();
    if (hostiles.length === 0) {
      this.callbacks.onToast('لا يوجد مهاجمون نشطون في المحيط حالياً.');
      return false;
    }
    hostiles.sort((a, b) => Math.hypot(a.x - 42, a.z - 93) - Math.hypot(b.x - 42, b.z - 93));
    const h = hostiles[0];
    const ok = this.militaryBase.fireDefensiveMissileAtWorldPoint(
      new THREE.Vector3(h.x, 1.0, h.z),
      h.id,
      true,
    );
    if (!ok) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast('نفد مخزون الصواريخ الاعتراضية والتكتيكية!');
    }
    this.emitHud();
    return ok;
  }

  public triggerMilitaryAttackEventTest(targetBuildingId?: MilitaryBuildingId, damage = 820): void {
    if (targetBuildingId) {
      this.militaryBase.triggerManualAttackScenario(targetBuildingId, damage);
    } else {
      this.militaryBase.triggerHostileAttackEvent(
        undefined,
        damage,
        'إنذار هجوم معادٍ مباشر على القاعدة العسكرية وKIRO CITY — اعترضه من مكتب القذائف!',
      );
    }
    this.emitHud();
  }

  public repairMilitaryBuilding(buildingId: MilitaryBuildingId): { ok: boolean; cost: number; messageAr: string } {
    const res = this.militaryBase.repairBuilding(buildingId, this.coins, this.hasInfiniteCoins());
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(res.messageAr);
    } else {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
    }
    this.emitHud();
    return res;
  }

  public toggleMilitaryGateLock(): void {
    const locked = this.militaryBase.toggleGateLock();
    this.callbacks.onToast(locked ? '🔒 تم إغلاق بوابة القاعدة العسكرية' : '🔓 تم فتح بوابة القاعدة العسكرية');
    this.emitHud();
  }

  public setMilitaryAutoDefense(enabled: boolean): void {
    this.militaryBase.setAutoDefenseEnabled(enabled);
    this.emitHud();
  }

  public setMilitaryAutoIntercept(enabled: boolean): void {
    this.militaryBase.setAutoInterceptMissiles(enabled);
    this.emitHud();
  }

  public selectMilitaryTarget(targetId: MilitaryTargetRegionId): void {
    this.militaryBase.selectTargetRegion(targetId);
    this.emitHud();
  }

  public selectMilitaryCityZone(buildingId: MilitaryBuildingId): void {
    this.militaryBase.selectCityZone(buildingId);
    this.emitHud();
  }

  public selectMilitaryMissile(missileId: MilitaryMissileId): void {
    this.militaryBase.selectMissileType(missileId);
    this.emitHud();
  }

  public setMilitaryAudioSettings(volume: number, muted: boolean): void {
    this.militaryBase.setMilitaryAudioSettings(volume, muted);
    this.emitHud();
  }

  public setMilitaryManualStrikeTarget(target: MilitaryManualStrikeTarget): void {
    this.militaryBase.setManualStrikeTarget(target);
    this.setMilitaryMonitorTarget(target.worldX, target.worldZ);
    this.emitHud();
  }

  public launchMilitaryManualCoordinateStrike(
    missileId: MilitaryMissileId,
    target: MilitaryManualStrikeTarget,
  ): void {
    this.audio.resume();
    this.setMilitaryMonitorTarget(target.worldX, target.worldZ);
    const res = this.militaryBase.launchManualCoordinateStrike(
      missileId,
      target,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public buyMilitaryBuildingMaterial(
    materialId: MilitaryBuildingMaterialId,
    qty: number,
  ): void {
    this.audio.resume();
    const res = this.militaryBase.buyBuildingMaterial(
      materialId,
      qty,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playCoin();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public repairOrRebuildMilitaryBuilding(buildingId: MilitaryBuildingId): void {
    this.audio.resume();
    const res = this.militaryBase.repairOrRebuildBuilding(
      buildingId,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      const bVer = this.militaryBase.getBuildingsVersion();
      this.lastSyncedBuildingsVer = bVer;
      this.cityConquest.syncDestructionVisuals(this.militaryBase.getBuildingsRef());
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public upgradeMilitaryBuilding(buildingId: MilitaryBuildingId): void {
    this.audio.resume();
    const res = this.militaryBase.upgradeBuildingDefense(
      buildingId,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public setOpenMilitaryArmoryDrawer(drawerId: string | null): void {
    if (this.militaryBase.setOpenArmoryDrawer(drawerId)) {
      this.emitHud();
    }
  }

  public takeMilitaryArmoryItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    qty = 1,
  ): void {
    const res = this.militaryBase.takeItemFromArmory(kind, id, qty);
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
  }

  public returnMilitaryArmoryItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    qty = 1,
  ): void {
    const res = this.militaryBase.returnItemToArmory(kind, id, qty);
    this.callbacks.onToast(res.messageAr);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.emitHud();
  }

  public reorderMilitaryArmoryItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    direction: 'up' | 'down',
  ): void {
    this.militaryBase.reorderArmoryItem(kind, id, direction);
    this.emitHud();
  }

  public autoSortMilitaryArmory(kind: 'weapon' | 'gear' | 'missile' | 'defense'): void {
    this.militaryBase.autoSortArmory(kind);
    this.callbacks.onToast('تمت إعادة ترتيب الدرج تلقائياً.');
    this.emitHud();
  }

  public pinMilitaryArmoryDrawer(drawerId: string | null): void {
    this.militaryBase.pinArmoryDrawer(drawerId);
    this.emitHud();
  }

  public trainMilitarySoldierManual(soldierId: string): void {
    const res = this.militaryBase.trainSoldierManual(soldierId, this.coins, this.hasInfiniteCoins());
    if (res.ok && res.cost > 0 && !this.hasInfiniteCoins()) {
      this.coins = Math.max(0, this.coins - res.cost);
    }
    if (res.ok) this.audio.playUpgradeSuccess();
    else this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public deployMilitarySoldiers(
    soldierIds: string[],
    missionType: MilitaryMissionType,
    targetId?: MilitaryTargetRegionId,
  ): void {
    const res = this.militaryBase.deploySoldiersToMission(soldierIds, missionType, targetId);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public recallMilitarySoldiers(soldierIds: string[]): void {
    const res = this.militaryBase.recallSoldiersFromMission(soldierIds);
    if (!res.ok) this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public setMilitarySoldiersAccompany(
    soldierIds: string[],
    accompany: boolean,
  ): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.setSoldiersAccompany(soldierIds, accompany, this.playerPos);
    if (res.ok) this.audio.playUpgradeSuccess();
    else this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return res;
  }

  public setMilitaryCompanionOrder(order: SoldierTacticalOrder): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.setCompanionOrder(order, this.playerPos);
    if (res.ok) this.audio.playUpgradeSuccess();
    else this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return res;
  }

  public recallAllMilitaryCompanions(): { ok: boolean; messageAr: string } {
    const res = this.militaryBase.recallAllAccompaniedSoldiers();
    if (res.ok) this.audio.playUpgradeSuccess();
    else this.audio.playPenaltyWarning();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return res;
  }

  public buildOrUpgradeMilitaryFacility(facilityId: MilitaryFacilityId): void {
    const res = this.militaryBase.buildOrUpgradeFacility(
      facilityId,
      this.coins,
      this.hasInfiniteCoins(),
    );
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public adjustMilitaryFacilityStaff(facilityId: MilitaryFacilityId, delta: number): void {
    this.militaryBase.adjustFacilityStaff(facilityId, delta);
    this.emitHud();
  }

  public toggleMilitaryFacilityActive(facilityId: MilitaryFacilityId): void {
    this.militaryBase.toggleFacilityActive(facilityId);
    this.emitHud();
  }

  public payMilitaryPayroll(): void {
    const res = this.militaryBase.payPayrollCycle(this.coins, this.hasInfiniteCoins());
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playCoin();
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public depositMilitaryBudget(amount: number): void {
    const res = this.militaryBase.depositMilitaryBudget(amount, this.coins, this.hasInfiniteCoins());
    if (res.ok) {
      if (res.cost > 0 && !this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playCoin();
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public toggleMilitaryEvacuation(active: boolean): void {
    this.militaryBase.toggleManualEvacuation(active);
    this.callbacks.onToast(
      active ? '🚨 تفعيل إخلاء السكان إلى الملاجئ!' : '✅ إنهاء حالة الإخلاء وعودة المدنيين.',
    );
    this.emitHud();
  }

  public clearMilitaryAlarm(): void {
    this.militaryBase.clearAlarm();
    this.callbacks.onToast('تم إلغاء حالة الإنذار والإخلاء والعودة للوضع الطبيعي.');
    this.emitHud();
  }

  public setRawCityTaxRatePct(ratePct: number): void {
    const applied = this.rawCityLife.setTaxRatePct(ratePct);
    this.audio.playCommandTerminalBeep();
    this.callbacks.onToast(`تم تحديث نسبة الضرائب في مكتب الاقتصاد إلى ${applied}% بنجاح.`);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public withdrawRawCityTreasury(amountOrAll: number | 'all'): { withdrawn: number } {
    const res = this.rawCityLife.withdrawTreasuryToPlayer(amountOrAll, Date.now());
    if (res.withdrawn > 0) {
      this.coins += res.withdrawn;
      this.recordDailyMetric('collect_resources', 1);
      this.audio.playCoin();
      this.callbacks.onToast(
        `تم سحب وتحويل ${res.withdrawn.toLocaleString('en-US')} عملة من خزينة المدينة إلى رصيدك الشخصي!`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
    } else {
      this.callbacks.onToast('خزينة المدينة فارغة حالياً ولا يوجد مبلغ للسحب.');
    }
    return res;
  }

  public collectRawCityTreasury(): { collected: number } {
    const res = this.withdrawRawCityTreasury('all');
    return { collected: res.withdrawn };
  }

  public buildRawCityExtraHouse(): { ok: boolean; cost: number; houseNameAr?: string; reasonAr?: string } {
    const res = this.rawCityLife.buildExtraHouse(this.coins, this.hasInfiniteCoins(), Date.now());
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.cost);
      }
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(
        `تم بناء ${res.houseNameAr}! ستنتقل إليها عائلة جديدة تلقائياً.`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.reasonAr || 'تعذّر بناء وحدة سكنية إضافية');
      this.emitHud();
    }
    return res;
  }

  private computeRawCityEmergency(): { isEmergency: boolean; reasonAr: string | null } {
    const milEvac = this.militaryBase.isEmergencyEvacuationActive();
    if (milEvac.active) {
      return {
        isEmergency: true,
        reasonAr: milEvac.reasonAr,
      };
    }

    const warPhase = this.war.getPhase();
    if (warPhase === 'attack_active' || warPhase === 'occupied') {
      return {
        isEmergency: true,
        reasonAr:
          warPhase === 'occupied'
            ? 'احتلال عسكري في أحياء KIRO CITY — السكان يحتمون داخل البيوت'
            : 'هجوم المملكة نشط — المدنيون يهرعون إلى منازلهم',
      };
    }

    const defenseSnap = this.defense.getHudSnapshot();
    if (defenseSnap.surveillance.threatLevel === 'critical') {
      return {
        isEmergency: true,
        reasonAr: `تهديد حرج على أسوار KIRO CITY (${defenseSnap.surveillance.directionAr.split('—')[0].trim()})`,
      };
    }

    if (this.npcs.hasAnyStreetEnemyFighting()) {
      return {
        isEmergency: true,
        reasonAr: 'اشتباك مع أعداء في شوارع KIRO CITY — المدنيون يبتعدون عن القتال',
      };
    }

    if (
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRandomGateWorld &&
      !this.inRagnaArena &&
      !this.inCityConquest &&
      this.tojiInvasion.isFightable()
    ) {
      return {
        isEmergency: true,
        reasonAr: 'غزو TOJI INVASION نشط في KIRO CITY — السكان يهرعون إلى الملاجئ الآمنة',
      };
    }

    if (
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRandomGateWorld &&
      !this.inCityConquest
    ) {
      if (this.astralTitan.isFightable(false) && this.astralTitan.status === 'fighting') {
        return {
          isEmergency: true,
          reasonAr: 'قتال ASTRAL TITAN داخل KIRO CITY — المدنيون في الملاجئ',
        };
      }
      if (this.sasukeBoss.isFightable() && this.sasukeBoss.getStatus() === 'fighting') {
        return {
          isEmergency: true,
          reasonAr: 'معركة ساسكي داخل KIRO CITY — المدنيون يحتمون في البيوت',
        };
      }
    }

    return { isEmergency: false, reasonAr: null };
  }

  private stepRawCityLife(delta: number): void {
    const emergency = this.computeRawCityEmergency();
    if (emergency.isEmergency !== this.rawCityLastEmergencyState) {
      this.rawCityLastEmergencyState = emergency.isEmergency;
      if (emergency.isEmergency) {
        this.callbacks.onToast('حالة طوارئ في KIRO CITY: المدنيون يهرعون إلى منازلهم للاحتماء!');
      } else {
        this.callbacks.onToast('انتهى الخطر في KIRO CITY: السكان يعودون تدريجياً إلى أعمالهم.');
      }
    }

    const onRawCitySurface =
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      !this.inCityConquest;
    const skipDirectives = !onRawCitySurface;
    if (skipDirectives) {
      this.pendingRawCityDirectiveSync = true;
    }

    const directives = this.rawCityLife.update(delta, Date.now(), {
      isEmergency: emergency.isEmergency,
      emergencyReasonAr: emergency.reasonAr,
      paused: false,
      citizenPositions: onRawCitySurface ? this.npcs.getCitizenPositionsMap() : undefined,
      skipDirectives,
    });
    if (directives.length > 0 || (onRawCitySurface && this.pendingRawCityDirectiveSync)) {
      this.pendingRawCityDirectiveSync = false;
      if (directives.length > 0) {
        this.npcs.syncPopulationDirectives(directives, this.physics);
      }
    }
    const shopEvents = this.rawCityLife.consumeShopInteractions();
    if (onRawCitySurface && shopEvents.length > 0) {
      for (let i = 0; i < shopEvents.length; i++) {
        this.npcs.triggerShopInteraction(shopEvents[i]);
      }
    }
    this.militaryBase.setExternalEvacuatedCount(this.rawCityLife.getFleeingOrShelteredCount());
  }

  private isShadowBagItem(item: Pick<GameItem, 'id'>): boolean {
    if (
      item.id === VARKON_SHADOW_ID ||
      item.id.startsWith(`${VARKON_SHADOW_ID}-`) ||
      item.id === DARKNESS_KING_SHADOW_ID ||
      item.id.startsWith(`${DARKNESS_KING_SHADOW_ID}-`) ||
      item.id === ASTRAL_TITAN_SHADOW_ID ||
      item.id === GOJO_SHADOW_ID ||
      item.id === MUZAN_SHADOW_ID ||
      item.id === RAGNA_SHADOW_ID ||
      item.id === TOJI_SHADOW_ID ||
      item.id === SASUKE_SHADOW_ID ||
      item.id === K_PLUS_SHADOW_ID ||
      item.id === ELEMENTAL_SHADOW_ID ||
      item.id === GIANT_MAIN_SHADOW_ID ||
      item.id === GIANT_SMALL_SHADOW_ID ||
      item.id.startsWith('shadow-war-boss-') ||
      item.id.startsWith('shadow-enemy-') ||
      item.id.startsWith('shadow-giant-') ||
      item.id.startsWith('shadow-citadel-') ||
      item.id.startsWith('redeem-')
    ) {
      return true;
    }
    return this.shadows.getOwnedShadowById(item.id) !== null;
  }

  private syncExtractedShadowToInventory(shadow: ShadowCompanion | null | undefined): void {
    if (!shadow) return;
    const effectiveDmg = Math.round(shadow.attackPower * Math.max(1, shadow.powerMultiplier ?? 1));
    const sellPrice = SHADOW_SELL_VALUES_BY_RANK[shadow.rank] ?? 500;
    const descAr = `ظل مستخرج (${shadow.rankAr}) · ضرر أساسي ${shadow.attackPower.toLocaleString('en-US')} — محفوظ في الحقيبة وقائمة الظلال.`;
    const existing = this.inventory.find((i) => i.id === shadow.id);
    if (existing) {
      existing.category = 'other';
      existing.quantity = 1;
      existing.name = shadow.nameEn;
      existing.nameAr = shadow.nameAr;
      existing.rarity = 'Legendary';
      existing.rarityAr = shadow.rankAr;
      existing.description = shadow.roleAr;
      existing.descriptionAr = descAr;
      existing.sellPrice = sellPrice;
      existing.stats = { ...existing.stats, damage: effectiveDmg, weightKg: 0 };
      if ((shadow.powerMultiplier ?? 1) > 1) {
        existing.powerMultiplier = shadow.powerMultiplier;
      }
      this.hudInventoryDirty = true;
      return;
    }
    const shadowBagItem: GameItem = {
      id: shadow.id,
      name: shadow.nameEn,
      nameAr: shadow.nameAr,
      rarity: 'Legendary',
      rarityAr: shadow.rankAr,
      category: 'other',
      description: shadow.roleAr,
      descriptionAr: descAr,
      buyPrice: 0,
      sellPrice,
      quantity: 1,
      stats: {
        damage: effectiveDmg,
        weightKg: 0,
      },
      ...((shadow.powerMultiplier ?? 1) > 1 ? { powerMultiplier: shadow.powerMultiplier } : {}),
      specialAbility: null,
    };
    this.inventory.unshift(shadowBagItem);
    this.hudInventoryDirty = true;
    this.callbacks.onItemCollected(shadowBagItem, 1);
  }

  public extractNearestShadow(): boolean {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const outcome = this.shadows.attemptExtractNearest(
      this.playerPos,
      inAnyBossWorld,
      this.combatVfx,
      this.playerRotY,
    );
    if (!outcome.attempted) {
      if (!inAnyBossWorld && this.war.attemptExtractNearestBossRemnant(this.playerPos, this.getWarCallbacks())) {
        this.markActiveGameplayInput();
        this.emitHud();
        return true;
      }
      return false;
    }
    this.markActiveGameplayInput();

    if (outcome.startedFoundingExtraction) {
      this.character.resetCombatPose();
      this.dodgeTimer = 0;
      this.keys.clear();
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.virtualSprint = false;
      const snap = this.shadows.getFoundingSummonSnapshot();
      if (snap) {
        this.playerRotY = snap.playerAimYaw;
      }
      // Strict audio rule: do NOT play Founding Titan music during Astral Titan extraction
      if (!this.shadows.isAstralExtractionActive()) {
        this.audio.startFoundingSummonMusic();
      }
      this.cameraShake = Math.max(this.cameraShake, 0.25);
      this.callbacks.onProgressChanged(true);
      this.emitHud();
      return true;
    }

    if (outcome.failedFoundingGateExtraction) {
      this.foundingShadowExtractedForRun = true;
      this.giantInvasionSinkProgress = 1;
      this.firstGuardian.setPostDefeatSink(1);
      if (this.inBossArena && !this.giantInvasionTriggeredForRun) {
        this.giantInvasionTriggeredForRun = true;
        this.giantInvasion.startSequence(this.bossArena, this.giantCallbacks);
      }
    }

    if (outcome.success) {
      if (outcome.extractedShadow) {
        this.syncExtractedShadowToInventory(outcome.extractedShadow);
        if (
          outcome.extractedShadow.sourceEnemyId.startsWith('citadel-') &&
          (!isCitadelFloor41To50Source(outcome.extractedShadow.sourceEnemyId) ||
            outcome.extractedShadow.sourceEnemyId === NOCTURNE_50_BOSS_SOURCE_ID)
        ) {
          this.citadel.markShadowSourceExtracted(outcome.extractedShadow.sourceEnemyId);
        }
      }
      const extractedRank = outcome.feedback?.rank;
      if (extractedRank === 'S') {
        this.recordDailyMetric('extract_shadow_s', 1);
      } else if (extractedRank === 'K+') {
        this.recordDailyMetric('extract_shadow_k_plus', 1);
      }
      this.audio.playShadowExtractSuccess(outcome.feedback?.isBossShadow ?? false);
      this.cameraShake = Math.max(this.cameraShake, outcome.feedback?.isBossShadow ? 0.36 : 0.18);
      this.autoFillEmptyMasterGateGuards();
      this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
      this.evaluatePlayerRankPromotions(true);
    } else {
      this.audio.playShadowExtractFail();
    }
    if (outcome.feedback) {
      this.callbacks.onToast(outcome.feedback.messageAr);
    }
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return outcome.success;
  }

  public toggleSummonShadow(shadowId: string): boolean {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const res = this.shadows.toggleSummon(
      shadowId,
      this.playerPos,
      inAnyBossWorld,
      this.playerRotY,
      this.physics,
      this.inBossArena ? this.bossArena : undefined,
      this.level,
    );
    if (res.ok) {
      if (res.dismissedFoundingTitan) {
        this.audio.stopFoundingSummonAudio();
        this.audio.stopFoundingSummonMusic();
        this.audio.playShadowRemnantAppear();
      } else if (res.summoned) {
        this.audio.playShadowSummonCalm();
      } else {
        this.audio.playShadowRemnantAppear();
      }
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return Boolean(res.summoned);
  }

  public equipShadow(shadowId: string): void {
    this.audio.resume();
    const res = this.shadows.equipShadow(shadowId);
    if (res.ok) {
      this.audio.playCoin();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public upgradeShadow(shadowId: string): void {
    this.audio.resume();
    const res = this.shadows.upgradeShadow(
      shadowId,
      this.hasInfiniteCoins() ? Number.MAX_SAFE_INTEGER : this.coins,
    );
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins -= res.cost;
      }
      const updatedShadow = this.shadows.getOwnedShadowById(shadowId);
      if (updatedShadow && this.inventory.some((i) => i.id === shadowId)) {
        this.syncExtractedShadowToInventory(updatedShadow);
      }
      this.unlockedAchievements.add('ach-first-shadow-evolved');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
  }

  public upgradeShadowToSWithShards(shadowId: string): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const res = this.shadows.upgradeShadowToS(
      shadowId,
      IS_DEVELOPER_TEST_MODE ? Number.MAX_SAFE_INTEGER : this.shadowShards,
    );
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards = Math.max(0, this.shadowShards - res.shardsSpent);
      }
      if (res.updated && this.inventory.some((i) => i.id === shadowId)) {
        this.syncExtractedShadowToInventory(res.updated);
      }
      this.unlockedAchievements.add('ach-first-shadow-evolved');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return { ok: res.ok, messageAr: res.messageAr };
  }

  public upgradeNebulaWingRankWithShards(shadowId: string): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const res = this.shadows.upgradeNebulaWingRank(
      shadowId,
      IS_DEVELOPER_TEST_MODE ? Number.MAX_SAFE_INTEGER : this.shadowShards,
    );
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards = Math.max(0, this.shadowShards - res.shardsSpent);
      }
      if (res.updated && this.inventory.some((i) => i.id === shadowId)) {
        this.syncExtractedShadowToInventory(res.updated);
      }
      this.unlockedAchievements.add('ach-first-shadow-evolved');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return { ok: res.ok, messageAr: res.messageAr };
  }

  public mergeShadowsWithShards(
    primaryId: string,
    secondaryId: string,
  ): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const res = this.shadows.mergeShadows(
      primaryId,
      secondaryId,
      IS_DEVELOPER_TEST_MODE ? Number.MAX_SAFE_INTEGER : this.shadowShards,
      this.playerPos,
      this.inBossArena,
    );
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards = Math.max(0, this.shadowShards - res.shardsSpent);
      }
      const secInvIdx = this.inventory.findIndex((i) => i.id === secondaryId);
      if (secInvIdx !== -1) {
        this.inventory.splice(secInvIdx, 1);
        this.hudInventoryDirty = true;
      }
      if (res.merged && this.inventory.some((i) => i.id === primaryId)) {
        this.syncExtractedShadowToInventory(res.merged);
      }
      this.unlockedAchievements.add('ach-first-shadow-evolved');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playShadowExtractSuccess(true);
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return { ok: res.ok, messageAr: res.messageAr };
  }

  public evolveDarknessKingToKWithShards(
    shadowId: string,
  ): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const res = this.shadows.evolveDarknessKingToK(
      shadowId,
      IS_DEVELOPER_TEST_MODE ? Number.MAX_SAFE_INTEGER : this.shadowShards,
    );
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards = Math.max(0, this.shadowShards - res.shardsSpent);
      }
      if (res.evolved && this.inventory.some((i) => i.id === shadowId)) {
        this.syncExtractedShadowToInventory(res.evolved);
      }
      this.unlockedAchievements.add('ach-first-shadow-evolved');
      this.unlockedAchievements.add('ach-shadow-rank-k');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playShadowExtractSuccess(true);
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return { ok: res.ok, messageAr: res.messageAr };
  }

  public autoAssignShadows(): {
    ok: boolean;
    assignedIds: string[];
    maxAllowed: number;
    messageAr: string;
  } {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const bagShadowIds = new Set<string>();
    for (const item of this.inventory) {
      if (this.isShadowBagItem(item)) {
        bagShadowIds.add(item.id);
      }
    }
    const res = this.shadows.autoAssignBestShadows(
      this.playerPos,
      inAnyBossWorld,
      this.playerRotY,
      this.level,
      bagShadowIds,
    );
    if (res.ok) {
      this.audio.playShadowSummonCalm();
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return res;
  }

  public sellShadow(
    shadowId: string,
    _confirmProtectedBossSale = true,
  ): { ok: boolean; coinsEarned: number; messageAr: string } {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const res = this.shadows.sellShadow(shadowId, this.playerPos, inAnyBossWorld);
    if (!res.ok) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
      return { ok: false, coinsEarned: 0, messageAr: res.messageAr };
    }

    this.coins += res.coinsEarned;
    const invIdx = this.inventory.findIndex((i) => i.id === shadowId);
    if (invIdx !== -1) {
      this.inventory.splice(invIdx, 1);
      this.hudInventoryDirty = true;
    }

    let gateGuardChanged = false;
    if (this.masterGateGuardShadowIds[0] === shadowId) {
      this.masterGateGuardShadowIds[0] = null;
      gateGuardChanged = true;
    }
    if (this.masterGateGuardShadowIds[1] === shadowId) {
      this.masterGateGuardShadowIds[1] = null;
      gateGuardChanged = true;
    }
    if (gateGuardChanged) {
      this.cachedGateGuardIdsHud = [
        this.masterGateGuardShadowIds[0],
        this.masterGateGuardShadowIds[1],
      ];
      this.playerHouses.syncGateGuards(
        this.shadows.getOwnedShadows(),
        this.masterGateGuardShadowIds,
      );
    }

    this.audio.playCoin();
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return { ok: true, coinsEarned: res.coinsEarned, messageAr: res.messageAr };
  }

  private consumeInventoryItemCount(itemId: string, countToDeduct: number): void {
    let remainingToDeduct = countToDeduct;
    for (let i = this.inventory.length - 1; i >= 0 && remainingToDeduct > 0; i--) {
      const item = this.inventory[i];
      if (item.id !== itemId) continue;
      const qty = Math.max(1, item.quantity || 1);
      if (qty <= remainingToDeduct) {
        remainingToDeduct -= qty;
        this.inventory.splice(i, 1);
      } else {
        item.quantity = qty - remainingToDeduct;
        remainingToDeduct = 0;
      }
    }
    const stillHasItem = this.inventory.some((it) => it.id === itemId);
    if (!stillHasItem && itemId === SASUKE_SWORD_ID && this.equipped.swordId === SASUKE_SWORD_ID) {
      this.equipped.swordId = null;
      this.syncCharacterEquipment();
      this.syncPlayerDerivedStats(false);
    }
    this.hudInventoryDirty = true;
  }

  public unlockSasukeShadowFromShop(): { ok: boolean; messageAr: string } {
    this.audio.resume();
    if (this.shadows.hasSasukeShadow()) {
      const dupMsg = 'تمتلك Sasuke Shadow K+ بالفعل ولا يمكن الحصول عليه مجدداً.';
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(dupMsg);
      return { ok: false, messageAr: dupMsg };
    }

    const swordCount = this.inventory.reduce(
      (sum, item) => (item.id === SASUKE_SWORD_ID ? sum + Math.max(1, item.quantity || 1) : sum),
      0,
    );
    const eyeCount = this.inventory.reduce(
      (sum, item) => (item.id === SHARINGAN_EYE_ID ? sum + Math.max(1, item.quantity || 1) : sum),
      0,
    );

    if (!IS_DEVELOPER_TEST_MODE && (swordCount < SASUKE_SHADOW_SWORD_REQ || eyeCount < SASUKE_SHADOW_EYE_REQ)) {
      const missingMsg = `المتطلبات غير مكتملة: تحتاج سيف ساسكي (${swordCount}/${SASUKE_SHADOW_SWORD_REQ}) وعيون الشارينغان (${eyeCount}/${SASUKE_SHADOW_EYE_REQ}).`;
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(missingMsg);
      return { ok: false, messageAr: missingMsg };
    }

    const grantRes = this.shadows.grantSasukeShadowFromShop(
      this.playerPos,
      this.inGojoVoidDomain ||
        this.inBossArena ||
        this.inSecondBossWorld ||
        this.inAstralDimension ||
        this.inRagnaArena ||
        this.inMuzanTunnel ||
        this.inKPlusGateArena,
      this.playerRotY,
    );
    if (!grantRes.ok || !this.shadows.hasSasukeShadow()) {
      this.audio.playPenaltyWarning();
      return {
        ok: false,
        messageAr: grantRes.messageAr || 'تعذر فتح Sasuke Shadow K+ حالياً — لم يتم خصم أي أغراض.',
      };
    }

    // Deduct required sword & Sharingan eyes ONLY AFTER confirming the shadow was granted
    if (!IS_DEVELOPER_TEST_MODE) {
      this.consumeInventoryItemCount(SASUKE_SWORD_ID, SASUKE_SHADOW_SWORD_REQ);
      this.consumeInventoryItemCount(SHARINGAN_EYE_ID, SASUKE_SHADOW_EYE_REQ);
    }
    this.syncExtractedShadowToInventory(this.shadows.getOwnedShadowById(SASUKE_SHADOW_ID));

    this.unlockedAchievements.add('ach-sasuke-shadow');
    this.unlockedAchievements.add('ach-shadow-rank-k');
    this.evaluatePlayerRankPromotions(true);
    this.audio.playShadowExtractSuccess(true);
    this.callbacks.onToast(grantRes.messageAr);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return { ok: true, messageAr: grantRes.messageAr };
  }

  public buyShadowFromShop(sourceEnemyId: string): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const offer = SHADOW_SHOP_CATALOG.find(
      (o) => o.sourceEnemyId === sourceEnemyId || o.id === sourceEnemyId,
    );
    if (!offer) {
      const msg = 'هذا الظل غير متوفر في متجر الظلال حالياً.';
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(msg);
      this.emitHud();
      return { ok: false, messageAr: msg };
    }

    if (
      offer.uniqueOwned &&
      (this.shadows.hasOwnedShadowBySource(offer.sourceEnemyId) ||
        this.shadows.getOwnedShadowById(offer.id) !== null)
    ) {
      const msg = `تمتلك ${offer.nameAr} بالفعل ولا يمكن شراء نسخة إضافية منه.`;
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(msg);
      this.emitHud();
      return { ok: false, messageAr: msg };
    }

    const bypassCoins = this.isOwnerAccount || IS_DEVELOPER_TEST_MODE;
    if (!bypassCoins && this.coins < offer.buyPrice) {
      const msg = `رصيدك غير كافٍ · تحتاج ${offer.buyPrice.toLocaleString('en-US')} د.س لشراء ${offer.nameAr}`;
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(msg);
      this.emitHud();
      return { ok: false, messageAr: msg };
    }

    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const res = this.shadows.grantShadowFromShop(
      offer.sourceEnemyId,
      this.playerPos,
      inAnyBossWorld,
      this.playerRotY,
    );
    if (!res.ok || !res.shadow) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
      return { ok: false, messageAr: res.messageAr };
    }

    if (!bypassCoins) {
      this.coins = Math.max(0, this.coins - offer.buyPrice);
    }
    this.syncExtractedShadowToInventory(res.shadow);

    if (res.shadow.id === SASUKE_SHADOW_ID || res.shadow.sourceEnemyId === SASUKE_BOSS_SOURCE_ID) {
      this.unlockedAchievements.add('ach-sasuke-shadow');
    }
    if (res.shadow.id === ASTRAL_TITAN_SHADOW_ID) {
      this.unlockedAchievements.add('ach-astral-titan-shadow');
    }
    if (res.shadow.rank === 'K' || res.shadow.rank === 'K+') {
      this.unlockedAchievements.add('ach-shadow-rank-k');
    }

    this.syncCityConquestShadows();
    this.autoFillEmptyMasterGateGuards();
    this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    this.militaryBase.syncShadowRigs(this.shadows.getOwnedShadows());
    this.evaluatePlayerRankPromotions(true);
    this.audio.playShadowExtractSuccess(Boolean(res.shadow.isBossShadow));
    this.callbacks.onToast(res.messageAr);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return { ok: true, messageAr: res.messageAr };
  }

  /** Grants a boss Shadow Shard reward at most once per unique run ID, persisted in SaveData. */
  private grantOneTimeBossShardReward(rewardId: string | null, amount: number): number {
    if (!rewardId || amount <= 0 || this.claimedBossShardRewardIds.has(rewardId)) {
      return 0;
    }
    this.claimedBossShardRewardIds.add(rewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.shadowShards += amount;
    return amount;
  }

  public toggleSummonEquippedShadow(): boolean {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const res = this.shadows.toggleSummonEquippedShadow(
      this.playerPos,
      inAnyBossWorld,
      this.playerRotY,
      this.physics,
      this.inBossArena ? this.bossArena : undefined,
      this.level,
    );
    if (res.ok) {
      if (res.dismissedFoundingTitan) {
        this.audio.stopFoundingSummonAudio();
        this.audio.stopFoundingSummonMusic();
        this.audio.playShadowRemnantAppear();
      } else if (res.summoned) {
        this.audio.playShadowSummonCalm();
      } else {
        this.audio.playShadowRemnantAppear();
      }
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return Boolean(res.summoned);
  }

  public toggleSummonAllShadows(): boolean {
    this.audio.resume();
    const inAnyBossWorld =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena;
    const res = this.shadows.toggleSummonAllShadows(
      this.playerPos,
      inAnyBossWorld,
      this.playerRotY,
      this.physics,
      this.inBossArena ? this.bossArena : undefined,
      this.level,
    );
    if (res.ok) {
      if (res.dismissedFoundingTitan) {
        this.audio.stopFoundingSummonAudio();
        this.audio.stopFoundingSummonMusic();
        this.audio.playShadowRemnantAppear();
      } else if (res.summoned) {
        this.audio.playShadowSummonCalm();
      } else {
        this.audio.playShadowRemnantAppear();
      }
      this.callbacks.onProgressChanged(true);
    } else {
      this.audio.playPenaltyWarning();
    }
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    return Boolean(res.summoned);
  }

  public interactWorld(): void {
    if (
      this.shadows.isFoundingSummonCinematicActive() ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    this.markActiveGameplayInput();
    const inAnyArenaWorld =
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inItachiArena ||
      this.inCityConquest;
    if (!inAnyArenaWorld) {
      if (this.starterChest.isNear(this.playerPos) && !this.starterChest.isClaimed()) {
        this.interactStarterChest();
        return;
      }
      if (this.arsenalChest.isNear(this.playerPos) && !this.arsenalChest.isClaimed()) {
        this.claimArsenalChest();
        return;
      }
      if (this.preBossChest.isNear(this.playerPos) && !this.preBossChest.isClaimed()) {
        this.interactPreBossChest();
        return;
      }
    }

    if (
      this.shadows.getNearestRemnant(
        this.playerPos,
        this.inBossArena ||
          this.inSecondBossWorld ||
          this.inAstralDimension ||
          this.inRagnaArena ||
          this.inMuzanTunnel ||
          this.inKPlusGateArena ||
          this.inItachiArena,
      )
    ) {
      this.extractNearestShadow();
      return;
    }

    if (!inAnyArenaWorld) {
      const warCb = this.getWarCallbacks();
      if (this.war.attemptExtractNearestBossRemnant(this.playerPos, warCb)) {
        this.emitHud();
        return;
      }
      if (this.war.contributeRebuild(this.playerPos, warCb)) {
        this.emitHud();
        return;
      }
    }

    const prompt = this.getActivePrompt();
    if (!prompt) return;

    this.audio.resume();
    if (prompt.kind === 'arena_enter') {
      this.startBossGateCinematicEntry();
      return;
    }
    if (prompt.kind === 'arena_exit') {
      this.exitBossArena();
      return;
    }
    if (prompt.kind === 'second_arena_enter') {
      this.startSecondBossGateEntry();
      return;
    }
    if (prompt.kind === 'second_arena_exit') {
      this.startSecondBossExit();
      return;
    }
    if (prompt.kind === 'random_gate_enter') {
      this.enterRandomGateWorld();
      return;
    }
    if (prompt.kind === 'random_gate_exit') {
      this.exitRandomGateWorld(true, 'manual');
      return;
    }
    if (prompt.kind === 'astral_arena_enter') {
      this.enterAstralDimension();
      return;
    }
    if (prompt.kind === 'astral_arena_exit') {
      this.exitAstralDimension();
      return;
    }
    if (prompt.kind === 'ragna_arena_enter') {
      this.enterRagnaArena();
      return;
    }
    if (prompt.kind === 'ragna_arena_exit') {
      this.exitRagnaArena();
      return;
    }
    if (prompt.kind === 'muzan_tunnel_enter') {
      this.enterMuzanTunnel();
      return;
    }
    if (prompt.kind === 'muzan_tunnel_exit') {
      this.exitMuzanTunnel();
      return;
    }
    if (prompt.kind === 'k_plus_gate_enter') {
      this.enterKPlusGateArena();
      return;
    }
    if (prompt.kind === 'k_plus_gate_exit') {
      this.exitKPlusGateArena(false);
      return;
    }
    if (prompt.kind === 'itachi_arena_enter') {
      this.enterItachiArena();
      return;
    }
    if (prompt.kind === 'itachi_arena_exit') {
      this.exitItachiArena();
      return;
    }
    if (prompt.kind === 'k_plus_gate_sealed') {
      if (IS_DEVELOPER_TEST_MODE) {
        this.enterKPlusGateArena();
        return;
      }
      this.audio.playPenaltyWarning();
      this.callbacks.onToast('الباب الضخم مختوم! اهزم الحارس موزان (S-RANK) لفتح الطريق نحو بوابة K+.');
      return;
    }
    if (prompt.kind === 'citadel_locked_gate') {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        `بوابة قلعة KIRO مغلقة! ارفع رتبتك إلى ${CITADEL_MIN_PLAYER_RANK} أولاً.`,
      );
      return;
    }
    if (prompt.kind === 'citadel_elevator') {
      if (!this.isCitadelEntryUnlocked()) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `المصعد المركزي مغلق! يجب الوصول إلى رتبة ${CITADEL_MIN_PLAYER_RANK} أولاً.`,
        );
        return;
      }
      this.audio.playNpcGreet();
      this.callbacks.onOpenCitadelElevator();
      return;
    }
    if (prompt.kind === 'citadel_secret_door') {
      this.citadel.openSecretDoorForCurrentFloor(this.getCitadelCallbacks());
      this.audio.playChestOpen();
      this.emitHud();
      return;
    }
    if (prompt.kind === 'citadel_speed_start' && prompt.citadelChallengeId) {
      if (this.citadel.startSpeedChallenge(prompt.citadelChallengeId)) {
        this.audio.playNpcGreet();
      }
      this.emitHud();
      return;
    }
    if (prompt.kind === 'citadel_challenge_chest' && prompt.citadelChallengeId) {
      const res = this.citadel.claimChallengeChest(
        prompt.citadelChallengeId,
        this.getCitadelCallbacks(),
      );
      if (!res.ok) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(res.messageAr);
      }
      return;
    }
    if (prompt.kind === 'citadel_secret_chest') {
      this.citadel.claimSecretRewardForCurrentFloor(this.getCitadelCallbacks());
      return;
    }
    if (prompt.kind === 'citadel_secret_wall') {
      this.citadel.interactBreakableWallWithKey(
        this.physics,
        this.combatVfx,
        this.getCitadelCallbacks(),
      );
      this.audio.playSwordHit('combo');
      this.emitHud();
      return;
    }
    if (prompt.kind === 'citadel_secret_puzzle') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenCitadelPuzzle(
        prompt.citadelSecretFloor ?? this.citadel.getCurrentFloor(),
      );
      return;
    }
    if (prompt.kind === 'city_conquest_enter') {
      this.enterCityConquest();
      return;
    }
    if (prompt.kind === 'city_conquest_exit') {
      this.exitCityConquest('manual');
      return;
    }
    if (prompt.kind === 'city_conquest_throne' || prompt.kind === 'city_conquest_command_table') {
      this.audio.playNpcGreet();
      const owned = this.shadows.getOwnedShadows();
      this.cityConquestCallbacks.ownedShadows = owned;
      this.cityConquest.syncOwnedShadows(owned);
      this.callbacks.onOpenCityConquestCommand();
      return;
    }
    if (prompt.kind === 'city_conquest_treasury') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenCityConquestEconomy('economy');
      return;
    }
    if (prompt.kind === 'city_conquest_admin_shop') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenCityConquestEconomy('shop');
      return;
    }
    if (prompt.kind === 'city_management_office') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenCityManagement();
      return;
    }
    if (prompt.kind === 'military_missile_desk') {
      this.audio.playCommandTerminalBeep();
      this.callbacks.onOpenMilitaryBase('missiles');
      return;
    }
    if (prompt.kind === 'military_command_room') {
      this.audio.playCommandTerminalBeep();
      this.callbacks.onOpenMilitaryBase('command');
      return;
    }
    if (prompt.kind === 'military_armory_shop') {
      this.audio.playCommandTerminalBeep();
      this.callbacks.onOpenMilitaryBase('armory');
      return;
    }
    if (prompt.kind === 'military_training_yard') {
      this.audio.playCommandTerminalBeep();
      this.callbacks.onOpenMilitaryBase('soldiers');
      return;
    }
    if (prompt.kind === 'military_base_gate') {
      this.toggleMilitaryGateLock();
      return;
    }
    if (prompt.kind === 'city_conquest_royal_bed') {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast('استرحت في الأجنحة الملكية · تمت استعادة الصحة والطاقة 100%!');
      this.emitHud();
      return;
    }

    if (prompt.kind === 'shadow_evolution') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenShadowEvolution();
      return;
    }

    if (prompt.kind === 'war_commander') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenWarCommander();
      return;
    }

    if (prompt.kind === 'war_rebuild') {
      if (this.war.contributeRebuild(this.playerPos, this.getWarCallbacks())) {
        this.emitHud();
      }
      return;
    }

    if (prompt.kind === 'shop' && prompt.shopType && prompt.buildingId) {
      const shopBlock = this.war.isBlockedShop(prompt.shopType);
      if (!IS_DEVELOPER_TEST_MODE && shopBlock.blocked) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `هذا المتجر مغلق بسبب احتلال حي ${shopBlock.districtAr}! حرّر الحي أولاً`,
        );
        return;
      }
      const customShop = this.customMap.getShopSpec(prompt.buildingId);
      if (customShop) {
        this.audio.playNpcGreet();
        this.callbacks.onOpenShop(
          prompt.shopType,
          customShop.npcNameAr || 'بائع المشروع',
          customShop.nameAr,
        );
        return;
      }
      const b = this.buildings.getBuildingById(prompt.buildingId);
      const station = b?.stations?.find(
        (st) => st.npcId === prompt.npcId || st.shopType === prompt.shopType,
      );
      if (prompt.npcId) {
        this.npcs.facePlayer(prompt.npcId, this.playerPos);
      }
      this.audio.playNpcGreet();
      this.callbacks.onOpenShop(
        prompt.shopType,
        station?.npcNameAr ?? b?.npcNameAr ?? 'البائع',
        b?.nameAr ?? 'المتجر',
      );
      return;
    }

    if (prompt.kind === 'home_bed' || prompt.kind === 'home_storage') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenHomeMenu();
      return;
    }

    if (prompt.kind === 'house_door_locked') {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        prompt.sublabelAr || 'هذا المنزل مقفل! اشترِهِ من ركن العقارات والبيوت في المتجر',
      );
      this.callbacks.onOpenShop('houses', 'المهندس سامر', 'المتجر');
      return;
    }

    if (prompt.kind === 'master_sofa') {
      if (this.isSittingOnSofa) {
        this.callbacks.onOpenTvCameras(this.activeTvCameraId);
      } else if (prompt.sofaPos) {
        this.sitOnMasterSofa(
          prompt.sofaPos,
          prompt.sofaYaw ?? Math.PI,
          prompt.floorNumber ?? 1,
        );
      }
      return;
    }

    if (prompt.kind === 'master_tv') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenTvCameras(this.activeTvCameraId);
      return;
    }

    if (prompt.kind === 'master_fridge') {
      this.playerHouses.pulseFridgeDoorOpen(3.2);
      this.audio.playDoorOpen();
      this.callbacks.onOpenFridge();
      return;
    }

    if (prompt.kind === 'master_gate_guards') {
      this.audio.playNpcGreet();
      this.callbacks.onOpenGateGuardSelect();
      return;
    }

    if (prompt.kind === 'door' && prompt.buildingId) {
      const b = this.buildings.getBuildingById(prompt.buildingId);
      if (!b) return;
      const inside = this.buildings.getInsideBuilding(this.playerPos);
      const targetSpot = inside?.id === b.id ? b.outsideSpot : b.insideSpot;
      this.playerPos.set(targetSpot.x, inside?.id === b.id ? 0.12 : b.floorY, targetSpot.z);
      this.playerVel.set(0, 0, 0);
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      this.audio.playDoorOpen();
      this.emitHud();
      return;
    }

    if (prompt.kind === 'npc' && prompt.npcId) {
      this.talkToNpc(prompt.npcId);
    }
  }

  public talkToNpc(npcId: string): void {
    const customDlg = this.customMap.getNpcDialogue(npcId);
    if (customDlg) {
      this.audio.resume();
      this.audio.playNpcGreet();
      this.callbacks.onOpenNpcDialogue(customDlg);
      return;
    }
    this.npcs.facePlayer(npcId, this.playerPos);
    const dialogue = this.npcs.getDialogueForNpc(npcId);
    if (!dialogue) return;
    this.audio.resume();
    this.audio.playNpcGreet();
    this.callbacks.onOpenNpcDialogue(dialogue);
  }

  public exitCurrentBuilding(): void {
    const inside = this.buildings.getInsideBuilding(this.playerPos);
    if (!inside) return;
    this.audio.resume();
    this.playerPos.set(inside.outsideSpot.x, 0.12, inside.outsideSpot.z);
    this.playerVel.set(0, 0, 0);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.audio.playDoorOpen();
    this.emitHud();
  }

  public buyShopItem(itemId: string, consumeImmediately = false, quantity = 1): boolean {
    const template = ITEM_CATALOG[itemId];
    if (!template) return false;
    const price = template.buyPrice ?? template.sellPrice * 2;
    const requiredLevel = template.requiredLevel ?? 0;
    const requestedQty = Math.max(
      1,
      Math.min(99, Math.floor(Number.isFinite(quantity) ? quantity : 1)),
    );
    const isWearableOrWeapon =
      template.category === 'hoodie' ||
      template.category === 'shirt' ||
      template.category === 'pants' ||
      template.category === 'shoes' ||
      template.category === 'sword' ||
      template.category === 'crown';
    const effectiveQty = isWearableOrWeapon ? 1 : requestedQty;
    const totalPrice = price * effectiveQty;
    this.audio.resume();

    if (!IS_DEVELOPER_TEST_MODE && requiredLevel > 0 && this.level < requiredLevel) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        `مقفل! يتطلب الوصول إلى المستوى ${requiredLevel} لشراء ${template.nameAr}`,
      );
      return false;
    }

    if (isWearableOrWeapon && this.inventory.some((i) => i.id === template.id)) {
      this.callbacks.onToast(`أنت تملك ${template.nameAr} بالفعل في حقيبتك`);
      return false;
    }

    const tokenReq = template.requiredTokens;
    if (!IS_DEVELOPER_TEST_MODE && tokenReq) {
      const totalReqTokens = tokenReq.count * effectiveQty;
      const ownedTokens = this.inventory.reduce(
        (sum, entry) => (entry.id === tokenReq.itemId ? sum + entry.quantity : sum),
        0,
      );
      if (ownedTokens < totalReqTokens) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `تحتاج ${totalReqTokens} ${tokenReq.labelAr ?? 'MUZAN TOKEN'} مع ${totalPrice.toLocaleString('en-US')} د.س لشراء ${template.nameAr}`,
        );
        return false;
      }
    }

    const bypassCoins = IS_DEVELOPER_TEST_MODE
      ? true
      : requiredLevel > 0 || Boolean(tokenReq)
        ? this.isOwnerAccount
        : this.hasInfiniteCoins();
    if (!bypassCoins && this.coins < totalPrice) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        tokenReq
          ? `تحتاج ${tokenReq.count} ${tokenReq.labelAr ?? 'MUZAN TOKEN'} + ${totalPrice.toLocaleString('en-US')} د.س معاً لشراء ${template.nameAr}`
          : `رصيدك غير كافٍ · تحتاج ${totalPrice.toLocaleString('en-US')} د.س`,
      );
      return false;
    }

    if (!IS_DEVELOPER_TEST_MODE && tokenReq) {
      let remainingToConsume = tokenReq.count * effectiveQty;
      for (let i = this.inventory.length - 1; i >= 0 && remainingToConsume > 0; i--) {
        const entry = this.inventory[i];
        if (entry.id !== tokenReq.itemId) continue;
        if (entry.quantity > remainingToConsume) {
          entry.quantity -= remainingToConsume;
          remainingToConsume = 0;
        } else {
          remainingToConsume -= entry.quantity;
          this.inventory.splice(i, 1);
        }
      }
      this.hudInventoryDirty = true;
    }

    if (!bypassCoins) {
      this.coins -= totalPrice;
    }

    if (consumeImmediately && template.category === 'food') {
      const heal = (template.stats.healHp ?? 20) * effectiveQty;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.character.triggerHandEat(this.getFoodColorHex(template.id));
      this.audio.playEatFood();
      this.callbacks.onToast(`تناولت ${effectiveQty > 1 ? `${effectiveQty}× ` : ''}${template.nameAr} (+${heal} صحة)`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return true;
    }

    const added = this.addItemToInventory(template, effectiveQty);
    this.playerHouses.syncFridgeInventory(this.inventory);
    this.evaluatePlayerRankPromotions(true);
    this.audio.playCoin();
    this.callbacks.onItemCollected(added, effectiveQty);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return true;
  }

  private applyUpgradePreviewToItem(
    item: GameItem,
    preview: ReturnType<typeof getUpgradePreview>,
  ): void {
    item.upgradeLevel = Math.min(preview.maxLevel, preview.level + 1);
    item.maxUpgradeLevel = preview.maxLevel;
    if (item.category === 'sword') {
      item.stats.damage = preview.nextStat;
    } else {
      item.stats.defense = preview.nextStat;
    }
    if (preview.extraDeltas) {
      if (preview.extraDeltas.bonusHp) {
        item.stats.bonusHp = (item.stats.bonusHp ?? 0) + preview.extraDeltas.bonusHp;
      }
      if (preview.extraDeltas.speedBonusPct) {
        item.stats.speedBonusPct =
          (item.stats.speedBonusPct ?? 0) + preview.extraDeltas.speedBonusPct;
      }
      if (preview.extraDeltas.swordDamagePct) {
        item.stats.swordDamagePct =
          (item.stats.swordDamagePct ?? 0) + preview.extraDeltas.swordDamagePct;
      }
      if (preview.extraDeltas.attackPowerPct) {
        item.stats.attackPowerPct =
          (item.stats.attackPowerPct ?? 0) + preview.extraDeltas.attackPowerPct;
      }
      if (preview.extraDeltas.defensePct) {
        item.stats.defensePct = (item.stats.defensePct ?? 0) + preview.extraDeltas.defensePct;
      }
    }
  }

  public upgradeEquipmentItem(itemId: string): boolean {
    const item = this.inventory.find((i) => i.id === itemId);
    if (!item || (item.category !== 'sword' && item.category !== 'hoodie')) return false;
    const preview = getUpgradePreview(item);
    this.audio.resume();

    if (!preview.canUpgrade) {
      this.callbacks.onToast('وصلت هذه القطعة إلى الحد الأقصى للتطوير');
      return false;
    }
    if (!this.hasInfiniteCoins() && this.coins < preview.cost) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(`تحتاج ${preview.cost.toLocaleString('en-US')} د.س لإتمام التطوير`);
      return false;
    }
    const requiredShards = preview.requiredShards ?? 0;
    if (!IS_DEVELOPER_TEST_MODE && requiredShards > 0 && this.shadowShards < requiredShards) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        `تحتاج ${requiredShards.toLocaleString('en-US')} شظية ظل لإتمام تطوير ${item.nameAr}`,
      );
      return false;
    }

    if (!this.hasInfiniteCoins()) {
      this.coins -= preview.cost;
    }
    if (!IS_DEVELOPER_TEST_MODE && requiredShards > 0) {
      this.shadowShards = Math.max(0, this.shadowShards - requiredShards);
    }
    this.applyUpgradePreviewToItem(item, preview);
    if (item.category === 'sword') {
      this.recordDailyMetric('upgrade_weapons', 1);
    }
    this.unlockedAchievements.add('ach-first-upgrade');
    this.hudInventoryDirty = true;
    this.syncPlayerDerivedStats(true);
    this.evaluatePlayerRankPromotions(true);

    this.audio.playUpgradeSuccess();
    const extraSuffix =
      preview.extraBonusesSummaryAr && preview.extraBonusesSummaryAr.length > 0
        ? ` · ${preview.extraBonusesSummaryAr.join(' · ')}`
        : '';
    this.callbacks.onToast(
      preview.bonusPerLevel > 0
        ? `تم تطوير ${item.nameAr} إلى المستوى +${item.upgradeLevel} (${preview.statLabelAr}: ${preview.nextStat.toLocaleString('en-US')}${extraSuffix})`
        : `تم تطوير ${item.nameAr} إلى المستوى +${item.upgradeLevel}${extraSuffix}`,
    );
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return true;
  }

  public applyRagnaTokenToTarget(
    kind: 'sword' | 'shadow',
    targetId: string,
  ): { ok: boolean; messageAr: string } {
    const tokenIdx = this.inventory.findIndex((i) => i.id === RAGNA_TOKEN_ID);
    if (!IS_DEVELOPER_TEST_MODE && tokenIdx === -1) {
      const msg = 'لا تملك عملة راغنا (RAGNA TOKEN) في الحقيبة';
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(msg);
      return { ok: false, messageAr: msg };
    }
    this.audio.resume();

    if (kind === 'sword') {
      const sword = this.inventory.find((i) => i.id === targetId && i.category === 'sword');
      if (!sword) {
        const msg = 'السيف المختار غير موجود في الحقيبة';
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(msg);
        return { ok: false, messageAr: msg };
      }
      sword.powerMultiplier = Math.max(1, sword.powerMultiplier ?? 1) * 2;
      this.recordDailyMetric('upgrade_weapons', 1);
      if (!IS_DEVELOPER_TEST_MODE && tokenIdx !== -1) {
        this.consumeOne(tokenIdx);
      }
      this.hudInventoryDirty = true;
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      this.triggerImpactFrame('execution', `مضاعفة قوة ${sword.nameAr} ×2!`, 0.24);
      const effectiveDmg = getEffectiveSwordDamage(sword);
      const msg = `تم استهلاك RAGNA TOKEN! تضاعفت قوة ${sword.nameAr} ×2 (${effectiveDmg.toLocaleString('en-US')} ضرر)`;
      this.callbacks.onToast(msg);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return { ok: true, messageAr: msg };
    }

    const res = this.shadows.applyRagnaTokenToShadow(targetId);
    if (!res.ok) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(res.messageAr);
      return res;
    }
    if (!IS_DEVELOPER_TEST_MODE && tokenIdx !== -1) {
      this.consumeOne(tokenIdx);
    }
    if (res.updated && this.inventory.some((i) => i.id === targetId)) {
      this.syncExtractedShadowToInventory(res.updated);
    }
    this.audio.playUpgradeSuccess();
    this.triggerImpactFrame('shadow-summon', 'مضاعفة قوة الظل ×2!', 0.24);
    this.callbacks.onToast(res.messageAr);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return res;
  }

  public restAtHome(): void {
    this.audio.resume();
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.stamina = 1.0;
    this.audio.playHeal();
    this.callbacks.onToast('أخذت قسطاً من الراحة · تمت استعادة الصحة والطاقة بالكامل');
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  private getFoodColorHex(itemId: string): number {
    if (itemId === SHAWARMA_ID) return 0xd99b52;
    if (itemId === KEBAB_ID) return 0x9c462b;
    if (itemId === FALAFEL_ID) return 0x7d8c3a;
    if (itemId === QAMAR_DRINK_ID) return 0xe08328;
    if (itemId === JASMINE_TEA_ID) return 0xd9b86c;
    if (itemId === KUNAFA_ID) return 0xe69f35;
    if (itemId === JASMINE_TONIC_ID) return 0x68d4a0;
    return 0xd98c46;
  }

  private autoFillEmptyMasterGateGuards(): void {
    const owned = this.shadows.getOwnedShadows();
    if (owned.length === 0) return;
    let [g0, g1] = this.masterGateGuardShadowIds;
    if (g0 && !owned.some((s) => s.id === g0)) g0 = null;
    if (g1 && !owned.some((s) => s.id === g1)) g1 = null;
    if (this.ownedHouses.has('master-house')) {
      if (!g0) {
        const cand = owned.find((s) => s.id !== g1);
        if (cand) g0 = cand.id;
      }
      if (!g1) {
        const cand = owned.find((s) => s.id !== g0);
        if (cand) g1 = cand.id;
      }
    }
    this.masterGateGuardShadowIds = [g0, g1];
  }

  public buyHouse(houseId: HouseId): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const spec = getHouseSpec(houseId);
    if (this.ownedHouses.has(houseId)) {
      this.activeHomeId = houseId;
      this.teleportToHouse(houseId);
      const msg = `أنت تملك ${spec.nameAr} بالفعل · تم نقلك إلى داخله وتفعيله للرسبون`;
      this.callbacks.onToast(msg);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return { ok: true, messageAr: msg };
    }

    if (!this.hasInfiniteCoins() && this.coins < spec.price) {
      const msg = `رصيدك غير كافٍ · تحتاج ${spec.price.toLocaleString('en-US')} د.س`;
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(msg);
      return { ok: false, messageAr: msg };
    }

    if (!this.hasInfiniteCoins()) {
      this.coins -= spec.price;
    }

    this.ownedHouses.add(houseId);
    this.activeHomeId = houseId;
    this.playerHouses.setOwnershipState(Array.from(this.ownedHouses));
    this.autoFillEmptyMasterGateGuards();
    this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    this.playerHouses.syncFridgeInventory(this.inventory);

    if (this.inGojoVoidDomain) this.exitGojoVoidDomain('teleport');
    if (this.inBossArena) this.exitBossArena();
    if (this.inSecondBossWorld) this.exitSecondBossWorld(false);
    if (this.inAstralDimension) this.exitAstralDimension();
    if (this.inRandomGateWorld) this.exitRandomGateWorld(false, 'teleport');
    if (this.inCityConquest) this.exitCityConquest('teleport');
    if (this.citadel.isInsideUpperFloor()) {
      this.citadel.exitFloorToLobby(this.physics, this.shadows, true);
    }

    this.standUpFromSofa();
    const spawn = getHouseInsideSpawn(houseId);
    this.playerPos.set(spawn.x, spawn.y, spawn.z);
    this.playerRotY = 0;
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.shadows.syncPlayerZoneTransition(this.playerPos, false);

    this.audio.playUpgradeSuccess();
    const msg = `مبروك! اشتريت ${spec.nameAr} وتم رسبونك داخله وتعيينه منزلك الرئيسي!`;
    this.callbacks.onToast(msg);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return { ok: true, messageAr: msg };
  }

  public setActiveHome(homeId: ActiveHomeId): void {
    if (homeId !== 'default' && !this.ownedHouses.has(homeId)) return;
    this.activeHomeId = homeId;
    this.audio.resume();
    this.audio.playCoin();
    const label = homeId === 'default' ? 'الدار الافتراضية' : getHouseSpec(homeId).nameAr;
    this.callbacks.onToast(`تم تعيين ${label} كنقطة رسبونك الجديدة`);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public teleportToHouse(houseId: HouseId): void {
    if (this.inGojoVoidDomain) this.exitGojoVoidDomain('teleport');
    if (this.inBossArena) this.exitBossArena();
    if (this.inSecondBossWorld) this.exitSecondBossWorld(false);
    if (this.inAstralDimension) this.exitAstralDimension();
    if (this.inRandomGateWorld) this.exitRandomGateWorld(false, 'teleport');
    if (this.inCityConquest) this.exitCityConquest('teleport');
    this.standUpFromSofa();

    const owned = this.ownedHouses.has(houseId);
    const target = owned ? getHouseInsideSpawn(houseId) : getHouseOutsideSpot(houseId);
    this.playerPos.set(target.x, target.y, target.z);
    this.playerRotY = owned ? 0 : Math.PI;
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.shadows.syncPlayerZoneTransition(this.playerPos, false);
    if (!owned) {
      this.callbacks.onToast('هذا المنزل مقفل حتى تقوم بشرائه من المتجر (ركن العقارات)');
    } else {
      this.audio.playDoorOpen();
    }
    this.emitHud();
  }

  public sitOnMasterSofa(
    sofaPos: { x: number; y: number; z: number },
    sofaYaw: number,
    floorNumber: 1 | 2,
  ): void {
    this.audio.resume();
    this.character.resetCombatPose();
    this.standUpFromSofa();
    this.playerPos.set(sofaPos.x, sofaPos.y, sofaPos.z);
    this.playerRotY = sofaYaw;
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.isSittingOnSofa = true;
    this.sittingFloor = floorNumber;
    this.character.setSpecialBodyPose('sitting');
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.audio.playNpcGreet();
    this.callbacks.onToast('جلست على الكنبة · اضغط F لفتح شاشة كاميرات المدينة أو تحرك للنهوض');
    this.emitHud();
  }

  public standUpFromSofa(): void {
    if (!this.isSittingOnSofa) return;
    const floorY = this.sittingFloor === 2 ? 4.1 : 0.25;
    this.playerPos.z = Math.max(49.8, this.playerPos.z - 0.9);
    this.playerPos.y = floorY;
    this.isSittingOnSofa = false;
    this.sittingFloor = null;
    this.character.setSpecialBodyPose(null);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.character.root.position.copy(this.playerPos);
    this.emitHud();
  }

  public setMasterGateGuards(slot0ShadowId: string | null, slot1ShadowId: string | null): void {
    const clean0 = slot0ShadowId || null;
    const clean1 = slot1ShadowId && slot1ShadowId !== clean0 ? slot1ShadowId : null;
    this.masterGateGuardShadowIds = [clean0, clean1];
    this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    this.audio.resume();
    this.audio.playShadowRemnantAppear();
    this.callbacks.onToast('تم تحديث حراس الظلال على بوابة بيت الماستر!');
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public setTvCameraChannel(channelId: CityCameraChannelId): void {
    this.activeTvCameraId = channelId;
    this.emitHud();
  }

  public eatFoodFromFridge(itemId: string): boolean {
    const idx = this.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      this.callbacks.onToast('هذا الطعام غير موجود في البراد حالياً');
      return false;
    }
    const item = this.inventory[idx];
    this.audio.resume();
    this.playerHouses.pulseFridgeDoorOpen(2.6);
    const healAmount = item.stats.healHp ?? 35;
    this.hp = Math.min(this.maxHp, this.hp + healAmount);
    this.energy = Math.min(this.maxEnergy, this.energy + 12);
    this.character.triggerHandEat(this.getFoodColorHex(item.id));
    this.audio.playEatFood();
    this.consumeOne(idx);
    this.callbacks.onToast(`أكلت ${item.nameAr} بيدك من البراد (+${healAmount} صحة)`);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return true;
  }

  public getCityMissions(): CityMission[] {
    const wearableCount = this.inventory.filter(
      (i) =>
        i.category === 'hoodie' ||
        i.category === 'shirt' ||
        i.category === 'pants' ||
        i.category === 'shoes',
    ).length;
    const hasUpgraded = this.inventory.some((i) => (i.upgradeLevel ?? 0) > 0);
    const exploredCount = this.discoveredIds.size;
    const hasCitadel = this.discoveredIds.has('aleppo-citadel');

    return [
      {
        id: 'mission-explore-4',
        titleAr: 'مستكشف المعالم الشامية',
        descriptionAr: 'اكتشف 4 معالم في أرجاء مدينة كيرو.',
        rewardCoins: 120,
        completed: this.completedMissionIds.has('mission-explore-4'),
        progressTextAr: `${Math.min(4, exploredCount)} / 4 معالم`,
      },
      {
        id: 'mission-wardrobe',
        titleAr: 'أناقة السوق الدمشقي',
        descriptionAr: 'امتلك قطعتين على الأقل من الملابس أو السترات في حقيبتك.',
        rewardCoins: 90,
        completed: this.completedMissionIds.has('mission-wardrobe'),
        progressTextAr: `${Math.min(2, wearableCount)} / 2 قطع`,
      },
      {
        id: 'mission-upgrade-1',
        titleAr: 'نصل المصقلة الحلبية',
        descriptionAr: 'طوّر أي سيف أو سترة في ورشة الصقل أو باستخدام المواد.',
        rewardCoins: 110,
        completed: this.completedMissionIds.has('mission-upgrade-1'),
        progressTextAr: hasUpgraded ? 'مكتمل (جاهز للاستلام)' : '0 / 1 تطوير',
      },
      {
        id: 'mission-citadel',
        titleAr: 'بلوغ قلعة حلب',
        descriptionAr: 'اصعد المنحدر الحجري لتصل إلى برج قلعة حلب.',
        rewardCoins: 150,
        completed: this.completedMissionIds.has('mission-citadel'),
        progressTextAr: hasCitadel ? 'تم الوصول' : 'لم تكتشف بعد',
      },
      ...this.customMap.getCustomMissions(
        this.completedMissionIds,
        this.hasInfiniteCoins() ? Number.MAX_SAFE_INTEGER : this.coins,
        this.level,
      ),
    ];
  }

  public claimMissionReward(missionId: string): boolean {
    if (this.completedMissionIds.has(missionId)) return false;

    const customQuest = this.customMap.isQuestEligible(
      missionId,
      this.hasInfiniteCoins() ? Number.MAX_SAFE_INTEGER : this.coins,
      this.level,
    );
    if (customQuest) {
      this.completedMissionIds.add(missionId);
      this.hudMissionsDirty = true;
      const grantedQuestCoins = this.grantEarnedCoins(customQuest.rewardCoins);
      if (customQuest.rewardXp > 0) this.grantXp(customQuest.rewardXp, true);
      this.audio.resume();
      this.audio.playCoin();
      this.callbacks.onToast(`مكافأة مهمة الخريطة: +${grantedQuestCoins} د.س`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return true;
    }

    const wearableCount = this.inventory.filter(
      (i) =>
        i.category === 'hoodie' ||
        i.category === 'shirt' ||
        i.category === 'pants' ||
        i.category === 'shoes',
    ).length;
    const hasUpgraded = this.inventory.some((i) => (i.upgradeLevel ?? 0) > 0);

    const eligible =
      (missionId === 'mission-explore-4' && this.discoveredIds.size >= 4) ||
      (missionId === 'mission-wardrobe' && wearableCount >= 2) ||
      (missionId === 'mission-upgrade-1' && hasUpgraded) ||
      (missionId === 'mission-citadel' && this.discoveredIds.has('aleppo-citadel'));

    if (!eligible) {
      this.callbacks.onToast('لم يكتمل شرط هذه المهمة بعد');
      return false;
    }

    const mission = this.getCityMissions().find((m) => m.id === missionId);
    if (!mission) return false;

    this.completedMissionIds.add(missionId);
    this.hudMissionsDirty = true;
    const grantedMissionCoins = this.grantEarnedCoins(mission.rewardCoins);
    this.audio.resume();
    this.audio.playCoin();
    this.callbacks.onToast(`مكافأة المهمة: +${grantedMissionCoins} د.س`);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return true;
  }

  private markActiveGameplayInput(): void {
    this.lastActiveGameplayInputAtMs = Date.now();
  }

  private recordDailyMetric(metric: CounterDailyMissionMetric, amount = 1): void {
    if (amount <= 0) return;
    const nowMs = Date.now();
    const res = recordDailyMissionMetric(this.dailyMissionsState, metric, amount, nowMs);
    if (res.renewed) {
      this.dailyActivePlayAccum = 0;
    }
    if (res.newlyCompleted.length > 0) {
      const firstCompleted = res.newlyCompleted[0];
      this.callbacks.onToast(
        `اكتملت مهمة يومية: ${firstCompleted.titleAr} — افتح المهام اليومية للاستلام (CLAIM)!`,
      );
    }
  }

  public claimDailyMissionReward(missionId: string): {
    ok: boolean;
    rewardXp: number;
    rewardCoins: number;
    rewardShadowShards: number;
    reasonAr?: string;
  } {
    const nowMs = Date.now();
    const prevAccum = this.dailyActivePlayAccum;
    const res = claimDailyMissionInState(this.dailyMissionsState, missionId, nowMs);
    if (res.renewed) {
      this.dailyActivePlayAccum = 0;
    } else {
      this.dailyActivePlayAccum = Math.max(prevAccum, this.dailyMissionsState.activePlaySeconds);
    }

    if (!res.ok) {
      this.audio.resume();
      this.audio.playPenaltyWarning();
      if (res.reasonAr) {
        this.callbacks.onToast(res.reasonAr);
      }
      this.emitHud();
      return {
        ok: false,
        rewardXp: 0,
        rewardCoins: 0,
        rewardShadowShards: 0,
        reasonAr: res.reasonAr,
      };
    }

    if (res.rewardCoins > 0) {
      this.coins += res.rewardCoins;
    }
    if (res.rewardShadowShards > 0) {
      this.shadowShards += res.rewardShadowShards;
    }
    if (res.rewardXp > 0) {
      this.grantXp(res.rewardXp, true, true);
    }

    this.audio.resume();
    this.audio.playCoin();
    this.audio.playUpgradeSuccess();

    const parts: string[] = [];
    if (res.rewardXp > 0) parts.push(`+${res.rewardXp.toLocaleString('en-US')} XP`);
    if (res.rewardCoins > 0) parts.push(`+${res.rewardCoins.toLocaleString('en-US')} Coins`);
    if (res.rewardShadowShards > 0) parts.push(`+${res.rewardShadowShards} Shadow Shards`);
    this.callbacks.onToast(
      `تم استلام مكافأة (${res.template?.titleAr ?? ''}): ${parts.join(' · ')}`,
    );

    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return {
      ok: true,
      rewardXp: res.rewardXp,
      rewardCoins: res.rewardCoins,
      rewardShadowShards: res.rewardShadowShards,
    };
  }

  public interactStarterChest(): void {
    if (!this.starterChest.isNear(this.playerPos)) return;
    if (this.starterChest.isClaimed()) return;

    this.audio.resume();
    if (!this.starterChest.isOpened()) {
      this.starterChest.open();
      this.recordDailyMetric('open_chests', 1);
      this.audio.playChestOpen();
      this.callbacks.onChestOpened();
      this.emitHud();
    } else if (this.starterChest.isAwaitingClaim()) {
      this.claimStarterChest(true);
    }
  }

  public claimStarterChest(equipImmediately: boolean): void {
    if (this.starterChest.isClaimed()) return;
    this.starterChest.claim();

    const granted: GameItem[] = [];
    if (!this.inventory.some((i) => i.id === BASIC_HOODIE_ID)) {
      const h = this.addItemToInventory(BASIC_HOODIE_ITEM, 1);
      granted.push(h);
      this.callbacks.onItemCollected(h, 1);
    }
    if (!this.inventory.some((i) => i.id === BASIC_SWORD_ID)) {
      const s = this.addItemToInventory(BASIC_SWORD_ITEM, 1);
      granted.push(s);
      this.callbacks.onItemCollected(s, 1);
    }
    if (granted.length > 0) {
      this.recordDailyMetric('collect_resources', granted.length);
    }

    if (equipImmediately) {
      this.character.resetCombatPose();
      this.animeComboTarget = null;
      this.thunderTarget = null;
      this.executionTarget = null;
      this.comboTargetPos = null;
      this.equipped.hoodieId = BASIC_HOODIE_ID;
      this.equipped.swordId = BASIC_SWORD_ID;
      this.abilityCooldownRemaining = 0;
      this.abilityCooldownTotal = 0;
      this.syncCharacterEquipment();
      this.syncPlayerDerivedStats();
    }

    this.unlockedAchievements.add('ach-first-chest');
    this.evaluatePlayerRankPromotions(true);
    this.audio.resume();
    this.audio.playItemClaim();
    this.callbacks.onChestClaimed(granted);
    this.emitHud();
  }

  private claimArsenalChest(): void {
    if (this.arsenalChest.isClaimed()) return;
    this.arsenalChest.setClaimed(true);
    this.recordDailyMetric('open_chests', 1);
    this.audio.resume();
    this.audio.playChestOpen();

    const bundle: GameItem[] = [
      ALEPPO_HOODIE_ITEM,
      DAMASCUS_SWORD_ITEM,
      CITADEL_SABRE_ITEM,
      ALEPPO_WHETSTONE_ITEM,
      DAMASCUS_SILK_ITEM,
      JASMINE_TONIC_ITEM,
    ];

    const granted: GameItem[] = [];
    for (const template of bundle) {
      const item = this.addItemToInventory(template, template.quantity);
      granted.push(item);
      this.callbacks.onItemCollected(item, template.quantity);
    }
    if (granted.length > 0) {
      this.recordDailyMetric('collect_resources', granted.length);
    }

    this.playerHouses.syncFridgeInventory(this.inventory);
    this.evaluatePlayerRankPromotions(true);
    this.audio.playItemClaim();
    this.callbacks.onChestClaimed(granted);
    this.emitHud();
  }

  public interactPreBossChest(): void {
    if (this.inBossArena || this.inSecondBossWorld) return;
    if (!this.preBossChest.isNear(this.playerPos)) return;
    if (this.preBossChest.isClaimed()) return;

    this.audio.resume();
    if (!this.preBossChest.isOpened()) {
      this.preBossChest.open();
      this.recordDailyMetric('open_chests', 1);
      this.audio.playChestOpen();
      this.callbacks.onChestOpened();
      this.emitHud();
      window.clearTimeout(this.preBossModalTimer);
      this.preBossModalTimer = window.setTimeout(() => {
        if (!this.disposed && !this.preBossChest.isClaimed()) {
          this.callbacks.onOpenPreBossGift();
        }
      }, 440);
    } else if (this.preBossChest.isAwaitingClaim()) {
      this.callbacks.onOpenPreBossGift();
    }
  }

  public claimPreBossChest(equipImmediately: boolean): boolean {
    if (this.preBossChest.isClaimed()) return false;
    this.preBossChest.claim();

    const granted: GameItem[] = [];
    if (!this.inventory.some((i) => i.id === GUARDIAN_SLAYER_SWORD_ID)) {
      const sword = this.addItemToInventory(GUARDIAN_SLAYER_SWORD_ITEM, 1);
      granted.push(sword);
      this.callbacks.onItemCollected(sword, 1);
    }
    if (!this.inventory.some((i) => i.id === GUARDIAN_HUNTER_HOODIE_ID)) {
      const hoodie = this.addItemToInventory(GUARDIAN_HUNTER_HOODIE_ITEM, 1);
      granted.push(hoodie);
      this.callbacks.onItemCollected(hoodie, 1);
    }
    if (granted.length > 0) {
      this.recordDailyMetric('collect_resources', granted.length);
    }

    if (equipImmediately) {
      if (this.equipped.hoodieId === GUARDIAN_HOODIE_ID) {
        this.character.cancelGuardianAnimeCombo();
        this.animeComboTarget = null;
      }
      this.equipped.swordId = GUARDIAN_SLAYER_SWORD_ID;
      this.equipped.hoodieId = GUARDIAN_HUNTER_HOODIE_ID;
      this.abilityCooldownRemaining = 0;
      this.abilityCooldownTotal = 0;
      this.syncCharacterEquipment();
      this.syncPlayerDerivedStats();
    }

    this.evaluatePlayerRankPromotions(true);
    this.audio.resume();
    this.audio.playItemClaim();
    this.callbacks.onChestClaimed(granted);
    this.callbacks.onToast(
      equipImmediately
        ? 'تم استلام وتجهيز هدية الاستعداد للزعيم!'
        : 'تم حفظ سيف قاهر الحارس وسترة صائد الحارس في الحقيبة',
    );
    this.emitHud();
    return true;
  }

  public toggleEquipItem(itemId: string): void {
    const item = this.inventory.find((i) => i.id === itemId);
    if (!item) return;

    this.audio.resume();
    if (item.category === 'hoodie') {
      const next = this.equipped.hoodieId === item.id ? null : item.id;
      if (this.equipped.hoodieId === GUARDIAN_HOODIE_ID && next !== GUARDIAN_HOODIE_ID) {
        this.character.cancelGuardianAnimeCombo();
        this.animeComboTarget = null;
      }
      if (this.equipped.hoodieId === GUARDIAN_HUNTER_HOODIE_ID && next !== GUARDIAN_HUNTER_HOODIE_ID) {
        this.character.cancelGuardianThunder();
        this.thunderTarget = null;
      }
      this.equipped.hoodieId = next;
    } else if (item.category === 'shirt') {
      this.equipped.shirtId = this.equipped.shirtId === item.id ? null : item.id;
    } else if (item.category === 'pants') {
      this.equipped.pantsId = this.equipped.pantsId === item.id ? null : item.id;
    } else if (item.category === 'shoes') {
      this.equipped.shoesId = this.equipped.shoesId === item.id ? null : item.id;
    } else if (item.category === 'sword') {
      this.equipped.swordId = this.equipped.swordId === item.id ? null : item.id;
      this.abilityCooldownRemaining = 0;
      this.abilityCooldownTotal = 0;
    } else if (item.category === 'crown') {
      this.equipped.crownId = this.equipped.crownId === item.id ? null : item.id;
    }
    this.syncCharacterEquipment();
    this.syncPlayerDerivedStats();
    this.evaluatePlayerRankPromotions(true);
    this.audio.playItemClaim();
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  public useInventoryItem(itemId: string): void {
    const idx = this.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = this.inventory[idx];
    this.audio.resume();

    if (item.category === 'food' || item.id === JASMINE_TONIC_ID || item.stats.healHp) {
      if (this.hp >= this.maxHp) {
        this.callbacks.onToast('مستوى الصحة ممتلئ بالفعل');
        return;
      }
      const healAmount = item.stats.healHp ?? 35;
      this.hp = Math.min(this.maxHp, this.hp + healAmount);
      this.character.triggerHandEat(this.getFoodColorHex(item.id));
      this.audio.playEatFood();
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.callbacks.onToast(`تناولت ${item.nameAr} (+${healAmount} صحة)`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === ALEPPO_WHETSTONE_ID) {
      const sword = this.getEquippedSword();
      if (!sword) {
        this.callbacks.onToast('جهّز سيفاً أولاً لاستخدام حجر الشحذ');
        return;
      }
      const preview = getUpgradePreview(sword);
      if (!preview.canUpgrade) {
        this.callbacks.onToast('وصل السيف المجهز إلى الحد الأقصى للتطوير');
        return;
      }
      if (!IS_DEVELOPER_TEST_MODE && (preview.requiredShards ?? 0) > 0) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `تطوير ${sword.nameAr} يتطلب شظايا الظلال عبر ورشة الصقل`,
        );
        return;
      }
      this.applyUpgradePreviewToItem(sword, preview);
      this.hudInventoryDirty = true;
      this.syncPlayerDerivedStats(true);
      this.audio.playUpgradeSuccess();
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.callbacks.onToast(
        sword.id === BROOKS_SWORD_ID
          ? `تم شحذ ${sword.nameAr} إلى المستوى ${(sword.upgradeLevel ?? 0) + 1} (الضرر: ${preview.nextStat.toLocaleString('en-US')})`
          : `تم شحذ ${sword.nameAr} إلى المستوى +${sword.upgradeLevel} (الضرر: ${preview.nextStat.toLocaleString('en-US')})`,
      );
      this.unlockedAchievements.add('ach-first-upgrade');
      this.recordDailyMetric('upgrade_weapons', 1);
      this.evaluatePlayerRankPromotions(true);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === DAMASCUS_SILK_ID) {
      const hoodie = this.getEquippedHoodie();
      if (!hoodie) {
        this.callbacks.onToast('جهّز سترة أولاً لاستخدام خيط الحرير');
        return;
      }
      const preview = getUpgradePreview(hoodie);
      if (!preview.canUpgrade) {
        this.callbacks.onToast('وصلت السترة المجهزة إلى الحد الأقصى للتطوير');
        return;
      }
      if (!IS_DEVELOPER_TEST_MODE && hoodie.id === PRO_HOODIE_ID && preview.level >= 1) {
        this.callbacks.onToast(
          `التطوير الثاني لهودي برو متاح عبر ورشة الصقل مقابل ${PRO_HOODIE_SECOND_UPGRADE_CONFIG.cost} د.س`,
        );
        return;
      }
      this.applyUpgradePreviewToItem(hoodie, preview);
      this.hudInventoryDirty = true;
      this.syncPlayerDerivedStats(true);
      this.unlockedAchievements.add('ach-first-upgrade');
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.callbacks.onToast(
        `تم تدعيم ${hoodie.nameAr} إلى +${hoodie.upgradeLevel} (+${preview.bonusPerLevel} دفاع · الإجمالي: ${preview.nextStat})`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === COINS_BOOST_2X_10M_ID) {
      this.coinsBoost2xRemainingSec += MUZAN_BOOST_DURATION_SEC;
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.audio.playUpgradeSuccess();
      const minsLeft = Math.ceil(this.coinsBoost2xRemainingSec / 60);
      this.callbacks.onToast(`تم تفعيل تعزيز ×2 عملات! المدة المتبقية: ${minsLeft} دقيقة`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === XP_BOOST_2X_10M_ID) {
      this.xpBoost2xRemainingSec += MUZAN_BOOST_DURATION_SEC;
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.audio.playUpgradeSuccess();
      const minsLeft = Math.ceil(this.xpBoost2xRemainingSec / 60);
      this.callbacks.onToast(`تم تفعيل تعزيز ×2 XP! المدة المتبقية: ${minsLeft} دقيقة`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === S_RANK_CHEST_RARE_ID) {
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.recordDailyMetric('open_chests', 1);
      const chestCoins = IS_DEVELOPER_TEST_MODE ? 0 : this.grantEarnedCoins(2_500);
      const chestShards = IS_DEVELOPER_TEST_MODE ? 0 : 15;
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards += chestShards;
      }
      const chestXp = this.xpBoost2xRemainingSec > 0 ? 250 * 2 : 250;
      this.grantXp(250, true);
      const rarePool: GameItem[] = [
        COINS_BOOST_2X_10M_ITEM,
        XP_BOOST_2X_10M_ITEM,
        ALEPPO_WHETSTONE_ITEM,
        DAMASCUS_SILK_ITEM,
        JASMINE_TONIC_ITEM,
      ];
      const bonusTpl = rarePool[Math.floor(Math.random() * rarePool.length)] ?? ALEPPO_WHETSTONE_ITEM;
      const bonusAdded = this.addItemToInventory(bonusTpl, 1);
      this.callbacks.onItemCollected(bonusAdded, 1);
      this.recordDailyMetric('collect_resources', 1);
      this.evaluatePlayerRankPromotions(true);
      this.audio.playChestOpen();
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(
        `فتحت صندوق S-RANK النادر! +${chestCoins.toLocaleString('en-US')} د.س · +${chestShards} شظية ظل · +${chestXp} XP · ${bonusTpl.nameAr}!`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === UPGRADE_TOKEN_ID) {
      const candidatePool: Array<GameItem | null> = [
        this.getEquippedSword(),
        this.getEquippedHoodie(),
        ...this.inventory.filter((it) => it.category === 'sword'),
        ...this.inventory.filter((it) => it.category === 'hoodie'),
      ];
      const target = candidatePool.find(
        (cand): cand is GameItem => Boolean(cand && getUpgradePreview(cand).canUpgrade),
      );
      if (!target) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast('لا يوجد سيف أو سترة قابلة للتطوير حالياً (جهّز قطعة قابلة للتطوير)');
        return;
      }
      const preview = getUpgradePreview(target);
      this.applyUpgradePreviewToItem(target, preview);
      if (target.category === 'sword') {
        this.recordDailyMetric('upgrade_weapons', 1);
      }
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.unlockedAchievements.add('ach-first-upgrade');
      this.hudInventoryDirty = true;
      this.syncPlayerDerivedStats(true);
      this.evaluatePlayerRankPromotions(true);
      this.audio.playUpgradeSuccess();
      const extraSuffix =
        preview.extraBonusesSummaryAr && preview.extraBonusesSummaryAr.length > 0
          ? ` · ${preview.extraBonusesSummaryAr.join(' · ')}`
          : '';
      this.callbacks.onToast(
        `تم استخدام توكن التطوير! ترقية ${target.nameAr} مجاناً إلى +${target.upgradeLevel} (${preview.statLabelAr}: ${preview.nextStat.toLocaleString('en-US')}${extraSuffix})`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === LUCKY_BOX_K_ID || item.id === LUCKY_BOX_SSS_ID) {
      const isBoxK = item.id === LUCKY_BOX_K_ID;
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.recordDailyMetric('open_chests', 1);
      const luckMult = this.luckBoost2xRemainingSec > 0 ? 2 : 1;
      const jackpot = Math.random() < Math.min(0.65, (isBoxK ? 0.28 : 0.22) * luckMult);
      const baseCoins = isBoxK ? (jackpot ? 55_000 : 25_000) : jackpot ? 85_000 : 45_000;
      const earnedCoins = IS_DEVELOPER_TEST_MODE ? 0 : this.grantEarnedCoins(baseCoins);
      const earnedShards = isBoxK ? (jackpot ? 45 : 25) : jackpot ? 65 : 35;
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards += earnedShards;
      }
      const xpBase = isBoxK ? 600 : 1_000;
      const earnedXp = this.xpBoost2xRemainingSec > 0 ? xpBase * 2 : xpBase;
      this.grantXp(xpBase, true);

      const boxPool: GameItem[] = isBoxK
        ? [
            UPGRADE_TOKEN_ITEM,
            COINS_BOOST_2X_10M_ITEM,
            XP_BOOST_2X_10M_ITEM,
            ALEPPO_WHETSTONE_ITEM,
          ]
        : [
            UPGRADE_TOKEN_ITEM,
            COINS_BOOST_2X_10M_ITEM,
            XP_BOOST_2X_10M_ITEM,
            DAMASCUS_SILK_ITEM,
          ];
      const bonusRoll = boxPool[Math.floor(Math.random() * boxPool.length)] ?? UPGRADE_TOKEN_ITEM;
      const bonusQty = bonusRoll.id === UPGRADE_TOKEN_ID ? (isBoxK ? 2 : 3) : 1;
      const bonusAdded = this.addItemToInventory(bonusRoll, bonusQty);
      this.callbacks.onItemCollected(bonusAdded, bonusQty);

      let extraSummary = `${bonusQty}× ${bonusRoll.nameAr}`;
      if (jackpot) {
        const ragnaAdded = this.addItemToInventory(RAGNA_TOKEN_ITEM, 1);
        this.callbacks.onItemCollected(ragnaAdded, 1);
        extraSummary += ` + ${RAGNA_TOKEN_ITEM.nameAr}`;
      }
      this.recordDailyMetric('collect_resources', jackpot ? 2 : 1);
      this.audio.playChestOpen();
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(
        `فتحت ${item.nameAr}! +${earnedCoins.toLocaleString('en-US')} د.س · +${earnedShards} شظية ظل · +${earnedXp} XP · ${extraSummary}`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (CITADEL_SWORD_MATERIAL_SPECS[item.id]) {
      const spec = CITADEL_SWORD_MATERIAL_SPECS[item.id];
      const sword = this.getEquippedSword();
      if (!sword) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast('جهّز سيفاً أولاً لاستخدام مادة تطوير السيوف!');
        return;
      }
      const curCount = Math.max(0, Math.floor(sword.citadelEnhanceCount ?? 0));
      const curBonusPct = Math.max(0, Number(sword.citadelDamageBonusPct ?? 0));
      if (
        curCount >= CITADEL_UPGRADE_LIMITS.maxSwordEnhanceCount ||
        curBonusPct >= CITADEL_UPGRADE_LIMITS.maxSwordBonusPct
      ) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `وصل ${sword.nameAr} إلى الحد الأقصى لصقل القلعة (+${CITADEL_UPGRADE_LIMITS.maxSwordBonusPct}% ضرر)!`,
        );
        return;
      }
      const nextCount = curCount + 1;
      const nextPct = Math.min(
        CITADEL_UPGRADE_LIMITS.maxSwordBonusPct,
        Number((curBonusPct + spec.pctBonus).toFixed(1)),
      );
      sword.citadelEnhanceCount = nextCount;
      sword.citadelDamageBonusPct = nextPct;
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.hudInventoryDirty = true;
      this.unlockedAchievements.add('ach-first-upgrade');
      this.recordDailyMetric('upgrade_weapons', 1);
      this.audio.playUpgradeSuccess();
      this.evaluatePlayerRankPromotions(true);
      this.callbacks.onToast(
        `تم صقل ${sword.nameAr} (+${spec.pctBonus}% ضرر) · إجمالي القلعة +${nextPct}% (${nextCount}/${CITADEL_UPGRADE_LIMITS.maxSwordEnhanceCount})!`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (CITADEL_SHADOW_MATERIAL_SPECS[item.id]) {
      const spec = CITADEL_SHADOW_MATERIAL_SPECS[item.id];
      const res = this.shadows.applyCitadelShadowEnhance(
        this.shadows.getEquippedShadowId(),
        spec.attackPct,
        spec.hpPct,
        CITADEL_UPGRADE_LIMITS.maxShadowEnhanceCount,
      );
      if (!res.ok) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(res.messageAr);
        return;
      }
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      if (res.shadow) {
        this.syncExtractedShadowToInventory(res.shadow);
      }
      this.syncCityConquestShadows();
      this.audio.playUpgradeSuccess();
      this.evaluatePlayerRankPromotions(true);
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (CITADEL_ARMOR_MATERIAL_SPECS[item.id]) {
      const spec = CITADEL_ARMOR_MATERIAL_SPECS[item.id];
      const hoodie = this.getEquippedHoodie();
      if (!hoodie) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast('جهّز سترة أو درعاً أولاً لاستخدام مادة تطوير الدروع!');
        return;
      }
      const curCount = Math.max(0, Math.floor(hoodie.citadelEnhanceCount ?? 0));
      if (curCount >= CITADEL_UPGRADE_LIMITS.maxArmorEnhanceCount) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(
          `وصلت ${hoodie.nameAr} إلى الحد الأقصى لتدعيم القلعة (${CITADEL_UPGRADE_LIMITS.maxArmorEnhanceCount}/${CITADEL_UPGRADE_LIMITS.maxArmorEnhanceCount})!`,
        );
        return;
      }
      hoodie.citadelEnhanceCount = curCount + 1;
      hoodie.stats.defense = (hoodie.stats.defense ?? 0) + spec.defense;
      hoodie.stats.defensePct = Math.min(45, (hoodie.stats.defensePct ?? 0) + spec.defensePct);
      hoodie.stats.bonusHp = (hoodie.stats.bonusHp ?? 0) + spec.bonusHp;
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.hudInventoryDirty = true;
      this.syncPlayerDerivedStats(true);
      this.unlockedAchievements.add('ach-first-upgrade');
      this.audio.playUpgradeSuccess();
      this.evaluatePlayerRankPromotions(true);
      this.callbacks.onToast(
        `تم تدعيم ${hoodie.nameAr} (+${spec.defense} دفاع، +${spec.defensePct}% صد، +${spec.bonusHp.toLocaleString('en-US')} صحة) · ${hoodie.citadelEnhanceCount}/${CITADEL_UPGRADE_LIMITS.maxArmorEnhanceCount}!`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (CITADEL_SKILL_MATERIAL_SPECS[item.id]) {
      const spec = CITADEL_SKILL_MATERIAL_SPECS[item.id];
      const res = this.citadel.applySkillMaterialUpgrade(
        spec.skillDamagePct,
        spec.cooldownReductionPct,
      );
      if (!res.ok) {
        this.audio.playPenaltyWarning();
        this.callbacks.onToast(res.messageAr);
        return;
      }
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.audio.playUpgradeSuccess();
      this.callbacks.onToast(res.messageAr);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (
      item.id === CITADEL_CHEST_RARE_ID ||
      item.id === CITADEL_CHEST_EPIC_ID ||
      item.id === CITADEL_CHEST_LEGENDARY_ID ||
      item.id === CITADEL_CHEST_SECRET_ID ||
      item.id === CITADEL_SASUKE_CHEST_ID ||
      item.id === CITADEL_BOSS_50_CHEST_ID
    ) {
      if (!IS_DEVELOPER_TEST_MODE) this.consumeOne(idx);
      this.recordDailyMetric('open_chests', 1);

      const t1Mats = [
        CITADEL_MAT_SWORD_T1_ID,
        CITADEL_MAT_SHADOW_T1_ID,
        CITADEL_MAT_ARMOR_T1_ID,
        CITADEL_MAT_SKILL_T1_ID,
      ];
      const t2Mats = [
        CITADEL_MAT_SWORD_T2_ID,
        CITADEL_MAT_SHADOW_T2_ID,
        CITADEL_MAT_ARMOR_T2_ID,
        CITADEL_MAT_SKILL_T2_ID,
      ];
      const t3Mats = [
        CITADEL_MAT_SWORD_T3_ID,
        CITADEL_MAT_SHADOW_T3_ID,
        CITADEL_MAT_ARMOR_T3_ID,
        CITADEL_MAT_SKILL_T3_ID,
      ];
      const pickRandom = (ids: string[]) => ids[Math.floor(Math.random() * ids.length)];
      const luckBoost = Math.min(1.35, 1 + (this.getLuckMultiplier() - 1) * 0.25);
      const rewardNotes: string[] = [];

      let coinsBase = 90_000;
      let shardsAmt = 12;
      let xpBase = 25_000;
      const matGrants: string[] = [];
      let artifactCandidate: string | null = null;
      let artifactChance = 0;
      let weaponCandidate: string | null = null;
      let weaponChance = 0;

      if (item.id === CITADEL_CHEST_RARE_ID) {
        coinsBase = 90_000;
        shardsAmt = 12;
        xpBase = 25_000;
        matGrants.push(pickRandom(t1Mats));
        artifactCandidate = CITADEL_ARTIFACT_ABYSSAL_HEART_ID;
        artifactChance = 0.14 * luckBoost;
        weaponCandidate = CITADEL_AMETHYST_KATANA_ID;
        weaponChance = 0.14 * luckBoost;
      } else if (item.id === CITADEL_CHEST_EPIC_ID) {
        coinsBase = 180_000;
        shardsAmt = 24;
        xpBase = 55_000;
        matGrants.push(pickRandom(t1Mats), pickRandom(t2Mats));
        artifactCandidate =
          Math.random() < 0.55 ? CITADEL_ARTIFACT_ABYSSAL_HEART_ID : CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID;
        artifactChance = 0.24 * luckBoost;
        weaponCandidate =
          Math.random() < 0.55 ? CITADEL_AMETHYST_KATANA_ID : CITADEL_CRIMSON_GREATSWORD_ID;
        weaponChance = 0.22 * luckBoost;
      } else if (item.id === CITADEL_CHEST_LEGENDARY_ID) {
        coinsBase = 350_000;
        shardsAmt = 45;
        xpBase = 110_000;
        matGrants.push(pickRandom(t2Mats), pickRandom(t3Mats));
        artifactCandidate =
          Math.random() < 0.7 ? CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID : CITADEL_ARTIFACT_ABYSSAL_HEART_ID;
        artifactChance = 0.4 * luckBoost;
        weaponCandidate =
          Math.random() < 0.4 ? CITADEL_TITAN_CLEAVER_ID : CITADEL_CRIMSON_GREATSWORD_ID;
        weaponChance = 0.34 * luckBoost;
      } else if (item.id === CITADEL_CHEST_SECRET_ID) {
        coinsBase = 600_000;
        shardsAmt = 65;
        xpBase = 180_000;
        matGrants.push(pickRandom(t3Mats), pickRandom(t3Mats), pickRandom(t2Mats));
        artifactCandidate =
          Math.random() < 0.45 ? CITADEL_ARTIFACT_UCHIHA_CREST_ID : CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID;
        artifactChance = 0.65 * luckBoost;
        weaponCandidate =
          Math.random() < 0.35 ? CITADEL_FOUNDING_GREATSWORD_ID : CITADEL_TITAN_CLEAVER_ID;
        weaponChance = 0.45 * luckBoost;
      } else if (item.id === CITADEL_BOSS_50_CHEST_ID) {
        // Floor 50 Nocturne Boss Exclusive Chest: all 4 T3 lines + high Eclipse Sovereign Sword chance
        coinsBase = 1_200_000;
        shardsAmt = 140;
        xpBase = 450_000;
        matGrants.push(
          CITADEL_MAT_SWORD_T3_ID,
          CITADEL_MAT_SHADOW_T3_ID,
          CITADEL_MAT_ARMOR_T3_ID,
          CITADEL_MAT_SKILL_T3_ID,
        );
        artifactCandidate = CITADEL_ARTIFACT_UCHIHA_CREST_ID;
        artifactChance = 1.0;
        weaponCandidate =
          Math.random() < 0.65 ? CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID : CITADEL_FOUNDING_GREATSWORD_ID;
        weaponChance = 0.65;
      } else {
        // Sasuke Floor 30 Exclusive Chest: all 4 T3 lines + Uchiha Crest artifact
        coinsBase = 500_000;
        shardsAmt = 85;
        xpBase = 220_000;
        matGrants.push(
          CITADEL_MAT_SWORD_T3_ID,
          CITADEL_MAT_SHADOW_T3_ID,
          CITADEL_MAT_ARMOR_T3_ID,
          CITADEL_MAT_SKILL_T3_ID,
        );
        artifactCandidate = CITADEL_ARTIFACT_UCHIHA_CREST_ID;
        artifactChance = 1.0;
        weaponCandidate = CITADEL_CRIMSON_GREATSWORD_ID;
        weaponChance = 0.35;
      }

      const grantedCoins = IS_DEVELOPER_TEST_MODE ? 0 : this.grantEarnedCoins(coinsBase);
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards += shardsAmt;
      }
      this.grantXp(xpBase, true);

      for (const mId of matGrants) {
        const tpl = ITEM_CATALOG[mId];
        if (!tpl) continue;
        const added = this.addItemToInventory(tpl, 1);
        this.callbacks.onItemCollected(added, 1);
        rewardNotes.push(added.nameAr);
      }

      if (weaponCandidate && Math.random() <= weaponChance && ITEM_CATALOG[weaponCandidate]) {
        const wepAdded = this.addItemToInventory(ITEM_CATALOG[weaponCandidate], 1);
        this.callbacks.onItemCollected(wepAdded, 1);
        rewardNotes.push(`سلاح نادر: ${wepAdded.nameAr}`);
      }

      if (artifactCandidate && Math.random() <= artifactChance && ITEM_CATALOG[artifactCandidate]) {
        const alreadyOwned = this.inventory.some((it) => it.id === artifactCandidate);
        if (alreadyOwned) {
          const dupCoins = IS_DEVELOPER_TEST_MODE ? 0 : this.grantEarnedCoins(100_000);
          if (!IS_DEVELOPER_TEST_MODE) this.shadowShards += 20;
          rewardNotes.push(`+${dupCoins.toLocaleString('en-US')} عملة + 20 شظية (أثر مكرر)`);
        } else {
          const artAdded = this.addItemToInventory(ITEM_CATALOG[artifactCandidate], 1);
          this.callbacks.onItemCollected(artAdded, 1);
          rewardNotes.push(artAdded.nameAr);
        }
      }

      this.syncPlayerDerivedStats(true);
      this.recordDailyMetric('collect_resources', matGrants.length);
      this.evaluatePlayerRankPromotions(true);
      this.audio.playChestOpen();
      this.audio.playUpgradeSuccess();
      if (
        item.id === CITADEL_SASUKE_CHEST_ID ||
        item.id === CITADEL_CHEST_SECRET_ID ||
        item.id === CITADEL_BOSS_50_CHEST_ID
      ) {
        this.triggerImpactFrame('shadow-summon', `فتح ${item.nameAr}!`, 0.36);
      }
      this.callbacks.onToast(
        `فتحت ${item.nameAr}! +${grantedCoins.toLocaleString('en-US')} د.س · +${shardsAmt} شظية ظل · ${rewardNotes.join(' · ')}`,
      );
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (CITADEL_PASSIVE_ARTIFACT_SPECS[item.id]) {
      this.callbacks.onToast(
        `${item.nameAr}: أثر نادر مفعّل تلقائياً من الحقيبة دون استهلاك!`,
      );
      return;
    }

    if (item.id === MUZAN_TOKEN_ID) {
      this.callbacks.onToast(
        'MUZAN TOKEN: اجمع 3 توكنات مع 2,000,000 د.س لشراء MUZAN TWIN BLADES من متجر السيوف',
      );
      return;
    }

    if (this.isShadowBagItem(item)) {
      this.toggleSummonShadow(item.id);
    }
  }

  public applyRedeemReward(entry: RedeemCodeHistoryEntry): { applied: boolean; messageAr: string } {
    const normalizedCode = entry.code.trim().toUpperCase();
    if (this.redeemedCodes.includes(normalizedCode)) {
      return {
        applied: false,
        messageAr: `تم استخدام الكود ${normalizedCode} مسبقاً على هذا الحساب.`,
      };
    }

    this.audio.resume();
    const nowMs = Date.now();
    const reward = entry.reward;

    if (typeof reward.coins === 'number' && reward.coins > 0) {
      this.coins += Math.floor(reward.coins);
    }
    if (typeof reward.shadowShards === 'number' && reward.shadowShards > 0) {
      this.shadowShards += Math.floor(reward.shadowShards);
    }
    if (typeof reward.coinsBoost2xSec === 'number' && reward.coinsBoost2xSec > 0) {
      this.coinsBoost2xRemainingSec = Math.min(
        86_400,
        this.coinsBoost2xRemainingSec + Math.floor(reward.coinsBoost2xSec),
      );
    }
    if (typeof reward.xpBoost2xSec === 'number' && reward.xpBoost2xSec > 0) {
      this.xpBoost2xRemainingSec = Math.min(
        86_400,
        this.xpBoost2xRemainingSec + Math.floor(reward.xpBoost2xSec),
      );
    }
    if (typeof reward.luckBoost2xSec === 'number' && reward.luckBoost2xSec > 0) {
      this.luckBoost2xRemainingSec = Math.min(
        86_400,
        this.luckBoost2xRemainingSec + Math.floor(reward.luckBoost2xSec),
      );
      this.shadows.setLuckMultiplier(this.luckBoost2xRemainingSec > 0 ? 2 : 1);
    }
    if (typeof reward.powerBoost50Sec === 'number' && reward.powerBoost50Sec > 0) {
      this.powerBoost50RemainingSec = Math.min(
        86_400,
        this.powerBoost50RemainingSec + Math.floor(reward.powerBoost50Sec),
      );
      this.shadows.setGlobalShadowPowerMultiplier(this.powerBoost50RemainingSec > 0 ? 1.5 : 1);
    }
    if (typeof reward.damageBoost25Sec === 'number' && reward.damageBoost25Sec > 0) {
      this.damageBoost25RemainingSec = Math.min(
        86_400,
        this.damageBoost25RemainingSec + Math.floor(reward.damageBoost25Sec),
      );
    }
    if (typeof reward.lifelongCoinBonusPct === 'number' && reward.lifelongCoinBonusPct > 0) {
      this.lifelongCoinBonusPct = Math.min(
        500,
        this.lifelongCoinBonusPct + Math.floor(reward.lifelongCoinBonusPct),
      );
    }

    if (Array.isArray(reward.items)) {
      for (const grantItem of reward.items) {
        const tpl = ITEM_CATALOG[grantItem.itemId];
        if (!tpl) continue;
        const qty = Math.max(1, Math.floor(grantItem.quantity || 1));
        const added = this.addItemToInventory(tpl, qty);
        this.callbacks.onItemCollected(added, qty);
      }
    }

    if (reward.houseId === 'master-house') {
      this.ownedHouses.add('master-house');
      if (this.activeHomeId === 'default') {
        this.activeHomeId = 'master-house';
      }
      this.playerHouses.setOwnershipState(Array.from(this.ownedHouses));
      this.autoFillEmptyMasterGateGuards();
      this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    }

    if (
      typeof reward.temporaryInfinitySec === 'number' &&
      reward.temporaryInfinitySec > 0 &&
      !this.infinityAbilityUnlocked
    ) {
      const baseMs = Math.max(nowMs, this.temporaryInfinityExpiresAtMs || 0);
      this.temporaryInfinityExpiresAtMs = baseMs + Math.floor(reward.temporaryInfinitySec) * 1000;
    }

    if (
      typeof reward.temporaryGojoOutfitSec === 'number' &&
      reward.temporaryGojoOutfitSec > 0 &&
      !this.infinityAbilityUnlocked &&
      this.gojoClearCount <= 0
    ) {
      const alreadyHadOutfit = this.inventory.some((it) => it.id === GOJO_OUTFIT_ID);
      const hasTempTimer = this.temporaryGojoOutfitExpiresAtMs > nowMs;
      if (!alreadyHadOutfit || hasTempTimer) {
        const baseMs = Math.max(nowMs, this.temporaryGojoOutfitExpiresAtMs || 0);
        this.temporaryGojoOutfitExpiresAtMs = baseMs + Math.floor(reward.temporaryGojoOutfitSec) * 1000;
        if (!alreadyHadOutfit) {
          const addedGojo = this.addItemToInventory(GOJO_OUTFIT_ITEM, 1);
          this.callbacks.onItemCollected(addedGojo, 1);
        }
      }
    }

    if (reward.shadowGrant) {
      const res = this.shadows.grantRedeemedShadow(
        reward.shadowGrant,
        this.playerPos,
        this.inBossArena,
        this.playerRotY,
      );
      this.syncExtractedShadowToInventory(res.shadow);
      this.autoFillEmptyMasterGateGuards();
      this.playerHouses.syncGateGuards(this.shadows.getOwnedShadows(), this.masterGateGuardShadowIds);
    }

    this.redeemedCodes = [...this.redeemedCodes, normalizedCode].slice(0, 64);
    this.redeemHistory = [
      entry,
      ...this.redeemHistory.filter((h) => h.code !== normalizedCode),
    ].slice(0, 64);

    this.hudInventoryDirty = true;
    this.playerHouses.syncFridgeInventory(this.inventory);
    this.syncCharacterEquipment();
    this.syncPlayerDerivedStats(true);
    this.evaluatePlayerRankPromotions(true);
    this.audio.playUpgradeSuccess();
    const messageAr = `تم استبدال الكود ${normalizedCode}: ${reward.summaryAr}`;
    this.callbacks.onToast(messageAr);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
    return { applied: true, messageAr };
  }

  public sellInventoryItem(itemId: string): void {
    const idx = this.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = this.inventory[idx];

    if (this.isShadowBagItem(item)) {
      if (this.shadows.getOwnedShadowById(item.id)) {
        this.sellShadow(item.id, true);
        return;
      }
      const fallbackPrice = item.sellPrice > 0 ? item.sellPrice : 500;
      this.audio.resume();
      this.coins += fallbackPrice;
      this.audio.playCoin();
      this.inventory.splice(idx, 1);
      this.hudInventoryDirty = true;
      this.callbacks.onToast(`تم بيع ${item.nameAr} من الحقيبة مقابل ${fallbackPrice.toLocaleString('en-US')} د.س`);
      this.emitHud();
      this.callbacks.onProgressChanged(true);
      return;
    }

    if (item.id === MUZAN_TOKEN_ID) {
      this.audio.playPenaltyWarning();
      this.callbacks.onToast(
        'لا يمكن بيع MUZAN TOKEN — يُستخدم لفتح MUZAN TWIN BLADES في متجر السيوف',
      );
      return;
    }

    this.audio.resume();
    this.coins += item.sellPrice;
    this.audio.playCoin();
    const soldName = item.nameAr;
    const price = item.sellPrice;

    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      this.inventory.splice(idx, 1);
      if (this.equipped.hoodieId === itemId) this.equipped.hoodieId = null;
      if (this.equipped.shirtId === itemId) this.equipped.shirtId = null;
      if (this.equipped.pantsId === itemId) this.equipped.pantsId = null;
      if (this.equipped.shoesId === itemId) this.equipped.shoesId = null;
      if (this.equipped.swordId === itemId) this.equipped.swordId = null;
      if (this.equipped.crownId === itemId) this.equipped.crownId = null;
      this.syncCharacterEquipment();
      this.syncPlayerDerivedStats();
    }
    this.hudInventoryDirty = true;
    this.playerHouses.syncFridgeInventory(this.inventory);

    this.callbacks.onToast(`تم بيع ${soldName} مقابل ${price} د.س`);
    this.emitHud();
    this.callbacks.onProgressChanged(true);
  }

  private consumeOne(index: number): void {
    const item = this.inventory[index];
    if (!item) return;
    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      this.inventory.splice(index, 1);
    }
    this.hudInventoryDirty = true;
    this.playerHouses.syncFridgeInventory(this.inventory);
  }

  private getEquippedSwordAudioScale(): number {
    const sword = this.getEquippedSword();
    if (!sword) return 0.85;
    const dmg = Math.max(8, getEffectiveSwordDamage(sword) || 8);
    // Log-normalized scale across starter swords (~12) up to SSS Citadel/Odo/Astral (500k+)
    const norm = Math.min(1, Math.max(0, (Math.log10(dmg) - 1.0) / 4.8));
    return 0.72 + norm * 0.68;
  }

  private playSwordSwingWithEffects(sword: GameItem, comboStep: number): void {
    const isVoidSword = sword.id === VOID_DESTROYER_SWORD_ID;
    const isInfinitySword = sword.id === INFINITY_SWORD_ID;
    const isMuzanTwinSword = sword.id === MUZAN_TWIN_BLADES_ID;
    const isIronChainSword = sword.id === IRON_CHAIN_SWORD_ID;
    const isDimensionCutterSword = sword.id === DIMENSION_CUTTER_SWORD_ID;
    const isTojiSword = sword.id === TOJI_CURSED_SWORD_ID;
    const isElementalSword = sword.id === ELEMENTAL_SWORD_ID;
    const isGojoSword = sword.id === GOJO_SWORD_ID;
    const isFinisherStep =
      (isVoidSword && comboStep === 2) ||
      ((isInfinitySword || isMuzanTwinSword) && comboStep === 10) ||
      ((isIronChainSword ||
        isDimensionCutterSword ||
        sword.id === RAGNA_SWORD_ID ||
        isTojiSword ||
        isElementalSword ||
        sword.id === SASUKE_SWORD_ID ||
        sword.id === TOTSUKA_SWORD_ID ||
        isGojoSword) &&
        comboStep === 4) ||
      (!isVoidSword &&
        !isInfinitySword &&
        !isMuzanTwinSword &&
        !isIronChainSword &&
        !isDimensionCutterSword &&
        sword.id !== RAGNA_SWORD_ID &&
        !isTojiSword &&
        !isElementalSword &&
        sword.id !== SASUKE_SWORD_ID &&
        sword.id !== TOTSUKA_SWORD_ID &&
        !isGojoSword &&
        comboStep === 3);
    const powerScale = this.getEquippedSwordAudioScale();

    this.audio.playSwordSlash({
      powerScale,
      comboStep,
      isFinisher: isFinisherStep,
    });

    if (isElementalSword) {
      this.audio.playWaterComboSwing(comboStep);
    } else if (isFinisherStep) {
      this.audio.playComboFinisher(powerScale);
    } else {
      this.audio.playSwordSwing(((comboStep - 1) % 3) + 1);
    }

    const trailTag = isVoidSword
      ? comboStep === 2
        ? 'void-combo-2'
        : 'void-combo-1'
      : isInfinitySword
        ? 'infinity-combo-hit'
        : isMuzanTwinSword
          ? 'muzan-twin-slash'
          : isIronChainSword
            ? 'iron-chain-swing'
            : isDimensionCutterSword
              ? 'dimension-combo-hit'
              : isTojiSword
                ? 'toji-inverted-spear'
                : isElementalSword
                  ? 'elemental-water-combo'
                  : isGojoSword
                    ? 'gojo-limitless-slash'
                    : null;
    this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, comboStep, trailTag);
  }

  public triggerSwordAttack(): void {
    if (
      this.mode !== 'playing' ||
      this.bossDefeatCinematicTimer > 0 ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    if (this.shadows.isFoundingSummonCinematicActive()) return;
    if (
      this.inBossArena &&
      (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked())
    ) {
      return;
    }
    if (this.inSecondBossWorld && this.darknessKing.isIntroActive()) {
      return;
    }
    const sword = this.getEquippedSword();
    if (!sword) return;

    const res = this.character.triggerAttack();
    if (res.started) {
      this.markActiveGameplayInput();
      const isIronChainSword = sword.id === IRON_CHAIN_SWORD_ID;
      const isMuzanTwinSword = sword.id === MUZAN_TWIN_BLADES_ID;
      const assistTarget = this.findCombatTarget(isIronChainSword ? 5.2 : isMuzanTwinSword ? 4.4 : 3.9);
      if (assistTarget) {
        const dx = assistTarget.pos.x - this.playerPos.x;
        const dz = assistTarget.pos.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.15) {
          const fwdX = Math.sin(this.playerRotY);
          const fwdZ = Math.cos(this.playerRotY);
          if ((dx / dist) * fwdX + (dz / dist) * fwdZ > -0.35) {
            this.playerRotY = Math.atan2(dx, dz);
            this.character.root.rotation.y = this.playerRotY;
          }
        }
      }
      this.consumeEnergy(2);
      this.audio.resume();
      if (this.inSecondBossWorld && this.darknessKing.status === 'fighting') {
        this.darknessKing.notifyPlayerAttackNear(this.playerPos, false, this.darknessCallbacks);
      }
      if (this.inRagnaArena && this.ragnaBoss.isFightable(true)) {
        this.ragnaBoss.notifyPlayerAttack(this.playerPos);
      }
      if (!this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena) {
        this.npcs.notifyPlayerCombatNearby(this.playerPos);
      }
      this.emitHud();
    }
  }

  private findCombatTarget(
    maxRange: number,
  ): {
    kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian';
    id?: string;
    pos: THREE.Vector3;
    dist: number;
  } | null {
    let bestTarget: {
      kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian';
      id?: string;
      pos: THREE.Vector3;
      dist: number;
    } | null = null;

    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const domainTarget = this.getGojoVoidDomainCombatTarget();
      if (domainTarget && domainTarget.dist <= maxRange + this.gojoVoidDomainState.combatRadius) {
        return domainTarget;
      }
      return null;
    }

    if (this.inBossArena) {
      if (this.firstGuardian.status === 'fighting') {
        const dBoss = Math.hypot(
          this.firstGuardian.position.x - this.playerPos.x,
          this.firstGuardian.position.z - this.playerPos.z,
        );
        if (dBoss <= maxRange) {
          bestTarget = {
            kind: 'boss',
            pos: this.firstGuardian.position,
            dist: dBoss,
          };
        }
      } else if (this.giantInvasion.isCombatActive()) {
        for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
          const g = this.giantInvasion.allGiants[i];
          if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
          const dGiant = Math.hypot(g.position.x - this.playerPos.x, g.position.z - this.playerPos.z);
          if (dGiant <= maxRange + g.radius && (!bestTarget || dGiant < bestTarget.dist)) {
            bestTarget = {
              kind: 'giant',
              id: g.id,
              pos: g.position,
              dist: dGiant,
            };
          }
        }
      }
    } else if (this.inAstralDimension) {
      if (this.astralTitan.isFightable(true)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        const dAstral = Math.hypot(aPos.x - this.playerPos.x, aPos.z - this.playerPos.z);
        if (dAstral <= maxRange + this.astralTitan.getCombatRadius()) {
          bestTarget = {
            kind: 'astral_boss',
            pos: aPos.clone(),
            dist: dAstral,
          };
        }
      }
    } else if (this.inRagnaArena) {
      if (this.ragnaBoss.isFightable(true)) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        const dRagna = Math.hypot(rPos.x - this.playerPos.x, rPos.z - this.playerPos.z);
        if (dRagna <= maxRange + this.ragnaBoss.getCombatRadius()) {
          bestTarget = {
            kind: 'ragna_boss',
            pos: rPos.clone(),
            dist: dRagna,
          };
        }
      }
    } else if (this.inKPlusGateArena) {
      if (this.kPlusGateArena.isFightable()) {
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        const dKPlus = Math.hypot(kPos.x - this.playerPos.x, kPos.z - this.playerPos.z);
        if (dKPlus <= maxRange + this.kPlusGateArena.getCombatRadius()) {
          bestTarget = {
            kind: 'kplus_boss',
            pos: kPos.clone(),
            dist: dKPlus,
          };
        }
      }
    } else if (this.inItachiArena) {
      if (this.itachiBoss.isFightable(true)) {
        const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
        const dItachi = Math.hypot(iPos.x - this.playerPos.x, iPos.z - this.playerPos.z);
        if (dItachi <= maxRange + this.itachiBoss.getCombatRadius()) {
          bestTarget = {
            kind: 'itachi_boss',
            pos: iPos.clone(),
            dist: dItachi,
          };
        }
      }
    } else if (this.inMuzanTunnel) {
      if (this.muzanGuard.isFightable()) {
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        const dMuzan = Math.hypot(mPos.x - this.playerPos.x, mPos.z - this.playerPos.z);
        if (dMuzan <= maxRange + this.muzanGuard.getCombatRadius()) {
          bestTarget = {
            kind: 'muzan_boss',
            pos: mPos.clone(),
            dist: dMuzan,
          };
        }
      }
    } else if (this.inSecondBossWorld) {
      const minions = this.darknessKing.getAliveMinions();
      for (const m of minions) {
        const dM = Math.hypot(m.position.x - this.playerPos.x, m.position.z - this.playerPos.z);
        if (dM <= maxRange + 0.8 && (!bestTarget || dM < bestTarget.dist)) {
          bestTarget = {
            kind: 'darkness_minion',
            id: m.id,
            pos: m.position,
            dist: dM,
          };
        }
      }
      if (this.darknessKing.status === 'fighting') {
        const dBoss = Math.hypot(
          this.darknessKing.position.x - this.playerPos.x,
          this.darknessKing.position.z - this.playerPos.z,
        );
        if (dBoss <= maxRange + this.darknessKing.getCombatRadius() && (!bestTarget || dBoss < bestTarget.dist + 2.5)) {
          bestTarget = {
            kind: 'darkness_boss',
            pos: this.darknessKing.position,
            dist: dBoss,
          };
        }
      }
    } else if (this.inRandomGateWorld) {
      const gateTarget = this.randomGates.getNearestTarget(this.playerPos, Math.max(maxRange, 28));
      if (gateTarget) {
        bestTarget = {
          kind: 'random_gate_monster',
          id: gateTarget.id,
          pos: gateTarget.pos,
          dist: gateTarget.dist,
        };
      }
    } else if (this.inCityConquest) {
      const ccTarget = this.cityConquest.findCombatTarget(this.playerPos, maxRange + 2);
      if (ccTarget) {
        bestTarget = ccTarget;
      }
    } else if (this.citadel.isInsideUpperFloor()) {
      const citadelTarget = this.citadel.findNearestMobTarget(this.playerPos, maxRange + 4);
      if (citadelTarget) {
        bestTarget = {
          kind: 'citadel_mob',
          id: citadelTarget.id,
          pos: citadelTarget.pos,
          dist: Math.hypot(
            citadelTarget.pos.x - this.playerPos.x,
            citadelTarget.pos.z - this.playerPos.z,
          ),
        };
      }
    } else {
      const warTargetPos = this.war.getNearestCombatTarget(this.playerPos, maxRange);
      if (warTargetPos) {
        const dWar = Math.hypot(
          warTargetPos.x - this.playerPos.x,
          warTargetPos.z - this.playerPos.z,
        );
        bestTarget = {
          kind: 'war_enemy',
          pos: warTargetPos,
          dist: dWar,
        };
      }
      const enemyTarget = this.npcs.getNearestCombatTarget(this.playerPos, maxRange);
      if (enemyTarget) {
        const dEnemy = Math.hypot(
          enemyTarget.position.x - this.playerPos.x,
          enemyTarget.position.z - this.playerPos.z,
        );
        if (!bestTarget || dEnemy < bestTarget.dist) {
          bestTarget = {
            kind: 'enemy',
            id: enemyTarget.id,
            pos: enemyTarget.position,
            dist: dEnemy,
          };
        }
      }
      const dDummy = Math.hypot(
        this.trainingDummy.position.x - this.playerPos.x,
        this.trainingDummy.position.z - this.playerPos.z,
      );
      if (dDummy <= maxRange && (!bestTarget || dDummy < bestTarget.dist)) {
        bestTarget = {
          kind: 'dummy',
          pos: this.trainingDummy.position,
          dist: dDummy,
        };
      }
      const evoGuardian = this.buildings.getEvolutionGuardianTarget();
      if (evoGuardian) {
        const dEvo = Math.hypot(
          evoGuardian.pos.x - this.playerPos.x,
          evoGuardian.pos.z - this.playerPos.z,
        );
        if (dEvo <= maxRange && (!bestTarget || dEvo < bestTarget.dist)) {
          bestTarget = {
            kind: 'evolution_guardian',
            id: evoGuardian.id,
            pos: evoGuardian.pos,
            dist: dEvo,
          };
        }
      }
      if (this.sasukeBoss.isFightable()) {
        const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
        const dSasuke = Math.hypot(sPos.x - this.playerPos.x, sPos.z - this.playerPos.z);
        if (dSasuke <= maxRange + this.sasukeBoss.getCombatRadius() && (!bestTarget || dSasuke < bestTarget.dist)) {
          bestTarget = {
            kind: 'sasuke_boss',
            pos: sPos.clone(),
            dist: dSasuke,
          };
        }
      }
      if (this.elementalBoss.isFightable()) {
        const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        const dElem = Math.hypot(ePos.x - this.playerPos.x, ePos.z - this.playerPos.z);
        if (dElem <= maxRange + this.elementalBoss.getCombatRadius() && (!bestTarget || dElem < bestTarget.dist)) {
          bestTarget = {
            kind: 'elemental_boss',
            pos: ePos.clone(),
            dist: dElem,
          };
        }
      }
      if (this.gojoBoss.isFightable()) {
        const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
        const dGojo = Math.hypot(gPos.x - this.playerPos.x, gPos.z - this.playerPos.z);
        if (dGojo <= maxRange + this.gojoBoss.getCombatRadius() && (!bestTarget || dGojo < bestTarget.dist)) {
          bestTarget = {
            kind: 'gojo_boss',
            pos: gPos.clone(),
            dist: dGojo,
          };
        }
      }
      if (this.astralTitan.isFightable(false)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        const dAstral = Math.hypot(aPos.x - this.playerPos.x, aPos.z - this.playerPos.z);
        if (dAstral <= maxRange + this.astralTitan.getCombatRadius() && (!bestTarget || dAstral < bestTarget.dist)) {
          bestTarget = {
            kind: 'astral_boss',
            pos: aPos.clone(),
            dist: dAstral,
          };
        }
      }
      if (this.tojiInvasion.isFightable()) {
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        const dToji = Math.hypot(tPos.x - this.playerPos.x, tPos.z - this.playerPos.z);
        if (dToji <= maxRange + this.tojiInvasion.getCombatRadius() && (!bestTarget || dToji < bestTarget.dist)) {
          bestTarget = {
            kind: 'toji_boss',
            pos: tPos.clone(),
            dist: dToji,
          };
        }
      }
    }

    return bestTarget;
  }

  private resolveCombatTargetPos(
    target: { kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'citadel_mob' | 'dummy' | 'evolution_guardian'; id?: string } | null,
  ): THREE.Vector3 | null {
    if (!target) return null;
    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      return this.getGojoVoidTargetWorldPos();
    }
    const inSeparateWorld =
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inItachiArena ||
      this.inCityConquest;
    if (target.kind === 'boss') {
      if (!this.inBossArena || this.firstGuardian.status !== 'fighting') return null;
      return this.firstGuardian.position;
    }
    if (target.kind === 'astral_boss') {
      if (!this.astralTitan.isFightable(this.inAstralDimension)) return null;
      return this.astralTitan.getCombatPosition(_astralPosTmp);
    }
    if (target.kind === 'ragna_boss') {
      if (!this.ragnaBoss.isFightable(this.inRagnaArena)) return null;
      return this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
    }
    if (target.kind === 'muzan_boss') {
      if (!this.inMuzanTunnel || !this.muzanGuard.isFightable()) return null;
      return this.muzanGuard.getCombatPosition(_muzanPosTmp);
    }
    if (target.kind === 'kplus_boss') {
      if (!this.inKPlusGateArena || !this.kPlusGateArena.isFightable()) return null;
      return this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
    }
    if (target.kind === 'itachi_boss') {
      if (!this.inItachiArena || !this.itachiBoss.isFightable(true)) return null;
      return this.itachiBoss.getCombatPosition(_itachiPosTmp);
    }
    if (target.kind === 'toji_boss') {
      if (inSeparateWorld || !this.tojiInvasion.isFightable()) return null;
      return this.tojiInvasion.getCombatPosition(_tojiPosTmp);
    }
    if (target.kind === 'sasuke_boss') {
      if (inSeparateWorld || !this.sasukeBoss.isAlive()) return null;
      return this.sasukeBoss.getCombatPosition(_sasukePosTmp);
    }
    if (target.kind === 'elemental_boss') {
      if (inSeparateWorld || !this.elementalBoss.isAlive()) return null;
      return this.elementalBoss.getCombatPosition(_elementalPosTmp);
    }
    if (target.kind === 'gojo_boss') {
      if (inSeparateWorld || !this.gojoBoss.isAlive()) return null;
      return this.gojoBoss.getCombatPosition(_gojoPosTmp);
    }
    if (target.kind === 'darkness_boss') {
      if (!this.inSecondBossWorld || this.darknessKing.status !== 'fighting') return null;
      return this.darknessKing.position;
    }
    if (target.kind === 'darkness_minion') {
      if (!this.inSecondBossWorld) return null;
      const m = this.darknessKing.getAliveMinions().find((u) => u.id === target.id);
      return m ? m.position : null;
    }
    if (target.kind === 'giant') {
      if (!this.inBossArena || !this.giantInvasion.isCombatActive()) return null;
      const g = this.giantInvasion.allGiants.find(
        (u) => u.id === target.id && u.status !== 'defeated' && u.status !== 'hidden',
      );
      return g ? g.position : null;
    }
    if (target.kind === 'random_gate_monster') {
      if (!this.inRandomGateWorld) return null;
      return this.randomGates.getNearestTarget(this.playerPos, 32)?.pos ?? null;
    }
    if (target.kind === 'city_conquest_king' || target.kind === 'city_conquest_unit') {
      return this.cityConquest.getTargetPosition(target.kind, target.id);
    }
    if (target.kind === 'citadel_mob') {
      if (!this.citadel.isInsideUpperFloor()) return null;
      return this.citadel.findNearestMobTarget(this.playerPos, 32)?.pos ?? null;
    }
    if (target.kind === 'dummy') {
      if (inSeparateWorld) return null;
      return this.trainingDummy.position;
    }
    if (target.kind === 'evolution_guardian') {
      if (inSeparateWorld) return null;
      return this.buildings.getEvolutionGuardianTarget()?.pos ?? null;
    }
    if (target.kind === 'war_enemy') {
      if (inSeparateWorld) return null;
      return this.war.getNearestCombatTarget(this.playerPos, 30);
    }
    if (inSeparateWorld) return null;
    const enemy = this.npcs.enemies.find((e) => e.id === target.id && e.state !== 'defeated');
    return enemy ? enemy.position : null;
  }

  private triggerImpactFrame(
    tone: ImpactFrameSnapshot['tone'],
    labelAr: string,
    duration = 0.17,
  ): void {
    this.impactFrame = {
      key: this.impactFrameSeq++,
      tone,
      labelAr,
    };
    this.impactFrameTimer = duration;
    this.emitHud();
  }

  private getActiveHoodieAbility(): { id: HoodieAbilityId; nameAr: string; cooldownSec: number } | null {
    if (this.equipped.hoodieId === GUARDIAN_HOODIE_ID) {
      return {
        id: 'guardian-anime-combo',
        nameAr: 'GUARDIAN ANIME COMBO',
        cooldownSec: 30,
      };
    }
    if (this.equipped.hoodieId === GUARDIAN_HUNTER_HOODIE_ID) {
      return {
        id: 'guardian-thunder',
        nameAr: 'صاعقة الحارس',
        cooldownSec: 20,
      };
    }
    return null;
  }

  public triggerPlayerInfinity(): void {
    const hasTempInfinity = this.temporaryInfinityExpiresAtMs > Date.now();
    if (!IS_DEVELOPER_TEST_MODE && !this.infinityAbilityUnlocked && !hasTempInfinity) return;
    if (
      this.mode !== 'playing' ||
      this.hp <= 0 ||
      this.inGojoVoidDomain ||
      this.bossDefeatCinematicTimer > 0 ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    if (this.shadows.isFoundingSummonCinematicActive()) return;
    if (
      this.inBossArena &&
      (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked())
    ) {
      return;
    }
    if (this.inSecondBossWorld && this.darknessKing.isIntroActive()) {
      return;
    }
    if (this.playerInfinityActiveTimer > 0.05 || this.playerInfinityCooldownTimer > 0.05) {
      return;
    }

    // Strictly isolate a SINGLE fightable enemy or boss inside Gojo's Unlimited Void domain
    const candidate = this.findGojoVoidCandidate(22);
    if (!candidate) {
      this.callbacks.onToast(
        'اقترب من عدو أو زعيم واحد لتفعيل UNLIMITED VOID وسحبه إلى مجال غوجو!',
      );
      return;
    }

    this.markActiveGameplayInput();
    this.audio.resume();
    const infinityCd = Number((60 * this.getCitadelCooldownMultiplier()).toFixed(1));
    this.playerInfinityActiveTimer = 30;
    this.playerInfinityCooldownTimer = infinityCd;
    this.playerInfinityPulseAccum = 0.75;

    this.character.setPlayerInfinityActive(true);
    this.character.triggerPlayerInfinityCast();
    this.audio.playGojoInfinityAudio({ restart: true });
    this.cameraShake = Math.max(this.cameraShake, 0.44);
    this.triggerImpactFrame(
      'execution',
      'DOMAIN EXPANSION · UNLIMITED VOID (ضرر ×2 لمدة 30ث)!',
      0.34,
    );

    const overlayDur = 3.6;
    this.unlimitedVoidOverlayTimer = 0;
    this.unlimitedVoidOverlayState = null;
    this.pendingPlayerVoidOverlayState = {
      active: true,
      source: 'player',
      titleAr: 'DOMAIN EXPANSION · UNLIMITED VOID',
      subtitleAr: `تم عزل ${candidate.nameAr} داخل مجال غوجو · ضرر اللاعب مضاعف ×2 لمدة 30 ثانية`,
      startedAtMs: Date.now(),
      durationSec: overlayDur,
    };
    this.playerVoidOverlayDelayTimer = 1.65;

    this.enterGojoVoidDomain(candidate);
    this.gojoInfinityCineDuration = 2.0;
    this.gojoInfinityCineTimer = 2.0;
    this.gojoInfinityCineReturnTimer = 0.75;
    this.gojoInfinityCineSource = 'player';
    this.combatVfx.spawnPlayerInfinityPulse(this.playerPos);
    const voidTargetPos = this.getGojoVoidTargetWorldPos();
    if (voidTargetPos) {
      this.combatVfx.spawnPlayerInfinityPulse(voidTargetPos);
    }

    this.callbacks.onToast(
      `تم سحب ${candidate.nameAr} إلى UNLIMITED VOID! ضررك مضاعف ×2 لمدة 30 ثانية`,
    );
    this.emitHud();
  }

  private findGojoVoidCandidate(maxRange: number): GojoVoidDomainTargetCandidate | null {
    let best: GojoVoidDomainTargetCandidate | null = null;
    const consider = (cand: GojoVoidDomainTargetCandidate) => {
      if (!best || cand.dist < best.dist) {
        best = cand;
      }
    };

    if (this.inBossArena) {
      if (this.firstGuardian.status === 'fighting') {
        const dist = Math.hypot(
          this.firstGuardian.position.x - this.playerPos.x,
          this.firstGuardian.position.z - this.playerPos.z,
        );
        if (dist <= maxRange + this.firstGuardian.getCombatRadius()) {
          consider({
            kind: 'boss',
            pos: this.firstGuardian.position,
            yaw: this.firstGuardian.rotationY,
            nameAr: this.firstGuardian.phase === 2 ? 'العملاق المؤسس' : 'العملاق المهاجم',
            hp: this.firstGuardian.hp,
            maxHp: this.firstGuardian.maxHp,
            combatRadius: this.firstGuardian.getCombatRadius(),
            dist,
            rootObject: null,
            reparentToArena: false,
          });
        }
      } else if (this.giantInvasion.isCombatActive()) {
        for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
          const g = this.giantInvasion.allGiants[i];
          if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
          const dist = Math.hypot(g.position.x - this.playerPos.x, g.position.z - this.playerPos.z);
          if (dist <= maxRange + g.radius) {
            consider({
              kind: 'giant',
              id: g.id,
              pos: g.position,
              yaw: g.yaw,
              nameAr: g.nameAr,
              hp: g.hp,
              maxHp: g.maxHp,
              combatRadius: g.radius + 0.4,
              dist,
              rootObject: g.rig.root,
              reparentToArena: true,
            });
          }
        }
      }
      return best;
    }

    if (this.inSecondBossWorld) {
      const minions = this.darknessKing.getAliveMinions();
      for (const m of minions) {
        const dist = Math.hypot(m.position.x - this.playerPos.x, m.position.z - this.playerPos.z);
        if (dist <= maxRange + 0.8) {
          consider({
            kind: 'darkness_minion',
            id: m.id,
            pos: m.position,
            yaw: m.yaw,
            nameAr: m.nameAr,
            hp: m.hp,
            maxHp: m.maxHp,
            combatRadius: 1.05,
            dist,
            rootObject: null,
            reparentToArena: false,
          });
        }
      }
      if (this.darknessKing.status === 'fighting') {
        const dist = Math.hypot(
          this.darknessKing.position.x - this.playerPos.x,
          this.darknessKing.position.z - this.playerPos.z,
        );
        const currentBest = best as GojoVoidDomainTargetCandidate | null;
        if (
          dist <= maxRange + this.darknessKing.getCombatRadius() &&
          (!currentBest || dist < currentBest.dist + 2.5)
        ) {
          best = {
            kind: 'darkness_boss',
            pos: this.darknessKing.position,
            yaw: this.darknessKing.yaw,
            nameAr: 'ملك الظلام · DARKNESS KING',
            hp: this.darknessKing.hp,
            maxHp: this.darknessKing.maxHp,
            combatRadius: this.darknessKing.getCombatRadius(),
            dist,
            rootObject: null,
            reparentToArena: false,
          };
        }
      }
      return best;
    }

    if (this.inAstralDimension) {
      if (this.astralTitan.isFightable(true)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        const dist = Math.hypot(aPos.x - this.playerPos.x, aPos.z - this.playerPos.z);
        if (dist <= maxRange + this.astralTitan.getCombatRadius()) {
          consider({
            kind: 'astral_boss',
            pos: aPos.clone(),
            yaw: this.astralTitan.yaw,
            nameAr: 'ASTRAL TITAN · العملاق النجمي',
            hp: this.astralTitan.hp,
            maxHp: this.astralTitan.maxHp,
            combatRadius: this.astralTitan.getCombatRadius(),
            dist,
            rootObject: null,
            reparentToArena: false,
          });
        }
      }
      return best;
    }

    if (this.inRagnaArena) {
      if (this.ragnaBoss.isFightable(true)) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        const dist = Math.hypot(rPos.x - this.playerPos.x, rPos.z - this.playerPos.z);
        if (dist <= maxRange + this.ragnaBoss.getCombatRadius()) {
          consider({
            kind: 'ragna_boss',
            pos: rPos.clone(),
            yaw: this.ragnaBoss.getYaw(),
            nameAr: 'RAGNA · راغنا الجحيمي',
            hp: this.ragnaBoss.getHp(),
            maxHp: this.ragnaBoss.getMaxHp(),
            combatRadius: this.ragnaBoss.getCombatRadius(),
            dist,
            rootObject: null,
            reparentToArena: false,
          });
        }
      }
      return best;
    }

    if (this.inMuzanTunnel) {
      if (this.muzanGuard.isFightable()) {
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        const dist = Math.hypot(mPos.x - this.playerPos.x, mPos.z - this.playerPos.z);
        if (dist <= maxRange + this.muzanGuard.getCombatRadius()) {
          consider({
            kind: 'muzan_boss',
            pos: mPos.clone(),
            yaw: this.muzanGuard.getYaw(),
            nameAr: 'موزان كيبوتسوجي (S-RANK)',
            hp: this.muzanGuard.getHp(),
            maxHp: this.muzanGuard.getMaxHp(),
            combatRadius: this.muzanGuard.getCombatRadius(),
            dist,
            rootObject: null,
            reparentToArena: false,
          });
        }
      }
      return best;
    }

    if (this.inKPlusGateArena) {
      if (this.kPlusGateArena.isFightable()) {
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        const dist = Math.hypot(kPos.x - this.playerPos.x, kPos.z - this.playerPos.z);
        if (dist <= maxRange + this.kPlusGateArena.getCombatRadius()) {
          consider({
            kind: 'kplus_boss',
            pos: kPos.clone(),
            yaw: this.kPlusGateArena.getYaw(),
            nameAr: 'سيد بوابة K+ · الإمبراطور القرمزي',
            hp: this.kPlusGateArena.getHp(),
            maxHp: this.kPlusGateArena.getMaxHp(),
            combatRadius: this.kPlusGateArena.getCombatRadius(),
            dist,
            rootObject: this.kPlusGateArena.getBossRootObject(),
            reparentToArena: true,
          });
        }
      }
      return best;
    }

    if (this.inItachiArena) {
      if (this.itachiBoss.isFightable(true)) {
        const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
        const dist = Math.hypot(iPos.x - this.playerPos.x, iPos.z - this.playerPos.z);
        if (dist <= maxRange + this.itachiBoss.getCombatRadius()) {
          consider({
            kind: 'itachi_boss',
            pos: iPos.clone(),
            yaw: this.itachiBoss.getYaw(),
            nameAr: 'إيتاتشي أوتشيها · السوسانو القرمزي',
            hp: this.itachiBoss.getHp(),
            maxHp: this.itachiBoss.getMaxHp(),
            combatRadius: this.itachiBoss.getCombatRadius(),
            dist,
            rootObject: this.itachiBoss.bossGroup,
            reparentToArena: true,
          });
        }
      }
      return best;
    }

    if (this.inRandomGateWorld) {
      const gateTarget = this.randomGates.getNearestTarget(this.playerPos, Math.max(maxRange, 28));
      if (gateTarget) {
        const m = this.randomGates.getMonsterById(gateTarget.id);
        if (m && m.alive) {
          consider({
            kind: 'random_gate_monster',
            id: m.id,
            pos: m.pos,
            yaw: m.rotY,
            nameAr: m.nameAr,
            hp: m.hp,
            maxHp: m.maxHp,
            combatRadius: m.isChampion ? 1.85 : 1.15,
            dist: gateTarget.dist,
            rootObject: m.rootObject,
            reparentToArena: true,
          });
        }
      }
      return best;
    }

    if (this.inCityConquest) {
      const cc = this.cityConquest.findDomainCandidate(this.playerPos, maxRange + 2);
      if (cc) {
        consider({
          kind: cc.kind,
          id: cc.id,
          pos: cc.pos,
          yaw: cc.yaw,
          nameAr: cc.nameAr,
          hp: cc.hp,
          maxHp: cc.maxHp,
          combatRadius: cc.kind === 'city_conquest_king' ? 1.75 : 1.1,
          dist: cc.dist,
          rootObject: cc.rootObject,
          reparentToArena: true,
        });
      }
      return best;
    }

    // Surface KIRO CITY candidates
    const enemyTarget = this.npcs.getNearestCombatTarget(this.playerPos, maxRange);
    if (enemyTarget) {
      const dist = Math.hypot(
        enemyTarget.position.x - this.playerPos.x,
        enemyTarget.position.z - this.playerPos.z,
      );
      consider({
        kind: 'enemy',
        id: enemyTarget.id,
        pos: enemyTarget.position,
        yaw: enemyTarget.yaw,
        nameAr: enemyTarget.nameAr,
        hp: enemyTarget.hp,
        maxHp: enemyTarget.maxHp,
        combatRadius: 1.05,
        dist,
        rootObject: enemyTarget.root,
        reparentToArena: true,
      });
    }

    const warCand = this.war.findClosestHostileWithId(this.playerPos, maxRange);
    if (warCand) {
      consider({
        kind: warCand.kind,
        id: warCand.id,
        pos: warCand.pos,
        yaw: warCand.yaw,
        nameAr: warCand.nameAr,
        hp: warCand.hp,
        maxHp: warCand.maxHp,
        combatRadius: warCand.kind === 'war_mob' ? 1.15 : 1.85,
        dist: warCand.dist,
        rootObject: warCand.rootObject,
        reparentToArena: true,
      });
    }

    if (this.sasukeBoss.isFightable()) {
      const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
      const dist = Math.hypot(sPos.x - this.playerPos.x, sPos.z - this.playerPos.z);
      if (dist <= maxRange + this.sasukeBoss.getCombatRadius()) {
        consider({
          kind: 'sasuke_boss',
          pos: sPos.clone(),
          yaw: this.sasukeBoss.getYaw(),
          nameAr: 'ساسكي أوتشيها · SASUKE UCHIHA',
          hp: this.sasukeBoss.getHp(),
          maxHp: this.sasukeBoss.getMaxHp(),
          combatRadius: this.sasukeBoss.getCombatRadius(),
          dist,
          rootObject: null,
          reparentToArena: false,
        });
      }
    }

    if (this.elementalBoss.isFightable()) {
      const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
      const dist = Math.hypot(ePos.x - this.playerPos.x, ePos.z - this.playerPos.z);
      if (dist <= maxRange + this.elementalBoss.getCombatRadius()) {
        consider({
          kind: 'elemental_boss',
          pos: ePos.clone(),
          yaw: this.elementalBoss.getYaw(),
          nameAr: 'وحش العناصر · ELEMENTAL BEAST',
          hp: this.elementalBoss.getHp(),
          maxHp: this.elementalBoss.getMaxHp(),
          combatRadius: this.elementalBoss.getCombatRadius(),
          dist,
          rootObject: null,
          reparentToArena: false,
        });
      }
    }

    if (this.gojoBoss.isFightable()) {
      const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
      const dist = Math.hypot(gPos.x - this.playerPos.x, gPos.z - this.playerPos.z);
      if (dist <= maxRange + this.gojoBoss.getCombatRadius()) {
        consider({
          kind: 'gojo_boss',
          pos: gPos.clone(),
          yaw: this.gojoBoss.getYaw(),
          nameAr: 'M-RANK GOJO · غوجو ساتورو',
          hp: this.gojoBoss.getHp(),
          maxHp: this.gojoBoss.getMaxHp(),
          combatRadius: this.gojoBoss.getCombatRadius(),
          dist,
          rootObject: null,
          reparentToArena: false,
        });
      }
    }

    if (this.astralTitan.isFightable(false)) {
      const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
      const dist = Math.hypot(aPos.x - this.playerPos.x, aPos.z - this.playerPos.z);
      if (dist <= maxRange + this.astralTitan.getCombatRadius()) {
        consider({
          kind: 'astral_boss',
          pos: aPos.clone(),
          yaw: this.astralTitan.yaw,
          nameAr: 'ASTRAL TITAN · العملاق النجمي',
          hp: this.astralTitan.hp,
          maxHp: this.astralTitan.maxHp,
          combatRadius: this.astralTitan.getCombatRadius(),
          dist,
          rootObject: null,
          reparentToArena: false,
        });
      }
    }

    if (this.tojiInvasion.isFightable()) {
      const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
      const dist = Math.hypot(tPos.x - this.playerPos.x, tPos.z - this.playerPos.z);
      if (dist <= maxRange + this.tojiInvasion.getCombatRadius()) {
        consider({
          kind: 'toji_boss',
          pos: tPos.clone(),
          yaw: this.tojiInvasion.yaw,
          nameAr: 'TOJI FUSHIGURO · توجي',
          hp: this.tojiInvasion.hp,
          maxHp: this.tojiInvasion.maxHp,
          combatRadius: this.tojiInvasion.getCombatRadius(),
          dist,
          rootObject: this.tojiInvasion.getBossRootObject(),
          reparentToArena: true,
        });
      }
    }

    return best;
  }

  private enterGojoVoidDomain(candidate: GojoVoidDomainTargetCandidate): void {
    const priorBounds = this.physics.getBoundsState();
    const originalParent =
      candidate.reparentToArena && candidate.rootObject ? candidate.rootObject.parent : null;

    this.gojoVoidDomainState = {
      targetKind: candidate.kind,
      targetId: candidate.id,
      targetNameAr: candidate.nameAr,
      combatRadius: candidate.combatRadius,
      playerReturnPos: this.playerPos.clone(),
      playerReturnRotY: this.playerRotY,
      cameraReturnYaw: this.cameraYaw,
      cameraReturnPitch: this.cameraPitch,
      targetReturnPos: candidate.pos.clone(),
      targetReturnYaw: candidate.yaw,
      reparentedRoot: candidate.reparentToArena ? candidate.rootObject : null,
      originalParent,
      priorBounds,
    };
    this.inGojoVoidDomain = true;

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;

    if (candidate.reparentToArena && candidate.rootObject) {
      this.gojoVoidArena.root.add(candidate.rootObject);
    }

    const playerArenaPos = new THREE.Vector3(
      GOJO_VOID_CENTER.x,
      GOJO_VOID_FLOOR_Y,
      GOJO_VOID_CENTER.z + 5.8,
    );
    const enemyArenaPos = new THREE.Vector3(
      GOJO_VOID_CENTER.x,
      GOJO_VOID_FLOOR_Y,
      GOJO_VOID_CENTER.z - 5.8,
    );

    this.physics.setBounds(
      GOJO_VOID_BOUNDS,
      GOJO_VOID_FLOOR_Y - 12,
      GOJO_VOID_FLOOR_Y,
    );
    this.atmosphere.setGojoVoidDomainMode(
      true,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );

    this.playerPos.copy(playerArenaPos);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI;
    this.cameraYaw = 0;
    this.cameraPitch = 0.2;
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    // Move strictly the single chosen entity into Gojo's separate world, keeping HP intact
    switch (candidate.kind) {
      case 'boss':
        this.firstGuardian.setDomainOverride(this.gojoDomainOverride);
        this.firstGuardian.position.copy(enemyArenaPos);
        this.firstGuardian.rotationY = 0;
        this.firstGuardian.root.position.copy(enemyArenaPos);
        this.firstGuardian.root.rotation.y = 0;
        break;
      case 'giant': {
        if (candidate.id) {
          this.giantInvasion.setDomainLockedGiantId(candidate.id, this.gojoDomainOverride);
          const g = this.giantInvasion.getGiantById(candidate.id);
          if (g) {
            g.position.copy(enemyArenaPos);
            g.yaw = 0;
            g.rig.root.position.copy(enemyArenaPos);
            g.rig.root.rotation.y = 0;
          }
        }
        break;
      }
      case 'darkness_boss':
        this.darknessKing.setDomainOverride(this.gojoDomainOverride);
        this.darknessKing.position.copy(enemyArenaPos);
        this.darknessKing.yaw = 0;
        this.darknessKing.group.position.copy(enemyArenaPos);
        this.darknessKing.group.rotation.y = 0;
        break;
      case 'darkness_minion': {
        if (candidate.id) {
          this.darknessKing.setDomainLockedMinionId(candidate.id);
          const m = this.darknessKing.getMinionById(candidate.id);
          if (m) {
            m.position.copy(enemyArenaPos);
            m.yaw = 0;
            m.rig.root.position.copy(enemyArenaPos);
            m.rig.root.rotation.y = 0;
          }
        }
        break;
      }
      case 'sasuke_boss':
        this.sasukeBoss.setDomainOverride(this.gojoDomainOverride);
        this.sasukeBoss.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'elemental_boss':
        this.elementalBoss.setDomainOverride(this.gojoDomainOverride);
        this.elementalBoss.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'gojo_boss':
        this.gojoBoss.setDomainOverride(this.gojoDomainOverride);
        this.gojoBoss.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'astral_boss':
        this.astralTitan.setDomainOverride(this.gojoDomainOverride);
        this.astralTitan.position.copy(enemyArenaPos);
        this.astralTitan.yaw = 0;
        this.astralTitan.root.position.copy(enemyArenaPos);
        this.astralTitan.root.rotation.y = 0;
        break;
      case 'ragna_boss':
        this.ragnaBoss.setDomainOverride(this.gojoDomainOverride);
        this.ragnaBoss.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'muzan_boss':
        this.muzanGuard.setDomainOverride(this.gojoDomainOverride);
        this.muzanGuard.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'kplus_boss':
        this.kPlusGateArena.setDomainOverride(this.gojoDomainOverride);
        this.kPlusGateArena.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'itachi_boss':
        this.itachiBoss.setDomainOverride(this.gojoDomainOverride);
        this.itachiBoss.setCombatPoseForDomain(enemyArenaPos, 0);
        break;
      case 'toji_boss':
        this.tojiInvasion.setDomainOverride(this.gojoDomainOverride);
        this.tojiInvasion.position.copy(enemyArenaPos);
        this.tojiInvasion.yaw = 0;
        this.tojiInvasion.getBossRootObject().position.copy(enemyArenaPos);
        this.tojiInvasion.getBossRootObject().rotation.y = 0;
        break;
      case 'enemy': {
        if (candidate.id) {
          this.npcs.setDomainLockedEnemyId(candidate.id);
          const e = this.npcs.enemies.find((u) => u.id === candidate.id);
          if (e) {
            e.position.copy(enemyArenaPos);
            e.yaw = 0;
            e.root.position.copy(enemyArenaPos);
            e.root.rotation.y = 0;
            e.root.visible = true;
            if (e.state === 'patrol') e.state = 'chase';
          }
        }
        break;
      }
      case 'war_mob':
      case 'war_boss':
      case 'war_commander': {
        if (candidate.id) {
          this.war.setDomainLockedTarget({ kind: candidate.kind, id: candidate.id }, this.gojoDomainOverride);
          const snap = this.war.getDomainTargetSnapshot(candidate.kind, candidate.id);
          if (snap) {
            snap.pos.copy(enemyArenaPos);
            snap.rootObject.position.copy(enemyArenaPos);
            snap.rootObject.rotation.y = 0;
          }
        }
        break;
      }
      case 'random_gate_monster': {
        if (candidate.id) {
          this.randomGates.setDomainLockedMonsterId(candidate.id, this.gojoDomainOverride);
          const m = this.randomGates.getMonsterById(candidate.id);
          if (m) {
            m.pos.copy(enemyArenaPos);
            m.rootObject.position.copy(enemyArenaPos);
            m.rootObject.rotation.y = 0;
          }
        }
        break;
      }
      case 'city_conquest_king':
      case 'city_conquest_unit': {
        this.cityConquest.setDomainLockedTarget({ kind: candidate.kind, id: candidate.id });
        const snap = this.cityConquest.getDomainTargetSnapshot(candidate.kind, candidate.id);
        if (snap) {
          snap.pos.copy(enemyArenaPos);
          snap.rootObject.position.copy(enemyArenaPos);
          snap.rootObject.rotation.y = 0;
        }
        break;
      }
    }

    this.gojoVoidArena.triggerCastPulse();
    this.gojoVoidArena.update(0.016, this.clock.elapsedTime, this.playerPos);
    this.syncZoneVisibility(true);
    this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, true);

    const dist = Math.max(4.4, this.cameraDistance);
    this.effectiveCamDistance = dist;
    this.currentCamPos.set(
      this.playerPos.x,
      this.playerPos.y + 1.85 + Math.sin(this.cameraPitch) * dist,
      this.playerPos.z + Math.cos(this.cameraPitch) * dist,
    );
    this.currentLookAt.set(
      enemyArenaPos.x,
      enemyArenaPos.y + 1.65,
      enemyArenaPos.z,
    );
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  public exitGojoVoidDomain(
    reason: 'expired' | 'target_defeated' | 'player_defeated' | 'teleport',
  ): void {
    if (!this.inGojoVoidDomain || !this.gojoVoidDomainState) return;
    const state = this.gojoVoidDomainState;
    this.inGojoVoidDomain = false;
    this.gojoVoidDomainState = null;

    this.playerInfinityActiveTimer = 0;
    this.playerInfinityPulseAccum = 0;
    this.character.setPlayerInfinityActive(false);

    this.audio.stopGojoInfinityAudio();
    if (reason === 'player_defeated' || reason === 'teleport') {
      this.unlimitedVoidOverlayTimer = 0;
      this.unlimitedVoidOverlayState = null;
      this.playerVoidOverlayDelayTimer = 0;
      this.pendingPlayerVoidOverlayState = null;
      if (this.gojoInfinityCineSource === 'player') {
        this.gojoInfinityCineTimer = 0;
        this.gojoInfinityCineReturnTimer = 0;
      }
    }

    // Reparent mesh back to its original parent BEFORE clearing overrides
    if (state.reparentedRoot && state.originalParent) {
      state.originalParent.add(state.reparentedRoot);
    }

    // Restore target position, orientation, and clear domain lock while keeping exact HP & combat state
    switch (state.targetKind) {
      case 'boss':
        this.firstGuardian.setDomainOverride(null);
        this.firstGuardian.position.copy(state.targetReturnPos);
        this.firstGuardian.rotationY = state.targetReturnYaw;
        this.firstGuardian.root.position.copy(state.targetReturnPos);
        this.firstGuardian.root.rotation.y = state.targetReturnYaw;
        break;
      case 'giant': {
        if (state.targetId) {
          const g = this.giantInvasion.getGiantById(state.targetId);
          if (g) {
            g.position.copy(state.targetReturnPos);
            g.yaw = state.targetReturnYaw;
            g.rig.root.position.copy(state.targetReturnPos);
            g.rig.root.rotation.y = state.targetReturnYaw;
          }
        }
        this.giantInvasion.setDomainLockedGiantId(null, null);
        break;
      }
      case 'darkness_boss':
        this.darknessKing.setDomainOverride(null);
        this.darknessKing.position.copy(state.targetReturnPos);
        this.darknessKing.yaw = state.targetReturnYaw;
        this.darknessKing.group.position.copy(state.targetReturnPos);
        this.darknessKing.group.rotation.y = state.targetReturnYaw;
        break;
      case 'darkness_minion': {
        if (state.targetId) {
          const m = this.darknessKing.getMinionById(state.targetId);
          if (m) {
            m.position.copy(state.targetReturnPos);
            m.yaw = state.targetReturnYaw;
            m.rig.root.position.copy(state.targetReturnPos);
            m.rig.root.rotation.y = state.targetReturnYaw;
          }
        }
        this.darknessKing.setDomainLockedMinionId(null);
        break;
      }
      case 'sasuke_boss':
        this.sasukeBoss.setDomainOverride(null);
        this.sasukeBoss.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'elemental_boss':
        this.elementalBoss.setDomainOverride(null);
        this.elementalBoss.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'gojo_boss':
        this.gojoBoss.setDomainOverride(null);
        this.gojoBoss.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'astral_boss':
        this.astralTitan.setDomainOverride(null);
        this.astralTitan.position.copy(state.targetReturnPos);
        this.astralTitan.yaw = state.targetReturnYaw;
        this.astralTitan.root.position.copy(state.targetReturnPos);
        this.astralTitan.root.rotation.y = state.targetReturnYaw;
        break;
      case 'ragna_boss':
        this.ragnaBoss.setDomainOverride(null);
        this.ragnaBoss.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'muzan_boss':
        this.muzanGuard.setDomainOverride(null);
        this.muzanGuard.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'kplus_boss':
        this.kPlusGateArena.setDomainOverride(null);
        this.kPlusGateArena.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'itachi_boss':
        this.itachiBoss.setDomainOverride(null);
        this.itachiBoss.setCombatPoseForDomain(state.targetReturnPos, state.targetReturnYaw);
        break;
      case 'toji_boss':
        this.tojiInvasion.setDomainOverride(null);
        this.tojiInvasion.position.copy(state.targetReturnPos);
        this.tojiInvasion.yaw = state.targetReturnYaw;
        this.tojiInvasion.getBossRootObject().position.copy(state.targetReturnPos);
        this.tojiInvasion.getBossRootObject().rotation.y = state.targetReturnYaw;
        break;
      case 'enemy': {
        if (state.targetId) {
          const e = this.npcs.enemies.find((u) => u.id === state.targetId);
          if (e) {
            e.position.copy(state.targetReturnPos);
            e.yaw = state.targetReturnYaw;
            e.root.position.copy(state.targetReturnPos);
            e.root.rotation.y = state.targetReturnYaw;
          }
        }
        this.npcs.setDomainLockedEnemyId(null);
        break;
      }
      case 'war_mob':
      case 'war_boss':
      case 'war_commander': {
        if (state.targetId) {
          const snap = this.war.getDomainTargetSnapshot(state.targetKind, state.targetId);
          if (snap) {
            snap.pos.copy(state.targetReturnPos);
            snap.rootObject.position.copy(state.targetReturnPos);
            snap.rootObject.rotation.y = state.targetReturnYaw;
          }
        }
        this.war.setDomainLockedTarget(null, null);
        break;
      }
      case 'random_gate_monster': {
        if (state.targetId) {
          const m = this.randomGates.getMonsterById(state.targetId);
          if (m) {
            m.pos.copy(state.targetReturnPos);
            m.rootObject.position.copy(state.targetReturnPos);
            m.rootObject.rotation.y = state.targetReturnYaw;
          }
        }
        this.randomGates.setDomainLockedMonsterId(null, null);
        break;
      }
      case 'city_conquest_king':
      case 'city_conquest_unit': {
        const snap = this.cityConquest.getDomainTargetSnapshot(state.targetKind, state.targetId);
        if (snap) {
          snap.pos.copy(state.targetReturnPos);
          snap.rootObject.position.copy(state.targetReturnPos);
          snap.rootObject.rotation.y = state.targetReturnYaw;
        }
        this.cityConquest.setDomainLockedTarget(null);
        break;
      }
    }

    this.physics.setBounds(
      state.priorBounds.bounds,
      state.priorBounds.minCameraY,
      state.priorBounds.floorDefaultY,
    );
    this.atmosphere.setGojoVoidDomainMode(
      false,
      this.rawCityLife.getDerivedTimeOfDay(),
      this.scene,
      this.renderer,
      this.materials,
      this.settings.shadowsEnabled,
      this.isSoftwareGl,
    );
    this.restoreCurrentAtmosphere();

    this.character.resetCombatPose();
    this.dodgeTimer = 0;
    this.comboTargetPos = null;
    this.comboJumpTriggered = false;
    this.comboCamBlend = 0;
    this.animeComboTarget = null;
    this.animeCamBlend = 0;
    this.animeStrikeCount = 0;
    this.executionTarget = null;
    this.thunderTarget = null;
    this.brooksComboTarget = null;
    this.brooksJumpTriggered = false;
    this.brooksCamBlend = 0;

    if (reason !== 'teleport') {
      this.playerPos.copy(state.playerReturnPos);
      this.playerVel.set(0, 0, 0);
      this.playerRotY = state.playerReturnRotY;
      this.cameraYaw = state.cameraReturnYaw;
      this.cameraPitch = state.cameraReturnPitch;
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;

      const returnDist = Math.max(3.8, this.cameraDistance);
      this.effectiveCamDistance = returnDist;
      const cosP = Math.cos(this.cameraPitch);
      this.currentCamPos.set(
        this.playerPos.x + Math.sin(this.cameraYaw) * cosP * returnDist,
        this.playerPos.y + 1.74 + Math.sin(this.cameraPitch) * returnDist,
        this.playerPos.z + Math.cos(this.cameraYaw) * cosP * returnDist,
      );
      this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);

      const inArenaNow =
        this.inBossArena ||
        this.inSecondBossWorld ||
        this.inAstralDimension ||
        this.inRagnaArena ||
        this.inMuzanTunnel ||
        this.inKPlusGateArena ||
        this.inItachiArena;
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, inArenaNow);
    }

    this.syncZoneVisibility(true);

    if (reason === 'expired') {
      this.callbacks.onToast(
        'انتهت مدة UNLIMITED VOID (30ث) · عاد القتال إلى العالم الأصلي',
      );
    } else if (reason === 'target_defeated') {
      this.callbacks.onToast(
        `تم القضاء على ${state.targetNameAr} داخل UNLIMITED VOID · تمت عودتك إلى العالم الأصلي`,
      );
    }
    this.emitHud();
  }

  private getGojoVoidTargetWorldPos(): THREE.Vector3 | null {
    const state = this.gojoVoidDomainState;
    if (!state) return null;
    switch (state.targetKind) {
      case 'boss':
        return this.firstGuardian.status !== 'defeated' ? this.firstGuardian.position : null;
      case 'giant': {
        if (!state.targetId) return null;
        const g = this.giantInvasion.getGiantById(state.targetId);
        return g && g.status !== 'defeated' && g.status !== 'hidden' ? g.position : null;
      }
      case 'darkness_boss':
        return this.darknessKing.status === 'fighting' ? this.darknessKing.position : null;
      case 'darkness_minion': {
        if (!state.targetId) return null;
        const m = this.darknessKing.getMinionById(state.targetId);
        return m && m.alive ? m.position : null;
      }
      case 'sasuke_boss':
        return this.sasukeBoss.isFightable() ? this.sasukeBoss.getCombatPosition(_sasukePosTmp) : null;
      case 'elemental_boss':
        return this.elementalBoss.isFightable() ? this.elementalBoss.getCombatPosition(_elementalPosTmp) : null;
      case 'gojo_boss':
        return this.gojoBoss.isFightable() ? this.gojoBoss.getCombatPosition(_gojoPosTmp) : null;
      case 'astral_boss':
        return this.astralTitan.isFightable(this.inAstralDimension)
          ? this.astralTitan.getCombatPosition(_astralPosTmp)
          : null;
      case 'ragna_boss':
        return this.ragnaBoss.isFightable(true) ? this.ragnaBoss.getCombatPosition(_ragnaPosTmp) : null;
      case 'muzan_boss':
        return this.muzanGuard.isFightable() ? this.muzanGuard.getCombatPosition(_muzanPosTmp) : null;
      case 'kplus_boss':
        return this.kPlusGateArena.isFightable() ? this.kPlusGateArena.getCombatPosition(_kPlusPosTmp) : null;
      case 'itachi_boss':
        return this.itachiBoss.isFightable(true) ? this.itachiBoss.getCombatPosition(_itachiPosTmp) : null;
      case 'toji_boss':
        return this.tojiInvasion.isFightable() ? this.tojiInvasion.getCombatPosition(_tojiPosTmp) : null;
      case 'enemy': {
        if (!state.targetId) return null;
        const e = this.npcs.enemies.find((u) => u.id === state.targetId && u.state !== 'defeated');
        return e ? e.position : null;
      }
      case 'war_mob':
      case 'war_boss':
      case 'war_commander': {
        if (!state.targetId) return null;
        const snap = this.war.getDomainTargetSnapshot(state.targetKind, state.targetId);
        return snap && snap.alive ? snap.pos : null;
      }
      case 'random_gate_monster': {
        if (!state.targetId) return null;
        const m = this.randomGates.getMonsterById(state.targetId);
        return m && m.alive ? m.pos : null;
      }
      case 'city_conquest_king':
      case 'city_conquest_unit': {
        const snap = this.cityConquest.getDomainTargetSnapshot(state.targetKind, state.targetId);
        return snap && snap.alive ? snap.pos : null;
      }
    }
  }

  private isGojoVoidDomainTargetAlive(): boolean {
    const state = this.gojoVoidDomainState;
    if (!state) return false;
    switch (state.targetKind) {
      case 'boss':
        return this.firstGuardian.status !== 'defeated' && this.firstGuardian.hp > 0;
      case 'giant': {
        if (!state.targetId) return false;
        const g = this.giantInvasion.getGiantById(state.targetId);
        return Boolean(g && g.status !== 'defeated' && g.status !== 'hidden' && g.hp > 0);
      }
      case 'darkness_boss':
        return this.darknessKing.status !== 'defeated' && this.darknessKing.hp > 0;
      case 'darkness_minion': {
        if (!state.targetId) return false;
        const m = this.darknessKing.getMinionById(state.targetId);
        return Boolean(m && m.alive && m.hp > 0);
      }
      case 'sasuke_boss':
        return this.sasukeBoss.isFightable();
      case 'elemental_boss':
        return this.elementalBoss.isFightable();
      case 'gojo_boss':
        return this.gojoBoss.isFightable();
      case 'astral_boss':
        return this.astralTitan.isFightable(this.inAstralDimension);
      case 'ragna_boss':
        return this.ragnaBoss.isFightable(true);
      case 'muzan_boss':
        return this.muzanGuard.isFightable();
      case 'kplus_boss':
        return this.kPlusGateArena.isFightable();
      case 'itachi_boss':
        return this.itachiBoss.isFightable(true);
      case 'toji_boss':
        return this.tojiInvasion.isFightable();
      case 'enemy': {
        if (!state.targetId) return false;
        const e = this.npcs.enemies.find((u) => u.id === state.targetId);
        return Boolean(e && e.state !== 'defeated' && e.hp > 0);
      }
      case 'war_mob':
      case 'war_boss':
      case 'war_commander': {
        if (!state.targetId) return false;
        const snap = this.war.getDomainTargetSnapshot(state.targetKind, state.targetId);
        return Boolean(snap && snap.alive && snap.hp > 0);
      }
      case 'random_gate_monster': {
        if (!state.targetId) return false;
        const m = this.randomGates.getMonsterById(state.targetId);
        return Boolean(m && m.alive && m.hp > 0);
      }
      case 'city_conquest_king':
      case 'city_conquest_unit': {
        const snap = this.cityConquest.getDomainTargetSnapshot(state.targetKind, state.targetId);
        return Boolean(snap && snap.alive && snap.hp > 0);
      }
    }
  }

  private getGojoVoidDomainCombatTarget(): {
    kind: 'boss' | 'giant' | 'darkness_boss' | 'darkness_minion' | 'sasuke_boss' | 'elemental_boss' | 'gojo_boss' | 'astral_boss' | 'ragna_boss' | 'muzan_boss' | 'kplus_boss' | 'itachi_boss' | 'toji_boss' | 'enemy' | 'war_enemy' | 'random_gate_monster' | 'city_conquest_king' | 'city_conquest_unit' | 'dummy' | 'evolution_guardian';
    id?: string;
    pos: THREE.Vector3;
    dist: number;
  } | null {
    const state = this.gojoVoidDomainState;
    const pos = this.getGojoVoidTargetWorldPos();
    if (!state || !pos) return null;
    const dist = Math.hypot(pos.x - this.playerPos.x, pos.z - this.playerPos.z);
    const mappedKind =
      state.targetKind === 'war_mob' ||
      state.targetKind === 'war_boss' ||
      state.targetKind === 'war_commander'
        ? 'war_enemy'
        : state.targetKind;
    return {
      kind: mappedKind,
      id: state.targetId,
      pos: pos.clone(),
      dist,
    };
  }

  private updateGojoVoidDomainTarget(delta: number, elapsed: number, rescueActive: boolean): void {
    const state = this.gojoVoidDomainState;
    if (!state) return;
    const playerAlive = this.mode === 'playing' && this.hp > 0 && !rescueActive;
    const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
    const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
    const sRankTarget = this.shadows.getSRankCombatTarget();

    switch (state.targetKind) {
      case 'boss':
        this.firstGuardian.update(delta, elapsed, this.playerPos, this.bossArena, this.bossCallbacks, {
          sRankTarget,
          playerProtectedByRescue: rescueActive,
        });
        break;
      case 'giant':
        if (state.targetId) {
          this.giantInvasion.updateSingleDomainGiant(
            state.targetId,
            delta,
            elapsed,
            this.playerPos,
            this.bossArena,
            this.giantCallbacks,
            this.gojoDomainOverride,
          );
        }
        break;
      case 'darkness_boss':
        this.darknessKing.update(
          delta,
          elapsed,
          this.playerPos,
          this.secondBossGate,
          this.darknessCallbacks,
          {
            sRankTarget: sRankTarget ? { position: sRankTarget.pos, alive: true } : null,
            playerProtectedByRescue: rescueActive,
          },
        );
        break;
      case 'darkness_minion':
        if (state.targetId) {
          this.darknessKing.updateSingleDomainMinion(
            state.targetId,
            delta,
            elapsed,
            this.playerPos,
            this.darknessCallbacks,
            rescueActive,
            this.gojoDomainOverride,
          );
        }
        break;
      case 'sasuke_boss':
        this.sasukeBoss.update(delta, this.playerPos, playerAlive, firstShadowPos, this.sasukeCallbacks);
        break;
      case 'elemental_boss':
        this.elementalBoss.update(delta, this.playerPos, playerAlive, firstShadowPos, this.elementalCallbacks);
        break;
      case 'gojo_boss':
        this.gojoBoss.update(delta, this.playerPos, playerAlive, firstShadowPos, this.gojoCallbacks);
        break;
      case 'astral_boss':
        this.astralTitan.update(
          delta,
          this.playerPos,
          playerAlive,
          firstShadowPos,
          this.inAstralDimension,
          {
            onDamagePlayer: (amount, knockDir, knockForce, labelAr) => {
              if (this.dodgeTimer > 0) return;
              this.playerVel.x += knockDir.x * knockForce;
              this.playerVel.z += knockDir.z * knockForce;
              this.applyPlayerDamage(amount, labelAr);
            },
            onScreenShake: (intensity) => {
              this.cameraShake = Math.max(this.cameraShake, intensity * 0.42);
            },
            onImpactFrame: (labelAr) => {
              this.triggerImpactFrame('astral-eye', labelAr, 0.24);
            },
            onPortalPullComplete: () => {},
            onPortalSurge: (amt) => this.astralPortalArena.triggerPortalSurge(amt),
            onBossSwingSfx: () => {},
            onBossSlamSfx: () => {
              this.audio.playExplosionImpact(1.05);
              this.audio.playBossSlam();
            },
            onBossBurstSfx: () => this.audio.playBossAdaptiveFlare(),
          },
        );
        break;
      case 'ragna_boss':
        this.ragnaBoss.update(delta, this.playerPos, playerAlive, firstShadowPos, this.ragnaCallbacks);
        break;
      case 'muzan_boss':
        this.muzanGuard.update(delta, this.playerPos, playerAlive, firstShadowPos, this.muzanCallbacks);
        break;
      case 'kplus_boss':
        this.kPlusGateArena.update(delta, this.playerPos, playerAlive, firstShadowPos, this.kPlusCallbacks);
        break;
      case 'itachi_boss':
        this.inItachiBossUpdate = true;
        try {
          this.itachiBoss.update(delta, true, this.playerPos, playerAlive, this.maxHp, this.itachiCallbacks);
        } finally {
          this.inItachiBossUpdate = false;
        }
        if (this.pendingItachiDeathRespawn) {
          this.pendingItachiDeathRespawn = false;
          this.completeItachiDeathRespawn();
        }
        break;
      case 'toji_boss': {
        _tojiShadowsScratch.length = 0;
        const activeList = this.shadows.getActiveShadowTargetPositions();
        for (let i = 0; i < activeList.length; i++) {
          const st = activeList[i];
          _tojiShadowsScratch.push({
            id: st.id,
            x: st.pos.x,
            y: st.pos.y,
            z: st.pos.z,
            isBasePost: false,
          });
        }
        this.tojiInvasion.update({
          dt: this.mode === 'playing' ? delta : 0,
          elapsed,
          inSurfaceCity: false,
          playerPos: this.playerPos,
          playerAlive,
          physics: this.physics,
          combatVfx: this.combatVfx,
          soldiers: [],
          shadows: _tojiShadowsScratch,
          buildings: [],
          onDamagePlayer: (amount, knockPos) => {
            if (this.dodgeTimer > 0) return;
            const kdx = this.playerPos.x - knockPos.x;
            const kdz = this.playerPos.z - knockPos.z;
            const kLen = Math.max(0.1, Math.hypot(kdx, kdz));
            this.playerVel.x += (kdx / kLen) * 6.5;
            this.playerVel.z += (kdz / kLen) * 6.5;
            this.applyPlayerDamage(amount, 'ضربة TOJI الخاطفة!');
          },
          onDamageSoldier: () => {},
          onDamageShadow: (shadowId, amount) => {
            this.shadows.applyDamageToActiveShadow(shadowId, amount, this.combatVfx);
          },
          onDamageBuilding: () => {},
          onSpecialCue: (phase) => {
            if (phase === 'windup') {
              this.audio.playSkillCharge(1.1);
              this.cameraShake = Math.max(this.cameraShake, 0.25);
            } else if (phase === 'slash') {
              this.audio.playGuardianExecutionDash();
              this.cameraShake = Math.max(this.cameraShake, 0.22);
            } else {
              this.audio.playMissileExplosion(true);
              this.audio.playBossSlam();
              this.cameraShake = Math.max(this.cameraShake, 0.72);
            }
          },
          onWallBreached: () => {},
          onEscalated: () => {},
          onDefeated: () => this.handleTojiInvasionDefeated(),
        });
        break;
      }
      case 'enemy':
        if (state.targetId) {
          this.npcs.updateSingleDomainEnemy(
            state.targetId,
            delta,
            elapsed,
            this.playerPos,
            this.gojoDomainOverride,
            (dmg, reasonAr) => this.applyPlayerDamage(dmg, reasonAr),
          );
        }
        break;
      case 'war_mob':
      case 'war_boss':
      case 'war_commander':
        if (state.targetId) {
          this.war.updateSingleDomainTarget(
            state.targetKind,
            state.targetId,
            delta,
            this.playerPos,
            this.getWarCallbacks(),
            this.gojoDomainOverride,
          );
        }
        break;
      case 'random_gate_monster':
        if (state.targetId) {
          this.randomGates.updateSingleDomainMonster(
            state.targetId,
            delta,
            this.playerPos,
            this.getRandomGateCallbacks(),
            this.gojoDomainOverride,
          );
        }
        break;
      case 'city_conquest_king':
      case 'city_conquest_unit':
        this.cityConquest.updateSingleDomainTarget(
          state.targetKind,
          state.targetId,
          delta,
          elapsed,
          this.cityConquestCallbacks,
          this.gojoDomainOverride,
        );
        break;
    }
  }

  private applyGojoVoidDomainTargetHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isHeavy: boolean,
    labelAr: string,
    bypassReductions: boolean,
    fxKind: 'normal' | 'combo' | 'special',
    sparkHex = 0x38bdf8,
    spawnSparks = true,
  ): { hitApplied: boolean; hitPos: THREE.Vector3 | null; blocked?: boolean } {
    const state = this.gojoVoidDomainState;
    if (!state) return { hitApplied: false, hitPos: null };

    let hitApplied = false;
    let hitPos: THREE.Vector3 | null = null;
    let blocked = false;

    switch (state.targetKind) {
      case 'boss': {
        if (this.firstGuardian.status === 'fighting') {
          const res = this.firstGuardian.applyHit(
            rawDamage,
            attackerPos,
            isHeavy,
            this.bossArena,
            this.bossCallbacks,
            () => this.startBossDefeatCinematic(),
            fxKind === 'combo' ? 'other' : 'other',
            bypassReductions,
          );
          if (res.hitApplied) {
            hitApplied = true;
            if (res.blocked) blocked = true;
            hitPos = this.firstGuardian.position;
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, sparkHex);
            this.emitProjectedDamage(
              hitPos,
              res.finalDamage,
              res.blocked ? 'صدّ الحارس!' : labelAr,
              fxKind,
            );
          }
        }
        break;
      }
      case 'giant': {
        if (state.targetId) {
          const g = this.giantInvasion.getGiantById(state.targetId);
          if (g && g.status !== 'defeated' && g.status !== 'hidden') {
            const res = this.giantInvasion.applyHit(
              g.id,
              rawDamage,
              attackerPos,
              isHeavy,
              this.bossArena,
              this.giantCallbacks,
            );
            if (res.appliedDamage > 0) {
              hitApplied = true;
              hitPos = g.position;
              if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, sparkHex);
              this.emitProjectedDamage(hitPos, res.appliedDamage, labelAr, fxKind);
            }
          }
        }
        break;
      }
      case 'darkness_boss': {
        if (this.darknessKing.status === 'fighting') {
          const res = this.darknessKing.applyHit(
            rawDamage,
            attackerPos,
            isHeavy,
            this.darknessCallbacks,
            fxKind === 'combo' ? 's-rank-shadow' : 'player',
            bypassReductions,
          );
          if (res.hitApplied) {
            hitApplied = true;
            hitPos = this.darknessKing.position;
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xd946ef);
            this.emitProjectedDamage(hitPos, res.finalDamage, labelAr, fxKind);
          }
        }
        break;
      }
      case 'darkness_minion': {
        if (state.targetId) {
          const m = this.darknessKing.getMinionById(state.targetId);
          if (m && m.alive) {
            const res = this.darknessKing.applyMinionHit(
              m.id,
              rawDamage,
              attackerPos,
              isHeavy && bypassReductions,
            );
            if (res.hitApplied) {
              hitApplied = true;
              hitPos = m.position;
              if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xd946ef);
              this.emitProjectedDamage(hitPos, res.finalDamage, labelAr, fxKind);
            }
          }
        }
        break;
      }
      case 'sasuke_boss': {
        if (this.sasukeBoss.isFightable()) {
          const applied = this.sasukeBoss.applyHit(rawDamage, attackerPos, this.sasukeCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xdc2626);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'elemental_boss': {
        if (this.elementalBoss.isFightable()) {
          const applied = this.elementalBoss.applyHit(rawDamage, attackerPos, this.elementalCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.elementalBoss.getCombatPosition(_elementalPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0x22d3ee);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'gojo_boss': {
        if (this.gojoBoss.isFightable()) {
          const applied = this.gojoBoss.applyHit(rawDamage, attackerPos, this.gojoCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.gojoBoss.getCombatPosition(_gojoPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0x38bdf8);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'astral_boss': {
        if (this.astralTitan.isFightable(this.inAstralDimension)) {
          const res = this.astralTitan.applyHit(rawDamage, attackerPos, this.astralHitCallbacks);
          if (res.appliedDamage > 0) {
            hitApplied = true;
            hitPos = this.astralTitan.getCombatPosition(_astralPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xa855f7);
            this.emitProjectedDamage(hitPos, res.appliedDamage, labelAr, fxKind);
          }
        }
        break;
      }
      case 'ragna_boss': {
        if (this.ragnaBoss.isFightable(true)) {
          const applied = this.ragnaBoss.applyHit(rawDamage, attackerPos, this.ragnaCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xf43f5e);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'muzan_boss': {
        if (this.muzanGuard.isFightable()) {
          const applied = this.muzanGuard.applyHit(rawDamage, attackerPos, this.muzanCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.muzanGuard.getCombatPosition(_muzanPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xe11d48);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'kplus_boss': {
        if (this.kPlusGateArena.isFightable()) {
          const applied = this.kPlusGateArena.applyHit(rawDamage, attackerPos, this.kPlusCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xf43f5e);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'itachi_boss': {
        if (this.itachiBoss.isFightable(true)) {
          const applied = this.itachiBoss.applyHit(rawDamage, attackerPos, this.itachiCallbacks);
          if (applied > 0) {
            hitApplied = true;
            hitPos = this.itachiBoss.getCombatPosition(_itachiPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xdc2626);
            this.emitProjectedDamage(hitPos, applied, labelAr, fxKind);
          }
        }
        break;
      }
      case 'toji_boss': {
        if (this.tojiInvasion.isFightable()) {
          const res = this.tojiInvasion.applyHit(
            rawDamage,
            attackerPos,
            this.combatVfx,
            () => this.handleTojiInvasionDefeated(),
          );
          if (res.hitApplied) {
            hitApplied = true;
            hitPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp).clone();
            if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xe11d48);
            this.emitProjectedDamage(hitPos, res.finalDamage, labelAr, fxKind);
          }
        }
        break;
      }
      case 'enemy': {
        if (state.targetId) {
          const enemy = this.npcs.enemies.find(
            (u) => u.id === state.targetId && u.state !== 'defeated',
          );
          if (enemy) {
            const res = this.npcs.applyEnemyHit(
              enemy,
              rawDamage,
              attackerPos,
              isHeavy,
              (defeatedEnemy) => this.handleEnemyDefeatedReward(defeatedEnemy),
              (pos) => this.combatVfx.spawnDefeatPuff(pos),
            );
            if (res.hitApplied) {
              hitApplied = true;
              if (res.blocked) blocked = true;
              hitPos = enemy.position;
              if (spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, sparkHex);
              this.emitProjectedDamage(
                hitPos,
                res.finalDamage,
                res.blocked ? 'صدّ!' : labelAr,
                fxKind,
              );
            }
          }
        }
        break;
      }
      case 'war_mob':
      case 'war_boss':
      case 'war_commander': {
        if (state.targetId) {
          const res = this.war.applyDomainTargetHit(
            state.targetKind,
            state.targetId,
            rawDamage,
            attackerPos,
            isHeavy,
            labelAr,
            this.getWarCallbacks(),
            this.gojoDomainOverride,
          );
          if (res.hitApplied) {
            hitApplied = true;
            hitPos = res.hitPos;
          }
        }
        break;
      }
      case 'random_gate_monster': {
        if (state.targetId) {
          const res = this.randomGates.applyDomainMonsterHit(
            state.targetId,
            rawDamage,
            attackerPos,
            isHeavy,
            labelAr,
            this.getRandomGateCallbacks(),
            this.gojoDomainOverride,
          );
          if (res.appliedDamage > 0) {
            hitApplied = true;
            const m = this.randomGates.getMonsterById(state.targetId);
            hitPos = m ? m.pos : this.playerPos;
          }
        }
        break;
      }
      case 'city_conquest_king':
      case 'city_conquest_unit': {
        const res = this.cityConquest.applyDomainTargetHit(
          state.targetKind,
          state.targetId,
          rawDamage,
          labelAr,
          this.cityConquestCallbacks,
        );
        if (res.hitApplied) {
          hitApplied = true;
          hitPos = res.hitPos;
          if (hitPos && spawnSparks) this.combatVfx.spawnHitSparks(hitPos, fxKind, 0xfbbf24);
        }
        break;
      }
    }

    if (this.inGojoVoidDomain && !this.isGojoVoidDomainTargetAlive()) {
      this.exitGojoVoidDomain('target_defeated');
    }

    return { hitApplied, hitPos, blocked };
  }

  public triggerSpecialAbility(): void {
    if (
      this.mode !== 'playing' ||
      this.bossDefeatCinematicTimer > 0 ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    if (this.shadows.isFoundingSummonCinematicActive()) return;
    if (
      this.inBossArena &&
      (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked())
    ) {
      return;
    }
    if (this.inSecondBossWorld && this.darknessKing.isIntroActive()) {
      return;
    }
    if (this.character.getGuardianComboState().active || this.character.getGuardianThunderState().active) {
      return;
    }
    const sword = this.getEquippedSword();
    if (!sword || !sword.specialAbility) return;
    if (this.abilityCooldownRemaining > 0.05) return;

    const ability = sword.specialAbility;
    const started = this.character.triggerSpecialAttack(ability.id);
    if (started) {
      this.markActiveGameplayInput();
      this.consumeEnergy(22);
      const reducedCd = Number((ability.cooldownSec * this.getCitadelCooldownMultiplier()).toFixed(1));
      this.abilityCooldownTotal = reducedCd;
      this.abilityCooldownRemaining = reducedCd;
      this.audio.resume();

      const swordScale = this.getEquippedSwordAudioScale();

      if (ability.id === 'brooks-fire-combo') {
        const bestTarget = this.findCombatTarget(18.0);
        this.brooksComboTarget = bestTarget ? { kind: bestTarget.kind, id: bestTarget.id } : null;
        this.brooksJumpTriggered = false;
        this.playerVel.x = 0;
        this.playerVel.z = 0;
        if (bestTarget) {
          this.playerRotY = Math.atan2(
            bestTarget.pos.x - this.playerPos.x,
            bestTarget.pos.z - this.playerPos.z,
          );
        }
        this.audio.playSkillCharge(1.05);
        this.audio.playSpecialAbility('brooks-fire-combo');
      } else if (ability.id === 'guardian-execution') {
        const bestTarget = this.findCombatTarget(20.0);
        this.executionTarget = bestTarget ? { kind: bestTarget.kind, id: bestTarget.id } : null;
        this.executionDashSfxPlayed = false;
        this.executionDashTrailTimer = 0;
        if (bestTarget) {
          this.playerRotY = Math.atan2(
            bestTarget.pos.x - this.playerPos.x,
            bestTarget.pos.z - this.playerPos.z,
          );
        }
        this.audio.playSkillCharge(1.15);
        this.audio.playGuardianExecutionPrep();
        this.combatVfx.spawnGuardianExecutionCharge(this.playerPos);
      } else if (
        ability.id === 'darkness-king-combo' ||
        ability.id === 'odo-sovereign-slash' ||
        ability.id === 'citadel-sss-sovereign-slash' ||
        ability.id === 'void-destroyer-cataclysm' ||
        ability.id === 'katana-iaido-slash' ||
        ability.id === 'shadow-phantom-strike' ||
        ability.id === 'darkness-abyss-rend' ||
        ability.id === 'infinity-ten-slash' ||
        ability.id === 'iron-chain-tempest' ||
        ability.id === 'dimension-cutter-rift' ||
        ability.id === 'ragna-heaven-inversion' ||
        ability.id === 'toji-inverted-spear' ||
        ability.id === 'muzan-crimson-twin-storm' ||
        ability.id === 'elemental-lightning-thunder' ||
        ability.id === 'totsuka-sealing-slash' ||
        ability.id === 'gojo-limitless-slash'
      ) {
        const bestTarget = this.findCombatTarget(16.0);
        if (bestTarget) {
          this.playerRotY = Math.atan2(
            bestTarget.pos.x - this.playerPos.x,
            bestTarget.pos.z - this.playerPos.z,
          );
          this.character.root.rotation.y = this.playerRotY;
        }
        this.audio.playSkillCharge(1.1);
        this.audio.playSpecialAbility(ability.id);
        this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, ability.id);
      } else {
        this.audio.playSpecialAbility(ability.id);
        this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, ability.id);

        if (ability.id === 'jump-combo') {
          this.comboJumpTriggered = false;
          const bestTarget = this.findCombatTarget(12.0);
          this.comboTargetPos = bestTarget ? bestTarget.pos.clone() : null;
          if (this.comboTargetPos) {
            this.playerRotY = Math.atan2(
              this.comboTargetPos.x - this.playerPos.x,
              this.comboTargetPos.z - this.playerPos.z,
            );
          }
        } else if (ability.id === 'lunge') {
          const fwdX = Math.sin(this.playerRotY);
          const fwdZ = Math.cos(this.playerRotY);
          this.playerVel.x += fwdX * 8.5;
          this.playerVel.z += fwdZ * 8.5;
        }
      }
      if (this.inSecondBossWorld && this.darknessKing.status === 'fighting') {
        this.darknessKing.notifyPlayerAttackNear(this.playerPos, true, this.darknessCallbacks);
      }
      if (this.inRagnaArena && this.ragnaBoss.isFightable(true)) {
        this.ragnaBoss.notifyPlayerAttack(this.playerPos);
      }
      this.emitHud();
    }
  }

  public triggerHoodieAbility(): void {
    if (
      this.mode !== 'playing' ||
      this.bossDefeatCinematicTimer > 0 ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    if (this.shadows.isFoundingSummonCinematicActive()) return;
    if (
      this.inBossArena &&
      (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked())
    ) {
      return;
    }
    if (this.inSecondBossWorld && this.darknessKing.isIntroActive()) {
      return;
    }
    const hoodieAbility = this.getActiveHoodieAbility();
    if (!hoodieAbility) return;
    if (this.character.getGuardianComboState().active || this.character.getGuardianThunderState().active) {
      return;
    }
    if (this.hoodieAbilityCooldownRemaining > 0.05) return;

    if (hoodieAbility.id === 'guardian-thunder') {
      this.triggerGuardianThunder();
      return;
    }

    const bestTarget = this.findCombatTarget(17.0);
    if (!bestTarget) {
      this.callbacks.onToast('لا يوجد عدو في مدى القدرة للتركيز عليه');
      return;
    }

    if (!this.character.triggerGuardianAnimeCombo()) return;
    this.markActiveGameplayInput();

    this.consumeEnergy(28);
    const reducedHoodieCd = Number(
      (hoodieAbility.cooldownSec * this.getCitadelCooldownMultiplier()).toFixed(1),
    );
    this.hoodieAbilityCooldownTotal = reducedHoodieCd;
    this.hoodieAbilityCooldownRemaining = reducedHoodieCd;
    this.animeComboTarget = { kind: bestTarget.kind, id: bestTarget.id };
    this.animeDashTrailTimer = 0;
    this.animeDashSfxPlayed = false;
    this.animeAerialJumpTriggered = false;
    this.animeStrikeCount = 0;
    this.playerRotY = Math.atan2(
      bestTarget.pos.x - this.playerPos.x,
      bestTarget.pos.z - this.playerPos.z,
    );

    this.audio.resume();
    this.audio.playGuardianComboActivate();
    this.combatVfx.spawnGuardianDashTrail(this.playerPos, this.playerRotY);
    this.emitHud();
  }

  public triggerGuardianAnimeCombo(): void {
    this.triggerHoodieAbility();
  }

  private triggerGuardianThunder(): void {
    const bestTarget = this.findCombatTarget(20.0);
    if (!bestTarget) {
      this.callbacks.onToast('لا يوجد عدو في مدى صاعقة الحارس');
      return;
    }

    if (!this.character.triggerGuardianThunder()) return;
    this.markActiveGameplayInput();

    this.consumeEnergy(28);
    const reducedThunderCd = Number((20 * this.getCitadelCooldownMultiplier()).toFixed(1));
    this.hoodieAbilityCooldownTotal = reducedThunderCd;
    this.hoodieAbilityCooldownRemaining = reducedThunderCd;
    this.thunderTarget = { kind: bestTarget.kind, id: bestTarget.id };
    this.playerRotY = Math.atan2(
      bestTarget.pos.x - this.playerPos.x,
      bestTarget.pos.z - this.playerPos.z,
    );

    this.audio.resume();
    this.audio.playSkillCharge(1.25);
    this.audio.playGuardianThunderCharge();
    this.combatVfx.spawnGuardianThunderCharge(this.playerPos);
    this.emitHud();
  }

  private resolveGuardianThunderStrike(): void {
    const livePos = this.resolveCombatTargetPos(this.thunderTarget);
    const strikePos = livePos
      ? livePos
      : _npcImpactTmp.set(
          this.playerPos.x + Math.sin(this.playerRotY) * 5.0,
          this.playerPos.y,
          this.playerPos.z + Math.cos(this.playerRotY) * 5.0,
        );

    this.combatVfx.spawnGuardianThunderStrike(strikePos);
    this.audio.playExplosionImpact(1.25);
    this.audio.playGuardianThunderStrike();
    this.triggerImpactFrame('thunder', 'صاعقة الحارس!', 0.18);
    this.cameraShake = Math.max(this.cameraShake, 0.52);

    const swordDmg = getEffectiveSwordDamage(this.getEquippedSword()) || 18;
    const hoodieSwordBonus = (this.getEquippedHoodie()?.stats.swordDamagePct ?? 0) / 100;
    const baseThunder = Math.max(125, swordDmg * 3.8 + this.level * 12);
    const infinityMult = this.playerInfinityActiveTimer > 0 ? 2 : 1;
    const powerBoostMult = this.powerBoost50RemainingSec > 0 ? 1.5 : 1;
    const damageBoostMult = this.damageBoost25RemainingSec > 0 ? 1.25 : 1;
    const finalDamage = Math.round(
      baseThunder *
        this.getSpecialEnergyMultiplier() *
        (1 + hoodieSwordBonus * 0.5) *
        infinityMult *
        powerBoostMult *
        damageBoostMult,
    );
    const labelAr = 'صاعقة الحارس!';
    let thunderHitSomething = false;

    const equippedSwordId = this.getEquippedSword()?.id;
    const bypassReductions =
      equippedSwordId === DARKNESS_KING_SWORD_ID ||
      equippedSwordId === ODO_SWORD_ID ||
      equippedSwordId === CITADEL_SSS_SOVEREIGN_SWORD_ID ||
      equippedSwordId === VOID_DESTROYER_SWORD_ID ||
      equippedSwordId === ASTRAL_TITAN_SWORD_ID ||
      equippedSwordId === RAGNA_SWORD_ID ||
      equippedSwordId === TOJI_CURSED_SWORD_ID ||
      equippedSwordId === MUZAN_TWIN_BLADES_ID;
    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const hitRes = this.applyGojoVoidDomainTargetHit(
        finalDamage,
        this.playerPos,
        true,
        labelAr,
        bypassReductions,
        'special',
        0x38bdf8,
        true,
      );
      if (hitRes.hitApplied) {
        this.recordDailyMetric('combo_hits', 1);
      }
      this.emitHud();
      return;
    }
    if (this.thunderTarget?.kind === 'boss' && this.inBossArena && this.firstGuardian.status === 'fighting') {
      const res = this.firstGuardian.applyHit(
        finalDamage,
        this.playerPos,
        true,
        this.bossArena,
        this.bossCallbacks,
        () => this.startBossDefeatCinematic(),
        'other',
        bypassReductions,
      );
      if (res.hitApplied) {
        thunderHitSomething = true;
        this.emitProjectedDamage(
          this.firstGuardian.position,
          res.finalDamage,
          res.blocked ? 'صدّ الحارس!' : labelAr,
          'special',
        );
      }
    } else if (
      this.thunderTarget?.kind === 'darkness_boss' &&
      this.inSecondBossWorld &&
      this.darknessKing.status === 'fighting'
    ) {
      const res = this.darknessKing.applyHit(
        finalDamage,
        this.playerPos,
        true,
        this.darknessCallbacks,
        'player',
        bypassReductions,
      );
      if (res.hitApplied) {
        thunderHitSomething = true;
        this.emitProjectedDamage(this.darknessKing.position, res.finalDamage, labelAr, 'special');
      }
    } else if (this.thunderTarget?.kind === 'darkness_minion' && this.inSecondBossWorld) {
      for (const m of this.darknessKing.getAliveMinions()) {
        const isPrimary = m.id === this.thunderTarget.id;
        const distFromStrike = Math.hypot(m.position.x - strikePos.x, m.position.z - strikePos.z);
        if (!isPrimary && distFromStrike > 3.6) continue;
        const dmg = isPrimary ? finalDamage : Math.round(finalDamage * 0.7);
        const res = this.darknessKing.applyMinionHit(m.id, dmg, this.playerPos, bypassReductions);
        if (res.hitApplied) {
          thunderHitSomething = true;
          this.emitProjectedDamage(m.position, res.finalDamage, labelAr, 'special');
        }
      }
    } else if (this.thunderTarget?.kind === 'giant' && this.inBossArena && this.giantInvasion.isCombatActive()) {
      for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
        const g = this.giantInvasion.allGiants[i];
        if (g.status === 'defeated' || g.status === 'hidden') continue;
        const isPrimary = g.id === this.thunderTarget.id;
        const distFromStrike = Math.hypot(g.position.x - strikePos.x, g.position.z - strikePos.z);
        if (!isPrimary && distFromStrike > 4.6 + g.radius) continue;

        const dmg = isPrimary ? finalDamage : Math.round(finalDamage * 0.68);
        const res = this.giantInvasion.applyHit(
          g.id,
          dmg,
          this.playerPos,
          true,
          this.bossArena,
          this.giantCallbacks,
        );
        if (res.appliedDamage > 0) {
          thunderHitSomething = true;
          this.emitProjectedDamage(g.position, res.appliedDamage, labelAr, 'special');
        }
      }
    } else if (this.thunderTarget?.kind === 'dummy' && !this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inCityConquest) {
      this.trainingDummy.triggerHit(true);
      thunderHitSomething = true;
      this.emitProjectedDamage(this.trainingDummy.position, finalDamage, labelAr, 'special');
    } else if (
      this.thunderTarget?.kind === 'sasuke_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inCityConquest &&
      this.sasukeBoss.isFightable()
    ) {
      const applied = this.sasukeBoss.applyHit(finalDamage, this.playerPos, this.sasukeCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
        this.emitProjectedDamage(sPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'elemental_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inCityConquest &&
      this.elementalBoss.isFightable()
    ) {
      const applied = this.elementalBoss.applyHit(finalDamage, this.playerPos, this.elementalCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        this.emitProjectedDamage(ePos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'gojo_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inCityConquest &&
      this.gojoBoss.isFightable()
    ) {
      const applied = this.gojoBoss.applyHit(finalDamage, this.playerPos, this.gojoCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
        this.emitProjectedDamage(gPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'ragna_boss' &&
      this.inRagnaArena &&
      this.ragnaBoss.isFightable(true)
    ) {
      const applied = this.ragnaBoss.applyHit(finalDamage, this.playerPos, this.ragnaCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        this.combatVfx.spawnHitSparks(rPos, 'special', 0xf43f5e);
        this.emitProjectedDamage(rPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'muzan_boss' &&
      this.inMuzanTunnel &&
      this.muzanGuard.isFightable()
    ) {
      const applied = this.muzanGuard.applyHit(finalDamage, this.playerPos, this.muzanCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        this.combatVfx.spawnHitSparks(mPos, 'special', 0xe11d48);
        this.emitProjectedDamage(mPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'kplus_boss' &&
      this.inKPlusGateArena &&
      this.kPlusGateArena.isFightable()
    ) {
      const applied = this.kPlusGateArena.applyHit(finalDamage, this.playerPos, this.kPlusCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        this.combatVfx.spawnHitSparks(kPos, 'special', 0xf43f5e);
        this.emitProjectedDamage(kPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'itachi_boss' &&
      this.inItachiArena &&
      this.itachiBoss.isFightable(true)
    ) {
      const applied = this.itachiBoss.applyHit(finalDamage, this.playerPos, this.itachiCallbacks);
      if (applied > 0) {
        thunderHitSomething = true;
        const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
        this.combatVfx.spawnHitSparks(iPos, 'special', 0xdc2626);
        this.emitProjectedDamage(iPos, applied, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'toji_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inCityConquest &&
      this.tojiInvasion.isFightable()
    ) {
      const hitRes = this.tojiInvasion.applyHit(
        finalDamage,
        this.playerPos,
        this.combatVfx,
        () => this.handleTojiInvasionDefeated(),
      );
      if (hitRes.hitApplied) {
        thunderHitSomething = true;
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        this.combatVfx.spawnHitSparks(tPos, 'special', 0xe11d48);
        this.emitProjectedDamage(tPos, hitRes.finalDamage, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'astral_boss' &&
      !this.inCityConquest &&
      this.astralTitan.isFightable(this.inAstralDimension)
    ) {
      const res = this.astralTitan.applyHit(finalDamage, this.playerPos, this.astralHitCallbacks);
      if (res.appliedDamage > 0) {
        thunderHitSomething = true;
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        this.combatVfx.spawnHitSparks(aPos, 'special', 0xa855f7);
        this.emitProjectedDamage(aPos, res.appliedDamage, labelAr, 'special');
      }
    } else if (
      this.thunderTarget?.kind === 'evolution_guardian' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inCityConquest
    ) {
      const evoGuardian = this.buildings.getEvolutionGuardianTarget();
      if (evoGuardian) {
        this.buildings.triggerEvolutionGuardianBarrierFlash();
        this.audio.playBossParry();
        this.combatVfx.spawnHitSparks(evoGuardian.pos, 'special', 0xa855f7);
        this.emitProjectedDamage(evoGuardian.pos, 0, 'منيع لا يُقهر!', 'special');
        this.callbacks.onToast('أومبرا الخالد منيع تماماً ولا يتأثر بأي هجوم (0 ضرر)!');
      }
    } else if (
      this.thunderTarget?.kind === 'enemy' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inCityConquest
    ) {
      for (let i = 0; i < this.npcs.enemies.length; i++) {
        const enemy = this.npcs.enemies[i];
        if (enemy.state === 'defeated') continue;
        const isPrimary = enemy.id === this.thunderTarget.id;
        const distFromStrike = Math.hypot(enemy.position.x - strikePos.x, enemy.position.z - strikePos.z);
        if (!isPrimary && distFromStrike > 3.2) continue;

        const dmg = isPrimary ? finalDamage : Math.round(finalDamage * 0.65);
        const res = this.npcs.applyEnemyHit(
          enemy,
          dmg,
          this.playerPos,
          true,
          (defeatedEnemy) => {
            const grantedCoins = this.grantEarnedCoins(defeatedEnemy.rewardCoins);
            this.grantXp(45);
            this.recordDailyMetric('kill_monsters', 1);
            this.recordDailyMetric('collect_resources', 1);
            this.callbacks.onToast(
              `انتصرت على ${defeatedEnemy.nameAr} (+${grantedCoins} د.س)`,
            );
            this.callbacks.onProgressChanged();
          },
          (pos) => this.combatVfx.spawnDefeatPuff(pos),
        );
        if (res.hitApplied) {
          thunderHitSomething = true;
          this.emitProjectedDamage(
            enemy.position,
            res.finalDamage,
            res.blocked ? 'صدّ!' : labelAr,
            'special',
          );
        }
      }
    } else if (this.thunderTarget?.kind === 'random_gate_monster' && this.inRandomGateWorld) {
      const gateRes = this.randomGates.applyPlayerOrShadowAoE(
        strikePos,
        5.2,
        finalDamage,
        true,
        labelAr,
        this.getRandomGateCallbacks(),
        10,
      );
      if (gateRes.hitsApplied > 0) thunderHitSomething = true;
    } else if (
      (this.thunderTarget?.kind === 'city_conquest_king' ||
        this.thunderTarget?.kind === 'city_conquest_unit') &&
      this.inCityConquest
    ) {
      const ccRes = this.cityConquest.applyPlayerOrShadowAttack(
        strikePos,
        5.4,
        finalDamage,
        true,
        labelAr,
        this.cityConquestCallbacks,
      );
      if (ccRes.hitApplied) thunderHitSomething = true;
    } else if (this.thunderTarget?.kind === 'citadel_mob' && this.citadel.isInsideUpperFloor()) {
      const citadelHits = this.citadel.damageMobsInRadius(
        strikePos,
        5.5,
        finalDamage,
        this.physics,
        this.shadows,
        this.combatVfx,
        this.getLuckMultiplier(),
        this.getCitadelCallbacks(),
        (pos, dmg) => this.emitProjectedDamage(pos, dmg, labelAr, 'special'),
      );
      if (citadelHits > 0) thunderHitSomething = true;
    } else if (
      this.thunderTarget?.kind === 'war_enemy' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inCityConquest
    ) {
      const warRes = this.war.applyPlayerOrShadowAoE(
        strikePos,
        4.8,
        finalDamage,
        this.playerPos,
        true,
        labelAr,
        this.getWarCallbacks(),
        8,
      );
      if (warRes.hitsApplied > 0) thunderHitSomething = true;
    }
    if (thunderHitSomething) {
      this.recordDailyMetric('combo_hits', 1);
    }
    this.emitHud();
  }

  private resolveAnimeTargetPos(): THREE.Vector3 | null {
    return this.resolveCombatTargetPos(this.animeComboTarget);
  }

  private resolveGuardianAnimeStrike(strikeIndex: 1 | 2 | 3 | 4): void {
    this.animeStrikeCount = strikeIndex;
    const isFinisher = strikeIndex === 4;
    const swordDmg = getEffectiveSwordDamage(this.getEquippedSword()) || 16;
    const baseAtk = Math.max(16, swordDmg) * this.getAttackMultiplier() * this.getSpecialEnergyMultiplier();
    const mults = [0, 0.95, 1.08, 1.25, 2.35];
    const finalDamage = Math.max(8, Math.round(baseAtk * mults[strikeIndex]));
    const labelAr = isFinisher ? 'خاتمة الحارس الأسطورية!' : `كومبو الحارس (${strikeIndex}/4)`;

    const swordScale = this.getEquippedSwordAudioScale();
    if (this.getEquippedSword()) {
      this.audio.playSwordSlash({
        powerScale: Math.min(1.5, swordScale * (isFinisher ? 1.2 : 1.0)),
        comboStep: strikeIndex,
        isFinisher,
        isSpecial: true,
      });
    }

    if (isFinisher) {
      const fwdX = Math.sin(this.playerRotY);
      const fwdZ = Math.cos(this.playerRotY);
      _npcImpactTmp.set(this.playerPos.x + fwdX * 1.9, this.playerPos.y, this.playerPos.z + fwdZ * 1.9);
      this.combatVfx.spawnGuardianFinisherBurst(_npcImpactTmp);
      this.audio.playGuardianFinisherBurst();
      this.audio.playExplosionImpact(1.1);
      this.cameraShake = Math.max(this.cameraShake, 0.56);
    } else {
      this.combatVfx.spawnGuardianSlashTrail(this.playerPos, this.playerRotY, strikeIndex);
      this.audio.playGuardianSlash(strikeIndex);
      this.cameraShake = Math.max(this.cameraShake, 0.16);
    }

    const targetPos = this.resolveAnimeTargetPos();
    if (!targetPos) return;

    const dist = Math.hypot(targetPos.x - this.playerPos.x, targetPos.z - this.playerPos.z);
    const maxHitDist =
      this.animeComboTarget?.kind === 'boss' ||
      this.animeComboTarget?.kind === 'darkness_boss' ||
      this.animeComboTarget?.kind === 'ragna_boss' ||
      this.animeComboTarget?.kind === 'muzan_boss' ||
      this.animeComboTarget?.kind === 'kplus_boss' ||
      this.animeComboTarget?.kind === 'itachi_boss' ||
      this.animeComboTarget?.kind === 'elemental_boss' ||
      this.animeComboTarget?.kind === 'gojo_boss' ||
      this.animeComboTarget?.kind === 'city_conquest_king'
        ? 4.8
        : this.animeComboTarget?.kind === 'giant'
          ? 4.2
          : 3.4;
    if (dist > maxHitDist) return;

    const eqSwordId = this.getEquippedSword()?.id;
    const bypassReductions =
      eqSwordId === DARKNESS_KING_SWORD_ID ||
      eqSwordId === ODO_SWORD_ID ||
      eqSwordId === CITADEL_SSS_SOVEREIGN_SWORD_ID ||
      eqSwordId === VOID_DESTROYER_SWORD_ID ||
      eqSwordId === ASTRAL_TITAN_SWORD_ID ||
      eqSwordId === RAGNA_SWORD_ID ||
      eqSwordId === TOJI_CURSED_SWORD_ID ||
      eqSwordId === MUZAN_TWIN_BLADES_ID;
    let animeHitSomething = false;
    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const hitRes = this.applyGojoVoidDomainTargetHit(
        finalDamage,
        this.playerPos,
        strikeIndex >= 3,
        labelAr,
        bypassReductions,
        'special',
        0x3be3ff,
        true,
      );
      if (hitRes.hitApplied) {
        animeHitSomething = true;
        this.audio.playSwordHit('special');
      }
      if (animeHitSomething) {
        this.recordDailyMetric('combo_hits', 1);
      }
      this.emitHud();
      return;
    }
    if (this.animeComboTarget?.kind === 'boss') {
      const res = this.firstGuardian.applyHit(
        finalDamage,
        this.playerPos,
        strikeIndex >= 3,
        this.bossArena,
        this.bossCallbacks,
        () => this.startBossDefeatCinematic(),
        'other',
        bypassReductions,
      );
      if (res.hitApplied) {
        animeHitSomething = true;
        this.combatVfx.spawnHitSparks(this.firstGuardian.position, 'special', 0x3be3ff);
        if (res.blocked) {
          this.audio.playBlockImpact(false, swordScale);
          this.audio.playSwordClash(swordScale);
        } else {
          this.audio.playSwordHit('special', swordScale);
        }
        this.emitProjectedDamage(
          this.firstGuardian.position,
          res.finalDamage,
          res.blocked ? 'صدّ الحارس!' : labelAr,
          'special',
        );
      }
    } else if (this.animeComboTarget?.kind === 'darkness_boss' && this.inSecondBossWorld) {
      const res = this.darknessKing.applyHit(
        finalDamage,
        this.playerPos,
        strikeIndex >= 3,
        this.darknessCallbacks,
        'player',
        bypassReductions,
      );
      if (res.hitApplied) {
        animeHitSomething = true;
        this.combatVfx.spawnHitSparks(this.darknessKing.position, 'special', 0xd946ef);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(this.darknessKing.position, res.finalDamage, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'darkness_minion' &&
      this.animeComboTarget.id &&
      this.inSecondBossWorld
    ) {
      const m = this.darknessKing.getAliveMinions().find((u) => u.id === this.animeComboTarget?.id);
      if (m) {
        const res = this.darknessKing.applyMinionHit(
          m.id,
          finalDamage,
          this.playerPos,
          strikeIndex >= 3 && bypassReductions,
        );
        if (res.hitApplied) {
          animeHitSomething = true;
          this.combatVfx.spawnHitSparks(m.position, 'special', 0xd946ef);
          this.audio.playSwordHit('special');
          this.emitProjectedDamage(m.position, res.finalDamage, labelAr, 'special');
        }
      }
    } else if (this.animeComboTarget?.kind === 'giant' && this.animeComboTarget.id) {
      const g = this.giantInvasion.allGiants.find((u) => u.id === this.animeComboTarget?.id);
      if (g) {
        const res = this.giantInvasion.applyHit(
          g.id,
          finalDamage,
          this.playerPos,
          strikeIndex >= 3,
          this.bossArena,
          this.giantCallbacks,
        );
        if (res.appliedDamage > 0) {
          animeHitSomething = true;
          this.combatVfx.spawnHitSparks(g.position, 'special', 0x3be3ff);
          this.audio.playSwordHit('special');
          this.emitProjectedDamage(g.position, res.appliedDamage, labelAr, 'special');
        }
      }
    } else if (this.animeComboTarget?.kind === 'dummy') {
      this.trainingDummy.triggerHit(strikeIndex >= 3);
      animeHitSomething = true;
      this.combatVfx.spawnHitSparks(this.trainingDummy.position, 'special', 0x3be3ff);
      this.audio.playSwordHit('special');
      this.emitProjectedDamage(this.trainingDummy.position, finalDamage, labelAr, 'special');
    } else if (
      this.animeComboTarget?.kind === 'sasuke_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      this.sasukeBoss.isFightable()
    ) {
      const applied = this.sasukeBoss.applyHit(finalDamage, this.playerPos, this.sasukeCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
        this.combatVfx.spawnHitSparks(sPos, 'special', 0xdc2626);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(sPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'elemental_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      this.elementalBoss.isFightable()
    ) {
      const applied = this.elementalBoss.applyHit(finalDamage, this.playerPos, this.elementalCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        this.combatVfx.spawnHitSparks(ePos, 'special', 0x22d3ee);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(ePos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'gojo_boss' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      this.gojoBoss.isFightable()
    ) {
      const applied = this.gojoBoss.applyHit(finalDamage, this.playerPos, this.gojoCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
        this.combatVfx.spawnHitSparks(gPos, 'special', 0x38bdf8);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(gPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'ragna_boss' &&
      this.inRagnaArena &&
      this.ragnaBoss.isFightable(true)
    ) {
      const applied = this.ragnaBoss.applyHit(finalDamage, this.playerPos, this.ragnaCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        this.combatVfx.spawnHitSparks(rPos, 'special', 0xf43f5e);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(rPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'muzan_boss' &&
      this.inMuzanTunnel &&
      this.muzanGuard.isFightable()
    ) {
      const applied = this.muzanGuard.applyHit(finalDamage, this.playerPos, this.muzanCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        this.combatVfx.spawnHitSparks(mPos, 'special', 0xe11d48);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(mPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'kplus_boss' &&
      this.inKPlusGateArena &&
      this.kPlusGateArena.isFightable()
    ) {
      const applied = this.kPlusGateArena.applyHit(finalDamage, this.playerPos, this.kPlusCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        this.combatVfx.spawnHitSparks(kPos, 'special', 0xf43f5e);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(kPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'itachi_boss' &&
      this.inItachiArena &&
      this.itachiBoss.isFightable(true)
    ) {
      const applied = this.itachiBoss.applyHit(finalDamage, this.playerPos, this.itachiCallbacks);
      if (applied > 0) {
        animeHitSomething = true;
        const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
        this.combatVfx.spawnHitSparks(iPos, 'special', 0xdc2626);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(iPos, applied, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'toji_boss' &&
      this.tojiInvasion.isFightable()
    ) {
      const hitRes = this.tojiInvasion.applyHit(
        finalDamage,
        this.playerPos,
        this.combatVfx,
        () => this.handleTojiInvasionDefeated(),
      );
      if (hitRes.hitApplied) {
        animeHitSomething = true;
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        this.combatVfx.spawnHitSparks(tPos, 'special', 0xe11d48);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(tPos, hitRes.finalDamage, labelAr, 'special');
      }
    } else if (
      this.animeComboTarget?.kind === 'astral_boss' &&
      this.astralTitan.isFightable(this.inAstralDimension)
    ) {
      const res = this.astralTitan.applyHit(finalDamage, this.playerPos, this.astralHitCallbacks);
      if (res.appliedDamage > 0) {
        animeHitSomething = true;
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        this.combatVfx.spawnHitSparks(aPos, 'special', 0xa855f7);
        this.audio.playSwordHit('special');
        this.emitProjectedDamage(aPos, res.appliedDamage, labelAr, 'special');
      }
    } else if (this.animeComboTarget?.kind === 'evolution_guardian' && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena) {
      const evoGuardian = this.buildings.getEvolutionGuardianTarget();
      if (evoGuardian) {
        this.buildings.triggerEvolutionGuardianBarrierFlash();
        this.audio.playBlockImpact(true, 1.15);
        this.audio.playBossParry();
        this.combatVfx.spawnHitSparks(evoGuardian.pos, 'special', 0xa855f7);
        this.emitProjectedDamage(evoGuardian.pos, 0, 'منيع لا يُقهر!', 'special');
        if (isFinisher) {
          this.callbacks.onToast('أومبرا الخالد منيع تماماً ولا يتأثر بأي هجوم (0 ضرر)!');
        }
      }
    } else if (this.animeComboTarget?.kind === 'enemy') {
      const enemy = this.npcs.enemies.find((e) => e.id === this.animeComboTarget?.id && e.state !== 'defeated');
      if (enemy) {
        const res = this.npcs.applyEnemyHit(
          enemy,
          finalDamage,
          this.playerPos,
          strikeIndex >= 3,
          (defeatedEnemy) => {
            const grantedCoins = this.grantEarnedCoins(defeatedEnemy.rewardCoins);
            this.grantXp(45);
            this.recordDailyMetric('kill_monsters', 1);
            this.recordDailyMetric('collect_resources', 1);
            this.callbacks.onToast(
              `انتصرت على ${defeatedEnemy.nameAr} (+${grantedCoins} د.س)`,
            );
            this.callbacks.onProgressChanged();
          },
          (pos) => this.combatVfx.spawnDefeatPuff(pos),
        );
        if (res.hitApplied) {
          animeHitSomething = true;
          this.combatVfx.spawnHitSparks(enemy.position, 'special', 0x3be3ff);
          if (res.blocked) {
            this.audio.playBlockImpact(false, swordScale);
            this.audio.playSwordClash(swordScale);
          } else {
            this.audio.playSwordHit('special', swordScale);
          }
          this.emitProjectedDamage(enemy.position, res.finalDamage, res.blocked ? 'صدّ!' : labelAr, 'special');
        }
      }
    } else if (
      this.animeComboTarget?.kind === 'random_gate_monster' &&
      this.inRandomGateWorld
    ) {
      const gateRes = this.randomGates.applyPlayerOrShadowAoE(
        targetPos,
        isFinisher ? 4.8 : 3.2,
        finalDamage,
        true,
        labelAr,
        this.getRandomGateCallbacks(),
        isFinisher ? 10 : 3,
      );
      if (gateRes.hitsApplied > 0) {
        animeHitSomething = true;
        this.audio.playSwordHit('special');
      }
    } else if (
      (this.animeComboTarget?.kind === 'city_conquest_king' ||
        this.animeComboTarget?.kind === 'city_conquest_unit') &&
      this.inCityConquest
    ) {
      const ccRes = this.cityConquest.applyPlayerOrShadowAttack(
        targetPos,
        isFinisher ? 5.2 : 3.4,
        finalDamage,
        isFinisher,
        labelAr,
        this.cityConquestCallbacks,
      );
      if (ccRes.hitApplied) {
        animeHitSomething = true;
        this.combatVfx.spawnHitSparks(targetPos, 'special', 0xfbbf24);
        this.audio.playSwordHit('special');
      }
    } else if (
      this.animeComboTarget?.kind === 'citadel_mob' &&
      this.citadel.isInsideUpperFloor()
    ) {
      const citadelHits = this.citadel.damageMobsInRadius(
        targetPos,
        isFinisher ? 5.2 : 3.4,
        finalDamage,
        this.physics,
        this.shadows,
        this.combatVfx,
        this.getLuckMultiplier(),
        this.getCitadelCallbacks(),
        (pos, dmg) => this.emitProjectedDamage(pos, dmg, labelAr, 'special'),
      );
      if (citadelHits > 0) {
        animeHitSomething = true;
        this.audio.playSwordHit('special');
      }
    } else if (
      this.animeComboTarget?.kind === 'war_enemy' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inCityConquest
    ) {
      const warRes = this.war.applyPlayerOrShadowAoE(
        targetPos,
        isFinisher ? 4.4 : 2.8,
        finalDamage,
        this.playerPos,
        true,
        labelAr,
        this.getWarCallbacks(),
        isFinisher ? 8 : 3,
      );
      if (warRes.hitsApplied > 0) {
        animeHitSomething = true;
        this.audio.playSwordHit('special');
      }
    }
    if (animeHitSomething) {
      this.recordDailyMetric('combo_hits', 1);
    }
    this.emitHud();
  }

  private getWarCallbacks(): WarSimulationCallbacks {
    this.warCallbacks.playerRotY = this.playerRotY;
    this.warCallbacks.inBossArena =
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inRandomGateWorld ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inCityConquest;
    return this.warCallbacks;
  }

  private getRandomGateCallbacks(): RandomGateCallbacks {
    this.randomGateCallbacks.inBossWorld = this.inBossArena || this.inSecondBossWorld;
    this.randomGateCallbacks.inRandomGateWorld = this.inRandomGateWorld;
    return this.randomGateCallbacks;
  }

  private triggerVoidSwordShopNotificationOnce(): void {
    if (this.voidSwordShopNotified) return;
    this.voidSwordShopNotified = true;
    this.voidSwordBannerTimer = 9.5;
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast(VOID_DESTROYER_SHOP_NOTIFICATION);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
  }

  public isShopBlocked(shopType: ShopType): { blocked: boolean; districtAr?: string } {
    return this.war.isBlockedShop(shopType);
  }

  public registerWatcherFeedCanvas(canvas: HTMLCanvasElement | null): void {
    this.watcherFeedCanvas = canvas;
  }

  public registerMilitaryMonitorCanvas(canvas: HTMLCanvasElement | null): void {
    this.militaryMonitorCanvas = canvas;
    if (canvas) {
      const target = this.militaryBase.getHudSnapshot(this.playerPos).manualStrikeTarget;
      if (target) {
        this.militaryMonitorTargetX = target.worldX;
        this.militaryMonitorTargetZ = target.worldZ;
      }
      this.renderMilitaryMonitorFrame();
    }
  }

  public setMilitaryMonitorTarget(worldX: number, worldZ: number): void {
    this.militaryMonitorTargetX = THREE.MathUtils.clamp(worldX, -280, 280);
    this.militaryMonitorTargetZ = THREE.MathUtils.clamp(worldZ, -280, 320);
    this.militaryMonitorPanX = 0;
    this.militaryMonitorPanZ = 0;
  }

  public adjustMilitaryMonitorCamera(opts: {
    panDx?: number;
    panDz?: number;
    yawDelta?: number;
    zoomDelta?: number;
    reset?: boolean;
  }): void {
    if (opts.reset) {
      this.militaryMonitorPanX = 0;
      this.militaryMonitorPanZ = 0;
      this.militaryMonitorYaw = 0.62;
      this.militaryMonitorDist = 54;
      return;
    }
    if (opts.panDx) {
      this.militaryMonitorPanX = THREE.MathUtils.clamp(
        this.militaryMonitorPanX + opts.panDx,
        -85,
        85,
      );
    }
    if (opts.panDz) {
      this.militaryMonitorPanZ = THREE.MathUtils.clamp(
        this.militaryMonitorPanZ + opts.panDz,
        -85,
        85,
      );
    }
    if (opts.yawDelta) {
      this.militaryMonitorYaw += opts.yawDelta;
    }
    if (opts.zoomDelta) {
      this.militaryMonitorDist = THREE.MathUtils.clamp(
        this.militaryMonitorDist + opts.zoomDelta,
        18,
        125,
      );
    }
  }

  public dismissSurveillanceAlert(): void {
    this.defense.dismissAlert();
    this.emitHud();
  }

  public openSurveillanceAlert(): void {
    this.defense.openAlert();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public setSurveillanceFocusMode(mode: 'auto' | 'north' | 'east' | 'south' | 'west'): void {
    this.defense.setFocusMode(mode);
    this.emitHud();
  }

  public triggerPerimeterThreatWave(side?: 'north' | 'east' | 'south' | 'west'): void {
    if (this.war.isAttackPaused()) return;
    this.defense.triggerPerimeterThreatWave(side);
    this.emitHud();
  }

  public getKingdomDefenseSummary() {
    return this.defense.getGuardStatusSummary();
  }

  public summonWarCommander(): { ok: boolean; messageAr: string } {
    this.audio.resume();
    const res = this.war.summonCommander(
      this.hasInfiniteCoins() ? Number.MAX_SAFE_INTEGER : this.coins,
    );
    if (res.ok) {
      if (!this.hasInfiniteCoins()) {
        this.coins = Math.max(0, this.coins - res.coinsSpent);
      }
      this.audio.playCommanderWarCry();
      this.callbacks.onToast(res.messageAr);
      this.callbacks.onProgressChanged(true);
      this.emitHud();
    } else {
      this.audio.playPenaltyWarning();
    }
    return { ok: res.ok, messageAr: res.messageAr };
  }

  public upgradeWarCommander(mode: 'level' | 'rank'): { ok: boolean; messageAr: string } {
    this.audio.resume();
    if (mode === 'level') {
      const res = this.war.upgradeCommanderLevel(
        this.hasInfiniteCoins() ? Number.MAX_SAFE_INTEGER : this.coins,
      );
      if (res.ok) {
        if (!this.hasInfiniteCoins()) {
          this.coins = Math.max(0, this.coins - res.coinsSpent);
        }
        this.audio.playUpgradeSuccess();
        this.callbacks.onToast(res.messageAr);
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      } else {
        this.audio.playPenaltyWarning();
      }
      return { ok: res.ok, messageAr: res.messageAr };
    }
    const res = this.war.evolveCommanderRank(
      IS_DEVELOPER_TEST_MODE ? Number.MAX_SAFE_INTEGER : this.shadowShards,
    );
    if (res.ok) {
      if (!IS_DEVELOPER_TEST_MODE) {
        this.shadowShards = Math.max(0, this.shadowShards - res.shardsSpent);
      }
      this.audio.playCommanderWarCry();
      this.callbacks.onToast(res.messageAr);
      this.callbacks.onProgressChanged(true);
      this.emitHud();
    } else {
      this.audio.playPenaltyWarning();
    }
    return { ok: res.ok, messageAr: res.messageAr };
  }

  private applyDeveloperLevelIfActive(saveOnChange = false): boolean {
    if (IS_DEVELOPER_TEST_MODE) {
      return false;
    }
    if (!(TEMPORARY_ALL_PLAYERS_LEVEL_35 || this.isOwnerAccount || this.isDeveloperAccount)) return false;
    if (this.level >= 35) return false;
    this.level = 35;
    this.syncDerivedAchievements();
    this.syncPlayerDerivedStats(false);
    if (saveOnChange && this.mode !== 'menu' && this.mode !== 'intro') {
      this.callbacks.onProgressChanged(true);
    }
    return true;
  }

  public setDeveloperPrivileges(isDeveloper: boolean): boolean {
    this.isDeveloperAccount = Boolean(isDeveloper);
    const levelChanged = this.applyDeveloperLevelIfActive(true);
    this.evaluatePlayerRankPromotions(false);
    if (levelChanged) {
      this.emitHud();
    }
    return levelChanged;
  }

  public setOwnerPrivileges(isOwner: boolean): {
    changed: boolean;
    addedCount: number;
    syncedIds: string[];
  } {
    this.isOwnerAccount = Boolean(isOwner);
    const inActiveGame = this.mode !== 'menu' && this.mode !== 'intro';
    if (!this.isOwnerAccount) {
      this.ownerGodMode = false;
      const shopSync = syncShopCatalogInventory(this.inventory);
      const levelChanged = this.applyDeveloperLevelIfActive(false);
      if (shopSync.changed || levelChanged) {
        this.inventory = shopSync.inventory;
        this.hudInventoryDirty = true;
        this.syncCharacterEquipment();
        this.syncPlayerDerivedStats(false);
        this.evaluatePlayerRankPromotions(false);
        if (inActiveGame) {
          this.callbacks.onProgressChanged(true);
        }
      }
      this.emitHud();
      return {
        changed: shopSync.changed || levelChanged,
        addedCount: shopSync.addedItems.length,
        syncedIds: shopSync.syncedIds,
      };
    }
    const syncRes = syncOwnerCatalogInventory(this.inventory);
    const levelChanged = this.applyDeveloperLevelIfActive(false);
    if (syncRes.changed || levelChanged) {
      this.inventory = syncRes.inventory;
      this.hudInventoryDirty = true;
      this.syncCharacterEquipment();
      this.syncPlayerDerivedStats(false);
      this.evaluatePlayerRankPromotions(false);
      if (inActiveGame) {
        this.callbacks.onProgressChanged(true);
      }
    }
    this.emitHud();
    return {
      changed: syncRes.changed || levelChanged,
      addedCount: syncRes.addedItems.length,
      syncedIds: syncRes.syncedIds,
    };
  }

  public setOwnerGodMode(enabled: boolean): boolean {
    if (!this.isOwnerAccount) return false;
    this.ownerGodMode = Boolean(enabled);
    this.emitHud();
    return true;
  }

  public adminFullRestore(): boolean {
    if (!this.isOwnerAccount) return false;
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.stamina = 1.0;
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast('تمت استعادة الصحة والطاقة واللياقة بالكامل (وضع المالك)');
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return true;
  }

  public adminGrantShards(amount = 500): boolean {
    if (!this.isOwnerAccount) return false;
    const safe = Math.max(1, Math.min(50000, Math.trunc(amount)));
    this.shadowShards += safe;
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast(`تمت إضافة +${safe.toLocaleString('en-US')} شظية ظل لحساب المالك`);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return true;
  }

  public adminGrantLevels(levels = 1): boolean {
    if (!this.isOwnerAccount) return false;
    const count = Math.max(1, Math.min(25, Math.trunc(levels)));
    for (let i = 0; i < count; i++) {
      this.grantXp(this.getXpForNextLevel(this.level), true);
    }
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast(`تمت ترقية المالك إلى المستوى ${this.level}`);
    this.callbacks.onProgressChanged(true);
    this.emitHud();
    return true;
  }

  public adminResetCooldowns(): boolean {
    if (!this.isOwnerAccount) return false;
    this.abilityCooldownRemaining = 0;
    this.hoodieAbilityCooldownRemaining = 0;
    this.playerInfinityCooldownTimer = 0;
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast('تم تصفير وقت انتظار جميع المهارات (وضع المالك)');
    this.emitHud();
    return true;
  }

  public adminResyncOwnerCatalog(): {
    changed: boolean;
    addedCount: number;
    totalSynced: number;
  } {
    if (!this.isOwnerAccount) {
      return { changed: false, addedCount: 0, totalSynced: 0 };
    }
    const res = this.setOwnerPrivileges(true);
    this.audio.playUpgradeSuccess();
    this.callbacks.onToast(
      res.addedCount > 0
        ? `تمت مزامنة وإضافة ${res.addedCount} سيفاً/هودياً جديداً للحقيبة`
        : `جميع السيوف والهوديات (${res.syncedIds.length}) متوفرة بالفعل في الحقيبة`,
    );
    return {
      changed: res.changed,
      addedCount: res.addedCount,
      totalSynced: res.syncedIds.length,
    };
  }

  public getWarCommanderUpgradeInfo(): {
    summonCost: number;
    levelCoinCost: number;
    nextRank: ShadowRank | null;
    nextRankShardCost: number;
    stats: { attackPower: number; maxHp: number };
  } {
    const rankInfo = this.war.getCommanderNextRankShardCost();
    return {
      summonCost: COMMANDER_SUMMON_COST,
      levelCoinCost: this.war.getCommanderUpgradeCoinCost(),
      nextRank: rankInfo.nextRank,
      nextRankShardCost: rankInfo.shardCost,
      stats: this.war.getCommanderStats(),
    };
  }

  private handleEnemyDefeatedReward(defeatedEnemy: EnemyActor): void {
    const grantedCoins = this.grantEarnedCoins(defeatedEnemy.rewardCoins);
    this.grantXp(45);
    this.recordDailyMetric('kill_monsters', 1);
    this.recordDailyMetric('collect_resources', 1);
    this.callbacks.onToast(
      `انتصرت على ${defeatedEnemy.nameAr} (+${grantedCoins} د.س)`,
    );
    this.callbacks.onProgressChanged(true);
  }

  private startBossDefeatCinematic(): void {
    if (this.bossDefeatCinematicTimer > 0) return;
    if (!this.inBossArena || this.firstGuardian.status !== 'defeated' || this.firstGuardian.hp > 0) {
      return;
    }
    this.currentBossRunIsFirstClear = !this.firstGuardianDefeated;
    this.varkonShadowRemnantSpawnedForRun = false;
    this.bossDefeatCinematicTimer = 2.95;

    // Award exact one-time Founder Giant Shadow Shard reward (40) immediately upon valid defeat & save
    if (!this.founderShardRewardAwardedForRun) {
      const granted = this.grantOneTimeBossShardReward(
        this.activeFounderRunRewardId,
        FOUNDER_GIANT_SHARD_REWARD,
      );
      if (granted > 0) {
        this.founderShardRewardAwardedForRun = true;
        this.callbacks.onToast(
          `سقط العملاق المؤسس! +${granted} شظية ظلال (تم الحفظ)`,
        );
        this.callbacks.onProgressChanged(true);
      }
    }

    // Keep boss battle music playing continuously after Founding Titan dies until ALL wall giants fall!
    this.audio.stopBossTransformationAudio();
    this.bossArena.setEnragedAtmosphere(false);
    this.audio.playBossDefeatOverload();
    this.triggerImpactFrame('boss-defeat', 'سقوط العملاق المؤسس!', 0.22);
    this.emitHud();
  }

  private completeFullArenaEncounter(): void {
    if (this.encounterCompletedForRun) return;
    this.encounterCompletedForRun = true;
    this.recordDailyMetric('complete_gates', 1);

    // Stop battle music & restore normal ambient audio ONLY once all wall giants are also defeated!
    this.audio.stopFoundingBattleMusic();

    this.handleFirstGuardianDefeated();
  }

  private handleFirstGuardianDefeated(): void {
    if (this.bossRewardGrantedForRun) return;
    this.bossRewardGrantedForRun = true;

    const isFirstClear = !this.firstGuardianDefeated;
    const dropEntries: BossRewardDropEntry[] = [];
    const guaranteedCoins = 3000;
    const bonusCoins10kWon = Math.random() < 0.4;
    const bonusCoins50kWon = Math.random() < 0.01;
    const bonusCoinsAmount = (bonusCoins10kWon ? 10000 : 0) + (bonusCoins50kWon ? 50000 : 0);
    const bonusCoinsWon = bonusCoinsAmount > 0;
    const totalCoinsEarned = guaranteedCoins + bonusCoinsAmount;
    let xpEarned = 0;

    // Fallback one-time grant only if not already awarded at startBossDefeatCinematic (never double-add!)
    let grantedNow = 0;
    if (
      !this.founderShardRewardAwardedForRun &&
      this.firstGuardian.status === 'defeated' &&
      this.firstGuardian.hp <= 0
    ) {
      grantedNow = this.grantOneTimeBossShardReward(
        this.activeFounderRunRewardId,
        FOUNDER_GIANT_SHARD_REWARD,
      );
      if (grantedNow > 0) {
        this.founderShardRewardAwardedForRun = true;
      }
    }
    const shadowShardsEarned =
      grantedNow > 0
        ? grantedNow
        : this.founderShardRewardAwardedForRun
          ? FOUNDER_GIANT_SHARD_REWARD
          : 0;
    this.activeFounderRunRewardId = null;

    if (isFirstClear) {
      this.firstGuardianDefeated = true;

      if (!this.inventory.some((i) => i.id === GUARDIAN_HOODIE_ID)) {
        this.addItemToInventory(GUARDIAN_HOODIE_ITEM, 1);
      }
      dropEntries.push({
        item: { ...GUARDIAN_HOODIE_ITEM },
        obtained: true,
        chanceLabelAr: 'مضمونة عند أول فوز',
      });

      // Boss Gate Sword has a strict 100% drop chance alongside Shadow Shards
      if (!this.inventory.some((i) => i.id === GUARDIAN_SWORD_ID)) {
        this.addItemToInventory(GUARDIAN_SWORD_ITEM, 1);
      }
      dropEntries.push({
        item: { ...GUARDIAN_SWORD_ITEM },
        obtained: true,
        chanceLabelAr: 'فرصة 100% (مضمون)',
      });

      const crownHit = Math.random() < 0.05;
      if (crownHit && !this.inventory.some((i) => i.id === GUARDIAN_CROWN_ID)) {
        this.addItemToInventory(GUARDIAN_CROWN_ITEM, 1);
      }
      dropEntries.push({
        item: { ...GUARDIAN_CROWN_ITEM },
        obtained: crownHit,
        chanceLabelAr: 'فرصة 5%',
      });

      xpEarned = 500;
    } else {
      xpEarned = 120;

      // Guarantee Boss Gate Sword on 100% chance even for saves from before this update
      const alreadyOwnedSword = this.inventory.some((i) => i.id === GUARDIAN_SWORD_ID);
      if (!alreadyOwnedSword) {
        this.addItemToInventory(GUARDIAN_SWORD_ITEM, 1);
      }
      dropEntries.push({
        item: { ...GUARDIAN_SWORD_ITEM },
        obtained: true,
        chanceLabelAr: alreadyOwnedSword ? 'فرصة 100% (في حقيبتك بالفعل)' : 'فرصة 100% (مضمون)',
      });
    }

    this.guardianClearCount += 1;
    this.unlockedAchievements.add('ach-first-guardian');
    this.recordDailyMetric('defeat_bosses', 1);
    const guardianCollectedCount = isFirstClear
      ? 2 + (dropEntries[2]?.obtained ? 1 : 0)
      : !dropEntries[0]?.chanceLabelAr.includes('بالفعل')
        ? 1
        : 0;
    if (guardianCollectedCount > 0) {
      this.recordDailyMetric('collect_resources', guardianCollectedCount);
    }
    const grantedTotalCoins = this.grantEarnedCoins(totalCoinsEarned);
    const effectiveGuardianXp = this.xpBoost2xRemainingSec > 0 ? xpEarned * 2 : xpEarned;
    const leveledUp = this.grantXp(xpEarned);
    this.evaluatePlayerRankPromotions(true);
    this.audio.playVictoryFanfare();
    this.callbacks.onToast(
      `انتصار عظيم! +${grantedTotalCoins.toLocaleString()} د.س و+${shadowShardsEarned} شظية ظلال!`,
    );
    this.callbacks.onProgressChanged(true);
    this.emitHud();

    const rewards: BossVictoryRewards = {
      isFirstClear,
      guaranteedCoins: this.coinsBoost2xRemainingSec > 0 ? guaranteedCoins * 2 : guaranteedCoins,
      bonusCoinsWon,
      bonusCoinsAmount: this.coinsBoost2xRemainingSec > 0 ? bonusCoinsAmount * 2 : bonusCoinsAmount,
      bonusCoins10kWon,
      bonusCoins50kWon,
      totalCoinsEarned: grantedTotalCoins,
      shadowShardsEarned,
      xpEarned: effectiveGuardianXp,
      newLevel: this.level,
      leveledUp,
      dropEntries,
    };
    this.callbacks.onBossVictory(rewards);
  }

  private handleDarknessKingDefeated(defeatPos: THREE.Vector3): void {
    if (this.darknessRunRewardClaimed) return;
    if (
      !this.inSecondBossWorld ||
      this.darknessKing.status !== 'defeated' ||
      this.darknessKing.hp > 0
    ) {
      return;
    }
    this.darknessRunRewardClaimed = true;
    this.darknessKingIntroSeen = true;

    this.audio.stopAllDarknessVoices(0.5);
    this.audio.setSecondBossMusicIntensity('ambient');
    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();
    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos, 0xc026d3, 14.5);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري · سقوط ملك الظلام!', 0.34);
    this.cameraShake = Math.max(this.cameraShake, 0.72);

    const remnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    remnantPos.y = SECOND_ARENA_CENTER.y;
    const spawnedRemnant = this.shadows.spawnDarknessBossRemnant(remnantPos);
    if (spawnedRemnant) {
      this.audio.playShadowRemnantAppear();
    }

    const isFirstClear = !this.secondBossDefeated;
    this.secondBossDefeated = true;
    this.darknessKingClearCount += 1;
    this.unlockedAchievements.add('ach-darkness-king');

    const guaranteedCoins = isFirstClear ? 12000 : 6000;
    const shadowShardsEarned = this.grantOneTimeBossShardReward(
      this.activeDarknessRunRewardId,
      DARKNESS_KING_SHARD_REWARD,
    );
    this.activeDarknessRunRewardId = null;
    const xpEarned = isFirstClear ? 1800 : 850;
    const dropEntries: BossRewardDropEntry[] = [];

    const hadSword = this.inventory.some((i) => i.id === DARKNESS_KING_SWORD_ID);
    if (!hadSword) {
      this.addItemToInventory(DARKNESS_KING_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(DARKNESS_KING_SWORD_ITEM, 1);
    }
    dropEntries.push({
      item: { ...DARKNESS_KING_SWORD_ITEM },
      obtained: true,
      chanceLabelAr: hadSword ? 'في حقيبتك بالفعل' : 'مضمون 100% (سيف أسطوري)',
    });

    const hadHoodie = this.inventory.some((i) => i.id === DARKNESS_KING_HOODIE_ID);
    if (!hadHoodie) {
      this.addItemToInventory(DARKNESS_KING_HOODIE_ITEM, 1);
      this.callbacks.onItemCollected(DARKNESS_KING_HOODIE_ITEM, 1);
    }
    dropEntries.push({
      item: { ...DARKNESS_KING_HOODIE_ITEM },
      obtained: true,
      chanceLabelAr: hadHoodie ? 'في حقيبتك بالفعل' : 'مضمونة 100% (هودي 2000 صحة)',
    });

    const grantedDarknessCoins = this.grantEarnedCoins(guaranteedCoins);
    const effectiveDarknessXp = this.xpBoost2xRemainingSec > 0 ? xpEarned * 2 : xpEarned;
    const leveledUp = this.grantXp(xpEarned, true);
    this.recordDailyMetric('defeat_bosses', 1);
    this.recordDailyMetric('complete_gates', 1);
    const darknessCollectedCount = (!hadSword ? 1 : 0) + (!hadHoodie ? 1 : 0);
    if (darknessCollectedCount > 0) {
      this.recordDailyMetric('collect_resources', darknessCollectedCount);
    }
    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onProgressChanged(true);
    this.callbacks.onToast(
      spawnedRemnant
        ? `سقط ملك الظلام! +${shadowShardsEarned} شظية ظلال وعتاده الأسطوري — اقترب لاستخراج ظله!`
        : `سقط ملك الظلام! +${shadowShardsEarned} شظية ظلال ومكافآت النصر!`,
    );
    this.emitHud();

    const rewards: BossVictoryRewards = {
      bossId: 'darkness-king',
      isFirstClear,
      guaranteedCoins: grantedDarknessCoins,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: grantedDarknessCoins,
      shadowShardsEarned,
      xpEarned: effectiveDarknessXp,
      newLevel: this.level,
      leveledUp,
      dropEntries,
      titleAr: 'انتصار أسطوري · سقوط ملك الظلام!',
      accentTheme: 'purple',
      footerSummaryAr: spawnedRemnant
        ? `تمت إضافة +${shadowShardsEarned} شظية ظلال والعتاد الأسطوري — ويمكنك استخراج ظل ملك الظلام من الساحة!`
        : `تمت إضافة عملات الانتصار و+${shadowShardsEarned} شظية ظلال إلى حسابك.`,
    };
    this.callbacks.onBossVictory(rewards);
  }

  private handleSasukeBossDefeated(defeatPos: THREE.Vector3): void {
    if (
      this.sasukeRunRewardClaimed ||
      this.sasukeBoss.getStatus() !== 'defeated' ||
      this.sasukeBoss.getHp() > 0
    ) {
      return;
    }

    if (!this.activeSasukeRunId) {
      this.bossRewardRunSeq += 1;
      this.activeSasukeRunId = `sasuke-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    }
    const runRewardId = this.activeSasukeRunId;
    if (this.claimedBossShardRewardIds.has(runRewardId)) {
      this.sasukeRunRewardClaimed = true;
      return;
    }

    // Strict per-defeat idempotency: lock claim & record rewardId BEFORE rolling/adding inventory items
    this.sasukeRunRewardClaimed = true;
    this.claimedBossShardRewardIds.add(runRewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.activeSasukeRunId = null;

    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();
    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnBossShockwave(defeatPos, 0xdc2626, 9.2);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري · سقوط ساسكي أوتشيها!', 0.28);
    this.cameraShake = Math.max(this.cameraShake, 0.52);

    const dropRoll = rollSasukeBossDrops(Math.random, this.luckBoost2xRemainingSec > 0 ? 2 : 1);
    const dropEntries: BossRewardDropEntry[] = [];

    if (dropRoll.swordDropped) {
      this.addItemToInventory(SASUKE_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(SASUKE_SWORD_ITEM, 1);
    }
    dropEntries.push({
      item: { ...SASUKE_SWORD_ITEM },
      obtained: dropRoll.swordDropped,
      chanceLabelAr: 'نسبة السقوط 7%',
    });

    if (dropRoll.eyesDropped > 0) {
      this.addItemToInventory(SHARINGAN_EYE_ITEM, dropRoll.eyesDropped);
      this.callbacks.onItemCollected(SHARINGAN_EYE_ITEM, dropRoll.eyesDropped);
    }
    dropEntries.push({
      item: { ...SHARINGAN_EYE_ITEM },
      obtained: dropRoll.eyesDropped > 0,
      chanceLabelAr: 'نسبة السقوط 15% لكل عين',
    });

    const hadSasukeShadow = this.shadows.hasSasukeShadow();
    const sasukeRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    sasukeRemnantPos.y = Math.max(0.08, sasukeRemnantPos.y);
    const spawnedSasukeRemnant = !hadSasukeShadow
      ? this.shadows.spawnBossRemnant(SASUKE_BOSS_SOURCE_ID, sasukeRemnantPos, false)
      : false;
    if (spawnedSasukeRemnant) {
      this.audio.playShadowRemnantAppear();
    }
    const sasukeTpl = SHADOW_TEMPLATES[SASUKE_BOSS_SOURCE_ID];
    dropEntries.push({
      item: {
        id: SASUKE_SHADOW_ID,
        name: sasukeTpl.nameEn,
        nameAr: sasukeTpl.nameAr,
        rarity: 'Legendary',
        rarityAr: sasukeTpl.rankAr,
        category: 'other',
        description: 'Sasuke Shadow K+ — guaranteed 100% extraction via EXTRACT (F).',
        descriptionAr:
          'ظل ساسكي +K — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.',
        buyPrice: 0,
        sellPrice: 0,
        quantity: 1,
        stats: { damage: sasukeTpl.attackPower, weightKg: 0 },
        specialAbility: null,
      },
      obtained: hadSasukeShadow,
      chanceLabelAr: hadSasukeShadow
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
    });

    const guaranteedCoins = 1500;
    const xpEarned = 450;
    this.sasukeClearCount += 1;
    this.unlockedAchievements.add('ach-sasuke-slayer');
    const grantedSasukeCoins = this.grantEarnedCoins(guaranteedCoins);
    const effectiveSasukeXp = this.xpBoost2xRemainingSec > 0 ? xpEarned * 2 : xpEarned;
    const leveledUp = this.grantXp(xpEarned, true);
    this.recordDailyMetric('defeat_bosses', 1);
    const sasukeCollectedCount = (dropRoll.swordDropped ? 1 : 0) + dropRoll.eyesDropped;
    if (sasukeCollectedCount > 0) this.recordDailyMetric('collect_resources', sasukeCollectedCount);

    const obtainedSummary: string[] = [];
    if (dropRoll.swordDropped) obtainedSummary.push('سيف ساسكي');
    if (dropRoll.eyesDropped > 0) obtainedSummary.push('عين الشارينغان');
    this.callbacks.onToast(
      spawnedSasukeRemnant
        ? 'هزمت ساسكي أوتشيها! اقترب من بقايا ظله واضغط F (EXTRACT) لاستخراج Sasuke Shadow K+ (مضمون 100%)!'
        : obtainedSummary.length > 0
          ? `هزمت ساسكي أوتشيها! حصلت على: ${obtainedSummary.join(' + ')}`
          : `هزمت ساسكي أوتشيها! (+${grantedSasukeCoins.toLocaleString('en-US')} د.س · حاول مجدداً لإسقاط السيف أو الشارينغان)`,
    );

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onProgressChanged(true);
    this.emitHud();

    const rewards: BossVictoryRewards = {
      bossId: 'sasuke-boss',
      isFirstClear: false,
      guaranteedCoins: grantedSasukeCoins,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: grantedSasukeCoins,
      shadowShardsEarned: 0,
      xpEarned: effectiveSasukeXp,
      newLevel: this.level,
      leveledUp,
      dropEntries,
      titleAr: 'هزيمة ساسكي أوتشيها · SASUKE UCHIHA',
      accentTheme: 'crimson',
      footerSummaryAr: spawnedSasukeRemnant
        ? 'اقترب من بقايا ظل ساسكي واضغط F (EXTRACT) لاستخراجه بنسبة 100% وإضافته للحقيبة وقائمة الظلال!'
        : 'اجمع سيف ساسكي (7%) و3 عيون شارينغان (15% لكل عين) لفتح Sasuke Shadow K+ أو استخرجه مباشرة!',
    };
    this.callbacks.onBossVictory(rewards);
  }

  private handleGojoBossDefeated(defeatPos: THREE.Vector3): void {
    if (
      this.gojoRunRewardClaimed ||
      this.gojoBoss.getStatus() !== 'defeated' ||
      this.gojoBoss.getHp() > 0
    ) {
      return;
    }

    if (!this.activeGojoRunId) {
      this.bossRewardRunSeq += 1;
      this.activeGojoRunId = `gojo-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    }
    const runRewardId = this.activeGojoRunId;
    if (this.claimedBossShardRewardIds.has(runRewardId)) {
      this.gojoRunRewardClaimed = true;
      return;
    }

    // Strict per-defeat idempotency: lock claim & record rewardId BEFORE awarding XP/Coins/Outfit/Ability
    this.gojoRunRewardClaimed = true;
    this.claimedBossShardRewardIds.add(runRewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.activeGojoRunId = null;

    this.unlimitedVoidOverlayTimer = 0;
    this.unlimitedVoidOverlayState = null;
    this.playerVoidOverlayDelayTimer = 0;
    this.pendingPlayerVoidOverlayState = null;
    this.gojoInfinityCineTimer = 0;
    this.audio.stopGojoInfinityAudio();

    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();
    this.combatVfx.spawnBossDefeatPulse(defeatPos, true);
    this.combatVfx.spawnGojoInfinityPulse(defeatPos);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري · سقوط M-RANK GOJO!', 0.34);
    this.cameraShake = Math.max(this.cameraShake, 0.56);

    const hadGojoShadow = this.shadows.hasGojoShadow();
    const gojoRemnantPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();
    gojoRemnantPos.y = GOJO_ARENA_FLOOR_Y;
    const spawnedGojoRemnant = !hadGojoShadow
      ? this.shadows.spawnBossRemnant(GOJO_BOSS_SOURCE_ID, gojoRemnantPos, false)
      : false;
    if (spawnedGojoRemnant) {
      this.audio.playShadowRemnantAppear();
    }

    const guaranteedCoins = 1_000_000;
    const xpEarned = 6_000;
    this.gojoClearCount += 1;
    const wasItachiUnlocked = this.itachiArena.isUnlocked();
    this.itachiArena.setUnlocked(true);
    if (!wasItachiUnlocked) {
      this.callbacks.onGateAppeared?.('ظهرت بوابة إيتاتشي · السوسانو القرمزي (M+)!');
    }
    const newlyUnlockedInfinity = !this.infinityAbilityUnlocked;
    this.infinityAbilityUnlocked = true;

    const existingOutfitIdx = this.inventory.findIndex((i) => i.id === GOJO_OUTFIT_ID);
    const alreadyOwnedOutfit = existingOutfitIdx !== -1;
    if (!alreadyOwnedOutfit) {
      const grantedOutfit: GameItem = {
        ...GOJO_OUTFIT_ITEM,
        stats: { ...GOJO_OUTFIT_ITEM.stats },
        specialAbility: GOJO_OUTFIT_ITEM.specialAbility
          ? { ...GOJO_OUTFIT_ITEM.specialAbility }
          : null,
        quantity: 1,
      };
      this.inventory.unshift(grantedOutfit);
      this.hudInventoryDirty = true;
      this.callbacks.onItemCollected(grantedOutfit, 1);
    } else {
      const existingOutfit = this.inventory[existingOutfitIdx];
      existingOutfit.category = 'hoodie';
      existingOutfit.name = GOJO_OUTFIT_ITEM.name;
      existingOutfit.nameAr = GOJO_OUTFIT_ITEM.nameAr;
      existingOutfit.description = GOJO_OUTFIT_ITEM.description;
      existingOutfit.descriptionAr = GOJO_OUTFIT_ITEM.descriptionAr;
      existingOutfit.stats = {
        ...existingOutfit.stats,
        bonusHp: Math.max(
          GOJO_OUTFIT_ITEM.stats.bonusHp ?? 20_000,
          existingOutfit.stats?.bonusHp ?? 0,
        ),
      };
      existingOutfit.quantity = Math.max(1, existingOutfit.quantity || 1);
      this.hudInventoryDirty = true;
    }

    const alreadyOwnedGojoSword = this.inventory.some((i) => i.id === GOJO_SWORD_ID);
    const gojoSwordDropped = rollGojoSwordDrop(
      Math.random,
      this.luckBoost2xRemainingSec > 0 ? 2 : 1,
    );
    const obtainedGojoSword = gojoSwordDropped && !alreadyOwnedGojoSword;
    if (obtainedGojoSword) {
      const addedGojoSword = this.addItemToInventory(GOJO_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(addedGojoSword, 1);
    }

    const grantedGojoCoins = this.grantEarnedCoins(guaranteedCoins);
    const effectiveGojoXp = this.xpBoost2xRemainingSec > 0 ? xpEarned * 2 : xpEarned;
    const leveledUp = this.grantXp(xpEarned, true);
    this.syncPlayerDerivedStats(true);
    this.recordDailyMetric('defeat_bosses', 1);
    if (!alreadyOwnedOutfit || obtainedGojoSword) {
      this.recordDailyMetric(
        'collect_resources',
        (!alreadyOwnedOutfit ? 1 : 0) + (obtainedGojoSword ? 1 : 0),
      );
    }

    const gojoTpl = SHADOW_TEMPLATES[GOJO_BOSS_SOURCE_ID];
    const gojoAtkText = GOJO_SHADOW_BASE_ATTACK.toLocaleString('en-US');
    const dropEntries: BossRewardDropEntry[] = [
      {
        item: { ...GOJO_OUTFIT_ITEM },
        obtained: true,
        chanceLabelAr: alreadyOwnedOutfit
          ? 'مضمون 100% · مملوك في حقيبتك (+20,000 صحة)'
          : 'مكافأة مضمونة 100% · +20,000 صحة إضافية دون تطوير',
      },
      {
        item: { ...GOJO_SWORD_ITEM },
        obtained: obtainedGojoSword,
        chanceLabelAr: alreadyOwnedGojoSword
          ? '50% احتمال سقوط · مملوك مسبقاً'
          : obtainedGojoSword
            ? '50% احتمال سقوط · تم الحصول على سيف غوجو M+!'
            : '50% احتمال سقوط · لم يسقط هذه المرة',
      },
      {
        item: {
          id: GOJO_SHADOW_ID,
          name: gojoTpl.nameEn,
          nameAr: gojoTpl.nameAr,
          rarity: 'Legendary',
          rarityAr: gojoTpl.rankAr,
          category: 'other',
          description: `GOJO SHADOW M+ (${gojoAtkText} base damage) — guaranteed 100% extraction via EXTRACT (F).`,
          descriptionAr:
            `ظل غوجو M+ بضرر أساسي ${gojoAtkText} — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.`,
          buyPrice: 0,
          sellPrice: 0,
          quantity: 1,
          stats: { damage: GOJO_SHADOW_BASE_ATTACK, weightKg: 0 },
          specialAbility: null,
        },
        obtained: hadGojoShadow,
        chanceLabelAr: hadGojoShadow
          ? '100% مضمون · مملوك مسبقاً'
          : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
      },
    ];

    this.callbacks.onToast(
      obtainedGojoSword
        ? `هزمت M-RANK GOJO! +${grantedGojoCoins.toLocaleString('en-US')} عملة + لباس غوجو (+20,000 صحة) + سيف غوجو – رتبة M+ (10M ضرر)!`
        : spawnedGojoRemnant
          ? `هزمت M-RANK GOJO! +${grantedGojoCoins.toLocaleString('en-US')} عملة · اضغط F (EXTRACT) لاستخراج GOJO SHADOW!`
          : newlyUnlockedInfinity
            ? `هزمت M-RANK GOJO! حصلت على ${grantedGojoCoins.toLocaleString('en-US')} عملة ولباس غوجو (+20,000 صحة) وقدرة INFINITY (Z)!`
            : `هزمت M-RANK GOJO! (+${grantedGojoCoins.toLocaleString('en-US')} د.س و+${effectiveGojoXp.toLocaleString('en-US')} XP · يعاد إحياء غوجو قريباً)`,
    );

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onProgressChanged(true);
    this.emitHud();

    const rewards: BossVictoryRewards = {
      bossId: 'm-rank-gojo',
      isFirstClear: newlyUnlockedInfinity || !alreadyOwnedOutfit || obtainedGojoSword,
      guaranteedCoins: grantedGojoCoins,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: grantedGojoCoins,
      shadowShardsEarned: 0,
      xpEarned: effectiveGojoXp,
      newLevel: this.level,
      leveledUp,
      dropEntries,
      titleAr: 'هزيمة M-RANK GOJO · غوجو ساتورو',
      accentTheme: 'cyan',
      footerSummaryAr: obtainedGojoSword
        ? 'تم تسليم 1,000,000 عملة ولباس غوجو (+20,000 صحة إضافية دون تطوير) وسيف غوجو – رتبة M+ (ضرر 10M ويصل إلى 30M بالتطوير الأخير) وحفظها في الحقيبة!'
        : spawnedGojoRemnant
          ? `تم تسليم 1,000,000 عملة ولباس غوجو (+20,000 صحة) — واقترب من بقايا ظل غوجو واضغط F (EXTRACT) لاستخراجه بنسبة 100%!`
          : 'تم تسليم 1,000,000 عملة ولباس غوجو (+20,000 صحة إضافية دون تطوير) وتثبيت قدرة INFINITY (Z)، وسيُعاد إحياء غوجو تلقائياً للمواجهة مجدداً.',
    };
    this.callbacks.onBossVictory(rewards);
  }

  private handleElementalBossDefeated(defeatPos: THREE.Vector3): void {
    if (
      this.elementalRunRewardClaimed ||
      this.elementalBoss.getStatus() !== 'defeated' ||
      this.elementalBoss.getHp() > 0
    ) {
      return;
    }

    if (!this.activeElementalRunId) {
      this.bossRewardRunSeq += 1;
      this.activeElementalRunId = `elem-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
    }
    const runRewardId = this.activeElementalRunId;
    if (this.claimedBossShardRewardIds.has(runRewardId)) {
      this.elementalRunRewardClaimed = true;
      return;
    }

    // Strict per-defeat idempotency: lock claim & record token BEFORE rolling/granting XP & drops
    this.elementalRunRewardClaimed = true;
    this.claimedBossShardRewardIds.add(runRewardId);
    if (this.claimedBossShardRewardIds.size > 250) {
      const oldest = this.claimedBossShardRewardIds.values().next().value;
      if (oldest) this.claimedBossShardRewardIds.delete(oldest);
    }
    this.activeElementalRunId = null;

    const worldDefeatPos = (
      this.inGojoVoidDomain && this.gojoVoidDomainState
        ? this.gojoVoidDomainState.targetReturnPos
        : defeatPos
    ).clone();

    this.audio.playBossDefeatCollapse();
    this.audio.playVictoryFanfare();
    this.combatVfx.spawnWaterTidalBurst(defeatPos, 7.2);
    this.combatVfx.spawnLightningThunderCombo(defeatPos, 3, 5.5);
    this.triggerImpactFrame('boss-defeat', 'انتصار أسطوري · سقوط وحش العناصر!', 0.34);
    this.cameraShake = Math.max(this.cameraShake, 0.56);

    const hadElementalShadow = this.shadows.hasOwnedShadowBySource(ELEMENTAL_BOSS_SOURCE_ID);
    const elemRemnantPos = worldDefeatPos.clone();
    elemRemnantPos.y = Math.max(0.08, elemRemnantPos.y);
    const spawnedElemRemnant = !hadElementalShadow
      ? this.shadows.spawnBossRemnant(ELEMENTAL_BOSS_SOURCE_ID, elemRemnantPos, false)
      : false;
    if (spawnedElemRemnant) {
      this.audio.playShadowRemnantAppear();
    }

    const dropRoll = rollElementalMonsterDrops(Math.random, this.luckBoost2xRemainingSec > 0 ? 2 : 1);
    const dropEntries: BossRewardDropEntry[] = [];

    if (dropRoll.swordDropped) {
      this.addItemToInventory(ELEMENTAL_SWORD_ITEM, 1);
      this.callbacks.onItemCollected(ELEMENTAL_SWORD_ITEM, 1);
      this.elementalBoss.spawnGroundDrops([{ ...ELEMENTAL_SWORD_ITEM }], worldDefeatPos, () => {
        this.audio.playCoin();
      });
    }
    dropEntries.push({
      item: { ...ELEMENTAL_SWORD_ITEM },
      obtained: dropRoll.swordDropped,
      chanceLabelAr: 'احتمال السقوط 5% · تكلفة الدمـج 800,000 عملة',
    });

    const elemTpl = SHADOW_TEMPLATES[ELEMENTAL_BOSS_SOURCE_ID];
    dropEntries.push({
      item: {
        id: ELEMENTAL_SHADOW_ID,
        name: elemTpl.nameEn,
        nameAr: elemTpl.nameAr,
        rarity: 'Legendary',
        rarityAr: elemTpl.rankAr,
        category: 'other',
        description: 'Elemental Monster Shadow — guaranteed 100% extraction via EXTRACT (F).',
        descriptionAr:
          'ظل وحش العناصر الأربعة — يُستخرج بنسبة 100% عبر EXTRACT ويُضاف للحقيبة وقائمة الظلال.',
        buyPrice: 0,
        sellPrice: 0,
        quantity: 1,
        stats: { damage: elemTpl.attackPower, weightKg: 0 },
        specialAbility: null,
      },
      obtained: hadElementalShadow,
      chanceLabelAr: hadElementalShadow
        ? '100% مضمون · مملوك مسبقاً'
        : '100% مضمون · اقترب واضغط F (EXTRACT) لاستخراجه',
    });

    const effectiveElementalXp =
      this.xpBoost2xRemainingSec > 0 ? ELEMENTAL_XP_REWARD * 2 : ELEMENTAL_XP_REWARD;
    this.elementalClearCount += 1;
    const leveledUp = this.grantXp(ELEMENTAL_XP_REWARD, true);
    this.recordDailyMetric('defeat_bosses', 1);
    if (dropRoll.swordDropped) this.recordDailyMetric('collect_resources', 1);

    this.callbacks.onToast(
      spawnedElemRemnant
        ? `هزمت وحش العناصر الأربعة! اقترب واضغط F (EXTRACT) لاستخراج ظله (مضمون 100%)!`
        : dropRoll.swordDropped
          ? `هزمت وحش العناصر الأربعة (+${effectiveElementalXp.toLocaleString('en-US')} XP)! وسقط سيف ELEMENTAL SWORD النادر!`
          : `هزمت وحش العناصر الأربعة (+${effectiveElementalXp.toLocaleString('en-US')} XP)! يعاد ظهوره تلقائياً بعد 5 ثوانٍ.`,
    );

    this.evaluatePlayerRankPromotions(true);
    this.callbacks.onProgressChanged(true);
    this.emitHud();

    const rewards: BossVictoryRewards = {
      bossId: 'elemental-monster',
      isFirstClear: false,
      guaranteedCoins: 0,
      bonusCoinsWon: false,
      bonusCoinsAmount: 0,
      bonusCoins10kWon: false,
      bonusCoins50kWon: false,
      totalCoinsEarned: 0,
      shadowShardsEarned: 0,
      xpEarned: effectiveElementalXp,
      newLevel: this.level,
      leveledUp,
      dropEntries,
      titleAr: 'هزيمة وحش العناصر الأربعة · ELEMENTAL MONSTER',
      accentTheme: 'cyan',
      footerSummaryAr: spawnedElemRemnant
        ? 'اقترب من بقايا ظل وحش العناصر واضغط F (EXTRACT) لاستخراجه بنسبة 100% وإضافته للحقيبة وقائمة الظلال!'
        : 'حصلت على 1,000 XP لهذه الهزيمة (مع منع التكرار)، واحتمال سقوط نصل العناصر 5% بتكلفة دمج 800,000 عملة، ويعاد ظهور الوحش تلقائياً بلا حدود!',
    };
    this.callbacks.onBossVictory(rewards);
  }

  public triggerDodge(): void {
    if (
      this.mode !== 'playing' ||
      this.bossDefeatCinematicTimer > 0 ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked()
    ) {
      return;
    }
    if (this.shadows.isFoundingSummonCinematicActive()) return;
    if (this.inSecondBossWorld && this.darknessKing.isIntroActive()) {
      return;
    }
    if (
      this.dodgeCooldown > 0.05 ||
      this.character.getGuardianComboState().active ||
      this.character.getGuardianThunderState().active
    ) {
      return;
    }

    if (this.character.triggerDodge()) {
      this.markActiveGameplayInput();
      this.consumeEnergy(7);
      this.dodgeTimer = 0.34;
      this.dodgeCooldown = 0.72;
      const kbForward =
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const kbStrafe =
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      const forwardInput = THREE.MathUtils.clamp(kbForward + this.virtualMoveY, -1, 1);
      const strafeInput = THREE.MathUtils.clamp(kbStrafe + this.virtualMoveX, -1, 1);
      if (Math.hypot(forwardInput, strafeInput) > 0.12) {
        _camForward.set(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw)).normalize();
        _camRight.set(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw)).normalize();
        this.dodgeDir
          .set(0, 0, 0)
          .addScaledVector(_camForward, forwardInput)
          .addScaledVector(_camRight, strafeInput)
          .normalize();
        this.playerRotY = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
        this.character.root.rotation.y = this.playerRotY;
      } else {
        const fwdX = Math.sin(this.playerRotY);
        const fwdZ = Math.cos(this.playerRotY);
        this.dodgeDir.set(fwdX, 0, fwdZ).normalize();
      }
      this.audio.resume();
      this.audio.playDodge();
      this.combatVfx.spawnFootstepDust(
        this.playerPos,
        true,
        this.currentSurface === 'grass' ? 0xcac0a2 : 0xe4dccb,
      );
      this.emitHud();
    }
  }

  public triggerJump(): void {
    if (
      this.mode !== 'playing' ||
      this.rescuePhase !== 'idle' ||
      this.bossGateEntryPhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked() ||
      !this.isGrounded ||
      this.shadows.isFoundingSummonCinematicActive() ||
      (this.inSecondBossWorld && this.darknessKing.isIntroActive()) ||
      this.character.getGuardianComboState().active ||
      this.character.getGuardianThunderState().active
    ) {
      return;
    }
    if (this.isSittingOnSofa) {
      this.standUpFromSofa();
    }
    this.consumeEnergy(4);
    this.markActiveGameplayInput();
    this.playerVel.y = 6.6;
    this.isGrounded = false;
    this.audio.resume();
    this.audio.playJump();
  }

  public setVirtualMove(x: number, y: number): void {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveY = THREE.MathUtils.clamp(y, -1, 1);
    if (Math.hypot(this.virtualMoveX, this.virtualMoveY) > 0.08) {
      this.markActiveGameplayInput();
    }
  }

  public setVirtualSprint(sprinting: boolean): void {
    this.virtualSprint = sprinting;
  }

  public addVirtualLookDelta(dx: number, dy: number): void {
    if (
      this.mode !== 'playing' ||
      this.rescuePhase !== 'idle' ||
      this.shadows.isFoundingSummonCinematicActive()
    ) {
      return;
    }
    if (Math.hypot(dx, dy) > 0.5) {
      this.markActiveGameplayInput();
    }
    const sens = 0.0042 * this.settings.mouseSensitivity;
    this.cameraYaw -= dx * sens;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * sens, -0.18, 1.05);
  }

  private applyPlayerDamage(rawAmount: number, reasonAr: string): void {
    if (
      (this.isOwnerAccount && this.ownerGodMode) ||
      this.rescuePhase !== 'idle' ||
      this.secondGateTransitionPhase !== 'idle' ||
      this.isRagnaAmbushLocked() ||
      this.dodgeTimer > 0 ||
      this.bossDefeatCinematicTimer > 0 ||
      this.giantInvasion.isCinematicLocked() ||
      this.shadows.isFoundingSummonCinematicActive() ||
      (this.inSecondBossWorld && this.darknessKing.isIntroActive())
    ) {
      return;
    } // Invulnerability frames while owner god-mode, rescued, transitioning, dodging, or during boss/summon cinematics
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return;
    }
    const nowMs = performance.now();
    if (nowMs - this.lastPlayerDamageAtMs > PLAYER_BURST_WINDOW_MS) {
      this.recentPlayerBurstDamage = 0;
    }
    const mitigation = computeMitigatedPlayerDamage({
      rawAmount,
      defFlat: this.getTotalDefense(),
      defPct: this.getDefensePercent(),
      maxHp: this.maxHp,
      currentHp: this.hp,
      recentBurstDamage: this.recentPlayerBurstDamage,
    });
    const mitigated = mitigation.mitigated;
    if (mitigated <= 0) {
      return;
    }
    this.lastPlayerDamageAtMs = nowMs;
    this.recentPlayerBurstDamage += mitigated;
    this.hp = Math.max(0, this.hp - mitigated);
    this.cameraShake = Math.max(this.cameraShake, 0.25);
    this.audio.playHurt(mitigated / Math.max(1, this.maxHp));

    if (this.hp <= 0) {
      this.lastPlayerDamageAtMs = 0;
      this.recentPlayerBurstDamage = 0;
      this.audio.stopGojoInfinityAudio();
      this.playerInfinityActiveTimer = 0;
      this.playerInfinityPulseAccum = 0;
      this.character.setPlayerInfinityActive(false);
      this.unlimitedVoidOverlayTimer = 0;
      this.unlimitedVoidOverlayState = null;
      this.playerVoidOverlayDelayTimer = 0;
      this.pendingPlayerVoidOverlayState = null;
      if (this.inGojoVoidDomain) {
        this.exitGojoVoidDomain('player_defeated');
      }
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
      this.playerSlowTimer = 0;
      this.playerSlowMult = 1;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.cameraShake = 0;
      this.movementState = 'idle';
      this.resetRescueSequenceState();
      this.character.resetCombatPose();
      this.dodgeTimer = 0;
      this.comboTargetPos = null;
      this.comboJumpTriggered = false;
      this.comboCamBlend = 0;
      this.animeComboTarget = null;
      this.animeCamBlend = 0;
      this.animeStrikeCount = 0;
      this.executionTarget = null;
      this.thunderTarget = null;
      this.brooksComboTarget = null;
      this.brooksJumpTriggered = false;
      this.brooksCamBlend = 0;
      this.impactFrame = null;
      this.impactFrameTimer = 0;
      if (this.inBossArena) {
        this.exitBossArena();
        this.callbacks.onToast('سقطت أمام العمالقة · تمت إعادتك إلى المدينة واستعادة صحتك');
      } else if (this.inSecondBossWorld) {
        this.darknessKingIntroSeen = true;
        this.exitSecondBossWorld(false);
        this.callbacks.onToast('سقطت في عالم ملك الظلام · تمت إعادتك إلى المدينة واستعادة صحتك');
      } else if (this.inAstralDimension) {
        this.exitAstralDimension();
        this.callbacks.onToast(
          'سقطت في العالم البُعدي · تمت إعادتك إلى المدينة وحفظ صحة ASTRAL TITAN المتبقية',
        );
      } else if (this.inRagnaArena) {
        this.exitRagnaArena();
        this.callbacks.onToast('سقطت أمام راغنا · تمت إعادتك إلى المدينة واستعادة صحتك');
      } else if (this.inKPlusGateArena) {
        this.exitKPlusGateArena(true);
        this.callbacks.onToast('سقطت داخل بوابة K+ · تمت إعادتك إلى المدينة واستعادة صحتك');
      } else if (this.inItachiArena) {
        if (this.inItachiBossUpdate) {
          this.pendingItachiDeathRespawn = true;
        } else {
          this.completeItachiDeathRespawn();
        }
      } else if (this.inMuzanTunnel) {
        this.exitMuzanTunnel();
        this.callbacks.onToast('سقطت أمام موزان في النفق السري · تمت إعادتك إلى المدينة واستعادة صحتك');
      } else if (this.inRandomGateWorld) {
        this.exitRandomGateWorld(false, 'defeated');
      } else if (this.inCityConquest) {
        this.exitCityConquest('defeated');
      } else if (this.citadel.isInsideUpperFloor()) {
        const cpFloor = this.citadel.getCheckpointFloor();
        this.teleportToCitadelFloor(cpFloor);
        this.callbacks.onToast(
          `سقطت داخل القلعة · تمت إعادتك إلى نقطة التقدم (الطابق ${cpFloor}) دون خسارة تقدمك!`,
        );
      } else {
        this.standUpFromSofa();
        if (this.activeHomeId !== 'default' && this.ownedHouses.has(this.activeHomeId)) {
          const spawn = getHouseInsideSpawn(this.activeHomeId);
          this.playerPos.set(spawn.x, spawn.y, spawn.z);
          this.playerVel.set(0, 0, 0);
          this.character.root.position.copy(this.playerPos);
          this.callbacks.onToast(
            `تمت استعادة وعيك داخل ${getHouseSpec(this.activeHomeId).nameAr}`,
          );
        } else {
          this.playerPos.set(0, 0.12, 16);
          this.playerVel.set(0, 0, 0);
          this.character.root.position.copy(this.playerPos);
          this.callbacks.onToast('تمت استعادة وعيك في ساحة الياسمين');
        }
      }
    } else {
      if (this.inBossArena && this.firstGuardian.status === 'fighting' && this.firstGuardian.phase === 2) {
        const isElectricHit = /صاعقة|تفريغ|كهرب/.test(reasonAr);
        this.consumeEnergy(isElectricHit ? 8 : 5);
      }
      this.callbacks.onToast(`${reasonAr} (-${mitigated} صحة)`);
      if (this.hp > 0 && this.hp <= this.maxHp * 0.28) {
        this.maybeTriggerAutomaticRescue();
      }
    }
    this.emitHud();
  }

  private emitProjectedDamage(
    worldPos: THREE.Vector3,
    damage: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ): void {
    let yOffset = 1.85;
    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const k = this.gojoVoidDomainState.targetKind;
      yOffset =
        k === 'boss'
          ? this.firstGuardian.getLabelHeight() * 0.65
          : k === 'darkness_boss'
            ? 5.4
            : k === 'astral_boss'
              ? 4.6
              : k === 'ragna_boss'
                ? 3.85
                : k === 'kplus_boss'
                  ? 3.2
                  : k === 'itachi_boss'
                    ? 3.5
                    : k === 'elemental_boss'
                    ? 3.3
                    : k === 'sasuke_boss' || k === 'gojo_boss' || k === 'muzan_boss' || k === 'toji_boss' || k === 'city_conquest_king'
                      ? 2.45
                      : 1.95;
    } else if (this.inBossArena) {
      if (worldPos === this.firstGuardian.position) {
        yOffset = this.firstGuardian.getLabelHeight() * 0.65;
      } else {
        for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
          if (worldPos === this.giantInvasion.allGiants[i].position) {
            yOffset = this.giantInvasion.allGiants[i].rig.heightMeters * 0.68;
            break;
          }
        }
      }
    } else if (this.inSecondBossWorld) {
      if (worldPos === this.darknessKing.position) {
        yOffset = 5.4;
      } else {
        yOffset = 1.9;
      }
    } else if (this.inAstralDimension) {
      yOffset = 4.6;
    } else if (this.inRagnaArena) {
      yOffset = 3.85;
    } else if (this.inMuzanTunnel) {
      yOffset = 2.45;
    } else if (this.inKPlusGateArena) {
      yOffset = 3.2;
    } else if (this.inCityConquest) {
      yOffset = 2.65;
    } else if (
      this.sasukeBoss.isPlayerNearArena(this.playerPos) &&
      worldPos.distanceToSquared(this.sasukeBoss.getCombatPosition(_sasukePosTmp)) < 0.04
    ) {
      yOffset = 2.05;
    } else if (
      this.elementalBoss.isPlayerNearArena(this.playerPos) &&
      worldPos.distanceToSquared(this.elementalBoss.getCombatPosition(_elementalPosTmp)) < 0.04
    ) {
      yOffset = 4.2;
    } else if (
      this.gojoBoss.isPlayerNearArena(this.playerPos) &&
      worldPos.distanceToSquared(this.gojoBoss.getCombatPosition(_gojoPosTmp)) < 0.04
    ) {
      yOffset = 2.15;
    } else if (
      this.astralTitan.isAlive() &&
      !this.astralTitan.inDimension &&
      worldPos.distanceToSquared(this.astralTitan.getCombatPosition(_astralPosTmp)) < 0.09
    ) {
      yOffset = 3.8;
    }
    _projVec.set(worldPos.x, worldPos.y + yOffset, worldPos.z);
    _projVec.project(this.camera);
    if (_projVec.z >= 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const screenX = ((_projVec.x + 1) * 0.5) * w + (Math.random() - 0.5) * 30;
    const screenY = ((-_projVec.y + 1) * 0.5) * h - 10;
    this.callbacks.onFloatingDamage({
      id: this.floatingDmgId++,
      damage,
      labelAr,
      kind,
      screenX,
      screenY,
      createdAt: Date.now(),
    });
  }

  private resolveMeleeHit(
    attackKind: 'normal' | 'combo' | 'special',
    comboStep: number,
    specialId: SwordAbilitySpec['id'] | null,
  ): void {
    const sword = this.getEquippedSword();
    if (!sword) return;
    const isVoidSword = sword.id === VOID_DESTROYER_SWORD_ID;
    const isInfinitySword = sword.id === INFINITY_SWORD_ID;
    const isIronChainSword = sword.id === IRON_CHAIN_SWORD_ID;
    const isDimensionCutterSword = sword.id === DIMENSION_CUTTER_SWORD_ID;
    const isRagnaSword = sword.id === RAGNA_SWORD_ID;
    const isTojiSword = sword.id === TOJI_CURSED_SWORD_ID;
    const isElementalSword = sword.id === ELEMENTAL_SWORD_ID;
    const isMuzanTwinSword = sword.id === MUZAN_TWIN_BLADES_ID;
    const isGojoSword = sword.id === GOJO_SWORD_ID;
    const bypassReductions =
      sword.id === DARKNESS_KING_SWORD_ID ||
      sword.id === ODO_SWORD_ID ||
      sword.id === CITADEL_SSS_SOVEREIGN_SWORD_ID ||
      sword.id === ASTRAL_TITAN_SWORD_ID ||
      isRagnaSword ||
      isTojiSword ||
      isElementalSword ||
      isMuzanTwinSword ||
      isGojoSword ||
      sword.id === TOTSUKA_SWORD_ID ||
      isVoidSword ||
      isDimensionCutterSword;

    const maxRange =
      specialId === 'ragna-heaven-inversion'
        ? 6.2
        : specialId === 'toji-inverted-spear'
          ? 5.9
          : specialId === 'dimension-cutter-rift' || specialId === 'iron-chain-tempest'
        ? 5.8
        : specialId === 'void-destroyer-cataclysm' || specialId === 'elemental-lightning-thunder' || specialId === 'muzan-crimson-twin-storm' || specialId === 'gojo-limitless-slash'
          ? 5.6
          : specialId === 'odo-sovereign-slash' || specialId === 'citadel-sss-sovereign-slash'
            ? 5.4
            : specialId === 'darkness-king-combo'
              ? 4.9
              : specialId === 'infinity-ten-slash'
                ? 4.8
                : specialId === 'seismic-lava-smash' || specialId === 'darkness-abyss-rend'
                  ? 4.6
                  : specialId === 'shadow-phantom-strike'
                    ? 4.3
                    : specialId === 'abyssal-void-cleave'
                      ? 4.2
                      : specialId === 'katana-iaido-slash'
                        ? 4.0
                        : specialId === 'jump-combo'
                          ? 3.9
                          : specialId === 'crimson-blood-slash'
                            ? 3.8
                            : specialId === 'brooks-fire-combo'
                              ? 3.7
                              : specialId === 'whirlwind'
                                ? 3.55
                                : specialId === 'crescent-wave'
                                  ? 3.4
                                  : specialId === 'guardian-execution'
                                    ? 3.1
      : isRagnaSword || isGojoSword
        ? 4.8
        : isTojiSword || isIronChainSword
          ? 4.6
          : isMuzanTwinSword
            ? 4.4
            : isElementalSword
              ? 3.95
              : isDimensionCutterSword
                ? 3.8
                : isInfinitySword
                  ? 3.6
                  : isVoidSword
                    ? comboStep === 2
                      ? 3.55
                      : 3.25
                    : 2.9;
    const fwdX = Math.sin(this.playerRotY);
    const fwdZ = Math.cos(this.playerRotY);

    const baseDamage = Math.max(1, getEffectiveSwordDamage(sword) || 8);
    let multiplier = 1.0;
    let labelAr = '';
    if (attackKind === 'special' && sword.specialAbility) {
      if (specialId === 'infinity-ten-slash') {
        const hitNum = Math.max(1, Math.min(10, comboStep));
        multiplier = (hitNum === 10 ? 0.85 : 0.42 + hitNum * 0.02) * this.getSpecialEnergyMultiplier();
        labelAr = hitNum === 10 ? 'ضربة اللانهاية الختامية (10/10)!' : `ضربة اللانهاية ${hitNum}/10`;
      } else if (specialId === 'muzan-crimson-twin-storm') {
        const hitNum = Math.max(1, Math.min(10, comboStep));
        multiplier = (hitNum === 10 ? 1.15 : 0.45 + hitNum * 0.04) * this.getSpecialEnergyMultiplier();
        labelAr =
          hitNum === 10
            ? 'عاصفة النصلين القرمزية (10/10)!'
            : `إعصار موزان المزدوج ${hitNum}/10`;
      } else if (specialId === 'elemental-lightning-thunder') {
        const hitNum = Math.max(1, Math.min(3, comboStep));
        const strikeMults = [0, 1.05, 1.32, 2.25];
        multiplier = (strikeMults[hitNum] ?? 1.2) * this.getSpecialEnergyMultiplier();
        labelAr =
          hitNum === 3
            ? 'عاصفة البرق والرعد الخاتمة (3/3)!'
            : hitNum === 2
              ? 'صاعقة الرعد الثانية (2/3)!'
              : 'ضربة البرق الأولى (1/3)';
      } else {
        multiplier = sword.specialAbility.damageMultiplier * this.getSpecialEnergyMultiplier();
        labelAr = sword.specialAbility.nameAr;
      }
    } else if (isMuzanTwinSword) {
      if (comboStep === 10) {
        multiplier = 1.75;
        labelAr = 'انفجار النصلين القرمزي (10/10)!';
      } else if (comboStep === 5) {
        multiplier = 1.32;
        labelAr = 'قاطعة النصلين المتقاطعة (5/10)!';
      } else {
        multiplier = 1.0 + Math.max(0, comboStep - 1) * 0.06;
        labelAr = `كومبو النصلين ${comboStep}/10`;
      }
    } else if (isElementalSword) {
      if (comboStep === 4) {
        multiplier = 1.85;
        labelAr = 'انفجار الطوفان المائي (WATER COMBO 4/4)!';
      } else if (comboStep === 3) {
        multiplier = 1.38;
        labelAr = 'دوامة المدّ المائي (WATER COMBO 3/4)!';
      } else if (comboStep === 2) {
        multiplier = 1.18;
        labelAr = 'انسياب الموج (WATER COMBO 2/4)';
      } else {
        multiplier = 1.0;
        labelAr = 'ضربة الماء (WATER COMBO 1/4)';
      }
    } else if (isVoidSword) {
      if (comboStep === 2) {
        multiplier = 1.35;
        labelAr = 'مقصلة برق الفراغ!';
      } else {
        multiplier = 1.0;
        labelAr = 'شقّ الفراغ';
      }
    } else if (isInfinitySword) {
      if (comboStep === 10) {
        multiplier = 1.65;
        labelAr = 'انفجار اللانهاية (10/10)!';
      } else {
        multiplier = 1.0 + Math.max(0, comboStep - 1) * 0.05;
        labelAr = `سلسلة اللانهاية ${comboStep}/10`;
      }
    } else if (isIronChainSword) {
      if (comboStep === 4) {
        multiplier = 1.65;
        labelAr = 'سحق السلسلة الحديدية!';
      } else if (comboStep === 3) {
        multiplier = 1.3;
        labelAr = 'التفاف السلسلة!';
      } else if (comboStep === 2) {
        multiplier = 1.15;
        labelAr = 'جلد الحديد';
      }
    } else if (isDimensionCutterSword) {
      if (comboStep === 4) {
        multiplier = 1.75;
        labelAr = 'انشطار الأبعاد!';
      } else if (comboStep === 3) {
        multiplier = 1.35;
        labelAr = 'شقّ الفضاء!';
      } else if (comboStep === 2) {
        multiplier = 1.18;
      }
    } else if (isGojoSword) {
      if (comboStep === 4) {
        multiplier = 1.75;
        labelAr = 'انفجار اللانهاية M+!';
      } else if (comboStep === 3) {
        multiplier = 1.35;
        labelAr = 'قاطعة الستة أعين!';
      } else if (comboStep === 2) {
        multiplier = 1.15;
      }
    } else if (comboStep === 3) {
      multiplier = 1.55;
      labelAr = 'ضربة قاضية!';
    } else if (comboStep === 2) {
      multiplier = 1.15;
    }

    const finalDamage = Math.max(1, Math.round(baseDamage * multiplier * this.getAttackMultiplier()));
    const isHeavy =
      attackKind === 'special' ||
      comboStep === 3 ||
      (isVoidSword && comboStep === 2) ||
      (isInfinitySword && comboStep === 10) ||
      (isMuzanTwinSword && (comboStep === 5 || comboStep === 10)) ||
      ((isIronChainSword || isDimensionCutterSword || isRagnaSword || isTojiSword || isElementalSword || isGojoSword) && comboStep === 4);
    const isAoe =
      specialId === 'ragna-heaven-inversion' ||
      specialId === 'toji-inverted-spear' ||
      specialId === 'muzan-crimson-twin-storm' ||
      specialId === 'void-destroyer-cataclysm' ||
      specialId === 'odo-sovereign-slash' ||
      specialId === 'darkness-king-combo' ||
      specialId === 'dimension-cutter-rift' ||
      specialId === 'iron-chain-tempest' ||
      specialId === 'elemental-lightning-thunder' ||
      specialId === 'gojo-limitless-slash' ||
      specialId === 'darkness-abyss-rend' ||
      specialId === 'whirlwind' ||
      specialId === 'jump-combo' ||
      specialId === 'seismic-lava-smash' ||
      specialId === 'abyssal-void-cleave' ||
      (isVoidSword && comboStep === 2) ||
      ((isIronChainSword || isRagnaSword || isTojiSword || isElementalSword || isGojoSword) && (comboStep === 3 || comboStep === 4)) ||
      (isDimensionCutterSword && comboStep === 4) ||
      (isInfinitySword && comboStep === 10) ||
      (isMuzanTwinSword && (comboStep === 5 || comboStep === 10));
    const isExecution = specialId === 'guardian-execution';
    const isBrooksCombo = specialId === 'brooks-fire-combo';
    const minDotRequired = isExecution || isBrooksCombo ? 0.12 : 0.08;
    const sparkHex =
      specialId === 'elemental-lightning-thunder'
        ? 0xfacc15
        : isElementalSword
          ? 0x22d3ee
          : specialId === 'ragna-heaven-inversion' ||
              isRagnaSword ||
              specialId === 'toji-inverted-spear' ||
              isTojiSword ||
              specialId === 'muzan-crimson-twin-storm' ||
              isMuzanTwinSword
            ? 0xf43f5e
        : specialId === 'dimension-cutter-rift' || isDimensionCutterSword
        ? 0x22d3ee
        : specialId === 'infinity-ten-slash' || isInfinitySword || specialId === 'gojo-limitless-slash' || isGojoSword
          ? 0x38bdf8
          : specialId === 'iron-chain-tempest' || isIronChainSword
            ? 0xf59e0b
            : specialId === 'darkness-abyss-rend' || sword.id === DARKNESS_SWORD_ID
              ? 0xd946ef
              : specialId === 'shadow-phantom-strike' || sword.id === SHADOW_SWORD_ID
                ? 0xa855f7
                : specialId === 'katana-iaido-slash' || sword.id === KATANA_SWORD_ID
                  ? 0x7dd3fc
                  : specialId === 'void-destroyer-cataclysm' || isVoidSword
                    ? 0xa855f7
                    : specialId === 'odo-sovereign-slash' || specialId === 'citadel-sss-sovereign-slash'
                      ? 0xf59e0b
                      : specialId === 'darkness-king-combo'
                        ? 0xd946ef
                        : specialId === 'seismic-lava-smash'
                          ? 0xff5a1f
                          : specialId === 'crimson-blood-slash'
                            ? 0xf43f5e
                            : specialId === 'abyssal-void-cleave'
                              ? 0xa855f7
                              : isBrooksCombo
                                ? 0xff6218
                                : isExecution || specialId === 'crescent-wave'
                                  ? 0x45e8ff
                                  : specialId === 'whirlwind' || specialId === 'jump-combo'
                                    ? 0xffcb57
                                    : 0xffcf70;

    if (specialId === 'jump-combo' || specialId === 'seismic-lava-smash') {
      const slamPos = _npcImpactTmp.set(
        this.playerPos.x + fwdX * 1.65,
        this.playerPos.y,
        this.playerPos.z + fwdZ * 1.65,
      );
      this.combatVfx.spawnJumpComboSlam(slamPos);
      this.cameraShake = Math.max(this.cameraShake, specialId === 'seismic-lava-smash' ? 0.48 : 0.42);
    }

    let hitSomething = false;
    let blockedSomething = false;
    let executionHitPos: THREE.Vector3 | null = null;
    const swordScale = this.getEquippedSwordAudioScale();

    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const targetPos = this.getGojoVoidTargetWorldPos();
      if (targetPos) {
        const dx = targetPos.x - this.playerPos.x;
        const dz = targetPos.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const reach = maxRange + this.gojoVoidDomainState.combatRadius * 0.9 + 0.6;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (dist <= reach && (isAoe || dist <= this.gojoVoidDomainState.combatRadius + 1.5 || dot >= (isExecution ? 0.14 : -0.08))) {
          const hitRes = this.applyGojoVoidDomainTargetHit(
            finalDamage,
            this.playerPos,
            isHeavy,
            labelAr,
            bypassReductions,
            attackKind,
            sparkHex,
            !isExecution,
          );
          if (hitRes.hitApplied) {
            hitSomething = true;
            if (hitRes.blocked) blockedSomething = true;
            executionHitPos = hitRes.hitPos ?? targetPos.clone();
          }
        }
      }
      if (hitSomething) {
        if (isExecution && executionHitPos) {
          this.combatVfx.spawnGuardianExecutionThrust(this.playerPos, this.playerRotY, executionHitPos);
          this.audio.playGuardianExecutionThrust();
          this.cameraShake = Math.max(this.cameraShake, 0.45);
          this.triggerImpactFrame('execution', 'إعدام الحارس!', 0.22);
        } else if (isBrooksCombo && executionHitPos) {
          this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, 'brooks-fire-combo');
          this.combatVfx.spawnBrooksFireImpact(executionHitPos);
          this.audio.playExplosionImpact(1.15);
          this.audio.playBrooksFireImpact();
          this.cameraShake = Math.max(this.cameraShake, 0.5);
          this.triggerImpactFrame('execution', 'ضربة بروكس النارية!', 0.24);
        } else if (blockedSomething) {
          this.audio.playBlockImpact(false, swordScale);
          this.audio.playSwordClash(swordScale);
        } else {
          this.audio.playSwordHit(attackKind, swordScale);
          if (attackKind === 'special' || comboStep === 3) {
            this.cameraShake = Math.max(this.cameraShake, 0.28);
          }
        }
      } else if (isExecution || isBrooksCombo) {
        this.audio.playSwordSwing(2);
      }
      return;
    }

    // 0. Titan Boss & Giant Invasion checks when inside Boss Arena
    if (this.inBossArena && this.firstGuardian.status === 'fighting') {
      const dx = this.firstGuardian.position.x - this.playerPos.x;
      const dz = this.firstGuardian.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const bossReach = maxRange + this.firstGuardian.getCombatRadius() * 0.85;
      const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
      if (dist <= bossReach && (isAoe || dist <= 2.4 || dot >= (isExecution ? 0.22 : -0.05))) {
        const res = this.firstGuardian.applyHit(
          finalDamage,
          this.playerPos,
          isHeavy,
          this.bossArena,
          this.bossCallbacks,
          () => this.startBossDefeatCinematic(),
          'other',
          bypassReductions,
        );
        if (res.hitApplied) {
          hitSomething = true;
          if (res.blocked) blockedSomething = true;
          executionHitPos = this.firstGuardian.position;
          if (!isExecution) {
            this.combatVfx.spawnHitSparks(this.firstGuardian.position, attackKind, sparkHex);
          }
          this.emitProjectedDamage(
            this.firstGuardian.position,
            res.finalDamage,
            res.blocked ? 'صدّ الحارس!' : labelAr,
            attackKind,
          );
        }
      }
    } else if (this.inBossArena && this.giantInvasion.isCombatActive()) {
      for (let i = 0; i < this.giantInvasion.allGiants.length; i++) {
        const g = this.giantInvasion.allGiants[i];
        if (g.status === 'defeated' || g.status === 'hidden' || g.status === 'emerging') continue;
        const dx = g.position.x - this.playerPos.x;
        const dz = g.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const reach = maxRange + g.radius * 0.9;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (dist <= reach && (isAoe || dist <= g.radius + 1.4 || dot >= (isExecution ? 0.2 : -0.05))) {
          const res = this.giantInvasion.applyHit(
            g.id,
            finalDamage,
            this.playerPos,
            isHeavy,
            this.bossArena,
            this.giantCallbacks,
          );
          if (res.appliedDamage > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? g.position;
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(g.position, attackKind, sparkHex);
            }
            this.emitProjectedDamage(g.position, res.appliedDamage, labelAr, attackKind);
            if (!isAoe) break;
          }
        }
      }
    } else if (this.inAstralDimension) {
      if (this.astralTitan.isFightable(true)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        const adx = aPos.x - this.playerPos.x;
        const adz = aPos.z - this.playerPos.z;
        const aDist = Math.hypot(adx, adz);
        const aReach = maxRange + this.astralTitan.getCombatRadius() + 0.65;
        const aDot = (adx / Math.max(0.01, aDist)) * fwdX + (adz / Math.max(0.01, aDist)) * fwdZ;
        if (aDist <= aReach && (isAoe || aDist <= 3.4 || aDot >= (isExecution ? 0.14 : -0.1))) {
          const res = this.astralTitan.applyHit(finalDamage, this.playerPos, this.astralHitCallbacks);
          if (res.appliedDamage > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? aPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(aPos, attackKind, 0xa855f7);
            }
            this.emitProjectedDamage(aPos, res.appliedDamage, labelAr, attackKind);
          }
        }
      }
    } else if (this.inRagnaArena) {
      if (this.ragnaBoss.isFightable(true)) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        const rdx = rPos.x - this.playerPos.x;
        const rdz = rPos.z - this.playerPos.z;
        const rDist = Math.hypot(rdx, rdz);
        const rReach = maxRange + this.ragnaBoss.getCombatRadius() + 0.6;
        const rDot = (rdx / Math.max(0.01, rDist)) * fwdX + (rdz / Math.max(0.01, rDist)) * fwdZ;
        if (rDist <= rReach && (isAoe || rDist <= 2.8 || rDot >= (isExecution ? 0.16 : -0.08))) {
          const applied = this.ragnaBoss.applyHit(finalDamage, this.playerPos, this.ragnaCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? rPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(rPos, attackKind, 0xf43f5e);
            }
            this.emitProjectedDamage(rPos, applied, labelAr, attackKind);
          }
        }
      }
    } else if (this.inMuzanTunnel) {
      if (this.muzanGuard.isFightable()) {
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        const mdx = mPos.x - this.playerPos.x;
        const mdz = mPos.z - this.playerPos.z;
        const mDist = Math.hypot(mdx, mdz);
        const mReach = maxRange + this.muzanGuard.getCombatRadius() + 0.5;
        const mDot = (mdx / Math.max(0.01, mDist)) * fwdX + (mdz / Math.max(0.01, mDist)) * fwdZ;
        if (mDist <= mReach && (isAoe || mDist <= 2.6 || mDot >= (isExecution ? 0.16 : -0.08))) {
          const applied = this.muzanGuard.applyHit(finalDamage, this.playerPos, this.muzanCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? mPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(mPos, attackKind, 0xe11d48);
            }
            this.emitProjectedDamage(mPos, applied, labelAr, attackKind);
          }
        }
      }
    } else if (this.inKPlusGateArena) {
      if (this.kPlusGateArena.isFightable()) {
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        const kdx = kPos.x - this.playerPos.x;
        const kdz = kPos.z - this.playerPos.z;
        const kDist = Math.hypot(kdx, kdz);
        const kReach = maxRange + this.kPlusGateArena.getCombatRadius() + 0.6;
        const kDot = (kdx / Math.max(0.01, kDist)) * fwdX + (kdz / Math.max(0.01, kDist)) * fwdZ;
        if (kDist <= kReach && (isAoe || kDist <= 2.9 || kDot >= (isExecution ? 0.16 : -0.08))) {
          const applied = this.kPlusGateArena.applyHit(finalDamage, this.playerPos, this.kPlusCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? kPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(kPos, attackKind, 0xf43f5e);
            }
            this.emitProjectedDamage(kPos, applied, labelAr, attackKind);
          }
        }
      }
    } else if (this.inItachiArena) {
      if (this.itachiBoss.isFightable(true)) {
        const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
        const idx = iPos.x - this.playerPos.x;
        const idz = iPos.z - this.playerPos.z;
        const iDist = Math.hypot(idx, idz);
        const iReach = maxRange + this.itachiBoss.getCombatRadius() + 0.6;
        const iDot = (idx / Math.max(0.01, iDist)) * fwdX + (idz / Math.max(0.01, iDist)) * fwdZ;
        if (iDist <= iReach && (isAoe || iDist <= 2.9 || iDot >= (isExecution ? 0.16 : -0.08))) {
          const applied = this.itachiBoss.applyHit(finalDamage, this.playerPos, this.itachiCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? iPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(iPos, attackKind, 0xdc2626);
            }
            this.emitProjectedDamage(iPos, applied, labelAr, attackKind);
          }
        }
      }
    } else if (this.inSecondBossWorld) {
      if (this.darknessKing.status === 'fighting') {
        const dx = this.darknessKing.position.x - this.playerPos.x;
        const dz = this.darknessKing.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const bossReach = maxRange + this.darknessKing.getCombatRadius() * 0.95;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (dist <= bossReach && (isAoe || dist <= 2.6 || dot >= (isExecution ? 0.2 : -0.05))) {
          const res = this.darknessKing.applyHit(
            finalDamage,
            this.playerPos,
            isHeavy,
            this.darknessCallbacks,
            'player',
            bypassReductions,
          );
          if (res.hitApplied) {
            hitSomething = true;
            executionHitPos = this.darknessKing.position;
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(this.darknessKing.position, attackKind, sparkHex);
            }
            this.emitProjectedDamage(this.darknessKing.position, res.finalDamage, labelAr, attackKind);
          }
        }
      }

      if (isAoe || !hitSomething) {
        const minions = this.darknessKing.getAliveMinions();
        for (const m of minions) {
          const dx = m.position.x - this.playerPos.x;
          const dz = m.position.z - this.playerPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > maxRange + 0.8) continue;
          const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
          if (!isAoe && dist > 1.35 && dot < minDotRequired) continue;
          const res = this.darknessKing.applyMinionHit(
            m.id,
            finalDamage,
            this.playerPos,
            isHeavy && bypassReductions,
          );
          if (res.hitApplied) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? m.position;
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(m.position, attackKind, sparkHex);
            }
            this.emitProjectedDamage(m.position, res.finalDamage, labelAr, attackKind);
            if (!isAoe) break;
          }
        }
      }
    } else if (this.inRandomGateWorld) {
      const gateOrigin = isAoe
        ? this.playerPos
        : _npcImpactTmp.set(
            this.playerPos.x + fwdX * (maxRange * 0.55),
            this.playerPos.y,
            this.playerPos.z + fwdZ * (maxRange * 0.55),
          );
      const gateRes = this.randomGates.applyPlayerOrShadowAoE(
        gateOrigin,
        isAoe ? maxRange : maxRange * 0.85,
        finalDamage,
        isHeavy,
        labelAr,
        this.getRandomGateCallbacks(),
        isAoe ? 10 : 4,
      );
      if (gateRes.hitsApplied > 0) {
        hitSomething = true;
        executionHitPos =
          executionHitPos ??
          this.randomGates.getNearestTarget(this.playerPos, 10)?.pos ??
          this.playerPos;
      }
    } else if (this.inCityConquest) {
      const ccOrigin = isAoe
        ? this.playerPos
        : _npcImpactTmp.set(
            this.playerPos.x + fwdX * (maxRange * 0.55),
            this.playerPos.y,
            this.playerPos.z + fwdZ * (maxRange * 0.55),
          );
      const ccRes = this.cityConquest.applyPlayerOrShadowAttack(
        ccOrigin,
        isAoe ? maxRange : maxRange * 0.9,
        finalDamage,
        isAoe,
        labelAr,
        this.cityConquestCallbacks,
      );
      if (ccRes.hitApplied) {
        hitSomething = true;
        executionHitPos = executionHitPos ?? ccRes.hitPos ?? this.playerPos;
        if (!isExecution) {
          this.combatVfx.spawnHitSparks(executionHitPos, attackKind, sparkHex);
        }
      }
    } else if (this.citadel.isInsideCitadelGroundOrTower(this.playerPos)) {
      _camFwdTmp.set(fwdX, 0, fwdZ);
      const citadelHits = isAoe
        ? this.citadel.damageMobsInRadius(
            this.playerPos,
            maxRange,
            finalDamage,
            this.physics,
            this.shadows,
            this.combatVfx,
            this.getLuckMultiplier(),
            this.getCitadelCallbacks(),
            (pos, dmg) => {
              executionHitPos = executionHitPos ?? pos.clone();
              this.emitProjectedDamage(pos, dmg, labelAr, attackKind);
            },
          )
        : this.citadel.damageMobsInSwing(
            this.playerPos,
            _camFwdTmp,
            maxRange,
            minDotRequired,
            finalDamage,
            this.physics,
            this.shadows,
            this.combatVfx,
            this.getLuckMultiplier(),
            this.getCitadelCallbacks(),
            (pos, dmg) => {
              executionHitPos = executionHitPos ?? pos.clone();
              this.emitProjectedDamage(pos, dmg, labelAr, attackKind);
            },
          );
      if (citadelHits > 0) {
        hitSomething = true;
      }
    }

    // 1. Immortal Training Dummy & Invincible Evolution Guardian checks
    if (!this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inCityConquest && !this.citadel.isInsideUpperFloor()) {
      const dx = this.trainingDummy.position.x - this.playerPos.x;
      const dz = this.trainingDummy.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
      if (dist <= maxRange && (isAoe || dist <= 1.25 || dot >= Math.max(0.12, minDotRequired))) {
        hitSomething = true;
        executionHitPos = executionHitPos ?? this.trainingDummy.position;
        this.trainingDummy.triggerHit(isHeavy);
        if (!isExecution) {
          this.combatVfx.spawnHitSparks(this.trainingDummy.position, attackKind, sparkHex);
        }
        this.emitProjectedDamage(this.trainingDummy.position, finalDamage, labelAr, attackKind);
      }

      const evoGuardian = this.buildings.getEvolutionGuardianTarget();
      if (evoGuardian) {
        const gdx = evoGuardian.pos.x - this.playerPos.x;
        const gdz = evoGuardian.pos.z - this.playerPos.z;
        const gDist = Math.hypot(gdx, gdz);
        const gReach = maxRange + evoGuardian.radius * 0.7;
        const gDot = (gdx / Math.max(0.01, gDist)) * fwdX + (gdz / Math.max(0.01, gDist)) * fwdZ;
        if (gDist <= gReach && (isAoe || gDist <= 1.25 || gDot >= Math.max(0.05, minDotRequired))) {
          hitSomething = true;
          executionHitPos = executionHitPos ?? evoGuardian.pos;
          this.buildings.triggerEvolutionGuardianBarrierFlash();
          this.audio.playBossParry();
          this.combatVfx.spawnHitSparks(evoGuardian.pos, 'special', 0xa855f7);
          this.emitProjectedDamage(evoGuardian.pos, 0, 'منيع لا يُقهر!', attackKind);
          this.callbacks.onToast('أومبرا الخالد منيع تماماً ولا يتأثر بأي هجوم (0 ضرر)!');
        }
      }

      if (this.sasukeBoss.isFightable()) {
        const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
        const sdx = sPos.x - this.playerPos.x;
        const sdz = sPos.z - this.playerPos.z;
        const sDist = Math.hypot(sdx, sdz);
        const sReach = maxRange + this.sasukeBoss.getCombatRadius();
        const sDot = (sdx / Math.max(0.01, sDist)) * fwdX + (sdz / Math.max(0.01, sDist)) * fwdZ;
        if (sDist <= sReach && (isAoe || sDist <= 2.2 || sDot >= (isExecution ? 0.16 : -0.05))) {
          const applied = this.sasukeBoss.applyHit(finalDamage, this.playerPos, this.sasukeCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? sPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(sPos, attackKind, sparkHex);
            }
            this.emitProjectedDamage(sPos, applied, labelAr, attackKind);
          }
        }
      }

      if (this.elementalBoss.isFightable()) {
        const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        const edx = ePos.x - this.playerPos.x;
        const edz = ePos.z - this.playerPos.z;
        const eDist = Math.hypot(edx, edz);
        const eReach = maxRange + this.elementalBoss.getCombatRadius() + 0.35;
        const eDot = (edx / Math.max(0.01, eDist)) * fwdX + (edz / Math.max(0.01, eDist)) * fwdZ;
        if (eDist <= eReach && (isAoe || eDist <= 2.9 || eDot >= (isExecution ? 0.14 : -0.08))) {
          const applied = this.elementalBoss.applyHit(finalDamage, this.playerPos, this.elementalCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? ePos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(ePos, attackKind, sparkHex);
            }
            this.emitProjectedDamage(ePos, applied, labelAr, attackKind);
          }
        }
      }

      if (this.gojoBoss.isFightable()) {
        const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
        const gdx = gPos.x - this.playerPos.x;
        const gdz = gPos.z - this.playerPos.z;
        const gDist = Math.hypot(gdx, gdz);
        const gReach = maxRange + this.gojoBoss.getCombatRadius() + 0.35;
        const gDot = (gdx / Math.max(0.01, gDist)) * fwdX + (gdz / Math.max(0.01, gDist)) * fwdZ;
        if (gDist <= gReach && (isAoe || gDist <= 2.6 || gDot >= (isExecution ? 0.14 : -0.06))) {
          const applied = this.gojoBoss.applyHit(finalDamage, this.playerPos, this.gojoCallbacks);
          if (applied > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? gPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(gPos, attackKind, 0x38bdf8);
            }
            this.emitProjectedDamage(gPos, applied, labelAr, attackKind);
          }
        }
      }

      if (this.astralTitan.isFightable(false)) {
        const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
        const adx = aPos.x - this.playerPos.x;
        const adz = aPos.z - this.playerPos.z;
        const aDist = Math.hypot(adx, adz);
        const aReach = maxRange + this.astralTitan.getCombatRadius() + 0.55;
        const aDot = (adx / Math.max(0.01, aDist)) * fwdX + (adz / Math.max(0.01, aDist)) * fwdZ;
        if (aDist <= aReach && (isAoe || aDist <= 3.0 || aDot >= (isExecution ? 0.14 : -0.1))) {
          const res = this.astralTitan.applyHit(finalDamage, this.playerPos, this.astralHitCallbacks);
          if (res.appliedDamage > 0) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? aPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(aPos, attackKind, 0xa855f7);
            }
            this.emitProjectedDamage(aPos, res.appliedDamage, labelAr, attackKind);
          }
        }
      }

      if (this.tojiInvasion.isFightable()) {
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        const tdx = tPos.x - this.playerPos.x;
        const tdz = tPos.z - this.playerPos.z;
        const tDist = Math.hypot(tdx, tdz);
        const tReach = maxRange + this.tojiInvasion.getCombatRadius() + 0.65;
        const tDot = (tdx / Math.max(0.01, tDist)) * fwdX + (tdz / Math.max(0.01, tDist)) * fwdZ;
        if (tDist <= tReach && (isAoe || tDist <= 2.9 || tDot >= (isExecution ? 0.14 : -0.1))) {
          const hitRes = this.tojiInvasion.applyHit(
            finalDamage,
            this.playerPos,
            this.combatVfx,
            () => this.handleTojiInvasionDefeated(),
          );
          if (hitRes.hitApplied) {
            hitSomething = true;
            executionHitPos = executionHitPos ?? tPos.clone();
            if (!isExecution) {
              this.combatVfx.spawnHitSparks(tPos, attackKind, 0xe11d48);
            }
            this.emitProjectedDamage(tPos, hitRes.finalDamage, labelAr, attackKind);
          }
        }
      }
    }

    // 2. Enemy Bots check (grants coin reward on defeat, never triggers civilian penalty)
    if (!this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inCityConquest) {
      for (let i = 0; i < this.npcs.enemies.length; i++) {
        const enemy = this.npcs.enemies[i];
        if (enemy.state === 'defeated') continue;
        const dx = enemy.position.x - this.playerPos.x;
        const dz = enemy.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > maxRange) continue;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (!isAoe && dist > 1.25 && dot < minDotRequired) continue;

        const res = this.npcs.applyEnemyHit(
          enemy,
          finalDamage,
          this.playerPos,
          isHeavy,
          (defeatedEnemy) => {
            const grantedCoins = this.grantEarnedCoins(defeatedEnemy.rewardCoins);
            this.grantXp(45);
            this.recordDailyMetric('kill_monsters', 1);
            this.recordDailyMetric('collect_resources', 1);
            this.callbacks.onToast(
              `انتصرت على ${defeatedEnemy.nameAr} (+${grantedCoins} د.س)`,
            );
            this.callbacks.onProgressChanged();
          },
          (pos) => {
            this.combatVfx.spawnDefeatPuff(pos);
          },
        );

        if (res.hitApplied) {
          hitSomething = true;
          if (res.blocked) blockedSomething = true;
          executionHitPos = executionHitPos ?? enemy.position;
          if (!isExecution) {
            this.combatVfx.spawnHitSparks(enemy.position, attackKind, sparkHex);
          }
          const dmgLabel = res.blocked ? 'صدّ!' : labelAr;
          this.emitProjectedDamage(enemy.position, res.finalDamage, dmgLabel, attackKind);
        }
      }

      for (let i = 0; i < this.customMap.enemies.length; i++) {
        const ce = this.customMap.enemies[i];
        if (ce.state === 'defeated') continue;
        const dx = ce.pos.x - this.playerPos.x;
        const dz = ce.pos.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > maxRange) continue;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (!isAoe && dist > 1.25 && dot < minDotRequired) continue;
        const res = this.customMap.applyEnemyHit(ce, finalDamage, (defeated) => {
          const grantedCoins = this.grantEarnedCoins(defeated.spec.rewardCoins);
          this.grantXp(45);
          this.recordDailyMetric('kill_monsters', 1);
          this.recordDailyMetric('collect_resources', 1);
          this.callbacks.onToast(
            `انتصرت على ${defeated.spec.nameAr} (+${grantedCoins} د.س)`,
          );
          this.callbacks.onProgressChanged();
        });
        if (res.hitApplied) {
          hitSomething = true;
          executionHitPos = executionHitPos ?? ce.pos;
          if (!isExecution) {
            this.combatVfx.spawnHitSparks(ce.pos, attackKind, sparkHex);
          }
          this.emitProjectedDamage(ce.pos, res.finalDamage, labelAr, attackKind);
        }
      }

      // 2b. Kingdom War Army & Bosses check
      const strikeOrigin = isAoe
        ? this.playerPos
        : _npcImpactTmp.set(
            this.playerPos.x + fwdX * (maxRange * 0.5),
            this.playerPos.y,
            this.playerPos.z + fwdZ * (maxRange * 0.5),
          );
      const warRes = this.war.applyPlayerOrShadowAoE(
        strikeOrigin,
        isAoe ? maxRange : maxRange * 0.72,
        finalDamage,
        this.playerPos,
        attackKind === 'special' || comboStep === 3,
        labelAr,
        this.getWarCallbacks(),
        isAoe ? 10 : 3,
      );
      if (warRes.hitsApplied > 0) {
        hitSomething = true;
      }

      const defenseHits = this.defense.applyPlayerOrShadowAoE(
        strikeOrigin,
        isAoe ? maxRange : maxRange * 0.72,
        finalDamage,
        this.playerPos,
        attackKind === 'special' || comboStep === 3,
        labelAr,
        {
          combatVfx: this.combatVfx,
          onFloatingDamage: (pos, dmg, lbl, kind) =>
            this.emitProjectedDamage(pos, dmg, lbl ?? '', kind ?? 'normal'),
        },
        this.war.isAttackPaused(),
      );
      if (defenseHits > 0) {
        hitSomething = true;
      }
    }

    // 3. Smart City Civilian NPCs check (defeat deducts 200 coins, allowing negative balance)
    if (!this.inBossArena && !this.inSecondBossWorld && !this.inRandomGateWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inCityConquest && !this.citadel.isInsideUpperFloor() && !isExecution && !isBrooksCombo) {
      for (let i = 0; i < this.npcs.actors.length; i++) {
        const actor = this.npcs.actors[i];
        if (actor.state === 'defeated') continue;
        const dx = actor.position.x - this.playerPos.x;
        const dz = actor.position.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > maxRange) continue;
        const dot = (dx / Math.max(0.01, dist)) * fwdX + (dz / Math.max(0.01, dist)) * fwdZ;
        if (!isAoe && dot < 0.12) continue;

        const res = this.npcs.applyHit(
          actor,
          finalDamage,
          this.playerPos,
          'player',
          (defeatedCiv) => {
            if (this.isOwnerAccount) {
              this.callbacks.onToast(
                `تنبيه: أُصيب المدني (${defeatedCiv.nameAr}) — حساب المالك معفى من الغرامات`,
              );
            } else if (this.hasInfiniteCoins()) {
              this.audio.playPenaltyWarning();
              this.callbacks.onToast(
                `تنبيه أمني: تم إيذاء المدني (${defeatedCiv.nameAr}) — تجنب قتال المدنيين`,
              );
            } else {
              this.coins -= 200;
              this.audio.playPenaltyWarning();
              this.callbacks.onToast(
                `غرامة أمنية: تم خصم 200 د.س لإيذاء المدني (${defeatedCiv.nameAr}) · رصيدك: ${this.coins} د.س`,
              );
              this.callbacks.onProgressChanged();
            }
          },
          (pos) => {
            this.combatVfx.spawnDefeatPuff(pos);
          },
        );

        if (res.hitApplied) {
          hitSomething = true;
          this.combatVfx.spawnHitSparks(actor.position, attackKind, sparkHex);
          if (!actor.protected) {
            this.emitProjectedDamage(actor.position, finalDamage, labelAr, attackKind);
          }
        }
      }
    }

    if (isExecution && !hitSomething) {
      // Visual-only forward blade thrust trail on miss (no fake damage or impact frame)
      this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, 'guardian-execution');
      this.audio.playSwordSwing(2);
    }

    if (isBrooksCombo && !hitSomething) {
      // Visual-only fiery thrust trail on miss (damage is strictly dealt on real hitbox contact)
      this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, 'brooks-fire-combo');
      this.audio.playSwordSwing(2);
    }

    if (hitSomething) {
      if (attackKind === 'combo' || attackKind === 'special' || comboStep >= 2) {
        this.recordDailyMetric('combo_hits', 1);
      }
      if (blockedSomething) {
        this.audio.playBlockImpact(false, swordScale);
        this.audio.playSwordClash(swordScale);
      }
      // Visual spatial-splitting effect on targets hit by Dimension Cutter (never damages player)
      if (isDimensionCutterSword || specialId === 'dimension-cutter-rift') {
        const splitCenter = executionHitPos
          ? executionHitPos
          : _npcImpactTmp.set(
              this.playerPos.x + fwdX * 1.9,
              this.playerPos.y,
              this.playerPos.z + fwdZ * 1.9,
            );
        this.combatVfx.spawnDimensionSplitEffect(splitCenter, this.playerRotY);
      }

      if (specialId === 'ragna-heaven-inversion') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xf43f5e, 13.0);
        this.triggerImpactFrame('execution', 'انقلاب السماء — ضربة راغنا!', 0.24);
        this.cameraShake = Math.max(this.cameraShake, 0.7);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.25);
      } else if (specialId === 'toji-inverted-spear') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xe11d48, 12.2);
        this.triggerImpactFrame('execution', 'نصل السماء المعكوس — ضربة توجي!', 0.24);
        this.cameraShake = Math.max(this.cameraShake, 0.68);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.2);
      } else if (specialId === 'dimension-cutter-rift') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0x22d3ee, 11.8);
        this.triggerImpactFrame('electric-surge', 'انشطار الأبعاد المكاني!', 0.22);
        this.cameraShake = Math.max(this.cameraShake, 0.64);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.15);
      } else if (specialId === 'gojo-limitless-slash') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0x38bdf8, 12.2);
        this.triggerImpactFrame('electric-surge', 'قاطعة اللانهاية M+ — غوجو!', 0.24);
        this.cameraShake = Math.max(this.cameraShake, 0.66);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.2);
      } else if (specialId === 'iron-chain-tempest') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xf59e0b, 10.6);
        this.triggerImpactFrame('execution', 'إعصار السلسلة الحديدية!', 0.18);
        this.cameraShake = Math.max(this.cameraShake, 0.56);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playSwordClash(1.25);
      } else if (specialId === 'elemental-lightning-thunder') {
        if (comboStep === 3) {
          this.triggerImpactFrame('electric-surge', 'LIGHTNING & THUNDER COMBO!', 0.2);
          this.cameraShake = Math.max(this.cameraShake, 0.56);
          this.audio.playSwordHit('special', swordScale);
          this.audio.playExplosionImpact(1.2);
        } else {
          this.audio.playSwordHit('combo', swordScale);
          this.cameraShake = Math.max(this.cameraShake, 0.24);
        }
      } else if (specialId === 'infinity-ten-slash') {
        if (comboStep === 10) {
          this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0x38bdf8, 10.2);
          this.triggerImpactFrame('electric-surge', 'نهاية كومبو اللانهاية!', 0.18);
          this.cameraShake = Math.max(this.cameraShake, 0.5);
          this.audio.playSwordHit('special', swordScale);
          this.audio.playExplosionImpact(1.15);
        } else {
          this.audio.playSwordHit('combo', swordScale);
          this.cameraShake = Math.max(this.cameraShake, 0.11);
        }
      } else if (specialId === 'muzan-crimson-twin-storm') {
        if (comboStep === 10) {
          this.combatVfx.spawnDemonicExpansion(executionHitPos ?? this.playerPos, 5.4);
          this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xe11d48, 10.8);
          this.triggerImpactFrame('execution', 'عاصفة النصلين القرمزية!', 0.22);
          this.cameraShake = Math.max(this.cameraShake, 0.58);
          this.audio.playSwordHit('special', swordScale);
          this.audio.playExplosionImpact(1.22);
        } else {
          this.audio.playSwordHit('combo', swordScale);
          this.cameraShake = Math.max(this.cameraShake, 0.14);
        }
      } else if (
        specialId === 'katana-iaido-slash' ||
        specialId === 'shadow-phantom-strike' ||
        specialId === 'darkness-abyss-rend'
      ) {
        const waveHex =
          specialId === 'darkness-abyss-rend'
            ? 0xd946ef
            : specialId === 'shadow-phantom-strike'
              ? 0xa855f7
              : 0x38bdf8;
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, waveHex, 7.6);
        this.cameraShake = Math.max(this.cameraShake, 0.42);
        this.audio.playSwordHit('special', swordScale);
      } else if (specialId === 'void-destroyer-cataclysm') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xa855f7, 12.2);
        this.triggerImpactFrame('electric-surge', 'انفجار مدمّر الفراغ!', 0.22);
        this.cameraShake = Math.max(this.cameraShake, 0.68);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.3);
      } else if (specialId === 'odo-sovereign-slash' || specialId === 'citadel-sss-sovereign-slash') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xf59e0b, 11.2);
        this.triggerImpactFrame(
          'execution',
          specialId === 'citadel-sss-sovereign-slash' ? 'قاطعة السيادة SSS!' : 'قاطعة أودو السيادية!',
          0.22,
        );
        this.cameraShake = Math.max(this.cameraShake, 0.62);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.25);
      } else if (specialId === 'darkness-king-combo') {
        this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xd946ef, 10.5);
        this.triggerImpactFrame('execution', 'ضربة ملك الظلام!', 0.2);
        this.cameraShake = Math.max(this.cameraShake, 0.58);
        this.audio.playSwordHit('special', swordScale);
        this.audio.playExplosionImpact(1.15);
      } else if (isBrooksCombo && executionHitPos) {
        this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, 0, 'brooks-fire-combo');
        this.combatVfx.spawnBrooksFireImpact(executionHitPos);
        this.audio.playExplosionImpact(1.15);
        this.audio.playBrooksFireImpact();
        this.triggerImpactFrame('execution', 'ضربة بروكس النارية!', 0.16);
        this.cameraShake = Math.max(this.cameraShake, 0.54);
      } else if (isExecution && executionHitPos) {
        this.combatVfx.spawnGuardianExecutionThrust(this.playerPos, this.playerRotY, executionHitPos);
        this.audio.playGuardianExecutionThrust();
        this.triggerImpactFrame('execution', 'إعدام الحارس!', 0.16);
        this.cameraShake = Math.max(this.cameraShake, 0.48);
      } else {
        if (!blockedSomething) {
          this.audio.playSwordHit(attackKind, swordScale);
        }
        if (isMuzanTwinSword && comboStep === 10) {
          this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xe11d48, 4.8);
          this.audio.playExplosionImpact(1.0);
          this.cameraShake = Math.max(this.cameraShake, 0.36);
        } else if (isElementalSword && comboStep === 4) {
          this.combatVfx.spawnWaterTidalBurst(executionHitPos ?? this.playerPos, 3.8);
          this.audio.playWaterBurst();
          this.cameraShake = Math.max(this.cameraShake, 0.34);
        } else if (attackKind === 'special') {
          if (specialId === 'seismic-lava-smash' || specialId === 'abyssal-void-cleave') {
            this.audio.playExplosionImpact(1.05);
          }
          this.cameraShake = Math.max(this.cameraShake, 0.34);
        } else if (isVoidSword && comboStep === 2) {
          this.combatVfx.spawnBossShockwave(executionHitPos ?? this.playerPos, 0xd946ef, 4.0);
          this.audio.playExplosionImpact(0.95);
          this.cameraShake = Math.max(this.cameraShake, 0.28);
        } else if (isHeavy) {
          this.cameraShake = Math.max(this.cameraShake, 0.22);
        } else if (comboStep >= 2) {
          this.cameraShake = Math.max(this.cameraShake, 0.08);
        }
      }
      this.emitHud();
    }
  }

  public teleportToLandmark(landmark: LandmarkInfo): void {
    this.audio.stopGojoInfinityAudio();
    if (this.inGojoVoidDomain) this.exitGojoVoidDomain('teleport');
    if (this.inBossArena) this.exitBossArena();
    if (this.inSecondBossWorld) this.exitSecondBossWorld(false);
    if (this.inAstralDimension) this.exitAstralDimension();
    if (this.inRagnaArena) this.exitRagnaArena();
    if (this.inKPlusGateArena) this.exitKPlusGateArena(true);
    if (this.inItachiArena) this.exitItachiArena();
    if (this.inMuzanTunnel) this.exitMuzanTunnel();
    if (this.inRandomGateWorld) this.exitRandomGateWorld(false, 'teleport');
    if (this.inCityConquest) this.exitCityConquest('teleport');
    if (this.citadel.isInsideUpperFloor()) {
      this.citadel.exitFloorToLobby(this.physics, this.shadows, true);
    }
    if (landmark.id === 'hundred-floor-citadel') {
      this.playerPos.set(CITADEL_ENTRANCE_POS.x + 5.2, CITADEL_ENTRANCE_POS.y, CITADEL_ENTRANCE_POS.z);
      this.playerRotY = -Math.PI / 2;
      this.cameraYaw = Math.PI / 2;
      this.cameraPitch = 0.22;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (!this.discoveredIds.has(landmark.id)) {
        this.discoveredIds.add(landmark.id);
        this.hudLandmarksDirty = true;
      }
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
      this.emitHud();
      return;
    }
    if (landmark.id === 'muzan-secret-tunnel') {
      this.playerPos.copy(MUZAN_TUNNEL_SURFACE_RETURN);
      this.playerRotY = Math.PI;
      this.cameraYaw = 0;
      this.cameraPitch = 0.22;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (!this.discoveredIds.has(landmark.id)) {
        this.discoveredIds.add(landmark.id);
        this.hudLandmarksDirty = true;
      }
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
      this.emitHud();
      return;
    }
    if (landmark.id === 'ragna-underground-gate') {
      this.playerPos.copy(RAGNA_SURFACE_RETURN_POS);
      this.playerRotY = Math.PI / 2;
      this.cameraYaw = 0;
      this.cameraPitch = 0.22;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (!this.discoveredIds.has(landmark.id)) {
        this.discoveredIds.add(landmark.id);
        this.hudLandmarksDirty = true;
      }
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
      this.emitHud();
      return;
    }
    if (landmark.id === 'astral-titan-esplanade') {
      this.playerPos.copy(ASTRAL_CITY_RETURN_SPAWN);
      this.playerRotY = Math.PI; // Face North (-Z) toward ASTRAL TITAN & dimensional portal
      this.cameraYaw = 0;
      this.cameraPitch = 0.2;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (!this.discoveredIds.has(landmark.id)) {
        this.discoveredIds.add(landmark.id);
        this.hudLandmarksDirty = true;
      }
      this.shadows.teleportSummonedShadowsTo(this.playerPos, this.playerRotY, false);
      this.emitHud();
      return;
    }
    if (landmark.id === 'second-boss-gate') {
      this.playerPos.copy(SECOND_GATE_CITY_RETURN_SPAWN);
      this.playerRotY = -Math.PI / 2;
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.character.root.position.copy(this.playerPos);
      this.character.root.rotation.y = this.playerRotY;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (!this.discoveredIds.has(landmark.id)) {
        this.discoveredIds.add(landmark.id);
        this.hudLandmarksDirty = true;
      }
      this.shadows.syncPlayerZoneTransition(this.playerPos, this.inBossArena);
      this.emitHud();
      return;
    }
    const offsetZ =
      landmark.id === 'sahat-al-yasmin'
        ? 6.5
        : landmark.id === 'boss-arena-gate'
          ? 4.2
          : landmark.id === 'sasuke-arena' || landmark.id === 'elemental-monster-arena'
            ? 10.5
            : 0;
    this.playerPos.set(landmark.position.x, landmark.position.y + 0.15, landmark.position.z + offsetZ);
    if (
      landmark.id === 'boss-arena-gate' ||
      landmark.id === 'sasuke-arena' ||
      landmark.id === 'elemental-monster-arena'
    ) {
      this.playerRotY = Math.PI;
    }
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    if (!this.discoveredIds.has(landmark.id)) {
      this.discoveredIds.add(landmark.id);
      this.hudLandmarksDirty = true;
    }
    this.shadows.syncPlayerZoneTransition(this.playerPos, this.inBossArena);
    this.emitHud();
  }

  public teleportToBuilding(buildingId: string): void {
    if (this.inGojoVoidDomain) this.exitGojoVoidDomain('teleport');
    if (this.inBossArena) this.exitBossArena();
    if (this.inSecondBossWorld) this.exitSecondBossWorld(false);
    if (this.inAstralDimension) this.exitAstralDimension();
    if (this.inRagnaArena) this.exitRagnaArena();
    if (this.inKPlusGateArena) this.exitKPlusGateArena(true);
    if (this.inItachiArena) this.exitItachiArena();
    if (this.inMuzanTunnel) this.exitMuzanTunnel();
    if (this.inRandomGateWorld) this.exitRandomGateWorld(false, 'teleport');
    if (this.inCityConquest) this.exitCityConquest('teleport');
    const b = this.buildings.getBuildingById(buildingId);
    if (!b) return;
    this.playerPos.set(b.outsideSpot.x, b.floorY, b.outsideSpot.z);
    this.playerVel.set(0, 0, 0);
    this.isGrounded = true;
    this.character.root.position.copy(this.playerPos);
    this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
    this.shadows.syncPlayerZoneTransition(this.playerPos, this.inBossArena);
    this.emitHud();
  }

  public getLocalActorSnapshot(): ActorStateSnapshot {
    return {
      actorId: 'local-player',
      position: { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
      rotationY: this.playerRotY,
      velocity: { x: this.playerVel.x, y: this.playerVel.y, z: this.playerVel.z },
      movementState: this.movementState,
      equipped: { ...this.equipped },
      isAttacking: this.character.getIsAttacking(),
      timestamp: performance.now(),
    };
  }

  public requestPointerLock(): void {
    if (this.mode === 'playing' && document.pointerLockElement !== this.renderer.domElement) {
      try {
        const maybePromise = this.renderer.domElement.requestPointerLock?.() as
          | Promise<void>
          | undefined;
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      } catch {
        // Ignore if pointer lock is blocked or unavailable
      }
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (e.code === 'Escape') {
      if (e.repeat) return;
      if (this.mode === 'playing') {
        if (this.cityConquest.isEditorActive()) {
          this.cancelCityConquestEditor();
          return;
        }
        if (this.defense.getHudSnapshot().surveillance.visible) {
          this.dismissSurveillanceAlert();
          return;
        }
        this.callbacks.onPauseRequested();
      }
      return;
    }
    if (this.mode !== 'playing') return;

    this.markActiveGameplayInput();
    this.keys.add(e.code);
    if (e.repeat) return;

    if (this.cityConquest.isEditorActive()) {
      if (e.code === 'KeyR') {
        this.rotateCityConquestEditor();
        return;
      }
      if (e.code === 'Enter') {
        this.confirmCityConquestEditor();
        return;
      }
    }

    if (e.code === 'Space') {
      this.triggerJump();
      e.preventDefault();
    } else if (e.code === 'KeyF') {
      this.interactWorld();
    } else if (e.code === 'KeyJ' || e.code === 'KeyV') {
      this.triggerSwordAttack();
    } else if (e.code === 'KeyR') {
      this.triggerSpecialAbility();
    } else if (e.code === 'KeyX') {
      this.triggerHoodieAbility();
    } else if (e.code === 'KeyZ') {
      this.triggerPlayerInfinity();
    } else if (e.code === 'KeyG') {
      this.toggleSummonAllShadows();
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.triggerDodge();
    } else if (e.code === 'Digit1') {
      const sword = this.inventory.find((i) => i.category === 'sword');
      if (sword) this.toggleEquipItem(this.equipped.swordId ?? sword.id);
    } else if (e.code === 'Digit2') {
      const hoodie = this.inventory.find((i) => i.category === 'hoodie');
      if (hoodie) this.toggleEquipItem(this.equipped.hoodieId ?? hoodie.id);
    } else if (e.code === 'KeyN') {
      if (this.defense.getHudSnapshot().surveillance.visible) {
        this.dismissSurveillanceAlert();
      } else {
        this.openSurveillanceAlert();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (e.pointerType === 'touch') return; // Mobile look is handled by MobileControls zone
    this.markActiveGameplayInput();
    this.audio.resume();
    if (this.shadows.isFoundingSummonCinematicActive()) return;

    if (this.cityConquest.isEditorActive()) {
      if (e.button === 0 && e.target === this.renderer.domElement) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.editorNdc.set(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
        this.editorRaycaster.setFromCamera(this.editorNdc, this.camera);
        const hits = this.editorRaycaster.intersectObjects(
          this.cityConquest.getPurchasedBuildingRoots(),
          true,
        );
        const hitId = hits.find((h) => h.object.userData?.ccPurchasedBuildingId)?.object.userData
          ?.ccPurchasedBuildingId as string | undefined;
        if (hitId && hitId !== this.cityConquest.getHudSnapshot(this.playerPos, []).editor.selectedBuildingId) {
          this.selectCityConquestEditorBuilding(hitId);
          return;
        }
        if (this.editorRaycaster.ray.intersectPlane(this.editorGroundPlane, this.editorHitVec)) {
          const local = worldToLocalCc(this.editorHitVec.x, this.editorHitVec.z);
          this.cityConquest.moveEditorToLocal(local.x, local.z);
          this.emitHud();
        }
      }
      return;
    }

    if (e.button === 0 || e.button === 2) {
      this.requestPointerLock();
    }
    if (e.button === 0) {
      this.triggerSwordAttack();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (
      this.mode !== 'playing' ||
      e.pointerType === 'touch' ||
      this.shadows.isFoundingSummonCinematicActive()
    ) {
      return;
    }
    const sens = 0.0024 * this.settings.mouseSensitivity;

    if (document.pointerLockElement === this.renderer.domElement) {
      if (Math.abs(e.movementX) > 0.5 || Math.abs(e.movementY) > 0.5) {
        this.markActiveGameplayInput();
      }
      this.cameraYaw -= e.movementX * sens;
      this.cameraPitch = THREE.MathUtils.clamp(
        this.cameraPitch + e.movementY * sens,
        -0.18,
        1.05,
      );
      return;
    }

    // Avoid moving camera while cursor is over interactive HUD buttons/panels
    if (e.target !== this.renderer.domElement) {
      this.hasLastPointer = false;
      return;
    }

    // While live CITY EDITOR is active, hold right mouse button to orbit camera so left-click placement stays steady
    if (this.cityConquest.isEditorActive() && (e.buttons & 2) === 0) {
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.hasLastPointer = true;
      return;
    }

    if (!this.hasLastPointer) {
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.hasLastPointer = true;
      return;
    }

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    // Guard against abrupt cursor jumps when re-entering the canvas or unlocking
    if (Math.abs(dx) > 180 || Math.abs(dy) > 180) return;

    this.cameraYaw -= dx * sens * 1.25;
    this.cameraPitch = THREE.MathUtils.clamp(
      this.cameraPitch + dy * sens * 1.25,
      -0.18,
      1.05,
    );
  };

  private onPointerLeave = () => {
    this.hasLastPointer = false;
  };

  private onWindowBlur = () => {
    this.hasLastPointer = false;
    this.keys.clear();
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === 'playing') {
      e.preventDefault();
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.cameraDistance = THREE.MathUtils.clamp(
      this.cameraDistance + e.deltaY * 0.004,
      3.0,
      8.8,
    );
  };

  private onPointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.hasLastPointer = false;
    this.emitHud();
  };

  private onResize = () => {
    if (!this.disposed) {
      this.perfController.refreshDeviceClass();
      this.applyQualityAndSize(true);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.keys.clear();
    this.hasLastPointer = false;
    this.callbacks.onContextLost();
  };

  private onContextRestored = () => {
    if (!this.disposed) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.clock = new THREE.Clock();
      this.startLoop();
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pointermove', this.onPointerMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private startLoop(): void {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const rawDelta = this.clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);
      const elapsed = this.clock.elapsedTime;

      const perfResult = this.perfController.recordFrame(
        rawDelta,
        this.mode === 'playing',
      );
      if (perfResult.profileChanged) {
        this.applyQualityAndSize();
      }
      if (perfResult.telemetryTick) {
        const snap = this.perfController.getSnapshot(this.renderer);
        this.currentFps = snap.fps;
        if (this.perfListeners.size > 0) {
          this.perfListeners.forEach((cb) => cb(snap));
        }
      }

      const inRawSurface =
        !this.inBossArena &&
        !this.inSecondBossWorld &&
        !this.inRandomGateWorld &&
        !this.inAstralDimension &&
        !this.inRagnaArena &&
        !this.inMuzanTunnel &&
        !this.inKPlusGateArena &&
        !this.inItachiArena &&
        !this.inCityConquest;
      if (inRawSurface && this.mode === 'playing') {
        this.camera.updateMatrixWorld();
        _camProjScreenMat.multiplyMatrices(
          this.camera.projectionMatrix,
          this.camera.matrixWorldInverse,
        );
        _camFrustum.setFromProjectionMatrix(_camProjScreenMat);
      }

      this.stepSimulation(delta, elapsed);

      if (this.shadows.consumeRegistryDirty()) {
        this.pointLightManager.registerSubtree(this.shadows.root);
      }
      const activeGateEventId = this.randomGates.getActiveEventId();
      if (activeGateEventId !== this.lastRandomGateEventId) {
        this.lastRandomGateEventId = activeGateEventId;
        if (activeGateEventId) {
          this.pointLightManager.refreshRegistry();
        }
      }

      if (this.mode === 'playing' || this.mode === 'paused') {
        this.watcherFeedAccum += rawDelta;
        const watcherInterval =
          this.militaryMonitorCanvas !== null
            ? 0.08
            : this.activeTvCameraId !== 'watcher-auto'
              ? 0.095
              : this.perfController.getProfile().lowPowerLights
                ? 0.24
                : 0.16;
        if (this.watcherFeedAccum >= watcherInterval) {
          this.watcherFeedAccum = 0;
          this.renderWatcherFeedFrame();
          this.renderMilitaryMonitorFrame();
        }
      }

      const activeShadowCadence =
        this.mode === 'menu' ? Math.max(this.shadowCadence, 4) : this.shadowCadence;
      if (this.renderer.shadowMap.enabled && activeShadowCadence > 1) {
        this.shadowFrameCounter = (this.shadowFrameCounter + 1) % activeShadowCadence;
        if (this.shadowFrameCounter === 0) {
          this.renderer.shadowMap.needsUpdate = true;
        }
      }

      const maxLights =
        this.mode === 'menu' || this.perfController.getProfile().lowPowerLights ? 4 : 6;
      if (inRawSurface) {
        this.camera.updateMatrixWorld();
        _camProjScreenMat.multiplyMatrices(
          this.camera.projectionMatrix,
          this.camera.matrixWorldInverse,
        );
        _camFrustum.setFromProjectionMatrix(_camProjScreenMat);
        this.camera.getWorldDirection(_camFwdTmp);
        this.cityCullTick = (this.cityCullTick + 1) & 1023;
        const cdx = this.camera.position.x - this.cityCullLastX;
        const cdz = this.camera.position.z - this.cityCullLastZ;
        const fwdDot =
          _camFwdTmp.x * this.cityCullLastFwdX + _camFwdTmp.z * this.cityCullLastFwdZ;
        const cullScale =
          this.mode === 'menu'
            ? Math.min(this.currentCullDistanceScale, 0.85)
            : this.currentCullDistanceScale;
        if (
          cdx * cdx + cdz * cdz >= 1.5 ||
          fwdDot < 0.996 ||
          cullScale !== this.lastAppliedCityCullScale ||
          this.cityCullTick % 45 === 0
        ) {
          this.cityCullLastX = this.camera.position.x;
          this.cityCullLastZ = this.camera.position.z;
          this.cityCullLastFwdX = _camFwdTmp.x;
          this.cityCullLastFwdZ = _camFwdTmp.z;
          this.lastAppliedCityCullScale = cullScale;
          this.city.updateCulling(
            this.camera.position.x,
            this.camera.position.z,
            _camFrustum,
            cullScale,
          );
        }
      }
      this.pointLightManager.applyBeforeRender(this.camera.position, maxLights, false, this.camera);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = typeof gl.fenceSync === 'function'
      ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      : null;
    gl.flush();
    let polls = 0;
    const poll = () => {
      if (this.disposed) return;
      polls += 1;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED && polls < 24) {
        gl.flush();
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(delta: number, elapsed: number): void {
    const onSurface =
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inRandomGateWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena;
    const onRawCitySurface = onSurface && !this.inCityConquest;

    if (onRawCitySurface && this.mode !== 'paused') {
      for (let i = 0; i < this.city.animated.length; i++) {
        this.city.animated[i].update(elapsed, delta, this.playerPos.x, this.playerPos.z);
      }
    }
    const derivedTod = this.rawCityLife.getDerivedTimeOfDay();
    if (onSurface && this.mode !== 'intro') {
      this.atmosDayNightAccum += delta;
      if (this.atmosDayNightAccum >= 0.12) {
        this.atmosDayNightAccum = 0;
        this.atmosphere.applyContinuousDayNight(
          this.rawCityLife.getClockHour(),
          this.scene,
          this.renderer,
          this.materials,
          this.settings.shadowsEnabled,
          this.isSoftwareGl,
          elapsed,
        );
      }
    } else {
      this.atmosDayNightAccum = 1.0;
    }
    if (onRawCitySurface && this.mode === 'playing') {
      this.starterChest.update(delta, elapsed);
      this.arsenalChest.update(delta, elapsed);
      this.preBossChest.update(delta, elapsed);
      this.trainingDummy.update(delta);
      const shopStates = this.rawCityLife.getShopVisualStates();
      const doorOpenedNow = this.buildings.update(
        delta,
        this.playerPos,
        this.npcs.getActorPositions(),
        shopStates,
        derivedTod,
        _camFrustum,
        this.currentCullDistanceScale,
      );
      this.city.setSouqOpenVisual(
        Boolean(shopStates['shop-harir-bazaar']?.isOpen ?? true),
        derivedTod,
      );
      if (doorOpenedNow) {
        this.audio.playDoorOpen();
      }
    }
    this.combatVfx.update(delta);

    if (onSurface && this.mode !== 'paused') {
      const wy = (elapsed * 0.045) % 1;
      const wx = (elapsed * 0.018) % 1;
      this.textures.waterBump.offset.set(wx, wy);
      this.textures.waterNormal.offset.set(-wx * 0.7, wy * 1.15);
    }

    if (this.mode === 'intro') {
      const audioPlaybackSec = this.audio.getIntroMusicPlaybackSec();
      const frame = this.introDirector.update(
        delta,
        this.character,
        this.combatVfx,
        this.camera,
        {
          onCue: (cue) => {
            this.audio.triggerIntroCue(cue);
            this.callbacks.onIntroCue?.(cue);
          },
          onSubtitleCueStart: (subCue) => {
            this.callbacks.onIntroSubtitleStart?.(subCue);
          },
        },
        audioPlaybackSec,
      );
      const introElapsed = this.introDirector.getElapsed();
      this.audio.updateIntroPlaybackElapsed(introElapsed);
      this.atmosphere.applyCinematicNightLighting(
        this.scene,
        this.renderer,
        this.materials,
        this.settings.shadowsEnabled,
        this.isSoftwareGl,
        frame.abyssTint,
      );
      this.atmosphere.update(frame.focusPos, elapsed);
      this.combatVfx.updateAmbientDust(frame.focusPos, elapsed, delta);
      this.camera.getWorldDirection(_camForward);
      this.audio.updateSpatialListener(this.camera.position, _camForward, this.camera.up);

      this.introHudAccum += delta;
      const changedBeat =
        frame.subtitleAr !== this.introLastSubtitleAr || frame.scene !== this.introLastScene;
      if (changedBeat || this.introHudAccum >= 0.032 || introElapsed >= INTRO_TOTAL_DURATION) {
        this.introHudAccum = 0;
        this.introLastSubtitleAr = frame.subtitleAr;
        this.introLastScene = frame.scene;
        const meta = INTRO_SCENE_META[frame.scene];
        this.callbacks.onIntroFrame?.({
          active: true,
          elapsed: introElapsed,
          duration: INTRO_TOTAL_DURATION,
          progress: THREE.MathUtils.clamp(introElapsed / INTRO_TOTAL_DURATION, 0, 1),
          scene: frame.scene,
          sceneTitleAr: meta.titleAr,
          sceneTitleEn: meta.titleEn,
          subtitleAr: frame.subtitleAr,
          subtitleEn: frame.subtitleEn,
          subtitleOpacity: frame.subtitleOpacity,
          subtitleOffsetPx: frame.subtitleOffsetPx,
          fadeOpacity: frame.fadeOpacity,
          flashOpacity: frame.flashOpacity,
          flashColor: frame.flashColor,
          titleRevealProgress: frame.titleRevealProgress,
          animeSpeedLines: frame.animeSpeedLines,
          audioSuspended: this.audio.isIntroAudioSuspended(),
        });
      }

      if (introElapsed >= INTRO_TOTAL_DURATION) {
        this.stopIntroCinematic(true);
        this.callbacks.onIntroCompleted?.();
      }
      return;
    }

    if (this.mode === 'menu') {
      this.menuOrbitAngle += delta * 0.042;
      const r = 44;
      const cx = 14 + Math.cos(this.menuOrbitAngle) * r;
      const cz = 8 + Math.sin(this.menuOrbitAngle) * r;
      this.camera.position.set(cx, 18.5 + Math.sin(elapsed * 0.22) * 1.8, cz);
      this.camera.lookAt(12, 4.0, 5);
      this.atmosphere.update(this.playerPos, elapsed);
      this.character.updateAnimation(delta, 'idle', 0, 0, 0);
      return;
    }

    if (this.mode === 'paused') {
      this.atmosphere.update(this.playerPos, elapsed);
      if (this.cityManagementDashboardOpen || this.militaryBaseDashboardOpen) {
        this.stepRawCityLife(delta);
        if (this.militaryBaseDashboardOpen) {
          this.militaryBase.update(
            delta,
            elapsed,
            this.playerPos,
            this.shadows.getOwnedShadows(),
            [],
            !this.inBossArena &&
              !this.inSecondBossWorld &&
              !this.inAstralDimension &&
              !this.inRagnaArena &&
              !this.inMuzanTunnel &&
              !this.inKPlusGateArena &&
              !this.inRandomGateWorld &&
              !this.inCityConquest,
            this.playerRotY,
            true,
          );
          this.cityConquest.update(delta, elapsed, this.cityConquestCallbacks);
          const bVer = this.militaryBase.getBuildingsVersion();
          if (bVer !== this.lastSyncedBuildingsVer) {
            this.lastSyncedBuildingsVer = bVer;
            this.cityConquest.syncDestructionVisuals(this.militaryBase.getBuildingsRef());
          }
        }
        this.rawCityDashboardHudAccum += delta;
        if (
          this.rawCityLife.consumeHudDirty() ||
          this.militaryBase.consumeHudDirty() ||
          this.rawCityDashboardHudAccum >= 0.45
        ) {
          this.rawCityDashboardHudAccum = 0;
          this.emitHud();
        }
      }
      return;
    }

    this.playTimeSeconds += delta;
    const nowMs = Date.now();
    const docVisible =
      typeof document === 'undefined' || document.visibilityState === 'visible';
    const hasMovementInput =
      this.keys.size > 0 || Math.hypot(this.virtualMoveX, this.virtualMoveY) > 0.08;
    const hasRecentGameplayInput =
      this.lastActiveGameplayInputAtMs > 0 &&
      nowMs - this.lastActiveGameplayInputAtMs <= 20_000;
    if (docVisible && (hasMovementInput || hasRecentGameplayInput)) {
      this.dailyActivePlayAccum += delta;
    }
    this.dailyCycleCheckAccum += delta;
    if (this.dailyCycleCheckAccum >= 1.0) {
      this.dailyCycleCheckAccum = 0;
      const cycleRenewed = ensureDailyMissionsCycleCurrent(this.dailyMissionsState, nowMs);
      if (cycleRenewed) {
        this.dailyActivePlayAccum = 0;
      }
      const timeSync = syncDailyMissionActivePlaySeconds(
        this.dailyMissionsState,
        Math.floor(this.dailyActivePlayAccum),
        nowMs,
      );
      if (timeSync.newlyCompleted.length > 0) {
        this.callbacks.onToast(
          `اكتملت مهمة يومية: ${timeSync.newlyCompleted[0].titleAr} — افتح المهام اليومية للاستلام (CLAIM)!`,
        );
      }
      if (cycleRenewed || timeSync.minuteChanged) {
        this.callbacks.onProgressChanged(false);
        this.emitHud();
      }
    }
    if (this.coinsBoost2xRemainingSec > 0) {
      this.coinsBoost2xRemainingSec = Math.max(0, this.coinsBoost2xRemainingSec - delta);
      if (this.coinsBoost2xRemainingSec <= 0) {
        this.callbacks.onToast('انتهت مدة تعزيز ×2 عملات!');
        this.callbacks.onProgressChanged(false);
        this.emitHud();
      }
    }
    if (this.xpBoost2xRemainingSec > 0) {
      this.xpBoost2xRemainingSec = Math.max(0, this.xpBoost2xRemainingSec - delta);
      if (this.xpBoost2xRemainingSec <= 0) {
        this.callbacks.onToast('انتهت مدة تعزيز ×2 XP!');
        this.callbacks.onProgressChanged(false);
        this.emitHud();
      }
    }
    let redeemHudDirty = false;
    if (this.luckBoost2xRemainingSec > 0) {
      this.luckBoost2xRemainingSec = Math.max(0, this.luckBoost2xRemainingSec - delta);
      if (this.luckBoost2xRemainingSec <= 0) {
        this.shadows.setLuckMultiplier(1);
        this.callbacks.onToast('انتهت مدة تعزيز ×2 حظ!');
        this.callbacks.onProgressChanged(false);
        redeemHudDirty = true;
      }
    }
    if (this.powerBoost50RemainingSec > 0) {
      this.powerBoost50RemainingSec = Math.max(0, this.powerBoost50RemainingSec - delta);
      if (this.powerBoost50RemainingSec <= 0) {
        this.shadows.setGlobalShadowPowerMultiplier(1);
        this.callbacks.onToast('انتهت مدة تعزيز +50% قوة اللاعب والظلال!');
        this.callbacks.onProgressChanged(false);
        redeemHudDirty = true;
      }
    }
    if (this.damageBoost25RemainingSec > 0) {
      this.damageBoost25RemainingSec = Math.max(0, this.damageBoost25RemainingSec - delta);
      if (this.damageBoost25RemainingSec <= 0) {
        this.callbacks.onToast('انتهت مدة تعزيز +25% ضرر!');
        this.callbacks.onProgressChanged(false);
        redeemHudDirty = true;
      }
    }
    const nowRedeemMs = Date.now();
    if (this.temporaryInfinityExpiresAtMs > 0 && nowRedeemMs >= this.temporaryInfinityExpiresAtMs) {
      this.temporaryInfinityExpiresAtMs = 0;
      if (!this.infinityAbilityUnlocked) {
        this.callbacks.onToast('انتهت مدة اللانهائية المؤقتة (ساعة واحدة)');
      }
      this.callbacks.onProgressChanged(false);
      redeemHudDirty = true;
    }
    if (this.temporaryGojoOutfitExpiresAtMs > 0 && nowRedeemMs >= this.temporaryGojoOutfitExpiresAtMs) {
      this.temporaryGojoOutfitExpiresAtMs = 0;
      if (!this.infinityAbilityUnlocked && this.gojoClearCount <= 0) {
        this.inventory = this.inventory.filter((it) => it.id !== GOJO_OUTFIT_ID);
        if (this.equipped.hoodieId === GOJO_OUTFIT_ID) {
          this.equipped.hoodieId = null;
          this.syncCharacterEquipment();
          this.syncPlayerDerivedStats(true);
        }
        this.hudInventoryDirty = true;
        this.callbacks.onToast('انتهت مدة لبس غوجو المؤقت (24 ساعة)');
      }
      this.callbacks.onProgressChanged(false);
      redeemHudDirty = true;
    }
    const hasAnyActiveRedeemTimer =
      this.coinsBoost2xRemainingSec > 0 ||
      this.xpBoost2xRemainingSec > 0 ||
      this.luckBoost2xRemainingSec > 0 ||
      this.powerBoost50RemainingSec > 0 ||
      this.damageBoost25RemainingSec > 0 ||
      this.temporaryInfinityExpiresAtMs > nowRedeemMs ||
      this.temporaryGojoOutfitExpiresAtMs > nowRedeemMs;
    if (hasAnyActiveRedeemTimer) {
      this.redeemTimerHudAccum += delta;
      if (this.redeemTimerHudAccum >= 1) {
        this.redeemTimerHudAccum = 0;
        redeemHudDirty = true;
      }
    } else {
      this.redeemTimerHudAccum = 0;
    }
    if (redeemHudDirty) {
      this.emitHud();
    }
    this.camera.getWorldDirection(_camForward);
    this.audio.updateSpatialListener(this.camera.position, _camForward, this.camera.up);

    // Gentle passive energy regeneration (much slower inside boss combat; healing phase uses exact lerp)
    if (this.rescuePhase === 'idle') {
      const inBossCombat =
        (this.inBossArena && this.firstGuardian.status === 'fighting') ||
        (this.inSecondBossWorld && this.darknessKing.status === 'fighting') ||
        (this.inRagnaArena && this.ragnaBoss.isFightable(true)) ||
        (this.inMuzanTunnel && this.muzanGuard.getStatus() === 'fighting') ||
        (this.inKPlusGateArena && this.kPlusGateArena.isFightable());
      const regenRate = inBossCombat ? 0.65 : 7.5;
      if (this.energy < this.maxEnergy) {
        this.energy = Math.min(this.maxEnergy, this.energy + regenRate * delta);
      }
    }

    if (this.abilityCooldownRemaining > 0) {
      this.abilityCooldownRemaining = Math.max(0, this.abilityCooldownRemaining - delta);
    }
    if (this.hoodieAbilityCooldownRemaining > 0) {
      this.hoodieAbilityCooldownRemaining = Math.max(0, this.hoodieAbilityCooldownRemaining - delta);
    }
    if (this.playerInfinityCooldownTimer > 0) {
      this.playerInfinityCooldownTimer = Math.max(0, this.playerInfinityCooldownTimer - delta);
    }
    if (this.playerVoidOverlayDelayTimer > 0) {
      this.playerVoidOverlayDelayTimer = Math.max(0, this.playerVoidOverlayDelayTimer - delta);
      if (this.playerVoidOverlayDelayTimer <= 0 && this.pendingPlayerVoidOverlayState) {
        const pending = this.pendingPlayerVoidOverlayState;
        this.pendingPlayerVoidOverlayState = null;
        this.unlimitedVoidOverlayTimer = pending.durationSec;
        this.unlimitedVoidOverlayState = {
          ...pending,
          startedAtMs: Date.now(),
        };
        this.emitHud();
      }
    }
    if (this.gojoInfinityCineTimer > 0) {
      this.gojoInfinityCineTimer = Math.max(0, this.gojoInfinityCineTimer - delta);
    } else if (this.gojoInfinityCineReturnTimer > 0) {
      this.gojoInfinityCineReturnTimer = Math.max(0, this.gojoInfinityCineReturnTimer - delta);
    }
    if (this.unlimitedVoidOverlayTimer > 0) {
      this.unlimitedVoidOverlayTimer = Math.max(0, this.unlimitedVoidOverlayTimer - delta);
      if (this.unlimitedVoidOverlayTimer <= 0 && this.unlimitedVoidOverlayState) {
        this.unlimitedVoidOverlayState = null;
        this.emitHud();
      }
    }
    if (this.playerInfinityActiveTimer > 0) {
      this.playerInfinityActiveTimer = Math.max(0, this.playerInfinityActiveTimer - delta);
      this.playerInfinityPulseAccum -= delta;
      if (this.playerInfinityPulseAccum <= 0) {
        this.playerInfinityPulseAccum = 0.85;
        this.combatVfx.spawnPlayerInfinityPulse(this.playerPos);
        if (this.inGojoVoidDomain) {
          const tPos = this.getGojoVoidTargetWorldPos();
          if (tPos) {
            this.combatVfx.spawnPlayerInfinityPulse(tPos);
          }
        }
      }
      if (this.playerInfinityActiveTimer <= 0) {
        if (this.inGojoVoidDomain) {
          this.exitGojoVoidDomain('expired');
        } else {
          this.character.setPlayerInfinityActive(false);
          this.audio.stopGojoInfinityAudio();
          this.callbacks.onToast('انتهت مدة INFINITY · عاد القتال إلى وضعه الطبيعي');
          this.emitHud();
        }
      }
    }
    if (this.dodgeCooldown > 0) {
      this.dodgeCooldown = Math.max(0, this.dodgeCooldown - delta);
    }
    if (this.brazierTickCooldown > 0) {
      this.brazierTickCooldown = Math.max(0, this.brazierTickCooldown - delta);
    }
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - delta * 1.6);
    }
    if (this.impactFrameTimer > 0) {
      this.impactFrameTimer = Math.max(0, this.impactFrameTimer - delta);
      if (this.impactFrameTimer <= 0 && this.impactFrame) {
        this.impactFrame = null;
        this.emitHud();
      }
    }
    if (this.bossDefeatCinematicTimer > 0) {
      this.bossDefeatCinematicTimer = Math.max(0, this.bossDefeatCinematicTimer - delta);
      if (
        this.bossDefeatCinematicTimer <= 0 &&
        this.inBossArena &&
        !this.foundingShadowExtractedForRun &&
        !this.varkonShadowRemnantSpawnedForRun &&
        this.firstGuardian.status === 'defeated'
      ) {
        // Wall & ceiling giants MUST wait until the player extracts the Founding Titan's shadow
        this.varkonShadowRemnantSpawnedForRun = true;
        const spawned = this.shadows.spawnFoundingBossInvasionRemnant(
          this.firstGuardian.position,
          this.currentBossRunIsFirstClear,
        );
        if (spawned) {
          this.audio.playShadowRemnantAppear();
          this.callbacks.onToast(
            'سقط العملاق المؤسس! اقترب من جثته واستخرج ظله (F) لتنهار جدران السقف!',
          );
        } else {
          this.foundingShadowExtractedForRun = true;
          this.giantInvasionSinkProgress = 1;
          this.firstGuardian.setPostDefeatSink(1);
          if (!this.giantInvasionTriggeredForRun) {
            this.giantInvasionTriggeredForRun = true;
            this.giantInvasion.startSequence(this.bossArena, this.giantCallbacks);
          }
        }
        this.emitHud();
      }
    }

    // Automatic rescue trigger & deferral resolution (activates without button when HP drops critically low <= 28%)
    if (this.rescuePhase !== 'idle') {
      this.updateAutomaticRescueSequence(delta, elapsed);
    } else if (this.pendingRescueTrigger || (this.hp > 0 && this.hp <= this.maxHp * 0.28)) {
      this.maybeTriggerAutomaticRescue();
    }

    const rescueActive = this.rescuePhase !== 'idle';
    const bossGateCineActive = this.bossGateEntryPhase !== 'idle';
    const secondGateCineActive = this.secondGateTransitionPhase !== 'idle';
    const ragnaAmbushLocked = this.isRagnaAmbushLocked();
    const summonSnapshot = this.shadows.getFoundingSummonSnapshot();
    const summonCineActive = Boolean(summonSnapshot);
    const transformCinematicActive =
      rescueActive ||
      bossGateCineActive ||
      secondGateCineActive ||
      ragnaAmbushLocked ||
      summonCineActive ||
      (this.inSecondBossWorld && this.darknessKing.isIntroActive()) ||
      (this.inBossArena &&
        (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked()));

    const kbForward = transformCinematicActive
      ? 0
      : (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const kbStrafe = transformCinematicActive
      ? 0
      : (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const forwardInput = THREE.MathUtils.clamp(kbForward + (transformCinematicActive ? 0 : this.virtualMoveY), -1, 1);
    const strafeInput = THREE.MathUtils.clamp(kbStrafe + (transformCinematicActive ? 0 : this.virtualMoveX), -1, 1);

    // Keep player camera turning (Q/E + mouse/touch) completely independent in Second Boss World
    const lockCameraTurn =
      rescueActive ||
      bossGateCineActive ||
      secondGateCineActive ||
      ragnaAmbushLocked ||
      summonCineActive ||
      (this.inBossArena &&
        (this.firstGuardian.isTransformCinematicActive() || this.giantInvasion.isCinematicLocked()));
    const keyTurn = lockCameraTurn
      ? 0
      : (this.keys.has('KeyQ') ? 1 : 0) - (this.keys.has('KeyE') ? 1 : 0);
    if (keyTurn !== 0) {
      this.cameraYaw += keyTurn * delta * 1.8;
    }

    const inputMag = Math.hypot(forwardInput, strafeInput);
    const wantsMove = inputMag > 0.08;
    if (this.isSittingOnSofa && wantsMove) {
      this.standUpFromSofa();
    }
    this.stamina = 1.0;
    const wantsRun =
      wantsMove &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint || inputMag > 0.92);

    _camForward.set(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw)).normalize();
    _camRight.set(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw)).normalize();

    const activeSpec = this.character.getActiveSpecialState();
    const guardianCombo = this.character.getGuardianComboState();
    const guardianThunder = this.character.getGuardianThunderState();

    if (ragnaAmbushLocked) {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 0, 10, delta);
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      if (this.ragnaAmbushPhase === 'ambush_kicking') {
        this.playerVel.set(0, 0, 0);
      } else {
        this.playerVel.x = 0;
        this.playerVel.z = Math.min(this.playerVel.z, -27.5);
      }
    } else if (guardianCombo.active) {
      this.animeCamBlend = THREE.MathUtils.damp(
        this.animeCamBlend,
        guardianCombo.stage === 'recover' ? 0 : 1.0,
        12,
        delta,
      );
      const liveTargetPos = this.resolveAnimeTargetPos();
      if (liveTargetPos) {
        const dx = liveTargetPos.x - this.playerPos.x;
        const dz = liveTargetPos.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const stopDist =
          this.animeComboTarget?.kind === 'boss' || this.animeComboTarget?.kind === 'giant'
            ? 2.45
            : 1.75;
        if (dist > 0.15) {
          const tYaw = Math.atan2(dx, dz);
          let diff = tYaw - this.playerRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerRotY += diff * (1 - Math.exp(-22 * delta));
        }

        const dirX = dist > 0.01 ? dx / dist : Math.sin(this.playerRotY);
        const dirZ = dist > 0.01 ? dz / dist : Math.cos(this.playerRotY);

        if (guardianCombo.stage === 'dash') {
          if (!this.animeDashSfxPlayed) {
            this.animeDashSfxPlayed = true;
            this.audio.playGuardianDash();
          }
          this.animeDashTrailTimer += delta;
          if (this.animeDashTrailTimer >= 0.065) {
            this.animeDashTrailTimer = 0;
            this.combatVfx.spawnGuardianDashTrail(this.playerPos, this.playerRotY);
          }
          const remaining = Math.max(0, dist - stopDist);
          const dashSpd = Math.min(24.0, remaining / Math.max(0.04, delta));
          this.playerVel.x = dirX * dashSpd;
          this.playerVel.z = dirZ * dashSpd;
        } else if (
          guardianCombo.stage === 'strike1' ||
          guardianCombo.stage === 'strike2' ||
          guardianCombo.stage === 'strike3'
        ) {
          if (dist > stopDist + 0.35) {
            const trackSpd = Math.min(12, (dist - stopDist) / Math.max(0.04, delta));
            this.playerVel.x = dirX * trackSpd;
            this.playerVel.z = dirZ * trackSpd;
          } else {
            this.playerVel.x = 0;
            this.playerVel.z = 0;
          }
        } else if (guardianCombo.stage === 'aerial') {
          if (!this.animeAerialJumpTriggered) {
            this.animeAerialJumpTriggered = true;
            this.playerVel.y = 5.4;
            this.isGrounded = false;
          }
          if (dist > stopDist + 0.25) {
            const trackSpd = Math.min(10, (dist - stopDist) / Math.max(0.05, delta));
            this.playerVel.x = dirX * trackSpd;
            this.playerVel.z = dirZ * trackSpd;
          } else {
            this.playerVel.x = 0;
            this.playerVel.z = 0;
          }
        } else if (guardianCombo.stage === 'finisher') {
          this.playerVel.x = 0;
          this.playerVel.z = 0;
          if (this.playerVel.y > -10) this.playerVel.y = -11;
        } else {
          this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, delta);
          this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, delta);
        }
      } else {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 16, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 16, delta);
      }
    } else if (guardianThunder.active) {
      this.animeCamBlend = THREE.MathUtils.damp(
        this.animeCamBlend,
        guardianThunder.stage === 'recover' ? 0 : 0.78,
        10,
        delta,
      );
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      const liveThunderPos = this.resolveCombatTargetPos(this.thunderTarget);
      if (liveThunderPos) {
        const tYaw = Math.atan2(
          liveThunderPos.x - this.playerPos.x,
          liveThunderPos.z - this.playerPos.z,
        );
        let diff = tYaw - this.playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY += diff * (1 - Math.exp(-16 * delta));
      }
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, delta);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, delta);
    } else if (this.dodgeTimer > 0) {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      this.dodgeTimer = Math.max(0, this.dodgeTimer - delta);
      this.playerVel.x = this.dodgeDir.x * 11.0;
      this.playerVel.z = this.dodgeDir.z * 11.0;
    } else if (activeSpec.id === 'guardian-execution') {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      const liveExecTarget = this.resolveCombatTargetPos(this.executionTarget);
      if (liveExecTarget && activeSpec.progress < 0.72) {
        const dx = liveExecTarget.x - this.playerPos.x;
        const dz = liveExecTarget.z - this.playerPos.z;
        if (Math.hypot(dx, dz) > 0.15) {
          const tYaw = Math.atan2(dx, dz);
          let diff = tYaw - this.playerRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerRotY += diff * (1 - Math.exp(-20 * delta));
        }
      }

      const fwdX = Math.sin(this.playerRotY);
      const fwdZ = Math.cos(this.playerRotY);

      if (activeSpec.progress < 0.22) {
        // Short preparation coil
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 16, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 16, delta);
        this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0.75, 12, delta);
      } else if (activeSpec.progress < 0.56) {
        // Rapid visible forward dash toward locked target
        if (!this.executionDashSfxPlayed) {
          this.executionDashSfxPlayed = true;
          this.audio.playGuardianExecutionDash();
        }
        this.executionDashTrailTimer += delta;
        if (this.executionDashTrailTimer >= 0.055) {
          this.executionDashTrailTimer = 0;
          this.combatVfx.spawnGuardianExecutionDash(this.playerPos, this.playerRotY);
        }
        if (liveExecTarget) {
          const dx = liveExecTarget.x - this.playerPos.x;
          const dz = liveExecTarget.z - this.playerPos.z;
          const dist = Math.hypot(dx, dz);
          const stopDist =
            this.executionTarget?.kind === 'boss' || this.executionTarget?.kind === 'giant'
              ? 2.45
              : 1.55;
          const dirX = dist > 0.01 ? dx / dist : fwdX;
          const dirZ = dist > 0.01 ? dz / dist : fwdZ;
          const remaining = Math.max(0, dist - stopDist);
          const dashSpd = Math.min(54.0, remaining / Math.max(0.035, delta));
          this.playerVel.x = dirX * dashSpd;
          this.playerVel.z = dirZ * dashSpd;
        } else {
          this.playerVel.x = fwdX * 17.5;
          this.playerVel.z = fwdZ * 17.5;
        }
        this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 1.0, 12, delta);
      } else if (activeSpec.progress < 0.84) {
        // Dedicated thrust follow-through
        const thrustStep = liveExecTarget
          ? (() => {
              const d = Math.hypot(liveExecTarget.x - this.playerPos.x, liveExecTarget.z - this.playerPos.z);
              const stopD =
                this.executionTarget?.kind === 'boss' || this.executionTarget?.kind === 'giant'
                  ? 2.45
                  : 1.55;
              return d > stopD + 0.15 ? 5.5 : 0;
            })()
          : 2.5;
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, fwdX * thrustStep, 18, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, fwdZ * thrustStep, 18, delta);
        this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 1.0, 12, delta);
      } else {
        // Smooth return to gameplay
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, delta);
        this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      }
    } else if (activeSpec.id === 'brooks-fire-combo') {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      const brooksState = this.character.getBrooksComboState();
      const liveTargetPos = this.resolveCombatTargetPos(this.brooksComboTarget);
      if (liveTargetPos && brooksState.progress < 0.72) {
        const dx = liveTargetPos.x - this.playerPos.x;
        const dz = liveTargetPos.z - this.playerPos.z;
        if (Math.hypot(dx, dz) > 0.15) {
          const tYaw = Math.atan2(dx, dz);
          let diff = tYaw - this.playerRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerRotY += diff * (1 - Math.exp(-18 * delta));
        }
      }

      if (this.character.consumeBrooksIgniteEvent()) {
        if (!this.character.getBrooksSwordWorldPos(_brooksBladeWorldTmp)) {
          _brooksBladeWorldTmp.set(
            this.playerPos.x + Math.sin(this.playerRotY) * 0.55,
            this.playerPos.y + 1.35,
            this.playerPos.z + Math.cos(this.playerRotY) * 0.55,
          );
        }
        this.combatVfx.spawnBrooksSwordIgnite(_brooksBladeWorldTmp);
        this.audio.playBrooksFireIgnite();
      }

      const fwdX = Math.sin(this.playerRotY);
      const fwdZ = Math.cos(this.playerRotY);

      if (brooksState.stage === 'prep' || brooksState.stage === 'ignite') {
        // Player stops running cleanly while camera smoothly zooms in toward the flaming sword
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 20, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 20, delta);
        this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 1.0, 9, delta);
      } else if (brooksState.stage === 'leap') {
        // Powerful jump toward enemy's head (collision-clamped horizontally)
        if (!this.brooksJumpTriggered) {
          this.brooksJumpTriggered = true;
          const isTallTitan =
            this.brooksComboTarget?.kind === 'boss' || this.brooksComboTarget?.kind === 'giant';
          this.playerVel.y = isTallTitan ? 9.4 : 8.2;
          this.isGrounded = false;
          this.audio.playJump();
        }
        if (liveTargetPos) {
          const dx = liveTargetPos.x - this.playerPos.x;
          const dz = liveTargetPos.z - this.playerPos.z;
          const dist = Math.hypot(dx, dz);
          const stopDist =
            this.brooksComboTarget?.kind === 'boss' || this.brooksComboTarget?.kind === 'giant'
              ? 2.65
              : 1.45;
          const dirX = dist > 0.01 ? dx / dist : fwdX;
          const dirZ = dist > 0.01 ? dz / dist : fwdZ;
          const remaining = Math.max(0, dist - stopDist);
          const leapSpd = Math.min(18.0, remaining / Math.max(0.08, delta));
          this.playerVel.x = dirX * leapSpd;
          this.playerVel.z = dirZ * leapSpd;
        } else {
          this.playerVel.x = fwdX * 7.8;
          this.playerVel.z = fwdZ * 7.8;
        }
        this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 0.72, 10, delta);
      } else if (brooksState.stage === 'thrust') {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, fwdX * 1.8, 16, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, fwdZ * 1.8, 16, delta);
        if (this.playerVel.y > -8.5) {
          this.playerVel.y = -8.5;
        }
        this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 0.55, 10, delta);
      } else {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, delta);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, delta);
        this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 0, 10, delta);
      }
    } else if (activeSpec.id === 'jump-combo') {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      if (this.comboTargetPos) {
        const dx = this.comboTargetPos.x - this.playerPos.x;
        const dz = this.comboTargetPos.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.4) {
          const tYaw = Math.atan2(dx, dz);
          let diff = tYaw - this.playerRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerRotY += diff * (1 - Math.exp(-16 * delta));
        }
        const fwdX = Math.sin(this.playerRotY);
        const fwdZ = Math.cos(this.playerRotY);
        if (activeSpec.progress < 0.3) {
          const dashSpd = dist > 1.8 ? 12.6 : 4.2;
          this.playerVel.x = fwdX * dashSpd;
          this.playerVel.z = fwdZ * dashSpd;
        } else {
          if (!this.comboJumpTriggered) {
            this.comboJumpTriggered = true;
            this.playerVel.y = 7.4;
            this.isGrounded = false;
            this.audio.playJump();
          }
          const airSpd = activeSpec.progress < 0.68 && dist > 1.55 ? 8.2 : 1.2;
          this.playerVel.x = fwdX * airSpd;
          this.playerVel.z = fwdZ * airSpd;
        }
      } else {
        const fwdX = Math.sin(this.playerRotY);
        const fwdZ = Math.cos(this.playerRotY);
        if (activeSpec.progress < 0.3) {
          this.playerVel.x = fwdX * 11.2;
          this.playerVel.z = fwdZ * 11.2;
        } else {
          if (!this.comboJumpTriggered) {
            this.comboJumpTriggered = true;
            this.playerVel.y = 7.4;
            this.isGrounded = false;
            this.audio.playJump();
          }
          const airSpd = activeSpec.progress < 0.68 ? 6.8 : 0.8;
          this.playerVel.x = fwdX * airSpd;
          this.playerVel.z = fwdZ * airSpd;
        }
      }
      this.comboCamBlend = THREE.MathUtils.damp(
        this.comboCamBlend,
        activeSpec.progress < 0.8 ? 1.0 : 0,
        10,
        delta,
      );
    } else {
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      if (this.animeCamBlend < 0.02) {
        this.animeComboTarget = null;
        this.animeStrikeCount = 0;
        this.thunderTarget = null;
      }
      this.brooksCamBlend = THREE.MathUtils.damp(this.brooksCamBlend, 0, 10, delta);
      if (this.brooksCamBlend < 0.02) {
        this.brooksComboTarget = null;
        this.brooksJumpTriggered = false;
      }
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 8, delta);
      if (this.comboCamBlend < 0.02) {
        this.comboTargetPos = null;
        this.comboJumpTriggered = false;
        this.executionTarget = null;
      }
      const spdMult = this.getSpeedMultiplier();
      const targetSpeed = wantsMove ? (wantsRun ? 7.6 : 3.55) * spdMult : 0;
      _moveDir.set(0, 0, 0);
      if (wantsMove) {
        _moveDir
          .addScaledVector(_camForward, forwardInput)
          .addScaledVector(_camRight, strafeInput)
          .normalize();
      }
      const targetVx = _moveDir.x * targetSpeed;
      const targetVz = _moveDir.z * targetSpeed;
      const curHoriz = Math.hypot(this.playerVel.x, this.playerVel.z);
      let accelRate: number;
      if (!this.isGrounded) {
        accelRate = wantsMove ? 3.4 : 2.1;
      } else if (!wantsMove) {
        accelRate = 13.8; // Crisp grounded stop without icy slide
      } else if (curHoriz > 0.6) {
        const alignDot =
          (this.playerVel.x * _moveDir.x + this.playerVel.z * _moveDir.z) / curHoriz;
        // Pivoting cleanly when cutting back vs progressive sprint ramp-up
        accelRate = alignDot < 0.25 ? 14.5 : wantsRun ? 8.2 : 10.2;
      } else {
        accelRate = wantsRun ? 8.8 : 10.6;
      }

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accelRate, delta);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accelRate, delta);
      if (!wantsMove && this.isGrounded && Math.hypot(this.playerVel.x, this.playerVel.z) < 0.08) {
        this.playerVel.x = 0;
        this.playerVel.z = 0;
      }
    }

    if (bossGateCineActive) {
      this.bossGateEntryTimer += delta;
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      this.playerVel.x = 0;
      this.playerVel.z = 0;
      this.playerVel.y = 0;

      // Turn player north toward the Boss Gate archway (Math.PI faces -Z)
      let yawDiff = Math.PI - this.playerRotY;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.playerRotY += yawDiff * (1 - Math.exp(-10 * delta));

      if (this.bossGateEntryPhase === 'opening') {
        const tOpen = Math.min(1, this.bossGateEntryTimer / 0.95);
        // Align smoothly right in front of the twin Boss Gate doors
        this.playerPos.x = THREE.MathUtils.lerp(this.bossGateStartPos.x, 0, tOpen);
        this.playerPos.z = THREE.MathUtils.lerp(
          this.bossGateStartPos.z,
          SURFACE_PORTAL_POS.z + 2.35,
          tOpen,
        );
        this.playerPos.y = 0.12;
        if (this.bossGateEntryTimer >= 0.95) {
          this.bossGateEntryPhase = 'walking';
        }
      } else if (this.bossGateEntryPhase === 'walking') {
        const walkDur = 1.4;
        const walkProgress = Math.min(1, (this.bossGateEntryTimer - 0.95) / walkDur);
        const targetPortalZ = SURFACE_PORTAL_POS.z - 1.55;
        this.playerPos.x = 0;
        this.playerPos.y = 0.12;
        this.playerPos.z = THREE.MathUtils.lerp(
          SURFACE_PORTAL_POS.z + 2.35,
          targetPortalZ,
          walkProgress,
        );
        this.playerVel.z = -((SURFACE_PORTAL_POS.z + 2.35 - targetPortalZ) / walkDur);
        this.bossGateStepTick += delta;
        if (this.bossGateStepTick >= 0.34) {
          this.bossGateStepTick = 0;
          this.audio.playFootstep('stone', false);
        }
        if (walkProgress >= 1) {
          // Seamless direct transition with ZERO loading screen!
          this.enterBossArena(true);
          return;
        }
      }
    } else if (secondGateCineActive) {
      this.secondGateTransitionTimer += delta;
      this.animeCamBlend = THREE.MathUtils.damp(this.animeCamBlend, 0, 10, delta);
      this.comboCamBlend = THREE.MathUtils.damp(this.comboCamBlend, 0, 10, delta);
      this.playerVel.x = 0;
      this.playerVel.z = 0;
      this.playerVel.y = 0;

      if (this.secondGateTransitionPhase === 'activating') {
        const targetYaw = -Math.PI / 2;
        let yawDiff = targetYaw - this.playerRotY;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.playerRotY += yawDiff * (1 - Math.exp(-10 * delta));

        const tAct = Math.min(1, this.secondGateTransitionTimer / 0.95);
        this.playerPos.x = THREE.MathUtils.lerp(
          this.secondGateStartPos.x,
          SECOND_GATE_POS.x + 3.2,
          tAct,
        );
        this.playerPos.z = THREE.MathUtils.lerp(
          this.secondGateStartPos.z,
          SECOND_GATE_POS.z,
          tAct,
        );
        this.playerPos.y = THREE.MathUtils.lerp(this.secondGateStartPos.y, 0.52, tAct);
        if (this.secondGateTransitionTimer >= 0.95) {
          this.secondGateTransitionPhase = 'entering';
          this.secondGateStepTick = 0;
          this.audio.playSecondPortalOpen();
          this.secondBossGate.triggerGateActivationPulse(2.5);
          this.cameraShake = Math.max(this.cameraShake, 0.34);
        }
      } else if (this.secondGateTransitionPhase === 'entering') {
        const targetYaw = -Math.PI / 2;
        let yawDiff = targetYaw - this.playerRotY;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.playerRotY += yawDiff * (1 - Math.exp(-12 * delta));

        const walkDur = 1.1;
        const walkProgress = Math.min(1, (this.secondGateTransitionTimer - 0.95) / walkDur);
        const startX = SECOND_GATE_POS.x + 3.2;
        const targetX = SECOND_GATE_POS.x + 0.7;
        this.playerPos.x = THREE.MathUtils.lerp(startX, targetX, walkProgress);
        this.playerPos.y = THREE.MathUtils.lerp(0.52, 0.68, walkProgress);
        this.playerPos.z = SECOND_GATE_POS.z;
        this.playerVel.x = -((startX - targetX) / walkDur);
        this.secondGateStepTick += delta;
        if (this.secondGateStepTick >= 0.32) {
          this.secondGateStepTick = 0;
          this.audio.playFootstep('stone', false);
        }
        if (walkProgress >= 1) {
          this.enterSecondBossWorld(true);
          return;
        }
      } else if (this.secondGateTransitionPhase === 'exiting') {
        const targetYaw = 0;
        let yawDiff = targetYaw - this.playerRotY;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.playerRotY += yawDiff * (1 - Math.exp(-12 * delta));

        const exitDur = 0.75;
        const exitP = Math.min(1, this.secondGateTransitionTimer / exitDur);
        this.playerPos.x = THREE.MathUtils.lerp(
          this.secondGateStartPos.x,
          SECOND_ARENA_EXIT_POS.x,
          exitP,
        );
        this.playerPos.z = THREE.MathUtils.lerp(
          this.secondGateStartPos.z,
          SECOND_ARENA_EXIT_POS.z - 0.2,
          exitP,
        );
        this.playerPos.y = SECOND_ARENA_CENTER.y;
        this.playerVel.z = 3.5;
        this.secondGateStepTick += delta;
        if (this.secondGateStepTick >= 0.3) {
          this.secondGateStepTick = 0;
          this.audio.playFootstep('stone', false);
        }
        if (exitP >= 1) {
          this.exitSecondBossWorld(true);
          return;
        }
      }
    } else if (!rescueActive) {
      this.playerPos.x += this.playerVel.x * delta;
      this.playerPos.z += this.playerVel.z * delta;
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      if (this.inGojoVoidDomain) {
        this.gojoVoidArena.resolveArenaConstraints(this.playerPos, 0.42);
      } else if (this.inBossArena) {
        this.bossArena.resolveArenaConstraints(this.playerPos, 0.38, true);
      } else if (this.inSecondBossWorld) {
        this.secondBossGate.resolveArenaConstraints(this.playerPos, 0.38);
      } else if (this.inAstralDimension) {
        this.astralPortalArena.resolveArenaConstraints(this.playerPos, 0.45);
      } else if (this.inRagnaArena) {
        const flyY = this.playerPos.y;
        this.ragnaArena.resolveArenaConstraints(this.playerPos, 0.38);
        if (this.ragnaAmbushPhase === 'ambush_flying') {
          this.playerPos.y = Math.max(RAGNA_ARENA_FLOOR_Y, flyY);
        }
      } else if (this.inMuzanTunnel) {
        this.muzanTunnelArena.resolveArenaConstraints(this.playerPos, 0.38);
      } else if (this.inKPlusGateArena) {
        this.kPlusGateArena.resolveArenaConstraints(this.playerPos, 0.4);
      } else if (this.inItachiArena) {
        this.itachiArena.clampPlayerInsideArena(this.playerPos);
      } else if (this.inRandomGateWorld) {
        this.randomGates.resolveArenaConstraints(this.playerPos, 0.38);
      } else if (this.citadel.isInsideUpperFloor()) {
        const floorY = getCitadelFloorElevation(this.citadel.getCurrentFloor());
        this.playerPos.x = THREE.MathUtils.clamp(
          this.playerPos.x,
          CITADEL_CHAMBER_BOUNDS.minX + 0.4,
          CITADEL_CHAMBER_BOUNDS.maxX - 0.4,
        );
        this.playerPos.z = THREE.MathUtils.clamp(
          this.playerPos.z,
          CITADEL_CHAMBER_BOUNDS.minZ + 0.4,
          CITADEL_CHAMBER_BOUNDS.maxZ - 0.4,
        );
        if (this.playerPos.y < floorY) {
          this.playerPos.y = floorY;
          if (this.playerVel.y < 0) this.playerVel.y = 0;
          this.isGrounded = true;
        }
      }

      this.playerVel.y -= 18.5 * delta;
      this.playerPos.y += this.playerVel.y * delta;

      const ground = this.physics.getGroundAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      this.currentSurface = ground.surface;
      this.lastGroundHeight = ground.height;

      if (this.playerPos.y <= ground.height) {
        if (!this.isGrounded && this.playerVel.y < -3.0) {
          this.character.triggerLand();
          this.audio.playLand(this.currentSurface);
          this.combatVfx.spawnFootstepDust(
            this.playerPos,
            true,
            this.currentSurface === 'grass' ? 0xcac0a2 : 0xe4dccb,
          );
          if (
            this.playerVel.y < -10.5 &&
            !guardianCombo.active &&
            activeSpec.id !== 'brooks-fire-combo' &&
            !ragnaAmbushLocked
          ) {
            const dmg = Math.round((Math.abs(this.playerVel.y) - 9.5) * 4.5);
            this.applyPlayerDamage(dmg, 'سقوط قوي');
          }
        }
        this.playerPos.y = ground.height;
        this.playerVel.y = 0;
        this.isGrounded = true;
      } else if (this.playerPos.y > ground.height + 0.14) {
        this.isGrounded = false;
      }

      // Flat-ground Training Ember Brazier contact check (surface only)
      if (!this.inBossArena && !this.inSecondBossWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inRandomGateWorld && !this.inCityConquest && !this.citadel.isInsideUpperFloor()) {
        const distBrazier = Math.hypot(
          this.playerPos.x - this.brazierPos.x,
          this.playerPos.z - this.brazierPos.z,
        );
        if (distBrazier < 0.72 && this.playerPos.y < 0.65 && this.brazierTickCooldown <= 0) {
          this.brazierTickCooldown = 0.95;
          this.applyPlayerDamage(12, 'حرارة موقد التدريب');
        }
      }
    } else {
      this.playerVel.set(0, 0, 0);
    }

    if (summonSnapshot) {
      this.playerVel.x = 0;
      this.playerVel.z = 0;
      let diff = summonSnapshot.playerAimYaw - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * (1 - Math.exp(-16 * delta));
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (
      !summonCineActive &&
      !guardianCombo.active &&
      !guardianThunder.active &&
      activeSpec.id !== 'guardian-execution' &&
      activeSpec.id !== 'brooks-fire-combo' &&
      wantsMove &&
      horizSpeed > 0.22 &&
      this.dodgeTimer <= 0
    ) {
      const targetRot = Math.atan2(this.playerVel.x, this.playerVel.z);
      let diff = targetRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnResponsive = horizSpeed > 5.0 ? 9.6 : 12.4;
      this.playerRotY += diff * (1 - Math.exp(-turnResponsive * delta));
    }

    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerRotY;

    if (bossGateCineActive) {
      this.movementState = this.bossGateEntryPhase === 'walking' ? 'walk' : 'idle';
    } else if (secondGateCineActive) {
      this.movementState =
        this.secondGateTransitionPhase === 'entering' ||
        this.secondGateTransitionPhase === 'exiting'
          ? 'walk'
          : 'idle';
    } else if (summonCineActive) {
      this.movementState = 'idle';
    } else if (this.character.getIsDodging()) {
      this.movementState = 'dodge';
    } else if (!this.isGrounded) {
      this.movementState = 'jump';
    } else if (horizSpeed > 4.65) {
      this.movementState = 'run';
    } else if (horizSpeed > 0.24) {
      this.movementState = 'walk';
    } else {
      this.movementState = 'idle';
    }

    let rotDelta = this.playerRotY - this.prevPlayerRotY;
    while (rotDelta > Math.PI) rotDelta -= Math.PI * 2;
    while (rotDelta < -Math.PI) rotDelta += Math.PI * 2;
    this.prevPlayerRotY = this.playerRotY;
    const turnVelocity = rotDelta / Math.max(delta, 0.008);

    let charSummonElapsed: number | null = null;
    if (summonSnapshot) {
      if (summonSnapshot.mode === 'extract') {
        const et = summonSnapshot.elapsed;
        if (et < 1.25) {
          charSummonElapsed = (et / 1.25) * 1.1;
        } else if (et < 3.25) {
          charSummonElapsed = 2.35 + ((et - 1.25) / 2.0) * 1.45;
        } else if (et < 6.05) {
          charSummonElapsed = 3.85 + ((et - 3.25) / 2.8) * 2.3;
        } else {
          charSummonElapsed = 6.2 + Math.min(1, (et - 6.05) / 0.6) * 0.65;
        }
      } else {
        charSummonElapsed = summonSnapshot.elapsed;
      }
    }

    const animGround = rescueActive
      ? this.rescuePhase === 'healing'
        ? this.playerPos.y
        : this.playerPos.y - 2.0
      : this.lastGroundHeight;

    const animRes = this.character.updateAnimation(
      delta,
      rescueActive ? 'idle' : this.movementState,
      rescueActive ? 0 : horizSpeed,
      rescueActive ? 0 : this.playerVel.y,
      Math.max(0, this.playerPos.y - animGround),
      rescueActive ? 0 : turnVelocity,
      charSummonElapsed,
    );
    if (!rescueActive && animRes.footstep && this.isGrounded) {
      this.audio.playFootstep(this.currentSurface, this.movementState === 'run');
      if (this.movementState === 'run' || this.currentSurface === 'grass') {
        this.combatVfx.spawnFootstepDust(
          this.playerPos,
          false,
          this.currentSurface === 'grass' ? 0xcac0a2 : 0xe4dccb,
        );
      }
    }
    if (!rescueActive && this.movementState === 'run' && this.isGrounded) {
      this.sprintStreakTimer -= delta;
      if (this.sprintStreakTimer <= 0) {
        this.sprintStreakTimer = 0.085;
        this.combatVfx.spawnSprintAirStreak(this.playerPos, this.playerRotY);
      }
    } else {
      this.sprintStreakTimer = 0;
    }
    if (!rescueActive && animRes.hitWindowTriggered) {
      const activeSword = this.getEquippedSword();
      if (activeSword) {
        if (animRes.attackKind === 'special') {
          const swordScale = this.getEquippedSwordAudioScale();
          this.audio.playSwordSlash({
            powerScale: Math.min(1.5, swordScale * 1.18),
            comboStep: animRes.comboStep || 1,
            isFinisher: true,
            isSpecial: true,
          });
        } else {
          this.playSwordSwingWithEffects(activeSword, animRes.comboStep || 1);
        }
      }
      this.resolveMeleeHit(animRes.attackKind, animRes.comboStep, animRes.specialId);
    }
    if (animRes.specialMultiStrikeIndex > 0 && animRes.specialId === 'infinity-ten-slash') {
      const strikeIdx = animRes.specialMultiStrikeIndex;
      const swordScale = this.getEquippedSwordAudioScale();
      this.audio.playSwordSlash({
        powerScale: swordScale,
        comboStep: strikeIdx,
        isFinisher: strikeIdx === 10,
        isSpecial: true,
      });
      if (strikeIdx === 10) {
        this.audio.playComboFinisher(swordScale);
      } else {
        this.audio.playSwordSwing(((strikeIdx - 1) % 3) + 1);
      }
      this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, strikeIdx, 'infinity-ten-slash');
      this.resolveMeleeHit('special', strikeIdx, 'infinity-ten-slash');
    }
    if (animRes.specialMultiStrikeIndex > 0 && animRes.specialId === 'muzan-crimson-twin-storm') {
      const strikeIdx = animRes.specialMultiStrikeIndex;
      const swordScale = this.getEquippedSwordAudioScale();
      this.audio.playSwordSlash({
        powerScale: swordScale,
        comboStep: strikeIdx,
        isFinisher: strikeIdx === 10,
        isSpecial: true,
      });
      if (strikeIdx === 10) {
        this.audio.playComboFinisher(swordScale);
      } else {
        this.audio.playSwordSwing(((strikeIdx - 1) % 3) + 1);
      }
      this.combatVfx.spawnSlashTrail(this.playerPos, this.playerRotY, strikeIdx, 'muzan-crimson-twin-storm');
      this.resolveMeleeHit('special', strikeIdx, 'muzan-crimson-twin-storm');
    }
    if (animRes.specialMultiStrikeIndex > 0 && animRes.specialId === 'elemental-lightning-thunder') {
      const strikeIdx = animRes.specialMultiStrikeIndex;
      const swordScale = this.getEquippedSwordAudioScale();
      const strikeFwd = strikeIdx === 3 ? 2.8 : 2.2;
      const strikePos = _npcImpactTmp.set(
        this.playerPos.x + Math.sin(this.playerRotY) * strikeFwd,
        this.playerPos.y,
        this.playerPos.z + Math.cos(this.playerRotY) * strikeFwd,
      );
      this.audio.playSwordSlash({
        powerScale: swordScale,
        comboStep: strikeIdx,
        isFinisher: strikeIdx === 3,
        isSpecial: true,
      });
      this.audio.playElementalThunderCombo(strikeIdx);
      this.combatVfx.spawnLightningThunderCombo(
        strikePos,
        strikeIdx,
        strikeIdx === 3 ? 4.8 : 3.2,
      );
      this.resolveMeleeHit('special', strikeIdx, 'elemental-lightning-thunder');
    }
    if (animRes.thunderStrikeTriggered) {
      this.resolveGuardianThunderStrike();
    }
    const gStrike = animRes.guardianStrikeIndex;
    if (gStrike === 1 || gStrike === 2 || gStrike === 3 || gStrike === 4) {
      this.resolveGuardianAnimeStrike(gStrike);
    }

    if (this.bossBumpCooldown > 0) {
      this.bossBumpCooldown = Math.max(0, this.bossBumpCooldown - delta);
    }

    let insideBldg = null;
    const skipPlayerPush =
      rescueActive ||
      ragnaAmbushLocked ||
      summonCineActive ||
      this.dodgeTimer > 0 ||
      guardianCombo.active ||
      activeSpec.id === 'guardian-execution' ||
      activeSpec.id === 'brooks-fire-combo';

    // Autonomous KIRO CITY life & economy runs continuously even when the player is far away or in another zone
    this.stepRawCityLife(delta);

    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      this.gojoVoidArena.update(delta, elapsed, this.playerPos);
      this.updateGojoVoidDomainTarget(delta, elapsed, rescueActive);
      if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
        const tPos = this.getGojoVoidTargetWorldPos();
        if (!skipPlayerPush && tPos) {
          const dxT = this.playerPos.x - tPos.x;
          const dzT = this.playerPos.z - tPos.z;
          const distT = Math.hypot(dxT, dzT);
          const minDistT = Math.max(1.05, this.gojoVoidDomainState.combatRadius);
          if (distT < minDistT && distT > 0.001) {
            const overlap = minDistT - distT;
            this.playerPos.x += (dxT / distT) * overlap;
            this.playerPos.z += (dzT / distT) * overlap;
          }
        }
        this.gojoVoidArena.resolveArenaConstraints(this.playerPos, 0.42);
        this.character.root.position.copy(this.playerPos);
        if (this.inGojoVoidDomain && !this.isGojoVoidDomainTargetAlive()) {
          this.exitGojoVoidDomain('target_defeated');
        }
      }
    } else if (this.inBossArena) {
      if (this.firstGuardian.status === 'dormant' && this.bossArena.hasEnteredCombatZone(this.playerPos)) {
        this.rescueUsedForCurrentBoss = false;
        this.pendingRescueTrigger = false;
        this.bossArena.setGateLocked(true);
        this.bossSeqCounter += 1;
        this.firstGuardian.startAwakening(this.bossSeqCounter, this.bossArena);
        this.audio.playBossSlam();
      }
      this.bossArena.update(
        delta,
        elapsed,
        this.encounterCompletedForRun,
        true,
        this.playerPos,
        this.currentLightDistanceScale,
      );
      this.firstGuardian.update(delta, elapsed, this.playerPos, this.bossArena, this.bossCallbacks, {
        sRankTarget: this.shadows.getSRankCombatTarget(),
        playerProtectedByRescue: rescueActive,
      });

      if (this.giantInvasion.isActive()) {
        this.giantInvasionSinkProgress = Math.max(
          this.giantInvasionSinkProgress,
          Math.min(1, this.giantInvasionSinkProgress + delta * 0.85),
        );
        this.firstGuardian.setPostDefeatSink(this.giantInvasionSinkProgress);
      }
      this.giantInvasion.update(delta, elapsed, this.playerPos, this.bossArena, this.giantCallbacks);

      if (
        !skipPlayerPush &&
        this.firstGuardian.status !== 'dormant' &&
        this.firstGuardian.status !== 'defeated' &&
        Math.abs(this.playerPos.y - this.firstGuardian.position.y) < 3.5
      ) {
        const dxB = this.playerPos.x - this.firstGuardian.position.x;
        const dzB = this.playerPos.z - this.firstGuardian.position.z;
        const distB = Math.hypot(dxB, dzB);
        const minBossDist = this.firstGuardian.getCombatRadius();
        if (distB < minBossDist && distB > 0.001) {
          const overlap = minBossDist - distB;
          this.playerPos.x += (dxB / distB) * overlap;
          this.playerPos.z += (dzB / distB) * overlap;
          this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
          this.bossArena.resolveArenaConstraints(this.playerPos, 0.38, true);
          this.character.root.position.copy(this.playerPos);
          if (this.bossBumpCooldown <= 0 && horizSpeed > 0.5) {
            this.bossBumpCooldown = 0.85;
            this.audio.playSoftBump(0.85);
          }
        }
      }

      if (!skipPlayerPush && this.giantInvasion.isActive()) {
        for (let gi = 0; gi < this.giantInvasion.allGiants.length; gi++) {
          const g = this.giantInvasion.allGiants[gi];
          if (g.status === 'hidden' || g.status === 'defeated') continue;
          const dxG = this.playerPos.x - g.position.x;
          const dzG = this.playerPos.z - g.position.z;
          const distG = Math.hypot(dxG, dzG);
          const minGiantDist = g.radius + 0.36;
          if (distG < minGiantDist && distG > 0.001) {
            const overlap = minGiantDist - distG;
            this.playerPos.x += (dxG / distG) * overlap;
            this.playerPos.z += (dzG / distG) * overlap;
            this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
            this.bossArena.resolveArenaConstraints(this.playerPos, 0.38, true);
            this.character.root.position.copy(this.playerPos);
          }
        }
      }
    } else if (this.inSecondBossWorld) {
      this.secondBossGate.update(
        delta,
        elapsed,
        true,
        this.playerPos,
        this.currentLightDistanceScale,
      );
      const sRankTarget = this.shadows.getSRankCombatTarget();
      this.darknessKing.update(
        delta,
        elapsed,
        this.playerPos,
        this.secondBossGate,
        this.darknessCallbacks,
        {
          sRankTarget: sRankTarget ? { position: sRankTarget.pos, alive: true } : null,
          playerProtectedByRescue: rescueActive,
        },
      );
      if (
        !skipPlayerPush &&
        this.darknessKing.status !== 'dormant' &&
        this.darknessKing.status !== 'defeated'
      ) {
        const dxB = this.playerPos.x - this.darknessKing.position.x;
        const dzB = this.playerPos.z - this.darknessKing.position.z;
        const distB = Math.hypot(dxB, dzB);
        const minBossDist = this.darknessKing.getCombatRadius();
        if (distB < minBossDist && distB > 0.001) {
          const overlap = minBossDist - distB;
          this.playerPos.x += (dxB / distB) * overlap;
          this.playerPos.z += (dzB / distB) * overlap;
        }
      }
      this.audio.setSecondBossMusicIntensity(this.darknessKing.phase === 3 ? 'enraged' : 'battle');
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      this.secondBossGate.resolveArenaConstraints(this.playerPos, 0.38);
      this.character.root.position.copy(this.playerPos);
    } else if (this.inAstralDimension) {
      this.astralPortalArena.update(delta, true);
      const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
      const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
      this.astralTitan.update(
        delta,
        this.playerPos,
        this.mode === 'playing' && this.hp > 0 && !rescueActive,
        firstShadowPos,
        true,
        {
          onDamagePlayer: (amount, knockDir, knockForce, labelAr) => {
            if (this.dodgeTimer > 0) return;
            this.playerVel.x += knockDir.x * knockForce;
            this.playerVel.z += knockDir.z * knockForce;
            this.applyPlayerDamage(amount, labelAr);
          },
          onScreenShake: (intensity) => {
            this.cameraShake = Math.max(this.cameraShake, intensity * 0.42);
          },
          onImpactFrame: (labelAr) => {
            this.triggerImpactFrame('astral-eye', labelAr, 0.24);
          },
          onPortalPullComplete: () => {},
          onPortalSurge: (amt) => this.astralPortalArena.triggerPortalSurge(amt),
          onBossSwingSfx: () => {},
          onBossSlamSfx: () => {
            this.audio.playExplosionImpact(1.05);
            this.audio.playBossSlam();
          },
          onBossBurstSfx: () => this.audio.playBossAdaptiveFlare(),
          canAutoRespawn: () => !this.shadows.isAstralExtractionActive(),
          onRespawned: () => {
            this.astralTitanDefeated = false;
            this.astralLastSavedHp = ASTRAL_TITAN_MAX_HP;
            this.astralRunRewardClaimed = false;
            this.bossRewardRunSeq += 1;
            this.activeAstralRunRewardId = `astral-${this.bossRewardRunSeq}-${Date.now().toString(36)}`;
            this.astralPortalArena.setCityPortalOpen(false, true);
            this.astralPortalArena.setDangerIntensity(0);
            this.syncZoneVisibility();
            this.callbacks.onToast(
              'عاد العملاق النجمي ASTRAL TITAN للظهور بكامل صحته (10,000,000 HP)!',
            );
            this.emitHud();
          },
        },
      );
      if (!skipPlayerPush && this.astralTitan.isAlive()) {
        const dxA = this.playerPos.x - this.astralTitan.position.x;
        const dzA = this.playerPos.z - this.astralTitan.position.z;
        const distA = Math.hypot(dxA, dzA);
        const minDistA = this.astralTitan.getCombatRadius();
        if (distA < minDistA && distA > 0.001) {
          const overlap = minDistA - distA;
          this.playerPos.x += (dxA / distA) * overlap;
          this.playerPos.z += (dzA / distA) * overlap;
        }
      }
      this.astralPortalArena.resolveArenaConstraints(this.playerPos, 0.45);
      this.character.root.position.copy(this.playerPos);
      if (this.astralTitan.isAlive() && Math.abs(this.astralTitan.hp - this.astralLastSavedHp) >= 250_000) {
        this.astralLastSavedHp = Math.round(this.astralTitan.hp);
        this.callbacks.onProgressChanged(false);
      }
    } else if (this.inRagnaArena) {
      this.ragnaArena.update(delta, true);
      if (this.ragnaAmbushPhase !== 'idle') {
        this.ragnaAmbushTimer += delta;
        if (this.ragnaAmbushPhase === 'ambush_kicking' && this.ragnaAmbushTimer >= 1.15 && !this.ragnaAmbushKickApplied) {
          this.handleRagnaAmbushKickImpact(this.playerPos);
        }
        if (this.ragnaArena.hasReachedArenaAfterAmbush(this.playerPos) || this.ragnaAmbushTimer >= 2.25) {
          this.completeRagnaAmbushToFight();
        }
      }
      const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
      const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
      this.ragnaBoss.update(
        delta,
        this.playerPos,
        this.mode === 'playing' && this.hp > 0 && !rescueActive,
        firstShadowPos,
        this.ragnaCallbacks,
      );
      if (!skipPlayerPush && this.ragnaBoss.isFightable(true)) {
        const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
        const dxR = this.playerPos.x - rPos.x;
        const dzR = this.playerPos.z - rPos.z;
        const distR = Math.hypot(dxR, dzR);
        const minDistR = this.ragnaBoss.getCombatRadius();
        if (distR < minDistR && distR > 0.001) {
          const overlap = minDistR - distR;
          this.playerPos.x += (dxR / distR) * overlap;
          this.playerPos.z += (dzR / distR) * overlap;
        }
      }
      if (!this.isRagnaAmbushLocked()) {
        this.ragnaArena.resolveArenaConstraints(this.playerPos, 0.38);
      }
      this.character.root.position.copy(this.playerPos);
      if (
        !this.isRagnaAmbushLocked() &&
        this.mode === 'playing' &&
        this.ragnaArena.isAtExitThreshold(this.playerPos)
      ) {
        this.exitRagnaArena();
        return;
      }
    } else if (this.inMuzanTunnel) {
      this.muzanTunnelArena.update(delta, true);
      const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
      const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
      this.muzanGuard.update(
        delta,
        this.playerPos,
        this.mode === 'playing' && this.hp > 0 && !rescueActive,
        firstShadowPos,
        this.muzanCallbacks,
      );
      if (!skipPlayerPush && this.muzanGuard.isFightable()) {
        const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
        const dxM = this.playerPos.x - mPos.x;
        const dzM = this.playerPos.z - mPos.z;
        const distM = Math.hypot(dxM, dzM);
        const minDistM = this.muzanGuard.getCombatRadius();
        if (distM < minDistM && distM > 0.001) {
          const overlap = minDistM - distM;
          this.playerPos.x += (dxM / distM) * overlap;
          this.playerPos.z += (dzM / distM) * overlap;
        }
      }
      this.muzanTunnelArena.resolveArenaConstraints(this.playerPos, 0.38);
      this.character.root.position.copy(this.playerPos);
      if (this.mode === 'playing') {
        if (this.muzanTunnelArena.isAtExitThreshold(this.playerPos)) {
          this.exitMuzanTunnel();
          return;
        }
        if (
          this.muzanTunnelArena.isDoorUnlocked() &&
          this.muzanTunnelArena.isAtKPlusGateThreshold(this.playerPos)
        ) {
          this.enterKPlusGateArena();
          return;
        }
      }
    } else if (this.inKPlusGateArena) {
      const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
      const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
      this.kPlusGateArena.update(
        delta,
        this.playerPos,
        this.mode === 'playing' && this.hp > 0 && !rescueActive,
        firstShadowPos,
        this.kPlusCallbacks,
      );
      if (!skipPlayerPush && this.kPlusGateArena.isFightable()) {
        const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
        const dxK = this.playerPos.x - kPos.x;
        const dzK = this.playerPos.z - kPos.z;
        const distK = Math.hypot(dxK, dzK);
        const minDistK = this.kPlusGateArena.getCombatRadius();
        if (distK < minDistK && distK > 0.001) {
          const overlap = minDistK - distK;
          this.playerPos.x += (dxK / distK) * overlap;
          this.playerPos.z += (dzK / distK) * overlap;
        }
      }
      this.kPlusGateArena.resolveArenaConstraints(this.playerPos, 0.4);
      this.character.root.position.copy(this.playerPos);
      if (this.mode === 'playing' && this.kPlusGateArena.isAtExitThreshold(this.playerPos)) {
        this.exitKPlusGateArena(false);
        return;
      }
    } else if (this.inItachiArena) {
      this.itachiArena.update(delta);
      this.inItachiBossUpdate = true;
      try {
        this.itachiBoss.update(
          delta,
          true,
          this.playerPos,
          this.mode === 'playing' && this.hp > 0 && !rescueActive,
          this.maxHp,
          this.itachiCallbacks,
        );
      } finally {
        this.inItachiBossUpdate = false;
      }
      if (this.pendingItachiDeathRespawn) {
        this.pendingItachiDeathRespawn = false;
        this.completeItachiDeathRespawn();
      } else {
        if (!skipPlayerPush && this.itachiBoss.isFightable(true)) {
          const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
          const dxI = this.playerPos.x - iPos.x;
          const dzI = this.playerPos.z - iPos.z;
          const distI = Math.hypot(dxI, dzI);
          const minDistI = this.itachiBoss.getCombatRadius();
          if (distI < minDistI && distI > 0.001) {
            const overlap = minDistI - distI;
            this.playerPos.x += (dxI / distI) * overlap;
            this.playerPos.z += (dzI / distI) * overlap;
          }
        }
        this.itachiArena.clampPlayerInsideArena(this.playerPos);
        this.character.root.position.copy(this.playerPos);
      }
    } else if (this.inRandomGateWorld) {
      this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
      this.randomGates.resolveArenaConstraints(this.playerPos, 0.38);
      this.character.root.position.copy(this.playerPos);
    } else {
      if (!this.inCityConquest) {
        this.citadel.update(
          delta,
          elapsed,
          this.playerPos,
          this.isCitadelEntryUnlocked(),
          this.physics,
          this.shadows,
          this.combatVfx,
          this.getLuckMultiplier(),
          this.getCitadelCallbacks(),
        );
      }
      if (!this.inCityConquest && !this.citadel.isInsideUpperFloor()) {
        this.surfaceTick = (this.surfaceTick + 1) & 1023;
        const towerDistSq =
          (this.playerPos.x - TOWER_CENTER_POS.x) * (this.playerPos.x - TOWER_CENTER_POS.x) +
          (this.playerPos.z - TOWER_CENTER_POS.z) * (this.playerPos.z - TOWER_CENTER_POS.z);
        if (towerDistSq <= 75 * 75 || this.surfaceTick % 4 === 0) {
          const bDt = Math.min(0.24, delta + this.bossArenaSkipAccum);
          this.bossArenaSkipAccum = 0;
          this.bossArena.update(
            bDt,
            elapsed,
            false,
            false,
            this.playerPos,
            this.currentLightDistanceScale,
          );
        } else {
          this.bossArenaSkipAccum += delta;
        }

        const sgDistSq =
          (this.playerPos.x - SECOND_GATE_POS.x) * (this.playerPos.x - SECOND_GATE_POS.x) +
          (this.playerPos.z - SECOND_GATE_POS.z) * (this.playerPos.z - SECOND_GATE_POS.z);
        if (sgDistSq <= 75 * 75 || (this.surfaceTick + 1) % 4 === 0) {
          const sgDt = Math.min(0.24, delta + this.secondGateSkipAccum);
          this.secondGateSkipAccum = 0;
          this.secondBossGate.update(
            sgDt,
            elapsed,
            false,
            this.playerPos,
            this.currentLightDistanceScale,
          );
        } else {
          this.secondGateSkipAccum += delta;
        }
        insideBldg = this.buildings.getInsideBuilding(this.playerPos);
        this.lastInsideBldg = insideBldg;
        _npcPlayerCtx.pos.copy(this.playerPos);
        _npcPlayerCtx.vel.copy(this.playerVel);
        _npcPlayerCtx.speed = horizSpeed;
        _npcPlayerCtx.isSprinting = this.movementState === 'run';
        _npcPlayerCtx.hasSword = Boolean(this.equipped.swordId);
        _npcPlayerCtx.isAttacking = this.character.getIsAttacking();
        _npcPlayerCtx.insideBuildingId = insideBldg ? insideBldg.id : null;
        _npcPlayerCtx.timeOfDay = this.rawCityLife.getDerivedTimeOfDay();

        this.playerHouses.update(
          delta,
          this.playerPos,
          _camFrustum,
          this.currentCullDistanceScale,
        );
        this.npcs.update(
          delta,
          elapsed,
          _npcPlayerCtx,
          this.physics,
          this.brazierAvoidCircles,
          _camFrustum,
          this.currentCullDistanceScale,
          this.surfaceTick,
        );
        this.npcs.updateEnemies(
          delta,
          elapsed,
          this.playerPos,
          Boolean(insideBldg),
          this.physics,
          (dmg, label) => this.applyPlayerDamage(dmg, label),
          this.brazierAvoidCircles,
          (defeatedEnemy) => {
            const spawned = this.shadows.spawnMonsterRemnant(
              defeatedEnemy.id,
              defeatedEnemy.position,
              false,
            );
            if (spawned) {
              this.audio.playShadowRemnantAppear();
            }
          },
          _camFrustum,
          this.currentCullDistanceScale,
          this.surfaceTick,
        );

        const prePushX = this.playerPos.x;
        const prePushZ = this.playerPos.z;
        this.npcs.resolvePlayerTouchCollisions(
          this.playerPos,
          this.playerVel,
          delta,
          this.movementState === 'run',
          skipPlayerPush,
          this.physics,
          (intensity) => this.audio.playSoftBump(intensity),
        );
        this.customMap.update(
          delta,
          this.playerPos,
          this.mode === 'playing',
          (dmg, label) => this.applyPlayerDamage(dmg, label),
        );
        const activeShadowTargets = this.shadows.getActiveShadowTargetPositions();
        const firstShadowPos = activeShadowTargets.length > 0 ? activeShadowTargets[0].pos : null;
        const sasukeDistSq =
          (this.playerPos.x - SASUKE_ARENA_CENTER.x) * (this.playerPos.x - SASUKE_ARENA_CENTER.x) +
          (this.playerPos.z - SASUKE_ARENA_CENTER.z) * (this.playerPos.z - SASUKE_ARENA_CENTER.z);
        const sasukeIdleFar =
          sasukeDistSq > 68 * 68 &&
          (this.sasukeBoss.getStatus() === 'dormant' || this.sasukeBoss.getStatus() === 'defeated');
        if (!sasukeIdleFar || (this.surfaceTick + 2) % 4 === 0) {
          const sDt = Math.min(0.24, delta + this.sasukeSkipAccum);
          this.sasukeSkipAccum = 0;
          this.sasukeBoss.update(
            sDt,
            this.playerPos,
            this.mode === 'playing' && this.hp > 0,
            firstShadowPos,
            this.sasukeCallbacks,
          );
        } else {
          this.sasukeSkipAccum += delta;
        }
        if (!skipPlayerPush && this.sasukeBoss.isAlive()) {
          const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
          const dxS = this.playerPos.x - sPos.x;
          const dzS = this.playerPos.z - sPos.z;
          const distS = Math.hypot(dxS, dzS);
          const minSasukeDist = this.sasukeBoss.getCombatRadius();
          if (distS < minSasukeDist && distS > 0.001) {
            const overlap = minSasukeDist - distS;
            this.playerPos.x += (dxS / distS) * overlap;
            this.playerPos.z += (dzS / distS) * overlap;
          }
        }
        const elemPosTmp = this.elementalBoss.getCombatPosition(_elementalPosTmp);
        const elemDistSq =
          (this.playerPos.x - elemPosTmp.x) * (this.playerPos.x - elemPosTmp.x) +
          (this.playerPos.z - elemPosTmp.z) * (this.playerPos.z - elemPosTmp.z);
        const elemIdleFar =
          elemDistSq > 68 * 68 &&
          (this.elementalBoss.getStatus() === 'dormant' || this.elementalBoss.getStatus() === 'defeated');
        if (!elemIdleFar || (this.surfaceTick + 3) % 4 === 0) {
          const eDt = Math.min(0.24, delta + this.elemSkipAccum);
          this.elemSkipAccum = 0;
          this.elementalBoss.update(
            eDt,
            this.playerPos,
            this.mode === 'playing' && this.hp > 0,
            firstShadowPos,
            this.elementalCallbacks,
          );
        } else {
          this.elemSkipAccum += delta;
        }
        if (!skipPlayerPush && this.elementalBoss.isAlive()) {
          const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
          const dxE = this.playerPos.x - ePos.x;
          const dzE = this.playerPos.z - ePos.z;
          const distE = Math.hypot(dxE, dzE);
          const minElemDist = this.elementalBoss.getCombatRadius();
          if (distE < minElemDist && distE > 0.001) {
            const overlap = minElemDist - distE;
            this.playerPos.x += (dxE / distE) * overlap;
            this.playerPos.z += (dzE / distE) * overlap;
          }
        }
        const gojoDistSq =
          (this.playerPos.x - GOJO_ARENA_CENTER.x) * (this.playerPos.x - GOJO_ARENA_CENTER.x) +
          (this.playerPos.z - GOJO_ARENA_CENTER.z) * (this.playerPos.z - GOJO_ARENA_CENTER.z);
        const gojoIdleFar =
          gojoDistSq > 68 * 68 &&
          this.gojoBoss.getStatus() === 'dormant';
        if (!gojoIdleFar || (this.surfaceTick + 1) % 4 === 0) {
          const gDt = Math.min(0.24, delta + this.gojoSkipAccum);
          this.gojoSkipAccum = 0;
          this.gojoBoss.update(
            gDt,
            this.playerPos,
            this.mode === 'playing' && this.hp > 0,
            firstShadowPos,
            this.gojoCallbacks,
          );
        } else {
          this.gojoSkipAccum += delta;
        }
        if (!skipPlayerPush && this.gojoBoss.isAlive()) {
          const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
          const dxG = this.playerPos.x - gPos.x;
          const dzG = this.playerPos.z - gPos.z;
          const distG = Math.hypot(dxG, dzG);
          const minGojoDist = this.gojoBoss.getCombatRadius();
          if (distG < minGojoDist && distG > 0.001) {
            const overlap = minGojoDist - distG;
            this.playerPos.x += (dxG / distG) * overlap;
            this.playerPos.z += (dzG / distG) * overlap;
          }
        }
        const ragnaDistSq =
          (this.playerPos.x - RAGNA_ENTRANCE_POS.x) * (this.playerPos.x - RAGNA_ENTRANCE_POS.x) +
          (this.playerPos.z - RAGNA_ENTRANCE_POS.z) * (this.playerPos.z - RAGNA_ENTRANCE_POS.z);
        const muzanDistSq =
          (this.playerPos.x - MUZAN_TUNNEL_ENTRANCE_POS.x) * (this.playerPos.x - MUZAN_TUNNEL_ENTRANCE_POS.x) +
          (this.playerPos.z - MUZAN_TUNNEL_ENTRANCE_POS.z) * (this.playerPos.z - MUZAN_TUNNEL_ENTRANCE_POS.z);
        const astralDistSq =
          (this.playerPos.x - ASTRAL_CITY_CENTER.x) * (this.playerPos.x - ASTRAL_CITY_CENTER.x) +
          (this.playerPos.z - ASTRAL_CITY_CENTER.z) * (this.playerPos.z - ASTRAL_CITY_CENTER.z);
        const anyPortalNear =
          ragnaDistSq <= 55 * 55 || muzanDistSq <= 55 * 55 || astralDistSq <= 68 * 68;
        if (anyPortalNear || this.surfaceTick % 4 === 0) {
          const pDt = Math.min(0.24, delta + this.portalArenasSkipAccum);
          this.portalArenasSkipAccum = 0;
          this.astralPortalArena.update(pDt, false);
          this.ragnaArena.update(pDt, false);
          this.muzanTunnelArena.update(pDt, false);
          this.itachiArena.update(pDt);
        } else {
          this.portalArenasSkipAccum += delta;
        }
        if (
          this.mode === 'playing' &&
          !bossGateCineActive &&
          !secondGateCineActive &&
          !summonCineActive &&
          !rescueActive
        ) {
          if (this.ragnaArena.isAtEntranceThreshold(this.playerPos)) {
            this.enterRagnaArena();
            return;
          }
          if (this.muzanTunnelArena.isAtSurfaceEntranceThreshold(this.playerPos)) {
            this.enterMuzanTunnel();
            return;
          }
        }
        const astralIdleFar =
          astralDistSq > 72 * 72 &&
          !this.astralTitan.isPortalTransitionActive() &&
          (this.astralTitan.status === 'dormant' || this.astralTitan.status === 'defeated');
        if (!astralIdleFar || (this.surfaceTick + 2) % 4 === 0) {
          const aDt = Math.min(0.24, delta + this.astralSkipAccum);
          this.astralSkipAccum = 0;
          this.astralTitan.update(
            aDt,
            this.playerPos,
            this.mode === 'playing' && this.hp > 0 && !rescueActive,
            firstShadowPos,
            false,
            {
              onDamagePlayer: (amount, knockDir, knockForce, labelAr) => {
                if (this.dodgeTimer > 0) return;
                this.playerVel.x += knockDir.x * knockForce;
                this.playerVel.z += knockDir.z * knockForce;
                this.applyPlayerDamage(amount, labelAr);
              },
              onScreenShake: (intensity) => {
                this.cameraShake = Math.max(this.cameraShake, intensity * 0.42);
              },
              onPortalPullComplete: () => {
                this.enterAstralDimension();
              },
              onPortalSurge: (amt) => this.astralPortalArena.triggerPortalSurge(amt),
              onBossSwingSfx: () => {},
              onBossSlamSfx: () => {
                this.audio.playExplosionImpact(1.05);
                this.audio.playBossSlam();
              },
              onBossBurstSfx: () => this.audio.playBossAdaptiveFlare(),
            },
          );
        } else {
          this.astralSkipAccum += delta;
        }
        if (!skipPlayerPush && this.astralTitan.isFightable(false)) {
          const dxA = this.playerPos.x - this.astralTitan.position.x;
          const dzA = this.playerPos.z - this.astralTitan.position.z;
          const distA = Math.hypot(dxA, dzA);
          const minDistA = this.astralTitan.getCombatRadius();
          if (distA < minDistA && distA > 0.001) {
            const overlap = minDistA - distA;
            this.playerPos.x += (dxA / distA) * overlap;
            this.playerPos.z += (dzA / distA) * overlap;
          }
        }
        if (
          this.astralTitan.isFightable(false) &&
          Math.abs(this.astralTitan.hp - this.astralLastSavedHp) >= 250_000
        ) {
          this.astralLastSavedHp = Math.round(this.astralTitan.hp);
          this.callbacks.onProgressChanged(false);
        }
        if (this.playerPos.x !== prePushX || this.playerPos.z !== prePushZ) {
          this.physics.resolveHorizontal(this.playerPos, 0.38, 2.08);
        }
      } else {
        insideBldg = null;
        this.lastInsideBldg = null;
      }

      this.character.root.position.copy(this.playerPos);

      const nowInCc = this.cityConquest.isPointInsideCity(this.playerPos);
      if (nowInCc !== this.inCityConquest) {
        this.inCityConquest = nowInCc;
        const owned = this.shadows.getOwnedShadows();
        this.cityConquestCallbacks.ownedShadows = owned;
        this.cityConquest.syncOwnedShadows(owned);
        this.syncZoneVisibility();
        this.callbacks.onToast(
          nowInCc
            ? 'دخلت مدينة الغزو الملكية (CITY CONQUEST)!'
            : 'غادرت أسوار مدينة الغزو باتجاه KIRO CITY',
        );
      }
    }

    if (!this.inMuzanTunnel && !this.inGojoVoidDomain) {
      this.muzanGuard.tickRespawnWhileAway(delta, this.muzanCallbacks);
    }

    if (
      (!this.inBossArena || this.firstGuardian.status !== 'fighting') &&
      (!this.inSecondBossWorld || this.darknessKing.status !== 'fighting') &&
      (!this.inAstralDimension || this.astralTitan.status !== 'fighting') &&
      (!this.inRagnaArena || !this.ragnaBoss.isFightable(true)) &&
      (!this.inMuzanTunnel || !this.muzanGuard.isAlive() || this.muzanGuard.getStatus() !== 'fighting') &&
      (!this.inKPlusGateArena || !this.kPlusGateArena.isFightable())
    ) {
      this.shadows.healSRankShadowOutOfBattle(delta);
    }

    if (
      this.mode === 'playing' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      !this.inCityConquest &&
      !this.citadel.isInsideUpperFloor() &&
      this.level >= 5 &&
      this.war.tryTriggerSuddenLevel5Attack(this.level, false)
    ) {
      this.defense.setPaused(false);
      this.callbacks.onProgressChanged();
    }

    if (this.voidSwordBannerTimer > 0) {
      this.voidSwordBannerTimer = Math.max(0, this.voidSwordBannerTimer - delta);
    }
    if (
      this.mode === 'playing' &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      !this.inCityConquest &&
      !this.voidSwordShopNotified &&
      this.war.isLevel5VictoryRewardClaimed()
    ) {
      this.triggerVoidSwordShopNotificationOnce();
    }

    if (!this.inCityConquest && !this.inGojoVoidDomain) {
      this.war.step(delta, this.getWarCallbacks());
    }

    this.zoneVisCheckAccum += delta;
    if (
      onSurface &&
      (this.zoneVisCheckAccum >= 0.16 ||
        (this.playerPos.x - this.lastZoneCheckX) * (this.playerPos.x - this.lastZoneCheckX) +
          (this.playerPos.z - this.lastZoneCheckZ) * (this.playerPos.z - this.lastZoneCheckZ) >=
          25)
    ) {
      this.zoneVisCheckAccum = 0;
      this.lastZoneCheckX = this.playerPos.x;
      this.lastZoneCheckZ = this.playerPos.z;
      this.syncZoneVisibility();
    }

    if (this.mode === 'playing' && !this.inGojoVoidDomain) {
      if (!this.inCityConquest) {
        this.randomGates.step(delta, Date.now(), this.getRandomGateCallbacks());
      }
      this.cityConquest.update(delta, elapsed, this.cityConquestCallbacks);
    }

    if (this.defenseAudioCooldown > 0) {
      this.defenseAudioCooldown = Math.max(0, this.defenseAudioCooldown - delta);
    }
    this.defense.update(delta, elapsed, {
      inBossArena:
        this.inGojoVoidDomain ||
        this.inBossArena ||
        this.inSecondBossWorld ||
        this.inAstralDimension ||
        this.inRagnaArena ||
        this.inMuzanTunnel ||
        this.inKPlusGateArena ||
        this.inRandomGateWorld ||
        this.inCityConquest,
      mode: this.mode,
      physics: this.physics,
      war: this.war,
      warCallbacks: this.getWarCallbacks(),
      npcs: this.npcs,
      combatVfx: this.combatVfx,
      playerPos: this.playerPos,
      onEnemyDefeatedReward: (defeatedEnemy) => this.handleEnemyDefeatedReward(defeatedEnemy),
      onFloatingDamage: (pos, dmg, label, kind) =>
        this.emitProjectedDamage(pos, dmg, label ?? '', kind ?? 'normal'),
      onThreatDetected: (alert) => {
        this.audio.playWarHorn();
        this.callbacks.onToast(
          `رصد ظل المراقبة: تهديد قادم من ${alert.directionAr} (${alert.enemyCount} عدو)`,
        );
        this.emitHud();
      },
      onGuardShotSound: (isSS) => {
        if (this.defenseAudioCooldown <= 0) {
          this.defenseAudioCooldown = 0.35;
          if (isSS) {
            this.audio.playShadowAttack();
          }
        }
      },
      onInterceptSound: () => {},
      onRaiderDefeated: () => this.recordDailyMetric('kill_monsters', 1),
      onPerimeterDefenseCleared: () => this.recordDailyMetric('complete_defense', 1),
    });

    const inSurfaceCity =
      !this.inGojoVoidDomain &&
      !this.inBossArena &&
      !this.inSecondBossWorld &&
      !this.inAstralDimension &&
      !this.inRagnaArena &&
      !this.inMuzanTunnel &&
      !this.inKPlusGateArena &&
      !this.inRandomGateWorld &&
      !this.inCityConquest;
    const monitorOrCommandOpen =
      this.militaryBaseDashboardOpen ||
      (this.militaryMonitorCanvas !== null && this.militaryMonitorCanvas.isConnected);
    const needsMilitaryHostiles = inSurfaceCity || this.militaryBase.hasActiveCompanions();
    this.militaryBase.update(
      delta,
      elapsed,
      this.playerPos,
      this.shadows.getOwnedShadows(),
      needsMilitaryHostiles ? this.collectMilitaryHostiles() : [],
      inSurfaceCity,
      this.playerRotY,
      monitorOrCommandOpen,
    );

    if (
      this.mode === 'playing' &&
      inSurfaceCity &&
      this.level >= TOJI_TRIGGER_LEVEL &&
      !this.tojiInvasion.triggered &&
      !this.tojiInvasion.defeated
    ) {
      this.tryAutoTriggerTojiInvasion();
    }

    if (!this.inGojoVoidDomain && this.tojiInvasion.isFightable()) {
      _tojiShadowsScratch.length = 0;
      if (inSurfaceCity) {
        const activeList = this.shadows.getActiveShadowTargetPositions();
        for (let i = 0; i < activeList.length; i++) {
          const st = activeList[i];
          _tojiShadowsScratch.push({
            id: st.id,
            x: st.pos.x,
            y: st.pos.y,
            z: st.pos.z,
            isBasePost: false,
          });
        }
        const postList = this.militaryBase.getShadowPostTargetsForInvasion();
        for (let i = 0; i < postList.length; i++) {
          _tojiShadowsScratch.push(postList[i]);
        }
      }
      const tojiLoopRes = this.tojiInvasion.update({
        dt: this.mode === 'playing' ? delta : 0,
        elapsed,
        inSurfaceCity,
        playerPos: this.playerPos,
        playerAlive: this.mode === 'playing' && this.hp > 0 && !rescueActive,
        physics: this.physics,
        combatVfx: this.combatVfx,
        soldiers: inSurfaceCity ? this.militaryBase.getSoldierTargetsForInvasion() : [],
        shadows: _tojiShadowsScratch,
        buildings: this.militaryBase.getBuildingStatusesForInvasion(),
        onDamagePlayer: (amount, knockPos) => {
          if (this.dodgeTimer > 0) return;
          const kdx = this.playerPos.x - knockPos.x;
          const kdz = this.playerPos.z - knockPos.z;
          const kLen = Math.max(0.1, Math.hypot(kdx, kdz));
          this.playerVel.x += (kdx / kLen) * 6.5;
          this.playerVel.z += (kdz / kLen) * 6.5;
          this.applyPlayerDamage(amount, 'ضربة TOJI الخاطفة!');
        },
        onDamageSoldier: (soldierId, amount) => {
          this.militaryBase.damageSoldier(soldierId, amount);
        },
        onDamageShadow: (shadowId, amount, isBasePost) => {
          if (isBasePost) {
            this.militaryBase.damageStationedShadow(shadowId, amount);
          } else {
            this.shadows.applyDamageToActiveShadow(shadowId, amount, this.combatVfx);
          }
        },
        onDamageBuilding: (buildingId, amount, _worldPos, isWallBreach) => {
          this.militaryBase.applyBuildingDamage(buildingId, amount, isWallBreach);
        },
        onSpecialCue: (phase) => {
          if (phase === 'windup') {
            this.audio.playSkillCharge(1.1);
            this.cameraShake = Math.max(this.cameraShake, 0.25);
          } else if (phase === 'slash') {
            this.audio.playGuardianExecutionDash();
            this.cameraShake = Math.max(this.cameraShake, 0.22);
          } else {
            this.audio.playExplosionImpact(1.25);
            this.audio.playMissileExplosion(true);
            this.audio.playBossSlam();
            this.cameraShake = Math.max(this.cameraShake, 0.72);
          }
        },
        onWallBreached: () => {
          this.audio.playMilitarySiren();
          this.audio.playBuildingCollapse(true);
          this.cameraShake = Math.max(this.cameraShake, 0.78);
          this.callbacks.onToast(
            '⚠️ اخترق TOJI أسوار القاعدة العسكرية! قاتله سريعاً قبل ازدياد التدمير (يمكن إصلاح الأسوار لاحقاً عبر BUILD & REPAIR).',
          );
          this.callbacks.onProgressChanged(false);
        },
        onEscalated: (tier) => {
          this.audio.playWarHorn();
          this.cameraShake = Math.max(this.cameraShake, 0.42);
          this.callbacks.onToast(
            `🚨 تصعيد TOJI INVASION إلى المستوى ${tier}! تسارع تدمير المباني والأسوار!`,
          );
        },
        onDefeated: () => this.handleTojiInvasionDefeated(),
      });
      if (tojiLoopRes.refreshAlarmReason && inSurfaceCity && this.mode === 'playing') {
        this.militaryBase.activateAlarm(tojiLoopRes.refreshAlarmReason, 22);
      }
      if (!skipPlayerPush && inSurfaceCity && this.tojiInvasion.isFightable()) {
        const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
        const dxT = this.playerPos.x - tPos.x;
        const dzT = this.playerPos.z - tPos.z;
        const distT = Math.hypot(dxT, dzT);
        const minDistT = this.tojiInvasion.getCombatRadius();
        if (distT < minDistT && distT > 0.001) {
          const overlap = minDistT - distT;
          this.playerPos.x += (dxT / distT) * overlap;
          this.playerPos.z += (dzT / distT) * overlap;
        }
      }
      if (Math.abs(this.tojiInvasion.hp - this.tojiLastSavedHp) >= 500_000) {
        this.tojiLastSavedHp = Math.round(this.tojiInvasion.hp);
        this.callbacks.onProgressChanged(false);
      }
    }

    const bVer = this.militaryBase.getBuildingsVersion();
    if (bVer !== this.lastSyncedBuildingsVer) {
      this.lastSyncedBuildingsVer = bVer;
      this.cityConquest.syncDestructionVisuals(this.militaryBase.getBuildingsRef());
    }
    if (this.militaryBase.consumeHudDirty()) {
      this.emitHud();
    }

    this.shadows.update(delta, elapsed, {
      physics: this.physics,
      npcs: this.npcs,
      bossArena: this.bossArena,
      firstGuardian: this.firstGuardian,
      bossCallbacks: this.bossCallbacks,
      darknessKing: this.darknessKing,
      inSecondBossWorld: this.inSecondBossWorld,
      inRandomGateWorld: this.inRandomGateWorld,
      randomGateArenaY: RANDOM_GATE_ARENA_CENTER.y,
      resolveRandomGateConstraints: (pos, r) => this.randomGates.resolveArenaConstraints(pos, r),
      onDarknessBossHit: (rawDamage, attackerPos, isHeavy, labelAr) => {
        if (!this.inSecondBossWorld || this.darknessKing.status !== 'fighting') return;
        const res = this.darknessKing.applyHit(
          rawDamage,
          attackerPos,
          isHeavy,
          this.darknessCallbacks,
          's-rank-shadow',
        );
        if (res.hitApplied) {
          this.emitProjectedDamage(this.darknessKing.position, res.finalDamage, labelAr, 'combo');
        }
      },
      onDarknessMinionHit: (minionId, rawDamage, attackerPos, labelAr) => {
        if (!this.inSecondBossWorld) return;
        const m = this.darknessKing.getAliveMinions().find((u) => u.id === minionId);
        const res = this.darknessKing.applyMinionHit(minionId, rawDamage, attackerPos);
        if (res.hitApplied && m) {
          this.emitProjectedDamage(m.position, res.finalDamage, labelAr, 'combo');
        }
      },
      sasukeBoss: this.sasukeBoss,
      onSasukeBossHit: (rawDamage, attackerPos, labelAr) => {
        if (this.inBossArena || this.inSecondBossWorld || this.inAstralDimension || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena || this.inRandomGateWorld || this.inCityConquest || !this.sasukeBoss.isFightable()) return;
        const applied = this.sasukeBoss.applyHit(rawDamage, attackerPos, this.sasukeCallbacks);
        if (applied > 0) {
          const sPos = this.sasukeBoss.getCombatPosition(_sasukePosTmp);
          this.emitProjectedDamage(sPos, applied, labelAr, 'combo');
        }
      },
      elementalBoss: this.elementalBoss,
      onElementalBossHit: (rawDamage, attackerPos, labelAr) => {
        if (this.inBossArena || this.inSecondBossWorld || this.inAstralDimension || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena || this.inRandomGateWorld || this.inCityConquest || !this.elementalBoss.isFightable()) return;
        const applied = this.elementalBoss.applyHit(rawDamage, attackerPos, this.elementalCallbacks);
        if (applied > 0) {
          const ePos = this.elementalBoss.getCombatPosition(_elementalPosTmp);
          this.emitProjectedDamage(ePos, applied, labelAr, 'combo');
        }
      },
      gojoBoss: this.gojoBoss,
      onGojoBossHit: (rawDamage, attackerPos, labelAr) => {
        if (this.inBossArena || this.inSecondBossWorld || this.inAstralDimension || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena || this.inRandomGateWorld || this.inCityConquest || !this.gojoBoss.isFightable()) return;
        const applied = this.gojoBoss.applyHit(rawDamage, attackerPos, this.gojoCallbacks);
        if (applied > 0) {
          const gPos = this.gojoBoss.getCombatPosition(_gojoPosTmp);
          this.emitProjectedDamage(gPos, applied, labelAr, 'combo');
        }
      },
      astralTitan: this.astralTitan,
      inAstralDimension: this.inAstralDimension,
      onAstralBossHit: (rawDamage, attackerPos, labelAr) => {
        if (!this.astralTitan.isFightable(this.inAstralDimension)) return;
        const res = this.astralTitan.applyHit(rawDamage, attackerPos, this.astralHitCallbacks);
        if (res.appliedDamage > 0) {
          const aPos = this.astralTitan.getCombatPosition(_astralPosTmp);
          this.emitProjectedDamage(aPos, res.appliedDamage, labelAr, 'combo');
        }
      },
      ragnaBoss: this.ragnaBoss,
      ragnaArena: this.ragnaArena,
      inRagnaArena: this.inRagnaArena,
      onRagnaBossHit: (rawDamage, attackerPos, labelAr) => {
        if (!this.inRagnaArena || !this.ragnaBoss.isFightable(true)) return;
        const applied = this.ragnaBoss.applyHit(rawDamage, attackerPos, this.ragnaCallbacks);
        if (applied > 0) {
          const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
          this.emitProjectedDamage(rPos, applied, labelAr, 'combo');
        }
      },
      muzanGuard: this.muzanGuard,
      muzanTunnelArena: this.muzanTunnelArena,
      inMuzanTunnel: this.inMuzanTunnel,
      onMuzanGuardHit: (rawDamage, attackerPos, labelAr) => {
        if (!this.inMuzanTunnel || !this.muzanGuard.isFightable()) return;
        const applied = this.muzanGuard.applyHit(rawDamage, attackerPos, this.muzanCallbacks);
        if (applied > 0) {
          const mPos = this.muzanGuard.getCombatPosition(_muzanPosTmp);
          this.emitProjectedDamage(mPos, applied, labelAr, 'combo');
        }
      },
      kPlusGateArena: this.kPlusGateArena,
      inKPlusGateArena: this.inKPlusGateArena,
      onKPlusBossHit: (rawDamage, attackerPos, labelAr) => {
        if (!this.inKPlusGateArena || !this.kPlusGateArena.isFightable()) return;
        const applied = this.kPlusGateArena.applyHit(rawDamage, attackerPos, this.kPlusCallbacks);
        if (applied > 0) {
          const kPos = this.kPlusGateArena.getCombatPosition(_kPlusPosTmp);
          this.emitProjectedDamage(kPos, applied, labelAr, 'combo');
        }
      },
      itachiBoss: this.itachiBoss,
      itachiArena: this.itachiArena,
      inItachiArena: this.inItachiArena,
      onItachiBossHit: (rawDamage, attackerPos, labelAr) => {
        if (!this.inItachiArena || !this.itachiBoss.isFightable(true)) return;
        const applied = this.itachiBoss.applyHit(rawDamage, attackerPos, this.itachiCallbacks);
        if (applied > 0) {
          const iPos = this.itachiBoss.getCombatPosition(_itachiPosTmp);
          this.emitProjectedDamage(iPos, applied, labelAr, 'combo');
        }
      },
      tojiInvasion: inSurfaceCity
        ? {
            isFightable: () => this.tojiInvasion.isFightable(),
            getCombatPosition: (out) => this.tojiInvasion.getCombatPosition(out),
            getCombatRadius: () => this.tojiInvasion.getCombatRadius(),
            applyHit: (rawDamage, attackerPos, labelAr) => {
              if (!this.tojiInvasion.isFightable()) return;
              const res = this.tojiInvasion.applyHit(
                rawDamage,
                attackerPos,
                this.combatVfx,
                () => this.handleTojiInvasionDefeated(),
              );
              if (res.hitApplied) {
                const tPos = this.tojiInvasion.getCombatPosition(_tojiPosTmp);
                this.emitProjectedDamage(tPos, res.finalDamage, labelAr, 'combo');
              }
            },
          }
        : undefined,
      onAstralExtractionComplete: (companion) => {
        this.astralTitanShadowExtracted = true;
        this.syncExtractedShadowToInventory(companion);
        this.unlockedAchievements.add('ach-astral-titan-shadow');
        if (companion.rank === 'S') {
          this.recordDailyMetric('extract_shadow_s', 1);
        } else if (companion.rank === 'K+') {
          this.recordDailyMetric('extract_shadow_k_plus', 1);
        }
        this.evaluatePlayerRankPromotions(true);
        this.audio.playShadowExtractSuccess(true);
        this.callbacks.onToast(
          `أَنهَض! تمت إضافة ${companion.nameAr} إلى الحقيبة وقائمة الظلال وحفظه بشكل دائم!`,
        );
        this.callbacks.onProgressChanged(true);
        this.emitHud();
      },
      giantInvasion: this.giantInvasion,
      giantCallbacks: this.giantCallbacks,
      combatVfx: this.combatVfx,
      inBossArena:
        this.inGojoVoidDomain ||
        this.inBossArena ||
        this.inSecondBossWorld ||
        this.inAstralDimension ||
        this.inRagnaArena ||
        this.inMuzanTunnel ||
        this.inKPlusGateArena ||
        this.inItachiArena,
      inGojoVoidDomain: this.inGojoVoidDomain,
      gojoVoidCenter: GOJO_VOID_CENTER,
      gojoVoidRadius: GOJO_VOID_RADIUS,
      getGojoVoidTargetPos: () => (this.inGojoVoidDomain ? this.getGojoVoidTargetWorldPos() : null),
      onGojoVoidTargetHit: (rawDamage, attackerPos, isHeavy, labelAr) => {
        if (!this.inGojoVoidDomain) return;
        this.applyGojoVoidDomainTargetHit(
          rawDamage,
          attackerPos,
          isHeavy,
          labelAr,
          false,
          'combo',
          0xa855f7,
          true,
        );
      },
      playerPos: this.playerPos,
      playerRotY: this.playerRotY,
      rescueActive,
      onSRankSlashSound: () => this.audio.playShadowAttack(),
      onSRankDodgeSound: () => this.audio.playSRankShadowDodge(),
      onEnemyDefeated: (defeatedEnemy) => this.handleEnemyDefeatedReward(defeatedEnemy),
      onBossDefeatStart: () => this.startBossDefeatCinematic(),
      onFloatingDamage: (pos, dmg, label, kind) => this.emitProjectedDamage(pos, dmg, label, kind),
      onShadowAttackSound: () => this.audio.playShadowAttack(),
      findWarTarget: (origin, maxRange) => {
        if (this.inBossArena || this.inSecondBossWorld || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena) return null;
        if (this.citadel.isInsideUpperFloor() || this.citadel.isGuardianEngaged()) {
          return this.citadel.findNearestMobTarget(origin, Math.max(maxRange, 28))?.pos ?? null;
        }
        if (this.inRandomGateWorld) {
          return this.randomGates.getNearestTarget(origin, Math.max(maxRange, 28))?.pos ?? null;
        }
        if (this.inCityConquest) {
          return this.cityConquest.findCombatTarget(origin, Math.max(maxRange, 28))?.pos ?? null;
        }
        return this.war.getNearestCombatTarget(origin, maxRange);
      },
      onHitWarTarget: (origin, range, damage, attackerPos, labelAr) => {
        if (this.inBossArena || this.inSecondBossWorld || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena) return false;
        if (this.citadel.isInsideUpperFloor() || this.citadel.isGuardianEngaged()) {
          const hits = this.citadel.damageMobsInRadius(
            origin,
            Math.max(2.6, range),
            damage,
            this.physics,
            this.shadows,
            this.combatVfx,
            this.getLuckMultiplier(),
            this.getCitadelCallbacks(),
            (pos, dmg, lbl) => this.emitProjectedDamage(pos, dmg, `${labelAr} · ${lbl}`, 'combo'),
          );
          return hits > 0;
        }
        if (this.inRandomGateWorld) {
          const gateRes = this.randomGates.applyPlayerOrShadowAoE(
            origin,
            range,
            damage,
            true,
            labelAr,
            this.getRandomGateCallbacks(),
            4,
          );
          return gateRes.hitsApplied > 0;
        }
        if (this.inCityConquest) {
          this.cityConquestCallbacks.ownedShadows = this.shadows.getOwnedShadows();
          const ccRes = this.cityConquest.applyPlayerOrShadowAttack(
            origin,
            range,
            damage,
            true,
            labelAr,
            this.cityConquestCallbacks,
          );
          return ccRes.hitApplied;
        }
        const res = this.war.applyPlayerOrShadowAoE(
          origin,
          range,
          damage,
          attackerPos,
          true,
          labelAr,
          this.getWarCallbacks(),
          4,
        );
        const defHits = this.defense.applyPlayerOrShadowAoE(
          origin,
          range,
          damage,
          attackerPos,
          true,
          labelAr,
          {
            combatVfx: this.combatVfx,
            onFloatingDamage: (pos, dmg, lbl, kind) =>
              this.emitProjectedDamage(pos, dmg, lbl ?? '', kind ?? 'normal'),
          },
          this.war.isAttackPaused(),
        );
        return res.hitsApplied > 0 || defHits > 0;
      },
      onFoundingSummonCommand: () => {
        this.audio.playFoundingSummonCommand();
        this.cameraShake = Math.max(this.cameraShake, 0.1);
      },
      onFoundingSummonVortex: () => {
        this.audio.playFoundingSummonVortex();
        this.cameraShake = Math.max(this.cameraShake, 0.24);
      },
      onFoundingSummonRise: () => {
        this.audio.playFoundingSummonGroundRise();
        this.cameraShake = Math.max(this.cameraShake, 0.36);
      },
      onFoundingSummonScream: (sequenceId, meta) => {
        if (this.shadows.getFoundingSummonSnapshot()?.mode !== 'extract') return;
        if (meta?.isDarknessKing) {
          const snap = this.shadows.getFoundingSummonSnapshot();
          this.audio.playDarknessEntranceScreamOnce(sequenceId, snap?.spawnPos ?? this.playerPos);
        } else {
          this.audio.playFoundingSummonScreamOnce(sequenceId);
        }
        this.cameraShake = Math.max(this.cameraShake, meta?.isRankK ? 0.78 : 0.65);
      },
      onFoundingSummonImpact: (meta) => {
        const bannerText = meta?.isAstralTitan
          ? `استدعاء العملاق النجمي · ${meta.shadowNameAr}`
          : meta?.isDarknessKing
            ? meta.isRankK
              ? `استدعاء السيادي · ${meta.shadowNameAr} (رتبة K)`
              : `استدعاء ملك الظلام · ${meta.shadowNameAr}`
            : meta?.shadowNameAr
              ? `استدعاء الظل · ${meta.shadowNameAr}`
              : 'استدعاء العملاق المؤسس · فاركون — ظل كيرو';
        this.triggerImpactFrame('shadow-summon', bannerText, 0.24);
        this.cameraShake = Math.max(this.cameraShake, 0.38);
      },
      onFoundingSummonComplete: (meta) => {
        const displayName = meta?.shadowNameAr ?? 'فاركون — ظل كيرو';
        this.callbacks.onToast(`اكتمل استدعاء ${displayName}! يقاتل بجانبك الآن`);
        this.emitHud();
      },
      onFoundingExtractionSinkProgress: (progress) => {
        this.giantInvasionSinkProgress = Math.max(this.giantInvasionSinkProgress, progress);
        this.firstGuardian.setPostDefeatSink(this.giantInvasionSinkProgress);
      },
      onFoundingExtractionImpact: () => {
        const extractLabel = this.shadows.isAstralExtractionActive()
          ? 'أَنهَض · استخراج ظل العملاق النجمي!'
          : 'أَنهَض · استخراج ظل العملاق المؤسس!';
        this.triggerImpactFrame('shadow-summon', extractLabel, 0.28);
        this.cameraShake = Math.max(this.cameraShake, 0.58);
      },
      onFoundingExtractionSuccessSfx: () => {
        this.audio.playShadowExtractSuccess(true);
        this.emitHud();
      },
      onFoundingExtractionComplete: () => {
        this.foundingShadowExtractedForRun = true;
        this.syncExtractedShadowToInventory(this.shadows.getOwnedShadowById(VARKON_SHADOW_ID));
        this.giantInvasionSinkProgress = 1;
        this.firstGuardian.setPostDefeatSink(1);
        if (this.inBossArena && !this.giantInvasionTriggeredForRun) {
          this.giantInvasionTriggeredForRun = true;
          this.giantInvasion.startSequence(this.bossArena, this.giantCallbacks);
        }
        this.evaluatePlayerRankPromotions(true);
        this.callbacks.onProgressChanged();
        this.emitHud();
      },
    });

    this.stepNebulaWingContinuousHeal(delta);

    const isCompactViewport = this.renderer.domElement.clientWidth < 768;
    const targetCamDist = insideBldg
      ? Math.min(this.cameraDistance, 3.05)
      : bossGateCineActive || secondGateCineActive
        ? 2.25
        : this.inAstralDimension
          ? THREE.MathUtils.clamp(this.cameraDistance, 4.2, isCompactViewport ? 6.2 : 6.6)
          : this.cameraDistance;
    this.effectiveCamDistance = THREE.MathUtils.damp(this.effectiveCamDistance, targetCamDist, 9, delta);

    const activeSummonSnap = this.shadows.getFoundingSummonSnapshot();
    const isExtractMode = activeSummonSnap?.mode === 'extract';
    const gojoZoomActive = this.gojoInfinityCineTimer > 0 && !rescueActive && !activeSummonSnap && !bossGateCineActive && !secondGateCineActive;
    const targetFov =
      this.settings.fov +
      (gojoZoomActive
        ? -14.5
        : bossGateCineActive || secondGateCineActive
          ? -4.5
          : activeSummonSnap
            ? isExtractMode
              ? activeSummonSnap.elapsed >= 4.05 && activeSummonSnap.elapsed < 5.35
                ? 8.0
                : activeSummonSnap.elapsed < 1.25
                  ? -8.5
                  : 2.5
              : activeSummonSnap.elapsed >= 4.75 && activeSummonSnap.elapsed < 6.2
                ? 7.5
                : activeSummonSnap.elapsed < 1.15
                  ? -8.0
                  : 2.0
            : this.brooksCamBlend > 0.08
              ? this.character.getBrooksComboState().stage === 'prep' ||
                this.character.getBrooksComboState().stage === 'ignite'
                ? -7.5 * this.brooksCamBlend
                : 4.0 * this.brooksCamBlend
              : this.animeCamBlend > 0.2
                ? 9.5 * this.animeCamBlend
                : this.movementState === 'run'
                  ? 5.5
                  : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      const fovDamp = gojoZoomActive ? 11 : this.gojoInfinityCineReturnTimer > 0 ? 6.5 : 8;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, fovDamp, delta);
      this.camera.updateProjectionMatrix();
    }

    if (ragnaAmbushLocked) {
      const rPos = this.ragnaBoss.getCombatPosition(_ragnaPosTmp);
      if (this.ragnaAmbushPhase === 'ambush_kicking') {
        // Tight dramatic low-angle framing showing RAGNA towering right behind the player
        _camDesired.set(
          this.playerPos.x + 2.35,
          RAGNA_ARENA_FLOOR_Y + 2.25,
          this.playerPos.z + 4.8,
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(rPos.x, this.playerPos.x, 0.45),
          RAGNA_ARENA_FLOOR_Y + 1.75,
          THREE.MathUtils.lerp(rPos.z, this.playerPos.z, 0.55),
        );
      } else {
        // Track the player flying violently down the underground corridor toward the cavern
        _camDesired.set(
          this.playerPos.x + 2.6,
          Math.max(RAGNA_ARENA_FLOOR_Y + 2.0, this.playerPos.y + 1.85),
          this.playerPos.z + 6.4,
        );
        _camLookTarget.set(
          this.playerPos.x,
          Math.max(RAGNA_ARENA_FLOOR_Y + 1.2, this.playerPos.y + 1.15),
          this.playerPos.z - 4.0,
        );
      }
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camDesired.x, 12, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camDesired.y, 12, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camDesired.z, 12, delta);
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, 14, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, 14, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, 14, delta);
      this.camera.position.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.28;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.22;
      }
      this.camera.lookAt(this.currentLookAt);
    } else if (bossGateCineActive) {
      // Camera closes in tightly behind the hero as the Boss Gate doors open and player walks inside
      const pWalk =
        this.bossGateEntryPhase === 'walking'
          ? Math.min(1, (this.bossGateEntryTimer - 0.95) / 1.4)
          : 0;
      const closeDist = THREE.MathUtils.lerp(2.75, 1.95, this.bossGateEntryPhase === 'opening' ? Math.min(1, this.bossGateEntryTimer / 0.95) * 0.45 : 0.45 + pWalk * 0.55);
      _camOrigin.set(this.playerPos.x, this.playerPos.y + 1.62, this.playerPos.z);
      _camDesired.set(
        this.playerPos.x + THREE.MathUtils.lerp(0.45, 0.15, pWalk),
        this.playerPos.y + 1.74,
        this.playerPos.z + closeDist,
      );
      _camLookTarget.set(
        0,
        this.playerPos.y + 1.64,
        SURFACE_PORTAL_POS.z - 2.6,
      );
      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.32);
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, 12, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, 12, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, 12, delta);
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, 14, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, 14, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, 14, delta);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    } else if (secondGateCineActive) {
      _camOrigin.set(this.playerPos.x, this.playerPos.y + 1.62, this.playerPos.z);
      if (this.secondGateTransitionPhase === 'exiting') {
        const pExit = Math.min(1, this.secondGateTransitionTimer / 0.75);
        _camDesired.set(
          this.playerPos.x + THREE.MathUtils.lerp(0.65, 0.25, pExit),
          this.playerPos.y + 1.85,
          this.playerPos.z - THREE.MathUtils.lerp(2.9, 2.1, pExit),
        );
        _camLookTarget.set(
          SECOND_ARENA_EXIT_POS.x,
          SECOND_ARENA_CENTER.y + 2.2,
          SECOND_ARENA_EXIT_POS.z + 1.4,
        );
      } else {
        const pEnter =
          this.secondGateTransitionPhase === 'entering'
            ? Math.min(1, (this.secondGateTransitionTimer - 0.95) / 1.1)
            : 0;
        const tAct =
          this.secondGateTransitionPhase === 'activating'
            ? Math.min(1, this.secondGateTransitionTimer / 0.95) * 0.45
            : 0.45 + pEnter * 0.55;
        const closeDist = THREE.MathUtils.lerp(3.8, 2.2, tAct);
        _camDesired.set(
          this.playerPos.x + closeDist,
          this.playerPos.y + THREE.MathUtils.lerp(2.1, 1.75, tAct),
          this.playerPos.z + THREE.MathUtils.lerp(0.9, 0.25, tAct),
        );
        _camLookTarget.set(
          SECOND_GATE_POS.x - 1.2,
          2.6,
          SECOND_GATE_POS.z,
        );
      }
      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.32);
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, 12, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, 12, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, 12, delta);
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, 14, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, 14, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, 14, delta);
      this.camera.position.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.22;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.18;
      }
      this.camera.lookAt(this.currentLookAt);
    } else if (activeSummonSnap) {
      const st = activeSummonSnap.elapsed;
      const pPos = activeSummonSnap.playerPos;
      const sPos = activeSummonSnap.spawnPos;
      const aimYaw = activeSummonSnap.playerAimYaw;
      const fwdX = Math.sin(aimYaw);
      const fwdZ = Math.cos(aimYaw);
      const rightX = Math.cos(aimYaw);
      const rightZ = -Math.sin(aimYaw);

      const tCommandEnd = isExtractMode ? 1.25 : 1.15;
      const tLowEnd = isExtractMode ? 1.85 : 1.85;
      const tOverEnd = isExtractMode ? 2.25 : 2.35;
      const tVortexEnd = isExtractMode ? 3.25 : 3.85;
      const tRiseEnd = isExtractMode ? 4.05 : 4.75;
      const tRoarEnd = isExtractMode ? 6.05 : 6.2;

      if (st < tCommandEnd) {
        // Beat 1: Tight three-quarter close-up on player issuing the "Arise / أَنهَض" command
        const p = Math.min(1, st / tCommandEnd);
        const distClose = THREE.MathUtils.lerp(1.95, 1.5, p);
        _camOrigin.set(pPos.x, pPos.y + 1.66, pPos.z);
        _camDesired.set(
          pPos.x + fwdX * distClose + rightX * 0.56,
          pPos.y + 1.64,
          pPos.z + fwdZ * distClose + rightZ * 0.56,
        );
        _camLookTarget.set(pPos.x, pPos.y + 1.66, pPos.z);
      } else if (st < tLowEnd) {
        // Beat 2a: Low ground-angle shot looking past player toward rising shadow tendrils
        const p = (st - tCommandEnd) / (tLowEnd - tCommandEnd);
        _camOrigin.set(pPos.x, pPos.y + 0.55, pPos.z);
        _camDesired.set(
          pPos.x - fwdX * 1.45 - rightX * THREE.MathUtils.lerp(0.85, 0.45, p),
          pPos.y + 0.46,
          pPos.z - fwdZ * 1.45 - rightZ * THREE.MathUtils.lerp(0.85, 0.45, p),
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(pPos.x, sPos.x, 0.65),
          sPos.y + THREE.MathUtils.lerp(0.55, 1.15, p),
          THREE.MathUtils.lerp(pPos.z, sPos.z, 0.65),
        );
      } else if (st < tOverEnd) {
        // Beat 2b: Brief high overhead camera framing player + spinning shadow seal
        const p = (st - tLowEnd) / (tOverEnd - tLowEnd);
        _camOrigin.set(sPos.x, sPos.y + 1.0, sPos.z);
        _camDesired.set(
          sPos.x - fwdX * 1.5 + rightX * THREE.MathUtils.lerp(-1.2, 1.0, p),
          sPos.y + 6.2,
          sPos.z - fwdZ * 1.5 + rightZ * THREE.MathUtils.lerp(-1.2, 1.0, p),
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(pPos.x, sPos.x, 0.68),
          sPos.y + 0.35,
          THREE.MathUtils.lerp(pPos.z, sPos.z, 0.68),
        );
      } else if (st < tVortexEnd) {
        // Beat 3: Over-the-shoulder arm thrust looking directly into the erupting cyan/black shadow vortex
        const p = (st - tOverEnd) / (tVortexEnd - tOverEnd);
        _camOrigin.set(pPos.x, pPos.y + 1.63, pPos.z);
        _camDesired.set(
          pPos.x - fwdX * THREE.MathUtils.lerp(1.55, 1.25, p) + rightX * 0.72,
          pPos.y + 1.74,
          pPos.z - fwdZ * THREE.MathUtils.lerp(1.55, 1.25, p) + rightZ * 0.72,
        );
        _camLookTarget.set(
          sPos.x,
          sPos.y + THREE.MathUtils.lerp(0.95, 1.45, p),
          sPos.z,
        );
      } else if (st < tRiseEnd) {
        // Beat 4a: Dramatic low-angle upward tilt as normalized boss shadow rises from vortex
        const p = (st - tVortexEnd) / (tRiseEnd - tVortexEnd);
        _camOrigin.set(sPos.x, sPos.y + 0.95, sPos.z);
        _camDesired.set(
          sPos.x - fwdX * THREE.MathUtils.lerp(2.75, 3.3, p) + rightX * THREE.MathUtils.lerp(0.88, 0.52, p),
          sPos.y + THREE.MathUtils.lerp(0.55, 0.95, p),
          sPos.z - fwdZ * THREE.MathUtils.lerp(2.75, 3.3, p) + rightZ * THREE.MathUtils.lerp(0.88, 0.52, p),
        );
        _camLookTarget.set(
          sPos.x,
          sPos.y + THREE.MathUtils.lerp(0.65, 1.38, p),
          sPos.z,
        );
      } else if (st < tRoarEnd) {
        // Beat 4b: Hero framing of summoned shadow roaring (calibrated for player-height silhouettes on PC & mobile)
        const p = (st - tRiseEnd) / (tRoarEnd - tRiseEnd);
        const heroDist = THREE.MathUtils.lerp(3.25, 4.05, p);
        _camOrigin.set(sPos.x, sPos.y + 1.35, sPos.z);
        _camDesired.set(
          sPos.x - fwdX * heroDist + rightX * THREE.MathUtils.lerp(0.55, -0.45, p),
          sPos.y + THREE.MathUtils.lerp(0.95, 1.38, p),
          sPos.z - fwdZ * heroDist + rightZ * THREE.MathUtils.lerp(0.55, -0.45, p),
        );
        _camLookTarget.set(sPos.x, sPos.y + 1.32, sPos.z);
      } else {
        // Beat 5: Smooth blend back to third-person gameplay rig around player
        const p = Math.min(1, (st - tRoarEnd) / (activeSummonSnap.duration - tRoarEnd));
        const cosPitch = Math.cos(this.cameraPitch);
        const stdX = pPos.x + Math.sin(this.cameraYaw) * cosPitch * this.effectiveCamDistance;
        const stdY = Math.max(pPos.y + 1.65, pPos.y + 1.74 + Math.sin(this.cameraPitch) * this.effectiveCamDistance);
        const stdZ = pPos.z + Math.cos(this.cameraYaw) * cosPitch * this.effectiveCamDistance;
        _camOrigin.set(pPos.x, pPos.y + 1.74, pPos.z);
        _camDesired.set(
          THREE.MathUtils.lerp(sPos.x - fwdX * 4.0, stdX, p),
          THREE.MathUtils.lerp(sPos.y + 1.38, stdY, p),
          THREE.MathUtils.lerp(sPos.z - fwdZ * 4.0, stdZ, p),
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(sPos.x, pPos.x, p),
          THREE.MathUtils.lerp(sPos.y + 1.32, pPos.y + 1.6, p),
          THREE.MathUtils.lerp(sPos.z, pPos.z, p),
        );
      }

      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.35);
      const cutDamp =
        st < 0.25 ||
        (st >= tCommandEnd && st < tCommandEnd + 0.1) ||
        (st >= tLowEnd && st < tLowEnd + 0.1) ||
        (st >= tOverEnd && st < tOverEnd + 0.1)
          ? 24
          : 14;
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, cutDamp, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, cutDamp, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, cutDamp, delta);

      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, cutDamp, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, cutDamp, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, cutDamp, delta);

      this.camera.position.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.28;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.22;
      }
      this.camera.lookAt(this.currentLookAt);
    } else if (rescueActive) {
      // Intra-castle cinematic camera tracking rescue flight & healing on raised sanctuary with live battle visible below
      const inSecondRescue = this.inSecondBossWorld;
      const rescueCenter = inSecondRescue ? SECOND_ARENA_CENTER : ARENA_CENTER;
      const rescueMaxCamR = (inSecondRescue ? SECOND_ARENA_RADIUS : ARENA_RADIUS) - 1.5;
      const rescuePlatPos = inSecondRescue ? SECOND_ARENA_RESCUE_POS : ARENA_RESCUE_PLATFORM_POS;
      const rescuePlatYaw = inSecondRescue ? SECOND_ARENA_RESCUE_FACING_YAW : ARENA_RESCUE_FACING_YAW;
      const rescueBossPos = inSecondRescue ? this.darknessKing.position : this.firstGuardian.position;

      _camOrigin.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);

      if (this.rescuePhase === 'approaching') {
        _camDesired.set(
          this.rescueOriginPos.x + 5.2,
          this.rescueOriginPos.y + 2.5,
          this.rescueOriginPos.z + 4.8,
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(this.playerPos.x, this.rescueWingPos.x, 0.45),
          this.playerPos.y + 1.3,
          THREE.MathUtils.lerp(this.playerPos.z, this.rescueWingPos.z, 0.45),
        );
      } else if (this.rescuePhase === 'lifting' || this.rescuePhase === 'flying_to_gate') {
        const toCenterX = rescueCenter.x - this.rescueWingPos.x;
        const toCenterZ = rescueCenter.z - this.rescueWingPos.z;
        const cLen = Math.max(0.1, Math.hypot(toCenterX, toCenterZ));
        // Keep camera toward arena interior so it never clips behind arena walls
        _camDesired.set(
          this.rescueWingPos.x + (toCenterX / cLen) * 5.8 - (toCenterZ / cLen) * 3.4,
          Math.min(rescueCenter.y + 12.0, this.rescueWingPos.y + 2.1),
          this.rescueWingPos.z + (toCenterZ / cLen) * 5.8 + (toCenterX / cLen) * 3.4,
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(this.rescueWingPos.x, rescueBossPos.x, 0.28),
          THREE.MathUtils.lerp(this.rescueWingPos.y - 0.6, rescueCenter.y + 1.5, 0.25),
          THREE.MathUtils.lerp(this.rescueWingPos.z, rescueBossPos.z, 0.28),
        );
      } else if (this.rescuePhase === 'healing') {
        // Frame the player & Support Shadow healing on the raised platform while looking down at live boss combat below
        const camBackX = -Math.sin(rescuePlatYaw);
        const camBackZ = -Math.cos(rescuePlatYaw);
        const camSideX = Math.cos(rescuePlatYaw);
        const camSideZ = -Math.sin(rescuePlatYaw);
        const swayOrbit = Math.sin(elapsed * 0.55) * 1.45;
        _camDesired.set(
          rescuePlatPos.x + camBackX * 2.25 + camSideX * (2.65 + swayOrbit),
          rescuePlatPos.y + 2.55,
          rescuePlatPos.z + camBackZ * 2.25 + camSideZ * (2.65 + swayOrbit),
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(rescuePlatPos.x, rescueBossPos.x, 0.42),
          THREE.MathUtils.lerp(rescuePlatPos.y + 0.9, rescueCenter.y + 1.6, 0.44),
          THREE.MathUtils.lerp(rescuePlatPos.z, rescueBossPos.z, 0.42),
        );
      } else if (this.rescuePhase === 'pickup_return' || this.rescuePhase === 'flying_to_battle') {
        const toCenterX = rescueCenter.x - this.rescueWingPos.x;
        const toCenterZ = rescueCenter.z - this.rescueWingPos.z;
        const cLen = Math.max(0.1, Math.hypot(toCenterX, toCenterZ));
        _camDesired.set(
          this.rescueWingPos.x + (toCenterX / cLen) * 5.4 + (toCenterZ / cLen) * 3.6,
          Math.min(rescueCenter.y + 11.8, this.rescueWingPos.y + 2.3),
          this.rescueWingPos.z + (toCenterZ / cLen) * 5.4 - (toCenterX / cLen) * 3.6,
        );
        _camLookTarget.set(
          THREE.MathUtils.lerp(this.rescueWingPos.x, rescueBossPos.x, 0.35),
          THREE.MathUtils.lerp(this.rescueWingPos.y - 0.8, rescueCenter.y + 1.5, 0.35),
          THREE.MathUtils.lerp(this.rescueWingPos.z, rescueBossPos.z, 0.35),
        );
      } else {
        _camDesired.set(
          this.playerPos.x + 4.8,
          this.playerPos.y + 2.6,
          this.playerPos.z + 5.0,
        );
        _camLookTarget.set(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z);
      }

      // Clamp rescue camera strictly inside circular arena walls & obstacle geometry
      const camDx = _camDesired.x - rescueCenter.x;
      const camDz = _camDesired.z - rescueCenter.z;
      const camR = Math.hypot(camDx, camDz);
      if (camR > rescueMaxCamR && camR > 1e-4) {
        _camDesired.x = rescueCenter.x + (camDx / camR) * rescueMaxCamR;
        _camDesired.z = rescueCenter.z + (camDz / camR) * rescueMaxCamR;
      }
      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.42);

      const dampSpeed =
        this.rescuePhase === 'flying_to_gate' || this.rescuePhase === 'flying_to_battle' ? 8.2 : 10.5;
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, dampSpeed, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, dampSpeed, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, dampSpeed, delta);

      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, dampSpeed + 2, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, dampSpeed + 2, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, dampSpeed + 2, delta);

      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.gojoInfinityCineTimer > 0) {
      const hasFocus =
        this.gojoInfinityCineSource === 'boss'
          ? this.gojoBoss.getInfinityFocusWorldPositions(_gojoCineFacePos, _gojoCineHandPos)
          : this.character.getInfinityFocusWorldPositions(_gojoCineFacePos, _gojoCineHandPos);
      if (!hasFocus) {
        this.gojoInfinityCineTimer = 0;
      } else {
        const yaw =
          this.gojoInfinityCineSource === 'boss' ? this.gojoBoss.getYaw() : this.playerRotY;
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightArmDirX = -Math.cos(yaw);
        const rightArmDirZ = Math.sin(yaw);
        const p =
          1 -
          THREE.MathUtils.clamp(
            this.gojoInfinityCineTimer / Math.max(0.1, this.gojoInfinityCineDuration),
            0,
            1,
          );
        const orbitSweep = Math.sin(p * Math.PI) * 0.14;
        const zoomDist = THREE.MathUtils.lerp(
          1.18,
          0.88,
          Math.sin(Math.min(1, p * 1.45) * Math.PI * 0.5),
        );
        const sideDist = 0.34 + orbitSweep;

        _gojoCineFocusMid.lerpVectors(_gojoCineFacePos, _gojoCineHandPos, 0.42);
        _camOrigin.copy(_gojoCineFacePos);
        _camDesired.set(
          _gojoCineFocusMid.x + fwdX * zoomDist + rightArmDirX * sideDist,
          _gojoCineFocusMid.y + 0.03 + Math.sin(p * Math.PI) * 0.04,
          _gojoCineFocusMid.z + fwdZ * zoomDist + rightArmDirZ * sideDist,
        );
        const minCineFloorY = this.inGojoVoidDomain
          ? GOJO_VOID_FLOOR_Y
          : this.inAstralDimension
            ? ASTRAL_ARENA_CENTER.y
            : this.inKPlusGateArena
              ? K_PLUS_ARENA_FLOOR_Y
              : this.inItachiArena
                ? ITACHI_ARENA_FLOOR_Y
                : this.inMuzanTunnel
                ? MUZAN_TUNNEL_FLOOR_Y
                : this.inRagnaArena
                  ? RAGNA_ARENA_FLOOR_Y
                  : this.inRandomGateWorld
                    ? RANDOM_GATE_ARENA_CENTER.y
                    : this.inSecondBossWorld
                      ? SECOND_ARENA_CENTER.y
                      : this.inBossArena
                        ? ARENA_CENTER.y
                        : GOJO_ARENA_FLOOR_Y;
        if (_camDesired.y < minCineFloorY + 0.65) {
          _camDesired.y = minCineFloorY + 0.65;
        }
        this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.22);

        this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, 12.5, delta);
        this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, 12.5, delta);
        this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, 12.5, delta);
        this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _gojoCineFocusMid.x, 15, delta);
        this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _gojoCineFocusMid.y, 15, delta);
        this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _gojoCineFocusMid.z, 15, delta);

        this.camera.position.copy(this.currentCamPos);
        if (this.cameraShake > 0.005) {
          this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.12;
          this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.1;
        }
        this.camera.lookAt(this.currentLookAt);
      }
    } else if (
      this.brooksCamBlend > 0.03 &&
      !(
        this.inBossArena &&
        (this.bossDefeatCinematicTimer > 0 ||
          this.firstGuardian.isTransformCinematicActive() ||
          this.giantInvasion.isCinematicLocked())
      )
    ) {
      // Smooth zoom-in camera focusing on the blazing Brooks Sword before pulling back for the leaping thrust
      const bState = this.character.getBrooksComboState();
      const hasBladePos = this.character.getBrooksSwordWorldPos(_brooksBladeWorldTmp);
      if (!hasBladePos) {
        _brooksBladeWorldTmp.set(
          this.playerPos.x + Math.sin(this.playerRotY) * 0.45,
          this.playerPos.y + 1.32,
          this.playerPos.z + Math.cos(this.playerRotY) * 0.45,
        );
      }
      const fwdX = Math.sin(this.playerRotY);
      const fwdZ = Math.cos(this.playerRotY);
      const rightX = Math.cos(this.playerRotY);
      const rightZ = -Math.sin(this.playerRotY);
      const isSwordCloseUp = bState.active && (bState.stage === 'prep' || bState.stage === 'ignite');
      const zoomDist = isSwordCloseUp ? 1.85 : 3.35;
      const sideOffset = isSwordCloseUp ? 0.92 : 1.15;
      const camHeight = isSwordCloseUp ? 1.64 : 2.1;

      _camOrigin.set(this.playerPos.x, this.playerPos.y + 1.62, this.playerPos.z);
      _camDesired.set(
        this.playerPos.x + fwdX * (isSwordCloseUp ? 0.95 : -1.55) + rightX * sideOffset,
        this.playerPos.y + camHeight,
        this.playerPos.z + fwdZ * (isSwordCloseUp ? 0.95 : -1.55) + rightZ * sideOffset,
      );
      if (!isSwordCloseUp) {
        _camDesired.x = this.playerPos.x - fwdX * zoomDist + rightX * sideOffset;
        _camDesired.z = this.playerPos.z - fwdZ * zoomDist + rightZ * sideOffset;
      }
      _camLookTarget.set(
        THREE.MathUtils.lerp(this.playerPos.x, _brooksBladeWorldTmp.x, isSwordCloseUp ? 0.85 : 0.35),
        THREE.MathUtils.lerp(this.playerPos.y + 1.52, _brooksBladeWorldTmp.y, isSwordCloseUp ? 0.85 : 0.35),
        THREE.MathUtils.lerp(this.playerPos.z, _brooksBladeWorldTmp.z, isSwordCloseUp ? 0.85 : 0.35),
      );

      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.35);
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, 11, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, 11, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, 11, delta);
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, 13, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, 13, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, 13, delta);

      this.camera.position.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.28;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.22;
      }
      this.camera.lookAt(this.currentLookAt);
    } else {
      const activeCamBlend = Math.max(this.comboCamBlend, this.animeCamBlend);
      const bossDefeatCamActive = this.inBossArena && this.bossDefeatCinematicTimer > 0;
      const firstTransformCamActive =
        this.inBossArena && this.firstGuardian.isTransformCinematicActive();
      const bossTransformCamActive = firstTransformCamActive;
      const invasionCineActive = this.inBossArena && this.giantInvasion.isCinematicLocked();
      const transformP = this.firstGuardian.getTransformProgress();
      const cineYaw = bossTransformCamActive
        ? this.firstGuardian.rotationY + Math.sin(transformP * Math.PI) * 0.42
        : invasionCineActive
          ? -0.38
          : bossDefeatCamActive
            ? this.cameraYaw + 0.35
            : this.cameraYaw + (0.56 * this.comboCamBlend + 0.48 * this.animeCamBlend);
      const cinePitch = bossTransformCamActive
        ? THREE.MathUtils.lerp(0.18, 0.04, Math.min(1, transformP * 1.4))
        : invasionCineActive
          ? -0.04
          : bossDefeatCamActive
            ? 0.22
            : this.inAstralDimension
              ? THREE.MathUtils.clamp(this.cameraPitch - 0.05 * activeCamBlend, -0.04, 0.56)
              : THREE.MathUtils.clamp(this.cameraPitch - 0.07 * activeCamBlend, -0.18, 1.05);
      const cineDist = bossTransformCamActive
        ? THREE.MathUtils.lerp(7.2, 11.4, Math.min(1, Math.max(0, (transformP - 0.35) * 1.6)))
        : invasionCineActive
          ? 15.8
          : bossDefeatCamActive
            ? 8.4
            : Math.max(2.5, this.effectiveCamDistance - 1.45 * activeCamBlend);

      _camOrigin.set(this.playerPos.x, this.playerPos.y + 1.74, this.playerPos.z);
      if (firstTransformCamActive) {
        _camOrigin.copy(this.firstGuardian.position);
        _camOrigin.y =
          this.firstGuardian.position.y +
          THREE.MathUtils.lerp(2.4, 4.4, Math.min(1, Math.max(0, (transformP - 0.35) * 1.6)));
      } else if (invasionCineActive) {
        this.giantInvasion.getCameraFocusPoint(_camOrigin);
        _camOrigin.lerp(ARENA_CENTER, 0.48);
        _camOrigin.y = ARENA_CENTER.y + 2.8;
      } else if (bossDefeatCamActive) {
        _camOrigin.lerp(this.firstGuardian.position, 0.55);
        _camOrigin.y = this.firstGuardian.position.y + 2.6;
      }
      const cosPitch = Math.cos(cinePitch);
      const minCamFloorY = this.inGojoVoidDomain
        ? GOJO_VOID_FLOOR_Y
        : this.inAstralDimension
          ? ASTRAL_ARENA_CENTER.y
          : this.inKPlusGateArena
            ? K_PLUS_ARENA_FLOOR_Y
            : this.inItachiArena
              ? ITACHI_ARENA_FLOOR_Y
              : this.inMuzanTunnel
              ? MUZAN_TUNNEL_FLOOR_Y
              : this.inRagnaArena
                ? RAGNA_ARENA_FLOOR_Y
                : this.inRandomGateWorld
                  ? RANDOM_GATE_ARENA_CENTER.y
                  : this.inSecondBossWorld
                    ? SECOND_ARENA_CENTER.y
                    : this.inBossArena
                      ? ARENA_CENTER.y
                      : -10;
      _camDesired.set(
        _camOrigin.x + Math.sin(cineYaw) * cosPitch * cineDist,
        Math.max(minCamFloorY + 1.6, _camOrigin.y + Math.sin(cinePitch) * cineDist),
        _camOrigin.z + Math.cos(cineYaw) * cosPitch * cineDist,
      );

      this.physics.clampCameraRay(_camOrigin, _camDesired, _camClamped, 0.35);

      const camDamp = this.gojoInfinityCineReturnTimer > 0 ? 6.0 : 14;
      const lookDamp = this.gojoInfinityCineReturnTimer > 0 ? 6.8 : 16;
      this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _camClamped.x, camDamp, delta);
      this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _camClamped.y, camDamp, delta);
      this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _camClamped.z, camDamp, delta);

      if (firstTransformCamActive) {
        _camLookTarget.set(
          this.firstGuardian.position.x,
          this.firstGuardian.position.y +
            THREE.MathUtils.lerp(2.1, 4.8, Math.min(1, Math.max(0, (transformP - 0.35) * 1.6))),
          this.firstGuardian.position.z,
        );
      } else if (invasionCineActive) {
        this.giantInvasion.getCameraFocusPoint(_camLookTarget);
      } else if (bossDefeatCamActive) {
        _camLookTarget.set(
          this.firstGuardian.position.x,
          this.firstGuardian.position.y + 2.2,
          this.firstGuardian.position.z,
        );
      } else if (this.inAstralDimension && this.astralTitan.isAlive()) {
        _camLookTarget.set(
          THREE.MathUtils.lerp(this.playerPos.x, this.astralTitan.position.x, 0.14),
          this.playerPos.y + 1.85,
          THREE.MathUtils.lerp(this.playerPos.z, this.astralTitan.position.z, 0.14),
        );
      } else {
        _camLookTarget.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
      }
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _camLookTarget.x, lookDamp, delta);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _camLookTarget.y, lookDamp, delta);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _camLookTarget.z, lookDamp, delta);

      this.camera.position.copy(this.currentCamPos);
      if (this.cameraShake > 0.005) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.28;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.22;
      }
      this.camera.lookAt(this.currentLookAt);
    }

    this.atmosphere.update(this.playerPos, elapsed);
    this.combatVfx.updateAmbientDust(this.playerPos, elapsed, delta);
    const gateProx =
      !this.inBossArena && !this.inSecondBossWorld && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inRandomGateWorld && !this.inCityConquest
        ? THREE.MathUtils.clamp(
            1 -
              Math.hypot(
                this.playerPos.x - SECOND_GATE_PROMPT_POS.x,
                this.playerPos.z - SECOND_GATE_PROMPT_POS.z,
              ) /
                28,
            0,
            1,
          )
        : 0;
    this.audio.updateSecondWorldAmbience(this.inSecondBossWorld, gateProx);
    if (this.inSecondBossWorld) {
      this.audio.setSecondBossMusicCinematicDuck(summonCineActive || secondGateCineActive);
    }
    if (!this.inBossArena && !this.inSecondBossWorld && !this.inAstralDimension && !this.inRagnaArena && !this.inMuzanTunnel && !this.inKPlusGateArena && !this.inItachiArena && !this.inRandomGateWorld && !this.inCityConquest) {
      let nearestWaterDist = 999;
      for (let i = 0; i < this.city.waterSpots.length; i++) {
        const ws = this.city.waterSpots[i];
        const d = Math.hypot(this.playerPos.x - ws.x, this.playerPos.z - ws.z);
        if (d < nearestWaterDist) nearestWaterDist = d;
      }
      const waterProx = THREE.MathUtils.clamp(1 - nearestWaterDist / 38, 0, 1);
      const inSouq =
        this.playerPos.x >= -82 &&
        this.playerPos.x <= -21 &&
        this.playerPos.z >= 5 &&
        this.playerPos.z <= 23;
      this.audio.updateAmbience(delta, waterProx, !inSouq);
    }

    this.hudTimer += delta;
    const isCinematics =
      this.rescuePhase !== 'idle' ||
      this.shadows.isFoundingExtractionActive() ||
      this.astralTitan.isPortalTransitionActive();
    const hudInterval = isCinematics
      ? 0.032
      : this.perfController.getProfile().lowPowerLights
        ? 0.135
        : 0.1;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.checkLandmarks();
      this.emitHud();
    }
  }

  private checkLandmarks(): void {
    let foundNear: LandmarkInfo | null = null;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(
        this.playerPos.x - lm.position.x,
        this.playerPos.z - lm.position.z,
      );
      if (d <= lm.radius) {
        foundNear = lm;
        if (!this.discoveredIds.has(lm.id)) {
          this.discoveredIds.add(lm.id);
          this.hudLandmarksDirty = true;
          this.evaluatePlayerRankPromotions(true);
          this.callbacks.onLandmarkDiscovered(lm);
        }
        break;
      }
    }
    this.nearbyLandmark = foundNear;
  }

  private emitHud(): void {
    const inAnyBossArena =
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inItachiArena;
    const inAnyArena = inAnyBossArena || this.inRandomGateWorld || this.inCityConquest;
    const district = this.inGojoVoidDomain
      ? {
          arabicName: 'UNLIMITED VOID · الفراغ اللانهائي',
          subtitle: `عالم غوجو المنعزل · ${this.gojoVoidDomainState?.targetNameAr ?? ''} (ضرر ×2)`,
        }
      : this.inCityConquest
      ? {
          arabicName: 'مدينة الغزو الملكية — CITY CONQUEST',
          subtitle: this.cityConquest.getCurrentRoomNameAr(this.playerPos) ?? 'المملكة الملكية',
        }
      : this.inKPlusGateArena
        ? {
            arabicName: 'بوابة K+ · الإمبراطور القرمزي',
            subtitle: 'ساحة بوابة K+ المنفصلة عن حارس النفق',
          }
        : this.inItachiArena
          ? {
              arabicName: 'بوابة إيتاتشي · السوسانو القرمزي',
              subtitle: 'ساحة سيف توتسوكا ومرآة ياتا وتسوكيومي',
            }
        : this.inMuzanTunnel
          ? {
              arabicName: 'النفق السري تحت KIRO CITY',
              subtitle: 'عرين الحارس موزان (S-RANK) وباب بوابة K+ الضخم',
            }
          : this.inRagnaArena
            ? {
                arabicName: 'عرين راغنا — الممر السري تحت الأرض',
                subtitle: this.isRagnaAmbushLocked()
                  ? 'كمين الممر القرمزي تحت KIRO CITY'
                  : 'ميدان السلاسل والنصل الجحيمي',
              }
      : this.inAstralDimension
        ? {
            arabicName: 'العالم البُعدي — ASTRAL TITAN',
            subtitle: 'ساحة الفضاء النجمي المنفصلة',
          }
        : this.inRandomGateWorld
          ? {
              arabicName: 'عالم بوابة الصدع',
              subtitle: 'ساحة قتال منفصلة',
            }
          : this.inSecondBossWorld
            ? {
                arabicName: 'عالم الزعيم الثاني — الهاوية القرمزية',
                subtitle: 'أطلال المعبد المظلم',
              }
            : this.inBossArena
              ? {
                  arabicName:
                    this.firstGuardian.phase === 2 ? 'عرين العملاق المؤسس' : 'عرين العملاق المهاجم',
                  subtitle: 'الساحة السرية تحت الأرض',
                }
              : this.citadel.isInsideUpperFloor()
                ? {
                    arabicName: `قلعة KIRO — الطابق ${this.citadel.getCurrentFloor()}`,
                    subtitle: 'قلعة KIRO الضخمة · مخطط 100 طابق',
                  }
                : this.citadel.isInsideCitadelGroundOrTower(this.playerPos)
                  ? {
                      arabicName: 'بهو قلعة KIRO · 100 طابق',
                      subtitle: this.isCitadelEntryUnlocked()
                        ? 'المصعد المركزي مفتوح'
                        : `يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK} للدخول`,
                    }
                  : this.playerPos.z >= 68
                    ? {
                        arabicName: 'الطريق الملكي · نحو CITY CONQUEST',
                        subtitle: 'الممر المباشر بين KIRO CITY ومدينة الغزو الملكية',
                      }
                    : findDistrictAt(this.playerPos.x, this.playerPos.z);
    const headingRad = ((-this.cameraYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const headingDeg = Math.round(THREE.MathUtils.radToDeg(headingRad));
    const equippedSword = this.getEquippedSword();
    const activeAbility: SwordAbilitySpec | null = equippedSword?.specialAbility ?? null;
    const insideBuilding = inAnyArena ? null : this.lastInsideBldg;
    const activePrompt = this.getActivePrompt();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const speechBubbles: SpeechBubbleSnapshot[] = [];
    const npcHealthBars: NpcHealthBarSnapshot[] = [];

    if (this.inGojoVoidDomain && this.gojoVoidDomainState) {
      const targetPos = this.getGojoVoidTargetWorldPos();
      const st = this.gojoVoidDomainState;
      let curHp = 0;
      let curMaxHp = 1;
      if (st.targetKind === 'giant' && st.targetId) {
        const g = this.giantInvasion.getGiantById(st.targetId);
        if (g) { curHp = g.hp; curMaxHp = g.maxHp; }
      } else if (st.targetKind === 'darkness_minion' && st.targetId) {
        const m = this.darknessKing.getMinionById(st.targetId);
        if (m) { curHp = m.hp; curMaxHp = m.maxHp; }
      } else if (st.targetKind === 'enemy' && st.targetId) {
        const e = this.npcs.enemies.find((u) => u.id === st.targetId);
        if (e) { curHp = e.hp; curMaxHp = e.maxHp; }
      } else if ((st.targetKind === 'war_mob' || st.targetKind === 'war_boss' || st.targetKind === 'war_commander') && st.targetId) {
        const snap = this.war.getDomainTargetSnapshot(st.targetKind, st.targetId);
        if (snap) { curHp = snap.hp; curMaxHp = snap.maxHp; }
      } else if (st.targetKind === 'random_gate_monster' && st.targetId) {
        const m = this.randomGates.getMonsterById(st.targetId);
        if (m) { curHp = m.hp; curMaxHp = m.maxHp; }
      } else if (st.targetKind === 'city_conquest_king' || st.targetKind === 'city_conquest_unit') {
        const snap = this.cityConquest.getDomainTargetSnapshot(st.targetKind, st.targetId);
        if (snap) { curHp = snap.hp; curMaxHp = snap.maxHp; }
      }
      if (targetPos && curHp > 0) {
        _projVec.set(targetPos.x, targetPos.y + 2.25, targetPos.z).project(this.camera);
        if (_projVec.z > 0 && _projVec.z < 1) {
          npcHealthBars.push({
            id: st.targetId ?? st.targetKind,
            nameAr: st.targetNameAr,
            hp: Math.round(curHp),
            maxHp: curMaxHp,
            screenX: ((_projVec.x + 1) * 0.5) * w,
            screenY: ((-_projVec.y + 1) * 0.5) * h,
            isEnemy: true,
          });
        }
      }
    }

    if (!this.inGojoVoidDomain && this.inCityConquest) {
      const ccBars = this.cityConquest.getProjectedHealthBars(this.camera, w, h, this.playerPos);
      for (let i = 0; i < ccBars.length; i++) {
        npcHealthBars.push(ccBars[i]);
      }
    }

    if (!this.inGojoVoidDomain && this.inRandomGateWorld) {
      const gateAnchors = this.randomGates.getHealthBarAnchors(this.playerPos, 36);
      for (let i = 0; i < gateAnchors.length && npcHealthBars.length < 10; i++) {
        const ga = gateAnchors[i];
        _projVec.set(ga.x, ga.y, ga.z).project(this.camera);
        if (_projVec.z > 0 && _projVec.z < 1) {
          npcHealthBars.push({
            id: ga.id,
            nameAr: ga.nameAr,
            hp: ga.hp,
            maxHp: ga.maxHp,
            screenX: ((_projVec.x + 1) * 0.5) * w,
            screenY: ((-_projVec.y + 1) * 0.5) * h,
            isEnemy: true,
          });
        }
      }
    }

    if (!this.inGojoVoidDomain && this.inSecondBossWorld) {
      const minions = this.darknessKing.getAliveMinions();
      for (const m of minions) {
        _projVec.set(m.position.x, m.position.y + 2.45, m.position.z).project(this.camera);
        if (_projVec.z > 0 && _projVec.z < 1) {
          npcHealthBars.push({
            id: m.id,
            nameAr: m.nameAr,
            hp: Math.round(m.hp),
            maxHp: m.maxHp,
            screenX: ((_projVec.x + 1) * 0.5) * w,
            screenY: ((-_projVec.y + 1) * 0.5) * h,
            isEnemy: true,
          });
        }
      }
    }

    if (!this.inGojoVoidDomain && this.inBossArena && this.giantInvasion.isCombatActive()) {
      for (let i = 0; i < this.giantInvasion.smallGiants.length; i++) {
        const sg = this.giantInvasion.smallGiants[i];
        if (sg.status === 'defeated' || sg.status === 'hidden') continue;
        _projVec
          .set(sg.position.x, sg.position.y + sg.rig.heightMeters + 0.35, sg.position.z)
          .project(this.camera);
        if (_projVec.z > 0 && _projVec.z < 1) {
          npcHealthBars.push({
            id: sg.id,
            nameAr: sg.nameAr,
            hp: sg.hp,
            maxHp: sg.maxHp,
            screenX: ((_projVec.x + 1) * 0.5) * w,
            screenY: ((-_projVec.y + 1) * 0.5) * h,
            isEnemy: true,
          });
        }
      }
    }

    if (this.citadel.isInsideUpperFloor()) {
      const cBars = this.citadel.getHealthBars(this.camera, w, h);
      for (let i = 0; i < cBars.length; i++) {
        npcHealthBars.push(cBars[i]);
      }
    }

    if (!inAnyArena && !this.citadel.isInsideUpperFloor()) {
      for (let i = 0; i < this.npcs.actors.length; i++) {
        const a = this.npcs.actors[i];
        if (a.state === 'defeated') continue;
        const dist = Math.hypot(a.position.x - this.playerPos.x, a.position.z - this.playerPos.z);

        if (a.speechText && a.speechTimer > 0 && dist <= 9.5 && speechBubbles.length < 2) {
          _projVec.set(a.position.x, a.position.y + 1.92, a.position.z).project(this.camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            speechBubbles.push({
              id: a.id,
              speakerNameAr: a.nameAr,
              textAr: a.speechText,
              screenX: ((_projVec.x + 1) * 0.5) * w,
              screenY: ((-_projVec.y + 1) * 0.5) * h,
              isShopkeeper: a.isShopkeeper,
            });
          }
        }

        if (!a.protected && a.hp < a.maxHp && dist <= 14 && npcHealthBars.length < 3) {
          _projVec.set(a.position.x, a.position.y + 1.72, a.position.z).project(this.camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            npcHealthBars.push({
              id: a.id,
              nameAr: a.nameAr,
              hp: a.hp,
              maxHp: a.maxHp,
              screenX: ((_projVec.x + 1) * 0.5) * w,
              screenY: ((-_projVec.y + 1) * 0.5) * h,
              isEnemy: false,
            });
          }
        }
      }

      for (let i = 0; i < this.npcs.enemies.length; i++) {
        const e = this.npcs.enemies[i];
        if (e.state === 'defeated') continue;
        const dist = Math.hypot(e.position.x - this.playerPos.x, e.position.z - this.playerPos.z);

        if (e.speechText && e.speechTimer > 0 && dist <= 10.5 && speechBubbles.length < 2) {
          _projVec.set(e.position.x, e.position.y + 1.94, e.position.z).project(this.camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            speechBubbles.push({
              id: e.id,
              speakerNameAr: e.nameAr,
              textAr: e.speechText,
              screenX: ((_projVec.x + 1) * 0.5) * w,
              screenY: ((-_projVec.y + 1) * 0.5) * h,
              isShopkeeper: false,
            });
          }
        }

        if ((e.hp < e.maxHp || dist <= 11.5) && npcHealthBars.length < 4) {
          _projVec.set(e.position.x, e.position.y + 1.76, e.position.z).project(this.camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            npcHealthBars.push({
              id: e.id,
              nameAr: e.nameAr,
              hp: e.hp,
              maxHp: e.maxHp,
              screenX: ((_projVec.x + 1) * 0.5) * w,
              screenY: ((-_projVec.y + 1) * 0.5) * h,
              isEnemy: true,
            });
          }
        }
      }

      const customBubbles = this.customMap.projectSpeechBubbles(
        this.camera,
        w,
        h,
        this.playerPos,
      );
      for (let i = 0; i < customBubbles.length && speechBubbles.length < 3; i++) {
        speechBubbles.push(customBubbles[i]);
      }
      const customBars = this.customMap.projectHealthBars(
        this.camera,
        w,
        h,
        this.playerPos,
      );
      for (let i = 0; i < customBars.length && npcHealthBars.length < 5; i++) {
        npcHealthBars.push(customBars[i]);
      }
    }

    let preBossChestLabelScreen: { x: number; y: number } | null = null;
    if (!inAnyArena && !this.preBossChest.isClaimed()) {
      const dChest = Math.hypot(
        PRE_BOSS_CHEST_POS.x - this.playerPos.x,
        PRE_BOSS_CHEST_POS.z - this.playerPos.z,
      );
      if (dChest <= 28) {
        _projVec
          .set(PRE_BOSS_CHEST_POS.x, PRE_BOSS_CHEST_POS.y + 1.82, PRE_BOSS_CHEST_POS.z)
          .project(this.camera);
        if (_projVec.z > 0 && _projVec.z < 1) {
          preBossChestLabelScreen = {
            x: ((_projVec.x + 1) * 0.5) * w,
            y: ((-_projVec.y + 1) * 0.5) * h,
          };
        }
      }
    }

    const gCombo = this.character.getGuardianComboState();
    const gThunder = this.character.getGuardianThunderState();
    const activeHoodieAbility = this.getActiveHoodieAbility();
    const shadowHud = this.shadows.getHudRemnantData(
      this.playerPos,
      inAnyBossArena,
      this.camera,
      w,
      h,
    );

    const invasionPhase = this.giantInvasion.phase;
    const invasionBannerAr =
      invasionPhase === 'wall_shaking'
        ? 'سقف وجدران الساحة تهتز بعنف!'
        : invasionPhase === 'wall_cracking'
          ? 'السقف والجدران تتشقق وتنهار!'
          : invasionPhase === 'main_emerging'
            ? 'اقتحام من السقف! عملاق السور المدرع يسقط نحو الساحة!'
            : invasionPhase === 'small_emerging'
              ? 'عمالقة الحجر الصغار يتساقطون من السقف!'
              : invasionPhase === 'fighting'
                ? 'اهزم عملاق السور والعمالقة الصغار جميعاً!'
                : null;

    const awaitingFoundingExtraction =
      this.inBossArena &&
      this.firstGuardian.status === 'defeated' &&
      !this.foundingShadowExtractedForRun &&
      !this.shadows.isFoundingExtractionActive();

    const awaitingAstralExtraction =
      this.astralTitanDefeated &&
      !this.astralTitanShadowExtracted &&
      this.shadows.hasAstralTitanRemnant() &&
      !this.shadows.isAstralExtractionActive();
    const nearAstralCity =
      !inAnyArena &&
      Math.hypot(
        this.playerPos.x - ASTRAL_CITY_CENTER.x,
        this.playerPos.z - ASTRAL_CITY_CENTER.z,
      ) <= 34 &&
      ((this.astralTitan.isAlive() && !this.astralTitan.inDimension) ||
        this.astralTitan.isPortalTransitionActive() ||
        awaitingAstralExtraction);

    const voidBossKind = this.inGojoVoidDomain ? this.gojoVoidDomainState?.targetKind : null;
    const bossSnapshot = voidBossKind
      ? voidBossKind === 'boss'
        ? {
            ...this.firstGuardian.getHudSnapshot(false),
            exitUnlocked: false,
            awaitingFoundingExtraction: false,
            invasionPhase: 'idle' as const,
            invasionBannerAr: null,
            mainGiant: null,
            smallGiantsAlive: 0,
            smallGiantsTotal: 0,
          }
        : voidBossKind === 'darkness_boss'
          ? this.darknessKing.getHudSnapshot(false)
          : voidBossKind === 'astral_boss'
            ? this.astralTitan.getHudSnapshot(false)
            : voidBossKind === 'ragna_boss'
              ? this.ragnaBoss.getHudSnapshot()
              : voidBossKind === 'muzan_boss'
                ? this.muzanGuard.getHudSnapshot(false)
                : voidBossKind === 'kplus_boss'
                  ? this.kPlusGateArena.getHudSnapshot()
                  : voidBossKind === 'itachi_boss'
                    ? this.itachiBoss.getHudSnapshot()
                    : voidBossKind === 'sasuke_boss'
                    ? this.sasukeBoss.getHudSnapshot()
                    : voidBossKind === 'elemental_boss'
                      ? this.elementalBoss.getHudSnapshot()
                      : voidBossKind === 'gojo_boss'
                        ? this.gojoBoss.getHudSnapshot()
                        : null
      : this.inItachiArena
      ? this.itachiBoss.getHudSnapshot()
      : this.inKPlusGateArena
      ? this.kPlusGateArena.getHudSnapshot()
      : this.inMuzanTunnel
        ? this.muzanGuard.getHudSnapshot(this.muzanTunnelArena.isDoorUnlocked())
        : this.inRagnaArena
          ? this.ragnaBoss.getHudSnapshot()
          : this.inAstralDimension
      ? this.astralTitan.getHudSnapshot(awaitingAstralExtraction)
      : this.inBossArena
        ? {
            ...this.firstGuardian.getHudSnapshot(this.bossArena.isGateLocked()),
            exitUnlocked: this.encounterCompletedForRun,
            awaitingFoundingExtraction,
            invasionPhase,
            invasionBannerAr,
            mainGiant:
              invasionPhase !== 'idle'
                ? {
                    nameAr: this.giantInvasion.mainGiant.nameAr,
                    nameEn: this.giantInvasion.mainGiant.nameEn,
                    hp: Math.round(this.giantInvasion.mainGiant.hp),
                    maxHp: this.giantInvasion.mainGiant.maxHp,
                    defeated: this.giantInvasion.mainGiant.status === 'defeated',
                  }
                : null,
            smallGiantsAlive: this.giantInvasion.getSmallAliveCount(),
            smallGiantsTotal: this.giantInvasion.smallGiants.length,
          }
        : this.inSecondBossWorld
          ? this.darknessKing.getHudSnapshot(this.shadows.hasDarknessKingRemnant())
          : nearAstralCity
            ? this.astralTitan.getHudSnapshot(awaitingAstralExtraction)
            : this.elementalBoss.isPlayerNearArena(this.playerPos) &&
                this.elementalBoss.getStatus() !== 'defeated'
              ? this.elementalBoss.getHudSnapshot()
              : this.gojoBoss.isPlayerNearArena(this.playerPos) &&
                  this.gojoBoss.getStatus() !== 'defeated'
                ? this.gojoBoss.getHudSnapshot()
                : this.sasukeBoss.isPlayerNearArena(this.playerPos) && this.sasukeBoss.getStatus() !== 'defeated'
                  ? this.sasukeBoss.getHudSnapshot()
                  : null;

    // Far-away visible beacon markers anchored to Boss Gate Tower, Second Boss Gate, Astral Titan Esplanade, RAGNA Gate, Muzan Tunnel & City Conquest Royal Gate
    let towerBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null = null;
    let secondBossBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let astralBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let ragnaBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let muzanTunnelBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let cityConquestBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let militaryBaseBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null =
      null;
    let gojoBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null = null;
    let itachiBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null = null;
    if (
      !inAnyArena &&
      !insideBuilding &&
      this.bossGateEntryPhase === 'idle' &&
      this.secondGateTransitionPhase === 'idle'
    ) {
      this.camera.getWorldDirection(_camLookTarget);

      const towerDist = Math.round(
        Math.hypot(this.playerPos.x - TOWER_CENTER_POS.x, this.playerPos.z - TOWER_CENTER_POS.z),
      );
      _projVec.copy(TOWER_BEACON_WORLD).project(this.camera);
      const toBeaconX = TOWER_BEACON_WORLD.x - this.camera.position.x;
      const toBeaconY = TOWER_BEACON_WORLD.y - this.camera.position.y;
      const toBeaconZ = TOWER_BEACON_WORLD.z - this.camera.position.z;
      const inFront =
        toBeaconX * _camLookTarget.x + toBeaconY * _camLookTarget.y + toBeaconZ * _camLookTarget.z > 0;

      let sx = ((_projVec.x + 1) * 0.5) * w;
      let sy = ((-_projVec.y + 1) * 0.5) * h;
      if (!inFront) {
        sx = w - sx;
        sy = h - 76;
      }
      const onScreen = inFront && sx >= 44 && sx <= w - 44 && sy >= 48 && sy <= h - 72;
      towerBeaconScreen = {
        x: Math.round(THREE.MathUtils.clamp(sx, 54, Math.max(54, w - 54))),
        y: Math.round(THREE.MathUtils.clamp(sy, 64, Math.max(64, h - 84))),
        distance: towerDist,
        onScreen,
      };

      const secondDist = Math.round(
        Math.hypot(this.playerPos.x - SECOND_GATE_POS.x, this.playerPos.z - SECOND_GATE_POS.z),
      );
      _projVec.copy(SECOND_GATE_BEACON_WORLD).project(this.camera);
      const toSecX = SECOND_GATE_BEACON_WORLD.x - this.camera.position.x;
      const toSecY = SECOND_GATE_BEACON_WORLD.y - this.camera.position.y;
      const toSecZ = SECOND_GATE_BEACON_WORLD.z - this.camera.position.z;
      const secInFront =
        toSecX * _camLookTarget.x + toSecY * _camLookTarget.y + toSecZ * _camLookTarget.z > 0;

      let ssx = ((_projVec.x + 1) * 0.5) * w;
      let ssy = ((-_projVec.y + 1) * 0.5) * h;
      if (!secInFront) {
        ssx = w - ssx;
        ssy = h - 76;
      }
      const secOnScreen = secInFront && ssx >= 44 && ssx <= w - 44 && ssy >= 48 && ssy <= h - 72;
      secondBossBeaconScreen = {
        x: Math.round(THREE.MathUtils.clamp(ssx, 54, Math.max(54, w - 54))),
        y: Math.round(THREE.MathUtils.clamp(ssy, 64, Math.max(64, h - 84))),
        distance: secondDist,
        onScreen: secOnScreen,
      };

      const astralDist = Math.round(
        Math.hypot(this.playerPos.x - ASTRAL_CITY_CENTER.x, this.playerPos.z - ASTRAL_CITY_CENTER.z),
      );
      if (astralDist > 26 && (!this.astralTitanDefeated || awaitingAstralExtraction)) {
        _projVec.copy(ASTRAL_CITY_BEACON_WORLD).project(this.camera);
        const toAx = ASTRAL_CITY_BEACON_WORLD.x - this.camera.position.x;
        const toAy = ASTRAL_CITY_BEACON_WORLD.y - this.camera.position.y;
        const toAz = ASTRAL_CITY_BEACON_WORLD.z - this.camera.position.z;
        const aInFront =
          toAx * _camLookTarget.x + toAy * _camLookTarget.y + toAz * _camLookTarget.z > 0;
        let asx = ((_projVec.x + 1) * 0.5) * w;
        let asy = ((-_projVec.y + 1) * 0.5) * h;
        if (!aInFront) {
          asx = w - asx;
          asy = h - 76;
        }
        const aOnScreen = aInFront && asx >= 44 && asx <= w - 44 && asy >= 48 && asy <= h - 72;
        astralBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(asx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(asy, 64, Math.max(64, h - 84))),
          distance: astralDist,
          onScreen: aOnScreen,
        };
      }

      const ccDist = Math.round(
        Math.hypot(
          this.playerPos.x - CITY_CONQUEST_SURFACE_PORTAL.x,
          this.playerPos.z - CITY_CONQUEST_SURFACE_PORTAL.z,
        ),
      );
      if (ccDist > 6) {
        _projVec.copy(CITY_CONQUEST_SURFACE_BEACON).project(this.camera);
        const toCx = CITY_CONQUEST_SURFACE_BEACON.x - this.camera.position.x;
        const toCy = CITY_CONQUEST_SURFACE_BEACON.y - this.camera.position.y;
        const toCz = CITY_CONQUEST_SURFACE_BEACON.z - this.camera.position.z;
        const cInFront =
          toCx * _camLookTarget.x + toCy * _camLookTarget.y + toCz * _camLookTarget.z > 0;
        let csx = ((_projVec.x + 1) * 0.5) * w;
        let csy = ((-_projVec.y + 1) * 0.5) * h;
        if (!cInFront) {
          csx = w - csx;
          csy = h - 76;
        }
        const cOnScreen = cInFront && csx >= 44 && csx <= w - 44 && csy >= 48 && csy <= h - 72;
        cityConquestBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(csx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(csy, 64, Math.max(64, h - 84))),
          distance: ccDist,
          onScreen: cOnScreen,
        };
      }

      const milDist = Math.round(
        Math.hypot(
          this.playerPos.x - MILITARY_BASE_BEACON_WORLD.x,
          this.playerPos.z - MILITARY_BASE_BEACON_WORLD.z,
        ),
      );
      if (milDist > 26 && !this.militaryBase.isPointInsideBase(this.playerPos.x, this.playerPos.z)) {
        _projVec.copy(MILITARY_BASE_BEACON_WORLD).project(this.camera);
        const toMx = MILITARY_BASE_BEACON_WORLD.x - this.camera.position.x;
        const toMy = MILITARY_BASE_BEACON_WORLD.y - this.camera.position.y;
        const toMz = MILITARY_BASE_BEACON_WORLD.z - this.camera.position.z;
        const mInFront =
          toMx * _camLookTarget.x + toMy * _camLookTarget.y + toMz * _camLookTarget.z > 0;
        let msx = ((_projVec.x + 1) * 0.5) * w;
        let msy = ((-_projVec.y + 1) * 0.5) * h;
        if (!mInFront) {
          msx = w - msx;
          msy = h - 76;
        }
        const mOnScreen = mInFront && msx >= 44 && msx <= w - 44 && msy >= 48 && msy <= h - 72;
        militaryBaseBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(msx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(msy, 64, Math.max(64, h - 84))),
          distance: milDist,
          onScreen: mOnScreen,
        };
      }

      const ragnaDist = Math.round(
        Math.hypot(this.playerPos.x - RAGNA_ENTRANCE_POS.x, this.playerPos.z - RAGNA_ENTRANCE_POS.z),
      );
      if (ragnaDist > 5) {
        _projVec.copy(RAGNA_BEACON_WORLD).project(this.camera);
        const toRx = RAGNA_BEACON_WORLD.x - this.camera.position.x;
        const toRy = RAGNA_BEACON_WORLD.y - this.camera.position.y;
        const toRz = RAGNA_BEACON_WORLD.z - this.camera.position.z;
        const rInFront =
          toRx * _camLookTarget.x + toRy * _camLookTarget.y + toRz * _camLookTarget.z > 0;
        let rsx = ((_projVec.x + 1) * 0.5) * w;
        let rsy = ((-_projVec.y + 1) * 0.5) * h;
        if (!rInFront) {
          rsx = w - rsx;
          rsy = h - 76;
        }
        const rOnScreen = rInFront && rsx >= 44 && rsx <= w - 44 && rsy >= 48 && rsy <= h - 72;
        ragnaBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(rsx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(rsy, 64, Math.max(64, h - 84))),
          distance: ragnaDist,
          onScreen: rOnScreen,
        };
      }

      const muzanDist = Math.round(
        Math.hypot(
          this.playerPos.x - MUZAN_TUNNEL_ENTRANCE_POS.x,
          this.playerPos.z - MUZAN_TUNNEL_ENTRANCE_POS.z,
        ),
      );
      if (muzanDist > 5) {
        _projVec.copy(MUZAN_TUNNEL_BEACON_WORLD).project(this.camera);
        const toMzX = MUZAN_TUNNEL_BEACON_WORLD.x - this.camera.position.x;
        const toMzY = MUZAN_TUNNEL_BEACON_WORLD.y - this.camera.position.y;
        const toMzZ = MUZAN_TUNNEL_BEACON_WORLD.z - this.camera.position.z;
        const mzInFront =
          toMzX * _camLookTarget.x + toMzY * _camLookTarget.y + toMzZ * _camLookTarget.z > 0;
        let mzsx = ((_projVec.x + 1) * 0.5) * w;
        let mzsy = ((-_projVec.y + 1) * 0.5) * h;
        if (!mzInFront) {
          mzsx = w - mzsx;
          mzsy = h - 76;
        }
        const mzOnScreen = mzInFront && mzsx >= 44 && mzsx <= w - 44 && mzsy >= 48 && mzsy <= h - 72;
        muzanTunnelBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(mzsx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(mzsy, 64, Math.max(64, h - 84))),
          distance: muzanDist,
          onScreen: mzOnScreen,
        };
      }

      const gojoDist = Math.round(
        Math.hypot(this.playerPos.x - GOJO_ARENA_CENTER.x, this.playerPos.z - GOJO_ARENA_CENTER.z),
      );
      if (gojoDist > 16) {
        _projVec.copy(GOJO_BEACON_WORLD).project(this.camera);
        const toGx = GOJO_BEACON_WORLD.x - this.camera.position.x;
        const toGy = GOJO_BEACON_WORLD.y - this.camera.position.y;
        const toGz = GOJO_BEACON_WORLD.z - this.camera.position.z;
        const gInFront =
          toGx * _camLookTarget.x + toGy * _camLookTarget.y + toGz * _camLookTarget.z > 0;
        let gsx = ((_projVec.x + 1) * 0.5) * w;
        let gsy = ((-_projVec.y + 1) * 0.5) * h;
        if (!gInFront) {
          gsx = w - gsx;
          gsy = h - 76;
        }
        const gOnScreen = gInFront && gsx >= 44 && gsx <= w - 44 && gsy >= 48 && gsy <= h - 72;
        gojoBeaconScreen = {
          x: Math.round(THREE.MathUtils.clamp(gsx, 54, Math.max(54, w - 54))),
          y: Math.round(THREE.MathUtils.clamp(gsy, 64, Math.max(64, h - 84))),
          distance: gojoDist,
          onScreen: gOnScreen,
        };
      }

      if (this.itachiArena.isUnlocked()) {
        const itachiDist = Math.round(
          Math.hypot(this.playerPos.x - ITACHI_ENTRANCE_POS.x, this.playerPos.z - ITACHI_ENTRANCE_POS.z),
        );
        if (itachiDist > 5) {
          _projVec.copy(ITACHI_BEACON_WORLD).project(this.camera);
          const toIx = ITACHI_BEACON_WORLD.x - this.camera.position.x;
          const toIy = ITACHI_BEACON_WORLD.y - this.camera.position.y;
          const toIz = ITACHI_BEACON_WORLD.z - this.camera.position.z;
          const iInFront =
            toIx * _camLookTarget.x + toIy * _camLookTarget.y + toIz * _camLookTarget.z > 0;
          let isx = ((_projVec.x + 1) * 0.5) * w;
          let isy = ((-_projVec.y + 1) * 0.5) * h;
          if (!iInFront) {
            isx = w - isx;
            isy = h - 76;
          }
          const iOnScreen = iInFront && isx >= 44 && isx <= w - 44 && isy >= 48 && isy <= h - 72;
          itachiBeaconScreen = {
            x: Math.round(THREE.MathUtils.clamp(isx, 54, Math.max(54, w - 54))),
            y: Math.round(THREE.MathUtils.clamp(isy, 64, Math.max(64, h - 84))),
            distance: itachiDist,
            onScreen: iOnScreen,
          };
        }
      }
    }

    let randomGateBeacon: { x: number; y: number; onScreen: boolean } | null = null;
    const activeGatePos = !inAnyArena && !insideBuilding
      ? this.randomGates.getActiveGateWorldPosition()
      : null;
    if (
      activeGatePos &&
      this.bossGateEntryPhase === 'idle' &&
      this.secondGateTransitionPhase === 'idle'
    ) {
      this.camera.getWorldDirection(_camLookTarget);
      _projVec.set(activeGatePos.x, 7.6, activeGatePos.z).project(this.camera);
      const gx = activeGatePos.x - this.camera.position.x;
      const gy = 7.6 - this.camera.position.y;
      const gz = activeGatePos.z - this.camera.position.z;
      const gateInFront =
        gx * _camLookTarget.x + gy * _camLookTarget.y + gz * _camLookTarget.z > 0;
      let gsx = ((_projVec.x + 1) * 0.5) * w;
      let gsy = ((-_projVec.y + 1) * 0.5) * h;
      if (!gateInFront) {
        gsx = w - gsx;
        gsy = h - 76;
      }
      const gateOnScreen =
        gateInFront && gsx >= 44 && gsx <= w - 44 && gsy >= 48 && gsy <= h - 72;
      randomGateBeacon = {
        x: Math.round(THREE.MathUtils.clamp(gsx, 54, Math.max(54, w - 54))),
        y: Math.round(THREE.MathUtils.clamp(gsy, 64, Math.max(64, h - 84))),
        onScreen: gateOnScreen,
      };
    }

    if (this.hudInventoryDirty) {
      this.cachedInventoryHud = this.inventory.map((i) => ({ ...i }));
      this.hudInventoryDirty = false;
    }
    if (this.hudLandmarksDirty) {
      this.cachedDiscoveredIds = Array.from(this.discoveredIds);
      this.hudLandmarksDirty = false;
    }
    if (this.hudMissionsDirty) {
      this.cachedCompletedMissionIds = Array.from(this.completedMissionIds);
      this.hudMissionsDirty = false;
    }
    if (
      this.cachedEquippedHud.hoodieId !== this.equipped.hoodieId ||
      this.cachedEquippedHud.shirtId !== this.equipped.shirtId ||
      this.cachedEquippedHud.pantsId !== this.equipped.pantsId ||
      this.cachedEquippedHud.shoesId !== this.equipped.shoesId ||
      this.cachedEquippedHud.swordId !== this.equipped.swordId ||
      this.cachedEquippedHud.crownId !== this.equipped.crownId
    ) {
      this.cachedEquippedHud = { ...this.equipped };
    }
    if (
      this.cachedOwnedHousesHud.length !== this.ownedHouses.size ||
      this.cachedOwnedHousesHud.some((h) => !this.ownedHouses.has(h))
    ) {
      this.cachedOwnedHousesHud = Array.from(this.ownedHouses);
    }
    if (
      this.cachedGateGuardIdsHud[0] !== this.masterGateGuardShadowIds[0] ||
      this.cachedGateGuardIdsHud[1] !== this.masterGateGuardShadowIds[1]
    ) {
      this.cachedGateGuardIdsHud = [
        this.masterGateGuardShadowIds[0],
        this.masterGateGuardShadowIds[1],
      ];
    }
    if (this.cachedRedeemedCodesLen !== this.redeemedCodes.length) {
      this.cachedRedeemedCodesLen = this.redeemedCodes.length;
      this.cachedRedeemedCodesHud = [...this.redeemedCodes];
    }

    const includeRawCityDetails =
      this.cityManagementDashboardOpen || this.militaryBaseDashboardOpen;
    const includeMilitaryDetails =
      this.militaryBaseDashboardOpen || this.soldierControlOpen;
    const includeCityConquestDetails =
      this.cityConquestPanelOpen || this.cityMapOpen;

    this.callbacks.onHudUpdate({
      districtName: district.arabicName,
      districtArabic: district.subtitle,
      nearbyLandmark: inAnyArena ? null : this.nearbyLandmark,
      discoveredCount: this.discoveredIds.size,
      totalLandmarks: LANDMARKS.length,
      discoveredIds: this.cachedDiscoveredIds,
      movementState: this.movementState,
      stamina: this.stamina,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      coins: this.coins,
      shadowShards: this.shadowShards,
      xp: this.xp,
      level: this.level,
      xpToNextLevel: this.getXpForNextLevel(this.level),
      playerX: Math.round(this.playerPos.x),
      playerY: Number(this.playerPos.y.toFixed(1)),
      playerZ: Math.round(this.playerPos.z),
      headingDeg,
      fps: this.currentFps,
      isPointerLocked: this.isPointerLocked,
      nearStarterChest: !inAnyArena && this.starterChest.isNear(this.playerPos),
      starterChestOpened: this.starterChest.isOpened(),
      starterChestClaimed: this.starterChest.isClaimed(),
      nearArsenalChest: !inAnyArena && this.arsenalChest.isNear(this.playerPos),
      arsenalChestClaimed: this.arsenalChest.isClaimed(),
      nearPreBossChest: !inAnyArena && this.preBossChest.isNear(this.playerPos),
      preBossChestOpened: this.preBossChest.isOpened(),
      preBossChestClaimed: this.preBossChest.isClaimed(),
      preBossChestLabelScreen,
      nearTrainingDummy: !inAnyArena && this.trainingDummy.isNear(this.playerPos),
      insideBuildingName: insideBuilding ? insideBuilding.nameAr : null,
      inBossArena: this.inBossArena,
      bossGateEntering: this.bossGateEntryPhase !== 'idle',
      inBossGateCinematic:
        this.bossGateEntryPhase !== 'idle' || this.secondGateTransitionPhase !== 'idle',
      towerBeaconScreen,
      secondBossBeaconScreen,
      astralBeaconScreen,
      ragnaBeaconScreen,
      muzanTunnelBeaconScreen,
      cityConquestBeaconScreen,
      militaryBaseBeaconScreen,
      gojoBeaconScreen,
      secondBossGateEntering: this.secondGateTransitionPhase !== 'idle',
      inSecondBossWorld: this.inSecondBossWorld,
      inRandomGateWorld: this.inRandomGateWorld,
      inAstralDimension: this.inAstralDimension,
      inRagnaArena: this.inRagnaArena,
      ragnaAmbushActive: this.isRagnaAmbushLocked(),
      inMuzanTunnel: this.inMuzanTunnel,
      inKPlusGateArena: this.inKPlusGateArena,
      inItachiArena: this.inItachiArena,
      itachiPortalUnlocked: this.itachiArena.isUnlocked(),
      itachiClearCount: this.itachiClearCount,
      itachiBeaconScreen,
      muzanTunnelDoorUnlocked: this.muzanTunnelArena.isDoorUnlocked(),
      muzanRespawnRemainingSec: this.muzanGuard.getRespawnRemainingSec(),
      coinsBoost2xRemainingSec: Math.ceil(this.coinsBoost2xRemainingSec),
      xpBoost2xRemainingSec: Math.ceil(this.xpBoost2xRemainingSec),
      inCityConquest: this.inCityConquest,
      astralPortalTransition: this.astralTitan.getPortalTransitionSnapshot(),
      boss: bossSnapshot,
      activePrompt,
      speechBubbles,
      npcHealthBars,
      inventory: this.cachedInventoryHud,
      equipped: this.cachedEquippedHud,
      isAttacking: this.character.getIsAttacking(),
      isDodging: this.character.getIsDodging(),
      comboStep: this.character.getComboStep(),
      maxComboSteps: this.character.getMaxComboSteps(),
      abilityCooldownRemaining: Number(this.abilityCooldownRemaining.toFixed(1)),
      abilityCooldownTotal: this.abilityCooldownTotal,
      activeAbility,
      isGuardianHoodieEquipped: activeHoodieAbility !== null,
      hoodieAbilityId: activeHoodieAbility?.id ?? null,
      hoodieAbilityNameAr: activeHoodieAbility?.nameAr ?? null,
      hoodieAbilityCooldownRemaining: Number(this.hoodieAbilityCooldownRemaining.toFixed(1)),
      hoodieAbilityCooldownTotal: activeHoodieAbility
        ? Number((activeHoodieAbility.cooldownSec * this.getCitadelCooldownMultiplier()).toFixed(1))
        : this.hoodieAbilityCooldownTotal,
      playerInfinity: {
        unlocked:
          this.infinityAbilityUnlocked ||
          this.temporaryInfinityExpiresAtMs > Date.now() ||
          IS_DEVELOPER_TEST_MODE,
        activeRemainingSec: Number(this.playerInfinityActiveTimer.toFixed(1)),
        activeTotalSec: 30,
        cooldownRemainingSec: Number(this.playerInfinityCooldownTimer.toFixed(1)),
        cooldownTotalSec: Number((60 * this.getCitadelCooldownMultiplier()).toFixed(1)),
      },
      unlimitedVoidOverlay: this.unlimitedVoidOverlayState
        ? {
            ...this.unlimitedVoidOverlayState,
            active: this.unlimitedVoidOverlayTimer > 0,
          }
        : null,
      isGuardianAnimeComboActive: gCombo.active,
      isGuardianThunderActive: gThunder.active,
      animeComboStage: gCombo.stage as AnimeComboStage,
      animeComboStrikeCount: this.animeStrikeCount,
      impactFrame: this.impactFrame,
      firstGuardianDefeated: this.firstGuardianDefeated,
      completedMissionIds: this.cachedCompletedMissionIds,
      shadows: this.shadows.getOwnedShadows(),
      summonedShadowIds: this.shadows.getSummonedShadowIds(),
      equippedShadowId: this.shadows.getEquippedShadowId(),
      nearShadowRemnant: shadowHud.nearShadowRemnant,
      shadowRemnantMarkers: shadowHud.shadowRemnantMarkers,
      shadowFeedback: this.shadows.getFeedback(),
      foundingExtraction: this.shadows.getFoundingExtractionHudSnapshot(),
      activeCombatShadow: this.shadows.getSRankCombatShadowHud(
        inAnyBossArena,
        this.inItachiArena
          ? this.itachiBoss.getStatus()
          : this.inKPlusGateArena
          ? this.kPlusGateArena.getStatus()
          : this.inMuzanTunnel
            ? this.muzanGuard.getStatus()
            : this.inRagnaArena
              ? this.ragnaBoss.getStatus()
              : this.inSecondBossWorld
                ? this.darknessKing.status
                : this.firstGuardian.status,
        this.inSecondBossWorld || this.inRagnaArena || this.inMuzanTunnel || this.inKPlusGateArena || this.inItachiArena,
      ),
      rescueState: this.buildRescueHudSnapshot(),
      kingdomWar: this.war.getHudSnapshot(
        !inAnyArena && activePrompt?.kind === 'war_commander',
      ),
      kingdomDefense: inAnyArena ? null : this.defense.getHudSnapshot(),
      cityConquest: this.cityConquest.getHudSnapshot(
        this.playerPos,
        this.shadows.getOwnedShadows(),
        includeCityConquestDetails,
      ),
      randomGate: inAnyArena
        ? null
        : this.randomGates.getHudSnapshot(
            this.playerPos,
            Date.now(),
            randomGateBeacon,
            this.inRandomGateWorld,
          ),
      voidSwordShopBanner:
        this.voidSwordBannerTimer > 0 ? VOID_DESTROYER_SHOP_NOTIFICATION : null,
      infiniteCoins: this.hasInfiniteCoins(),
      isOwnerAccount: this.isOwnerAccount,
      ownerGodMode: this.isOwnerAccount && this.ownerGodMode,
      ownedHouses: this.cachedOwnedHousesHud,
      activeHomeId: this.activeHomeId,
      masterGateGuardShadowIds: this.cachedGateGuardIdsHud,
      isSitting: this.isSittingOnSofa,
      sittingFloor: this.sittingFloor,
      activeTvCameraId: this.activeTvCameraId,
      rawCityLife: this.rawCityLife.getHudSnapshot(includeRawCityDetails),
      militaryBase: this.militaryBase.getHudSnapshot(this.playerPos, includeMilitaryDetails),
      tojiInvasion: this.tojiInvasion.getHudSnapshot(this.playerPos, this.camera, w, h),
      dailyMissions: buildDailyMissionsHudSnapshot(this.dailyMissionsState, Date.now()),
      luckBoost2xRemainingSec: Math.ceil(this.luckBoost2xRemainingSec),
      powerBoost50RemainingSec: Math.ceil(this.powerBoost50RemainingSec),
      damageBoost25RemainingSec: Math.ceil(this.damageBoost25RemainingSec),
      lifelongCoinBonusPct: Math.round(this.lifelongCoinBonusPct),
      temporaryInfinityRemainingSec: Math.max(
        0,
        Math.ceil((this.temporaryInfinityExpiresAtMs - Date.now()) / 1000),
      ),
      temporaryGojoOutfitRemainingSec: Math.max(
        0,
        Math.ceil((this.temporaryGojoOutfitExpiresAtMs - Date.now()) / 1000),
      ),
      redeemedCodes: this.cachedRedeemedCodesHud,
      playerRank: this.getPlayerRankHudSnapshot(),
      citadel: this.citadel.getHudSnapshot(
        this.playerPos,
        this.isCitadelEntryUnlocked(),
        this.camera,
        w,
        h,
        shadowHud.nearShadowRemnant
          ? {
              nameAr: shadowHud.nearShadowRemnant.nameAr,
              rank: shadowHud.nearShadowRemnant.rank,
              isCitadel: shadowHud.nearShadowRemnant.sourceEnemyId.startsWith('citadel-'),
            }
          : null,
      ),
    });
  }

  private renderWatcherFeedFrame(): void {
    const feedCanvas = this.watcherFeedCanvas;
    if (
      !feedCanvas ||
      !feedCanvas.isConnected ||
      (this.mode !== 'playing' && this.mode !== 'paused') ||
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inItachiArena ||
      this.inRandomGateWorld
    ) {
      return;
    }
    const dom = this.renderer.domElement;
    if (feedCanvas.width < 1 || feedCanvas.height < 1 || dom.width < 1 || dom.height < 1) return;
    const ctx2d = feedCanvas.getContext('2d');
    if (!ctx2d) return;

    const fullW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const fullH = Math.max(1, this.container.clientHeight || window.innerHeight);
    const cssFeedW = Math.max(160, Math.min(320, Math.floor(fullW * 0.4)));
    const cssFeedH = Math.max(90, Math.min(fullH, Math.round(cssFeedW * (9 / 16))));

    this.watcherCamera.aspect = cssFeedW / cssFeedH;
    this.watcherCamera.updateProjectionMatrix();
    const tvCamSpec = CITY_TV_CAMERAS.find((c) => c.id === this.activeTvCameraId);
    if (tvCamSpec && tvCamSpec.id !== 'watcher-auto') {
      this.watcherCamera.position.set(tvCamSpec.position.x, tvCamSpec.position.y, tvCamSpec.position.z);
      this.watcherCamera.lookAt(tvCamSpec.lookAt.x, tvCamSpec.lookAt.y, tvCamSpec.lookAt.z);
      this.defense.setWatcherVisible(true);
    } else {
      this.defense.syncWatcherCamera(this.watcherCamera);
      this.defense.setWatcherVisible(false);
    }

    const prevShadowAuto = this.renderer.shadowMap.autoUpdate;
    const prevShadowNeeds = this.renderer.shadowMap.needsUpdate;
    const prevMbVis = this.militaryBase?.root ? this.militaryBase.root.visible : false;
    const ccDetailVisible =
      this.inCityConquest ||
      this.camera.position.z >= 46 ||
      this.playerPos.z >= 46 ||
      Math.hypot(this.camera.position.x, this.camera.position.z - 196) <= 156;
    try {
      this.cityConquest?.setZoneVisibility(this.inCityConquest, true, true);
      if (this.militaryBase?.root) this.militaryBase.root.visible = true;
      const maxLights = this.perfController.getProfile().lowPowerLights ? 4 : 6;
      this.pointLightManager.applyBeforeRender(this.watcherCamera.position, maxLights, true, this.watcherCamera);
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = false;
      this.renderer.setScissorTest(true);
      this.renderer.setScissor(0, 0, cssFeedW, cssFeedH);
      this.renderer.setViewport(0, 0, cssFeedW, cssFeedH);
      this.renderer.render(this.scene, this.watcherCamera);

      const dpr = this.renderer.getPixelRatio();
      const srcW = Math.min(dom.width, Math.max(1, Math.round(cssFeedW * dpr)));
      const srcH = Math.min(dom.height, Math.max(1, Math.round(cssFeedH * dpr)));
      const srcY = Math.max(0, dom.height - srcH);
      ctx2d.drawImage(dom, 0, srcY, srcW, srcH, 0, 0, feedCanvas.width, feedCanvas.height);
    } finally {
      this.renderer.shadowMap.autoUpdate = prevShadowAuto;
      this.renderer.shadowMap.needsUpdate = prevShadowNeeds;
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, fullW, fullH);
      this.defense.setWatcherVisible(true);
      if (this.militaryBase?.root) this.militaryBase.root.visible = prevMbVis;
      this.cityConquest?.setZoneVisibility(
        this.inCityConquest && !this.inGojoVoidDomain,
        true,
        ccDetailVisible,
      );
    }
  }

  private renderMilitaryMonitorFrame(): void {
    const monCanvas = this.militaryMonitorCanvas;
    if (
      !monCanvas ||
      !monCanvas.isConnected ||
      (this.mode !== 'playing' && this.mode !== 'paused') ||
      this.inGojoVoidDomain ||
      this.inBossArena ||
      this.inSecondBossWorld ||
      this.inAstralDimension ||
      this.inRagnaArena ||
      this.inMuzanTunnel ||
      this.inKPlusGateArena ||
      this.inItachiArena ||
      this.inRandomGateWorld
    ) {
      return;
    }
    const dom = this.renderer.domElement;
    if (monCanvas.width < 1 || monCanvas.height < 1 || dom.width < 1 || dom.height < 1) return;
    const ctx2d = monCanvas.getContext('2d');
    if (!ctx2d) return;

    const fullW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const fullH = Math.max(1, this.container.clientHeight || window.innerHeight);
    const cssMonW = Math.max(200, Math.min(380, Math.floor(fullW * 0.42)));
    const cssMonH = Math.max(112, Math.min(fullH, Math.round(cssMonW * (9 / 16))));

    const focusX = this.militaryMonitorTargetX + this.militaryMonitorPanX;
    const focusZ = this.militaryMonitorTargetZ + this.militaryMonitorPanZ;
    const dist = this.militaryMonitorDist;
    const camHeight = Math.max(10, dist * 0.56);
    const camX = focusX + Math.sin(this.militaryMonitorYaw) * dist * 0.72;
    const camZ = focusZ + Math.cos(this.militaryMonitorYaw) * dist * 0.72;

    this.militaryMonitorCamera.aspect = cssMonW / cssMonH;
    this.militaryMonitorCamera.updateProjectionMatrix();
    this.militaryMonitorCamera.position.set(camX, camHeight, camZ);
    this.militaryMonitorCamera.lookAt(focusX, 2.5, focusZ);

    const prevShadowAuto = this.renderer.shadowMap.autoUpdate;
    const prevShadowNeeds = this.renderer.shadowMap.needsUpdate;
    const prevMbVis = this.militaryBase?.root ? this.militaryBase.root.visible : false;
    const ccDetailVisible =
      this.inCityConquest ||
      this.camera.position.z >= 46 ||
      this.playerPos.z >= 46 ||
      Math.hypot(this.camera.position.x, this.camera.position.z - 196) <= 156;
    try {
      this.cityConquest?.setZoneVisibility(this.inCityConquest, true, true);
      if (this.militaryBase?.root) this.militaryBase.root.visible = true;
      const maxLights = this.perfController.getProfile().lowPowerLights ? 4 : 6;
      this.pointLightManager.applyBeforeRender(this.militaryMonitorCamera.position, maxLights, true, this.militaryMonitorCamera);
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = false;
      this.renderer.setScissorTest(true);
      this.renderer.setScissor(0, 0, cssMonW, cssMonH);
      this.renderer.setViewport(0, 0, cssMonW, cssMonH);
      this.renderer.render(this.scene, this.militaryMonitorCamera);

      const dpr = this.renderer.getPixelRatio();
      const srcW = Math.min(dom.width, Math.max(1, Math.round(cssMonW * dpr)));
      const srcH = Math.min(dom.height, Math.max(1, Math.round(cssMonH * dpr)));
      const srcY = Math.max(0, dom.height - srcH);
      ctx2d.drawImage(dom, 0, srcY, srcW, srcH, 0, 0, monCanvas.width, monCanvas.height);

      // Draw crisp tactical surveillance reticle overlay
      const cx = monCanvas.width * 0.5;
      const cy = monCanvas.height * 0.5;
      ctx2d.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx2d.lineWidth = 2;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx2d.moveTo(cx - 28, cy);
      ctx2d.lineTo(cx - 8, cy);
      ctx2d.moveTo(cx + 8, cy);
      ctx2d.lineTo(cx + 28, cy);
      ctx2d.moveTo(cx, cy - 28);
      ctx2d.lineTo(cx, cy - 8);
      ctx2d.moveTo(cx, cy + 8);
      ctx2d.lineTo(cx, cy + 28);
      ctx2d.stroke();
    } finally {
      this.renderer.shadowMap.autoUpdate = prevShadowAuto;
      this.renderer.shadowMap.needsUpdate = prevShadowNeeds;
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, fullW, fullH);
      if (this.militaryBase?.root) this.militaryBase.root.visible = prevMbVis;
      this.cityConquest?.setZoneVisibility(
        this.inCityConquest && !this.inGojoVoidDomain,
        true,
        ccDetailVisible,
      );
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.perfListeners.clear();
    this.renderer.shadowMap.autoUpdate = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    dom.style.cursor = '';
    if (document.pointerLockElement === dom) {
      document.exitPointerLock();
    }

    this.audio.stopBossRoar();
    this.audio.stopBossTransformationAudio();
    this.audio.stopFoundingBattleMusic();
    this.audio.stopAllDarknessVoices(0.05);
    this.audio.stopSecondBossMusic(true);
    this.audio.stopAstralTitanMusic(true);
    this.audio.stopGojoUnlimitedVoidSound();
    this.city.dispose();
    this.buildings.dispose();
    this.playerHouses.dispose();
    this.bossArena.dispose();
    this.secondBossGate.dispose();
    this.firstGuardian.dispose();
    this.darknessKing.dispose();
    this.sasukeBoss.dispose();
    this.elementalBoss.dispose();
    this.gojoBoss.dispose();
    this.astralTitan.dispose();
    this.astralPortalArena.dispose();
    this.astralEyeTex.dispose();
    this.ragnaBoss.dispose();
    this.ragnaArena.dispose();
    this.muzanGuard.dispose();
    this.muzanTunnelArena.dispose();
    this.kPlusGateArena.dispose();
    this.itachiBoss.dispose();
    this.itachiArena.dispose();
    this.gojoVoidArena.dispose();
    this.tojiInvasion.dispose();
    this.giantInvasion.dispose();
    this.shadows.dispose();
    this.customMap.dispose();
    this.war.dispose();
    this.defense.dispose();
    this.militaryBase.dispose();
    this.cityConquest.dispose();
    this.citadel.exitFloorToLobby(this.physics, this.shadows, false);
    this.randomGates.dispose();
    this.npcs.dispose();
    this.starterChest.dispose();
    this.arsenalChest.dispose();
    window.clearTimeout(this.preBossModalTimer);
    this.preBossChest.dispose();
    this.trainingDummy.dispose();
    this.combatVfx.dispose();
    this.introDirector.dispose();
    this.brazierGeos.forEach((g) => g.dispose());
    this.brazierMats.forEach((m) => m.dispose());
    this.character.dispose();
    this.atmosphere.dispose();
    this.materials.dispose();
    this.equipMaterials.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.envNightRT.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
