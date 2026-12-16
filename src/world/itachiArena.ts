import * as THREE from 'three';
import { ActivePromptInfo } from '../types/game';
import { CollisionWorld } from './physics';

// Independent portal location inside KIRO CITY — 67.6m away from Gojo (19.5, 0, -66.5)
// and clear of Aleppo Citadel plateau, Ragna gate, and north city walls.
export const ITACHI_ENTRANCE_POS = new THREE.Vector3(-48, 0, -69.5);
export const ITACHI_SURFACE_RETURN_POS = new THREE.Vector3(-42.5, 0.12, -69.5);
export const ITACHI_BEACON_WORLD = new THREE.Vector3(-48, 18, -69.5);

// Isolated Dark Crimson Uchiha/Susanoo Dimension (completely separated from Gojo, Ragna, Muzan)
export const ITACHI_ARENA_CENTER = new THREE.Vector3(0, -495, -2120);
export const ITACHI_ARENA_FLOOR_Y = -495;
export const ITACHI_ARENA_RADIUS = 25.0;
export const ITACHI_PLAYER_SPAWN = new THREE.Vector3(0, -495 + 0.12, -2102);
export const ITACHI_BOSS_SPAWN = new THREE.Vector3(0, -495 + 0.12, -2128);
export const ITACHI_ARENA_EXIT_POS = new THREE.Vector3(0, -495, -2097.5);

export const ITACHI_ARENA_BOUNDS = {
  minX: -24.5,
  maxX: 24.5,
  minZ: -2144.5,
  maxZ: -2095.5,
} as const;

