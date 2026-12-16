import * as THREE from 'three';
import { TimeOfDay } from '../types/game';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';
import { createSignTexture } from './textures';

export interface AnimatedCityElement {
  update: (elapsed: number, delta: number, playerX?: number, playerZ?: number) => void;
}

export interface BuiltCity {
  root: THREE.Group;
  animated: AnimatedCityElement[];
  waterSpots: THREE.Vector3[];
  setSouqOpenVisual: (isOpen: boolean, timeOfDay: TimeOfDay) => void;
  updateCulling: (
    camX: number,
    camZ: number,
    cameraFrustum?: THREE.Frustum | null,
    distScale?: number,
  ) => void;
  dispose: () => void;
}

/**
 * Procedurally constructs the compact, colorful, living Syrian-inspired open-world city:
 * - Sahat Al-Yasmin & Bab Al-Salam Gate (Damascene starting square & triple arch)
 * - Colorful Old Damascus Heritage Houses (warm white, ochre, terracotta, muted blue, olive, sage)
 * - Al-Noor Grand Courtyard Mosque & Minaret
 * - Covered Souq Al-Harir & Khan Al-Gomrok Caravanserai
 * - Hama Riverfront, Walkable Arched Bridges, Tea Terrace & Twin Rotating Noria Waterwheels
 * - Aleppo Citadel Elevated Fortress & Ceremonial Walkable Ramp
 * - Al-Jalaa Modern Boulevard, Stylish Glass+Limestone Buildings & Flower Planters
 */
