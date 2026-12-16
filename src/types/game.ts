export type GraphicsQuality = 'low' | 'high' | 'ultra';
export type TimeOfDay = 'dawn' | 'noon' | 'golden' | 'dusk';
export type ControlMode = 'auto' | 'pc' | 'mobile';
export type MovementState = 'idle' | 'walk' | 'run' | 'jump' | 'dodge';
export type SurfaceMaterial = 'stone' | 'asphalt' | 'wood' | 'grass';

export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type ItemCategory =
  | 'hoodie'
  | 'shirt'
  | 'pants'
  | 'shoes'
  | 'sword'
  | 'crown'
  | 'food'
  | 'material'
  | 'other';

export interface ItemStats {
  defense?: number;
  damage?: number;
  attackSpeed?: number;
  healHp?: number;
  staminaRestore?: number;
  upgradeBonus?: number;
  speedBonusPct?: number;
  bonusHp?: number;
  defensePct?: number;
  attackPowerPct?: number;
  swordDamagePct?: number;
  specialEnergyPct?: number;
  hpMultiplier?: number;
  fixedMaxHp?: number;
  maxHpBonusPct?: number;
  weightKg: number;
}

export interface SwordAbilitySpec {
  id:
    | 'jump-combo'
    | 'lunge'
    | 'crescent-wave'
    | 'whirlwind'
    | 'guardian-execution'
    | 'brooks-fire-combo'
    | 'seismic-lava-smash'
    | 'crimson-blood-slash'
    | 'abyssal-void-cleave'
    | 'darkness-king-combo'
    | 'odo-sovereign-slash'
    | 'void-destroyer-cataclysm'
    | 'katana-iaido-slash'
    | 'shadow-phantom-strike'
    | 'darkness-abyss-rend'
    | 'infinity-ten-slash'
    | 'iron-chain-tempest'
    | 'dimension-cutter-rift'
    | 'sasuke-amaterasu-chidori'
    | 'ragna-heaven-inversion'
    | 'toji-inverted-spear'
    | 'elemental-lightning-thunder'
    | 'muzan-crimson-twin-storm'
    | 'totsuka-sealing-slash'
    | 'gojo-limitless-slash'
    | 'citadel-sss-sovereign-slash';
  nameAr: string;
  descriptionAr: string;
  cooldownSec: number;
  damageMultiplier: number;
}

export type HoodieAbilityId = 'guardian-anime-combo' | 'guardian-thunder';

export interface ImpactFrameSnapshot {
  key: number;
  tone:
    | 'execution'
    | 'thunder'
    | 'boss-defeat'
    | 'titan-transform'
    | 'electric-surge'
    | 'enraged'
    | 'giant-emerge'
    | 'shadow-summon'
    | 'astral-eye';
  labelAr: string;
}

export interface GameItem {
  id: string;
  name: string;
  nameAr: string;
  rarity: ItemRarity;
  rarityAr: string;
  category: ItemCategory;
  description: string;
  descriptionAr: string;
  stats: ItemStats;
  specialAbility: SwordAbilitySpec | null;
  buyPrice?: number;
  sellPrice: number;
  quantity: number;
  requiredLevel?: number;
  upgradeLevel?: number;
  maxUpgradeLevel?: number;
  citadelEnhanceCount?: number;
  citadelDamageBonusPct?: number;
  powerMultiplier?: number;
  requiredTokens?: {
    itemId: string;
    count: number;
    labelAr?: string;
  };
}

