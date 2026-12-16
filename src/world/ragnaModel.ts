import * as THREE from 'three';

export type RagnaRigVariant = 'boss' | 'shadow';

export interface RagnaRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftChainWhip: THREE.Group;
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
 * Builds RAGNA's colossal cracked obsidian greatsword wrapped in iron chains
 * and pulsing crimson energy fissures.
 */
export function createRagnaWeaponMesh(
  regGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  regMat: <T extends THREE.Material>(m: T) => T,
  variant: RagnaRigVariant,
): { weapon: THREE.Group; chainTrail: THREE.Group; edgeMat: THREE.MeshStandardMaterial } {
  const weapon = new THREE.Group();

  const obsidianMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x111018,
      roughness: 0.3,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.45,
      emissive: new THREE.Color(0x1a0308),
      emissiveIntensity: 0.3,
    }),
  );
  const edgeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2a4b,
      emissive: new THREE.Color(0xe11d48),
      emissiveIntensity: 2.55,
      roughness: 0.14,
      metalness: 0.4,
      toneMapped: false,
    }),
  );
  const ironChainMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x525866,
      roughness: 0.28,
      metalness: 0.94,
      envMapIntensity: 1.5,
    }),
  );
  const gripMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d090f,
      roughness: 0.78,
      metalness: 0.14,
    }),
  );

  // Heavy two-handed grip extending backward/forward along +Z in hand local space
  const hilt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.62, 10)), gripMat);
  hilt.rotation.x = Math.PI * 0.5;
  hilt.position.z = 0.04;
  weapon.add(hilt);

  // Spiked jagged cross-guard
  const guard = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.54, 0.11, 0.12)), obsidianMat);
  guard.position.z = 0.36;
  weapon.add(guard);

  for (const side of [-1, 1]) {
    const guardFang = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.045, 0.2, 4)), ironChainMat);
    guardFang.position.set(side * 0.29, 0, 0.42);
    guardFang.rotation.z = -side * Math.PI * 0.35;
    guardFang.rotation.x = Math.PI * 0.18;
    weapon.add(guardFang);
  }

  const guardCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.075, 0)), edgeMat);
  guardCore.position.set(0, 0, 0.37);
  weapon.add(guardCore);

  // Colossal broad cracked slab greatsword blade (+Z)
  const mainBlade = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.28, 0.065, 1.85)), obsidianMat);
  mainBlade.position.z = 1.32;
  weapon.add(mainBlade);

  // Beveled edge plates + heavy tip
  const bladeTip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.19, 0.48, 4)), obsidianMat);
  bladeTip.rotation.x = Math.PI * 0.5;
  bladeTip.rotation.z = Math.PI * 0.25;
  bladeTip.scale.set(1.0, 1.0, 0.32);
  bladeTip.position.z = 2.48;
  weapon.add(bladeTip);

  // Pulsing crimson energy spine & jagged crack veins across the colossal blade
  const crimsonSpine = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.042, 0.082, 1.78)), edgeMat);
  crimsonSpine.position.z = 1.32;
  weapon.add(crimsonSpine);

  for (let k = 0; k < 6; k++) {
    const side = k % 2 === 0 ? 1 : -1;
    const crack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.14, 0.084, 0.026)), edgeMat);
    crack.position.set(side * 0.065, 0, 0.62 + k * 0.26);
    crack.rotation.y = side * 0.48;
    weapon.add(crack);
  }

  // Heavy iron chains wrapped around lower blade
  for (let w = 0; w < 3; w++) {
    const wrap = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.165, 0.02, 6, 16)), ironChainMat);
    wrap.position.set(0, 0, 0.55 + w * 0.22);
    wrap.rotation.y = (w % 2 === 0 ? 1 : -1) * 0.28;
    weapon.add(wrap);
  }

  // Pommel ring + trailing heavy chains
  const pommelRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.085, 0.022, 8, 16)), ironChainMat);
  pommelRing.position.z = -0.28;
  weapon.add(pommelRing);

  const chainTrail = new THREE.Group();
  chainTrail.position.z = -0.34;
  const linkGeo = regGeo(new THREE.TorusGeometry(0.056, 0.017, 6, 12));
  for (let i = 0; i < 8; i++) {
    const link = new THREE.Mesh(linkGeo, ironChainMat);
    link.position.set(Math.sin(i * 0.6) * 0.02, -i * 0.06, -i * 0.095);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI * 0.5;
    chainTrail.add(link);
  }
  weapon.add(chainTrail);

  return { weapon, chainTrail, edgeMat };
}

