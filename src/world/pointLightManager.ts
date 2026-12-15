import * as THREE from 'three';

export const FIXED_POINT_LIGHT_POOL_SIZE = 6;

interface ManagedPointLightEntry {
  light: THREE.PointLight;
  worldPos: THREE.Vector3;
  priorityBoost: number;
  lastScore: number;
}

const _lightWorldPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _lightSphere = new THREE.Sphere(undefined, 8);

function isAncestorsVisible(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj.parent;
  while (curr) {
    if (!curr.visible) return false;
    curr = curr.parent;
  }
  return true;
}

function isVirtualLightEnabled(pl: THREE.PointLight): boolean {
  return pl.userData._virtualDesiredVisible !== false && pl.intensity > 0.01 && isAncestorsVisible(pl);
}

/**
 * Fixed-Slot Smart PointLight Manager:
 * Maintains a constant pool of FIXED_POINT_LIGHT_POOL_SIZE GPU PointLights in the scene
 * with `visible === true` at all times (unused slots carry `intensity = 0`).
 * All scene PointLights are virtualized (`visible` stays `false` to Three.js while tracking
 * desired visibility in `userData._virtualDesiredVisible`), eliminating WebGL shader
 * recompilation freezes caused by `NUM_POINT_LIGHTS` changing on Spawn, camera movement,
 * offscreen surveillance feeds, or adaptive quality changes.
 */
export class SmartPointLightManager {
  private readonly scene: THREE.Scene;
  private readonly poolSlots: THREE.PointLight[] = [];
  private readonly entries: ManagedPointLightEntry[] = [];
  private readonly seenLights = new Set<THREE.PointLight>();
  private readonly activeList: ManagedPointLightEntry[] = [];
  private readonly frustum = new THREE.Frustum();
  private readonly projScreenMatrix = new THREE.Matrix4();
  private lastFocusX = Infinity;
  private lastFocusY = Infinity;
  private lastFocusZ = Infinity;
  private lastDirX = 0;
  private lastDirZ = 0;
  private lastMaxActive = -1;
  private lastSortAtMs = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (let i = 0; i < FIXED_POINT_LIGHT_POOL_SIZE; i++) {
      const slot = new THREE.PointLight(0xffffff, 0, 0.001, 1.5);
      slot.name = `SmartPointLightSlot_${i}`;
      slot.castShadow = false;
      slot.visible = true;
      slot.userData.isPointLightPoolSlot = true;
      this.scene.add(slot);
      this.poolSlots.push(slot);
    }
  }

  private registerVirtualLight(pl: THREE.PointLight): void {
    if (pl.userData.isPointLightPoolSlot || this.seenLights.has(pl)) return;
    this.seenLights.add(pl);

    if (pl.userData._virtualDesiredVisible === undefined) {
      pl.userData._virtualDesiredVisible = pl.visible;
    }
    pl.visible = false;
    try {
      Object.defineProperty(pl, 'visible', {
        configurable: true,
        enumerable: true,
        get: () => false,
        set: (v: boolean) => {
          pl.userData._virtualDesiredVisible = Boolean(v);
        },
      });
    } catch {
      // Fallback if non-configurable
    }

    this.entries.push({
      light: pl,
      worldPos: new THREE.Vector3(),
      priorityBoost: Number(pl.userData.lightPriorityBoost ?? 0),
      lastScore: Infinity,
    });
  }

  public registerSubtree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        this.registerVirtualLight(obj as THREE.PointLight);
      }
    });
  }

  public refreshRegistry(): void {
    this.registerSubtree(this.scene);
  }

  private syncPoolSlots(cap: number): void {
    const activeCount = Math.min(cap, this.activeList.length, this.poolSlots.length);
    for (let i = 0; i < this.poolSlots.length; i++) {
      const slot = this.poolSlots[i];
      if (!slot.visible) slot.visible = true;
      if (i < activeCount) {
        const entry = this.activeList[i];
        const src = entry.light;
        if (!isVirtualLightEnabled(src)) {
          slot.intensity = 0;
          slot.distance = 0.001;
          continue;
        }
        src.getWorldPosition(_lightWorldPos);
        entry.worldPos.copy(_lightWorldPos);
        slot.position.copy(_lightWorldPos);
        slot.color.copy(src.color);
        slot.intensity = src.intensity;
        slot.distance = src.distance;
        slot.decay = src.decay;
      } else {
        slot.intensity = 0;
        slot.distance = 0.001;
      }
    }
  }

  public applyBeforeRender(
    focusPos: THREE.Vector3,
    maxActiveLights: number,
    forceRecompute = false,
    camera?: THREE.Camera,
  ): void {
    if (this.entries.length === 0) {
      this.refreshRegistry();
    }

    const cap = Math.max(0, Math.min(FIXED_POINT_LIGHT_POOL_SIZE, maxActiveLights));
    const nowMs = performance.now();
    const movedDistSq =
      (focusPos.x - this.lastFocusX) * (focusPos.x - this.lastFocusX) +
      (focusPos.y - this.lastFocusY) * (focusPos.y - this.lastFocusY) +
      (focusPos.z - this.lastFocusZ) * (focusPos.z - this.lastFocusZ);

    let turnedEnough = false;
    if (camera) {
      camera.getWorldDirection(_camDir);
      const dot = _camDir.x * this.lastDirX + _camDir.z * this.lastDirZ;
      if (dot < 0.94) turnedEnough = true;
    }

    const needsResort =
      forceRecompute ||
      cap !== this.lastMaxActive ||
      movedDistSq >= 1.44 ||
      turnedEnough ||
      nowMs - this.lastSortAtMs >= 140;

    if (!needsResort) {
      this.syncPoolSlots(cap);
      return;
    }

    this.lastFocusX = focusPos.x;
    this.lastFocusY = focusPos.y;
    this.lastFocusZ = focusPos.z;
    if (camera) {
      this.lastDirX = _camDir.x;
      this.lastDirZ = _camDir.z;
      camera.updateMatrixWorld();
      this.projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.projScreenMatrix);
    }
    this.lastMaxActive = cap;
    this.lastSortAtMs = nowMs;

    this.activeList.length = 0;

    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const pl = entry.light;
      if (!pl.parent) continue;
      if (!isVirtualLightEnabled(pl)) {
        continue;
      }

      pl.getWorldPosition(_lightWorldPos);
      entry.worldPos.copy(_lightWorldPos);

      const dx = _lightWorldPos.x - focusPos.x;
      const dy = _lightWorldPos.y - focusPos.y;
      const dz = _lightWorldPos.z - focusPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const maxRange = Math.max(24, (pl.distance > 0 ? pl.distance : 32) + 26);
      if (distSq > maxRange * maxRange && entry.priorityBoost <= 0) {
        continue;
      }

      let frustumPenalty = 0;
      if (camera && distSq > 64) {
        _lightSphere.center.copy(_lightWorldPos);
        _lightSphere.radius = Math.max(6, (pl.distance > 0 ? pl.distance : 22) * 0.55);
        if (!this.frustum.intersectsSphere(_lightSphere)) {
          frustumPenalty = 950;
        }
      }

      // Lower score = higher priority
      entry.lastScore = distSq + frustumPenalty - entry.priorityBoost * 2500;
      this.activeList.push(entry);
    }

    if (this.activeList.length > cap) {
      this.activeList.sort((a, b) => a.lastScore - b.lastScore);
      this.activeList.length = cap;
    }

    this.syncPoolSlots(cap);
  }
}
