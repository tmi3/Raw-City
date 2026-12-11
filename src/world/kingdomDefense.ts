import * as THREE from 'three';
import {
  CityConquestWallTier,
  FloatingDamageEvent,
  KingdomDefenseDirection,
  KingdomDefenseHudSnapshot,
  KingdomDefenseSaveState,
  PreservedFrontierProjectileState,
  PreservedFrontierRaiderState,
  ShadowRank,
  SurveillanceAlertSnapshot,
  ThreatLevel,
  WarMonsterType,
} from '../types/game';
import { WALL_TIER_SPECS } from './cityConquestData';
import { CombatVfxSystem } from './combatVfx';
import { KingdomWarSystem, WarSimulationCallbacks } from './kingdomWar';
import { MaterialLibrary } from './materials';
import { EnemyActor, NpcManager } from './npcs';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';
import { WarArmyModelPool, WarArticulatedRig } from './warArmyModels';

export const KINGDOM_WALL_BOUNDS = {
  minX: -88,
  maxX: 92,
  minZ: -79,
  maxZ: 69,
} as const;

export const WALL_HEIGHT = 6.8;
export const WALL_THICKNESS = 3.4;

type WallSide = 'north' | 'east' | 'south' | 'west';
type WallWeaponKind =
  | 'greatbow'
  | 'astral-spear'
  | 'dark-crossbow'
  | 'twin-chakram'
  | 'celestial-staff'
  | 'flame-cannon'
  | 'storm-bow'
  | 'rail-lance'
  | 'storm-trident'
  | 'spirit-grimoire'
  | 'prism-cannon'
  | 'eclipse-javelin';

interface WallGuardSpec {
  id: string;
  nameAr: string;
  rank: Extract<ShadowRank, 'S' | 'SS'>;
  side: WallSide;
  sideLabelAr: string;
  weaponKind: WallWeaponKind;
  weaponNameAr: string;
  vfxColorHex: number;
  patrolMin: number;
  patrolMax: number;
  startCoord: number;
  maxHp: number;
  damage: number;
  cooldown: number;
  attackRange: number;
  interceptRange: number;
}

interface WallGuardActor {
  spec: WallGuardSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak: THREE.Object3D;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  weaponGroup: THREE.Group;
  muzzleLocal: THREE.Vector3;
  haloRing: THREE.Mesh;
  pos: THREE.Vector3;
  yaw: number;
  patrolCoord: number;
  patrolDir: 1 | -1;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  attackCooldown: number;
  interceptCooldown: number;
  shootAnimTimer: number;
  phaseOffset: number;
}

interface GuardProjectile {
  active: boolean;
  isIntercept: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  damage: number;
  colorHex: number;
  targetKind: 'frontier' | 'war-mob' | 'war-boss' | 'city-enemy';
  targetId: string;
  guardNameAr: string;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

interface BeamEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface FrontierRaider {
  id: string;
  type: WarMonsterType;
  nameAr: string;
  side: WallSide;
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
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

interface FrontierProjectile {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  mesh: THREE.Mesh;
}

export interface KingdomDefenseUpdateContext {
  inBossArena: boolean;
  mode: 'menu' | 'playing' | 'paused';
  physics: CollisionWorld;
  war: KingdomWarSystem;
  warCallbacks: WarSimulationCallbacks;
  npcs: NpcManager;
  combatVfx: CombatVfxSystem;
  playerPos: THREE.Vector3;
  onEnemyDefeatedReward: (enemy: EnemyActor) => void;
  onFloatingDamage: (
    worldPos: THREE.Vector3,
    damage: number,
    labelAr?: string,
    kind?: FloatingDamageEvent['kind'],
  ) => void;
  onThreatDetected?: (alert: SurveillanceAlertSnapshot) => void;
  onGuardShotSound?: (isSS: boolean) => void;
  onInterceptSound?: () => void;
  onRaiderDefeated?: () => void;
  onPerimeterDefenseCleared?: () => void;
}

const SIDE_GATE_COORDS: Record<WallSide, { x: number; z: number; outwardX: number; outwardZ: number }> = {
  north: { x: 0, z: KINGDOM_WALL_BOUNDS.minZ, outwardX: 0, outwardZ: -1 },
  east: { x: KINGDOM_WALL_BOUNDS.maxX, z: 25, outwardX: 1, outwardZ: 0 },
  south: { x: 0, z: KINGDOM_WALL_BOUNDS.maxZ, outwardX: 0, outwardZ: 1 },
  west: { x: KINGDOM_WALL_BOUNDS.minX, z: -10, outwardX: -1, outwardZ: 0 },
};

const SIDE_LABELS_AR: Record<WallSide, string> = {
  north: 'الجهة الشمالية (بوابة الشمال)',
  east: 'الجهة الشرقية (بوابة العاصي الشرقية)',
  south: 'الجهة الجنوبية (بوابة الجنوب)',
  west: 'الجهة الغربية (بوابة الحرير الغربية)',
};

const DIR_LABELS_AR: Record<KingdomDefenseDirection, string> = {
  north: 'الشمال — مشارف السور الشمالي',
  northeast: 'الشمال الشرقي — حافة النهر',
  east: 'الشرق — طريق الحدائق الشرقية',
  southeast: 'الجنوب الشرقي — سهل الشرق',
  south: 'الجنوب — طريق البوابة الجنوبية',
  southwest: 'الجنوب الغربي — التلال الغربية',
  west: 'الغرب — ممر السوق الغربي',
  northwest: 'الشمال الغربي — سفح القلعة',
};

const WALL_GUARD_S_MAX_HP = 220;
const WALL_GUARD_SS_MAX_HP = 360;
const WALL_GUARD_S_DAMAGE = 38;
const WALL_GUARD_SS_DAMAGE = 62;
const WALL_GUARD_S_COOLDOWN = 1.55;
const WALL_GUARD_SS_COOLDOWN = 1.3;
const WALL_GUARD_RESPAWN_SEC = 18;

const WALL_GUARD_SPECS: WallGuardSpec[] = [
  // North Wall (z = -79): 2 Rank S + 1 Rank SS
  {
    id: 'wall-guard-n1',
    nameAr: 'سيرافين · حارس القوس الشمالي',
    rank: 'S',
    side: 'north',
    sideLabelAr: 'السور الشمالي',
    weaponKind: 'greatbow',
    weaponNameAr: 'قوس الظل العظيم',
    vfxColorHex: 0xa855f7,
    patrolMin: -40,
    patrolMax: -13,
    startCoord: -28,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },
  {
    id: 'wall-guard-n2',
    nameAr: 'كايان · قائد برج الشمال',
    rank: 'SS',
    side: 'north',
    sideLabelAr: 'السور الشمالي',
    weaponKind: 'rail-lance',
    weaponNameAr: 'حربة الشفق الأبدي',
    vfxColorHex: 0x38bdf8,
    patrolMin: -4.5,
    patrolMax: 4.5,
    startCoord: 0,
    maxHp: WALL_GUARD_SS_MAX_HP,
    damage: WALL_GUARD_SS_DAMAGE,
    cooldown: WALL_GUARD_SS_COOLDOWN,
    attackRange: 76,
    interceptRange: 66,
  },
  {
    id: 'wall-guard-n3',
    nameAr: 'نيروس · رماح الشمال الشرقي',
    rank: 'S',
    side: 'north',
    sideLabelAr: 'السور الشمالي',
    weaponKind: 'astral-spear',
    weaponNameAr: 'رمح النجم القطبي',
    vfxColorHex: 0x22d3ee,
    patrolMin: 13,
    patrolMax: 38,
    startCoord: 26,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },

  // East Wall (x = 92): 2 Rank S + 1 Rank SS
  {
    id: 'wall-guard-e1',
    nameAr: 'أستار · راصد الشرق الشمالي',
    rank: 'S',
    side: 'east',
    sideLabelAr: 'السور الشرقي',
    weaponKind: 'dark-crossbow',
    weaponNameAr: 'قوس الصاعقة المظلم',
    vfxColorHex: 0x60a5fa,
    patrolMin: -28,
    patrolMax: 14,
    startCoord: -8,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },
  {
    id: 'wall-guard-e2',
    nameAr: 'زاريون · حامي بوابة الشرق',
    rank: 'SS',
    side: 'east',
    sideLabelAr: 'السور الشرقي',
    weaponKind: 'prism-cannon',
    weaponNameAr: 'مدفع المنشور السماوي',
    vfxColorHex: 0xfbbf24,
    patrolMin: 21,
    patrolMax: 29,
    startCoord: 25,
    maxHp: WALL_GUARD_SS_MAX_HP,
    damage: WALL_GUARD_SS_DAMAGE,
    cooldown: WALL_GUARD_SS_COOLDOWN,
    attackRange: 76,
    interceptRange: 66,
  },
  {
    id: 'wall-guard-e3',
    nameAr: 'داركوس · رماي الجنوب الشرقي',
    rank: 'S',
    side: 'east',
    sideLabelAr: 'السور الشرقي',
    weaponKind: 'twin-chakram',
    weaponNameAr: 'أقراص الفجر المزدوجة',
    vfxColorHex: 0x34d399,
    patrolMin: 36,
    patrolMax: 63,
    startCoord: 50,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },

  // South Wall (z = 69): 2 Rank S + 1 Rank SS
  {
    id: 'wall-guard-s1',
    nameAr: 'ليورا · حارسة الجنوب الغربي',
    rank: 'S',
    side: 'south',
    sideLabelAr: 'السور الجنوبي',
    weaponKind: 'celestial-staff',
    weaponNameAr: 'صولجان الهاوية السماوي',
    vfxColorHex: 0xf43f5e,
    patrolMin: -40,
    patrolMax: -13,
    startCoord: -28,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },
  {
    id: 'wall-guard-s2',
    nameAr: 'فالدور · سيّد السور الجنوبي',
    rank: 'SS',
    side: 'south',
    sideLabelAr: 'السور الجنوبي',
    weaponKind: 'flame-cannon',
    weaponNameAr: 'مدفع اللهب الأسود',
    vfxColorHex: 0xf97316,
    patrolMin: -4.5,
    patrolMax: 4.5,
    startCoord: 0,
    maxHp: WALL_GUARD_SS_MAX_HP,
    damage: WALL_GUARD_SS_DAMAGE,
    cooldown: WALL_GUARD_SS_COOLDOWN,
    attackRange: 76,
    interceptRange: 66,
  },
  {
    id: 'wall-guard-s3',
    nameAr: 'ثورين · قناص الجنوب الشرقي',
    rank: 'S',
    side: 'south',
    sideLabelAr: 'السور الجنوبي',
    weaponKind: 'storm-bow',
    weaponNameAr: 'قوس البرق الملكي',
    vfxColorHex: 0x7dd3fc,
    patrolMin: 13,
    patrolMax: 38,
    startCoord: 26,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },

  // West Wall (x = -88): 2 Rank S + 1 Rank SS
  {
    id: 'wall-guard-w1',
    nameAr: 'ميرافيل · حارسة الغرب الشمالي',
    rank: 'S',
    side: 'west',
    sideLabelAr: 'السور الغربي',
    weaponKind: 'spirit-grimoire',
    weaponNameAr: 'مخطوطة الأرواح المظلمة',
    vfxColorHex: 0xc084fc,
    patrolMin: -73,
    patrolMax: -22,
    startCoord: -46,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },
  {
    id: 'wall-guard-w2',
    nameAr: 'دراكار · حارس البوابة الغربية',
    rank: 'SS',
    side: 'west',
    sideLabelAr: 'السور الغربي',
    weaponKind: 'eclipse-javelin',
    weaponNameAr: 'رمح الخسوف الأسمى',
    vfxColorHex: 0xe11d48,
    patrolMin: -14.5,
    patrolMax: -5.5,
    startCoord: -10,
    maxHp: WALL_GUARD_SS_MAX_HP,
    damage: WALL_GUARD_SS_DAMAGE,
    cooldown: WALL_GUARD_SS_COOLDOWN,
    attackRange: 76,
    interceptRange: 66,
  },
  {
    id: 'wall-guard-w3',
    nameAr: 'كاليس · رامي الغرب الجنوبي',
    rank: 'S',
    side: 'west',
    sideLabelAr: 'السور الغربي',
    weaponKind: 'storm-trident',
    weaponNameAr: 'ترايدنت العاصفة الزرقاء',
    vfxColorHex: 0x38bdf8,
    patrolMin: 2,
    patrolMax: 30,
    startCoord: 16,
    maxHp: WALL_GUARD_S_MAX_HP,
    damage: WALL_GUARD_S_DAMAGE,
    cooldown: WALL_GUARD_S_COOLDOWN,
    attackRange: 64,
    interceptRange: 54,
  },
];

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpVecC = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

function classifyDirection(x: number, z: number): KingdomDefenseDirection {
  const angleDeg = (Math.atan2(x, -z) * 180) / Math.PI; // 0 = North (-Z), 90 = East (+X), 180 = South (+Z)
  const norm = ((angleDeg % 360) + 360) % 360;
  if (norm < 22.5 || norm >= 337.5) return 'north';
  if (norm < 67.5) return 'northeast';
  if (norm < 112.5) return 'east';
  if (norm < 157.5) return 'southeast';
  if (norm < 202.5) return 'south';
  if (norm < 247.5) return 'southwest';
  if (norm < 292.5) return 'west';
  return 'northwest';
}

export class KingdomDefenseSystem {
  public readonly root = new THREE.Group();

  private readonly materials: MaterialLibrary;
  private readonly physics: CollisionWorld;
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];
  private readonly armyPool = new WarArmyModelPool();

  // Shared materials for permanent Shadow Wall Guards & Watcher Shadow
  private readonly obsidianArmorMat: THREE.MeshStandardMaterial;
  private readonly royalObsidianMat: THREE.MeshStandardMaterial;
  private readonly shadowCloakMat: THREE.MeshStandardMaterial;
  private readonly sRankGlowMat: THREE.MeshStandardMaterial;
  private readonly ssRankGoldGlowMat: THREE.MeshStandardMaterial;
  private readonly ssRankCrimsonGlowMat: THREE.MeshStandardMaterial;
  private readonly watcherWingMat: THREE.MeshStandardMaterial;
  private readonly frontierProjMat: THREE.MeshBasicMaterial;

  // Shared primitive geometries
  private readonly unitBoxGeo: THREE.BoxGeometry;
  private readonly unitCylGeo: THREE.CylinderGeometry;
  private readonly unitConeGeo: THREE.ConeGeometry;
  private readonly unitSphereGeo: THREE.SphereGeometry;
  private readonly unitOctaGeo: THREE.OctahedronGeometry;
  private readonly unitRingGeo: THREE.RingGeometry;
  private readonly projOrbGeo: THREE.OctahedronGeometry;
  private readonly beamGeo: THREE.CylinderGeometry;

  private readonly guards: WallGuardActor[] = [];
  private readonly guardProjectiles: GuardProjectile[] = [];
  private readonly beams: BeamEffect[] = [];

