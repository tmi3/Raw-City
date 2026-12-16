import * as THREE from 'three';

export interface ProceduralTextureSet {
  ablaqColor: THREE.CanvasTexture;
  ablaqBump: THREE.CanvasTexture;
  ablaqNormal: THREE.CanvasTexture;
  ablaqRoughness: THREE.CanvasTexture;
  aleppoStoneColor: THREE.CanvasTexture;
  aleppoStoneBump: THREE.CanvasTexture;
  aleppoStoneNormal: THREE.CanvasTexture;
  aleppoStoneRoughness: THREE.CanvasTexture;
  plasterColor: THREE.CanvasTexture;
  cobbleColor: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  cobbleNormal: THREE.CanvasTexture;
  cobbleRoughness: THREE.CanvasTexture;
  asphaltColor: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  travertineColor: THREE.CanvasTexture;
  travertineNormal: THREE.CanvasTexture;
  travertineRoughness: THREE.CanvasTexture;
  woodCarvedColor: THREE.CanvasTexture;
  woodCarvedNormal: THREE.CanvasTexture;
  woodCarvedRoughness: THREE.CanvasTexture;
  mashrabiyaColor: THREE.CanvasTexture;
  modernGlassColor: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  foliageNormal: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  terrainRoughness: THREE.CanvasTexture;
  metalBrushedNormal: THREE.CanvasTexture;
  metalBrushedRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  heroFaceColor: THREE.CanvasTexture;
  heroUncoveredFaceColor: THREE.CanvasTexture;
  heroPurpleIrisMap: THREE.CanvasTexture;
  npcFaceOverlay: THREE.CanvasTexture;
  fabricWeaveBump: THREE.CanvasTexture;
  fabricWeaveNormal: THREE.CanvasTexture;
  rawBrocadeTrim: THREE.CanvasTexture;
  rawBrocadePanel: THREE.CanvasTexture;
  rawBackpackBack: THREE.CanvasTexture;
  rawChestEmblem: THREE.CanvasTexture;
  auraRingMap: THREE.CanvasTexture;
  auraParticleMap: THREE.CanvasTexture;
  vfxGlowSoft: THREE.CanvasTexture;
  vfxSlashArc: THREE.CanvasTexture;
  vfxSparkStreak: THREE.CanvasTexture;
  keffiyehCheckColor: THREE.CanvasTexture;
  clothTailoredColor: THREE.CanvasTexture;
  clothBrocadeVestColor: THREE.CanvasTexture;
  denimTrouserColor: THREE.CanvasTexture;
  setAnisotropy: (anisotropy: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isSRGB: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isSRGB) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function addMineralGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rand: () => number,
  amount: number,
  warmBias = 0,
): void {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n + warmBias));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n - warmBias * 0.6));
  }
  ctx.putImageData(img, 0, 0);
}

function heightCanvasToNormalCanvas(
  src: HTMLCanvasElement,
  strength = 2.4,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const sData = sCtx.getImageData(0, 0, w, h).data;
  const [out, oCtx] = makeCanvas(w, h);
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return sData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return out;
}

