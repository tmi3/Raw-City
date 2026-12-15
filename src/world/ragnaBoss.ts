import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import {
  RAGNA_AMBUSH_BEHIND_SPAWN,
  RAGNA_ARENA_BOSS_SPAWN,
  RAGNA_ARENA_CENTER,
  RAGNA_ARENA_FLOOR_Y,
  RAGNA_ARENA_RADIUS,
} from './ragnaArena';
import { createRagnaRig, RagnaRig } from './ragnaModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const RAGNA_BOSS_MAX_HP = 50_000_000;
export const RAGNA_TOKEN_DROP_RATE = 0.05;

export function rollRagnaTokenDrop(
  rng: () => number = Math.random,
  luckMultiplier = 1,
): boolean {
  const safeLuck = Number.isFinite(luckMultiplier) && luckMultiplier > 1 ? luckMultiplier : 1;
  return rng() < Math.min(1, RAGNA_TOKEN_DROP_RATE * safeLuck);
}

export interface RagnaBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onRagnaBurst?: (pos: THREE.Vector3, colorHex?: number) => void;
  onAmbushKickImpact?: (pos: THREE.Vector3) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'sword' | 'thunder' | 'magic' | 'impact') => void;
}

export type RagnaAmbushPhase =
  | 'idle'
  | 'behind_appear'
  | 'kick_windup'
  | 'kick_strike'
  | 'official_fight';

type RagnaCombatStyle =
  | 'greatsword-berserk'
  | 'chain-snare'
  | 'blink-ambush'
  | 'crimson-overdrive';

