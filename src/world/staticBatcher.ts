import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface StaticBatchOptions {
  /** Spatial chunk size in root-local meters so frustum culling remains effective (default 44m). */
  cellSize?: number;
  /** Optional predicate to exclude an object (and its entire subtree) from batching & matrix freezing. */
  skipCheck?: (obj: THREE.Object3D) => boolean;
  /** Register newly merged BufferGeometries so caller's dispose() frees them cleanly. */
  trackGeo?: <T extends THREE.BufferGeometry>(geo: T) => T;
  /** Disable castShadow on tiny trims/ground-flush slabs (<0.55m max extent or maxY <0.35m). */
  disableSmallShadows?: boolean;
  /** Set matrixAutoUpdate = false on remaining static objects and merged chunks. */
  freezeMatrices?: boolean;
  /** Dispose unreferenced source BufferGeometries after merging (default true). */
  disposeSourceGeos?: boolean;
}

interface BatchCandidate {
  mesh: THREE.Mesh;
  localMatrix: THREE.Matrix4;
  castShadow: boolean;
}

const _invRoot = new THREE.Matrix4();
const _localMat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();

/**
 * Merges static, single-material non-animated meshes into spatial chunks by
 * `(material, castShadow, receiveShadow, index/attribute layout, sector)`
 * using Three.js BufferGeometryUtils.mergeGeometries, dramatically cutting
 * draw calls without changing geometry, materials, or frustum culling.
 */
export function batchStaticGroupMeshes(
  root: THREE.Object3D,
  options: StaticBatchOptions = {},
): { originalMeshes: number; mergedMeshes: number } {
  const cellSize = options.cellSize ?? 44;
  const skipCheck = options.skipCheck;
  const disableSmallShadows = options.disableSmallShadows ?? true;
  const freezeMatrices = options.freezeMatrices ?? true;
  const disposeSourceGeos = options.disposeSourceGeos ?? true;
  const sourceGeosToCheck = disposeSourceGeos ? new Set<THREE.BufferGeometry>() : null;
  const disposeSourceGeos = options.disposeSourceGeos ?? true;

  root.updateMatrixWorld(true);
  _invRoot.copy(root.matrixWorld).invert();

  const buckets = new Map<string, BatchCandidate[]>();
  const skippedSubtrees = new Set<THREE.Object3D>();
  const removedMeshes: THREE.Mesh[] = [];
  let originalMeshes = 0;

  const isSkipped = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== root) {
      if (
        skippedSubtrees.has(cur) ||
        cur.userData?.noStaticBatch === true ||
        (skipCheck && skipCheck(cur))
      ) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  };

  root.traverse((obj) => {
    if (obj === root) return;
    if (isSkipped(obj)) {
      skippedSubtrees.add(obj);
      return;
    }
    if (
      (obj as THREE.InstancedMesh).isInstancedMesh ||
      (obj as THREE.SkinnedMesh).isSkinnedMesh ||
      (obj as THREE.Light).isLight ||
      (obj as THREE.Points).isPoints ||
      (obj as THREE.Line).isLine
    ) {
      skippedSubtrees.add(obj);
      return;
    }
    if (!(obj as THREE.Mesh).isMesh) return;

    const mesh = obj as THREE.Mesh;
    if (!mesh.visible) return;
    if (Array.isArray(mesh.material)) return;

    const geo = mesh.geometry;
    if (!geo || !geo.attributes.position || !geo.attributes.normal) return;
    if (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0) return;

    _localMat.multiplyMatrices(_invRoot, mesh.matrixWorld);
    if (_localMat.determinant() <= 1e-8) return;

    let castShadow = mesh.castShadow;
    if (disableSmallShadows && castShadow) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (geo.boundingBox) {
        _box.copy(geo.boundingBox).applyMatrix4(_localMat);
        _box.getSize(_size);
        const maxDim = Math.max(_size.x, _size.y, _size.z);
        if (maxDim < 0.55 || _box.max.y < 0.35 || _size.y < 0.14) {
          castShadow = false;
          mesh.castShadow = false;
        }
      }
    }

    _pos.setFromMatrixPosition(_localMat);
    const sx = Math.floor(_pos.x / cellSize);
    const sz = Math.floor(_pos.z / cellSize);
    const idxSig = geo.index ? '1' : '0';
    const attrSig = Object.keys(geo.attributes).sort().join(',');
    const key = `${mesh.material.uuid}|${castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${idxSig}|${attrSig}|${sx},${sz}`;

    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push({
      mesh,
      localMatrix: _localMat.clone(),
      castShadow,
    });
    originalMeshes++;
  });

  let mergedMeshes = 0;
  for (const candidates of buckets.values()) {
    if (candidates.length < 2) {
      mergedMeshes += candidates.length;
      continue;
    }

    const first = candidates[0].mesh;
    const clonedGeos: THREE.BufferGeometry[] = [];
    let valid = true;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const g = c.mesh.geometry.clone();
      g.applyMatrix4(c.localMatrix);
      if (!g.attributes.position) {
        g.dispose();
        valid = false;
        break;
      }
      clonedGeos.push(g);
    }

    if (!valid || clonedGeos.length < 2) {
      for (let i = 0; i < clonedGeos.length; i++) clonedGeos[i].dispose();
      mergedMeshes += candidates.length;
      continue;
    }

    const merged = mergeGeometries(clonedGeos, false);
    for (let i = 0; i < clonedGeos.length; i++) clonedGeos[i].dispose();

    if (!merged) {
      mergedMeshes += candidates.length;
      continue;
    }

    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    if (options.trackGeo) {
      options.trackGeo(merged);
    }

    for (let i = 0; i < candidates.length; i++) {
      const cm = candidates[i].mesh;
      cm.parent?.remove(cm);
      removedMeshes.push(cm);
    }

    const mergedMesh = new THREE.Mesh(merged, first.material);
    mergedMesh.castShadow = candidates[0].castShadow;
    mergedMesh.receiveShadow = first.receiveShadow;
    mergedMesh.name = 'StaticBatchedChunk';
    if (freezeMatrices) {
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
    }
    root.add(mergedMesh);
    mergedMeshes++;
  }

  if (disposeSourceGeos && removedMeshes.length > 0) {
    const keptGeos = new Set<THREE.BufferGeometry>();
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry) {
        keptGeos.add(mesh.geometry);
      }
    });
    for (let i = 0; i < removedMeshes.length; i++) {
      const g = removedMeshes[i].geometry;
      if (g && !keptGeos.has(g)) {
        keptGeos.add(g);
        g.dispose();
      }
    }
  }

  if (freezeMatrices) {
    root.traverse((obj) => {
      if (obj === root) return;
      if (skippedSubtrees.has(obj) || isSkipped(obj)) return;
      obj.matrixAutoUpdate = false;
      obj.updateMatrix();
    });
  }

  if (sourceGeosToCheck && sourceGeosToCheck.size > 0) {
    const keptGeos = new Set<THREE.BufferGeometry>();
    root.traverse((obj) => {
      const g = (obj as THREE.Mesh).geometry;
      if (g) keptGeos.add(g);
    });
    for (const geo of sourceGeosToCheck) {
      if (!keptGeos.has(geo)) {
        geo.dispose();
      }
    }
  }

  return { originalMeshes, mergedMeshes };
}
