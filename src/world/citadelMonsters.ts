import * as THREE from 'three';
import type { CitadelMonsterArchetype } from '../types/game';
import type { EnemyVisualRig } from './npcs';
import { createSasukeRig, createSharinganTexture } from './sasukeModel';

export interface CitadelMonsterVisualRig extends EnemyVisualRig {
  updateExtra?: (elapsed: number, dt: number, isAggressive: boolean, powerGlow: number) => void;
  setFlash?: (amount: number) => void;
  sharinganTex?: THREE.CanvasTexture;
}

function buildCitadelBipedMonster(
  archetype: Exclude<CitadelMonsterArchetype, 'sasuke-sss-plus'>,
  accentHex: number,
): CitadelMonsterVisualRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geos: THREE.BufferGeometry[] = [];
  const mats: Array<{
    mat: THREE.Material & { opacity: number; transparent: boolean };
    baseOpacity: number;
    baseTransparent: boolean;
  }> = [];

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material & { opacity: number; transparent: boolean }>(m: T): T => {
    mats.push({ mat: m, baseOpacity: m.opacity, baseTransparent: m.transparent });
    return m;
  };

  // Archetype dark armor palettes
  const armorPalette: Record<Exclude<CitadelMonsterArchetype, 'sasuke-sss-plus'>, number> = {
    'abyss-juggernaut': 0x16141c,
    'crimson-reaper': 0x18090e,
    'obsidian-golem': 0x14151b,
    'void-caster': 0x140d24,
    'thunder-valkyrie': 0x111a2b,
    'plague-behemoth': 0x0f1d17,
    'bone-warlord': 0x1a171c,
    'inferno-drake': 0x220c0e,
    'eclipse-titan': 0x0b0714,
  };
  const bodyColor = armorPalette[archetype];

  const armorMat = regM(
    new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.36,
      metalness: 0.72,
    }),
  );
  const darkPlateMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x09080d,
      roughness: 0.48,
      metalness: 0.65,
    }),
  );
  const glowMat = regM(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 1.9,
      roughness: 0.2,
      toneMapped: false,
    }),
  );
  const eyeMat = regM(
    new THREE.MeshBasicMaterial({
      color: accentHex,
      toneMapped: false,
    }),
  );
  const boneMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.45,
      metalness: 0.2,
    }),
  );
  const auraMat = regM(
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Bulky terrifying torso proportion by archetype
  const isBulky =
    archetype === 'abyss-juggernaut' ||
    archetype === 'obsidian-golem' ||
    archetype === 'plague-behemoth' ||
    archetype === 'eclipse-titan';
  const torsoW = isBulky ? 0.66 : 0.48;
  const torsoH = isBulky ? 0.86 : 0.76;
  const torsoD = isBulky ? 0.42 : 0.3;

  const torso = new THREE.Mesh(
    regG(new THREE.BoxGeometry(torsoW, torsoH, torsoD)),
    armorMat,
  );
  torso.position.y = 1.28;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Glowing chest core / fissure
  const coreMesh = new THREE.Mesh(
    regG(
      archetype === 'void-caster' || archetype === 'eclipse-titan'
        ? new THREE.OctahedronGeometry(0.15, 0)
        : new THREE.BoxGeometry(torsoW * 0.44, 0.22, torsoD + 0.03),
    ),
    glowMat,
  );
  coreMesh.position.set(0, 1.36, torsoD * 0.25);
  bodyPivot.add(coreMesh);

  // Heavy spiked waist belt / tassets
  const waist = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(torsoW * 0.48, torsoW * 0.56, 0.26, 8)),
    darkPlateMat,
  );
  waist.position.y = 0.84;
  bodyPivot.add(waist);

  // Head / Demonic Helm + Glowing Visor Eyes + Horns
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.88, 0);
  bodyPivot.add(headGroup);

  const helmMesh = new THREE.Mesh(
    regG(
      archetype === 'crimson-reaper' || archetype === 'void-caster'
        ? new THREE.ConeGeometry(0.22, 0.46, 6)
        : new THREE.DodecahedronGeometry(0.21, 0),
    ),
    darkPlateMat,
  );
  if (archetype === 'crimson-reaper' || archetype === 'void-caster') {
    helmMesh.position.y = 0.08;
  }
  headGroup.add(helmMesh);

  // Menacing glowing twin eyes
  const eyeGeo = regG(new THREE.BoxGeometry(0.075, 0.028, 0.04));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.07, 0.02, 0.175);
  leftEye.rotation.z = 0.22;
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.07, 0.02, 0.175);
  rightEye.rotation.z = -0.22;
  headGroup.add(leftEye, rightEye);

  // Giant curved horns (all SSS monsters have distinct demonic horn/crown silhouettes)
  const hornGeo = regG(new THREE.ConeGeometry(0.055, 0.36, 7));
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(
      hornGeo,
      archetype === 'bone-warlord' ? boneMat : glowMat,
    );
    horn.position.set(side * 0.16, 0.2, 0.03);
    horn.rotation.z = -side * 0.48;
    horn.rotation.x = 0.22;
    headGroup.add(horn);
  }

  // Massive Pauldrons + Spikes
  const pauldronGeo = regG(new THREE.DodecahedronGeometry(isBulky ? 0.22 : 0.17, 0));
  const spikeGeo = regG(new THREE.ConeGeometry(0.045, 0.26, 6));
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(pauldronGeo, darkPlateMat);
    p.position.set(side * (torsoW * 0.58), 1.62, 0);
    bodyPivot.add(p);

    const sp1 = new THREE.Mesh(spikeGeo, glowMat);
    sp1.position.set(side * (torsoW * 0.64), 1.82, 0);
    sp1.rotation.z = -side * 0.45;
    bodyPivot.add(sp1);
  }

  // Arms & Signature Terrifying Weapons
  const armW = isBulky ? 0.18 : 0.13;
  const armLen = isBulky ? 0.72 : 0.65;
  const armGeo = regG(new THREE.BoxGeometry(armW, armLen, armW));

  const leftArm = new THREE.Group();
  leftArm.position.set(-(torsoW * 0.58), 1.56, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, armorMat);
  leftArmMesh.position.y = -armLen * 0.44;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoW * 0.58, 1.56, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, armorMat);
  rightArmMesh.position.y = -armLen * 0.44;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  const weaponGroup = new THREE.Group();
  rightArm.add(weaponGroup);

  // Archetype-unique weapon models
  if (archetype === 'crimson-reaper') {
    // Giant curved crimson Scythe on rightArm
    const shaft = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.028, 0.032, 2.2, 8)),
      darkPlateMat,
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, -0.58, 0.45);
    const scytheBlade = new THREE.Mesh(
      regG(new THREE.TorusGeometry(0.45, 0.045, 6, 16, Math.PI * 0.78)),
      glowMat,
    );
    scytheBlade.position.set(0, -0.58, 1.38);
    scytheBlade.rotation.y = Math.PI / 2;
    scytheBlade.rotation.z = -0.5;
    weaponGroup.add(shaft, scytheBlade);
  } else if (archetype === 'obsidian-golem') {
    // Colossal glowing magma boulder fists on both arms
    const fistGeo = regG(new THREE.DodecahedronGeometry(0.24, 0));
    const lf = new THREE.Mesh(fistGeo, glowMat);
    lf.position.y = -armLen * 0.92;
    const rf = new THREE.Mesh(fistGeo, glowMat);
    rf.position.y = -armLen * 0.92;
    leftArm.add(lf);
    weaponGroup.add(rf);
  } else if (archetype === 'void-caster') {
    // Tall floating void staff with spinning rune gem
    const staff = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.026, 0.022, 1.95, 8)),
      darkPlateMat,
    );
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, -0.52, 0.4);
    const staffOrb = new THREE.Mesh(
      regG(new THREE.OctahedronGeometry(0.16, 0)),
      glowMat,
    );
    staffOrb.position.set(0, -0.52, 1.44);
    weaponGroup.add(staff, staffOrb);
  } else if (archetype === 'thunder-valkyrie' || archetype === 'bone-warlord') {
    // Dual twin spears / twin bone cleavers
    const bladeMat = archetype === 'bone-warlord' ? boneMat : glowMat;
    const bladeGeo = regG(new THREE.BoxGeometry(0.08, 0.06, 1.25));
    const lb = new THREE.Mesh(bladeGeo, bladeMat);
    lb.position.set(0, -0.56, 0.56);
    const rb = new THREE.Mesh(bladeGeo, bladeMat);
    rb.position.set(0, -0.56, 0.56);
    leftArm.add(lb);
    weaponGroup.add(rb);
  } else {
    // Massive Abyssal / Drake / Eclipse Greatsword
    const hilt = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.28, 0.06, 0.08)),
      darkPlateMat,
    );
    hilt.position.set(0, -0.58, 0.2);
    const blade = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.11, 0.045, 1.48)),
      glowMat,
    );
    blade.position.set(0, -0.58, 0.96);
    weaponGroup.add(hilt, blade);
  }

  // Legs
  const legW = isBulky ? 0.2 : 0.15;
  const legLen = 0.78;
  const legGeo = regG(new THREE.BoxGeometry(legW, legLen, legW));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-torsoW * 0.28, 0.78, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, darkPlateMat);
  leftLegMesh.position.y = -legLen * 0.5;
  leftLeg.add(leftLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(torsoW * 0.28, 0.78, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, darkPlateMat);
  rightLegMesh.position.y = -legLen * 0.5;
  rightLeg.add(rightLegMesh);
  bodyPivot.add(rightLeg);

  // Back Wings, Spine Spikes, or Floating Halos for terrifying silhouette
  const animatedExtras: THREE.Object3D[] = [];
  if (
    archetype === 'crimson-reaper' ||
    archetype === 'thunder-valkyrie' ||
    archetype === 'plague-behemoth' ||
    archetype === 'inferno-drake'
  ) {
    const wingGeo = regG(new THREE.BoxGeometry(0.88, 0.42, 0.04));
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, auraMat);
      wing.position.set(side * 0.58, 1.45, -0.26);
      wing.rotation.y = side * 0.36;
      wing.rotation.z = side * 0.22;
      bodyPivot.add(wing);
      animatedExtras.push(wing);
    }
  }

  if (archetype === 'void-caster' || archetype === 'eclipse-titan') {
    const backHalo = new THREE.Mesh(
      regG(new THREE.TorusGeometry(0.68, 0.036, 8, 28)),
      glowMat,
    );
    backHalo.position.set(0, 1.55, -0.32);
    bodyPivot.add(backHalo);
    animatedExtras.push(backHalo);

    const shardGeo = regG(new THREE.OctahedronGeometry(0.09, 0));
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(shardGeo, glowMat);
      orb.position.set(Math.cos(ang) * 0.68, 1.55 + Math.sin(ang) * 0.68, -0.32);
      bodyPivot.add(orb);
      animatedExtras.push(orb);
    }
  }

  // Swirling dark energy base ring
  const baseAura = new THREE.Mesh(
    regG(new THREE.RingGeometry(0.55, 0.86, 28)),
    auraMat,
  );
  baseAura.rotation.x = -Math.PI / 2;
  baseAura.position.y = 0.04;
  root.add(baseAura);

  const shieldMesh = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.01, 0.01, 0.01)),
    darkPlateMat,
  );
  shieldMesh.visible = false;

  return {
    root,
    bodyPivot,
    head: headGroup,
    leftBrow: leftEye,
    rightBrow: rightEye,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldMesh,
    swordGroup: weaponGroup,
    updateExtra: (elapsed, _dt, isAggressive, powerGlow) => {
      baseAura.rotation.z = elapsed * (isAggressive ? 2.4 : 1.1);
      glowMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 5.2) * 0.35 + powerGlow * 1.1;
      for (let i = 0; i < animatedExtras.length; i++) {
        const obj = animatedExtras[i];
        if (archetype === 'void-caster' || archetype === 'eclipse-titan') {
          if (i === 0) obj.rotation.z = elapsed * 1.4;
          else obj.rotation.y = elapsed * 2.5 + i;
        } else {
          const side = i === 0 ? -1 : 1;
          obj.rotation.y = side * (0.34 + Math.sin(elapsed * 4.5) * 0.14);
        }
      }
    },
    setFade: (alpha: number) => {
      const a = THREE.MathUtils.clamp(alpha, 0, 1);
      for (const entry of mats) {
        entry.mat.transparent = a < 0.99 || entry.baseTransparent;
        entry.mat.opacity = entry.baseOpacity * a;
      }
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.mat.dispose();
    },
  };
}

