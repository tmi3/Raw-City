import * as THREE from 'three';

export type ItachiModelVariant = 'boss' | 'shadow-m-plus' | 'shadow-m-plus-plus';

export interface ItachiRig {
  root: THREE.Group;
  susanooGroup: THREE.Group;
  totsukaSwordGroup: THREE.Group;
  yataMirrorGroup: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  headGroup: THREE.Group;
  setSusanooForm: (active: boolean) => void;
  setYataDefense: (active: boolean) => void;
  setHitFlash: (amount: number) => void;
  updateAnimation: (
    dt: number,
    elapsed: number,
    opts: {
      isMoving: boolean;
      attackPulse: number;
      attackKind?: 'totsuka' | 'amaterasu' | 'tsukuyomi' | 'clones' | 'yata' | 'none';
      yataActive: boolean;
      tsukuyomiPulse?: number;
    },
  ) => void;
  dispose: () => void;
}

/**
 * Builds Itachi Uchiha enveloped inside his towering Dark Crimson Skeletal Susanoo,
 * faithfully matching the reference artwork:
 * - Warm ivory-gold skeletal skull, glowing crimson eye sockets, jagged jaw, collarbones,
 *   ball-and-socket shoulder joints, curved ribcage & skeletal arms/clawed fingers.
 * - Layered dark-crimson & burnt-orange chakra flame cloak/aureole.
 * - Central Akatsuki-cloaked Itachi Uchiha with low ponytail & Sharingan glow.
 * - Totsuka Sealing Sword (golden sake gourd + crimson-amber ethereal blade) in right hand.
 * - Yata Mirror ethereal defense shield mounted on left forearm.
 */
