import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  ActivePromptInfo,
  RandomGateDifficulty,
  RandomGateHudSnapshot,
  RandomGateSaveState,
  WarMonsterType,
} from '../types/game';
import {
  ALEPPO_HOODIE_ID,
  CITADEL_GREAVES_ID,
  CITADEL_SABRE_ID,
  CITADEL_WARDEN_HOODIE_ID,
  DAMASCUS_ROYAL_HOODIE_ID,
  DAMASCUS_SILK_ID,
  DAMASCUS_SWORD_ID,
  GUARDIAN_HOODIE_ID,
  GUARDIAN_SWORD_ID,
  OBSIDIAN_PANTS_ID,
  SWIFT_SHOES_ID,
  WAR_DARKNESS_BLADE_ID,
  WAR_DESTRUCTION_MACE_ID,
  WAR_HUNTER_SCYTHE_ID,
} from './items';
import { CombatVfxSystem } from './combatVfx';
import { GojoDomainOverride } from './gojoVoidArena';
import { CollisionWorld } from './physics';
import { WarArmyModelPool, WarArticulatedRig } from './warArmyModels';

/** Each random gate stays open for 5 minutes (300,000 ms). */
export const RANDOM_GATE_DURATION_MS = 5 * 60 * 1000;

/** A new random gate event starts every 10 minutes (600,000 ms). */
export const RANDOM_GATE_INTERVAL_MS = 10 * 60 * 1000;

/** Isolated underground pocket-dimension coordinates (far clear of City, Boss 1 y=-40, Boss 2 y=-92). */
export const RANDOM_GATE_ARENA_CENTER = new THREE.Vector3(0, -144, -560);
export const RANDOM_GATE_ARENA_RADIUS = 26.0;
export const RANDOM_GATE_MONSTER_MAX_RADIUS = 22.0;
export const RANDOM_GATE_ARENA_BOUNDS = {
  minX: -28,
  maxX: 28,
  minZ: -588,
  maxZ: -532,
};
export const RANDOM_GATE_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, -144, -541.5);
export const RANDOM_GATE_ARENA_EXIT_POS = new THREE.Vector3(0, -144, -536.5);
export const RANDOM_GATE_ENTER_PROMPT_RADIUS = 4.2;
export const RANDOM_GATE_EXIT_PROMPT_RADIUS = 3.8;

export interface RandomGateLocationSpec {
  id: string;
  nameAr: string;
  x: number;
  z: number;
}

export const RANDOM_GATE_LOCATIONS: readonly RandomGateLocationSpec[] = [
  { id: 'yasmin-east', nameAr: 'ساحة الياسمين الشرقية', x: 16, z: 8 },
  { id: 'al-noor-plaza', nameAr: 'رحبة جامع النور', x: 26, z: 20 },
  { id: 'souq-entrance', nameAr: 'ساحة الشارع التجاري', x: -25, z: 22 },
  { id: 'old-damascus-square', nameAr: 'ساحة دمشق القديمة', x: -12, z: 42 },
  { id: 'hama-promenade', nameAr: 'ممشى ضفاف العاصي', x: 50, z: -12 },
  { id: 'al-jalaa-square', nameAr: 'ساحة الجلاء الحديثة', x: 25, z: -36 },
  { id: 'citadel-approach', nameAr: 'سفح قلعة حلب', x: -42, z: -36 },
  { id: 'north-boulevard', nameAr: 'منطقة الزعماء الشمالية', x: -12, z: -30 },
];

export interface RandomGateDifficultyConfig {
  difficulty: RandomGateDifficulty;
  titleAr: string;
  accentHex: string;
  colorHex: number;
  coreColorHex: number;
  weight: number;
  monsterCount: number;
  hasChampion: boolean;
  monsterBaseHp: number;
  championHpMultiplier: number;
  monsterDamage: number;
  monsterSpeed: number;
  rewardCoins: number;
  rewardXp: number;
  rewardShards: number;
  equipmentChance: number;
  equipmentPool: readonly string[];
  duplicateFallbackCoins: number;
  duplicateFallbackShards: number;
}

export const RANDOM_GATE_DIFFICULTY_CONFIGS: Record<
  RandomGateDifficulty,
  RandomGateDifficultyConfig
> = {
  E: {
    difficulty: 'E',
    titleAr: 'بوابة صدع · رتبة E',
    accentHex: '#10b981',
    colorHex: 0x10b981,
    coreColorHex: 0x34d399,
    weight: 32,
    monsterCount: 4,
    hasChampion: false,
    monsterBaseHp: 320,
    championHpMultiplier: 1.5,
    monsterDamage: 16,
    monsterSpeed: 4.3,
    rewardCoins: 2500,
    rewardXp: 300,
    rewardShards: 5,
    equipmentChance: 0.25,
    equipmentPool: [CITADEL_SABRE_ID, SWIFT_SHOES_ID, DAMASCUS_SILK_ID],
    duplicateFallbackCoins: 1000,
    duplicateFallbackShards: 3,
  },
  C: {
    difficulty: 'C',
    titleAr: 'بوابة صدع · رتبة C',
    accentHex: '#06b6d4',
    colorHex: 0x06b6d4,
    coreColorHex: 0x67e8f9,
    weight: 30,
    monsterCount: 6,
    hasChampion: false,
    monsterBaseHp: 1150,
    championHpMultiplier: 1.75,
    monsterDamage: 42,
    monsterSpeed: 4.7,
    rewardCoins: 8000,
    rewardXp: 850,
    rewardShards: 14,
    equipmentChance: 0.45,
    equipmentPool: [ALEPPO_HOODIE_ID, DAMASCUS_SWORD_ID, OBSIDIAN_PANTS_ID],
    duplicateFallbackCoins: 3000,
    duplicateFallbackShards: 6,
  },
  A: {
    difficulty: 'A',
    titleAr: 'بوابة صدع · رتبة A',
    accentHex: '#a855f7',
    colorHex: 0x9333ea,
    coreColorHex: 0xd8b4fe,
    weight: 24,
    monsterCount: 8,
    hasChampion: true,
    monsterBaseHp: 4200,
    championHpMultiplier: 2.1,
    monsterDamage: 110,
    monsterSpeed: 5.1,
    rewardCoins: 22000,
    rewardXp: 2000,
    rewardShards: 32,
    equipmentChance: 0.72,
    equipmentPool: [
      DAMASCUS_ROYAL_HOODIE_ID,
      CITADEL_WARDEN_HOODIE_ID,
      CITADEL_GREAVES_ID,
    ],
    duplicateFallbackCoins: 7500,
    duplicateFallbackShards: 12,
  },
  S: {
    difficulty: 'S',
    titleAr: 'بوابة كارثة · رتبة S',
    accentHex: '#f43f5e',
    colorHex: 0xe11d48,
    coreColorHex: 0xfda4af,
    weight: 14,
    monsterCount: 10,
    hasChampion: true,
    monsterBaseHp: 14500,
    championHpMultiplier: 2.4,
    monsterDamage: 220,
    monsterSpeed: 5.5,
    rewardCoins: 55000,
    rewardXp: 4500,
    rewardShards: 65,
    equipmentChance: 1.0,
    equipmentPool: [
      GUARDIAN_SWORD_ID,
      GUARDIAN_HOODIE_ID,
      WAR_DESTRUCTION_MACE_ID,
      WAR_HUNTER_SCYTHE_ID,
      WAR_DARKNESS_BLADE_ID,
    ],
    duplicateFallbackCoins: 18000,
    duplicateFallbackShards: 22,
  },
};

export interface RandomGateRewardPayload {
  eventId: string;
  difficulty: RandomGateDifficulty;
  locationNameAr: string;
  coins: number;
  xp: number;
  shards: number;
  equipmentItemId: string | null;
  duplicateFallbackCoins: number;
  duplicateFallbackShards: number;
}