function heightCanvasToRoughnessCanvas(
  src: HTMLCanvasElement,
  highSurfaceRough: number,
  recessedRough: number,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const sData = sCtx.getImageData(0, 0, w, h).data;
  const [out, oCtx] = makeCanvas(w, h);
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;
  const lo = Math.max(0, Math.min(1, highSurfaceRough));
  const hi = Math.max(0, Math.min(1, recessedRough));

  for (let i = 0; i < sData.length; i += 4) {
    const heightNorm = sData[i] / 255;
    // Higher points are slightly more worn/polished (lo); mortar/grooves rougher (hi)
    const rVal = Math.round((hi + (lo - hi) * heightNorm) * 255);
    dst[i] = rVal;
    dst[i + 1] = rVal;
    dst[i + 2] = rVal;
    dst[i + 3] = 255;
  }
  oCtx.putImageData(outImg, 0, 0);
  return out;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const textures: THREE.Texture[] = [];

  // 1. Damascene Ablaq Masonry (alternating pale limestone & dark basalt courses)
  const [ablaqC, ablaqCtx] = makeCanvas(512, 512);
  const [ablaqBC, ablaqBCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(1042);
    ablaqCtx.fillStyle = '#9c8f7e';
    ablaqCtx.fillRect(0, 0, 512, 512);
    ablaqBCtx.fillStyle = '#383838';
    ablaqBCtx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const isBasalt = r % 2 === 1;
      let x = (r % 2) * -42;
      while (x < 512) {
        const bw = 96 + Math.floor(rand() * 52);
        const y = r * rowH + 2;
        const h = rowH - 4;
        const shade = (rand() - 0.5) * 16;
        if (isBasalt) {
          const v = Math.round(58 + shade);
          ablaqCtx.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v})`;
        } else {
          const rCol = Math.round(220 + shade);
          const gCol = Math.round(205 + shade);
          const bCol = Math.round(178 + shade);
          ablaqCtx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
        }
        ablaqCtx.fillRect(x + 2, y, bw - 4, h);

        // Chisel highlight edge
        ablaqCtx.fillStyle = 'rgba(255,255,255,0.06)';
        ablaqCtx.fillRect(x + 2, y, bw - 4, 3);
        ablaqCtx.fillStyle = 'rgba(0,0,0,0.12)';
        ablaqCtx.fillRect(x + 2, y + h - 3, bw - 4, 3);

        // Bump block
        const bVal = Math.round(185 + (rand() - 0.5) * 35);
        ablaqBCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        ablaqBCtx.fillRect(x + 3, y + 1, bw - 6, h - 2);

        x += bw;
      }
    }
    addMineralGrain(ablaqCtx, 512, 512, rand, 18, 2);
    addMineralGrain(ablaqBCtx, 512, 512, rand, 22, 0);
  }
  const ablaqColor = configureTexture(ablaqC, true, aniso, 2, 2);
  const ablaqBump = configureTexture(ablaqBC, false, aniso, 2, 2);
  textures.push(ablaqColor, ablaqBump);

  // 2. Aleppo Carved Golden Limestone
  const [aleppoC, aleppoCtx] = makeCanvas(512, 512);
  const [aleppoBC, aleppoBCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(2099);
    aleppoCtx.fillStyle = '#a49276';
    aleppoCtx.fillRect(0, 0, 512, 512);
    aleppoBCtx.fillStyle = '#454545';
    aleppoBCtx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -55;
      while (x < 512) {
        const bw = 110 + Math.floor(rand() * 48);
        const y = r * rowH + 2;
        const h = rowH - 4;
        const delta = (rand() - 0.5) * 20;
        aleppoCtx.fillStyle = `rgb(${Math.round(212 + delta)}, ${Math.round(189 + delta)}, ${Math.round(150 + delta * 0.8)})`;
        aleppoCtx.fillRect(x + 2, y, bw - 4, h);

        // Subtle stone weathering streaks
        if (rand() > 0.55) {
          aleppoCtx.fillStyle = 'rgba(95, 76, 52, 0.08)';
          aleppoCtx.fillRect(x + 8, y + 6, bw - 16, h * 0.45);
        }

        const bv = Math.round(190 + (rand() - 0.5) * 30);
        aleppoBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        aleppoBCtx.fillRect(x + 3, y + 1, bw - 6, h - 2);
        x += bw;
      }
    }
    addMineralGrain(aleppoCtx, 512, 512, rand, 18, 3);
    addMineralGrain(aleppoBCtx, 512, 512, rand, 24, 0);
  }
  const aleppoStoneColor = configureTexture(aleppoC, true, aniso, 2, 2);
  const aleppoStoneBump = configureTexture(aleppoBC, false, aniso, 2, 2);
  textures.push(aleppoStoneColor, aleppoStoneBump);

  // 3. Aged Damascene Lime Plaster / Stucco
  const [plasterC, plasterCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(3311);
    plasterCtx.fillStyle = '#ddd2be';
    plasterCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 45; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 35 + rand() * 90;
      const g = plasterCtx.createRadialGradient(x, y, 4, x, y, rad);
      const warm = rand() > 0.5;
      g.addColorStop(0, warm ? 'rgba(186,164,132,0.16)' : 'rgba(238,230,214,0.18)');
      g.addColorStop(1, 'rgba(221,210,190,0)');
      plasterCtx.fillStyle = g;
      plasterCtx.fillRect(0, 0, 512, 512);
    }
    addMineralGrain(plasterCtx, 512, 512, rand, 14, 2);
  }
  const plasterColor = configureTexture(plasterC, true, aniso, 2, 2);
  textures.push(plasterColor);

  // 4. Old City Cobblestone Alley Paving
  const [cobbleC, cobbleCtx] = makeCanvas(512, 512);
  const [cobbleBC, cobbleBCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(4488);
    cobbleCtx.fillStyle = '#524b43';
    cobbleCtx.fillRect(0, 0, 512, 512);
    cobbleBCtx.fillStyle = '#262626';
    cobbleBCtx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -18;
      while (x < 512) {
        const sw = 28 + Math.floor(rand() * 18);
        const y = r * rowH + 2;
        const h = rowH - 4;
        const basaltMix = rand();
        let rC: number, gC: number, bC: number;
        if (basaltMix < 0.35) {
          // Dark basalt cobble
          const v = 78 + rand() * 24;
          rC = v + 2; gC = v; bC = v - 2;
        } else {
          // Worn limestone cobble
          const v = 148 + rand() * 32;
          rC = v + 12; gC = v + 4; bC = v - 10;
        }
        cobbleCtx.fillStyle = `rgb(${Math.round(rC)},${Math.round(gC)},${Math.round(bC)})`;
        cobbleCtx.beginPath();
        cobbleCtx.roundRect(x + 2, y, sw - 4, h, 4);
        cobbleCtx.fill();

        const bv = Math.round(175 + rand() * 55);
        cobbleBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        cobbleBCtx.beginPath();
        cobbleBCtx.roundRect(x + 3, y + 1, sw - 6, h - 2, 4);
        cobbleBCtx.fill();

        x += sw;
      }
    }
    addMineralGrain(cobbleCtx, 512, 512, rand, 16, 1);
  }
  const cobbleColor = configureTexture(cobbleC, true, aniso, 1, 1);
  const cobbleBump = configureTexture(cobbleBC, false, aniso, 1, 1);
  textures.push(cobbleColor, cobbleBump);

  // 5. Modern Boulevard Asphalt
  const [asphaltC, asphaltCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(5502);
    asphaltCtx.fillStyle = '#313337';
    asphaltCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 16 + rand() * 48;
      const g = asphaltCtx.createRadialGradient(x, y, 2, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      asphaltCtx.fillStyle = g;
      asphaltCtx.fillRect(0, 0, 512, 512);
    }
    addMineralGrain(asphaltCtx, 512, 512, rand, 22, 0);
  }
  const asphaltColor = configureTexture(asphaltC, true, aniso, 1, 1);
  textures.push(asphaltColor);

  // 6. Travertine / Sidewalk Flagstone
  const [travC, travCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(6621);
    travCtx.fillStyle = '#999082';
    travCtx.fillRect(0, 0, 512, 512);
    const tile = 64;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const d = (rand() - 0.5) * 14;
        travCtx.fillStyle = `rgb(${Math.round(196 + d)}, ${Math.round(186 + d)}, ${Math.round(168 + d)})`;
        travCtx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
    addMineralGrain(travCtx, 512, 512, rand, 12, 1);
  }
  const travertineColor = configureTexture(travC, true, aniso, 1, 1);
  textures.push(travertineColor);

  // 7. Carved Walnut / Cedar Wood (doors, beams, Noria wheels)
  const [woodC, woodCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(7744);
    woodCtx.fillStyle = '#5a3b24';
    woodCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.09) * 8 + (rand() - 0.5) * 14;
      woodCtx.fillStyle = `rgb(${Math.round(88 + wave)}, ${Math.round(57 + wave * 0.7)}, ${Math.round(35 + wave * 0.45)})`;
      woodCtx.fillRect(0, y, 512, 2);
    }
    // Plank seams
    woodCtx.fillStyle = 'rgba(20,12,6,0.45)';
    for (let x = 64; x < 512; x += 64) {
      woodCtx.fillRect(x, 0, 3, 512);
    }
    addMineralGrain(woodCtx, 512, 512, rand, 10, 2);
  }
  const woodCarvedColor = configureTexture(woodC, true, aniso, 1, 1);
  textures.push(woodCarvedColor);

  // 8. Mashrabiya Wooden Lattice
  const [mashC, mashCtx] = makeCanvas(256, 256);
  {
    mashCtx.fillStyle = '#21150d';
    mashCtx.fillRect(0, 0, 256, 256);
    mashCtx.strokeStyle = '#6c492e';
    mashCtx.lineWidth = 6;
    const step = 32;
    for (let i = -256; i < 512; i += step) {
      mashCtx.beginPath();
      mashCtx.moveTo(i, 0);
      mashCtx.lineTo(i + 256, 256);
      mashCtx.stroke();

      mashCtx.beginPath();
      mashCtx.moveTo(i + 256, 0);
      mashCtx.lineTo(i, 256);
      mashCtx.stroke();
    }
    mashCtx.strokeStyle = '#4e331f';
    mashCtx.lineWidth = 8;
    mashCtx.strokeRect(4, 4, 248, 248);
  }
  const mashrabiyaColor = configureTexture(mashC, true, aniso, 2, 2);
  textures.push(mashrabiyaColor);

  // 9. Modern Architectural Curtain Glass
  const [glassC, glassCtx] = makeCanvas(512, 512);
  {
    const g = glassCtx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#3e596b');
    g.addColorStop(0.45, '#5b7b8f');
    g.addColorStop(1, '#263844');
    glassCtx.fillStyle = g;
    glassCtx.fillRect(0, 0, 512, 512);

    // Subtle interior floor slabs behind glass
    glassCtx.fillStyle = 'rgba(18, 24, 28, 0.45)';
    for (let y = 0; y < 512; y += 128) {
      glassCtx.fillRect(0, y + 96, 512, 32);
    }

    // Aluminum mullions
    glassCtx.fillStyle = '#232629';
    for (let x = 0; x <= 512; x += 128) {
      glassCtx.fillRect(x - 4, 0, 8, 512);
    }
    for (let y = 0; y <= 512; y += 128) {
      glassCtx.fillRect(0, y - 5, 512, 10);
    }
  }
  const modernGlassColor = configureTexture(glassC, true, aniso, 1, 1);
  textures.push(modernGlassColor);

  // 10. Water Ripple Bump Map
  const [waterC, waterCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(9001);
    waterCtx.fillStyle = '#808080';
    waterCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const rx = 10 + rand() * 28;
      const ry = 4 + rand() * 10;
      const g = waterCtx.createRadialGradient(x, y, 1, x, y, rx);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(215,215,215,0.28)' : 'rgba(45,45,45,0.28)');
      g.addColorStop(1, 'rgba(128,128,128,0)');
      waterCtx.fillStyle = g;
      waterCtx.save();
      waterCtx.translate(x, y);
      waterCtx.scale(1, ry / rx);
      waterCtx.beginPath();
      waterCtx.arc(0, 0, rx, 0, Math.PI * 2);
      waterCtx.fill();
      waterCtx.restore();
    }
  }
  const waterBump = configureTexture(waterC, false, aniso, 4, 4);
  textures.push(waterBump);

  // 11. Tree Bark
  const [barkC, barkCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(8123);
    barkCtx.fillStyle = '#5c4d3e';
    barkCtx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 4) {
      const v = (rand() - 0.5) * 26;
      barkCtx.fillStyle = `rgb(${Math.round(88 + v)}, ${Math.round(74 + v)}, ${Math.round(58 + v)})`;
      barkCtx.fillRect(x, 0, 4, 256);
    }
    addMineralGrain(barkCtx, 256, 256, rand, 18, 1);
  }
  const barkColor = configureTexture(barkC, true, aniso, 1, 2);
  textures.push(barkColor);

  // 12. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  {
    const g = shadCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    shadCtx.fillStyle = g;
    shadCtx.fillRect(0, 0, 128, 128);
  }
  const contactShadow = new THREE.CanvasTexture(shadC);
  contactShadow.needsUpdate = true;
  textures.push(contactShadow);

  // 13. Realistic Hero Facial Skin Map (natural cheek warmth, subtle brow/eye-socket shadow, realistic pores)
  const [faceC, faceCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(9512);
    faceCtx.fillStyle = '#cf9c7a';
    faceCtx.fillRect(0, 0, 256, 256);

    // Subtle nose-bridge & forehead warm highlight
    const hl = faceCtx.createRadialGradient(128, 102, 10, 128, 102, 86);
    hl.addColorStop(0, 'rgba(248, 218, 192, 0.36)');
    hl.addColorStop(1, 'rgba(207, 156, 122, 0)');
    faceCtx.fillStyle = hl;
    faceCtx.fillRect(0, 0, 256, 256);

    // Subtle hood-cast forehead shadow at top
    const hoodShad = faceCtx.createLinearGradient(0, 0, 0, 112);
    hoodShad.addColorStop(0, 'rgba(72, 46, 34, 0.42)');
    hoodShad.addColorStop(0.65, 'rgba(84, 54, 40, 0.16)');
    hoodShad.addColorStop(1, 'rgba(84, 54, 40, 0)');
    faceCtx.fillStyle = hoodShad;
    faceCtx.fillRect(0, 0, 256, 115);

    // Natural warm cheek blush
    for (const cx of [100, 156]) {
      const ch = faceCtx.createRadialGradient(cx, 136, 4, cx, 136, 28);
      ch.addColorStop(0, 'rgba(192, 108, 86, 0.25)');
      ch.addColorStop(1, 'rgba(192, 108, 86, 0)');
      faceCtx.fillStyle = ch;
      faceCtx.fillRect(0, 0, 256, 256);
    }

    // Realistic orbital eye socket shading
    for (const ex of [110, 146]) {
      const es = faceCtx.createRadialGradient(ex, 114, 2, ex, 114, 18);
      es.addColorStop(0, 'rgba(112, 72, 54, 0.28)');
      es.addColorStop(1, 'rgba(112, 72, 54, 0)');
      faceCtx.fillStyle = es;
      faceCtx.fillRect(0, 0, 256, 256);
    }

    addMineralGrain(faceCtx, 256, 256, rand, 7, 2);
  }
  const heroFaceColor = configureTexture(faceC, true, aniso, 1, 1);
  textures.push(heroFaceColor);

  // 13a-2. Uncovered Default Hero Skin Map (no dark hood shadow, clean cheek/socket/temple modeling)
  const [uFaceC, uFaceCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(9518);
    uFaceCtx.fillStyle = '#dcb296';
    uFaceCtx.fillRect(0, 0, 256, 256);

    const hl = uFaceCtx.createRadialGradient(128, 106, 10, 128, 106, 92);
    hl.addColorStop(0, 'rgba(255, 228, 206, 0.34)');
    hl.addColorStop(1, 'rgba(220, 178, 150, 0)');
    uFaceCtx.fillStyle = hl;
    uFaceCtx.fillRect(0, 0, 256, 256);

    for (const cx of [100, 156]) {
      const ch = uFaceCtx.createRadialGradient(cx, 138, 4, cx, 138, 28);
      ch.addColorStop(0, 'rgba(196, 118, 98, 0.2)');
      ch.addColorStop(1, 'rgba(196, 118, 98, 0)');
      uFaceCtx.fillStyle = ch;
      uFaceCtx.fillRect(0, 0, 256, 256);
    }

    for (const ex of [110, 146]) {
      const es = uFaceCtx.createRadialGradient(ex, 114, 2, ex, 114, 18);
      es.addColorStop(0, 'rgba(118, 78, 64, 0.24)');
      es.addColorStop(1, 'rgba(118, 78, 64, 0)');
      uFaceCtx.fillStyle = es;
      uFaceCtx.fillRect(0, 0, 256, 256);
    }

    addMineralGrain(uFaceC.getContext('2d')!, 256, 256, rand, 6, 2);
  }
  const heroUncoveredFaceColor = configureTexture(uFaceC, true, aniso, 1, 1);
  textures.push(heroUncoveredFaceColor);

  // 13a-3. Crisp Purple Monarch Iris Map (vivid amethyst/violet iris with dark limbus & radial depth)
  const [irisC, irisCtx] = makeCanvas(128, 128);
  {
    const c = 64;
    const r = 58;
    irisCtx.clearRect(0, 0, 128, 128);
    const g = irisCtx.createRadialGradient(c, c, r * 0.14, c, c, r);
    g.addColorStop(0, '#3b0764');
    g.addColorStop(0.28, '#9333ea');
    g.addColorStop(0.55, '#c084fc');
    g.addColorStop(0.76, '#7e22ce');
    g.addColorStop(0.92, '#3b0764');
    g.addColorStop(1, '#1e0638');
    irisCtx.fillStyle = g;
    irisCtx.beginPath();
    irisCtx.arc(c, c, r, 0, Math.PI * 2);
    irisCtx.fill();

    irisCtx.strokeStyle = 'rgba(233, 213, 255, 0.55)';
    irisCtx.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      irisCtx.beginPath();
      irisCtx.moveTo(c + Math.cos(ang) * r * 0.28, c + Math.sin(ang) * r * 0.28);
      irisCtx.lineTo(c + Math.cos(ang) * r * 0.86, c + Math.sin(ang) * r * 0.86);
      irisCtx.stroke();
    }

    irisCtx.fillStyle = '#0c0416';
    irisCtx.beginPath();
    irisCtx.arc(c, c, r * 0.27, 0, Math.PI * 2);
    irisCtx.fill();

    irisCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    irisCtx.beginPath();
    irisCtx.arc(c - r * 0.28, c - r * 0.28, r * 0.14, 0, Math.PI * 2);
    irisCtx.fill();
  }
  const heroPurpleIrisMap = configureTexture(irisC, true, aniso, 1, 1);
  textures.push(heroPurpleIrisMap);

  // 13b. Neutral Multiply Facial Shading Map for NPCs (works with any skinHex)
  const [npcFaceC, npcFaceCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(9614);
    npcFaceCtx.fillStyle = '#f8f2ee';
    npcFaceCtx.fillRect(0, 0, 256, 256);

    const fhl = npcFaceCtx.createRadialGradient(128, 106, 8, 128, 106, 82);
    fhl.addColorStop(0, 'rgba(255, 252, 248, 0.35)');
    fhl.addColorStop(1, 'rgba(248, 242, 238, 0)');
    npcFaceCtx.fillStyle = fhl;
    npcFaceCtx.fillRect(0, 0, 256, 256);

    for (const cx of [102, 154]) {
      const ch = npcFaceCtx.createRadialGradient(cx, 136, 4, cx, 136, 28);
      ch.addColorStop(0, 'rgba(240, 178, 168, 0.32)');
      ch.addColorStop(1, 'rgba(240, 178, 168, 0)');
      npcFaceCtx.fillStyle = ch;
      npcFaceCtx.fillRect(0, 0, 256, 256);
    }

    for (const ex of [111, 145]) {
      const es = npcFaceCtx.createRadialGradient(ex, 114, 2, ex, 114, 17);
      es.addColorStop(0, 'rgba(195, 162, 148, 0.24)');
      es.addColorStop(1, 'rgba(195, 162, 148, 0)');
      npcFaceCtx.fillStyle = es;
      npcFaceCtx.fillRect(0, 0, 256, 256);
    }

    addMineralGrain(npcFaceCtx, 256, 256, rand, 6, 1);
  }
  const npcFaceOverlay = configureTexture(npcFaceC, true, aniso, 1, 1);
  textures.push(npcFaceOverlay);

  // 14. Woven Clothing Fabric Bump Map (shirts, trousers, jackets)
  const [weaveC, weaveCtx] = makeCanvas(128, 128);
  {
    const rand = seededRand(8432);
    weaveCtx.fillStyle = '#808080';
    weaveCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const alt = ((x + y) >> 1) % 2 === 0 ? 18 : -16;
        const n = (rand() - 0.5) * 14;
        const v = Math.max(0, Math.min(255, Math.round(128 + alt + n)));
        weaveCtx.fillStyle = `rgb(${v},${v},${v})`;
        weaveCtx.fillRect(x, y, 2, 2);
      }
    }
  }
  const fabricWeaveBump = configureTexture(weaveC, false, aniso, 4, 4);
  textures.push(fabricWeaveBump);

  // Helper to paint ornate silver-grey baroque/paisley scrolls onto a 2D canvas
  const drawPaisleyMotif = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    rot: number,
    strokeLight: string,
    strokeDim: string,
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.strokeStyle = strokeDim;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0.2, Math.PI * 1.75);
    ctx.stroke();

    ctx.strokeStyle = strokeLight;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.bezierCurveTo(14, -14, 16, 4, 4, 14);
    ctx.bezierCurveTo(-6, 20, -16, 8, -10, -4);
    ctx.bezierCurveTo(-5, -10, 2, -6, 1, 2);
    ctx.stroke();

    // Inner filigree dot & leaf petals
    ctx.fillStyle = strokeLight;
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 3.2, 1.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // 15. KIRO Hoodie Ornate Brocade Trim Strip (HORIZONTAL 512x128 so u=along-curve, v=across-band)
  const [trimC, trimCtx] = makeCanvas(512, 128);
  {
    const rand = seededRand(5101);
    trimCtx.fillStyle = '#222421';
    trimCtx.fillRect(0, 0, 512, 128);

    // Crisp outer piping borders along top & bottom of the band (v = 0..1)
    trimCtx.fillStyle = '#6f746e';
    trimCtx.fillRect(0, 5, 512, 5);
    trimCtx.fillRect(0, 118, 512, 5);
    trimCtx.fillStyle = '#bcc2bc';
    trimCtx.fillRect(0, 13, 512, 3);
    trimCtx.fillRect(0, 112, 512, 3);

    for (let x = 24; x < 512; x += 44) {
      const flip = ((x / 44) | 0) % 2 === 0 ? 1 : -1;
      drawPaisleyMotif(
        trimCtx,
        x,
        64 + flip * 6,
        1.22,
        flip * 0.45 + Math.PI / 2,
        '#c8cec8',
        '#636863',
      );
      trimCtx.strokeStyle = '#8b918b';
      trimCtx.lineWidth = 1.8;
      trimCtx.beginPath();
      trimCtx.moveTo(x + 20, 22);
      trimCtx.quadraticCurveTo(x + 10, 64, x + 20, 106);
      trimCtx.stroke();
    }
    addMineralGrain(trimCtx, 512, 128, rand, 9, 0);
  }
  const rawBrocadeTrim = configureTexture(trimC, true, aniso, 2, 1);
  textures.push(rawBrocadeTrim);

  // 16. KIRO Brocade Panel (upper/lower hoodie back, shoulders, cuffs & cargo flaps)
  const [panelC, panelCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(5202);
    panelCtx.fillStyle = '#1f211f';
    panelCtx.fillRect(0, 0, 512, 512);

    // Subtle dark woven gradient
    const pGrad = panelCtx.createLinearGradient(0, 0, 0, 512);
    pGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0.14)');
    panelCtx.fillStyle = pGrad;
    panelCtx.fillRect(0, 0, 512, 512);

    // Dense interwoven paisley & baroque filigree pattern matching back view
    for (let gy = 28; gy < 512; gy += 56) {
      for (let gx = 28; gx < 512; gx += 56) {
        const rot = (((gx + gy) / 56) % 2 === 0 ? 0.35 : -0.85) + (gx * 0.01);
        drawPaisleyMotif(panelCtx, gx, gy, 1.38, rot, '#c9cfc9', '#5e635e');
        drawPaisleyMotif(panelCtx, gx + 28, gy + 28, 0.92, rot + 1.5, '#aeb5ae', '#4d514d');
      }
    }
    // Delicate connecting filigree dots
    panelCtx.fillStyle = '#b4bab4';
    for (let i = 0; i < 160; i++) {
      const dx = rand() * 512;
      const dy = rand() * 512;
      panelCtx.beginPath();
      panelCtx.arc(dx, dy, 1.6, 0, Math.PI * 2);
      panelCtx.fill();
    }
    addMineralGrain(panelCtx, 512, 512, rand, 10, 0);
  }
  const rawBrocadePanel = configureTexture(panelC, true, aniso, 1.5, 1.5);
  textures.push(rawBrocadePanel);

  // 17. KIRO Signature Backpack Back Panel Texture (ornate paisley top arch, bold KIRO, bottom pyramid crest)
  const [bpC, bpCtx] = makeCanvas(512, 512);
  {
    const rand = seededRand(5303);
    bpCtx.fillStyle = '#2a2c29';
    bpCtx.fillRect(0, 0, 512, 512);

    // Subtle molded panel shading
    const bgG = bpCtx.createLinearGradient(0, 0, 0, 512);
    bgG.addColorStop(0, 'rgba(255,255,255,0.06)');
    bgG.addColorStop(0.55, 'rgba(0,0,0,0.02)');
    bgG.addColorStop(1, 'rgba(0,0,0,0.26)');
    bpCtx.fillStyle = bgG;
    bpCtx.fillRect(0, 0, 512, 512);

    // Top ornate paisley crest arch (matching reference view 3)
    bpCtx.save();
    bpCtx.beginPath();
    bpCtx.moveTo(42, 118);
    bpCtx.quadraticCurveTo(256, 12, 470, 118);
    bpCtx.lineTo(426, 146);
    bpCtx.quadraticCurveTo(256, 72, 86, 146);
    bpCtx.closePath();
    bpCtx.clip();
    bpCtx.fillStyle = '#222422';
    bpCtx.fillRect(40, 18, 432, 134);
    for (let x = 68; x <= 444; x += 34) {
      for (let y = 40; y <= 140; y += 32) {
        drawPaisleyMotif(bpCtx, x, y, 0.96, (x + y) * 0.04, '#cbd1cb', '#626762');
      }
    }
    bpCtx.restore();

    bpCtx.strokeStyle = '#c5cbc5';
    bpCtx.lineWidth = 4;
    bpCtx.beginPath();
    bpCtx.moveTo(42, 118);
    bpCtx.quadraticCurveTo(256, 12, 470, 118);
    bpCtx.stroke();

    // Bottom pointed paisley medallion (clearly visible on lower rear of backpack)
    bpCtx.save();
    bpCtx.beginPath();
    bpCtx.moveTo(48, 472);
    bpCtx.quadraticCurveTo(160, 412, 256, 352);
    bpCtx.quadraticCurveTo(352, 412, 464, 472);
    bpCtx.lineTo(464, 504);
    bpCtx.lineTo(48, 504);
    bpCtx.closePath();
    bpCtx.clip();
    bpCtx.fillStyle = '#222422';
    bpCtx.fillRect(46, 348, 420, 160);
    for (let x = 68; x <= 444; x += 34) {
      for (let y = 368; y <= 496; y += 32) {
        drawPaisleyMotif(bpCtx, x, y, 0.96, (x - y) * 0.04, '#cbd1cb', '#626762');
      }
    }
    bpCtx.restore();

    bpCtx.strokeStyle = '#c2c8c2';
    bpCtx.lineWidth = 4;
    bpCtx.beginPath();
    bpCtx.moveTo(48, 472);
    bpCtx.quadraticCurveTo(160, 412, 256, 352);
    bpCtx.quadraticCurveTo(352, 412, 464, 472);
    bpCtx.stroke();

    // Giant Bold Condensed "KIRO" Typography filled with fine textured paisley pattern & crisp silver outline
    const [patC, patCtx] = makeCanvas(128, 128);
    patCtx.fillStyle = '#5c605c';
    patCtx.fillRect(0, 0, 128, 128);
    for (let py = 16; py < 128; py += 26) {
      for (let px = 16; px < 128; px += 26) {
        drawPaisleyMotif(patCtx, px, py, 0.62, px * 0.08, '#e3e8e3', '#3b3e3b');
      }
    }
    const textPat = bpCtx.createPattern(patC, 'repeat');
    bpCtx.save();
    bpCtx.translate(256, 246);
    bpCtx.scale(0.88, 1.32);
    bpCtx.textAlign = 'center';
    bpCtx.textBaseline = 'middle';
    bpCtx.font = '900 132px "Arial Black", Impact, sans-serif';
    bpCtx.fillStyle = textPat ?? '#b2b8b2';
    bpCtx.fillText('KIRO', 0, 0);
    bpCtx.lineWidth = 4.5;
    bpCtx.strokeStyle = '#d5dbd5';
    bpCtx.strokeText('KIRO', 0, 0);
    bpCtx.restore();

    // Subtle stitched horizontal pocket seam across lower backpack
    bpCtx.strokeStyle = 'rgba(18, 20, 18, 0.72)';
    bpCtx.lineWidth = 3;
    bpCtx.beginPath();
    bpCtx.moveTo(48, 350);
    bpCtx.lineTo(464, 350);
    bpCtx.stroke();

    addMineralGrain(bpCtx, 512, 512, rand, 10, 0);
  }
  const rawBackpackBack = configureTexture(bpC, true, aniso, 1, 1);
  textures.push(rawBackpackBack);

  // 18. Subtle "KIRO" Left-Chest Print Emblem (matte charcoal print like views 1 & 2)
  const [chC, chCtx] = makeCanvas(256, 128);
  {
    chCtx.clearRect(0, 0, 256, 128);
    chCtx.save();
    chCtx.translate(128, 66);
    chCtx.scale(0.86, 1.18);
    chCtx.textAlign = 'center';
    chCtx.textBaseline = 'middle';
    chCtx.font = '900 62px "Arial Black", Impact, sans-serif';
    chCtx.fillStyle = 'rgba(24, 26, 24, 0.92)';
    chCtx.fillText('KIRO', 0, 0);
    chCtx.lineWidth = 2.0;
    chCtx.strokeStyle = 'rgba(84, 88, 84, 0.45)';
    chCtx.strokeText('KIRO', 0, 0);
    chCtx.restore();
  }
  const rawChestEmblem = configureTexture(chC, true, aniso, 1, 1);
  textures.push(rawChestEmblem);

  // 18b. Procedural Ground Aura Rune/Mist Ring Texture
  const [arC, arCtx] = makeCanvas(512, 512);
  {
    arCtx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;

    // Soft ethereal outer glow
    const radG = arCtx.createRadialGradient(cx, cy, 42, cx, cy, 248);
    radG.addColorStop(0, 'rgba(255, 255, 255, 0)');
    radG.addColorStop(0.42, 'rgba(220, 232, 255, 0.24)');
    radG.addColorStop(0.68, 'rgba(255, 255, 255, 0.52)');
    radG.addColorStop(0.84, 'rgba(200, 220, 255, 0.18)');
    radG.addColorStop(1, 'rgba(255, 255, 255, 0)');
    arCtx.fillStyle = radG;
    arCtx.fillRect(0, 0, 512, 512);

    // Crisp inner & outer geometric energy circles
    arCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    arCtx.lineWidth = 3;
    arCtx.beginPath();
    arCtx.arc(cx, cy, 172, 0, Math.PI * 2);
    arCtx.stroke();

    arCtx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    arCtx.lineWidth = 2;
    arCtx.setLineDash([16, 12]);
    arCtx.beginPath();
    arCtx.arc(cx, cy, 202, 0, Math.PI * 2);
    arCtx.stroke();
    arCtx.setLineDash([]);

    // Ornate 8-point subtle directional ticks
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 148 : 162;
      const r1 = i % 2 === 0 ? 216 : 190;
      arCtx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.34)';
      arCtx.lineWidth = i % 2 === 0 ? 2.6 : 1.5;
      arCtx.beginPath();
      arCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      arCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      arCtx.stroke();
    }
  }
  const auraRingMap = configureTexture(arC, true, aniso, 1, 1);
  auraRingMap.wrapS = THREE.ClampToEdgeWrapping;
  auraRingMap.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(auraRingMap);

  // 18c. Soft Radial Glow Sprite Texture for Aura Particles
  const [apC, apCtx] = makeCanvas(128, 128);
  {
    apCtx.clearRect(0, 0, 128, 128);
    const pg = apCtx.createRadialGradient(64, 64, 2, 64, 64, 60);
    pg.addColorStop(0, 'rgba(255, 255, 255, 1)');
    pg.addColorStop(0.28, 'rgba(235, 245, 255, 0.78)');
    pg.addColorStop(0.65, 'rgba(180, 210, 255, 0.22)');
    pg.addColorStop(1, 'rgba(180, 210, 255, 0)');
    apCtx.fillStyle = pg;
    apCtx.fillRect(0, 0, 128, 128);
  }
  const auraParticleMap = configureTexture(apC, true, aniso, 1, 1);
  auraParticleMap.wrapS = THREE.ClampToEdgeWrapping;
  auraParticleMap.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(auraParticleMap);

  // 19. Woven Keffiyeh / Shemagh Checkered Pattern (multiplied with headwearHex)
  const [kefC, kefCtx] = makeCanvas(256, 256);
  {
    kefCtx.fillStyle = '#f5f2ea';
    kefCtx.fillRect(0, 0, 256, 256);
    kefCtx.strokeStyle = '#73322b';
    kefCtx.lineWidth = 4;
    for (let i = -256; i < 512; i += 28) {
      kefCtx.beginPath();
      kefCtx.moveTo(i, 0);
      kefCtx.lineTo(i + 256, 256);
      kefCtx.stroke();
      kefCtx.beginPath();
      kefCtx.moveTo(i + 256, 0);
      kefCtx.lineTo(i, 256);
      kefCtx.stroke();
    }
    kefCtx.strokeStyle = '#5a241f';
    kefCtx.lineWidth = 6;
    kefCtx.strokeRect(8, 8, 240, 240);
  }
  const keffiyehCheckColor = configureTexture(kefC, true, aniso, 2, 2);
  textures.push(keffiyehCheckColor);

  // 20. Tailored NPC Herringbone / Fine Pinstripe Cloth Texture (white-tinted so color multiplies cleanly)
  const [tailC, tailCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(7104);
    tailCtx.fillStyle = '#efefef';
    tailCtx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      tailCtx.fillStyle = 'rgba(255,255,255,0.22)';
      tailCtx.fillRect(x, 0, 2, 256);
      tailCtx.fillStyle = 'rgba(0,0,0,0.06)';
      tailCtx.fillRect(x + 8, 0, 1, 256);
    }
    addMineralGrain(tailCtx, 256, 256, rand, 10, 0);
  }
  const clothTailoredColor = configureTexture(tailC, true, aniso, 2, 2);
  textures.push(clothTailoredColor);

  // 21. Damascene Embroidered Vest / Coat Jacquard Pattern (white-tinted for color multiply)
  const [vestC, vestCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(7205);
    vestCtx.fillStyle = '#e8e4dc';
    vestCtx.fillRect(0, 0, 256, 256);
    for (let y = 24; y < 256; y += 48) {
      for (let x = 24; x < 256; x += 48) {
        drawPaisleyMotif(vestCtx, x, y, 0.85, (x + y) * 0.02, '#ffffff', '#b8b0a0');
      }
    }
    addMineralGrain(vestCtx, 256, 256, rand, 8, 1);
  }
  const clothBrocadeVestColor = configureTexture(vestC, true, aniso, 2, 2);
  textures.push(clothBrocadeVestColor);

  // 22. Twill Denim / Chino Trouser Texture (white-tinted for color multiply)
  const [denC, denCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(7306);
    denCtx.fillStyle = '#e9e9e9';
    denCtx.fillRect(0, 0, 256, 256);
    denCtx.strokeStyle = 'rgba(255,255,255,0.14)';
    denCtx.lineWidth = 1.5;
    for (let i = -256; i < 512; i += 6) {
      denCtx.beginPath();
      denCtx.moveTo(i, 0);
      denCtx.lineTo(i + 256, 256);
      denCtx.stroke();
    }
    addMineralGrain(denCtx, 256, 256, rand, 12, 0);
  }
  const denimTrouserColor = configureTexture(denC, true, aniso, 2, 2);
  textures.push(denimTrouserColor);

  // 23. Derived Tangent-Space Normal & Calibrated Roughness Maps for Architecture, Roads, Metals, Foliage, Terrain & VFX
  const ablaqNormal = configureTexture(heightCanvasToNormalCanvas(ablaqBC, 2.2), false, aniso, 2, 2);
  const ablaqRoughness = configureTexture(heightCanvasToRoughnessCanvas(ablaqBC, 0.72, 0.96), false, aniso, 2, 2);
  textures.push(ablaqNormal, ablaqRoughness);

  const aleppoStoneNormal = configureTexture(heightCanvasToNormalCanvas(aleppoBC, 2.1), false, aniso, 2, 2);
  const aleppoStoneRoughness = configureTexture(heightCanvasToRoughnessCanvas(aleppoBC, 0.74, 0.95), false, aniso, 2, 2);
  textures.push(aleppoStoneNormal, aleppoStoneRoughness);

  const cobbleNormal = configureTexture(heightCanvasToNormalCanvas(cobbleBC, 2.6), false, aniso, 1, 1);
  const cobbleRoughness = configureTexture(heightCanvasToRoughnessCanvas(cobbleBC, 0.56, 0.96), false, aniso, 1, 1);
  textures.push(cobbleNormal, cobbleRoughness);

  const fabricWeaveNormal = configureTexture(heightCanvasToNormalCanvas(weaveC, 1.5), false, aniso, 4, 4);
  textures.push(fabricWeaveNormal);

  const waterNormal = configureTexture(heightCanvasToNormalCanvas(waterC, 3.0), false, aniso, 4, 4);
  textures.push(waterNormal);

  // Asphalt Normal & Roughness (256x256 mineral aggregate + subtle polished wheel paths)
  const [asphHC, asphHCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(5599);
    asphHCtx.fillStyle = '#808080';
    asphHCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const v = Math.round(95 + rand() * 85);
      asphHCtx.fillStyle = `rgb(${v},${v},${v})`;
      asphHCtx.fillRect(x, y, 1 + (rand() > 0.7 ? 1 : 0), 1 + (rand() > 0.7 ? 1 : 0));
    }
    addMineralGrain(asphHCtx, 256, 256, rand, 28, 0);
  }
  const asphaltNormal = configureTexture(heightCanvasToNormalCanvas(asphHC, 1.6), false, aniso, 1, 1);
  const asphaltRoughness = configureTexture(heightCanvasToRoughnessCanvas(asphHC, 0.72, 0.94), false, aniso, 1, 1);
  textures.push(asphaltNormal, asphaltRoughness);

  // Travertine Flagstone Normal & Roughness
  const [travHC, travHCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(6699);
    travHCtx.fillStyle = '#2c2c2c';
    travHCtx.fillRect(0, 0, 256, 256);
    const tile = 32;
    for (let y = 0; y < 256; y += tile) {
      for (let x = 0; x < 256; x += tile) {
        const v = Math.round(182 + (rand() - 0.5) * 32);
        travHCtx.fillStyle = `rgb(${v},${v},${v})`;
        travHCtx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
    addMineralGrain(travHCtx, 256, 256, rand, 18, 0);
  }
  const travertineNormal = configureTexture(heightCanvasToNormalCanvas(travHC, 1.8), false, aniso, 1, 1);
  const travertineRoughness = configureTexture(heightCanvasToRoughnessCanvas(travHC, 0.62, 0.92), false, aniso, 1, 1);
  textures.push(travertineNormal, travertineRoughness);

  // Carved Wood Normal & Roughness
  const woodCarvedNormal = configureTexture(heightCanvasToNormalCanvas(woodC, 1.9), false, aniso, 1, 1);
  const woodCarvedRoughness = configureTexture(heightCanvasToRoughnessCanvas(woodC, 0.58, 0.88), false, aniso, 1, 1);
  textures.push(woodCarvedNormal, woodCarvedRoughness);

  // Bark Normal
  const barkNormal = configureTexture(heightCanvasToNormalCanvas(barkC, 2.4), false, aniso, 1, 2);
  textures.push(barkNormal);

  // Brushed / Forged Metal Normal & Roughness (brass, wrought iron, copper patina, weapons)
  const [metHC, metHCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(7881);
    metHCtx.fillStyle = '#808080';
    metHCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 1) {
      const streak = Math.round(128 + (rand() - 0.5) * 32);
      metHCtx.fillStyle = `rgb(${streak},${streak},${streak})`;
      metHCtx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 90; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const len = 18 + rand() * 64;
      const v = rand() > 0.5 ? 168 : 96;
      metHCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      metHCtx.fillRect(x, y, len, 1);
    }
  }
  const metalBrushedNormal = configureTexture(heightCanvasToNormalCanvas(metHC, 1.15), false, aniso, 2, 2);
  const metalBrushedRoughness = configureTexture(heightCanvasToRoughnessCanvas(metHC, 0.22, 0.52), false, aniso, 2, 2);
  textures.push(metalBrushedNormal, metalBrushedRoughness);

  // Organic Foliage & Grass Leaf Cluster Normal
  const [folHC, folHCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(8331);
    folHCtx.fillStyle = '#707070';
    folHCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const cx = rand() * 256;
      const cy = rand() * 256;
      const rx = 4 + rand() * 9;
      const ry = 2 + rand() * 4;
      const ang = rand() * Math.PI;
      const v = Math.round(120 + rand() * 115);
      folHCtx.save();
      folHCtx.translate(cx, cy);
      folHCtx.rotate(ang);
      folHCtx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      folHCtx.beginPath();
      folHCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      folHCtx.fill();
      folHCtx.restore();
    }
  }
  const foliageNormal = configureTexture(heightCanvasToNormalCanvas(folHC, 1.8), false, aniso, 3, 3);
  textures.push(foliageNormal);

  // Compact Sandy-Earth Terrain Normal & Roughness
  const [terHC, terHCtx] = makeCanvas(256, 256);
  {
    const rand = seededRand(8911);
    terHCtx.fillStyle = '#808080';
    terHCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 75; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 10 + rand() * 34;
      const g = terHCtx.createRadialGradient(x, y, 2, x, y, r);
      const val = rand() > 0.5 ? 190 : 72;
      g.addColorStop(0, `rgba(${val},${val},${val},0.28)`);
      g.addColorStop(1, 'rgba(128,128,128,0)');
      terHCtx.fillStyle = g;
      terHCtx.fillRect(0, 0, 256, 256);
    }
    addMineralGrain(terHCtx, 256, 256, rand, 32, 0);
  }
  const terrainNormal = configureTexture(heightCanvasToNormalCanvas(terHC, 1.45), false, aniso, 28, 28);
  const terrainRoughness = configureTexture(heightCanvasToRoughnessCanvas(terHC, 0.84, 0.98), false, aniso, 28, 28);
  textures.push(terrainNormal, terrainRoughness);

  // 24. AAA Additive Combat VFX Textures (Radial Soft Glow, Tapered Slash Arc, Directional Streak)
  const [vgC, vgCtx] = makeCanvas(128, 128);
  {
    vgCtx.clearRect(0, 0, 128, 128);
    const rg = vgCtx.createRadialGradient(64, 64, 1, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255, 255, 255, 1)');
    rg.addColorStop(0.18, 'rgba(255, 252, 244, 0.92)');
    rg.addColorStop(0.45, 'rgba(255, 240, 220, 0.42)');
    rg.addColorStop(0.75, 'rgba(255, 220, 190, 0.1)');
    rg.addColorStop(1, 'rgba(255, 200, 180, 0)');
    vgCtx.fillStyle = rg;
    vgCtx.fillRect(0, 0, 128, 128);
  }
  const vfxGlowSoft = configureTexture(vgC, true, 1, 1, 1);
  vfxGlowSoft.wrapS = THREE.ClampToEdgeWrapping;
  vfxGlowSoft.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(vfxGlowSoft);

  const [vsC, vsCtx] = makeCanvas(256, 128);
  {
    vsCtx.clearRect(0, 0, 256, 128);
    // Horizontal tapered crescent energy ribbon (u = along arc, v = radial thickness)
    const hg = vsCtx.createLinearGradient(0, 0, 256, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    hg.addColorStop(0.55, 'rgba(255,255,255,1)');
    hg.addColorStop(0.88, 'rgba(255,255,255,0.85)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    vsCtx.fillStyle = hg;
    vsCtx.fillRect(0, 0, 256, 128);

    vsCtx.globalCompositeOperation = 'destination-in';
    const vg = vsCtx.createLinearGradient(0, 0, 0, 128);
    vg.addColorStop(0, 'rgba(255,255,255,0)');
    vg.addColorStop(0.32, 'rgba(255,255,255,0.45)');
    vg.addColorStop(0.68, 'rgba(255,255,255,1)');
    vg.addColorStop(0.88, 'rgba(255,255,255,0.92)');
    vg.addColorStop(1, 'rgba(255,255,255,0)');
    vsCtx.fillStyle = vg;
    vsCtx.fillRect(0, 0, 256, 128);
    vsCtx.globalCompositeOperation = 'source-over';
  }
  const vfxSlashArc = configureTexture(vsC, true, 1, 1, 1);
  vfxSlashArc.wrapS = THREE.ClampToEdgeWrapping;
  vfxSlashArc.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(vfxSlashArc);

  const [vkC, vkCtx] = makeCanvas(128, 64);
  {
    vkCtx.clearRect(0, 0, 128, 64);
    const sg = vkCtx.createRadialGradient(64, 32, 2, 64, 32, 60);
    sg.addColorStop(0, 'rgba(255,255,255,1)');
    sg.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    sg.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    vkCtx.save();
    vkCtx.translate(64, 32);
    vkCtx.scale(1, 0.45);
    vkCtx.translate(-64, -32);
    vkCtx.fillStyle = sg;
    vkCtx.fillRect(0, 0, 128, 64);
    vkCtx.restore();
  }
  const vfxSparkStreak = configureTexture(vkC, true, 1, 1, 1);
  vfxSparkStreak.wrapS = THREE.ClampToEdgeWrapping;
  vfxSparkStreak.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(vfxSparkStreak);

  return {
    ablaqColor,
    ablaqBump,
    ablaqNormal,
    ablaqRoughness,
    aleppoStoneColor,
    aleppoStoneBump,
    aleppoStoneNormal,
    aleppoStoneRoughness,
    plasterColor,
    cobbleColor,
    cobbleBump,
    cobbleNormal,
    cobbleRoughness,
    asphaltColor,
    asphaltNormal,
    asphaltRoughness,
    travertineColor,
    travertineNormal,
    travertineRoughness,
    woodCarvedColor,
    woodCarvedNormal,
    woodCarvedRoughness,
    mashrabiyaColor,
    modernGlassColor,
    waterBump,
    waterNormal,
    barkColor,
    barkNormal,
    foliageNormal,
    terrainNormal,
    terrainRoughness,
    metalBrushedNormal,
    metalBrushedRoughness,
    contactShadow,
    heroFaceColor,
    heroUncoveredFaceColor,
    heroPurpleIrisMap,
    npcFaceOverlay,
    fabricWeaveBump,
    fabricWeaveNormal,
    rawBrocadeTrim,
    rawBrocadePanel,
    rawBackpackBack,
    rawChestEmblem,
    auraRingMap,
    auraParticleMap,
    vfxGlowSoft,
    vfxSlashArc,
    vfxSparkStreak,
    keffiyehCheckColor,
    clothTailoredColor,
    clothBrocadeVestColor,
    denimTrouserColor,
    setAnisotropy: (targetAniso: number) => {
      const clamped = Math.max(1, targetAniso);
      for (let i = 0; i < textures.length; i++) {
        const t = textures[i];
        if (t.anisotropy !== clamped) {
          t.anisotropy = clamped;
          t.needsUpdate = true;
        }
      }
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Generates an authentic Arabic + English shopfront or street sign CanvasTexture.
 */
export function createSignTexture(
  arabicText: string,
  latinText: string,
  bgHex = '#231c15',
  goldHex = '#d8b068',
  anisotropy = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = goldHex;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(arabicText, 256, 72);

  ctx.fillStyle = '#ece3d3';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(latinText.toUpperCase(), 256, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}
