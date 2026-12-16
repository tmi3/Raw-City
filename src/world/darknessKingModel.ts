import * as THREE from 'three';

export interface DarknessKingRig {
  root: THREE.Group;
  hipPivot: THREE.Group;
  torsoGroup: THREE.Group;
  chestCore: THREE.Mesh;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  leftFingers: THREE.Group[];
  leftChainGroup: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  rightFingers: THREE.Group[];
  rightChainGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  loinclothGroup: THREE.Group;
  waistChainsGroup: THREE.Group;
  backAuraGroup: THREE.Group;
  phase3SpireGroup: THREE.Group;
  auraWisps: THREE.Mesh[];
  phase3Flames: THREE.Mesh[];
  auraLight: THREE.PointLight;
  eyeLight: THREE.PointLight;
  obsidianArmorMat: THREE.MeshStandardMaterial;
  crackedSkinMat: THREE.MeshStandardMaterial;
  redGlowMat: THREE.MeshStandardMaterial;
  purpleEnergyMat: THREE.MeshStandardMaterial;
  darkSmokeMat: THREE.MeshBasicMaterial;
  ironChainMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface DarknessMinionRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  coreMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  purpleMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createDemonCrackedTextures(): {
  albedoMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  actx.fillStyle = '#120f17';
  actx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  let seed = 8841;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Obsidian rock plate facets
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 10 + rand() * 34;
    const h = 8 + rand() * 30;
    const v = 14 + Math.floor(rand() * 20);
    actx.fillStyle = `rgb(${v}, ${Math.max(9, v - 4)}, ${v + 8})`;
    actx.fillRect(x, y, w, h);

    const bv = 105 + Math.floor(rand() * 75);
    bctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    bctx.fillRect(x, y, w, h);
  }

  // Deep crimson magma veins across armored hide
  for (let c = 0; c < 38; c++) {
    let x = rand() * size;
    let y = rand() * size;
    let ang = rand() * Math.PI * 2;
    const points: Array<[number, number]> = [[x, y]];
    const segs = 7 + Math.floor(rand() * 8);
    for (let s = 0; s < segs; s++) {
      ang += (rand() - 0.5) * 1.15;
      const len = 12 + rand() * 26;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      points.push([x, y]);
    }

    const strokePoly = (
      ctx: CanvasRenderingContext2D,
      color: string,
      width: number,
      blurColor?: string,
      blur = 0,
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (blurColor && blur > 0) {
        ctx.shadowColor = blurColor;
        ctx.shadowBlur = blur;
      }
      ctx.stroke();
      ctx.restore();
    };

    strokePoly(bctx, '#1b1b1b', 5.0);
    strokePoly(actx, '#2a050c', 4.0);
    strokePoly(ectx, '#990f22', 4.6, '#ff1f3d', 12);
    strokePoly(ectx, '#ff2640', 2.0);
    strokePoly(ectx, '#ff8f70', 0.85);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2, 2);
  albedoMap.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(2, 2);
  emissiveMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.needsUpdate = true;

  return { albedoMap, emissiveMap, bumpMap };
}

function createSmokeWispTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(196, 112, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(116, 36, 184, 0.36)');
  grad.addColorStop(1, 'rgba(18, 6, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildDarknessKingRig(): DarknessKingRig {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };
  const regTex = <T extends THREE.Texture>(t: T): T => {
    disposablesTex.push(t);
    return t;
  };

  const { albedoMap, emissiveMap, bumpMap } = createDemonCrackedTextures();
  regTex(albedoMap);
  regTex(emissiveMap);
  regTex(bumpMap);
  const smokeTex = regTex(createSmokeWispTexture());

  const obsidianArmorMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x15121c,
      bumpMap,
      bumpScale: 0.06,
      roughness: 0.44,
      metalness: 0.56,
      clearcoat: 0.28,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.35,
    }),
  );

  const crackedSkinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1724,
      map: albedoMap,
      emissive: new THREE.Color(0xff203c),
      emissiveMap,
      emissiveIntensity: 1.65,
      bumpMap,
      bumpScale: 0.08,
      roughness: 0.68,
      metalness: 0.25,
      toneMapped: false,
    }),
  );

  const redGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2b48,
      emissive: new THREE.Color(0xff1a35),
      emissiveIntensity: 2.65,
      roughness: 0.16,
      toneMapped: false,
    }),
  );

  const purpleEnergyMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xb95cff,
      emissive: new THREE.Color(0x9333ea),
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0.88,
      roughness: 0.18,
      toneMapped: false,
    }),
  );

  const darkSmokeMat = regMat(
    new THREE.MeshBasicMaterial({
      map: smokeTex,
      color: 0x9b4dff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const ironChainMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x26252e,
      roughness: 0.32,
      metalness: 0.9,
      clearcoat: 0.22,
      clearcoatRoughness: 0.26,
      envMapIntensity: 1.45,
    }),
  );

  const root = new THREE.Group();
  const hipPivot = new THREE.Group();
  // Massive ~9.8m demonic colossus: pelvis sits around y = 3.55
  hipPivot.position.set(0, 3.55, 0);
  root.add(hipPivot);

  // Pelvis & armored abdominal core
  const pelvis = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(1.12, 1)), obsidianArmorMat);
  pelvis.scale.set(1.18, 0.72, 0.88);
  pelvis.castShadow = true;
  hipPivot.add(pelvis);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.45, 0);
  hipPivot.add(torsoGroup);

  // Lower Abdomen (sculpted obsidian plates + glowing crimson fissure seams)
  const abdomen = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(1.38, 1.02, 1.55, 10)),
    crackedSkinMat,
  );
  abdomen.scale.set(1.22, 1, 0.82);
  abdomen.position.set(0, 0.78, 0);
  abdomen.castShadow = true;
  torsoGroup.add(abdomen);

  for (let row = 0; row < 3; row++) {
    const ay = 0.35 + row * 0.42;
    for (const sx of [-0.42, 0.42]) {
      const abPlate = new THREE.Mesh(
        regGeo(new THREE.DodecahedronGeometry(0.36, 0)),
        crackedSkinMat,
      );
      abPlate.scale.set(1.12, 0.74, 0.68);
      abPlate.position.set(sx, ay, 0.78);
      abPlate.castShadow = true;
      torsoGroup.add(abPlate);
    }
    const midSeam = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.14, 0.32, 0.08)), redGlowMat);
    midSeam.position.set(0, ay, 0.84);
    torsoGroup.add(midSeam);
  }

  // Broad Hulking Upper Chest / Ribcage (with bright glowing red magma sternum fissure)
  const upperChest = new THREE.Mesh(
    regGeo(new THREE.DodecahedronGeometry(1.88, 1)),
    crackedSkinMat,
  );
  upperChest.scale.set(1.34, 1.04, 0.86);
  upperChest.position.set(0, 2.25, 0.06);
  upperChest.castShadow = true;
  upperChest.receiveShadow = true;
  torsoGroup.add(upperChest);

  // Sculpted Pec Armor Plates
  for (const sx of [-1, 1] as const) {
    const pec = new THREE.Mesh(
      regGeo(new THREE.DodecahedronGeometry(0.95, 1)),
      crackedSkinMat,
    );
    pec.scale.set(1.14, 0.82, 0.74);
    pec.position.set(sx * 0.92, 2.38, 0.92);
    pec.rotation.y = sx * 0.16;
    pec.castShadow = true;
    torsoGroup.add(pec);

    // Jagged Rib / Trap Spine Plates
    const trap = new THREE.Mesh(
      regGeo(new THREE.ConeGeometry(0.72, 1.45, 6)),
      obsidianArmorMat,
    );
    trap.position.set(sx * 1.15, 3.35, -0.18);
    trap.rotation.z = -sx * 0.65;
    trap.castShadow = true;
    torsoGroup.add(trap);
  }

  // Central Glowing Red Chest Core & Sternum Magma Fissure
  const chestCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.38, 0)), redGlowMat);
  chestCore.scale.set(0.65, 2.65, 0.45);
  chestCore.position.set(0, 2.25, 1.28);
  torsoGroup.add(chestCore);

  for (const sx of [-1, 1]) {
    const vein = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.75, 0.08, 0.08)), redGlowMat);
    vein.position.set(sx * 0.56, 2.52, 1.32);
    vein.rotation.z = sx * 0.34;
    torsoGroup.add(vein);
  }

  // Spine dorsal obsidian ridge spikes along back
  for (let s = 0; s < 5; s++) {
    const sp = new THREE.Mesh(
      regGeo(new THREE.ConeGeometry(0.22, 0.85, 5)),
      obsidianArmorMat,
    );
    sp.position.set(0, 0.85 + s * 0.62, -1.05 - (s === 2 ? 0.14 : 0));
    sp.rotation.x = -0.95;
    sp.castShadow = true;
    torsoGroup.add(sp);
  }

  // Waist Chain Belt + Skull Buckle + Hanging Chains + Tattered Loincloth
  const waistChainsGroup = new THREE.Group();
  waistChainsGroup.position.set(0, 0.05, 0);
  torsoGroup.add(waistChainsGroup);

  const beltLinkGeo = regGeo(new THREE.TorusGeometry(0.18, 0.06, 6, 12));
  const beltCount = 16;
  for (let i = 0; i < beltCount; i++) {
    const ang = (i / beltCount) * Math.PI * 2;
    const link = new THREE.Mesh(beltLinkGeo, ironChainMat);
    link.position.set(Math.sin(ang) * 1.24, 0, Math.cos(ang) * 0.96);
    link.rotation.y = ang + (i % 2 === 0 ? 0.3 : -0.3);
    link.rotation.x = i % 2 === 0 ? 0.25 : Math.PI * 0.48;
    link.castShadow = true;
    waistChainsGroup.add(link);
  }

  // Center Skull Belt Buckle
  const skullBuckle = new THREE.Group();
  skullBuckle.position.set(0, 0.05, 1.04);
  waistChainsGroup.add(skullBuckle);
  const skullCranium = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.36, 0)), obsidianArmorMat);
  skullCranium.scale.set(1.05, 1.15, 0.8);
  skullBuckle.add(skullCranium);
  for (const ex of [-0.12, 0.12]) {
    const sEye = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.065, 6, 6)), redGlowMat);
    sEye.position.set(ex, 0.06, 0.25);
    skullBuckle.add(sEye);
  }
  for (const hx of [-0.26, 0.26]) {
    const sHorn = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.07, 0.36, 5)), obsidianArmorMat);
    sHorn.position.set(hx, 0.24, 0.06);
    sHorn.rotation.z = hx < 0 ? 0.55 : -0.55;
    skullBuckle.add(sHorn);
  }

  // Hanging Front & Side Iron Chains off belt
  for (const side of [-1, 1] as const) {
    for (let c = 0; c < 6; c++) {
      const t = c / 5;
      const hangLink = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.14, 0.045, 6, 10)), ironChainMat);
      hangLink.position.set(
        side * (0.28 + Math.sin(t * Math.PI) * 0.42),
        -0.18 - Math.sin(t * Math.PI) * 0.72,
        1.02 - t * 0.08,
      );
      hangLink.rotation.y = c % 2 === 0 ? 0 : Math.PI * 0.5;
      waistChainsGroup.add(hangLink);
    }
  }

  // Tattered Obsidian & Dark-Purple Loincloth
  const loinclothGroup = new THREE.Group();
  loinclothGroup.position.set(0, -0.05, 0.85);
  torsoGroup.add(loinclothGroup);
  const clothMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x181122,
      emissive: new THREE.Color(0x280c42),
      emissiveIntensity: 0.45,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  const centerCloth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.95, 1.95, 0.09)), clothMat);
  centerCloth.position.set(0, -0.95, 0.06);
  centerCloth.rotation.x = -0.08;
  centerCloth.castShadow = true;
  loinclothGroup.add(centerCloth);
  for (const sx of [-1, 1]) {
    const flankCloth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.55, 1.65, 0.08)), clothMat);
    flankCloth.position.set(sx * 0.88, -0.82, -0.18);
    flankCloth.rotation.z = -sx * 0.16;
    flankCloth.rotation.y = sx * 0.45;
    loinclothGroup.add(flankCloth);
  }

  // =========================================================================
  // HEAD, GLOWING RED EYES, FANGED JAW & CURVED DEMON HORNS
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.65, 0.36);
  torsoGroup.add(headGroup);

  const cranium = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.68, 1)), crackedSkinMat);
  cranium.scale.set(0.94, 1.12, 1.05);
  cranium.position.set(0, 0.35, 0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Heavy Brow Ridge + Glowing Red Eyes
  const brow = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.88, 0.22, 0.42)), obsidianArmorMat);
  brow.position.set(0, 0.48, 0.48);
  headGroup.add(brow);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.24, 0.09, 0.12)), redGlowMat);
    eye.position.set(sx * 0.24, 0.36, 0.64);
    eye.rotation.z = sx * 0.28;
    eye.rotation.y = sx * 0.18;
    headGroup.add(eye);

    const ear = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.14, 0.56, 4)), obsidianArmorMat);
    ear.position.set(sx * 0.68, 0.34, 0.02);
    ear.rotation.z = -sx * 1.08;
    ear.rotation.y = -sx * 0.25;
    headGroup.add(ear);
  }

  // Animated Lower Jaw with Glowing Red Maw & Jagged Fangs
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.08, 0.12);
  headGroup.add(jawGroup);

  const lowerJaw = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.62, 0.34, 0.58)), obsidianArmorMat);
  lowerJaw.position.set(0, -0.14, 0.28);
  jawGroup.add(lowerJaw);

  const innerMawGlow = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.24, 8, 8)), redGlowMat);
  innerMawGlow.scale.set(1.2, 0.55, 0.8);
  innerMawGlow.position.set(0, 0.06, 0.36);
  jawGroup.add(innerMawGlow);

  for (let f = -2; f <= 2; f++) {
    const fangLow = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.045, 0.18, 4)), redGlowMat);
    fangLow.position.set(f * 0.1, 0.06, 0.55 - Math.abs(f) * 0.04);
    jawGroup.add(fangLow);

    const fangUp = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.048, 0.2, 4)), redGlowMat);
    fangUp.rotation.x = Math.PI;
    fangUp.position.set(f * 0.1, 0.16, 0.62 - Math.abs(f) * 0.04);
    headGroup.add(fangUp);
  }

  // Massive Multi-Pronged Sweeping Curved Demon Horns + Crown Crest
  for (const sx of [-1, 1] as const) {
    const hornBase = new THREE.Group();
    hornBase.position.set(sx * 0.44, 0.62, 0.02);
    headGroup.add(hornBase);

    const seg1 = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.24, 0.95, 7)), obsidianArmorMat);
    seg1.position.set(sx * 0.42, 0.26, -0.05);
    seg1.rotation.z = -sx * 0.95;
    seg1.rotation.x = -0.16;
    seg1.castShadow = true;
    hornBase.add(seg1);

    const seg2 = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.18, 1.15, 7)), obsidianArmorMat);
    seg2.position.set(sx * 0.92, 0.88, -0.12);
    seg2.rotation.z = -sx * 0.35;
    seg2.rotation.x = 0.12;
    seg2.castShadow = true;
    hornBase.add(seg2);

    const tip = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.12, 1.02, 6)), obsidianArmorMat);
    tip.position.set(sx * 0.95, 1.68, 0.12);
    tip.rotation.z = sx * 0.26;
    tip.rotation.x = 0.32;
    tip.castShadow = true;
    hornBase.add(tip);

    // Secondary Inner Horn Spire
    const innerHorn = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.14, 1.05, 6)), obsidianArmorMat);
    innerHorn.position.set(sx * 0.24, 0.95, 0.1);
    innerHorn.rotation.z = -sx * 0.18;
    innerHorn.castShadow = true;
    hornBase.add(innerHorn);
  }
  const centerCrownSpire = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.18, 1.25, 5)), obsidianArmorMat);
  centerCrownSpire.position.set(0, 1.32, 0.14);
  centerCrownSpire.rotation.x = 0.12;
  centerCrownSpire.castShadow = true;
  headGroup.add(centerCrownSpire);

  const eyeLight = new THREE.PointLight(0xff2040, 2.8, 14, 1.5);
  eyeLight.position.set(0, 0.45, 1.25);
  headGroup.add(eyeLight);

  // =========================================================================
  // PURPLE & BLACK DARK ENERGY BACK AURA + PHASE 3 TRANSFORMATION SPIRES
  // =========================================================================
  const backAuraGroup = new THREE.Group();
  backAuraGroup.position.set(0, 2.55, -0.65);
  torsoGroup.add(backAuraGroup);

  const auraWisps: THREE.Mesh[] = [];
  const wispGeo = regGeo(new THREE.PlaneGeometry(3.4, 4.2));
  for (let i = 0; i < 8; i++) {
    const wisp = new THREE.Mesh(wispGeo, darkSmokeMat);
    const ang = ((i - 3.5) / 4) * 1.15;
    wisp.position.set(Math.sin(ang) * 2.25, 0.45 + Math.cos(ang) * 1.2, -0.25 - (i % 2) * 0.35);
    wisp.rotation.z = -ang * 0.45;
    backAuraGroup.add(wisp);
    auraWisps.push(wisp);
  }

  const auraLight = new THREE.PointLight(0xa855f7, 6.2, 26, 1.35);
  auraLight.position.set(0, 0.9, -0.5);
  backAuraGroup.add(auraLight);

  const phase3SpireGroup = new THREE.Group();
  phase3SpireGroup.position.set(0, 2.75, -0.85);
  phase3SpireGroup.visible = false;
  torsoGroup.add(phase3SpireGroup);

  const phase3Flames: THREE.Mesh[] = [];
  for (const sx of [-1, 1] as const) {
    for (let f = 0; f < 4; f++) {
      const blade = new THREE.Mesh(
        regGeo(new THREE.ConeGeometry(0.36, 2.8 + f * 0.55, 5)),
        f % 2 === 0 ? purpleEnergyMat : redGlowMat,
      );
      blade.position.set(sx * (1.2 + f * 0.65), 0.75 + f * 0.52, -0.25);
      blade.rotation.z = -sx * (0.45 + f * 0.24);
      blade.rotation.x = -0.22;
      phase3SpireGroup.add(blade);
      phase3Flames.push(blade);
    }
  }

  // =========================================================================
  // MASSIVE SPIKED PAULDRONS, ARMS, IRON SHACKLES + CHAINS & CLAWED HANDS
  // =========================================================================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 2.48, 3.05, 0.05);
    torsoGroup.add(shoulder);

    // Jagged Obsidian Spiked Pauldron
    const pauldronMain = new THREE.Mesh(
      regGeo(new THREE.DodecahedronGeometry(1.08, 1)),
      crackedSkinMat,
    );
    pauldronMain.scale.set(1.22, 0.85, 1.05);
    pauldronMain.position.set(side * 0.16, 0.34, 0);
    pauldronMain.castShadow = true;
    shoulder.add(pauldronMain);

    for (let s = 0; s < 3; s++) {
      const pSpike = new THREE.Mesh(
        regGeo(new THREE.ConeGeometry(0.24, 1.08 - s * 0.12, 5)),
        obsidianArmorMat,
      );
      pSpike.position.set(side * (0.45 + s * 0.26), 0.92 - s * 0.18, -0.05 + s * 0.12);
      pSpike.rotation.z = -side * (0.35 + s * 0.34);
      pSpike.castShadow = true;
      shoulder.add(pSpike);
    }

    // Upper Arm Muscle Mass
    const upperArm = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.68, 0.58, 2.05, 9)),
      crackedSkinMat,
    );
    upperArm.position.set(side * 0.28, -0.95, 0);
    upperArm.rotation.z = side * 0.12;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.38, -2.02, 0.05);
    shoulder.add(elbow);

    // Giant Forearm + Heavy Iron Shackles / Cuffs with Spikes
    const forearm = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.74, 0.56, 2.1, 9)),
      crackedSkinMat,
    );
    forearm.position.set(0, -1.05, 0.12);
    forearm.rotation.x = -0.14;
    forearm.castShadow = true;
    elbow.add(forearm);

    const shackleRing = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.88, 0.92, 0.85, 12)),
      ironChainMat,
    );
    shackleRing.position.set(0, -1.18, 0.14);
    shackleRing.rotation.x = -0.14;
    shackleRing.castShadow = true;
    elbow.add(shackleRing);

    const shackleTrim = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.92, 0.08, 6, 16)),
      ironChainMat,
    );
    shackleTrim.rotation.x = Math.PI * 0.5 - 0.14;
    shackleTrim.position.set(0, -0.82, 0.1);
    elbow.add(shackleTrim);

    for (let sp = 0; sp < 6; sp++) {
      const ang = (sp / 6) * Math.PI * 2;
      const cuffSpike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.085, 0.32, 4)), ironChainMat);
      cuffSpike.position.set(Math.cos(ang) * 0.95, -1.15, 0.14 + Math.sin(ang) * 0.95);
      cuffSpike.rotation.z = -Math.cos(ang) * 1.4;
      cuffSpike.rotation.x = Math.sin(ang) * 1.4;
      elbow.add(cuffSpike);
    }

    // Hanging Chains attached to Forearm Shackle
    const chainGroup = new THREE.Group();
    chainGroup.position.set(side * 0.72, -1.15, 0.18);
    elbow.add(chainGroup);
    for (let c = 0; c < 6; c++) {
      const link = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.16, 0.05, 6, 10)), ironChainMat);
      link.position.set(side * c * 0.05, -c * 0.25, -c * 0.02);
      link.rotation.y = c % 2 === 0 ? 0.2 : Math.PI * 0.5 + 0.2;
      link.castShadow = true;
      chainGroup.add(link);
    }

    // Giant Monstrous Clawed Hand
    const wrist = new THREE.Group();
    wrist.position.set(0, -2.18, 0.25);
    elbow.add(wrist);

    const palm = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.95, 0.85, 0.62)),
      crackedSkinMat,
    );
    palm.position.set(0, -0.35, 0);
    palm.castShadow = true;
    wrist.add(palm);

    const fingers: THREE.Group[] = [];
    for (let f = 0; f < 5; f++) {
      const fGroup = new THREE.Group();
      const isThumb = f === 0;
      const fx = isThumb ? -side * 0.52 : (f - 2.5) * 0.24;
      const fy = isThumb ? -0.25 : -0.74;
      const fz = isThumb ? 0.24 : 0.08;
      fGroup.position.set(fx, fy, fz);
      if (isThumb) {
        fGroup.rotation.z = -side * 0.58;
      }

      const segA = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.095, 0.075, 0.42, 6)),
        crackedSkinMat,
      );
      segA.position.set(0, -0.2, 0);
      fGroup.add(segA);

      const clawTip = new THREE.Mesh(
        regGeo(new THREE.ConeGeometry(0.082, 0.48, 5)),
        obsidianArmorMat,
      );
      clawTip.position.set(0, -0.56, 0.08);
      clawTip.rotation.x = Math.PI + 0.28;
      fGroup.add(clawTip);

      const clawVein = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.04, 0.28, 0.04)), redGlowMat);
      clawVein.position.set(0, -0.25, 0.08);
      fGroup.add(clawVein);

      wrist.add(fGroup);
      fingers.push(fGroup);
    }

    return { shoulder, elbow, wrist, fingers, chainGroup };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // MASSIVE ARMORED & MAGMA-CRACKED LEGS + GREAVES
  // =========================================================================
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 1.18, -0.22, 0);
    hipPivot.add(hip);

    const thigh = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.92, 0.72, 1.85, 9)),
      crackedSkinMat,
    );
    thigh.position.set(side * 0.08, -0.88, 0.04);
    thigh.rotation.z = -side * 0.06;
    thigh.castShadow = true;
    hip.add(thigh);

    // Front Glowing Magma Crack Strip down Thigh
    const thighCrack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.12, 1.25, 0.12)), redGlowMat);
    thighCrack.position.set(side * 0.06, -0.85, 0.76);
    thighCrack.rotation.z = side * 0.12;
    hip.add(thighCrack);

    const knee = new THREE.Group();
    knee.position.set(side * 0.12, -1.8, 0.06);
    hip.add(knee);

    const kneeSpike = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.32, 0.65, 5)), obsidianArmorMat);
    kneeSpike.position.set(0, 0.05, 0.72);
    kneeSpike.rotation.x = 1.2;
    knee.add(kneeSpike);

    const shin = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.74, 0.56, 1.55, 9)),
      obsidianArmorMat,
    );
    shin.position.set(0, -0.78, -0.02);
    shin.castShadow = true;
    knee.add(shin);

    const shinCrack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.1, 1.05, 0.1)), redGlowMat);
    shinCrack.position.set(0, -0.75, 0.56);
    knee.add(shinCrack);

    const foot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.12, 0.44, 1.55)), obsidianArmorMat);
    foot.position.set(0, -1.5, 0.25);
    foot.castShadow = true;
    foot.receiveShadow = true;
    knee.add(foot);

    for (const cx of [-0.36, 0, 0.36]) {
      const toeClaw = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.11, 0.44, 4)), ironChainMat);
      toeClaw.position.set(cx, -1.56, 1.05);
      toeClaw.rotation.x = Math.PI * 0.52;
      knee.add(toeClaw);
    }

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    hipPivot,
    torsoGroup,
    chestCore,
    headGroup,
    jawGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    leftFingers: leftArm.fingers,
    leftChainGroup: leftArm.chainGroup,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    rightFingers: rightArm.fingers,
    rightChainGroup: rightArm.chainGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    loinclothGroup,
    waistChainsGroup,
    backAuraGroup,
    phase3SpireGroup,
    auraWisps,
    phase3Flames,
    auraLight,
    eyeLight,
    obsidianArmorMat,
    crackedSkinMat,
    redGlowMat,
    purpleEnergyMat,
    darkSmokeMat,
    ironChainMat,
    dispose: () => {
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
    },
  };
}