export interface EquippedGear {
  hoodieId: string | null;
  shirtId: string | null;
  pantsId: string | null;
  shoesId: string | null;
  swordId: string | null;
  crownId?: string | null;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  adaptiveQuality: boolean;
  showFpsCounter: boolean;
  shadowsEnabled: boolean;
  fov: number;
  mouseSensitivity: number;
  masterVolume: number;
  ambientVolume: number;
  timeOfDay: TimeOfDay;
  showControlHints: boolean;
  controlMode: ControlMode;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export type ShadowRank =
  | 'E'
  | 'D'
  | 'C'
  | 'B'
  | 'A'
  | 'S'
  | 'SS'
  | 'SSS'
  | 'SSS+'
  | 'K'
  | 'K+'
  | 'M'
  | 'M+'
  | 'M++'
  | 'N'
  | 'N+'
  | 'G'
  | 'G+'
  | 'T'
  | 'T+'
  | 'T++'
  | 'Z'
  | 'Z+';

export type PlayerRank = Exclude<ShadowRank, 'SSS+'>;

export interface PlayerRankSaveState {
  currentRank: PlayerRank;
  highestRankIndex: number;
  promotedAtByRank: Partial<Record<PlayerRank, number>>;
  rankUpCount: number;
}

export interface PlayerRankConditionProgress {
  key: 'shadows' | 'swordPower' | 'playerPower' | 'achievements';
  labelAr: string;
  current: number;
  required: number;
  met: boolean;
  detailAr: string;
}

export interface PlayerRankHudSnapshot {
  currentRank: PlayerRank;
  currentRankIndex: number;
  totalRanks: number;
  currentTitleAr: string;
  nextRank: PlayerRank | null;
  nextTitleAr: string | null;
  isMaxRank: boolean;
  rankUpCount: number;
  promotedAtByRank: Partial<Record<PlayerRank, number>>;
  bestSwordPower: number;
  bestSwordNameAr: string | null;
  playerPower: number;
  unlockedAchievementsCount: number;
  nextShadowCondition: {
    rank: ShadowRank;
    requiredCount: number;
    ownedCount: number;
    met: boolean;
  } | null;
  nextConditions: PlayerRankConditionProgress[];
  allNextConditionsMet: boolean;
  readyProgressPct: number;
}

export type ShadowKind = 's-combat' | 'rescue-support' | 'extracted';

export interface ShadowCompanion {
  id: string;
  sourceEnemyId: string;
  nameEn: string;
  nameAr: string;
  roleAr: string;
  rank: ShadowRank;
  rankAr: string;
  kind?: ShadowKind;
  permanentStarter?: boolean;
  isBossShadow: boolean;
  attackPower: number;
  powerMultiplier?: number;
  hp?: number;
  maxHp: number;
  level: number;
  citadelEnhanceCount?: number;
  extractedAt: number;
  evolvedToKAt?: number;
  specialEntrancePlayed?: boolean;
  accentHex: number;
  abilities?: string[];
}

export interface ActiveCombatShadowHud {
  id: string;
  nameAr: string;
  nameEn: string;
  rank: ShadowRank;
  rankAr: string;
  hp: number;
  maxHp: number;
  statusAr: string;
  isFightingBoss: boolean;
}

export type RescuePhase =
  | 'idle'
  | 'approaching'
  | 'lifting'
  | 'flying_to_gate'
  | 'healing'
  | 'pickup_return'
  | 'flying_to_battle'
  | 'landing';

export interface RescueStateSnapshot {
  active: boolean;
  phase: RescuePhase;
  progress: number;
  bannerAr: string | null;
}

export interface ShadowRemnantSnapshot {
  id: string;
  sourceEnemyId: string;
  nameEn: string;
  nameAr: string;
  rank: ShadowRank;
  rankAr: string;
  isBossShadow: boolean;
  attemptsRemaining: number;
  maxAttempts: number;
  successChancePct: number;
  alreadyOwned: boolean;
  screenX: number;
  screenY: number;
  distance: number;
}

export interface ShadowExtractionFeedback {
  key: number;
  success: boolean;
  nameAr: string;
  nameEn: string;
  rank: ShadowRank;
  rankAr: string;
  isBossShadow: boolean;
  messageAr: string;
}

export type WarMonsterType = 'fast' | 'massive' | 'ranged' | 'armored';

export type WarBossId =
  | 'war-boss-destruction'
  | 'war-boss-hunter'
  | 'war-boss-darkness';

export type GuardOrder = 'attack' | 'defend' | 'protect_gate' | 'protect_player';

export type KingdomWarPhase =
  | 'countdown'
  | 'attack_active'
  | 'rebuilding'
  | 'occupied'
  | 'victory'
  | 'liberated';

export interface PreservedWarMonsterState {
  id: string;
  type: WarMonsterType;
  districtId?: string;
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  armorReduction: number;
  attackRange: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlashTimer: number;
  targetStructureIdx: number;
  phaseOffset: number;
  alive: boolean;
  squadId?: number;
  squadSlot?: number;
  squadRole?: 'player' | 'shadows' | 'guards' | 'structures';
}

export interface PreservedWarEnemyCommanderState {
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  skillCooldown: number;
  swingTimer: number;
  telegraphTimer: number;
  telegraphPos: Vec3Tuple;
  hitFlashTimer: number;
  phaseOffset: number;
  alive: boolean;
}

export interface PreservedWarBossState {
  id: WarBossId;
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  skillCooldown: number;
  swingTimer: number;
  telegraphTimer: number;
  telegraphKind: 'none' | 'lava-smash' | 'crimson-dash' | 'dark-pillar';
  telegraphPos: Vec3Tuple;
  hitFlashTimer: number;
  targetStructureIdx: number;
  phaseOffset: number;
  alive: boolean;
  districtId?: string;
}

export interface PreservedWarProjectileState {
  pos: Vec3Tuple;
  vel: Vec3Tuple;
  damage: number;
  fromEnemy: boolean;
  life: number;
  isBoss: boolean;
}

export interface PreservedWarRemnantState {
  bossId: WarBossId;
  pos: Vec3Tuple;
  chancePct: number;
}

export interface PreservedWarGuardState {
  id: string;
  index: number;
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  attackCooldown: number;
  swingTimer: number;
  respawnTimer: number;
  phaseOffset: number;
}

export interface PreservedWarCommanderState {
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  skillCooldown: number;
  warCryCooldown: number;
  warCryBuffTimer: number;
  swingTimer: number;
  respawnTimer: number;
  phaseOffset: number;
}

export interface KingdomWarSaveState {
  wave: 1 | 2;
  phase: KingdomWarPhase;
  attackStartAtEpochMs: number;
  warningBroadcastedWave: number;
  defeatedBossIds: WarBossId[];
  bossExtractionAttemptedIds: WarBossId[];
  bossRewardClaimedIds: WarBossId[];
  guardOrder: GuardOrder;
  commanderSummoned: boolean;
  commanderLevel: number;
  commanderRank: ShadowRank;
  kingdomIntegrity: number;
  rebuildProgress: number;
  occupiedDistrictsCleared: string[];
  warOutcomeProcessedWave: number;
  attackPaused?: boolean;
  pauseStateManaged?: boolean;
  pausedCountdownRemainingMs?: number | null;
  pausedMonstersRemaining?: number | null;
  elapsedSeconds?: number;
  ambienceTimer?: number;
  spawnSequenceSeed?: number;
  preservedMonsters?: PreservedWarMonsterState[];
  preservedBosses?: PreservedWarBossState[];
  preservedProjectiles?: PreservedWarProjectileState[];
  preservedRemnants?: PreservedWarRemnantState[];
  preservedGuards?: PreservedWarGuardState[];
  preservedCommander?: PreservedWarCommanderState | null;
  level5AttackTriggered?: boolean;
  level5VictoryRewardClaimed?: boolean;
  enemyCommanderDefeated?: boolean;
  preservedEnemyCommander?: PreservedWarEnemyCommanderState | null;
}

export type KingdomDefenseWallSide = 'north' | 'east' | 'south' | 'west';

export interface PreservedFrontierRaiderState {
  id: string;
  type: WarMonsterType;
  nameAr: string;
  side: KingdomDefenseWallSide;
  pos: Vec3Tuple;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlashTimer: number;
  phaseOffset: number;
  alive: boolean;
}

export interface PreservedFrontierProjectileState {
  pos: Vec3Tuple;
  vel: Vec3Tuple;
  life: number;
}

export interface KingdomDefenseSaveState {
  raiderSeq: number;
  frontierCycleIdx: number;
  frontierSpawnTimer: number;
  totalKills: number;
  interceptedProjectiles: number;
  raiders: PreservedFrontierRaiderState[];
  frontierProjectiles: PreservedFrontierProjectileState[];
}

export interface WarBossHudEntry {
  id: WarBossId;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  hp: number;
  maxHp: number;
  defeated: boolean;
  accentColor: string;
  extractionAttempted: boolean;
  extractionChancePct: number;
}

export interface KingdomWarHudSnapshot {
  wave: 1 | 2;
  phase: KingdomWarPhase;
  attackPaused: boolean;
  countdownMs: number;
  countdownFormatted: string;
  monstersAlive: number;
  monstersTotal: number;
  bosses: WarBossHudEntry[];
  guardOrder: GuardOrder;
  guardsAlive: number;
  guardsTotal: number;
  commanderSummoned: boolean;
  commanderLevel: number;
  commanderRank: ShadowRank;
  commanderHp: number;
  commanderMaxHp: number;
  commanderAlive: boolean;
  kingdomIntegrity: number;
  rebuildProgress: number;
  occupiedDistrictsTotal: number;
  occupiedDistrictsClearedCount: number;
  occupiedDistricts: Array<{
    id: string;
    nameAr: string;
    cleared: boolean;
    enemiesAlive: number;
  }>;
  activeBannerAr: string | null;
  warningNoticeAr: string | null;
  warResultBannerAr: string | null;
  nearCommanderChamberAltar: boolean;
  level5AttackTriggered?: boolean;
  enemyCommander?: {
    nameAr: string;
    nameEn: string;
    hp: number;
    maxHp: number;
    defeated: boolean;
  } | null;
}

export type KingdomDefenseDirection =
  | 'north'
  | 'south'
  | 'east'
  | 'west'
  | 'northeast'
  | 'northwest'
  | 'southeast'
  | 'southwest';

export type ThreatLevel = 'none' | 'low' | 'medium' | 'high' | 'critical';

export interface SurveillanceAlertSnapshot {
  alertId: number;
  visible: boolean;
  threatActive: boolean;
  direction: KingdomDefenseDirection;
  directionAr: string;
  threatLevel: ThreatLevel;
  threatLevelAr: string;
  enemyCount: number;
  distanceMeters: number;
  approxLocationAr: string;
  movementSummaryAr: string;
  focusMode: 'auto' | 'north' | 'east' | 'south' | 'west';
  detectedAtEpochMs: number;
}

export interface KingdomDefenseHudSnapshot {
  wallGuardsTotal: number;
  wallGuardsRankS: number;
  wallGuardsRankSS: number;
  wallGuardsEngaged: number;
  interceptedProjectilesCount: number;
  enemiesEliminatedCount: number;
  activePerimeterThreatCount: number;
  wallTier?: CityConquestWallTier;
  wallDefenseRating?: number;
  wallShieldHp?: number;
  wallShieldMaxHp?: number;
  towerTurretsActive?: number;
  surveillance: SurveillanceAlertSnapshot;
}

export interface SaveData {
  version: number;
  playerPosition: Vec3Tuple;
  playerRotationY: number;
  cameraYaw: number;
  cameraPitch: number;
  currentDistrict: string;
  discoveredLandmarks: string[];
  playTimeSeconds: number;
  lastSavedAt: number;
  hp: number;
  maxHp: number;
  energy?: number;
  maxEnergy?: number;
  coins: number;
  xp?: number;
  level?: number;
  inventory: GameItem[];
  equipped: EquippedGear;
  starterChestOpened: boolean;
  starterChestClaimed: boolean;
  arsenalChestClaimed: boolean;
  preBossGiftOpened?: boolean;
  preBossGiftClaimed?: boolean;
  completedMissionIds?: string[];
  firstGuardianDefeated?: boolean;
  guardianClearCount?: number;
  secondBossDefeated?: boolean;
  darknessKingClearCount?: number;
  darknessKingIntroSeen?: boolean;
  sasukeClearCount?: number;
  ragnaClearCount?: number;
  elementalClearCount?: number;
  muzanGuardClearCount?: number;
  gojoClearCount?: number;
  itachiClearCount?: number;
  infinityAbilityUnlocked?: boolean;
  coinsBoost2xRemainingSec?: number;
  xpBoost2xRemainingSec?: number;
  astralTitanDefeated?: boolean;
  astralTitanClearCount?: number;
  astralTitanRewardClaimed?: boolean;
  astralTitanShadowExtracted?: boolean;
  astralTitanSavedHp?: number;
  astralTitanPortalUnlocked?: boolean;
  unlockedAchievements?: string[];
  shadows?: ShadowCompanion[];
  summonedShadowIds?: string[];
  equippedShadowId?: string | null;
  shadowShards?: number;
  claimedBossShardRewardIds?: string[];
  bossRewardRunSeq?: number;
  retiredStarterShadowIds?: string[];
  varkonShadowFirstClearAttemptUsed?: boolean;
  bossExtractionAttempts?: Record<string, number>;
  kingdomWar?: KingdomWarSaveState;
  kingdomDefense?: KingdomDefenseSaveState;
  devCoinsClaimed?: boolean;
  voidSwordShopNotified?: boolean;
  randomGates?: RandomGateSaveState;
  ownedHouses?: HouseId[];
  activeHomeId?: ActiveHomeId;
  masterGateGuardShadowIds?: [string | null, string | null];
  cityConquest?: CityConquestSaveState;
  rawCityLife?: RawCityLifeSaveState;
  militaryBase?: MilitaryBaseSaveState;
  tojiInvasion?: TojiInvasionSaveState;
  dailyMissions?: DailyMissionsSaveState;
  settings?: GameSettings;
  saveRevision?: number;
  playerId?: string;
  migratedFromLegacy?: boolean;
  pendingCloudSync?: boolean;
  explicitResetAt?: number;
  redeemState?: RedeemSaveState;
  playerRank?: PlayerRankSaveState;
  citadel?: CitadelSaveState;
}

export type RedeemShadowGrantKind =
  | { kind: 'random-rank'; rank: 'S' | 'SS' | 'SSS' }
  | { kind: 'template'; templateId: 'toji-shadow' | 'attack-titan-sss' };

export interface RedeemItemGrantSpec {
  itemId: string;
  quantity: number;
}

export interface RedeemRewardPayload {
  code: string;
  titleAr: string;
  summaryAr: string;
  coins?: number;
  shadowShards?: number;
  items?: RedeemItemGrantSpec[];
  coinsBoost2xSec?: number;
  xpBoost2xSec?: number;
  luckBoost2xSec?: number;
  powerBoost50Sec?: number;
  damageBoost25Sec?: number;
  lifelongCoinBonusPct?: number;
  houseId?: HouseId;
  temporaryInfinitySec?: number;
  temporaryGojoOutfitSec?: number;
  shadowGrant?: {
    shadowId: string;
    templateKey: 'toji' | 'attack_titan_sss' | 'random_s' | 'random_ss' | 'random_sss';
    rank: 'S' | 'SS' | 'SSS';
    nameAr: string;
    nameEn: string;
    attackPower: number;
    hp: number;
    speed: number;
    variantIndex: number;
  };
}

export interface RedeemCodeHistoryEntry {
  code: string;
  redeemedAt: number;
  titleAr: string;
  summaryAr: string;
  reward: RedeemRewardPayload;
}

export interface RedeemSaveState {
  redeemedCodes: string[];
  redeemHistory?: RedeemCodeHistoryEntry[];
  luckBoost2xRemainingSec: number;
  powerBoost50RemainingSec: number;
  damageBoost25RemainingSec: number;
  lifelongCoinBonusPct: number;
  temporaryInfinityExpiresAtMs: number;
  temporaryGojoOutfitExpiresAtMs: number;
}

export type DailyMissionDifficulty = 'easy' | 'medium' | 'hard';

export type DailyMissionMetric =
  | 'kill_monsters'
  | 'collect_resources'
  | 'combo_hits'
  | 'open_chests'
  | 'defeat_bosses'
  | 'complete_gates'
  | 'upgrade_weapons'
  | 'complete_defense'
  | 'active_play_minutes'
  | 'extract_shadow_s'
  | 'extract_shadow_k_plus';

export interface DailyMissionCounters {
  kill_monsters: number;
  collect_resources: number;
  combo_hits: number;
  open_chests: number;
  defeat_bosses: number;
  complete_gates: number;
  upgrade_weapons: number;
  complete_defense: number;
  extract_shadow_s: number;
  extract_shadow_k_plus: number;
}

export interface DailyMissionsSaveState {
  playerSeed: string;
  cycleSeq: number;
  cycleStartEpochMs: number;
  expiresAtEpochMs: number;
  missionIds: string[];
  counters: DailyMissionCounters;
  activePlaySeconds: number;
  claimedIds: string[];
}

export interface DailyMissionEntrySnapshot {
  id: string;
  titleAr: string;
  descriptionAr: string;
  difficulty: DailyMissionDifficulty;
  difficultyLabelAr: string;
  metric: DailyMissionMetric;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  canClaim: boolean;
  rewardXp: number;
  rewardCoins: number;
  rewardShadowShards: number;
}

export interface DailyMissionsHudSnapshot {
  cycleStartEpochMs: number;
  expiresAtEpochMs: number;
  remainingMs: number;
  activePlaySeconds: number;
  completedCount: number;
  claimedCount: number;
  claimableCount: number;
  totalCount: number;
  missions: DailyMissionEntrySnapshot[];
}

export interface TojiInvasionSaveState {
  triggered: boolean;
  active: boolean;
  defeated: boolean;
  rewardClaimed: boolean;
  savedHp: number;
  maxHp: number;
  elapsedSec: number;
  escalationLevel: number;
  wallBreached: boolean;
  pos: Vec3Tuple;
}

export interface TojiInvasionHudSnapshot {
  active: boolean;
  triggered: boolean;
  defeated: boolean;
  rewardClaimed: boolean;
  hp: number;
  maxHp: number;
  elapsedSec: number;
  escalationLevel: number;
  wallBreached: boolean;
  currentTargetLabelAr: string;
  specialPhase: 'none' | 'windup' | 'flash_slashes' | 'finisher';
  distance: number;
  screenX: number;
  screenY: number;
  onScreen: boolean;
}

export type CityConquestArmyRole = 'knight' | 'archer' | 'elite' | 'soldier';
export type CityConquestFormation = 'line' | 'wedge' | 'ring' | 'patrol';
export type CityConquestArmyOrder =
  | 'guard_palace'
  | 'hold_walls'
  | 'patrol_streets'
  | 'follow_player'
  | 'charge_target';
export type CityConquestStationId =
  | 'palace'
  | 'north_wall'
  | 'south_wall'
  | 'east_wall'
  | 'west_wall'
  | 'towers'
  | 'main_gate'
  | 'plaza'
  | 'follow_player'
  | 'attack_mission';
export type CityConquestTaxRate = 'low' | 'normal' | 'high' | 'extreme_200';
export type CityConquestWallTier = 'none' | 'stone' | 'reinforced' | 'royal_armored' | 'legendary';
export type CityConquestHouseSubtype =
  | 'small_house'
  | 'family_house'
  | 'large_house'
  | 'luxury_house';
export type CityConquestShopSubtype =
  | 'grocery'
  | 'bakery'
  | 'restaurant'
  | 'clothing_store'
  | 'weapon_shop'
  | 'equipment_shop'
  | 'pharmacy'
  | 'blacksmith'
  | 'building_materials'
  | 'grand_market';

export interface CityConquestPurchasedBuilding {
  id: string;
  kind: 'house' | 'shop';
  subtype: CityConquestHouseSubtype | CityConquestShopSubtype;
  nameAr: string;
  x: number;
  z: number;
  rotationY: number;
  width: number;
  depth: number;
  builtAt: number;
}

export type CityConquestUnitRank = 'S' | 'SS' | 'SSS';
export type CityConquestUnitKind =
  | 'soldier'
  | 'knight'
  | 'archer'
  | 'elite'
  | 'champion'
  | 'beast'
  | 'golem'
  | 'colossus';

export interface CityConquestArmyUnitState {
  id: string;
  nameAr: string;
  role: CityConquestArmyRole;
  rank?: CityConquestUnitRank;
  unitKind?: CityConquestUnitKind;
  station: CityConquestStationId;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
}

export interface CityConquestShadowAssignment {
  shadowId: string;
  station: CityConquestStationId;
  targetX: number;
  targetZ: number;
}

export interface CityConquestSaveState {
  conquered: boolean;
  kingHp: number;
  kingMaxHp: number;
  palaceLevel: 1 | 2 | 3;
  treasuryGold: number;
  wood: number;
  stone: number;
  taxRate: CityConquestTaxRate;
  economyLastTickAt: number;
  armyFormation: CityConquestFormation;
  armyOrder: CityConquestArmyOrder;
  customTarget: { x: number; z: number } | null;
  armyUnits: CityConquestArmyUnitState[];
  shadowAssignments: CityConquestShadowAssignment[];
  wallTier: CityConquestWallTier;
  ownedWallTiers: CityConquestWallTier[];
  purchasedBuildings: CityConquestPurchasedBuilding[];
  cityEditorUnlocked: boolean;
  citizenPopulation: number;
  citizenDeaths: number;
}

export interface CityConquestMapMarker {
  id: string;
  labelAr: string;
  kind: 'player' | 'king' | 'army' | 'shadow' | 'boss_shadow';
  roleOrRank: string;
  station: CityConquestStationId;
  x: number;
  z: number;
  hp?: number;
  maxHp?: number;
  isBossShadow?: boolean;
}

export interface CityConquestEditorSnapshot {
  active: boolean;
  selectedBuildingId: string | null;
  selectedBuildingNameAr: string | null;
  previewX: number;
  previewZ: number;
  previewRotationY: number;
  isValidPlacement: boolean;
  invalidReasonAr: string | null;
}

export interface CityConquestHudSnapshot {
  inCityConquest: boolean;
  conquered: boolean;
  rulerTitleAr: string;
  king: {
    nameAr: string;
    nameEn: string;
    hp: number;
    maxHp: number;
    defeated: boolean;
    phase: 1 | 2 | 3;
    warningAr: string | null;
  };
  palaceLevel: 1 | 2 | 3;
  treasuryGold: number;
  wood: number;
  stone: number;
  taxRate: CityConquestTaxRate;
  goldPerMin: number;
  incomePerMin: number;
  expensesPerMin: number;
  shopProfitsPerMin: number;
  taxesPerMin: number;
  palaceIncomePerMin: number;
  woodPerMin: number;
  stonePerMin: number;
  population: number;
  maxPopulation: number;
  citizenDeaths: number;
  wallTier: CityConquestWallTier;
  ownedWallTiers: CityConquestWallTier[];
  wallDefenseRating: number;
  wallDurability: number;
  purchasedBuildings: CityConquestPurchasedBuilding[];
  cityEditorUnlocked: boolean;
  editor: CityConquestEditorSnapshot;
  armyAlive: number;
  armyTotal: number;
  armyRankCounts?: { S: number; SS: number; SSS: number };
  tacticalStanceAr?: string | null;
  armyFormation: CityConquestFormation;
  armyOrder: CityConquestArmyOrder;
  customTarget: { x: number; z: number } | null;
  assignedShadowsCount: number;
  bossShadowsAssignedCount: number;
  armyUnits: CityConquestArmyUnitState[];
  shadowAssignments: CityConquestShadowAssignment[];
  mapMarkers: CityConquestMapMarker[];
  currentRoomAr: string | null;
}

export type RawCityDailyPhase = 'morning' | 'afternoon' | 'evening' | 'night';

export type RawCityCitizenStatus =
  | 'awake_home'
  | 'commuting'
  | 'working'
  | 'shopping'
  | 'playing'
  | 'socializing'
  | 'returning_home'
  | 'sleeping'
  | 'fleeing'
  | 'sheltered';

export type RawCityProfessionId =
  | 'craftsman'
  | 'florist'
  | 'textile_merchant'
  | 'fashion_designer'
  | 'scholar'
  | 'baker'
  | 'historian'
  | 'engineer'
  | 'painter'
  | 'professor'
  | 'journalist'
  | 'tour_guide'
  | 'apothecary'
  | 'librarian'
  | 'artisan'
  | 'child';

export type RawCityLedgerCategory =
  | 'tax'
  | 'shop_profit'
  | 'wage'
  | 'trade'
  | 'growth'
  | 'treasury_collect'
  | 'investment'
  | 'service_fee'
  | 'resource_prod'
  | 'expense'
  | 'build_repair';

export interface RawCityHouseState {
  id: string;
  nameAr: string;
  districtAr: string;
  doorX: number;
  doorZ: number;
  capacity: number;
  occupied: boolean;
  familyId: string | null;
  residentIds: string[];
  monthlyRentCoins: number;
  builtByPlayer?: boolean;
}

export interface RawCityFamilyState {
  id: string;
  surnameAr: string;
  houseId: string;
  headIds: string[];
  memberIds: string[];
  childIds: string[];
  sharedSavings: number;
  taxesPaidTotal: number;
}

export interface RawCityCitizenState {
  id: string;
  nameAr: string;
  roleAr: string;
  districtAr: string;
  profession: RawCityProfessionId;
  familyId: string;
  houseId: string;
  isChild: boolean;
  isFemale?: boolean;
  spouseId: string | null;
  walletCoins: number;
  lifetimeEarned: number;
  taxesPaid: number;
  spentAtShops: number;
  status: RawCityCitizenStatus;
  activeShopId: string | null;
  shopVisitStage?: 'to_door' | 'browsing' | 'at_counter' | 'exiting' | null;
  targetX: number;
  targetZ: number;
  appearance: {
    skinHex: number;
    shirtHex: number;
    pantsHex: number;
    headwear: 'hair' | 'keffiyeh' | 'hijab' | 'cap';
    headwearHex: number;
    irisHex?: number;
    hasBeard?: boolean;
    isFemale?: boolean;
  };
}

export interface RawCityShopEconomyState {
  id: string;
  nameAr: string;
  shopType: ShopType;
  districtAr: string;
  x: number;
  z: number;
  totalRevenue: number;
  totalProfit: number;
  taxPaidTotal: number;
  resourceUnits: number;
  transactionsCount: number;
  lastBuyerNameAr: string | null;
  isOpen?: boolean;
  activeVisitorsCount?: number;
  lastSaleAtMs?: number;
}

export interface RawCityLedgerEntry {
  id: string;
  seq: number;
  timestampMs: number;
  dayNumber: number;
  clockLabel: string;
  category: RawCityLedgerCategory;
  titleAr: string;
  amount: number;
  sourceAr: string;
}

export interface RawCityLifeSaveState {
  cityDay: number;
  cityClockHour: number;
  dailyPhase: RawCityDailyPhase;
  citizensTotalMoneyCollected: number;
  totalTaxesCollected: number;
  totalShopProfits: number;
  totalShopRevenue: number;
  totalCityIncome: number;
  treasuryAvailable: number;
  treasuryCollectedByPlayer: number;
  taxRatePct: number;
  totalServiceFees: number;
  totalResourceIncome: number;
  totalExpenses: number;
  todayIncome: number;
  todayExpenses: number;
  lastDayIncome: number;
  lastDayExpenses: number;
  netProfit: number;
  commercialResources: number;
  baselinePopulation: number;
  baselineIncomePerCycle: number;
  lastCycleIncome: number;
  populationGrowthPct: number;
  incomeGrowthPct: number;
  lastTaxCollectionDay: number;
  nextGrowthCheckAtMs: number;
  extraBuiltHouses: number;
  ledgerSeq: number;
  houses: RawCityHouseState[];
  families: RawCityFamilyState[];
  citizens: RawCityCitizenState[];
  shops: RawCityShopEconomyState[];
  ledger: RawCityLedgerEntry[];
}

export type MilitaryRank =
  | 'recruit'
  | 'corporal'
  | 'sergeant'
  | 'lieutenant'
  | 'captain'
  | 'major'
  | 'colonel'
  | 'general';

export type MilitaryPostId =
  | 'gate'
  | 'watchtower_nw'
  | 'watchtower_ne'
  | 'watchtower_sw'
  | 'watchtower_se'
  | 'training_yard'
  | 'command_hq'
  | 'patrol'
  | 'armory';

export type MilitaryWeaponId = 'carbine-mk1' | 'pulse-rifle' | 'heavy-railgun' | 'plasma-lance';
export type MilitaryGearId = 'kevlar-vest' | 'tactical-rig' | 'titan-exo';
export type MilitaryMissileId =
  | 'viper-tac'
  | 'bunker-buster'
  | 'iron-interceptor'
  | 'plasma-swarm'
  | 'astral-orbital';
export type MilitaryDefenseSystemId = 'auto-turret-mk1' | 'sam-interceptor' | 'aegis-shield-grid';

export type MilitaryBuildingId =
  | 'base-hq-barracks'
  | 'base-armory-silos'
  | 'base-perimeter-walls'
  | 'base-watchtowers'
  | 'city-al-yasmin'
  | 'city-souq-harir'
  | 'city-citadel'
  | 'city-jalaa'
  | 'cc-main-gate'
  | 'cc-palace-bastion'
  | 'cc-citadel-walls'
  | 'cc-commercial-quarter';

export type MilitaryBuildingMaterialId = 'stone' | 'wood' | 'steel' | 'cement';
export type MilitaryBuildingMaterialsStock = Record<MilitaryBuildingMaterialId, number>;

export type MilitaryBombardmentCityScope =
  | 'raw_city'
  | 'city_conquest'
  | 'military_base'
  | 'all_world';

export interface MilitaryManualStrikeTarget {
  cityScope: MilitaryBombardmentCityScope;
  worldX: number;
  worldZ: number;
  labelAr: string;
  buildingId?: MilitaryBuildingId;
  targetRegionId?: MilitaryTargetRegionId;
}

export type MilitaryTargetRegionId =
  | 'frontier-raiders'
  | 'crimson-outpost'
  | 'obsidian-fortress'
  | 'shadow-citadel'
  | 'city-conquest-bastion';

export interface MilitaryWeaponSpec {
  id: MilitaryWeaponId;
  nameAr: string;
  descriptionAr: string;
  price: number;
  attackBonus: number;
  range: number;
  fireRateSec: number;
  accentHex: number;
}

export interface MilitaryGearSpec {
  id: MilitaryGearId;
  nameAr: string;
  descriptionAr: string;
  price: number;
  hpBonus: number;
  defenseBonus: number;
  accentHex: number;
}

export interface MilitaryMissileSpec {
  id: MilitaryMissileId;
  nameAr: string;
  descriptionAr: string;
  category: 'offensive' | 'interceptor' | 'orbital';
  price: number;
  launchCost: number;
  damage: number;
  blastRadius: number;
  warheads: number;
  accentHex: number;
  flightDurationSec: number;
}

export interface MilitaryDefenseSystemSpec {
  id: MilitaryDefenseSystemId;
  nameAr: string;
  descriptionAr: string;
  price: number;
  maxCharges: number;
  firepower: number;
  accentHex: number;
}

export interface MilitaryDepotInventory {
  weapons: Record<MilitaryWeaponId, number>;
  gear: Record<MilitaryGearId, number>;
  missiles: Record<MilitaryMissileId, number>;
  defenses: Record<MilitaryDefenseSystemId, number>;
}

export type MilitaryMissionType =
  | 'city_patrol'
  | 'war_siege'
  | 'enemy_raid'
  | 'border_defense';

export type SoldierTacticalOrder = 'escort' | 'gather' | 'scatter' | 'defend';

export interface MilitarySoldierState {
  id: string;
  recruitedCitizenId: string;
  nameAr: string;
  originDistrictAr: string;
  level: number;
  xp: number;
  rank: MilitaryRank;
  hp: number;
  maxHp: number;
  weaponId: MilitaryWeaponId;
  gearId: MilitaryGearId;
  post: MilitaryPostId;
  kills: number;
  missionsCount: number;
  enlistedAtMs: number;
  lastTrainedAtMs: number;
  alive: boolean;
  recruitedByPlayer?: boolean;
  trainingCount?: number;
  accompanyingPlayer?: boolean;
  activeMission: MilitaryMissionType | null;
  missionTargetId: MilitaryTargetRegionId | null;
  missionStartedAtMs: number;
  missionEndsAtMs: number;
  missionLastReportAr?: string | null;
}

export interface MilitaryShadowAssignment {
  shadowId: string;
  post: MilitaryPostId;
  x: number;
  z: number;
}

export interface MilitaryBuildingHealthState {
  id: MilitaryBuildingId;
  nameAr: string;
  zone: 'base' | 'city' | 'city_conquest';
  hp: number;
  maxHp: number;
  collapsed: boolean;
  level: number;
  lastHitAtMs: number;
  x: number;
  z: number;
  repairCostPer100Hp: number;
}

export interface MilitaryTargetRegionState {
  id: MilitaryTargetRegionId;
  nameAr: string;
  subtitleAr: string;
  distanceKm: number;
  hp: number;
  maxHp: number;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  threatRating: number;
  mapX: number;
  mapY: number;
  worldDirX: number;
  worldDirZ: number;
  strikesReceived: number;
  counterAttackCooldownSec: number;
  neutralizedUntilMs: number;
}

export type MilitaryFacilityId =
  | 'radar-array'
  | 'field-hospital'
  | 'munitions-workshop'
  | 'drone-helipad'
  | 'bunker-shelter';

export interface MilitaryFacilityState {
  id: MilitaryFacilityId;
  nameAr: string;
  descriptionAr: string;
  level: number; // 0 = not built yet, 1..5 = built & upgraded
  maxLevel: number;
  staffCount: number;
  maxStaff: number;
  salaryPerStaff: number;
  operatingCost: number;
  active: boolean;
  buildCost: number;
  upgradeBaseCost: number;
  x: number;
  z: number;
}

export interface MilitaryMissionResultEntry {
  id: string;
  missionType: MilitaryMissionType;
  missionTitleAr: string;
  squadNamesAr: string[];
  outcome: 'victory' | 'partial' | 'loss';
  summaryAr: string;
  coinsEarned: number;
  xpEarned: number;
  enemiesDefeated: number;
  casualtiesCount: number;
  gearLostAr: string[];
  timestampMs: number;
}

export interface MilitaryArmoryHoldings {
  weapons: Record<MilitaryWeaponId, number>;
  gear: Record<MilitaryGearId, number>;
  missiles: Record<MilitaryMissileId, number>;
  defenses: Record<MilitaryDefenseSystemId, number>;
}

export interface MilitaryArmoryOrganization {
  weaponsOrder: MilitaryWeaponId[];
  gearOrder: MilitaryGearId[];
  missilesOrder: MilitaryMissileId[];
  defensesOrder: MilitaryDefenseSystemId[];
  pinnedDrawerId: string | null;
}

export interface MilitaryConsumptionStats {
  missilesFired: number;
  defenseChargesUsed: number;
  weaponsIssued: number;
  gearIssued: number;
  weaponsLostInAction: number;
  gearLostInAction: number;
}

export interface MilitaryIncomingThreat {
  id: string;
  sourceNameAr: string;
  targetBuildingId: MilitaryBuildingId;
  targetNameAr: string;
  rawDamage: number;
  detectedAtMs: number;
  impactAtMs: number;
  intercepted: boolean;
}

export type MilitaryLogCategory =
  | 'recruit'
  | 'rank'
  | 'shop'
  | 'equip'
  | 'casualty'
  | 'missile_launch'
  | 'defense_intercept'
  | 'building_damage'
  | 'alarm'
  | 'shadow'
  | 'repair'
  | 'build_repair'
  | 'mission'
  | 'facility'
  | 'armory';

export interface MilitaryEventLogEntry {
  id: string;
  seq: number;
  timestampMs: number;
  clockLabel: string;
  category: MilitaryLogCategory;
  titleAr: string;
  detailAr: string;
}

export interface MilitaryBaseSaveState {
  baseLevel: number;
  gateLocked: boolean;
  autoDefenseEnabled: boolean;
  autoInterceptMissiles: boolean;
  trainingDrillLevel: number;
  alarmActive: boolean;
  alarmReasonAr: string | null;
  alarmExpiresAtMs: number;
  evacuationActive: boolean;
  evacuatedCitizensCount: number;
  fictionalInjuredCitizens: number;
  lastSimulationAtMs: number;
  lastPayrollAtMs: number;
  militaryBudgetCoins: number;
  totalSpentCoins: number;
  totalSalariesPaid: number;
  totalMaintenancePaid: number;
  totalPurchasesCount: number;
  totalMissilesFired: number;
  totalEnemiesNeutralized: number;
  totalSoldiersLost: number;
  totalGearLostValue: number;
  militarySfxVolume: number;
  militarySfxMuted: boolean;
  depot: MilitaryDepotInventory;
  playerHoldings: MilitaryArmoryHoldings;
  armoryOrder: MilitaryArmoryOrganization;
  buildingMaterials: MilitaryBuildingMaterialsStock;
  consumption: MilitaryConsumptionStats;
  facilities: MilitaryFacilityState[];
  soldiers: MilitarySoldierState[];
  shadowAssignments: MilitaryShadowAssignment[];
  buildings: MilitaryBuildingHealthState[];
  targets: MilitaryTargetRegionState[];
  incomingThreats: MilitaryIncomingThreat[];
  missionResults: MilitaryMissionResultEntry[];
  selectedTargetId: MilitaryTargetRegionId;
  selectedCityZoneId: MilitaryBuildingId;
  selectedMissileId: MilitaryMissileId;
  manualStrikeTarget: MilitaryManualStrikeTarget;
  companionOrder?: SoldierTacticalOrder;
  defendAnchor?: { x: number; z: number } | null;
  eventSeq: number;
  logs: MilitaryEventLogEntry[];
}

export interface MilitaryBaseHudSnapshot {
  insideBase: boolean;
  insideCommandRoom: boolean;
  baseLevel: number;
  gateLocked: boolean;
  autoDefenseEnabled: boolean;
  autoInterceptMissiles: boolean;
  trainingDrillLevel: number;
  alarmActive: boolean;
  alarmReasonAr: string | null;
  evacuationActive: boolean;
  evacuatedCitizensCount: number;
  fictionalInjuredCitizens: number;
  activeMissilesInFlight: number;
  lastImpactFlashAtMs: number;
  aliveSoldiersCount: number;
  totalSoldiersCount: number;
  deployedSoldiersCount: number;
  accompaniedSoldiersCount: number;
  eligibleCompanionSoldiersCount: number;
  companionOrder: SoldierTacticalOrder;
  defendAnchor: { x: number; z: number } | null;
  assignedShadowsCount: number;
  totalForcePower: number;
  militaryBudgetCoins: number;
  totalSpentCoins: number;
  totalSalariesPaid: number;
  totalMaintenancePaid: number;
  totalPurchasesCount: number;
  totalMissilesFired: number;
  totalEnemiesNeutralized: number;
  totalSoldiersLost: number;
  totalGearLostValue: number;
  militarySfxVolume: number;
  militarySfxMuted: boolean;
  cyclePayrollCost: number;
  depot: MilitaryDepotInventory;
  playerHoldings: MilitaryArmoryHoldings;
  armoryOrder: MilitaryArmoryOrganization;
  buildingMaterials: MilitaryBuildingMaterialsStock;
  consumption: MilitaryConsumptionStats;
  facilities: MilitaryFacilityState[];
  soldiers: MilitarySoldierState[];
  shadowAssignments: MilitaryShadowAssignment[];
  buildings: MilitaryBuildingHealthState[];
  targets: MilitaryTargetRegionState[];
  incomingThreats: MilitaryIncomingThreat[];
  missionResults: MilitaryMissionResultEntry[];
  selectedTargetId: MilitaryTargetRegionId;
  selectedCityZoneId: MilitaryBuildingId;
  selectedMissileId: MilitaryMissileId;
  manualStrikeTarget: MilitaryManualStrikeTarget;
  logs: MilitaryEventLogEntry[];
}


export interface RawCityLifeHudSnapshot {
  cityDay: number;
  cityClockHour: number;
  clockLabel: string;
  dailyPhase: RawCityDailyPhase;
  dailyPhaseAr: string;
  isEmergency: boolean;
  emergencyReasonAr: string | null;
  populationCount: number;
  adultsCount: number;
  childrenCount: number;
  familiesCount: number;
  workingCount: number;
  shoppingCount: number;
  playingCount: number;
  sleepingCount: number;
  fleeingOrShelteredCount: number;
  totalHouses: number;
  occupiedHouses: number;
  vacantHouses: number;
  citizensTotalMoneyCollected: number;
  totalTaxesCollected: number;
  totalShopProfits: number;
  totalShopRevenue: number;
  totalCityIncome: number;
  treasuryAvailable: number;
  treasuryCollectedByPlayer: number;
  taxRatePct: number;
  totalServiceFees: number;
  totalResourceIncome: number;
  totalExpenses: number;
  todayIncome: number;
  todayExpenses: number;
  lastDayIncome: number;
  lastDayExpenses: number;
  netProfit: number;
  commercialResources: number;
  populationGrowthPct: number;
  incomeGrowthPct: number;
  lastCycleIncome: number;
  nextBuildHouseCost: number;
  canBuildExtraHouse: boolean;
  houses: RawCityHouseState[];
  families: RawCityFamilyState[];
  citizens: RawCityCitizenState[];
  shops: RawCityShopEconomyState[];
  ledger: RawCityLedgerEntry[];
}

export type HouseId = 'medium-house' | 'master-house';
export type ActiveHomeId = 'default' | HouseId;
export type CityCameraChannelId =
  | 'master-gate'
  | 'sahat-al-yasmin'
  | 'bab-al-salam'
  | 'hama-norias'
  | 'aleppo-citadel'
  | 'al-jalaa'
  | 'wall-north'
  | 'wall-east'
  | 'wall-south'
  | 'wall-west'
  | 'watcher-auto';

export type RandomGateDifficulty = 'E' | 'C' | 'A' | 'S';

export interface RandomGateSaveState {
  nextSpawnAtMs: number;
  lastLocationId: string | null;
  eventSeq: number;
  claimedEventIds: string[];
  activeGate: {
    eventId: string;
    difficulty: RandomGateDifficulty;
    locationId: string;
    locationNameAr: string;
    x: number;
    z: number;
    spawnedAtMs: number;
    expiresAtMs: number;
    totalMonsters: number;
    monsters: Array<{
      id: string;
      type: WarMonsterType;
      isChampion: boolean;
      hp: number;
      maxHp: number;
      x: number;
      z: number;
    }>;
  } | null;
}

export interface RandomGateHudSnapshot {
  active: boolean;
  eventId: string;
  difficulty: RandomGateDifficulty;
  titleAr: string;
  locationNameAr: string;
  accentHex: string;
  remainingSec: number;
  durationSec: number;
  monstersAlive: number;
  monstersTotal: number;
  distanceMeters: number;
  x: number;
  z: number;
  screenBeacon: { x: number; y: number; onScreen: boolean } | null;
  nextSpawnInSec: number;
  insideRandomGate?: boolean;
}

export interface ColliderBox {
  id?: string;
  tag?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind: 'solid' | 'platform';
  surface?: SurfaceMaterial;
}

export interface RampSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startY: number;
  endY: number;
  axis: 'x' | 'z';
  surface?: SurfaceMaterial;
}

