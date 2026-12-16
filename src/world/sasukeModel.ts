import * as THREE from 'three';

export type SasukeRigVariant = 'boss' | 'shadow';

export interface SasukeRig {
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
  swordMesh: THREE.Group;
  scabbardHilt: THREE.Group;
  chidoriGroup: THREE.Group;
  chidoriLight: THREE.PointLight | null;
  auraRing: THREE.Mesh | null;
  ropeTailL: THREE.Group;
  ropeTailR: THREE.Group;
  hakamaSkirt: THREE.Group;
  sharinganEyeBurst: THREE.Mesh | null;
  setWeaponDrawn: (drawn: boolean) => void;
  setChidoriIntensity: (intensity: number, timeSec?: number) => void;
  setFlash: (amount: number) => void;
  dispose: () => void;
}

/**
 * Generates the crimson 3-tomoe Sharingan texture matching the reference eye image:
 * thick black outer ring, deep crimson outer iris band, vivid crimson iris,
 * radial iris striations, central black pupil, 3 teardrop tomoe, and bright specular gleam.
 */
export function createSharinganTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const r = size * 0.45;

  ctx.clearRect(0, 0, size, size);

  // Dark crimson outer limbus band
  ctx.fillStyle = '#531312';
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Vivid crimson inner iris
  ctx.fillStyle = '#b9241e';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.83, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial striation markings around outer & inner iris
  ctx.strokeStyle = 'rgba(20, 6, 6, 0.58)';
  ctx.lineWidth = Math.max(1.2, size * 0.008);
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const inner = r * (0.62 + (i % 3) * 0.04);
    const outer = r * 0.825;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(ang) * inner, c + Math.sin(ang) * inner);
    ctx.lineTo(c + Math.cos(ang) * outer, c + Math.sin(ang) * outer);
    ctx.stroke();
  }

  // Subtle concentric ring under tomoe
  ctx.strokeStyle = 'rgba(20, 6, 6, 0.42)';
  ctx.lineWidth = Math.max(1.2, size * 0.01);
  ctx.beginPath();
  ctx.arc(c, c, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  // 3 teardrop tomoe positioned at 120 deg intervals (top, bottom-left, bottom-right)
  ctx.fillStyle = '#090607';
  const tomoeOrbit = r * 0.56;
  const tomoeHeadR = r * 0.135;
  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const tx = c + Math.cos(ang) * tomoeOrbit;
    const ty = c + Math.sin(ang) * tomoeOrbit;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, tomoeHeadR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-tomoeHeadR * 0.9, 0);
    ctx.quadraticCurveTo(-tomoeHeadR * 1.65, tomoeHeadR * 1.45, -tomoeHeadR * 0.2, tomoeHeadR * 1.9);
    ctx.quadraticCurveTo(-tomoeHeadR * 0.45, tomoeHeadR * 0.9, tomoeHeadR * 0.45, tomoeHeadR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Central black pupil
  ctx.fillStyle = '#070506';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.27, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer black border
  ctx.strokeStyle = '#080506';
  ctx.lineWidth = Math.max(2.5, size * 0.04);
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp white specular gleam matching reference angle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c - r * 0.56, c + r * 0.22, r * 0.125, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const sharedSharinganTexCache = new Map<number, THREE.CanvasTexture>();

export function getSharedSharinganTexture(size = 256): THREE.CanvasTexture {
  const existing = sharedSharinganTexCache.get(size);
  if (existing) return existing;
  const tex = createSharinganTexture(size);
  sharedSharinganTexCache.set(size, tex);
  return tex;
}

/**
 * Builds an articulated 3D Sasuke character matching the reference design:
 * - Spiky jet-black hair with cheek bangs and swept back spikes
 * - Light-grey open-zipped short-sleeve high-collar tunic
 * - Dark slate-navy pleated waist wrap / hakama skirt
 * - Thick braided purple rope belt (shimenawa) tied in front with hanging ends
 * - Black forearm bracers, dark charcoal cropped pants, olive shin wraps & sandals
 * - Angled black back scabbard + straight Kusanagi katana
 *
 * CRITICAL: When variant === 'shadow', Sharingan eye elements are strictly omitted
 * per design specification (eyes are fierce shadow cyan/indigo instead).
 */
export function createSasukeRig(options: {
  variant: SasukeRigVariant;
  sharinganTex?: THREE.Texture;
}): SasukeRig {
  const { variant, sharinganTex } = options;
  const isShadow = variant === 'shadow';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const ownTextures: THREE.Texture[] = [];

  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Faithful palette sampled directly from the Sasuke reference illustration
  const flashEmissive = new THREE.Color(0x000000);

  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2d2ba,
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  );

  const hairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x10141f,
      roughness: 0.56,
      metalness: 0.14,
      emissive: 0x04060c,
      emissiveIntensity: 0.1,
    }),
  );

  const tunicMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc6cbd2,
      roughness: 0.7,
      metalness: 0.06,
      sheen: 0.35,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0xf1f5f9),
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  );

  const hakamaMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b4254,
      roughness: 0.72,
      metalness: 0.08,
      sheen: 0.38,
      sheenRoughness: 0.74,
      sheenColor: new THREE.Color(0x64748b),
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  );

  const ropeMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f577f,
      roughness: 0.74,
      metalness: 0.06,
      sheen: 0.3,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xa78bfa),
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  );

  const ropeGrooveMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f2e4c,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );

  const bracerMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x181b22,
      roughness: 0.46,
      metalness: 0.24,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
    }),
  );

  const pantsMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x171920,
      roughness: 0.76,
      metalness: 0.06,
    }),
  );

  const shinWrapMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x525647,
      roughness: 0.8,
      metalness: 0.04,
    }),
  );

  const sandalMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x262925,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );

  const steelMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.12,
      metalness: 0.96,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.65,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.24,
    }),
  );

  const scabbardMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x12141a,
      roughness: 0.28,
      metalness: 0.44,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35,
    }),
  );

  const silverMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c4d4,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 1.45,
    }),
  );

  const chidoriMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 2.35,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      roughness: 0.1,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const scleraMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f4f6,
      roughness: 0.18,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color(0x333333),
      emissiveIntensity: 0.2,
    }),
  );

  const resolvedSharinganTex = isShadow
    ? undefined
    : (sharinganTex ?? getSharedSharinganTexture(256));

  const eyeIrisMat = regMat(
    isShadow
      ? new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x6366f1),
          emissiveIntensity: 1.5,
          roughness: 0.14,
          clearcoat: 0.9,
          clearcoatRoughness: 0.06,
          toneMapped: false,
        })
      : new THREE.MeshPhysicalMaterial({
          // Faithful Sharingan texture matching original Sasuke boss eyes
          map: resolvedSharinganTex,
          emissiveMap: resolvedSharinganTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.95,
          roughness: 0.14,
          clearcoat: 0.9,
          clearcoatRoughness: 0.06,
        }),
  );

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  // =========================================================================
  // TORSO — Light-grey open-zipped short-sleeve high-collar tunic
  // =========================================================================
  const torso = new THREE.Group();
  hips.add(torso);

  const waistMesh = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.165, 0.15, 0.22, 14)),
    tunicMat,
  );
  waistMesh.scale.set(1.16, 1, 0.74);
  waistMesh.position.y = 0.12;
  waistMesh.castShadow = true;
  torso.add(waistMesh);

  const chestMesh = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.205, 0.168, 0.32, 16)),
    tunicMat,
  );
  chestMesh.scale.set(1.18, 1, 0.74);
  chestMesh.position.y = 0.37;
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Exposed V-neck chest skin (open zipper look from reference)
  const chestV = new THREE.Mesh(
    regGeo(new THREE.ConeGeometry(0.068, 0.19, 4)),
    skinMat,
  );
  chestV.scale.set(0.95, 1, 0.42);
  chestV.rotation.x = Math.PI;
  chestV.position.set(0, 0.44, 0.122);
  torso.add(chestV);

  // Zipper line below V-opening
  const zipperLine = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.012, 0.21, 0.012)),
    silverMat,
  );
  zipperLine.position.set(0, 0.24, 0.124);
  torso.add(zipperLine);

  // Iconic crisp upturned Uchiha high collar (left/right & back wrap)
  const highCollar = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.118, 0.106, 0.135, 16, 1, true, Math.PI * 0.16, Math.PI * 1.68)),
    tunicMat,
  );
  highCollar.material = tunicMat;
  highCollar.position.set(0, 0.56, -0.008);
  highCollar.rotation.y = Math.PI;
  // Add thickness to collar using second outer shell
  const highCollarOuter = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.126, 0.112, 0.135, 16, 1, true, Math.PI * 0.16, Math.PI * 1.68)),
    tunicMat,
  );
  highCollarOuter.position.copy(highCollar.position);
  highCollarOuter.rotation.copy(highCollar.rotation);
  const collarL = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.022, 0.135, 0.075)),
    tunicMat,
  );
  collarL.position.set(0.088, 0.555, 0.052);
  collarL.rotation.y = -0.52;
  const collarR = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.022, 0.135, 0.075)),
    tunicMat,
  );
  collarR.position.set(-0.088, 0.555, 0.052);
  collarR.rotation.y = 0.52;
  torso.add(highCollar, highCollarOuter, collarL, collarR);

  // Neck
  const neck = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.055, 0.064, 0.11, 12)),
    skinMat,
  );
  neck.position.set(0, 0.555, 0.005);
  torso.add(neck);

  // =========================================================================
  // DARK SLATE-NAVY HAKAMA WAIST WRAP + BRAIDED PURPLE ROPE BELT
  // =========================================================================
  const hakamaSkirt = new THREE.Group();
  hips.add(hakamaSkirt);

  // Upper flared collar of navy waist wrap above the rope belt
  const upperSashWrap = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.188, 0.165, 0.11, 16)),
    hakamaMat,
  );
  upperSashWrap.scale.set(1.16, 1, 0.78);
  upperSashWrap.position.y = 0.08;
  hakamaSkirt.add(upperSashWrap);

  // Front-split pleated skirt panels (left, right, back) so legs kick freely
  const skirtBack = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.175, 0.255, 0.42, 16, 1, false, Math.PI * 0.45, Math.PI * 1.1)),
    hakamaMat,
  );
  skirtBack.scale.set(1.15, 1, 0.86);
  skirtBack.position.set(0, -0.18, -0.01);
  skirtBack.castShadow = true;
  const skirtL = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.17, 0.4, 0.14)),
    hakamaMat,
  );
  skirtL.position.set(0.145, -0.175, 0.04);
  skirtL.rotation.set(-0.06, 0.12, -0.18);
  skirtL.castShadow = true;
  const skirtR = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.17, 0.4, 0.14)),
    hakamaMat,
  );
  skirtR.position.set(-0.145, -0.175, 0.04);
  skirtR.rotation.set(-0.06, -0.12, 0.18);
  skirtR.castShadow = true;
  hakamaSkirt.add(skirtBack, skirtL, skirtR);

  // Thick braided purple rope belt (two stacked coils + front knot + hanging braided tails)
  const ropeUpper = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.176, 0.032, 10, 24)),
    ropeMat,
  );
  ropeUpper.rotation.x = Math.PI / 2;
  ropeUpper.scale.set(1.14, 0.78, 1);
  ropeUpper.position.y = 0.032;
  const ropeLower = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.18, 0.032, 10, 24)),
    ropeMat,
  );
  ropeLower.rotation.x = Math.PI / 2;
  ropeLower.scale.set(1.15, 0.79, 1);
  ropeLower.position.y = -0.016;
  hakamaSkirt.add(ropeUpper, ropeLower);

  // Diagonal braid rings around the purple rope belt
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const band = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.033, 0.006, 6, 10)),
      ropeGrooveMat,
    );
    band.position.set(Math.cos(a) * 0.2, 0.008, Math.sin(a) * 0.142);
    band.rotation.y = -a;
    band.rotation.x = 0.48;
    hakamaSkirt.add(band);
  }

  // Center front bow knot + thick hanging braided rope tails
  const knotCore = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.048, 12, 10)),
    ropeMat,
  );
  knotCore.scale.set(1.25, 0.95, 0.82);
  knotCore.position.set(0, 0.006, 0.148);
  hakamaSkirt.add(knotCore);

  const buildRopeTail = (side: -1 | 1): THREE.Group => {
    const tail = new THREE.Group();
    tail.position.set(side * 0.032, -0.018, 0.152);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.035, -0.14, 0.024),
      new THREE.Vector3(side * 0.068, -0.32, 0.012),
      new THREE.Vector3(side * 0.048, -0.46, -0.004),
    ]);
    const mesh = new THREE.Mesh(
      regGeo(new THREE.TubeGeometry(curve, 12, 0.027, 8, false)),
      ropeMat,
    );
    mesh.castShadow = true;
    const endTie = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.022, 0.014, 0.055, 8)),
      ropeGrooveMat,
    );
    endTie.position.set(side * 0.048, -0.47, -0.004);
    tail.add(mesh, endTie);
    hakamaSkirt.add(tail);
    return tail;
  };
  const ropeTailL = buildRopeTail(1);
  const ropeTailR = buildRopeTail(-1);

  // Back angled black Kusanagi scabbard strapped behind waist
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(0, 0.06, -0.155);
  scabbardGroup.rotation.z = -0.82;
  const scabbardTube = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.022, 0.019, 0.96, 12)),
    scabbardMat,
  );
  scabbardTube.castShadow = true;
  scabbardGroup.add(scabbardTube);

  const scabbardHilt = new THREE.Group();
  scabbardHilt.position.set(0, 0.6, 0);
  const sheathedGrip = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12)),
    scabbardMat,
  );
  const sheathedCollar = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.023, 0.022, 0.03, 12)),
    silverMat,
  );
  sheathedCollar.position.y = -0.125;
  scabbardHilt.add(sheathedGrip, sheathedCollar);
  scabbardGroup.add(scabbardHilt);
  hips.add(scabbardGroup);

  // =========================================================================
  // HEAD, ANIME FACE, EYES & ICONIC SPIKY UCHIHA HAIR
  // =========================================================================
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.01);
  torso.add(head);

  const cranium = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.132, 18, 16)),
    skinMat,
  );
  cranium.scale.set(0.92, 1.06, 0.96);
  cranium.position.y = 0.055;
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(
    regGeo(new THREE.ConeGeometry(0.098, 0.12, 14)),
    skinMat,
  );
  jaw.rotation.x = Math.PI;
  jaw.scale.set(0.88, 1.0, 0.78);
  jaw.position.set(0, -0.025, 0.018);
  head.add(jaw);

  // Ears
  for (const sx of [-1, 1] as const) {
    const ear = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.024, 8, 8)),
      skinMat,
    );
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(sx * 0.12, 0.04, -0.008);
    head.add(ear);
  }

  // Sharp anime eyebrows + nose + serious mouth
  const browMat = hairMat;
  for (const sx of [-1, 1] as const) {
    const sclera = new THREE.Mesh(
      regGeo(new THREE.PlaneGeometry(0.044, 0.023)),
      scleraMat,
    );
    sclera.position.set(sx * 0.044, 0.052, 0.118);
    sclera.rotation.y = sx * 0.18;
    head.add(sclera);

    const irisDisc = new THREE.Mesh(
      regGeo(new THREE.CircleGeometry(0.0115, 20)),
      eyeIrisMat,
    );
    irisDisc.position.set(sx * 0.044, 0.052, 0.121);
    irisDisc.rotation.y = sx * 0.18;
    head.add(irisDisc);

    const brow = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.046, 0.007, 0.012)),
      browMat,
    );
    brow.position.set(sx * 0.045, 0.072, 0.12);
    brow.rotation.set(0, sx * 0.18, sx * -0.16);
    head.add(brow);
  }

  // Subtle Sharingan eye aura burst disc (only on Boss variant during Genjutsu)
  let sharinganEyeBurst: THREE.Mesh | null = null;
  if (!isShadow && resolvedSharinganTex) {
    const burstMat = regMat(
      new THREE.MeshBasicMaterial({
        map: resolvedSharinganTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    sharinganEyeBurst = new THREE.Mesh(
      regGeo(new THREE.CircleGeometry(0.42, 32)),
      burstMat,
    );
    sharinganEyeBurst.position.set(0, 0.055, 0.18);
    head.add(sharinganEyeBurst);
  }

  // Sculpted dark Uchiha hair cap
  const hairCap = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.144, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.position.set(0, 0.068, -0.012);
  hairCap.rotation.x = -0.24;
  hairCap.castShadow = true;
  head.add(hairCap);

  const addSpike = (
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    radius: number,
    len: number,
    flatZ = 0.56,
  ) => {
    const geo = regGeo(new THREE.ConeGeometry(radius, len, 6));
    geo.scale(1.0, 1.0, flatZ);
    geo.translate(0, len * 0.5, 0);
    const m = new THREE.Mesh(geo, hairMat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    head.add(m);
  };

  // Forehead jagged fringe bangs between eyes
  addSpike(0.0, 0.138, 0.108, 2.75, 0.0, 0.02, 0.028, 0.125, 0.45);
  addSpike(0.038, 0.136, 0.102, 2.7, 0.25, -0.14, 0.024, 0.115, 0.45);
  addSpike(-0.038, 0.136, 0.102, 2.7, -0.25, 0.14, 0.024, 0.115, 0.45);

  // Two long signature cheek-framing bangs hanging down past chin
  for (const sx of [-1, 1] as const) {
    addSpike(sx * 0.095, 0.125, 0.088, 2.86, sx * 0.25, sx * 0.16, 0.03, 0.255, 0.48);
    addSpike(sx * 0.114, 0.105, 0.048, 2.9, sx * 0.42, sx * 0.22, 0.028, 0.22, 0.5);
  }

  // Iconic back-swept duckbutt crown & radial spikes (matches Sasuke's silhouette)
  const backSpikes: Array<[number, number, number, number, number, number, number, number]> = [
    [0.0, 0.155, -0.04, -0.78, 0, 0, 0.056, 0.25],
    [0.05, 0.15, -0.04, -0.82, 0.18, -0.45, 0.048, 0.23],
    [-0.05, 0.15, -0.04, -0.82, -0.18, 0.45, 0.048, 0.23],
    [0.08, 0.125, -0.05, -0.96, 0.22, -0.88, 0.044, 0.22],
    [-0.08, 0.125, -0.05, -0.96, -0.22, 0.88, 0.044, 0.22],
    [0.095, 0.075, -0.06, -1.12, 0.28, -1.16, 0.04, 0.21],
    [-0.095, 0.075, -0.06, -1.12, -0.28, 1.16, 0.04, 0.21],
    [0.0, 0.09, -0.11, -1.28, 0, 0, 0.054, 0.23],
    [0.065, 0.03, -0.1, -1.42, 0.18, -0.65, 0.04, 0.17],
    [-0.065, 0.03, -0.1, -1.42, -0.18, 0.65, 0.04, 0.17],
    [0.0, 0.01, -0.12, -1.55, 0, 0, 0.042, 0.16],
  ];
  for (const s of backSpikes) {
    addSpike(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], 0.56);
  }

  // =========================================================================
  // ARMS — Light-grey short sleeves + bare biceps + black forearm bracers
  // =========================================================================
  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.245, 0.48, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.068, 0.078, 0.19, 12)),
      tunicMat,
    );
    sleeve.position.y = -0.085;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.05, 0.045, 0.14, 12)),
      skinMat,
    );
    upperArm.position.y = -0.22;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearmSkin = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.044, 0.04, 0.09, 10)),
      skinMat,
    );
    forearmSkin.position.y = -0.045;
    elbow.add(forearmSkin);

    // Matte-black forearm bracer (reference match)
    const bracer = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.046, 0.039, 0.19, 12)),
      bracerMat,
    );
    bracer.position.y = -0.17;
    bracer.castShadow = true;
    elbow.add(bracer);

    // Fist / hand
    const hand = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.042, 10, 10)),
      skinMat,
    );
    hand.scale.set(0.88, 1.15, 0.96);
    hand.position.y = -0.295;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Chidori lightning cluster on left/right combat hand
  const chidoriGroup = new THREE.Group();
  chidoriGroup.position.set(0, -0.31, 0.02);
  chidoriGroup.visible = false;
  const chidoriCore = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.12, 14, 12)),
    chidoriMat,
  );
  chidoriGroup.add(chidoriCore);
  const boltGeo = regGeo(new THREE.BoxGeometry(0.014, 0.34, 0.014));
  for (let i = 0; i < 8; i++) {
    const bolt = new THREE.Mesh(boltGeo, chidoriMat);
    bolt.rotation.set(i * 0.9, i * 0.7, i * 1.15);
    chidoriGroup.add(bolt);
  }
  const chidoriLight = new THREE.PointLight(0x38bdf8, 0, 6.0, 1.7);
  chidoriGroup.add(chidoriLight);
  leftArm.elbow.add(chidoriGroup);

  // Right-hand drawn Kusanagi katana (straight black hilt, silver collar, straight blade)
  const swordMesh = new THREE.Group();
  swordMesh.position.set(0, -0.295, 0.022);
  swordMesh.rotation.set(Math.PI * 0.45, 0, 0);

  const kGrip = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.25, 10)),
    scabbardMat,
  );
  const kCollar = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.02, 0.0185, 0.028, 10)),
    silverMat,
  );
  kCollar.position.y = 0.135;
  const kBladeShape = new THREE.Shape();
  kBladeShape.moveTo(-0.019, 0);
  kBladeShape.lineTo(-0.018, 0.84);
  kBladeShape.lineTo(0.004, 1.02);
  kBladeShape.lineTo(0.017, 0.82);
  kBladeShape.lineTo(0.019, 0);
  kBladeShape.closePath();
  const kBlade = new THREE.Mesh(
    regGeo(
      new THREE.ExtrudeGeometry(kBladeShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2,
      }),
    ),
    steelMat,
  );
  kBlade.position.set(0, 0.148, -0.004);
  kBlade.castShadow = true;

  const kEdgeGlow = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(0.005, 0.84, 0.014)),
    chidoriMat,
  );
  kEdgeGlow.position.set(0, 0.58, 0);
  kEdgeGlow.visible = false;
  swordMesh.add(kGrip, kCollar, kBlade, kEdgeGlow);
  rightArm.elbow.add(swordMesh);

  // =========================================================================
  // LEGS — Cropped dark pants, olive shin wraps & open-toe ninja sandals
  // =========================================================================
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.42, 12)),
      pantsMat,
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const upperCalf = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.066, 0.056, 0.15, 12)),
      pantsMat,
    );
    upperCalf.position.y = -0.075;
    knee.add(upperCalf);

    // Olive-grey shin wraps
    const shinWrap = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.056, 0.045, 0.25, 12)),
      shinWrapMat,
    );
    shinWrap.position.y = -0.275;
    shinWrap.castShadow = true;
    knee.add(shinWrap);

    // Ankle & open-toe sandal
    const ankleSkin = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.06, 10)),
      skinMat,
    );
    ankleSkin.position.y = -0.425;
    knee.add(ankleSkin);

    const sandalSole = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.095, 0.03, 0.22)),
      sandalMat,
    );
    sandalSole.position.set(0, -0.485, 0.04);
    sandalSole.castShadow = true;
    const sandalStrap = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.098, 0.042, 0.09)),
      shinWrapMat,
    );
    sandalStrap.position.set(0, -0.46, 0.015);
    const toes = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.08, 0.028, 0.06)),
      skinMat,
    );
    toes.position.set(0, -0.465, 0.118);
    knee.add(sandalSole, sandalStrap, toes);

    return { hip, knee };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  // Subtle dark shadow aura ring on Shadow companion
  let auraRing: THREE.Mesh | null = null;
  if (isShadow) {
    const auraMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0x161224,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    auraRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(0.54, 0.7, 32)), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.03;
    root.add(auraRing);
  }

  const setWeaponDrawn = (drawn: boolean) => {
    swordMesh.visible = drawn;
    scabbardHilt.visible = !drawn;
  };
  setWeaponDrawn(!isShadow);

  const setChidoriIntensity = (intensity: number, timeSec = 0) => {
    const v = Math.max(0, intensity);
    chidoriGroup.visible = v > 0.02;
    kEdgeGlow.visible = v > 0.1;
    if (v > 0.02) {
      const pulse = 0.86 + Math.sin(timeSec * 38) * 0.24;
      chidoriGroup.scale.setScalar(Math.max(0.35, v * pulse));
      chidoriGroup.rotation.set(timeSec * 14, timeSec * 19, timeSec * 11);
      chidoriLight.intensity = 3.2 * v * pulse;
    } else {
      chidoriLight.intensity = 0;
    }
  };

  const setFlash = (amount: number) => {
    const f = Math.max(0, Math.min(1, amount));
    if (f > 0.01) {
      tunicMat.emissive.setHex(0xffffff);
      tunicMat.emissiveIntensity = f * 0.8;
      hakamaMat.emissive.setHex(0xffffff);
      hakamaMat.emissiveIntensity = f * 0.7;
      skinMat.emissive.setHex(0xffffff);
      skinMat.emissiveIntensity = f * 0.5;
    } else {
      tunicMat.emissive.copy(flashEmissive);
      tunicMat.emissiveIntensity = 0;
      hakamaMat.emissive.setHex(0x000000);
      hakamaMat.emissiveIntensity = 0;
      skinMat.emissive.setHex(0x000000);
      skinMat.emissiveIntensity = 0;
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of ownTextures) t.dispose();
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
    swordMesh,
    scabbardHilt,
    chidoriGroup,
    chidoriLight,
    auraRing,
    ropeTailL,
    ropeTailR,
    hakamaSkirt,
    sharinganEyeBurst,
    setWeaponDrawn,
    setChidoriIntensity,
    setFlash,
    dispose,
  };
}