/**
 * Builds a floating 3D RAGNA TOKEN medallion with glowing crimson core & golden hex rim.
 */
export function createRagnaTokenMesh(
  regGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  regMat: <T extends THREE.Material>(m: T) => T,
): THREE.Group {
  const token = new THREE.Group();
  const goldRimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.6,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );
  const crimsonCoreMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: new THREE.Color(0xe11d48),
      emissiveIntensity: 2.3,
      roughness: 0.16,
      metalness: 0.35,
      toneMapped: false,
    }),
  );
  const obsidianBodyMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x160a14,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const coinBody = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 6)), obsidianBodyMat);
  coinBody.rotation.x = Math.PI * 0.5;
  token.add(coinBody);

  const rim = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.56, 0.055, 8, 6)), goldRimMat);
  token.add(rim);

  const coreGem = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.28, 0)), crimsonCoreMat);
  coreGem.scale.set(1, 1, 0.55);
  token.add(coreGem);

  const orbitRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.72, 0.022, 6, 24)), crimsonCoreMat);
  orbitRing.rotation.x = 0.45;
  token.add(orbitRing);

  return token;
}

/**
 * Builds the terrifying giant monster RAGNA rig:
 * - Towering beast-armored silhouette completely distinct from all other bosses
 * - Flowing silver hair
 * - Piercing glowing red eyes & horned obsidian skull-helm
 * - Cracked obsidian-black armor laced with pulsing crimson energy fissures
 * - Massive iron chains draped across torso & dangling from left gauntlet
 * - Colossal chained crimson greatsword in right hand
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
      color: 0x211920,
      roughness: 0.72,
      metalness: 0.25,
      emissive: new THREE.Color(0x16040a),
      emissiveIntensity: 0.25,
    }),
  );
  const obsidianArmorMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x131218,
      roughness: 0.3,
      metalness: 0.86,
      clearcoat: 0.34,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.45,
      emissive: new THREE.Color(0x1f050c),
      emissiveIntensity: 0.24,
    }),
  );
  const darkPlateMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1b24,
      roughness: 0.36,
      metalness: 0.78,
      envMapIntensity: 1.3,
    }),
  );
  const silverHairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      roughness: 0.24,
      metalness: 0.58,
      emissive: new THREE.Color(0x64748b),
      emissiveIntensity: 0.38,
      envMapIntensity: 1.35,
    }),
  );
  const chainMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c6475,
      roughness: 0.26,
      metalness: 0.94,
      emissive: new THREE.Color(0x1e293b),
      emissiveIntensity: 0.22,
      envMapIntensity: 1.5,
    }),
  );
  const glowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2442,
      emissive: new THREE.Color(0xe11d48),
      emissiveIntensity: 3.1,
      roughness: 0.14,
      toneMapped: false,
    }),
  );
  const hornMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x09060b,
      roughness: 0.24,
      metalness: 0.54,
      clearcoat: 0.38,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35,
      emissive: new THREE.Color(0x7f1d1d),
      emissiveIntensity: 0.32,
    }),
  );

  let auraRing: THREE.Mesh | null = null;
  if (isShadow) {
    const auraMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0x160a14,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    auraRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.62, 0.96, 30)), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.04;
    root.add(auraRing);
  }

  let auraLight: THREE.PointLight | null = null;
  if (!isShadow) {
    auraLight = new THREE.PointLight(0xf43f5e, 3.2, 20, 1.4);
    auraLight.position.set(0, 2.1, 0.35);
    root.add(auraLight);
  }

  const hips = new THREE.Group();
  hips.position.y = 1.08;
  root.add(hips);

  const pelvis = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.5, 0.22, 0.32)), obsidianArmorMat);
  const beltChain = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.32, 0.036, 8, 20)), chainMat);
  beltChain.rotation.x = Math.PI * 0.5;
  beltChain.scale.set(1.0, 0.65, 1.0);
  const beltCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.085, 0)), glowMat);
  beltCore.position.set(0, 0.02, 0.18);
  hips.add(pelvis, beltChain, beltCore);

  // Jagged armored war tassets
  for (const side of [-1, 1]) {
    const tasset = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.2, 0.42, 0.28)), darkPlateMat);
    tasset.position.set(side * 0.26, -0.18, 0);
    tasset.rotation.z = -side * 0.16;
    const tassetCrack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.03, 0.3, 0.295)), glowMat);
    tassetCrack.position.set(side * 0.26, -0.18, 0);
    tassetCrack.rotation.z = -side * 0.16;
    hips.add(tasset, tassetCrack);
  }

  // Broad towering monster torso with cracked black armor & crimson fissure veins
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const abdomen = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.44, 0.3, 0.28)), skinMat);
  abdomen.position.y = 0.16;
  const abCore = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.1, 0.22, 0.3)), glowMat);
  abCore.position.y = 0.16;

  // Split cracked chest carapace revealing crimson energy inside
  const chestCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.145, 0)), glowMat);
  chestCore.position.set(0, 0.48, 0.16);
  const chestPlateL = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.34, 0.46, 0.38)), obsidianArmorMat);
  chestPlateL.position.set(-0.18, 0.48, 0.01);
  chestPlateL.rotation.z = 0.07;
  const chestPlateR = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.34, 0.46, 0.38)), obsidianArmorMat);
  chestPlateR.position.set(0.18, 0.48, 0.01);
  chestPlateR.rotation.z = -0.07;

  // Armor fissure veins across chest
  for (const side of [-1, 1]) {
    const fissure = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.24, 0.028, 0.4)), glowMat);
    fissure.position.set(side * 0.17, 0.52, 0.01);
    fissure.rotation.z = side * 0.42;
    const fissureLower = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.18, 0.022, 0.4)), glowMat);
    fissureLower.position.set(side * 0.19, 0.37, 0.01);
    fissureLower.rotation.z = -side * 0.3;
    torso.add(fissure, fissureLower);
  }

  // Heavy diagonal iron chains crisscrossing the chest
  const linkGeo = regGeo(new THREE.TorusGeometry(0.055, 0.018, 6, 12));
  for (let c = 0; c < 9; c++) {
    const t = c / 8;
    const link = new THREE.Mesh(linkGeo, chainMat);
    link.position.set(THREE.MathUtils.lerp(-0.34, 0.34, t), THREE.MathUtils.lerp(0.68, 0.25, t), 0.21);
    link.rotation.y = c % 2 === 0 ? 0.3 : Math.PI * 0.5;
    torso.add(link);
  }
  for (let c = 0; c < 7; c++) {
    const t = c / 6;
    const link = new THREE.Mesh(linkGeo, chainMat);
    link.position.set(THREE.MathUtils.lerp(0.32, -0.32, t), THREE.MathUtils.lerp(0.68, 0.3, t), -0.21);
    link.rotation.y = c % 2 === 0 ? 0.2 : Math.PI * 0.5;
    torso.add(link);
  }

  torso.add(abdomen, abCore, chestCore, chestPlateL, chestPlateR);

  // Dorsal jagged spines down the back
  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.06, 0.24 - i * 0.025, 4)), hornMat);
    spine.rotation.x = -Math.PI * 0.42;
    spine.position.set(0, 0.64 - i * 0.13, -0.24);
    torso.add(spine);
  }

  // Tattered dark monster cloak
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 0.68, -0.22);
  for (const offset of [-0.18, 0, 0.18]) {
    const strip = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.22, 1.15 - Math.abs(offset) * 0.4, 0.038)),
      darkPlateMat,
    );
    strip.position.set(offset, -0.56, 0);
    strip.rotation.x = 0.12;
    capeGroup.add(strip);
  }
  torso.add(capeGroup);

  // Monster Head: beast skull face, glowing fierce red eyes, curved obsidian horns & flowing SILVER HAIR
  const head = new THREE.Group();
  head.position.set(0, 0.78, 0.04);
  torso.add(head);

  const cranium = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.32, 0.34, 0.32)), skinMat);
  cranium.position.y = 0.16;
  const browRidge = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.34, 0.09, 0.34)), obsidianArmorMat);
  browRidge.position.set(0, 0.24, 0.02);
  browRidge.rotation.x = 0.14;
  const jawArm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.29, 0.12, 0.33)), obsidianArmorMat);
  jawArm.position.set(0, 0.04, 0.03);
  head.add(cranium, browRidge, jawArm);

  // Glowing piercing red eyes
  const eyeGeo = regGeo(new THREE.BoxGeometry(0.088, 0.032, 0.04));
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.076, 0.17, 0.168);
  eyeL.rotation.z = -0.22;
  const eyeR = new THREE.Mesh(eyeGeo, glowMat);
  eyeR.position.set(0.076, 0.17, 0.168);
  eyeR.rotation.z = 0.22;
  head.add(eyeL, eyeR);

  // Swept monster horns
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.068, 0.32, 5)), hornMat);
    hornBase.position.set(side * 0.16, 0.32, 0.02);
    hornBase.rotation.z = -side * 0.68;
    hornBase.rotation.x = -0.25;
    const hornTip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.04, 0.26, 5)), glowMat);
    hornTip.position.set(side * 0.27, 0.45, -0.05);
    hornTip.rotation.z = -side * 0.35;
    hornTip.rotation.x = -0.4;
    head.add(hornBase, hornTip);
  }

  // Wild flowing SILVER HAIR mane cascading down the back & framing the face
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.26, -0.04);
  head.add(hairGroup);

  const hairCrown = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.21, 10, 8)), silverHairMat);
  hairCrown.scale.set(1.05, 0.72, 1.12);
  hairCrown.position.set(0, 0.06, -0.02);
  hairGroup.add(hairCrown);

  // Spiked forward/side silver locks
  for (let i = -3; i <= 3; i++) {
    const spike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.062, 0.38 - Math.abs(i) * 0.03, 4)), silverHairMat);
    spike.position.set(i * 0.065, 0.04, -0.14 - (3 - Math.abs(i)) * 0.02);
    spike.rotation.x = -Math.PI * 0.68;
    spike.rotation.z = -i * 0.14;
    hairGroup.add(spike);
  }
  // Long cascading back mane of silver hair
  for (let i = -2; i <= 2; i++) {
    const mane = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.095, 0.62 - Math.abs(i) * 0.06, 0.055)), silverHairMat);
    mane.position.set(i * 0.085, -0.24, -0.16);
    mane.rotation.x = 0.22;
    mane.rotation.z = -i * 0.08;
    hairGroup.add(mane);
  }

  // Massive spiked cracked pauldrons + heavy arms + chained left gauntlet + greatsword right hand
  const leftChainWhip = new THREE.Group();
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.46, 0.6, 0);

    const pauldron = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.32, 0.26, 0.32)), obsidianArmorMat);
    pauldron.rotation.z = -side * 0.22;
    const pauldronGlow = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.335, 0.03, 0.335)), glowMat);
    pauldronGlow.rotation.z = -side * 0.22;
    const spike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.065, 0.3, 4)), hornMat);
    spike.position.set(side * 0.12, 0.2, 0);
    spike.rotation.z = -side * 0.55;

    const upperArm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.18, 0.38, 0.19)), skinMat);
    upperArm.position.y = -0.19;

    const elbow = new THREE.Group();
    elbow.position.y = -0.38;

    const forearm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.19, 0.4, 0.21)), obsidianArmorMat);
    forearm.position.y = -0.19;
    const forearmCrack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.205, 0.24, 0.03)), glowMat);
    forearmCrack.position.y = -0.19;

    shoulder.add(pauldron, pauldronGlow, spike, upperArm, elbow);
    elbow.add(forearm, forearmCrack);

    if (side === -1) {
      // Heavy iron chains coiled around left forearm + long dangling whip chain
      for (let w = 0; w < 3; w++) {
        const coil = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.135, 0.02, 6, 14)), chainMat);
        coil.position.y = -0.1 - w * 0.095;
        coil.rotation.x = Math.PI * 0.45;
        elbow.add(coil);
      }
      leftChainWhip.position.set(0, -0.38, 0.06);
      const whipLinkGeo = regGeo(new THREE.TorusGeometry(0.052, 0.015, 6, 10));
      for (let c = 0; c < 9; c++) {
        const l = new THREE.Mesh(whipLinkGeo, chainMat);
        l.position.set(0, -c * 0.065, c * 0.02);
        l.rotation.y = c % 2 === 0 ? 0 : Math.PI * 0.5;
        leftChainWhip.add(l);
      }
      const whipHook = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.055, 0.18, 4)), glowMat);
      whipHook.rotation.x = Math.PI;
      whipHook.position.set(0, -9 * 0.065 - 0.04, 9 * 0.02);
      leftChainWhip.add(whipHook);
      elbow.add(leftChainWhip);
    }

    torso.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const { weapon, chainTrail, edgeMat } = createRagnaWeaponMesh(regGeo, regMat, variant);
  weapon.position.set(0, -0.38, 0.06);
  rightArm.elbow.add(weapon);

  // Heavy articulated legs (for massive surprise ambush kick & ground stomps)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, -0.06, 0);
    const thigh = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.21, 0.48, 0.22)), obsidianArmorMat);
    thigh.position.y = -0.24;

    const knee = new THREE.Group();
    knee.position.y = -0.48;
    const shin = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.19, 0.5, 0.21)), darkPlateMat);
    shin.position.y = -0.25;
    const shinCrack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.032, 0.34, 0.22)), glowMat);
    shinCrack.position.y = -0.24;
    const kneeSpike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.065, 0.18, 4)), hornMat);
    kneeSpike.rotation.x = Math.PI * 0.35;
    kneeSpike.position.set(0, 0.02, 0.13);
    const boot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.22, 0.12, 0.3)), obsidianArmorMat);
    boot.position.set(0, -0.48, 0.05);

    hip.add(thigh, knee);
    knee.add(shin, shinCrack, kneeSpike, boot);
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
    const pulse = Math.sin(timeSec * 10) * 0.45 * clamped;
    glowMat.emissiveIntensity = 2.6 + clamped * 1.9 + pulse;
    edgeMat.emissiveIntensity = 2.2 + clamped * 1.7 + pulse * 0.8;
    if (auraLight) {
      auraLight.intensity = 2.6 + clamped * 2.5;
    }
  };

  const setFlash = (amount: number) => {
    const f = Math.max(0, Math.min(1, amount));
    obsidianArmorMat.emissive.setHex(f > 0.05 ? 0xffffff : 0x1f050c);
    obsidianArmorMat.emissiveIntensity = f > 0.05 ? 0.8 * f : 0.22;
    darkPlateMat.emissive.setHex(f > 0.05 ? 0xffccd5 : 0x000000);
    darkPlateMat.emissiveIntensity = f > 0.05 ? 0.65 * f : 0;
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
    hairGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftChainWhip,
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
