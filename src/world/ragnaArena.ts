import * as THREE from 'three';
import { ActivePromptInfo } from '../types/game';
import { CollisionWorld } from './physics';

// Clear open plaza spot between Souq Al-Harir and Old Damascus — zero guards, direct entrance
export const RAGNA_ENTRANCE_POS = new THREE.Vector3(-64, 0, 35);
export const RAGNA_SURFACE_RETURN_POS = new THREE.Vector3(-59.2, 0.12, 35);
export const RAGNA_BEACON_WORLD = new THREE.Vector3(-64, 18, 35);

// Dedicated Underground 3D Combat Arena (isolated well below all other arenas)
export const RAGNA_ARENA_CENTER = new THREE.Vector3(0, -248, -980);
export const RAGNA_ARENA_RADIUS = 28.0;
export const RAGNA_ARENA_FLOOR_Y = -248;
export const RAGNA_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, -248 + 0.12, -980 + 18);
export const RAGNA_ARENA_BOSS_SPAWN = new THREE.Vector3(0, -248 + 0.12, -980 - 5);
export const RAGNA_ARENA_EXIT_POS = new THREE.Vector3(0, -248, -980 + 24.8);
export const RAGNA_ARENA_BOUNDS = {
  minX: -27,
  maxX: 27,
  minZ: -1007,
  maxZ: -953,
} as const;

