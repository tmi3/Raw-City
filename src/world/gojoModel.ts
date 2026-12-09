import * as THREE from 'three';

export interface GojoRig {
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
  blueOrbGroup: THREE.Group;
  redOrbGroup: THREE.Group;
  purpleOrbGroup: THREE.Group;
  infinityDome: THREE.Mesh;
  infinityRing: THREE.Mesh;
  voidHalo: THREE.Mesh;
  sixEyesAura: THREE.Mesh;
  auraRing: THREE.Mesh;
  setTechniqueVisuals: (params: {
    blue?: number;
    red?: number;
    purple?: number;
    infinity?: number;
    voidDomain?: number;
    timeSec?: number;
  }) => void;
  setFlash: (amount: number) => void;
  dispose: () => void;
}

/**
 * Generates luminous glowing Six Eyes iris texture (#38bdf8 / #bae6fd)
 */
export function createSixEyesTexture(size = 192): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const r = size * 0.44;

  ctx.clearRect(0, 0, size, size);

  const irisGrad = ctx.createRadialGradient(c, c, r * 0.14, c, c, r);
  irisGrad.addColorStop(0, '#0c4a6e');
  irisGrad.addColorStop(0.28, '#38bdf8');
  irisGrad.addColorStop(0.68, '#bae6fd');
  irisGrad.addColorStop(0.88, '#0284c7');
  irisGrad.addColorStop(1, '#082f49');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Radial crystalline Six Eyes facets
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.72)';
  ctx.lineWidth = Math.max(1.2, size * 0.012);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r * 0.34, c + Math.sin(a) * r * 0.34);
    ctx.lineTo(c + Math.cos(a) * r * 0.88, c + Math.sin(a) * r * 0.88);
    ctx.stroke();
  }

  // Deep sky-blue pupil core
  ctx.fillStyle = '#075985';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Specular highlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c - r * 0.36, c - r * 0.3, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c + r * 0.26, c + r * 0.28, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural unarmed M-RANK SATORU GOJO 3D rig matching the attached manga reference:
 * - Spiky snow-white hair (#f3f6fc) with tousled fringe bangs (NO blindfold)
 * - Uncovered face with luminous azure Six Eyes (#38bdf8)
 * - Tight dark charcoal/black short-sleeve compression shirt (#14161b)
 * - Exposed muscular bare upper arms & forearms
 * - Loose pale-grey hakama trousers (#cfd4dc) + tied black waist sash with hanging ribbons
 * - Dark slip-on martial shoes (#16181f)
 * - Unarmed (relies exclusively on Blue, Red, Hollow Purple, Infinity & Unlimited Void)
 */
export function createGojoRig(): GojoRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const sixEyesTex = createSixEyesTexture(192);
  textures.push(sixEyesTex);

  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xeacbb4,
      roughness: 0.6,
      metalness: 0.03,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    }),
  );

  const hairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf3f6fc,
      roughness: 0.45,
      metalness: 0.08,
      emissive: new THREE.Color(0xcbd5e1),
      emissiveIntensity: 0.14,
    }),
  );

  const shirtMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x14161b,
      roughness: 0.68,
      metalness: 0.14,
      emissive: new THREE.Color(0x050814),
      emissiveIntensity: 0.12,
    }),
  );

  const hakamaMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d5de,
      roughness: 0.78,
      metalness: 0.04,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    }),
  );

  const sashMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x101218,
      roughness: 0.66,
      metalness: 0.12,
    }),
  );

  const shoeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181f,
      roughness: 0.52,
      metalness: 0.16,
    }),
  );

  const scleraMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
      emissive: new THREE.Color(0x94a3b8),
      emissiveIntensity: 0.18,
    }),
  );

  const eyeIrisMat = regMat(
    new THREE.MeshStandardMaterial({
      map: sixEyesTex,
      emissiveMap: sixEyesTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.45,
      roughness: 0.15,
      toneMapped: false,
    }),
  );

  const browMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6edf8,
      roughness: 0.5,
    }),
  );

  const mouthMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5042,
      roughness: 0.75,
    }),
  );

  const blueMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 2.5,
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
      toneMapped: false,
    }),
  );

  const redMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 2.6,
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
      toneMapped: false,
    }),
  );

  const purpleMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: new THREE.Color(0x9333ea),
      emissiveIntensity: 2.9,
      transparent: true,
      opacity: 0.94,
      roughness: 0.1,
      toneMapped: false,
    }),
  );

  const infinityDomeMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const infinityRingMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const voidHaloMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xc4b5fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const auraMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const root = new THREE.Group();
  root.scale.setScalar(1.16);

  const auraRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.5, 0.78, 36)), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const infinityDome = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(1.55, 22, 16)),
    infinityDomeMat,
  );
  infinityDome.position.y = 1.05;
  infinityDome.visible = false;
  root.add(infinityDome);

  const infinityRing = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(1.38, 0.035, 10, 48)),
    infinityRingMat,
  );
  infinityRing.rotation.x = Math.PI / 2;
  infinityRing.position.y = 1.02;
  infinityRing.visible = false;
  root.add(infinityRing);

  const voidHalo = new THREE.Mesh(
    regGeo(new THREE.RingGeometry(1.2, 1.55, 48)),
    voidHaloMat,
  );
  voidHalo.position.set(0, 1.48, -0.32);
  voidHalo.visible = false;
  root.add(voidHalo);

  // HIPS + WAIST SASH
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.18, 0.195, 0.18, 16)),
    hakamaMat,
  );
  pelvis.scale.set(1.18, 1, 0.84);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Tied black hakama waist sash + front bow & hanging ribbons (reference exact match)
  const sashBand = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.184, 0.182, 0.085, 16)),
    sashMat,
  );
  sashBand.scale.set(1.17, 1, 0.83);
  sashBand.position.y = 0.045;
  hips.add(sashBand);

  const bowKnot = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.036, 10, 8)), sashMat);
  bowKnot.scale.set(1.2, 0.9, 0.75);
  bowKnot.position.set(0, 0.038, 0.155);
  hips.add(bowKnot);

  for (const sx of [-1, 1] as const) {
    const loop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.026, 0.009, 6, 12)), sashMat);
    loop.position.set(sx * 0.036, 0.042, 0.156);
    loop.rotation.z = sx * 0.45;
    hips.add(loop);

    const ribbon = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.034, 0.24, 0.018)), sashMat);
    ribbon.position.set(sx * 0.038, -0.09, 0.154);
    ribbon.rotation.z = sx * 0.16;
    ribbon.rotation.x = -0.08;
    hips.add(ribbon);
  }

  // TORSO — tight black short-sleeve compression tee
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const abdomen = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.17, 0.148, 0.23, 16)),
    shirtMat,
  );
  abdomen.scale.set(1.16, 1, 0.76);
  abdomen.position.y = 0.11;
  abdomen.castShadow = true;
  torso.add(abdomen);

  const chest = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.214, 0.17, 0.29, 16)),
    shirtMat,
  );
  chest.scale.set(1.22, 1, 0.78);
  chest.position.y = 0.345;
  chest.castShadow = true;
  torso.add(chest);

  const crewNeckRim = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.088, 0.015, 8, 18)),
    shirtMat,
  );
  crewNeckRim.rotation.x = Math.PI / 2;
  crewNeckRim.scale.set(1.15, 0.88, 1);
  crewNeckRim.position.set(0, 0.488, 0.005);
  torso.add(crewNeckRim);

  const neck = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.056, 0.066, 0.125, 12)),
    skinMat,
  );
  neck.position.set(0, 0.535, 0.004);
  torso.add(neck);

  // HEAD — Uncovered face, luminous cyan Six Eyes, spiky white hair (NO blindfold)
  const head = new THREE.Group();
  head.position.set(0, 0.615, 0.008);
  torso.add(head);

  const cranium = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.132, 18, 16)), skinMat);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.position.y = 0.085;
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.095, 0.12, 14)), skinMat);
  jaw.rotation.x = Math.PI;
  jaw.scale.set(0.88, 1.0, 0.8);
  jaw.position.set(0, 0.01, 0.016);
  head.add(jaw);

  for (const sx of [-1, 1] as const) {
    const ear = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.022, 8, 8)), skinMat);
    ear.scale.set(0.45, 1.15, 0.7);
    ear.position.set(sx * 0.12, 0.068, -0.008);
    head.add(ear);

    const sclera = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(0.043, 0.024)), scleraMat);
    sclera.position.set(sx * 0.044, 0.078, 0.119);
    sclera.rotation.y = sx * 0.16;
    head.add(sclera);

    const iris = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.012, 20)), eyeIrisMat);
    iris.position.set(sx * 0.044, 0.078, 0.122);
    iris.rotation.y = sx * 0.16;
    head.add(iris);

    // Subtle upper lash line
    const lash = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.046, 0.006, 0.008)), sashMat);
    lash.position.set(sx * 0.044, 0.091, 0.12);
    lash.rotation.set(0, sx * 0.16, sx * -0.06);
    head.add(lash);

    // White manga brows
    const brow = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.048, 0.008, 0.012)), browMat);
    brow.position.set(sx * 0.045, 0.104, 0.12);
    brow.rotation.set(0, sx * 0.16, sx * -0.1);
    head.add(brow);
  }

  // Confident manga smirk line
  const mouth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.038, 0.005, 0.008)), mouthMat);
  mouth.position.set(0.004, 0.012, 0.112);
  mouth.rotation.z = 0.08;
  head.add(mouth);

  // Glowing Six Eyes aura overlay
  const sixEyesAuraMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const sixEyesAura = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.08, 0.16, 24)), sixEyesAuraMat);
  sixEyesAura.position.set(0, 0.08, 0.135);
  sixEyesAura.visible = false;
  head.add(sixEyesAura);

  // Spiky snow-white hair (cap + tousled bangs over forehead + radial crown & back spikes)
  const hairCap = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.145, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.position.set(0, 0.1, -0.012);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  head.add(hairCap);

  const addHairSpike = (
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    r: number,
    len: number,
  ) => {
    const geo = regGeo(new THREE.ConeGeometry(r, len, 6));
    geo.scale(1, 1, 0.54);
    geo.translate(0, len * 0.5, 0);
    const m = new THREE.Mesh(geo, hairMat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    head.add(m);
  };

  // Forehead white bangs (leaving blue Six Eyes cleanly exposed)
  const bangs: Array<[number, number, number, number, number, number, number, number]> = [
    [-0.075, 0.175, 0.095, 2.75, -0.25, 0.22, 0.025, 0.115],
    [-0.036, 0.185, 0.105, 2.72, -0.1, 0.09, 0.024, 0.11],
    [0.0, 0.188, 0.108, 2.7, 0.0, 0.0, 0.026, 0.112],
    [0.038, 0.185, 0.105, 2.72, 0.1, -0.09, 0.024, 0.11],
    [0.075, 0.175, 0.095, 2.75, 0.25, -0.22, 0.025, 0.115],
    [-0.105, 0.155, 0.062, 2.8, -0.45, 0.34, 0.023, 0.115],
    [0.105, 0.155, 0.062, 2.8, 0.45, -0.34, 0.023, 0.115],
  ];
  for (const b of bangs) addHairSpike(...b);

  // Upward tousled crown spikes (classic Gojo messy white hair silhouette)
  const crownSpikes: Array<[number, number, number, number, number, number, number, number]> = [
    [0.0, 0.21, 0.01, -0.18, 0, 0, 0.048, 0.19],
    [-0.055, 0.195, 0.01, -0.25, 0.15, 0.48, 0.042, 0.18],
    [0.055, 0.195, 0.01, -0.25, -0.15, -0.48, 0.042, 0.18],
    [-0.095, 0.165, -0.02, -0.45, 0.2, 0.92, 0.038, 0.165],
    [0.095, 0.165, -0.02, -0.45, -0.2, -0.92, 0.038, 0.165],
    [0.0, 0.18, -0.07, -0.85, 0, 0, 0.05, 0.18],
    [-0.065, 0.14, -0.08, -1.05, -0.2, 0.55, 0.04, 0.16],
    [0.065, 0.14, -0.08, -1.05, 0.2, -0.55, 0.04, 0.16],
    [0.0, 0.085, -0.11, -1.38, 0, 0, 0.045, 0.14],
  ];
  for (const s of crownSpikes) addHairSpike(...s);

  // ARMS — Tight short black sleeves + exposed muscular bare arms + open martial hands (UNARMED)
  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.265, 0.445, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.068, 0.062, 0.165, 12)),
      shirtMat,
    );
    sleeve.position.y = -0.062;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.056, 0.05, 0.14, 12)),
      skinMat,
    );
    upperArm.position.y = -0.195;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.265, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.049, 0.039, 0.25, 12)),
      skinMat,
    );
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.043, 10, 10)), skinMat);
    hand.scale.set(0.9, 1.15, 0.96);
    hand.position.y = -0.27;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Hand Technique Orbs (Blue on right hand, Red on left hand, Purple centered in front)
  const blueOrbGroup = new THREE.Group();
  blueOrbGroup.position.set(0, -0.34, 0.08);
  blueOrbGroup.visible = false;
  const blueCore = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.16, 16, 14)), blueMat);
  const blueRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.24, 0.018, 8, 24)), blueMat);
  blueOrbGroup.add(blueCore, blueRing);
  rightArm.elbow.add(blueOrbGroup);

  const redOrbGroup = new THREE.Group();
  redOrbGroup.position.set(0, -0.34, 0.08);
  redOrbGroup.visible = false;
  const redCore = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.15, 16, 14)), redMat);
  const redRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.23, 0.018, 8, 24)), redMat);
  redOrbGroup.add(redCore, redRing);
  leftArm.elbow.add(redOrbGroup);

  const purpleOrbGroup = new THREE.Group();
  purpleOrbGroup.position.set(0, 1.42, 0.65);
  purpleOrbGroup.visible = false;
  const purpleCore = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.26, 20, 16)), purpleMat);
  const purpleRingA = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.36, 0.025, 8, 28)), purpleMat);
  const purpleRingB = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.42, 0.02, 8, 28)), blueMat);
  purpleRingB.rotation.x = Math.PI * 0.4;
  purpleOrbGroup.add(purpleCore, purpleRingA, purpleRingB);
  root.add(purpleOrbGroup);

  // LEGS — Loose pale-grey hakama pants + dark slip-on martial shoes
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.115, 0.14, 0.44, 14)),
      hakamaMat,
    );
    thigh.scale.set(1.06, 1, 1.05);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.132, 0.086, 0.39, 14)),
      hakamaMat,
    );
    calf.position.y = -0.19;
    calf.castShadow = true;
    knee.add(calf);

    const ankleSkin = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.065, 10)),
      skinMat,
    );
    ankleSkin.position.y = -0.405;
    knee.add(ankleSkin);

    const shoe = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.1, 0.062, 0.225)),
      shoeMat,
    );
    shoe.position.set(0, -0.445, 0.042);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  const setTechniqueVisuals = (params: {
    blue?: number;
    red?: number;
    purple?: number;
    infinity?: number;
    voidDomain?: number;
    timeSec?: number;
  }) => {
    const b = Math.max(0, params.blue ?? 0);
    const r = Math.max(0, params.red ?? 0);
    const p = Math.max(0, params.purple ?? 0);
    const inf = Math.max(0, params.infinity ?? 0);
    const vd = Math.max(0, params.voidDomain ?? 0);
    const t = params.timeSec ?? 0;

    blueOrbGroup.visible = b > 0.02;
    if (blueOrbGroup.visible) {
      blueOrbGroup.scale.setScalar(0.55 + b * 0.75 + Math.sin(t * 24) * 0.08);
      blueRing.rotation.set(t * 7, t * 5, 0);
    }

    redOrbGroup.visible = r > 0.02;
    if (redOrbGroup.visible) {
      redOrbGroup.scale.setScalar(0.55 + r * 0.75 + Math.sin(t * 26) * 0.08);
      redRing.rotation.set(-t * 6, t * 8, 0);
    }

    purpleOrbGroup.visible = p > 0.02;
    if (purpleOrbGroup.visible) {
      purpleOrbGroup.scale.setScalar(0.65 + p * 1.15 + Math.sin(t * 30) * 0.1);
      purpleRingA.rotation.set(t * 10, t * 8, 0);
      purpleRingB.rotation.set(-t * 9, t * 11, 0.7);
    }

    infinityDome.visible = inf > 0.02;
    infinityRing.visible = inf > 0.02;
    if (infinityDome.visible) {
      infinityDomeMat.opacity = Math.min(0.45, 0.14 + inf * 0.24 + Math.sin(t * 6) * 0.04);
      infinityDome.rotation.y = t * 0.85;
      infinityRingMat.opacity = Math.min(0.75, 0.3 + inf * 0.35);
      infinityRing.rotation.z = -t * 2.2;
    }

    voidHalo.visible = vd > 0.02;
    if (voidHalo.visible) {
      voidHaloMat.opacity = Math.min(0.88, vd * 0.85);
      voidHalo.scale.setScalar(0.9 + vd * 0.55);
      voidHalo.rotation.z = t * 1.6;
    }

    sixEyesAura.visible = b + r + p + inf + vd > 0.1;
    if (sixEyesAura.visible) {
      sixEyesAuraMat.opacity = Math.min(0.6, 0.2 + (inf + vd + p) * 0.2);
      sixEyesAura.rotation.z = t * 3;
    }

    auraMat.opacity = Math.min(0.85, 0.32 + inf * 0.25 + vd * 0.32);
    auraRing.scale.setScalar(1 + inf * 0.28 + vd * 0.45);
  };

  const setFlash = (amount: number) => {
    const f = Math.max(0, Math.min(1, amount));
    if (f > 0.01) {
      shirtMat.emissive.setHex(0x38bdf8);
      shirtMat.emissiveIntensity = 0.2 + f * 0.9;
      hakamaMat.emissive.setHex(0xffffff);
      hakamaMat.emissiveIntensity = f * 0.65;
      skinMat.emissive.setHex(0xffffff);
      skinMat.emissiveIntensity = f * 0.4;
    } else {
      shirtMat.emissive.setHex(0x050814);
      shirtMat.emissiveIntensity = 0.12;
      hakamaMat.emissive.setHex(0x000000);
      hakamaMat.emissiveIntensity = 0;
      skinMat.emissive.setHex(0x000000);
      skinMat.emissiveIntensity = 0;
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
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
    blueOrbGroup,
    redOrbGroup,
    purpleOrbGroup,
    infinityDome,
    infinityRing,
    voidHalo,
    sixEyesAura,
    auraRing,
    setTechniqueVisuals,
    setFlash,
    dispose,
  };
}
