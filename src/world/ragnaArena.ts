import * as THREE from 'three';
import { ActivePromptInfo } from '../types/game';
import { CollisionWorld } from './physics';

// Clear open Bosses Zone esplanade in North KIRO CITY — zero guards, direct paved access
export const RAGNA_ENTRANCE_POS = new THREE.Vector3(-28, 0, -56);
export const RAGNA_SURFACE_RETURN_POS = new THREE.Vector3(-21.5, 0.12, -56);
export const RAGNA_BEACON_WORLD = new THREE.Vector3(-28, 18, -56);

// Dedicated Underground Secret Corridor + 3D Combat Cavern (y = -248)
export const RAGNA_ARENA_CENTER = new THREE.Vector3(0, -248, -980);
export const RAGNA_ARENA_RADIUS = 28.0;
export const RAGNA_ARENA_FLOOR_Y = -248;

// Secret entry corridor runs south-to-north (z = -918 .. -952) opening into the cavern
export const RAGNA_CORRIDOR_HALF_WIDTH = 4.6;
export const RAGNA_CORRIDOR_SOUTH_Z = -918;
export const RAGNA_CORRIDOR_END_Z = -952.5;
export const RAGNA_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, -248 + 0.12, -924);
export const RAGNA_AMBUSH_BEHIND_SPAWN = new THREE.Vector3(0, -248, -920.5);
export const RAGNA_ARENA_BOSS_SPAWN = new THREE.Vector3(0, -248 + 0.12, -980 - 6);
export const RAGNA_ARENA_EXIT_POS = new THREE.Vector3(0, -248, -919.6);

