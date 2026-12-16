import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import { ActivePromptInfo } from '../types/game';
import { CollisionWorld } from './physics';

// ============================================================================
// ASTRAL TITAN — CITY PLACEMENT (North-East Hama Esplanade inside KIRO CITY)
// Clear flat stone combat arena inside North-East KIRO CITY walls (x: 69..90, z: -76..-36),
// connected to North Hama Bridge via paved stone path.
// ============================================================================
export const ASTRAL_CITY_CENTER = new THREE.Vector3(79.5, 0, -56);
export const ASTRAL_CITY_RADIUS = 9.8;
export const ASTRAL_CITY_FLOOR_Y = 0.16;
export const ASTRAL_CITY_PORTAL_POS = new THREE.Vector3(79.5, 0, -64.2);
export const ASTRAL_CITY_PORTAL_YAW = 0; // Portal +Z front faces South (+Z) toward approaching player
export const ASTRAL_CITY_RETURN_SPAWN = new THREE.Vector3(79.5, 0.16, -42.5);
export const ASTRAL_CITY_BEACON_WORLD = new THREE.Vector3(79.5, 24, -56);

// ============================================================================
// SEPARATE 3D ASTRAL DIMENSION ARENA (completely isolated cosmic void)
// Far from City, First Boss (0,-40,-180), Second Boss (0,-92,-360), Random Gate (0,-144,-560)
// ============================================================================
export const ASTRAL_ARENA_CENTER = new THREE.Vector3(0, -196, -780);
export const ASTRAL_ARENA_RADIUS = 40.0;
export const ASTRAL_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, -196, -752);
export const ASTRAL_ARENA_BOSS_SPAWN = new THREE.Vector3(0, -196, -786);
export const ASTRAL_ARENA_PORTAL_POS = new THREE.Vector3(0, -196, -812.5);
export const ASTRAL_ARENA_EXIT_PROMPT_POS = new THREE.Vector3(0, -196, -804.5);
export const ASTRAL_ARENA_SOUTH_RETREAT_POS = new THREE.Vector3(0, -196, -743.5);
export const ASTRAL_ARENA_BOUNDS = {
  minX: -46,
  maxX: 46,
  minZ: -824,
  maxZ: -736,
} as const;

const _dummy = new THREE.Object3D();

const ASTRAL_VORTEX_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Matches the PORTAL CORE & CLOSE-UP panels of the reference concept sheet:
 * Pitch-black singularity center -> fiery crimson-magenta spiral nebula arms ->
 * electric violet-purple plasma rim with sharp white-lavender lightning cracks.
 */
const ASTRAL_VORTEX_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpen;
  uniform float uSurge;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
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
      p = rot * p * 2.08;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 q = (vUv - 0.5) * 2.0;
    float r = length(q);
    float mask = smoothstep(1.0, 0.82, r);
    if (mask <= 0.002 || uOpen <= 0.01) discard;

    float ang = atan(q.y, q.x);
    float speed = 1.25 + uSurge * 1.9;
    float swirl = ang + pow(max(0.0, 1.38 - r), 1.65) * 5.2 - uTime * speed;

    vec2 p1 = vec2(cos(swirl), sin(swirl)) * (r * 3.1) - vec2(0.0, uTime * 0.42);
    float n1 = fbm(p1 * 1.55);
    float n2 = fbm(p1 * 3.15 + vec2(uTime * 0.55, -uTime * 0.35));

    // Swirling galaxy spiral ribbons
    float arms = pow(max(0.0, sin(ang * 3.0 + (1.4 - r) * 11.0 - uTime * 3.2 + n1 * 3.8) * 0.5 + 0.5), 1.9);
    float subArms = pow(max(0.0, sin(ang * 6.0 + (1.2 - r) * 14.0 - uTime * 4.4 + n2 * 3.0) * 0.5 + 0.5), 2.8);

    // Outer electric violet lightning cracks
    float arc = abs(sin(ang * 7.0 - uTime * 5.8 + n2 * 6.5));
    float lightning = smoothstep(0.92, 0.996, 1.0 - arc) * smoothstep(0.32, 0.9, r);

    // Deep pitch-black cosmic hole center
    float holeMask = smoothstep(0.11, 0.42, r);
    float innerCrimsonBand = smoothstep(0.14, 0.42, r) * (1.0 - smoothstep(0.52, 0.86, r));
    float outerVioletBand = smoothstep(0.45, 0.86, r);
    float rimHot = smoothstep(0.74, 0.94, r) * (1.0 - smoothstep(0.92, 1.02, r));

    vec3 colBlack = vec3(0.02, 0.006, 0.045);
    vec3 colCrimson = vec3(0.96, 0.11, 0.32);
    vec3 colHotPink = vec3(1.0, 0.28, 0.66);
    vec3 colViolet = vec3(0.55, 0.14, 0.98);
    vec3 colLavender = vec3(0.92, 0.8, 1.0);

    vec3 col = colBlack;
    col = mix(col, colCrimson, innerCrimsonBand * (0.45 + arms * 0.72) * (0.55 + n1 * 0.65));
    col += colHotPink * innerCrimsonBand * subArms * 0.85;
    col = mix(col, colViolet, outerVioletBand * (0.52 + n1 * 0.55));
    col += colViolet * arms * 0.62 * holeMask;
    col += colLavender * lightning * (1.35 + uSurge * 1.15);
    col += mix(colViolet, colLavender, 0.5) * rimHot * (1.25 + uSurge * 0.9);

    // Dark obsidian swirl clouds layered near outer ring (matching close-up reference)
    float darkVoidChunks = smoothstep(0.58, 0.82, n2) * smoothstep(0.52, 0.88, r) * 0.48;
    col *= (1.0 - darkVoidChunks);

    float intensity = (0.95 + uSurge * 0.65) * uOpen;
    float alpha = mask * clamp((0.88 + holeMask * 0.12) * uOpen, 0.0, 1.0);
    gl_FragColor = vec4(col * intensity, alpha);
  }
