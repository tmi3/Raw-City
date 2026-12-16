import * as THREE from 'three';
import { EquippedGear, MovementState } from '../types/game';
import {
  ALEPPO_HOODIE_ID,
  BASIC_HOODIE_ID,
  BASIC_SWORD_ID,
  BROOKS_SWORD_ID,
  CITADEL_GREAVES_ID,
  CITADEL_SABRE_ID,
  CITADEL_WARDEN_HOODIE_ID,
  COTTON_PANTS_ID,
  createSwordModelById,
  DAMASCUS_ROYAL_HOODIE_ID,
  DAMASCUS_SWORD_ID,
  DARKNESS_HOODIE_ID,
  DARKNESS_SWORD_ID,
  ASTRAL_TITAN_HOODIE_ID,
  ASTRAL_TITAN_SWORD_ID,
  DARKNESS_KING_HOODIE_ID,
  DARKNESS_KING_SWORD_ID,
  DIMENSION_CUTTER_HOODIE_ID,
  DIMENSION_CUTTER_SWORD_ID,
  ELEMENTAL_SWORD_ID,
  EquipmentMaterialSet,
  GOJO_OUTFIT_ID,
  GOJO_SWORD_ID,
  GUARDIAN_CROWN_ID,
  GUARDIAN_HOODIE_ID,
  GUARDIAN_HUNTER_HOODIE_ID,
  GUARDIAN_SLAYER_SWORD_ID,
  GUARDIAN_SWORD_ID,
  INDIGO_SHIRT_ID,
  INFINITY_HOODIE_ID,
  INFINITY_SWORD_ID,
  IRON_CHAIN_HOODIE_ID,
  IRON_CHAIN_SWORD_ID,
  KATANA_HOODIE_ID,
  KATANA_SWORD_ID,
  LEATHER_BOOTS_ID,
  LINEN_SHIRT_ID,
  MUZAN_TWIN_BLADES_ID,
  OBSIDIAN_PANTS_ID,
  ODO_SWORD_ID,
  OLIVE_PANTS_ID,
  PRO_HOODIE_ID,
  RAGNA_SWORD_ID,
  SASUKE_DEVELOPED_SWORD_ID,
  SASUKE_SWORD_ID,
  SHADOW_HOODIE_ID,
  SHADOW_SWORD_ID,
  SILK_TUNIC_ID,
  SWIFT_SHOES_ID,
  TOJI_CURSED_SWORD_ID,
  TOJI_HOODIE_ID,
  TOTSUKA_SWORD_ID,
  VOID_DESTROYER_SWORD_ID,
} from './items';
import { createSixEyesTexture } from './gojoModel';
import { ProceduralTextureSet } from './textures';

export interface CharacterJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
}

export type SwordSpecialAnimId =
  | 'jump-combo'
  | 'lunge'
  | 'crescent-wave'
  | 'whirlwind'
  | 'guardian-execution'
  | 'brooks-fire-combo'
  | 'seismic-lava-smash'
  | 'crimson-blood-slash'
  | 'abyssal-void-cleave'
  | 'darkness-king-combo'
  | 'odo-sovereign-slash'
  | 'void-destroyer-cataclysm'
  | 'katana-iaido-slash'
  | 'shadow-phantom-strike'
  | 'darkness-abyss-rend'
  | 'infinity-ten-slash'
  | 'iron-chain-tempest'
  | 'dimension-cutter-rift'
  | 'sasuke-amaterasu-chidori'
  | 'ragna-heaven-inversion'
  | 'toji-inverted-spear'
  | 'muzan-crimson-twin-storm'
  | 'elemental-lightning-thunder'
  | 'totsuka-sealing-slash'
  | 'gojo-limitless-slash'
  | 'citadel-sss-sovereign-slash';

export interface CharacterAnimResult {
  footstep: boolean;
  hitWindowTriggered: boolean;
  attackKind: 'normal' | 'combo' | 'special';
  comboStep: number;
  specialId: SwordSpecialAnimId | null;
  guardianStrikeIndex: 0 | 1 | 2 | 3 | 4;
  specialMultiStrikeIndex: number;
  thunderStrikeTriggered: boolean;
  swingStarted?: boolean;
  swingComboStep?: number;
}

/**
 * Generates an anatomically contoured smooth LatheGeometry along Y [0 .. -length] or [yMin .. yMax]
 * with subtle organic cloth drape folds when drapeAmp > 0.
 */
