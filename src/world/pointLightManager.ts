import * as THREE from 'three';

interface ManagedPointLightEntry {
  light: THREE.PointLight;
  worldPos: THREE.Vector3;
  priorityBoost: number;
  lastScore: number;
}

const _lightWorldPos = new THREE.Vector3();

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
 * lights around the camera or player, eliminating unnecessary shader light loops.
 */
export class SmartPointLightManager {
  private readonly scene: THREE.Scene;
  private readonly entries: ManagedPointLightEntry[] = [];
  private readonly seenLights = new Set<THREE.PointLight>();
  private readonly activeList: ManagedPointLightEntry[] = [];
  private lastFocusX = Infinity;
  private lastFocusY = Infinity;
  private lastFocusZ = Infinity;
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
  ): void {
    if (this.entries.length === 0) {
      this.refreshRegistry();
    }

    const nowMs = performance.now();
    const movedDistSq =
      (focusPos.x - this.lastFocusX) * (focusPos.x - this.lastFocusX) +
      (focusPos.y - this.lastFocusY) * (focusPos.y - this.lastFocusY) +
      (focusPos.z - this.lastFocusZ) * (focusPos.z - this.lastFocusZ);

    const needsResort =
      forceRecompute ||
      maxActiveLights !== this.lastMaxActive ||
      movedDistSq >= 1.44 ||
      nowMs - this.lastSortAtMs >= 110;

    if (!needsResort) {
      // Fast deterministic enforcement in case per-frame zone animations toggled light.visible
      for (let i = 0; i < this.entries.length; i++) {
        const pl = this.entries[i].light;
        pl.visible = false;
      }
      for (let i = 0; i < this.activeList.length; i++) {
        const entry = this.activeList[i];
        if (entry.light.intensity > 0.01 && isAncestorsVisible(entry.light)) {
          entry.light.visible = true;
        }
      }
      return;
    }

    this.lastFocusX = focusPos.x;
    this.lastFocusY = focusPos.y;
    this.lastFocusZ = focusPos.z;
    this.lastMaxActive = maxActiveLights;
    this.lastSortAtMs = nowMs;

    this.activeList.length = 0;
    const cap = Math.max(0, maxActiveLights);

    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const pl = entry.light;
      pl.visible = false;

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

      // Lower score = higher priority
      entry.lastScore = distSq - entry.priorityBoost * 2500;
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
