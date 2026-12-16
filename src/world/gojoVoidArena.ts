import * as THREE from 'three';

// ============================================================================
// GOJO SATORU — UNLIMITED VOID (SEPARATE 3D DOMAIN WORLD)
// Completely isolated below/beyond all existing arenas (y: -430, z: -1820)
// ============================================================================
export const GOJO_VOID_CENTER = new THREE.Vector3(0, -430, -1820);
export const GOJO_VOID_FLOOR_Y = -430;
export const GOJO_VOID_RADIUS = 18.5;
export const GOJO_VOID_BOUNDS = {
  minX: -20,
  maxX: 20,
  minZ: -1840,
  maxZ: -1800,
} as const;

export interface GojoDomainOverride {
  center: THREE.Vector3;
  floorY: number;
  radius: number;
}

const _shardDummy = new THREE.Object3D();

const GOJO_VOID_SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Infinite Void Cosmic Singularity Dome:
 * Deep obsidian-indigo void filled with radiant white-cyan quantum streams,
 * concentric Limitless event-horizon halos, and crisp cosmic starlight.
 */
const GOJO_VOID_SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  varying vec3 vDir;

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

  void main() {
    vec3 d = normalize(vDir);
    float ang = atan(d.z, d.x);
    float elev = d.y;

    // Abyssal infinite void base
    vec3 colBlack = vec3(0.008, 0.012, 0.032);
    vec3 colIndigo = vec3(0.055, 0.085, 0.28);
    vec3 colCyan = vec3(0.26, 0.78, 1.0);
    vec3 colWhite = vec3(0.95, 0.98, 1.0);

    float horizonBand = exp(-abs(elev - 0.04) * 5.2);
    float n1 = noise(vec2(ang * 2.4 + uTime * 0.14, elev * 4.0 - uTime * 0.09));
    float n2 = noise(vec2(ang * 5.6 - uTime * 0.26, elev * 8.0 + uTime * 0.12));

    vec3 col = mix(colBlack, colIndigo, horizonBand * (0.55 + n1 * 0.45));

    // Radial information streaks converging overhead (Infinite Void zenith vortex)
    float streakPhase = sin(ang * 24.0 + n1 * 3.6 - uTime * 1.45);
    float streak = pow(max(0.0, streakPhase), 5.0) * smoothstep(-0.08, 0.85, elev);
    col += mix(colCyan, colWhite, 0.45) * streak * (0.42 + uPulse * 0.65);

    // Brilliant white-cyan singularity ring near upper-north horizon
    vec3 singularityDir = normalize(vec3(0.0, 0.24, -0.97));
    float sDot = max(dot(d, singularityDir), 0.0);
    float sCore = smoothstep(0.982, 0.996, sDot);
    float sRing = exp(-abs(acos(clamp(sDot, -1.0, 1.0)) - 0.26) * 26.0);
    float sOuter = pow(sDot, 12.0) * 0.48;
    col += colBlack * 0.0 + colWhite * sCore * (1.25 + uPulse * 0.8);
    col += colCyan * sRing * (0.95 + n2 * 0.35 + uPulse * 0.65);
    col += mix(colIndigo, colCyan, 0.55) * sOuter * (0.85 + uPulse * 0.45);

    // High-density sparkling information stars
    vec2 starGrid = vec2(ang * 28.0, elev * 42.0);
    float starH = hash21(floor(starGrid));
    float starMask = step(0.978, starH) * smoothstep(-0.2, 0.25, elev);
    float twinkle = 0.55 + 0.45 * sin(uTime * 3.6 + starH * 110.0);
    col += mix(colCyan, colWhite, fract(starH * 19.7)) * starMask * twinkle * (0.85 + uPulse * 0.4);

    // Soft bright horizon glow wave on initial cast pulse
    col += mix(colCyan, colWhite, 0.5) * horizonBand * uPulse * 0.55;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createGojoVoidFloorTextures(): {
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

  // Deep reflective cosmic mirror void base
  const bg = actx.createRadialGradient(cx, cy, 8, cx, cy, rMax);
  bg.addColorStop(0, '#0b1838');
  bg.addColorStop(0.42, '#070d24');
  bg.addColorStop(0.82, '#040714');
  bg.addColorStop(1, '#02040b');
  actx.fillStyle = bg;
  actx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Subtle starlight speckles across the void mirror floor
  for (let i = 0; i < 240; i++) {
    const a = (i * 137.508) * (Math.PI / 180);
    const rr = rMax * Math.sqrt((i + 0.5) / 240) * 0.94;
    const sx = cx + Math.cos(a) * rr;
    const sy = cy + Math.sin(a) * rr;
    const rad = (i % 5 === 0) ? 2.1 : 1.1;
    actx.fillStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.5)' : 'rgba(224, 242, 254, 0.32)';
    actx.beginPath();
    actx.arc(sx, sy, rad, 0, Math.PI * 2);
    actx.fill();
    if (i % 4 === 0) {
      ectx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ectx.beginPath();
      ectx.arc(sx, sy, rad, 0, Math.PI * 2);
      ectx.fill();
    }
  }

  // Concentric Limitless white-cyan-indigo seals
  const rings = [0.22, 0.42, 0.64, 0.84, 0.955];
  rings.forEach((ratio, idx) => {
    const rr = rMax * ratio;
    actx.strokeStyle = idx === 4 ? 'rgba(224, 242, 254, 0.9)' : 'rgba(56, 189, 248, 0.42)';
    actx.lineWidth = idx === 4 ? 5 : 2.2;
    actx.beginPath();
    actx.arc(cx, cy, rr, 0, Math.PI * 2);
    actx.stroke();

    ectx.strokeStyle = idx === 4 ? '#bae6fd' : idx % 2 === 0 ? '#38bdf8' : '#6366f1';
    ectx.lineWidth = idx === 4 ? 5 : 2.2;
    ectx.beginPath();
    ectx.arc(cx, cy, rr, 0, Math.PI * 2);
    ectx.stroke();
  });

  // Radial infinite lines
  actx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
  ectx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  actx.lineWidth = 1.6;
  ectx.lineWidth = 1.8;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * rMax * 0.22;
    const y1 = cy + Math.sin(a) * rMax * 0.22;
    const x2 = cx + Math.cos(a) * rMax * 0.955;
    const y2 = cy + Math.sin(a) * rMax * 0.955;
    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x2, y2);
    actx.stroke();

    ectx.beginPath();
    ectx.moveTo(x1, y1);
    ectx.lineTo(x2, y2);
    ectx.stroke();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

