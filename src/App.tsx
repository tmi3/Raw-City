import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ghost, Sparkles, Sword, X } from 'lucide-react';
import { BossRewardModal } from './components/BossRewardModal';
import { CitadelElevatorModal } from './components/CitadelElevatorModal';
import { CitadelPuzzleModal } from './components/CitadelPuzzleModal';
import { CityConquestCommandModal } from './components/CityConquestCommandModal';
import { CityAdminTab, CityConquestEconomyModal } from './components/CityConquestEconomyModal';
import { CityManagementModal } from './components/CityManagementModal';
import { CityMapModal } from './components/CityMapModal';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { DeveloperStudioModal } from './components/DeveloperStudioModal';
import { FpsCounter } from './components/FpsCounter';
import { FridgeModal } from './components/FridgeModal';
import { type ItemCollectionNotice } from './components/GameHUD';
import { GateGuardModal } from './components/GateGuardModal';
import { IntroCinematicOverlay } from './components/IntroCinematicOverlay';
import { InventoryModal } from './components/InventoryModal';
import { MainMenu } from './components/MainMenu';
import { MilitaryBaseModalTab, MilitaryCommandModal } from './components/MilitaryCommandModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { OwnerAdminModal } from './components/OwnerAdminModal';
import { PlayerHomeModal } from './components/PlayerHomeModal';
import { PlayerRankModal } from './components/PlayerRankModal';
import { PlayingHudLayer } from './components/PlayingHudLayer';
import { PreBossGiftModal } from './components/PreBossGiftModal';
import { PrivateMapModal } from './components/PrivateMapModal';
import { RedeemCodesModal } from './components/RedeemCodesModal';
import { SettingsModal } from './components/SettingsModal';
import { ShadowEvolutionModal } from './components/ShadowEvolutionModal';
import { ShadowsModal } from './components/ShadowsModal';
import { ShopModal } from './components/ShopModal';
import { SoldierControlModal } from './components/SoldierControlModal';
import { TvCameraModal } from './components/TvCameraModal';
import { WarCommanderModal } from './components/WarCommanderModal';
import { AudioEngine } from './systems/audio';
import { IS_DEVELOPER_TEST_MODE } from './systems/devTestMode';
import {
  canUseFirestoreForIdentity,
  CloudSaveCoordinator,
  type CloudSyncStatus,
  type CloudUserIdentity,
  type CloudWriteKind,
  consumeGoogleRedirectResult,
  fetchGoogleOAuthServerConfig,
  fetchServerGoogleSession,
  formatGoogleAuthError,
  getPrivateMapSlotId,
  loadCloudSaveSlot,
  reconcileMainSaveOnSignIn,
  resetMainCloudSaveWithBackup,
  restoreMainSaveFromCloudBackup,
  signInWithGoogleCloud,
  signOutFromGoogleCloud,
  subscribeToCloudAuth,
  subscribeToMainCloudSave,
  syncCloudProfileSettings,
  writeCloudSaveSlot,
} from './systems/cloudSave';
import {
  loadRemotePrivateProgress,
  loginGoogleOwner,
  saveRemotePrivateProgress,
} from './systems/collabApi';
import {
  fetchFirestoreRedeemedCodeIds,
  fetchServerRedeemHistory,
  normalizeClientRedeemCode,
  submitRedeemCode,
} from './systems/redeemApi';
import { auth, isFirebaseConfigured, isOfflineError, isQuotaExceededError } from './systems/firebase';
import {
  getVerifiedOwnerFirebaseIdToken,
  isVerifiedActiveOwnerIdentity,
  OWNER_EMAIL,
  syncOwnerAdminDocInFirestore,
} from './systems/ownerAccount';
import {
  applyRedeemRewardToSaveData,
  archiveLocalBackupSave,
  chooseSafestSave,
  clearActiveSessionIfBelongsToUid,
  clearSaveData,
  computeSaveProgressScore,
  createFreshSave,
  getOrCreateStableLocalPlayerId,
  hasRealProgress,
  hasSeenIntro,
  isForeignFirebaseUid,
  isGuestOrUnclaimedPlayerId,
  isUntouchedDefaultSave,
  loadBackupSaveForUid,
  loadLocalBackupSave,
  loadPrivateSaveData,
  loadSaveData,
  loadSaveDataForUid,
  loadSaveFromIndexedDbForUid,
  loadSettings,
  markIntroSeen,
  normalizePrivateSave,
  normalizeRedeemState,
  normalizeSettings,
  parseAndMigrateSaveBackup,
  persistPrivateSaveData,
  persistSaveData,
  saveSettings,
  serializeSaveBackup,
} from './systems/storage';
import type { CollabSessionInfo, CustomMapData, PrivateMapEntrySession } from './types/collab';
import {
  BossVictoryRewards,
  CityCameraChannelId,
  FloatingDamageEvent,
  GameItem,
  GameSettings,
  HouseId,
  HudSnapshot,
  LandmarkInfo,
  NpcDialogueData,
  RedeemCodeHistoryEntry,
  SaveData,
  ShopType,
  TEMPORARY_ALL_PLAYERS_LEVEL_35,
} from './types/game';
import { BuildingMapMarker } from './world/buildings';
import { LANDMARKS } from './world/cityData';
import { RawCityEngine } from './world/engine';
import { getHouseSpec } from './world/houses';
import {
  INTRO_SCENE_META,
  INTRO_TOTAL_DURATION,
  IntroOverlaySnapshot,
} from './world/introCinematic';
import {
  getAllCatalogItems,
  getEffectiveSwordDamage,
  RAGNA_TOKEN_ID,
  syncOwnerCatalogInventory,
  syncShopCatalogInventory,
} from './world/items';
import {
  buildPlayerRankHudSnapshot,
  createDefaultPlayerRankState,
} from './world/playerRank';

const INITIAL_HUD: HudSnapshot = {
  districtName: 'باب السلام وساحة الياسمين',
  districtArabic: 'الحي الدمشقي التاريخي وساحة التدريب',
  nearbyLandmark: LANDMARKS[0],
  discoveredCount: 1,
  totalLandmarks: LANDMARKS.length,
  discoveredIds: ['sahat-al-yasmin'],
  movementState: 'idle',
  stamina: 1,
  hp: 100,
  maxHp: 100,
  energy: 100,
  maxEnergy: 100,
  coins: 120,
  shadowShards: 0,
  xp: 0,
  level: TEMPORARY_ALL_PLAYERS_LEVEL_35 ? 35 : 1,
  xpToNextLevel: TEMPORARY_ALL_PLAYERS_LEVEL_35 ? 35 * 250 : 250,
  playerX: 0,
  playerY: 0.1,
  playerZ: 16,
  headingDeg: 180,
  fps: 60,
  isPointerLocked: false,
  nearStarterChest: false,
  starterChestOpened: false,
  starterChestClaimed: false,
  nearArsenalChest: false,
  arsenalChestClaimed: false,
  nearPreBossChest: false,
  preBossChestOpened: false,
  preBossChestClaimed: false,
  preBossChestLabelScreen: null,
  nearTrainingDummy: false,
  insideBuildingName: null,
  inBossArena: false,
  bossGateEntering: false,
  towerBeaconScreen: null,
  secondBossBeaconScreen: null,
  astralBeaconScreen: null,
  secondBossGateEntering: false,
  inSecondBossWorld: false,
  inRandomGateWorld: false,
  inAstralDimension: false,
  inRagnaArena: false,
  ragnaAmbushActive: false,
  ragnaBeaconScreen: null,
  inMuzanTunnel: false,
  inKPlusGateArena: false,
  muzanTunnelDoorUnlocked: false,
  muzanRespawnRemainingSec: 0,
  muzanTunnelBeaconScreen: null,
  coinsBoost2xRemainingSec: 0,
  xpBoost2xRemainingSec: 0,
  inCityConquest: false,
  cityConquestBeaconScreen: null,
  cityConquest: null,
  militaryBaseBeaconScreen: null,
  militaryBase: null,
  astralPortalTransition: null,
  boss: null,
  activePrompt: null,
  speechBubbles: [],
  npcHealthBars: [],
  inventory: [],
  equipped: {
    hoodieId: null,
    shirtId: null,
    pantsId: null,
    shoesId: null,
    swordId: null,
    crownId: null,
  },
  isAttacking: false,
  isDodging: false,
  comboStep: 0,
  abilityCooldownRemaining: 0,
  abilityCooldownTotal: 0,
  activeAbility: null,
  isGuardianHoodieEquipped: false,
  hoodieAbilityId: null,
  hoodieAbilityNameAr: null,
  hoodieAbilityCooldownRemaining: 0,
  hoodieAbilityCooldownTotal: 30,
  isGuardianAnimeComboActive: false,
  isGuardianThunderActive: false,
  animeComboStage: 'idle',
  animeComboStrikeCount: 0,
  impactFrame: null,
  firstGuardianDefeated: false,
  completedMissionIds: [],
  shadows: [],
  summonedShadowIds: [],
  equippedShadowId: null,
  nearShadowRemnant: null,
  shadowRemnantMarkers: [],
  shadowFeedback: null,
  foundingExtraction: null,
  activeCombatShadow: null,
  rescueState: null,
  inBossGateCinematic: false,
  kingdomDefense: null,
  infiniteCoins: true,
  isOwnerAccount: false,
  ownerGodMode: false,
  ownedHouses: [],
  activeHomeId: 'default',
  masterGateGuardShadowIds: [null, null],
  isSitting: false,
  sittingFloor: null,
  activeTvCameraId: 'master-gate',
  rawCityLife: null,
  gojoBeaconScreen: null,
  playerInfinity: null,
  unlimitedVoidOverlay: null,
  luckBoost2xRemainingSec: 0,
  powerBoost50RemainingSec: 0,
  damageBoost25RemainingSec: 0,
  lifelongCoinBonusPct: 0,
  temporaryInfinityRemainingSec: 0,
  temporaryGojoOutfitRemainingSec: 0,
  redeemedCodes: [],
  inItachiArena: false,
  itachiPortalUnlocked: false,
  itachiClearCount: 0,
  itachiBeaconScreen: null,
  playerRank: buildPlayerRankHudSnapshot(createDefaultPlayerRankState(), {
    shadows: [],
    bestSwordPower: 0,
    bestSwordNameAr: null,
    playerPower: 165,
    unlockedAchievementsCount: 0,
  }),
};

type ActiveWorldSession =
  | { kind: 'offline' }
  | { kind: 'private_map'; entry: PrivateMapEntrySession }
  | { kind: 'dev_test'; draft: CustomMapData };

