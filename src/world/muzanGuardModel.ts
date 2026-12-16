import * as THREE from 'three';

export interface MuzanTendrilRig {
  base: THREE.Group;
  mid: THREE.Group;
  tip: THREE.Group;
  baseYaw: number;
  basePitch: number;
  sideSign: number;
}

export interface MuzanGuardRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  fedoraGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  coatCape: THREE.Group;
  coatTailL: THREE.Group;
  coatTailR: THREE.Group;
  tendrils: MuzanTendrilRig[];
  armWhips: MuzanTendrilRig[];
  bodyWhips: MuzanTendrilRig[];
  auraRing: THREE.Mesh;
  auraRingMat: THREE.MeshBasicMaterial;
  auraLight: THREE.PointLight;
  setTendrilAttack: (
    extension: number,
    whipPhase: number,
    flare?: number,
    armExtension?: number,
    bodyExtension?: number,
  ) => void;
  setAuraIntensity: (intensity: number, timeSec: number) => void;
  setFlash: (amount: number) => void;
  dispose: () => void;
}

/**
 * Generates an ornate dark-charcoal & crimson brocade waistcoat texture
 * matching Muzan's dark patterned vest beneath his black trench coat.
 */
function createBrocadeVestTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#120d12';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, 'rgba(136, 19, 55, 0.25)');
  grad.addColorStop(0.5, 'rgba(30, 12, 22, 0.08)');
  grad.addColorStop(1, 'rgba(153, 27, 27, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(185, 28, 28, 0.45)';
  ctx.lineWidth = 2.2;
  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = (gx + 0.5) * step;
      const cy = (gy + 0.5) * step;
      ctx.beginPath();
      ctx.ellipse(cx, cy, step * 0.28, step * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(225, 29, 72, 0.3)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - step * 0.34);
      ctx.quadraticCurveTo(cx + step * 0.22, cy, cx, cy + step * 0.34);
      ctx.quadraticCurveTo(cx - step * 0.22, cy, cx, cy - step * 0.34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.45)';
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates glowing crimson demon eyes with vertical feline slit pupils.
 */
function createMuzanEyeTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const r = size * 0.44;

  ctx.clearRect(0, 0, size, size);

  // Dark outer ring
  ctx.fillStyle = '#2d060a';
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Vivid blood-crimson iris
  const irisGrad = ctx.createRadialGradient(c, c, r * 0.1, c, c, r * 0.88);
  irisGrad.addColorStop(0, '#ff4d6d');
  irisGrad.addColorStop(0.45, '#dc2626');
  irisGrad.addColorStop(1, '#6b0714');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.88, 0, Math.PI * 2);
  ctx.fill();

  // Sharp vertical demonic slit pupil
  ctx.fillStyle = '#070406';
  ctx.beginPath();
  ctx.ellipse(c, c, r * 0.14, r * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp highlight gleam
  ctx.fillStyle = 'rgba(255, 240, 245, 0.92)';
  ctx.beginPath();
  ctx.arc(c - r * 0.32, c - r * 0.28, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a swirling dark crimson aura ground ring texture (S-RANK Tunnel Guard).
 */
function createMuzanAuraTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  const ringGrad = ctx.createRadialGradient(c, c, size * 0.18, c, c, size * 0.48);
  ringGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  ringGrad.addColorStop(0.55, 'rgba(136, 19, 55, 0.24)');
  ringGrad.addColorStop(0.82, 'rgba(225, 29, 72, 0.72)');
  ringGrad.addColorStop(0.95, 'rgba(20, 5, 10, 0.55)');
  ringGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(225, 29, 72, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(c, c, size * 0.33, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the full 3D articulated character model for the S-RANK Tunnel Guard
 * inspired by Muzan Kibutsuji:
 * - Tilted white fedora with black band
 * - Curly/wavy jet-black hair locks framing pale ash-white face
 * - Glowing crimson demonic slit-pupil eyes
 * - Dark high-collar shirt, pale silver silk tie, ornate dark-crimson brocade vest
 * - Long sweeping black trench coat with crimson inner lining & split articulated tails
 * - Extendable dorsal crimson biokinesis blood-whip tendrils
 * - Swirling black-crimson ground aura & floating embers
 */
export function createMuzanGuardRig(options?: { isShadow?: boolean }): MuzanGuardRig {
  const isShadow = Boolean(options?.isShadow);
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };
  const regT = <T extends THREE.Texture>(t: T): T => {
    disposablesTex.push(t);
    return t;
  };

  const vestTex = regT(createBrocadeVestTexture(256));
  const eyeTex = regT(createMuzanEyeTexture(128));
  const auraTex = regT(createMuzanAuraTexture(256));

  // Materials — contrasted roughness & metalness across silhouettes
  const skinMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xe6dfe2,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const hairMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x0d0c12,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );
  const fedoraWhiteMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1ede6,
      roughness: 0.54,
      metalness: 0.05,
      sheen: 0.3,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0xffffff),
    }),
  );
  const fedoraBandMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x100f15,
      roughness: 0.38,
      metalness: 0.2,
    }),
  );
  const coatMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d0c11,
      roughness: 0.64,
      metalness: 0.1,
      sheen: 0.45,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0x7f1d1d),
    }),
  );
  const coatLiningMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x620c1b,
      emissive: new THREE.Color(0x3a050f),
      emissiveIntensity: 0.45,
      roughness: 0.44,
      metalness: 0.12,
      sheen: 0.4,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xf43f5e),
      side: THREE.DoubleSide,
    }),
  );
  const vestMat = regM(
    new THREE.MeshPhysicalMaterial({
      map: vestTex,
      roughness: 0.4,
      metalness: 0.26,
      sheen: 0.25,
      sheenRoughness: 0.65,
    }),
  );
  const shirtMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x16141d,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const tieMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xd4d9e2,
      roughness: 0.3,
      metalness: 0.32,
      envMapIntensity: 1.2,
    }),
  );
  const pantsMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x111017,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );
  const shoeMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x09080d,
      roughness: 0.2,
      metalness: 0.46,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.35,
    }),
  );
  const silverAccentMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.88,
      envMapIntensity: 1.45,
    }),
  );
  const eyeMat = regM(
    new THREE.MeshBasicMaterial({
      map: eyeTex,
      transparent: true,
      toneMapped: false,
    }),
  );
  const scleraMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xf8f3f4,
    }),
  );
  const tendrilFleshMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x450712,
      emissive: new THREE.Color(0x991b1b),
      emissiveIntensity: 1.4,
      roughness: 0.26,
      metalness: 0.24,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
      toneMapped: false,
    }),
  );
  const tendrilEdgeMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: new THREE.Color(0xf43f5e),
      emissiveIntensity: 2.15,
      roughness: 0.2,
      metalness: 0.35,
      toneMapped: false,
    }),
  );

  const flashMaterials: THREE.MeshStandardMaterial[] = [
    skinMat,
    coatMat,
    vestMat,
    shirtMat,
    fedoraWhiteMat,
    pantsMat,
    tendrilFleshMat,
  ];
  const baseEmissives = flashMaterials.map((m) => m.emissive.clone());
  const baseEmissiveIntensities = flashMaterials.map((m) => m.emissiveIntensity);

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.set(0, 0.98, 0);
  root.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  // =========================================================================
  // TORSO: Dark high-collar shirt, ornate crimson-black vest, silver necktie,
  // and tailored black trench coat draped over broad aristocratic shoulders
  // =========================================================================
  const chestCore = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.42, 0.46, 0.24)),
    vestMat,
  );
  chestCore.position.set(0, 0.26, 0.015);
  chestCore.castShadow = true;
  torso.add(chestCore);

  // Vest buttons (3 crisp silver-onyx buttons down center)
  const buttonGeo = regG(new THREE.SphereGeometry(0.018, 8, 6));
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(buttonGeo, silverAccentMat);
    btn.position.set(0, 0.31 - i * 0.11, 0.142);
    torso.add(btn);
  }

  // Dark inner high-collar shirt & neck
  const shirtCollar = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.088, 0.105, 0.11, 14)),
    shirtMat,
  );
  shirtCollar.position.set(0, 0.51, 0.01);
  torso.add(shirtCollar);

  const neck = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.056, 0.064, 0.13, 12)),
    skinMat,
  );
  neck.position.set(0, 0.56, 0.01);
  torso.add(neck);

  // Silver / pale-grey silk tie
  const tieKnot = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.056, 0.052, 0.03)),
    tieMat,
  );
  tieKnot.position.set(0, 0.46, 0.135);
  torso.add(tieKnot);

  const tieBody = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.044, 0.24, 0.018)),
    tieMat,
  );
  tieBody.position.set(0, 0.33, 0.138);
  torso.add(tieBody);

  // Outer black trench coat shoulders, back & side lapels
  const coatBack = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.49, 0.5, 0.13)),
    coatMat,
  );
  coatBack.position.set(0, 0.26, -0.068);
  coatBack.castShadow = true;
  torso.add(coatBack);

  const coatShoulderBar = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.56, 0.1, 0.28)),
    coatMat,
  );
  coatShoulderBar.position.set(0, 0.45, -0.01);
  coatShoulderBar.castShadow = true;
  torso.add(coatShoulderBar);

  // Raised coat collar wrapping around neck
  const coatCollar = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.145, 0.155, 0.12, 16, 1, true, Math.PI * 0.24, Math.PI * 1.52)),
    coatMat,
  );
  coatCollar.position.set(0, 0.52, -0.02);
  torso.add(coatCollar);

  // Front coat lapels (left & right framing the brocade vest & tie)
  for (const side of [-1, 1]) {
    const lapelOuter = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.14, 0.49, 0.16)),
      coatMat,
    );
    lapelOuter.position.set(side * 0.175, 0.25, 0.045);
    lapelOuter.rotation.y = side * -0.14;
    lapelOuter.castShadow = true;
    torso.add(lapelOuter);

    const lapelTrim = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.022, 0.34, 0.022)),
      coatLiningMat,
    );
    lapelTrim.position.set(side * 0.105, 0.29, 0.13);
    lapelTrim.rotation.z = side * 0.16;
    torso.add(lapelTrim);
  }

  // Pelvis
  const pelvis = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.38, 0.14, 0.22)),
    pantsMat,
  );
  pelvis.position.set(0, 0.02, 0);
  hips.add(pelvis);

  // Articulated flowing trench coat tails (rear cape + left/right split flaps)
  const coatCape = new THREE.Group();
  coatCape.position.set(0, 0.03, -0.11);
  hips.add(coatCape);
  const capePanel = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.52, 0.78, 0.035)),
    coatMat,
  );
  capePanel.position.set(0, -0.39, -0.01);
  capePanel.rotation.x = 0.08;
  capePanel.castShadow = true;
  coatCape.add(capePanel);

  const capeLining = new THREE.Mesh(
    regG(new THREE.PlaneGeometry(0.46, 0.72)),
    coatLiningMat,
  );
  capeLining.position.set(0, -0.39, 0.012);
  capeLining.rotation.x = 0.08;
  coatCape.add(capeLining);

  const coatTailL = new THREE.Group();
  coatTailL.position.set(-0.22, 0.02, 0.02);
  hips.add(coatTailL);
  const tailLMesh = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.11, 0.72, 0.26)),
    coatMat,
  );
  tailLMesh.position.set(-0.02, -0.35, -0.02);
  tailLMesh.rotation.z = -0.1;
  tailLMesh.castShadow = true;
  coatTailL.add(tailLMesh);

  const coatTailR = new THREE.Group();
  coatTailR.position.set(0.22, 0.02, 0.02);
  hips.add(coatTailR);
  const tailRMesh = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.11, 0.72, 0.26)),
    coatMat,
  );
  tailRMesh.position.set(0.02, -0.35, -0.02);
  tailRMesh.rotation.z = 0.1;
  tailRMesh.castShadow = true;
  coatTailR.add(tailRMesh);

  // =========================================================================
  // HEAD, WAVY BLACK LOCKS, CRIMSON SLIT EYES & WHITE FEDORA
  // =========================================================================
  const head = new THREE.Group();
  head.position.set(0, 0.63, 0.015);
  torso.add(head);

  const skull = new THREE.Mesh(
    regG(new THREE.SphereGeometry(0.138, 18, 16)),
    skinMat,
  );
  skull.scale.set(0.92, 1.06, 0.96);
  skull.position.set(0, 0.11, 0);
  skull.castShadow = true;
  head.add(skull);

  const jaw = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.16, 0.11, 0.15)),
    skinMat,
  );
  jaw.position.set(0, 0.04, 0.024);
  head.add(jaw);

  // Nose bridge
  const nose = new THREE.Mesh(
    regG(new THREE.ConeGeometry(0.018, 0.055, 6)),
    skinMat,
  );
  nose.rotation.x = Math.PI * 0.38;
  nose.position.set(0, 0.095, 0.136);
  head.add(nose);

  // Crimson demonic eyes with narrow white sclera & sharp brows
  const eyeGeo = regG(new THREE.CircleGeometry(0.021, 14));
  const scleraGeo = regG(new THREE.PlaneGeometry(0.054, 0.028));
  const browGeo = regG(new THREE.BoxGeometry(0.058, 0.012, 0.014));
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.position.set(side * 0.048, 0.122, 0.124);
    sclera.rotation.y = side * 0.16;
    head.add(sclera);

    const iris = new THREE.Mesh(eyeGeo, eyeMat);
    iris.position.set(side * 0.048, 0.122, 0.127);
    iris.rotation.y = side * 0.16;
    head.add(iris);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.048, 0.152, 0.129);
    brow.rotation.z = side * -0.22;
    brow.rotation.y = side * 0.14;
    head.add(brow);
  }

  // Wavy jet-black hair cap & framing temple curls (matching Muzan reference image)
  const hairBack = new THREE.Mesh(
    regG(new THREE.SphereGeometry(0.148, 16, 14)),
    hairMat,
  );
  hairBack.position.set(0, 0.125, -0.026);
  hairBack.scale.set(1.03, 1.02, 1.05);
  head.add(hairBack);

  const lockGeo = regG(new THREE.ConeGeometry(0.036, 0.17, 7));
  // Temple & side framing wavy curls
  for (const side of [-1, 1]) {
    const upperLock = new THREE.Mesh(lockGeo, hairMat);
    upperLock.position.set(side * 0.118, 0.105, 0.055);
    upperLock.rotation.z = Math.PI + side * 0.24;
    upperLock.rotation.x = 0.22;
    head.add(upperLock);

    const midCurl = new THREE.Mesh(lockGeo, hairMat);
    midCurl.position.set(side * 0.128, 0.045, 0.02);
    midCurl.rotation.z = Math.PI + side * 0.34;
    midCurl.rotation.x = 0.08;
    head.add(midCurl);

    const cheekBang = new THREE.Mesh(lockGeo, hairMat);
    cheekBang.scale.set(0.75, 0.82, 0.75);
    cheekBang.position.set(side * 0.072, 0.135, 0.102);
    cheekBang.rotation.z = Math.PI + side * -0.18;
    cheekBang.rotation.x = 0.32;
    head.add(cheekBang);

    const napeCurl = new THREE.Mesh(lockGeo, hairMat);
    napeCurl.scale.set(1.05, 1.15, 1.05);
    napeCurl.position.set(side * 0.08, 0.015, -0.105);
    napeCurl.rotation.z = Math.PI + side * 0.18;
    napeCurl.rotation.x = -0.22;
    head.add(napeCurl);
  }
  // Center swept brow lock under fedora
  const frontWave = new THREE.Mesh(lockGeo, hairMat);
  frontWave.scale.set(0.85, 0.78, 0.8);
  frontWave.position.set(-0.028, 0.155, 0.118);
  frontWave.rotation.z = Math.PI - 0.32;
  frontWave.rotation.x = 0.36;
  head.add(frontWave);

  // White fedora with sleek jet-black ribbon band
  const fedoraGroup = new THREE.Group();
  fedoraGroup.position.set(0, 0.215, 0.008);
  fedoraGroup.rotation.set(0.09, 0.04, -0.075);
  head.add(fedoraGroup);

  const fedoraBrim = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.245, 0.255, 0.016, 28)),
    fedoraWhiteMat,
  );
  fedoraBrim.castShadow = true;
  fedoraGroup.add(fedoraBrim);

  const fedoraCrown = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.125, 0.154, 0.125, 24)),
    fedoraWhiteMat,
  );
  fedoraCrown.position.y = 0.068;
  fedoraCrown.castShadow = true;
  fedoraGroup.add(fedoraCrown);

  // Top crease ridge on fedora crown
  const fedoraRidge = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.18, 0.02, 0.21)),
    fedoraWhiteMat,
  );
  fedoraRidge.position.y = 0.126;
  fedoraGroup.add(fedoraRidge);

  const fedoraRibbon = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.146, 0.156, 0.036, 24)),
    fedoraBandMat,
  );
  fedoraRibbon.position.y = 0.024;
  fedoraGroup.add(fedoraRibbon);

  // =========================================================================
  // ARMS & CLAWED PALE HANDS WITH LONG COAT SLEEVES
  // =========================================================================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.43, 0);
    torso.add(shoulder);

    const upperSleeve = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.068, 0.06, 0.27, 12)),
      coatMat,
    );
    upperSleeve.position.y = -0.135;
    upperSleeve.castShadow = true;
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const forearmSleeve = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.06, 0.056, 0.25, 12)),
      coatMat,
    );
    forearmSleeve.position.y = -0.125;
    forearmSleeve.castShadow = true;
    elbow.add(forearmSleeve);

    const cuff = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.058, 0.058, 0.032, 12)),
      coatLiningMat,
    );
    cuff.position.y = -0.24;
    elbow.add(cuff);

    const palm = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.068, 0.088, 0.052)),
      skinMat,
    );
    palm.position.y = -0.295;
    elbow.add(palm);

    // Subtle clawed demonic fingertips
    const fingerGeo = regG(new THREE.ConeGeometry(0.008, 0.035, 5));
    for (let f = -1; f <= 1; f++) {
      const claw = new THREE.Mesh(fingerGeo, skinMat);
      claw.position.set(f * 0.018, -0.348, 0.014);
      claw.rotation.x = Math.PI + 0.16;
      elbow.add(claw);
    }

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // LEGS & POLISHED DRESS SHOES
  // =========================================================================
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.082, 0.068, 0.44, 12)),
      pantsMat,
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.065, 0.054, 0.44, 12)),
      pantsMat,
    );
    shin.position.y = -0.22;
    shin.castShadow = true;
    knee.add(shin);

    const shoeBase = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.095, 0.062, 0.21)),
      shoeMat,
    );
    shoeBase.position.set(0, -0.465, 0.045);
    shoeBase.castShadow = true;
    knee.add(shoeBase);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // =========================================================================
  // BIOKINESIS DORSAL CRIMSON BLOOD-WHIP TENDRILS (4 articulated whips)
  // =========================================================================
  const tendrils: MuzanTendrilRig[] = [];
  const seg1Geo = regG(new THREE.CylinderGeometry(0.024, 0.042, 0.62, 8));
  const seg2Geo = regG(new THREE.CylinderGeometry(0.016, 0.025, 0.68, 8));
  const seg3Geo = regG(new THREE.ConeGeometry(0.022, 0.72, 7));

  const tendrilSpecs = [
    { x: -0.14, y: 0.36, baseYaw: -0.46, basePitch: 0.42, sideSign: -1 },
    { x: 0.14, y: 0.36, baseYaw: 0.46, basePitch: 0.42, sideSign: 1 },
    { x: -0.18, y: 0.22, baseYaw: -0.82, basePitch: 0.25, sideSign: -1 },
    { x: 0.18, y: 0.22, baseYaw: 0.82, basePitch: 0.25, sideSign: 1 },
  ];

  for (const spec of tendrilSpecs) {
    const base = new THREE.Group();
    base.position.set(spec.x, spec.y, -0.11);
    torso.add(base);

    const seg1 = new THREE.Mesh(seg1Geo, tendrilFleshMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = -0.31;
    base.add(seg1);

    const mid = new THREE.Group();
    mid.position.set(0, 0, -0.62);
    base.add(mid);

    const seg2 = new THREE.Mesh(seg2Geo, tendrilFleshMat);
    seg2.rotation.x = Math.PI / 2;
    seg2.position.z = -0.34;
    mid.add(seg2);

    const tip = new THREE.Group();
    tip.position.set(0, 0, -0.68);
    mid.add(tip);

    const blade = new THREE.Mesh(seg3Geo, tendrilEdgeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.z = -0.36;
    tip.add(blade);

    tendrils.push({
      base,
      mid,
      tip,
      baseYaw: spec.baseYaw,
      basePitch: spec.basePitch,
      sideSign: spec.sideSign,
    });
  }

  // =========================================================================
  // ARM & BODY BIOKINESIS DEMONIC WHIPS (emerging from sleeves, ribs & waist)
  // =========================================================================
  const armWhips: MuzanTendrilRig[] = [];
  const bodyWhips: MuzanTendrilRig[] = [];

  const limbSeg1Geo = regG(new THREE.CylinderGeometry(0.017, 0.03, 0.46, 7));
  const limbSeg2Geo = regG(new THREE.CylinderGeometry(0.011, 0.017, 0.52, 7));
  const limbSeg3Geo = regG(new THREE.ConeGeometry(0.017, 0.56, 6));

  const buildLimbWhip = (
    parent: THREE.Object3D,
    px: number,
    py: number,
    pz: number,
    baseYaw: number,
    basePitch: number,
    sideSign: number,
    targetArr: MuzanTendrilRig[],
  ) => {
    const base = new THREE.Group();
    base.position.set(px, py, pz);
    parent.add(base);

    const seg1 = new THREE.Mesh(limbSeg1Geo, tendrilFleshMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = -0.23;
    base.add(seg1);

    const mid = new THREE.Group();
    mid.position.set(0, 0, -0.46);
    base.add(mid);

    const seg2 = new THREE.Mesh(limbSeg2Geo, tendrilFleshMat);
    seg2.rotation.x = Math.PI / 2;
    seg2.position.z = -0.26;
    mid.add(seg2);

    const tip = new THREE.Group();
    tip.position.set(0, 0, -0.52);
    mid.add(tip);

    const blade = new THREE.Mesh(limbSeg3Geo, tendrilEdgeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.z = -0.28;
    tip.add(blade);

    targetArr.push({
      base,
      mid,
      tip,
      baseYaw,
      basePitch,
      sideSign,
    });
  };

  // 4 Arm Whips (2 per forearm/cuff emerging during slashes & lunges)
  buildLimbWhip(leftArm.elbow, -0.02, -0.22, 0.02, Math.PI - 0.35, -0.18, -1, armWhips);
  buildLimbWhip(leftArm.elbow, 0.02, -0.16, -0.03, Math.PI + 0.28, 0.14, -1, armWhips);
  buildLimbWhip(rightArm.elbow, 0.02, -0.22, 0.02, Math.PI + 0.35, -0.18, 1, armWhips);
  buildLimbWhip(rightArm.elbow, -0.02, -0.16, -0.03, Math.PI - 0.28, 0.14, 1, armWhips);

  // 6 Body Whips (ribs, mid-torso flanks, and waist/coat-flaps)
  buildLimbWhip(torso, -0.24, 0.34, 0.02, -1.28, 0.18, -1, bodyWhips);
  buildLimbWhip(torso, 0.24, 0.34, 0.02, 1.28, 0.18, 1, bodyWhips);
  buildLimbWhip(torso, -0.23, 0.16, -0.02, -1.45, -0.05, -1, bodyWhips);
  buildLimbWhip(torso, 0.23, 0.16, -0.02, 1.45, -0.05, 1, bodyWhips);
  buildLimbWhip(hips, -0.22, 0.04, 0.04, -1.72, -0.12, -1, bodyWhips);
  buildLimbWhip(hips, 0.22, 0.04, 0.04, 1.72, -0.12, 1, bodyWhips);

  // =========================================================================
  // SWIRLING CRIMSON-BLACK RITUAL AURA & FLOATING EMBERS
  // =========================================================================
  const auraRingMat = regM(
    new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const auraRing = new THREE.Mesh(
    regG(new THREE.PlaneGeometry(2.55, 2.55)),
    auraRingMat,
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const moteGeo = regG(new THREE.OctahedronGeometry(0.036, 0));
  const moteMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    }),
  );
  const moteCount = 18;
  const motes: THREE.Mesh[] = [];
  const motePhases: number[] = [];
  const moteRadii: number[] = [];
  for (let i = 0; i < moteCount; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    root.add(m);
    motes.push(m);
    motePhases.push((i / moteCount) * Math.PI * 2);
    moteRadii.push(0.55 + (i % 4) * 0.18);
  }

  const auraLight = new THREE.PointLight(isShadow ? 0xbe123c : 0xe11d48, isShadow ? 1.55 : 1.4, 7.5);
  auraLight.position.set(0, 1.35, 0.25);
  root.add(auraLight);

  const _flashTint = new THREE.Color(0xffffff);

  const setTendrilAttack = (
    extension: number,
    whipPhase: number,
    flare = 0,
    armExtension = extension,
    bodyExtension = extension,
  ): void => {
    const ext = THREE.MathUtils.clamp(extension, 0, 1.4);
    const scaleZ = 0.42 + ext * 1.18;
    for (let i = 0; i < tendrils.length; i++) {
      const tr = tendrils[i];
      const wave = Math.sin(whipPhase + i * 1.35);
      const wave2 = Math.cos(whipPhase * 1.25 + i * 0.9);
      tr.base.scale.set(1 + ext * 0.25, 1 + ext * 0.25, scaleZ);
      const forwardSweep = ext * 2.15;
      tr.base.rotation.set(
        tr.basePitch * (1 - ext * 0.55) + wave * (0.14 + ext * 0.42),
        tr.baseYaw * (1 - ext * 0.45) + tr.sideSign * forwardSweep + wave2 * (0.12 + ext * 0.35),
        tr.sideSign * flare * 0.28,
      );
      tr.mid.rotation.set(
        -0.25 + wave2 * (0.2 + ext * 0.55),
        tr.sideSign * (0.35 - ext * 0.65) + wave * 0.35,
        0,
      );
      tr.tip.rotation.set(
        wave * (0.28 + ext * 0.55),
        tr.sideSign * -0.2 + wave2 * 0.4,
        0,
      );
    }

    // Arm whips tuck smoothly inside sleeves when dormant, lash violently in attacks
    const aExt = THREE.MathUtils.clamp(armExtension, 0, 1.45);
    const armVisible = aExt > 0.16;
    const armScaleZ = armVisible ? 0.12 + (aExt - 0.12) * 1.28 : 0.04;
    for (let i = 0; i < armWhips.length; i++) {
      const aw = armWhips[i];
      aw.base.visible = armVisible;
      if (!armVisible) continue;
      const w1 = Math.sin(whipPhase * 1.35 + i * 1.65);
      const w2 = Math.cos(whipPhase * 1.15 + i * 1.1);
      aw.base.scale.set(0.85 + aExt * 0.28, 0.85 + aExt * 0.28, armScaleZ);
      aw.base.rotation.set(
        aw.basePitch + w1 * (0.24 + aExt * 0.45),
        aw.baseYaw + aw.sideSign * flare * 0.35 + w2 * 0.38,
        aw.sideSign * 0.22,
      );
      aw.mid.rotation.set(
        w2 * (0.28 + aExt * 0.5),
        aw.sideSign * (0.25 + w1 * 0.45),
        0,
      );
      aw.tip.rotation.set(
        w1 * (0.35 + aExt * 0.55),
        w2 * 0.45,
        0,
      );
    }

    // Body whips emerge from ribs/torso/waist flanks
    const bExt = THREE.MathUtils.clamp(bodyExtension, 0, 1.45);
    const bodyVisible = bExt > 0.18;
    const bodyScaleZ = bodyVisible ? 0.14 + (bExt - 0.14) * 1.22 : 0.04;
    for (let i = 0; i < bodyWhips.length; i++) {
      const bw = bodyWhips[i];
      bw.base.visible = bodyVisible;
      if (!bodyVisible) continue;
      const w1 = Math.sin(whipPhase * 1.2 + i * 1.15);
      const w2 = Math.cos(whipPhase * 1.45 + i * 0.85);
      bw.base.scale.set(0.85 + bExt * 0.25, 0.85 + bExt * 0.25, bodyScaleZ);
      const sweep = bExt * 1.15;
      bw.base.rotation.set(
        bw.basePitch + w1 * (0.2 + bExt * 0.38),
        bw.baseYaw + bw.sideSign * sweep + w2 * (0.18 + bExt * 0.36),
        bw.sideSign * flare * 0.32,
      );
      bw.mid.rotation.set(
        -0.18 + w2 * (0.22 + bExt * 0.48),
        bw.sideSign * (0.3 - bExt * 0.55) + w1 * 0.4,
        0,
      );
      bw.tip.rotation.set(
        w1 * (0.3 + bExt * 0.5),
        bw.sideSign * -0.15 + w2 * 0.42,
        0,
      );
    }
  };

  const setAuraIntensity = (intensity: number, timeSec: number): void => {
    const clamped = Math.max(0.15, intensity);
    auraRing.rotation.z = timeSec * (0.85 + clamped * 0.65);
    const pulse = 1 + Math.sin(timeSec * 3.8) * 0.05;
    auraRing.scale.setScalar((0.88 + clamped * 0.28) * pulse);
    auraRingMat.opacity = Math.min(0.95, 0.35 + clamped * 0.45);
    auraLight.intensity = 0.9 + clamped * 1.5;

    for (let i = 0; i < motes.length; i++) {
      const a = motePhases[i] + timeSec * (1.2 + (i % 3) * 0.35);
      const r = moteRadii[i] * (0.85 + clamped * 0.25);
      const y = 0.2 + ((timeSec * 0.55 + i * 0.19) % 1.85);
      motes[i].position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      motes[i].rotation.y = a * 2;
      motes[i].scale.setScalar(0.65 + clamped * 0.45);
    }
  };

  const setFlash = (amount: number): void => {
    const a = THREE.MathUtils.clamp(amount, 0, 1);
    for (let i = 0; i < flashMaterials.length; i++) {
      const m = flashMaterials[i];
      if (a > 0.01) {
        m.emissive.copy(baseEmissives[i]).lerp(_flashTint, a * 0.85);
        m.emissiveIntensity = baseEmissiveIntensities[i] + a * 2.1;
      } else {
        m.emissive.copy(baseEmissives[i]);
        m.emissiveIntensity = baseEmissiveIntensities[i];
      }
    }
  };

  setTendrilAttack(0.15, 0, 0, 0.08, 0.08);

  return {
    root,
    hips,
    torso,
    head,
    fedoraGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    coatCape,
    coatTailL,
    coatTailR,
    tendrils,
    armWhips,
    bodyWhips,
    auraRing,
    auraRingMat,
    auraLight,
    setTendrilAttack,
    setAuraIntensity,
    setFlash,
    dispose: () => {
      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
      for (const t of disposablesTex) t.dispose();
    },
  };
}
