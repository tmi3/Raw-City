import * as THREE from 'three';

export type RagnaRigVariant = 'boss' | 'shadow';

export interface RagnaRig {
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
  chainTrail: THREE.Group;
  capeGroup: THREE.Group;
  auraRing: THREE.Mesh | null;
  auraLight: THREE.PointLight | null;
  setWeaponDrawn: (drawn: boolean) => void;
  setOverdrive: (intensity: number, timeSec?: number) => void;
  setFlash: (amount: number) => void;
  dispose: () => void;
}

/**
 * Toji-inspired Inverted Spear of Heaven + armored chain links.
 */
export function createRagnaWeaponMesh(
  regGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  regMat: <T extends THREE.Material>(m: T) => T,
  variant: RagnaRigVariant,
): { weapon: THREE.Group; chainTrail: THREE.Group; edgeMat: THREE.MeshStandardMaterial } {
  const weapon = new THREE.Group();

  const steelMat = regMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'shadow' ? 0x1e293b : 0xdbeafe,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(variant === 'shadow' ? 0x3b0764 : 0x450a0a),
      emissiveIntensity: 0.35,
    }),
  );
  const edgeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'shadow' ? 0xf43f5e : 0xfb7185,
      emissive: new THREE.Color(variant === 'shadow' ? 0xe11d48 : 0xf43f5e),
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.65,
      toneMapped: false,
    }),
  );
  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );
  const gripMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x120d16,
      roughness: 0.85,
      metalness: 0.12,
    }),
  );

  // Wrapped spear-hilt
  const hilt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.44, 10)), gripMat);
  hilt.rotation.x = Math.PI * 0.5;
  hilt.position.z = 0.06;
  weapon.add(hilt);

  // Heavy gold-bronze cross-guard collar
  const guard = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.24, 0.06, 0.085)), goldMat);
  guard.position.z = 0.28;
  weapon.add(guard);

  // Primary twin-forked Inverted Spear blade extending forward (+Z)
  const mainSpine = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.045, 0.03, 0.96)), steelMat);
  mainSpine.position.z = 0.78;
  weapon.add(mainSpine);

  const bladeTip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.075, 0.26, 4)), steelMat);
  bladeTip.rotation.x = Math.PI * 0.5;
  bladeTip.rotation.z = Math.PI * 0.25;
  bladeTip.position.z = 1.36;
  weapon.add(bladeTip);

  // Characteristic reverse-hooked second prong & glowing crimson fuller edge
  const reverseProng = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.11, 0.025, 0.52)), steelMat);
  reverseProng.position.set(0.075, 0, 0.68);
  reverseProng.rotation.y = 0.22;
  weapon.add(reverseProng);

  const prongHook = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.045, 0.18, 4)), edgeMat);
  prongHook.rotation.x = -Math.PI * 0.55;
  prongHook.position.set(0.145, 0, 0.43);
  weapon.add(prongHook);

  const glowEdge = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.016, 0.036, 0.92)), edgeMat);
  glowEdge.position.set(-0.025, 0, 0.78);
  weapon.add(glowEdge);

  // Pommel ring + trailing dark chain links
  const pommelRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.062, 0.014, 8, 16)), goldMat);
  pommelRing.position.z = -0.18;
  weapon.add(pommelRing);

  const chainTrail = new THREE.Group();
  chainTrail.position.z = -0.22;
  const linkGeo = regGeo(new THREE.TorusGeometry(0.038, 0.011, 6, 12));
  for (let i = 0; i < 6; i++) {
    const link = new THREE.Mesh(linkGeo, i % 2 === 0 ? steelMat : goldMat);
    link.position.set(0, -i * 0.045, -i * 0.07);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI * 0.5;
    chainTrail.add(link);
  }
  weapon.add(chainTrail);

  return { weapon, chainTrail, edgeMat };
}

/**
 * Builds the RAGNA hybrid warrior rig:
 * Humanoid warrior proportions + monster horns/claws/dorsal spines + dark crimson heavy armor.
 */