interface ShardDatum {
  baseAngle: number;
  radius: number;
  baseY: number;
  speed: number;
  scale: number;
  bobOffset: number;
}

export class GojoVoidArenaSystem {
  public readonly root = new THREE.Group();

  private readonly skyMesh: THREE.Mesh;
  private readonly skyUniforms: {
    uTime: { value: number };
    uPulse: { value: number };
  };
  private readonly floorMesh: THREE.Mesh;
  private readonly floorMap: THREE.CanvasTexture;
  private readonly floorEmissiveMap: THREE.CanvasTexture;
  private readonly perimeterRing: THREE.Mesh;
  private readonly upperRingA: THREE.Mesh;
  private readonly upperRingB: THREE.Mesh;
  private readonly haloSphere: THREE.Mesh;
  private readonly shardsMesh: THREE.InstancedMesh;
  private readonly shardData: ShardDatum[] = [];
  private readonly mainPointLight: THREE.PointLight;
  private readonly rimPointLight: THREE.PointLight;
  private castPulse = 0;

  constructor() {
    this.root.name = 'GojoUnlimitedVoidDomain';
    this.root.visible = false;

    // 1. Cosmic Singularity Sky Dome
    this.skyUniforms = {
      uTime: { value: 0 },
      uPulse: { value: 0 },
    };
    const skyGeo = new THREE.SphereGeometry(84, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: GOJO_VOID_SKY_VERTEX,
      fragmentShader: GOJO_VOID_SKY_FRAGMENT,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.skyMesh.position.copy(GOJO_VOID_CENTER);
    this.skyMesh.frustumCulled = false;
    this.root.add(this.skyMesh);

    // 2. Reflective Runic Mirror Arena Floor
    const { map, emissiveMap } = createGojoVoidFloorTextures();
    this.floorMap = map;
    this.floorEmissiveMap = emissiveMap;
    const floorGeo = new THREE.CircleGeometry(GOJO_VOID_RADIUS + 0.6, 64);
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: this.floorMap,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: this.floorEmissiveMap,
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.76,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.5,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y, GOJO_VOID_CENTER.z);
    this.floorMesh.receiveShadow = true;
    this.root.add(this.floorMesh);

    // 3. Outer Glowing Limitless Perimeter Barrier Ring
    const perimGeo = new THREE.TorusGeometry(GOJO_VOID_RADIUS, 0.14, 12, 96);
    const perimMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.perimeterRing = new THREE.Mesh(perimGeo, perimMat);
    this.perimeterRing.rotation.x = Math.PI / 2;
    this.perimeterRing.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 0.12, GOJO_VOID_CENTER.z);
    this.root.add(this.perimeterRing);

