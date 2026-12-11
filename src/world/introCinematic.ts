import * as THREE from 'three';
import { EquippedGear, MovementState } from '../types/game';
import { SURFACE_PORTAL_POS } from './bossArena';
import { PlayerCharacter } from './character';
import { CombatVfxSystem } from './combatVfx';
import { buildDarknessKingRig, DarknessKingRig } from './darknessKingModel';
import {
  BASIC_HOODIE_ID,
  GUARDIAN_CROWN_ID,
  GUARDIAN_HUNTER_HOODIE_ID,
  GUARDIAN_SWORD_ID,
  VOID_DESTROYER_SWORD_ID,
} from './items';
import { SECOND_GATE_POS } from './secondBossGate';
import {
  buildFoundingTitanShadowRig,
  buildTitanModels,
  FoundingTitanShadowRig,
  TitanModelsBundle,
} from './titanModels';
import { WarArmyModelPool, WarArticulatedRig } from './warArmyModels';

export const INTRO_TOTAL_DURATION = 60.0;

export type IntroSceneId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type IntroCueEventId =
  | 'scene1-night-wind'
  | 'scene2-omen'
  | 'scene3-gates-open'
  | 'scene4-monsters-emerge'
  | 'scene5-titan-roar'
  | 'scene5-titan-transform'
  | 'scene5-darkness-impact'
  | 'scene6-hero-awaken'
  | 'scene7-arise-shadows'
  | 'scene8-army-unite'
  | 'scene9-weapon-surge'
  | 'scene10-thunder-slash'
  | 'scene11-city-fate'
  | 'scene12-title-crest';

export interface IntroSubtitleCue {
  id: string;
  scene: IntroSceneId;
  startSec: number;
  endSec: number;
  textAr: string;
  textEn: string;
  taglineEn?: string;
}

export interface IntroOverlaySnapshot {
  active: boolean;
  elapsed: number;
  duration: number;
  progress: number;
  scene: IntroSceneId;
  sceneTitleAr: string;
  sceneTitleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  subtitleOpacity: number;
  subtitleOffsetPx: number;
  fadeOpacity: number;
  flashOpacity: number;
  flashColor: string;
  titleRevealProgress: number;
  animeSpeedLines: boolean;
  audioSuspended: boolean;
}

export const INTRO_SCENE_META: Record<
  IntroSceneId,
  { titleAr: string; titleEn: string }
> = {
  1: { titleAr: 'مدينة في الظلام', titleEn: 'CITY IN DARKNESS' },
  2: { titleAr: 'انهيار الأمان', titleEn: 'SAFETY LOST' },
  3: { titleAr: 'البوابات الغامضة', titleEn: 'MYSTERIOUS GATES' },
  4: { titleAr: 'غزو الوحوش', titleEn: 'MERCILESS MONSTERS' },
  5: { titleAr: 'زعماء الظلام', titleEn: 'COLOSSAL BOSSES' },
  6: { titleAr: 'قوة الظلام الأخرى', titleEn: 'ANOTHER POWER' },
  7: { titleAr: 'تحويل الأعداء إلى ظلال', titleEn: 'SHADOW EXTRACTION' },
  8: { titleAr: 'جيش الظلال', titleEn: 'GATHER YOUR ARMY' },
  9: { titleAr: 'تطوير الأسلحة والقوة', titleEn: 'TRANSCEND LIMITS' },
  10: { titleAr: 'أقوى التحديات', titleEn: 'GREATEST CHALLENGES' },
  11: { titleAr: 'مصير المدينة', titleEn: 'FATE OF THE CITY' },
  12: { titleAr: 'KIRO CITY – RISE OF THE HOOD', titleEn: 'YOUR LEGEND BEGINS NOW.' },
};

export const INTRO_SUBTITLE_CUES: readonly IntroSubtitleCue[] = [
  {
    id: 'beat-01',
    scene: 1,
    startSec: 0.0,
    endSec: 5.0,
    textAr: 'في مدينةٍ غارقة في الظلام...',
    textEn: '',
  },
  {
    id: 'beat-02',
    scene: 2,
    startSec: 5.0,
    endSec: 10.0,
    textAr: 'لم يعد الأمان موجوداً.',
    textEn: '',
  },
  {
    id: 'beat-03',
    scene: 3,
    startSec: 10.0,
    endSec: 15.0,
    textAr: 'بوابات غامضة بدأت بالظهور.',
    textEn: '',
  },
  {
    id: 'beat-04',
    scene: 4,
    startSec: 15.0,
    endSec: 20.0,
    textAr: 'ومن خلفها خرجت وحوش لا ترحم.',
    textEn: '',
  },
  {
    id: 'beat-05',
    scene: 5,
    startSec: 20.0,
    endSec: 25.0,
    textAr: 'زعماء أقوى من كل التوقعات.',
    textEn: '',
  },
  {
    id: 'beat-06',
    scene: 6,
    startSec: 25.0,
    endSec: 30.0,
    textAr: 'لكن الظلام يحمل قوة أخرى.',
    textEn: '',
  },
  {
    id: 'beat-07',
    scene: 7,
    startSec: 30.0,
    endSec: 35.0,
    textAr: 'قوة تستطيع تحويل الأعداء إلى ظلال.',
    textEn: '',
  },
  {
    id: 'beat-08',
    scene: 8,
    startSec: 35.0,
    endSec: 40.0,
    textAr: 'اجمع جيشك واصنع أسطورتك.',
    textEn: '',
  },
  {
    id: 'beat-09',
    scene: 9,
    startSec: 40.0,
    endSec: 45.0,
    textAr: 'طوّر أسلحتك وتجاوز حدود قوتك.',
    textEn: '',
  },
  {
    id: 'beat-10',
    scene: 10,
    startSec: 45.0,
    endSec: 50.0,
    textAr: 'واجه أقوى التحديات.',
    textEn: '',
  },
  {
    id: 'beat-11',
    scene: 11,
    startSec: 50.0,
    endSec: 55.0,
    textAr: 'مصير المدينة بين يديك.',
    textEn: '',
  },
  {
    id: 'beat-12',
    scene: 12,
    startSec: 55.0,
    endSec: 60.0,
    textAr: '',
    textEn: 'KIRO CITY – RISE OF THE HOOD',
    taglineEn: 'YOUR LEGEND BEGINS NOW.',
  },
];

interface PortalRig {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  disc: THREE.Mesh;
  pillar: THREE.Mesh;
}

interface AzraelShowcaseRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  runeOrbit: THREE.Group;
  capeGroup: THREE.Group;
}

interface UmbraWingShowcaseRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
}

export interface IntroDirectorCallbacks {
  onCue: (cue: IntroCueEventId) => void;
  onSubtitleCueStart: (cue: IntroSubtitleCue) => void;
}

