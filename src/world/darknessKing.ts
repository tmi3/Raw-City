import * as THREE from 'three';
import { DarknessVoiceCategory } from '../systems/audio';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import {
  buildDarknessKingRig,
  buildDarknessMinionRig,
  DarknessKingRig,
  DarknessMinionRig,
} from './darknessKingModel';
import {
  SECOND_ARENA_BOSS_SPAWN,
  SECOND_ARENA_CENTER,
  SECOND_ARENA_RADIUS,
  SecondBossGateSystem,
} from './secondBossGate';
import { GojoDomainOverride } from './gojoVoidArena';

// Base 5x Founder Giant reference stats (15000 HP), tripled (x3) for final boss balance -> 45000 HP, 15x scale
export const DARKNESS_KING_BASE_MAX_HP = 15000;
export const DARKNESS_KING_STRENGTH_MULTIPLIER = 3;
export const DARKNESS_KING_MAX_HP = DARKNESS_KING_BASE_MAX_HP * DARKNESS_KING_STRENGTH_MULTIPLIER;
export const DARKNESS_KING_BASE_STRENGTH_SCALE = 5 * DARKNESS_KING_STRENGTH_MULTIPLIER;
export const DARKNESS_KING_NAME_EN = 'THE DARKNESS KING';
export const DARKNESS_KING_NAME_AR = 'ملك الظلام';
export const DARKNESS_KING_SOURCE_ID = 'darkness-king-boss';

/** Deterministic single-application 3x strength scaling (never compounds across reloads). */
export function scaleDarknessKingDamage(baseDamage: number): number {
  return Math.round(baseDamage * DARKNESS_KING_STRENGTH_MULTIPLIER);
}

const PHASE2_HP_RATIO = 0.66;
const PHASE3_HP_RATIO = 0.33;

const MAX_PHASE2_MINIONS = 3;
const MAX_PHASE3_MINIONS = 4;

type DarknessAttackType =
  | 'claw-cleave'
  | 'heavy-slam'
  | 'short-charge'
  | 'dark-bolt'
  | 'combo-cleave'
  | 'purple-pillars'
  | 'purple-nova'
  | 'summon-minions'
  | 'abyssal-cataclysm'
  | 'chain-pull-crush'
  | 'dark-barrage'
  | 'fire-breath'
  | 'fire-projectiles'
  | 'ground-fire-bursts'
  | 'fire-dash';

interface ActiveBossAttack {
  type: DarknessAttackType;
  elapsed: number;
  duration: number;
  windup: number;
  didHit: boolean;
  hitCount: number;
  tickTimer: number;
  targetPos: THREE.Vector3;
  chargeDirX: number;
  chargeDirZ: number;
  baseYaw: number;
  telegraphMesh?: THREE.Mesh;
  pillarPositions?: THREE.Vector3[];
  pillarRings?: THREE.Mesh[];
  fireBreathGroup?: THREE.Group;
  fireDashTrailTimer?: number;
}

interface DarkProjectile {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
  radius: number;
  isFire: boolean;
  isPhase3: boolean;
}

interface VoidPillarEffect {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  isFire: boolean;
  damage: number;
  radius: number;
  hitTickTimer: number;
}

interface GroundFirePatch {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  radius: number;
  damage: number;
  tickTimer: number;
}

interface EvadeState {
  active: boolean;
  elapsed: number;
  duration: number;
  dirX: number;
  dirZ: number;
  isBackstep: boolean;
  counterAfter: boolean;
}

export interface DarknessMinionInstance {
  id: string;
  nameAr: string;
  rig: DarknessMinionRig;
  position: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  gruntTimer: number;
  alive: boolean;
}

export interface DarknessKingCallbacks {
  onLandingImpactAudio: (seqId: string, pos: THREE.Vector3) => void;
  onLandingImpactVfx: (pos: THREE.Vector3) => void;
  onEntranceScream: (seqId: string, pos: THREE.Vector3) => void;
  onVoice: (category: DarknessVoiceCategory, pos: THREE.Vector3, force?: boolean) => void;
  onFireSfx?: (kind: 'breath' | 'launch' | 'burst' | 'dash', pos: THREE.Vector3) => void;
  onFireBurstVfx?: (pos: THREE.Vector3, radius: number) => void;
  onEvadeSfx?: (pos: THREE.Vector3) => void;
  onEvadeVfx?: (pos: THREE.Vector3) => void;
  onIntroKnockbackPlayer: (dirX: number, dirZ: number, bossPos: THREE.Vector3) => void;
  onIntroTriggerRescue: () => void;
  onIntroComplete: () => void;
  onPlayerDamaged: (damage: number, labelAr: string, knockbackDir?: THREE.Vector3) => void;
  onPhaseChanged: (newPhase: BossPhase, bossPos: THREE.Vector3) => void;
  onTransformCameraBeat: (labelAr: string) => void;
  onGroundImpact: (pos: THREE.Vector3, radius: number, colorHex: number) => void;
  onBossDefeated: (defeatPos: THREE.Vector3) => void;
  onMinionSpawned?: (pos: THREE.Vector3) => void;
  onToast: (msg: string) => void;
}

export class DarknessKingBoss {
  public readonly group = new THREE.Group();
  public readonly rig: DarknessKingRig;
  public readonly position = new THREE.Vector3().copy(SECOND_ARENA_BOSS_SPAWN);
  public yaw = 0;

  public status: BossStatus = 'dormant';
  public phase: BossPhase = 1;
  public hp = DARKNESS_KING_MAX_HP;
  public maxHp = DARKNESS_KING_MAX_HP;

  private introSeen = false;
  private introTimer = 0;
  private introSeqCounter = 0;
  private introImpactFired = false;
  private introScreamFired = false;
  private introDropHeight = 46;
  private landingShadowMesh: THREE.Mesh | null = null;

  private transformTimer = 0;
  private transformRoarFired = false;
  private phase2TransitionTimer = 0;

  // Agile AI & mobility state
  private attackCooldown = 1.05;
  private currentAttack: ActiveBossAttack | null = null;
  private walkPhase = 0;
  private domainOverride: GojoDomainOverride | null = null;
  private domainLockedMinionId: string | null = null;
  private hitFlashTimer = 0;
  private staggerTimer = 0;
  private idleGrowlTimer = 2.6;
  private defeatCollapseProgress = 0;
  private shadowAggroTimer = 0;
  private sRankHitCount = 0;

  private strafeDir = 1;
  private strafeFlipTimer = 2.2;
  private dodgeCooldown = 1.5;
  private evadeState: EvadeState = {
    active: false,
    elapsed: 0,
    duration: 0.34,
    dirX: 0,
    dirZ: 0,
    isBackstep: false,
    counterAfter: false,
  };
  private preferCounterAttack: DarknessAttackType | null = null;
  private lastPlayerPos = new THREE.Vector3();
  private playerVelEst = new THREE.Vector3();

  // Balanced fire attack cooldowns
  private fireBreathCd = 2.0;
  private fireProjCd = 1.2;
  private fireBurstCd = 2.6;
  private fireDashCd = 1.8;
  private summonCd = 6.5;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;

  private readonly effectsGroup = new THREE.Group();
  private readonly projectiles: DarkProjectile[] = [];
  private readonly voidPillars: VoidPillarEffect[] = [];
  private readonly groundFirePatches: GroundFirePatch[] = [];
  private readonly minions: DarknessMinionInstance[] = [];
  private minionSeq = 1;