export interface RandomGateCallbacks {
  physics: CollisionWorld;
  combatVfx: CombatVfxSystem;
  playerPos: THREE.Vector3;
  inBossWorld: boolean;
  inRandomGateWorld: boolean;
  onPlayerDamaged: (damage: number, reasonAr: string, knockDir: THREE.Vector3) => void;
  onFloatingDamage: (
    pos: THREE.Vector3,
    damage: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ) => void;
  onGateSpawned: (
    difficulty: RandomGateDifficulty,
    titleAr: string,
    locationNameAr: string,
  ) => void;
  onGateExpired: (difficulty: RandomGateDifficulty, locationNameAr: string) => void;
  onGateCleared: (reward: RandomGateRewardPayload) => void;
  onGateClearedExit?: () => void;
  onMonsterDefeated?: () => void;
  getPlayerShadowTargets?: () => Array<{ id: string; pos: THREE.Vector3 }>;
  onStateDirty: () => void;
}

interface GateMonsterActor {
  id: string;
  type: WarMonsterType;
  isChampion: boolean;
  nameAr: string;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  attackRange: number;
  pos: THREE.Vector3;
  homeOffset: THREE.Vector3;
  rotY: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlash: number;
  phaseOffset: number;
  alive: boolean;
  aggro: boolean;
  rig: WarArticulatedRig;
}

interface ActiveGateRuntime {
  eventId: string;
  difficulty: RandomGateDifficulty;
  locationId: string;
  locationNameAr: string;
  pos: THREE.Vector3;
  spawnedAtMs: number;
  expiresAtMs: number;
  totalMonsters: number;
  rewardGranted: boolean;
  clearExitTimer: number;
  surfaceGroup: THREE.Group;
  arenaGroup: THREE.Group;
  vortexDisc: THREE.Mesh;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  groundSeal: THREE.Mesh;
  surfacePointLight: THREE.PointLight;
  embers: THREE.Mesh[];
  exitVortexDisc: THREE.Mesh;
  exitOuterRing: THREE.Mesh;
  exitInnerRing: THREE.Mesh;
  arenaFloorSeal: THREE.Mesh;
  arenaPointLight: THREE.PointLight;
  arenaExitLight: THREE.PointLight;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  monsters: GateMonsterActor[];
}

const MAX_CLAIMED_HISTORY = 40;
const MONSTER_TYPES_BY_DIFFICULTY: Record<RandomGateDifficulty, readonly WarMonsterType[]> = {
  E: ['fast', 'armored', 'fast', 'ranged'],
  C: ['fast', 'massive', 'ranged', 'armored'],
  A: ['armored', 'massive', 'ranged', 'fast'],
  S: ['massive', 'armored', 'ranged', 'fast'],
};

const _tmpKnock = new THREE.Vector3();

function clampSavedMonsterToArena(x: number, z: number, idx: number, total: number): { x: number; z: number } {
  const dx = x - RANDOM_GATE_ARENA_CENTER.x;
  const dz = z - RANDOM_GATE_ARENA_CENTER.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= RANDOM_GATE_MONSTER_MAX_RADIUS) {
    return { x, z };
  }
  // Convert legacy city coordinates or out-of-bounds values neatly inside the isolated arena
  const angle = (idx / Math.max(1, total)) * Math.PI * 2 + 0.35;
  const spread = 5.0 + (idx % 3) * 2.2;
  return {
    x: RANDOM_GATE_ARENA_CENTER.x + Math.cos(angle) * spread,
    z: RANDOM_GATE_ARENA_CENTER.z - 4.0 + Math.sin(angle) * spread,
  };
}

export function createDefaultRandomGateState(nowMs = Date.now()): RandomGateSaveState {
  return {
    nextSpawnAtMs: nowMs + RANDOM_GATE_INTERVAL_MS,
    lastLocationId: null,
    eventSeq: 0,
    claimedEventIds: [],
    activeGate: null,
  };
}

export function normalizeRandomGateState(
  raw: Partial<RandomGateSaveState> | null | undefined,
  nowMs = Date.now(),
): RandomGateSaveState {
  const base = createDefaultRandomGateState(nowMs);
  if (!raw || typeof raw !== 'object') return base;

  const validDiff = (d: unknown): d is RandomGateDifficulty =>
    d === 'E' || d === 'C' || d === 'A' || d === 'S';
  const validType = (t: unknown): t is WarMonsterType =>
    t === 'fast' || t === 'massive' || t === 'ranged' || t === 'armored';

  const eventSeq =
    typeof raw.eventSeq === 'number' && Number.isFinite(raw.eventSeq) && raw.eventSeq >= 0
      ? Math.floor(raw.eventSeq)
      : 0;
  const claimedEventIds = Array.isArray(raw.claimedEventIds)
    ? Array.from(
        new Set(raw.claimedEventIds.filter((id): id is string => typeof id === 'string' && id.length > 0)),
      ).slice(-MAX_CLAIMED_HISTORY)
    : [];

  let nextSpawnAtMs =
    typeof raw.nextSpawnAtMs === 'number' && Number.isFinite(raw.nextSpawnAtMs) && raw.nextSpawnAtMs > 0
      ? Math.floor(raw.nextSpawnAtMs)
      : nowMs + RANDOM_GATE_INTERVAL_MS;
  // Cap wildly skewed future system clock timestamps (e.g. legacy 15-min saves)
  if (nextSpawnAtMs > nowMs + RANDOM_GATE_INTERVAL_MS * 1.5) {
    nextSpawnAtMs = nowMs + RANDOM_GATE_INTERVAL_MS;
  }

  let activeGate: RandomGateSaveState['activeGate'] = null;
  if (
    raw.activeGate &&
    typeof raw.activeGate === 'object' &&
    typeof raw.activeGate.eventId === 'string' &&
    raw.activeGate.eventId.length > 0 &&
    validDiff(raw.activeGate.difficulty) &&
    typeof raw.activeGate.expiresAtMs === 'number' &&
    Number.isFinite(raw.activeGate.expiresAtMs) &&
    raw.activeGate.expiresAtMs > nowMs &&
    !claimedEventIds.includes(raw.activeGate.eventId)
  ) {
    const g = raw.activeGate;
    const spawnedAtMs =
      typeof g.spawnedAtMs === 'number' && Number.isFinite(g.spawnedAtMs)
        ? Math.floor(g.spawnedAtMs)
        : Math.floor(g.expiresAtMs - RANDOM_GATE_DURATION_MS);
    // Enforce max 5-minute open window even on tampered saves
    const clampedExpiresAt = Math.min(
      Math.floor(g.expiresAtMs),
      spawnedAtMs + RANDOM_GATE_DURATION_MS,
    );
    if (clampedExpiresAt > nowMs) {
      const filtered = Array.isArray(g.monsters)
        ? g.monsters.filter(
            (m) =>
              m &&
              typeof m.id === 'string' &&
              validType(m.type) &&
              typeof m.hp === 'number' &&
              Number.isFinite(m.hp) &&
              m.hp > 0 &&
              typeof m.maxHp === 'number' &&
              Number.isFinite(m.maxHp) &&
              m.maxHp > 0,
          )
        : [];
      const monsters = filtered.map((m, idx) => {
        const rawX = typeof m.x === 'number' && Number.isFinite(m.x) ? m.x : RANDOM_GATE_ARENA_CENTER.x;
        const rawZ = typeof m.z === 'number' && Number.isFinite(m.z) ? m.z : RANDOM_GATE_ARENA_CENTER.z - 4;
        const safePos = clampSavedMonsterToArena(rawX, rawZ, idx, filtered.length);
        return {
          id: m.id,
          type: m.type,
          isChampion: Boolean(m.isChampion),
          hp: Math.min(Math.round(m.hp), Math.round(m.maxHp)),
          maxHp: Math.round(m.maxHp),
          x: Number(safePos.x.toFixed(2)),
          z: Number(safePos.z.toFixed(2)),
        };
      });
      if (monsters.length > 0) {
        const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
        activeGate = {
          eventId: g.eventId,
          difficulty: g.difficulty,
          locationId: typeof g.locationId === 'string' ? g.locationId : 'yasmin-east',
          locationNameAr: typeof g.locationNameAr === 'string' ? g.locationNameAr : 'ساحة المدينة',
          x: typeof g.x === 'number' && Number.isFinite(g.x) ? g.x : 18,
          z: typeof g.z === 'number' && Number.isFinite(g.z) ? g.z : 18,
          spawnedAtMs,
          expiresAtMs: clampedExpiresAt,
          totalMonsters: Math.max(monsters.length, Math.floor(g.totalMonsters || cfg.monsterCount)),
          monsters,
        };
        // Guarantee next spawn cannot overlap the current gate cycle
        if (nextSpawnAtMs < spawnedAtMs + RANDOM_GATE_INTERVAL_MS) {
          nextSpawnAtMs = spawnedAtMs + RANDOM_GATE_INTERVAL_MS;
        }
      }
    }
  }

  return {
    nextSpawnAtMs,
    lastLocationId: typeof raw.lastLocationId === 'string' ? raw.lastLocationId : null,
    eventSeq,
    claimedEventIds,
    activeGate,
  };
}

