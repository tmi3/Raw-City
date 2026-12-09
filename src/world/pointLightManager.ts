import * as THREE from 'three';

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

/**
 * Smart PointLight proximity & budget manager:
 * Keeps all glowing emissive materials untouched while capping the number
 * of simultaneously active Three.js PointLights to the closest/highest-priority
 * lights inside the camera frustum around the camera or player, eliminating
 * unnecessary shader light loops.
 */
export class SmartPointLightManager {
  private readonly scene: THREE.Scene;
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
  }

  public refreshRegistry(): void {
    this.scene.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        const pl = obj as THREE.PointLight;
        if (!this.seenLights.has(pl)) {
          this.seenLights.add(pl);
          this.entries.push({
            light: pl,
            worldPos: new THREE.Vector3(),
            priorityBoost: Number(pl.userData.lightPriorityBoost ?? 0),
            lastScore: Infinity,
          });
        }
      }
    });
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
      maxActiveLights !== this.lastMaxActive ||
      movedDistSq >= 1.44 ||
      turnedEnough ||
      nowMs - this.lastSortAtMs >= 140;

    if (!needsResort) {
      for (let i = 0; i < this.activeList.length; i++) {
        const entry = this.activeList[i];
        const nextVis = entry.light.intensity > 0.01 && isAncestorsVisible(entry.light);
        if (entry.light.visible !== nextVis) {
          entry.light.visible = nextVis;
        }
      }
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
    this.lastMaxActive = maxActiveLights;
    this.lastSortAtMs = nowMs;

    this.activeList.length = 0;
    const cap = Math.max(0, maxActiveLights);

    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const pl = entry.light;
      if (pl.visible) pl.visible = false;

      if (pl.intensity <= 0.01 || !isAncestorsVisible(pl)) {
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

    for (let i = 0; i < this.activeList.length; i++) {
      this.activeList[i].light.visible = true;
    }
  }
}