export interface IntroFrameOutput {
  scene: IntroSceneId;
  abyssTint: number;
  fov: number;
  shake: number;
  fadeOpacity: number;
  flashOpacity: number;
  flashColor: string;
  titleRevealProgress: number;
  animeSpeedLines: boolean;
  subtitleAr: string;
  subtitleEn: string;
  subtitleOpacity: number;
  subtitleOffsetPx: number;
  focusPos: THREE.Vector3;
}

// Reusable scratch math objects (zero per-frame allocations)
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _vfxPos = new THREE.Vector3();
const _focusPos = new THREE.Vector3();
const _aPos = new THREE.Vector3();
const _bPos = new THREE.Vector3();
const _aLook = new THREE.Vector3();
const _bLook = new THREE.Vector3();

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export class IntroCinematicDirector {
  public readonly root = new THREE.Group();
  private built = false;
  private disposed = false;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private warPool: WarArmyModelPool | null = null;
  private guardianPortal: PortalRig | null = null;
  private riftPortalEast: PortalRig | null = null;
  private riftPortalAbyss: PortalRig | null = null;

  private plazaMonsters: Array<{
    rig: WarArticulatedRig;
    type: 'fast' | 'ranged' | 'armored' | 'massive';
    baseX: number;
    baseZ: number;
    yaw: number;
    phase: number;
    shatteredAt: number;
  }> = [];

  private streetMonsters: Array<{
    rig: WarArticulatedRig;
    type: 'fast' | 'ranged' | 'armored' | 'massive';
    baseX: number;
    baseZ: number;
    yaw: number;
    phase: number;
  }> = [];

  private warDarkBossRig: WarArticulatedRig | null = null;
  private titanModels: TitanModelsBundle | null = null;
  private titanRoot = new THREE.Group();
  private darknessKingRig: DarknessKingRig | null = null;
  private foundingShadowRig: FoundingTitanShadowRig | null = null;
  private azraelRig: AzraelShowcaseRig | null = null;
  private umbraRig: UmbraWingShowcaseRig | null = null;

  private active = false;
  private elapsed = 0;
  private firedCues = new Set<string>();
  private firedSubIds = new Set<string>();
  private periodicTick = 0;

  constructor() {
    this.root.visible = false;
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private ensureBuilt(): void {
    if (this.built || this.disposed) return;
    this.built = true;

    this.warPool = new WarArmyModelPool();

    // 1. Dimensional Rift Portals at real Gate locations
    this.guardianPortal = this.createPortalRig(0x38bdf8, 0x0ea5e9, 4.2, 26);
    this.guardianPortal.group.position.set(
      SURFACE_PORTAL_POS.x,
      0.2,
      SURFACE_PORTAL_POS.z + 1.4,
    );
    this.root.add(this.guardianPortal.group);

    this.riftPortalEast = this.createPortalRig(0x9333ea, 0x38bdf8, 3.1, 18);
    this.riftPortalEast.group.position.set(11.5, 0.2, -23.5);
    this.riftPortalEast.group.rotation.y = -0.35;
    this.root.add(this.riftPortalEast.group);

    this.riftPortalAbyss = this.createPortalRig(0xe11d48, 0x9333ea, 4.4, 28);
    this.riftPortalAbyss.group.position.set(
      SECOND_GATE_POS.x + 2.4,
      0.2,
      SECOND_GATE_POS.z,
    );
    this.riftPortalAbyss.group.rotation.y = Math.PI / 2;
    this.root.add(this.riftPortalAbyss.group);

    // 2. Street Invasion Monsters (Scenes 4 & 8)
    const streetSpecs: Array<{
      type: 'fast' | 'ranged' | 'armored' | 'massive';
      x: number;
      z: number;
      yaw: number;
    }> = [
      { type: 'armored', x: -46, z: -20.2, yaw: Math.PI / 2 },
      { type: 'fast', x: -42, z: -24.0, yaw: Math.PI / 2 - 0.18 },
      { type: 'fast', x: -40, z: -18.5, yaw: Math.PI / 2 + 0.14 },
      { type: 'ranged', x: -44, z: -22.2, yaw: Math.PI / 2 },
      { type: 'massive', x: -37, z: -21.8, yaw: Math.PI / 2 },
      { type: 'fast', x: 7.2, z: -25.0, yaw: 0.2 },
      { type: 'armored', x: -6.5, z: -24.5, yaw: -0.25 },
      { type: 'ranged', x: 2.2, z: -28.0, yaw: 0.1 },
    ];
    streetSpecs.forEach((spec, idx) => {
      const rig = this.warPool!.createWarMonsterRig(spec.type);
      rig.root.position.set(spec.x, 0, spec.z);
      rig.root.rotation.y = spec.yaw;
      this.root.add(rig.root);
      this.streetMonsters.push({
        rig,
        type: spec.type,
        baseX: spec.x,
        baseZ: spec.z,
        yaw: spec.yaw,
        phase: idx * 0.9,
      });
    });

    // 3. Sahat Al-Yasmin Showcase Monsters (Scene 10 shattered by hero finisher)
    const plazaSpecs: Array<{
      type: 'fast' | 'ranged' | 'armored' | 'massive';
      x: number;
      z: number;
      yaw: number;
    }> = [
      { type: 'fast', x: -3.2, z: 0.6, yaw: 0.65 },
      { type: 'fast', x: 3.3, z: 0.5, yaw: -0.65 },
      { type: 'armored', x: -2.2, z: -1.4, yaw: 0.25 },
      { type: 'ranged', x: 2.3, z: -1.2, yaw: -0.28 },
    ];
    plazaSpecs.forEach((spec, idx) => {
      const rig = this.warPool!.createWarMonsterRig(spec.type);
      rig.root.position.set(spec.x, 0, spec.z);
      rig.root.rotation.y = spec.yaw;
      this.root.add(rig.root);
      this.plazaMonsters.push({
        rig,
        type: spec.type,
        baseX: spec.x,
        baseZ: spec.z,
        yaw: spec.yaw,
        phase: idx * 1.1,
        shatteredAt: 46.25 + idx * 0.14,
      });
    });

    // War Darkness Boss for Shadow Army standoff (Scene 8 & 10)
    this.warDarkBossRig = this.warPool.createWarBossRig('war-boss-darkness', false);
    this.warDarkBossRig.root.position.set(0, 0, -8.5);
    this.warDarkBossRig.root.rotation.y = 0;
    this.root.add(this.warDarkBossRig.root);

    // 4. First Guardian / Founding Titan Models (Scene 5A)
    this.titanModels = buildTitanModels();
    this.titanRoot.position.set(0, 0, -24.5);
    this.titanRoot.add(this.titanModels.attacking.root);
    this.titanRoot.add(this.titanModels.founding.root);
    this.titanModels.founding.root.visible = false;
    this.root.add(this.titanRoot);

    // 5. Darkness King Rig (Scene 5B)
    this.darknessKingRig = buildDarknessKingRig();
    this.darknessKingRig.root.position.set(-42, 0, -22);
    this.darknessKingRig.root.rotation.y = Math.PI / 2;
    this.root.add(this.darknessKingRig.root);

    // 6. Founding Titan Shadow Rig (Scene 8 army showcase)
    this.foundingShadowRig = buildFoundingTitanShadowRig(0x38bdf8);
    this.foundingShadowRig.root.position.set(0, 0, -2.5);
    this.foundingShadowRig.root.rotation.y = Math.PI;
    this.foundingShadowRig.root.scale.setScalar(0.66);
    this.root.add(this.foundingShadowRig.root);

    // 7. Azrael (S-Rank Abyss Dragon Knight) & Umbra Wing (Sky Savior)
    this.azraelRig = this.buildAzraelShowcaseRig();
    this.root.add(this.azraelRig.root);

    this.umbraRig = this.buildUmbraWingShowcaseRig();
    this.root.add(this.umbraRig.root);
  }

  private createPortalRig(
    primaryHex: number,
    secondaryHex: number,
    radius: number,
    pillarHeight: number,
  ): PortalRig {
    const group = new THREE.Group();

    const outerGeo = this.regGeo(new THREE.TorusGeometry(radius, 0.22, 12, 48));
    const outerMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const outerRing = new THREE.Mesh(outerGeo, outerMat);
    outerRing.position.y = radius + 0.35;

    const innerGeo = this.regGeo(new THREE.TorusGeometry(radius * 0.78, 0.11, 10, 40));
    const innerMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: secondaryHex,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    innerRing.position.y = radius + 0.35;

    const discGeo = this.regGeo(new THREE.CircleGeometry(radius * 0.94, 36));
    const discMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = radius + 0.35;

    const pillarGeo = this.regGeo(
      new THREE.CylinderGeometry(0.45, 1.35, pillarHeight, 16, 1, true),
    );
    const pillarMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = pillarHeight * 0.5;

    group.add(outerRing, innerRing, disc, pillar);
    return { group, outerRing, innerRing, disc, pillar };
  }

  private buildAzraelShowcaseRig(): AzraelShowcaseRig {
    const root = new THREE.Group();

    const crimsonMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 2.3,
        roughness: 0.18,
        toneMapped: false,
      }),
    );
    const bladeMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0e18,
        emissive: 0xf43f5e,
        emissiveIntensity: 1.45,
        metalness: 0.9,
        roughness: 0.14,
      }),
    );
    const obsidianMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0c14,
        emissive: 0x3b0d1e,
        emissiveIntensity: 0.4,
        metalness: 0.72,
        roughness: 0.32,
      }),
    );
    const ringMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    );

    const auraRing = new THREE.Mesh(this.regGeo(new THREE.RingGeometry(0.75, 1.05, 28)), ringMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.04;
    root.add(auraRing);

    const bodyPivot = new THREE.Group();
    bodyPivot.scale.setScalar(1.06);
    root.add(bodyPivot);

    const legGeo = this.regGeo(new THREE.BoxGeometry(0.16, 0.78, 0.18));
    const buildLeg = (xOff: number) => {
      const leg = new THREE.Group();
      leg.position.set(xOff, 0.82, 0);
      const shin = new THREE.Mesh(legGeo, obsidianMat);
      shin.position.y = -0.39;
      const knee = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.085, 0)), crimsonMat);
      knee.position.set(0, -0.25, 0.08);
      leg.add(shin, knee);
      return leg;
    };
    const leftLeg = buildLeg(-0.14);
    const rightLeg = buildLeg(0.14);

    const torso = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.72, 8)),
      obsidianMat,
    );
    torso.position.y = 1.18;
    torso.scale.set(1.15, 1, 0.78);

    const core = new THREE.Mesh(this.regGeo(new THREE.OctahedronGeometry(0.11, 0)), crimsonMat);
    core.position.set(0, 1.24, 0.19);

    const capeGroup = new THREE.Group();
    capeGroup.position.set(0, 1.48, -0.15);
    const mainCape = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.62, 1.12, 0.045)),
      obsidianMat,
    );
    mainCape.position.set(0, -0.56, -0.05);
    mainCape.rotation.x = 0.18;
    const capeTrim = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.66, 0.08, 0.055)),
      crimsonMat,
    );
    capeTrim.position.set(0, -1.1, -0.13);
    capeGroup.add(mainCape, capeTrim);

    const runeOrbit = new THREE.Group();
    runeOrbit.position.y = 1.22;
    const runeGeo = this.regGeo(new THREE.OctahedronGeometry(0.075, 0));
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const rm = new THREE.Mesh(runeGeo, crimsonMat);
      rm.position.set(Math.cos(ang) * 0.68, 0, Math.sin(ang) * 0.68);
      runeOrbit.add(rm);
    }

    const helm = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.28, 0.3, 0.3)), obsidianMat);
    helm.position.set(0, 1.72, 0.02);
    const visor = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.2, 0.045, 0.05)), crimsonMat);
    visor.position.set(0, 1.73, 0.165);
    const hornGeo = this.regGeo(new THREE.ConeGeometry(0.055, 0.38, 6));
    const hornL = new THREE.Mesh(hornGeo, crimsonMat);
    hornL.position.set(-0.14, 1.94, -0.04);
    hornL.rotation.set(-0.35, 0, 0.42);
    const hornR = new THREE.Mesh(hornGeo, crimsonMat);
    hornR.position.set(0.14, 1.94, -0.04);
    hornR.rotation.set(-0.35, 0, -0.42);

    const buildArm = (xOff: number) => {
      const arm = new THREE.Group();
      arm.position.set(xOff, 1.48, 0);
      const pauldron = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.16, 0.3, 6)),
        obsidianMat,
      );
      pauldron.position.set(Math.sign(xOff) * 0.06, 0.06, 0);
      pauldron.rotation.z = -Math.sign(xOff) * 0.55;
      const limb = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.14, 0.6, 0.15)), obsidianMat);
      limb.position.y = -0.3;
      const blade = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.05, 0.96, 0.12)),
        bladeMat,
      );
      blade.position.set(0, -0.58, 0.44);
      blade.rotation.x = Math.PI * 0.44;
      arm.add(pauldron, limb, blade);
      return arm;
    };
    const leftArm = buildArm(-0.37);
    const rightArm = buildArm(0.37);

    bodyPivot.add(
      leftLeg,
      rightLeg,
      torso,
      core,
      capeGroup,
      runeOrbit,
      helm,
      visor,
      hornL,
      hornR,
      leftArm,
      rightArm,
    );
    return { root, bodyPivot, leftArm, rightArm, leftLeg, rightLeg, runeOrbit, capeGroup };
  }

  private buildUmbraWingShowcaseRig(): UmbraWingShowcaseRig {
    const root = new THREE.Group();
    const eyeMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.3,
        roughness: 0.16,
        toneMapped: false,
      }),
    );
    const bodyMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x0a0c15,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.45,
        roughness: 0.45,
        metalness: 0.38,
      }),
    );
    const wingMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x070912,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.55,
        roughness: 0.5,
        metalness: 0.3,
        side: THREE.DoubleSide,
      }),
    );
    const ringMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );

    const auraRing = new THREE.Mesh(this.regGeo(new THREE.RingGeometry(0.6, 0.85, 24)), ringMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.03;
    root.add(auraRing);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const torso = new THREE.Mesh(this.regGeo(new THREE.ConeGeometry(0.24, 0.78, 8)), bodyMat);
    torso.position.y = 1.3;
    const hood = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(0.17, 10, 8)), bodyMat);
    hood.position.set(0, 1.72, 0.03);
    const eyeL = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.045, 0.025, 0.03)), eyeMat);
    eyeL.position.set(-0.055, 1.73, 0.18);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.055;

    const wingGeo = this.regGeo(new THREE.BoxGeometry(0.88, 0.045, 0.34));
    const wingL = new THREE.Mesh(wingGeo, wingMat);
    wingL.position.set(-0.52, 1.54, -0.06);
    const wingR = new THREE.Mesh(wingGeo, wingMat);
    wingR.position.set(0.52, 1.54, -0.06);

    bodyPivot.add(torso, hood, eyeL, eyeR, wingL, wingR);
    return { root, bodyPivot, wingL, wingR };
  }

  public start(
    character: PlayerCharacter,
    combatVfx: CombatVfxSystem,
    startElapsed = 0,
  ): void {
    if (this.disposed) return;
    this.ensureBuilt();
    this.active = true;
    this.elapsed = THREE.MathUtils.clamp(startElapsed, 0, INTRO_TOTAL_DURATION);
    this.firedCues.clear();
    this.firedSubIds.clear();
    this.periodicTick = 0;

    for (const sub of INTRO_SUBTITLE_CUES) {
      if (this.elapsed > sub.endSec) {
        this.firedSubIds.add(sub.id);
      }
    }

    this.root.visible = true;
    character.resetCombatPose();
    character.setSpecialBodyPose(null);

    const starterGear: EquippedGear = {
      hoodieId: BASIC_HOODIE_ID,
      shirtId: null,
      pantsId: null,
      shoesId: null,
      swordId: GUARDIAN_SWORD_ID,
      crownId: null,
    };
    character.setEquippedGear(starterGear);
    character.root.position.set(0, 0.12, 6);
    character.root.rotation.y = Math.PI;
    character.root.visible = this.elapsed >= 25.0;

    // Reset monster visibility
    this.plazaMonsters.forEach((m) => {
      m.rig.root.visible = true;
      m.rig.root.scale.setScalar(1);
      m.rig.root.position.set(m.baseX, 0, m.baseZ);
    });
    if (this.titanModels) {
      this.titanModels.attacking.root.visible = true;
      this.titanModels.founding.root.visible = false;
    }
    combatVfx.update(0.016);
  }

  public stop(character: PlayerCharacter, savedGear: EquippedGear): void {
    this.active = false;
    this.root.visible = false;
    character.resetCombatPose();
    character.setSpecialBodyPose(null);
    character.root.visible = true;
    character.setEquippedGear(savedGear);
  }

  public isActive(): boolean {
    return this.active;
  }

  public getElapsed(): number {
    return this.elapsed;
  }

  public update(
    delta: number,
    character: PlayerCharacter,
    combatVfx: CombatVfxSystem,
    camera: THREE.PerspectiveCamera,
    callbacks: IntroDirectorCallbacks,
    audioElapsedSec: number | null = null,
  ): IntroFrameOutput {
    const dt = Math.min(Math.max(delta, 0.001), 0.06);
    if (
      typeof audioElapsedSec === 'number' &&
      Number.isFinite(audioElapsedSec) &&
      audioElapsedSec >= 0.02 &&
      audioElapsedSec < INTRO_TOTAL_DURATION
    ) {
      // Lock cleanly to the 60s music clock without regressing backwards
      this.elapsed = THREE.MathUtils.clamp(
        Math.max(this.elapsed, audioElapsedSec),
        0,
        INTRO_TOTAL_DURATION,
      );
    } else {
      this.elapsed = Math.min(INTRO_TOTAL_DURATION, this.elapsed + dt);
    }
    const t = this.elapsed;

    // 1. Determine active 5-second scene beat (1..12)
    const sceneIdx = Math.min(11, Math.max(0, Math.floor(t / 5.0)));
    const scene = (sceneIdx + 1) as IntroSceneId;

    // 2. Compute current 5-second subtitle cue with smooth cinematic fade in/out
    let subtitleAr = '';
    let subtitleEn = '';
    let subtitleOpacity = 0;
    let subtitleOffsetPx = 0;
    for (let i = 0; i < INTRO_SUBTITLE_CUES.length; i++) {
      const cue = INTRO_SUBTITLE_CUES[i];
      if (t >= cue.startSec && !this.firedSubIds.has(cue.id)) {
        this.firedSubIds.add(cue.id);
        if (t <= cue.endSec) {
          callbacks.onSubtitleCueStart(cue);
        }
      }
      if (t >= cue.startSec && t < cue.endSec) {
        subtitleAr = cue.textAr;
        subtitleEn = cue.textEn;
        const fadeIn = smoothstep01(cue.startSec, cue.startSec + 0.45, t);
        const fadeOut = 1 - smoothstep01(cue.endSec - 0.45, cue.endSec, t);
        subtitleOpacity = fadeIn * fadeOut;
        subtitleOffsetPx = (1 - fadeIn) * 10 - (1 - fadeOut) * 8;
        break;
      }
    }

    // 3. Fire synchronized VFX beats across the 60-second arc
    const fireOnce = (id: IntroCueEventId, fn?: () => void) => {
      if (this.firedCues.has(id)) return;
      this.firedCues.add(id);
      callbacks.onCue(id);
      if (fn) fn();
    };

    if (t >= 0.1) fireOnce('scene1-night-wind');
    if (t >= 8.2) {
      fireOnce('scene2-omen', () => {
        _vfxPos.set(SURFACE_PORTAL_POS.x, 0.3, SURFACE_PORTAL_POS.z + 1.4);
        combatVfx.spawnFoundingEntrancePillar(_vfxPos, 0.9);
      });
    }
    if (t >= 10.1) {
      fireOnce('scene3-gates-open', () => {
        _vfxPos.set(SURFACE_PORTAL_POS.x, 0.3, SURFACE_PORTAL_POS.z + 1.4);
        combatVfx.spawnFoundingEntrancePillar(_vfxPos, 1.35);
        combatVfx.spawnBlueWhiteLightningBurst(_vfxPos, 6.2, 4);
        _vfxPos.set(SECOND_GATE_POS.x + 2.4, 0.3, SECOND_GATE_POS.z);
        combatVfx.spawnDarknessFireBurstVfx(_vfxPos, 4.2);
        combatVfx.spawnBossShockwave(_vfxPos, 0xe11d48, 16);
      });
    }
    if (t >= 15.2) {
      fireOnce('scene4-monsters-emerge', () => {
        _vfxPos.set(11.5, 0.3, -23.5);
        combatVfx.spawnFoundingLightningStrike(_vfxPos);
      });
    }
    if (t >= 20.1) {
      fireOnce('scene5-titan-roar', () => {
        _vfxPos.set(0, 0.4, -24.5);
        combatVfx.spawnTitanSteamBurst(_vfxPos, 3.8, 0xf4ead8, 22);
      });
    }
    if (t >= 21.3) {
      fireOnce('scene5-titan-transform', () => {
        if (this.titanModels) {
          this.titanModels.attacking.root.visible = false;
          this.titanModels.founding.root.visible = true;
        }
        _vfxPos.set(0, 0.5, -24.5);
        combatVfx.spawnTitanTransformBurst(_vfxPos, 'eruption');
      });
    }
    if (t >= 22.8) {
      fireOnce('scene5-darkness-impact', () => {
        _vfxPos.set(-42, 0.2, -22);
        combatVfx.spawnDarknessLandingCinematicImpact(_vfxPos);
        combatVfx.spawnDarknessFireBurstVfx(_vfxPos, 4.6);
      });
    }
    if (t >= 27.6) {
      fireOnce('scene6-hero-awaken', () => {
        character.setEquippedGear({
          hoodieId: GUARDIAN_HUNTER_HOODIE_ID,
          shirtId: null,
          pantsId: null,
          shoesId: null,
          swordId: VOID_DESTROYER_SWORD_ID,
          crownId: GUARDIAN_CROWN_ID,
        });
        _vfxPos.set(0, 0.15, 6);
        combatVfx.spawnBlueWhiteLightningBurst(_vfxPos, 5.2, 4);
        combatVfx.spawnGuardianThunderCharge(_vfxPos);
      });
    }
    if (t >= 30.3) {
      fireOnce('scene7-arise-shadows', () => {
        _vfxPos.set(-2.4, 0.2, 4.4);
        combatVfx.spawnShadowExtractBurst(_vfxPos, true, true);
        _vfxPos.set(2.4, 0.2, 4.4);
        combatVfx.spawnShadowExtractBurst(_vfxPos, true, false);
        _vfxPos.set(0, 0.2, 2.2);
        combatVfx.spawnFoundingExtractionVortex(_vfxPos, 1.35);
      });
    }
    if (t >= 35.4) {
      fireOnce('scene8-army-unite', () => {
        _vfxPos.set(0, 0.2, -2.5);
        combatVfx.spawnFoundingEntrancePillar(_vfxPos, 1.15);
      });
    }
    if (t >= 41.2) {
      fireOnce('scene9-weapon-surge', () => {
        character.triggerGuardianAnimeCombo();
        _vfxPos.set(0, 0.2, 4.5);
        combatVfx.spawnGuardianThunderCharge(_vfxPos);
        combatVfx.spawnGuardianSlashTrail(_vfxPos, Math.PI, 1);
      });
    }
    if (t >= 45.6) {
      fireOnce('scene10-thunder-slash', () => {
        character.triggerGuardianThunder();
        _vfxPos.set(0, 0.2, 0.2);
        combatVfx.spawnGuardianThunderStrike(_vfxPos);
        combatVfx.spawnGuardianFinisherBurst(_vfxPos);
      });
    }
    if (t >= 50.2) {
      fireOnce('scene11-city-fate', () => {
        _vfxPos.set(0, 0.2, 8);
        combatVfx.spawnBlueWhiteLightningBurst(_vfxPos, 3.8, 3);
      });
    }
    if (t >= 55.1) {
      fireOnce('scene12-title-crest', () => {
        _vfxPos.set(0, 0.2, 8);
        combatVfx.spawnBlueWhiteLightningBurst(_vfxPos, 4.8, 3);
      });
    }

    // Periodic ambient showcase VFX pulses
    this.periodicTick += dt;
    if (this.periodicTick >= 0.85) {
      this.periodicTick = 0;
      if (scene === 3 || scene === 4) {
        _vfxPos.set(
          SURFACE_PORTAL_POS.x + (Math.random() - 0.5) * 3,
          0.3,
          SURFACE_PORTAL_POS.z + 1.4,
        );
        combatVfx.spawnFoundingEntrancePillar(_vfxPos, 0.85);
      } else if (scene === 5 && t >= 22.6) {
        _vfxPos.set(-42, 0.3, -22);
        combatVfx.spawnDarknessFireBurstVfx(_vfxPos, 3.2);
      }
    }

    // 4. Animate Portals
    const portalScale =
      scene < 3 ? 0.0 : scene === 3 ? smoothstep01(10.0, 11.4, t) : 1.0;
    this.animatePortal(this.guardianPortal, t, portalScale, 1.4);
    this.animatePortal(this.riftPortalEast, t, portalScale, -1.7);
    this.animatePortal(this.riftPortalAbyss, t, portalScale, 1.2);

    // 5. Animate Monsters
    if (this.warPool) {
      for (let i = 0; i < this.streetMonsters.length; i++) {
        const m = this.streetMonsters[i];
        m.rig.root.visible = scene === 4 || scene === 8 || scene === 10;
        if (!m.rig.root.visible) continue;
        const advance =
          scene === 4
            ? Math.sin(t * 0.65 + m.phase) * 1.2
            : Math.sin(t * 0.85 + m.phase) * 1.4;
        const fwdX = Math.sin(m.yaw);
        const fwdZ = Math.cos(m.yaw);
        m.rig.root.position.set(m.baseX + fwdX * advance, 0, m.baseZ + fwdZ * advance);
        const speed = m.type === 'fast' ? 4.8 : m.type === 'massive' ? 2.2 : 3.4;
        this.warPool.animateRig(m.rig, speed, 0, t, m.phase, dt);
      }

      for (let i = 0; i < this.plazaMonsters.length; i++) {
        const m = this.plazaMonsters[i];
        const show = scene === 10 && t < m.shatteredAt + 0.5;
        m.rig.root.visible = show;
        if (!show) continue;
        if (t >= m.shatteredAt) {
          const k = Math.min(1, (t - m.shatteredAt) / 0.45);
          m.rig.root.scale.setScalar(Math.max(0.01, 1 - k));
          m.rig.root.position.y = k * 0.6;
        } else {
          m.rig.root.scale.setScalar(1);
          m.rig.root.position.set(m.baseX, 0, m.baseZ);
          this.warPool.animateRig(m.rig, 3.6, 0, t, m.phase, dt);
        }
      }

      if (this.warDarkBossRig) {
        this.warDarkBossRig.root.visible = scene === 8 || (scene === 10 && t < 48.2);
        if (this.warDarkBossRig.root.visible) {
          this.warPool.animateRig(
            this.warDarkBossRig,
            3.1,
            Math.max(0, Math.sin(t * 4.5) * 0.6),
            t,
            0,
            dt,
          );
        }
      }
    }

    // 6. Animate Titan Bosses (Scene 5A: 20.0 -> 22.6s)
    this.titanRoot.visible = scene === 5 && t < 22.7;
    if (this.titanModels && this.titanRoot.visible) {
      if (this.titanModels.attacking.root.visible) {
        const atk = this.titanModels.attacking;
        const roarWave = Math.sin(t * 7.5);
        atk.spine.rotation.x = -0.18 + roarWave * 0.05;
        atk.head.rotation.x = -0.32 + Math.sin(t * 14) * 0.04;
        atk.jawPivot.rotation.x = 0.48 + Math.abs(roarWave) * 0.2;
        atk.leftShoulder.rotation.set(-0.5, 0, -0.55);
        atk.rightShoulder.rotation.set(-0.5, 0, 0.55);
      }
      if (this.titanModels.founding.root.visible) {
        const fnd = this.titanModels.founding;
        const wave = Math.sin(t * 5.2);
        fnd.upperSpine.rotation.x = -0.1 + wave * 0.04;
        fnd.head.rotation.x = -0.22 + Math.sin(t * 11) * 0.03;
        fnd.jawPivot.rotation.x = 0.42 + Math.abs(wave) * 0.16;
        fnd.leftShoulder.rotation.set(-0.6, 0, -0.48);
        fnd.rightShoulder.rotation.set(-0.6, 0, 0.48);
        fnd.coreMat.emissiveIntensity = 2.4 + Math.sin(t * 9) * 0.6;
      }
    }

    // 7. Animate Darkness King (Scene 5B: 22.6 -> 25.0s)
    if (this.darknessKingRig) {
      this.darknessKingRig.root.visible = scene === 5 && t >= 22.5;
      if (this.darknessKingRig.root.visible) {
        const dk = this.darknessKingRig;
        dk.torsoGroup.rotation.x = 0.08 + Math.sin(t * 3.8) * 0.05;
        dk.headGroup.rotation.x = -0.12 + Math.sin(t * 5.0) * 0.04;
        dk.jawGroup.rotation.x = 0.35 + Math.abs(Math.sin(t * 6.5)) * 0.22;
        dk.leftShoulder.rotation.set(-0.55 + Math.sin(t * 3.2) * 0.15, 0, -0.35);
        dk.rightShoulder.rotation.set(-0.55 - Math.sin(t * 3.2) * 0.15, 0, 0.35);
        dk.backAuraGroup.rotation.z = t * 0.8;
        dk.phase3SpireGroup.visible = true;
        dk.phase3SpireGroup.rotation.y = t * 1.1;
        for (let i = 0; i < dk.auraWisps.length; i++) {
          dk.auraWisps[i].rotation.y = t * (1.8 + i * 0.25);
        }
        for (let i = 0; i < dk.phase3Flames.length; i++) {
          dk.phase3Flames[i].scale.y = 1.0 + Math.sin(t * 10 + i) * 0.32;
        }
      }
    }

    if (this.foundingShadowRig) {
      this.foundingShadowRig.root.visible = scene === 8;
      if (this.foundingShadowRig.root.visible) {
        this.foundingShadowRig.updateAura(t, dt, 1.35);
      }
    }

    // 8. Animate Azrael & Umbra Wing (Scenes 7, 8, 11, 12)
    this.animateShadows(t, scene);

    // 9. Update Hero Character Position, Pose & Animation (Scenes 6..12)
    this.animateHeroCharacter(t, dt, scene, character);

    // 10. Compute Cinematic Camera & Overlays for exact 60.0s timeline (12 × 5s beats)
    let fov = 52;
    let shake = 0;
    let abyssTint = 0;
    let animeSpeedLines = false;

    if (scene === 1) {
      // 00-05: "في مدينةٍ غارقة في الظلام..."
      abyssTint = 0.32;
      const k = easeInOutCubic(smoothstep01(0.0, 5.0, t));
      _aPos.set(52, 29, 32);
      _bPos.set(19, 14, 18);
      _aLook.set(14, 7, -4);
      _bLook.set(0, 4.2, -6);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(56, 50, k);
    } else if (scene === 2) {
      // 05-10: "لم يعد الأمان موجوداً."
      abyssTint = THREE.MathUtils.lerp(0.36, 0.56, smoothstep01(5.0, 10.0, t));
      const k = easeInOutCubic(smoothstep01(5.0, 10.0, t));
      _aPos.set(16, 8.2, 24);
      _bPos.set(-7.5, 4.2, 10);
      _aLook.set(0, 3.6, -10);
      _bLook.set(0, 4.0, -24);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(50, 47, k);
    } else if (scene === 3) {
      // 10-15: "بوابات غامضة بدأت بالظهور."
      abyssTint = 0.64;
      const k = easeInOutCubic(smoothstep01(10.0, 15.0, t));
      _aPos.set(-9.5, 6.2, -16);
      _bPos.set(8.2, 5.2, -26.5);
      _aLook.set(0, 4.4, -40);
      _bLook.set(2, 4.2, -38);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(50, 56, k);
      shake = t < 11.4 ? 0.24 : 0.06;
    } else if (scene === 4) {
      // 15-20: "ومن خلفها خرجت وحوش لا ترحم."
      abyssTint = 0.72;
      const k = easeInOutCubic(smoothstep01(15.0, 20.0, t));
      _aPos.set(-28, 4.8, -13.5);
      _bPos.set(-34.8, 3.4, -24.5);
      _aLook.set(-48, 3.6, -22);
      _bLook.set(-45, 3.0, -21);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(52, 48, k);
      shake = t < 16.2 ? 0.2 : 0.06;
    } else if (scene === 5) {
      // 20-25: "زعماء أقوى من كل التوقعات."
      if (t < 22.6) {
        abyssTint = 0.74;
        animeSpeedLines = t >= 21.3 && t <= 22.5;
        const k = easeInOutCubic(smoothstep01(20.0, 22.6, t));
        _aPos.set(6.8, 2.4, -12.5);
        _bPos.set(-7.2, 6.2, -13.5);
        _aLook.set(0, 4.2, -24.5);
        _bLook.set(0, 6.0, -24.5);
        _camPos.lerpVectors(_aPos, _bPos, k);
        _camLook.lerpVectors(_aLook, _bLook, k);
        fov = t >= 21.2 && t <= 22.2 ? 59 : 53;
        shake = t >= 21.3 && t <= 22.4 ? 0.36 : 0.12;
      } else {
        abyssTint = 0.9;
        animeSpeedLines = t >= 22.8 && t <= 24.4;
        const k = easeInOutCubic(smoothstep01(22.6, 25.0, t));
        _aPos.set(-31.5, 2.6, -15.0);
        _bPos.set(-34.8, 4.6, -28.0);
        _aLook.set(-41.5, 3.6, -22.2);
        _bLook.set(-41.5, 4.0, -22.2);
        _camPos.lerpVectors(_aPos, _bPos, k);
        _camLook.lerpVectors(_aLook, _bLook, k);
        fov = 54;
        shake = t <= 23.8 ? 0.38 : 0.12;
      }
    } else if (scene === 6) {
      // 25-30: "لكن الظلام يحمل قوة أخرى."
      abyssTint = 0.56;
      const k = easeInOutCubic(smoothstep01(25.0, 30.0, t));
      const angle = THREE.MathUtils.lerp(-2.4, 0.55, k);
      const rad = THREE.MathUtils.lerp(3.1, 3.9, k);
      _camPos.set(
        Math.sin(angle) * rad,
        THREE.MathUtils.lerp(1.25, 1.75, k),
        6 + Math.cos(angle) * rad,
      );
      _camLook.set(0, 1.38, 6);
      fov = THREE.MathUtils.lerp(42, 47, k);
      shake = t >= 27.6 && t <= 28.6 ? 0.16 : 0;
    } else if (scene === 7) {
      // 30-35: "قوة تستطيع تحويل الأعداء إلى ظلال."
      abyssTint = 0.64;
      animeSpeedLines = t >= 30.8 && t <= 34.4;
      const k = easeInOutCubic(smoothstep01(30.0, 35.0, t));
      _aPos.set(-5.0, 2.2, 10.2);
      _bPos.set(5.2, 2.8, 4.2);
      _aLook.set(0, 1.45, 3.4);
      _bLook.set(0, 1.65, 2.0);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = 52;
      shake = t < 31.5 ? 0.22 : 0.06;
    } else if (scene === 8) {
      // 35-40: "اجمع جيشك واصنع أسطورتك."
      abyssTint = 0.58;
      const k = easeInOutCubic(smoothstep01(35.0, 40.0, t));
      _aPos.set(-6.0, 2.4, 9.2);
      _bPos.set(6.2, 3.6, 8.2);
      _aLook.set(0, 2.0, 0.5);
      _bLook.set(0, 2.5, -4.5);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(52, 55, k);
      shake = 0.05;
    } else if (scene === 9) {
      // 40-45: "طوّر أسلحتك وتجاوز حدود قوتك."
      abyssTint = 0.45;
      animeSpeedLines = t >= 41.2;
      const k = easeInOutCubic(smoothstep01(40.0, 45.0, t));
      _aPos.set(4.1, 1.95, 8.8);
      _bPos.set(-3.4, 2.15, 3.6);
      _aLook.set(0, 1.45, 4.6);
      _bLook.set(0, 1.38, 4.2);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = t >= 41.4 ? 54 : 48;
      shake = t >= 41.2 ? 0.16 : 0.04;
    } else if (scene === 10) {
      // 45-50: "واجه أقوى التحديات."
      abyssTint = 0.62;
      animeSpeedLines = t >= 45.4 && t <= 49.0;
      const k = easeInOutCubic(smoothstep01(45.0, 50.0, t));
      _aPos.set(4.0, 2.1, 7.2);
      _bPos.set(-4.2, 2.6, -1.8);
      _aLook.set(0, 1.4, 2.2);
      _bLook.set(0, 1.8, -4.2);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = t >= 45.5 && t <= 46.8 ? 60 : 52;
      shake = t >= 45.5 && t <= 47.0 ? 0.36 : 0.12;
    } else if (scene === 11) {
      // 50-55: "مصير المدينة بين يديك."
      abyssTint = THREE.MathUtils.lerp(0.46, 0.22, smoothstep01(50.0, 55.0, t));
      const k = easeInOutCubic(smoothstep01(50.0, 55.0, t));
      _aPos.set(1.0, 1.75, 11.4);
      _bPos.set(4.2, 4.8, 18.2);
      _aLook.set(0, 1.72, 6.5);
      _bLook.set(0, 3.8, -14.0);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(46, 52, k);
    } else {
      // 55-60: "KIRO CITY – RISE OF THE HOOD" / "YOUR LEGEND BEGINS NOW."
      abyssTint = THREE.MathUtils.lerp(0.22, 0.14, smoothstep01(55.0, 59.0, t));
      const k = easeInOutCubic(smoothstep01(55.0, 59.5, t));
      _aPos.set(4.2, 4.8, 18.2);
      _bPos.set(0.0, 7.6, 24.5);
      _aLook.set(0, 3.8, -14.0);
      _bLook.set(0, 4.6, -18.0);
      _camPos.lerpVectors(_aPos, _bPos, k);
      _camLook.lerpVectors(_aLook, _bLook, k);
      fov = THREE.MathUtils.lerp(52, 55, k);
    }

    if (shake > 0) {
      _camPos.x += Math.sin(t * 47.3) * shake * 0.28;
      _camPos.y += Math.cos(t * 53.7) * shake * 0.22;
    }

    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // 11. Compute cinematic cross-dissolve fades & impact beat flashes
    let fadeOpacity = 0;
    if (t < 0.9) {
      fadeOpacity = 1 - smoothstep01(0.0, 0.9, t);
    } else if (t > 59.05) {
      fadeOpacity = smoothstep01(59.05, 60.0, t);
    } else {
      // Subtle 0.26s cinema cross-dissolves at major dramatic act shifts
      const actCuts = [25.0, 35.0, 50.0];
      for (const cut of actCuts) {
        const dist = Math.abs(t - cut);
        if (dist < 0.24) {
          fadeOpacity = Math.max(fadeOpacity, (1 - dist / 0.24) * 0.48);
        }
      }
    }

    let flashOpacity = 0;
    let flashColor = '#e0f7ff';
    const beatFlash = (centerSec: number, durSec: number, maxAlpha: number, color: string) => {
      const dist = Math.abs(t - centerSec);
      if (dist <= durSec) {
        const a = (1 - dist / durSec) * maxAlpha;
        if (a > flashOpacity) {
          flashOpacity = a;
          flashColor = color;
        }
      }
    };
    beatFlash(10.1, 0.32, 0.45, '#38bdf8');
    beatFlash(15.2, 0.28, 0.36, '#e11d48');
    beatFlash(21.35, 0.34, 0.62, '#ffe8a3');
    beatFlash(22.8, 0.34, 0.58, '#fb7185');
    beatFlash(27.7, 0.32, 0.48, '#7dd3fc');
    beatFlash(30.35, 0.32, 0.48, '#a855f7');
    beatFlash(41.25, 0.28, 0.44, '#7dd3fc');
    beatFlash(45.65, 0.3, 0.58, '#bae6fd');
    beatFlash(55.05, 0.36, 0.42, '#d4a359');

    // Title crest synchronized with final 55-60s music resolution
    let titleRevealProgress = 0;
    if (scene === 12) {
      const inK = smoothstep01(55.0, 55.9, t);
      const outK = 1 - smoothstep01(59.0, 59.95, t);
      titleRevealProgress = inK * outK;
    }

    _focusPos.copy(_camLook);

    return {
      scene,
      abyssTint,
      fov,
      shake,
      fadeOpacity,
      flashOpacity,
      flashColor,
      titleRevealProgress,
      animeSpeedLines,
      subtitleAr,
      subtitleEn,
      subtitleOpacity,
      subtitleOffsetPx,
      focusPos: _focusPos,
    };
  }

  private animatePortal(
    portal: PortalRig | null,
    t: number,
    intensity: number,
    spinDir: number,
  ): void {
    if (!portal) return;
    portal.group.visible = intensity > 0.02;
    if (!portal.group.visible) return;
    portal.outerRing.rotation.z = t * 1.4 * spinDir;
    portal.innerRing.rotation.z = -t * 2.2 * spinDir;
    const pulse = 1 + Math.sin(t * 4.5) * 0.04;
    portal.group.scale.setScalar(pulse * THREE.MathUtils.clamp(intensity, 0.2, 1.1));
    (portal.disc.material as THREE.MeshBasicMaterial).opacity =
      (0.32 + Math.sin(t * 5) * 0.1) * intensity;
  }

  private animateShadows(t: number, scene: IntroSceneId): void {
    if (this.azraelRig) {
      const showAzrael = scene === 7 || scene === 8 || scene === 11 || scene === 12;
      this.azraelRig.root.visible = showAzrael;
      if (showAzrael) {
        if (scene === 7) {
          const riseK = smoothstep01(30.2, 31.2, t);
          this.azraelRig.root.position.set(-2.3, 0.12 - (1 - riseK) * 1.2, 4.2);
          this.azraelRig.root.rotation.y = Math.PI;
        } else if (scene === 8) {
          this.azraelRig.root.position.set(-2.4, 0.12, 2.0);
          this.azraelRig.root.rotation.y = Math.PI;
        } else {
          this.azraelRig.root.position.set(-2.2, 0.12, 9.2);
          this.azraelRig.root.rotation.y = Math.PI;
        }
        const wave = Math.sin(t * 4.4);
        this.azraelRig.runeOrbit.rotation.y = t * 2.6;
        this.azraelRig.capeGroup.rotation.x = 0.2 + Math.sin(t * 5) * 0.08;
        this.azraelRig.leftArm.rotation.x = -0.35 + wave * 0.45;
        this.azraelRig.rightArm.rotation.x = -0.35 - wave * 0.45;
      }
    }

    if (this.umbraRig) {
      const showUmbra = scene === 7 || scene === 8 || scene === 11 || scene === 12;
      this.umbraRig.root.visible = showUmbra;
      if (showUmbra) {
        if (scene === 7) {
          this.umbraRig.root.position.set(2.4, 0.65 + Math.sin(t * 3.4) * 0.25, 4.0);
          this.umbraRig.root.rotation.y = Math.PI - 0.2;
        } else if (scene === 8) {
          this.umbraRig.root.position.set(2.5, 0.72 + Math.sin(t * 3.6) * 0.22, 2.1);
          this.umbraRig.root.rotation.y = Math.PI - 0.12;
        } else {
          this.umbraRig.root.position.set(2.2, 0.55 + Math.sin(t * 3.2) * 0.2, 9.2);
          this.umbraRig.root.rotation.y = Math.PI + 0.18;
        }
        const flap = Math.sin(t * 8.2) * 0.42;
        this.umbraRig.wingL.rotation.set(0.22, 0, -0.25 + flap);
        this.umbraRig.wingR.rotation.set(0.22, 0, 0.25 - flap);
      }
    }
  }

  private animateHeroCharacter(
    t: number,
    dt: number,
    scene: IntroSceneId,
    character: PlayerCharacter,
  ): void {
    const visible = scene >= 6;
    character.root.visible = visible;
    if (!visible) return;

    let moveState: MovementState = 'idle';
    let speed = 0;

    if (scene === 6 || scene === 7) {
      character.root.position.set(0, 0.12, 5.2);
      character.root.rotation.y = Math.PI;
    } else if (scene === 8) {
      character.root.position.set(0, 0.12, 3.6);
      character.root.rotation.y = Math.PI;
    } else if (scene === 9) {
      character.root.position.set(0, 0.12, 4.2);
      character.root.rotation.y = Math.PI;
    } else if (scene === 10) {
      const dashK = smoothstep01(45.1, 46.8, t);
      character.root.position.set(0, 0.12, THREE.MathUtils.lerp(4.2, -0.4, dashK));
      character.root.rotation.y = Math.PI;
      if (dashK < 0.92) {
        moveState = 'run';
        speed = 6.4;
      }
    } else {
      // Scenes 11 & 12: Hero silhouette facing North toward Bab Al-Salam & glowing portals
      character.root.position.set(0, 0.12, 8.0);
      character.root.rotation.y = Math.PI;
    }

    character.updateAnimation(dt, moveState, speed, 0, 0, 0);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.active = false;
    this.root.visible = false;
    this.warPool?.dispose();
    this.titanModels?.dispose();
    this.darknessKingRig?.dispose();
    this.foundingShadowRig?.dispose();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
