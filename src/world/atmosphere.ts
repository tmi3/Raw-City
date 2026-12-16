import * as THREE from 'three';
import { TimeOfDay } from '../types/game';
import { MaterialLibrary } from './materials';

interface SkyPreset {
  zenith: THREE.Color;
  horizon: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  fogColor: THREE.Color;
  fogDensity: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  lanternEmissive: number;
  exposure: number;
}

const PRESETS: Record<TimeOfDay, SkyPreset> = {
  dawn: {
    zenith: new THREE.Color(0x3b5878),
    horizon: new THREE.Color(0xe6b58f),
    sunColor: new THREE.Color(0xffbe85),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color(0x88a8c9),
    hemiGround: new THREE.Color(0x6e5440),
    hemiIntensity: 0.72,
    fogColor: new THREE.Color(0xd9b393),
    fogDensity: 0.0020,
    sunElevationDeg: 14,
    sunAzimuthDeg: 62,
    lanternEmissive: 1.4,
    exposure: 1.05,
  },
  noon: {
    zenith: new THREE.Color(0x3a76b2),
    horizon: new THREE.Color(0xcde0ec),
    sunColor: new THREE.Color(0xfff5e4),
    sunIntensity: 2.35,
    hemiSky: new THREE.Color(0xa6cbe8),
    hemiGround: new THREE.Color(0x8a7558),
    hemiIntensity: 0.85,
    fogColor: new THREE.Color(0xcfdce5),
    fogDensity: 0.0015,
    sunElevationDeg: 62,
    sunAzimuthDeg: 135,
    lanternEmissive: 0.1,
    exposure: 1.0,
  },
  golden: {
    zenith: new THREE.Color(0x355b88),
    horizon: new THREE.Color(0xecc28e),
    sunColor: new THREE.Color(0xffcd8a),
    sunIntensity: 2.2,
    hemiSky: new THREE.Color(0x8fb2d4),
    hemiGround: new THREE.Color(0x7c5c3e),
    hemiIntensity: 0.76,
    fogColor: new THREE.Color(0xddc09a),
    fogDensity: 0.0018,
    sunElevationDeg: 22,
    sunAzimuthDeg: 225,
    lanternEmissive: 0.75,
    exposure: 1.08,
  },
  dusk: {
    zenith: new THREE.Color(0x162238),
    horizon: new THREE.Color(0x9a6458),
    sunColor: new THREE.Color(0xff8e5c),
    sunIntensity: 1.1,
    hemiSky: new THREE.Color(0x4b6285),
    hemiGround: new THREE.Color(0x382c24),
    hemiIntensity: 0.65,
    fogColor: new THREE.Color(0x6d5250),
    fogDensity: 0.0022,
    sunElevationDeg: 7,
    sunAzimuthDeg: 262,
    lanternEmissive: 2.6,
    exposure: 1.15,
  },
};

interface ClockKeyframe {
  hour: number;
  zenith: THREE.Color;
  horizon: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  fillColor: THREE.Color;
  fillIntensity: number;
  fogColor: THREE.Color;
  fogDensity: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  lanternEmissive: number;
  exposure: number;
  starIntensity: number;
  moonIntensity: number;
}

