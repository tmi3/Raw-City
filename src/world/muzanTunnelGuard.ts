import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import { createMuzanGuardRig, MuzanGuardRig } from './muzanGuardModel';
import { CollisionWorld } from './physics';
import type { GojoDomainOverride } from './gojoVoidArena';

export const MUZAN_ARENA_CENTER = { x: 0, y: -304, z: -1258 } as const;
export const MUZAN_ARENA_RADIUS = 6.2;
export const MUZAN_ARENA_FLOOR_Y = -304;
export const MUZAN_BOSS_MAX_HP = 250_000_000;
export const MUZAN_XP_REWARD = 5000;
export const MUZAN_SHADOW_SHARDS_REWARD = 20;
export const MUZAN_BOOST_DURATION_SEC = 600;
export const MUZAN_RESPAWN_DELAY_SEC = 20.0;

export interface MuzanTunnelGuardCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string, knockDir?: THREE.Vector3) => void;
  onCrimsonBurst?: (pos: THREE.Vector3, radius?: number) => void;
  onWhipSlash?: (pos: THREE.Vector3, yaw: number) => void;
  onTendrilEruption?: (pos: THREE.Vector3, radius: number) => void;
  onFlashStep?: (fromPos: THREE.Vector3, toPos: THREE.Vector3) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'whip' | 'surge' | 'dash' | 'impact' | 'phase') => void;
}

type MuzanMoveState =
  | 'idle'
  | 'chase'
  | 'whip_windup'
  | 'whip_flurry'
  | 'melee_combo_windup'
  | 'melee_combo'
  | 'coiled_rush_windup'
  | 'coiled_rush'
  | 'body_whip_cyclone'
  | 'tendril_windup'
  | 'tendril_surge'
  | 'flash_windup'
  | 'flash_strike'
  | 'shockwave_cast';

/**
 * Generates an obsidian & crimson S-RANK ritual seal texture for the Tunnel Guard's pad.
 * Strictly marks S-RANK ONLY — never K+.
 */
function createSRankSealTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  const bg = ctx.createRadialGradient(c, c, size * 0.08, c, c, size * 0.49);
  bg.addColorStop(0, 'rgba(95, 10, 26, 0.72)');
  bg.addColorStop(0.55, 'rgba(30, 8, 16, 0.86)');
  bg.addColorStop(0.88, 'rgba(136, 19, 55, 0.78)');
  bg.addColorStop(1, 'rgba(10, 6, 10, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(c, c, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8-point crimson demon-moon geometric star
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.52)';
  ctx.lineWidth = 2.2;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    const rot = pass * (Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      const x = c + Math.cos(a) * size * 0.35;
      const y = c + Math.sin(a) * size * 0.35;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Crisp S-RANK crest label (strictly S-RANK)
  ctx.fillStyle = '#fecdd3';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S-RANK', c, c - 14);
  ctx.fillStyle = '#fb7185';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TUNNEL GUARD', c, c + 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTendrilTelegraphTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(c, c, size * 0.05, c, c, size * 0.48);
  grad.addColorStop(0, 'rgba(225, 29, 72, 0.14)');
  grad.addColorStop(0.7, 'rgba(190, 18, 60, 0.48)');
  grad.addColorStop(0.95, 'rgba(251, 113, 133, 0.92)');
  grad.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.45, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class MuzanTunnelGuardBoss {
  public readonly arenaGroup = new THREE.Group();
  public readonly bossGroup = new THREE.Group();
  private readonly rig: MuzanGuardRig;
  private readonly sealTex: THREE.CanvasTexture;
  private readonly telegraphTex: THREE.CanvasTexture;
  private readonly sealMesh: THREE.Mesh;
  private readonly sealMat: THREE.MeshBasicMaterial;
  private readonly telegraphMesh: THREE.Mesh;
  private readonly telegraphMat: THREE.MeshBasicMaterial;
  private readonly shockwaveMesh: THREE.Mesh;
  private readonly shockwaveMat: THREE.MeshBasicMaterial;
  private readonly spikeGroup = new THREE.Group();
  private readonly spikeMeshes: THREE.Mesh[] = [];
  private readonly dashLineMesh: THREE.Mesh;
  private readonly dashLineMat: THREE.MeshBasicMaterial;

  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = MUZAN_BOSS_MAX_HP;
  private readonly maxHp = MUZAN_BOSS_MAX_HP;
  private readonly pos = new THREE.Vector3(
    MUZAN_ARENA_CENTER.x,
    MUZAN_ARENA_FLOOR_Y,
    MUZAN_ARENA_CENTER.z,
  );
  private yaw = 0;

  private state: MuzanMoveState = 'idle';
  private stateTimer = 0;
  private attackCooldown = 0.85;
  private tendrilCooldown = 4.2;
  private flashCooldown = 5.4;
  private shockwaveCooldown = 8.0;
  private rushCooldown = 3.8;
  private cycloneCooldown = 6.2;
  private whipStep = 0;
  private meleeStep = 0;
  private meleePatternToggle = 0;
  private whipHitApplied = false;
  private meleeHitApplied = false;
  private rushHitApplied = false;
  private cycloneHitApplied = false;
  private tendrilHitApplied = false;
  private flashHitApplied = false;
  private shockwaveHitApplied = false;
  private spikeFadeTimer = 0;

  private awakeningTimer = 0;
  private defeatedTimer = 0;
  private hitFlashTimer = 0;
  private animTime = 0;
  private phase2Triggered = false;

  private warningAr: string | null = null;
  private domainOverride: GojoDomainOverride | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private readonly surgeTarget = new THREE.Vector3();
  private readonly flashDest = new THREE.Vector3();
  private readonly _scratchVec = new THREE.Vector3();
  private readonly _scratchKnock = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene, _physics: CollisionWorld) {
    this.sealTex = createSRankSealTexture(512);
    this.telegraphTex = createTendrilTelegraphTexture(256);

    this.rig = createMuzanGuardRig();
    this.rig.root.scale.setScalar(1.08);
    this.bossGroup.add(this.rig.root);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    this.scene.add(this.bossGroup);

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposablesGeo.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.disposablesMat.push(m);
      return m;
    };

    // Obsidian S-RANK guard pad inside the underground tunnel right before the Giant K+ Door
    this.arenaGroup.position.set(MUZAN_ARENA_CENTER.x, MUZAN_ARENA_FLOOR_Y, MUZAN_ARENA_CENTER.z);

    const baseStoneMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x18131a,
        roughness: 0.86,
        metalness: 0.14,
      }),
    );
    const rimMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x2b121b,
        emissive: new THREE.Color(0x6b0d20),
        emissiveIntensity: 0.4,
        roughness: 0.48,
        metalness: 0.35,
      }),
    );
    const crystalMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 1.9,
        roughness: 0.2,
        metalness: 0.3,
        toneMapped: false,
      }),
    );

    const padDisc = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(MUZAN_ARENA_RADIUS, MUZAN_ARENA_RADIUS + 0.32, 0.08, 44)),
      baseStoneMat,
    );
    padDisc.position.y = 0.02;
    padDisc.receiveShadow = true;
    this.arenaGroup.add(padDisc);

    const outerRim = new THREE.Mesh(
      regG(new THREE.TorusGeometry(MUZAN_ARENA_RADIUS - 0.08, 0.1, 10, 48)),
      rimMat,
    );
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.06;
    this.arenaGroup.add(outerRim);

    this.sealMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.sealTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.sealMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(MUZAN_ARENA_RADIUS - 0.5, 44)),
      this.sealMat,
    );
    this.sealMesh.rotation.x = -Math.PI / 2;
    this.sealMesh.position.y = 0.055;
    this.arenaGroup.add(this.sealMesh);

    // 4 compact perimeter rune markers flanking the tunnel pad
    const bollardGeo = regG(new THREE.CylinderGeometry(0.2, 0.28, 0.62, 8));
    const crystalGeo = regG(new THREE.OctahedronGeometry(0.18, 0));
    const markerRadius = MUZAN_ARENA_RADIUS - 0.18;
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.25 + (i * Math.PI) / 2;
      const ox = Math.cos(ang) * markerRadius;
      const oz = Math.sin(ang) * markerRadius;

      const bollard = new THREE.Mesh(bollardGeo, baseStoneMat);
      bollard.position.set(ox, 0.31, oz);
      bollard.castShadow = true;
      bollard.receiveShadow = true;

      const gem = new THREE.Mesh(crystalGeo, crystalMat);
      gem.position.set(ox, 0.8, oz);
      this.arenaGroup.add(bollard, gem);
    }

    this.scene.add(this.arenaGroup);

    // Biokinesis tendril surge telegraph ring
    this.telegraphMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.telegraphTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.telegraphMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(3.2, 32)),
      this.telegraphMat,
    );
    this.telegraphMesh.rotation.x = -Math.PI / 2;
    this.telegraphMesh.position.y = MUZAN_ARENA_FLOOR_Y + 0.05;
    this.telegraphMesh.visible = false;
    this.scene.add(this.telegraphMesh);

    // Biokinesis erupting ground blood-spikes
    const spikeGeo = regG(new THREE.ConeGeometry(0.16, 2.2, 6));
    const spikeMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x5c0918,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 1.85,
        roughness: 0.28,
        metalness: 0.22,
        toneMapped: false,
      }),
    );
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(spikeGeo, spikeMat);
      const ang = (i / 12) * Math.PI * 2;
      const dist = i % 2 === 0 ? 0.85 : 2.15;
      m.position.set(Math.cos(ang) * dist, 0.9, Math.sin(ang) * dist);
      m.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.18;
      m.rotation.y = ang;
      this.spikeGroup.add(m);
      this.spikeMeshes.push(m);
    }
    this.spikeGroup.visible = false;
    this.scene.add(this.spikeGroup);

    // Blood Moon shockwave ring
    this.shockwaveMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.shockwaveMesh = new THREE.Mesh(
      regG(new THREE.RingGeometry(0.75, 1.0, 36)),
      this.shockwaveMat,
    );
    this.shockwaveMesh.rotation.x = -Math.PI / 2;
    this.shockwaveMesh.position.y = MUZAN_ARENA_FLOOR_Y + 0.06;
    this.shockwaveMesh.visible = false;
    this.scene.add(this.shockwaveMesh);

    // Flash-step crimson dash line
    this.dashLineMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.dashLineMesh = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(0.95, 5.2)),
      this.dashLineMat,
    );
    this.dashLineMesh.rotation.x = -Math.PI / 2;
    this.dashLineMesh.visible = false;
    this.scene.add(this.dashLineMesh);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.telegraphMesh.visible = false;
    this.spikeGroup.visible = false;
    this.shockwaveMesh.visible = false;
    this.dashLineMesh.visible = false;
    if (override) {
      this.bossGroup.visible = this.isAlive();
    } else {
      this.bossGroup.visible = this.arenaGroup.visible && this.status !== 'defeated';
    }
  }

  public setVisible(visible: boolean): void {
    this.arenaGroup.visible = visible;
    this.bossGroup.visible = (visible || Boolean(this.domainOverride)) && this.status !== 'defeated';
    if (!visible && !this.domainOverride) {
      this.telegraphMesh.visible = false;
      this.spikeGroup.visible = false;
      this.shockwaveMesh.visible = false;
      this.dashLineMesh.visible = false;
    }
  }

  public getStatus(): BossStatus {
    return this.status;
  }

  public isAlive(): boolean {
    return this.status !== 'defeated' && this.hp > 0;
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
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
  }

  public getCombatRadius(): number {
    return 1.1;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public isPlayerNearArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - MUZAN_ARENA_CENTER.x;
    const dz = playerPos.z - MUZAN_ARENA_CENTER.z;
    return Math.abs(playerPos.y - MUZAN_ARENA_FLOOR_Y) < 8 && dx * dx + dz * dz <= (MUZAN_ARENA_RADIUS + 26) ** 2;
  }

  public isPlayerInsideArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - MUZAN_ARENA_CENTER.x;
    const dz = playerPos.z - MUZAN_ARENA_CENTER.z;
    return Math.abs(playerPos.y - MUZAN_ARENA_FLOOR_Y) < 6 && dx * dx + dz * dz <= (MUZAN_ARENA_RADIUS + 14.0) ** 2;
  }

  public getRespawnRemainingSec(): number {
    if (this.status !== 'defeated') return 0;
    return Math.max(0, Math.ceil(MUZAN_RESPAWN_DELAY_SEC - this.defeatedTimer));
  }

  public getHudSnapshot(doorUnlocked = false): BossHudSnapshot {
    const phaseLabelAr =
      this.phase >= 2
        ? 'S-RANK · الطور ٢ · هيجان الدم الحيوي'
        : 'S-RANK · الطور ١ · حارس النفق';

    return {
      bossId: 'muzan-guard',
      status: this.status,
      nameEn: 'MUZAN KIBUTSUJI · S-RANK GUARD',
      nameAr: 'حارس النفق · موزان (S-RANK)',
      rankBadge: 'S-RANK',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr,
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.entranceBannerActive,
      gateLocked: !doorUnlocked,
      exitUnlocked: true,
    };
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks: MuzanTunnelGuardCallbacks,
  ): number {
    if (this.status === 'defeated' || this.hp <= 0) return 0;

    if (this.status === 'dormant') {
      this.beginAwakening(attackerPos, callbacks);
    }

    const applied = Math.max(1, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - applied);
    this.hitFlashTimer = 0.14;
    this.rig.setFlash(1.0);

    const pct = this.hp / this.maxHp;
    if (!this.phase2Triggered && pct <= 0.5) {
      this.phase2Triggered = true;
      this.phase = 2;
      this.phaseBannerAr = 'الطور الثاني · سياط الدم القرمزية (S-RANK)!';
      this.phaseBannerTimer = 2.6;
      this.shockwaveCooldown = 0.2;
      callbacks.onAudioEvent?.('phase');
      this._scratchVec.copy(this.pos).setY(this.pos.y + 1.2);
      callbacks.onCrimsonBurst?.(this._scratchVec, 4.6);
    }

    if (this.hp <= 0) {
      this.triggerDefeat(callbacks);
    }

    return applied;
  }

  private beginAwakening(
    playerPos: THREE.Vector3,
    callbacks: MuzanTunnelGuardCallbacks,
  ): void {
    this.status = 'awakening';
    this.awakeningTimer = 1.45;
    this.entranceBannerActive = true;
    this.phaseBannerAr = 'موزان: إذن... تجرؤ على تحدّيي؟';
    this.phaseBannerTimer = 3.2;
    this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    callbacks.onAudioEvent?.('phase');
    this._scratchVec.copy(this.pos).setY(this.pos.y + 1.4);
    callbacks.onCrimsonBurst?.(this._scratchVec, 4.2);
  }

  private triggerDefeat(callbacks: MuzanTunnelGuardCallbacks): void {
    this.status = 'defeated';
    this.hp = 0;
    this.defeatedTimer = 0;
    this.telegraphMesh.visible = false;
    this.spikeGroup.visible = false;
    this.shockwaveMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.bossGroup.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = null;
    callbacks.onDefeated?.(this.pos.clone());
  }

  private resetForRematch(callbacks: MuzanTunnelGuardCallbacks): void {
    this.status = 'dormant';
    this.phase = 1;
    this.phase2Triggered = false;
    this.hp = this.maxHp;
    this.pos.set(MUZAN_ARENA_CENTER.x, MUZAN_ARENA_FLOOR_Y, MUZAN_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 0.85;
    this.tendrilCooldown = 4.0;
    this.flashCooldown = 5.2;
    this.shockwaveCooldown = 7.5;
    this.rushCooldown = 3.8;
    this.cycloneCooldown = 6.2;
    this.meleeStep = 0;
    this.spikeFadeTimer = 0;
    this.warningAr = null;
    this.warningTimer = 0;
    this.phaseBannerAr = null;
    this.phaseBannerTimer = 0;
    this.entranceBannerActive = false;
    this.telegraphMesh.visible = false;
    this.spikeGroup.visible = false;
    this.shockwaveMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.rig.setFlash(0);
    this.rig.setTendrilAttack(0.15, 0, 0, 0.08, 0.08);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    this.bossGroup.visible = this.arenaGroup.visible || Boolean(this.domainOverride);
    callbacks.onRespawned?.();
  }

  public resetToDormant(): void {
    this.status = 'dormant';
    this.phase = 1;
    this.phase2Triggered = false;
    this.hp = this.maxHp;
    this.pos.set(MUZAN_ARENA_CENTER.x, MUZAN_ARENA_FLOOR_Y, MUZAN_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 0.85;
    this.tendrilCooldown = 4.0;
    this.flashCooldown = 5.2;
    this.shockwaveCooldown = 7.5;
    this.rushCooldown = 3.8;
    this.cycloneCooldown = 6.2;
    this.meleeStep = 0;
    this.spikeFadeTimer = 0;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.telegraphMesh.visible = false;
    this.spikeGroup.visible = false;
    this.shockwaveMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.rig.setFlash(0);
    this.rig.setTendrilAttack(0.15, 0, 0, 0.08, 0.08);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    this.bossGroup.visible = this.arenaGroup.visible || Boolean(this.domainOverride);
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: MuzanTunnelGuardCallbacks,
  ): void {
    if (!this.arenaGroup.visible && !this.domainOverride) return;
    this.animTime += dt;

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

    if (this.spikeFadeTimer > 0) {
      this.spikeFadeTimer -= dt;
      const frac = THREE.MathUtils.clamp(this.spikeFadeTimer / 0.85, 0, 1);
      for (let i = 0; i < this.spikeMeshes.length; i++) {
        this.spikeMeshes[i].scale.y = Math.max(0.05, Math.sin(frac * Math.PI * 0.5));
      }
      if (this.spikeFadeTimer <= 0) {
        this.spikeGroup.visible = false;
      }
    }

    this.sealMesh.rotation.z = this.animTime * 0.26;

    if (this.status === 'defeated') {
      if (!this.domainOverride) {
        this.defeatedTimer += dt;
        if (this.defeatedTimer >= MUZAN_RESPAWN_DELAY_SEC) {
          this.resetForRematch(callbacks);
        }
      }
      return;
    }

    const playerInside = playerAlive && (Boolean(this.domainOverride) || this.isPlayerInsideArena(playerPos));

    if (this.status === 'dormant') {
      this.rig.setAuraIntensity(0.45 + Math.sin(this.animTime * 2) * 0.08, this.animTime);
      this.rig.setTendrilAttack(0.14, this.animTime * 1.4, 0.1);
      this.updateDormantStance(dt);

      if (playerInside) {
        this.beginAwakening(playerPos, callbacks);
      }
      this.bossGroup.position.copy(this.pos);
      this.bossGroup.rotation.y = this.yaw;
      return;
    }

    if (this.status === 'awakening') {
      this.awakeningTimer -= dt;
      const p = 1 - Math.max(0, this.awakeningTimer) / 1.45;
      this.rig.setAuraIntensity(0.6 + p * 0.9, this.animTime);
      this.rig.setTendrilAttack(0.2 + p * 0.75, this.animTime * 4.5, p);

      // Composed fedora tip & coat flare
      this.rig.hips.position.y = 0.98 + Math.sin(p * Math.PI) * 0.06;
      this.rig.torso.rotation.x = -0.1 * Math.sin(p * Math.PI);
      this.rig.head.rotation.x = 0.16 * Math.sin(p * Math.PI);
      this.rig.rightShoulder.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, -0.25);
      this.rig.rightElbow.rotation.set(-1.1 * Math.sin(p * Math.PI), 0, 0);
      this.rig.coatCape.rotation.x = 0.25 + p * 0.35;
      this.rig.coatTailL.rotation.z = -0.14 - p * 0.22;
      this.rig.coatTailR.rotation.z = 0.14 + p * 0.22;

      if (this.awakeningTimer <= 0) {
        this.status = 'fighting';
        this.state = 'chase';
        this.rig.torso.rotation.x = 0;
        this.rig.head.rotation.x = 0;
      }
      this.bossGroup.position.copy(this.pos);
      this.bossGroup.rotation.y = this.yaw;
      return;
    }

    // Disengage cleanly if player retreats to south tunnel exit
    if (!this.domainOverride) {
      const distFromCenter = Math.hypot(
        playerPos.x - MUZAN_ARENA_CENTER.x,
        playerPos.z - MUZAN_ARENA_CENTER.z,
      );
      if (!playerAlive || distFromCenter > 42.0) {
        if (this.pos.distanceToSquared(this._scratchVec.set(MUZAN_ARENA_CENTER.x, MUZAN_ARENA_FLOOR_Y, MUZAN_ARENA_CENTER.z)) > 0.25) {
          const rx = MUZAN_ARENA_CENTER.x - this.pos.x;
          const rz = MUZAN_ARENA_CENTER.z - this.pos.z;
          const d = Math.max(0.01, Math.hypot(rx, rz));
          this.pos.x += (rx / d) * 4.8 * dt;
          this.pos.z += (rz / d) * 4.8 * dt;
          this.yaw = Math.atan2(rx, rz);
        }
        this.hp = Math.min(this.maxHp, this.hp + dt * 4000);
        if (distFromCenter > 46.0) {
          this.resetToDormant();
          return;
        }
        this.rig.setAuraIntensity(0.45, this.animTime);
        this.rig.setTendrilAttack(0.14, this.animTime * 1.4, 0);
        this.updateDormantStance(dt);
        this.bossGroup.position.copy(this.pos);
        this.bossGroup.rotation.y = this.yaw;
        return;
      }
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.tendrilCooldown = Math.max(0, this.tendrilCooldown - dt);
    this.flashCooldown = Math.max(0, this.flashCooldown - dt);
    this.shockwaveCooldown = Math.max(0, this.shockwaveCooldown - dt);
    this.rushCooldown = Math.max(0, this.rushCooldown - dt);
    this.cycloneCooldown = Math.max(0, this.cycloneCooldown - dt);

    const activeTarget =
      shadowTargetPos &&
      Math.hypot(shadowTargetPos.x - this.pos.x, shadowTargetPos.z - this.pos.z) + 0.9 <
        Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z)
        ? shadowTargetPos
        : playerPos;

    this.stepCombatAI(dt, activeTarget, playerPos, playerAlive, callbacks);
    this.clampToArena();
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
  }

  public tickRespawnWhileAway(dt: number, callbacks: MuzanTunnelGuardCallbacks): void {
    if (this.status !== 'defeated') return;
    this.defeatedTimer += dt;
    if (this.defeatedTimer >= MUZAN_RESPAWN_DELAY_SEC) {
      this.resetForRematch(callbacks);
    }
  }

  private updateDormantStance(dt: number): void {
    const breath = Math.sin(this.animTime * 1.9);
    this.rig.hips.position.y = 0.98 + breath * 0.015;
    this.rig.torso.rotation.set(0.03, Math.sin(this.animTime * 0.7) * 0.04, 0);
    this.rig.head.rotation.set(0.05 + breath * 0.03, Math.sin(this.animTime * 0.5) * 0.08, 0);
    this.rig.leftShoulder.rotation.set(0.06, 0, 0.14);
    this.rig.leftElbow.rotation.set(-0.22, 0, 0);
    this.rig.rightShoulder.rotation.set(-0.08, 0, -0.14);
    this.rig.rightElbow.rotation.set(-0.25, 0, 0);
    this.rig.leftHip.rotation.x = THREE.MathUtils.damp(this.rig.leftHip.rotation.x, -0.05, 8, dt);
    this.rig.rightHip.rotation.x = THREE.MathUtils.damp(this.rig.rightHip.rotation.x, 0.05, 8, dt);
    this.rig.leftKnee.rotation.x = THREE.MathUtils.damp(this.rig.leftKnee.rotation.x, 0.08, 8, dt);
    this.rig.rightKnee.rotation.x = THREE.MathUtils.damp(this.rig.rightKnee.rotation.x, 0.06, 8, dt);
    this.rig.coatCape.rotation.x = 0.12 + breath * 0.04;
    this.rig.coatTailL.rotation.z = -0.1;
    this.rig.coatTailR.rotation.z = 0.1;
  }

  private stepCombatAI(
    dt: number,
    targetPos: THREE.Vector3,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: MuzanTunnelGuardCallbacks,
  ): void {
    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);

    const faceSmooth = (rate: number) => {
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-rate * dt));
    };

    const auraLvl = this.phase >= 2 ? 1.15 : 0.78;
    this.rig.setAuraIntensity(auraLvl, this.animTime);

    // 1. CRIMSON BLOOD-WHIP FLURRY
    if (this.state === 'whip_windup') {
      this.stateTimer -= dt;
      faceSmooth(16);
      const p = 1 - Math.max(0, this.stateTimer) / 0.28;
      this.rig.torso.rotation.y = -0.35 * p;
      this.rig.rightShoulder.rotation.set(-0.9 * p, 0, -0.45);
      this.rig.leftShoulder.rotation.set(-0.6 * p, 0, 0.45);
      this.rig.setTendrilAttack(0.35 + p * 0.5, this.animTime * 8, p);
      if (this.stateTimer <= 0) {
        this.state = 'whip_flurry';
        this.stateTimer = 0.3;
        this.whipStep = 1;
        this.whipHitApplied = false;
        callbacks.onAudioEvent?.('whip');
        callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
      }
      return;
    }

    if (this.state === 'whip_flurry') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const dur = this.whipStep === 3 ? 0.34 : 0.26;
      const p = 1 - Math.max(0, this.stateTimer) / dur;
      const swing = Math.sin(p * Math.PI);
      const stepSign = this.whipStep % 2 === 1 ? 1 : -1;

      this.rig.torso.rotation.y = stepSign * swing * 0.68;
      this.rig.torso.rotation.x = 0.22 * swing;
      this.rig.rightShoulder.rotation.set(-1.35 * swing, 0, -0.35 - stepSign * 0.45);
      this.rig.leftShoulder.rotation.set(-1.1 * swing, 0, 0.35 - stepSign * 0.45);
      this.rig.coatCape.rotation.x = 0.24 + swing * 0.42;
      this.rig.setTendrilAttack(0.92 + (this.whipStep === 3 ? 0.3 : 0.1), this.animTime * 16, swing);

      if (!this.whipHitApplied && p >= 0.4) {
        this.whipHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 3.7) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          const dmg = this.whipStep === 3 ? (this.phase >= 2 ? 1200 : 960) : (this.phase >= 2 ? 1020 : 850);
          callbacks.onPlayerDamaged(
            dmg,
            this.whipStep === 3 ? 'تمزيق السياط القرمزية!' : 'سوط موزان الدموي',
            this._scratchKnock,
          );
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        if (this.whipStep < 3) {
          this.whipStep += 1;
          this.stateTimer = this.whipStep === 3 ? 0.34 : 0.26;
          this.whipHitApplied = false;
          callbacks.onAudioEvent?.('whip');
          callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
        } else {
          this.state = 'chase';
          this.attackCooldown = this.phase >= 2 ? 0.72 : 1.05;
          this.rig.torso.rotation.set(0, 0, 0);
          this.rig.setTendrilAttack(0.28, this.animTime * 4, 0.1, 0.1, 0.1);
        }
      }
      return;
    }

    // 1B. CLOSE-COMBAT HAND CLAW, KICK, SHOULDER & BODY/ARM-WHIP 4-HIT COMBO
    if (this.state === 'melee_combo_windup') {
      this.stateTimer -= dt;
      faceSmooth(18);
      const p = 1 - Math.max(0, this.stateTimer) / 0.22;
      this.rig.hips.position.y = 0.98 - p * 0.12;
      this.rig.torso.rotation.set(0.24 * p, -0.45 * p, 0);
      this.rig.rightShoulder.rotation.set(-0.65 * p, 0, -0.52);
      this.rig.leftShoulder.rotation.set(0.35 * p, 0, 0.42);
      this.rig.setTendrilAttack(0.45, this.animTime * 9, p * 0.5, 0.65 + p * 0.4, 0.5 + p * 0.3);
      if (this.stateTimer <= 0) {
        this.state = 'melee_combo';
        this.meleeStep = 1;
        this.stateTimer = 0.23;
        this.meleeHitApplied = false;
        callbacks.onAudioEvent?.('whip');
        callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
      }
      return;
    }

    if (this.state === 'melee_combo') {
      this.stateTimer -= dt;
      faceSmooth(16);
      const stepDurs = [0.23, 0.23, 0.27, 0.32];
      const dur = stepDurs[Math.max(0, Math.min(3, this.meleeStep - 1))];
      const p = 1 - Math.max(0, this.stateTimer) / dur;
      const swing = Math.sin(p * Math.PI);

      // Advance slightly into target on each chained blow
      const lungeSpeed = this.meleeStep === 4 ? 7.2 : 4.6;
      if (dist > 1.35) {
        this.pos.x += Math.sin(this.yaw) * lungeSpeed * dt;
        this.pos.z += Math.cos(this.yaw) * lungeSpeed * dt;
      }

      if (this.meleeStep === 1) {
        // Step 1: Right fierce claw + forearm whip cross-slash
        this.rig.hips.position.y = 0.92;
        this.rig.torso.rotation.set(0.22, -0.62 + p * 1.35, 0.08 * swing);
        this.rig.rightShoulder.rotation.set(-1.45 * swing, 0.35, -0.85 + p * 1.25);
        this.rig.rightElbow.rotation.set(-0.35, 0, 0);
        this.rig.leftShoulder.rotation.set(-0.35, 0, 0.38);
        this.rig.setTendrilAttack(0.45, this.animTime * 14, 0.4, 1.15, 0.4);
      } else if (this.meleeStep === 2) {
        // Step 2: Left palm strike + shoulder check + body whips lashing out
        this.rig.hips.position.y = 0.94;
        this.rig.torso.rotation.set(0.26, 0.65 - p * 1.4, -0.1 * swing);
        this.rig.leftShoulder.rotation.set(-1.55 * swing, -0.35, 0.85 - p * 1.25);
        this.rig.leftElbow.rotation.set(-0.22, 0, 0);
        this.rig.rightShoulder.rotation.set(0.25, 0, -0.45);
        this.rig.setTendrilAttack(0.65, this.animTime * 16, 0.6, 1.15, 1.15);
      } else if (this.meleeStep === 3) {
        // Step 3: Spinning roundhouse body-kick + coat flare
        this.rig.hips.position.y = 1.02 + swing * 0.08;
        this.rig.torso.rotation.set(-0.14 * swing, p * Math.PI * 2, -0.22 * swing);
        this.rig.rightHip.rotation.x = -1.45 * swing;
        this.rig.rightKnee.rotation.x = 0.28;
        this.rig.leftHip.rotation.x = 0.25;
        this.rig.coatCape.rotation.x = 0.55 * swing;
        this.rig.setTendrilAttack(0.95, this.animTime * 18, 0.85, 0.85, 1.25);
      } else {
        // Step 4: Dual downward claw + dorsal & arm whip impact slam
        this.rig.hips.position.y = 1.04 - p * 0.14;
        this.rig.torso.rotation.set(-0.2 + p * 0.62, 0, 0);
        this.rig.rightHip.rotation.x = 0;
        this.rig.leftHip.rotation.x = 0;
        this.rig.leftShoulder.rotation.set(-1.75 + p * 1.55, 0, 0.45);
        this.rig.rightShoulder.rotation.set(-1.75 + p * 1.55, 0, -0.45);
        this.rig.coatCape.rotation.x = 0.48;
        this.rig.setTendrilAttack(1.28, this.animTime * 22, 1.0, 1.35, 1.25);
      }

      if (!this.meleeHitApplied && p >= 0.36) {
        this.meleeHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= (this.meleeStep === 4 ? 3.85 : 3.25)) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          const baseDmg =
            this.meleeStep === 4 ? (this.phase >= 2 ? 1280 : 1040)
            : this.meleeStep === 3 ? (this.phase >= 2 ? 1080 : 880)
            : (this.phase >= 2 ? 960 : 800);
          const labels = [
            'مخلب موزان الخاطف',
            'اندفاعة الجسد والسياط!',
            'ركلة الشيطان الدوارة!',
            'تمزيق السياط والمخالب المزدوج!',
          ];
          callbacks.onPlayerDamaged(baseDmg, labels[this.meleeStep - 1], this._scratchKnock);
          callbacks.onAudioEvent?.('impact');
          if (this.meleeStep === 4) {
            this._scratchVec.copy(this.pos).setY(this.pos.y + 1.0);
            callbacks.onCrimsonBurst?.(this._scratchVec, 3.8);
          }
        }
      }

      if (this.stateTimer <= 0) {
        if (this.meleeStep < 4) {
          this.meleeStep += 1;
          this.stateTimer = stepDurs[this.meleeStep - 1];
          this.meleeHitApplied = false;
          callbacks.onAudioEvent?.(this.meleeStep === 4 ? 'surge' : 'whip');
          callbacks.onWhipSlash?.(this.pos.clone(), this.yaw + (this.meleeStep % 2 === 0 ? 0.35 : -0.35));
        } else {
          this.state = 'chase';
          this.attackCooldown = this.phase >= 2 ? 0.72 : 1.05;
          this.rig.torso.rotation.set(0, 0, 0);
          this.rig.rightHip.rotation.x = 0;
          this.rig.leftHip.rotation.x = 0;
          this.rig.setTendrilAttack(0.28, this.animTime * 4, 0.1, 0.1, 0.1);
        }
      }
      return;
    }

    // 1C. LOW COILED RUSH LUNGE (inspired by video timing & crouched sprint burst)
    if (this.state === 'coiled_rush_windup') {
      this.stateTimer -= dt;
      faceSmooth(20);
      const p = 1 - Math.max(0, this.stateTimer) / 0.3;
      this.rig.hips.position.y = 0.74;
      this.rig.torso.rotation.set(0.42, -0.32, 0);
      this.rig.leftHip.rotation.x = -0.65;
      this.rig.leftKnee.rotation.x = 1.05;
      this.rig.rightHip.rotation.x = 0.45;
      this.rig.rightKnee.rotation.x = 0.65;
      this.rig.leftShoulder.rotation.set(0.35, 0, 0.65);
      this.rig.rightShoulder.rotation.set(-0.85, 0, -0.75);
      this.rig.setTendrilAttack(0.7, this.animTime * 15, p, 1.2, 0.9);

      const floorY = this.domainOverride ? this.domainOverride.floorY : MUZAN_ARENA_FLOOR_Y;
      this.dashLineMesh.visible = true;
      this.dashLineMat.opacity = 0.45 + p * 0.4;
      this.dashLineMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 2.7,
        floorY + 0.05,
        this.pos.z + Math.cos(this.yaw) * 2.7,
      );
      this.dashLineMesh.rotation.y = this.yaw;

      if (this.stateTimer <= 0) {
        this.dashLineMesh.visible = false;
        this.state = 'coiled_rush';
        this.stateTimer = 0.34;
        this.rushHitApplied = false;
        callbacks.onAudioEvent?.('dash');
        callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
      }
      return;
    }

    if (this.state === 'coiled_rush') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.34;
      const rushSpeed = this.phase >= 2 ? 22.0 : 18.0;
      this.pos.x += Math.sin(this.yaw) * rushSpeed * dt;
      this.pos.z += Math.cos(this.yaw) * rushSpeed * dt;

      // Cross-lashing arms & flaring body whips during explosive dash
      const spinCross = Math.sin(p * Math.PI * 2);
      this.rig.hips.position.y = 0.84;
      this.rig.torso.rotation.set(0.36, spinCross * 0.65, 0);
      this.rig.leftShoulder.rotation.set(-1.35, 0, 0.55 - spinCross * 0.7);
      this.rig.rightShoulder.rotation.set(-1.35, 0, -0.55 - spinCross * 0.7);
      this.rig.coatCape.rotation.x = 0.65;
      this.rig.setTendrilAttack(1.15, this.animTime * 22, 0.95, 1.35, 1.25);

      if (!this.rushHitApplied && p >= 0.25) {
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 3.15) {
          this.rushHitApplied = true;
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(
            this.phase >= 2 ? 1280 : 1050,
            'اندفاعة المخالب والسياط المتقاطعة!',
            this._scratchKnock,
          );
          callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.rushCooldown = this.phase >= 2 ? 3.5 : 5.0;
        this.attackCooldown = 0.55;
        this.rig.torso.rotation.set(0, 0, 0);
        this.rig.leftHip.rotation.x = 0;
        this.rig.rightHip.rotation.x = 0;
        this.rig.leftKnee.rotation.x = 0;
        this.rig.rightKnee.rotation.x = 0;
      }
      return;
    }

    // 1D. FULL-BODY WHIP CYCLONE (Back + Arms + Body Whips erupt 360°)
    if (this.state === 'body_whip_cyclone') {
      this.stateTimer -= dt;
      const dur = 0.72;
      const p = 1 - Math.max(0, this.stateTimer) / dur;
      this.rig.hips.position.y = 1.0 + Math.sin(p * Math.PI) * 0.12;
      this.rig.torso.rotation.set(-0.08 * Math.sin(p * Math.PI), p * Math.PI * 4, 0);
      this.rig.leftShoulder.rotation.set(-1.15, 0, 0.95);
      this.rig.rightShoulder.rotation.set(-1.15, 0, -0.95);
      this.rig.coatCape.rotation.x = 0.55;
      this.rig.setTendrilAttack(1.32, this.animTime * 24, 1.0, 1.4, 1.4);

      if (!this.cycloneHitApplied && p >= 0.42) {
        this.cycloneHitApplied = true;
        callbacks.onAudioEvent?.('surge');
        this._scratchVec.copy(this.pos).setY(this.pos.y + 1.1);
        callbacks.onCrimsonBurst?.(this._scratchVec, 4.4);
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 4.35) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(
            this.phase >= 2 ? 1420 : 1180,
            'عاصفة سياط الجسد الكامل!',
            this._scratchKnock,
          );
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.cycloneCooldown = this.phase >= 2 ? 5.2 : 7.0;
        this.attackCooldown = 0.75;
        this.rig.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    // 2. BIOKINESIS TENDRIL SURGE (Telegraphed ground eruption)
    if (this.state === 'tendril_windup') {
      this.stateTimer -= dt;
      faceSmooth(10);
      const p = 1 - Math.max(0, this.stateTimer) / 0.88;
      this.rig.hips.position.y = 0.94;
      this.rig.leftShoulder.rotation.set(-1.1 * p, 0, 0.3);
      this.rig.rightShoulder.rotation.set(-1.1 * p, 0, -0.3);
      this.rig.setTendrilAttack(0.55 + p * 0.45, this.animTime * 11, p);

      this.telegraphMesh.visible = true;
      this.telegraphMesh.rotation.z = p * Math.PI * 2.2;
      this.telegraphMat.opacity = 0.28 + p * 0.65;
      this.telegraphMesh.scale.setScalar(0.7 + p * 0.35);

      if (this.stateTimer <= 0) {
        this.telegraphMesh.visible = false;
        this.state = 'tendril_surge';
        this.stateTimer = 0.55;
        this.tendrilHitApplied = false;
        const floorY = this.domainOverride ? this.domainOverride.floorY : MUZAN_ARENA_FLOOR_Y;
        this.spikeGroup.position.set(this.surgeTarget.x, floorY, this.surgeTarget.z);
        this.spikeGroup.visible = true;
        this.spikeFadeTimer = 0.85;
        callbacks.onAudioEvent?.('surge');
        callbacks.onTendrilEruption?.(this.surgeTarget.clone(), 3.4);
      }
      return;
    }

    if (this.state === 'tendril_surge') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.55;
      this.rig.setTendrilAttack(1.25, this.animTime * 18, 1.0);
      this.rig.torso.rotation.x = -0.15 * (1 - p);

      if (!this.tendrilHitApplied && p >= 0.15) {
        this.tendrilHitApplied = true;
        const dRing = Math.hypot(
          playerPos.x - this.surgeTarget.x,
          playerPos.z - this.surgeTarget.z,
        );
        if (playerAlive && dRing <= 3.35) {
          this._scratchKnock.set(playerPos.x - this.surgeTarget.x, 0, playerPos.z - this.surgeTarget.z).normalize();
          callbacks.onPlayerDamaged(
            this.phase >= 2 ? 1500 : 1250,
            'انفجار الأشواك الدموية!',
            this._scratchKnock,
          );
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.tendrilCooldown = this.phase >= 2 ? 4.8 : 6.6;
        this.attackCooldown = 0.75;
        this.rig.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    // 3. SHADOW-CRIMSON FLASH STEP
    if (this.state === 'flash_windup') {
      this.stateTimer -= dt;
      faceSmooth(18);
      const p = 1 - Math.max(0, this.stateTimer) / 0.42;
      this.rig.hips.position.y = 0.86;
      this.rig.torso.rotation.x = 0.34;
      this.rig.setTendrilAttack(0.45, this.animTime * 10, 0.3);

      const floorY = this.domainOverride ? this.domainOverride.floorY : MUZAN_ARENA_FLOOR_Y;
      this.dashLineMesh.visible = true;
      this.dashLineMat.opacity = 0.38 + Math.sin(this.animTime * 28) * 0.22;
      this.dashLineMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 2.6,
        floorY + 0.05,
        this.pos.z + Math.cos(this.yaw) * 2.6,
      );
      this.dashLineMesh.rotation.y = this.yaw;

      if (this.stateTimer <= 0) {
        this.dashLineMesh.visible = false;
        const fromPos = this.pos.clone();
        const fx = Math.sin(this.yaw);
        const fz = Math.cos(this.yaw);
        // Step rapidly past/beside player inside arena
        this.flashDest.set(
          targetPos.x - fx * 1.45,
          floorY,
          targetPos.z - fz * 1.45,
        );
        this.pos.copy(this.flashDest);
        this.clampToArena();
        this.yaw = Math.atan2(targetPos.x - this.pos.x, targetPos.z - this.pos.z);

        this.state = 'flash_strike';
        this.stateTimer = 0.32;
        this.flashHitApplied = false;
        callbacks.onAudioEvent?.('dash');
        callbacks.onFlashStep?.(fromPos, this.pos.clone());
        callbacks.onWhipSlash?.(this.pos.clone(), this.yaw);
      }
      return;
    }

    if (this.state === 'flash_strike') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.32;
      const swing = Math.sin(p * Math.PI);
      this.rig.hips.position.y = 0.98;
      this.rig.torso.rotation.x = 0.16;
      this.rig.torso.rotation.y = swing * 0.72;
      this.rig.rightShoulder.rotation.set(-1.45 * swing, 0, -0.45);
      this.rig.setTendrilAttack(1.05, this.animTime * 15, swing);

      if (!this.flashHitApplied && p >= 0.3) {
        this.flashHitApplied = true;
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 3.1) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(
            this.phase >= 2 ? 1380 : 1150,
            'خطوة الدم الخاطفة!',
            this._scratchKnock,
          );
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.flashCooldown = this.phase >= 2 ? 4.4 : 6.4;
        this.attackCooldown = 0.7;
        this.rig.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    // 4. BLOOD MOON SHOCKWAVE (Phase 2 radial crimson burst)
    if (this.state === 'shockwave_cast') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.68;
      this.rig.hips.position.y = 1.04 + Math.sin(p * Math.PI) * 0.16;
      this.rig.leftShoulder.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, 0.7);
      this.rig.rightShoulder.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, -0.7);
      this.rig.coatCape.rotation.x = 0.48 * Math.sin(p * Math.PI);
      this.rig.setTendrilAttack(1.25, this.animTime * 20, 1.0);

      const floorY = this.domainOverride ? this.domainOverride.floorY : MUZAN_ARENA_FLOOR_Y;
      this.shockwaveMesh.visible = true;
      this.shockwaveMesh.position.set(this.pos.x, floorY + 0.06, this.pos.z);
      this.shockwaveMesh.scale.setScalar(0.8 + p * 4.4);
      this.shockwaveMat.opacity = (1 - p) * 0.92;

      if (!this.shockwaveHitApplied && p >= 0.45) {
        this.shockwaveHitApplied = true;
        callbacks.onAudioEvent?.('surge');
        this._scratchVec.copy(this.pos).setY(this.pos.y + 1.1);
        callbacks.onCrimsonBurst?.(this._scratchVec, 5.0);
        const dPlayer = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        if (playerAlive && dPlayer <= 4.7) {
          this._scratchKnock.set(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z).normalize();
          callbacks.onPlayerDamaged(1620, 'موجة قمر الدم المدمرة!', this._scratchKnock);
        }
      }

      if (this.stateTimer <= 0) {
        this.shockwaveMesh.visible = false;
        this.state = 'chase';
        this.shockwaveCooldown = 8.2;
        this.attackCooldown = 0.8;
      }
      return;
    }

    // DEFAULT 'chase' — agile high-speed stalk inside the secret tunnel
    faceSmooth(14);
    const speed = this.phase >= 2 ? 7.6 : 6.2;
    if (dist > 2.2) {
      const strafe = Math.sin(this.animTime * 2.8) * 0.26;
      const fx = Math.sin(this.yaw);
      const fz = Math.cos(this.yaw);
      const rx = fz;
      const rz = -fx;
      this.pos.x += (fx + rx * strafe) * speed * dt;
      this.pos.z += (fz + rz * strafe) * speed * dt;
    }

    const stride = this.animTime * (this.phase >= 2 ? 10.5 : 8.6);
    const legSwing = dist > 2.2 ? Math.sin(stride) * 0.5 : Math.sin(this.animTime * 2.2) * 0.06;
    this.rig.hips.position.y = 0.98 + Math.abs(Math.sin(stride)) * (dist > 2.2 ? 0.045 : 0.01);
    this.rig.torso.rotation.x = dist > 2.2 ? 0.14 : 0.04;
    this.rig.torso.rotation.y = 0;
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.65);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.65);
    this.rig.leftShoulder.rotation.set(-0.18 - legSwing * 0.25, 0, 0.18);
    this.rig.leftElbow.rotation.set(-0.35, 0, 0);
    this.rig.rightShoulder.rotation.set(-0.18 + legSwing * 0.25, 0, -0.18);
    this.rig.rightElbow.rotation.set(-0.35, 0, 0);
    this.rig.coatCape.rotation.x = 0.2 + Math.abs(legSwing) * 0.35;
    this.rig.coatTailL.rotation.z = -0.12 - Math.abs(legSwing) * 0.14;
    this.rig.coatTailR.rotation.z = 0.12 + Math.abs(legSwing) * 0.14;
    this.rig.setTendrilAttack(
      this.phase >= 2 ? 0.42 : 0.26,
      this.animTime * 4.2,
      0.2,
      this.phase >= 2 ? 0.14 : 0.08,
      this.phase >= 2 ? 0.14 : 0.08,
    );

    if (this.phase >= 2 && this.shockwaveCooldown <= 0 && dist <= 5.2) {
      this.state = 'shockwave_cast';
      this.stateTimer = 0.68;
      this.shockwaveHitApplied = false;
      this.warningAr = 'تحذير: موزان يطلق موجة قمر الدم!';
      this.warningTimer = 1.0;
      callbacks.onAudioEvent?.('phase');
      return;
    }

    if (this.cycloneCooldown <= 0 && dist <= 4.1) {
      this.state = 'body_whip_cyclone';
      this.stateTimer = 0.72;
      this.cycloneHitApplied = false;
      this.warningAr = 'تحذير: موزان يطلق سياط الجسد والذراعين!';
      this.warningTimer = 0.85;
      callbacks.onAudioEvent?.('whip');
      return;
    }

    if (this.tendrilCooldown <= 0 && dist >= 2.2) {
      const floorY = this.domainOverride ? this.domainOverride.floorY : MUZAN_ARENA_FLOOR_Y;
      this.state = 'tendril_windup';
      this.stateTimer = 0.88;
      this.surgeTarget.set(playerPos.x, floorY, playerPos.z);
      this.telegraphMesh.position.set(this.surgeTarget.x, floorY + 0.05, this.surgeTarget.z);
      this.warningAr = 'تحذير: أشواك الدم الحيوية — ابتعد عن الدائرة القرمزية!';
      this.warningTimer = 1.1;
      callbacks.onAudioEvent?.('whip');
      return;
    }

    if (this.rushCooldown <= 0 && dist >= 3.2 && dist <= 10.5) {
      this.state = 'coiled_rush_windup';
      this.stateTimer = 0.3;
      this.warningAr = 'تحذير: اندفاعة مخالب موزان الخاطفة!';
      this.warningTimer = 0.75;
      callbacks.onAudioEvent?.('dash');
      return;
    }

    if (this.flashCooldown <= 0 && dist >= 3.8 && dist <= 13.5) {
      this.state = 'flash_windup';
      this.stateTimer = 0.42;
      this.warningAr = 'تحذير: خطوة الدم الخاطفة!';
      this.warningTimer = 0.8;
      callbacks.onAudioEvent?.('dash');
      return;
    }

    if (this.attackCooldown <= 0 && dist <= 3.55) {
      this.meleePatternToggle = (this.meleePatternToggle + 1) % 2;
      if (this.meleePatternToggle === 0) {
        this.state = 'melee_combo_windup';
        this.stateTimer = 0.22;
        this.meleeStep = 0;
      } else {
        this.state = 'whip_windup';
        this.stateTimer = 0.26;
        this.whipStep = 0;
      }
    }
  }

  private clampToArena(): void {
    if (this.domainOverride) {
      const dx = this.pos.x - this.domainOverride.center.x;
      const dz = this.pos.z - this.domainOverride.center.z;
      const maxR = Math.max(2, this.domainOverride.radius - 0.9);
      const d = Math.hypot(dx, dz);
      if (d > maxR && d > 0.001) {
        this.pos.x = this.domainOverride.center.x + (dx / d) * maxR;
        this.pos.z = this.domainOverride.center.z + (dz / d) * maxR;
      }
      this.pos.y = this.domainOverride.floorY;
      return;
    }
    // Keep Muzan strictly inside the secret underground tunnel combat zone in front of the Giant K+ Door
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -7.8, 7.8);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -1267.8, -1220.0);
    this.pos.y = MUZAN_ARENA_FLOOR_Y;
  }

  public dispose(): void {
    this.scene.remove(this.arenaGroup);
    this.scene.remove(this.bossGroup);
    this.scene.remove(this.telegraphMesh);
    this.scene.remove(this.spikeGroup);
    this.scene.remove(this.shockwaveMesh);
    this.scene.remove(this.dashLineMesh);
    this.rig.dispose();
    this.sealTex.dispose();
    this.telegraphTex.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