export interface DistrictZone {
  id: string;
  name: string;
  arabicName: string;
  subtitle: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  accentColor: string;
}

export interface LandmarkInfo {
  id: string;
  name: string;
  arabicName: string;
  districtId: string;
  description: string;
  position: Vec3Tuple;
  radius: number;
}

export interface ActorStateSnapshot {
  actorId: string;
  position: Vec3Tuple;
  rotationY: number;
  velocity: Vec3Tuple;
  movementState: MovementState;
  equipped: EquippedGear;
  isAttacking: boolean;
  timestamp: number;
}

export interface FloatingDamageEvent {
  id: number;
  damage: number;
  labelAr: string;
  kind: 'normal' | 'combo' | 'special';
  screenX: number;
  screenY: number;
  createdAt: number;
}

export type ShopType = 'food' | 'hoodie' | 'clothing' | 'shadows' | 'upgrade' | 'market' | 'houses';

export type BuildingInteractionKind =
  | 'shop'
  | 'door'
  | 'home_bed'
  | 'home_storage'
  | 'house_door_locked'
  | 'master_sofa'
  | 'master_tv'
  | 'master_fridge'
  | 'master_gate_guards'
  | 'shadow_evolution'
  | 'war_commander'
  | 'war_rebuild'
  | 'npc'
  | 'arena_enter'
  | 'arena_exit'
  | 'second_arena_enter'
  | 'second_arena_exit'
  | 'random_gate_enter'
  | 'random_gate_exit'
  | 'astral_arena_enter'
  | 'astral_arena_exit'
  | 'city_conquest_enter'
  | 'city_conquest_exit'
  | 'city_conquest_throne'
  | 'city_conquest_command_table'
  | 'city_conquest_treasury'
  | 'city_conquest_royal_bed'
  | 'city_conquest_admin_shop'
  | 'city_management_office'
  | 'military_command_room'
  | 'military_missile_desk'
  | 'military_armory_shop'
  | 'military_training_yard'
  | 'military_base_gate'
  | 'ragna_arena_enter'
  | 'ragna_arena_exit'
  | 'muzan_tunnel_enter'
  | 'muzan_tunnel_exit'
  | 'k_plus_gate_sealed'
  | 'k_plus_gate_enter'
  | 'k_plus_gate_exit'
  | 'itachi_arena_enter'
  | 'itachi_arena_exit'
  | 'citadel_locked_gate'
  | 'citadel_elevator'
  | 'citadel_secret_chest'
  | 'citadel_secret_wall'
  | 'citadel_secret_puzzle'
  | 'citadel_secret_door'
  | 'citadel_challenge_chest'
  | 'citadel_speed_start'
  | 'citadel_extract';

