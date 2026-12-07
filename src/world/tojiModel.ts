import * as THREE from 'three';

export interface TojiRig {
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
  spearGroup: THREE.Group;
  gunGroup: THREE.Group;
  wormGroup: THREE.Group;
  auraRing: THREE.Mesh;
  eyeGlintLeft: THREE.Mesh;
  eyeGlintRight: THREE.Mesh;
  setOverdrive: (intensity: number) => void;
  setHitFlash: (flash: number) => void;
  setGunVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function createTojiRig(options: { variant: 'boss' | 'shadow' }): TojiRig {
  const isShadow = options.variant === 'shadow';
  const disposables: Array<{ dispose: () => void }> = [];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x261a2e : 0xdfb193,
      roughness: isShadow ? 0.52 : 0.62,
      metalness: isShadow ? 0.25 : 0.04,
      emissive: isShadow ? new THREE.Color(0x2d0a2e) : new THREE.Color(0x000000),
      emissiveIntensity: isShadow ? 0.45 : 0,
    }),
  );

  const hairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x0b0812 : 0x0c0e14,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );

  const shirtMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x0d0b14 : 0x11141c,
      roughness: 0.76,
      metalness: 0.12,
      emissive: isShadow ? new THREE.Color(0x28081e) : new THREE.Color(0x05060a),
      emissiveIntensity: isShadow ? 0.4 : 0.1,
    }),
  );

  const pantsMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x1d1828 : 0xe9ecf2,
      roughness: 0.84,
      metalness: 0.04,
      emissive: isShadow ? new THREE.Color(0x1f0b26) : new THREE.Color(0x000000),
      emissiveIntensity: isShadow ? 0.28 : 0,
    }),
  );

  const sashMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x9f1239 : 0x12141a,
      roughness: 0.68,
      metalness: 0.16,
    }),
  );

  const wormMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x3b183f : 0x2d2238,
      roughness: 0.56,
      metalness: 0.18,
      emissive: isShadow ? new THREE.Color(0x4c0519) : new THREE.Color(0x140d1c),
      emissiveIntensity: 0.35,
    }),
  );

  const wormEyeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0xfda4af : 0xf1f5f9,
      emissive: isShadow ? new THREE.Color(0xe11d48) : new THREE.Color(0x64748b),
      emissiveIntensity: isShadow ? 1.1 : 0.25,
      roughness: 0.25,
    }),
  );

  const steelMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c4d4,
      roughness: 0.2,
      metalness: 0.92,
      emissive: isShadow ? new THREE.Color(0x7f1d1d) : new THREE.Color(0x0b2236),
      emissiveIntensity: 0.3,
    }),
  );

  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a94e,
      roughness: 0.26,
      metalness: 0.88,
    }),
  );

  const slotGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0xf43f5e : 0x38bdf8,
      emissive: isShadow ? new THREE.Color(0xe11d48) : new THREE.Color(0x0284c7),
      emissiveIntensity: 1.9,
      roughness: 0.15,
      toneMapped: false,
    }),
  );

  const eyeGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0xfb7185 : 0xfef2f2,
      emissive: isShadow ? new THREE.Color(0xf43f5e) : new THREE.Color(0xdc2626),
      emissiveIntensity: isShadow ? 1.8 : 0.4,
      roughness: 0.15,
      toneMapped: false,
    }),
  );

  const auraMat = regMat(
    new THREE.MeshBasicMaterial({
      color: isShadow ? 0xe11d48 : 0xdc2626,
      transparent: true,
      opacity: isShadow ? 0.42 : 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const root = new THREE.Group();
  const scale = isShadow ? 1.06 : 1.16;
  root.scale.setScalar(scale);

  const auraRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.42, 0.72, 28)), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  root.add(hips);

  // Waist sash & hanging knot
  const waist = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.16, 0.175, 0.14, 14)), sashMat);
  waist.scale.set(1.12, 1, 0.78);
  hips.add(waist);

  const sashKnotL = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.055, 0.24, 0.025)), sashMat);
  sashKnotL.position.set(-0.04, -0.14, 0.125);
  sashKnotL.rotation.z = 0.18;
  const sashKnotR = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.055, 0.22, 0.025)), sashMat);
  sashKnotR.position.set(0.04, -0.13, 0.125);
  sashKnotR.rotation.z = -0.22;
  hips.add(sashKnotL, sashKnotR);

  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hips.add(torso);

  // Muscular athletic chest in tight black compression shirt
  const abdomen = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.175, 0.148, 0.22, 14)), shirtMat);
  abdomen.scale.set(1.16, 1, 0.76);
  abdomen.position.y = 0.11;
  abdomen.castShadow = true;
  torso.add(abdomen);

  const chest = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.22, 0.175, 0.28, 16)), shirtMat);
  chest.scale.set(1.26, 1, 0.8);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torso.add(chest);

  const neck = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.064, 0.074, 0.12, 12)), skinMat);
  neck.position.set(0, 0.51, 0);
  torso.add(neck);

  // Inventory Curse worm coiled diagonally across shoulder & chest
  const wormGroup = new THREE.Group();
  torso.add(wormGroup);
  const segGeo = regGeo(new THREE.SphereGeometry(0.072, 12, 10));
  const wormPath: Array<[number, number, number, number]> = [
    [-0.17, 0.14, -0.11, 0.88],
    [-0.21, 0.26, -0.05, 0.94],
    [-0.22, 0.38, 0.03, 1.02],
    [-0.17, 0.48, 0.08, 1.08],
    [-0.07, 0.49, 0.14, 1.05],
    [0.05, 0.43, 0.15, 0.98],
    [0.16, 0.33, 0.13, 0.92],
    [0.21, 0.2, 0.06, 0.85],
    [0.17, 0.11, -0.07, 0.78],
  ];
  for (const [wx, wy, wz, ws] of wormPath) {
    const seg = new THREE.Mesh(segGeo, wormMat);
    seg.position.set(wx, wy, wz);
    seg.scale.setScalar(ws);
    seg.castShadow = true;
    wormGroup.add(seg);
  }
  // Creepy Inventory Curse head perched on left shoulder
  const wormHead = new THREE.Group();
  wormHead.position.set(-0.22, 0.52, 0.09);
  const wSkull = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.088, 14, 12)), wormMat);
  wSkull.scale.set(1.05, 0.95, 1.15);
  wormHead.add(wSkull);
  for (const sx of [-0.034, 0.034]) {
    const wEye = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.022, 10, 8)), wormEyeMat);
    wEye.position.set(sx, 0.022, 0.078);
    wormHead.add(wEye);
  }
  const wMouth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.056, 0.022, 0.02)), sashMat);
  wMouth.position.set(0, -0.025, 0.082);
  wormHead.add(wMouth);
  wormGroup.add(wormHead);

  // Head + spiky jet-black bangs + scar at mouth corner
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  torso.add(head);

  const skull = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.135, 16, 14)), skinMat);
  skull.scale.set(0.92, 1.08, 0.98);
  skull.position.y = 0.095;
  skull.castShadow = true;
  head.add(skull);

  const jaw = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.096, 0.07, 0.09, 12)), skinMat);
  jaw.scale.set(0.92, 1, 0.94);
  jaw.position.set(0, 0.03, 0.014);
  head.add(jaw);

  // Mouth corner scar
  const scar = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.032, 0.006, 0.01)), sashMat);
  scar.position.set(0.044, 0.04, 0.106);
  scar.rotation.z = -0.58;
  head.add(scar);

  // Eyes + crimson overdrive glints
  const eyeGeo = regGeo(new THREE.BoxGeometry(0.034, 0.014, 0.012));
  const eyeGlintLeft = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeGlintLeft.position.set(-0.044, 0.102, 0.122);
  eyeGlintLeft.rotation.z = 0.12;
  const eyeGlintRight = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeGlintRight.position.set(0.044, 0.102, 0.122);
  eyeGlintRight.rotation.z = -0.12;
  head.add(eyeGlintLeft, eyeGlintRight);

  // Hair cap + messy spiky strands & bangs
  const hairCap = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.scale.set(0.96, 1.04, 1.04);
  hairCap.position.set(0, 0.115, -0.01);
  head.add(hairCap);

  const spikeGeo = regGeo(new THREE.ConeGeometry(0.024, 0.13, 5));
  for (let i = 0; i < 11; i++) {
    const bang = new THREE.Mesh(spikeGeo, hairMat);
    const frac = (i - 5) / 5;
    bang.position.set(frac * 0.108, 0.155 - Math.abs(frac) * 0.02, 0.105 - Math.abs(frac) * 0.035);
    bang.rotation.x = Math.PI * 0.78;
    bang.rotation.z = frac * 0.34;
    head.add(bang);
  }
  for (let i = 0; i < 8; i++) {
    const backSpike = new THREE.Mesh(spikeGeo, hairMat);
    const ang = (i / 7 - 0.5) * Math.PI * 1.1;
    backSpike.position.set(Math.sin(ang) * 0.115, 0.15, -Math.cos(ang) * 0.105);
    backSpike.rotation.x = -0.75;
    backSpike.rotation.z = -Math.sin(ang) * 0.45;
    head.add(backSpike);
  }

  // Arms: short tight black sleeves + muscular skin forearms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.435, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.072, 0.064, 0.16, 12)), shirtMat);
    sleeve.position.y = -0.06;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.058, 0.052, 0.14, 10)), skinMat);
    upperArm.position.y = -0.19;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.052, 0.04, 0.25, 10)), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const fist = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.046, 10, 8)), skinMat);
    fist.position.y = -0.26;
    elbow.add(fist);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Inverted Spear of Heaven held in right hand
  const spearGroup = new THREE.Group();
  spearGroup.position.set(0, -0.26, 0.02);
  spearGroup.rotation.set(Math.PI / 2 - 0.18, 0, 0);
  rightArm.elbow.add(spearGroup);

  const grip = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 10)), sashMat);
  spearGroup.add(grip);
  const pommelRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.026, 0.0055, 8, 16)), steelMat);
  pommelRing.position.y = -0.14;
  spearGroup.add(pommelRing);

  const tsuba = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 14)), sashMat);
  tsuba.scale.set(1.2, 1, 0.85);
  tsuba.position.y = 0.11;
  spearGroup.add(tsuba);

  const habaki = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.024, 0.022, 0.032, 10)), goldMat);
  habaki.position.y = 0.135;
  spearGroup.add(habaki);

  // Jagged Inverted Spear blade with forked lower prong & glowing slot
  const spearShape = new THREE.Shape();
  spearShape.moveTo(-0.046, 0);
  spearShape.lineTo(-0.072, 0.14);
  spearShape.lineTo(-0.042, 0.24);
  spearShape.lineTo(-0.062, 0.34);
  spearShape.lineTo(-0.028, 0.45);
  spearShape.lineTo(0.015, 0.66);
  spearShape.lineTo(0.052, 0.42);
  spearShape.lineTo(0.044, 0.22);
  spearShape.lineTo(0.068, 0.11);
  spearShape.lineTo(0.044, 0);
  spearShape.closePath();

  const spearBladeGeo = regGeo(
    new THREE.ExtrudeGeometry(spearShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  spearBladeGeo.translate(0, 0.145, -0.007);
  const spearBlade = new THREE.Mesh(spearBladeGeo, steelMat);
  spearBlade.castShadow = true;
  spearGroup.add(spearBlade);

  const spearSlot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.014, 0.28, 0.024)), slotGlowMat);
  spearSlot.position.set(0.0, 0.36, 0);
  spearGroup.add(spearSlot);

  // Handgun prop in left hand (hidden by default, visible during video finisher)
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0, -0.26, 0.03);
  gunGroup.rotation.set(Math.PI / 2, 0, 0);
  gunGroup.visible = false;
  leftArm.elbow.add(gunGroup);

  const gunSlide = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.034, 0.055, 0.19)), sashMat);
  gunSlide.position.set(0, 0.02, 0.06);
  const gunGrip = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.03, 0.095, 0.044)), sashMat);
  gunGrip.position.set(0, -0.035, -0.005);
  gunGrip.rotation.x = -0.22;
  gunGroup.add(gunSlide, gunGrip);

  // Loose baggy hakama pants & dark martial arts shoes
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.05, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.11, 0.135, 0.45, 14)), pantsMat);
    thigh.scale.set(1.06, 1, 1.04);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.128, 0.088, 0.41, 14)), pantsMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.1, 0.065, 0.22)), sashMat);
    foot.position.set(0, -0.43, 0.045);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const setOverdrive = (intensity: number) => {
    const cl = Math.max(0, Math.min(2, intensity));
    eyeGlowMat.emissiveIntensity = (isShadow ? 1.8 : 0.45) + cl * 2.2;
    slotGlowMat.emissiveIntensity = 1.9 + cl * 1.4;
    auraMat.opacity = Math.min(0.85, (isShadow ? 0.35 : 0.25) + cl * 0.32);
    auraRing.scale.setScalar(1 + cl * 0.45);
  };

  const setHitFlash = (flash: number) => {
    const f = Math.max(0, Math.min(1, flash));
    shirtMat.emissive.setHex(f > 0.05 ? 0xdc2626 : isShadow ? 0x28081e : 0x05060a);
    shirtMat.emissiveIntensity = f > 0.05 ? 0.4 + f * 0.8 : isShadow ? 0.4 : 0.1;
  };

  const setGunVisible = (visible: boolean) => {
    gunGroup.visible = visible;
  };

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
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
    spearGroup,
    gunGroup,
    wormGroup,
    auraRing,
    eyeGlintLeft,
    eyeGlintRight,
    setOverdrive,
    setHitFlash,
    setGunVisible,
    dispose,
  };
}
