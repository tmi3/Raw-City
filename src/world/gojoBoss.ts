import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import { CollisionWorld } from './physics';
import { createGojoRig, GojoRig } from './gojoModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const GOJO_ARENA_CENTER = { x: 19.5, y: 0, z: -66.5 } as const;
export const GOJO_ARENA_RADIUS = 8.6;
export const GOJO_ARENA_FLOOR_Y = 0.06;
export const GOJO_BOSS_MAX_HP = 400_000_000;
export const GOJO_PHASE2_HP = 200_000_000;
export const GOJO_RESPAWN_DELAY_SEC = 12;

export interface GojoBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onPullPlayer?: (pullDelta: THREE.Vector3) => void;
  onKnockbackPlayer?: (dir: THREE.Vector3, force: number) => void;
  onBlueBurst?: (pos: THREE.Vector3) => void;
  onRedBurst?: (pos: THREE.Vector3) => void;
  onPurpleBurst?: (pos: THREE.Vector3) => void;
  onInfinityPulse?: (pos: THREE.Vector3) => void;
  onInfinityCinematicStart?: (durationSec: number) => void;
  onUnlimitedVoidStart?: (pos: THREE.Vector3, durationSec: number) => void;
  onPhase2Transition?: (pos: THREE.Vector3) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'blue' | 'red' | 'purple' | 'infinity' | 'void' | 'impact') => void;
  onInfinityAudioStop?: () => void;
}

interface LimitlessProjectile {
  kind: 'red' | 'purple';
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  knockback: number;
  life: number;
}

type GojoMoveState =
  | 'idle'
  | 'chase'
  | 'melee_windup'
  | 'melee_strike'
  | 'blue_cast'
  | 'red_cast'
  | 'purple_charge'
  | 'purple_fire'
  | 'infinity_cast'
  | 'void_cast'
  | 'phase_shift';

export class GojoBoss {
  public readonly arenaGroup = new THREE.Group();
  public readonly bossGroup = new THREE.Group();
  private readonly rig: GojoRig;
  private readonly arenaSealMesh: THREE.Mesh;
  private readonly arenaSealMat: THREE.MeshBasicMaterial;
  private readonly telegraphMesh: THREE.Mesh;
  private readonly telegraphMat: THREE.MeshBasicMaterial;
  private readonly voidDomeMesh: THREE.Mesh;
  private readonly voidDomeMat: THREE.MeshBasicMaterial;
  private readonly beaconMesh: THREE.Mesh;
  private readonly beaconMat: THREE.MeshBasicMaterial;

