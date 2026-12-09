import * as THREE from 'three';
import {
  ActivePromptInfo,
  GameItem,
  HouseId,
  ShadowCompanion,
} from '../types/game';
import {
  FALAFEL_ID,
  JASMINE_TEA_ID,
  JASMINE_TONIC_ID,
  KEBAB_ID,
  KUNAFA_ID,
  QAMAR_DRINK_ID,
  SHAWARMA_ID,
} from './items';
import { MASTER_HOUSE_SPEC, MEDIUM_HOUSE_SPEC } from './houses';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';

interface GateGuardRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  swordGroup: THREE.Group;
  auraRing: THREE.Mesh;
  armorMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
  swingTimer: number;
  basePos: THREE.Vector3;
}

interface FridgeStockNode {
  itemIds: string[];
  group: THREE.Group;
}

export class PlayerHousesSystem {
  public readonly root = new THREE.Group();
  private readonly physics: CollisionWorld;
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];

  private ownedHouses = new Set<HouseId>();

  private mediumGroup: THREE.Group | null = null;
  private mediumInteriorGroup: THREE.Group | null = null;
  private masterGroup: THREE.Group | null = null;
  private masterInteriorGroup: THREE.Group | null = null;

  private mediumDoorPivot: THREE.Group | null = null;
  private mediumDoorOpen = 0;
  private mediumLockVeil: THREE.Mesh | null = null;
  private mediumLockBadge: THREE.Mesh | null = null;
  private mediumBedPos = new THREE.Vector3(
    MEDIUM_HOUSE_SPEC.center.x - 3.0,
    0.2,
    MEDIUM_HOUSE_SPEC.center.z + 2.2,
  );
  private mediumStoragePos = new THREE.Vector3(
    MEDIUM_HOUSE_SPEC.center.x + 3.2,
    0.2,
    MEDIUM_HOUSE_SPEC.center.z + 2.5,
  );
  private mediumDoorPos = new THREE.Vector3(
    MEDIUM_HOUSE_SPEC.doorPos.x,
    MEDIUM_HOUSE_SPEC.doorPos.y,
    MEDIUM_HOUSE_SPEC.doorPos.z,
  );

  // Master house animated gate / doors / lock
  private masterGateLeftPivot: THREE.Group | null = null;
  private masterGateRightPivot: THREE.Group | null = null;
  private masterGateOpen = 0;
  private masterLockVeil: THREE.Mesh | null = null;
  private masterVillaDoorPivot: THREE.Group | null = null;
  private masterVillaDoorOpen = 0;
  private masterGateBarrierFlash = 0;
  private masterGateBarrierMat: THREE.MeshBasicMaterial | null = null;
  private masterGateBarrierMesh: THREE.Mesh | null = null;

  // Master house pool water & TV animated screens
  private masterPoolWaterMesh: THREE.Mesh | null = null;
  private tvScreenCanvas: HTMLCanvasElement | null = null;
  private tvScreenCtx: CanvasRenderingContext2D | null = null;
  private tvScreenTexture: THREE.CanvasTexture | null = null;
  private tvAnimAccum = 0;

  // Refrigerator openable glass doors & live 3D stocked food meshes
  private fridgeLeftDoorPivot: THREE.Group | null = null;
  private fridgeRightDoorPivot: THREE.Group | null = null;
  private fridgeDoorOpenTarget = 0;
  private fridgeDoorOpen = 0;
  private fridgeForcedOpenTimer = 0;
  private fridgeStockNodes: FridgeStockNode[] = [];

  // Master house interactive coordinates
  private readonly masterGatePos = new THREE.Vector3(81.75, 0, 33.5);
  private readonly masterGuardTerminalPos = new THREE.Vector3(77.4, 0, 34.4);
  private readonly masterVillaDoorPos = new THREE.Vector3(81.75, 0.25, 47.5);
  private readonly masterFridgePos = new THREE.Vector3(87.2, 0.25, 50.6);

  private readonly masterSofa1Pos = new THREE.Vector3(77.6, 0.25, 53.6);
  private readonly masterTv1Pos = new THREE.Vector3(77.6, 0.25, 49.0);
  private readonly masterBed1Pos = new THREE.Vector3(77.5, 0.25, 61.5);
  private readonly masterStorage1Pos = new THREE.Vector3(80.2, 0.25, 62.6);

  private readonly masterSofa2Pos = new THREE.Vector3(78.0, 4.1, 53.6);
  private readonly masterTv2Pos = new THREE.Vector3(78.0, 4.1, 49.0);
  private readonly masterBed2Pos = new THREE.Vector3(77.6, 4.1, 61.6);
  private readonly masterStorage2Pos = new THREE.Vector3(81.8, 4.1, 62.6);

  // Two selectable shadow gate guards
  private gateGuards: GateGuardRig[] = [];
  private guardShadows: [ShadowCompanion | null, ShadowCompanion | null] = [null, null];
  private gateGuardDesiredVisible: [boolean, boolean] = [false, false];

  private elapsedAcc = 0;
  private readonly mediumSphere = new THREE.Sphere(
    new THREE.Vector3(MEDIUM_HOUSE_SPEC.center.x, 2.5, MEDIUM_HOUSE_SPEC.center.z),
    10.5,
  );
  private readonly masterSphere = new THREE.Sphere(
    new THREE.Vector3(81.75, 4.0, 49.5),
    22.0,
  );

  constructor(materials: MaterialLibrary, physics: CollisionWorld) {
    this.physics = physics;
    this.buildMediumHouse(materials);
    this.buildMasterHouse(materials);
    if (this.mediumGroup) {
      batchStaticGroupMeshes(this.mediumGroup, {
        cellSize: 48,
        skipCheck: (obj) => obj === this.mediumInteriorGroup,
        trackGeo: (g) => this.regGeo(g),
        disableSmallShadows: true,
        freezeMatrices: true,
      });
    }
    if (this.mediumInteriorGroup) {
      batchStaticGroupMeshes(this.mediumInteriorGroup, {
        cellSize: 48,
        trackGeo: (g) => this.regGeo(g),
        disableSmallShadows: true,
        freezeMatrices: true,
      });
    }
    if (this.masterGroup) {
      batchStaticGroupMeshes(this.masterGroup, {
        cellSize: 48,
        skipCheck: (obj) => obj === this.masterInteriorGroup,
        trackGeo: (g) => this.regGeo(g),
        disableSmallShadows: true,
        freezeMatrices: true,
      });
    }
    if (this.masterInteriorGroup) {
      batchStaticGroupMeshes(this.masterInteriorGroup, {
        cellSize: 48,
        trackGeo: (g) => this.regGeo(g),
        disableSmallShadows: true,
        freezeMatrices: true,
      });
    }
    this.syncOwnershipColliders();
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }

  private regTex<T extends THREE.Texture>(t: T): T {
    this.texs.push(t);
    return t;
  }

  private addPart(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  }

  private createSignTexture(
    titleAr: string,
    subEn: string,
    bgHex: string,
    fgHex: string,
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = fgHex;
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
      ctx.textAlign = 'center';
      ctx.fillStyle = fgHex;
      ctx.font = 'bold 42px Cairo, sans-serif';
      ctx.fillText(titleAr, c.width / 2, 62);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText(subEn, c.width / 2, 100);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.regTex(tex);
  }

  // =========================================================================
  // 1. MEDIUM HOUSE (500,000 د.س) at (-41, 35), 12m x 10m, facing North (-Z)
  // =========================================================================
  private buildMediumHouse(materials: MaterialLibrary): void {
    const cx = MEDIUM_HOUSE_SPEC.center.x;
    const cz = MEDIUM_HOUSE_SPEC.center.z;
    const w = 12;
    const d = 10;
    const fy = 0.2;
    const wallH = 4.2;
    const wallT = 0.42;
    const doorW = 2.4;
    const doorH = 2.95;

    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    this.root.add(group);
    this.mediumGroup = group;
    const interiorGroup = new THREE.Group();
    interiorGroup.userData.noStaticBatch = true;
    group.add(interiorGroup);
    this.mediumInteriorGroup = interiorGroup;

    const interiorWallMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.88 }),
    );
    const tileMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.72 }),
    );
    const rugMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x7c2d26, roughness: 0.92 }),
    );
    const sofaFabricMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x2f5363, roughness: 0.86 }),
    );
    const bedBlanketMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x264e44, roughness: 0.9 }),
    );
    const lampGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0cc,
        emissive: 0xffb347,
        emissiveIntensity: 1.3,
        roughness: 0.3,
      }),
    );

    // Floor Slab
    this.addPart(group, w, fy, d, 0, fy * 0.5, 0, tileMat, false, true);
    this.physics.addCenteredBox(cx, fy * 0.5, cz, w, fy, d, 'platform', 'stone');
    // Front threshold step (North -Z)
    this.addPart(group, doorW + 1.2, fy * 0.9, 0.95, 0, fy * 0.45, -d * 0.5 - 0.35, materials.limestoneTrim, false, true);

    // Back wall (+Z)
    this.addPart(group, w, wallH, wallT, 0, fy + wallH * 0.5, d * 0.5 - wallT * 0.5, materials.plasterWarm);
    this.addPart(group, w - wallT * 2, wallH - 0.1, 0.06, 0, fy + wallH * 0.5, d * 0.5 - wallT - 0.02, interiorWallMat, false, true);
    this.physics.addCenteredBox(cx, fy + wallH * 0.5, cz + d * 0.5 - wallT * 0.5, w, wallH, wallT, 'solid', 'stone');

    // West & East walls
    this.addPart(group, wallT, wallH, d, -w * 0.5 + wallT * 0.5, fy + wallH * 0.5, 0, materials.plasterWarm);
    this.physics.addCenteredBox(cx - w * 0.5 + wallT * 0.5, fy + wallH * 0.5, cz, wallT, wallH, d, 'solid', 'stone');
    this.addPart(group, wallT, wallH, d, w * 0.5 - wallT * 0.5, fy + wallH * 0.5, 0, materials.plasterWarm);
    this.physics.addCenteredBox(cx + w * 0.5 - wallT * 0.5, fy + wallH * 0.5, cz, wallT, wallH, d, 'solid', 'stone');

    // Front wall (-Z) split around door
    const pierW = (w - doorW) * 0.5;
    const pierOffset = doorW * 0.5 + pierW * 0.5;
    this.addPart(group, pierW, wallH, wallT, -pierOffset, fy + wallH * 0.5, -d * 0.5 + wallT * 0.5, materials.plasterWarm);
    this.addPart(group, pierW, wallH, wallT, pierOffset, fy + wallH * 0.5, -d * 0.5 + wallT * 0.5, materials.plasterWarm);
    this.physics.addCenteredBox(cx - pierOffset, fy + wallH * 0.5, cz - d * 0.5 + wallT * 0.5, pierW, wallH, wallT, 'solid', 'stone');
    this.physics.addCenteredBox(cx + pierOffset, fy + wallH * 0.5, cz - d * 0.5 + wallT * 0.5, pierW, wallH, wallT, 'solid', 'stone');

    // Door lintel & trims + storefront windows
    const lintelH = wallH - doorH;
    this.addPart(group, doorW + 0.4, lintelH, wallT + 0.08, 0, fy + doorH + lintelH * 0.5, -d * 0.5 + wallT * 0.5, materials.limestoneTrim);
    this.physics.addCenteredBox(cx, fy + doorH + lintelH * 0.5, cz - d * 0.5 + wallT * 0.5, doorW, lintelH, wallT, 'solid', 'stone');

    this.addPart(group, 2.2, 1.5, 0.1, -pierOffset, fy + 2.05, -d * 0.5 - 0.02, materials.modernGlass, false, false);
    this.addPart(group, 2.2, 1.5, 0.1, pierOffset, fy + 2.05, -d * 0.5 - 0.02, materials.modernGlass, false, false);
    this.addPart(group, 2.35, 0.28, 0.36, -pierOffset, fy + 1.15, -d * 0.5 - 0.16, materials.plasterTerracotta);
    this.addPart(group, 2.35, 0.28, 0.36, pierOffset, fy + 1.15, -d * 0.5 - 0.16, materials.plasterTerracotta);
    this.addPart(group, 2.15, 0.18, 0.24, -pierOffset, fy + 1.32, -d * 0.5 - 0.16, materials.flowerPink);
    this.addPart(group, 2.15, 0.18, 0.24, pierOffset, fy + 1.32, -d * 0.5 - 0.16, materials.flowerGold);

    // Roof + parapet + accent band
    this.addPart(group, w + 0.4, 0.34, d + 0.4, 0, fy + wallH + 0.17, 0, materials.limestoneTrim);
    this.addPart(group, w + 0.22, 0.22, d + 0.22, 0, fy + wallH - 0.06, 0, materials.plasterTerracotta);
    this.addPart(group, w - 0.3, 0.55, 0.26, 0, fy + wallH + 0.55, -d * 0.5 + 0.1, materials.plasterWarm);

    // House Plaque Sign (facing North -Z)
    const signTex = this.createSignTexture('البيت المتوسط', 'MEDIUM HOUSE · 500,000 د.س', '#0f2733', '#7dd3fc');
    const signMat = this.regMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 }));
    const signMesh = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(3.6, 0.9)), signMat);
    signMesh.position.set(0, fy + doorH + 0.68, -d * 0.5 - 0.08);
    signMesh.rotation.y = Math.PI;
    group.add(signMesh);

    // Animated Front Door
    const doorPivot = new THREE.Group();
    doorPivot.userData.noStaticBatch = true;
    doorPivot.position.set(doorW * 0.5 - 0.1, fy, -d * 0.5 + wallT * 0.5);
    group.add(doorPivot);
    this.addPart(doorPivot, doorW - 0.2, doorH - 0.12, 0.1, -(doorW * 0.5 - 0.1), (doorH - 0.12) * 0.5, 0, materials.woodDark);
    this.addPart(doorPivot, 0.24, 0.09, 0.18, -(doorW - 0.45), 1.35, 0, materials.brass);
    this.mediumDoorPivot = doorPivot;

    // Locked Barrier Curtain & Golden Lock Seal (hidden when owned)
    const lockVeilMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      }),
    );
    const lockVeil = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(doorW, doorH)), lockVeilMat);
    lockVeil.userData.noStaticBatch = true;
    lockVeil.position.set(0, fy + doorH * 0.5, -d * 0.5 - 0.06);
    group.add(lockVeil);
    this.mediumLockVeil = lockVeil;

    const lockBadgeMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.75,
      }),
    );
    const lockBadge = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.24, 0)), lockBadgeMat);
    lockBadge.userData.noStaticBatch = true;
    lockBadge.position.set(0, fy + 1.55, -d * 0.5 - 0.22);
    group.add(lockBadge);
    this.mediumLockBadge = lockBadge;

    // Interior furnishings: central rug, chandelier, living corner, bedroom corner, wardrobe
    this.addPart(interiorGroup, 4.4, 0.03, 4.2, 0, fy + 0.015, 0.2, rugMat, false, true);
    const stem = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8)), materials.brass);
    stem.position.set(0, fy + wallH - 0.28, 0);
    interiorGroup.add(stem);
    const shade = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.32, 0.46, 0.28, 8)), lampGlowMat);
    shade.position.set(0, fy + wallH - 0.6, 0);
    interiorGroup.add(shade);

    // Living Sofa (West)
    this.addPart(interiorGroup, 1.15, 0.48, 3.0, -4.4, fy + 0.24, -0.4, sofaFabricMat);
    this.addPart(interiorGroup, 0.26, 0.78, 3.0, -4.85, fy + 0.54, -0.4, sofaFabricMat);
    this.physics.addCenteredBox(cx - 4.4, fy + 0.45, cz - 0.4, 1.2, 0.9, 3.0, 'solid', 'wood');
    // Coffee Table
    this.addPart(interiorGroup, 1.1, 0.46, 1.5, -2.5, fy + 0.23, -0.4, materials.woodDark);
    this.physics.addCenteredBox(cx - 2.5, fy + 0.25, cz - 0.4, 1.15, 0.52, 1.55, 'solid', 'wood');

    // Bedroom Bed (Back-West)
    this.addPart(interiorGroup, 2.1, 0.48, 2.5, -3.5, fy + 0.24, 2.9, materials.woodDark);
    this.addPart(interiorGroup, 1.9, 0.22, 2.25, -3.5, fy + 0.56, 2.9, bedBlanketMat);
    this.addPart(interiorGroup, 1.6, 0.16, 0.48, -3.5, fy + 0.72, 3.78, interiorWallMat);
    this.physics.addCenteredBox(cx - 3.5, fy + 0.42, cz + 2.9, 2.15, 0.85, 2.55, 'solid', 'wood');

    // Wardrobe Chest (Back-East)
    this.addPart(interiorGroup, 1.8, 1.45, 0.9, 3.5, fy + 0.72, 3.4, materials.woodDark);
    this.addPart(interiorGroup, 1.85, 0.12, 0.94, 3.5, fy + 1.45, 3.4, materials.brass);
    this.physics.addCenteredBox(cx + 3.5, fy + 0.75, cz + 3.4, 1.85, 1.5, 0.95, 'solid', 'wood');

    // Side Dining Table (East)
    this.addPart(interiorGroup, 1.4, 0.78, 1.4, 3.8, fy + 0.39, -0.6, materials.woodDark);
    this.physics.addCenteredBox(cx + 3.8, fy + 0.4, cz - 0.6, 1.45, 0.85, 1.45, 'solid', 'wood');
  }

  // =========================================================================
  // 2. MASTER HOUSE ESTATE (1,000,000 د.س)
  //    Compound: x: 73.5..90.0, z: 33.5..65.5 (Gate at 81.75, 33.5 facing North)
  //    Yard: Garden & Swimming Pool (z: 34.0..47.5)
  //    Villa: 2 Floors (x: 74.0..89.5, z: 47.5..65.5)
  // =========================================================================
  private buildMasterHouse(materials: MaterialLibrary): void {
    const group = new THREE.Group();
    this.root.add(group);
    this.masterGroup = group;
    const interiorGroup = new THREE.Group();
    interiorGroup.userData.noStaticBatch = true;
    group.add(interiorGroup);
    this.masterInteriorGroup = interiorGroup;

    const wallCreamMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.62 }),
    );
    const interiorPlasterMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.82 }),
    );
    const darkMarbleMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.25, metalness: 0.18 }),
    );
    const whiteMarbleMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.24, metalness: 0.12 }),
    );
    const goldTrimMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.85 }),
    );
    const velvetSofaMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 }),
    );
    const velvetSofaUpperMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x4c1d3d, roughness: 0.85 }),
    );
    const royalBedMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.82 }),
    );
    const rugGoldMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 }),
    );
    const poolTileMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.42,
        roughness: 0.22,
      }),
    );
    const gardenGrassMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.92 }),
    );
    const chandelierGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: 0xffc857,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      }),
    );
    const stainlessMat = this.regMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 }),
    );
    const fridgeGlassMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.34,
        roughness: 0.08,
        metalness: 0.1,
      }),
    );
    const fridgeInnerGlowMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf0f9ff,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.95,
        roughness: 0.35,
      }),
    );

    // -----------------------------------------------------------------------
    // A) COMPOUND PERIMETER WALLS & DOUBLE GATE (z = 33.5..65.5, x = 73.5..90.0)
    // -----------------------------------------------------------------------
    const pWallH = 2.6;
    // West Perimeter (x = 73.5) & East Perimeter (x = 90.0) & South Back (z = 65.5)
    this.addPart(group, 0.55, pWallH, 32.0, 73.5, pWallH * 0.5, 49.5, wallCreamMat);
    this.physics.addCenteredBox(73.5, pWallH * 0.5, 49.5, 0.6, pWallH, 32.0, 'solid', 'stone');
    this.addPart(group, 0.55, pWallH, 32.0, 90.0, pWallH * 0.5, 49.5, wallCreamMat);
    this.physics.addCenteredBox(90.0, pWallH * 0.5, 49.5, 0.6, pWallH, 32.0, 'solid', 'stone');
    this.addPart(group, 16.8, pWallH, 0.55, 81.75, pWallH * 0.5, 65.5, wallCreamMat);
    this.physics.addCenteredBox(81.75, pWallH * 0.5, 65.5, 16.8, pWallH, 0.6, 'solid', 'stone');

    // Front Perimeter Wall at z = 33.5 split around 4.0m Gate (x: 79.75..83.75)
    this.addPart(group, 6.25, pWallH, 0.55, 76.625, pWallH * 0.5, 33.5, wallCreamMat);
    this.physics.addCenteredBox(76.625, pWallH * 0.5, 33.5, 6.25, pWallH, 0.6, 'solid', 'stone');
    this.addPart(group, 6.25, pWallH, 0.55, 86.875, pWallH * 0.5, 33.5, wallCreamMat);
    this.physics.addCenteredBox(86.875, pWallH * 0.5, 33.5, 6.25, pWallH, 0.6, 'solid', 'stone');

    // Ornate Gate Pillars & Arch Banner
    for (const gx of [79.6, 83.9]) {
      this.addPart(group, 0.85, 3.8, 0.85, gx, 1.9, 33.5, materials.limestoneTrim);
      this.addPart(group, 0.98, 0.25, 0.98, gx, 3.85, 33.5, goldTrimMat);
      const lantern = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.24, 0)), chandelierGlowMat);
      lantern.position.set(gx, 4.25, 33.5);
      group.add(lantern);
    }
    this.addPart(group, 5.2, 0.65, 0.45, 81.75, 4.05, 33.5, darkMarbleMat);
    const masterSignTex = this.createSignTexture(
      'قصر الماستر الملكي',
      `MASTER ESTATE · ${MASTER_HOUSE_SPEC.price.toLocaleString('en-US')} د.س`,
      '#1e1408',
      '#fbbf24',
    );
    const masterSignMat = this.regMat(new THREE.MeshStandardMaterial({ map: masterSignTex, roughness: 0.35 }));
    const masterSignMesh = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(4.4, 1.05)), masterSignMat);
    masterSignMesh.position.set(81.75, 4.1, 33.24);
    masterSignMesh.rotation.y = Math.PI;
    group.add(masterSignMesh);

    // Double Wrought-Iron & Gold Gate Leaves
    const gLeft = new THREE.Group();
    gLeft.userData.noStaticBatch = true;
    gLeft.position.set(79.85, 0, 33.5);
    group.add(gLeft);
    this.addPart(gLeft, 1.88, 2.7, 0.14, 0.94, 1.35, 0, materials.wroughtIron);
    this.addPart(gLeft, 1.7, 0.14, 0.2, 0.94, 2.2, 0, goldTrimMat);
    this.masterGateLeftPivot = gLeft;

    const gRight = new THREE.Group();
    gRight.userData.noStaticBatch = true;
    gRight.position.set(83.65, 0, 33.5);
    group.add(gRight);
    this.addPart(gRight, 1.88, 2.7, 0.14, -0.94, 1.35, 0, materials.wroughtIron);
    this.addPart(gRight, 1.7, 0.14, 0.2, -0.94, 2.2, 0, goldTrimMat);
    this.masterGateRightPivot = gRight;

    // Gate Locked Curtain (shown when unowned) & Guard Barrier Pulse Curtain (flashes when blocking strangers)
    const lockVeilMat = this.regMat(
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
    );
    const lockVeil = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(3.8, 3.3)), lockVeilMat);
    lockVeil.userData.noStaticBatch = true;
    lockVeil.position.set(81.75, 1.65, 33.3);
    group.add(lockVeil);
    this.masterLockVeil = lockVeil;

    const barrierMat = this.regMat(
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );
    const barrierMesh = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(3.8, 3.4)), barrierMat);
    barrierMesh.userData.noStaticBatch = true;
    barrierMesh.position.set(81.75, 1.7, 33.32);
    group.add(barrierMesh);
    this.masterGateBarrierMat = barrierMat;
    this.masterGateBarrierMesh = barrierMesh;

    // Gate Guard Selector Pedestal inside West gate corner (77.4, 0, 34.4)
    this.addPart(group, 0.72, 1.05, 0.72, 77.4, 0.525, 34.4, darkMarbleMat);
    const orb = new THREE.Mesh(
      this.regGeo(new THREE.OctahedronGeometry(0.24, 0)),
      this.regMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 1.5 })),
    );
    orb.position.set(77.4, 1.32, 34.4);
    group.add(orb);
    this.physics.addCenteredBox(77.4, 0.6, 34.4, 0.76, 1.2, 0.76, 'solid', 'stone');

    // -----------------------------------------------------------------------
    // B) FRONT COURTYARD: TRAVERTINE WALKWAY, SWIMMING POOL & GARDEN (z: 33.5..47.5)
    // -----------------------------------------------------------------------
    // Central Travertine Stone Walkway
    this.addPart(group, 2.8, 0.08, 14.0, 81.75, 0.04, 40.5, whiteMarbleMat, false, true);

    // SWIMMING POOL (West yard: x: 74.6..79.8, z: 36.4..45.2)
    this.addPart(group, 5.6, 0.14, 9.4, 77.2, 0.07, 40.8, whiteMarbleMat, false, true);
    this.addPart(group, 4.4, 0.06, 8.0, 77.2, 0.09, 40.8, poolTileMat, false, true);
    const poolWater = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(4.4, 8.0, 6, 8)),
      materials.water,
    );
    poolWater.userData.noStaticBatch = true;
    poolWater.rotation.x = -Math.PI * 0.5;
    poolWater.position.set(77.2, 0.145, 40.8);
    poolWater.receiveShadow = true;
    group.add(poolWater);
    this.masterPoolWaterMesh = poolWater;
    // Pool chrome rails & 2 loungers + parasol
    this.addPart(group, 0.08, 0.55, 0.7, 79.3, 0.35, 38.2, stainlessMat);
    for (const lz of [37.4, 43.8]) {
      this.addPart(group, 0.9, 0.26, 1.8, 75.1, 0.2, lz, materials.woodDark);
      this.addPart(group, 0.82, 0.12, 1.72, 75.1, 0.36, lz, whiteMarbleMat);
    }
    this.addPart(group, 0.08, 2.4, 0.08, 75.0, 1.2, 40.6, materials.woodDark);
    const parasol = new THREE.Mesh(
      this.regGeo(new THREE.ConeGeometry(1.45, 0.45, 8)),
      this.regMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.7 })),
    );
    parasol.position.set(75.0, 2.45, 40.6);
    group.add(parasol);

    // GARDEN (East yard: x: 83.6..89.3, z: 35.8..45.8)
    this.addPart(group, 5.6, 0.07, 10.2, 86.45, 0.035, 40.8, gardenGrassMat, false, true);
    // Ornamental trees + flower beds + wooden bench
    for (const [tx, tz, h] of [
      [88.3, 36.8, 3.2],
      [88.2, 44.6, 3.5],
      [84.6, 37.0, 2.2],
    ]) {
      const trunk = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.14, 0.2, h * 0.45, 8)), materials.woodDark);
      trunk.position.set(tx, h * 0.22, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(this.regGeo(new THREE.ConeGeometry(0.95, h * 0.72, 8)), materials.foliageCypress);
      crown.position.set(tx, h * 0.68, tz);
      crown.castShadow = true;
      group.add(trunk, crown);
      this.physics.addCenteredBox(tx, h * 0.4, tz, 0.75, h * 0.8, 0.75, 'solid', 'wood');
    }
    for (const fz of [38.8, 40.8, 42.8]) {
      this.addPart(group, 1.3, 0.22, 0.85, 85.2, 0.14, fz, materials.plasterTerracotta);
      this.addPart(
        group,
        1.15,
        0.2,
        0.72,
        85.2,
        0.3,
        fz,
        fz === 40.8 ? materials.flowerGold : materials.flowerPink,
      );
    }
    // Garden wooden bench
    this.addPart(group, 0.8, 0.46, 2.0, 88.2, 0.23, 40.8, materials.woodDark);
    this.physics.addCenteredBox(88.2, 0.35, 40.8, 0.85, 0.7, 2.05, 'solid', 'wood');

    // -----------------------------------------------------------------------
    // C) TWO-STORY LUXURY MASTER VILLA (x: 74.0..89.5, z: 47.5..65.5)
    // -----------------------------------------------------------------------
    const vxMin = 74.0;
    const vxMax = 89.5;
    const vzMin = 47.5;
    const vzMax = 65.5;
    const vW = vxMax - vxMin; // 15.5
    const vD = vzMax - vzMin; // 18.0
    const vCx = (vxMin + vxMax) * 0.5; // 81.75
    const vCz = (vzMin + vzMax) * 0.5; // 56.5
    const f1Y = 0.25;
    const floorH = 3.6;
    const f2SlabBot = f1Y + floorH; // 3.85
    const f2Y = 4.10;
    const f2WallTop = f2Y + floorH; // 7.70
    const totalWallH = f2WallTop - f1Y; // 7.45
    const wt = 0.42;

    // Ground Floor Slab
    this.addPart(group, vW, f1Y, vD, vCx, f1Y * 0.5, vCz, whiteMarbleMat, false, true);
    this.physics.addCenteredBox(vCx, f1Y * 0.5, vCz, vW, f1Y, vD, 'platform', 'stone');
    // Front Grand Steps
    this.addPart(group, 3.6, f1Y * 0.9, 1.0, vCx, f1Y * 0.45, vzMin - 0.45, whiteMarbleMat, false, true);

    // 2nd Floor Slab split around stairwell opening (x: 84.8..89.1, z: 56.0..64.6)
    // Slab A: West half full depth (x: 74.0..84.8, z: 47.5..65.5)
    this.addPart(group, 10.8, 0.25, vD, 79.4, (f2SlabBot + f2Y) * 0.5, vCz, whiteMarbleMat, true, true);
    this.physics.addBox({
      minX: 74.0,
      maxX: 84.8,
      minY: f2SlabBot,
      maxY: f2Y,
      minZ: vzMin,
      maxZ: vzMax,
      kind: 'platform',
      surface: 'stone',
    });
    // Slab B: North-East half over kitchen (x: 84.8..89.5, z: 47.5..56.0)
    this.addPart(group, 4.7, 0.25, 8.5, 87.15, (f2SlabBot + f2Y) * 0.5, 51.75, whiteMarbleMat, true, true);
    this.physics.addBox({
      minX: 84.8,
      maxX: 89.5,
      minY: f2SlabBot,
      maxY: f2Y,
      minZ: vzMin,
      maxZ: 56.0,
      kind: 'platform',
      surface: 'stone',
    });
    // Slab C: Top landing of stairwell (x: 84.8..89.5, z: 64.4..65.5)
    this.addPart(group, 4.7, 0.25, 1.1, 87.15, (f2SlabBot + f2Y) * 0.5, 64.95, whiteMarbleMat, true, true);
    this.physics.addBox({
      minX: 84.8,
      maxX: 89.5,
      minY: f2SlabBot,
      maxY: f2Y,
      minZ: 64.4,
      maxZ: vzMax,
      kind: 'platform',
      surface: 'stone',
    });

    // Outer Villa Walls (2 stories tall)
    // Back South Wall (z = vzMax - wt*0.5)
    this.addPart(group, vW, totalWallH, wt, vCx, f1Y + totalWallH * 0.5, vzMax - wt * 0.5, wallCreamMat);
    this.physics.addCenteredBox(vCx, f1Y + totalWallH * 0.5, vzMax - wt * 0.5, vW, totalWallH, wt, 'solid', 'stone');
    // West & East Side Walls
    this.addPart(group, wt, totalWallH, vD, vxMin + wt * 0.5, f1Y + totalWallH * 0.5, vCz, wallCreamMat);
    this.physics.addCenteredBox(vxMin + wt * 0.5, f1Y + totalWallH * 0.5, vCz, wt, totalWallH, vD, 'solid', 'stone');
    this.addPart(group, wt, totalWallH, vD, vxMax - wt * 0.5, f1Y + totalWallH * 0.5, vCz, wallCreamMat);
    this.physics.addCenteredBox(vxMax - wt * 0.5, f1Y + totalWallH * 0.5, vCz, wt, totalWallH, vD, 'solid', 'stone');

    // Front North Villa Wall (z = vzMin + wt*0.5), split around grand front entrance (x: 80.35..83.15, h: 3.1)
    const vDoorW = 2.8;
    const vPierW = (vW - vDoorW) * 0.5;
    this.addPart(group, vPierW, totalWallH, wt, vxMin + vPierW * 0.5, f1Y + totalWallH * 0.5, vzMin + wt * 0.5, wallCreamMat);
    this.physics.addCenteredBox(vxMin + vPierW * 0.5, f1Y + totalWallH * 0.5, vzMin + wt * 0.5, vPierW, totalWallH, wt, 'solid', 'stone');
    this.addPart(group, vPierW, totalWallH, wt, vxMax - vPierW * 0.5, f1Y + totalWallH * 0.5, vzMin + wt * 0.5, wallCreamMat);
    this.physics.addCenteredBox(vxMax - vPierW * 0.5, f1Y + totalWallH * 0.5, vzMin + wt * 0.5, vPierW, totalWallH, wt, 'solid', 'stone');
    // Front wall header above 1st-floor door up to roof
    const upperFrontH = totalWallH - 3.1;
    this.addPart(group, vDoorW + 0.2, upperFrontH, wt, vCx, f1Y + 3.1 + upperFrontH * 0.5, vzMin + wt * 0.5, wallCreamMat);
    this.physics.addCenteredBox(vCx, f1Y + 3.1 + upperFrontH * 0.5, vzMin + wt * 0.5, vDoorW, upperFrontH, wt, 'solid', 'stone');

    // Panoramic Modern Glass Windows (1st & 2nd floor front facade)
    for (const wx of [77.2, 86.3]) {
      this.addPart(group, 3.4, 2.2, 0.12, wx, f1Y + 1.85, vzMin + 0.05, materials.modernGlass, false, false);
      this.addPart(group, 3.4, 2.2, 0.12, wx, f2Y + 1.85, vzMin + 0.05, materials.modernGlass, false, false);
    }

    // Villa Roof Slab + Gold Royal Cornice
    this.addPart(group, vW + 0.5, 0.38, vD + 0.5, vCx, f2WallTop + 0.19, vCz, materials.limestoneTrim);
    this.addPart(group, vW + 0.25, 0.22, vD + 0.25, vCx, f2WallTop - 0.08, vCz, goldTrimMat);
    this.addPart(group, vW, 0.55, 0.3, vCx, f2WallTop + 0.55, vzMin + 0.15, wallCreamMat);

    // Animated Villa Glass-Wood Front Door
    const villaDoorPivot = new THREE.Group();
    villaDoorPivot.userData.noStaticBatch = true;
    villaDoorPivot.position.set(vCx + vDoorW * 0.5 - 0.1, f1Y, vzMin + wt * 0.5);
    group.add(villaDoorPivot);
    this.addPart(villaDoorPivot, vDoorW - 0.18, 3.0, 0.12, -(vDoorW * 0.5 - 0.1), 1.5, 0, materials.woodDark);
    this.addPart(villaDoorPivot, 0.28, 0.1, 0.18, -(vDoorW - 0.5), 1.4, 0, goldTrimMat);
    this.masterVillaDoorPivot = villaDoorPivot;

    // -----------------------------------------------------------------------
    // INTERIOR STAIRCASE (x: 85.0..88.8, z: 56.2..64.4) Floor 1 -> Floor 2
    // -----------------------------------------------------------------------
    const stepCount = 14;
    for (let s = 0; s < stepCount; s++) {
      const t = (s + 0.5) / stepCount;
      const stepY = THREE.MathUtils.lerp(f1Y, f2Y, t);
      const stepZ = THREE.MathUtils.lerp(56.2, 64.4, t);
      this.addPart(interiorGroup, 3.6, 0.26, 0.62, 86.9, stepY - 0.1, stepZ, whiteMarbleMat);
    }
    this.physics.addRamp({
      minX: 85.0,
      maxX: 88.8,
      minZ: 56.2,
      maxZ: 64.4,
      startY: f1Y,
      endY: f2Y,
      axis: 'z',
      surface: 'stone',
    });
    // Staircase inner wall/railing barrier (solid up to Floor 2 railing height)
    this.addPart(interiorGroup, 0.16, 0.95, 8.4, 84.9, f2Y + 0.475, 60.2, materials.modernGlass, false, false);
    this.addPart(interiorGroup, 0.18, 0.1, 8.4, 84.9, f2Y + 0.96, 60.2, goldTrimMat);
    this.physics.addCenteredBox(84.9, f2Y + 0.5, 60.2, 0.2, 1.0, 8.4, 'solid', 'stone');

    // Interior Bedroom Partition Wall on both floors (x: 74.2..82.0 at z = 56.4, leaving doorway open x: 79.4..82.0)
    for (const baseY of [f1Y, f2Y]) {
      this.addPart(interiorGroup, 4.9, floorH - 0.05, 0.24, 76.7, baseY + floorH * 0.5, 56.4, interiorPlasterMat);
      this.physics.addCenteredBox(76.7, baseY + floorH * 0.5, 56.4, 4.9, floorH, 0.26, 'solid', 'stone');
    }

    // -----------------------------------------------------------------------
    // SHARED LIVE ANIMATED TV SCREEN TEXTURE (displayed on both Living Room TVs!)
    // -----------------------------------------------------------------------
    const tvCanvas = document.createElement('canvas');
    tvCanvas.width = 512;
    tvCanvas.height = 288;
    this.tvScreenCanvas = tvCanvas;
    this.tvScreenCtx = tvCanvas.getContext('2d');
    const tvTex = this.regTex(new THREE.CanvasTexture(tvCanvas));
    tvTex.colorSpace = THREE.SRGBColorSpace;
    this.tvScreenTexture = tvTex;
    this.paintAnimatedTvCanvas(0);

    const tvScreenMat = this.regMat(
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissiveMap: tvTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.18,
      }),
    );

    const buildLivingRoomSet = (baseY: number, sofaMat: THREE.Material) => {
      // Plush Area Rug
      this.addPart(interiorGroup, 4.8, 0.03, 4.8, 77.6, baseY + 0.015, 51.4, rugGoldMat, false, true);
      // Warm Chandelier
      const stem = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8)), goldTrimMat);
      stem.position.set(77.6, baseY + floorH - 0.28, 51.4);
      interiorGroup.add(stem);
      const shade = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.45, 0.62, 0.3, 12)), chandelierGlowMat);
      shade.position.set(77.6, baseY + floorH - 0.62, 51.4);
      interiorGroup.add(shade);

      // Luxury Sofa facing North toward the TV
      this.addPart(interiorGroup, 3.6, 0.45, 1.15, 77.6, baseY + 0.225, 53.6, sofaMat);
      this.addPart(interiorGroup, 3.6, 0.55, 0.28, 77.6, baseY + 0.68, 54.05, sofaMat);
      this.addPart(interiorGroup, 0.28, 0.58, 1.15, 75.94, baseY + 0.42, 53.6, sofaMat);
      this.addPart(interiorGroup, 0.28, 0.58, 1.15, 79.26, baseY + 0.42, 53.6, sofaMat);
      this.physics.addCenteredBox(77.6, baseY + 0.45, 53.6, 3.6, 0.9, 1.2, 'solid', 'wood');

      // Glass-Topped Coffee Table
      this.addPart(interiorGroup, 1.8, 0.42, 1.0, 77.6, baseY + 0.21, 51.4, darkMarbleMat);
      this.physics.addCenteredBox(77.6, baseY + 0.22, 51.4, 1.85, 0.48, 1.05, 'solid', 'wood');

      // Wall-Mounted 65" Smart TV + Media Console at z = 48.2 (North Living Room Wall)
      this.addPart(interiorGroup, 3.2, 0.52, 0.6, 77.6, baseY + 0.26, 48.35, darkMarbleMat);
      this.physics.addCenteredBox(77.6, baseY + 0.3, 48.35, 3.25, 0.6, 0.65, 'solid', 'wood');
      this.addPart(interiorGroup, 2.85, 1.65, 0.1, 77.6, baseY + 1.85, 48.08, darkMarbleMat);
      const screen = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(2.65, 1.48)), tvScreenMat);
      screen.userData.noStaticBatch = true;
      screen.position.set(77.6, baseY + 1.85, 48.14);
      interiorGroup.add(screen);
    };

    const buildBedroomSet = (baseY: number) => {
      // Royal King Bed (West Bedroom, z: 58..64.5)
      this.addPart(interiorGroup, 2.6, 0.48, 2.9, 77.5, baseY + 0.24, 62.3, materials.woodDark);
      this.addPart(interiorGroup, 2.4, 0.24, 2.6, 77.5, baseY + 0.58, 62.3, royalBedMat);
      this.addPart(interiorGroup, 2.1, 0.18, 0.55, 77.5, baseY + 0.76, 63.35, whiteMarbleMat);
      this.addPart(interiorGroup, 2.6, 1.25, 0.16, 77.5, baseY + 0.85, 63.85, goldTrimMat);
      this.physics.addCenteredBox(77.5, baseY + 0.45, 62.3, 2.65, 0.9, 2.95, 'solid', 'wood');

      // Wardrobe Closet
      this.addPart(interiorGroup, 1.9, 2.1, 0.95, 80.7, baseY + 1.05, 63.8, materials.woodDark);
      this.addPart(interiorGroup, 1.94, 0.12, 0.98, 80.7, baseY + 2.12, 63.8, goldTrimMat);
      this.physics.addCenteredBox(80.7, baseY + 1.05, 63.8, 1.95, 2.15, 1.0, 'solid', 'wood');

      // Bedroom Chandelier
      const stem = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8)), goldTrimMat);
      stem.position.set(78.2, baseY + floorH - 0.28, 60.5);
      interiorGroup.add(stem);
      const shade = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.4, 0.55, 0.28, 12)), chandelierGlowMat);
      shade.position.set(78.2, baseY + floorH - 0.6, 60.5);
      interiorGroup.add(shade);
    };

    // Floor 1 Living Room + Floor 1 Bedroom
    buildLivingRoomSet(f1Y, velvetSofaMat);
    buildBedroomSet(f1Y);

    // Floor 2 Living Room + Floor 2 Bedroom
    buildLivingRoomSet(f2Y, velvetSofaUpperMat);
    buildBedroomSet(f2Y);

    // -----------------------------------------------------------------------
    // D) GROUND FLOOR KITCHEN & LARGE REALISTIC GLASS-DOOR REFRIGERATOR
    //    (East Ground Floor: x: 83.2..89.0, z: 48.0..55.2)
    // -----------------------------------------------------------------------
    // Marble Kitchen Counters & Cooking Range
    this.addPart(interiorGroup, 3.6, 0.92, 0.95, 86.2, f1Y + 0.46, 48.4, whiteMarbleMat);
    this.addPart(interiorGroup, 3.65, 0.08, 1.0, 86.2, f1Y + 0.94, 48.4, darkMarbleMat);
    this.physics.addCenteredBox(86.2, f1Y + 0.48, 48.4, 3.65, 0.98, 1.0, 'solid', 'stone');
    // Kitchen Island
    this.addPart(interiorGroup, 1.15, 0.9, 2.6, 84.8, f1Y + 0.45, 52.8, whiteMarbleMat);
    this.addPart(interiorGroup, 1.25, 0.08, 2.7, 84.8, f1Y + 0.92, 52.8, darkMarbleMat);
    this.physics.addCenteredBox(84.8, f1Y + 0.48, 52.8, 1.25, 0.98, 2.7, 'solid', 'stone');

    // LARGE REALISTIC DOUBLE-DOOR GLASS SMART FRIDGE at (88.35, f1Y, 50.6) facing West (-X)
    const fx = 88.35;
    const fz = 50.6;
    const fW = 0.88; // depth along X
    const fH = 2.38;
    const fD = 1.65; // width along Z
    const fridgeGroup = new THREE.Group();
    fridgeGroup.position.set(fx, f1Y, fz);
    interiorGroup.add(fridgeGroup);

    // Back & Side Stainless Housing + Top & Bottom + Glowing Cold Interior Backplate
    this.addPart(fridgeGroup, 0.1, fH, fD, fW * 0.5 - 0.05, fH * 0.5, 0, stainlessMat);
    this.addPart(fridgeGroup, 0.06, fH - 0.2, fD - 0.16, fW * 0.5 - 0.12, fH * 0.5, 0, fridgeInnerGlowMat, false, false);
    this.addPart(fridgeGroup, fW, fH, 0.1, 0, fH * 0.5, -fD * 0.5 + 0.05, stainlessMat);
    this.addPart(fridgeGroup, fW, fH, 0.1, 0, fH * 0.5, fD * 0.5 - 0.05, stainlessMat);
    this.addPart(fridgeGroup, fW, 0.14, fD, 0, fH - 0.07, 0, stainlessMat);
    this.addPart(fridgeGroup, fW, 0.24, fD, 0, 0.12, 0, stainlessMat);
    // 3 Glass Interior Shelves
    for (const sy of [0.68, 1.22, 1.74]) {
      this.addPart(fridgeGroup, fW - 0.2, 0.035, fD - 0.2, -0.02, sy, 0, fridgeGlassMat, false, false);
    }
    this.physics.addCenteredBox(fx, f1Y + fH * 0.5, fz, fW + 0.08, fH, fD + 0.08, 'solid', 'stone');

    // Double Glass-Window Fridge Doors (Hinged at top/bottom corners facing West -X)
    const fDoorLeft = new THREE.Group();
    fDoorLeft.userData.noStaticBatch = true;
    fDoorLeft.position.set(-fW * 0.5, 0, -fD * 0.5 + 0.05);
    fridgeGroup.add(fDoorLeft);
    this.addPart(fDoorLeft, 0.06, fH - 0.2, fD * 0.46, 0, fH * 0.5, fD * 0.23, fridgeGlassMat, false, false);
    this.addPart(fDoorLeft, 0.07, fH - 0.2, 0.08, 0, fH * 0.5, 0.04, stainlessMat);
    this.addPart(fDoorLeft, 0.09, 0.65, 0.05, -0.05, 1.25, fD * 0.4, stainlessMat);
    this.fridgeLeftDoorPivot = fDoorLeft;

    const fDoorRight = new THREE.Group();
    fDoorRight.userData.noStaticBatch = true;
    fDoorRight.position.set(-fW * 0.5, 0, fD * 0.5 - 0.05);
    fridgeGroup.add(fDoorRight);
    this.addPart(fDoorRight, 0.06, fH - 0.2, fD * 0.46, 0, fH * 0.5, -fD * 0.23, fridgeGlassMat, false, false);
    this.addPart(fDoorRight, 0.07, fH - 0.2, 0.08, 0, fH * 0.5, -0.04, stainlessMat);
    this.addPart(fDoorRight, 0.09, 0.65, 0.05, -0.05, 1.25, -fD * 0.4, stainlessMat);
    this.fridgeRightDoorPivot = fDoorRight;

    // 3D FOOD MESHES INSIDE FRIDGE (visibility controlled live by player inventory!)
    const makeFoodStockGroup = (
      itemIds: string[],
      xOff: number,
      yOff: number,
      zOff: number,
      builder: (g: THREE.Group) => void,
    ) => {
      const g = new THREE.Group();
      g.userData.noStaticBatch = true;
      g.position.set(xOff, yOff, zOff);
      builder(g);
      g.visible = false;
      fridgeGroup.add(g);
      this.fridgeStockNodes.push({ itemIds, group: g });
    };

    const trayMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    const shawarmaMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.65 }));
    const kebabMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.62 }));
    const falafelMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.72 }));
    const kunafaMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.48 }));
    const qamarMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.2, transparent: true, opacity: 0.85 }));
    const teaMat = this.regMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.22, transparent: true, opacity: 0.85 }));

    // Top shelf (y=1.76): Drinks (Qamar Al-Din bottles, Jasmine Tea pitcher, Tonic)
    makeFoodStockGroup([QAMAR_DRINK_ID], -0.02, 1.76, -0.4, (g) => {
      for (const dz of [-0.1, 0.1]) {
        const b = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.34, 10)), qamarMat);
        b.position.set(0, 0.17, dz);
        g.add(b);
      }
    });
    makeFoodStockGroup([JASMINE_TEA_ID, JASMINE_TONIC_ID], -0.02, 1.76, 0.25, (g) => {
      const p = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.07, 0.085, 0.32, 10)), teaMat);
      p.position.set(0, 0.16, 0);
      g.add(p);
    });
    // Middle shelf (y=1.24): Shawarma wraps & Kunafa tray
    makeFoodStockGroup([SHAWARMA_ID], -0.02, 1.24, -0.35, (g) => {
      this.addPart(g, 0.36, 0.04, 0.42, 0, 0.02, 0, trayMat, false, false);
      for (const dz of [-0.08, 0.08]) {
        const w = new THREE.Mesh(this.regGeo(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10)), shawarmaMat);
        w.rotation.z = Math.PI * 0.5;
        w.position.set(0, 0.085, dz);
        g.add(w);
      }
    });
    makeFoodStockGroup([KUNAFA_ID], -0.02, 1.24, 0.3, (g) => {
      this.addPart(g, 0.36, 0.04, 0.42, 0, 0.02, 0, trayMat, false, false);
      const k = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.16, 0.15, 0.08, 14)), kunafaMat);
      k.position.set(0, 0.08, 0);
      g.add(k);
    });
    // Lower shelf (y=0.70): Aleppo Kebab platter & Falafel plate
    makeFoodStockGroup([KEBAB_ID], -0.02, 0.7, -0.32, (g) => {
      this.addPart(g, 0.4, 0.04, 0.46, 0, 0.02, 0, trayMat, false, false);
      for (const dz of [-0.1, 0, 0.1]) {
        const s = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8)), kebabMat);
        s.rotation.z = Math.PI * 0.5;
        s.position.set(0, 0.075, dz);
        g.add(s);
      }
    });
    makeFoodStockGroup([FALAFEL_ID], -0.02, 0.7, 0.32, (g) => {
      this.addPart(g, 0.36, 0.04, 0.42, 0, 0.02, 0, trayMat, false, false);
      for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.06], [0, 0.08]]) {
        const f = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(0.055, 8, 8)), falafelMat);
        f.position.set(dx, 0.08, dz);
        g.add(f);
      }
    });

    // -----------------------------------------------------------------------
    // E) TWO SHADOW GATE GUARDS FLANKING OUTER GATE (78.8, 32.1) & (84.7, 32.1)
    // -----------------------------------------------------------------------
    for (const [slotIdx, gx, gz] of [
      [0, 78.8, 32.1],
      [1, 84.7, 32.1],
    ] as const) {
      const gRoot = new THREE.Group();
      gRoot.userData.noStaticBatch = true;
      gRoot.position.set(gx, 0, gz);
      gRoot.rotation.y = Math.PI; // Face North toward street
      this.root.add(gRoot);

      const body = new THREE.Group();
      gRoot.add(body);

      const armorMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: 0x0d0b16,
          roughness: 0.42,
          metalness: 0.55,
        }),
      );
      const accentMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: slotIdx === 0 ? 0xa855f7 : 0x38bdf8,
          emissive: slotIdx === 0 ? 0x9333ea : 0x0ea5e9,
          emissiveIntensity: 1.8,
          roughness: 0.25,
        }),
      );
      const visorMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: slotIdx === 0 ? 0xd8b4fe : 0x7dd3fc,
          emissive: slotIdx === 0 ? 0xa855f7 : 0x38bdf8,
          emissiveIntensity: 1.6,
          roughness: 0.25,
        }),
      );

      // Legs
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(this.regGeo(new THREE.CapsuleGeometry(0.12, 0.72, 6, 10)), armorMat);
        leg.position.set(sx * 0.16, 0.52, 0);
        leg.castShadow = true;
        body.add(leg);
      }
      // Armored Torso & Pauldrons
      const torso = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.34, 0.24, 0.92, 10)), armorMat);
      torso.position.set(0, 1.38, 0);
      torso.castShadow = true;
      body.add(torso);

      const chestCore = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.11, 0)), accentMat);
      chestCore.position.set(0, 1.48, 0.26);
      body.add(chestCore);

      for (const sx of [-1, 1]) {
        const pauldron = new THREE.Mesh(this.regGeo(new THREE.ConeGeometry(0.22, 0.36, 6)), armorMat);
        pauldron.position.set(sx * 0.38, 1.76, 0);
        pauldron.rotation.z = -sx * 0.55;
        body.add(pauldron);
      }

      // Helmet & Glowing Shadow Visor
      const helm = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(0.22, 14, 12)), armorMat);
      helm.position.set(0, 2.04, 0);
      helm.scale.set(0.95, 1.15, 1.05);
      body.add(helm);

      const visor = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.24, 0.055, 0.06)), visorMat);
      visor.position.set(0, 2.05, 0.2);
      body.add(visor);

      // Arms + Shadow Halberd/Sword
      const leftArm = new THREE.Group();
      leftArm.position.set(0.4, 1.66, 0);
      const lArmMesh = new THREE.Mesh(this.regGeo(new THREE.CapsuleGeometry(0.09, 0.56, 6, 8)), armorMat);
      lArmMesh.position.set(0, -0.32, 0);
      leftArm.add(lArmMesh);
      body.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(-0.4, 1.66, 0);
      const rArmMesh = new THREE.Mesh(this.regGeo(new THREE.CapsuleGeometry(0.09, 0.56, 6, 8)), armorMat);
      rArmMesh.position.set(0, -0.32, 0);
      rightArm.add(rArmMesh);
      const swordGroup = new THREE.Group();
      swordGroup.position.set(0, -0.58, 0.14);
      swordGroup.rotation.x = Math.PI * 0.32;
      const blade = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.08, 1.55, 0.03)), accentMat);
      blade.position.set(0, 0.72, 0);
      swordGroup.add(blade);
      rightArm.add(swordGroup);
      body.add(rightArm);

      // Base Shadow Aura Ring
      const auraRing = new THREE.Mesh(
        this.regGeo(new THREE.TorusGeometry(0.72, 0.045, 8, 24)),
        accentMat,
      );
      auraRing.rotation.x = Math.PI * 0.5;
      auraRing.position.set(0, 0.06, 0);
      gRoot.add(auraRing);

      this.gateGuards.push({
        root: gRoot,
        body,
        leftArm,
        rightArm,
        swordGroup,
        auraRing,
        armorMat,
        accentMat,
        visorMat,
        swingTimer: 0,
        basePos: new THREE.Vector3(gx, 0, gz),
      });
    }
  }

  private paintAnimatedTvCanvas(phase: number): void {
    const ctx = this.tvScreenCtx;
    const c = this.tvScreenCanvas;
    if (!ctx || !c) return;
    ctx.fillStyle = '#07131f';
    ctx.fillRect(0, 0, c.width, c.height);

    // 4-cam security grid
    const panels = [
      { x: 10, y: 12, label: 'CAM 01 · GATE', col: '#38bdf8' },
      { x: 262, y: 12, label: 'CAM 02 · YASMIN', col: '#f59e0b' },
      { x: 10, y: 150, label: 'CAM 03 · HAMA', col: '#34d399' },
      { x: 262, y: 150, label: 'CAM 04 · CITADEL', col: '#c084fc' },
    ];
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      ctx.fillStyle = '#0c1f30';
      ctx.fillRect(p.x, p.y, 240, 126);
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, 240, 126);

      // Stylized animated city silhouette + scanline
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(p.x + 18, p.y + 52, 42, 60);
      ctx.fillRect(p.x + 74, p.y + 34, 54, 78);
      ctx.fillRect(p.x + 144, p.y + 46, 70, 66);
      const scanY = p.y + ((phase * 48 + i * 33) % 120);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
      ctx.fillRect(p.x + 2, scanY, 236, 3);

      ctx.fillStyle = p.col;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(p.label, p.x + 10, p.y + 22);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(p.x + 222, p.y + 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.tvScreenTexture) {
      this.tvScreenTexture.needsUpdate = true;
    }
  }

  public setOwnershipState(owned: HouseId[]): void {
    this.ownedHouses = new Set(owned);
    this.syncOwnershipColliders();
  }

  public isHouseOwned(houseId: HouseId): boolean {
    return this.ownedHouses.has(houseId);
  }

  public isInsideMasterCompound(pos: THREE.Vector3): boolean {
    const b = MASTER_HOUSE_SPEC.compoundBounds;
    return pos.x >= b.minX && pos.x <= b.maxX && pos.z >= b.minZ && pos.z <= b.maxZ;
  }

  public getMasterGateGuardRepelCheck(): {
    gateX: number;
    gateZ: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  } {
    return {
      gateX: this.masterGatePos.x,
      gateZ: this.masterGatePos.z,
      minX: MASTER_HOUSE_SPEC.compoundBounds.minX - 1.6,
      maxX: MASTER_HOUSE_SPEC.compoundBounds.maxX + 1.6,
      minZ: MASTER_HOUSE_SPEC.compoundBounds.minZ - 2.6,
      maxZ: MASTER_HOUSE_SPEC.compoundBounds.maxZ + 1.4,
    };
  }

  public triggerGateGuardStrike(): void {
    this.masterGateBarrierFlash = 0.75;
    for (const g of this.gateGuards) {
      g.swingTimer = 0.45;
    }
  }

  public syncGateGuards(
    allShadows: ShadowCompanion[],
    guardIds: [string | null, string | null],
  ): void {
    const s0 = guardIds[0] ? allShadows.find((s) => s.id === guardIds[0]) ?? null : null;
    const s1 = guardIds[1] ? allShadows.find((s) => s.id === guardIds[1]) ?? null : null;
    this.guardShadows = [s0, s1];
    const hasMaster = this.ownedHouses.has('master-house');

    for (let i = 0; i < this.gateGuards.length; i++) {
      const rig = this.gateGuards[i];
      const sh = this.guardShadows[i];
      // Guards stand visibly outside the Master House gate once owned OR if explicitly assigned
      this.gateGuardDesiredVisible[i] = hasMaster || Boolean(sh);
      rig.root.visible = this.gateGuardDesiredVisible[i];
      const accentHex = sh?.accentHex ?? (i === 0 ? 0xa855f7 : 0x38bdf8);
      rig.accentMat.color.setHex(accentHex);
      rig.accentMat.emissive.setHex(accentHex);
      rig.visorMat.color.setHex(accentHex);
      const scaleBoost = sh
        ? sh.rank === 'K' || sh.rank === 'SSS'
          ? 1.24
          : sh.rank === 'SS' || sh.rank === 'S'
            ? 1.14
            : 1.02
        : 1.04;
      rig.root.scale.setScalar(scaleBoost);
    }
  }

  public syncFridgeInventory(inventory: GameItem[]): void {
    const ownedIds = new Set<string>();
    for (const item of inventory) {
      if ((item.quantity ?? 0) > 0 && (item.category === 'food' || item.id === JASMINE_TONIC_ID || item.stats.healHp)) {
        ownedIds.add(item.id);
      }
    }
    for (const node of this.fridgeStockNodes) {
      node.group.visible = node.itemIds.some((id) => ownedIds.has(id));
    }
  }

  public pulseFridgeDoorOpen(seconds = 2.6): void {
    this.fridgeForcedOpenTimer = Math.max(this.fridgeForcedOpenTimer, seconds);
  }

  private syncOwnershipColliders(): void {
    this.physics.removeBoxesByTag('medium-house-lock');
    this.physics.removeBoxesByTag('master-house-lock');

    const medOwned = this.ownedHouses.has('medium-house');
    if (this.mediumLockVeil) this.mediumLockVeil.visible = !medOwned;
    if (this.mediumLockBadge) this.mediumLockBadge.visible = !medOwned;
    if (!medOwned) {
      this.physics.addCenteredBox(
        MEDIUM_HOUSE_SPEC.doorPos.x,
        1.7,
        MEDIUM_HOUSE_SPEC.doorPos.z + 0.15,
        2.6,
        3.4,
        0.75,
        'solid',
        'stone',
        'medium-house-lock',
      );
    }

    const mastOwned = this.ownedHouses.has('master-house');
    if (this.masterLockVeil) this.masterLockVeil.visible = !mastOwned;
    if (!mastOwned) {
      this.physics.addCenteredBox(
        81.75,
        1.7,
        33.5,
        4.1,
        3.4,
        0.85,
        'solid',
        'stone',
        'master-house-lock',
      );
    }
  }

  public update(
    delta: number,
    playerPos: THREE.Vector3,
    cameraFrustum?: THREE.Frustum | null,
    distScale = 1.0,
  ): void {
    this.elapsedAcc += delta;

    // 1. Medium house frustum + distance culling + door open when owned & player close
    const medDx = playerPos.x - MEDIUM_HOUSE_SPEC.center.x;
    const medDz = playerPos.z - MEDIUM_HOUSE_SPEC.center.z;
    const distMedSq = medDx * medDx + medDz * medDz;
    const medMaxDistSq = (155 * distScale) * (155 * distScale);
    const medInFrustum =
      !cameraFrustum || distMedSq < 22 * 22 || cameraFrustum.intersectsSphere(this.mediumSphere);
    const medExtVis = distMedSq < medMaxDistSq && medInFrustum;
    if (this.mediumGroup && this.mediumGroup.visible !== medExtVis) {
      this.mediumGroup.visible = medExtVis;
    }
    if (this.mediumInteriorGroup) {
      const medIntVis = medExtVis && distMedSq < 34 * 34;
      if (this.mediumInteriorGroup.visible !== medIntVis) {
        this.mediumInteriorGroup.visible = medIntVis;
      }
    }
    if (medExtVis && distMedSq < 45 * 45) {
      const medOwned = this.ownedHouses.has('medium-house');
      const medNear =
        medOwned && Math.hypot(playerPos.x - this.mediumDoorPos.x, playerPos.z - this.mediumDoorPos.z) < 3.8;
      this.mediumDoorOpen = THREE.MathUtils.damp(this.mediumDoorOpen, medNear ? 1 : 0, 8, delta);
      if (this.mediumDoorPivot) {
        this.mediumDoorPivot.rotation.y = this.mediumDoorOpen * (Math.PI * 0.54);
      }
      if (this.mediumLockBadge && this.mediumLockBadge.visible) {
        this.mediumLockBadge.rotation.y += delta * 1.6;
        this.mediumLockBadge.position.y = 1.75 + Math.sin(this.elapsedAcc * 3.0) * 0.08;
      }
    }

    // 2. Master house frustum + distance culling + outer double gate & villa door
    const distMasterSq = (playerPos.x - 81.75) ** 2 + (playerPos.z - 49.5) ** 2;
    const mastMaxDistSq = (160 * distScale) * (160 * distScale);
    const mastInFrustum =
      !cameraFrustum || distMasterSq < 32 * 32 || cameraFrustum.intersectsSphere(this.masterSphere);
    const mastExtVis = distMasterSq < mastMaxDistSq && mastInFrustum;
    if (this.masterGroup && this.masterGroup.visible !== mastExtVis) {
      this.masterGroup.visible = mastExtVis;
    }
    if (this.masterInteriorGroup) {
      const mastIntVis = mastExtVis && distMasterSq < 38 * 38;
      if (this.masterInteriorGroup.visible !== mastIntVis) {
        this.masterInteriorGroup.visible = mastIntVis;
      }
    }

    const mastOwned = this.ownedHouses.has('master-house');
    if (mastExtVis && distMasterSq < 48 * 48) {
      const gateNear =
        mastOwned && Math.hypot(playerPos.x - this.masterGatePos.x, playerPos.z - this.masterGatePos.z) < 4.5;
      this.masterGateOpen = THREE.MathUtils.damp(this.masterGateOpen, gateNear ? 1 : 0, 7, delta);
      if (this.masterGateLeftPivot) {
        this.masterGateLeftPivot.rotation.y = -this.masterGateOpen * (Math.PI * 0.52);
      }
      if (this.masterGateRightPivot) {
        this.masterGateRightPivot.rotation.y = this.masterGateOpen * (Math.PI * 0.52);
      }

      const villaNear =
        mastOwned && Math.hypot(playerPos.x - this.masterVillaDoorPos.x, playerPos.z - this.masterVillaDoorPos.z) < 4.0;
      this.masterVillaDoorOpen = THREE.MathUtils.damp(this.masterVillaDoorOpen, villaNear ? 1 : 0, 8, delta);
      if (this.masterVillaDoorPivot) {
        this.masterVillaDoorPivot.rotation.y = this.masterVillaDoorOpen * (Math.PI * 0.52);
      }

      // 3. Refrigerator double doors swing open when player approaches kitchen fridge or eats
      if (this.fridgeForcedOpenTimer > 0) {
        this.fridgeForcedOpenTimer = Math.max(0, this.fridgeForcedOpenTimer - delta);
      }
      const fridgeNear =
        mastOwned &&
        playerPos.y < 2.2 &&
        Math.hypot(playerPos.x - this.masterFridgePos.x, playerPos.z - this.masterFridgePos.z) < 2.6;
      this.fridgeDoorOpenTarget = fridgeNear || this.fridgeForcedOpenTimer > 0 ? 1 : 0;
      this.fridgeDoorOpen = THREE.MathUtils.damp(this.fridgeDoorOpen, this.fridgeDoorOpenTarget, 8, delta);
      if (this.fridgeLeftDoorPivot) {
        this.fridgeLeftDoorPivot.rotation.y = -this.fridgeDoorOpen * (Math.PI * 0.58);
      }
      if (this.fridgeRightDoorPivot) {
        this.fridgeRightDoorPivot.rotation.y = this.fridgeDoorOpen * (Math.PI * 0.58);
      }
    }

    // 4. Gate Barrier flash & 2 Shadow Guards animations + distance culling
    if (this.masterGateBarrierFlash > 0) {
      this.masterGateBarrierFlash = Math.max(0, this.masterGateBarrierFlash - delta);
    }
    if (this.masterGateBarrierMat) {
      this.masterGateBarrierMat.opacity = (this.masterGateBarrierFlash / 0.75) * 0.52;
    }

    const guardsInRange = distMasterSq < 135 * 135;
    for (let i = 0; i < this.gateGuards.length; i++) {
      const g = this.gateGuards[i];
      const shouldShow = (mastOwned || Boolean(this.guardShadows[i])) && guardsInRange;
      if (g.root.visible !== shouldShow) {
        g.root.visible = shouldShow;
      }
      if (!shouldShow || distMasterSq >= 68 * 68) continue;
      const hover = Math.sin(this.elapsedAcc * 2.4 + i * 1.4) * 0.05;
      g.body.position.y = hover;
      g.auraRing.rotation.z += delta * 1.1 * (i === 0 ? 1 : -1);
      if (g.swingTimer > 0) {
        g.swingTimer = Math.max(0, g.swingTimer - delta);
        const t = 1 - g.swingTimer / 0.45;
        g.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.45;
        g.leftArm.rotation.x = -Math.sin(t * Math.PI) * 0.7;
      } else {
        g.rightArm.rotation.x = THREE.MathUtils.damp(g.rightArm.rotation.x, -0.22 + hover * 0.6, 8, delta);
        g.leftArm.rotation.x = THREE.MathUtils.damp(g.leftArm.rotation.x, 0.1 + hover * 0.4, 8, delta);
      }
    }

    // 5. Swimming pool gentle water shimmer + Smart TV screens animated canvas (only near Master Estate)
    if (distMasterSq < 46 * 46) {
      if (this.masterPoolWaterMesh) {
        this.masterPoolWaterMesh.position.y = 0.145 + Math.sin(this.elapsedAcc * 2.2) * 0.012;
      }
      this.tvAnimAccum += delta;
      if (this.tvAnimAccum >= 0.14) {
        this.tvAnimAccum = 0;
        this.paintAnimatedTvCanvas(this.elapsedAcc);
      }
    }
  }

  public getNearestPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    // 1. Check locked doors outside when unowned
    if (!this.ownedHouses.has('medium-house')) {
      const dMed = Math.hypot(playerPos.x - this.mediumDoorPos.x, playerPos.z - this.mediumDoorPos.z);
      if (dMed < 3.4) {
        return {
          id: 'medium-house-locked-door',
          kind: 'house_door_locked',
          houseId: 'medium-house',
          labelAr: 'بيت متوسط مقفل · السعر 500,000 د.س (اضغط F للشراء من المتجر)',
          sublabelAr: MEDIUM_HOUSE_SPEC.nameAr,
        };
      }
    } else {
      // Inside owned Medium House prompts
      const b = MEDIUM_HOUSE_SPEC.compoundBounds;
      if (
        playerPos.x >= b.minX &&
        playerPos.x <= b.maxX &&
        playerPos.z >= b.minZ &&
        playerPos.z <= b.maxZ
      ) {
        if (Math.hypot(playerPos.x - this.mediumBedPos.x, playerPos.z - this.mediumBedPos.z) < 2.8) {
          return {
            id: 'medium-house-bed',
            kind: 'home_bed',
            houseId: 'medium-house',
            labelAr: 'اضغط F · الراحة في السرير (استعادة الصحة 100%)',
            sublabelAr: MEDIUM_HOUSE_SPEC.nameAr,
          };
        }
        if (Math.hypot(playerPos.x - this.mediumStoragePos.x, playerPos.z - this.mediumStoragePos.z) < 2.8) {
          return {
            id: 'medium-house-storage',
            kind: 'home_storage',
            houseId: 'medium-house',
            labelAr: 'اضغط F · فتح الخزانة الشخصية والحقيبة',
            sublabelAr: MEDIUM_HOUSE_SPEC.nameAr,
          };
        }
      }
    }

    // 2. Check Master House locked outer gate when unowned
    if (!this.ownedHouses.has('master-house')) {
      const dMast = Math.hypot(playerPos.x - this.masterGatePos.x, playerPos.z - this.masterGatePos.z);
      if (dMast < 4.0) {
        return {
          id: 'master-house-locked-gate',
          kind: 'house_door_locked',
          houseId: 'master-house',
          labelAr: `قصر الماستر مقفل · السعر ${MASTER_HOUSE_SPEC.price.toLocaleString('en-US')} د.س (اضغط F للشراء من المتجر)`,
          sublabelAr: MASTER_HOUSE_SPEC.nameAr,
        };
      }
      return null;
    }

    // Inside owned Master House compound
    if (!this.isInsideMasterCompound(playerPos)) {
      // Allow choosing Gate Guards from just outside the gate too
      if (Math.hypot(playerPos.x - this.masterGatePos.x, playerPos.z - this.masterGatePos.z) < 4.2) {
        return {
          id: 'master-gate-guards-out',
          kind: 'master_gate_guards',
          houseId: 'master-house',
          labelAr: 'اضغط F · تحديد الظلّين الحارسين لبوابة القصر',
          sublabelAr: 'حراسة البوابة ضد دخول الغرباء',
        };
      }
      return null;
    }

    // Gate guard control pedestal inside front gate
    if (
      playerPos.y < 2.0 &&
      Math.hypot(playerPos.x - this.masterGuardTerminalPos.x, playerPos.z - this.masterGuardTerminalPos.z) < 2.8
    ) {
      return {
        id: 'master-gate-guards-in',
        kind: 'master_gate_guards',
        houseId: 'master-house',
        labelAr: 'اضغط F · تحديد الظلّين الحارسين للبوابة',
        sublabelAr: 'يمنعان أي غريب من دخول قصرك عداك',
      };
    }

    const isSecondFloor = playerPos.y >= 3.2;

    if (!isSecondFloor) {
      // Ground Floor Kitchen Fridge
      if (Math.hypot(playerPos.x - this.masterFridgePos.x, playerPos.z - this.masterFridgePos.z) < 2.6) {
        return {
          id: 'master-kitchen-fridge',
          kind: 'master_fridge',
          houseId: 'master-house',
          floorNumber: 1,
          labelAr: 'اضغط F · فتح الثلاجة وتناول الطعام المخزّن',
          sublabelAr: 'مطبخ الطابق السفلي · البراد الكبير',
        };
      }
      // Floor 1 Sofa
      if (Math.hypot(playerPos.x - this.masterSofa1Pos.x, playerPos.z - this.masterSofa1Pos.z) < 2.4) {
        return {
          id: 'master-sofa-f1',
          kind: 'master_sofa',
          houseId: 'master-house',
          floorNumber: 1,
          sofaPos: { x: 77.6, y: 0.25, z: 53.35 },
          sofaYaw: Math.PI,
          labelAr: 'اضغط F · الجلوس على الكنبة وفتح كاميرات المدينة',
          sublabelAr: 'غرفة الجلوس · الطابق الأول',
        };
      }
      // Floor 1 TV
      if (Math.hypot(playerPos.x - this.masterTv1Pos.x, playerPos.z - this.masterTv1Pos.z) < 2.5) {
        return {
          id: 'master-tv-f1',
          kind: 'master_tv',
          houseId: 'master-house',
          floorNumber: 1,
          labelAr: 'اضغط F · تشغيل تلفاز كاميرات المدينة',
          sublabelAr: 'غرفة الجلوس · الطابق الأول',
        };
      }
      // Floor 1 Bed & Wardrobe
      if (Math.hypot(playerPos.x - this.masterBed1Pos.x, playerPos.z - this.masterBed1Pos.z) < 2.9) {
        return {
          id: 'master-bed-f1',
          kind: 'home_bed',
          houseId: 'master-house',
          floorNumber: 1,
          labelAr: 'اضغط F · الراحة في سرير الطابق الأول',
          sublabelAr: 'غرفة النوم · الطابق الأول',
        };
      }
      if (Math.hypot(playerPos.x - this.masterStorage1Pos.x, playerPos.z - this.masterStorage1Pos.z) < 2.5) {
        return {
          id: 'master-storage-f1',
          kind: 'home_storage',
          houseId: 'master-house',
          floorNumber: 1,
          labelAr: 'اضغط F · فتح الخزانة الشخصية والحقيبة',
          sublabelAr: 'غرفة النوم · الطابق الأول',
        };
      }
    } else {
      // Second Floor Sofa
      if (Math.hypot(playerPos.x - this.masterSofa2Pos.x, playerPos.z - this.masterSofa2Pos.z) < 2.4) {
        return {
          id: 'master-sofa-f2',
          kind: 'master_sofa',
          houseId: 'master-house',
          floorNumber: 2,
          sofaPos: { x: 78.0, y: 4.1, z: 53.35 },
          sofaYaw: Math.PI,
          labelAr: 'اضغط F · الجلوس على الكنبة وفتح كاميرات المدينة',
          sublabelAr: 'غرفة الجلوس · الطابق الثاني',
        };
      }
      // Second Floor TV
      if (Math.hypot(playerPos.x - this.masterTv2Pos.x, playerPos.z - this.masterTv2Pos.z) < 2.5) {
        return {
          id: 'master-tv-f2',
          kind: 'master_tv',
          houseId: 'master-house',
          floorNumber: 2,
          labelAr: 'اضغط F · تشغيل تلفاز كاميرات المدينة',
          sublabelAr: 'غرفة الجلوس · الطابق الثاني',
        };
      }
      // Second Floor Bed & Wardrobe
      if (Math.hypot(playerPos.x - this.masterBed2Pos.x, playerPos.z - this.masterBed2Pos.z) < 2.9) {
        return {
          id: 'master-bed-f2',
          kind: 'home_bed',
          houseId: 'master-house',
          floorNumber: 2,
          labelAr: 'اضغط F · الراحة في سرير الماستر (الطابق الثاني)',
          sublabelAr: 'غرفة النوم الرئيسية · الطابق الثاني',
        };
      }
      if (Math.hypot(playerPos.x - this.masterStorage2Pos.x, playerPos.z - this.masterStorage2Pos.z) < 2.5) {
        return {
          id: 'master-storage-f2',
          kind: 'home_storage',
          houseId: 'master-house',
          floorNumber: 2,
          labelAr: 'اضغط F · فتح الخزانة الملكية والحقيبة',
          sublabelAr: 'غرفة النوم الرئيسية · الطابق الثاني',
        };
      }
    }

    return null;
  }

  public dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.texs.forEach((t) => t.dispose());
  }
}
