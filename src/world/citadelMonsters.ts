import * as THREE from 'three';
import type { CitadelMonsterArchetype } from '../types/game';
import type { EnemyVisualRig } from './npcs';
import { createSasukeRig, getSharedSharinganTexture } from './sasukeModel';

import { buildTitanModels } from './titanModels';

export type CitadelCombatAnimKind =
  | 'idle'
  | 'entry'
  | 'walk'
  | 'basic'
  | 'heavy'
  | 'skill'
  | 'hit'
  | 'death';

export interface CitadelMonsterVisualRig extends EnemyVisualRig {
  updateExtra?: (elapsed: number, dt: number, isAggressive: boolean, powerGlow: number) => void;
  updateCombatAnim?: (
    kind: CitadelCombatAnimKind,
    progress: number,
    elapsed: number,
    comboStep: number,
  ) => void;
  setFlash?: (amount: number) => void;
  sharinganTex?: THREE.CanvasTexture;
}

function buildCitadelBipedMonster(
  archetype: Exclude<
    CitadelMonsterArchetype,
    'sasuke-sss-plus' | 'founding-titan-40' | 'nocturne-lord-50'
  >,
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
  const armorPalette: Record<
    Exclude<
      CitadelMonsterArchetype,
      'sasuke-sss-plus' | 'founding-titan-40' | 'nocturne-lord-50'
    >,
    number
  > = {
    'abyss-juggernaut': 0x16141c,
    'crimson-reaper': 0x18090e,
    'obsidian-golem': 0x14151b,
    'void-caster': 0x140d24,
    'thunder-valkyrie': 0x111a2b,
    'plague-behemoth': 0x0f1d17,
    'bone-warlord': 0x1a171c,
    'inferno-drake': 0x220c0e,
    'eclipse-titan': 0x0b0714,
    'phantom-knight': 0x161229,
    'abyss-seraph': 0x1f0f2e,
    'void-colossus': 0x101324,
    'storm-assassin': 0x0b1d24,
  };
  const bodyColor = armorPalette[archetype];

  const armorMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      roughness: 0.32,
      metalness: 0.78,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
      envMapIntensity: 1.3,
    }),
  );
  const darkPlateMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x09080d,
      roughness: 0.42,
      metalness: 0.7,
      envMapIntensity: 1.2,
    }),
  );
  const glowMat = regM(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 2.05,
      roughness: 0.18,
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
    new THREE.MeshPhysicalMaterial({
      color: 0xd6d3d1,
      roughness: 0.4,
      metalness: 0.18,
      clearcoat: 0.18,
      clearcoatRoughness: 0.45,
    }),
  );
  const auraMat = regM(
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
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
    archetype === 'eclipse-titan' ||
    archetype === 'void-colossus' ||
    archetype === 'phantom-knight';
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
      archetype === 'void-caster' ||
        archetype === 'eclipse-titan' ||
        archetype === 'abyss-seraph' ||
        archetype === 'void-colossus'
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
  } else if (archetype === 'obsidian-golem' || archetype === 'void-colossus') {
    // Colossal glowing magma / void boulder fists on both arms
    const fistGeo = regG(new THREE.DodecahedronGeometry(archetype === 'void-colossus' ? 0.28 : 0.24, 0));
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
  } else if (
    archetype === 'thunder-valkyrie' ||
    archetype === 'bone-warlord' ||
    archetype === 'storm-assassin'
  ) {
    // Dual twin spears / twin bone cleavers / twin storm daggers
    const bladeMat = archetype === 'bone-warlord' ? boneMat : glowMat;
    const bladeLen = archetype === 'storm-assassin' ? 1.05 : 1.25;
    const bladeGeo = regG(new THREE.BoxGeometry(0.075, 0.055, bladeLen));
    const lb = new THREE.Mesh(bladeGeo, bladeMat);
    lb.position.set(0, -0.56, 0.52);
    const rb = new THREE.Mesh(bladeGeo, bladeMat);
    rb.position.set(0, -0.56, 0.52);
    leftArm.add(lb);
    weaponGroup.add(rb);
  } else if (archetype === 'abyss-seraph') {
    // Radiant Void Spear + Twin Wing Blades
    const spear = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.024, 0.024, 2.25, 8)),
      darkPlateMat,
    );
    spear.rotation.x = Math.PI / 2;
    spear.position.set(0, -0.56, 0.55);
    const tip = new THREE.Mesh(regG(new THREE.ConeGeometry(0.11, 0.42, 6)), glowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, -0.56, 1.75);
    weaponGroup.add(spear, tip);
  } else {
    // Massive Abyssal / Drake / Eclipse / Phantom Greatsword
    const hilt = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.28, 0.06, 0.08)),
      darkPlateMat,
    );
    hilt.position.set(0, -0.58, 0.2);
    const blade = new THREE.Mesh(
      regG(new THREE.BoxGeometry(0.11, 0.045, 1.56)),
      glowMat,
    );
    blade.position.set(0, -0.58, 0.98);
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
    archetype === 'inferno-drake' ||
    archetype === 'abyss-seraph' ||
    archetype === 'storm-assassin'
  ) {
    const wingGeo = regG(
      new THREE.BoxGeometry(archetype === 'abyss-seraph' ? 1.18 : 0.88, 0.42, 0.04),
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, auraMat);
      wing.position.set(side * 0.58, 1.45, -0.26);
      wing.rotation.y = side * 0.36;
      wing.rotation.z = side * 0.22;
      bodyPivot.add(wing);
      animatedExtras.push(wing);
    }
    if (archetype === 'abyss-seraph') {
      for (const side of [-1, 1]) {
        const lowerWing = new THREE.Mesh(wingGeo, glowMat);
        lowerWing.scale.set(0.76, 0.65, 1);
        lowerWing.position.set(side * 0.46, 1.12, -0.28);
        lowerWing.rotation.y = side * 0.25;
        lowerWing.rotation.z = -side * 0.25;
        bodyPivot.add(lowerWing);
        animatedExtras.push(lowerWing);
      }
    }
  }

  if (
    archetype === 'void-caster' ||
    archetype === 'eclipse-titan' ||
    archetype === 'void-colossus' ||
    archetype === 'phantom-knight'
  ) {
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
        if (
          archetype === 'void-caster' ||
          archetype === 'eclipse-titan' ||
          archetype === 'void-colossus' ||
          archetype === 'phantom-knight'
        ) {
          if (i === 0) obj.rotation.z = elapsed * 1.4;
          else obj.rotation.y = elapsed * 2.5 + i;
        } else {
          const side = i % 2 === 0 ? -1 : 1;
          obj.rotation.y = side * (0.34 + Math.sin(elapsed * 4.5 + i) * 0.14);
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
  const sharinganTex = getSharedSharinganTexture(256);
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
      emissiveIntensity: 1.65,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      roughness: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const crimsonFlameMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.66,
      blending: THREE.AdditiveBlending,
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
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

function buildFoundingTitan40BossRig(): CitadelMonsterVisualRig {
  const titanBundle = buildTitanModels();
  const fnd = titanBundle.founding;
  titanBundle.attacking.root.visible = false;

  const root = new THREE.Group();
  // Colossal terrifying scale inside 26m tall Floor 40 Boss Sanctuary (~9.6m tall)
  fnd.root.scale.setScalar(1.22);
  root.add(fnd.root);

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

  // Intense Founding Crimson-Gold Aura Ring & Dark Sovereign Seal
  const sealOuterMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const sealInnerMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const auraFlameMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 2.35,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const outerSeal = new THREE.Mesh(regG(new THREE.RingGeometry(2.6, 3.3, 44)), sealOuterMat);
  outerSeal.rotation.x = -Math.PI / 2;
  outerSeal.position.y = 0.06;
  root.add(outerSeal);

  const innerSeal = new THREE.Mesh(regG(new THREE.RingGeometry(1.5, 2.05, 36)), sealInnerMat);
  innerSeal.rotation.x = -Math.PI / 2;
  innerSeal.position.y = 0.08;
  root.add(innerSeal);

  // Twin Floating Sovereign Dorsal Halos behind the Founding Titan Ribcage
  const dorsalHaloGroup = new THREE.Group();
  dorsalHaloGroup.position.set(0, 6.2, -0.8);
  root.add(dorsalHaloGroup);

  const dorsalRingOuter = new THREE.Mesh(
    regG(new THREE.TorusGeometry(2.25, 0.08, 10, 42)),
    auraFlameMat,
  );
  const dorsalRingInner = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.55, 0.055, 10, 36)),
    sealInnerMat,
  );
  dorsalHaloGroup.add(dorsalRingOuter, dorsalRingInner);

  const orbGeo = regG(new THREE.OctahedronGeometry(0.24, 0));
  const floatingOrbs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const orb = new THREE.Mesh(orbGeo, auraFlameMat);
    orb.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0);
    dorsalHaloGroup.add(orb);
    floatingOrbs.push(orb);
  }

  // Pulsing Void-Crimson Titan Core embedded inside ribcage
  const titanHeart = new THREE.Mesh(
    regG(new THREE.OctahedronGeometry(0.45, 1)),
    auraFlameMat,
  );
  titanHeart.position.set(0, 1.32, 0.08);
  fnd.ribCage.add(titanHeart);

  // Enhance Founding Titan emissive core/eyes to crimson-gold terror
  fnd.eyeMat.color.setHex(0xffc966);
  fnd.eyeMat.emissive.setHex(0xff5226);
  fnd.eyeMat.emissiveIntensity = 3.4;
  fnd.coreMat.emissive.setHex(0xef4444);
  fnd.coreMat.emissiveIntensity = 1.75;
  fnd.auraLight.color.setHex(0xf43f5e);
  fnd.auraLight.intensity = 3.6;

  const dummyMesh = new THREE.Mesh(regG(new THREE.BoxGeometry(0.01, 0.01, 0.01)), sealOuterMat);
  dummyMesh.visible = false;

  return {
    root,
    bodyPivot: fnd.hips,
    head: fnd.head,
    leftBrow: dummyMesh,
    rightBrow: dummyMesh,
    leftArm: fnd.leftShoulder,
    rightArm: fnd.rightShoulder,
    leftLeg: fnd.leftHip,
    rightLeg: fnd.rightHip,
    shieldMesh: dummyMesh,
    swordGroup: fnd.rightHand,
    updateExtra: (elapsed, _dt, isAggressive, powerGlow) => {
      const surge = 1 + powerGlow * 0.9;
      outerSeal.rotation.z = elapsed * (isAggressive ? 1.7 : 0.65);
      innerSeal.rotation.z = -elapsed * (isAggressive ? 2.3 : 0.95);
      dorsalRingOuter.rotation.z = elapsed * 0.9 * surge;
      dorsalRingInner.rotation.z = -elapsed * 1.45 * surge;
      titanHeart.rotation.y = elapsed * 2.2;
      titanHeart.scale.setScalar(0.92 + Math.sin(elapsed * 5.2) * 0.14 + powerGlow * 0.22);
      fnd.jawPivot.rotation.x = 0.08 + Math.abs(Math.sin(elapsed * 2.4)) * (isAggressive ? 0.26 : 0.1);
      fnd.eyeMat.emissiveIntensity = 2.8 + Math.sin(elapsed * 6.5) * 0.5 + powerGlow * 1.8;
      fnd.coreMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 4.1) * 0.35 + powerGlow * 1.3;
      fnd.auraLight.intensity = (2.9 + Math.sin(elapsed * 4.8) * 0.55) * surge;
      auraFlameMat.emissiveIntensity = 2.0 + Math.sin(elapsed * 5.5) * 0.4 + powerGlow * 1.5;
      for (let i = 0; i < floatingOrbs.length; i++) {
        floatingOrbs[i].rotation.y = elapsed * 2.8 + i;
      }
    },
    setFade: (alpha: number) => {
      const a = THREE.MathUtils.clamp(alpha, 0, 1);
      sealOuterMat.opacity = 0.72 * a;
      sealInnerMat.opacity = 0.54 * a;
      auraFlameMat.opacity = 0.56 * a;
    },
    dispose: () => {
      titanBundle.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

/**
 * Floor 50 Boss ("لورد الكسوف نوكتورن" - 250M HP) & its 10M-DMG Shadow Summon rig.
 * Features full articulated combat animations: entry emergence, walk, alternating basic slashes,
 * heavy overhead slam, eclipse skill burst, hit stagger, and kneeling death collapse.
 */
export function buildNocturneLord50BossRig(options?: {
  variant?: 'boss' | 'shadow';
}): CitadelMonsterVisualRig {
  const isShadow = options?.variant === 'shadow';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geos: THREE.BufferGeometry[] = [];
  const mats: Array<{
    mat: THREE.Material & { opacity: number; transparent: boolean };
    baseOpacity: number;
    baseTransparent: boolean;
  }> = [];
  const flashables: Array<{
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    baseEmissive: THREE.Color;
    baseIntensity: number;
  }> = [];

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material & { opacity: number; transparent: boolean }>(m: T): T => {
    mats.push({ mat: m, baseOpacity: m.opacity, baseTransparent: m.transparent });
    if (
      m instanceof THREE.MeshStandardMaterial ||
      m instanceof THREE.MeshPhysicalMaterial
    ) {
      flashables.push({
        mat: m,
        baseEmissive: m.emissive.clone(),
        baseIntensity: m.emissiveIntensity,
      });
    }
    return m;
  };

  const primaryGlowHex = isShadow ? 0x38bdf8 : 0x14b8a6;
  const secondaryGlowHex = isShadow ? 0xa855f7 : 0xfacc15;
  const armorBaseHex = isShadow ? 0x050511 : 0x080b14;
  const armorTrimHex = isShadow ? 0x161233 : 0x111a26;

  const obsidianArmorMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: armorBaseHex,
      emissive: new THREE.Color(isShadow ? 0x1e1b4b : 0x042f2e),
      emissiveIntensity: isShadow ? 0.35 : 0.18,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.42,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.45,
    }),
  );
  const royalPlateMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: armorTrimHex,
      emissive: new THREE.Color(isShadow ? 0x312e81 : 0x0f172a),
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.84,
      clearcoat: 0.32,
      clearcoatRoughness: 0.25,
    }),
  );
  const primaryEnergyMat = regM(
    new THREE.MeshStandardMaterial({
      color: primaryGlowHex,
      emissive: new THREE.Color(primaryGlowHex),
      emissiveIntensity: 2.5,
      roughness: 0.15,
      metalness: 0.2,
      toneMapped: false,
    }),
  );
  const secondaryGoldMat = regM(
    new THREE.MeshStandardMaterial({
      color: secondaryGlowHex,
      emissive: new THREE.Color(secondaryGlowHex),
      emissiveIntensity: 2.1,
      roughness: 0.18,
      metalness: 0.65,
      toneMapped: false,
    }),
  );
  const wingVeilMat = regM(
    new THREE.MeshBasicMaterial({
      color: isShadow ? 0x7c3aed : 0x0d9488,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const sealMat = regM(
    new THREE.MeshBasicMaterial({
      color: primaryGlowHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const innerSealMat = regM(
    new THREE.MeshBasicMaterial({
      color: secondaryGlowHex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const cloakMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: isShadow ? 0x09061a : 0x070910,
      emissive: new THREE.Color(isShadow ? 0x3b0764 : 0x042f2e),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      roughness: 0.55,
    }),
  );

  // Armored Sovereign Torso & Ribbed Chestplate
  const torso = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.92, 1.15, 0.52)),
    obsidianArmorMat,
  );
  torso.position.y = 1.56;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestPlate = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.98, 0.56, 0.58)),
    royalPlateMat,
  );
  chestPlate.position.set(0, 1.76, 0.02);
  bodyPivot.add(chestPlate);

  // Pulsing Eclipse Core
  const eclipseCore = new THREE.Mesh(
    regG(new THREE.OctahedronGeometry(0.21, 1)),
    primaryEnergyMat,
  );
  eclipseCore.position.set(0, 1.74, 0.31);
  bodyPivot.add(eclipseCore);

  const coreRing = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.28, 0.032, 8, 24)),
    secondaryGoldMat,
  );
  coreRing.position.set(0, 1.74, 0.31);
  bodyPivot.add(coreRing);

  // Waist & Armored Tassets
  const waist = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.38, 0.48, 0.36, 8)),
    obsidianArmorMat,
  );
  waist.position.y = 0.94;
  bodyPivot.add(waist);

  const cloak = new THREE.Mesh(
    regG(new THREE.BoxGeometry(1.18, 1.85, 0.05)),
    cloakMat,
  );
  cloak.position.set(0, 1.12, -0.34);
  cloak.rotation.x = 0.14;
  bodyPivot.add(cloak);

  // Sovereign Crowned Helm & Horned Crest
  const head = new THREE.Group();
  head.position.set(0, 2.34, 0.02);
  bodyPivot.add(head);

  const helm = new THREE.Mesh(
    regG(new THREE.DodecahedronGeometry(0.27, 0)),
    obsidianArmorMat,
  );
  helm.castShadow = true;
  head.add(helm);

  const visor = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.32, 0.14, 0.22)),
    royalPlateMat,
  );
  visor.position.set(0, -0.02, 0.16);
  head.add(visor);

  const eyeGeo = regG(new THREE.BoxGeometry(0.11, 0.036, 0.05));
  const leftBrow = new THREE.Mesh(eyeGeo, primaryEnergyMat);
  leftBrow.position.set(-0.095, 0.03, 0.25);
  leftBrow.rotation.z = 0.26;
  const rightBrow = new THREE.Mesh(eyeGeo, primaryEnergyMat);
  rightBrow.position.set(0.095, 0.03, 0.25);
  rightBrow.rotation.z = -0.26;
  head.add(leftBrow, rightBrow);

  // Crown Spikes & Eclipse Horns
  const hornGeo = regG(new THREE.ConeGeometry(0.06, 0.62, 6));
  for (const side of [-1, 1]) {
    const outerHorn = new THREE.Mesh(hornGeo, secondaryGoldMat);
    outerHorn.position.set(side * 0.22, 0.34, 0);
    outerHorn.rotation.z = -side * 0.52;
    outerHorn.rotation.x = -0.15;
    head.add(outerHorn);
  }
  const centerCrown = new THREE.Mesh(
    regG(new THREE.OctahedronGeometry(0.13, 0)),
    primaryEnergyMat,
  );
  centerCrown.position.set(0, 0.36, 0.06);
  head.add(centerCrown);

  // Massive Pauldrons
  const pauldronGeo = regG(new THREE.DodecahedronGeometry(0.29, 0));
  const pauldronSpikeGeo = regG(new THREE.ConeGeometry(0.065, 0.38, 5));
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(pauldronGeo, royalPlateMat);
    p.position.set(side * 0.58, 2.02, 0);
    bodyPivot.add(p);
    const sp = new THREE.Mesh(pauldronSpikeGeo, secondaryGoldMat);
    sp.position.set(side * 0.68, 2.24, 0);
    sp.rotation.z = -side * 0.45;
    bodyPivot.add(sp);
  }

  // Dual Articulated Spectral Eclipse Wings
  const wingGroupLeft = new THREE.Group();
  wingGroupLeft.position.set(-0.34, 1.92, -0.3);
  bodyPivot.add(wingGroupLeft);

  const wingGroupRight = new THREE.Group();
  wingGroupRight.position.set(0.34, 1.92, -0.3);
  bodyPivot.add(wingGroupRight);

  const wingFinGeo = regG(new THREE.BoxGeometry(1.38, 0.42, 0.04));
  const wingFeatherGeo = regG(new THREE.BoxGeometry(1.05, 0.24, 0.035));
  for (const [wg, dir] of [
    [wingGroupLeft, -1],
    [wingGroupRight, 1],
  ] as const) {
    const upper = new THREE.Mesh(wingFinGeo, wingVeilMat);
    upper.position.set(dir * 0.72, 0.28, -0.12);
    upper.rotation.z = dir * 0.32;
    upper.rotation.y = dir * -0.22;
    const mid = new THREE.Mesh(wingFeatherGeo, secondaryGoldMat);
    mid.position.set(dir * 0.62, -0.04, -0.12);
    mid.rotation.z = dir * 0.1;
    mid.rotation.y = dir * -0.2;
    const lower = new THREE.Mesh(wingFeatherGeo, wingVeilMat);
    lower.position.set(dir * 0.52, -0.34, -0.14);
    lower.rotation.z = dir * -0.16;
    lower.rotation.y = dir * -0.18;
    wg.add(upper, mid, lower);
  }

  // Twin Back Eclipse Halos & Orbiting Runes
  const backHaloGroup = new THREE.Group();
  backHaloGroup.position.set(0, 2.04, -0.44);
  bodyPivot.add(backHaloGroup);

  const outerBackHalo = new THREE.Mesh(
    regG(new THREE.TorusGeometry(1.22, 0.05, 10, 42)),
    primaryEnergyMat,
  );
  const innerBackHalo = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.84, 0.036, 8, 32)),
    secondaryGoldMat,
  );
  backHaloGroup.add(outerBackHalo, innerBackHalo);

  const runeShardGeo = regG(new THREE.OctahedronGeometry(0.12, 0));
  const runeShards: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(
      runeShardGeo,
      i % 2 === 0 ? primaryEnergyMat : secondaryGoldMat,
    );
    shard.position.set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0);
    backHaloGroup.add(shard);
    runeShards.push(shard);
  }

  // Arms & Colossal Eclipse Sovereign Greatsword
  const upperArmGeo = regG(new THREE.BoxGeometry(0.22, 0.88, 0.22));
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.58, 1.94, 0);
  const leftArmMesh = new THREE.Mesh(upperArmGeo, royalPlateMat);
  leftArmMesh.position.y = -0.38;
  leftArm.add(leftArmMesh);
  const leftGauntlet = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.25, 0.34, 0.25)),
    primaryEnergyMat,
  );
  leftGauntlet.position.y = -0.78;
  leftArm.add(leftGauntlet);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.58, 1.94, 0);
  const rightArmMesh = new THREE.Mesh(upperArmGeo, royalPlateMat);
  rightArmMesh.position.y = -0.38;
  rightArm.add(rightArmMesh);
  const rightGauntlet = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.25, 0.34, 0.25)),
    secondaryGoldMat,
  );
  rightGauntlet.position.y = -0.78;
  rightArm.add(rightGauntlet);
  bodyPivot.add(rightArm);

  // Colossal Eclipse Greatsword mounted to Right Gauntlet
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.82, 0.14);
  rightArm.add(swordGroup);

  const hilt = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 10)),
    obsidianArmorMat,
  );
  hilt.rotation.x = Math.PI / 2;
  const crossguard = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.62, 0.09, 0.12)),
    secondaryGoldMat,
  );
  crossguard.position.z = 0.26;
  const bladeCore = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.19, 0.055, 2.38)),
    obsidianArmorMat,
  );
  bladeCore.position.z = 1.48;
  bladeCore.castShadow = true;
  const bladeEdge = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.25, 0.025, 2.32)),
    primaryEnergyMat,
  );
  bladeEdge.position.z = 1.48;
  const bladeTip = new THREE.Mesh(
    regG(new THREE.ConeGeometry(0.14, 0.5, 4)),
    primaryEnergyMat,
  );
  bladeTip.rotation.x = Math.PI / 2;
  bladeTip.rotation.z = Math.PI / 4;
  bladeTip.scale.set(1.0, 1.0, 0.32);
  bladeTip.position.z = 2.86;
  swordGroup.add(hilt, crossguard, bladeCore, bladeEdge, bladeTip);

  // Heavy Greaves & Legs
  const legGeo = regG(new THREE.BoxGeometry(0.25, 0.92, 0.26));
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.24, 0.92, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, obsidianArmorMat);
  leftLegMesh.position.y = -0.46;
  leftLeg.add(leftLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.24, 0.92, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, obsidianArmorMat);
  rightLegMesh.position.y = -0.46;
  rightLeg.add(rightLegMesh);
  bodyPivot.add(rightLeg);

  // Ground Sovereign Eclipse Seals
  const groundOuterSeal = new THREE.Mesh(
    regG(new THREE.RingGeometry(1.15, 1.58, 40)),
    sealMat,
  );
  groundOuterSeal.rotation.x = -Math.PI / 2;
  groundOuterSeal.position.y = 0.055;
  root.add(groundOuterSeal);

  const groundInnerSeal = new THREE.Mesh(
    regG(new THREE.RingGeometry(0.68, 0.94, 6)),
    innerSealMat,
  );
  groundInnerSeal.rotation.x = -Math.PI / 2;
  groundInnerSeal.position.y = 0.068;
  root.add(groundInnerSeal);

  const bossLight = new THREE.PointLight(primaryGlowHex, isShadow ? 1.8 : 2.8, isShadow ? 9 : 16, 1.5);
  bossLight.position.set(0, 2.6, 0.5);
  root.add(bossLight);

  const dummyShield = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.01, 0.01, 0.01)),
    obsidianArmorMat,
  );
  dummyShield.visible = false;

  return {
    root,
    bodyPivot,
    head,
    leftBrow,
    rightBrow,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldMesh: dummyShield,
    swordGroup,
    updateExtra: (elapsed, _dt, isAggressive, powerGlow) => {
      const surge = 1 + powerGlow * 0.9;
      outerBackHalo.rotation.z = elapsed * (isAggressive ? 2.2 : 0.95) * surge;
      innerBackHalo.rotation.z = -elapsed * (isAggressive ? 2.9 : 1.45) * surge;
      groundOuterSeal.rotation.z = elapsed * (isAggressive ? 1.7 : 0.7);
      groundInnerSeal.rotation.z = -elapsed * (isAggressive ? 2.4 : 1.0);
      coreRing.rotation.z = elapsed * 2.5;
      eclipseCore.rotation.y = elapsed * 2.1;
      eclipseCore.scale.setScalar(0.95 + Math.sin(elapsed * 5.0) * 0.14 + powerGlow * 0.18);
      cloak.rotation.x = 0.14 + Math.sin(elapsed * 3.4) * 0.07;
      primaryEnergyMat.emissiveIntensity =
        2.1 + Math.sin(elapsed * 5.2) * 0.45 + powerGlow * 1.4;
      secondaryGoldMat.emissiveIntensity =
        1.85 + Math.cos(elapsed * 4.4) * 0.35 + powerGlow * 1.1;
      bossLight.intensity = (isShadow ? 1.6 : 2.4 + Math.sin(elapsed * 4.5) * 0.45) * surge;
      for (let i = 0; i < runeShards.length; i++) {
        runeShards[i].rotation.y = elapsed * 3.0 + i;
      }
    },
    updateCombatAnim: (kind, progress, elapsed, comboStep) => {
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      // Reset baseline offsets cleanly
      bodyPivot.position.set(0, 0, 0);
      bodyPivot.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
      leftArm.rotation.set(0, 0, 0);
      rightArm.rotation.set(0, 0, 0);
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);

      if (kind === 'entry') {
        // Dramatic portal emergence: rises from below, flares wings, slams greatsword
        const rise = THREE.MathUtils.smoothstep(p, 0, 0.55);
        bodyPivot.position.y = -2.2 * (1 - rise) + Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.45;
        const wingOpen = Math.sin(p * Math.PI * 0.85);
        wingGroupLeft.rotation.y = -0.35 * wingOpen;
        wingGroupRight.rotation.y = 0.35 * wingOpen;
        if (p < 0.62) {
          const raise = p / 0.62;
          rightArm.rotation.x = -2.35 * raise;
          leftArm.rotation.x = -1.35 * raise;
          bodyPivot.rotation.x = -0.18 * raise;
        } else {
          const slam = (p - 0.62) / 0.38;
          rightArm.rotation.x = THREE.MathUtils.lerp(-2.35, -0.35, slam);
          leftArm.rotation.x = THREE.MathUtils.lerp(-1.35, -0.25, slam);
          bodyPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.16, Math.sin(slam * Math.PI));
        }
        return;
      }

      if (kind === 'walk') {
        const swing = Math.sin(elapsed * 8.5) * 0.52;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.6;
        rightArm.rotation.x = swing * 0.35 - 0.2;
        bodyPivot.position.y = Math.abs(Math.cos(elapsed * 8.5)) * 0.08;
        wingGroupLeft.rotation.y = Math.sin(elapsed * 4.2) * 0.14;
        wingGroupRight.rotation.y = -Math.sin(elapsed * 4.2) * 0.14;
        return;
      }

      if (kind === 'basic') {
        const arc = Math.sin(p * Math.PI);
        if (comboStep % 2 === 0) {
          // Right-to-left diagonal cleave
          rightArm.rotation.x = THREE.MathUtils.lerp(-2.05, 0.35, p);
          rightArm.rotation.z = THREE.MathUtils.lerp(0.65, -0.55, p);
          bodyPivot.rotation.y = THREE.MathUtils.lerp(-0.42, 0.45, p);
          leftArm.rotation.x = -0.45 * arc;
        } else {
          // Reverse wide horizontal sweep
          rightArm.rotation.x = -1.15;
          rightArm.rotation.z = THREE.MathUtils.lerp(-0.75, 0.8, p);
          bodyPivot.rotation.y = THREE.MathUtils.lerp(0.45, -0.45, p);
          leftArm.rotation.x = -0.65 * arc;
        }
        wingGroupLeft.rotation.y = -0.22 * arc;
        wingGroupRight.rotation.y = 0.22 * arc;
        return;
      }

      if (kind === 'heavy') {
        if (p < 0.48) {
          const w = p / 0.48;
          rightArm.rotation.x = -2.55 * w;
          leftArm.rotation.x = -2.15 * w;
          bodyPivot.rotation.x = -0.26 * w;
          bodyPivot.position.y = 0.28 * w;
          wingGroupLeft.rotation.y = -0.42 * w;
          wingGroupRight.rotation.y = 0.42 * w;
        } else {
          const s = (p - 0.48) / 0.52;
          rightArm.rotation.x = THREE.MathUtils.lerp(-2.55, 0.45, Math.min(1, s * 1.4));
          leftArm.rotation.x = THREE.MathUtils.lerp(-2.15, -0.15, Math.min(1, s * 1.4));
          bodyPivot.rotation.x = THREE.MathUtils.lerp(-0.26, 0.28, Math.sin(s * Math.PI));
          bodyPivot.position.y = 0.28 * (1 - s);
          wingGroupLeft.rotation.y = THREE.MathUtils.lerp(-0.42, 0.1, s);
          wingGroupRight.rotation.y = THREE.MathUtils.lerp(0.42, -0.1, s);
        }
        return;
      }

      if (kind === 'skill') {
        const pulse = Math.sin(p * Math.PI);
        bodyPivot.position.y = 0.38 * pulse;
        leftArm.rotation.z = -1.35 * pulse;
        rightArm.rotation.z = 1.35 * pulse;
        rightArm.rotation.x = -0.85 * pulse;
        leftArm.rotation.x = -0.85 * pulse;
        head.rotation.x = -0.22 * pulse;
        wingGroupLeft.rotation.y = -0.55 * pulse;
        wingGroupRight.rotation.y = 0.55 * pulse;
        return;
      }

      if (kind === 'hit') {
        const recoil = Math.sin(p * Math.PI);
        bodyPivot.rotation.x = -0.24 * recoil;
        head.rotation.x = -0.28 * recoil;
        leftArm.rotation.z = -0.25 * recoil;
        rightArm.rotation.z = 0.25 * recoil;
        return;
      }

      if (kind === 'death') {
        const kneel = Math.min(1, p * 1.6);
        const collapse = THREE.MathUtils.clamp((p - 0.35) / 0.65, 0, 1);
        bodyPivot.position.y = -0.58 * kneel - 0.45 * collapse;
        bodyPivot.rotation.x = collapse * 1.28;
        head.rotation.x = 0.45 * kneel;
        leftArm.rotation.x = -0.55 * collapse;
        rightArm.rotation.x = 0.45 * collapse;
        leftLeg.rotation.x = -0.75 * kneel;
        rightLeg.rotation.x = 0.55 * kneel;
        return;
      }

      // Idle breathing hover
      bodyPivot.position.y = Math.sin(elapsed * 2.5) * 0.05;
      rightArm.rotation.x = -0.22 + Math.sin(elapsed * 2.5) * 0.06;
      leftArm.rotation.x = -0.14 - Math.sin(elapsed * 2.5) * 0.05;
      wingGroupLeft.rotation.y = Math.sin(elapsed * 2.2) * 0.1;
      wingGroupRight.rotation.y = -Math.sin(elapsed * 2.2) * 0.1;
    },
    setFlash: (amount: number) => {
      const f = THREE.MathUtils.clamp(amount, 0, 1);
      for (const entry of flashables) {
        if (f > 0.01) {
          entry.mat.emissive.setHex(0xff3366);
          entry.mat.emissiveIntensity = entry.baseIntensity + f * 2.2;
        } else {
          entry.mat.emissive.copy(entry.baseEmissive);
          entry.mat.emissiveIntensity = entry.baseIntensity;
        }
      }
    },
    setFade: (alpha: number) => {
      const a = THREE.MathUtils.clamp(alpha, 0, 1);
      for (const entry of mats) {
        entry.mat.transparent = a < 0.99 || entry.baseTransparent;
        entry.mat.opacity = entry.baseOpacity * a;
      }
      bossLight.intensity = (isShadow ? 1.8 : 2.6) * a;
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.mat.dispose();
    },
  };
}