`;

const ASTRAL_SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ASTRAL_SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uDanger;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float y = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
    vec2 skyUv = vec2(atan(d.z, d.x) * 1.4, d.y * 2.8);

    float n1 = fbm(skyUv * 1.6 + vec2(uTime * 0.04, -uTime * 0.02));
    float n2 = fbm(skyUv * 3.4 - vec2(uTime * 0.07, uTime * 0.03));

    vec3 deepVoid = vec3(0.03, 0.015, 0.075);
    vec3 midPurple = mix(vec3(0.24, 0.07, 0.44), vec3(0.36, 0.05, 0.24), uDanger);
    vec3 horizonGlow = mix(vec3(0.56, 0.22, 0.88), vec3(0.86, 0.14, 0.36), uDanger);
    vec3 stormArc = vec3(0.92, 0.72, 1.0);

    float horizon = exp(-abs(d.y) * 4.5);
    vec3 col = mix(deepVoid, midPurple, smoothstep(0.28, 0.82, n1) * (0.45 + horizon * 0.7));
    col += horizonGlow * horizon * (0.45 + n2 * 0.5);

    // Subtle cosmic lightning ribbons across storm clouds
    float bolt = smoothstep(0.965, 0.996, 1.0 - abs(sin(skyUv.x * 5.0 + n2 * 6.0 - uTime * 0.9)));
    float flash = 0.45 + 0.55 * sin(uTime * 2.7 + skyUv.x * 2.0);
    col += stormArc * bolt * flash * smoothstep(-0.1, 0.65, d.y) * (0.45 + uDanger * 0.55);

    // Crisp cosmic stars in upper hemisphere
    float starCell = hash(floor(skyUv * 55.0));
    float star = step(0.992, starCell) * smoothstep(0.05, 0.5, d.y);
    col += vec3(0.95, 0.88, 1.0) * star * (0.55 + 0.45 * sin(uTime * 3.5 + starCell * 90.0));

    // Slightly darken far lower abyss
    col *= mix(0.35, 1.0, smoothstep(0.0, 0.48, y));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Generates high-contrast polished dark cosmic circular runic arena floor matching
 * the IN GAME VIEW panel of the attached portal concept sheet.
 */
function createAstralRunicFloorTextures(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = size;
  emissive.height = size;
  const ectx = emissive.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;
  const rMax = size * 0.49;

  // Polished dark obsidian stone base with faint radial sheen
  const bg = actx.createRadialGradient(cx, cy, 10, cx, cy, rMax);
  bg.addColorStop(0, '#1c122e');
  bg.addColorStop(0.55, '#110b1d');
  bg.addColorStop(1, '#08050f');
  actx.fillStyle = bg;
  actx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Subtle concentric marble/stone radial tiles
  actx.save();
  actx.translate(cx, cy);
  actx.strokeStyle = 'rgba(139, 92, 246, 0.16)';
  actx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    actx.beginPath();
    actx.moveTo(Math.cos(a) * rMax * 0.16, Math.sin(a) * rMax * 0.16);
    actx.lineTo(Math.cos(a) * rMax, Math.sin(a) * rMax);
    actx.stroke();
  }
  actx.restore();

  // Emissive glowing concentric astral rings & geometric sigils
  ectx.save();
  ectx.translate(cx, cy);

  const ringSpecs = [
    { r: rMax * 0.94, w: 6, col: '#9333ea' },
    { r: rMax * 0.87, w: 3, col: '#c084fc' },
    { r: rMax * 0.66, w: 5.5, col: '#a855f7' },
    { r: rMax * 0.61, w: 2.5, col: '#f0abfc' },
    { r: rMax * 0.36, w: 5, col: '#d946ef' },
    { r: rMax * 0.29, w: 2.8, col: '#ff3868' },
    { r: rMax * 0.14, w: 4, col: '#ff2e63' },
  ];
  for (const rs of ringSpecs) {
    ectx.strokeStyle = rs.col;
    ectx.lineWidth = rs.w;
    ectx.shadowColor = rs.col;
    ectx.shadowBlur = 14;
    ectx.beginPath();
    ectx.arc(0, 0, rs.r, 0, Math.PI * 2);
    ectx.stroke();
  }

  // 12 radial luminous circuit rays
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ectx.strokeStyle = i % 3 === 0 ? '#e879f9' : '#7c3aed';
    ectx.lineWidth = i % 3 === 0 ? 4 : 2;
    ectx.shadowBlur = 8;
    ectx.beginPath();
    ectx.moveTo(Math.cos(a) * rMax * 0.14, Math.sin(a) * rMax * 0.14);
    ectx.lineTo(Math.cos(a) * rMax * 0.94, Math.sin(a) * rMax * 0.94);
    ectx.stroke();

    // Diamond rune node on outer band
    const nx = Math.cos(a) * rMax * 0.765;
    const ny = Math.sin(a) * rMax * 0.765;
    ectx.save();
    ectx.translate(nx, ny);
    ectx.rotate(a);
    ectx.strokeStyle = i % 2 === 0 ? '#f0abfc' : '#ff4d7d';
    ectx.lineWidth = 2.6;
    ectx.beginPath();
    ectx.moveTo(16, 0);
    ectx.lineTo(0, 10);
    ectx.lineTo(-16, 0);
    ectx.lineTo(0, -10);
    ectx.closePath();
    ectx.stroke();
    ectx.restore();
  }

  // Central octagonal geometric astrolabe star
  ectx.strokeStyle = '#ff4d7d';
  ectx.lineWidth = 3.2;
  for (let rot = 0; rot < 2; rot++) {
    ectx.beginPath();
    for (let k = 0; k <= 4; k++) {
      const a = (k / 4) * Math.PI * 2 + (rot * Math.PI) / 4;
      const x = Math.cos(a) * rMax * 0.29;
      const y = Math.sin(a) * rMax * 0.29;
      if (k === 0) ectx.moveTo(x, y);
      else ectx.lineTo(x, y);
    }
    ectx.stroke();
  }

  ectx.restore();

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}

interface FloatingRock {
  mesh: THREE.Object3D;
  baseY: number;
  baseX: number;
  baseZ: number;
  phase: number;
  amp: number;
  rotY: number;
  rotX: number;
}

interface PortalInstance {
  group: THREE.Group;
  vortexMat: THREE.ShaderMaterial;
  vortexMesh: THREE.Mesh;
  light: THREE.PointLight;
  arcs: THREE.Line[];
  orbitRings: THREE.Mesh[];
  rocks: FloatingRock[];
  frontEyeGem: THREE.Mesh;
  backEyeGem: THREE.Mesh;
}

export class AstralPortalArenaSystem {
  public readonly root = new THREE.Group();
  public readonly cityGroup = new THREE.Group();
  public readonly arenaGroup = new THREE.Group();

  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];

  private obsidianMat!: THREE.MeshStandardMaterial;
  private darkTrimMat!: THREE.MeshStandardMaterial;
  private violetGlowMat!: THREE.MeshStandardMaterial;
  private crimsonEyeMat!: THREE.MeshStandardMaterial;
  private floorMat!: THREE.MeshStandardMaterial;
  private skyMat!: THREE.ShaderMaterial;
  private beaconMat!: THREE.MeshBasicMaterial;
  private citySealMat!: THREE.MeshBasicMaterial;
  private citySealMesh!: THREE.Mesh;

  private cityPortal!: PortalInstance;
  private arenaPortal!: PortalInstance;
  private readonly floatingIslands: FloatingRock[] = [];
  private arenaDebrisMesh!: THREE.InstancedMesh;
  private readonly debrisStates: Array<{
    ang: number;
    rad: number;
    y: number;
    speed: number;
    scale: number;
    phase: number;
  }> = [];

  private arenaCenterLight!: THREE.PointLight;
  private readonly arenaRimLights: THREE.PointLight[] = [];

  private cityPortalOpenLevel = 0.0; // 0 = dormant dark frame, 1 = wide-open blazing vortex
  private cityPortalOpenTarget = 0.0;
  private portalSurge = 0.0;
  private dangerBlend = 0.0;
  private elapsed = 0;

  constructor(physics: CollisionWorld, sharedEyeTex: THREE.CanvasTexture) {
    this.createMaterials(sharedEyeTex);
    this.root.add(this.cityGroup);
    this.root.add(this.arenaGroup);

    this.buildCityEsplanade(physics);
    this.buildAstralDimensionArena(physics);

    this.arenaGroup.visible = false;
  }

  private regG<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  private regM<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }

  private regT<T extends THREE.Texture>(t: T): T {
    this.texs.push(t);
    return t;
  }

  private createMaterials(sharedEyeTex: THREE.CanvasTexture): void {
    this.obsidianMat = this.regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x130e1e,
        roughness: 0.44,
        metalness: 0.52,
        clearcoat: 0.28,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.35,
      }),
    );

    this.darkTrimMat = this.regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x2b1947,
        emissive: new THREE.Color(0x3b0764),
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.84,
        clearcoat: 0.35,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.45,
      }),
    );

    this.violetGlowMat = this.regM(
      new THREE.MeshStandardMaterial({
        color: 0xe9d5ff,
        emissive: new THREE.Color(0x9333ea),
        emissiveIntensity: 2.4,
        roughness: 0.16,
        toneMapped: false,
      }),
    );

    this.crimsonEyeMat = this.regM(
      new THREE.MeshStandardMaterial({
        color: 0xff3864,
        emissive: new THREE.Color(0xff1444),
        emissiveIntensity: 2.9,
        roughness: 0.14,
        toneMapped: false,
      }),
    );

    const floorTex = createAstralRunicFloorTextures();
    this.regT(floorTex.map);
    this.regT(floorTex.emissiveMap);

    this.floorMat = this.regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x1c1430,
        map: floorTex.map,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: floorTex.emissiveMap,
        emissiveIntensity: 1.45,
        roughness: 0.2,
        metalness: 0.54,
        clearcoat: 0.42,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.45,
      }),
    );

    this.citySealMat = this.regM(
      new THREE.MeshBasicMaterial({
        map: sharedEyeTex,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  }

  /**
   * Builds the exact 4-view monumental circular ASTRAL PORTAL matching
   * Planche_conceptuelle_du_Portail_Astral_Titan_f361634b.png
   * (Front, Back with large diamond crimson eye, Left/Right multi-tier sweeping
   * orbital hoops, stepped dais, glowing vertical slit buttresses, floating obsidian rocks).
   */
  private buildPortalMonument(scale = 1.0, initialOpen = 1.0): PortalInstance {
    const group = new THREE.Group();
    group.scale.setScalar(scale);

    // 1. Stepped Ceremonial Obsidian Dais (4 tiers + flanking obelisk posts)
    const stairSpecs = [
      { w: 18.4, d: 7.4, h: 0.28, y: 0.14, z: 0 },
      { w: 12.6, d: 5.8, h: 0.26, y: 0.41, z: 0.35 },
      { w: 10.6, d: 4.8, h: 0.26, y: 0.67, z: 0.2 },
      { w: 9.2, d: 3.8, h: 0.26, y: 0.93, z: 0.05 },
    ];
    for (const s of stairSpecs) {
      const m = new THREE.Mesh(this.regG(new THREE.BoxGeometry(s.w, s.h, s.d)), this.obsidianMat);
      m.position.set(0, s.y, s.z);
      m.receiveShadow = true;
      m.castShadow = true;
      group.add(m);
    }

    // Small glowing edge steps
    const stepGlow = new THREE.Mesh(
      this.regG(new THREE.BoxGeometry(8.8, 0.06, 0.1)),
      this.violetGlowMat,
    );
    stepGlow.position.set(0, 1.06, 1.92);
    group.add(stepGlow);

    // Low sharp obelisk posts flanking top of stairs (front & back)
    for (const sx of [-4.2, 4.2]) {
      for (const sz of [1.9, -1.9]) {
        const post = new THREE.Mesh(this.regG(new THREE.ConeGeometry(0.42, 2.35, 5)), this.obsidianMat);
        post.position.set(sx, 1.75, sz);
        group.add(post);
      }
    }

    const centerY = 6.2;
    const innerR = 4.65;
    const outerR = 5.9;

    // 2. Monumental Double-Layered Circular Jagged Obsidian Arch Ring
    const mainRing = new THREE.Mesh(
      this.regG(new THREE.TorusGeometry((innerR + outerR) * 0.5, 0.72, 10, 40)),
      this.obsidianMat,
    );
    mainRing.position.y = centerY;
    mainRing.scale.set(1.0, 1.0, 1.55);
    mainRing.castShadow = true;
    group.add(mainRing);

    const innerGlowRing = new THREE.Mesh(
      this.regG(new THREE.TorusGeometry(innerR + 0.08, 0.14, 8, 44)),
      this.violetGlowMat,
    );
    innerGlowRing.position.y = centerY;
    group.add(innerGlowRing);

    const outerGlowRing = new THREE.Mesh(
      this.regG(new THREE.TorusGeometry(outerR + 0.55, 0.11, 8, 48)),
      this.violetGlowMat,
    );
    outerGlowRing.position.y = centerY;
    group.add(outerGlowRing);

    // Radial jagged gothic obsidian armor teeth around the arch circumference
    const toothCount = 16;
    for (let i = 0; i < toothCount; i++) {
      const a = (i / toothCount) * Math.PI * 2;
      if (Math.sin(a) < -0.68) continue; // keep stairs clear
      const isMajor = i % 2 === 0;
      const tooth = new THREE.Mesh(
        this.regG(new THREE.ConeGeometry(isMajor ? 0.52 : 0.34, isMajor ? 1.85 : 1.15, 4)),
        isMajor ? this.obsidianMat : this.darkTrimMat,
      );
      const rad = outerR + (isMajor ? 0.45 : 0.22);
      tooth.position.set(Math.cos(a) * rad, centerY + Math.sin(a) * rad, 0);
      tooth.rotation.z = a - Math.PI * 0.5;
      group.add(tooth);
    }

    // 3. Sweeping Outer Diagonal Intersecting Orbital Energy Hoops (Front, Back & Side Views!)
    const orbitRings: THREE.Mesh[] = [];
    const hoopSpecs: Array<{ rx: number; ry: number; rz: number; r: number; tube: number; y: number }> = [
      { rx: 0.48, ry: 0.36, rz: 0.35, r: 7.55, tube: 0.24, y: centerY + 0.25 },
      { rx: -0.48, ry: -0.36, rz: -0.35, r: 7.55, tube: 0.24, y: centerY + 0.25 },
      { rx: 0.22, ry: 0.0, rz: 0.0, r: 8.35, tube: 0.12, y: centerY + 0.45 },
    ];
    for (let i = 0; i < hoopSpecs.length; i++) {
      const hs = hoopSpecs[i];
      const hoop = new THREE.Mesh(
        this.regG(new THREE.TorusGeometry(hs.r, hs.tube, 8, 48, Math.PI * 1.48)),
        i < 2 ? this.darkTrimMat : this.violetGlowMat,
      );
      hoop.position.y = hs.y;
      hoop.rotation.set(hs.rx, hs.ry, hs.rz - Math.PI * 0.24);
      group.add(hoop);
      orbitRings.push(hoop);

      if (i < 2) {
        const circuit = new THREE.Mesh(
          this.regG(new THREE.TorusGeometry(hs.r + 0.04, 0.075, 6, 48, Math.PI * 1.46)),
          this.violetGlowMat,
        );
        hoop.add(circuit);
      }
    }

    // 4. Flanking Multi-Tier Obsidian Side Buttress Towers with Glowing Vertical Slit Runes
    for (const side of [-1, 1] as const) {
      const bx = side * 6.35;
      const baseBlock = new THREE.Mesh(
        this.regG(new THREE.BoxGeometry(2.85, 6.2, 3.85)),
        this.obsidianMat,
      );
      baseBlock.position.set(bx, 3.1, 0);
      baseBlock.castShadow = true;
      group.add(baseBlock);

      const upperTower = new THREE.Mesh(
        this.regG(new THREE.BoxGeometry(1.95, 5.4, 2.75)),
        this.obsidianMat,
      );
      upperTower.position.set(bx - side * 0.35, 8.2, 0);
      upperTower.rotation.z = side * 0.16;
      upperTower.castShadow = true;
      group.add(upperTower);

      // Tall diagonal flanking spire horn
      const sideHorn = new THREE.Mesh(
        this.regG(new THREE.ConeGeometry(0.85, 4.4, 5)),
        this.obsidianMat,
      );
      sideHorn.position.set(side * 4.85, 12.15, 0);
      sideHorn.rotation.z = side * 0.22;
      group.add(sideHorn);

      // Sweeping outer curved armor claw wing (visible on far left/right of Front & Back)
      const claw = new THREE.Mesh(
        this.regG(new THREE.ConeGeometry(0.95, 5.2, 5)),
        this.darkTrimMat,
      );
      claw.position.set(side * 8.15, 2.6, 0);
      claw.rotation.z = -side * 0.32;
      group.add(claw);

      // Glowing vertical rune slits on front, back, and outer side faces
      for (const sz of [1.94, -1.94]) {
        const slit = new THREE.Mesh(
          this.regG(new THREE.BoxGeometry(0.24, 3.6, 0.1)),
          this.violetGlowMat,
        );
        slit.position.set(bx, 2.6, sz);
        group.add(slit);
      }
      const outerSlit = new THREE.Mesh(
        this.regG(new THREE.BoxGeometry(0.1, 4.2, 0.28)),
        this.violetGlowMat,
      );
      outerSlit.position.set(bx + side * 1.44, 3.2, 0);
      group.add(outerSlit);
    }

    // 5. Monumental Apex Diamond Crown Crest (Front vertical eye + Back larger crimson diamond eye!)
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, centerY + outerR + 0.65, 0);
    group.add(crestGroup);

    const crestBody = new THREE.Mesh(
      this.regG(new THREE.OctahedronGeometry(1.85, 0)),
      this.obsidianMat,
    );
    crestBody.scale.set(0.82, 1.82, 0.78);
    crestBody.castShadow = true;
    crestGroup.add(crestBody);

    const crestTrim = new THREE.Mesh(
      this.regG(new THREE.OctahedronGeometry(1.94, 0)),
      this.darkTrimMat,
    );
    crestTrim.scale.set(0.55, 2.02, 0.52);
    crestGroup.add(crestTrim);

    const crestTopSpire = new THREE.Mesh(
      this.regG(new THREE.ConeGeometry(0.45, 2.6, 4)),
      this.obsidianMat,
    );
    crestTopSpire.position.y = 2.65;
    crestGroup.add(crestTopSpire);

    // Front crimson Astral Eye keystone gem
    const frontEyeGem = new THREE.Mesh(
      this.regG(new THREE.OctahedronGeometry(0.58, 0)),
      this.crimsonEyeMat,
    );
    frontEyeGem.scale.set(0.65, 1.28, 0.42);
    frontEyeGem.position.set(0, -0.15, 1.24);
    crestGroup.add(frontEyeGem);

    // Rear larger diamond crimson Astral Eye core (faithful to BACK VIEW of reference sheet!)
    const backEyeGem = new THREE.Mesh(
      this.regG(new THREE.OctahedronGeometry(0.84, 0)),
      this.crimsonEyeMat,
    );
    backEyeGem.scale.set(0.76, 1.38, 0.44);
    backEyeGem.position.set(0, -0.05, -1.26);
    crestGroup.add(backEyeGem);

    const backEyeFrame = new THREE.Mesh(
      this.regG(new THREE.TorusGeometry(0.95, 0.1, 6, 4)),
      this.violetGlowMat,
    );
    backEyeFrame.scale.set(0.85, 1.28, 0.5);
    backEyeFrame.position.set(0, -0.05, -1.22);
    crestGroup.add(backEyeFrame);

    // 6. Circular Swirling Cosmic Energy Vortex Core
    const vortexMat = this.regM(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpen: { value: initialOpen },
          uSurge: { value: 0 },
        },
        vertexShader: ASTRAL_VORTEX_VERTEX,
        fragmentShader: ASTRAL_VORTEX_FRAGMENT,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    const vortexMesh = new THREE.Mesh(
      this.regG(new THREE.CircleGeometry(innerR + 0.15, 48)),
      vortexMat,
    );
    vortexMesh.position.set(0, centerY, 0);
    vortexMesh.visible = initialOpen > 0.01;
    group.add(vortexMesh);

    // 7. Crackling Electric Violet-White Arc Lines around Portal Rim
    const arcMat = this.regM(
      new THREE.LineBasicMaterial({
        color: 0xf0abfc,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const arcs: THREE.Line[] = [];
    for (let a = 0; a < 5; a++) {
      const pts: THREE.Vector3[] = [];
      for (let p = 0; p < 10; p++) pts.push(new THREE.Vector3(0, centerY, 0.3));
      const arc = new THREE.Line(this.regG(new THREE.BufferGeometry().setFromPoints(pts)), arcMat);
      group.add(arc);
      arcs.push(arc);
    }

    // 8. Floating Jagged Obsidian Rock Shards Flanking Portal (all 4 views)
    const rocks: FloatingRock[] = [];
    const rockSpecs: Array<[number, number, number, number, number]> = [
      [-9.6, 5.2, 1.2, 1.05, 0.2],
      [9.6, 5.0, 1.1, 1.08, 1.7],
      [-10.1, 10.6, -0.4, 0.88, 2.9],
      [10.2, 10.8, -0.5, 0.92, 4.1],
      [-7.8, 13.8, 0.8, 0.62, 0.8],
      [7.9, 13.6, 0.7, 0.64, 3.5],
      [-4.1, 7.6, 1.65, 0.34, 1.1],
      [4.2, 4.8, 1.55, 0.36, 4.8],
    ];
    for (const [rx, ry, rz, rad, ph] of rockSpecs) {
      const rock = new THREE.Mesh(
        this.regG(new THREE.DodecahedronGeometry(rad, 0)),
        this.obsidianMat,
      );
      rock.scale.set(0.88, 1.42, 0.76);
      rock.position.set(rx, ry, rz);
      rock.castShadow = true;
      group.add(rock);
      rocks.push({
        mesh: rock,
        baseX: rx,
        baseY: ry,
        baseZ: rz,
        phase: ph,
        amp: 0.38 + (ph % 0.28),
        rotY: 0.25 + (ph % 0.22),
        rotX: 0.14,
      });
    }

    const light = new THREE.PointLight(0xa855f7, initialOpen * 5.2, 34 * scale, 1.35);
    light.position.set(0, centerY, 3.6);
    group.add(light);

    return {
      group,
      vortexMat,
      vortexMesh,
      light,
      arcs,
      orbitRings,
      rocks,
      frontEyeGem,
      backEyeGem,
    };
  }

  private buildCityEsplanade(physics: CollisionWorld): void {
    // 1. Flat dark runic circular platform inside North-East KIRO CITY (79.5, 0, -56)
    const pad = new THREE.Mesh(
      this.regG(
        new THREE.CylinderGeometry(
          ASTRAL_CITY_RADIUS,
          ASTRAL_CITY_RADIUS + 0.65,
          ASTRAL_CITY_FLOOR_Y,
          48,
        ),
      ),
      this.floorMat,
    );
    pad.position.set(ASTRAL_CITY_CENTER.x, ASTRAL_CITY_FLOOR_Y * 0.5, ASTRAL_CITY_CENTER.z);
    pad.receiveShadow = true;
    this.cityGroup.add(pad);

    physics.addCenteredBox(
      ASTRAL_CITY_CENTER.x,
      ASTRAL_CITY_FLOOR_Y * 0.5,
      ASTRAL_CITY_CENTER.z,
      ASTRAL_CITY_RADIUS * 1.78,
      ASTRAL_CITY_FLOOR_Y,
      ASTRAL_CITY_RADIUS * 1.78,
      'platform',
      'stone',
      'astral-city-pad',
    );

    // Centered rotating Astral Eye floor emblem beneath the boss
    this.citySealMesh = new THREE.Mesh(
      this.regG(new THREE.CircleGeometry(3.8, 48)),
      this.citySealMat,
    );
    this.citySealMesh.rotation.x = -Math.PI / 2;
    this.citySealMesh.position.set(
      ASTRAL_CITY_CENTER.x,
      ASTRAL_CITY_FLOOR_Y + 0.025,
      ASTRAL_CITY_CENTER.z,
    );
    this.cityGroup.add(this.citySealMesh);

    // Outer obsidian low border ring
    const borderRing = new THREE.Mesh(
      this.regG(new THREE.RingGeometry(ASTRAL_CITY_RADIUS - 0.5, ASTRAL_CITY_RADIUS + 0.1, 48)),
      this.violetGlowMat,
    );
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.position.set(
      ASTRAL_CITY_CENTER.x,
      ASTRAL_CITY_FLOOR_Y + 0.02,
      ASTRAL_CITY_CENTER.z,
    );
    this.cityGroup.add(borderRing);

    // 4 Flanking Cosmic Obelisk Spires around Esplanade edges (open 360 walk-in)
    const spireAngles = [Math.PI * 0.22, Math.PI * 0.78, -Math.PI * 0.22, -Math.PI * 0.78];
    for (const ang of spireAngles) {
      const sx = ASTRAL_CITY_CENTER.x + Math.cos(ang) * (ASTRAL_CITY_RADIUS - 0.55);
      const sz = ASTRAL_CITY_CENTER.z + Math.sin(ang) * (ASTRAL_CITY_RADIUS - 0.55);
      const ob = new THREE.Mesh(this.regG(new THREE.ConeGeometry(0.78, 5.8, 5)), this.obsidianMat);
      ob.position.set(sx, 2.9, sz);
      ob.castShadow = true;
      this.cityGroup.add(ob);

      const crystal = new THREE.Mesh(
        this.regG(new THREE.OctahedronGeometry(0.4, 0)),
        this.violetGlowMat,
      );
      crystal.position.set(sx, 6.2, sz);
      this.cityGroup.add(crystal);

      physics.addCenteredBox(sx, 2.9, sz, 1.3, 5.8, 1.3, 'solid', 'stone', 'astral-city-spire');
    }

    // 2. Monumental Astral Dimensional Portal anchored at north edge of esplanade (facing South)
    // Dormant until Astral Titan reaches 5,000,000 HP — then erupts into blazing swirling vortex!
    this.cityPortal = this.buildPortalMonument(0.72, 0.0);
    this.cityPortal.group.position.copy(ASTRAL_CITY_PORTAL_POS);
    this.cityPortal.group.rotation.y = ASTRAL_CITY_PORTAL_YAW;
    this.cityGroup.add(this.cityPortal.group);

    // Solid colliders only on left & right portal buttress towers (center remains passable when open)
    physics.addCenteredBox(
      ASTRAL_CITY_PORTAL_POS.x - 4.57,
      4.5,
      ASTRAL_CITY_PORTAL_POS.z,
      2.1,
      9.0,
      2.8,
      'solid',
      'stone',
      'astral-portal-pillar',
    );
    physics.addCenteredBox(
      ASTRAL_CITY_PORTAL_POS.x + 4.57,
      4.5,
      ASTRAL_CITY_PORTAL_POS.z,
      2.1,
      9.0,
      2.8,
      'solid',
      'stone',
      'astral-portal-pillar',
    );
    physics.addCenteredBox(
      ASTRAL_CITY_PORTAL_POS.x,
      4.1,
      ASTRAL_CITY_PORTAL_POS.z - 1.6,
      6.8,
      8.2,
      1.1,
      'solid',
      'stone',
      'astral-portal-back',
    );

    // 3. Towering Vertical Cosmic Sky Beacon visible from across KIRO CITY
    this.beaconMat = this.regM(
      new THREE.MeshBasicMaterial({
        color: 0xc026d3,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const beacon = new THREE.Mesh(
      this.regG(new THREE.CylinderGeometry(0.35, 1.9, 44, 14, 1, true)),
      this.beaconMat,
    );
    beacon.position.set(ASTRAL_CITY_PORTAL_POS.x, 32, ASTRAL_CITY_PORTAL_POS.z);
    this.cityGroup.add(beacon);
  }

  private buildAstralDimensionArena(physics: CollisionWorld): void {
    // 1. Immersive Cosmic Storm Nebula Sky Dome
    this.skyMat = this.regM(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDanger: { value: 0 },
        },
        vertexShader: ASTRAL_SKY_VERTEX,
        fragmentShader: ASTRAL_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    const skyDome = new THREE.Mesh(this.regG(new THREE.SphereGeometry(210, 32, 24)), this.skyMat);
    skyDome.position.copy(ASTRAL_ARENA_CENTER);
    this.arenaGroup.add(skyDome);

    // 2. Vast Polished Dark Cosmic Circular Runic Arena Platform (matches IN GAME VIEW)
    const arenaFloor = new THREE.Mesh(
      this.regG(
        new THREE.CylinderGeometry(
          ASTRAL_ARENA_RADIUS + 2.0,
          ASTRAL_ARENA_RADIUS - 2.5,
          2.6,
          64,
        ),
      ),
      this.floorMat,
    );
    arenaFloor.position.set(
      ASTRAL_ARENA_CENTER.x,
      ASTRAL_ARENA_CENTER.y - 1.3,
      ASTRAL_ARENA_CENTER.z,
    );
    arenaFloor.receiveShadow = true;
    this.arenaGroup.add(arenaFloor);

    // Under-platform tapered floating citadel root
    const underCone = new THREE.Mesh(
      this.regG(new THREE.ConeGeometry(ASTRAL_ARENA_RADIUS - 3, 28, 14)),
      this.obsidianMat,
    );
    underCone.rotation.x = Math.PI;
    underCone.position.set(
      ASTRAL_ARENA_CENTER.x,
      ASTRAL_ARENA_CENTER.y - 16.5,
      ASTRAL_ARENA_CENTER.z,
    );
    this.arenaGroup.add(underCone);

    // Outer glowing violet barrier halo ring flush on edge
    const outerBarrierRing = new THREE.Mesh(
      this.regG(
        new THREE.RingGeometry(ASTRAL_ARENA_RADIUS - 0.55, ASTRAL_ARENA_RADIUS + 0.35, 64),
      ),
      this.violetGlowMat,
    );
    outerBarrierRing.rotation.x = -Math.PI / 2;
    outerBarrierRing.position.set(
      ASTRAL_ARENA_CENTER.x,
      ASTRAL_ARENA_CENTER.y + 0.04,
      ASTRAL_ARENA_CENTER.z,
    );
    this.arenaGroup.add(outerBarrierRing);

    // Walkable physics floor slab for the Astral Dimension
    physics.addCenteredBox(
      ASTRAL_ARENA_CENTER.x,
      ASTRAL_ARENA_CENTER.y - 1.0,
      ASTRAL_ARENA_CENTER.z,
      (ASTRAL_ARENA_RADIUS + 6) * 2,
      2.0,
      (ASTRAL_ARENA_RADIUS + 6) * 2,
      'platform',
      'stone',
      'astral-arena-floor',
    );

    // Ruined low gothic monolith teeth around far outer perimeter (preserving open vista of floating islands!)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      // Keep north portal and south entry clear
      if (Math.abs(Math.sin(a)) < 0.28) continue;
      const rx = ASTRAL_ARENA_CENTER.x + Math.sin(a) * (ASTRAL_ARENA_RADIUS + 0.8);
      const rz = ASTRAL_ARENA_CENTER.z + Math.cos(a) * (ASTRAL_ARENA_RADIUS + 0.8);
      const h = 3.2 + (i % 4) * 1.9;
      const shard = new THREE.Mesh(
        this.regG(new THREE.ConeGeometry(1.15, h, 5)),
        this.obsidianMat,
      );
      shard.position.set(rx, ASTRAL_ARENA_CENTER.y + h * 0.45, rz);
      shard.rotation.z = Math.cos(a) * 0.14;
      this.arenaGroup.add(shard);

      if (i % 2 === 0) {
        const vein = new THREE.Mesh(
          this.regG(new THREE.OctahedronGeometry(0.32, 0)),
          i % 4 === 0 ? this.crimsonEyeMat : this.violetGlowMat,
        );
        vein.position.set(rx, ASTRAL_ARENA_CENTER.y + h + 0.55, rz);
        this.arenaGroup.add(vein);
      }
    }

    // 3. Towering Full-Scale ASTRAL PORTAL Monument on the North Rim (facing South toward player)
    this.arenaPortal = this.buildPortalMonument(1.38, 1.0);
    this.arenaPortal.group.position.copy(ASTRAL_ARENA_PORTAL_POS);
    this.arenaPortal.group.rotation.y = 0; // +Z front faces South (+Z) into the arena
    this.arenaGroup.add(this.arenaPortal.group);

    // 4. 26 Floating Inverted-Pyramid Obsidian Islands with Gothic Spires (matches IN GAME VIEW!)
    const islandCount = 26;
    for (let i = 0; i < islandCount; i++) {
      const ang = (i / islandCount) * Math.PI * 2 + (i % 3) * 0.08;
      const dist = 54 + (i % 5) * 18;
      const ix = ASTRAL_ARENA_CENTER.x + Math.cos(ang) * dist;
      const iz = ASTRAL_ARENA_CENTER.z + Math.sin(ang) * dist;
      const iy = ASTRAL_ARENA_CENTER.y + 4 + ((i * 7) % 34) - (i % 3 === 0 ? 12 : 0);
      const rad = 2.8 + (i % 4) * 2.1;
      const depth = rad * (1.85 + (i % 3) * 0.45);

      const islandGroup = new THREE.Group();
      islandGroup.position.set(ix, iy, iz);

      // Inverted jagged obsidian pyramid rock
      const body = new THREE.Mesh(
        this.regG(new THREE.ConeGeometry(rad, depth, 6)),
        this.obsidianMat,
      );
      body.rotation.x = Math.PI;
      body.position.y = -depth * 0.5;
      islandGroup.add(body);

      // Flat dark top cap with subtle purple crystal rim
      const cap = new THREE.Mesh(
        this.regG(new THREE.CylinderGeometry(rad * 1.05, rad * 0.96, 0.7, 6)),
        this.darkTrimMat,
      );
      islandGroup.add(cap);

      // Gothic ruin spires on select larger islands
      if (i % 2 === 0) {
        const spireCount = 1 + (i % 3);
        for (let s = 0; s < spireCount; s++) {
          const sh = 3.2 + ((i + s) % 3) * 2.8;
          const sp = new THREE.Mesh(
            this.regG(new THREE.ConeGeometry(rad * 0.16, sh, 4)),
            this.obsidianMat,
          );
          sp.position.set(
            (s - (spireCount - 1) * 0.5) * rad * 0.42,
            sh * 0.5 + 0.25,
            (s % 2 === 0 ? 0.2 : -0.2) * rad * 0.3,
          );
          islandGroup.add(sp);
        }
        const glowBeacon = new THREE.Mesh(
          this.regG(new THREE.OctahedronGeometry(0.45, 0)),
          i % 4 === 0 ? this.crimsonEyeMat : this.violetGlowMat,
        );
        glowBeacon.position.y = 2.2;
        islandGroup.add(glowBeacon);
      }

      this.arenaGroup.add(islandGroup);
      this.floatingIslands.push({
        mesh: islandGroup,
        baseX: ix,
        baseY: iy,
        baseZ: iz,
        phase: i * 0.91,
        amp: 1.1 + (i % 4) * 0.45,
        rotY: (i % 2 === 0 ? 1 : -1) * (0.03 + (i % 3) * 0.015),
        rotX: 0,
      });
    }

    // 5. Instanced Floating Cosmic Debris & Embers (180 instances — zero GC!)
    const debrisGeo = this.regG(new THREE.OctahedronGeometry(0.18, 0));
    const debrisMat = this.regM(
      new THREE.MeshBasicMaterial({
        color: 0xd8b4fe,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const debrisCount = 180;
    this.arenaDebrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
    this.arenaDebrisMesh.frustumCulled = false;
    for (let i = 0; i < debrisCount; i++) {
      this.debrisStates.push({
        ang: ((i * 137.5) % 360) * (Math.PI / 180),
        rad: 4 + ((i * 23.1) % (ASTRAL_ARENA_RADIUS + 18)),
        y: ASTRAL_ARENA_CENTER.y + 0.6 + ((i * 4.3) % 24),
        speed: 0.08 + (i % 5) * 0.03,
        scale: 0.45 + (i % 4) * 0.38,
        phase: i * 0.67,
      });
    }
    this.arenaGroup.add(this.arenaDebrisMesh);

    // 6. Dramatic Balanced Cosmic Arena Lighting Rig
    const hemi = new THREE.HemisphereLight(0xb784ff, 0x1e0b36, 1.35);
    hemi.position.set(ASTRAL_ARENA_CENTER.x, ASTRAL_ARENA_CENTER.y + 50, ASTRAL_ARENA_CENTER.z);
    this.arenaGroup.add(hemi);

    this.arenaCenterLight = new THREE.PointLight(0xa855f7, 6.2, 110, 1.05);
    this.arenaCenterLight.position.set(
      ASTRAL_ARENA_CENTER.x,
      ASTRAL_ARENA_CENTER.y + 22,
      ASTRAL_ARENA_CENTER.z,
    );
    this.arenaGroup.add(this.arenaCenterLight);

    const rimSpots: Array<[number, number, number]> = [
      [-28, -24, 0xff1e56],
      [28, -24, 0x9333ea],
      [-28, 22, 0xa855f7],
      [28, 22, 0xff1e56],
    ];
    for (const [lx, lz, hex] of rimSpots) {
      const pl = new THREE.PointLight(hex, 3.6, 56, 1.25);
      pl.position.set(
        ASTRAL_ARENA_CENTER.x + lx,
        ASTRAL_ARENA_CENTER.y + 9.5,
        ASTRAL_ARENA_CENTER.z + lz,
      );
      this.arenaGroup.add(pl);
      this.arenaRimLights.push(pl);
    }

    // Compact glowing retreat marker pad near south rim (always shows return exit after victory)
    const southPad = new THREE.Mesh(
      this.regG(new THREE.RingGeometry(1.9, 2.35, 32)),
      this.violetGlowMat,
    );
    southPad.rotation.x = -Math.PI / 2;
    southPad.position.set(
      ASTRAL_ARENA_SOUTH_RETREAT_POS.x,
      ASTRAL_ARENA_CENTER.y + 0.06,
      ASTRAL_ARENA_SOUTH_RETREAT_POS.z,
    );
    this.arenaGroup.add(southPad);
  }

  public setCityPortalOpen(open: boolean, instant = false): void {
    this.cityPortalOpenTarget = open ? 1.0 : 0.0;
    if (instant) {
      this.cityPortalOpenLevel = this.cityPortalOpenTarget;
      this.cityPortal.vortexMat.uniforms.uOpen.value = this.cityPortalOpenLevel;
      this.cityPortal.vortexMesh.visible = this.cityPortalOpenLevel > 0.01;
      this.cityPortal.light.intensity = this.cityPortalOpenLevel * 5.2;
    }
  }

  public triggerPortalSurge(amount = 1.6): void {
    this.portalSurge = Math.max(this.portalSurge, amount);
  }

  public setDangerIntensity(danger: number): void {
    this.dangerBlend = THREE.MathUtils.clamp(danger, 0, 1);
  }

  public setZoneVisibility(inAstralDimension: boolean, onSurface: boolean): void {
    this.arenaGroup.visible = inAstralDimension;
    this.cityGroup.visible = onSurface;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, margin = 0.85): void {
    const dx = pos.x - ASTRAL_ARENA_CENTER.x;
    const dz = pos.z - ASTRAL_ARENA_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const maxR = ASTRAL_ARENA_RADIUS - margin;
    if (dist > maxR && dist > 0.001) {
      pos.x = ASTRAL_ARENA_CENTER.x + (dx / dist) * maxR;
      pos.z = ASTRAL_ARENA_CENTER.z + (dz / dist) * maxR;
    }
    if (pos.y < ASTRAL_ARENA_CENTER.y) {
      pos.y = ASTRAL_ARENA_CENTER.y;
    }
  }

  public getCityPortalPrompt(playerPos: THREE.Vector3, portalUnlocked: boolean): ActivePromptInfo | null {
    if (!IS_DEVELOPER_TEST_MODE && !portalUnlocked) return null;
    const dx = playerPos.x - ASTRAL_CITY_PORTAL_POS.x;
    const dz = playerPos.z - (ASTRAL_CITY_PORTAL_POS.z + 3.2);
    if (dx * dx + dz * dz <= 5.2 * 5.2) {
      return {
        id: 'astral-portal-enter',
        kind: 'astral_arena_enter',
        labelAr: 'دخول البوابة البُعدية — ASTRAL TITAN',
        sublabelAr: 'الانتقال مع ظلالك إلى العالم النجمي واستكمال المعركة',
      };
    }
    return null;
  }

  public getArenaExitPrompt(
    playerPos: THREE.Vector3,
    bossDefeated: boolean,
    awaitingExtraction: boolean,
  ): ActivePromptInfo | null {
    const dNorth = Math.hypot(
      playerPos.x - ASTRAL_ARENA_EXIT_PROMPT_POS.x,
      playerPos.z - ASTRAL_ARENA_EXIT_PROMPT_POS.z,
    );
    const dSouth = Math.hypot(
      playerPos.x - ASTRAL_ARENA_SOUTH_RETREAT_POS.x,
      playerPos.z - ASTRAL_ARENA_SOUTH_RETREAT_POS.z,
    );
    if (dNorth <= 8.2 || dSouth <= 4.2) {
      if (bossDefeated) {
        return {
          id: 'astral-portal-exit',
          kind: 'astral_arena_exit',
          labelAr: awaitingExtraction
            ? 'العودة إلى المدينة (تذكير: لم تستخرج الظل بعد!)'
            : 'العودة عبر البوابة البُعدية إلى مدينة كيرو',
          sublabelAr: 'انتهت معركة العملاق النجمي',
        };
      }
      return {
        id: 'astral-portal-retreat',
        kind: 'astral_arena_exit',
        labelAr: 'انسحاب إلى المدينة (تُحفظ صحة الزعيم المتبقية)',
        sublabelAr: 'يمكنك العودة لاحقاً عبر البوابة المفتوحة',
      };
    }
    return null;
  }

  private updatePortalVisual(portal: PortalInstance, openAmt: number, dt: number): void {
    portal.vortexMat.uniforms.uTime.value = this.elapsed;
    portal.vortexMat.uniforms.uOpen.value = openAmt;
    portal.vortexMat.uniforms.uSurge.value = this.portalSurge;
    portal.vortexMesh.visible = openAmt > 0.01;
    portal.light.intensity = openAmt * (4.6 + this.portalSurge * 2.4 + Math.sin(this.elapsed * 5.2) * 0.65);

    // Subtle crimson eye crown pulse
    const eyeScale = 1 + Math.sin(this.elapsed * 3.8) * 0.08 + this.portalSurge * 0.14;
    portal.frontEyeGem.scale.set(0.65 * eyeScale, 1.28 * eyeScale, 0.42);
    portal.backEyeGem.scale.set(0.76 * eyeScale, 1.38 * eyeScale, 0.44);

    // Subtle rotation on outer orbital glow ring
    if (portal.orbitRings[2]) {
      portal.orbitRings[2].rotation.z += dt * (0.35 + openAmt * 0.85);
    }

    // Floating obsidian portal shards
    for (let i = 0; i < portal.rocks.length; i++) {
      const r = portal.rocks[i];
      r.mesh.position.y = r.baseY + Math.sin(this.elapsed * 1.45 + r.phase) * r.amp;
      r.mesh.rotation.y += dt * r.rotY;
      r.mesh.rotation.x += dt * r.rotX;
    }

    // Crackling lightning arc rim lines
    const showArcs = openAmt > 0.12;
    for (let a = 0; a < portal.arcs.length; a++) {
      const line = portal.arcs[a];
      line.visible = showArcs;
      if (!showArcs) continue;
      const posAttr = line.geometry.attributes.position as THREE.BufferAttribute;
      const baseAng = this.elapsed * (1.7 + a * 0.45) * (a % 2 === 0 ? 1 : -1) + a * 1.25;
      for (let p = 0; p < 10; p++) {
        const t = p / 9;
        const ang = baseAng + t * 1.15;
        const jitter =
          Math.sin(this.elapsed * 34 + p * 3.1 + a * 5.7) * (0.28 + this.portalSurge * 0.25);
        const rad = 4.95 + jitter;
        posAttr.setXYZ(p, Math.cos(ang) * rad, 6.2 + Math.sin(ang) * rad, (t - 0.5) * 0.55);
      }
      posAttr.needsUpdate = true;
    }
  }

  public update(dt: number, inAstralDimension: boolean): void {
    this.elapsed += dt;
    this.portalSurge = Math.max(0, this.portalSurge - dt * 0.9);
    this.cityPortalOpenLevel = THREE.MathUtils.damp(
      this.cityPortalOpenLevel,
      this.cityPortalOpenTarget,
      3.4,
      dt,
    );

    if (this.cityGroup.visible) {
      this.updatePortalVisual(this.cityPortal, this.cityPortalOpenLevel, dt);
      this.citySealMesh.rotation.z = this.elapsed * (0.22 + this.cityPortalOpenLevel * 0.55);
      this.citySealMat.opacity =
        0.38 + this.cityPortalOpenLevel * 0.35 + Math.sin(this.elapsed * 2.8) * 0.08;
      this.beaconMat.opacity =
        0.12 + this.cityPortalOpenLevel * 0.14 + Math.sin(this.elapsed * 2.4) * 0.04;
    }

    if (inAstralDimension && this.arenaGroup.visible) {
      this.skyMat.uniforms.uTime.value = this.elapsed;
      this.skyMat.uniforms.uDanger.value = THREE.MathUtils.damp(
        this.skyMat.uniforms.uDanger.value,
        this.dangerBlend,
        2.5,
        dt,
      );

      this.updatePortalVisual(this.arenaPortal, 1.0, dt);

      // Drift floating obsidian islands
      for (let i = 0; i < this.floatingIslands.length; i++) {
        const isl = this.floatingIslands[i];
        isl.mesh.position.y = isl.baseY + Math.sin(this.elapsed * 0.65 + isl.phase) * isl.amp;
        isl.mesh.rotation.y += dt * isl.rotY;
      }

      // Orbit instanced cosmic debris
      for (let i = 0; i < this.debrisStates.length; i++) {
        const d = this.debrisStates[i];
        d.ang += dt * d.speed;
        const px = ASTRAL_ARENA_CENTER.x + Math.cos(d.ang) * d.rad;
        const pz = ASTRAL_ARENA_CENTER.z + Math.sin(d.ang) * d.rad;
        const py = d.y + Math.sin(this.elapsed * 1.4 + d.phase) * 0.75;
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(this.elapsed * 0.7 + d.phase, this.elapsed * 1.1, 0);
        _dummy.scale.setScalar(d.scale);
        _dummy.updateMatrix();
        this.arenaDebrisMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.arenaDebrisMesh.instanceMatrix.needsUpdate = true;

      // Shift arena lights crimson-violet during Final Phase (1M HP)
      this.arenaCenterLight.color.setHex(this.dangerBlend > 0.5 ? 0xe11d48 : 0xa855f7);
      this.arenaCenterLight.intensity = 6.0 + this.dangerBlend * 2.4 + Math.sin(this.elapsed * 4.2) * 0.7;
      for (let i = 0; i < this.arenaRimLights.length; i++) {
        this.arenaRimLights[i].intensity = 3.4 + this.dangerBlend * 1.8 + Math.sin(this.elapsed * 3.5 + i) * 0.5;
      }
    }
  }

  public dispose(): void {
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
  }
}
