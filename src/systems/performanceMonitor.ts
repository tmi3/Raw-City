import * as THREE from 'three';
import { GraphicsQuality } from '../types/game';

export interface PerfTelemetrySnapshot {
  fps: number;
  avgFps: number;
  minFps: number;
  frameTimeMs: number;
  p95FrameTimeMs: number;
  stutterCount: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeQuality: GraphicsQuality;
  adaptiveEnabled: boolean;
  adaptiveTier: number;
  effectiveDpr: number;
  shadowCadence: number;
  particleScale: number;
  isMobileDevice: boolean;
  isSoftwareGl: boolean;
}

export interface QualityProfileConfig {
  maxDpr: number;
  shadowMapSize: number;
  shadowCadence: number;
  shadowCoverage: number;
  cullDistanceScale: number;
  anisoCap: number;
  particleScale: number;
  lightDistanceScale: number;
  lowPowerLights: boolean;
  glassClearcoat: number;
  normalMapScale: number;
  cloudDetail: number;
}

export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const touchCap = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 1024;
  return coarse || touchCap;
}

export function resolveQualityProfile(
  preset: GraphicsQuality,
  adaptiveTier: number,
  isMobile: boolean,
  isSoftwareGl: boolean,
): QualityProfileConfig {
  if (isSoftwareGl) {
    return {
      maxDpr: 1,
      shadowMapSize: 512,
      shadowCadence: 0,
      shadowCoverage: 32,
      cullDistanceScale: 0.62,
      anisoCap: 2,
      particleScale: 0.45,
      lightDistanceScale: 0.55,
      lowPowerLights: true,
      glassClearcoat: 0,
      normalMapScale: 0,
      cloudDetail: 0,
    };
  }

  let base: QualityProfileConfig;
  if (preset === 'low') {
    base = {
      maxDpr: isMobile ? 0.85 : 1.0,
      shadowMapSize: isMobile ? 512 : 1024,
      shadowCadence: 3,
      shadowCoverage: isMobile ? 36 : 42,
      cullDistanceScale: isMobile ? 0.72 : 0.82,
      anisoCap: 2,
      particleScale: isMobile ? 0.48 : 0.55,
      lightDistanceScale: isMobile ? 0.58 : 0.65,
      lowPowerLights: true,
      glassClearcoat: isMobile ? 0.15 : 0.25,
      normalMapScale: isMobile ? 0.45 : 0.6,
      cloudDetail: isMobile ? 0 : 1,
    };
  } else if (preset === 'high') {
    base = {
      maxDpr: isMobile ? 1.15 : 1.5,
      shadowMapSize: isMobile ? 1024 : 2048,
      shadowCadence: isMobile ? 2 : 1,
      shadowCoverage: isMobile ? 44 : 52,
      cullDistanceScale: isMobile ? 0.84 : 0.96,
      anisoCap: isMobile ? 4 : 8,
      particleScale: isMobile ? 0.72 : 0.85,
      lightDistanceScale: isMobile ? 0.78 : 0.9,
      lowPowerLights: isMobile,
      glassClearcoat: isMobile ? 0.45 : 0.85,
      normalMapScale: isMobile ? 0.75 : 0.9,
      cloudDetail: isMobile ? 1 : 2,
    };
  } else {
    // ultra
    base = {
      maxDpr: isMobile ? 1.45 : 2.0,
      shadowMapSize: isMobile ? 1024 : 2048,
      shadowCadence: isMobile ? 2 : 1,
      shadowCoverage: isMobile ? 48 : 58,
      cullDistanceScale: isMobile ? 0.92 : 1.0,
      anisoCap: isMobile ? 8 : 16,
      particleScale: isMobile ? 0.88 : 1.0,
      lightDistanceScale: isMobile ? 0.92 : 1.15,
      lowPowerLights: false,
      glassClearcoat: isMobile ? 0.65 : 1.0,
      normalMapScale: isMobile ? 0.88 : 1.0,
      cloudDetail: 2,
    };
  }

  const tier = Math.max(0, Math.min(3, adaptiveTier));
  if (tier === 0) return base;

  const dprScale = tier === 1 ? 0.88 : tier === 2 ? 0.76 : 0.64;
  const particleScale = Math.max(
    0.35,
    base.particleScale * (tier === 1 ? 0.8 : tier === 2 ? 0.6 : 0.42),
  );
  const shadowCadence =
    base.shadowCadence === 0
      ? 0
      : Math.min(4, base.shadowCadence + (tier >= 2 ? 2 : 1));

  return {
    maxDpr: Math.max(isMobile ? 0.75 : 0.85, Number((base.maxDpr * dprScale).toFixed(2))),
    shadowMapSize: tier >= 2 ? Math.min(base.shadowMapSize, 1024) : base.shadowMapSize,
    shadowCadence,
    shadowCoverage: Math.max(30, Math.round(base.shadowCoverage - tier * 5)),
    cullDistanceScale: Math.max(0.62, Number((base.cullDistanceScale * (1 - tier * 0.08)).toFixed(2))),
    anisoCap: tier >= 2 ? Math.min(base.anisoCap, 4) : base.anisoCap,
    particleScale,
    lightDistanceScale: Math.max(0.55, base.lightDistanceScale * (1 - tier * 0.12)),
    lowPowerLights: base.lowPowerLights || tier >= 2,
    glassClearcoat: tier >= 2 ? 0.25 : base.glassClearcoat,
    normalMapScale: tier >= 3 ? 0.35 : tier === 2 ? base.normalMapScale * 0.65 : base.normalMapScale * 0.88,
    cloudDetail: tier >= 2 ? Math.min(base.cloudDetail, 1) : base.cloudDetail,
  };
}

