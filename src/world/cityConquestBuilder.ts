import * as THREE from 'three';
import {
  CITY_CONQUEST_CENTER,
  CITY_CONQUEST_HALF,
  CITY_CONQUEST_WALL_HEIGHT,
  PALACE_ROOMS,
  ccWorldX,
  ccWorldZ,
} from './cityConquestData';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';

export class CityConquestBuilder {
  public readonly root = new THREE.Group();
  public readonly connectingRoadGroup = new THREE.Group();
  public readonly surfacePortalGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private readonly lv2Group = new THREE.Group();
  private readonly lv3Group = new THREE.Group();
  private readonly bannerMeshes: THREE.Mesh[] = [];
  private readonly crystalOrbMeshes: THREE.Mesh[] = [];
  private fountainWaterMesh: THREE.Mesh | null = null;

  private bannerMatPre!: THREE.MeshStandardMaterial;
  private bannerMatConquered!: THREE.MeshStandardMaterial;
  private palaceGlowMatPre!: THREE.MeshStandardMaterial;
  private palaceGlowMatConquered!: THREE.MeshStandardMaterial;
  private throneAuraMat!: THREE.MeshStandardMaterial;

  constructor(private readonly sharedMats: MaterialLibrary, physics: CollisionWorld) {
    this.root.name = 'CityConquestWorld';
    this.root.position.set(CITY_CONQUEST_CENTER.x, CITY_CONQUEST_CENTER.y, CITY_CONQUEST_CENTER.z);
    this.root.rotation.y = Math.PI;
    this.connectingRoadGroup.name = 'CityConquestConnectingRoad';
    this.surfacePortalGroup.name = 'CityConquestSurfacePortal';
    this.surfacePortalGroup.visible = false;

    this.initMaterials();
    this.buildConnectingHighway(physics);
    this.buildGroundAndBoulevards(physics);
    this.buildPerimeterWallsAndTowers(physics);
    this.buildPlazaAndFountain(physics);
    this.buildResourceYardsAndTownhouses(physics);
    this.buildGrandRoyalPalace(physics);
    this.buildInstancedProps();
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
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.78, roughness: 0.25 }),
    );

    // Wide cobbled shoulder bed from RAW CITY South Gate (z=69) to CITY CONQUEST Main Gate (z=124)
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

    // Clear 13.5m wide paved stone connecting highway straight from RAW CITY South Gate to CITY CONQUEST Main Gate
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

    // Subtle sky beacon spire above CITY CONQUEST Main Gate visible from RAW CITY skyline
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
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.75, roughness: 0.28 }),
    );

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
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.78, roughness: 0.25 }),
    );
    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
    );

    const wallH = CITY_CONQUEST_WALL_HEIGHT;
    const wallY = wallH * 0.5;
    const gateHalf = 7.0;

    // Front Wall (local z=+72 -> world z=124 facing RAW CITY) with wide Main Gate opening (-7..+7)
    this.addBox(-41, wallY, 72, 68, wallH, 3.8, wallMat, physics, 'cc-wall-front-w');
    this.addBox(41, wallY, 72, 68, wallH, 3.8, wallMat, physics, 'cc-wall-front-e');
    // Decorative stone ablaq course + walkable top parapet deck along front wall
    this.addBox(-41, 5.4, 72, 68, 0.9, 4.0, ablaqMat);
    this.addBox(41, 5.4, 72, 68, 0.9, 4.0, ablaqMat);
    this.addBox(-41, wallH + 0.12, 72, 68, 0.24, 4.1, trimMat);
    this.addBox(41, wallH + 0.12, 72, 68, 0.24, 4.1, trimMat);

    // Monumental Main Gatehouse overhead bridge (open clearance y = 0..6.8m)
    this.addBox(0, 8.2, 72, 16.5, 2.8, 4.6, trimMat);
    this.addBox(0, 9.85, 72, 17.5, 0.65, 5.0, goldMat);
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

    // East & West Walls with side gate openings at z = 10 (-5..+5)
    for (const wx of [-74, 74]) {
      this.addBox(wx, wallY, -33, 3.8, wallH, 74, wallMat, physics, `cc-wall-side-n-${wx}`);
      this.addBox(wx, wallY, 43, 3.8, wallH, 54, wallMat, physics, `cc-wall-side-s-${wx}`);
      this.addBox(wx, 8.1, 10, 4.2, 2.4, 14, trimMat);
    }

    // Battlement crenelations along front, rear, and side walls
    const merlonGeo = this.trackGeo(new THREE.BoxGeometry(1.5, 0.9, 0.58));
    for (let mx = -68; mx <= 68; mx += 4.5) {
      if (Math.abs(mx) < 13) continue;
      for (const [mz, rot] of [[73.7, 0], [-73.7, 0]] as const) {
        const merlon = new THREE.Mesh(merlonGeo, trimMat);
        merlon.position.set(mx, wallH + 0.55, mz);
        merlon.rotation.y = rot;
        this.root.add(merlon);
      }
    }
    for (let mz = -66; mz <= 66; mz += 4.8) {
      if (Math.abs(mz - 10) < 7) continue;
      for (const wx of [-75.7, 75.7]) {
        const merlon = new THREE.Mesh(merlonGeo, trimMat);
        merlon.position.set(wx, wallH + 0.55, mz);
        merlon.rotation.y = Math.PI / 2;
        this.root.add(merlon);
      }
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
      this.addBox(tw.x, tw.height * 0.5, tw.z, tw.size, tw.height, tw.size, wallMat, physics, 'cc-tower');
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
        this.root.add(turret);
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
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.25 }),
    );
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
    for (const hc of houseCoords) {
      this.addBox(hc.x, hc.h * 0.5, hc.z, hc.w, hc.h, hc.d, plasterList[hc.matIdx], physics, 'cc-townhouse');
      const roof = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(hc.w + 0.9, 0.75, hc.d + 0.9)),
        roofMat,
      );
      roof.position.set(hc.x, hc.h + 0.35, hc.z);
      roof.castShadow = true;
      this.root.add(roof);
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
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.82, roughness: 0.24 }),
    );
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

    // Grand Palace Roof (high vaulted ceiling at y = 11.4 so camera never clips inside!)
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(54, 1.0, 42)), marbleMat);
    roof.position.set(0, 11.5, -45);
    roof.castShadow = true;
    this.root.add(roof);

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
    const dais = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(9.5, 0.55, 7.0)), marbleMat);
    dais.position.set(throneRoom.interactX, 0.88, throneRoom.interactZ - 2.2);
    dais.receiveShadow = true;
    this.root.add(dais);

    const throneCarpet = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.8, 0.08, 28)), carpetMat);
    throneCarpet.position.set(0, 0.64, -41);
    this.root.add(throneCarpet);

    // Ornate Golden Throne
    this.addBox(0, 1.55, -59.2, 2.4, 0.8, 2.0, goldMat, physics, 'cc-throne-seat');
    this.addBox(0, 3.0, -60.0, 2.5, 3.2, 0.45, goldMat);
    const throneGlow = new THREE.Mesh(this.trackGeo(new THREE.RingGeometry(1.4, 1.9, 24)), this.throneAuraMat);
    throneGlow.rotation.x = -Math.PI / 2;
    throneGlow.position.set(0, 1.18, -56.5);
    this.root.add(throneGlow);

    // 2. COMMAND ROOM (x: -24.5..-11, z: -58..-32) -> Illuminated Tactical War Map Table
    const cmdRoom = PALACE_ROOMS[1];
    this.addBox(cmdRoom.interactX, 1.15, cmdRoom.interactZ, 4.8, 1.1, 3.2, darkMarbleMat, physics, 'cc-command-table');
    const mapSurface = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(4.2, 0.14, 2.6)),
      this.palaceGlowMatConquered,
    );
    mapSurface.position.set(cmdRoom.interactX, 1.76, cmdRoom.interactZ);
    this.root.add(mapSurface);

    // 3. ROYAL TREASURY (x: 11..24.5, z: -58..-32) -> Gold Chests & Resource Vault
    const trRoom = PALACE_ROOMS[2];
    for (const [cx, cz] of [
      [trRoom.interactX - 2.2, trRoom.interactZ - 2.0],
      [trRoom.interactX + 2.2, trRoom.interactZ - 2.0],
      [trRoom.interactX, trRoom.interactZ + 2.2],
    ]) {
      this.addBox(cx, 1.05, cz, 1.8, 0.9, 1.2, goldMat, physics, 'cc-treasury-chest');
    }

    // 4. ROYAL CHAMBERS (west/south alcove inside Great Hall at x: -6.5, z: -34) -> Royal Canopy Bed
    const chRoom = PALACE_ROOMS[3];
    this.addBox(chRoom.interactX, 1.0, chRoom.interactZ, 3.2, 0.8, 4.2, woodMat, physics, 'cc-royal-bed');
    const bedSheet = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.25, 3.6)), carpetMat);
    bedSheet.position.set(chRoom.interactX, 1.48, chRoom.interactZ + 0.1);
    this.root.add(bedSheet);

    // Palace & Gatehouse Banners (change color on Conquest!)
    const bannerSpots: Array<{ x: number; y: number; z: number; rotY?: number }> = [
      { x: -8.5, y: 6.2, z: -24.5 },
      { x: 8.5, y: 6.2, z: -24.5 },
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

  private buildInstancedProps(): void {
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.72, roughness: 0.3 }),
    );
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

  public setZoneVisibility(_inCityConquest: boolean, onSurface: boolean): void {
    this.root.visible = onSurface;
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
    }
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