  // Watcher Shadow & surveillance state
  private readonly watcherRoot = new THREE.Group();
  private watcherLeftWing!: THREE.Group;
  private watcherRightWing!: THREE.Group;
  private watcherEyeMat!: THREE.MeshStandardMaterial;
  private readonly watcherPos = new THREE.Vector3(0, 23, -54);
  private watcherOrbitAngle = -Math.PI * 0.5;
  private readonly watcherLookPos = new THREE.Vector3(0, 1.5, -104);
  private readonly watcherFocusTarget = new THREE.Vector3(0, 1.5, -104);

  // Frontier Vanguard raiders (active outside threats across all 4 walls)
  private readonly raiders: FrontierRaider[] = [];
  private readonly frontierProjectiles: FrontierProjectile[] = [];
  private raiderSeq = 1;
  private frontierCycleIdx = 0;
  private frontierSpawnTimer = 6.5;

  // Surveillance & alert telemetry
  private focusMode: 'auto' | 'north' | 'east' | 'south' | 'west' = 'auto';
  private alertVisible = false;
  private alertId = 0;
  private lastThreatSignature = '';
  private activeThreat = false;
  private activeThreatDirection: KingdomDefenseDirection = 'north';
  private activeThreatDirectionAr = 'المحيط آمن';
  private activeThreatLevel: ThreatLevel = 'none';
  private activeThreatLevelAr = 'آمن';
  private activeThreatCount = 0;
  private activeThreatClosestM = 0;
  private activeThreatLocationAr = 'جميع البوابات آمنة تحت مراقبة ظل الاستطلاع';
  private activeThreatMovementAr = 'دورية استطلاع مستمرة حول الأسوار الأربعة';
  private activeThreatTargetPos = new THREE.Vector3(0, 1.5, -105);
  private wallGuardsEngagedCount = 0;
  private totalKills = 0;
  private interceptedProjectiles = 0;
  private quietClearTimer = 0;
  private wasWarPaused = false;
  private surveillanceScanAccum = 0.25;
  private guardFrameTick = 0;
  private readonly threatPointsBuf: Array<{ x: number; y: number; z: number; weight: number }> = [];

  // Kingdom Wall Tier Fortifications (shared wall tier system applied to KIRO CITY)
  private wallTier: CityConquestWallTier = 'none';
  private wallShieldMaxHp = WALL_TIER_SPECS.none.durability;
  private wallShieldHp = WALL_TIER_SPECS.none.durability;
  private guardHpScale = 1;
  private guardDamageScale = 1;
  private guardCooldownScale = 1;
  private guardRangeBonus = 0;
  private readonly wallUpgradeGroup = new THREE.Group();
  private wallUpgradeGeos: THREE.BufferGeometry[] = [];
  private wallUpgradeMats: THREE.Material[] = [];
  private readonly wallTurretPositions: Array<{ x: number; y: number; z: number; isCorner: boolean }> = [];
  private readonly towerTurrets: Array<{
    pos: THREE.Vector3;
    isCorner: boolean;
    cooldown: number;
    crystalMesh: THREE.Mesh;
    ringMesh: THREE.Mesh;
  }> = [];

