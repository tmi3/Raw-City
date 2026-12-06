import * as THREE from 'three';
import {
  CityConquestArmyOrder,
  CityConquestArmyRole,
  CityConquestArmyUnitState,
  CityConquestFormation,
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

interface CivilianNpcRuntime {
  rig: ArticulatedHumanoidRig;
  position: THREE.Vector3;
  yaw: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  speed: number;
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

const _tmpDelta = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();

export interface ActorsStepCallbacks {
  physics: CollisionWorld;
  playerPos: THREE.Vector3;
  conquered: boolean;
  palaceLevel: 1 | 2 | 3;
  armyFormation: CityConquestFormation;
  armyOrder: CityConquestArmyOrder;
  customTarget: { x: number; z: number } | null;
  onPlayerDamaged: (damage: number, labelAr: string, knockDir: THREE.Vector3) => void;
  onFloatingDamage: (worldPos: THREE.Vector3, dmg: number, labelAr: string, kind: 'normal' | 'combo' | 'special') => void;
  onKingDefeated: () => void;
  onKingPhaseChanged: (phase: 1 | 2 | 3, msgAr: string) => void;
}

export class CityConquestActors {
  public readonly root = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  public king!: KingBossRuntime;
  public readonly soldiers: RoyalSoldierRuntime[] = [];
  public readonly stationedShadows: StationedShadowRuntime[] = [];
  private readonly civilians: CivilianNpcRuntime[] = [];
  private readonly garrisonSentries: GarrisonSentryRuntime[] = [];
  private readonly arrows: ArrowProjectile[] = [];

  private enemyBannerMat!: THREE.MeshStandardMaterial;
  private allyBannerMat!: THREE.MeshStandardMaterial;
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
    this.arrowGeo = this.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6));
    this.arrowGeo.rotateX(Math.PI / 2);
    this.arrowMatHostile = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5 }),
    );
    this.arrowMatAlly = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5 }),
    );

    this.buildKingBoss();
    this.buildCivilians();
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

  private createWarriorRig(opts: {
    scale: number;
    armorColor: number;
    skinColor: number;
    accentColor: number;
    capeColor?: number;
    weaponKind: 'greatsword' | 'sword_shield' | 'halberd' | 'bow' | 'spear' | 'shadow_blade' | 'none';
    headgear: 'crown' | 'plume_helm' | 'hood' | 'crest_helm' | 'steel_helm' | 'shadow_horns' | 'citizen';
    emissiveHex?: number;
    isShadow?: boolean;
  }): ArticulatedHumanoidRig {
    const root = new THREE.Group();
    const s = opts.scale;

    const armorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.armorColor,
        roughness: opts.isShadow ? 0.35 : 0.42,
        metalness: opts.isShadow ? 0.45 : 0.65,
        emissive: opts.emissiveHex ?? 0x000000,
        emissiveIntensity: opts.isShadow ? 0.85 : opts.emissiveHex ? 0.45 : 0,
      }),
    );
    const skinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.skinColor,
        roughness: 0.7,
        emissive: opts.isShadow ? (opts.emissiveHex ?? 0x6d28d9) : 0x000000,
        emissiveIntensity: opts.isShadow ? 0.6 : 0,
      }),
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.accentColor,
        metalness: 0.78,
        roughness: 0.25,
        emissive: opts.isShadow ? opts.accentColor : 0x000000,
        emissiveIntensity: opts.isShadow ? 0.9 : 0,
      }),
    );

    const torso = new THREE.Group();
    torso.position.y = 0.9 * s;
    root.add(torso);

    const chest = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.52 * s, 0.62 * s, 0.3 * s)),
      armorMat,
    );
    chest.position.y = 0.28 * s;
    chest.castShadow = true;
    torso.add(chest);

    const emblem = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.24 * s, 0.24 * s, 0.05 * s)),
      opts.isShadow ? accentMat : this.enemyBannerMat,
    );
    emblem.position.set(0, 0.32 * s, 0.16 * s);
    torso.add(emblem);

    // Head
    const head = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.3 * s, 0.32 * s, 0.3 * s)),
      skinMat,
    );
    head.position.y = 0.77 * s;
    head.castShadow = true;
    torso.add(head);

    if (opts.headgear === 'crown') {
      const crownRing = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.19 * s, 0.17 * s, 0.14 * s, 8)),
        accentMat,
      );
      crownRing.position.y = 0.98 * s;
      torso.add(crownRing);
    } else if (opts.headgear === 'plume_helm' || opts.headgear === 'crest_helm') {
      const helm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.34 * s, 0.34 * s, 0.34 * s)),
        armorMat,
      );
      helm.position.y = 0.78 * s;
      torso.add(helm);
      const crest = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.08 * s, 0.2 * s, 0.34 * s)),
        accentMat,
      );
      crest.position.y = 1.02 * s;
      torso.add(crest);
    } else if (opts.headgear === 'hood') {
      const hood = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.26 * s, 0.35 * s, 6)),
        armorMat,
      );
      hood.position.y = 0.94 * s;
      torso.add(hood);
    } else if (opts.headgear === 'steel_helm') {
      const cap = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.18 * s, 0.2 * s, 0.18 * s, 8)),
        armorMat,
      );
      cap.position.y = 0.92 * s;
      torso.add(cap);
    } else if (opts.headgear === 'shadow_horns') {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(0.06 * s, 0.32 * s, 5)),
          accentMat,
        );
        horn.position.set(sx * 0.14 * s, 1.02 * s, 0);
        horn.rotation.z = -sx * 0.32;
        torso.add(horn);
      }
    }

    if (opts.capeColor !== undefined) {
      const capeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: opts.capeColor,
          roughness: 0.75,
          side: THREE.DoubleSide,
          emissive: opts.isShadow ? opts.capeColor : 0x000000,
          emissiveIntensity: opts.isShadow ? 0.35 : 0,
        }),
      );
      const cape = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.54 * s, 0.92 * s, 0.05 * s)),
        capeMat,
      );
      cape.position.set(0, 0.12 * s, -0.2 * s);
      cape.rotation.x = 0.12;
      torso.add(cape);
    }

    // Arms
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.34 * s, 0.52 * s, 0);
    torso.add(rightArm);
    const rArmMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.16 * s, 0.56 * s, 0.16 * s)),
      armorMat,
    );
    rArmMesh.position.y = -0.24 * s;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.34 * s, 0.52 * s, 0);
    torso.add(leftArm);
    const lArmMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.16 * s, 0.56 * s, 0.16 * s)),
      armorMat,
    );
    lArmMesh.position.y = -0.24 * s;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);

    // Weapons
    if (opts.weaponKind === 'greatsword' || opts.weaponKind === 'shadow_blade') {
      const blade = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.11 * s, 1.25 * s, 0.04 * s)),
        accentMat,
      );
      blade.position.set(0, -0.45 * s, 0.55 * s);
      blade.rotation.x = Math.PI * 0.42;
      rightArm.add(blade);
    } else if (opts.weaponKind === 'sword_shield') {
      const blade = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.08 * s, 0.85 * s, 0.04 * s)),
        accentMat,
      );
      blade.position.set(0, -0.42 * s, 0.36 * s);
      blade.rotation.x = Math.PI * 0.42;
      rightArm.add(blade);

      const shield = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.08 * s, 0.58 * s, 0.42 * s)),
        accentMat,
      );
      shield.position.set(0.12 * s, -0.35 * s, 0.1 * s);
      leftArm.add(shield);
    } else if (opts.weaponKind === 'halberd' || opts.weaponKind === 'spear') {
      const shaft = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 1.75 * s, 6)),
        accentMat,
      );
      shaft.position.set(0, -0.2 * s, 0.32 * s);
      shaft.rotation.x = Math.PI * 0.25;
      rightArm.add(shaft);
    } else if (opts.weaponKind === 'bow') {
      const bow = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.42 * s, 0.03 * s, 6, 12, Math.PI)),
        accentMat,
      );
      bow.position.set(0, -0.35 * s, 0.22 * s);
      bow.rotation.y = Math.PI / 2;
      leftArm.add(bow);
    }

    // Legs (grounded y = 0)
    const rightLeg = new THREE.Group();
    rightLeg.position.set(-0.14 * s, 0.9 * s, 0);
    root.add(rightLeg);
    const rLegMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.18 * s, 0.88 * s, 0.18 * s)),
      armorMat,
    );
    rLegMesh.position.y = -0.44 * s;
    rLegMesh.castShadow = true;
    rightLeg.add(rLegMesh);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(0.14 * s, 0.9 * s, 0);
    root.add(leftLeg);
    const lLegMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.18 * s, 0.88 * s, 0.18 * s)),
      armorMat,
    );
    lLegMesh.position.y = -0.44 * s;
    lLegMesh.castShadow = true;
    leftLeg.add(lLegMesh);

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
      auraRing = new THREE.Mesh(
        this.trackGeo(new THREE.RingGeometry(0.55 * s, 0.82 * s, 20)),
        auraMat,
      );
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.05;
      root.add(auraRing);
    }

    return { root, torso, rightArm, leftArm, rightLeg, leftLeg, emblemMesh: emblem, auraRing };
  }

  private buildKingBoss(): void {
    const rig = this.createWarriorRig({
      scale: 1.48,
      armorColor: 0x3f2e1e,
      skinColor: 0xe6be9e,
      accentColor: 0xfbbf24,
      capeColor: 0x991b1b,
      weaponKind: 'greatsword',
      headgear: 'crown',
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
          accent: number;
          cape?: number;
          weapon: 'sword_shield' | 'halberd' | 'bow' | 'spear';
          head: 'plume_helm' | 'hood' | 'crest_helm' | 'steel_helm';
        }
      > = {
        elite: {
          scale: 1.15,
          armor: 0x312e45,
          accent: 0xfbbf24,
          cape: 0x7c2d12,
          weapon: 'halberd',
          head: 'crest_helm',
        },
        knight: {
          scale: 1.04,
          armor: 0x94a3b8,
          accent: 0xd4a359,
          cape: 0x1e3a8a,
          weapon: 'sword_shield',
          head: 'plume_helm',
        },
        archer: {
          scale: 0.96,
          armor: 0x1e3a2f,
          accent: 0xb45309,
          weapon: 'bow',
          head: 'hood',
        },
        soldier: {
          scale: 0.98,
          armor: 0x64748b,
          accent: 0xcbd5e1,
          weapon: 'spear',
          head: 'steel_helm',
        },
      };
      const c = cfg[u.role];
      const rig = this.createWarriorRig({
        scale: c.scale,
        armorColor: c.armor,
        skinColor: 0xe6be9e,
        accentColor: c.accent,
        capeColor: c.cape,
        weaponKind: c.weapon,
        headgear: c.head,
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
        scale: isBoss ? 1.55 : 1.05,
        armorColor: isBoss ? 0x160a2c : 0x111827,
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

  private buildCivilians(): void {
    const citizenSpots: Array<[number, number, number]> = [
      [-14, 18, 0x3b82f6],
      [14, 18, 0xd97706],
      [-22, 6, 0x059669],
      [22, 6, 0x9333ea],
      [-42, 42, 0xb45309],
      [42, 42, 0x0284c7],
      [-20, 42, 0xe11d48],
      [20, 42, 0x65a30d],
      [-12, -8, 0xca8a04],
      [12, -8, 0x4f46e5],
    ];
    citizenSpots.forEach(([lx, lz, tunicColor], i) => {
      const rig = this.createWarriorRig({
        scale: 0.92,
        armorColor: tunicColor,
        skinColor: 0xe6be9e,
        accentColor: 0xf5f0e8,
        weaponKind: 'none',
        headgear: 'citizen',
      });
      if (rig.emblemMesh) rig.emblemMesh.visible = false;
      rig.root.position.set(ccWorldX(lx), 0, ccWorldZ(lz));
      this.root.add(rig.root);
      this.civilians.push({
        rig,
        position: rig.root.position,
        yaw: i * 0.7,
        homeX: lx,
        homeZ: lz,
        targetX: lx,
        targetZ: lz,
        waitTimer: 1 + (i % 3),
        speed: 2.0 + (i % 2) * 0.4,
      });
    });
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
      // Main Gate Exterior Entrance Guards flanking the highway approach
      { lx: -6.2, ly: 0, lz: 75.2, yaw: Math.PI, role: 'elite' },
      { lx: 6.2, ly: 0, lz: 75.2, yaw: Math.PI, role: 'elite' },
      // Main Gate Interior Entrance Guards flanking right inside the archway
      { lx: -6.0, ly: 0, lz: 67.5, yaw: Math.PI, role: 'knight' },
      { lx: 6.0, ly: 0, lz: 67.5, yaw: Math.PI, role: 'knight' },
      // Front Wall Battlement Guards & Archers overlooking RAW CITY highway
      { lx: -36, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: -24, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'soldier' },
      { lx: -17, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 17, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 24, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'soldier' },
      { lx: 36, ly: wallTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      // Twin Main Gate Bastion Tower Captains standing visibly on top
      { lx: -11.5, ly: gateBastionTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      { lx: 11.5, ly: gateBastionTopY, lz: 72, yaw: Math.PI, role: 'archer' },
      // 4 Grand Corner Watchtower Sentinels (positioned clear of central roof turret)
      { lx: -70.2, ly: cornerTopY, lz: 70.2, yaw: Math.PI, role: 'archer' },
      { lx: 70.2, ly: cornerTopY, lz: 70.2, yaw: Math.PI, role: 'archer' },
      { lx: -70.2, ly: cornerTopY, lz: -70.2, yaw: 0, role: 'archer' },
      { lx: 70.2, ly: cornerTopY, lz: -70.2, yaw: 0, role: 'archer' },
    ];

    specs.forEach((sp, idx) => {
      const rig = this.createWarriorRig({
        scale: sp.role === 'elite' ? 1.18 : sp.role === 'knight' ? 1.08 : 1.0,
        armorColor:
          sp.role === 'elite'
            ? 0x312e45
            : sp.role === 'knight'
              ? 0x94a3b8
              : sp.role === 'archer'
                ? 0x1e3a2f
                : 0x64748b,
        skinColor: 0xe6be9e,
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
  ): void {
    if (bowing) {
      rig.torso.rotation.x = 0.42;
      rig.rightLeg.rotation.x = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightArm.rotation.x = 0.25;
      rig.leftArm.rotation.x = 0.25;
      return;
    }
    rig.torso.rotation.x = 0;
    const walkAmp = moving ? 0.55 : 0.04;
    const walkFreq = moving ? 8.5 : 1.8;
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
    mesh.position.set(origin.x, origin.y + 1.4, origin.z);
    _tmpDelta.subVectors(targetPos, origin);
    _tmpDelta.y = 0;
    if (_tmpDelta.lengthSq() < 0.01) _tmpDelta.set(0, 0, 1);
    _tmpDelta.normalize();
    mesh.lookAt(origin.x + _tmpDelta.x, origin.y + 1.4, origin.z + _tmpDelta.z);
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
    // line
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

        // Telegraph execution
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
            k.telegraphKind = 'none';
          }
        } else {
          // Move toward player or fight
          const dx = playerPos.x - k.position.x;
          const dz = playerPos.z - k.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.1) {
            k.yaw = Math.atan2(dx, dz);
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

    // 2. Update Royal Army Units
    const aliveSoldiers = this.soldiers.filter((s) => s.state.hp > 0);
    const totalAlive = aliveSoldiers.length;
    aliveSoldiers.forEach((s, aliveIdx) => {
      if (s.swingTimer > 0) s.swingTimer = Math.max(0, s.swingTimer - delta);
      if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - delta);
      if (s.hitFlashTimer > 0) s.hitFlashTimer = Math.max(0, s.hitFlashTimer - delta);

      let destX = s.position.x;
      let destZ = s.position.z;

      if (!conquered) {
        // Hostile defense of King & City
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
          if (d > stopDist) {
            const spd = s.state.role === 'knight' ? 5.2 : 4.2;
            s.position.x += (dx / Math.max(0.01, d)) * spd * delta;
            s.position.z += (dz / Math.max(0.01, d)) * spd * delta;
            s.position.x = THREE.MathUtils.clamp(s.position.x, CITY_CONQUEST_BOUNDS.minX + 8, CITY_CONQUEST_BOUNDS.maxX - 8);
            s.position.z = THREE.MathUtils.clamp(s.position.z, 122, CITY_CONQUEST_BOUNDS.maxZ - 8);
            physics.resolveHorizontal(s.position, 0.45, 1.9);
            s.yaw = Math.atan2(dx, dz);
          } else {
            s.yaw = Math.atan2(dx, dz);
            if (s.attackCooldown <= 0) {
              s.attackCooldown = s.state.role === 'archer' ? 2.2 : 1.7;
              s.swingTimer = 0.32;
              if (engageTarget === playerPos) {
                if (s.state.role === 'archer') {
                  this.spawnArrow(s.position, playerPos, 28, true);
                } else {
                  _tmpDelta.set(dx, 0, dz).normalize();
                  const dmg = s.state.role === 'elite' ? 52 : s.state.role === 'knight' ? 38 : 26;
                  cb.onPlayerDamaged(dmg, s.state.nameAr, _tmpDelta);
                }
              }
            }
          }
          s.rig.root.rotation.y = s.yaw;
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
            s.yaw = Math.atan2(mdx, mdz);
            s.rig.root.rotation.y = s.yaw;
          }
          this.animateHumanoid(s.rig, md > 0.6, s.swingTimer, elapsed, s.patrolPhase);
        }
      } else {
        // Post-conquest: Obey Player Formations, Orders & Station assignments!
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
          const pts = CITY_CONQUEST_STATIONS.plaza.patrolPoints;
          const p = pts[(Math.floor(elapsed * 0.12) + aliveIdx) % pts.length];
          anchorWorldX = ccWorldX(p.x);
          anchorWorldZ = ccWorldZ(p.z);
        }

        // Individual unit station override if user manually reassigned this unit on map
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
          const spd = order === 'follow_player' || order === 'charge_target' ? 6.2 : 4.1;
          s.position.x += (mdx / md) * spd * delta;
          s.position.z += (mdz / md) * spd * delta;
          physics.resolveHorizontal(s.position, 0.45, 1.9);
          s.yaw = Math.atan2(mdx, mdz);
          s.rig.root.rotation.y = s.yaw;
        }
        this.animateHumanoid(s.rig, md > 0.75, s.swingTimer, elapsed, s.patrolPhase);
      }

      // Sync saved relative coords under 180° orientation
      const rel = worldToLocalCc(s.position.x, s.position.z);
      s.state.x = rel.x;
      s.state.z = rel.z;
    });

    // 3. Update SHADOW CITY DEFENSE & COMMAND units (including Boss Shadows!)
    this.stationedShadows.forEach((sh, idx) => {
      if (sh.swingTimer > 0) sh.swingTimer = Math.max(0, sh.swingTimer - delta);
      if (sh.attackCooldown > 0) sh.attackCooldown = Math.max(0, sh.attackCooldown - delta);

      // Find hostile target if pre-conquest battle is active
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
        // Patrol or escort station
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

    // 4. Update Civilians (flee battle, bow to New King post-conquest)
    for (const c of this.civilians) {
      const dPlayer = Math.hypot(playerPos.x - c.position.x, playerPos.z - c.position.z);
      const battleNear = !conquered && (this.king.engaged || dPlayer < 12);
      if (conquered && dPlayer < 5.5) {
        c.yaw = Math.atan2(playerPos.x - c.position.x, playerPos.z - c.position.z);
        c.rig.root.rotation.y = c.yaw;
        this.animateHumanoid(c.rig, false, 0, elapsed, c.homeX, true);
        continue;
      }

      if (battleNear) {
        const awayX = c.position.x - playerPos.x;
        const awayZ = c.position.z - playerPos.z;
        const len = Math.max(0.01, Math.hypot(awayX, awayZ));
        c.position.x += (awayX / len) * 4.2 * delta;
        c.position.z += (awayZ / len) * 4.2 * delta;
        physics.resolveHorizontal(c.position, 0.4, 1.8);
        c.yaw = Math.atan2(awayX, awayZ);
        c.rig.root.rotation.y = c.yaw;
        this.animateHumanoid(c.rig, true, 0, elapsed, c.homeX);
      } else {
        c.waitTimer -= delta;
        if (c.waitTimer <= 0) {
          c.waitTimer = 3.5 + Math.random() * 4.0;
          c.targetX = c.homeX + (Math.random() - 0.5) * 14;
          c.targetZ = c.homeZ + (Math.random() - 0.5) * 14;
        }
        const tx = ccWorldX(c.targetX);
        const tz = ccWorldZ(c.targetZ);
        const dx = tx - c.position.x;
        const dz = tz - c.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.5) {
          c.position.x += (dx / d) * c.speed * delta;
          c.position.z += (dz / d) * c.speed * delta;
          physics.resolveHorizontal(c.position, 0.4, 1.8);
          c.yaw = Math.atan2(dx, dz);
          c.rig.root.rotation.y = c.yaw;
        }
        this.animateHumanoid(c.rig, d > 0.5, 0, elapsed, c.homeX);
      }
    }

    // 5. Update Arrow Projectiles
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