function buildSculptedLathe(
  radii: Array<[number, number]>,
  radialSegs = 22,
  scaleX = 1,
  scaleZ = 1,
  drapeAmp = 0,
  drapeSeed = 1,
): THREE.BufferGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (scaleX !== 1 || scaleZ !== 1 || drapeAmp > 0) {
    const pos = geo.attributes.position;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const spanY = Math.max(0.001, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * scaleX;
      const y = pos.getY(i);
      let z = pos.getZ(i) * scaleZ;
      if (drapeAmp > 0) {
        const ny = (y - minY) / spanY;
        const pin = Math.sin(Math.min(1, Math.max(0, ny)) * Math.PI);
        const angle = Math.atan2(z, x);
        const fold =
          Math.sin(angle * 3 + y * 22 + drapeSeed * 1.7) * 0.6 +
          Math.cos(angle * 5 - y * 16 + drapeSeed * 2.3) * 0.4;
        const r = Math.hypot(x, z);
        if (r > 0.002) {
          const offset = fold * drapeAmp * pin;
          x += (x / r) * offset;
          z += (z / r) * offset;
        }
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

export class PlayerCharacter {
  public readonly root = new THREE.Group();
  public readonly joints: CharacterJoints;
  private readonly visualRoot = new THREE.Group();
  private readonly contactShadow: THREE.Mesh;
  private readonly materialsToDispose: THREE.Material[] = [];
  private readonly geometriesToDispose: THREE.BufferGeometry[] = [];

  private readonly hoodieClothMeshes: THREE.Mesh[] = [];
  private readonly hoodieRibMeshes: THREE.Mesh[] = [];
  private readonly hoodieWaistbandMeshes: THREE.Mesh[] = [];
  private readonly rawSignatureExtras: THREE.Object3D[] = [];
  private readonly guardianExtras: THREE.Object3D[] = [];
  private readonly guardianHunterExtras: THREE.Object3D[] = [];
  private readonly proHoodieExtras: THREE.Object3D[] = [];
  private readonly defaultMaskAndHoodMeshes: THREE.Object3D[] = [];
  private readonly defaultOutfitTorsoMeshes: THREE.Object3D[] = [];
  private readonly defaultPantsAndShoeMeshes: THREE.Object3D[] = [];
  private readonly defaultCargoDetails: THREE.Object3D[] = [];
  private readonly defaultSneakerDetails: THREE.Object3D[] = [];
  private readonly defaultHeroMeshes: THREE.Object3D[] = [];
  private readonly defaultHeroPantExtras: THREE.Object3D[] = [];
  private readonly defaultHeroBootExtras: THREE.Object3D[] = [];
  private readonly gojoCosplayExtras: THREE.Object3D[] = [];
  private readonly gojoSkinMeshes: THREE.Mesh[] = [];
  private readonly pupilMeshes: THREE.Mesh[] = [];
  private readonly lowerLidMeshes: THREE.Mesh[] = [];
  private readonly playerInfinityGroup = new THREE.Group();
  private readonly playerInfinitySphere: THREE.Mesh;
  private readonly playerInfinityRing: THREE.Mesh;
  private readonly playerInfinityGroundRing: THREE.Mesh;
  private playerInfinityActive = false;
  private playerInfinityCastTimer = 0;
  private readonly playerInfinityCastDuration = 1.85;
  private neckMesh!: THREE.Mesh;
  private craniumMesh!: THREE.Mesh;
  private browRidgeMesh!: THREE.Mesh;
  private noseBridgeMesh!: THREE.Mesh;
  private rightHandGroup!: THREE.Group;
  private leftHandGroup!: THREE.Group;
  private rightHandFingers!: {
    thumb: { proximal: THREE.Group; distal: THREE.Group };
    index: { proximal: THREE.Group; distal: THREE.Group };
    middle: { proximal: THREE.Group; distal: THREE.Group };
    ring: { proximal: THREE.Group; distal: THREE.Group };
    pinky: { proximal: THREE.Group; distal: THREE.Group };
  };
  private leftHandFingers!: {
    thumb: { proximal: THREE.Group; distal: THREE.Group };
    index: { proximal: THREE.Group; distal: THREE.Group };
    middle: { proximal: THREE.Group; distal: THREE.Group };
    ring: { proximal: THREE.Group; distal: THREE.Group };
    pinky: { proximal: THREE.Group; distal: THREE.Group };
  };
  private readonly drawstringMeshes: THREE.Mesh[] = [];
  private readonly cargoStrapMeshes: Array<{ mesh: THREE.Mesh; side: 1 | -1; offset: number }> = [];
  private backpackGroup!: THREE.Group;
  private hoodRimMesh!: THREE.Mesh;
  private leftUpperLid!: THREE.Mesh;
  private rightUpperLid!: THREE.Mesh;
  private readonly auraShaderMat: THREE.ShaderMaterial;
  private readonly auraGroundMesh: THREE.Mesh;
  private readonly auraGroundMat: THREE.MeshBasicMaterial;
  private readonly auraParticles: THREE.Points;
  private readonly auraParticleMat: THREE.PointsMaterial;
  private readonly auraParticlePositions: Float32Array;
  private readonly auraParticleSeeds: Array<{
    angle: number;
    speed: number;
    radius: number;
    phase: number;
  }> = [];
  private auraActivityBoost = 1.0;
  private readonly guardianMotes: Array<{
    mesh: THREE.Mesh;
    angleOffset: number;
    heightOffset: number;
    radius: number;
  }> = [];
  private readonly hunterElectricMotes: Array<{
    mesh: THREE.Mesh;
    angleOffset: number;
    heightOffset: number;
    radius: number;
  }> = [];
  private readonly proHoodieFlameTongues: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    phase: number;
  }> = [];
  private readonly proHoodieEmberMotes: Array<{
    mesh: THREE.Mesh;
    angleOffset: number;
    heightOffset: number;
    radius: number;
  }> = [];
  private readonly guardianAuraLight: THREE.PointLight;
  private readonly crownGroup = new THREE.Group();
  private readonly swordModels: Record<string, THREE.Group> = {};
  private readonly rightHandSocket: THREE.Group;
  private readonly leftHandSocket: THREE.Group;
  private leftHandTwinBladeModel: THREE.Group | null = null;
  private readonly equipMaterials: EquipmentMaterialSet;

  private readonly faceSkinMat: THREE.MeshStandardMaterial;
  private readonly defaultHeroFaceMat: THREE.MeshStandardMaterial;
  private readonly defaultHeroEyeGlowMat: THREE.MeshBasicMaterial;
  private readonly purpleIrisTex: THREE.Texture;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly skinShadowMat: THREE.MeshStandardMaterial;
  private readonly gojoSkinMat: THREE.MeshStandardMaterial;
  private readonly gojoEyeGlowMat: THREE.MeshBasicMaterial;
  private readonly sixEyesTex: THREE.CanvasTexture;
  private readonly solidWhiteIrisTex: THREE.DataTexture;
  private readonly irisMat: THREE.MeshStandardMaterial;
  private readonly browHairMat: THREE.MeshStandardMaterial;
  private readonly maskMat: THREE.MeshStandardMaterial;
  private readonly defaultHoodieMat: THREE.MeshPhysicalMaterial;
  private readonly defaultRibMat: THREE.MeshStandardMaterial;
  private readonly plainRibMat: THREE.MeshStandardMaterial;
  private readonly rawTrimMat: THREE.MeshStandardMaterial;
  private readonly rawPanelMat: THREE.MeshStandardMaterial;
  private readonly trouserMat: THREE.MeshStandardMaterial;
  private readonly sneakerUpperMat: THREE.MeshStandardMaterial;
  private readonly sneakerOverlayMat: THREE.MeshStandardMaterial;
  private readonly sneakerMidsoleMat: THREE.MeshStandardMaterial;

  private leftEyebrow!: THREE.Mesh;
  private rightEyebrow!: THREE.Mesh;
  private defaultHeroCoatTailL!: THREE.Group;
  private defaultHeroCoatTailR!: THREE.Group;
  private defaultHeroCoatTailBack!: THREE.Group;
  private defaultHeroHipChain!: THREE.Group;
  private isDefaultHeroActive = true;

  private hoodieEquippedId: string | null = null;
  private lowPowerLights = false;
  private swordEquippedId: string | null = null;
  private lastEquippedKey: string | null = null;

  private cyclePhase = 0;
  private lastStepIndex = -1;
  private idleTime = 0;
  private landSquash = 0;
  private blinkTimer = 3.2;
  private blinkProgress = 0;
  private turnBank = 0;
  private accelLean = 0;
  private prevHorizSpeed = 0;
  private backpackBobY = 0;
  private backpackVelY = 0;

  // Combat & combo state
  private isAttacking = false;
  private attackTimer = 0;
  private attackDuration = 0.38;
  private comboStep = 0; // 1, 2, 3
  private comboResetTimer = 0;
  private bufferedAttack = false;
  private hitCheckedThisSwing = false;
  private activeSpecial: SwordSpecialAnimId | null = null;
  private infinityStrikeFired = [false, false, false, false, false, false, false, false, false, false];
  private elementalThunderStrikeFired = [false, false, false];

  // Guardian Anime Combo state machine (4 synchronized strike hit windows)
  private isGuardianComboActive = false;
  private guardianComboTimer = 0;
  private readonly guardianComboDuration = 2.38;
  private guardianStrikeFired = [false, false, false, false];
  private guardianEnergyBoost = 1.25;

  // Guardian Thunder (Ultimate Guardian Hunter Hoodie) state machine
  private isGuardianThunderActive = false;
  private guardianThunderTimer = 0;
  private readonly guardianThunderDuration = 1.12;
  private guardianThunderStrikeFired = false;
  private hunterEnergyBoost = 1.1;
  private brooksFireEnergyBoost = 1.15;
  private brooksIgniteFired = false;

  // Dodge & home interaction poses
  private isDodging = false;
  private dodgeTimer = 0;
  private readonly dodgeDuration = 0.34;
  private specialBodyPose: 'carried' | 'healing' | 'sitting' | null = null;
  private readonly heldFoodGroup = new THREE.Group();
  private readonly heldFoodMat: THREE.MeshStandardMaterial;
  private eatHandTimer = 0;
  private readonly eatHandDuration = 1.85;

  constructor(textures: ProceduralTextureSet, equipMaterials: EquipmentMaterialSet) {
    this.equipMaterials = equipMaterials;
    const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geometriesToDispose.push(g);
      return g;
    };
    const regMat = <T extends THREE.Material>(m: T): T => {
      this.materialsToDispose.push(m);
      return m;
    };

    // Make the hero taller with commanding athletic proportions (~2.10m head / ~2.22m hood peak)
    this.visualRoot.scale.set(1.07, 1.15, 1.07);
    this.root.add(this.visualRoot);

    // Realistic PBR skin, woven fabric, neoprene mask, leather & sneaker materials (smooth shaded)
    const faceSkinMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.heroFaceColor,
        roughness: 0.5,
        metalness: 0.02,
        clearcoat: 0.1,
        clearcoatRoughness: 0.55,
        sheen: 0.14,
        sheenColor: new THREE.Color(0xf4b698),
      }),
    );
    this.faceSkinMat = faceSkinMat;
    this.defaultHeroFaceMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.heroUncoveredFaceColor,
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.12,
        clearcoatRoughness: 0.52,
        sheen: 0.14,
        sheenColor: new THREE.Color(0xf4b698),
      }),
    );
    this.purpleIrisTex = textures.heroPurpleIrisMap;
    this.defaultHeroEyeGlowMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const skinMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc99a7b,
        roughness: 0.54,
        metalness: 0.02,
        clearcoat: 0.08,
        clearcoatRoughness: 0.58,
      }),
    );
    this.skinMat = skinMat;
    const skinShadowMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xa6785c,
        roughness: 0.6,
        metalness: 0.01,
      }),
    );
    this.skinShadowMat = skinShadowMat;
    this.gojoSkinMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xeacbb4,
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.1,
        clearcoatRoughness: 0.52,
      }),
    );
    this.sixEyesTex = createSixEyesTexture(192);
    this.gojoEyeGlowMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const scleraMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4efe8,
        roughness: 0.1,
        metalness: 0.02,
        clearcoat: 0.9,
        clearcoatRoughness: 0.06,
      }),
    );
    const solidWhiteIrisTex = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    solidWhiteIrisTex.colorSpace = THREE.SRGBColorSpace;
    solidWhiteIrisTex.needsUpdate = true;
    this.solidWhiteIrisTex = solidWhiteIrisTex;
    const irisMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b2618,
        map: solidWhiteIrisTex,
        emissiveMap: solidWhiteIrisTex,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 0.95,
        clearcoatRoughness: 0.04,
      }),
    );
    this.irisMat = irisMat;
    const pupilMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0a0a,
        roughness: 0.08,
      }),
    );
    const catchlightMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
      }),
    );
    const browHairMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b1511,
        roughness: 0.72,
      }),
    );
    this.browHairMat = browHairMat;
    const maskMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x161717,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.005,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.76,
        metalness: 0.04,
      }),
    );
    this.maskMat = maskMat;
    const maskSeamMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x222424,
        roughness: 0.65,
        metalness: 0.08,
      }),
    );
    const hoodInnerMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x101110,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.005,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    this.defaultHoodieMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x282a27,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.85,
        metalness: 0.02,
        sheen: 0.42,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color(0x555955),
      }),
    );
    this.defaultRibMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.rawBrocadeTrim,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.52, 0.52),
        roughness: 0.78,
        metalness: 0.08,
        envMapIntensity: 1.05,
      }),
    );
    this.plainRibMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x20221f,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.008,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.48, 0.48),
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    this.rawTrimMat = regMat(
      new THREE.MeshStandardMaterial({
        map: textures.rawBrocadeTrim,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.72,
        metalness: 0.1,
        envMapIntensity: 1.1,
      }),
    );
    this.rawPanelMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.rawBrocadePanel,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.75,
        metalness: 0.08,
        sheen: 0.35,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0x9ca39c),
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const chestEmblemMat = regMat(
      new THREE.MeshStandardMaterial({
        map: textures.rawChestEmblem,
        transparent: true,
        roughness: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const backpackBodyMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d302c,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.008,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughness: 0.75,
        metalness: 0.05,
        envMapIntensity: 1.0,
      }),
    );
    const backpackBackPanelMat = regMat(
      new THREE.MeshStandardMaterial({
        map: textures.rawBackpackBack,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.7,
        metalness: 0.08,
        envMapIntensity: 1.08,
      }),
    );
    const backpackPocketMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x353833,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.73,
        metalness: 0.06,
      }),
    );
    const strapMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b2d2a,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.006,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.68,
        metalness: 0.08,
      }),
    );
    const buckleMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x181919,
        normalMap: textures.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughness: 0.34,
        metalness: 0.65,
        envMapIntensity: 1.35,
      }),
    );
    const cordMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x171816,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.8,
        metalness: 0.03,
      }),
    );
    const agletMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c6066,
        normalMap: textures.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.25, 0.25),
        roughness: 0.24,
        metalness: 0.85,
        envMapIntensity: 1.5,
      }),
    );
    const gloveMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x171817,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.005,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.58,
        metalness: 0.1,
        envMapIntensity: 1.05,
      }),
    );
    const knucklePadMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x242626,
        normalMap: textures.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughness: 0.38,
        metalness: 0.32,
        envMapIntensity: 1.25,
      }),
    );
    this.trouserMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x232522,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.82,
        metalness: 0.03,
        sheen: 0.3,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color(0x4b4f4a),
      }),
    );
    this.sneakerUpperMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x7d817d,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.005,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.5,
        metalness: 0.05,
        envMapIntensity: 1.05,
      }),
    );
    this.sneakerOverlayMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x181a18,
        roughness: 0.42,
        metalness: 0.08,
        envMapIntensity: 1.1,
      }),
    );
    this.sneakerMidsoleMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xa4a8a4,
        roughness: 0.64,
        metalness: 0.02,
      }),
    );
    const laceMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c1d1c,
        roughness: 0.82,
      }),
    );
    const outsoleMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x141514,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );

    const makeSmoothJointSphere = (rx: number, ry: number, rz: number, mat: THREE.Material): THREE.Mesh => {
      const geo = new THREE.SphereGeometry(1, 20, 14);
      geo.scale(rx, ry, rz);
      const m = new THREE.Mesh(regGeo(geo), mat);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    // Ground-projected Contact Shadow
    const shadowGeo = regGeo(new THREE.PlaneGeometry(1.12, 1.12));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = regMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;
    this.contactShadow.scale.setScalar(1.16);
    this.root.add(this.contactShadow);

    // =========================================================================
    // ETHEREAL CHARACTER AURA (Ground Halo + GLSL Rising Wisps + Floating Motes)
    // =========================================================================
    const auraGroundGeo = regGeo(new THREE.PlaneGeometry(1.68, 1.68));
    auraGroundGeo.rotateX(-Math.PI / 2);
    this.auraGroundMat = regMat(
      new THREE.MeshBasicMaterial({
        map: textures.auraRingMap,
        color: 0x8fa6ff,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.auraGroundMesh = new THREE.Mesh(auraGroundGeo, this.auraGroundMat);
    this.auraGroundMesh.position.y = 0.034;
    this.auraGroundMesh.renderOrder = 2;
    this.root.add(this.auraGroundMesh);

    const auraShellGeo = regGeo(
      buildSculptedLathe(
        [
          [0.36, 0.08],
          [0.35, 0.45],
          [0.38, 0.92],
          [0.44, 1.38],
          [0.41, 1.68],
          [0.31, 1.92],
          [0.2, 2.08],
        ],
        28,
        1.08,
        0.96,
      ),
    );
    this.auraShaderMat = regMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 1.0 },
          uCoreColor: { value: new THREE.Color(0x6d84ff) },
          uEdgeColor: { value: new THREE.Color(0xcde0ff) },
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;

          void main() {
            vUv = uv;
            float angle = atan(position.z, position.x);
            float wave = sin(uv.y * 9.0 - uTime * 3.1 + angle * 3.0) * 0.018
                       + cos(uv.y * 5.0 - uTime * 2.2 - angle * 2.0) * 0.012;
            vec3 displaced = position + normal * wave * smoothstep(0.0, 0.35, uv.y);
            vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uIntensity;
          uniform vec3 uCoreColor;
          uniform vec3 uEdgeColor;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;

          void main() {
            float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
            float fresnel = pow(clamp(1.0 - ndotv, 0.0, 1.0), 2.15);

            float flow1 = 0.5 + 0.5 * sin(vUv.x * 18.8495 - uTime * 1.4 + vUv.y * 7.0);
            float flow2 = 0.5 + 0.5 * cos(vUv.x * 31.4159 + uTime * 2.1 - vUv.y * 12.0);
            float wisps = pow(flow1 * 0.55 + flow2 * 0.45, 1.55);

            float vFade = smoothstep(0.02, 0.24, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
            float alpha = fresnel * (0.28 + 0.72 * wisps) * vFade * 0.52 * uIntensity;
            vec3 col = mix(uCoreColor, uEdgeColor, clamp(wisps * 0.75 + fresnel * 0.35, 0.0, 1.0));
            gl_FragColor = vec4(col * alpha * 1.35, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    const auraShellMesh = new THREE.Mesh(auraShellGeo, this.auraShaderMat);
    auraShellMesh.renderOrder = 3;
    this.visualRoot.add(auraShellMesh);

    const particleCount = 34;
    this.auraParticlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      this.auraParticleSeeds.push({
        angle: (i / particleCount) * Math.PI * 2 + (i % 3) * 0.4,
        speed: 0.34 + (i % 5) * 0.07,
        radius: 0.32 + (i % 4) * 0.075,
        phase: (i / particleCount) * 1.9,
      });
    }
    const auraParticleGeo = regGeo(new THREE.BufferGeometry());
    auraParticleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.auraParticlePositions, 3),
    );
    this.auraParticleMat = regMat(
      new THREE.PointsMaterial({
        map: textures.auraParticleMap,
        color: 0xb6ccff,
        size: 0.135,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.auraParticles = new THREE.Points(auraParticleGeo, this.auraParticleMat);
    this.auraParticles.frustumCulled = false;
    this.auraParticles.renderOrder = 4;
    this.visualRoot.add(this.auraParticles);

    // =========================================================================
    // PLAYER INFINITY 3D SPATIAL BARRIER SHELL (M-Rank Reward Ability)
    // =========================================================================
    this.playerInfinityGroup.position.set(0, 1.05, 0);
    this.playerInfinityGroup.visible = false;
    this.visualRoot.add(this.playerInfinityGroup);

    const infinitySphereMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.playerInfinitySphere = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.92, 20, 14)),
      infinitySphereMat,
    );
    this.playerInfinityGroup.add(this.playerInfinitySphere);

    const infinityRingMat = regMat(
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.playerInfinityRing = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.84, 0.016, 10, 44)),
      infinityRingMat,
    );
    this.playerInfinityRing.rotation.x = Math.PI * 0.38;
    this.playerInfinityGroup.add(this.playerInfinityRing);

    const infinityGroundMat = regMat(
      new THREE.MeshBasicMaterial({
        map: textures.auraRingMap,
        color: 0x60a5fa,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.playerInfinityGroundRing = new THREE.Mesh(
      regGeo(new THREE.RingGeometry(0.76, 1.12, 36)),
      infinityGroundMat,
    );
    this.playerInfinityGroundRing.rotation.x = -Math.PI / 2;
    this.playerInfinityGroundRing.position.y = -1.0;
    this.playerInfinityGroup.add(this.playerInfinityGroundRing);

    // Gojo Cosplay Outfit shared materials (Manga black tight tee + pale-grey hakama + white spiky hair)
    const gojoShirtMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x14161b,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.008,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.72,
        metalness: 0.05,
        sheen: 0.35,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color(0x475569),
      }),
    );
    const gojoHakamaMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd0d5de,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.007,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.58, 0.58),
        roughness: 0.82,
        metalness: 0.02,
        sheen: 0.3,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color(0xf1f5f9),
      }),
    );
    const gojoSashMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x101218,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.76,
        metalness: 0.04,
      }),
    );
    const gojoShoeMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x171920,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.52,
        metalness: 0.08,
        envMapIntensity: 1.05,
      }),
    );
    const gojoHairMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf3f6fc,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughness: 0.42,
        metalness: 0.08,
        emissive: 0xdbeafe,
        emissiveIntensity: 0.14,
        envMapIntensity: 1.1,
      }),
    );

    // Default Obsidian Trench Hero shared materials (athletic compression suit + luxury coat + silver hardware)
    const heroCoatMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c0d12,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.0085,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughness: 0.58,
        metalness: 0.16,
        sheen: 0.58,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color(0x635494),
        envMapIntensity: 1.15,
        side: THREE.DoubleSide,
      }),
    );
    const heroCoatInnerMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x161722,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.68,
        metalness: 0.1,
        side: THREE.DoubleSide,
      }),
    );
    const heroSuitMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x13141b,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.0045,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.48,
        metalness: 0.18,
        envMapIntensity: 1.15,
      }),
    );
    const heroHairMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0e0f14,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughness: 0.34,
        metalness: 0.2,
        emissive: 0x0b0816,
        emissiveIntensity: 0.14,
        envMapIntensity: 1.2,
      }),
    );
    const heroLipMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xb67b6a,
        roughness: 0.48,
        metalness: 0.02,
      }),
    );
    const heroSilverMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xd1d8e4,
        normalMap: textures.metalBrushedNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughnessMap: textures.metalBrushedRoughness,
        roughness: 0.24,
        metalness: 0.94,
        emissive: 0x3b3556,
        emissiveIntensity: 0.16,
        envMapIntensity: 1.45,
      }),
    );
    const heroLeatherMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0e0f14,
        bumpMap: textures.fabricWeaveBump,
        bumpScale: 0.005,
        normalMap: textures.fabricWeaveNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.38,
        metalness: 0.18,
        clearcoat: 0.24,
        clearcoatRoughness: 0.42,
        envMapIntensity: 1.2,
      }),
    );

    const buildSilverFrameBuckle = (width: number, height: number, bar = 0.0048): THREE.Group => {
      const grp = new THREE.Group();
      const topBar = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(width, bar, bar * 1.4)),
        heroSilverMat,
      );
      topBar.position.y = height * 0.5;
      const botBar = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(width, bar, bar * 1.4)),
        heroSilverMat,
      );
      botBar.position.y = -height * 0.5;
      const leftBar = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(bar, height + bar, bar * 1.4)),
        heroSilverMat,
      );
      leftBar.position.x = -width * 0.5;
      const rightBar = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(bar, height + bar, bar * 1.4)),
        heroSilverMat,
      );
      rightBar.position.x = width * 0.5;
      const prong = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(width * 0.58, bar * 0.75, bar * 1.1)),
        heroSilverMat,
      );
      grp.add(topBar, botBar, leftBar, rightBar, prong);
      return grp;
    };

    // =========================================================================
    // HIPS / PELVIS (Contoured Baggy Cargo Pants Waist)
    // =========================================================================
    const hips = new THREE.Group();
    hips.position.set(0, 0.93, 0);
    this.visualRoot.add(hips);

    const pelvisGeo = regGeo(
      buildSculptedLathe(
        [
          [0.146, -0.09],
          [0.156, -0.04],
          [0.158, 0.02],
          [0.154, 0.075],
          [0.148, 0.095],
        ],
        24,
        1.14,
        0.82,
        0.003,
        11,
      ),
    );
    const pelvisMesh = new THREE.Mesh(pelvisGeo, this.trouserMat);
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    hips.add(pelvisMesh);
    this.defaultPantsAndShoeMeshes.push(pelvisMesh);

    // Gojo Hakama Pelvis + Black Waist Sash & Tied Ribbon Tails
    const gojoPelvisGeo = regGeo(
      buildSculptedLathe(
        [
          [0.17, -0.095],
          [0.178, -0.03],
          [0.174, 0.03],
          [0.162, 0.085],
          [0.15, 0.1],
        ],
        24,
        1.18,
        0.88,
        0.005,
        12,
      ),
    );
    const gojoPelvis = new THREE.Mesh(gojoPelvisGeo, gojoHakamaMat);
    gojoPelvis.castShadow = true;
    gojoPelvis.receiveShadow = true;
    hips.add(gojoPelvis);
    this.gojoCosplayExtras.push(gojoPelvis);

    const gojoSashRing = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.165, 0.015, 10, 26)),
      gojoSashMat,
    );
    gojoSashRing.rotation.x = Math.PI / 2;
    gojoSashRing.scale.set(1.16, 0.86, 1.0);
    gojoSashRing.position.set(0, 0.068, 0);
    hips.add(gojoSashRing);
    this.gojoCosplayExtras.push(gojoSashRing);

    const gojoSashKnot = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.026, 12, 10)),
      gojoSashMat,
    );
    gojoSashKnot.position.set(0, 0.066, 0.146);
    hips.add(gojoSashKnot);
    this.gojoCosplayExtras.push(gojoSashKnot);

    for (const sx of [-1, 1]) {
      const bowLoop = new THREE.Mesh(
        regGeo(new THREE.TorusGeometry(0.022, 0.0075, 6, 12)),
        gojoSashMat,
      );
      bowLoop.position.set(sx * 0.028, 0.072, 0.148);
      bowLoop.rotation.z = sx * 0.44;
      hips.add(bowLoop);
      this.gojoCosplayExtras.push(bowLoop);

      const ribbonGeo = regGeo(new THREE.BoxGeometry(0.028, 0.17, 0.014));
      const ribbon = new THREE.Mesh(ribbonGeo, gojoSashMat);
      ribbon.position.set(sx * 0.028, -0.02, 0.156);
      ribbon.rotation.set(-0.1, 0, sx * 0.18);
      hips.add(ribbon);
      this.gojoCosplayExtras.push(ribbon);
    }

    // Default Hero Dynamic Trench Coat Tails + Hanging Silver Hip Chain
    const heroTailSideGeo = regGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.24, -0.74),
          new THREE.Vector2(0.21, -0.52),
          new THREE.Vector2(0.185, -0.28),
          new THREE.Vector2(0.165, -0.06),
          new THREE.Vector2(0.152, 0.02),
        ],
        12,
        Math.PI * 0.24,
        Math.PI * 0.54,
      ),
    );
    {
      const pos = heroTailSideGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ripple = Math.sin(y * 15 + z * 20) * 0.009 * Math.min(1, Math.abs(y) * 1.4);
        pos.setXYZ(i, x * 1.05 + ripple, y, z * 0.9);
      }
      heroTailSideGeo.computeVertexNormals();
    }

    this.defaultHeroCoatTailL = new THREE.Group();
    this.defaultHeroCoatTailL.position.set(0.03, 0.08, -0.005);
    hips.add(this.defaultHeroCoatTailL);
    this.defaultHeroMeshes.push(this.defaultHeroCoatTailL);
    const tailMeshL = new THREE.Mesh(heroTailSideGeo, heroCoatMat);
    tailMeshL.castShadow = true;
    tailMeshL.receiveShadow = true;
    this.defaultHeroCoatTailL.add(tailMeshL);

    this.defaultHeroCoatTailR = new THREE.Group();
    this.defaultHeroCoatTailR.position.set(-0.03, 0.08, -0.005);
    this.defaultHeroCoatTailR.scale.x = -1;
    hips.add(this.defaultHeroCoatTailR);
    this.defaultHeroMeshes.push(this.defaultHeroCoatTailR);
    const tailMeshR = new THREE.Mesh(heroTailSideGeo, heroCoatMat);
    tailMeshR.castShadow = true;
    tailMeshR.receiveShadow = true;
    this.defaultHeroCoatTailR.add(tailMeshR);

    const heroTailBackGeo = regGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.265, -0.78),
          new THREE.Vector2(0.235, -0.56),
          new THREE.Vector2(0.2, -0.32),
          new THREE.Vector2(0.172, -0.08),
          new THREE.Vector2(0.156, 0.02),
        ],
        16,
        Math.PI * 0.62,
        Math.PI * 0.76,
      ),
    );
    heroTailBackGeo.scale(1.18, 1.0, 0.94);
    this.defaultHeroCoatTailBack = new THREE.Group();
    this.defaultHeroCoatTailBack.position.set(0, 0.08, -0.025);
    hips.add(this.defaultHeroCoatTailBack);
    this.defaultHeroMeshes.push(this.defaultHeroCoatTailBack);
    const tailMeshBack = new THREE.Mesh(heroTailBackGeo, heroCoatMat);
    tailMeshBack.castShadow = true;
    tailMeshBack.receiveShadow = true;
    this.defaultHeroCoatTailBack.add(tailMeshBack);

    // Metallic silver dual hip chain draped along left hip
    this.defaultHeroHipChain = new THREE.Group();
    this.defaultHeroHipChain.position.set(0.108, 0.092, 0.094);
    hips.add(this.defaultHeroHipChain);
    this.defaultHeroMeshes.push(this.defaultHeroHipChain);
    const chainCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.015, 0, 0.012),
        new THREE.Vector3(0.032, -0.085, 0.024),
        new THREE.Vector3(0.052, -0.175, -0.018),
        new THREE.Vector3(0.036, -0.075, -0.082),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.008, -0.005, 0.008),
        new THREE.Vector3(0.025, -0.115, 0.018),
        new THREE.Vector3(0.056, -0.225, -0.024),
        new THREE.Vector3(0.032, -0.095, -0.09),
      ]),
    ];
    for (const cCurve of chainCurves) {
      const chainGeo = regGeo(new THREE.TubeGeometry(cCurve, 14, 0.0038, 6, false));
      const chainMesh = new THREE.Mesh(chainGeo, heroSilverMat);
      this.defaultHeroHipChain.add(chainMesh);
      const linkPts = cCurve.getPoints(9);
      const linkGeo = regGeo(new THREE.SphereGeometry(0.0062, 7, 6));
      for (let li = 1; li < linkPts.length - 1; li++) {
        const link = new THREE.Mesh(linkGeo, heroSilverMat);
        link.position.copy(linkPts[li]);
        this.defaultHeroHipChain.add(link);
      }
    }

    // =========================================================================
    // SPINE (Lower Hoodie Drape + Ribbed Hem + Smooth Kangaroo Pocket)
    // =========================================================================
    const spine = new THREE.Group();
    spine.position.set(0, 0.08, 0);
    hips.add(spine);

    const waistGeo = regGeo(
      buildSculptedLathe(
        [
          [0.154, 0.0],
          [0.168, 0.05],
          [0.174, 0.11],
          [0.17, 0.17],
          [0.165, 0.22],
        ],
        24,
        1.15,
        0.85,
        0.005,
        21,
      ),
    );
    const hoodieWaist = new THREE.Mesh(waistGeo, this.defaultHoodieMat);
    hoodieWaist.castShadow = true;
    hoodieWaist.receiveShadow = true;
    spine.add(hoodieWaist);
    this.hoodieClothMeshes.push(hoodieWaist);
    this.defaultOutfitTorsoMeshes.push(hoodieWaist);

    // Gojo fitted black compression waist (replaces bulky hoodie waist)
    const gojoWaistGeo = regGeo(
      buildSculptedLathe(
        [
          [0.142, 0.0],
          [0.146, 0.06],
          [0.152, 0.13],
          [0.158, 0.21],
        ],
        24,
        1.12,
        0.8,
      ),
    );
    const gojoWaist = new THREE.Mesh(gojoWaistGeo, gojoShirtMat);
    gojoWaist.castShadow = true;
    gojoWaist.receiveShadow = true;
    spine.add(gojoWaist);
    this.gojoCosplayExtras.push(gojoWaist);

    // Default Hero athletic sculpted waist, 6-pack abs, open lower coat & silver-buckled belt
    const heroWaistSuitGeo = regGeo(
      buildSculptedLathe(
        [
          [0.136, 0.0],
          [0.142, 0.06],
          [0.149, 0.13],
          [0.156, 0.21],
        ],
        24,
        1.14,
        0.8,
      ),
    );
    const heroWaistSuit = new THREE.Mesh(heroWaistSuitGeo, heroSuitMat);
    heroWaistSuit.castShadow = true;
    heroWaistSuit.receiveShadow = true;
    spine.add(heroWaistSuit);
    this.defaultHeroMeshes.push(heroWaistSuit);

    // Sculpted 6-pack abdominal definition & side obliques
    const abPadGeo = regGeo(new THREE.CapsuleGeometry(0.018, 0.014, 6, 10));
    abPadGeo.scale(1.18, 0.85, 0.62);
    for (let row = 0; row < 3; row++) {
      const abY = 0.078 + row * 0.052;
      const abZ = 0.114 + row * 0.005;
      for (const sx of [-1, 1]) {
        const abPad = new THREE.Mesh(abPadGeo, heroSuitMat);
        abPad.position.set(sx * 0.032, abY, abZ);
        abPad.rotation.z = sx * -0.08;
        abPad.castShadow = true;
        spine.add(abPad);
        this.defaultHeroMeshes.push(abPad);
      }
    }
    const obliqueGeo = regGeo(new THREE.CapsuleGeometry(0.016, 0.068, 6, 10));
    obliqueGeo.scale(0.8, 1.0, 0.65);
    for (const sx of [-1, 1]) {
      const oblique = new THREE.Mesh(obliqueGeo, heroSuitMat);
      oblique.position.set(sx * 0.092, 0.125, 0.088);
      oblique.rotation.set(0.08, sx * 0.45, sx * 0.24);
      spine.add(oblique);
      this.defaultHeroMeshes.push(oblique);
    }

    // Open trench coat waist sides & rear drape
    const heroCoatWaistGeo = regGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.16, 0.0),
          new THREE.Vector2(0.166, 0.07),
          new THREE.Vector2(0.172, 0.15),
          new THREE.Vector2(0.178, 0.22),
        ],
        20,
        Math.PI * 0.21,
        Math.PI * 1.58,
      ),
    );
    heroCoatWaistGeo.scale(1.2, 1.0, 0.88);
    const heroCoatWaist = new THREE.Mesh(heroCoatWaistGeo, heroCoatMat);
    heroCoatWaist.castShadow = true;
    heroCoatWaist.receiveShadow = true;
    spine.add(heroCoatWaist);
    this.defaultHeroMeshes.push(heroCoatWaist);

    // Waist combat belt + silver frame buckle
    const heroBelt = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.154, 0.013, 10, 28)),
      heroLeatherMat,
    );
    heroBelt.rotation.x = Math.PI / 2;
    heroBelt.scale.set(1.14, 0.84, 1.25);
    heroBelt.position.set(0, 0.025, 0.002);
    spine.add(heroBelt);
    this.defaultHeroMeshes.push(heroBelt);

    const waistBuckle = buildSilverFrameBuckle(0.044, 0.032, 0.0055);
    waistBuckle.position.set(0, 0.026, 0.138);
    spine.add(waistBuckle);
    this.defaultHeroMeshes.push(waistBuckle);

    for (const sx of [-1, 1]) {
      const beltLoop = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.011, 0.038, 0.016)),
        heroLeatherMat,
      );
      beltLoop.position.set(sx * 0.068, 0.026, 0.128);
      beltLoop.rotation.y = sx * 0.3;
      spine.add(beltLoop);
      this.defaultHeroMeshes.push(beltLoop);
    }

    // Ribbed bottom waistband of hoodie
    const hemGeo = regGeo(
      buildSculptedLathe(
        [
          [0.148, -0.014],
          [0.156, 0.012],
          [0.155, 0.042],
          [0.149, 0.048],
        ],
        24,
        1.15,
        0.83,
      ),
    );
    const hoodieHem = new THREE.Mesh(hemGeo, this.plainRibMat);
    hoodieHem.position.y = 0.004;
    hoodieHem.castShadow = true;
    spine.add(hoodieHem);
    this.hoodieWaistbandMeshes.push(hoodieHem);
    this.defaultOutfitTorsoMeshes.push(hoodieHem);

    // Contoured Kangaroo front pocket
    const pocketGeo = regGeo(
      buildSculptedLathe(
        [
          [0.136, -0.068],
          [0.146, -0.03],
          [0.134, 0.025],
          [0.106, 0.068],
          [0.082, 0.074],
        ],
        20,
        1.06,
        0.32,
        0.002,
        23,
      ),
    );
    const pocketMesh = new THREE.Mesh(pocketGeo, this.defaultHoodieMat);
    pocketMesh.position.set(0, 0.112, 0.118);
    pocketMesh.castShadow = true;
    pocketMesh.receiveShadow = true;
    spine.add(pocketMesh);
    this.hoodieClothMeshes.push(pocketMesh);
    this.defaultOutfitTorsoMeshes.push(pocketMesh);

    // Ornate brocade piping along kangaroo pocket openings & contoured lower back panel
    for (const sx of [-1, 1]) {
      const pocketTrimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.09, 0.172, 0.142),
        new THREE.Vector3(sx * 0.125, 0.122, 0.145),
        new THREE.Vector3(sx * 0.14, 0.064, 0.139),
      ]);
      const pocketTrim = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(pocketTrimCurve, 10, 0.0082, 8, false)),
        this.rawTrimMat,
      );
      pocketTrim.scale.set(1, 1, 0.62);
      spine.add(pocketTrim);
      this.rawSignatureExtras.push(pocketTrim);
    }

    const lowerBackPts: Array<[number, number]> = [
      [0.172, 0.044],
      [0.179, 0.076],
      [0.181, 0.116],
      [0.178, 0.15],
    ];
    const lowerBackBrocadeGeo = regGeo(
      new THREE.LatheGeometry(
        lowerBackPts.map(([r, y]) => new THREE.Vector2(r, y)),
        20,
        Math.PI * 0.56,
        Math.PI * 0.88,
      ),
    );
    lowerBackBrocadeGeo.scale(1.15, 1, 0.855);
    const lowerBackBrocade = new THREE.Mesh(lowerBackBrocadeGeo, this.rawPanelMat);
    spine.add(lowerBackBrocade);
    this.rawSignatureExtras.push(lowerBackBrocade);

    // =========================================================================
    // CHEST (Anatomically Broad Hoodie Torso, Drawstrings, Backpack + Straps)
    // =========================================================================
    const chest = new THREE.Group();
    chest.position.set(0, 0.2, 0);
    spine.add(chest);

    const chestGeo = regGeo(
      buildSculptedLathe(
        [
          [0.164, 0.0],
          [0.175, 0.075],
          [0.192, 0.155],
          [0.204, 0.23],
          [0.186, 0.28],
          [0.128, 0.305],
        ],
        26,
        1.22,
        0.83,
        0.005,
        31,
      ),
    );
    const hoodieChest = new THREE.Mesh(chestGeo, this.defaultHoodieMat);
    hoodieChest.castShadow = true;
    hoodieChest.receiveShadow = true;
    chest.add(hoodieChest);
    this.hoodieClothMeshes.push(hoodieChest);
    this.defaultOutfitTorsoMeshes.push(hoodieChest);

    // Smooth anatomical shoulder yoke
    const shoulderBridgeGeo = regGeo(new THREE.CapsuleGeometry(0.08, 0.31, 10, 18));
    shoulderBridgeGeo.rotateZ(Math.PI / 2);
    shoulderBridgeGeo.scale(1, 0.92, 0.88);
    const hoodieShoulder = new THREE.Mesh(shoulderBridgeGeo, this.defaultHoodieMat);
    hoodieShoulder.position.set(0, 0.256, 0.0);
    hoodieShoulder.castShadow = true;
    hoodieShoulder.receiveShadow = true;
    chest.add(hoodieShoulder);
    this.hoodieClothMeshes.push(hoodieShoulder);
    this.defaultOutfitTorsoMeshes.push(hoodieShoulder);

    // Draped hoodie collar ring (where the raised hood meets the chest)
    const collarGeo = regGeo(
      buildSculptedLathe(
        [
          [0.146, -0.04],
          [0.132, 0.0],
          [0.122, 0.036],
          [0.114, 0.056],
        ],
        22,
        1.06,
        1.08,
        0.003,
        33,
      ),
    );
    const hoodieCollar = new THREE.Mesh(collarGeo, this.defaultHoodieMat);
    hoodieCollar.position.set(0, 0.286, 0.004);
    hoodieCollar.castShadow = true;
    chest.add(hoodieCollar);
    this.hoodieClothMeshes.push(hoodieCollar);
    this.defaultOutfitTorsoMeshes.push(hoodieCollar);

    // Gojo fitted black compression chest & crew collar
    const gojoChestGeo = regGeo(
      buildSculptedLathe(
        [
          [0.156, 0.0],
          [0.168, 0.08],
          [0.186, 0.16],
          [0.196, 0.23],
          [0.176, 0.278],
          [0.114, 0.298],
        ],
        26,
        1.19,
        0.8,
      ),
    );
    const gojoChest = new THREE.Mesh(gojoChestGeo, gojoShirtMat);
    gojoChest.castShadow = true;
    gojoChest.receiveShadow = true;
    chest.add(gojoChest);
    this.gojoCosplayExtras.push(gojoChest);

    const gojoShoulders = new THREE.Mesh(shoulderBridgeGeo, gojoShirtMat);
    gojoShoulders.position.set(0, 0.254, 0.0);
    gojoShoulders.scale.set(0.96, 0.88, 0.84);
    gojoShoulders.castShadow = true;
    chest.add(gojoShoulders);
    this.gojoCosplayExtras.push(gojoShoulders);

    const gojoCrewCollar = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.086, 0.013, 8, 22)),
      gojoShirtMat,
    );
    gojoCrewCollar.rotation.x = Math.PI / 2;
    gojoCrewCollar.scale.set(1.08, 0.92, 1.0);
    gojoCrewCollar.position.set(0, 0.292, 0.006);
    chest.add(gojoCrewCollar);
    this.gojoCosplayExtras.push(gojoCrewCollar);

    // Default Hero muscular compression chest + sculpted pecs + open luxury trench coat + twin chest buckles
    const heroChestSuitGeo = regGeo(
      buildSculptedLathe(
        [
          [0.152, 0.0],
          [0.165, 0.08],
          [0.184, 0.16],
          [0.194, 0.23],
          [0.172, 0.278],
          [0.108, 0.3],
        ],
        26,
        1.19,
        0.79,
      ),
    );
    const heroChestSuit = new THREE.Mesh(heroChestSuitGeo, heroSuitMat);
    heroChestSuit.castShadow = true;
    heroChestSuit.receiveShadow = true;
    chest.add(heroChestSuit);
    this.defaultHeroMeshes.push(heroChestSuit);

    const heroShoulderBridge = new THREE.Mesh(shoulderBridgeGeo, heroSuitMat);
    heroShoulderBridge.position.set(0, 0.254, 0.0);
    heroShoulderBridge.scale.set(0.97, 0.89, 0.84);
    heroShoulderBridge.castShadow = true;
    chest.add(heroShoulderBridge);
    this.defaultHeroMeshes.push(heroShoulderBridge);

    // Sculpted 3D Pectoral Muscle Plates
    const pecGeo = regGeo(new THREE.CapsuleGeometry(0.045, 0.048, 8, 14));
    pecGeo.rotateZ(Math.PI / 2);
    pecGeo.scale(1.06, 0.84, 0.52);
    for (const sx of [-1, 1]) {
      const pec = new THREE.Mesh(pecGeo, heroSuitMat);
      pec.position.set(sx * 0.068, 0.19, 0.128);
      pec.rotation.set(-0.08, sx * 0.18, sx * -0.06);
      pec.castShadow = true;
      pec.receiveShadow = true;
      chest.add(pec);
      this.defaultHeroMeshes.push(pec);
    }

    // Open trench coat upper mantle (back & sides, open chest showcase)
    const heroCoatChestGeo = regGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.178, 0.0),
          new THREE.Vector2(0.192, 0.08),
          new THREE.Vector2(0.208, 0.165),
          new THREE.Vector2(0.218, 0.235),
          new THREE.Vector2(0.196, 0.285),
          new THREE.Vector2(0.132, 0.308),
        ],
        22,
        Math.PI * 0.22,
        Math.PI * 1.56,
      ),
    );
    heroCoatChestGeo.scale(1.25, 1.0, 0.87);
    const heroCoatChest = new THREE.Mesh(heroCoatChestGeo, heroCoatMat);
    heroCoatChest.castShadow = true;
    heroCoatChest.receiveShadow = true;
    chest.add(heroCoatChest);
    this.defaultHeroMeshes.push(heroCoatChest);

    // Structured High Flared Monarch Collar (open in front, tall framed wings behind head)
    const heroHighCollarGeo = regGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.112, 0.0),
          new THREE.Vector2(0.124, 0.045),
          new THREE.Vector2(0.144, 0.095),
          new THREE.Vector2(0.162, 0.135),
        ],
        20,
        Math.PI * 0.24,
        Math.PI * 1.52,
      ),
    );
    heroHighCollarGeo.scale(1.16, 1.0, 1.02);
    const heroHighCollar = new THREE.Mesh(heroHighCollarGeo, heroCoatMat);
    heroHighCollar.position.set(0, 0.284, -0.008);
    heroHighCollar.rotation.x = -0.14;
    heroHighCollar.castShadow = true;
    chest.add(heroHighCollar);
    this.defaultHeroMeshes.push(heroHighCollar);

    const heroCollarInner = new THREE.Mesh(heroHighCollarGeo, heroCoatInnerMat);
    heroCollarInner.position.set(0, 0.282, -0.006);
    heroCollarInner.scale.setScalar(0.96);
    heroCollarInner.rotation.x = -0.14;
    chest.add(heroCollarInner);
    this.defaultHeroMeshes.push(heroCollarInner);

    // Front angled lapels, layered armored shoulder epaulets & TWO diagonal silver chest buckles
    const lapelGeo = regGeo(new THREE.CapsuleGeometry(0.034, 0.23, 8, 12));
    lapelGeo.scale(0.95, 1.0, 0.36);
    const epauletGeo = regGeo(new THREE.CapsuleGeometry(0.056, 0.09, 8, 12));
    epauletGeo.rotateZ(Math.PI / 2);
    epauletGeo.scale(1.15, 0.55, 1.28);
    const chestStrapGeo = regGeo(new THREE.BoxGeometry(0.072, 0.022, 0.012));

    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(lapelGeo, heroCoatMat);
      lapel.position.set(sx * 0.125, 0.145, 0.132);
      lapel.rotation.set(-0.08, sx * 0.34, sx * -0.18);
      lapel.castShadow = true;
      chest.add(lapel);
      this.defaultHeroMeshes.push(lapel);

      const collarWing = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.068, 0.086, 0.016)),
        heroCoatMat,
      );
      collarWing.position.set(sx * 0.118, 0.312, 0.075);
      collarWing.rotation.set(0.18, sx * 0.58, sx * -0.34);
      collarWing.castShadow = true;
      chest.add(collarWing);
      this.defaultHeroMeshes.push(collarWing);

      const epaulet = new THREE.Mesh(epauletGeo, heroCoatMat);
      epaulet.position.set(sx * 0.215, 0.275, -0.004);
      epaulet.rotation.z = sx * -0.22;
      epaulet.castShadow = true;
      chest.add(epaulet);
      this.defaultHeroMeshes.push(epaulet);

      // Diagonal chest strap + metallic silver buckle matching the reference coat
      const buckleGroup = new THREE.Group();
      buckleGroup.position.set(sx * 0.114, 0.214, 0.148);
      buckleGroup.rotation.set(-0.1, sx * 0.34, sx * 0.42);
      const strap = new THREE.Mesh(chestStrapGeo, heroLeatherMat);
      const chestBuckle = buildSilverFrameBuckle(0.036, 0.03, 0.005);
      chestBuckle.position.set(sx * -0.006, 0, 0.005);
      buckleGroup.add(strap, chestBuckle);
      chest.add(buckleGroup);
      this.defaultHeroMeshes.push(buckleGroup);
    }

    // Subtle left-chest "KIRO" graphic print + contoured upper-back ornate brocade yoke
    const chestEmblem = new THREE.Mesh(
      regGeo(new THREE.PlaneGeometry(0.096, 0.048)),
      chestEmblemMat,
    );
    chestEmblem.position.set(0.088, 0.176, 0.165);
    chestEmblem.rotation.set(-0.08, 0.25, -0.02);
    chest.add(chestEmblem);
    this.rawSignatureExtras.push(chestEmblem);

    const upperBackPts: Array<[number, number]> = [
      [0.194, 0.11],
      [0.205, 0.165],
      [0.212, 0.225],
      [0.196, 0.275],
      [0.144, 0.302],
    ];
    const upperBackBrocadeGeo = regGeo(
      new THREE.LatheGeometry(
        upperBackPts.map(([r, y]) => new THREE.Vector2(r, y)),
        22,
        Math.PI * 0.56,
        Math.PI * 0.88,
      ),
    );
    upperBackBrocadeGeo.scale(1.225, 1, 0.845);
    const upperBackBrocade = new THREE.Mesh(upperBackBrocadeGeo, this.rawPanelMat);
    chest.add(upperBackBrocade);
    this.rawSignatureExtras.push(upperBackBrocade);

    // Curved hoodie drawstrings with metal aglet tips (stored for secondary motion)
    for (const sx of [-1, 1]) {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.032, 0.286, 0.13),
        new THREE.Vector3(sx * 0.035, 0.23, 0.162),
        new THREE.Vector3(sx * 0.037, 0.17, 0.166),
        new THREE.Vector3(sx * 0.038, 0.115, 0.158),
      ]);
      const cordMesh = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(cordCurve, 12, 0.004, 8, false)),
        cordMat,
      );
      chest.add(cordMesh);
      this.drawstringMeshes.push(cordMesh);

      const aglet = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.0044, 0.0038, 0.016, 10)),
        agletMat,
      );
      aglet.position.set(sx * 0.038, 0.107, 0.156);
      aglet.rotation.x = -0.14;
      chest.add(aglet);
      this.defaultMaskAndHoodMeshes.push(cordMesh, aglet);
    }

    // =========================================================================
    // TACTICAL BACKPACK + SIGNATURE "KIRO" BROCADE BACKPLATE + STRAPS
    // =========================================================================
    const backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.115, -0.184);
    chest.add(backpackGroup);
    this.backpackGroup = backpackGroup;

    const packHullGeo = regGeo(
      buildSculptedLathe(
        [
          [0.04, -0.205],
          [0.145, -0.18],
          [0.156, -0.05],
          [0.146, 0.11],
          [0.128, 0.185],
          [0.088, 0.235],
          [0.015, 0.255],
        ],
        24,
        1.08,
        0.68,
        0.002,
        41,
      ),
    );
    const packHull = new THREE.Mesh(packHullGeo, backpackBodyMat);
    packHull.castShadow = true;
    packHull.receiveShadow = true;
    backpackGroup.add(packHull);

    // Signature curved rear KIRO + paisley brocade backplate (full unobstructed rear face)
    const rawBackplateGeo = regGeo(new THREE.PlaneGeometry(0.26, 0.37, 8, 8));
    {
      const pos = rawBackplateGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const curveZ = Math.cos((px / 0.13) * 0.92) * 0.022 + Math.cos((py / 0.185) * 0.85) * 0.016;
        pos.setZ(i, curveZ);
      }
      rawBackplateGeo.computeVertexNormals();
    }
    const rawBackplate = new THREE.Mesh(rawBackplateGeo, backpackBackPanelMat);
    rawBackplate.position.set(0, 0.015, -0.092);
    rawBackplate.rotation.y = Math.PI;
    backpackGroup.add(rawBackplate);

    // Subtle contoured bottom base bumper of backpack (kept behind backplate so bottom paisley crest stays visible)
    const rearPouchGeo = regGeo(new THREE.CapsuleGeometry(0.056, 0.048, 8, 16));
    rearPouchGeo.scale(1.38, 0.72, 0.34);
    const rearPouch = new THREE.Mesh(rearPouchGeo, backpackPocketMat);
    rearPouch.position.set(0, -0.155, -0.068);
    backpackGroup.add(rearPouch);

    // Side utility pouches on backpack
    const sidePouchGeo = regGeo(new THREE.CapsuleGeometry(0.036, 0.1, 8, 14));
    sidePouchGeo.scale(0.84, 1.0, 1.32);
    for (const sx of [-1, 1]) {
      const sp = new THREE.Mesh(sidePouchGeo, backpackPocketMat);
      sp.position.set(sx * 0.15, -0.065, -0.012);
      sp.rotation.z = sx * 0.08;
      backpackGroup.add(sp);
    }

    // Top woven carry handle
    const packHandle = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.042, 0.0085, 8, 16, Math.PI)),
      strapMat,
    );
    packHandle.position.set(0, 0.255, 0.01);
    backpackGroup.add(packHandle);

    // Padded shoulder straps wrapping seamlessly over shoulders down chest
    for (const sx of [-1, 1]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.115, 0.248, -0.14),
        new THREE.Vector3(sx * 0.126, 0.304, -0.02),
        new THREE.Vector3(sx * 0.122, 0.244, 0.136),
        new THREE.Vector3(sx * 0.112, 0.06, 0.154),
        new THREE.Vector3(sx * 0.158, -0.02, 0.04),
      ]);
      const strapTube = new THREE.TubeGeometry(strapCurve, 18, 0.019, 8, false);
      strapTube.scale(1.24, 1, 0.45);
      const strapMesh = new THREE.Mesh(regGeo(strapTube), strapMat);
      chest.add(strapMesh);
      this.defaultMaskAndHoodMeshes.push(strapMesh);
    }

    // Horizontal sternum chest strap with matte buckle
    const sternumStrap = new THREE.Mesh(
      regGeo(new THREE.CapsuleGeometry(0.012, 0.225, 6, 12)),
      strapMat,
    );
    sternumStrap.rotation.z = Math.PI / 2;
    sternumStrap.scale.set(1, 1, 0.55);
    sternumStrap.position.set(0, 0.232, 0.155);
    chest.add(sternumStrap);
    this.defaultMaskAndHoodMeshes.push(sternumStrap);

    const sternumBuckle = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.026, 0.026, 0.018)),
      buckleMat,
    );
    sternumBuckle.position.set(0, 0.232, 0.16);
    chest.add(sternumBuckle);
    this.defaultMaskAndHoodMeshes.push(sternumBuckle);

    // =========================================================================
    // LEGENDARY GUARDIAN & HUNTER HOODIE EXTRAS (Mounted cleanly with backpack)
    // =========================================================================
    const frontZipLine = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.012, 0.44, 0.014)),
      equipMaterials.guardianHoodieSilver,
    );
    frontZipLine.position.set(0, 0.205, 0.152);
    spine.add(frontZipLine);
    this.guardianExtras.push(frontZipLine);

    const hemGlowGeo = regGeo(new THREE.TorusGeometry(0.16, 0.0065, 8, 24));
    hemGlowGeo.rotateX(Math.PI / 2);
    hemGlowGeo.scale(1.15, 0.83, 1);
    const hemGlow = new THREE.Mesh(hemGlowGeo, equipMaterials.guardianHoodieCyanGlow);
    hemGlow.position.y = 0.042;
    spine.add(hemGlow);
    this.guardianExtras.push(hemGlow);

    const shoulderCyan = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.41, 0.014, 0.022)),
      equipMaterials.guardianHoodieCyanGlow,
    );
    shoulderCyan.position.set(0, 0.28, 0.005);
    chest.add(shoulderCyan);
    this.guardianExtras.push(shoulderCyan);

    const claspGeo = regGeo(new THREE.BoxGeometry(0.026, 0.016, 0.018));
    for (const sx of [-1, 1]) {
      const clasp = new THREE.Mesh(claspGeo, equipMaterials.guardianHoodieSilver);
      clasp.position.set(sx * 0.072, 0.268, 0.135);
      chest.add(clasp);
      this.guardianExtras.push(clasp);
    }

    const backSigilGroup = new THREE.Group();
    backSigilGroup.position.set(0, 0.175, -0.278);
    chest.add(backSigilGroup);
    this.guardianExtras.push(backSigilGroup);

    const sigilRing = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.064, 0.0065, 8, 20)),
      equipMaterials.guardianHoodieCyanGlow,
    );
    const sigilDiamond = new THREE.Mesh(
      regGeo(new THREE.OctahedronGeometry(0.036, 0)),
      equipMaterials.guardianHoodieCyanGlow,
    );
    sigilDiamond.scale.set(0.85, 1.35, 0.28);
    const wingGeo = regGeo(new THREE.BoxGeometry(0.072, 0.012, 0.012));
    const wingL = new THREE.Mesh(wingGeo, equipMaterials.guardianHoodieSilver);
    wingL.position.set(-0.068, 0.018, 0);
    wingL.rotation.z = 0.42;
    const wingR = new THREE.Mesh(wingGeo, equipMaterials.guardianHoodieSilver);
    wingR.position.set(0.068, 0.018, 0);
    wingR.rotation.z = -0.42;
    backSigilGroup.add(sigilRing, sigilDiamond, wingL, wingR);

    const moteGeo = regGeo(new THREE.OctahedronGeometry(0.022, 0));
    for (let i = 0; i < 6; i++) {
      const mote = new THREE.Mesh(moteGeo, equipMaterials.guardianHoodieCyanGlow);
      this.visualRoot.add(mote);
      this.guardianExtras.push(mote);
      this.guardianMotes.push({
        mesh: mote,
        angleOffset: (i / 6) * Math.PI * 2,
        heightOffset: 0.92 + (i % 3) * 0.24,
        radius: 0.36 + (i % 2) * 0.08,
      });
    }

    this.guardianAuraLight = new THREE.PointLight(0x28dcff, 0.0, 5.5, 2.0);
    this.guardianAuraLight.position.set(0, 1.25, 0);
    this.guardianAuraLight.userData.lightPriorityBoost = 50;
    this.visualRoot.add(this.guardianAuraLight);

    const hunterZip = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.012, 0.44, 0.014)),
      equipMaterials.guardianHoodieSilver,
    );
    hunterZip.position.set(0, 0.205, 0.152);
    spine.add(hunterZip);
    this.guardianHunterExtras.push(hunterZip);

    const hunterHemBlueGeo = regGeo(new THREE.TorusGeometry(0.16, 0.006, 8, 24));
    hunterHemBlueGeo.rotateX(Math.PI / 2);
    hunterHemBlueGeo.scale(1.15, 0.83, 1);
    const hunterHemBlue = new THREE.Mesh(hunterHemBlueGeo, equipMaterials.guardianHunterBlueTrim);
    hunterHemBlue.position.y = 0.042;
    spine.add(hunterHemBlue);
    this.guardianHunterExtras.push(hunterHemBlue);

    const hunterShoulderBlue = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.41, 0.014, 0.022)),
      equipMaterials.guardianHunterBlueTrim,
    );
    hunterShoulderBlue.position.set(0, 0.28, 0.004);
    chest.add(hunterShoulderBlue);
    this.guardianHunterExtras.push(hunterShoulderBlue);

    const hunterChestLineGeo = regGeo(new THREE.BoxGeometry(0.011, 0.15, 0.012));
    for (const sx of [-1, 1]) {
      const hunterClasp = new THREE.Mesh(claspGeo, equipMaterials.guardianHoodieSilver);
      hunterClasp.position.set(sx * 0.072, 0.268, 0.135);
      chest.add(hunterClasp);
      this.guardianHunterExtras.push(hunterClasp);

      const chestLine = new THREE.Mesh(hunterChestLineGeo, equipMaterials.guardianHunterBlueTrim);
      chestLine.position.set(sx * 0.056, 0.175, 0.155);
      chestLine.rotation.z = sx * 0.44;
      chest.add(chestLine);
      this.guardianHunterExtras.push(chestLine);
    }

    const hunterBackCrestGroup = new THREE.Group();
    hunterBackCrestGroup.position.set(0, 0.175, -0.278);
    chest.add(hunterBackCrestGroup);
    this.guardianHunterExtras.push(hunterBackCrestGroup);

    const hunterCrestRing = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.062, 0.0065, 8, 20)),
      equipMaterials.guardianHunterBlueTrim,
    );
    const hunterCrestDiamond = new THREE.Mesh(
      regGeo(new THREE.OctahedronGeometry(0.035, 0)),
      equipMaterials.guardianHunterBlueTrim,
    );
    hunterCrestDiamond.scale.set(0.85, 1.35, 0.28);
    const hunterWingGeo = regGeo(new THREE.BoxGeometry(0.07, 0.011, 0.011));
    const hunterWingL = new THREE.Mesh(hunterWingGeo, equipMaterials.guardianHoodieSilver);
    hunterWingL.position.set(-0.066, 0.018, 0);
    hunterWingL.rotation.z = 0.42;
    const hunterWingR = new THREE.Mesh(hunterWingGeo, equipMaterials.guardianHoodieSilver);
    hunterWingR.position.set(0.066, 0.018, 0);
    hunterWingR.rotation.z = -0.42;
    hunterBackCrestGroup.add(hunterCrestRing, hunterCrestDiamond, hunterWingL, hunterWingR);

    const electricMoteGeo = regGeo(new THREE.OctahedronGeometry(0.018, 0));
    electricMoteGeo.scale(0.65, 1.5, 0.65);
    for (let i = 0; i < 6; i++) {
      const eMote = new THREE.Mesh(electricMoteGeo, equipMaterials.guardianHunterBlueTrim);
      this.visualRoot.add(eMote);
      this.guardianHunterExtras.push(eMote);
      this.hunterElectricMotes.push({
        mesh: eMote,
        angleOffset: (i / 6) * Math.PI * 2,
        heightOffset: 0.88 + (i % 3) * 0.26,
        radius: 0.35 + (i % 2) * 0.09,
      });
    }

    // PRO HOODIE crimson-gold trim, flame crest & rising fiery aura motes
    const proZip = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.013, 0.44, 0.015)),
      equipMaterials.proHoodieGoldTrim,
    );
    proZip.position.set(0, 0.205, 0.152);
    spine.add(proZip);
    this.proHoodieExtras.push(proZip);

    const proHemFlameGeo = regGeo(new THREE.TorusGeometry(0.16, 0.0068, 8, 24));
    proHemFlameGeo.rotateX(Math.PI / 2);
    proHemFlameGeo.scale(1.15, 0.83, 1);
    const proHemFlame = new THREE.Mesh(proHemFlameGeo, equipMaterials.proHoodieFlameTrim);
    proHemFlame.position.y = 0.042;
    spine.add(proHemFlame);
    this.proHoodieExtras.push(proHemFlame);

    const proShoulderBar = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.42, 0.015, 0.024)),
      equipMaterials.proHoodieFlameTrim,
    );
    proShoulderBar.position.set(0, 0.28, 0.005);
    chest.add(proShoulderBar);
    this.proHoodieExtras.push(proShoulderBar);

    for (const sx of [-1, 1]) {
      const proClasp = new THREE.Mesh(claspGeo, equipMaterials.proHoodieGoldTrim);
      proClasp.position.set(sx * 0.072, 0.268, 0.135);
      chest.add(proClasp);
      this.proHoodieExtras.push(proClasp);

      const proChestChevron = new THREE.Mesh(hunterChestLineGeo, equipMaterials.proHoodieFlameTrim);
      proChestChevron.position.set(sx * 0.058, 0.175, 0.155);
      proChestChevron.rotation.z = sx * 0.44;
      chest.add(proChestChevron);
      this.proHoodieExtras.push(proChestChevron);
    }

    const proBackCrest = new THREE.Group();
    proBackCrest.position.set(0, 0.175, -0.278);
    chest.add(proBackCrest);
    this.proHoodieExtras.push(proBackCrest);

    const proCrestRing = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(0.066, 0.007, 8, 20)),
      equipMaterials.proHoodieFlameTrim,
    );
    const proCrestDiamond = new THREE.Mesh(
      regGeo(new THREE.OctahedronGeometry(0.038, 0)),
      equipMaterials.proHoodieGoldTrim,
    );
    proCrestDiamond.scale.set(0.85, 1.35, 0.28);
    const proWingL = new THREE.Mesh(hunterWingGeo, equipMaterials.proHoodieFlameTrim);
    proWingL.position.set(-0.072, 0.02, 0);
    proWingL.rotation.z = 0.46;
    const proWingR = new THREE.Mesh(hunterWingGeo, equipMaterials.proHoodieFlameTrim);
    proWingR.position.set(0.072, 0.02, 0);
    proWingR.rotation.z = -0.46;
    proBackCrest.add(proCrestRing, proCrestDiamond, proWingL, proWingR);

    const flameTongueGeo = regGeo(new THREE.ConeGeometry(0.024, 0.14, 5));
    for (let i = 0; i < 6; i++) {
      const tongue = new THREE.Mesh(flameTongueGeo, equipMaterials.brooksFlameOuter);
      const a = (i / 6) * Math.PI * 2;
      const r = 0.28;
      const baseY = 0.92 + (i % 2) * 0.22;
      tongue.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
      this.visualRoot.add(tongue);
      this.proHoodieExtras.push(tongue);
      this.proHoodieFlameTongues.push({
        mesh: tongue,
        baseY,
        phase: i * 1.05,
      });
    }

    const proEmberGeo = regGeo(new THREE.OctahedronGeometry(0.017, 0));
    for (let i = 0; i < 6; i++) {
      const pMote = new THREE.Mesh(proEmberGeo, equipMaterials.proHoodieFlameTrim);
      this.visualRoot.add(pMote);
      this.proHoodieExtras.push(pMote);
      this.proHoodieEmberMotes.push({
        mesh: pMote,
        angleOffset: (i / 6) * Math.PI * 2,
        heightOffset: 0.78 + (i % 3) * 0.28,
        radius: 0.34 + (i % 2) * 0.08,
      });
    }

    // =========================================================================
    // NECK, REALISTIC FACE, 3D EYES, NEOPRENE MASK & SMOOTH DRAPED HOOD UP
    // =========================================================================
    const neck = new THREE.Group();
    neck.position.set(0, 0.29, 0.005);
    chest.add(neck);

    const neckGeo = regGeo(
      buildSculptedLathe(
        [
          [0.062, 0.0],
          [0.056, 0.04],
          [0.051, 0.08],
          [0.05, 0.105],
        ],
        20,
        1.0,
        1.04,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, maskMat);
    this.neckMesh = neckMesh;
    neck.add(neckMesh);

    // Fitted ribbed athletic compression turtleneck collar over lower neck
    const heroTurtleneckGeo = regGeo(
      buildSculptedLathe(
        [
          [0.068, -0.01],
          [0.063, 0.02],
          [0.059, 0.048],
          [0.057, 0.058],
        ],
        20,
        1.05,
        1.06,
      ),
    );
    const heroTurtleneck = new THREE.Mesh(heroTurtleneckGeo, heroSuitMat);
    heroTurtleneck.castShadow = true;
    neck.add(heroTurtleneck);
    this.defaultHeroMeshes.push(heroTurtleneck);

    const head = new THREE.Group();
    head.position.set(0, 0.098, 0.01);
    head.scale.set(1, 0.93, 1);
    neck.add(head);

    // Anatomically sculpted human cranium + upper cheekbones (textured warm skin)
    const craniumGeo = regGeo(new THREE.SphereGeometry(0.098, 26, 20));
    craniumGeo.scale(0.84, 1.03, 0.96);
    const cranium = new THREE.Mesh(craniumGeo, faceSkinMat);
    cranium.position.set(0, 0.106, 0.005);
    cranium.castShadow = true;
    this.craniumMesh = cranium;
    head.add(cranium);

    // Subtle anatomical brow ridge & cheekbone contour
    const browRidgeGeo = regGeo(new THREE.CapsuleGeometry(0.013, 0.068, 6, 12));
    browRidgeGeo.rotateZ(Math.PI / 2);
    browRidgeGeo.scale(1.0, 0.72, 0.85);
    const browRidge = new THREE.Mesh(browRidgeGeo, skinShadowMat);
    browRidge.position.set(0, 0.132, 0.078);
    this.browRidgeMesh = browRidge;
    head.add(browRidge);

    // Sculpted nose bridge peeking cleanly above the mask
    const noseGeo = regGeo(new THREE.CapsuleGeometry(0.009, 0.028, 6, 10));
    const noseBridge = new THREE.Mesh(noseGeo, faceSkinMat);
    noseBridge.position.set(0, 0.105, 0.089);
    noseBridge.rotation.x = -0.26;
    this.noseBridgeMesh = noseBridge;
    head.add(noseBridge);

    // Realistic 3D Eyes (eyeball sclera, iris, pupil, specular catchlight, eyelids + Gojo Six Eyes glow)
    const eyeballGeo = regGeo(new THREE.SphereGeometry(0.0115, 16, 12));
    const irisGeo = regGeo(new THREE.CircleGeometry(0.0072, 20));
    const pupilGeo = regGeo(new THREE.CircleGeometry(0.0031, 14));
    const catchGeo = regGeo(new THREE.CircleGeometry(0.0014, 10));
    const eyeGlowGeo = regGeo(new THREE.CircleGeometry(0.0135, 18));
    const gojoLashGeo = regGeo(new THREE.BoxGeometry(0.024, 0.0032, 0.004));
    const lidGeo = regGeo(
      new THREE.SphereGeometry(0.0124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
    );
    const lowerLidGeo = regGeo(
      new THREE.SphereGeometry(0.0121, 14, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.34),
    );

    for (const sx of [-1, 1]) {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(sx * 0.027, 0.115, 0.083);
      eyeSocket.rotation.y = sx * 0.16;
      head.add(eyeSocket);

      const sclera = new THREE.Mesh(eyeballGeo, scleraMat);
      sclera.scale.set(1.08, 0.88, 0.82);
      eyeSocket.add(sclera);

      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 0, 0.0096);
      eyeSocket.add(iris);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, 0.0099);
      eyeSocket.add(pupil);
      this.pupilMeshes.push(pupil);

      const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
      catchlight.position.set(0.0022, 0.0022, 0.0102);
      eyeSocket.add(catchlight);

      const gojoEyeGlow = new THREE.Mesh(eyeGlowGeo, this.gojoEyeGlowMat);
      gojoEyeGlow.position.set(0, 0, 0.0105);
      eyeSocket.add(gojoEyeGlow);
      this.gojoCosplayExtras.push(gojoEyeGlow);

      const heroEyeGlow = new THREE.Mesh(eyeGlowGeo, this.defaultHeroEyeGlowMat);
      heroEyeGlow.position.set(0, 0, 0.0104);
      eyeSocket.add(heroEyeGlow);
      this.defaultHeroMeshes.push(heroEyeGlow);

      const gojoLash = new THREE.Mesh(gojoLashGeo, gojoSashMat);
      gojoLash.position.set(0, 0.0082, 0.0101);
      gojoLash.rotation.z = sx * -0.06;
      eyeSocket.add(gojoLash);
      this.gojoCosplayExtras.push(gojoLash);

      const heroLash = new THREE.Mesh(gojoLashGeo, heroHairMat);
      heroLash.position.set(0, 0.008, 0.0101);
      heroLash.rotation.z = sx * -0.07;
      eyeSocket.add(heroLash);
      this.defaultHeroMeshes.push(heroLash);

      const upperLid = new THREE.Mesh(lidGeo, skinShadowMat);
      upperLid.rotation.x = -0.22;
      eyeSocket.add(upperLid);
      if (sx === 1) this.leftUpperLid = upperLid;
      else this.rightUpperLid = upperLid;

      const lowerLid = new THREE.Mesh(lowerLidGeo, skinMat);
      eyeSocket.add(lowerLid);
      this.lowerLidMeshes.push(lowerLid);
    }

    // Tapered realistic eyebrows (animated cleanly in updateAnimation)
    const browGeo = regGeo(new THREE.CapsuleGeometry(0.0034, 0.024, 5, 10));
    browGeo.rotateZ(Math.PI / 2);
    browGeo.scale(1.0, 0.72, 0.9);
    this.leftEyebrow = new THREE.Mesh(browGeo, browHairMat);
    this.leftEyebrow.position.set(0.028, 0.133, 0.092);
    this.leftEyebrow.rotation.set(0.06, 0.15, 0.05);
    this.rightEyebrow = new THREE.Mesh(browGeo, browHairMat);
    this.rightEyebrow.position.set(-0.028, 0.133, 0.092);
    this.rightEyebrow.rotation.set(0.06, -0.15, -0.05);
    head.add(this.leftEyebrow, this.rightEyebrow);

    // Form-fitted Matte Black Tactical Face Mask (nose bridge down to chin/jawline)
    const maskUpperGeo = regGeo(
      buildSculptedLathe(
        [
          [0.064, -0.04],
          [0.072, -0.018],
          [0.078, 0.012],
          [0.082, 0.036],
          [0.064, 0.048],
        ],
        22,
        0.92,
        1.08,
      ),
    );
    const maskUpper = new THREE.Mesh(maskUpperGeo, maskMat);
    maskUpper.position.set(0, 0.063, 0.016);
    maskUpper.rotation.x = 0.14;
    maskUpper.castShadow = true;
    head.add(maskUpper);
    this.defaultMaskAndHoodMeshes.push(maskUpper);

    const maskNoseConeGeo = regGeo(new THREE.CapsuleGeometry(0.022, 0.048, 8, 14));
    maskNoseConeGeo.scale(1.22, 1.0, 0.88);
    const maskNoseBridge = new THREE.Mesh(maskNoseConeGeo, maskMat);
    maskNoseBridge.position.set(0, 0.068, 0.072);
    maskNoseBridge.rotation.x = Math.PI * 0.36;
    head.add(maskNoseBridge);
    this.defaultMaskAndHoodMeshes.push(maskNoseBridge);

    // Subtle stitched center seam on the mask
    const maskSeam = new THREE.Mesh(
      regGeo(new THREE.CapsuleGeometry(0.0022, 0.062, 4, 8)),
      maskSeamMat,
    );
    maskSeam.position.set(0, 0.068, 0.098);
    maskSeam.rotation.x = 0.25;
    head.add(maskSeam);
    this.defaultMaskAndHoodMeshes.push(maskSeam);

    // Smoothly Draped Pointed Tactical Hood UP
    const hoodShellGeo = regGeo(
      new THREE.SphereGeometry(
        0.138,
        24,
        18,
        Math.PI * 0.68,
        Math.PI * 1.64,
        0,
        Math.PI * 0.82,
      ),
    );
    hoodShellGeo.scale(0.98, 1.18, 1.16);
    const hoodShell = new THREE.Mesh(hoodShellGeo, this.defaultHoodieMat);
    hoodShell.position.set(0, 0.122, -0.008);
    hoodShell.rotation.x = 0.08;
    hoodShell.castShadow = true;
    hoodShell.receiveShadow = true;
    head.add(hoodShell);
    this.hoodieClothMeshes.push(hoodShell);
    this.defaultMaskAndHoodMeshes.push(hoodShell);

    // Smooth pointed top fold of the raised hood (Lathe with organic folds)
    const hoodPeakGeo = regGeo(
      buildSculptedLathe(
        [
          [0.118, -0.075],
          [0.098, -0.02],
          [0.066, 0.03],
          [0.028, 0.068],
          [0.005, 0.082],
        ],
        22,
        0.86,
        1.18,
        0.003,
        56,
      ),
    );
    const hoodPeak = new THREE.Mesh(hoodPeakGeo, this.defaultHoodieMat);
    hoodPeak.position.set(0, 0.228, -0.024);
    hoodPeak.rotation.x = -0.32;
    hoodPeak.castShadow = true;
    head.add(hoodPeak);
    this.hoodieClothMeshes.push(hoodPeak);
    this.defaultMaskAndHoodMeshes.push(hoodPeak);

    // Smooth draped front hood rim with ornate silver-grey brocade border (flattened band profile)
    const hoodRimGeo = regGeo(new THREE.TorusGeometry(0.114, 0.021, 12, 32, Math.PI * 1.44));
    hoodRimGeo.rotateZ(-Math.PI * 0.22);
    hoodRimGeo.scale(0.92, 1.18, 0.62);
    const hoodRim = new THREE.Mesh(hoodRimGeo, this.rawTrimMat);
    hoodRim.position.set(0, 0.118, 0.073);
    hoodRim.rotation.x = -0.22;
    hoodRim.castShadow = true;
    head.add(hoodRim);
    this.hoodRimMesh = hoodRim;
    this.defaultMaskAndHoodMeshes.push(hoodRim);

    // Deep inner hood lining
    const hoodInnerGeo = regGeo(
      new THREE.SphereGeometry(
        0.125,
        20,
        14,
        Math.PI * 0.72,
        Math.PI * 1.56,
        0,
        Math.PI * 0.78,
      ),
    );
    hoodInnerGeo.scale(0.94, 1.14, 1.1);
    const hoodInner = new THREE.Mesh(hoodInnerGeo, hoodInnerMat);
    hoodInner.position.set(0, 0.12, -0.006);
    hoodInner.rotation.x = 0.08;
    head.add(hoodInner);
    this.defaultMaskAndHoodMeshes.push(hoodInner);

    // Lower hood drape covering back of neck smoothly
    const hoodBackNeckGeo = regGeo(
      buildSculptedLathe(
        [
          [0.138, -0.06],
          [0.128, 0.0],
          [0.114, 0.055],
        ],
        20,
        0.98,
        1.06,
        0.004,
        59,
      ),
    );
    const hoodBackNeck = new THREE.Mesh(hoodBackNeckGeo, this.defaultHoodieMat);
    hoodBackNeck.position.set(0, 0.032, -0.024);
    hoodBackNeck.castShadow = true;
    head.add(hoodBackNeck);
    this.hoodieClothMeshes.push(hoodBackNeck);
    this.defaultMaskAndHoodMeshes.push(hoodBackNeck);

    // Gojo Unmasked Face Chin/Jawline + Spiky White Hair Crown & Airy Forehead Bangs
    const gojoJawGeo = regGeo(new THREE.SphereGeometry(0.072, 18, 14));
    gojoJawGeo.scale(0.88, 0.92, 0.96);
    const gojoJaw = new THREE.Mesh(gojoJawGeo, this.gojoSkinMat);
    gojoJaw.position.set(0, 0.052, 0.022);
    head.add(gojoJaw);
    this.gojoCosplayExtras.push(gojoJaw);

    const gojoSmirkGeo = regGeo(new THREE.TorusGeometry(0.015, 0.0018, 6, 12, Math.PI * 0.65));
    gojoSmirkGeo.rotateX(Math.PI * 0.12);
    gojoSmirkGeo.rotateZ(Math.PI * 1.17);
    const gojoSmirk = new THREE.Mesh(gojoSmirkGeo, gojoSashMat);
    gojoSmirk.position.set(0, 0.058, 0.086);
    head.add(gojoSmirk);
    this.gojoCosplayExtras.push(gojoSmirk);

    const gojoHairBase = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.104, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      gojoHairMat,
    );
    gojoHairBase.position.set(0, 0.132, -0.004);
    gojoHairBase.scale.set(0.95, 0.96, 1.03);
    gojoHairBase.castShadow = true;
    head.add(gojoHairBase);
    this.gojoCosplayExtras.push(gojoHairBase);

    const hairSpikeGeo = regGeo(new THREE.ConeGeometry(0.028, 0.108, 7));
    const gojoCrownSpikes: Array<[number, number, number, number, number, number]> = [
      [0, 0.228, 0.01, 0.15, 0, 0],
      [-0.048, 0.214, 0.012, 0.18, 0, 0.48],
      [0.048, 0.214, 0.012, 0.18, 0, -0.48],
      [-0.084, 0.182, -0.008, 0.06, 0, 0.92],
      [0.084, 0.182, -0.008, 0.06, 0, -0.92],
      [-0.056, 0.188, -0.072, -0.78, 0, 0.56],
      [0.056, 0.188, -0.072, -0.78, 0, -0.56],
      [0, 0.194, -0.088, -0.92, 0, 0],
      [0, 0.132, -0.098, -1.28, 0, 0],
    ];
    for (const [px, py, pz, rx, ry, rz] of gojoCrownSpikes) {
      const sp = new THREE.Mesh(hairSpikeGeo, gojoHairMat);
      sp.position.set(px, py, pz);
      sp.rotation.set(rx, ry, rz);
      sp.castShadow = true;
      head.add(sp);
      this.gojoCosplayExtras.push(sp);
    }

    const hairBangGeo = regGeo(new THREE.ConeGeometry(0.017, 0.082, 6));
    const gojoBangs: Array<[number, number, number, number, number]> = [
      [0, 0.168, 0.086, 2.74, 0.04],
      [-0.029, 0.165, 0.083, 2.72, 0.22],
      [0.029, 0.165, 0.083, 2.72, -0.22],
      [-0.056, 0.152, 0.068, 2.66, 0.42],
      [0.056, 0.152, 0.068, 2.66, -0.42],
    ];
    for (const [px, py, pz, rx, rz] of gojoBangs) {
      const bg = new THREE.Mesh(hairBangGeo, gojoHairMat);
      bg.position.set(px, py, pz);
      bg.rotation.set(rx, 0, rz);
      head.add(bg);
      this.gojoCosplayExtras.push(bg);
    }

    // Default Hero Completely Uncovered Detailed Face (Jawline, Chin, Nose Wings, Sculpted Lips, Ears) + Thick Spiky Black Hair
    const heroJawGeo = regGeo(new THREE.SphereGeometry(0.068, 20, 14));
    heroJawGeo.scale(0.89, 0.94, 0.94);
    const heroJaw = new THREE.Mesh(heroJawGeo, this.defaultHeroFaceMat);
    heroJaw.position.set(0, 0.056, 0.022);
    heroJaw.castShadow = true;
    head.add(heroJaw);
    this.defaultHeroMeshes.push(heroJaw);

    const heroChinGeo = regGeo(new THREE.CapsuleGeometry(0.021, 0.024, 6, 10));
    heroChinGeo.scale(1.16, 0.72, 0.88);
    const heroChin = new THREE.Mesh(heroChinGeo, this.defaultHeroFaceMat);
    heroChin.position.set(0, 0.028, 0.062);
    heroChin.rotation.x = 0.25;
    head.add(heroChin);
    this.defaultHeroMeshes.push(heroChin);

    const heroNoseTip = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.0105, 12, 10)),
      this.defaultHeroFaceMat,
    );
    heroNoseTip.scale.set(0.9, 0.86, 1.06);
    heroNoseTip.position.set(0, 0.088, 0.097);
    head.add(heroNoseTip);
    this.defaultHeroMeshes.push(heroNoseTip);

    const nostrilGeo = regGeo(new THREE.SphereGeometry(0.0066, 8, 8));
    const earGeo = regGeo(new THREE.CapsuleGeometry(0.011, 0.022, 6, 10));
    earGeo.scale(0.46, 1.0, 0.72);
    for (const sx of [-1, 1]) {
      const nostril = new THREE.Mesh(nostrilGeo, this.defaultHeroFaceMat);
      nostril.position.set(sx * 0.0088, 0.085, 0.091);
      head.add(nostril);
      this.defaultHeroMeshes.push(nostril);

      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(sx * 0.083, 0.098, -0.002);
      ear.rotation.z = sx * -0.14;
      ear.rotation.y = sx * -0.22;
      head.add(ear);
      this.defaultHeroMeshes.push(ear);
    }

    const upperLipGeo = regGeo(new THREE.CapsuleGeometry(0.0038, 0.022, 5, 8));
    upperLipGeo.rotateZ(Math.PI / 2);
    upperLipGeo.scale(1.0, 0.7, 0.74);
    const upperLip = new THREE.Mesh(upperLipGeo, heroLipMat);
    upperLip.position.set(0, 0.056, 0.084);
    head.add(upperLip);
    this.defaultHeroMeshes.push(upperLip);

    const lowerLipGeo = regGeo(new THREE.CapsuleGeometry(0.0044, 0.016, 5, 8));
    lowerLipGeo.rotateZ(Math.PI / 2);
    lowerLipGeo.scale(1.0, 0.76, 0.78);
    const lowerLip = new THREE.Mesh(lowerLipGeo, heroLipMat);
    lowerLip.position.set(0, 0.049, 0.083);
    head.add(lowerLip);
    this.defaultHeroMeshes.push(lowerLip);

    const mouthCrease = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.024, 0.0018, 0.003)),
      heroHairMat,
    );
    mouthCrease.position.set(0, 0.0525, 0.085);
    head.add(mouthCrease);
    this.defaultHeroMeshes.push(mouthCrease);

    // Thick Spiky Black Hair Cap + Crown Spikes + Temple Locks + Forehead Bangs
    const heroHairCap = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.104, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64)),
      heroHairMat,
    );
    heroHairCap.position.set(0, 0.135, -0.006);
    heroHairCap.scale.set(0.95, 0.96, 1.04);
    heroHairCap.castShadow = true;
    head.add(heroHairCap);
    this.defaultHeroMeshes.push(heroHairCap);

    const heroMainSpikeGeo = regGeo(new THREE.ConeGeometry(0.029, 0.116, 7));
    const heroSubSpikeGeo = regGeo(new THREE.ConeGeometry(0.021, 0.088, 6));
    const heroCrownSpikes: Array<[number, number, number, number, number, number, boolean]> = [
      [0, 0.236, 0.008, 0.16, 0, 0.04, true],
      [-0.036, 0.228, 0.016, 0.22, 0, 0.36, true],
      [0.036, 0.228, 0.016, 0.22, 0, -0.36, true],
      [-0.072, 0.202, 0.005, 0.12, 0, 0.72, true],
      [0.072, 0.202, 0.005, 0.12, 0, -0.72, true],
      [-0.094, 0.168, -0.012, -0.04, 0, 1.04, false],
      [0.094, 0.168, -0.012, -0.04, 0, -1.04, false],
      [-0.06, 0.194, -0.07, -0.74, 0, 0.56, true],
      [0.06, 0.194, -0.07, -0.74, 0, -0.56, true],
      [0, 0.204, -0.088, -0.88, 0, 0, true],
      [-0.038, 0.145, -0.095, -1.22, 0, 0.36, false],
      [0.038, 0.145, -0.095, -1.22, 0, -0.36, false],
      [0, 0.124, -0.098, -1.4, 0, 0, false],
    ];
    for (const [px, py, pz, rx, ry, rz, isMain] of heroCrownSpikes) {
      const sp = new THREE.Mesh(isMain ? heroMainSpikeGeo : heroSubSpikeGeo, heroHairMat);
      sp.position.set(px, py, pz);
      sp.rotation.set(rx, ry, rz);
      sp.castShadow = true;
      head.add(sp);
      this.defaultHeroMeshes.push(sp);
    }

    const heroBangGeo = regGeo(new THREE.ConeGeometry(0.0155, 0.064, 6));
    const heroBangs: Array<[number, number, number, number, number]> = [
      [0.004, 0.172, 0.086, 2.74, -0.14],
      [-0.022, 0.17, 0.084, 2.7, 0.2],
      [0.028, 0.17, 0.083, 2.7, -0.24],
      [-0.05, 0.16, 0.072, 2.66, 0.38],
      [0.052, 0.16, 0.072, 2.66, -0.38],
      [-0.074, 0.132, 0.044, 2.52, 0.55],
      [0.074, 0.132, 0.044, 2.52, -0.55],
    ];
    for (const [px, py, pz, rx, rz] of heroBangs) {
      const bg = new THREE.Mesh(heroBangGeo, heroHairMat);
      bg.position.set(px, py, pz);
      bg.rotation.set(rx, 0, rz);
      head.add(bg);
      this.defaultHeroMeshes.push(bg);
    }

    // Guardian Crown wearable accessory mounted atop the hood peak
    this.crownGroup.position.set(0, 0.258, -0.01);
    this.crownGroup.visible = false;
    head.add(this.crownGroup);
    const crownBand = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.094, 0.088, 0.028, 20, 1, true)),
      equipMaterials.guardianHoodieSilver,
    );
    this.crownGroup.add(crownBand);
    const spikeGeo = regGeo(new THREE.ConeGeometry(0.014, 0.048, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, equipMaterials.guardianHoodieSilver);
      spike.position.set(Math.sin(a) * 0.088, 0.032, Math.cos(a) * 0.088);
      this.crownGroup.add(spike);
    }
    const crownGem = new THREE.Mesh(
      regGeo(new THREE.OctahedronGeometry(0.018, 0)),
      equipMaterials.guardianHoodieCyanGlow,
    );
    crownGem.position.set(0, 0.025, 0.092);
    this.crownGroup.add(crownGem);

    // =========================================================================
    // ARMS (Smooth Bunched Sleeves + Fingerless Tactical Gloves + 5 Sculpted Fingers)
    // =========================================================================
    const upperSleeveGeo = regGeo(
      buildSculptedLathe(
        [
          [0.063, -0.27],
          [0.068, -0.2],
          [0.072, -0.11],
          [0.072, -0.02],
          [0.066, 0.01],
        ],
        20,
        1.0,
        1.02,
        0.005,
        61,
      ),
    );
    const forearmSleeveGeo = regGeo(
      buildSculptedLathe(
        [
          [0.048, -0.215],
          [0.056, -0.175],
          [0.063, -0.11],
          [0.066, -0.04],
          [0.06, 0.01],
        ],
        20,
        1.0,
        1.02,
        0.006,
        65,
      ),
    );
    const cuffGeo = regGeo(
      buildSculptedLathe(
        [
          [0.037, -0.024],
          [0.041, 0.0],
          [0.044, 0.022],
        ],
        18,
      ),
    );
    const palmGloveGeo = regGeo(new THREE.CapsuleGeometry(0.026, 0.036, 8, 14));
    palmGloveGeo.scale(0.68, 1.0, 1.18);
    const knucklePadGeo = regGeo(new THREE.CapsuleGeometry(0.009, 0.036, 6, 10));
    knucklePadGeo.rotateX(Math.PI / 2);
    const fingerGeo = regGeo(new THREE.CapsuleGeometry(0.0052, 0.022, 6, 8));

    const buildArm = (side: 1 | -1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.222, 0.245, 0);
      chest.add(shoulder);

      const sCap = makeSmoothJointSphere(0.071, 0.071, 0.071, this.defaultHoodieMat);
      const sUpper = new THREE.Mesh(upperSleeveGeo, this.defaultHoodieMat);
      sUpper.castShadow = true;
      sUpper.receiveShadow = true;
      shoulder.add(sCap, sUpper);
      this.hoodieClothMeshes.push(sCap, sUpper);
      this.defaultOutfitTorsoMeshes.push(sCap, sUpper);

      // Gojo short-sleeve cuff + bare muscular upper bicep
      const gojoSCap = makeSmoothJointSphere(0.066, 0.066, 0.066, gojoShirtMat);
      const gojoShortSleeve = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.063, 0.061, 0.145, 16)),
        gojoShirtMat,
      );
      gojoShortSleeve.position.y = -0.072;
      gojoShortSleeve.castShadow = true;
      const gojoBicepSkin = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.14, 16)),
        this.gojoSkinMat,
      );
      gojoBicepSkin.position.y = -0.2;
      gojoBicepSkin.castShadow = true;
      shoulder.add(gojoSCap, gojoShortSleeve, gojoBicepSkin);
      this.gojoCosplayExtras.push(gojoSCap, gojoShortSleeve, gojoBicepSkin);

      // Default Hero sculpted black trench coat upper sleeve + upper-arm silver buckle strap
      const heroSCap = makeSmoothJointSphere(0.068, 0.066, 0.068, heroCoatMat);
      const heroUpperCoat = new THREE.Mesh(upperSleeveGeo, heroCoatMat);
      heroUpperCoat.scale.set(0.95, 1.0, 0.95);
      heroUpperCoat.castShadow = true;
      heroUpperCoat.receiveShadow = true;
      const armBeltGeo = regGeo(new THREE.TorusGeometry(0.068, 0.007, 6, 18));
      armBeltGeo.rotateX(Math.PI / 2);
      const armBelt = new THREE.Mesh(armBeltGeo, heroLeatherMat);
      armBelt.position.y = -0.15;
      const armBuckle = buildSilverFrameBuckle(0.022, 0.018, 0.0038);
      armBuckle.position.set(side * 0.069, -0.15, 0.012);
      armBuckle.rotation.y = side * (Math.PI * 0.48);
      shoulder.add(heroSCap, heroUpperCoat, armBelt, armBuckle);
      this.defaultHeroMeshes.push(heroSCap, heroUpperCoat, armBelt, armBuckle);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.27, 0);
      shoulder.add(elbow);

      const sElbCap = makeSmoothJointSphere(0.062, 0.06, 0.062, this.defaultHoodieMat);
      const sFore = new THREE.Mesh(forearmSleeveGeo, this.defaultHoodieMat);
      sFore.castShadow = true;
      sFore.receiveShadow = true;
      const sCuff = new THREE.Mesh(cuffGeo, this.defaultRibMat);
      sCuff.position.y = -0.218;
      sCuff.castShadow = true;
      elbow.add(sElbCap, sFore, sCuff);
      this.hoodieClothMeshes.push(sElbCap, sFore);
      this.hoodieRibMeshes.push(sCuff);
      this.defaultOutfitTorsoMeshes.push(sElbCap, sFore, sCuff);

      // Gojo bare forearm skin
      const gojoElbCap = makeSmoothJointSphere(0.043, 0.043, 0.043, this.gojoSkinMat);
      const gojoForearmSkin = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.042, 0.032, 0.235, 16)),
        this.gojoSkinMat,
      );
      gojoForearmSkin.position.y = -0.118;
      gojoForearmSkin.castShadow = true;
      elbow.add(gojoElbCap, gojoForearmSkin);
      this.gojoCosplayExtras.push(gojoElbCap, gojoForearmSkin);

      // Default Hero bunched trench sleeve + silver-buckled wrist cuff + fitted compression inner sleeve
      const heroElbCap = makeSmoothJointSphere(0.058, 0.056, 0.058, heroCoatMat);
      const heroForeCoat = new THREE.Mesh(forearmSleeveGeo, heroCoatMat);
      heroForeCoat.scale.set(0.94, 0.88, 0.94);
      heroForeCoat.castShadow = true;
      heroForeCoat.receiveShadow = true;
      const heroInnerWrist = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.056, 14)),
        heroSuitMat,
      );
      heroInnerWrist.position.y = -0.205;
      const foreStrapGeo = regGeo(new THREE.TorusGeometry(0.055, 0.0072, 6, 18));
      foreStrapGeo.rotateX(Math.PI / 2);
      const foreStrap = new THREE.Mesh(foreStrapGeo, heroLeatherMat);
      foreStrap.position.y = -0.165;
      const foreBuckle = buildSilverFrameBuckle(0.02, 0.016, 0.0036);
      foreBuckle.position.set(side * 0.056, -0.165, 0.01);
      foreBuckle.rotation.y = side * (Math.PI * 0.48);
      elbow.add(heroElbCap, heroForeCoat, heroInnerWrist, foreStrap, foreBuckle);
      this.defaultHeroMeshes.push(heroElbCap, heroForeCoat, heroInnerWrist, foreStrap, foreBuckle);

      // Back-shoulder paisley brocade cap connecting upper back yoke to sleeve stripe (View 3)
      const shoulderBrocadeGeo = regGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.074, -0.095),
            new THREE.Vector2(0.078, -0.04),
            new THREE.Vector2(0.075, 0.015),
            new THREE.Vector2(0.056, 0.055),
          ],
          16,
          side === 1 ? Math.PI * 0.45 : Math.PI * 0.95,
          Math.PI * 0.6,
        ),
      );
      const shoulderBrocade = new THREE.Mesh(shoulderBrocadeGeo, this.rawPanelMat);
      shoulder.add(shoulderBrocade);
      this.rawSignatureExtras.push(shoulderBrocade);

      // Ornate brocade outer sleeve stripe (matching the reference hoodie)
      const upperBrocadeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.066, -0.02, 0),
        new THREE.Vector3(side * 0.072, -0.14, 0),
        new THREE.Vector3(side * 0.065, -0.255, 0),
      ]);
      const upperBrocadeStripe = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(upperBrocadeCurve, 10, 0.0115, 8, false)),
        this.rawTrimMat,
      );
      upperBrocadeStripe.scale.set(0.55, 1, 1.38);
      shoulder.add(upperBrocadeStripe);
      this.rawSignatureExtras.push(upperBrocadeStripe);

      const foreBrocadeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, -0.015, 0),
        new THREE.Vector3(side * 0.064, -0.105, 0),
        new THREE.Vector3(side * 0.052, -0.2, 0),
      ]);
      const foreBrocadeStripe = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(foreBrocadeCurve, 10, 0.0105, 8, false)),
        this.rawTrimMat,
      );
      foreBrocadeStripe.scale.set(0.55, 1, 1.38);
      elbow.add(foreBrocadeStripe);
      this.rawSignatureExtras.push(foreBrocadeStripe);

      // Guardian Hoodie glowing cyan sleeve & cuff lines
      const upperSleeveTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.012, 0.23, 0.014)),
        equipMaterials.guardianHoodieCyanGlow,
      );
      upperSleeveTrim.position.set(side * 0.066, -0.14, 0);
      shoulder.add(upperSleeveTrim);
      this.guardianExtras.push(upperSleeveTrim);

      const foreSleeveTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.011, 0.19, 0.013)),
        equipMaterials.guardianHoodieCyanGlow,
      );
      foreSleeveTrim.position.set(side * 0.058, -0.11, 0);
      elbow.add(foreSleeveTrim);
      this.guardianExtras.push(foreSleeveTrim);

      const cuffTrimGeo = regGeo(new THREE.TorusGeometry(0.043, 0.0055, 8, 18));
      cuffTrimGeo.rotateX(Math.PI / 2);
      const cuffTrim = new THREE.Mesh(cuffTrimGeo, equipMaterials.guardianHoodieCyanGlow);
      cuffTrim.position.y = -0.205;
      elbow.add(cuffTrim);
      this.guardianExtras.push(cuffTrim);

      const hunterUpperTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.012, 0.23, 0.014)),
        equipMaterials.guardianHunterBlueTrim,
      );
      hunterUpperTrim.position.set(side * 0.066, -0.14, 0);
      shoulder.add(hunterUpperTrim);
      this.guardianHunterExtras.push(hunterUpperTrim);

      const hunterForeTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.011, 0.19, 0.013)),
        equipMaterials.guardianHunterBlueTrim,
      );
      hunterForeTrim.position.set(side * 0.058, -0.11, 0);
      elbow.add(hunterForeTrim);
      this.guardianHunterExtras.push(hunterForeTrim);

      const hunterCuffTrim = new THREE.Mesh(cuffTrimGeo, equipMaterials.guardianHoodieSilver);
      hunterCuffTrim.position.y = -0.205;
      elbow.add(hunterCuffTrim);
      this.guardianHunterExtras.push(hunterCuffTrim);

      const proUpperTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.012, 0.23, 0.014)),
        equipMaterials.proHoodieFlameTrim,
      );
      proUpperTrim.position.set(side * 0.066, -0.14, 0);
      shoulder.add(proUpperTrim);
      this.proHoodieExtras.push(proUpperTrim);

      const proForeTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.011, 0.19, 0.013)),
        equipMaterials.proHoodieFlameTrim,
      );
      proForeTrim.position.set(side * 0.058, -0.11, 0);
      elbow.add(proForeTrim);
      this.proHoodieExtras.push(proForeTrim);

      const proCuffTrim = new THREE.Mesh(cuffTrimGeo, equipMaterials.proHoodieGoldTrim);
      proCuffTrim.position.y = -0.205;
      elbow.add(proCuffTrim);
      this.proHoodieExtras.push(proCuffTrim);

      // Exposed realistic wrist, tactical fingerless glove palm + knuckle pad + 5 articulated fingers
      const wristSkin = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.031, 0.028, 0.034, 16)),
        skinMat,
      );
      wristSkin.position.y = -0.244;
      elbow.add(wristSkin);
      this.gojoSkinMeshes.push(wristSkin);

      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.278, 0.004);
      elbow.add(handGroup);

      const glovePalm = new THREE.Mesh(palmGloveGeo, gloveMat);
      handGroup.add(glovePalm);
      this.defaultOutfitTorsoMeshes.push(glovePalm);

      const knucklePad = new THREE.Mesh(knucklePadGeo, knucklePadMat);
      knucklePad.position.set(side * 0.015, -0.014, 0);
      handGroup.add(knucklePad);
      this.defaultOutfitTorsoMeshes.push(knucklePad);

      const heroGlovePalm = new THREE.Mesh(palmGloveGeo, heroLeatherMat);
      const heroKnuckleMetal = new THREE.Mesh(knucklePadGeo, heroSilverMat);
      heroKnuckleMetal.position.set(side * 0.016, -0.014, 0);
      heroKnuckleMetal.scale.set(0.85, 0.85, 1.02);
      handGroup.add(heroGlovePalm, heroKnuckleMetal);
      this.defaultHeroMeshes.push(heroGlovePalm, heroKnuckleMetal);

      const gojoPalmSkin = new THREE.Mesh(palmGloveGeo, this.gojoSkinMat);
      handGroup.add(gojoPalmSkin);
      this.gojoCosplayExtras.push(gojoPalmSkin);

      const buildArticulatedFinger = (
        px: number,
        py: number,
        pz: number,
        radius: number,
        proxLen: number,
        distLen: number,
      ) => {
        const proximal = new THREE.Group();
        proximal.position.set(px, py, pz);
        handGroup.add(proximal);

        const proxMesh = new THREE.Mesh(
          regGeo(new THREE.CapsuleGeometry(radius, proxLen, 6, 8)),
          skinMat,
        );
        proxMesh.position.y = -(proxLen * 0.5 + radius * 0.35);
        proximal.add(proxMesh);
        this.gojoSkinMeshes.push(proxMesh);

        const distal = new THREE.Group();
        distal.position.set(0, -(proxLen + radius * 0.7), 0);
        proximal.add(distal);

        const distMesh = new THREE.Mesh(
          regGeo(new THREE.CapsuleGeometry(radius * 0.88, distLen, 6, 8)),
          skinMat,
        );
        distMesh.position.y = -(distLen * 0.5 + radius * 0.3);
        distal.add(distMesh);
        this.gojoSkinMeshes.push(distMesh);

        return { proximal, distal };
      };

      const index = buildArticulatedFinger(-side * 0.002, -0.024, 0.021, 0.0052, 0.014, 0.011);
      const middle = buildArticulatedFinger(-side * 0.002, -0.025, 0.008, 0.0054, 0.016, 0.012);
      const ring = buildArticulatedFinger(-side * 0.002, -0.024, -0.005, 0.005, 0.014, 0.011);
      const pinky = buildArticulatedFinger(-side * 0.002, -0.022, -0.017, 0.0044, 0.011, 0.009);
      for (const f of [index, middle, ring, pinky]) {
        f.proximal.rotation.set(0, 0, side * 0.22);
        f.distal.rotation.set(0, 0, side * 0.18);
      }

      const thumbGlove = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.0085, 0.018, 6, 10)),
        gloveMat,
      );
      thumbGlove.position.set(-side * 0.008, 0.002, 0.034);
      thumbGlove.rotation.x = -0.45;
      handGroup.add(thumbGlove);
      this.defaultOutfitTorsoMeshes.push(thumbGlove);

      const heroThumbGlove = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.0085, 0.018, 6, 10)),
        heroLeatherMat,
      );
      heroThumbGlove.position.set(-side * 0.008, 0.002, 0.034);
      heroThumbGlove.rotation.x = -0.45;
      handGroup.add(heroThumbGlove);
      this.defaultHeroMeshes.push(heroThumbGlove);

      const gojoThumbBase = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.0078, 0.018, 6, 10)),
        this.gojoSkinMat,
      );
      gojoThumbBase.position.set(-side * 0.008, 0.002, 0.034);
      gojoThumbBase.rotation.x = -0.45;
      handGroup.add(gojoThumbBase);
      this.gojoCosplayExtras.push(gojoThumbBase);

      const thumb = buildArticulatedFinger(-side * 0.009, -0.008, 0.036, 0.0068, 0.01, 0.009);
      thumb.proximal.rotation.set(-0.46, 0, side * 0.12);
      thumb.distal.rotation.set(-0.15, 0, 0);

      void fingerGeo;
      return {
        shoulder,
        elbow,
        handGroup,
        fingers: { thumb, index, middle, ring, pinky },
      };
    };

    const leftArm = buildArm(1);
    const rightArm = buildArm(-1);
    this.leftHandGroup = leftArm.handGroup;
    this.leftHandFingers = leftArm.fingers;
    this.rightHandGroup = rightArm.handGroup;
    this.rightHandFingers = rightArm.fingers;

    // Right-hand Sword Socket
    this.rightHandSocket = new THREE.Group();
    this.rightHandSocket.position.set(0, -0.295, 0.02);
    this.rightHandSocket.rotation.set(Math.PI * 0.44, 0, 0);
    rightArm.elbow.add(this.rightHandSocket);

    for (const sId of [
      BASIC_SWORD_ID,
      DAMASCUS_SWORD_ID,
      CITADEL_SABRE_ID,
      BROOKS_SWORD_ID,
      GUARDIAN_SWORD_ID,
      GUARDIAN_SLAYER_SWORD_ID,
      DARKNESS_KING_SWORD_ID,
      ASTRAL_TITAN_SWORD_ID,
      ODO_SWORD_ID,
      VOID_DESTROYER_SWORD_ID,
      KATANA_SWORD_ID,
      SHADOW_SWORD_ID,
      DARKNESS_SWORD_ID,
      INFINITY_SWORD_ID,
      IRON_CHAIN_SWORD_ID,
      DIMENSION_CUTTER_SWORD_ID,
      SASUKE_SWORD_ID,
      SASUKE_DEVELOPED_SWORD_ID,
      RAGNA_SWORD_ID,
      TOJI_CURSED_SWORD_ID,
      ELEMENTAL_SWORD_ID,
      MUZAN_TWIN_BLADES_ID,
      TOTSUKA_SWORD_ID,
      GOJO_SWORD_ID,
    ]) {
      const m = createSwordModelById(sId, equipMaterials, this.geometriesToDispose);
      m.visible = false;
      this.rightHandSocket.add(m);
      this.swordModels[sId] = m;
    }

    // Left-hand Sword Socket (for dual-wield MUZAN TWIN BLADES)
    this.leftHandSocket = new THREE.Group();
    this.leftHandSocket.position.set(0, -0.295, 0.02);
    this.leftHandSocket.rotation.set(Math.PI * 0.44, 0, 0);
    leftArm.elbow.add(this.leftHandSocket);

    const leftMuzanBlade = createSwordModelById(
      MUZAN_TWIN_BLADES_ID,
      equipMaterials,
      this.geometriesToDispose,
    );
    leftMuzanBlade.rotation.y = Math.PI;
    leftMuzanBlade.visible = false;
    this.leftHandSocket.add(leftMuzanBlade);
    this.leftHandTwinBladeModel = leftMuzanBlade;

    // Handheld food mesh for realistic hand-to-mouth eating animation
    this.heldFoodMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xd98c46,
        roughness: 0.62,
        metalness: 0.02,
      }),
    );
    const heldWrap = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.13, 12)),
      this.heldFoodMat,
    );
    const heldTopping = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.034, 12, 10)),
      regMat(new THREE.MeshStandardMaterial({ color: 0xe6cfa4, roughness: 0.7 })),
    );
    heldTopping.position.y = 0.062;
    heldTopping.scale.set(1.0, 0.72, 1.0);
    const heldGarnish = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.02, 10, 8)),
      regMat(new THREE.MeshStandardMaterial({ color: 0x4ca64a, roughness: 0.6 })),
    );
    heldGarnish.position.set(0.012, 0.075, 0.014);
    this.heldFoodGroup.add(heldWrap, heldTopping, heldGarnish);
    this.heldFoodGroup.position.set(0, -0.025, 0.036);
    this.heldFoodGroup.rotation.set(0.25, 0, 0.15);
    this.heldFoodGroup.visible = false;
    this.rightHandSocket.add(this.heldFoodGroup);

    // =========================================================================
    // LEGS (Contoured Baggy Cargo Pants + Pockets + Realistic Multi-Part High-Tops)
    // =========================================================================
    const thighGeo = regGeo(
      buildSculptedLathe(
        [
          [0.074, -0.43],
          [0.082, -0.32],
          [0.089, -0.18],
          [0.092, -0.04],
          [0.084, 0.01],
        ],
        22,
        1.0,
        1.04,
        0.006,
        81,
      ),
    );
    const calfGeo = regGeo(
      buildSculptedLathe(
        [
          [0.055, -0.38],
          [0.065, -0.3],
          [0.075, -0.17],
          [0.078, -0.05],
          [0.072, 0.01],
        ],
        22,
        1.0,
        1.04,
        0.006,
        91,
      ),
    );
    const pantCuffGeo = regGeo(
      buildSculptedLathe(
        [
          [0.048, -0.025],
          [0.053, 0.0],
          [0.057, 0.025],
        ],
        20,
      ),
    );

    const buildLeg = (side: 1 | -1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.098, -0.03, 0);
      hips.add(hip);

      const hipCap = makeSmoothJointSphere(0.085, 0.08, 0.085, this.trouserMat);
      const thighMesh = new THREE.Mesh(thighGeo, this.trouserMat);
      thighMesh.castShadow = true;
      thighMesh.receiveShadow = true;
      hip.add(hipCap, thighMesh);
      this.defaultPantsAndShoeMeshes.push(hipCap, thighMesh);

      // Gojo loose pale-grey hakama thigh
      const gojoThighGeo = regGeo(
        buildSculptedLathe(
          [
            [0.098, -0.44],
            [0.106, -0.31],
            [0.112, -0.17],
            [0.108, -0.04],
            [0.094, 0.02],
          ],
          22,
          1.04,
          1.08,
          0.006,
          83,
        ),
      );
      const gojoThigh = new THREE.Mesh(gojoThighGeo, gojoHakamaMat);
      gojoThigh.castShadow = true;
      gojoThigh.receiveShadow = true;
      hip.add(gojoThigh);
      this.gojoCosplayExtras.push(gojoThigh);

      // Smooth 3D side cargo pocket + contoured flap + woven dangling strap
      const cargoPocketGeo = regGeo(new THREE.CapsuleGeometry(0.036, 0.095, 8, 14));
      cargoPocketGeo.scale(0.62, 1.0, 1.45);
      const cargoPocket = new THREE.Mesh(cargoPocketGeo, this.trouserMat);
      cargoPocket.position.set(side * 0.084, -0.21, -0.005);
      cargoPocket.rotation.z = side * 0.05;
      hip.add(cargoPocket);
      this.defaultCargoDetails.push(cargoPocket);

      const cargoFlapGeo = regGeo(new THREE.CapsuleGeometry(0.016, 0.08, 6, 10));
      cargoFlapGeo.rotateX(Math.PI / 2);
      cargoFlapGeo.scale(1.15, 0.85, 1.0);
      const cargoFlap = new THREE.Mesh(cargoFlapGeo, this.rawPanelMat);
      cargoFlap.position.set(side * 0.088, -0.146, -0.005);
      cargoFlap.rotation.z = -side * 0.12;
      hip.add(cargoFlap);
      this.defaultCargoDetails.push(cargoFlap);

      const strapCurveFront = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.092, -0.21, 0.026),
        new THREE.Vector3(side * 0.102, -0.285, 0.022),
        new THREE.Vector3(side * 0.11, -0.365, 0.016),
      ]);
      const cargoStrapFront = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(strapCurveFront, 8, 0.0055, 6, false)),
        cordMat,
      );
      cargoStrapFront.scale.set(0.6, 1, 1.35);
      hip.add(cargoStrapFront);
      this.cargoStrapMeshes.push({ mesh: cargoStrapFront, side, offset: 0 });
      this.defaultCargoDetails.push(cargoStrapFront);

      const strapCurveBack = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.091, -0.215, -0.028),
        new THREE.Vector3(side * 0.099, -0.295, -0.026),
        new THREE.Vector3(side * 0.106, -0.38, -0.022),
      ]);
      const cargoStrapBack = new THREE.Mesh(
        regGeo(new THREE.TubeGeometry(strapCurveBack, 8, 0.0052, 6, false)),
        cordMat,
      );
      cargoStrapBack.scale.set(0.6, 1, 1.35);
      hip.add(cargoStrapBack);
      this.cargoStrapMeshes.push({ mesh: cargoStrapBack, side, offset: 0.9 });
      this.defaultCargoDetails.push(cargoStrapBack);

      const knee = new THREE.Group();
      knee.position.set(0, -0.43, 0);
      hip.add(knee);

      const kneeCap = makeSmoothJointSphere(0.073, 0.07, 0.075, this.trouserMat);
      const kneeSeam = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.004, 0.076, 4, 8)),
        maskSeamMat,
      );
      kneeSeam.rotation.z = Math.PI / 2;
      kneeSeam.position.set(0, 0.012, 0.071);
      const calfMesh = new THREE.Mesh(calfGeo, this.trouserMat);
      calfMesh.castShadow = true;
      calfMesh.receiveShadow = true;
      const pantCuff = new THREE.Mesh(pantCuffGeo, this.trouserMat);
      pantCuff.position.y = -0.375;
      knee.add(kneeCap, kneeSeam, calfMesh, pantCuff);
      this.defaultPantsAndShoeMeshes.push(kneeCap, kneeSeam, calfMesh, pantCuff);

      // Gojo wide-leg hakama lower calf
      const gojoCalfGeo = regGeo(
        buildSculptedLathe(
          [
            [0.088, -0.37],
            [0.098, -0.27],
            [0.102, -0.14],
            [0.098, -0.03],
            [0.092, 0.02],
          ],
          22,
          1.05,
          1.08,
          0.006,
          93,
        ),
      );
      const gojoCalf = new THREE.Mesh(gojoCalfGeo, gojoHakamaMat);
      gojoCalf.castShadow = true;
      gojoCalf.receiveShadow = true;
      knee.add(gojoCalf);
      this.gojoCosplayExtras.push(gojoCalf);

      // Lower outer calf pocket + patterned brocade flap
      const calfPocketGeo = regGeo(new THREE.CapsuleGeometry(0.025, 0.056, 6, 12));
      calfPocketGeo.scale(0.6, 1.0, 1.32);
      const calfPocket = new THREE.Mesh(calfPocketGeo, this.trouserMat);
      calfPocket.position.set(side * 0.066, -0.18, 0.005);
      knee.add(calfPocket);
      this.defaultCargoDetails.push(calfPocket);
      const calfFlapGeo = regGeo(new THREE.CapsuleGeometry(0.012, 0.056, 5, 8));
      calfFlapGeo.rotateX(Math.PI / 2);
      const calfFlap = new THREE.Mesh(calfFlapGeo, this.rawPanelMat);
      calfFlap.position.set(side * 0.069, -0.145, 0.005);
      calfFlap.rotation.z = -side * 0.1;
      knee.add(calfFlap);
      this.defaultCargoDetails.push(calfFlap);

      // Default Hero sculpted armored knee pad + buckled shin strap
      const heroKneePad = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.04, 0.044, 8, 12)),
        heroLeatherMat,
      );
      heroKneePad.scale.set(1.22, 0.9, 0.52);
      heroKneePad.position.set(0, 0.006, 0.068);
      knee.add(heroKneePad);
      this.defaultHeroPantExtras.push(heroKneePad);

      const heroKneeTrim = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.056, 0.008, 0.01)),
        heroSilverMat,
      );
      heroKneeTrim.position.set(0, 0.014, 0.088);
      knee.add(heroKneeTrim);
      this.defaultHeroPantExtras.push(heroKneeTrim);

      const kneeStrapGeo = regGeo(new THREE.TorusGeometry(0.075, 0.0065, 6, 18));
      kneeStrapGeo.rotateX(Math.PI / 2);
      const kneeStrap = new THREE.Mesh(kneeStrapGeo, heroLeatherMat);
      kneeStrap.position.y = -0.055;
      knee.add(kneeStrap);
      this.defaultHeroPantExtras.push(kneeStrap);

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.41, 0);
      knee.add(ankle);

      // Gojo dark minimalist martial slip-on shoes + bare ankle
      const gojoAnkleSkin = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.055, 14)),
        this.gojoSkinMat,
      );
      gojoAnkleSkin.position.set(0, 0.014, 0.002);
      const gojoSlipOnGeo = regGeo(new THREE.CapsuleGeometry(0.044, 0.132, 10, 16));
      gojoSlipOnGeo.rotateX(Math.PI / 2);
      gojoSlipOnGeo.scale(1.06, 0.48, 1.0);
      const gojoSlipOn = new THREE.Mesh(gojoSlipOnGeo, gojoShoeMat);
      gojoSlipOn.position.set(0, -0.028, 0.046);
      gojoSlipOn.castShadow = true;
      const gojoSlipSole = new THREE.Mesh(gojoSlipOnGeo, outsoleMat);
      gojoSlipSole.position.set(0, -0.048, 0.046);
      gojoSlipSole.scale.set(1.03, 0.45, 1.02);
      ankle.add(gojoAnkleSkin, gojoSlipOn, gojoSlipSole);
      this.gojoCosplayExtras.push(gojoAnkleSkin, gojoSlipOn, gojoSlipSole);

      // Realistic Contoured High-Top Grey & Black Sneakers
      // 1. Padded high-top ankle shaft + black collar trim
      const collarShaft = new THREE.Mesh(
        regGeo(
          buildSculptedLathe(
            [
              [0.051, -0.044],
              [0.05, 0.0],
              [0.053, 0.036],
              [0.048, 0.044],
            ],
            20,
            0.94,
            1.08,
          ),
        ),
        this.sneakerUpperMat,
      );
      collarShaft.position.set(0, -0.002, 0.002);
      collarShaft.castShadow = true;
      ankle.add(collarShaft);
      this.defaultPantsAndShoeMeshes.push(collarShaft);

      const collarTrim = new THREE.Mesh(
        regGeo(new THREE.TorusGeometry(0.049, 0.011, 8, 20)),
        this.sneakerOverlayMat,
      );
      collarTrim.rotation.x = Math.PI / 2;
      collarTrim.scale.set(0.95, 1.1, 1.0);
      collarTrim.position.set(0, 0.028, 0.002);
      ankle.add(collarTrim);
      this.defaultSneakerDetails.push(collarTrim);

      // 2. Sculpted mid-foot & rounded toe box upper
      const shoeBodyGeo = regGeo(new THREE.CapsuleGeometry(0.042, 0.135, 10, 18));
      shoeBodyGeo.rotateX(Math.PI / 2);
      shoeBodyGeo.scale(1.1, 0.58, 1.0);
      const shoeBody = new THREE.Mesh(shoeBodyGeo, this.sneakerUpperMat);
      shoeBody.position.set(0, -0.024, 0.046);
      shoeBody.castShadow = true;
      shoeBody.receiveShadow = true;
      ankle.add(shoeBody);
      this.defaultPantsAndShoeMeshes.push(shoeBody);

      // 3. Curved black toe-cap mudguard, heel counter & eyestay + laces
      const toeWrapGeo = regGeo(
        new THREE.SphereGeometry(0.048, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      );
      toeWrapGeo.rotateX(Math.PI * 0.48);
      toeWrapGeo.scale(1.0, 0.56, 1.05);
      const toeWrap = new THREE.Mesh(toeWrapGeo, this.sneakerOverlayMat);
      toeWrap.position.set(0, -0.034, 0.108);
      ankle.add(toeWrap);
      this.defaultPantsAndShoeMeshes.push(toeWrap);

      const heelWrapGeo = regGeo(
        new THREE.CylinderGeometry(0.049, 0.051, 0.048, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9),
      );
      const heelWrap = new THREE.Mesh(heelWrapGeo, this.sneakerOverlayMat);
      heelWrap.position.set(0, -0.022, -0.006);
      ankle.add(heelWrap);
      this.defaultPantsAndShoeMeshes.push(heelWrap);

      const eyestay = new THREE.Mesh(
        regGeo(new THREE.CapsuleGeometry(0.025, 0.048, 6, 12)),
        this.sneakerOverlayMat,
      );
      eyestay.scale.set(1.05, 1.0, 0.55);
      eyestay.position.set(0, 0.006, 0.056);
      eyestay.rotation.x = 0.44;
      ankle.add(eyestay);
      this.defaultPantsAndShoeMeshes.push(eyestay);

      // Sneaker tongue & laces
      const laceGeo = regGeo(new THREE.CapsuleGeometry(0.0028, 0.036, 4, 8));
      laceGeo.rotateZ(Math.PI / 2);
      for (let l = 0; l < 4; l++) {
        const lace = new THREE.Mesh(laceGeo, laceMat);
        lace.position.set(0, 0.02 - l * 0.01, 0.042 + l * 0.018);
        ankle.add(lace);
        this.defaultSneakerDetails.push(lace);
      }

      // Curved Nike-style high-top side swoosh stripe on both sides of each sneaker
      for (const sx of [-1, 1]) {
        const stripeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.047, -0.004, -0.012),
          new THREE.Vector3(sx * 0.049, -0.029, 0.02),
          new THREE.Vector3(sx * 0.049, -0.025, 0.056),
          new THREE.Vector3(sx * 0.047, -0.015, 0.086),
        ]);
        const stripe = new THREE.Mesh(
          regGeo(new THREE.TubeGeometry(stripeCurve, 10, 0.0055, 6, false)),
          this.sneakerOverlayMat,
        );
        ankle.add(stripe);
        this.defaultSneakerDetails.push(stripe);
      }

      // Default Hero armored combat boot straps & brushed silver buckles
      const bootStrapGeo = regGeo(new THREE.TorusGeometry(0.052, 0.007, 6, 18));
      bootStrapGeo.rotateX(Math.PI / 2);
      const bootAnkleStrap = new THREE.Mesh(bootStrapGeo, heroLeatherMat);
      bootAnkleStrap.position.set(0, 0.024, 0.004);
      ankle.add(bootAnkleStrap);
      this.defaultHeroBootExtras.push(bootAnkleStrap);

      const bootBuckle = buildSilverFrameBuckle(0.018, 0.015, 0.0034);
      bootBuckle.position.set(side * 0.053, 0.024, 0.01);
      bootBuckle.rotation.y = side * (Math.PI * 0.48);
      ankle.add(bootBuckle);
      this.defaultHeroBootExtras.push(bootBuckle);

      const bootToePlate = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(0.036, 0.006, 0.014)),
        heroSilverMat,
      );
      bootToePlate.position.set(0, -0.012, 0.092);
      bootToePlate.rotation.x = 0.25;
      ankle.add(bootToePlate);
      this.defaultHeroBootExtras.push(bootToePlate);

      // 4. Rounded rubber midsole & dark tread outsole (flush at y = -0.06)
      const midsoleGeo = regGeo(new THREE.CapsuleGeometry(0.048, 0.135, 8, 18));
      midsoleGeo.rotateX(Math.PI / 2);
      midsoleGeo.scale(1.04, 0.28, 1.0);
      const midsole = new THREE.Mesh(midsoleGeo, this.sneakerMidsoleMat);
      midsole.position.set(0, -0.046, 0.048);
      ankle.add(midsole);
      this.defaultPantsAndShoeMeshes.push(midsole);

      const outsoleGeo = regGeo(new THREE.CapsuleGeometry(0.05, 0.138, 8, 18));
      outsoleGeo.rotateX(Math.PI / 2);
      outsoleGeo.scale(1.04, 0.14, 1.0);
      const outsole = new THREE.Mesh(outsoleGeo, outsoleMat);
      outsole.position.set(0, -0.055, 0.048);
      ankle.add(outsole);
      this.defaultPantsAndShoeMeshes.push(outsole);

      return { hip, knee, ankle };
    };

    const leftLeg = buildLeg(1);
    const rightLeg = buildLeg(-1);

    this.joints = {
      hips,
      spine,
      chest,
      neck,
      head,
      leftShoulder: leftArm.shoulder,
      leftElbow: leftArm.elbow,
      rightShoulder: rightArm.shoulder,
      rightElbow: rightArm.elbow,
      leftHip: leftLeg.hip,
      leftKnee: leftLeg.knee,
      leftAnkle: leftLeg.ankle,
      rightHip: rightLeg.hip,
      rightKnee: rightLeg.knee,
      rightAnkle: rightLeg.ankle,
    };

    this.setEquippedGear({
      hoodieId: null,
      shirtId: null,
      pantsId: null,
      shoesId: null,
      swordId: null,
      crownId: null,
    });
  }

  public setEquippedGear(equipped: EquippedGear): void {
    const { hoodieId, shirtId, pantsId, shoesId, swordId, crownId } = equipped;
    const nextKey = `${hoodieId ?? ''}|${shirtId ?? ''}|${pantsId ?? ''}|${shoesId ?? ''}|${swordId ?? ''}|${crownId ?? ''}`;
    if (this.lastEquippedKey === nextKey) {
      return;
    }
    this.lastEquippedKey = nextKey;
    this.hoodieEquippedId = hoodieId;
    this.swordEquippedId = swordId;

    const isGuardianHoodie = hoodieId === GUARDIAN_HOODIE_ID;
    const isGuardianHunterHoodie = hoodieId === GUARDIAN_HUNTER_HOODIE_ID;
    const isProHoodie = hoodieId === PRO_HOODIE_ID;
    const isDarknessKingHoodie =
      hoodieId === DARKNESS_KING_HOODIE_ID || hoodieId === ASTRAL_TITAN_HOODIE_ID;
    const isTojiHoodie = hoodieId === TOJI_HOODIE_ID;
    const isGojoOutfit = hoodieId === GOJO_OUTFIT_ID;
    const isDefaultHeroLook = !hoodieId && !shirtId;
    this.isDefaultHeroActive = isDefaultHeroLook;

    let fabricMat: THREE.Material = this.defaultHoodieMat;
    let ribMat: THREE.Material = this.defaultRibMat;

    if (hoodieId === BASIC_HOODIE_ID) {
      fabricMat = this.equipMaterials.hoodieFabric;
      ribMat = this.equipMaterials.hoodieRib;
    } else if (hoodieId === ALEPPO_HOODIE_ID) {
      fabricMat = this.equipMaterials.aleppoHoodieFabric;
      ribMat = this.equipMaterials.aleppoHoodieRib;
    } else if (hoodieId === DAMASCUS_ROYAL_HOODIE_ID) {
      fabricMat = this.equipMaterials.damascusRoyalHoodieFabric;
      ribMat = this.equipMaterials.damascusRoyalHoodieRib;
    } else if (hoodieId === CITADEL_WARDEN_HOODIE_ID) {
      fabricMat = this.equipMaterials.citadelWardenHoodieFabric;
      ribMat = this.equipMaterials.citadelWardenHoodieRib;
    } else if (isDarknessKingHoodie) {
      fabricMat = this.equipMaterials.darknessHoodieFabric;
      ribMat = this.equipMaterials.darknessHoodieRib;
    } else if (isTojiHoodie) {
      fabricMat = this.equipMaterials.tojiHoodieFabric;
      ribMat = this.equipMaterials.tojiHoodieRib;
    } else if (isGojoOutfit) {
      fabricMat = this.equipMaterials.gojoOutfitFabric;
      ribMat = this.equipMaterials.gojoOutfitRib;
    } else if (isProHoodie) {
      fabricMat = this.equipMaterials.proHoodieFabric;
      ribMat = this.equipMaterials.proHoodieRib;
    } else if (isGuardianHoodie) {
      fabricMat = this.equipMaterials.guardianHoodieFabric;
      ribMat = this.equipMaterials.guardianHoodieRib;
    } else if (isGuardianHunterHoodie) {
      fabricMat = this.equipMaterials.guardianHunterFabric;
      ribMat = this.equipMaterials.guardianHunterRib;
    } else if (hoodieId === KATANA_HOODIE_ID) {
      fabricMat = this.equipMaterials.katanaHoodieFabric;
      ribMat = this.equipMaterials.katanaHoodieRib;
    } else if (hoodieId === SHADOW_HOODIE_ID) {
      fabricMat = this.equipMaterials.shadowHoodieFabric;
      ribMat = this.equipMaterials.shadowHoodieRib;
    } else if (hoodieId === DARKNESS_HOODIE_ID) {
      fabricMat = this.equipMaterials.darknessGatedHoodieFabric;
      ribMat = this.equipMaterials.darknessGatedHoodieRib;
    } else if (hoodieId === INFINITY_HOODIE_ID) {
      fabricMat = this.equipMaterials.infinityHoodieFabric;
      ribMat = this.equipMaterials.infinityHoodieRib;
    } else if (hoodieId === IRON_CHAIN_HOODIE_ID) {
      fabricMat = this.equipMaterials.ironChainHoodieFabric;
      ribMat = this.equipMaterials.ironChainHoodieRib;
    } else if (hoodieId === DIMENSION_CUTTER_HOODIE_ID) {
      fabricMat = this.equipMaterials.dimensionHoodieFabric;
      ribMat = this.equipMaterials.dimensionHoodieRib;
    } else if (shirtId === INDIGO_SHIRT_ID) {
      this.defaultHoodieMat.color.setHex(0x28394f);
      this.defaultRibMat.color.setHex(0x1b2636);
    } else if (shirtId === SILK_TUNIC_ID) {
      this.defaultHoodieMat.color.setHex(0x52412b);
      this.defaultRibMat.color.setHex(0x372b1b);
    } else if (shirtId === LINEN_SHIRT_ID) {
      this.defaultHoodieMat.color.setHex(0x3a3731);
      this.defaultRibMat.color.setHex(0x262420);
    } else {
      this.defaultHoodieMat.color.setHex(0x282a27);
      this.defaultRibMat.color.setHex(0xffffff);
      this.plainRibMat.color.setHex(0x20221f);
    }

    for (const m of this.hoodieClothMeshes) {
      m.material = fabricMat;
    }
    for (const m of this.hoodieRibMeshes) {
      m.material = ribMat;
    }

    const showRawSignature =
      !isDefaultHeroLook &&
      !isGuardianHoodie &&
      !isGuardianHunterHoodie &&
      !isProHoodie &&
      !isDarknessKingHoodie &&
      !isTojiHoodie &&
      !isGojoOutfit;
    this.hoodRimMesh.material = showRawSignature ? this.rawTrimMat : fabricMat;
    for (const m of this.hoodieWaistbandMeshes) {
      m.material = showRawSignature ? this.plainRibMat : ribMat;
    }
    for (const ex of this.rawSignatureExtras) {
      ex.visible = showRawSignature;
    }
    for (const ex of this.guardianExtras) {
      ex.visible = isGuardianHoodie;
    }
    for (const ex of this.guardianHunterExtras) {
      ex.visible = isGuardianHunterHoodie;
    }
    for (const ex of this.proHoodieExtras) {
      ex.visible = isProHoodie;
    }

    // Toggle Default Obsidian Trench Hero vs Wearable Hoodies/Shirts vs Gojo Manga Outfit
    for (const m of this.defaultHeroMeshes) {
      m.visible = isDefaultHeroLook;
    }
    for (const m of this.defaultHeroPantExtras) {
      m.visible = isDefaultHeroLook && !pantsId;
    }
    for (const m of this.defaultHeroBootExtras) {
      m.visible = isDefaultHeroLook && !shoesId;
    }
    for (const m of this.defaultMaskAndHoodMeshes) {
      m.visible = !isGojoOutfit && !isDefaultHeroLook;
    }
    for (const m of this.defaultOutfitTorsoMeshes) {
      m.visible = !isGojoOutfit && !isDefaultHeroLook;
    }
    for (const m of this.defaultPantsAndShoeMeshes) {
      m.visible = !isGojoOutfit;
    }
    for (const m of this.defaultCargoDetails) {
      m.visible = !isGojoOutfit && (!isDefaultHeroLook || Boolean(pantsId));
    }
    for (const m of this.defaultSneakerDetails) {
      m.visible = !isGojoOutfit && (!isDefaultHeroLook || Boolean(shoesId));
    }
    for (const m of this.gojoCosplayExtras) {
      m.visible = isGojoOutfit;
    }
    if (this.backpackGroup) {
      this.backpackGroup.visible = !isGojoOutfit && !isDefaultHeroLook;
    }

    if (isGojoOutfit) {
      this.irisMat.map = this.sixEyesTex;
      this.irisMat.emissiveMap = this.sixEyesTex;
      this.irisMat.color.setHex(0xffffff);
      this.irisMat.emissive.setHex(0x38bdf8);
      this.irisMat.emissiveIntensity = 1.85;
      for (const p of this.pupilMeshes) p.visible = false;
      this.browHairMat.color.setHex(0xf1f6fe);

      this.craniumMesh.material = this.gojoSkinMat;
      this.browRidgeMesh.material = this.gojoSkinMat;
      this.noseBridgeMesh.material = this.gojoSkinMat;
      this.leftUpperLid.material = this.gojoSkinMat;
      this.rightUpperLid.material = this.gojoSkinMat;
      for (const lm of this.lowerLidMeshes) lm.material = this.gojoSkinMat;
      this.neckMesh.material = this.gojoSkinMat;
      for (const sm of this.gojoSkinMeshes) sm.material = this.gojoSkinMat;
    } else if (isDefaultHeroLook) {
      this.irisMat.map = this.purpleIrisTex;
      this.irisMat.emissiveMap = this.purpleIrisTex;
      this.irisMat.color.setHex(0xffffff);
      this.irisMat.emissive.setHex(0x9333ea);
      this.irisMat.emissiveIntensity = 1.05;
      for (const p of this.pupilMeshes) p.visible = false;
      this.browHairMat.color.setHex(0x0e0f14);

      this.craniumMesh.material = this.defaultHeroFaceMat;
      this.browRidgeMesh.material = this.skinShadowMat;
      this.noseBridgeMesh.material = this.defaultHeroFaceMat;
      this.leftUpperLid.material = this.skinShadowMat;
      this.rightUpperLid.material = this.skinShadowMat;
      for (const lm of this.lowerLidMeshes) lm.material = this.skinMat;
      this.neckMesh.material = this.skinMat;
      for (const sm of this.gojoSkinMeshes) sm.material = this.skinMat;
    } else {
      this.irisMat.map = this.solidWhiteIrisTex;
      this.irisMat.emissiveMap = this.solidWhiteIrisTex;
      this.irisMat.color.setHex(0x3b2618);
      this.irisMat.emissive.setHex(0x000000);
      this.irisMat.emissiveIntensity = 0;
      for (const p of this.pupilMeshes) p.visible = true;
      this.browHairMat.color.setHex(0x1b1511);

      this.craniumMesh.material = this.faceSkinMat;
      this.browRidgeMesh.material = this.skinShadowMat;
      this.noseBridgeMesh.material = this.faceSkinMat;
      this.leftUpperLid.material = this.skinShadowMat;
      this.rightUpperLid.material = this.skinShadowMat;
      for (const lm of this.lowerLidMeshes) lm.material = this.skinMat;
      this.neckMesh.material = this.maskMat;
      for (const sm of this.gojoSkinMeshes) sm.material = this.skinMat;
    }

    if (isGojoOutfit) {
      this.guardianAuraLight.color.setHex(0x38bdf8);
      this.guardianAuraLight.intensity = 0.72;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x0284c7);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xe0f2fe);
      this.auraGroundMat.color.setHex(0x38bdf8);
      this.auraParticleMat.color.setHex(0xbae6fd);
    } else if (isDarknessKingHoodie) {
      this.guardianAuraLight.color.setHex(0xa855f7);
      this.guardianAuraLight.intensity = 0.72;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x9333ea);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xe879f9);
      this.auraGroundMat.color.setHex(0xa855f7);
      this.auraParticleMat.color.setHex(0xd8b4fe);
    } else if (hoodieId === DIMENSION_CUTTER_HOODIE_ID) {
      this.guardianAuraLight.color.setHex(0x22d3ee);
      this.guardianAuraLight.intensity = 0.68;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x22d3ee);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xf472b6);
      this.auraGroundMat.color.setHex(0xe879f9);
      this.auraParticleMat.color.setHex(0x67e8f9);
    } else if (hoodieId === INFINITY_HOODIE_ID) {
      this.guardianAuraLight.color.setHex(0x22d3ee);
      this.guardianAuraLight.intensity = 0.58;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x06b6d4);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xa5f3fc);
      this.auraGroundMat.color.setHex(0x22d3ee);
      this.auraParticleMat.color.setHex(0x67e8f9);
    } else if (hoodieId === DARKNESS_HOODIE_ID) {
      this.guardianAuraLight.color.setHex(0xe11d48);
      this.guardianAuraLight.intensity = 0.56;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0xbe123c);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xfb7185);
      this.auraGroundMat.color.setHex(0xe11d48);
      this.auraParticleMat.color.setHex(0xfda4af);
    } else if (isTojiHoodie) {
      this.guardianAuraLight.color.setHex(0xe11d48);
      this.guardianAuraLight.intensity = 0.66;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0xbe123c);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xfb7185);
      this.auraGroundMat.color.setHex(0xe11d48);
      this.auraParticleMat.color.setHex(0xfda4af);
    } else if (hoodieId === SHADOW_HOODIE_ID) {
      this.guardianAuraLight.color.setHex(0xa855f7);
      this.guardianAuraLight.intensity = 0.5;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x7e22ce);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xd8b4fe);
      this.auraGroundMat.color.setHex(0xa855f7);
      this.auraParticleMat.color.setHex(0xc084fc);
    } else if (isProHoodie) {
      this.guardianAuraLight.color.setHex(0xff5a18);
      this.guardianAuraLight.intensity = 0.56;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0xff4c12);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xffce6b);
      this.auraGroundMat.color.setHex(0xff6b24);
      this.auraParticleMat.color.setHex(0xffbe5c);
    } else if (isGuardianHoodie) {
      this.guardianAuraLight.color.setHex(0x28dcff);
      this.guardianAuraLight.intensity = 0.52;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x1bdcff);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xb8f8ff);
      this.auraGroundMat.color.setHex(0x3be4ff);
      this.auraParticleMat.color.setHex(0x9cf3ff);
    } else if (isGuardianHunterHoodie) {
      this.guardianAuraLight.color.setHex(0x2699ff);
      this.guardianAuraLight.intensity = 0.44;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x1f88ff);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xa8d9ff);
      this.auraGroundMat.color.setHex(0x389bff);
      this.auraParticleMat.color.setHex(0x94cdff);
    } else if (isDefaultHeroLook) {
      this.guardianAuraLight.color.setHex(0x8b5cf6);
      this.guardianAuraLight.intensity = 0.44;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x5b21b6);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xc084fc);
      this.auraGroundMat.color.setHex(0x7c3aed);
      this.auraParticleMat.color.setHex(0xa855f7);
    } else {
      this.guardianAuraLight.color.setHex(0x7c92ff);
      this.guardianAuraLight.intensity = 0.34;
      this.auraShaderMat.uniforms.uCoreColor.value.setHex(0x6d84ff);
      this.auraShaderMat.uniforms.uEdgeColor.value.setHex(0xd0e2ff);
      this.auraGroundMat.color.setHex(0x8fa6ff);
      this.auraParticleMat.color.setHex(0xc4d8ff);
    }
    this.crownGroup.position.set(
      0,
      isDefaultHeroLook ? 0.236 : 0.258,
      isDefaultHeroLook ? 0.005 : -0.01,
    );
    this.crownGroup.visible = crownId === GUARDIAN_CROWN_ID && !isGojoOutfit;

    // Pants appearance (default hero: tailored obsidian trousers; hoodie/shirt default: charcoal cargo)
    if (pantsId === COTTON_PANTS_ID) {
      this.trouserMat.color.setHex(0x6e6250);
    } else if (pantsId === OLIVE_PANTS_ID) {
      this.trouserMat.color.setHex(0x3d4934);
    } else if (pantsId === OBSIDIAN_PANTS_ID) {
      this.trouserMat.color.setHex(0x181a1f);
    } else if (isDefaultHeroLook) {
      this.trouserMat.color.setHex(0x101117);
    } else {
      this.trouserMat.color.setHex(0x232522);
    }

    // Footwear appearance (default hero: dark tactical combat boots; hoodie/shirt default: grey & black sneakers)
    if (shoesId === LEATHER_BOOTS_ID) {
      this.sneakerUpperMat.color.setHex(0x6b452a);
      this.sneakerOverlayMat.color.setHex(0x382315);
      this.sneakerMidsoleMat.color.setHex(0x2b1e16);
      this.sneakerUpperMat.metalness = 0.08;
    } else if (shoesId === SWIFT_SHOES_ID) {
      this.sneakerUpperMat.color.setHex(0x2d6870);
      this.sneakerOverlayMat.color.setHex(0x162e33);
      this.sneakerMidsoleMat.color.setHex(0xd8d5c9);
      this.sneakerUpperMat.metalness = 0.06;
    } else if (shoesId === CITADEL_GREAVES_ID) {
      this.sneakerUpperMat.color.setHex(0x333740);
      this.sneakerOverlayMat.color.setHex(0x181a20);
      this.sneakerMidsoleMat.color.setHex(0xb89247);
      this.sneakerUpperMat.metalness = 0.45;
    } else if (isDefaultHeroLook) {
      this.sneakerUpperMat.color.setHex(0x121319);
      this.sneakerOverlayMat.color.setHex(0x0b0c10);
      this.sneakerMidsoleMat.color.setHex(0x15171e);
      this.sneakerUpperMat.metalness = 0.25;
    } else {
      this.sneakerUpperMat.color.setHex(0x7d817d);
      this.sneakerOverlayMat.color.setHex(0x181a18);
      this.sneakerMidsoleMat.color.setHex(0xa4a8a4);
      this.sneakerUpperMat.metalness = 0.04;
    }

    for (const [id, model] of Object.entries(this.swordModels)) {
      model.visible = id === swordId;
    }
    if (this.leftHandTwinBladeModel) {
      this.leftHandTwinBladeModel.visible = swordId === MUZAN_TWIN_BLADES_ID;
    }
  }

  public setLowPowerLights(disablePointLight: boolean): void {
    this.lowPowerLights = disablePointLight;
    this.guardianAuraLight.visible = !disablePointLight && this.guardianAuraLight.intensity > 0.01;
    for (const model of Object.values(this.swordModels)) {
      model.traverse((obj) => {
        if ((obj as THREE.Light).isLight && obj instanceof THREE.PointLight) {
          obj.visible = !disablePointLight;
        }
      });
    }
    this.leftHandTwinBladeModel?.traverse((obj) => {
      if ((obj as THREE.Light).isLight && obj instanceof THREE.PointLight) {
        obj.visible = !disablePointLight;
      }
    });
  }

  public getMaxComboSteps(): number {
    if (this.swordEquippedId === INFINITY_SWORD_ID) return 10;
    if (this.swordEquippedId === MUZAN_TWIN_BLADES_ID) return 10;
    if (this.swordEquippedId === IRON_CHAIN_SWORD_ID) return 4;
    if (this.swordEquippedId === DIMENSION_CUTTER_SWORD_ID) return 4;
    if (this.swordEquippedId === RAGNA_SWORD_ID) return 4;
    if (this.swordEquippedId === TOJI_CURSED_SWORD_ID) return 4;
    if (this.swordEquippedId === SASUKE_DEVELOPED_SWORD_ID) return 4;
    if (this.swordEquippedId === ELEMENTAL_SWORD_ID) return 4;
    if (this.swordEquippedId === TOTSUKA_SWORD_ID) return 4;
    if (this.swordEquippedId === GOJO_SWORD_ID) return 4;
    if (this.swordEquippedId === VOID_DESTROYER_SWORD_ID) return 2;
    return 3;
  }

  public triggerAttack(): { started: boolean; comboStep: number } {
    if (
      !this.swordEquippedId ||
      this.isDodging ||
      this.isGuardianComboActive ||
      this.isGuardianThunderActive
    ) {
      return { started: false, comboStep: this.comboStep };
    }

    if (this.isAttacking) {
      if (!this.activeSpecial && this.attackTimer > this.attackDuration * 0.24) {
        this.bufferedAttack = true;
      }
      return { started: false, comboStep: this.comboStep };
    }

    const maxSteps = this.getMaxComboSteps();
    this.startComboStep((this.comboStep % maxSteps) + 1);
    return { started: true, comboStep: this.comboStep };
  }

  private startComboStep(step: number): void {
    const isVoid = this.swordEquippedId === VOID_DESTROYER_SWORD_ID;
    const isInfinity = this.swordEquippedId === INFINITY_SWORD_ID;
    const isMuzanTwin = this.swordEquippedId === MUZAN_TWIN_BLADES_ID;
    const isIronChain = this.swordEquippedId === IRON_CHAIN_SWORD_ID;
    const isDimensionCutter = this.swordEquippedId === DIMENSION_CUTTER_SWORD_ID;
    const isRagna = this.swordEquippedId === RAGNA_SWORD_ID;
    const isTojiSword = this.swordEquippedId === TOJI_CURSED_SWORD_ID;
    const isSasukeDev = this.swordEquippedId === SASUKE_DEVELOPED_SWORD_ID;
    const isElemental = this.swordEquippedId === ELEMENTAL_SWORD_ID;
    const isTotsuka = this.swordEquippedId === TOTSUKA_SWORD_ID;
    const isGojoSword = this.swordEquippedId === GOJO_SWORD_ID;
    this.comboStep = step;
    this.isAttacking = true;
    this.activeSpecial = null;
    this.attackTimer = 0;
    this.attackDuration = isInfinity || isMuzanTwin
      ? step === 10
        ? 0.38
        : 0.25
      : isTojiSword || isGojoSword
        ? step === 4
          ? 0.38
          : 0.26
        : isElemental || isTotsuka
          ? step === 4
            ? 0.44
            : 0.3
          : isRagna
            ? step === 4
              ? 0.42
              : 0.29
            : isSasukeDev
              ? step === 4
                ? 0.44
                : 0.31
              : isIronChain
                ? step === 4
                  ? 0.56
                  : 0.42
                : isDimensionCutter
                  ? step === 4
                    ? 0.5
                    : 0.38
                  : isVoid
                    ? step === 2
                      ? 0.48
                      : 0.38
                    : step === 3
                      ? 0.5
                      : 0.36;
    this.hitCheckedThisSwing = false;
    this.bufferedAttack = false;
    this.comboResetTimer = isInfinity || isMuzanTwin
      ? 1.5
      : isIronChain || isDimensionCutter || isRagna || isTojiSword || isSasukeDev || isElemental || isTotsuka || isGojoSword
        ? 1.25
        : 1.05;
  }

  public triggerSpecialAttack(abilityId: SwordSpecialAnimId): boolean {
    if (
      !this.swordEquippedId ||
      this.isDodging ||
      this.isGuardianComboActive ||
      this.isGuardianThunderActive
    ) {
      return false;
    }
    this.isAttacking = true;
    this.activeSpecial = abilityId;
    this.attackTimer = 0;
    this.attackDuration =
      abilityId === 'infinity-ten-slash' || abilityId === 'muzan-crimson-twin-storm'
        ? 1.65
        : abilityId === 'brooks-fire-combo'
          ? 1.55
          : abilityId === 'darkness-king-combo' || abilityId === 'toji-inverted-spear'
            ? 1.25
            : abilityId === 'elemental-lightning-thunder'
              ? 1.22
              : abilityId === 'void-destroyer-cataclysm'
                ? 1.2
                : abilityId === 'odo-sovereign-slash' ||
                    abilityId === 'iron-chain-tempest' ||
                    abilityId === 'dimension-cutter-rift' ||
                    abilityId === 'ragna-heaven-inversion' ||
                    abilityId === 'totsuka-sealing-slash' ||
                    abilityId === 'gojo-limitless-slash' ||
                    abilityId === 'citadel-sss-sovereign-slash'
                  ? 1.15
                  : abilityId === 'guardian-execution'
                    ? 1.05
                    : abilityId === 'jump-combo'
                      ? 0.95
                      : abilityId === 'darkness-abyss-rend' ||
                          abilityId === 'sasuke-amaterasu-chidori'
                        ? 0.78
                        : abilityId === 'seismic-lava-smash' || abilityId === 'abyssal-void-cleave'
                          ? 0.72
                          : abilityId === 'whirlwind' || abilityId === 'shadow-phantom-strike'
                            ? 0.62
                            : abilityId === 'crimson-blood-slash' ||
                                abilityId === 'crescent-wave' ||
                                abilityId === 'katana-iaido-slash'
                              ? 0.48
                              : 0.4;
    this.hitCheckedThisSwing = false;
    this.brooksIgniteFired = false;
    this.infinityStrikeFired.fill(false);
    this.elementalThunderStrikeFired.fill(false);
    this.bufferedAttack = false;
    this.comboStep = 0;
    return true;
  }

  public triggerGuardianAnimeCombo(): boolean {
    if (
      this.hoodieEquippedId !== GUARDIAN_HOODIE_ID ||
      this.isGuardianComboActive ||
      this.isGuardianThunderActive ||
      this.isDodging
    ) {
      return false;
    }
    this.isGuardianComboActive = true;
    this.guardianComboTimer = 0;
    this.guardianStrikeFired = [false, false, false, false];
    this.isAttacking = false;
    this.activeSpecial = null;
    this.bufferedAttack = false;
    this.comboStep = 0;
    return true;
  }

  public cancelGuardianAnimeCombo(): void {
    this.isGuardianComboActive = false;
    this.guardianComboTimer = 0;
    this.visualRoot.rotation.y = 0;
  }

  public triggerGuardianThunder(): boolean {
    if (
      this.hoodieEquippedId !== GUARDIAN_HUNTER_HOODIE_ID ||
      this.isGuardianThunderActive ||
      this.isGuardianComboActive ||
      this.isDodging
    ) {
      return false;
    }
    this.isGuardianThunderActive = true;
    this.guardianThunderTimer = 0;
    this.guardianThunderStrikeFired = false;
    this.isAttacking = false;
    this.activeSpecial = null;
    this.bufferedAttack = false;
    this.comboStep = 0;
    return true;
  }

  public cancelGuardianThunder(): void {
    this.isGuardianThunderActive = false;
    this.guardianThunderTimer = 0;
    this.guardianThunderStrikeFired = false;
  }

  public getGuardianThunderState(): {
    active: boolean;
    timer: number;
    duration: number;
    stage: 'idle' | 'charge' | 'release' | 'recover';
  } {
    if (!this.isGuardianThunderActive) {
      return { active: false, timer: 0, duration: this.guardianThunderDuration, stage: 'idle' };
    }
    const t = this.guardianThunderTimer;
    const stage: 'charge' | 'release' | 'recover' =
      t < 0.44 ? 'charge' : t < 0.78 ? 'release' : 'recover';
    return { active: true, timer: t, duration: this.guardianThunderDuration, stage };
  }

  public getGuardianComboState(): {
    active: boolean;
    timer: number;
    duration: number;
    stage:
      | 'idle'
      | 'opening'
      | 'dash'
      | 'strike1'
      | 'strike2'
      | 'strike3'
      | 'aerial'
      | 'finisher'
      | 'recover';
  } {
    if (!this.isGuardianComboActive) {
      return { active: false, timer: 0, duration: this.guardianComboDuration, stage: 'idle' };
    }
    const t = this.guardianComboTimer;
    let stage:
      | 'opening'
      | 'dash'
      | 'strike1'
      | 'strike2'
      | 'strike3'
      | 'aerial'
      | 'finisher'
      | 'recover' = 'recover';
    if (t < 0.28) stage = 'opening';
    else if (t < 0.62) stage = 'dash';
    else if (t < 0.92) stage = 'strike1';
    else if (t < 1.24) stage = 'strike2';
    else if (t < 1.56) stage = 'strike3';
    else if (t < 1.86) stage = 'aerial';
    else if (t < 2.18) stage = 'finisher';
    return { active: true, timer: t, duration: this.guardianComboDuration, stage };
  }

  public getActiveSpecialState(): { id: SwordSpecialAnimId | null; progress: number } {
    if (!this.isAttacking || !this.activeSpecial) {
      return { id: null, progress: 0 };
    }
    return {
      id: this.activeSpecial,
      progress: Math.min(1, this.attackTimer / Math.max(0.01, this.attackDuration)),
    };
  }

  public getBrooksComboState(): {
    active: boolean;
    timer: number;
    duration: number;
    progress: number;
    stage: 'idle' | 'prep' | 'ignite' | 'leap' | 'thrust' | 'recover';
  } {
    if (!this.isAttacking || this.activeSpecial !== 'brooks-fire-combo') {
      return { active: false, timer: 0, duration: 1.55, progress: 0, stage: 'idle' };
    }
    const p = Math.min(1, this.attackTimer / Math.max(0.01, this.attackDuration));
    let stage: 'prep' | 'ignite' | 'leap' | 'thrust' | 'recover' = 'recover';
    if (p < 0.22) stage = 'prep';
    else if (p < 0.48) stage = 'ignite';
    else if (p < 0.7) stage = 'leap';
    else if (p < 0.84) stage = 'thrust';
    return {
      active: true,
      timer: this.attackTimer,
      duration: this.attackDuration,
      progress: p,
      stage,
    };
  }

  public consumeBrooksIgniteEvent(): boolean {
    if (!this.isAttacking || this.activeSpecial !== 'brooks-fire-combo') return false;
    const p = this.attackTimer / Math.max(0.01, this.attackDuration);
    if (p >= 0.22 && !this.brooksIgniteFired) {
      this.brooksIgniteFired = true;
      return true;
    }
    return false;
  }

  public getBrooksSwordWorldPos(out: THREE.Vector3): boolean {
    const model = this.swordModels[BROOKS_SWORD_ID];
    if (!model || !model.visible) return false;
    this.root.updateWorldMatrix(true, false);
    out.set(0, 0.56, 0);
    model.localToWorld(out);
    return true;
  }

  public triggerDodge(): boolean {
    if (this.isDodging || this.isGuardianComboActive || this.isGuardianThunderActive) return false;
    this.isDodging = true;
    this.dodgeTimer = 0;
    this.isAttacking = false;
    this.activeSpecial = null;
    this.bufferedAttack = false;
    return true;
  }

  public setSpecialBodyPose(pose: 'carried' | 'healing' | 'sitting' | null): void {
    this.specialBodyPose = pose;
  }

  public isSittingPose(): boolean {
    return this.specialBodyPose === 'sitting';
  }

  public triggerHandEat(foodColorHex = 0xd98c46): void {
    this.eatHandTimer = this.eatHandDuration;
    this.heldFoodMat.color.setHex(foodColorHex);
    this.heldFoodGroup.visible = true;
    for (const model of Object.values(this.swordModels)) {
      model.visible = false;
    }
    if (this.leftHandTwinBladeModel) {
      this.leftHandTwinBladeModel.visible = false;
    }
  }

  public resetCombatPose(): void {
    this.isAttacking = false;
    this.activeSpecial = null;
    this.bufferedAttack = false;
    this.hitCheckedThisSwing = false;
    this.brooksIgniteFired = false;
    this.infinityStrikeFired.fill(false);
    this.attackTimer = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.isDodging = false;
    this.dodgeTimer = 0;
    this.isGuardianComboActive = false;
    this.guardianComboTimer = 0;
    this.isGuardianThunderActive = false;
    this.guardianThunderTimer = 0;
    this.guardianThunderStrikeFired = false;
    this.specialBodyPose = null;
    this.playerInfinityCastTimer = 0;
    this.visualRoot.rotation.set(0, 0, 0);
  }

  public getIsAttacking(): boolean {
    return this.isAttacking || this.isGuardianComboActive || this.isGuardianThunderActive;
  }

  public getIsDodging(): boolean {
    return this.isDodging;
  }

  public getComboStep(): number {
    return this.comboStep;
  }

  public triggerLand(): void {
    this.landSquash = 1.0;
  }

  public triggerPlayerInfinityCast(): void {
    this.playerInfinityCastTimer = this.playerInfinityCastDuration;
  }

  public getInfinityFocusWorldPositions(faceOut: THREE.Vector3, handOut: THREE.Vector3): boolean {
    this.root.updateMatrixWorld(true);
    this.joints.head.getWorldPosition(faceOut);
    faceOut.y += 0.125;
    this.rightHandGroup.getWorldPosition(handOut);
    handOut.y -= 0.012;
    return true;
  }

  public setPlayerInfinityActive(active: boolean): void {
    this.playerInfinityActive = active;
    this.playerInfinityGroup.visible = active;
    if (!active) {
      this.playerInfinityCastTimer = 0;
    }
  }

  public updateAnimation(
    delta: number,
    state: MovementState,
    horizontalSpeed: number,
    verticalVel: number,
    heightAboveGround: number,
    turnVelocity = 0,
    summonCinematicElapsed: number | null = null,
  ): CharacterAnimResult {
    const dt = Math.min(delta, 0.05);
    const j = this.joints;
    let footstep = false;
    let hitWindowTriggered = false;
    let attackKind: 'normal' | 'combo' | 'special' = 'normal';
    let triggeredComboStep = this.comboStep;
    let triggeredSpecialId = this.activeSpecial;
    let guardianStrikeIndex: 0 | 1 | 2 | 3 | 4 = 0;
    let specialMultiStrikeIndex = 0;
    let thunderStrikeTriggered = false;
    let swingStarted = false;
    let swingComboStep = 0;

    this.idleTime += dt;
    this.landSquash = THREE.MathUtils.damp(this.landSquash, 0, 12, dt);

    // Natural human eyelid blinking (keep eyes wide open during Infinity cinematic cast)
    if (this.playerInfinityCastTimer > 0) {
      this.blinkProgress = 0;
      this.leftUpperLid.rotation.x = THREE.MathUtils.damp(this.leftUpperLid.rotation.x, -0.32, 18, dt);
      this.rightUpperLid.rotation.x = THREE.MathUtils.damp(this.rightUpperLid.rotation.x, -0.32, 18, dt);
    } else if (this.blinkProgress > 0) {
      this.blinkProgress += dt / 0.14;
      const blinkWave = Math.sin(Math.min(1, this.blinkProgress) * Math.PI);
      const lidX = THREE.MathUtils.lerp(-0.24, 0.36, blinkWave);
      this.leftUpperLid.rotation.x = lidX;
      this.rightUpperLid.rotation.x = lidX;
      if (this.blinkProgress >= 1) {
        this.blinkProgress = 0;
        this.blinkTimer = 2.8 + Math.random() * 2.8;
      }
    } else {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkProgress = 0.001;
      }
      const restLidX = this.isAttacking ? -0.14 : -0.24;
      this.leftUpperLid.rotation.x = THREE.MathUtils.damp(this.leftUpperLid.rotation.x, restLidX, 16, dt);
      this.rightUpperLid.rotation.x = THREE.MathUtils.damp(this.rightUpperLid.rotation.x, restLidX, 16, dt);
    }

    // Smooth turn banking & acceleration/deceleration pitch
    const speedNormRatio = THREE.MathUtils.clamp(horizontalSpeed / 7.6, 0, 1.25);
    const targetBank = THREE.MathUtils.clamp(-turnVelocity * 0.085 * speedNormRatio, -0.2, 0.2);
    this.turnBank = THREE.MathUtils.damp(this.turnBank, targetBank, 11, dt);

    const accel = (horizontalSpeed - this.prevHorizSpeed) / Math.max(dt, 0.008);
    this.prevHorizSpeed = horizontalSpeed;
    const targetAccelLean = THREE.MathUtils.clamp(accel * 0.012, -0.13, 0.15);
    this.accelLean = THREE.MathUtils.damp(this.accelLean, targetAccelLean, 10, dt);

    // Secondary damped spring motion for tactical backpack, hood cords & cargo straps
    const targetPackY = THREE.MathUtils.clamp(
      (0.93 - j.hips.position.y) * 0.36 - verticalVel * 0.004,
      -0.035,
      0.035,
    );
    const packSpringForce = (targetPackY - this.backpackBobY) * 95 - this.backpackVelY * 12;
    this.backpackVelY += packSpringForce * dt;
    this.backpackBobY = THREE.MathUtils.clamp(this.backpackBobY + this.backpackVelY * dt, -0.04, 0.04);
    if (this.backpackGroup) {
      this.backpackGroup.position.y = 0.115 + this.backpackBobY;
      this.backpackGroup.rotation.x = THREE.MathUtils.damp(
        this.backpackGroup.rotation.x,
        0.02 - this.accelLean * 0.35 + this.backpackVelY * 0.12,
        12,
        dt,
      );
      this.backpackGroup.rotation.z = THREE.MathUtils.damp(
        this.backpackGroup.rotation.z,
        -this.turnBank * 0.25,
        12,
        dt,
      );
    }
    for (let i = 0; i < this.drawstringMeshes.length; i++) {
      const cord = this.drawstringMeshes[i];
      const cordSide = i === 0 ? 1 : -1;
      const microSwing = Math.sin(this.idleTime * 2.1 + i * 1.1) * 0.008;
      cord.rotation.x = THREE.MathUtils.damp(
        cord.rotation.x,
        -Math.min(0.032, horizontalSpeed * 0.004) + this.backpackVelY * 0.06 + microSwing,
        14,
        dt,
      );
      cord.rotation.z = THREE.MathUtils.damp(
        cord.rotation.z,
        -this.turnBank * 0.1 + cordSide * 0.006,
        14,
        dt,
      );
    }
    for (let i = 0; i < this.cargoStrapMeshes.length; i++) {
      const strap = this.cargoStrapMeshes[i];
      const thighRot = strap.side === 1 ? j.leftHip.rotation.x : j.rightHip.rotation.x;
      strap.mesh.rotation.x = THREE.MathUtils.damp(
        strap.mesh.rotation.x,
        -thighRot * 0.08 + this.backpackVelY * 0.08,
        14,
        dt,
      );
      strap.mesh.rotation.z = THREE.MathUtils.damp(
        strap.mesh.rotation.z,
        strap.side * Math.min(0.032, horizontalSpeed * 0.0038 + strap.offset * 0.004) - this.turnBank * 0.09,
        14,
        dt,
      );
    }

    // Animate Ethereal Character Aura (shader wisps, ground halo ring & rising energy particles)
    {
      const targetAuraBoost =
        this.isAttacking || this.isGuardianComboActive || this.isGuardianThunderActive
          ? 1.55
          : state === 'run' || this.isDodging
            ? 1.32
            : state === 'walk' || state === 'jump'
              ? 1.15
              : 1.0;
      this.auraActivityBoost = THREE.MathUtils.damp(this.auraActivityBoost, targetAuraBoost, 8, dt);
      const pulse = 0.92 + Math.sin(this.idleTime * 2.5) * 0.08;
      this.auraShaderMat.uniforms.uTime.value = this.idleTime;
      this.auraShaderMat.uniforms.uIntensity.value = this.auraActivityBoost * pulse;

      const airFade = THREE.MathUtils.clamp(1 - Math.max(0, heightAboveGround) * 0.28, 0.15, 1.0);
      this.auraGroundMesh.rotation.y = this.idleTime * 0.36;
      const ringScale = (1.0 + Math.sin(this.idleTime * 2.2) * 0.04) * (0.94 + 0.08 * this.auraActivityBoost);
      this.auraGroundMesh.scale.setScalar(ringScale);
      this.auraGroundMat.opacity = (0.36 + 0.12 * this.auraActivityBoost) * pulse * airFade;

      if (
        this.hoodieEquippedId !== GUARDIAN_HOODIE_ID &&
        this.hoodieEquippedId !== GUARDIAN_HUNTER_HOODIE_ID &&
        this.hoodieEquippedId !== PRO_HOODIE_ID &&
        this.hoodieEquippedId !== DARKNESS_KING_HOODIE_ID &&
        this.hoodieEquippedId !== ASTRAL_TITAN_HOODIE_ID
      ) {
        this.guardianAuraLight.intensity = THREE.MathUtils.damp(
          this.guardianAuraLight.intensity,
          (0.32 + Math.sin(this.idleTime * 2.5) * 0.06) * this.auraActivityBoost,
          10,
          dt,
        );
        this.guardianAuraLight.visible = !this.lowPowerLights && this.guardianAuraLight.intensity > 0.01;
      } else if (
        this.hoodieEquippedId === DARKNESS_KING_HOODIE_ID ||
        this.hoodieEquippedId === ASTRAL_TITAN_HOODIE_ID
      ) {
        const comboActive =
          this.isAttacking &&
          (this.activeSpecial === 'darkness-king-combo' ||
            this.activeSpecial === 'void-destroyer-cataclysm');
        this.guardianAuraLight.intensity = THREE.MathUtils.damp(
          this.guardianAuraLight.intensity,
          (comboActive ? 2.4 : 0.78 + Math.sin(this.idleTime * 3.4) * 0.14) * this.auraActivityBoost,
          10,
          dt,
        );
        this.guardianAuraLight.visible = !this.lowPowerLights && this.guardianAuraLight.intensity > 0.01;
        this.auraShaderMat.uniforms.uIntensity.value =
          this.auraActivityBoost * (comboActive ? 1.85 : 1.44) * pulse;
      }

      const pAttr = this.auraParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.auraParticleSeeds.length; i++) {
        const s = this.auraParticleSeeds[i];
        const cycle = (this.idleTime * s.speed * (0.85 + 0.25 * this.auraActivityBoost) + s.phase) % 1.9;
        const tNorm = cycle / 1.9;
        const a = s.angle + this.idleTime * 0.65 + tNorm * 1.4;
        const r = s.radius * (0.85 + Math.sin(tNorm * Math.PI) * 0.32);
        const y = 0.14 + tNorm * 1.92;
        this.auraParticlePositions[i * 3] = Math.cos(a) * r;
        this.auraParticlePositions[i * 3 + 1] = y;
        this.auraParticlePositions[i * 3 + 2] = Math.sin(a) * r;
      }
      pAttr.needsUpdate = true;
      this.auraParticleMat.opacity = (0.68 + 0.18 * this.auraActivityBoost) * pulse;
    }

    // Animate Player INFINITY spatial barrier dome & rings when active
    if (this.playerInfinityActive) {
      this.playerInfinityGroup.visible = true;
      const infPulse = 1 + Math.sin(this.idleTime * 5.2) * 0.045;
      this.playerInfinitySphere.scale.setScalar(infPulse);
      this.playerInfinitySphere.rotation.y += dt * 0.95;
      this.playerInfinityRing.rotation.z -= dt * 2.2;
      this.playerInfinityRing.rotation.y += dt * 1.1;
      this.playerInfinityGroundRing.scale.setScalar(1 + Math.sin(this.idleTime * 4.4) * 0.08);
      this.auraShaderMat.uniforms.uIntensity.value *= 1.45;
    }

    // Update Guardian Hoodie reactive lighting & orbiting blue energy motes
    if (this.hoodieEquippedId === GUARDIAN_HOODIE_ID) {
      const gState = this.getGuardianComboState();
      let targetBoost = 1.15 + Math.sin(this.idleTime * 2.4) * 0.14;
      let targetLight = 0.42 + Math.sin(this.idleTime * 2.4) * 0.1;
      let moteSpeed = 1.4;
      if (gState.active) {
        if (gState.stage === 'opening') {
          targetBoost = 2.4;
          targetLight = 1.8;
          moteSpeed = 4.2;
        } else if (gState.stage === 'dash') {
          targetBoost = 2.8;
          targetLight = 2.2;
          moteSpeed = 7.5;
        } else if (
          gState.stage === 'strike1' ||
          gState.stage === 'strike2' ||
          gState.stage === 'strike3'
        ) {
          targetBoost = 3.2;
          targetLight = 2.6;
          moteSpeed = 8.5;
        } else if (gState.stage === 'aerial' || gState.stage === 'finisher') {
          targetBoost = 4.0;
          targetLight = 3.6;
          moteSpeed = 11.0;
        } else {
          targetBoost = 1.8;
          targetLight = 1.0;
          moteSpeed = 3.0;
        }
      }
      this.guardianEnergyBoost = THREE.MathUtils.damp(this.guardianEnergyBoost, targetBoost, 10, dt);
      this.equipMaterials.guardianHoodieCyanGlow.emissiveIntensity = this.guardianEnergyBoost;
      this.guardianAuraLight.intensity = THREE.MathUtils.damp(
        this.guardianAuraLight.intensity,
        targetLight,
        10,
        dt,
      );
      this.guardianAuraLight.visible = !this.lowPowerLights && this.guardianAuraLight.intensity > 0.01;

      for (let i = 0; i < this.guardianMotes.length; i++) {
        const m = this.guardianMotes[i];
        const a = m.angleOffset + this.idleTime * moteSpeed;
        const r = m.radius + (gState.active ? 0.16 : 0);
        m.mesh.position.set(
          Math.cos(a) * r,
          m.heightOffset + Math.sin(this.idleTime * 3.2 + i) * 0.08,
          Math.sin(a) * r,
        );
        m.mesh.rotation.y = a * 2;
        m.mesh.scale.setScalar(gState.active ? 1.45 : 0.9);
      }
    } else if (this.hoodieEquippedId === GUARDIAN_HUNTER_HOODIE_ID) {
      const tState = this.getGuardianThunderState();
      const execActive = this.isAttacking && this.activeSpecial === 'guardian-execution';
      let targetBoost = 1.1 + Math.sin(this.idleTime * 4.6) * 0.22;
      let targetLight = 0.36 + Math.sin(this.idleTime * 4.6) * 0.1;
      let moteSpeed = 2.5;
      if (tState.active) {
        if (tState.stage === 'charge') {
          targetBoost = 3.2;
          targetLight = 2.6;
          moteSpeed = 10.5;
        } else if (tState.stage === 'release') {
          targetBoost = 4.2;
          targetLight = 3.8;
          moteSpeed = 13.0;
        } else {
          targetBoost = 1.6;
          targetLight = 0.9;
          moteSpeed = 4.5;
        }
      } else if (execActive) {
        targetBoost = 2.6;
        targetLight = 1.9;
        moteSpeed = 7.2;
      }
      this.hunterEnergyBoost = THREE.MathUtils.damp(this.hunterEnergyBoost, targetBoost, 12, dt);
      this.equipMaterials.guardianHunterBlueTrim.emissiveIntensity = this.hunterEnergyBoost;
      this.guardianAuraLight.intensity = THREE.MathUtils.damp(
        this.guardianAuraLight.intensity,
        targetLight,
        12,
        dt,
      );
      this.guardianAuraLight.visible = !this.lowPowerLights && this.guardianAuraLight.intensity > 0.01;

      for (let i = 0; i < this.hunterElectricMotes.length; i++) {
        const m = this.hunterElectricMotes[i];
        const a = m.angleOffset + this.idleTime * moteSpeed;
        const r =
          tState.active && tState.stage === 'charge'
            ? m.radius * 0.72
            : m.radius + Math.sin(this.idleTime * 9 + i * 2) * 0.035;
        const flicker = 0.72 + Math.abs(Math.sin(this.idleTime * 14 + i * 1.7)) * 0.55;
        m.mesh.position.set(
          Math.cos(a) * r,
          m.heightOffset + Math.sin(this.idleTime * 5.8 + i) * 0.09,
          Math.sin(a) * r,
        );
        m.mesh.rotation.set(a * 1.7, a * 2.3, i);
        m.mesh.scale.setScalar((tState.active ? 1.55 : 0.88) * flicker);
      }
    } else if (this.hoodieEquippedId === PRO_HOODIE_ID) {
      const brooksState = this.getBrooksComboState();
      const targetTrimBoost = brooksState.active
        ? brooksState.stage === 'ignite' || brooksState.stage === 'leap' || brooksState.stage === 'thrust'
          ? 2.8
          : 1.9
        : 1.3 + Math.sin(this.idleTime * 4.2) * 0.25;
      const targetAuraLight = brooksState.active ? 2.4 : 0.48 + Math.sin(this.idleTime * 4.2) * 0.14;
      this.equipMaterials.proHoodieFlameTrim.emissiveIntensity = THREE.MathUtils.damp(
        this.equipMaterials.proHoodieFlameTrim.emissiveIntensity,
        targetTrimBoost,
        12,
        dt,
      );
      this.guardianAuraLight.intensity = THREE.MathUtils.damp(
        this.guardianAuraLight.intensity,
        targetAuraLight,
        12,
        dt,
      );
      this.guardianAuraLight.visible = !this.lowPowerLights && this.guardianAuraLight.intensity > 0.01;

      for (let i = 0; i < this.proHoodieFlameTongues.length; i++) {
        const ft = this.proHoodieFlameTongues[i];
        const flicker = 0.85 + Math.sin(this.idleTime * 11 + ft.phase) * 0.35;
        ft.mesh.scale.set(
          0.9 + Math.cos(this.idleTime * 9 + ft.phase) * 0.16,
          flicker * (brooksState.active ? 1.45 : 1.0),
          0.9,
        );
        ft.mesh.position.y = ft.baseY + Math.sin(this.idleTime * 7 + ft.phase) * 0.04;
        ft.mesh.rotation.z = Math.sin(this.idleTime * 12 + ft.phase) * 0.25;
      }

      const emberSpeed = brooksState.active ? 6.5 : 2.1;
      for (let i = 0; i < this.proHoodieEmberMotes.length; i++) {
        const m = this.proHoodieEmberMotes[i];
        const a = m.angleOffset + this.idleTime * emberSpeed;
        const rise = ((this.idleTime * 0.48 + i * 0.19) % 1) * 0.42;
        m.mesh.position.set(
          Math.cos(a) * m.radius,
          m.heightOffset + rise,
          Math.sin(a) * m.radius,
        );
        m.mesh.rotation.set(a * 1.5, a * 2.2, i);
        m.mesh.scale.setScalar((1 - rise * 1.1) * (brooksState.active ? 1.45 : 0.95));
      }
    }

    // Live Brooks Fire Sword, Darkness King Sword, ODO Sovereign Blade, Void Destroyer, Infinity, Shadow & Dimension Cutter animation
    const brooksSword = this.swordModels[BROOKS_SWORD_ID];
    const darknessSword = this.swordModels[DARKNESS_KING_SWORD_ID];
    const odoSword = this.swordModels[ODO_SWORD_ID];
    const voidSword = this.swordModels[VOID_DESTROYER_SWORD_ID];
    const shadowSword = this.swordModels[SHADOW_SWORD_ID];
    const infinitySword = this.swordModels[INFINITY_SWORD_ID];
    const dimensionSword = this.swordModels[DIMENSION_CUTTER_SWORD_ID];
    const ironChainSword = this.swordModels[IRON_CHAIN_SWORD_ID];
    const gojoSword = this.swordModels[GOJO_SWORD_ID];
    const activeFlameSword =
      gojoSword && gojoSword.visible
        ? gojoSword
        : dimensionSword && dimensionSword.visible
        ? dimensionSword
        : infinitySword && infinitySword.visible
          ? infinitySword
          : shadowSword && shadowSword.visible
            ? shadowSword
            : voidSword && voidSword.visible
              ? voidSword
              : odoSword && odoSword.visible
                ? odoSword
                : darknessSword && darknessSword.visible
                  ? darknessSword
                  : brooksSword && brooksSword.visible
                    ? brooksSword
                    : null;
    if (activeFlameSword) {
      const odoHalo = activeFlameSword.userData.odoHaloRing as THREE.Mesh | undefined;
      if (odoHalo) {
        odoHalo.rotation.z += dt * (this.isAttacking ? 9.5 : 3.0);
        odoHalo.rotation.x = Math.sin(this.idleTime * 3.4) * 0.28;
      }
      const lightningArcs = activeFlameSword.userData.voidLightningArcs as THREE.Mesh[] | undefined;
      if (lightningArcs) {
        const sparkRate = this.isAttacking ? 34 : 19;
        for (let i = 0; i < lightningArcs.length; i++) {
          const bolt = lightningArcs[i];
          const phase = (bolt.userData.phase as number) ?? i;
          const side = (bolt.userData.side as number) ?? 1;
          const baseY = (bolt.userData.baseY as number) ?? 0.5;
          const flicker = Math.sin(this.idleTime * sparkRate + phase * 3.7);
          bolt.visible = flicker > -0.35 || this.isAttacking;
          bolt.position.x = side * (0.044 + Math.abs(flicker) * 0.028);
          bolt.position.y = baseY + Math.cos(this.idleTime * 24 + phase) * 0.025;
          bolt.rotation.z = side * (0.45 + flicker * 0.42);
          bolt.scale.set(
            0.85 + Math.abs(flicker) * 0.55,
            0.75 + Math.abs(Math.cos(this.idleTime * 29 + phase)) * 0.6,
            0.85 + Math.abs(flicker) * 0.55,
          );
        }
      }
      const brooksState = this.getBrooksComboState();
      const darknessComboActive =
        (activeFlameSword === darknessSword &&
          this.isAttacking &&
          this.activeSpecial === 'darkness-king-combo') ||
        (activeFlameSword === odoSword &&
          this.isAttacking &&
          this.activeSpecial === 'odo-sovereign-slash') ||
        (activeFlameSword === voidSword &&
          this.isAttacking &&
          (this.activeSpecial === 'void-destroyer-cataclysm' || this.comboStep === 2));
      const blazeBoost = darknessComboActive
        ? 2.75
        : brooksState.active
          ? brooksState.stage === 'ignite'
            ? 2.2
            : brooksState.stage === 'leap' || brooksState.stage === 'thrust'
              ? 2.8
              : 1.5
          : 1.0;
      this.brooksFireEnergyBoost = THREE.MathUtils.damp(this.brooksFireEnergyBoost, blazeBoost, 12, dt);
      this.equipMaterials.brooksFireCore.emissiveIntensity =
        2.55 * this.brooksFireEnergyBoost + Math.sin(this.idleTime * 14) * 0.35;
      this.equipMaterials.brooksFlameOuter.emissiveIntensity =
        1.75 * this.brooksFireEnergyBoost + Math.cos(this.idleTime * 12) * 0.28;
      this.equipMaterials.darknessFlameRed.emissiveIntensity =
        2.3 * this.brooksFireEnergyBoost + Math.sin(this.idleTime * 15) * 0.35;
      this.equipMaterials.darknessFlamePurple.emissiveIntensity =
        2.15 * this.brooksFireEnergyBoost + Math.cos(this.idleTime * 13) * 0.32;

      const flameFins = activeFlameSword.userData.brooksFlameFins as THREE.Mesh[] | undefined;
      if (flameFins) {
        for (let i = 0; i < flameFins.length; i++) {
          const fin = flameFins[i];
          const phase = (fin.userData.phase as number) ?? 0;
          const side = (fin.userData.side as number) ?? 0;
          const baseX = (fin.userData.baseX as number) ?? 0;
          const flick = 0.8 + Math.sin(this.idleTime * 15 + phase) * 0.35;
          fin.scale.set(
            (0.9 + Math.cos(this.idleTime * 11 + phase) * 0.18) * (0.85 + 0.25 * this.brooksFireEnergyBoost),
            flick * this.brooksFireEnergyBoost,
            1.0,
          );
          fin.position.x = baseX + Math.sin(this.idleTime * 13 + phase) * 0.005 * (side === 0 ? 0.5 : side);
          fin.rotation.z = side * -0.45 + Math.sin(this.idleTime * 16 + phase) * 0.16;
        }
      }

      const embers = activeFlameSword.userData.brooksEmbers as THREE.Mesh[] | undefined;
      if (embers) {
        for (let i = 0; i < embers.length; i++) {
          const ember = embers[i];
          const baseY = (ember.userData.baseY as number) ?? 0.3;
          const angle = ((ember.userData.angle as number) ?? 0) + this.idleTime * (1.8 * this.brooksFireEnergyBoost);
          const speed = (ember.userData.speed as number) ?? 1.8;
          const driftY = (this.idleTime * speed * 0.22) % 0.28;
          const r =
            (0.048 + Math.sin(this.idleTime * 7 + i) * 0.018) *
            (brooksState.active || darknessComboActive ? 1.5 : 1.0);
          ember.position.set(Math.cos(angle) * r, baseY + driftY, Math.sin(angle) * r);
          ember.scale.setScalar((1.05 - driftY * 1.9) * (0.85 + 0.3 * this.brooksFireEnergyBoost));
        }
      }

      const fireLight = activeFlameSword.userData.brooksFireLight as THREE.PointLight | undefined;
      if (fireLight) {
        fireLight.intensity =
          (2.2 + Math.sin(this.idleTime * 19) * 0.45) *
          (brooksState.active || darknessComboActive ? 2.15 : 1.0);
        fireLight.distance = brooksState.active || darknessComboActive ? 7.5 : 4.8;
      }
      const redLight = activeFlameSword.userData.darknessRedLight as THREE.PointLight | undefined;
      if (redLight) {
        redLight.intensity =
          (2.0 + Math.cos(this.idleTime * 17) * 0.45) * (darknessComboActive ? 2.1 : 1.0);
        redLight.distance = darknessComboActive ? 7.2 : 4.8;
      }
    }

    // Dynamic articulated Iron Chain links & spiked iron flail head physics
    if (ironChainSword && ironChainSword.visible) {
      const chainJoints = ironChainSword.userData.chainJoints as THREE.Group[] | undefined;
      const ironHead = ironChainSword.userData.ironHead as THREE.Group | undefined;
      if (chainJoints && chainJoints.length > 0) {
        const atkRatio = this.isAttacking
          ? Math.min(1, this.attackTimer / Math.max(0.01, this.attackDuration))
          : 0;
        const whipForce = this.isAttacking ? Math.sin(atkRatio * Math.PI) : 0;
        for (let ci = 0; ci < chainJoints.length; ci++) {
          const joint = chainJoints[ci];
          const normIdx = ci / chainJoints.length;
          if (this.isAttacking) {
            const wavePhase = atkRatio * Math.PI * 3.5 - normIdx * 1.4;
            const bendX =
              this.activeSpecial === 'iron-chain-tempest'
                ? Math.cos(wavePhase) * 0.14 * whipForce
                : (this.comboStep === 4 ? 0.18 : 0.08) * Math.sin(wavePhase) * whipForce;
            const bendZ =
              this.activeSpecial === 'iron-chain-tempest'
                ? 0.08 * whipForce
                : (this.comboStep % 2 === 0 ? -0.14 : 0.14) * Math.cos(wavePhase) * whipForce;
            joint.rotation.x = THREE.MathUtils.damp(joint.rotation.x, bendX, 18, dt);
            joint.rotation.z = THREE.MathUtils.damp(joint.rotation.z, bendZ, 18, dt);
          } else {
            const moveLag = THREE.MathUtils.clamp(horizontalSpeed * 0.04, 0, 0.24);
            const swayX = (0.11 + moveLag * 0.45) * (1 - normIdx * 0.35) + Math.sin(this.idleTime * 2.4 - normIdx * 0.9) * 0.04;
            const swayZ = Math.cos(this.idleTime * 1.9 - normIdx * 0.8) * 0.045;
            joint.rotation.x = THREE.MathUtils.damp(joint.rotation.x, swayX, 10, dt);
            joint.rotation.z = THREE.MathUtils.damp(joint.rotation.z, swayZ, 10, dt);
          }
        }
        if (ironHead) {
          ironHead.rotation.y += dt * (this.isAttacking ? 12.0 : 1.2);
          ironHead.rotation.x = this.isAttacking ? Math.sin(this.idleTime * 18) * 0.25 : 0;
        }
      }
    }

    if (!this.isAttacking && this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    // Ground-projected contact shadow
    const clampedAir = Math.max(0, heightAboveGround);
    const shadowScale = THREE.MathUtils.clamp(1 - clampedAir * 0.16, 0.44, 1.0);
    this.contactShadow.scale.setScalar(1.16 * shadowScale);
    this.contactShadow.position.y = -clampedAir + 0.025;
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity =
      0.5 * THREE.MathUtils.clamp(1 - clampedAir * 0.25, 0.12, 1.0);

    // Subtle combat eyebrow furrow expression
    const browTargetTilt = this.isAttacking ? -0.18 : 0.05;
    const browTargetY = this.isAttacking ? 0.129 : 0.133;
    this.leftEyebrow.rotation.z = THREE.MathUtils.damp(this.leftEyebrow.rotation.z, browTargetTilt, 14, dt);
    this.rightEyebrow.rotation.z = THREE.MathUtils.damp(this.rightEyebrow.rotation.z, -browTargetTilt, 14, dt);
    this.leftEyebrow.position.y = THREE.MathUtils.damp(this.leftEyebrow.position.y, browTargetY, 14, dt);
    this.rightEyebrow.position.y = THREE.MathUtils.damp(this.rightEyebrow.position.y, browTargetY, 14, dt);

    // Reset visualRoot spin & smooth banking
    const allowTurnBank =
      !this.isDodging &&
      !this.isGuardianComboActive &&
      (!this.isAttacking || this.activeSpecial !== 'whirlwind');
    this.visualRoot.rotation.z = THREE.MathUtils.damp(
      this.visualRoot.rotation.z,
      allowTurnBank ? this.turnBank : 0,
      14,
      dt,
    );
    if (summonCinematicElapsed === null && (!this.isAttacking || this.activeSpecial !== 'whirlwind') && !this.isGuardianComboActive) {
      while (this.visualRoot.rotation.y > Math.PI) this.visualRoot.rotation.y -= Math.PI * 2;
      while (this.visualRoot.rotation.y < -Math.PI) this.visualRoot.rotation.y += Math.PI * 2;
      this.visualRoot.rotation.y = THREE.MathUtils.damp(this.visualRoot.rotation.y, 0, 18, dt);
    }

    // 0-rescue. AUTOMATIC RESCUE CARRIED / HEALING POSES
    if (this.specialBodyPose === 'carried') {
      const sway = Math.sin(this.idleTime * 5.2) * 0.06;
      this.visualRoot.rotation.y = THREE.MathUtils.damp(this.visualRoot.rotation.y, 0, 14, dt);
      this.visualRoot.rotation.z = THREE.MathUtils.damp(this.visualRoot.rotation.z, sway, 10, dt);
      j.chest.scale.set(1, 1, 1);

      // Suspended in flying shadow talons: raised bracing arms & tucked knees
      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, 12, dt);
      j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.86, 12, dt);
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0, 12, dt);
      j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, 0.22, 12, dt);
      j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, 0, 12, dt);
      j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, sway * 0.6, 10, dt);
      j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, 0.14, 10, dt);
      j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, Math.sin(this.idleTime * 2.1) * 0.12, 8, dt);

      j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -2.35, 14, dt);
      j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.18, 14, dt);
      j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.34, 14, dt);
      j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.78, 14, dt);

      j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, -2.32, 14, dt);
      j.leftShoulder.rotation.y = THREE.MathUtils.damp(j.leftShoulder.rotation.y, -0.18, 14, dt);
      j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.34, 14, dt);
      j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.76, 14, dt);

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.46 + sway, 12, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.72, 12, dt);
      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, -0.38 - sway, 12, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.65, 12, dt);

      this.updateDefaultHeroCoatPhysics(dt, horizontalSpeed, heightAboveGround);
      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'normal',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    if (this.specialBodyPose === 'healing') {
      const breath = Math.sin(this.idleTime * 2.8);
      this.visualRoot.rotation.y = THREE.MathUtils.damp(this.visualRoot.rotation.y, 0, 12, dt);
      this.visualRoot.rotation.z = THREE.MathUtils.damp(this.visualRoot.rotation.z, 0, 12, dt);
      j.chest.scale.set(1 + breath * 0.025, 1, 1 + breath * 0.025);

      // Dark sanctuary energy absorption stance (grounded kneeling-ready focus)
      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, 10, dt);
      j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.88 + breath * 0.02, 10, dt);
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0, 10, dt);
      j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, -0.08 + breath * 0.03, 10, dt);
      j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, 0, 10, dt);
      j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, 0, 10, dt);
      j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, -0.18, 10, dt);
      j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, 0, 10, dt);

      j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -0.48, 10, dt);
      j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.25, 10, dt);
      j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.58 - breath * 0.05, 10, dt);
      j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.68, 10, dt);

      j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, -0.48, 10, dt);
      j.leftShoulder.rotation.y = THREE.MathUtils.damp(j.leftShoulder.rotation.y, -0.25, 10, dt);
      j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.58 + breath * 0.05, 10, dt);
      j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.68, 10, dt);

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.16, 10, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.28, 10, dt);
      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0.14, 10, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.24, 10, dt);

      this.updateDefaultHeroCoatPhysics(dt, horizontalSpeed, heightAboveGround);
      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'normal',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    if (this.eatHandTimer > 0) {
      this.eatHandTimer = Math.max(0, this.eatHandTimer - dt);
      this.heldFoodGroup.visible = this.eatHandTimer > 0;
      const p = 1 - this.eatHandTimer / this.eatHandDuration;
      this.heldFoodGroup.scale.setScalar(Math.max(0.28, 1 - p * 0.62));
      if (this.eatHandTimer <= 0) {
        this.heldFoodGroup.visible = false;
        this.heldFoodGroup.scale.setScalar(1);
        for (const [id, model] of Object.entries(this.swordModels)) {
          model.visible = id === this.swordEquippedId;
        }
        if (this.leftHandTwinBladeModel) {
          this.leftHandTwinBladeModel.visible = this.swordEquippedId === MUZAN_TWIN_BLADES_ID;
        }
      }
    }

    if (this.specialBodyPose === 'sitting') {
      const breath = Math.sin(this.idleTime * 2.1);
      this.visualRoot.rotation.y = THREE.MathUtils.damp(this.visualRoot.rotation.y, 0, 14, dt);
      this.visualRoot.rotation.z = THREE.MathUtils.damp(this.visualRoot.rotation.z, 0, 14, dt);
      j.chest.scale.set(1 + breath * 0.015, 1, 1 + breath * 0.015);

      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, 14, dt);
      j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.56, 14, dt);
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0, 14, dt);
      j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, -0.09 + breath * 0.012, 12, dt);
      j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, 0, 12, dt);
      j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, 0, 12, dt);

      j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, -0.45, 12, dt);
      j.leftShoulder.rotation.y = THREE.MathUtils.damp(j.leftShoulder.rotation.y, -0.18, 12, dt);
      j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.22, 12, dt);
      j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.82, 12, dt);

      if (this.eatHandTimer > 0) {
        const eatCycle = Math.sin(((this.eatHandDuration - this.eatHandTimer) / this.eatHandDuration) * Math.PI * 5);
        const biteWave = 0.5 + 0.5 * eatCycle;
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -1.25 - biteWave * 0.28, 16, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.42, 16, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, 0.15, 16, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -1.58 - biteWave * 0.25, 16, dt);
        this.rightHandSocket.rotation.x = THREE.MathUtils.damp(this.rightHandSocket.rotation.x, Math.PI * 0.12, 16, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, 0.14 + Math.abs(eatCycle) * 0.08, 16, dt);
        j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, -0.08, 12, dt);
      } else {
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -0.45, 12, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.18, 12, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.22, 12, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.82, 12, dt);
        this.rightHandSocket.rotation.x = THREE.MathUtils.damp(this.rightHandSocket.rotation.x, Math.PI * 0.44, 14, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, -0.02 + breath * 0.015, 8, dt);
        j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, Math.sin(this.idleTime * 0.5) * 0.12, 8, dt);
      }

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -1.46, 14, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 1.48, 14, dt);
      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, -1.46, 14, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 1.48, 14, dt);

      this.updateDefaultHeroCoatPhysics(dt, horizontalSpeed, heightAboveGround);
      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'normal',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    // 0-summon. FOUNDING TITAN SUMMONING POSE ("Arise" -> Arm Extension -> Colossus Watch)
    if (summonCinematicElapsed !== null) {
      const st = Math.max(0, summonCinematicElapsed);
      this.visualRoot.rotation.y = THREE.MathUtils.damp(this.visualRoot.rotation.y, 0, 14, dt);
      j.chest.scale.set(1, 1, 1);

      if (st < 2.35) {
        // Beat 1 & 2 (0.00-2.35s): Focused "Arise" command stance, right hand raised toward chest/face
        const ease = 1 - Math.pow(1 - Math.min(1, st / 0.55), 3);
        j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, 10, dt);
        j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.91, 10, dt);
        j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, -0.14 * ease, 10, dt);
        j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, 0.06, 10, dt);
        j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, -0.16 * ease, 10, dt);
        j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, 0, 10, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, st < 0.7 ? 0.12 : -0.05, 10, dt);
        j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, 0.14 * ease, 10, dt);

        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -1.28 * ease, 12, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, -0.22 * ease, 12, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.16, 12, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.78 * ease, 12, dt);

        j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, 0.12, 10, dt);
        j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.16, 10, dt);
        j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.28, 10, dt);

        j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.08, 10, dt);
        j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.16, 10, dt);
        j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0.06, 10, dt);
        j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.12, 10, dt);
      } else if (st < 3.85) {
        // Beat 3 (2.35-3.85s): Forward step & arm thrust straight into the summoning vortex
        const p = Math.min(1, (st - 2.35) / 0.42);
        const thrust = 1 - Math.pow(1 - p, 3);
        j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.87, 12, dt);
        j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0.12 * thrust, 12, dt);
        j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, 0.16 * thrust, 12, dt);
        j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, 0.22 * thrust, 12, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, -0.08, 12, dt);
        j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, -0.18 * thrust, 12, dt);

        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -1.56, 14, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.06, 14, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.06, 14, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.08, 14, dt);

        j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, 0.34, 12, dt);
        j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.24, 12, dt);
        j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.42, 12, dt);

        j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.22, 12, dt);
        j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.36, 12, dt);
        j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0.18, 12, dt);
        j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.22, 12, dt);
      } else {
        // Beat 4 & 5 (3.85-6.85s): Brace as the Founding Titan rises & unleashes its scream
        const isSettle = st >= 6.2;
        j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, isSettle ? 0.93 : 0.89, 8, dt);
        j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0, 8, dt);
        j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, isSettle ? 0.02 : -0.06, 8, dt);
        j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, 0, 8, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, isSettle ? 0 : -0.22, 8, dt);
        j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, 0, 8, dt);

        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, isSettle ? -0.22 : -0.52, 8, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0, 8, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.18, 8, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.58, 8, dt);

        j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, 0.08, 8, dt);
        j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.18, 8, dt);
        j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.25, 8, dt);

        j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.05, 8, dt);
        j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.08, 8, dt);
        j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0.04, 8, dt);
        j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.08, 8, dt);
      }

      this.updateDefaultHeroCoatPhysics(dt, horizontalSpeed, heightAboveGround);
      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'normal',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    // 0. GUARDIAN ANIME COMBO Cinematic Multi-Strike Sequence
    if (this.isGuardianComboActive) {
      this.guardianComboTimer += dt;
      const gt = this.guardianComboTimer;

      if (gt >= 0.72 && !this.guardianStrikeFired[0]) {
        this.guardianStrikeFired[0] = true;
        guardianStrikeIndex = 1;
      } else if (gt >= 1.04 && !this.guardianStrikeFired[1]) {
        this.guardianStrikeFired[1] = true;
        guardianStrikeIndex = 2;
      } else if (gt >= 1.36 && !this.guardianStrikeFired[2]) {
        this.guardianStrikeFired[2] = true;
        guardianStrikeIndex = 3;
      } else if (gt >= 1.96 && !this.guardianStrikeFired[3]) {
        this.guardianStrikeFired[3] = true;
        guardianStrikeIndex = 4;
      }

      if (gt < 0.28) {
        const p = gt / 0.28;
        j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.78, p);
        j.spine.rotation.x = 0.42 * p;
        j.chest.rotation.y = -0.38 * p;
        j.rightShoulder.rotation.set(0.35 * p, -0.45 * p, -0.35);
        j.rightElbow.rotation.x = -0.95;
        j.leftShoulder.rotation.set(-0.5 * p, 0, 0.35);
        j.leftHip.rotation.x = -0.58 * p;
        j.leftKnee.rotation.x = 0.92 * p;
        j.rightHip.rotation.x = 0.36 * p;
        j.rightKnee.rotation.x = 0.54 * p;
      } else if (gt < 0.62) {
        const p = (gt - 0.28) / 0.34;
        j.hips.position.y = 0.8;
        j.spine.rotation.x = 0.56;
        j.chest.rotation.y = -0.25;
        j.rightShoulder.rotation.set(0.75, -0.25, -0.28);
        j.rightElbow.rotation.x = -0.7;
        j.leftShoulder.rotation.set(0.65, 0, 0.22);
        j.leftHip.rotation.x = -0.45 - Math.sin(p * Math.PI * 2) * 0.35;
        j.leftKnee.rotation.x = 0.85;
        j.rightHip.rotation.x = 0.45 + Math.sin(p * Math.PI * 2) * 0.35;
        j.rightKnee.rotation.x = 0.65;
      } else if (gt < 0.92) {
        const p = (gt - 0.62) / 0.3;
        const ease = 1 - Math.pow(1 - p, 3);
        j.hips.position.y = 0.88;
        j.spine.rotation.x = THREE.MathUtils.lerp(0.35, -0.05, ease);
        j.chest.rotation.y = THREE.MathUtils.lerp(-0.55, 0.62, ease);
        j.rightShoulder.rotation.set(
          THREE.MathUtils.lerp(-0.2, -2.05, ease),
          THREE.MathUtils.lerp(-0.6, 0.7, ease),
          -0.35,
        );
        j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.8, -0.22, ease);
        j.leftShoulder.rotation.set(-0.4, 0, 0.4);
      } else if (gt < 1.24) {
        const p = (gt - 0.92) / 0.32;
        const ease = 1 - Math.pow(1 - p, 3);
        this.visualRoot.rotation.y = ease * Math.PI * 2;
        j.hips.position.y = 0.9;
        j.spine.rotation.x = 0.18;
        j.chest.rotation.y = THREE.MathUtils.lerp(0.65, -0.7, ease);
        j.rightShoulder.rotation.set(-1.15, THREE.MathUtils.lerp(0.85, -1.1, ease), -0.95);
        j.rightElbow.rotation.x = -0.18;
      } else if (gt < 1.56) {
        const p = (gt - 1.24) / 0.32;
        this.visualRoot.rotation.y = 0;
        const thrust = Math.sin(p * Math.PI);
        j.hips.position.y = 0.86;
        j.spine.rotation.x = 0.34 * thrust;
        j.chest.rotation.y = -0.35 * thrust;
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, -1.55, thrust), 0.15, -0.1);
        j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.7, -0.06, thrust);
        j.leftShoulder.rotation.set(0.45 * thrust, 0, 0.3);
      } else if (gt < 1.86) {
        const p = (gt - 1.56) / 0.3;
        const ease = 1 - Math.pow(1 - p, 2);
        j.hips.position.y = THREE.MathUtils.lerp(0.9, 1.06, ease);
        j.spine.rotation.x = THREE.MathUtils.lerp(0.2, -0.22, ease);
        j.chest.rotation.y = 0;
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.5, -2.75, ease), 0.05, -0.12);
        j.rightElbow.rotation.x = -0.42;
        j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.2, -2.1, ease), 0, 0.25);
        j.leftHip.rotation.x = -0.78 * ease;
        j.leftKnee.rotation.x = 1.15 * ease;
        j.rightHip.rotation.x = -0.35 * ease;
        j.rightKnee.rotation.x = 0.9 * ease;
      } else if (gt < 2.18) {
        const p = (gt - 1.86) / 0.32;
        const slam = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
        j.hips.position.y = THREE.MathUtils.lerp(1.06, 0.78, slam);
        j.spine.rotation.x = THREE.MathUtils.lerp(-0.22, 0.48, slam);
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.75, -0.05, slam), 0.14, 0.14);
        j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.42, -0.12, slam);
        j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.1, 0.48, slam), 0, 0.32);
        j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.78, -0.45, slam);
        j.leftKnee.rotation.x = THREE.MathUtils.lerp(1.15, 0.72, slam);
      } else {
        const r = Math.min(1, (gt - 2.18) / (this.guardianComboDuration - 2.18));
        j.hips.position.y = THREE.MathUtils.lerp(0.78, 0.93, r);
        j.spine.rotation.x = THREE.MathUtils.lerp(0.48, 0.04, r);
        j.chest.rotation.y = 0;
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.05, -0.28, r), 0, -0.18);
        j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.12, -0.62, r);
        j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.48, 0.04, r), 0, 0.06);
        j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.45, 0, r);
        j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.72, 0.04, r);
        j.rightHip.rotation.x = THREE.MathUtils.lerp(0.2, 0, r);
        j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.3, 0.04, r);
      }

      if (gt >= this.guardianComboDuration) {
        this.isGuardianComboActive = false;
        this.visualRoot.rotation.y = 0;
      }

      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'special',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    // 0b. GUARDIAN THUNDER (Ultimate Guardian Hunter Hoodie Electric Strike)
    if (this.isGuardianThunderActive) {
      this.guardianThunderTimer += dt;
      const tt = this.guardianThunderTimer;

      if (tt >= 0.46 && !this.guardianThunderStrikeFired) {
        this.guardianThunderStrikeFired = true;
        thunderStrikeTriggered = true;
      }

      if (tt < 0.44) {
        const p = tt / 0.44;
        const ease = 1 - Math.pow(1 - p, 2);
        j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.83, ease);
        j.spine.rotation.x = THREE.MathUtils.lerp(0.04, -0.16, ease);
        j.chest.rotation.y = -0.22 * ease;
        j.leftShoulder.rotation.set(
          THREE.MathUtils.lerp(0.04, -2.05, ease),
          -0.18 * ease,
          0.45 * ease,
        );
        j.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.14, -0.45, ease);
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.28, -0.68, ease), -0.2 * ease, -0.35);
        j.rightElbow.rotation.x = -0.65;
        j.leftHip.rotation.x = -0.35 * ease;
        j.leftKnee.rotation.x = 0.55 * ease;
        j.rightHip.rotation.x = 0.25 * ease;
        j.rightKnee.rotation.x = 0.35 * ease;
      } else if (tt < 0.78) {
        const p = (tt - 0.44) / 0.34;
        const snap = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
        j.hips.position.y = THREE.MathUtils.lerp(0.83, 0.88, snap);
        j.spine.rotation.x = THREE.MathUtils.lerp(-0.16, 0.28, snap);
        j.chest.rotation.y = THREE.MathUtils.lerp(-0.22, 0.34, snap);
        j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.05, -0.82, snap), 0.15, 0.22);
        j.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.45, -0.1, snap);
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.68, 0.18, snap), 0, -0.24);
      } else {
        const r = Math.min(1, (tt - 0.78) / (this.guardianThunderDuration - 0.78));
        j.hips.position.y = THREE.MathUtils.lerp(0.88, 0.93, r);
        j.spine.rotation.x = THREE.MathUtils.lerp(0.28, 0.04, r);
        j.chest.rotation.y = THREE.MathUtils.lerp(0.34, 0, r);
        j.leftShoulder.rotation.set(
          THREE.MathUtils.lerp(-0.82, 0.04, r),
          0,
          THREE.MathUtils.lerp(0.22, 0.06, r),
        );
        j.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.1, -0.14, r);
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(0.18, -0.28, r), 0, -0.18);
        j.rightElbow.rotation.x = -0.62;
        j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.35, 0, r);
        j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.55, 0.04, r);
        j.rightHip.rotation.x = THREE.MathUtils.lerp(0.25, 0, r);
        j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.35, 0.04, r);
      }

      if (tt >= this.guardianThunderDuration) {
        this.isGuardianThunderActive = false;
      }

      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'special',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered,
      };
    }

    // 1. Weighted Athletic Dodge Animation State
    if (this.isDodging) {
      this.dodgeTimer += dt;
      const p = Math.min(1, this.dodgeTimer / this.dodgeDuration);
      const dip = Math.sin(p * Math.PI);
      const easeOut = 1 - Math.pow(1 - p, 2);

      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, 14, dt);
      j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.93 - dip * 0.28, 22, dt);
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0.24 * dip, 18, dt);
      j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, 0.62 * dip, 20, dt);
      j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, -0.32 * dip, 18, dt);
      j.chest.scale.set(1, 1, 1);

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, -0.88 * dip, 20, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 1.28 * dip, 20, dt);
      j.leftAnkle.rotation.x = THREE.MathUtils.damp(j.leftAnkle.rotation.x, -0.22 * dip, 18, dt);

      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0.48 * dip, 20, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.72 * dip, 20, dt);
      j.rightAnkle.rotation.x = THREE.MathUtils.damp(j.rightAnkle.rotation.x, 0.34 * easeOut * dip, 18, dt);

      j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, 0.68 * dip, 18, dt);
      j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.52 * dip, 18, dt);
      j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, 0.44 * dip, 18, dt);
      j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, -0.34, 18, dt);
      j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.86, 18, dt);

      if (p >= 1) {
        this.isDodging = false;
      }
      return {
        footstep: false,
        hitWindowTriggered: false,
        attackKind: 'normal',
        comboStep: 0,
        specialId: null,
        guardianStrikeIndex: 0,
        specialMultiStrikeIndex: 0,
        thunderStrikeTriggered: false,
      };
    }

    // 2. Base Locomotion Animation (Speed-Synchronized Human Kinematics)
    if (state === 'jump') {
      const airPhase = THREE.MathUtils.clamp(verticalVel / 6.5, -1, 1);
      const isRising = verticalVel > 1.4;
      const isFalling = verticalVel < -1.8;
      const dampRate = isFalling ? 10.5 : 13.5;

      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, 0, dampRate, dt);
      j.hips.position.y = THREE.MathUtils.damp(
        j.hips.position.y,
        isRising ? 0.96 : isFalling ? 0.91 : 0.94,
        dampRate,
        dt,
      );
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, 0.08 * airPhase, dampRate, dt);
      j.hips.rotation.z = THREE.MathUtils.damp(j.hips.rotation.z, 0, dampRate, dt);
      j.spine.rotation.x = THREE.MathUtils.damp(
        j.spine.rotation.x,
        0.14 - airPhase * 0.12,
        dampRate,
        dt,
      );
      j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, -0.06 * airPhase, dampRate, dt);
      j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, 0, dampRate, dt);
      j.chest.scale.set(1, 1, 1);

      const leadHip = isFalling ? -0.36 : -0.64;
      const leadKnee = isFalling ? 0.56 : 0.98;
      const trailHip = isFalling ? 0.14 : 0.34;
      const trailKnee = isFalling ? 0.34 : 0.52;

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, leadHip, dampRate, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, leadKnee, dampRate, dt);
      j.leftAnkle.rotation.x = THREE.MathUtils.damp(j.leftAnkle.rotation.x, isFalling ? -0.14 : 0.24, dampRate, dt);
      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, trailHip, dampRate, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, trailKnee, dampRate, dt);
      j.rightAnkle.rotation.x = THREE.MathUtils.damp(j.rightAnkle.rotation.x, isFalling ? -0.12 : 0.3, dampRate, dt);

      j.leftShoulder.rotation.x = THREE.MathUtils.damp(
        j.leftShoulder.rotation.x,
        isRising ? -0.82 : isFalling ? -0.45 : -0.62,
        dampRate,
        dt,
      );
      j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, isFalling ? 0.42 : 0.28, dampRate, dt);
      j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, -0.58, dampRate, dt);

      if (!this.isAttacking) {
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(
          j.rightShoulder.rotation.x,
          isRising ? -0.58 : -0.38,
          dampRate,
          dt,
        );
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(
          j.rightShoulder.rotation.z,
          isFalling ? -0.4 : -0.28,
          dampRate,
          dt,
        );
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0, dampRate, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -0.58, dampRate, dt);
      }
      j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, isFalling ? 0.08 : -0.06, 10, dt);
      j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, -this.turnBank * 0.9, 10, dt);
      j.head.rotation.z = THREE.MathUtils.damp(j.head.rotation.z, -this.turnBank * 0.25, 10, dt);
    } else if (state === 'walk' || state === 'run') {
      // Smooth continuous blend between walk and sprint based on true velocity (eliminates binary snapping)
      const rawBlend = THREE.MathUtils.clamp((horizontalSpeed - 3.1) / 3.3, 0, 1);
      const runBlend = rawBlend * rawBlend * (3 - 2 * rawBlend);
      // Lock stride cycle phase directly to physical ground speed so feet match ground travel (zero sliding)
      const fullCycleMeters = THREE.MathUtils.lerp(1.98, 2.72, runBlend);
      const phaseStep = (Math.max(0.32, horizontalSpeed) / fullCycleMeters) * Math.PI * 2 * dt;

      const prevStep = Math.floor(this.cyclePhase / Math.PI);
      this.cyclePhase += phaseStep;
      const curStep = Math.floor(this.cyclePhase / Math.PI);
      if (curStep !== prevStep && curStep !== this.lastStepIndex) {
        this.lastStepIndex = curStep;
        footstep = true;
      }

      const p = this.cyclePhase;
      const strideStrength = THREE.MathUtils.clamp(horizontalSpeed / 2.2, 0.25, 1.0);
      const legAmp = THREE.MathUtils.lerp(0.46, 0.82, runBlend) * THREE.MathUtils.lerp(0.45, 1.05, strideStrength);
      const armAmp = THREE.MathUtils.lerp(0.38, 0.78, runBlend) * THREE.MathUtils.lerp(0.4, 1.05, strideStrength);

      const lHipTarget = -Math.sin(p) * legAmp;
      const rHipTarget = Math.sin(p) * legAmp;
      const kneeFlexPeak = THREE.MathUtils.lerp(0.72, 1.24, runBlend);
      const baseKneeCushion = THREE.MathUtils.lerp(0.06, 0.11, runBlend);
      const lKneeTarget = baseKneeCushion + Math.pow(Math.max(0, Math.sin(p + 0.62)), 0.85) * kneeFlexPeak * strideStrength;
      const rKneeTarget = baseKneeCushion + Math.pow(Math.max(0, -Math.sin(p + 0.62)), 0.85) * kneeFlexPeak * strideStrength;

      // Articulated heel-strike (toe up) & toe push-off (toe down)
      const anklePush = THREE.MathUtils.lerp(0.22, 0.36, runBlend);
      const lAnkleTarget = -lKneeTarget * 0.22 + lHipTarget * anklePush;
      const rAnkleTarget = -rKneeTarget * 0.22 + rHipTarget * anklePush;

      const bobAmp = THREE.MathUtils.lerp(0.028, 0.058, runBlend) * strideStrength;
      const hipBob = Math.abs(Math.cos(p)) * bobAmp - this.landSquash * 0.11;
      const dampRate = 17;

      j.hips.position.x = THREE.MathUtils.damp(
        j.hips.position.x,
        Math.cos(p) * THREE.MathUtils.lerp(0.015, 0.024, runBlend) * strideStrength,
        dampRate,
        dt,
      );
      j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, 0.93 + hipBob, dampRate, dt);
      j.hips.rotation.y = THREE.MathUtils.damp(
        j.hips.rotation.y,
        Math.sin(p) * THREE.MathUtils.lerp(0.065, 0.095, runBlend) * strideStrength,
        dampRate,
        dt,
      );
      j.hips.rotation.z = THREE.MathUtils.damp(
        j.hips.rotation.z,
        Math.cos(p) * 0.028 * strideStrength,
        dampRate,
        dt,
      );

      if (!this.isAttacking) {
        j.spine.rotation.x = THREE.MathUtils.damp(
          j.spine.rotation.x,
          THREE.MathUtils.lerp(0.05, 0.2, runBlend) * strideStrength + this.accelLean,
          dampRate,
          dt,
        );
        j.chest.rotation.y = THREE.MathUtils.damp(
          j.chest.rotation.y,
          -Math.sin(p) * THREE.MathUtils.lerp(0.085, 0.135, runBlend) * strideStrength,
          dampRate,
          dt,
        );
        j.chest.rotation.z = THREE.MathUtils.damp(
          j.chest.rotation.z,
          -Math.cos(p) * 0.024 * strideStrength,
          dampRate,
          dt,
        );
      }
      j.chest.scale.set(1, 1, 1);

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, lHipTarget, dampRate, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, lKneeTarget, dampRate, dt);
      j.leftAnkle.rotation.x = THREE.MathUtils.damp(j.leftAnkle.rotation.x, lAnkleTarget, dampRate, dt);

      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, rHipTarget, dampRate, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, rKneeTarget, dampRate, dt);
      j.rightAnkle.rotation.x = THREE.MathUtils.damp(j.rightAnkle.rotation.x, rAnkleTarget, dampRate, dt);

      if (!this.isAttacking) {
        j.leftShoulder.rotation.x = THREE.MathUtils.damp(
          j.leftShoulder.rotation.x,
          Math.sin(p) * armAmp,
          dampRate,
          dt,
        );
        j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.095, dampRate, dt);
        const lWalkElb = -0.3 - Math.max(0, -Math.sin(p)) * 0.28;
        const lRunElb = -1.16 - Math.sin(p) * 0.28;
        j.leftElbow.rotation.x = THREE.MathUtils.damp(
          j.leftElbow.rotation.x,
          THREE.MathUtils.lerp(lWalkElb, lRunElb, runBlend),
          dampRate,
          dt,
        );

        const hasSword = Boolean(this.swordEquippedId);
        const rArmX = hasSword ? -0.32 - Math.sin(p) * (armAmp * 0.35) : -Math.sin(p) * armAmp;
        const rArmZ = hasSword ? -0.18 : -0.095;
        const rWalkElb = -0.3 - Math.max(0, Math.sin(p)) * 0.28;
        const rRunElb = -1.16 + Math.sin(p) * 0.28;
        const rElbX = hasSword ? -0.58 : THREE.MathUtils.lerp(rWalkElb, rRunElb, runBlend);
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, rArmX, dampRate, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, rArmZ, dampRate, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0, dampRate, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, rElbX, dampRate, dt);
      }

      j.head.rotation.y = THREE.MathUtils.damp(
        j.head.rotation.y,
        Math.sin(p) * 0.03 * strideStrength - this.turnBank * 1.15,
        10,
        dt,
      );
      j.head.rotation.x = THREE.MathUtils.damp(
        j.head.rotation.x,
        THREE.MathUtils.lerp(-0.02, -0.09, runBlend) - this.accelLean * 0.4,
        10,
        dt,
      );
      j.head.rotation.z = THREE.MathUtils.damp(j.head.rotation.z, -this.turnBank * 0.35, 10, dt);
    } else {
      const dampRate = 11;
      const breath = Math.sin(this.idleTime * 1.65);
      const sway = Math.sin(this.idleTime * 0.62);
      const leftUnload = Math.max(0, -sway);
      const rightUnload = Math.max(0, sway);

      j.hips.position.x = THREE.MathUtils.damp(j.hips.position.x, sway * 0.024, dampRate, dt);
      j.hips.position.y = THREE.MathUtils.damp(
        j.hips.position.y,
        0.93 - this.landSquash * 0.11 + breath * 0.004,
        dampRate,
        dt,
      );
      j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, sway * 0.03, dampRate, dt);
      j.hips.rotation.z = THREE.MathUtils.damp(j.hips.rotation.z, sway * 0.026, dampRate, dt);

      if (!this.isAttacking) {
        j.spine.rotation.x = THREE.MathUtils.damp(
          j.spine.rotation.x,
          0.02 + breath * 0.012,
          dampRate,
          dt,
        );
        j.chest.rotation.y = THREE.MathUtils.damp(j.chest.rotation.y, -sway * 0.024, dampRate, dt);
        j.chest.rotation.z = THREE.MathUtils.damp(j.chest.rotation.z, -sway * 0.016, dampRate, dt);
      }
      j.chest.scale.set(1 + breath * 0.011, 1 + breath * 0.013, 1 + breath * 0.011);

      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, 0.02 - leftUnload * 0.04, dampRate, dt);
      j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, 0.05 + leftUnload * 0.09, dampRate, dt);
      j.leftAnkle.rotation.x = THREE.MathUtils.damp(j.leftAnkle.rotation.x, -0.02 - leftUnload * 0.05, dampRate, dt);

      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, -0.02 - rightUnload * 0.04, dampRate, dt);
      j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, 0.05 + rightUnload * 0.09, dampRate, dt);
      j.rightAnkle.rotation.x = THREE.MathUtils.damp(j.rightAnkle.rotation.x, -0.02 - rightUnload * 0.05, dampRate, dt);

      if (!this.isAttacking) {
        j.leftShoulder.rotation.x = THREE.MathUtils.damp(
          j.leftShoulder.rotation.x,
          0.04 + breath * 0.016,
          dampRate,
          dt,
        );
        j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, 0.095, dampRate, dt);
        j.leftElbow.rotation.x = THREE.MathUtils.damp(
          j.leftElbow.rotation.x,
          -0.15 + breath * 0.02,
          dampRate,
          dt,
        );

        const hasSword = Boolean(this.swordEquippedId);
        const readyShoulderX = hasSword ? -0.28 + breath * 0.016 : -0.04 + breath * 0.016;
        const readyShoulderZ = hasSword ? -0.18 : -0.095;
        const readyElbowX = hasSword ? -0.62 : -0.15 + breath * 0.02;
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(
          j.rightShoulder.rotation.x,
          readyShoulderX,
          dampRate,
          dt,
        );
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(
          j.rightShoulder.rotation.z,
          readyShoulderZ,
          dampRate,
          dt,
        );
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0, dampRate, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, readyElbowX, dampRate, dt);
      }

      j.head.rotation.y = THREE.MathUtils.damp(
        j.head.rotation.y,
        Math.sin(this.idleTime * 0.42) * 0.095,
        6,
        dt,
      );
      j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, breath * 0.022, 6, dt);
      j.head.rotation.z = THREE.MathUtils.damp(j.head.rotation.z, sway * 0.02, 6, dt);
    }

    if (
      !this.isAttacking ||
      (this.activeSpecial !== 'guardian-execution' &&
        this.activeSpecial !== 'brooks-fire-combo' &&
        this.activeSpecial !== 'darkness-king-combo' &&
        this.activeSpecial !== 'odo-sovereign-slash' &&
        this.activeSpecial !== 'citadel-sss-sovereign-slash' &&
        this.activeSpecial !== 'void-destroyer-cataclysm' &&
        this.activeSpecial !== 'dimension-cutter-rift' &&
        this.activeSpecial !== 'iron-chain-tempest' &&
        this.activeSpecial !== 'elemental-lightning-thunder')
    ) {
      this.rightHandSocket.rotation.x = THREE.MathUtils.damp(
        this.rightHandSocket.rotation.x,
        Math.PI * 0.44,
        18,
        dt,
      );
      this.leftHandSocket.rotation.x = THREE.MathUtils.damp(
        this.leftHandSocket.rotation.x,
        Math.PI * 0.44,
        18,
        dt,
      );
    }

    // 3. Advanced Sword Combo & Special Ability Upper-Body Pose Overlay
    if (this.isAttacking) {
      this.attackTimer += dt;
      const t = Math.min(1, this.attackTimer / this.attackDuration);
      const isVoidSword = this.swordEquippedId === VOID_DESTROYER_SWORD_ID;
      const isInfinitySword = this.swordEquippedId === INFINITY_SWORD_ID;
      const isMuzanTwinSword = this.swordEquippedId === MUZAN_TWIN_BLADES_ID;
      const isIronChainSword = this.swordEquippedId === IRON_CHAIN_SWORD_ID;
      const isDimensionCutterSword = this.swordEquippedId === DIMENSION_CUTTER_SWORD_ID;
      const isElementalSword = this.swordEquippedId === ELEMENTAL_SWORD_ID;

      if (
        this.activeSpecial === 'infinity-ten-slash' ||
        this.activeSpecial === 'muzan-crimson-twin-storm'
      ) {
        const thresholds = [0.08, 0.17, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.80, 0.90];
        for (let sIdx = 0; sIdx < thresholds.length; sIdx++) {
          if (t >= thresholds[sIdx] && !this.infinityStrikeFired[sIdx]) {
            this.infinityStrikeFired[sIdx] = true;
            specialMultiStrikeIndex = sIdx + 1;
            triggeredSpecialId = this.activeSpecial;
            attackKind = 'special';
            break;
          }
        }
      } else if (this.activeSpecial === 'elemental-lightning-thunder') {
        const thresholds = [0.22, 0.52, 0.82];
        for (let sIdx = 0; sIdx < thresholds.length; sIdx++) {
          if (t >= thresholds[sIdx] && !this.elementalThunderStrikeFired[sIdx]) {
            this.elementalThunderStrikeFired[sIdx] = true;
            specialMultiStrikeIndex = sIdx + 1;
            triggeredSpecialId = 'elemental-lightning-thunder';
            attackKind = 'special';
            break;
          }
        }
      } else {
        const hitThreshold =
          this.activeSpecial === 'brooks-fire-combo'
            ? 0.72
            : this.activeSpecial === 'darkness-king-combo' ||
                this.activeSpecial === 'odo-sovereign-slash' ||
                this.activeSpecial === 'citadel-sss-sovereign-slash' ||
                this.activeSpecial === 'void-destroyer-cataclysm' ||
                this.activeSpecial === 'dimension-cutter-rift' ||
                this.activeSpecial === 'iron-chain-tempest'
              ? 0.66
              : this.activeSpecial === 'guardian-execution' ||
                  this.activeSpecial === 'jump-combo' ||
                  this.activeSpecial === 'seismic-lava-smash' ||
                  this.activeSpecial === 'darkness-abyss-rend'
                ? 0.62
                : this.activeSpecial === 'toji-inverted-spear'
                  ? 0.56
                  : isVoidSword && this.comboStep === 2
                    ? 0.46
                    : 0.34;

        if (t >= hitThreshold && !this.hitCheckedThisSwing) {
          this.hitCheckedThisSwing = true;
          hitWindowTriggered = true;
          triggeredComboStep = this.comboStep;
          triggeredSpecialId = this.activeSpecial;
          attackKind = this.activeSpecial
            ? 'special'
            : this.comboStep === this.getMaxComboSteps()
              ? 'combo'
              : 'normal';
        }
      }

      if (this.activeSpecial === 'elemental-lightning-thunder') {
        if (t < 0.2) {
          const w = t / 0.2;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.78, w);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.32, w);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.62, w);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.28, -2.35, w), -0.4 * w, -0.32);
          j.rightElbow.rotation.x = -0.78;
          this.rightHandSocket.rotation.x = Math.PI * 0.72;
          j.leftShoulder.rotation.set(-0.85 * w, 0.2 * w, 0.38);
        } else if (t < 0.78) {
          const p = (t - 0.2) / 0.58;
          const flick = Math.sin(p * Math.PI * 3);
          this.visualRoot.rotation.y = p * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.78, 1.04, Math.sin(p * Math.PI));
          j.spine.rotation.x = 0.24;
          j.chest.rotation.y = flick * 0.72;
          j.rightShoulder.rotation.set(-1.18 + flick * 0.85, flick * 0.95, -0.35 + flick * 0.58);
          j.rightElbow.rotation.x = -0.16;
          this.rightHandSocket.rotation.x = Math.PI * 0.94;
          j.leftShoulder.rotation.set(-0.72, -flick * 0.45, 0.42);
        } else {
          const r = (t - 0.78) / 0.22;
          const slam = Math.min(1, r * 1.45);
          this.visualRoot.rotation.y = 0;
          j.hips.position.y = THREE.MathUtils.lerp(0.82, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.45, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.32, 0, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-1.2 * slam, -0.28, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.12, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.94, Math.PI * 0.44, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.9, 0.04, r), 0, 0.09);
        }
      } else if (this.activeSpecial === 'toji-inverted-spear') {
        if (t < 0.18) {
          const ease = 1 - Math.pow(1 - t / 0.18, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.74, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.48, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.58, ease);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.28, -0.82, ease), -0.65 * ease, -0.45);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -1.05, ease);
          this.rightHandSocket.rotation.x = Math.PI * 0.3;
          j.leftShoulder.rotation.set(-0.55 * ease, 0.25 * ease, 0.38);
          j.leftHip.rotation.x = -0.56 * ease;
          j.leftKnee.rotation.x = 0.92 * ease;
        } else if (t < 0.54) {
          const p = (t - 0.18) / 0.36;
          const flick = Math.sin(p * Math.PI * 3);
          this.visualRoot.rotation.y = p * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.74, 0.94, Math.sin(p * Math.PI));
          j.spine.rotation.x = 0.34;
          j.chest.rotation.y = flick * 0.65;
          j.rightShoulder.rotation.set(-1.15 + flick * 0.85, flick * 0.9, -0.35 + flick * 0.55);
          j.rightElbow.rotation.x = -0.18;
          this.rightHandSocket.rotation.x = Math.PI * 0.92;
          j.leftShoulder.rotation.set(-0.65, -flick * 0.4, 0.45);
        } else if (t < 0.82) {
          const p = (t - 0.54) / 0.28;
          const slam = 1 - Math.pow(1 - Math.min(1, p * 1.55), 3);
          this.visualRoot.rotation.y = 0;
          j.hips.position.y = THREE.MathUtils.lerp(1.06, 0.78, slam);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.48, slam);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.28, 0.38, slam);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.65, -0.95, slam), 0.18, 0.12);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.35, -0.08, slam);
          this.rightHandSocket.rotation.x = Math.PI * 0.98;
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-1.95, -1.42, slam), 0, 0.18);
          j.leftElbow.rotation.x = -0.1;
        } else {
          const r = (t - 0.82) / 0.18;
          this.visualRoot.rotation.y = 0;
          j.hips.position.y = THREE.MathUtils.lerp(0.78, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.48, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.38, 0, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.95, -0.28, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.08, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.98, Math.PI * 0.44, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-1.42, 0.04, r), 0, 0.09);
        }
      } else if (
        this.activeSpecial === 'darkness-king-combo' ||
        this.activeSpecial === 'odo-sovereign-slash' ||
        this.activeSpecial === 'citadel-sss-sovereign-slash' ||
        this.activeSpecial === 'void-destroyer-cataclysm'
      ) {
        if (t < 0.25) {
          const ease = 1 - Math.pow(1 - t / 0.25, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.78, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.3, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.45, ease);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.28, -1.05, ease), -0.35 * ease, -0.28);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -0.95, ease);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.44, Math.PI * 0.28, ease);
          j.leftShoulder.rotation.set(-0.62 * ease, 0.15 * ease, 0.34);
          j.leftHip.rotation.x = -0.46 * ease;
          j.leftKnee.rotation.x = 0.78 * ease;
        } else if (t < 0.62) {
          const p = (t - 0.25) / 0.37;
          const ease = 1 - Math.pow(1 - p, 2);
          this.visualRoot.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 2, ease);
          j.hips.position.y = THREE.MathUtils.lerp(0.78, 1.08, Math.sin(ease * Math.PI));
          j.spine.rotation.x = THREE.MathUtils.lerp(0.3, -0.25, ease);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-1.05, -2.75, ease), 0.14, -0.18);
          j.rightElbow.rotation.x = -0.4;
          this.rightHandSocket.rotation.x = Math.PI * 0.85;
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.62, -2.15, ease), 0, 0.25);
        } else if (t < 0.84) {
          const p = (t - 0.62) / 0.22;
          const slam = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
          this.visualRoot.rotation.y = 0;
          j.hips.position.y = THREE.MathUtils.lerp(0.98, 0.78, slam);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.25, 0.52, slam);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.2, 0.42, slam);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.75, -0.92, slam), 0.22, 0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.4, -0.08, slam);
          this.rightHandSocket.rotation.x = Math.PI * 0.96;
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.15, 0.55, slam), 0, 0.36);
        } else {
          const r = (t - 0.84) / 0.16;
          j.hips.position.y = THREE.MathUtils.lerp(0.78, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.52, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.42, 0, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.92, -0.28, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.08, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.96, Math.PI * 0.44, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.55, 0.04, r), 0, 0.09);
        }
      } else if (this.activeSpecial === 'brooks-fire-combo') {
        if (t < 0.22) {
          // Stage 1: Stop & focus prep crouch as camera zooms in toward the sword
          const ease = 1 - Math.pow(1 - t / 0.22, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.82, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.26, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.32, ease);
          j.head.rotation.x = THREE.MathUtils.lerp(0, -0.06, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.28, -0.78, ease),
            THREE.MathUtils.lerp(0, 0.22, ease),
            THREE.MathUtils.lerp(-0.18, -0.22, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -0.92, ease);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.44, Math.PI * 0.34, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.04, -0.45, ease), 0, 0.28);
          j.leftElbow.rotation.x = -0.78;
          j.leftHip.rotation.x = -0.38 * ease;
          j.leftKnee.rotation.x = 0.68 * ease;
          j.rightHip.rotation.x = 0.24 * ease;
          j.rightKnee.rotation.x = 0.42 * ease;
        } else if (t < 0.48) {
          // Stage 2: Sword ignites brightly in front of hero while camera showcases the flames
          const p = (t - 0.22) / 0.26;
          const ease = 1 - Math.pow(1 - p, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.82, 0.84, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.26, 0.08, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.32, -0.18, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.78, -1.32, ease),
            THREE.MathUtils.lerp(0.22, 0.36, ease),
            -0.16,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.92, -0.68, ease);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.34, Math.PI * 0.24, ease);
          j.leftShoulder.rotation.set(-0.55, 0.2, 0.32);
          j.leftElbow.rotation.x = -0.9;
          j.leftHip.rotation.x = -0.42;
          j.leftKnee.rotation.x = 0.74;
          j.rightHip.rotation.x = 0.28;
          j.rightKnee.rotation.x = 0.48;
        } else if (t < 0.7) {
          // Stage 3: High airborne leap toward enemy head, blade cocked high
          const p = (t - 0.48) / 0.22;
          const ease = 1 - Math.pow(1 - p, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.84, 1.04, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.08, -0.22, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.18, 0.08, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.32, -2.72, ease),
            0.08,
            -0.12,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.68, -0.46, ease);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.24, Math.PI * 0.82, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.55, -2.05, ease), 0, 0.22);
          j.leftElbow.rotation.x = -0.45;
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.42, -0.82, ease);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.74, 1.18, ease);
          j.rightHip.rotation.x = THREE.MathUtils.lerp(0.28, -0.34, ease);
          j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.48, 0.88, ease);
        } else if (t < 0.84) {
          // Stage 4: Fierce flaming downward thrust into target
          const p = (t - 0.7) / 0.14;
          const thrust = 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
          j.hips.position.y = THREE.MathUtils.lerp(1.04, 0.8, thrust);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.22, 0.48, thrust);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.08, 0.24, thrust);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-2.72, -1.25, thrust),
            0.12,
            0.06,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.46, -0.05, thrust);
          this.rightHandSocket.rotation.x = Math.PI * 0.94;
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.05, 0.52, thrust), 0, 0.34);
          j.leftElbow.rotation.x = -0.35;
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.82, -0.46, thrust);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(1.18, 0.72, thrust);
          j.rightHip.rotation.x = THREE.MathUtils.lerp(-0.34, 0.42, thrust);
          j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.88, 0.42, thrust);
        } else {
          // Stage 5: Smooth landing & recovery to combat stance
          const r = (t - 0.84) / 0.16;
          j.hips.position.y = THREE.MathUtils.lerp(0.8, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.48, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.24, 0, r);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.25, -0.28, r),
            THREE.MathUtils.lerp(0.12, 0, r),
            THREE.MathUtils.lerp(0.06, -0.18, r),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.05, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.94, Math.PI * 0.44, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.52, 0.04, r), 0, 0.09);
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.46, 0, r);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.72, 0.04, r);
          j.rightHip.rotation.x = THREE.MathUtils.lerp(0.42, 0, r);
          j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.42, 0.04, r);
        }
      } else if (this.activeSpecial === 'guardian-execution') {
        if (t < 0.22) {
          const p = t / 0.22;
          const ease = 1 - Math.pow(1 - p, 2);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.78, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.05, 0.36, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.52, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.28, -0.22, ease),
            THREE.MathUtils.lerp(0, -0.78, ease),
            -0.25,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -1.05, ease);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.44, Math.PI * 0.88, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.04, -0.68, ease), 0, 0.35);
          j.leftElbow.rotation.x = -0.85;
          j.leftHip.rotation.x = -0.58 * ease;
          j.leftKnee.rotation.x = 0.92 * ease;
          j.rightHip.rotation.x = 0.35 * ease;
          j.rightKnee.rotation.x = 0.56 * ease;
        } else if (t < 0.56) {
          const p = (t - 0.22) / 0.34;
          j.hips.position.y = 0.81;
          j.spine.rotation.x = 0.54;
          j.chest.rotation.y = -0.36;
          j.rightShoulder.rotation.set(0.32, -0.58, -0.22);
          j.rightElbow.rotation.x = -0.95;
          this.rightHandSocket.rotation.x = Math.PI * 0.94;
          j.leftShoulder.rotation.set(-0.82, 0.15, 0.28);
          j.leftElbow.rotation.x = -0.55;
          j.leftHip.rotation.x = -0.45 - Math.sin(p * Math.PI * 2.5) * 0.36;
          j.leftKnee.rotation.x = 0.88;
          j.rightHip.rotation.x = 0.45 + Math.sin(p * Math.PI * 2.5) * 0.36;
          j.rightKnee.rotation.x = 0.65;
        } else if (t < 0.84) {
          const p = (t - 0.56) / 0.28;
          const thrust = 1 - Math.pow(1 - Math.min(1, p * 1.65), 3);
          j.hips.position.y = THREE.MathUtils.lerp(0.81, 0.85, thrust);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.54, 0.42, thrust);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.36, 0.24, thrust);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(0.32, -1.54, thrust),
            THREE.MathUtils.lerp(-0.58, 0.08, thrust),
            THREE.MathUtils.lerp(-0.22, -0.06, thrust),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.95, -0.04, thrust);
          this.rightHandSocket.rotation.x = Math.PI * 0.96;
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.82, 0.65, thrust), 0, 0.32);
          j.leftElbow.rotation.x = -0.35;
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.55, -0.72, thrust);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.85, 0.96, thrust);
          j.rightHip.rotation.x = THREE.MathUtils.lerp(0.35, 0.55, thrust);
          j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.55, 0.32, thrust);
        } else {
          const r = (t - 0.84) / 0.16;
          j.hips.position.y = THREE.MathUtils.lerp(0.85, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.42, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.24, 0, r);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.54, -0.28, r),
            THREE.MathUtils.lerp(0.08, 0, r),
            THREE.MathUtils.lerp(-0.06, -0.18, r),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.04, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.96, Math.PI * 0.44, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.65, 0.04, r), 0, 0.09);
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.72, 0, r);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(0.96, 0.04, r);
          j.rightHip.rotation.x = THREE.MathUtils.lerp(0.55, 0, r);
          j.rightKnee.rotation.x = THREE.MathUtils.lerp(0.32, 0.04, r);
        }
      } else if (this.activeSpecial === 'jump-combo') {
        if (t < 0.3) {
          const p = t / 0.3;
          j.spine.rotation.x = THREE.MathUtils.lerp(0.18, 0.36, p);
          j.chest.rotation.y = -0.25 * p;
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, 0.45, p), -0.35 * p, -0.35);
          j.rightElbow.rotation.x = -0.85;
          j.leftShoulder.rotation.set(-0.65 * p, 0, 0.28);
          j.leftElbow.rotation.x = -0.95;
        } else if (t < 0.62) {
          const p = (t - 0.3) / 0.32;
          const ease = 1 - Math.pow(1 - p, 2);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.36, -0.18, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.25, 0.05, ease);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(0.45, -2.65, ease), 0.08, -0.14);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.85, -0.52, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.65, -2.05, ease), 0, 0.2);
          j.leftHip.rotation.x = -0.78 * ease;
          j.leftKnee.rotation.x = 1.15 * ease;
          j.rightHip.rotation.x = -0.28 * ease;
          j.rightKnee.rotation.x = 0.85 * ease;
        } else if (t < 0.78) {
          const p = (t - 0.62) / 0.16;
          const slam = 1 - Math.pow(1 - p, 3);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.44, slam);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.8, slam);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.65, -0.1, slam), 0.14, 0.12);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.52, -0.12, slam);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.05, 0.42, slam), 0, 0.3);
          j.leftHip.rotation.x = THREE.MathUtils.lerp(-0.78, -0.38, slam);
          j.leftKnee.rotation.x = THREE.MathUtils.lerp(1.15, 0.62, slam);
        } else {
          const r = (t - 0.78) / 0.22;
          j.spine.rotation.x = THREE.MathUtils.lerp(0.44, 0.04, r);
          j.hips.position.y = THREE.MathUtils.lerp(0.8, 0.93, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.1, -0.28, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.12, -0.62, r);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(0.42, 0.04, r), 0, 0.09);
        }
      } else if (this.activeSpecial === 'whirlwind') {
        const spin = Math.min(1, t / 0.82);
        this.visualRoot.rotation.y = spin * Math.PI * 2;
        j.rightShoulder.rotation.set(-0.95, 0.35, -1.25);
        j.rightElbow.rotation.x = -0.18;
        j.leftShoulder.rotation.set(-0.4, 0, 0.85);
        j.chest.rotation.y = 0.45;
        j.spine.rotation.x = 0.22;
      } else if (this.activeSpecial === 'muzan-crimson-twin-storm') {
        // MUZAN TWIN BLADES 10-hit Special: whirlwind synchronized left+right crimson twin storm
        const beat = Math.min(9, Math.floor(t * 10));
        const sub = (t * 10) % 1;
        const dir = beat % 2 === 0 ? 1 : -1;
        if (beat === 9) {
          this.visualRoot.rotation.y = Math.min(1, sub * 1.4) * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.84, 1.06, Math.sin(sub * Math.PI));
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.45, -0.15, sub), 0.3, -0.35);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.45, -0.15, sub), -0.3, 0.35);
          j.rightElbow.rotation.x = -0.18;
          j.leftElbow.rotation.x = -0.18;
          j.spine.rotation.x = 0.38;
        } else {
          this.visualRoot.rotation.y = (beat % 3 === 2 ? 0.32 : -0.22) * dir;
          j.hips.position.y = 0.84;
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.85, -0.3, sub),
            THREE.MathUtils.lerp(-0.95 * dir, 1.15 * dir, sub),
            THREE.MathUtils.lerp(-0.8 * dir, 0.55 * dir, sub),
          );
          j.leftShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.35, -1.75, sub),
            THREE.MathUtils.lerp(0.95 * dir, -1.1 * dir, sub),
            THREE.MathUtils.lerp(0.75 * dir, -0.5 * dir, sub),
          );
          j.rightElbow.rotation.x = -0.22;
          j.leftElbow.rotation.x = -0.22;
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.58 * dir, 0.68 * dir, sub);
          j.spine.rotation.x = 0.26;
        }
      } else if (this.activeSpecial === 'infinity-ten-slash') {
        const beat = Math.min(9, Math.floor(t * 10));
        const sub = (t * 10) % 1;
        const dir = beat % 2 === 0 ? 1 : -1;
        if (beat === 9) {
          this.visualRoot.rotation.y = Math.min(1, sub * 1.4) * Math.PI * 2;
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.5, -0.2, sub), 0.25, 0.15);
          j.rightElbow.rotation.x = -0.25;
          j.spine.rotation.x = 0.35;
        } else {
          this.visualRoot.rotation.y = (beat % 3 === 2 ? 0.25 : -0.18) * dir;
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.8, -0.35, sub),
            THREE.MathUtils.lerp(-0.9 * dir, 1.05 * dir, sub),
            THREE.MathUtils.lerp(-0.7 * dir, 0.5 * dir, sub),
          );
          j.rightElbow.rotation.x = -0.32;
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.5 * dir, 0.6 * dir, sub);
          j.spine.rotation.x = 0.22;
        }
      } else if (this.activeSpecial === 'iron-chain-tempest') {
        const spin = Math.min(1, t / 0.68);
        if (t < 0.68) {
          this.visualRoot.rotation.y = spin * Math.PI * 4;
          j.rightShoulder.rotation.set(-1.15, 0.4, -1.35);
          j.rightElbow.rotation.x = -0.08;
          this.rightHandSocket.rotation.x = Math.PI * 0.72;
          j.leftShoulder.rotation.set(-0.55, 0, 0.9);
          j.chest.rotation.y = 0.45;
          j.spine.rotation.x = 0.2;
        } else {
          const p = (t - 0.68) / 0.32;
          const slam = 1 - Math.pow(1 - Math.min(1, p * 1.5), 3);
          this.visualRoot.rotation.y = 0;
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.46, slam);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.4, -0.15, slam), 0.18, -0.12);
          j.rightElbow.rotation.x = -0.1;
          this.rightHandSocket.rotation.x = Math.PI * 0.92;
        }
      } else if (this.activeSpecial === 'dimension-cutter-rift') {
        if (t < 0.28) {
          const p = t / 0.28;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.79, p);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.28, p);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.68, p);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.28, -1.35, p), -0.85 * p, -0.55);
          j.rightElbow.rotation.x = -0.95;
          this.rightHandSocket.rotation.x = Math.PI * 0.78;
        } else if (t < 0.72) {
          const p = (t - 0.28) / 0.44;
          const ease = 1 - Math.pow(1 - p, 3);
          this.visualRoot.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 2, ease);
          j.hips.position.y = THREE.MathUtils.lerp(0.79, 1.02, Math.sin(p * Math.PI));
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.68, 0.95, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.35, -0.62, ease),
            THREE.MathUtils.lerp(-0.85, 1.32, ease),
            THREE.MathUtils.lerp(-0.55, 0.65, ease),
          );
          j.rightElbow.rotation.x = -0.12;
          this.rightHandSocket.rotation.x = Math.PI * 0.95;
          j.spine.rotation.x = 0.24;
        } else {
          const r = (t - 0.72) / 0.28;
          this.visualRoot.rotation.y = 0;
          j.hips.position.y = THREE.MathUtils.lerp(0.86, 0.93, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.95, 0, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.62, -0.28, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.12, -0.62, r);
          this.rightHandSocket.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.95, Math.PI * 0.44, r);
        }
      } else if (
        this.activeSpecial === 'crescent-wave' ||
        this.activeSpecial === 'seismic-lava-smash' ||
        this.activeSpecial === 'crimson-blood-slash' ||
        this.activeSpecial === 'abyssal-void-cleave' ||
        this.activeSpecial === 'katana-iaido-slash' ||
        this.activeSpecial === 'shadow-phantom-strike' ||
        this.activeSpecial === 'darkness-abyss-rend' ||
        this.activeSpecial === 'sasuke-amaterasu-chidori' ||
        this.activeSpecial === 'ragna-heaven-inversion' ||
        this.activeSpecial === 'totsuka-sealing-slash' ||
        this.activeSpecial === 'gojo-limitless-slash'
      ) {
        if (t < 0.28) {
          const w = t / 0.28;
          j.rightShoulder.rotation.set(
            -1.3 - (this.activeSpecial === 'seismic-lava-smash' || this.activeSpecial === 'darkness-abyss-rend' ? 0.9 : 0) * w,
            -1.1 * w,
            -0.9 * w,
          );
          j.rightElbow.rotation.x = -0.45;
          j.chest.rotation.y = -0.6 * w;
        } else {
          const s = Math.min(1, (t - 0.28) / 0.44);
          const ease = 1 - Math.pow(1 - s, 3);
          j.rightShoulder.rotation.set(
            -1.05,
            THREE.MathUtils.lerp(-1.1, 1.35, ease),
            THREE.MathUtils.lerp(-0.9, 0.55, ease),
          );
          j.rightElbow.rotation.x = -0.15;
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.6, 0.72, ease);
          j.spine.rotation.x = 0.22;
        }
      } else if (this.activeSpecial === 'lunge') {
        const p = Math.sin(Math.min(1, t * 1.15) * Math.PI);
        j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.3, -1.52, p), 0.1, -0.12);
        j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.65, -0.05, p);
        j.spine.rotation.x = 0.28 * p;
        j.chest.rotation.y = -0.25 * p;
      } else if (isMuzanTwinSword) {
        // MUZAN TWIN BLADES 10-hit linked dual-blade combat choreography
        const step = this.comboStep;
        const ease = 1 - Math.pow(1 - Math.min(1, t * 1.48), 3);
        const dir = step % 2 === 0 ? -1 : 1;
        if (step === 10) {
          // Hit 10: 360° whirlwind twin guillotine finisher
          this.visualRoot.rotation.y = Math.min(1, t * 1.35) * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.08, Math.sin(t * Math.PI));
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.55, -0.1, t), 0.28 * t, -0.35);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.55, -0.1, t), -0.28 * t, 0.35);
          j.rightElbow.rotation.x = -0.14;
          j.leftElbow.rotation.x = -0.14;
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.42, t);
        } else if (step === 3 || step === 7) {
          // Hits 3 & 7: Scissoring twin X-cleave across the chest
          j.hips.position.y = 0.85;
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.6, -0.45, ease),
            THREE.MathUtils.lerp(-1.1, 1.05, ease),
            THREE.MathUtils.lerp(-0.85, 0.6, ease),
          );
          j.leftShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.6, -0.45, ease),
            THREE.MathUtils.lerp(1.1, -1.05, ease),
            THREE.MathUtils.lerp(0.85, -0.6, ease),
          );
          j.rightElbow.rotation.x = -0.18;
          j.leftElbow.rotation.x = -0.18;
          j.spine.rotation.x = 0.24;
        } else if (step === 5 || step === 8) {
          // Hits 5 & 8: Coiled low twin-blade piercing thrust (inspired by reference video crouch dash)
          const p = Math.sin(t * Math.PI);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.76, p);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, -1.62, p), 0.14, -0.2);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, -1.62, p), -0.14, 0.2);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -0.05, p);
          j.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.62, -0.05, p);
          j.spine.rotation.x = 0.38 * p;
          j.chest.rotation.y = -0.22 * p * dir;
        } else if (step === 6) {
          // Hit 6: Reverse spinning twin roundhouse slash
          this.visualRoot.rotation.y = ease * Math.PI * 2;
          j.hips.position.y = 0.88;
          j.rightShoulder.rotation.set(-1.15, 0.65, -0.85);
          j.leftShoulder.rotation.set(-1.15, -0.65, 0.85);
          j.rightElbow.rotation.x = -0.16;
          j.leftElbow.rotation.x = -0.16;
          j.spine.rotation.x = 0.22;
        } else if (step === 9) {
          // Hit 9: Dual rising uppercut cross-launch
          j.hips.position.y = THREE.MathUtils.lerp(0.82, 1.04, ease);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.15, -2.35, ease), -0.35, -0.25);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.15, -2.35, ease), 0.35, 0.25);
          j.rightElbow.rotation.x = -0.25;
          j.leftElbow.rotation.x = -0.25;
          j.spine.rotation.x = THREE.MathUtils.lerp(0.32, -0.2, ease);
        } else if (dir > 0) {
          // Odd steps (1, 5-alt): Lead right diagonal slash + off-hand parry cocked back
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.82, -0.36, ease),
            THREE.MathUtils.lerp(-0.78, 1.04, ease),
            THREE.MathUtils.lerp(-0.68, 0.48, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.82, -0.14, ease);
          j.leftShoulder.rotation.set(-0.75, 0.38, 0.55);
          j.leftElbow.rotation.x = -0.75;
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.46, 0.58, ease);
          j.spine.rotation.x = 0.18;
        } else {
          // Even steps (2, 4): Lead left reverse slash + right blade poised
          j.leftShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.82, -0.36, ease),
            THREE.MathUtils.lerp(0.78, -1.04, ease),
            THREE.MathUtils.lerp(0.68, -0.48, ease),
          );
          j.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.82, -0.14, ease);
          j.rightShoulder.rotation.set(-0.75, -0.38, -0.55);
          j.rightElbow.rotation.x = -0.75;
          j.chest.rotation.y = THREE.MathUtils.lerp(0.46, -0.58, ease);
          j.spine.rotation.x = 0.18;
        }
      } else if (isInfinitySword) {
        // Infinity Sword 10-hit consecutive combo choreography
        const step = this.comboStep;
        const dir = step % 2 === 0 ? -1 : 1;
        if (step === 10) {
          this.visualRoot.rotation.y = Math.min(1, t * 1.3) * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.05, Math.sin(t * Math.PI));
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.5, -0.15, t), 0.2 * t, 0.14 * t);
          j.rightElbow.rotation.x = -0.18;
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.15, 0.36, t);
        } else if (step === 5 || step === 8) {
          // Rapid forward piercing thrust
          const p = Math.sin(t * Math.PI);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.35, -1.55, p), 0.08 * dir, -0.12);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.65, -0.06, p);
          j.chest.rotation.y = -0.32 * p * dir;
          j.spine.rotation.x = 0.24 * p;
        } else {
          // High-speed alternating diagonal/horizontal slashes
          const tilt = ((step % 3) - 1) * 0.34;
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.45), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.75 + tilt, -0.38 - tilt, ease),
            THREE.MathUtils.lerp(-0.75 * dir, 0.98 * dir, ease),
            THREE.MathUtils.lerp(-0.65 * dir, 0.48 * dir, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.85, -0.16, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.42 * dir, 0.56 * dir, ease);
          j.spine.rotation.x = 0.16;
        }
      } else if (isIronChainSword) {
        // Iron Chain 4-step varied combat style & linked whip combos
        const step = this.comboStep;
        if (step === 1) {
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.4), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.65, -0.45, ease),
            THREE.MathUtils.lerp(-0.8, 0.95, ease),
            THREE.MathUtils.lerp(-0.7, 0.45, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.7, -0.08, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.45, 0.65, ease);
        } else if (step === 2) {
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.4), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.1, -0.8, ease),
            THREE.MathUtils.lerp(0.95, -1.05, ease),
            THREE.MathUtils.lerp(0.45, -0.85, ease),
          );
          j.rightElbow.rotation.x = -0.1;
          j.chest.rotation.y = THREE.MathUtils.lerp(0.65, -0.72, ease);
        } else if (step === 3) {
          // Rising hooked chain uppercut pull
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.35), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(0.25, -2.15, ease),
            THREE.MathUtils.lerp(-0.3, 0.4, ease),
            -0.24,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.3, -0.55, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.28, -0.18, ease);
        } else {
          // Step 4: Overhead Iron Head Crusher Slam
          if (t < 0.36) {
            const w = t / 0.36;
            j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.12, w);
            j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, -2.75, w), 0, -0.2);
            j.rightElbow.rotation.x = -0.35;
            j.spine.rotation.x = -0.2 * w;
          } else {
            const s = (t - 0.36) / 0.64;
            const slam = 1 - Math.pow(1 - Math.min(1, s * 1.5), 3);
            j.hips.position.y = THREE.MathUtils.lerp(1.12, 0.82, slam);
            j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.75, -0.1, slam), 0.16 * slam, 0.12 * slam);
            j.rightElbow.rotation.x = -0.08;
            j.spine.rotation.x = THREE.MathUtils.lerp(-0.2, 0.44, slam);
          }
        }
      } else if (isDimensionCutterSword) {
        // Dimension Cutter 4-step spatial cleave combo
        const step = this.comboStep;
        const dir = step % 2 === 0 ? -1 : 1;
        if (step === 4) {
          const spin = Math.min(1, t / 0.72);
          this.visualRoot.rotation.y = spin * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.04, Math.sin(t * Math.PI));
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.65, -0.22, t), 0.35 * t, 0.25 * t);
          j.rightElbow.rotation.x = -0.12;
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.38, t);
        } else {
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.4), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.68, -0.36, ease),
            THREE.MathUtils.lerp(-0.82 * dir, 1.08 * dir, ease),
            THREE.MathUtils.lerp(-0.68 * dir, 0.52 * dir, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.78, -0.14, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.46 * dir, 0.64 * dir, ease);
          j.spine.rotation.x = 0.18;
        }
      } else if (isElementalSword) {
        // Flowing 4-step Water Combo choreography
        const step = this.comboStep;
        if (step === 4) {
          const spin = Math.min(1, t / 0.72);
          this.visualRoot.rotation.y = spin * Math.PI * 2;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.08, Math.sin(t * Math.PI));
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.72, -0.14, t), 0.28 * t, 0.18 * t);
          j.rightElbow.rotation.x = -0.14;
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.18, 0.42, t);
        } else if (step === 3) {
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.4), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(0.28, -2.25, ease),
            THREE.MathUtils.lerp(-0.28, 0.42, ease),
            -0.22,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.28, -0.5, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.26, -0.16, ease);
        } else {
          const dir = step === 2 ? -1 : 1;
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.42), 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.62, -0.38, ease),
            THREE.MathUtils.lerp(-0.88 * dir, 1.06 * dir, ease),
            THREE.MathUtils.lerp(-0.68 * dir, 0.52 * dir, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.82, -0.14, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.48 * dir, 0.62 * dir, ease);
          j.spine.rotation.x = 0.18;
        }
      } else if (isVoidSword && this.comboStep === 1) {
        // Void Destroyer Unique Combo 1: Low-stance inverted Void Rift Cross-Slash
        if (t < 0.26) {
          const w = t / 0.26;
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 0.81, w);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.26, w);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, -0.78, w);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.3, -1.25, w), -0.95 * w, -0.82 * w);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.55, -1.05, w);
          j.leftShoulder.rotation.set(-0.5 * w, 0.4 * w, 0.45 * w);
        } else if (t < 0.64) {
          const s = (t - 0.26) / 0.38;
          const ease = 1 - Math.pow(1 - s, 3);
          j.hips.position.y = THREE.MathUtils.lerp(0.81, 0.94, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.26, 0.16, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.78, 0.88, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.25, -0.58, ease),
            THREE.MathUtils.lerp(-0.95, 1.18, ease),
            THREE.MathUtils.lerp(-0.82, 0.62, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-1.05, -0.1, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.5, 0.45, ease), -0.3 * ease, 0.25);
        } else {
          const r = (t - 0.64) / 0.36;
          j.chest.rotation.y = THREE.MathUtils.lerp(0.88, 0, r);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.58, -0.28, r),
            THREE.MathUtils.lerp(1.18, 0, r),
            THREE.MathUtils.lerp(0.62, -0.18, r),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.1, -0.62, r);
        }
      } else if (isVoidSword && this.comboStep === 2) {
        // Void Destroyer Unique Combo 2: Leaping Abyssal Lightning Guillotine Slam
        if (t < 0.34) {
          const w = t / 0.34;
          const lift = Math.sin(w * Math.PI * 0.5);
          j.hips.position.y = THREE.MathUtils.lerp(0.93, 1.32, lift);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.04, -0.24, w);
          j.chest.rotation.y = THREE.MathUtils.lerp(0, 0.22, w);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.35, -2.85, w), -0.12 * w, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.55, -0.68, w);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.1, -2.5, w), 0.24 * w, 0.22 * w);
          j.leftKnee.rotation.x = 0.55 * lift;
          j.rightKnee.rotation.x = 0.42 * lift;
        } else if (t < 0.68) {
          const s = (t - 0.34) / 0.34;
          const ease = 1 - Math.pow(1 - s, 4);
          j.hips.position.y = THREE.MathUtils.lerp(1.32, 0.78, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.24, 0.46, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.22, -0.3, ease);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-2.85, -0.05, ease),
            0.22 * ease,
            0.16 * ease,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.68, -0.08, ease);
          j.leftShoulder.rotation.set(THREE.MathUtils.lerp(-2.5, 0.45, ease), 0, 0.28);
        } else {
          const r = (t - 0.68) / 0.32;
          j.hips.position.y = THREE.MathUtils.lerp(0.78, 0.93, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.46, 0.04, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.3, 0, r);
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.05, -0.32, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.08, -0.62, r);
        }
      } else if (this.comboStep === 3) {
        if (t < 0.32) {
          const w = t / 0.32;
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.4, -2.55, w), 0, -0.2);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.5, -0.75, w);
          j.leftShoulder.rotation.x = -1.8 * w;
          j.spine.rotation.x = -0.12 * w;
        } else if (t < 0.66) {
          const s = (t - 0.32) / 0.34;
          const ease = 1 - Math.pow(1 - s, 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-2.55, -0.18, ease),
            0.18 * ease,
            0.15 * ease,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.75, -0.18, ease);
          j.leftShoulder.rotation.x = THREE.MathUtils.lerp(-1.8, 0.35, ease);
          j.spine.rotation.x = THREE.MathUtils.lerp(-0.12, 0.34, ease);
        } else {
          const r = (t - 0.66) / 0.34;
          j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.18, -0.32, r), 0, -0.18);
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.18, -0.62, r);
          j.spine.rotation.x = THREE.MathUtils.lerp(0.34, 0.04, r);
        }
      } else {
        const dir = this.comboStep === 2 ? -1 : 1;
        if (t < 0.26) {
          const w = t / 0.26;
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.3, -1.72, w),
            -0.55 * dir * w,
            -0.65 * dir * w,
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.55, -0.92, w);
          j.chest.rotation.y = -0.32 * dir * w;
        } else if (t < 0.64) {
          const s = (t - 0.26) / 0.38;
          const ease = 1 - Math.pow(1 - s, 3);
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.72, -0.42, ease),
            THREE.MathUtils.lerp(-0.55 * dir, 0.92 * dir, ease),
            THREE.MathUtils.lerp(-0.65 * dir, 0.45 * dir, ease),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.92, -0.2, ease);
          j.chest.rotation.y = THREE.MathUtils.lerp(-0.32 * dir, 0.48 * dir, ease);
          j.spine.rotation.x = 0.14;
        } else {
          const r = (t - 0.64) / 0.36;
          j.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-0.42, -0.28, r),
            THREE.MathUtils.lerp(0.92 * dir, 0, r),
            THREE.MathUtils.lerp(0.45 * dir, -0.18, r),
          );
          j.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.2, -0.62, r);
          j.chest.rotation.y = THREE.MathUtils.lerp(0.48 * dir, 0, r);
        }
      }

      if ((!this.activeSpecial && this.bufferedAttack && t >= 0.88) || t >= 1) {
        if (
          this.activeSpecial === 'whirlwind' ||
          this.activeSpecial === 'infinity-ten-slash' ||
          this.activeSpecial === 'muzan-crimson-twin-storm' ||
          this.activeSpecial === 'iron-chain-tempest' ||
          this.activeSpecial === 'dimension-cutter-rift' ||
          this.activeSpecial === 'toji-inverted-spear' ||
          this.activeSpecial === 'elemental-lightning-thunder' ||
          this.swordEquippedId === INFINITY_SWORD_ID ||
          this.swordEquippedId === MUZAN_TWIN_BLADES_ID ||
          this.swordEquippedId === DIMENSION_CUTTER_SWORD_ID ||
          this.swordEquippedId === ELEMENTAL_SWORD_ID ||
          this.swordEquippedId === TOTSUKA_SWORD_ID ||
          this.swordEquippedId === GOJO_SWORD_ID
        ) {
          this.visualRoot.rotation.y = 0;
        }
        this.isAttacking = false;
        this.activeSpecial = null;
        if (this.bufferedAttack) {
          const maxSteps = this.getMaxComboSteps();
          this.startComboStep((this.comboStep % maxSteps) + 1);
          swingStarted = true;
          swingComboStep = this.comboStep;
        }
      }
    }

    // Natural hand-to-mouth eating overlay while standing or walking
    if (this.eatHandTimer > 0 && !this.isAttacking) {
      const eatCycle = Math.sin(((this.eatHandDuration - this.eatHandTimer) / this.eatHandDuration) * Math.PI * 5);
      const biteWave = 0.5 + 0.5 * eatCycle;
      j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -1.32 - biteWave * 0.3, 18, dt);
      j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.44, 18, dt);
      j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, 0.16, 18, dt);
      j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -1.62 - biteWave * 0.25, 18, dt);
      this.rightHandSocket.rotation.x = THREE.MathUtils.damp(this.rightHandSocket.rotation.x, Math.PI * 0.12, 18, dt);
      j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, 0.16 + Math.abs(eatCycle) * 0.08, 16, dt);
      j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, -0.06, 12, dt);
    }

    // Player INFINITY Domain Expansion signature two-finger hand seal cast pose (non-blocking)
    if (this.playerInfinityCastTimer > 0) {
      this.playerInfinityCastTimer = Math.max(0, this.playerInfinityCastTimer - dt);
      if (!this.isAttacking && !this.isDodging && !this.isGuardianComboActive && !this.isGuardianThunderActive) {
        const castRatio = this.playerInfinityCastTimer / this.playerInfinityCastDuration;
        const hold = Math.sin(Math.min(1, castRatio * 1.35) * Math.PI * 0.5);
        j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, -1.56 * hold, 18, dt);
        j.rightShoulder.rotation.y = THREE.MathUtils.damp(j.rightShoulder.rotation.y, 0.24 * hold, 18, dt);
        j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, 0.24 * hold, 18, dt);
        j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, -1.16 * hold, 18, dt);
        j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, -0.05 * hold, 14, dt);
      }

      // Animate Gojo crossed two-finger Limitless/Infinity seal on right hand
      const tHand = this.idleTime;
      const pulse = Math.sin(tHand * 7.6) * 0.08;
      const flexWave = Math.sin(tHand * 5.0);
      const rf = this.rightHandFingers;
      this.rightHandGroup.rotation.x = THREE.MathUtils.damp(this.rightHandGroup.rotation.x, 0.2, 18, dt);
      this.rightHandGroup.rotation.y = THREE.MathUtils.damp(this.rightHandGroup.rotation.y, -0.58, 18, dt);
      this.rightHandGroup.rotation.z = THREE.MathUtils.damp(this.rightHandGroup.rotation.z, -0.14 + pulse * 0.4, 18, dt);

      rf.thumb.proximal.rotation.x = THREE.MathUtils.damp(rf.thumb.proximal.rotation.x, -0.22, 18, dt);
      rf.thumb.proximal.rotation.y = THREE.MathUtils.damp(rf.thumb.proximal.rotation.y, 0.48, 18, dt);
      rf.thumb.proximal.rotation.z = THREE.MathUtils.damp(rf.thumb.proximal.rotation.z, -0.82 - pulse * 0.35, 18, dt);
      rf.thumb.distal.rotation.z = THREE.MathUtils.damp(rf.thumb.distal.rotation.z, -0.95, 18, dt);

      rf.index.proximal.rotation.x = THREE.MathUtils.damp(rf.index.proximal.rotation.x, 0.26 + flexWave * 0.06, 20, dt);
      rf.index.proximal.rotation.y = THREE.MathUtils.damp(rf.index.proximal.rotation.y, 0.16, 20, dt);
      rf.index.proximal.rotation.z = THREE.MathUtils.damp(rf.index.proximal.rotation.z, 0.04 + pulse * 0.3, 20, dt);
      rf.index.distal.rotation.z = THREE.MathUtils.damp(rf.index.distal.rotation.z, -0.06, 20, dt);

      rf.middle.proximal.rotation.x = THREE.MathUtils.damp(rf.middle.proximal.rotation.x, -0.22 - flexWave * 0.06, 20, dt);
      rf.middle.proximal.rotation.y = THREE.MathUtils.damp(rf.middle.proximal.rotation.y, -0.14, 20, dt);
      rf.middle.proximal.rotation.z = THREE.MathUtils.damp(rf.middle.proximal.rotation.z, -0.08 - pulse * 0.3, 20, dt);
      rf.middle.distal.rotation.z = THREE.MathUtils.damp(rf.middle.distal.rotation.z, -0.12, 20, dt);

      rf.ring.proximal.rotation.z = THREE.MathUtils.damp(rf.ring.proximal.rotation.z, -1.42 - Math.sin(tHand * 6.5) * 0.08, 20, dt);
      rf.ring.distal.rotation.z = THREE.MathUtils.damp(rf.ring.distal.rotation.z, -1.45, 20, dt);
      rf.pinky.proximal.rotation.z = THREE.MathUtils.damp(rf.pinky.proximal.rotation.z, -1.5 - Math.cos(tHand * 6.5) * 0.08, 20, dt);
      rf.pinky.distal.rotation.z = THREE.MathUtils.damp(rf.pinky.distal.rotation.z, -1.48, 20, dt);

      // Left hand relaxed open focus pose
      const lf = this.leftHandFingers;
      this.leftHandGroup.rotation.y = THREE.MathUtils.damp(this.leftHandGroup.rotation.y, 0.2, 14, dt);
      lf.index.proximal.rotation.z = THREE.MathUtils.damp(lf.index.proximal.rotation.z, 0.1 + pulse * 0.35, 14, dt);
      lf.middle.proximal.rotation.z = THREE.MathUtils.damp(lf.middle.proximal.rotation.z, 0.18 + pulse * 0.3, 14, dt);

      if (this.hoodieEquippedId === GOJO_OUTFIT_ID) {
        this.irisMat.emissiveIntensity = 2.6 + Math.sin(tHand * 12) * 0.25;
        this.gojoEyeGlowMat.opacity = 0.62 + Math.sin(tHand * 10) * 0.12;
      }
      this.rightHandSocket.visible = this.eatHandTimer > 0;
    } else {
      // Smoothly return right & left fingers to natural rest grip
      const rf = this.rightHandFingers;
      this.rightHandGroup.rotation.x = THREE.MathUtils.damp(this.rightHandGroup.rotation.x, 0, 14, dt);
      this.rightHandGroup.rotation.y = THREE.MathUtils.damp(this.rightHandGroup.rotation.y, 0, 14, dt);
      this.rightHandGroup.rotation.z = THREE.MathUtils.damp(this.rightHandGroup.rotation.z, 0, 14, dt);
      rf.thumb.proximal.rotation.x = THREE.MathUtils.damp(rf.thumb.proximal.rotation.x, -0.46, 14, dt);
      rf.thumb.proximal.rotation.y = THREE.MathUtils.damp(rf.thumb.proximal.rotation.y, 0, 14, dt);
      rf.thumb.proximal.rotation.z = THREE.MathUtils.damp(rf.thumb.proximal.rotation.z, -0.12, 14, dt);
      rf.thumb.distal.rotation.z = THREE.MathUtils.damp(rf.thumb.distal.rotation.z, 0, 14, dt);
      for (const f of [rf.index, rf.middle, rf.ring, rf.pinky]) {
        f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, 0, 14, dt);
        f.proximal.rotation.y = THREE.MathUtils.damp(f.proximal.rotation.y, 0, 14, dt);
        f.proximal.rotation.z = THREE.MathUtils.damp(f.proximal.rotation.z, -0.22, 14, dt);
        f.distal.rotation.z = THREE.MathUtils.damp(f.distal.rotation.z, -0.18, 14, dt);
      }

      const lf = this.leftHandFingers;
      this.leftHandGroup.rotation.y = THREE.MathUtils.damp(this.leftHandGroup.rotation.y, 0, 14, dt);
      lf.index.proximal.rotation.z = THREE.MathUtils.damp(lf.index.proximal.rotation.z, 0.22, 14, dt);
      lf.middle.proximal.rotation.z = THREE.MathUtils.damp(lf.middle.proximal.rotation.z, 0.22, 14, dt);

      if (this.hoodieEquippedId === GOJO_OUTFIT_ID) {
        this.irisMat.emissiveIntensity = THREE.MathUtils.damp(this.irisMat.emissiveIntensity, 1.85, 10, dt);
        this.gojoEyeGlowMat.opacity = THREE.MathUtils.damp(this.gojoEyeGlowMat.opacity, 0.36, 10, dt);
      }
      this.rightHandSocket.visible = true;
    }

    this.updateDefaultHeroCoatPhysics(dt, horizontalSpeed, heightAboveGround);

    return {
      footstep,
      hitWindowTriggered,
      attackKind,
      comboStep: triggeredComboStep,
      specialId: triggeredSpecialId,
      guardianStrikeIndex,
      specialMultiStrikeIndex,
      thunderStrikeTriggered,
      swingStarted,
      swingComboStep,
    };
  }

  private updateDefaultHeroCoatPhysics(
    dt: number,
    horizontalSpeed: number,
    heightAboveGround: number,
  ): void {
    if (!this.isDefaultHeroActive) return;
    const j = this.joints;
    const speedFlare = THREE.MathUtils.clamp(horizontalSpeed * 0.036, 0, 0.34);
    const airFlare = THREE.MathUtils.clamp(heightAboveGround * 0.14, 0, 0.24);
    const windWave = Math.sin(this.idleTime * 3.1) * (0.025 + speedFlare * 0.22);

    const leftLegBackSwing = Math.max(0, j.leftHip.rotation.x);
    const leftLegFwdSwing = Math.max(0, -j.leftHip.rotation.x);
    const rightLegBackSwing = Math.max(0, j.rightHip.rotation.x);
    const rightLegFwdSwing = Math.max(0, -j.rightHip.rotation.x);

    this.defaultHeroCoatTailL.rotation.z = THREE.MathUtils.damp(
      this.defaultHeroCoatTailL.rotation.z,
      0.08 + speedFlare * 0.36 + airFlare * 0.4 + leftLegFwdSwing * 0.24 + windWave * 0.5,
      14,
      dt,
    );
    this.defaultHeroCoatTailL.rotation.x = THREE.MathUtils.damp(
      this.defaultHeroCoatTailL.rotation.x,
      0.06 + speedFlare * 0.52 + airFlare * 0.45 + leftLegBackSwing * 0.55 - leftLegFwdSwing * 0.08,
      14,
      dt,
    );

    this.defaultHeroCoatTailR.rotation.z = THREE.MathUtils.damp(
      this.defaultHeroCoatTailR.rotation.z,
      -(0.08 + speedFlare * 0.36 + airFlare * 0.4 + rightLegFwdSwing * 0.24 - windWave * 0.5),
      14,
      dt,
    );
    this.defaultHeroCoatTailR.rotation.x = THREE.MathUtils.damp(
      this.defaultHeroCoatTailR.rotation.x,
      0.06 + speedFlare * 0.52 + airFlare * 0.45 + rightLegBackSwing * 0.55 - rightLegFwdSwing * 0.08,
      14,
      dt,
    );

    const maxBackLeg = Math.max(leftLegBackSwing, rightLegBackSwing);
    this.defaultHeroCoatTailBack.rotation.x = THREE.MathUtils.damp(
      this.defaultHeroCoatTailBack.rotation.x,
      0.1 + speedFlare * 0.72 + airFlare * 0.55 + maxBackLeg * 0.65 + windWave,
      14,
      dt,
    );

    this.defaultHeroHipChain.rotation.z = THREE.MathUtils.damp(
      this.defaultHeroHipChain.rotation.z,
      0.03 + speedFlare * 0.24 - this.turnBank * 0.22 + Math.sin(this.idleTime * 2.6) * 0.025,
      14,
      dt,
    );
    this.defaultHeroHipChain.rotation.x = THREE.MathUtils.damp(
      this.defaultHeroHipChain.rotation.x,
      -j.leftHip.rotation.x * 0.34 + speedFlare * 0.22,
      14,
      dt,
    );
  }

  public dispose(): void {
    this.geometriesToDispose.forEach((g) => g.dispose());
    this.materialsToDispose.forEach((m) => m.dispose());
    this.sixEyesTex.dispose();
    this.solidWhiteIrisTex.dispose();
  }
}
