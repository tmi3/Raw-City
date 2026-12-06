import * as THREE from 'three';
import {
  CityConquestArmyOrder,
  CityConquestArmyRole,
  CityConquestArmyUnitState,
  CityConquestFormation,
  CityConquestPurchasedBuilding,
  CityConquestShadowAssignment,
  CityConquestStationId,
  ShadowCompanion,
} from '../types/game';
import { CITY_CONQUEST_KING_MAX_HP } from '../systems/storage';
import {
  CITY_CONQUEST_BOUNDS,
  CITY_CONQUEST_KING_HOME,
  CITY_CONQUEST_STATIONS,
  CITY_CONQUEST_WALL_HEIGHT,
  ccWorldX,
  ccWorldZ,
  worldToLocalCc,
} from './cityConquestData';
import { CollisionWorld } from './physics';

interface ArticulatedHumanoidRig {
  root: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  rightLeg: THREE.Group;
  leftLeg: THREE.Group;
  emblemMesh?: THREE.Mesh;
  auraRing?: THREE.Mesh;
}

export interface KingBossRuntime {
  rig: ArticulatedHumanoidRig;
  position: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  defeated: boolean;
  phase: 1 | 2 | 3;
  engaged: boolean;
  attackCooldown: number;
  skillCooldown: number;
  swingTimer: number;
  telegraphTimer: number;
  telegraphKind: 'none' | 'royal_slam' | 'royal_dash';
  telegraphMesh: THREE.Mesh;
  hitFlashTimer: number;
  warningAr: string | null;
}

export interface RoyalSoldierRuntime {
  state: CityConquestArmyUnitState;
  rig: ArticulatedHumanoidRig;
  position: THREE.Vector3;
  yaw: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlashTimer: number;
  patrolPhase: number;
}

export interface StationedShadowRuntime {
  shadow: ShadowCompanion;
  assignment: CityConquestShadowAssignment;
  rig: ArticulatedHumanoidRig;
  position: THREE.Vector3;
  yaw: number;
  attackCooldown: number;
  swingTimer: number;
  patrolPhase: number;
}

type CivilianActivity =
  | 'walking_plaza'
  | 'visiting_shop'
  | 'conversing'
  | 'returning_home'
  | 'fleeing'
  | 'bowing';

interface CivilianNpcRuntime {
  id: string;
  nameAr: string;
  rig: ArticulatedHumanoidRig;
  position: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  activity: CivilianActivity;
  waitTimer: number;
  speed: number;
  phase: number;
  partnerIndex: number;
  hurtCooldown: number;
}

interface GarrisonSentryRuntime {
  rig: ArticulatedHumanoidRig;
  phase: number;
  baseYaw: number;
}

interface ArrowProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  fromHostile: boolean;
  life: number;
}

interface SharedHumanoidGeos {
  torsoChest: THREE.BufferGeometry;
  armorCuirass: THREE.BufferGeometry;
  belt: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  cranium: THREE.BufferGeometry;
  jaw: THREE.BufferGeometry;
  nose: THREE.BufferGeometry;
  ear: THREE.BufferGeometry;
  lip: THREE.BufferGeometry;
  eyeball: THREE.BufferGeometry;
  iris: THREE.BufferGeometry;
  pupil: THREE.BufferGeometry;
  brow: THREE.BufferGeometry;
  hairCap: THREE.BufferGeometry;
  beard: THREE.BufferGeometry;
  keffiyehCrown: THREE.BufferGeometry;
  agal: THREE.BufferGeometry;
  hijabWrap: THREE.BufferGeometry;
  pauldron: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  shin: THREE.BufferGeometry;
  boot: THREE.BufferGeometry;
  helmDome: THREE.BufferGeometry;
  helmCheek: THREE.BufferGeometry;
  helmCrest: THREE.BufferGeometry;
  hoodCone: THREE.BufferGeometry;
  crownBand: THREE.BufferGeometry;
  crownSpike: THREE.BufferGeometry;
  shadowHorn: THREE.BufferGeometry;
  cape: THREE.BufferGeometry;
  emblem: THREE.BufferGeometry;
  auraRing: THREE.BufferGeometry;
  greatswordBlade: THREE.BufferGeometry;
  shortSwordBlade: THREE.BufferGeometry;
  swordGuard: THREE.BufferGeometry;
  swordGrip: THREE.BufferGeometry;
  shieldPlate: THREE.BufferGeometry;
  shieldBoss: THREE.BufferGeometry;
  poleShaft: THREE.BufferGeometry;
  spearTip: THREE.BufferGeometry;
  halberdAxe: THREE.BufferGeometry;
  bowArc: THREE.BufferGeometry;
}

const _tmpDelta = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();

function wrapAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function buildSculptedLathe(
  radii: Array<[number, number]>,
  radialSegs = 16,
  scaleX = 1,
  scaleZ = 1,
): THREE.BufferGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

const CITIZEN_NAMES_AR = [
  'أحمد المنصور',
  'سليم الحجار',
  'ليلى الشامي',
  'نور الدين',
  'فاطمة العلي',
  'طارق السالم',
  'مريم الحلبي',
  'خالد الدمشقي',
  'ياسمين زيدان',
  'عمر الكيلاني',
  'سارة المصري',
  'حسام البكري',
  'رنا القاسم',
  'باسل النوري',
  'هدى مراد',
  'وائل العطار',
  'ديمة خوري',
  'فادي الصباغ',
  'منى الحسن',
  'زياد بركات',
];

const CITIZEN_SKIN_TONES = [0xe8c0a0, 0xd8a884, 0xc7926b, 0xefd0b4, 0xb87e58];
const CITIZEN_TUNIC_COLORS = [
  0x2563eb, 0xd97706, 0x059669, 0x7c3aed, 0xb45309,
  0x0284c7, 0xbe123c, 0x4d7c0f, 0x4338ca, 0x0f766e,
];
const CITIZEN_PANTS_COLORS = [0x1f2937, 0x292524, 0x334155, 0x3f2e21];

export interface ActorsStepCallbacks {
  physics: CollisionWorld;
  playerPos: THREE.Vector3;
  conquered: boolean;
  palaceLevel: 1 | 2 | 3;
  armyFormation: CityConquestFormation;
  armyOrder: CityConquestArmyOrder;
  customTarget: { x: number; z: number } | null;
  purchasedBuildings?: readonly CityConquestPurchasedBuilding[];
  onPlayerDamaged: (damage: number, labelAr: string, knockDir: THREE.Vector3) => void;
  onFloatingDamage: (
    worldPos: THREE.Vector3,
    dmg: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ) => void;
  onKingDefeated: () => void;
  onKingPhaseChanged: (phase: 1 | 2 | 3, msgAr: string) => void;
  onCitizenKilled?: (nameAr: string) => void;
}

export class CityConquestActors {
  public readonly root = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly geos!: SharedHumanoidGeos;

  public king!: KingBossRuntime;
  public readonly soldiers: RoyalSoldierRuntime[] = [];
  public readonly stationedShadows: StationedShadowRuntime[] = [];
  private readonly civilians: CivilianNpcRuntime[] = [];
  private readonly garrisonSentries: GarrisonSentryRuntime[] = [];
  private readonly arrows: ArrowProjectile[] = [];

  private cachedShopSpots: Array<{ x: number; z: number }> = [];
  private cachedHouseSpots: Array<{ x: number; z: number }> = [
    { x: -34, z: -4 },
    { x: -54, z: -4 },
    { x: 34, z: -4 },
    { x: 54, z: -4 },
    { x: -34, z: 18 },
    { x: 34, z: 18 },
    { x: -34, z: 46 },
    { x: 34, z: 46 },
  ];

  private enemyBannerMat!: THREE.MeshStandardMaterial;
  private allyBannerMat!: THREE.MeshStandardMaterial;
  private scleraMat!: THREE.MeshStandardMaterial;
  private pupilMat!: THREE.MeshBasicMaterial;
  private darkLeatherMat!: THREE.MeshStandardMaterial;
  private agalMat!: THREE.MeshStandardMaterial;
  private arrowGeo!: THREE.CylinderGeometry;
  private arrowMatHostile!: THREE.MeshStandardMaterial;
  private arrowMatAlly!: THREE.MeshStandardMaterial;