export function createItachiSusanooRig(options?: {
  variant?: ItachiModelVariant;
  scale?: number;
}): ItachiRig {
  const variant: ItachiModelVariant = options?.variant ?? 'boss';
  const isShadow = variant !== 'boss';
  const isMPlusPlus = variant === 'shadow-m-plus-plus';
  const defaultScale = variant === 'boss' ? 1.0 : isMPlusPlus ? 0.56 : 0.48;
  const rigScale = options?.scale ?? defaultScale;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const flashables: Array<{ mat: THREE.MeshStandardMaterial; baseColor: THREE.Color; baseEmissive: THREE.Color }> = [];

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    if (m instanceof THREE.MeshStandardMaterial) {
      flashables.push({
        mat: m,
        baseColor: m.color.clone(),
        baseEmissive: m.emissive.clone(),
      });
    }
    return m;
  };

  const root = new THREE.Group();
  root.scale.setScalar(rigScale);

  // Palette matching reference art
  const boneMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? (isMPlusPlus ? 0xf7dca4 : 0xebd19c) : 0xf4dfb0,
      emissive: new THREE.Color(isMPlusPlus ? 0x9a3412 : 0x5c1d0c),
      emissiveIntensity: isMPlusPlus ? 0.55 : 0.34,
      roughness: 0.42,
      metalness: 0.14,
    }),
  );
  const boneShadeMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xb98a4a,
      emissive: new THREE.Color(0x451208),
      emissiveIntensity: 0.25,
      roughness: 0.52,
      metalness: 0.18,
    }),
  );
  const socketVoidMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x220406,
      emissive: new THREE.Color(0x991b1b),
      emissiveIntensity: 0.9,
      roughness: 0.35,
    }),
  );
  const crimsonSocketGlowMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(isMPlusPlus ? 0xff4500 : 0xdc2626),
      emissiveIntensity: isMPlusPlus ? 2.8 : 2.2,
      roughness: 0.15,
      toneMapped: false,
    }),
  );
  const chakraOuterFlameMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: new THREE.Color(0xb91c1c),
      emissiveIntensity: isMPlusPlus ? 1.55 : 1.2,
      roughness: 0.3,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const chakraInnerFlameMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: isMPlusPlus ? 2.0 : 1.6,
      roughness: 0.22,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Akatsuki cloak & Itachi character materials
  const akatsukiCloakMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: isShadow ? 0x09070d : 0x111116,
      emissive: new THREE.Color(isShadow ? 0x2a0610 : 0x0a0406),
      emissiveIntensity: isShadow ? 0.55 : 0.22,
      roughness: 0.7,
      metalness: 0.08,
      sheen: 0.48,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x991b1b),
      side: THREE.DoubleSide,
    }),
  );
  const akatsukiLiningMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: new THREE.Color(0x7f1d1d),
      emissiveIntensity: 0.55,
      roughness: 0.48,
      sheen: 0.35,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xf87171),
      side: THREE.DoubleSide,
    }),
  );
  const skinMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x9e8991 : 0xe3c3ae,
      emissive: new THREE.Color(isShadow ? 0x3b0714 : 0x000000),
      emissiveIntensity: isShadow ? 0.4 : 0,
      roughness: 0.58,
    }),
  );
  const hairMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x14141a,
      roughness: 0.64,
      metalness: 0.16,
    }),
  );

  // Totsuka + Yata Mirror Materials
  const gourdMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0xd99b3d,
      emissive: new THREE.Color(0x7c2d12),
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.82,
      clearcoat: 0.4,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.45,
    }),
  );
  const totsukaBladeMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xff6b2c,
      emissive: new THREE.Color(0xea580c),
      emissiveIntensity: isMPlusPlus ? 2.85 : 2.35,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      roughness: 0.14,
      toneMapped: false,
    }),
  );
  const totsukaCoreMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 2.9,
      roughness: 0.1,
      toneMapped: false,
    }),
  );
  const yataMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 1.9,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      roughness: 0.15,
      toneMapped: false,
    }),
  );
  const yataRimMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 2.4,
      roughness: 0.15,
      toneMapped: false,
    }),
  );

  // =========================================================================
  // 1. CENTRAL ITACHI UCHIHA (AKATSUKI CLOAK)
  // =========================================================================
  const itachiGroup = new THREE.Group();
  root.add(itachiGroup);

  // Legs & shinobi sandals
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.11, 0.09, 0.86, 10)), akatsukiCloakMat);
    leg.position.set(side * 0.15, 0.48, 0);
    const sandal = new THREE.Mesh(regG(new THREE.BoxGeometry(0.14, 0.08, 0.28)), hairMat);
    sandal.position.set(side * 0.15, 0.04, 0.05);
    itachiGroup.add(leg, sandal);
  }

  // Flowing Akatsuki cloak coat with red interior lining & high collar
  const cloakBody = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.28, 0.56, 1.38, 16, 1, true)),
    akatsukiCloakMat,
  );
  cloakBody.position.set(0, 1.02, 0);
  cloakBody.castShadow = true;

  const cloakLining = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.27, 0.53, 1.36, 16, 1, true)),
    akatsukiLiningMat,
  );
  cloakLining.position.set(0, 1.02, 0);

  const highCollar = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 14, 1, true, -Math.PI * 0.8, Math.PI * 1.6)),
    akatsukiCloakMat,
  );
  highCollar.position.set(0, 1.72, -0.02);

  // Red Akatsuki clouds painted on front/sides
  for (const [cx, cy, cz, ry] of [
    [-0.18, 1.15, 0.38, 0.35],
    [0.24, 0.82, 0.42, -0.25],
    [-0.28, 0.68, -0.32, 2.7],
    [0.22, 1.25, -0.34, -2.6],
  ]) {
    const cloud = new THREE.Mesh(regG(new THREE.SphereGeometry(0.1, 8, 6)), akatsukiLiningMat);
    cloud.scale.set(1.4, 0.72, 0.25);
    cloud.position.set(cx, cy, cz);
    cloud.rotation.y = ry;
    itachiGroup.add(cloud);
  }

  itachiGroup.add(cloakBody, cloakLining, highCollar);

  // Itachi Head + Sharingan + Hair/Ponytail
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.78, 0);
  itachiGroup.add(headGroup);

  const neck = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.085, 0.095, 0.16, 10)), skinMat);
  neck.position.set(0, -0.04, 0);
  const face = new THREE.Mesh(regG(new THREE.SphereGeometry(0.19, 14, 12)), skinMat);
  face.scale.set(0.92, 1.06, 0.96);
  face.position.set(0, 0.1, 0);

  const hairCrown = new THREE.Mesh(regG(new THREE.SphereGeometry(0.205, 14, 12)), hairMat);
  hairCrown.position.set(0, 0.14, -0.03);
  hairCrown.scale.set(0.98, 1.02, 1.04);

  // Forehead headband plate
  const headband = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.198, 0.198, 0.065, 14)), hairMat);
  headband.position.set(0, 0.2, 0.01);

  // Side face-framing bangs & low ponytail
  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(regG(new THREE.ConeGeometry(0.042, 0.34, 6)), hairMat);
    bang.position.set(side * 0.14, 0.03, 0.14);
    bang.rotation.x = 0.08;
    bang.rotation.z = side * 0.1;
    headGroup.add(bang);
  }
  const ponytail = new THREE.Mesh(regG(new THREE.ConeGeometry(0.07, 0.42, 8)), hairMat);
  ponytail.position.set(0, -0.05, -0.22);
  ponytail.rotation.x = 0.35;

  // Glowing Mangekyou Sharingan eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(regG(new THREE.SphereGeometry(0.025, 8, 8)), crimsonSocketGlowMat);
    eye.position.set(side * 0.065, 0.11, 0.175);
    eye.scale.set(1.2, 0.72, 0.5);
    headGroup.add(eye);
  }
  headGroup.add(neck, face, hairCrown, headband, ponytail);

  // =========================================================================
  // 2. DARK CRIMSON SKELETAL SUSANOO MANIFESTATION
  // =========================================================================
  const susanooGroup = new THREE.Group();
  root.add(susanooGroup);

  // Swirling layered crimson-orange chakra flame aura cloak around Susanoo
  const flamePlumes: THREE.Mesh[] = [];
  const plumeConfigs: Array<{ x: number; y: number; z: number; rx: number; rz: number; h: number; r: number; inner: boolean }> = [
    { x: 0, y: 3.1, z: -0.9, rx: -0.15, rz: 0, h: 4.8, r: 2.2, inner: false },
    { x: -1.65, y: 2.6, z: -0.5, rx: -0.1, rz: 0.28, h: 4.2, r: 1.45, inner: false },
    { x: 1.65, y: 2.6, z: -0.5, rx: -0.1, rz: -0.28, h: 4.2, r: 1.45, inner: false },
    { x: -1.1, y: 3.5, z: -0.85, rx: -0.12, rz: 0.18, h: 3.8, r: 1.25, inner: true },
    { x: 1.1, y: 3.5, z: -0.85, rx: -0.12, rz: -0.18, h: 3.8, r: 1.25, inner: true },
    { x: 0, y: 4.25, z: -0.7, rx: -0.06, rz: 0, h: 3.6, r: 1.65, inner: true },
  ];
  for (const cfg of plumeConfigs) {
    const plume = new THREE.Mesh(
      regG(new THREE.ConeGeometry(cfg.r, cfg.h, 7, 1, true)),
      cfg.inner ? chakraInnerFlameMat : chakraOuterFlameMat,
    );
    plume.position.set(cfg.x, cfg.y, cfg.z);
    plume.rotation.set(cfg.rx, 0, cfg.rz);
    susanooGroup.add(plume);
    flamePlumes.push(plume);
  }

  // Towering Skeletal Skull (hovering prominently behind/above Itachi, roaring)
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 3.85, -0.35);
  susanooGroup.add(skullGroup);

  const cranium = new THREE.Mesh(regG(new THREE.SphereGeometry(0.95, 18, 16)), boneMat);
  cranium.scale.set(0.96, 1.12, 1.05);
  cranium.position.set(0, 0.34, -0.05);
  cranium.castShadow = true;
  skullGroup.add(cranium);

  // Brow ridges & cheekbones
  const brow = new THREE.Mesh(regG(new THREE.BoxGeometry(1.52, 0.24, 0.42)), boneMat);
  brow.position.set(0, 0.3, 0.72);
  skullGroup.add(brow);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(regG(new THREE.BoxGeometry(0.42, 0.36, 0.56)), boneMat);
    cheek.position.set(side * 0.56, -0.05, 0.58);
    cheek.rotation.z = side * 0.22;
    skullGroup.add(cheek);

    // Deep hollow crimson glowing eye sockets
    const socket = new THREE.Mesh(regG(new THREE.SphereGeometry(0.24, 12, 10)), socketVoidMat);
    socket.scale.set(1.15, 0.92, 0.55);
    socket.position.set(side * 0.36, 0.08, 0.79);
    const socketGlow = new THREE.Mesh(regG(new THREE.SphereGeometry(0.155, 10, 10)), crimsonSocketGlowMat);
    socketGlow.scale.set(1.1, 0.85, 0.45);
    socketGlow.position.set(side * 0.36, 0.08, 0.85);
    skullGroup.add(socket, socketGlow);
  }

  // Nasal cavity & roaring upper/lower jaw with teeth
  const noseHole = new THREE.Mesh(regG(new THREE.ConeGeometry(0.12, 0.24, 4)), socketVoidMat);
  noseHole.position.set(0, -0.1, 0.88);
  skullGroup.add(noseHole);

  const upperJaw = new THREE.Mesh(regG(new THREE.BoxGeometry(0.86, 0.24, 0.56)), boneMat);
  upperJaw.position.set(0, -0.32, 0.62);
  const lowerJaw = new THREE.Mesh(regG(new THREE.BoxGeometry(0.76, 0.24, 0.62)), boneShadeMat);
  lowerJaw.position.set(0, -0.74, 0.54);
  lowerJaw.rotation.x = 0.22;
  skullGroup.add(upperJaw, lowerJaw);

  for (let t = -3; t <= 3; t++) {
    const uTooth = new THREE.Mesh(regG(new THREE.BoxGeometry(0.08, 0.14, 0.08)), boneMat);
    uTooth.position.set(t * 0.105, -0.45, 0.85);
    const lTooth = new THREE.Mesh(regG(new THREE.BoxGeometry(0.075, 0.13, 0.08)), boneMat);
    lTooth.position.set(t * 0.095, -0.63, 0.8);
    skullGroup.add(uTooth, lTooth);
  }

  // Susanoo Spine + Collarbones + Curved Protective Ribcage
  const spineCol = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.28, 0.34, 2.75, 10)), boneShadeMat);
  spineCol.position.set(0, 1.95, -0.55);
  susanooGroup.add(spineCol);

  for (const side of [-1, 1]) {
    const clavicle = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.13, 0.16, 1.65, 10)), boneMat);
    clavicle.position.set(side * 0.92, 2.78, 0.05);
    clavicle.rotation.z = side * 1.32;
    clavicle.rotation.y = -side * 0.22;
    susanooGroup.add(clavicle);
  }

  // 4 pairs of sweeping anatomical rib arches wrapping Itachi
  for (let r = 0; r < 4; r++) {
    const ribY = 2.45 - r * 0.52;
    const ribRadius = 1.48 - r * 0.14;
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(
        regG(new THREE.TorusGeometry(ribRadius, 0.115 - r * 0.01, 8, 18, Math.PI * 0.72)),
        r % 2 === 0 ? boneMat : boneShadeMat,
      );
      rib.position.set(0, ribY, -0.15);
      rib.rotation.x = Math.PI * 0.52;
      rib.rotation.z = side === 1 ? -0.45 : Math.PI + 0.45;
      if (side === -1) rib.scale.x = -1;
      susanooGroup.add(rib);
    }
  }

  // =========================================================================
  // 3. ARTICULATED BALL-AND-SOCKET SHOULDERS + ARMS + TOTSUKA + YATA MIRROR
  // =========================================================================
  const buildSkeletalArm = (side: 1 | -1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 1.92, 2.86, 0.05);
    susanooGroup.add(armPivot);

    // Ball-and-socket shoulder joint cap (signature detail from reference artwork!)
    const socketCup = new THREE.Mesh(regG(new THREE.TorusGeometry(0.36, 0.1, 8, 16)), boneShadeMat);
    socketCup.rotation.y = Math.PI / 2;
    const shoulderBall = new THREE.Mesh(regG(new THREE.SphereGeometry(0.34, 14, 12)), boneMat);
    const mechScrew = new THREE.Mesh(regG(new THREE.BoxGeometry(0.46, 0.09, 0.14)), boneShadeMat);
    mechScrew.position.set(side * 0.18, 0, 0.22);
    mechScrew.rotation.z = side * 0.55;
    armPivot.add(socketCup, shoulderBall, mechScrew);

    // Upper humerus bone
    const humerus = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.16, 0.14, 1.35, 10)), boneMat);
    humerus.position.set(side * 0.2, -0.78, 0.12);
    humerus.rotation.z = side * 0.22;
    humerus.rotation.x = -0.25;
    armPivot.add(humerus);

    // Elbow joint + armored skeletal forearm
    const elbowJoint = new THREE.Mesh(regG(new THREE.SphereGeometry(0.24, 12, 10)), boneShadeMat);
    elbowJoint.position.set(side * 0.38, -1.45, 0.34);
    armPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(regG(new THREE.BoxGeometry(0.34, 1.15, 0.38)), boneMat);
    forearm.position.set(side * 0.28, -1.85, 0.85);
    forearm.rotation.x = -0.92;
    armPivot.add(forearm);

    // Articulated skeletal hand & 4 bony fingers
    const handGroup = new THREE.Group();
    handGroup.position.set(side * 0.22, -2.18, 1.38);
    armPivot.add(handGroup);

    const palm = new THREE.Mesh(regG(new THREE.BoxGeometry(0.38, 0.24, 0.42)), boneMat);
    handGroup.add(palm);

    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.1;
      const finger = new THREE.Mesh(regG(new THREE.BoxGeometry(0.08, 0.11, 0.42)), boneMat);
      finger.position.set(fx, -0.04, 0.32);
      finger.rotation.x = 0.32;
      const clawTip = new THREE.Mesh(regG(new THREE.ConeGeometry(0.045, 0.18, 5)), crimsonSocketGlowMat);
      clawTip.rotation.x = Math.PI * 0.6;
      clawTip.position.set(fx, -0.11, 0.54);
      handGroup.add(finger, clawTip);
    }

    return { armPivot, forearm, handGroup };
  };

  // Right arm (viewer's left when facing camera -> side = -1 in +Z facing space, +X right hand)
  // Note: in engine character coordinates, facing is +Z, so character's RIGHT is -X!
  const rightArm = buildSkeletalArm(-1);
  const leftArm = buildSkeletalArm(1);

  // Totsuka Sword mounted in Susanoo's RIGHT hand (gourd + ethereal sealing flame blade)
  const totsukaSwordGroup = new THREE.Group();
  totsukaSwordGroup.position.set(0, 0.08, 0.28);
  totsukaSwordGroup.rotation.x = Math.PI * 0.36;
  rightArm.handGroup.add(totsukaSwordGroup);

  const gourdBottom = new THREE.Mesh(regG(new THREE.SphereGeometry(0.24, 14, 12)), gourdMat);
  gourdBottom.scale.set(1.0, 1.32, 1.0);
  gourdBottom.position.y = -0.32;
  const gourdTop = new THREE.Mesh(regG(new THREE.SphereGeometry(0.18, 14, 12)), gourdMat);
  gourdTop.position.y = 0.04;
  const gourdBand = new THREE.Mesh(regG(new THREE.TorusGeometry(0.19, 0.032, 8, 16)), crimsonSocketGlowMat);
  gourdBand.rotation.x = Math.PI / 2;
  gourdBand.position.y = -0.12;
  const gourdRing = new THREE.Mesh(regG(new THREE.TorusGeometry(0.32, 0.025, 8, 22)), totsukaCoreMat);
  gourdRing.position.y = 0.34;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.1, 0);
  bladeShape.quadraticCurveTo(-0.28, 0.8, -0.18, 1.65);
  bladeShape.quadraticCurveTo(-0.3, 2.35, -0.14, 3.1);
  bladeShape.lineTo(0, 3.85);
  bladeShape.quadraticCurveTo(0.2, 2.95, 0.14, 2.15);
  bladeShape.quadraticCurveTo(0.32, 1.3, 0.16, 0.55);
  bladeShape.lineTo(0.1, 0);
  bladeShape.closePath();

  const totsukaGeo = regG(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.06, bevelEnabled: false }));
  totsukaGeo.translate(0, 0.32, -0.03);
  const totsukaBladeMesh = new THREE.Mesh(totsukaGeo, totsukaBladeMat);

  const totsukaCoreGeo = regG(new THREE.ConeGeometry(0.11, 3.25, 6));
  const totsukaCoreMesh = new THREE.Mesh(totsukaCoreGeo, totsukaCoreMat);
  totsukaCoreMesh.position.y = 2.0;

  totsukaSwordGroup.add(gourdBottom, gourdTop, gourdBand, gourdRing, totsukaBladeMesh, totsukaCoreMesh);

  // Yata Mirror Spirit Shield mounted on Susanoo's LEFT forearm
  const yataMirrorGroup = new THREE.Group();
  yataMirrorGroup.position.set(0.34, -1.78, 1.15);
  yataMirrorGroup.rotation.y = 0.42;
  leftArm.armPivot.add(yataMirrorGroup);

  const shieldHex = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(1.18, 1.24, 0.12, 8)),
    yataMat,
  );
  shieldHex.rotation.x = Math.PI / 2;
  const shieldRim = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.22, 0.065, 8, 8)),
    yataRimMat,
  );
  const shieldInnerSeal = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.68, 0.04, 6, 16)),
    totsukaCoreMat,
  );
  shieldInnerSeal.position.z = 0.08;
  yataMirrorGroup.add(shieldHex, shieldRim, shieldInnerSeal);

  // Rim PointLight for dramatic crimson Susanoo glow
  const susanooLight = new THREE.PointLight(
    isMPlusPlus ? 0xff4500 : 0xdc2626,
    variant === 'boss' ? 3.2 : 1.75,
    variant === 'boss' ? 16 : 8.5,
    1.7,
  );
  susanooLight.position.set(0, 3.0, 0.9);
  susanooGroup.add(susanooLight);

  // Crown chakra horns for M++ apex rank
  if (isMPlusPlus) {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(regG(new THREE.ConeGeometry(0.16, 0.95, 5)), totsukaCoreMat);
      horn.position.set(side * 0.62, 0.85, 0.18);
      horn.rotation.z = -side * 0.38;
      horn.rotation.x = 0.25;
      skullGroup.add(horn);
    }
    const crownHalo = new THREE.Mesh(regG(new THREE.TorusGeometry(1.38, 0.045, 8, 28)), totsukaCoreMat);
    crownHalo.position.set(0, 0.48, -0.45);
    skullGroup.add(crownHalo);
  }

  let flashTimer = 0;

  return {
    root,
    susanooGroup,
    totsukaSwordGroup,
    yataMirrorGroup,
    rightArmPivot: rightArm.armPivot,
    leftArmPivot: leftArm.armPivot,
    headGroup,
    setSusanooForm: (active: boolean) => {
      susanooGroup.visible = active;
    },
    setYataDefense: (active: boolean) => {
      yataMat.opacity = active ? 0.96 : 0.64;
      yataMat.emissiveIntensity = active ? 3.0 : 1.75;
      yataMirrorGroup.scale.setScalar(active ? 1.48 : 0.92);
    },
    setHitFlash: (amount: number) => {
      flashTimer = Math.max(flashTimer, Math.min(1, amount));
    },
    updateAnimation: (dt, elapsed, opts) => {
      if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt * 5.5);
        for (const entry of flashables) {
          entry.mat.emissive.copy(entry.baseEmissive).lerp(_flashWhite, flashTimer * 0.72);
        }
      }

      const breathe = Math.sin(elapsed * 2.8);
      susanooGroup.position.y = breathe * 0.08;
      skullGroup.position.y = 3.85 + breathe * 0.07;
      skullGroup.rotation.x = Math.sin(elapsed * 1.9) * 0.05;

      // Animate layered crimson chakra flames
      for (let i = 0; i < flamePlumes.length; i++) {
        const p = flamePlumes[i];
        const wave = Math.sin(elapsed * 6.4 + i * 1.3);
        p.scale.y = 1 + wave * 0.1;
        p.scale.x = 1 - wave * 0.05;
      }

      // Itachi cloak sway
      const walkBob = opts.isMoving ? Math.abs(Math.sin(elapsed * 9.5)) * 0.06 : 0;
      itachiGroup.position.y = walkBob;
      headGroup.rotation.y = Math.sin(elapsed * 1.3) * 0.06;

      // Yata Mirror defense stance vs combat pose
      if (opts.yataActive) {
        leftArm.armPivot.rotation.set(-0.72, -0.68, -0.35);
        yataMirrorGroup.rotation.z = elapsed * 1.4;
      } else {
        leftArm.armPivot.rotation.set(-0.18 + Math.sin(elapsed * 2.4) * 0.07, 0.12, 0.12);
        yataMirrorGroup.rotation.z = elapsed * 0.45;
      }

      // Attack / Skill poses
      const ap = Math.max(0, Math.min(1, opts.attackPulse));
      if (ap > 0) {
        if (opts.attackKind === 'totsuka') {
          const swing = Math.sin(ap * Math.PI);
          rightArm.armPivot.rotation.set(-1.35 * swing, 0.95 * swing - 0.3, -0.55);
          totsukaSwordGroup.scale.setScalar(1 + swing * 0.28);
        } else if (opts.attackKind === 'tsukuyomi' || opts.attackKind === 'amaterasu') {
          rightArm.armPivot.rotation.set(-0.85 * ap, 0, -0.32);
          skullGroup.rotation.x = -0.18 * ap;
        } else {
          const swing = Math.sin(ap * Math.PI);
          rightArm.armPivot.rotation.set(-0.95 * swing, 0.45 * swing, -0.28);
          totsukaSwordGroup.scale.setScalar(1);
        }
      } else {
        rightArm.armPivot.rotation.set(-0.22 + Math.cos(elapsed * 2.4) * 0.06, -0.12, -0.14);
        totsukaSwordGroup.scale.setScalar(1);
      }
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

const _flashWhite = new THREE.Color(0xffffff);
