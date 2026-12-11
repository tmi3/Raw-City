import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import { ActivePromptInfo } from '../types/game';
import { CollisionWorld } from './physics';

// Surface entrance in North Bosses Zone (completely clear plot between Founding Tower & Ragna)
export const MUZAN_TUNNEL_ENTRANCE_POS = new THREE.Vector3(-15, 0, -40.5);
export const MUZAN_TUNNEL_SURFACE_RETURN = new THREE.Vector3(-15, 0.12, -33.2);
export const MUZAN_TUNNEL_BEACON_WORLD = new THREE.Vector3(-15, 17.5, -40.5);

// Secret Underground Tunnel beneath KIRO CITY (y = -304, completely isolated from all arenas)
export const MUZAN_TUNNEL_FLOOR_Y = -304;
export const MUZAN_TUNNEL_HALF_WIDTH = 9.2;
export const MUZAN_TUNNEL_SOUTH_Z = -1206;
export const MUZAN_TUNNEL_NORTH_WALL_Z = -1278;
export const MUZAN_TUNNEL_DOOR_Z = -1270;
export const MUZAN_TUNNEL_EXIT_POS = new THREE.Vector3(0, MUZAN_TUNNEL_FLOOR_Y, -1208.8);
export const MUZAN_TUNNEL_ENTRY_SPAWN = new THREE.Vector3(0, MUZAN_TUNNEL_FLOOR_Y + 0.12, -1214.5);
export const MUZAN_TUNNEL_BOSS_SPAWN = new THREE.Vector3(0, MUZAN_TUNNEL_FLOOR_Y, -1258);
export const MUZAN_K_PLUS_PORTAL_POS = new THREE.Vector3(0, MUZAN_TUNNEL_FLOOR_Y + 0.48, -1274.8);

export const MUZAN_TUNNEL_BOUNDS = {
  minX: -8.6,
  maxX: 8.6,
  minZ: -1277,
  maxZ: -1207.2,
} as const;

function createKPlusCrestTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);
  const glow = ctx.createRadialGradient(c, c, size * 0.05, c, c, size * 0.48);
  glow.addColorStop(0, 'rgba(255, 70, 95, 0.92)');
  glow.addColorStop(0.42, 'rgba(225, 29, 72, 0.52)');
  glow.addColorStop(0.85, 'rgba(136, 19, 55, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowColor = '#ff2a55';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffe4e6';
  ctx.font = '900 176px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('K+', c, c + 8);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBloodMoonTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);
  const moonGrad = ctx.createRadialGradient(c, c, size * 0.08, c, c, size * 0.48);
  moonGrad.addColorStop(0, 'rgba(254, 205, 211, 0.96)');
  moonGrad.addColorStop(0.45, 'rgba(244, 63, 94, 0.92)');
  moonGrad.addColorStop(0.75, 'rgba(159, 18, 57, 0.56)');
  moonGrad.addColorStop(1, 'rgba(88, 10, 28, 0)');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lunar craters
  ctx.fillStyle = 'rgba(95, 10, 30, 0.32)';
  for (const [cx, cy, r] of [
    [0.41, 0.4, 0.085],
    [0.58, 0.54, 0.11],
    [0.48, 0.65, 0.06],
    [0.62, 0.36, 0.055],
  ]) {
    ctx.beginPath();
    ctx.arc(size * cx, size * cy, size * r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class MuzanTunnelArena {
  public readonly root = new THREE.Group();
  public readonly cityGroup = new THREE.Group();
  public readonly tunnelGroup = new THREE.Group();

  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private readonly entranceRing: THREE.Mesh;
  private readonly entranceOrb: THREE.Mesh;
  private readonly exitRing: THREE.Mesh;
  private readonly exitOrb: THREE.Mesh;

  private readonly doorLeftPivot = new THREE.Group();
  private readonly doorRightPivot = new THREE.Group();
  private readonly doorSealBarrier: THREE.Mesh;
  private readonly doorSealMat: THREE.MeshBasicMaterial;
  private readonly kPlusPortalGroup = new THREE.Group();
  private readonly kPlusPortalRing: THREE.Mesh;
  private readonly kPlusPortalCore: THREE.Mesh;
  private readonly brazierFlames: THREE.Mesh[] = [];
  private readonly ambientRedLight: THREE.PointLight;
  private readonly doorLight: THREE.PointLight;

  private doorUnlocked = false;
  private doorOpenProgress = 0;
  private elapsed = 0;

  constructor(physics: CollisionWorld) {
    this.root.add(this.cityGroup);
    this.root.add(this.tunnelGroup);
    this.tunnelGroup.visible = false;

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };
    const regT = <T extends THREE.Texture>(t: T): T => {
      this.textures.push(t);
      return t;
    };

    const obsidianStoneMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x151118,
        roughness: 0.88,
        metalness: 0.16,
      }),
    );
    const gothicSlateMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1e1722,
        roughness: 0.72,
        metalness: 0.28,
      }),
    );
    const darkIronMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1b1920,
        roughness: 0.36,
        metalness: 0.86,
      }),
    );
    const crimsonCarpetMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x450a18,
        emissive: new THREE.Color(0x28040d),
        emissiveIntensity: 0.45,
        roughness: 0.75,
        metalness: 0.08,
      }),
    );
    const crimsonGlowMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 2.0,
        roughness: 0.2,
        toneMapped: false,
      }),
    );
    const exitCyanMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 1.9,
        roughness: 0.2,
        toneMapped: false,
      }),
    );

    const kPlusTex = regT(createKPlusCrestTexture(512));
    const bloodMoonTex = regT(createBloodMoonTexture(512));

    // =========================================================================
    // 1. SURFACE SECRET TUNNEL ENTRANCE IN KIRO CITY (-13.5, 0, -42.5)
    // =========================================================================
    this.cityGroup.position.copy(MUZAN_TUNNEL_ENTRANCE_POS);

    const plinth = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(4.2, 4.7, 0.18, 10)),
      obsidianStoneMat,
    );
    plinth.position.y = 0.09;
    plinth.receiveShadow = true;
    this.cityGroup.add(plinth);

    // Subterranean void stair well illusion & obsidian gothic archway facing +Z
    const pitMesh = new THREE.Mesh(
      regG(new THREE.BoxGeometry(3.4, 0.06, 2.8)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x060205,
        }),
      ),
    );
    pitMesh.position.set(0, 0.19, -0.5);
    this.cityGroup.add(pitMesh);

    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(regG(new THREE.BoxGeometry(0.82, 4.9, 0.88)), gothicSlateMat);
      col.position.set(side * 2.15, 2.45, -0.4);
      col.castShadow = true;
      col.receiveShadow = true;
      const vein = new THREE.Mesh(regG(new THREE.BoxGeometry(0.12, 4.1, 0.92)), crimsonGlowMat);
      vein.position.set(side * 2.15, 2.35, -0.4);
      const torchCup = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.28, 0.18, 0.34, 8)), darkIronMat);
      torchCup.position.set(side * 2.15, 5.05, -0.4);
      const flame = new THREE.Mesh(regG(new THREE.ConeGeometry(0.22, 0.62, 8)), crimsonGlowMat);
      flame.position.set(side * 2.15, 5.45, -0.4);
      this.brazierFlames.push(flame);
      this.cityGroup.add(col, vein, torchCup, flame);

      const cx = MUZAN_TUNNEL_ENTRANCE_POS.x + side * 2.15;
      const cz = MUZAN_TUNNEL_ENTRANCE_POS.z - 0.4;
      physics.addBox({
        minX: cx - 0.44,
        maxX: cx + 0.44,
        minY: 0,
        maxY: 5.2,
        minZ: cz - 0.46,
        maxZ: cz + 0.46,
        kind: 'solid',
        surface: 'stone',
        tag: 'muzan-tunnel-pillar',
      });
    }

    const lintel = new THREE.Mesh(regG(new THREE.BoxGeometry(5.6, 0.92, 1.05)), gothicSlateMat);
    lintel.position.set(0, 4.85, -0.4);
    lintel.castShadow = true;
    const lintelTrim = new THREE.Mesh(regG(new THREE.BoxGeometry(4.4, 0.14, 1.1)), crimsonGlowMat);
    lintelTrim.position.set(0, 4.44, -0.4);
    this.cityGroup.add(lintel, lintelTrim);

    // Descending stone steps leading into the crimson rift
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(
        regG(new THREE.BoxGeometry(3.2, 0.14, 0.5)),
        gothicSlateMat,
      );
      step.position.set(0, 0.16 - s * 0.04, 1.15 - s * 0.48);
      step.receiveShadow = true;
      this.cityGroup.add(step);
    }

    this.entranceRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(1.55, 0.11, 14, 42)),
      crimsonGlowMat,
    );
    this.entranceRing.position.set(0, 2.25, -0.4);
    this.cityGroup.add(this.entranceRing);

    this.entranceOrb = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.42, 32)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x9f1239,
          transparent: true,
          opacity: 0.46,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.entranceOrb.position.set(0, 2.25, -0.4);
    this.cityGroup.add(this.entranceOrb);

    const surfaceLight = new THREE.PointLight(0xe11d48, 4.8, 16, 1.5);
    surfaceLight.position.set(0, 3.0, 0.6);
    this.cityGroup.add(surfaceLight);

    // =========================================================================
    // 2. SECRET UNDERGROUND TUNNEL ARENA (y = -304, z = -1206 .. -1278)
    // =========================================================================
    const y0 = MUZAN_TUNNEL_FLOOR_Y;
    const tunnelLength = MUZAN_TUNNEL_SOUTH_Z - MUZAN_TUNNEL_NORTH_WALL_Z; // 72m
    const midZ = (MUZAN_TUNNEL_SOUTH_Z + MUZAN_TUNNEL_NORTH_WALL_Z) * 0.5; // -1242

    // Main stone floor
    const floor = new THREE.Mesh(
      regG(new THREE.BoxGeometry(MUZAN_TUNNEL_HALF_WIDTH * 2 + 2.4, 0.8, tunnelLength + 4)),
      obsidianStoneMat,
    );
    floor.position.set(0, y0 - 0.4, midZ);
    floor.receiveShadow = true;
    this.tunnelGroup.add(floor);

    // Crimson ceremonial runner leading from entrance straight to Muzan & Giant K+ Door
    const runner = new THREE.Mesh(
      regG(new THREE.BoxGeometry(3.4, 0.04, 58)),
      crimsonCarpetMat,
    );
    runner.position.set(0, y0 + 0.02, -1238);
    runner.receiveShadow = true;
    this.tunnelGroup.add(runner);

    // Side gothic walls & vaulted ceiling
    const wallH = 12.5;
    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(
        regG(new THREE.BoxGeometry(1.4, wallH, tunnelLength + 4)),
        gothicSlateMat,
      );
      sideWall.position.set(side * (MUZAN_TUNNEL_HALF_WIDTH + 0.7), y0 + wallH * 0.5, midZ);
      sideWall.receiveShadow = true;
      this.tunnelGroup.add(sideWall);
    }

    const ceiling = new THREE.Mesh(
      regG(new THREE.BoxGeometry(MUZAN_TUNNEL_HALF_WIDTH * 2 + 3, 1.0, tunnelLength + 4)),
      obsidianStoneMat,
    );
    ceiling.position.set(0, y0 + wallH + 0.3, midZ);
    this.tunnelGroup.add(ceiling);

    // South wall closing the tunnel behind exit portal
    const southWall = new THREE.Mesh(
      regG(new THREE.BoxGeometry(MUZAN_TUNNEL_HALF_WIDTH * 2 + 3, wallH, 1.5)),
      gothicSlateMat,
    );
    southWall.position.set(0, y0 + wallH * 0.5, MUZAN_TUNNEL_SOUTH_Z + 0.6);
    this.tunnelGroup.add(southWall);

    // Gothic arched ribs + crimson burning braziers along the tunnel (visual depth matching ref image)
    for (let z = -1214; z >= -1266; z -= 8.5) {
      for (const side of [-1, 1]) {
        const ribCol = new THREE.Mesh(regG(new THREE.BoxGeometry(0.95, 11.2, 0.95)), gothicSlateMat);
        ribCol.position.set(side * (MUZAN_TUNNEL_HALF_WIDTH - 0.35), y0 + 5.6, z);
        const vein = new THREE.Mesh(regG(new THREE.BoxGeometry(0.14, 9.5, 0.14)), crimsonGlowMat);
        vein.position.set(side * (MUZAN_TUNNEL_HALF_WIDTH - 0.85), y0 + 5.1, z);

        // Brazier pedestal with crimson flame
        const ped = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.32, 0.44, 1.3, 8)), darkIronMat);
        ped.position.set(side * (MUZAN_TUNNEL_HALF_WIDTH - 1.55), y0 + 0.65, z);
        const flame = new THREE.Mesh(regG(new THREE.ConeGeometry(0.28, 0.78, 8)), crimsonGlowMat);
        flame.position.set(side * (MUZAN_TUNNEL_HALF_WIDTH - 1.55), y0 + 1.65, z);
        this.brazierFlames.push(flame);
        this.tunnelGroup.add(ribCol, vein, ped, flame);
      }

      const archBeam = new THREE.Mesh(
        regG(new THREE.BoxGeometry(MUZAN_TUNNEL_HALF_WIDTH * 2, 0.85, 0.95)),
        gothicSlateMat,
      );
      archBeam.position.set(0, y0 + 11.4, z);
      this.tunnelGroup.add(archBeam);
    }

    // =========================================================================
    // 3. GRAND CATHEDRAL GIANT DOOR + GLOWING K+ EMBLEM & BLOOD MOON (North End)
    // =========================================================================
    // Stepped stone threshold leading to the Giant Door
    for (let s = 0; s < 3; s++) {
      const stair = new THREE.Mesh(
        regG(new THREE.BoxGeometry(8.6 - s * 0.4, 0.16, 1.3)),
        gothicSlateMat,
      );
      stair.position.set(0, y0 + 0.08 + s * 0.16, -1266.8 - s * 1.15);
      stair.receiveShadow = true;
      this.tunnelGroup.add(stair);
    }

    // North masonry framing around Giant Doorway (leaves center 6.4m wide × 7.6m high opening)
    for (const side of [-1, 1]) {
      const sidePier = new THREE.Mesh(
        regG(new THREE.BoxGeometry(6.8, 12.2, 2.2)),
        gothicSlateMat,
      );
      sidePier.position.set(side * 6.6, y0 + 6.1, MUZAN_TUNNEL_DOOR_Z);
      const innerCol = new THREE.Mesh(
        regG(new THREE.CylinderGeometry(0.56, 0.66, 9.8, 12)),
        obsidianStoneMat,
      );
      innerCol.position.set(side * 3.45, y0 + 4.9, MUZAN_TUNNEL_DOOR_Z + 0.8);
      const trim = new THREE.Mesh(regG(new THREE.BoxGeometry(0.16, 8.8, 0.2)), crimsonGlowMat);
      trim.position.set(side * 3.12, y0 + 4.5, MUZAN_TUNNEL_DOOR_Z + 1.08);
      this.tunnelGroup.add(sidePier, innerCol, trim);
    }

    const doorHeader = new THREE.Mesh(
      regG(new THREE.BoxGeometry(18.5, 4.4, 2.4)),
      gothicSlateMat,
    );
    doorHeader.position.set(0, y0 + 10.2, MUZAN_TUNNEL_DOOR_Z);
    this.tunnelGroup.add(doorHeader);

    // Radiant K+ Crest above the Giant Door
    const kPlusEmblem = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(4.4, 4.4)),
      regM(
        new THREE.MeshBasicMaterial({
          map: kPlusTex,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    kPlusEmblem.position.set(0, y0 + 9.45, MUZAN_TUNNEL_DOOR_Z + 1.28);
    this.tunnelGroup.add(kPlusEmblem);

    // Blood Moon backdrop high inside the north recess behind the door
    const bloodMoon = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(7.2, 7.2)),
      regM(
        new THREE.MeshBasicMaterial({
          map: bloodMoonTex,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    bloodMoon.position.set(-4.2, y0 + 8.6, MUZAN_TUNNEL_NORTH_WALL_Z + 0.4);
    this.tunnelGroup.add(bloodMoon);

    const northBackWall = new THREE.Mesh(
      regG(new THREE.BoxGeometry(MUZAN_TUNNEL_HALF_WIDTH * 2 + 2.5, wallH, 1.4)),
      obsidianStoneMat,
    );
    northBackWall.position.set(0, y0 + wallH * 0.5, MUZAN_TUNNEL_NORTH_WALL_Z);
    this.tunnelGroup.add(northBackWall);

    // Giant Double Doors (hinged at x = ±3.18 so they swing dramatically open upon defeating Muzan!)
    const doorHeight = 7.8;
    const doorHalfW = 3.12;
    this.doorLeftPivot.position.set(-3.18, y0 + 0.48, MUZAN_TUNNEL_DOOR_Z);
    this.doorRightPivot.position.set(3.18, y0 + 0.48, MUZAN_TUNNEL_DOOR_Z);

    const buildDoorLeaf = (pivot: THREE.Group, dirSign: number) => {
      const leaf = new THREE.Mesh(
        regG(new THREE.BoxGeometry(doorHalfW, doorHeight, 0.46)),
        darkIronMat,
      );
      leaf.position.set(dirSign * (doorHalfW * 0.5), doorHeight * 0.5, 0);
      pivot.add(leaf);

      // Ornate gothic ribs & crimson lock bars
      for (const frac of [0.24, 0.5, 0.78]) {
        const bar = new THREE.Mesh(
          regG(new THREE.BoxGeometry(doorHalfW - 0.16, 0.22, 0.54)),
          gothicSlateMat,
        );
        bar.position.set(dirSign * (doorHalfW * 0.5), doorHeight * frac, 0);
        pivot.add(bar);
      }
      const edgeGlow = new THREE.Mesh(
        regG(new THREE.BoxGeometry(0.1, doorHeight - 0.4, 0.58)),
        crimsonGlowMat,
      );
      edgeGlow.position.set(dirSign * (doorHalfW - 0.08), doorHeight * 0.5, 0);
      pivot.add(edgeGlow);
    };
    buildDoorLeaf(this.doorLeftPivot, 1);
    buildDoorLeaf(this.doorRightPivot, -1);
    this.tunnelGroup.add(this.doorLeftPivot, this.doorRightPivot);

    // Crimson seal barrier across doorway while Muzan Guard stands undefeated
    this.doorSealMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.doorSealBarrier = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(6.3, 7.6)),
      this.doorSealMat,
    );
    this.doorSealBarrier.position.set(0, y0 + 4.2, MUZAN_TUNNEL_DOOR_Z + 0.38);
    this.tunnelGroup.add(this.doorSealBarrier);

    // K+ Gate Portal hidden behind the Giant Door until Muzan is defeated
    this.kPlusPortalGroup.position.copy(MUZAN_K_PLUS_PORTAL_POS);
    this.kPlusPortalRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(2.35, 0.16, 16, 48)),
      crimsonGlowMat,
    );
    this.kPlusPortalRing.position.y = 2.65;
    this.kPlusPortalCore = new THREE.Mesh(
      regG(new THREE.CircleGeometry(2.15, 40)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0xfb7185,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.kPlusPortalCore.position.y = 2.65;
    this.kPlusPortalGroup.add(this.kPlusPortalRing, this.kPlusPortalCore);
    this.tunnelGroup.add(this.kPlusPortalGroup);

    // South Exit Portal back to KIRO CITY
    const exitGroup = new THREE.Group();
    exitGroup.position.copy(MUZAN_TUNNEL_EXIT_POS);
    this.exitRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(1.55, 0.11, 14, 42)),
      exitCyanMat,
    );
    this.exitRing.position.y = 2.1;
    this.exitOrb = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.4, 32)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.exitOrb.position.y = 2.1;
    exitGroup.add(this.exitRing, this.exitOrb);
    this.tunnelGroup.add(exitGroup);

    this.ambientRedLight = new THREE.PointLight(0xe11d48, 5.2, 46, 1.3);
    this.ambientRedLight.position.set(0, y0 + 7.5, -1248);
    this.doorLight = new THREE.PointLight(0xf43f5e, 6.2, 32, 1.3);
    this.doorLight.position.set(0, y0 + 6.5, MUZAN_TUNNEL_DOOR_Z + 1.5);
    this.tunnelGroup.add(this.ambientRedLight, this.doorLight);
  }

  public setZoneVisibility(inTunnel: boolean, showCityEntrance: boolean): void {
    this.tunnelGroup.visible = inTunnel;
    this.cityGroup.visible = showCityEntrance;
  }

  public setDoorUnlocked(unlocked: boolean, immediate = false): void {
    this.doorUnlocked = unlocked;
    if (immediate) {
      this.doorOpenProgress = unlocked ? 1 : 0;
      this.applyDoorVisuals();
    }
  }

  public isDoorUnlocked(): boolean {
    return this.doorUnlocked;
  }

  public resetForTunnelEntry(): void {
    this.setDoorUnlocked(false, true);
  }

  private applyDoorVisuals(): void {
    const open = IS_DEVELOPER_TEST_MODE || this.doorUnlocked;
    const openAngle = open && IS_DEVELOPER_TEST_MODE && !this.doorUnlocked ? 1.48 : this.doorOpenProgress * 1.48;
    this.doorLeftPivot.rotation.y = openAngle;
    this.doorRightPivot.rotation.y = -openAngle;
    this.doorSealBarrier.visible = !open || (!IS_DEVELOPER_TEST_MODE && this.doorOpenProgress < 0.72);
    this.doorSealMat.opacity = open
      ? Math.max(0, 0.34 * (1 - (IS_DEVELOPER_TEST_MODE ? 1 : this.doorOpenProgress * 1.4)))
      : 0.3 + Math.sin(this.elapsed * 3.4) * 0.08;
    this.kPlusPortalGroup.visible = open || this.doorOpenProgress > 0.2;
  }

  public update(dt: number, inTunnel: boolean): void {
    this.elapsed += dt;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2);

    this.entranceRing.rotation.z = this.elapsed * 0.55;
    (this.entranceOrb.material as THREE.MeshBasicMaterial).opacity = 0.36 + pulse * 0.22;

    if (!inTunnel) return;

    this.exitRing.rotation.z = -this.elapsed * 0.65;
    (this.exitOrb.material as THREE.MeshBasicMaterial).opacity = 0.28 + pulse * 0.18;

    this.kPlusPortalRing.rotation.z = this.elapsed * 0.85;
    (this.kPlusPortalCore.material as THREE.MeshBasicMaterial).opacity = 0.42 + pulse * 0.24;

    const targetOpen = this.doorUnlocked ? 1 : 0;
    const rate = this.doorUnlocked ? 2.4 : 4.2;
    this.doorOpenProgress = THREE.MathUtils.damp(this.doorOpenProgress, targetOpen, rate, dt);
    this.applyDoorVisuals();

    this.ambientRedLight.intensity = 4.8 + pulse * 1.4;
    this.doorLight.intensity = (this.doorUnlocked ? 8.2 : 5.4) + pulse * 1.6;

    for (let i = 0; i < this.brazierFlames.length; i++) {
      const f = this.brazierFlames[i];
      const wave = 0.88 + Math.sin(this.elapsed * 8.5 + i * 1.7) * 0.16;
      f.scale.set(1, wave, 1);
    }
  }

  public resolveArenaConstraints(pos: THREE.Vector3, radius = 0.38): void {
    pos.x = THREE.MathUtils.clamp(
      pos.x,
      MUZAN_TUNNEL_BOUNDS.minX + radius,
      MUZAN_TUNNEL_BOUNDS.maxX - radius,
    );
    const maxNorthReach = IS_DEVELOPER_TEST_MODE || this.doorUnlocked ? MUZAN_TUNNEL_BOUNDS.minZ + radius : MUZAN_TUNNEL_DOOR_Z + 1.25;
    pos.z = THREE.MathUtils.clamp(pos.z, maxNorthReach, MUZAN_TUNNEL_BOUNDS.maxZ - radius);

    // Prevent clipping through giant door jambs when walking into K+ chamber
    if (pos.z < MUZAN_TUNNEL_DOOR_Z + 0.9 && Math.abs(pos.x) > 2.68) {
      pos.x = Math.sign(pos.x) * 2.68;
    }
  }

  public isAtSurfaceEntranceThreshold(playerPos: THREE.Vector3): boolean {
    if (playerPos.y > 1.8) return false;
    const dx = playerPos.x - MUZAN_TUNNEL_ENTRANCE_POS.x;
    const dz = playerPos.z - (MUZAN_TUNNEL_ENTRANCE_POS.z - 0.15);
    return dx * dx + dz * dz <= 2.35 * 2.35;
  }

  public isAtExitThreshold(playerPos: THREE.Vector3): boolean {
    const dx = playerPos.x - MUZAN_TUNNEL_EXIT_POS.x;
    const dz = playerPos.z - MUZAN_TUNNEL_EXIT_POS.z;
    return dx * dx + dz * dz <= 1.85 * 1.85;
  }

  public isAtKPlusGateThreshold(playerPos: THREE.Vector3): boolean {
    if (!IS_DEVELOPER_TEST_MODE && !this.doorUnlocked) return false;
    const dx = playerPos.x - MUZAN_K_PLUS_PORTAL_POS.x;
    const dz = playerPos.z - MUZAN_K_PLUS_PORTAL_POS.z;
    return dx * dx + dz * dz <= 2.25 * 2.25;
  }

  public getCityPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dx = playerPos.x - MUZAN_TUNNEL_ENTRANCE_POS.x;
    const dz = playerPos.z - MUZAN_TUNNEL_ENTRANCE_POS.z;
    if (dx * dx + dz * dz <= 5.4 * 5.4) {
      return {
        id: 'muzan-tunnel-enter',
        kind: 'muzan_tunnel_enter',
        labelAr: 'اضغط F · دخول النفق السري تحت KIRO CITY',
        sublabelAr: 'يحميه الحارس موزان (S-RANK) أمام بوابة K+',
      };
    }
    return null;
  }

  public getTunnelPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dxExit = playerPos.x - MUZAN_TUNNEL_EXIT_POS.x;
    const dzExit = playerPos.z - MUZAN_TUNNEL_EXIT_POS.z;
    if (dxExit * dxExit + dzExit * dzExit <= 4.0 * 4.0) {
      return {
        id: 'muzan-tunnel-exit',
        kind: 'muzan_tunnel_exit',
        labelAr: 'اضغط F · الخروج إلى KIRO CITY',
        sublabelAr: 'العودة إلى منطقة الزعماء',
      };
    }

    if (IS_DEVELOPER_TEST_MODE || this.doorUnlocked) {
      const dxGate = playerPos.x - MUZAN_K_PLUS_PORTAL_POS.x;
      const dzGate = playerPos.z - MUZAN_K_PLUS_PORTAL_POS.z;
      if (dxGate * dxGate + dzGate * dzGate <= 6.2 * 6.2) {
        return {
          id: 'k-plus-gate-enter',
          kind: 'k_plus_gate_enter',
          labelAr: 'اضغط F · دخول بوابة K+',
          sublabelAr: 'الطريق مفتوح — واجه زعيم بوابة K+ المنفصل',
        };
      }
    } else if (playerPos.z <= MUZAN_TUNNEL_DOOR_Z + 4.4 && Math.abs(playerPos.x) <= 5.2) {
      return {
        id: 'k-plus-gate-sealed',
        kind: 'k_plus_gate_sealed',
        labelAr: 'الباب الضخم مختوم · اهزم موزان (S-RANK) أولاً',
        sublabelAr: 'عند هزيمة حارس النفق يُفتح الطريق إلى بوابة K+',
      };
    }
    return null;
  }

  public dispose(): void {
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}