function buildSasukeBoss30Rig(): CitadelMonsterVisualRig {
  const sharinganTex = createSharinganTexture(256);
  const sasukeRig = createSasukeRig({
    variant: 'boss',
    sharinganTex,
  });
  sasukeRig.setWeaponDrawn(true);
  sasukeRig.root.scale.setScalar(1.38);

  const root = new THREE.Group();
  root.add(sasukeRig.root);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Colossal Spectral Purple-Crimson Susanoo Exo-Frame around Sasuke
  const susanooGroup = new THREE.Group();
  root.add(susanooGroup);

  const susanooMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x7e22ce,
      emissive: new THREE.Color(0x9333ea),
      emissiveIntensity: 1.55,
      transparent: true,
      opacity: 0.48,
      roughness: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const crimsonFlameMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Susanoo protective curved ribcage bars
  for (let r = 0; r < 3; r++) {
    const ribGeo = regG(new THREE.TorusGeometry(0.95 + r * 0.08, 0.065, 8, 22, Math.PI * 1.45));
    const rib = new THREE.Mesh(ribGeo, susanooMat);
    rib.position.set(0, 1.05 + r * 0.42, 0);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = -Math.PI * 0.22;
    susanooGroup.add(rib);
  }

  // Giant Susanoo Demon Wings + Horned Crest
  const wingGeo = regG(new THREE.BoxGeometry(1.45, 0.72, 0.07));
  const leftWing = new THREE.Mesh(wingGeo, susanooMat);
  leftWing.position.set(-1.15, 2.05, -0.45);
  leftWing.rotation.y = -0.35;
  leftWing.rotation.z = -0.25;
  const rightWing = new THREE.Mesh(wingGeo, susanooMat);
  rightWing.position.set(1.15, 2.05, -0.45);
  rightWing.rotation.y = 0.35;
  rightWing.rotation.z = 0.25;
  susanooGroup.add(leftWing, rightWing);

  // Spectral Susanoo Giant Horns & Halo behind Sasuke
  const haloRing = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.15, 0.05, 8, 32)),
    crimsonFlameMat,
  );
  haloRing.position.set(0, 2.35, -0.52);
  susanooGroup.add(haloRing);

  // Ground Sharingan Seal Rotating Beneath Boss Sasuke
  const sealMat = regM(
    new THREE.MeshBasicMaterial({
      map: sharinganTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const groundSeal = new THREE.Mesh(
    regG(new THREE.CircleGeometry(1.65, 36)),
    sealMat,
  );
  groundSeal.rotation.x = -Math.PI / 2;
  groundSeal.position.y = 0.05;
  root.add(groundSeal);

  const dummyMesh = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.01, 0.01, 0.01)),
    susanooMat,
  );
  dummyMesh.visible = false;

  return {
    root,
    bodyPivot: sasukeRig.torso,
    head: sasukeRig.head,
    leftBrow: dummyMesh,
    rightBrow: dummyMesh,
    leftArm: sasukeRig.leftShoulder,
    rightArm: sasukeRig.rightShoulder,
    leftLeg: sasukeRig.leftHip,
    rightLeg: sasukeRig.rightHip,
    shieldMesh: dummyMesh,
    swordGroup: sasukeRig.swordMesh,
    sharinganTex,
    updateExtra: (elapsed, _dt, isAggressive, powerGlow) => {
      groundSeal.rotation.z = elapsed * (isAggressive ? 1.8 : 0.75);
      haloRing.rotation.z = -elapsed * 1.1;
      leftWing.rotation.y = -0.35 - Math.sin(elapsed * 3.8) * 0.14;
      rightWing.rotation.y = 0.35 + Math.sin(elapsed * 3.8) * 0.14;
      susanooMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 5.0) * 0.35 + powerGlow * 0.9;
      sasukeRig.setChidoriIntensity(Math.max(0.35, powerGlow), elapsed);
    },
    setFlash: (amount: number) => {
      sasukeRig.setFlash(amount);
    },
    setFade: (alpha: number) => {
      const a = THREE.MathUtils.clamp(alpha, 0, 1);
      susanooMat.opacity = 0.48 * a;
      crimsonFlameMat.opacity = 0.62 * a;
      sealMat.opacity = 0.78 * a;
    },
    dispose: () => {
      sasukeRig.dispose();
      sharinganTex.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export function createCitadelMonsterVisualRig(
  archetype: CitadelMonsterArchetype | undefined,
  accentHex: number,
): CitadelMonsterVisualRig | null {
  if (!archetype) return null;
  if (archetype === 'sasuke-sss-plus') {
    return buildSasukeBoss30Rig();
  }
  return buildCitadelBipedMonster(archetype, accentHex);
}