const INITIAL_INTRO_SNAPSHOT: IntroOverlaySnapshot = {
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
  fadeOpacity: 1,
  flashOpacity: 0,
  flashColor: '#e0f7ff',
  titleRevealProgress: 0,
  animeSpeedLines: false,
  audioSuspended: true,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RawCityEngine | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);

  const [screen, setScreen] = useState<'intro' | 'menu' | 'playing'>(() =>
    hasSeenIntro() ? 'menu' : 'intro',
  );
  const [introSnapshot, setIntroSnapshot] = useState<IntroOverlaySnapshot>(() => ({
    ...INITIAL_INTRO_SNAPSHOT,
    active: !hasSeenIntro(),
  }));
  const [introMuted, setIntroMuted] = useState(false);
  const introElapsedRef = useRef(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPrivateMapModal, setShowPrivateMapModal] = useState(false);
  const [showDeveloperStudio, setShowDeveloperStudio] = useState(false);
  const [showOwnerAdmin, setShowOwnerAdmin] = useState(false);
  const [collabSession, setCollabSession] = useState<CollabSessionInfo | null>(null);
  const [activeWorldSession, setActiveWorldSession] = useState<ActiveWorldSession>({
    kind: 'offline',
  });
  const [showMap, setShowMap] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showDailyMissions, setShowDailyMissions] = useState(false);
  const [showShadows, setShowShadows] = useState(false);
  const [showPlayerRank, setShowPlayerRank] = useState(false);
  const [activeShop, setActiveShop] = useState<{
    shopType: ShopType;
    npcNameAr: string;
    buildingNameAr: string;
  } | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<NpcDialogueData | null>(null);
  const [showHomeModal, setShowHomeModal] = useState(false);
  const [showFridgeModal, setShowFridgeModal] = useState(false);
  const [showTvModal, setShowTvModal] = useState(false);
  const [showGateGuardModal, setShowGateGuardModal] = useState(false);
  const [showShadowEvolution, setShowShadowEvolution] = useState(false);
  const [showWarCommander, setShowWarCommander] = useState(false);
  const [showCityConquestCommand, setShowCityConquestCommand] = useState(false);
  const [showCityConquestEconomy, setShowCityConquestEconomy] = useState(false);
  const [cityAdminInitialTab, setCityAdminInitialTab] = useState<CityAdminTab>('economy');
  const [showCityManagement, setShowCityManagement] = useState(false);
  const [showMilitaryBase, setShowMilitaryBase] = useState(false);
  const [militaryBaseInitialTab, setMilitaryBaseInitialTab] = useState<MilitaryBaseModalTab>('command');
  const [showSoldierControl, setShowSoldierControl] = useState(false);
  const [showPreBossGift, setShowPreBossGift] = useState(false);
  const [showRagnaTokenModal, setShowRagnaTokenModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showCitadelElevator, setShowCitadelElevator] = useState(false);
  const [citadelPuzzleFloor, setCitadelPuzzleFloor] = useState<number | null>(null);
  const [accountRedeemedCodes, setAccountRedeemedCodes] = useState<string[]>([]);
  const [accountRedeemHistory, setAccountRedeemHistory] = useState<RedeemCodeHistoryEntry[]>([]);
  const [bossRewards, setBossRewards] = useState<BossVictoryRewards | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [existingSave, setExistingSave] = useState<SaveData | null>(() => loadSaveData());
  const [stableLocalPlayerId] = useState<string>(() => getOrCreateStableLocalPlayerId());
  const [serverOAuthConfigured, setServerOAuthConfigured] = useState(false);
  const isCloudAuthAvailable = isFirebaseConfigured || serverOAuthConfigured;
  const isCloudAuthAvailableRef = useRef<boolean>(isCloudAuthAvailable);
  isCloudAuthAvailableRef.current = isCloudAuthAvailable;
  const serverOAuthSessionActiveRef = useRef<boolean>(false);
  const [cloudUser, setCloudUser] = useState<CloudUserIdentity | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(() =>
    isFirebaseConfigured ? 'signed_out' : 'unconfigured',
  );
  const [cloudAuthBusy, setCloudAuthBusy] = useState(false);
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const [cloudAuthSuccess, setCloudAuthSuccess] = useState<string | null>(null);
  const [hasLocalBackup, setHasLocalBackup] = useState<boolean>(() =>
    Boolean(loadLocalBackupSave()),
  );
  const [hasCloudBackup, setHasCloudBackup] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  const hudListenersRef = useRef<Set<(snap: HudSnapshot) => void>>(new Set());
  const subscribeHud = useCallback((cb: (snap: HudSnapshot) => void) => {
    hudListenersRef.current.add(cb);
    return () => {
      hudListenersRef.current.delete(cb);
    };
  }, []);

  const anyModalOpen = Boolean(
    isPaused ||
      showSettings ||
      showPrivateMapModal ||
      showDeveloperStudio ||
      showOwnerAdmin ||
      showMap ||
      showInventory ||
      showDailyMissions ||
      showShadows ||
      showPlayerRank ||
      activeShop ||
      activeDialogue ||
      showHomeModal ||
      showFridgeModal ||
      showTvModal ||
      showGateGuardModal ||
      showShadowEvolution ||
      showWarCommander ||
      showCityConquestCommand ||
      showCityConquestEconomy ||
      showCityManagement ||
      showMilitaryBase ||
      showSoldierControl ||
      showPreBossGift ||
      showRagnaTokenModal ||
      showRedeemModal ||
      showCitadelElevator ||
      citadelPuzzleFloor !== null ||
      bossRewards,
  );
  const anyModalOpenRef = useRef(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;

  useEffect(() => {
    if (anyModalOpen || screen !== 'playing') {
      setHud(hudRef.current);
    }
  }, [anyModalOpen, screen]);

  const [discoveredToast, setDiscoveredToast] = useState<LandmarkInfo | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [gateNotice, setGateNotice] = useState<{ id: number; message: string } | null>(null);
  const [collectedNotice, setCollectedNotice] = useState<ItemCollectionNotice | null>(null);
  const [floatingDamages, setFloatingDamages] = useState<FloatingDamageEvent[]>([]);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const cloudCoordinatorRef = useRef<CloudSaveCoordinator | null>(null);
  const unsubscribeMainDocRef = useRef<(() => void) | null>(null);
  const attachMainSubRef = useRef<((uid: string) => void) | null>(null);
  const settingsCloudSyncTimerRef = useRef<number>(0);
  const cloudUserRef = useRef<CloudUserIdentity | null>(null);
  cloudUserRef.current = cloudUser;
  const existingSaveRef = useRef<SaveData | null>(existingSave);
  existingSaveRef.current = existingSave;
  const needsInitialReconcileUidRef = useRef<string | null>(null);
  const reconcileRetryTimerRef = useRef<number>(0);
  const reconcileRetryCountRef = useRef<number>(0);
  const explicitGoogleAuthPendingRef = useRef<boolean>(false);
  const handleIdentityTransitionRef = useRef<((identity: CloudUserIdentity | null) => void) | null>(
    null,
  );
  const privateCloudRevRef = useRef<Record<string, { exists: boolean; rev: number }>>({});

  const toastTimerRef = useRef<number>(0);
  const saveFeedbackTimerRef = useRef<number>(0);
  const gateNoticeTimerRef = useRef<number>(0);
  const gateNoticeSeqRef = useRef<number>(1);
  const collectTimerRef = useRef<number>(0);
  const floatingTimersRef = useRef<Set<number>>(new Set());
  const isShowingCollectRef = useRef<boolean>(false);
  const collectQueueRef = useRef<ItemCollectionNotice[]>([]);
  const collectSeqRef = useRef<number>(1);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const showMapRef = useRef(showMap);
  showMapRef.current = showMap;
  const showInventoryRef = useRef(showInventory);
  showInventoryRef.current = showInventory;
  const showShadowsRef = useRef(showShadows);
  showShadowsRef.current = showShadows;
  const activeWorldSessionRef = useRef<ActiveWorldSession>(activeWorldSession);
  activeWorldSessionRef.current = activeWorldSession;
  const activePlayerId = cloudUser?.uid ?? stableLocalPlayerId;
  const isVerifiedOwner = useMemo(
    () => isVerifiedActiveOwnerIdentity(cloudUser),
    [cloudUser],
  );
  const isVerifiedOwnerRef = useRef(isVerifiedOwner);
  isVerifiedOwnerRef.current = isVerifiedOwner;
  const collabSessionRef = useRef(collabSession);
  collabSessionRef.current = collabSession;
  const syncedCatalogCount = useMemo(() => getAllCatalogItems().length, []);

  const handleGoogleOwnerCollabLogin = useCallback(async (): Promise<CollabSessionInfo | null> => {
    const idToken = await getVerifiedOwnerFirebaseIdToken();
    if (idToken) {
      const sessionRes = await loginGoogleOwner(idToken);
      setCollabSession(sessionRes);
      return sessionRes;
    }
    if (isVerifiedActiveOwnerIdentity(cloudUserRef.current)) {
      const sessionRes = await loginGoogleOwner();
      setCollabSession(sessionRes);
      return sessionRes;
    }
    return null;
  }, []);

  // Detect touch/mobile environment automatically
  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const touchCap = navigator.maxTouchPoints > 0 && window.innerWidth < 1024;
      setIsTouchDevice(coarse || touchCap);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const isMobileControls =
    settings.controlMode === 'mobile' ||
    (settings.controlMode === 'auto' && isTouchDevice);

  const showSaveToast = useCallback((message: string) => {
    setSaveFeedback(message);
    window.clearTimeout(saveFeedbackTimerRef.current);
    saveFeedbackTimerRef.current = window.setTimeout(() => {
      setSaveFeedback(null);
    }, 2600);
  }, []);

  const showGateNotice = useCallback((message: string) => {
    setGateNotice({ id: gateNoticeSeqRef.current++, message });
    window.clearTimeout(gateNoticeTimerRef.current);
    gateNoticeTimerRef.current = window.setTimeout(() => {
      setGateNotice(null);
    }, 3000);
  }, []);

  const showNextCollection = useCallback(() => {
    const next = collectQueueRef.current.shift() ?? null;
    setCollectedNotice(next);
    if (next) {
      isShowingCollectRef.current = true;
      window.clearTimeout(collectTimerRef.current);
      collectTimerRef.current = window.setTimeout(() => {
        showNextCollection();
      }, 2200);
    } else {
      isShowingCollectRef.current = false;
    }
  }, []);

  const enqueueCollectionNotice = useCallback(
    (item: GameItem, countAdded: number) => {
      collectQueueRef.current.push({
        id: collectSeqRef.current++,
        item: { ...item },
        countAdded,
      });
      if (!isShowingCollectRef.current) {
        showNextCollection();
      }
    },
    [showNextCollection],
  );

  const applySyncedSettings = useCallback((nextRaw: GameSettings | null | undefined) => {
    if (!nextRaw) return;
    const normalized = normalizeSettings(nextRaw);
    settingsRef.current = normalized;
    setSettings(normalized);
    saveSettings(normalized);
    engineRef.current?.updateSettings(normalized);
    audioRef.current?.setVolumes(normalized.masterVolume, normalized.ambientVolume);
  }, []);

  const persistActiveWorldData = useCallback(
    (
      data: SaveData,
      options?: {
        immediateCloud?: boolean;
        writeKind?: CloudWriteKind;
        allowOverwriteWithDefault?: boolean;
      },
    ): boolean => {
      if (IS_DEVELOPER_TEST_MODE) {
        // Temporary Developer Test Mode never modifies or overwrites real local/cloud saves
        return false;
      }
      const world = activeWorldSessionRef.current;
      const user = cloudUserRef.current;
      const { pendingCloudSync: prevPending, ...cleanData } = data;
      const stamped: SaveData = {
        ...cleanData,
        settings: cleanData.settings ? normalizeSettings(cleanData.settings) : settingsRef.current,
        playerId: user?.uid ?? cleanData.playerId ?? stableLocalPlayerId,
        saveRevision:
          Math.max(
            cleanData.saveRevision ?? 0,
            cloudCoordinatorRef.current?.getRevision() ?? 0,
          ) || undefined,
        ...(world.kind === 'offline' && (user || prevPending)
          ? { pendingCloudSync: true }
          : {}),
      };

      if (world.kind === 'offline') {
        const wrote = persistSaveData(stamped, {
          allowOverwriteWithDefault: options?.allowOverwriteWithDefault,
        });
        if (!wrote) {
          // Anti-default-overwrite guard protected existing progress
          return false;
        }
        setExistingSave(stamped);
        if (loadBackupSaveForUid(user?.uid) || loadLocalBackupSave()) {
          setHasLocalBackup(true);
        }
        if (
          user &&
          user.emailVerified &&
          (user.authSource === 'server_oauth' || isFirebaseConfigured) &&
          needsInitialReconcileUidRef.current !== user.uid
        ) {
          cloudCoordinatorRef.current?.scheduleSave(
            stamped,
            options?.writeKind ?? 'autosave',
            Boolean(options?.immediateCloud),
          );
        }
        return true;
      }

      if (world.kind === 'private_map') {
        const wrote = persistPrivateSaveData(
          world.entry.mapData.mapId,
          world.entry.playerKey,
          stamped,
          { allowOverwriteWithDefault: options?.allowOverwriteWithDefault },
        );
        if (!wrote) return false;
        void saveRemotePrivateProgress(world.entry.visitorToken, stamped).catch(() => {});
        if (canUseFirestoreForIdentity(user) && user) {
          const slotId = getPrivateMapSlotId(world.entry.mapData.mapId);
          const meta = privateCloudRevRef.current[slotId];
          void writeCloudSaveSlot(user, stamped, {
            slotId,
            writeKind: options?.writeKind ?? 'autosave',
            knownExists: meta?.exists,
            knownRevision: meta?.rev,
          })
            .then((res) => {
              privateCloudRevRef.current[slotId] = { exists: true, rev: res.revision };
            })
            .catch((err) => {
              if (isQuotaExceededError(err)) {
                setCloudStatus('quota_exceeded');
              } else if (isOfflineError(err)) {
                setCloudStatus('offline');
              } else {
                setCloudStatus('error');
              }
            });
        }
        return true;
      }
      // dev_test mode never overwrites single-player or private map saves
      return false;
    },
    [stableLocalPlayerId],
  );

  const preserveAnonymousGuestSaveBeforeLinkSwitch = useCallback(
    (previousAnonymousUid: string) => {
      const active =
        !IS_DEVELOPER_TEST_MODE &&
        screenRef.current === 'playing' &&
        activeWorldSessionRef.current.kind === 'offline' &&
        engineRef.current
          ? engineRef.current.exportSaveData()
          : existingSaveRef.current ?? loadSaveDataForUid(previousAnonymousUid) ?? loadSaveData();
      if (!active || active.playerId !== previousAnonymousUid || !hasRealProgress(active)) {
        return;
      }
      archiveLocalBackupSave(active);
      const guestMigrated: SaveData = {
        ...active,
        playerId: stableLocalPlayerId,
        lastSavedAt: Date.now(),
      };
      persistSaveData(guestMigrated, { skipBackupArchive: false });
      setExistingSave(guestMigrated);
    },
    [stableLocalPlayerId],
  );

  const resolveLocalSaveCandidateForIdentity = useCallback((identity: CloudUserIdentity): SaveData | null => {
    if (
      !IS_DEVELOPER_TEST_MODE &&
      screenRef.current === 'playing' &&
      activeWorldSessionRef.current.kind === 'offline' &&
      engineRef.current
    ) {
      const liveSave = engineRef.current.exportSaveData();
      if (!isForeignFirebaseUid(liveSave.playerId, identity.uid)) {
        return liveSave;
      }
      // Preserve previous Firebase user's active in-memory save into their own UID slot before switching
      if (hasRealProgress(liveSave)) {
        persistSaveData(liveSave, { skipBackupArchive: false });
      }
    }

    const uidSave = loadSaveDataForUid(identity.uid);
    const current = existingSaveRef.current ?? loadSaveData();
    const matchingCurrent =
      current && (current.playerId === identity.uid || isGuestOrUnclaimedPlayerId(current.playerId))
        ? current
        : null;

    if (uidSave && matchingCurrent) {
      return chooseSafestSave(matchingCurrent, uidSave)?.chosen ?? uidSave;
    }
    return uidSave ?? matchingCurrent;
  }, []);

  const runInitialReconcileForIdentity = useCallback(
    async (
      identity: CloudUserIdentity,
      coordinator: CloudSaveCoordinator,
      isCancelled: () => boolean,
      explicitLocal?: SaveData | null,
    ): Promise<{ synced: boolean; liveOwner: boolean }> => {
      const liveOwner = isVerifiedActiveOwnerIdentity(identity);
      engineRef.current?.setOwnerPrivileges(liveOwner);

      let localCandidate =
        explicitLocal && !isForeignFirebaseUid(explicitLocal.playerId, identity.uid)
          ? explicitLocal
          : resolveLocalSaveCandidateForIdentity(identity);

      if (!localCandidate || !hasRealProgress(localCandidate)) {
        const idbForUid = await loadSaveFromIndexedDbForUid(identity.uid);
        if (idbForUid && !isForeignFirebaseUid(idbForUid.playerId, identity.uid)) {
          const picked = chooseSafestSave(localCandidate, idbForUid);
          localCandidate = picked?.chosen ?? idbForUid;
        }
      }

      const previousUidInMemory = existingSaveRef.current?.playerId;
      const accountSwitched = isForeignFirebaseUid(previousUidInMemory, identity.uid);

      setCloudStatus('syncing');
      try {
        const result = await reconcileMainSaveOnSignIn(
          identity,
          localCandidate,
          settingsRef.current,
        );
        if (isCancelled() || cloudUserRef.current?.uid !== identity.uid) {
          return { synced: false, liveOwner };
        }
        needsInitialReconcileUidRef.current = null;
        reconcileRetryCountRef.current = 0;
        window.clearTimeout(reconcileRetryTimerRef.current);
        coordinator.setSession(
          identity,
          result.mainExistsInCloud,
          result.revision,
          result.save,
          result.hasCloudBackup,
        );
        setHasCloudBackup(result.hasCloudBackup);
        setHasLocalBackup(Boolean(loadBackupSaveForUid(identity.uid)));
        setCloudStatus('synced');

        if (result.settings) {
          applySyncedSettings(result.settings);
        }

        if (result.save) {
          setExistingSave(result.save);
          if (
            screenRef.current === 'playing' &&
            activeWorldSessionRef.current.kind === 'offline' &&
            engineRef.current
          ) {
            const liveSave = !IS_DEVELOPER_TEST_MODE
              ? engineRef.current.exportSaveData()
              : (existingSaveRef.current ?? createFreshSave());
            const liveLacksRealProgress = !hasRealProgress(liveSave);
            const resolvedIsRicher =
              hasRealProgress(result.save) &&
              (liveLacksRealProgress ||
                computeSaveProgressScore(result.save) > computeSaveProgressScore(liveSave) + 1);
            if (result.source === 'remote' || accountSwitched || resolvedIsRicher) {
              engineRef.current.loadSave(result.save);
            }
          }
        } else {
          // Brand-new account with neither cloud nor UID-matching local save: never expose another UID's save
          if (accountSwitched || isForeignFirebaseUid(existingSaveRef.current?.playerId, identity.uid)) {
            setExistingSave(null);
            if (
              screenRef.current === 'playing' &&
              activeWorldSessionRef.current.kind === 'offline' &&
              engineRef.current
            ) {
              const baseFresh = createFreshSave();
              const grantLevel35 =
                !IS_DEVELOPER_TEST_MODE && (TEMPORARY_ALL_PLAYERS_LEVEL_35 || liveOwner);
              const freshForUid: SaveData = {
                ...baseFresh,
                level: grantLevel35 ? Math.max(35, baseFresh.level ?? 1) : baseFresh.level,
                inventory: liveOwner
                  ? syncOwnerCatalogInventory(baseFresh.inventory).inventory
                  : syncShopCatalogInventory(baseFresh.inventory).inventory,
                playerId: identity.uid,
              };
              engineRef.current.loadSave(freshForUid);
            }
          }
        }

        if (screenRef.current === 'playing' && engineRef.current) {
          engineRef.current.setOwnerPrivileges(liveOwner);
          engineRef.current.setDeveloperPrivileges(
            Boolean(collabSessionRef.current) ||
              activeWorldSessionRef.current.kind === 'dev_test',
          );
        }
        if (result.messageAr) {
          setCloudAuthError(null);
          if (explicitGoogleAuthPendingRef.current) {
            explicitGoogleAuthPendingRef.current = false;
            const accountLabel =
              identity.googleVerifiedEmail || identity.email || identity.displayName;
            const fullSuccessMsg = `${result.messageAr} (${accountLabel})`;
            setCloudAuthSuccess(fullSuccessMsg);
            showSaveToast(fullSuccessMsg);
          } else {
            showSaveToast(result.messageAr);
          }
        }
        return { synced: true, liveOwner };
      } catch (err) {
        if (isCancelled() || cloudUserRef.current?.uid !== identity.uid) {
          return { synced: false, liveOwner };
        }
        needsInitialReconcileUidRef.current = identity.uid;
        coordinator.setSession(identity, undefined, localCandidate?.saveRevision ?? 0, localCandidate);
        if (localCandidate) {
          const syncedLocalCandidate = (() => {
            const syncRes = liveOwner
              ? syncOwnerCatalogInventory(localCandidate.inventory)
              : syncShopCatalogInventory(localCandidate.inventory);
            const nextLevel =
              !IS_DEVELOPER_TEST_MODE && (TEMPORARY_ALL_PLAYERS_LEVEL_35 || liveOwner)
                ? Math.max(35, localCandidate.level ?? 1)
                : localCandidate.level;
            return syncRes.changed || nextLevel !== localCandidate.level
              ? { ...localCandidate, level: nextLevel, inventory: syncRes.inventory }
              : localCandidate;
          })();
          setExistingSave(syncedLocalCandidate);
          if (
            accountSwitched &&
            screenRef.current === 'playing' &&
            activeWorldSessionRef.current.kind === 'offline' &&
            engineRef.current
          ) {
            engineRef.current.loadSave(syncedLocalCandidate);
          }
        } else if (isForeignFirebaseUid(existingSaveRef.current?.playerId, identity.uid)) {
          setExistingSave(null);
        }
        setHasLocalBackup(Boolean(loadBackupSaveForUid(identity.uid)));
        if (isQuotaExceededError(err)) {
          setCloudStatus('quota_exceeded');
          setCloudAuthError('تم بلوغ حد الحفظ السحابي اليومي — تم الحفاظ على تقدمك محلياً.');
          explicitGoogleAuthPendingRef.current = false;
          showSaveToast('تم بلوغ حد الحفظ السحابي اليومي — تم الحفاظ على تقدمك محلياً');
        } else if (isOfflineError(err)) {
          setCloudStatus('offline');
        } else {
          setCloudStatus('error');
          setCloudAuthError(
            'تم تسجيل الدخول بحساب Google، لكن تعذرت المزامنة مع السحابة حالياً — بياناتك محفوظة محلياً.',
          );
          explicitGoogleAuthPendingRef.current = false;
          showSaveToast('تعذر الاتصال بالحفظ السحابي حالياً — تقدمك محفوظ محلياً');
          const retryDelays = [5000, 10000, 20000, 40000];
          const attempt = reconcileRetryCountRef.current;
          if (
            attempt < retryDelays.length &&
            (typeof navigator === 'undefined' || navigator.onLine !== false)
          ) {
            reconcileRetryCountRef.current = attempt + 1;
            window.clearTimeout(reconcileRetryTimerRef.current);
            reconcileRetryTimerRef.current = window.setTimeout(() => {
              if (
                !isCancelled() &&
                cloudUserRef.current?.uid === identity.uid &&
                needsInitialReconcileUidRef.current === identity.uid
              ) {
                void runInitialReconcileForIdentity(identity, coordinator, isCancelled).then(
                  ({ synced }) => {
                    if (synced) {
                      attachMainSubRef.current?.(identity.uid);
                    }
                  },
                );
              }
            }, retryDelays[attempt]);
          }
        }
        return { synced: false, liveOwner };
      }
    },
    [applySyncedSettings, resolveLocalSaveCandidateForIdentity, showSaveToast],
  );

  // Initialize CloudSaveCoordinator + Firebase Auth subscription + IndexedDB recovery
  useEffect(() => {
    const coordinator = new CloudSaveCoordinator({
      onStateChange: (status) => {
        setCloudStatus(status);
      },
      onBackupStateChange: (hasBackup) => {
        setHasCloudBackup(hasBackup);
      },
      onSaveStamped: (stamped, origin) => {
        setExistingSave(stamped);
        if (origin === 'pulled_remote') {
          if (stamped.settings) {
            applySyncedSettings(stamped.settings);
          }
          if (
            screenRef.current === 'playing' &&
            activeWorldSessionRef.current.kind === 'offline' &&
            engineRef.current
          ) {
            engineRef.current.loadSave(stamped);
          }
        }
      },
    });
    cloudCoordinatorRef.current = coordinator;

    // Recover from IndexedDB if localStorage was wiped/corrupted while IndexedDB survived
    let cancelled = false;
    const attachMainSaveSubscription = (uid: string) => {
      if (cancelled || cloudUserRef.current?.uid !== uid) return;
      unsubscribeMainDocRef.current?.();
      unsubscribeMainDocRef.current = subscribeToMainCloudSave(uid, {
        onRemoteSave: (remoteSave, remoteRev) => {
          if (cancelled || cloudUserRef.current?.uid !== uid) return;
          if (needsInitialReconcileUidRef.current === uid) return;
          if (coordinator.hasPendingSave() || existingSaveRef.current?.pendingCloudSync) return;
          if (remoteRev <= coordinator.getRevision()) return;

          const currentLocal =
            !IS_DEVELOPER_TEST_MODE &&
            screenRef.current === 'playing' &&
            activeWorldSessionRef.current.kind === 'offline' &&
            engineRef.current
              ? engineRef.current.exportSaveData()
              : existingSaveRef.current;
          const safe = chooseSafestSave(currentLocal, remoteSave);
          if (!safe || safe.source !== 'remote') return;

          coordinator.updateKnownRevision(true, remoteRev, remoteSave);
          persistSaveData(remoteSave, { skipBackupArchive: true });
          setExistingSave(remoteSave);
          if (remoteSave.settings) {
            applySyncedSettings(remoteSave.settings);
          }
          if (
            screenRef.current === 'playing' &&
            activeWorldSessionRef.current.kind === 'offline' &&
            engineRef.current
          ) {
            engineRef.current.loadSave(remoteSave);
            showSaveToast('تم تحديث تقدمك وإعداداتك تلقائياً من السحابة');
          }
        },
        onError: (_err, kind) => {
          if (cancelled || cloudUserRef.current?.uid !== uid) return;
          setCloudStatus(kind);
          if (kind === 'quota_exceeded') {
            showSaveToast('تم بلوغ حد الحفظ السحابي اليومي — تم الحفاظ على تقدمك محلياً');
          } else if (kind === 'error') {
            showSaveToast('تعذر الاستماع لتحديثات الحفظ السحابي — بياناتك محفوظة محلياً');
          }
        },
      });
    };
    attachMainSubRef.current = attachMainSaveSubscription;

    void loadSaveFromIndexedDbForUid(cloudUserRef.current?.uid).then((idbSave) => {
      if (cancelled || !idbSave || !hasRealProgress(idbSave)) return;
      const activeUid = cloudUserRef.current?.uid;
      if (activeUid && isForeignFirebaseUid(idbSave.playerId, activeUid)) return;
      const current = existingSaveRef.current;
      if (!current || !hasRealProgress(current)) {
        persistSaveData(idbSave, { skipBackupArchive: false });
        setExistingSave(idbSave);
        setHasLocalBackup(Boolean(loadBackupSaveForUid(activeUid)));
        if (
          !IS_DEVELOPER_TEST_MODE &&
          screenRef.current === 'playing' &&
          activeWorldSessionRef.current.kind === 'offline' &&
          engineRef.current &&
          !hasRealProgress(engineRef.current.exportSaveData())
        ) {
          engineRef.current.loadSave(idbSave);
        }
      }
    });

    const handleOnline = () => {
      const user = cloudUserRef.current;
      if (
        !user ||
        !user.emailVerified ||
        (user.authSource !== 'server_oauth' && !isFirebaseConfigured)
      ) {
        return;
      }
      if (needsInitialReconcileUidRef.current === user.uid) {
        void runInitialReconcileForIdentity(user, coordinator, () => cancelled).then(
          ({ synced }) => {
            if (synced) {
              attachMainSaveSubscription(user.uid);
            }
          },
        );
        return;
      }
      if (!coordinator.hasPendingSave()) {
        const localForUid = loadSaveDataForUid(user.uid);
        if (localForUid?.pendingCloudSync) {
          coordinator.scheduleSave(localForUid, 'autosave', true);
          return;
        }
      }
      void coordinator.flushNow();
    };
    window.addEventListener('online', handleOnline);

    const handleIdentityTransition = (identity: CloudUserIdentity | null) => {
      if (cancelled) return;
      unsubscribeMainDocRef.current?.();
      unsubscribeMainDocRef.current = null;
      serverOAuthSessionActiveRef.current = identity?.authSource === 'server_oauth';
      setCloudUser(identity);
      cloudUserRef.current = identity;
      if (identity) {
        setCloudAuthError(null);
      }

      if (!identity) {
        needsInitialReconcileUidRef.current = null;
        reconcileRetryCountRef.current = 0;
        window.clearTimeout(reconcileRetryTimerRef.current);
        setHasCloudBackup(false);
        setShowOwnerAdmin(false);
        engineRef.current?.setOwnerPrivileges(false);
        setCollabSession((prev) => (prev?.user.role === 'OWNER' ? null : prev));
        coordinator.setSession(null, false, 0);
        if (!isCloudAuthAvailableRef.current) {
          setCloudStatus('unconfigured');
        }
        return;
      }

      const liveOwner = isVerifiedActiveOwnerIdentity(identity);
      engineRef.current?.setOwnerPrivileges(liveOwner);

      if (!identity.emailVerified) {
        needsInitialReconcileUidRef.current = null;
        explicitGoogleAuthPendingRef.current = false;
        setCloudAuthSuccess(null);
        setCloudStatus('error');
        const unverifiedMsg =
          'تم الدخول لكن البريد الإلكتروني غير موثّق في Google — فعّل تأكيد البريد لإتمام الربط والحفظ السحابي.';
        setCloudAuthError(unverifiedMsg);
        showSaveToast(unverifiedMsg);
        return;
      }

      if (liveOwner) {
        void handleGoogleOwnerCollabLogin().catch(() => {});
      }

      needsInitialReconcileUidRef.current = identity.uid;
      reconcileRetryCountRef.current = 0;
      window.clearTimeout(reconcileRetryTimerRef.current);
      void runInitialReconcileForIdentity(identity, coordinator, () => cancelled).then(
        ({ synced }) => {
          if (synced) {
            attachMainSaveSubscription(identity.uid);
          }
        },
      );
    };
    handleIdentityTransitionRef.current = handleIdentityTransition;

    void fetchGoogleOAuthServerConfig(true).then((cfg) => {
      if (cancelled || !cfg) return;
      if (cfg.configured) {
        setServerOAuthConfigured(true);
        if (!cloudUserRef.current) {
          setCloudStatus((prev) => (prev === 'unconfigured' ? 'signed_out' : prev));
        }
      }
    });

    void fetchServerGoogleSession().then((srv) => {
      if (cancelled || !srv.identity) return;
      setServerOAuthConfigured(true);
      if (cloudUserRef.current?.uid !== srv.identity.uid || cloudUserRef.current?.authSource !== 'server_oauth') {
        handleIdentityTransition(srv.identity);
      }
    });

    void consumeGoogleRedirectResult({
      onBeforeAccountSwitch: preserveAnonymousGuestSaveBeforeLinkSwitch,
    }).then((redirectRes) => {
      if (cancelled || !redirectRes.fromRedirect) return;
      if (redirectRes.error) {
        explicitGoogleAuthPendingRef.current = false;
        if (redirectRes.error.messageAr) {
          setCloudAuthError(redirectRes.error.messageAr);
          showSaveToast(redirectRes.error.messageAr);
        }
        return;
      }
      if (redirectRes.identity) {
        explicitGoogleAuthPendingRef.current = true;
        if (
          cloudUserRef.current?.uid === redirectRes.identity.uid &&
          needsInitialReconcileUidRef.current !== redirectRes.identity.uid
        ) {
          const accountLabel =
            redirectRes.identity.googleVerifiedEmail ||
            redirectRes.identity.email ||
            redirectRes.identity.displayName;
          const msg = `تم ربط حساب Google بنجاح (${accountLabel})`;
          setCloudAuthError(null);
          setCloudAuthSuccess(msg);
          showSaveToast(msg);
          explicitGoogleAuthPendingRef.current = false;
        }
      }
    });

    const unsubscribeAuth = subscribeToCloudAuth((fbIdentity) => {
      if (cancelled) return;
      if (serverOAuthSessionActiveRef.current || cloudUserRef.current?.authSource === 'server_oauth') {
        return;
      }
      handleIdentityTransition(fbIdentity);
    });

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.clearTimeout(settingsCloudSyncTimerRef.current);
      window.clearTimeout(reconcileRetryTimerRef.current);
      unsubscribeMainDocRef.current?.();
      unsubscribeMainDocRef.current = null;
      attachMainSubRef.current = null;
      handleIdentityTransitionRef.current = null;
      unsubscribeAuth();
      coordinator.dispose();
      cloudCoordinatorRef.current = null;
    };
  }, [
    applySyncedSettings,
    handleGoogleOwnerCollabLogin,
    preserveAnonymousGuestSaveBeforeLinkSwitch,
    runInitialReconcileForIdentity,
    showSaveToast,
  ]);

  // Sync per-account Redeem Code history when signed into Google (Server OAuth or Firebase)
  useEffect(() => {
    if (!cloudUser) {
      setAccountRedeemedCodes([]);
      setAccountRedeemHistory([]);
      return;
    }
    let cancelled = false;
    const syncRedeemHistory = async () => {
      const saveForUid =
        existingSaveRef.current && !isForeignFirebaseUid(existingSaveRef.current.playerId, cloudUser.uid)
          ? existingSaveRef.current
          : loadSaveDataForUid(cloudUser.uid);
      const localRedeem = normalizeRedeemState(saveForUid?.redeemState);
      const codeSet = new Set<string>(localRedeem.redeemedCodes);
      const historyMap = new Map<string, RedeemCodeHistoryEntry>();
      for (const h of localRedeem.redeemHistory ?? []) {
        const clean = normalizeClientRedeemCode(h.code);
        if (clean) historyMap.set(clean, { ...h, code: clean });
      }

      try {
        const fbUser = auth?.currentUser;
        if (cloudUser.authSource === 'server_oauth') {
          const serverRes = await fetchServerRedeemHistory();
          for (const c of serverRes.redeemedCodes) {
            const clean = normalizeClientRedeemCode(c);
            if (clean) codeSet.add(clean);
          }
          for (const h of serverRes.history) {
            const clean = normalizeClientRedeemCode(h.code);
            if (clean) historyMap.set(clean, { ...h, code: clean });
          }
        } else if (fbUser && fbUser.uid === cloudUser.uid) {
          const idToken = await fbUser.getIdToken();
          const serverRes = await fetchServerRedeemHistory(idToken);
          for (const c of serverRes.redeemedCodes) {
            const clean = normalizeClientRedeemCode(c);
            if (clean) codeSet.add(clean);
          }
          for (const h of serverRes.history) {
            const clean = normalizeClientRedeemCode(h.code);
            if (clean) historyMap.set(clean, { ...h, code: clean });
          }
        }
      } catch {
        // Keep local / Firestore records when server history request is unreachable
      }

      try {
        if (canUseFirestoreForIdentity(cloudUser)) {
          const fsCodes = await fetchFirestoreRedeemedCodeIds(cloudUser.uid);
          for (const c of fsCodes) {
            const clean = normalizeClientRedeemCode(c);
            if (clean) codeSet.add(clean);
          }
        }
      } catch {
        // Ignore Firestore read errors here
      }

      if (cancelled) return;
      setAccountRedeemedCodes(Array.from(codeSet));
      setAccountRedeemHistory(
        Array.from(historyMap.values()).sort((a, b) => (b.redeemedAt || 0) - (a.redeemedAt || 0)),
      );
    };
    void syncRedeemHistory();
    return () => {
      cancelled = true;
    };
  }, [cloudUser]);

  const performSave = useCallback(
    (silent = false, immediateCloud = !silent) => {
      if (!engineRef.current) return;
      const world = activeWorldSessionRef.current;
      const data = engineRef.current.exportSaveData();
      const savedLocally = persistActiveWorldData(data, {
        immediateCloud,
        writeKind: silent ? 'autosave' : 'manual',
      });
      if (silent) return;

      if (IS_DEVELOPER_TEST_MODE || world.kind === 'dev_test') {
        showSaveToast('وضع الاختبار لا يغيّر الحفظ الفعلي أو أرصدة اللاعبين');
        return;
      }
      if (world.kind === 'private_map') {
        showSaveToast(
          cloudUserRef.current?.emailVerified
            ? 'تم حفظ تقدمك في الخريطة الخاصة (محلي + سحابي)'
            : 'تم حفظ تقدمك المستقل في الخريطة الخاصة',
        );
        return;
      }
      if (!savedLocally) {
        showSaveToast('تقدمك الحالي محفوظ بالفعل');
        return;
      }

      const user = cloudUserRef.current;
      const coordinator = cloudCoordinatorRef.current;
      if (
        user &&
        user.emailVerified &&
        (user.authSource === 'server_oauth' || isFirebaseConfigured) &&
        coordinator
      ) {
        if (needsInitialReconcileUidRef.current === user.uid) {
          void runInitialReconcileForIdentity(user, coordinator, () => false, data).then(
            ({ synced }) => {
              if (synced) {
                attachMainSubRef.current?.(user.uid);
                showSaveToast('تم حفظ التقدم محلياً ومزامنته مع السحابة بنجاح');
              } else {
                showSaveToast('تم الحفظ محلياً · تعذر الاتصال بالسحابة حالياً');
              }
            },
          );
          return;
        }
        void coordinator.flushNow().then((res) => {
          if (res.outcome === 'pushed') {
            showSaveToast('تم حفظ التقدم محلياً ومزامنته مع السحابة بنجاح');
          } else if (res.outcome === 'noop') {
            showSaveToast('تم حفظ التقدم محلياً (متزامن مع السحابة)');
          } else if (res.outcome === 'pulled_remote') {
            if (res.save?.settings) {
              applySyncedSettings(res.save.settings);
            }
            if (
              res.save &&
              screenRef.current === 'playing' &&
              activeWorldSessionRef.current.kind === 'offline' &&
              engineRef.current
            ) {
              engineRef.current.loadSave(res.save);
            }
            showSaveToast('تمت استعادة أحدث تقدم من السحابة بنجاح');
          } else if (res.outcome === 'offline') {
            showSaveToast('تم الحفظ محلياً · ستتم المزامنة عند عودة الاتصال');
          } else if (res.outcome === 'quota_exceeded') {
            showSaveToast('تم الحفظ محلياً (تم بلوغ حد السحابة اليومي)');
          } else {
            showSaveToast('تم الحفظ محلياً · تعذر الاتصال بالسحابة حالياً');
          }
        });
        return;
      }

      showSaveToast('تم حفظ التقدم محلياً (سجّل الدخول بـ Google للحفظ الدائم)');
    },
    [applySyncedSettings, persistActiveWorldData, runInitialReconcileForIdentity, showSaveToast],
  );

  // Initialize Three.js WebGL Engine once in isolated mount container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const audio = new AudioEngine();
    audio.setVolumes(settings.masterVolume, settings.ambientVolume);
    audioRef.current = audio;

    const engine = new RawCityEngine(mount, settings, audio, {
      onHudUpdate: (snapshot) => {
        hudRef.current = snapshot;
        hudListenersRef.current.forEach((cb) => cb(snapshot));
        if (anyModalOpenRef.current || screenRef.current !== 'playing') {
          setHud(snapshot);
        }
      },
      onLandmarkDiscovered: (lm) => {
        setDiscoveredToast(lm);
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setDiscoveredToast(null);
        }, 4200);
        if (engineRef.current) {
          persistActiveWorldData(engineRef.current.exportSaveData(), {
            writeKind: 'autosave',
          });
        }
      },
      onChestOpened: () => {
        if (engineRef.current) {
          persistActiveWorldData(engineRef.current.exportSaveData(), {
            writeKind: 'autosave',
          });
        }
      },
      onChestClaimed: () => {
        if (engineRef.current) {
          persistActiveWorldData(engineRef.current.exportSaveData(), {
            immediateCloud: true,
            writeKind: 'autosave',
          });
        }
      },
      onOpenPreBossGift: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(true);
        engine.setMode('paused');
      },
      onItemCollected: (item, countAdded) => {
        enqueueCollectionNotice(item, countAdded);
      },
      onFloatingDamage: (ev) => {
        setFloatingDamages((prev) => [...prev.slice(-8), ev]);
        const timerId = window.setTimeout(() => {
          floatingTimersRef.current.delete(timerId);
          setFloatingDamages((prev) => prev.filter((item) => item.id !== ev.id));
        }, 950);
        floatingTimersRef.current.add(timerId);
      },
      onToast: (message) => {
        showSaveToast(message);
      },
      onGateAppeared: (messageAr) => {
        showGateNotice(messageAr);
      },
      onOpenShop: (shopType, npcNameAr, buildingNameAr) => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setActiveShop({ shopType, npcNameAr, buildingNameAr });
        engine.setMode('paused');
      },
      onOpenHomeMenu: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowShadowEvolution(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowHomeModal(true);
        engine.setMode('paused');
      },
      onOpenFridge: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowFridgeModal(true);
        engine.setMode('paused');
      },
      onOpenTvCameras: (initialCam?: CityCameraChannelId) => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowFridgeModal(false);
        setShowGateGuardModal(false);
        if (initialCam) {
          engine.setTvCameraChannel(initialCam);
        }
        setShowTvModal(true);
        engine.setMode('paused');
      },
      onOpenGateGuardSelect: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(true);
        engine.setMode('paused');
      },
      onOpenShadowEvolution: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowWarCommander(false);
        setShowShadowEvolution(true);
        engine.setMode('paused');
      },
      onOpenWarCommander: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowCityConquestCommand(false);
        setShowCityConquestEconomy(false);
        setShowWarCommander(true);
        engine.setMode('paused');
      },
      onOpenCityConquestCommand: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestEconomy(false);
        setShowCityConquestCommand(true);
        engine.setMode('paused');
      },
      onOpenCityConquestEconomy: (initialTab: CityAdminTab = 'economy') => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestCommand(false);
        setCityAdminInitialTab(initialTab);
        setShowCityConquestEconomy(true);
        setShowCityManagement(false);
        engine.setCityManagementDashboardOpen(false);
        engine.setMode('paused');
      },
      onOpenCityManagement: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestCommand(false);
        setShowCityConquestEconomy(false);
        setShowMilitaryBase(false);
        engine.setMilitaryBaseDashboardOpen(false);
        setShowCityManagement(true);
        engine.setCityManagementDashboardOpen(true);
        engine.setMode('paused');
      },
      onOpenMilitaryBase: (initialTab: MilitaryBaseModalTab = 'command') => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestCommand(false);
        setShowCityConquestEconomy(false);
        setShowCityManagement(false);
        engine.setCityManagementDashboardOpen(false);
        setShowSoldierControl(false);
        setMilitaryBaseInitialTab(initialTab);
        setShowMilitaryBase(true);
        engine.setMilitaryBaseDashboardOpen(true);
        engine.setMode('paused');
      },
      onOpenCitadelElevator: () => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestCommand(false);
        setShowCityConquestEconomy(false);
        setShowCityManagement(false);
        setShowMilitaryBase(false);
        setShowSoldierControl(false);
        setCitadelPuzzleFloor(null);
        setShowCitadelElevator(true);
        engine.setMode('paused');
      },
      onOpenCitadelPuzzle: (floor: number) => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowPreBossGift(false);
        setShowShadowEvolution(false);
        setShowWarCommander(false);
        setShowCityConquestCommand(false);
        setShowCityConquestEconomy(false);
        setShowCityManagement(false);
        setShowMilitaryBase(false);
        setShowSoldierControl(false);
        setShowCitadelElevator(false);
        setCitadelPuzzleFloor(floor);
        engine.setMode('paused');
      },
      onOpenNpcDialogue: (dialogue) => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowShadowEvolution(false);
        setActiveDialogue(dialogue);
        engine.setMode('paused');
      },
      onBossVictory: (rewards) => {
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(false);
        setActiveShop(null);
        setActiveDialogue(null);
        setShowHomeModal(false);
        setShowFridgeModal(false);
        setShowTvModal(false);
        setShowGateGuardModal(false);
        setShowShadowEvolution(false);
        setBossRewards(rewards);
        engine.setMode('paused');
        if (engineRef.current) {
          persistActiveWorldData(engineRef.current.exportSaveData(), {
            immediateCloud: true,
            writeKind: 'autosave',
          });
        }
      },
      onProgressChanged: (immediateCloud = false) => {
        if (engineRef.current && screenRef.current === 'playing') {
          persistActiveWorldData(engineRef.current.exportSaveData(), {
            immediateCloud: Boolean(immediateCloud),
            writeKind: 'autosave',
          });
        }
      },
      onPauseRequested: () => {
        const next = !isPausedRef.current;
        isPausedRef.current = next;
        setIsPaused(next);
        engine.setMode(next ? 'paused' : 'playing');
        if (next) {
          persistActiveWorldData(engine.exportSaveData(), {
            immediateCloud: true,
            writeKind: 'autosave',
          });
        }
      },
      onContextLost: () => {
        setContextLost(true);
      },
      onIntroFrame: (snap) => {
        introElapsedRef.current = snap.elapsed;
        setIntroSnapshot(snap);
      },
      onIntroCompleted: () => {
        markIntroSeen();
        audio.setVolumes(settingsRef.current.masterVolume, settingsRef.current.ambientVolume);
        setIntroMuted(false);
        setIntroSnapshot((prev) => ({ ...prev, active: false }));
        setScreen('menu');
      },
    });

    engineRef.current = engine;

    if (screenRef.current === 'intro') {
      engine.startIntroCinematic(0);
    }

    const flushSaveOnExit = (flushCloud: boolean) => {
      if (screenRef.current === 'playing' && engineRef.current) {
        const data = engineRef.current.exportSaveData();
        persistActiveWorldData(data, {
          immediateCloud: flushCloud,
          writeKind: 'autosave',
        });
      }
    };
    const handleBeforeUnload = () => flushSaveOnExit(true);
    const handlePageHide = () => flushSaveOnExit(true);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveOnExit(true);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(saveFeedbackTimerRef.current);
      window.clearTimeout(gateNoticeTimerRef.current);
      window.clearTimeout(collectTimerRef.current);
      floatingTimersRef.current.forEach((id) => window.clearTimeout(id));
      floatingTimersRef.current.clear();
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
    // Mount once intentionally; settings updates flow via engine.updateSettings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic auto-save every 12 seconds during active gameplay
  useEffect(() => {
    if (screen !== 'playing' || isPaused) return;
    const id = window.setInterval(() => {
      performSave(true);
    }, 12000);
    return () => window.clearInterval(id);
  }, [screen, isPaused, performSave]);

  // Keyboard shortcuts for Map (M), Inventory (I), Shadows (U), and closing modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.repeat) return;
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
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault();
        performSave(false);
        return;
      }
      const modalBlocking = Boolean(
        activeShop ||
          activeDialogue ||
          showHomeModal ||
          showFridgeModal ||
          showTvModal ||
          showGateGuardModal ||
          showShadowEvolution ||
          showWarCommander ||
          showCityConquestCommand ||
          showCityConquestEconomy ||
          showCityManagement ||
          showMilitaryBase ||
          showSoldierControl ||
          showPreBossGift ||
          showSettings ||
          showDailyMissions ||
          showPlayerRank ||
          showPrivateMapModal ||
          showDeveloperStudio ||
          showOwnerAdmin ||
          showRedeemModal ||
          bossRewards,
      );
      if (e.code === 'KeyM' && !modalBlocking) {
        const next = !showMapRef.current;
        setShowInventory(false);
        setShowShadows(false);
        setShowMap(next);
        engineRef.current?.setMode(next || isPaused ? 'paused' : 'playing');
      } else if (e.code === 'KeyI' && !modalBlocking) {
        const next = !showInventoryRef.current;
        setShowMap(false);
        setShowShadows(false);
        setShowInventory(next);
        engineRef.current?.setMode(next || isPaused ? 'paused' : 'playing');
      } else if (e.code === 'KeyU' && !modalBlocking) {
        const next = !showShadowsRef.current;
        setShowMap(false);
        setShowInventory(false);
        setShowShadows(next);
        engineRef.current?.setMode(next || isPaused ? 'paused' : 'playing');
      } else if (e.code === 'Escape') {
        if (showRedeemModal) {
          setShowRedeemModal(false);
          if (screen === 'playing') {
            engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
          }
        } else if (showOwnerAdmin) {
          setShowOwnerAdmin(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showDeveloperStudio) {
          setShowDeveloperStudio(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showPrivateMapModal) {
          setShowPrivateMapModal(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showSettings) {
          setShowSettings(false);
        } else if (bossRewards) {
          setBossRewards(null);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showPreBossGift) {
          setShowPreBossGift(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (activeShop) {
          setActiveShop(null);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (activeDialogue) {
          setActiveDialogue(null);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showTvModal) {
          setShowTvModal(false);
          engineRef.current?.setTvCameraChannel('watcher-auto');
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showFridgeModal) {
          setShowFridgeModal(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showGateGuardModal) {
          setShowGateGuardModal(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showShadowEvolution) {
          setShowShadowEvolution(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showWarCommander) {
          setShowWarCommander(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showCityConquestCommand) {
          setShowCityConquestCommand(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showCityConquestEconomy) {
          setShowCityConquestEconomy(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showCityManagement) {
          setShowCityManagement(false);
          engineRef.current?.setCityManagementDashboardOpen(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showSoldierControl) {
          setShowSoldierControl(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showMilitaryBase) {
          setShowMilitaryBase(false);
          engineRef.current?.setMilitaryBaseDashboardOpen(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showHomeModal) {
          setShowHomeModal(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showDailyMissions) {
          setShowDailyMissions(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showPlayerRank) {
          setShowPlayerRank(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showShadows) {
          setShowShadows(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showInventory) {
          setShowInventory(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        } else if (showMap) {
          setShowMap(false);
          engineRef.current?.setMode(isPaused ? 'paused' : 'playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    screen,
    isPaused,
    performSave,
    showSettings,
    showPrivateMapModal,
    showDeveloperStudio,
    showOwnerAdmin,
    showRedeemModal,
    showMap,
    showInventory,
    showDailyMissions,
    showShadows,
    showPlayerRank,
    activeShop,
    activeDialogue,
    showHomeModal,
    showFridgeModal,
    showTvModal,
    showGateGuardModal,
    showShadowEvolution,
    showWarCommander,
    showCityConquestCommand,
    showCityConquestEconomy,
    showCityManagement,
    showMilitaryBase,
    showSoldierControl,
    showPreBossGift,
    bossRewards,
  ]);

  const handleUnlockIntroAudio = useCallback(() => {
    if (screenRef.current !== 'intro' || introMuted) return;
    audioRef.current?.resume();
    audioRef.current?.startIntroCinematicAudio(introElapsedRef.current, true);
  }, [introMuted]);

  const handleToggleIntroMute = useCallback(() => {
    setIntroMuted((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (audio) {
        if (next) {
          audio.setVolumes(0, 0);
        } else {
          audio.resume();
          audio.setVolumes(settingsRef.current.masterVolume, settingsRef.current.ambientVolume);
          audio.startIntroCinematicAudio(introElapsedRef.current, true);
        }
      }
      return next;
    });
  }, []);

  const handleSkipIntro = useCallback(() => {
    markIntroSeen();
    if (introMuted && audioRef.current) {
      audioRef.current.setVolumes(
        settingsRef.current.masterVolume,
        settingsRef.current.ambientVolume,
      );
      setIntroMuted(false);
    }
    engineRef.current?.stopIntroCinematic(true);
    setIntroSnapshot((prev) => ({ ...prev, active: false }));
    setScreen('menu');
  }, [introMuted]);

  // Unlock intro audio on first user pointer/keyboard gesture (unless clicking SKIP or pressing Escape)
  useEffect(() => {
    if (screen !== 'intro') return;
    const onFirstGesture = (e: Event) => {
      if (e instanceof KeyboardEvent && e.code === 'Escape') {
        handleSkipIntro();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-skip-intro="true"]')) return;
      handleUnlockIntroAudio();
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture);
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, [screen, handleUnlockIntroAudio, handleSkipIntro]);

  const handleSettingsChange = useCallback(
    (next: GameSettings) => {
      const normalized = normalizeSettings(next);
      settingsRef.current = normalized;
      setSettings(normalized);
      saveSettings(normalized);
      engineRef.current?.updateSettings(normalized);
      audioRef.current?.setVolumes(normalized.masterVolume, normalized.ambientVolume);

      const user = cloudUserRef.current;
      if (user && user.emailVerified && (user.authSource === 'server_oauth' || isFirebaseConfigured)) {
        if (canUseFirestoreForIdentity(user)) {
          window.clearTimeout(settingsCloudSyncTimerRef.current);
          settingsCloudSyncTimerRef.current = window.setTimeout(() => {
            if (cloudUserRef.current?.uid === user.uid) {
              void syncCloudProfileSettings(user, normalized).catch(() => false);
            }
          }, 650);
        }

        if (IS_DEVELOPER_TEST_MODE) {
          return;
        }
        if (
          screenRef.current === 'playing' &&
          activeWorldSessionRef.current.kind === 'offline' &&
          engineRef.current
        ) {
          persistActiveWorldData(
            { ...engineRef.current.exportSaveData(), settings: normalized },
            { writeKind: 'autosave' },
          );
        } else if (
          existingSaveRef.current &&
          !isForeignFirebaseUid(existingSaveRef.current.playerId, user.uid)
        ) {
          const updatedSave: SaveData = {
            ...existingSaveRef.current,
            settings: normalized,
            playerId: user.uid,
            pendingCloudSync: true,
          };
          persistSaveData(updatedSave, { skipBackupArchive: true });
          setExistingSave(updatedSave);
          if (needsInitialReconcileUidRef.current !== user.uid) {
            cloudCoordinatorRef.current?.scheduleSave(updatedSave, 'autosave', false);
          }
        }
      }
    },
    [persistActiveWorldData],
  );

  const handleReplayIntro = useCallback(() => {
    if (!engineRef.current) return;
    if (screenRef.current === 'playing') {
      performSave(true);
    }
    setShowSettings(false);
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowPrivateMapModal(false);
    setShowDeveloperStudio(false);
    setShowOwnerAdmin(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowShadowEvolution(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setShowPreBossGift(false);
    setShowRedeemModal(false);
    setBossRewards(null);
    setIsPaused(false);
    setIntroMuted(false);
    audioRef.current?.resume();
    audioRef.current?.setVolumes(settingsRef.current.masterVolume, settingsRef.current.ambientVolume);
    setScreen('intro');
    engineRef.current.startIntroCinematic(0);
  }, [performSave]);

  const handleContinue = useCallback(() => {
    if (!engineRef.current) return;
    audioRef.current?.resume();
    const offlineSession: ActiveWorldSession = { kind: 'offline' };
    activeWorldSessionRef.current = offlineSession;
    setActiveWorldSession(offlineSession);
    engineRef.current.applyCustomMapData(null);
    const user = cloudUserRef.current;
    const rawCandidate =
      existingSave ?? (user ? loadSaveDataForUid(user.uid) : loadSaveData());
    const safeCandidate =
      user && rawCandidate && isForeignFirebaseUid(rawCandidate.playerId, user.uid)
        ? loadSaveDataForUid(user.uid)
        : rawCandidate;
    const save = safeCandidate ?? {
      ...createFreshSave(),
      playerId: user?.uid ?? stableLocalPlayerId,
    };
    engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
    engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
    engineRef.current.loadSave(save);
    engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
    engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
    engineRef.current.setMode('playing');
    setIsPaused(false);
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowSettings(false);
    setShowPrivateMapModal(false);
    setShowDeveloperStudio(false);
    setShowOwnerAdmin(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowShadowEvolution(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setShowCityManagement(false);
    setShowMilitaryBase(false);
    setShowPreBossGift(false);
    setShowRedeemModal(false);
    setBossRewards(null);
    setScreen('playing');
  }, [existingSave, stableLocalPlayerId]);

  const handleNewGame = useCallback(() => {
    if (!engineRef.current) return;
    audioRef.current?.resume();
    const offlineSession: ActiveWorldSession = { kind: 'offline' };
    activeWorldSessionRef.current = offlineSession;
    setActiveWorldSession(offlineSession);
    engineRef.current.applyCustomMapData(null);

    const user = cloudUserRef.current;
    const rawPrevious =
      existingSaveRef.current ?? (user ? loadSaveDataForUid(user.uid) : loadSaveData());
    const previousSave =
      user && rawPrevious && isForeignFirebaseUid(rawPrevious.playerId, user.uid)
        ? loadSaveDataForUid(user.uid)
        : rawPrevious;
    const baseFresh = createFreshSave();
    const isDevOrOwner =
      isVerifiedOwnerRef.current || Boolean(collabSessionRef.current);
    const grantLevel35 =
      !IS_DEVELOPER_TEST_MODE && (TEMPORARY_ALL_PLAYERS_LEVEL_35 || isDevOrOwner);
    const initialInventory = isVerifiedOwnerRef.current
      ? syncOwnerCatalogInventory(baseFresh.inventory).inventory
      : syncShopCatalogInventory(baseFresh.inventory).inventory;
    const fresh: SaveData = {
      ...baseFresh,
      level: grantLevel35 ? Math.max(35, baseFresh.level ?? 1) : baseFresh.level,
      inventory: initialInventory,
      playerId: user?.uid ?? stableLocalPlayerId,
      explicitResetAt: Date.now(),
    };

    if (!IS_DEVELOPER_TEST_MODE) {
      if (previousSave && hasRealProgress(previousSave)) {
        // Always archive a backup before an explicit New Game reset
        archiveLocalBackupSave(previousSave);
        setHasLocalBackup(true);
        persistSaveData(fresh, { allowOverwriteWithDefault: true, skipBackupArchive: true });
        setExistingSave(fresh);

        if (user && user.emailVerified && (user.authSource === 'server_oauth' || isFirebaseConfigured)) {
          setCloudStatus('syncing');
          void resetMainCloudSaveWithBackup(
            user,
            previousSave,
            fresh,
            cloudCoordinatorRef.current?.getRevision() ?? 0,
          )
            .then((res) => {
              cloudCoordinatorRef.current?.updateKnownRevision(true, res.revision, res.save);
              setHasCloudBackup(res.hasBackup);
              setExistingSave(res.save);
              persistSaveData(res.save, { allowOverwriteWithDefault: true, skipBackupArchive: true });
              setCloudStatus('synced');
              showSaveToast('تم البدء من جديد وحفظ نسخة احتياطية سحابية من تقدمك السابق');
            })
            .catch((err) => {
              if (isQuotaExceededError(err)) {
                setCloudStatus('quota_exceeded');
                showSaveToast('تم بلوغ حد الحفظ السحابي اليومي — تم الحفاظ على التقدم محلياً');
              } else if (isOfflineError(err)) {
                setCloudStatus('offline');
              } else {
                setCloudStatus('error');
                showSaveToast('تعذر تحديث الحفظ السحابي — تم البدء محلياً مع حفظ نسخة احتياطية');
              }
            });
        }
      } else if (!previousSave || isUntouchedDefaultSave(previousSave)) {
        persistSaveData(fresh, { allowOverwriteWithDefault: true, skipBackupArchive: true });
        setExistingSave(fresh);
      }
    }

    engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
    engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
    engineRef.current.loadSave(fresh);
    engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
    engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
    engineRef.current.setMode('playing');
    setIsPaused(false);
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowSettings(false);
    setShowPrivateMapModal(false);
    setShowDeveloperStudio(false);
    setShowOwnerAdmin(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowShadowEvolution(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setShowPreBossGift(false);
    setShowRedeemModal(false);
    setBossRewards(null);
    setScreen('playing');
  }, [showSaveToast, stableLocalPlayerId]);

  const handleEnterPrivateMap = useCallback(
    async (entry: PrivateMapEntrySession) => {
      if (!engineRef.current) return;
      audioRef.current?.resume();

      let isolatedSave = loadPrivateSaveData(entry.mapData.mapId, entry.playerKey);
      try {
        const remote = await loadRemotePrivateProgress(entry.visitorToken);
        const normalizedRemote = remote.save ? normalizePrivateSave(remote.save) : null;
        if (normalizedRemote) {
          const best = chooseSafestSave(isolatedSave, normalizedRemote);
          if (best) {
            isolatedSave = best.chosen;
          }
        }
      } catch {
        // Fallback to local / cloud private save for this playerKey
      }

      const user = cloudUserRef.current;
      if (canUseFirestoreForIdentity(user) && user) {
        const slotId = getPrivateMapSlotId(entry.mapData.mapId);
        try {
          const cloudSlot = await loadCloudSaveSlot(user.uid, slotId);
          privateCloudRevRef.current[slotId] = {
            exists: cloudSlot.exists,
            rev: cloudSlot.revision,
          };
          if (cloudSlot.save) {
            const best = chooseSafestSave(isolatedSave, cloudSlot.save);
            if (best) {
              isolatedSave = best.chosen;
            }
          }
        } catch {
          // Keep best local/server save when offline
        }
      }

      if (!isolatedSave) {
        isolatedSave = createFreshSave();
        if (
          !IS_DEVELOPER_TEST_MODE &&
          (TEMPORARY_ALL_PLAYERS_LEVEL_35 || isVerifiedOwnerRef.current || collabSessionRef.current)
        ) {
          isolatedSave.level = Math.max(35, isolatedSave.level ?? 1);
        }
        if (entry.mapData.environment.spawnPoint) {
          isolatedSave.playerPosition = { ...entry.mapData.environment.spawnPoint };
        }
        if (!IS_DEVELOPER_TEST_MODE) {
          persistPrivateSaveData(entry.mapData.mapId, entry.playerKey, isolatedSave, {
            allowOverwriteWithDefault: true,
          });
        }
      } else if (!IS_DEVELOPER_TEST_MODE) {
        if (TEMPORARY_ALL_PLAYERS_LEVEL_35 || isVerifiedOwnerRef.current || collabSessionRef.current) {
          isolatedSave = { ...isolatedSave, level: Math.max(35, isolatedSave.level ?? 1) };
        }
        persistPrivateSaveData(entry.mapData.mapId, entry.playerKey, isolatedSave);
      }

      const nextWorld: ActiveWorldSession = { kind: 'private_map', entry };
      activeWorldSessionRef.current = nextWorld;
      setActiveWorldSession(nextWorld);

      engineRef.current.applyCustomMapData(entry.mapData);
      engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
      engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
      engineRef.current.loadSave(isolatedSave);
      engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
      engineRef.current.setDeveloperPrivileges(Boolean(collabSessionRef.current));
      engineRef.current.setMode('playing');

      setIsPaused(false);
      setShowMap(false);
      setShowInventory(false);
      setShowDailyMissions(false);
      setShowShadows(false);
      setShowSettings(false);
      setShowPrivateMapModal(false);
      setShowDeveloperStudio(false);
      setShowOwnerAdmin(false);
      setActiveShop(null);
      setActiveDialogue(null);
      setShowHomeModal(false);
      setShowFridgeModal(false);
      setShowTvModal(false);
      setShowGateGuardModal(false);
      setShowShadowEvolution(false);
      setShowWarCommander(false);
      setShowCityConquestCommand(false);
      setShowCityConquestEconomy(false);
      setShowPreBossGift(false);
      setShowRedeemModal(false);
      setBossRewards(null);
      setScreen('playing');
      showSaveToast(
        `خريطة ${entry.preview.ownerName} (${entry.preview.publishedVersion}) · تقدمك محفوظ بشكل مستقل`,
      );
    },
    [showSaveToast],
  );

  const handleTestDraftMap = useCallback(
    (draft: CustomMapData) => {
      if (!engineRef.current) return;
      audioRef.current?.resume();

      const alreadyTesting =
        screenRef.current === 'playing' && activeWorldSessionRef.current.kind === 'dev_test';
      const nextWorld: ActiveWorldSession = { kind: 'dev_test', draft };
      activeWorldSessionRef.current = nextWorld;
      setActiveWorldSession(nextWorld);

      engineRef.current.applyCustomMapData(draft);
      engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
      engineRef.current.setDeveloperPrivileges(true);
      if (!alreadyTesting) {
        const testSave = createFreshSave();
        testSave.level = 35;
        if (draft.environment.spawnPoint) {
          testSave.playerPosition = { ...draft.environment.spawnPoint };
        }
        engineRef.current.loadSave(testSave);
      }
      engineRef.current.setOwnerPrivileges(isVerifiedOwnerRef.current);
      engineRef.current.setDeveloperPrivileges(true);
      engineRef.current.setMode('playing');

      setIsPaused(false);
      setShowMap(false);
      setShowInventory(false);
      setShowShadows(false);
      setShowSettings(false);
      setShowPrivateMapModal(false);
      setShowDeveloperStudio(false);
      setActiveShop(null);
      setActiveDialogue(null);
      setShowHomeModal(false);
      setShowFridgeModal(false);
      setShowTvModal(false);
      setShowGateGuardModal(false);
      setShowShadowEvolution(false);
      setShowWarCommander(false);
      setShowCityConquestCommand(false);
      setShowCityConquestEconomy(false);
      setShowPreBossGift(false);
      setShowRedeemModal(false);
      setBossRewards(null);
      setScreen('playing');
      showSaveToast(`وضع الاختبار الحي (مراجعة #${draft.revision}) — لا يؤثر على الحفظ الفردي`);
    },
    [showSaveToast],
  );

  const handleResume = useCallback(() => {
    setIsPaused(false);
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowSettings(false);
    setShowPrivateMapModal(false);
    setShowDeveloperStudio(false);
    setShowOwnerAdmin(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowFridgeModal(false);
    setShowTvModal(false);
    setShowGateGuardModal(false);
    setShowShadowEvolution(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setShowPreBossGift(false);
    setShowRedeemModal(false);
    setBossRewards(null);
    engineRef.current?.setMode('playing');
  }, []);

  const handlePause = useCallback(() => {
    performSave(true, true);
    setIsPaused(true);
    engineRef.current?.setMode('paused');
  }, [performSave]);

  const handleReturnToMenu = useCallback(() => {
    performSave(true, true);
    const offlineSession: ActiveWorldSession = { kind: 'offline' };
    activeWorldSessionRef.current = offlineSession;
    setActiveWorldSession(offlineSession);
    engineRef.current?.applyCustomMapData(null);
    setIsPaused(false);
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowSettings(false);
    setShowPrivateMapModal(false);
    setShowDeveloperStudio(false);
    setShowOwnerAdmin(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowFridgeModal(false);
    setShowTvModal(false);
    setShowGateGuardModal(false);
    setShowShadowEvolution(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setShowPreBossGift(false);
    setShowRedeemModal(false);
    setBossRewards(null);
    setScreen('menu');
    engineRef.current?.setMode('menu');
  }, [performSave]);

  const handleTeleport = useCallback(
    (landmark: LandmarkInfo) => {
      engineRef.current?.teleportToLandmark(landmark);
      setShowMap(false);
      setShowShadows(false);
      setIsPaused(false);
      setActiveShop(null);
      setActiveDialogue(null);
      setShowHomeModal(false);
      setShowFridgeModal(false);
      setShowTvModal(false);
      setShowGateGuardModal(false);
      setShowWarCommander(false);
      setShowCityConquestCommand(false);
      setShowCityConquestEconomy(false);
      engineRef.current?.setMode('playing');
      performSave(true);
      showSaveToast(`تم الوصول إلى ${landmark.arabicName}`);
    },
    [performSave, showSaveToast],
  );

  const handleTeleportBuilding = useCallback(
    (bm: BuildingMapMarker) => {
      engineRef.current?.teleportToBuilding(bm.id);
      setShowMap(false);
      setShowShadows(false);
      setIsPaused(false);
      setActiveShop(null);
      setActiveDialogue(null);
      setShowHomeModal(false);
      setShowFridgeModal(false);
      setShowTvModal(false);
      setShowGateGuardModal(false);
      setShowWarCommander(false);
      setShowCityConquestCommand(false);
      setShowCityConquestEconomy(false);
      engineRef.current?.setMode('playing');
      performSave(true);
      showSaveToast(`تم الوصول إلى ${bm.nameAr}`);
    },
    [performSave, showSaveToast],
  );

  const handleTeleportHouse = useCallback(
    (houseId: HouseId) => {
      engineRef.current?.teleportToHouse(houseId);
      setShowMap(false);
      setShowShadows(false);
      setIsPaused(false);
      setActiveShop(null);
      setActiveDialogue(null);
      setShowHomeModal(false);
      setShowFridgeModal(false);
      setShowTvModal(false);
      setShowGateGuardModal(false);
      setShowWarCommander(false);
      setShowCityConquestCommand(false);
      setShowCityConquestEconomy(false);
      engineRef.current?.setMode('playing');
      performSave(true);
      showSaveToast(`تم الانتقال إلى ${getHouseSpec(houseId).nameAr}`);
    },
    [performSave, showSaveToast],
  );

  const handleToggleEquip = useCallback(
    (itemId: string) => {
      engineRef.current?.toggleEquipItem(itemId);
      performSave(true, true);
    },
    [performSave],
  );

  const handleUseItem = useCallback(
    (itemId: string) => {
      if (itemId === RAGNA_TOKEN_ID) {
        setShowInventory(false);
        setShowRagnaTokenModal(true);
        engineRef.current?.setMode('paused');
        return;
      }
      engineRef.current?.useInventoryItem(itemId);
      performSave(true, true);
    },
    [performSave],
  );

  const handleSellItem = useCallback(
    (itemId: string) => {
      engineRef.current?.sellInventoryItem(itemId);
      performSave(true, true);
    },
    [performSave],
  );

  const handleResetSave = useCallback(() => {
    const prev =
      !IS_DEVELOPER_TEST_MODE &&
      screenRef.current === 'playing' &&
      activeWorldSessionRef.current.kind === 'offline' &&
      engineRef.current
        ? engineRef.current.exportSaveData()
        : existingSaveRef.current ?? loadSaveData();
    if (prev && hasRealProgress(prev)) {
      archiveLocalBackupSave(prev);
      setHasLocalBackup(true);
    }

    const user = cloudUserRef.current;
    const fresh: SaveData = {
      ...createFreshSave(),
      playerId: user?.uid ?? stableLocalPlayerId,
    };

    clearSaveData({ archiveBackup: true, uid: user?.uid });
    setExistingSave(null);

    if (
      user &&
      user.emailVerified &&
      (user.authSource === 'server_oauth' || isFirebaseConfigured) &&
      prev &&
      hasRealProgress(prev)
    ) {
      setCloudStatus('syncing');
      void resetMainCloudSaveWithBackup(
        user,
        prev,
        fresh,
        cloudCoordinatorRef.current?.getRevision() ?? 0,
      )
        .then((res) => {
          cloudCoordinatorRef.current?.updateKnownRevision(true, res.revision, res.save);
          setHasCloudBackup(res.hasBackup);
          setCloudStatus('synced');
          showSaveToast('تم إعادة ضبط الحفظ مع الاحتفاظ بنسخة احتياطية قابلة للاستعادة');
        })
        .catch((err) => {
          if (isQuotaExceededError(err)) {
            setCloudStatus('quota_exceeded');
            showSaveToast('تم مسح الحفظ المحلي مع حفظ نسخة احتياطية (تجاوز حد السحابة اليومي)');
          } else if (isOfflineError(err)) {
            setCloudStatus('offline');
            showSaveToast('تم مسح الحفظ المحلي مع حفظ نسخة احتياطية');
          } else {
            setCloudStatus('error');
            showSaveToast('تم مسح الحفظ المحلي مع حفظ نسخة احتياطية — تعذر التحديث السحابي');
          }
        });
      return;
    }

    showSaveToast('تم مسح التقدم مع الاحتفاظ بنسخة احتياطية');
  }, [showSaveToast, stableLocalPlayerId]);

  const handleSignInGoogle = useCallback(() => {
    if (!isCloudAuthAvailableRef.current || cloudAuthBusy) return;
    setCloudAuthBusy(true);
    setCloudAuthError(null);
    setCloudAuthSuccess(null);
    explicitGoogleAuthPendingRef.current = true;
    void signInWithGoogleCloud({
      onBeforeAccountSwitch: preserveAnonymousGuestSaveBeforeLinkSwitch,
    })
      .then((res) => {
        if (res.status === 'redirecting') {
          showSaveToast('جاري التوجيه إلى Google لإتمام ربط الحساب...');
          return;
        }
        if (res.status === 'already_linked' && res.identity) {
          if (cloudUserRef.current?.uid !== res.identity.uid) {
            handleIdentityTransitionRef.current?.(res.identity);
          }
          const accountLabel =
            res.identity.googleVerifiedEmail || res.identity.email || res.identity.displayName;
          const alreadyMsg = `الحساب مربوط بالفعل بحساب Google (${accountLabel}) — بياناتك محفوظة دون إنشاء حساب مكرر.`;
          setCloudAuthError(null);
          setCloudAuthSuccess(alreadyMsg);
          showSaveToast(alreadyMsg);
          explicitGoogleAuthPendingRef.current = false;
          if (
            cloudCoordinatorRef.current &&
            needsInitialReconcileUidRef.current === res.identity.uid
          ) {
            void runInitialReconcileForIdentity(
              res.identity,
              cloudCoordinatorRef.current,
              () => false,
            ).then(({ synced }) => {
              if (synced) attachMainSubRef.current?.(res.identity!.uid);
            });
          }
          return;
        }
        if (
          res.identity &&
          (res.status === 'signed_in' || res.status === 'linked_current_account') &&
          (res.identity.authSource === 'server_oauth' ||
            cloudUserRef.current?.uid !== res.identity.uid ||
            !cloudUserRef.current?.hasGoogleLinked ||
            !cloudUserRef.current?.emailVerified)
        ) {
          handleIdentityTransitionRef.current?.(res.identity);
        }
      })
      .catch((err) => {
        explicitGoogleAuthPendingRef.current = false;
        const parsed = formatGoogleAuthError(err);
        if (parsed.messageAr) {
          setCloudAuthError(parsed.messageAr);
          showSaveToast(parsed.messageAr);
        }
      })
      .finally(() => {
        setCloudAuthBusy(false);
      });
  }, [
    cloudAuthBusy,
    preserveAnonymousGuestSaveBeforeLinkSwitch,
    runInitialReconcileForIdentity,
    showSaveToast,
  ]);

  const handleSignOutGoogle = useCallback(() => {
    if ((!isCloudAuthAvailableRef.current && !cloudUserRef.current) || cloudAuthBusy) return;
    setCloudAuthBusy(true);
    explicitGoogleAuthPendingRef.current = false;
    setCloudAuthSuccess(null);
    setCloudAuthError(null);
    const uidToClear = cloudUserRef.current?.uid ?? null;
    const wasServerOAuth = cloudUserRef.current?.authSource === 'server_oauth';
    const flushFirst: Promise<unknown> =
      !IS_DEVELOPER_TEST_MODE &&
      screenRef.current === 'playing' &&
      activeWorldSessionRef.current.kind === 'offline' &&
      engineRef.current
        ? (() => {
            persistActiveWorldData(engineRef.current!.exportSaveData(), {
              immediateCloud: true,
              writeKind: 'manual',
            });
            return cloudCoordinatorRef.current?.flushNow() ?? Promise.resolve();
          })()
        : cloudCoordinatorRef.current?.hasPendingSave()
          ? cloudCoordinatorRef.current.flushNow()
          : Promise.resolve();

    void flushFirst
      .catch(() => {})
      .then(() => signOutFromGoogleCloud())
      .then(() => {
        window.clearTimeout(settingsCloudSyncTimerRef.current);
        unsubscribeMainDocRef.current?.();
        unsubscribeMainDocRef.current = null;
        serverOAuthSessionActiveRef.current = false;
        if (wasServerOAuth || !auth?.currentUser) {
          handleIdentityTransitionRef.current?.(null);
          setCloudStatus(isCloudAuthAvailableRef.current ? 'signed_out' : 'unconfigured');
        }
        if (uidToClear) {
          const remainingGuest = clearActiveSessionIfBelongsToUid(uidToClear);
          setExistingSave(remainingGuest);
          setHasLocalBackup(Boolean(loadLocalBackupSave()));
        }
        setHasCloudBackup(false);
        if (screenRef.current === 'playing') {
          const offlineSession: ActiveWorldSession = { kind: 'offline' };
          activeWorldSessionRef.current = offlineSession;
          setActiveWorldSession(offlineSession);
          engineRef.current?.applyCustomMapData(null);
          engineRef.current?.setMode('menu');
          setIsPaused(false);
          setShowMap(false);
          setShowInventory(false);
          setShowShadows(false);
          setShowSettings(false);
          setShowPrivateMapModal(false);
          setShowDeveloperStudio(false);
          setShowOwnerAdmin(false);
          setActiveShop(null);
          setActiveDialogue(null);
          setShowHomeModal(false);
          setShowShadowEvolution(false);
          setShowWarCommander(false);
          setShowCityConquestCommand(false);
          setShowCityConquestEconomy(false);
          setShowPreBossGift(false);
          setShowRagnaTokenModal(false);
          setShowRedeemModal(false);
          setBossRewards(null);
          setScreen('menu');
        }
        showSaveToast('تم تسجيل الخروج من الحساب السحابي (تقدمك محفوظ في حسابك)');
      })
      .catch(() => {
        showSaveToast('تعذر تسجيل الخروج حالياً');
      })
      .finally(() => {
        setCloudAuthBusy(false);
      });
  }, [cloudAuthBusy, persistActiveWorldData, showSaveToast]);

  const handleSyncNow = useCallback(() => {
    const user = cloudUserRef.current;
    const coordinator = cloudCoordinatorRef.current;
    if (!user || !user.emailVerified || (user.authSource !== 'server_oauth' && !isFirebaseConfigured) || !coordinator) {
      showSaveToast('سجّل الدخول بحساب Google أولاً لتفعيل المزامنة السحابية');
      return;
    }
    const rawSource =
      !IS_DEVELOPER_TEST_MODE &&
      screenRef.current === 'playing' &&
      activeWorldSessionRef.current.kind === 'offline' &&
      engineRef.current
        ? engineRef.current.exportSaveData()
        : existingSaveRef.current ?? loadSaveDataForUid(user.uid) ?? loadSaveData();
    const sourceSave =
      rawSource && !isForeignFirebaseUid(rawSource.playerId, user.uid)
        ? { ...rawSource, settings: rawSource.settings ?? settingsRef.current }
        : loadSaveDataForUid(user.uid);

    if (needsInitialReconcileUidRef.current === user.uid) {
      void runInitialReconcileForIdentity(user, coordinator, () => false, sourceSave).then(
        ({ synced }) => {
          if (synced) {
            attachMainSubRef.current?.(user.uid);
            showSaveToast('تمت مزامنة واستعادة تقدمك وإعداداتك مع السحابة بنجاح');
          } else {
            showSaveToast('تعذر الحفظ السحابي الآن — بياناتك محفوظة محلياً وستُزامن لاحقاً');
          }
        },
      );
      return;
    }

    if (!sourceSave) {
      showSaveToast('لا توجد بيانات حفظ لمزامنتها بعد');
      return;
    }
    coordinator.scheduleSave(sourceSave, 'manual', true);
    void coordinator.flushNow().then((res) => {
      if (res.outcome === 'pushed') {
        showSaveToast('تمت مزامنة تقدمك وإعداداتك مع السحابة بنجاح');
      } else if (res.outcome === 'pulled_remote') {
        if (res.save?.settings) {
          applySyncedSettings(res.save.settings);
        }
        if (
          res.save &&
          screenRef.current === 'playing' &&
          activeWorldSessionRef.current.kind === 'offline' &&
          engineRef.current
        ) {
          engineRef.current.loadSave(res.save);
        }
        showSaveToast('تمت استعادة أحدث تقدم وإعدادات من السحابة بنجاح');
      } else if (res.outcome === 'noop') {
        showSaveToast('بياناتك متزامنة بالفعل مع السحابة');
      } else if (res.outcome === 'offline') {
        showSaveToast('أنت غير متصل — تم حفظ التغييرات محلياً وستُزامن تلقائياً عند عودة الاتصال');
      } else if (res.outcome === 'quota_exceeded') {
        showSaveToast('تم بلوغ حد الحفظ السحابي مؤقتاً — بياناتك محفوظة محلياً');
      } else {
        showSaveToast('تعذر الحفظ السحابي الآن — بياناتك محفوظة محلياً');
      }
    });
  }, [applySyncedSettings, runInitialReconcileForIdentity, showSaveToast]);

  const handleRestoreBackup = useCallback(() => {
    const user = cloudUserRef.current;
    const applyRestored = (restored: SaveData, sourceLabel: string) => {
      const uidRestored: SaveData = {
        ...restored,
        playerId: user?.uid ?? restored.playerId ?? stableLocalPlayerId,
      };
      persistSaveData(uidRestored, { allowOverwriteWithDefault: false });
      setExistingSave(uidRestored);
      if (
        screenRef.current === 'playing' &&
        activeWorldSessionRef.current.kind === 'offline' &&
        engineRef.current
      ) {
        engineRef.current.loadSave(uidRestored);
      }
      showSaveToast(`تمت استعادة النسخة الاحتياطية (${sourceLabel}) — المستوى ${uidRestored.level ?? 1}`);
    };

    if (
      user &&
      user.emailVerified &&
      (user.authSource === 'server_oauth' || isFirebaseConfigured) &&
      hasCloudBackup
    ) {
      setCloudStatus('syncing');
      void restoreMainSaveFromCloudBackup(
        user,
        cloudCoordinatorRef.current?.getRevision() ?? 0,
      )
        .then((res) => {
          if (res.restored && res.save) {
            cloudCoordinatorRef.current?.updateKnownRevision(true, res.revision, res.save);
            setCloudStatus('synced');
            applyRestored(res.save, 'السحابة');
            return;
          }
          const localBkp = loadBackupSaveForUid(user.uid);
          setCloudStatus('synced');
          if (localBkp) {
            applyRestored(localBkp, 'المحلية');
            cloudCoordinatorRef.current?.scheduleSave(localBkp, 'restore', true);
          } else {
            showSaveToast('لا توجد نسخة احتياطية صالحة للاستعادة');
          }
        })
        .catch((err) => {
          if (isQuotaExceededError(err)) {
            setCloudStatus('quota_exceeded');
          } else if (isOfflineError(err)) {
            setCloudStatus('offline');
          } else {
            setCloudStatus('error');
          }
          const localBkp = loadBackupSaveForUid(user.uid);
          if (localBkp) {
            applyRestored(localBkp, 'المحلية');
          } else {
            showSaveToast('تعذر استعادة النسخة الاحتياطية');
          }
        });
      return;
    }

    const localBkp = loadBackupSaveForUid(user?.uid);
    if (!localBkp) {
      showSaveToast('لا توجد نسخة احتياطية متاحة');
      return;
    }
    applyRestored(localBkp, 'المحلية');
    if (user && user.emailVerified && (user.authSource === 'server_oauth' || isFirebaseConfigured)) {
      cloudCoordinatorRef.current?.scheduleSave(localBkp, 'restore', true);
    }
  }, [hasCloudBackup, showSaveToast, stableLocalPlayerId]);

  const handleExportBackup = useCallback(() => {
    const sourceSave =
      !IS_DEVELOPER_TEST_MODE &&
      screenRef.current === 'playing' &&
      activeWorldSessionRef.current.kind === 'offline' &&
      engineRef.current
        ? engineRef.current.exportSaveData()
        : existingSaveRef.current ?? loadSaveData();
    if (!sourceSave) {
      showSaveToast('لا توجد بيانات حفظ لتصديرها');
      return;
    }
    const json = serializeSaveBackup(sourceSave, activePlayerId);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `kiro-city-save-lvl${sourceSave.level ?? 1}-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showSaveToast('تم تصدير ملف النسخة الاحتياطية بنجاح');
  }, [activePlayerId, showSaveToast]);

  const handleImportBackupText = useCallback(
    (rawText: string) => {
      const parsed = parseAndMigrateSaveBackup(rawText);
      if (!parsed.ok) {
        showSaveToast(parsed.errorAr);
        return;
      }
      const current = existingSaveRef.current ?? loadSaveData();
      if (current && hasRealProgress(current)) {
        archiveLocalBackupSave(current);
        setHasLocalBackup(true);
      }
      const user = cloudUserRef.current;
      const imported: SaveData = {
        ...parsed.save,
        playerId: user?.uid ?? stableLocalPlayerId,
        lastSavedAt: Date.now(),
      };
      persistSaveData(imported, { allowOverwriteWithDefault: false });
      setExistingSave(imported);
      if (
        screenRef.current === 'playing' &&
        activeWorldSessionRef.current.kind === 'offline' &&
        engineRef.current
      ) {
        engineRef.current.loadSave(imported);
      }
      if (user && user.emailVerified && (user.authSource === 'server_oauth' || isFirebaseConfigured)) {
        cloudCoordinatorRef.current?.scheduleSave(
          imported,
          parsed.fromLegacy ? 'migration' : 'restore',
          true,
        );
      }
      showSaveToast(
        `تم استيراد التقدم بنجاح (المستوى ${imported.level ?? 1} · ${(imported.coins ?? 0).toLocaleString('en-US')} عملة)`,
      );
    },
    [showSaveToast, stableLocalPlayerId],
  );

  const handleOpenMap = useCallback(() => {
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowPlayerRank(false);
    setShowMap(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenInventory = useCallback(() => {
    setShowMap(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowPlayerRank(false);
    setShowInventory(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenDailyMissions = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowPlayerRank(false);
    setShowDailyMissions(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenShadows = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowPlayerRank(false);
    setShowShadows(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenPlayerRank = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowPlayerRank(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleQuickSummonShadow = useCallback(() => {
    engineRef.current?.toggleSummonAllShadows();
    performSave(true, true);
  }, [performSave]);

  const handleOpenRedeemCodes = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowDailyMissions(false);
    setShowShadows(false);
    setShowPlayerRank(false);
    setShowRedeemModal(true);
    if (screenRef.current === 'playing') {
      engineRef.current?.setMode('paused');
    }
  }, []);

  const handleSubmitRedeemCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; messageAr: string }> => {
      const identity = cloudUserRef.current;
      const uid = identity?.uid;
      const existingCodeSet = new Set<string>(accountRedeemedCodes);
      if (uid) {
        if (
          screenRef.current === 'playing' &&
          activeWorldSessionRef.current.kind === 'offline' &&
          !isForeignFirebaseUid(existingSaveRef.current?.playerId, uid)
        ) {
          for (const c of hudRef.current.redeemedCodes ?? []) {
            existingCodeSet.add(normalizeClientRedeemCode(c));
          }
        }
        const localForUid =
          existingSaveRef.current && !isForeignFirebaseUid(existingSaveRef.current.playerId, uid)
            ? existingSaveRef.current
            : loadSaveDataForUid(uid);
        for (const c of localForUid?.redeemState?.redeemedCodes ?? []) {
          existingCodeSet.add(normalizeClientRedeemCode(c));
        }
      }

      const res = await submitRedeemCode({
        identity,
        firebaseUser: auth?.currentUser,
        code: rawCode,
        existingRedeemedCodes: Array.from(existingCodeSet),
      });

      if (!res.ok || !res.entry) {
        if (res.errorCode === 'ALREADY_REDEEMED') {
          const clean = normalizeClientRedeemCode(rawCode);
          if (clean) {
            setAccountRedeemedCodes((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
          }
        }
        return { ok: false, messageAr: res.messageAr };
      }

      const entry = res.entry;
      const normalizedCode = normalizeClientRedeemCode(entry.code);
      setAccountRedeemedCodes((prev) =>
        normalizedCode && !prev.includes(normalizedCode) ? [...prev, normalizedCode] : prev,
      );
      setAccountRedeemHistory((prev) => [
        entry,
        ...prev.filter((h) => normalizeClientRedeemCode(h.code) !== normalizedCode),
      ]);

      if (screenRef.current === 'playing' && engineRef.current) {
        const appliedRes = engineRef.current.applyRedeemReward(entry);
        performSave(true, true);
        return {
          ok: appliedRes.applied || res.ok,
          messageAr: appliedRes.applied ? res.messageAr : appliedRes.messageAr,
        };
      }

      if (uid && !IS_DEVELOPER_TEST_MODE) {
        const baseSave =
          (existingSaveRef.current && !isForeignFirebaseUid(existingSaveRef.current.playerId, uid)
            ? existingSaveRef.current
            : loadSaveDataForUid(uid)) ?? {
            ...createFreshSave(),
            playerId: uid,
          };
        const { save: updatedSave, applied } = applyRedeemRewardToSaveData(baseSave, entry);
        if (applied) {
          const stamped: SaveData = {
            ...updatedSave,
            playerId: uid,
            settings: updatedSave.settings ?? settingsRef.current,
          };
          persistSaveData(stamped, { allowOverwriteWithDefault: true });
          setExistingSave(stamped);
          if (
            identity?.emailVerified &&
            (identity.authSource === 'server_oauth' || isFirebaseConfigured) &&
            needsInitialReconcileUidRef.current !== uid
          ) {
            cloudCoordinatorRef.current?.scheduleSave(stamped, 'manual', true);
          }
        }
      }

      showSaveToast(res.messageAr);
      return { ok: true, messageAr: res.messageAr };
    },
    [accountRedeemedCodes, performSave, showSaveToast],
  );

  const handleOpenSettings = useCallback(() => setShowSettings(true), []);
  const handleInteractWorld = useCallback(() => engineRef.current?.interactWorld(), []);
  const handleExtractShadow = useCallback(() => engineRef.current?.extractNearestShadow(), []);
  const handleExitBuilding = useCallback(() => engineRef.current?.exitCurrentBuilding(), []);
  const handleClaimStarterChest = useCallback(
    (equipImmediately: boolean) => engineRef.current?.claimStarterChest(equipImmediately),
    [],
  );
  const handleTriggerAttack = useCallback(() => engineRef.current?.triggerSwordAttack(), []);
  const handleTriggerSpecial = useCallback(() => engineRef.current?.triggerSpecialAbility(), []);
  const handleTriggerGuardianCombo = useCallback(
    () => engineRef.current?.triggerHoodieAbility(),
    [],
  );
  const handleTriggerPlayerInfinity = useCallback(
    () => engineRef.current?.triggerPlayerInfinity(),
    [],
  );
  const handleTriggerDodge = useCallback(() => engineRef.current?.triggerDodge(), []);
  const handleManualSave = useCallback(() => performSave(false), [performSave]);
  const handleOpenDeveloperStudioPaused = useCallback(() => {
    setShowDeveloperStudio(true);
    engineRef.current?.setMode('paused');
  }, []);
  const handleVirtualMove = useCallback(
    (x: number, y: number) => engineRef.current?.setVirtualMove(x, y),
    [],
  );
  const handleVirtualSprint = useCallback(
    (s: boolean) => engineRef.current?.setVirtualSprint(s),
    [],
  );
  const handleLookDelta = useCallback(
    (dx: number, dy: number) => engineRef.current?.addVirtualLookDelta(dx, dy),
    [],
  );
  const handleTriggerJump = useCallback(() => engineRef.current?.triggerJump(), []);
  const handleRegisterWatcherFeed = useCallback(
    (canvas: HTMLCanvasElement | null) =>
      engineRef.current?.registerWatcherFeedCanvas(canvas),
    [],
  );
  const handleRegisterMilitaryMonitor = useCallback(
    (canvas: HTMLCanvasElement | null) =>
      engineRef.current?.registerMilitaryMonitorCanvas(canvas),
    [],
  );
  const handleSurveillanceFocusMode = useCallback(
    (mode: 'auto' | 'north' | 'east' | 'south' | 'west') =>
      engineRef.current?.setSurveillanceFocusMode(mode),
    [],
  );
  const handleOpenSurveillance = useCallback(
    () => engineRef.current?.openSurveillanceAlert(),
    [],
  );
  const handleDismissSurveillance = useCallback(
    () => engineRef.current?.dismissSurveillanceAlert(),
    [],
  );

  const handleEnterCityConquest = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setIsPaused(false);
    setActiveShop(null);
    setActiveDialogue(null);
    setShowHomeModal(false);
    setShowFridgeModal(false);
    setShowTvModal(false);
    setShowGateGuardModal(false);
    setShowWarCommander(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    engineRef.current?.enterCityConquest();
    engineRef.current?.setMode('playing');
    performSave(true, true);
  }, [performSave]);

  const handleExitCityConquest = useCallback(() => {
    setShowMap(false);
    setShowCityConquestCommand(false);
    setShowCityConquestEconomy(false);
    setIsPaused(false);
    engineRef.current?.exitCityConquest('manual');
    engineRef.current?.setMode('playing');
    performSave(true, true);
  }, [performSave]);

  const handleOpenCityConquestCommand = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowCityConquestEconomy(false);
    setShowCityConquestCommand(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenCityConquestEconomy = useCallback((initialTab: CityAdminTab = 'economy') => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowCityConquestCommand(false);
    setCityAdminInitialTab(initialTab);
    setShowCityConquestEconomy(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleSetOpenMilitaryDrawer = useCallback((drawerId: string | null) => {
    engineRef.current?.setOpenMilitaryArmoryDrawer(drawerId);
  }, []);

  const handleOpenOwnerAdmin = useCallback(() => {
    setShowOwnerAdmin(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenTvFromSofa = useCallback(() => {
    engineRef.current?.setTvCameraChannel('master-gate');
    setShowTvModal(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleStandUpFromSofa = useCallback(() => {
    engineRef.current?.standUpFromSofa();
  }, []);

  const handleOpenMilitaryBase = useCallback((tab: MilitaryBaseModalTab = 'command') => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowCityManagement(false);
    setShowSoldierControl(false);
    engineRef.current?.setCityManagementDashboardOpen(false);
    setMilitaryBaseInitialTab(tab);
    setShowMilitaryBase(true);
    engineRef.current?.setMilitaryBaseDashboardOpen(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenSoldierControl = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowCityManagement(false);
    setShowMilitaryBase(false);
    engineRef.current?.setCityManagementDashboardOpen(false);
    engineRef.current?.setMilitaryBaseDashboardOpen(false);
    setShowSoldierControl(true);
    engineRef.current?.setMode('paused');
  }, []);

  const handleOpenCitadelElevator = useCallback(() => {
    setShowMap(false);
    setShowInventory(false);
    setShowShadows(false);
    setShowCityManagement(false);
    setShowMilitaryBase(false);
    setShowSoldierControl(false);
    setCitadelPuzzleFloor(null);
    setShowCitadelElevator(true);
    engineRef.current?.setMode('paused');
  }, []);

  useEffect(() => {
    engineRef.current?.setCityConquestPanelOpen(
      showCityConquestCommand || showCityConquestEconomy,
    );
  }, [showCityConquestCommand, showCityConquestEconomy]);

  useEffect(() => {
    engineRef.current?.setCityMapOpen(showMap);
  }, [showMap]);

  useEffect(() => {
    engineRef.current?.setSoldierControlOpen(showSoldierControl);
  }, [showSoldierControl]);

  useEffect(() => {
    engineRef.current?.setCityManagementDashboardOpen(showCityManagement);
  }, [showCityManagement]);

  useEffect(() => {
    engineRef.current?.setMilitaryBaseDashboardOpen(showMilitaryBase);
  }, [showMilitaryBase]);

  const handleEditorSelectBuilding = useCallback(
    (buildingId: string) => {
      if (buildingId) engineRef.current?.selectCityConquestEditorBuilding(buildingId);
    },
    [],
  );
  const handleEditorNudge = useCallback((dx: number, dz: number) => {
    engineRef.current?.nudgeCityConquestEditor(dx, dz);
  }, []);
  const handleEditorRotate = useCallback(() => {
    engineRef.current?.rotateCityConquestEditor();
  }, []);
  const handleEditorConfirm = useCallback(() => {
    engineRef.current?.confirmCityConquestEditor();
    performSave(true, true);
  }, [performSave]);
  const handleEditorCancel = useCallback(() => {
    engineRef.current?.cancelCityConquestEditor();
  }, []);

  useEffect(() => {
    engineRef.current?.setDeveloperPrivileges(
      Boolean(collabSession) || activeWorldSession.kind === 'dev_test',
    );
  }, [collabSession, activeWorldSession.kind]);

  const worldModeLabel = useMemo(() => {
    if (activeWorldSession.kind === 'private_map') {
      return `خريطة خاصة · ${activeWorldSession.entry.preview.ownerName} (${activeWorldSession.entry.preview.publishedVersion})`;
    }
    if (activeWorldSession.kind === 'dev_test') {
      return `وضع اختبار التعديلات · مراجعة #${activeWorldSession.draft.revision}`;
    }
    return null;
  }, [activeWorldSession]);

  return (
    <div dir="rtl" className="relative w-full h-full overflow-hidden bg-[#050309]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />
      <FpsCounter
        engineRef={engineRef}
        visible={settings.showFpsCounter && screen !== 'intro' && !contextLost}
      />

      {screen === 'intro' && (
        <IntroCinematicOverlay
          snapshot={introSnapshot}
          isMuted={introMuted}
          onToggleMute={handleToggleIntroMute}
          onUnlockAudio={handleUnlockIntroAudio}
          onSkip={handleSkipIntro}
        />
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050309]/95 p-6">
          <div className="max-w-md text-center flex flex-col gap-3">
            <h2 className="font-display text-2xl font-bold text-[#f4f1fb]">
              توقف عرض الرسوميات ثلاثية الأبعاد
            </h2>
            <p className="text-sm text-[#c7bddb]">
              أوقف المتصفح سياق WebGL مؤقتاً. أعد تحميل الصفحة لاستعادة KIRO CITY.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="self-center px-5 py-2.5 bg-gradient-to-r from-[#6d28d9] to-[#be123c] text-white font-bold text-sm rounded-lg cursor-pointer"
            >
              إعادة تحميل العالم
            </button>
          </div>
        </div>
      )}

      {(screen === 'menu' || showSettings || showRedeemModal) && saveFeedback && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-lg bg-[#0d0816]/95 border border-[#a855f7]/45 text-xs font-medium text-[#f4f1fb] shadow-xl pointer-events-none max-w-md text-center">
          {saveFeedback}
        </div>
      )}

      {screen === 'menu' && (
        <MainMenu
          existingSave={existingSave}
          collabSession={collabSession}
          cloudUser={cloudUser}
          cloudStatus={cloudStatus}
          cloudAuthBusy={cloudAuthBusy}
          cloudAuthError={cloudAuthError}
          cloudAuthSuccess={cloudAuthSuccess}
          isFirebaseConfigured={isCloudAuthAvailable}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onContinue={handleContinue}
          onNewGame={handleNewGame}
          onOpenRedeemCodes={handleOpenRedeemCodes}
          onOpenPrivateMap={() => setShowPrivateMapModal(true)}
          onOpenDeveloperStudio={() => setShowDeveloperStudio(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'playing' && (
        <PlayingHudLayer
          initialHud={hudRef.current}
          subscribeHud={subscribeHud}
          settings={settings}
          isPaused={isPaused}
          isMobileMode={isMobileControls}
          canShowSurveillanceModal={!anyModalOpen}
          canShowMobileControls={isMobileControls && !anyModalOpen}
          discoveredToast={discoveredToast}
          saveFeedback={saveFeedback}
          gateNotice={gateNotice}
          collectedNotice={collectedNotice}
          floatingDamages={floatingDamages}
          worldModeLabel={worldModeLabel}
          isCloudSignedIn={Boolean(
            cloudUser &&
              cloudUser.emailVerified &&
              (cloudUser.authSource === 'server_oauth' || isFirebaseConfigured),
          )}
          onOpenDeveloperStudio={
            activeWorldSession.kind === 'dev_test' || collabSession || isVerifiedOwner
              ? handleOpenDeveloperStudioPaused
              : undefined
          }
          onOpenOwnerAdmin={isVerifiedOwner ? handleOpenOwnerAdmin : undefined}
          onResume={handleResume}
          onPause={handlePause}
          onOpenMap={handleOpenMap}
          onOpenInventory={handleOpenInventory}
          onOpenDailyMissions={handleOpenDailyMissions}
          onOpenShadows={handleOpenShadows}
          onOpenPlayerRank={handleOpenPlayerRank}
          onQuickSummonShadow={handleQuickSummonShadow}
          onOpenRedeemCodes={handleOpenRedeemCodes}
          onOpenSettings={handleOpenSettings}
          onInteractWorld={handleInteractWorld}
          onExtractShadow={handleExtractShadow}
          onExitBuilding={handleExitBuilding}
          onClaimStarterChest={handleClaimStarterChest}
          onTriggerAttack={handleTriggerAttack}
          onTriggerSpecial={handleTriggerSpecial}
          onTriggerGuardianCombo={handleTriggerGuardianCombo}
          onTriggerPlayerInfinity={handleTriggerPlayerInfinity}
          onTriggerDodge={handleTriggerDodge}
          onTriggerJump={handleTriggerJump}
          onManualSave={handleManualSave}
          onReturnToMenu={handleReturnToMenu}
          onOpenSurveillance={handleOpenSurveillance}
          onOpenTvFromSofa={handleOpenTvFromSofa}
          onStandUpFromSofa={handleStandUpFromSofa}
          onEnterCityConquest={handleEnterCityConquest}
          onExitCityConquest={handleExitCityConquest}
          onOpenCityConquestCommand={handleOpenCityConquestCommand}
          onOpenCityConquestEconomy={handleOpenCityConquestEconomy}
          onOpenMilitaryBase={handleOpenMilitaryBase}
          onOpenSoldierControl={handleOpenSoldierControl}
          onOpenCitadelElevator={handleOpenCitadelElevator}
          onVirtualMove={handleVirtualMove}
          onVirtualSprint={handleVirtualSprint}
          onLookDelta={handleLookDelta}
          registerFeedCanvas={handleRegisterWatcherFeed}
          onSurveillanceFocusMode={handleSurveillanceFocusMode}
          onDismissSurveillance={handleDismissSurveillance}
          onEditorSelectBuilding={handleEditorSelectBuilding}
          onEditorNudge={handleEditorNudge}
          onEditorRotate={handleEditorRotate}
          onEditorConfirm={handleEditorConfirm}
          onEditorCancel={handleEditorCancel}
        />
      )}

      {activeShop && (
        <ShopModal
          shopType={activeShop.shopType}
          npcNameAr={activeShop.npcNameAr}
          buildingNameAr={activeShop.buildingNameAr}
          coins={hud.coins}
          playerLevel={hud.level}
          shadowShards={hud.shadowShards}
          hp={hud.hp}
          maxHp={hud.maxHp}
          inventory={hud.inventory}
          equipped={hud.equipped}
          shadows={hud.shadows}
          missions={engineRef.current?.getCityMissions() ?? []}
          ownedHouses={hud.ownedHouses ?? []}
          activeHomeId={hud.activeHomeId ?? 'default'}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          onBuyItem={(itemId, consumeImmediately, quantity) =>
            engineRef.current?.buyShopItem(itemId, consumeImmediately, quantity)
          }
          onBuyHouse={(houseId) => {
            const res = engineRef.current?.buyHouse(houseId) ?? {
              ok: false,
              messageAr: 'تعذر إتمام شراء المنزل حالياً.',
            };
            if (res.ok) {
              setActiveShop(null);
              if (screen === 'playing' && !isPaused) {
                engineRef.current?.setMode('playing');
              }
              performSave(true, true);
            }
            return res;
          }}
          onSelectActiveHome={(homeId) => {
            engineRef.current?.setActiveHome(homeId);
            performSave(true, true);
          }}
          onTeleportToHouse={(houseId) => {
            handleTeleportHouse(houseId);
          }}
          onToggleEquip={handleToggleEquip}
          onUpgradeItem={(itemId) => engineRef.current?.upgradeEquipmentItem(itemId)}
          onBuyShadow={(sourceEnemyId) => {
            const res = engineRef.current?.buyShadowFromShop(sourceEnemyId) ?? {
              ok: false,
              messageAr: 'تعذر شراء الظل حالياً.',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onSellShadow={(shadowId) => {
            const res = engineRef.current?.sellShadow(shadowId, true) ?? {
              ok: false,
              coinsEarned: 0,
              messageAr: 'تعذر بيع الظل حالياً.',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onClaimMission={(missionId) => engineRef.current?.claimMissionReward(missionId)}
          onClose={() => {
            setActiveShop(null);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {activeDialogue && (
        <NpcDialogueModal
          dialogue={activeDialogue}
          onOpenShop={(shopType, npcNameAr, buildingNameAr) => {
            const block = engineRef.current?.isShopBlocked(shopType);
            if (!IS_DEVELOPER_TEST_MODE && block?.blocked) {
              setActiveDialogue(null);
              showSaveToast(`هذا المتجر مغلق بسبب احتلال حي ${block.districtAr}! حرّر الحي أولاً`);
              if (screen === 'playing' && !isPaused) {
                engineRef.current?.setMode('playing');
              }
              return;
            }
            setActiveDialogue(null);
            setActiveShop({ shopType, npcNameAr, buildingNameAr });
          }}
          onClose={() => {
            setActiveDialogue(null);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showHomeModal && (
        <PlayerHomeModal
          hp={hud.hp}
          maxHp={hud.maxHp}
          stamina={hud.stamina}
          activeHomeId={hud.activeHomeId ?? 'default'}
          ownedHouses={hud.ownedHouses ?? []}
          onRest={() => engineRef.current?.restAtHome()}
          onOpenWardrobe={() => {
            setShowHomeModal(false);
            setShowInventory(true);
            engineRef.current?.setMode('paused');
          }}
          onOpenTvCameras={() => {
            setShowHomeModal(false);
            engineRef.current?.setTvCameraChannel('master-gate');
            setShowTvModal(true);
            engineRef.current?.setMode('paused');
          }}
          onOpenFridge={() => {
            setShowHomeModal(false);
            setShowFridgeModal(true);
            engineRef.current?.setMode('paused');
          }}
          onOpenGateGuards={() => {
            setShowHomeModal(false);
            setShowGateGuardModal(true);
            engineRef.current?.setMode('paused');
          }}
          onOpenRealEstateShop={() => {
            setShowHomeModal(false);
            setActiveShop({
              shopType: 'houses',
              npcNameAr: 'المهندس سامر',
              buildingNameAr: 'المتجر',
            });
            engineRef.current?.setMode('paused');
          }}
          onSaveProgress={() => performSave(false)}
          onClose={() => {
            setShowHomeModal(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showFridgeModal && (
        <FridgeModal
          hp={hud.hp}
          maxHp={hud.maxHp}
          inventory={hud.inventory}
          onEatFromFridge={(itemId) => {
            engineRef.current?.eatFoodFromFridge(itemId);
            performSave(true, true);
          }}
          onClose={() => {
            setShowFridgeModal(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showTvModal && (
        <TvCameraModal
          activeChannelId={hud.activeTvCameraId ?? 'master-gate'}
          isSitting={Boolean(hud.isSitting)}
          sittingFloor={hud.sittingFloor ?? null}
          registerFeedCanvas={handleRegisterWatcherFeed}
          onSelectChannel={(channelId) => {
            engineRef.current?.setTvCameraChannel(channelId);
          }}
          onStandUp={() => {
            engineRef.current?.standUpFromSofa();
          }}
          onClose={() => {
            setShowTvModal(false);
            engineRef.current?.setTvCameraChannel('watcher-auto');
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showGateGuardModal && (
        <GateGuardModal
          shadows={hud.shadows}
          assignedGuardIds={hud.masterGateGuardShadowIds ?? [null, null]}
          onAssignGuards={(slot0, slot1) => {
            engineRef.current?.setMasterGateGuards(slot0, slot1);
            performSave(true, true);
          }}
          onClose={() => {
            setShowGateGuardModal(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showInventory && (
        <InventoryModal
          inventory={hud.inventory}
          equipped={hud.equipped}
          coins={hud.coins}
          hp={hud.hp}
          maxHp={hud.maxHp}
          level={hud.level}
          xp={hud.xp}
          xpToNextLevel={hud.xpToNextLevel}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          onToggleEquip={handleToggleEquip}
          onUseItem={handleUseItem}
          onSellItem={handleSellItem}
          onAutoAssignShadows={() => {
            engineRef.current?.autoAssignShadows();
            performSave(true, true);
          }}
          onClose={() => {
            setShowInventory(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showRagnaTokenModal && (() => {
        const ownedSwords = hud.inventory.filter((i) => i.category === 'sword');
        const ownedShadows = hud.shadows;
        const tokenCount = hud.inventory
          .filter((i) => i.id === RAGNA_TOKEN_ID)
          .reduce((sum, i) => sum + Math.max(1, i.quantity ?? 1), 0);
        const closeTokenModal = () => {
          setShowRagnaTokenModal(false);
          if (screen === 'playing' && !isPaused) {
            engineRef.current?.setMode('playing');
          }
        };
        return (
          <div
            dir="rtl"
            className="fixed inset-0 z-45 flex items-center justify-center p-4 bg-[#07050a]/95"
          >
            <div className="w-full max-w-2xl bg-[#120b10] border border-[#f43f5e]/70 rounded-2xl shadow-[0_0_45px_rgba(225,29,72,0.38)] overflow-hidden flex flex-col max-h-[86vh]">
              <div className="px-5 py-4 bg-gradient-to-l from-[#3b0714] via-[#1c0810] to-[#110c14] border-b border-[#f43f5e]/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#4c0519] border border-[#f43f5e]/80 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-[#fda4af]" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h2 className="font-display text-lg font-extrabold text-[#ffe4e6] truncate">
                      استخدام رمز راغنا · RAGNA TOKEN (×2)
                    </h2>
                    <span className="text-xs text-[#fda4af]">
                      اختر سيفاً واحداً أو ظلاً واحداً لمضاعفة قوته ×2 (الرصيد: {tokenCount})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeTokenModal}
                  aria-label="إغلاق"
                  className="w-9 h-9 rounded-lg bg-[#290b15] hover:bg-[#3f1020] border border-[#f43f5e]/40 flex items-center justify-center text-[#fecdd3] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#fde68a]">
                    <Sword className="w-4 h-4 text-[#f43f5e]" />
                    <span>السيوف المملوكة ({ownedSwords.length})</span>
                  </div>
                  {ownedSwords.length === 0 ? (
                    <div className="p-3 rounded-xl bg-[#191116] border border-[#f5f0e8]/10 text-xs text-[#9e9484]">
                      لا تملك أي سيوف حالياً.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ownedSwords.map((sword) => {
                        const currentDmg = getEffectiveSwordDamage(sword);
                        const nextDmg = currentDmg * 2;
                        const mult = sword.powerMultiplier ?? 1;
                        return (
                          <button
                            key={sword.id}
                            type="button"
                            disabled={!IS_DEVELOPER_TEST_MODE && tokenCount <= 0}
                            onClick={() => {
                              const res = engineRef.current?.applyRagnaTokenToTarget('sword', sword.id);
                              if (res?.ok) {
                                performSave(true, true);
                                closeTokenModal();
                              }
                            }}
                            className="p-3 rounded-xl bg-[#1a0f15] hover:bg-[#2a141f] border border-[#f43f5e]/45 hover:border-[#f43f5e] text-right flex flex-col gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#f5f0e8] truncate">
                                {sword.nameAr}
                                {sword.upgradeLevel ? ` +${sword.upgradeLevel}` : ''}
                              </span>
                              {mult > 1 && (
                                <span className="px-1.5 py-0.5 rounded bg-[#4c0519] border border-[#f43f5e]/70 text-[10px] font-mono-tabular font-extrabold text-[#fda4af]">
                                  ×{mult}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#fda4af]">
                              {currentDmg.toLocaleString('en-US')} ←{' '}
                              <span className="font-extrabold text-[#86efac]">
                                {nextDmg.toLocaleString('en-US')} ضرر (×2)
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#e9d5ff]">
                    <Ghost className="w-4 h-4 text-[#c084fc]" />
                    <span>الظلال المملوكة ({ownedShadows.length})</span>
                  </div>
                  {ownedShadows.length === 0 ? (
                    <div className="p-3 rounded-xl bg-[#191116] border border-[#f5f0e8]/10 text-xs text-[#9e9484]">
                      لا تملك أي ظلال حالياً.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ownedShadows.map((shadow) => {
                        const mult = Math.max(1, shadow.powerMultiplier ?? 1);
                        const currentAtk = Math.round(shadow.attackPower * mult);
                        const nextAtk = currentAtk * 2;
                        return (
                          <button
                            key={shadow.id}
                            type="button"
                            disabled={!IS_DEVELOPER_TEST_MODE && tokenCount <= 0}
                            onClick={() => {
                              const res = engineRef.current?.applyRagnaTokenToTarget('shadow', shadow.id);
                              if (res?.ok) {
                                performSave(true, true);
                                closeTokenModal();
                              }
                            }}
                            className="p-3 rounded-xl bg-[#150f1d] hover:bg-[#231630] border border-[#a855f7]/45 hover:border-[#f43f5e] text-right flex flex-col gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#f5f0e8] truncate">
                                {shadow.nameAr}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#2d102a] border border-[#c084fc]/60 text-[10px] font-extrabold text-[#f5d0fe]">
                                {shadow.rank}
                                {mult > 1 ? ` · ×${mult}` : ''}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#d8b4fe]">
                              {currentAtk.toLocaleString('en-US')} ←{' '}
                              <span className="font-extrabold text-[#86efac]">
                                {nextAtk.toLocaleString('en-US')} هجوم (×2)
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 bg-[#0c070b] border-t border-[#f43f5e]/25 flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#cbd5e1]">
                  يُستهلك الرمز تلقائياً عند التطبيق ويُحفظ التقدم فوراً.
                </span>
                <button
                  type="button"
                  onClick={closeTokenModal}
                  className="px-4 py-2 rounded-lg bg-[#24131c] hover:bg-[#361a28] border border-[#f43f5e]/40 text-xs font-bold text-[#ffe4e6] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {showShadowEvolution && (
        <ShadowEvolutionModal
          shadows={hud.shadows}
          shadowShards={hud.shadowShards}
          coins={hud.coins}
          inventory={hud.inventory}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          summonedShadowIds={hud.summonedShadowIds}
          equippedShadowId={hud.equippedShadowId}
          onUpgradeToS={(shadowId) => {
            const res = engineRef.current?.upgradeShadowToSWithShards(shadowId) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onUpgradeNebulaWing={(shadowId) => {
            const res = engineRef.current?.upgradeNebulaWingRankWithShards(shadowId) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onMergeShadows={(primaryId, secondaryId) => {
            const res = engineRef.current?.mergeShadowsWithShards(primaryId, secondaryId) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onEvolveToK={(shadowId) => {
            const res = engineRef.current?.evolveDarknessKingToKWithShards(shadowId) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onUnlockSasukeShadow={() => {
            const res = engineRef.current?.unlockSasukeShadowFromShop() ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onClose={() => {
            setShowShadowEvolution(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showWarCommander && hud.kingdomWar && engineRef.current && (
        <WarCommanderModal
          war={hud.kingdomWar}
          coins={hud.coins}
          shadowShards={hud.shadowShards}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          upgradeInfo={engineRef.current.getWarCommanderUpgradeInfo()}
          onSummonCommander={() => {
            const res = engineRef.current?.summonWarCommander() ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onUpgradeCommander={(mode) => {
            const res = engineRef.current?.upgradeWarCommander(mode) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onClose={() => {
            setShowWarCommander(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showPlayerRank && hud.playerRank && (
        <PlayerRankModal
          playerRank={hud.playerRank}
          onClose={() => {
            setShowPlayerRank(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showShadows && (
        <ShadowsModal
          shadows={hud.shadows}
          summonedShadowIds={hud.summonedShadowIds}
          equippedShadowId={hud.equippedShadowId}
          coins={hud.coins}
          shadowShards={hud.shadowShards}
          playerLevel={hud.level}
          inventory={hud.inventory}
          infiniteCoins={hud.infiniteCoins ?? true}
          isOwner={isVerifiedOwner}
          onToggleSummon={(shadowId) => {
            const startedSummon = engineRef.current?.toggleSummonShadow(shadowId);
            performSave(true, true);
            if (startedSummon) {
              setShowShadows(false);
              setIsPaused(false);
              engineRef.current?.setMode('playing');
            }
          }}
          onEquipShadow={(shadowId) => {
            engineRef.current?.equipShadow(shadowId);
            performSave(true, true);
          }}
          onUpgradeShadow={(shadowId) => {
            engineRef.current?.upgradeShadow(shadowId);
            performSave(true, true);
          }}
          onAutoAssign={() => {
            const res = engineRef.current?.autoAssignShadows() ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onUpgradeNebulaWing={(shadowId) => {
            const res = engineRef.current?.upgradeNebulaWingRankWithShards(shadowId) ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onUnlockSasukeShadow={() => {
            const res = engineRef.current?.unlockSasukeShadowFromShop() ?? {
              ok: false,
              messageAr: 'المحرك غير جاهز بعد',
            };
            if (res.ok) performSave(true, true);
            return res;
          }}
          onClose={() => {
            setShowShadows(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showPreBossGift && (
        <PreBossGiftModal
          onClaim={(equipImmediately) => {
            engineRef.current?.claimPreBossChest(equipImmediately);
            setShowPreBossGift(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
          onClose={() => {
            setShowPreBossGift(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {bossRewards && (
        <BossRewardModal
          rewards={bossRewards}
          onOpenInventory={() => {
            setBossRewards(null);
            setShowInventory(true);
            engineRef.current?.setMode('paused');
          }}
          onClose={() => {
            setBossRewards(null);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showCityConquestCommand && hud.cityConquest && (
        <CityConquestCommandModal
          conquest={hud.cityConquest}
          shadows={hud.shadows}
          onAssignShadowStation={(shadowId, station, targetX, targetZ) => {
            engineRef.current?.assignConquestShadowStation(shadowId, station, targetX, targetZ);
            performSave(true, true);
          }}
          onAssignAllShadowsStation={(station, targetX, targetZ) => {
            engineRef.current?.assignAllConquestShadowsStation(station, targetX, targetZ);
            performSave(true, true);
          }}
          onUnassignShadow={(shadowId) => {
            engineRef.current?.unassignConquestShadow(shadowId);
            performSave(true, true);
          }}
          onSetArmyFormation={(formation) => {
            engineRef.current?.setConquestArmyFormation(formation);
            performSave(true, true);
          }}
          onSetArmyOrder={(order, customTarget) => {
            engineRef.current?.setConquestArmyOrder(order, customTarget);
            performSave(true, true);
          }}
          onAssignArmyUnitStation={(unitId, station, targetX, targetZ) => {
            engineRef.current?.assignConquestArmyUnitStation(unitId, station, targetX, targetZ);
            performSave(true, true);
          }}
          onClose={() => {
            setShowCityConquestCommand(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showCityConquestEconomy && hud.cityConquest && (
        <CityConquestEconomyModal
          conquest={hud.cityConquest}
          playerCoins={hud.coins}
          isOwner={isVerifiedOwner}
          initialTab={cityAdminInitialTab}
          onSetTaxRate={(rate) => {
            engineRef.current?.setConquestTaxRate(rate);
            performSave(true, true);
          }}
          onCollectTreasury={() => {
            engineRef.current?.collectConquestTreasuryToCoins();
            performSave(true, true);
          }}
          onUpgradePalace={() => {
            engineRef.current?.upgradeConquestPalace();
            performSave(true, true);
          }}
          onBuyWallTier={(tier) => {
            engineRef.current?.buyConquestWallTier(tier);
            performSave(true, true);
          }}
          onBuyHouse={(subtype) => {
            engineRef.current?.buyConquestHouse(subtype);
            performSave(true, true);
          }}
          onBuyShop={(subtype) => {
            engineRef.current?.buyConquestShop(subtype);
            performSave(true, true);
          }}
          onUnlockCityEditor={() => {
            engineRef.current?.unlockCityConquestEditor();
            performSave(true, true);
          }}
          onStartCityEditor={(buildingId) => {
            setShowCityConquestEconomy(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
            engineRef.current?.startCityConquestEditor(buildingId);
          }}
          onClose={() => {
            setShowCityConquestEconomy(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showCityManagement && hud.rawCityLife && (
        <CityManagementModal
          life={hud.rawCityLife}
          playerCoins={hud.coins}
          infiniteCoins={hud.infiniteCoins}
          militaryBudgetCoins={hud.militaryBase?.militaryBudgetCoins ?? 0}
          onCollectTreasury={() => {
            engineRef.current?.collectRawCityTreasury();
            performSave(true, true);
          }}
          onWithdrawTreasury={(amountOrAll) => {
            engineRef.current?.withdrawRawCityTreasury(amountOrAll);
            performSave(true, true);
          }}
          onSetTaxRatePct={(pct) => {
            engineRef.current?.setRawCityTaxRatePct(pct);
            performSave(true, true);
          }}
          onBuildExtraHouse={() => {
            engineRef.current?.buildRawCityExtraHouse();
            performSave(true, true);
          }}
          onClose={() => {
            setShowCityManagement(false);
            engineRef.current?.setCityManagementDashboardOpen(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showMilitaryBase && hud.militaryBase && (
        <MilitaryCommandModal
          military={hud.militaryBase}
          citizens={hud.rawCityLife?.citizens ?? []}
          ownedShadows={hud.shadows}
          playerCoins={hud.coins}
          infiniteCoins={Boolean(hud.infiniteCoins)}
          evacuationReasonAr={hud.rawCityLife?.emergencyReasonAr ?? null}
          initialTab={militaryBaseInitialTab}
          onBuyStockItem={(kind, id, qty) => {
            engineRef.current?.buyMilitaryStockItem(kind, id, qty);
            performSave(true, true);
          }}
          onUpgradeDrills={() => {
            engineRef.current?.upgradeMilitaryDrills();
            performSave(true, true);
          }}
          onRecruitCitizen={(cid, nameAr, distAr, wId, gId, post) => {
            engineRef.current?.recruitMilitaryCitizen(cid, nameAr, distAr, wId, gId, post);
            performSave(true, true);
          }}
          onAssignSoldierPost={(sId, post) => {
            engineRef.current?.assignMilitarySoldierPost(sId, post);
            performSave(true, true);
          }}
          onReequipSoldier={(sId, wId, gId) => {
            engineRef.current?.reequipMilitarySoldier(sId, wId, gId);
            performSave(true, true);
          }}
          onTrainSoldierManual={(sId) => {
            engineRef.current?.trainMilitarySoldierManual(sId);
            performSave(true, true);
          }}
          onDeploySoldiers={(ids, mType, tId) => {
            engineRef.current?.deployMilitarySoldiers(ids, mType, tId);
            performSave(true, true);
          }}
          onRecallSoldiers={(ids) => {
            engineRef.current?.recallMilitarySoldiers(ids);
            performSave(true, true);
          }}
          onAssignShadow={(shId, post) => {
            engineRef.current?.assignMilitaryShadow(shId, post);
            performSave(true, true);
          }}
          onRemoveShadow={(shId) => {
            engineRef.current?.removeMilitaryShadow(shId);
            performSave(true, true);
          }}
          onLaunchMissile={(mId, tId) => {
            engineRef.current?.launchMilitaryMissile(mId, tId);
            performSave(true, true);
          }}
          onLaunchManualDefense={(mId, opts) => {
            engineRef.current?.launchManualDefenseMissile(mId, opts);
            performSave(true, true);
          }}
          onTriggerAttackEvent={(bId) => {
            engineRef.current?.triggerMilitaryAttackEventTest(bId);
            performSave(true, true);
          }}
          onRepairBuilding={(bId) => {
            engineRef.current?.repairMilitaryBuilding(bId);
            performSave(true, true);
          }}
          onToggleGateLock={() => {
            engineRef.current?.toggleMilitaryGateLock();
            performSave(true, true);
          }}
          onSetAutoDefense={(en) => {
            engineRef.current?.setMilitaryAutoDefense(en);
            performSave(true, true);
          }}
          onSelectTarget={(tId) => engineRef.current?.selectMilitaryTarget(tId)}
          onSelectCityZone={(bId) => engineRef.current?.selectMilitaryCityZone(bId)}
          onSelectMissile={(mId) => engineRef.current?.selectMilitaryMissile(mId)}
          onSetAudioSettings={(vol, muted) => {
            engineRef.current?.setMilitaryAudioSettings(vol, muted);
            performSave(true, false);
          }}
          onToggleEvacuation={(active) => {
            engineRef.current?.toggleMilitaryEvacuation(active);
            performSave(true, true);
          }}
          onSetOpenDrawer={handleSetOpenMilitaryDrawer}
          onTakeArmoryItem={(kind, id, qty) => {
            engineRef.current?.takeMilitaryArmoryItem(kind, id, qty);
            performSave(true, true);
          }}
          onReturnArmoryItem={(kind, id, qty) => {
            engineRef.current?.returnMilitaryArmoryItem(kind, id, qty);
            performSave(true, true);
          }}
          onReorderArmoryItem={(kind, id, dir) => {
            engineRef.current?.reorderMilitaryArmoryItem(kind, id, dir);
            performSave(true, false);
          }}
          onAutoSortArmory={(kind) => {
            engineRef.current?.autoSortMilitaryArmory(kind);
            performSave(true, false);
          }}
          onPinDrawer={(drawerId) => {
            engineRef.current?.pinMilitaryArmoryDrawer(drawerId);
            performSave(true, false);
          }}
          onBuildOrUpgradeFacility={(fId) => {
            engineRef.current?.buildOrUpgradeMilitaryFacility(fId);
            performSave(true, true);
          }}
          onAdjustFacilityStaff={(fId, delta) => {
            engineRef.current?.adjustMilitaryFacilityStaff(fId, delta);
            performSave(true, false);
          }}
          onToggleFacilityActive={(fId) => {
            engineRef.current?.toggleMilitaryFacilityActive(fId);
            performSave(true, true);
          }}
          onPayPayroll={() => {
            engineRef.current?.payMilitaryPayroll();
            performSave(true, true);
          }}
          onDepositBudget={(amount) => {
            engineRef.current?.depositMilitaryBudget(amount);
            performSave(true, true);
          }}
          onClearAlarm={() => {
            engineRef.current?.clearMilitaryAlarm();
            performSave(true, true);
          }}
          onSetManualStrikeTarget={(target) => {
            engineRef.current?.setMilitaryManualStrikeTarget(target);
            performSave(true, false);
          }}
          onLaunchManualCoordinateStrike={(mId, target) => {
            engineRef.current?.launchMilitaryManualCoordinateStrike(mId, target);
            performSave(true, true);
          }}
          registerMonitorCanvas={handleRegisterMilitaryMonitor}
          onAdjustMonitorCamera={(opts) => {
            engineRef.current?.adjustMilitaryMonitorCamera(opts);
          }}
          onBuyBuildingMaterial={(matId, qty) => {
            engineRef.current?.buyMilitaryBuildingMaterial(matId, qty);
            performSave(true, true);
          }}
          onRepairOrRebuildBuilding={(bId) => {
            engineRef.current?.repairOrRebuildMilitaryBuilding(bId);
            performSave(true, true);
          }}
          onUpgradeBuilding={(bId) => {
            engineRef.current?.upgradeMilitaryBuilding(bId);
            performSave(true, true);
          }}
          onOpenSoldierControl={() => {
            setShowMilitaryBase(false);
            engineRef.current?.setOpenMilitaryArmoryDrawer(null);
            engineRef.current?.setMilitaryBaseDashboardOpen(false);
            setShowSoldierControl(true);
            engineRef.current?.setMode('paused');
          }}
          onClose={() => {
            setShowMilitaryBase(false);
            engineRef.current?.setOpenMilitaryArmoryDrawer(null);
            engineRef.current?.setMilitaryBaseDashboardOpen(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showSoldierControl && hud.militaryBase && (
        <SoldierControlModal
          military={hud.militaryBase}
          playerCoins={hud.coins}
          infiniteCoins={Boolean(hud.infiniteCoins)}
          onSetSoldiersAccompany={(soldierIds, accompany) => {
            engineRef.current?.setMilitarySoldiersAccompany(soldierIds, accompany);
            performSave(true, true);
          }}
          onSetCompanionOrder={(order) => {
            engineRef.current?.setMilitaryCompanionOrder(order);
            performSave(true, true);
          }}
          onRecallAllCompanions={() => {
            engineRef.current?.recallAllMilitaryCompanions();
            performSave(true, true);
          }}
          onTrainSoldierManual={(soldierId) => {
            engineRef.current?.trainMilitarySoldierManual(soldierId);
            performSave(true, true);
          }}
          onOpenMilitaryRecruit={() => {
            setShowSoldierControl(false);
            setMilitaryBaseInitialTab('soldiers');
            setShowMilitaryBase(true);
            engineRef.current?.setMilitaryBaseDashboardOpen(true);
            engineRef.current?.setMode('paused');
          }}
          onClose={() => {
            setShowSoldierControl(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showDailyMissions && hud.dailyMissions && (
        <DailyMissionsModal
          dailyMissions={hud.dailyMissions}
          onClaimMission={(missionId) => {
            const res = engineRef.current?.claimDailyMissionReward(missionId);
            if (res?.ok) {
              performSave(true, true);
            }
          }}
          onClose={() => {
            setShowDailyMissions(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showMap && (
        <CityMapModal
          hud={hud}
          onTeleport={handleTeleport}
          onTeleportBuilding={handleTeleportBuilding}
          onTeleportHouse={handleTeleportHouse}
          onEnterCityConquest={handleEnterCityConquest}
          onExitCityConquest={handleExitCityConquest}
          onOpenMilitaryBase={() => {
            setShowMap(false);
            setMilitaryBaseInitialTab('command');
            setShowMilitaryBase(true);
            engineRef.current?.setMilitaryBaseDashboardOpen(true);
            engineRef.current?.setMode('paused');
          }}
          onClose={() => {
            setShowMap(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          hasSave={Boolean(existingSave)}
          onResetSave={handleResetSave}
          onReplayIntro={handleReplayIntro}
          playerId={activePlayerId}
          cloudUser={cloudUser}
          cloudStatus={cloudStatus}
          cloudAuthBusy={cloudAuthBusy}
          cloudAuthError={cloudAuthError}
          cloudAuthSuccess={cloudAuthSuccess}
          isFirebaseConfigured={isCloudAuthAvailable}
          isOwner={isVerifiedOwner}
          hasBackupAvailable={hasLocalBackup || hasCloudBackup}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onSyncNow={handleSyncNow}
          onRestoreBackup={handleRestoreBackup}
          onExportBackup={handleExportBackup}
          onImportBackupText={handleImportBackupText}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showRedeemModal && (() => {
        const uid = cloudUser?.uid;
        const uidSave =
          uid && existingSave && !isForeignFirebaseUid(existingSave.playerId, uid)
            ? existingSave
            : uid
              ? loadSaveDataForUid(uid)
              : null;
        const normSaveRedeem = normalizeRedeemState(uidSave?.redeemState);
        const nowMs = Date.now();
        const combinedCodes = Array.from(
          new Set<string>([
            ...accountRedeemedCodes,
            ...(screen === 'playing' && uid && !isForeignFirebaseUid(existingSave?.playerId, uid)
              ? hud.redeemedCodes ?? []
              : []),
            ...normSaveRedeem.redeemedCodes,
          ]),
        );
        const activeBonuses =
          screen === 'playing'
            ? {
                coinsBoost2xRemainingSec: hud.coinsBoost2xRemainingSec ?? 0,
                xpBoost2xRemainingSec: hud.xpBoost2xRemainingSec ?? 0,
                luckBoost2xRemainingSec: hud.luckBoost2xRemainingSec ?? 0,
                powerBoost50RemainingSec: hud.powerBoost50RemainingSec ?? 0,
                damageBoost25RemainingSec: hud.damageBoost25RemainingSec ?? 0,
                lifelongCoinBonusPct: hud.lifelongCoinBonusPct ?? 0,
                temporaryInfinityRemainingSec: hud.temporaryInfinityRemainingSec ?? 0,
                temporaryGojoOutfitRemainingSec: hud.temporaryGojoOutfitRemainingSec ?? 0,
              }
            : {
                coinsBoost2xRemainingSec: uidSave?.coinsBoost2xRemainingSec ?? 0,
                xpBoost2xRemainingSec: uidSave?.xpBoost2xRemainingSec ?? 0,
                luckBoost2xRemainingSec: normSaveRedeem.luckBoost2xRemainingSec,
                powerBoost50RemainingSec: normSaveRedeem.powerBoost50RemainingSec,
                damageBoost25RemainingSec: normSaveRedeem.damageBoost25RemainingSec,
                lifelongCoinBonusPct: normSaveRedeem.lifelongCoinBonusPct,
                temporaryInfinityRemainingSec: Math.max(
                  0,
                  Math.ceil((normSaveRedeem.temporaryInfinityExpiresAtMs - nowMs) / 1000),
                ),
                temporaryGojoOutfitRemainingSec: Math.max(
                  0,
                  Math.ceil((normSaveRedeem.temporaryGojoOutfitExpiresAtMs - nowMs) / 1000),
                ),
              };
        return (
          <RedeemCodesModal
            cloudUser={cloudUser}
            cloudAuthBusy={cloudAuthBusy}
            cloudAuthError={cloudAuthError}
            cloudAuthSuccess={cloudAuthSuccess}
            isFirebaseConfigured={isCloudAuthAvailable}
            redeemedCodes={combinedCodes}
            redeemHistory={
              accountRedeemHistory.length > 0
                ? accountRedeemHistory
                : normSaveRedeem.redeemHistory ?? []
            }
            activeBonuses={activeBonuses}
            onSignInGoogle={handleSignInGoogle}
            onSubmitCode={handleSubmitRedeemCode}
            onClose={() => {
              setShowRedeemModal(false);
              if (screen === 'playing' && !isPaused) {
                engineRef.current?.setMode('playing');
              }
            }}
          />
        );
      })()}

      {showPrivateMapModal && (
        <PrivateMapModal
          onEnterPrivateMap={(session) => {
            void handleEnterPrivateMap(session);
          }}
          onClose={() => {
            setShowPrivateMapModal(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {isVerifiedOwner && showOwnerAdmin && (
        <OwnerAdminModal
          hud={hud}
          ownerEmail={OWNER_EMAIL}
          syncedCatalogCount={syncedCatalogCount}
          onToggleGodMode={(enabled) => {
            engineRef.current?.setOwnerGodMode(enabled);
          }}
          onFullRestore={() => {
            engineRef.current?.adminFullRestore();
          }}
          onGrantShards={(amount) => {
            engineRef.current?.adminGrantShards(amount);
          }}
          onGrantLevels={(levels) => {
            engineRef.current?.adminGrantLevels(levels);
          }}
          onResetCooldowns={() => {
            engineRef.current?.adminResetCooldowns();
          }}
          onResyncCatalog={() => {
            const res = engineRef.current?.adminResyncOwnerCatalog();
            if (res?.changed && auth?.currentUser) {
              void syncOwnerAdminDocInFirestore(
                auth.currentUser,
                getAllCatalogItems().map((item) => item.id),
              );
            }
            performSave(true, true);
          }}
          onOpenDeveloperStudio={() => {
            setShowOwnerAdmin(false);
            setShowDeveloperStudio(true);
            engineRef.current?.setMode('paused');
          }}
          onClose={() => {
            setShowOwnerAdmin(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showDeveloperStudio && (
        <DeveloperStudioModal
          session={collabSession}
          cloudOwnerVerified={isVerifiedOwner}
          onGoogleOwnerLogin={handleGoogleOwnerCollabLogin}
          onSessionChange={setCollabSession}
          onTestDraftMap={handleTestDraftMap}
          onGetPlayerCoords={() => engineRef.current?.getPlayerCoordinates() ?? null}
          onClose={() => {
            setShowDeveloperStudio(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {showCitadelElevator && hud.citadel && (
        <CitadelElevatorModal
          citadel={hud.citadel}
          playerRankId={hud.playerRank?.currentRank ?? 'K+'}
          onSelectFloor={(floor) => {
            const ok = engineRef.current?.teleportToCitadelFloor(floor);
            if (ok) {
              setShowCitadelElevator(false);
              if (screen === 'playing' && !isPaused) {
                engineRef.current?.setMode('playing');
              }
              performSave(true, true);
            }
          }}
          onClose={() => {
            setShowCitadelElevator(false);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}

      {citadelPuzzleFloor !== null && (
        <CitadelPuzzleModal
          floor={citadelPuzzleFloor}
          secretClaimed={Boolean(
            hud.citadel?.claimedSecretFloors.includes(citadelPuzzleFloor),
          )}
          onSubmitAnswer={(floor, choiceIndex) => {
            const res = engineRef.current?.submitCitadelPuzzleAnswer(floor, choiceIndex) ?? {
              correct: false,
              messageAr: 'تعذر التحقق من الإجابة حالياً.',
            };
            if (res.correct) {
              performSave(true, true);
            }
            return res;
          }}
          onClose={() => {
            setCitadelPuzzleFloor(null);
            if (screen === 'playing' && !isPaused) {
              engineRef.current?.setMode('playing');
            }
          }}
        />
      )}
    </div>
  );
}