export function pickRandomGateDifficulty(rng = Math.random): RandomGateDifficulty {
  const order: RandomGateDifficulty[] = ['E', 'C', 'A', 'S'];
  const totalWeight = order.reduce(
    (sum, d) => sum + RANDOM_GATE_DIFFICULTY_CONFIGS[d].weight,
    0,
  );
  let roll = rng() * totalWeight;
  for (const d of order) {
    roll -= RANDOM_GATE_DIFFICULTY_CONFIGS[d].weight;
    if (roll <= 0) return d;
  }
  return 'E';
}

export class RandomGatesSystem {
  private readonly parentScene: THREE.Scene;
  private readonly rootGroup = new THREE.Group();
  private readonly surfaceRoot = new THREE.Group();
  private readonly arenaRoot = new THREE.Group();
  private readonly modelPool = new WarArmyModelPool();

  private nextSpawnAtMs: number;
  private lastLocationId: string | null = null;
  private eventSeq = 0;
  private claimedEventIds: string[] = [];
  private activeGate: ActiveGateRuntime | null = null;
  private elapsed = 0;
  private lowPowerLights = false;
  private surfaceVisible = true;
  private arenaVisible = false;
  private domainLockedMonsterId: string | null = null;
  private domainOverride: GojoDomainOverride | null = null;

  constructor(scene: THREE.Scene, nowMs = Date.now()) {
    this.parentScene = scene;
    this.rootGroup.name = 'random-city-gates';
    this.surfaceRoot.name = 'random-city-gates-surface';
    this.arenaRoot.name = 'random-city-gates-arena';
    this.arenaRoot.visible = false;
    this.rootGroup.add(this.surfaceRoot, this.arenaRoot);
    this.parentScene.add(this.rootGroup);
    this.nextSpawnAtMs = nowMs + RANDOM_GATE_INTERVAL_MS;
  }

  public setVisible(visible: boolean): void {
    this.rootGroup.visible = visible;
    this.surfaceVisible = visible && !this.arenaVisible;
    this.surfaceRoot.visible = this.surfaceVisible;
  }

  public setZoneVisibility(onSurface: boolean, inRandomGateWorld: boolean): void {
    this.surfaceVisible = onSurface;
    this.arenaVisible = inRandomGateWorld;
    this.surfaceRoot.visible = onSurface;
    this.arenaRoot.visible = inRandomGateWorld;
    this.rootGroup.visible = onSurface || inRandomGateWorld;
  }

  public setLowPowerLights(disablePointLight: boolean): void {
    this.lowPowerLights = disablePointLight;
    if (this.activeGate) {
      this.activeGate.surfacePointLight.visible = !disablePointLight;
      this.activeGate.arenaPointLight.visible = !disablePointLight;
      this.activeGate.arenaExitLight.visible = !disablePointLight;
    }
  }

  public isGateActive(): boolean {
    return this.activeGate !== null;
  }

  public isActiveGateCleared(): boolean {
    return Boolean(this.activeGate?.rewardGranted);
  }

  public getActiveEventId(): string | null {
    return this.activeGate?.eventId ?? null;
  }

  public getActiveDifficultyColorHex(): number {
    if (!this.activeGate) return 0x9333ea;
    return RANDOM_GATE_DIFFICULTY_CONFIGS[this.activeGate.difficulty].colorHex;
  }

  public getNextSpawnAtMs(): number {
    return this.nextSpawnAtMs;
  }

  public getClaimedEventIds(): readonly string[] {
    return this.claimedEventIds;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, margin = 0.45): void {
    const dx = pos.x - RANDOM_GATE_ARENA_CENTER.x;
    const dz = pos.z - RANDOM_GATE_ARENA_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const maxR = Math.max(4, RANDOM_GATE_ARENA_RADIUS - 0.65 - margin);
    if (dist > maxR && dist > 1e-4) {
      pos.x = RANDOM_GATE_ARENA_CENTER.x + (dx / dist) * maxR;
      pos.z = RANDOM_GATE_ARENA_CENTER.z + (dz / dist) * maxR;
    }
    if (pos.y < RANDOM_GATE_ARENA_CENTER.y) {
      pos.y = RANDOM_GATE_ARENA_CENTER.y;
    }
  }

  private clampMonsterPosToArena(pos: THREE.Vector3, margin = 0.6): void {
    const dx = pos.x - RANDOM_GATE_ARENA_CENTER.x;
    const dz = pos.z - RANDOM_GATE_ARENA_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const maxR = Math.max(4, RANDOM_GATE_MONSTER_MAX_RADIUS - margin);
    if (dist > maxR && dist > 1e-4) {
      pos.x = RANDOM_GATE_ARENA_CENTER.x + (dx / dist) * maxR;
      pos.z = RANDOM_GATE_ARENA_CENTER.z + (dz / dist) * maxR;
    }
    pos.y = RANDOM_GATE_ARENA_CENTER.y;
  }

  public setDomainLockedMonsterId(
    id: string | null,
    override: GojoDomainOverride | null = null,
  ): void {
    this.domainLockedMonsterId = id;
    this.domainOverride = override;
  }

  public getMonsterById(id: string): {
    id: string;
    nameAr: string;
    hp: number;
    maxHp: number;
    alive: boolean;
    pos: THREE.Vector3;
    rotY: number;
    isChampion: boolean;
    rootObject: THREE.Object3D;
  } | null {
    const m = this.activeGate?.monsters.find((x) => x.id === id);
    if (!m) return null;
    return {
      id: m.id,
      nameAr: m.nameAr,
      hp: m.hp,
      maxHp: m.maxHp,
      alive: m.alive,
      pos: m.pos,
      rotY: m.rotY,
      isChampion: m.isChampion,
      rootObject: m.rig.root,
    };
  }

