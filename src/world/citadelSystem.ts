import * as THREE from 'three';
import type {
  ActivePromptInfo,
  CitadelChallengeSpec,
  CitadelFloorConfig,
  CitadelFloorMobHud,
  CitadelHudSnapshot,
  CitadelRank,
  CitadelSaveState,
  CitadelSecretRewardSpec,
  CitadelTrapSpec,
  CitadelUpgradesState,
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
  normalizeCitadelUpgradesState,
} from './citadelData';
import type { CollisionWorld } from './physics';
import type { CombatVfxSystem } from './combatVfx';
import type { ShadowSystem } from './shadows';
import { createEnemyVisualRig, type EnemyVisualRig } from './npcs';
import {
  createCitadelGuardianVisualRig,
  createCitadelMonsterVisualRig,
  type CitadelMonsterVisualRig,
} from './citadelMonsters';
import type { ProceduralTextureSet } from './textures';
import { batchStaticGroupMeshes } from './staticBatcher';

type CitadelAiState = 'chase' | 'windup_aoe' | 'windup_dash' | 'dash' | 'evade';

interface CitadelProjectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  radius: number;
  damage: number;
  attackerNameAr: string;
  accentHex: number;
}

interface CitadelChallengeRuntime {
  spec: CitadelChallengeSpec;
  chestPos: THREE.Vector3;
  startPadPos: THREE.Vector3 | null;
  lidMesh: THREE.Mesh;
  lockAuraMesh: THREE.Mesh | null;
  startCrystalMesh: THREE.Mesh | null;
  claimed: boolean;
  speedActive: boolean;
  speedRemaining: number;
}

interface CitadelTrapRuntime {
  spec: CitadelTrapSpec;
  worldPos: THREE.Vector3;
  hazardMesh: THREE.Mesh;
  telegraphMesh: THREE.Mesh;
  hitCooldown: number;
}

interface CitadelGuardianRuntime {
  id: string;
  nameAr: string;
  hp: number;
  maxHp: number;
  rawDamage: number;
  speed: number;
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  yaw: number;
  alive: boolean;
  respawnTimer: number;
  engaged: boolean;
  attackCooldown: number;
  specialCooldown: number;
  hitFlashTimer: number;
  walkPhase: number;
  skillStep: number;
  powerGlow: number;
  rig: CitadelMonsterVisualRig;
}

interface CitadelLiveMob {
  id: string;
  killInstanceKey: string;
  nameAr: string;
  nameEn: string;
  rank: CitadelRank;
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
  rig: EnemyVisualRig | CitadelMonsterVisualRig;
  baseScale: number;
  hpBarScale: number;
  aiTier: number;
  aiState: CitadelAiState;
  aiTimer: number;
  specialCooldown: number;
  evadeCooldown: number;
  bossPhase: 1 | 2 | 3;
  skillStep: number;
  dashHitDone: boolean;
  dashDir: THREE.Vector3;
  aoeCenter: THREE.Vector3;
  aoeRadius: number;
  aoeDamageMult: number;
  powerGlow: number;
  entryTimer: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackAnimKind: 'basic' | 'heavy' | 'skill';
  hitRecoilTimer: number;
  comboStep: number;
  telegraphRing: THREE.Mesh | null;
  telegraphLine: THREE.Mesh | null;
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
    rank: CitadelRank;
    droppedMaterials: Array<{ itemId: string; quantity: number }>;
    droppedChests: string[];
    bossExclusiveChestId: string | null;
  }) => void;
  onSecretClaimed: (floor: number, secret: CitadelSecretRewardSpec) => void;
  onChallengeClaimed: (floor: number, challenge: CitadelChallengeSpec) => void;
  onFloorCleared: (payload: {
    floor: number;
    isBossFloor: boolean;
    unlockedFloor: number;
    checkpointFloor: number;
    floorNameAr: string;
    bossNameAr: string;
    floorClearBonus?: CitadelFloorConfig['floorClearBonus'];
  }) => void;
  onDamagePlayer: (rawDamage: number, attackerNameAr: string, accentHex: number) => void;
  onCitadelBossSfx?: (
    kind: 'entry' | 'telegraph' | 'heavy_slam' | 'skill_burst' | 'death',
  ) => void;
  onAutoSave: () => void;
}

export class CitadelSystem {
  public readonly root = new THREE.Group();
  private readonly exteriorGroup = new THREE.Group();
  private readonly exteriorTowerGroup = new THREE.Group();
  private readonly floorChamberGroup = new THREE.Group();
  private readonly mobsGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly ownedTextures: THREE.Texture[] = [];
  private readonly chamberGeos: THREE.BufferGeometry[] = [];
  private readonly chamberMats: THREE.Material[] = [];

  private rankGateBarrierMesh!: THREE.Mesh;
  private rankGateBarrierMat!: THREE.MeshBasicMaterial;
  private lobbyElevatorRing!: THREE.Mesh;
  private floorElevatorRing: THREE.Mesh | null = null;
  private summitBeaconRing!: THREE.Mesh;
  private gateFlameMeshes: THREE.Mesh[] = [];
  private barrierColliderActive = false;
  private lastKnownRankUnlocked: boolean | null = null;

  private secretVisualGroup: THREE.Group | null = null;
  private secretChestLid: THREE.Mesh | null = null;
  private secretWallMesh: THREE.Mesh | null = null;
  private secretDoorMesh: THREE.Mesh | null = null;
  private secretDoorOpened = false;
  private secretPuzzleOrb: THREE.Mesh | null = null;
  private secretWallHp = 0;
  private secretWallMaxHp = 3;
  private secretWallBroken = false;

  private challengeRuntimes: CitadelChallengeRuntime[] = [];
  private trapRuntimes: CitadelTrapRuntime[] = [];
  private lobbyProjectiles: CitadelProjectile[] = [];
  private guardian: CitadelGuardianRuntime | null = null;

  private state: CitadelSaveState = createInitialCitadelSaveState();
  private liveMobs: CitadelLiveMob[] = [];
  private projectiles: CitadelProjectile[] = [];
  private sharedProjGeo: THREE.SphereGeometry | null = null;
  private readonly projMatPool = new Map<number, THREE.MeshBasicMaterial>();
  private readonly projMeshPool: THREE.Mesh[] = [];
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
    this.exteriorGroup.name = 'citadel-exterior-keep';
    this.exteriorTowerGroup.name = 'citadel-exterior-100-floor-tower';
    this.exteriorGroup.add(this.exteriorTowerGroup);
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

  private regTex<T extends THREE.Texture>(t: T): T {
    this.ownedTextures.push(t);
    return t;
  }

  private cloneRepeatedTex(
    source: THREE.CanvasTexture | undefined,
    rx: number,
    ry: number,
  ): THREE.CanvasTexture | undefined {
    if (!source) return undefined;
    const cloned = source.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(rx, ry);
    cloned.needsUpdate = true;
    return this.regTex(cloned);
  }

