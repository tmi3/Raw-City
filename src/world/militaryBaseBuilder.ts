import * as THREE from 'three';
import {
  MilitaryBaseHudSnapshot,
  MilitaryBuildingId,
  MilitaryDefenseSystemId,
  MilitaryDepotInventory,
  MilitaryFacilityId,
  MilitaryGearId,
  MilitaryMissileId,
  MilitaryWeaponId,
} from '../types/game';
import { MaterialLibrary } from './materials';
import {
  DEFAULT_MILITARY_BUILDINGS,
  DEFAULT_MILITARY_FACILITIES,
  MILITARY_ARMORY_DRAWER_SPECS,
  MILITARY_BASE_BOUNDS,
  MILITARY_BASE_CENTER,
  MILITARY_BASE_GATE_POS,
  MILITARY_COMMAND_ROOM_POS,
  MILITARY_DEFENSE_SYSTEMS_CATALOG,
  MILITARY_GEAR_CATALOG,
  MILITARY_MISSILE_DESK_POS,
  MILITARY_MISSILES_CATALOG,
  MILITARY_SILO_POSITIONS,
  MILITARY_WEAPONS_CATALOG,
} from './militaryBaseData';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';

export interface BuiltMilitaryBase {
  root: THREE.Group;
  gateLeftDoor: THREE.Mesh;
  gateRightDoor: THREE.Mesh;
  gateLockBarriers: THREE.Mesh[];
  gateAlarmBeaconMat: THREE.MeshStandardMaterial;
  gateAlarmLight: THREE.PointLight;
  radarDishes: THREE.Object3D[];
  turretHeads: THREE.Object3D[];
  siloHatches: Array<{ left: THREE.Mesh; right: THREE.Mesh; glowMat: THREE.MeshStandardMaterial }>;
  holoGroup: THREE.Group;
  holoBeamLine: THREE.Line;
  holoTargetMarker: THREE.Mesh;
  missileDeskBeaconMat: THREE.MeshStandardMaterial;
  screenCenterTex: THREE.CanvasTexture;
  screenCenterCtx: CanvasRenderingContext2D;
  screenNorthTex: THREE.CanvasTexture;
  screenNorthCtx: CanvasRenderingContext2D;
  screenSouthTex: THREE.CanvasTexture;
  screenSouthCtx: CanvasRenderingContext2D;
  buildingVisualGroups: Map<
    MilitaryBuildingId,
    {
      structuralRoot: THREE.Group | null;
      baseY: number;
      smokeGroup: THREE.Group;
      smokePuffs: THREE.Mesh[];
      rubbleMeshes: Array<{ mesh: THREE.Mesh; baseY: number; rotX: number; rotZ: number }>;
      crackMeshes: THREE.Mesh[];
      scorchMesh: THREE.Mesh;
      beaconMesh: THREE.Mesh;
    }
  >;
  syncArmoryVisuals: (depot: MilitaryDepotInventory) => void;
  updateDynamicVisuals: (
    elapsed: number,
    delta: number,
    snapshot: MilitaryBaseHudSnapshot,
    gateOpenRatio: number,
    siloOpenRatios: readonly [number, number, number],
    openDrawerId?: string | null,
    redrawScreens?: boolean,
  ) => void;
  dispose: () => void;
}

function makeScreenTexture(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return { canvas, ctx, tex };
}

function createSignCanvasTexture(text: string, subText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 56);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(subText, 256, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  return tex;
}