export const RAGNA_ARENA_BOUNDS = {
  minX: -27,
  maxX: 27,
  minZ: -1007,
  maxZ: -919,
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
        color: 0x120f17,
        roughness: 0.78,
        metalness: 0.26,
        envMapIntensity: 1.15,
      }),
    );
    const darkArmorMetalMat = regM(
      new THREE.MeshPhysicalMaterial({
        color: 0x1d1822,
        roughness: 0.34,
        metalness: 0.8,
        clearcoat: 0.28,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.35,
      }),
    );
    const chainIronMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x525a6a,
        roughness: 0.28,
        metalness: 0.94,
        envMapIntensity: 1.5,
      }),
    );
    const crimsonGlowMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 2.1,
        roughness: 0.18,
        toneMapped: false,
      }),
    );

    // =========================================================================
    // 1. CLEAR SURFACE ENTRANCE GATE IN KIRO CITY
    // =========================================================================
    this.cityGroup.position.set(RAGNA_ENTRANCE_POS.x, 0, RAGNA_ENTRANCE_POS.z);

    const plinth = new THREE.Mesh(regG(new THREE.CylinderGeometry(3.7, 4.1, 0.14, 8)), basaltMat);
    plinth.position.y = 0.07;
    plinth.receiveShadow = true;
    this.cityGroup.add(plinth);

    // Cracked obsidian gate pillars with heavy chains & glowing crimson runes (facing +X avenue)
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(regG(new THREE.BoxGeometry(0.72, 4.1, 0.72)), darkArmorMetalMat);
      col.position.set(0.2, 2.05, side * 1.95);
      col.castShadow = true;
      const vein = new THREE.Mesh(regG(new THREE.BoxGeometry(0.76, 3.3, 0.08)), crimsonGlowMat);
      vein.position.set(0.2, 1.9, side * 1.95);
      const cap = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.34, 0)), crimsonGlowMat);
      cap.position.set(0.2, 4.35, side * 1.95);
      this.cityGroup.add(col, vein, cap);

      const cx = RAGNA_ENTRANCE_POS.x + 0.2;
      const cz = RAGNA_ENTRANCE_POS.z + side * 1.95;
      physics.addBox({
        minX: cx - 0.38,
        maxX: cx + 0.38,
        minY: 0,
        maxY: 4.3,
        minZ: cz - 0.38,
        maxZ: cz + 0.38,
        kind: 'solid',
        surface: 'stone',
      });
    }

    const lintel = new THREE.Mesh(regG(new THREE.BoxGeometry(0.95, 0.62, 4.8)), basaltMat);
    lintel.position.set(0.2, 4.15, 0);
    const lintelCrack = new THREE.Mesh(regG(new THREE.BoxGeometry(1.0, 0.12, 4.4)), crimsonGlowMat);
    lintelCrack.position.set(0.2, 3.85, 0);
    this.cityGroup.add(lintel, lintelCrack);

    const pitRim = new THREE.Mesh(
      regG(new THREE.RingGeometry(1.2, 1.78, 28)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    pitRim.rotation.x = -Math.PI / 2;
    pitRim.position.set(0, 0.16, 0);
    this.entranceRing = pitRim;

    const pitInner = new THREE.Mesh(
      regG(new THREE.RingGeometry(0.58, 0.96, 24)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xfb7185,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    pitInner.rotation.x = -Math.PI / 2;
    pitInner.position.set(0, 0.17, 0);
    this.entranceInnerRing = pitInner;

    const darkCore = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.16, 24)),
      regM(new THREE.MeshBasicMaterial({ color: 0x050208 })),
    );
    darkCore.rotation.x = -Math.PI / 2;
    darkCore.position.set(0, 0.155, 0);

    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(regG(new THREE.BoxGeometry(0.58, 0.1, 2.3)), basaltMat);
      step.position.set(1.05 - s * 0.44, 0.14 - s * 0.03, 0);
      this.cityGroup.add(step);
    }

    this.entranceOrb = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.4, 1)), crimsonGlowMat);
    this.entranceOrb.position.set(0.2, 4.85, 0);

    const beaconBeam = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.32, 0.85, 20, 12, 1, true)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    beaconBeam.position.set(0, 10, 0);

    const entranceLight = new THREE.PointLight(0xf43f5e, 2.8, 16, 1.45);
    entranceLight.position.set(0.4, 2.8, 0);

    this.cityGroup.add(darkCore, pitRim, pitInner, this.entranceOrb, beaconBeam, entranceLight);

    // =========================================================================
    // 2. SECRET UNDERGROUND CORRIDOR + MAIN COMBAT CAVERN (y = -248)
    // =========================================================================
    this.arenaGroup.position.copy(RAGNA_ARENA_CENTER);

    const arenaFloorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x100c14,
        roughness: 0.74,
        metalness: 0.25,
      }),
    );

    // Main circular cavern floor
    const floor = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(RAGNA_ARENA_RADIUS + 1.5, RAGNA_ARENA_RADIUS + 2, 0.6, 36)),
      arenaFloorMat,
    );
    floor.position.y = -0.3;
    floor.receiveShadow = true;
    this.arenaGroup.add(floor);

    // Cavern perimeter rock wall
    const cavernWallMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x18121f,
        roughness: 0.88,
        metalness: 0.16,
        side: THREE.BackSide,
      }),
    );
    const wall = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(RAGNA_ARENA_RADIUS + 0.6, RAGNA_ARENA_RADIUS + 0.6, 22, 24, 1, true)),
      cavernWallMat,
    );
    wall.position.y = 11;
    this.arenaGroup.add(wall);

    const ceiling = new THREE.Mesh(
      regG(new THREE.CircleGeometry(RAGNA_ARENA_RADIUS + 1.0, 24)),
      regM(new THREE.MeshStandardMaterial({ color: 0x09060e, roughness: 0.95 })),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 21.5;
    this.arenaGroup.add(ceiling);

    // Entry Corridor (in arena local space: Z = +27.5 .. +63 -> world Z = -952.5 .. -917)
    const corrLen = 38;
    const corrCenterZ = 44.5; // spans roughly z=+25.5 to +63.5 (world -954.5 to -916.5)
    const corrFloor = new THREE.Mesh(
      regG(new THREE.BoxGeometry(RAGNA_CORRIDOR_HALF_WIDTH * 2 + 1.4, 0.6, corrLen)),
      arenaFloorMat,
    );
    corrFloor.position.set(0, -0.3, corrCenterZ);
    corrFloor.receiveShadow = true;
    this.arenaGroup.add(corrFloor);

    // Glowing crimson pathway leading down the corridor into the main chamber
    const corrPath = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(2.2, corrLen - 4)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xe11d48,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    corrPath.rotation.x = -Math.PI / 2;
    corrPath.position.set(0, 0.03, corrCenterZ - 1);
    this.arenaGroup.add(corrPath);

    // Corridor left, right, back walls & ceiling
    for (const side of [-1, 1]) {
      const cWall = new THREE.Mesh(regG(new THREE.BoxGeometry(0.9, 9.5, corrLen)), basaltMat);
      cWall.position.set(side * (RAGNA_CORRIDOR_HALF_WIDTH + 0.45), 4.75, corrCenterZ);
      this.arenaGroup.add(cWall);
    }
    const corrBackWall = new THREE.Mesh(
      regG(new THREE.BoxGeometry(RAGNA_CORRIDOR_HALF_WIDTH * 2 + 1.8, 9.5, 1.0)),
      basaltMat,
    );
    corrBackWall.position.set(0, 4.75, corrCenterZ + corrLen * 0.5);
    const corrCeiling = new THREE.Mesh(
      regG(new THREE.BoxGeometry(RAGNA_CORRIDOR_HALF_WIDTH * 2 + 1.8, 0.8, corrLen)),
      basaltMat,
    );
    corrCeiling.position.set(0, 9.5, corrCenterZ);
    this.arenaGroup.add(corrBackWall, corrCeiling);

    // Ribbed corridor arches, crimson rune strips & hanging chains
    const linkGeo = regG(new THREE.TorusGeometry(0.14, 0.038, 6, 12));
    for (let a = 0; a < 5; a++) {
      const az = 28.5 + a * 7.5;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(regG(new THREE.BoxGeometry(0.65, 9.2, 0.85)), darkArmorMetalMat);
        rib.position.set(side * (RAGNA_CORRIDOR_HALF_WIDTH - 0.15), 4.6, az);
        const runeStrip = new THREE.Mesh(regG(new THREE.BoxGeometry(0.12, 6.2, 0.18)), crimsonGlowMat);
        runeStrip.position.set(side * (RAGNA_CORRIDOR_HALF_WIDTH - 0.48), 3.6, az);
        this.arenaGroup.add(rib, runeStrip);

        // Hanging chains from corridor arch
        for (let k = 0; k < 5; k++) {
          const link = new THREE.Mesh(linkGeo, chainIronMat);
          link.position.set(side * (RAGNA_CORRIDOR_HALF_WIDTH - 0.9), 8.6 - k * 0.24, az + 0.6);
          link.rotation.y = k % 2 === 0 ? 0 : Math.PI * 0.5;
          this.arenaGroup.add(link);
        }
      }
      const crossBeam = new THREE.Mesh(
        regG(new THREE.BoxGeometry(RAGNA_CORRIDOR_HALF_WIDTH * 2 + 0.6, 0.75, 0.85)),
        darkArmorMetalMat,
      );
      crossBeam.position.set(0, 8.95, az);
      this.arenaGroup.add(crossBeam);
    }

    const corrLight1 = new THREE.PointLight(0xf43f5e, 3.2, 26, 1.3);
    corrLight1.position.set(0, 6.8, 52);
    const corrLight2 = new THREE.PointLight(0xe11d48, 3.4, 28, 1.3);
    corrLight2.position.set(0, 6.8, 35);
    this.arenaGroup.add(corrLight1, corrLight2);

    // Glowing underground rune seal at cavern center
    this.arenaSealMesh = new THREE.Mesh(
      regG(new THREE.RingGeometry(5.6, 6.3, 48)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    this.arenaSealMesh.rotation.x = -Math.PI / 2;
    this.arenaSealMesh.position.y = 0.04;
    this.arenaGroup.add(this.arenaSealMesh);

    const outerArenaRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(15.2, 15.75, 48)),
      crimsonGlowMat,
    );
    outerArenaRing.rotation.x = -Math.PI / 2;
    outerArenaRing.position.y = 0.035;
    this.arenaGroup.add(outerArenaRing);

    // 8 Basalt combat pillars (skip the south corridor opening around angle PI/2)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const dist = 20.5;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      if (pz > 16 && Math.abs(px) < 7) continue;

      const pillar = new THREE.Mesh(regG(new THREE.BoxGeometry(1.75, 14.5, 1.75)), darkArmorMetalMat);
      pillar.position.set(px, 7.25, pz);
      pillar.castShadow = true;

      const chainBand = new THREE.Mesh(regG(new THREE.TorusGeometry(1.32, 0.09, 6, 16)), chainIronMat);
      chainBand.rotation.x = Math.PI * 0.5;
      chainBand.position.set(px, 3.4, pz);

      const flame = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.48, 0)), crimsonGlowMat);
      flame.position.set(px, 15.0, pz);

      this.arenaGroup.add(pillar, chainBand, flame);
      this.pillars.push({
        x: RAGNA_ARENA_CENTER.x + px,
        z: RAGNA_ARENA_CENTER.z + pz,
        radius: 1.12,
      });
    }

    const amb = new THREE.HemisphereLight(0xfda4af, 0x160a1e, 1.2);
    this.arenaCenterLight = new THREE.PointLight(0xf43f5e, 5.5, 56, 1.25);
    this.arenaCenterLight.position.set(0, 12.5, 0);
    const fillLight = new THREE.PointLight(0xfb7185, 2.4, 45, 1.4);
    fillLight.position.set(0, 8, 16);
    this.arenaGroup.add(amb, this.arenaCenterLight, fillLight);

    // Return Portal placed at south end of the secret corridor (local z = 60.4 -> world z = -919.6)
    const exitLocalZ = RAGNA_ARENA_EXIT_POS.z - RAGNA_ARENA_CENTER.z;
    this.exitRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(1.65, 0.13, 10, 32)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
        }),
      ),
    );
    this.exitRing.position.set(0, 2.0, exitLocalZ);

    this.exitOrb = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.5, 28)),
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
    this.exitOrb.position.set(0, 2.0, exitLocalZ);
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
      Math.hypot(playerPos.x - RAGNA_ARENA_EXIT_POS.x, playerPos.z - RAGNA_ARENA_EXIT_POS.z) <= 1.45
    );
  }

  /** Returns true once the player reaches the far (north) end of the entry corridor into the cavern. */
  public hasReachedArenaAfterAmbush(playerPos: THREE.Vector3): boolean {
    return playerPos.z <= RAGNA_CORRIDOR_END_Z;
  }

  public getCityPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (Math.abs(playerPos.y - RAGNA_ENTRANCE_POS.y) > 3.5) return null;
    const d = Math.hypot(playerPos.x - RAGNA_ENTRANCE_POS.x, playerPos.z - RAGNA_ENTRANCE_POS.z);
    if (d <= 4.4) {
      return {
        id: 'ragna-underground-enter',
        kind: 'ragna_arena_enter',
        labelAr: 'دخول الممر السري تحت الأرض (عرين راغنا)',
        sublabelAr: 'منطقة سرية تحت الأرض · زعيم راغنا (50,000,000 HP)',
      };
    }
    return null;
  }

  public getArenaExitPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (Math.abs(playerPos.y - RAGNA_ARENA_FLOOR_Y) > 4) return null;
    const d = Math.hypot(playerPos.x - RAGNA_ARENA_EXIT_POS.x, playerPos.z - RAGNA_ARENA_EXIT_POS.z);
    if (d <= 3.6) {
      return {
        id: 'ragna-underground-exit',
        kind: 'ragna_arena_exit',
        labelAr: 'الصعود والعودة إلى مدينة كيرو',
        sublabelAr: 'مخرج الممر السري لعرين راغنا',
      };
    }
    return null;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, radius: number): void {
    // South Entry Corridor zone (z > -952.5): keep within obsidian walls & south back wall
    if (pos.z > RAGNA_CORRIDOR_END_Z) {
      const maxCorridorX = RAGNA_CORRIDOR_HALF_WIDTH - 0.3 - radius;
      pos.x = THREE.MathUtils.clamp(pos.x, -maxCorridorX, maxCorridorX);
      pos.z = Math.min(pos.z, RAGNA_CORRIDOR_SOUTH_Z - radius);
      pos.y = RAGNA_ARENA_FLOOR_Y;
      return;
    }

    // Main Combat Cavern circular wall (with corridor gateway kept open around x in [-3.8, 3.8], z > -955)
    const dx = pos.x - RAGNA_ARENA_CENTER.x;
    const dz = pos.z - RAGNA_ARENA_CENTER.z;
    const maxR = RAGNA_ARENA_RADIUS - 0.85 - radius;
    const d = Math.hypot(dx, dz);
    const insideGateway = pos.z >= -956 && Math.abs(pos.x) <= RAGNA_CORRIDOR_HALF_WIDTH - 0.4 - radius;
    if (d > maxR && d > 0.001 && !insideGateway) {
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
      this.entranceOrb.position.y = 4.85 + Math.sin(this.elapsed * 2.6) * 0.14;
    }
    if (inRagnaArena && this.arenaGroup.visible) {
      this.arenaSealMesh.rotation.z = this.elapsed * 0.38;
      this.exitRing.rotation.z = -this.elapsed * 1.1;
      this.arenaCenterLight.intensity = 5.3 + Math.sin(this.elapsed * 3.8) * 0.7;
    }
  }

  public dispose(): void {
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
