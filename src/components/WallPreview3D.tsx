import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CityConquestWallTier } from '../types/game';
import { createWallSectionPreviewModel } from '../world/cityConquestBuilder';

interface WallPreview3DProps {
  tier: CityConquestWallTier;
  className?: string;
}

export const WallPreview3D: React.FC<WallPreview3DProps> = ({ tier, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth || 320);
    const height = Math.max(160, container.clientHeight || 200);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x130f0b);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 60);
    camera.position.set(0, 5.2, 11.4);
    camera.lookAt(0, 3.0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfff4dc, 0x3b2c20, 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe7b3, 1.85);
    key.position.set(8, 13, 9);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-8, 6, -7);
    scene.add(rim);

    const floorGeo = new THREE.CircleGeometry(7.2, 28);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x241c14,
      roughness: 0.88,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    scene.add(floorMesh);

    const preview = createWallSectionPreviewModel(tier);
    scene.add(preview.group);

    let rotY = -0.35;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture issues
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rotY += dx * 0.012;
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.round(entry.contentRect.width));
      const h = Math.max(140, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!dragging) {
        rotY += dt * 0.45;
      }
      preview.group.rotation.y = rotY;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      preview.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tier]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-lg border border-[#f5f0e8]/15 bg-[#130f0b] cursor-grab active:cursor-grabbing ${className}`}
      title="اسحب لتدوير مجسم السور 360°"
    />
  );
};