export function buildDarknessMinionRig(variantIndex = 0): DarknessMinionRig {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };

  const bodyMat = regMat(
    new THREE.MeshStandardMaterial({
      color: variantIndex % 2 === 0 ? 0x16111e : 0x1a1216,
      emissive: new THREE.Color(0x3a0c4a),
      emissiveIntensity: 0.45,
      roughness: 0.65,
      metalness: 0.25,
    }),
  );

  const eyeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2b48,
      emissive: new THREE.Color(0xff1e3c),
      emissiveIntensity: 2.4,
      roughness: 0.15,
      toneMapped: false,
    }),
  );

  const purpleMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xb95cff,
      emissive: new THREE.Color(0x9333ea),
      emissiveIntensity: 2.0,
      roughness: 0.2,
      toneMapped: false,
    }),
  );

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 1.05, 0);
  root.add(bodyPivot);

  const torso = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.42, 0)), bodyMat);
  torso.scale.set(1.15, 1.32, 0.86);
  torso.position.set(0, 0.45, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const coreMesh = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.16, 0)), purpleMat);
  coreMesh.scale.set(0.85, 1.45, 0.45);
  coreMesh.position.set(0, 0.5, 0.34);
  bodyPivot.add(coreMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.12, 0.12);
  bodyPivot.add(headGroup);

  const headMesh = new THREE.Mesh(regGeo(new THREE.DodecahedronGeometry(0.24, 0)), bodyMat);
  headMesh.scale.set(0.95, 1.05, 1.1);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.08, 0.035, 0.05)), eyeMat);
    eye.position.set(sx * 0.09, 0.04, 0.22);
    eye.rotation.z = sx * 0.25;
    headGroup.add(eye);

    const horn = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.065, 0.42, 5)), bodyMat);
    horn.position.set(sx * 0.17, 0.25, -0.02);
    horn.rotation.z = -sx * 0.42;
    horn.castShadow = true;
    headGroup.add(horn);
  }

  const makeArm = (sx: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.52, 0.85, 0.04);
    bodyPivot.add(arm);
    const limb = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.12, 0.09, 0.88, 6)), bodyMat);
    limb.position.set(0, -0.42, 0.06);
    limb.castShadow = true;
    arm.add(limb);
    const claw = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.08, 0.32, 4)), eyeMat);
    claw.position.set(0, -0.96, 0.14);
    claw.rotation.x = Math.PI + 0.35;
    arm.add(claw);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const makeLeg = (sx: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.24, 0, 0);
    bodyPivot.add(leg);
    const thigh = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.98, 6)), bodyMat);
    thigh.position.set(0, -0.5, 0);
    thigh.castShadow = true;
    leg.add(thigh);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const auraRingGeo = regGeo(new THREE.RingGeometry(0.55, 0.72, 20));
  auraRingGeo.rotateX(-Math.PI / 2);
  const auraRing = new THREE.Mesh(auraRingGeo, purpleMat);
  auraRing.position.set(0, 0.04, 0);
  root.add(auraRing);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coreMesh,
    auraRing,
    bodyMat,
    eyeMat,
    purpleMat,
    dispose: () => {
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
    },
  };
}
