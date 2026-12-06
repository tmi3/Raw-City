import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import { RAGNA_ARENA_BOSS_SPAWN, RAGNA_ARENA_CENTER, RAGNA_ARENA_FLOOR_Y, RAGNA_ARENA_RADIUS } from './ragnaArena';
import { createRagnaRig, RagnaRig } from './ragnaModel';

export const RAGNA_BOSS_MAX_HP = 50_000_000;
export const RAGNA_TOKEN_DROP_RATE = 0.05;

export function rollRagnaTokenDrop(rng: () => number = Math.random): boolean {
  return rng() < RAGNA_TOKEN_DROP_RATE;
}

export interface RagnaBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onRagnaBurst?: (pos: THREE.Vector3, colorHex?: number) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'sword' | 'thunder' | 'magic' | 'impact') => void;
}

type RagnaCombatStyle = 'spear-blitz' | 'chain-reaper' | 'breaker-armor' | 'beast-overdrive';

type RagnaMoveState =
  | 'idle'
  | 'stalk'
  | 'evade'
  | 'spear_windup'
  | 'spear_slash'
  | 'chain_windup'
  | 'chain_sweep'
  | 'breaker_leap'
  | 'breaker_slam'
  | 'rupture_charge'
  | 'rupture_dash';

export class RagnaBoss {
  public readonly group = new THREE.Group();
  private readonly rig: RagnaRig;

  private readonly ringTelegraphMat: THREE.MeshBasicMaterial;
  private readonly ringTelegraphMesh: THREE.Mesh;
  private readonly dashLineMat: THREE.MeshBasicMaterial;
  private readonly dashLineMesh: THREE.Mesh;
  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = RAGNA_BOSS_MAX_HP;
  private readonly maxHp = RAGNA_BOSS_MAX_HP;
  private pos = RAGNA_ARENA_BOSS_SPAWN.clone();
  private yaw = 0;

  private state: RagnaMoveState = 'idle';
  private style: RagnaCombatStyle = 'spear-blitz';
  private styleSwitchTimer = 5.5;
  private stateTimer = 0;
  private attackCooldown = 0.75;
  private evadeCooldown = 0;
  private chainCooldown = 3.2;
  private breakerCooldown = 4.5;
  private ruptureCooldown = 5.5;
  private comboStep = 0;
  private hitApplied = false;
  private hitFlashTimer = 0;
  private animTime = 0;
  private graceTimer = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;

  // Player movement prediction state
  private hasPrevPlayer = false;
  private readonly prevPlayerPos = new THREE.Vector3();
  private readonly playerVel = new THREE.Vector3();
  private readonly predictedPos = new THREE.Vector3();
  private readonly targetSpot = new THREE.Vector3();
  private readonly dashDir = new THREE.Vector3();
  private readonly evadeDir = new THREE.Vector3();
  private readonly leapStart = new THREE.Vector3();
  private readonly leapTarget = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {
    this.rig = createRagnaRig({ variant: 'boss' });
    this.rig.root.scale.setScalar(1.32);
    this.rig.setWeaponDrawn(true);
    this.group.add(this.rig.root);
    this.group.position.copy(this.pos);
    this.group.visible = false;
    this.scene.add(this.group);

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposablesGeo.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.disposablesMat.push(m);
      return m;
    };

    this.ringTelegraphMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.ringTelegraphMesh = new THREE.Mesh(
      regG(new THREE.RingGeometry(4.4, 5.8, 40)),
      this.ringTelegraphMat,
    );
    this.ringTelegraphMesh.rotation.x = -Math.PI / 2;
    this.ringTelegraphMesh.visible = false;
    this.scene.add(this.ringTelegraphMesh);