export interface ActivePromptInfo {
  id: string;
  kind: BuildingInteractionKind;
  labelAr: string;
  sublabelAr?: string;
  shopType?: ShopType;
  buildingId?: string;
  npcId?: string;
  houseId?: HouseId;
  floorNumber?: 1 | 2;
  sofaPos?: Vec3Tuple;
  sofaYaw?: number;
  citadelFloor?: number;
  citadelSecretFloor?: number;
  citadelChallengeId?: string;
}

export interface SpeechBubbleSnapshot {
  id: string;
  speakerNameAr: string;
  textAr: string;
  screenX: number;
  screenY: number;
  isShopkeeper: boolean;
}

export interface NpcHealthBarSnapshot {
  id: string;
  nameAr: string;
  hp: number;
  maxHp: number;
  screenX: number;
  screenY: number;
  isEnemy?: boolean;
}

export interface NpcDialogueData {
  npcId: string;
  nameAr: string;
  roleAr: string;
  districtAr: string;
  isShopkeeper: boolean;
  shopType?: ShopType;
  greetingAr: string;
  linesAr: string[];
}

export interface CityMission {
  id: string;
  titleAr: string;
  descriptionAr: string;
  rewardCoins: number;
  completed: boolean;
  progressTextAr: string;
}

export type BossPhase = 1 | 2 | 3;
export type BossStatus = 'dormant' | 'awakening' | 'transforming' | 'fighting' | 'defeated';

