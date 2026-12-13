import * as THREE from 'three';
import type {
  ActivePromptInfo,
  CitadelFloorConfig,
  CitadelFloorMobHud,
  CitadelHudSnapshot,
  CitadelSaveState,
  CitadelSecretRewardSpec,
  NpcHealthBarSnapshot,
  ShadowRank,
} from '../types/game';
import {
  CITADEL_CENTER,
  CITADEL_CHAMBER_BOUNDS,
  CITADEL_ENTRANCE_POS,
  CITADEL_FOOTPRINT,
  CITADEL_IMPLEMENTED_FLOORS,
  CITADEL_LOBBY_ELEVATOR_POS,
  CITADEL_MIN_PLAYER_RANK,
  CITADEL_TOTAL_FLOORS,
  createInitialCitadelSaveState,
  getCitadelFloorConfig,
  getCitadelFloorElevation,
  getCitadelFloorElevatorPoint,
  normalizeCitadelSaveState,
} from './citadelData';
import type { CollisionWorld } from './physics';
import type { CombatVfxSystem } from './combatVfx';
import type { ShadowSystem } from './shadows';
import { createEnemyVisualRig, type EnemyVisualRig } from './npcs';
import type { ProceduralTextureSet } from './textures';

interface CitadelLiveMob {
  id: string;
  killInstanceKey: string;
  nameAr: string;
  nameEn: string;
  rank: ShadowRank;
  isBoss: boolean;
  sourceEnemyId: string;
  hp: number;
  maxHp: number;
  rawDamage: number;
  speed: number;
  accentHex: number;
  pos: THREE.Vector3;
  yaw: number;
  attackCooldown: number;
  hitFlashTimer: number;
  walkPhase: number;
  alive: boolean;
  defeatTimer: number;
  remnantSpawned: boolean;
  rig: EnemyVisualRig;
  hpBarScale: number;
}

export interface CitadelDropCallbacks {
  onKillRewards: (payload: {
    floor: number;
    isBoss: boolean;
    coins: number;
    xp: number;
    droppedSwordId: string | null;
    isSssSwordDrop: boolean;
    mobNameAr: string;
    rank: ShadowRank;
  }) => void;
  onSecretClaimed: (floor: number, secret: CitadelSecretRewardSpec) => void;
  onFloorCleared: (payload: {
    floor: number;
    isBossFloor: boolean;
    unlockedFloor: number;
    checkpointFloor: number;
  }) => void;
  onDamagePlayer: (rawDamage: number, attackerNameAr: string, accentHex: number) => void;
  onAutoSave: () => void;
}

export class CitadelSystem {
  public readonly root = new THREE.Group();
  private readonly exteriorGroup = new THREE.Group();
  private readonly floorChamberGroup = new THREE.Group();
  private readonly mobsGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly chamberGeos: THREE.BufferGeometry[] = [];
  private readonly chamberMats: THREE.Material[] = [];

  private rankGateBarrierMesh!: THREE.Mesh;
  private rankGateBarrierMat!: THREE.MeshBasicMaterial;
  private lobbyElevatorRing!: THREE.Mesh;
  private floorElevatorRing: THREE.Mesh | null = null;
  private summitBeaconRing!: THREE.Mesh;
  private barrierColliderActive = false;
  private lastKnownRankUnlocked: boolean | null = null;

  private secretVisualGroup: THREE.Group | null = null;
  private secretChestLid: THREE.Mesh | null = null;
  private secretWallMesh: THREE.Mesh | null = null;
  private secretPuzzleOrb: THREE.Mesh | null = null;
  private secretWallHp = 0;
  private secretWallMaxHp = 3;
  private secretWallBroken = false;

  private state: CitadelSaveState = createInitialCitadelSaveState();
  private liveMobs: CitadelLiveMob[] = [];
  private activeFloorConfig: CitadelFloorConfig | null = null;
  private activeFloorClearedThisRun = false;
  private floorRunSeq = 1;
  private bannerTextAr: string | null = null;
  private bannerTimer = 0;

  private readonly textures?: ProceduralTextureSet;

  private readonly _tmpVec = new THREE.Vector3();
  private readonly _projVec = new THREE.Vector3();

  constructor(physics: CollisionWorld, textures?: ProceduralTextureSet) {
    this.textures = textures;
    this.root.name = 'hundred-floor-citadel-root';
    this.root.add(this.exteriorGroup);
    this.root.add(this.floorChamberGroup);
    this.root.add(this.mobsGroup);

    this.buildMonumentExterior(physics);
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private regChamberGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.chamberGeos.push(g);
    return g;
  }

  private regChamberMat<T extends THREE.Material>(m: T): T {
    this.chamberMats.push(m);
    return m;
  }

  private buildMonumentExterior(physics: CollisionWorld): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;