  constructor(materials: MaterialLibrary, physics: CollisionWorld) {
    this.materials = materials;
    this.physics = physics;

    this.unitBoxGeo = this.regGeo(new THREE.BoxGeometry(1, 1, 1));
    this.unitCylGeo = this.regGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
    this.unitConeGeo = this.regGeo(new THREE.ConeGeometry(0.5, 1, 7));
    this.unitSphereGeo = this.regGeo(new THREE.SphereGeometry(0.5, 10, 8));
    this.unitOctaGeo = this.regGeo(new THREE.OctahedronGeometry(0.5, 0));
    this.unitRingGeo = this.regGeo(new THREE.RingGeometry(0.75, 1.0, 24));
    this.unitRingGeo.rotateX(-Math.PI / 2);
    this.projOrbGeo = this.regGeo(new THREE.OctahedronGeometry(0.24, 0));
    this.beamGeo = this.regGeo(new THREE.CylinderGeometry(0.065, 0.065, 1, 6));

    this.obsidianArmorMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x10131f, roughness: 0.36, metalness: 0.78 }),
    );
    this.royalObsidianMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x141024, roughness: 0.3, metalness: 0.86 }),
    );
    this.shadowCloakMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x090b12,
        roughness: 0.85,
        metalness: 0.12,
        side: THREE.DoubleSide,
      }),
    );
    this.sRankGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x6366f1,
        emissiveIntensity: 2.2,
        roughness: 0.2,
        toneMapped: false,
      }),
    );
    this.ssRankGoldGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.35,
        roughness: 0.18,
        toneMapped: false,
      }),
    );
    this.ssRankCrimsonGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0x9333ea,
        emissiveIntensity: 2.45,
        roughness: 0.18,
        toneMapped: false,
      }),
    );
    this.watcherWingMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x121933,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.65,
        roughness: 0.45,
        metalness: 0.4,
        side: THREE.DoubleSide,
      }),
    );
    this.frontierProjMat = this.regMat(
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );

    this.wallUpgradeGroup.name = 'RawCityWallUpgrades';
    this.buildPerimeterWallsAndTowers();
    this.root.add(this.wallUpgradeGroup);
    this.buildPermanentWallGuards();
    this.buildWatcherShadow();
    this.initProjectilePools();
    this.applyWallTier('none');
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.ownedGeos.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.ownedMats.push(m);
    return m;
  }

  private addScaled(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    sx: number,
    sy: number,
    sz: number,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = false,
  ): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px, py, pz);
    if (rx !== 0 || ry !== 0 || rz !== 0) {
      m.rotation.set(rx, ry, rz);
    }
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // =========================================================================
  // 1. PERIMETER STONE WALLS, WATCHTOWERS, GATES, WATER-ARCHES & ACCESS RAMPS
  // =========================================================================
  private buildPerimeterWallsAndTowers(): void {
    const wallsGroup = new THREE.Group();
    this.root.add(wallsGroup);

    const { minX, maxX, minZ, maxZ } = KINGDOM_WALL_BOUNDS;
    const riverMinX = 56;
    const riverMaxX = 68;

    // North Wall (z = -79): spans x = -88..92, Gate at [-5.2, 5.2], River Arch at [56, 68]
    this.buildWallSpan(wallsGroup, 'north', -88, -5.2, minZ);
    this.buildWallSpan(wallsGroup, 'north', 5.2, riverMinX, minZ);
    this.buildRiverArch(wallsGroup, riverMinX, riverMaxX, minZ);
    this.buildWallSpan(wallsGroup, 'north', riverMaxX, 92, minZ);
    this.buildGatehouse(wallsGroup, 'north', 0, minZ, 10.4);

    // South Wall (z = 69): spans x = -88..92, Gate at [-5.2, 5.2], River Arch at [56, 68]
    this.buildWallSpan(wallsGroup, 'south', -88, -5.2, maxZ);
    this.buildWallSpan(wallsGroup, 'south', 5.2, riverMinX, maxZ);
    this.buildRiverArch(wallsGroup, riverMinX, riverMaxX, maxZ);
    this.buildWallSpan(wallsGroup, 'south', riverMaxX, 92, maxZ);
    this.buildGatehouse(wallsGroup, 'south', 0, maxZ, 10.4);

    // West Wall (x = -88): spans z = -79..69, Gate centered at z = -10 ([-15.2, -4.8])
    this.buildWallSpan(wallsGroup, 'west', -79, -15.2, minX);
    this.buildWallSpan(wallsGroup, 'west', -4.8, 69, minX);
    this.buildGatehouse(wallsGroup, 'west', minX, -10, 10.4);

    // East Wall (x = 92): spans z = -79..69, Gate centered at z = 25 ([20.4, 29.6])
    this.buildWallSpan(wallsGroup, 'east', -79, 20.4, maxX);
    this.buildWallSpan(wallsGroup, 'east', 29.6, 69, maxX);
    this.buildGatehouse(wallsGroup, 'east', maxX, 25, 9.2);

    // 4 Corner Bastion Watchtowers
    this.buildWatchtower(wallsGroup, minX, minZ, 7.6, 15.6, true, true);
    this.buildWatchtower(wallsGroup, maxX, minZ, 7.6, 15.6, true, true);
    this.buildWatchtower(wallsGroup, minX, maxZ, 7.6, 15.6, true, true);
    this.buildWatchtower(wallsGroup, maxX, maxZ, 7.6, 15.6, true, true);

    // 6 Mid-wall Watchtowers
    this.buildWatchtower(wallsGroup, -44, minZ, 5.6, 13.4, false, true);
    this.buildWatchtower(wallsGroup, 42, minZ, 5.6, 13.4, false, true);
    this.buildWatchtower(wallsGroup, -44, maxZ, 5.6, 13.4, false, true);
    this.buildWatchtower(wallsGroup, 42, maxZ, 5.6, 13.4, false, true);
    this.buildWatchtower(wallsGroup, minX, 34, 5.6, 13.4, false, true);
    this.buildWatchtower(wallsGroup, maxX, -32, 5.6, 13.4, false, true);

    // 4 Inner Stone Access Ramps so players can climb onto any wall walkway
    this.buildAccessRamp(wallsGroup, 12, 25, minZ + 3.4, 'x', 'max'); // North-East ramp rising up toward North Wall
    this.buildAccessRamp(wallsGroup, -25, -12, maxZ - 3.4, 'x', 'min'); // South-West ramp
    this.buildAccessRamp(wallsGroup, 12, 25, minX + 3.4, 'z', 'max'); // West-South ramp
    this.buildAccessRamp(wallsGroup, -25, -12, maxX - 3.4, 'z', 'min'); // East-North ramp

    batchStaticGroupMeshes(wallsGroup, {
      cellSize: 56,
      trackGeo: (g) => this.regGeo(g),
      disableSmallShadows: true,
      freezeMatrices: true,
    });
  }

  private buildWallSpan(
    parent: THREE.Group,
    side: WallSide,
    start: number,
    end: number,
    fixedCoord: number,
  ): void {
    const len = end - start;
    if (len <= 0.2) return;
    const mid = (start + end) * 0.5;
    const horizontal = side === 'north' || side === 'south';
    const w = horizontal ? len : WALL_THICKNESS;
    const d = horizontal ? WALL_THICKNESS : len;
    const cx = horizontal ? mid : fixedCoord;
    const cz = horizontal ? fixedCoord : mid;

    // Lower basalt plinth
    this.addScaled(parent, this.unitBoxGeo, this.materials.basaltDark, w + 0.3, 1.35, d + 0.3, cx, 0.675, cz);
    // Main thick stone curtain wall
    this.addScaled(parent, this.unitBoxGeo, this.materials.aleppoStone, w, WALL_HEIGHT - 1.35, d, cx, 1.35 + (WALL_HEIGHT - 1.35) * 0.5, cz, 0, 0, 0, true);
    // Decorative Syrian Ablaq course near upper third
    this.addScaled(parent, this.unitBoxGeo, this.materials.ablaq, w + 0.12, 1.1, d + 0.12, cx, 5.15, cz);
    // Walkable stone walkway slab
    this.addScaled(parent, this.unitBoxGeo, this.materials.travertine, w + 0.16, 0.28, d + 0.16, cx, WALL_HEIGHT - 0.14, cz);

    // Solid main collider up to WALL_HEIGHT so ground troops cannot clip through while entities at y >= 6.8 walk cleanly on top
    this.physics.addCenteredBox(cx, WALL_HEIGHT * 0.5, cz, w, WALL_HEIGHT, d, 'solid', 'stone', 'kingdom-wall');

    // Outer crenelated parapet (blocks falls outward)
    const outwardSign = side === 'north' || side === 'west' ? -1 : 1;
    const parapetOffset = outwardSign * (WALL_THICKNESS * 0.5 - 0.24);
    const px = horizontal ? cx : fixedCoord + parapetOffset;
    const pz = horizontal ? fixedCoord + parapetOffset : cz;
    const pw = horizontal ? len : 0.48;
    const pd = horizontal ? 0.48 : len;

    this.addScaled(parent, this.unitBoxGeo, this.materials.limestoneTrim, pw, 0.9, pd, px, WALL_HEIGHT + 0.45, pz);
    this.physics.addCenteredBox(px, WALL_HEIGHT + 0.65, pz, pw, 1.3, pd, 'solid', 'stone', 'kingdom-wall');

    // Merlons (crenelation teeth) & exterior buttresses every ~4.5m
    const step = 4.6;
    const count = Math.max(1, Math.floor(len / step));
    for (let i = 0; i < count; i++) {
      const posAlong = start + (i + 0.5) * (len / count);
      const mx = horizontal ? posAlong : px;
      const mz = horizontal ? pz : posAlong;
      this.addScaled(
        parent,
        this.unitBoxGeo,
        i % 2 === 0 ? this.materials.aleppoStone : this.materials.limestoneTrim,
        horizontal ? 1.55 : 0.52,
        0.72,
        horizontal ? 0.52 : 1.55,
        mx,
        WALL_HEIGHT + 1.18,
        mz,
      );

      if (i % 2 === 0) {
        const bx = horizontal ? posAlong : fixedCoord + outwardSign * (WALL_THICKNESS * 0.5 + 0.35);
        const bz = horizontal ? fixedCoord + outwardSign * (WALL_THICKNESS * 0.5 + 0.35) : posAlong;
        this.addScaled(
          parent,
          this.unitBoxGeo,
          this.materials.basaltDark,
          horizontal ? 0.95 : 0.72,
          WALL_HEIGHT - 0.8,
          horizontal ? 0.72 : 0.95,
          bx,
          (WALL_HEIGHT - 0.8) * 0.5,
          bz,
        );
      }

      if (i % 3 === 1) {
        // Warm brass lantern sconce facing inward toward city courtyard
        const ix = horizontal ? posAlong : fixedCoord - outwardSign * (WALL_THICKNESS * 0.5 + 0.25);
        const iz = horizontal ? fixedCoord - outwardSign * (WALL_THICKNESS * 0.5 + 0.25) : posAlong;
        this.addScaled(parent, this.unitBoxGeo, this.materials.brass, 0.22, 0.28, 0.22, ix, 4.4, iz);
        this.addScaled(parent, this.unitOctaGeo, this.materials.lanternGlow, 0.26, 0.32, 0.26, ix, 4.15, iz);
      }
    }
  }

  private buildGatehouse(
    parent: THREE.Group,
    side: WallSide,
    cx: number,
    cz: number,
    gateWidth: number,
  ): void {
    const horizontal = side === 'north' || side === 'south';
    const bridgeW = horizontal ? gateWidth + 0.6 : WALL_THICKNESS + 0.4;
    const bridgeD = horizontal ? WALL_THICKNESS + 0.4 : gateWidth + 0.6;

    // Overhead bridge arch & walkable top deck (minY = 5.9, maxY = 6.8) -> leaves clear 5.9m tall open roadway underneath!
    this.addScaled(parent, this.unitBoxGeo, this.materials.ablaq, bridgeW, 0.9, bridgeD, cx, 6.35, cz);
    this.addScaled(parent, this.unitBoxGeo, this.materials.travertine, bridgeW + 0.2, 0.24, bridgeD + 0.2, cx, WALL_HEIGHT - 0.12, cz);
    this.physics.addCenteredBox(cx, 6.35, cz, bridgeW, 0.9, bridgeD, 'solid', 'stone', 'kingdom-wall');

    // Outer parapet on bridge top
    const outwardSign = side === 'north' || side === 'west' ? -1 : 1;
    const pOff = outwardSign * (WALL_THICKNESS * 0.5 - 0.2);
    this.addScaled(
      parent,
      this.unitBoxGeo,
      this.materials.limestoneTrim,
      horizontal ? gateWidth : 0.48,
      0.95,
      horizontal ? 0.48 : gateWidth,
      horizontal ? cx : cx + pOff,
      WALL_HEIGHT + 0.48,
      horizontal ? cz + pOff : cz,
    );
    this.physics.addCenteredBox(
      horizontal ? cx : cx + pOff,
      WALL_HEIGHT + 0.65,
      horizontal ? cz + pOff : cz,
      horizontal ? gateWidth : 0.48,
      1.3,
      horizontal ? 0.48 : gateWidth,
      'solid',
      'stone',
      'kingdom-wall',
    );

    // Brass crest centerpiece above the gate
    this.addScaled(
      parent,
      this.unitOctaGeo,
      this.materials.brass,
      1.1,
      1.35,
      1.1,
      cx,
      WALL_HEIGHT + 1.35,
      cz,
    );

    // Flanking twin gatehouse watchtowers
    const flankDist = gateWidth * 0.5 + 2.6;
    if (horizontal) {
      this.buildWatchtower(parent, cx - flankDist, cz, 5.2, 12.6, false);
      this.buildWatchtower(parent, cx + flankDist, cz, 5.2, 12.6, false);
    } else {
      this.buildWatchtower(parent, cx, cz - flankDist, 5.2, 12.6, false);
      this.buildWatchtower(parent, cx, cz + flankDist, 5.2, 12.6, false);
    }

    // Swung-open massive timber & iron gate doors tucked neatly on the inside flanks (preserving free entry & exit!)
    const inwardSign = -outwardSign;
    const doorOffsetAlong = gateWidth * 0.5 - 0.38;
    const doorOffsetIn = inwardSign * 2.05;
    for (const dir of [-1, 1] as const) {
      const dx = horizontal ? cx + dir * doorOffsetAlong : cx + doorOffsetIn;
      const dz = horizontal ? cz + doorOffsetIn : cz + dir * doorOffsetAlong;
      this.addScaled(
        parent,
        this.unitBoxGeo,
        this.materials.woodDark,
        horizontal ? 0.34 : 3.4,
        5.5,
        horizontal ? 3.4 : 0.34,
        dx,
        2.75,
        dz,
      );
      this.addScaled(
        parent,
        this.unitBoxGeo,
        this.materials.wroughtIron,
        horizontal ? 0.42 : 3.5,
        0.22,
        horizontal ? 3.5 : 0.42,
        dx,
        1.5,
        dz,
      );
      this.addScaled(
        parent,
        this.unitBoxGeo,
        this.materials.wroughtIron,
        horizontal ? 0.42 : 3.5,
        0.22,
        horizontal ? 3.5 : 0.42,
        dx,
        4.1,
        dz,
      );
    }
  }

  private buildRiverArch(parent: THREE.Group, xMin: number, xMax: number, z: number): void {
    const cx = (xMin + xMax) * 0.5;
    const span = xMax - xMin;
    // Upper stone bridge wall across river channel
    this.addScaled(parent, this.unitBoxGeo, this.materials.ablaq, span, 3.6, WALL_THICKNESS, cx, 5.0, z, 0, 0, 0, true);
    this.addScaled(parent, this.unitBoxGeo, this.materials.travertine, span, 0.28, WALL_THICKNESS + 0.16, cx, WALL_HEIGHT - 0.14, z);
    this.physics.addCenteredBox(cx, 5.0, z, span, 3.6, WALL_THICKNESS, 'solid', 'stone', 'kingdom-wall');

    // Outer parapet
    const outSign = z < 0 ? -1 : 1;
    const pz = z + outSign * (WALL_THICKNESS * 0.5 - 0.24);
    this.addScaled(parent, this.unitBoxGeo, this.materials.limestoneTrim, span, 0.9, 0.48, cx, WALL_HEIGHT + 0.45, pz);
    this.physics.addCenteredBox(cx, WALL_HEIGHT + 0.65, pz, span, 1.3, 0.48, 'solid', 'stone', 'kingdom-wall');

    // Wrought-iron water portcullis bars blocking enemies from wading underneath the river arch
    for (let x = xMin + 0.9; x <= xMax - 0.9; x += 1.25) {
      this.addScaled(parent, this.unitCylGeo, this.materials.wroughtIron, 0.14, 3.9, 0.14, x, 1.4, z);
    }
    this.addScaled(parent, this.unitBoxGeo, this.materials.wroughtIron, span - 0.4, 0.18, 0.22, cx, 1.8, z);
    this.physics.addCenteredBox(cx, 1.5, z, span, 3.4, 1.2, 'solid', 'stone', 'kingdom-wall');
  }

  private buildWatchtower(
    parent: THREE.Group,
    x: number,
    z: number,
    width: number,
    height: number,
    isCorner: boolean,
    registerTurret = false,
  ): void {
    if (registerTurret) {
      this.wallTurretPositions.push({ x, y: height + 3.65, z, isCorner });
    }
    this.addScaled(parent, this.unitBoxGeo, this.materials.basaltDark, width + 0.4, 1.6, width + 0.4, x, 0.8, z);
    this.addScaled(
      parent,
      this.unitBoxGeo,
      this.materials.aleppoStone,
      width,
      height - 1.6,
      width,
      x,
      1.6 + (height - 1.6) * 0.5,
      z,
      0,
      0,
      0,
      true,
    );
    this.addScaled(parent, this.unitBoxGeo, this.materials.ablaq, width + 0.24, 1.15, width + 0.24, x, height - 2.4, z);
    this.addScaled(parent, this.unitBoxGeo, this.materials.limestoneTrim, width + 0.6, 0.55, width + 0.6, x, height, z);

    // Watchtower upper parapet corner piers + glowing brass finial dome
    const roofOffset = width * 0.5 - 0.42;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.addScaled(
          parent,
          this.unitBoxGeo,
          this.materials.limestoneTrim,
          0.95,
          1.35,
          0.95,
          x + sx * roofOffset,
          height + 0.85,
          z + sz * roofOffset,
        );
      }
    }
    this.addScaled(
      parent,
      this.unitConeGeo,
      isCorner ? this.materials.copperPatina : this.materials.basaltDark,
      width * 0.62,
      2.6,
      width * 0.62,
      x,
      height + 1.65,
      z,
    );
    this.addScaled(
      parent,
      this.unitOctaGeo,
      this.materials.lanternGlow,
      0.7,
      0.9,
      0.7,
      x,
      height + 3.2,
      z,
    );

    // Solid collider up to wall walkway height plus upper tower body so climbing players cannot clip through watchtower masonry
    this.physics.addCenteredBox(x, WALL_HEIGHT * 0.5, z, width, WALL_HEIGHT, width, 'solid', 'stone', 'kingdom-wall');
    if (height > WALL_HEIGHT + 0.2) {
      this.physics.addCenteredBox(
        x,
        WALL_HEIGHT + (height - WALL_HEIGHT) * 0.5,
        z,
        width,
        height - WALL_HEIGHT,
        width,
        'solid',
        'stone',
        'kingdom-wall',
      );
    }
  }

  private buildAccessRamp(
    parent: THREE.Group,
    aMin: number,
    aMax: number,
    fixedCoord: number,
    axis: 'x' | 'z',
    highEnd: 'min' | 'max',
  ): void {
    const steps = 16;
    const width = 3.2;
    const span = aMax - aMin;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const elev = (highEnd === 'max' ? t : 1 - t) * WALL_HEIGHT;
      const along = aMin + t * span;
      const cx = axis === 'x' ? along : fixedCoord;
      const cz = axis === 'x' ? fixedCoord : along;
      const stepW = axis === 'x' ? span / steps + 0.08 : width;
      const stepD = axis === 'x' ? width : span / steps + 0.08;
      this.addScaled(parent, this.unitBoxGeo, this.materials.aleppoStone, stepW, elev, stepD, cx, elev * 0.5, cz);
    }

    this.physics.addRamp({
      minX: axis === 'x' ? aMin : fixedCoord - width * 0.5,
      maxX: axis === 'x' ? aMax : fixedCoord + width * 0.5,
      minZ: axis === 'x' ? fixedCoord - width * 0.5 : aMin,
      maxZ: axis === 'x' ? fixedCoord + width * 0.5 : aMax,
      axis,
      startY: highEnd === 'max' ? 0.14 : WALL_HEIGHT,
      endY: highEnd === 'max' ? WALL_HEIGHT : 0.14,
      surface: 'stone',
    });
  }

  // =========================================================================
  // 2. 12 PERMANENT WALL SHADOW GUARDS (8 RANK S + 4 RANK SS)
  // =========================================================================
  private buildPermanentWallGuards(): void {
    for (const spec of WALL_GUARD_SPECS) {
      const guard = this.createWallGuardActor(spec);
      this.guards.push(guard);
      this.root.add(guard.root);
    }
  }

  private createWallGuardActor(spec: WallGuardSpec): WallGuardActor {
    const isSS = spec.rank === 'SS';
    const armorMat = isSS ? this.royalObsidianMat : this.obsidianArmorMat;
    const glowMat = isSS ? this.ssRankCrimsonGlowMat : this.sRankGlowMat;
    const trimMat = isSS ? this.ssRankGoldGlowMat : this.sRankGlowMat;

    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    bodyPivot.scale.setScalar(isSS ? 1.24 : 1.08);
    root.add(bodyPivot);

    const torso = new THREE.Group();
    torso.position.set(0, 1.05, 0);
    bodyPivot.add(torso);

    this.addScaled(torso, this.unitCylGeo, armorMat, 0.54, 0.66, 0.38, 0, 0.2, 0, 0, 0, 0, true);
    this.addScaled(torso, this.unitOctaGeo, trimMat, 0.16, 0.22, 0.1, 0, 0.26, 0.2);
    this.addScaled(torso, this.unitBoxGeo, glowMat, 0.05, 0.48, 0.4, -0.12, 0.2, 0, 0, 0, 0.24);
    this.addScaled(torso, this.unitBoxGeo, glowMat, 0.05, 0.48, 0.4, 0.12, 0.2, 0, 0, 0, -0.24);

    // Shadow flowing cape
    const cloak = new THREE.Group();
    this.addScaled(cloak, this.unitBoxGeo, this.shadowCloakMat, 0.68, 1.12, 0.06, 0, -0.32, -0.22, 0.15, 0, 0);
    this.addScaled(cloak, this.unitBoxGeo, glowMat, 0.68, 0.07, 0.07, 0, -0.84, -0.29, 0.15, 0, 0);
    torso.add(cloak);

    // Rank SS Articulated Shadow Wings
    let leftWing: THREE.Group | undefined;
    let rightWing: THREE.Group | undefined;
    if (isSS) {
      const buildWing = (side: -1 | 1) => {
        const wing = new THREE.Group();
        wing.position.set(side * 0.22, 0.36, -0.24);
        this.addScaled(wing, this.unitBoxGeo, this.shadowCloakMat, 0.95, 0.38, 0.04, side * 0.48, 0.22, -0.05, 0, 0, side * 0.35);
        this.addScaled(wing, this.unitConeGeo, trimMat, 0.14, 0.92, 0.05, side * 0.92, 0.42, -0.06, 0, 0, -side * 1.1);
        this.addScaled(wing, this.unitConeGeo, glowMat, 0.12, 0.68, 0.05, side * 0.68, -0.04, -0.06, 0, 0, -side * 1.45);
        torso.add(wing);
        return wing;
      };
      leftWing = buildWing(-1);
      rightWing = buildWing(1);
    }

    // Hooded Helm / Crown
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0);
    torso.add(head);
    this.addScaled(head, this.unitBoxGeo, armorMat, 0.28, 0.32, 0.28, 0, 0.12, 0, 0, 0, 0, true);
    this.addScaled(head, this.unitBoxGeo, trimMat, 0.2, 0.048, 0.06, 0, 0.14, 0.15); // visor slit
    if (isSS) {
      this.addScaled(head, this.unitConeGeo, trimMat, 0.065, 0.34, 0.065, -0.13, 0.38, 0, 0, 0, 0.24);
      this.addScaled(head, this.unitConeGeo, trimMat, 0.065, 0.34, 0.065, 0.13, 0.38, 0, 0, 0, -0.24);
      this.addScaled(head, this.unitOctaGeo, glowMat, 0.11, 0.18, 0.11, 0, 0.42, 0.04);
    } else {
      this.addScaled(head, this.unitConeGeo, armorMat, 0.36, 0.34, 0.38, 0, 0.24, -0.03);
    }

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.36, 0.42, 0);
    this.addScaled(leftArm, this.unitBoxGeo, armorMat, 0.22, 0.2, 0.22, -0.04, 0.04, 0);
    this.addScaled(leftArm, this.unitCylGeo, armorMat, 0.14, 0.56, 0.14, 0, -0.26, 0);
    torso.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.36, 0.42, 0);
    this.addScaled(rightArm, this.unitBoxGeo, armorMat, 0.22, 0.2, 0.22, 0.04, 0.04, 0);
    this.addScaled(rightArm, this.unitCylGeo, armorMat, 0.14, 0.56, 0.14, 0, -0.26, 0);

    // Distinct custom 3D Ranged Weapon per Guard
    const weaponMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: spec.vfxColorHex,
        emissive: spec.vfxColorHex,
        emissiveIntensity: 1.9,
        roughness: 0.2,
        toneMapped: false,
      }),
    );
    const { group: weaponGroup, muzzleLocal } = this.buildDistinctRangedWeapon(spec.weaponKind, armorMat, weaponMat);
    weaponGroup.position.set(0, -0.52, 0.14);
    rightArm.add(weaponGroup);
    torso.add(rightArm);

    const buildLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.16, 0.86, 0);
      this.addScaled(leg, this.unitCylGeo, armorMat, 0.18, 0.82, 0.2, 0, -0.41, 0, 0, 0, 0, true);
      bodyPivot.add(leg);
      return leg;
    };

    const haloRing = this.addScaled(root, this.unitRingGeo, trimMat, isSS ? 1.25 : 0.95, 1, isSS ? 1.25 : 0.95, 0, 0.06, 0);

    const pos = this.coordToWallTopPos(spec.side, spec.startCoord);
    const yaw = this.sideOutwardYaw(spec.side);
    root.position.copy(pos);
    root.rotation.y = yaw;

    return {
      spec,
      root,
      bodyPivot,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg: buildLeg(-1),
      rightLeg: buildLeg(1),
      cloak,
      leftWing,
      rightWing,
      weaponGroup,
      muzzleLocal,
      haloRing,
      pos,
      yaw,
      patrolCoord: spec.startCoord,
      patrolDir: 1,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      respawnTimer: 0,
      attackCooldown: Math.random() * 0.5,
      interceptCooldown: 0,
      shootAnimTimer: 0,
      phaseOffset: Math.random() * Math.PI * 2,
    };
  }

  private buildDistinctRangedWeapon(
    kind: WallWeaponKind,
    frameMat: THREE.Material,
    glowMat: THREE.Material,
  ): { group: THREE.Group; muzzleLocal: THREE.Vector3 } {
    const g = new THREE.Group();
    const muzzleLocal = new THREE.Vector3(0, 0, 1.0);

    switch (kind) {
      case 'greatbow':
      case 'storm-bow': {
        this.addScaled(g, this.unitBoxGeo, frameMat, 0.08, 1.65, 0.1, 0, 0.1, 0.25);
        this.addScaled(g, this.unitBoxGeo, glowMat, 0.04, 1.45, 0.04, 0, 0.1, 0.34);
        this.addScaled(g, this.unitCylGeo, glowMat, 0.04, 1.05, 0.04, 0, 0.1, 0.55, Math.PI * 0.5, 0, 0);
        muzzleLocal.set(0, 0.1, 1.05);
        break;
      }
      case 'astral-spear':
      case 'storm-trident':
      case 'eclipse-javelin': {
        g.rotation.x = Math.PI * 0.44;
        this.addScaled(g, this.unitCylGeo, frameMat, 0.06, 1.9, 0.06, 0, 0.5, 0);
        this.addScaled(g, this.unitConeGeo, glowMat, 0.18, 0.48, 0.12, 0, 1.6, 0);
        if (kind === 'storm-trident') {
          this.addScaled(g, this.unitConeGeo, glowMat, 0.09, 0.32, 0.09, -0.16, 1.48, 0);
          this.addScaled(g, this.unitConeGeo, glowMat, 0.09, 0.32, 0.09, 0.16, 1.48, 0);
        }
        muzzleLocal.set(0, 1.75, 0);
        break;
      }
      case 'dark-crossbow':
      case 'rail-lance': {
        this.addScaled(g, this.unitBoxGeo, frameMat, 0.14, 0.14, 1.35, 0, 0.05, 0.55);
        this.addScaled(g, this.unitBoxGeo, glowMat, 0.95, 0.06, 0.12, 0, 0.08, 0.95);
        this.addScaled(g, this.unitBoxGeo, glowMat, 0.05, 0.05, 1.25, 0, 0.12, 0.6);
        muzzleLocal.set(0, 0.1, 1.25);
        break;
      }
      case 'twin-chakram': {
        this.addScaled(g, this.unitRingGeo, glowMat, 0.68, 1, 0.68, 0, 0, 0.45, Math.PI * 0.5, 0, 0);
        this.addScaled(g, this.unitOctaGeo, frameMat, 0.22, 0.22, 0.12, 0, 0, 0.45);
        muzzleLocal.set(0, 0, 0.85);
        break;
      }
      case 'celestial-staff':
      case 'spirit-grimoire': {
        if (kind === 'spirit-grimoire') {
          this.addScaled(g, this.unitBoxGeo, frameMat, 0.45, 0.08, 0.56, 0, 0.05, 0.42, -0.25, 0, 0);
          this.addScaled(g, this.unitOctaGeo, glowMat, 0.24, 0.32, 0.24, 0, 0.34, 0.45);
          muzzleLocal.set(0, 0.34, 0.6);
        } else {
          g.rotation.x = Math.PI * 0.4;
          this.addScaled(g, this.unitCylGeo, frameMat, 0.06, 1.85, 0.06, 0, 0.45, 0);
          this.addScaled(g, this.unitOctaGeo, glowMat, 0.24, 0.32, 0.24, 0, 1.5, 0);
          muzzleLocal.set(0, 1.65, 0);
        }
        break;
      }
      case 'flame-cannon':
      case 'prism-cannon': {
        this.addScaled(g, this.unitCylGeo, frameMat, 0.24, 1.15, 0.24, 0, 0.05, 0.52, Math.PI * 0.5, 0, 0);
        this.addScaled(g, this.unitOctaGeo, glowMat, 0.28, 0.28, 0.28, 0, 0.05, 1.12);
        muzzleLocal.set(0, 0.05, 1.2);
        break;
      }
    }
    return { group: g, muzzleLocal };
  }

  private setWallTopPos(side: WallSide, coord: number, out: THREE.Vector3): THREE.Vector3 {
    const { minX, maxX, minZ, maxZ } = KINGDOM_WALL_BOUNDS;
    if (side === 'north') return out.set(coord, WALL_HEIGHT, minZ);
    if (side === 'south') return out.set(coord, WALL_HEIGHT, maxZ);
    if (side === 'west') return out.set(minX, WALL_HEIGHT, coord);
    return out.set(maxX, WALL_HEIGHT, coord);
  }

  private coordToWallTopPos(side: WallSide, coord: number): THREE.Vector3 {
    return this.setWallTopPos(side, coord, new THREE.Vector3());
  }

  private sideOutwardYaw(side: WallSide): number {
    if (side === 'north') return Math.PI; // -Z
    if (side === 'south') return 0; // +Z
    if (side === 'east') return Math.PI * 0.5; // +X
    return -Math.PI * 0.5; // -X
  }

  // =========================================================================
  // 3. DEDICATED WATCHER SHADOW ("ظل المراقبة الأعلى")
  // =========================================================================
  private buildWatcherShadow(): void {
    this.watcherEyeMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 3.0,
        roughness: 0.15,
        toneMapped: false,
      }),
    );

    const body = new THREE.Group();
    this.watcherRoot.add(body);

    this.addScaled(body, this.unitCylGeo, this.royalObsidianMat, 0.72, 1.4, 0.52, 0, 0, 0);
    this.addScaled(body, this.unitConeGeo, this.shadowCloakMat, 1.0, 1.45, 0.85, 0, -0.9, -0.15);
    this.addScaled(body, this.unitOctaGeo, this.watcherEyeMat, 0.28, 0.42, 0.2, 0, 0.25, 0.28);

    // Eagle-like surveillance head & blazing cyan optical visor
    this.addScaled(body, this.unitBoxGeo, this.royalObsidianMat, 0.46, 0.48, 0.48, 0, 0.92, 0.08);
    this.addScaled(body, this.unitBoxGeo, this.watcherEyeMat, 0.36, 0.12, 0.1, 0, 0.96, 0.34);
    this.addScaled(body, this.unitConeGeo, this.watcherEyeMat, 0.1, 0.45, 0.1, -0.22, 1.32, 0, 0, 0, 0.22);
    this.addScaled(body, this.unitConeGeo, this.watcherEyeMat, 0.1, 0.45, 0.1, 0.22, 1.32, 0, 0, 0, -0.22);

    // Wide sweeping aerial shadow wings (span ~5.8m)
    const buildWatcherWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.34, 0.35, -0.1);
      this.addScaled(wg, this.unitBoxGeo, this.watcherWingMat, 2.35, 0.08, 0.95, side * 1.15, 0.1, -0.1, 0, 0, side * 0.12);
      this.addScaled(wg, this.unitConeGeo, this.shadowCloakMat, 0.5, 2.1, 0.08, side * 2.25, 0.28, -0.2, 0, 0, -side * 1.45);
      this.addScaled(wg, this.unitBoxGeo, this.watcherEyeMat, 2.1, 0.05, 0.08, side * 1.1, 0.12, 0.35, 0, 0, side * 0.12);
      body.add(wg);
      return wg;
    };
    this.watcherLeftWing = buildWatcherWing(-1);
    this.watcherRightWing = buildWatcherWing(1);

    // Surveillance scanner ring below the Watcher
    this.addScaled(this.watcherRoot, this.unitRingGeo, this.watcherEyeMat, 1.85, 1, 1.85, 0, -0.65, 0);

    this.watcherRoot.position.copy(this.watcherPos);
    this.root.add(this.watcherRoot);
  }

  private initProjectilePools(): void {
    for (let i = 0; i < 42; i++) {
      const mat = this.regMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const mesh = new THREE.Mesh(this.projOrbGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.guardProjectiles.push({
        active: false,
        isIntercept: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1.5,
        damage: WALL_GUARD_S_DAMAGE,
        colorHex: 0x38bdf8,
        targetKind: 'frontier',
        targetId: '',
        guardNameAr: '',
        mesh,
        mat,
      });
    }

    for (let i = 0; i < 14; i++) {
      const mat = this.regMat(
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
      );
      const mesh = new THREE.Mesh(this.beamGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.beams.push({ mesh, mat, life: 0, maxLife: 0.26 });
    }

    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(this.projOrbGeo, this.frontierProjMat);
      mesh.scale.setScalar(1.35);
      mesh.visible = false;
      this.root.add(mesh);
      this.frontierProjectiles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        mesh,
      });
    }
  }

  // =========================================================================
  // 4. FRONTIER VANGUARD RAIDER SPAWNING & COLLISION-AWARE MARCH
  // =========================================================================
  public triggerPerimeterThreatWave(preferredSide?: WallSide): void {
    if (this.wasWarPaused) return;
    const sides: WallSide[] = ['north', 'east', 'south', 'west'];
    const side = preferredSide ?? sides[this.frontierCycleIdx % sides.length];
    this.frontierCycleIdx = (this.frontierCycleIdx + 1) % sides.length;
    this.spawnFrontierVanguard(side, 10);
  }

  private spawnFrontierVanguard(side: WallSide, count: number): void {
    const gate = SIDE_GATE_COORDS[side];
    const perpX = gate.outwardZ !== 0 ? 1 : 0;
    const perpZ = gate.outwardX !== 0 ? 1 : 0;
    const composition: WarMonsterType[] = ['ranged', 'fast', 'armored', 'massive', 'ranged', 'fast', 'armored', 'ranged', 'fast', 'massive', 'ranged'];

    for (let i = 0; i < count; i++) {
      const mType = composition[i % composition.length];
      const rig = this.armyPool.createWarMonsterRig(mType);
      const row = Math.floor(i / 4);
      const col = (i % 4) - 1.5;
      const depthDist = 26 + row * 4.8 + Math.random() * 2.2;
      const spread = col * 5.2 + (Math.random() - 0.5) * 1.4;

      let x = THREE.MathUtils.clamp(
        gate.x + gate.outwardX * depthDist + perpX * spread,
        -118,
        122,
      );
      const z = THREE.MathUtils.clamp(
        gate.z + gate.outwardZ * depthDist + perpZ * spread,
        -118,
        98,
      );
      // Keep raiders outside the Military Base compound (x in 16..68, z in 70..116)
      if (x >= 16 && x <= 68 && z >= 70 && z <= 116) {
        x = 12 - (i % 4) * 2.5;
      }

      rig.root.position.set(x, 0, z);
      this.root.add(rig.root);

      const hp = mType === 'massive' ? 520 : mType === 'armored' ? 390 : mType === 'ranged' ? 230 : 210;
      const speed = mType === 'fast' ? 5.6 : mType === 'massive' ? 2.9 : mType === 'ranged' ? 3.2 : 3.9;
      const nameAr =
        mType === 'fast'
          ? 'ذئب الطليعة السريع'
          : mType === 'massive'
            ? 'غول الحصار المدرع'
            : mType === 'ranged'
              ? 'مشعوذ القصف البعيد'
              : 'فارس الغزو الفولاذي';

      this.raiders.push({
        id: `frontier-${this.raiderSeq++}`,
        type: mType,
        nameAr,
        side,
        rig,
        pos: new THREE.Vector3(x, 0, z),
        yaw: Math.atan2(gate.x - x, gate.z - z),
        hp,
        maxHp: hp,
        speed,
        attackCooldown: 1.2 + Math.random() * 1.4,
        swingTimer: 0,
        hitFlashTimer: 0,
        phaseOffset: Math.random() * Math.PI * 2,
        alive: true,
      });
    }
  }

  public setPaused(paused: boolean): void {
    this.wasWarPaused = paused;
    for (const r of this.raiders) {
      r.rig.root.visible = !paused && r.alive;
    }
    for (const p of this.frontierProjectiles) {
      p.mesh.visible = !paused && p.active;
    }
    for (const gp of this.guardProjectiles) {
      gp.mesh.visible = !paused && gp.active;
    }
    for (const b of this.beams) {
      b.mesh.visible = !paused && b.life > 0;
    }
    if (paused) {
      this.alertVisible = false;
      this.lastThreatSignature = '';
      this.activeThreat = false;
      this.activeThreatDirection = 'north';
      this.activeThreatDirectionAr = 'الهجوم متوقف مؤقتاً';
      this.activeThreatLevel = 'none';
      this.activeThreatLevelAr = 'آمن — متوقف';
      this.activeThreatCount = 0;
      this.activeThreatClosestM = 0;
      this.activeThreatLocationAr = 'تم إيقاف هجوم المملكة مؤقتاً بأمر القائد';
      this.activeThreatMovementAr = 'جميع الوحوش والزعماء مخفيون ومحفوظون بالكامل';
      this.wallGuardsEngagedCount = 0;
    }
  }

  public applyPlayerOrShadowAoE(
    origin: THREE.Vector3,
    range: number,
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isSpecial: boolean,
    labelAr: string,
    ctx: Pick<KingdomDefenseUpdateContext, 'combatVfx' | 'onFloatingDamage'>,
    attackPaused = false,
  ): number {
    if (attackPaused || this.wasWarPaused) return 0;
    let hits = 0;
    for (const r of this.raiders) {
      if (!r.alive) continue;
      const d = Math.hypot(r.pos.x - origin.x, r.pos.z - origin.z);
      const mobRadius = r.type === 'massive' ? 1.45 : 0.95;
      if (d <= range + mobRadius) {
        const dmg = Math.max(10, Math.round(rawDamage));
        r.hp = Math.max(0, r.hp - dmg);
        r.hitFlashTimer = 0.14;
        const kdx = r.pos.x - attackerPos.x;
        const kdz = r.pos.z - attackerPos.z;
        const kl = Math.max(0.1, Math.hypot(kdx, kdz));
        r.pos.x += (kdx / kl) * 0.4;
        r.pos.z += (kdz / kl) * 0.4;
        ctx.combatVfx.spawnHitSparks(r.pos, isSpecial ? 'combo' : 'normal', 0xa855f7);
        ctx.onFloatingDamage(r.pos, dmg, labelAr, isSpecial ? 'combo' : 'normal');
        if (r.hp <= 0) {
          this.handleRaiderDefeated(r, ctx.combatVfx);
        }
        hits += 1;
      }
    }
    return hits;
  }

  private onRaiderDefeatedCb?: () => void;
  private hadAliveFrontierWave = false;

  private handleRaiderDefeated(r: FrontierRaider, combatVfx: CombatVfxSystem): void {
    if (!r.alive) return;
    r.alive = false;
    r.rig.root.visible = false;
    this.totalKills += 1;
    combatVfx.spawnDefeatPuff(r.pos);
    this.onRaiderDefeatedCb?.();
  }

  // =========================================================================
  // 5. SIMULATION STEP (GUARDS, RANGED WEAPONS, INTERCEPTION, WATCHER)
  // =========================================================================
  public update(delta: number, elapsed: number, ctx: KingdomDefenseUpdateContext): void {
    const dt = Math.min(delta, 0.05);
    this.onRaiderDefeatedCb = ctx.onRaiderDefeated;

    if (ctx.inBossArena || ctx.mode === 'menu') {
      return;
    }

    const attackPaused = ctx.war.isAttackPaused();
    if (attackPaused) {
      if (!this.wasWarPaused) {
        this.setPaused(true);
        this.surveillanceScanAccum = 0.25;
      }
      this.updateSurveillanceAndWatcher(dt, elapsed, ctx);
      this.updateWallGuards(dt, elapsed, ctx, []);
      return;
    }

    if (this.wasWarPaused) {
      this.setPaused(false);
      this.surveillanceScanAccum = 0.25;
    }

    // 1. Periodic Frontier Vanguard Raids (disabled only during active full Kingdom War waves)
    const warPhase = ctx.war.getPhase();
    let aliveRaiders = 0;
    for (let i = 0; i < this.raiders.length; i++) {
      if (this.raiders[i].alive) aliveRaiders++;
    }
    if (aliveRaiders > 0) {
      this.hadAliveFrontierWave = true;
    }
    if (warPhase !== 'attack_active' && warPhase !== 'occupied') {
      if (aliveRaiders === 0) {
        this.frontierSpawnTimer -= dt;
        if (this.frontierSpawnTimer <= 0) {
          this.triggerPerimeterThreatWave();
          this.frontierSpawnTimer = 34;
        }
      }
    }

    // Regenerate active wall shield smoothly outside peak siege
    if (warPhase !== 'attack_active' && this.wallShieldHp < this.wallShieldMaxHp) {
      this.wallShieldHp = Math.min(
        this.wallShieldMaxHp,
        this.wallShieldHp + Math.max(120, this.wallShieldMaxHp * 0.035) * dt,
      );
    }

    const warTargets = ctx.war.getActiveHostileTargets();
    this.updateFrontierRaiders(dt, elapsed, ctx);
    this.updateFrontierProjectiles(dt, ctx.combatVfx);
    this.updateSurveillanceAndWatcher(dt, elapsed, ctx);
    this.updateWallGuards(dt, elapsed, ctx, warTargets);
    this.updateTowerTurrets(dt, elapsed, ctx, warTargets);
    this.updateGuardProjectiles(dt, ctx);
    this.updateBeamEffects(dt);

    // Compact dead raiders periodically
    if (this.raiders.length > 0 && this.raiders.every((r) => !r.alive)) {
      for (const r of this.raiders) {
        this.root.remove(r.rig.root);
      }
      this.raiders.length = 0;
      if (this.hadAliveFrontierWave) {
        this.hadAliveFrontierWave = false;
        ctx.onPerimeterDefenseCleared?.();
      }
    }
  }

  private updateFrontierRaiders(
    dt: number,
    elapsed: number,
    ctx: KingdomDefenseUpdateContext,
  ): void {
    for (const r of this.raiders) {
      if (!r.alive) continue;
      if (r.hitFlashTimer > 0) r.hitFlashTimer = Math.max(0, r.hitFlashTimer - dt);
      if (r.swingTimer > 0) r.swingTimer = Math.max(0, r.swingTimer - dt);
      r.attackCooldown = Math.max(0, r.attackCooldown - dt);

      const gate = SIDE_GATE_COORDS[r.side];
      // Approach gate outer threshold (~4.5m outside wall), or engage wall guards from afar if ranged
      const desiredStopDist = r.type === 'ranged' ? 28 : 4.2;
      const targetX = gate.x + gate.outwardX * desiredStopDist;
      const targetZ = gate.z + gate.outwardZ * desiredStopDist;
      const dx = targetX - r.pos.x;
      const dz = targetZ - r.pos.z;
      const dist = Math.hypot(dx, dz);

      let moveSpeed = 0;
      if (dist > 1.6) {
        const dirX = dx / dist;
        const dirZ = dz / dist;
        r.pos.x = THREE.MathUtils.clamp(r.pos.x + dirX * r.speed * dt, -118, 122);
        r.pos.z = THREE.MathUtils.clamp(r.pos.z + dirZ * r.speed * dt, -118, 98);
        // Realistic horizontal wall & bastion collisions!
        ctx.physics.resolveHorizontal(r.pos, r.type === 'massive' ? 0.95 : 0.65, 2.2);
        r.yaw = Math.atan2(dirX, dirZ);
        moveSpeed = r.speed;
      } else {
        // Face inward toward the nearest wall guard / gate
        r.yaw = Math.atan2(gate.x - r.pos.x, gate.z - r.pos.z);
      }

      // Ranged raiders fire siege projectiles toward the nearest wall guard on that side (for active defense & mid-air interception!)
      if (r.type === 'ranged' && r.attackCooldown <= 0) {
        const targetGuard = this.guards.find((g) => g.spec.side === r.side) ?? this.guards[0];
        if (targetGuard) {
          const distToWall = Math.hypot(targetGuard.pos.x - r.pos.x, targetGuard.pos.z - r.pos.z);
          if (distToWall <= 58) {
            r.attackCooldown = 2.4 + Math.random() * 0.8;
            r.swingTimer = 0.4;
            this.spawnFrontierProjectile(r.pos, targetGuard.pos);
          }
        }
      }

      r.rig.root.position.copy(r.pos);
      r.rig.root.rotation.y = r.yaw;
      const swingP = r.swingTimer > 0 ? 1 - r.swingTimer / 0.4 : 0;
      this.armyPool.animateRig(r.rig, moveSpeed, swingP, elapsed, r.phaseOffset, dt);
    }
  }

  private spawnFrontierProjectile(origin: THREE.Vector3, target: THREE.Vector3): void {
    const slot = this.frontierProjectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 3.2;
    slot.pos.set(origin.x, origin.y + 1.5, origin.z);
    _tmpVecA.set(target.x, target.y + 1.35, target.z).sub(slot.pos);
    const len = Math.max(0.1, _tmpVecA.length());
    _tmpVecA.multiplyScalar(22 / len);
    slot.vel.copy(_tmpVecA);
    slot.mesh.position.copy(slot.pos);
    slot.mesh.visible = true;
  }

  private updateFrontierProjectiles(dt: number, combatVfx: CombatVfxSystem): void {
    for (const p of this.frontierProjectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * 8;

      // Explode harmlessly against perimeter wall masonry if it reaches the wall line un-intercepted
      const hitNorthWall = Math.abs(p.pos.z - KINGDOM_WALL_BOUNDS.minZ) < 1.8 && p.pos.y < WALL_HEIGHT + 0.5;
      const hitSouthWall = Math.abs(p.pos.z - KINGDOM_WALL_BOUNDS.maxZ) < 1.8 && p.pos.y < WALL_HEIGHT + 0.5;
      const hitWestWall = Math.abs(p.pos.x - KINGDOM_WALL_BOUNDS.minX) < 1.8 && p.pos.y < WALL_HEIGHT + 0.5;
      const hitEastWall = Math.abs(p.pos.x - KINGDOM_WALL_BOUNDS.maxX) < 1.8 && p.pos.y < WALL_HEIGHT + 0.5;
      if (hitNorthWall || hitSouthWall || hitWestWall || hitEastWall || p.life <= 0) {
        if (hitNorthWall || hitSouthWall || hitWestWall || hitEastWall) {
          const shieldActive = this.wallShieldHp > 0 && this.wallTier !== 'none';
          if (shieldActive) {
            const shieldDmg = Math.max(18, Math.round(95 * (100 / WALL_TIER_SPECS[this.wallTier].defenseRating)));
            this.wallShieldHp = Math.max(0, this.wallShieldHp - shieldDmg);
            combatVfx.spawnHitSparks(p.pos, 'special', WALL_TIER_SPECS[this.wallTier].accentColorHex);
          } else {
            combatVfx.spawnHitSparks(p.pos, 'normal', 0xf97316);
            // Apply reduced durability damage to nearest active wall guard near the impact point
            for (const g of this.guards) {
              if (g.respawnTimer > 0) continue;
              const dx = g.pos.x - p.pos.x;
              const dz = g.pos.z - p.pos.z;
              if (dx * dx + dz * dz <= 14 * 14) {
                const dmg = this.wallTier === 'none' ? 48 : Math.max(12, Math.round(48 / this.guardHpScale));
                g.hp = Math.max(0, g.hp - dmg);
                if (g.hp <= 0) {
                  g.respawnTimer = WALL_GUARD_RESPAWN_SEC;
                  g.root.visible = false;
                  combatVfx.spawnHitSparks(g.pos, 'special', 0xf43f5e);
                }
                break;
              }
            }
          }
        }
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private updateSurveillanceAndWatcher(
    dt: number,
    elapsed: number,
    ctx: KingdomDefenseUpdateContext,
  ): void {
    this.surveillanceScanAccum += dt;
    if (this.surveillanceScanAccum >= 0.2) {
      const scanDt = this.surveillanceScanAccum;
      this.surveillanceScanAccum = 0;

      const attackPaused = ctx.war.isAttackPaused();
      const warThreats = attackPaused ? [] : ctx.war.getThreatPositions();
      const threatPoints = this.threatPointsBuf;
      threatPoints.length = 0;
      let hasWarBoss = false;

      if (!attackPaused) {
        for (const r of this.raiders) {
          if (!r.alive) continue;
          threatPoints.push({ x: r.pos.x, y: r.pos.y + 1.2, z: r.pos.z, weight: 1 });
        }

        for (const wt of warThreats) {
          if (wt.isBoss) hasWarBoss = true;
          threatPoints.push({ x: wt.pos.x, y: wt.pos.y + 1.4, z: wt.pos.z, weight: wt.isBoss ? 3 : 1 });
        }

        // Check hostile city enemy bots if straying outside walls or fighting near gates
        for (const e of ctx.npcs.enemies) {
          if (e.state === 'defeated') continue;
          const outsideInnerCore =
            e.position.x < -76 || e.position.x > 80 || e.position.z < -68 || e.position.z > 58;
          if (outsideInnerCore) {
            threatPoints.push({ x: e.position.x, y: e.position.y + 1.2, z: e.position.z, weight: 1 });
          }
        }
      }

      if (threatPoints.length > 0) {
        this.quietClearTimer = 0;

        let sumX = 0;
        let sumZ = 0;
        let totalW = 0;
        let closestWallDist = 9999;

        for (let i = 0; i < threatPoints.length; i++) {
          const tp = threatPoints[i];
          sumX += tp.x * tp.weight;
          sumZ += tp.z * tp.weight;
          totalW += tp.weight;
          const wallDist = this.distanceToWallPerimeter(tp.x, tp.z);
          if (wallDist < closestWallDist) closestWallDist = wallDist;
        }

        const cx = sumX / Math.max(1, totalW);
        const cz = sumZ / Math.max(1, totalW);
        const dir = classifyDirection(cx, cz);
        const count = threatPoints.length;

        let level: ThreatLevel = 'low';
        let levelAr = 'منخفض';
        if (hasWarBoss || count >= 30 || closestWallDist <= 10) {
          level = 'critical';
          levelAr = 'حرج — اقتحام وشيك';
        } else if (count >= 14 || closestWallDist <= 22) {
          level = 'high';
          levelAr = 'مرتفع';
        } else if (count >= 6 || closestWallDist <= 38) {
          level = 'medium';
          levelAr = 'متوسط';
        }

        this.activeThreat = true;
        this.activeThreatDirection = dir;
        this.activeThreatDirectionAr = DIR_LABELS_AR[dir];
        this.activeThreatLevel = level;
        this.activeThreatLevelAr = levelAr;
        this.activeThreatCount = count;
        this.activeThreatClosestM = Math.max(1, Math.round(closestWallDist));
        this.activeThreatTargetPos.set(cx, 1.5, cz);

        const closestSide = this.directionToSide(dir);
        this.activeThreatLocationAr = `${SIDE_LABELS_AR[closestSide]} · على بُعد ${this.activeThreatClosestM}م`;
        this.activeThreatMovementAr =
          ctx.war.getPhase() === 'countdown'
            ? 'قوات العدو تحتشد خارج السور وتستعد للزحف نحو البوابات'
            : `تشكيل معادٍ يتقدم نحو ${SIDE_LABELS_AR[closestSide]}`;

        const sig = `${dir}-${count > 20 ? 'war' : 'raider'}-${this.frontierCycleIdx}`;
        if (sig !== this.lastThreatSignature) {
          this.lastThreatSignature = sig;
          this.alertId += 1;
          ctx.onThreatDetected?.(this.buildAlertSnapshot());
        }
      } else if (attackPaused) {
        this.quietClearTimer = 0;
        this.lastThreatSignature = '';
        this.activeThreat = false;
        this.activeThreatDirection = 'north';
        this.activeThreatDirectionAr = 'الهجوم متوقف مؤقتاً';
        this.activeThreatLevel = 'none';
        this.activeThreatLevelAr = 'آمن — متوقف';
        this.activeThreatCount = 0;
        this.activeThreatClosestM = 0;
        this.activeThreatLocationAr = 'تم إيقاف هجوم المملكة مؤقتاً بأمر القائد';
        this.activeThreatMovementAr = 'جميع الوحوش والزعماء مخفيون ومحفوظون بالكامل';
      } else {
        this.quietClearTimer += scanDt;
        if (this.quietClearTimer > 2.2) {
          this.lastThreatSignature = '';
          this.activeThreat = false;
          this.activeThreatDirection = 'north';
          this.activeThreatDirectionAr = 'المحيط آمن';
          this.activeThreatLevel = 'none';
          this.activeThreatLevelAr = 'آمن';
          this.activeThreatCount = 0;
          this.activeThreatClosestM = 0;
          this.activeThreatLocationAr = 'جميع الأسوار والبوابات مؤمّنة بالكامل';
          this.activeThreatMovementAr = 'ظل المراقبة يمسح محيط المملكة على ارتفاع شاهق';
        }
      }
    }

    // Move Watcher Shadow smoothly to overlook the active focus sector (or patrol perimeter)
    let desiredWatcherX: number;
    let desiredWatcherZ: number;
    let lookX: number;
    let lookZ: number;

    const inspectSide =
      this.focusMode !== 'auto'
        ? this.focusMode
        : this.activeThreat
          ? this.directionToSide(this.activeThreatDirection)
          : null;

    if (inspectSide === 'north') {
      desiredWatcherX = Math.sin(elapsed * 0.45) * 14;
      desiredWatcherZ = KINGDOM_WALL_BOUNDS.minZ + 12;
      lookX = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.x : 0;
      lookZ = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.z : KINGDOM_WALL_BOUNDS.minZ - 26;
    } else if (inspectSide === 'south') {
      desiredWatcherX = Math.sin(elapsed * 0.45) * 14;
      desiredWatcherZ = KINGDOM_WALL_BOUNDS.maxZ - 12;
      lookX = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.x : 0;
      lookZ = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.z : KINGDOM_WALL_BOUNDS.maxZ + 26;
    } else if (inspectSide === 'east') {
      desiredWatcherX = KINGDOM_WALL_BOUNDS.maxX - 12;
      desiredWatcherZ = 25 + Math.sin(elapsed * 0.45) * 12;
      lookX = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.x : KINGDOM_WALL_BOUNDS.maxX + 26;
      lookZ = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.z : 25;
    } else if (inspectSide === 'west') {
      desiredWatcherX = KINGDOM_WALL_BOUNDS.minX + 12;
      desiredWatcherZ = -10 + Math.sin(elapsed * 0.45) * 12;
      lookX = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.x : KINGDOM_WALL_BOUNDS.minX - 26;
      lookZ = this.activeThreat && this.focusMode === 'auto' ? this.activeThreatTargetPos.z : -10;
    } else {
      // Calm panoramic orbit above the four kingdom walls
      this.watcherOrbitAngle += dt * 0.22;
      desiredWatcherX = Math.cos(this.watcherOrbitAngle) * 68 + 2;
      desiredWatcherZ = Math.sin(this.watcherOrbitAngle) * 58 - 5;
      lookX = Math.cos(this.watcherOrbitAngle) * 102 + 2;
      lookZ = Math.sin(this.watcherOrbitAngle) * 86 - 5;
    }

    const desiredY = 21.5 + Math.sin(elapsed * 1.4) * 1.1;
    this.watcherPos.x = THREE.MathUtils.damp(this.watcherPos.x, desiredWatcherX, 2.8, dt);
    this.watcherPos.y = THREE.MathUtils.damp(this.watcherPos.y, desiredY, 3.2, dt);
    this.watcherPos.z = THREE.MathUtils.damp(this.watcherPos.z, desiredWatcherZ, 2.8, dt);

    this.watcherFocusTarget.set(lookX, 2.0, lookZ);
    this.watcherLookPos.lerp(this.watcherFocusTarget, 1 - Math.exp(-3.4 * dt));

    this.watcherRoot.position.copy(this.watcherPos);
    const wYaw = Math.atan2(
      this.watcherLookPos.x - this.watcherPos.x,
      this.watcherLookPos.z - this.watcherPos.z,
    );
    this.watcherRoot.rotation.y = wYaw;
    const flap = Math.sin(elapsed * 5.2) * 0.24;
    this.watcherLeftWing.rotation.z = flap;
    this.watcherRightWing.rotation.z = -flap;
  }

  private distanceToWallPerimeter(x: number, z: number): number {
    const dx = Math.max(KINGDOM_WALL_BOUNDS.minX - x, 0, x - KINGDOM_WALL_BOUNDS.maxX);
    const dz = Math.max(KINGDOM_WALL_BOUNDS.minZ - z, 0, z - KINGDOM_WALL_BOUNDS.maxZ);
    return Math.hypot(dx, dz);
  }

  private directionToSide(dir: KingdomDefenseDirection): WallSide {
    if (dir === 'east' || dir === 'northeast') return 'east';
    if (dir === 'south' || dir === 'southeast') return 'south';
    if (dir === 'west' || dir === 'southwest') return 'west';
    return 'north';
  }

  // =========================================================================
  // 6. 12 WALL GUARDS AI: SMART WALKWAY PATROL, RANGED ENGAGEMENT, INTERCEPT
  // =========================================================================
  private updateWallGuards(
    dt: number,
    elapsed: number,
    ctx: KingdomDefenseUpdateContext,
    warTargets: ReturnType<KingdomWarSystem['getActiveHostileTargets']>,
  ): void {
    this.guardFrameTick = (this.guardFrameTick + 1) & 1023;
    const attackPaused = ctx.war.isAttackPaused();
    const hasFrontierProj = this.frontierProjectiles.some((p) => p.active);
    const warProjectiles = attackPaused ? [] : ctx.war.getActiveEnemyProjectiles();
    const scanEnemyTargets = !attackPaused && (this.raiders.length > 0 || warTargets.length > 0 || (this.guardFrameTick & 3) === 0);
    let engagedCount = 0;

    for (let gi = 0; gi < this.guards.length; gi++) {
      const g = this.guards[gi];
      if (g.respawnTimer > 0) {
        if (!attackPaused) {
          g.respawnTimer = Math.max(0, g.respawnTimer - dt);
          if (g.respawnTimer === 0) {
            g.hp = g.maxHp;
            g.root.visible = true;
          }
        }
        continue;
      }
      if (!attackPaused) {
        g.attackCooldown = Math.max(0, g.attackCooldown - dt);
        g.interceptCooldown = Math.max(0, g.interceptCooldown - dt);
        if (g.shootAnimTimer > 0) g.shootAnimTimer = Math.max(0, g.shootAnimTimer - dt);
      } else {
        g.shootAnimTimer = 0;
      }

      // A. Priority 1: Mid-Air Projectile Interception (both Frontier & War projectiles)
      if (!attackPaused && g.interceptCooldown <= 0 && (hasFrontierProj || warProjectiles.length > 0)) {
        let intercepted = false;
        if (hasFrontierProj) {
          for (const fp of this.frontierProjectiles) {
            if (!fp.active) continue;
            const d = g.pos.distanceTo(fp.pos);
            if (d <= g.spec.interceptRange) {
              fp.active = false;
              fp.mesh.visible = false;
              this.triggerInterceptVfx(g, fp.pos, ctx);
              intercepted = true;
              break;
            }
          }
        }
        if (!intercepted && warProjectiles.length > 0) {
          for (const wp of warProjectiles) {
            const d = g.pos.distanceTo(wp.pos);
            if (d <= g.spec.interceptRange) {
              const hitPos = ctx.war.interceptEnemyProjectile(wp.index);
              if (hitPos) {
                this.triggerInterceptVfx(g, hitPos, ctx);
                intercepted = true;
                break;
              }
            }
          }
        }
        if (intercepted) {
          g.interceptCooldown = (g.spec.rank === 'SS' ? 0.65 : 0.95) * this.guardCooldownScale;
        }
      }

      // B. Priority 2: Find closest hostile target ONLY (never friendlies / player / player shadows)
      let bestTargetKind: GuardProjectile['targetKind'] | null = null;
      let bestTargetId = '';
      let bestTargetPos: THREE.Vector3 | null = null;
      let bestScore = Infinity;
      const effectiveRange = g.spec.attackRange + this.guardRangeBonus;

      if (!attackPaused) {
        for (const r of this.raiders) {
          if (!r.alive) continue;
          const d = Math.hypot(r.pos.x - g.pos.x, r.pos.z - g.pos.z);
          if (d <= effectiveRange && d < bestScore) {
            bestScore = d;
            bestTargetKind = 'frontier';
            bestTargetId = r.id;
            bestTargetPos = r.pos;
          }
        }

        for (const wt of warTargets) {
          const d = Math.hypot(wt.pos.x - g.pos.x, wt.pos.z - g.pos.z);
          const priorityBias = wt.kind === 'boss' ? -6 : 0;
          if (d <= effectiveRange && d + priorityBias < bestScore) {
            bestScore = d + priorityBias;
            bestTargetKind = wt.kind === 'boss' ? 'war-boss' : 'war-mob';
            bestTargetId = wt.id;
            bestTargetPos = wt.pos;
          }
        }

        // Also assist against aggressive city enemy bots near the wall/courtyard
        if (scanEnemyTargets) {
          for (const e of ctx.npcs.enemies) {
            if (e.state === 'defeated') continue;
            const d = Math.hypot(e.position.x - g.pos.x, e.position.z - g.pos.z);
            if (d <= effectiveRange * 0.72 && d < bestScore) {
              bestScore = d;
              bestTargetKind = 'city-enemy';
              bestTargetId = e.id;
              bestTargetPos = e.position;
            }
          }
        }
      }

      // C. Smart Walkway Distribution & Movement along Wall Top (y = WALL_HEIGHT)
      let moveSpeed = 0;
      if (bestTargetPos) {
        engagedCount += 1;
        const enemyAlong =
          g.spec.side === 'north' || g.spec.side === 'south' ? bestTargetPos.x : bestTargetPos.z;
        const clampedGoal = THREE.MathUtils.clamp(enemyAlong, g.spec.patrolMin, g.spec.patrolMax);
        const deltaAlong = clampedGoal - g.patrolCoord;
        if (Math.abs(deltaAlong) > 1.0) {
          moveSpeed = g.spec.rank === 'SS' ? 4.4 : 3.6;
          g.patrolCoord += Math.sign(deltaAlong) * Math.min(Math.abs(deltaAlong), moveSpeed * dt);
        }
        this.setWallTopPos(g.spec.side, g.patrolCoord, g.pos);

        const aimYaw = Math.atan2(bestTargetPos.x - g.pos.x, bestTargetPos.z - g.pos.z);
        g.yaw = this.dampYaw(g.yaw, aimYaw, 10, dt);

        if (g.attackCooldown <= 0 && bestTargetKind) {
          g.attackCooldown = g.spec.cooldown * this.guardCooldownScale;
          g.shootAnimTimer = 0.28;
          this.fireGuardWeapon(g, bestTargetKind, bestTargetId, bestTargetPos, ctx);
        }
      } else {
        moveSpeed = g.spec.rank === 'SS' ? 2.6 : 2.1;
        g.patrolCoord += g.patrolDir * moveSpeed * dt;
        if (g.patrolCoord >= g.spec.patrolMax) {
          g.patrolCoord = g.spec.patrolMax;
          g.patrolDir = -1;
        } else if (g.patrolCoord <= g.spec.patrolMin) {
          g.patrolCoord = g.spec.patrolMin;
          g.patrolDir = 1;
        }
        this.setWallTopPos(g.spec.side, g.patrolCoord, g.pos);
        const patrolYaw = this.sideOutwardYaw(g.spec.side);
        g.yaw = this.dampYaw(g.yaw, patrolYaw, 5, dt);
      }

      // D. Animate Guard 3D Pose, Weapons & SS Shadow Wings
      g.root.position.copy(g.pos);
      g.root.rotation.y = g.yaw;
      g.haloRing.rotation.z += dt * (g.spec.rank === 'SS' ? 1.8 : 1.1);

      const stride = moveSpeed > 0.2 ? Math.sin(elapsed * 6.5 + g.phaseOffset) * 0.42 : 0;
      g.leftLeg.rotation.x = stride;
      g.rightLeg.rotation.x = -stride;
      g.leftArm.rotation.x = -stride * 0.65;
      if (g.shootAnimTimer > 0) {
        const sp = g.shootAnimTimer / 0.28;
        g.rightArm.rotation.x = THREE.MathUtils.lerp(-0.35, -1.45, Math.sin(sp * Math.PI));
      } else {
        g.rightArm.rotation.x = THREE.MathUtils.damp(g.rightArm.rotation.x, -0.35, 10, dt);
      }
      g.cloak.rotation.x = 0.12 + (moveSpeed > 0.2 ? 0.14 : 0) + Math.sin(elapsed * 4 + g.phaseOffset) * 0.05;

      if (g.leftWing && g.rightWing) {
        const wf = Math.sin(elapsed * 3.8 + g.phaseOffset) * 0.18;
        g.leftWing.rotation.y = -0.2 + wf;
        g.rightWing.rotation.y = 0.2 - wf;
      }
    }
    this.wallGuardsEngagedCount = engagedCount;
  }

  private getGuardMuzzleWorld(g: WallGuardActor, out: THREE.Vector3): THREE.Vector3 {
    out.copy(g.muzzleLocal);
    g.weaponGroup.localToWorld(out);
    if (!Number.isFinite(out.x) || out.lengthSq() > 1e6) {
      out.set(g.pos.x, g.pos.y + 1.5, g.pos.z);
    }
    return out;
  }

  private fireGuardWeapon(
    g: WallGuardActor,
    targetKind: GuardProjectile['targetKind'],
    targetId: string,
    targetPos: THREE.Vector3,
    ctx: KingdomDefenseUpdateContext,
  ): void {
    const muzzle = this.getGuardMuzzleWorld(g, _tmpVecA);
    const hitPoint = _tmpVecB.set(targetPos.x, targetPos.y + 1.25, targetPos.z);

    const scaledDamage = Math.round(g.spec.damage * this.guardDamageScale);

    // Distinct beam/streak styles vs flying energy bolts
    if (
      g.spec.weaponKind === 'rail-lance' ||
      g.spec.weaponKind === 'prism-cannon' ||
      g.spec.weaponKind === 'storm-bow'
    ) {
      // Instant piercing energy beam + immediate impact
      this.spawnBeam(muzzle, hitPoint, g.spec.vfxColorHex, 0.22);
      this.applyGuardHitToTarget(
        targetKind,
        targetId,
        scaledDamage,
        g.spec.vfxColorHex,
        g.spec.weaponNameAr,
        ctx,
      );
    } else {
      // High-velocity glowing energy bolt / arrow / orb / chakram
      const slot = this.guardProjectiles.find((p) => !p.active);
      if (slot) {
        slot.active = true;
        slot.isIntercept = false;
        slot.pos.copy(muzzle);
        slot.maxLife = 1.65;
        slot.life = slot.maxLife;
        slot.damage = scaledDamage;
        slot.colorHex = g.spec.vfxColorHex;
        slot.targetKind = targetKind;
        slot.targetId = targetId;
        slot.guardNameAr = g.spec.weaponNameAr;
        _tmpVecC.subVectors(hitPoint, muzzle).normalize().multiplyScalar(42);
        slot.vel.copy(_tmpVecC);
        slot.mat.color.setHex(g.spec.vfxColorHex);
        slot.mesh.scale.setScalar(g.spec.rank === 'SS' ? 1.45 : 1.05);
        slot.mesh.position.copy(slot.pos);
        slot.mesh.visible = true;
      }
      this.spawnBeam(
        muzzle,
        _tmpVecC.subVectors(hitPoint, muzzle).normalize().multiplyScalar(2.2).add(muzzle),
        g.spec.vfxColorHex,
        0.1,
      );
    }
    ctx.onGuardShotSound?.(g.spec.rank === 'SS');
  }

  private triggerInterceptVfx(
    g: WallGuardActor,
    projPos: THREE.Vector3,
    ctx: KingdomDefenseUpdateContext,
  ): void {
    const muzzle = this.getGuardMuzzleWorld(g, _tmpVecA);
    g.shootAnimTimer = 0.22;
    this.spawnBeam(muzzle, projPos, 0x38bdf8, 0.28);
    ctx.combatVfx.spawnBlueWhiteLightningBurst(projPos, 3.6, 2);
    ctx.combatVfx.spawnHitSparks(projPos, 'special', 0x38bdf8);
    ctx.onFloatingDamage(projPos, 0, 'اعتراض جوي!', 'special');
    this.interceptedProjectiles += 1;
    ctx.onInterceptSound?.();
  }

  private spawnBeam(start: THREE.Vector3, end: THREE.Vector3, colorHex: number, duration: number): void {
    const slot = this.beams.find((b) => b.life <= 0);
    if (!slot) return;
    _tmpVecC.subVectors(end, start);
    const len = Math.max(0.2, _tmpVecC.length());
    slot.mesh.position.addVectors(start, end).multiplyScalar(0.5);
    slot.mesh.scale.set(1, len, 1);
    slot.mesh.quaternion.setFromUnitVectors(_upVec, _tmpVecC.normalize());
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.92;
    slot.maxLife = duration;
    slot.life = duration;
    slot.mesh.visible = true;
  }

  private updateBeamEffects(dt: number): void {
    for (const b of this.beams) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.visible = false;
      } else {
        b.mat.opacity = (b.life / b.maxLife) * 0.92;
      }
    }
  }

  private updateGuardProjectiles(dt: number, ctx: KingdomDefenseUpdateContext): void {
    for (const p of this.guardProjectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * 14;
      p.mesh.rotation.x += dt * 9;

      // Homing nudge toward live target if still active
      const livePos = this.resolveTargetPos(p.targetKind, p.targetId, ctx);
      if (livePos) {
        const dx = livePos.x - p.pos.x;
        const dy = livePos.y + 1.15 - p.pos.y;
        const dz = livePos.z - p.pos.z;
        const d = Math.hypot(dx, dy, dz);
        if (d <= 2.15) {
          this.applyGuardHitToTarget(
            p.targetKind,
            p.targetId,
            p.damage,
            p.colorHex,
            p.guardNameAr,
            ctx,
          );
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        // Gentle homing steer
        _tmpVecA.set(dx / d, dy / d, dz / d).multiplyScalar(42);
        p.vel.lerp(_tmpVecA, 1 - Math.exp(-8 * dt));
      }

      if (p.life <= 0 || p.pos.y < -0.5) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private resolveTargetPos(
    kind: GuardProjectile['targetKind'],
    id: string,
    ctx: KingdomDefenseUpdateContext,
  ): THREE.Vector3 | null {
    if (kind === 'frontier') {
      return this.raiders.find((r) => r.alive && r.id === id)?.pos ?? null;
    }
    if (kind === 'city-enemy') {
      const e = ctx.npcs.enemies.find((x) => x.state !== 'defeated' && x.id === id);
      return e ? e.position : null;
    }
    const wt = ctx.war.getActiveHostileTargets().find((t) => t.id === id);
    return wt ? wt.pos : null;
  }

  private applyGuardHitToTarget(
    kind: GuardProjectile['targetKind'],
    id: string,
    rawDamage: number,
    colorHex: number,
    labelAr: string,
    ctx: KingdomDefenseUpdateContext,
  ): void {
    if (kind === 'frontier') {
      const r = this.raiders.find((x) => x.alive && x.id === id);
      if (!r) return;
      const dmg = Math.max(20, Math.round(rawDamage));
      r.hp = Math.max(0, r.hp - dmg);
      r.hitFlashTimer = 0.14;
      ctx.combatVfx.spawnHitSparks(r.pos, 'special', colorHex);
      ctx.onFloatingDamage(r.pos, dmg, labelAr, 'special');
      if (r.hp <= 0) {
        this.handleRaiderDefeated(r, ctx.combatVfx);
      }
      return;
    }

    if (kind === 'war-mob' || kind === 'war-boss') {
      ctx.war.applyDefenseDamageToTarget(
        kind === 'war-boss' ? 'boss' : 'mob',
        id,
        rawDamage,
        colorHex,
        labelAr,
        ctx.warCallbacks,
      );
      return;
    }

    if (kind === 'city-enemy') {
      const e = ctx.npcs.enemies.find((x) => x.state !== 'defeated' && x.id === id);
      if (!e) return;
      const res = ctx.npcs.applyEnemyHit(
        e,
        rawDamage,
        this.watcherPos,
        true,
        (defeatedEnemy) => {
          this.totalKills += 1;
          ctx.onEnemyDefeatedReward(defeatedEnemy);
        },
        (pos) => ctx.combatVfx.spawnDefeatPuff(pos),
      );
      if (res.hitApplied) {
        ctx.combatVfx.spawnHitSparks(e.position, 'special', colorHex);
        ctx.onFloatingDamage(e.position, res.finalDamage, labelAr, 'special');
      }
    }
  }

  private dampYaw(cur: number, target: number, lambda: number, dt: number): number {
    let diff = target - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return cur + diff * (1 - Math.exp(-lambda * dt));
  }

  // =========================================================================
  // 7. LIVE WATCHER CAMERA & SMART SURVEILLANCE HUD SNAPSHOTS
  // =========================================================================
  public syncWatcherCamera(cam: THREE.PerspectiveCamera): void {
    // Position optical surveillance lens slightly forward & beneath Watcher Shadow's crest
    const lookDirX = this.watcherLookPos.x - this.watcherPos.x;
    const lookDirY = this.watcherLookPos.y - this.watcherPos.y;
    const lookDirZ = this.watcherLookPos.z - this.watcherPos.z;
    const len = Math.max(0.1, Math.hypot(lookDirX, lookDirY, lookDirZ));

    cam.position.set(
      this.watcherPos.x + (lookDirX / len) * 1.4,
      this.watcherPos.y - 0.65,
      this.watcherPos.z + (lookDirZ / len) * 1.4,
    );
    cam.lookAt(this.watcherLookPos);
  }

  public setWatcherVisible(visible: boolean): void {
    this.watcherRoot.visible = visible;
  }

  public dismissAlert(): void {
    this.alertVisible = false;
  }

  public openAlert(): void {
    this.alertVisible = true;
  }

  public setFocusMode(mode: 'auto' | 'north' | 'east' | 'south' | 'west'): void {
    this.focusMode = mode;
  }

  public getGuardStatusSummary() {
    const sCount = this.guards.filter((g) => g.spec.rank === 'S').length;
    const ssCount = this.guards.filter((g) => g.spec.rank === 'SS').length;
    return {
      total: this.guards.length,
      rankS: sCount,
      rankSS: ssCount,
      bySide: {
        north: this.guards.filter((g) => g.spec.side === 'north').length,
        east: this.guards.filter((g) => g.spec.side === 'east').length,
        south: this.guards.filter((g) => g.spec.side === 'south').length,
        west: this.guards.filter((g) => g.spec.side === 'west').length,
      },
      interceptedProjectiles: this.interceptedProjectiles,
      totalKills: this.totalKills,
      activeRaiders: this.raiders.filter((r) => r.alive).length,
      watcherPos: { x: this.watcherPos.x, y: this.watcherPos.y, z: this.watcherPos.z },
    };
  }

  private buildAlertSnapshot(): SurveillanceAlertSnapshot {
    return {
      alertId: this.alertId,
      visible: this.alertVisible,
      threatActive: this.activeThreat,
      direction: this.activeThreatDirection,
      directionAr: this.activeThreatDirectionAr,
      threatLevel: this.activeThreatLevel,
      threatLevelAr: this.activeThreatLevelAr,
      enemyCount: this.activeThreatCount,
      distanceMeters: this.activeThreatClosestM,
      approxLocationAr: this.activeThreatLocationAr,
      movementSummaryAr: this.activeThreatMovementAr,
      focusMode: this.focusMode,
      detectedAtEpochMs: Date.now(),
    };
  }

  public applyWallTier(tier: CityConquestWallTier): void {
    this.wallTier = tier;
    const spec = WALL_TIER_SPECS[tier];
    const prevMax = Math.max(1, this.wallShieldMaxHp);
    this.wallShieldMaxHp = spec.durability;
    this.wallShieldHp = spec.durability;

    // Scale Wall Guards & automated defense strength directly from the active Wall Tier
    const ratingNorm = spec.defenseRating / 100; // 1.0, 2.6, 5.4, 10.5, 22.0
    this.guardHpScale = tier === 'none' ? 1 : 1 + Math.sqrt(ratingNorm - 1) * 0.72;
    this.guardDamageScale = tier === 'none' ? 1 : 1 + Math.sqrt(ratingNorm - 1) * 0.58;
    this.guardCooldownScale =
      tier === 'legendary'
        ? 0.58
        : tier === 'royal_armored'
          ? 0.68
          : tier === 'reinforced'
            ? 0.8
            : tier === 'stone'
              ? 0.9
              : 1.0;
    this.guardRangeBonus =
      tier === 'legendary'
        ? 22
        : tier === 'royal_armored'
          ? 16
          : tier === 'reinforced'
            ? 10
            : tier === 'stone'
              ? 5
              : 0;

    for (const g of this.guards) {
      const ratio = Math.min(1, g.hp / Math.max(1, g.maxHp));
      g.maxHp = Math.round(g.spec.maxHp * this.guardHpScale);
      g.hp = tier !== 'none' && prevMax < this.wallShieldMaxHp ? g.maxHp : Math.max(1, Math.round(g.maxHp * ratio));
    }

    while (this.wallUpgradeGroup.children.length > 0) {
      this.wallUpgradeGroup.remove(this.wallUpgradeGroup.children[0]);
    }
    for (const g of this.wallUpgradeGeos) g.dispose();
    for (const m of this.wallUpgradeMats) m.dispose();
    this.wallUpgradeGeos = [];
    this.wallUpgradeMats = [];
    this.towerTurrets.length = 0;

    if (tier === 'none') return;

    const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.wallUpgradeGeos.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T): T => {
      this.wallUpgradeMats.push(m);
      return m;
    };

    const armorMat = trackM(
      new THREE.MeshStandardMaterial({
        color: spec.wallColorHex,
        roughness: tier === 'legendary' || tier === 'royal_armored' ? 0.36 : 0.72,
        metalness: tier === 'legendary' ? 0.5 : tier === 'royal_armored' ? 0.6 : tier === 'reinforced' ? 0.35 : 0.08,
      }),
    );
    const trimMat = trackM(
      new THREE.MeshStandardMaterial({
        color: spec.trimColorHex,
        roughness: tier === 'royal_armored' || tier === 'legendary' ? 0.24 : 0.58,
        metalness: tier === 'royal_armored' || tier === 'legendary' ? 0.84 : 0.18,
      }),
    );
    const accentMat = trackM(
      new THREE.MeshStandardMaterial({
        color: spec.accentColorHex,
        roughness: 0.25,
        metalness: 0.74,
        emissive: tier === 'legendary' ? 0x10b981 : tier === 'royal_armored' ? 0xf59e0b : tier === 'reinforced' ? 0x0284c7 : 0x000000,
        emissiveIntensity: tier === 'legendary' ? 1.2 : tier === 'royal_armored' ? 0.75 : tier === 'reinforced' ? 0.75 : 0,
      }),
    );

    const addPart = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(trackG(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.wallUpgradeGroup.add(m);
    };

    const { minX, maxX, minZ, maxZ } = KINGDOM_WALL_BOUNDS;
    const cladSpanH = (x1: number, x2: number, z: number) => {
      const len = x2 - x1;
      const cx = (x1 + x2) * 0.5;
      addPart(len, WALL_HEIGHT + 0.25, WALL_THICKNESS + 0.45, cx, WALL_HEIGHT * 0.5 + 0.08, z, armorMat);
      addPart(len + 0.2, 0.45, WALL_THICKNESS + 0.75, cx, WALL_HEIGHT + 0.12, z, trimMat);
      if (tier !== 'stone') {
        addPart(len + 0.1, 0.42, WALL_THICKNESS + 0.62, cx, 3.85, z, accentMat);
      }
      // Reinforced spikes / royal armor shields along span
      for (let bx = x1 + 6; bx <= x2 - 6; bx += 14) {
        addPart(1.25, WALL_HEIGHT + 0.9, WALL_THICKNESS + 0.95, bx, (WALL_HEIGHT + 0.9) * 0.5, z, trimMat);
        if (tier === 'royal_armored' || tier === 'legendary') {
          const jewel = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.55, 0)), accentMat);
          jewel.position.set(bx, WALL_HEIGHT + 1.55, z);
          this.wallUpgradeGroup.add(jewel);
        }
      }
    };
    const cladSpanV = (z1: number, z2: number, x: number) => {
      const len = z2 - z1;
      const cz = (z1 + z2) * 0.5;
      addPart(WALL_THICKNESS + 0.45, WALL_HEIGHT + 0.25, len, x, WALL_HEIGHT * 0.5 + 0.08, cz, armorMat);
      addPart(WALL_THICKNESS + 0.75, 0.45, len + 0.2, x, WALL_HEIGHT + 0.12, cz, trimMat);
      if (tier !== 'stone') {
        addPart(WALL_THICKNESS + 0.62, 0.42, len + 0.1, x, 3.85, cz, accentMat);
      }
      for (let bz = z1 + 6; bz <= z2 - 6; bz += 14) {
        addPart(WALL_THICKNESS + 0.95, WALL_HEIGHT + 0.9, 1.25, x, (WALL_HEIGHT + 0.9) * 0.5, bz, trimMat);
      }
    };

    // Cladding all 4 KIRO CITY perimeter walls while preserving Gatehouses & River Arches completely open!
    cladSpanH(-88, -5.2, minZ);
    cladSpanH(5.2, 56, minZ);
    cladSpanH(68, 92, minZ);
    cladSpanH(-88, -5.2, maxZ);
    cladSpanH(5.2, 56, maxZ);
    cladSpanH(68, 92, maxZ);
    cladSpanV(-79, -15.2, minX);
    cladSpanV(-4.8, 69, minX);
    cladSpanV(-79, 20.4, maxX);
    cladSpanV(29.6, 69, maxX);

    // Fortified Gatehouse Upper Crowns (never obstructing 0..5.9m roadways)
    addPart(11.6, 0.75, WALL_THICKNESS + 0.9, 0, WALL_HEIGHT + 0.5, minZ, accentMat);
    addPart(11.6, 0.75, WALL_THICKNESS + 0.9, 0, WALL_HEIGHT + 0.5, maxZ, accentMat);
    addPart(WALL_THICKNESS + 0.9, 0.75, 11.6, minX, WALL_HEIGHT + 0.5, -10, accentMat);
    addPart(WALL_THICKNESS + 0.9, 0.75, 10.4, maxX, WALL_HEIGHT + 0.5, 25, accentMat);

    // Upgrade Watchtowers + Mount Active Automated Defense Turrets atop Towers
    for (let i = 0; i < this.wallTurretPositions.length; i++) {
      const tp = this.wallTurretPositions[i];
      const baseSize = tp.isCorner ? 8.3 : 6.2;
      const baseTopY = tp.isCorner ? 15.6 : 13.4;
      addPart(baseSize, 0.85, baseSize, tp.x, baseTopY + 0.15, tp.z, trimMat);
      if (tier === 'royal_armored' || tier === 'legendary') {
        const crown = new THREE.Mesh(trackG(new THREE.ConeGeometry(tp.isCorner ? 1.85 : 1.35, 3.2, 6)), trimMat);
        crown.position.set(tp.x, baseTopY + 2.1, tp.z);
        this.wallUpgradeGroup.add(crown);
      }

      // Corner turrets active at Stone+; all 10 watchtower turrets active at Reinforced+
      if (tp.isCorner || tier !== 'stone') {
        const crystalMesh = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(tp.isCorner ? 0.85 : 0.65, 0)), accentMat);
        crystalMesh.position.set(tp.x, tp.y + 0.85, tp.z);
        crystalMesh.userData.noStaticBatch = true;
        this.wallUpgradeGroup.add(crystalMesh);

        const ringMesh = new THREE.Mesh(trackG(new THREE.TorusGeometry(tp.isCorner ? 1.35 : 1.0, 0.12, 8, 20)), accentMat);
        ringMesh.position.set(tp.x, tp.y + 0.85, tp.z);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.userData.noStaticBatch = true;
        this.wallUpgradeGroup.add(ringMesh);

        this.towerTurrets.push({
          pos: new THREE.Vector3(tp.x, tp.y + 0.85, tp.z),
          isCorner: tp.isCorner,
          cooldown: (i % 4) * 0.25,
          crystalMesh,
          ringMesh,
        });
      }
    }

    batchStaticGroupMeshes(this.wallUpgradeGroup, {
      cellSize: 56,
      trackGeo: trackG,
      disableSmallShadows: true,
      freezeMatrices: true,
    });
  }

  private updateTowerTurrets(
    dt: number,
    elapsed: number,
    ctx: KingdomDefenseUpdateContext,
    warTargets: ReturnType<KingdomWarSystem['getActiveHostileTargets']>,
  ): void {
    if (this.towerTurrets.length === 0) return;
    const spec = WALL_TIER_SPECS[this.wallTier];
    const turretColor = spec.accentColorHex;
    const baseCooldown =
      this.wallTier === 'legendary'
        ? 0.95
        : this.wallTier === 'royal_armored'
          ? 1.25
          : this.wallTier === 'reinforced'
            ? 1.6
            : 2.0;
    const turretRange =
      this.wallTier === 'legendary'
        ? 84
        : this.wallTier === 'royal_armored'
          ? 76
          : this.wallTier === 'reinforced'
            ? 68
            : 60;
    const turretDmg = Math.round(
      (this.wallTier === 'legendary'
        ? 360
        : this.wallTier === 'royal_armored'
          ? 240
          : this.wallTier === 'reinforced'
            ? 165
            : 110) * 1,
    );

    for (let i = 0; i < this.towerTurrets.length; i++) {
      const t = this.towerTurrets[i];
      t.crystalMesh.rotation.y = elapsed * 2.1 + i;
      t.crystalMesh.position.y = t.pos.y + Math.sin(elapsed * 2.8 + i) * 0.22;
      t.ringMesh.rotation.z = -elapsed * 1.4;
      if (t.cooldown > 0) {
        t.cooldown = Math.max(0, t.cooldown - dt);
        continue;
      }

      let bestKind: GuardProjectile['targetKind'] | null = null;
      let bestId = '';
      let bestPos: THREE.Vector3 | null = null;
      let bestDist = turretRange;

      for (const wt of warTargets) {
        const d = Math.hypot(wt.pos.x - t.pos.x, wt.pos.z - t.pos.z);
        if (d < bestDist) {
          bestDist = d;
          bestKind = wt.kind === 'boss' ? 'war-boss' : 'war-mob';
          bestId = wt.id;
          bestPos = wt.pos;
        }
      }
      if (!bestPos) {
        for (const r of this.raiders) {
          if (!r.alive) continue;
          const d = Math.hypot(r.pos.x - t.pos.x, r.pos.z - t.pos.z);
          if (d < bestDist) {
            bestDist = d;
            bestKind = 'frontier';
            bestId = r.id;
            bestPos = r.pos;
          }
        }
      }
      if (!bestPos) {
        for (const e of ctx.npcs.enemies) {
          if (e.state === 'defeated') continue;
          const d = Math.hypot(e.position.x - t.pos.x, e.position.z - t.pos.z);
          if (d < bestDist * 0.8) {
            bestDist = d;
            bestKind = 'city-enemy';
            bestId = e.id;
            bestPos = e.position;
          }
        }
      }

      if (bestPos && bestKind) {
        t.cooldown = baseCooldown * (t.isCorner ? 0.88 : 1.0);
        const hitPt = _tmpVecB.set(bestPos.x, bestPos.y + 1.2, bestPos.z);
        this.spawnBeam(t.pos, hitPt, turretColor, 0.26);
        this.applyGuardHitToTarget(
          bestKind,
          bestId,
          t.isCorner ? Math.round(turretDmg * 1.25) : turretDmg,
          turretColor,
          'برج السور الدفاعي',
          ctx,
        );
      }
    }
  }

  public absorbKingdomDamage(rawLoss: number): number {
    if (rawLoss <= 0 || this.wallTier === 'none') return rawLoss;
    const baseMitigation =
      this.wallTier === 'legendary'
        ? 0.72
        : this.wallTier === 'royal_armored'
          ? 0.56
          : this.wallTier === 'reinforced'
            ? 0.4
            : 0.25;
    let remaining = rawLoss * (1 - baseMitigation);
    if (this.wallShieldHp > 0) {
      const shieldBurn = Math.max(35, Math.round(rawLoss * 160));
      this.wallShieldHp = Math.max(0, this.wallShieldHp - shieldBurn);
      remaining *= 0.38;
    }
    return Math.max(0.05, remaining);
  }

  public getHudSnapshot(): KingdomDefenseHudSnapshot {
    const sCount = this.guards.filter((g) => g.spec.rank === 'S').length;
    const ssCount = this.guards.filter((g) => g.spec.rank === 'SS').length;
    const spec = WALL_TIER_SPECS[this.wallTier];
    return {
      wallGuardsTotal: this.guards.length,
      wallGuardsRankS: sCount,
      wallGuardsRankSS: ssCount,
      wallGuardsEngaged: this.wallGuardsEngagedCount,
      interceptedProjectilesCount: this.interceptedProjectiles,
      enemiesEliminatedCount: this.totalKills,
      activePerimeterThreatCount: this.activeThreatCount,
      wallTier: this.wallTier,
      wallDefenseRating: spec.defenseRating,
      wallShieldHp: Math.round(this.wallShieldHp),
      wallShieldMaxHp: Math.round(this.wallShieldMaxHp),
      towerTurretsActive: this.towerTurrets.length,
      surveillance: this.buildAlertSnapshot(),
    };
  }

  public reset(): void {
    for (const r of this.raiders) {
      this.root.remove(r.rig.root);
    }
    this.raiders.length = 0;
    this.raiderSeq = 1;
    this.frontierCycleIdx = 0;
    this.frontierSpawnTimer = 6.5;

    for (const p of this.guardProjectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const b of this.beams) {
      b.life = 0;
      b.mesh.visible = false;
    }
    for (const fp of this.frontierProjectiles) {
      fp.active = false;
      fp.mesh.visible = false;
    }

    this.guards.forEach((g, idx) => {
      g.patrolCoord = g.spec.startCoord;
      g.patrolDir = 1;
      g.maxHp = Math.round(g.spec.maxHp * this.guardHpScale);
      g.hp = g.maxHp;
      g.respawnTimer = 0;
      g.root.visible = true;
      g.attackCooldown = (idx % 4) * 0.25;
      g.interceptCooldown = 0;
      g.shootAnimTimer = 0;
      g.pos.copy(this.coordToWallTopPos(g.spec.side, g.spec.startCoord));
      g.yaw = this.sideOutwardYaw(g.spec.side);
      g.root.position.copy(g.pos);
      g.root.rotation.y = g.yaw;
      g.leftLeg.rotation.x = 0;
      g.rightLeg.rotation.x = 0;
      g.leftArm.rotation.x = 0;
      g.rightArm.rotation.x = -0.35;
    });
    this.wallShieldMaxHp = WALL_TIER_SPECS[this.wallTier].durability;
    this.wallShieldHp = this.wallShieldMaxHp;

    this.focusMode = 'auto';
    this.alertVisible = false;
    this.alertId = 0;
    this.lastThreatSignature = '';
    this.activeThreat = false;
    this.activeThreatDirection = 'north';
    this.activeThreatDirectionAr = 'المحيط آمن';
    this.activeThreatLevel = 'none';
    this.activeThreatLevelAr = 'آمن';
    this.activeThreatCount = 0;
    this.activeThreatClosestM = 0;
    this.activeThreatLocationAr = 'جميع البوابات آمنة تحت مراقبة ظل الاستطلاع';
    this.activeThreatMovementAr = 'دورية استطلاع مستمرة حول الأسوار الأربعة';
    this.activeThreatTargetPos.set(0, 1.5, -105);
    this.wallGuardsEngagedCount = 0;
    this.totalKills = 0;
    this.interceptedProjectiles = 0;
    this.quietClearTimer = 0;

    this.watcherOrbitAngle = -Math.PI * 0.5;
    this.watcherPos.set(0, 23, -54);
    this.watcherLookPos.set(0, 1.5, -104);
    this.watcherFocusTarget.set(0, 1.5, -104);
    this.watcherRoot.position.copy(this.watcherPos);
    this.watcherRoot.visible = true;
    this.wasWarPaused = false;
  }

  public loadState(
    saved: KingdomDefenseSaveState | undefined,
    attackPaused: boolean,
  ): void {
    this.reset();
    if (saved) {
      this.raiderSeq = Math.max(1, saved.raiderSeq);
      this.frontierCycleIdx = Math.max(0, saved.frontierCycleIdx);
      this.frontierSpawnTimer = Math.max(0, saved.frontierSpawnTimer);
      this.totalKills = Math.max(0, saved.totalKills);
      this.interceptedProjectiles = Math.max(0, saved.interceptedProjectiles);

      for (const sr of saved.raiders) {
        const rig = this.armyPool.createWarMonsterRig(sr.type);
        rig.root.position.set(sr.pos.x, sr.pos.y, sr.pos.z);
        rig.root.rotation.y = sr.yaw;
        this.armyPool.animateRig(rig, 0, 0, 0, sr.phaseOffset, 0);
        rig.root.visible = !attackPaused && sr.alive;
        this.root.add(rig.root);
        this.raiders.push({
          id: sr.id,
          type: sr.type,
          nameAr: sr.nameAr,
          side: sr.side,
          rig,
          pos: new THREE.Vector3(sr.pos.x, sr.pos.y, sr.pos.z),
          yaw: sr.yaw,
          hp: sr.hp,
          maxHp: sr.maxHp,
          speed: sr.speed,
          attackCooldown: sr.attackCooldown,
          swingTimer: sr.swingTimer,
          hitFlashTimer: sr.hitFlashTimer,
          phaseOffset: sr.phaseOffset,
          alive: sr.alive,
        });
      }

      for (
        let i = 0;
        i < saved.frontierProjectiles.length && i < this.frontierProjectiles.length;
        i++
      ) {
        const sp = saved.frontierProjectiles[i];
        const slot = this.frontierProjectiles[i];
        slot.active = true;
        slot.pos.set(sp.pos.x, sp.pos.y, sp.pos.z);
        slot.vel.set(sp.vel.x, sp.vel.y, sp.vel.z);
        slot.life = sp.life;
        slot.mesh.position.copy(slot.pos);
        slot.mesh.visible = !attackPaused;
      }
    }
    this.setPaused(attackPaused);
  }

  public exportState(): KingdomDefenseSaveState {
    const raiders: PreservedFrontierRaiderState[] = this.raiders.map((r) => ({
      id: r.id,
      type: r.type,
      nameAr: r.nameAr,
      side: r.side,
      pos: { x: r.pos.x, y: r.pos.y, z: r.pos.z },
      yaw: r.yaw,
      hp: r.hp,
      maxHp: r.maxHp,
      speed: r.speed,
      attackCooldown: r.attackCooldown,
      swingTimer: r.swingTimer,
      hitFlashTimer: r.hitFlashTimer,
      phaseOffset: r.phaseOffset,
      alive: r.alive,
    }));

    const frontierProjectiles: PreservedFrontierProjectileState[] = this.frontierProjectiles
      .filter((fp) => fp.active)
      .map((fp) => ({
        pos: { x: fp.pos.x, y: fp.pos.y, z: fp.pos.z },
        vel: { x: fp.vel.x, y: fp.vel.y, z: fp.vel.z },
        life: fp.life,
      }));

    return {
      raiderSeq: this.raiderSeq,
      frontierCycleIdx: this.frontierCycleIdx,
      frontierSpawnTimer: this.frontierSpawnTimer,
      totalKills: this.totalKills,
      interceptedProjectiles: this.interceptedProjectiles,
      raiders,
      frontierProjectiles,
    };
  }

  public getWallGuardPositions(): THREE.Vector3[] {
    return this.guards.map((g) => g.pos);
  }

  public getActiveRaiderTargets(): Array<{ id: string; x: number; y: number; z: number; damagePerSec: number }> {
    const out: Array<{ id: string; x: number; y: number; z: number; damagePerSec: number }> = [];
    for (const r of this.raiders) {
      if (!r.alive || r.hp <= 0) continue;
      out.push({
        id: r.id,
        x: r.pos.x,
        y: r.pos.y,
        z: r.pos.z,
        damagePerSec: r.type === 'massive' ? 44 : r.type === 'armored' ? 32 : 22,
      });
    }
    return out;
  }

  public damageRaiderById(raiderId: string, damage: number): boolean {
    const r = this.raiders.find((x) => x.id === raiderId && x.alive);
    if (!r) return false;
    r.hp = Math.max(0, r.hp - damage);
    r.hitFlashTimer = 0.16;
    if (r.hp <= 0) {
      r.alive = false;
      this.root.remove(r.rig.root);
      this.totalKills += 1;
      this.onRaiderDefeatedCb?.();
      return true;
    }
    return false;
  }

  public dispose(): void {
    for (const r of this.raiders) {
      this.root.remove(r.rig.root);
    }
    this.raiders.length = 0;
    this.towerTurrets.length = 0;
    this.armyPool.dispose();
    this.ownedGeos.forEach((g) => g.dispose());
    this.ownedMats.forEach((m) => m.dispose());
    this.wallUpgradeGeos.forEach((g) => g.dispose());
    this.wallUpgradeMats.forEach((m) => m.dispose());
    this.wallUpgradeGeos.length = 0;
    this.wallUpgradeMats.length = 0;
  }
}