    // 4. Overhead Counter-Rotating Limitless Seals
    const ringGeoA = new THREE.TorusGeometry(14.5, 0.09, 10, 84);
    const ringMatA = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.upperRingA = new THREE.Mesh(ringGeoA, ringMatA);
    this.upperRingA.rotation.x = Math.PI / 2;
    this.upperRingA.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 12.2, GOJO_VOID_CENTER.z);
    this.root.add(this.upperRingA);

    const ringGeoB = new THREE.TorusGeometry(9.6, 0.075, 10, 72);
    const ringMatB = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.upperRingB = new THREE.Mesh(ringGeoB, ringMatB);
    this.upperRingB.rotation.x = Math.PI * 0.42;
    this.upperRingB.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 14.4, GOJO_VOID_CENTER.z);
    this.root.add(this.upperRingB);

    // 5. Overhead Singularity Core Orb
    const haloGeo = new THREE.SphereGeometry(2.6, 24, 18);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.haloSphere = new THREE.Mesh(haloGeo, haloMat);
    this.haloSphere.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 18.5, GOJO_VOID_CENTER.z - 22);
    this.root.add(this.haloSphere);

    // 6. Instanced Drifting Cosmic Information Shards (96 instances)
    const shardCount = 96;
    const shardGeo = new THREE.OctahedronGeometry(0.18, 0);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.shardsMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    this.shardsMesh.frustumCulled = false;

    for (let i = 0; i < shardCount; i++) {
      this.shardData.push({
        baseAngle: (i / shardCount) * Math.PI * 2 + (i % 7) * 0.31,
        radius: 11.5 + (i % 13) * 1.15,
        baseY: GOJO_VOID_FLOOR_Y + 1.2 + (i % 11) * 1.15,
        speed: 0.14 + (i % 5) * 0.05,
        scale: 0.55 + (i % 4) * 0.32,
        bobOffset: i * 0.67,
      });
    }
    this.root.add(this.shardsMesh);

    // 7. Domain Lighting
    this.mainPointLight = new THREE.PointLight(0x7dd3fc, 2.8, 52, 1.4);
    this.mainPointLight.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 12, GOJO_VOID_CENTER.z);
    this.root.add(this.mainPointLight);

    this.rimPointLight = new THREE.PointLight(0x818cf8, 2.2, 46, 1.5);
    this.rimPointLight.position.set(GOJO_VOID_CENTER.x, GOJO_VOID_FLOOR_Y + 6.5, GOJO_VOID_CENTER.z - 10);
    this.root.add(this.rimPointLight);
  }

  public setZoneVisibility(visible: boolean): void {
    this.root.visible = visible;
  }

  public triggerCastPulse(): void {
    this.castPulse = 1.0;
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3): void {
    if (!this.root.visible) return;

    if (this.castPulse > 0) {
      this.castPulse = Math.max(0, this.castPulse - dt * 0.72);
    }

    this.skyUniforms.uTime.value = elapsed;
    this.skyUniforms.uPulse.value = this.castPulse;
    this.skyMesh.position.set(playerPos.x, GOJO_VOID_FLOOR_Y, playerPos.z);

    this.upperRingA.rotation.z = elapsed * 0.55;
    this.upperRingB.rotation.z = -elapsed * 0.78;
    this.upperRingB.rotation.y = Math.sin(elapsed * 0.4) * 0.35;

    const pulseScale = 1 + Math.sin(elapsed * 2.4) * 0.08 + this.castPulse * 0.45;
    this.haloSphere.scale.setScalar(pulseScale);
    this.mainPointLight.intensity = 2.6 + this.castPulse * 1.9 + Math.sin(elapsed * 3.1) * 0.25;

    for (let i = 0; i < this.shardData.length; i++) {
      const s = this.shardData[i];
      const ang = s.baseAngle + elapsed * s.speed;
      const y = s.baseY + Math.sin(elapsed * 1.7 + s.bobOffset) * 0.55;
      _shardDummy.position.set(
        GOJO_VOID_CENTER.x + Math.cos(ang) * s.radius,
        y,
        GOJO_VOID_CENTER.z + Math.sin(ang) * s.radius,
      );
      _shardDummy.rotation.set(elapsed * 0.8 + s.bobOffset, ang, elapsed * 0.5);
      _shardDummy.scale.setScalar(s.scale);
      _shardDummy.updateMatrix();
      this.shardsMesh.setMatrixAt(i, _shardDummy.matrix);
    }
    this.shardsMesh.instanceMatrix.needsUpdate = true;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, margin = 0.4): void {
    const dx = pos.x - GOJO_VOID_CENTER.x;
    const dz = pos.z - GOJO_VOID_CENTER.z;
    const maxR = Math.max(1.5, GOJO_VOID_RADIUS - margin);
    const dist = Math.hypot(dx, dz);
    if (dist > maxR && dist > 0.0001) {
      pos.x = GOJO_VOID_CENTER.x + (dx / dist) * maxR;
      pos.z = GOJO_VOID_CENTER.z + (dz / dist) * maxR;
    }
    if (pos.y < GOJO_VOID_FLOOR_Y) {
      pos.y = GOJO_VOID_FLOOR_Y;
    }
  }

  public dispose(): void {
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.floorMesh.geometry.dispose();
    (this.floorMesh.material as THREE.Material).dispose();
    this.floorMap.dispose();
    this.floorEmissiveMap.dispose();
    this.perimeterRing.geometry.dispose();
    (this.perimeterRing.material as THREE.Material).dispose();
    this.upperRingA.geometry.dispose();
    (this.upperRingA.material as THREE.Material).dispose();
    this.upperRingB.geometry.dispose();
    (this.upperRingB.material as THREE.Material).dispose();
    this.haloSphere.geometry.dispose();
    (this.haloSphere.material as THREE.Material).dispose();
    this.shardsMesh.geometry.dispose();
    (this.shardsMesh.material as THREE.Material).dispose();
  }
}
