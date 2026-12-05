import * as THREE from 'three';

export const ASTRAL_TITAN_REF_IMAGE = '/assets/aistudio/__________________________7ac48dd9.png';
export const ASTRAL_PORTAL_REF_IMAGE =
  '/assets/aistudio/Planche_conceptuelle_du_Portail_Astral_Titan_f361634b.png';

export type AstralTitanVariant = 'boss' | 'shadow';

export interface AstralTitanWingSide {
  root: THREE.Group;
  mid: THREE.Group;
  blades: THREE.Mesh[];
  baseRotY: number;
  baseRotZ: number;
  side: -1 | 1;
}

export interface AstralTitanRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  haloGroup: THREE.Group;
  haloInnerRing: THREE.Mesh;
  haloOuterRing: THREE.Mesh;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftBicepHalo: THREE.Mesh;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightBicepHalo: THREE.Mesh;
  swordGroup: THREE.Group;
  swordBladeCore: THREE.Mesh;
  swordBladeAura: THREE.Mesh;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  wingLeft: AstralTitanWingSide;
  wingRight: AstralTitanWingSide;
  cloakPanels: THREE.Group[];
  orbitGroup: THREE.Group;
  sideRingLeft: THREE.Group;
  sideRingRight: THREE.Group;
  headEyeMesh: THREE.Mesh;
  chestEyeMesh: THREE.Mesh;
  eyeBurstMesh: THREE.Mesh;
  eyeBurstMat: THREE.MeshBasicMaterial;
  coreLight: THREE.PointLight | null;
  setFlash: (amount: number) => void;
  setPhaseVisuals: (phase: 1 | 2 | 3, time: number) => void;
  setEyeBurst: (intensity: number, time: number) => void;
  setSwordOvercharge: (amount: number, time: number) => void;
  setFade: (alpha: number) => void;
  animateAmbient: (time: number, dt: number, phase: 1 | 2 | 3) => void;
  dispose: () => void;
}

/**
 * Generates an original high-resolution ASTRAL EYE texture inspired by the
 * attached concept sheet close-up: cosmic violet sclera fading into a blazing
 * crimson-red striated iris with original concentric astrolabe rings, vertical
 * eclipse lance reticle, horizontal needle spokes, and 4 orbiting eclipse nodes
 * (original geometric motif — NOT copying Naruto Sharingan tomoe).
 */