  // Shared VFX geometries & materials
  private readonly orbGeo = new THREE.SphereGeometry(0.54, 10, 10);
  private readonly fireShellGeo = new THREE.SphereGeometry(0.84, 10, 10);
  private readonly orbPhase1Mat = new THREE.MeshBasicMaterial({
    color: 0xff2b48,
    transparent: true,
    opacity: 0.92,
  });
  private readonly orbPhase3Mat = new THREE.MeshBasicMaterial({
    color: 0xd946ef,
    transparent: true,
    opacity: 0.94,
  });
  private readonly fireCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.96,
  });
  private readonly fireOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff4512,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly telegraphGeo = new THREE.RingGeometry(0.6, 1.0, 32);
  private readonly telegraphMatRed = new THREE.MeshBasicMaterial({
    color: 0xff2244,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  private readonly telegraphMatPurple = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  private readonly telegraphMatFire = new THREE.MeshBasicMaterial({
    color: 0xff5a16,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  });
  private readonly pillarGeo = new THREE.CylinderGeometry(1.15, 1.65, 9.5, 10);
  private readonly pillarMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly firePillarGeo = new THREE.CylinderGeometry(1.1, 2.35, 10.5, 12);
  private readonly firePillarMat = new THREE.MeshBasicMaterial({
    color: 0xff5118,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly firePatchGeo = new THREE.CircleGeometry(2.2, 16);
  private readonly firePatchMat = new THREE.MeshBasicMaterial({
    color: 0xff4e14,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly breathConeGeo = new THREE.ConeGeometry(1.25, 2.8, 10, 1, true);

  private readonly _tmpHead = new THREE.Vector3();

  constructor(parentScene: THREE.Scene) {
    this.rig = buildDarknessKingRig();
    this.group.add(this.rig.root);
    this.group.add(this.effectsGroup);
    this.telegraphGeo.rotateX(-Math.PI / 2);
    this.firePatchGeo.rotateX(-Math.PI / 2);
    this.breathConeGeo.rotateX(Math.PI / 2);
    this.group.visible = false;
    parentScene.add(this.group);
  }

  public getCombatRadius(): number {
    return this.phase === 3 ? 3.2 : 2.85;
  }

  public getHeadWorldPos(out = this._tmpHead): THREE.Vector3 {
    out.set(this.position.x, this.position.y + this.introDropOffset + 8.6, this.position.z);
    return out;
  }

  private introDropOffset = 0;

  public isIntroActive(): boolean {
    return this.status === 'awakening';
  }

  public isTransformCinematicActive(): boolean {
    return this.status === 'transforming';
  }

  public getTransformProgress(): number {
    return Math.min(1, this.transformTimer / 1.9);
  }

  public hasSeenIntro(): boolean {
    return this.introSeen;
  }

  public setIntroSeen(seen: boolean): void {
    this.introSeen = seen;
  }

  public getAliveMinions(): DarknessMinionInstance[] {
    return this.minions.filter((m) => m.alive);
  }

  public prepareForArenaEntry(
    playerPos: THREE.Vector3,
    introAlreadySeen: boolean,
    alreadyDefeatedForRun = false,
    playerYaw = Math.PI,
  ): void {
    this.clearEffectsAndMinions();
    this.introSeen = introAlreadySeen;
    this.group.visible = true;
    this.hp = DARKNESS_KING_MAX_HP;
    this.maxHp = DARKNESS_KING_MAX_HP;
    this.phase = 1;
    this.defeatCollapseProgress = 0;
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.root.position.set(0, 0, 0);
    this.rig.phase3SpireGroup.visible = false;
    this.rig.crackedSkinMat.emissiveIntensity = 1.55;
    this.rig.auraLight.color.setHex(0xa855f7);
    this.rig.auraLight.intensity = 6.2;
    this.attackCooldown = 0.95;
    this.currentAttack = null;
    this.staggerTimer = 0;
    this.hitFlashTimer = 0;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.evadeState.active = false;
    this.preferCounterAttack = null;
    this.dodgeCooldown = 1.6;
    this.fireBreathCd = 2.0;
    this.fireProjCd = 1.0;
    this.fireBurstCd = 2.4;
    this.fireDashCd = 1.5;
    this.summonCd = 6.0;
    this.lastPlayerPos.copy(playerPos);
    this.playerVelEst.set(0, 0, 0);

    if (alreadyDefeatedForRun) {
      this.status = 'dormant';
      this.group.visible = false;
      return;
    }

    if (!introAlreadySeen) {
      // Fall suddenly from high above and land directly IN FRONT of the player!
      this.introSeqCounter += 1;
      this.status = 'awakening';
      this.introTimer = 0;
      this.introImpactFired = false;
      this.introScreamFired = false;

      const landDist = 11.5;
      let landX = playerPos.x + Math.sin(playerYaw) * landDist;
      let landZ = playerPos.z + Math.cos(playerYaw) * landDist;
      const dxC = landX - SECOND_ARENA_CENTER.x;
      const dzC = landZ - SECOND_ARENA_CENTER.z;
      const rC = Math.hypot(dxC, dzC);
      const maxR = SECOND_ARENA_RADIUS - 4.5;
      if (rC > maxR && rC > 0.001) {
        landX = SECOND_ARENA_CENTER.x + (dxC / rC) * maxR;
        landZ = SECOND_ARENA_CENTER.z + (dzC / rC) * maxR;
      }

      this.position.set(landX, SECOND_ARENA_CENTER.y, landZ);
      this.yaw = Math.atan2(playerPos.x - landX, playerPos.z - landZ);
      this.introDropOffset = this.introDropHeight;
      this.rig.root.position.y = this.position.y + this.introDropOffset;

      // Ground target ring right where he is about to slam down
      this.landingShadowMesh = this.createGroundTelegraph(this.position, 7.5, false, true);
      this.syncTransform();
    } else {
      this.status = 'fighting';
      this.introDropOffset = 0;
      this.position.copy(SECOND_ARENA_BOSS_SPAWN);
      this.yaw = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.syncTransform();
    }
  }

  public hideAndReset(): void {
    this.clearEffectsAndMinions();
    this.status = 'dormant';
    this.group.visible = false;
  }

  private clearEffectsAndMinions(): void {
    if (this.landingShadowMesh) {
      this.effectsGroup.remove(this.landingShadowMesh);
      this.landingShadowMesh.geometry.dispose();
      this.landingShadowMesh = null;
    }
    if (this.currentAttack) {
      this.cleanupAttackVisuals(this.currentAttack);
      this.currentAttack = null;
    }
    for (const p of this.projectiles) {
      this.effectsGroup.remove(p.mesh);
    }
    this.projectiles.length = 0;
    for (const vp of this.voidPillars) {
      this.effectsGroup.remove(vp.mesh);
    }
    this.voidPillars.length = 0;
    for (const fp of this.groundFirePatches) {
      this.effectsGroup.remove(fp.mesh);
    }
    this.groundFirePatches.length = 0;
    for (const m of this.minions) {
      this.effectsGroup.remove(m.rig.root);
      m.rig.dispose();
    }
    this.minions.length = 0;
  }

  private cleanupAttackVisuals(atk: ActiveBossAttack): void {
    if (atk.telegraphMesh) {
      this.effectsGroup.remove(atk.telegraphMesh);
      atk.telegraphMesh.geometry.dispose();
      atk.telegraphMesh = undefined;
    }
    if (atk.pillarRings) {
      for (const r of atk.pillarRings) {
        this.effectsGroup.remove(r);
        r.geometry.dispose();
      }
      atk.pillarRings = undefined;
    }
    if (atk.fireBreathGroup) {
      this.effectsGroup.remove(atk.fireBreathGroup);
      atk.fireBreathGroup = undefined;
    }
  }

  // Player camera remains 100% independent — never override/lock/rotate onto boss
  public getIntroCameraFraming(_playerPos: THREE.Vector3): {
    camPos: THREE.Vector3;
    lookAt: THREE.Vector3;
  } | null {
    return null;
  }

  public notifyPlayerAttackNear(
    playerPos: THREE.Vector3,
    isSpecial: boolean,
    callbacks: DarknessKingCallbacks,
  ): void {
    if (this.status !== 'fighting' || this.currentAttack || this.evadeState.active || this.staggerTimer > 0) {
      return;
    }
    if (this.dodgeCooldown > 0) return;

    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 9.8) return;

    const chance = this.phase === 3 ? 0.78 : this.phase === 2 ? 0.58 : 0.36;
    if (Math.random() > (isSpecial ? Math.min(0.9, chance + 0.2) : chance)) return;

    this.startEvadeDash(playerPos, dist < 5.6, callbacks, true);
  }

  private startEvadeDash(
    playerPos: THREE.Vector3,
    preferBackstep: boolean,
    callbacks: DarknessKingCallbacks,
    counterAfter: boolean,
  ): void {
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    // Perpendicular vector for agile sidestepping
    const sideSign = Math.random() < 0.5 ? 1 : -1;
    const sx = -nz * sideSign;
    const sz = nx * sideSign;

    let moveX = sx;
    let moveZ = sz;
    if (preferBackstep) {
      // Diagonal backstep evade
      moveX = sx * 0.62 - nx * 0.78;
      moveZ = sz * 0.62 - nz * 0.78;
    } else {
      // Flank sidestep
      moveX = sx * 0.92 + nx * 0.38;
      moveZ = sz * 0.92 + nz * 0.38;
    }
    const mLen = Math.max(0.01, Math.hypot(moveX, moveZ));
    this.evadeState = {
      active: true,
      elapsed: 0,
      duration: this.phase === 3 ? 0.28 : 0.34,
      dirX: moveX / mLen,
      dirZ: moveZ / mLen,
      isBackstep: preferBackstep,
      counterAfter,
    };
    this.dodgeCooldown = this.phase === 3 ? 1.85 : this.phase === 2 ? 2.65 : 3.6;
    this.strafeDir = -sideSign;
    callbacks.onEvadeVfx?.(this.position);
    callbacks.onEvadeSfx?.(this.position);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.clearEffectsOnlyForDomain();
    if (override) {
      this.group.visible = this.status !== 'defeated';
      this.effectsGroup.visible = true;
    }
  }

  private clearEffectsOnlyForDomain(): void {
    for (const p of this.projectiles) this.effectsGroup.remove(p.mesh);
    this.projectiles.length = 0;
    for (const vp of this.voidPillars) this.effectsGroup.remove(vp.mesh);
    this.voidPillars.length = 0;
    for (const fp of this.groundFirePatches) this.effectsGroup.remove(fp.mesh);
    this.groundFirePatches.length = 0;
    if (this.currentAttack) {
      this.cleanupAttackVisuals(this.currentAttack);
      this.currentAttack = null;
    }
  }

  public setDomainLockedMinionId(id: string | null): void {
    this.domainLockedMinionId = id;
  }

  public getMinionById(id: string): DarknessMinionInstance | null {
    return this.minions.find((m) => m.id === id) ?? null;
  }

  private getFloorY(): number {
    return this.domainOverride ? this.domainOverride.floorY : SECOND_ARENA_CENTER.y;
  }

  private clampPositionToArenaOrDomain(
    pos: THREE.Vector3,
    radius: number,
    gateSystem?: SecondBossGateSystem,
  ): void {
    if (this.domainOverride) {
      const { center, floorY, radius: domainRadius } = this.domainOverride;
      const maxR = Math.max(4, domainRadius - radius - 0.5);
      const dx = pos.x - center.x;
      const dz = pos.z - center.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxR * maxR) {
        const d = Math.sqrt(dSq);
        pos.x = center.x + (dx / d) * maxR;
        pos.z = center.z + (dz / d) * maxR;
      }
      pos.y = floorY;
      return;
    }
    if (gateSystem) {
      gateSystem.resolveArenaConstraints(pos, radius);
    } else {
      const cx = pos.x - SECOND_ARENA_CENTER.x;
      const cz = pos.z - SECOND_ARENA_CENTER.z;
      const cr = Math.hypot(cx, cz);
      const maxR = SECOND_ARENA_RADIUS - radius;
      if (cr > maxR && cr > 0.001) {
        pos.x = SECOND_ARENA_CENTER.x + (cx / cr) * maxR;
        pos.z = SECOND_ARENA_CENTER.z + (cz / cr) * maxR;
      }
      pos.y = SECOND_ARENA_CENTER.y;
    }
  }

  public updateSingleDomainMinion(
    minionId: string,
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    callbacks: DarknessKingCallbacks,
    playerProtected: boolean,
    override: GojoDomainOverride,
  ): void {
    const m = this.getMinionById(minionId);
    if (!m || !m.alive) return;

    if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - delta);
    if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - delta);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - delta);

    m.gruntTimer -= delta;
    if (m.gruntTimer <= 0) {
      m.gruntTimer = 2.8 + Math.random() * 2.4;
      callbacks.onVoice('minion-grunt', m.position);
    }

    const dx = playerPos.x - m.position.x;
    const dz = playerPos.z - m.position.z;
    const dist = Math.hypot(dx, dz);
    m.yaw = Math.atan2(dx, dz);

    if (dist > 1.85) {
      const step = Math.min(dist - 1.75, m.moveSpeed * delta);
      m.position.x += (dx / Math.max(0.01, dist)) * step;
      m.position.z += (dz / Math.max(0.01, dist)) * step;
      const cx = m.position.x - override.center.x;
      const cz = m.position.z - override.center.z;
      const maxR = Math.max(4, override.radius - 0.9);
      const cr = Math.hypot(cx, cz);
      if (cr > maxR && cr > 0.001) {
        m.position.x = override.center.x + (cx / cr) * maxR;
        m.position.z = override.center.z + (cz / cr) * maxR;
      }
      m.position.y = override.floorY;
      m.walkPhase += delta * 10.5;
      m.rig.leftLeg.rotation.x = Math.sin(m.walkPhase) * 0.55;
      m.rig.rightLeg.rotation.x = -Math.sin(m.walkPhase) * 0.55;
      m.rig.leftArm.rotation.x = -Math.sin(m.walkPhase) * 0.35;
      m.rig.rightArm.rotation.x = Math.sin(m.walkPhase) * 0.35;
    } else if (m.attackCooldown <= 0) {
      m.attackCooldown = 1.45;
      m.swingTimer = 0.32;
      callbacks.onVoice('minion-grunt', m.position);
      if (dist <= 2.35 && !playerProtected) {
        callbacks.onPlayerDamaged(m.damage, 'ضربة وحش الظلام');
      }
    }

    if (m.swingTimer > 0) {
      m.rig.rightArm.rotation.x = -1.2 * Math.sin((m.swingTimer / 0.32) * Math.PI);
    }

    m.rig.coreMesh.rotation.y = elapsed * 2.4;
    m.rig.bodyMat.emissiveIntensity = m.hitFlashTimer > 0 ? 1.8 : 0.45;
    m.rig.root.position.copy(m.position);
    m.rig.root.rotation.y = m.yaw;
  }

  public update(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    gateSystem: SecondBossGateSystem,
    callbacks: DarknessKingCallbacks,
    opts?: {
      sRankTarget?: { position: THREE.Vector3; alive: boolean } | null;
      playerProtectedByRescue?: boolean;
    },
  ): void {
    if (!this.group.visible || this.status === 'dormant') return;

    // Track smoothed player velocity for predictive fire bursts & projectiles
    if (delta > 0.0001) {
      const vx = (playerPos.x - this.lastPlayerPos.x) / delta;
      const vz = (playerPos.z - this.lastPlayerPos.z) / delta;
      this.playerVelEst.x = THREE.MathUtils.lerp(this.playerVelEst.x, THREE.MathUtils.clamp(vx, -16, 16), Math.min(1, delta * 8));
      this.playerVelEst.z = THREE.MathUtils.lerp(this.playerVelEst.z, THREE.MathUtils.clamp(vz, -16, 16), Math.min(1, delta * 8));
      this.lastPlayerPos.copy(playerPos);
    }

    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - delta);
    if (this.staggerTimer > 0) this.staggerTimer = Math.max(0, this.staggerTimer - delta);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - delta);
    if (this.fireBreathCd > 0) this.fireBreathCd = Math.max(0, this.fireBreathCd - delta);
    if (this.fireProjCd > 0) this.fireProjCd = Math.max(0, this.fireProjCd - delta);
    if (this.fireBurstCd > 0) this.fireBurstCd = Math.max(0, this.fireBurstCd - delta);
    if (this.fireDashCd > 0) this.fireDashCd = Math.max(0, this.fireDashCd - delta);
    if (this.summonCd > 0) this.summonCd = Math.max(0, this.summonCd - delta);

    if (this.warningTimer > 0) {
      this.warningTimer = Math.max(0, this.warningTimer - delta);
      if (this.warningTimer <= 0) this.warningAr = null;
    }
    if (this.phaseBannerTimer > 0) {
      this.phaseBannerTimer = Math.max(0, this.phaseBannerTimer - delta);
      if (this.phaseBannerTimer <= 0) this.phaseBannerAr = null;
    }
    if (this.shadowAggroTimer > 0) {
      this.shadowAggroTimer = Math.max(0, this.shadowAggroTimer - delta);
    }

    this.updateProjectilesPillarsAndFire(
      delta,
      elapsed,
      playerPos,
      callbacks,
      Boolean(opts?.playerProtectedByRescue),
    );
    this.updateMinions(delta, elapsed, playerPos, gateSystem, callbacks, opts);
    this.animateAmbientAura(elapsed, delta);

    if (this.status === 'defeated') {
      this.defeatCollapseProgress = Math.min(1, this.defeatCollapseProgress + delta * 0.48);
      this.introDropOffset = THREE.MathUtils.lerp(0, -1.65, this.defeatCollapseProgress);
      this.rig.root.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.46, this.defeatCollapseProgress);
      this.syncTransform();
      this.rig.crackedSkinMat.emissiveIntensity = Math.max(0.15, 1.55 * (1 - this.defeatCollapseProgress));
      this.rig.auraLight.intensity = Math.max(0.2, 6.2 * (1 - this.defeatCollapseProgress));
      return;
    }

    // =========================================================================
    // 1. FALLING ENTRANCE DIRECTLY IN FRONT OF THE PLAYER (CAMERA INDEPENDENT)
    // =========================================================================
    if (this.status === 'awakening') {
      this.introTimer += delta;
      const t = this.introTimer;
      const hitTime = 0.42;

      if (t < hitTime) {
        // Rapid meteoric descent from high above
        const dropP = t / hitTime;
        const fallCurve = dropP * dropP * dropP;
        this.introDropOffset = this.introDropHeight * (1 - fallCurve);
        this.rig.hipPivot.position.y = 3.55;
        this.rig.torsoGroup.rotation.set(0.38, 0, 0);
        this.rig.leftShoulder.rotation.set(-1.35, 0, -0.75);
        this.rig.rightShoulder.rotation.set(-1.35, 0, 0.75);
        this.rig.leftHip.rotation.x = -0.35;
        this.rig.rightHip.rotation.x = 0.25;
        if (this.landingShadowMesh) {
          const pulse = 0.45 + dropP * 0.65;
          this.landingShadowMesh.scale.setScalar(pulse);
        }
      } else {
        // Exact landing impact frame
        this.introDropOffset = 0;
        if (this.landingShadowMesh) {
          this.effectsGroup.remove(this.landingShadowMesh);
          this.landingShadowMesh.geometry.dispose();
          this.landingShadowMesh = null;
        }

        if (!this.introImpactFired) {
          this.introImpactFired = true;
          // Play user's impact sound once synchronized precisely with touchdown
          callbacks.onLandingImpactAudio(`darkness-land-${this.introSeqCounter}`, this.position);
          // Dust, debris chunks, dark smoke, purple/red energy & ground shake
          callbacks.onLandingImpactVfx(this.position);
          callbacks.onGroundImpact(this.position, 13.5, 0xa855f7);

          const dx = playerPos.x - this.position.x;
          const dz = playerPos.z - this.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 15.5) {
            const len = Math.max(0.01, d);
            callbacks.onIntroKnockbackPlayer(dx / len, dz / len, this.position);
          }

          this.phaseBannerAr = 'ملك الظلام · THE DARKNESS KING';
          this.phaseBannerTimer = 3.0;
        }

        // Deep three-point slam crouch -> menacing rise
        if (t < 1.05) {
          const crouchP = Math.min(1, (t - hitTime) / 0.16);
          this.rig.hipPivot.position.y = THREE.MathUtils.lerp(3.2, 2.32, crouchP);
          this.rig.torsoGroup.rotation.set(THREE.MathUtils.lerp(0.38, 0.56, crouchP), 0, 0);
          this.rig.leftHip.rotation.x = -0.72 * crouchP;
          this.rig.rightHip.rotation.x = -0.68 * crouchP;
          this.rig.leftKnee.rotation.x = 1.05 * crouchP;
          this.rig.rightKnee.rotation.x = 1.02 * crouchP;
          this.rig.leftShoulder.rotation.set(-0.95 * crouchP, 0, -0.45);
          this.rig.rightShoulder.rotation.set(0.55 * crouchP, 0, 0.35);
          this.rig.headGroup.rotation.x = 0.28;
          this.rig.jawGroup.rotation.x = 0.12;
        } else {
          const standP = Math.min(1, (t - 1.05) / 0.65);
          const ease = standP * standP * (3 - 2 * standP);
          this.rig.hipPivot.position.y = THREE.MathUtils.lerp(2.32, 3.55, ease);
          this.rig.torsoGroup.rotation.set(THREE.MathUtils.lerp(0.56, -0.14, ease), 0, 0);
          this.rig.leftHip.rotation.x = THREE.MathUtils.lerp(-0.72, 0, ease);
          this.rig.rightHip.rotation.x = THREE.MathUtils.lerp(-0.68, 0, ease);
          this.rig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.05, 0, ease);
          this.rig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.02, 0, ease);
          this.rig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.95, -0.25, ease), 0, THREE.MathUtils.lerp(-0.45, -0.75, ease));
          this.rig.rightShoulder.rotation.set(THREE.MathUtils.lerp(0.55, -0.25, ease), 0, THREE.MathUtils.lerp(0.35, 0.75, ease));
          this.rig.headGroup.rotation.x = THREE.MathUtils.lerp(0.28, -0.16, ease);
          this.rig.jawGroup.rotation.x = t >= 1.18 && t <= 1.95 ? 0.56 : 0.12;
        }

        if (t >= 1.18 && !this.introScreamFired) {
          this.introScreamFired = true;
          callbacks.onEntranceScream(`darkness-intro-${this.introSeqCounter}`, this.getHeadWorldPos());
        }
      }

      this.syncTransform();

      if (t >= 2.15) {
        this.introDropOffset = 0;
        this.introSeen = true;
        this.status = 'fighting';
        this.attackCooldown = 0.72;
        this.resetLimbPose(1);
        this.syncTransform();
        callbacks.onIntroComplete();
      }
      return;
    }

    // =========================================================================
    // 2. PHASE 3 TRANSFORMATION BEAT (NO FORCED CAMERA LOCK)
    // =========================================================================
    if (this.status === 'transforming') {
      this.transformTimer += delta;
      const t = this.transformTimer;
      this.rig.jawGroup.rotation.x = t > 0.45 && t < 1.65 ? 0.58 : 0.12;
      this.rig.torsoGroup.rotation.x = t < 0.5 ? 0.35 : THREE.MathUtils.lerp(0.35, -0.22, Math.min(1, (t - 0.5) / 0.5));
      this.rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(-0.2, -1.25, Math.min(1, t / 0.6));
      this.rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(0.2, 1.25, Math.min(1, t / 0.6));

      if (t >= 0.55 && !this.transformRoarFired) {
        this.transformRoarFired = true;
        this.rig.phase3SpireGroup.visible = true;
        this.rig.crackedSkinMat.emissiveIntensity = 2.55;
        this.rig.auraLight.color.setHex(0xff2068);
        this.rig.auraLight.intensity = 9.5;
        callbacks.onVoice('phase-roar', this.getHeadWorldPos(), true);
        callbacks.onGroundImpact(this.position, 14.5, 0xff1e56);
        callbacks.onTransformCameraBeat('التحول الكامل · صحوة ملك الظلام!');
      }

      if (t >= 1.9) {
        this.status = 'fighting';
        this.phase = 3;
        this.attackCooldown = 0.55;
        this.resetLimbPose(1);
        callbacks.onPhaseChanged(3, this.position);
      }
      this.syncTransform();
      return;
    }

    if (this.phase2TransitionTimer > 0) {
      this.phase2TransitionTimer = Math.max(0, this.phase2TransitionTimer - delta);
      this.rig.jawGroup.rotation.x = 0.45;
      this.rig.torsoGroup.rotation.x = -0.18;
      this.syncTransform();
      return;
    }

    // =========================================================================
    // 3. ACTIVE AGILE BOSS AI (PHASES 1, 2, 3)
    // =========================================================================
    const targetObjPos =
      this.shadowAggroTimer > 0 && opts?.sRankTarget?.alive
        ? opts.sRankTarget.position
        : playerPos;

    if (this.currentAttack) {
      this.stepCurrentAttack(
        delta,
        playerPos,
        gateSystem,
        callbacks,
        Boolean(opts?.playerProtectedByRescue),
      );
      this.syncTransform();
      return;
    }

    // Execute active dodge / sidestep dash cleanly
    if (this.evadeState.active) {
      this.evadeState.elapsed += delta;
      const evadeSpd = this.phase === 3 ? 28 : this.phase === 2 ? 23 : 19;
      this.position.x += this.evadeState.dirX * evadeSpd * delta;
      this.position.z += this.evadeState.dirZ * evadeSpd * delta;
      this.clampPositionToArenaOrDomain(this.position, this.getCombatRadius(), gateSystem);

      const dx = targetObjPos.x - this.position.x;
      const dz = targetObjPos.z - this.position.z;
      this.yaw = this.rotateToward(this.yaw, Math.atan2(dx, dz), 11 * delta);

      const lean = this.evadeState.isBackstep ? -0.24 : 0.22;
      this.rig.torsoGroup.rotation.set(lean, 0, this.strafeDir * 0.26);
      this.rig.hipPivot.position.y = 3.25;
      this.rig.leftHip.rotation.x = -0.35;
      this.rig.rightHip.rotation.x = 0.35;

      if (this.evadeState.elapsed >= this.evadeState.duration) {
        this.evadeState.active = false;
        this.rig.torsoGroup.rotation.z = 0;
        this.resetLimbPose(0.8);
        if (this.evadeState.counterAfter) {
          this.attackCooldown = Math.min(this.attackCooldown, 0.14);
          this.preferCounterAttack =
            Math.hypot(dx, dz) > 8.5
              ? this.fireProjCd <= 0
                ? 'fire-projectiles'
                : 'fire-dash'
              : this.fireBreathCd <= 0
                ? 'fire-breath'
                : this.phase >= 2
                  ? 'combo-cleave'
                  : 'claw-cleave';
        }
      }
      this.syncTransform();
      return;
    }

    // Smooth rapid facing toward target
    const dx = targetObjPos.x - this.position.x;
    const dz = targetObjPos.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(dx, dz);
    const turnRate = this.phase === 3 ? 9.0 : this.phase === 2 ? 7.2 : 5.8;
    this.yaw = this.rotateToward(this.yaw, targetYaw, turnRate * delta);

    // Periodically flip strafe direction for unpredictable movement
    this.strafeFlipTimer -= delta;
    if (this.strafeFlipTimer <= 0) {
      this.strafeFlipTimer = this.phase === 3 ? 1.3 + Math.random() * 1.1 : 1.9 + Math.random() * 1.4;
      this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    }

    // Ambient low growl between attacks
    this.idleGrowlTimer -= delta;
    if (this.idleGrowlTimer <= 0) {
      this.idleGrowlTimer = this.phase === 3 ? 3.0 : 4.6 + Math.random() * 2.0;
      callbacks.onVoice('low-growl', this.getHeadWorldPos());
    }

    if (this.attackCooldown > 0) {
      this.attackCooldown = Math.max(0, this.attackCooldown - delta);
    }

    // Tactical distance management + agile circle-strafing
    const moveSpd = this.phase === 3 ? 11.8 : this.phase === 2 ? 9.4 : 7.4;
    if (this.staggerTimer <= 0) {
      const nx = dx / Math.max(0.01, dist);
      const nz = dz / Math.max(0.01, dist);
      const sx = -nz * this.strafeDir;
      const sz = nx * this.strafeDir;

      if (dist > 14.5) {
        // Fast closing advance with diagonal weave
        const vx = nx * 0.92 + sx * 0.36;
        const vz = nz * 0.92 + sz * 0.36;
        this.position.x += vx * moveSpd * delta;
        this.position.z += vz * moveSpd * delta;
        this.walkPhase += delta * (this.phase === 3 ? 11.5 : 9.2);
        this.applyWalkPose(1.08);
      } else if (dist < 4.6 && this.attackCooldown > 0.28) {
        // Backstep away when crowded while attack is recharging
        const vx = -nx * 0.72 + sx * 0.68;
        const vz = -nz * 0.72 + sz * 0.68;
        this.position.x += vx * (moveSpd * 0.85) * delta;
        this.position.z += vz * (moveSpd * 0.85) * delta;
        this.walkPhase += delta * 9.0;
        this.applyWalkPose(0.85);
      } else if (dist > 6.0) {
        // Agile circle-strafe + gradual close
        const closeFactor = dist > 9.5 ? 0.55 : 0.25;
        const vx = nx * closeFactor + sx * 0.82;
        const vz = nz * closeFactor + sz * 0.82;
        this.position.x += vx * (moveSpd * 0.88) * delta;
        this.position.z += vz * (moveSpd * 0.88) * delta;
        this.walkPhase += delta * 8.6;
        this.applyWalkPose(0.9);
      } else {
        this.applyIdlePose(elapsed);
      }
      this.clampPositionToArenaOrDomain(this.position, this.getCombatRadius(), gateSystem);
    } else {
      this.applyIdlePose(elapsed);
    }

    // Reactive tactical sidestep if player lingers right in boss's face off-cooldown
    if (dist < 5.0 && this.dodgeCooldown <= 0 && this.attackCooldown > 0.3 && Math.random() < delta * 2.2) {
      this.startEvadeDash(playerPos, true, callbacks, true);
      this.syncTransform();
      return;
    }

    if (this.attackCooldown <= 0 && this.staggerTimer <= 0) {
      this.chooseAndStartAttack(dist, playerPos, callbacks);
    }

    this.syncTransform();
  }

  private chooseAndStartAttack(
    dist: number,
    playerPos: THREE.Vector3,
    callbacks: DarknessKingCallbacks,
  ): void {
    const aliveMinions = this.getAliveMinions().length;
    let type: DarknessAttackType | null = null;

    if (this.preferCounterAttack) {
      type = this.preferCounterAttack;
      this.preferCounterAttack = null;
    }

    if (!type) {
      const roll = Math.random();
      if (this.phase === 1) {
        // Phase 1: Physical strikes + Base Fire Mastery (Fire Dash, Fire Projectiles, Ground Fire Bursts, Fire Breath)
        if (dist > 14.0) {
          if (this.fireDashCd <= 0 && roll < 0.42) type = 'fire-dash';
          else if (this.fireProjCd <= 0 && roll < 0.78) type = 'fire-projectiles';
          else if (this.fireBurstCd <= 0) type = 'ground-fire-bursts';
          else type = 'short-charge';
        } else if (dist > 8.2) {
          if (this.fireBreathCd <= 0 && roll < 0.28) type = 'fire-breath';
          else if (this.fireBurstCd <= 0 && roll < 0.52) type = 'ground-fire-bursts';
          else if (this.fireDashCd <= 0 && roll < 0.74) type = 'fire-dash';
          else if (this.fireProjCd <= 0 && roll < 0.9) type = 'fire-projectiles';
          else type = 'heavy-slam';
        } else {
          if (this.fireBreathCd <= 0 && roll < 0.25) type = 'fire-breath';
          else if (roll < 0.52) type = 'claw-cleave';
          else if (roll < 0.78) type = 'heavy-slam';
          else if (this.fireBurstCd <= 0) type = 'ground-fire-bursts';
          else type = 'short-charge';
        }
      } else if (this.phase === 2) {
        // Phase 2: Agile Tactician + Purple Abyssal Abilities + Upgraded Fire + Capped Summons
        if (aliveMinions < MAX_PHASE2_MINIONS && this.summonCd <= 0 && roll < 0.2) {
          type = 'summon-minions';
        } else if (dist > 14.0) {
          if (this.fireDashCd <= 0 && roll < 0.36) type = 'fire-dash';
          else if (this.fireProjCd <= 0 && roll < 0.68) type = 'fire-projectiles';
          else type = 'purple-pillars';
        } else if (dist > 8.2) {
          if (this.fireBreathCd <= 0 && roll < 0.26) type = 'fire-breath';
          else if (this.fireBurstCd <= 0 && roll < 0.5) type = 'ground-fire-bursts';
          else if (roll < 0.72) type = 'purple-pillars';
          else if (this.fireDashCd <= 0) type = 'fire-dash';
          else type = 'purple-nova';
        } else {
          if (roll < 0.3) type = 'combo-cleave';
          else if (roll < 0.55) type = 'purple-nova';
          else if (this.fireBreathCd <= 0 && roll < 0.78) type = 'fire-breath';
          else if (this.fireBurstCd <= 0) type = 'ground-fire-bursts';
          else type = 'combo-cleave';
        }
      } else {
        // Phase 3: Unleashed Cataclysmic Aggression + Intense Fire & Dark Combos + Capped Summons
        if (aliveMinions < MAX_PHASE3_MINIONS && this.summonCd <= 0 && roll < 0.2) {
          type = 'summon-minions';
        } else if (dist > 14.0) {
          if (this.fireDashCd <= 0 && roll < 0.34) type = 'fire-dash';
          else if (this.fireProjCd <= 0 && roll < 0.62) type = 'fire-projectiles';
          else if (roll < 0.82) type = 'dark-barrage';
          else type = 'chain-pull-crush';
        } else if (dist > 8.0) {
          if (this.fireBreathCd <= 0 && roll < 0.25) type = 'fire-breath';
          else if (this.fireBurstCd <= 0 && roll < 0.48) type = 'ground-fire-bursts';
          else if (roll < 0.68) type = 'chain-pull-crush';
          else if (this.fireProjCd <= 0 && roll < 0.85) type = 'fire-projectiles';
          else type = 'abyssal-cataclysm';
        } else {
          if (roll < 0.28) type = 'abyssal-cataclysm';
          else if (this.fireBreathCd <= 0 && roll < 0.52) type = 'fire-breath';
          else if (this.fireDashCd <= 0 && roll < 0.72) type = 'fire-dash';
          else if (this.fireBurstCd <= 0 && roll < 0.88) type = 'ground-fire-bursts';
          else type = 'chain-pull-crush';
        }
      }
    }

    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const dirX = dx / len;
    const dirZ = dz / len;
    const faceYaw = Math.atan2(dx, dz);

    let duration = 1.15;
    let windup = 0.48;
    let telegraphMesh: THREE.Mesh | undefined;
    let pillarPositions: THREE.Vector3[] | undefined;
    let pillarRings: THREE.Mesh[] | undefined;
    let fireBreathGroup: THREE.Group | undefined;

    if (type === 'heavy-slam') {
      duration = 1.32;
      windup = 0.6;
      telegraphMesh = this.createGroundTelegraph(this.position, 8.8, false);
      this.warningAr = 'سحق الأرض المظلم · ابتعد!';
      this.warningTimer = 1.1;
      callbacks.onVoice('heavy-roar', this.getHeadWorldPos());
    } else if (type === 'claw-cleave') {
      duration = 0.96;
      windup = 0.38;
      callbacks.onVoice('short-scream', this.getHeadWorldPos());
    } else if (type === 'short-charge') {
      duration = 1.25;
      windup = 0.44;
      this.warningAr = 'اندفاع ملك الظلام!';
      this.warningTimer = 1.0;
      callbacks.onVoice('heavy-roar', this.getHeadWorldPos());
    } else if (type === 'dark-bolt') {
      duration = 1.02;
      windup = 0.42;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos());
    } else if (type === 'combo-cleave') {
      duration = 1.45;
      windup = 0.38;
      callbacks.onVoice('short-scream', this.getHeadWorldPos());
    } else if (type === 'purple-nova') {
      duration = 1.45;
      windup = 0.68;
      telegraphMesh = this.createGroundTelegraph(this.position, 13.2, true);
      this.warningAr = 'ملك الظلام يجمع طاقة الهاوية البنفسجية!';
      this.warningTimer = 1.35;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos());
    } else if (type === 'purple-pillars') {
      duration = 1.55;
      windup = 0.82;
      pillarPositions = [];
      pillarRings = [];
      const count = 4;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const rad = i === 0 ? 0.5 : 3.2 + Math.random() * 2.5;
        const p = new THREE.Vector3(
          playerPos.x + (i === 0 ? 0 : Math.cos(ang) * rad),
          this.getFloorY(),
          playerPos.z + (i === 0 ? 0 : Math.sin(ang) * rad),
        );
        pillarPositions.push(p);
        pillarRings.push(this.createGroundTelegraph(p, 2.85, true));
      }
      this.warningAr = 'أعمدة الهاوية البنفسجية ستنفجر تحت قدميك!';
      this.warningTimer = 1.35;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos());
    } else if (type === 'summon-minions') {
      duration = 1.35;
      windup = 0.65;
      this.summonCd = this.phase === 3 ? 8.5 : 10.5;
      this.warningAr = 'ملك الظلام يستدعي وحوش الظلام!';
      this.warningTimer = 1.5;
      callbacks.onVoice('summon-sound', this.getHeadWorldPos(), true);
    } else if (type === 'abyssal-cataclysm') {
      duration = 1.95;
      windup = 0.55;
      telegraphMesh = this.createGroundTelegraph(this.position, 14.0, true);
      this.warningAr = 'سحق الكارثة الثلاثي · تحرك سريعاً!';
      this.warningTimer = 1.65;
      callbacks.onVoice('heavy-roar', this.getHeadWorldPos(), true);
    } else if (type === 'chain-pull-crush') {
      duration = 1.5;
      windup = 0.62;
      telegraphMesh = this.createGroundTelegraph(playerPos, 5.8, true);
      this.warningAr = 'سلاسل الظلام تجذبك نحو العرش!';
      this.warningTimer = 1.35;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos(), true);
    } else if (type === 'dark-barrage') {
      duration = 1.52;
      windup = 0.38;
      callbacks.onVoice('short-scream', this.getHeadWorldPos(), true);
    } else if (type === 'fire-breath') {
      duration = 1.82;
      windup = 0.62;
      this.fireBreathCd = this.phase === 3 ? 5.2 : this.phase === 2 ? 6.4 : 7.4;
      telegraphMesh = this.createConeTelegraph(this.position, faceYaw, 14.8, 0.48);
      fireBreathGroup = this.buildFireBreathStream();
      fireBreathGroup.visible = false;
      this.effectsGroup.add(fireBreathGroup);
      this.warningAr = 'تحذير: نفس نيران الظلام الحارق · تفادَ جانباً!';
      this.warningTimer = 1.6;
      callbacks.onVoice('heavy-roar', this.getHeadWorldPos());
    } else if (type === 'fire-projectiles') {
      duration = 1.05;
      windup = 0.46;
      this.fireProjCd = this.phase === 3 ? 3.4 : this.phase === 2 ? 4.2 : 5.0;
      this.warningAr = 'تحذير: كرات لهب الهاوية القادمة!';
      this.warningTimer = 1.1;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos());
    } else if (type === 'ground-fire-bursts') {
      duration = 1.65;
      windup = 0.85;
      this.fireBurstCd = this.phase === 3 ? 4.6 : this.phase === 2 ? 5.6 : 6.6;
      pillarPositions = [];
      pillarRings = [];
      const count = this.phase === 3 ? 5 : this.phase === 2 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        let px = playerPos.x;
        let pz = playerPos.z;
        if (i === 1) {
          // Predict along player's movement vector
          px += this.playerVelEst.x * 0.55;
          pz += this.playerVelEst.z * 0.55;
        } else if (i >= 2) {
          const ang = ((i - 2) / Math.max(1, count - 2)) * Math.PI * 2 + Math.random() * 0.5;
          const r = 3.6 + Math.random() * 1.8;
          px += Math.cos(ang) * r;
          pz += Math.sin(ang) * r;
        }
        const burstPos = new THREE.Vector3(px, this.getFloorY(), pz);
        pillarPositions.push(burstPos);
        pillarRings.push(this.createGroundTelegraph(burstPos, 3.1, false, true));
      }
      this.warningAr = 'تحذير: انفجارات نارية أرضية تحت قدميك!';
      this.warningTimer = 1.5;
      callbacks.onVoice('ability-vocalization', this.getHeadWorldPos());
    } else if (type === 'fire-dash') {
      duration = 1.24;
      windup = 0.54;
      this.fireDashCd = this.phase === 3 ? 4.4 : this.phase === 2 ? 5.4 : 6.4;
      telegraphMesh = this.createLaneTelegraph(this.position, faceYaw, 19.5, 4.2);
      this.warningAr = 'تحذير: اندفاع النار السريع!';
      this.warningTimer = 1.2;
      callbacks.onVoice('short-scream', this.getHeadWorldPos());
    }

    this.currentAttack = {
      type,
      elapsed: 0,
      duration,
      windup,
      didHit: false,
      hitCount: 0,
      tickTimer: 0,
      targetPos: playerPos.clone(),
      chargeDirX: dirX,
      chargeDirZ: dirZ,
      baseYaw: faceYaw,
      telegraphMesh,
      pillarPositions,
      pillarRings,
      fireBreathGroup,
      fireDashTrailTimer: 0,
    };
  }

  private createGroundTelegraph(
    pos: THREE.Vector3,
    radius: number,
    purple: boolean,
    fire = false,
  ): THREE.Mesh {
    const geo = new THREE.RingGeometry(radius * 0.78, radius, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = fire ? this.telegraphMatFire : purple ? this.telegraphMatPurple : this.telegraphMatRed;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, this.getFloorY() + 0.08, pos.z);
    this.effectsGroup.add(mesh);
    return mesh;
  }

  private createConeTelegraph(
    origin: THREE.Vector3,
    yaw: number,
    length: number,
    halfAngleRad: number,
  ): THREE.Mesh {
    const geo = new THREE.CircleGeometry(length, 24, -halfAngleRad, halfAngleRad * 2);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.telegraphMatFire);
    mesh.position.set(origin.x, this.getFloorY() + 0.08, origin.z);
    mesh.rotation.y = yaw - Math.PI * 0.5;
    this.effectsGroup.add(mesh);
    return mesh;
  }

  private createLaneTelegraph(
    origin: THREE.Vector3,
    yaw: number,
    length: number,
    width: number,
  ): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(width, length);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, length * 0.5);
    const mesh = new THREE.Mesh(geo, this.telegraphMatFire);
    mesh.position.set(origin.x, this.getFloorY() + 0.08, origin.z);
    mesh.rotation.y = yaw;
    this.effectsGroup.add(mesh);
    return mesh;
  }

  private buildFireBreathStream(): THREE.Group {
    const grp = new THREE.Group();
    const layers = 9;
    for (let i = 0; i < layers; i++) {
      const ratio = (i + 1) / layers;
      const mat = i % 2 === 0 ? this.fireCoreMat : this.fireOuterMat;
      const cone = new THREE.Mesh(this.breathConeGeo, mat);
      const dist = 1.4 + ratio * 12.2;
      const spread = 0.55 + ratio * 2.15;
      cone.position.set(0, -ratio * 2.2, dist);
      cone.scale.set(spread, spread, 0.85 + ratio * 0.65);
      grp.add(cone);
    }
    return grp;
  }

  private stepCurrentAttack(
    delta: number,
    playerPos: THREE.Vector3,
    gateSystem: SecondBossGateSystem,
    callbacks: DarknessKingCallbacks,
    playerProtected: boolean,
  ): void {
    const atk = this.currentAttack;
    if (!atk) return;
    atk.elapsed += delta;
    const t = atk.elapsed;

    // Track target smoothly during windup (except linear lane dash near release)
    if (t < atk.windup) {
      const dx = playerPos.x - this.position.x;
      const dz = playerPos.z - this.position.z;
      const trackRate = atk.type === 'fire-dash' ? 4.0 : 7.2;
      this.yaw = this.rotateToward(this.yaw, Math.atan2(dx, dz), trackRate * delta);
      if (atk.type === 'fire-dash' && t < atk.windup * 0.65) {
        const len = Math.max(0.01, Math.hypot(dx, dz));
        atk.chargeDirX = dx / len;
        atk.chargeDirZ = dz / len;
        atk.baseYaw = Math.atan2(dx, dz);
        if (atk.telegraphMesh) {
          atk.telegraphMesh.rotation.y = atk.baseYaw;
        }
      }
      if (atk.type === 'fire-breath') {
        atk.baseYaw = this.yaw;
        if (atk.telegraphMesh) {
          atk.telegraphMesh.rotation.y = this.yaw - Math.PI * 0.5;
        }
      }
    }

    if (atk.type === 'claw-cleave') {
      const p = Math.min(1, t / atk.windup);
      if (t < atk.windup) {
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.35, p);
        this.rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(0.2, 1.15, p);
        this.rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(0, -0.45, p);
      } else {
        const s = Math.min(1, (t - atk.windup) / 0.22);
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(-1.35, 0.85, s);
        this.rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(1.15, -0.35, s);
        this.rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(-0.45, 0.55, s);
        if (!atk.didHit) {
          atk.didHit = true;
          this.checkArcMeleeDamage(
            playerPos,
            8.4,
            scaleDarknessKingDamage(92),
            'مخلب ملك الظلام',
            callbacks,
            playerProtected,
          );
        }
      }
    } else if (atk.type === 'heavy-slam') {
      if (t < atk.windup) {
        const p = t / atk.windup;
        this.rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(0, -2.15, p);
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(0, -2.15, p);
        this.rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(0, -0.22, p);
      } else {
        const s = Math.min(1, (t - atk.windup) / 0.22);
        this.rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(-2.15, 0.9, s);
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(-2.15, 0.9, s);
        this.rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(-0.22, 0.42, s);
        if (!atk.didHit) {
          atk.didHit = true;
          callbacks.onGroundImpact(this.position, 8.8, 0xff2244);
          this.checkRadialDamage(
            this.position,
            playerPos,
            8.8,
            scaleDarknessKingDamage(118),
            'سحق ملك الظلام الأرضي',
            callbacks,
            playerProtected,
          );
        }
      }
    } else if (atk.type === 'short-charge') {
      if (t < atk.windup) {
        this.rig.torsoGroup.rotation.x = 0.32;
      } else if (t < atk.windup + 0.52) {
        const rushSpd = this.phase === 3 ? 25 : 21;
        this.position.x += atk.chargeDirX * rushSpd * delta;
        this.position.z += atk.chargeDirZ * rushSpd * delta;
        gateSystem.resolveArenaConstraints(this.position, this.getCombatRadius());
        this.walkPhase += delta * 16;
        this.applyWalkPose(1.3);
        const d = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);
        if (!atk.didHit && d <= 5.4) {
          atk.didHit = true;
          const kb = new THREE.Vector3(atk.chargeDirX, 0, atk.chargeDirZ);
          if (!playerProtected) {
            callbacks.onPlayerDamaged(
              scaleDarknessKingDamage(108),
              'اندفاع ملك الظلام الساحق',
              kb,
            );
          }
        }
      }
    } else if (atk.type === 'dark-bolt') {
      if (t < atk.windup) {
        this.rig.leftShoulder.rotation.x = -1.2;
        this.rig.rightShoulder.rotation.x = -1.2;
      } else if (!atk.didHit) {
        atk.didHit = true;
        this.rig.leftShoulder.rotation.x = 0.7;
        this.rig.rightShoulder.rotation.x = 0.7;
        this.spawnProjectileSpread(playerPos, 2, scaleDarknessKingDamage(92), false, false);
      }
    } else if (atk.type === 'combo-cleave') {
      if (t < atk.windup) {
        this.rig.leftShoulder.rotation.x = -1.45;
      } else if (atk.hitCount === 0 && t >= atk.windup) {
        atk.hitCount = 1;
        this.rig.leftShoulder.rotation.x = 0.85;
        this.checkArcMeleeDamage(
          playerPos,
          8.8,
          scaleDarknessKingDamage(128),
          'ضربة الظلام المزدوجة (1)',
          callbacks,
          playerProtected,
        );
      } else if (atk.hitCount === 1 && t >= atk.windup + 0.42) {
        atk.hitCount = 2;
        this.rig.rightShoulder.rotation.x = 0.95;
        callbacks.onVoice('short-scream', this.getHeadWorldPos());
        this.checkArcMeleeDamage(
          playerPos,
          9.0,
          scaleDarknessKingDamage(146),
          'ضربة الظلام المزدوجة (2)',
          callbacks,
          playerProtected,
        );
      }
    } else if (atk.type === 'purple-nova') {
      if (t < atk.windup) {
        const p = t / atk.windup;
        this.rig.leftShoulder.rotation.z = -1.4 * p;
        this.rig.rightShoulder.rotation.z = 1.4 * p;
      } else if (!atk.didHit) {
        atk.didHit = true;
        callbacks.onGroundImpact(this.position, 13.2, 0xa855f7);
        this.checkRadialDamage(
          this.position,
          playerPos,
          13.2,
          scaleDarknessKingDamage(152),
          'انفجار الهاوية البنفسجي',
          callbacks,
          playerProtected,
        );
      }
    } else if (atk.type === 'purple-pillars') {
      if (t >= atk.windup && !atk.didHit && atk.pillarPositions) {
        atk.didHit = true;
        const pillarDmg = scaleDarknessKingDamage(142);
        let hitAny = false;
        for (const pPos of atk.pillarPositions) {
          this.spawnVoidPillar(pPos, false, pillarDmg, 2.95);
          if (!hitAny) {
            const d = Math.hypot(playerPos.x - pPos.x, playerPos.z - pPos.z);
            if (d <= 2.95 && !playerProtected) {
              hitAny = true;
              callbacks.onPlayerDamaged(pillarDmg, 'عمود الهاوية البنفسجي');
            }
          }
        }
      }
    } else if (atk.type === 'summon-minions') {
      if (t < atk.windup) {
        this.rig.leftShoulder.rotation.x = -1.9;
        this.rig.rightShoulder.rotation.x = -1.9;
      } else if (!atk.didHit) {
        atk.didHit = true;
        this.spawnSummonedMinions(2, gateSystem, callbacks);
      }
    } else if (atk.type === 'abyssal-cataclysm') {
      const slamTimes = [0.55, 1.0, 1.45];
      if (atk.hitCount < slamTimes.length && t >= slamTimes[atk.hitCount]) {
        const idx = atk.hitCount;
        atk.hitCount += 1;
        this.rig.leftShoulder.rotation.x = idx % 2 === 0 ? 1.0 : -1.5;
        this.rig.rightShoulder.rotation.x = idx % 2 === 0 ? -1.5 : 1.0;
        const rad = 9.0 + idx * 2.5;
        callbacks.onGroundImpact(this.position, rad, idx === 2 ? 0xff1e56 : 0xb94eff);
        this.checkRadialDamage(
          this.position,
          playerPos,
          rad,
          scaleDarknessKingDamage(172 + idx * 18),
          `كارثة ملك الظلام (${idx + 1}/3)`,
          callbacks,
          playerProtected,
        );
      }
    } else if (atk.type === 'chain-pull-crush') {
      if (t >= atk.windup && !atk.didHit) {
        atk.didHit = true;
        const chainDmg = scaleDarknessKingDamage(185);
        const dx = this.position.x - playerPos.x;
        const dz = this.position.z - playerPos.z;
        const d = Math.hypot(dx, dz);
        if (d > 4.2 && !playerProtected) {
          const pullDir = new THREE.Vector3(dx / d, 0, dz / d);
          callbacks.onPlayerDamaged(chainDmg, 'سلاسل الجذب المظلمة', pullDir.multiplyScalar(-0.7));
        } else if (!playerProtected) {
          callbacks.onPlayerDamaged(chainDmg, 'سلاسل الجذب المظلمة');
        }
        callbacks.onGroundImpact(atk.targetPos, 5.8, 0xc026d3);
      }
    } else if (atk.type === 'dark-barrage') {
      const boltTimes = [0.38, 0.6, 0.82, 1.04, 1.26];
      if (atk.hitCount < boltTimes.length && t >= boltTimes[atk.hitCount]) {
        atk.hitCount += 1;
        this.spawnProjectileSpread(playerPos, 1, scaleDarknessKingDamage(128), false, true);
      }
    } else if (atk.type === 'fire-breath') {
      // 1) Fire Breath — glowing jaw buildup -> sweeping 3D volumetric fire stream with cone hitbox
      if (t < atk.windup) {
        const p = t / atk.windup;
        this.rig.headGroup.rotation.x = THREE.MathUtils.lerp(0, -0.35, p);
        this.rig.jawGroup.rotation.x = THREE.MathUtils.lerp(0.1, 0.68, p);
        this.rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(0.06, -0.18, p);
      } else {
        const activeP = Math.min(1, (t - atk.windup) / Math.max(0.1, atk.duration - atk.windup));
        const sweepAngle = (activeP - 0.5) * (this.phase === 3 ? 1.15 : 0.9);
        const liveYaw = atk.baseYaw + sweepAngle;
        this.yaw = liveYaw;
        this.rig.headGroup.rotation.x = 0.24;
        this.rig.jawGroup.rotation.x = 0.65;
        this.rig.torsoGroup.rotation.x = 0.14;

        if (!atk.didHit) {
          atk.didHit = true;
          callbacks.onFireSfx?.('breath', this.getHeadWorldPos());
        }

        if (atk.fireBreathGroup) {
          atk.fireBreathGroup.visible = true;
          atk.fireBreathGroup.position.set(this.position.x, this.position.y + 6.9, this.position.z);
          atk.fireBreathGroup.rotation.y = liveYaw;
          for (let c = 0; c < atk.fireBreathGroup.children.length; c++) {
            const child = atk.fireBreathGroup.children[c];
            const flicker = 0.88 + Math.sin(t * 28 + c * 1.3) * 0.18;
            child.scale.x = (0.55 + ((c + 1) / 9) * 2.15) * flicker;
            child.scale.y = (0.55 + ((c + 1) / 9) * 2.15) * flicker;
          }
        }

        if (atk.telegraphMesh) {
          atk.telegraphMesh.rotation.y = liveYaw - Math.PI * 0.5;
        }

        atk.tickTimer -= delta;
        if (atk.tickTimer <= 0 && !playerProtected) {
          atk.tickTimer = 0.25;
          const dxP = playerPos.x - this.position.x;
          const dzP = playerPos.z - this.position.z;
          const distP = Math.hypot(dxP, dzP);
          if (distP <= 14.8 && distP > 0.2) {
            const angToPlayer = Math.atan2(dxP, dzP);
            let angDiff = angToPlayer - liveYaw;
            while (angDiff > Math.PI) angDiff -= Math.PI * 2;
            while (angDiff < -Math.PI) angDiff += Math.PI * 2;
            if (Math.abs(angDiff) <= 0.48) {
              const dmg = scaleDarknessKingDamage(
                this.phase === 3 ? 132 : this.phase === 2 ? 108 : 84,
              );
              const kb = new THREE.Vector3(dxP / distP, 0, dzP / distP).multiplyScalar(0.55);
              callbacks.onPlayerDamaged(dmg, 'نفس نيران ملك الظلام', kb);
              callbacks.onFireBurstVfx?.(playerPos, 1.8);
            }
          }
        }
      }
    } else if (atk.type === 'fire-projectiles') {
      // 2) Fire Projectiles — blazing fireball spread with real hitboxes
      if (t < atk.windup) {
        const p = t / atk.windup;
        this.rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.55, p);
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.55, p);
      } else if (!atk.didHit) {
        atk.didHit = true;
        this.rig.leftShoulder.rotation.x = 0.78;
        this.rig.rightShoulder.rotation.x = 0.78;
        const projCount = this.phase === 3 ? 5 : 3;
        const dmg = scaleDarknessKingDamage(
          this.phase === 3 ? 138 : this.phase === 2 ? 114 : 92,
        );
        const aimPos = new THREE.Vector3(
          playerPos.x + this.playerVelEst.x * 0.35,
          playerPos.y,
          playerPos.z + this.playerVelEst.z * 0.35,
        );
        this.spawnProjectileSpread(aimPos, projCount, dmg, true, this.phase === 3);
        callbacks.onFireSfx?.('launch', this.getHeadWorldPos());
      }
    } else if (atk.type === 'ground-fire-bursts') {
      // 3) Ground Fire Bursts — pulsing ground warning rings erupting into fiery geyser hitboxes
      if (t < atk.windup) {
        const p = t / atk.windup;
        this.rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.85, p);
        this.rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.85, p);
        if (atk.pillarRings) {
          for (const r of atk.pillarRings) {
            r.scale.setScalar(0.85 + Math.sin(t * 20) * 0.12);
          }
        }
      } else if (!atk.didHit && atk.pillarPositions) {
        atk.didHit = true;
        this.rig.leftShoulder.rotation.x = 0.85;
        this.rig.rightShoulder.rotation.x = 0.85;
        callbacks.onFireSfx?.('burst', playerPos);
        const burstDmg = scaleDarknessKingDamage(
          this.phase === 3 ? 168 : this.phase === 2 ? 138 : 112,
        );
        let hitAny = false;
        for (const bPos of atk.pillarPositions) {
          this.spawnVoidPillar(bPos, true, Math.round(burstDmg * 0.45), 3.1);
          callbacks.onFireBurstVfx?.(bPos, 3.1);
          if (!hitAny && !playerProtected) {
            const d = Math.hypot(playerPos.x - bPos.x, playerPos.z - bPos.z);
            if (d <= 3.1) {
              hitAny = true;
              const dxK = playerPos.x - bPos.x;
              const dzK = playerPos.z - bPos.z;
              const lK = Math.max(0.01, Math.hypot(dxK, dzK));
              callbacks.onPlayerDamaged(
                burstDmg,
                'انفجار النار الأرضي',
                new THREE.Vector3(dxK / lK, 0, dzK / lK).multiplyScalar(0.75),
              );
            }
          }
        }
      }
    } else if (atk.type === 'fire-dash') {
      // 4) Fire Dash — blazing high-speed charge leaving burning trail hazards
      if (t < atk.windup) {
        this.rig.torsoGroup.rotation.x = 0.36;
        this.rig.hipPivot.position.y = 3.15;
      } else if (t < atk.windup + 0.5) {
        if (!atk.didHit && atk.hitCount === 0) {
          atk.hitCount = 1;
          callbacks.onFireSfx?.('dash', this.position);
        }
        const dashSpd = this.phase === 3 ? 38 : this.phase === 2 ? 34 : 30;
        this.position.x += atk.chargeDirX * dashSpd * delta;
        this.position.z += atk.chargeDirZ * dashSpd * delta;
        this.clampPositionToArenaOrDomain(this.position, this.getCombatRadius(), gateSystem);
        this.walkPhase += delta * 22;
        this.applyWalkPose(1.35);

        atk.fireDashTrailTimer = (atk.fireDashTrailTimer ?? 0) - delta;
        if (atk.fireDashTrailTimer <= 0) {
          atk.fireDashTrailTimer = 0.095;
          this.spawnGroundFirePatch(
            this.position,
            scaleDarknessKingDamage(this.phase === 3 ? 66 : 48),
          );
          callbacks.onFireBurstVfx?.(this.position, 2.2);
        }

        const d = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);
        if (!atk.didHit && d <= 4.4) {
          atk.didHit = true;
          if (!playerProtected) {
            const dashDmg = scaleDarknessKingDamage(
              this.phase === 3 ? 176 : this.phase === 2 ? 142 : 114,
            );
            callbacks.onPlayerDamaged(
              dashDmg,
              'اندفاع نار ملك الظلام',
              new THREE.Vector3(atk.chargeDirX, 0, atk.chargeDirZ),
            );
          }
        }
      }
    }

    if (t >= atk.duration) {
      this.cleanupAttackVisuals(atk);
      this.currentAttack = null;
      this.resetLimbPose(1);
      this.attackCooldown =
        this.phase === 3
          ? 0.55 + Math.random() * 0.32
          : this.phase === 2
            ? 0.78 + Math.random() * 0.38
            : 1.0 + Math.random() * 0.45;
    }
  }

  private checkArcMeleeDamage(
    playerPos: THREE.Vector3,
    range: number,
    damage: number,
    labelAr: string,
    callbacks: DarknessKingCallbacks,
    playerProtected: boolean,
  ): void {
    if (playerProtected) return;
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= range) {
      const kb = new THREE.Vector3(dx / Math.max(0.01, dist), 0, dz / Math.max(0.01, dist));
      callbacks.onPlayerDamaged(damage, labelAr, kb);
    }
  }

  private checkRadialDamage(
    center: THREE.Vector3,
    playerPos: THREE.Vector3,
    radius: number,
    damage: number,
    labelAr: string,
    callbacks: DarknessKingCallbacks,
    playerProtected: boolean,
  ): void {
    if (playerProtected) return;
    const dx = playerPos.x - center.x;
    const dz = playerPos.z - center.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= radius) {
      const kb = new THREE.Vector3(dx / Math.max(0.01, dist), 0, dz / Math.max(0.01, dist));
      callbacks.onPlayerDamaged(damage, labelAr, kb);
    }
  }

  private spawnProjectileSpread(
    targetPos: THREE.Vector3,
    count: number,
    damage: number,
    isFire: boolean,
    isPhase3: boolean,
  ): void {
    const originY = this.position.y + 4.4;
    const baseYaw = Math.atan2(targetPos.x - this.position.x, targetPos.z - this.position.z);
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) * 0.5) * (isFire ? 0.2 : 0.24);
      const ang = baseYaw + offset;
      const spd = isFire ? (isPhase3 ? 25.5 : 21.5) : isPhase3 ? 23.0 : 18.0;

      const grp = new THREE.Group();
      const coreMesh = new THREE.Mesh(
        this.orbGeo,
        isFire ? this.fireCoreMat : isPhase3 ? this.orbPhase3Mat : this.orbPhase1Mat,
      );
      grp.add(coreMesh);
      if (isFire) {
        const outerMesh = new THREE.Mesh(this.fireShellGeo, this.fireOuterMat);
        grp.add(outerMesh);
      }

      grp.position.set(
        this.position.x + Math.sin(ang) * 2.2,
        originY,
        this.position.z + Math.cos(ang) * 2.2,
      );
      this.effectsGroup.add(grp);
      this.projectiles.push({
        mesh: grp,
        pos: grp.position.clone(),
        vel: new THREE.Vector3(Math.sin(ang) * spd, -1.6, Math.cos(ang) * spd),
        damage,
        life: 3.4,
        radius: isFire ? 1.18 : 1.1,
        isFire,
        isPhase3,
      });
    }
  }

  private spawnVoidPillar(
    pos: THREE.Vector3,
    isFire: boolean,
    damage: number,
    radius: number,
  ): void {
    const mesh = new THREE.Mesh(
      isFire ? this.firePillarGeo : this.pillarGeo,
      isFire ? this.firePillarMat : this.pillarMat,
    );
    mesh.position.set(pos.x, this.getFloorY() + (isFire ? 5.25 : 4.75), pos.z);
    this.effectsGroup.add(mesh);
    this.voidPillars.push({
      mesh,
      pos: pos.clone(),
      life: isFire ? 0.62 : 0.72,
      maxLife: isFire ? 0.62 : 0.72,
      isFire,
      damage,
      radius,
      hitTickTimer: 0.26,
    });
  }

  private spawnGroundFirePatch(pos: THREE.Vector3, damage: number): void {
    const mesh = new THREE.Mesh(this.firePatchGeo, this.firePatchMat);
    mesh.position.set(pos.x, this.getFloorY() + 0.09, pos.z);
    this.effectsGroup.add(mesh);
    this.groundFirePatches.push({
      mesh,
      pos: pos.clone(),
      life: 1.45,
      maxLife: 1.45,
      radius: 2.35,
      damage,
      tickTimer: 0.12,
    });
  }

  private spawnSummonedMinions(
    requestedCount: number,
    gateSystem: SecondBossGateSystem,
    callbacks: DarknessKingCallbacks,
  ): void {
    const cap = this.phase === 3 ? MAX_PHASE3_MINIONS : MAX_PHASE2_MINIONS;
    const aliveNow = this.getAliveMinions().length;
    const spawnCount = Math.min(requestedCount, Math.max(0, cap - aliveNow));
    if (spawnCount <= 0) return;

    const minionHp = (this.phase === 3 ? 420 : 300) * DARKNESS_KING_STRENGTH_MULTIPLIER;
    const minionDmg = scaleDarknessKingDamage(this.phase === 3 ? 52 : 38);

    for (let i = 0; i < spawnCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 5.5 + Math.random() * 4.5;
      const spawnPos = new THREE.Vector3(
        this.position.x + Math.cos(ang) * rad,
        this.getFloorY(),
        this.position.z + Math.sin(ang) * rad,
      );
      this.clampPositionToArenaOrDomain(spawnPos, 0.75, gateSystem);

      const rig = buildDarknessMinionRig(this.minionSeq);
      rig.root.position.copy(spawnPos);
      this.effectsGroup.add(rig.root);

      this.minions.push({
        id: `dark-minion-${this.minionSeq++}`,
        nameAr: 'وحش الظلام التابع',
        rig,
        position: spawnPos,
        yaw: ang,
        hp: minionHp,
        maxHp: minionHp,
        damage: minionDmg,
        moveSpeed: this.phase === 3 ? 6.6 : 5.5,
        attackCooldown: 0.85 + Math.random() * 0.45,
        swingTimer: 0,
        hitFlashTimer: 0,
        walkPhase: Math.random() * Math.PI * 2,
        gruntTimer: 1.0 + Math.random() * 2.5,
        alive: true,
      });
      callbacks.onMinionSpawned?.(spawnPos);
    }
  }

  private updateProjectilesPillarsAndFire(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    callbacks: DarknessKingCallbacks,
    playerProtected: boolean,
  ): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= delta;
      p.pos.addScaledVector(p.vel, delta);
      if (p.pos.y < this.getFloorY() + 0.65) {
        p.pos.y = this.getFloorY() + 0.65;
        p.vel.y = 0;
      }
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += delta * 7.5;
      if (p.isFire) {
        const s = 0.92 + Math.sin(elapsed * 22 + i) * 0.14;
        p.mesh.scale.setScalar(s);
      }

      const d = Math.hypot(playerPos.x - p.pos.x, playerPos.z - p.pos.z);
      const hitPlayer = !playerProtected && d <= p.radius + 0.65 && Math.abs(playerPos.y + 1.0 - p.pos.y) <= 2.3;
      const arenaCenter = this.domainOverride ? this.domainOverride.center : SECOND_ARENA_CENTER;
      const arenaMaxR = this.domainOverride ? this.domainOverride.radius + 1.5 : SECOND_ARENA_RADIUS + 2;
      const outBounds =
        Math.hypot(p.pos.x - arenaCenter.x, p.pos.z - arenaCenter.z) >
        arenaMaxR;

      if (hitPlayer) {
        callbacks.onPlayerDamaged(p.damage, p.isFire ? 'كرة لهب ملك الظلام' : 'كرة طاقة الظلام');
        if (p.isFire) {
          callbacks.onFireBurstVfx?.(p.pos, 2.0);
        }
      }
      if (hitPlayer || outBounds || p.life <= 0) {
        this.effectsGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.voidPillars.length - 1; i >= 0; i--) {
      const vp = this.voidPillars[i];
      vp.life -= delta;
      const s = 0.75 + (1 - Math.max(0, vp.life) / vp.maxLife) * 0.65;
      vp.mesh.scale.set(s, 1, s);
      if (vp.isFire && !playerProtected) {
        vp.hitTickTimer -= delta;
        if (vp.hitTickTimer <= 0) {
          vp.hitTickTimer = 0.25;
          const d = Math.hypot(playerPos.x - vp.pos.x, playerPos.z - vp.pos.z);
          if (d <= vp.radius) {
            callbacks.onPlayerDamaged(vp.damage, 'عمود النيران الأرضي');
          }
        }
      }
      if (vp.life <= 0) {
        this.effectsGroup.remove(vp.mesh);
        this.voidPillars.splice(i, 1);
      }
    }

    for (let i = this.groundFirePatches.length - 1; i >= 0; i--) {
      const fp = this.groundFirePatches[i];
      fp.life -= delta;
      fp.tickTimer -= delta;
      const ratio = Math.max(0, fp.life / fp.maxLife);
      fp.mesh.scale.setScalar(0.85 + Math.sin(elapsed * 14 + i) * 0.08 * ratio + 0.15 * ratio);
      if (!playerProtected && fp.tickTimer <= 0) {
        const d = Math.hypot(playerPos.x - fp.pos.x, playerPos.z - fp.pos.z);
        if (d <= fp.radius && playerPos.y <= this.getFloorY() + 1.4) {
          fp.tickTimer = 0.45;
          callbacks.onPlayerDamaged(fp.damage, 'لهيب مسار ملك الظلام');
        }
      }
      if (fp.life <= 0) {
        this.effectsGroup.remove(fp.mesh);
        this.groundFirePatches.splice(i, 1);
      }
    }
  }

  private updateMinions(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    gateSystem: SecondBossGateSystem,
    callbacks: DarknessKingCallbacks,
    opts?: {
      sRankTarget?: { position: THREE.Vector3; alive: boolean } | null;
      playerProtectedByRescue?: boolean;
    },
  ): void {
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (this.domainLockedMinionId && m.id === this.domainLockedMinionId) continue;
      if (!m.alive) {
        this.effectsGroup.remove(m.rig.root);
        m.rig.dispose();
        this.minions.splice(i, 1);
        continue;
      }

      if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - delta);
      if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - delta);
      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - delta);

      m.gruntTimer -= delta;
      if (m.gruntTimer <= 0) {
        m.gruntTimer = 2.8 + Math.random() * 2.4;
        callbacks.onVoice('minion-grunt', m.position);
      }

      const targetPos = opts?.sRankTarget?.alive && i % 2 === 1 ? opts.sRankTarget.position : playerPos;
      const dx = targetPos.x - m.position.x;
      const dz = targetPos.z - m.position.z;
      const dist = Math.hypot(dx, dz);
      m.yaw = Math.atan2(dx, dz);

      if (dist > 1.85) {
        const step = Math.min(dist - 1.75, m.moveSpeed * delta);
        m.position.x += (dx / Math.max(0.01, dist)) * step;
        m.position.z += (dz / Math.max(0.01, dist)) * step;
        gateSystem.resolveArenaConstraints(m.position, 0.55);
        m.walkPhase += delta * 10.5;
        m.rig.leftLeg.rotation.x = Math.sin(m.walkPhase) * 0.55;
        m.rig.rightLeg.rotation.x = -Math.sin(m.walkPhase) * 0.55;
        m.rig.leftArm.rotation.x = -Math.sin(m.walkPhase) * 0.35;
        m.rig.rightArm.rotation.x = Math.sin(m.walkPhase) * 0.35;
      } else if (m.attackCooldown <= 0) {
        m.attackCooldown = 1.45;
        m.swingTimer = 0.32;
        callbacks.onVoice('minion-grunt', m.position);
        const dp = Math.hypot(playerPos.x - m.position.x, playerPos.z - m.position.z);
        if (dp <= 2.35 && !opts?.playerProtectedByRescue) {
          callbacks.onPlayerDamaged(m.damage, 'ضربة وحش الظلام');
        }
      }

      if (m.swingTimer > 0) {
        m.rig.rightArm.rotation.x = -1.2 * Math.sin((m.swingTimer / 0.32) * Math.PI);
      }

      m.rig.coreMesh.rotation.y = elapsed * 2.4;
      m.rig.bodyMat.emissiveIntensity = m.hitFlashTimer > 0 ? 1.8 : 0.45;
      m.rig.root.position.copy(m.position);
      m.rig.root.rotation.y = m.yaw;
    }
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isHeavy: boolean,
    callbacks: DarknessKingCallbacks,
    _attackerTag: 'player' | 's-rank-shadow' | 'shadow' = 'player',
    bypassReductions = false,
  ): { hitApplied: boolean; finalDamage: number; blocked: boolean } {
    if (this.status !== 'fighting') {
      return { hitApplied: false, finalDamage: 0, blocked: false };
    }

    // ZERO hidden damage reductions against player's legendary sword (bypassReductions = true)
    const finalDmg = bypassReductions
      ? Math.max(1, Math.round(rawDamage))
      : Math.max(1, Math.round(rawDamage));

    this.hitFlashTimer = 0.14;
    if (_attackerTag === 's-rank-shadow') {
      this.sRankHitCount += 1;
      if (this.sRankHitCount >= 3) {
        this.sRankHitCount = 0;
        this.shadowAggroTimer = 2.4;
      }
    }

    const nextHp = this.hp - finalDmg;

    // Phase 1 -> Phase 2 at 66% HP
    if (this.phase === 1 && nextHp <= this.maxHp * PHASE2_HP_RATIO) {
      this.hp = Math.max(1, Math.round(this.maxHp * PHASE2_HP_RATIO));
      this.phase = 2;
      this.phase2TransitionTimer = 1.25;
      this.evadeState.active = false;
      if (this.currentAttack) {
        this.cleanupAttackVisuals(this.currentAttack);
        this.currentAttack = null;
      }
      this.phaseBannerAr = 'المرحلة الثانية · غضب الهاوية البنفسجي!';
      this.phaseBannerTimer = 3.2;
      this.rig.crackedSkinMat.emissiveIntensity = 2.05;
      this.rig.auraLight.color.setHex(0xc026d3);
      this.rig.auraLight.intensity = 7.8;
      callbacks.onVoice('phase-roar', this.getHeadWorldPos(), true);
      callbacks.onGroundImpact(this.position, 11.5, 0xa855f7);
      callbacks.onPhaseChanged(2, this.position);
      return { hitApplied: true, finalDamage: finalDmg, blocked: false };
    }

    // Phase 2 -> Phase 3 Dramatic Transformation at 33% HP
    if (this.phase === 2 && nextHp <= this.maxHp * PHASE3_HP_RATIO) {
      this.hp = Math.max(1, Math.round(this.maxHp * PHASE3_HP_RATIO));
      this.status = 'transforming';
      this.transformTimer = 0;
      this.transformRoarFired = false;
      this.evadeState.active = false;
      if (this.currentAttack) {
        this.cleanupAttackVisuals(this.currentAttack);
        this.currentAttack = null;
      }
      this.phaseBannerAr = 'المرحلة الثالثة · تحوّل ملك الظلام الأسطوري!';
      this.phaseBannerTimer = 3.8;
      return { hitApplied: true, finalDamage: finalDmg, blocked: false };
    }

    this.hp = Math.max(0, nextHp);
    if (isHeavy && (bypassReductions || (!this.currentAttack && this.staggerTimer <= 0))) {
      this.staggerTimer = bypassReductions ? 0.35 : 0.25;
      const dx = this.position.x - attackerPos.x;
      const dz = this.position.z - attackerPos.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const kbDist = bypassReductions ? 2.8 : 0.45;
      this.position.x += (dx / d) * kbDist;
      this.position.z += (dz / d) * kbDist;
      this.clampPositionToArenaOrDomain(this.position, 3.2);
      this.syncTransform();
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'defeated';
      this.defeatCollapseProgress = 0;
      this.evadeState.active = false;
      if (this.currentAttack) {
        this.cleanupAttackVisuals(this.currentAttack);
        this.currentAttack = null;
      }
      for (const m of this.minions) {
        m.alive = false;
      }
      callbacks.onBossDefeated(this.position.clone());
    }

    return { hitApplied: true, finalDamage: finalDmg, blocked: false };
  }

  public applyMinionHit(
    minionId: string,
    rawDamage: number,
    attackerPos?: THREE.Vector3,
    strongKnockback = false,
  ): { hitApplied: boolean; finalDamage: number; defeated: boolean } {
    const minion = this.minions.find((m) => m.id === minionId && m.alive);
    if (!minion) return { hitApplied: false, finalDamage: 0, defeated: false };
    const dmg = Math.max(1, Math.round(rawDamage));
    minion.hp = Math.max(0, minion.hp - dmg);
    minion.hitFlashTimer = 0.14;
    if (attackerPos && minion.hp > 0) {
      const dx = minion.position.x - attackerPos.x;
      const dz = minion.position.z - attackerPos.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const kb = strongKnockback ? 2.8 : 0.7;
      minion.position.x += (dx / d) * kb;
      minion.position.z += (dz / d) * kb;
      if (this.domainLockedMinionId === minion.id && this.domainOverride) {
        this.clampPositionToArenaOrDomain(minion.position, 2.2);
      } else {
        const cx = minion.position.x - SECOND_ARENA_CENTER.x;
        const cz = minion.position.z - SECOND_ARENA_CENTER.z;
        const cr = Math.hypot(cx, cz);
        const maxR = SECOND_ARENA_RADIUS - 2.2;
        if (cr > maxR && cr > 0.001) {
          minion.position.x = SECOND_ARENA_CENTER.x + (cx / cr) * maxR;
          minion.position.z = SECOND_ARENA_CENTER.z + (cz / cr) * maxR;
        }
      }
      minion.rig.root.position.copy(minion.position);
    }
    if (minion.hp <= 0) {
      minion.alive = false;
      return { hitApplied: true, finalDamage: dmg, defeated: true };
    }
    return { hitApplied: true, finalDamage: dmg, defeated: false };
  }

  private animateAmbientAura(elapsed: number, _delta: number): void {
    const flashBoost = this.hitFlashTimer > 0 ? 1.8 : 0;
    const baseEmissive = this.phase === 3 ? 2.45 : this.phase === 2 ? 1.95 : 1.55;
    this.rig.crackedSkinMat.emissiveIntensity = baseEmissive + Math.sin(elapsed * 3.4) * 0.22 + flashBoost;
    this.rig.redGlowMat.emissiveIntensity = (this.phase === 3 ? 3.4 : 2.6) + Math.sin(elapsed * 5.2) * 0.35;
    this.rig.chestCore.rotation.y = elapsed * 1.4;

    for (let i = 0; i < this.rig.auraWisps.length; i++) {
      const w = this.rig.auraWisps[i];
      const pulse = 0.88 + Math.sin(elapsed * 2.8 + i * 0.85) * 0.22;
      w.scale.set(pulse, 0.92 + Math.cos(elapsed * 3.5 + i) * 0.24, 1);
    }

    if (this.rig.phase3SpireGroup.visible) {
      for (let i = 0; i < this.rig.phase3Flames.length; i++) {
        const fl = this.rig.phase3Flames[i];
        fl.scale.y = 0.92 + Math.sin(elapsed * 9.5 + i * 1.1) * 0.22;
      }
    }
  }

  private applyIdlePose(elapsed: number): void {
    const bob = Math.sin(elapsed * 2.4) * 0.08;
    this.rig.hipPivot.position.y = 3.55 + bob;
    this.rig.torsoGroup.rotation.set(0.08 + Math.sin(elapsed * 1.8) * 0.04, 0, 0);
    this.rig.leftHip.rotation.x = 0;
    this.rig.rightHip.rotation.x = 0;
    this.rig.leftKnee.rotation.x = 0;
    this.rig.rightKnee.rotation.x = 0;
    this.rig.leftShoulder.rotation.set(0.12, 0, -0.18);
    this.rig.rightShoulder.rotation.set(0.12, 0, 0.18);
    this.rig.jawGroup.rotation.x = 0.1 + Math.abs(Math.sin(elapsed * 1.5)) * 0.12;
  }

  private applyWalkPose(weight: number): void {
    const s = Math.sin(this.walkPhase);
    this.rig.hipPivot.position.y = 3.55 + Math.abs(s) * 0.2;
    this.rig.torsoGroup.rotation.set(0.14, 0, 0);
    this.rig.leftHip.rotation.x = s * 0.44 * weight;
    this.rig.rightHip.rotation.x = -s * 0.44 * weight;
    this.rig.leftKnee.rotation.x = Math.max(0, -s * 0.35 * weight);
    this.rig.rightKnee.rotation.x = Math.max(0, s * 0.35 * weight);
    this.rig.leftShoulder.rotation.set(-s * 0.38 * weight, 0, -0.18);
    this.rig.rightShoulder.rotation.set(s * 0.38 * weight, 0, 0.18);
  }

  private resetLimbPose(alpha: number): void {
    this.rig.hipPivot.position.y = 3.55;
    this.rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(this.rig.torsoGroup.rotation.x, 0.06, alpha);
    this.rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(this.rig.torsoGroup.rotation.y, 0, alpha);
    this.rig.torsoGroup.rotation.z = THREE.MathUtils.lerp(this.rig.torsoGroup.rotation.z, 0, alpha);
    this.rig.leftShoulder.rotation.set(0.12, 0, -0.18);
    this.rig.rightShoulder.rotation.set(0.12, 0, 0.18);
    this.rig.leftHip.rotation.x = 0;
    this.rig.rightHip.rotation.x = 0;
    this.rig.leftKnee.rotation.x = 0;
    this.rig.rightKnee.rotation.x = 0;
    this.rig.headGroup.rotation.x = 0;
    this.rig.jawGroup.rotation.x = 0.1;
  }

  private rotateToward(current: number, target: number, maxStep: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  private syncTransform(): void {
    this.rig.root.position.x = this.position.x;
    this.rig.root.position.y = this.position.y + this.introDropOffset;
    this.rig.root.position.z = this.position.z;
    this.rig.root.rotation.y = this.yaw;
  }

  public getHudSnapshot(awaitingExtraction: boolean): BossHudSnapshot {
    return {
      bossId: 'darkness-king',
      status: this.status,
      nameEn: DARKNESS_KING_NAME_EN,
      nameAr: DARKNESS_KING_NAME_AR,
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr:
        this.phase === 3
          ? 'المرحلة 3 · التحوّل الأسطوري'
          : this.phase === 2
            ? 'المرحلة 2 · الهاوية البنفسجية'
            : 'المرحلة 1 · قوة الظلام',
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.status === 'awakening',
      isTransforming: this.status === 'transforming',
      transformRevealActive: this.status === 'transforming' || (this.status === 'awakening' && this.introImpactFired),
      isEnraged: this.phase === 3,
      minionsAlive: this.getAliveMinions().length,
      gateLocked: false,
      exitUnlocked: true,
      awaitingDarknessExtraction: awaitingExtraction,
    };
  }

  public dispose(): void {
    this.clearEffectsAndMinions();
    this.rig.dispose();
    this.orbGeo.dispose();
    this.fireShellGeo.dispose();
    this.orbPhase1Mat.dispose();
    this.orbPhase3Mat.dispose();
    this.fireCoreMat.dispose();
    this.fireOuterMat.dispose();
    this.telegraphGeo.dispose();
    this.telegraphMatRed.dispose();
    this.telegraphMatPurple.dispose();
    this.telegraphMatFire.dispose();
    this.pillarGeo.dispose();
    this.pillarMat.dispose();
    this.firePillarGeo.dispose();
    this.firePillarMat.dispose();
    this.firePatchGeo.dispose();
    this.firePatchMat.dispose();
    this.breathConeGeo.dispose();
  }
}