export function createRagnaRig(options?: { variant?: RagnaRigVariant }): RagnaRig {
  const variant: RagnaRigVariant = options?.variant ?? 'boss';
  const isShadow = variant === 'shadow';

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

  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x160a1f : 0xc8a99e,
      roughness: 0.65,
      metalness: 0.08,
      emissive: new THREE.Color(isShadow ? 0x3b0764 : 0x1c080a),
      emissiveIntensity: isShadow ? 0.45 : 0.12,
    }),
  );
  const armorMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x0b0714 : 0x1d1c26,
      roughness: 0.34,
      metalness: 0.78,
      emissive: new THREE.Color(isShadow ? 0x581c87 : 0x280710),
      emissiveIntensity: isShadow ? 0.42 : 0.2,
    }),
  );
  const crimsonArmorMat = regMat(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x4c0519 : 0x6b1022,
      roughness: 0.38,
      metalness: 0.65,
      emissive: new THREE.Color(0x9f1239),
      emissiveIntensity: 0.48,
    }),
  );
  const goldTrimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.88,
      emissive: new THREE.Color(0x78350f),
      emissiveIntensity: 0.4,
    }),
  );
  const glowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: new THREE.Color(0xf43f5e),
      emissiveIntensity: 2.8,
      roughness: 0.18,
      toneMapped: false,
    }),
  );
  const hornMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f0b12,
      roughness: 0.32,
      metalness: 0.45,
      emissive: new THREE.Color(0x881337),
      emissiveIntensity: 0.32,
    }),
  );

  let auraRing: THREE.Mesh | null = null;
  if (isShadow) {
    const auraMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    auraRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.55, 0.84, 28)), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.04;
    root.add(auraRing);
  }

  let auraLight: THREE.PointLight | null = null;
  if (!isShadow) {
    auraLight = new THREE.PointLight(0xf43f5e, 2.4, 14, 1.5);
    auraLight.position.set(0, 1.85, 0.25);
    root.add(auraLight);
  }

  const hips = new THREE.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const pelvis = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.42, 0.18, 0.26)), armorMat);
  const beltBuckle = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.075, 0)), glowMat);
  beltBuckle.position.set(0, 0.02, 0.14);
  hips.add(pelvis, beltBuckle);

  // Shredded war skirt / tassets
  const tassetL = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.16, 0.34, 0.24)), crimsonArmorMat);
  tassetL.position.set(-0.22, -0.14, 0);
  tassetL.rotation.z = 0.12;
  const tassetR = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.16, 0.34, 0.24)), crimsonArmorMat);
  tassetR.position.set(0.22, -0.14, 0);
  tassetR.rotation.z = -0.12;
  hips.add(tassetL, tassetR);

  // Torso (broad armored warrior chest + beast core + dorsal spines)
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  const abdomen = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.38, 0.26, 0.24)), skinMat);
  abdomen.position.y = 0.14;
  const chestPlate = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.56, 0.4, 0.32)), armorMat);
  chestPlate.position.y = 0.42;
  const chestTrim = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.58, 0.08, 0.33)), goldTrimMat);
  chestTrim.position.y = 0.56;
  const chestCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.095, 0)), glowMat);
  chestCore.position.set(0, 0.42, 0.17);
  torso.add(abdomen, chestPlate, chestTrim, chestCore);

  // Beast dorsal spines down the back
  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.045, 0.18 - i * 0.02, 4)), hornMat);
    spine.rotation.x = -Math.PI * 0.42;
    spine.position.set(0, 0.56 - i * 0.12, -0.2);
    torso.add(spine);
  }

  // Shredded abyssal war cape
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 0.62, -0.18);
  const capePanel = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.56, 1.05, 0.04)), crimsonArmorMat);
  capePanel.position.y = -0.52;
  capePanel.rotation.x = 0.1;
  capeGroup.add(capePanel);
  torso.add(capeGroup);

  // Head: armored human-beast helm with curved horns & glowing visor eyes
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  torso.add(head);

  const skull = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.28, 0.3, 0.28)), armorMat);
  skull.position.y = 0.14;
  const jawGuard = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.26, 0.11, 0.29)), crimsonArmorMat);
  jawGuard.position.set(0, 0.04, 0.02);
  head.add(skull, jawGuard);

  const eyeGeo = regGeo(new THREE.BoxGeometry(0.075, 0.028, 0.03));
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.068, 0.16, 0.145);
  eyeL.rotation.z = -0.16;
  const eyeR = new THREE.Mesh(eyeGeo, glowMat);
  eyeR.position.set(0.068, 0.16, 0.145);
  eyeR.rotation.z = 0.16;
  head.add(eyeL, eyeR);

  // Curved monster horns
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.055, 0.28, 6)), hornMat);
    hornBase.position.set(side * 0.15, 0.28, 0.02);
    hornBase.rotation.z = -side * 0.62;
    hornBase.rotation.x = 0.25;
    const hornTip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.036, 0.22, 6)), glowMat);
    hornTip.position.set(side * 0.25, 0.4, 0.08);
    hornTip.rotation.z = -side * 0.25;
    hornTip.rotation.x = 0.4;
    head.add(hornBase, hornTip);
  }

  // Shoulders + Arms (massive spiked beast pauldrons + clawed left arm + spear right arm)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.37, 0.56, 0);

    const pauldron = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.165, 10, 8)), crimsonArmorMat);
    pauldron.scale.set(1.15, 0.9, 1.05);
    const pauldronSpike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.05, 0.22, 5)), goldTrimMat);
    pauldronSpike.position.set(side * 0.09, 0.15, 0);
    pauldronSpike.rotation.z = -side * 0.48;

    const upperArm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.14, 0.32, 0.15)), armorMat);
    upperArm.position.y = -0.16;

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;

    const forearm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.14, 0.34, 0.16)), crimsonArmorMat);
    forearm.position.y = -0.16;

    shoulder.add(pauldron, pauldronSpike, upperArm, elbow);
    elbow.add(forearm);

    if (side === -1) {
      // Beast claw gauntlet on left arm
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.018, 0.14, 4)), glowMat);
        claw.rotation.x = Math.PI;
        claw.position.set(c * 0.036, -0.38, 0.05);
        elbow.add(claw);
      }
    }

    torso.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const { weapon, chainTrail, edgeMat } = createRagnaWeaponMesh(regGeo, regMat, variant);
  weapon.position.set(0, -0.32, 0.05);
  rightArm.elbow.add(weapon);

  // Legs
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, -0.06, 0);
    const thigh = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.17, 0.44, 0.18)), armorMat);
    thigh.position.y = -0.22;

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const shin = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.15, 0.46, 0.17)), crimsonArmorMat);
    shin.position.y = -0.23;
    const kneeGuard = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.065, 0)), goldTrimMat);
    kneeGuard.position.set(0, 0.02, 0.1);

    hip.add(thigh, knee);
    knee.add(shin, kneeGuard);
    hips.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const setWeaponDrawn = (drawn: boolean) => {
    weapon.visible = drawn;
  };

  const setOverdrive = (intensity: number, timeSec = 0) => {
    const clamped = Math.max(0, Math.min(2, intensity));
    glowMat.emissiveIntensity = 2.4 + clamped * 1.8 + Math.sin(timeSec * 12) * 0.35 * clamped;
    edgeMat.emissiveIntensity = 2.0 + clamped * 1.6;
    if (auraLight) {
      auraLight.intensity = 2.2 + clamped * 2.4;
    }
  };

  const setFlash = (amount: number) => {
    const f = Math.max(0, Math.min(1, amount));
    armorMat.emissive.setHex(f > 0.05 ? 0xffffff : isShadow ? 0x581c87 : 0x280710);
    armorMat.emissiveIntensity = f > 0.05 ? 0.75 * f : isShadow ? 0.42 : 0.2;
    crimsonArmorMat.emissive.setHex(f > 0.05 ? 0xffedd5 : 0x9f1239);
    crimsonArmorMat.emissiveIntensity = f > 0.05 ? 0.9 * f : 0.48;
  };

  const dispose = () => {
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
    weaponGroup: weapon,
    chainTrail,
    capeGroup,
    auraRing,
    auraLight,
    setWeaponDrawn,
    setOverdrive,
    setFlash,
    dispose,
  };
}