export function createAstralEyeTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rMax = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  // Outer dark cosmic vignette (almond-friendly circular map)
  const scleraGrad = ctx.createRadialGradient(cx, cy, rMax * 0.34, cx, cy, rMax);
  scleraGrad.addColorStop(0, '#c084fc');
  scleraGrad.addColorStop(0.58, '#7e22ce');
  scleraGrad.addColorStop(0.84, '#2e1065');
  scleraGrad.addColorStop(1, '#07030d');
  ctx.fillStyle = scleraGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, rMax, 0, Math.PI * 2);
  ctx.fill();

  // Subtle violet radial sclera filaments
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(216, 180, 254, 0.24)' : 'rgba(139, 92, 246, 0.16)';
    ctx.lineWidth = size * 0.004;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rMax * 0.62, Math.sin(a) * rMax * 0.62);
    ctx.lineTo(Math.cos(a) * rMax * 0.94, Math.sin(a) * rMax * 0.94);
    ctx.stroke();
  }
  ctx.restore();

  // Iris outer glowing halo
  const irisR = rMax * 0.68;
  const irisHalo = ctx.createRadialGradient(cx, cy, irisR * 0.82, cx, cy, irisR * 1.18);
  irisHalo.addColorStop(0, 'rgba(255, 34, 72, 0.85)');
  irisHalo.addColorStop(0.55, 'rgba(168, 85, 247, 0.5)');
  irisHalo.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = irisHalo;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Blazing crimson-red to amber-red core iris
  const irisGrad = ctx.createRadialGradient(cx, cy, irisR * 0.08, cx, cy, irisR);
  irisGrad.addColorStop(0, '#ffedd5');
  irisGrad.addColorStop(0.18, '#ff4d2e');
  irisGrad.addColorStop(0.48, '#ef1b3a');
  irisGrad.addColorStop(0.78, '#9f0d2b');
  irisGrad.addColorStop(0.95, '#3b0718');
  irisGrad.addColorStop(1, '#09020a');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris striations
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const inner = irisR * (0.24 + (i % 5) * 0.04);
    const outer = irisR * (0.86 + (i % 3) * 0.04);
    ctx.strokeStyle =
      i % 4 === 0
        ? 'rgba(255, 210, 175, 0.28)'
        : i % 2 === 0
          ? 'rgba(42, 4, 16, 0.34)'
          : 'rgba(255, 65, 92, 0.22)';
    ctx.lineWidth = i % 6 === 0 ? size * 0.0048 : size * 0.0024;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }

  // Dark crisp outer limbal ring
  ctx.strokeStyle = '#09030e';
  ctx.lineWidth = size * 0.019;
  ctx.beginPath();
  ctx.arc(0, 0, irisR * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  // Concentric original astrolabe rings (3 sharp rings matching close-up aesthetic)
  const rings = [
    { r: irisR * 0.72, w: 0.009, alpha: 0.92 },
    { r: irisR * 0.51, w: 0.011, alpha: 0.95 },
    { r: irisR * 0.31, w: 0.007, alpha: 0.82 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = `rgba(12, 3, 18, ${ring.alpha})`;
    ctx.lineWidth = size * ring.w;
    ctx.beginPath();
    ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle violet energy trace nested inside outer astrolabe ring
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.42)';
  ctx.lineWidth = size * 0.004;
  ctx.beginPath();
  ctx.arc(0, 0, irisR * 0.76, 0, Math.PI * 2);
  ctx.stroke();

  // Vertical Astral Diamond Lance (signature vertical spike bisecting the iris)
  ctx.fillStyle = '#08020c';
  ctx.beginPath();
  ctx.moveTo(0, -irisR * 0.94);
  ctx.lineTo(irisR * 0.068, -irisR * 0.16);
  ctx.lineTo(0, -irisR * 0.04);
  ctx.lineTo(-irisR * 0.068, -irisR * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, irisR * 0.94);
  ctx.lineTo(irisR * 0.068, irisR * 0.16);
  ctx.lineTo(0, irisR * 0.04);
  ctx.lineTo(-irisR * 0.068, irisR * 0.16);
  ctx.closePath();
  ctx.fill();

  // Horizontal fine reticle needles + 4 diagonal astrolabe ticks
  ctx.strokeStyle = '#08020c';
  ctx.lineWidth = size * 0.01;
  ctx.beginPath();
  ctx.moveTo(-irisR * 0.88, 0);
  ctx.lineTo(-irisR * 0.22, 0);
  ctx.moveTo(irisR * 0.22, 0);
  ctx.lineTo(irisR * 0.88, 0);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    // Small curved geometric diamond node on mid ring (original astral motif)
    const nx = Math.cos(a) * irisR * 0.51;
    const ny = Math.sin(a) * irisR * 0.51;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(a);
    ctx.fillStyle = '#09020d';
    ctx.beginPath();
    ctx.moveTo(irisR * 0.085, 0);
    ctx.lineTo(0, irisR * 0.052);
    ctx.lineTo(-irisR * 0.085, 0);
    ctx.lineTo(0, -irisR * 0.052);
    ctx.closePath();
    ctx.fill();

    // Inner bright crimson-violet pin dot inside each astral node
    ctx.fillStyle = '#ff6b9e';
    ctx.beginPath();
    ctx.arc(0, 0, irisR * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Short outer compass tick
    ctx.strokeStyle = 'rgba(10, 2, 16, 0.88)';
    ctx.lineWidth = size * 0.007;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * irisR * 0.72, Math.sin(a) * irisR * 0.72);
    ctx.lineTo(Math.cos(a) * irisR * 0.89, Math.sin(a) * irisR * 0.89);
    ctx.stroke();
  }

  // Cardinal small black eclipse dots on middle ring (top/bottom/left/right)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dx = Math.cos(a) * irisR * 0.51;
    const dy = Math.sin(a) * irisR * 0.51;
    ctx.fillStyle = '#07020a';
    ctx.beginPath();
    ctx.arc(dx, dy, irisR * 0.048, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9bb8';
    ctx.lineWidth = size * 0.003;
    ctx.stroke();
  }

  // Central dark eclipse pupil with glowing fiery ring
  ctx.fillStyle = '#050108';
  ctx.beginPath();
  ctx.arc(0, 0, irisR * 0.21, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = size * 0.009;
  ctx.beginPath();
  ctx.arc(0, 0, irisR * 0.21, 0, Math.PI * 2);
  ctx.stroke();

  // Tiny crimson-white astral star core inside pupil
  ctx.fillStyle = '#ffd1dc';
  ctx.beginPath();
  ctx.arc(0, 0, irisR * 0.055, 0, Math.PI * 2);
  ctx.fill();

  // Sharp glass specular catchlight
  ctx.fillStyle = 'rgba(255, 240, 255, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-irisR * 0.34, -irisR * 0.28, irisR * 0.11, irisR * 0.06, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates dark obsidian armor texture with crackling electric violet-purple energy veins.
 */
function createArmorFissureTextures(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = size;
  emissive.height = size;
  const ectx = emissive.getContext('2d')!;

  actx.fillStyle = '#0d0916';
  actx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  let seed = 88421;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Brushed layered obsidian armor plates
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 18 + rand() * 58;
    const h = 12 + rand() * 44;
    const v = 12 + Math.floor(rand() * 20);
    actx.fillStyle = `rgb(${v}, ${Math.max(6, v - 4)}, ${v + 12})`;
    actx.fillRect(x, y, w, h);
  }

  // Sharp violet-magenta lightning cracks across obsidian metal
  for (let c = 0; c < 26; c++) {
    let x = rand() * size;
    let y = rand() * size;
    let ang = (rand() - 0.5) * Math.PI * 2;
    ectx.beginPath();
    ectx.moveTo(x, y);
    const segs = 5 + Math.floor(rand() * 7);
    for (let s = 0; s < segs; s++) {
      ang += (rand() - 0.5) * 1.15;
      const len = 18 + rand() * 34;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      ectx.lineTo(x, y);
    }
    ectx.strokeStyle = c % 4 === 0 ? '#e879f9' : '#9333ea';
    ectx.lineWidth = 3.2;
    ectx.shadowColor = '#c084fc';
    ectx.shadowBlur = 10;
    ectx.stroke();

    ectx.strokeStyle = '#f5e1ff';
    ectx.lineWidth = 1.1;
    ectx.shadowBlur = 0;
    ectx.stroke();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}

/**
 * Builds the jagged feathered cosmic blade shape for Astral Titan's massive wings.
 */
function createWingBladeGeometry(length: number, width: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length * 0.28, width * 0.52);
  shape.lineTo(length * 0.62, width * 0.42);
  shape.lineTo(length * 0.72, width * 0.24);
  shape.lineTo(length, 0);
  shape.lineTo(length * 0.68, -width * 0.28);
  shape.lineTo(length * 0.48, -width * 0.16);
  shape.lineTo(length * 0.24, -width * 0.36);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.28,
    bevelSize: width * 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

/**
 * Builds a ragged, tattered cosmic war-coat panel matching Front/Back/Side concept views.
 */
function createTatteredCloakPanelGeometry(topW: number, bottomW: number, height: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-topW * 0.5, 0);
  shape.lineTo(topW * 0.5, 0);
  shape.lineTo(bottomW * 0.54, -height * 0.68);
  shape.lineTo(bottomW * 0.48, -height);
  shape.lineTo(bottomW * 0.22, -height * 0.78);
  shape.lineTo(bottomW * 0.08, -height * 1.04);
  shape.lineTo(-bottomW * 0.06, -height * 0.82);
  shape.lineTo(-bottomW * 0.26, -height * 1.01);
  shape.lineTo(-bottomW * 0.38, -height * 0.76);
  shape.lineTo(-bottomW * 0.55, -height * 0.94);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.03);
  return geo;
}

/**
 * Builds the complete articulated 4-view faithful 3D ASTRAL TITAN rig.
 * Native standing height: ~7.6 units (ground pivot y = 0 at sabaton soles).
 * Wingspan: ~14.2 units.
 */
