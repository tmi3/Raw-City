import * as THREE from 'three';
import { ActivePromptInfo } from '../types/game';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';

// ============================================================================
// SECOND BOSS GATE — CITY PLACEMENT & SECOND BOSS WORLD CONSTANTS
// Placed in the wide-open Western Citadel-Souq Esplanade (x = -58, z = -22),
// facing East (+X) directly down Al-Jalaa Boulevard with full clearance
// from Aleppo Citadel (z <= -35.8), Khan Al-Gomrok (z >= 0.6), Cafe Al-Sham
// (x >= -27), and the West City Gate roadway (z = -10).
// ============================================================================
export const SECOND_GATE_POS = new THREE.Vector3(-58, 0, -22);
export const SECOND_GATE_YAW = Math.PI / 2; // +Z local front faces +X (East down boulevard)
export const SECOND_GATE_BEACON_WORLD = new THREE.Vector3(-58, 22, -22);
export const SECOND_GATE_CITY_RETURN_SPAWN = new THREE.Vector3(-48.8, 0.12, -22);
export const SECOND_GATE_PROMPT_POS = new THREE.Vector3(-52.2, 0.4, -22);

// Completely isolated underground void arena far from both City and First Boss Arena (0, -40, -180)
export const SECOND_ARENA_CENTER = new THREE.Vector3(0, -92, -360);
export const SECOND_ARENA_RADIUS = 36.0;
export const SECOND_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, -92, -330.5);
export const SECOND_ARENA_EXIT_POS = new THREE.Vector3(0, -92, -325.6);
export const SECOND_ARENA_BOSS_SPAWN = new THREE.Vector3(0, -92, -372);
export const SECOND_ARENA_BOUNDS = {
  minX: -40,
  maxX: 40,
  minZ: -400,
  maxZ: -320,
} as const;

export interface SecondArenaObstacleCircle {
  x: number;
  z: number;
  r: number;
  destructibleId?: string;
  destroyed?: boolean;
}

export interface SecondArenaDestructiblePillar {
  id: string;
  group: THREE.Group;
  position: THREE.Vector3;
  radius: number;
  integrity: number;
  destroyed: boolean;
}

interface FloatingRockEntry {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  bobAmp: number;
  rotSpeedX: number;
  rotSpeedY: number;
}

interface FlameClusterEntry {
  cones: THREE.Mesh[];
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
}

interface MistParticleState {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  scale: number;
  driftR: number;
}

interface VoidAshState {
  x: number;
  y: number;
  z: number;
  vy: number;
  phase: number;
  scale: number;
}

const _instDummy = new THREE.Object3D();

const VORTEX_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const VORTEX_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uActivation;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    // Slight vertical elongation matching arched doorway proportions
    vec2 q = vec2(uv.x, uv.y * 0.96);
    float r = length(q);
    float angle = atan(q.y, q.x);

    // Outer arch fade so vortex fills doorway smoothly
    float mask = smoothstep(1.0, 0.72, r);
    if (mask <= 0.002) discard;

    float swirlSpeed = 1.15 + uActivation * 1.9;
    float twist = angle + (1.45 - r) * 3.8 - uTime * swirlSpeed;
    vec2 swirlUv = vec2(cos(twist), sin(twist)) * (r * 3.2) + vec2(0.0, -uTime * 0.35);
    float n1 = fbm(swirlUv * 1.6);
    float n2 = fbm(swirlUv * 3.1 - vec2(uTime * 0.6, uTime * 0.4));
    float spiralBands = pow(max(0.0, sin(angle * 4.0 + r * 9.5 - uTime * 3.4 + n1 * 3.2) * 0.5 + 0.5), 2.1);

    // Electric cracks near rim & mid-ring
    float arcWave = abs(sin(angle * 6.0 - uTime * 5.2 + n2 * 6.0));
    float lightning = smoothstep(0.94, 0.996, 1.0 - abs(arcWave - 0.5) * 2.0) * smoothstep(0.18, 0.82, r);

    // Abyssal void core
    float coreDark = smoothstep(0.06, 0.46, r);
    float rimGlow = smoothstep(0.45, 0.92, r) * (1.0 - smoothstep(0.86, 1.02, r));

    vec3 colVoid = vec3(0.03, 0.01, 0.06);
    vec3 colPurple = vec3(0.58, 0.14, 0.96);
    vec3 colMagenta = vec3(0.92, 0.24, 0.98);
    vec3 colCrimson = vec3(0.95, 0.14, 0.24);
    vec3 colHot = vec3(1.0, 0.84, 1.0);

    vec3 col = mix(colVoid, colPurple, n1 * 0.85 * coreDark);
    col = mix(col, colCrimson, smoothstep(0.45, 0.85, n2) * 0.78 * coreDark);
    col += colMagenta * spiralBands * (0.65 + uActivation * 0.85) * coreDark;
    col += colPurple * rimGlow * (1.1 + uActivation * 0.9);
    col += mix(colMagenta, colHot, 0.55) * lightning * (1.3 + uActivation * 1.2);
    col += colCrimson * rimGlow * 0.55 * (0.6 + 0.4 * sin(uTime * 3.0 + angle * 3.0));

    float alpha = mask * clamp(0.88 + coreDark * 0.12 + uActivation * 0.15, 0.0, 1.0);
    gl_FragColor = vec4(col * (1.05 + uActivation * 0.55), alpha);
  }
