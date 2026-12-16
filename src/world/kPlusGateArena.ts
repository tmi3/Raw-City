import * as THREE from 'three';
import { ActivePromptInfo, BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import { GojoDomainOverride } from './gojoVoidArena';

// Isolated K+ Gate Boss Dimension (y = -362, z = -1520), completely separate from Muzan (S-RANK Guard)
export const K_PLUS_ARENA_CENTER = new THREE.Vector3(0, -362, -1520);
export const K_PLUS_ARENA_RADIUS = 26.5;
export const K_PLUS_ARENA_FLOOR_Y = -362;
export const K_PLUS_ARENA_ENTRY_SPAWN = new THREE.Vector3(0, K_PLUS_ARENA_FLOOR_Y + 0.12, -1502);
export const K_PLUS_ARENA_EXIT_POS = new THREE.Vector3(0, K_PLUS_ARENA_FLOOR_Y, -1496.5);
export const K_PLUS_BOSS_SPAWN = new THREE.Vector3(0, K_PLUS_ARENA_FLOOR_Y, -1530);

export const K_PLUS_ARENA_BOUNDS = {
  minX: -26,
  maxX: 26,
  minZ: -1546,
  maxZ: -1494,
} as const;

export const K_PLUS_BOSS_MAX_HP = 1_800_000;
export const K_PLUS_BOSS_XP_REWARD = 1_250;
export const K_PLUS_BOSS_COINS_REWARD = 12_000;
export const K_PLUS_BOSS_SHARDS_REWARD = 35;
export const K_PLUS_RESPAWN_DELAY_SEC = 10.0;

export interface KPlusBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string, knockDir?: THREE.Vector3) => void;
  onCrimsonBurst?: (pos: THREE.Vector3, radius: number, colorHex?: number) => void;
  onSwordSlash?: (pos: THREE.Vector3, yaw: number) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'sword' | 'slam' | 'dash' | 'phase' | 'impact') => void;
}

type KPlusMoveState =
  | 'idle'
  | 'chase'
  | 'cleave_windup'
  | 'cleave_strike'
  | 'nova_windup'
  | 'nova_burst'
  | 'rift_dash_windup'
  | 'rift_dash_strike';

export interface KPlusOverlordRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  haloRing: THREE.Mesh;
  swordGroup: THREE.Group;
  setFlash: (t: number) => void;
  dispose: () => void;
}

function createKPlusFloorSealTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(c, c, size * 0.06, c, c, size * 0.48);
  bg.addColorStop(0, 'rgba(136, 19, 55, 0.72)');
  bg.addColorStop(0.5, 'rgba(30, 6, 18, 0.85)');
  bg.addColorStop(0.9, 'rgba(225, 29, 72, 0.65)');
  bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 164, 175, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffe4e6';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('K+ GATE', c, c - 14);
  ctx.fillStyle = '#fda4af';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('CRIMSON SOVEREIGN', c, c + 30);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildKPlusOverlordRig(): KPlusOverlordRig {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const obsidianArmorMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x160c14,
      roughness: 0.28,
      metalness: 0.84,
      clearcoat: 0.36,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.45,
    }),
  );
  const crimsonTrimMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: new THREE.Color(0x9f1239),
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.48,
      toneMapped: false,
    }),
  );
  const goldTrimMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.9,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.5,
    }),
  );
  const cloakMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: 0x2b0915,
      roughness: 0.64,
      metalness: 0.14,
      sheen: 0.5,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xbe123c),
      side: THREE.DoubleSide,
    }),
  );
  const flashables = [obsidianArmorMat, crimsonTrimMat];

  const hips = new THREE.Group();
  hips.position.y = 1.48;
  root.add(hips);

  const pelvis = new THREE.Mesh(regG(new THREE.BoxGeometry(0.68, 0.32, 0.42)), obsidianArmorMat);
  hips.add(pelvis);

  const torso = new THREE.Group();
  torso.position.y = 0.22;
  hips.add(torso);

  const chest = new THREE.Mesh(regG(new THREE.BoxGeometry(0.92, 0.92, 0.54)), obsidianArmorMat);
  chest.position.y = 0.46;
  chest.castShadow = true;
  torso.add(chest);

  const chestCore = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.18, 0)), crimsonTrimMat);
  chestCore.position.set(0, 0.54, 0.28);
  torso.add(chestCore);

  // Astral sovereign halo floating behind shoulders
  const haloRing = new THREE.Mesh(regG(new THREE.TorusGeometry(0.95, 0.055, 10, 36)), crimsonTrimMat);
  haloRing.position.set(0, 0.95, -0.34);
  torso.add(haloRing);

  // Flowing royal cloak
  const cloak = new THREE.Mesh(regG(new THREE.PlaneGeometry(1.15, 1.85)), cloakMat);
  cloak.position.set(0, -0.05, -0.32);
  cloak.rotation.x = 0.14;
  torso.add(cloak);

  const head = new THREE.Group();
  head.position.set(0, 1.02, 0);
  torso.add(head);

  const helm = new THREE.Mesh(regG(new THREE.BoxGeometry(0.46, 0.5, 0.48)), obsidianArmorMat);
  helm.position.y = 0.24;
  head.add(helm);

  const visor = new THREE.Mesh(regG(new THREE.BoxGeometry(0.38, 0.1, 0.08)), crimsonTrimMat);
  visor.position.set(0, 0.26, 0.24);
  head.add(visor);

  // Twin Sovereign Crown Horns
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(regG(new THREE.ConeGeometry(0.08, 0.52, 6)), goldTrimMat);
    horn.position.set(side * 0.22, 0.62, 0.04);
    horn.rotation.z = -side * 0.28;
    head.add(horn);
  }

  // Shoulders & Arms
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.66, 0.84, 0);
  torso.add(leftShoulder);
  const lPauldron = new THREE.Mesh(regG(new THREE.BoxGeometry(0.42, 0.36, 0.46)), obsidianArmorMat);
  const lArm = new THREE.Mesh(regG(new THREE.BoxGeometry(0.24, 0.86, 0.26)), obsidianArmorMat);
  lArm.position.y = -0.45;
  leftShoulder.add(lPauldron, lArm);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.66, 0.84, 0);
  torso.add(rightShoulder);
  const rPauldron = new THREE.Mesh(regG(new THREE.BoxGeometry(0.42, 0.36, 0.46)), obsidianArmorMat);
  const rArm = new THREE.Mesh(regG(new THREE.BoxGeometry(0.24, 0.86, 0.26)), obsidianArmorMat);
  rArm.position.y = -0.45;
  rightShoulder.add(rPauldron, rArm);

  // Massive K+ Crimson Sovereign Greatsword
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.84, 0.12);
  swordGroup.rotation.x = Math.PI * 0.35;
  const hilt = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8)), goldTrimMat);
  const guard = new THREE.Mesh(regG(new THREE.BoxGeometry(0.46, 0.09, 0.14)), goldTrimMat);
  guard.position.y = 0.22;
  const blade = new THREE.Mesh(regG(new THREE.BoxGeometry(0.14, 2.25, 0.06)), crimsonTrimMat);
  blade.position.y = 1.38;
  swordGroup.add(hilt, guard, blade);
  rightShoulder.add(swordGroup);

  // Legs
  const leftHip = new THREE.Group();
  leftHip.position.set(-0.22, -0.14, 0);
  hips.add(leftHip);
  const lLeg = new THREE.Mesh(regG(new THREE.BoxGeometry(0.28, 1.32, 0.32)), obsidianArmorMat);
  lLeg.position.y = -0.66;
  leftHip.add(lLeg);

  const rightHip = new THREE.Group();
  rightHip.position.set(0.22, -0.14, 0);
  hips.add(rightHip);
  const rLeg = new THREE.Mesh(regG(new THREE.BoxGeometry(0.28, 1.32, 0.32)), obsidianArmorMat);
  rLeg.position.y = -0.66;
  rightHip.add(rLeg);

  root.scale.setScalar(1.22);

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder,
    rightShoulder,
    leftHip,
    rightHip,
    haloRing,
    swordGroup,
    setFlash: (t: number) => {
      const em = t > 0 ? 0xffffff : 0x000000;
      for (const m of flashables) {
        if (m === obsidianArmorMat) {
          m.emissive.setHex(em);
          m.emissiveIntensity = t * 0.7;
        }
      }
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export class KPlusGateArena {
  public readonly root = new THREE.Group();
  private readonly rig: KPlusOverlordRig;
  private readonly sealTex: THREE.CanvasTexture;
  private readonly sealMesh: THREE.Mesh;
  private readonly exitRing: THREE.Mesh;
  private readonly exitOrb: THREE.Mesh;
  private readonly novaMesh: THREE.Mesh;
  private readonly novaMat: THREE.MeshBasicMaterial;
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = K_PLUS_BOSS_MAX_HP;
  private readonly maxHp = K_PLUS_BOSS_MAX_HP;
  private readonly pos = new THREE.Vector3().copy(K_PLUS_BOSS_SPAWN);
  private yaw = 0;

  private state: KPlusMoveState = 'idle';
  private stateTimer = 0;
  private attackCooldown = 0.9;
  private novaCooldown = 4.8;
  private dashCooldown = 6.2;
  private strikeHitApplied = false;
  private novaHitApplied = false;
  private dashHitApplied = false;
  private phase2Done = false;
  private phase3Done = false;
  private awakeningTimer = 0;
  private defeatedTimer = 0;
  private hitFlashTimer = 0;
  private animTime = 0;
  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private readonly _scratchKnock = new THREE.Vector3();
  private readonly _scratchVec = new THREE.Vector3();
  private domainOverride: GojoDomainOverride | null = null;

  constructor() {
    this.root.visible = false;
    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };

    const floorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x110912,
        roughness: 0.85,
        metalness: 0.22,
      }),
    );
    const pillarMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1e0e18,
        roughness: 0.65,
        metalness: 0.42,
      }),
    );
    const glowMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 2.0,
        roughness: 0.2,
        toneMapped: false,
      }),
    );

    const floor = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(K_PLUS_ARENA_RADIUS + 1.4, K_PLUS_ARENA_RADIUS + 2, 1.2, 48)),
      floorMat,
    );
    floor.position.set(K_PLUS_ARENA_CENTER.x, K_PLUS_ARENA_FLOOR_Y - 0.6, K_PLUS_ARENA_CENTER.z);
    floor.receiveShadow = true;
    this.root.add(floor);

    this.sealTex = createKPlusFloorSealTexture(512);
    this.sealMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(10.5, 48)),
      regM(
        new THREE.MeshBasicMaterial({
          map: this.sealTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      ),
    );
    this.sealMesh.rotation.x = -Math.PI / 2;
    this.sealMesh.position.set(K_PLUS_ARENA_CENTER.x, K_PLUS_ARENA_FLOOR_Y + 0.025, K_PLUS_ARENA_CENTER.z);
    this.root.add(this.sealMesh);

    // 8 Monolithic K+ Crimson Obelisks around the arena perimeter
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = K_PLUS_ARENA_CENTER.x + Math.cos(a) * (K_PLUS_ARENA_RADIUS - 0.8);
      const pz = K_PLUS_ARENA_CENTER.z + Math.sin(a) * (K_PLUS_ARENA_RADIUS - 0.8);
      const obelisk = new THREE.Mesh(regG(new THREE.BoxGeometry(1.5, 11.5, 1.5)), pillarMat);
      obelisk.position.set(px, K_PLUS_ARENA_FLOOR_Y + 5.75, pz);
      const crystal = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.65, 0)), glowMat);
      crystal.position.set(px, K_PLUS_ARENA_FLOOR_Y + 12.2, pz);
      this.root.add(obelisk, crystal);
    }

    // South Exit Portal back to Secret Tunnel
    const exitGroup = new THREE.Group();
    exitGroup.position.copy(K_PLUS_ARENA_EXIT_POS);
    this.exitRing = new THREE.Mesh(
      regG(new THREE.TorusGeometry(1.65, 0.12, 14, 42)),
      regM(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x0284c7),
          emissiveIntensity: 1.9,
          toneMapped: false,
        }),
      ),
    );
    this.exitRing.position.y = 2.2;
    this.exitOrb = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.48, 32)),
      regM(
        new THREE.MeshBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.exitOrb.position.y = 2.2;
    exitGroup.add(this.exitRing, this.exitOrb);
    this.root.add(exitGroup);

    const light = new THREE.PointLight(0xe11d48, 7.5, 58, 1.2);
    light.position.set(K_PLUS_ARENA_CENTER.x, K_PLUS_ARENA_FLOOR_Y + 12, K_PLUS_ARENA_CENTER.z);
    this.root.add(light);

    // K+ Boss Rig
    this.rig = buildKPlusOverlordRig();
    this.rig.root.position.copy(this.pos);
    this.root.add(this.rig.root);

    this.novaMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.novaMesh = new THREE.Mesh(regG(new THREE.RingGeometry(0.8, 1.05, 40)), this.novaMat);
    this.novaMesh.rotation.x = -Math.PI / 2;
    this.novaMesh.visible = false;
    this.root.add(this.novaMesh);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.novaMesh.visible = false;
    if (override) {
      this.rig.root.visible = this.status !== 'defeated';
    } else {
      this.rig.root.visible = this.root.visible && this.status !== 'defeated';
    }
  }

  public getBossRootObject(): THREE.Object3D {
    return this.rig.root;
  }

  public setZoneVisibility(visible: boolean): void {
    this.root.visible = visible;
    this.rig.root.visible = (visible || Boolean(this.domainOverride)) && this.status !== 'defeated';
  }

  public startArenaEncounter(): void {
    this.resetForRematch();
    this.status = 'awakening';
    this.awakeningTimer = 1.1;
    this.entranceBannerActive = true;
    this.phaseBannerAr = 'بوابة K+ · إمبراطور الهاوية القرمزية!';
    this.phaseBannerTimer = 2.8;
  }

  public resetForRematch(callbacks?: KPlusBossCallbacks): void {
    this.status = 'dormant';
    this.phase = 1;
    this.phase2Done = false;
    this.phase3Done = false;
    this.hp = this.maxHp;
    this.pos.copy(K_PLUS_BOSS_SPAWN);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 0.9;
    this.novaCooldown = 4.8;
    this.dashCooldown = 6.2;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.novaMesh.visible = false;
    this.rig.setFlash(0);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    this.rig.root.visible = this.root.visible || Boolean(this.domainOverride);
    callbacks?.onRespawned?.();
  }

  public getStatus(): BossStatus {
    return this.status;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public isFightable(): boolean {
    return this.status === 'fighting' || this.status === 'dormant';
  }

  public getCombatPosition(out = new THREE.Vector3()): THREE.Vector3 {
    return out.copy(this.pos);
  }

  public getYaw(): number {
    return this.yaw;
  }

  public setCombatPoseForDomain(pos: THREE.Vector3, yaw: number): void {
    this.pos.copy(pos);
    this.yaw = yaw;
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  public getCombatRadius(): number {
    return 1.6;
  }

  public getHudSnapshot(): BossHudSnapshot {
    return {
      bossId: 'k-plus-boss',
      status: this.status,
      nameEn: 'KAELOR · K+ GATE OVERLORD',
      nameAr: 'سيد بوابة K+ · الإمبراطور القرمزي',
      rankBadge: 'K+ RANK',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr:
        this.phase === 3
          ? 'K+ · الطور ٣ · كسوف السيادة المطلق'
          : this.phase === 2
            ? 'K+ · الطور ٢ · نصل القمر الدموي'
            : 'K+ · الطور ١ · حامي البوابة العليا',
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.entranceBannerActive,
      gateLocked: false,
      exitUnlocked: true,
    };
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks: KPlusBossCallbacks,
  ): number {
    if (this.status === 'defeated' || this.hp <= 0) return 0;

    if (this.status === 'dormant') {
      this.status = 'fighting';
      this.state = 'chase';
      this.yaw = Math.atan2(attackerPos.x - this.pos.x, attackerPos.z - this.pos.z);
    }

    const applied = Math.max(1, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - applied);
    this.hitFlashTimer = 0.14;
    this.rig.setFlash(1);

    const pct = this.hp / this.maxHp;
    if (!this.phase2Done && pct <= 0.55) {
      this.phase2Done = true;
      this.phase = 2;
      this.phaseBannerAr = 'سيد بوابة K+ يدخل الطور الثاني!';
      this.phaseBannerTimer = 2.6;
      this.novaCooldown = 0.2;
      callbacks.onAudioEvent?.('phase');
      callbacks.onCrimsonBurst?.(this.pos.clone(), 6.5, 0xf43f5e);
    } else if (!this.phase3Done && pct <= 0.25) {
      this.phase3Done = true;
      this.phase = 3;
      this.phaseBannerAr = 'الطور الأخير · كسوف بوابة K+!';
      this.phaseBannerTimer = 2.6;
      this.dashCooldown = 0.25;
      callbacks.onAudioEvent?.('phase');
      callbacks.onCrimsonBurst?.(this.pos.clone(), 8.0, 0xd946ef);
    }

    if (this.hp <= 0) {
      this.status = 'defeated';
      this.hp = 0;
      this.defeatedTimer = 0;
      this.novaMesh.visible = false;
      this.rig.root.visible = false;
      this.warningAr = null;
      this.phaseBannerAr = null;
      callbacks.onDefeated?.(this.pos.clone());
    }

    return applied;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: KPlusBossCallbacks,
  ): void {
    if (!this.root.visible && !this.domainOverride) return;
    this.animTime += dt;
    this.sealMesh.rotation.z = this.animTime * 0.22;
    this.exitRing.rotation.z = -this.animTime * 0.65;
    (this.exitOrb.material as THREE.MeshBasicMaterial).opacity =
      0.3 + Math.sin(this.animTime * 3.1) * 0.12;
    this.rig.haloRing.rotation.z = this.animTime * 1.1;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.rig.setFlash(this.hitFlashTimer / 0.14);
    }
    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.warningAr = null;
    }
    if (this.phaseBannerTimer > 0) {
      this.phaseBannerTimer -= dt;
      if (this.phaseBannerTimer <= 0) {
        this.phaseBannerAr = null;
        this.entranceBannerActive = false;
      }
    }

    if (this.status === 'defeated') {
      if (!this.domainOverride) {
        this.defeatedTimer += dt;
        if (this.defeatedTimer >= K_PLUS_RESPAWN_DELAY_SEC) {
          this.resetForRematch(callbacks);
        }
      }
      return;
    }

    if (this.status === 'dormant') {
      this.rig.hips.position.y = 1.48 + Math.sin(this.animTime * 2) * 0.04;
      if (playerAlive && (this.domainOverride || playerPos.z < K_PLUS_ARENA_EXIT_POS.z - 5.5)) {
        this.status = 'awakening';
        this.awakeningTimer = 1.05;
        this.entranceBannerActive = true;
        this.phaseBannerAr = 'إمبراطور بوابة K+ يستيقظ لمواجهتك!';
        this.phaseBannerTimer = 2.6;
        callbacks.onAudioEvent?.('phase');
      }
      return;
    }

    if (this.status === 'awakening') {
      this.awakeningTimer -= dt;
      this.rig.hips.position.y = 1.48 + Math.sin(this.animTime * 6) * 0.08;
      if (this.awakeningTimer <= 0) {
        this.status = 'fighting';
        this.state = 'chase';
      }
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.novaCooldown = Math.max(0, this.novaCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    const targetPos =
      shadowTargetPos &&
      Math.hypot(shadowTargetPos.x - this.pos.x, shadowTargetPos.z - this.pos.z) + 1.2 <
        Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z)
        ? shadowTargetPos
        : playerPos;

    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * (1 - Math.exp(-10 * dt));

    if (this.state === 'cleave_windup') {
      this.stateTimer -= dt;
      this.rig.rightShoulder.rotation.set(-1.35, 0, -0.35);
      if (this.stateTimer <= 0) {
        this.state = 'cleave_strike';
        this.stateTimer = 0.34;
        this.strikeHitApplied = false;
        callbacks.onAudioEvent?.('sword');
        callbacks.onSwordSlash?.(this.pos.clone(), this.yaw);
      }
    } else if (this.state === 'cleave_strike') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.34;
      this.rig.rightShoulder.rotation.set(-1.35 + p * 2.2, 0, -0.35);
      if (!this.strikeHitApplied && p >= 0.45) {
        this.strikeHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 4.35) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(640 + this.phase * 120, 'نصل إمبراطور بوابة K+!', this._scratchKnock);
          callbacks.onAudioEvent?.('impact');
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCooldown = this.phase >= 2 ? 0.9 : 1.3;
      }
    } else if (this.state === 'nova_windup') {
      const floorY = this.domainOverride ? this.domainOverride.floorY : K_PLUS_ARENA_FLOOR_Y;
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.85;
      this.novaMesh.visible = !this.domainOverride;
      this.novaMesh.position.set(this.pos.x, floorY + 0.06, this.pos.z);
      this.novaMesh.scale.setScalar(1 + p * 5.2);
      this.novaMat.opacity = 0.25 + p * 0.55;
      if (this.stateTimer <= 0) {
        this.state = 'nova_burst';
        this.stateTimer = 0.45;
        this.novaHitApplied = false;
        callbacks.onAudioEvent?.('slam');
        callbacks.onCrimsonBurst?.(this.pos.clone(), 6.8, 0xf43f5e);
      }
    } else if (this.state === 'nova_burst') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.45;
      this.novaMesh.scale.setScalar(5.8 + p * 2.5);
      this.novaMat.opacity = (1 - p) * 0.88;
      if (!this.novaHitApplied && p >= 0.2) {
        this.novaHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 6.8) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(840 + this.phase * 150, 'انفجار سيادة K+!', this._scratchKnock);
        }
      }
      if (this.stateTimer <= 0) {
        this.novaMesh.visible = false;
        this.state = 'chase';
        this.novaCooldown = this.phase >= 3 ? 4.4 : 6.2;
      }
    } else if (this.state === 'rift_dash_windup') {
      const floorY = this.domainOverride ? this.domainOverride.floorY : K_PLUS_ARENA_FLOOR_Y;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const fx = Math.sin(this.yaw);
        const fz = Math.cos(this.yaw);
        this.pos.set(targetPos.x - fx * 2.1, floorY, targetPos.z - fz * 2.1);
        this.clampToArena();
        this.state = 'rift_dash_strike';
        this.stateTimer = 0.3;
        this.dashHitApplied = false;
        callbacks.onAudioEvent?.('dash');
        callbacks.onSwordSlash?.(this.pos.clone(), this.yaw);
      }
    } else if (this.state === 'rift_dash_strike') {
      this.stateTimer -= dt;
      if (!this.dashHitApplied) {
        this.dashHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 3.8) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(720 + this.phase * 130, 'اندفاع صدع K+!', this._scratchKnock);
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.dashCooldown = this.phase >= 2 ? 5.2 : 7.0;
      }
    } else {
      const speed = this.phase >= 2 ? 6.6 : 5.4;
      if (dist > 2.8) {
        this.pos.x += Math.sin(this.yaw) * speed * dt;
        this.pos.z += Math.cos(this.yaw) * speed * dt;
      }
      const stride = this.animTime * 8;
      this.rig.leftHip.rotation.x = dist > 2.8 ? Math.sin(stride) * 0.42 : 0;
      this.rig.rightHip.rotation.x = dist > 2.8 ? -Math.sin(stride) * 0.42 : 0;
      this.rig.rightShoulder.rotation.set(-0.35 + Math.sin(this.animTime * 2) * 0.08, 0, -0.2);

      if (this.novaCooldown <= 0 && dist <= 7.2) {
        this.state = 'nova_windup';
        this.stateTimer = 0.85;
        this.warningAr = 'تحذير: موجة انفجار سيادة K+!';
        this.warningTimer = 1.0;
      } else if (this.dashCooldown <= 0 && dist >= 5.5 && dist <= 18) {
        this.state = 'rift_dash_windup';
        this.stateTimer = 0.42;
        this.warningAr = 'تحذير: اندفاع صدع K+ الخاطف!';
        this.warningTimer = 0.8;
      } else if (this.attackCooldown <= 0 && dist <= 4.1) {
        this.state = 'cleave_windup';
        this.stateTimer = 0.34;
      }
    }

    this.clampToArena();
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  private clampToArena(): void {
    const center = this.domainOverride ? this.domainOverride.center : K_PLUS_ARENA_CENTER;
    const floorY = this.domainOverride ? this.domainOverride.floorY : K_PLUS_ARENA_FLOOR_Y;
    const maxR = this.domainOverride
      ? Math.max(4, this.domainOverride.radius - 2.0)
      : K_PLUS_ARENA_RADIUS - 2.2;
    const dx = this.pos.x - center.x;
    const dz = this.pos.z - center.z;
    const dSq = dx * dx + dz * dz;
    if (dSq > maxR * maxR) {
      const d = Math.sqrt(dSq);
      this.pos.x = center.x + (dx / d) * maxR;
      this.pos.z = center.z + (dz / d) * maxR;
    }
    this.pos.y = floorY;
  }

  public resolveArenaConstraints(pos: THREE.Vector3, radius = 0.4): void {
    const dx = pos.x - K_PLUS_ARENA_CENTER.x;
    const dz = pos.z - K_PLUS_ARENA_CENTER.z;
    const maxR = K_PLUS_ARENA_RADIUS - radius - 0.6;
    const dSq = dx * dx + dz * dz;
    if (dSq > maxR * maxR) {
      const d = Math.sqrt(dSq);
      pos.x = K_PLUS_ARENA_CENTER.x + (dx / d) * maxR;
      pos.z = K_PLUS_ARENA_CENTER.z + (dz / d) * maxR;
    }
  }

  public isAtExitThreshold(playerPos: THREE.Vector3): boolean {
    const dx = playerPos.x - K_PLUS_ARENA_EXIT_POS.x;
    const dz = playerPos.z - K_PLUS_ARENA_EXIT_POS.z;
    return dx * dx + dz * dz <= 1.95 * 1.95;
  }

  public getArenaExitPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const dx = playerPos.x - K_PLUS_ARENA_EXIT_POS.x;
    const dz = playerPos.z - K_PLUS_ARENA_EXIT_POS.z;
    if (dx * dx + dz * dz <= 4.2 * 4.2) {
      return {
        id: 'k-plus-gate-exit',
        kind: 'k_plus_gate_exit',
        labelAr: 'اضغط F · الخروج من بوابة K+',
        sublabelAr: 'العودة إلى النفق السري تحت KIRO CITY',
      };
    }
    return null;
  }

  public dispose(): void {
    this.rig.dispose();
    this.sealTex.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