export function buildAstralTitanRig(options?: {
  variant?: AstralTitanVariant;
  sharedEyeTex?: THREE.CanvasTexture;
  withLight?: boolean;
}): AstralTitanRig {
  const variant: AstralTitanVariant = options?.variant ?? 'boss';
  const isShadow = variant === 'shadow';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const ownTexs: THREE.Texture[] = [];

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const eyeTex = options?.sharedEyeTex ?? createAstralEyeTexture(512);
  if (!options?.sharedEyeTex) ownTexs.push(eyeTex);

  const armorTex = createArmorFissureTextures();
  ownTexs.push(armorTex.map, armorTex.emissiveMap);

  // Core PBR Materials (distinct roughness & metalness variation between adjacent parts)
  const obsidianArmorMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x07040f : 0x120d1d,
      map: armorTex.map,
      emissive: new THREE.Color(isShadow ? 0x9333ea : 0x8b5cf6),
      emissiveMap: armorTex.emissiveMap,
      emissiveIntensity: isShadow ? 1.45 : 1.05,
      roughness: 0.34,
      metalness: 0.78,
      transparent: isShadow,
      opacity: isShadow ? 0.94 : 1.0,
    }),
  );

  const darkUnderArmorMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x04020a : 0x09060f,
      roughness: 0.72,
      metalness: 0.25,
      transparent: isShadow,
      opacity: isShadow ? 0.9 : 1.0,
    }),
  );

  const violetTrimMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x6d28d9 : 0x4c1d95,
      emissive: new THREE.Color(isShadow ? 0x7c3aed : 0x5b21b6),
      emissiveIntensity: isShadow ? 1.1 : 0.65,
      roughness: 0.22,
      metalness: 0.88,
      transparent: isShadow,
      opacity: isShadow ? 0.95 : 1.0,
    }),
  );

  const cloakMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x05020c : 0x0c0814,
      emissive: new THREE.Color(0x3b0764),
      emissiveIntensity: isShadow ? 0.85 : 0.32,
      roughness: 0.88,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: isShadow,
      opacity: isShadow ? 0.82 : 1.0,
    }),
  );

  const energyVioletMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      emissive: new THREE.Color(0xa855f7),
      emissiveIntensity: isShadow ? 2.8 : 2.35,
      roughness: 0.14,
      metalness: 0.2,
      toneMapped: false,
      transparent: true,
      opacity: 0.95,
    }),
  );

  const energyCrimsonMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xff6b8b,
      emissive: new THREE.Color(0xff1e42),
      emissiveIntensity: 2.8,
      roughness: 0.12,
      metalness: 0.15,
      toneMapped: false,
      transparent: true,
      opacity: 0.96,
    }),
  );

  const wingFeatherMat = regM(
    new THREE.MeshStandardMaterial({
      color: isShadow ? 0x06030d : 0x100b1b,
      emissive: new THREE.Color(0x6b21a8),
      emissiveIntensity: isShadow ? 1.15 : 0.55,
      roughness: 0.38,
      metalness: 0.72,
      transparent: isShadow,
      opacity: isShadow ? 0.88 : 1.0,
    }),
  );

  const astralEyeMat = regM(
    new THREE.MeshBasicMaterial({
      map: eyeTex,
      transparent: true,
      toneMapped: false,
    }),
  );

  const swordAuraMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const hips = new THREE.Group();
  hips.position.y = 3.1;
  bodyPivot.add(hips);

  // Pelvis / Armored Belt Crest
  const pelvis = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.92, 0.78, 0.68, 8)), obsidianArmorMat);
  pelvis.castShadow = !isShadow;
  hips.add(pelvis);

  const beltDiamond = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.42, 0)), violetTrimMat);
  beltDiamond.scale.set(1.0, 1.4, 0.55);
  beltDiamond.position.set(0, -0.05, 0.74);
  hips.add(beltDiamond);

  const beltCore = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.18, 0)), energyVioletMat);
  beltCore.scale.set(0.85, 1.5, 0.45);
  beltCore.position.set(0, -0.05, 0.96);
  hips.add(beltCore);

  // =========================================================================
  // LEGS & HEAVY CRACKED-VIOLET GREAVES (grounded at y = 0)
  // =========================================================================
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.62, -0.15, 0);
    hips.add(hip);

    // Thigh plate
    const thigh = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.46, 0.36, 1.48, 7)), obsidianArmorMat);
    thigh.position.y = -0.74;
    thigh.castShadow = !isShadow;
    hip.add(thigh);

    const thighFin = new THREE.Mesh(regG(new THREE.ConeGeometry(0.24, 0.95, 4)), violetTrimMat);
    thighFin.position.set(side * 0.42, -0.62, 0.08);
    thighFin.rotation.z = side * 0.48;
    hip.add(thighFin);

    const knee = new THREE.Group();
    knee.position.set(0, -1.48, 0);
    hip.add(knee);

    // Forward spiked knee guard (matches front + side views)
    const kneeGuard = new THREE.Mesh(regG(new THREE.ConeGeometry(0.32, 0.82, 5)), obsidianArmorMat);
    kneeGuard.rotation.x = Math.PI * 0.14;
    kneeGuard.position.set(0, 0.08, 0.36);
    knee.add(kneeGuard);

    const kneeGlow = new THREE.Mesh(regG(new THREE.BoxGeometry(0.12, 0.48, 0.12)), energyVioletMat);
    kneeGlow.position.set(0, 0.04, 0.46);
    knee.add(kneeGlow);

    // Armored shin greave with bright violet lightning strips
    const shin = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.38, 0.48, 1.28, 7)), obsidianArmorMat);
    shin.position.y = -0.64;
    shin.castShadow = !isShadow;
    knee.add(shin);

    const shinVeinFront = new THREE.Mesh(regG(new THREE.BoxGeometry(0.1, 1.02, 0.1)), energyVioletMat);
    shinVeinFront.position.set(0, -0.64, 0.44);
    knee.add(shinVeinFront);

    const shinVeinSide = new THREE.Mesh(regG(new THREE.BoxGeometry(0.09, 0.95, 0.09)), energyVioletMat);
    shinVeinSide.position.set(side * 0.42, -0.66, 0.1);
    knee.add(shinVeinSide);

    // Glowing ankle collar ring
    const ankleRing = new THREE.Mesh(regG(new THREE.TorusGeometry(0.46, 0.055, 6, 16)), energyVioletMat);
    ankleRing.rotation.x = Math.PI * 0.5;
    ankleRing.position.y = -1.16;
    knee.add(ankleRing);

    // Broad armored sabaton sitting flush at y = 0 (3.1 - 0.15 - 1.48 - 1.28 - 0.19 = 0)
    const foot = new THREE.Mesh(regG(new THREE.BoxGeometry(0.76, 0.32, 1.28)), obsidianArmorMat);
    foot.position.set(0, -1.31, 0.24);
    foot.castShadow = !isShadow;
    knee.add(foot);

    const toeClaw = new THREE.Mesh(regG(new THREE.ConeGeometry(0.28, 0.52, 4)), violetTrimMat);
    toeClaw.rotation.x = Math.PI * 0.46;
    toeClaw.position.set(0, -1.33, 0.96);
    knee.add(toeClaw);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // =========================================================================
  // FLOWING TATTERED COSMIC BATTLE-COAT / SPLIT CLOAK (4-view accurate)
  // =========================================================================
  const cloakPanels: THREE.Group[] = [];
  const cloakSpecs: Array<{
    topW: number;
    botW: number;
    h: number;
    x: number;
    y: number;
    z: number;
    ry: number;
    rx: number;
    rz: number;
  }> = [
    // Front split apron
    { topW: 0.68, botW: 0.96, h: 2.55, x: 0, y: -0.05, z: 0.72, ry: 0, rx: -0.1, rz: 0 },
    // Left sweeping flare skirt
    { topW: 0.95, botW: 1.85, h: 2.95, x: -0.92, y: 0.02, z: -0.06, ry: -Math.PI * 0.42, rx: 0.36, rz: 0.18 },
    // Right sweeping flare skirt
    { topW: 0.95, botW: 1.85, h: 2.95, x: 0.92, y: 0.02, z: -0.06, ry: Math.PI * 0.42, rx: 0.36, rz: -0.18 },
    // Back left wide tattered tail (matches Back View)
    { topW: 1.15, botW: 2.25, h: 3.1, x: -0.62, y: 0.08, z: -0.68, ry: Math.PI + 0.32, rx: -0.28, rz: 0.16 },
    // Back right wide tattered tail (matches Back View)
    { topW: 1.15, botW: 2.25, h: 3.1, x: 0.62, y: 0.08, z: -0.68, ry: Math.PI - 0.32, rx: -0.28, rz: -0.16 },
    // Back center spine drape
    { topW: 0.95, botW: 1.55, h: 2.92, x: 0, y: 0.14, z: -0.78, ry: Math.PI, rx: -0.22, rz: 0 },
  ];

  for (const spec of cloakSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, spec.y, spec.z);
    pivot.rotation.set(spec.rx, spec.ry, spec.rz);
    const panelMesh = new THREE.Mesh(
      regG(createTatteredCloakPanelGeometry(spec.topW, spec.botW, spec.h)),
      cloakMat,
    );
    panelMesh.castShadow = !isShadow;
    pivot.add(panelMesh);

    // Subtle glowing violet edge vein on outer cloak panels
    const streak = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.06, spec.h * 0.72, 0.08)),
      energyVioletMat,
    );
    streak.position.set(0, -spec.h * 0.44, 0.02);
    pivot.add(streak);

    hips.add(pivot);
    cloakPanels.push(pivot);
  }

  // =========================================================================
  // TORSO, CHEST ASTRAL EYE & BACK SPINE ARMOR
  // =========================================================================
  const torso = new THREE.Group();
  torso.position.y = 0.32;
  hips.add(torso);

  // Waist / ribbed abdomen
  const waist = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.95, 0.76, 1.05, 8)), darkUnderArmorMat);
  waist.position.y = 0.52;
  torso.add(waist);

  // V-shaped overlapping obsidian abdominal armor plates
  for (let i = 0; i < 3; i++) {
    const abPlate = new THREE.Mesh(
      regG(new THREE.BoxGeometry(1.18 + i * 0.16, 0.24, 0.42)),
      obsidianArmorMat,
    );
    abPlate.position.set(0, 0.32 + i * 0.32, 0.58 + i * 0.05);
    abPlate.rotation.x = -0.18;
    torso.add(abPlate);

    const abGlow = new THREE.Mesh(regG(new THREE.BoxGeometry(0.14, 0.22, 0.08)), energyVioletMat);
    abGlow.position.set(0, 0.32 + i * 0.32, 0.8 + i * 0.05);
    torso.add(abGlow);
  }

  // Massive Sculpted Angular Chest Breastplate
  const chestCore = new THREE.Mesh(regG(new THREE.CylinderGeometry(1.42, 0.96, 1.52, 8)), obsidianArmorMat);
  chestCore.scale.set(1.14, 1.0, 0.82);
  chestCore.position.y = 1.66;
  chestCore.castShadow = !isShadow;
  torso.add(chestCore);

  // Sweeping angular collar/sternum armor crest
  for (const side of [-1, 1] as const) {
    const pec = new THREE.Mesh(regG(new THREE.BoxGeometry(0.98, 0.78, 0.62)), obsidianArmorMat);
    pec.position.set(side * 0.68, 1.85, 0.66);
    pec.rotation.set(-0.14, -side * 0.32, side * 0.18);
    pec.castShadow = !isShadow;
    torso.add(pec);

    const ribTrim = new THREE.Mesh(regG(new THREE.BoxGeometry(0.92, 0.09, 0.12)), energyVioletMat);
    ribTrim.position.set(side * 0.68, 1.56, 0.96);
    ribTrim.rotation.z = side * 0.36;
    torso.add(ribTrim);

    // High angular neck collar blades
    const collar = new THREE.Mesh(regG(new THREE.ConeGeometry(0.28, 0.95, 4)), violetTrimMat);
    collar.position.set(side * 0.72, 2.52, -0.05);
    collar.rotation.z = -side * 0.35;
    collar.rotation.x = -0.2;
    torso.add(collar);
  }

  // ** CHEST ASTRAL EYE ** (prominent front emblem matching concept sheet)
  const chestEyeFrame = new THREE.Mesh(regG(new THREE.TorusGeometry(0.39, 0.08, 8, 24)), violetTrimMat);
  chestEyeFrame.scale.set(1.38, 0.82, 0.55);
  chestEyeFrame.position.set(0, 1.98, 1.04);
  torso.add(chestEyeFrame);

  const chestEyeGlowRim = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.36, 0.032, 6, 24)),
    energyVioletMat,
  );
  chestEyeGlowRim.scale.set(1.32, 0.78, 0.5);
  chestEyeGlowRim.position.set(0, 1.98, 1.08);
  torso.add(chestEyeGlowRim);

  const chestEyeMesh = new THREE.Mesh(regG(new THREE.CircleGeometry(0.33, 32)), astralEyeMat);
  chestEyeMesh.scale.set(1.26, 0.76, 1);
  chestEyeMesh.position.set(0, 1.98, 1.11);
  torso.add(chestEyeMesh);

  // Sculpted Rear Dorsal Spine Plates & Back Ridge (faithful to Back View)
  for (let s = 0; s < 5; s++) {
    const spinePlate = new THREE.Mesh(
      regG(new THREE.ConeGeometry(0.38 - s * 0.04, 0.68, 4)),
      obsidianArmorMat,
    );
    spinePlate.position.set(0, 2.25 - s * 0.42, -0.92 + s * 0.04);
    spinePlate.rotation.x = -Math.PI * 0.42;
    torso.add(spinePlate);

    if (s % 2 === 0) {
      const spineGem = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.11, 0)), energyVioletMat);
      spineGem.position.set(0, 2.25 - s * 0.42, -1.16 + s * 0.03);
      torso.add(spineGem);
    }
  }

  const backCarapace = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.92, 0)), violetTrimMat);
  backCarapace.scale.set(1.18, 1.25, 0.52);
  backCarapace.position.set(0, 1.78, -0.78);
  torso.add(backCarapace);

  // =========================================================================
  // HEAD, HORNED CROWN HELM, VISOR ASTRAL EYE & FLOATING ASTROLABE HALO
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.66, 0.04);
  torso.add(headGroup);

  // Armored helm dome
  const helmBase = new THREE.Mesh(regG(new THREE.DodecahedronGeometry(0.56, 1)), obsidianArmorMat);
  helmBase.scale.set(0.95, 1.15, 1.02);
  helmBase.position.y = 0.42;
  helmBase.castShadow = !isShadow;
  headGroup.add(helmBase);

  // Shadowed inner visor cavity
  const visorVoid = new THREE.Mesh(
    regG(new THREE.SphereGeometry(0.42, 14, 12)),
    regM(new THREE.MeshBasicMaterial({ color: 0x030106 })),
  );
  visorVoid.scale.set(1.02, 0.72, 0.85);
  visorVoid.position.set(0, 0.42, 0.24);
  headGroup.add(visorVoid);

  // Single towering central ** HEAD ASTRAL EYE **
  const headEyeMesh = new THREE.Mesh(regG(new THREE.CircleGeometry(0.24, 32)), astralEyeMat);
  headEyeMesh.scale.set(1.22, 0.78, 1);
  headEyeMesh.position.set(0, 0.43, 0.59);
  headGroup.add(headEyeMesh);

  // Sharp jagged brow & cheek armor plates framing the eye
  const browCrest = new THREE.Mesh(regG(new THREE.ConeGeometry(0.24, 0.92, 4)), obsidianArmorMat);
  browCrest.position.set(0, 1.16, 0.14);
  browCrest.rotation.x = 0.12;
  headGroup.add(browCrest);

  for (const side of [-1, 1] as const) {
    const innerHorn = new THREE.Mesh(regG(new THREE.ConeGeometry(0.16, 0.88, 5)), obsidianArmorMat);
    innerHorn.position.set(side * 0.46, 0.98, 0.05);
    innerHorn.rotation.z = -side * 0.38;
    innerHorn.rotation.x = -0.1;
    headGroup.add(innerHorn);

    const cheekGuard = new THREE.Mesh(regG(new THREE.BoxGeometry(0.22, 0.54, 0.48)), violetTrimMat);
    cheekGuard.position.set(side * 0.44, 0.34, 0.22);
    cheekGuard.rotation.y = side * 0.28;
    headGroup.add(cheekGuard);

    // Curved upturned outer crescent horn cradling the helm (matches Front + Back views)
    const crescentHorn = new THREE.Mesh(
      regG(new THREE.TorusGeometry(0.95, 0.11, 7, 18, Math.PI * 0.58)),
      obsidianArmorMat,
    );
    crescentHorn.position.set(side * 0.12, 0.92, -0.08);
    crescentHorn.rotation.z = side === -1 ? Math.PI * 0.82 : -Math.PI * 0.4;
    headGroup.add(crescentHorn);
  }

  // ** FLOATING CELESTIAL ASTROLABE HALO CROWN ** (iconic crown behind head in all 4 views)
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 1.02, -0.28);
  headGroup.add(haloGroup);

  const haloOuterRing = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.58, 0.075, 8, 42)),
    energyVioletMat,
  );
  haloOuterRing.scale.set(1.06, 0.88, 1);
  haloGroup.add(haloOuterRing);

  const haloInnerRing = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.24, 0.048, 8, 36)),
    violetTrimMat,
  );
  haloInnerRing.scale.set(1.06, 0.88, 1);
  haloGroup.add(haloInnerRing);

  // Tall glowing vertical cross-spire piercing top of halo
  const haloApexSpire = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.24, 0)), energyVioletMat);
  haloApexSpire.scale.set(0.42, 3.1, 0.42);
  haloApexSpire.position.set(0, 1.48, 0);
  haloGroup.add(haloApexSpire);

  const haloCrossBar = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.16, 0)), energyVioletMat);
  haloCrossBar.scale.set(2.4, 0.32, 0.32);
  haloCrossBar.position.set(0, 1.38, 0);
  haloGroup.add(haloCrossBar);

  // Cardinal spikes around halo rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const sp = new THREE.Mesh(regG(new THREE.ConeGeometry(0.08, 0.44, 4)), energyVioletMat);
    sp.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.44, 0);
    sp.rotation.z = a - Math.PI * 0.5;
    haloGroup.add(sp);
  }

  // Enormous translucent ASTRAL EYE projection billboard (flares during Eye Gaze / 5M Portal event!)
  const eyeBurstMat = regM(
    new THREE.MeshBasicMaterial({
      map: eyeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const eyeBurstMesh = new THREE.Mesh(regG(new THREE.CircleGeometry(3.4, 48)), eyeBurstMat);
  eyeBurstMesh.position.set(0, 0.65, 0.95);
  eyeBurstMesh.visible = false;
  headGroup.add(eyeBurstMesh);

  // =========================================================================
  // GIANT MULTI-TIERED FEATHERED-BLADE COSMIC WINGS (all 4 views)
  // =========================================================================
  const buildWing = (side: -1 | 1): AstralTitanWingSide => {
    const wingRoot = new THREE.Group();
    wingRoot.position.set(side * 0.92, 2.08, -0.78);
    const baseRotY = side * -0.44;
    const baseRotZ = side * 0.24;
    wingRoot.rotation.set(0.12, baseRotY, baseRotZ);
    torso.add(wingRoot);

    // Armored dorsal wing strut
    const strut = new THREE.Mesh(regG(new THREE.BoxGeometry(2.6, 0.42, 0.36)), obsidianArmorMat);
    strut.position.set(side * 1.25, 0.65, -0.05);
    strut.rotation.z = side * 0.44;
    strut.castShadow = !isShadow;
    wingRoot.add(strut);

    const strutGlow = new THREE.Mesh(regG(new THREE.BoxGeometry(2.3, 0.1, 0.42)), energyVioletMat);
    strutGlow.position.set(side * 1.25, 0.68, -0.05);
    strutGlow.rotation.z = side * 0.44;
    wingRoot.add(strutGlow);

    const mid = new THREE.Group();
    mid.position.set(side * 2.15, 1.15, -0.1);
    wingRoot.add(mid);

    const blades: THREE.Mesh[] = [];
    // Upper soaring horn crest on wing bend
    const wingPeak = new THREE.Mesh(regG(new THREE.ConeGeometry(0.32, 2.15, 4)), obsidianArmorMat);
    wingPeak.position.set(side * 0.12, 1.15, 0);
    wingPeak.rotation.z = -side * 0.22;
    mid.add(wingPeak);

    // 7 radiating layered obsidian-and-plasma feathered wing blades
    const bladeSpecs: Array<{ len: number; w: number; angle: number; yOff: number; zOff: number }> = [
      { len: 5.4, w: 0.92, angle: 0.38, yOff: 0.45, zOff: 0.08 },
      { len: 5.85, w: 0.96, angle: 0.12, yOff: 0.22, zOff: 0.0 },
      { len: 5.3, w: 0.88, angle: -0.16, yOff: -0.05, zOff: -0.08 },
      { len: 4.75, w: 0.82, angle: -0.44, yOff: -0.32, zOff: -0.14 },
      { len: 4.15, w: 0.74, angle: -0.74, yOff: -0.62, zOff: -0.16 },
      { len: 3.45, w: 0.66, angle: -1.04, yOff: -0.92, zOff: -0.12 },
      { len: 2.75, w: 0.56, angle: -1.32, yOff: -1.2, zOff: -0.06 },
    ];

    for (let i = 0; i < bladeSpecs.length; i++) {
      const bs = bladeSpecs[i];
      const bladeGeo = regG(createWingBladeGeometry(bs.len, bs.w, 0.12));
      const blade = new THREE.Mesh(bladeGeo, wingFeatherMat);
      blade.scale.x = side;
      blade.position.set(side * (i * -0.12), bs.yOff, bs.zOff);
      blade.rotation.z = side * bs.angle;
      blade.rotation.y = side * (-0.08 - i * 0.025);
      blade.castShadow = !isShadow && i < 4;
      mid.add(blade);
      blades.push(blade);

      // Glowing electric purple edge rib along each primary wing blade
      const rib = new THREE.Mesh(
        regG(new THREE.BoxGeometry(bs.len * 0.78, 0.085, 0.15)),
        i % 3 === 0 ? energyVioletMat : violetTrimMat,
      );
      rib.position.set(bs.len * 0.44, 0.02, 0);
      blade.add(rib);
    }

    return { root: wingRoot, mid, blades, baseRotY, baseRotZ, side };
  };

  const wingLeft = buildWing(-1);
  const wingRight = buildWing(1);

  // =========================================================================
  // SHOULDERS, ARMS, FLOATING BICEP HALO RINGS (Side Views) & GAUNTLETS
  // =========================================================================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 1.66, 2.24, 0.02);
    torso.add(shoulder);

    // Sweeping razor-sharp winged pauldron
    const pauldronBase = new THREE.Mesh(
      regG(new THREE.ConeGeometry(0.84, 1.95, 5)),
      obsidianArmorMat,
    );
    pauldronBase.rotation.z = -side * Math.PI * 0.42;
    pauldronBase.position.set(side * 0.55, 0.24, 0);
    pauldronBase.scale.set(0.85, 1.0, 0.92);
    pauldronBase.castShadow = !isShadow;
    shoulder.add(pauldronBase);

    const pauldronTrim = new THREE.Mesh(
      regG(new THREE.BoxGeometry(1.48, 0.12, 0.26)),
      energyVioletMat,
    );
    pauldronTrim.position.set(side * 0.48, 0.42, 0.28);
    pauldronTrim.rotation.z = side * 0.24;
    shoulder.add(pauldronTrim);

    const upperArm = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.36, 0.31, 1.32, 7)),
      obsidianArmorMat,
    );
    upperArm.position.set(side * 0.12, -0.68, 0);
    upperArm.castShadow = !isShadow;
    shoulder.add(upperArm);

    // Signature ** FLOATING VIOLET BICEP HALO RING ** visible in Left & Right Side views
    const bicepHalo = new THREE.Mesh(
      regG(new THREE.TorusGeometry(0.56, 0.058, 7, 24)),
      energyVioletMat,
    );
    bicepHalo.rotation.x = Math.PI * 0.5;
    bicepHalo.position.set(side * 0.12, -0.92, 0);
    shoulder.add(bicepHalo);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.14, -1.34, 0);
    shoulder.add(elbow);

    // Heavy clawed obsidian gauntlet
    const forearm = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.36, 0.42, 1.24, 7)),
      obsidianArmorMat,
    );
    forearm.position.y = -0.62;
    forearm.castShadow = !isShadow;
    elbow.add(forearm);

    const elbowBlade = new THREE.Mesh(regG(new THREE.ConeGeometry(0.18, 0.82, 4)), violetTrimMat);
    elbowBlade.position.set(side * 0.32, -0.18, -0.22);
    elbowBlade.rotation.set(-0.5, 0, -side * 0.6);
    elbow.add(elbowBlade);

    const wristGlow = new THREE.Mesh(regG(new THREE.BoxGeometry(0.1, 0.72, 0.46)), energyVioletMat);
    wristGlow.position.set(side * 0.34, -0.74, 0);
    elbow.add(wristGlow);

    const fist = new THREE.Mesh(regG(new THREE.DodecahedronGeometry(0.38, 0)), obsidianArmorMat);
    fist.position.y = -1.32;
    elbow.add(fist);

    return { shoulder, elbow, bicepHalo };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // COLOSSAL ASTRAL ENERGY GREATSWORD (Right Hand)
  // =========================================================================
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -1.36, 0.12);
  swordGroup.rotation.set(Math.PI * 0.48, 0, 0);
  rightArm.elbow.add(swordGroup);

  // Pommel & leather-obsidian grip
  const pommel = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.24, 0)), energyCrimsonMat);
  pommel.position.y = -1.1;
  swordGroup.add(pommel);

  const grip = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 8)), darkUnderArmorMat);
  grip.position.y = -0.36;
  swordGroup.add(grip);

  // Horned cosmic obsidian crossguard with embedded Astral Eye gem
  const guardBar = new THREE.Mesh(regG(new THREE.BoxGeometry(1.75, 0.28, 0.34)), obsidianArmorMat);
  guardBar.position.y = 0.36;
  swordGroup.add(guardBar);

  for (const gx of [-1, 1] as const) {
    const guardWing = new THREE.Mesh(regG(new THREE.ConeGeometry(0.22, 1.05, 4)), violetTrimMat);
    guardWing.position.set(gx * 0.96, 0.66, 0);
    guardWing.rotation.z = -gx * 0.58;
    swordGroup.add(guardWing);
  }

  const swordEyeSocket = new THREE.Mesh(regG(new THREE.CircleGeometry(0.18, 20)), astralEyeMat);
  swordEyeSocket.position.set(0, 0.38, 0.19);
  swordGroup.add(swordEyeSocket);

  const swordEyeSocketBack = new THREE.Mesh(regG(new THREE.CircleGeometry(0.18, 20)), astralEyeMat);
  swordEyeSocketBack.rotation.y = Math.PI;
  swordEyeSocketBack.position.set(0, 0.38, -0.19);
  swordGroup.add(swordEyeSocketBack);

  // Dark obsidian fuller spine
  const bladeSpine = new THREE.Mesh(regG(new THREE.BoxGeometry(0.24, 5.2, 0.14)), obsidianArmorMat);
  bladeSpine.position.y = 3.05;
  swordGroup.add(bladeSpine);

  // Glowing tapered plasma energy blade core
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.34, 0);
  bladeShape.lineTo(0.34, 0);
  bladeShape.lineTo(0.46, 1.35);
  bladeShape.lineTo(0.36, 4.95);
  bladeShape.lineTo(0, 6.45);
  bladeShape.lineTo(-0.36, 4.95);
  bladeShape.lineTo(-0.46, 1.35);
  bladeShape.closePath();

  const bladeGeo = regG(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  bladeGeo.translate(0, 0, -0.04);

  const swordBladeCore = new THREE.Mesh(bladeGeo, energyVioletMat);
  swordBladeCore.position.y = 0.44;
  swordGroup.add(swordBladeCore);

  // Outer additive blazing plasma aura enveloping the greatsword
  const swordBladeAura = new THREE.Mesh(bladeGeo, swordAuraMat);
  swordBladeAura.scale.set(1.42, 1.06, 2.2);
  swordBladeAura.position.y = 0.38;
  swordGroup.add(swordBladeAura);

  // Floating rune ring encircling lower blade
  const swordRing = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.62, 0.042, 6, 20)),
    energyCrimsonMat,
  );
  swordRing.rotation.x = Math.PI * 0.5;
  swordRing.position.y = 1.15;
  swordGroup.add(swordRing);

  // =========================================================================
  // ORBITING COSMIC MOONS & SIDE RUNIC RING NODES (Front + Side Views)
  // =========================================================================
  const orbitGroup = new THREE.Group();
  orbitGroup.position.set(0, 0.45, 0);
  hips.add(orbitGroup);

  for (const ox of [-2.45, 2.45]) {
    const moon = new THREE.Mesh(regG(new THREE.SphereGeometry(0.34, 14, 12)), darkUnderArmorMat);
    moon.position.set(ox, 0.25, 0.32);
    orbitGroup.add(moon);

    const moonRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(0.48, 0.028, 6, 18)),
      energyVioletMat,
    );
    moonRing.rotation.set(Math.PI * 0.36, 0.4, 0);
    moon.add(moonRing);
  }

  const buildSideNode = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 2.15, 0.85, 0.95);
    const outer = new THREE.Mesh(regG(new THREE.TorusGeometry(0.32, 0.045, 6, 18)), violetTrimMat);
    const inner = new THREE.Mesh(regG(new THREE.TorusGeometry(0.18, 0.025, 6, 14)), energyVioletMat);
    const core = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.08, 0)), energyCrimsonMat);
    g.add(outer, inner, core);
    torso.add(g);
    return g;
  };
  const sideRingLeft = buildSideNode(-1);
  const sideRingRight = buildSideNode(1);

  // Optional integrated boss glow light (disabled on shadow companions for mobile perf)
  let coreLight: THREE.PointLight | null = null;
  if (options?.withLight !== false && !isShadow) {
    coreLight = new THREE.PointLight(0xa855f7, 3.8, 28, 1.35);
    coreLight.position.set(0, 4.8, 1.8);
    bodyPivot.add(coreLight);
  }

  // Track phase emissive palette for hit flash blending
  let currentPhase: 1 | 2 | 3 = 1;
  let flashAmt = 0;

  const setFlash = (amount: number) => {
    flashAmt = THREE.MathUtils.clamp(amount, 0, 1);
    if (flashAmt > 0.01) {
      obsidianArmorMat.emissive.setHex(0xffffff);
      obsidianArmorMat.emissiveIntensity = 1.2 + flashAmt * 2.4;
      wingFeatherMat.emissive.setHex(0xf5d0fe);
      wingFeatherMat.emissiveIntensity = 0.8 + flashAmt * 2.0;
    } else {
      obsidianArmorMat.emissive.setHex(
        currentPhase === 3 ? 0xff1e56 : currentPhase === 2 ? 0xc026d3 : isShadow ? 0x9333ea : 0x8b5cf6,
      );
      obsidianArmorMat.emissiveIntensity =
        currentPhase === 3 ? 2.35 : currentPhase === 2 ? 1.65 : isShadow ? 1.45 : 1.05;
      wingFeatherMat.emissive.setHex(currentPhase === 3 ? 0xd91a46 : 0x6b21a8);
      wingFeatherMat.emissiveIntensity =
        currentPhase === 3 ? 1.5 : currentPhase === 2 ? 0.95 : isShadow ? 1.15 : 0.55;
    }
  };

  const setPhaseVisuals = (phase: 1 | 2 | 3, time: number) => {
    currentPhase = phase;
    const pulse = 0.5 + 0.5 * Math.sin(time * (phase === 3 ? 9 : phase === 2 ? 5.5 : 3));
    if (flashAmt <= 0.01) {
      if (phase === 3) {
        obsidianArmorMat.emissive.setHex(0xff1e56);
        obsidianArmorMat.emissiveIntensity = 2.05 + pulse * 0.75;
        energyVioletMat.color.setHex(0xff9ce6);
        energyVioletMat.emissive.setHex(0xe11d48);
        energyVioletMat.emissiveIntensity = 3.2 + pulse * 0.9;
        wingFeatherMat.emissive.setHex(0xbe123c);
        wingFeatherMat.emissiveIntensity = 1.25 + pulse * 0.55;
        swordAuraMat.color.setHex(0xff2e63);
        swordAuraMat.opacity = 0.68 + pulse * 0.22;
        swordBladeCore.scale.set(1.18, 1.18, 1.15);
        swordBladeAura.scale.set(1.72, 1.26, 2.5);
        if (coreLight) {
          coreLight.color.setHex(0xff2255);
          coreLight.intensity = 5.4 + pulse * 1.8;
        }
      } else if (phase === 2) {
        obsidianArmorMat.emissive.setHex(0xc026d3);
        obsidianArmorMat.emissiveIntensity = 1.5 + pulse * 0.45;
        energyVioletMat.color.setHex(0xf0abfc);
        energyVioletMat.emissive.setHex(0xc026d3);
        energyVioletMat.emissiveIntensity = 2.75 + pulse * 0.55;
        wingFeatherMat.emissive.setHex(0x9333ea);
        wingFeatherMat.emissiveIntensity = 0.85 + pulse * 0.35;
        swordAuraMat.color.setHex(0xe879f9);
        swordAuraMat.opacity = 0.58 + pulse * 0.16;
        swordBladeCore.scale.set(1.08, 1.09, 1.08);
        swordBladeAura.scale.set(1.55, 1.14, 2.3);
        if (coreLight) {
          coreLight.color.setHex(0xc026d3);
          coreLight.intensity = 4.6 + pulse * 1.1;
        }
      } else {
        obsidianArmorMat.emissive.setHex(isShadow ? 0x9333ea : 0x8b5cf6);
        obsidianArmorMat.emissiveIntensity = (isShadow ? 1.45 : 1.0) + pulse * 0.28;
        energyVioletMat.color.setHex(0xd8b4fe);
        energyVioletMat.emissive.setHex(0xa855f7);
        energyVioletMat.emissiveIntensity = (isShadow ? 2.6 : 2.2) + pulse * 0.35;
        wingFeatherMat.emissive.setHex(0x6b21a8);
        wingFeatherMat.emissiveIntensity = (isShadow ? 1.05 : 0.52) + pulse * 0.18;
        swordAuraMat.color.setHex(0xc084fc);
        swordAuraMat.opacity = 0.45 + pulse * 0.14;
        swordBladeCore.scale.set(1, 1, 1);
        swordBladeAura.scale.set(1.42, 1.06, 2.2);
        if (coreLight) {
          coreLight.color.setHex(0xa855f7);
          coreLight.intensity = 3.8 + pulse * 0.7;
        }
      }
    }
  };

  const setEyeBurst = (intensity: number, time: number) => {
    const clamped = THREE.MathUtils.clamp(intensity, 0, 1.5);
    if (clamped <= 0.01) {
      eyeBurstMesh.visible = false;
      eyeBurstMat.opacity = 0;
      return;
    }
    eyeBurstMesh.visible = true;
    eyeBurstMat.opacity = Math.min(0.95, clamped * 0.82);
    const sc = 0.75 + clamped * 0.85;
    eyeBurstMesh.scale.setScalar(sc);
    eyeBurstMesh.rotation.z = time * (2.6 + clamped * 2.2);
  };

  const setSwordOvercharge = (amount: number, time: number) => {
    const c = THREE.MathUtils.clamp(amount, 0, 1.5);
    swordRing.rotation.z = time * (4.0 + c * 9.0);
    swordRing.scale.setScalar(1 + c * 0.45);
    energyCrimsonMat.emissiveIntensity = 2.6 + c * 2.4;
    if (c > 0.05) {
      swordAuraMat.opacity = Math.min(0.95, 0.55 + c * 0.35);
    }
  };

  const setFade = (alpha: number) => {
    const a = THREE.MathUtils.clamp(alpha, 0, 1);
    for (const m of mats) {
      if (m === eyeBurstMat) continue;
      const mat = m as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
      if (a < 0.995) {
        mat.transparent = true;
        mat.opacity = a * (m === swordAuraMat ? 0.52 : m === cloakMat && isShadow ? 0.82 : 1.0);
      } else {
        mat.transparent =
          isShadow || m === energyVioletMat || m === energyCrimsonMat || m === astralEyeMat || m === swordAuraMat;
        mat.opacity =
          m === swordAuraMat ? 0.52 : m === cloakMat && isShadow ? 0.82 : isShadow ? 0.92 : 1.0;
      }
    }
  };

  const animateAmbient = (time: number, _dt: number, phase: 1 | 2 | 3) => {
    const speed = phase === 3 ? 2.1 : phase === 2 ? 1.45 : 1.0;
    // Subtle counter-rotating halo & eyes
    haloOuterRing.rotation.z = time * 0.45 * speed;
    haloInnerRing.rotation.z = -time * 0.85 * speed;
    haloGroup.position.y = 1.02 + Math.sin(time * 2.4 * speed) * 0.06;

    // Hypnotic subtle Astral Eye rotation
    headEyeMesh.rotation.z = Math.sin(time * 0.9 * speed) * 0.14;
    chestEyeMesh.rotation.z = time * 0.35 * speed;

    // Wing majestic breathing flare
    const flap = Math.sin(time * 1.9 * speed) * (phase === 3 ? 0.18 : phase === 2 ? 0.13 : 0.08);
    const flare = phase === 3 ? 0.24 : phase === 2 ? 0.14 : 0;
    wingLeft.root.rotation.y = wingLeft.baseRotY + flap - flare;
    wingRight.root.rotation.y = wingRight.baseRotY - flap + flare;
    wingLeft.mid.rotation.y = flap * 0.65;
    wingRight.mid.rotation.y = -flap * 0.65;

    // Orbiting cosmic moons & side runic ring nodes
    orbitGroup.rotation.y = time * 0.72 * speed;
    orbitGroup.position.y = 0.45 + Math.sin(time * 2.1) * 0.16;
    sideRingLeft.rotation.z = time * 1.8 * speed;
    sideRingRight.rotation.z = -time * 1.8 * speed;
    sideRingLeft.position.y = 0.85 + Math.sin(time * 2.6) * 0.14;
    sideRingRight.position.y = 0.85 + Math.cos(time * 2.6) * 0.14;

    // Bicep floating halo rings subtle spin
    leftArm.bicepHalo.rotation.z = time * 2.0 * speed;
    rightArm.bicepHalo.rotation.z = -time * 2.0 * speed;

    // Billowing tattered war-coat panels
    for (let i = 0; i < cloakPanels.length; i++) {
      const p = cloakPanels[i];
      const sway = Math.sin(time * 2.5 * speed + i * 1.05) * 0.075;
      p.rotation.z = (i % 2 === 0 ? 1 : -1) * (i === 0 || i === 5 ? 0 : 0.16) + sway;
    }

    // Floating sword rune collar
    swordRing.rotation.z = time * 3.2 * speed;
  };

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of ownTexs) t.dispose();
  };

  return {
    root,
    bodyPivot,
    hips,
    torso,
    headGroup,
    haloGroup,
    haloInnerRing,
    haloOuterRing,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftBicepHalo: leftArm.bicepHalo,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightBicepHalo: rightArm.bicepHalo,
    swordGroup,
    swordBladeCore,
    swordBladeAura,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    wingLeft,
    wingRight,
    cloakPanels,
    orbitGroup,
    sideRingLeft,
    sideRingRight,
    headEyeMesh,
    chestEyeMesh,
    eyeBurstMesh,
    eyeBurstMat,
    coreLight,
    setFlash,
    setPhaseVisuals,
    setEyeBurst,
    setSwordOvercharge,
    setFade,
    animateAmbient,
    dispose,
  };
}