export function buildMilitaryBaseCompound(
  materials: MaterialLibrary,
  physics: CollisionWorld,
): BuiltMilitaryBase {
  void materials;
  const root = new THREE.Group();
  root.name = 'RawCityMilitaryBase';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // Dedicated military industrial materials
  const matConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.88, metalness: 0.12 }),
  );
  const matDarkConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.9, metalness: 0.18 }),
  );
  const matOliveSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f4a3c, roughness: 0.58, metalness: 0.42 }),
  );
  const matArmorSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.68 }),
  );
  const matHazardAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.48,
      metalness: 0.3,
      emissive: 0x78350f,
      emissiveIntensity: 0.2,
    }),
  );
  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.92, metalness: 0.05 }),
  );
  const matHoloCyan = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.2,
    }),
  );
  const matWoodCrate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.85, metalness: 0.05 }),
  );
  const matGlassGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.5,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const matRedCross = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.6,
      roughness: 0.35,
    }),
  );
  const matMedicalWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, metalness: 0.1 }),
  );

  // Groups for structural damage visualization
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'MilitaryBaseWalls';
  const towersGroup = new THREE.Group();
  towersGroup.name = 'MilitaryBaseTowers';
  const hqGroup = new THREE.Group();
  hqGroup.name = 'MilitaryBaseHqCommand';
  const armoryGroup = new THREE.Group();
  armoryGroup.name = 'MilitaryBaseArmorySilos';
  const yardGroup = new THREE.Group();
  yardGroup.name = 'MilitaryBaseYardAndPool';

  root.add(wallsGroup, towersGroup, hqGroup, armoryGroup, yardGroup);

  const addStaticBox = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collider = true,
    castShadow = true,
  ): THREE.Mesh => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collider) {
      physics.addCenteredBox(x, y, z, w, h, d, 'solid', 'stone', 'military-base');
    }
    return mesh;
  };

  const { minX, maxX, minZ, maxZ } = MILITARY_BASE_BOUNDS;
  const centerX = MILITARY_BASE_CENTER.x;
  const centerZ = MILITARY_BASE_CENTER.z;
  const baseW = maxX - minX; // 48
  const baseD = maxZ - minZ; // 42

  // 1. Compound Asphalt Floor & Paved Military Boulevard (x=-22..18, z=88..96) linking War Commander Chamber & Base Gate
  addStaticBox(
    yardGroup,
    centerX,
    0.04,
    centerZ,
    baseW + 0.6,
    0.08,
    baseD + 0.6,
    matAsphalt,
    false,
    false,
  );
  addStaticBox(yardGroup, -2.0, 0.04, 92, 40.4, 0.08, 8.4, matAsphalt, false, false);
  addStaticBox(yardGroup, -2.0, 0.085, 88.2, 39.2, 0.02, 0.24, matHazardAmber, false, false);
  addStaticBox(yardGroup, -2.0, 0.085, 95.8, 39.2, 0.02, 0.24, matHazardAmber, false, false);
  for (let dx = -12; dx <= 14; dx += 5.5) {
    if (Math.abs(dx) < 3.2) continue;
    addStaticBox(yardGroup, dx, 0.086, 92, 2.4, 0.015, 0.26, matMedicalWhite, false, false);
  }

  // Military Zone West Boulevard Entry Sign at Royal Highway Junction (x = 7.2, z = 92)
  addStaticBox(wallsGroup, 7.2, 2.6, 87.2, 0.6, 5.2, 0.6, matArmorSteel, true, true);
  addStaticBox(wallsGroup, 7.2, 2.6, 96.8, 0.6, 5.2, 0.6, matArmorSteel, true, true);
  addStaticBox(wallsGroup, 7.2, 5.4, 92, 0.7, 0.7, 10.6, matDarkConcrete, false, true);
  const milEntryTex = createSignCanvasTexture('المنطقة العسكرية · غرفة القيادة والقاعدة', 'MILITARY ZONE · COMMAND & BASE');
  ownedTexs.push(milEntryTex);
  const milEntryMat = trackMat(new THREE.MeshBasicMaterial({ map: milEntryTex }));
  const milEntrySign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.35)), milEntryMat);
  milEntrySign.rotation.y = -Math.PI / 2;
  milEntrySign.position.set(6.8, 5.4, 92);
  wallsGroup.add(milEntrySign);
  const milEntrySignBack = milEntrySign.clone();
  milEntrySignBack.rotation.y = Math.PI / 2;
  milEntrySignBack.position.x = 7.6;
  wallsGroup.add(milEntrySignBack);

  // Helipad Markings at center yard (x=33, z=92)
  const heliRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.2, 4.65, 28)),
    matHazardAmber,
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(33, 0.095, 92);
  heliRing.receiveShadow = true;
  yardGroup.add(heliRing);
  addStaticBox(yardGroup, 31.7, 0.095, 92, 0.55, 0.02, 3.6, matHazardAmber, false, false);
  addStaticBox(yardGroup, 34.3, 0.095, 92, 0.55, 0.02, 3.6, matHazardAmber, false, false);
  addStaticBox(yardGroup, 33.0, 0.095, 92, 2.8, 0.02, 0.55, matHazardAmber, false, false);

  // 2. Large Military Perimeter Walls (5.4m high) + Walkable Catwalk + Main Guarded Gate
  const wallH = 5.4;
  const wallT = 1.6;
  addStaticBox(wallsGroup, centerX, wallH * 0.5, minZ, baseW, wallH, wallT, matConcrete, true, true);
  addStaticBox(wallsGroup, centerX, wallH + 0.25, minZ, baseW + 0.3, 0.5, wallT + 0.4, matDarkConcrete, false, false);
  addStaticBox(wallsGroup, centerX, wallH * 0.5, maxZ, baseW, wallH, wallT, matConcrete, true, true);
  addStaticBox(wallsGroup, centerX, wallH + 0.25, maxZ, baseW + 0.3, 0.5, wallT + 0.4, matDarkConcrete, false, false);
  addStaticBox(wallsGroup, maxX, wallH * 0.5, centerZ, wallT, wallH, baseD, matConcrete, true, true);
  addStaticBox(wallsGroup, maxX, wallH + 0.25, centerZ, wallT + 0.4, 0.5, baseD + 0.3, matDarkConcrete, false, false);

  addStaticBox(wallsGroup, minX, wallH * 0.5, 80.3, wallT, wallH, 16.6, matConcrete, true, true);
  addStaticBox(wallsGroup, minX, wallH * 0.5, 104.7, wallT, wallH, 18.6, matConcrete, true, true);

  addStaticBox(wallsGroup, minX - 0.3, 3.6, 87.6, 3.2, 7.2, 2.2, matArmorSteel, true, true);
  addStaticBox(wallsGroup, minX - 0.3, 3.6, 96.4, 3.2, 7.2, 2.2, matArmorSteel, true, true);
  addStaticBox(wallsGroup, minX - 0.3, 6.9, 92, 3.0, 1.5, 11.2, matDarkConcrete, false, true);

  const gateSignTex = createSignCanvasTexture('القاعدة العسكرية — KIRO CITY', 'MILITARY BASE · HQ');
  ownedTexs.push(gateSignTex);
  const gateSignMat = trackMat(new THREE.MeshBasicMaterial({ map: gateSignTex }));
  const gateSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.45)), gateSignMat);
  gateSignMesh.rotation.y = -Math.PI / 2;
  gateSignMesh.position.set(minX - 1.85, 6.9, 92);
  wallsGroup.add(gateSignMesh);

  const gateDoorGeo = trackGeo(new THREE.BoxGeometry(0.55, 5.2, 3.3));
  const gateDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 }),
  );
  const gateLeftDoor = new THREE.Mesh(gateDoorGeo, gateDoorMat);
  gateLeftDoor.position.set(minX, 2.6, 90.35);
  gateLeftDoor.userData.noStaticBatch = true;
  const gateRightDoor = new THREE.Mesh(gateDoorGeo, gateDoorMat);
  gateRightDoor.position.set(minX, 2.6, 93.65);
  gateRightDoor.userData.noStaticBatch = true;
  root.add(gateLeftDoor, gateRightDoor);

  addStaticBox(wallsGroup, 20.8, 1.5, 87.3, 2.6, 3.0, 2.4, matOliveSteel, true, true);
  addStaticBox(wallsGroup, 19.6, 1.75, 87.3, 0.15, 0.9, 1.5, matGlassGlow, false, false);

  const gateAlarmBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    }),
  );
  const gateAlarmBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.55, 10)),
    gateAlarmBeaconMat,
  );
  gateAlarmBeacon.position.set(minX - 0.3, 7.9, 92);
  gateAlarmBeacon.userData.noStaticBatch = true;
  root.add(gateAlarmBeacon);

  const gateAlarmLight = new THREE.PointLight(0xef4444, 0, 28);
  gateAlarmLight.position.set(minX - 1.5, 8.2, 92);
  root.add(gateAlarmLight);

  for (let bx = minX + 6; bx <= maxX - 6; bx += 8) {
    addStaticBox(wallsGroup, bx, 2.6, minZ - 0.85, 1.1, 5.2, 0.8, matDarkConcrete, false, false);
    addStaticBox(wallsGroup, bx, 2.6, maxZ + 0.85, 1.1, 5.2, 0.8, matDarkConcrete, false, false);
  }
  for (let bz = minZ + 6; bz <= maxZ - 6; bz += 8) {
    addStaticBox(wallsGroup, maxX + 0.85, 2.6, bz, 0.8, 5.2, 1.1, matDarkConcrete, false, false);
  }

  addStaticBox(wallsGroup, centerX, 3.85, minZ + 1.4, baseW - 6, 0.3, 1.8, matArmorSteel, false, false);
  physics.addCenteredBox(centerX, 3.85, minZ + 1.4, baseW - 6, 0.3, 1.8, 'platform', 'stone', 'catwalk');

  // 3. Four Corner Watchtowers (with rotating radar dishes & sentry turrets)
  const towerPositions = [
    { x: 20.2, z: 74.2 },
    { x: 63.8, z: 74.2 },
    { x: 20.2, z: 111.8 },
    { x: 63.8, z: 111.8 },
  ];
  const radarDishes: THREE.Object3D[] = [];
  const turretHeads: THREE.Object3D[] = [];

  for (const tp of towerPositions) {
    addStaticBox(towersGroup, tp.x, 4.4, tp.z, 3.8, 8.8, 3.8, matDarkConcrete, true, true);
    addStaticBox(towersGroup, tp.x, 8.9, tp.z, 4.8, 0.45, 4.8, matArmorSteel, false, true);
    for (const ox of [-2.0, 2.0]) {
      for (const oz of [-2.0, 2.0]) {
        addStaticBox(towersGroup, tp.x + ox, 10.1, tp.z + oz, 0.32, 2.2, 0.32, matArmorSteel, false, false);
      }
    }
    addStaticBox(towersGroup, tp.x, 11.3, tp.z, 4.9, 0.35, 4.9, matOliveSteel, false, true);

    const radarPivot = new THREE.Group();
    radarPivot.position.set(tp.x, 11.9, tp.z);
    radarPivot.userData.noStaticBatch = true;
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 8)), matArmorSteel);
    const dish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.9, 0.16)), matHoloCyan);
    dish.position.set(0, 0.45, 0);
    dish.rotation.x = -0.35;
    radarPivot.add(mast, dish);
    root.add(radarPivot);
    radarDishes.push(radarPivot);
  }

  const turretCoords = [
    { x: 24.5, z: 76.5 },
    { x: 40.5, z: 76.5 },
    { x: 60.5, z: 108.5 },
  ];
  for (const tc of turretCoords) {
    addStaticBox(towersGroup, tc.x, 1.0, tc.z, 2.2, 2.0, 2.2, matArmorSteel, true, true);
    const turretHead = new THREE.Group();
    turretHead.position.set(tc.x, 2.25, tc.z);
    turretHead.userData.noStaticBatch = true;
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.85, 1.5)), matOliveSteel);
    const barrelL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.7, 8)), matArmorSteel);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.28, 0.05, -1.1);
    const barrelR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.7, 8)), matArmorSteel);
    barrelR.rotation.x = Math.PI / 2;
    barrelR.position.set(0.28, 0.05, -1.1);
    const sensor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.24, 0.24)), matHoloCyan);
    sensor.position.set(0, 0.55, -0.4);
    turretHead.add(pod, barrelL, barrelR, sensor);
    root.add(turretHead);
    turretHeads.push(turretHead);
  }

  // 4. Unified HQ, Barracks & Integrated Command Room (x in [45.5, 64.5], z in [76, 100])
  const hqMinX = 45.5;
  const hqMaxX = 64.5;
  const hqMidX = 52.8;
  const hqMinZ = 76;
  const hqMaxZ = 100;
  const hqH = 5.4;

  addStaticBox(hqGroup, 55.0, 0.12, 88, 19.2, 0.24, 24.2, matDarkConcrete, false, false);
  physics.addCenteredBox(55.0, 0.12, 88, 19.2, 0.24, 24.2, 'platform', 'stone', 'hq-floor');

  addStaticBox(hqGroup, 55.0, hqH + 0.25, 88, 19.6, 0.5, 24.8, matArmorSteel, false, true);
  addStaticBox(hqGroup, 58.0, hqH + 0.95, 83, 3.2, 0.9, 2.4, matConcrete, false, false);
  addStaticBox(hqGroup, 58.0, hqH + 0.95, 93, 2.8, 0.9, 2.2, matOliveSteel, false, false);

  addStaticBox(hqGroup, 55.0, hqH * 0.5, hqMinZ, 19.0, hqH, 0.7, matConcrete, true, true);
  addStaticBox(hqGroup, 55.0, hqH * 0.5, hqMaxZ, 19.0, hqH, 0.7, matConcrete, true, true);
  addStaticBox(hqGroup, hqMaxX, hqH * 0.5, 88, 0.7, hqH, 24.0, matConcrete, true, true);
  addStaticBox(hqGroup, hqMinX, hqH * 0.5, 80.75, 0.7, hqH, 9.5, matConcrete, true, true);
  addStaticBox(hqGroup, hqMinX, hqH * 0.5, 95.25, 0.7, hqH, 9.5, matConcrete, true, true);
  addStaticBox(hqGroup, hqMinX, 4.5, 88, 0.85, 1.8, 5.2, matArmorSteel, false, true);
  physics.addRamp({
    minX: 44.2,
    maxX: 45.9,
    minZ: 85.4,
    maxZ: 90.6,
    startY: 0.08,
    endY: 0.24,
    axis: 'x',
    surface: 'stone',
  });

  const hqSignTex = createSignCanvasTexture('مقر القيادة والثكنات', 'HQ & COMMAND CENTER');
  ownedTexs.push(hqSignTex);
  const hqSignMat = trackMat(new THREE.MeshBasicMaterial({ map: hqSignTex }));
  const hqSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.0, 1.1)), hqSignMat);
  hqSignMesh.rotation.y = -Math.PI / 2;
  hqSignMesh.position.set(hqMinX - 0.45, 4.45, 88);
  hqGroup.add(hqSignMesh);

  addStaticBox(hqGroup, hqMidX, hqH * 0.5, 80.5, 0.55, hqH, 9.0, matArmorSteel, true, false);
  addStaticBox(hqGroup, hqMidX, hqH * 0.5, 95.5, 0.55, hqH, 9.0, matArmorSteel, true, false);
  addStaticBox(hqGroup, hqMidX, 4.5, 88, 0.65, 1.8, 6.2, matHazardAmber, false, false);

  for (const bz of [78.2, 81.8, 94.2, 97.6]) {
    addStaticBox(hqGroup, 47.8, 0.55, bz, 2.2, 0.45, 1.1, matOliveSteel, true, false);
    addStaticBox(hqGroup, 47.8, 1.45, bz, 2.2, 0.28, 1.1, matOliveSteel, false, false);
    addStaticBox(hqGroup, 49.6, 0.65, bz, 0.85, 0.85, 0.85, matWoodCrate, false, false);
  }
  addStaticBox(hqGroup, 50.8, 0.5, 81.5, 1.1, 0.55, 3.2, matWoodCrate, false, false);
  addStaticBox(hqGroup, 50.8, 0.9, 95.5, 0.8, 1.4, 3.6, matArmorSteel, false, false);

  // 5. Command Room Interior (x=53.5..64.0, z=76.5..99.5)
  // Large Central Strategic War Table (x=58.2, z=88)
  addStaticBox(hqGroup, MILITARY_COMMAND_ROOM_POS.x, 0.55, MILITARY_COMMAND_ROOM_POS.z, 4.4, 0.9, 3.0, matArmorSteel, true, false);
  addStaticBox(hqGroup, MILITARY_COMMAND_ROOM_POS.x, 1.06, MILITARY_COMMAND_ROOM_POS.z, 4.7, 0.14, 3.3, matHoloCyan, false, false);

  // Dedicated 3D Missile Control Desk inside Command Room (MILITARY_MISSILE_DESK_POS: x=55.2, z=95.5)
  addStaticBox(hqGroup, MILITARY_MISSILE_DESK_POS.x, 0.58, MILITARY_MISSILE_DESK_POS.z, 2.6, 0.95, 1.25, matArmorSteel, true, false);
  addStaticBox(hqGroup, MILITARY_MISSILE_DESK_POS.x, 1.12, MILITARY_MISSILE_DESK_POS.z, 2.75, 0.12, 1.4, matDarkConcrete, false, false);
  addStaticBox(hqGroup, MILITARY_MISSILE_DESK_POS.x - 0.62, 1.62, MILITARY_MISSILE_DESK_POS.z + 0.42, 1.05, 0.72, 0.12, matGlassGlow, false, false);
  addStaticBox(hqGroup, MILITARY_MISSILE_DESK_POS.x + 0.62, 1.62, MILITARY_MISSILE_DESK_POS.z + 0.42, 1.05, 0.72, 0.12, matHazardAmber, false, false);
  const missileDeskSignTex = createSignCanvasTexture('مكتب إدارة القذائف اليدوي', 'MANUAL MISSILE CONTROL');
  ownedTexs.push(missileDeskSignTex);
  const missileDeskSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.4, 0.55)),
    trackMat(new THREE.MeshBasicMaterial({ map: missileDeskSignTex })),
  );
  missileDeskSign.position.set(MILITARY_MISSILE_DESK_POS.x, 2.38, MILITARY_MISSILE_DESK_POS.z + 0.48);
  hqGroup.add(missileDeskSign);

  const missileDeskBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    }),
  );
  const missileDeskBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.24, 10)),
    missileDeskBeaconMat,
  );
  missileDeskBeacon.position.set(MILITARY_MISSILE_DESK_POS.x + 1.05, 1.3, MILITARY_MISSILE_DESK_POS.z - 0.35);
  missileDeskBeacon.userData.noStaticBatch = true;
  root.add(missileDeskBeacon);

  // Holographic 3D City & Target Miniature Group above Central Table
  const holoGroup = new THREE.Group();
  holoGroup.position.set(MILITARY_COMMAND_ROOM_POS.x, 1.18, MILITARY_COMMAND_ROOM_POS.z);
  holoGroup.userData.noStaticBatch = true;
  root.add(holoGroup);

  const holoMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, wireframe: true }),
  );
  const holoCitySlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.08, 2.4)), holoMat);
  holoGroup.add(holoCitySlab);
  for (let i = 0; i < 6; i++) {
    const miniB = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.18 + (i % 3) * 0.14, 0.22)),
      matHoloCyan,
    );
    miniB.position.set(-1.1 + i * 0.34, 0.14, i % 2 === 0 ? -0.4 : 0.45);
    holoGroup.add(miniB);
  }
  const holoTargetMarker = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e })),
  );
  holoTargetMarker.position.set(0.9, 0.35, -0.5);
  holoGroup.add(holoTargetMarker);

  const holoBeamGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.9, 0.15, 0.5),
      new THREE.Vector3(0, 0.75, 0),
      new THREE.Vector3(0.9, 0.35, -0.5),
    ]),
  );
  const holoBeamLine = new THREE.Line(
    holoBeamGeo,
    trackMat(new THREE.LineBasicMaterial({ color: 0xfacc15 })),
  );
  holoGroup.add(holoBeamLine);

  const cmdLight = new THREE.PointLight(0x38bdf8, 1.8, 20);
  cmdLight.position.set(58.2, 4.5, 88);
  root.add(cmdLight);

  // Giant Panoramic Surround Monitors inside Command Room
  const centerScr = makeScreenTexture(1024, 384);
  const northScr = makeScreenTexture(768, 320);
  const southScr = makeScreenTexture(768, 320);
  ownedTexs.push(centerScr.tex, northScr.tex, southScr.tex);

  const centerScrMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.4, 3.4)),
    trackMat(new THREE.MeshBasicMaterial({ map: centerScr.tex })),
  );
  centerScrMesh.rotation.y = -Math.PI / 2;
  centerScrMesh.position.set(63.8, 2.85, 88);
  centerScrMesh.userData.noStaticBatch = true;
  root.add(centerScrMesh);

  const northScrMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.8, 3.0)),
    trackMat(new THREE.MeshBasicMaterial({ map: northScr.tex })),
  );
  northScrMesh.position.set(58.6, 2.85, 76.7);
  northScrMesh.userData.noStaticBatch = true;
  root.add(northScrMesh);

  const southScrMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.8, 3.0)),
    trackMat(new THREE.MeshBasicMaterial({ map: southScr.tex })),
  );
  southScrMesh.rotation.y = Math.PI;
  southScrMesh.position.set(58.6, 2.85, 99.3);
  southScrMesh.userData.noStaticBatch = true;
  root.add(southScrMesh);

  // 6. Training Yard (x=22..43, z=75..88)
  addStaticBox(yardGroup, 32.5, 0.07, 81.5, 19.0, 0.06, 12.0, matDarkConcrete, false, false);
  for (let tx = 26; tx <= 39; tx += 4.3) {
    addStaticBox(yardGroup, tx, 0.45, 77.2, 2.2, 0.9, 0.65, matWoodCrate, true, false);
    addStaticBox(yardGroup, tx, 1.15, 85.4, 0.9, 1.9, 0.25, matHazardAmber, true, true);
  }
  for (const hx of [24.5, 28.5, 32.5]) {
    addStaticBox(yardGroup, hx, 0.45, 81.5, 0.22, 0.9, 2.4, matOliveSteel, false, false);
  }

  // 7. Realistic Armory Bunker with 4 Openable Lockers/Drawers & Physical 3D Stock Slots
  addStaticBox(armoryGroup, 33.0, 2.35, 101.2, 18.2, 0.36, 5.4, matArmorSteel, false, true);
  addStaticBox(armoryGroup, 24.4, 1.35, 101.2, 0.8, 2.7, 5.2, matConcrete, true, true);
  addStaticBox(armoryGroup, 41.6, 1.35, 101.2, 0.8, 2.7, 5.2, matConcrete, true, true);
  addStaticBox(armoryGroup, 33.0, 1.35, 103.5, 17.6, 2.7, 0.5, matDarkConcrete, true, true);

  const armorySignTex = createSignCanvasTexture('مستودع الأسلحة والذخيرة 3D', 'ARMORY LOCKERS · LIVE STOCK');
  ownedTexs.push(armorySignTex);
  const armorySignMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.2, 0.95)),
    trackMat(new THREE.MeshBasicMaterial({ map: armorySignTex })),
  );
  armorySignMesh.rotation.y = Math.PI;
  armorySignMesh.position.set(33.0, 2.95, 98.45);
  armoryGroup.add(armorySignMesh);

  interface ArmoryDrawerVisual {
    id: string;
    slidingGroup: THREE.Group;
    baseZ: number;
    openRatio: number;
    slotsByItemId: Map<string, THREE.Mesh[]>;
  }
  const armoryDrawers: ArmoryDrawerVisual[] = [];

  const weaponGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.82));
  const gearGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.28));
  const missileBodyRackGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.86, 8));
  const defenseCubeGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42));

  for (const spec of MILITARY_ARMORY_DRAWER_SPECS) {
    // Outer fixed steel cabinet frame
    addStaticBox(armoryGroup, spec.x, 0.98, spec.z + 0.45, 2.95, 1.92, 1.75, matArmorSteel, true, true);
    const accentHex = parseInt(spec.accentColor.replace('#', ''), 16) || 0x38bdf8;
    const stripMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      }),
    );
    addStaticBox(armoryGroup, spec.x, 1.98, spec.z - 0.35, 2.8, 0.1, 0.16, stripMat, false, false);

    // Dynamic sliding drawer + physical 3D items tray
    const slidingGroup = new THREE.Group();
    slidingGroup.position.set(spec.x, 0.52, spec.z);
    slidingGroup.userData.noStaticBatch = true;
    root.add(slidingGroup);

    const trayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.14, 1.45)), matDarkConcrete);
    const trayFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.72, 0.68, 0.14)), matOliveSteel);
    trayFront.position.set(0, 0.28, -0.72);
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.08, 0.1)), stripMat);
    handle.position.set(0, 0.36, -0.82);
    // Display shelf above drawer so items stay clearly visible even when closed
    const shelfBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.1, 1.1)), matWoodCrate);
    shelfBoard.position.set(0, 0.92, 0.05);
    slidingGroup.add(trayBase, trayFront, handle, shelfBoard);

    const slotsByItemId = new Map<string, THREE.Mesh[]>();

    if (spec.kind === 'weapon') {
      const wIds = Object.keys(MILITARY_WEAPONS_CATALOG) as MilitaryWeaponId[];
      wIds.forEach((wId, idx) => {
        const wSpec = MILITARY_WEAPONS_CATALOG[wId];
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            emissive: wSpec.accentHex,
            emissiveIntensity: 0.55,
            metalness: 0.75,
            roughness: 0.25,
          }),
        );
        const meshes: THREE.Mesh[] = [];
        for (let k = 0; k < 6; k++) {
          const m = new THREE.Mesh(weaponGeo, mat);
          const col = -0.95 + idx * 0.63;
          const rowY = k < 3 ? 0.22 : 1.06;
          const slotZ = -0.35 + (k % 3) * 0.34;
          m.position.set(col, rowY, slotZ);
          m.rotation.y = 0.12;
          slidingGroup.add(m);
          meshes.push(m);
        }
        slotsByItemId.set(wId, meshes);
      });
    } else if (spec.kind === 'gear') {
      const gIds = Object.keys(MILITARY_GEAR_CATALOG) as MilitaryGearId[];
      gIds.forEach((gId, idx) => {
        const gSpec = MILITARY_GEAR_CATALOG[gId];
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: gSpec.accentHex,
            emissive: gSpec.accentHex,
            emissiveIntensity: 0.22,
            roughness: 0.45,
          }),
        );
        const meshes: THREE.Mesh[] = [];
        for (let k = 0; k < 6; k++) {
          const m = new THREE.Mesh(gearGeo, mat);
          const col = -0.82 + idx * 0.82;
          const rowY = k < 3 ? 0.34 : 1.2;
          const slotZ = -0.32 + (k % 3) * 0.36;
          m.position.set(col, rowY, slotZ);
          slidingGroup.add(m);
          meshes.push(m);
        }
        slotsByItemId.set(gId, meshes);
      });
    } else if (spec.kind === 'missile') {
      const mIds = Object.keys(MILITARY_MISSILES_CATALOG) as MilitaryMissileId[];
      mIds.forEach((mId, idx) => {
        const mSpec = MILITARY_MISSILES_CATALOG[mId];
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            emissive: mSpec.accentHex,
            emissiveIntensity: 0.6,
            metalness: 0.65,
            roughness: 0.3,
          }),
        );
        const meshes: THREE.Mesh[] = [];
        for (let k = 0; k < 6; k++) {
          const m = new THREE.Mesh(missileBodyRackGeo, mat);
          m.rotation.x = Math.PI / 2;
          const col = -1.04 + idx * 0.52;
          const rowY = k < 3 ? 0.24 : 1.1;
          const slotZ = -0.25 + (k % 3) * 0.28;
          m.position.set(col, rowY, slotZ);
          slidingGroup.add(m);
          meshes.push(m);
        }
        slotsByItemId.set(mId, meshes);
      });
    } else {
      const dIds = Object.keys(MILITARY_DEFENSE_SYSTEMS_CATALOG) as MilitaryDefenseSystemId[];
      dIds.forEach((dId, idx) => {
        const dSpec = MILITARY_DEFENSE_SYSTEMS_CATALOG[dId];
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: dSpec.accentHex,
            emissiveIntensity: 0.72,
            metalness: 0.6,
            roughness: 0.25,
          }),
        );
        const meshes: THREE.Mesh[] = [];
        for (let k = 0; k < 6; k++) {
          const m = new THREE.Mesh(defenseCubeGeo, mat);
          const col = -0.82 + idx * 0.82;
          const rowY = k < 3 ? 0.3 : 1.18;
          const slotZ = -0.3 + (k % 3) * 0.34;
          m.position.set(col, rowY, slotZ);
          slidingGroup.add(m);
          meshes.push(m);
        }
        slotsByItemId.set(dId, meshes);
      });
    }

    armoryDrawers.push({
      id: spec.id,
      slidingGroup,
      baseZ: spec.z,
      openRatio: 0,
      slotsByItemId,
    });
  }

  const syncArmoryVisuals = (depot: MilitaryDepotInventory) => {
    for (const dr of armoryDrawers) {
      for (const [itemId, meshes] of dr.slotsByItemId.entries()) {
        let count = 0;
        if (itemId in depot.weapons) count = depot.weapons[itemId as MilitaryWeaponId];
        else if (itemId in depot.gear) count = depot.gear[itemId as MilitaryGearId];
        else if (itemId in depot.missiles) count = depot.missiles[itemId as MilitaryMissileId];
        else if (itemId in depot.defenses) {
          // Display 1 3D defense module per 3 charges (or at least 1 if > 0)
          const raw = depot.defenses[itemId as MilitaryDefenseSystemId];
          count = raw > 0 ? Math.min(meshes.length, Math.max(1, Math.ceil(raw / 3))) : 0;
        }
        for (let i = 0; i < meshes.length; i++) {
          meshes[i].visible = i < count;
        }
      }
    }
  };

  // 3 Missile Silos at z = 106.5
  const siloHatches: Array<{
    left: THREE.Mesh;
    right: THREE.Mesh;
    glowMat: THREE.MeshStandardMaterial;
  }> = [];
  for (const sp of MILITARY_SILO_POSITIONS) {
    addStaticBox(armoryGroup, sp.x, 0.38, sp.z, 4.8, 0.76, 4.8, matDarkConcrete, true, true);
    addStaticBox(armoryGroup, sp.x, 0.78, sp.z - 2.2, 4.8, 0.14, 0.35, matHazardAmber, false, false);
    addStaticBox(armoryGroup, sp.x, 0.78, sp.z + 2.2, 4.8, 0.14, 0.35, matHazardAmber, false, false);

    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0xf97316,
        emissiveIntensity: 0.2,
        roughness: 0.4,
      }),
    );
    const well = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 0.15, 16)), glowMat);
    well.position.set(sp.x, 0.72, sp.z);
    well.userData.noStaticBatch = true;
    root.add(well);

    const hatchGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.2, 3.4));
    const left = new THREE.Mesh(hatchGeo, matArmorSteel);
    left.position.set(sp.x - 0.88, 0.88, sp.z);
    left.userData.noStaticBatch = true;
    const right = new THREE.Mesh(hatchGeo, matArmorSteel);
    right.position.set(sp.x + 0.88, 0.88, sp.z);
    right.userData.noStaticBatch = true;
    root.add(left, right);
    siloHatches.push({ left, right, glowMat });
  }

  // 8. Armored Motor Pool (2 detailed 3D Military APCs at x=49 & x=57.5, z=107.5)
  for (const vx of [49.0, 57.5]) {
    const vz = 107.5;
    addStaticBox(yardGroup, vx, 0.085, vz, 4.4, 0.02, 6.2, matHazardAmber, false, false);
    addStaticBox(yardGroup, vx, 0.095, vz, 3.9, 0.02, 5.7, matAsphalt, false, false);
    addStaticBox(yardGroup, vx, 1.05, vz, 2.5, 1.25, 4.6, matOliveSteel, true, true);
    addStaticBox(yardGroup, vx, 1.85, vz + 0.25, 1.9, 0.6, 2.5, matArmorSteel, false, true);
    addStaticBox(yardGroup, vx, 2.35, vz + 0.3, 0.85, 0.45, 0.95, matDarkConcrete, false, false);
    for (const wx of [-1.28, 1.28]) {
      for (const wz of [-1.5, 0, 1.5]) {
        const wheel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.36, 10)),
          matDarkConcrete,
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(vx + wx, 0.45, vz + wz);
        yardGroup.add(wheel);
      }
    }
  }

  // 9. Dynamic 3D Base Expansion Facilities (built & upgraded by player!)
  const facilityGroups = new Map<
    MilitaryFacilityId,
    { group: THREE.Group; spinPart?: THREE.Object3D; upgradeCrown: THREE.Mesh }
  >();
  for (const fSpec of DEFAULT_MILITARY_FACILITIES) {
    const fg = new THREE.Group();
    fg.position.set(fSpec.x, 0, fSpec.z);
    fg.userData.noStaticBatch = true;
    fg.visible = false;

    let spinPart: THREE.Object3D | undefined;
    if (fSpec.id === 'radar-array') {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.4, 3.2)), matArmorSteel);
      base.position.y = 1.2;
      const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.7, 3.2, 8)), matDarkConcrete);
      tower.position.y = 3.8;
      const dish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.3, 0.25)), matHoloCyan);
      dish.position.y = 5.6;
      dish.rotation.x = -0.3;
      fg.add(base, tower, dish);
      spinPart = dish;
    } else if (fSpec.id === 'field-hospital') {
      const tent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 2.8, 4.0)), matMedicalWhite);
      tent.position.y = 1.4;
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.35, 0.25)), matRedCross);
      crossH.position.set(0, 2.0, 2.05);
      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 1.4, 0.25)), matRedCross);
      crossV.position.set(0, 2.0, 2.05);
      fg.add(tent, crossH, crossV);
    } else if (fSpec.id === 'munitions-workshop') {
      const shed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 3.0, 3.8)), matOliveSteel);
      shed.position.y = 1.5;
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.35, 4.2)), matHazardAmber);
      roof.position.y = 3.1;
      const chimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.35, 2.1, 8)), matDarkConcrete);
      chimney.position.set(1.5, 4.0, 0);
      fg.add(shed, roof, chimney);
    } else if (fSpec.id === 'drone-helipad') {
      const drone = new THREE.Group();
      drone.position.y = 1.6;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.45, 2.6)), matArmorSteel);
      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.14, 0.65)), matHoloCyan);
      const rotor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 0.2)), matHazardAmber);
      rotor.position.y = 0.45;
      drone.add(body, wing, rotor);
      fg.add(drone);
      spinPart = rotor;
    } else {
      // bunker-shelter
      const dome = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 2.2, 4.4)), matConcrete);
      dome.position.y = 1.1;
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.7, 0.35)), matArmorSteel);
      door.position.set(0, 0.85, 2.25);
      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.35, 0.2)), matHazardAmber);
      sign.position.set(0, 2.35, 2.1);
      fg.add(dome, door, sign);
    }

    const upgradeCrown = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.4, 0.25, 1.4)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 })),
    );
    upgradeCrown.position.y = 3.9;
    fg.add(upgradeCrown);

    root.add(fg);
    facilityGroups.set(fSpec.id, { group: fg, spinPart, upgradeCrown });
  }

  // Batch static groups for optimal draw calls
  batchStaticGroupMeshes(wallsGroup, { cellSize: 48, trackGeo });
  batchStaticGroupMeshes(towersGroup, { cellSize: 48, trackGeo });
  batchStaticGroupMeshes(hqGroup, { cellSize: 48, trackGeo });
  batchStaticGroupMeshes(armoryGroup, { cellSize: 48, trackGeo });
  batchStaticGroupMeshes(yardGroup, { cellSize: 48, trackGeo });

  // Building Damage & Collapse Visual Overlays
  const buildingVisualGroups: BuiltMilitaryBase['buildingVisualGroups'] = new Map();
  const structuralGroupMap: Partial<Record<MilitaryBuildingId, THREE.Group>> = {
    'base-perimeter-walls': wallsGroup,
    'base-watchtowers': towersGroup,
    'base-hq-barracks': hqGroup,
    'base-armory-silos': armoryGroup,
  };

  const smokeGeo = trackGeo(new THREE.SphereGeometry(1.15, 8, 6));
  const scorchGeo = trackGeo(new THREE.CircleGeometry(5.6, 18));
  const beaconGeo = trackGeo(new THREE.ConeGeometry(0.65, 2.1, 6));
  const rubbleBlockGeo = trackGeo(new THREE.BoxGeometry(1.65, 1.05, 1.35));
  const crackStripGeo = trackGeo(new THREE.BoxGeometry(5.8, 0.14, 0.34));
  const rubbleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94, metalness: 0.08 }),
  );
  const darkRubbleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.96, metalness: 0.1 }),
  );
  const crackMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x1c1917 }),
  );

  for (const bSpec of DEFAULT_MILITARY_BUILDINGS) {
    const structuralRoot = structuralGroupMap[bSpec.id] ?? null;
    const smokeGroup = new THREE.Group();
    smokeGroup.position.set(bSpec.x, 0.2, bSpec.z);
    smokeGroup.userData.noStaticBatch = true;
    smokeGroup.visible = false;

    const smokePuffs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const smokeMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x262626 : 0x7c2d12,
          transparent: true,
          opacity: 0.72,
        }),
      );
      const puff = new THREE.Mesh(smokeGeo, smokeMat);
      puff.position.set((i - 1.5) * 1.25, 1.5 + i * 1.4, i % 2 === 0 ? -0.8 : 0.8);
      smokeGroup.add(puff);
      smokePuffs.push(puff);
    }

    const rubbleMeshes: Array<{ mesh: THREE.Mesh; baseY: number; rotX: number; rotZ: number }> = [];
    const radiusScale = bSpec.zone === 'city_conquest' ? 1.55 : bSpec.zone === 'city' ? 1.35 : 1.0;
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2 + 0.35;
      const dist = (2.6 + (r % 2) * 1.6) * radiusScale;
      const rm = new THREE.Mesh(rubbleBlockGeo, r % 2 === 0 ? rubbleMat : darkRubbleMat);
      const by = 0.45 + (r % 3) * 0.28;
      const rx = (r % 2 === 0 ? 1 : -1) * (0.28 + r * 0.08);
      const rz = (r % 3 === 0 ? -1 : 1) * (0.34 + r * 0.06);
      rm.position.set(Math.cos(ang) * dist, by, Math.sin(ang) * dist);
      rm.rotation.set(rx, ang, rz);
      rm.castShadow = true;
      rm.receiveShadow = true;
      smokeGroup.add(rm);
      rubbleMeshes.push({ mesh: rm, baseY: by, rotX: rx, rotZ: rz });
    }

    const crackMeshes: THREE.Mesh[] = [];
    for (let cIdx = 0; cIdx < 4; cIdx++) {
      const cm = new THREE.Mesh(crackStripGeo, crackMat);
      cm.position.set(
        ((cIdx % 2) - 0.5) * 2.8 * radiusScale,
        0.12,
        (Math.floor(cIdx / 2) - 0.5) * 2.8 * radiusScale,
      );
      cm.rotation.y = cIdx * 0.72 + 0.25;
      smokeGroup.add(cm);
      crackMeshes.push(cm);
    }

    const scorchMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0f0d0c,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    );
    const scorchMesh = new THREE.Mesh(scorchGeo, scorchMat);
    scorchMesh.rotation.x = -Math.PI / 2;
    scorchMesh.position.y = 0.08;
    smokeGroup.add(scorchMesh);

    const beaconMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.rotation.x = Math.PI;
    beaconMesh.position.y = 9.0;
    smokeGroup.add(beaconMesh);

    root.add(smokeGroup);
    buildingVisualGroups.set(bSpec.id, {
      structuralRoot,
      baseY: structuralRoot ? structuralRoot.position.y : 0,
      smokeGroup,
      smokePuffs,
      rubbleMeshes,
      crackMeshes,
      scorchMesh,
      beaconMesh,
    });
  }

  let screenRedrawAccum = 0.5;

  const drawCommandScreens = (snapshot: MilitaryBaseHudSnapshot) => {
    const activeThreats = snapshot.incomingThreats.filter((th) => !th.intercepted);

    // 1. Center Panoramic Screen: Multi-City Strategic Map + Manual Missile Status + Budget
    const c = centerScr.ctx;
    c.fillStyle = '#07111e';
    c.fillRect(0, 0, 1024, 384);
    c.strokeStyle = snapshot.alarmActive || activeThreats.length > 0 ? '#ef4444' : '#0284c7';
    c.lineWidth = 6;
    c.strokeRect(8, 8, 1008, 368);

    c.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    c.lineWidth = 1;
    for (let gx = 40; gx < 1000; gx += 48) {
      c.beginPath();
      c.moveTo(gx, 56);
      c.lineTo(gx, 368);
      c.stroke();
    }
    for (let gy = 56; gy < 370; gy += 48) {
      c.beginPath();
      c.moveTo(20, gy);
      c.lineTo(1004, gy);
      c.stroke();
    }

    c.fillStyle = activeThreats.length > 0 || snapshot.alarmActive ? '#fca5a5' : '#7dd3fc';
    c.font = 'bold 25px sans-serif';
    c.textAlign = 'right';
    c.fillText(
      activeThreats.length > 0
        ? `تهديدات واردة (${activeThreats.length}) — تحكم يدوي من مكتب القذائف!`
        : snapshot.alarmActive
          ? `إنذار طوارئ نشط: ${snapshot.alarmReasonAr ?? 'تهديد معادٍ'}`
          : 'غرفة القيادة الاستراتيجية · إدارة يدوية شاملة للقذائف والمدينة',
      996,
      40,
    );

    const bx = 340;
    const by = 235;
    c.fillStyle = '#10b981';
    c.beginPath();
    c.arc(bx, by, 14, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ecfdf5';
    c.font = 'bold 16px sans-serif';
    c.textAlign = 'center';
    c.fillText('القاعدة العسكرية (تحكم يدوي)', bx, by + 30);

    for (const t of snapshot.targets) {
      const tx = 140 + (t.mapX / 100) * 760;
      const ty = 78 + (t.mapY / 100) * 260;
      const selected = t.id === snapshot.selectedTargetId;
      if (selected) {
        c.strokeStyle = '#facc15';
        c.lineWidth = 3;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo((bx + tx) * 0.5, Math.min(by, ty) - 65, tx, ty);
        c.stroke();
        c.setLineDash([]);
      }
      c.fillStyle = t.hp <= 0 ? '#64748b' : selected ? '#f43f5e' : '#f97316';
      c.beginPath();
      c.arc(tx, ty, selected ? 13 : 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f8fafc';
      c.font = 'bold 14px sans-serif';
      c.fillText(`${t.nameAr} (${Math.round((t.hp / Math.max(1, t.maxHp)) * 100)}%)`, tx, ty - 18);
    }

    if (snapshot.manualStrikeTarget) {
      const mx = THREE.MathUtils.clamp(512 + snapshot.manualStrikeTarget.worldX * 2.2, 60, 960);
      const my = THREE.MathUtils.clamp(190 + (snapshot.manualStrikeTarget.worldZ - 60) * 0.68, 72, 318);
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(mx, my, 16, 0, Math.PI * 2);
      c.moveTo(mx - 22, my);
      c.lineTo(mx + 22, my);
      c.moveTo(mx, my - 22);
      c.lineTo(mx, my + 22);
      c.stroke();
      c.fillStyle = '#bae6fd';
      c.font = 'bold 14px sans-serif';
      c.fillText(`إحداثي يدوي: ${snapshot.manualStrikeTarget.labelAr}`, mx, Math.max(76, my - 24));
    }

    // Budget footer bar inside panoramic screen
    c.fillStyle = 'rgba(15, 23, 42, 0.82)';
    c.fillRect(16, 332, 992, 36);
    c.fillStyle = '#fde68a';
    c.font = 'bold 16px sans-serif';
    c.textAlign = 'right';
    c.fillText(
      `الميزانية: ${snapshot.militaryBudgetCoins.toLocaleString()} | المشتريات: ${snapshot.totalPurchasesCount} | مهام نشطة: ${snapshot.deployedSoldiersCount} | منشآت مبنية: ${snapshot.facilities.filter((f) => f.level > 0).length}/5`,
      992,
      356,
    );

    // 2. North Screen: Soldiers, Active Missions & Shadows Monitor
    const n = northScr.ctx;
    n.fillStyle = '#091521';
    n.fillRect(0, 0, 768, 320);
    n.strokeStyle = '#38bdf8';
    n.lineWidth = 5;
    n.strokeRect(6, 6, 756, 308);
    n.fillStyle = '#bae6fd';
    n.font = 'bold 24px sans-serif';
    n.textAlign = 'right';
    n.fillText(
      `مراقبة الجنود والمهام · قوة القاعدة: ${snapshot.totalForcePower.toLocaleString()}`,
      744,
      38,
    );
    n.font = '18px sans-serif';
    n.fillStyle = '#34d399';
    n.fillText(
      `الأحياء: ${snapshot.aliveSoldiersCount} | بمهام: ${snapshot.deployedSoldiersCount} | الظلال: ${snapshot.assignedShadowsCount} | قتلى الأعداء: ${snapshot.totalEnemiesNeutralized}`,
      744,
      72,
    );
    const topSoldiers = snapshot.soldiers.filter((s) => s.alive).slice(0, 6);
    topSoldiers.forEach((s, idx) => {
      const yy = 112 + idx * 32;
      n.fillStyle = idx % 2 === 0 ? '#0f2336' : '#132a40';
      n.fillRect(20, yy - 22, 728, 28);
      n.fillStyle = s.activeMission ? '#fbbf24' : '#f8fafc';
      const statusLabel = s.activeMission ? `مهمة: ${s.activeMission}` : s.post;
      n.fillText(
        `${s.nameAr} · م.${s.level} · HP ${s.hp}/${s.maxHp} · [${statusLabel}]`,
        734,
        yy - 2,
      );
    });

    // 3. South Screen: Missile Depot, Consumption & City Status
    const s = southScr.ctx;
    s.fillStyle = '#120f18';
    s.fillRect(0, 0, 768, 320);
    s.strokeStyle = snapshot.alarmActive ? '#ef4444' : '#f59e0b';
    s.lineWidth = 5;
    s.strokeRect(6, 6, 756, 308);
    s.fillStyle = '#fde68a';
    s.font = 'bold 24px sans-serif';
    s.textAlign = 'right';
    s.fillText('مكتب القذائف والمستودع (تحكم يدوي فقط)', 744, 38);

    const mEntries = Object.entries(snapshot.depot.missiles);
    s.font = '18px sans-serif';
    mEntries.forEach(([id, qty], idx) => {
      s.fillStyle = qty > 0 ? '#38bdf8' : '#f87171';
      s.fillText(`${id}: ${qty} قذيفة`, 740 - (idx % 2) * 360, 82 + Math.floor(idx / 2) * 30);
    });

    const damaged = snapshot.buildings.filter((b) => b.hp < b.maxHp || b.collapsed);
    s.fillStyle = damaged.length > 0 ? '#fca5a5' : '#4ade80';
    s.fillText(
      damaged.length > 0
        ? `مبانٍ متضررة: ${damaged.map((d) => `${d.nameAr} (${Math.round((d.hp / d.maxHp) * 100)}%)`).slice(0, 2).join(' · ')}`
        : 'جميع مباني القاعدة والمدينة سليمة 100%',
      744,
      204,
    );
    s.fillStyle = snapshot.evacuationActive ? '#ef4444' : '#cbd5e1';
    s.fillText(
      snapshot.evacuationActive
        ? `إخلاء طارئ نشط (${snapshot.evacuatedCitizensCount} مواطن بالملاجئ)`
        : 'حالة السكان: الوضع المدني آمن ومستقر',
      744,
      246,
    );
    s.fillStyle = '#94a3b8';
    s.fillText(
      `الاستهلاك: ${snapshot.consumption.missilesFired} صاروخ · رواتب مصروفة: ${snapshot.totalSalariesPaid.toLocaleString()}`,
      744,
      286,
    );

    centerScr.tex.needsUpdate = true;
    northScr.tex.needsUpdate = true;
    southScr.tex.needsUpdate = true;
  };

  const updateDynamicVisuals: BuiltMilitaryBase['updateDynamicVisuals'] = (
    elapsed,
    delta,
    snapshot,
    gateOpenRatio,
    siloOpenRatios,
    openDrawerId,
    redrawScreens = true,
  ) => {
    gateLeftDoor.position.z = 90.35 - gateOpenRatio * 3.1;
    gateRightDoor.position.z = 93.65 + gateOpenRatio * 3.1;

    for (let i = 0; i < radarDishes.length; i++) {
      radarDishes[i].rotation.y = elapsed * (0.9 + i * 0.14);
    }

    for (let i = 0; i < turretHeads.length; i++) {
      turretHeads[i].rotation.y = Math.sin(elapsed * 0.75 + i * 1.9) * 1.25;
    }

    for (let i = 0; i < siloHatches.length; i++) {
      const open = siloOpenRatios[i] ?? 0;
      const sp = MILITARY_SILO_POSITIONS[i];
      siloHatches[i].left.position.x = sp.x - 0.88 - open * 1.35;
      siloHatches[i].right.position.x = sp.x + 0.88 + open * 1.35;
      siloHatches[i].glowMat.emissiveIntensity = 0.25 + open * 2.4;
    }

    // Slide Armory lockers open when selected
    for (const dr of armoryDrawers) {
      const wantOpen = openDrawerId === dr.id ? 1 : 0;
      dr.openRatio = THREE.MathUtils.lerp(dr.openRatio, wantOpen, Math.min(1, delta * 9));
      dr.slidingGroup.position.z = dr.baseZ - dr.openRatio * 0.9;
    }

    // Update 5 Expansion Facility meshes
    for (const fState of snapshot.facilities) {
      const fg = facilityGroups.get(fState.id);
      if (!fg) continue;
      fg.group.visible = fState.level > 0;
      if (fState.level > 0) {
        if (fg.spinPart && fState.active) {
          fg.spinPart.rotation.y = elapsed * (fState.id === 'drone-helipad' ? 7.5 : 1.1);
        }
        fg.upgradeCrown.scale.setScalar(0.8 + fState.level * 0.22);
        const crownMat = fg.upgradeCrown.material as THREE.MeshBasicMaterial;
        crownMat.color.setHex(fState.active ? 0x38bdf8 : 0x64748b);
      }
    }

    const activeThreats = snapshot.incomingThreats.some((th) => !th.intercepted);
    if (snapshot.alarmActive || activeThreats) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 12);
      gateAlarmBeaconMat.emissiveIntensity = 0.6 + pulse * 2.2;
      gateAlarmLight.intensity = 1.2 + pulse * 3.2;
      missileDeskBeaconMat.emissiveIntensity = 0.8 + pulse * 2.0;
    } else {
      gateAlarmBeaconMat.emissiveIntensity = 0.25;
      gateAlarmLight.intensity = 0;
      missileDeskBeaconMat.emissiveIntensity = 0.45;
    }

    holoTargetMarker.rotation.y = elapsed * 2.2;
    holoTargetMarker.position.y = 0.34 + Math.sin(elapsed * 3.1) * 0.06;

    for (const b of snapshot.buildings) {
      const vg = buildingVisualGroups.get(b.id);
      if (!vg) continue;
      const ratio = b.hp / Math.max(1, b.maxHp);
      const damageAmt = Math.max(0, 1 - ratio);
      const showDamage = b.collapsed || ratio < 0.92;
      vg.smokeGroup.visible = showDamage;
      if (showDamage) {
        for (let i = 0; i < vg.smokePuffs.length; i++) {
          const puff = vg.smokePuffs[i];
          const cyc = (elapsed * 0.7 + i * 0.25) % 1;
          puff.position.y = 1.2 + cyc * (b.collapsed ? 7.2 : 4.8);
          puff.scale.setScalar((b.collapsed ? 0.95 : 0.65) + cyc * 0.9);
        }
        const rubbleScale = b.collapsed ? 1.35 : 0.45 + damageAmt * 0.9;
        for (const r of vg.rubbleMeshes) {
          r.mesh.visible = b.collapsed || ratio < 0.85;
          r.mesh.scale.setScalar(rubbleScale);
          r.mesh.position.y = r.baseY * (b.collapsed ? 1.15 : 0.7);
        }
        for (const cr of vg.crackMeshes) {
          cr.scale.set(0.65 + damageAmt * 0.9, 1, b.collapsed ? 1.85 : 0.8 + damageAmt * 0.9);
        }
        vg.scorchMesh.scale.setScalar(b.collapsed ? 1.55 : 0.7 + damageAmt * 0.75);
        vg.beaconMesh.position.y = (b.collapsed ? 9.5 : 7.5) + Math.sin(elapsed * 4.5) * 0.65;
      }
      if (vg.structuralRoot) {
        const targetY = b.collapsed ? vg.baseY - 2.35 : vg.baseY - damageAmt * 0.45;
        const targetTilt = b.collapsed ? 0.065 : damageAmt * 0.018;
        vg.structuralRoot.position.y = THREE.MathUtils.lerp(vg.structuralRoot.position.y, targetY, Math.min(1, delta * 3));
        vg.structuralRoot.rotation.z = THREE.MathUtils.lerp(vg.structuralRoot.rotation.z, targetTilt, Math.min(1, delta * 3));
      }
    }

    if (redrawScreens) {
      screenRedrawAccum += delta;
      if (screenRedrawAccum >= 0.24) {
        screenRedrawAccum = 0;
        drawCommandScreens(snapshot);
      }
    }
  };

  return {
    root,
    gateLeftDoor,
    gateRightDoor,
    gateLockBarriers: [],
    gateAlarmBeaconMat,
    gateAlarmLight,
    radarDishes,
    turretHeads,
    siloHatches,
    holoGroup,
    holoBeamLine,
    holoTargetMarker,
    missileDeskBeaconMat,
    screenCenterTex: centerScr.tex,
    screenCenterCtx: centerScr.ctx,
    screenNorthTex: northScr.tex,
    screenNorthCtx: northScr.ctx,
    screenSouthTex: southScr.tex,
    screenSouthCtx: southScr.ctx,
    buildingVisualGroups,
    syncArmoryVisuals,
    updateDynamicVisuals,
    dispose: () => {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTexs) t.dispose();
    },
  };
}
