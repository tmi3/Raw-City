import * as THREE from 'three';
import type { QualityProfileConfig } from '../systems/performanceMonitor';
import { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  ablaq: THREE.MeshStandardMaterial;
  aleppoStone: THREE.MeshStandardMaterial;
  limestoneTrim: THREE.MeshStandardMaterial;
  basaltDark: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  plasterTerracotta: THREE.MeshStandardMaterial;
  plasterOchre: THREE.MeshStandardMaterial;
  plasterMutedBlue: THREE.MeshStandardMaterial;
  plasterOlive: THREE.MeshStandardMaterial;
  plasterSage: THREE.MeshStandardMaterial;
  accentCoral: THREE.MeshStandardMaterial;
  accentTurquoise: THREE.MeshStandardMaterial;
  flowerPink: THREE.MeshStandardMaterial;
  flowerGold: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  mashrabiya: THREE.MeshStandardMaterial;
  modernGlass: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  copperPatina: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  bark: THREE.MeshStandardMaterial;
  foliageOlive: THREE.MeshStandardMaterial;
  foliageCypress: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  fabricAwningWarm: THREE.MeshStandardMaterial;
  fabricAwningTeal: THREE.MeshStandardMaterial;
  terrain: THREE.MeshStandardMaterial;
  setQualityProfile: (profile: QualityProfileConfig, maxGpuAniso: number) => void;
  dispose: () => void;
}