/**
 * Citadel Guardian ("حارس القلعة"): Independent Sovereign Sentinel exclusive to the Citadel.
 * Never extractable, never appears in player shadow inventory, never summonable.
 */
export function createCitadelGuardianVisualRig(): CitadelMonsterVisualRig {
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

  const obsidianMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x090b16,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.4,
    }),
  );
  const armorPlateMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x13162b,
      roughness: 0.3,
      metalness: 0.82,
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.35,
    }),
  );
  const cyanVioletGlowMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x6366f1),
      emissiveIntensity: 2.4,
      roughness: 0.16,
      toneMapped: false,
    }),
  );
  const astralCyanMat = regM(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const veilCloakMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c0e1d,
      emissive: new THREE.Color(0x312e81),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      roughness: 0.52,
      sheen: 0.5,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0x6366f1),
    }),
  );

  // Towering Sovereign Sentinel Armor
  const torso = new THREE.Mesh(regG(new THREE.BoxGeometry(0.76, 0.98, 0.46)), armorPlateMat);
  torso.position.y = 1.44;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const guardianCore = new THREE.Mesh(
    regG(new THREE.OctahedronGeometry(0.18, 0)),
    cyanVioletGlowMat,
  );
  guardianCore.position.set(0, 1.54, 0.24);
  bodyPivot.add(guardianCore);

  const waist = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.36, 0.44, 0.32, 8)), obsidianMat);
  waist.position.y = 0.92;
  bodyPivot.add(waist);

  // Flowing Sovereign War-Cloak
  const cloak = new THREE.Mesh(regG(new THREE.BoxGeometry(0.95, 1.45, 0.05)), veilCloakMat);
  cloak.position.set(0, 1.05, -0.32);
  cloak.rotation.x = 0.14;
  bodyPivot.add(cloak);

  // Sovereign Crowned Helm
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.08, 0);
  bodyPivot.add(headGroup);

  const helm = new THREE.Mesh(regG(new THREE.DodecahedronGeometry(0.24, 0)), obsidianMat);
  headGroup.add(helm);

  const eyeGeo = regG(new THREE.BoxGeometry(0.09, 0.032, 0.04));
  const leftEye = new THREE.Mesh(eyeGeo, astralCyanMat);
  leftEye.position.set(-0.08, 0.02, 0.21);
  leftEye.rotation.z = 0.25;
  const rightEye = new THREE.Mesh(eyeGeo, astralCyanMat);
  rightEye.position.set(0.08, 0.02, 0.21);
  rightEye.rotation.z = -0.25;
  headGroup.add(leftEye, rightEye);

  // 3-Spike Royal Sovereign Crown Horns
  const hornGeo = regG(new THREE.ConeGeometry(0.05, 0.42, 6));
  for (const side of [-1, 0, 1]) {
    const spike = new THREE.Mesh(hornGeo, cyanVioletGlowMat);
    spike.position.set(side * 0.15, side === 0 ? 0.34 : 0.25, 0.02);
    spike.rotation.z = -side * 0.45;
    headGroup.add(spike);
  }

  // Massive Pauldrons
  const pauldronGeo = regG(new THREE.DodecahedronGeometry(0.24, 0));
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(pauldronGeo, obsidianMat);
    p.position.set(side * 0.48, 1.8, 0);
    bodyPivot.add(p);
  }

  // Arms & Colossal Astral Halberd-Greatsword
  const armGeo = regG(new THREE.BoxGeometry(0.18, 0.78, 0.18));
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 1.72, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, armorPlateMat);
  leftArmMesh.position.y = -0.34;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 1.72, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, armorPlateMat);
  rightArmMesh.position.y = -0.34;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  const weaponGroup = new THREE.Group();
  rightArm.add(weaponGroup);
  const halberdShaft = new THREE.Mesh(
    regG(new THREE.CylinderGeometry(0.032, 0.036, 2.55, 8)),
    obsidianMat,
  );
  halberdShaft.rotation.x = Math.PI / 2;
  halberdShaft.position.set(0, -0.62, 0.6);
  const halberdBlade = new THREE.Mesh(
    regG(new THREE.BoxGeometry(0.14, 0.06, 1.15)),
    cyanVioletGlowMat,
  );
  halberdBlade.position.set(0, -0.62, 1.65);
  weaponGroup.add(halberdShaft, halberdBlade);

  // Legs
  const legGeo = regG(new THREE.BoxGeometry(0.21, 0.86, 0.21));
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.86, 0);
  const llMesh = new THREE.Mesh(legGeo, obsidianMat);
  llMesh.position.y = -0.43;
  leftLeg.add(llMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.86, 0);
  const rlMesh = new THREE.Mesh(legGeo, obsidianMat);
  rlMesh.position.y = -0.43;
  rightLeg.add(rlMesh);
  bodyPivot.add(rightLeg);

  // Triple Rotating Sovereign Back Halos + Ground Citadel Ward Seal
  const outerBackHalo = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.98, 0.038, 8, 36)),
    cyanVioletGlowMat,
  );
  outerBackHalo.position.set(0, 1.78, -0.38);
  bodyPivot.add(outerBackHalo);

  const innerBackHalo = new THREE.Mesh(
    regG(new THREE.TorusGeometry(0.66, 0.028, 8, 28)),
    astralCyanMat,
  );
  innerBackHalo.position.set(0, 1.78, -0.38);
  bodyPivot.add(innerBackHalo);

  const floatingShards: THREE.Mesh[] = [];
  const shardGeo = regG(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, cyanVioletGlowMat);
    shard.position.set(Math.cos(a) * 0.98, 1.78 + Math.sin(a) * 0.98, -0.38);
    bodyPivot.add(shard);
    floatingShards.push(shard);
  }

  const baseWardSeal = new THREE.Mesh(
    regG(new THREE.RingGeometry(0.95, 1.48, 36)),
    astralCyanMat,
  );
  baseWardSeal.rotation.x = -Math.PI / 2;
  baseWardSeal.position.y = 0.05;
  root.add(baseWardSeal);

  const guardLight = new THREE.PointLight(0x38bdf8, 2.2, 12, 1.4);
  guardLight.position.set(0, 2.3, 0.5);
  root.add(guardLight);

  const shieldMesh = new THREE.Mesh(regG(new THREE.BoxGeometry(0.01, 0.01, 0.01)), obsidianMat);
  shieldMesh.visible = false;

  root.scale.setScalar(1.48);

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
      outerBackHalo.rotation.z = elapsed * (isAggressive ? 2.1 : 0.95);
      innerBackHalo.rotation.z = -elapsed * (isAggressive ? 2.8 : 1.35);
      baseWardSeal.rotation.z = elapsed * (isAggressive ? 1.8 : 0.75);
      cloak.rotation.x = 0.14 + Math.sin(elapsed * 3.1) * 0.07;
      cyanVioletGlowMat.emissiveIntensity =
        2.1 + Math.sin(elapsed * 5.0) * 0.45 + powerGlow * 1.4;
      guardLight.intensity = 1.9 + Math.sin(elapsed * 4.2) * 0.4 + powerGlow * 1.2;
      for (let i = 0; i < floatingShards.length; i++) {
        floatingShards[i].rotation.y = elapsed * 2.7 + i;
      }
    },
    setFade: (alpha: number) => {
      const a = THREE.MathUtils.clamp(alpha, 0, 1);
      for (const entry of mats) {
        entry.mat.transparent = a < 0.99 || entry.baseTransparent;
        entry.mat.opacity = entry.baseOpacity * a;
      }
      guardLight.intensity = 2.0 * a;
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.mat.dispose();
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
  if (archetype === 'founding-titan-40') {
    return buildFoundingTitan40BossRig();
  }
  if (archetype === 'nocturne-lord-50') {
    return buildNocturneLord50BossRig({ variant: 'boss' });
  }
  return buildCitadelBipedMonster(archetype, accentHex);
}