`;

function createRuneStripTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07040b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vertical border channels
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Draw 6 stylized demonic/abyssal vertical runes glowing purple & crimson
  const rows = 6;
  const cellH = (canvas.height - 64) / rows;
  for (let i = 0; i < rows; i++) {
    const cx = canvas.width * 0.5;
    const cy = 32 + cellH * (i + 0.5);
    const isCrimson = i % 2 === 1;
    const primary = isCrimson ? '#ff3355' : '#c04eff';
    const glow = isCrimson ? 'rgba(255, 42, 85, 0.92)' : 'rgba(192, 85, 255, 0.92)';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = primary;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer geometric sigil spine
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(0, 54);
    ctx.moveTo(-42, -26);
    ctx.lineTo(42, -26);
    ctx.moveTo(-34, 18);
    ctx.lineTo(34, 18);

    if (i % 3 === 0) {
      ctx.moveTo(-36, -42);
      ctx.lineTo(0, -10);
      ctx.lineTo(36, -42);
      ctx.moveTo(-26, 20);
      ctx.lineTo(0, 50);
      ctx.lineTo(26, 20);
    } else if (i % 3 === 1) {
      ctx.moveTo(-38, -8);
      ctx.lineTo(-16, -46);
      ctx.lineTo(16, -46);
      ctx.lineTo(38, -8);
      ctx.moveTo(-32, 36);
      ctx.lineTo(0, 2);
      ctx.lineTo(32, 36);
    } else {
      ctx.moveTo(0, -52);
      ctx.lineTo(38, 0);
      ctx.lineTo(0, 48);
      ctx.lineTo(-38, 0);
      ctx.closePath();
    }
    ctx.stroke();

    // Inner bright core stroke
    ctx.strokeStyle = '#ffd8ff';
    ctx.shadowBlur = 6;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrackedAbyssalGroundTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  // Dark cracked basalt base
  actx.fillStyle = '#0d0b11';
  actx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Subtle stone plate grain
  let seed = 419;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 12 + rand() * 44;
    const h = 10 + rand() * 38;
    const v = 14 + Math.floor(rand() * 18);
    actx.fillStyle = `rgb(${v}, ${Math.max(8, v - 3)}, ${v + 5})`;
    actx.fillRect(x, y, w, h);
  }

  // Branching tectonic cracks with subtle purple/crimson magma veins
  for (let c = 0; c < 46; c++) {
    let x = rand() * size;
    let y = rand() * size;
    let ang = rand() * Math.PI * 2;
    const isCrimson = c % 3 === 0;
    const crackColor = isCrimson ? '#9e192d' : '#581c87';
    const coreColor = isCrimson ? '#ef4444' : '#a855f7';

    actx.beginPath();
    actx.moveTo(x, y);
    ectx.beginPath();
    ectx.moveTo(x, y);

    const steps = 8 + Math.floor(rand() * 10);
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.95;
      const len = 18 + rand() * 36;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      actx.lineTo(x, y);
      ectx.lineTo(x, y);
    }

    actx.strokeStyle = '#040306';
    actx.lineWidth = 4.2;
    actx.stroke();

    ectx.strokeStyle = crackColor;
    ectx.lineWidth = 2.6;
    ectx.shadowColor = coreColor;
    ectx.shadowBlur = 8;
    ectx.stroke();

    ectx.strokeStyle = coreColor;
    ectx.lineWidth = 1.0;
    ectx.shadowBlur = 0;
    ectx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 7);
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(7, 7);
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}

function createMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(182, 118, 255, 0.45)');
  grad.addColorStop(0.45, 'rgba(92, 34, 145, 0.25)');
  grad.addColorStop(1, 'rgba(20, 8, 36, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class SecondBossGateSystem {
  public readonly root = new THREE.Group();
  public readonly cityGateGroup = new THREE.Group();
  public readonly arenaGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materialsToDispose: THREE.Material[] = [];
  private readonly texturesToDispose: THREE.Texture[] = [];

  private readonly floatingRocks: FloatingRockEntry[] = [];
  private readonly flames: FlameClusterEntry[] = [];
  private readonly electricArcs: THREE.Line[] = [];
  private readonly cityMistStates: MistParticleState[] = [];
  private readonly cityMistMesh: THREE.InstancedMesh;

  private readonly arenaAshStates: VoidAshState[] = [];
  private readonly arenaAshMesh: THREE.InstancedMesh;
  private readonly arenaObstacles: SecondArenaObstacleCircle[] = [];
  public readonly destructiblePillars: SecondArenaDestructiblePillar[] = [];

  private cityVortexMaterial!: THREE.ShaderMaterial;
  private cityVortexLight!: THREE.PointLight;
  private cityCrownCore!: THREE.Mesh;
  private cityCrownHalo!: THREE.Mesh;
  private citySkyPillarMat!: THREE.MeshBasicMaterial;
  private cityRuneMat!: THREE.MeshStandardMaterial;

  private arenaVortexMaterial!: THREE.ShaderMaterial;
  private arenaVortexLight!: THREE.PointLight;
  private arenaCenterLight!: THREE.PointLight;
  private readonly arenaRimLights: THREE.PointLight[] = [];
  private readonly cityEyeLights: THREE.PointLight[] = [];

  private gateActivationLevel = 0; // 0 idle, 1..2 surging during portal entry/exit
  private gateActivationTarget = 0;
  private cachedAnisotropy = 4;

  // Shared materials
  private obsidianStoneMat!: THREE.MeshStandardMaterial;
  private crackedStoneMat!: THREE.MeshStandardMaterial;
  private ironChainMat!: THREE.MeshStandardMaterial;
  private glowingRedMat!: THREE.MeshStandardMaterial;
  private glowingPurpleMat!: THREE.MeshStandardMaterial;
  private glowingCrimsonCoreMat!: THREE.MeshStandardMaterial;

  constructor(worldMaterials: MaterialLibrary, physics: CollisionWorld) {
    this.createSharedMaterials();

    this.root.add(this.cityGateGroup);
    this.root.add(this.arenaGroup);

    this.cityMistMesh = this.buildCityMistInstancedMesh();
    this.arenaAshMesh = this.buildArenaAshInstancedMesh();

    this.buildCityMonumentalGate(worldMaterials, physics);
    this.buildSecondBossArena(physics);

    // Keep distant arena dormant visually only when not in it? No, its coordinates are (-92, -360)
    // far outside view distance, and toggling group visibility saves draw calls when on surface.
    this.arenaGroup.visible = false;
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.materialsToDispose.push(m);
    return m;
  }

  private regTex<T extends THREE.Texture>(t: T): T {
    this.texturesToDispose.push(t);
    return t;
  }

  private createSharedMaterials(): void {
    this.obsidianStoneMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x16141d,
        roughness: 0.52,
        metalness: 0.34,
        clearcoat: 0.2,
        clearcoatRoughness: 0.4,
        envMapIntensity: 1.25,
      }),
    );

    const groundTex = createCrackedAbyssalGroundTexture();
    this.regTex(groundTex.map);
    this.regTex(groundTex.emissiveMap);

    this.crackedStoneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1f1b28,
        map: groundTex.map,
        emissive: new THREE.Color(0xb82468),
        emissiveMap: groundTex.emissiveMap,
        emissiveIntensity: 1.1,
        roughness: 0.82,
        metalness: 0.16,
      }),
    );

    this.ironChainMat = this.regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x26252c,
        roughness: 0.34,
        metalness: 0.88,
        clearcoat: 0.2,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.4,
      }),
    );

    this.glowingRedMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xff2244,
        emissive: new THREE.Color(0xff1e3c),
        emissiveIntensity: 2.35,
        roughness: 0.18,
        toneMapped: false,
      }),
    );

    this.glowingPurpleMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xb94eff,
        emissive: new THREE.Color(0x9333ea),
        emissiveIntensity: 2.05,
        roughness: 0.2,
        toneMapped: false,
      }),
    );

    this.glowingCrimsonCoreMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0xff5ce8,
        emissive: new THREE.Color(0xd926a9),
        emissiveIntensity: 2.55,
        roughness: 0.14,
        toneMapped: false,
      }),
    );

    const runeTex = this.regTex(createRuneStripTexture());
    this.cityRuneMat = this.regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e132b,
        map: runeTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: runeTex,
        emissiveIntensity: 1.6,
        roughness: 0.3,
        metalness: 0.24,
        toneMapped: false,
      }),
    );
  }

  private addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  }

  private buildGuardianStatue(
    parent: THREE.Object3D,
    sideSign: -1 | 1,
    plinthCenterX: number,
    plinthCenterZ: number,
  ): void {
    const statue = new THREE.Group();
    statue.position.set(plinthCenterX, 0, plinthCenterZ);
    // Face slightly inward toward approaching hero (+Z is front)
    statue.rotation.y = sideSign * -0.18;
    parent.add(statue);

    // Massive cracked obsidian pedestal
    this.addBox(statue, 3.3, 0.55, 3.3, 0, 0.275, 0, this.obsidianStoneMat);
    this.addBox(statue, 2.75, 1.55, 2.75, 0, 1.32, 0, this.crackedStoneMat);
    this.addBox(statue, 3.05, 0.28, 3.05, 0, 2.2, 0, this.obsidianStoneMat);

    // Crimson lava crack seam on front of plinth
    this.addBox(statue, 0.16, 1.15, 0.08, sideSign * 0.25, 1.3, 1.39, this.glowingRedMat, false, false);

    // Towering Cloaked Robe Torso (base y = 2.34 .. 6.2)
    const robeLower = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(0.88, 1.32, 3.0, 8)),
      this.obsidianStoneMat,
    );
    robeLower.position.set(0, 3.84, 0);
    robeLower.castShadow = true;
    robeLower.receiveShadow = true;
    statue.add(robeLower);

    const robeUpper = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(1.06, 0.92, 1.65, 8)),
      this.obsidianStoneMat,
    );
    robeUpper.position.set(0, 5.95, 0);
    robeUpper.castShadow = true;
    statue.add(robeUpper);

    // Broad Jagged Shoulder Pauldrons
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        this.regGeo(new THREE.DodecahedronGeometry(0.68, 0)),
        this.obsidianStoneMat,
      );
      pauldron.scale.set(1.15, 0.72, 1.0);
      pauldron.position.set(sx * 1.12, 6.45, 0);
      pauldron.castShadow = true;
      statue.add(pauldron);

      const spike = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.16, 0.85, 5)),
        this.ironChainMat,
      );
      spike.position.set(sx * 1.32, 7.05, 0);
      spike.rotation.z = -sx * 0.42;
      spike.castShadow = true;
      statue.add(spike);
    }

    // Hooded Head + Spiked Crown + Piercing Glowing Red Eyes
    const hood = new THREE.Mesh(
      this.regGeo(new THREE.ConeGeometry(0.82, 1.55, 7)),
      this.obsidianStoneMat,
    );
    hood.position.set(0, 7.45, 0.04);
    hood.rotation.x = 0.14;
    hood.castShadow = true;
    statue.add(hood);

    const hoodPeak = new THREE.Mesh(
      this.regGeo(new THREE.ConeGeometry(0.15, 0.95, 5)),
      this.ironChainMat,
    );
    hoodPeak.position.set(0, 8.38, -0.05);
    statue.add(hoodPeak);

    // Shadowed inner visage recess
    const faceVoid = new THREE.Mesh(
      this.regGeo(new THREE.SphereGeometry(0.42, 10, 8)),
      this.regMat(new THREE.MeshBasicMaterial({ color: 0x050308 })),
    );
    faceVoid.position.set(0, 7.12, 0.28);
    statue.add(faceVoid);

    for (const ex of [-0.16, 0.16]) {
      const eye = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.13, 0.065, 0.08)),
        this.glowingRedMat,
      );
      eye.position.set(ex, 7.18, 0.66);
      eye.rotation.z = ex < 0 ? -0.22 : 0.22;
      statue.add(eye);
    }

    // Arms clasped together gripping a colossal grounded Greatsword
    for (const ax of [-1, 1]) {
      const arm = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(0.42, 1.35, 0.44)),
        this.obsidianStoneMat,
      );
      arm.position.set(ax * 0.62, 5.45, 0.64);
      arm.rotation.x = -0.58;
      arm.rotation.z = ax * 0.36;
      arm.castShadow = true;
      statue.add(arm);
    }

    // Monumental Grounded Greatsword
    this.addBox(statue, 0.28, 3.6, 0.1, 0, 4.0, 1.06, this.ironChainMat);
    this.addBox(statue, 0.08, 3.0, 0.12, 0, 4.15, 1.06, this.glowingRedMat, false, false);
    this.addBox(statue, 1.32, 0.18, 0.22, 0, 5.78, 1.06, this.ironChainMat);
    this.addBox(statue, 0.16, 0.72, 0.16, 0, 6.22, 1.06, this.obsidianStoneMat);

    const guardEyeLight = new THREE.PointLight(0xff2244, 1.15, 9.5, 1.8);
    guardEyeLight.position.set(0, 7.15, 1.35);
    statue.add(guardEyeLight);
    this.cityEyeLights.push(guardEyeLight);
  }

  private buildHeavyChain(
    parent: THREE.Object3D,
    start: THREE.Vector3,
    end: THREE.Vector3,
    sag: number,
    linkCount: number,
  ): void {
    const count = linkCount + 1;
    const linkGeo = this.regGeo(new THREE.TorusGeometry(0.16, 0.055, 6, 12));
    const inst = new THREE.InstancedMesh(linkGeo, this.ironChainMat, count);
    inst.castShadow = true;

    const dummy = _instDummy;
    for (let i = 0; i <= linkCount; i++) {
      const t = i / linkCount;
      const tNext = Math.min(1, t + 0.05);
      const px = THREE.MathUtils.lerp(start.x, end.x, t);
      const py = THREE.MathUtils.lerp(start.y, end.y, t) - Math.sin(t * Math.PI) * sag;
      const pz = THREE.MathUtils.lerp(start.z, end.z, t);

      dummy.position.set(px, py, pz);
      dummy.lookAt(
        THREE.MathUtils.lerp(start.x, end.x, tNext),
        THREE.MathUtils.lerp(start.y, end.y, tNext) - Math.sin(tNext * Math.PI) * sag,
        THREE.MathUtils.lerp(start.z, end.z, tNext),
      );
      if (i % 2 === 1) {
        dummy.rotateZ(Math.PI * 0.5);
      }
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
  }

  private buildPurpleFlameBrazier(parent: THREE.Object3D, x: number, y: number, z: number, phase: number): void {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);

    // Carved black stone pedestal + basin
    const ped = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(0.62, 0.84, 1.1, 8)),
      this.obsidianStoneMat,
    );
    ped.position.y = 0.55;
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const bowl = new THREE.Mesh(
      this.regGeo(new THREE.CylinderGeometry(1.02, 0.56, 0.52, 10)),
      this.crackedStoneMat,
    );
    bowl.position.y = 1.32;
    bowl.castShadow = true;
    group.add(bowl);

    const rim = new THREE.Mesh(
      this.regGeo(new THREE.TorusGeometry(0.95, 0.08, 6, 14)),
      this.ironChainMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.56;
    group.add(rim);

    // Multi-layered flickering purple & magenta flames
    const flameMatOuter = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0x9333ea,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const flameMatInner = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xf472ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const cones: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const mat = i === 0 ? flameMatInner : flameMatOuter;
      const cone = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(i === 0 ? 0.34 : 0.46, i === 0 ? 1.45 : 1.75, 6)),
        mat,
      );
      const ang = (i / 3) * Math.PI * 2;
      const rOff = i === 0 ? 0 : 0.24;
      cone.position.set(Math.cos(ang) * rOff, 2.25, Math.sin(ang) * rOff);
      group.add(cone);
      cones.push(cone);
    }

    const flameLight = new THREE.PointLight(0xb84aff, 2.4, 14, 1.5);
    flameLight.position.set(0, 2.55, 0);
    group.add(flameLight);

    this.flames.push({ cones, light: flameLight, baseIntensity: 2.4, phase });
  }

  private buildCityMistInstancedMesh(): THREE.InstancedMesh {
    const geo = this.regGeo(new THREE.PlaneGeometry(3.8, 3.8));
    geo.rotateX(-Math.PI / 2);
    const mat = this.regMat(
      new THREE.MeshBasicMaterial({
        map: this.regTex(createMistTexture()),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.NormalBlending,
      }),
    );

    const count = 24;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const rad = 3.2 + (i % 4) * 2.25;
      this.cityMistStates.push({
        baseX: Math.cos(ang) * rad,
        baseY: 0.22 + (i % 3) * 0.26,
        baseZ: 3.4 + Math.sin(ang) * (rad * 0.65),
        phase: i * 0.71,
        speed: 0.35 + (i % 5) * 0.08,
        scale: 0.85 + (i % 4) * 0.35,
        driftR: 0.85,
      });
    }

    mesh.computeBoundingSphere();
    return mesh;
  }

  private buildArenaAshInstancedMesh(): THREE.InstancedMesh {
    const geo = this.regGeo(new THREE.OctahedronGeometry(0.11, 0));
    const mat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xd946ef,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const count = 150;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const ang = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 2.0 + ((i * 19.3) % (SECOND_ARENA_RADIUS - 2.5));
      this.arenaAshStates.push({
        x: SECOND_ARENA_CENTER.x + Math.cos(ang) * rad,
        y: SECOND_ARENA_CENTER.y + 0.5 + ((i * 3.7) % 18),
        z: SECOND_ARENA_CENTER.z + Math.sin(ang) * rad,
        vy: 0.45 + (i % 5) * 0.14,
        phase: i * 0.53,
        scale: 0.65 + (i % 4) * 0.35,
      });
    }

    mesh.computeBoundingSphere();
    return mesh;
  }

  private buildCityMonumentalGate(worldMaterials: MaterialLibrary, physics: CollisionWorld): void {
    this.cityGateGroup.position.copy(SECOND_GATE_POS);
    this.cityGateGroup.rotation.y = SECOND_GATE_YAW;

    // Helper mapping local gate offsets -> exact world AABB (rotY = +PI/2 -> worldX = cx + lz, worldZ = cz - lx)
    const addWorldCollider = (
      lx: number,
      ly: number,
      lz: number,
      lw: number,
      lh: number,
      ld: number,
      kind: 'solid' | 'platform' = 'solid',
    ) => {
      const wx = SECOND_GATE_POS.x + lz;
      const wz = SECOND_GATE_POS.z - lx;
      physics.addCenteredBox(wx, ly, wz, ld, lh, lw, kind, 'stone');
    };

    // 1. Wide Ceremonial Dark Stone Forecourt Apron & Stepped Obsidian Staircase
    // Flush walkway plaza seamlessly connecting to boulevard & steps (y = 0.08)
    this.addBox(this.cityGateGroup, 24.0, 0.16, 17.5, 0, 0.08, 3.8, this.crackedStoneMat, false, true);
    addWorldCollider(0, 0.08, 3.8, 24.0, 0.16, 17.5, 'platform');

    // 4 stepped basalt stairs rising from lz = 6.2 to lz = 2.0 (y = 0.16 .. 0.64)
    const stepTiers = [
      { lz: 5.8, w: 11.4, d: 2.2, h: 0.24 },
      { lz: 4.5, w: 10.6, d: 2.0, h: 0.38 },
      { lz: 3.3, w: 9.8, d: 1.9, h: 0.52 },
      { lz: 1.6, w: 14.8, d: 4.4, h: 0.66 },
    ];
    for (const s of stepTiers) {
      this.addBox(this.cityGateGroup, s.w, s.h, s.d, 0, s.h * 0.5, s.lz, this.obsidianStoneMat, true, true);
      addWorldCollider(0, s.h * 0.5, s.lz, s.w, s.h, s.d, 'platform');
    }

    // 2. Massive Twin Stone Pillars with Carved Glowing Purple/Red Magical Symbols & Spiked Crowns
    for (const side of [-1, 1] as const) {
      const px = side * 4.35;
      // Stepped pillar base & main megalith shaft
      this.addBox(this.cityGateGroup, 3.4, 1.3, 3.4, px, 0.65, 0, this.crackedStoneMat);
      this.addBox(this.cityGateGroup, 2.75, 11.6, 2.75, px, 7.1, 0, this.obsidianStoneMat);
      // Side buttress ribs & jagged gothic shoulder armor
      this.addBox(this.cityGateGroup, 1.5, 9.2, 2.1, px + side * 1.6, 5.2, -0.15, this.crackedStoneMat);
      this.addBox(this.cityGateGroup, 3.15, 0.68, 3.15, px, 12.9, 0, this.obsidianStoneMat);
      // Horned Obsidian Finials + Spikes crowning each pillar (up to 16.8m)
      this.addBox(this.cityGateGroup, 2.1, 1.9, 2.1, px, 14.1, 0, this.obsidianStoneMat);

      const mainHorn = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.62, 2.9, 5)),
        this.obsidianStoneMat,
      );
      mainHorn.position.set(px + side * 0.18, 16.25, 0);
      mainHorn.rotation.z = -side * 0.14;
      mainHorn.castShadow = true;
      this.cityGateGroup.add(mainHorn);

      const innerHorn = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.32, 1.65, 4)),
        this.glowingPurpleMat,
      );
      innerHorn.position.set(px - side * 0.48, 15.65, 0.25);
      innerHorn.rotation.z = side * 0.22;
      this.cityGateGroup.add(innerHorn);

      // Sharp spikes protruding from outer buttresses
      for (let sp = 0; sp < 4; sp++) {
        const sy = 2.6 + sp * 2.15;
        const spike = new THREE.Mesh(
          this.regGeo(new THREE.ConeGeometry(0.18, 1.05, 5)),
          this.ironChainMat,
        );
        spike.position.set(px + side * 2.35, sy, 0.2);
        spike.rotation.z = -side * 1.18;
        spike.castShadow = true;
        this.cityGateGroup.add(spike);
      }

      // Glowing vertical rune tablet embedded onto the front (+Z) and back (-Z) faces
      const runeFront = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(1.42, 9.4, 0.16)),
        this.cityRuneMat,
      );
      runeFront.position.set(px, 7.25, 1.38);
      this.cityGateGroup.add(runeFront);

      const runeBack = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(1.42, 9.4, 0.16)),
        this.cityRuneMat,
      );
      runeBack.position.set(px, 7.25, -1.38);
      runeBack.rotation.y = Math.PI;
      this.cityGateGroup.add(runeBack);

      addWorldCollider(px, 6.0, 0, 3.6, 12.0, 3.5, 'solid');
    }

    // 3. Vaulted Gothic/Abyssal Stone Archway & Ornate Spiked Crown Crest with Glowing Core
    const outerArchShape = new THREE.Shape();
    outerArchShape.absarc(0, 0, 4.35, 0, Math.PI, false);
    outerArchShape.absarc(0, 0, 2.95, Math.PI, 0, true);
    const outerArchGeo = this.regGeo(
      new THREE.ExtrudeGeometry(outerArchShape, {
        depth: 2.3,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.12,
      }),
    );
    outerArchGeo.translate(0, 7.45, -1.15);
    const outerArchMesh = new THREE.Mesh(outerArchGeo, this.obsidianStoneMat);
    outerArchMesh.castShadow = true;
    outerArchMesh.receiveShadow = true;
    this.cityGateGroup.add(outerArchMesh);

    // Glowing Crimson/Purple Inner Arch Rim
    const trimArchShape = new THREE.Shape();
    trimArchShape.absarc(0, 0, 3.12, 0, Math.PI, false);
    trimArchShape.absarc(0, 0, 2.92, Math.PI, 0, true);
    const trimArchGeo = this.regGeo(new THREE.ExtrudeGeometry(trimArchShape, { depth: 2.45, bevelEnabled: false }));
    trimArchGeo.translate(0, 7.45, -1.225);
    const trimArchMesh = new THREE.Mesh(trimArchGeo, this.glowingPurpleMat);
    this.cityGateGroup.add(trimArchMesh);

    // Ornate Jagged Crown Crest over the Arch Apex (y = 11.4 .. 16.8)
    this.addBox(this.cityGateGroup, 6.2, 1.55, 2.6, 0, 12.1, 0, this.obsidianStoneMat);
    for (const cx of [-2.4, -1.35, 0, 1.35, 2.4]) {
      const h = cx === 0 ? 3.5 : Math.abs(cx) < 1.6 ? 2.45 : 1.75;
      const crownHorn = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(cx === 0 ? 0.62 : 0.36, h, 5)),
        this.obsidianStoneMat,
      );
      crownHorn.position.set(cx, 12.9 + h * 0.42, 0.25);
      crownHorn.rotation.z = -cx * 0.12;
      crownHorn.castShadow = true;
      this.cityGateGroup.add(crownHorn);
    }

    // Glowing Star-Cross Diamond Core Sigil embedded at center of Crown Crest
    this.cityCrownCore = new THREE.Mesh(
      this.regGeo(new THREE.OctahedronGeometry(0.76, 0)),
      this.glowingCrimsonCoreMat,
    );
    this.cityCrownCore.scale.set(0.95, 1.45, 0.55);
    this.cityCrownCore.position.set(0, 12.35, 1.38);
    this.cityGateGroup.add(this.cityCrownCore);

    this.cityCrownHalo = new THREE.Mesh(
      this.regGeo(new THREE.RingGeometry(0.92, 1.16, 24)),
      this.regMat(
        new THREE.MeshBasicMaterial({
          color: 0xe84aff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    this.cityCrownHalo.position.set(0, 12.35, 1.42);
    this.cityGateGroup.add(this.cityCrownHalo);

    // 4. Rotating Purple & Red Energy Vortex + Crackling Electric Arcs inside Portal Opening
    this.cityVortexMaterial = this.regMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uActivation: { value: 0 },
        },
        vertexShader: VORTEX_VERTEX_SHADER,
        fragmentShader: VORTEX_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    const portalDisc = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(6.1, 9.7)),
      this.cityVortexMaterial,
    );
    portalDisc.position.set(0, 5.5, 0.05);
    this.cityGateGroup.add(portalDisc);

    // Dark obsidian backing wall behind portal threshold so hero cannot walk out the back
    this.addBox(this.cityGateGroup, 6.2, 8.8, 0.9, 0, 4.9, -1.05, worldMaterials.basaltDark);
    addWorldCollider(0, 4.4, -1.05, 6.2, 8.8, 0.95, 'solid');

    // Crackling Electric Arc Lines around the inner arch rim
    const arcMat = this.regMat(
      new THREE.LineBasicMaterial({
        color: 0xf472ff,
        transparent: true,
        opacity: 0.9,
      }),
    );
    for (let a = 0; a < 4; a++) {
      const pts: THREE.Vector3[] = [];
      for (let p = 0; p < 10; p++) {
        pts.push(new THREE.Vector3(0, 5.5, 0.25));
      }
      const lineGeo = this.regGeo(new THREE.BufferGeometry().setFromPoints(pts));
      const arc = new THREE.Line(lineGeo, arcMat);
      this.cityGateGroup.add(arc);
      this.electricArcs.push(arc);
    }

    this.cityVortexLight = new THREE.PointLight(0xb53cff, 3.8, 28, 1.45);
    this.cityVortexLight.position.set(0, 5.4, 2.8);
    this.cityGateGroup.add(this.cityVortexLight);

    // Towering translucent purple-crimson landmark spire beam rising high above skyline
    const skyBeamGeo = this.regGeo(new THREE.CylinderGeometry(0.28, 1.55, 28, 14, 1, true));
    this.citySkyPillarMat = this.regMat(
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const skyBeam = new THREE.Mesh(skyBeamGeo, this.citySkyPillarMat);
    skyBeam.position.set(0, 26, 0);
    this.cityGateGroup.add(skyBeam);

    // 5. Twin Massive Hooded Guardian Statues + Heavy Iron Chains linking to Main Pillars
    for (const side of [-1, 1] as const) {
      const sx = side * 8.45;
      const sz = 2.05;
      this.buildGuardianStatue(this.cityGateGroup, side, sx, sz);
      addWorldCollider(sx, 3.2, sz, 3.35, 6.4, 3.35, 'solid');

      this.buildHeavyChain(
        this.cityGateGroup,
        new THREE.Vector3(side * 5.65, 10.6, 0.4),
        new THREE.Vector3(sx - side * 0.9, 6.2, sz + 0.1),
        1.15,
        14,
      );
      this.buildHeavyChain(
        this.cityGateGroup,
        new THREE.Vector3(side * 5.3, 6.4, 1.0),
        new THREE.Vector3(sx - side * 1.15, 2.6, sz + 0.8),
        0.75,
        11,
      );
    }

    // 6. Twin Purple-Flame Braziers & Flanking Sharp Stone Spikes
    this.buildPurpleFlameBrazier(this.cityGateGroup, -4.3, 0.66, 3.45, 0.2);
    this.buildPurpleFlameBrazier(this.cityGateGroup, 4.3, 0.66, 3.45, 2.3);
    addWorldCollider(-4.3, 1.4, 3.45, 1.9, 2.8, 1.9, 'solid');
    addWorldCollider(4.3, 1.4, 3.45, 1.9, 2.8, 1.9, 'solid');

    // Outer sharp basalt monolith spikes framing the forecourt edges
    const spikePlacements: Array<[number, number, number, number]> = [
      [-6.8, 5.2, 2.4, 0.18],
      [6.8, 5.2, 2.4, -0.18],
      [-10.4, 5.0, 2.9, 0.25],
      [10.4, 5.0, 2.9, -0.25],
    ];
    for (const [spx, spz, sh, tilt] of spikePlacements) {
      const rockSpike = new THREE.Mesh(
        this.regGeo(new THREE.ConeGeometry(0.62, sh, 5)),
        this.crackedStoneMat,
      );
      rockSpike.position.set(spx, sh * 0.45, spz);
      rockSpike.rotation.z = tilt;
      rockSpike.castShadow = true;
      this.cityGateGroup.add(rockSpike);
    }

    // 7. Floating Black Obsidian Rocks with Glowing Crimson Fissures
    const floatSpecs: Array<[number, number, number, number, number]> = [
      [-7.6, 12.2, 2.4, 0.88, 0.2],
      [7.8, 11.8, 2.2, 0.92, 1.5],
      [-9.8, 14.6, -0.8, 1.18, 2.8],
      [9.9, 14.2, -0.6, 1.08, 4.1],
      [-5.2, 17.6, -1.4, 0.68, 0.9],
      [5.4, 17.4, -1.2, 0.72, 3.2],
      [-11.2, 9.6, 3.6, 0.62, 5.0],
      [11.0, 9.8, 3.4, 0.64, 2.1],
    ];
    for (const [fx, fy, fz, rad, ph] of floatSpecs) {
      const rock = new THREE.Mesh(
        this.regGeo(new THREE.DodecahedronGeometry(rad, 0)),
        this.crackedStoneMat,
      );
      rock.scale.set(0.95, 1.32, 0.88);
      rock.position.set(fx, fy, fz);
      rock.castShadow = true;
      this.cityGateGroup.add(rock);
      this.floatingRocks.push({
        mesh: rock,
        basePos: new THREE.Vector3(fx, fy, fz),
        phase: ph,
        bobAmp: 0.42 + (ph % 0.3),
        rotSpeedX: 0.16,
        rotSpeedY: 0.28 + (ph % 0.18),
      });
    }

    // 8. Dark Mist Instanced Particles drifting across lower steps & archway
    this.cityGateGroup.add(this.cityMistMesh);
  }

  private buildSecondBossArena(physics: CollisionWorld): void {
    this.arenaGroup.position.set(0, 0, 0);

    // 1. Vast Abyssal Cracked Ground Foundation (94x94m + 36m playable battle disc)
    const outerFloorGeo = this.regGeo(new THREE.PlaneGeometry(110, 110));
    outerFloorGeo.rotateX(-Math.PI / 2);
    const outerFloor = new THREE.Mesh(outerFloorGeo, this.crackedStoneMat);
    outerFloor.position.set(SECOND_ARENA_CENTER.x, SECOND_ARENA_CENTER.y - 0.14, SECOND_ARENA_CENTER.z);
    outerFloor.receiveShadow = true;
    this.arenaGroup.add(outerFloor);

    const combatFloorGeo = this.regGeo(new THREE.CylinderGeometry(SECOND_ARENA_RADIUS + 1.5, SECOND_ARENA_RADIUS + 2.5, 0.36, 48));
    const combatFloor = new THREE.Mesh(combatFloorGeo, this.crackedStoneMat);
    combatFloor.position.set(SECOND_ARENA_CENTER.x, SECOND_ARENA_CENTER.y - 0.18, SECOND_ARENA_CENTER.z);
    combatFloor.receiveShadow = true;
    this.arenaGroup.add(combatFloor);

    // Subtle etched summoning arena rings on the central combat floor
    const innerRingGeo = this.regGeo(new THREE.RingGeometry(11.6, 12.15, 64));
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRing = new THREE.Mesh(innerRingGeo, this.glowingPurpleMat);
    innerRing.position.set(SECOND_ARENA_CENTER.x, SECOND_ARENA_CENTER.y + 0.03, SECOND_ARENA_CENTER.z);
    this.arenaGroup.add(innerRing);

    const outerRingGeo = this.regGeo(new THREE.RingGeometry(24.5, 25.0, 64));
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRing = new THREE.Mesh(outerRingGeo, this.glowingRedMat);
    outerRing.position.set(SECOND_ARENA_CENTER.x, SECOND_ARENA_CENTER.y + 0.03, SECOND_ARENA_CENTER.z);
    this.arenaGroup.add(outerRing);

    // 2. Broken Structures, Ruined Gothic Arches & Destroyed Perimeter Walls around Arena Rim
    const rimCount = 16;
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2;
      // Leave clean space behind the south Return Portal Gate (angle around +PI/2 in sin/cos -> z = +cos/sin)
      const rx = SECOND_ARENA_CENTER.x + Math.sin(ang) * (SECOND_ARENA_RADIUS + 1.8);
      const rz = SECOND_ARENA_CENTER.z + Math.cos(ang) * (SECOND_ARENA_RADIUS + 1.8);
      // Skip directly over the south return gate (ang near 0 -> +Z)
      if (Math.abs(Math.sin(ang)) < 0.24 && Math.cos(ang) > 0.9) continue;

      const ruinH = 6.5 + ((i * 3) % 5) * 2.1;
      const wallW = 5.4 + (i % 3) * 1.4;
      const seg = new THREE.Group();
      seg.position.set(rx, SECOND_ARENA_CENTER.y, rz);
      seg.rotation.y = ang;
      this.arenaGroup.add(seg);

      // Broken stone wall slab + jagged top shards
      this.addBox(seg, wallW, ruinH, 2.2, 0, ruinH * 0.5, 0, i % 2 === 0 ? this.crackedStoneMat : this.obsidianStoneMat);
      if (i % 2 === 0) {
        this.addBox(seg, 1.3, 3.2, 1.6, -wallW * 0.28, ruinH + 1.4, 0, this.obsidianStoneMat);
        // Glowing crack rune on select outer monoliths
        this.addBox(seg, 0.22, 4.4, 0.14, 0, 4.0, -1.12, i % 4 === 0 ? this.glowingRedMat : this.glowingPurpleMat, false, false);
      }

      if (i % 3 === 1) {
        // Broken half-arch leaning inward
        const archStub = new THREE.Mesh(
          this.regGeo(new THREE.BoxGeometry(1.5, 4.8, 1.5)),
          this.obsidianStoneMat,
        );
        archStub.position.set(0, ruinH + 1.2, -1.1);
        archStub.rotation.x = -0.45;
        archStub.castShadow = true;
        seg.add(archStub);
      }
    }

    // 3. Scattered Interior Broken Ruins Pillars (Prepared for future destruction mechanics!)
    const pillarCoords: Array<[number, number, number, string]> = [
      [-17.5, -14.0, 7.8, 'ruin-pillar-nw'],
      [17.5, -14.0, 8.4, 'ruin-pillar-ne'],
      [-19.5, 11.5, 7.2, 'ruin-pillar-sw'],
      [19.5, 11.5, 8.0, 'ruin-pillar-se'],
    ];
    for (const [ox, oz, oh, pid] of pillarCoords) {
      const wx = SECOND_ARENA_CENTER.x + ox;
      const wz = SECOND_ARENA_CENTER.z + oz;
      const pGroup = new THREE.Group();
      pGroup.position.set(wx, SECOND_ARENA_CENTER.y, wz);
      this.arenaGroup.add(pGroup);

      this.addBox(pGroup, 2.5, 0.75, 2.5, 0, 0.375, 0, this.crackedStoneMat);
      this.addBox(pGroup, 1.75, oh, 1.75, 0, 0.75 + oh * 0.5, 0, this.obsidianStoneMat);
      this.addBox(pGroup, 2.15, 0.45, 2.15, 0, 0.75 + oh, 0, this.crackedStoneMat);
      this.addBox(pGroup, 0.16, oh * 0.65, 1.82, 0, 1.2 + oh * 0.35, 0, this.glowingPurpleMat, false, false);

      // Register both in physics AABB (inside arena coords) and arena obstacle circles
      physics.addCenteredBox(wx, SECOND_ARENA_CENTER.y + oh * 0.5, wz, 2.45, oh + 1.2, 2.45, 'solid', 'stone');
      this.arenaObstacles.push({ x: wx, z: wz, r: 1.55, destructibleId: pid, destroyed: false });
      this.destructiblePillars.push({
        id: pid,
        group: pGroup,
        position: new THREE.Vector3(wx, SECOND_ARENA_CENTER.y, wz),
        radius: 1.55,
        integrity: 100,
        destroyed: false,
      });
    }

    // 4. Black Jagged Rocks & Fallen Ruin Debris around outer ring
    for (let r = 0; r < 22; r++) {
      const ang = (r / 22) * Math.PI * 2 + 0.21;
      const dist = 25.5 + (r % 3) * 3.8;
      const bx = SECOND_ARENA_CENTER.x + Math.cos(ang) * dist;
      const bz = SECOND_ARENA_CENTER.z + Math.sin(ang) * dist;
      const radius = 1.0 + (r % 4) * 0.48;
      const boulder = new THREE.Mesh(
        this.regGeo(new THREE.DodecahedronGeometry(radius, 0)),
        r % 2 === 0 ? this.crackedStoneMat : this.obsidianStoneMat,
      );
      boulder.scale.set(1.25, 0.8 + (r % 3) * 0.35, 1.1);
      boulder.rotation.set(r * 0.4, r * 0.9, r * 0.25);
      boulder.position.set(bx, SECOND_ARENA_CENTER.y + radius * 0.45, bz);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      this.arenaGroup.add(boulder);

      if (dist < SECOND_ARENA_RADIUS - 1.5) {
        this.arenaObstacles.push({ x: bx, z: bz, r: radius * 0.95 });
      }
    }

    // 5. Return Portal Gate on the South Rim (0, -92, -325.6) facing north (-Z) into the Arena
    const exitGate = new THREE.Group();
    exitGate.position.copy(SECOND_ARENA_EXIT_POS);
    this.arenaGroup.add(exitGate);

    for (const sx of [-2.45, 2.45]) {
      this.addBox(exitGate, 1.35, 7.6, 1.45, sx, 3.8, 0, this.obsidianStoneMat);
      this.addBox(exitGate, 0.36, 5.8, 0.14, sx, 3.8, -0.74, this.glowingPurpleMat, false, false);
    }
    this.addBox(exitGate, 6.4, 1.1, 1.6, 0, 7.9, 0, this.obsidianStoneMat);
    const exitCrest = new THREE.Mesh(
      this.regGeo(new THREE.OctahedronGeometry(0.45, 0)),
      this.glowingCrimsonCoreMat,
    );
    exitCrest.position.set(0, 8.9, -0.2);
    exitGate.add(exitCrest);

    this.arenaVortexMaterial = this.regMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uActivation: { value: 0.2 },
        },
        vertexShader: VORTEX_VERTEX_SHADER,
        fragmentShader: VORTEX_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const exitVortex = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(3.9, 6.9)),
      this.arenaVortexMaterial,
    );
    exitVortex.position.set(0, 3.7, 0);
    exitGate.add(exitVortex);

    this.arenaVortexLight = new THREE.PointLight(0xa855f7, 3.2, 18, 1.5);
    this.arenaVortexLight.position.set(0, 3.8, -1.6);
    exitGate.add(this.arenaVortexLight);

    physics.addCenteredBox(SECOND_ARENA_EXIT_POS.x - 2.45, SECOND_ARENA_CENTER.y + 3.8, SECOND_ARENA_EXIT_POS.z, 1.5, 7.6, 1.6, 'solid', 'stone');
    physics.addCenteredBox(SECOND_ARENA_EXIT_POS.x + 2.45, SECOND_ARENA_CENTER.y + 3.8, SECOND_ARENA_EXIT_POS.z, 1.5, 7.6, 1.6, 'solid', 'stone');
    physics.addCenteredBox(SECOND_ARENA_EXIT_POS.x, SECOND_ARENA_CENTER.y + 3.8, SECOND_ARENA_EXIT_POS.z + 1.0, 5.2, 7.6, 0.8, 'solid', 'stone');

    // 6. Purple & Crimson Dramatic Arena Lighting + Floating Void Ash Particles
    this.arenaCenterLight = new THREE.PointLight(0x8b2cf5, 3.5, 64, 1.25);
    this.arenaCenterLight.position.set(SECOND_ARENA_CENTER.x, SECOND_ARENA_CENTER.y + 15, SECOND_ARENA_CENTER.z);
    this.arenaGroup.add(this.arenaCenterLight);

    const rimConfigs: Array<[number, number, number]> = [
      [-24, -22, 0xd91a46],
      [24, -22, 0x9333ea],
      [-24, 18, 0x9333ea],
      [24, 18, 0xd91a46],
    ];
    for (const [lx, lz, hex] of rimConfigs) {
      const pl = new THREE.PointLight(hex, 2.8, 36, 1.4);
      pl.position.set(SECOND_ARENA_CENTER.x + lx, SECOND_ARENA_CENTER.y + 6.5, SECOND_ARENA_CENTER.z + lz);
      this.arenaGroup.add(pl);
      this.arenaRimLights.push(pl);
    }

    this.arenaGroup.add(this.arenaAshMesh);
  }

  public setArenaVisible(visible: boolean, onSurface = true): void {
    this.arenaGroup.visible = visible;
    this.cityGateGroup.visible = !visible && onSurface;
  }

  public setDetailScale(particleScale: number, anisoCap: number): void {
    const clampedP = THREE.MathUtils.clamp(particleScale, 0.25, 1.0);
    this.cityMistMesh.count = Math.max(8, Math.round(this.cityMistStates.length * clampedP));
    this.arenaAshMesh.count = Math.max(24, Math.round(this.arenaAshStates.length * clampedP));

    const nextAniso = Math.max(1, anisoCap);
    if (nextAniso !== this.cachedAnisotropy) {
      this.cachedAnisotropy = nextAniso;
      for (let i = 0; i < this.texturesToDispose.length; i++) {
        this.texturesToDispose[i].anisotropy = nextAniso;
        this.texturesToDispose[i].needsUpdate = true;
      }
    }
  }

  public triggerGateActivationPulse(level = 1.6): void {
    this.gateActivationTarget = Math.max(this.gateActivationTarget, level);
  }

  public resetGateActivation(): void {
    this.gateActivationTarget = 0;
    this.gateActivationLevel = 0;
  }

  /**
   * Future destruction mechanic hook: fracture/collapse a ruined pillar inside the Second Boss World
   * (prepared for upcoming Second Boss encounter mechanics without altering city physics).
   */
  public damageDestructiblePillar(pillarId: string, amount: number): boolean {
    const pillar = this.destructiblePillars.find((p) => p.id === pillarId);
    if (!pillar || pillar.destroyed) return false;
    pillar.integrity = Math.max(0, pillar.integrity - amount);
    if (pillar.integrity <= 0) {
      pillar.destroyed = true;
      pillar.group.visible = false;
      const obs = this.arenaObstacles.find((o) => o.destructibleId === pillarId);
      if (obs) obs.destroyed = true;
      return true;
    }
    return false;
  }

  public resetArenaDestructibles(): void {
    for (const p of this.destructiblePillars) {
      p.integrity = 100;
      p.destroyed = false;
      p.group.visible = true;
    }
    for (const obs of this.arenaObstacles) {
      if (obs.destructibleId) obs.destroyed = false;
    }
  }

  public resolveArenaConstraints(pos: THREE.Vector3, actorRadius = 0.38): void {
    const dx = pos.x - SECOND_ARENA_CENTER.x;
    const dz = pos.z - SECOND_ARENA_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const maxR = SECOND_ARENA_RADIUS - actorRadius - 0.5;
    if (dist > maxR && dist > 1e-4) {
      pos.x = SECOND_ARENA_CENTER.x + (dx / dist) * maxR;
      pos.z = SECOND_ARENA_CENTER.z + (dz / dist) * maxR;
    }

    for (let i = 0; i < this.arenaObstacles.length; i++) {
      const obs = this.arenaObstacles[i];
      if (obs.destroyed) continue;
      const ox = pos.x - obs.x;
      const oz = pos.z - obs.z;
      const d = Math.hypot(ox, oz);
      const minD = obs.r + actorRadius;
      if (d < minD && d > 1e-4) {
        const push = minD - d;
        pos.x += (ox / d) * push;
        pos.z += (oz / d) * push;
      }
    }

    if (pos.y < SECOND_ARENA_CENTER.y) {
      pos.y = SECOND_ARENA_CENTER.y;
    }
  }

  public getCityPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dx = playerPos.x - SECOND_GATE_PROMPT_POS.x;
    const dz = playerPos.z - SECOND_GATE_PROMPT_POS.z;
    if (dx * dx + dz * dz <= 5.4 * 5.4 && Math.abs(playerPos.y) <= 2.4) {
      return {
        id: 'second-boss-gate-enter',
        kind: 'second_arena_enter',
        labelAr: 'دخول عالم الزعيم الثاني · ENTER BOSS WORLD (F)',
        sublabelAr: 'بوابة الهاوية القرمزية — منطقة معزولة للمواجهة القادمة',
      };
    }
    return null;
  }

  public getArenaPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dx = playerPos.x - SECOND_ARENA_EXIT_POS.x;
    const dz = playerPos.z - SECOND_ARENA_EXIT_POS.z;
    if (dx * dx + dz * dz <= 4.8 * 4.8 && Math.abs(playerPos.y - SECOND_ARENA_CENTER.y) <= 2.5) {
      return {
        id: 'second-boss-gate-exit',
        kind: 'second_arena_exit',
        labelAr: 'اضغط F · العودة إلى مدينة كيرو',
        sublabelAr: 'مغادرة عالم الزعيم الثاني بأمان',
      };
    }
    return null;
  }

  public isNearCityGate(playerPos: THREE.Vector3, range = 26): boolean {
    const dx = playerPos.x - SECOND_GATE_POS.x;
    const dz = playerPos.z - SECOND_GATE_POS.z;
    return dx * dx + dz * dz <= range * range;
  }

  public update(
    delta: number,
    elapsed: number,
    inSecondArena: boolean,
    playerPos?: THREE.Vector3,
    lightDistanceScale = 1.0,
  ): void {
    this.gateActivationLevel = THREE.MathUtils.damp(
      this.gateActivationLevel,
      this.gateActivationTarget,
      5.5,
      delta,
    );
    if (this.gateActivationTarget > 0) {
      this.gateActivationTarget = Math.max(0, this.gateActivationTarget - delta * 1.4);
    }

    if (!inSecondArena) {
      if (!this.cityGateGroup.visible) {
        return;
      }
      const distSq = playerPos
        ? (playerPos.x - SECOND_GATE_POS.x) * (playerPos.x - SECOND_GATE_POS.x) +
          (playerPos.z - SECOND_GATE_POS.z) * (playerPos.z - SECOND_GATE_POS.z)
        : 0;
      const cullRange = 64 * Math.max(0.45, lightDistanceScale);
      const nearLights = distSq <= cullRange * cullRange;
      const nearDetail = distSq <= 75 * 75;

      this.cityVortexMaterial.uniforms.uTime.value = elapsed;
      this.cityVortexMaterial.uniforms.uActivation.value = this.gateActivationLevel;

      const pulse = Math.sin(elapsed * 2.6) * 0.5 + 0.5;
      this.cityVortexLight.visible = nearLights;
      if (nearLights) {
        this.cityVortexLight.intensity = 3.2 + pulse * 1.3 + this.gateActivationLevel * 3.8;
      }
      for (let i = 0; i < this.cityEyeLights.length; i++) {
        this.cityEyeLights[i].visible = nearLights;
      }

      this.cityRuneMat.emissiveIntensity = 1.2 + pulse * 0.45 + this.gateActivationLevel * 1.1;
      this.citySkyPillarMat.opacity = 0.13 + pulse * 0.06 + this.gateActivationLevel * 0.14;

      this.cityCrownCore.rotation.y = elapsed * 0.9;
      this.cityCrownHalo.rotation.z = -elapsed * 0.65;
      const haloScale = 1.0 + Math.sin(elapsed * 3.1) * 0.08 + this.gateActivationLevel * 0.25;
      this.cityCrownHalo.scale.setScalar(haloScale);

      // Update crackling electric arcs along the inner arch circumference only when near
      if (nearDetail) {
        for (let a = 0; a < this.electricArcs.length; a++) {
          const arc = this.electricArcs[a];
          arc.visible = true;
          const attr = arc.geometry.getAttribute('position') as THREE.BufferAttribute;
          const baseAng = (a / this.electricArcs.length) * Math.PI + Math.sin(elapsed * 4.5 + a) * 0.25;
          const span = 0.68;
          for (let p = 0; p < attr.count; p++) {
            const t = p / (attr.count - 1);
            const ang = baseAng + (t - 0.5) * span;
            const jitter =
              p === 0 || p === attr.count - 1
                ? 0
                : Math.sin(elapsed * 32 + p * 7.3 + a * 3.1) * (0.22 + this.gateActivationLevel * 0.28);
            const rad = 2.88 + jitter;
            attr.setXYZ(p, Math.cos(ang) * rad, 5.5 + Math.sin(ang) * (rad * 1.18), 0.24 + jitter * 0.2);
          }
          attr.needsUpdate = true;
        }
      } else {
        for (let a = 0; a < this.electricArcs.length; a++) {
          this.electricArcs[a].visible = false;
        }
      }

      // Floating black rocks gentle levitation
      if (nearDetail) {
        for (let i = 0; i < this.floatingRocks.length; i++) {
          const r = this.floatingRocks[i];
          r.mesh.position.y = r.basePos.y + Math.sin(elapsed * 1.2 + r.phase) * r.bobAmp;
          r.mesh.rotation.x += r.rotSpeedX * delta;
          r.mesh.rotation.y += r.rotSpeedY * delta;
        }
      }

      // Purple flames flickering
      for (let i = 0; i < this.flames.length; i++) {
        const f = this.flames[i];
        f.light.visible = nearLights;
        if (nearLights) {
          const flicker = Math.sin(elapsed * 13.5 + f.phase) * 0.14 + Math.cos(elapsed * 21 + f.phase) * 0.08;
          f.light.intensity = f.baseIntensity + flicker * 2.2 + this.gateActivationLevel * 1.5;
        }
        if (nearDetail) {
          for (let c = 0; c < f.cones.length; c++) {
            const cone = f.cones[c];
            cone.scale.y = 0.88 + Math.sin(elapsed * 16 + f.phase + c * 1.7) * 0.22;
            cone.scale.x = 0.94 + Math.cos(elapsed * 14 + c) * 0.12;
            cone.scale.z = cone.scale.x;
          }
        }
      }

      // Dark smoke / mist drifting on the steps & ground
      this.cityMistMesh.visible = nearDetail;
      if (nearDetail) {
        const mistActiveCount = this.cityMistMesh.count;
        for (let i = 0; i < mistActiveCount; i++) {
          const m = this.cityMistStates[i];
          const ang = elapsed * m.speed + m.phase;
          _instDummy.position.set(
            m.baseX + Math.cos(ang) * m.driftR,
            m.baseY + Math.sin(elapsed * 0.9 + m.phase) * 0.12,
            m.baseZ + Math.sin(ang * 0.7) * m.driftR,
          );
          _instDummy.rotation.set(0, ang * 0.4, 0);
          const s = m.scale * (0.9 + Math.sin(elapsed * 1.4 + m.phase) * 0.15);
          _instDummy.scale.set(s, 1, s);
          _instDummy.updateMatrix();
          this.cityMistMesh.setMatrixAt(i, _instDummy.matrix);
        }
        this.cityMistMesh.instanceMatrix.needsUpdate = true;
      }
    } else {
      this.arenaVortexMaterial.uniforms.uTime.value = elapsed;
      this.arenaVortexMaterial.uniforms.uActivation.value = 0.28 + this.gateActivationLevel;
      const pulse = Math.sin(elapsed * 2.4) * 0.5 + 0.5;
      this.arenaVortexLight.intensity = 2.9 + pulse * 1.1 + this.gateActivationLevel * 2.8;
      this.arenaCenterLight.intensity = 3.2 + Math.sin(elapsed * 1.1) * 0.45;
      for (let i = 0; i < this.arenaRimLights.length; i++) {
        this.arenaRimLights[i].intensity = 2.4 + Math.sin(elapsed * 1.9 + i * 1.6) * 0.55;
      }

      // Floating void ash particles rising continuously through the ruined arena
      const topY = SECOND_ARENA_CENTER.y + 19;
      const ashActiveCount = this.arenaAshMesh.count;
      for (let i = 0; i < ashActiveCount; i++) {
        const a = this.arenaAshStates[i];
        a.y += a.vy * delta;
        if (a.y > topY) {
          a.y = SECOND_ARENA_CENTER.y + 0.4;
        }
        _instDummy.position.set(
          a.x + Math.sin(elapsed * 0.85 + a.phase) * 0.55,
          a.y,
          a.z + Math.cos(elapsed * 0.72 + a.phase) * 0.55,
        );
        _instDummy.rotation.set(elapsed + a.phase, elapsed * 0.7, 0);
        _instDummy.scale.setScalar(a.scale);
        _instDummy.updateMatrix();
        this.arenaAshMesh.setMatrixAt(i, _instDummy.matrix);
      }
      this.arenaAshMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materialsToDispose.forEach((m) => m.dispose());
    this.texturesToDispose.forEach((t) => t.dispose());
  }
}