export interface BossHudSnapshot {
  bossId?: 'first-guardian' | 'darkness-king' | 'sasuke-boss' | 'astral-titan' | 'ragna-boss' | 'toji-boss' | 'elemental-monster' | 'muzan-guard' | 'k-plus-boss' | 'm-rank-gojo' | 'itachi-boss';
  status: BossStatus;
  nameEn: string;
  nameAr: string;
  rankBadge?: string;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  phaseLabelAr?: string;
  warningAr: string | null;
  phaseBannerAr: string | null;
  entranceBannerActive: boolean;
  isTransforming?: boolean;
  transformRevealActive?: boolean;
  isEnraged?: boolean;
  minionsAlive?: number;
  gateLocked: boolean;
  exitUnlocked: boolean;
  awaitingFoundingExtraction?: boolean;
  awaitingDarknessExtraction?: boolean;
  awaitingAstralExtraction?: boolean;
  invasionPhase?:
    | 'idle'
    | 'wall_shaking'
    | 'wall_cracking'
    | 'main_emerging'
    | 'small_emerging'
    | 'fighting'
    | 'victory';
  invasionBannerAr?: string | null;
  mainGiant?: {
    nameAr: string;
    nameEn: string;
    hp: number;
    maxHp: number;
    defeated: boolean;
  } | null;
  smallGiantsAlive?: number;
  smallGiantsTotal?: number;
}