type RagnaMoveState =
  | 'idle'
  | 'stalk'
  | 'evade'
  | 'blink_fade'
  | 'blink_strike'
  | 'sword_windup'
  | 'sword_slash'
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
  private ambushPhase: RagnaAmbushPhase = 'idle';
  private ambushTimer = 0;
  private ambushKickSent = false;

  private phase: BossPhase = 1;
  private hp = RAGNA_BOSS_MAX_HP;
  private readonly maxHp = RAGNA_BOSS_MAX_HP;
  private pos = RAGNA_ARENA_BOSS_SPAWN.clone();
  private yaw = 0;

  private state: RagnaMoveState = 'idle';
  private style: RagnaCombatStyle = 'greatsword-berserk';
  private styleSwitchTimer = 5.2;
  private stateTimer = 0;
  private attackCooldown = 0.7;
  private evadeCooldown = 0;
  private blinkCooldown = 4.2;
  private chainCooldown = 3.0;
  private breakerCooldown = 4.4;
  private ruptureCooldown = 5.2;
  private comboStep = 0;
  private hitApplied = false;
  private hitFlashTimer = 0;
  private animTime = 0;
  private graceTimer = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;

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
  private domainOverride: GojoDomainOverride | null = null;

  constructor(private readonly scene: THREE.Scene) {
    this.rig = createRagnaRig({ variant: 'boss' });
    // Towering giant monster silhouette distinct from every other boss
    this.rig.root.scale.setScalar(1.85);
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
      regG(new THREE.RingGeometry(4.8, 6.4, 40)),
      this.ringTelegraphMat,
    );
    this.ringTelegraphMesh.rotation.x = -Math.PI / 2;
    this.ringTelegraphMesh.visible = false;
    this.scene.add(this.ringTelegraphMesh);

    this.dashLineMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.dashLineMesh = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(1.75, 16.0)),
      this.dashLineMat,
    );
    this.dashLineMesh.rotation.x = -Math.PI / 2;
    this.dashLineMesh.visible = false;
    this.scene.add(this.dashLineMesh);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.ringTelegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    if (override) {
      this.group.visible = this.isAlive();
    }
  }

  public setArenaActive(active: boolean): void {
    if (this.domainOverride) {
      this.group.visible = this.isAlive();
      return;
    }
    this.group.visible = active;
    if (!active) {
      this.ringTelegraphMesh.visible = false;
      this.dashLineMesh.visible = false;
      this.hasPrevPlayer = false;
      this.ambushPhase = 'idle';
      this.ambushKickSent = false;
      this.group.scale.setScalar(1);
      if (this.status === 'fighting' || this.status === 'awakening') {
        this.status = 'dormant';
        this.state = 'idle';
      }
    }
  }

  /**
   * Starts the surprise underground corridor ambush:
   * Spawns RAGNA right behind the player inside the corridor and winds up a heavy launch kick.
   */
  public beginCorridorAmbush(callbacks?: RagnaBossCallbacks): void {
    if (this.hp <= 0 || this.status === 'defeated') {
      this.hp = this.maxHp;
      this.phase = 1;
    }
    this.group.visible = true;
    this.group.scale.setScalar(1);
    this.status = 'awakening';
    this.ambushPhase = 'behind_appear';
    this.ambushTimer = 0.38;
    this.ambushKickSent = false;
    this.state = 'idle';
    this.ringTelegraphMesh.visible = false;
    this.dashLineMesh.visible = false;

    this.pos.copy(RAGNA_AMBUSH_BEHIND_SPAWN);
    this.yaw = Math.PI; // Facing North (-Z) right toward the player's back
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    // Reset limbs cleanly for dramatic ambush appearance
    this.rig.hips.position.y = 1.02;
    this.rig.leftHip.rotation.set(0.25, 0, 0);
    this.rig.leftKnee.rotation.set(0.35, 0, 0);
    this.rig.rightHip.rotation.set(-0.15, 0, 0);
    this.rig.rightKnee.rotation.set(0.18, 0, 0);
    this.rig.torso.rotation.set(0.18, 0, 0);
    this.rig.rightShoulder.rotation.set(0.35, 0, -0.45);
    this.rig.leftShoulder.rotation.set(-0.25, 0, 0.45);
    this.rig.setOverdrive(1.1, this.animTime);

    callbacks?.onRagnaBurst?.(
      this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
      0xe11d48,
    );
    callbacks?.onAudioEvent?.('magic');
  }

  /**
   * Transitions from the corridor ambush directly into the official underground cavern duel,
   * activating Boss HUD + 50,000,000 HP bar.
   */
  public startOfficialBattle(callbacks?: RagnaBossCallbacks): void {
    this.group.visible = true;
    this.group.scale.setScalar(1);
    this.ambushPhase = 'official_fight';
    this.status = 'fighting';
    this.state = 'stalk';
    this.style = 'greatsword-berserk';
    this.graceTimer = 0.55;
    this.attackCooldown = 0.7;
    this.evadeCooldown = 0.8;
    this.blinkCooldown = 3.5;
    this.chainCooldown = 2.6;
    this.breakerCooldown = 4.2;
    this.ruptureCooldown = 5.0;

    // Place RAGNA inside the cavern center-north facing the player's arrival from the corridor
    if (this.pos.z > -956) {
      this.pos.copy(RAGNA_ARENA_BOSS_SPAWN);
      this.pos.z = -972;
    }
    this.yaw = 0;
    this.rig.leftHip.rotation.set(0, 0, 0);
    this.rig.leftKnee.rotation.set(0, 0, 0);
    this.rig.rightHip.rotation.set(0, 0, 0);
    this.rig.rightKnee.rotation.set(0, 0, 0);
    this.rig.torso.rotation.set(0.08, 0, 0);
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    this.phaseBannerAr = 'راغنا — وحش السلاسل والنصل الجحيمي (50,000,000 HP)';
    this.phaseBannerTimer = 2.8;
    callbacks?.onRagnaBurst?.(
      this.pos.clone().add(new THREE.Vector3(0, 2.0, 0)),
      0xf43f5e,
    );
    callbacks?.onAudioEvent?.('thunder');
  }

  public isAmbushing(): boolean {
    return (
      this.group.visible &&
      (this.ambushPhase === 'behind_appear' ||
        this.ambushPhase === 'kick_windup' ||
        this.ambushPhase === 'kick_strike')
    );
  }

  public getAmbushPhase(): RagnaAmbushPhase {
    return this.ambushPhase;
  }

  public isAlive(): boolean {
    return this.hp > 0 && this.status !== 'defeated';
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

  public getCombatPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.pos);
  }

  public getYaw(): number {
    return this.yaw;
  }

  public setCombatPoseForDomain(pos: THREE.Vector3, yaw: number): void {
    this.pos.copy(pos);
    this.yaw = yaw;
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
  }

  public getCombatRadius(): number {
    return 1.85;
  }

  public isFightable(inRagnaArena: boolean): boolean {
    return (
      inRagnaArena &&
      this.group.visible &&
      this.hp > 0 &&
      this.status === 'fighting' &&
      this.ambushPhase === 'official_fight'
    );
  }

  public getHudSnapshot(): BossHudSnapshot | null {
    // Only display the Boss UI & health bar once the player reaches the end of the corridor and combat begins
    if (!this.group.visible || this.ambushPhase !== 'official_fight' || this.status !== 'fighting') {
      return null;
    }
    const styleLabel =
      this.style === 'chain-snare'
        ? 'أسلوب السلاسل الجحيمية'
        : this.style === 'blink-ambush'
          ? 'أسلوب المباغتة الخاطفة'
          : this.style === 'crimson-overdrive'
            ? 'أسلوب الغضب القرمزي'
            : 'أسلوب السيف العملاق';
    return {
      bossId: 'ragna-boss',
      nameAr: `راغنا · ${styleLabel}`,
      nameEn: 'RAGNA — ABYSSAL CHAIN MONSTER',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      status: this.status,
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: false,
      gateLocked: false,
      exitUnlocked: false,
    };
  }

  public notifyPlayerAttack(playerPos: THREE.Vector3): void {
    if (!this.group.visible || this.status !== 'fighting' || this.ambushPhase !== 'official_fight') return;
    if (this.evadeCooldown > 0) return;
    if (
      this.state !== 'stalk' &&
      this.state !== 'sword_windup' &&
      this.state !== 'idle'
    ) {
      return;
    }
    const dist = Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    if (dist > 5.4) return;

    this.state = 'evade';
    this.stateTimer = 0.24;
    this.evadeCooldown = this.phase >= 3 ? 2.1 : 2.9;

    const toPlayerX = playerPos.x - this.pos.x;
    const toPlayerZ = playerPos.z - this.pos.z;
    const len = Math.max(0.01, Math.hypot(toPlayerX, toPlayerZ));
    const nx = toPlayerX / len;
    const nz = toPlayerZ / len;
    const sideSign = (this.comboStep + Math.floor(this.animTime * 2)) % 2 === 0 ? 1 : -1;
    const perpX = -nz * sideSign;
    const perpZ = nx * sideSign;
    this.evadeDir.set(perpX * 0.88 - nx * 0.3, 0, perpZ * 0.88 - nz * 0.3).normalize();
    this.attackCooldown = 0.16;
    this.warningAr = 'راغنا يتملص جانبياً بسرعة مرعبة!';
    this.warningTimer = 0.8;
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks: RagnaBossCallbacks,
  ): number {
    if (
      !this.group.visible ||
      this.hp <= 0 ||
      this.status === 'defeated' ||
      this.ambushPhase !== 'official_fight'
    ) {
      return 0;
    }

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
      this.style = 'crimson-overdrive';
      this.phaseBannerAr = 'راغنا يطلق الغضب القرمزي الكامل — سلاسل وسيف مدمر!';
      this.phaseBannerTimer = 2.6;
      callbacks.onAudioEvent?.('magic');
      callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 0xf43f5e);
    } else if (pct <= 0.66 && this.phase < 2) {
      this.phase = 2;
      this.style = 'blink-ambush';
      this.phaseBannerAr = 'راغنا يبدّل أسلوبه — مباغتة السلاسل والاختفاء!';
      this.phaseBannerTimer = 2.4;
      callbacks.onAudioEvent?.('thunder');
      callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfbbf24);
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
   * Immediate respawn upon defeat at full 50,000,000 HP so RAGNA returns immediately.
   */
  public resetImmediateRespawn(callbacks?: RagnaBossCallbacks): void {
    this.hp = this.maxHp;
    this.phase = 1;
    this.status = 'fighting';
    this.ambushPhase = 'official_fight';
    this.state = 'stalk';
    this.style = 'greatsword-berserk';
    this.styleSwitchTimer = 5.0;
    this.pos.copy(RAGNA_ARENA_BOSS_SPAWN);
    this.yaw = 0;
    this.stateTimer = 0;
    this.attackCooldown = 0.85;
    this.evadeCooldown = 0.6;
    this.blinkCooldown = 3.5;
    this.chainCooldown = 2.8;
    this.breakerCooldown = 4.0;
    this.ruptureCooldown = 5.0;
    this.graceTimer = 0.85;
    this.group.scale.setScalar(1);
    this.ringTelegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = 'عاد راغنا للظهور فوراً بكامل قوته (50,000,000 HP)!';
    this.phaseBannerTimer = 2.6;
    this.rig.setFlash(0);
    this.rig.setOverdrive(0.45, this.animTime);
    this.group.position.copy(this.pos);
    this.group.rotation.y = 0;
    callbacks?.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 0xf43f5e);
    callbacks?.onRespawned?.();
  }

  private predictTargetPos(basePos: THREE.Vector3, leadSec: number): THREE.Vector3 {
    this.predictedPos.set(
      basePos.x + THREE.MathUtils.clamp(this.playerVel.x * leadSec, -7.0, 7.0),
      basePos.y,
      basePos.z + THREE.MathUtils.clamp(this.playerVel.z * leadSec, -7.0, 7.0),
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

    if (!this.group.visible && !this.domainOverride) return;

    this.rig.setOverdrive(
      this.isAmbushing()
        ? 1.45
        : this.phase >= 3
          ? 1.65
          : this.phase === 2
            ? 1.05
            : 0.48,
      this.animTime,
    );

    // Handle the custom underground corridor surprise kick sequence first
    if (this.ambushPhase !== 'official_fight' && this.ambushPhase !== 'idle') {
      this.updateAmbushSequence(dt, playerPos, callbacks);
      this.group.position.copy(this.pos);
      this.group.rotation.y = this.yaw;
      return;
    }

    if (this.status === 'dormant') {
      this.rig.hips.position.y = 1.02 + Math.sin(this.animTime * 2.5) * 0.025;
      this.rig.torso.rotation.set(0.06, 0, 0);
      this.rig.rightShoulder.rotation.set(0.22, 0, -0.25);
      this.rig.leftShoulder.rotation.set(0.18, 0, 0.25);
      this.group.position.copy(this.pos);
      return;
    }

    if (this.status === 'defeated') return;

    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.evadeCooldown = Math.max(0, this.evadeCooldown - dt);
    this.blinkCooldown = Math.max(0, this.blinkCooldown - dt);
    this.chainCooldown = Math.max(0, this.chainCooldown - dt);
    this.breakerCooldown = Math.max(0, this.breakerCooldown - dt);
    this.ruptureCooldown = Math.max(0, this.ruptureCooldown - dt);

    // Dynamic combat style switching mid-battle
    this.styleSwitchTimer -= dt;
    if (this.styleSwitchTimer <= 0) {
      this.styleSwitchTimer = this.phase >= 3 ? 3.5 : 5.0;
      const styles: RagnaCombatStyle[] =
        this.phase >= 3
          ? ['crimson-overdrive', 'blink-ambush', 'chain-snare', 'greatsword-berserk']
          : ['greatsword-berserk', 'chain-snare', 'blink-ambush'];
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

  private updateAmbushSequence(
    dt: number,
    playerPos: THREE.Vector3,
    callbacks: RagnaBossCallbacks,
  ): void {
    this.ambushTimer = Math.max(0, this.ambushTimer - dt);
    // Keep facing the player's back along the corridor
    const dx = playerPos.x - this.pos.x;
    const dz = playerPos.z - this.pos.z;
    if (Math.hypot(dx, dz) > 0.05) {
      this.yaw = Math.atan2(dx, dz);
    }

    if (this.ambushPhase === 'behind_appear') {
      const p = 1 - this.ambushTimer / 0.38;
      this.rig.hips.position.y = 0.88 + p * 0.16;
      this.rig.torso.rotation.set(0.32 - p * 0.14, 0, 0);
      this.rig.head.rotation.x = -0.18;
      this.rig.rightShoulder.rotation.set(0.45, 0, -0.58);
      this.rig.leftShoulder.rotation.set(-0.35, 0, 0.58);
      this.rig.leftChainWhip.rotation.x = Math.sin(p * Math.PI * 3) * 0.35;
      if (this.ambushTimer <= 0) {
        this.ambushPhase = 'kick_windup';
        this.ambushTimer = 0.22;
        callbacks.onAudioEvent?.('sword');
      }
      return;
    }

    if (this.ambushPhase === 'kick_windup') {
      const p = 1 - this.ambushTimer / 0.22;
      // Lean backward and coil left leg high for devastating heavy kick
      this.rig.torso.rotation.set(-0.28 * p, 0.25 * p, 0);
      this.rig.leftHip.rotation.x = THREE.MathUtils.lerp(0.25, 0.72, p);
      this.rig.leftKnee.rotation.x = THREE.MathUtils.lerp(0.35, 1.35, p);
      this.rig.rightHip.rotation.x = -0.22 * p;
      this.rig.rightShoulder.rotation.set(0.45, 0, -0.75);
      this.rig.leftShoulder.rotation.set(-0.65 * p, 0, 0.65);
      if (this.ambushTimer <= 0) {
        this.ambushPhase = 'kick_strike';
        this.ambushTimer = 0.55;
      }
      return;
    }

    if (this.ambushPhase === 'kick_strike') {
      const p = 1 - this.ambushTimer / 0.55;
      const snap = Math.min(1, p / 0.28);
      // Explosive heavy kick snap forward into the player's back
      this.rig.torso.rotation.set(-0.28 + snap * 0.45, 0.25 - snap * 0.55, 0);
      this.rig.leftHip.rotation.x = THREE.MathUtils.lerp(0.72, -1.55, snap);
      this.rig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.35, -0.1, snap);
      this.rig.rightHip.rotation.x = -0.18;
      this.rig.leftChainWhip.rotation.z = Math.sin(p * Math.PI * 2) * 0.75;

      if (!this.ambushKickSent && p >= 0.16) {
        this.ambushKickSent = true;
        callbacks.onAmbushKickImpact?.(this.pos.clone());
        callbacks.onRagnaBurst?.(
          playerPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
          0xf43f5e,
        );
        callbacks.onAudioEvent?.('impact');
      }

      if (this.ambushTimer <= 0) {
        // Leap forward deep into the cavern waiting for player arrival at corridor end
        this.rig.leftHip.rotation.set(0, 0, 0);
        this.rig.leftKnee.rotation.set(0, 0, 0);
        this.rig.torso.rotation.set(0.08, 0, 0);
        this.pos.set(0, RAGNA_ARENA_FLOOR_Y, -972);
        this.yaw = 0;
        this.ambushPhase = 'idle';
      }
    }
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
      this.pos.x += this.evadeDir.x * 21.0 * dt;
      this.pos.z += this.evadeDir.z * 21.0 * dt;
      this.rig.hips.position.y =
        1.02 + Math.sin((1 - Math.max(0, this.stateTimer) / 0.24) * Math.PI) * 0.45;
      this.rig.torso.rotation.x = 0.28;
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 1.02;
        this.state = 'stalk';
      }
      return;
    }

    if (this.state === 'blink_fade') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.28;
      this.group.scale.setScalar(Math.max(0.18, 1 - p * 0.82));
      this.rig.leftChainWhip.rotation.y += dt * 16;
      if (this.stateTimer <= 0) {
        const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
        // Blink directly behind the target's facing direction or flank
        const behindAngle = Math.atan2(this.pos.x - playerPos.x, this.pos.z - playerPos.z) + Math.PI;
        const flankX = playerPos.x + Math.sin(behindAngle + 0.35) * 3.1;
        const flankZ = playerPos.z + Math.cos(behindAngle + 0.35) * 3.1;
        this.pos.set(flankX, floorY, flankZ);
        this.clampToArena();
        this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
        this.group.scale.setScalar(1);
        this.state = 'blink_strike';
        this.stateTimer = 0.26;
        this.hitApplied = false;
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xf43f5e);
        callbacks.onAudioEvent?.('sword');
      }
      return;
    }

    if (this.state === 'blink_strike') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.26;
      this.rig.torso.rotation.set(0.24, -0.55 + p * 1.45, 0);
      this.rig.rightShoulder.rotation.set(-1.65 + p * 2.4, 0.45, -0.4);
      this.rig.leftShoulder.rotation.set(-1.2 + p * 1.8, -0.3, 0.45);
      this.rig.leftChainWhip.rotation.x = -0.6 + p * 1.6;
      if (!this.hitApplied && p >= 0.32) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 4.8) {
          callbacks.onPlayerDamaged(this.phase >= 3 ? 2350 : 1850, 'مباغتة راغنا الخاطفة');
          callbacks.onAudioEvent?.('impact');
        }
      }
      if (this.stateTimer <= 0) {
        this.rig.torso.rotation.set(0, 0, 0);
        this.state = 'stalk';
        this.blinkCooldown = this.phase >= 3 ? 3.2 : 4.8;
        this.attackCooldown = 0.42;
      }
      return;
    }

    if (this.state === 'sword_windup') {
      this.stateTimer -= dt;
      const aim = this.predictTargetPos(playerPos, 0.2);
      this.yaw = Math.atan2(aim.x - this.pos.x, aim.z - this.pos.z);
      const p = 1 - Math.max(0, this.stateTimer) / 0.18;
      this.rig.rightShoulder.rotation.set(-1.65 * p, 0, -0.55);
      this.rig.torso.rotation.y = -0.55 * p;
      if (this.stateTimer <= 0) {
        this.state = 'sword_slash';
        this.stateTimer = 0.24;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('sword');
      }
      return;
    }

    if (this.state === 'sword_slash') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.24;
      if (dist > 2.4) {
        this.pos.x += Math.sin(this.yaw) * 15.5 * dt;
        this.pos.z += Math.cos(this.yaw) * 15.5 * dt;
      }
      const dir = this.comboStep % 2 === 0 ? 1 : -1;
      this.rig.torso.rotation.y = dir * (-0.55 + p * 1.35);
      this.rig.rightShoulder.rotation.set(-1.4 + p * 2.35, dir * 0.45, -0.35);
      this.rig.leftShoulder.rotation.set(-0.95 + p * 1.5, 0, 0.35);
      this.rig.chainTrail.rotation.y = Math.sin(p * Math.PI * 2) * 0.95;
      this.rig.leftChainWhip.rotation.x = Math.sin(p * Math.PI) * 0.85;

      if (!this.hitApplied && p >= 0.34) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 4.7) {
          callbacks.onPlayerDamaged(this.phase >= 3 ? 2150 : 1700, 'قطعة السيف المتصدع');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.comboStep += 1;
        if (this.comboStep < (this.phase >= 2 ? 3 : 2) && dist <= 5.2) {
          this.state = 'sword_windup';
          this.stateTimer = 0.14;
        } else {
          this.state = 'stalk';
          this.attackCooldown = this.phase >= 3 ? 0.36 : 0.6;
          this.rig.torso.rotation.y = 0;
        }
      }
      return;
    }

    if (this.state === 'chain_windup') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 0.45;
      const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
      this.ringTelegraphMesh.visible = true;
      this.ringTelegraphMesh.position.set(this.pos.x, floorY + 0.05, this.pos.z);
      this.ringTelegraphMat.opacity = 0.28 + p * 0.65;
      this.ringTelegraphMesh.scale.setScalar(0.9 + p * 0.3);
      this.rig.leftShoulder.rotation.set(-1.45, 0, 1.15);
      this.rig.leftChainWhip.rotation.y = this.animTime * 18;
      this.rig.chainTrail.rotation.y = this.animTime * 16;
      if (this.stateTimer <= 0) {
        this.ringTelegraphMesh.visible = false;
        this.state = 'chain_sweep';
        this.stateTimer = 0.34;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('sword');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xf43f5e);
      }
      return;
    }

    if (this.state === 'chain_sweep') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.34;
      this.yaw += dt * 20;
      this.rig.leftShoulder.rotation.set(-1.15, 0, 1.38);
      this.rig.leftChainWhip.rotation.y = p * Math.PI * 5;
      this.rig.chainTrail.rotation.y = p * Math.PI * 4;
      if (!this.hitApplied && p >= 0.3) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 7.4) {
          callbacks.onPlayerDamaged(this.phase >= 3 ? 2450 : 1950, 'دوامة السلاسل الجحيمية');
          callbacks.onAudioEvent?.('impact');
        }
      }
      if (this.stateTimer <= 0) {
        this.rig.leftChainWhip.rotation.set(0, 0, 0);
        this.state = 'stalk';
        this.chainCooldown = this.phase >= 3 ? 2.9 : 4.2;
        this.attackCooldown = 0.5;
      }
      return;
    }

    if (this.state === 'breaker_leap') {
      const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.52;
      this.pos.x = THREE.MathUtils.lerp(this.leapStart.x, this.leapTarget.x, p);
      this.pos.z = THREE.MathUtils.lerp(this.leapStart.z, this.leapTarget.z, p);
      this.pos.y = floorY + Math.sin(p * Math.PI) * 4.4;
      this.ringTelegraphMesh.visible = true;
      this.ringTelegraphMesh.position.set(
        this.leapTarget.x,
        floorY + 0.05,
        this.leapTarget.z,
      );
      this.ringTelegraphMat.opacity = 0.35 + p * 0.55;
      this.ringTelegraphMesh.scale.setScalar(1.0);
      this.rig.rightShoulder.rotation.set(-2.15, 0, -0.2);
      this.rig.leftShoulder.rotation.set(-2.15, 0, 0.2);
      if (this.stateTimer <= 0) {
        this.pos.y = floorY;
        this.ringTelegraphMesh.visible = false;
        this.state = 'breaker_slam';
        this.stateTimer = 0.28;
        this.hitApplied = false;
        callbacks.onAudioEvent?.('impact');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xf43f5e);
      }
      return;
    }

    if (this.state === 'breaker_slam') {
      this.stateTimer -= dt;
      this.rig.torso.rotation.x = 0.44;
      this.rig.rightShoulder.rotation.set(0.68, 0, -0.25);
      this.rig.leftShoulder.rotation.set(0.68, 0, 0.25);
      if (!this.hitApplied) {
        this.hitApplied = true;
        if (playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 6.8) {
          callbacks.onPlayerDamaged(2600, 'زلزال السيف العملاق');
        }
      }
      if (this.stateTimer <= 0) {
        this.rig.torso.rotation.x = 0;
        this.state = 'stalk';
        this.breakerCooldown = this.phase >= 3 ? 3.6 : 5.0;
        this.attackCooldown = 0.6;
      }
      return;
    }

    if (this.state === 'rupture_charge') {
      this.stateTimer -= dt;
      const aim = this.predictTargetPos(playerPos, 0.34);
      this.yaw = Math.atan2(aim.x - this.pos.x, aim.z - this.pos.z);
      const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
      this.dashLineMesh.visible = true;
      this.dashLineMat.opacity = 0.35 + Math.sin(this.animTime * 26) * 0.25;
      this.dashLineMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 8.0,
        floorY + 0.05,
        this.pos.z + Math.cos(this.yaw) * 8.0,
      );
      this.dashLineMesh.rotation.y = this.yaw;
      this.rig.hips.position.y = 0.86;
      this.rig.torso.rotation.x = 0.38;
      this.rig.rightShoulder.rotation.set(0.55, 0, -0.35);
      if (this.stateTimer <= 0) {
        this.dashLineMesh.visible = false;
        this.state = 'rupture_dash';
        this.stateTimer = 0.34;
        this.hitApplied = false;
        this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        callbacks.onAudioEvent?.('thunder');
        callbacks.onRagnaBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xf43f5e);
      }
      return;
    }

    if (this.state === 'rupture_dash') {
      this.stateTimer -= dt;
      this.pos.x += this.dashDir.x * 38 * dt;
      this.pos.z += this.dashDir.z * 38 * dt;
      this.rig.torso.rotation.x = 0.48;
      if (!this.hitApplied && playerAlive && this.graceTimer <= 0 && this.pos.distanceTo(playerPos) <= 3.9) {
        this.hitApplied = true;
        callbacks.onPlayerDamaged(2850, 'اندفاع راغنا الدموي');
        callbacks.onRagnaBurst?.(playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf43f5e);
      }
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 1.02;
        this.rig.torso.rotation.x = 0;
        this.state = 'stalk';
        this.ruptureCooldown = this.phase >= 3 ? 3.4 : 5.2;
        this.attackCooldown = 0.45;
      }
      return;
    }

    // Default 'stalk' — fast aggressive pursuit & dynamic style weaving
    faceSmooth(16);
    const speed = this.phase >= 3 ? 12.2 : this.phase === 2 ? 10.8 : 9.6;
    if (dist > 3.2) {
      const aim = this.predictTargetPos(this.targetSpot, 0.25);
      const ax = aim.x - this.pos.x;
      const az = aim.z - this.pos.z;
      const al = Math.max(0.01, Math.hypot(ax, az));
      const fx = ax / al;
      const fz = az / al;
      const strafe =
        Math.sin(this.animTime * 4.4) * (this.style === 'chain-snare' ? 0.44 : 0.26);
      this.pos.x += (fx - fz * strafe) * speed * dt;
      this.pos.z += (fz + fx * strafe) * speed * dt;
    }

    const stride = this.animTime * 13.5;
    const legSwing = dist > 3.2 ? Math.sin(stride) * 0.66 : Math.sin(this.animTime * 4) * 0.08;
    this.rig.hips.position.y =
      1.02 + Math.abs(Math.sin(stride)) * (dist > 3.2 ? 0.07 : 0.015);
    this.rig.torso.rotation.set(dist > 3.2 ? 0.26 : 0.06, 0, 0);
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.7);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.7);
    this.rig.rightShoulder.rotation.set(0.38, 0, -0.34);
    this.rig.leftShoulder.rotation.set(-0.25 - legSwing * 0.4, 0, 0.3);
    this.rig.capeGroup.rotation.x = dist > 3.2 ? 0.44 : 0.14;
    this.rig.leftChainWhip.rotation.z = Math.sin(this.animTime * 3.8) * 0.18;

    if (this.graceTimer > 0) return;

    if (
      (this.style === 'blink-ambush' || this.phase >= 2) &&
      this.blinkCooldown <= 0 &&
      dist >= 4.5 &&
      dist <= 20
    ) {
      this.state = 'blink_fade';
      this.stateTimer = 0.28;
      this.warningAr = 'تحذير: راغنا يختفي لمباغتتك من الخلف!';
      this.warningTimer = 0.9;
      callbacks.onAudioEvent?.('magic');
      return;
    }

    if (this.ruptureCooldown <= 0 && dist >= 6.0 && dist <= 20) {
      this.state = 'rupture_charge';
      this.stateTimer = 0.48;
      this.warningAr = 'تحذير: راغنا يستعد للاندفاع الدموي!';
      this.warningTimer = 0.9;
      callbacks.onAudioEvent?.('thunder');
      return;
    }

    if (
      (this.style === 'crimson-overdrive' || this.style === 'greatsword-berserk') &&
      this.breakerCooldown <= 0 &&
      dist >= 4.8 &&
      dist <= 18
    ) {
      this.state = 'breaker_leap';
      this.stateTimer = 0.52;
      this.leapStart.copy(this.pos);
      const aim = this.predictTargetPos(playerPos, 0.42);
      const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
      this.leapTarget.set(aim.x, floorY, aim.z);
      this.warningAr = 'راغنا يقفز لتحطيم موقعك!';
      this.warningTimer = 0.85;
      callbacks.onAudioEvent?.('magic');
      return;
    }

    if (this.chainCooldown <= 0 && dist <= 6.8) {
      this.state = 'chain_windup';
      this.stateTimer = 0.45;
      this.warningAr = 'احذر: دوامة السلاسل الجحيمية قادمة!';
      this.warningTimer = 0.85;
      callbacks.onAudioEvent?.('sword');
      return;
    }

    if (this.attackCooldown <= 0 && dist <= 4.6) {
      this.state = 'sword_windup';
      this.stateTimer = 0.18;
      this.comboStep = 0;
    }
  }

  private clampToArena(): void {
    const cx = this.domainOverride ? this.domainOverride.center.x : RAGNA_ARENA_CENTER.x;
    const cz = this.domainOverride ? this.domainOverride.center.z : RAGNA_ARENA_CENTER.z;
    const floorY = this.domainOverride ? this.domainOverride.floorY : RAGNA_ARENA_FLOOR_Y;
    const maxR = (this.domainOverride ? this.domainOverride.radius : RAGNA_ARENA_RADIUS) - 1.9;
    const dx = this.pos.x - cx;
    const dz = this.pos.z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq > maxR * maxR) {
      const d = Math.sqrt(dSq);
      this.pos.x = cx + (dx / d) * maxR;
      this.pos.z = cz + (dz / d) * maxR;
    }
    if (this.state !== 'breaker_leap') {
      this.pos.y = floorY;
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