    this.dashLineMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.dashLineMesh = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(1.4, 14.0)),
      this.dashLineMat,
    );
    this.dashLineMesh.rotation.x = -Math.PI / 2;
    this.dashLineMesh.visible = false;
    this.scene.add(this.dashLineMesh);
  }

  public setArenaActive(active: boolean): void {
    this.group.visible = active;
    if (!active) {
      this.ringTelegraphMesh.visible = false;
      this.dashLineMesh.visible = false;
      this.hasPrevPlayer = false;
      if (this.status === 'fighting') {
        this.status = 'dormant';
        this.state = 'idle';
      }
    }
  }

  public isAlive(): boolean {
    return this.hp > 0 && this.status !== 'defeated';
  }

  public getStatus(): BossStatus {
    return this.status;
  }

  public getCombatPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.pos);
  }

  public getCombatRadius(): number {
    return 1.35;
  }

  public isFightable(inRagnaArena: boolean): boolean {
    return inRagnaArena && this.group.visible && this.hp > 0 && this.status !== 'defeated';
  }

  public getHudSnapshot(): BossHudSnapshot | null {
    if (!this.group.visible) return null;
    const styleLabel =
      this.style === 'chain-reaper'
        ? 'أسلوب السلسلة القرمزية'
        : this.style === 'breaker-armor'
          ? 'أسلوب المدرع الساحق'
          : this.style === 'beast-overdrive'
            ? 'أسلوب الوحش الهائج'
            : 'أسلوب الرمح الخاطف';
    return {
      bossId: 'ragna-boss',
      nameAr: `راغنا الهجين · ${styleLabel}`,
      nameEn: 'RAGNA — APEX INVERTED SPEAR',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      status: this.status,
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: false,
      canExtractShadow: false,
      bossShadowOwned: false,
      extractionAttemptsRemaining: 0,
      extractionSuccessChancePct: 0,
    };
  }

  /**
   * Predictive evasion AI: when player initiates an attack nearby, RAGNA reads the swing
   * and executes an agile sidestep if evasion cooldown is ready.
   */
  public notifyPlayerAttack(playerPos: THREE.Vector3): void {
    if (!this.group.visible || this.status !== 'fighting') return;
    if (this.evadeCooldown > 0) return;
    if (
      this.state !== 'stalk' &&
      this.state !== 'spear_windup' &&
      this.state !== 'idle'
    ) {
      return;
    }
    const dist = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    if (dist > 4.9) return;

    this.state = 'evade';
    this.stateTimer = 0.24;
    this.evadeCooldown = this.phase >= 3 ? 2.1 : 2.9;

    // Lateral + slight rear dodge perpendicular to incoming attack vector
    const toPlayerX = playerPos.x - this.pos.x;
    const toPlayerZ = playerPos.z - this.pos.z;
    const len = Math.max(0.01, Math.hypot(toPlayerX, toPlayerZ));
    const nx = toPlayerX / len;
    const nz = toPlayerZ / len;
    const sideSign = ((this.comboStep + Math.floor(this.animTime * 2)) % 2 === 0 ? 1 : -1);
    const perpX = -nz * sideSign;
    const perpZ = nx * sideSign;
    this.evadeDir.set(perpX * 0.85 - nx * 0.35, 0, perpZ * 0.85 - nz * 0.35).normalize();
    this.attackCooldown = 0.18;
    this.warningAr = 'راغنا يتفادى الهجوم بسرعة خاطفة!';
    this.warningTimer = 0.85;
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks: RagnaBossCallbacks,
  ): number {
    if (!this.group.visible || this.hp <= 0 || this.status === 'defeated') return 0;

    if (this.status === 'dormant') {
      this.status = 'fighting';
      this.state = 'stalk';
      this.yaw = Math.atan2(attackerPos.x - this.pos.x, attackerPos.z - this.pos.z);
    }

    const applied = Math.max(1, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - applied);
    this.hitFlashTimer = 0.12;
    this.rig.setFlash(1.0);

    const pct = this.hp / this.maxHp;
    if (pct <= 0.33 && this.phase < 3) {
      this.phase = 3;
      this.style = 'beast-overdrive';
      this.phaseBannerAr = 'راغنا يُطلق غضب الوحش والرمح المقلوب!';
      this.phaseBannerTimer = 2.6;
      callbacks.onAudioEvent?.('magic');
      callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xf43f5e);
    } else if (pct <= 0.66 && this.phase < 2) {
      this.phase = 2;
      this.style = 'chain-reaper';
      this.phaseBannerAr = 'راغنا يبدّل أسلوبه — سلسلة السماء المقلوبة!';
      this.phaseBannerTimer = 2.4;
      callbacks.onAudioEvent?.('thunder');
      callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xfbbf24);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'defeated';
      this.ringTelegraphMesh.visible = false;
      this.dashLineMesh.visible = false;
      callbacks.onDefeated?.(this.pos.clone());
    }

    return applied;
  }

  /**
   * Immediate respawn upon defeat at full 50,000,000 HP so RAGNA is ready right away.
   */
  public resetImmediateRespawn(callbacks?: RagnaBossCallbacks): void {
    this.hp = this.maxHp;
    this.phase = 1;
    this.status = 'fighting';
    this.state = 'stalk';
    this.style = 'spear-blitz';
    this.styleSwitchTimer = 5.0;
    this.pos.copy(RAGNA_ARENA_BOSS_SPAWN);
    this.yaw = 0;
    this.stateTimer = 0;
    this.attackCooldown = 0.85;
    this.evadeCooldown = 0.5;
    this.chainCooldown = 2.8;
    this.breakerCooldown = 4.0;
    this.ruptureCooldown = 5.0;
    this.graceTimer = 0.85;
    this.ringTelegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = 'عاد راغنا للظهور بكامل قوته (50,000,000 HP)!';
    this.phaseBannerTimer = 2.4;
    this.rig.setFlash(0);
    this.rig.setOverdrive(0.35, this.animTime);
    this.group.position.copy(this.pos);
    this.group.rotation.y = 0;
    callbacks?.onRespawned?.();
  }

  private predictTargetPos(basePos: THREE.Vector3, leadSec: number): THREE.Vector3 {
    this.predictedPos.set(
      basePos.x + THREE.MathUtils.clamp(this.playerVel.x * leadSec, -6.5, 6.5),
      basePos.y,
      basePos.z + THREE.MathUtils.clamp(this.playerVel.z * leadSec, -6.5, 6.5),
    );
    return this.predictedPos;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: RagnaBossCallbacks,
  ): void {
    this.animTime += dt;

    if (this.hasPrevPlayer && dt > 0.001) {
      const vx = (playerPos.x - this.prevPlayerPos.x) / dt;
      const vz = (playerPos.z - this.prevPlayerPos.z) / dt;
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, vx, Math.min(1, dt * 8));
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, vz, Math.min(1, dt * 8));
    } else {
      this.playerVel.set(0, 0, 0);
      this.hasPrevPlayer = true;
    }
    this.prevPlayerPos.copy(playerPos);

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.warningAr = null;
    }
    if (this.phaseBannerTimer > 0) {
      this.phaseBannerTimer -= dt;
      if (this.phaseBannerTimer <= 0) this.phaseBannerAr = null;
    }
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.rig.setFlash(this.hitFlashTimer / 0.12);
    }

    if (!this.group.visible) return;

    this.rig.setOverdrive(this.phase >= 3 ? 1.55 : this.phase === 2 ? 0.95 : 0.4, this.animTime);

    if (this.status === 'dormant') {
      this.rig.hips.position.y = 1.02 + Math.sin(this.animTime * 2.5) * 0.025;
      this.rig.torso.rotation.set(0.06, 0, 0);
      this.rig.rightShoulder.rotation.set(0.22, 0, -0.25);
      this.rig.leftShoulder.rotation.set(0.18, 0, 0.25);
      this.group.position.copy(this.pos);
      if (playerAlive && Math.abs(playerPos.y - RAGNA_ARENA_FLOOR_Y) < 4) {
        this.status = 'fighting';
        this.state = 'stalk';
        this.phaseBannerAr = 'راغنا — صياد السلاسل والوحش المدرع';
        this.phaseBannerTimer = 2.4;
      }
      return;
    }

    if (this.status === 'defeated') return;

    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.evadeCooldown = Math.max(0, this.evadeCooldown - dt);
    this.chainCooldown = Math.max(0, this.chainCooldown - dt);
    this.breakerCooldown = Math.max(0, this.breakerCooldown - dt);
    this.ruptureCooldown = Math.max(0, this.ruptureCooldown - dt);

    // Dynamic combat style switching every few seconds
    this.styleSwitchTimer -= dt;
    if (this.styleSwitchTimer <= 0) {
      this.styleSwitchTimer = this.phase >= 3 ? 3.8 : 5.4;
      const styles: RagnaCombatStyle[] =
        this.phase >= 3
          ? ['beast-overdrive', 'chain-reaper', 'spear-blitz', 'breaker-armor']
          : ['spear-blitz', 'chain-reaper', 'breaker-armor'];
      const nextIdx = (styles.indexOf(this.style) + 1) % styles.length;
      this.style = styles[nextIdx];
    }

    this.targetSpot.copy(playerPos);
    if (shadowTargetPos) {
      const dP = this.pos.distanceToSquared(playerPos);
      const dS = this.pos.distanceToSquared(shadowTargetPos);
      if (dS < dP * 0.65) this.targetSpot.copy(shadowTargetPos);
    }

    const toTarget = this.scratchVec.subVectors(this.targetSpot, this.pos);
    toTarget.y = 0;
    const dist = toTarget.length();
    const desiredYaw = dist > 0.01 ? Math.atan2(toTarget.x, toTarget.z) : this.yaw;

    this.updateCombatAi(dt, dist, desiredYaw, playerPos, playerAlive, callbacks);
    this.clampToArena();

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }

  private updateCombatAi(
    dt: number,
    dist: number,
    desiredYaw: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: RagnaBossCallbacks,
  ): void {
    const faceSmooth = (rate = 14) => {
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * rate);
    };

    if (this.state === 'evade') {
      this.stateTimer -= dt;
      faceSmooth(16);
      this.pos.x += this.evadeDir.x * 19.5 * dt;
      this.pos.z += this.evadeDir.z * 19.5 * dt;
      this.rig.hips.position.y = 1.02 + Math.sin((1 - Math.max(0, this.stateTimer) / 0.24) * Math.PI) * 0.42;
      this.rig.torso.rotation.x = 0.28;
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 1.02;
        this.state = 'stalk';
      }
      return;
    }

    if (this.state === 'spear_windup') {
      this.stateTimer -= dt;
      const aim = this.predictTargetPos(playerPos, 0.22);
      this.yaw = Math.atan2(aim.x - this.pos.x, aim.z - this.pos.z);
      const p = 1 - Math.max(0, this.stateTimer) / 0.16;
      this.rig.rightShoulder.rotation.set(-1.55 * p, 0, -0.55);
      this.rig.torso.rotation.y = -0.5 * p;
      if (this.stateTimer <= 0) {
        this.state = 'spear_slash';
        this.stateTimer = 0.22;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('sword');
      }
      return;
    }

    if (this.state === 'spear_slash') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.22;
      if (dist > 1.8) {
        this.pos.x += Math.sin(this.yaw) * 14.5 * dt;
        this.pos.z += Math.cos(this.yaw) * 14.5 * dt;
      }
      const dir = this.comboStep % 2 === 0 ? 1 : -1;
      this.rig.torso.rotation.y = dir * (-0.5 + p * 1.25);
      this.rig.rightShoulder.rotation.set(-1.35 + p * 2.25, dir * 0.45, -0.35);
      this.rig.leftShoulder.rotation.set(-0.9 + p * 1.4, 0, 0.35);
      this.rig.chainTrail.rotation.y = Math.sin(p * Math.PI * 2) * 0.85;

      if (!this.hitApplied && p >= 0.35) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 3.65) {
          callbacks.onPlayerDamaged(this.phase >= 3 ? 460 : 340, 'رمح السماء المقلوب');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.comboStep += 1;
        if (this.comboStep < (this.phase >= 2 ? 3 : 2) && dist <= 4.4) {
          this.state = 'spear_windup';
          this.stateTimer = 0.14;
        } else {
          this.state = 'stalk';
          this.attackCooldown = this.phase >= 3 ? 0.38 : 0.62;
          this.rig.torso.rotation.y = 0;
        }
      }
      return;
    }

    if (this.state === 'chain_windup') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 0.45;
      this.ringTelegraphMesh.visible = true;
      this.ringTelegraphMesh.position.set(this.pos.x, RAGNA_ARENA_FLOOR_Y + 0.05, this.pos.z);
      this.ringTelegraphMat.opacity = 0.25 + p * 0.65;
      this.ringTelegraphMesh.scale.setScalar(0.85 + p * 0.25);
      this.rig.rightShoulder.rotation.set(-1.3, 0, -1.05);
      this.rig.chainTrail.rotation.y = this.animTime * 16;
      if (this.stateTimer <= 0) {
        this.ringTelegraphMesh.visible = false;
        this.state = 'chain_sweep';
        this.stateTimer = 0.32;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('sword');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf43f5e);
      }
      return;
    }

    if (this.state === 'chain_sweep') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.32;
      this.yaw += dt * 18;
      this.rig.rightShoulder.rotation.set(-1.1, 0, -1.35);
      this.rig.chainTrail.rotation.y = p * Math.PI * 4;
      if (!this.hitApplied && p >= 0.3) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 6.2) {
          callbacks.onPlayerDamaged(this.phase >= 3 ? 520 : 410, 'إعصار السلسلة القرمزية');
          callbacks.onAudioEvent?.('impact');
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'stalk';
        this.chainCooldown = this.phase >= 3 ? 3.0 : 4.4;
        this.attackCooldown = 0.55;
      }
      return;
    }

    if (this.state === 'breaker_leap') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.52;
      this.pos.x = THREE.MathUtils.lerp(this.leapStart.x, this.leapTarget.x, p);
      this.pos.z = THREE.MathUtils.lerp(this.leapStart.z, this.leapTarget.z, p);
      this.pos.y = RAGNA_ARENA_FLOOR_Y + Math.sin(p * Math.PI) * 3.8;
      this.ringTelegraphMesh.visible = true;
      this.ringTelegraphMesh.position.set(this.leapTarget.x, RAGNA_ARENA_FLOOR_Y + 0.05, this.leapTarget.z);
      this.ringTelegraphMat.opacity = 0.35 + p * 0.55;
      this.ringTelegraphMesh.scale.setScalar(0.95);
      this.rig.rightShoulder.rotation.set(-2.1, 0, -0.2);
      this.rig.leftShoulder.rotation.set(-2.1, 0, 0.2);
      if (this.stateTimer <= 0) {
        this.pos.y = RAGNA_ARENA_FLOOR_Y;
        this.ringTelegraphMesh.visible = false;
        this.state = 'breaker_slam';
        this.stateTimer = 0.28;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('impact');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xfbbf24);
      }
      return;
    }

    if (this.state === 'breaker_slam') {
      this.stateTimer -= dt;
      this.rig.torso.rotation.x = 0.42;
      this.rig.rightShoulder.rotation.set(0.65, 0, -0.25);
      this.rig.leftShoulder.rotation.set(0.65, 0, 0.25);
      if (!this.hitApplied) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 5.8) {
          callbacks.onPlayerDamaged(580, 'سحقة الدرع الوحشي');
        }
      }
      if (this.stateTimer <= 0) {
        this.rig.torso.rotation.x = 0;
        this.state = 'stalk';
        this.breakerCooldown = this.phase >= 3 ? 3.8 : 5.2;
        this.attackCooldown = 0.65;
      }
      return;
    }

    if (this.state === 'rupture_charge') {
      this.stateTimer -= dt;
      const aim = this.predictTargetPos(playerPos, 0.36);
      this.yaw = Math.atan2(aim.x - this.pos.x, aim.z - this.pos.z);
      const p = 1 - Math.max(0, this.stateTimer) / 0.48;
      this.dashLineMesh.visible = true;
      this.dashLineMat.opacity = 0.35 + Math.sin(this.animTime * 26) * 0.25;
      this.dashLineMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 7.0,
        RAGNA_ARENA_FLOOR_Y + 0.05,
        this.pos.z + Math.cos(this.yaw) * 7.0,
      );
      this.dashLineMesh.rotation.y = this.yaw;
      this.rig.hips.position.y = 0.86;
      this.rig.torso.rotation.x = 0.38;
      this.rig.rightShoulder.rotation.set(0.55, 0, -0.35);
      if (this.stateTimer <= 0) {
        this.dashLineMesh.visible = false;
        this.state = 'rupture_dash';
        this.stateTimer = 0.32;
        this.hitApplied = false;
        this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        callbacks.onAudioEvent?.('thunder');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf43f5e);
      }
      return;
    }

    if (this.state === 'rupture_dash') {
      this.stateTimer -= dt;
      this.pos.x += this.dashDir.x * 36 * dt;
      this.pos.z += this.dashDir.z * 36 * dt;
      this.rig.torso.rotation.x = 0.48;
      if (!this.hitApplied && playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 3.1) {
        this.hitApplied = true;
        callbacks.onPlayerDamaged(640, 'اندفاع راغنا الخاطف');
        callbacks.onRagnaBurst?.(playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xfbbf24);
      }
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 1.02;
        this.rig.torso.rotation.x = 0;
        this.state = 'stalk';
        this.ruptureCooldown = this.phase >= 3 ? 3.5 : 5.4;
        this.attackCooldown = 0.45;
      }
      return;
    }

    // Default 'stalk' — very fast predictive flanking + sprint chase
    faceSmooth(16);
    const speed = this.phase >= 3 ? 11.4 : this.phase === 2 ? 10.2 : 9.2;
    if (dist > 2.6) {
      const aim = this.predictTargetPos(this.targetSpot, 0.25);
      const ax = aim.x - this.pos.x;
      const az = aim.z - this.pos.z;
      const al = Math.max(0.01, Math.hypot(ax, az));
      const fx = ax / al;
      const fz = az / al;
      const strafe = Math.sin(this.animTime * 4.2) * (this.style === 'chain-reaper' ? 0.42 : 0.25);
      this.pos.x += (fx - fz * strafe) * speed * dt;
      this.pos.z += (fz + fx * strafe) * speed * dt;
    }

    const stride = this.animTime * 14;
    const legSwing = dist > 2.6 ? Math.sin(stride) * 0.68 : Math.sin(this.animTime * 4) * 0.08;
    this.rig.hips.position.y = 1.02 + Math.abs(Math.sin(stride)) * (dist > 2.6 ? 0.07 : 0.015);
    this.rig.torso.rotation.set(dist > 2.6 ? 0.28 : 0.06, 0, 0);
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.7);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.7);
    this.rig.rightShoulder.rotation.set(0.38, 0, -0.32);
    this.rig.leftShoulder.rotation.set(-0.25 - legSwing * 0.4, 0, 0.28);
    this.rig.capeGroup.rotation.x = dist > 2.6 ? 0.42 : 0.14;

    if (this.graceTimer > 0) return;

    // Style-aware intelligent attack selection
    if (this.ruptureCooldown <= 0 && dist >= 5.5 && dist <= 18) {
      this.state = 'rupture_charge';
      this.stateTimer = 0.48;
      this.warningAr = 'تحذير: راغنا يستعد للاندفاع الخاطف!';
      this.warningTimer = 0.9;
      callbacks.onAudioEvent?.('thunder');
      return;
    }

    if (
      (this.style === 'breaker-armor' || this.style === 'beast-overdrive') &&
      this.breakerCooldown <= 0 &&
      dist >= 4.0 &&
      dist <= 16
    ) {
      this.state = 'breaker_leap';
      this.stateTimer = 0.52;
      this.leapStart.copy(this.pos);
      const aim = this.predictTargetPos(playerPos, 0.42);
      this.leapTarget.set(aim.x, RAGNA_ARENA_FLOOR_Y, aim.z);
      this.warningAr = 'راغنا يقفز لسحق موقعك المتوقع!';
      this.warningTimer = 0.85;
      callbacks.onAudioEvent?.('magic');
      return;
    }

    if (this.chainCooldown <= 0 && dist <= 6.0) {
      this.state = 'chain_windup';
      this.stateTimer = 0.45;
      this.warningAr = 'احذر: إعصار السلسلة القرمزية قادم!';
      this.warningTimer = 0.8;
      callbacks.onAudioEvent?.('sword');
      return;
    }

    if (this.attackCooldown <= 0 && dist <= 3.7) {
      this.state = 'spear_windup';
      this.stateTimer = 0.16;
      this.comboStep = 0;
    }
  }

  private clampToArena(): void {
    const dx = this.pos.x - RAGNA_ARENA_CENTER.x;
    const dz = this.pos.z - RAGNA_ARENA_CENTER.z;
    const maxR = RAGNA_ARENA_RADIUS - 1.5;
    const dSq = dx * dx + dz * dz;
    if (dSq > maxR * maxR) {
      const d = Math.sqrt(dSq);
      this.pos.x = RAGNA_ARENA_CENTER.x + (dx / d) * maxR;
      this.pos.z = RAGNA_ARENA_CENTER.z + (dz / d) * maxR;
    }
    if (this.state !== 'breaker_leap') {
      this.pos.y = RAGNA_ARENA_FLOOR_Y;
    }
  }

  public dispose(): void {
    this.scene.remove(this.group);
    this.scene.remove(this.ringTelegraphMesh);
    this.scene.remove(this.dashLineMesh);
    this.rig.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