export type FoundingExtractionStage =
  | 'idle'
  | 'command'
  | 'vortex'
  | 'arise'
  | 'notification';

export interface FoundingExtractionSnapshot {
  active: boolean;
  stage: Exclude<FoundingExtractionStage, 'idle'>;
  progress: number;
  elapsed: number;
  duration: number;
  isReplay: boolean;
  shadowNameAr: string;
  shadowNameEn: string;
  rank?: ShadowRank;
  rankAr: string;
  accentHex?: number;
  empoweredLevel?: number;
  theme?: 'cyan' | 'astral' | 'rank';
  headerTitleAr?: string;
  vortexLabelAr?: string;
  footerNoteAr?: string;
}

export type AnimeComboStage =
  | 'idle'
  | 'opening'
  | 'dash'
  | 'strike1'
  | 'strike2'
  | 'strike3'
  | 'aerial'
  | 'finisher'
  | 'recover';

export interface BossRewardDropEntry {
  item: GameItem;
  obtained: boolean;
  chanceLabelAr: string;
}

export interface BossVictoryRewards {
  bossId?: 'founding-titan' | 'darkness-king' | 'sasuke-boss' | 'astral-titan' | 'ragna-boss' | 'toji-boss' | 'elemental-monster' | 'muzan-guard' | 'k-plus-boss' | 'm-rank-gojo' | 'itachi-boss' | 'citadel-floor-clear' | 'citadel-boss-50';
  floorNumber?: number;
  isCitadelBoss?: boolean;
  isFirstClear: boolean;
  titleAr?: string;
  accentTheme?: 'cyan' | 'purple' | 'crimson';
  footerSummaryAr?: string;
  shadowRewardNameAr?: string;
  guaranteedCoins: number;
  bonusCoinsWon: boolean;
  bonusCoins10kWon?: boolean;
  bonusCoins50kWon?: boolean;
  bonusCoinsAmount: number;
  totalCoinsEarned: number;
  xpEarned: number;
  newLevel: number;
  leveledUp: boolean;
  shadowShardsEarned: number;
  dropEntries: BossRewardDropEntry[];
}