export function createMaterialLibrary(
  tex: ProceduralTextureSet,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const created: THREE.Material[] = [];
  const clonedTexs: THREE.Texture[] = [];
  const normalScaled: { mat: THREE.MeshStandardMaterial; bx: number; by: number }[] = [];

  const reg = <T extends THREE.Material>(m: T): T => {
    created.push(m);
    return m;
  };
  const regNormal = <T extends THREE.MeshStandardMaterial>(m: T, bx: number, by = bx): T => {
    normalScaled.push({ mat: m, bx, by });
    return m;
  };
  const cloneTiled = (src: THREE.Texture, rx: number, ry: number): THREE.Texture => {
    const c = src.clone();
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    clonedTexs.push(c);
    return c;
  };

  // Clone repeatable ground textures with compact-city tiling
  const cobbleMap = cloneTiled(tex.cobbleColor, 22, 18);
  const cobbleBump = cloneTiled(tex.cobbleBump, 22, 18);
  const cobbleNormal = cloneTiled(tex.cobbleNormal, 22, 18);
  const cobbleRough = cloneTiled(tex.cobbleRoughness, 22, 18);

  const asphaltMap = cloneTiled(tex.asphaltColor, 12, 10);
  const asphaltNormal = cloneTiled(tex.asphaltNormal, 12, 10);
  const asphaltRough = cloneTiled(tex.asphaltRoughness, 12, 10);

  const travMap = cloneTiled(tex.travertineColor, 10, 10);
  const travNormal = cloneTiled(tex.travertineNormal, 10, 10);
  const travRough = cloneTiled(tex.travertineRoughness, 10, 10);

  const stuccoNormal = cloneTiled(tex.asphaltNormal, 2, 2);

  const ablaq = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.ablaqColor,
        bumpMap: tex.ablaqBump,
        bumpScale: 0.035,
        normalMap: tex.ablaqNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: tex.ablaqRoughness,
        roughness: 1.0,
        metalness: 0.03,
        envMapIntensity: 0.92,
      }),
    ),
    0.85,
  );

  const aleppoStone = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.aleppoStoneColor,
        bumpMap: tex.aleppoStoneBump,
        bumpScale: 0.03,
        normalMap: tex.aleppoStoneNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: tex.aleppoStoneRoughness,
        roughness: 1.0,
        metalness: 0.02,
        envMapIntensity: 0.9,
      }),
    ),
    0.8,
  );

  const limestoneTrim = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0xe3d6be,
        normalMap: tex.aleppoStoneNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.72,
        metalness: 0.02,
        envMapIntensity: 0.95,
      }),
    ),
    0.42,
  );

  const basaltDark = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x3b3834,
        normalMap: tex.ablaqNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: tex.ablaqRoughness,
        roughness: 0.94,
        metalness: 0.08,
        envMapIntensity: 1.05,
      }),
    ),
    0.65,
  );

  const plasterWarm = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0xf7efe0,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.28,
  );

  const plasterTerracotta = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0xcf7d5b,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.85,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.28,
  );

  const plasterOchre = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0xe2bb78,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.85,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.28,
  );

  const plasterMutedBlue = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0x5c84a1,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughness: 0.82,
        metalness: 0.02,
        envMapIntensity: 0.9,
      }),
    ),
    0.26,
  );

  const plasterOlive = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0x6f825b,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughness: 0.85,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.26,
  );

  const plasterSage = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.plasterColor,
        color: 0x7ea195,
        normalMap: stuccoNormal,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughness: 0.83,
        metalness: 0.02,
        envMapIntensity: 0.9,
      }),
    ),
    0.26,
  );

  const accentCoral = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc95e42,
      roughness: 0.62,
      metalness: 0.06,
      envMapIntensity: 1.0,
    }),
  );

  const accentTurquoise = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2c838a,
      roughness: 0.54,
      metalness: 0.1,
      envMapIntensity: 1.08,
    }),
  );

  const flowerPink = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd96b82,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );

  const flowerGold = reg(
    new THREE.MeshStandardMaterial({
      color: 0xebb446,
      roughness: 0.76,
      metalness: 0.0,
    }),
  );

  const cobble = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: cobbleMap,
        bumpMap: cobbleBump,
        bumpScale: 0.03,
        normalMap: cobbleNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: cobbleRough,
        roughness: 1.0,
        metalness: 0.05,
        envMapIntensity: 1.08,
      }),
    ),
    0.95,
  );

  const asphalt = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: asphaltMap,
        normalMap: asphaltNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: asphaltRough,
        roughness: 1.0,
        metalness: 0.04,
        envMapIntensity: 0.98,
      }),
    ),
    0.65,
  );

  const travertine = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: travMap,
        normalMap: travNormal,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughnessMap: travRough,
        roughness: 1.0,
        metalness: 0.03,
        envMapIntensity: 1.02,
      }),
    ),
    0.72,
  );

  const woodDark = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.woodCarvedColor,
        normalMap: tex.woodCarvedNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: tex.woodCarvedRoughness,
        roughness: 0.96,
        metalness: 0.04,
        envMapIntensity: 0.95,
      }),
    ),
    0.75,
  );

  const mashrabiya = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.mashrabiyaColor,
        normalMap: tex.woodCarvedNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.7,
        metalness: 0.05,
        envMapIntensity: 0.95,
      }),
    ),
    0.55,
  );

  const modernGlass = reg(
    new THREE.MeshPhysicalMaterial({
      map: tex.modernGlassColor,
      color: 0x8dbdd1,
      roughness: 0.1,
      metalness: 0.28,
      ior: 1.52,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.65,
    }),
  );

  const brass = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0xc89e4c,
        normalMap: tex.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: tex.metalBrushedRoughness,
        roughness: 0.72,
        metalness: 0.92,
        envMapIntensity: 1.45,
      }),
    ),
    0.35,
  );

  const wroughtIron = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x26282a,
        normalMap: tex.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: tex.metalBrushedRoughness,
        roughness: 0.95,
        metalness: 0.86,
        envMapIntensity: 1.25,
      }),
    ),
    0.45,
  );

  const copperPatina = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x4f7c6f,
        normalMap: tex.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughnessMap: tex.metalBrushedRoughness,
        roughness: 1.0,
        metalness: 0.52,
        envMapIntensity: 1.18,
      }),
    ),
    0.4,
  );

  const water = regNormal(
    reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e6b7c,
        bumpMap: tex.waterBump,
        bumpScale: 0.02,
        normalMap: tex.waterNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.08,
        metalness: 0.1,
        ior: 1.333,
        reflectivity: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? 0.78 : 0.86,
        envMapIntensity: 1.75,
      }),
    ),
    0.55,
  );

  const bark = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        map: tex.barkColor,
        normalMap: tex.barkNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    0.95,
  );

  const foliageOlive = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x5f7547,
        normalMap: tex.foliageNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.82,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.65,
  );

  const foliageCypress = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x2d4f33,
        normalMap: tex.foliageNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.84,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.65,
  );

  const grass = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x627c44,
        normalMap: tex.foliageNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.8,
      }),
    ),
    0.55,
  );

  const lanternGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffd796,
      emissive: new THREE.Color(0xff9d3b),
      emissiveIntensity: 0.52,
      roughness: 0.25,
      metalness: 0.1,
    }),
  );

  const fabricAwningWarm = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0xb04832,
        normalMap: tex.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    0.55,
  );

  const fabricAwningTeal = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0x2c6e72,
        normalMap: tex.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    0.55,
  );

  const terrain = regNormal(
    reg(
      new THREE.MeshStandardMaterial({
        color: 0xc2b093,
        normalMap: tex.terrainNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: tex.terrainRoughness,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    ),
    0.7,
  );

  return {
    ablaq,
    aleppoStone,
    limestoneTrim,
    basaltDark,
    plasterWarm,
    plasterTerracotta,
    plasterOchre,
    plasterMutedBlue,
    plasterOlive,
    plasterSage,
    accentCoral,
    accentTurquoise,
    flowerPink,
    flowerGold,
    cobble,
    asphalt,
    travertine,
    woodDark,
    mashrabiya,
    modernGlass,
    brass,
    wroughtIron,
    copperPatina,
    water,
    bark,
    foliageOlive,
    foliageCypress,
    grass,
    lanternGlow,
    fabricAwningWarm,
    fabricAwningTeal,
    terrain,
    setQualityProfile: (profile: QualityProfileConfig, maxGpuAniso: number) => {
      const targetAniso = Math.max(1, Math.min(maxGpuAniso, profile.anisoCap));
      for (let i = 0; i < clonedTexs.length; i++) {
        if (clonedTexs[i].anisotropy !== targetAniso) {
          clonedTexs[i].anisotropy = targetAniso;
          clonedTexs[i].needsUpdate = true;
        }
      }
      const nScale = profile.normalMapScale;
      for (let i = 0; i < normalScaled.length; i++) {
        const entry = normalScaled[i];
        entry.mat.normalScale.set(entry.bx * nScale, entry.by * nScale);
      }
      const clearcoatScale = profile.glassClearcoat;
      const envScale = 0.45 + 0.55 * profile.glassClearcoat;
      modernGlass.clearcoat = clearcoatScale;
      modernGlass.envMapIntensity = 1.65 * envScale;
      water.clearcoat = clearcoatScale;
      water.envMapIntensity = 1.75 * envScale;
    },
    dispose: () => {
      created.forEach((m) => m.dispose());
      clonedTexs.forEach((t) => t.dispose());
    },
  };
}