export function buildSyrianCity(
  materials: MaterialLibrary,
  physics: CollisionWorld,
): BuiltCity {
  const root = new THREE.Group();
  const animated: AnimatedCityElement[] = [];
  const waterSpots: THREE.Vector3[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const extraMaterialsToDispose: THREE.Material[] = [];
  const extraTexturesToDispose: THREE.Texture[] = [];
  let souqStatusMat: THREE.MeshStandardMaterial | null = null;
  let souqOpenTex: THREE.CanvasTexture | null = null;
  let souqClosedTex: THREE.CanvasTexture | null = null;
  let souqLastOpen = true;
  const souqLights: THREE.PointLight[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // Instanced prop collectors
  const oliveTreeTransforms: THREE.Matrix4[] = [];
  const cypressTreeTransforms: THREE.Matrix4[] = [];
  const streetLampTransforms: THREE.Matrix4[] = [];
  const benchTransforms: THREE.Matrix4[] = [];
  const lanternTransforms: THREE.Matrix4[] = [];
  const bollardTransforms: THREE.Matrix4[] = [];
  const flowerPotTransforms: THREE.Matrix4[] = [];

  const addMatrix = (
    arr: THREE.Matrix4[],
    x: number,
    y: number,
    z: number,
    rotY = 0,
    scale = 1,
  ) => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(scale, scale, scale));
    arr.push(m);
  };

  const addBoxPart = (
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
  ): THREE.Mesh => {
    const geo = regGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. COMPACT GROUND PLANES & DISTRICT PAVING (x ∈ [-86..90], z ∈ [-78..68])
  // =========================================================================
  const valleyGeo = regGeo(new THREE.PlaneGeometry(840, 840));
  valleyGeo.rotateX(-Math.PI / 2);
  const valleyFloor = new THREE.Mesh(valleyGeo, materials.terrain);
  valleyFloor.position.y = -0.035;
  valleyFloor.receiveShadow = true;
  root.add(valleyFloor);

  // Seamless flat outer gate approaches & royal highways (paved asphalt + stone sidewalks)
  const addFlatOuterGround = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    y: number,
    mat: THREE.Material,
  ) => {
    const geo = regGeo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    root.add(mesh);
  };

  // North Gate outer staging field & paved causeway (x: -46..46, z: -124..-77.5)
  addFlatOuterGround(0, -101, 92, 46, -0.01, materials.cobble);
  addFlatOuterGround(0, -100.75, 16, 46.5, -0.004, materials.travertine);
  addFlatOuterGround(0, -100.75, 10, 46.5, 0.005, materials.asphalt);
  // South Gate outer approach & Military Royal Highway (z: 69..126)
  addFlatOuterGround(0, 96, 66, 56, -0.01, materials.cobble);
  addFlatOuterGround(0, 96, 16, 56, -0.004, materials.travertine);
  addFlatOuterGround(0, 96, 10.5, 56, 0.006, materials.asphalt);
  // West Gate outer approach & paved avenue (x: -120..-88)
  addFlatOuterGround(-104, -10, 32, 54, -0.01, materials.cobble);
  addFlatOuterGround(-104.5, -10, 33, 16, -0.004, materials.travertine);
  addFlatOuterGround(-104.5, -10, 33, 9.5, 0.005, materials.asphalt);
  // East Gate outer approach & paved avenue (x: 92..124)
  addFlatOuterGround(108, 25, 32, 54, -0.01, materials.cobble);
  addFlatOuterGround(108.5, 25, 33, 16, -0.004, materials.travertine);
  addFlatOuterGround(108.5, 25, 33, 9.5, 0.005, materials.asphalt);

  // Old City Stone Sidewalk Base (x = -86..55, z = -16..68)
  const oldCityFloorGeo = regGeo(new THREE.PlaneGeometry(141, 84));
  oldCityFloorGeo.rotateX(-Math.PI / 2);
  const oldCityFloor = new THREE.Mesh(oldCityFloorGeo, materials.cobble);
  oldCityFloor.position.set(-15.5, 0.0, 26);
  oldCityFloor.receiveShadow = true;
  root.add(oldCityFloor);

  // Bosses Zone & North Avenue Asphalt Base (x = -36..55, z = -78..-15)
  const modernFloorGeo = regGeo(new THREE.PlaneGeometry(91, 63));
  modernFloorGeo.rotateX(-Math.PI / 2);
  const modernFloor = new THREE.Mesh(modernFloorGeo, materials.asphalt);
  modernFloor.position.set(9.5, -0.01, -46.5);
  modernFloor.receiveShadow = true;
  root.add(modernFloor);

  // Aleppo Citadel District Stone Ground (x = -86..-34, z = -78..-15)
  const citadelGroundGeo = regGeo(new THREE.PlaneGeometry(52, 63));
  citadelGroundGeo.rotateX(-Math.PI / 2);
  const citadelGround = new THREE.Mesh(citadelGroundGeo, materials.travertine);
  citadelGround.position.set(-60, 0.0, -46.5);
  citadelGround.receiveShadow = true;
  root.add(citadelGround);

  // East Bank Hama Noria Park Grass (x = 68..90, z = -78..68)
  const parkGroundGeo = regGeo(new THREE.PlaneGeometry(22, 146));
  parkGroundGeo.rotateX(-Math.PI / 2);
  const parkGround = new THREE.Mesh(parkGroundGeo, materials.grass);
  parkGround.position.set(79, 0.0, -5);
  parkGround.receiveShadow = true;
  root.add(parkGround);

  const addWalkableSlab = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    mat: THREE.Material,
  ) => {
    addBoxPart(root, w, h, d, cx, h * 0.5, cz, mat, false, true);
    physics.addCenteredBox(cx, h * 0.5, cz, w, h, d, 'platform', 'stone');
  };

  // Sahat Al-Yasmin Central Plaza (x: -21..21, z: -7..35)
  addWalkableSlab(0, 14, 42, 42, 0.1, materials.travertine);
  // Al-Jalaa Modern Square Plaza (x: 14..36, z: -57..-35)
  addWalkableSlab(25, -46, 22, 22, 0.14, materials.travertine);
  // Upgrades & Shadows Zone Courtyard Apron (x: 6..34, z: 26..42)
  addWalkableSlab(20, 34, 28, 16, 0.08, materials.travertine);
  // Hama River Stone Promenades (West x=51..56, East x=68..73)
  addWalkableSlab(53.5, -5, 5, 142, 0.14, materials.travertine);
  addWalkableSlab(70.5, -5, 5, 142, 0.14, materials.travertine);

  // =========================================================================
  // 1B. FULL PAVED ASPHALT ROAD NETWORK + CURBS + MARKINGS ACROSS ALL ZONES
  // =========================================================================
  const addPavedRoad = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    y: number,
    curbSides: 'ns' | 'ew' | 'none' = 'none',
  ) => {
    addFlatOuterGround(cx, cz, w, d, y, materials.asphalt);
    if (curbSides === 'ns') {
      addBoxPart(root, w, 0.07, 0.48, cx, y + 0.015, cz - d * 0.5 - 0.24, materials.travertine, false, true);
      addBoxPart(root, w, 0.07, 0.48, cx, y + 0.015, cz + d * 0.5 + 0.24, materials.travertine, false, true);
    } else if (curbSides === 'ew') {
      addBoxPart(root, 0.48, 0.07, d, cx - w * 0.5 - 0.24, y + 0.015, cz, materials.travertine, false, true);
      addBoxPart(root, 0.48, 0.07, d, cx + w * 0.5 + 0.24, y + 0.015, cz, materials.travertine, false, true);
    }
  };

  // Main Central North-South Asphalt Spine (widened to 11.2m outside Bab Al-Salam piers)
  addPavedRoad(0, -44, 11.2, 68, 0.016, 'ew');
  addPavedRoad(0, -2.5, 9.2, 9.0, 0.106, 'none');
  addPavedRoad(0, 21.5, 9.2, 13.0, 0.106, 'none');
  addPavedRoad(0, 51, 11.2, 36, 0.016, 'ew');

  // Commercial Street — Widened Shops Boulevard (10.0m wide at z = 14, x = -85..-18 + plaza spur)
  addPavedRoad(-51.5, 14, 67, 10.0, 0.018, 'ns');
  addPavedRoad(-14.5, 14, 13, 8.6, 0.106, 'none');
  // North-South Connector at West End of Commercial Street linking Bosses Blvd, West Gate & Commercial St
  addPavedRoad(-52.5, -7, 7.2, 36, 0.016, 'ew');

  // West Gate Cross Avenue (z = -10, x = -88..-21) & East Mosque Cross Avenue (z = -6, x = 21..53)
  addPavedRoad(-54.5, -10, 67, 8.2, 0.016, 'ns');
  addPavedRoad(37, -6, 32, 7.6, 0.016, 'ns');

  // Zone 2 — Upgrades & Shadows Zone Paved Avenue (widened at z = 26.8, x = 6..55 + East Gate spur x = 70..92 at z = 26)
  addPavedRoad(13.5, 26.8, 15, 7.2, 0.106, 'none');
  addPavedRoad(38, 26.8, 34, 7.4, 0.018, 'ns');
  addPavedRoad(81, 26, 22, 7.6, 0.018, 'ns');

  // Zone 4 — Widened North Bosses Boulevard (10.6m at z = -28.5, x = -64..55) & Arena Spurs (Ragna -28,-56, Sasuke 38.5,-65.5)
  addPavedRoad(-4.5, -28.5, 119, 10.6, 0.018, 'ns');
  addPavedRoad(-28, -42, 6.8, 24, 0.018, 'ew');
  addPavedRoad(38.5, -43.5, 5.4, 27, 0.018, 'ew');
  addWalkableSlab(-6.8, -66.8, 6.2, 3.2, 0.04, materials.travertine);

  // Old Damascus Southern Residential Collector Street (widened to 8.2m at z = 48.0, x = -74..48)
  addPavedRoad(-13, 48.0, 122, 8.2, 0.016, 'ns');

  // Crisp Dashed Road Markings + Pedestrian Crosswalks (polygonOffset prevents any Z-fighting)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecda,
    roughness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  extraMaterialsToDispose.push(stripeMat);
  const stripeGeo = regGeo(new THREE.PlaneGeometry(0.38, 2.7));
  stripeGeo.rotateX(-Math.PI / 2);
  const stripePositions: Array<{ x: number; y: number; z: number; rotY: number }> = [];

  for (let z = -120; z <= -48; z += 6.5) {
    stripePositions.push({ x: 0, y: 0.024, z, rotY: 0 });
  }
  for (let z = -34; z <= -14; z += 6.5) {
    stripePositions.push({ x: 0, y: 0.024, z, rotY: 0 });
  }
  for (let z = 36; z <= 122; z += 6.5) {
    stripePositions.push({ x: 0, y: 0.024, z, rotY: 0 });
  }
  for (let x = -56; x <= 50; x += 6.5) {
    if (Math.abs(x) < 4) continue;
    stripePositions.push({ x, y: 0.024, z: -28.5, rotY: Math.PI / 2 });
  }
  for (let x = -80; x <= -24; x += 6.5) {
    stripePositions.push({ x, y: 0.024, z: 14, rotY: Math.PI / 2 });
  }
  for (let x = -84; x <= -24; x += 6.5) {
    stripePositions.push({ x, y: 0.024, z: -10, rotY: Math.PI / 2 });
  }
  for (let x = 22; x <= 50; x += 6.5) {
    stripePositions.push({ x, y: 0.024, z: 26.8, rotY: Math.PI / 2 });
  }
  for (let x = 74; x <= 88; x += 6.5) {
    stripePositions.push({ x, y: 0.024, z: 26, rotY: Math.PI / 2 });
  }
  for (let x = -66; x <= 44; x += 7.5) {
    if (Math.abs(x) < 5.5) continue;
    stripePositions.push({ x, y: 0.024, z: 48.0, rotY: Math.PI / 2 });
  }
  // Pedestrian Crosswalks at major intersections
  for (const [cx, cz, horiz] of [
    [0, -16, true],
    [0, 35.5, true],
    [-22, 14, false],
    [8, 26.8, false],
  ] as Array<[number, number, boolean]>) {
    for (let k = -3; k <= 3; k += 1.5) {
      stripePositions.push({
        x: horiz ? cx + k : cx,
        y: horiz && Math.abs(cz) < 18 ? 0.112 : 0.025,
        z: horiz ? cz : cz + k,
        rotY: horiz ? 0 : Math.PI / 2,
      });
    }
  }

  const stripeInstanced = new THREE.InstancedMesh(stripeGeo, stripeMat, stripePositions.length);
  const stripeDummy = new THREE.Object3D();
  for (let i = 0; i < stripePositions.length; i++) {
    const sp = stripePositions[i];
    stripeDummy.position.set(sp.x, sp.y, sp.z);
    stripeDummy.rotation.set(0, sp.rotY, 0);
    stripeDummy.updateMatrix();
    stripeInstanced.setMatrixAt(i, stripeDummy.matrix);
  }
  stripeInstanced.instanceMatrix.needsUpdate = true;
  stripeInstanced.computeBoundingSphere();
  root.add(stripeInstanced);

  // =========================================================================
  // 2. SAHAT AL-YASMIN FOUNTAIN & PLAZA GARDEN (0, 0, 8)
  // =========================================================================
  {
    const fGroup = new THREE.Group();
    fGroup.position.set(0, 0.1, 8);
    root.add(fGroup);

    const baseRim = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(4.0, 4.3, 0.55, 8)),
      materials.limestoneTrim,
    );
    baseRim.position.y = 0.275;
    baseRim.castShadow = true;
    baseRim.receiveShadow = true;
    fGroup.add(baseRim);

    const innerWater = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(3.4, 3.4, 0.58, 8)),
      materials.water,
    );
    innerWater.position.y = 0.25;
    fGroup.add(innerWater);

    const ped = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.55, 0.85, 1.5, 12)),
      materials.ablaq,
    );
    ped.position.y = 0.92;
    ped.castShadow = true;
    fGroup.add(ped);

    const bowl = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(1.45, 0.58, 0.4, 12)),
      materials.limestoneTrim,
    );
    bowl.position.y = 1.82;
    bowl.castShadow = true;
    fGroup.add(bowl);

    const finial = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.12, 0.28, 0.9, 10)),
      materials.brass,
    );
    finial.position.y = 2.4;
    finial.castShadow = true;
    fGroup.add(finial);

    const jetMesh = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.08, 0.26, 0.78, 12)),
      materials.water,
    );
    jetMesh.position.y = 2.86;
    jetMesh.userData.noStaticBatch = true;
    fGroup.add(jetMesh);

    animated.push({
      update: (elapsed, _delta, playerX, playerZ) => {
        if (playerX !== undefined && playerZ !== undefined) {
          const dz = playerZ - 8;
          if (playerX * playerX + dz * dz > 75 * 75) return;
        }
        jetMesh.scale.y = 0.88 + Math.sin(elapsed * 5.2) * 0.14;
        jetMesh.rotation.y = elapsed * 0.8;
      },
    });

    physics.addCenteredBox(0, 0.6, 8, 7.8, 1.2, 7.8, 'solid', 'stone');
    waterSpots.push(new THREE.Vector3(0, 0, 8));

    // Plaza olive trees, colorful flower pots & benches
    const plazaCorners: Array<[number, number]> = [
      [-14, 21], [14, 21], [-14, 0], [14, 0],
    ];
    for (const [tx, tz] of plazaCorners) {
      addMatrix(oliveTreeTransforms, tx, 0.1, tz, tx * 0.7, 1.0);
      physics.addCenteredBox(tx, 1.4, tz, 1.1, 2.8, 1.1, 'solid', 'wood');
    }
    for (const [fx, fz] of [[-5.6, 8], [5.6, 8], [-6.5, 22], [6.5, 22], [-7.5, -2], [7.5, -2]]) {
      addMatrix(flowerPotTransforms, fx, 0.1, fz, fx, 1.0);
    }

    addMatrix(benchTransforms, -8.5, 0.1, 8, Math.PI / 2, 1);
    addMatrix(benchTransforms, 8.5, 0.1, 8, -Math.PI / 2, 1);
    addMatrix(benchTransforms, 0, 0.1, 23, 0, 1);
    physics.addCenteredBox(-8.5, 0.5, 8, 0.9, 1.0, 2.4, 'solid', 'wood');
    physics.addCenteredBox(8.5, 0.5, 8, 0.9, 1.0, 2.4, 'solid', 'wood');
    physics.addCenteredBox(0, 0.5, 23, 2.4, 1.0, 0.9, 'solid', 'wood');

    // Colorful Street Direction Signpost near Sahat Al-Yasmin North-West edge
    const buildDirectionSign = (sx: number, sz: number, yaw: number, ar: string, en: string, bg: string) => {
      const post = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8)), materials.wroughtIron);
      post.position.set(sx, 1.6, sz);
      post.castShadow = true;
      root.add(post);

      const boardTex = createSignTexture(ar, en, bg, '#fff3d6');
      extraTexturesToDispose.push(boardTex);
      const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 });
      extraMaterialsToDispose.push(boardMat);
      const board = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.5, 0.78, 0.12)), boardMat);
      board.position.set(sx, 2.75, sz);
      board.rotation.y = yaw;
      board.castShadow = true;
      root.add(board);
      physics.addCenteredBox(sx, 1.4, sz, 0.4, 2.8, 0.4, 'solid', 'stone');
    };

    buildDirectionSign(-10.5, -3.5, 0.35, 'شمالاً · منطقة الزعماء وساحات التحدي', 'NORTH: BOSSES ZONE', '#4c1d24');
    buildDirectionSign(-19.5, 19.5, Math.PI * 0.45, '← منطقة المحلات والشارع التجاري', 'COMMERCIAL STREET', '#7b3e26');
    buildDirectionSign(19.5, 19.5, -Math.PI * 0.45, 'منطقة التطويرات والظلال · جامع النور →', 'UPGRADES & SHADOWS', '#2d3a68');

    // Grand Overhead District Gateways marking each of the 4 reorganized zones clearly
    const buildDistrictGantry = (
      gx: number,
      gz: number,
      rotY: number,
      spanW: number,
      titleAr: string,
      titleEn: string,
      bgHex: string,
      fgHex: string,
    ) => {
      const g = new THREE.Group();
      g.position.set(gx, 0, gz);
      g.rotation.y = rotY;
      root.add(g);

      const half = spanW * 0.5;
      addBoxPart(g, 0.7, 5.2, 0.7, -half, 2.6, 0, materials.basaltDark);
      addBoxPart(g, 0.7, 5.2, 0.7, half, 2.6, 0, materials.basaltDark);
      addBoxPart(g, spanW + 1.1, 0.75, 0.85, 0, 5.35, 0, materials.limestoneTrim);
      const tex = createSignTexture(titleAr, titleEn, bgHex, fgHex);
      extraTexturesToDispose.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
      extraMaterialsToDispose.push(mat);
      const frontSign = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(Math.max(4.6, spanW - 0.8), 1.18)), mat);
      frontSign.position.set(0, 5.35, 0.46);
      const backSign = frontSign.clone();
      backSign.rotation.y = Math.PI;
      backSign.position.z = -0.46;
      g.add(frontSign, backSign);

      const wpL = new THREE.Vector3(-half, 2.6, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(g.position);
      const wpR = new THREE.Vector3(half, 2.6, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(g.position);
      physics.addCenteredBox(wpL.x, 2.6, wpL.z, 0.85, 5.2, 0.85, 'solid', 'stone');
      physics.addCenteredBox(wpR.x, 2.6, wpR.z, 0.85, 5.2, 0.85, 'solid', 'stone');
    };

    buildDistrictGantry(-22, 14, Math.PI / 2, 10.2, 'منطقة المحلات · الشارع التجاري', 'COMMERCIAL SHOPS STREET', '#3d1f0d', '#fde68a');
    buildDistrictGantry(8.5, 26, Math.PI / 2, 8.2, 'منطقة التطويرات والظلال', 'UPGRADES & SHADOWS ZONE', '#241340', '#d8b4fe');
    buildDistrictGantry(0, -21, 0, 12.6, 'منطقة الزعماء وساحات التحدي', 'BOSSES & ARENAS ZONE', '#3b0d14', '#fecaca');
    buildDistrictGantry(0, 75, 0, 12.6, 'الطريق الملكي · المنطقة العسكرية', 'SOUTH TO MILITARY ZONE', '#0f172a', '#7dd3fc');
  }

  // =========================================================================
  // 3. CENTRAL CITY GATE & ELEVATED SANCTUARY PLATFORM (x = 0, z = -10)
  // =========================================================================
  {
    const gate = new THREE.Group();
    gate.position.set(0, 0, -10);
    root.add(gate);

    const obsidianStoneMat = new THREE.MeshStandardMaterial({
      color: 0x171a22,
      normalMap: materials.basaltDark.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: materials.basaltDark.roughnessMap,
      roughness: 0.76,
      metalness: 0.28,
      envMapIntensity: 1.25,
    });
    const sanctuaryGlowMat = new THREE.MeshStandardMaterial({
      color: 0x4ae8ff,
      emissive: new THREE.Color(0x1da8ff),
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.12,
      toneMapped: false,
    });
    const gateGoldEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xffd57b,
      emissive: new THREE.Color(0xc97b1e),
      emissiveIntensity: 0.85,
      normalMap: materials.brass.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.22,
      metalness: 0.72,
      envMapIntensity: 1.4,
    });
    extraMaterialsToDispose.push(obsidianStoneMat, sanctuaryGlowMat, gateGoldEmissiveMat);

    // Wide unobstructed central roadway: x in [-5.3, +5.3]; side pedestrian arches: x in [±7.4, ±11.4]
    const buildInnerPier = (px: number) => {
      addBoxPart(gate, 2.1, 11.4, 4.4, px, 5.7, 0, obsidianStoneMat);
      addBoxPart(gate, 2.34, 0.55, 4.65, px, 11.4, 0, materials.brass);
      addBoxPart(gate, 2.5, 1.3, 4.85, px, 0.65, 0, materials.basaltDark);
      // Illuminated vertical filigree strips facing the road & plaza
      addBoxPart(gate, 0.14, 9.2, 0.16, px, 5.6, 2.25, gateGoldEmissiveMat);
      addBoxPart(gate, 0.14, 9.2, 0.16, px, 5.6, -2.25, gateGoldEmissiveMat);
      physics.addCenteredBox(px, 5.7, -10, 2.15, 11.4, 4.4, 'solid', 'stone');
    };
    buildInnerPier(-6.35);
    buildInnerPier(6.35);

    // Twin Colossal Outer Fortress Towers (x = ±13.8, z = -10, height ~23m — visible across districts)
    const buildMonumentTower = (tx: number) => {
      // Lower massive plinth & main basalt shaft
      addBoxPart(gate, 4.8, 1.5, 6.4, tx, 0.75, 0, materials.basaltDark);
      addBoxPart(gate, 4.4, 12.2, 5.8, tx, 7.6, 0, obsidianStoneMat);
      // Striped limestone-basalt ablaq upper belt
      addBoxPart(gate, 4.75, 1.8, 6.1, tx, 12.2, 0, materials.ablaq);
      addBoxPart(gate, 4.95, 0.45, 6.3, tx, 13.3, 0, materials.brass);
      // Upper gilded spire tier (y = 13.5..19.2)
      addBoxPart(gate, 3.3, 5.4, 4.2, tx, 16.2, 0, obsidianStoneMat);
      addBoxPart(gate, 3.65, 0.42, 4.55, tx, 18.95, 0, materials.brass);
      // Finial lantern crown & sky beacon (y = 19.2..23.2)
      addBoxPart(gate, 2.1, 2.2, 2.4, tx, 20.1, 0, materials.brass);
      const spireRoof = new THREE.Mesh(
        regGeo(new THREE.ConeGeometry(1.75, 2.8, 8)),
        materials.basaltDark,
      );
      spireRoof.position.set(tx, 22.5, 0);
      spireRoof.rotation.y = Math.PI / 8;
      spireRoof.castShadow = true;
      gate.add(spireRoof);

      const beaconCrystal = new THREE.Mesh(
        regGeo(new THREE.OctahedronGeometry(0.55, 0)),
        sanctuaryGlowMat,
      );
      beaconCrystal.position.set(tx, 24.3, 0);
      gate.add(beaconCrystal);

      // Tall glowing rune seams along front and back of towers for long-range landmark silhouette
      addBoxPart(gate, 0.24, 15.5, 0.22, tx, 10.2, 2.98, sanctuaryGlowMat);
      addBoxPart(gate, 0.24, 15.5, 0.22, tx, 10.2, -2.98, sanctuaryGlowMat);
      addBoxPart(gate, 4.55, 0.22, 5.95, tx, 8.6, 0, gateGoldEmissiveMat);

      physics.addCenteredBox(tx, 7.5, -10, 4.6, 15.0, 6.1, 'solid', 'stone');
    };
    buildMonumentTower(-13.8);
    buildMonumentTower(13.8);

    // Grand Central Arch & Side Arches (bridge deck spans y = 8.9..11.4, leaving road clear)
    addBoxPart(gate, 32.4, 2.4, 5.8, 0, 10.15, 0, obsidianStoneMat);
    addBoxPart(gate, 32.8, 0.42, 6.1, 0, 8.95, 0, materials.brass);

    const centralArchShape = new THREE.Shape();
    centralArchShape.absarc(0, 0, 5.3, 0, Math.PI, false);
    centralArchShape.absarc(0, 0, 4.4, Math.PI, 0, true);
    const centralArchGeo = regGeo(
      new THREE.ExtrudeGeometry(centralArchShape, { depth: 4.8, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }),
    );
    centralArchGeo.translate(0, 4.75, -2.4);
    const centralArchMesh = new THREE.Mesh(centralArchGeo, materials.brass);
    centralArchMesh.castShadow = true;
    gate.add(centralArchMesh);

    const sideArchShape = new THREE.Shape();
    sideArchShape.absarc(0, 0, 2.1, 0, Math.PI, false);
    sideArchShape.absarc(0, 0, 1.55, Math.PI, 0, true);
    const sideArchGeo = regGeo(
      new THREE.ExtrudeGeometry(sideArchShape, { depth: 4.4, bevelEnabled: false }),
    );
    sideArchGeo.translate(0, 5.8, -2.2);
    for (const sx of [-9.5, 9.5]) {
      const sArch = new THREE.Mesh(sideArchGeo, materials.limestoneTrim);
      sArch.position.x = sx;
      sArch.castShadow = true;
      gate.add(sArch);
    }

    // Illuminated Dual-Faced Central Gate Plaque
    const gateSignTex = createSignTexture('بوابة باب السلام المركزية', 'KIRO CITY · CENTRAL GATE', '#13161f', '#ffd889');
    extraTexturesToDispose.push(gateSignTex);
    const gateSignMat = new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.45 });
    extraMaterialsToDispose.push(gateSignMat);
    const plaque = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(7.0, 1.85)), gateSignMat);
    plaque.position.set(0, 10.15, 2.94);
    gate.add(plaque);
    const plaqueBack = plaque.clone();
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.z = -2.94;
    gate.add(plaqueBack);

    // Warm golden gateway lanterns hanging beneath arches
    addMatrix(lanternTransforms, 0, 8.2, -10, 0, 1.35);
    addMatrix(lanternTransforms, -8.9, 7.1, -10, 0, 1.1);
    addMatrix(lanternTransforms, 8.9, 7.1, -10, 0, 1.1);

    // -----------------------------------------------------------------------
    // ELEVATED SECRET DARK-STONE HEALING SANCTUARY PLATFORM (top y = 12.2m)
    // -----------------------------------------------------------------------
    addBoxPart(gate, 23.0, 0.85, 8.6, 0, 11.775, 0, obsidianStoneMat, true, true);
    addBoxPart(gate, 23.4, 0.24, 9.0, 0, 11.4, 0, materials.brass);
    physics.addCenteredBox(0, 11.75, -10, 23.0, 0.9, 8.6, 'platform', 'stone');

    // Ornate glowing sanctuary healing circle embedded into the stone floor at y = 12.22
    const outerSigilGeo = regGeo(new THREE.RingGeometry(2.65, 2.92, 48));
    outerSigilGeo.rotateX(-Math.PI / 2);
    const outerSigil = new THREE.Mesh(outerSigilGeo, sanctuaryGlowMat);
    outerSigil.position.set(0, 12.22, 0);
    gate.add(outerSigil);

    const innerSigilGeo = regGeo(new THREE.RingGeometry(1.45, 1.64, 32));
    innerSigilGeo.rotateX(-Math.PI / 2);
    const innerSigil = new THREE.Mesh(innerSigilGeo, gateGoldEmissiveMat);
    innerSigil.position.set(0, 12.225, 0);
    gate.add(innerSigil);

    const sanctuaryCoreDiscGeo = regGeo(new THREE.CircleGeometry(1.38, 32));
    sanctuaryCoreDiscGeo.rotateX(-Math.PI / 2);
    const sanctuaryCoreDisc = new THREE.Mesh(sanctuaryCoreDiscGeo, materials.basaltDark);
    sanctuaryCoreDisc.position.set(0, 12.215, 0);
    gate.add(sanctuaryCoreDisc);

    // Safe perimeter stone parapets & 4 corner dark monoliths with glowing crystals
    addBoxPart(gate, 22.0, 0.95, 0.45, 0, 12.68, 4.05, obsidianStoneMat);
    addBoxPart(gate, 22.0, 0.95, 0.45, 0, 12.68, -4.05, obsidianStoneMat);
    addBoxPart(gate, 22.2, 0.16, 0.55, 0, 13.18, 4.05, materials.brass);
    addBoxPart(gate, 22.2, 0.16, 0.55, 0, 13.18, -4.05, materials.brass);
    physics.addCenteredBox(0, 12.75, -10 + 4.05, 22.0, 1.1, 0.5, 'solid', 'stone');
    physics.addCenteredBox(0, 12.75, -10 - 4.05, 22.0, 1.1, 0.5, 'solid', 'stone');

    for (const [mx, mz] of [[-9.6, -3.5], [9.6, -3.5], [-9.6, 3.5], [9.6, 3.5]]) {
      addBoxPart(gate, 0.72, 2.7, 0.72, mx, 13.55, mz, obsidianStoneMat);
      addBoxPart(gate, 0.84, 0.22, 0.84, mx, 14.9, mz, materials.brass);
      const orb = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.24, 0)), sanctuaryGlowMat);
      orb.position.set(mx, 15.35, mz);
      gate.add(orb);
    }

    const sanctuaryLight = new THREE.PointLight(0x3ad7ff, 1.4, 18, 1.6);
    sanctuaryLight.position.set(0, 14.8, 0);
    gate.add(sanctuaryLight);
  }

  // =========================================================================
  // 4. AL-NOOR GRAND COURTYARD MOSQUE & MINARET (cx = 39, cz = 10, 24×24m)
  // =========================================================================
  {
    const mGroup = new THREE.Group();
    mGroup.position.set(39, 0, 10);
    root.add(mGroup);

    addWalkableSlab(39, 10, 24, 24, 0.25, materials.travertine);

    // West perimeter walls leaving 6m wide portal centered at z=10
    addBoxPart(mGroup, 1.2, 4.8, 8.5, -11.4, 2.4, -7.75, materials.ablaq);
    addBoxPart(mGroup, 1.2, 4.8, 8.5, -11.4, 2.4, 7.75, materials.ablaq);
    addBoxPart(mGroup, 1.6, 2.0, 7.2, -11.4, 5.6, 0, materials.limestoneTrim);
    physics.addCenteredBox(39 - 11.4, 2.4, 10 - 7.75, 1.2, 4.8, 8.5, 'solid', 'stone');
    physics.addCenteredBox(39 - 11.4, 2.4, 10 + 7.75, 1.2, 4.8, 8.5, 'solid', 'stone');

    // North & South courtyard walls
    addBoxPart(mGroup, 24, 4.8, 1.2, 0, 2.4, -11.4, materials.ablaq);
    addBoxPart(mGroup, 24, 4.8, 1.2, 0, 2.4, 11.4, materials.ablaq);
    physics.addCenteredBox(39, 2.4, 10 - 11.4, 24, 4.8, 1.2, 'solid', 'stone');
    physics.addCenteredBox(39, 2.4, 10 + 11.4, 24, 4.8, 1.2, 'solid', 'stone');

    // Prayer Hall Sanctuary on East side
    addBoxPart(mGroup, 8.5, 8.6, 22, 7.2, 4.3, 0, materials.aleppoStone);
    addBoxPart(mGroup, 9.1, 0.55, 22.6, 7.2, 8.85, 0, materials.limestoneTrim);
    physics.addCenteredBox(39 + 7.2, 4.3, 10, 8.5, 8.6, 22, 'solid', 'stone');

    // Arcade columns
    for (let cz = -7.5; cz <= 7.5; cz += 5) {
      const col = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.34, 0.4, 5.4, 12)), materials.limestoneTrim);
      col.position.set(1.2, 2.7, cz);
      col.castShadow = true;
      mGroup.add(col);
      physics.addCenteredBox(39 + 1.2, 2.7, 10 + cz, 0.85, 5.4, 0.85, 'solid', 'stone');
    }
    addBoxPart(mGroup, 2.4, 2.2, 20, 1.4, 6.4, 0, materials.ablaq);

    // Copper-patina Dome
    const drum = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(3.8, 4.0, 2.4, 16)), materials.limestoneTrim);
    drum.position.set(7.2, 9.8, 0);
    drum.castShadow = true;
    mGroup.add(drum);

    const dome = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(3.9, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      materials.copperPatina,
    );
    dome.position.set(7.2, 10.9, 0);
    dome.castShadow = true;
    mGroup.add(dome);

    const spire = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.06, 0.14, 1.8, 8)), materials.brass);
    spire.position.set(7.2, 15.6, 0);
    mGroup.add(spire);

    // Octagonal Minaret
    const minBase = new THREE.Mesh(regGeo(new THREE.BoxGeometry(3.2, 8, 3.2)), materials.ablaq);
    minBase.position.set(9.5, 4.0, -9.5);
    minBase.castShadow = true;
    mGroup.add(minBase);

    const minShaft = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.3, 1.55, 11.5, 8)), materials.aleppoStone);
    minShaft.position.set(9.5, 13.7, -9.5);
    minShaft.castShadow = true;
    mGroup.add(minShaft);

    const balcony = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(2.0, 1.45, 0.95, 8)), materials.limestoneTrim);
    balcony.position.set(9.5, 19.2, -9.5);
    balcony.castShadow = true;
    mGroup.add(balcony);

    const minTop = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.95, 1.05, 3.6, 8)), materials.ablaq);
    minTop.position.set(9.5, 21.4, -9.5);
    minTop.castShadow = true;
    mGroup.add(minTop);

    const minCap = new THREE.Mesh(regGeo(new THREE.ConeGeometry(1.1, 2.4, 8)), materials.copperPatina);
    minCap.position.set(9.5, 24.4, -9.5);
    minCap.castShadow = true;
    mGroup.add(minCap);

    // Courtyard ablution fountain
    const abRim = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.75, 1.95, 0.55, 8)), materials.limestoneTrim);
    abRim.position.set(-4.8, 0.45, 0);
    abRim.castShadow = true;
    mGroup.add(abRim);
    const abWater = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.45, 1.45, 0.5, 8)), materials.water);
    abWater.position.set(-4.8, 0.48, 0);
    mGroup.add(abWater);
    physics.addCenteredBox(39 - 4.8, 0.6, 10, 3.6, 1.3, 3.6, 'solid', 'stone');
  }

  // =========================================================================
  // 5. COLORFUL OLD DAMASCUS HERITAGE HOUSES (South: z = 44..62)
  // =========================================================================
  const buildSyrianHouse = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    floors: number,
    wallMat: THREE.Material,
    upperMat: THREE.Material,
    accentMat: THREE.Material,
    doorSide: 'N' | 'S' | 'E' | 'W',
  ) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(cx, 0, cz);
    root.add(hGroup);

    const groundH = 3.6;
    const upperH = floors > 1 ? (floors - 1) * 3.1 : 0;
    const totalH = groundH + upperH;

    addBoxPart(hGroup, w + 0.22, 0.4, d + 0.22, 0, 0.2, 0, materials.basaltDark);
    addBoxPart(hGroup, w, groundH, d, 0, groundH * 0.5, 0, wallMat);

    if (upperH > 0) {
      addBoxPart(hGroup, w - 0.1, upperH, d - 0.1, 0, groundH + upperH * 0.5, 0, upperMat);
      addBoxPart(hGroup, w + 0.3, 0.26, d + 0.3, 0, groundH, 0, accentMat);

      const bayW = Math.min(3.1, w * 0.42);
      const bayD = 0.8;
      let bx = 0, bz = 0, bw = bayW, bd = bayD;
      if (doorSide === 'N') bz = -d * 0.5 - bayD * 0.45;
      else if (doorSide === 'S') bz = d * 0.5 + bayD * 0.45;
      else if (doorSide === 'E') { bx = w * 0.5 + bayD * 0.45; bw = bayD; bd = bayW; }
      else { bx = -w * 0.5 - bayD * 0.45; bw = bayD; bd = bayW; }

      addBoxPart(hGroup, bw, 1.95, bd, bx, groundH + 1.4, bz, materials.mashrabiya);
      addBoxPart(hGroup, bw + 0.16, 0.16, bd + 0.16, bx, groundH + 2.42, bz, materials.woodDark);
      addBoxPart(hGroup, bw + 0.14, 0.16, bd + 0.14, bx, groundH + 0.35, bz, materials.woodDark);
    }

    addBoxPart(hGroup, w + 0.2, 0.28, d + 0.2, 0, totalH + 0.14, 0, materials.limestoneTrim);
    addBoxPart(hGroup, w - 0.5, 0.48, 0.24, 0, totalH + 0.5, d * 0.5 - 0.14, accentMat);
    addBoxPart(hGroup, w - 0.5, 0.48, 0.24, 0, totalH + 0.5, -d * 0.5 + 0.14, accentMat);

    const doorW = 1.6;
    const doorH = 2.55;
    let dx = 0, dz = 0, rotY = 0;
    if (doorSide === 'N') { dz = -d * 0.5 - 0.06; rotY = Math.PI; }
    else if (doorSide === 'S') { dz = d * 0.5 + 0.06; rotY = 0; }
    else if (doorSide === 'E') { dx = w * 0.5 + 0.06; rotY = Math.PI / 2; }
    else { dx = -w * 0.5 - 0.06; rotY = -Math.PI / 2; }

    const doorFrame = new THREE.Group();
    doorFrame.position.set(dx, 0, dz);
    doorFrame.rotation.y = rotY;
    addBoxPart(doorFrame, doorW + 0.32, doorH + 0.24, 0.16, 0, doorH * 0.5, 0, materials.limestoneTrim);
    addBoxPart(doorFrame, doorW, doorH, 0.18, 0, doorH * 0.5, 0.03, materials.woodDark);
    hGroup.add(doorFrame);

    physics.addCenteredBox(cx, totalH * 0.5, cz, w, totalH, d, 'solid', 'stone');
  };

  const oldHouses: Array<[number, number, number, number, number, 'N' | 'S' | 'E' | 'W', number]> = [
    [-17, 59.0, 12.5, 11, 2, 'N', 0],
    [17, 59.0, 12.5, 11, 2, 'N', 1],
    [-36.5, 59.0, 12.5, 11, 3, 'N', 2],
    [36.5, 59.0, 12.5, 11, 2, 'N', 3],
    [-56, 59.0, 12.5, 11, 2, 'N', 4],
    [-75, 59.0, 12.5, 11, 2, 'E', 5],
  ];

  const colorfulUppers = [
    materials.plasterWarm,
    materials.plasterTerracotta,
    materials.plasterMutedBlue,
    materials.plasterOchre,
    materials.plasterOlive,
    materials.plasterSage,
  ];
  const colorfulAccents = [
    materials.accentTurquoise,
    materials.accentCoral,
    materials.limestoneTrim,
    materials.plasterOlive,
    materials.plasterTerracotta,
    materials.accentTurquoise,
  ];

  for (const [hx, hz, hw, hd, floors, dir, idx] of oldHouses) {
    const baseMat = idx % 2 === 1 ? materials.aleppoStone : materials.ablaq;
    buildSyrianHouse(
      hx,
      hz,
      hw,
      hd,
      floors,
      baseMat,
      colorfulUppers[idx % colorfulUppers.length],
      colorfulAccents[idx % colorfulAccents.length],
      dir,
    );
  }

  // Traditional Qantara Flying Stone Arch spanning widened central South Spine
  addBoxPart(root, 13.6, 1.7, 2.1, 0, 5.5, 59.0, materials.ablaq);
  addBoxPart(root, 13.9, 0.34, 2.4, 0, 6.5, 59.0, materials.limestoneTrim);
  addMatrix(lanternTransforms, 0, 4.65, 59.0, 0, 1);

  for (const lz of [54, 65]) {
    addMatrix(streetLampTransforms, -7.2, 0, lz, 0, 1);
    addMatrix(streetLampTransforms, 7.2, 0, lz, Math.PI, 1);
  }
  addMatrix(oliveTreeTransforms, -26.8, 0, 59.0, 0.4, 0.95);
  addMatrix(oliveTreeTransforms, 26.8, 0, 59.0, 1.2, 1.0);
  physics.addCenteredBox(-26.8, 1.4, 59.0, 1.0, 2.8, 1.0, 'solid', 'wood');
  physics.addCenteredBox(26.8, 1.4, 59.0, 1.0, 2.8, 1.0, 'solid', 'wood');
  addMatrix(flowerPotTransforms, -8.5, 0, 53.0, 0.2, 1.0);
  addMatrix(flowerPotTransforms, 8.5, 0, 53.0, 1.1, 1.0);

  // =========================================================================
  // 6. COVERED SOUQ AL-HARIR & KHAN AL-GOMROK (West: x = -76..-22, z = 2..26)
  // =========================================================================
  {
    const souq = new THREE.Group();
    root.add(souq);

    for (const sx of [-44.5, -35.0, -25.5]) {
      addBoxPart(souq, 7.8, 5.4, 5.0, sx, 2.7, 4.2, materials.aleppoStone);
      addBoxPart(souq, 7.8, 5.4, 5.0, sx, 2.7, 23.5, materials.plasterOchre);
      physics.addCenteredBox(sx, 2.7, 4.2, 7.8, 5.4, 5.0, 'solid', 'stone');
      physics.addCenteredBox(sx, 2.7, 23.5, 7.8, 5.4, 5.0, 'solid', 'stone');

      addBoxPart(souq, 5.4, 2.6, 0.24, sx, 1.3, 6.8, materials.woodDark);
      addBoxPart(souq, 5.4, 2.6, 0.24, sx, 1.3, 20.9, materials.woodDark);

      const awningMat = Math.abs(sx + 35) < 1 ? materials.fabricAwningTeal : materials.fabricAwningWarm;
      const awN = new THREE.Mesh(regGeo(new THREE.BoxGeometry(5.8, 0.08, 1.55)), awningMat);
      awN.position.set(sx, 2.95, 7.55);
      awN.rotation.x = 0.28;
      awN.castShadow = true;
      souq.add(awN);

      const awS = new THREE.Mesh(regGeo(new THREE.BoxGeometry(5.8, 0.08, 1.55)), awningMat);
      awS.position.set(sx, 2.95, 20.15);
      awS.rotation.x = -0.28;
      awS.castShadow = true;
      souq.add(awS);

      addBoxPart(souq, 1.5, 0.72, 0.85, sx - 1.4, 0.36, 7.75, materials.woodDark);
      addBoxPart(souq, 1.5, 0.72, 0.85, sx + 1.4, 0.36, 19.95, materials.woodDark);
      physics.addCenteredBox(sx - 1.4, 0.38, 7.75, 1.6, 0.85, 0.95, 'solid', 'wood');
      physics.addCenteredBox(sx + 1.4, 0.38, 19.95, 1.6, 0.85, 0.95, 'solid', 'wood');

      addMatrix(lanternTransforms, sx, 5.2, 14, 0, 1);
    }

    for (let rx = -47; rx <= -24; rx += 7.5) {
      const ribShape = new THREE.Shape();
      ribShape.absarc(0, 0, 7.6, 0, Math.PI, false);
      ribShape.absarc(0, 0, 6.7, Math.PI, 0, true);
      const ribGeo = regGeo(new THREE.ExtrudeGeometry(ribShape, { depth: 3.4, bevelEnabled: false }));
      ribGeo.rotateY(Math.PI / 2);
      const rib = new THREE.Mesh(ribGeo, materials.ablaq);
      rib.position.set(rx - 1.7, 4.9, 14);
      rib.castShadow = true;
      rib.receiveShadow = true;
      souq.add(rib);
    }

    const souqSignTex = createSignTexture('سوق الحرير القديم', 'SOUQ AL-HARIR', '#2b1b12', '#f7cf7c');
    extraTexturesToDispose.push(souqSignTex);
    const souqSignMat = new THREE.MeshStandardMaterial({ map: souqSignTex, roughness: 0.55 });
    extraMaterialsToDispose.push(souqSignMat);
    const souqSign = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(4.2, 1.25)), souqSignMat);
    souqSign.rotation.y = Math.PI / 2;
    souqSign.position.set(-22.8, 6.0, 14);
    souq.add(souqSign);

    souqOpenTex = createSignTexture('سوق الحرير · مفتوح الآن', 'OPEN BAZAAR', '#0f3d26', '#bbf7d0');
    souqClosedTex = createSignTexture('سوق الحرير · مغلق', 'CLOSED BAZAAR', '#331218', '#fecaca');
    extraTexturesToDispose.push(souqOpenTex, souqClosedTex);
    souqStatusMat = new THREE.MeshStandardMaterial({
      map: souqOpenTex,
      emissive: new THREE.Color(0x166534),
      emissiveMap: souqOpenTex,
      emissiveIntensity: 0.5,
      roughness: 0.4,
    });
    extraMaterialsToDispose.push(souqStatusMat);
    const souqStatusPlaque = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(2.5, 0.72)), souqStatusMat);
    souqStatusPlaque.userData.noStaticBatch = true;
    souqStatusPlaque.rotation.y = Math.PI / 2;
    souqStatusPlaque.position.set(-22.8, 4.78, 14);
    souq.add(souqStatusPlaque);

    for (const lx of [-33, -44]) {
      const sLight = new THREE.PointLight(0xffca7a, 1.35, 19, 1.6);
      sLight.position.set(lx, 4.35, 14);
      root.add(sLight);
      souqLights.push(sLight);
    }

    // Western Bazaar Entrance Pavilion at end of Commercial Street (x = -82.5, z = 14)
    addBoxPart(souq, 1.8, 6.4, 2.0, -82.5, 3.2, 8.2, materials.ablaq);
    addBoxPart(souq, 1.8, 6.4, 2.0, -82.5, 3.2, 19.8, materials.ablaq);
    addBoxPart(souq, 2.0, 1.8, 13.8, -82.5, 6.4, 14, materials.plasterMutedBlue);
    physics.addCenteredBox(-82.5, 3.2, 8.2, 1.9, 6.4, 2.1, 'solid', 'stone');
    physics.addCenteredBox(-82.5, 3.2, 19.8, 1.9, 6.4, 2.1, 'solid', 'stone');
    // Moved olive tree & planter off Commercial St pavement onto plaza curb corners
    addMatrix(oliveTreeTransforms, -48.5, 0.02, 20.2, 0.5, 1.0);
    addMatrix(flowerPotTransforms, -48.5, 0.02, 7.6, 0.2, 1.0);
    physics.addCenteredBox(-48.5, 1.4, 20.2, 1.0, 2.8, 1.0, 'solid', 'wood');
  }

  // =========================================================================
  // 7. HAMA RIVERFRONT, BRIDGES & TWIN NORIA WATERWHEELS (x = 56..68)
  // =========================================================================
  {
    const riverGroup = new THREE.Group();
    root.add(riverGroup);

    const riverGeo = regGeo(new THREE.PlaneGeometry(12, 146));
    riverGeo.rotateX(-Math.PI / 2);
    const riverMesh = new THREE.Mesh(riverGeo, materials.water);
    riverMesh.position.set(62, -0.35, -5);
    riverMesh.receiveShadow = true;
    riverGroup.add(riverMesh);

    waterSpots.push(new THREE.Vector3(62, 0, 6));
    waterSpots.push(new THREE.Vector3(62, 0, -10));
    waterSpots.push(new THREE.Vector3(62, 0, 26));
    waterSpots.push(new THREE.Vector3(62, 0, -28));

    // Parapets with bridge openings at z = -28 and z = 26
    const wallSegments: Array<[number, number]> = [
      [-74, -32.2],
      [-23.8, 21.8],
      [30.2, 64],
    ];
    for (const [zStart, zEnd] of wallSegments) {
      const len = zEnd - zStart;
      const cz = (zStart + zEnd) * 0.5;
      addBoxPart(riverGroup, 0.7, 0.8, len, 56.1, 0.4, cz, materials.aleppoStone);
      addBoxPart(riverGroup, 0.7, 0.8, len, 67.9, 0.4, cz, materials.aleppoStone);
      physics.addCenteredBox(56.1, 0.8, cz, 0.8, 1.8, len, 'solid', 'stone');
      physics.addCenteredBox(67.9, 0.8, cz, 0.8, 1.8, len, 'solid', 'stone');
    }

    const buildArchedBridge = (bz: number) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(62, 0, bz);
      riverGroup.add(bGroup);

      // Center deck (x: 59..65), ramps (54..59 rising & 65..70 descending)
      addBoxPart(bGroup, 6.2, 0.42, 7.2, 0, 1.05, 0, materials.travertine);
      addBoxPart(bGroup, 6.4, 0.9, 0.42, 0, 1.62, -3.4, materials.aleppoStone);
      addBoxPart(bGroup, 6.4, 0.9, 0.42, 0, 1.62, 3.4, materials.aleppoStone);

      const rampGeo = regGeo(new THREE.BoxGeometry(5.3, 0.42, 7.2));
      const leftRamp = new THREE.Mesh(rampGeo, materials.travertine);
      leftRamp.position.set(-5.4, 0.62, 0);
      leftRamp.rotation.z = 0.21;
      leftRamp.receiveShadow = true;
      leftRamp.castShadow = false;
      bGroup.add(leftRamp);

      const rightRamp = new THREE.Mesh(rampGeo, materials.travertine);
      rightRamp.position.set(5.4, 0.62, 0);
      rightRamp.rotation.z = -0.21;
      rightRamp.receiveShadow = true;
      rightRamp.castShadow = false;
      bGroup.add(rightRamp);

      addBoxPart(bGroup, 1.8, 2.0, 7.8, -3.8, -0.2, 0, materials.ablaq);
      addBoxPart(bGroup, 1.8, 2.0, 7.8, 3.8, -0.2, 0, materials.ablaq);

      physics.addRamp({ minX: 54, maxX: 59, minZ: bz - 3.4, maxZ: bz + 3.4, startY: 0.14, endY: 1.26, axis: 'x', surface: 'stone' });
      physics.addCenteredBox(62, 0.63, bz, 6.2, 1.26, 6.8, 'platform', 'stone');
      physics.addRamp({ minX: 65, maxX: 70, minZ: bz - 3.4, maxZ: bz + 3.4, startY: 1.26, endY: 0.14, axis: 'x', surface: 'stone' });

      physics.addCenteredBox(62, 1.65, bz - 3.6, 15.6, 1.4, 0.45, 'solid', 'stone');
      physics.addCenteredBox(62, 1.65, bz + 3.6, 15.6, 1.4, 0.45, 'solid', 'stone');
    };

    buildArchedBridge(-28);
    buildArchedBridge(26);

    // Twin Rotating Hama Noria Waterwheels
    const buildNoriaWheel = (nx: number, nz: number, radius: number, speed: number) => {
      const nGroup = new THREE.Group();
      nGroup.position.set(nx, 0, nz);
      riverGroup.add(nGroup);

      addBoxPart(nGroup, 1.8, 9.2, 2.0, 0, 4.2, -1.9, materials.aleppoStone);
      addBoxPart(nGroup, 1.8, 9.2, 2.0, 0, 4.2, 1.9, materials.aleppoStone);
      addBoxPart(nGroup, 1.5, 1.2, 11.5, 0, radius + 4.7, 0, materials.aleppoStone);

      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(0, radius + 0.1, 0);
      nGroup.add(wheelPivot);

      const axle = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.4, 0.4, 4.4, 12)), materials.woodDark);
      axle.rotation.x = Math.PI / 2;
      axle.castShadow = true;
      wheelPivot.add(axle);

      const rimGeo = regGeo(new THREE.TorusGeometry(radius, 0.18, 10, 28));
      const rimFront = new THREE.Mesh(rimGeo, materials.woodDark);
      rimFront.position.z = 0.58;
      rimFront.castShadow = true;
      const rimBack = new THREE.Mesh(rimGeo, materials.woodDark);
      rimBack.position.z = -0.58;
      rimBack.castShadow = true;
      wheelPivot.add(rimFront, rimBack);

      const spokeCount = 14;
      const spokeGeo = regGeo(new THREE.BoxGeometry(0.16, radius * 2, 0.12));
      const paddleGeo = regGeo(new THREE.BoxGeometry(0.42, 0.58, 1.3));
      for (let i = 0; i < spokeCount; i++) {
        const angle = (i / spokeCount) * Math.PI * 2;
        if (i < spokeCount / 2) {
          const s1 = new THREE.Mesh(spokeGeo, materials.woodDark);
          s1.rotation.z = angle;
          s1.position.z = 0.5;
          s1.castShadow = true;
          const s2 = new THREE.Mesh(spokeGeo, materials.woodDark);
          s2.rotation.z = angle;
          s2.position.z = -0.5;
          wheelPivot.add(s1, s2);
        }
        const paddle = new THREE.Mesh(paddleGeo, materials.woodDark);
        paddle.position.set(Math.cos(angle) * (radius + 0.14), Math.sin(angle) * (radius + 0.14), 0);
        paddle.rotation.z = angle;
        paddle.castShadow = true;
        wheelPivot.add(paddle);
      }

      batchStaticGroupMeshes(wheelPivot, {
        cellSize: 64,
        trackGeo: regGeo,
        disableSmallShadows: true,
        freezeMatrices: false,
      });
      wheelPivot.userData.noStaticBatch = true;

      animated.push({
        update: (_elapsed, delta, playerX, playerZ) => {
          if (playerX !== undefined && playerZ !== undefined) {
            const dx = playerX - nx;
            const dz = playerZ - nz;
            if (dx * dx + dz * dz > 90 * 90) return;
          }
          wheelPivot.rotation.z += speed * delta;
        },
      });
    };

    buildNoriaWheel(65, 4, 4.3, 0.44);
    buildNoriaWheel(59, -10, 3.8, -0.5);

    // East Bank Hama Riverfront Park (stops at z<=16 to keep z=32..66 open for Master House Estate;
    // skips gz <= -38 to keep North-East park open for ASTRAL TITAN Esplanade)
    for (let gz = -60; gz <= 16; gz += 18) {
      if (gz <= -38) continue;
      addMatrix(cypressTreeTransforms, 75, 0, gz, gz * 0.3, 1.0);
      addMatrix(oliveTreeTransforms, 83, 0, gz + 7, gz * 0.6, 1.0);
      addMatrix(streetLampTransforms, 72.5, 0, gz + 4, Math.PI, 1);
      addMatrix(flowerPotTransforms, 72.5, 0, gz - 3, gz, 0.95);
      physics.addCenteredBox(75, 1.8, gz, 1.0, 3.6, 1.0, 'solid', 'wood');
      physics.addCenteredBox(83, 1.5, gz + 7, 1.0, 3.0, 1.0, 'solid', 'wood');
    }
    // Paved travertine connecting walkway from North Hama Bridge (z=-28) to ASTRAL TITAN Esplanade
    addWalkableSlab(74, -31.5, 7, 7, 0.14, materials.travertine);
    addWalkableSlab(79.5, -39, 10, 17, 0.14, materials.travertine);

    // Riverside Stone Tea Terrace Pavilion at (79, 0, 8)
    addWalkableSlab(79, 8, 9.5, 11, 0.25, materials.travertine);
    for (const [px, pz] of [[-4, -4.5], [4, -4.5], [-4, 4.5], [4, 4.5]]) {
      addBoxPart(riverGroup, 0.58, 3.6, 0.58, 79 + px, 1.8, 8 + pz, materials.ablaq);
      physics.addCenteredBox(79 + px, 1.8, 8 + pz, 0.68, 3.6, 0.68, 'solid', 'stone');
    }
    addBoxPart(riverGroup, 9.2, 0.32, 10.6, 79, 3.75, 8, materials.accentTurquoise);
    addMatrix(benchTransforms, 79, 0.25, 5, 0, 1);
    addMatrix(benchTransforms, 79, 0.25, 11, Math.PI, 1);
    physics.addCenteredBox(79, 0.7, 5, 2.2, 1.0, 0.85, 'solid', 'wood');
    physics.addCenteredBox(79, 0.7, 11, 2.2, 1.0, 0.85, 'solid', 'wood');
  }

  // =========================================================================
  // 8. ALEPPO CITADEL HEIGHTS & WALKABLE RAMP (x = -76..-34, z = -64..-36)
  // =========================================================================
  {
    const cit = new THREE.Group();
    root.add(cit);

    const platY = 3.8;
    addBoxPart(cit, 28, platY, 28, -62, platY * 0.5, -50, materials.aleppoStone);
    addBoxPart(cit, 28.5, 0.32, 28.5, -62, platY + 0.16, -50, materials.travertine, false, true);
    physics.addCenteredBox(-62, platY * 0.5, -50, 28, platY, 28, 'platform', 'stone');

    // Outer retaining walls leaving ramp portal open on East face (x=-48, z=-55..-45)
    physics.addCenteredBox(-76.2, 3.6, -50, 1.2, 7.2, 28, 'solid', 'stone');
    physics.addCenteredBox(-62, 3.6, -64.2, 28, 7.2, 1.2, 'solid', 'stone');
    physics.addCenteredBox(-62, 3.6, -35.8, 28, 7.2, 1.2, 'solid', 'stone');
    physics.addCenteredBox(-48, 3.6, -59.5, 1.4, 7.2, 9, 'solid', 'stone');
    physics.addCenteredBox(-48, 3.6, -40.5, 1.4, 7.2, 9, 'solid', 'stone');

    const corners: Array<[number, number]> = [
      [-75, -63], [-75, -37], [-49, -63], [-49, -37],
    ];
    for (const [cx, cz] of corners) {
      addBoxPart(cit, 4.2, 8.2, 4.2, cx, 4.1, cz, materials.aleppoStone);
      addBoxPart(cit, 4.6, 0.5, 4.6, cx, 8.45, cz, materials.limestoneTrim);
      physics.addCenteredBox(cx, 4.1, cz, 4.2, 8.2, 4.2, 'solid', 'stone');
    }

    addBoxPart(cit, 1.0, 1.2, 24, -75.4, platY + 0.75, -50, materials.aleppoStone);
    addBoxPart(cit, 24, 1.2, 1.0, -62, platY + 0.75, -63.4, materials.aleppoStone);
    addBoxPart(cit, 24, 1.2, 1.0, -62, platY + 0.75, -36.6, materials.aleppoStone);

    // Citadel Gatehouse
    addBoxPart(cit, 3.2, 6.8, 4.0, -48, platY + 3.4, -56.5, materials.ablaq);
    addBoxPart(cit, 3.2, 6.8, 4.0, -48, platY + 3.4, -43.5, materials.ablaq);
    addBoxPart(cit, 3.4, 2.4, 13, -48, platY + 6.4, -50, materials.aleppoStone);
    physics.addCenteredBox(-48, platY + 3.4, -56.5, 3.2, 6.8, 4.0, 'solid', 'stone');
    physics.addCenteredBox(-48, platY + 3.4, -43.5, 3.2, 6.8, 4.0, 'solid', 'stone');

    // Walkable Stone Ramp rising from x = -34 (y = 0.14) to x = -48 (y = 3.95)
    const rampLen = 14.5;
    const rampAngle = Math.atan2(platY + 0.18, 14);
    const rampMesh = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(rampLen, 0.55, 9.0)),
      materials.aleppoStone,
    );
    rampMesh.position.set(-41, (platY + 0.2) * 0.5, -50);
    rampMesh.rotation.z = -rampAngle;
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    cit.add(rampMesh);

    for (const rz of [-54.8, -45.2]) {
      const rail = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(rampLen, 1.05, 0.58)),
        materials.limestoneTrim,
      );
      rail.position.set(-41, (platY + 0.2) * 0.5 + 0.6, rz);
      rail.rotation.z = -rampAngle;
      rail.castShadow = true;
      cit.add(rail);
      physics.addCenteredBox(-41, 2.8, rz, 14.2, 5.6, 0.7, 'solid', 'stone');
    }

    physics.addRamp({
      minX: -48.3,
      maxX: -34,
      minZ: -54.5,
      maxZ: -45.5,
      startY: platY + 0.3,
      endY: 0.14,
      axis: 'x',
      surface: 'stone',
    });

    // Citadel Pavilion on plateau
    addBoxPart(cit, 8.5, 4.8, 9.5, -69, platY + 2.4, -50, materials.ablaq);
    addBoxPart(cit, 9.0, 0.45, 10.0, -69, platY + 5.0, -50, materials.limestoneTrim);
    physics.addCenteredBox(-69, platY + 2.4, -50, 8.5, 4.8, 9.5, 'solid', 'stone');
  }

  // =========================================================================
  // 9. MODERN BOULEVARD & AL-JALAA SQUARE (North: z = -72..-16)
  // =========================================================================
  const buildModernSyrianBuilding = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    floors: number,
    bodyMat: THREE.Material,
    accentMat: THREE.Material,
    signArabic?: string,
    signLatin?: string,
    facing: 'S' | 'W' | 'E' = 'S',
  ) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(cx, 0, cz);
    root.add(bGroup);

    const podiumH = 4.0;
    const upperH = floors * 3.1;
    const totalH = podiumH + upperH;

    addBoxPart(bGroup, w - 0.45, podiumH, d - 0.45, 0, podiumH * 0.5, 0, materials.modernGlass);
    addBoxPart(bGroup, w + 0.25, 0.4, d + 0.25, 0, podiumH, 0, accentMat);
    for (const sx of [-w * 0.5 + 0.3, w * 0.5 - 0.3]) {
      for (const sz of [-d * 0.5 + 0.3, d * 0.5 - 0.3]) {
        addBoxPart(bGroup, 0.65, podiumH, 0.65, sx, podiumH * 0.5, sz, materials.basaltDark);
      }
    }

    addBoxPart(bGroup, w - 0.3, upperH, d - 0.3, 0, podiumH + upperH * 0.5, 0, materials.modernGlass);
    const finCount = Math.max(3, Math.floor(w / 3.8));
    for (let i = 0; i < finCount; i++) {
      const fx = -w * 0.45 + (i / (finCount - 1)) * (w * 0.9);
      addBoxPart(bGroup, 0.85, upperH, d + 0.14, fx, podiumH + upperH * 0.5, 0, bodyMat);
    }

    for (let f = 1; f < floors; f++) {
      const fy = podiumH + f * 3.1;
      addBoxPart(bGroup, w + 0.22, 0.24, d + 0.22, 0, fy, 0, materials.limestoneTrim);
      if (f % 2 === 1) {
        const bz = facing === 'S' ? d * 0.5 + 0.48 : -d * 0.5 - 0.48;
        addBoxPart(bGroup, w * 0.5, 0.16, 0.95, 0, fy, bz, materials.limestoneTrim);
        addBoxPart(bGroup, w * 0.5, 0.85, 0.08, 0, fy + 0.48, bz + (facing === 'S' ? 0.45 : -0.45), materials.modernGlass);
      }
    }

    addBoxPart(bGroup, w + 0.35, 0.55, d + 0.35, 0, totalH + 0.28, 0, accentMat);
    addBoxPart(bGroup, w * 0.36, 1.4, d * 0.36, 0, totalH + 1.0, 0, materials.basaltDark);

    if (signArabic && signLatin) {
      const sTex = createSignTexture(signArabic, signLatin, '#1a2228', '#f2ca78');
      extraTexturesToDispose.push(sTex);
      const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45 });
      extraMaterialsToDispose.push(sMat);
      const sign = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(4.6, 1.25)), sMat);
      if (facing === 'S') {
        sign.position.set(0, podiumH + 0.8, d * 0.5 + 0.2);
      } else if (facing === 'W') {
        sign.rotation.y = -Math.PI / 2;
        sign.position.set(-w * 0.5 - 0.2, podiumH + 0.8, 0);
      } else {
        sign.rotation.y = Math.PI / 2;
        sign.position.set(w * 0.5 + 0.2, podiumH + 0.8, 0);
      }
      bGroup.add(sign);
    }

    physics.addCenteredBox(cx, totalH * 0.5, cz, w, totalH, d, 'solid', 'stone');
  };

  buildModernSyrianBuilding(-77.5, 1.5, 10, 8, 2, materials.plasterTerracotta, materials.accentCoral, 'مقهى الشام', 'AL-SHAM CAFE · COMMERCIAL ST', 'S');
  buildModernSyrianBuilding(20.5, -18.5, 10, 7.6, 2, materials.plasterMutedBlue, materials.accentTurquoise, 'دار الفنون', 'DAMASCUS GALLERY', 'S');
  buildModernSyrianBuilding(-24, -18.5, 12, 8.0, 3, materials.plasterWarm, materials.accentTurquoise, 'المركز الثقافي', 'SYRIAN CULTURAL CENTER', 'S');
  buildModernSyrianBuilding(40, -18.0, 15, 8.2, 3, materials.aleppoStone, materials.plasterOlive, 'مكتبة حلب الحديثة', 'ALEPPO MODERN BOOKS', 'S');
  buildModernSyrianBuilding(47.0, -43.5, 8.0, 14, 4, materials.plasterSage, materials.accentCoral, 'فندق الياسمين', 'YASMINE GRAND HOTEL', 'W');

  // Al-Jalaa Square Modern Reflecting Pool (x = 25, z = -46)
  {
    const sq = new THREE.Group();
    sq.position.set(25, 0.14, -46);
    root.add(sq);

    addBoxPart(sq, 7.6, 0.42, 7.6, 0, 0.21, 0, materials.basaltDark);
    const poolWater = new THREE.Mesh(regGeo(new THREE.BoxGeometry(6.6, 0.32, 6.6)), materials.water);
    poolWater.position.y = 0.22;
    sq.add(poolWater);

    const archMonument = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(2.1, 0.22, 10, 22, Math.PI)),
      materials.brass,
    );
    archMonument.position.y = 0.36;
    archMonument.castShadow = true;
    sq.add(archMonument);

    physics.addCenteredBox(25, 0.55, -46, 7.6, 1.1, 7.6, 'solid', 'stone');
    waterSpots.push(new THREE.Vector3(25, 0, -46));

    for (const [cx, cz] of [[-8.5, -8.5], [-8.5, 8.5], [8.5, -8.5], [8.5, 8.5]]) {
      addMatrix(oliveTreeTransforms, 25 + cx, 0.14, -46 + cz, cx, 1.0);
      physics.addCenteredBox(25 + cx, 1.4, -46 + cz, 1.0, 2.8, 1.0, 'solid', 'wood');
    }
    addMatrix(flowerPotTransforms, 25 - 5.2, 0.14, -46, 0, 1.0);
    addMatrix(flowerPotTransforms, 25 + 5.2, 0.14, -46, 1.0, 1.0);

    for (let bz = -70; bz <= -20; bz += 16) {
      addMatrix(streetLampTransforms, -7.2, 0.02, bz, 0, 1);
      addMatrix(streetLampTransforms, 7.2, 0.02, bz, Math.PI, 1);
      if (Math.abs((bz + 8) - (-28.5)) >= 7.2) {
        addMatrix(bollardTransforms, -6.5, 0.02, bz + 8, 0, 1);
        addMatrix(bollardTransforms, 6.5, 0.02, bz + 8, 0, 1);
      }
    }
    for (const bx of [-34, -12, 11, 31, 49]) {
      addMatrix(streetLampTransforms, bx, 0.02, -34.2, Math.PI / 2, 1);
      addMatrix(streetLampTransforms, bx, 0.02, -22.8, -Math.PI / 2, 1);
    }
    for (const cx of [-76, -57.5]) {
      addMatrix(streetLampTransforms, cx, 0.02, 8.2, 0, 1);
      addMatrix(streetLampTransforms, cx, 0.02, 19.8, Math.PI, 1);
    }
    for (let ux = 10; ux <= 50; ux += 14) {
      addMatrix(streetLampTransforms, ux, 0.02, 22.7, 0, 1);
    }
  }

  // =========================================================================
  // 10. OPEN EXTERIOR HORIZON (Outer hills removed for clear long-range sightlines)
  // =========================================================================

  // =========================================================================
  // 11. SPATIALLY CHUNKED INSTANCED PROPS (for crisp Frustum + Distance Culling)
  // =========================================================================
  const cullableEntries: Array<{
    obj: THREE.Object3D;
    sphere: THREE.Sphere;
    cx: number;
    cz: number;
    maxDist: number;
  }> = [];

  const registerCullableObject = (
    obj: THREE.Object3D,
    center: THREE.Vector3,
    radius: number,
    maxDist: number,
  ) => {
    cullableEntries.push({
      obj,
      sphere: new THREE.Sphere(center.clone(), radius),
      cx: center.x,
      cz: center.z,
      maxDist,
    });
  };

  const buildSpatialInstancedCells = (
    transforms: THREE.Matrix4[],
    cellSize: number,
    maxDist: number,
    builder: (cellTransforms: THREE.Matrix4[], cellIndices: number[]) => THREE.Object3D[],
  ) => {
    if (transforms.length === 0) return;
    const buckets = new Map<string, { mats: THREE.Matrix4[]; idxs: number[] }>();
    const pos = new THREE.Vector3();
    for (let i = 0; i < transforms.length; i++) {
      pos.setFromMatrixPosition(transforms[i]);
      const gx = Math.floor(pos.x / cellSize);
      const gz = Math.floor(pos.z / cellSize);
      const key = `${gx}:${gz}`;
      let b = buckets.get(key);
      if (!b) {
        b = { mats: [], idxs: [] };
        buckets.set(key, b);
      }
      b.mats.push(transforms[i]);
      b.idxs.push(i);
    }

    buckets.forEach((b) => {
      const meshes = builder(b.mats, b.idxs);
      const min = new THREE.Vector3(Infinity, Infinity, Infinity);
      const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      for (let i = 0; i < b.mats.length; i++) {
        pos.setFromMatrixPosition(b.mats[i]);
        min.min(pos);
        max.max(pos);
      }
      const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
      center.y += 2.2;
      const radius = Math.max(6, center.distanceTo(max) + 5.5);
      for (let m = 0; m < meshes.length; m++) {
        root.add(meshes[m]);
        registerCullableObject(meshes[m], center, radius, maxDist);
      }
    });
  };

  if (oliveTreeTransforms.length > 0) {
    const trunkGeo = regGeo(new THREE.CylinderGeometry(0.18, 0.3, 2.3, 8));
    trunkGeo.translate(0, 1.15, 0);
    const crownGeo = regGeo(new THREE.IcosahedronGeometry(1.65, 1));
    crownGeo.scale(1.16, 0.78, 1.12);
    crownGeo.translate(0, 3.0, 0);
    const tint = new THREE.Color();

    buildSpatialInstancedCells(oliveTreeTransforms, 46, 138, (mats, idxs) => {
      const trunks = new THREE.InstancedMesh(trunkGeo, materials.bark, mats.length);
      const crowns = new THREE.InstancedMesh(crownGeo, materials.foliageOlive, mats.length);
      trunks.castShadow = true;
      crowns.castShadow = true;
      crowns.receiveShadow = true;
      for (let i = 0; i < mats.length; i++) {
        trunks.setMatrixAt(i, mats[i]);
        crowns.setMatrixAt(i, mats[i]);
        const gi = idxs[i];
        tint.setHSL(0.24 + ((gi * 17) % 10) * 0.004, 0.26, 0.37 + ((gi * 7) % 5) * 0.02);
        crowns.setColorAt(i, tint);
      }
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      return [trunks, crowns];
    });
  }

  if (cypressTreeTransforms.length > 0) {
    const cTrunkGeo = regGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.7, 8));
    cTrunkGeo.translate(0, 0.85, 0);
    const cCrownGeo = regGeo(new THREE.ConeGeometry(1.1, 6.8, 10));
    cCrownGeo.translate(0, 4.9, 0);

    buildSpatialInstancedCells(cypressTreeTransforms, 46, 142, (mats) => {
      const cTrunks = new THREE.InstancedMesh(cTrunkGeo, materials.bark, mats.length);
      const cCrowns = new THREE.InstancedMesh(cCrownGeo, materials.foliageCypress, mats.length);
      cTrunks.castShadow = true;
      cCrowns.castShadow = true;
      cCrowns.receiveShadow = true;
      for (let i = 0; i < mats.length; i++) {
        cTrunks.setMatrixAt(i, mats[i]);
        cCrowns.setMatrixAt(i, mats[i]);
      }
      cTrunks.computeBoundingSphere();
      cCrowns.computeBoundingSphere();
      return [cTrunks, cCrowns];
    });
  }

  if (flowerPotTransforms.length > 0) {
    const potGeo = regGeo(new THREE.CylinderGeometry(0.42, 0.3, 0.56, 10));
    potGeo.translate(0, 0.28, 0);
    const bushGeo = regGeo(new THREE.DodecahedronGeometry(0.44, 0));
    bushGeo.translate(0, 0.72, 0);
    const fTint = new THREE.Color();
    const pVec = new THREE.Vector3();
    for (let i = 0; i < flowerPotTransforms.length; i++) {
      pVec.setFromMatrixPosition(flowerPotTransforms[i]);
      physics.addCenteredBox(pVec.x, pVec.y + 0.5, pVec.z, 0.88, 1.0, 0.88, 'solid', 'stone');
    }

    buildSpatialInstancedCells(flowerPotTransforms, 42, 92, (mats, idxs) => {
      const pots = new THREE.InstancedMesh(potGeo, materials.plasterTerracotta, mats.length);
      const blooms = new THREE.InstancedMesh(bushGeo, materials.flowerPink, mats.length);
      for (let i = 0; i < mats.length; i++) {
        pots.setMatrixAt(i, mats[i]);
        blooms.setMatrixAt(i, mats[i]);
        fTint.setHex(idxs[i] % 2 === 0 ? 0xe06884 : 0xebb446);
        blooms.setColorAt(i, fTint);
      }
      pots.computeBoundingSphere();
      blooms.computeBoundingSphere();
      return [pots, blooms];
    });
  }

  if (streetLampTransforms.length > 0) {
    const poleGeo = regGeo(new THREE.CylinderGeometry(0.08, 0.13, 4.3, 8));
    poleGeo.translate(0, 2.15, 0);
    const headGeo = regGeo(new THREE.CylinderGeometry(0.28, 0.18, 0.52, 6));
    headGeo.translate(0, 4.45, 0);
    const lVec = new THREE.Vector3();
    for (let i = 0; i < streetLampTransforms.length; i++) {
      lVec.setFromMatrixPosition(streetLampTransforms[i]);
      physics.addCenteredBox(lVec.x, lVec.y + 2.1, lVec.z, 0.42, 4.2, 0.42, 'solid', 'stone');
    }

    buildSpatialInstancedCells(streetLampTransforms, 46, 132, (mats) => {
      const poles = new THREE.InstancedMesh(poleGeo, materials.wroughtIron, mats.length);
      const heads = new THREE.InstancedMesh(headGeo, materials.lanternGlow, mats.length);
      for (let i = 0; i < mats.length; i++) {
        poles.setMatrixAt(i, mats[i]);
        heads.setMatrixAt(i, mats[i]);
      }
      poles.computeBoundingSphere();
      heads.computeBoundingSphere();
      return [poles, heads];
    });
  }

  if (benchTransforms.length > 0) {
    const seatGeo = regGeo(new THREE.BoxGeometry(2.1, 0.14, 0.68));
    seatGeo.translate(0, 0.48, 0);
    const legGeo = regGeo(new THREE.BoxGeometry(1.9, 0.46, 0.58));
    legGeo.translate(0, 0.23, 0);

    buildSpatialInstancedCells(benchTransforms, 46, 98, (mats) => {
      const seats = new THREE.InstancedMesh(seatGeo, materials.woodDark, mats.length);
      const legs = new THREE.InstancedMesh(legGeo, materials.wroughtIron, mats.length);
      seats.receiveShadow = true;
      for (let i = 0; i < mats.length; i++) {
        seats.setMatrixAt(i, mats[i]);
        legs.setMatrixAt(i, mats[i]);
      }
      seats.computeBoundingSphere();
      legs.computeBoundingSphere();
      return [seats, legs];
    });
  }

  if (lanternTransforms.length > 0) {
    const lGeo = regGeo(new THREE.OctahedronGeometry(0.32, 0));
    buildSpatialInstancedCells(lanternTransforms, 46, 108, (mats) => {
      const lanterns = new THREE.InstancedMesh(lGeo, materials.lanternGlow, mats.length);
      for (let i = 0; i < mats.length; i++) lanterns.setMatrixAt(i, mats[i]);
      lanterns.computeBoundingSphere();
      return [lanterns];
    });
  }

  if (bollardTransforms.length > 0) {
    const bGeo = regGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.82, 8));
    bGeo.translate(0, 0.41, 0);
    const bVec = new THREE.Vector3();
    for (let i = 0; i < bollardTransforms.length; i++) {
      bVec.setFromMatrixPosition(bollardTransforms[i]);
      physics.addCenteredBox(bVec.x, bVec.y + 0.45, bVec.z, 0.4, 0.9, 0.4, 'solid', 'stone');
    }
    buildSpatialInstancedCells(bollardTransforms, 46, 92, (mats) => {
      const bollards = new THREE.InstancedMesh(bGeo, materials.basaltDark, mats.length);
      for (let i = 0; i < mats.length; i++) {
        bollards.setMatrixAt(i, mats[i]);
      }
      bollards.computeBoundingSphere();
      return [bollards];
    });
  }

  batchStaticGroupMeshes(root, {
    cellSize: 44,
    trackGeo: regGeo,
    disableSmallShadows: true,
    freezeMatrices: true,
  });

  const _chunkCenter = new THREE.Vector3();
  root.traverse((obj) => {
    if (obj.name !== 'StaticBatchedChunk') return;
    const mesh = obj as THREE.Mesh;
    const bs = mesh.geometry?.boundingSphere;
    if (!bs || bs.radius >= 85) return;
    _chunkCenter.copy(bs.center);
    mesh.updateMatrixWorld(true);
    _chunkCenter.applyMatrix4(mesh.matrixWorld);
    cullableEntries.push({
      obj: mesh,
      sphere: new THREE.Sphere(_chunkCenter.clone(), bs.radius + 1.5),
      cx: _chunkCenter.x,
      cz: _chunkCenter.z,
      maxDist: 135 + bs.radius,
    });
  });

  return {
    root,
    animated,
    waterSpots,
    setSouqOpenVisual: (isOpen: boolean, timeOfDay: TimeOfDay) => {
      if (souqStatusMat && souqOpenTex && souqClosedTex && souqLastOpen !== isOpen) {
        souqLastOpen = isOpen;
        const tex = isOpen ? souqOpenTex : souqClosedTex;
        souqStatusMat.map = tex;
        souqStatusMat.emissiveMap = tex;
        souqStatusMat.emissive.setHex(isOpen ? 0x166534 : 0x7f1d1d);
        souqStatusMat.emissiveIntensity = isOpen ? 0.55 : 0.24;
        souqStatusMat.needsUpdate = true;
      }
      const todBoost =
        timeOfDay === 'dusk' ? 1.5 : timeOfDay === 'golden' ? 1.26 : timeOfDay === 'dawn' ? 1.08 : 0.85;
      const targetIntensity = isOpen ? 1.35 * todBoost : 0.16;
      for (let i = 0; i < souqLights.length; i++) {
        souqLights[i].intensity += (targetIntensity - souqLights[i].intensity) * 0.12;
      }
    },
    updateCulling: (
      camX: number,
      camZ: number,
      cameraFrustum?: THREE.Frustum | null,
      distScale = 1.0,
    ) => {
      const clampedScale = Math.max(0.68, Math.min(1.08, distScale));
      for (let i = 0; i < cullableEntries.length; i++) {
        const c = cullableEntries[i];
        const dx = camX - c.cx;
        const dz = camZ - c.cz;
        const distSq = dx * dx + dz * dz;
        const effDist = c.maxDist * clampedScale;
        let vis = distSq <= effDist * effDist;
        if (vis && cameraFrustum && distSq > (c.sphere.radius + 14) * (c.sphere.radius + 14)) {
          vis = cameraFrustum.intersectsSphere(c.sphere);
        }
        if (c.obj.visible !== vis) {
          c.obj.visible = vis;
        }
      }
    },
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      extraMaterialsToDispose.forEach((m) => m.dispose());
      extraTexturesToDispose.forEach((t) => t.dispose());
    },
  };
}