const CLOCK_KEYFRAMES: readonly ClockKeyframe[] = [
  {
    hour: 0.0,
    zenith: new THREE.Color(0x040814),
    horizon: new THREE.Color(0x101c36),
    sunColor: new THREE.Color(0x9fc2ff),
    sunIntensity: 0.56,
    hemiSky: new THREE.Color(0x2d446e),
    hemiGround: new THREE.Color(0x151822),
    hemiIntensity: 0.48,
    fillColor: new THREE.Color(0x6d89b8),
    fillIntensity: 0.28,
    fogColor: new THREE.Color(0x0e182c),
    fogDensity: 0.0022,
    sunElevationDeg: 44,
    sunAzimuthDeg: 210,
    lanternEmissive: 4.4,
    exposure: 1.12,
    starIntensity: 1.0,
    moonIntensity: 1.0,
  },
  {
    hour: 5.0,
    zenith: new THREE.Color(0x091124),
    horizon: new THREE.Color(0x222c4a),
    sunColor: new THREE.Color(0xb6c8f5),
    sunIntensity: 0.62,
    hemiSky: new THREE.Color(0x3a4f78),
    hemiGround: new THREE.Color(0x1f1d28),
    hemiIntensity: 0.52,
    fillColor: new THREE.Color(0x889bc7),
    fillIntensity: 0.3,
    fogColor: new THREE.Color(0x202840),
    fogDensity: 0.0022,
    sunElevationDeg: 20,
    sunAzimuthDeg: 252,
    lanternEmissive: 3.6,
    exposure: 1.12,
    starIntensity: 0.72,
    moonIntensity: 0.85,
  },
  {
    hour: 6.0,
    zenith: new THREE.Color(0x365278),
    horizon: new THREE.Color(0xe5a983),
    sunColor: new THREE.Color(0xffb878),
    sunIntensity: 1.55,
    hemiSky: new THREE.Color(0x85a4c7),
    hemiGround: new THREE.Color(0x6a503e),
    hemiIntensity: 0.7,
    fillColor: new THREE.Color(0x9ab8d9),
    fillIntensity: 0.34,
    fogColor: new THREE.Color(0xd7ae8d),
    fogDensity: 0.002,
    sunElevationDeg: 11,
    sunAzimuthDeg: 68,
    lanternEmissive: 1.45,
    exposure: 1.06,
    starIntensity: 0.08,
    moonIntensity: 0.12,
  },
  {
    hour: 8.5,
    zenith: new THREE.Color(0x3c79b5),
    horizon: new THREE.Color(0xcfe2ee),
    sunColor: new THREE.Color(0xfff1db),
    sunIntensity: 2.15,
    hemiSky: new THREE.Color(0xa2c8e6),
    hemiGround: new THREE.Color(0x857056),
    hemiIntensity: 0.82,
    fillColor: new THREE.Color(0x9ab8d9),
    fillIntensity: 0.35,
    fogColor: new THREE.Color(0xcfdce5),
    fogDensity: 0.0016,
    sunElevationDeg: 38,
    sunAzimuthDeg: 95,
    lanternEmissive: 0.18,
    exposure: 1.01,
    starIntensity: 0.0,
    moonIntensity: 0.0,
  },
  {
    hour: 13.0,
    zenith: new THREE.Color(0x3672af),
    horizon: new THREE.Color(0xd2e3ee),
    sunColor: new THREE.Color(0xfff6e8),
    sunIntensity: 2.4,
    hemiSky: new THREE.Color(0xaad0ed),
    hemiGround: new THREE.Color(0x8c7759),
    hemiIntensity: 0.86,
    fillColor: new THREE.Color(0x9ab8d9),
    fillIntensity: 0.36,
    fogColor: new THREE.Color(0xd2e0e8),
    fogDensity: 0.00145,
    sunElevationDeg: 66,
    sunAzimuthDeg: 145,
    lanternEmissive: 0.08,
    exposure: 1.0,
    starIntensity: 0.0,
    moonIntensity: 0.0,
  },
  {
    hour: 17.2,
    zenith: new THREE.Color(0x345c8a),
    horizon: new THREE.Color(0xedc28c),
    sunColor: new THREE.Color(0xffcb84),
    sunIntensity: 2.15,
    hemiSky: new THREE.Color(0x90b3d4),
    hemiGround: new THREE.Color(0x7c5b3e),
    hemiIntensity: 0.76,
    fillColor: new THREE.Color(0x9ab8d9),
    fillIntensity: 0.35,
    fogColor: new THREE.Color(0xdec099),
    fogDensity: 0.00175,
    sunElevationDeg: 24,
    sunAzimuthDeg: 224,
    lanternEmissive: 0.85,
    exposure: 1.07,
    starIntensity: 0.0,
    moonIntensity: 0.0,
  },
  {
    hour: 19.2,
    zenith: new THREE.Color(0x1b2747),
    horizon: new THREE.Color(0xc26c56),
    sunColor: new THREE.Color(0xff844e),
    sunIntensity: 1.15,
    hemiSky: new THREE.Color(0x566a8f),
    hemiGround: new THREE.Color(0x3f2e25),
    hemiIntensity: 0.65,
    fillColor: new THREE.Color(0x968cb8),
    fillIntensity: 0.32,
    fogColor: new THREE.Color(0x7d5753),
    fogDensity: 0.0021,
    sunElevationDeg: 7,
    sunAzimuthDeg: 258,
    lanternEmissive: 2.8,
    exposure: 1.12,
    starIntensity: 0.35,
    moonIntensity: 0.32,
  },
  {
    hour: 20.0,
    zenith: new THREE.Color(0x060b1a),
    horizon: new THREE.Color(0x14203c),
    sunColor: new THREE.Color(0x9fc2ff),
    sunIntensity: 0.6,
    hemiSky: new THREE.Color(0x324a75),
    hemiGround: new THREE.Color(0x181b26),
    hemiIntensity: 0.5,
    fillColor: new THREE.Color(0x748fc0),
    fillIntensity: 0.3,
    fogColor: new THREE.Color(0x111c32),
    fogDensity: 0.0022,
    sunElevationDeg: 26,
    sunAzimuthDeg: 140,
    lanternEmissive: 4.3,
    exposure: 1.12,
    starIntensity: 0.94,
    moonIntensity: 0.95,
  },
  {
    hour: 24.0,
    zenith: new THREE.Color(0x040814),
    horizon: new THREE.Color(0x101c36),
    sunColor: new THREE.Color(0x9fc2ff),
    sunIntensity: 0.56,
    hemiSky: new THREE.Color(0x2d446e),
    hemiGround: new THREE.Color(0x151822),
    hemiIntensity: 0.48,
    fillColor: new THREE.Color(0x6d89b8),
    fillIntensity: 0.28,
    fogColor: new THREE.Color(0x0e182c),
    fogDensity: 0.0022,
    sunElevationDeg: 44,
    sunAzimuthDeg: 210,
    lanternEmissive: 4.4,
    exposure: 1.12,
    starIntensity: 1.0,
    moonIntensity: 1.0,
  },
];