  constructor() {
    this.root.name = 'CityConquestActors';
    this.enemyBannerMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x991b1b,
        emissiveIntensity: 0.7,
        roughness: 0.35,
      }),
    );
    this.allyBannerMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      }),
    );
    this.scleraMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }),
    );
    this.pupilMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    this.darkLeatherMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2b2119, roughness: 0.78, metalness: 0.12 }),
    );
    this.agalMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 }),
    );

    this.arrowGeo = this.trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.95, 6));
    this.arrowGeo.rotateX(Math.PI / 2);
    this.arrowMatHostile = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5 }),
    );
    this.arrowMatAlly = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5 }),
    );

    this.geos = this.buildSharedHumanGeos();
    this.buildKingBoss();
    this.syncCiviliansPopulation(16, []);
    this.buildGarrisonSentries();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private buildSharedHumanGeos(): SharedHumanoidGeos {
    const torsoChest = this.trackGeo(
      buildSculptedLathe(
        [
          [0.134, 0.0],
          [0.128, 0.14],
          [0.148, 0.29],
          [0.172, 0.44],
          [0.152, 0.52],
          [0.092, 0.56],
        ],
        16,
        1.16,
        0.78,
      ),
    );
    const armorCuirass = this.trackGeo(
      buildSculptedLathe(
        [
          [0.146, 0.02],
          [0.144, 0.16],
          [0.172, 0.34],
          [0.188, 0.46],
          [0.142, 0.54],
        ],
        16,
        1.2,
        0.84,
      ),
    );
    const belt = this.trackGeo(
      buildSculptedLathe(
        [
          [0.138, -0.025],
          [0.142, 0.025],
        ],
        16,
        1.18,
        0.82,
      ),
    );
    const neck = this.trackGeo(
      buildSculptedLathe(
        [
          [0.056, 0.0],
          [0.048, 0.055],
          [0.045, 0.095],
        ],
        12,
      ),
    );
    const cranium = this.trackGeo(new THREE.SphereGeometry(0.108, 16, 14));
    cranium.scale(0.86, 1.02, 0.94);

    const jaw = this.trackGeo(new THREE.CapsuleGeometry(0.058, 0.044, 6, 10));
    jaw.scale(1.04, 0.94, 0.9);

    const nose = this.trackGeo(new THREE.CapsuleGeometry(0.011, 0.028, 4, 8));
    const ear = this.trackGeo(new THREE.SphereGeometry(0.017, 8, 6));
    ear.scale(0.45, 1.15, 0.78);
    const lip = this.trackGeo(new THREE.CapsuleGeometry(0.0052, 0.024, 4, 8));
    lip.rotateZ(Math.PI / 2);

    const eyeball = this.trackGeo(new THREE.SphereGeometry(0.013, 10, 8));
    const iris = this.trackGeo(new THREE.CircleGeometry(0.007, 10));
    const pupil = this.trackGeo(new THREE.CircleGeometry(0.0036, 8));
    const brow = this.trackGeo(new THREE.CapsuleGeometry(0.004, 0.024, 4, 8));
    brow.rotateZ(Math.PI / 2);

    const hairCap = this.trackGeo(
      new THREE.SphereGeometry(0.113, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    );
    hairCap.scale(0.88, 1.02, 0.98);

    const beard = this.trackGeo(new THREE.CapsuleGeometry(0.062, 0.045, 6, 10));
    beard.scale(1.06, 0.96, 0.92);

    const keffiyehCrown = this.trackGeo(
      buildSculptedLathe(
        [
          [0.144, -0.12],
          [0.132, -0.02],
          [0.116, 0.065],
          [0.095, 0.115],
          [0.02, 0.132],
        ],
        14,
      ),
    );
    const agal = this.trackGeo(new THREE.TorusGeometry(0.104, 0.014, 6, 16));
    agal.rotateX(Math.PI / 2);

    const hijabWrap = this.trackGeo(
      buildSculptedLathe(
        [
          [0.148, -0.16],
          [0.136, -0.04],
          [0.122, 0.055],
          [0.105, 0.115],
          [0.02, 0.136],
        ],
        14,
      ),
    );

    const pauldron = this.trackGeo(
      new THREE.SphereGeometry(0.088, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    );
    const upperArm = this.trackGeo(new THREE.CapsuleGeometry(0.046, 0.19, 6, 10));
    const forearm = this.trackGeo(new THREE.CapsuleGeometry(0.039, 0.18, 6, 10));
    const hand = this.trackGeo(new THREE.SphereGeometry(0.038, 8, 8));
    hand.scale(0.86, 1.15, 0.72);

    const thigh = this.trackGeo(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10));
    const shin = this.trackGeo(new THREE.CapsuleGeometry(0.052, 0.28, 6, 10));
    const boot = this.trackGeo(new THREE.CapsuleGeometry(0.052, 0.085, 6, 10));
    boot.rotateX(Math.PI / 2);

    const helmDome = this.trackGeo(
      new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    );
    const helmCheek = this.trackGeo(new THREE.BoxGeometry(0.038, 0.13, 0.095));
    const helmCrest = this.trackGeo(new THREE.BoxGeometry(0.042, 0.14, 0.24));
    const hoodCone = this.trackGeo(new THREE.ConeGeometry(0.15, 0.24, 10));
    const crownBand = this.trackGeo(new THREE.CylinderGeometry(0.118, 0.108, 0.075, 12));
    const crownSpike = this.trackGeo(new THREE.ConeGeometry(0.022, 0.08, 5));
    const shadowHorn = this.trackGeo(new THREE.ConeGeometry(0.04, 0.24, 6));
    const cape = this.trackGeo(new THREE.BoxGeometry(0.46, 0.82, 0.035));
    const emblem = this.trackGeo(new THREE.OctahedronGeometry(0.085, 0));
    emblem.scale(1, 1.25, 0.35);
    const auraRing = this.trackGeo(new THREE.RingGeometry(0.48, 0.72, 20));

    const greatswordBlade = this.trackGeo(new THREE.BoxGeometry(0.085, 1.12, 0.026));
    const shortSwordBlade = this.trackGeo(new THREE.BoxGeometry(0.062, 0.76, 0.022));
    const swordGuard = this.trackGeo(new THREE.BoxGeometry(0.24, 0.042, 0.055));
    const swordGrip = this.trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.2, 8));
    const shieldPlate = this.trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.045, 10));
    shieldPlate.rotateZ(Math.PI / 2);
    const shieldBoss = this.trackGeo(new THREE.SphereGeometry(0.07, 8, 8));
    const poleShaft = this.trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 1.72, 8));
    const spearTip = this.trackGeo(new THREE.ConeGeometry(0.05, 0.24, 6));
    const halberdAxe = this.trackGeo(new THREE.BoxGeometry(0.025, 0.26, 0.22));
    const bowArc = this.trackGeo(new THREE.TorusGeometry(0.38, 0.024, 6, 14, Math.PI));

    return {
      torsoChest,
      armorCuirass,
      belt,
      neck,
      cranium,
      jaw,
      nose,
      ear,
      lip,
      eyeball,
      iris,
      pupil,
      brow,
      hairCap,
      beard,
      keffiyehCrown,
      agal,
      hijabWrap,
      pauldron,
      upperArm,
      forearm,
      hand,
      thigh,
      shin,
      boot,
      helmDome,
      helmCheek,
      helmCrest,
      hoodCone,
      crownBand,
      crownSpike,
      shadowHorn,
      cape,
      emblem,
      auraRing,
      greatswordBlade,
      shortSwordBlade,
      swordGuard,
      swordGrip,
      shieldPlate,
      shieldBoss,
      poleShaft,
      spearTip,
      halberdAxe,
      bowArc,
    };
  }

  private createWarriorRig(opts: {
    scale: number;
    armorColor: number;
    pantsColor?: number;
    skinColor: number;
    accentColor: number;
    capeColor?: number;
    weaponKind: 'greatsword' | 'sword_shield' | 'halberd' | 'bow' | 'spear' | 'shadow_blade' | 'none';
    headgear:
      | 'crown'
      | 'plume_helm'
      | 'hood'
      | 'crest_helm'
      | 'steel_helm'
      | 'shadow_horns'
      | 'keffiyeh'
      | 'hijab'
      | 'hair';
    headwearColor?: number;
    hasBeard?: boolean;
    emissiveHex?: number;
    isShadow?: boolean;
    isCivilian?: boolean;
  }): ArticulatedHumanoidRig {
    const root = new THREE.Group();
    const s = opts.scale;

    const primaryMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.armorColor,
        roughness: opts.isCivilian ? 0.78 : opts.isShadow ? 0.34 : 0.4,
        metalness: opts.isCivilian ? 0.04 : opts.isShadow ? 0.45 : 0.62,
        emissive: opts.emissiveHex ?? 0x000000,
        emissiveIntensity: opts.isShadow ? 0.85 : opts.emissiveHex ? 0.4 : 0,
      }),
    );
    const pantsMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.pantsColor ?? opts.armorColor,
        roughness: opts.isCivilian ? 0.84 : 0.46,
        metalness: opts.isCivilian ? 0.03 : 0.54,
        emissive: opts.isShadow ? (opts.emissiveHex ?? 0x4c1d95) : 0x000000,
        emissiveIntensity: opts.isShadow ? 0.45 : 0,
      }),
    );
    const skinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.skinColor,
        roughness: 0.68,
        emissive: opts.isShadow ? (opts.emissiveHex ?? 0x6d28d9) : 0x000000,
        emissiveIntensity: opts.isShadow ? 0.55 : 0,
      }),
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.accentColor,
        metalness: opts.isCivilian ? 0.12 : 0.78,
        roughness: opts.isCivilian ? 0.62 : 0.24,
        emissive: opts.isShadow ? opts.accentColor : 0x000000,
        emissiveIntensity: opts.isShadow ? 0.88 : 0,
      }),
    );
    const headwearMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.headwearColor ?? 0x2b241d,
        roughness: 0.76,
      }),
    );

    const hipHeight = 0.86 * s;
    const torso = new THREE.Group();
    torso.position.y = hipHeight;
    root.add(torso);

    // Sculpted Torso / Cuirass
    const chest = new THREE.Mesh(
      opts.isCivilian ? this.geos.torsoChest : this.geos.armorCuirass,
      primaryMat,
    );
    chest.scale.setScalar(s);
    chest.castShadow = true;
    chest.receiveShadow = true;
    torso.add(chest);

    const belt = new THREE.Mesh(this.geos.belt, this.darkLeatherMat);
    belt.scale.setScalar(s);
    belt.position.y = 0.04 * s;
    torso.add(belt);

    let emblemMesh: THREE.Mesh | undefined;
    if (!opts.isCivilian) {
      emblemMesh = new THREE.Mesh(
        this.geos.emblem,
        opts.isShadow ? accentMat : this.enemyBannerMat,
      );
      emblemMesh.scale.setScalar(s);
      emblemMesh.position.set(0, 0.35 * s, 0.145 * s);
      torso.add(emblemMesh);
    }

    // Neck + Anatomically Sculpted Head
    const neck = new THREE.Mesh(this.geos.neck, skinMat);
    neck.scale.setScalar(s);
    neck.position.y = 0.53 * s;
    torso.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.71 * s;
    torso.add(headGroup);

    const cranium = new THREE.Mesh(this.geos.cranium, skinMat);
    cranium.scale.setScalar(s);
    cranium.castShadow = true;
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(this.geos.jaw, skinMat);
    jaw.scale.setScalar(s);
    jaw.position.set(0, -0.056 * s, 0.015 * s);
    headGroup.add(jaw);

    const nose = new THREE.Mesh(this.geos.nose, skinMat);
    nose.scale.setScalar(s);
    nose.position.set(0, -0.012 * s, 0.102 * s);
    nose.rotation.x = -0.18;
    headGroup.add(nose);

    const lip = new THREE.Mesh(this.geos.lip, skinMat);
    lip.scale.setScalar(s);
    lip.position.set(0, -0.052 * s, 0.095 * s);
    headGroup.add(lip);

    for (const ex of [-1, 1]) {
      const ear = new THREE.Mesh(this.geos.ear, skinMat);
      ear.scale.setScalar(s);
      ear.position.set(ex * 0.094 * s, -0.005 * s, 0);
      headGroup.add(ear);

      const eye = new THREE.Mesh(this.geos.eyeball, this.scleraMat);
      eye.scale.setScalar(s);
      eye.position.set(ex * 0.035 * s, 0.014 * s, 0.092 * s);
      headGroup.add(eye);

      const iris = new THREE.Mesh(
        this.geos.iris,
        opts.isShadow ? accentMat : this.pupilMat,
      );
      iris.scale.setScalar(s);
      iris.position.set(ex * 0.035 * s, 0.014 * s, 0.1045 * s);
      headGroup.add(iris);

      const pupil = new THREE.Mesh(this.geos.pupil, this.pupilMat);
      pupil.scale.setScalar(s);
      pupil.position.set(ex * 0.035 * s, 0.014 * s, 0.1055 * s);
      headGroup.add(pupil);

      const brow = new THREE.Mesh(this.geos.brow, headwearMat);
      brow.scale.setScalar(s);
      brow.position.set(ex * 0.035 * s, 0.034 * s, 0.098 * s);
      brow.rotation.z = ex * (opts.isCivilian ? 0.04 : -0.12);
      headGroup.add(brow);
    }

    if (opts.hasBeard) {
      const beard = new THREE.Mesh(this.geos.beard, headwearMat);
      beard.scale.setScalar(s);
      beard.position.set(0, -0.062 * s, 0.018 * s);
      headGroup.add(beard);
    }

    // Headgear & Hair Styles
    if (opts.headgear === 'crown') {
      const hair = new THREE.Mesh(this.geos.hairCap, headwearMat);
      hair.scale.setScalar(s);
      hair.position.y = 0.008 * s;
      headGroup.add(hair);

      const crown = new THREE.Mesh(this.geos.crownBand, accentMat);
      crown.scale.setScalar(s);
      crown.position.y = 0.108 * s;
      headGroup.add(crown);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(this.geos.crownSpike, accentMat);
        spike.scale.setScalar(s);
        spike.position.set(Math.sin(ang) * 0.102 * s, 0.165 * s, Math.cos(ang) * 0.102 * s);
        headGroup.add(spike);
      }
    } else if (opts.headgear === 'plume_helm' || opts.headgear === 'crest_helm') {
      const helm = new THREE.Mesh(this.geos.helmDome, primaryMat);
      helm.scale.setScalar(s);
      helm.position.y = 0.014 * s;
      headGroup.add(helm);
      for (const cx of [-0.092, 0.092]) {
        const cheek = new THREE.Mesh(this.geos.helmCheek, primaryMat);
        cheek.scale.setScalar(s);
        cheek.position.set(cx * s, -0.028 * s, 0.015 * s);
        headGroup.add(cheek);
      }
      const crest = new THREE.Mesh(this.geos.helmCrest, accentMat);
      crest.scale.setScalar(s);
      crest.position.set(0, 0.14 * s, -0.01 * s);
      headGroup.add(crest);
    } else if (opts.headgear === 'steel_helm') {
      const helm = new THREE.Mesh(this.geos.helmDome, primaryMat);
      helm.scale.setScalar(s);
      helm.position.y = 0.014 * s;
      headGroup.add(helm);
    } else if (opts.headgear === 'hood') {
      const hood = new THREE.Mesh(this.geos.hoodCone, primaryMat);
      hood.scale.setScalar(s);
      hood.position.set(0, 0.08 * s, -0.01 * s);
      hood.rotation.x = -0.14;
      headGroup.add(hood);
    } else if (opts.headgear === 'shadow_horns') {
      const helm = new THREE.Mesh(this.geos.helmDome, primaryMat);
      helm.scale.setScalar(s);
      helm.position.y = 0.014 * s;
      headGroup.add(helm);
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(this.geos.shadowHorn, accentMat);
        horn.scale.setScalar(s);
        horn.position.set(sx * 0.092 * s, 0.15 * s, 0);
        horn.rotation.z = -sx * 0.34;
        headGroup.add(horn);
      }
    } else if (opts.headgear === 'keffiyeh') {
      const kef = new THREE.Mesh(this.geos.keffiyehCrown, headwearMat);
      kef.scale.setScalar(s);
      kef.position.set(0, 0.01 * s, -0.012 * s);
      headGroup.add(kef);
      const agal = new THREE.Mesh(this.geos.agal, this.agalMat);
      agal.scale.setScalar(s);
      agal.position.set(0, 0.088 * s, -0.006 * s);
      headGroup.add(agal);
    } else if (opts.headgear === 'hijab') {
      const hijab = new THREE.Mesh(this.geos.hijabWrap, headwearMat);
      hijab.scale.setScalar(s);
      hijab.position.set(0, 0.008 * s, -0.014 * s);
      headGroup.add(hijab);
    } else {
      const hair = new THREE.Mesh(this.geos.hairCap, headwearMat);
      hair.scale.setScalar(s);
      hair.position.y = 0.012 * s;
      headGroup.add(hair);
    }

    if (opts.capeColor !== undefined) {
      const capeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: opts.capeColor,
          roughness: 0.72,
          side: THREE.DoubleSide,
          emissive: opts.isShadow ? opts.capeColor : 0x000000,
          emissiveIntensity: opts.isShadow ? 0.35 : 0,
        }),
      );
      const cape = new THREE.Mesh(this.geos.cape, capeMat);
      cape.scale.setScalar(s);
      cape.position.set(0, 0.14 * s, -0.18 * s);
      cape.rotation.x = 0.12;
      torso.add(cape);
    }

    // Arms (sculpted upper, forearm, palm, optional armored pauldron)
    const buildArm = (side: -1 | 1): THREE.Group => {
      const armGrp = new THREE.Group();
      armGrp.position.set(side * 0.255 * s, 0.48 * s, 0);
      torso.add(armGrp);

      if (!opts.isCivilian) {
        const pauldron = new THREE.Mesh(this.geos.pauldron, accentMat);
        pauldron.scale.setScalar(s);
        pauldron.position.set(side * 0.02 * s, 0.01 * s, 0);
        armGrp.add(pauldron);
      }

      const up = new THREE.Mesh(this.geos.upperArm, primaryMat);
      up.scale.setScalar(s);
      up.position.y = -0.14 * s;
      up.castShadow = true;
      armGrp.add(up);

      const fore = new THREE.Mesh(this.geos.forearm, opts.isCivilian ? primaryMat : accentMat);
      fore.scale.setScalar(s);
      fore.position.y = -0.35 * s;
      fore.castShadow = true;
      armGrp.add(fore);

      const hand = new THREE.Mesh(this.geos.hand, skinMat);
      hand.scale.setScalar(s);
      hand.position.y = -0.49 * s;
      armGrp.add(hand);
      return armGrp;
    };

    const rightArm = buildArm(-1);
    const leftArm = buildArm(1);

    // Weapons
    if (opts.weaponKind === 'greatsword' || opts.weaponKind === 'shadow_blade') {
      const wGrp = new THREE.Group();
      wGrp.position.set(0, -0.48 * s, 0.04 * s);
      wGrp.rotation.x = Math.PI * 0.44;
      const grip = new THREE.Mesh(this.geos.swordGrip, this.darkLeatherMat);
      grip.scale.setScalar(s);
      const guard = new THREE.Mesh(this.geos.swordGuard, accentMat);
      guard.scale.setScalar(s);
      guard.position.y = 0.1 * s;
      const blade = new THREE.Mesh(this.geos.greatswordBlade, accentMat);
      blade.scale.setScalar(s);
      blade.position.y = 0.66 * s;
      wGrp.add(grip, guard, blade);
      rightArm.add(wGrp);
    } else if (opts.weaponKind === 'sword_shield') {
      const wGrp = new THREE.Group();
      wGrp.position.set(0, -0.48 * s, 0.03 * s);
      wGrp.rotation.x = Math.PI * 0.44;
      const grip = new THREE.Mesh(this.geos.swordGrip, this.darkLeatherMat);
      grip.scale.setScalar(s);
      const guard = new THREE.Mesh(this.geos.swordGuard, accentMat);
      guard.scale.setScalar(s);
      guard.position.y = 0.09 * s;
      const blade = new THREE.Mesh(this.geos.shortSwordBlade, accentMat);
      blade.scale.setScalar(s);
      blade.position.y = 0.47 * s;
      wGrp.add(grip, guard, blade);
      rightArm.add(wGrp);

      const shield = new THREE.Mesh(this.geos.shieldPlate, primaryMat);
      shield.scale.setScalar(s);
      shield.position.set(0.08 * s, -0.34 * s, 0.09 * s);
      leftArm.add(shield);
      const boss = new THREE.Mesh(this.geos.shieldBoss, accentMat);
      boss.scale.setScalar(s);
      boss.position.set(0.11 * s, -0.34 * s, 0.09 * s);
      leftArm.add(boss);
    } else if (opts.weaponKind === 'halberd' || opts.weaponKind === 'spear') {
      const pGrp = new THREE.Group();
      pGrp.position.set(0, -0.45 * s, 0.06 * s);
      pGrp.rotation.x = Math.PI * 0.24;
      const shaft = new THREE.Mesh(this.geos.poleShaft, this.darkLeatherMat);
      shaft.scale.setScalar(s);
      shaft.position.y = 0.38 * s;
      const tip = new THREE.Mesh(this.geos.spearTip, accentMat);
      tip.scale.setScalar(s);
      tip.position.y = 1.32 * s;
      pGrp.add(shaft, tip);
      if (opts.weaponKind === 'halberd') {
        const axe = new THREE.Mesh(this.geos.halberdAxe, accentMat);
        axe.scale.setScalar(s);
        axe.position.set(0, 1.12 * s, 0.1 * s);
        pGrp.add(axe);
      }
      rightArm.add(pGrp);
    } else if (opts.weaponKind === 'bow') {
      const bow = new THREE.Mesh(this.geos.bowArc, accentMat);
      bow.scale.setScalar(s);
      bow.position.set(0, -0.35 * s, 0.18 * s);
      bow.rotation.y = Math.PI / 2;
      leftArm.add(bow);
    }

    // Legs (grounded neatly on boots at y = 0)
    const buildLeg = (side: -1 | 1): THREE.Group => {
      const legGrp = new THREE.Group();
      legGrp.position.set(side * 0.115 * s, hipHeight, 0);
      root.add(legGrp);

      const thigh = new THREE.Mesh(this.geos.thigh, pantsMat);
      thigh.scale.setScalar(s);
      thigh.position.y = -0.22 * s;
      thigh.castShadow = true;
      legGrp.add(thigh);

      const shin = new THREE.Mesh(this.geos.shin, opts.isCivilian ? pantsMat : primaryMat);
      shin.scale.setScalar(s);
      shin.position.y = -0.58 * s;
      shin.castShadow = true;
      legGrp.add(shin);

      const boot = new THREE.Mesh(this.geos.boot, this.darkLeatherMat);
      boot.scale.setScalar(s);
      boot.position.set(0, -0.805 * s, 0.03 * s);
      boot.castShadow = true;
      legGrp.add(boot);
      return legGrp;
    };

    const rightLeg = buildLeg(-1);
    const leftLeg = buildLeg(1);

    let auraRing: THREE.Mesh | undefined;
    if (opts.isShadow || opts.headgear === 'crown') {
      const auraMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: opts.isShadow ? (opts.emissiveHex ?? 0x8b5cf6) : 0xfbbf24,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      auraRing = new THREE.Mesh(this.geos.auraRing, auraMat);
      auraRing.scale.setScalar(s);
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.05;
      root.add(auraRing);
    }

    return {
      root,
      torso,
      headGroup,
      rightArm,
      leftArm,
      rightLeg,
      leftLeg,
      emblemMesh,
      auraRing,
    };
  }

  private buildKingBoss(): void {
    const rig = this.createWarriorRig({
      scale: 1.44,
      armorColor: 0x3b2a1d,
      pantsColor: 0x291d14,
      skinColor: 0xe2b693,
      accentColor: 0xfbbf24,
      capeColor: 0x991b1b,
      weaponKind: 'greatsword',
      headgear: 'crown',
      headwearColor: 0x2e2016,
      hasBeard: true,
      emissiveHex: 0x78350f,
    });
    const startX = ccWorldX(CITY_CONQUEST_KING_HOME.x);
    const startZ = ccWorldZ(CITY_CONQUEST_KING_HOME.z);
    rig.root.position.set(startX, 0, startZ);
    this.root.add(rig.root);

    const teleMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    const telegraphMesh = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.6, 5.4, 28)),
      teleMat,
    );
    telegraphMesh.rotation.x = -Math.PI / 2;
    telegraphMesh.position.set(startX, 0.08, startZ);
    telegraphMesh.visible = false;
    this.root.add(telegraphMesh);

    this.king = {
      rig,
      position: rig.root.position,
      yaw: 0,
      hp: CITY_CONQUEST_KING_MAX_HP,
      maxHp: CITY_CONQUEST_KING_MAX_HP,
      defeated: false,
      phase: 1,
      engaged: false,
      attackCooldown: 1.0,
      skillCooldown: 4.5,
      swingTimer: 0,
      telegraphTimer: 0,
      telegraphKind: 'none',
      telegraphMesh,
      hitFlashTimer: 0,
      warningAr: null,
    };
  }

  public syncArmyUnits(units: CityConquestArmyUnitState[], conquered: boolean): void {
    for (const s of this.soldiers) {
      this.root.remove(s.rig.root);
    }
    this.soldiers.length = 0;

    units.forEach((u, idx) => {
      const cfg: Record<
        CityConquestArmyRole,
        {
          scale: number;
          armor: number;
          pants: number;
          accent: number;
          cape?: number;
          weapon: 'sword_shield' | 'halberd' | 'bow' | 'spear';
          head: 'plume_helm' | 'hood' | 'crest_helm' | 'steel_helm';
        }
      > = {
        elite: {
          scale: 1.12,
          armor: 0x312e45,
          pants: 0x1e1b2e,
          accent: 0xfbbf24,
          cape: 0x7c2d12,
          weapon: 'halberd',
          head: 'crest_helm',
        },
        knight: {
          scale: 1.04,
          armor: 0x94a3b8,
          pants: 0x334155,
          accent: 0xd4a359,
          cape: 0x1e3a8a,
          weapon: 'sword_shield',
          head: 'plume_helm',
        },
        archer: {
          scale: 0.96,
          armor: 0x1e3a2f,
          pants: 0x1c2822,
          accent: 0xb45309,
          weapon: 'bow',
          head: 'hood',
        },
        soldier: {
          scale: 0.99,
          armor: 0x64748b,
          pants: 0x334155,
          accent: 0xcbd5e1,
          weapon: 'spear',
          head: 'steel_helm',
        },
      };
      const c = cfg[u.role];
      const rig = this.createWarriorRig({
        scale: c.scale,
        armorColor: c.armor,
        pantsColor: c.pants,
        skinColor: CITIZEN_SKIN_TONES[idx % CITIZEN_SKIN_TONES.length],
        accentColor: c.accent,
        capeColor: c.cape,
        weaponKind: c.weapon,
        headgear: c.head,
        hasBeard: idx % 3 === 0,
      });
      if (rig.emblemMesh) {
        rig.emblemMesh.material = conquered ? this.allyBannerMat : this.enemyBannerMat;
      }
      const wx = ccWorldX(u.x);
      const wz = ccWorldZ(u.z);
      rig.root.position.set(wx, 0, wz);
      rig.root.visible = u.hp > 0;
      this.root.add(rig.root);

      this.soldiers.push({
        state: { ...u },
        rig,
        position: rig.root.position,
        yaw: 0,
        attackCooldown: 0.6 + (idx % 4) * 0.25,
        swingTimer: 0,
        hitFlashTimer: 0,
        patrolPhase: idx * 0.85,
      });
    });
  }

  public syncShadowAssignments(
    assignments: CityConquestShadowAssignment[],
    ownedShadows: ShadowCompanion[],
  ): void {
    for (const ss of this.stationedShadows) {
      this.root.remove(ss.rig.root);
    }
    this.stationedShadows.length = 0;

    assignments.forEach((assign, idx) => {
      const shadow = ownedShadows.find((s) => s.id === assign.shadowId);
      if (!shadow) return;
      const isBoss = Boolean(shadow.isBossShadow);
      const rig = this.createWarriorRig({
        scale: isBoss ? 1.48 : 1.04,
        armorColor: isBoss ? 0x160a2c : 0x111827,
        pantsColor: 0x090d16,
        skinColor: isBoss ? 0x2e1065 : 0x1e1b4b,
        accentColor: shadow.accentHex || (isBoss ? 0xc084fc : 0x38bdf8),
        capeColor: isBoss ? 0x4c1d95 : 0x1e1b4b,
        weaponKind: 'shadow_blade',
        headgear: isBoss ? 'shadow_horns' : 'plume_helm',
        emissiveHex: shadow.accentHex || 0x7c3aed,
        isShadow: true,
      });
      const st = CITY_CONQUEST_STATIONS[assign.station] ?? CITY_CONQUEST_STATIONS.palace;
      const lx = assign.station === 'attack_mission' ? assign.targetX : st.x + ((idx % 3) - 1) * 2.5;
      const lz = assign.station === 'attack_mission' ? assign.targetZ : st.z + (Math.floor(idx / 3) % 2) * 2.5;
      rig.root.position.set(ccWorldX(lx), 0, ccWorldZ(lz));
      this.root.add(rig.root);

      this.stationedShadows.push({
        shadow,
        assignment: { ...assign },
        rig,
        position: rig.root.position,
        yaw: 0,
        attackCooldown: 0.4,
        swingTimer: 0,
        patrolPhase: idx * 1.1,
      });
    });
  }

  public syncCiviliansPopulation(
    citizenPopulation: number,
    purchasedBuildings: readonly CityConquestPurchasedBuilding[],
  ): void {
    // Refresh interactive destination pools (purchased shops & houses)
    const shopSpots: Array<{ x: number; z: number }> = [];
    const houseSpots: Array<{ x: number; z: number }> = [
      { x: -34, z: -4 },
      { x: -54, z: -4 },
      { x: 34, z: -4 },
      { x: 54, z: -4 },
      { x: -34, z: 18 },
      { x: 34, z: 18 },
      { x: -34, z: 46 },
      { x: 34, z: 46 },
    ];
    for (const b of purchasedBuildings) {
      const fwdX = Math.sin(b.rotationY) * (b.depth * 0.5 + 2.4);
      const fwdZ = Math.cos(b.rotationY) * (b.depth * 0.5 + 2.4);
      const spot = { x: b.x + fwdX, z: b.z + fwdZ };
      if (b.kind === 'shop') {
        shopSpots.push(spot);
      } else {
        houseSpots.push(spot);
      }
    }
    this.cachedShopSpots = shopSpots;
    this.cachedHouseSpots = houseSpots;

    const visibleTarget = Math.max(0, Math.min(36, Math.round(citizenPopulation)));

    // Trim surplus civilians cleanly
    while (this.civilians.length > visibleTarget) {
      const removed = this.civilians.pop();
      if (removed) {
        this.root.remove(removed.rig.root);
      }
    }

    // Spawn new realistic sculpted citizens if population expanded
    while (this.civilians.length < visibleTarget) {
      const idx = this.civilians.length;
      const home = this.cachedHouseSpots[idx % this.cachedHouseSpots.length];
      const spawnOffset = (idx % 5) - 2;
      const homeX = Math.max(-58, Math.min(58, home.x + spawnOffset * 1.8));
      const homeZ = Math.max(-24, Math.min(58, home.z + ((idx % 3) - 1) * 1.6));

      const isWoman = idx % 3 === 1;
      const headwear = isWoman ? 'hijab' : idx % 2 === 0 ? 'keffiyeh' : 'hair';
      const tunicColor = CITIZEN_TUNIC_COLORS[idx % CITIZEN_TUNIC_COLORS.length];
      const pantsColor = CITIZEN_PANTS_COLORS[idx % CITIZEN_PANTS_COLORS.length];
      const skinColor = CITIZEN_SKIN_TONES[idx % CITIZEN_SKIN_TONES.length];
      const headwearColor =
        headwear === 'keffiyeh'
          ? 0xf3ece0
          : headwear === 'hijab'
            ? (idx % 2 === 0 ? 0x1e293b : 0x7c2d12)
            : 0x261c15;

      const rig = this.createWarriorRig({
        scale: 0.94 + (idx % 4) * 0.025,
        armorColor: tunicColor,
        pantsColor,
        skinColor,
        accentColor: 0xeab308,
        weaponKind: 'none',
        headgear: headwear,
        headwearColor,
        hasBeard: !isWoman && idx % 2 === 0,
        isCivilian: true,
      });

      rig.root.position.set(ccWorldX(homeX), 0, ccWorldZ(homeZ));
      this.root.add(rig.root);

      const initialActivity: CivilianActivity =
        this.cachedShopSpots.length > 0 && idx % 3 === 0 ? 'visiting_shop' : 'walking_plaza';
      this.civilians.push({
        id: `cc-citizen-${idx}-${Date.now()}`,
        nameAr: CITIZEN_NAMES_AR[idx % CITIZEN_NAMES_AR.length],
        rig,
        position: rig.root.position,
        yaw: idx * 0.7,
        hp: 120,
        maxHp: 120,
        homeX,
        homeZ,
        targetX: homeX,
        targetZ: homeZ,
        activity: initialActivity,
        waitTimer: 0.6 + (idx % 4) * 0.8,
        speed: 1.75 + (idx % 3) * 0.28,
        phase: idx * 1.15,
        partnerIndex: -1,
        hurtCooldown: 0,
      });
    }
  }

  private pickCivilianDestination(c: CivilianNpcRuntime, index: number): void {
    c.partnerIndex = -1;
    const roll = Math.random();
    if (this.cachedShopSpots.length > 0 && roll < 0.36) {
      const shop = this.cachedShopSpots[Math.floor(Math.random() * this.cachedShopSpots.length)];
      c.activity = 'visiting_shop';
      c.targetX = shop.x + (Math.random() - 0.5) * 2.2;
      c.targetZ = shop.z + (Math.random() - 0.5) * 2.2;
      c.waitTimer = 3.8 + Math.random() * 4.2;
      return;
    }

    if (roll < 0.62 && this.civilians.length >= 2) {
      // Meet up near plaza/avenue with a neighbor citizen to converse
      const partnerIdx = (index + 1 + Math.floor(Math.random() * Math.max(1, this.civilians.length - 1))) % this.civilians.length;
      if (partnerIdx !== index) {
        const angle = (index * 1.7) % (Math.PI * 2);
        const meetX = Math.cos(angle) * (9.5 + (index % 3) * 2.0);
        const meetZ = 10 + Math.sin(angle) * (9.5 + (index % 3) * 2.0);
        c.activity = 'conversing';
        c.partnerIndex = partnerIdx;
        c.targetX = meetX;
        c.targetZ = meetZ;
        c.waitTimer = 5.0 + Math.random() * 4.5;
        return;
      }
    }

    if (roll < 0.84) {
      // Stroll plaza or main avenues
      c.activity = 'walking_plaza';
      const angle = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 14;
      c.targetX = Math.cos(angle) * r;
      c.targetZ = 10 + Math.sin(angle) * r;
      c.waitTimer = 2.8 + Math.random() * 3.0;
      return;
    }

    // Return near assigned residential home
    c.activity = 'returning_home';
    c.targetX = c.homeX + (Math.random() - 0.5) * 6;
    c.targetZ = c.homeZ + (Math.random() - 0.5) * 6;
    c.waitTimer = 3.5 + Math.random() * 3.5;
  }

  private damageCiviliansNear(
    worldPos: THREE.Vector3,
    radius: number,
    dmg: number,
    onCitizenKilled?: (nameAr: string) => void,
  ): void {
    for (let i = this.civilians.length - 1; i >= 0; i--) {
      const c = this.civilians[i];
      if (c.hurtCooldown > 0) continue;
      const d = Math.hypot(c.position.x - worldPos.x, c.position.z - worldPos.z);
      if (d <= radius) {
        c.hp -= dmg;
        c.hurtCooldown = 1.4;
        if (c.hp <= 0) {
          this.root.remove(c.rig.root);
          this.civilians.splice(i, 1);
          onCitizenKilled?.(c.nameAr);
        }
      }
    }
  }

  private buildGarrisonSentries(): void {
    const wallTopY = CITY_CONQUEST_WALL_HEIGHT + 0.24;
    const gateBastionTopY = 15.9;
    const cornerTopY = 17.2;

    const specs: Array<{
      lx: number;
      ly: number;
      lz: number;
      yaw: number;
      role: 'archer' | 'elite' | 'soldier' | 'knight';
    }> = [
      { lx: -6.2, ly: 0, lz: 75.2, yaw: Math.PI, role: 'elite' },
      { lx: 6.2, ly: 0, lz: 75.2, yaw: Math.PI, role: 'elite' },
      { lx: -6.0, ly: 0, lz: 67.5, yaw: Math.PI, role: 'knight' },
      { lx: 6.0, ly: 0, lz: 67.5, yaw: Math.PI, role: 'knight' },
      { lx: -36, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: -24, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'soldier' },
      { lx: -17, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 17, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 24, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'soldier' },
      { lx: 36, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: -11.5, ly: gateBastionTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 11.5, ly: gateBastionTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: -70.2, ly: cornerTopY, lz: 70.2, yaw: Math.PI, role: 'archer' },
      { lx: 70.2, ly: cornerTopY, lz: 70.2, yaw: Math.PI, role: 'archer' },
      { lx: -70.2, ly: cornerTopY, lz: -70.2, yaw: 0, role: 'archer' },
      { lx: 70.2, ly: cornerTopY, lz: -70.2, yaw: 0, role: 'archer' },
    ];

    specs.forEach((sp, idx) => {
      const rig = this.createWarriorRig({
        scale: sp.role === 'elite' ? 1.14 : sp.role === 'knight' ? 1.06 : 1.0,
        armorColor:
          sp.role === 'elite'
            ? 0x312e45
            : sp.role === 'knight'
              ? 0x94a3b8
              : sp.role === 'archer'
                ? 0x1e3a2f
                : 0x64748b,
        pantsColor: 0x1e293b,
        skinColor: CITIZEN_SKIN_TONES[idx % CITIZEN_SKIN_TONES.length],
        accentColor: sp.role === 'archer' ? 0xf59e0b : 0xd4a359,
        capeColor: sp.role === 'elite' ? 0x7c2d12 : sp.role === 'knight' ? 0x1e3a8a : undefined,
        weaponKind:
          sp.role === 'elite'
            ? 'halberd'
            : sp.role === 'knight'
              ? 'sword_shield'
              : sp.role === 'archer'
                ? 'bow'
                : 'spear',
        headgear:
          sp.role === 'elite'
            ? 'crest_helm'
            : sp.role === 'knight'
              ? 'plume_helm'
              : sp.role === 'archer'
                ? 'hood'
                : 'steel_helm',
      });
      rig.root.position.set(ccWorldX(sp.lx), sp.ly, ccWorldZ(sp.lz));
      rig.root.rotation.y = sp.yaw;
      this.root.add(rig.root);
      this.garrisonSentries.push({
        rig,
        phase: idx * 0.75,
        baseYaw: sp.yaw,
      });
    });
  }

  public stepGarrisonIdle(elapsed: number): void {
    for (const gs of this.garrisonSentries) {
      this.animateHumanoid(gs.rig, false, 0, elapsed, gs.phase);
      gs.rig.root.rotation.y = gs.baseYaw + Math.sin(elapsed * 0.65 + gs.phase) * 0.16;
    }
  }

  public setConqueredState(conquered: boolean, kingHp: number): void {
    this.king.defeated = conquered || kingHp <= 0;
    this.king.hp = this.king.defeated ? 0 : Math.max(1, Math.min(this.king.maxHp, kingHp));
    this.king.rig.root.visible = !this.king.defeated;
    if (this.king.defeated) {
      this.king.telegraphMesh.visible = false;
      this.king.warningAr = null;
    }
    const mat = conquered ? this.allyBannerMat : this.enemyBannerMat;
    for (const s of this.soldiers) {
      if (s.rig.emblemMesh) {
        s.rig.emblemMesh.material = mat;
      }
      if (conquered) {
        s.state.hp = s.state.maxHp;
        s.rig.root.visible = true;
      }
    }
    for (const gs of this.garrisonSentries) {
      if (gs.rig.emblemMesh) {
        gs.rig.emblemMesh.material = mat;
      }
    }
  }

  private animateHumanoid(
    rig: ArticulatedHumanoidRig,
    moving: boolean,
    swingTimer: number,
    elapsed: number,
    phaseOffset: number,
    bowing = false,
    conversing = false,
  ): void {
    if (bowing) {
      rig.torso.rotation.x = 0.42;
      rig.headGroup.rotation.x = 0.18;
      rig.rightLeg.rotation.x = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightArm.rotation.x = 0.25;
      rig.leftArm.rotation.x = 0.25;
      return;
    }
    rig.torso.rotation.x = 0;
    if (conversing) {
      rig.rightLeg.rotation.x = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightArm.rotation.x = -0.35 + Math.sin(elapsed * 3.4 + phaseOffset) * 0.28;
      rig.leftArm.rotation.x = -0.22 + Math.cos(elapsed * 2.9 + phaseOffset) * 0.18;
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.9 + phaseOffset) * 0.16;
      rig.headGroup.rotation.x = Math.sin(elapsed * 3.1 + phaseOffset) * 0.08;
      return;
    }

    rig.headGroup.rotation.x = 0;
    rig.headGroup.rotation.y = moving ? 0 : Math.sin(elapsed * 1.2 + phaseOffset) * 0.12;

    const walkAmp = moving ? 0.56 : 0.04;
    const walkFreq = moving ? 8.2 : 1.7;
    const wave = Math.sin(elapsed * walkFreq + phaseOffset);
    rig.rightLeg.rotation.x = wave * walkAmp;
    rig.leftLeg.rotation.x = -wave * walkAmp;
    rig.leftArm.rotation.x = wave * walkAmp * 0.7;

    if (swingTimer > 0) {
      rig.rightArm.rotation.x = -1.6 + Math.sin(swingTimer * 14) * 1.1;
    } else {
      rig.rightArm.rotation.x = -wave * walkAmp * 0.7;
    }
    if (rig.auraRing) {
      rig.auraRing.rotation.z = elapsed * 1.4 + phaseOffset;
    }
  }

  private spawnArrow(origin: THREE.Vector3, targetPos: THREE.Vector3, damage: number, fromHostile: boolean): void {
    const mesh = new THREE.Mesh(
      this.arrowGeo,
      fromHostile ? this.arrowMatHostile : this.arrowMatAlly,
    );
    mesh.position.set(origin.x, origin.y + 1.38, origin.z);
    _tmpDelta.subVectors(targetPos, origin);
    _tmpDelta.y = 0;
    if (_tmpDelta.lengthSq() < 0.01) _tmpDelta.set(0, 0, 1);
    _tmpDelta.normalize();
    mesh.lookAt(origin.x + _tmpDelta.x, origin.y + 1.38, origin.z + _tmpDelta.z);
    this.root.add(mesh);
    this.arrows.push({
      mesh,
      pos: mesh.position,
      vel: _tmpDelta.clone().multiplyScalar(22),
      damage,
      fromHostile,
      life: 1.8,
    });
  }

  public applyDamageToKing(amount: number, cb: ActorsStepCallbacks): number {
    if (this.king.defeated) return 0;
    const dmg = Math.max(1, Math.round(amount));
    this.king.hp = Math.max(0, this.king.hp - dmg);
    this.king.engaged = true;
    this.king.hitFlashTimer = 0.16;

    const pct = this.king.hp / this.king.maxHp;
    const nextPhase: 1 | 2 | 3 = pct <= 0.25 ? 3 : pct <= 0.6 ? 2 : 1;
    if (nextPhase !== this.king.phase) {
      this.king.phase = nextPhase;
      cb.onKingPhaseChanged(
        nextPhase,
        nextPhase === 2
          ? 'الملك أوريليوس يدخل المرحلة الثانية · نصل السيادة الذهبي!'
          : 'الملك أوريليوس في هيجانه الملكي الأخير!',
      );
    }

    if (this.king.hp <= 0) {
      this.king.defeated = true;
      this.king.rig.root.visible = false;
      this.king.telegraphMesh.visible = false;
      this.king.warningAr = null;
      cb.onKingDefeated();
    }
    return dmg;
  }

  public applyDamageToSoldier(unitId: string, amount: number): { unit: RoyalSoldierRuntime; dmg: number } | null {
    const s = this.soldiers.find((u) => u.state.id === unitId && u.state.hp > 0);
    if (!s) return null;
    const dmg = Math.max(1, Math.round(amount));
    s.state.hp = Math.max(0, s.state.hp - dmg);
    s.hitFlashTimer = 0.14;
    if (s.state.hp <= 0) {
      s.rig.root.visible = false;
    }
    return { unit: s, dmg };
  }

  public getFormationSlotOffset(
    idx: number,
    total: number,
    formation: CityConquestFormation,
  ): { dx: number; dz: number } {
    if (formation === 'wedge') {
      const row = Math.floor((Math.sqrt(1 + 8 * idx) - 1) / 2);
      const col = idx - (row * (row + 1)) / 2;
      const dx = (col - row * 0.5) * 3.0;
      const dz = row * 2.8;
      return { dx, dz };
    }
    if (formation === 'ring') {
      const ang = (idx / Math.max(1, total)) * Math.PI * 2;
      const r = 6.5 + (idx % 2) * 2.4;
      return { dx: Math.cos(ang) * r, dz: Math.sin(ang) * r };
    }
    if (formation === 'patrol') {
      const ang = idx * 1.4;
      const r = 5 + (idx % 4) * 3.5;
      return { dx: Math.cos(ang) * r, dz: Math.sin(ang) * r };
    }
    const cols = 6;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      dx: (col - (cols - 1) * 0.5) * 3.1,
      dz: (row - 1) * 3.0,
    };
  }

  public step(delta: number, elapsed: number, cb: ActorsStepCallbacks): void {
    const { physics, playerPos, conquered } = cb;

    // 1. Update Sovereign King Boss (pre-conquest only)
    if (!conquered && !this.king.defeated) {
      const k = this.king;
      const distPlayer = Math.hypot(playerPos.x - k.position.x, playerPos.z - k.position.z);
      if (distPlayer <= 34) {
        k.engaged = true;
      }
      if (k.swingTimer > 0) k.swingTimer = Math.max(0, k.swingTimer - delta);
      if (k.hitFlashTimer > 0) k.hitFlashTimer = Math.max(0, k.hitFlashTimer - delta);

      let kingMoving = false;
      if (k.engaged) {
        k.attackCooldown = Math.max(0, k.attackCooldown - delta * (k.phase === 3 ? 1.35 : 1.0));
        k.skillCooldown = Math.max(0, k.skillCooldown - delta * (k.phase >= 2 ? 1.25 : 1.0));

        if (k.telegraphTimer > 0) {
          k.telegraphTimer = Math.max(0, k.telegraphTimer - delta);
          k.telegraphMesh.visible = true;
          k.telegraphMesh.position.set(k.position.x, 0.08, k.position.z);
          k.telegraphMesh.rotation.z = elapsed * 2.4;
          if (k.telegraphTimer <= 0) {
            k.telegraphMesh.visible = false;
            k.warningAr = null;
            k.swingTimer = 0.48;
            if (distPlayer <= 6.2) {
              _tmpDelta.subVectors(playerPos, k.position).setY(0).normalize();
              cb.onPlayerDamaged(k.phase === 3 ? 210 : 145, 'موجة السيف الملكي!', _tmpDelta);
            }
            // Citizens caught in King's royal shockwave take lethal area damage
            this.damageCiviliansNear(k.position, 6.4, 95, cb.onCitizenKilled);
            k.telegraphKind = 'none';
          }
        } else {
          const dx = playerPos.x - k.position.x;
          const dz = playerPos.z - k.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.1) {
            const targetYaw = Math.atan2(dx, dz);
            k.yaw += wrapAngleDiff(targetYaw, k.yaw) * Math.min(1, delta * 9);
            k.rig.root.rotation.y = k.yaw;
          }
          if (dist > 3.2 && dist < 52) {
            const spd = k.phase === 3 ? 7.2 : 5.4;
            k.position.x += (dx / dist) * spd * delta;
            k.position.z += (dz / dist) * spd * delta;
            k.position.x = THREE.MathUtils.clamp(k.position.x, CITY_CONQUEST_BOUNDS.minX + 10, CITY_CONQUEST_BOUNDS.maxX - 10);
            k.position.z = THREE.MathUtils.clamp(k.position.z, 128, CITY_CONQUEST_BOUNDS.maxZ - 12);
            physics.resolveHorizontal(k.position, 0.85, 2.8);
            kingMoving = true;
          } else if (dist <= 3.6 && k.attackCooldown <= 0) {
            k.attackCooldown = 1.55;
            k.swingTimer = 0.36;
            _tmpDelta.set(dx, 0, dz).normalize();
            cb.onPlayerDamaged(k.phase >= 2 ? 120 : 85, 'ضربة سيف الملك أوريليوس', _tmpDelta);
            this.damageCiviliansNear(k.position, 4.0, 65, cb.onCitizenKilled);
          }

          if (k.skillCooldown <= 0 && dist <= 16) {
            k.skillCooldown = k.phase === 3 ? 5.2 : 7.5;
            k.telegraphTimer = 1.25;
            k.telegraphKind = 'royal_slam';
            k.warningAr = 'تحذير: الملك يشحن ضربة السيادة الذهبية!';
          }
        }
      }
      this.animateHumanoid(k.rig, kingMoving, k.swingTimer, elapsed, 0);
    }

    this.stepGarrisonIdle(elapsed);

    // 2. Update Royal Army Units (organized squad patrols & formations)
    const aliveSoldiers = this.soldiers.filter((s) => s.state.hp > 0);
    const totalAlive = aliveSoldiers.length;
    aliveSoldiers.forEach((s, aliveIdx) => {
      if (s.swingTimer > 0) s.swingTimer = Math.max(0, s.swingTimer - delta);
      if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - delta);
      if (s.hitFlashTimer > 0) s.hitFlashTimer = Math.max(0, s.hitFlashTimer - delta);

      let destX = s.position.x;
      let destZ = s.position.z;

      if (!conquered) {
        const distPlayer = Math.hypot(playerPos.x - s.position.x, playerPos.z - s.position.z);
        const hostileSpotShadow = this.stationedShadows.find(
          (sh) => Math.hypot(sh.position.x - s.position.x, sh.position.z - s.position.z) < 18,
        );
        const engageTarget =
          distPlayer < 24 ? playerPos : hostileSpotShadow ? hostileSpotShadow.position : null;

        if (engageTarget) {
          const dx = engageTarget.x - s.position.x;
          const dz = engageTarget.z - s.position.z;
          const d = Math.hypot(dx, dz);
          const stopDist = s.state.role === 'archer' ? 12.5 : 2.3;
          const targetYaw = Math.atan2(dx, dz);
          s.yaw += wrapAngleDiff(targetYaw, s.yaw) * Math.min(1, delta * 9);
          s.rig.root.rotation.y = s.yaw;

          if (d > stopDist) {
            const spd = s.state.role === 'knight' ? 5.2 : 4.2;
            s.position.x += (dx / Math.max(0.01, d)) * spd * delta;
            s.position.z += (dz / Math.max(0.01, d)) * spd * delta;
            s.position.x = THREE.MathUtils.clamp(s.position.x, CITY_CONQUEST_BOUNDS.minX + 8, CITY_CONQUEST_BOUNDS.maxX - 8);
            s.position.z = THREE.MathUtils.clamp(s.position.z, 122, CITY_CONQUEST_BOUNDS.maxZ - 8);
            physics.resolveHorizontal(s.position, 0.45, 1.9);
          } else if (s.attackCooldown <= 0) {
            s.attackCooldown = s.state.role === 'archer' ? 2.2 : 1.7;
            s.swingTimer = 0.32;
            if (engageTarget === playerPos) {
              if (s.state.role === 'archer') {
                this.spawnArrow(s.position, playerPos, 28, true);
              } else {
                _tmpDelta.set(dx, 0, dz).normalize();
                const dmg = s.state.role === 'elite' ? 52 : s.state.role === 'knight' ? 38 : 26;
                cb.onPlayerDamaged(dmg, s.state.nameAr, _tmpDelta);
                this.damageCiviliansNear(s.position, 2.8, 45, cb.onCitizenKilled);
              }
            }
          }
          this.animateHumanoid(s.rig, d > stopDist, s.swingTimer, elapsed, s.patrolPhase);
        } else {
          const st = CITY_CONQUEST_STATIONS[s.state.station] ?? CITY_CONQUEST_STATIONS.plaza;
          const slot = this.getFormationSlotOffset(aliveIdx, totalAlive, 'line');
          destX = ccWorldX(st.x + slot.dx);
          destZ = ccWorldZ(st.z + slot.dz);
          const mdx = destX - s.position.x;
          const mdz = destZ - s.position.z;
          const md = Math.hypot(mdx, mdz);
          if (md > 0.6) {
            s.position.x += (mdx / md) * 3.4 * delta;
            s.position.z += (mdz / md) * 3.4 * delta;
            physics.resolveHorizontal(s.position, 0.45, 1.9);
            const targetYaw = Math.atan2(mdx, mdz);
            s.yaw += wrapAngleDiff(targetYaw, s.yaw) * Math.min(1, delta * 8);
            s.rig.root.rotation.y = s.yaw;
          }
          this.animateHumanoid(s.rig, md > 0.6, s.swingTimer, elapsed, s.patrolPhase);
        }
      } else {
        const order = cb.armyOrder;
        let anchorWorldX = s.position.x;
        let anchorWorldZ = s.position.z;

        if (order === 'follow_player') {
          anchorWorldX = playerPos.x;
          anchorWorldZ = playerPos.z;
        } else if (order === 'charge_target' && cb.customTarget) {
          anchorWorldX = ccWorldX(cb.customTarget.x);
          anchorWorldZ = ccWorldZ(cb.customTarget.z);
        } else if (order === 'guard_palace') {
          anchorWorldX = ccWorldX(CITY_CONQUEST_STATIONS.palace.x);
          anchorWorldZ = ccWorldZ(CITY_CONQUEST_STATIONS.palace.z);
        } else if (order === 'hold_walls') {
          const wallKeys: CityConquestStationId[] = ['north_wall', 'south_wall', 'east_wall', 'west_wall', 'towers'];
          const wk = wallKeys[aliveIdx % wallKeys.length];
          anchorWorldX = ccWorldX(CITY_CONQUEST_STATIONS[wk].x);
          anchorWorldZ = ccWorldZ(CITY_CONQUEST_STATIONS[wk].z);
        } else if (order === 'patrol_streets') {
          const pts = [
            { x: -12, z: 10 },
            { x: 0, z: 38 },
            { x: 14, z: 10 },
            { x: 0, z: -12 },
          ];
          const squadId = Math.floor(aliveIdx / 4);
          const p = pts[(Math.floor(elapsed * 0.14) + squadId) % pts.length];
          anchorWorldX = ccWorldX(p.x);
          anchorWorldZ = ccWorldZ(p.z);
        }

        if (s.state.station === 'attack_mission') {
          anchorWorldX = ccWorldX(s.state.x);
          anchorWorldZ = ccWorldZ(s.state.z);
        }

        const slot = this.getFormationSlotOffset(aliveIdx, totalAlive, cb.armyFormation);
        destX = anchorWorldX + slot.dx;
        destZ = anchorWorldZ + slot.dz;

        const mdx = destX - s.position.x;
        const mdz = destZ - s.position.z;
        const md = Math.hypot(mdx, mdz);
        if (md > 0.75) {
          const spd = order === 'follow_player' || order === 'charge_target' ? 6.2 : 4.0;
          s.position.x += (mdx / md) * spd * delta;
          s.position.z += (mdz / md) * spd * delta;
          physics.resolveHorizontal(s.position, 0.45, 1.9);
          const targetYaw = Math.atan2(mdx, mdz);
          s.yaw += wrapAngleDiff(targetYaw, s.yaw) * Math.min(1, delta * 8);
          s.rig.root.rotation.y = s.yaw;
        }
        this.animateHumanoid(s.rig, md > 0.75, s.swingTimer, elapsed, s.patrolPhase);
      }

      const rel = worldToLocalCc(s.position.x, s.position.z);
      s.state.x = rel.x;
      s.state.z = rel.z;
    });

    // 3. Update SHADOW CITY DEFENSE & COMMAND units
    this.stationedShadows.forEach((sh, idx) => {
      if (sh.swingTimer > 0) sh.swingTimer = Math.max(0, sh.swingTimer - delta);
      if (sh.attackCooldown > 0) sh.attackCooldown = Math.max(0, sh.attackCooldown - delta);

      let hostilePos: THREE.Vector3 | null = null;
      let hostileKind: 'king' | 'soldier' | null = null;
      let hostileUnitId: string | null = null;

      if (!conquered) {
        const nearbySoldier = this.soldiers.find(
          (u) =>
            u.state.hp > 0 &&
            Math.hypot(u.position.x - sh.position.x, u.position.z - sh.position.z) < 22,
        );
        if (nearbySoldier) {
          hostilePos = nearbySoldier.position;
          hostileKind = 'soldier';
          hostileUnitId = nearbySoldier.state.id;
        } else if (
          !this.king.defeated &&
          (sh.assignment.station === 'follow_player' ||
            sh.assignment.station === 'attack_mission' ||
            sh.assignment.station === 'palace' ||
            Math.hypot(this.king.position.x - sh.position.x, this.king.position.z - sh.position.z) < 28)
        ) {
          hostilePos = this.king.position;
          hostileKind = 'king';
        }
      }

      let moving = false;
      if (hostilePos && hostileKind) {
        const dx = hostilePos.x - sh.position.x;
        const dz = hostilePos.z - sh.position.z;
        const dist = Math.hypot(dx, dz);
        const reach = sh.shadow.isBossShadow ? 3.5 : 2.3;
        if (dist > reach) {
          const spd = sh.shadow.isBossShadow ? 8.2 : 6.8;
          sh.position.x += (dx / Math.max(0.01, dist)) * spd * delta;
          sh.position.z += (dz / Math.max(0.01, dist)) * spd * delta;
          physics.resolveHorizontal(sh.position, 0.55, 2.1);
          moving = true;
        } else if (sh.attackCooldown <= 0) {
          sh.attackCooldown = sh.shadow.isBossShadow ? 0.95 : 1.15;
          sh.swingTimer = 0.34;
          const power = Math.max(240, sh.shadow.attackPower * (sh.shadow.isBossShadow ? 22 : 12));
          if (hostileKind === 'king') {
            const applied = this.applyDamageToKing(power, cb);
            if (applied > 0) {
              cb.onFloatingDamage(this.king.position, applied, sh.shadow.nameAr, 'combo');
            }
          } else if (hostileUnitId) {
            const hit = this.applyDamageToSoldier(hostileUnitId, power);
            if (hit) {
              cb.onFloatingDamage(hit.unit.position, hit.dmg, sh.shadow.nameAr, 'normal');
            }
          }
        }
        sh.yaw = Math.atan2(dx, dz);
        sh.rig.root.rotation.y = sh.yaw;
      } else {
        let targetX = ccWorldX(sh.assignment.targetX);
        let targetZ = ccWorldZ(sh.assignment.targetZ);
        if (sh.assignment.station === 'follow_player') {
          const angle = idx * 1.45 + 0.9;
          targetX = playerPos.x + Math.cos(angle) * 3.4;
          targetZ = playerPos.z + Math.sin(angle) * 3.4;
        } else if (sh.assignment.station !== 'attack_mission') {
          const spec = CITY_CONQUEST_STATIONS[sh.assignment.station] ?? CITY_CONQUEST_STATIONS.palace;
          const pts = spec.patrolPoints;
          const p = pts[(Math.floor(elapsed * 0.2 + idx)) % pts.length];
          targetX = ccWorldX(p.x + ((idx % 3) - 1) * 2.2);
          targetZ = ccWorldZ(p.z);
        }

        const dx = targetX - sh.position.x;
        const dz = targetZ - sh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.7) {
          const spd = sh.assignment.station === 'follow_player' ? 7.6 : 4.2;
          sh.position.x += (dx / dist) * spd * delta;
          sh.position.z += (dz / dist) * spd * delta;
          physics.resolveHorizontal(sh.position, 0.5, 2.0);
          sh.yaw = Math.atan2(dx, dz);
          sh.rig.root.rotation.y = sh.yaw;
          moving = true;
        }
      }
      this.animateHumanoid(sh.rig, moving, sh.swingTimer, elapsed, sh.patrolPhase);
    });

    // 4. Update Dynamic Realistic Civilians (strolling, shopping, conversing, returning home, bowing, fleeing, dying in crossfire)
    for (let i = 0; i < this.civilians.length; i++) {
      const c = this.civilians[i];
      if (c.hurtCooldown > 0) c.hurtCooldown = Math.max(0, c.hurtCooldown - delta);

      const dPlayer = Math.hypot(playerPos.x - c.position.x, playerPos.z - c.position.z);
      const battleNear = !conquered && (this.king.engaged || dPlayer < 13);

      if (conquered && dPlayer < 5.0) {
        const targetYaw = Math.atan2(playerPos.x - c.position.x, playerPos.z - c.position.z);
        c.yaw += wrapAngleDiff(targetYaw, c.yaw) * Math.min(1, delta * 9);
        c.rig.root.rotation.y = c.yaw;
        this.animateHumanoid(c.rig, false, 0, elapsed, c.phase, true, false);
        continue;
      }

      if (battleNear) {
        const awayX = c.position.x - playerPos.x;
        const awayZ = c.position.z - playerPos.z;
        const len = Math.max(0.01, Math.hypot(awayX, awayZ));
        c.position.x += (awayX / len) * 4.3 * delta;
        c.position.z += (awayZ / len) * 4.3 * delta;
        c.position.x = THREE.MathUtils.clamp(c.position.x, CITY_CONQUEST_BOUNDS.minX + 12, CITY_CONQUEST_BOUNDS.maxX - 12);
        c.position.z = THREE.MathUtils.clamp(c.position.z, 128, CITY_CONQUEST_BOUNDS.maxZ - 12);
        physics.resolveHorizontal(c.position, 0.38, 1.8);
        c.yaw = Math.atan2(awayX, awayZ);
        c.rig.root.rotation.y = c.yaw;
        this.animateHumanoid(c.rig, true, 0, elapsed, c.phase);
        continue;
      }

      let tx = ccWorldX(c.targetX);
      let tz = ccWorldZ(c.targetZ);
      let isConversing = false;

      if (c.activity === 'conversing' && c.partnerIndex >= 0 && c.partnerIndex < this.civilians.length) {
        const partner = this.civilians[c.partnerIndex];
        const dPartner = Math.hypot(partner.position.x - c.position.x, partner.position.z - c.position.z);
        if (dPartner <= 2.1) {
          isConversing = true;
          const targetYaw = Math.atan2(partner.position.x - c.position.x, partner.position.z - c.position.z);
          c.yaw += wrapAngleDiff(targetYaw, c.yaw) * Math.min(1, delta * 8);
          c.rig.root.rotation.y = c.yaw;
        } else {
          tx = partner.position.x + Math.cos(c.phase) * 1.35;
          tz = partner.position.z + Math.sin(c.phase) * 1.35;
        }
      }

      const dx = tx - c.position.x;
      const dz = tz - c.position.z;
      const d = Math.hypot(dx, dz);

      if (!isConversing && d > 0.55) {
        c.position.x += (dx / d) * c.speed * delta;
        c.position.z += (dz / d) * c.speed * delta;
        physics.resolveHorizontal(c.position, 0.38, 1.8);
        const targetYaw = Math.atan2(dx, dz);
        c.yaw += wrapAngleDiff(targetYaw, c.yaw) * Math.min(1, delta * 8);
        c.rig.root.rotation.y = c.yaw;
        this.animateHumanoid(c.rig, true, 0, elapsed, c.phase);
      } else {
        c.waitTimer -= delta;
        if (c.waitTimer <= 0) {
          this.pickCivilianDestination(c, i);
        }
        this.animateHumanoid(c.rig, false, 0, elapsed, c.phase, false, isConversing);
      }
    }

    // 5. Update Arrow Projectiles (also check crossfire vs citizens)
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= delta;
      a.pos.addScaledVector(a.vel, delta);
      let remove = a.life <= 0;
      if (!remove && a.fromHostile) {
        const dP = Math.hypot(a.pos.x - playerPos.x, a.pos.z - playerPos.z);
        if (dP < 1.15) {
          _tmpTarget.copy(a.vel).setY(0).normalize();
          cb.onPlayerDamaged(a.damage, 'سهم حرس القصر', _tmpTarget);
          remove = true;
        } else {
          for (let ci = this.civilians.length - 1; ci >= 0; ci--) {
            const cit = this.civilians[ci];
            const dC = Math.hypot(a.pos.x - cit.position.x, a.pos.z - cit.position.z);
            if (dC < 0.85) {
              cit.hp -= a.damage * 2.2;
              remove = true;
              if (cit.hp <= 0) {
                this.root.remove(cit.rig.root);
                this.civilians.splice(ci, 1);
                cb.onCitizenKilled?.(cit.nameAr);
              }
              break;
            }
          }
        }
      }
      if (remove) {
        this.root.remove(a.mesh);
        this.arrows.splice(i, 1);
      }
    }
  }

  public findNearestHostileTarget(
    origin: THREE.Vector3,
    maxRange: number,
  ): { kind: 'king' | 'soldier'; id?: string; pos: THREE.Vector3; dist: number } | null {
    let best: { kind: 'king' | 'soldier'; id?: string; pos: THREE.Vector3; dist: number } | null = null;
    if (!this.king.defeated) {
      const d = Math.hypot(this.king.position.x - origin.x, this.king.position.z - origin.z);
      if (d <= maxRange + 1.4) {
        best = { kind: 'king', pos: this.king.position, dist: d };
      }
    }
    for (const s of this.soldiers) {
      if (s.state.hp <= 0) continue;
      const d = Math.hypot(s.position.x - origin.x, s.position.z - origin.z);
      if (d <= maxRange + 0.6 && (!best || d < best.dist)) {
        best = { kind: 'soldier', id: s.state.id, pos: s.position, dist: d };
      }
    }
    return best;
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