const ITACHI_SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ITACHI_SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  void main() {
    vec3 d = normalize(vDir);
    float elev = d.y;
    float ang = atan(d.z, d.x);

    vec3 colObsidian = vec3(0.025, 0.008, 0.012);
    vec3 colCrimson = vec3(0.32, 0.025, 0.04);
    vec3 colEmber = vec3(0.92, 0.22, 0.08);

    float horizon = exp(-abs(elev - 0.03) * 5.0);
    vec3 col = mix(colObsidian, colCrimson, horizon * 0.9);

    // Blood Moon Tsukuyomi disc overhead-north
    vec3 moonDir = normalize(vec3(0.0, 0.34, -0.94));
    float mDot = max(dot(d, moonDir), 0.0);
    float moonCore = smoothstep(0.985, 0.993, mDot);
    float moonHalo = pow(mDot, 16.0) * 0.65;
    col += vec3(0.88, 0.09, 0.12) * moonCore * 1.15;
    col += colEmber * moonHalo;

    // Drifting crimson embers
    vec2 g = vec2(ang * 22.0, elev * 32.0 - uTime * 0.45);
    float h = hash21(floor(g));
    float spark = step(0.982, h) * smoothstep(-0.15, 0.45, elev);
    col += colEmber * spark * (0.65 + 0.35 * sin(uTime * 4.5 + h * 40.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createItachiArenaFloorTextures(): {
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
  const rMax = size * 0.48;

  const grad = actx.createRadialGradient(cx, cy, 10, cx, cy, rMax);
  grad.addColorStop(0, '#2a080d');
  grad.addColorStop(0.45, '#170609');
  grad.addColorStop(0.86, '#0d0407');
  grad.addColorStop(1, '#050204');
  actx.fillStyle = grad;
  actx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Outer crimson chakra rings
  for (const [ratio, lw, col] of [
    [0.95, 6, '#dc2626'],
    [0.74, 3, '#991b1b'],
    [0.46, 3.5, '#ef4444'],
    [0.2, 2.5, '#f97316'],
  ] as const) {
    actx.strokeStyle = col;
    actx.lineWidth = lw;
    actx.beginPath();
    actx.arc(cx, cy, rMax * ratio, 0, Math.PI * 2);
    actx.stroke();

    ectx.strokeStyle = col;
    ectx.lineWidth = lw;
    ectx.beginPath();
    ectx.arc(cx, cy, rMax * ratio, 0, Math.PI * 2);
    ectx.stroke();
  }

  // 3-blade Mangekyou Sharingan spiral blades on arena floor
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    actx.save();
    ectx.save();
    actx.translate(cx, cy);
    ectx.translate(cx, cy);
    actx.rotate(a);
    ectx.rotate(a);

    actx.strokeStyle = 'rgba(239, 68, 68, 0.52)';
    actx.lineWidth = 4;
    ectx.strokeStyle = '#dc2626';
    ectx.lineWidth = 4;
    actx.beginPath();
    actx.moveTo(0, -rMax * 0.18);
    actx.quadraticCurveTo(rMax * 0.42, -rMax * 0.28, rMax * 0.68, rMax * 0.12);
    actx.stroke();
    ectx.beginPath();
    ectx.moveTo(0, -rMax * 0.18);
    ectx.quadraticCurveTo(rMax * 0.42, -rMax * 0.28, rMax * 0.68, rMax * 0.12);
    ectx.stroke();

    actx.restore();
    ectx.restore();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

export class ItachiArenaSystem {
  public readonly root = new THREE.Group();
  public readonly cityGroup = new THREE.Group();
  public readonly arenaGroup = new THREE.Group();

  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly skyUniforms = { uTime: { value: 0 } };

  private readonly entranceOuterRing: THREE.Mesh;
  private readonly entranceInnerRing: THREE.Mesh;
  private readonly entranceOrb: THREE.Mesh;
  private readonly exitRing: THREE.Mesh;
  private readonly exitOrb: THREE.Mesh;

  private portalUnlocked = false;
  private elapsed = 0;

  constructor(physics: CollisionWorld) {
    this.root.add(this.cityGroup);
    this.root.add(this.arenaGroup);
    this.cityGroup.visible = false;
    this.arenaGroup.visible = false;

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };

    const obsidianMat = regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x140a0e,
        roughness: 0.48,
        metalness: 0.38,
        clearcoat: 0.3,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.3,
      }),
    );
    const crimsonStoneMat = regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x5c1118,
        emissive: new THREE.Color(0x450a0a),
        emissiveIntensity: 0.58,
        roughness: 0.34,
        metalness: 0.18,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
      }),
    );
    const crimsonGlowMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 2.35,
        roughness: 0.16,
        toneMapped: false,
      }),
    );

    // =========================================================================
    // 1. INDEPENDENT SURFACE PORTAL IN KIRO CITY (unlocked after defeating Gojo)
    // =========================================================================
    this.cityGroup.position.copy(ITACHI_ENTRANCE_POS);

    const plinth = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(3.4, 3.8, 0.16, 12)),
      obsidianMat,
    );
    plinth.position.y = 0.08;
    plinth.receiveShadow = true;
    this.cityGroup.add(plinth);

    // Uchiha-style crimson Torii gate pillars
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.28, 0.34, 4.4, 10)), crimsonStoneMat);
      pillar.position.set(0, 2.2, side * 1.95);
      pillar.castShadow = true;
      const band = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10)), crimsonGlowMat);
      band.position.set(0, 3.35, side * 1.95);
      this.cityGroup.add(pillar, band);
    }

    const topBeam = new THREE.Mesh(regG(new THREE.BoxGeometry(0.75, 0.42, 5.4)), obsidianMat);
    topBeam.position.set(0, 4.35, 0);
    const subBeam = new THREE.Mesh(regG(new THREE.BoxGeometry(0.54, 0.24, 4.5)), crimsonStoneMat);
    subBeam.position.set(0, 3.72, 0);
    const crestDisc = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 18)), crimsonGlowMat);
    crestDisc.rotation.z = Math.PI / 2;
    crestDisc.position.set(0, 4.04, 0);
    this.cityGroup.add(topBeam, subBeam, crestDisc);

    this.entranceOuterRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(1.15, 1.75, 28)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.entranceOuterRing.rotation.x = -Math.PI / 2;
    this.entranceOuterRing.position.set(0, 0.18, 0);

    this.entranceInnerRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(0.55, 0.92, 24)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.entranceInnerRing.rotation.x = -Math.PI / 2;
    this.entranceInnerRing.position.set(0, 0.19, 0);

    const portalVortex = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.15, 24)),
      regM(new THREE.MeshBasicMaterial({ color: 0x0b0204 })),
    );
    portalVortex.rotation.x = -Math.PI / 2;
    portalVortex.position.set(0, 0.17, 0);

    this.entranceOrb = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.42, 1)), crimsonGlowMat);
    this.entranceOrb.position.set(0, 2.05, 0);

    const portalBeacon = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.22, 0.55, 20, 12, 1, true)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    portalBeacon.position.set(0, 11.5, 0);

    const portalLight = new THREE.PointLight(0xef4444, 2.5, 14, 1.7);
    portalLight.position.set(0, 2.5, 0);

    this.cityGroup.add(
      this.entranceOuterRing,
      this.entranceInnerRing,
      portalVortex,
      this.entranceOrb,
      portalBeacon,
      portalLight,
    );

    // =========================================================================
    // 2. ISOLATED ITACHI SUSANOO DIMENSION (y = -495, z = -2120)
    // =========================================================================
    this.arenaGroup.position.set(0, 0, 0);

    const skyMat = regM(
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: ITACHI_SKY_VERTEX,
        fragmentShader: ITACHI_SKY_FRAGMENT,
      }),
    );
    const skyDome = new THREE.Mesh(regG(new THREE.SphereGeometry(86, 40, 28)), skyMat);
    skyDome.position.copy(ITACHI_ARENA_CENTER);
    this.arenaGroup.add(skyDome);

    const { map, emissiveMap } = createItachiArenaFloorTextures();
    this.textures.push(map, emissiveMap);
    const floorMat = regM(
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.55,
        metalness: 0.25,
      }),
    );
    const floorDisk = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(ITACHI_ARENA_RADIUS + 0.5, ITACHI_ARENA_RADIUS + 1.0, 0.8, 48)),
      floorMat,
    );
    floorDisk.position.set(ITACHI_ARENA_CENTER.x, ITACHI_ARENA_FLOOR_Y - 0.4, ITACHI_ARENA_CENTER.z);
    floorDisk.receiveShadow = true;
    this.arenaGroup.add(floorDisk);

    // Arena walkable floor physics box
    physics.addBox({
      minX: ITACHI_ARENA_CENTER.x - ITACHI_ARENA_RADIUS - 2,
      maxX: ITACHI_ARENA_CENTER.x + ITACHI_ARENA_RADIUS + 2,
      minY: ITACHI_ARENA_FLOOR_Y - 2.0,
      maxY: ITACHI_ARENA_FLOOR_Y,
      minZ: ITACHI_ARENA_CENTER.z - ITACHI_ARENA_RADIUS - 2,
      maxZ: ITACHI_ARENA_CENTER.z + ITACHI_ARENA_RADIUS + 2,
      kind: 'platform',
      surface: 'stone',
    });

    // Surrounding crimson obsidian perimeter monolith pillars
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = ITACHI_ARENA_CENTER.x + Math.cos(a) * (ITACHI_ARENA_RADIUS - 1.2);
      const pz = ITACHI_ARENA_CENTER.z + Math.sin(a) * (ITACHI_ARENA_RADIUS - 1.2);
      const col = new THREE.Mesh(regG(new THREE.BoxGeometry(1.4, 8.5, 1.4)), obsidianMat);
      col.position.set(px, ITACHI_ARENA_FLOOR_Y + 4.25, pz);
      col.rotation.y = -a;
      const vein = new THREE.Mesh(regG(new THREE.BoxGeometry(1.46, 6.8, 0.16)), crimsonGlowMat);
      vein.position.copy(col.position);
      vein.rotation.y = -a;
      this.arenaGroup.add(col, vein);
    }

    // Arena Exit Threshold back to KIRO CITY
    this.exitRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(1.15, 1.65, 28)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    this.exitRing.rotation.x = -Math.PI / 2;
    this.exitRing.position.set(ITACHI_ARENA_EXIT_POS.x, ITACHI_ARENA_FLOOR_Y + 0.08, ITACHI_ARENA_EXIT_POS.z);

    this.exitOrb = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.42, 1)), crimsonGlowMat);
    this.exitOrb.position.set(ITACHI_ARENA_EXIT_POS.x, ITACHI_ARENA_FLOOR_Y + 1.55, ITACHI_ARENA_EXIT_POS.z);

    const arenaAmbient = new THREE.PointLight(0xdc2626, 2.8, 60, 1.4);
    arenaAmbient.position.set(ITACHI_ARENA_CENTER.x, ITACHI_ARENA_FLOOR_Y + 12, ITACHI_ARENA_CENTER.z);

    this.arenaGroup.add(this.exitRing, this.exitOrb, arenaAmbient);
  }

  public setUnlocked(unlocked: boolean): void {
    this.portalUnlocked = unlocked;
  }

  public isUnlocked(): boolean {
    return this.portalUnlocked;
  }

  public setZoneVisibility(inArena: boolean, onSurface: boolean): void {
    this.cityGroup.visible = onSurface && this.portalUnlocked && !inArena;
    this.arenaGroup.visible = inArena;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    this.skyUniforms.uTime.value = this.elapsed;

    if (this.cityGroup.visible) {
      this.entranceOuterRing.rotation.z = this.elapsed * 0.95;
      this.entranceInnerRing.rotation.z = -this.elapsed * 1.4;
      this.entranceOrb.rotation.y = this.elapsed * 1.8;
      this.entranceOrb.position.y = 2.05 + Math.sin(this.elapsed * 2.8) * 0.18;
    }

    if (this.arenaGroup.visible) {
      this.exitRing.rotation.z = -this.elapsed * 1.1;
      this.exitOrb.rotation.y = this.elapsed * 1.9;
      this.exitOrb.position.y = ITACHI_ARENA_FLOOR_Y + 1.55 + Math.sin(this.elapsed * 2.6) * 0.16;
    }
  }

  public clampPlayerInsideArena(pos: THREE.Vector3): void {
    const dx = pos.x - ITACHI_ARENA_CENTER.x;
    const dz = pos.z - ITACHI_ARENA_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const maxR = ITACHI_ARENA_RADIUS - 1.25;
    if (dist > maxR && dist > 0.001) {
      pos.x = ITACHI_ARENA_CENTER.x + (dx / dist) * maxR;
      pos.z = ITACHI_ARENA_CENTER.z + (dz / dist) * maxR;
    }
  }

  public getCityPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (!this.portalUnlocked) return null;
    const dist = Math.hypot(
      playerPos.x - ITACHI_ENTRANCE_POS.x,
      playerPos.z - ITACHI_ENTRANCE_POS.z,
    );
    if (dist > 4.6) return null;
    return {
      id: 'itachi-arena-enter',
      kind: 'itachi_arena_enter',
      labelAr: 'دخول بوابة إيتاتشي أوتشيها (1,000,000,000 HP)',
      sublabelAr: 'اضغط E لدخول عالم السوسانو القرمزي',
    };
  }

  public getArenaExitPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dist = Math.hypot(
      playerPos.x - ITACHI_ARENA_EXIT_POS.x,
      playerPos.z - ITACHI_ARENA_EXIT_POS.z,
    );
    if (dist > 4.2) return null;
    return {
      id: 'itachi-arena-exit',
      kind: 'itachi_arena_exit',
      labelAr: 'العودة إلى مدينة كيرو',
      sublabelAr: 'اضغط E لمغادرة ساحة إيتاتشي',
    };
  }

  public dispose(): void {
    for (const t of this.textures) t.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