export class AtmosphereSystem {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly fillLight: THREE.DirectionalLight;
  private readonly skyDome: THREE.Mesh;
  private readonly abyssSkyDome: THREE.Mesh;
  private readonly abyssUniforms: {
    uTime: { value: number };
  };
  private readonly skyUniforms: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uMoonDir: { value: THREE.Vector3 };
    uStarIntensity: { value: number };
    uMoonIntensity: { value: number };
    uTime: { value: number };
    uCloudDetail: { value: number };
  };
  private envDayTex: THREE.Texture | null = null;
  private envNightTex: THREE.Texture | null = null;
  private readonly dustPoints: THREE.Points;
  private readonly sunDirection = new THREE.Vector3(0.5, 0.5, 0.5).normalize();
  private readonly moonDirection = new THREE.Vector3(-0.35, 0.55, -0.75).normalize();
  private readonly bgColor = new THREE.Color(0xddc09a);
  private readonly _tmpNightCol = new THREE.Color();
  private readonly shadowDistance = 58;
  private currentShadowCoverage = 58;
  private currentShadowSize: number;

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    this.currentShadowSize = isSoftwareGl ? 1024 : 2048;
    // 1. Procedural Atmospheric Sky Dome (Continuous Day + Drifting Volumetric Clouds + Starlit Moonlit Night)
    this.skyUniforms = {
      uZenith: { value: new THREE.Color(0x355b88) },
      uHorizon: { value: new THREE.Color(0xecc28e) },
      uSunDir: { value: this.sunDirection.clone() },
      uSunColor: { value: new THREE.Color(0xffcd8a) },
      uMoonDir: { value: this.moonDirection.clone() },
      uStarIntensity: { value: 0 },
      uMoonIntensity: { value: 0 },
      uTime: { value: 0 },
      uCloudDetail: { value: isSoftwareGl ? 0 : 2 },
    };

    const skyGeo = new THREE.SphereGeometry(520, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uMoonDir;
        uniform float uStarIntensity;
        uniform float uMoonIntensity;
        uniform float uTime;
        uniform float uCloudDetail;

        float starHash(vec3 p) {
          p = fract(p * vec3(443.8975, 397.2973, 491.1871));
          p += dot(p, p.yxz + 19.19);
          return fract((p.x + p.y) * p.z);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float cloudFbm(vec2 p, float detail) {
          float v = 0.54 * noise2D(p);
          p = p * 2.06 + vec2(11.3, 5.7);
          v += 0.28 * noise2D(p);
          if (detail > 1.5) {
            p = p * 2.12 + vec2(3.1, 17.9);
            v += 0.13 * noise2D(p);
            p = p * 2.08 + vec2(9.4, 2.3);
            v += 0.06 * noise2D(p);
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float skyCurve = pow(h, 0.50);
          vec3 col = mix(uHorizon, uZenith, skyCurve);

          // Rayleigh + Mie atmospheric scatter & crisp sun disc
          float sunVisibility = 1.0 - smoothstep(0.35, 0.85, uMoonIntensity);
          vec3 sDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sDir), 0.0);
          float horizonHaze = pow(1.0 - h, 4.2);
          col += uSunColor * (pow(sunDot, 3.0) * 0.14 * horizonHaze + pow(sunDot, 12.0) * 0.30) * sunVisibility;
          col += uSunColor * pow(sunDot, 110.0) * 0.65 * sunVisibility;
          col += uSunColor * smoothstep(0.9984, 0.9995, sunDot) * 1.65 * sunVisibility;

          // Starlit Night Sky & Textured Moon Disc (fade in smoothly during twilight & night)
          if (uStarIntensity > 0.01 && dir.y > 0.02) {
            vec3 starCell = floor(dir * 220.0);
            float h1 = starHash(starCell);
            if (h1 > 0.9915) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 2.1 + h1 * 180.0);
              float fadeHoriz = smoothstep(0.03, 0.26, dir.y);
              float brightness = (h1 - 0.9915) / 0.0085;
              col += vec3(0.88, 0.93, 1.0) * brightness * twinkle * fadeHoriz * uStarIntensity * 1.25;
            }
          }
          if (uMoonIntensity > 0.01) {
            vec3 mDir = normalize(uMoonDir);
            float mDot = max(dot(dir, mDir), 0.0);
            float moonHalo = pow(mDot, 22.0) * 0.28 + pow(mDot, 6.0) * 0.07;
            float moonDisc = smoothstep(0.9984, 0.9991, mDot);
            float mare = noise2D(dir.xz * 82.0 + dir.xy * 40.0);
            vec3 moonSurf = mix(vec3(0.76, 0.82, 0.92), vec3(0.98, 0.99, 1.0), smoothstep(0.32, 0.72, mare));
            col += vec3(0.55, 0.72, 1.0) * moonHalo * uMoonIntensity;
            col += moonSurf * moonDisc * 1.38 * uMoonIntensity;
          }

          // Volumetric-look layered drifting clouds projected onto upper sky plane
          if (uCloudDetail > 0.5 && dir.y > 0.035) {
            vec2 cloudUv = dir.xz / (dir.y + 0.16);
            vec2 drift = vec2(uTime * 0.014, uTime * 0.007);
            float f1 = cloudFbm(cloudUv * 0.65 + drift, uCloudDetail);
            float f2 = cloudFbm(cloudUv * 0.65 + drift + normalize(sDir.xz + vec2(0.001)) * 0.14, 1.0);
            float density = smoothstep(0.50, 0.78, f1);
            float selfShade = clamp(0.55 + (f1 - f2) * 2.4, 0.22, 1.0);
            float horizFade = smoothstep(0.035, 0.22, dir.y) * smoothstep(0.98, 0.42, dir.y * 0.65);
            float alpha = density * horizFade * (0.58 - 0.24 * uMoonIntensity);

            vec3 cloudBase = mix(uHorizon * 0.78 + vec3(0.18), vec3(0.96, 0.95, 0.93), 0.52);
            vec3 cloudShadow = mix(uZenith * 0.72, uHorizon * 0.58, 0.5);
            vec3 dayCloud = mix(cloudShadow, cloudBase, selfShade) + uSunColor * pow(sunDot, 8.0) * 0.42 * sunVisibility;
            vec3 nightCloud = mix(vec3(0.07, 0.10, 0.18), vec3(0.24, 0.30, 0.44), selfShade);
            vec3 finalCloud = mix(dayCloud, nightCloud, smoothstep(0.2, 0.85, uMoonIntensity));
            col = mix(col, finalCloud, clamp(alpha, 0.0, 0.72));
          }

          // Ground bounce below horizon
          if (dir.y < 0.0) {
            col = mix(uHorizon, uHorizon * 0.52, clamp(-dir.y * 4.0, 0.0, 1.0));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    scene.add(this.skyDome);

    // 1b. Second Boss World Abyssal Blood-Moon & Storm Sky Dome (hidden unless in Second Boss World)
    this.abyssUniforms = {
      uTime: { value: 0 },
    };
    const abyssGeo = new THREE.SphereGeometry(480, 28, 18);
    const abyssMat = new THREE.ShaderMaterial({
      uniforms: this.abyssUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 deepVoid = vec3(0.032, 0.012, 0.062);
          vec3 purpleStorm = vec3(0.18, 0.045, 0.28);
          vec3 crimsonHaze = vec3(0.34, 0.035, 0.095);

          float clouds = sin(d.x * 7.0 + uTime * 0.14) * cos(d.z * 6.0 - uTime * 0.11)
                       + 0.45 * sin(d.x * 15.0 - uTime * 0.22) * sin(d.z * 13.0 + uTime * 0.17);
          vec3 col = mix(purpleStorm, deepVoid, pow(h, 0.65));
          col = mix(col, crimsonHaze, clamp(0.45 - h + clouds * 0.11, 0.0, 0.58));

          // Blood Moon hanging low behind the northern abyss horizon (-Z)
          vec3 moonDir = normalize(vec3(0.05, 0.28, -0.95));
          float md = max(dot(d, moonDir), 0.0);
          float moonDisc = smoothstep(0.986, 0.990, md);
          float moonHalo = pow(md, 14.0) * 0.55 + pow(md, 5.0) * 0.14;
          col += vec3(0.96, 0.18, 0.24) * moonDisc * 1.18;
          col += vec3(0.65, 0.08, 0.22) * moonHalo;

          if (d.y < 0.0) {
            col = mix(purpleStorm * 0.5, deepVoid * 0.5, clamp(-d.y * 3.0, 0.0, 1.0));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.abyssSkyDome = new THREE.Mesh(abyssGeo, abyssMat);
    this.abyssSkyDome.frustumCulled = false;
    this.abyssSkyDome.visible = false;
    scene.add(this.abyssSkyDome);

    // 2. Three-Point Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x8fb2d4, 0x7c5c3e, 0.76);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcd8a, 2.2);
    this.sunLight.castShadow = !isSoftwareGl;
    this.sunLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.radius = isSoftwareGl ? 1.0 : 2.2;
    const d = this.shadowDistance;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Cool opposite bounce fill (no shadow cast)
    this.fillLight = new THREE.DirectionalLight(0x9ab8d9, 0.35);
    this.fillLight.position.set(-40, 25, -40);
    scene.add(this.fillLight);

    // 3. Horizon-matched Exponential Fog (subtle so distant gates & monsters stay clearly visible)
    scene.fog = new THREE.FogExp2(0xddc09a, 0.0018);

    // 4. Floating sunlit atmospheric dust motes
    const moteCount = 320;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = 0.6 + Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffe4bc,
      size: 0.09,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(moteGeo, moteMat);
    this.dustPoints.frustumCulled = false;
    scene.add(this.dustPoints);
  }

  private continuousStateActive = false;
  private lastContinuousHour = NaN;
  private lastContinuousShadows = false;
  private lastContinuousSwGl = false;
  private readonly _rgAccent = new THREE.Color();
  private readonly _rgVoidFog = new THREE.Color();
  private readonly _rgWhite = new THREE.Color(0xffffff);
  private readonly _rgHemiTint = new THREE.Color(0x2d2645);

  public applyContinuousDayNight(
    clockHour: number,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
    elapsedSec = 0,
  ): void {
    const h = ((clockHour % 24) + 24) % 24;
    if (
      this.continuousStateActive &&
      Math.abs(h - this.lastContinuousHour) < 0.002 &&
      shadowsEnabled === this.lastContinuousShadows &&
      isSoftwareGl === this.lastContinuousSwGl
    ) {
      this.skyUniforms.uTime.value = elapsedSec;
      return;
    }
    this.continuousStateActive = true;
    this.lastContinuousHour = h;
    this.lastContinuousShadows = shadowsEnabled;
    this.lastContinuousSwGl = isSoftwareGl;
    let k0 = CLOCK_KEYFRAMES[0];
    let k1 = CLOCK_KEYFRAMES[CLOCK_KEYFRAMES.length - 1];
    for (let i = 0; i < CLOCK_KEYFRAMES.length - 1; i++) {
      if (h >= CLOCK_KEYFRAMES[i].hour && h <= CLOCK_KEYFRAMES[i + 1].hour) {
        k0 = CLOCK_KEYFRAMES[i];
        k1 = CLOCK_KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(1e-4, k1.hour - k0.hour);
    const rawT = THREE.MathUtils.clamp((h - k0.hour) / span, 0, 1);
    // Smoothstep ease so transitions across dawn/dusk/night are silky and organic
    const t = rawT * rawT * (3 - 2 * rawT);

    const elevDeg = THREE.MathUtils.lerp(k0.sunElevationDeg, k1.sunElevationDeg, t);
    const azimDeg = THREE.MathUtils.lerp(k0.sunAzimuthDeg, k1.sunAzimuthDeg, t);
    const elev = THREE.MathUtils.degToRad(elevDeg);
    const azim = THREE.MathUtils.degToRad(azimDeg);

    this.sunDirection.set(
      Math.cos(elev) * Math.cos(azim),
      Math.sin(elev),
      Math.cos(elev) * Math.sin(azim),
    ).normalize();

    // Moon sweeps gently across the night sky from East (20:00) to West (06:00)
    const nightProgress = h >= 20 ? (h - 20) / 10 : (h + 4) / 10;
    const moonElev = THREE.MathUtils.degToRad(18 + Math.sin(THREE.MathUtils.clamp(nightProgress, 0, 1) * Math.PI) * 42);
    const moonAzim = THREE.MathUtils.degToRad(85 + THREE.MathUtils.clamp(nightProgress, 0, 1) * 165);
    this.moonDirection.set(
      Math.cos(moonElev) * Math.cos(moonAzim),
      Math.sin(moonElev),
      Math.cos(moonElev) * Math.sin(moonAzim),
    ).normalize();

    this.skyDome.visible = true;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = true;

    this.skyUniforms.uZenith.value.copy(k0.zenith).lerp(k1.zenith, t);
    this.skyUniforms.uHorizon.value.copy(k0.horizon).lerp(k1.horizon, t);
    this.skyUniforms.uSunDir.value.copy(this.sunDirection);
    this.skyUniforms.uSunColor.value.copy(k0.sunColor).lerp(k1.sunColor, t);
    this.skyUniforms.uMoonDir.value.copy(this.moonDirection);
    this.skyUniforms.uStarIntensity.value = THREE.MathUtils.lerp(k0.starIntensity, k1.starIntensity, t);
    this.skyUniforms.uMoonIntensity.value = THREE.MathUtils.lerp(k0.moonIntensity, k1.moonIntensity, t);
    this.skyUniforms.uTime.value = elapsedSec;

    this.sunLight.color.copy(k0.sunColor).lerp(k1.sunColor, t);
    this.sunLight.intensity = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, t);
    this.sunLight.castShadow = shadowsEnabled && !isSoftwareGl;

    this.hemiLight.color.copy(k0.hemiSky).lerp(k1.hemiSky, t);
    this.hemiLight.groundColor.copy(k0.hemiGround).lerp(k1.hemiGround, t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, t);

    this.fillLight.color.copy(k0.fillColor).lerp(k1.fillColor, t);
    this.fillLight.intensity = THREE.MathUtils.lerp(k0.fillIntensity, k1.fillIntensity, t);

    this.bgColor.copy(k0.fogColor).lerp(k1.fogColor, t);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.bgColor);
      scene.fog.density = THREE.MathUtils.lerp(k0.fogDensity, k1.fogDensity, t);
    }
    scene.background = this.bgColor;

    renderer.toneMappingExposure = THREE.MathUtils.lerp(k0.exposure, k1.exposure, t);
    materials.lanternGlow.emissiveIntensity = THREE.MathUtils.lerp(k0.lanternEmissive, k1.lanternEmissive, t);

    const moonFactor = this.skyUniforms.uMoonIntensity.value;
    if (this.envDayTex && this.envNightTex) {
      const targetEnv = moonFactor > 0.45 ? this.envNightTex : this.envDayTex;
      if (scene.environment !== targetEnv) {
        scene.environment = targetEnv;
      }
      scene.environmentIntensity = moonFactor > 0.45 ? 0.78 : THREE.MathUtils.lerp(1.05, 0.82, moonFactor);
    }
  }

  public applyTimeOfDay(
    tod: TimeOfDay,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
  ): void {
    this.continuousStateActive = false;
    const p = PRESETS[tod];
    const elev = THREE.MathUtils.degToRad(p.sunElevationDeg);
    const azim = THREE.MathUtils.degToRad(p.sunAzimuthDeg);

    this.sunDirection.set(
      Math.cos(elev) * Math.cos(azim),
      Math.sin(elev),
      Math.cos(elev) * Math.sin(azim),
    ).normalize();

    this.skyDome.visible = true;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = true;
    this.fillLight.color.setHex(0x9ab8d9);
    this.fillLight.intensity = 0.35;

    this.skyUniforms.uZenith.value.copy(p.zenith);
    this.skyUniforms.uHorizon.value.copy(p.horizon);
    this.skyUniforms.uSunDir.value.copy(this.sunDirection);
    this.skyUniforms.uSunColor.value.copy(p.sunColor);
    this.skyUniforms.uStarIntensity.value = 0;
    this.skyUniforms.uMoonIntensity.value = 0;

    this.sunLight.color.copy(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.castShadow = shadowsEnabled && !isSoftwareGl;

    this.hemiLight.color.copy(p.hemiSky);
    this.hemiLight.groundColor.copy(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(p.fogColor);
      scene.fog.density = p.fogDensity;
    }
    this.bgColor.copy(p.fogColor);
    scene.background = this.bgColor;

    renderer.toneMappingExposure = p.exposure;
    materials.lanternGlow.emissiveIntensity = p.lanternEmissive;
    if (this.envDayTex && scene.environment !== this.envDayTex) {
      scene.environment = this.envDayTex;
    }
    scene.environmentIntensity = tod === 'dusk' ? 0.88 : 1.05;
  }

  public applyCinematicNightLighting(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
    abyssTint = 0,
  ): void {
    this.continuousStateActive = false;
    const t = THREE.MathUtils.clamp(abyssTint, 0, 1);
    const elev = THREE.MathUtils.degToRad(26);
    const azim = THREE.MathUtils.degToRad(218);

    this.sunDirection.set(
      Math.cos(elev) * Math.cos(azim),
      Math.sin(elev),
      Math.cos(elev) * Math.sin(azim),
    ).normalize();

    this.skyDome.visible = true;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = true;

    this.skyUniforms.uZenith.value.setHex(0x050916).lerp(this._tmpNightCol.setHex(0x130624), t * 0.65);
    this.skyUniforms.uHorizon.value.setHex(0x142240).lerp(this._tmpNightCol.setHex(0x3a0f2c), t * 0.72);
    this.skyUniforms.uSunDir.value.copy(this.sunDirection);
    this.skyUniforms.uSunColor.value.setHex(0x9ec4ff).lerp(this._tmpNightCol.setHex(0xff5277), t * 0.55);
    this.skyUniforms.uStarIntensity.value = 0.85;
    this.skyUniforms.uMoonIntensity.value = 0.9;

    this.sunLight.color.setHex(0x8bb6ff).lerp(this._tmpNightCol.setHex(0xd96bff), t * 0.45);
    this.sunLight.intensity = 0.78;
    this.sunLight.castShadow = shadowsEnabled && !isSoftwareGl;

    this.hemiLight.color.setHex(0x344c7a).lerp(this._tmpNightCol.setHex(0x4a1d6e), t * 0.55);
    this.hemiLight.groundColor.setHex(0x16131c);
    this.hemiLight.intensity = 0.66;

    this.fillLight.color.setHex(0xffb46b).lerp(this._tmpNightCol.setHex(0xd92652), t * 0.65);
    this.fillLight.intensity = 0.38;

    this.bgColor.setHex(0x0b1224).lerp(this._tmpNightCol.setHex(0x170822), t * 0.68);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.bgColor);
      scene.fog.density = 0.0021;
    }
    scene.background = this.bgColor;

    renderer.toneMappingExposure = 1.16;
    materials.lanternGlow.emissiveIntensity = 4.1;
    if (this.envNightTex && scene.environment !== this.envNightTex) {
      scene.environment = this.envNightTex;
    }
    scene.environmentIntensity = 0.82;
  }

  public setEnvironmentTextures(dayTex: THREE.Texture, nightTex: THREE.Texture): void {
    this.envDayTex = dayTex;
    this.envNightTex = nightTex;
  }

  public setCloudDetail(detail: number): void {
    this.skyUniforms.uCloudDetail.value = detail;
  }

  public setShadowQuality(mapSize: number, isSoftwareGl: boolean): void {
    const target = isSoftwareGl ? 512 : Math.max(512, Math.round(mapSize));
    if (this.currentShadowSize === target) return;
    this.currentShadowSize = target;
    this.sunLight.shadow.mapSize.set(target, target);
    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this.sunLight.shadow.needsUpdate = true;
  }

  public setShadowCoverage(distance: number): void {
    const target = THREE.MathUtils.clamp(Math.round(distance), 28, 68);
    if (Math.abs(this.currentShadowCoverage - target) < 0.5) return;
    this.currentShadowCoverage = target;
    this.sunLight.shadow.camera.left = -target;
    this.sunLight.shadow.camera.right = target;
    this.sunLight.shadow.camera.top = target;
    this.sunLight.shadow.camera.bottom = -target;
    this.sunLight.shadow.camera.updateProjectionMatrix();
    this.sunLight.shadow.needsUpdate = true;
  }

  public setParticleScale(scale: number): void {
    const clamped = THREE.MathUtils.clamp(scale, 0.2, 1.0);
    this.dustPoints.geometry.setDrawRange(0, Math.max(24, Math.round(320 * clamped)));
  }

  public setUndergroundArenaMode(
    enabled: boolean,
    tod: TimeOfDay,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
  ): void {
    if (!enabled) {
      this.skyDome.visible = true;
      this.abyssSkyDome.visible = false;
      this.dustPoints.visible = true;
      this.fillLight.color.setHex(0x9ab8d9);
      this.fillLight.intensity = 0.35;
      this.applyTimeOfDay(tod, scene, renderer, materials, shadowsEnabled, isSoftwareGl);
      return;
    }

    this.continuousStateActive = false;
    this.skyDome.visible = false;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = false;
    this.sunLight.intensity = 0.12;
    this.sunLight.castShadow = false;
    this.hemiLight.color.setHex(0x284163);
    this.hemiLight.groundColor.setHex(0x0c1018);
    this.hemiLight.intensity = 0.55;
    this.fillLight.color.setHex(0x9ab8d9);
    this.fillLight.intensity = 0.28;
    this.bgColor.setHex(0x070b14);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.bgColor);
      scene.fog.density = 0.011;
    }
    scene.background = this.bgColor;
    renderer.toneMappingExposure = 1.18;
    if (this.envNightTex && scene.environment !== this.envNightTex) {
      scene.environment = this.envNightTex;
    }
    scene.environmentIntensity = 0.68;
  }

  public setSecondBossWorldMode(
    enabled: boolean,
    tod: TimeOfDay,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
  ): void {
    if (!enabled) {
      this.skyDome.visible = true;
      this.abyssSkyDome.visible = false;
      this.dustPoints.visible = true;
      this.fillLight.color.setHex(0x9ab8d9);
      this.fillLight.intensity = 0.35;
      this.applyTimeOfDay(tod, scene, renderer, materials, shadowsEnabled, isSoftwareGl);
      return;
    }

    this.continuousStateActive = false;
    this.skyDome.visible = false;
    this.abyssSkyDome.visible = true;
    this.dustPoints.visible = false;

    this.sunLight.color.setHex(0xb938ff);
    this.sunLight.intensity = 0.72;
    this.sunLight.castShadow = false;

    this.hemiLight.color.setHex(0x521b7a);
    this.hemiLight.groundColor.setHex(0x220814);
    this.hemiLight.intensity = 0.68;

    this.fillLight.color.setHex(0xc81d48);
    this.fillLight.intensity = 0.48;

    this.bgColor.setHex(0x0d0416);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(0x160722);
      scene.fog.density = 0.021;
    }
    scene.background = this.bgColor;
    renderer.toneMappingExposure = 1.24;
    if (this.envNightTex && scene.environment !== this.envNightTex) {
      scene.environment = this.envNightTex;
    }
    scene.environmentIntensity = 0.76;
  }

  public setRandomGateWorldMode(
    enabled: boolean,
    accentColorHex: number,
    tod: TimeOfDay,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
  ): void {
    if (!enabled) {
      this.skyDome.visible = true;
      this.abyssSkyDome.visible = false;
      this.dustPoints.visible = true;
      this.fillLight.color.setHex(0x9ab8d9);
      this.fillLight.intensity = 0.35;
      this.applyTimeOfDay(tod, scene, renderer, materials, shadowsEnabled, isSoftwareGl);
      return;
    }

    this.continuousStateActive = false;
    this.skyDome.visible = false;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = false;

    const accent = this._rgAccent.setHex(accentColorHex);
    const voidFog = this._rgVoidFog.setHex(0x07050f).lerp(accent, 0.14);

    this.sunLight.color.copy(accent).lerp(this._rgWhite, 0.35);
    this.sunLight.intensity = 0.65;
    this.sunLight.castShadow = false;

    this.hemiLight.color.copy(accent).lerp(this._rgHemiTint, 0.55);
    this.hemiLight.groundColor.setHex(0x090711);
    this.hemiLight.intensity = 0.72;

    this.fillLight.color.copy(accent);
    this.fillLight.intensity = 0.45;

    this.bgColor.copy(voidFog);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(voidFog);
      scene.fog.density = 0.017;
    }
    scene.background = this.bgColor;
    renderer.toneMappingExposure = 1.2;
    if (this.envNightTex && scene.environment !== this.envNightTex) {
      scene.environment = this.envNightTex;
    }
    scene.environmentIntensity = 0.72;
  }

  public setGojoVoidDomainMode(
    enabled: boolean,
    tod: TimeOfDay,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    materials: MaterialLibrary,
    shadowsEnabled: boolean,
    isSoftwareGl: boolean,
  ): void {
    if (!enabled) {
      this.skyDome.visible = true;
      this.abyssSkyDome.visible = false;
      this.dustPoints.visible = true;
      this.fillLight.color.setHex(0x9ab8d9);
      this.fillLight.intensity = 0.35;
      this.applyTimeOfDay(tod, scene, renderer, materials, shadowsEnabled, isSoftwareGl);
      return;
    }

    this.continuousStateActive = false;
    this.skyDome.visible = false;
    this.abyssSkyDome.visible = false;
    this.dustPoints.visible = false;

    this.sunLight.color.setHex(0xbae6fd);
    this.sunLight.intensity = 1.05;
    this.sunLight.castShadow = false;

    this.hemiLight.color.setHex(0x38bdf8);
    this.hemiLight.groundColor.setHex(0x060b1c);
    this.hemiLight.intensity = 0.92;

    this.fillLight.color.setHex(0x818cf8);
    this.fillLight.intensity = 0.56;

    this.bgColor.setHex(0x030612);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(0x04091a);
      scene.fog.density = 0.008;
    }
    scene.background = this.bgColor;
    renderer.toneMappingExposure = 1.22;
    if (this.envNightTex && scene.environment !== this.envNightTex) {
      scene.environment = this.envNightTex;
    }
    scene.environmentIntensity = 0.85;
  }

  public update(playerPos: THREE.Vector3, elapsed: number): void {
    // Keep sky domes centered on camera/player
    this.skyDome.position.set(playerPos.x, 0, playerPos.z);
    this.skyUniforms.uTime.value = elapsed;
    if (this.abyssSkyDome.visible) {
      this.abyssSkyDome.position.set(playerPos.x, playerPos.y, playerPos.z);
      this.abyssUniforms.uTime.value = elapsed;
    }

    // Follow player with directional shadow frustum (snapped to texel grid to avoid shadow shimmer)
    const snap = 1.0;
    const tx = Math.round(playerPos.x / snap) * snap;
    const tz = Math.round(playerPos.z / snap) * snap;
    this.sunLight.target.position.set(tx, 0, tz);
    this.sunLight.position.set(
      tx + this.sunDirection.x * 110,
      this.sunDirection.y * 110,
      tz + this.sunDirection.z * 110,
    );

    // Gently drift atmospheric dust motes around player
    this.dustPoints.position.set(
      playerPos.x + Math.sin(elapsed * 0.12) * 2.5,
      Math.sin(elapsed * 0.25) * 0.4,
      playerPos.z + Math.cos(elapsed * 0.1) * 2.5,
    );
  }

  public dispose(): void {
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.abyssSkyDome.geometry.dispose();
    (this.abyssSkyDome.material as THREE.Material).dispose();
    this.dustPoints.geometry.dispose();
    (this.dustPoints.material as THREE.Material).dispose();
  }
}
