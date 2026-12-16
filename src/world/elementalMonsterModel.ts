import * as THREE from 'three';
import { createEquipmentMaterials, createSwordModelById, ELEMENTAL_SWORD_ID } from './items';

export type ElementalAccentElement = 'idle' | 'water' | 'lightning' | 'air' | 'earth';

export interface ElementalMonsterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  weaponGroup: THREE.Group;
  setActiveElement: (element: ElementalAccentElement, intensity?: number) => void;
  setFlash: (amount: number) => void;
  updateEffects: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the unique 3D Elemental Monster rig (~6.30m tall — exact 3x player height).
 * Unifies all 4 elements:
 *  - Earth: faceted basalt rock plates, tectonic gauntlets & glowing amber fissure veins
 *  - Water: translucent shimmering hydro-core chest & flowing water shoulder ribbons
 *  - Air: dual counter-rotating orbital cyclone rings around waist & forearms
 *  - Electricity: storm-horned crown, luminous eyes & crackling floating lightning arcs
 */
export function createElementalMonsterRig(): ElementalMonsterRig {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const bodyScale = new THREE.Group();
  // Base rig spans y = 0..2.10m in unscaled space; scaling 3.0 gives exact 6.30m height (3x player)
  bodyScale.scale.setScalar(3.0);
  root.add(bodyScale);

  // Materials (varied roughness/metalness >= 0.25 contrast between basalt stone, water glass & storm brass)
  const basaltMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x262932,
      roughness: 0.88,
      metalness: 0.14,
      flatShading: true,
    }),
  );
  const darkSlateMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.72,
      metalness: 0.28,
    }),
  );
  const stormMetalMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4b5568,
      roughness: 0.22,
      metalness: 0.9,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.45,
    }),
  );
  const waterCoreMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 1.85,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.55,
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    }),
  );
  const waterStreamMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 1.4,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 0.75,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.84,
      toneMapped: false,
    }),
  );
  const lightningMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: new THREE.Color(0xfacc15),
      emissiveIntensity: 2.35,
      roughness: 0.15,
      metalness: 0.35,
      toneMapped: false,
    }),
  );
  const earthVeinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 1.65,
      roughness: 0.35,
      metalness: 0.2,
      toneMapped: false,
    }),
  );
  const airRingMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Hips (y = 0.94 -> 2.82m scaled)
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  bodyScale.add(hips);

  const pelvis = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.22, 0)), darkSlateMat);
  pelvis.scale.set(1.18, 0.72, 0.88);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const earthBelt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.24, 0.21, 0.11, 8)), basaltMat);
  earthBelt.position.y = 0.06;
  hips.add(earthBelt);

  const beltRune = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.065, 0)), earthVeinMat);
  beltRune.position.set(0, 0.06, 0.22);
  hips.add(beltRune);

  // Waist Air Cyclone Halo
  const waistAirGroup = new THREE.Group();
  waistAirGroup.position.y = 0.12;
  const airRing1 = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.38, 0.018, 8, 36)), airRingMat);
  airRing1.rotation.x = Math.PI * 0.45;
  const airRing2 = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.45, 0.014, 8, 36)), airRingMat);
  airRing2.rotation.set(Math.PI * 0.56, 0.28, 0);
  waistAirGroup.add(airRing1, airRing2);
  hips.add(waistAirGroup);

  // Torso (Earth Armor Shell + Swirling Translucent Water Hydro-Core)
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const waterCore = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.22, 20, 16)), waterCoreMat);
  waterCore.position.set(0, 0.34, 0.02);
  waterCore.scale.set(1.06, 1.18, 0.92);
  torso.add(waterCore);

  // Outer faceted basalt rib-plates framing the glowing water core
  for (const side of [-1, 1]) {
    const chestPlate = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.18, 0)), basaltMat);
    chestPlate.position.set(side * 0.16, 0.36, 0.06);
    chestPlate.scale.set(0.82, 1.25, 0.9);
    chestPlate.rotation.y = side * 0.28;
    chestPlate.castShadow = true;
    torso.add(chestPlate);

    // Tectonic glowing earth vein
    const ribVein = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.035, 0.24, 0.16)), earthVeinMat);
    ribVein.position.set(side * 0.19, 0.34, 0.09);
    ribVein.rotation.z = side * 0.22;
    torso.add(ribVein);

    // Sculpted flowing water ribbon draping from upper back over shoulders
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.12, 0.52, -0.14),
      new THREE.Vector3(side * 0.32, 0.46, -0.05),
      new THREE.Vector3(side * 0.38, 0.22, 0.08),
      new THREE.Vector3(side * 0.28, -0.06, -0.18),
    ]);
    const streamMesh = new THREE.Mesh(
      regGeo(new THREE.TubeGeometry(streamCurve, 16, 0.028, 8, false)),
      waterStreamMat,
    );
    torso.add(streamMesh);
  }

  const spineColumn = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.48, 7)), darkSlateMat);
  spineColumn.position.set(0, 0.28, -0.08);
  spineColumn.castShadow = true;
  torso.add(spineColumn);

  // Back 4-Element Prism Halo (orbiting floating shards behind upper back)
  const backHalo = new THREE.Group();
  backHalo.position.set(0, 0.48, -0.26);
  torso.add(backHalo);

  const haloRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.46, 0.016, 8, 40)), stormMetalMat);
  backHalo.add(haloRing);

  const shardMats = [waterCoreMat, lightningMat, airRingMat, earthVeinMat];
  const haloShards: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const shard = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.072, 0)), shardMats[i]);
    shard.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
    shard.scale.set(0.85, 1.45, 0.85);
    shard.rotation.z = a - Math.PI * 0.5;
    backHalo.add(shard);
    haloShards.push(shard);
  }

  // Head & Storm-Horned Elemental Crown (reaches y = 2.10 -> 6.30m scaled)
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.03);
  torso.add(head);

  const cranium = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.155, 0)), darkSlateMat);
  cranium.position.y = 0.14;
  cranium.scale.set(0.95, 1.12, 1.05);
  cranium.castShadow = true;
  head.add(cranium);

  const browArmor = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.28, 0.08, 0.18)), basaltMat);
  browArmor.position.set(0, 0.19, 0.08);
  browArmor.rotation.x = 0.18;
  head.add(browArmor);

  const jawArmor = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.1, 6)), basaltMat);
  jawArmor.position.set(0, 0.04, 0.07);
  head.add(jawArmor);

  // Twin Luminous Golden-Cyan Storm Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.065, 0.025, 0.025)), lightningMat);
    eye.position.set(side * 0.065, 0.14, 0.155);
    eye.rotation.z = -side * 0.2;
    head.add(eye);
  }

  // Tall Storm Horns + Floating Crown Crystal (peaks at local y = 0.40 -> world y = 6.30m)
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.055, 0.24, 5)), stormMetalMat);
    hornBase.position.set(side * 0.14, 0.28, 0.02);
    hornBase.rotation.z = -side * 0.42;
    hornBase.rotation.x = -0.15;
    head.add(hornBase);

    const hornTip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.032, 0.18, 4)), lightningMat);
    hornTip.position.set(side * 0.21, 0.38, -0.02);
    hornTip.rotation.z = -side * 0.22;
    head.add(hornTip);
  }

  const crownSpire = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.068, 0)), waterCoreMat);
  crownSpire.position.set(0, 0.35, 0.03);
  crownSpire.scale.set(0.75, 1.35, 0.75);
  head.add(crownSpire);

  // Arms (Massive Boulder Shoulders, Swirling Forearm Air Rings & Tectonic Gauntlets)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.34, 0.49, 0);
    torso.add(shoulder);

    // Layered basalt + storm metal pauldron
    const pauldron = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.16, 0)), basaltMat);
    pauldron.scale.set(1.18, 0.95, 1.05);
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const pauldronSpike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.055, 0.18, 4)), lightningMat);
    pauldronSpike.position.set(side * 0.11, 0.14, 0);
    pauldronSpike.rotation.z = -side * 0.45;
    shoulder.add(pauldronSpike);

    const upperArm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.088, 0.074, 0.32, 7)), darkSlateMat);
    upperArm.position.y = -0.16;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.095, 0.075, 0.31, 6)), basaltMat);
    forearm.position.y = -0.15;
    forearm.castShadow = true;
    elbow.add(forearm);

    const forearmVein = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.03, 0.24, 0.16)), side === -1 ? lightningMat : waterCoreMat);
    forearmVein.position.y = -0.15;
    elbow.add(forearmVein);

    const wristRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.125, 0.015, 6, 20)), airRingMat);
    wristRing.rotation.x = Math.PI * 0.5;
    wristRing.position.y = -0.22;
    elbow.add(wristRing);

    const fist = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.09, 0)), stormMetalMat);
    fist.position.y = -0.34;
    fist.castShadow = true;
    elbow.add(fist);

    return { shoulder, elbow, wristRing };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Equip scaled-up Elemental Sword inside right gauntlet
  const equipMats = createEquipmentMaterials(3);
  const elementalSwordMesh = createSwordModelById(ELEMENTAL_SWORD_ID, equipMats, geos);
  elementalSwordMesh.scale.setScalar(1.05);
  elementalSwordMesh.rotation.set(Math.PI * 0.48, 0, 0);
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.34, 0.06);
  weaponGroup.add(elementalSwordMesh);
  rightArm.elbow.add(weaponGroup);

  // Legs (Grounded Basalt Pillars & Storm-Metal Knee Greaves sitting flush at y = 0)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.115, 0.092, 0.44, 7)), basaltMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const kneeGuard = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.088, 0)), stormMetalMat);
    kneeGuard.position.set(0, 0, 0.075);
    knee.add(kneeGuard);

    const shin = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.4, 7)), darkSlateMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.19, 0.1, 0.28)), basaltMat);
    foot.position.set(0, -0.41, 0.045);
    foot.castShadow = true;
    foot.receiveShadow = true;
    knee.add(foot);

    return { hip, knee };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  const flashableMats = [basaltMat, darkSlateMat, stormMetalMat];
  const baseEmissives = flashableMats.map((m) => m.emissive.clone());

  const setActiveElement = (element: ElementalAccentElement, intensity = 1.0) => {
    const boost = Math.max(0.4, intensity);
    waterCoreMat.emissiveIntensity = element === 'water' ? 2.8 * boost : 1.5;
    waterStreamMat.emissiveIntensity = element === 'water' ? 2.4 * boost : 1.2;
    lightningMat.emissiveIntensity = element === 'lightning' ? 3.4 * boost : 2.0;
    earthVeinMat.emissiveIntensity = element === 'earth' ? 2.8 * boost : 1.5;
    airRingMat.opacity = element === 'air' ? Math.min(0.95, 0.85 * boost) : 0.56;
  };

  const setFlash = (amount: number) => {
    const clamped = THREE.MathUtils.clamp(amount, 0, 1);
    for (let i = 0; i < flashableMats.length; i++) {
      const m = flashableMats[i];
      m.emissive.copy(baseEmissives[i]).lerp(new THREE.Color(0xffffff), clamped * 0.72);
      m.emissiveIntensity = clamped * 1.45;
    }
  };

  const updateEffects = (dt: number, elapsed: number) => {
    waistAirGroup.rotation.y += dt * 2.8;
    airRing1.rotation.z = elapsed * 2.1;
    airRing2.rotation.z = -elapsed * 2.6;
    backHalo.rotation.z += dt * 1.15;
    leftArm.wristRing.rotation.z += dt * 4.0;
    rightArm.wristRing.rotation.z -= dt * 4.0;
    crownSpire.position.y = 0.35 + Math.sin(elapsed * 3.4) * 0.022;
    crownSpire.rotation.y = elapsed * 1.6;
    for (let i = 0; i < haloShards.length; i++) {
      haloShards[i].rotation.y = elapsed * 2.2 + i;
    }
  };

  const dispose = () => {
    equipMats.dispose();
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  };

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    weaponGroup,
    setActiveElement,
    setFlash,
    updateEffects,
    dispose,
  };
}