  private readonly redProjGeo: THREE.SphereGeometry;
  private readonly redProjMat: THREE.MeshStandardMaterial;
  private readonly purpleProjGeo: THREE.SphereGeometry;
  private readonly purpleProjMat: THREE.MeshStandardMaterial;
  private readonly projRingGeo: THREE.TorusGeometry;
  private readonly projRingMat: THREE.MeshBasicMaterial;

  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];
  private readonly projectiles: LimitlessProjectile[] = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = GOJO_BOSS_MAX_HP;
  private readonly maxHp = GOJO_BOSS_MAX_HP;
  private readonly pos = new THREE.Vector3(GOJO_ARENA_CENTER.x, GOJO_ARENA_FLOOR_Y, GOJO_ARENA_CENTER.z);
  private yaw = 0;

  private state: GojoMoveState = 'idle';
  private stateTimer = 0;
  private awakeningTimer = 0;
  private defeatedTimer = 0;
  private hitFlashTimer = 0;
  private animTime = 0;
  private infinityActive = false;
  private infinityPulseTimer = 0;
  private infinityShowcaseTimer = 0;
  private infinityActivationAudioPlayed = false;

  private meleeCooldown = 0.7;
  private blueCooldown = 3.2;
  private redCooldown = 4.6;
  private purpleCooldown = 8.5;
  private infinityCooldown = 9.0;
  private voidCooldown = 14.0;

  private stepHitApplied = false;
  private meleeStep = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private readonly targetSpot = new THREE.Vector3();
  private readonly lastAttackerPos = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();
  private readonly scratchDir = new THREE.Vector3();
  private readonly scratchPull = new THREE.Vector3();
  private readonly scratchBurstPos = new THREE.Vector3();
  private domainOverride: GojoDomainOverride | null = null;

  constructor(private readonly scene: THREE.Scene, physics: CollisionWorld) {
    this.rig = createGojoRig();
    this.bossGroup.add(this.rig.root);
    this.bossGroup.position.copy(this.pos);
    this.scene.add(this.bossGroup);

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposablesGeo.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.disposablesMat.push(m);
      return m;
    };

    // Open-city walkable Gojo Arena (no gates or walls)
    this.arenaGroup.position.set(GOJO_ARENA_CENTER.x, 0, GOJO_ARENA_CENTER.z);

    const floorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x161b28,
        roughness: 0.76,
        metalness: 0.22,
      }),
    );
    const rimMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.5,
        metalness: 0.45,
      }),
    );
    const limitAccentMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x6366f1),
        emissiveIntensity: 1.35,
        roughness: 0.25,
        toneMapped: false,
      }),
    );
    const pillarMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1e2536,
        roughness: 0.72,
        metalness: 0.28,
      }),
    );

    const floorSlab = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(GOJO_ARENA_RADIUS, GOJO_ARENA_RADIUS + 0.35, GOJO_ARENA_FLOOR_Y, 12)),
      floorMat,
    );
    floorSlab.position.y = GOJO_ARENA_FLOOR_Y * 0.5;
    floorSlab.receiveShadow = true;
    this.arenaGroup.add(floorSlab);

    const outerRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(GOJO_ARENA_RADIUS - 0.5, GOJO_ARENA_RADIUS - 0.08, 36)),
      rimMat,
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = GOJO_ARENA_FLOOR_Y + 0.01;
    this.arenaGroup.add(outerRing);

    const limitRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(4.35, 4.55, 48)),
      limitAccentMat,
    );
    limitRing.rotation.x = -Math.PI / 2;
    limitRing.position.y = GOJO_ARENA_FLOOR_Y + 0.012;
    this.arenaGroup.add(limitRing);

    // Centered Limitless Seal on arena floor
    this.arenaSealMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.arenaSealMesh = new THREE.Mesh(
      regG(new THREE.RingGeometry(1.4, 2.75, 6)),
      this.arenaSealMat,
    );
    this.arenaSealMesh.rotation.x = -Math.PI / 2;
    this.arenaSealMesh.position.y = GOJO_ARENA_FLOOR_Y + 0.016;
    this.arenaGroup.add(this.arenaSealMesh);

    // 4 Open Corner Pillars with Limitless cyan crystals
    const pillarOffsets: Array<[number, number]> = [
      [-6.4, -6.4],
      [6.4, -6.4],
      [-6.4, 6.4],
      [6.4, 6.4],
    ];
    for (const [ox, oz] of pillarOffsets) {
      const plinth = new THREE.Mesh(regG(new THREE.BoxGeometry(1.0, 0.42, 1.0)), pillarMat);
      plinth.position.set(ox, 0.21, oz);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const shaft = new THREE.Mesh(regG(new THREE.BoxGeometry(0.64, 3.6, 0.64)), pillarMat);
      shaft.position.set(ox, 2.22, oz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;

      const cap = new THREE.Mesh(regG(new THREE.BoxGeometry(0.92, 0.26, 0.92)), rimMat);
      cap.position.set(ox, 4.15, oz);
      cap.castShadow = true;

      const crystal = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.28, 0)), limitAccentMat);
      crystal.position.set(ox, 4.6, oz);
      this.arenaGroup.add(plinth, shaft, cap, crystal);

      physics.addCenteredBox(
        GOJO_ARENA_CENTER.x + ox,
        2.1,
        GOJO_ARENA_CENTER.z + oz,
        0.92,
        4.2,
        0.92,
        'solid',
        'stone',
        'gojo-arena-pillar',
      );
    }

    // Distant sky beacon beam over Gojo arena
    this.beaconMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.beaconMesh = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.28, 0.65, 36, 14, 1, true)), this.beaconMat);
    this.beaconMesh.position.set(0, 18, 0);
    this.arenaGroup.add(this.beaconMesh);

    // Ground technique telegraph circle
    this.telegraphMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.telegraphMesh = new THREE.Mesh(regG(new THREE.RingGeometry(0.3, 4.4, 36)), this.telegraphMat);
    this.telegraphMesh.rotation.x = -Math.PI / 2;
    this.telegraphMesh.position.y = GOJO_ARENA_FLOOR_Y + 0.04;
    this.telegraphMesh.visible = false;
    this.scene.add(this.telegraphMesh);

    // Unlimited Void cosmic arena dome
    this.voidDomeMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x1e1b4b,
        wireframe: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.voidDomeMesh = new THREE.Mesh(regG(new THREE.SphereGeometry(GOJO_ARENA_RADIUS + 0.6, 24, 16)), this.voidDomeMat);
    this.voidDomeMesh.position.set(GOJO_ARENA_CENTER.x, 1.5, GOJO_ARENA_CENTER.z);
    this.voidDomeMesh.visible = false;
    this.scene.add(this.voidDomeMesh);

    // Projectile shared geo & mats
    this.redProjGeo = regG(new THREE.SphereGeometry(0.46, 16, 12));
    this.redProjMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xfca5a5,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 2.7,
        roughness: 0.12,
        toneMapped: false,
      }),
    );
    this.purpleProjGeo = regG(new THREE.SphereGeometry(0.88, 20, 16));
    this.purpleProjMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xe9d5ff,
        emissive: new THREE.Color(0x9333ea),
        emissiveIntensity: 3.1,
        roughness: 0.1,
        toneMapped: false,
      }),
    );
    this.projRingGeo = regG(new THREE.TorusGeometry(0.95, 0.045, 8, 24));
    this.projRingMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.8,
        toneMapped: false,
      }),
    );

    this.scene.add(this.arenaGroup);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.clearProjectiles();
    this.telegraphMesh.visible = false;
    this.voidDomeMesh.visible = false;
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
      this.voidDomeMesh.visible = false;
      this.clearProjectiles();
    }
  }

  public getStatus(): BossStatus {
    return this.status;
  }

  public isAlive(): boolean {
    return this.status !== 'defeated' && this.hp > 0;
  }

  public isFightable(): boolean {
    return this.status === 'fighting' || this.status === 'dormant' || this.status === 'awakening' || this.status === 'transforming';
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

  public getInfinityFocusWorldPositions(faceOut: THREE.Vector3, handOut: THREE.Vector3): boolean {
    if (!this.isAlive() || !this.bossGroup.visible) return false;
    this.bossGroup.updateMatrixWorld(true);
    this.rig.head.getWorldPosition(faceOut);
    faceOut.y += 0.08;
    this.rig.rightHand.getWorldPosition(handOut);
    handOut.y -= 0.03;
    return true;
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

  public getRespawnRemainingSec(): number {
    return this.status === 'defeated' ? Math.max(0, Math.ceil(this.defeatedTimer)) : 0;
  }

  public isPlayerNearArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - GOJO_ARENA_CENTER.x;
    const dz = playerPos.z - GOJO_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (GOJO_ARENA_RADIUS + 4.5) ** 2;
  }

  public isPlayerInsideArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - GOJO_ARENA_CENTER.x;
    const dz = playerPos.z - GOJO_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (GOJO_ARENA_RADIUS + 0.4) ** 2;
  }

  public getHudSnapshot(): BossHudSnapshot {
    const phaseLabelAr =
      this.phase >= 2
        ? 'الطور ٢ · تفعيل INFINITY واللانهائية المطلقة'
        : 'الطور ١ · تقنيات BLUE وRED';

    return {
      bossId: 'm-rank-gojo',
      status: this.status,
      nameEn: 'M-RANK GOJO',
      nameAr: 'غوجو ساتورو (M-RANK)',
      rankBadge: 'M-RANK',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr,
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.entranceBannerActive,
      isTransforming: this.state === 'phase_shift',
      gateLocked: false,
      exitUnlocked: true,
    };
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks: GojoBossCallbacks,
  ): number {
    if (this.status === 'defeated' || this.hp <= 0) return 0;

    if (this.status === 'dormant') {
      this.beginAwakening(attackerPos, callbacks);
    }

    // Active Infinity burst reduces chip slightly during Phase 2 while staying fully clearable
    const mitigation = this.infinityPulseTimer > 0 ? 0.72 : 1.0;
    const applied = Math.max(1, Math.round(rawDamage * mitigation));
    this.hp = Math.max(0, this.hp - applied);
    this.hitFlashTimer = 0.14;
    this.rig.setFlash(1.0);

    // Phase 2 triggers cleanly at <= 200,000,000 HP: activates INFINITY
    if (this.hp > 0 && this.hp <= GOJO_PHASE2_HP && this.phase < 2) {
      this.phase = 2;
      this.infinityActive = true;
      this.infinityPulseTimer = 4.5;
      this.infinityShowcaseTimer = 2.25;
      this.lastAttackerPos.copy(attackerPos);
      this.status = 'transforming';
      this.state = 'phase_shift';
      this.stateTimer = 2.35;
      this.telegraphMesh.visible = false;
      this.voidDomeMesh.visible = false;
      this.phaseBannerAr = 'تفعيل INFINITY! المرحلة الثانية — غوجو يفتح اللانهائية!';
      this.phaseBannerTimer = 3.2;
      this.warningAr = 'تحذير: INFINITY مفعّل — تقنيات HOLLOW PURPLE وUNLIMITED VOID جاهزة!';
      this.warningTimer = 3.0;
      this.purpleCooldown = 0.8;
      this.voidCooldown = 2.6;
      if (!this.infinityActivationAudioPlayed) {
        this.infinityActivationAudioPlayed = true;
        callbacks.onAudioEvent?.('infinity');
      }
      this.scratchBurstPos.set(this.pos.x, this.pos.y + 1.3, this.pos.z);
      callbacks.onPhase2Transition?.(this.scratchBurstPos);
      callbacks.onInfinityPulse?.(this.scratchBurstPos);
      callbacks.onInfinityCinematicStart?.(2.25);
    }

    if (this.hp <= 0) {
      this.triggerDefeat(callbacks);
    }

    return applied;
  }

  private beginAwakening(playerPos: THREE.Vector3, callbacks: GojoBossCallbacks): void {
    this.status = 'awakening';
    this.awakeningTimer = 1.3;
    this.entranceBannerActive = true;
    this.phaseBannerAr = 'M-RANK GOJO — اللانهائي يدخل ساحة القتال';
    this.phaseBannerTimer = 2.8;
    this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    this.scratchBurstPos.set(this.pos.x, this.pos.y + 1.4, this.pos.z);
    callbacks.onInfinityPulse?.(this.scratchBurstPos);
  }

  private triggerDefeat(callbacks: GojoBossCallbacks): void {
    this.status = 'defeated';
    this.hp = 0;
    this.defeatedTimer = GOJO_RESPAWN_DELAY_SEC;
    this.infinityActive = false;
    this.infinityPulseTimer = 0;
    this.infinityShowcaseTimer = 0;
    this.infinityActivationAudioPlayed = false;
    this.telegraphMesh.visible = false;
    this.voidDomeMesh.visible = false;
    this.beaconMesh.visible = false;
    this.clearProjectiles();
    this.rig.setTechniqueVisuals({});
    this.rig.setHandPose({ mode: 'idle', timeSec: this.animTime });
    this.bossGroup.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = null;
    callbacks.onInfinityAudioStop?.();
    this.scratchBurstPos.copy(this.pos);
    callbacks.onDefeated?.(this.scratchBurstPos);
  }

  private clearProjectiles(): void {
    for (const pr of this.projectiles) {
      this.scene.remove(pr.mesh);
    }
    this.projectiles.length = 0;
  }

  private resetForRematch(callbacks?: GojoBossCallbacks): void {
    this.clearProjectiles();
    this.status = 'dormant';
    this.phase = 1;
    this.hp = this.maxHp;
    this.infinityActive = false;
    this.infinityPulseTimer = 0;
    this.infinityShowcaseTimer = 0;
    this.infinityActivationAudioPlayed = false;
    this.pos.set(GOJO_ARENA_CENTER.x, GOJO_ARENA_FLOOR_Y, GOJO_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.meleeCooldown = 0.7;
    this.blueCooldown = 3.0;
    this.redCooldown = 4.4;
    this.purpleCooldown = 8.0;
    this.infinityCooldown = 8.5;
    this.voidCooldown = 13.0;
    this.telegraphMesh.visible = false;
    this.voidDomeMesh.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.rig.setFlash(0);
    this.rig.setTechniqueVisuals({});
    this.rig.setHandPose({ mode: 'idle', timeSec: 0 });
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = 0;
    this.bossGroup.visible = this.arenaGroup.visible || Boolean(this.domainOverride);
    this.beaconMesh.visible = this.arenaGroup.visible;
    callbacks?.onInfinityAudioStop?.();
    callbacks?.onRespawned?.();
  }

  public resetToDormant(): void {
    this.resetForRematch();
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: GojoBossCallbacks,
  ): void {
    this.animTime += dt;

    this.arenaSealMesh.rotation.z = this.animTime * (this.status === 'fighting' ? 0.65 : 0.16);
    this.arenaSealMat.color.setHex(this.phase >= 2 ? 0xa855f7 : 0x38bdf8);
    this.arenaSealMat.opacity =
      this.status === 'fighting'
        ? 0.62 + Math.sin(this.animTime * 4.5) * 0.16
        : 0.4 + Math.sin(this.animTime * 2) * 0.08;

    this.beaconMat.opacity = 0.12 + Math.sin(this.animTime * 2.4) * 0.05;
    this.beaconMat.color.setHex(this.phase >= 2 ? 0xc084fc : 0x38bdf8);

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
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.rig.setFlash(this.hitFlashTimer / 0.14);
    }
    if (this.infinityPulseTimer > 0) {
      this.infinityPulseTimer = Math.max(0, this.infinityPulseTimer - dt);
    }
    if (this.infinityShowcaseTimer > 0) {
      this.infinityShowcaseTimer = Math.max(0, this.infinityShowcaseTimer - dt);
    }

    this.updateProjectiles(dt, playerPos, playerAlive, callbacks);

    if (!this.arenaGroup.visible && !this.domainOverride) return;

    if (this.status === 'defeated') {
      if (!this.domainOverride) {
        this.defeatedTimer -= dt;
        if (this.defeatedTimer <= 0) {
          this.resetForRematch(callbacks);
        }
      }
      return;
    }

    if (this.status === 'dormant') {
      this.rig.setTechniqueVisuals({ infinity: 0.15, timeSec: this.animTime });
      this.rig.setHandPose({ mode: 'idle', timeSec: this.animTime });
      this.rig.hips.position.y = 0.96 + Math.sin(this.animTime * 2.0) * 0.015;
      this.rig.torso.rotation.set(0, 0, 0);
      this.rig.leftShoulder.rotation.set(0.06, 0, 0.12);
      this.rig.rightShoulder.rotation.set(0.06, 0, -0.12);
      this.rig.leftElbow.rotation.set(-0.2, 0, 0);
      this.rig.rightElbow.rotation.set(-0.2, 0, 0);
      this.rig.leftHip.rotation.set(0, 0, 0);
      this.rig.rightHip.rotation.set(0, 0, 0);
      this.bossGroup.position.copy(this.pos);
      if (playerAlive && (this.domainOverride || this.isPlayerInsideArena(playerPos))) {
        this.beginAwakening(playerPos, callbacks);
      }
      return;
    }

    if (this.status === 'awakening') {
      this.awakeningTimer -= dt;
      const p = 1 - Math.max(0, this.awakeningTimer) / 1.3;
      this.rig.setTechniqueVisuals({
        infinity: Math.sin(p * Math.PI) * 1.1,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'infinity', infinityLevel: 0.9, timeSec: this.animTime });
      this.rig.hips.position.y = 0.96 + Math.sin(p * Math.PI) * 0.25;
      this.rig.rightShoulder.rotation.set(-1.35 * p, 0.18, 0.2);
      this.rig.rightElbow.rotation.set(-0.85, 0, 0);
      this.rig.leftShoulder.rotation.set(0.15, 0, 0.25);
      this.rig.leftElbow.rotation.set(-0.25, 0, 0);
      this.bossGroup.rotation.y = this.yaw;
      this.bossGroup.position.copy(this.pos);

      if (this.awakeningTimer <= 0) {
        this.status = 'fighting';
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
      }
      return;
    }

    if (this.status === 'transforming' || this.state === 'phase_shift') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 2.35;
      // Smoothly turn Gojo toward player so face + Six Eyes + Infinity fingers are cleanly framed
      const focusTarget = playerAlive ? playerPos : this.lastAttackerPos;
      const dxFocus = focusTarget.x - this.pos.x;
      const dzFocus = focusTarget.z - this.pos.z;
      if (dxFocus * dxFocus + dzFocus * dzFocus > 0.01) {
        const targetYaw = Math.atan2(dxFocus, dzFocus);
        let yawDiff = targetYaw - this.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.yaw += yawDiff * Math.min(1, dt * 10);
      }

      this.rig.hips.position.y = 0.96 + Math.sin(p * Math.PI) * 0.34;
      this.rig.torso.rotation.set(-0.08 * Math.sin(p * Math.PI), 0, 0);
      // Right hand raised beside Gojo's face showing the Limitless / Infinity two-finger seal
      this.rig.rightShoulder.rotation.set(-1.52, 0.25, 0.28);
      this.rig.rightElbow.rotation.set(-1.12, 0, 0);
      this.rig.leftShoulder.rotation.set(-0.22, 0, 0.34);
      this.rig.leftElbow.rotation.set(-0.25, 0, 0);
      this.rig.setTechniqueVisuals({
        infinity: 0.95 + Math.sin(p * Math.PI) * 0.85,
        blue: Math.sin(p * Math.PI) * 0.45,
        red: Math.sin(p * Math.PI) * 0.45,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'infinity', infinityLevel: 1.65, timeSec: this.animTime });
      this.bossGroup.rotation.y = this.yaw;
      this.bossGroup.position.copy(this.pos);
      if (this.stateTimer <= 0) {
        this.status = 'fighting';
        this.state = 'chase';
        this.rig.hips.position.y = 0.96;
        this.rig.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    // If player exits far beyond open arena, reset cleanly to full HP rematch state
    if (!this.domainOverride) {
      const pDx = playerPos.x - GOJO_ARENA_CENTER.x;
      const pDz = playerPos.z - GOJO_ARENA_CENTER.z;
      if (pDx * pDx + pDz * pDz > 18.5 * 18.5 || !playerAlive) {
        this.resetForRematch(callbacks);
        return;
      }
    }

    this.targetSpot.copy(playerPos);
    if (shadowTargetPos) {
      const distP = this.pos.distanceToSquared(playerPos);
      const distS = this.pos.distanceToSquared(shadowTargetPos);
      if (distS < distP * 0.72) {
        this.targetSpot.copy(shadowTargetPos);
      }
    }

    this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
    this.blueCooldown = Math.max(0, this.blueCooldown - dt);
    this.redCooldown = Math.max(0, this.redCooldown - dt);
    this.purpleCooldown = Math.max(0, this.purpleCooldown - dt);
    this.infinityCooldown = Math.max(0, this.infinityCooldown - dt);
    this.voidCooldown = Math.max(0, this.voidCooldown - dt);

    const toTarget = this.scratchVec.subVectors(this.targetSpot, this.pos);
    toTarget.y = 0;
    const dist = toTarget.length();
    const desiredYaw = dist > 0.01 ? Math.atan2(toTarget.x, toTarget.z) : this.yaw;

    this.updateCombatAi(dt, dist, desiredYaw, playerPos, playerAlive, callbacks);
    this.clampToArena();

    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
  }

  private updateCombatAi(
    dt: number,
    dist: number,
    desiredYaw: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: GojoBossCallbacks,
  ): void {
    const faceSmooth = (rate = 10) => {
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * rate);
    };

    const baseInfinityGlow = this.infinityActive ? (this.infinityPulseTimer > 0 ? 1.25 : 0.72) : 0;

    if (this.state === 'melee_windup') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 0.2;
      this.rig.rightShoulder.rotation.set(-1.1 * p, 0, -0.4);
      this.rig.leftShoulder.rotation.set(-0.6 * p, 0, 0.35);
      this.rig.torso.rotation.y = -0.35 * p;
      this.rig.setTechniqueVisuals({ infinity: baseInfinityGlow, timeSec: this.animTime });
      this.rig.setHandPose({ mode: 'melee', timeSec: this.animTime });
      if (this.stateTimer <= 0) {
        this.state = 'melee_strike';
        this.stateTimer = 0.24;
        this.stepHitApplied = false;
      }
      return;
    }

    if (this.state === 'melee_strike') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.24;
      if (dist > 1.4) {
        this.pos.x += Math.sin(this.yaw) * 7.2 * dt;
        this.pos.z += Math.cos(this.yaw) * 7.2 * dt;
      }
      const dir = this.meleeStep % 2 === 0 ? 1 : -1;
      this.rig.torso.rotation.y = dir * (-0.35 + p * 0.95);
      this.rig.rightShoulder.rotation.set(-1.35 + p * 1.6, dir * 0.3, -0.25);
      this.rig.leftShoulder.rotation.set(-0.7 + p * 0.8, -dir * 0.2, 0.3);
      this.rig.setTechniqueVisuals({ infinity: baseInfinityGlow, timeSec: this.animTime });
      this.rig.setHandPose({ mode: 'melee', timeSec: this.animTime });

      if (!this.stepHitApplied && p >= 0.42) {
        this.stepHitApplied = true;
        if (playerAlive && this.pos.distanceTo(playerPos) <= 3.0) {
          callbacks.onPlayerDamaged(this.phase >= 2 ? 2950 : 2400, 'ضربة غوجو الخارقة');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.meleeStep += 1;
        this.rig.torso.rotation.y = 0;
        if (this.meleeStep < (this.phase >= 2 ? 3 : 2) && dist <= 3.4) {
          this.state = 'melee_windup';
          this.stateTimer = 0.16;
        } else {
          this.state = 'chase';
          this.meleeCooldown = this.phase >= 2 ? 0.55 : 0.85;
        }
      }
      return;
    }

    if (this.state === 'blue_cast') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 1.2;
      this.rig.rightShoulder.rotation.set(-1.42, 0, -0.15);
      this.rig.rightElbow.rotation.set(-0.2, 0, 0);
      this.rig.leftShoulder.rotation.set(0.15, 0, 0.22);
      this.rig.setTechniqueVisuals({
        blue: 0.75 + Math.sin(p * Math.PI) * 0.7,
        infinity: baseInfinityGlow,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'blue', timeSec: this.animTime });

      const floorY = this.domainOverride ? this.domainOverride.floorY : GOJO_ARENA_FLOOR_Y;
      this.telegraphMesh.visible = true;
      this.telegraphMat.color.setHex(0x38bdf8);
      this.telegraphMat.opacity = 0.32 + Math.sin(this.animTime * 16) * 0.18;
      this.telegraphMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 2.2,
        floorY + 0.04,
        this.pos.z + Math.cos(this.yaw) * 2.2,
      );
      this.telegraphMesh.scale.setScalar(0.85 - p * 0.35);

      // Gentle magnetic pull toward Blue orb
      if (playerAlive && p > 0.25 && p < 0.85) {
        this.scratchPull.set(
          this.telegraphMesh.position.x - playerPos.x,
          0,
          this.telegraphMesh.position.z - playerPos.z,
        );
        const pullD = this.scratchPull.length();
        if (pullD > 1.2 && pullD <= 10.0) {
          this.scratchPull.normalize().multiplyScalar(4.4 * dt);
          callbacks.onPullPlayer?.(this.scratchPull);
        }
      }

      if (!this.stepHitApplied && p >= 0.88) {
        this.stepHitApplied = true;
        this.scratchBurstPos.copy(this.telegraphMesh.position).setY(floorY + 1.1);
        callbacks.onBlueBurst?.(this.scratchBurstPos);
        if (playerAlive && this.scratchBurstPos.distanceTo(playerPos) <= 4.4) {
          callbacks.onPlayerDamaged(this.phase >= 2 ? 3400 : 2850, 'تقنية BLUE · الجذب الأزرق');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.telegraphMesh.visible = false;
        this.state = 'chase';
        this.blueCooldown = this.phase >= 2 ? 4.4 : 6.0;
      }
      return;
    }

    if (this.state === 'red_cast') {
      this.stateTimer -= dt;
      faceSmooth(16);
      const p = 1 - Math.max(0, this.stateTimer) / 0.85;
      this.rig.leftShoulder.rotation.set(-1.45, 0, 0.1);
      this.rig.leftElbow.rotation.set(-0.1, 0, 0);
      this.rig.rightShoulder.rotation.set(0.25, 0, -0.2);
      this.rig.setTechniqueVisuals({
        red: 0.8 + p * 0.75,
        infinity: baseInfinityGlow,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'red', timeSec: this.animTime });

      if (this.stateTimer <= 0) {
        this.spawnLimitlessProjectile('red', playerPos, callbacks);
        this.state = 'chase';
        this.redCooldown = this.phase >= 2 ? 4.8 : 6.5;
      }
      return;
    }

    if (this.state === 'purple_charge') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 1.35;
      // Two arms pull Blue + Red together in front of chest
      const converge = Math.min(1, p * 1.25);
      this.rig.rightShoulder.rotation.set(-1.35, 0, -0.75 * (1 - converge));
      this.rig.leftShoulder.rotation.set(-1.35, 0, 0.75 * (1 - converge));
      this.rig.hips.position.y = 1.02 + Math.sin(p * Math.PI) * 0.22;
      this.rig.setTechniqueVisuals({
        blue: p < 0.6 ? 1 - p : 0,
        red: p < 0.6 ? 1 - p : 0,
        purple: p >= 0.45 ? (p - 0.45) * 2.2 : 0,
        infinity: Math.max(baseInfinityGlow, 0.55),
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'purple', timeSec: this.animTime });

      const floorY = this.domainOverride ? this.domainOverride.floorY : GOJO_ARENA_FLOOR_Y;
      this.telegraphMesh.visible = true;
      this.telegraphMat.color.setHex(0xa855f7);
      this.telegraphMat.opacity = 0.35 + p * 0.45;
      this.telegraphMesh.position.set(playerPos.x, floorY + 0.04, playerPos.z);
      this.telegraphMesh.scale.setScalar(0.55 + p * 0.5);

      if (this.stateTimer <= 0) {
        this.telegraphMesh.visible = false;
        this.state = 'purple_fire';
        this.stateTimer = 0.45;
        this.spawnLimitlessProjectile('purple', playerPos, callbacks);
        this.scratchBurstPos.set(
          this.pos.x + Math.sin(this.yaw) * 1.1,
          this.pos.y + 1.45,
          this.pos.z + Math.cos(this.yaw) * 1.1,
        );
        callbacks.onPurpleBurst?.(this.scratchBurstPos);
        callbacks.onAudioEvent?.('purple');
      }
      return;
    }

    if (this.state === 'purple_fire') {
      this.stateTimer -= dt;
      this.rig.setTechniqueVisuals({
        purple: 0.4,
        infinity: baseInfinityGlow,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'purple', timeSec: this.animTime });
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
        this.purpleCooldown = this.phase >= 2 ? 8.5 : 12.0;
      }
      return;
    }

    if (this.state === 'infinity_cast') {
      this.stateTimer -= dt;
      faceSmooth(12);
      const p = 1 - Math.max(0, this.stateTimer) / 1.85;
      this.rig.hips.position.y = 0.96 + Math.sin(p * Math.PI) * 0.28;
      // Right hand raised beside Gojo's face showing the crossed two-finger Infinity seal
      this.rig.rightShoulder.rotation.set(-1.54, 0.22, 0.26);
      this.rig.rightElbow.rotation.set(-1.14, 0, 0);
      this.rig.leftShoulder.rotation.set(0.18, 0, 0.32);
      this.rig.leftElbow.rotation.set(-0.22, 0, 0);
      this.rig.setTechniqueVisuals({
        infinity: 1.65,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'infinity', infinityLevel: 1.65, timeSec: this.animTime });
      if (!this.stepHitApplied && p >= 0.55) {
        this.stepHitApplied = true;
        this.infinityActive = true;
        this.infinityPulseTimer = 4.5;
        this.scratchBurstPos.set(this.pos.x, this.pos.y + 1.2, this.pos.z);
        callbacks.onInfinityPulse?.(this.scratchBurstPos);
        if (playerAlive) {
          this.scratchDir.subVectors(playerPos, this.pos).setY(0);
          const d = this.scratchDir.length();
          if (d > 0.01 && d <= 4.5) {
            this.scratchDir.normalize();
            callbacks.onKnockbackPlayer?.(this.scratchDir, 8.5);
            callbacks.onPlayerDamaged(2950, 'مجال INFINITY الدافع');
          }
        }
      }
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
        this.infinityCooldown = this.phase >= 2 ? 8.5 : 12.5;
      }
      return;
    }

    if (this.state === 'void_cast') {
      this.stateTimer -= dt;
      faceSmooth(10);
      const p = 1 - Math.max(0, this.stateTimer) / 2.2;
      // Signature Gojo hand seal raised in front of eyes
      this.rig.rightShoulder.rotation.set(-1.58, 0.22, 0.26);
      this.rig.rightElbow.rotation.set(-1.15, 0, 0);
      this.rig.leftShoulder.rotation.set(0.1, 0, 0.18);
      this.rig.hips.position.y = 1.0 + Math.sin(p * Math.PI) * 0.28;
      this.rig.setTechniqueVisuals({
        infinity: 1.35,
        voidDomain: Math.sin(p * Math.PI) * 1.4,
        timeSec: this.animTime,
      });
      this.rig.setHandPose({ mode: 'void', infinityLevel: 1.5, timeSec: this.animTime });

      const floorY = this.domainOverride ? this.domainOverride.floorY : GOJO_ARENA_FLOOR_Y;
      const cx = this.domainOverride ? this.domainOverride.center.x : GOJO_ARENA_CENTER.x;
      const cz = this.domainOverride ? this.domainOverride.center.z : GOJO_ARENA_CENTER.z;
      this.voidDomeMesh.visible = true;
      this.voidDomeMesh.position.set(cx, floorY + 1.5, cz);
      this.voidDomeMat.opacity = Math.sin(p * Math.PI) * 0.42;
      this.voidDomeMesh.rotation.y = this.animTime * 0.9;

      this.telegraphMesh.visible = true;
      this.telegraphMat.color.setHex(0xc4b5fd);
      this.telegraphMat.opacity = 0.35 + Math.sin(this.animTime * 18) * 0.2;
      this.telegraphMesh.position.set(cx, floorY + 0.04, cz);
      this.telegraphMesh.scale.setScalar(1.55);

      if (!this.stepHitApplied && p >= 0.72) {
        this.stepHitApplied = true;
        if (playerAlive && this.isPlayerInsideArena(playerPos)) {
          callbacks.onPlayerDamaged(this.phase >= 2 ? 5200 : 4400, 'UNLIMITED VOID · الفراغ اللانهائي');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.voidDomeMesh.visible = false;
        this.telegraphMesh.visible = false;
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
        this.voidCooldown = this.phase >= 2 ? 13.5 : 18.0;
      }
      return;
    }

    // Default chase / floating agile stance
    faceSmooth(12);
    const speed = this.phase >= 2 ? 7.8 : 6.4;
    if (dist > 2.35) {
      const strafe = Math.sin(this.animTime * 2.8) * 0.25;
      const fx = Math.sin(this.yaw);
      const fz = Math.cos(this.yaw);
      const rx = fz;
      const rz = -fx;
      this.pos.x += (fx + rx * strafe) * speed * dt;
      this.pos.z += (fz + rz * strafe) * speed * dt;
    }

    const stride = this.animTime * 10.5;
    const legSwing = dist > 2.35 ? Math.sin(stride) * 0.56 : Math.sin(this.animTime * 2.8) * 0.08;
    this.rig.hips.position.y = 0.96 + Math.abs(Math.sin(stride)) * (dist > 2.35 ? 0.05 : 0.012);
    this.rig.torso.rotation.x = dist > 2.35 ? 0.2 : 0.05;
    this.rig.torso.rotation.y = 0;
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.65);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.65);
    this.rig.rightShoulder.rotation.set(0.25 - legSwing * 0.35, 0, -0.22);
    this.rig.rightElbow.rotation.set(-0.3, 0, 0);
    this.rig.leftShoulder.rotation.set(-0.2 + legSwing * 0.35, 0, 0.22);
    this.rig.leftElbow.rotation.set(-0.3, 0, 0);
    this.rig.setTechniqueVisuals({ infinity: baseInfinityGlow, timeSec: this.animTime });
    this.rig.setHandPose({ mode: 'idle', timeSec: this.animTime });

    // Skill selection priority
    if (this.voidCooldown <= 0 && (this.phase >= 2 || dist <= 9.0)) {
      this.state = 'void_cast';
      this.stateTimer = 2.2;
      this.stepHitApplied = false;
      this.warningAr = 'توسع المجال: UNLIMITED VOID!';
      this.warningTimer = 2.4;
      this.scratchBurstPos.copy(this.pos);
      callbacks.onUnlimitedVoidStart?.(this.scratchBurstPos, 2.2);
      callbacks.onAudioEvent?.('void');
      return;
    }

    if (this.purpleCooldown <= 0 && (this.phase >= 2 || dist >= 3.8)) {
      this.state = 'purple_charge';
      this.stateTimer = 1.35;
      this.warningAr = 'تحذير: HOLLOW PURPLE — فراغ بنفسجي مدمر!';
      this.warningTimer = 1.6;
      callbacks.onAudioEvent?.('purple');
      return;
    }

    if (this.infinityCooldown <= 0 && this.phase >= 2) {
      this.state = 'infinity_cast';
      this.stateTimer = 1.85;
      this.infinityShowcaseTimer = 1.75;
      this.stepHitApplied = false;
      this.warningAr = 'غوجو يطلق مجال INFINITY!';
      this.warningTimer = 1.9;
      if (!this.infinityActivationAudioPlayed) {
        this.infinityActivationAudioPlayed = true;
        callbacks.onAudioEvent?.('infinity');
      }
      callbacks.onInfinityCinematicStart?.(1.75);
      return;
    }

    if (this.blueCooldown <= 0 && dist >= 2.6) {
      this.state = 'blue_cast';
      this.stateTimer = 1.2;
      this.stepHitApplied = false;
      this.warningAr = 'تقنية BLUE: دوامة جذب سماوية!';
      this.warningTimer = 1.4;
      callbacks.onAudioEvent?.('blue');
      return;
    }

    if (this.redCooldown <= 0 && dist >= 3.2) {
      this.state = 'red_cast';
      this.stateTimer = 0.85;
      this.warningAr = 'تقنية RED: انفجار التنافر القرمزي!';
      this.warningTimer = 1.2;
      callbacks.onAudioEvent?.('red');
      return;
    }

    if (this.meleeCooldown <= 0 && dist <= 2.95) {
      this.state = 'melee_windup';
      this.stateTimer = 0.2;
      this.meleeStep = 0;
    }
  }

  private spawnLimitlessProjectile(
    kind: 'red' | 'purple',
    playerPos: THREE.Vector3,
    callbacks: GojoBossCallbacks,
  ): void {
    const isPurple = kind === 'purple';
    const mesh = new THREE.Mesh(
      isPurple ? this.purpleProjGeo : this.redProjGeo,
      isPurple ? this.purpleProjMat : this.redProjMat,
    );
    const ring = new THREE.Mesh(this.projRingGeo, this.projRingMat);
    if (!isPurple) ring.scale.setScalar(0.55);
    mesh.add(ring);

    const spawnPos = new THREE.Vector3(
      this.pos.x + Math.sin(this.yaw) * 0.95,
      this.pos.y + 1.35,
      this.pos.z + Math.cos(this.yaw) * 0.95,
    );
    mesh.position.copy(spawnPos);

    const dir = new THREE.Vector3(
      playerPos.x - spawnPos.x,
      playerPos.y + 1.0 - spawnPos.y,
      playerPos.z - spawnPos.z,
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();

    this.scene.add(mesh);
    this.projectiles.push({
      kind,
      mesh,
      ring,
      pos: spawnPos,
      vel: dir.multiplyScalar(isPurple ? 16.5 : 18.5),
      radius: isPurple ? 1.85 : 1.25,
      damage: isPurple ? (this.phase >= 2 ? 5100 : 4200) : (this.phase >= 2 ? 3850 : 3200),
      knockback: isPurple ? 10.5 : 7.8,
      life: 1.8,
    });
    callbacks.onAudioEvent?.(isPurple ? 'purple' : 'red');
  }

  private updateProjectiles(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: GojoBossCallbacks,
  ): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);
      pr.ring.rotation.x += dt * 9;
      pr.ring.rotation.y += dt * 11;

      const dx = pr.pos.x - playerPos.x;
      const dy = pr.pos.y - (playerPos.y + 1.0);
      const dz = pr.pos.z - playerPos.z;
      const hit = playerAlive && dx * dx + dy * dy + dz * dz <= pr.radius * pr.radius;

      if (hit) {
        this.scratchDir.copy(pr.vel).setY(0);
        if (this.scratchDir.lengthSq() > 0.001) {
          this.scratchDir.normalize();
          callbacks.onKnockbackPlayer?.(this.scratchDir, pr.knockback);
        }
        if (pr.kind === 'purple') {
          callbacks.onPurpleBurst?.(pr.pos);
        } else {
          callbacks.onRedBurst?.(pr.pos);
        }
        callbacks.onPlayerDamaged(
          pr.damage,
          pr.kind === 'purple' ? 'HOLLOW PURPLE · الفراغ الأرجواني' : 'تقنية RED · التنافر الأحمر',
        );
        callbacks.onAudioEvent?.('impact');
      }

      if (hit || pr.life <= 0) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private clampToArena(): void {
    const cx = this.domainOverride ? this.domainOverride.center.x : GOJO_ARENA_CENTER.x;
    const cz = this.domainOverride ? this.domainOverride.center.z : GOJO_ARENA_CENTER.z;
    const floorY = this.domainOverride ? this.domainOverride.floorY : GOJO_ARENA_FLOOR_Y;
    const maxR = (this.domainOverride ? this.domainOverride.radius : GOJO_ARENA_RADIUS) - 0.85;
    const dx = this.pos.x - cx;
    const dz = this.pos.z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq > maxR * maxR) {
      const d = Math.sqrt(dSq);
      this.pos.x = cx + (dx / d) * maxR;
      this.pos.z = cz + (dz / d) * maxR;
    }
    this.pos.y = floorY;
  }

  public dispose(): void {
    this.clearProjectiles();
    this.scene.remove(this.arenaGroup);
    this.scene.remove(this.bossGroup);
    this.scene.remove(this.telegraphMesh);
    this.scene.remove(this.voidDomeMesh);
    this.rig.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