export class AdaptiveGraphicsController {
  private readonly sampleCapacity = 120;
  private readonly frameSamplesMs = new Float32Array(120);
  private readonly scratchSortedMs = new Float32Array(120);
  private sampleCount = 0;
  private sampleCursor = 0;

  private preset: GraphicsQuality;
  private adaptiveEnabled: boolean;
  private adaptiveTier = 0;
  private isMobileDevice: boolean;
  private readonly isSoftwareGl: boolean;

  private fastAccumSec = 0;
  private fastFrames = 0;
  private currentFps = 60;
  private currentFrameMs = 16.67;

  private avgFps = 60;
  private minFps = 60;
  private p95FrameTimeMs = 16.67;
  private stutterCount = 0;
  private cooldownSec = 1.5;
  private stableGoodSec = 0;
  private stableBadSec = 0;

  private currentProfile: QualityProfileConfig;

  constructor(
    preset: GraphicsQuality,
    adaptiveEnabled: boolean,
    isSoftwareGl: boolean,
  ) {
    this.preset = preset;
    this.adaptiveEnabled = adaptiveEnabled;
    this.isSoftwareGl = isSoftwareGl;
    this.isMobileDevice = detectMobileDevice();
    this.currentProfile = resolveQualityProfile(
      this.preset,
      this.adaptiveTier,
      this.isMobileDevice,
      this.isSoftwareGl,
    );
  }

  public setPresetAndAdaptive(preset: GraphicsQuality, adaptiveEnabled: boolean): boolean {
    const mobileNow = detectMobileDevice();
    const changedBase =
      this.preset !== preset ||
      this.adaptiveEnabled !== adaptiveEnabled ||
      this.isMobileDevice !== mobileNow;
    this.preset = preset;
    this.adaptiveEnabled = adaptiveEnabled;
    this.isMobileDevice = mobileNow;
    if (!adaptiveEnabled || changedBase) {
      this.adaptiveTier = 0;
      this.stableBadSec = 0;
      this.stableGoodSec = 0;
      this.cooldownSec = 1.2;
    }
    const prev = this.currentProfile;
    this.currentProfile = resolveQualityProfile(
      this.preset,
      this.adaptiveTier,
      this.isMobileDevice,
      this.isSoftwareGl,
    );
    return (
      changedBase ||
      prev.maxDpr !== this.currentProfile.maxDpr ||
      prev.shadowMapSize !== this.currentProfile.shadowMapSize ||
      prev.shadowCadence !== this.currentProfile.shadowCadence ||
      prev.shadowCoverage !== this.currentProfile.shadowCoverage ||
      prev.cullDistanceScale !== this.currentProfile.cullDistanceScale ||
      prev.particleScale !== this.currentProfile.particleScale
    );
  }

  public refreshDeviceClass(): void {
    this.isMobileDevice = detectMobileDevice();
    this.currentProfile = resolveQualityProfile(
      this.preset,
      this.adaptiveTier,
      this.isMobileDevice,
      this.isSoftwareGl,
    );
  }

  public getProfile(): QualityProfileConfig {
    return this.currentProfile;
  }

  public getCurrentFps(): number {
    return this.currentFps;
  }