  private createCitadelCrestTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, 512, 192);
    bg.addColorStop(0, '#111522');
    bg.addColorStop(0.5, '#1d1532');
    bg.addColorStop(1, '#111522');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = '#e3b341';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 156);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('قلعة كيرو · 100 طابق', 256, 86);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('KIRO CITADEL  ·  RANK K+', 256, 138);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.regTex(tex);
  }

  private buildMonumentExterior(physics: CollisionWorld): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;
    this.gateFlameMeshes = [];

    // Procedural stone & basalt textures cloned with citadel masonry proportions
    const fortressStoneMap = this.cloneRepeatedTex(this.textures?.aleppoStoneColor, 3, 2);
    const fortressStoneBump = this.cloneRepeatedTex(this.textures?.aleppoStoneBump, 3, 2);
    const fortressStoneNormal = this.cloneRepeatedTex(this.textures?.aleppoStoneNormal, 3, 2);
    const fortressStoneRough = this.cloneRepeatedTex(this.textures?.aleppoStoneRoughness, 3, 2);
    const ablaqTowerMap = this.cloneRepeatedTex(this.textures?.ablaqColor, 2.5, 2.5);
    const ablaqTowerBump = this.cloneRepeatedTex(this.textures?.ablaqBump, 2.5, 2.5);
    const ablaqTowerNormal = this.cloneRepeatedTex(this.textures?.ablaqNormal, 2.5, 2.5);
    const ablaqTowerRough = this.cloneRepeatedTex(this.textures?.ablaqRoughness, 2.5, 2.5);
    const plazaCobbleMap = this.cloneRepeatedTex(this.textures?.cobbleColor, 8, 8);
    const plazaCobbleBump = this.cloneRepeatedTex(this.textures?.cobbleBump, 8, 8);
    const plazaCobbleNormal = this.cloneRepeatedTex(this.textures?.cobbleNormal, 8, 8);
    const plazaCobbleRough = this.cloneRepeatedTex(this.textures?.cobbleRoughness, 8, 8);
    const travertineInlayMap = this.cloneRepeatedTex(this.textures?.travertineColor, 4, 4);
    const travertineInlayNormal = this.cloneRepeatedTex(this.textures?.travertineNormal, 4, 4);
    const travertineInlayRough = this.cloneRepeatedTex(this.textures?.travertineRoughness, 4, 4);

    // Core architectural PBR materials
    const fortressStoneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4254,
        map: fortressStoneMap,
        bumpMap: fortressStoneBump,
        bumpScale: 0.08,
        normalMap: fortressStoneNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: fortressStoneRough,
        roughness: 0.82,
        metalness: 0.14,
      }),
    );
    const ablaqBastionMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d3345,
        map: ablaqTowerMap,
        bumpMap: ablaqTowerBump,
        bumpScale: 0.09,
        normalMap: ablaqTowerNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: ablaqTowerRough,
        roughness: 0.76,
        metalness: 0.2,
      }),
    );
    const darkBasaltMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x161a26,
        bumpMap: fortressStoneBump,
        bumpScale: 0.05,
        normalMap: fortressStoneNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: fortressStoneRough,
        roughness: 0.66,
        metalness: 0.3,
        envMapIntensity: 1.15,
      }),
    );
    const spireSlateMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x121724,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        roughness: 0.42,
        metalness: 0.52,
        envMapIntensity: 1.25,
      }),
    );
    const plazaStoneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4152,
        map: plazaCobbleMap,
        bumpMap: plazaCobbleBump,
        bumpScale: 0.05,
        normalMap: plazaCobbleNormal,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: plazaCobbleRough,
        roughness: 0.78,
        metalness: 0.12,
      }),
    );
    const plazaInlayMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x565e73,
        map: travertineInlayMap,
        normalMap: travertineInlayNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: travertineInlayRough,
        roughness: 0.52,
        metalness: 0.2,
        envMapIntensity: 1.15,
      }),
    );
    const lobbyMarbleMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e2436,
        map: travertineInlayMap,
        normalMap: travertineInlayNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: travertineInlayRough,
        roughness: 0.36,
        metalness: 0.28,
        clearcoat: 0.26,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.3,
      }),
    );
    const goldTrimMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xe3b341,
        emissive: 0x623b08,
        emissiveIntensity: 0.3,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        roughness: 0.24,
        metalness: 0.9,
        envMapIntensity: 1.45,
      }),
    );
    const wroughtIronMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x11131a,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughnessMap: this.textures?.metalBrushedRoughness ?? null,
        roughness: 0.42,
        metalness: 0.86,
        envMapIntensity: 1.25,
      }),
    );
    const royalBannerMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x6d1424,
        normalMap: this.textures?.fabricWeaveNormal ?? null,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.8,
        metalness: 0.08,
        sheen: 0.45,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0xc85064),
      }),
    );
    const violetRuneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.35,
        roughness: 0.22,
        metalness: 0.3,
        toneMapped: false,
      }),
    );
    const amberFlameMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.85,
        roughness: 0.18,
        metalness: 0.1,
        toneMapped: false,
      }),
    );
    const cyanWindowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.5,
        roughness: 0.18,
        metalness: 0.1,
        toneMapped: false,
      }),
    );
    const violetWindowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf3e8ff,
        emissive: 0xa855f7,
        emissiveIntensity: 1.65,
        roughness: 0.18,
        metalness: 0.1,
        toneMapped: false,
      }),
    );
    const windowRecessMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x090c14,
        roughness: 0.26,
        metalness: 0.58,
        envMapIntensity: 1.2,
      }),
    );

    // =========================================================================
    // 1. GROUNDED FORECOURT PLAZA & CITY APPROACHES (Seamless connection to South Royal Highway)
    // =========================================================================
    // Deep foundation plinth anchoring plaza & citadel firmly into valleyFloor (-0.035)
    const plazaBaseSlab = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(33.5, 0.52, 38)),
      plazaStoneMat,
    );
    plazaBaseSlab.position.set(-37.8, -0.18, cz);
    plazaBaseSlab.receiveShadow = true;
    this.exteriorGroup.add(plazaBaseSlab);
    physics.addCenteredBox(-37.8, -0.18, cz, 33.5, 0.52, 38, 'platform', 'stone', 'citadel-shell');

    // Dual Paved Promenade Spurs connecting around War Commander Chamber (-16, 92) to South Royal Highway
    for (const spurZ of [81.5, 102.5]) {
      const spur = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(19.5, 0.24, 7.2)),
        plazaStoneMat,
      );
      spur.position.set(-13.5, -0.02, spurZ);
      spur.receiveShadow = true;
      this.exteriorGroup.add(spur);
      physics.addCenteredBox(-13.5, -0.02, spurZ, 19.5, 0.24, 7.2, 'platform', 'stone', 'citadel-shell');

      const spurTrim = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(19.5, 0.08, 0.45)),
        goldTrimMat,
      );
      spurTrim.position.set(-13.5, 0.11, spurZ + (spurZ < cz ? -3.45 : 3.45));
      this.exteriorGroup.add(spurTrim);
    }

    // Ceremonial Stepped Forecourt Dais leading into East Gatehouse
    const outerDais = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(24, 0.14, 15.5)),
      plazaInlayMat,
    );
    outerDais.position.set(-38.5, 0.08, cz);
    outerDais.receiveShadow = true;
    this.exteriorGroup.add(outerDais);
    physics.addCenteredBox(-38.5, 0.08, cz, 24, 0.14, 15.5, 'platform', 'stone', 'citadel-shell');

    const royalCarpet = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(27.5, 0.05, 5.2)),
      darkBasaltMat,
    );
    royalCarpet.position.set(-39.5, 0.155, cz);
    royalCarpet.receiveShadow = true;
    this.exteriorGroup.add(royalCarpet);

    for (const side of [-1, 1]) {
      const goldRunner = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(27.5, 0.06, 0.28)),
        goldTrimMat,
      );
      goldRunner.position.set(-39.5, 0.16, cz + side * 2.7);
      this.exteriorGroup.add(goldRunner);
    }

    // Stepped Gatehouse Threshold Terrace (smooth step from y=0.15 -> 0.21 -> lobby 0.25)
    const gateLanding = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(8.5, 0.14, 16)),
      plazaInlayMat,
    );
    gateLanding.position.set(-50.2, 0.14, cz);
    gateLanding.receiveShadow = true;
    this.exteriorGroup.add(gateLanding);
    physics.addCenteredBox(-50.2, 0.14, cz, 8.5, 0.14, 16, 'platform', 'stone', 'citadel-shell');

    // Plaza Perimeter Balustrades (North & South courtyard edges, leaving East approach spurs open)
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(28.5, 0.85, 1.1)),
        fortressStoneMat,
      );
      curb.position.set(-37.8, 0.48, cz + side * 18.2);
      curb.receiveShadow = true;
      this.exteriorGroup.add(curb);
      physics.addCenteredBox(-37.8, 0.48, cz + side * 18.2, 28.5, 0.85, 1.1, 'solid', 'stone', 'citadel-shell');
    }

    // 4 Corner Plaza Arcane Obelisks
    const obeliskCoords: Array<[number, number]> = [
      [-24.2, cz - 16.4],
      [-24.2, cz + 16.4],
      [-45.5, cz - 16.4],
      [-45.5, cz + 16.4],
    ];
    for (const [ox, oz] of obeliskCoords) {
      const plinth = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(2.1, 1.2, 2.1)), darkBasaltMat);
      plinth.position.set(ox, 0.65, oz);
      plinth.receiveShadow = true;
      const shaft = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(0.45, 0.88, 5.4, 4)),
        ablaqBastionMat,
      );
      shaft.rotation.y = Math.PI / 4;
      shaft.position.set(ox, 3.9, oz);
      shaft.castShadow = true;
      const apex = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.55, 0)), violetRuneMat);
      apex.position.set(ox, 7.1, oz);
      this.exteriorGroup.add(plinth, shaft, apex);
      physics.addCenteredBox(ox, 3.5, oz, 2.1, 7.0, 2.1, 'solid', 'stone', 'citadel-shell');
    }

    // 10 Ceremonial Walkway Torch Pylons lining the Royal Approach
    for (let px = -26; px >= -46; px -= 5) {
      for (const side of [-1, 1]) {
        const pz = cz + side * 6.4;
        const ped = new THREE.Mesh(
          this.regGeo(new THREE.CylinderGeometry(0.38, 0.56, 2.2, 8)),
          darkBasaltMat,
        );
        ped.position.set(px, 1.2, pz);
        const bowl = new THREE.Mesh(
          this.regGeo(new THREE.CylinderGeometry(0.55, 0.25, 0.45, 8)),
          goldTrimMat,
        );
        bowl.position.set(px, 2.45, pz);
        const flame = new THREE.Mesh(
          this.regGeo(new THREE.OctahedronGeometry(0.34, 0)),
          amberFlameMat,
        );
        flame.position.set(px, 2.95, pz);
        flame.userData.noStaticBatch = true;
        this.gateFlameMeshes.push(flame);
        this.exteriorGroup.add(ped, bowl, flame);
        physics.addCenteredBox(px, 1.3, pz, 0.95, 2.6, 0.95, 'solid', 'stone', 'citadel-shell');
      }
    }

    // =========================================================================
    // 2. SEALED FORTRESS LOWER KEEP & GROUND LOBBY HALL (y = 0 .. 17m)
    // =========================================================================
    // Massive earth-anchored citadel foundation block
    const citadelSubBase = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(43, 1.3, 39)),
      darkBasaltMat,
    );
    citadelSubBase.position.set(cx, -0.45, cz);
    citadelSubBase.receiveShadow = true;
    this.exteriorGroup.add(citadelSubBase);

    // Ground Lobby Polished Floor Slab (y top = 0.25 matching CITADEL_LOBBY_SPAWN_POS)
    const lobbyFloor = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(36.4, 0.5, 32.4)),
      lobbyMarbleMat,
    );
    lobbyFloor.position.set(cx, 0.0, cz);
    lobbyFloor.receiveShadow = true;
    this.exteriorGroup.add(lobbyFloor);
    physics.addCenteredBox(cx, 0.0, cz, 36.4, 0.5, 32.4, 'platform', 'stone', 'citadel-shell');

    // Lobby Ceremonial Center Strip
    const lobbyCarpet = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(20.5, 0.03, 5.2)),
      darkBasaltMat,
    );
    lobbyCarpet.position.set(cx + 6.5, 0.265, cz);
    lobbyCarpet.receiveShadow = true;
    this.exteriorGroup.add(lobbyCarpet);

    // Thick Sealed Perimeter Fortress Curtain Walls (h = 16.5m) + Battered Outer Skirts
    const wallHeight = 16.5;
    const addCurtainWall = (
      x: number,
      z: number,
      w: number,
      d: number,
      h = wallHeight,
      mat: THREE.Material = fortressStoneMat,
    ) => {
      const wall = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(w, h, d)), mat);
      wall.position.set(x, h * 0.5, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.exteriorGroup.add(wall);
      physics.addCenteredBox(x, h * 0.5, z, w, h, d, 'solid', 'stone', 'citadel-shell');

      // Battered stone base skirt
      const skirt = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w + 1.0, 4.2, d + 1.0)),
        darkBasaltMat,
      );
      skirt.position.set(x, 2.1, z);
      skirt.receiveShadow = true;
      this.exteriorGroup.add(skirt);

      // Mid & top architectural stone string courses
      const midBand = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w + 0.55, 0.65, d + 0.55)),
        ablaqBastionMat,
      );
      midBand.position.set(x, 10.6, z);
      const topCornice = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w + 0.9, 1.05, d + 0.9)),
        darkBasaltMat,
      );
      topCornice.position.set(x, h + 0.1, z);
      this.exteriorGroup.add(midBand, topCornice);
    };

    // West, North, South solid fortress curtain walls
    addCurtainWall(cx - 18.0, cz, 3.2, 34.4);
    addCurtainWall(cx, cz - 16.0, 38.0, 3.2);
    addCurtainWall(cx, cz + 16.0, 38.0, 3.2);
    // East flanking walls leaving 8.4m grand portal open at z = 87.8..96.2
    addCurtainWall(cx + 18.0, cz - 10.4, 3.2, 12.4);
    addCurtainWall(cx + 18.0, cz + 10.4, 3.2, 12.4);

    // Sealed Coffered Roof Slab over Ground Lobby (y = 14.3 .. 16.5) — 100% hides lobby from outside!
    const lobbyCeilingSlab = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(38.0, 2.2, 34.0)),
      darkBasaltMat,
    );
    lobbyCeilingSlab.position.set(cx, 15.4, cz);
    lobbyCeilingSlab.castShadow = true;
    lobbyCeilingSlab.receiveShadow = true;
    this.exteriorGroup.add(lobbyCeilingSlab);

    // Interior Great Hall Architecture (4 carved stone columns + coffered ceiling ribs + sconces)
    for (const [colX, colZ] of [
      [cx - 9.5, cz - 8.5],
      [cx - 9.5, cz + 8.5],
      [cx + 1.5, cz - 9.2],
      [cx + 1.5, cz + 9.2],
    ]) {
      const colShaft = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(0.95, 1.15, 14.0, 8)),
        ablaqBastionMat,
      );
      colShaft.position.set(colX, 7.25, colZ);
      colShaft.castShadow = true;
      colShaft.receiveShadow = true;
      const colCap = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(2.6, 0.85, 2.6)),
        goldTrimMat,
      );
      colCap.position.set(colX, 13.85, colZ);
      const colSconce = new THREE.Mesh(
        this.regGeo(new THREE.OctahedronGeometry(0.28, 0)),
        amberFlameMat,
      );
      colSconce.position.set(colX + 1.15, 4.6, colZ);
      this.exteriorGroup.add(colShaft, colCap, colSconce);
      physics.addCenteredBox(colX, 7.25, colZ, 2.2, 14.0, 2.2, 'solid', 'stone', 'citadel-shell');
    }

    // Ceiling Oculus Ring directly above Lobby Central Elevator
    const ceilingOculus = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(3.1, 0.26, 8, 28)),
      goldTrimMat,
    );
    ceilingOculus.rotation.x = Math.PI / 2;
    ceilingOculus.position.set(cx, 14.22, cz);
    this.exteriorGroup.add(ceilingOculus);

    // Interior Great Hall Warm/Arcane PointLight
    const lobbyLight = new THREE.PointLight(0xd8b4fe, 2.8, 40, 1.35);
    lobbyLight.position.set(cx + 1.5, 11.4, cz);
    lobbyLight.userData.lightPriorityBoost = 8;
    this.exteriorGroup.add(lobbyLight);

    // Battlement Crenellation Merlons crowning all 4 Keep Curtain Walls (InstancedMesh)
    const merlonPositions: Array<[number, number, number]> = [];
    for (let x = cx - 17; x <= cx + 17; x += 2.6) {
      merlonPositions.push([x, 17.6, cz - 16.7]);
      merlonPositions.push([x, 17.6, cz + 16.7]);
    }
    for (let z = cz - 15; z <= cz + 15; z += 2.6) {
      merlonPositions.push([cx - 18.7, 17.6, z]);
      if (Math.abs(z - cz) > 5.8) {
        merlonPositions.push([cx + 18.7, 17.6, z]);
      }
    }
    const merlonGeo = this.regGeo(new THREE.BoxGeometry(1.3, 1.5, 1.1));
    const merlonInst = new THREE.InstancedMesh(merlonGeo, fortressStoneMat, merlonPositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < merlonPositions.length; i++) {
      const [mx, my, mz] = merlonPositions[i];
      dummy.position.set(mx, my, mz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      merlonInst.setMatrixAt(i, dummy.matrix);
    }
    merlonInst.instanceMatrix.needsUpdate = true;
    merlonInst.computeBoundingSphere();
    merlonInst.castShadow = true;
    merlonInst.receiveShadow = true;
    this.exteriorGroup.add(merlonInst);

    // Exterior Curtain Wall Buttresses (InstancedMesh)
    const keepButtressPos: Array<[number, number, number]> = [];
    for (let x = cx - 12; x <= cx + 12; x += 6) {
      keepButtressPos.push([x, cz - 17.9, 0]);
      keepButtressPos.push([x, cz + 17.9, 0]);
    }
    for (let z = cz - 10; z <= cz + 10; z += 5) {
      keepButtressPos.push([cx - 19.9, z, Math.PI / 2]);
      if (Math.abs(z - cz) > 7.2) {
        keepButtressPos.push([cx + 19.9, z, Math.PI / 2]);
      }
    }
    const buttressGeo = this.regGeo(new THREE.BoxGeometry(1.35, 16.4, 1.8));
    const buttressInst = new THREE.InstancedMesh(buttressGeo, ablaqBastionMat, keepButtressPos.length);
    for (let i = 0; i < keepButtressPos.length; i++) {
      const [bx, bz, ry] = keepButtressPos[i];
      dummy.position.set(bx, 8.2, bz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      buttressInst.setMatrixAt(i, dummy.matrix);
    }
    buttressInst.instanceMatrix.needsUpdate = true;
    buttressInst.computeBoundingSphere();
    buttressInst.castShadow = true;
    buttressInst.receiveShadow = true;
    this.exteriorGroup.add(buttressInst);

    // =========================================================================
    // 3. FOUR HUGE CORNER OCTAGONAL WATCHTOWERS (Height ~54m)
    // =========================================================================
    const cornerTowers: Array<[number, number]> = [
      [cx - 18.8, cz - 16.8],
      [cx - 18.8, cz + 16.8],
      [cx + 18.8, cz - 16.8],
      [cx + 18.8, cz + 16.8],
    ];
    for (const [tx, tz] of cornerTowers) {
      const baseDrum = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(4.1, 4.7, 17, 8)),
        darkBasaltMat,
      );
      baseDrum.position.set(tx, 8.5, tz);
      baseDrum.castShadow = true;
      baseDrum.receiveShadow = true;

      const upperShaft = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(3.55, 3.9, 24.5, 8)),
        ablaqBastionMat,
      );
      upperShaft.position.set(tx, 29.25, tz);
      upperShaft.castShadow = true;
      upperShaft.receiveShadow = true;

      const watchGallery = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(4.25, 3.6, 2.6, 8)),
        darkBasaltMat,
      );
      watchGallery.position.set(tx, 42.3, tz);
      watchGallery.castShadow = true;

      const goldCollar = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(4.32, 4.32, 0.48, 8)),
        goldTrimMat,
      );
      goldCollar.position.set(tx, 43.7, tz);

      const spireRoof = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(4.1, 11.5, 8)),
        spireSlateMat,
      );
      spireRoof.position.set(tx, 49.6, tz);
      spireRoof.castShadow = true;

      const finial = new THREE.Mesh(
        this.regGeo(new THREE.OctahedronGeometry(0.65, 0)),
        amberFlameMat,
      );
      finial.position.set(tx, 55.8, tz);

      // Glowing slit beacon rings on upper watchtower
      for (const wy of [23, 30, 37]) {
        const slitBand = new THREE.Mesh(
          this.regGeo(new THREE.CylinderGeometry(3.88, 3.88, 0.28, 8)),
          amberFlameMat,
        );
        slitBand.position.set(tx, wy, tz);
        this.exteriorGroup.add(slitBand);
      }

      this.exteriorGroup.add(baseDrum, upperShaft, watchGallery, goldCollar, spireRoof, finial);
      physics.addCenteredBox(tx, 8.5, tz, 8.0, 17, 8.0, 'solid', 'stone', 'citadel-shell');
    }

    // =========================================================================
    // 4. MONUMENTAL EAST GATEHOUSE, TWIN COLOSSUS TOWERS & DARKENED PORTAL
    // =========================================================================
    const gateX = cx + 18.4; // -53.6
    // Thick recessed gatehouse bridge & portal arch header (z: 87.8..96.2 open below y = 8.4)
    const archUpperWall = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(5.6, 13.8, 11.2)),
      ablaqBastionMat,
    );
    archUpperWall.position.set(gateX, 15.3, cz);
    archUpperWall.castShadow = true;
    archUpperWall.receiveShadow = true;
    this.exteriorGroup.add(archUpperWall);
    physics.addCenteredBox(gateX, 15.3, cz, 5.6, 13.8, 11.2, 'solid', 'stone', 'citadel-shell');

    // Stepped Archivolts & Raised Iron Portcullis Framing the 8.4m Wide Portal
    for (let step = 0; step < 3; step++) {
      const archLintel = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(6.1 - step * 0.5, 1.05, 9.6 - step * 0.45)),
        step === 1 ? goldTrimMat : darkBasaltMat,
      );
      archLintel.position.set(gateX + 0.35 - step * 0.2, 8.55 + step * 0.95, cz);
      this.exteriorGroup.add(archLintel);
    }

    // Raised wrought-iron portcullis teeth overhead (y = 7.1..8.3, non-blocking to walking!)
    for (let pz = cz - 3.6; pz <= cz + 3.6; pz += 0.9) {
      const tooth = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(0.11, 0.04, 1.5, 6)),
        wroughtIronMat,
      );
      tooth.position.set(gateX + 2.15, 7.65, pz);
      this.exteriorGroup.add(tooth);
    }
    const portcullisBar = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.24, 0.28, 8.4)),
      wroughtIronMat,
    );
    portcullisBar.position.set(gateX + 2.15, 8.15, cz);
    this.exteriorGroup.add(portcullisBar);

    // Gilded KIRO Citadel Royal Plaque mounted proudly above the Gatehouse Portal
    const crestTex = this.createCitadelCrestTexture();
    const crestMat = this.regMat(
      new THREE.MeshStandardMaterial({
        map: crestTex,
        emissive: 0x3b1d5e,
        emissiveIntensity: 0.45,
        roughness: 0.34,
        metalness: 0.35,
      }),
    );
    const crestBacking = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.45, 3.1, 8.0)),
      goldTrimMat,
    );
    crestBacking.position.set(gateX + 2.85, 14.1, cz);
    const crestSign = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(7.6, 2.8)),
      crestMat,
    );
    crestSign.rotation.y = Math.PI / 2;
    crestSign.position.set(gateX + 3.1, 14.1, cz);
    this.exteriorGroup.add(crestBacking, crestSign);

    // Twin Colossus Gatehouse Towers (z = 92 ± 6.5, rising 57m high)
    for (const side of [-1, 1]) {
      const gz = cz + side * 6.5;
      const gTowerLower = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(3.3, 3.85, 22, 8)),
        darkBasaltMat,
      );
      gTowerLower.position.set(gateX + 1.2, 11.0, gz);
      gTowerLower.castShadow = true;
      gTowerLower.receiveShadow = true;

      const gTowerUpper = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(2.85, 3.25, 23, 8)),
        fortressStoneMat,
      );
      gTowerUpper.position.set(gateX + 1.2, 33.5, gz);
      gTowerUpper.castShadow = true;

      const gGallery = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(3.45, 2.9, 2.4, 8)),
        darkBasaltMat,
      );
      gGallery.position.set(gateX + 1.2, 46.0, gz);

      const gCap = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(3.35, 11.2, 8)),
        spireSlateMat,
      );
      gCap.position.set(gateX + 1.2, 52.8, gz);

      const gHalo = new THREE.Mesh(
        this.regGeo(new THREE.TorusGeometry(3.15, 0.2, 8, 24)),
        violetRuneMat,
      );
      gHalo.rotation.x = Math.PI / 2;
      gHalo.position.set(gateX + 1.2, 44.8, gz);

      const gGoldRing = new THREE.Mesh(
        this.regGeo(new THREE.CylinderGeometry(3.42, 3.42, 0.55, 8)),
        goldTrimMat,
      );
      gGoldRing.position.set(gateX + 1.2, 22.1, gz);

      // Flanking Royal Citadel Crimson Banners hanging on East facade
      const bannerPole = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.8, 0.2, 1.8)),
        goldTrimMat,
      );
      bannerPole.position.set(gateX + 4.4, 15.8, gz);
      const bannerCloth = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.14, 7.6, 1.5)),
        royalBannerMat,
      );
      bannerCloth.position.set(gateX + 4.65, 11.9, gz);

      // Glowing Vertical Lancet Windows on Gate Towers
      const slitGlow = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.25, 8.2, 0.65)),
        amberFlameMat,
      );
      slitGlow.position.set(gateX + 4.05, 32.0, gz);

      this.exteriorGroup.add(
        gTowerLower,
        gTowerUpper,
        gGallery,
        gCap,
        gHalo,
        gGoldRing,
        bannerPole,
        bannerCloth,
        slitGlow,
      );
      physics.addCenteredBox(gateX + 1.2, 11.0, gz, 5.8, 22, 5.8, 'solid', 'stone', 'citadel-shell');
    }

    // Cinematic Gatehouse & Forecourt Lights (budgeted via SmartPointLightManager)
    const gateWarmLight = new THREE.PointLight(0xffb85c, 3.6, 36, 1.3);
    gateWarmLight.position.set(gateX + 4.5, 9.2, cz);
    gateWarmLight.userData.lightPriorityBoost = 6;
    const plazaArcaneLight = new THREE.PointLight(0xa855f7, 2.2, 34, 1.3);
    plazaArcaneLight.position.set(-37.5, 7.0, cz);
    this.exteriorGroup.add(gateWarmLight, plazaArcaneLight);

    // =========================================================================
    // 5. 100-FLOOR CLOSED STEPPED TOWER SUPERSTRUCTURE (y = 16.2 .. 326m)
    // Placed in exteriorTowerGroup (hidden ONLY when fighting inside upper Floors 1..20)
    // =========================================================================
    const tierCount = 10;
    const floorsPerTier = 10; // 10 × 10 = 100 visual stories!
    const tierHeight = 27.0;
    let curY = 16.2;

    const tierDims: Array<{ w: number; d: number; winColsX: number; winColsZ: number }> = [
      { w: 34.4, d: 30.4, winColsX: 7, winColsZ: 6 }, // Floors 1-10
      { w: 31.6, d: 27.8, winColsX: 7, winColsZ: 6 }, // Floors 11-20
      { w: 28.8, d: 25.2, winColsX: 6, winColsZ: 5 }, // Floors 21-30
      { w: 26.2, d: 22.8, winColsX: 6, winColsZ: 5 }, // Floors 31-40
      { w: 23.6, d: 20.6, winColsX: 5, winColsZ: 4 }, // Floors 41-50
      { w: 21.0, d: 18.4, winColsX: 5, winColsZ: 4 }, // Floors 51-60
      { w: 18.4, d: 16.2, winColsX: 4, winColsZ: 4 }, // Floors 61-70
      { w: 15.8, d: 14.0, winColsX: 4, winColsZ: 3 }, // Floors 71-80
      { w: 13.4, d: 12.0, winColsX: 3, winColsZ: 3 }, // Floors 81-90
      { w: 11.2, d: 10.2, winColsX: 3, winColsZ: 3 }, // Floors 91-100
    ];

    const pilasterMatrices: THREE.Matrix4[] = [];
    const terraceMerlonMatrices: THREE.Matrix4[] = [];
    const warmWindowData: Array<{ mat: THREE.Matrix4; shade: number }> = [];
    const cyanWindowData: Array<{ mat: THREE.Matrix4; shade: number }> = [];
    const violetWindowData: Array<{ mat: THREE.Matrix4; shade: number }> = [];
    const m4 = new THREE.Matrix4();

    for (let t = 0; t < tierCount; t++) {
      const { w, d, winColsX, winColsZ } = tierDims[t];
      const tierCoreMat = t % 2 === 0 ? ablaqBastionMat : fortressStoneMat;

      // Solid 100% enclosed masonry core (0.3m vertical overlap guarantees zero seams)
      const coreMesh = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w, tierHeight + 0.35, d)),
        tierCoreMat,
      );
      coreMesh.position.set(cx, curY + tierHeight * 0.5, cz);
      coreMesh.receiveShadow = true;
      coreMesh.castShadow = t === 0;
      this.exteriorTowerGroup.add(coreMesh);

      // Stepped projecting cornice + boss-bracket belt at top of each 10-floor tier
      const cornice = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w + 1.5, 1.55, d + 1.5)),
        darkBasaltMat,
      );
      cornice.position.set(cx, curY + tierHeight - 0.55, cz);
      this.exteriorTowerGroup.add(cornice);

      const beltMat = t >= 7 ? violetRuneMat : t >= 3 ? goldTrimMat : goldTrimMat;
      const tierBelt = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(w + 1.65, 0.42, d + 1.65)),
        beltMat,
      );
      tierBelt.position.set(cx, curY + tierHeight - 1.55, cz);
      this.exteriorTowerGroup.add(tierBelt);

      // 4 Solid Corner Octagonal Turrets + Pinnacle Caps on every tier setback
      const turretRad = Math.max(1.15, 2.35 - t * 0.12);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const tx = cx + sx * (w * 0.5 - 0.35);
          const tz = cz + sz * (d * 0.5 - 0.35);
          const turret = new THREE.Mesh(
            this.regGeo(new THREE.CylinderGeometry(turretRad * 0.88, turretRad, tierHeight + 1.2, 8)),
            darkBasaltMat,
          );
          turret.position.set(tx, curY + tierHeight * 0.5 + 0.3, tz);
          const pinRoof = new THREE.Mesh(
            this.regGeo(new THREE.ConeGeometry(turretRad * 1.05, 3.6 - t * 0.12, 8)),
            spireSlateMat,
          );
          pinRoof.position.set(tx, curY + tierHeight + 2.5, tz);
          this.exteriorTowerGroup.add(turret, pinRoof);
        }
      }

      // Vertical Ribbed Stone Buttress Pilasters on all 4 facades
      const ribSlotsZ = Math.max(2, winColsZ - 1);
      for (let k = 0; k < ribSlotsZ; k++) {
        const zOff = (-0.34 + (k / Math.max(1, ribSlotsZ - 1)) * 0.68) * d;
        for (const sx of [-1, 1]) {
          dummy.position.set(cx + sx * (w * 0.5 + 0.12), curY + tierHeight * 0.5, cz + zOff);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.55, tierHeight, 0.72);
          dummy.updateMatrix();
          pilasterMatrices.push(m4.copy(dummy.matrix).clone());
        }
      }
      const ribSlotsX = Math.max(2, winColsX - 1);
      for (let k = 0; k < ribSlotsX; k++) {
        const xOff = (-0.34 + (k / Math.max(1, ribSlotsX - 1)) * 0.68) * w;
        for (const sz of [-1, 1]) {
          dummy.position.set(cx + xOff, curY + tierHeight * 0.5, cz + sz * (d * 0.5 + 0.12));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.72, tierHeight, 0.55);
          dummy.updateMatrix();
          pilasterMatrices.push(m4.copy(dummy.matrix).clone());
        }
      }

      // Setback terrace merlons
      const merlonStep = Math.max(2.0, w / 8);
      for (let mx = -w * 0.42; mx <= w * 0.42; mx += merlonStep) {
        for (const sz of [-1, 1]) {
          dummy.position.set(cx + mx, curY + tierHeight + 0.7, cz + sz * (d * 0.5 + 0.42));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.85, 1.0, 0.55);
          dummy.updateMatrix();
          terraceMerlonMatrices.push(m4.copy(dummy.matrix).clone());
        }
      }

      // 10 Illuminated Stories inside this tier (total = 100 real floors!)
      const bucket = t < 3 ? warmWindowData : t < 7 ? cyanWindowData : violetWindowData;
      for (let f = 0; f < floorsPerTier; f++) {
        const storyY = curY + 1.45 + f * 2.48;
        const floorIndex = t * 10 + f + 1;

        // North & South faces (+Z / -Z)
        for (let c = 0; c < winColsX; c++) {
          const frac = winColsX === 1 ? 0 : c / (winColsX - 1) - 0.5;
          const wx = cx + frac * (w * 0.72);
          for (const sz of [-1, 1]) {
            dummy.position.set(wx, storyY, cz + sz * (d * 0.5 + 0.06));
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.56, 1.28, 0.16);
            dummy.updateMatrix();
            const hash = Math.abs(Math.sin(floorIndex * 12.9898 + c * 78.233 + sz * 37.7)) % 1;
            bucket.push({ mat: m4.copy(dummy.matrix).clone(), shade: hash > 0.16 ? 0.8 + hash * 0.35 : 0.25 });
          }
        }
        // East & West faces (+X / -X)
        for (let c = 0; c < winColsZ; c++) {
          const frac = winColsZ === 1 ? 0 : c / (winColsZ - 1) - 0.5;
          const wz = cz + frac * (d * 0.7);
          for (const sx of [-1, 1]) {
            dummy.position.set(cx + sx * (w * 0.5 + 0.06), storyY, wz);
            dummy.rotation.set(0, Math.PI / 2, 0);
            dummy.scale.set(0.56, 1.28, 0.16);
            dummy.updateMatrix();
            const hash = Math.abs(Math.sin(floorIndex * 29.113 + c * 53.71 + sx * 19.3)) % 1;
            bucket.push({ mat: m4.copy(dummy.matrix).clone(), shade: hash > 0.16 ? 0.8 + hash * 0.35 : 0.25 });
          }
        }
      }

      curY += tierHeight;
    }

    // Helper to finalize InstancedMesh cleanly with proper bounding spheres
    const commitUnitInstanced = (
      matrices: THREE.Matrix4[],
      mat: THREE.Material,
      targetGroup: THREE.Group,
    ) => {
      if (matrices.length === 0) return;
      const geo = this.regGeo(new THREE.BoxGeometry(1, 1, 1));
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    };

    const commitWindowInstanced = (
      entries: Array<{ mat: THREE.Matrix4; shade: number }>,
      mat: THREE.Material,
    ) => {
      if (entries.length === 0) return;
      const geo = this.regGeo(new THREE.BoxGeometry(1, 1, 1));
      const inst = new THREE.InstancedMesh(geo, mat, entries.length);
      const col = new THREE.Color();
      for (let i = 0; i < entries.length; i++) {
        inst.setMatrixAt(i, entries[i].mat);
        const s = entries[i].shade;
        col.setRGB(s, s, s);
        inst.setColorAt(i, col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      this.exteriorTowerGroup.add(inst);
    };

    commitUnitInstanced(pilasterMatrices, darkBasaltMat, this.exteriorTowerGroup);
    commitUnitInstanced(terraceMerlonMatrices, fortressStoneMat, this.exteriorTowerGroup);
    commitWindowInstanced(warmWindowData, amberFlameMat);
    commitWindowInstanced(cyanWindowData, cyanWindowMat);
    commitWindowInstanced(violetWindowData, violetWindowMat);

    // =========================================================================
    // 6. 100TH-FLOOR IMPERIAL SUMMIT CROWN & SKY BEACON (y = 286 .. 326m)
    // =========================================================================
    const sanctuaryDrum = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(5.6, 6.2, 11.5, 8)),
      ablaqBastionMat,
    );
    sanctuaryDrum.position.set(cx, curY + 5.75, cz);

    const sanctuaryArcade = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(5.78, 5.78, 3.6, 8)),
      windowRecessMat,
    );
    sanctuaryArcade.position.set(cx, curY + 6.2, cz);

    const sanctuaryGlow = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(5.82, 5.82, 1.4, 8)),
      violetWindowMat,
    );
    sanctuaryGlow.position.set(cx, curY + 6.2, cz);

    // 4 Sweeping Flying Stone Buttresses Supporting the Crown Lantern
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2 + Math.PI / 4;
      const rib = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(1.1, 13.5, 2.2)),
        darkBasaltMat,
      );
      rib.position.set(cx + Math.cos(ang) * 5.2, curY + 7.5, cz + Math.sin(ang) * 5.2);
      rib.rotation.y = -ang;
      rib.rotation.z = 0.24;
      this.exteriorTowerGroup.add(rib);
    }

    const crownPavilion = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(3.4, 4.5, 8.5, 8)),
      darkBasaltMat,
    );
    crownPavilion.position.set(cx, curY + 15.2, cz);

    const crownGoldRing = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(4.75, 4.75, 0.75, 8)),
      goldTrimMat,
    );
    crownGoldRing.position.set(cx, curY + 11.4, cz);

    const summitSpire = new THREE.Mesh(
      this.regGeo(new THREE.ConeGeometry(3.8, 22, 8)),
      spireSlateMat,
    );
    summitSpire.position.set(cx, curY + 29.8, cz);

    this.summitBeaconRing = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(7.2, 0.36, 10, 32)),
      violetRuneMat,
    );
    this.summitBeaconRing.rotation.x = Math.PI / 2;
    this.summitBeaconRing.position.set(cx, curY + 18.5, cz);
    this.summitBeaconRing.userData.noStaticBatch = true;

    const skyBeaconMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const skyBeaconBeam = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(0.4, 2.2, 75, 16, 1, true)),
      skyBeaconMat,
    );
    skyBeaconBeam.position.set(cx, curY + 55, cz);

    this.exteriorTowerGroup.add(
      sanctuaryDrum,
      sanctuaryArcade,
      sanctuaryGlow,
      crownPavilion,
      crownGoldRing,
      summitSpire,
      this.summitBeaconRing,
      skyBeaconBeam,
    );

    // =========================================================================
    // 7. RANK K+ BARRIER GATE & CENTRAL ELEVATOR INSIDE SEALED GROUND LOBBY
    // =========================================================================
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
    this.rankGateBarrierMesh.userData.noStaticBatch = true;
    this.exteriorGroup.add(this.rankGateBarrierMesh);

    const elevPedestal = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(3.2, 3.6, 0.35, 24)),
      darkBasaltMat,
    );
    elevPedestal.position.set(cx, 0.32, cz);
    this.lobbyElevatorRing = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(2.8, 0.14, 8, 32)),
      goldTrimMat,
    );
    this.lobbyElevatorRing.rotation.x = Math.PI / 2;
    this.lobbyElevatorRing.position.set(cx, 0.56, cz);
    this.lobbyElevatorRing.userData.noStaticBatch = true;

    const elevBeamMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const elevBeam = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(2.35, 2.35, 13.8, 24, 1, true)),
      elevBeamMat,
    );
    elevBeam.position.set(cx, 7.25, cz);

    const elevConsole = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.95, 1.45, 0.65)),
      darkBasaltMat,
    );
    elevConsole.position.set(cx + 2.9, 1.0, cz);
    const elevCrystal = new THREE.Mesh(
      this.regGeo(new THREE.OctahedronGeometry(0.32, 0)),
      violetRuneMat,
    );
    elevCrystal.position.set(cx + 2.9, 2.05, cz);

    this.exteriorGroup.add(elevPedestal, this.lobbyElevatorRing, elevBeam, elevConsole, elevCrystal);

    // =========================================================================
    // 8. INDEPENDENT CITADEL GUARDIAN ("حارس القلعة الأبدي")
    // Separate from player shadows: cannot be extracted, owned, or summoned.
    // =========================================================================
    const guardHome = new THREE.Vector3(cx + 11.2, 0.25, cz - 7.4);
    const guardianRig = createCitadelGuardianVisualRig();
    guardianRig.root.position.copy(guardHome);
    guardianRig.root.rotation.y = Math.PI * 0.22;
    guardianRig.root.userData.noStaticBatch = true;
    this.exteriorGroup.add(guardianRig.root);

    // Batch static architectural geometry in exterior keep & 100-floor tower separately
    // so exteriorTowerGroup retains independent visibility while slashing draw calls.
    batchStaticGroupMeshes(this.exteriorGroup, {
      cellSize: 48,
      skipCheck: (obj) => obj === this.exteriorTowerGroup,
      trackGeo: (g) => this.regGeo(g),
      disableSmallShadows: true,
      freezeMatrices: true,
    });
    batchStaticGroupMeshes(this.exteriorTowerGroup, {
      cellSize: 64,
      trackGeo: (g) => this.regGeo(g),
      disableSmallShadows: true,
      freezeMatrices: true,
    });

    this.guardian = {
      id: 'citadel-eternal-guardian',
      nameAr: 'حارس القلعة الأبدي',
      hp: 150_000_000,
      maxHp: 150_000_000,
      rawDamage: 9_500,
      speed: 7.4,
      pos: guardHome.clone(),
      homePos: guardHome,
      yaw: Math.PI * 0.22,
      alive: true,
      respawnTimer: 0,
      engaged: false,
      attackCooldown: 0,
      specialCooldown: 2.2,
      hitFlashTimer: 0,
      walkPhase: 0,
      skillStep: 0,
      powerGlow: 0.4,
      rig: guardianRig,
    };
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

  public isGuardianEngaged(): boolean {
    return Boolean(this.state.currentFloor <= 0 && this.guardian && this.guardian.alive && this.guardian.engaged);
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

  public getExtractedShadowSourceIds(): string[] {
    return [...(this.state.extractedShadowSourceIds ?? [])];
  }

  public markShadowSourceExtracted(sourceEnemyId: string): void {
    if (!sourceEnemyId.startsWith('citadel-')) return;
    const list = this.state.extractedShadowSourceIds ?? [];
    if (!list.includes(sourceEnemyId)) {
      this.state.extractedShadowSourceIds = [...list, sourceEnemyId];
    }
  }

  public getUpgradesState(): CitadelUpgradesState {
    return normalizeCitadelUpgradesState(this.state.upgrades);
  }

  public applySkillMaterialUpgrade(
    skillDmgPct: number,
    cdrPct: number,
  ): { ok: boolean; upgrades: CitadelUpgradesState; messageAr: string } {
    const cur = this.getUpgradesState();
    if (cur.skillLevel >= 10 && cur.cooldownLevel >= 10) {
      return {
        ok: false,
        upgrades: cur,
        messageAr: 'وصل تطوير المهارات وتقليل وقت الانتظار إلى الحد الأقصى (10/10 · +30% / -30%)!',
      };
    }
    const nextSkillLevel = Math.min(10, cur.skillLevel + 1);
    const nextCdLevel = Math.min(10, cur.cooldownLevel + 1);
    const nextSkillDmg = Math.min(30, Number((cur.skillDamageBonusPct + skillDmgPct).toFixed(1)));
    const nextCdr = Math.min(30, Number((cur.cooldownReductionPct + cdrPct).toFixed(1)));
    const next: CitadelUpgradesState = {
      skillLevel: nextSkillLevel,
      cooldownLevel: nextCdLevel,
      skillDamageBonusPct: nextSkillDmg,
      cooldownReductionPct: nextCdr,
    };
    this.state.upgrades = next;
    return {
      ok: true,
      upgrades: next,
      messageAr: `تم تطوير المهارات (+${nextSkillDmg}% ضرر، -${nextCdr}% وقت انتظار) · المستوى ${nextSkillLevel}/10!`,
    };
  }

  public getSaveState(): CitadelSaveState {
    return {
      highestUnlockedFloor: this.state.highestUnlockedFloor,
      clearedFloors: [...this.state.clearedFloors],
      checkpointFloor: this.state.checkpointFloor,
      defeatedBossFloors: [...this.state.defeatedBossFloors],
      claimedSecretFloors: [...this.state.claimedSecretFloors],
      claimedChallengeIds: [...(this.state.claimedChallengeIds ?? [])],
      extractedShadowSourceIds: [...(this.state.extractedShadowSourceIds ?? [])],
      currentFloor: this.state.currentFloor,
      totalCitadelKills: this.state.totalCitadelKills,
      sssSwordDropCount: this.state.sssSwordDropCount,
      upgrades: this.getUpgradesState(),
    };
  }

  public loadState(
    raw: Partial<CitadelSaveState> | null | undefined,
    physics: CollisionWorld,
    shadows: ShadowSystem,
  ): void {
    this.exitFloorToLobby(physics, shadows, false);
    this.state = normalizeCitadelSaveState(raw);
    shadows.syncExtractedCitadelSourceIds(this.state.extractedShadowSourceIds ?? []);
    this.bannerTextAr = null;
    this.bannerTimer = 0;
  }

  private clearActiveChamber(physics: CollisionWorld, shadows: ShadowSystem): void {
    for (const mob of this.liveMobs) {
      if (mob.telegraphRing) this.floorChamberGroup.remove(mob.telegraphRing);
      if (mob.telegraphLine) this.floorChamberGroup.remove(mob.telegraphLine);
      this.mobsGroup.remove(mob.rig.root);
      mob.rig.dispose();
    }
    this.liveMobs = [];
    for (const proj of this.projectiles) {
      this.releasePooledProjectileMesh(this.floorChamberGroup, proj.mesh);
    }
    this.projectiles = [];
    this.challengeRuntimes = [];
    this.trapRuntimes = [];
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
    this.secretDoorMesh = null;
    this.secretDoorOpened = false;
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
    this.exteriorTowerGroup.visible = true;
    if (this.guardian) {
      this.guardian.rig.root.visible = this.guardian.alive;
    }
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
    this.exteriorTowerGroup.visible = false;
    this.activeFloorConfig = cfg;
    this.activeFloorClearedThisRun = false;
    this.floorRunSeq += 1;

    const y = getCitadelFloorElevation(floor);
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;

    const stonePalette =
      cfg.floor >= 21
        ? [0x0f0d17, 0x160c14, 0x120f1c, 0x0d1518, 0x1b0b12]
        : [0x161822, 0x1a1e2e, 0x1c1828, 0x142024, 0x22161e];
    const floorPalette =
      cfg.floor >= 21
        ? [0x141020, 0x1d1018, 0x171126, 0x101c1f, 0x220f16]
        : [0x1e2230, 0x1a2636, 0x201d33, 0x182628, 0x291824];
    const layoutVariant = (cfg.floor - 1) % 5;

    const stoneMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: stonePalette[layoutVariant],
        normalMap: this.textures?.aleppoStoneNormal ?? null,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: this.textures?.aleppoStoneRoughness ?? null,
        roughness: cfg.floor >= 21 ? 0.62 : 0.72,
        metalness: cfg.floor >= 21 ? 0.36 : 0.28,
      }),
    );
    const trimMat = this.regChamberMat(
      new THREE.MeshStandardMaterial({
        color: cfg.accentHex,
        emissive: cfg.accentHex,
        emissiveIntensity: cfg.floor >= 21 ? 1.05 : cfg.floor >= 11 ? 0.8 : 0.62,
        normalMap: this.textures?.metalBrushedNormal ?? null,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.28,
        metalness: 0.64,
        toneMapped: false,
      }),
    );
    const floorMat = this.regChamberMat(
      new THREE.MeshPhysicalMaterial({
        color: cfg.isBossFloor
          ? cfg.floor === 50
            ? 0x0b1f24
            : cfg.floor === 30
              ? 0x1f0a12
              : cfg.floor === 20
                ? 0x24132b
                : 0x29151c
          : floorPalette[layoutVariant],
        normalMap: this.textures?.travertineNormal ?? null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: this.textures?.travertineRoughness ?? null,
        roughness: cfg.floor >= 21 ? 0.42 : 0.5,
        metalness: cfg.floor >= 21 ? 0.32 : 0.25,
        clearcoat: cfg.isBossFloor ? 0.22 : 0.12,
        clearcoatRoughness: 0.35,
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

    // Glowing arena seal(s) varied by floor bracket & variant
    const arenaSeal = new THREE.Mesh(
      this.regChamberGeo(new THREE.RingGeometry(5.6, 6.1, cfg.floor >= 11 ? 8 : 48)),
      trimMat,
    );
    arenaSeal.rotation.x = -Math.PI / 2;
    arenaSeal.position.set(cx, y + 0.04, cz - 2.0);
    this.floorChamberGroup.add(arenaSeal);

    if (cfg.floor >= 11 || cfg.isBossFloor) {
      const innerSeal = new THREE.Mesh(
        this.regChamberGeo(new THREE.RingGeometry(3.1, 3.4, cfg.isBossFloor ? 6 : 32)),
        trimMat,
      );
      innerSeal.rotation.x = -Math.PI / 2;
      innerSeal.position.set(cx, y + 0.05, cz - 2.0);
      this.floorChamberGroup.add(innerSeal);
    }

    // Varied Chamber Pillar & Brazier Layouts across floors 1..20 (avoiding spawn, elevator & secret spots)
    const pillarSets: ReadonlyArray<ReadonlyArray<[number, number]>> = [
      [
        [-7.4, -5.4],
        [7.4, -5.4],
        [-8.8, 5.5],
        [8.8, 5.5],
      ],
      [
        [-7.2, -8.5],
        [7.2, -8.5],
        [-7.2, 0.0],
        [7.2, 0.0],
      ],
      [
        [-10.4, -3.5],
        [10.4, -3.5],
        [-6.4, 6.2],
        [6.4, 6.2],
      ],
      [
        [-8.2, -7.8],
        [8.2, -7.8],
        [-9.6, 2.2],
        [9.6, 2.2],
      ],
      [
        [-9.2, -6.8],
        [9.2, -6.8],
        [-9.2, -0.8],
        [9.2, -0.8],
        [-6.5, 6.4],
        [6.5, 6.4],
      ],
    ];
    const activePillars = pillarSets[cfg.isBossFloor ? 4 : layoutVariant];
    for (const [px, pz] of activePillars) {
      const col = new THREE.Mesh(
        layoutVariant % 2 === 1
          ? this.regChamberGeo(new THREE.CylinderGeometry(0.85, 0.95, 11.2, 8))
          : this.regChamberGeo(new THREE.BoxGeometry(1.5, 11.2, 1.5)),
        stoneMat,
      );
      col.position.set(cx + px, y + 5.6, cz + pz);
      const band = new THREE.Mesh(
        layoutVariant % 2 === 1
          ? this.regChamberGeo(new THREE.CylinderGeometry(1.02, 1.02, 0.35, 8))
          : this.regChamberGeo(new THREE.BoxGeometry(1.66, 0.35, 1.66)),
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

    // Twin glowing corridor braziers flanking the elevator approach
    for (const bx of [-4.4, 4.4]) {
      const brazierPed = new THREE.Mesh(
        this.regChamberGeo(new THREE.CylinderGeometry(0.35, 0.45, 1.1, 8)),
        stoneMat,
      );
      brazierPed.position.set(cx + bx, y + 0.55, cz + 9.2);
      const brazierFlame = new THREE.Mesh(
        this.regChamberGeo(new THREE.OctahedronGeometry(0.32, 0)),
        trimMat,
      );
      brazierFlame.position.set(cx + bx, y + 1.35, cz + 9.2);
      this.floorChamberGroup.add(brazierPed, brazierFlame);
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

    // Boss Throne on Floors 10, 20, 30, 40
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

    // Floor 31-40 Challenges (jump, speed, balance, combat, secret-room) & Active Traps
    this.buildRoomChallengesAndTraps(cfg, y, physics);

    // Spawn Monsters / Boss
    this.spawnFloorMonsters(cfg, y);

    if (this.guardian) {
      this.guardian.rig.root.visible = false;
      this.guardian.engaged = false;
    }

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
    } else if (cfg.secret.kind === 'secret-door') {
      this.secretDoorOpened = alreadyClaimed;
      const chestBase = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.25, 0.62, 0.85)),
        woodMat,
      );
      chestBase.position.y = 0.31;
      const chestBand = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.3, 0.14, 0.9)),
        goldMat,
      );
      chestBand.position.y = 0.48;
      const chestLid = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(1.28, 0.28, 0.88)),
        goldMat,
      );
      chestLid.position.set(0, 0.72, 0);
      if (alreadyClaimed) {
        chestLid.rotation.x = -0.85;
        chestLid.position.set(0, 0.9, -0.25);
      }
      group.add(chestBase, chestBand, chestLid);
      this.secretChestLid = chestLid;

      const doorFrameMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e1b2e,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.75,
          roughness: 0.4,
          metalness: 0.65,
        }),
      );
      const doorPortalMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: 0x312e81,
          emissive: cfg.accentHex,
          emissiveIntensity: 1.15,
          roughness: 0.25,
          metalness: 0.5,
        }),
      );
      const frame = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(2.8, 3.6, 0.42)),
        doorFrameMat,
      );
      frame.position.set(0, 1.8, 0);
      const doorPanel = new THREE.Mesh(
        this.regChamberGeo(new THREE.BoxGeometry(2.1, 3.1, 0.48)),
        doorPortalMat,
      );
      doorPanel.position.set(0, 1.65, 0);
      doorPanel.visible = !alreadyClaimed;
      group.add(frame, doorPanel);
      this.secretDoorMesh = doorPanel;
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

  private getChallengeChestColorHex(rarity: CitadelChallengeSpec['chestRarity']): number {
    if (rarity === 'secret') return 0xf43f5e;
    if (rarity === 'legendary') return 0xfbbf24;
    if (rarity === 'epic') return 0xa855f7;
    return 0x38bdf8;
  }

  private buildRoomChallengesAndTraps(
    cfg: CitadelFloorConfig,
    floorY: number,
    physics: CollisionWorld,
  ): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;
    const claimedSet = new Set(this.state.claimedChallengeIds ?? []);

    if (cfg.challenges && cfg.challenges.length > 0) {
      const platMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: 0x1c2135,
          roughness: 0.56,
          metalness: 0.35,
        }),
      );
      const platTrimMat = this.regChamberMat(
        new THREE.MeshStandardMaterial({
          color: cfg.accentHex,
          emissive: cfg.accentHex,
          emissiveIntensity: 0.95,
          roughness: 0.25,
        }),
      );

      for (const spec of cfg.challenges) {
        if (spec.platforms) {
          for (const p of spec.platforms) {
            const px = cx + p.localOffset[0];
            const py = floorY + p.localOffset[1];
            const pz = cz + p.localOffset[2];
            const [pw, ph, pd] = p.size;
            const mesh = new THREE.Mesh(this.regChamberGeo(new THREE.BoxGeometry(pw, ph, pd)), platMat);
            mesh.position.set(px, py - ph * 0.5, pz);
            mesh.receiveShadow = true;
            const rim = new THREE.Mesh(
              this.regChamberGeo(new THREE.BoxGeometry(pw + 0.08, 0.08, pd + 0.08)),
              platTrimMat,
            );
            rim.position.set(px, py - 0.04, pz);
            this.floorChamberGroup.add(mesh, rim);
            physics.addCenteredBox(
              px,
              py - ph * 0.5,
              pz,
              pw,
              ph,
              pd,
              'platform',
              'stone',
              'citadel-active-floor',
            );
          }
        }

        const chestPos = new THREE.Vector3(
          cx + spec.chestOffset[0],
          floorY + spec.chestOffset[1],
          cz + spec.chestOffset[2],
        );
        const claimed = claimedSet.has(spec.id);
        const chestHex = this.getChallengeChestColorHex(spec.chestRarity);

        const chestBodyMat = this.regChamberMat(
          new THREE.MeshStandardMaterial({
            color: 0x1e1b2e,
            roughness: 0.45,
            metalness: 0.65,
          }),
        );
        const chestTrimMat = this.regChamberMat(
          new THREE.MeshStandardMaterial({
            color: chestHex,
            emissive: chestHex,
            emissiveIntensity: 0.85,
            roughness: 0.25,
            metalness: 0.82,
          }),
        );

        const cGroup = new THREE.Group();
        cGroup.position.copy(chestPos);
        const cBase = new THREE.Mesh(
          this.regChamberGeo(new THREE.BoxGeometry(1.35, 0.66, 0.92)),
          chestBodyMat,
        );
        cBase.position.y = 0.33;
        const cBand = new THREE.Mesh(
          this.regChamberGeo(new THREE.BoxGeometry(1.4, 0.16, 0.96)),
          chestTrimMat,
        );
        cBand.position.y = 0.5;
        const lidMesh = new THREE.Mesh(
          this.regChamberGeo(new THREE.BoxGeometry(1.38, 0.3, 0.94)),
          chestTrimMat,
        );
        lidMesh.position.set(0, 0.76, 0);
        if (claimed) {
          lidMesh.rotation.x = -0.85;
          lidMesh.position.set(0, 0.95, -0.25);
        }
        cGroup.add(cBase, cBand, lidMesh);

        let lockAuraMesh: THREE.Mesh | null = null;
        if (!claimed && (spec.guardedByFloorMobs || spec.kind === 'speed')) {
          const lockMat = this.regChamberMat(
            new THREE.MeshBasicMaterial({
              color: spec.kind === 'speed' ? 0x38bdf8 : 0xef4444,
              transparent: true,
              opacity: 0.42,
              wireframe: true,
            }),
          );
          lockAuraMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.OctahedronGeometry(1.15, 0)),
            lockMat,
          );
          lockAuraMesh.position.y = 0.75;
          cGroup.add(lockAuraMesh);
        }
        this.floorChamberGroup.add(cGroup);

        let startPadPos: THREE.Vector3 | null = null;
        let startCrystalMesh: THREE.Mesh | null = null;
        if (spec.kind === 'speed' && spec.startOffset) {
          startPadPos = new THREE.Vector3(
            cx + spec.startOffset[0],
            floorY + spec.startOffset[1],
            cz + spec.startOffset[2],
          );
          const padRing = new THREE.Mesh(
            this.regChamberGeo(new THREE.RingGeometry(0.95, 1.35, 24)),
            this.regChamberMat(
              new THREE.MeshBasicMaterial({
                color: 0x22d3ee,
                transparent: true,
                opacity: 0.78,
                side: THREE.DoubleSide,
              }),
            ),
          );
          padRing.rotation.x = -Math.PI / 2;
          padRing.position.set(startPadPos.x, startPadPos.y + 0.05, startPadPos.z);
          startCrystalMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.OctahedronGeometry(0.4, 0)),
            this.regChamberMat(
              new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: 0x06b6d4,
                emissiveIntensity: 1.4,
              }),
            ),
          );
          startCrystalMesh.position.set(startPadPos.x, startPadPos.y + 1.25, startPadPos.z);
          this.floorChamberGroup.add(padRing, startCrystalMesh);
        }

        this.challengeRuntimes.push({
          spec,
          chestPos,
          startPadPos,
          lidMesh,
          lockAuraMesh,
          startCrystalMesh,
          claimed,
          speedActive: false,
          speedRemaining: spec.speedTimerSec ?? 10,
        });
      }
    }

    if (cfg.traps && cfg.traps.length > 0) {
      for (const spec of cfg.traps) {
        const worldPos = new THREE.Vector3(
          cx + spec.localOffset[0],
          floorY + spec.localOffset[1],
          cz + spec.localOffset[2],
        );

        const trapColor =
          spec.kind === 'laser' ? 0xf43f5e : spec.kind === 'flame' ? 0xf97316 : 0xe11d48;

        const telegraphMat = this.regChamberMat(
          new THREE.MeshBasicMaterial({
            color: trapColor,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        const hazardMat = this.regChamberMat(
          new THREE.MeshBasicMaterial({
            color: trapColor,
            transparent: true,
            opacity: 0.88,
            toneMapped: false,
          }),
        );

        let telegraphMesh: THREE.Mesh;
        let hazardMesh: THREE.Mesh;

        if (spec.kind === 'laser') {
          const len = spec.length ?? 12;
          telegraphMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.PlaneGeometry(0.45, len)),
            telegraphMat,
          );
          telegraphMesh.rotation.x = -Math.PI / 2;
          telegraphMesh.rotation.z = -(spec.yaw ?? 0);
          telegraphMesh.position.set(worldPos.x, worldPos.y + 0.05, worldPos.z);

          hazardMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.BoxGeometry(0.32, 0.32, len)),
            hazardMat,
          );
          hazardMesh.rotation.y = spec.yaw ?? 0;
          hazardMesh.position.set(worldPos.x, worldPos.y + 0.95, worldPos.z);
        } else if (spec.kind === 'flame') {
          telegraphMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.RingGeometry(spec.radius * 0.45, spec.radius, 24)),
            telegraphMat,
          );
          telegraphMesh.rotation.x = -Math.PI / 2;
          telegraphMesh.position.set(worldPos.x, worldPos.y + 0.05, worldPos.z);

          hazardMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.CylinderGeometry(spec.radius * 0.72, spec.radius * 0.9, 3.2, 16)),
            hazardMat,
          );
          hazardMesh.position.set(worldPos.x, worldPos.y + 1.6, worldPos.z);
        } else {
          telegraphMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.CircleGeometry(spec.radius, 20)),
            telegraphMat,
          );
          telegraphMesh.rotation.x = -Math.PI / 2;
          telegraphMesh.position.set(worldPos.x, worldPos.y + 0.05, worldPos.z);

          hazardMesh = new THREE.Mesh(
            this.regChamberGeo(new THREE.ConeGeometry(spec.radius * 0.85, 2.1, 8)),
            hazardMat,
          );
          hazardMesh.position.set(worldPos.x, worldPos.y + 1.05, worldPos.z);
        }

        hazardMesh.visible = false;
        this.floorChamberGroup.add(telegraphMesh, hazardMesh);
        this.trapRuntimes.push({
          spec,
          worldPos,
          hazardMesh,
          telegraphMesh,
          hitCooldown: 0,
        });
      }
    }
  }

  private spawnFloorMonsters(cfg: CitadelFloorConfig, floorY: number): void {
    const cx = CITADEL_CENTER.x;
    const cz = CITADEL_CENTER.z;
    const count = cfg.monsterCount;
    const isSasukeBoss30 = cfg.monsterArchetype === 'sasuke-sss-plus';
    const isFoundingBoss40 = cfg.monsterArchetype === 'founding-titan-40';
    const isNocturneBoss50 = cfg.monsterArchetype === 'nocturne-lord-50';
    const scale =
      isNocturneBoss50
        ? 2.35
        : isSasukeBoss30 || isFoundingBoss40
          ? 1.0
          : cfg.isBossFloor
            ? cfg.floor === 20
              ? 2.15
              : 1.78
            : cfg.floor >= 41
              ? 1.62 + Math.min(0.32, (cfg.floor - 41) * 0.035)
              : cfg.floor >= 31
                ? 1.5 + Math.min(0.28, (cfg.floor - 31) * 0.03)
                : cfg.floor >= 21
                  ? 1.28 + (cfg.floor - 21) * 0.04
                  : 1.0 + (cfg.floor % 4) * 0.06;
    const hpBarScale = isNocturneBoss50
      ? 3.45
      : isFoundingBoss40
        ? 4.2
        : isSasukeBoss30
          ? 2.1
          : scale;
    const aiTier = cfg.monsterAiTier ?? 0;

    for (let i = 0; i < count; i++) {
      const variant =
        cfg.floorMobs && cfg.floorMobs.length > 0
          ? cfg.floorMobs[i % cfg.floorMobs.length]
          : null;
      const mobArchetype = variant?.archetype ?? cfg.monsterArchetype;
      const mobSourceEnemyId = variant?.sourceEnemyId ?? cfg.sourceEnemyId;
      const mobNameAr = variant?.nameAr ?? cfg.monsterNameAr;
      const mobNameEn = variant?.nameEn ?? cfg.monsterNameEn;
      const mobRank = variant?.rank ?? cfg.monsterRank;
      const mobHp = variant?.hp ?? cfg.monsterHp;
      const mobRawDamage = variant?.rawDamage ?? cfg.monsterRawDamage;
      const mobSpeed = variant?.speed ?? cfg.monsterSpeed;
      const mobAccentHex = variant?.accentHex ?? cfg.accentHex;

      const customRig = createCitadelMonsterVisualRig(mobArchetype, mobAccentHex);
      const rig: EnemyVisualRig | CitadelMonsterVisualRig =
        customRig ?? createEnemyVisualRig(mobSourceEnemyId, this.textures);
      rig.root.scale.setScalar(scale);

      const spreadX =
        count === 1 ? 0 : (i - (count - 1) * 0.5) * (count >= 6 ? 4.2 : 5.2);
      const spawnZ = cfg.isBossFloor ? cz - 7.5 : cz - 4.0 + (i % 2) * 3.6;
      const spawnX = cx + spreadX;

      rig.root.position.set(spawnX, floorY, spawnZ);
      rig.root.rotation.y = 0;

      // Add rank aura halo ring on floor & boss sovereign crown halo so rank/tier is unmistakable
      const auraGeo = this.regChamberGeo(new THREE.TorusGeometry(0.62, 0.04, 6, 20));
      const auraMat = this.regChamberMat(
        new THREE.MeshBasicMaterial({ color: mobAccentHex, transparent: true, opacity: 0.72 }),
      );
      if (!customRig) {
        const auraRing = new THREE.Mesh(auraGeo, auraMat);
        auraRing.rotation.x = Math.PI / 2;
        auraRing.position.y = 0.08;
        rig.root.add(auraRing);
      }

      if (cfg.isBossFloor && !isSasukeBoss30 && !isFoundingBoss40 && !isNocturneBoss50) {
        const crownHalo = new THREE.Mesh(
          this.regChamberGeo(new THREE.TorusGeometry(0.32, 0.032, 6, 18)),
          auraMat,
        );
        crownHalo.rotation.x = Math.PI / 2;
        crownHalo.position.y = 1.98;
        rig.root.add(crownHalo);
      }

      this.mobsGroup.add(rig.root);

      let telegraphRing: THREE.Mesh | null = null;
      let telegraphLine: THREE.Mesh | null = null;
      if (aiTier >= 1) {
        const ringMat = this.regChamberMat(
          new THREE.MeshBasicMaterial({
            color: aiTier >= 21 ? 0xf43f5e : mobAccentHex,
            transparent: true,
            opacity: aiTier >= 21 ? 0.68 : 0.58,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        telegraphRing = new THREE.Mesh(
          this.regChamberGeo(new THREE.RingGeometry(0.55, 1.0, 28)),
          ringMat,
        );
        telegraphRing.rotation.x = -Math.PI / 2;
        telegraphRing.visible = false;
        this.floorChamberGroup.add(telegraphRing);

        const lineMat = this.regChamberMat(
          new THREE.MeshBasicMaterial({
            color: aiTier >= 21 ? 0xf59e0b : mobAccentHex,
            transparent: true,
            opacity: aiTier >= 21 ? 0.58 : 0.48,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        telegraphLine = new THREE.Mesh(
          this.regChamberGeo(new THREE.PlaneGeometry(1.35, 7.6)),
          lineMat,
        );
        telegraphLine.rotation.x = -Math.PI / 2;
        telegraphLine.visible = false;
        this.floorChamberGroup.add(telegraphLine);
      }

      const mobId = `citadel-mob-f${cfg.floor}-r${this.floorRunSeq}-${i}`;
      this.liveMobs.push({
        id: mobId,
        killInstanceKey: `citadel-kill-f${cfg.floor}-r${this.floorRunSeq}-${i}`,
        nameAr: mobNameAr,
        nameEn: mobNameEn,
        rank: mobRank,
        isBoss: cfg.isBossFloor,
        sourceEnemyId: mobSourceEnemyId,
        hp: mobHp,
        maxHp: mobHp,
        rawDamage: mobRawDamage,
        speed: mobSpeed,
        accentHex: mobAccentHex,
        pos: new THREE.Vector3(spawnX, floorY, spawnZ),
        yaw: 0,
        attackCooldown: isNocturneBoss50 ? 1.45 : 0.8 + i * 0.25,
        hitFlashTimer: 0,
        walkPhase: i * 1.1,
        alive: true,
        defeatTimer: 0,
        remnantSpawned: false,
        rig,
        baseScale: scale,
        hpBarScale,
        aiTier,
        aiState: 'chase',
        aiTimer: 0,
        specialCooldown: isNocturneBoss50 ? 2.1 : aiTier >= 10 ? 1.5 : 1.8 + i * 0.65,
        evadeCooldown: 1.5 + i * 0.4,
        bossPhase: 1,
        skillStep: i % 3,
        dashHitDone: false,
        dashDir: new THREE.Vector3(0, 0, 1),
        aoeCenter: new THREE.Vector3(spawnX, floorY, spawnZ),
        aoeRadius: 3.4,
        aoeDamageMult: 1.25,
        powerGlow: isNocturneBoss50 ? 1.6 : 0,
        entryTimer: isNocturneBoss50 ? 1.35 : 0,
        attackAnimTimer: 0,
        attackAnimDuration: 0.45,
        attackAnimKind: 'basic',
        hitRecoilTimer: 0,
        comboStep: 0,
        telegraphRing,
        telegraphLine,
      });
    }
    if (isNocturneBoss50) {
      this.setBanner('لورد الكسوف نوكتورن (250,000,000 HP) ينهض من الصدع الأبدي!', 4.2);
    }
  }

  private acquirePooledProjectileMesh(
    colorHex: number,
    radius: number,
  ): THREE.Mesh {
    if (!this.sharedProjGeo) {
      this.sharedProjGeo = this.regGeo(new THREE.SphereGeometry(1, 10, 8));
    }
    let mat = this.projMatPool.get(colorHex);
    if (!mat) {
      mat = this.regMat(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          toneMapped: false,
        }),
      );
      this.projMatPool.set(colorHex, mat);
    }
    const mesh = this.projMeshPool.pop() ?? new THREE.Mesh(this.sharedProjGeo, mat);
    mesh.material = mat;
    mesh.scale.setScalar(radius);
    mesh.visible = true;
    return mesh;
  }

  private releasePooledProjectileMesh(parent: THREE.Group, mesh: THREE.Mesh): void {
    parent.remove(mesh);
    mesh.visible = false;
    if (this.projMeshPool.length < 48) {
      this.projMeshPool.push(mesh);
    }
  }

  private spawnCitadelProjectile(
    origin: THREE.Vector3,
    dirX: number,
    dirZ: number,
    speed: number,
    damage: number,
    colorHex: number,
    attackerNameAr: string,
    radius = 0.42,
  ): void {
    const mesh = this.acquirePooledProjectileMesh(colorHex, radius);
    mesh.position.set(origin.x, origin.y + 1.25, origin.z);
    this.floorChamberGroup.add(mesh);
    this.projectiles.push({
      mesh,
      vel: new THREE.Vector3(dirX * speed, 0, dirZ * speed),
      life: 3.2,
      radius: radius + 0.55,
      damage,
      attackerNameAr,
      accentHex: colorHex,
    });
  }

  private setBanner(msg: string, duration = 4.2): void {
    this.bannerTextAr = msg;
    this.bannerTimer = duration;
  }

  private updateGuardianLobby(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    combatVfx: CombatVfxSystem,
    callbacks: CitadelDropCallbacks,
  ): void {
    const g = this.guardian;
    if (!g) return;

    // Update lobby guardian projectiles
    for (let pIdx = this.lobbyProjectiles.length - 1; pIdx >= 0; pIdx--) {
      const proj = this.lobbyProjectiles[pIdx];
      proj.life -= dt;
      proj.mesh.position.addScaledVector(proj.vel, dt);
      const hitDist = Math.hypot(
        playerPos.x - proj.mesh.position.x,
        playerPos.z - proj.mesh.position.z,
      );
      if (hitDist <= proj.radius && Math.abs(playerPos.y - 0.25) <= 2.8) {
        combatVfx.spawnHitSparks(playerPos, 'special', proj.accentHex);
        callbacks.onDamagePlayer(proj.damage, proj.attackerNameAr, proj.accentHex);
        this.releasePooledProjectileMesh(this.exteriorGroup, proj.mesh);
        this.lobbyProjectiles.splice(pIdx, 1);
        continue;
      }
      if (proj.life <= 0) {
        this.releasePooledProjectileMesh(this.exteriorGroup, proj.mesh);
        this.lobbyProjectiles.splice(pIdx, 1);
      }
    }

    if (!g.alive) {
      g.respawnTimer -= dt;
      if (g.respawnTimer <= 0) {
        g.alive = true;
        g.hp = g.maxHp;
        g.engaged = false;
        g.pos.copy(g.homePos);
        g.rig.setFade(1);
        g.rig.root.rotation.x = 0;
        g.rig.root.position.copy(g.pos);
        g.rig.root.visible = this.state.currentFloor <= 0;
      }
      return;
    }

    g.rig.root.visible = this.state.currentFloor <= 0;
    if (this.state.currentFloor > 0) return;

    if (g.hitFlashTimer > 0) g.hitFlashTimer = Math.max(0, g.hitFlashTimer - dt);
    if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
    if (g.specialCooldown > 0) g.specialCooldown = Math.max(0, g.specialCooldown - dt);
    g.powerGlow = Math.max(0.35, g.powerGlow - dt * 1.1);

    const insideCitadel = this.isInsideCitadelGroundOrTower(playerPos);
    if (!insideCitadel && g.engaged) {
      g.engaged = false;
      g.hp = g.maxHp;
    }

    const dx = playerPos.x - g.pos.x;
    const dz = playerPos.z - g.pos.z;
    const dist = Math.hypot(dx, dz);

    if (g.engaged) {
      if (dist > 3.6) {
        const move = Math.min(dist - 3.0, g.speed * dt);
        g.pos.x = THREE.MathUtils.clamp(
          g.pos.x + (dx / dist) * move,
          CITADEL_CENTER.x - 14.5,
          CITADEL_CENTER.x + 14.5,
        );
        g.pos.z = THREE.MathUtils.clamp(
          g.pos.z + (dz / dist) * move,
          CITADEL_CENTER.z - 12.5,
          CITADEL_CENTER.z + 12.5,
        );
        g.walkPhase += dt * g.speed * 2.2;
        const swing = Math.sin(g.walkPhase) * 0.5;
        g.rig.leftLeg.rotation.x = swing;
        g.rig.rightLeg.rotation.x = -swing;
        g.rig.leftArm.rotation.x = -swing * 0.6;
        g.rig.rightArm.rotation.x = swing * 0.6;
      } else {
        g.rig.leftLeg.rotation.x = 0;
        g.rig.rightLeg.rotation.x = 0;
        if (g.attackCooldown <= 0) {
          g.attackCooldown = 1.15;
          g.rig.rightArm.rotation.x = -1.4;
          combatVfx.spawnHitSparks(playerPos, 'special', 0x38bdf8);
          callbacks.onDamagePlayer(g.rawDamage, g.nameAr, 0x38bdf8);
        } else {
          g.rig.rightArm.rotation.x *= 0.88;
        }
      }

      if (g.specialCooldown <= 0 && dist <= 16) {
        g.specialCooldown = 2.6;
        g.powerGlow = 1.45;
        const nx = dist > 0.05 ? dx / dist : 0;
        const nz = dist > 0.05 ? dz / dist : 1;
        g.skillStep = (g.skillStep + 1) % 2;
        if (g.skillStep === 0) {
          for (const ang of [-0.32, 0, 0.32]) {
            const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
            const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
            const mesh = this.acquirePooledProjectileMesh(0x38bdf8, 0.42);
            mesh.position.set(g.pos.x, 1.5, g.pos.z);
            this.exteriorGroup.add(mesh);
            this.lobbyProjectiles.push({
              mesh,
              vel: new THREE.Vector3(rx * 12.5, 0, rz * 12.5),
              life: 2.2,
              radius: 1.0,
              damage: Math.round(g.rawDamage * 0.82),
              attackerNameAr: g.nameAr,
              accentHex: 0x38bdf8,
            });
          }
          this.setBanner('حارس القلعة الأبدي: قصف السيادة السماوية!', 2.2);
        } else if (dist <= 6.2) {
          combatVfx.spawnHitSparks(g.pos, 'special', 0x6366f1);
          callbacks.onDamagePlayer(Math.round(g.rawDamage * 1.25), g.nameAr, 0x6366f1);
          this.setBanner('حارس القلعة الأبدي: موجة تطهير البهو!', 2.2);
        }
      }
      if (dist > 0.05) g.yaw = Math.atan2(dx, dz);
    } else {
      // Calm watch stance patrolling slightly around home post
      const returnDist = g.pos.distanceTo(g.homePos);
      if (returnDist > 0.4) {
        const dir = this._tmpVec.copy(g.homePos).sub(g.pos).normalize();
        g.pos.addScaledVector(dir, g.speed * 0.8 * dt);
        g.yaw = Math.atan2(dir.x, dir.z);
      } else {
        g.pos.x = g.homePos.x + Math.sin(elapsed * 0.55) * 1.2;
        g.pos.z = g.homePos.z + Math.cos(elapsed * 0.4) * 0.6;
        g.yaw = insideCitadel && dist > 0.1 ? Math.atan2(dx, dz) : Math.PI * 0.22;
      }
      g.rig.leftLeg.rotation.x = 0;
      g.rig.rightLeg.rotation.x = 0;
      g.rig.leftArm.rotation.x = 0;
      g.rig.rightArm.rotation.x = 0;
      g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.05 * dt);
    }

    g.rig.root.position.copy(g.pos);
    g.rig.root.rotation.y = g.yaw;
    g.rig.updateExtra?.(elapsed, dt, g.engaged || dist < 12, g.powerGlow);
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
    this.exteriorTowerGroup.visible = this.state.currentFloor <= 0;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) this.bannerTextAr = null;
    }

    const cfg = this.activeFloorConfig;
    const inGround = this.state.currentFloor <= 0;
    const distSqFromCitadel =
      (playerPos.x - CITADEL_CENTER.x) * (playerPos.x - CITADEL_CENTER.x) +
      (playerPos.z - CITADEL_CENTER.z) * (playerPos.z - CITADEL_CENTER.z);
    const farOutsideCitadel =
      inGround &&
      distSqFromCitadel > 95 * 95 &&
      !this.guardian?.engaged &&
      this.lobbyProjectiles.length === 0;

    if (farOutsideCitadel) {
      if (this.summitBeaconRing) {
        this.summitBeaconRing.rotation.z = elapsed * 0.45;
      }
      if (this.guardian && !this.guardian.alive) {
        this.guardian.respawnTimer -= dt;
        if (this.guardian.respawnTimer <= 0) {
          this.updateGuardianLobby(dt, elapsed, playerPos, combatVfx, callbacks);
        }
      }
      return;
    }

    // Ambient rotation & gentle brazier pulse
    if (this.summitBeaconRing) {
      this.summitBeaconRing.rotation.z = elapsed * 0.45;
    }
    if (this.lobbyElevatorRing) {
      this.lobbyElevatorRing.rotation.z = -elapsed * 0.85;
    }
    if (this.gateFlameMeshes.length > 0 && inGround) {
      for (let i = 0; i < this.gateFlameMeshes.length; i++) {
        const f = this.gateFlameMeshes[i];
        f.rotation.y = elapsed * 1.4 + i;
        f.scale.y = 0.92 + Math.sin(elapsed * 4.5 + i * 1.1) * 0.14;
      }
    }
    if (this.floorElevatorRing) {
      this.floorElevatorRing.rotation.z = -elapsed * 1.1;
    }
    if (this.secretPuzzleOrb) {
      this.secretPuzzleOrb.rotation.y = elapsed * 1.8;
      this.secretPuzzleOrb.position.y = 1.75 + Math.sin(elapsed * 2.6) * 0.14;
    }

    // Update independent Citadel Guardian in lobby
    this.updateGuardianLobby(dt, elapsed, playerPos, combatVfx, callbacks);

    if (inGround || !cfg) return;

    const floorY = getCitadelFloorElevation(cfg.floor);
    const allMobsDead = this.liveMobs.length > 0 && this.liveMobs.every((m) => !m.alive);

    // Update Floor 31-40 challenges (speed timer + lock aura visibility)
    for (let cIdx = 0; cIdx < this.challengeRuntimes.length; cIdx++) {
      const ch = this.challengeRuntimes[cIdx];
      if (ch.startCrystalMesh) {
        ch.startCrystalMesh.rotation.y = elapsed * 2.2;
        ch.startCrystalMesh.position.y =
          (ch.startPadPos?.y ?? floorY) + 1.2 + Math.sin(elapsed * 3.0) * 0.16;
      }
      if (ch.lockAuraMesh) {
        ch.lockAuraMesh.rotation.y = elapsed * 1.8;
        if (ch.claimed) {
          ch.lockAuraMesh.visible = false;
        } else if (ch.spec.guardedByFloorMobs) {
          ch.lockAuraMesh.visible = !allMobsDead;
        } else if (ch.spec.kind === 'speed') {
          ch.lockAuraMesh.visible = !ch.speedActive;
        }
      }
      if (!ch.claimed && ch.speedActive) {
        ch.speedRemaining -= dt;
        if (ch.speedRemaining <= 0) {
          ch.speedActive = false;
          ch.speedRemaining = ch.spec.speedTimerSec ?? 10;
          this.setBanner('انتهى وقت تحدي السرعة! أعد التفعيل من نقطة الانطلاق.', 2.8);
        }
      }
    }

    // Update Floor 31-40 active traps (spike, flame, laser)
    for (let tIdx = 0; tIdx < this.trapRuntimes.length; tIdx++) {
      const tr = this.trapRuntimes[tIdx];
      if (tr.hitCooldown > 0) tr.hitCooldown = Math.max(0, tr.hitCooldown - dt);
      const cyclePos =
        ((elapsed + (tr.spec.phaseOffset ?? 0)) % tr.spec.cycleSec) / tr.spec.cycleSec;
      const isActive = cyclePos < tr.spec.activeFrac;
      tr.hazardMesh.visible = isActive;
      const teleMat = tr.telegraphMesh.material as THREE.MeshBasicMaterial;
      teleMat.opacity = isActive ? 0.72 : 0.2 + Math.sin(elapsed * 8) * 0.12;

      if (isActive && tr.hitCooldown <= 0 && Math.abs(playerPos.y - tr.worldPos.y) <= 2.3) {
        let hit = false;
        if (tr.spec.kind === 'laser') {
          const yaw = tr.spec.yaw ?? 0;
          const dirX = Math.sin(yaw);
          const dirZ = Math.cos(yaw);
          const halfLen = (tr.spec.length ?? 12) * 0.5;
          const relX = playerPos.x - tr.worldPos.x;
          const relZ = playerPos.z - tr.worldPos.z;
          const proj = THREE.MathUtils.clamp(relX * dirX + relZ * dirZ, -halfLen, halfLen);
          const closestX = tr.worldPos.x + dirX * proj;
          const closestZ = tr.worldPos.z + dirZ * proj;
          hit = Math.hypot(playerPos.x - closestX, playerPos.z - closestZ) <= tr.spec.radius;
        } else {
          hit =
            Math.hypot(playerPos.x - tr.worldPos.x, playerPos.z - tr.worldPos.z) <=
            tr.spec.radius;
        }
        if (hit) {
          tr.hitCooldown = 0.9;
          combatVfx.spawnHitSparks(playerPos, 'special', 0xef4444);
          const trapLabel =
            tr.spec.kind === 'laser'
              ? 'فخ شعاع الليزر'
              : tr.spec.kind === 'flame'
                ? 'فخ لهب الهاوية'
                : 'فخ الأشواك القاتلة';
          callbacks.onDamagePlayer(tr.spec.damage, trapLabel, 0xef4444);
        }
      }
    }

    // Update active chamber projectiles (Floors 21-40)
    for (let pIdx = this.projectiles.length - 1; pIdx >= 0; pIdx--) {
      const proj = this.projectiles[pIdx];
      proj.life -= dt;
      proj.mesh.position.addScaledVector(proj.vel, dt);
      const outOfBounds =
        proj.mesh.position.x < CITADEL_CHAMBER_BOUNDS.minX ||
        proj.mesh.position.x > CITADEL_CHAMBER_BOUNDS.maxX ||
        proj.mesh.position.z < CITADEL_CHAMBER_BOUNDS.minZ ||
        proj.mesh.position.z > CITADEL_CHAMBER_BOUNDS.maxZ;
      const hitDist = Math.hypot(
        playerPos.x - proj.mesh.position.x,
        playerPos.z - proj.mesh.position.z,
      );
      if (hitDist <= proj.radius && Math.abs(playerPos.y - floorY) <= 2.8) {
        combatVfx.spawnHitSparks(playerPos, 'special', proj.accentHex);
        callbacks.onDamagePlayer(proj.damage, proj.attackerNameAr, proj.accentHex);
        this.releasePooledProjectileMesh(this.floorChamberGroup, proj.mesh);
        this.projectiles.splice(pIdx, 1);
        continue;
      }
      if (proj.life <= 0 || outOfBounds) {
        this.releasePooledProjectileMesh(this.floorChamberGroup, proj.mesh);
        this.projectiles.splice(pIdx, 1);
      }
    }

    // Precompute alive mob index map for group siege / encirclement in Floors 31-39
    const aliveMobIndices: number[] = [];
    for (let k = 0; k < this.liveMobs.length; k++) {
      if (this.liveMobs[k].alive) aliveMobIndices.push(k);
    }

    for (let i = 0; i < this.liveMobs.length; i++) {
      const mob = this.liveMobs[i];

      if (!mob.alive) {
        if (mob.telegraphRing) mob.telegraphRing.visible = false;
        if (mob.telegraphLine) mob.telegraphLine.visible = false;
        const customDeathRig = mob.rig as CitadelMonsterVisualRig;
        const deathDur = mob.sourceEnemyId === 'citadel-boss-50' ? 1.45 : 0.85;
        if (mob.defeatTimer < deathDur + 0.35) {
          mob.defeatTimer += dt;
          const p = Math.min(1, mob.defeatTimer / deathDur);
          if (customDeathRig.updateCombatAnim) {
            customDeathRig.updateCombatAnim('death', p, elapsed, mob.comboStep);
          } else {
            mob.rig.root.rotation.x = p * (Math.PI * 0.45);
          }
          mob.rig.setFade(Math.max(0.15, 1 - p * 0.85));
          if (p >= 1) {
            mob.rig.root.visible = false;
          }
        }
        continue;
      }

      const customRig = mob.rig as CitadelMonsterVisualRig;
      if (mob.hitFlashTimer > 0) {
        mob.hitFlashTimer = Math.max(0, mob.hitFlashTimer - dt);
        if (customRig.setFlash) {
          customRig.setFlash(mob.hitFlashTimer > 0 ? 1 : 0);
        } else {
          const s = mob.baseScale * (1 + Math.sin(elapsed * 40) * 0.03);
          mob.rig.root.scale.setScalar(s);
        }
      } else if (!customRig.setFlash && mob.rig.root.scale.x !== mob.baseScale) {
        mob.rig.root.scale.setScalar(mob.baseScale);
      }

      if (mob.hitRecoilTimer > 0) {
        mob.hitRecoilTimer = Math.max(0, mob.hitRecoilTimer - dt);
      }
      if (mob.attackAnimTimer > 0) {
        mob.attackAnimTimer = Math.max(0, mob.attackAnimTimer - dt);
      }

      // Entry cinematic animation for Floor 50 Boss Nocturne
      if (mob.entryTimer > 0) {
        const wasFull = mob.entryTimer >= 1.34;
        mob.entryTimer = Math.max(0, mob.entryTimer - dt);
        if (wasFull) {
          callbacks.onCitadelBossSfx?.('entry');
          combatVfx.spawnHitSparks(mob.pos, 'special', mob.accentHex);
        }
        const entryProgress = 1 - mob.entryTimer / 1.35;
        if (customRig.updateExtra) {
          customRig.updateExtra(elapsed, dt, true, 1.5);
        }
        if (customRig.updateCombatAnim) {
          customRig.updateCombatAnim('entry', entryProgress, elapsed, 0);
        }
        if (mob.entryTimer <= 0) {
          callbacks.onCitadelBossSfx?.('heavy_slam');
          combatVfx.spawnHitSparks(mob.pos, 'special', 0xfacc15);
        }
        mob.rig.root.position.copy(mob.pos);
        mob.rig.root.rotation.y = mob.yaw;
        continue;
      }

      if (mob.attackCooldown > 0) {
        mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
      }
      if (mob.specialCooldown > 0) {
        mob.specialCooldown = Math.max(0, mob.specialCooldown - dt);
      }
      if (mob.evadeCooldown > 0) {
        mob.evadeCooldown = Math.max(0, mob.evadeCooldown - dt);
      }
      mob.powerGlow = Math.max(0, mob.powerGlow - dt * 1.25);

      const dx = playerPos.x - mob.pos.x;
      const dz = playerPos.z - mob.pos.z;
      const dist = Math.hypot(dx, dz);
      const isFounding40 = mob.sourceEnemyId === 'citadel-boss-40';
      const isNocturne50 = mob.sourceEnemyId === 'citadel-boss-50';
      const attackReach = isNocturne50
        ? 4.6
        : isFounding40
          ? 4.4
          : mob.isBoss
            ? 3.2
            : mob.aiTier >= 21
              ? 2.95
              : mob.aiTier >= 11
                ? 2.75
                : mob.aiTier >= 1
                  ? 2.55
                  : 2.35;

      // Floor 40 & Floor 50 Boss dynamic phase shifts!
      if (isFounding40 || isNocturne50) {
        const hpFrac = mob.hp / Math.max(1, mob.maxHp);
        const targetPhase: 1 | 2 | 3 = hpFrac <= 0.3 ? 3 : hpFrac <= 0.65 ? 2 : 1;
        if (targetPhase > mob.bossPhase) {
          mob.bossPhase = targetPhase;
          mob.powerGlow = 2.2;
          combatVfx.spawnHitSparks(mob.pos, 'special', isNocturne50 ? 0x14b8a6 : 0xf43f5e);
          if (isNocturne50) {
            callbacks.onCitadelBossSfx?.('skill_burst');
            this.setBanner(
              targetPhase === 2
                ? 'لورد الكسوف نوكتورن: المرحلة الثانية — إيقاظ هالة الكسوف!'
                : 'لورد الكسوف نوكتورن: المرحلة النهائية — الكسوف الأبدي الكاسح!',
              4.2,
            );
          } else {
            this.setBanner(
              targetPhase === 2
                ? 'العملاق المؤسس: المرحلة الثانية — استيقاظ السلالة الغاضبة!'
                : 'العملاق المؤسس: المرحلة النهائية — الفناء المطلق!',
              4.0,
            );
          }
        }
      }

      const phaseSpeedMult = isNocturne50
        ? mob.bossPhase === 3
          ? 1.28
          : mob.bossPhase === 2
            ? 1.14
            : 1.0
        : isFounding40
          ? mob.bossPhase === 3
            ? 1.34
            : mob.bossPhase === 2
              ? 1.18
              : 1.0
          : 1.0;
      const effectiveSpeed = mob.speed * phaseSpeedMult;

      if (customRig.updateExtra) {
        customRig.updateExtra(
          elapsed,
          dt,
          dist < 16 || ((isFounding40 || isNocturne50) && mob.bossPhase > 1),
          mob.powerGlow + (isFounding40 || isNocturne50 ? (mob.bossPhase - 1) * 0.45 : 0),
        );
      }

      if (mob.aiTier >= 1) {
        // Multi-skill tactical AI for Floors 21-50
        if (mob.aiState === 'windup_aoe') {
          mob.aiTimer -= dt;
          mob.powerGlow = 1.35;
          if (customRig.updateCombatAnim) {
            const p = 1 - Math.max(0, mob.aiTimer) / 0.95;
            customRig.updateCombatAnim('heavy', p * 0.45, elapsed, mob.comboStep);
          } else {
            mob.rig.leftArm.rotation.x = -1.25;
            mob.rig.rightArm.rotation.x = -1.25;
          }
          if (mob.telegraphRing) {
            mob.telegraphRing.visible = true;
            mob.telegraphRing.position.set(mob.aoeCenter.x, floorY + 0.08, mob.aoeCenter.z);
            const pulse = 1 + Math.sin(elapsed * 22) * 0.04;
            mob.telegraphRing.scale.setScalar(mob.aoeRadius * pulse);
          }
          if (mob.aiTimer <= 0) {
            if (mob.telegraphRing) mob.telegraphRing.visible = false;
            combatVfx.spawnHitSparks(mob.aoeCenter, 'special', mob.accentHex);
            if (isNocturne50) {
              callbacks.onCitadelBossSfx?.('heavy_slam');
              mob.attackAnimKind = 'heavy';
              mob.attackAnimDuration = 0.48;
              mob.attackAnimTimer = 0.26;
            }
            const hitD = Math.hypot(playerPos.x - mob.aoeCenter.x, playerPos.z - mob.aoeCenter.z);
            if (hitD <= mob.aoeRadius + 0.4 && Math.abs(playerPos.y - floorY) <= 3.4) {
              callbacks.onDamagePlayer(
                Math.round(mob.rawDamage * mob.aoeDamageMult),
                mob.nameAr,
                mob.accentHex,
              );
            }
            mob.aiState = 'chase';
            mob.rig.leftArm.rotation.x = 0;
            mob.rig.rightArm.rotation.x = 0;
          }
        } else if (mob.aiState === 'windup_dash') {
          mob.aiTimer -= dt;
          mob.powerGlow = 1.45;
          mob.yaw = Math.atan2(mob.dashDir.x, mob.dashDir.z);
          if (customRig.updateCombatAnim) {
            customRig.updateCombatAnim('heavy', 0.28, elapsed, mob.comboStep);
          }
          if (mob.telegraphLine) {
            mob.telegraphLine.visible = true;
            mob.telegraphLine.position.set(
              mob.pos.x + mob.dashDir.x * 3.8,
              floorY + 0.08,
              mob.pos.z + mob.dashDir.z * 3.8,
            );
            mob.telegraphLine.rotation.z = -mob.yaw;
          }
          if (mob.aiTimer <= 0) {
            if (mob.telegraphLine) mob.telegraphLine.visible = false;
            mob.aiState = 'dash';
            mob.aiTimer = isNocturne50 ? 0.42 : isFounding40 ? 0.38 : 0.34;
            mob.dashHitDone = false;
            if (isNocturne50) {
              callbacks.onCitadelBossSfx?.('skill_burst');
            }
          }
        } else if (mob.aiState === 'dash') {
          mob.aiTimer -= dt;
          mob.powerGlow = 1.5;
          const dashSpeed =
            effectiveSpeed *
            (mob.aiTier === 30
              ? 3.45
              : mob.aiTier >= 21
                ? 3.2
                : mob.aiTier === 20
                  ? 3.6
                  : mob.aiTier === 10
                    ? 3.5
                    : mob.aiTier >= 11
                      ? 3.15
                      : 2.9);
          mob.pos.x = THREE.MathUtils.clamp(
            mob.pos.x + mob.dashDir.x * dashSpeed * dt,
            CITADEL_CHAMBER_BOUNDS.minX + 1.2,
            CITADEL_CHAMBER_BOUNDS.maxX - 1.2,
          );
          mob.pos.z = THREE.MathUtils.clamp(
            mob.pos.z + mob.dashDir.z * dashSpeed * dt,
            CITADEL_CHAMBER_BOUNDS.minZ + 1.2,
            CITADEL_CHAMBER_BOUNDS.maxZ - 1.2,
          );
          mob.pos.y = floorY;
          if (customRig.updateCombatAnim) {
            customRig.updateCombatAnim('basic', 0.55, elapsed, 0);
          } else {
            mob.rig.rightArm.rotation.x = -1.45;
          }
          if (
            !mob.dashHitDone &&
            Math.hypot(playerPos.x - mob.pos.x, playerPos.z - mob.pos.z) <=
              (isNocturne50 || isFounding40 ? 3.4 : 2.45)
          ) {
            mob.dashHitDone = true;
            combatVfx.spawnHitSparks(playerPos, 'special', mob.accentHex);
            callbacks.onDamagePlayer(
              Math.round(
                mob.rawDamage *
                  (mob.aiTier === 30
                    ? 1.48
                    : mob.aiTier >= 21
                      ? 1.32
                      : mob.aiTier === 20
                        ? 1.42
                        : mob.aiTier === 10
                          ? 1.28
                          : 1.2),
              ),
              mob.nameAr,
              mob.accentHex,
            );
          }
          if (mob.aiTimer <= 0) {
            mob.aiState = 'chase';
            mob.rig.rightArm.rotation.x = 0;
          }
        } else if (mob.aiState === 'evade') {
          mob.aiTimer -= dt;
          const evSpeed = effectiveSpeed * (mob.aiTier >= 11 ? 2.65 : 2.15);
          mob.pos.x = THREE.MathUtils.clamp(
            mob.pos.x + mob.dashDir.x * evSpeed * dt,
            CITADEL_CHAMBER_BOUNDS.minX + 1.2,
            CITADEL_CHAMBER_BOUNDS.maxX - 1.2,
          );
          mob.pos.z = THREE.MathUtils.clamp(
            mob.pos.z + mob.dashDir.z * evSpeed * dt,
            CITADEL_CHAMBER_BOUNDS.minZ + 1.2,
            CITADEL_CHAMBER_BOUNDS.maxZ - 1.2,
          );
          mob.pos.y = floorY;
          if (dist > 0.05) mob.yaw = Math.atan2(dx, dz);
          if (customRig.updateCombatAnim) {
            customRig.updateCombatAnim('walk', 0.5, elapsed, 0);
          }
          if (mob.aiTimer <= 0) mob.aiState = 'chase';
        } else {
          // Reactive evasion for Floors 31-50 when pressured at close range
          if (mob.aiTier >= 11 && mob.evadeCooldown <= 0 && dist <= attackReach + 0.9) {
            const nx = dist > 0.05 ? dx / dist : 0;
            const nz = dist > 0.05 ? dz / dist : 1;
            const sideSign = i % 2 === 0 ? 1 : -1;
            mob.evadeCooldown = isNocturne50
              ? 3.8
              : isFounding40
                ? 3.4
                : Math.max(2.2, 4.2 - (mob.aiTier - 10) * 0.1);
            mob.aiState = 'evade';
            mob.aiTimer = 0.34;
            mob.dashDir.set(-nz * sideSign - nx * 0.35, 0, nx * sideSign - nz * 0.35).normalize();
            mob.powerGlow = 0.85;
            mob.rig.root.position.copy(mob.pos);
            mob.rig.root.rotation.y = mob.yaw;
            continue;
          }

          // Chase + trigger tactical special skills
          if (mob.specialCooldown <= 0 && dist <= 18.5) {
            const nx = dist > 0.05 ? dx / dist : 0;
            const nz = dist > 0.05 ? dz / dist : 1;
            const step = mob.skillStep;
            mob.skillStep =
              (mob.skillStep + 1) %
              (mob.aiTier === 30 || mob.aiTier === 20 || mob.aiTier === 10 ? 5 : 4);

            if (mob.aiTier === 30) {
              // Floor 50 Boss: Nocturne Lord of the Eclipse — dodgeable telegraphed skills + SFX/VFX
              mob.specialCooldown =
                mob.bossPhase === 3 ? 1.85 : mob.bossPhase === 2 ? 2.15 : 2.55;
              if (step === 0) {
                // Heavy overhead cleave with clear ground ring warning so player can dodge!
                mob.aiState = 'windup_aoe';
                mob.aiTimer = mob.bossPhase === 3 ? 0.78 : 0.92;
                mob.aoeCenter.set(playerPos.x, floorY, playerPos.z);
                mob.aoeRadius = mob.bossPhase === 3 ? 5.6 : 4.8;
                mob.aoeDamageMult = mob.bossPhase === 3 ? 1.65 : 1.45;
                callbacks.onCitadelBossSfx?.('telegraph');
                this.setBanner('تحذير: لورد الكسوف يجهّز سحق الهاوية (راوغ الدائرة)!', 1.8);
              } else if (step === 1) {
                // Crescent Eclipse wave spread
                mob.powerGlow = 1.6;
                mob.attackAnimKind = 'skill';
                mob.attackAnimDuration = 0.52;
                mob.attackAnimTimer = 0.52;
                callbacks.onCitadelBossSfx?.('skill_burst');
                const spread =
                  mob.bossPhase === 3
                    ? [-0.52, -0.34, -0.17, 0, 0.17, 0.34, 0.52]
                    : mob.bossPhase === 2
                      ? [-0.4, -0.2, 0, 0.2, 0.4]
                      : [-0.28, 0, 0.28];
                for (const ang of spread) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    12.8 + mob.bossPhase * 1.1,
                    Math.round(mob.rawDamage * 0.92),
                    0x14b8a6,
                    mob.nameAr,
                    0.55,
                  );
                }
                this.setBanner('لورد الكسوف: شفرات الكسوف المتتابعة!', 1.8);
              } else if (step === 2) {
                // Telegraphed shadow dash cleave along clear ground line
                mob.aiState = 'windup_dash';
                mob.aiTimer = mob.bossPhase === 3 ? 0.68 : 0.82;
                mob.dashDir.set(nx, 0, nz);
                callbacks.onCitadelBossSfx?.('telegraph');
                this.setBanner('تحذير: انقضاض الكسوف السريع — تحرك جانباً!', 1.8);
              } else if (step === 3) {
                // Colossal center Eclipse Nova slam with clear 1.0s warning window
                mob.aiState = 'windup_aoe';
                mob.aiTimer = mob.bossPhase === 3 ? 0.84 : 1.02;
                mob.aoeCenter.copy(mob.pos);
                mob.aoeRadius = mob.bossPhase === 3 ? 7.6 : 6.6;
                mob.aoeDamageMult = mob.bossPhase === 3 ? 1.72 : 1.5;
                callbacks.onCitadelBossSfx?.('telegraph');
                this.setBanner('تحذير: انفجار الكسوف العظيم — ابتعد عن النطاق!', 1.8);
              } else {
                // Golden-Teal Eclipse Nova Orb Ring + Evasive Sidestep
                mob.powerGlow = 1.75;
                mob.attackAnimKind = 'skill';
                mob.attackAnimDuration = 0.5;
                mob.attackAnimTimer = 0.5;
                callbacks.onCitadelBossSfx?.('skill_burst');
                const orbCount = mob.bossPhase === 3 ? 10 : 8;
                for (let o = 0; o < orbCount; o++) {
                  const ang = (o / orbCount) * Math.PI * 2 + elapsed * 0.35;
                  this.spawnCitadelProjectile(
                    mob.pos,
                    Math.cos(ang),
                    Math.sin(ang),
                    11.2 + mob.bossPhase * 0.9,
                    Math.round(mob.rawDamage * 0.86),
                    o % 2 === 0 ? 0xfacc15 : 0x14b8a6,
                    mob.nameAr,
                    0.48,
                  );
                }
                mob.aiState = 'evade';
                mob.aiTimer = 0.38;
                const sign = Math.random() > 0.5 ? 1 : -1;
                mob.dashDir.set(-nz * sign, 0, nx * sign);
                this.setBanner('لورد الكسوف: دوامة النجوم المنكسفة!', 1.8);
              }
            } else if (mob.aiTier >= 21) {
              // Floors 41-49 (M -> N): Escalating multi-skill elites with dodgeable telegraphs
              mob.specialCooldown = Math.max(1.55, 2.35 - (mob.aiTier - 21) * 0.09);
              if (step === 0) {
                mob.aiState = 'windup_dash';
                mob.aiTimer = 0.58;
                mob.dashDir.set(nx, 0, nz);
                callbacks.onCitadelBossSfx?.('telegraph');
              } else if (step === 1) {
                mob.powerGlow = 1.3;
                const waveCount = mob.aiTier >= 27 ? 5 : 4;
                for (let w = 0; w < waveCount; w++) {
                  const ang = (w - (waveCount - 1) * 0.5) * 0.2;
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    12.6 + (mob.aiTier - 21) * 0.32,
                    Math.round(mob.rawDamage * 0.86),
                    mob.accentHex,
                    mob.nameAr,
                    0.46,
                  );
                }
              } else if (step === 2) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = 0.72;
                mob.aoeCenter.set(playerPos.x, floorY, playerPos.z);
                mob.aoeRadius = 4.2 + (mob.aiTier - 21) * 0.14;
                mob.aoeDamageMult = 1.38;
                callbacks.onCitadelBossSfx?.('telegraph');
              } else {
                mob.aiState = 'evade';
                mob.aiTimer = 0.34;
                const sign = i % 2 === 0 ? 1 : -1;
                mob.dashDir.set(-nz * sign, 0, nx * sign);
                this.spawnCitadelProjectile(
                  mob.pos,
                  nx,
                  nz,
                  13.6,
                  Math.round(mob.rawDamage * 0.9),
                  mob.accentHex,
                  mob.nameAr,
                  0.46,
                );
              }
            } else if (mob.aiTier === 20) {
              // Floor 40 Founding Titan multi-phase Boss AI
              mob.specialCooldown = mob.bossPhase === 3 ? 1.35 : mob.bossPhase === 2 ? 1.75 : 2.15;
              if (step === 0) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = mob.bossPhase === 3 ? 0.48 : 0.62;
                mob.aoeCenter.copy(mob.pos);
                mob.aoeRadius = mob.bossPhase === 3 ? 7.4 : 6.2;
                mob.aoeDamageMult = mob.bossPhase === 3 ? 1.48 : 1.28;
                this.setBanner('العملاق المؤسس: زلزال الانهيار الكوني!', 2.0);
              } else if (step === 1) {
                mob.powerGlow = 1.5;
                const spread =
                  mob.bossPhase === 3
                    ? [-0.55, -0.35, -0.17, 0, 0.17, 0.35, 0.55]
                    : mob.bossPhase === 2
                      ? [-0.42, -0.21, 0, 0.21, 0.42]
                      : [-0.28, 0, 0.28];
                for (const ang of spread) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    12.5 + mob.bossPhase * 1.4,
                    Math.round(mob.rawDamage * 0.9),
                    0xf43f5e,
                    mob.nameAr,
                    0.56,
                  );
                }
                this.setBanner('العملاق المؤسس: وابل اللعنة القرمزية!', 2.0);
              } else if (step === 2) {
                mob.aiState = 'windup_dash';
                mob.aiTimer = mob.bossPhase === 3 ? 0.38 : 0.48;
                mob.dashDir.set(nx, 0, nz);
                this.setBanner('العملاق المؤسس: اندفاع السحق السريع!', 2.0);
              } else if (step === 3) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = mob.bossPhase === 3 ? 0.52 : 0.68;
                mob.aoeCenter.set(playerPos.x, floorY, playerPos.z);
                mob.aoeRadius = mob.bossPhase >= 2 ? 5.2 : 4.2;
                mob.aoeDamageMult = mob.bossPhase === 3 ? 1.52 : 1.35;
                this.setBanner('العملاق المؤسس: عمود الجاذبية الساحق!', 2.0);
              } else {
                // Phase-adaptive nova burst + evasive sidestep
                mob.powerGlow = 1.6;
                const orbCount = mob.bossPhase === 3 ? 10 : 6;
                for (let o = 0; o < orbCount; o++) {
                  const ang = (o / orbCount) * Math.PI * 2 + elapsed * 0.4;
                  this.spawnCitadelProjectile(
                    mob.pos,
                    Math.cos(ang),
                    Math.sin(ang),
                    11.5 + mob.bossPhase,
                    Math.round(mob.rawDamage * 0.85),
                    0xfbbf24,
                    mob.nameAr,
                    0.46,
                  );
                }
                mob.aiState = 'evade';
                mob.aiTimer = 0.38;
                const sign = Math.random() > 0.5 ? 1 : -1;
                mob.dashDir.set(-nz * sign, 0, nx * sign);
                this.setBanner('العملاق المؤسس: انفجار الهالة الملكية!', 2.0);
              }
            } else if (mob.aiTier === 10) {
              // Floor 30 Sasuke Uchiha (SSS+) signature skill rotation
              mob.specialCooldown = 2.3;
              if (step === 0) {
                mob.aiState = 'windup_dash';
                mob.aiTimer = 0.5;
                mob.dashDir.set(nx, 0, nz);
                this.setBanner('ساسكي أوتشيها: تشيدوري الصاعقة!', 2.0);
              } else if (step === 1) {
                mob.powerGlow = 1.25;
                for (const ang of [-0.26, 0, 0.26]) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    11.5,
                    Math.round(mob.rawDamage * 0.85),
                    0xf97316,
                    mob.nameAr,
                    0.5,
                  );
                }
                this.setBanner('ساسكي أوتشيها: كرة اللهب العظيمة!', 2.0);
              } else if (step === 2) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = 0.72;
                mob.aoeCenter.set(playerPos.x, floorY, playerPos.z);
                mob.aoeRadius = 3.8;
                mob.aoeDamageMult = 1.35;
                this.setBanner('ساسكي أوتشيها: نيران أماتيراس السوداء!', 2.0);
              } else if (step === 3) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = 0.64;
                mob.aoeCenter.copy(mob.pos);
                mob.aoeRadius = 5.1;
                mob.aoeDamageMult = 1.42;
                this.setBanner('ساسكي أوتشيها: ضربة السوسانو القاطعة!', 2.0);
              } else {
                mob.powerGlow = 1.1;
                for (const ang of [-0.45, -0.15, 0.15, 0.45]) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    10.2,
                    Math.round(mob.rawDamage * 0.75),
                    0xdc2626,
                    mob.nameAr,
                    0.38,
                  );
                }
                mob.aiState = 'evade';
                mob.aiTimer = 0.42;
                mob.dashDir.set(-nz * (Math.random() > 0.5 ? 1 : -1), 0, nx * (Math.random() > 0.5 ? 1 : -1));
                this.setBanner('ساسكي أوتشيها: وهم الشارينغان!', 2.0);
              }
            } else if (mob.aiTier >= 11) {
              // Floors 31-39: Fast aggressive siege & multi-skill combat
              mob.specialCooldown = Math.max(1.75, 2.75 - (mob.aiTier - 11) * 0.11);
              if (step === 0) {
                mob.aiState = 'windup_dash';
                mob.aiTimer = 0.4;
                mob.dashDir.set(nx, 0, nz);
              } else if (step === 1) {
                mob.powerGlow = 1.2;
                for (const ang of [-0.34, -0.12, 0.12, 0.34]) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    11.8 + (mob.aiTier - 10) * 0.35,
                    Math.round(mob.rawDamage * 0.85),
                    mob.accentHex,
                    mob.nameAr,
                    0.44,
                  );
                }
              } else if (step === 2) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = 0.56;
                mob.aoeCenter.set(playerPos.x, floorY, playerPos.z);
                mob.aoeRadius = 3.9 + (mob.aiTier - 10) * 0.12;
                mob.aoeDamageMult = 1.32;
              } else {
                mob.aiState = 'evade';
                mob.aiTimer = 0.34;
                const sign = i % 2 === 0 ? 1 : -1;
                mob.dashDir.set(-nz * sign, 0, nx * sign);
                this.spawnCitadelProjectile(
                  mob.pos,
                  nx,
                  nz,
                  13.0,
                  Math.round(mob.rawDamage * 0.88),
                  mob.accentHex,
                  mob.nameAr,
                  0.45,
                );
              }
            } else {
              // Floors 21-29 SSS monsters varied tactical moves
              mob.specialCooldown = Math.max(2.6, 4.7 - mob.aiTier * 0.2);
              const arch = cfg.monsterArchetype;
              const isCaster = arch === 'void-caster' || arch === 'thunder-valkyrie' || arch === 'inferno-drake';
              const isBruiser = arch === 'abyss-juggernaut' || arch === 'obsidian-golem' || arch === 'plague-behemoth';
              if ((isCaster && step % 2 === 0) || (!isBruiser && step === 2)) {
                mob.powerGlow = 1.0;
                const angles = mob.aiTier >= 6 ? [-0.22, 0, 0.22] : mob.aiTier >= 4 ? [-0.14, 0.14] : [0];
                for (const ang of angles) {
                  const rx = nx * Math.cos(ang) - nz * Math.sin(ang);
                  const rz = nx * Math.sin(ang) + nz * Math.cos(ang);
                  this.spawnCitadelProjectile(
                    mob.pos,
                    rx,
                    rz,
                    9.5 + mob.aiTier * 0.25,
                    Math.round(mob.rawDamage * 0.85),
                    mob.accentHex,
                    mob.nameAr,
                  );
                }
              } else if (step === 1 || (isBruiser && step % 2 === 0)) {
                mob.aiState = 'windup_aoe';
                mob.aiTimer = 0.72;
                mob.aoeCenter.copy(mob.pos);
                mob.aoeRadius = 3.5 + mob.aiTier * 0.1;
                mob.aoeDamageMult = 1.25;
              } else {
                mob.aiState = 'windup_dash';
                mob.aiTimer = 0.54;
                mob.dashDir.set(nx, 0, nz);
              }
            }
          } else if (dist > attackReach) {
            // Coordinated encirclement / group siege flanking on Floors 31-49
            let targetX = playerPos.x;
            let targetZ = playerPos.z;
            if (mob.aiTier >= 11 && aliveMobIndices.length > 1 && dist > attackReach * 1.15) {
              const slot = aliveMobIndices.indexOf(i);
              const flankAngle =
                (slot / aliveMobIndices.length) * Math.PI * 2 + elapsed * 0.42;
              const flankR = Math.min(2.35, Math.max(0.9, dist * 0.42));
              targetX += Math.cos(flankAngle) * flankR;
              targetZ += Math.sin(flankAngle) * flankR;
            }
            const tdx = targetX - mob.pos.x;
            const tdz = targetZ - mob.pos.z;
            const tDist = Math.hypot(tdx, tdz);
            const moveDist = Math.min(Math.max(0.1, dist - attackReach * 0.8), effectiveSpeed * dt);
            if (tDist > 0.05) {
              mob.pos.x += (tdx / tDist) * moveDist;
              mob.pos.z += (tdz / tDist) * moveDist;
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

            mob.walkPhase += dt * effectiveSpeed * 2.3;
            if (customRig.updateCombatAnim) {
              if (mob.hitRecoilTimer > 0) {
                customRig.updateCombatAnim('hit', 1 - mob.hitRecoilTimer / 0.22, elapsed, mob.comboStep);
              } else {
                customRig.updateCombatAnim('walk', 0, elapsed, mob.comboStep);
              }
            } else {
              const swing = Math.sin(mob.walkPhase) * 0.52;
              mob.rig.leftLeg.rotation.x = swing;
              mob.rig.rightLeg.rotation.x = -swing;
              mob.rig.leftArm.rotation.x = -swing * 0.65;
              mob.rig.rightArm.rotation.x = swing * 0.65;
            }
          } else {
            if (dist > 0.05) mob.yaw = Math.atan2(dx, dz);
            mob.rig.leftLeg.rotation.x = 0;
            mob.rig.rightLeg.rotation.x = 0;
            if (mob.attackCooldown <= 0) {
              mob.attackCooldown = isNocturne50
                ? mob.bossPhase === 3
                  ? 0.96
                  : 1.18
                : isFounding40
                  ? mob.bossPhase === 3
                    ? 0.92
                    : 1.15
                  : mob.aiTier >= 21
                    ? 1.08
                    : mob.aiTier >= 11
                      ? 1.15
                      : mob.isBoss
                        ? 1.35
                        : 1.55;
              mob.comboStep = (mob.comboStep + 1) % 3;
              mob.attackAnimKind = mob.comboStep === 2 && isNocturne50 ? 'heavy' : 'basic';
              mob.attackAnimDuration = mob.attackAnimKind === 'heavy' ? 0.5 : 0.38;
              mob.attackAnimTimer = mob.attackAnimDuration;
              mob.rig.rightArm.rotation.x = -1.35;
              combatVfx.spawnHitSparks(playerPos, 'combo', mob.accentHex);
              callbacks.onDamagePlayer(
                mob.attackAnimKind === 'heavy' ? Math.round(mob.rawDamage * 1.25) : mob.rawDamage,
                mob.nameAr,
                mob.accentHex,
              );
            } else if (customRig.updateCombatAnim) {
              if (mob.attackAnimTimer > 0) {
                const animP = 1 - mob.attackAnimTimer / Math.max(0.01, mob.attackAnimDuration);
                customRig.updateCombatAnim(mob.attackAnimKind, animP, elapsed, mob.comboStep);
              } else if (mob.hitRecoilTimer > 0) {
                customRig.updateCombatAnim('hit', 1 - mob.hitRecoilTimer / 0.22, elapsed, mob.comboStep);
              } else {
                customRig.updateCombatAnim('idle', 0, elapsed, mob.comboStep);
              }
            } else {
              mob.rig.rightArm.rotation.x *= 0.88;
            }
          }
        }
      } else if (dist > attackReach) {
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
      } else if (floor === 20) {
        if (this.state.defeatedBossFloors.includes(20)) {
          nextUnlock = Math.max(nextUnlock, 21);
        }
      } else if (floor === 30) {
        if (this.state.defeatedBossFloors.includes(30)) {
          nextUnlock = Math.max(nextUnlock, 31);
        }
      } else if (floor === 40) {
        if (this.state.defeatedBossFloors.includes(40)) {
          nextUnlock = Math.max(nextUnlock, 41);
        }
      } else {
        nextUnlock = Math.max(nextUnlock, floor + 1);
      }
    }
    if (!this.state.defeatedBossFloors.includes(10) && nextUnlock > 10) {
      nextUnlock = 10;
    }
    if (!this.state.defeatedBossFloors.includes(20) && nextUnlock > 20) {
      nextUnlock = 20;
    }
    if (!this.state.defeatedBossFloors.includes(30) && nextUnlock > 30) {
      nextUnlock = 30;
    }
    if (!this.state.defeatedBossFloors.includes(40) && nextUnlock > 40) {
      nextUnlock = 40;
    }
    nextUnlock = Math.min(CITADEL_IMPLEMENTED_FLOORS, nextUnlock);
    this.state.highestUnlockedFloor = nextUnlock;
    this.state.checkpointFloor = Math.max(this.state.checkpointFloor, nextUnlock);

    this.setBanner(
      cfg.isBossFloor
        ? floor === 10
          ? 'تم سحق فالغور! فُتحت الطوابق 11 - 20 وحُفظت نقطة التقدم!'
          : floor === 20
            ? 'مجد عظيم! هُزم أزرائيل في الطابق 20! فُتحت الطوابق الأسطورية 21 - 30!'
            : floor === 30
              ? 'نصر تاريخي! هزمت ساسكي أوتشيها (SSS+) وفُتحت طوابق 31 - 40!'
              : floor === 40
                ? 'إنجاز أسطوري خالد! أسقطت العملاق المؤسس (100M HP) وفُتحت طوابق الكسوف 41 - 50!'
                : 'انتصار إعجازي أسطوري! أسقطت لورد الكسوف نوكتورن (250,000,000 HP) في الطابق 50!'
        : `تم تطهير الطابق ${floor}! فُتح الطابق ${nextUnlock} وحُفظ التقدم تلقائياً.`,
      6.0,
    );

    callbacks.onFloorCleared({
      floor,
      isBossFloor: cfg.isBossFloor,
      unlockedFloor: this.state.highestUnlockedFloor,
      checkpointFloor: this.state.checkpointFloor,
      floorNameAr: cfg.nameAr,
      bossNameAr: cfg.monsterNameAr,
      floorClearBonus: cfg.floorClearBonus,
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
    if (mob.telegraphRing) mob.telegraphRing.visible = false;
    if (mob.telegraphLine) mob.telegraphLine.visible = false;
    if (mob.sourceEnemyId === 'citadel-boss-50') {
      callbacks.onCitadelBossSfx?.('death');
    }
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

    // Probabilistic Upgrade Material & Chest Drops (Floors 21-30; NOT guaranteed per mob)
    const luckBoost = Math.min(1.35, Math.max(1, 1 + (luckMultiplier - 1) * 0.25));
    const droppedMaterials: Array<{ itemId: string; quantity: number }> = [];
    if (cfg.materialDropPool && cfg.materialDropPool.length > 0) {
      for (const entry of cfg.materialDropPool) {
        const cap = mob.isBoss ? 0.9 : 0.6;
        const p = Math.min(cap, entry.chance * luckBoost);
        if (Math.random() <= p) {
          droppedMaterials.push({ itemId: entry.itemId, quantity: 1 });
        }
      }
    }

    const droppedChests: string[] = [];
    if (cfg.chestDropPool && cfg.chestDropPool.length > 0) {
      for (const entry of cfg.chestDropPool) {
        const cap = mob.isBoss ? 0.45 : 0.22;
        const p = Math.min(cap, entry.chance * luckBoost);
        if (Math.random() <= p) {
          droppedChests.push(entry.itemId);
          if (!mob.isBoss) break; // At most 1 chest drop per regular monster
        }
      }
    }

    const bossExclusiveChestId =
      cfg.isBossFloor && cfg.bossExclusiveChestId ? cfg.bossExclusiveChestId : null;

    callbacks.onKillRewards({
      floor: cfg.floor,
      isBoss: mob.isBoss,
      coins: cfg.coinDropPerKill,
      xp: cfg.xpDropPerKill,
      droppedSwordId,
      isSssSwordDrop,
      mobNameAr: mob.nameAr,
      rank: mob.rank,
      droppedMaterials,
      droppedChests,
      bossExclusiveChestId,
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

  private damageGuardian(
    damage: number,
    combatVfx: CombatVfxSystem,
    callbacks: CitadelDropCallbacks,
    onHitFeedback?: (pos: THREE.Vector3, dmg: number, labelAr: string) => void,
  ): boolean {
    const g = this.guardian;
    if (!g || !g.alive || this.state.currentFloor > 0) return false;
    g.engaged = true;
    const dmg = Math.max(1, Math.round(damage));
    g.hp = Math.max(0, g.hp - dmg);
    g.hitFlashTimer = 0.14;
    combatVfx.spawnHitSparks(g.pos, 'special', 0x38bdf8);
    onHitFeedback?.(g.pos, dmg, g.nameAr);
    if (g.hp <= 0) {
      g.alive = false;
      g.respawnTimer = 18;
      g.engaged = false;
      g.rig.setFade(0.25);
      g.rig.root.visible = false;
      // NOTE: NEVER spawns shadow remnant — Citadel Guardian is unextractable!
      this.setBanner('تراجع حارس القلعة الأبدي! (+1,500,000 عملة ومواد تطوير)', 4.5);
      callbacks.onKillRewards({
        floor: 0,
        isBoss: true,
        coins: 1_500_000,
        xp: 400_000,
        droppedSwordId: null,
        isSssSwordDrop: false,
        mobNameAr: g.nameAr,
        rank: 'M',
        droppedMaterials: [{ itemId: 'citadel-mat-armor-t3', quantity: 2 }],
        droppedChests: [],
        bossExclusiveChestId: null,
      });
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
    // Allow fighting independent Citadel Guardian in Lobby
    if (this.state.currentFloor <= 0 && this.guardian && this.guardian.alive) {
      this._tmpVec.copy(this.guardian.pos).sub(origin);
      const gd = Math.hypot(this._tmpVec.x, this._tmpVec.z);
      if (gd <= range + 1.8 && Math.abs(this._tmpVec.y) <= 4.0) {
        this._tmpVec.y = 0;
        if (gd < 0.05 || this._tmpVec.normalize().dot(forwardDir) >= arcCos - 0.1) {
          this.damageGuardian(damage, combatVfx, callbacks, onHitFeedback);
          return 1;
        }
      }
      return 0;
    }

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
      const effectiveRange =
        range +
        (mob.sourceEnemyId === 'citadel-boss-40' || mob.sourceEnemyId === 'citadel-boss-50'
          ? 2.8
          : mob.isBoss
            ? 1.5
            : 0.7);
      if (dist > effectiveRange || Math.abs(this._tmpVec.y) > 4.6) continue;
      this._tmpVec.y = 0;
      if (dist > 0.05 && this._tmpVec.normalize().dot(forwardDir) < arcCos) continue;

      const dmg = Math.max(1, Math.round(damage));
      mob.hp = Math.max(0, mob.hp - dmg);
      mob.hitFlashTimer = 0.18;
      mob.hitRecoilTimer = 0.22;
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
    if (this.state.currentFloor <= 0 && this.guardian && this.guardian.alive) {
      const gd = Math.hypot(this.guardian.pos.x - center.x, this.guardian.pos.z - center.z);
      if (gd <= radius + 1.8 && Math.abs(this.guardian.pos.y - center.y) <= 5.0) {
        this.damageGuardian(damage, combatVfx, callbacks, onHitFeedback);
        return 1;
      }
      return 0;
    }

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
      const bossExtra =
        mob.sourceEnemyId === 'citadel-boss-40' || mob.sourceEnemyId === 'citadel-boss-50'
          ? 2.6
          : mob.isBoss
            ? 1.4
            : 0.6;
      if (d > radius + bossExtra) continue;
      if (Math.abs(mob.pos.y - center.y) > 6.0) continue;

      const dmg = Math.max(1, Math.round(damage));
      mob.hp = Math.max(0, mob.hp - dmg);
      mob.hitFlashTimer = 0.18;
      mob.hitRecoilTimer = 0.22;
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
    if (this.state.currentFloor <= 0) {
      if (this.guardian && this.guardian.alive && this.guardian.engaged) {
        const d = Math.hypot(this.guardian.pos.x - fromPos.x, this.guardian.pos.z - fromPos.z);
        if (d <= maxDist) {
          return {
            id: this.guardian.id,
            pos: this.guardian.pos.clone(),
            radius: 1.5,
          };
        }
      }
      return null;
    }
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
      radius:
        best.sourceEnemyId === 'citadel-boss-40' || best.sourceEnemyId === 'citadel-boss-50'
          ? 2.4
          : best.isBoss
            ? 1.55
            : 0.9,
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
    if (this.guardian && mobId === this.guardian.id) {
      return this.damageGuardian(damage, combatVfx, callbacks, onHitFeedback);
    }
    const cfg = this.activeFloorConfig;
    if (this.state.currentFloor <= 0 || !cfg) return false;
    const mob = this.liveMobs.find((m) => m.id === mobId && m.alive);
    if (!mob) return false;

    const dmg = Math.max(1, Math.round(damage));
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlashTimer = 0.14;
    mob.hitRecoilTimer = 0.2;
    combatVfx.spawnHitSparks(mob.pos, 'combo', mob.accentHex);
    onHitFeedback?.(mob.pos, dmg, mob.nameAr);
    if (mob.hp <= 0) {
      this.killMob(mob, cfg, shadows, combatVfx, luckMultiplier, callbacks);
    }
    return true;
  }

  public openSecretDoorForCurrentFloor(callbacks: CitadelDropCallbacks): boolean {
    const cfg = this.activeFloorConfig;
    if (!cfg || cfg.secret.kind !== 'secret-door' || this.secretDoorOpened) return false;
    this.secretDoorOpened = true;
    if (this.secretDoorMesh) this.secretDoorMesh.visible = false;
    this.setBanner(`انفتح الباب السري! ${cfg.secret.titleAr} بانتظارك!`, 3.6);
    callbacks.onAutoSave();
    return true;
  }

  public claimSecretRewardForCurrentFloor(callbacks: CitadelDropCallbacks): boolean {
    const cfg = this.activeFloorConfig;
    if (!cfg) return false;
    if (this.state.claimedSecretFloors.includes(cfg.floor)) return false;

    this.state.claimedSecretFloors = [...this.state.claimedSecretFloors, cfg.floor].sort(
      (a, b) => a - b,
    );

    if ((cfg.secret.kind === 'chest' || cfg.secret.kind === 'secret-door') && this.secretChestLid) {
      this.secretChestLid.rotation.x = -0.85;
      this.secretChestLid.position.set(0, 0.9, -0.25);
    }

    this.setBanner(`تم اكتشاف الجائزة السرية: ${cfg.secret.titleAr}!`, 5.2);
    callbacks.onSecretClaimed(cfg.floor, cfg.secret);
    callbacks.onAutoSave();
    return true;
  }

  public startSpeedChallenge(challengeId: string): boolean {
    const ch = this.challengeRuntimes.find((c) => c.spec.id === challengeId);
    if (!ch || ch.claimed || ch.spec.kind !== 'speed') return false;
    ch.speedActive = true;
    ch.speedRemaining = ch.spec.speedTimerSec ?? 10;
    this.setBanner(`بدأ تحدي السرعة! أوصل الصندوق خلال ${Math.ceil(ch.speedRemaining)} ثوانٍ!`, 3.0);
    return true;
  }

  public claimChallengeChest(
    challengeId: string,
    callbacks: CitadelDropCallbacks,
  ): { ok: boolean; messageAr: string } {
    const cfg = this.activeFloorConfig;
    if (!cfg) return { ok: false, messageAr: 'لا يوجد طابق نشط.' };
    const ch = this.challengeRuntimes.find((c) => c.spec.id === challengeId);
    if (!ch || ch.claimed) {
      return { ok: false, messageAr: 'تم استلام هذا الصندوق مسبقاً.' };
    }
    if (ch.spec.guardedByFloorMobs && this.liveMobs.some((m) => m.alive)) {
      return { ok: false, messageAr: 'الصندوق محروس! اقضِ على جميع حراس الطابق أولاً.' };
    }
    if (ch.spec.kind === 'speed' && !ch.speedActive) {
      return { ok: false, messageAr: 'فعّل نقطة الانطلاق لتحدي السرعة أولاً!' };
    }

    ch.claimed = true;
    ch.speedActive = false;
    if (ch.lockAuraMesh) ch.lockAuraMesh.visible = false;
    ch.lidMesh.rotation.x = -0.85;
    ch.lidMesh.position.set(0, 0.95, -0.25);

    const existing = this.state.claimedChallengeIds ?? [];
    if (!existing.includes(ch.spec.id)) {
      this.state.claimedChallengeIds = [...existing, ch.spec.id];
    }

    this.setBanner(`تم فتح ${ch.spec.titleAr}!`, 4.6);
    callbacks.onChallengeClaimed(cfg.floor, ch.spec);
    callbacks.onAutoSave();
    return { ok: true, messageAr: ch.spec.titleAr };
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
          labelAr: `بوابة قلعة KIRO (مقفلة · يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK})`,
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
          labelAr: `قلعة KIRO (100 طابق) · الدخول مغلق قبل رتبة ${CITADEL_MIN_PLAYER_RANK}`,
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
            ? 'المصعد المركزي لقلعة KIRO'
            : `المصعد المركزي مقفل (يتطلب رتبة ${CITADEL_MIN_PLAYER_RANK})`,
          sublabelAr: entryUnlocked
            ? 'اضغط F لاختيار الطابق والصعود'
            : 'أكمل متطلبات الرتبة أولاً',
          citadelFloor: 0,
        };
      }
      return null;
    }

    // 2. Upper Floors (1..40)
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

    // Room Challenges (speed pads & challenge chests)
    const mobsAliveNow = this.liveMobs.some((m) => m.alive);
    for (let c = 0; c < this.challengeRuntimes.length; c++) {
      const ch = this.challengeRuntimes[c];
      if (ch.claimed) continue;

      if (ch.startPadPos && !ch.speedActive) {
        const ds = Math.hypot(playerPos.x - ch.startPadPos.x, playerPos.z - ch.startPadPos.z);
        if (ds <= 3.0 && Math.abs(playerPos.y - ch.startPadPos.y) <= 2.5) {
          return {
            id: `citadel-speed-start-${ch.spec.id}`,
            kind: 'citadel_speed_start',
            labelAr: `انطلاق ${ch.spec.titleAr}`,
            sublabelAr: `اضغط F لبدء التحدي (${ch.spec.speedTimerSec ?? 10} ثوانٍ)`,
            citadelChallengeId: ch.spec.id,
          };
        }
      }

      const dc = Math.hypot(playerPos.x - ch.chestPos.x, playerPos.z - ch.chestPos.z);
      if (dc <= 3.2 && Math.abs(playerPos.y - ch.chestPos.y) <= 2.6) {
        const blockedByMobs = Boolean(ch.spec.guardedByFloorMobs && mobsAliveNow);
        const blockedBySpeed = Boolean(ch.spec.kind === 'speed' && !ch.speedActive);
        return {
          id: `citadel-chal-chest-${ch.spec.id}`,
          kind: 'citadel_challenge_chest',
          labelAr: `فتح ${ch.spec.titleAr}`,
          sublabelAr: blockedByMobs
            ? 'مقفل — اقضِ على حراس الطابق أولاً!'
            : blockedBySpeed
              ? 'مقفل — فعّل نقطة انطلاق السرعة أولاً!'
              : 'اضغط F لفتح الصندوق واستلام المكافأة',
          citadelChallengeId: ch.spec.id,
        };
      }
    }

    // Room Secret prompt
    if (this.secretVisualGroup && !this.state.claimedSecretFloors.includes(cfg.floor)) {
      const sp = this.secretVisualGroup.position;
      const dSec = Math.hypot(playerPos.x - sp.x, playerPos.z - sp.z);
      if (dSec <= 3.3 && Math.abs(playerPos.y - sp.y) <= 2.6) {
        if (cfg.secret.kind === 'secret-door' && !this.secretDoorOpened) {
          return {
            id: `citadel-secret-door-${cfg.floor}`,
            kind: 'citadel_secret_door',
            labelAr: `باب سري: ${cfg.secret.titleAr}`,
            sublabelAr: 'اضغط F لفتح الباب السري وكشف الكنز',
            citadelSecretFloor: cfg.floor,
          };
        }
        if (cfg.secret.kind === 'chest' || (cfg.secret.kind === 'secret-door' && this.secretDoorOpened)) {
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
    if (this.state.currentFloor <= 0) {
      const g = this.guardian;
      if (!g || !g.alive) return [];
      this._projVec.set(g.pos.x, g.pos.y + 4.3, g.pos.z).project(camera);
      if (this._projVec.z > 1 || this._projVec.z < -1) return [];
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
      if (sx < -60 || sx > viewportW + 60 || sy < -60 || sy > viewportH + 60) return [];
      return [
        {
          id: g.id,
          nameAr: `${g.nameAr} [حارس سيادي]`,
          hp: g.hp,
          maxHp: g.maxHp,
          screenX: sx,
          screenY: sy,
          isEnemy: g.engaged,
        },
      ];
    }
    if (this.liveMobs.length === 0) return [];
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

    const activeSpeedCh = this.challengeRuntimes.find((c) => !c.claimed && c.speedActive);
    const activeChallenge = this.challengeRuntimes.find((c) => !c.claimed);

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
      claimedChallengeIds: [...(this.state.claimedChallengeIds ?? [])],
      floorTitleAr: cfg ? cfg.nameAr : 'بهو قلعة KIRO · 100 طابق',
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
      activeChallengeHintAr: activeChallenge ? activeChallenge.spec.hintAr : null,
      speedTrialRemainingSec: activeSpeedCh
        ? Math.max(0, Number(activeSpeedCh.speedRemaining.toFixed(1)))
        : null,
      citadelGuardianStatusAr:
        this.state.currentFloor <= 0 && this.guardian
          ? this.guardian.alive
            ? this.guardian.engaged
              ? 'حارس القلعة الأبدي في وضع القتال!'
              : 'حارس القلعة الأبدي يراقب البهو (غير قابل للاستخراج)'
            : 'حارس القلعة الأبدي يتجدد...'
          : null,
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
      upgrades: this.getUpgradesState(),
    };
  }

  public interactBreakableWallWithKey(
    physics: CollisionWorld,
    combatVfx: CombatVfxSystem,
    callbacks: CitadelDropCallbacks,
  ): boolean {
    return this.damageBreakableWall(1, physics, combatVfx, callbacks);
  }

  public dispose(): void {
    if (this.guardian) {
      this.exteriorGroup.remove(this.guardian.rig.root);
      this.guardian.rig.dispose();
      this.guardian = null;
    }
    for (const mob of this.liveMobs) {
      this.mobsGroup.remove(mob.rig.root);
      mob.rig.dispose();
    }
    this.liveMobs = [];
    this.lobbyProjectiles.length = 0;
    this.projectiles.length = 0;
    this.projMeshPool.length = 0;
    this.projMatPool.clear();
    this.sharedProjGeo = null;
    for (const g of this.chamberGeos) g.dispose();
    for (const m of this.chamberMats) m.dispose();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.ownedTextures) t.dispose();
    this.chamberGeos.length = 0;
    this.chamberMats.length = 0;
    this.geometries.length = 0;
    this.materials.length = 0;
    this.ownedTextures.length = 0;
  }
}