export interface HudSnapshot {
  districtName: string;
  districtArabic: string;
  nearbyLandmark: LandmarkInfo | null;
  discoveredCount: number;
  totalLandmarks: number;
  discoveredIds: string[];
  movementState: MovementState;
  stamina: number;
  energy: number;
  maxEnergy: number;
  hp: number;
  maxHp: number;
  coins: number;
  devCoinsClaimed?: boolean;
  shadowShards: number;
  coinsBoost2xRemainingSec?: number;
  xpBoost2xRemainingSec?: number;
  xp: number;
  level: number;
  xpToNextLevel: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  headingDeg: number;
  fps: number;
  isPointerLocked: boolean;
  nearStarterChest: boolean;
  starterChestOpened: boolean;
  starterChestClaimed: boolean;
  nearArsenalChest: boolean;
  arsenalChestClaimed: boolean;
  nearPreBossChest: boolean;
  preBossChestOpened: boolean;
  preBossChestClaimed: boolean;
  preBossChestLabelScreen: { x: number; y: number } | null;
  towerBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null;
  secondBossBeaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null;
  astralBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  bossGateEntering: boolean;
  secondBossGateEntering: boolean;
  nearTrainingDummy: boolean;
  insideBuildingName: string | null;
  inBossArena: boolean;
  inSecondBossWorld: boolean;
  inRandomGateWorld: boolean;
  inAstralDimension?: boolean;
  inRagnaArena?: boolean;
  ragnaAmbushActive?: boolean;
  ragnaBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  inMuzanTunnel?: boolean;
  inKPlusGateArena?: boolean;
  muzanTunnelDoorUnlocked?: boolean;
  muzanRespawnRemainingSec?: number;
  muzanTunnelBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  astralPortalTransition?: { active: boolean; progress: number; stageAr: string } | null;
  boss: BossHudSnapshot | null;
  activePrompt: ActivePromptInfo | null;
  speechBubbles: SpeechBubbleSnapshot[];
  npcHealthBars: NpcHealthBarSnapshot[];
  inventory: GameItem[];
  equipped: EquippedGear;
  isAttacking: boolean;
  isDodging: boolean;
  comboStep: number;
  abilityCooldownRemaining: number;
  abilityCooldownTotal: number;
  activeAbility: SwordAbilitySpec | null;
  isGuardianHoodieEquipped: boolean;
  hoodieAbilityId: HoodieAbilityId | null;
  hoodieAbilityNameAr: string | null;
  hoodieAbilityCooldownRemaining: number;
  hoodieAbilityCooldownTotal: number;
  isGuardianAnimeComboActive: boolean;
  isGuardianThunderActive: boolean;
  animeComboStage: AnimeComboStage;
  animeComboStrikeCount: number;
  impactFrame: ImpactFrameSnapshot | null;
  completedMissionIds: string[];
  firstGuardianDefeated: boolean;
  shadows: ShadowCompanion[];
  summonedShadowIds: string[];
  equippedShadowId: string | null;
  activeCombatShadow: ActiveCombatShadowHud | null;
  rescueState: RescueStateSnapshot | null;
  nearShadowRemnant: ShadowRemnantSnapshot | null;
  shadowRemnantMarkers: ShadowRemnantSnapshot[];
  shadowFeedback: ShadowExtractionFeedback | null;
  foundingExtraction: FoundingExtractionSnapshot | null;
  inBossGateCinematic?: boolean;
  kingdomWar?: KingdomWarHudSnapshot | null;
  kingdomDefense?: KingdomDefenseHudSnapshot | null;
  randomGate?: RandomGateHudSnapshot | null;
  voidSwordShopBanner?: string | null;
  maxComboSteps?: number;
  infiniteCoins?: boolean;
  isOwnerAccount?: boolean;
  ownerGodMode?: boolean;
  ownedHouses?: HouseId[];
  activeHomeId?: ActiveHomeId;
  masterGateGuardShadowIds?: [string | null, string | null];
  isSitting?: boolean;
  sittingFloor?: 1 | 2 | null;
  activeTvCameraId?: CityCameraChannelId;
  inCityConquest?: boolean;
  cityConquest?: CityConquestHudSnapshot | null;
  cityConquestBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  rawCityLife?: RawCityLifeHudSnapshot | null;
  militaryBase?: MilitaryBaseHudSnapshot | null;
  militaryBaseBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  tojiInvasion?: TojiInvasionHudSnapshot | null;
  dailyMissions?: DailyMissionsHudSnapshot | null;
  gojoBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  playerInfinity?: {
    unlocked: boolean;
    activeRemainingSec: number;
    activeTotalSec: number;
    cooldownRemainingSec: number;
    cooldownTotalSec: number;
  } | null;
  unlimitedVoidOverlay?: {
    active: boolean;
    source: 'boss' | 'player';
    titleAr: string;
    subtitleAr: string;
    startedAtMs: number;
    durationSec: number;
  } | null;
  luckBoost2xRemainingSec?: number;
  powerBoost50RemainingSec?: number;
  damageBoost25RemainingSec?: number;
  lifelongCoinBonusPct?: number;
  temporaryInfinityRemainingSec?: number;
  temporaryGojoOutfitRemainingSec?: number;
  redeemedCodes?: string[];
  inItachiArena?: boolean;
  itachiPortalUnlocked?: boolean;
  itachiClearCount?: number;
  itachiBeaconScreen?: { x: number; y: number; distance: number; onScreen: boolean } | null;
  playerRank?: PlayerRankHudSnapshot | null;
  citadel?: CitadelHudSnapshot | null;
}