export class RagnaUndergroundArena {
  public readonly root = new THREE.Group();
  public readonly cityGroup = new THREE.Group();
  public readonly arenaGroup = new THREE.Group();

  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];

  private readonly entranceRing: THREE.Mesh;
  private readonly entranceInnerRing: THREE.Mesh;
  private readonly entranceOrb: THREE.Mesh;
  private readonly exitRing: THREE.Mesh;
  private readonly exitOrb: THREE.Mesh;
  private readonly arenaSealMesh: THREE.Mesh;
  private readonly arenaCenterLight: THREE.PointLight;
  private readonly pillars: Array<{ x: number; z: number; radius: number }> = [];
  private elapsed = 0;

  constructor(physics: CollisionWorld) {
    this.root.add(this.cityGroup);
    this.root.add(this.arenaGroup);
    this.arenaGroup.visible = false;

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };

    const basaltMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x16121b,
        roughness: 0.85,
        metalness: 0.18,
      }),
    );
    const darkArmorMetalMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x261a29,
        roughness: 0.45,
        metalness: 0.65,
      }),
    );
    const crimsonGlowMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 1.9,
        roughness: 0.25,
        toneMapped: false,
      }),
    );
    const goldAccentMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: new THREE.Color(0xb45309),
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.8,
      }),
    );

    // =========================================================================
    // 1. CLEAR OPEN SURFACE SECRET ENTRANCE (NO GUARDS — DIRECT ENTRY)
    // =========================================================================
    this.cityGroup.position.set(RAGNA_ENTRANCE_POS.x, 0, RAGNA_ENTRANCE_POS.z);

    // Base plinth flush with street so player walks directly in from +X
    const plinth = new THREE.Mesh(regG(new THREE.CylinderGeometry(3.4, 3.8, 0.14, 8)), basaltMat);
    plinth.position.y = 0.07;
    plinth.receiveShadow = true;
    this.cityGroup.add(plinth);

    // Twin obsidian archway columns (facing East +X toward main avenue)
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(regG(new THREE.BoxGeometry(0.65, 3.8, 0.65)), darkArmorMetalMat);
      col.position.set(0.2, 1.9, side * 1.9);
      col.castShadow = true;
      const cap = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.32, 0)), crimsonGlowMat);
      cap.position.set(0.2, 4.05, side * 1.9);
      this.cityGroup.add(col, cap);
      const cx = RAGNA_ENTRANCE_POS.x + 0.2;
      const cz = RAGNA_ENTRANCE_POS.z + side * 1.9;
      physics.addBox({
        minX: cx - 0.36,
        maxX: cx + 0.36,
        minY: 0,
        maxY: 4.1,
        minZ: cz - 0.36,
        maxZ: cz + 0.36,
        kind: 'solid',
        surface: 'stone',
      });
    }

    // Archway lintel + descending stone stairs visual into underground pit
    const lintel = new THREE.Mesh(regG(new THREE.BoxGeometry(0.85, 0.55, 4.6)), basaltMat);
    lintel.position.set(0.2, 3.9, 0);
    const lintelTrim = new THREE.Mesh(regG(new THREE.BoxGeometry(0.9, 0.14, 4.2)), goldAccentMat);
    lintelTrim.position.set(0.2, 3.62, 0);
    this.cityGroup.add(lintel, lintelTrim);

    const pitRim = new THREE.Mesh(
      regG(new THREE.RingGeometry(1.15, 1.68, 28)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    pitRim.rotation.x = -Math.PI / 2;
    pitRim.position.set(0, 0.16, 0);
    this.entranceRing = pitRim;

    const pitInner = new THREE.Mesh(
      regG(new THREE.RingGeometry(0.55, 0.92, 24)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    pitInner.rotation.x = -Math.PI / 2;
    pitInner.position.set(0, 0.17, 0);
    this.entranceInnerRing = pitInner;

    const darkCore = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.12, 24)),
      regM(new THREE.MeshBasicMaterial({ color: 0x050208 })),
    );
    darkCore.rotation.x = -Math.PI / 2;
    darkCore.position.set(0, 0.155, 0);

    // Subtle stairs inside pit edge
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(regG(new THREE.BoxGeometry(0.55, 0.1, 2.2)), basaltMat);
      step.position.set(0.95 - s * 0.42, 0.14 - s * 0.03, 0);
      this.cityGroup.add(step);
    }

    this.entranceOrb = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.36, 1)), crimsonGlowMat);
    this.entranceOrb.position.set(0.2, 4.55, 0);

    const beaconBeam = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.28, 0.75, 18, 12, 1, true)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    beaconBeam.position.set(0, 9.2, 0);

    const entranceLight = new THREE.PointLight(0xf43f5e, 2.5, 14, 1.5);
    entranceLight.position.set(0.4, 2.6, 0);

    this.cityGroup.add(darkCore, pitRim, pitInner, this.entranceOrb, beaconBeam, entranceLight);

    // =========================================================================
    // 2. DEDICATED UNDERGROUND 3D COMBAT ARENA (y = -248)
    // =========================================================================
    this.arenaGroup.position.copy(RAGNA_ARENA_CENTER);

    const arenaFloorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x120d18,
        roughness: 0.72,
        metalness: 0.25,
      }),
    );
    const floor = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(RAGNA_ARENA_RADIUS + 1.5, RAGNA_ARENA_RADIUS + 2, 0.6, 36)),
      arenaFloorMat,
    );
    floor.position.y = -0.3;
    floor.receiveShadow = true;
    this.arenaGroup.add(floor);

    // Cavern perimeter basalt rock wall
    const cavernWallMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1b1423,
        roughness: 0.88,
        metalness: 0.15,
        side: THREE.BackSide,
      }),
    );
    const wall = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(RAGNA_ARENA_RADIUS + 0.6, RAGNA_ARENA_RADIUS + 0.6, 22, 24, 1, true)),
      cavernWallMat,
    );
    wall.position.y = 11;
    this.arenaGroup.add(wall);

    // Dark cavern ceiling dome
    const ceiling = new THREE.Mesh(
      regG(new THREE.CircleGeometry(RAGNA_ARENA_RADIUS + 1.0, 24)),
      regM(new THREE.MeshStandardMaterial({ color: 0x0b0711, roughness: 0.95 })),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 21.5;
    this.arenaGroup.add(ceiling);

    // Glowing underground rune seal at arena center
    this.arenaSealMesh = new THREE.Mesh(
      regG(new THREE.RingGeometry(5.6, 6.2, 48)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    this.arenaSealMesh.rotation.x = -Math.PI / 2;
    this.arenaSealMesh.position.y = 0.04;
    this.arenaGroup.add(this.arenaSealMesh);

    const outerArenaRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(15.2, 15.65, 48)),
      crimsonGlowMat,
    );
    outerArenaRing.rotation.x = -Math.PI / 2;
    outerArenaRing.position.y = 0.035;
    this.arenaGroup.add(outerArenaRing);

    // 8 Basalt combat pillars with crimson braziers & hanging Toji-style chains
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const dist = 20.5;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;

      const pillar = new THREE.Mesh(regG(new THREE.BoxGeometry(1.75, 13.5, 1.75)), darkArmorMetalMat);
      pillar.position.set(px, 6.75, pz);
      pillar.castShadow = true;

      const band = new THREE.Mesh(regG(new THREE.BoxGeometry(1.9, 0.35, 1.9)), goldAccentMat);
      band.position.set(px, 3.2, pz);

      const flame = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.45, 0)), crimsonGlowMat);
      flame.position.set(px, 14.1, pz);

      this.arenaGroup.add(pillar, band, flame);
      this.pillars.push({
        x: RAGNA_ARENA_CENTER.x + px,
        z: RAGNA_ARENA_CENTER.z + pz,
        radius: 1.12,
      });
    }

    // Arena illumination (dramatic crimson-amber underground lighting)
    const amb = new THREE.HemisphereLight(0xfda4af, 0x160a1e, 1.15);
    this.arenaCenterLight = new THREE.PointLight(0xf43f5e, 5.2, 52, 1.25);
    this.arenaCenterLight.position.set(0, 12, 0);
    const fillLight = new THREE.PointLight(0xfbbf24, 2.2, 42, 1.4);
    fillLight.position.set(0, 8, 16);
    this.arenaGroup.add(amb, this.arenaCenterLight, fillLight);

    // South Exit Portal back to Raw City
    this.exitRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(1.75, 0.14, 10, 32)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
        }),
      ),
    );
    this.exitRing.position.set(0, 2.1, 24.8);

    this.exitOrb = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.6, 28)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    this.exitOrb.position.set(0, 2.1, 24.8);
    this.arenaGroup.add(this.exitRing, this.exitOrb);
  }

  public setZoneVisibility(inRagnaArena: boolean, onSurface: boolean): void {
    this.cityGroup.visible = onSurface && !inRagnaArena;
    this.arenaGroup.visible = inRagnaArena;
  }

  public isAtEntranceThreshold(playerPos: THREE.Vector3): boolean {
    if (Math.abs(playerPos.y - RAGNA_ENTRANCE_POS.y) > 3) return false;
    return (
      Math.hypot(playerPos.x - RAGNA_ENTRANCE_POS.x, playerPos.z - RAGNA_ENTRANCE_POS.z) <= 1.55
    );
  }

  public isAtExitThreshold(playerPos: THREE.Vector3): boolean {
    if (Math.abs(playerPos.y - RAGNA_ARENA_FLOOR_Y) > 4) return false;
    return (
      Math.hypot(playerPos.x - RAGNA_ARENA_EXIT_POS.x, playerPos.z - RAGNA_ARENA_EXIT_POS.z) <= 1.65
    );
  }

  public getCityPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (Math.abs(playerPos.y - RAGNA_ENTRANCE_POS.y) > 3.5) return null;
    const d = Math.hypot(playerPos.x - RAGNA_ENTRANCE_POS.x, playerPos.z - RAGNA_ENTRANCE_POS.z);
    if (d <= 4.4) {
      return {
        id: 'ragna-underground-enter',
        kind: 'ragna_arena_enter',
        labelAr: 'دخول عرين راغنا السري تحت الأرض (مباشر)',
        sublabelAr: 'ساحة قتال 3D سرية · زعيم راغنا (50,000,000 HP)',
      };
    }
    return null;
  }

  public getArenaExitPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (Math.abs(playerPos.y - RAGNA_ARENA_FLOOR_Y) > 4) return null;
    const d = Math.hypot(playerPos.x - RAGNA_ARENA_EXIT_POS.x, playerPos.z - RAGNA_ARENA_EXIT_POS.z);
    if (d <= 4.6) {
      return {
        id: 'ragna-underground-exit',
        kind: 'ragna_arena_exit',
        labelAr: 'الصعود والعودة إلى المدينة الخام',
        sublabelAr: 'مخرج عرين راغنا السري',
      };
    }
    return null;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, radius: number): void {
    const dx = pos.x - RAGNA_ARENA_CENTER.x;
    const dz = pos.z - RAGNA_ARENA_CENTER.z;
    const maxR = RAGNA_ARENA_RADIUS - 0.85 - radius;
    const d = Math.hypot(dx, dz);
    if (d > maxR && d > 0.001) {
      pos.x = RAGNA_ARENA_CENTER.x + (dx / d) * maxR;
      pos.z = RAGNA_ARENA_CENTER.z + (dz / d) * maxR;
    }

    for (const p of this.pillars) {
      const pdx = pos.x - p.x;
      const pdz = pos.z - p.z;
      const minD = p.radius + radius;
      const distSq = pdx * pdx + pdz * pdz;
      if (distSq < minD * minD) {
        const dist = Math.max(0.001, Math.sqrt(distSq));
        pos.x = p.x + (pdx / dist) * minD;
        pos.z = p.z + (pdz / dist) * minD;
      }
    }
    pos.y = RAGNA_ARENA_FLOOR_Y;
  }

  public update(dt: number, inRagnaArena: boolean): void {
    this.elapsed += dt;
    if (this.cityGroup.visible) {
      this.entranceRing.rotation.z = this.elapsed * 0.85;
      this.entranceInnerRing.rotation.z = -this.elapsed * 1.45;
      this.entranceOrb.rotation.y += dt * 1.8;
      this.entranceOrb.position.y = 4.55 + Math.sin(this.elapsed * 2.6) * 0.14;
    }
    if (inRagnaArena && this.arenaGroup.visible) {
      this.arenaSealMesh.rotation.z = this.elapsed * 0.38;
      this.exitRing.rotation.z = -this.elapsed * 1.1;
      this.arenaCenterLight.intensity = 5.0 + Math.sin(this.elapsed * 3.8) * 0.7;
    }
  }

  public dispose(): void {
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