  public updateSingleDomainMonster(
    monsterId: string,
    dt: number,
    playerPos: THREE.Vector3,
    cb: RandomGateCallbacks,
    override: GojoDomainOverride,
  ): void {
    const g = this.activeGate;
    if (!g) return;
    const m = g.monsters.find((x) => x.id === monsterId);
    if (!m || !m.alive) return;

    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;

    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - safeDt);
    if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - safeDt);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt);

    m.aggro = true;
    const dx = playerPos.x - m.pos.x;
    const dz = playerPos.z - m.pos.z;
    const dist = Math.hypot(dx, dz);
    let moveSpeed = 0;

    if (dist > m.attackRange * 0.88) {
      const inv = 1 / Math.max(0.001, dist);
      m.pos.x += dx * inv * m.speed * safeDt;
      m.pos.z += dz * inv * m.speed * safeDt;
      moveSpeed = m.speed;
    } else if (m.attackCooldown <= 0) {
      m.attackCooldown = m.type === 'fast' ? 1.1 : m.isChampion ? 1.75 : 1.45;
      m.swingTimer = 0.42;
      _tmpKnock.set(dx, 0, dz);
      if (_tmpKnock.lengthSq() > 0.0001) _tmpKnock.normalize();
      cb.onPlayerDamaged(m.damage, `${m.nameAr} (بوابة ${g.difficulty})`, _tmpKnock);
    }

    if (dist > 0.15) {
      m.rotY = Math.atan2(dx, dz);
    }

    const cx = m.pos.x - override.center.x;
    const cz = m.pos.z - override.center.z;
    const maxR = Math.max(4, override.radius - (m.isChampion ? 1.2 : 0.85));
    const cd = Math.hypot(cx, cz);
    if (cd > maxR && cd > 1e-4) {
      m.pos.x = override.center.x + (cx / cd) * maxR;
      m.pos.z = override.center.z + (cz / cd) * maxR;
    }
    m.pos.y = override.floorY;

    m.rig.root.position.set(m.pos.x, m.pos.y, m.pos.z);
    m.rig.root.rotation.y = m.rotY;
    const swingProg = m.swingTimer > 0 ? 1 - m.swingTimer / 0.42 : 0;
    this.modelPool.animateRig(m.rig, moveSpeed, swingProg, this.elapsed, m.phaseOffset, safeDt);
  }

  public applyDomainMonsterHit(
    monsterId: string,
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isShadowOrSpecial: boolean,
    labelAr: string,
    cb: RandomGateCallbacks,
    override: GojoDomainOverride,
    rng = Math.random,
  ): { appliedDamage: number; defeatedNow: boolean } {
    const g = this.activeGate;
    if (!g || g.rewardGranted || rawDamage <= 0) {
      return { appliedDamage: 0, defeatedNow: false };
    }
    const m = g.monsters.find((x) => x.id === monsterId && x.alive);
    if (!m) return { appliedDamage: 0, defeatedNow: false };

    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
    const dmg = Math.max(1, Math.round(rawDamage));
    m.hp = Math.max(0, m.hp - dmg);
    m.aggro = true;
    m.hitFlash = 0.14;

    const kdx = m.pos.x - attackerPos.x;
    const kdz = m.pos.z - attackerPos.z;
    const kd = Math.max(0.01, Math.hypot(kdx, kdz));
    m.pos.x += (kdx / kd) * (isShadowOrSpecial ? 0.55 : 0.25);
    m.pos.z += (kdz / kd) * (isShadowOrSpecial ? 0.55 : 0.25);
    const cx = m.pos.x - override.center.x;
    const cz = m.pos.z - override.center.z;
    const maxR = Math.max(4, override.radius - (m.isChampion ? 1.2 : 0.85));
    const cd = Math.hypot(cx, cz);
    if (cd > maxR && cd > 1e-4) {
      m.pos.x = override.center.x + (cx / cd) * maxR;
      m.pos.z = override.center.z + (cz / cd) * maxR;
    }
    m.pos.y = override.floorY;

    cb.combatVfx.spawnHitSparks(m.pos, isShadowOrSpecial ? 'special' : 'combo', cfg.colorHex);
    cb.onFloatingDamage(
      new THREE.Vector3(m.pos.x, m.pos.y + (m.isChampion ? 2.8 : 2.0), m.pos.z),
      dmg,
      labelAr,
      isShadowOrSpecial ? 'special' : 'normal',
    );

    let defeatedNow = false;
    if (m.hp <= 0) {
      m.alive = false;
      m.rig.root.visible = false;
      defeatedNow = true;
      cb.combatVfx.spawnBossShockwave(m.pos, cfg.coreColorHex, m.isChampion ? 3.8 : 2.1);
      cb.onMonsterDefeated?.();
      this.checkGateCleared(cb, rng);
    }
    return { appliedDamage: dmg, defeatedNow };
  }

  public getSurfacePrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const g = this.activeGate;
    if (!g || g.rewardGranted) return null;
    const d = Math.hypot(playerPos.x - g.pos.x, playerPos.z - g.pos.z);
    if (d <= RANDOM_GATE_ENTER_PROMPT_RADIUS) {
      const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
      return {
        id: `random-gate-enter-${g.eventId}`,
        kind: 'random_gate_enter',
        labelAr: `اضغط F · دخول ${cfg.titleAr}`,
        sublabelAr: 'عالم قتالي منفصل · الوحوش لا تخرج للمدينة',
      };
    }
    return null;
  }

  public getArenaExitPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const d = Math.hypot(
      playerPos.x - RANDOM_GATE_ARENA_EXIT_POS.x,
      playerPos.z - RANDOM_GATE_ARENA_EXIT_POS.z,
    );
    if (d <= RANDOM_GATE_EXIT_PROMPT_RADIUS) {
      return {
        id: 'random-gate-exit',
        kind: 'random_gate_exit',
        labelAr: 'اضغط F · العودة إلى المدينة',
        sublabelAr: 'بوابة الخروج من الصدع',
      };
    }
    return null;
  }

  public loadState(saved: RandomGateSaveState | null | undefined, nowMs = Date.now()): void {
    this.clearActiveGate();
    const norm = normalizeRandomGateState(saved, nowMs);
    this.nextSpawnAtMs = norm.nextSpawnAtMs;
    this.lastLocationId = norm.lastLocationId;
    this.eventSeq = norm.eventSeq;
    this.claimedEventIds = [...norm.claimedEventIds];

    if (norm.activeGate && norm.activeGate.expiresAtMs > nowMs) {
      this.buildRuntimeFromSave(norm.activeGate);
    } else if (IS_DEVELOPER_TEST_MODE) {
      this.nextSpawnAtMs = nowMs;
    }
  }

  public exportState(): RandomGateSaveState {
    const g = this.activeGate;
    return {
      nextSpawnAtMs: this.nextSpawnAtMs,
      lastLocationId: this.lastLocationId,
      eventSeq: this.eventSeq,
      claimedEventIds: this.claimedEventIds.slice(-MAX_CLAIMED_HISTORY),
      activeGate:
        g && !g.rewardGranted
          ? {
              eventId: g.eventId,
              difficulty: g.difficulty,
              locationId: g.locationId,
              locationNameAr: g.locationNameAr,
              x: g.pos.x,
              z: g.pos.z,
              spawnedAtMs: g.spawnedAtMs,
              expiresAtMs: g.expiresAtMs,
              totalMonsters: g.totalMonsters,
              monsters: g.monsters
                .filter((m) => m.alive && m.hp > 0)
                .map((m) => ({
                  id: m.id,
                  type: m.type,
                  isChampion: m.isChampion,
                  hp: Math.round(m.hp),
                  maxHp: Math.round(m.maxHp),
                  x: Number(m.pos.x.toFixed(2)),
                  z: Number(m.pos.z.toFixed(2)),
                })),
            }
          : null,
    };
  }

  /**
   * Attempts to spawn a new random gate event.
   * Refuses if a gate is already active (prevents overlapping events).
   * Monsters are spawned strictly inside the isolated pocket-dimension arena.
   */
  public spawnGateNow(
    nowMs: number,
    playerPos: THREE.Vector3,
    forcedDifficulty?: RandomGateDifficulty,
    rng: () => number = Math.random,
  ): boolean {
    if (this.activeGate) return false;

    const difficulty = forcedDifficulty ?? pickRandomGateDifficulty(rng);
    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[difficulty];
    const loc = this.pickLocation(playerPos, rng);

    this.eventSeq += 1;
    const eventId = `rgate-${this.eventSeq}-${difficulty}-${Math.floor(nowMs / 1000)}`;
    this.lastLocationId = loc.id;
    // Schedule next event strictly 10 minutes from this event's start (non-overlapping)
    this.nextSpawnAtMs = nowMs + RANDOM_GATE_INTERVAL_MS;

    const types = MONSTER_TYPES_BY_DIFFICULTY[difficulty];
    const monsterSpecs: NonNullable<RandomGateSaveState['activeGate']>['monsters'] = [];
    for (let i = 0; i < cfg.monsterCount; i++) {
      const isChampion = cfg.hasChampion && i === 0;
      const type = isChampion ? 'massive' : types[i % types.length];
      const angle = (i / cfg.monsterCount) * Math.PI * 2 + 0.35;
      const dist = isChampion ? 2.5 : 6.2 + (i % 3) * 2.4;
      const typeHpFactor =
        type === 'massive' ? 1.32 : type === 'armored' ? 1.18 : type === 'ranged' ? 0.84 : 0.92;
      const maxHp = Math.round(
        cfg.monsterBaseHp * typeHpFactor * (isChampion ? cfg.championHpMultiplier : 1),
      );
      monsterSpecs.push({
        id: `${eventId}-m${i}`,
        type,
        isChampion,
        hp: maxHp,
        maxHp,
        x: Number((RANDOM_GATE_ARENA_CENTER.x + Math.cos(angle) * dist).toFixed(2)),
        z: Number((RANDOM_GATE_ARENA_CENTER.z - 4.0 + Math.sin(angle) * dist).toFixed(2)),
      });
    }

    this.buildRuntimeFromSave({
      eventId,
      difficulty,
      locationId: loc.id,
      locationNameAr: loc.nameAr,
      x: loc.x,
      z: loc.z,
      spawnedAtMs: nowMs,
      expiresAtMs: nowMs + RANDOM_GATE_DURATION_MS,
      totalMonsters: cfg.monsterCount,
      monsters: monsterSpecs,
    });
    return true;
  }

  public step(dt: number, nowMs: number, cb: RandomGateCallbacks, rng = Math.random): void {
    const safeDt = Math.min(dt, 0.1);
    this.elapsed += safeDt;

    // 1. Handle brief post-clear celebration delay inside gate world before returning player to city
    if (this.activeGate && this.activeGate.rewardGranted) {
      this.activeGate.clearExitTimer -= safeDt;
      if (this.activeGate.clearExitTimer <= 0) {
        this.clearActiveGate();
        cb.onGateClearedExit?.();
      }
      return;
    }

    // Pause gate expiry while one of its monsters is locked inside Gojo Unlimited Void
    if (this.domainLockedMonsterId && this.activeGate) {
      this.activeGate.expiresAtMs += safeDt * 1000;
    }

    // 2. Check active gate 5-minute expiration FIRST (always close even if inside another dimension)
    if (this.activeGate && !this.domainLockedMonsterId && nowMs >= this.activeGate.expiresAtMs) {
      const expiredDiff = this.activeGate.difficulty;
      const expiredLoc = this.activeGate.locationNameAr;
      this.clearActiveGate();
      // Guarantee non-overlapping schedule after expiry
      if (this.nextSpawnAtMs <= nowMs) {
        this.nextSpawnAtMs = nowMs + RANDOM_GATE_INTERVAL_MS;
      }
      cb.onGateExpired(expiredDiff, expiredLoc);
      cb.onStateDirty();
      return;
    }

    // 3. Check 10-minute spawn schedule (only spawn on city surface, never overlap)
    if (!this.activeGate && !cb.inBossWorld && !cb.inRandomGateWorld && nowMs >= this.nextSpawnAtMs) {
      if (this.spawnGateNow(nowMs, cb.playerPos, undefined, rng)) {
        const spawned = this.activeGate as ActiveGateRuntime | null;
        if (spawned) {
          const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[spawned.difficulty];
          cb.combatVfx.spawnBossShockwave(spawned.pos, cfg.colorHex, 7.5);
          cb.onGateSpawned(spawned.difficulty, cfg.titleAr, spawned.locationNameAr);
          cb.onStateDirty();
        }
      }
    }

    const g = this.activeGate;
    if (!g) return;

    // 4. Animate surface portal archway VFX (portal ONLY on city surface, zero monsters)
    g.vortexDisc.rotation.z += safeDt * 1.45;
    const pulse = 1 + Math.sin(this.elapsed * 3.8) * 0.045;
    g.vortexDisc.scale.set(pulse, pulse, 1);
    g.outerRing.rotation.z -= safeDt * 0.9;
    g.innerRing.rotation.z += safeDt * 1.9;
    g.groundSeal.rotation.z += safeDt * 0.55;
    g.beaconMesh.rotation.y += safeDt * 0.65;
    const beaconMat = g.beaconMesh.material as THREE.MeshBasicMaterial;
    beaconMat.opacity = 0.14 + Math.sin(this.elapsed * 2.8) * 0.04;
    if (!this.lowPowerLights) {
      g.surfacePointLight.intensity = 3.2 + Math.sin(this.elapsed * 5.2) * 0.55;
    }
    for (let i = 0; i < g.embers.length; i++) {
      const e = g.embers[i];
      const phase = (e.userData.phase as number) ?? i;
      const radius = (e.userData.radius as number) ?? 2.0;
      const baseH = (e.userData.baseH as number) ?? 1.5;
      const a = this.elapsed * (0.9 + (i % 3) * 0.28) + phase;
      e.position.set(
        Math.cos(a) * radius,
        0.5 + ((baseH + this.elapsed * 0.85) % 4.6),
        Math.sin(a) * radius * 0.55,
      );
      e.rotation.y += safeDt * 2.5;
    }

    // 5. Monsters NEVER operate in the city! Only simulate arena combat when player is inside Random Gate World
    if (!cb.inRandomGateWorld) return;

    // Animate arena return portal & ground seal
    g.exitVortexDisc.rotation.z -= safeDt * 1.35;
    g.exitVortexDisc.scale.set(pulse, pulse, 1);
    g.exitOuterRing.rotation.z += safeDt * 0.85;
    g.exitInnerRing.rotation.z -= safeDt * 1.7;
    g.arenaFloorSeal.rotation.z += safeDt * 0.22;

    const shadowTargets = cb.getPlayerShadowTargets?.() ?? [];

    for (let i = 0; i < g.monsters.length; i++) {
      const m = g.monsters[i];
      if (!m.alive) continue;
      if (this.domainLockedMonsterId && m.id === this.domainLockedMonsterId) continue;

      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - safeDt);
      if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - safeDt);
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt);

      const distToPlayer = Math.hypot(cb.playerPos.x - m.pos.x, cb.playerPos.z - m.pos.z);
      if (!m.aggro && distToPlayer < 32) {
        m.aggro = true;
      }

      let targetPos = cb.playerPos;
      let targetIsPlayer = true;
      let targetDist = distToPlayer;

      if (m.aggro) {
        for (let s = 0; s < shadowTargets.length; s++) {
          const sh = shadowTargets[s];
          const ds = Math.hypot(sh.pos.x - m.pos.x, sh.pos.z - m.pos.z);
          if (ds < targetDist - 1.0 && ds < 18) {
            targetDist = ds;
            targetPos = sh.pos;
            targetIsPlayer = false;
          }
        }
      }

      let moveSpeed = 0;
      if (m.aggro) {
        const dx = targetPos.x - m.pos.x;
        const dz = targetPos.z - m.pos.z;
        if (targetDist > m.attackRange * 0.88) {
          const inv = 1 / Math.max(0.001, targetDist);
          m.pos.x += dx * inv * m.speed * safeDt;
          m.pos.z += dz * inv * m.speed * safeDt;
          moveSpeed = m.speed;
        } else if (m.attackCooldown <= 0) {
          m.attackCooldown = m.type === 'fast' ? 1.1 : m.isChampion ? 1.75 : 1.45;
          m.swingTimer = 0.42;
          if (targetIsPlayer) {
            _tmpKnock.set(dx, 0, dz);
            if (_tmpKnock.lengthSq() > 0.0001) _tmpKnock.normalize();
            cb.onPlayerDamaged(m.damage, `${m.nameAr} (بوابة ${g.difficulty})`, _tmpKnock);
          } else {
            cb.combatVfx.spawnHitSparks(targetPos, 'normal', 0xa855f7);
          }
        }
        if (targetDist > 0.15) {
          m.rotY = Math.atan2(dx, dz);
        }
      }

      // Soft pairwise separation among arena monsters
      for (let j = i + 1; j < g.monsters.length; j++) {
        const other = g.monsters[j];
        if (!other.alive) continue;
        const sx = m.pos.x - other.pos.x;
        const sz = m.pos.z - other.pos.z;
        const sdSq = sx * sx + sz * sz;
        const minSep = m.isChampion || other.isChampion ? 1.85 : 1.25;
        if (sdSq > 0.0001 && sdSq < minSep * minSep) {
          const sd = Math.sqrt(sdSq);
          const push = (minSep - sd) * 0.5;
          const nx = sx / sd;
          const nz = sz / sd;
          m.pos.x += nx * push;
          m.pos.z += nz * push;
          other.pos.x -= nx * push;
          other.pos.z -= nz * push;
        }
      }

      // Strictly lock every monster inside the isolated gate combat dimension
      this.clampMonsterPosToArena(m.pos, m.isChampion ? 0.85 : 0.6);

      m.rig.root.position.set(m.pos.x, RANDOM_GATE_ARENA_CENTER.y, m.pos.z);
      m.rig.root.rotation.y = m.rotY;
      const swingProg = m.swingTimer > 0 ? 1 - m.swingTimer / 0.42 : 0;
      this.modelPool.animateRig(m.rig, moveSpeed, swingProg, this.elapsed, m.phaseOffset, safeDt);
    }
  }

  public getNearestTarget(
    origin: THREE.Vector3,
    maxRange: number,
  ): { id: string; pos: THREE.Vector3; dist: number; nameAr: string } | null {
    const g = this.activeGate;
    if (!g || g.rewardGranted) return null;
    let best: { id: string; pos: THREE.Vector3; dist: number; nameAr: string } | null = null;
    for (const m of g.monsters) {
      if (!m.alive) continue;
      if (this.domainLockedMonsterId && m.id === this.domainLockedMonsterId) continue;
      const d = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = { id: m.id, pos: m.pos.clone(), dist: d, nameAr: m.nameAr };
      }
    }
    return best;
  }

  public applyPlayerOrShadowAoE(
    origin: THREE.Vector3,
    range: number,
    rawDamage: number,
    isShadowOrSpecial: boolean,
    labelAr: string,
    cb: RandomGateCallbacks,
    maxTargets = 8,
    rng = Math.random,
  ): { hitsApplied: number; totalDamage: number } {
    const g = this.activeGate;
    if (!g || g.rewardGranted || rawDamage <= 0 || !cb.inRandomGateWorld) {
      return { hitsApplied: 0, totalDamage: 0 };
    }

    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
    let hitsApplied = 0;
    let totalDamage = 0;

    for (const m of g.monsters) {
      if (!m.alive || hitsApplied >= maxTargets) continue;
      const extraRadius = m.isChampion ? 1.15 : 0.65;
      const d = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      if (d > range + extraRadius) continue;

      const dmg = Math.max(1, Math.round(rawDamage));
      m.hp = Math.max(0, m.hp - dmg);
      m.aggro = true;
      m.hitFlash = 0.14;
      hitsApplied += 1;
      totalDamage += dmg;

      cb.combatVfx.spawnHitSparks(m.pos, isShadowOrSpecial ? 'special' : 'combo', cfg.colorHex);
      cb.onFloatingDamage(
        new THREE.Vector3(m.pos.x, m.pos.y + (m.isChampion ? 2.8 : 2.0), m.pos.z),
        dmg,
        labelAr,
        isShadowOrSpecial ? 'special' : 'normal',
      );

      if (m.hp <= 0) {
        m.alive = false;
        m.rig.root.visible = false;
        cb.combatVfx.spawnBossShockwave(m.pos, cfg.coreColorHex, m.isChampion ? 3.8 : 2.1);
        cb.onMonsterDefeated?.();
      }
    }

    if (hitsApplied > 0) {
      this.checkGateCleared(cb, rng);
    }
    return { hitsApplied, totalDamage };
  }

  public getHealthBarAnchors(
    playerPos: THREE.Vector3,
    maxRange = 36,
  ): Array<{
    id: string;
    nameAr: string;
    hp: number;
    maxHp: number;
    x: number;
    y: number;
    z: number;
    isChampion: boolean;
  }> {
    const g = this.activeGate;
    if (!g || g.rewardGranted) return [];
    const out: Array<{
      id: string;
      nameAr: string;
      hp: number;
      maxHp: number;
      x: number;
      y: number;
      z: number;
      isChampion: boolean;
    }> = [];
    for (const m of g.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.pos.x - playerPos.x, m.pos.z - playerPos.z);
      if (d > maxRange) continue;
      out.push({
        id: m.id,
        nameAr: m.nameAr,
        hp: Math.round(m.hp),
        maxHp: Math.round(m.maxHp),
        x: m.pos.x,
        y: m.pos.y + (m.isChampion ? 3.2 : 2.25),
        z: m.pos.z,
        isChampion: m.isChampion,
      });
    }
    return out;
  }

  public getHudSnapshot(
    playerPos: THREE.Vector3,
    nowMs = Date.now(),
    screenBeacon: { x: number; y: number; onScreen: boolean } | null = null,
    insideRandomGate = false,
  ): RandomGateHudSnapshot | null {
    const g = this.activeGate;
    if (!g) return null;
    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
    const remainingSec = Math.max(0, Math.ceil((g.expiresAtMs - nowMs) / 1000));
    const monstersAlive = g.monsters.reduce((acc, m) => acc + (m.alive ? 1 : 0), 0);
    const dist = insideRandomGate
      ? 0
      : Math.round(Math.hypot(g.pos.x - playerPos.x, g.pos.z - playerPos.z));
    return {
      active: true,
      eventId: g.eventId,
      difficulty: g.difficulty,
      titleAr: cfg.titleAr,
      locationNameAr: g.locationNameAr,
      accentHex: cfg.accentHex,
      remainingSec,
      durationSec: Math.round(RANDOM_GATE_DURATION_MS / 1000),
      monstersAlive,
      monstersTotal: g.totalMonsters,
      distanceMeters: dist,
      x: g.pos.x,
      z: g.pos.z,
      screenBeacon,
      nextSpawnInSec: Math.max(0, Math.ceil((this.nextSpawnAtMs - nowMs) / 1000)),
      insideRandomGate,
    };
  }

  public getActiveGateWorldPosition(): THREE.Vector3 | null {
    return this.activeGate ? this.activeGate.pos.clone() : null;
  }

  public clearActiveGate(): void {
    const g = this.activeGate;
    if (!g) return;
    this.activeGate = null;
    for (const m of g.monsters) {
      g.arenaGroup.remove(m.rig.root);
      m.rig.dispose?.();
    }
    this.surfaceRoot.remove(g.surfaceGroup);
    this.arenaRoot.remove(g.arenaGroup);
    for (const geo of g.disposableGeos) geo.dispose();
    for (const mat of g.disposableMats) mat.dispose();
  }

  public dispose(): void {
    this.clearActiveGate();
    this.modelPool.dispose();
    this.parentScene.remove(this.rootGroup);
  }

  private checkGateCleared(cb: RandomGateCallbacks, rng: () => number): void {
    const g = this.activeGate;
    if (!g || g.rewardGranted) return;
    const anyAlive = g.monsters.some((m) => m.alive && m.hp > 0);
    if (anyAlive) return;

    // Duplicate reward guard (in-memory + persisted claimedEventIds)
    g.rewardGranted = true;
    g.clearExitTimer = 1.65;
    const alreadyClaimed = this.claimedEventIds.includes(g.eventId);
    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[g.difficulty];
    const eventId = g.eventId;
    const difficulty = g.difficulty;
    const locationNameAr = g.locationNameAr;

    if (!alreadyClaimed) {
      this.claimedEventIds.push(eventId);
      if (this.claimedEventIds.length > MAX_CLAIMED_HISTORY) {
        this.claimedEventIds = this.claimedEventIds.slice(-MAX_CLAIMED_HISTORY);
      }
    }

    // Visual clear shockwave inside the arena (and exit timer returns player shortly)
    cb.combatVfx.spawnBossShockwave(RANDOM_GATE_ARENA_CENTER, cfg.coreColorHex, 10.5);

    if (!alreadyClaimed) {
      let equipmentItemId: string | null = null;
      if (cfg.equipmentPool.length > 0 && rng() <= cfg.equipmentChance) {
        const pickIdx = Math.min(
          cfg.equipmentPool.length - 1,
          Math.floor(rng() * cfg.equipmentPool.length),
        );
        equipmentItemId = cfg.equipmentPool[pickIdx];
      }
      cb.onGateCleared({
        eventId,
        difficulty,
        locationNameAr,
        coins: cfg.rewardCoins,
        xp: cfg.rewardXp,
        shards: cfg.rewardShards,
        equipmentItemId,
        duplicateFallbackCoins: cfg.duplicateFallbackCoins,
        duplicateFallbackShards: cfg.duplicateFallbackShards,
      });
    }

    if (!cb.inRandomGateWorld) {
      this.clearActiveGate();
    }
    cb.onStateDirty();
  }

  private pickLocation(playerPos: THREE.Vector3, rng: () => number): RandomGateLocationSpec {
    const nonRepeat = RANDOM_GATE_LOCATIONS.filter((l) => l.id !== this.lastLocationId);
    const farEnough = nonRepeat.filter(
      (l) => Math.hypot(l.x - playerPos.x, l.z - playerPos.z) >= 12,
    );
    const pool =
      farEnough.length > 0
        ? farEnough
        : nonRepeat.length > 0
          ? nonRepeat
          : [...RANDOM_GATE_LOCATIONS];
    const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    return pool[idx];
  }

  private buildRuntimeFromSave(saved: NonNullable<RandomGateSaveState['activeGate']>): void {
    const cfg = RANDOM_GATE_DIFFICULTY_CONFIGS[saved.difficulty];
    const surfaceGroup = new THREE.Group();
    const arenaGroup = new THREE.Group();
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };

    const stoneMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x161221,
        roughness: 0.78,
        metalness: 0.28,
      }),
    );
    const runeMat = regM(
      new THREE.MeshStandardMaterial({
        color: cfg.colorHex,
        emissive: cfg.colorHex,
        emissiveIntensity: 2.2,
        roughness: 0.25,
        metalness: 0.5,
      }),
    );
    const vortexMat = regM(
      new THREE.MeshBasicMaterial({
        color: cfg.coreColorHex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const sealMat = regM(
      new THREE.MeshBasicMaterial({
        color: cfg.colorHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const beaconMat = regM(
      new THREE.MeshBasicMaterial({
        color: cfg.coreColorHex,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    // --- 1. SURFACE GATE PORTAL (ONLY the portal on street, zero monsters) ---
    const gatePivot = new THREE.Group();
    gatePivot.position.set(saved.x, 0, saved.z);
    gatePivot.rotation.y = Math.atan2(-saved.x, -saved.z);
    surfaceGroup.add(gatePivot);

    const pillarGeo = regG(new THREE.BoxGeometry(0.72, 4.9, 0.78));
    const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
    leftPillar.position.set(-2.05, 2.45, 0);
    leftPillar.castShadow = true;
    const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
    rightPillar.position.set(2.05, 2.45, 0);
    rightPillar.castShadow = true;

    const baseGeo = regG(new THREE.BoxGeometry(5.3, 0.34, 1.55));
    const basePlinth = new THREE.Mesh(baseGeo, stoneMat);
    basePlinth.position.set(0, 0.17, 0);

    const archGeo = regG(new THREE.TorusGeometry(2.1, 0.34, 8, 20, Math.PI));
    const archMesh = new THREE.Mesh(archGeo, stoneMat);
    archMesh.position.set(0, 4.5, 0);

    const keystoneGeo = regG(new THREE.OctahedronGeometry(0.54, 0));
    const keystone = new THREE.Mesh(keystoneGeo, runeMat);
    keystone.position.set(0, 6.65, 0);

    const vortexGeo = regG(new THREE.CircleGeometry(2.05, 24));
    const vortexDisc = new THREE.Mesh(vortexGeo, vortexMat);
    vortexDisc.position.set(0, 3.15, 0);
    vortexDisc.scale.set(0.95, 1.38, 1);

    const outerRingGeo = regG(new THREE.TorusGeometry(2.22, 0.085, 8, 28));
    const outerRing = new THREE.Mesh(outerRingGeo, runeMat);
    outerRing.position.set(0, 3.15, 0.06);
    const innerRingGeo = regG(new THREE.TorusGeometry(1.52, 0.06, 6, 22));
    const innerRing = new THREE.Mesh(innerRingGeo, runeMat);
    innerRing.position.set(0, 3.15, -0.06);

    const groundSeal = new THREE.Mesh(regG(new THREE.RingGeometry(2.4, 3.3, 28)), sealMat);
    groundSeal.rotation.x = -Math.PI / 2;
    groundSeal.position.set(0, 0.06, 0);

    const beaconMesh = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.32, 0.95, 34, 12, 1, true)),
      beaconMat,
    );
    beaconMesh.position.set(0, 17, 0);

    const emberGeo = regG(new THREE.OctahedronGeometry(0.11, 0));
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const e = new THREE.Mesh(emberGeo, runeMat);
      e.userData.phase = (i / 8) * Math.PI * 2;
      e.userData.radius = 1.6 + (i % 3) * 0.45;
      e.userData.baseH = i * 0.58;
      embers.push(e);
      gatePivot.add(e);
    }

    const surfacePointLight = new THREE.PointLight(cfg.colorHex, 3.2, 16, 1.7);
    surfacePointLight.position.set(0, 3.1, 0.8);
    surfacePointLight.visible = !this.lowPowerLights;

    gatePivot.add(
      leftPillar,
      rightPillar,
      basePlinth,
      archMesh,
      keystone,
      vortexDisc,
      outerRing,
      innerRing,
      groundSeal,
      beaconMesh,
      surfacePointLight,
    );

    // --- 2. ISOLATED POCKET DIMENSION COMBAT ARENA (y=-144, z=-560) ---
    const arenaFloorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x100d1b,
        roughness: 0.88,
        metalness: 0.16,
      }),
    );
    const arenaFloor = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(RANDOM_GATE_ARENA_RADIUS + 2.5, RANDOM_GATE_ARENA_RADIUS + 3.2, 1.6, 36)),
      arenaFloorMat,
    );
    arenaFloor.position.set(RANDOM_GATE_ARENA_CENTER.x, RANDOM_GATE_ARENA_CENTER.y - 0.8, RANDOM_GATE_ARENA_CENTER.z);
    arenaFloor.receiveShadow = true;
    arenaGroup.add(arenaFloor);

    // Outer circular boundary rim
    const arenaRim = new THREE.Mesh(
      regG(new THREE.TorusGeometry(RANDOM_GATE_ARENA_RADIUS + 0.25, 0.58, 10, 48)),
      stoneMat,
    );
    arenaRim.rotation.x = Math.PI / 2;
    arenaRim.position.set(RANDOM_GATE_ARENA_CENTER.x, RANDOM_GATE_ARENA_CENTER.y + 0.2, RANDOM_GATE_ARENA_CENTER.z);
    arenaGroup.add(arenaRim);

    const arenaFloorSeal = new THREE.Mesh(
      regG(new THREE.RingGeometry(RANDOM_GATE_ARENA_RADIUS - 1.8, RANDOM_GATE_ARENA_RADIUS - 0.85, 48)),
      sealMat,
    );
    arenaFloorSeal.rotation.x = -Math.PI / 2;
    arenaFloorSeal.position.set(RANDOM_GATE_ARENA_CENTER.x, RANDOM_GATE_ARENA_CENTER.y + 0.06, RANDOM_GATE_ARENA_CENTER.z);
    arenaGroup.add(arenaFloorSeal);

    const centerSeal = new THREE.Mesh(
      regG(new THREE.RingGeometry(5.5, 6.4, 32)),
      sealMat,
    );
    centerSeal.rotation.x = -Math.PI / 2;
    centerSeal.position.set(RANDOM_GATE_ARENA_CENTER.x, RANDOM_GATE_ARENA_CENTER.y + 0.06, RANDOM_GATE_ARENA_CENTER.z - 4);
    arenaGroup.add(centerSeal);

    // Ring of dark obsidian monoliths with glowing rune crystals around perimeter
    const monoGeo = regG(new THREE.ConeGeometry(1.4, 11.5, 5));
    const crystalGeo = regG(new THREE.OctahedronGeometry(0.62, 0));
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const rx = RANDOM_GATE_ARENA_CENTER.x + Math.cos(a) * (RANDOM_GATE_ARENA_RADIUS + 0.75);
      const rz = RANDOM_GATE_ARENA_CENTER.z + Math.sin(a) * (RANDOM_GATE_ARENA_RADIUS + 0.75);
      const mono = new THREE.Mesh(monoGeo, stoneMat);
      mono.position.set(rx, RANDOM_GATE_ARENA_CENTER.y + 5.2, rz);
      mono.rotation.y = a;
      mono.scale.set(1, 0.82 + (p % 3) * 0.18, 1);
      arenaGroup.add(mono);

      const shard = new THREE.Mesh(crystalGeo, runeMat);
      shard.position.set(rx * 0.96, RANDOM_GATE_ARENA_CENTER.y + 3.4 + (p % 3) * 1.1, RANDOM_GATE_ARENA_CENTER.z + Math.sin(a) * (RANDOM_GATE_ARENA_RADIUS - 0.5));
      arenaGroup.add(shard);
    }

    // Arena return portal archway placed at south edge (RANDOM_GATE_ARENA_EXIT_POS)
    const exitPivot = new THREE.Group();
    exitPivot.position.copy(RANDOM_GATE_ARENA_EXIT_POS);
    arenaGroup.add(exitPivot);

    const exitLeftPillar = new THREE.Mesh(pillarGeo, stoneMat);
    exitLeftPillar.position.set(-1.95, 2.45, 0);
    const exitRightPillar = new THREE.Mesh(pillarGeo, stoneMat);
    exitRightPillar.position.set(1.95, 2.45, 0);
    const exitBase = new THREE.Mesh(baseGeo, stoneMat);
    exitBase.position.set(0, 0.17, 0);
    const exitArch = new THREE.Mesh(archGeo, stoneMat);
    exitArch.position.set(0, 4.5, 0);
    const exitKeystone = new THREE.Mesh(keystoneGeo, runeMat);
    exitKeystone.position.set(0, 6.65, 0);
    const exitVortexDisc = new THREE.Mesh(vortexGeo, vortexMat);
    exitVortexDisc.position.set(0, 3.1, 0);
    exitVortexDisc.scale.set(0.9, 1.32, 1);
    const exitOuterRing = new THREE.Mesh(outerRingGeo, runeMat);
    exitOuterRing.position.set(0, 3.1, 0.06);
    const exitInnerRing = new THREE.Mesh(innerRingGeo, runeMat);
    exitInnerRing.position.set(0, 3.1, -0.06);

    const arenaExitLight = new THREE.PointLight(cfg.colorHex, 3.5, 18, 1.5);
    arenaExitLight.position.set(0, 3.1, -1.2);
    arenaExitLight.visible = !this.lowPowerLights;

    exitPivot.add(
      exitLeftPillar,
      exitRightPillar,
      exitBase,
      exitArch,
      exitKeystone,
      exitVortexDisc,
      exitOuterRing,
      exitInnerRing,
      arenaExitLight,
    );

    const arenaPointLight = new THREE.PointLight(cfg.coreColorHex, 4.2, 60, 1.2);
    arenaPointLight.position.set(RANDOM_GATE_ARENA_CENTER.x, RANDOM_GATE_ARENA_CENTER.y + 12, RANDOM_GATE_ARENA_CENTER.z - 2);
    arenaPointLight.visible = !this.lowPowerLights;
    arenaGroup.add(arenaPointLight);

    // --- 3. SPAWN MONSTERS STRICTLY INSIDE ISOLATED ARENA ---
    const monsters: GateMonsterActor[] = [];
    const bossIds = ['war-boss-destruction', 'war-boss-hunter', 'war-boss-darkness'] as const;
    const typeLabels: Record<WarMonsterType, string> = {
      fast: 'ذئب الصدع',
      massive: 'غول البوابة',
      ranged: 'ساحر الفراغ',
      armored: 'فارس الصدع',
    };

    for (let i = 0; i < saved.monsters.length; i++) {
      const ms = saved.monsters[i];
      const safePos = clampSavedMonsterToArena(ms.x, ms.z, i, saved.monsters.length);
      const rig =
        ms.isChampion && saved.difficulty === 'S'
          ? this.modelPool.createWarBossRig(bossIds[this.eventSeq % bossIds.length], false)
          : this.modelPool.createWarMonsterRig(ms.type);
      const scale = ms.isChampion
        ? saved.difficulty === 'S'
          ? 0.95
          : 1.38
        : ms.type === 'massive'
          ? 1.08
          : 0.96;
      rig.root.scale.setScalar(scale);
      rig.root.position.set(safePos.x, RANDOM_GATE_ARENA_CENTER.y, safePos.z);
      arenaGroup.add(rig.root);

      const angle = (i / Math.max(1, saved.monsters.length)) * Math.PI * 2;
      const homeDist = ms.isChampion ? 2.5 : 5.8 + (i % 3) * 2.1;

      monsters.push({
        id: ms.id,
        type: ms.type,
        isChampion: ms.isChampion,
        nameAr: ms.isChampion
          ? `زعيم البوابة (${saved.difficulty})`
          : `${typeLabels[ms.type]} (${saved.difficulty})`,
        hp: ms.hp,
        maxHp: ms.maxHp,
        damage: Math.round(cfg.monsterDamage * (ms.isChampion ? 1.35 : 1)),
        speed:
          cfg.monsterSpeed *
          (ms.type === 'fast' ? 1.24 : ms.type === 'massive' ? 0.84 : 1.0),
        attackRange: ms.type === 'ranged' ? 6.2 : ms.isChampion ? 2.75 : 2.15,
        pos: new THREE.Vector3(safePos.x, RANDOM_GATE_ARENA_CENTER.y, safePos.z),
        homeOffset: new THREE.Vector3(
          Math.cos(angle) * homeDist,
          0,
          Math.sin(angle) * homeDist,
        ),
        rotY: Math.atan2(
          RANDOM_GATE_ARENA_ENTRY_SPAWN.x - safePos.x,
          RANDOM_GATE_ARENA_ENTRY_SPAWN.z - safePos.z,
        ),
        attackCooldown: 0.5 + (i % 4) * 0.25,
        swingTimer: 0,
        hitFlash: 0,
        phaseOffset: i * 0.92,
        alive: true,
        aggro: false,
        rig,
      });
    }

    this.surfaceRoot.add(surfaceGroup);
    this.arenaRoot.add(arenaGroup);
    this.surfaceRoot.visible = this.surfaceVisible;
    this.arenaRoot.visible = this.arenaVisible;
    this.rootGroup.visible = this.surfaceVisible || this.arenaVisible;

    this.activeGate = {
      eventId: saved.eventId,
      difficulty: saved.difficulty,
      locationId: saved.locationId,
      locationNameAr: saved.locationNameAr,
      pos: new THREE.Vector3(saved.x, 0, saved.z),
      spawnedAtMs: saved.spawnedAtMs,
      expiresAtMs: saved.expiresAtMs,
      totalMonsters: saved.totalMonsters,
      rewardGranted: false,
      clearExitTimer: -1,
      surfaceGroup,
      arenaGroup,
      vortexDisc,
      outerRing,
      innerRing,
      beaconMesh,
      groundSeal,
      surfacePointLight,
      embers,
      exitVortexDisc,
      exitOuterRing,
      exitInnerRing,
      arenaFloorSeal,
      arenaPointLight,
      arenaExitLight,
      disposableGeos: geos,
      disposableMats: mats,
      monsters,
    };
  }
}