export type CitadelSecretKind = 'chest' | 'breakable-wall' | 'puzzle' | 'secret-door';

export interface CitadelPuzzleSpec {
  questionAr: string;
  hintAr: string;
  optionsAr: string[];
  correctIndex: number;
}

export interface CitadelSecretRewardSpec {
  id: string;
  kind: CitadelSecretKind;
  titleAr: string;
  hintAr: string;
  coins?: number;
  xp?: number;
  shadowShards?: number;
  itemId?: string;
  itemQuantity?: number;
  coinsBoost2xSec?: number;
  xpBoost2xSec?: number;
  localOffset: [number, number, number];
  puzzle?: CitadelPuzzleSpec;
}

export type CitadelChallengeKind =
  | 'combat'
  | 'jump'
  | 'speed'
  | 'balance'
  | 'puzzle'
  | 'secret-room';

export interface CitadelPlatformSpec {
  localOffset: [number, number, number];
  size: [number, number, number];
}

export interface CitadelChallengeSpec {
  id: string;
  kind: CitadelChallengeKind;
  titleAr: string;
  hintAr: string;
  chestRarity: 'rare' | 'epic' | 'legendary' | 'secret';
  chestItemId: string;
  coins: number;
  shadowShards: number;
  materialItemId?: string;
  materialQuantity?: number;
  weaponItemId?: string;
  weaponDropChance?: number;
  chestOffset: [number, number, number];
  startOffset?: [number, number, number];
  doorOffset?: [number, number, number];
  platforms?: CitadelPlatformSpec[];
  speedTimerSec?: number;
  guardedByFloorMobs?: boolean;
  puzzle?: CitadelPuzzleSpec;
}

export type CitadelTrapKind = 'spike' | 'flame' | 'laser';

export interface CitadelTrapSpec {
  id: string;
  kind: CitadelTrapKind;
  localOffset: [number, number, number];
  radius: number;
  length?: number;
  yaw?: number;
  damage: number;
  cycleSec: number;
  activeFrac: number;
  phaseOffset?: number;
}

export type CitadelRank = ShadowRank | 'SSS+';

export type CitadelMonsterArchetype =
  | 'abyss-juggernaut'
  | 'crimson-reaper'
  | 'obsidian-golem'
  | 'void-caster'
  | 'thunder-valkyrie'
  | 'plague-behemoth'
  | 'bone-warlord'
  | 'inferno-drake'
  | 'eclipse-titan'
  | 'sasuke-sss-plus'
  | 'phantom-knight'
  | 'abyss-seraph'
  | 'void-colossus'
  | 'storm-assassin'
  | 'founding-titan-40'
  | 'nocturne-lord-50';

export interface CitadelDropEntry {
  itemId: string;
  chance: number;
  minQty?: number;
  maxQty?: number;
}

export interface CitadelFloorClearBonus {
  coins: number;
  xp: number;
  shadowShards: number;
  guaranteedChestId?: string;
  rareChestId?: string;
  rareChestChance?: number;
  rareMaterialId?: string;
  rareMaterialQty?: number;
  rareWeaponId?: string;
  rareWeaponChance?: number;
}

export interface CitadelUpgradesState {
  skillLevel: number;
  cooldownLevel: number;
  skillDamageBonusPct: number;
  cooldownReductionPct: number;
}

export interface CitadelFloorMobVariant {
  sourceEnemyId: string;
  archetype: CitadelMonsterArchetype;
  nameAr: string;
  nameEn: string;
  rank: CitadelRank;
  hp: number;
  rawDamage: number;
  speed: number;
  accentHex: number;
}

export interface CitadelFloorConfig {
  floor: number;
  bracketIndex: number;
  nameAr: string;
  subtitleAr: string;
  isBossFloor: boolean;
  monsterRank: CitadelRank;
  monsterNameAr: string;
  monsterNameEn: string;
  monsterCount: number;
  monsterHp: number;
  monsterRawDamage: number;
  monsterSpeed: number;
  sourceEnemyId: string;
  monsterArchetype?: CitadelMonsterArchetype;
  monsterAiTier?: number;
  floorMobs?: CitadelFloorMobVariant[];
  accentHex: number;
  coinDropPerKill: number;
  xpDropPerKill: number;
  weakSwordDropPool: string[];
  weakSwordDropChance: number;
  materialDropPool?: CitadelDropEntry[];
  chestDropPool?: CitadelDropEntry[];
  bossSwordDropId?: string;
  bossSwordDropChance?: number;
  bossExclusiveChestId?: string;
  floorClearBonus?: CitadelFloorClearBonus;
  secret: CitadelSecretRewardSpec;
  challenges?: CitadelChallengeSpec[];
  traps?: CitadelTrapSpec[];
}

export interface CitadelBracketBlueprint {
  bracketIndex: number;
  startFloor: number;
  endFloor: number;
  titleAr: string;
  bossFloor: number;
  bossRank: string;
  bossNameAr: string;
  plannedMaxHp: number;
  implemented: boolean;
}

export interface CitadelSaveState {
  highestUnlockedFloor: number;
  clearedFloors: number[];
  checkpointFloor: number;
  defeatedBossFloors: number[];
  claimedSecretFloors: number[];
  claimedChallengeIds?: string[];
  extractedShadowSourceIds?: string[];
  currentFloor: number;
  totalCitadelKills: number;
  sssSwordDropCount: number;
  upgrades?: CitadelUpgradesState;
}

export interface CitadelFloorMobHud {
  id: string;
  nameAr: string;
  rank: CitadelRank;
  hp: number;
  maxHp: number;
  isBoss: boolean;
}

export interface CitadelHudSnapshot {
  insideCitadel: boolean;
  inLobby: boolean;
  currentFloor: number;
  totalFloors: number;
  implementedFloors: number;
  rankRequirement: string;
  entryUnlocked: boolean;
  highestUnlockedFloor: number;
  checkpointFloor: number;
  clearedFloors: number[];
  defeatedBossFloors: number[];
  claimedSecretFloors: number[];
  claimedChallengeIds?: string[];
  floorTitleAr: string;
  floorRankBadge: CitadelRank | null;
  floorCleared: boolean;
  isBossFloor: boolean;
  mobsAlive: number;
  mobsTotal: number;
  activeBoss: CitadelFloorMobHud | null;
  secretFoundOnCurrentFloor: boolean;
  secretHintAr: string | null;
  activeChallengeHintAr?: string | null;
  speedTrialRemainingSec?: number | null;
  citadelGuardianStatusAr?: string | null;
  canExtractRemnant: boolean;
  extractRemnantLabelAr: string | null;
  extractRemnantRank: ShadowRank | null;
  distanceToCitadelMeters: number;
  beaconScreen: { x: number; y: number; distance: number; onScreen: boolean } | null;
  lastBannerAr: string | null;
  upgrades?: CitadelUpgradesState;
}

export const TEMPORARY_ALL_PLAYERS_LEVEL_35 = false;