  /**
   * Records a frame delta in seconds and returns true when adaptive quality tier
   * changed or a fresh ~250ms telemetry tick is ready for subscribers.
   */
  public recordFrame(
    rawDeltaSec: number,
    allowAdaptiveStep: boolean,
  ): { telemetryTick: boolean; profileChanged: boolean } {
    const clampedMs = Math.min(250, Math.max(0.5, rawDeltaSec * 1000));
    this.frameSamplesMs[this.sampleCursor] = clampedMs;
    this.sampleCursor = (this.sampleCursor + 1) % this.sampleCapacity;
    if (this.sampleCount < this.sampleCapacity) {
      this.sampleCount += 1;
    }

    if (clampedMs > 28 && rawDeltaSec < 0.22) {
      this.stutterCount += 1;
    }

    this.fastAccumSec += rawDeltaSec;
    this.fastFrames += 1;

    let telemetryTick = false;
    let profileChanged = false;

    if (this.fastAccumSec >= 0.25) {
      const fps = Math.round(this.fastFrames / Math.max(0.01, this.fastAccumSec));
      this.currentFps = Math.max(1, fps);
      this.currentFrameMs = Number(((this.fastAccumSec / this.fastFrames) * 1000).toFixed(2));
      this.recomputeWindowMetrics();
      this.fastAccumSec = 0;
      this.fastFrames = 0;
      telemetryTick = true;
    }

    if (this.adaptiveEnabled && allowAdaptiveStep && !this.isSoftwareGl) {
      if (this.cooldownSec > 0) {
        this.cooldownSec = Math.max(0, this.cooldownSec - Math.min(rawDeltaSec, 0.1));
      } else if (this.sampleCount >= 30) {
        const dt = Math.min(rawDeltaSec, 0.05);
        // Step down if sustained frame times fall below ~52 FPS or heavy p95 spikes occur
        if (this.avgFps < 52 || this.p95FrameTimeMs > 25) {
          this.stableBadSec += dt;
          this.stableGoodSec = 0;
          if (this.stableBadSec >= 1.4 && this.adaptiveTier < 3) {
            this.adaptiveTier += 1;
            this.stableBadSec = 0;
            this.cooldownSec = 2.0;
            this.currentProfile = resolveQualityProfile(
              this.preset,
              this.adaptiveTier,
              this.isMobileDevice,
              this.isSoftwareGl,
            );
            profileChanged = true;
          }
        } else if (this.avgFps >= 88 && this.p95FrameTimeMs <= 14.5 && this.adaptiveTier > 0) {
          // Gradually restore quality when sustained high-refresh headroom is available
          this.stableGoodSec += dt;
          this.stableBadSec = 0;
          if (this.stableGoodSec >= 4.2) {
            this.adaptiveTier -= 1;
            this.stableGoodSec = 0;
            this.cooldownSec = 2.5;
            this.currentProfile = resolveQualityProfile(
              this.preset,
              this.adaptiveTier,
              this.isMobileDevice,
              this.isSoftwareGl,
            );
            profileChanged = true;
          }
        } else {
          this.stableBadSec = Math.max(0, this.stableBadSec - dt * 0.5);
          this.stableGoodSec = Math.max(0, this.stableGoodSec - dt * 0.5);
        }
      }
    }

    return { telemetryTick, profileChanged };
  }

  private recomputeWindowMetrics(): void {
    const n = this.sampleCount;
    if (n === 0) return;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = this.frameSamplesMs[i];
      sum += v;
      this.scratchSortedMs[i] = v;
    }
    const avgMs = sum / n;
    this.avgFps = Math.max(1, Math.round(1000 / Math.max(0.5, avgMs)));

    // Simple insertion sort on <=120 floats (zero heap allocations)
    for (let i = 1; i < n; i++) {
      const key = this.scratchSortedMs[i];
      let j = i - 1;
      while (j >= 0 && this.scratchSortedMs[j] > key) {
        this.scratchSortedMs[j + 1] = this.scratchSortedMs[j];
        j -= 1;
      }
      this.scratchSortedMs[j + 1] = key;
    }

    const p95Idx = Math.min(n - 1, Math.floor(n * 0.95));
    const p95Ms = this.scratchSortedMs[p95Idx];
    this.p95FrameTimeMs = Number(p95Ms.toFixed(2));
    this.minFps = Math.max(1, Math.round(1000 / Math.max(0.5, p95Ms)));
  }

  public getSnapshot(renderer: THREE.WebGLRenderer): PerfTelemetrySnapshot {
    return {
      fps: this.currentFps,
      avgFps: this.avgFps,
      minFps: this.minFps,
      frameTimeMs: this.currentFrameMs,
      p95FrameTimeMs: this.p95FrameTimeMs,
      stutterCount: this.stutterCount,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      activeQuality: this.preset,
      adaptiveEnabled: this.adaptiveEnabled,
      adaptiveTier: this.adaptiveTier,
      effectiveDpr: Number(renderer.getPixelRatio().toFixed(2)),
      shadowCadence: this.currentProfile.shadowCadence,
      particleScale: this.currentProfile.particleScale,
      isMobileDevice: this.isMobileDevice,
      isSoftwareGl: this.isSoftwareGl,
    };
  }
}