    const stoneDarkMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x171a24,
        roughness: 0.78,
        metalness: 0.25,
      }),
    );
    const basaltMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x242836,
        roughness: 0.72,
        metalness: 0.3,
      }),
    );
    const goldTrimMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4a437,
        emissive: 0x5c3c08,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.82,
      }),
    );
    const violetRuneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.9,
        roughness: 0.28,
        metalness: 0.35,
      }),
    );
    const marbleFloorMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1f2433,
        roughness: 0.48,
        metalness: 0.28,
      }),
    );

    // 1. Paved Royal Causeway connecting South Royal Highway (x = -23) to Citadel East Portal (x = -53.5)
    const causewayLen = 33;
    const causewayCenterX = -38.5;
    const causewayMesh = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(causewayLen, 0.24, 9.2)),
      basaltMat,
    );
    causewayMesh.position.set(causewayCenterX, 0.08, cz);
    causewayMesh.receiveShadow = true;
    this.exteriorGroup.add(causewayMesh);
    physics.addCenteredBox(causewayCenterX, 0.08, cz, causewayLen, 0.24, 9.2, 'platform', 'stone', 'citadel-shell');

    // Causeway side curbs + lanterns
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(causewayLen - 2, 0.48, 0.45)),
        stoneDarkMat,
      );
      rail.position.set(causewayCenterX, 0.32, cz + side * 4.4);
      this.exteriorGroup.add(rail);

      for (let lx = -26; lx >= -50; lx -= 8) {
        const post = new THREE.Mesh(
          this.regGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.5, 8)),
          stoneDarkMat,
        );
        post.position.set(lx, 1.35, cz + side * 4.4);
        const orb = new THREE.Mesh(
          this.regGeo(new THREE.OctahedronGeometry(0.24, 0)),
          violetRuneMat,
        );
        orb.position.set(lx, 2.8, cz + side * 4.4);
        this.exteriorGroup.add(post, orb);
      }
    }

    // 2. Main Ground Lobby Plinth (x: -90..-54, z: 76..108)
    const lobbyFloor = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(36, 0.5, 32)),
      marbleFloorMat,
    );
    lobbyFloor.position.set(cx, 0.0, cz);
    lobbyFloor.receiveShadow = true;
    this.exteriorGroup.add(lobbyFloor);
    physics.addCenteredBox(cx, 0.0, cz, 36, 0.5, 32, 'platform', 'stone', 'citadel-shell');

    // Outer Curtain Walls (West, North, South + Split East Wall leaving wide gate archway z = 88..96)
    const wallHeight = 14;
    const addBastionWall = (x: number, z: number, w: number, d: number, h = wallHeight) => {
      const m = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(w, h, d)), stoneDarkMat);
      m.position.set(x, h * 0.5, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.exteriorGroup.add(m);
      physics.addCenteredBox(x, h * 0.5, z, w, h, d, 'solid', 'stone', 'citadel-shell');
    };

    // West, North, South curtain walls
    addBastionWall(cx - 17.5, cz, 2.2, 32);
    addBastionWall(cx, cz - 15.5, 36, 2.2);
    addBastionWall(cx, cz + 15.5, 36, 2.2);
    // East flanking walls leaving z: 88..96 open portal
    addBastionWall(cx + 17.5, cz - 10.2, 2.2, 11.6);
    addBastionWall(cx + 17.5, cz + 10.2, 2.2, 11.6);

    // East Gate Grand Portal Arch & Twin Gate Towers
    const archHeader = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(3.2, 6.2, 10.2)),
      basaltMat,
    );
    archHeader.position.set(cx + 17.5, 11.4, cz);
    archHeader.castShadow = true;
    this.exteriorGroup.add(archHeader);

    const archGoldBanner = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(3.45, 0.75, 9.6)),
      goldTrimMat,
    );
    archGoldBanner.position.set(cx + 17.5, 8.6, cz);
    this.exteriorGroup.add(archGoldBanner);

    for (const side of [-1, 1]) {
      const gateTower = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(2.1, 2.5, 22, 8)),
        basaltMat,
      );
      gateTower.position.set(cx + 18.2, 11, cz + side * 5.2);
      gateTower.castShadow = true;
      const cap = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(2.5, 5.2, 8)),
        goldTrimMat,
      );
      cap.position.set(cx + 18.2, 24.4, cz + side * 5.2);
      const rune = new THREE.Mesh(
        this.regGeo(new THREE.TorusGeometry(1.7, 0.14, 8, 24)),
        violetRuneMat,
      );
      rune.rotation.x = Math.PI / 2;
      rune.position.set(cx + 18.2, 17, cz + side * 5.2);
      this.exteriorGroup.add(gateTower, cap, rune);
    }

    // 3. 10-Bracket Rising 100-Floor Tower Superstructure (skyward visual silhouette above y = 14m)
    // Visually rises cleanly above KIRO CITY without blocking the Ground Lobby interior
    const tierRadii = [16.5, 15.2, 14.0, 12.8, 11.6, 10.4, 9.2, 8.0, 6.8, 5.5];
    let curY = 14.5;
    for (let t = 0; t < tierRadii.length; t++) {
      const r = tierRadii[t];
      const h = 29;
      // Open-center ring crown + 4 corner buttresses per 10-floor tier so interior vertical shaft stays clean!
      const ringBand = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(r * 2.15, 2.2, r * 1.9)),
        t % 2 === 0 ? basaltMat : stoneDarkMat,
      );
      ringBand.position.set(cx, curY + h - 1.5, cz);
      this.exteriorGroup.add(ringBand);

      const trimBand = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(r * 2.2, 0.45, r * 1.94)),
        t % 2 === 0 ? violetRuneMat : goldTrimMat,
      );
      trimBand.position.set(cx, curY + h - 3.0, cz);
      this.exteriorGroup.add(trimBand);

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pillar = new THREE.Mesh(
            this.regGeo(new THREE.BoxGeometry(2.6, h, 2.6)),
            stoneDarkMat,
          );
          pillar.position.set(cx + sx * (r * 0.96), curY + h * 0.5, cz + sz * (r * 0.84));
          this.exteriorGroup.add(pillar);
        }
      }
      curY += h;
    }

    // Citadel Summit Spire & Sky Beacon
    const summitCrown = new THREE.Mesh(
      this.regGeo(new THREE.ConeGeometry(6.8, 22, 8)),
      basaltMat,
    );
    summitCrown.position.set(cx, curY + 11, cz);
    this.summitBeaconRing = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(7.2, 0.35, 10, 32)),
      violetRuneMat,
    );
    this.summitBeaconRing.rotation.x = Math.PI / 2;
    this.summitBeaconRing.position.set(cx, curY + 4, cz);
    this.exteriorGroup.add(summitCrown, this.summitBeaconRing);

    // 4. Rank K+ Barrier Gate across East Foyer (x = -63.8)
    this.rankGateBarrierMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    this.rankGateBarrierMesh = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(16, 8.2)),
      this.rankGateBarrierMat,
    );
    this.rankGateBarrierMesh.rotation.y = Math.PI / 2;
    this.rankGateBarrierMesh.position.set(cx + 8.2, 4.3, cz);
    this.exteriorGroup.add(this.rankGateBarrierMesh);

    // 5. Central Elevator Capsule inside Ground Lobby (-72, 0.25, 92)
    const elevPedestal = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(3.2, 3.6, 0.35, 24)),
      basaltMat,
    );
    elevPedestal.position.set(cx, 0.32, cz);
    this.lobbyElevatorRing = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(2.8, 0.14, 8, 32)),
      goldTrimMat,
    );
    this.lobbyElevatorRing.rotation.x = Math.PI / 2;
    this.lobbyElevatorRing.position.set(cx, 0.56, cz);

    const elevBeamMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    const elevBeam = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(2.35, 2.35, 13.5, 24, 1, true)),
      elevBeamMat,
    );
    elevBeam.position.set(cx, 7.1, cz);

    const elevConsole = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.95, 1.45, 0.65)),
      stoneDarkMat,
    );
    elevConsole.position.set(cx + 2.9, 1.0, cz);
    const elevCrystal = new THREE.Mesh(
      this.regGeo(new THREE.OctahedronGeometry(0.32, 0)),
      violetRuneMat,
    );
    elevCrystal.position.set(cx + 2.9, 2.05, cz);

    this.exteriorGroup.add(elevPedestal, this.lobbyElevatorRing, elevBeam, elevConsole, elevCrystal);
  }

  public syncRankGateLock(entryUnlocked: boolean, physics: CollisionWorld): void {
    if (this.lastKnownRankUnlocked === entryUnlocked) return;
    this.lastKnownRankUnlocked = entryUnlocked;

    if (entryUnlocked) {
      this.rankGateBarrierMesh.visible = false;
      if (this.barrierColliderActive) {
        physics.removeBoxesByTag('citadel-rank-barrier');
        this.barrierColliderActive = false;
      }
    } else {
      this.rankGateBarrierMesh.visible = true;
      this.rankGateBarrierMat.color.setHex(0xef4444);
      this.rankGateBarrierMat.opacity = 0.42;
      if (!this.barrierColliderActive) {
        physics.addCenteredBox(
          CITADEL_CENTER.x + 8.2,
          4.2,
          CITADEL_CENTER.z,
          0.9,
          8.4,
          16.5,
          'solid',
          'stone',
          'citadel-rank-barrier',
        );
        this.barrierColliderActive = true;
      }
    }
  }

  public isInsideUpperFloor(): boolean {
    return this.state.currentFloor > 0 && this.activeFloorConfig !== null;
  }

  public isInsideCitadelGroundOrTower(playerPos: THREE.Vector3): boolean {
    if (this.state.currentFloor > 0) return true;
    return (
      playerPos.x >= CITADEL_FOOTPRINT.minX &&
      playerPos.x <= CITADEL_FOOTPRINT.maxX &&
      playerPos.z >= CITADEL_FOOTPRINT.minZ &&
      playerPos.z <= CITADEL_FOOTPRINT.maxZ
    );
  }

  public getCurrentFloor(): number {
    return this.state.currentFloor;
  }

  public getCheckpointFloor(): number {
    return this.state.checkpointFloor;
  }

  public getHighestUnlockedFloor(): number {
    return this.state.highestUnlockedFloor;
  }

  public getSaveState(): CitadelSaveState {
    return {
      highestUnlockedFloor: this.state.highestUnlockedFloor,
      clearedFloors: [...this.state.clearedFloors],
      checkpointFloor: this.state.checkpointFloor,
      defeatedBossFloors: [...this.state.defeatedBossFloors],
      claimedSecretFloors: [...this.state.claimedSecretFloors],
      currentFloor: this.state.currentFloor,
      totalCitadelKills: this.state.totalCitadelKills,
      sssSwordDropCount: this.state.sssSwordDropCount,
    };
  }

  public loadState(
    raw: Partial<CitadelSaveState> | null | undefined,
    physics: CollisionWorld,
    shadows: ShadowSystem,
  ): void {
    this.exitFloorToLobby(physics, shadows, false);
    this.state = normalizeCitadelSaveState(raw);
    this.bannerTextAr = null;
    this.bannerTimer = 0;
  }

  private clearActiveChamber(physics: CollisionWorld, shadows: ShadowSystem): void {
    for (const mob of this.liveMobs) {
      this.mobsGroup.remove(mob.rig.root);
      mob.rig.dispose();
    }
    this.liveMobs = [];
    this.activeFloorConfig = null;
    this.activeFloorClearedThisRun = false;

    while (this.floorChamberGroup.children.length > 0) {
      this.floorChamberGroup.remove(this.floorChamberGroup.children[0]);
    }
    for (const g of this.chamberGeos) g.dispose();
    for (const m of this.chamberMats) m.dispose();
    this.chamberGeos.length = 0;
    this.chamberMats.length = 0;

    this.secretVisualGroup = null;
    this.secretChestLid = null;
    this.secretWallMesh = null;
    this.secretPuzzleOrb = null;
    this.floorElevatorRing = null;

    physics.removeBoxesByTag('citadel-active-floor');
    physics.removeBoxesByTag('citadel-secret-wall');
    shadows.clearCitadelRemnants();
  }

  public exitFloorToLobby(
    physics: CollisionWorld,
    shadows: ShadowSystem,
    setLobbyFloor = true,
  ): void {
    this.clearActiveChamber(physics, shadows);
    this.state.currentFloor = setLobbyFloor ? 0 : 0;
  }

  public enterFloor(
    floor: number,
    physics: CollisionWorld,
    shadows: ShadowSystem,
  ): boolean {
    if (floor <= 0) {
      this.exitFloorToLobby(physics, shadows, true);
      return true;
    }
    const cfg = getCitadelFloorConfig(floor);
    if (!cfg) return false;
    if (floor > this.state.highestUnlockedFloor) return false;

    this.clearActiveChamber(physics, shadows);
    this.state.currentFloor = floor;
    this.activeFloorConfig = cfg;
    this.activeFloorClearedThisRun = false;
    this.floorRunSeq += 1;

    const y = getCitadelFloorElevation(floor);
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;

    const stoneMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: 0x161822,
        roughness: 0.72,
        metalness: 0.28,
      }),
    );
    const trimMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: cfg.accentHex,
        emissive: cfg.accentHex,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.55,
      }),
    );
    const floorMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: cfg.isBossFloor ? 0x241724 : 0x1e2230,
        roughness: 0.52,
        metalness: 0.25,
      }),
    );

    // Floor Slab
    const slab = new THREE.Mesh(
      this.regChamberGeo(new THREE.BoxGeometry(34, 1.0, 30)),
      floorMat,
    );
    slab.position.set(cx, y - 0.5, cz);
    slab.receiveShadow = true;
    this.floorChamberGroup.add(slab);
    physics.addCenteredBox(cx, y - 0.5, cz, 34, 1.0, 30, 'platform', 'stone', 'citadel-active-floor');

    // Perimeter Walls + Colliders
    const addChamberWall = (wx: number, wz: number, w: number, d: number, h = 11.5) => {
      const m = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(w, h, d)), stoneMat);
      m.position.set(wx, y + h * 0.5, wz);
      m.receiveShadow = true;
      this.floorChamberGroup.add(m);
      physics.addCenteredBox(wx, y + h * 0.5, wz, w, h, d, 'solid', 'stone', 'citadel-active-floor');
    };
    addChamberWall(cx - 16.8, cz, 1.6, 30);
    addChamberWall(cx + 16.8, cz, 1.6, 30);
    addChamberWall(cx, cz - 14.8, 34, 1.6);
    addChamberWall(cx, cz + 14.8, 34, 1.6);

    // Glowing arena seal + 4 structural pillars
    const arenaSeal = new THREE.Mesh(
      this.regChamberGeo(new THREE.RingGeometry(5.6, 6.1, 48)),
      trimMat,
    );
    arenaSeal.rotation.x = -Math.PI / 2;
    arenaSeal.position.set(cx, y + 0.04, cz - 2.0);
    this.floorChamberGroup.add(arenaSeal);

    for (const [px, pz] of [
      [-8.8, -6.5],
      [8.8, -6.5],
      [-8.8, 5.5],
      [8.8, 5.5],
    ]) {
      const col = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.5, 11.2, 1.5)),
        stoneMat,
      );
      col.position.set(cx + px, y + 5.6, cz + pz);
      const band = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.66, 0.35, 1.66)),
        trimMat,
      );
      band.position.set(cx + px, y + 3.2, cz + pz);
      this.floorChamberGroup.add(col, band);
      physics.addCenteredBox(
        cx + px,
        y + 5.6,
        cz + pz,
        1.5,
        11.2,
        1.5,
        'solid',
        'stone',
        'citadel-active-floor',
      );
    }

    // Chamber Lighting
    const chamberLight = new THREE.PointLight(cfg.accentHex, 2.2, 34, 1.4);
    chamberLight.position.set(cx, y + 8.5, cz);
    this.floorChamberGroup.add(chamberLight);

    // Central Elevator Pad on South Edge (-72, y, 103.6)
    const elevPt = getCitadelFloorElevatorPoint(floor);
    const elevBase = new THREE.Mesh(
      this.regChamberGeo(new THREE.CylinderGeometry(2.3, 2.5, 0.3, 24)),
      stoneMat,
    );
    elevBase.position.set(elevPt.x, y + 0.15, elevPt.z);
    this.floorElevatorRing = new THREE.Mesh(
      this.regChamberGeo(new THREE.TorusGeometry(2.05, 0.11, 8, 28)),
      trimMat,
    );
    this.floorElevatorRing.rotation.x = Math.PI / 2;
    this.floorElevatorRing.position.set(elevPt.x, y + 0.36, elevPt.z);
    this.floorChamberGroup.add(elevBase, this.floorElevatorRing);

    // Boss Throne on Floors 10 & 20
    if (cfg.isBossFloor) {
      const dais = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(8.5, 0.6, 5.2)),
        stoneMat,
      );
      dais.position.set(cx, y + 0.3, cz - 10.5);
      const throneBack = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(3.4, 4.5, 0.8)),
        trimMat,
      );
      throneBack.position.set(cx, y + 2.8, cz - 12.2);
      this.floorChamberGroup.add(dais, throneBack);
    }

    // Secret Reward Feature for this Room
    this.buildRoomSecretFeature(cfg, y, physics);

    // Spawn Monsters / Boss
    this.spawnFloorMonsters(cfg, y);

    this.setBanner(`${cfg.nameAr} · رتبة ${cfg.monsterRank}`);
    return true;
  }

  private buildRoomSecretFeature(
    cfg: CitadelFloorConfig,
    floorY: number,
    physics: CollisionWorld,
  ): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;
    const [ox, oy, oz] = cfg.secret.localOffset;
    const sx = cx + ox;
    const sy = floorY + oy;
    const sz = cz + oz;
    const alreadyClaimed = this.state.claimedSecretFloors.includes(cfg.floor);

    const group = new THREE.Group();
    group.position.set(sx, sy, sz);
    this.floorChamberGroup.add(group);
    this.secretVisualGroup = group;

    // Elevated Balcony & Stepped Stairs when secret lies on a raised platform (oy > 0.5)
    if (oy > 0.5) {
      const platMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({ color: 0x2a2f40, roughness: 0.65, metalness: 0.2 }),
      );
      const ledge = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(5.8, oy, 5.4)), platMat);
      ledge.position.set(sx, floorY + oy * 0.5, sz);
      this.floorChamberGroup.add(ledge);
      physics.addCenteredBox(
        sx,
        floorY + oy * 0.5,
        sz,
        5.8,
        oy,
        5.4,
        'platform',
        'stone',
        'citadel-active-floor',
      );
      // 4 ascending stair steps leading up to the balcony from +Z
      const stepCount = 4;
      for (let s = 1; s <= stepCount; s++) {
        const sh = (oy * s) / stepCount;
        const stepZ = sz + 2.7 + (stepCount - s + 0.5) * 0.95;
        const stepMesh = new THREE.Mesh(
          this.regChamberGeo(new THREE.BoxGeometry(2.6, sh, 0.95)),
          platMat,
        );
        stepMesh.position.set(sx, floorY + sh * 0.5, stepZ);
        this.floorChamberGroup.add(stepMesh);
        physics.addCenteredBox(
          sx,
          floorY + sh * 0.5,
          stepZ,
          2.6,
          sh,
          0.95,
          'platform',
          'stone',
          'citadel-active-floor',
        );
      }
    }

    const goldMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0x92400e,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    const woodMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2416,
        roughness: 0.68,
        metalness: 0.25,
      }),
    );

    if (cfg.secret.kind === 'chest') {
      const base = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(1.25, 0.62, 0.85)), woodMat);
      base.position.y = 0.31;
      const band = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(1.3, 0.14, 0.9)), goldMat);
      band.position.y = 0.48;
      const lid = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(1.28, 0.28, 0.88)), goldMat);
      lid.position.set(0, 0.72, 0);
      if (alreadyClaimed) {
        lid.rotation.x = -0.85;
        lid.position.set(0, 0.9, -0.25);
      }
      group.add(base, band, lid);
      this.secretChestLid = lid;
    } else if (cfg.secret.kind === 'breakable-wall') {
      this.secretWallMaxHp = 3;
      this.secretWallBroken = alreadyClaimed;
      this.secretWallHp = alreadyClaimed ? 0 : 3;

      const crackedMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: 0x2e213d,
          emissive: 0x7e22ce,
          emissiveIntensity: 0.45,
          roughness: 0.72,
          metalness: 0.25,
        }),
      );
      const crackLineMat = this.regChamberMat(
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
        }),
      );

      // Hidden treasure chest sits behind/inside the wall panel
      const chestBase = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.1, 0.56, 0.78)),
        goldMat,
      );
      chestBase.position.set(0, 0.28, 0);
      group.add(chestBase);
      this.secretChestLid = chestBase;

      const wall = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(2.6, 3.6, 1.3)),
        crackedMat,
      );
      wall.position.set(0, 1.8, 0);
      const fissure1 = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(0.12, 2.5, 1.34)),
        crackLineMat,
      );
      fissure1.rotation.z = 0.28;
      wall.add(fissure1);
      const fissure2 = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.4, 0.1, 1.34)),
        crackLineMat,
      );
      fissure2.rotation.z = -0.35;
      wall.add(fissure2);

      wall.visible = !alreadyClaimed;
      group.add(wall);
      this.secretWallMesh = wall;

      if (!alreadyClaimed) {
        physics.addCenteredBox(sx, sy + 1.8, sz, 2.6, 3.6, 1.3, 'solid', 'stone', 'citadel-secret-wall');
      }
    } else {
      // Puzzle Pedestal
      const ped = new THREE.Mesh(
        this.regChamberGeo(new THREE.CylinderGeometry(0.62, 0.85, 1.25, 8)),
        woodMat,
      );
      ped.position.y = 0.62;
      const orbMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: alreadyClaimed ? 0x22c55e : 0x38bdf8,
          emissive: alreadyClaimed ? 0x16a34a : 0x0284c7,
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.4,
        }),
      );
      const orb = new THREE.Mesh(this.regChamberGeo(new THREE.OctahedronGeometry(0.42, 0)), orbMat);
      orb.position.y = 1.75;
      group.add(ped, orb);
      this.secretPuzzleOrb = orb;
    }
  }

  private spawnFloorMonsters(cfg: CitadelFloorConfig, floorY: number): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;
    const count = cfg.monsterCount;
    const scale = cfg.isBossFloor ? (cfg.floor === 20 ? 2.15 : 1.78) : 1.0 + (cfg.floor % 4) * 0.06;

    for (let i = 0; i < count; i++) {
      const rig = createEnemyVisualRig(cfg.sourceEnemyId, this.textures);
      rig.root.scale.setScalar(scale);

      const spreadX =
        count === 1 ? 0 : (i - (count - 1) * 0.5) * 5.2;
      const spawnZ = cfg.isBossFloor ? cz - 7.5 : cz - 4.0 + (i % 2) * 3.6;
      const spawnX = cx + spreadX;

      rig.root.position.set(spawnX, floorY, spawnZ);
      rig.root.rotation.y = 0;

      // Add rank aura halo ring on chest/head so floor rank is visually obvious
      const auraGeo = this.regChamberGeo(new THREE.TorusGeometry(0.62, 0.04, 6, 20));
      const auraMat = this.regChamberMat(
        new THREE.MeshBasicMaterial({ color: cfg.accentHex, transparent: true, opacity: 0.7 }),
      );
      const auraRing = new THREE.Mesh(auraGeo, auraMat);
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.y = 0.08;
      rig.root.add(auraRing);

      this.mobsGroup.add(rig.root);

      const mobId = `citadel-mob-f${cfg.floor}-r${this.floorRunSeq}-${i}`;
      this.liveMobs.push({
        id: mobId,
        killInstanceKey: `citadel-kill-f${cfg.floor}-r${this.floorRunSeq}-${i}`,
        nameAr: cfg.monsterNameAr,
        nameEn: cfg.monsterNameEn,
        rank: cfg.monsterRank,
        isBoss: cfg.isBossFloor,
        sourceEnemyId: cfg.sourceEnemyId,
        hp: cfg.monsterHp,
        maxHp: cfg.monsterHp,
        rawDamage: cfg.monsterRawDamage,
        speed: cfg.monsterSpeed,
        accentHex: cfg.accentHex,
        pos: new THREE.Vector3(spawnX, floorY, spawnZ),
        yaw: 0,
        attackCooldown: 0.8 + i * 0.25,
        hitFlashTimer: 0,
        walkPhase: i * 1.1,
        alive: true,
        defeatTimer: 0,
        remnantSpawned: false,
        rig,
        hpBarScale: scale,
      });
    }
  }

  private setBanner(msg: string, duration = 4.2): void {
    this.bannerTextAr = msg;
    this.bannerTimer = duration;
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    entryUnlocked: boolean,
    physics: CollisionWorld,
    shadows: ShadowSystem,
    combatVfx: CombatVfxSystem,
    luckMultiplier: number,
    callbacks: CitadelDropCallbacks,
  ): void {
    this.syncRankGateLock(entryUnlocked, physics);

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) this.bannerTextAr = null;
    }

    // Ambient rotation on lobby & summit beacons
    if (this.summitBeaconRing) {
      this.summitBeaconRing.rotation.z = elapsed * 0.45;
    }
    if (this.lobbyElevatorRing) {
      this.lobbyElevatorRing.rotation.z = -elapsed * 0.85;
    }
    if (this.floorElevatorRing) {
      this.floorElevatorRing.rotation.z = -elapsed * 1.1;
    }
    if (this.secretPuzzleOrb) {
      this.secretPuzzleOrb.rotation.y = elapsed * 1.8;
      this.secretPuzzleOrb.position.y = 1.75 + Math.sin(elapsed * 2.6) * 0.14;
    }

    const cfg = this.activeFloorConfig;
    if (this.state.currentFloor <= 0 || !cfg) return;

    const floorY = getCitadelFloorElevation(cfg.floor);

    for (let i = 0; i < this.liveMobs.length; i++) {
      const mob = this.liveMobs[i];

      if (!mob.alive) {
        if (mob.defeatTimer < 1.2) {
          mob.defeatTimer += dt;
          const p = Math.min(1, mob.defeatTimer / 0.85);
          mob.rig.root.rotation.x = p * (Math.PI * 0.45);
          mob.rig.setFade(Math.max(0.15, 1 - p * 0.85));
          if (p >= 1) {
            mob.rig.root.visible = false;
          }
        }
        continue;
      }

      if (mob.hitFlashTimer > 0) {
        mob.hitFlashTimer = Math.max(0, mob.hitFlashTimer - dt);
        const s = (mob.isBoss ? (cfg.floor === 20 ? 2.15 : 1.78) : 1.0 + (cfg.floor % 4) * 0.06) * (1 + Math.sin(elapsed * 40) * 0.03);
        mob.rig.root.scale.setScalar(s);
      }

      if (mob.attackCooldown > 0) {
        mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
      }

      const dx = playerPos.x - mob.pos.x;
      const dz = playerPos.z - mob.pos.z;
      const dist = Math.hypot(dx, dz);
      const attackReach = mob.isBoss ? 3.2 : 2.35;

      if (dist > attackReach) {
        const moveDist = Math.min(dist - attackReach * 0.85, mob.speed * dt);
        if (dist > 0.05) {
          mob.pos.x += (dx / dist) * moveDist;
          mob.pos.z += (dz / dist) * moveDist;
          mob.yaw = Math.atan2(dx, dz);
        }
        mob.pos.x = THREE.MathUtils.clamp(
          mob.pos.x,
          CITADEL_CHAMBER_BOUNDS.minX + 1.2,
          CITADEL_CHAMBER_BOUNDS.maxX - 1.2,
        );
        mob.pos.z = THREE.MathUtils.clamp(
          mob.pos.z,
          CITADEL_CHAMBER_BOUNDS.minZ + 1.2,
          CITADEL_CHAMBER_BOUNDS.maxZ - 1.2,
        );
        mob.pos.y = floorY;

        mob.walkPhase += dt * mob.speed * 2.3;
        const swing = Math.sin(mob.walkPhase) * 0.52;
        mob.rig.leftLeg.rotation.x = swing;
        mob.rig.rightLeg.rotation.x = -swing;
        mob.rig.leftArm.rotation.x = -swing * 0.65;
        mob.rig.rightArm.rotation.x = swing * 0.65;
      } else {
        if (dist > 0.05) {
          mob.yaw = Math.atan2(dx, dz);
        }
        mob.rig.leftLeg.rotation.x = 0;
        mob.rig.rightLeg.rotation.x = 0;
        if (mob.attackCooldown <= 0) {
          mob.attackCooldown = mob.isBoss ? 1.55 : 1.75;
          mob.rig.rightArm.rotation.x = -1.35;
          combatVfx.spawnHitSparks(playerPos, 'combo', mob.accentHex);
          callbacks.onDamagePlayer(mob.rawDamage, mob.nameAr, mob.accentHex);
        } else {
          mob.rig.rightArm.rotation.x *= 0.88;
        }
      }

      mob.rig.root.position.copy(mob.pos);
      mob.rig.root.rotation.y = mob.yaw;
    }

    // Check floor completion cleanly
    if (!this.activeFloorClearedThisRun && this.liveMobs.length > 0 && this.liveMobs.every((m) => !m.alive)) {
      this.activeFloorClearedThisRun = true;
      this.handleFloorCleared(cfg, callbacks, luckMultiplier);
    }
  }

  private handleFloorCleared(
    cfg: CitadelFloorConfig,
    callbacks: CitadelDropCallbacks,
    _luckMultiplier: number,
  ): void {
    const floor = cfg.floor;
    if (!this.state.clearedFloors.includes(floor)) {
      this.state.clearedFloors = [...this.state.clearedFloors, floor].sort((a, b) => a - b);
    }
    if (cfg.isBossFloor && !this.state.defeatedBossFloors.includes(floor)) {
      this.state.defeatedBossFloors = [...this.state.defeatedBossFloors, floor].sort((a, b) => a - b);
    }

    let nextUnlock = this.state.highestUnlockedFloor;
    if (floor < CITADEL_IMPLEMENTED_FLOORS) {
      if (floor === 10) {
        if (this.state.defeatedBossFloors.includes(10)) {
          nextUnlock = Math.max(nextUnlock, 11);
        }
      } else {
        nextUnlock = Math.max(nextUnlock, floor + 1);
      }
    }
    if (!this.state.defeatedBossFloors.includes(10) && nextUnlock > 10) {
      nextUnlock = 10;
    }
    nextUnlock = Math.min(CITADEL_IMPLEMENTED_FLOORS, nextUnlock);
    this.state.highestUnlockedFloor = nextUnlock;
    this.state.checkpointFloor = Math.max(this.state.checkpointFloor, nextUnlock);

    this.setBanner(
      cfg.isBossFloor
        ? floor === 10
          ? 'تم سحق فالغور! فُتحت الطوابق 11 - 20 وحُفظت نقطة التقدم!'
          : 'مجد عظيم! هُزم أزرائيل في الطابق 20! تبقى الطوابق 21-100 قيد التوسعة!'
        : `تم تطهير الطابق ${floor}! فُتح الطابق ${nextUnlock} وحُفظ التقدم تلقائياً.`,
      5.5,
    );

    callbacks.onFloorCleared({
      floor,
      isBossFloor: cfg.isBossFloor,
      unlockedFloor: this.state.highestUnlockedFloor,
      checkpointFloor: this.state.checkpointFloor,
    });
    callbacks.onAutoSave();
  }

  private killMob(
    mob: CitadelLiveMob,
    cfg: CitadelFloorConfig,
    shadows: ShadowSystem,
    combatVfx: CombatVfxSystem,
    luckMultiplier: number,
    callbacks: CitadelDropCallbacks,
  ): void {
    mob.alive = false;
    mob.hp = 0;
    mob.defeatTimer = 0;
    this.state.totalCitadelKills += 1;
    combatVfx.spawnHitSparks(mob.pos, 'special', mob.accentHex);

    // Spawn manual shadow extraction remnant (NEVER auto-extracted!)
    if (!mob.remnantSpawned) {
      mob.remnantSpawned = true;
      shadows.spawnMonsterRemnant(
        mob.sourceEnemyId,
        mob.pos,
        false,
        mob.isBoss,
        mob.killInstanceKey,
      );
    }

    // Sword drops:
    // - Floor 20 Boss: chance for SSS Sword (500,000 base dmg without upgrades)
    // - Regular mobs / Boss 10: chance for weak Citadel swords
    let droppedSwordId: string | null = null;
    let isSssSwordDrop = false;
    if (cfg.isBossFloor && cfg.bossSwordDropId && cfg.bossSwordDropChance) {
      const chance = Math.min(0.95, cfg.bossSwordDropChance * Math.max(1, luckMultiplier));
      if (Math.random() <= chance) {
        droppedSwordId = cfg.bossSwordDropId;
        isSssSwordDrop = true;
        this.state.sssSwordDropCount += 1;
      }
    }
    if (!droppedSwordId && cfg.weakSwordDropPool.length > 0) {
      const chance = Math.min(0.95, cfg.weakSwordDropChance * Math.max(1, luckMultiplier));
      if (Math.random() <= chance) {
        droppedSwordId =
          cfg.weakSwordDropPool[Math.floor(Math.random() * cfg.weakSwordDropPool.length)];
      }
    }

    callbacks.onKillRewards({
      floor: cfg.floor,
      isBoss: mob.isBoss,
      coins: cfg.coinDropPerKill,
      xp: cfg.xpDropPerKill,
      droppedSwordId,
      isSssSwordDrop,
      mobNameAr: mob.nameAr,
      rank: mob.rank,
    });
  }

  private damageBreakableWall(
    damageSteps: number,
    physics: CollisionWorld,
    combatVfx: CombatVfxSystem,
    callbacks: CitadelDropCallbacks,
  ): boolean {
    const cfg = this.activeFloorConfig;
    if (!cfg || cfg.secret.kind !== 'breakable-wall' || this.secretWallBroken || !this.secretVisualGroup) {
      return false;
    }
    this.secretWallHp = Math.max(0, this.secretWallHp - damageSteps);
    combatVfx.spawnHitSparks(this.secretVisualGroup.position, 'combo', 0xc084fc);
    if (this.secretWallHp <= 0) {
      this.secretWallBroken = true;
      if (this.secretWallMesh) this.secretWallMesh.visible = false;
      physics.removeBoxesByTag('citadel-secret-wall');
      this.claimSecretRewardForCurrentFloor(callbacks);
    } else {
      this.setBanner(`تصدع الجدار السري! (${this.secretWallHp}/${this.secretWallMaxHp})`, 2.4);
    }
    return true;
  }

  public damageMobsInSwing(
    origin: THREE.Vector3,
    forwardDir: THREE.Vector3,
    range: number,
    arcCos: number,
    damage: number,
    physics: CollisionWorld,
    shadows: ShadowSystem,
    combatVfx: CombatVfxSystem,
    luckMultiplier: number,
    callbacks: CitadelDropCallbacks,
    onHitFeedback?: (pos: THREE.Vector3, dmg: number, labelAr: string) => void,
  ): number {
    const cfg = this.activeFloorConfig;
    if (this.state.currentFloor <= 0 || !cfg) return 0;

    let hitCount = 0;

    // Check Breakable Secret Wall on current floor
    if (cfg.secret.kind === 'breakable-wall' && !this.secretWallBroken && this.secretVisualGroup) {
      this._tmpVec.copy(this.secretVisualGroup.position).sub(origin);
      const wallDist = Math.hypot(this._tmpVec.x, this._tmpVec.z);
      if (wallDist <= range + 1.6 && Math.abs(this._tmpVec.y) <= 3.5) {
        this._tmpVec.y = 0;
        if (wallDist < 0.01 || this._tmpVec.normalize().dot(forwardDir) >= arcCos - 0.15) {
          this.damageBreakableWall(1, physics, combatVfx, callbacks);
          onHitFeedback?.(this.secretVisualGroup.position, 1, 'تصدع الجدار السري');
          hitCount += 1;
        }
      }
    }

    for (let i = 0; i < this.liveMobs.length; i++) {
      const mob = this.liveMobs[i];
      if (!mob.alive) continue;
      this._tmpVec.copy(mob.pos).sub(origin);
      const dist = Math.hypot(this._tmpVec.x, this._tmpVec.z);
      const effectiveRange = range + (mob.isBoss ? 1.5 : 0.7);
      if (dist > effectiveRange || Math.abs(this._tmpVec.y) > 4.2) continue;
      this._tmpVec.y = 0;
      if (dist > 0.05 && this._tmpVec.normalize().dot(forwardDir) < arcCos) continue;

      const dmg = Math.max(1, Math.round(damage));
      mob.hp = Math.max(0, mob.hp - dmg);
      mob.hitFlashTimer = 0.18;
      combatVfx.spawnHitSparks(mob.pos, mob.isBoss ? 'special' : 'combo', mob.accentHex);
      onHitFeedback?.(mob.pos, dmg, mob.nameAr);
      hitCount += 1;

      if (mob.hp <= 0) {
        this.killMob(mob, cfg, shadows, combatVfx, luckMultiplier, callbacks);
      }
    }

    return hitCount;
  }

  public damageMobsInRadius(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    physics: CollisionWorld,
    shadows: ShadowSystem,
    combatVfx: CombatVfxSystem,
    luckMultiplier: number,
    callbacks: CitadelDropCallbacks,
    onHitFeedback?: (pos: THREE.Vector3, dmg: number, labelAr: string) => void,
  ): number {
    const cfg = this.activeFloorConfig;
    if (this.state.currentFloor <= 0 || !cfg) return 0;

    let hitCount = 0;
    if (cfg.secret.kind === 'breakable-wall' && !this.secretWallBroken && this.secretVisualGroup) {
      const wd = Math.hypot(
        this.secretVisualGroup.position.x - center.x,
        this.secretVisualGroup.position.z - center.z,
      );
      if (wd <= radius + 1.5) {
        this.damageBreakableWall(1, physics, combatVfx, callbacks);
        hitCount += 1;
      }
    }

    for (let i = 0; i < this.liveMobs.length; i++) {
      const mob = this.liveMobs[i];
      if (!mob.alive) continue;
      const d = Math.hypot(mob.pos.x - center.x, mob.pos.z - center.z);
      if (d > radius + (mob.isBoss ? 1.4 : 0.6)) continue;
      if (Math.abs(mob.pos.y - center.y) > 6.0) continue;

      const dmg = Math.max(1, Math.round(damage));
      mob.hp = Math.max(0, mob.hp - dmg);
      mob.hitFlashTimer = 0.18;
      combatVfx.spawnHitSparks(mob.pos, 'special', mob.accentHex);
      onHitFeedback?.(mob.pos, dmg, mob.nameAr);
      hitCount += 1;

      if (mob.hp <= 0) {
        this.killMob(mob, cfg, shadows, combatVfx, luckMultiplier, callbacks);
      }
    }
    return hitCount;
  }

  public findNearestMobTarget(
    fromPos: THREE.Vector3,
    maxDist: number,
  ): { id: string; pos: THREE.Vector3; radius: number } | null {
    if (this.state.currentFloor <= 0) return null;
    let best: CitadelLiveMob | null = null;
    let bestDist = maxDist;
    for (let i = 0; i < this.liveMobs.length; i++) {
      const m = this.liveMobs[i];
      if (!m.alive) continue;
      if (Math.abs(m.pos.y - fromPos.y) > 5.0) continue;
      const d = Math.hypot(m.pos.x - fromPos.x, m.pos.z - fromPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    if (!best) return null;
    return {
      id: best.id,
      pos: best.pos.clone(),
      radius: best.isBoss ? 1.55 : 0.9,
    };
  }

  public damageMobById(
    mobId: string,
    damage: number,
    shadows: ShadowSystem,
    combatVfx: CombatVfxSystem,
    luckMultiplier: number,
    callbacks: CitadelDropCallbacks,
    onHitFeedback?: (pos: THREE.Vector3, dmg: number, labelAr: string) => void,
  ): boolean {
    const cfg = this.activeFloorConfig;
    if (this.state.currentFloor <= 0 || !cfg) return false;
    const mob = this.liveMobs.find((m) => m.id === mobId && m.alive);
    if (!mob) return false;

    const dmg = Math.max(1, Math.round(damage));
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlashTimer = 0.14;
    combatVfx.spawnHitSparks(mob.pos, 'combo', mob.accentHex);
    onHitFeedback?.(mob.pos, dmg, mob.nameAr);
    if (mob.hp <= 0) {
      this.killMob(mob, cfg, shadows, combatVfx, luckMultiplier, callbacks);
    }
    return true;
  }

  public claimSecretRewardForCurrentFloor(callbacks: CitadelDropCallbacks): boolean {
    const cfg = this.activeFloorConfig;
    if (!cfg) return false;
    if (this.state.claimedSecretFloors.includes(cfg.floor)) return false;

    this.state.claimedSecretFloors = [...this.state.claimedSecretFloors, cfg.floor].sort(
      (a, b) => a - b,
    );

    if (cfg.secret.kind === 'chest' && this.secretChestLid) {
      this.secretChestLid.rotation.x = -0.85;
      this.secretChestLid.position.set(0, 0.9, -0.25);
    }

    this.setBanner(`تم اكتشاف الجائزة السرية: ${cfg.secret.titleAr}!`, 5.2);
    callbacks.onSecretClaimed(cfg.floor, cfg.secret);
    callbacks.onAutoSave();
    return true;
  }

  public submitPuzzleAnswer(
    floor: number,
    choiceIndex: number,
    callbacks: CitadelDropCallbacks,
  ): { correct: boolean; messageAr: string } {
    const cfg = getCitadelFloorConfig(floor);
    if (!cfg || cfg.secret.kind !== 'puzzle' || !cfg.secret.puzzle) {
      return { correct: false, messageAr: 'لا يوجد لغز نشط في هذا الطابق.' };
    }
    if (this.state.claimedSecretFloors.includes(floor)) {
      return { correct: true, messageAr: 'تم حل هذا اللغز واستلام جائزته مسبقاً!' };
    }
    if (choiceIndex === cfg.secret.puzzle.correctIndex) {
      if (this.activeFloorConfig?.floor === floor) {
        this.claimSecretRewardForCurrentFloor(callbacks);
      } else {
        this.state.claimedSecretFloors = [...this.state.claimedSecretFloors, floor].sort(
          (a, b) => a - b,
        );
        callbacks.onSecretClaimed(floor, cfg.secret);
        callbacks.onAutoSave();
      }
      return {
        correct: true,
        messageAr: `إجابة صحيحة! تم فتح جائزة: ${cfg.secret.titleAr}`,
      };
    }
    return {
      correct: false,
      messageAr: 'إجابة غير صحيحة! أعد قراءة التلميح وجرّب مجدداً.',
    };
  }

  public getActivePrompt(
    playerPos: THREE.Vector3,
    entryUnlocked: boolean,
  ): ActivePromptInfo | null {
    // 1. Ground Lobby (currentFloor === 0)
    if (this.state.currentFloor <= 0) {
      // Rank K+ Gate check at foyer barrier
      const barrierX = CITADEL_CENTER.x + 8.2;
      const dGate = Math.hypot(playerPos.x - barrierX, playerPos.z - CITADEL_CENTER.z);
      if (!entryUnlocked && dGate <= 3.6 && Math.abs(playerPos.y) <= 3.0) {
        return {
          id: 'citadel-rank-lock',
          kind: 'citadel_locked_gate',
          labelAr: `بوابة قلعة الـ100 طابق (مقفلة · يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK})`,
          sublabelAr: 'ارفع رتبة اللاعب إلى K+ لتفعيل المصعد المركزي',
        };
      }
      // East outer gate prompt for clarity
      const dOuter = Math.hypot(
        playerPos.x - CITADEL_ENTRANCE_POS.x,
        playerPos.z - CITADEL_ENTRANCE_POS.z,
      );
      if (!entryUnlocked && dOuter <= 3.8 && Math.abs(playerPos.y) <= 3.0) {
        return {
          id: 'citadel-outer-lock',
          kind: 'citadel_locked_gate',
          labelAr: `قلعة الـ100 طابق · الدخول مغلق قبل رتبة ${CITADEL_MIN_PLAYER_RANK}`,
          sublabelAr: 'تقدم داخل البهو لمعاينة الحاجز أو طوّر رتبتك',
        };
      }
      // Lobby Central Elevator
      const dElev = Math.hypot(
        playerPos.x - CITADEL_LOBBY_ELEVATOR_POS.x,
        playerPos.z - CITADEL_LOBBY_ELEVATOR_POS.z,
      );
      if (dElev <= 3.8 && Math.abs(playerPos.y) <= 3.0) {
        return {
          id: 'citadel-lobby-elevator',
          kind: entryUnlocked ? 'citadel_elevator' : 'citadel_locked_gate',
          labelAr: entryUnlocked
            ? 'المصعد المركزي لقلعة الـ100 طابق'
            : `المصعد المركزي مقفل (يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK})`,
          sublabelAr: entryUnlocked
            ? 'اضغط F لاختيار الطابق والصعود'
            : 'أكمل متطلبات الرتبة أولاً',
          citadelFloor: 0,
        };
      }
      return null;
    }

    // 2. Upper Floors (1..20)
    const cfg = this.activeFloorConfig;
    if (!cfg) return null;

    // Elevator Pad prompt
    const elevPt = getCitadelFloorElevatorPoint(cfg.floor);
    const dElev = Math.hypot(playerPos.x - elevPt.x, playerPos.z - elevPt.z);
    if (dElev <= 3.2 && Math.abs(playerPos.y - elevPt.y) <= 3.0) {
      return {
        id: `citadel-elev-f${cfg.floor}`,
        kind: 'citadel_elevator',
        labelAr: `المصعد المركزي (الطابق ${cfg.floor} / ${CITADEL_TOTAL_FLOORS})`,
        sublabelAr: 'اضغط F للتنقل بين الطوابق المفتوحة أو العودة للبهو',
        citadelFloor: cfg.floor,
      };
    }

    // Room Secret prompt
    if (this.secretVisualGroup && !this.state.claimedSecretFloors.includes(cfg.floor)) {
      const sp = this.secretVisualGroup.position;
      const dSec = Math.hypot(playerPos.x - sp.x, playerPos.z - sp.z);
      if (dSec <= 3.3 && Math.abs(playerPos.y - sp.y) <= 2.6) {
        if (cfg.secret.kind === 'chest') {
          return {
            id: `citadel-secret-chest-${cfg.floor}`,
            kind: 'citadel_secret_chest',
            labelAr: `فتح ${cfg.secret.titleAr}`,
            sublabelAr: 'اضغط F لاستلام الجائزة السرية المخفية',
            citadelSecretFloor: cfg.floor,
          };
        }
        if (cfg.secret.kind === 'breakable-wall' && !this.secretWallBroken) {
          return {
            id: `citadel-secret-wall-${cfg.floor}`,
            kind: 'citadel_secret_wall',
            labelAr: `جدار سري متصدع (${this.secretWallHp}/${this.secretWallMaxHp})`,
            sublabelAr: 'اضربه بسيفك أو اضغط F لتحطيمه',
            citadelSecretFloor: cfg.floor,
          };
        }
        if (cfg.secret.kind === 'puzzle') {
          return {
            id: `citadel-secret-puzzle-${cfg.floor}`,
            kind: 'citadel_secret_puzzle',
            labelAr: `مذبح اللغز: ${cfg.secret.titleAr}`,
            sublabelAr: 'اضغط F لحل اللغز وكشف الجائزة',
            citadelSecretFloor: cfg.floor,
          };
        }
      }
    }

    return null;
  }

  public getHealthBars(
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
  ): NpcHealthBarSnapshot[] {
    if (this.state.currentFloor <= 0 || this.liveMobs.length === 0) return [];
    const list: NpcHealthBarSnapshot[] = [];
    for (let i = 0; i < this.liveMobs.length; i++) {
      const m = this.liveMobs[i];
      if (!m.alive) continue;
      this._projVec.set(m.pos.x, m.pos.y + 2.3 * m.hpBarScale, m.pos.z).project(camera);
      if (this._projVec.z > 1 || this._projVec.z < -1) continue;
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
      if (sx < -40 || sx > viewportW + 40 || sy < -40 || sy > viewportH + 40) continue;
      list.push({
        id: m.id,
        nameAr: `${m.nameAr} [${m.rank}]`,
        hp: m.hp,
        maxHp: m.maxHp,
        screenX: sx,
        screenY: sy,
        isEnemy: true,
      });
    }
    return list;
  }

  public getHudSnapshot(
    playerPos: THREE.Vector3,
    entryUnlocked: boolean,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
    nearRemnant: { nameAr: string; rank: ShadowRank; isCitadel: boolean } | null,
  ): CitadelHudSnapshot {
    const cfg = this.activeFloorConfig;
    const dist = Math.hypot(
      playerPos.x - CITADEL_ENTRANCE_POS.x,
      playerPos.z - CITADEL_ENTRANCE_POS.z,
    );

    this._projVec.set(CITADEL_CENTER.x, 34, CITADEL_CENTER.z).project(camera);
    const onScreen = this._projVec.z > -1 && this._projVec.z < 1;
    const beaconX = (this._projVec.x * 0.5 + 0.5) * viewportW;
    const beaconY = (-this._projVec.y * 0.5 + 0.5) * viewportH;

    const mobsAlive = this.liveMobs.filter((m) => m.alive).length;
    const bossMob = cfg?.isBossFloor ? this.liveMobs.find((m) => m.isBoss) ?? null : null;
    const activeBoss: CitadelFloorMobHud | null = bossMob
      ? {
          id: bossMob.id,
          nameAr: bossMob.nameAr,
          rank: bossMob.rank,
          hp: bossMob.hp,
          maxHp: bossMob.maxHp,
          isBoss: true,
        }
      : null;

    const secretClaimed =
      cfg !== null ? this.state.claimedSecretFloors.includes(cfg.floor) : false;

    return {
      insideCitadel: this.isInsideCitadelGroundOrTower(playerPos),
      inLobby: this.state.currentFloor <= 0 && this.isInsideCitadelGroundOrTower(playerPos),
      currentFloor: this.state.currentFloor,
      totalFloors: CITADEL_TOTAL_FLOORS,
      implementedFloors: CITADEL_IMPLEMENTED_FLOORS,
      rankRequirement: CITADEL_MIN_PLAYER_RANK,
      entryUnlocked,
      highestUnlockedFloor: this.state.highestUnlockedFloor,
      checkpointFloor: this.state.checkpointFloor,
      clearedFloors: [...this.state.clearedFloors],
      defeatedBossFloors: [...this.state.defeatedBossFloors],
      claimedSecretFloors: [...this.state.claimedSecretFloors],
      floorTitleAr: cfg ? cfg.nameAr : 'بهو قلعة الـ100 طابق',
      floorRankBadge: cfg ? cfg.monsterRank : null,
      floorCleared:
        cfg !== null
          ? this.activeFloorClearedThisRun || this.state.clearedFloors.includes(cfg.floor)
          : false,
      isBossFloor: cfg?.isBossFloor ?? false,
      mobsAlive,
      mobsTotal: this.liveMobs.length,
      activeBoss,
      secretFoundOnCurrentFloor: secretClaimed,
      secretHintAr: cfg && !secretClaimed ? cfg.secret.hintAr : null,
      canExtractRemnant: Boolean(nearRemnant?.isCitadel),
      extractRemnantLabelAr: nearRemnant?.isCitadel ? nearRemnant.nameAr : null,
      extractRemnantRank: nearRemnant?.isCitadel ? nearRemnant.rank : null,
      distanceToCitadelMeters: Math.round(dist),
      beaconScreen:
        this.state.currentFloor <= 0
          ? {
              x: THREE.MathUtils.clamp(beaconX, 36, Math.max(40, viewportW - 36)),
              y: THREE.MathUtils.clamp(beaconY, 44, Math.max(48, viewportH - 44)),
              distance: Math.round(dist),
              onScreen,
            }
          : null,
      lastBannerAr: this.bannerTextAr,
    };
  }

  public interactBreakableWallWithKey(
    physics: CollisionWorld,
    combatVfx: CombatVfxSystem,
    callbacks: CitadelDropCallbacks,
  ): boolean {
    return this.damageBreakableWall(1, physics, combatVfx, callbacks);
  }
}
