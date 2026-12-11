import * as THREE from 'three';
import {
  CityConquestPurchasedBuilding,
  CityConquestWallTier,
  MilitaryBuildingHealthState,
} from '../types/game';
import {
  CITY_ADMIN_BUILDING_SPOT,
  CITY_CONQUEST_CENTER,
  CITY_CONQUEST_HALF,
  CITY_CONQUEST_WALL_HEIGHT,
  HOUSE_BUILDING_SPECS,
  PALACE_ROOMS,
  SHOP_BUILDING_SPECS,
  WALL_TIER_SPECS,
  ccWorldX,
  ccWorldZ,
  getOrientedFootprint,
} from './cityConquestData';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';

/**
 * Builds a self-contained, grounded 3D wall section model for both in-world wall upgrades
 * and interactive Shop 3D preview rendering.
 */
export function createWallSectionPreviewModel(tier: CityConquestWallTier): {
  group: THREE.Group;
  dispose: () => void;
} {
  const spec = WALL_TIER_SPECS[tier];
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const baseMat = trackM(
    new THREE.MeshStandardMaterial({
      color: spec.wallColorHex,
      roughness: tier === 'legendary' || tier === 'royal_armored' ? 0.38 : 0.78,
      metalness: tier === 'legendary' ? 0.45 : tier === 'royal_armored' ? 0.55 : tier === 'reinforced' ? 0.3 : 0.06,
    }),
  );
  const trimMat = trackM(
    new THREE.MeshStandardMaterial({
      color: spec.trimColorHex,
      roughness: tier === 'royal_armored' || tier === 'legendary' ? 0.24 : 0.62,
      metalness: tier === 'royal_armored' || tier === 'legendary' ? 0.82 : 0.16,
    }),
  );
  const accentMat = trackM(
    new THREE.MeshStandardMaterial({
      color: spec.accentColorHex,
      roughness: 0.25,
      metalness: 0.72,
      emissive: tier === 'legendary' ? 0x10b981 : tier === 'reinforced' ? 0x0284c7 : 0x000000,
      emissiveIntensity: tier === 'legendary' ? 1.1 : tier === 'reinforced' ? 0.55 : 0,
    }),
  );

  // Main wall core & plinth
  const plinth = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.6, 0.7, 2.5)), trimMat);
  plinth.position.set(0, 0.35, 0);
  group.add(plinth);

  const wallCore = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.2, 4.4, 2.0)), baseMat);
  wallCore.position.set(0, 2.9, 0);
  wallCore.castShadow = true;
  wallCore.receiveShadow = true;
  group.add(wallCore);

  // Parapet coping
  const coping = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.6, 0.35, 2.45)), trimMat);
  coping.position.set(0, 5.25, 0);
  group.add(coping);

  // Merlons along top
  for (let mx = -3.3; mx <= 3.31; mx += 1.65) {
    const merlon = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.95, 0.75, 0.48)), trimMat);
    merlon.position.set(mx, 5.8, 0.92);
    group.add(merlon);
  }

  // Twin flanking buttresses/mini-bastions
  for (const bx of [-3.6, 3.6]) {
    const buttress = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.15, 5.4, 2.7)), trimMat);
    buttress.position.set(bx, 2.7, 0);
    group.add(buttress);
  }

  if (tier === 'stone') {
    // Heavy stone masonry ribs & arched niches
    for (const rx of [-1.4, 1.4]) {
      const rib = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.7, 4.6, 2.35)), accentMat);
      rib.position.set(rx, 2.6, 0);
      group.add(rib);
    }
  } else if (tier === 'reinforced') {
    // Iron armor belt, spiked iron chevrons & cyan lantern sconces
    const ironBelt = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.4, 0.55, 2.28)), accentMat);
    ironBelt.position.set(0, 3.1, 0);
    group.add(ironBelt);
    for (let sx = -3.2; sx <= 3.21; sx += 0.8) {
      const spike = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.14, 0.72, 6)), trimMat);
      spike.position.set(sx, 2.15, 1.25);
      spike.rotation.x = Math.PI * 0.34;
      group.add(spike);
    }
    for (const bx of [-3.6, 3.6]) {
      const cap = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.36, 0)), accentMat);
      cap.position.set(bx, 5.9, 0);
      group.add(cap);
    }
  } else if (tier === 'royal_armored') {
    // Gilded armor plates, heraldic shields & golden finials
    const shieldMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.25 }),
    );
    const band = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.45, 0.42, 2.32)), trimMat);
    band.position.set(0, 3.55, 0);
    group.add(band);
    for (const sx of [-1.8, 0, 1.8]) {
      const plate = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.1, 2.3, 0.2)), trimMat);
      plate.position.set(sx, 2.8, 1.05);
      group.add(plate);
      const crest = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.36, 0.28, 0.16, 6)), shieldMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(sx, 2.9, 1.18);
      group.add(crest);
    }
    for (const bx of [-3.6, 3.6]) {
      const dome = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.7, 1.35, 6)), trimMat);
      dome.position.set(bx, 6.0, 0);
      group.add(dome);
    }
  } else if (tier === 'legendary') {
    // Obsidian citadel wall, glowing emerald runes, floating crystal pylons & crown spires
    const runeBand = new THREE.Mesh(trackG(new THREE.BoxGeometry(8.5, 0.34, 2.36)), accentMat);
    runeBand.position.set(0, 3.4, 0);
    group.add(runeBand);
    for (const sx of [-1.8, 0, 1.8]) {
      const diamond = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.5, 0)), accentMat);
      diamond.position.set(sx, 3.4, 1.24);
      group.add(diamond);
    }
    for (const bx of [-3.6, 3.6]) {
      const spire = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.72, 1.9, 6)), trimMat);
      spire.position.set(bx, 6.3, 0);
      group.add(spire);
      const crystal = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.38, 0)), accentMat);
      crystal.position.set(bx, 7.65, 0);
      group.add(crystal);
    }
  }

  return {
    group,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export class CityConquestBuilder {
  public readonly root = new THREE.Group();
  public readonly connectingRoadGroup = new THREE.Group();
  public readonly surfacePortalGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private readonly lv2Group = new THREE.Group();
  private readonly lv3Group = new THREE.Group();
  private readonly wallUpgradeGroup = new THREE.Group();
  private wallUpgradeGeos: THREE.BufferGeometry[] = [];
  private wallUpgradeMats: THREE.Material[] = [];

  private readonly purchasedBuildingsGroup = new THREE.Group();
  private readonly purchasedBuildingMeshes = new Map<string, THREE.Group>();
  private readonly purchasedBuildingData = new Map<string, CityConquestPurchasedBuilding>();
  private readonly registeredBuildingColliderTags = new Set<string>();
  private purchasedBuildingsGeos: THREE.BufferGeometry[] = [];
  private purchasedBuildingsMats: THREE.Material[] = [];

  private readonly editorGhostGroup = new THREE.Group();
  private editorGhostBox!: THREE.Mesh;
  private editorGhostWire!: THREE.LineSegments;
  private editorGhostArrow!: THREE.Mesh;
  private editorGhostMatValid!: THREE.MeshBasicMaterial;
  private editorGhostMatInvalid!: THREE.MeshBasicMaterial;
  private editorWireMatValid!: THREE.LineBasicMaterial;
  private editorWireMatInvalid!: THREE.LineBasicMaterial;

  private readonly bannerMeshes: THREE.Mesh[] = [];
  private readonly crystalOrbMeshes: THREE.Mesh[] = [];
  private fountainWaterMesh: THREE.Mesh | null = null;
  private adminCrystalMesh: THREE.Mesh | null = null;

  private readonly destructibleParts: Record<
    'cc-main-gate' | 'cc-palace-bastion' | 'cc-citadel-walls' | 'cc-commercial-quarter',
    Array<{ mesh: THREE.Object3D; baseY: number; tiltSign: number }>
  > = {
    'cc-main-gate': [],
    'cc-palace-bastion': [],
    'cc-citadel-walls': [],
    'cc-commercial-quarter': [],
  };

  private bannerMatPre!: THREE.MeshStandardMaterial;
  private bannerMatConquered!: THREE.MeshStandardMaterial;
  private palaceGlowMatPre!: THREE.MeshStandardMaterial;
  private palaceGlowMatConquered!: THREE.MeshStandardMaterial;
  private throneAuraMat!: THREE.MeshStandardMaterial;
  private goldTrimMat!: THREE.MeshStandardMaterial;

  constructor(private readonly sharedMats: MaterialLibrary, physics: CollisionWorld) {
    this.root.name = 'CityConquestWorld';
    this.root.position.set(CITY_CONQUEST_CENTER.x, CITY_CONQUEST_CENTER.y, CITY_CONQUEST_CENTER.z);
    this.root.rotation.y = Math.PI;
    this.connectingRoadGroup.name = 'CityConquestConnectingRoad';
    this.surfacePortalGroup.name = 'CityConquestSurfacePortal';
    this.surfacePortalGroup.visible = false;
    this.wallUpgradeGroup.name = 'CityConquestWallUpgrades';
    this.purchasedBuildingsGroup.name = 'CityConquestPurchasedBuildings';
    this.editorGhostGroup.name = 'CityConquestEditorGhost';
    this.editorGhostGroup.visible = false;

    this.initMaterials();
    this.buildConnectingHighway(physics);
    this.buildGroundAndBoulevards(physics);
    this.buildPerimeterWallsAndTowers(physics);
    this.buildPlazaAndFountain(physics);
    this.buildResourceYardsAndTownhouses(physics);
    this.buildCityAdminPavilion(physics);
    this.buildGrandRoyalPalace(physics);
    this.buildLivingKingdomDetails(physics);
    this.buildInstancedProps();
    this.buildEditorGhost();
    this.root.add(this.wallUpgradeGroup);
    this.root.add(this.purchasedBuildingsGroup);
    this.root.add(this.editorGhostGroup);

    for (const m of this.bannerMeshes) m.userData.noStaticBatch = true;
    for (const m of this.crystalOrbMeshes) m.userData.noStaticBatch = true;
    if (this.fountainWaterMesh) this.fountainWaterMesh.userData.noStaticBatch = true;
    if (this.adminCrystalMesh) this.adminCrystalMesh.userData.noStaticBatch = true;
    this.lv2Group.userData.noStaticBatch = true;
    this.lv3Group.userData.noStaticBatch = true;
    this.wallUpgradeGroup.userData.noStaticBatch = true;
    this.purchasedBuildingsGroup.userData.noStaticBatch = true;
    this.editorGhostGroup.userData.noStaticBatch = true;

    batchStaticGroupMeshes(this.connectingRoadGroup, {
      cellSize: 64,
      trackGeo: (g) => this.trackGeo(g),
      disableSmallShadows: true,
      freezeMatrices: true,
    });
    batchStaticGroupMeshes(this.root, {
      cellSize: 44,
      trackGeo: (g) => this.trackGeo(g),
      disableSmallShadows: true,
      freezeMatrices: true,
    });
    for (const grp of [this.lv2Group, this.lv3Group]) {
      grp.traverse((obj) => {
        if (obj === grp || this.crystalOrbMeshes.includes(obj as THREE.Mesh)) return;
        obj.matrixAutoUpdate = false;
        obj.updateMatrix();
      });
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private addBox(
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    physics?: CollisionWorld,
    tag = 'cc-solid',
    castShadow = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(lx, ly, lz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    if (physics) {
      const wx = ccWorldX(lx);
      const wz = ccWorldZ(lz);
      physics.addBox({
        tag,
        minX: wx - w * 0.5,
        maxX: wx + w * 0.5,
        minY: ly - h * 0.5,
        maxY: ly + h * 0.5,
        minZ: wz - d * 0.5,
        maxZ: wz + d * 0.5,
        kind: 'solid',
        surface: 'stone',
      });
    }
    return mesh;
  }

  private initMaterials(): void {
    this.bannerMatPre = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.4,
        roughness: 0.65,
      }),
    );
    this.bannerMatConquered = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
        roughness: 0.55,
      }),
    );
    this.palaceGlowMatPre = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.6,
        roughness: 0.25,
      }),
    );
    this.palaceGlowMatConquered = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.7,
        roughness: 0.22,
      }),
    );
    this.throneAuraMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.55,
        roughness: 0.3,
      }),
    );
    this.goldTrimMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.78, roughness: 0.25 }),
    );
  }

  private buildConnectingHighway(physics: CollisionWorld): void {
    const roadStoneMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbfb199, roughness: 0.72, metalness: 0.04 }),
    );
    const cobbleApronMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8d8374, roughness: 0.85, metalness: 0.02 }),
    );
    const runnerMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c1d24, roughness: 0.86 }),
    );
    const goldMat = this.goldTrimMat;

    // Wide cobbled shoulder bed from KIRO CITY South Gate (z=69) to CITY CONQUEST Main Gate (z=124)
    const shoulder = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(24, 0.04, 58)),
      cobbleApronMat,
    );
    shoulder.position.set(0, -0.01, 97);
    shoulder.receiveShadow = true;
    this.connectingRoadGroup.add(shoulder);

    // Outer entrance forecourt plaza right in front of CITY CONQUEST Main Gate (z = 112..125)
    const forecourt = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(36, 0.06, 15)),
      roadStoneMat,
    );
    forecourt.position.set(0, 0.015, 118);
    forecourt.receiveShadow = true;
    this.connectingRoadGroup.add(forecourt);

    // Clear 13.5m wide paved stone connecting highway straight from KIRO CITY South Gate to CITY CONQUEST Main Gate
    const mainRoad = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(13.5, 0.06, 56)),
      roadStoneMat,
    );
    mainRoad.position.set(0, 0.022, 97);
    mainRoad.receiveShadow = true;
    this.connectingRoadGroup.add(mainRoad);

    physics.addBox({
      tag: 'cc-connecting-highway',
      minX: -18,
      maxX: 18,
      minY: -1,
      maxY: 0.05,
      minZ: 68.5,
      maxZ: 125.5,
      kind: 'platform',
      surface: 'stone',
    });

    // Royal crimson runner & twin gold curb strips guiding the eye directly to the Main Gate
    const runner = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(3.4, 0.07, 55)),
      runnerMat,
    );
    runner.position.set(0, 0.032, 97);
    runner.receiveShadow = true;
    this.connectingRoadGroup.add(runner);

    for (const gx of [-1.85, 1.85, -6.75, 6.75]) {
      const curb = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.32, 0.09, 55.5)),
        goldMat,
      );
      curb.position.set(gx, 0.045, 97);
      this.connectingRoadGroup.add(curb);
    }

    // Highway royal lamp posts & cypress trees framing the walk between both cities
    const lampZ = [78, 90, 102, 113];
    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 4.6, 8));
    const headGeo = this.trackGeo(new THREE.OctahedronGeometry(0.38, 0));
    const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 2.1, 7));
    const crownGeo = this.trackGeo(new THREE.ConeGeometry(1.3, 5.4, 8));

    const poleInst = new THREE.InstancedMesh(poleGeo, goldMat, lampZ.length * 2);
    const headInst = new THREE.InstancedMesh(headGeo, this.sharedMats.lanternGlow, lampZ.length * 2);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.sharedMats.bark, lampZ.length * 2);
    const crownInst = new THREE.InstancedMesh(crownGeo, this.sharedMats.foliageCypress, lampZ.length * 2);
    const dummy = new THREE.Object3D();

    let li = 0;
    let ti = 0;
    for (const rz of lampZ) {
      for (const side of [-1, 1] as const) {
        dummy.position.set(side * 8.4, 2.3, rz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleInst.setMatrixAt(li, dummy.matrix);

        dummy.position.set(side * 8.4, 4.85, rz);
        dummy.updateMatrix();
        headInst.setMatrixAt(li, dummy.matrix);
        li++;

        dummy.position.set(side * 10.6, 1.05, rz + 3);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(ti, dummy.matrix);

        dummy.position.set(side * 10.6, 4.2, rz + 3);
        dummy.updateMatrix();
        crownInst.setMatrixAt(ti, dummy.matrix);
        ti++;
      }
    }
    poleInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    this.connectingRoadGroup.add(poleInst, headInst, trunkInst, crownInst);

    // Subtle sky beacon spire above CITY CONQUEST Main Gate visible from KIRO CITY skyline
    const beaconMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    const beacon = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.28, 0.85, 32, 12)),
      beaconMat,
    );
    beacon.position.set(0, 26, 124);
    this.connectingRoadGroup.add(beacon);
  }

  private buildGroundAndBoulevards(physics: CollisionWorld): void {
    const marbleFloorMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.78, metalness: 0.03 }),
    );
    const royalRoadMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb9aa90, roughness: 0.68, metalness: 0.05 }),
    );
    const carpetRoadMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c1d24, roughness: 0.86 }),
    );
    const goldMat = this.goldTrimMat;

    const ground = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(CITY_CONQUEST_HALF * 2.15, CITY_CONQUEST_HALF * 2.15)),
      marbleFloorMat,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);

    // Walkable stone ground collider spanning entire CITY CONQUEST
    physics.addBox({
      tag: 'cc-ground-slab',
      minX: ccWorldX(CITY_CONQUEST_HALF + 4),
      maxX: ccWorldX(-CITY_CONQUEST_HALF - 4),
      minY: -2,
      maxY: 0,
      minZ: ccWorldZ(CITY_CONQUEST_HALF + 4),
      maxZ: ccWorldZ(-CITY_CONQUEST_HALF - 4),
      kind: 'platform',
      surface: 'stone',
    });

    // Main North-South Royal Avenue (Main Gate z=72 to Palace Steps z=-24)
    const mainAve = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(14, 0.06, 98)), royalRoadMat);
    mainAve.position.set(0, 0.03, 24);
    mainAve.receiveShadow = true;
    this.root.add(mainAve);

    // Crimson Royal Carpet strip down center avenue
    const carpet = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(4.4, 0.075, 96)), carpetRoadMat);
    carpet.position.set(0, 0.04, 24);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    // East-West Grand Cross Avenue at z = +10 (Plaza level) & z = +38 (Market level)
    for (const cz of [10, 38]) {
      const ewRoad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(132, 0.06, 10)), royalRoadMat);
      ewRoad.position.set(0, 0.03, cz);
      ewRoad.receiveShadow = true;
      this.root.add(ewRoad);
    }

    // Gold border trims along Royal Carpet
    for (const gx of [-2.4, 2.4]) {
      const trim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.09, 96)), goldMat);
      trim.position.set(gx, 0.045, 24);
      this.root.add(trim);
    }
  }

  private buildPerimeterWallsAndTowers(physics: CollisionWorld): void {
    const wallMat = this.sharedMats.aleppoStone;
    const ablaqMat = this.sharedMats.ablaq;
    const trimMat = this.sharedMats.limestoneTrim;
    const woodMat = this.sharedMats.woodDark;
    const ironMat = this.sharedMats.wroughtIron;
    const goldMat = this.goldTrimMat;
    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
    );

    const wallH = CITY_CONQUEST_WALL_HEIGHT;
    const wallY = wallH * 0.5;
    const gateHalf = 7.0;

    // Front Wall (local z=+72 -> world z=124 facing KIRO CITY) with wide Main Gate opening (-7..+7)
    this.addBox(-41, wallY, 72, 68, wallH, 3.8, wallMat, physics, 'cc-wall-front-w');
    this.addBox(41, wallY, 72, 68, wallH, 3.8, wallMat, physics, 'cc-wall-front-e');
    // Decorative stone ablaq course + walkable top parapet deck along front wall
    this.addBox(-41, 5.4, 72, 68, 0.9, 4.0, ablaqMat);
    this.addBox(41, 5.4, 72, 68, 0.9, 4.0, ablaqMat);
    this.addBox(-41, wallH + 0.12, 72, 68, 0.24, 4.1, trimMat);
    this.addBox(41, wallH + 0.12, 72, 68, 0.24, 4.1, trimMat);

    // Monumental Main Gatehouse overhead bridge (open clearance y = 0..6.8m)
    const gateBridge = this.addBox(0, 8.2, 72, 16.5, 2.8, 4.6, trimMat);
    gateBridge.userData.noStaticBatch = true;
    this.destructibleParts['cc-main-gate'].push({ mesh: gateBridge, baseY: 8.2, tiltSign: 1 });
    const gateGoldCap = this.addBox(0, 9.85, 72, 17.5, 0.65, 5.0, goldMat);
    gateGoldCap.userData.noStaticBatch = true;
    this.destructibleParts['cc-main-gate'].push({ mesh: gateGoldCap, baseY: 9.85, tiltSign: -1 });
    // Raised iron portcullis spikes & heraldic crown crest high above the 6.8m clearance
    for (let px = -5.4; px <= 5.41; px += 1.35) {
      this.addBox(px, 6.72, 74.1, 0.2, 0.72, 0.2, ironMat);
    }
    this.addBox(0, 7.05, 74.1, 12.2, 0.24, 0.24, ironMat);
    const gateCrest = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.95, 0)), goldMat);
    gateCrest.position.set(0, 11.15, 72);
    gateCrest.userData.noStaticBatch = true;
    this.root.add(gateCrest);
    this.destructibleParts['cc-main-gate'].push({ mesh: gateCrest, baseY: 11.15, tiltSign: 1 });
    // Gatehouse flanking guard lanterns & iron braziers
    for (const dir of [-1, 1] as const) {
      this.addBox(dir * 8.6, 1.3, 74.8, 0.9, 2.6, 0.9, ablaqMat);
      const brazierGlow = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
        this.sharedMats.lanternGlow,
      );
      brazierGlow.position.set(dir * 8.6, 2.85, 74.8);
      this.root.add(brazierGlow);
    }
    // Open massive timber & iron gate leaves tucked against gatehouse flanks (14m open road!)
    for (const dir of [-1, 1] as const) {
      const dx = dir * 6.9;
      this.addBox(dx, 3.3, 69.2, 0.42, 6.6, 3.8, woodMat);
      this.addBox(dx, 1.8, 69.2, 0.52, 0.24, 3.9, ironMat);
      this.addBox(dx, 4.8, 69.2, 0.52, 0.24, 3.9, ironMat);
    }

    // Rear Wall behind Palace (local z=-72 -> world z=268) with Rear Gate opening (-5..+5)
    this.addBox(-40, wallY, -72, 70, wallH, 3.8, wallMat, physics, 'cc-wall-rear-w');
    this.addBox(40, wallY, -72, 70, wallH, 3.8, wallMat, physics, 'cc-wall-rear-e');
    this.addBox(0, 8.0, -72, 12, 2.4, 4.2, trimMat);
    this.addBox(0, 9.45, -72, 12.8, 0.5, 4.5, goldMat);

    // East & West Walls with side gate openings at z = 10 (-5..+5)
    for (const wx of [-74, 74]) {
      this.addBox(wx, wallY, -33, 3.8, wallH, 74, wallMat, physics, `cc-wall-side-n-${wx}`);
      this.addBox(wx, wallY, 43, 3.8, wallH, 54, wallMat, physics, `cc-wall-side-s-${wx}`);
      this.addBox(wx, 8.1, 10, 4.2, 2.4, 14, trimMat);
      this.addBox(wx, 9.5, 10, 4.5, 0.45, 14.6, goldMat);
    }

    // Battlement crenelations & arrow-slit ribs along front, rear, and side walls (InstancedMesh)
    const merlonGeo = this.trackGeo(new THREE.BoxGeometry(1.5, 0.9, 0.58));
    const merlonTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
    for (let mx = -68; mx <= 68; mx += 4.5) {
      if (Math.abs(mx) < 13) continue;
      merlonTransforms.push({ x: mx, y: wallH + 0.55, z: 73.7, rotY: 0 });
      merlonTransforms.push({ x: mx, y: wallH + 0.55, z: -73.7, rotY: 0 });
      if (Math.abs(mx) % 9 < 4.5) {
        this.addBox(mx, 4.2, 74.05, 0.36, 2.4, 0.25, ironMat);
      }
    }
    for (let mz = -66; mz <= 66; mz += 4.8) {
      if (Math.abs(mz - 10) < 7) continue;
      for (const wx of [-75.7, 75.7]) {
        merlonTransforms.push({ x: wx, y: wallH + 0.55, z: mz, rotY: Math.PI / 2 });
      }
    }
    if (merlonTransforms.length > 0) {
      const merlonInst = new THREE.InstancedMesh(merlonGeo, trimMat, merlonTransforms.length);
      merlonInst.receiveShadow = true;
      const mDummy = new THREE.Object3D();
      for (let i = 0; i < merlonTransforms.length; i++) {
        const mt = merlonTransforms[i];
        mDummy.position.set(mt.x, mt.y, mt.z);
        mDummy.rotation.set(0, mt.rotY, 0);
        mDummy.scale.set(1, 1, 1);
        mDummy.updateMatrix();
        merlonInst.setMatrixAt(i, mDummy.matrix);
      }
      merlonInst.instanceMatrix.needsUpdate = true;
      merlonInst.computeBoundingSphere();
      this.root.add(merlonInst);
    }

    // 4 Corner Watchtowers + 2 Main Gate Bastions + 4 Mid-Wall Towers (flat open top decks for guards!)
    const towerSpots: Array<{ x: number; z: number; size: number; height: number; smallSpire?: boolean }> = [
      { x: -72, z: -72, size: 8.0, height: 16.5 },
      { x: 72, z: -72, size: 8.0, height: 16.5 },
      { x: -72, z: 72, size: 8.0, height: 16.5 },
      { x: 72, z: 72, size: 8.0, height: 16.5 },
      { x: -11.5, z: 72, size: 6.2, height: 15.2, smallSpire: true },
      { x: 11.5, z: 72, size: 6.2, height: 15.2, smallSpire: true },
      { x: -74, z: 34, size: 5.4, height: 13.4, smallSpire: true },
      { x: 74, z: 34, size: 5.4, height: 13.4, smallSpire: true },
      { x: -74, z: -24, size: 5.4, height: 13.4, smallSpire: true },
      { x: 74, z: -24, size: 5.4, height: 13.4, smallSpire: true },
    ];
    for (const tw of towerSpots) {
      this.addBox(tw.x, 1.1, tw.z, tw.size + 0.8, 2.2, tw.size + 0.8, ablaqMat);
      this.addBox(tw.x, tw.height * 0.5, tw.z, tw.size, tw.height, tw.size, wallMat, physics, 'cc-tower');
      this.addBox(tw.x, tw.height * 0.72, tw.z, tw.size + 0.35, 0.9, tw.size + 0.35, ablaqMat);
      this.addBox(tw.x, tw.height + 0.35, tw.z, tw.size + 1.0, 0.7, tw.size + 1.0, goldMat);
      // Corner battlement posts leaving center platform open so tower guards stand visibly on top
      const postOff = tw.size * 0.5 + 0.15;
      for (const px of [-postOff, postOff]) {
        for (const pz of [-postOff, postOff]) {
          this.addBox(tw.x + px, tw.height + 1.0, tw.z + pz, 0.72, 0.9, 0.72, trimMat);
        }
      }
      if (!tw.smallSpire) {
        const turret = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(1.4, 3.2, 6)),
          roofMat,
        );
        turret.position.set(tw.x, tw.height + 2.2, tw.z);
        turret.castShadow = true;
        turret.userData.noStaticBatch = true;
        this.root.add(turret);
        this.destructibleParts['cc-citadel-walls'].push({
          mesh: turret,
          baseY: tw.height + 2.2,
          tiltSign: tw.x < 0 ? 1 : -1,
        });
        const finial = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.42, 0)), goldMat);
        finial.position.set(tw.x, tw.height + 4.05, tw.z);
        finial.userData.noStaticBatch = true;
        this.root.add(finial);
        this.destructibleParts['cc-citadel-walls'].push({
          mesh: finial,
          baseY: tw.height + 4.05,
          tiltSign: tw.x < 0 ? -1 : 1,
        });
      } else {
        const sconce = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
          this.sharedMats.lanternGlow,
        );
        sconce.position.set(tw.x, tw.height + 1.45, tw.z);
        this.root.add(sconce);
      }
    }

    // Walkable Stone Wall Access Ramps inside Main Wall flanks (lx = ±26, lz = 52..70)
    for (const sign of [-1, 1]) {
      const rampX = sign * 26;
      const ramp = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(4.4, 0.5, 18.5)), trimMat);
      ramp.position.set(rampX, wallH * 0.5, 61);
      ramp.rotation.x = -Math.atan2(wallH, 17.5);
      ramp.receiveShadow = true;
      this.root.add(ramp);

      physics.addRamp({
        minX: ccWorldX(rampX) - 2.2,
        maxX: ccWorldX(rampX) + 2.2,
        minZ: ccWorldZ(70),
        maxZ: ccWorldZ(52),
        startY: wallH,
        endY: 0,
        axis: 'z',
        surface: 'stone',
      });
    }
    void gateHalf;
  }

  private buildPlazaAndFountain(physics: CollisionWorld): void {
    const marbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4ede1, roughness: 0.48, metalness: 0.06 }),
    );
    const goldMat = this.goldTrimMat;
    const waterMat = this.sharedMats.water;

    // Grand Octagonal Plaza Dais
    const plazaFloor = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(16, 16.5, 0.16, 24)),
      marbleMat,
    );
    plazaFloor.position.set(0, 0.08, 10);
    plazaFloor.receiveShadow = true;
    this.root.add(plazaFloor);

    // Royal Fountain centerpiece at (0, 0, 10)
    const basinOuter = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(4.6, 5.0, 0.95, 18)),
      marbleMat,
    );
    basinOuter.position.set(0, 0.48, 10);
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    this.root.add(basinOuter);
    physics.addBox({
      tag: 'cc-fountain',
      minX: ccWorldX(4.4),
      maxX: ccWorldX(-4.4),
      minY: 0,
      maxY: 2.2,
      minZ: ccWorldZ(10 + 4.4),
      maxZ: ccWorldZ(10 - 4.4),
      kind: 'solid',
      surface: 'stone',
    });

    const waterDisc = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(4.1, 4.1, 0.1, 20)), waterMat);
    waterDisc.position.set(0, 0.9, 10);
    this.root.add(waterDisc);
    this.fountainWaterMesh = waterDisc;

    const fountainStem = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 2.7, 14)), goldMat);
    fountainStem.position.set(0, 1.95, 10);
    fountainStem.castShadow = true;
    this.root.add(fountainStem);

    const upperBowl = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(2.1, 0.8, 0.55, 16)), marbleMat);
    upperBowl.position.set(0, 2.85, 10);
    this.root.add(upperBowl);

    const orb = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.6, 0)), this.palaceGlowMatConquered);
    orb.position.set(0, 4.05, 10);
    this.root.add(orb);
    this.crystalOrbMeshes.push(orb);
  }

  private buildResourceYardsAndTownhouses(physics: CollisionWorld): void {
    const plasterList = [
      this.sharedMats.plasterWarm,
      this.sharedMats.plasterOchre,
      this.sharedMats.plasterTerracotta,
      this.sharedMats.plasterMutedBlue,
    ];
    const woodMat = this.sharedMats.woodDark;
    const stoneMat = this.sharedMats.aleppoStone;
    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 }),
    );

    // Noble Residences & Civic Houses along West & East Quarters
    const houseCoords: Array<{ x: number; z: number; w: number; h: number; d: number; matIdx: number }> = [
      { x: -34, z: -12, w: 12, h: 8.5, d: 12, matIdx: 0 },
      { x: -54, z: -12, w: 11, h: 9.5, d: 12, matIdx: 1 },
      { x: 34, z: -12, w: 12, h: 8.5, d: 12, matIdx: 0 },
      { x: 54, z: -12, w: 11, h: 9.5, d: 12, matIdx: 3 },
      { x: -34, z: 24, w: 12, h: 7.5, d: 10, matIdx: 2 },
      { x: 34, z: 24, w: 12, h: 7.5, d: 10, matIdx: 1 },
      { x: -34, z: 54, w: 12, h: 7.8, d: 11, matIdx: 0 },
      { x: 34, z: 54, w: 12, h: 7.8, d: 11, matIdx: 2 },
    ];
    for (let hIdx = 0; hIdx < houseCoords.length; hIdx++) {
      const hc = houseCoords[hIdx];
      this.addBox(hc.x, hc.h * 0.5, hc.z, hc.w, hc.h, hc.d, plasterList[hc.matIdx], physics, 'cc-townhouse');
      const roof = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(hc.w + 0.9, 0.75, hc.d + 0.9)),
        roofMat,
      );
      roof.position.set(hc.x, hc.h + 0.35, hc.z);
      roof.castShadow = true;
      roof.userData.noStaticBatch = true;
      this.root.add(roof);
      this.destructibleParts['cc-commercial-quarter'].push({
        mesh: roof,
        baseY: hc.h + 0.35,
        tiltSign: hIdx % 2 === 0 ? 1 : -1,
      });
    }

    // West Resource Yard: Royal Lumber Mill (x: -54, z: 46)
    this.addBox(-56, 2.4, 52, 8, 4.8, 6, woodMat, physics, 'cc-lumber-mill');
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 5.2, 10)), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(-48, 0.45 + Math.floor(i / 2) * 0.85, 45 + (i % 2) * 1.1);
      log.castShadow = true;
      this.root.add(log);
    }

    // East Resource Yard: Royal Stone Quarry (x: 54, z: 46)
    this.addBox(56, 2.2, 52, 8, 4.4, 6, stoneMat, physics, 'cc-quarry-shed');
    this.addBox(48, 1.0, 45, 3.2, 2.0, 3.2, this.sharedMats.limestoneTrim, physics, 'cc-stone-block');
  }

  private buildGrandRoyalPalace(physics: CollisionWorld): void {
    const marbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.46, metalness: 0.06 }),
    );
    const darkMarbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3f362c, roughness: 0.55, metalness: 0.14 }),
    );
    const goldMat = this.goldTrimMat;
    const carpetMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.85 }),
    );
    const woodMat = this.sharedMats.woodDark;

    // Elevated Palace Marble Floor (-26..+26, z: -65..-25, floor Y = 0.6)
    const palaceFloor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(52, 0.6, 40)), marbleMat);
    palaceFloor.position.set(0, 0.3, -45);
    palaceFloor.receiveShadow = true;
    this.root.add(palaceFloor);

    physics.addBox({
      tag: 'cc-palace-floor',
      minX: ccWorldX(26),
      maxX: ccWorldX(-26),
      minY: 0,
      maxY: 0.6,
      minZ: ccWorldZ(-25),
      maxZ: ccWorldZ(-65),
      kind: 'platform',
      surface: 'stone',
    });

    // Broad Front Steps Ramp at z = -25..-21 (x: -10..10)
    const stepsMesh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(20, 0.6, 4.2)), marbleMat);
    stepsMesh.position.set(0, 0.26, -23.1);
    stepsMesh.receiveShadow = true;
    this.root.add(stepsMesh);
    physics.addRamp({
      minX: ccWorldX(10),
      maxX: ccWorldX(-10),
      minZ: ccWorldZ(-21),
      maxZ: ccWorldZ(-25.2),
      startY: 0.0,
      endY: 0.6,
      axis: 'z',
      surface: 'stone',
    });

    // Palace Exterior Perimeter Walls (high & majestic, with wide Front Doorway -6..+6 at z=-25)
    const pwH = 10.5;
    const pwY = 0.6 + pwH * 0.5;
    // Front Left & Right Walls (-26..-6 and +6..+26)
    this.addBox(-16, pwY, -25.4, 20, pwH, 1.4, marbleMat, physics, 'cc-palace-front-w');
    this.addBox(16, pwY, -25.4, 20, pwH, 1.4, marbleMat, physics, 'cc-palace-front-e');
    // Grand Entry Arch above Doorway (above y=7.4 so player walks freely under)
    this.addBox(0, 9.6, -25.4, 14, 3.2, 1.8, goldMat);

    // Back Wall (z=-65)
    this.addBox(0, pwY, -65, 52, pwH, 1.6, marbleMat, physics, 'cc-palace-back');
    // West & East Side Walls (x=±25.5)
    this.addBox(-25.5, pwY, -45, 1.6, pwH, 40, marbleMat, physics, 'cc-palace-west');
    this.addBox(25.5, pwY, -45, 1.6, pwH, 40, marbleMat, physics, 'cc-palace-east');

    // Interior Divider Walls with Wide Arch Doorways into Command Room (x=-10.5) & Treasury (x=+10.5)
    for (const ix of [-10.5, 10.5]) {
      // North segment (z: -64..-49) & South segment (z: -40..-26) leaving a 9m wide archway (-49..-40)
      this.addBox(ix, 5.2, -56.5, 1.0, 9.2, 14, marbleMat, physics, 'cc-palace-div-n');
      this.addBox(ix, 5.2, -33, 1.0, 9.2, 14, marbleMat, physics, 'cc-palace-div-s');
      this.addBox(ix, 8.8, -44.5, 1.2, 2.2, 10, goldMat);
    }

    // Grand Palace Roof & Gold Parapet Crown (high vaulted ceiling at y = 11.4 so camera never clips inside!)
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(54, 1.0, 42)), marbleMat);
    roof.position.set(0, 11.5, -45);
    roof.castShadow = true;
    roof.userData.noStaticBatch = true;
    this.root.add(roof);
    this.destructibleParts['cc-palace-bastion'].push({ mesh: roof, baseY: 11.5, tiltSign: 1 });
    const roofTrim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(55, 0.45, 43)), goldMat);
    roofTrim.position.set(0, 12.1, -45);
    roofTrim.userData.noStaticBatch = true;
    this.root.add(roofTrim);
    this.destructibleParts['cc-palace-bastion'].push({ mesh: roofTrim, baseY: 12.1, tiltSign: -1 });

    // Ornate Guard Courtyard (ساحة الحراسة الملكية) in front of the Palace (x: -26..26, z: -25..-19.5)
    const courtyardSlab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(54, 0.14, 6.2)), darkMarbleMat);
    courtyardSlab.position.set(0, 0.07, -22.2);
    courtyardSlab.receiveShadow = true;
    this.root.add(courtyardSlab);

    // Flanking Colonnade Pillars & Guard Courtyard Balustrades (keeping central steps -10..10 completely clear!)
    const pillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.45, 0.54, 9.8, 12));
    const capGeo = this.trackGeo(new THREE.BoxGeometry(1.35, 0.6, 1.35));
    for (const px of [-21.5, -16.5, -11.5, -6.8, 6.8, 11.5, 16.5, 21.5]) {
      const col = new THREE.Mesh(pillarGeo, marbleMat);
      col.position.set(px, 5.5, -24.1);
      col.castShadow = true;
      this.root.add(col);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(px, 10.6, -24.1);
      this.root.add(cap);
    }
    for (const side of [-1, 1] as const) {
      // Courtyard outer low stone balustrades & royal guard plinths
      this.addBox(side * 18.5, 0.65, -19.6, 15.0, 1.1, 0.65, marbleMat, physics, 'cc-palace-courtyard-rail');
      this.addBox(side * 11.4, 0.9, -20.2, 1.8, 1.8, 1.8, darkMarbleMat, physics, 'cc-palace-guard-plinth');
      // Guard statue silhouette atop plinth
      this.addBox(side * 11.4, 2.75, -20.2, 0.72, 1.85, 0.52, goldMat);
      this.addBox(side * 11.4, 3.9, -20.2, 0.44, 0.48, 0.44, goldMat);
      // Royal iron braziers beside front steps
      this.addBox(side * 7.6, 0.8, -20.2, 0.85, 1.6, 0.85, darkMarbleMat);
      const brazierOrb = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
        this.sharedMats.lanternGlow,
      );
      brazierOrb.position.set(side * 7.6, 1.88, -20.2);
      this.root.add(brazierOrb);
      // Guard weapon racks in courtyard wings
      this.addBox(side * 22.8, 1.1, -22.5, 2.2, 2.1, 0.55, woodMat, physics, 'cc-palace-weapon-rack');
    }

    // Palace Exterior Clerestory Glowing Windows & Corner Roof Cupolas
    const winFrameGeo = this.trackGeo(new THREE.BoxGeometry(0.32, 4.4, 2.1));
    const winGlowGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 3.8, 1.55));
    for (const wz of [-32, -40, -49, -57]) {
      for (const side of [-1, 1] as const) {
        const frame = new THREE.Mesh(winFrameGeo, goldMat);
        frame.position.set(side * 26.35, 6.2, wz);
        this.root.add(frame);
        const pane = new THREE.Mesh(winGlowGeo, this.sharedMats.lanternGlow);
        pane.position.set(side * 26.45, 6.2, wz);
        this.root.add(pane);
      }
    }
    for (const fx of [-13, -20, 13, 20]) {
      const fFrame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.1, 4.2, 0.32)), goldMat);
      fFrame.position.set(fx, 6.2, -24.65);
      this.root.add(fFrame);
      const fPane = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.5, 3.6, 0.18)), this.sharedMats.lanternGlow);
      fPane.position.set(fx, 6.2, -24.55);
      this.root.add(fPane);
    }
    for (const [cx, cz] of [
      [-23.5, -27],
      [23.5, -27],
      [-23.5, -63],
      [23.5, -63],
    ]) {
      const turretBase = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.7, 1.9, 2.1, 12)), marbleMat);
      turretBase.position.set(cx, 13.0, cz);
      this.root.add(turretBase);
      const turretDome = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(1.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        goldMat,
      );
      turretDome.position.set(cx, 14.0, cz);
      this.root.add(turretDome);
    }

    // Interior Royal Corridor Columns lining the Grand Aisle (x = ±5.6 -> leaves wide central carpet unobstructed!)
    const intPillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.42, 0.5, 10.2, 12));
    for (const iz of [-29, -36, -43, -50]) {
      for (const side of [-1, 1] as const) {
        const col = new THREE.Mesh(intPillarGeo, marbleMat);
        col.position.set(side * 5.6, 5.7, iz);
        this.root.add(col);
        const base = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.55, 1.2)), goldMat);
        base.position.set(side * 5.6, 0.88, iz);
        this.root.add(base);
        const cap = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.5, 1.2)), goldMat);
        cap.position.set(side * 5.6, 10.75, iz);
        this.root.add(cap);
        const sconce = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.28, 0)), this.sharedMats.lanternGlow);
        sconce.position.set(side * 5.05, 5.2, iz);
        this.root.add(sconce);
      }
    }

    // Central Dome (Lv 1 base)
    const domeBase = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(8.5, 9.5, 2.2, 20)), marbleMat);
    domeBase.position.set(0, 13.0, -48);
    this.root.add(domeBase);
    const domeTop = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(8.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      goldMat,
    );
    domeTop.position.set(0, 13.8, -48);
    domeTop.castShadow = true;
    this.root.add(domeTop);

    // 1. THRONE ROOM (x: -10..10, z: -64..-44)
    const throneRoom = PALACE_ROOMS[0];
    const dais = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(10.5, 0.55, 7.6)), marbleMat);
    dais.position.set(throneRoom.interactX, 0.88, throneRoom.interactZ - 2.2);
    dais.receiveShadow = true;
    this.root.add(dais);
    const daisTrim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(10.8, 0.16, 7.9)), goldMat);
    daisTrim.position.set(throneRoom.interactX, 1.18, throneRoom.interactZ - 2.2);
    this.root.add(daisTrim);

    const throneCarpet = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.8, 0.08, 32)), carpetMat);
    throneCarpet.position.set(0, 0.64, -42);
    this.root.add(throneCarpet);

    // Ornate Golden Throne & Baldachin Canopy Arch
    this.addBox(0, 1.55, -59.2, 2.4, 0.8, 2.0, goldMat, physics, 'cc-throne-seat');
    this.addBox(0, 3.2, -60.0, 2.8, 3.6, 0.48, goldMat);
    this.addBox(0, 5.2, -59.5, 4.4, 0.6, 2.2, goldMat);
    for (const side of [-1, 1] as const) {
      this.addBox(side * 4.4, 2.0, -58.6, 0.9, 2.1, 0.9, darkMarbleMat);
      const tLamp = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.4, 0)), this.sharedMats.lanternGlow);
      tLamp.position.set(side * 4.4, 3.35, -58.6);
      this.root.add(tLamp);
    }
    const throneGlow = new THREE.Mesh(this.trackGeo(new THREE.RingGeometry(1.4, 1.9, 24)), this.throneAuraMat);
    throneGlow.rotation.x = -Math.PI / 2;
    throneGlow.position.set(0, 1.18, -56.5);
    this.root.add(throneGlow);

    // 2. COMMAND ROOM (x: -24.5..-11, z: -58..-32) -> Illuminated Tactical War Map Table + Strategy Alcove
    const cmdRoom = PALACE_ROOMS[1];
    this.addBox(cmdRoom.interactX, 1.15, cmdRoom.interactZ, 4.8, 1.1, 3.2, darkMarbleMat, physics, 'cc-command-table');
    const mapSurface = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(4.2, 0.14, 2.6)),
      this.palaceGlowMatConquered,
    );
    mapSurface.position.set(cmdRoom.interactX, 1.76, cmdRoom.interactZ);
    this.root.add(mapSurface);
    for (const wz of [cmdRoom.interactZ - 7.5, cmdRoom.interactZ + 7.5]) {
      this.addBox(-23.2, 2.2, wz, 0.9, 3.4, 1.8, woodMat, physics, 'cc-command-scroll-rack');
    }

    // 3. ROYAL TREASURY (x: 11..24.5, z: -58..-32) -> Gold Chests, Bullion & Resource Vault
    const trRoom = PALACE_ROOMS[2];
    for (const [cx, cz] of [
      [trRoom.interactX - 2.2, trRoom.interactZ - 2.0],
      [trRoom.interactX + 2.2, trRoom.interactZ - 2.0],
      [trRoom.interactX, trRoom.interactZ + 2.2],
    ]) {
      this.addBox(cx, 1.05, cz, 1.8, 0.9, 1.2, goldMat, physics, 'cc-treasury-chest');
    }
    this.addBox(22.6, 1.4, -54, 2.0, 1.8, 2.6, goldMat, physics, 'cc-treasury-vault');
    this.addBox(22.6, 1.1, -36, 1.8, 1.2, 2.0, goldMat, physics, 'cc-treasury-vault2');

    // 4. ROYAL CHAMBERS (west/south alcove inside Great Hall at x: -6.5, z: -34) -> Canopy Royal Bed & Wardrobe
    const chRoom = PALACE_ROOMS[3];
    this.addBox(chRoom.interactX, 1.0, chRoom.interactZ, 3.2, 0.8, 4.2, woodMat, physics, 'cc-royal-bed');
    const bedSheet = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.25, 3.6)), carpetMat);
    bedSheet.position.set(chRoom.interactX, 1.48, chRoom.interactZ + 0.1);
    this.root.add(bedSheet);
    for (const bx of [-1.45, 1.45]) {
      for (const bz of [-1.85, 1.85]) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 3.0, 8)), goldMat);
        post.position.set(chRoom.interactX + bx, 2.6, chRoom.interactZ + bz);
        this.root.add(post);
      }
    }
    const canopyTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 0.24, 4.0)), carpetMat);
    canopyTop.position.set(chRoom.interactX, 4.1, chRoom.interactZ);
    this.root.add(canopyTop);
    this.addBox(-8.9, 1.8, -28.5, 1.2, 2.6, 2.4, woodMat, physics, 'cc-chamber-wardrobe');

    // Palace & Gatehouse Banners (change color on Conquest!)
    const bannerSpots: Array<{ x: number; y: number; z: number; rotY?: number }> = [
      { x: -8.5, y: 6.2, z: -24.5 },
      { x: 8.5, y: 6.2, z: -24.5 },
      { x: -19.0, y: 6.2, z: -24.5 },
      { x: 19.0, y: 6.2, z: -24.5 },
      { x: -9.0, y: 6.0, z: -55 },
      { x: 9.0, y: 6.0, z: -55 },
      { x: -8.2, y: 6.4, z: 74.1 },
      { x: 8.2, y: 6.4, z: 74.1 },
      { x: -7.0, y: 6.0, z: 69.8 },
      { x: 7.0, y: 6.0, z: 69.8 },
    ];
    const bannerGeo = this.trackGeo(new THREE.BoxGeometry(1.5, 4.2, 0.12));
    for (const bs of bannerSpots) {
      const bm = new THREE.Mesh(bannerGeo, this.bannerMatPre);
      bm.position.set(bs.x, bs.y, bs.z);
      if (bs.rotY) bm.rotation.y = bs.rotY;
      this.root.add(bm);
      this.bannerMeshes.push(bm);
    }

    // UPGRADE TIER 2 GROUP: Twin Side Pavilions & Extended Golden Spire
    const spire2 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.6, 5.2, 8)), goldMat);
    spire2.position.set(0, 23.6, -48);
    spire2.castShadow = true;
    this.lv2Group.add(spire2);
    for (const sx of [-19, 19]) {
      const wingDome = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(3.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        goldMat,
      );
      wingDome.position.set(sx, 12.1, -45);
      this.lv2Group.add(wingDome);
    }
    this.lv2Group.visible = false;
    this.root.add(this.lv2Group);

    // UPGRADE TIER 3 GROUP: Imperial Obelisks, Floating Crown Crystal, & Golden Guardian Statues
    for (const sx of [-14.5, 14.5]) {
      const obelisk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.45, 1.1, 9.5, 6)), goldMat);
      obelisk.position.set(sx, 5.3, -21);
      obelisk.castShadow = true;
      this.lv3Group.add(obelisk);

      const crystal = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.72, 0)),
        this.palaceGlowMatConquered,
      );
      crystal.position.set(sx, 11.2, -21);
      this.lv3Group.add(crystal);
      this.crystalOrbMeshes.push(crystal);
    }
    const imperialHalo = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(6.2, 0.25, 10, 32)),
      this.palaceGlowMatConquered,
    );
    imperialHalo.rotation.x = Math.PI / 2;
    imperialHalo.position.set(0, 26.5, -48);
    this.lv3Group.add(imperialHalo);
    this.lv3Group.visible = false;
    this.root.add(this.lv3Group);
  }

  private buildLivingKingdomDetails(physics: CollisionWorld): void {
    const woodMat = this.sharedMats.woodDark;
    const stoneMat = this.sharedMats.limestoneTrim;
    const ablaqMat = this.sharedMats.ablaq;
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.72, roughness: 0.3 }),
    );
    const clothMats = [
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 })),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 })),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 })),
    ];
    const crateMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }),
    );
    const leafMat = this.sharedMats.foliageCypress;

    const addMarketStall = (x: number, z: number, rotY: number, colorIdx: number, tag: string) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.rotation.y = rotY;

      const counter = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 0.92, 1.35)), woodMat);
      counter.position.set(0, 0.46, 0);
      counter.castShadow = true;
      counter.receiveShadow = true;
      grp.add(counter);

      for (const px of [-1.42, 1.42]) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.75, 6)), woodMat);
        post.position.set(px, 1.38, -0.52);
        grp.add(post);
      }

      const canopy = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(3.6, 0.16, 2.2)),
        clothMats[colorIdx % clothMats.length],
      );
      canopy.position.set(0, 2.65, 0.1);
      canopy.rotation.x = 0.18;
      canopy.castShadow = true;
      grp.add(canopy);

      // Displayed wares (crates, spice bowls, lanterns)
      const crateL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.48, 0.55)), crateMat);
      crateL.position.set(-0.85, 1.15, 0.08);
      const jarR = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.56, 8)), goldMat);
      jarR.position.set(0.82, 1.2, 0.05);
      const stallLamp = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
        this.sharedMats.lanternGlow,
      );
      stallLamp.position.set(0, 2.38, 0.85);
      grp.add(crateL, jarR, stallLamp);
      this.root.add(grp);

      const { halfW, halfD } = getOrientedFootprint(3.3, 1.45, rotY);
      const wx = ccWorldX(x);
      const wz = ccWorldZ(z);
      physics.addBox({
        tag,
        minX: wx - halfW,
        maxX: wx + halfW,
        minY: 0,
        maxY: 2.2,
        minZ: wz - halfD,
        maxZ: wz + halfD,
        kind: 'solid',
        surface: 'wood',
      });
    };

    // 1. Victory Plaza Diagonal Artisan Bazaar Stalls (all strictly inside Plaza r = 14.1 < 18.2!)
    addMarketStall(-10.0, 20.0, Math.PI * 0.75, 0, 'cc-plaza-stall-nw');
    addMarketStall(10.0, 20.0, -Math.PI * 0.75, 1, 'cc-plaza-stall-ne');
    addMarketStall(-10.0, 0.0, Math.PI * 0.25, 2, 'cc-plaza-stall-sw');
    addMarketStall(10.0, 0.0, -Math.PI * 0.25, 3, 'cc-plaza-stall-se');

    // Plaza Stone Benches & Flower Planters circling the Fountain (r ~ 8.6m, clear of roadways)
    for (const [bx, bz, rotY] of [
      [-6.8, 16.2, Math.PI * 0.75],
      [6.8, 16.2, -Math.PI * 0.75],
      [-6.8, 3.8, Math.PI * 0.25],
      [6.8, 3.8, -Math.PI * 0.25],
    ] as Array<[number, number, number]>) {
      const bench = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.5, 0.52, 0.85)), stoneMat);
      bench.position.set(bx, 0.26, bz);
      bench.rotation.y = rotY;
      bench.receiveShadow = true;
      this.root.add(bench);
    }

    // 2. South Commercial Boulevard Bazaar Strips (strictly inside reserved z = 31..45 shoulders!)
    for (const [sx, sz, rotY, ci] of [
      [-55, 31.9, 0, 1],
      [-39, 31.9, 0, 0],
      [-21, 31.9, 0, 2],
      [21, 31.9, 0, 3],
      [39, 31.9, 0, 1],
      [55, 31.9, 0, 0],
      [-39, 44.1, Math.PI, 3],
      [-21, 44.1, Math.PI, 0],
      [21, 44.1, Math.PI, 2],
      [39, 44.1, Math.PI, 1],
    ] as Array<[number, number, number, number]>) {
      addMarketStall(sx, sz, rotY, ci, `cc-market-stall-${sx}-${sz}`);
    }

    // 3. Cross-Avenue Promenade Kiosks & Flower Planters (strictly inside reserved z = 3..17 shoulders!)
    for (const [kx, kz, rotY, ci] of [
      [-36, 3.9, 0, 2],
      [36, 3.9, 0, 1],
      [-54, 16.1, Math.PI, 0],
      [54, 16.1, Math.PI, 3],
    ] as Array<[number, number, number, number]>) {
      addMarketStall(kx, kz, rotY, ci, `cc-promenade-stall-${kx}-${kz}`);
    }

    // 4. Main Avenue Guard Sentry Posts, Street Wells & Merchant Carts (inside reserved x = -11.5..11.5 shoulders!)
    for (const side of [-1, 1] as const) {
      // Guardhouse Sentry Kiosks near Main Gate
      this.addBox(side * 9.5, 1.65, 62.5, 2.2, 3.3, 2.2, ablaqMat, physics, `cc-gate-sentry-${side}`);
      const sentryRoof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.75, 1.35, 4)), clothMats[0]);
      sentryRoof.position.set(side * 9.5, 3.85, 62.5);
      sentryRoof.rotation.y = Math.PI * 0.25;
      this.root.add(sentryRoof);

      // Royal Street Stone Wells along Central Avenue
      const wellRim = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.05, 1.15, 0.9, 12)), stoneMat);
      wellRim.position.set(side * 9.4, 0.45, 29);
      wellRim.castShadow = true;
      this.root.add(wellRim);
      const wellCap = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.3, 1.1, 6)), clothMats[2]);
      wellCap.position.set(side * 9.4, 2.45, 29);
      this.root.add(wellCap);

      // Decorative Garden Planters bordering Royal Steps approach
      this.addBox(side * 9.6, 0.45, -14, 1.8, 0.9, 1.8, stoneMat);
      const bush = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.95, 2.2, 7)), leafMat);
      bush.position.set(side * 9.6, 1.85, -14);
      this.root.add(bush);
    }
  }

  private buildInstancedProps(): void {
    const goldMat = this.goldTrimMat;
    const lampGlowMat = this.sharedMats.lanternGlow;

    // Avenue Royal Lamp Posts via InstancedMesh
    const lampCoords: Array<[number, number]> = [
      [-9, 54], [9, 54],
      [-9, 36], [9, 36],
      [-9, 22], [9, 22],
      [-9, -4], [9, -4],
      [-9, -18], [9, -18],
      [-28, 10], [28, 10],
      [-46, 10], [46, 10],
    ];
    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 4.4, 8));
    const headGeo = this.trackGeo(new THREE.OctahedronGeometry(0.36, 0));
    const poleInst = new THREE.InstancedMesh(poleGeo, goldMat, lampCoords.length);
    const headInst = new THREE.InstancedMesh(headGeo, lampGlowMat, lampCoords.length);
    const dummy = new THREE.Object3D();

    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.2, lz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 4.65, lz);
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    poleInst.computeBoundingSphere();
    headInst.computeBoundingSphere();
    this.root.add(poleInst, headInst);

    // Royal Cypress Trees bordering the Plaza & Boulevards
    const treeCoords: Array<[number, number]> = [
      [-18, 22], [18, 22],
      [-18, -2], [18, -2],
      [-28, 30], [28, 30],
      [-28, -3], [28, -3],
      [-46, 22], [46, 22],
    ];
    const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 2.0, 7));
    const crownGeo = this.trackGeo(new THREE.ConeGeometry(1.35, 5.2, 8));
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.sharedMats.bark, treeCoords.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, this.sharedMats.foliageCypress, treeCoords.length);

    treeCoords.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 1.0, tz);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 4.1, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    this.root.add(trunkInst, crownInst);
  }

  private buildCityAdminPavilion(physics: CollisionWorld): void {
    const sp = CITY_ADMIN_BUILDING_SPOT;
    const marbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.45, metalness: 0.08 }),
    );
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.82, roughness: 0.24 }),
    );
    const emeraldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );

    const plinth = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(sp.width + 0.8, 0.32, sp.depth + 0.8)),
      goldMat,
    );
    plinth.position.set(sp.x, 0.16, sp.z);
    plinth.receiveShadow = true;
    this.root.add(plinth);

    this.addBox(sp.x, 2.6, sp.z, sp.width, 4.8, sp.depth, marbleMat, physics, 'cc-admin-pavilion');

    const roof = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(sp.width + 0.9, 0.5, sp.depth + 0.9)),
      emeraldMat,
    );
    roof.position.set(sp.x, 5.2, sp.z);
    roof.castShadow = true;
    this.root.add(roof);

    const dome = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      goldMat,
    );
    dome.position.set(sp.x, 5.45, sp.z);
    this.root.add(dome);

    const doorFrame = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(2.3, 3.0, 0.35)),
      goldMat,
    );
    doorFrame.position.set(sp.x, 1.6, sp.z + sp.depth * 0.5 + 0.08);
    this.root.add(doorFrame);

    const signBoard = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(3.4, 0.8, 0.24)),
      emeraldMat,
    );
    signBoard.position.set(sp.x, 3.7, sp.z + sp.depth * 0.5 + 0.14);
    this.root.add(signBoard);

    const orb = new THREE.Mesh(
      this.trackGeo(new THREE.OctahedronGeometry(0.45, 0)),
      this.palaceGlowMatConquered,
    );
    orb.position.set(sp.x, 7.65, sp.z);
    this.root.add(orb);
    this.adminCrystalMesh = orb;
  }

  private buildEditorGhost(): void {
    this.editorGhostMatValid = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    this.editorGhostMatInvalid = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    );
    this.editorWireMatValid = this.trackMat(
      new THREE.LineBasicMaterial({ color: 0x34d399 }),
    );
    this.editorWireMatInvalid = this.trackMat(
      new THREE.LineBasicMaterial({ color: 0xfb7185 }),
    );

    const unitGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));
    this.editorGhostBox = new THREE.Mesh(unitGeo, this.editorGhostMatValid);
    this.editorGhostBox.position.y = 0.5;
    this.editorGhostGroup.add(this.editorGhostBox);

    const edges = this.trackGeo(new THREE.EdgesGeometry(unitGeo));
    this.editorGhostWire = new THREE.LineSegments(edges, this.editorWireMatValid);
    this.editorGhostWire.position.y = 0.5;
    this.editorGhostGroup.add(this.editorGhostWire);

    const arrowGeo = this.trackGeo(new THREE.ConeGeometry(0.45, 1.1, 4));
    arrowGeo.rotateX(Math.PI / 2);
    this.editorGhostArrow = new THREE.Mesh(arrowGeo, this.editorGhostMatValid);
    this.editorGhostArrow.position.set(0, 0.65, 0.8);
    this.editorGhostGroup.add(this.editorGhostArrow);
  }

  public setEditorPreview(
    preview: {
      active: boolean;
      x: number;
      z: number;
      width: number;
      depth: number;
      height: number;
      rotationY: number;
      valid: boolean;
    } | null,
  ): void {
    if (!preview || !preview.active) {
      this.editorGhostGroup.visible = false;
      return;
    }
    this.editorGhostGroup.visible = true;
    this.editorGhostGroup.position.set(preview.x, 0.05, preview.z);
    this.editorGhostGroup.rotation.y = preview.rotationY;
    this.editorGhostBox.scale.set(preview.width, preview.height, preview.depth);
    this.editorGhostBox.position.y = preview.height * 0.5;
    this.editorGhostWire.scale.set(preview.width + 0.12, preview.height + 0.12, preview.depth + 0.12);
    this.editorGhostWire.position.y = preview.height * 0.5;
    this.editorGhostArrow.position.set(0, 0.55, preview.depth * 0.5 + 0.9);
    this.editorGhostBox.material = preview.valid
      ? this.editorGhostMatValid
      : this.editorGhostMatInvalid;
    this.editorGhostArrow.material = preview.valid
      ? this.editorGhostMatValid
      : this.editorGhostMatInvalid;
    this.editorGhostWire.material = preview.valid
      ? this.editorWireMatValid
      : this.editorWireMatInvalid;
  }

  public applyWallTier(tier: CityConquestWallTier): void {
    while (this.wallUpgradeGroup.children.length > 0) {
      this.wallUpgradeGroup.remove(this.wallUpgradeGroup.children[0]);
    }
    for (const g of this.wallUpgradeGeos) g.dispose();
    for (const m of this.wallUpgradeMats) m.dispose();
    this.wallUpgradeGeos = [];
    this.wallUpgradeMats = [];

    if (tier === 'none') return;

    const spec = WALL_TIER_SPECS[tier];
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
        emissive: tier === 'legendary' ? 0x10b981 : tier === 'reinforced' ? 0x0284c7 : 0x000000,
        emissiveIntensity: tier === 'legendary' ? 1.15 : tier === 'reinforced' ? 0.65 : 0,
      }),
    );

    const wallH = CITY_CONQUEST_WALL_HEIGHT;
    const addPart = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(trackG(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.wallUpgradeGroup.add(m);
    };

    // Cladding bands & heavy outer buttresses on Front (z=72), Rear (z=-72), West (x=-74), East (x=74)
    for (const fx of [-41, 41]) {
      addPart(68.2, wallH + 0.35, 4.35, fx, wallH * 0.5 + 0.1, 72, armorMat);
      addPart(68.6, 0.75, 4.65, fx, wallH + 0.45, 72, trimMat);
      if (tier !== 'stone') {
        addPart(68.4, 0.48, 4.55, fx, 4.4, 72, accentMat);
      }
    }
    for (const rx of [-40, 40]) {
      addPart(70.2, wallH + 0.35, 4.35, rx, wallH * 0.5 + 0.1, -72, armorMat);
      addPart(70.6, 0.75, 4.65, rx, wallH + 0.45, -72, trimMat);
      if (tier !== 'stone') {
        addPart(70.4, 0.48, 4.55, rx, 4.4, -72, accentMat);
      }
    }
    for (const wx of [-74, 74]) {
      addPart(4.35, wallH + 0.35, 74.2, wx, wallH * 0.5 + 0.1, -33, armorMat);
      addPart(4.65, 0.75, 74.6, wx, wallH + 0.45, -33, trimMat);
      addPart(4.35, wallH + 0.35, 54.2, wx, wallH * 0.5 + 0.1, 43, armorMat);
      addPart(4.65, 0.75, 54.6, wx, wallH + 0.45, 43, trimMat);
      if (tier !== 'stone') {
        addPart(4.55, 0.48, 74.4, wx, 4.4, -33, accentMat);
        addPart(4.55, 0.48, 54.4, wx, 4.4, 43, accentMat);
      }
    }

    // Perimeter buttresses / decorative shields along front & sides
    for (const bx of [-58, -42, -26, 26, 42, 58]) {
      addPart(1.6, wallH + 1.1, 5.1, bx, (wallH + 1.1) * 0.5, 72, trimMat);
      addPart(1.6, wallH + 1.1, 5.1, bx, (wallH + 1.1) * 0.5, -72, trimMat);
      if (tier === 'reinforced') {
        const sp = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.28, 1.35, 6)), accentMat);
        sp.position.set(bx, 4.5, 74.8);
        sp.rotation.x = Math.PI * 0.35;
        this.wallUpgradeGroup.add(sp);
      } else if (tier === 'royal_armored' || tier === 'legendary') {
        const crown = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.65, 0)), accentMat);
        crown.position.set(bx, wallH + 1.85, 72);
        this.wallUpgradeGroup.add(crown);
      }
    }

    // Upgrade Corner Watchtowers & Main Gatehouse Crest
    const corners = [
      [-72, -72],
      [72, -72],
      [-72, 72],
      [72, 72],
    ];
    for (const [cx, cz] of corners) {
      addPart(8.8, 1.2, 8.8, cx, 16.4, cz, trimMat);
      if (tier === 'royal_armored' || tier === 'legendary') {
        const spire = new THREE.Mesh(trackG(new THREE.ConeGeometry(1.75, 4.6, 6)), trimMat);
        spire.position.set(cx, 20.8, cz);
        this.wallUpgradeGroup.add(spire);
        if (tier === 'legendary') {
          const beaconOrb = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.85, 0)), accentMat);
          beaconOrb.position.set(cx, 23.9, cz);
          this.wallUpgradeGroup.add(beaconOrb);
        }
      }
    }
    addPart(18.0, 0.9, 5.4, 0, 10.4, 72, accentMat);

    batchStaticGroupMeshes(this.wallUpgradeGroup, {
      cellSize: 48,
      trackGeo: trackG,
      disableSmallShadows: true,
      freezeMatrices: true,
    });
  }

  public syncPurchasedBuildings(
    buildings: readonly CityConquestPurchasedBuilding[],
    physics: CollisionWorld,
  ): void {
    const incomingIds = new Set(buildings.map((b) => b.id));

    // Remove deleted buildings & colliders
    for (const [id, grp] of this.purchasedBuildingMeshes.entries()) {
      if (!incomingIds.has(id)) {
        this.purchasedBuildingsGroup.remove(grp);
        this.purchasedBuildingMeshes.delete(id);
        this.purchasedBuildingData.delete(id);
      }
    }
    for (const tag of Array.from(this.registeredBuildingColliderTags)) {
      const id = tag.replace('cc-purchased-', '');
      if (!incomingIds.has(id)) {
        physics.removeBoxesByTag(tag);
        this.registeredBuildingColliderTags.delete(tag);
      }
    }

    for (const b of buildings) {
      const prev = this.purchasedBuildingData.get(b.id);
      const changedTransform =
        !prev ||
        prev.x !== b.x ||
        prev.z !== b.z ||
        prev.rotationY !== b.rotationY;
      let grp = this.purchasedBuildingMeshes.get(b.id);
      if (!grp) {
        grp = this.createPurchasedBuildingGroup(b);
        this.purchasedBuildingMeshes.set(b.id, grp);
        this.purchasedBuildingsGroup.add(grp);
      }
      if (changedTransform) {
        grp.position.set(b.x, 0, b.z);
        grp.rotation.y = b.rotationY;
        const tag = `cc-purchased-${b.id}`;
        physics.removeBoxesByTag(tag);
        const { halfW, halfD } = getOrientedFootprint(b.width, b.depth, b.rotationY);
        const wx = ccWorldX(b.x);
        const wz = ccWorldZ(b.z);
        const bh =
          b.kind === 'house'
            ? (HOUSE_BUILDING_SPECS[b.subtype as keyof typeof HOUSE_BUILDING_SPECS]?.height ?? 6)
            : (SHOP_BUILDING_SPECS[b.subtype as keyof typeof SHOP_BUILDING_SPECS]?.height ?? 6);
        physics.addBox({
          tag,
          minX: wx - halfW,
          maxX: wx + halfW,
          minY: 0,
          maxY: bh,
          minZ: wz - halfD,
          maxZ: wz + halfD,
          kind: 'solid',
          surface: 'stone',
        });
        this.registeredBuildingColliderTags.add(tag);
        this.purchasedBuildingData.set(b.id, { ...b });
      }
    }
  }

  public getPurchasedBuildingRoots(): THREE.Object3D[] {
    return Array.from(this.purchasedBuildingMeshes.values());
  }

  private createPurchasedBuildingGroup(b: CityConquestPurchasedBuilding): THREE.Group {
    const group = new THREE.Group();
    group.name = `cc-building-${b.id}`;
    const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.purchasedBuildingsGeos.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T): T => {
      this.purchasedBuildingsMats.push(m);
      return m;
    };

    const markInteractive = (obj: THREE.Object3D) => {
      obj.userData.ccPurchasedBuildingId = b.id;
      return obj;
    };

    if (b.kind === 'house') {
      const spec = HOUSE_BUILDING_SPECS[b.subtype as keyof typeof HOUSE_BUILDING_SPECS] ?? HOUSE_BUILDING_SPECS.small_house;
      const wallHex =
        spec.subtype === 'luxury_house'
          ? 0xf5efe4
          : spec.subtype === 'large_house'
            ? 0xead8be
            : spec.subtype === 'family_house'
              ? 0xe8cfb4
              : 0xdcc7ab;
      const roofHex =
        spec.subtype === 'luxury_house'
          ? 0xd97706
          : spec.subtype === 'large_house'
            ? 0x991b1b
            : spec.subtype === 'family_house'
              ? 0x7c2d12
              : 0x78350f;
      const wallMat = trackM(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 }));
      const roofMat = trackM(
        new THREE.MeshStandardMaterial({
          color: roofHex,
          roughness: spec.subtype === 'luxury_house' ? 0.3 : 0.72,
          metalness: spec.subtype === 'luxury_house' ? 0.75 : 0.08,
        }),
      );
      const trimMat = this.sharedMats.limestoneTrim;
      const woodMat = this.sharedMats.woodDark;
      const glowMat = this.sharedMats.lanternGlow;

      // Stone plinth
      const plinth = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(spec.width + 0.5, 0.36, spec.depth + 0.5)),
        trimMat,
      );
      plinth.position.y = 0.18;
      group.add(markInteractive(plinth));

      // Main house body
      const body = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(spec.width, spec.height, spec.depth)),
        wallMat,
      );
      body.position.y = spec.height * 0.5 + 0.36;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(markInteractive(body));

      // Timber Door & Porch Awning
      const door = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.35, 2.35, 0.18)), woodMat);
      door.position.set(0, 1.54, spec.depth * 0.5 + 0.06);
      group.add(markInteractive(door));

      const awning = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.6, 0.18, 1.0)), roofMat);
      awning.position.set(0, 2.95, spec.depth * 0.5 + 0.5);
      awning.rotation.x = 0.2;
      group.add(awning);

      // Glowing windows front & back
      for (const wx of [-spec.width * 0.28, spec.width * 0.28]) {
        const win = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.95, 1.1, 0.14)), glowMat);
        win.position.set(wx, 2.5, spec.depth * 0.5 + 0.05);
        group.add(win);
        if (spec.height > 6) {
          const win2 = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.95, 1.1, 0.14)), glowMat);
          win2.position.set(wx, 5.2, spec.depth * 0.5 + 0.05);
          group.add(win2);
        }
      }

      // Roof & extra tier flourishes
      const roof = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(spec.width + 0.7, 0.55, spec.depth + 0.7)),
        roofMat,
      );
      roof.position.y = spec.height + 0.55;
      roof.castShadow = true;
      group.add(markInteractive(roof));

      if (spec.subtype === 'large_house' || spec.subtype === 'luxury_house') {
        const upperPavilion = new THREE.Mesh(
          trackG(new THREE.BoxGeometry(spec.width * 0.58, 1.8, spec.depth * 0.55)),
          wallMat,
        );
        upperPavilion.position.y = spec.height + 1.65;
        group.add(markInteractive(upperPavilion));
      }
      if (spec.subtype === 'luxury_house') {
        const dome = new THREE.Mesh(
          trackG(new THREE.SphereGeometry(2.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
          roofMat,
        );
        dome.position.y = spec.height + 2.55;
        group.add(markInteractive(dome));
      }
      for (let i = 0; i < group.children.length; i++) {
        group.children[i].matrixAutoUpdate = false;
        group.children[i].updateMatrix();
      }
      return group;
    }

    // Commercial Shop (10 distinct architectural builds)
    const spec = SHOP_BUILDING_SPECS[b.subtype as keyof typeof SHOP_BUILDING_SPECS] ?? SHOP_BUILDING_SPECS.grocery;
    const wallMat = trackM(new THREE.MeshStandardMaterial({ color: spec.wallColorHex, roughness: 0.7 }));
    const awningMat = trackM(
      new THREE.MeshStandardMaterial({ color: spec.awningColorHex, roughness: 0.52, metalness: 0.15 }),
    );
    const goldMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.28 }),
    );
    const woodMat = this.sharedMats.woodDark;
    const stoneMat = this.sharedMats.aleppoStone;
    const glowMat = this.sharedMats.lanternGlow;

    const plinth = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(spec.width + 0.5, 0.34, spec.depth + 0.5)),
      stoneMat,
    );
    plinth.position.y = 0.17;
    group.add(markInteractive(plinth));

    const body = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(spec.width, spec.height, spec.depth)),
      wallMat,
    );
    body.position.y = spec.height * 0.5 + 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(markInteractive(body));

    // Shopfront Awning & Counter
    const awning = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(spec.width * 0.86, 0.22, 1.55)),
      awningMat,
    );
    awning.position.set(0, 3.15, spec.depth * 0.5 + 0.72);
    awning.rotation.x = 0.24;
    group.add(markInteractive(awning));

    const sign = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(spec.width * 0.62, 0.75, 0.22)),
      awningMat,
    );
    sign.position.set(0, 4.05, spec.depth * 0.5 + 0.14);
    group.add(markInteractive(sign));

    const doorway = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.75, 2.5, 0.18)), woodMat);
    doorway.position.set(0, 1.55, spec.depth * 0.5 + 0.05);
    group.add(markInteractive(doorway));

    const counter = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.8, 0.95, 0.8)), woodMat);
    counter.position.set(-spec.width * 0.22, 0.82, spec.depth * 0.5 + 0.45);
    group.add(counter);

    const roof = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(spec.width + 0.6, 0.5, spec.depth + 0.6)),
      stoneMat,
    );
    roof.position.y = spec.height + 0.52;
    group.add(markInteractive(roof));

    // Distinct Shop Props by Subtype
    if (spec.subtype === 'bakery') {
      const chimney = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.45, 0.6, 2.4, 8)), stoneMat);
      chimney.position.set(spec.width * 0.28, spec.height + 1.4, -spec.depth * 0.2);
      group.add(chimney);
    } else if (spec.subtype === 'blacksmith' || spec.subtype === 'weapon_shop') {
      const forgeGlow = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.2, 0.9, 0.8)), glowMat);
      forgeGlow.position.set(spec.width * 0.28, 1.0, spec.depth * 0.5 + 0.4);
      group.add(forgeGlow);
      const chimney = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.1, 2.6, 1.1)), stoneMat);
      chimney.position.set(-spec.width * 0.25, spec.height + 1.4, 0);
      group.add(chimney);
    } else if (spec.subtype === 'pharmacy') {
      const crossV = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.95, 0.16)), glowMat);
      const crossH = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.95, 0.28, 0.16)), glowMat);
      crossV.position.set(0, 4.9, spec.depth * 0.5 + 0.2);
      crossH.position.set(0, 4.9, spec.depth * 0.5 + 0.2);
      group.add(crossV, crossH);
    } else if (spec.subtype === 'grand_market') {
      const marketDome = new THREE.Mesh(
        trackG(new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        goldMat,
      );
      marketDome.position.y = spec.height + 0.72;
      group.add(markInteractive(marketDome));
      for (const px of [-spec.width * 0.38, spec.width * 0.38]) {
        const pillar = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.26, 0.32, 3.6, 10)), goldMat);
        pillar.position.set(px, 2.0, spec.depth * 0.5 + 1.1);
        group.add(pillar);
      }
    } else if (spec.subtype === 'building_materials') {
      for (let i = 0; i < 3; i++) {
        const beam = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.6, 0.35, 0.35)), woodMat);
        beam.position.set(spec.width * 0.24, 0.52 + i * 0.36, spec.depth * 0.5 + 0.55);
        group.add(beam);
      }
    } else {
      for (const lx of [-spec.width * 0.35, spec.width * 0.35]) {
        const lamp = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(0.26, 0)), glowMat);
        lamp.position.set(lx, 3.3, spec.depth * 0.5 + 0.45);
        group.add(lamp);
      }
    }

    for (let i = 0; i < group.children.length; i++) {
      group.children[i].matrixAutoUpdate = false;
      group.children[i].updateMatrix();
    }
    return group;
  }

  public setConqueredVisuals(conquered: boolean): void {
    const bMat = conquered ? this.bannerMatConquered : this.bannerMatPre;
    for (const m of this.bannerMeshes) {
      m.material = bMat;
    }
    const cMat = conquered ? this.palaceGlowMatConquered : this.palaceGlowMatPre;
    for (const m of this.crystalOrbMeshes) {
      m.material = cMat;
    }
  }

  public setPalaceLevel(level: 1 | 2 | 3): void {
    this.lv2Group.visible = level >= 2;
    this.lv3Group.visible = level >= 3;
  }

  public syncBuildingDestruction(buildings: readonly MilitaryBuildingHealthState[]): void {
    const keys = [
      'cc-main-gate',
      'cc-palace-bastion',
      'cc-citadel-walls',
      'cc-commercial-quarter',
    ] as const;
    for (const k of keys) {
      const b = buildings.find((x) => x.id === k);
      const parts = this.destructibleParts[k];
      if (!b || !parts || parts.length === 0) continue;
      const damageRatio = Math.max(0, 1 - b.hp / Math.max(1, b.maxHp));
      const dropY = b.collapsed ? 3.1 : damageRatio * 1.15;
      const tilt = b.collapsed ? 0.21 : damageRatio * 0.08;
      for (const p of parts) {
        p.mesh.position.y = p.baseY - dropY;
        p.mesh.rotation.z = tilt * p.tiltSign;
        p.mesh.rotation.x = tilt * 0.55;
      }
    }
  }

  public setZoneVisibility(_inCityConquest: boolean, onSurface: boolean, detailVisible = true): void {
    this.root.visible = _inCityConquest || (onSurface && detailVisible);
    this.connectingRoadGroup.visible = onSurface;
    this.surfacePortalGroup.visible = false;
  }

  public updateVisuals(elapsed: number): void {
    if (this.fountainWaterMesh && this.root.visible) {
      this.fountainWaterMesh.position.y = 0.88 + Math.sin(elapsed * 2.4) * 0.03;
    }
    if (this.root.visible) {
      for (let i = 0; i < this.crystalOrbMeshes.length; i++) {
        this.crystalOrbMeshes[i].rotation.y = elapsed * 1.1 + i;
      }
      if (this.adminCrystalMesh) {
        this.adminCrystalMesh.rotation.y = -elapsed * 1.4;
      }
    }
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const g of this.wallUpgradeGeos) g.dispose();
    for (const m of this.wallUpgradeMats) m.dispose();
    for (const g of this.purchasedBuildingsGeos) g.dispose();
    for (const m of this.purchasedBuildingsMats) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.wallUpgradeGeos.length = 0;
    this.wallUpgradeMats.length = 0;
    this.purchasedBuildingsGeos.length = 0;
    this.purchasedBuildingsMats.length = 0;
  }
}
