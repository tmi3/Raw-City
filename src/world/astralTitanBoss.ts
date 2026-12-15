import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import {
  ASTRAL_ARENA_BOSS_SPAWN,
  ASTRAL_ARENA_CENTER,
  ASTRAL_ARENA_RADIUS,
  ASTRAL_CITY_CENTER,
  ASTRAL_CITY_FLOOR_Y,
  ASTRAL_CITY_PORTAL_POS,
  ASTRAL_CITY_RADIUS,
} from './astralPortalArena';
import { AstralTitanRig, buildAstralTitanRig } from './astralTitanModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const ASTRAL_TITAN_SOURCE_ID = 'astral-titan';
export const ASTRAL_TITAN_MAX_HP = 10_000_000;
export const ASTRAL_TITAN_PORTAL_HP = 5_000_000;
export const ASTRAL_TITAN_FINAL_PHASE_HP = 1_000_000;

export const ASTRAL_TITAN_NAME_EN = 'ASTRAL TITAN';
export const ASTRAL_TITAN_NAME_AR = 'العملاق النجمي';

type BossAttackKind =
  | 'none'
  | 'cleave-combo'
  | 'gravity-slam'
  | 'orb-barrage'
  | 'eye-seal'
  | 'blink-dash'
  | 'meteor-rain'
  | 'cross-slash'
  | 'supernova-seals'
  | 'dimension-collapse';

export interface AstralTitanHitCallbacks {
  onPortalTransitionStart?: (remainingHp: number) => void;
  onFinalPhaseStart?: (remainingHp: number) => void;
  onDefeated?: (worldPos: THREE.Vector3, inDimension: boolean) => void;
  onPhaseBanner?: (labelAr: string) => void;
  onScreenShake?: (intensity: number) => void;
}

export interface AstralTitanUpdateCallbacks {
  onDamagePlayer: (amount: number, knockDir: THREE.Vector3, knockForce: number, labelAr: string) => void;
  onDamageShadows?: (center: THREE.Vector3, radius: number, amount: number) => void;
  onScreenShake: (intensity: number) => void;
  onImpactFrame?: (labelAr: string) => void;
  onPortalPullComplete: (remainingHp: number) => void;
  onPortalSurge?: (amount: number) => void;
  onBossSwingSfx?: (heavy?: boolean) => void;
  onBossSlamSfx?: () => void;
  onBossBurstSfx?: () => void;
  onRespawned?: () => void;
  canAutoRespawn?: () => boolean;
}

export interface AstralTitanSavedState {
  defeated: boolean;
  savedHp: number;
  portalUnlocked: boolean;
}

interface EyeSealPoolItem {
  group: THREE.Group;
  disc: THREE.Mesh;
  discMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  pillar: THREE.Mesh;
  pillarMat: THREE.MeshBasicMaterial;
  active: boolean;
  detonated: boolean;
  timer: number;
  windup: number;
  radius: number;
  damage: number;
  pos: THREE.Vector3;
}

interface ShockwavePoolItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  radius: number;
  maxRadius: number;
  speed: number;
  damage: number;
  hitPlayer: boolean;
  pos: THREE.Vector3;
}

interface OrbPoolItem {
  mesh: THREE.Mesh;
  halo: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
}

interface MeteorPoolItem {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  active: boolean;
  impacted: boolean;
  timer: number;
  fallDuration: number;
  target: THREE.Vector3;
  startY: number;
  radius: number;
  damage: number;
}

interface SlashWavePoolItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  hitPlayer: boolean;
  halfWidth: number;
}

const PORTAL_TRANSITION_DURATION = 3.2;
const CITY_BOSS_SCALE = 1.05;
const DIMENSION_BOSS_SCALE = 1.28;
const CITY_AGGRO_RADIUS = 13.0;

// Pre-allocated scratch vectors (zero per-frame GC allocations)
const _toTarget = new THREE.Vector3();
const _knock = new THREE.Vector3();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class AstralTitanBoss {
  public readonly root = new THREE.Group();
  public readonly rig: AstralTitanRig;

  private readonly fxGroup = new THREE.Group();
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  private readonly eyeSeals: EyeSealPoolItem[] = [];
  private readonly shockwaves: ShockwavePoolItem[] = [];
  private readonly orbs: OrbPoolItem[] = [];
  private readonly meteors: MeteorPoolItem[] = [];
  private readonly slashWaves: SlashWavePoolItem[] = [];

  private dashLineMesh!: THREE.Mesh;
  private dashLineMat!: THREE.MeshBasicMaterial;
  private dashStart = new THREE.Vector3();
  private dashEnd = new THREE.Vector3();
  private dashHitApplied = false;

  public hp = ASTRAL_TITAN_MAX_HP;
  public readonly maxHp = ASTRAL_TITAN_MAX_HP;
  public phase: BossPhase = 1;
  public status: BossStatus = 'dormant';
  public inDimension = false;
  public portalUnlocked = false;
  public defeated = false;

  public readonly position = new THREE.Vector3(
    ASTRAL_CITY_CENTER.x,
    ASTRAL_CITY_FLOOR_Y,
    ASTRAL_CITY_CENTER.z + 2.0,
  );
  public yaw = 0; // Facing South (+Z) toward North Hama Bridge approach

  private elapsed = 0;
  private hitFlash = 0;
  private deathTimer = 0;
  private entranceBannerTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private warningAr: string | null = null;
  private finalPhaseTriggered = false;

  private portalTransitionActive = false;
  private portalTransitionTimer = 0;
  private portalTransitionCompleted = false;

  private attackKind: BossAttackKind = 'none';
  private attackTimer = 0;
  private attackStep = 0;
  private attackCooldown = 1.6;
  private lastAttackKind: BossAttackKind = 'none';
  private hitAppliedThisSwing = false;
  private strafeSign = 1;
  private strafeTimer = 3.0;
  private hoverOffset = 0;

  private readonly baseAnchor = new THREE.Vector3();
  private domainOverride: GojoDomainOverride | null = null;

  constructor(sharedEyeTex: THREE.CanvasTexture) {
    this.rig = buildAstralTitanRig({
      variant: 'boss',
      sharedEyeTex,
      withLight: true,
    });
    this.root.add(this.rig.root);
    this.root.add(this.fxGroup);

    this.buildFxPools(sharedEyeTex);
    this.placeInCity(false);
  }

  private buildFxPools(sharedEyeTex: THREE.CanvasTexture): void {
    // 1. Astral Eye Ground Seals (pool of 3 for Phase 3 triple supernova)
    const sealDiscGeo = new THREE.CircleGeometry(1, 40);
    sealDiscGeo.rotateX(-Math.PI / 2);
    const sealRingGeo = new THREE.RingGeometry(0.86, 1.0, 48);
    sealRingGeo.rotateX(-Math.PI / 2);
    const pillarGeo = new THREE.CylinderGeometry(0.78, 0.92, 18, 20, 1, true);
    pillarGeo.translate(0, 9, 0);
    this.sharedGeos.push(sealDiscGeo, sealRingGeo, pillarGeo);

    for (let i = 0; i < 3; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const discMat = new THREE.MeshBasicMaterial({
        map: sharedEyeTex,
        color: 0xff2e63,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const disc = new THREE.Mesh(sealDiscGeo, discMat);
      disc.position.y = 0.08;
      group.add(disc);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd946ef,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(sealRingGeo, ringMat);
      ring.position.y = 0.11;
      group.add(ring);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.visible = false;
      group.add(pillar);

      this.sharedMats.push(discMat, ringMat, pillarMat);
      this.fxGroup.add(group);
      this.eyeSeals.push({
        group,
        disc,
        discMat,
        ring,
        ringMat,
        pillar,
        pillarMat,
        active: false,
        detonated: false,
        timer: 0,
        windup: 1.35,
        radius: 5.5,
        damage: 720,
        pos: new THREE.Vector3(),
      });
    }

    // 2. Expanding Shockwave Rings (pool of 4)
    const waveGeo = new THREE.RingGeometry(0.82, 1.0, 48);
    waveGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(waveGeo);

    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xa855f7 : 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.visible = false;
      this.sharedMats.push(mat);
      this.fxGroup.add(mesh);
      this.shockwaves.push({
        mesh,
        mat,
        active: false,
        radius: 1,
        maxRadius: 20,
        speed: 18,
        damage: 640,
        hitPlayer: false,
        pos: new THREE.Vector3(),
      });
    }

    // 3. Cosmic Void Orbs (pool of 10)
    const orbCoreGeo = new THREE.SphereGeometry(0.55, 14, 12);
    const orbHaloGeo = new THREE.SphereGeometry(0.92, 12, 10);
    const orbCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd1e8 });
    const orbHaloMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sharedGeos.push(orbCoreGeo, orbHaloGeo);
    this.sharedMats.push(orbCoreMat, orbHaloMat);

    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(orbCoreGeo, orbCoreMat);
      const halo = new THREE.Mesh(orbHaloGeo, orbHaloMat);
      mesh.add(halo);
      mesh.visible = false;
      this.fxGroup.add(mesh);
      this.orbs.push({
        mesh,
        halo,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        damage: 480,
        radius: 0.95,
      });
    }

    // 4. Falling Cosmic Meteor Shards (pool of 6)
    const meteorGeo = new THREE.OctahedronGeometry(0.95, 0);
    meteorGeo.scale(0.85, 1.9, 0.85);
    const meteorMat = new THREE.MeshStandardMaterial({
      color: 0x160b29,
      emissive: 0xd946ef,
      emissiveIntensity: 1.8,
      roughness: 0.35,
      metalness: 0.55,
    });
    const mRingGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    mRingGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(meteorGeo, mRingGeo);
    this.sharedMats.push(meteorMat);

    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(meteorGeo, meteorMat);
      mesh.visible = false;
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(mRingGeo, ringMat);
      ring.visible = false;
      this.sharedMats.push(ringMat);
      this.fxGroup.add(mesh, ring);
      this.meteors.push({
        mesh,
        ring,
        ringMat,
        active: false,
        impacted: false,
        timer: 0,
        fallDuration: 1.05,
        target: new THREE.Vector3(),
        startY: 22,
        radius: 3.1,
        damage: 680,
      });
    }

    // 5. Cross-Slash Energy Crescent Waves (pool of 4)
    const slashGeo = new THREE.BoxGeometry(5.6, 0.34, 1.15);
    this.sharedGeos.push(slashGeo);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf43f5e : 0xc084fc,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(slashGeo, mat);
      mesh.visible = false;
      this.sharedMats.push(mat);
      this.fxGroup.add(mesh);
      this.slashWaves.push({
        mesh,
        mat,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        damage: 620,
        hitPlayer: false,
        halfWidth: 2.8,
      });
    }

    // 6. Rift Blink Dash telegraph lane
    const dashGeo = new THREE.PlaneGeometry(2.8, 1);
    dashGeo.rotateX(-Math.PI / 2);
    dashGeo.translate(0, 0, 0.5);
    this.dashLineMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.dashLineMesh = new THREE.Mesh(dashGeo, this.dashLineMat);
    this.dashLineMesh.visible = false;
    this.sharedGeos.push(dashGeo);
    this.sharedMats.push(this.dashLineMat);
    this.fxGroup.add(this.dashLineMesh);
  }

  public clearAllFx(): void {
    for (const s of this.eyeSeals) {
      s.active = false;
      s.group.visible = false;
      s.pillar.visible = false;
    }
    for (const w of this.shockwaves) {
      w.active = false;
      w.mesh.visible = false;
    }
    for (const o of this.orbs) {
      o.active = false;
      o.mesh.visible = false;
    }
    for (const m of this.meteors) {
      m.active = false;
      m.mesh.visible = false;
      m.ring.visible = false;
    }
    for (const sw of this.slashWaves) {
      sw.active = false;
      sw.mesh.visible = false;
    }
    this.dashLineMesh.visible = false;
    this.dashLineMat.opacity = 0;
  }

  public applySavedBattleState(saved: AstralTitanSavedState): void {
    this.clearAllFx();
    this.portalTransitionActive = false;
    this.portalTransitionTimer = 0;
    this.attackKind = 'none';
    this.attackTimer = 0;
    this.warningAr = null;
    this.phaseBannerAr = null;

    if (saved.defeated) {
      this.defeated = true;
      this.hp = 0;
      this.portalUnlocked = true;
      this.status = 'defeated';
      this.phase = 3;
      this.finalPhaseTriggered = true;
      this.portalTransitionCompleted = true;
      this.rig.root.visible = false;
      return;
    }

    this.defeated = false;
    const validHp =
      typeof saved.savedHp === 'number' && saved.savedHp > 0 && saved.savedHp <= ASTRAL_TITAN_MAX_HP
        ? Math.round(saved.savedHp)
        : ASTRAL_TITAN_MAX_HP;

    this.hp = validHp;
    this.portalUnlocked = Boolean(saved.portalUnlocked || validHp <= ASTRAL_TITAN_PORTAL_HP);
    this.portalTransitionCompleted = this.portalUnlocked;
    this.finalPhaseTriggered = validHp <= ASTRAL_TITAN_FINAL_PHASE_HP;
    this.phase = this.computePhaseForHp(validHp, this.portalUnlocked);

    if (this.portalUnlocked) {
      // Boss waits inside the Astral Dimension with exact remaining HP!
      this.placeInDimension(true);
    } else {
      this.placeInCity(true);
    }
  }

  public exportBattleState(): AstralTitanSavedState {
    return {
      defeated: this.defeated,
      savedHp: this.defeated ? 0 : Math.max(1, Math.round(this.hp)),
      portalUnlocked: this.portalUnlocked,
    };
  }

  private computePhaseForHp(hp: number, unlocked: boolean): BossPhase {
    if (hp <= ASTRAL_TITAN_FINAL_PHASE_HP) return 3;
    if (unlocked || hp <= ASTRAL_TITAN_PORTAL_HP) return 2;
    return 1;
  }

  public placeInCity(preserveHp = true): void {
    this.clearAllFx();
    this.inDimension = false;
    if (!preserveHp) {
      this.hp = ASTRAL_TITAN_MAX_HP;
      this.phase = 1;
      this.portalUnlocked = false;
      this.portalTransitionCompleted = false;
      this.finalPhaseTriggered = false;
      this.defeated = false;
    }
    this.position.set(ASTRAL_CITY_CENTER.x, ASTRAL_CITY_FLOOR_Y, ASTRAL_CITY_CENTER.z + 2.0);
    this.baseAnchor.copy(ASTRAL_CITY_CENTER);
    this.yaw = 0;
    this.hoverOffset = 0;
    this.hitFlash = 0;
    this.deathTimer = 0;
    this.rig.root.scale.setScalar(CITY_BOSS_SCALE);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rig.torso.rotation.set(0, 0, 0);
    this.rig.leftShoulder.rotation.set(0, 0, 0);
    this.rig.rightShoulder.rotation.set(0, 0, 0);
    this.rig.leftHip.rotation.set(0, 0, 0);
    this.rig.rightHip.rotation.set(0, 0, 0);
    this.rig.leftKnee.rotation.set(0, 0, 0);
    this.rig.rightKnee.rotation.set(0, 0, 0);
    this.rig.wingLeft.root.rotation.set(0, this.rig.wingLeft.baseRotY, this.rig.wingLeft.baseRotZ);
    this.rig.wingRight.root.rotation.set(0, this.rig.wingRight.baseRotY, this.rig.wingRight.baseRotZ);
    this.rig.setFlash(0);
    this.rig.setFade(1);
    this.rig.setPhaseVisuals(this.phase, this.elapsed);
    this.rig.setEyeBurst(0, this.elapsed);
    this.rig.setSwordOvercharge(0, this.elapsed);
    this.rig.root.visible = !this.defeated && !this.portalUnlocked;
    this.status = this.defeated ? 'defeated' : 'dormant';
    this.attackKind = 'none';
    this.attackTimer = 0;
    this.attackCooldown = 1.4;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.phaseBannerTimer = 0;
    this.entranceBannerTimer = 0;
  }

  /** Respawns ASTRAL TITAN cleanly at its original city location with full 10,000,000 HP and phase 1 behavior. */
  public respawnInCity(): void {
    this.portalTransitionActive = false;
    this.portalTransitionTimer = 0;
    this.portalTransitionCompleted = false;
    this.portalUnlocked = false;
    this.finalPhaseTriggered = false;
    this.defeated = false;
    this.deathTimer = 0;
    this.hp = ASTRAL_TITAN_MAX_HP;
    this.phase = 1;
    this.placeInCity(false);
    this.root.visible = true;
    this.rig.root.visible = true;
  }

  public placeInDimension(preserveHp = true): void {
    this.clearAllFx();
    this.inDimension = true;
    this.portalTransitionActive = false;
    this.portalTransitionTimer = 0;
    this.portalUnlocked = true;
    this.portalTransitionCompleted = true;
    if (!preserveHp) {
      this.hp = Math.min(this.hp, ASTRAL_TITAN_PORTAL_HP);
    }
    this.phase = this.computePhaseForHp(this.hp, true);
    this.position.set(
      ASTRAL_ARENA_BOSS_SPAWN.x,
      ASTRAL_ARENA_CENTER.y,
      ASTRAL_ARENA_BOSS_SPAWN.z,
    );
    this.baseAnchor.copy(ASTRAL_ARENA_CENTER);
    this.yaw = 0; // Face South (+Z) toward arena entry spawn
    this.rig.root.scale.setScalar(DIMENSION_BOSS_SCALE);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rig.setFade(1);
    this.rig.setEyeBurst(this.phase === 3 ? 0.55 : 0.25, this.elapsed);
    this.rig.setSwordOvercharge(this.phase === 3 ? 0.9 : 0.45, this.elapsed);
    this.rig.root.visible = !this.defeated;
    this.status = this.defeated ? 'defeated' : 'fighting';
    this.attackKind = 'none';
    this.attackCooldown = 1.8;
    this.warningAr = null;
    if (!this.defeated) {
      this.phaseBannerAr =
        this.phase === 3
          ? 'الطور الأخير — انهيار الكسوف النجمي (ASTRAL EYE)'
          : 'المرحلة الثانية — العالم البُعدي للعملاق النجمي';
      this.phaseBannerTimer = 3.2;
    }
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.clearAllFx();
    if (override) {
      this.root.visible = this.isAlive();
      this.rig.root.visible = this.isAlive();
    }
  }

  public setZoneVisibility(inAstralDimension: boolean, onSurface: boolean): void {
    if (this.domainOverride) {
      this.root.visible = !this.defeated || this.deathTimer <= 2.6;
      return;
    }
    if (this.defeated && this.deathTimer > 2.6) {
      this.root.visible = false;
      return;
    }
    if (this.inDimension) {
      this.root.visible = inAstralDimension;
    } else {
      // Only visible on city surface before the dimensional pull completes
      this.root.visible = onSurface && (!this.portalUnlocked || this.portalTransitionActive);
    }
  }

  public isAlive(): boolean {
    return !this.defeated && this.hp > 0;
  }

  public isFightable(playerInAstralDimension: boolean): boolean {
    if (!this.isAlive()) return false;
    if (this.portalTransitionActive) return false;
    if (this.domainOverride) return true;
    return playerInAstralDimension ? this.inDimension : !this.inDimension && !this.portalUnlocked;
  }

  public isPortalTransitionActive(): boolean {
    return this.portalTransitionActive;
  }

  public getCombatPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.set(this.position.x, this.position.y + (this.inDimension ? 2.6 : 2.1), this.position.z);
  }

  public getCombatRadius(): number {
    return this.inDimension ? 2.85 : 2.4;
  }

  public getPortalTransitionSnapshot(): { active: boolean; progress: number; stageAr: string } | null {
    if (!this.portalTransitionActive) return null;
    const progress = THREE.MathUtils.clamp(
      this.portalTransitionTimer / PORTAL_TRANSITION_DURATION,
      0,
      1,
    );
    let stageAr = 'تفعيل العين الأسطورية — ASTRAL EYE!';
    if (progress >= 0.68) {
      stageAr = 'سحب اللاعب وجميع الظلال إلى العالم البُعدي...';
    } else if (progress >= 0.34) {
      stageAr = 'انشقاق البوابة البُعدية للعملاق النجمي!';
    }
    return { active: true, progress, stageAr };
  }

  public applyHit(
    rawDamage: number,
    _attackerPos: THREE.Vector3,
    callbacks: AstralTitanHitCallbacks,
  ): { appliedDamage: number; defeated: boolean; triggeredPortal: boolean; triggeredFinalPhase: boolean } {
    if (!this.isAlive() || this.portalTransitionActive) {
      return { appliedDamage: 0, defeated: false, triggeredPortal: false, triggeredFinalPhase: false };
    }

    if (this.status === 'dormant') {
      this.status = 'fighting';
      this.entranceBannerTimer = 2.8;
    }

    const dmg = Math.max(1, Math.round(rawDamage));
    this.hitFlash = 1.0;

    // Crossing the 5,000,000 HP threshold in the city activates ASTRAL EYE & opens the portal!
    if (!this.domainOverride && !this.inDimension && !this.portalTransitionCompleted && this.hp - dmg <= ASTRAL_TITAN_PORTAL_HP) {
      // Preserve exact remaining HP (clamped to >= 1 so the player still fights inside the portal)
      const nextHp = Math.max(1, this.hp - dmg);
      // If a single massive hit would drop below 100k before the dimension, keep exact nextHp (battle continues from remaining HP!)
      this.hp = nextHp;
      this.portalUnlocked = true;
      this.portalTransitionActive = true;
      this.portalTransitionTimer = 0;
      this.status = 'transforming';
      this.attackKind = 'none';
      this.warningAr = 'تفعيل ASTRAL EYE — انفتاح البوابة البُعدية!';
      this.phaseBannerAr = 'ASTRAL EYE — سحب إلى العالم البُعدي!';
      this.phaseBannerTimer = PORTAL_TRANSITION_DURATION;
      this.clearAllFx();
      callbacks.onPortalTransitionStart?.(this.hp);
      callbacks.onScreenShake?.(1.1);
      return {
        appliedDamage: dmg,
        defeated: false,
        triggeredPortal: true,
        triggeredFinalPhase: false,
      };
    }

    this.hp = Math.max(0, this.hp - dmg);

    let triggeredFinalPhase = false;
    if (this.hp > 0 && !this.finalPhaseTriggered && this.hp <= ASTRAL_TITAN_FINAL_PHASE_HP) {
      this.finalPhaseTriggered = true;
      this.phase = 3;
      triggeredFinalPhase = true;
      this.phaseBannerAr = 'الطور الأخير (1,000,000 HP) — انهيار الكون النجمي!';
      this.phaseBannerTimer = 3.8;
      this.warningAr = 'احذر! العملاق النجمي دخل طور الغضب النهائي!';
      callbacks.onFinalPhaseStart?.(this.hp);
      callbacks.onPhaseBanner?.(this.phaseBannerAr);
      callbacks.onScreenShake?.(1.3);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.defeated = true;
      this.status = 'defeated';
      this.deathTimer = 0;
      this.attackKind = 'none';
      this.warningAr = null;
      this.phaseBannerAr = 'تم القضاء على العملاق النجمي — ASTRAL TITAN!';
      this.phaseBannerTimer = 4.2;
      this.clearAllFx();
      callbacks.onDefeated?.(this.position.clone(), this.inDimension);
      callbacks.onScreenShake?.(1.4);
      return {
        appliedDamage: dmg,
        defeated: true,
        triggeredPortal: false,
        triggeredFinalPhase,
      };
    }

    return {
      appliedDamage: dmg,
      defeated: false,
      triggeredPortal: false,
      triggeredFinalPhase,
    };
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    playerInAstralDimension: boolean,
    callbacks: AstralTitanUpdateCallbacks,
  ): void {
    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;

    if (this.entranceBannerTimer > 0) this.entranceBannerTimer = Math.max(0, this.entranceBannerTimer - safeDt);
    if (this.phaseBannerTimer > 0) {
      this.phaseBannerTimer = Math.max(0, this.phaseBannerTimer - safeDt);
      if (this.phaseBannerTimer <= 0) this.phaseBannerAr = null;
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - safeDt * 6.5);
      this.rig.setFlash(this.hitFlash);
    }

    // Death fade animation + automatic respawn when defeated on city surface
    if (this.defeated) {
      this.deathTimer += safeDt;
      const t = THREE.MathUtils.clamp(this.deathTimer / 2.2, 0, 1);
      this.rig.root.position.set(
        this.position.x,
        this.position.y - t * 1.1,
        this.position.z,
      );
      this.rig.torso.rotation.x = t * 0.52;
      this.rig.wingLeft.root.rotation.z = this.rig.wingLeft.baseRotZ - t * 0.55;
      this.rig.wingRight.root.rotation.z = this.rig.wingRight.baseRotZ + t * 0.55;
      this.rig.setEyeBurst((1 - t) * 0.8, this.elapsed);
      this.rig.setFade(1 - t);
      if (t >= 1) {
        this.rig.root.visible = false;
      }
      if (!this.domainOverride && !this.inDimension && this.deathTimer >= 8.0 && (callbacks.canAutoRespawn?.() ?? true)) {
        this.respawnInCity();
        callbacks.onRespawned?.();
      }
      return;
    }

    // Only simulate active boss logic in the zone where the boss currently resides
    if (!this.domainOverride && this.inDimension !== playerInAstralDimension) {
      this.rig.animateAmbient(this.elapsed, safeDt, this.phase);
      return;
    }

    // Always update active FX pools even during brief pauses
    this.updateFxPools(safeDt, playerPos, playerAlive, callbacks);

    // 5,000,000 HP ASTRAL EYE + PORTAL SUCTION TRANSITION
    if (this.portalTransitionActive) {
      this.portalTransitionTimer += safeDt;
      const p = THREE.MathUtils.clamp(
        this.portalTransitionTimer / PORTAL_TRANSITION_DURATION,
        0,
        1,
      );

      // Levitate boss grandly toward the city portal, spreading wings and flaring ASTRAL EYE
      const targetX = ASTRAL_CITY_PORTAL_POS.x;
      const targetZ = ASTRAL_CITY_PORTAL_POS.z + 4.4;
      this.position.x = THREE.MathUtils.lerp(this.position.x, targetX, safeDt * 2.2);
      this.position.z = THREE.MathUtils.lerp(this.position.z, targetZ, safeDt * 2.2);
      this.hoverOffset = Math.sin(p * Math.PI * 0.85) * 3.2;

      _toTarget.subVectors(playerPos, this.position);
      this.yaw = dampAngle(this.yaw, Math.atan2(_toTarget.x, _toTarget.z), 6, safeDt);

      this.rig.root.position.set(this.position.x, this.position.y + this.hoverOffset, this.position.z);
      this.rig.root.rotation.set(0, this.yaw, 0);
      this.rig.setPhaseVisuals(2, this.elapsed);
      this.rig.animateAmbient(this.elapsed, safeDt, 2);

      // Wide dramatic wings & raised sword pose
      const spread = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
      this.rig.wingLeft.root.rotation.y = this.rig.wingLeft.baseRotY - spread * 0.45;
      this.rig.wingRight.root.rotation.y = this.rig.wingRight.baseRotY + spread * 0.45;
      this.rig.leftShoulder.rotation.set(-0.5 * spread, 0, -0.95 * spread);
      this.rig.rightShoulder.rotation.set(-1.35 * spread, 0, 0.72 * spread);
      this.rig.torso.rotation.x = -0.14 * spread;
      this.rig.setEyeBurst(0.35 + spread * 1.15, this.elapsed);
      this.rig.setSwordOvercharge(0.6 + spread * 0.6, this.elapsed);

      if (p > 0.28) {
        callbacks.onPortalSurge?.(1.1 + p * 0.9);
      }
      if (p > 0.55) {
        callbacks.onScreenShake?.(0.32 + (p - 0.55) * 0.9);
      }

      if (this.portalTransitionTimer >= PORTAL_TRANSITION_DURATION) {
        this.portalTransitionActive = false;
        this.portalTransitionCompleted = true;
        this.hoverOffset = 0;
        this.warningAr = null;
        callbacks.onPortalPullComplete(this.hp);
      }
      return;
    }

    // Distance to player
    const distToPlayer = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);

    if (this.status === 'dormant') {
      this.rig.setPhaseVisuals(this.phase, this.elapsed);
      this.rig.animateAmbient(this.elapsed, safeDt, this.phase);
      this.resetPoseSmooth(safeDt);
      this.rig.root.position.set(this.position.x, this.position.y, this.position.z);
      this.rig.root.rotation.set(0, this.yaw, 0);

      if (playerAlive && distToPlayer <= CITY_AGGRO_RADIUS) {
        this.status = 'fighting';
        this.entranceBannerTimer = 3.2;
        this.attackCooldown = 1.2;
      }
      return;
    }

    // If player died or ran very far away on surface, softly idle
    if (!this.domainOverride && (!playerAlive || (!this.inDimension && distToPlayer > 28))) {
      this.attackKind = 'none';
      this.warningAr = null;
      this.rig.setPhaseVisuals(this.phase, this.elapsed);
      this.rig.animateAmbient(this.elapsed, safeDt, this.phase);
      this.resetPoseSmooth(safeDt);
      this.rig.root.position.set(this.position.x, this.position.y, this.position.z);
      this.rig.root.rotation.set(0, this.yaw, 0);
      return;
    }

    // Sync phase visuals & ambient wing/halo/cloak/orbit motion
    this.phase = this.computePhaseForHp(this.hp, this.portalUnlocked);
    this.rig.setPhaseVisuals(this.phase, this.elapsed);
    this.rig.animateAmbient(this.elapsed, safeDt, this.phase);

    // Choose primary target (prefer player, occasionally glance/cleave toward nearby shadow)
    const targetPos = playerPos;
    if (shadowTargetPos && distToPlayer > 14) {
      const distShadow = Math.hypot(
        shadowTargetPos.x - this.position.x,
        shadowTargetPos.z - this.position.z,
      );
      if (distShadow < 9) {
        // Still mainly chase player, shadows are damaged by all AoE / cleave attacks
      }
    }

    _toTarget.set(targetPos.x - this.position.x, 0, targetPos.z - this.position.z);
    const targetDist = _toTarget.length();
    const desiredYaw = targetDist > 0.05 ? Math.atan2(_toTarget.x, _toTarget.z) : this.yaw;

    if (this.attackKind !== 'none') {
      this.updateActiveAttack(safeDt, targetPos, targetDist, desiredYaw, callbacks);
    } else {
      // Locomotion & strafing between attacks
      this.attackCooldown -= safeDt;
      this.strafeTimer -= safeDt;
      if (this.strafeTimer <= 0) {
        this.strafeSign *= -1;
        this.strafeTimer = 2.2 + Math.random() * 1.8;
      }

      this.yaw = dampAngle(this.yaw, desiredYaw, 5.2, safeDt);
      const speedMult = this.phase === 3 ? 1.42 : this.phase === 2 ? 1.2 : 1.0;
      const moveSpeed = 6.2 * speedMult;

      if (targetDist > 6.8) {
        _forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.position.addScaledVector(_forward, moveSpeed * safeDt);
      } else if (targetDist > 3.6) {
        _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        this.position.addScaledVector(_right, moveSpeed * 0.42 * this.strafeSign * safeDt);
      }

      this.clampPositionToArena();
      this.hoverOffset = THREE.MathUtils.damp(
        this.hoverOffset,
        this.phase === 3 ? 0.55 + Math.sin(this.elapsed * 3.2) * 0.25 : this.phase === 2 ? 0.25 + Math.sin(this.elapsed * 2.4) * 0.14 : 0,
        5,
        safeDt,
      );
      this.resetPoseSmooth(safeDt);
      this.rig.setEyeBurst(this.phase === 3 ? 0.48 : this.phase === 2 ? 0.18 : 0.06, this.elapsed);
      this.rig.setSwordOvercharge(this.phase === 3 ? 0.72 : this.phase === 2 ? 0.35 : 0.12, this.elapsed);

      if (this.attackCooldown <= 0) {
        this.pickNextAttack(targetDist);
      }
    }

    this.rig.root.position.set(this.position.x, this.position.y + this.hoverOffset, this.position.z);
    this.rig.root.rotation.set(0, this.yaw, 0);
  }

  private clampPositionToArena(): void {
    const anchor = this.domainOverride ? this.domainOverride.center : this.baseAnchor;
    const maxR = this.domainOverride
      ? this.domainOverride.radius - 2.4
      : this.inDimension
        ? ASTRAL_ARENA_RADIUS - 4.2
        : ASTRAL_CITY_RADIUS - 2.2;
    const floorY = this.domainOverride
      ? this.domainOverride.floorY
      : this.inDimension
        ? ASTRAL_ARENA_CENTER.y
        : ASTRAL_CITY_FLOOR_Y;
    const dx = this.position.x - anchor.x;
    const dz = this.position.z - anchor.z;
    const d = Math.hypot(dx, dz);
    if (d > maxR && d > 0.001) {
      this.position.x = anchor.x + (dx / d) * maxR;
      this.position.z = anchor.z + (dz / d) * maxR;
    }
    this.position.y = floorY;
  }

  private resetPoseSmooth(dt: number): void {
    const k = 7.5;
    this.rig.torso.rotation.x = THREE.MathUtils.damp(this.rig.torso.rotation.x, 0.04, k, dt);
    this.rig.torso.rotation.y = THREE.MathUtils.damp(this.rig.torso.rotation.y, 0, k, dt);
    this.rig.rightShoulder.rotation.x = THREE.MathUtils.damp(this.rig.rightShoulder.rotation.x, -0.18, k, dt);
    this.rig.rightShoulder.rotation.y = THREE.MathUtils.damp(this.rig.rightShoulder.rotation.y, 0, k, dt);
    this.rig.rightShoulder.rotation.z = THREE.MathUtils.damp(this.rig.rightShoulder.rotation.z, 0.22, k, dt);
    this.rig.rightElbow.rotation.x = THREE.MathUtils.damp(this.rig.rightElbow.rotation.x, -0.28, k, dt);
    this.rig.leftShoulder.rotation.x = THREE.MathUtils.damp(this.rig.leftShoulder.rotation.x, -0.1, k, dt);
    this.rig.leftShoulder.rotation.z = THREE.MathUtils.damp(this.rig.leftShoulder.rotation.z, -0.22, k, dt);
    this.rig.leftElbow.rotation.x = THREE.MathUtils.damp(this.rig.leftElbow.rotation.x, -0.22, k, dt);
  }

  private pickNextAttack(targetDist: number): void {
    let pool: BossAttackKind[];
    if (this.phase === 1) {
      pool =
        targetDist < 9
          ? ['cleave-combo', 'gravity-slam', 'cleave-combo', 'orb-barrage']
          : ['orb-barrage', 'gravity-slam', 'cleave-combo'];
    } else if (this.phase === 2) {
      pool =
        targetDist < 10
          ? ['cleave-combo', 'eye-seal', 'blink-dash', 'gravity-slam', 'meteor-rain']
          : ['blink-dash', 'eye-seal', 'meteor-rain', 'orb-barrage'];
    } else {
      // Phase 3 — Final Eclipse Cataclysm (<= 1,000,000 HP)
      pool =
        targetDist < 10
          ? ['cross-slash', 'supernova-seals', 'dimension-collapse', 'blink-dash', 'cleave-combo']
          : ['supernova-seals', 'cross-slash', 'blink-dash', 'meteor-rain', 'orb-barrage'];
    }

    let chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen === this.lastAttackKind && pool.length > 1) {
      chosen = pool[(pool.indexOf(chosen) + 1) % pool.length];
    }

    this.lastAttackKind = chosen;
    this.attackKind = chosen;
    this.attackTimer = 0;
    this.attackStep = 0;
    this.hitAppliedThisSwing = false;
    this.dashHitApplied = false;
  }

  private finishAttack(baseCooldown: number): void {
    this.attackKind = 'none';
    this.attackTimer = 0;
    this.attackStep = 0;
    this.warningAr = null;
    this.dashLineMesh.visible = false;
    const mult = this.phase === 3 ? 0.62 : this.phase === 2 ? 0.8 : 1.0;
    this.attackCooldown = baseCooldown * mult;
  }

  private updateActiveAttack(
    dt: number,
    playerPos: THREE.Vector3,
    targetDist: number,
    desiredYaw: number,
    cb: AstralTitanUpdateCallbacks,
  ): void {
    this.attackTimer += dt;
    const t = this.attackTimer;

    switch (this.attackKind) {
      case 'cleave-combo': {
        const totalHits = this.phase >= 2 ? 3 : 2;
        const swingDur = this.phase === 3 ? 0.72 : 0.86;
        const stepIdx = Math.floor(t / swingDur);
        const local = (t % swingDur) / swingDur;

        if (stepIdx >= totalHits) {
          this.finishAttack(1.25);
          return;
        }
        if (stepIdx !== this.attackStep) {
          this.attackStep = stepIdx;
          this.hitAppliedThisSwing = false;
        }

        const dir = stepIdx % 2 === 0 ? 1 : -1;
        this.warningAr =
          stepIdx === 2
            ? 'ضربة سيف الطاقة الحاسمة — راوغ!'
            : 'تتابع سيف العملاق النجمي!';
        this.rig.setSwordOvercharge(0.85, this.elapsed);

        if (local < 0.45) {
          // Windup + step forward toward player
          const w = local / 0.45;
          this.yaw = dampAngle(this.yaw, desiredYaw, 8.5, dt);
          if (targetDist > 4.2) {
            _forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
            this.position.addScaledVector(_forward, 9.5 * dt);
            this.clampPositionToArena();
          }
          this.rig.torso.rotation.y = dir * 0.65 * w;
          this.rig.rightShoulder.rotation.set(-1.35 * w, dir * 0.45 * w, 0.85 * dir * w);
        } else if (local < 0.72) {
          // Active cleave slash
          const s = (local - 0.45) / 0.27;
          this.rig.torso.rotation.y = THREE.MathUtils.lerp(dir * 0.65, -dir * 0.78, s);
          this.rig.rightShoulder.rotation.set(
            THREE.MathUtils.lerp(-1.35, 0.35, s),
            -dir * 0.4 * s,
            THREE.MathUtils.lerp(0.85 * dir, -0.55 * dir, s),
          );

          if (!this.hitAppliedThisSwing && s >= 0.28) {
            this.hitAppliedThisSwing = true;
            cb.onBossSwingSfx?.(stepIdx === 2);
            const reach = this.inDimension ? 9.4 : 8.0;
            const dmg = this.phase === 3 ? 700 : this.phase === 2 ? 600 : 520;
            _forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
            _toTarget.set(playerPos.x - this.position.x, 0, playerPos.z - this.position.z);
            const d = _toTarget.length();
            if (d <= reach) {
              const dot = d > 0.01 ? _toTarget.dot(_forward) / d : 1;
              if (dot > -0.15 || d < 3.6) {
                _knock.copy(_forward);
                cb.onDamagePlayer(dmg, _knock, 9.5, 'سيف العملاق النجمي');
              }
            }
            _tmpA.copy(this.position).addScaledVector(_forward, 3.8);
            cb.onDamageShadows?.(_tmpA, 6.2, dmg * 2.2);
            if (stepIdx === 2) {
              cb.onScreenShake(0.45);
              this.spawnSlashWave(this.position, this.yaw, 26, 620, 0);
            }
          }
        } else {
          this.resetPoseSmooth(dt);
        }
        break;
      }

      case 'gravity-slam': {
        this.warningAr = 'سحق الجاذبية النجمية — اقفز أو ابتعد!';
        this.rig.setSwordOvercharge(1.0, this.elapsed);
        if (t < 0.92) {
          const w = t / 0.92;
          this.yaw = dampAngle(this.yaw, desiredYaw, 5, dt);
          this.hoverOffset = Math.sin(w * Math.PI * 0.5) * 3.1;
          this.rig.rightShoulder.rotation.set(-2.2 * w, 0, 0.15);
          this.rig.leftShoulder.rotation.set(-1.5 * w, 0, -0.45 * w);
          this.rig.torso.rotation.x = -0.22 * w;
        } else if (t < 1.15) {
          const s = (t - 0.92) / 0.23;
          this.hoverOffset = THREE.MathUtils.lerp(3.1, 0, s * s);
          this.rig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.2, 0.75, s), 0, 0);
          this.rig.torso.rotation.x = THREE.MathUtils.lerp(-0.22, 0.42, s);
          if (!this.hitAppliedThisSwing && s >= 0.72) {
            this.hitAppliedThisSwing = true;
            cb.onBossSlamSfx?.();
            cb.onScreenShake(0.85);
            const maxR = this.inDimension ? 25 : 16;
            const dmg = this.phase === 3 ? 740 : this.phase === 2 ? 650 : 560;
            this.spawnShockwave(this.position, maxR, 19, dmg, 0xa855f7);
            if (targetDist <= 6.4) {
              _knock.set(playerPos.x - this.position.x, 0, playerPos.z - this.position.z).normalize();
              cb.onDamagePlayer(dmg + 110, _knock, 14, 'سحق الجاذبية');
            }
            cb.onDamageShadows?.(this.position, 9.5, dmg * 2.8);
          }
        } else if (t < 1.65) {
          this.hoverOffset = 0;
          this.resetPoseSmooth(dt);
        } else {
          this.finishAttack(1.55);
        }
        break;
      }

      case 'orb-barrage': {
        const count = this.phase === 3 ? 5 : 3;
        this.warningAr = 'وابل الكرات الكونية المظلمة!';
        this.yaw = dampAngle(this.yaw, desiredYaw, 7, dt);
        this.rig.setEyeBurst(0.65, this.elapsed);
        this.rig.leftShoulder.rotation.set(-1.1, 0, -0.7);
        this.rig.rightShoulder.rotation.set(-0.6, 0, 0.65);

        if (t >= 0.68 && this.attackStep === 0) {
          this.attackStep = 1;
          cb.onBossBurstSfx?.();
          const spread = 0.22;
          const speed = this.phase === 3 ? 25 : 20;
          const dmg = this.phase === 3 ? 540 : 440;
          const half = (count - 1) * 0.5;
          for (let i = 0; i < count; i++) {
            const ang = this.yaw + (i - half) * spread;
            _tmpA.set(
              this.position.x + Math.sin(ang) * 2.6,
              this.position.y + 3.6,
              this.position.z + Math.cos(ang) * 2.6,
            );
            _tmpB.set(Math.sin(ang) * speed, -0.8, Math.cos(ang) * speed);
            this.spawnOrb(_tmpA, _tmpB, dmg);
          }
        }
        if (t >= 1.35) {
          this.finishAttack(1.4);
        }
        break;
      }

      case 'eye-seal': {
        this.warningAr = 'نظرة ASTRAL EYE — اخرج من الدائرة القرمزية!';
        this.yaw = dampAngle(this.yaw, desiredYaw, 8, dt);
        this.rig.setEyeBurst(1.15, this.elapsed);
        this.hoverOffset = THREE.MathUtils.damp(this.hoverOffset, 1.4, 5, dt);
        this.rig.wingLeft.root.rotation.y = this.rig.wingLeft.baseRotY - 0.35;
        this.rig.wingRight.root.rotation.y = this.rig.wingRight.baseRotY + 0.35;

        if (t >= 0.42 && this.attackStep === 0) {
          this.attackStep = 1;
          cb.onBossBurstSfx?.();
          this.spawnEyeSeal(playerPos.x, this.position.y, playerPos.z, 6.2, 1.25, 780);
        }
        if (t >= 1.55) {
          this.finishAttack(1.65);
        }
        break;
      }

      case 'blink-dash': {
        this.warningAr = 'اندفاع الشق البُعدي — راوغ جانباً!';
        this.rig.setSwordOvercharge(1.1, this.elapsed);
        this.rig.setEyeBurst(0.75, this.elapsed);

        if (t < 0.72) {
          if (this.attackStep === 0) {
            this.attackStep = 1;
            this.yaw = desiredYaw;
            this.dashStart.copy(this.position);
            _forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
            const len = Math.min(26, Math.max(13, targetDist + 6));
            this.dashEnd.copy(this.position).addScaledVector(_forward, len);
            // Clamp dash endpoint inside arena
            const dashAnchor = this.domainOverride ? this.domainOverride.center : this.baseAnchor;
            const maxR = this.domainOverride
              ? this.domainOverride.radius - 2.5
              : this.inDimension
                ? ASTRAL_ARENA_RADIUS - 4.5
                : ASTRAL_CITY_RADIUS - 2.5;
            const dx = this.dashEnd.x - dashAnchor.x;
            const dz = this.dashEnd.z - dashAnchor.z;
            const d = Math.hypot(dx, dz);
            if (d > maxR && d > 0.001) {
              this.dashEnd.x = dashAnchor.x + (dx / d) * maxR;
              this.dashEnd.z = dashAnchor.z + (dz / d) * maxR;
            }
            const realLen = Math.hypot(
              this.dashEnd.x - this.dashStart.x,
              this.dashEnd.z - this.dashStart.z,
            );
            this.dashLineMesh.position.set(this.dashStart.x, this.position.y + 0.14, this.dashStart.z);
            this.dashLineMesh.rotation.set(0, Math.atan2(this.dashEnd.x - this.dashStart.x, this.dashEnd.z - this.dashStart.z), 0);
            this.dashLineMesh.scale.set(1.2, 1, Math.max(1, realLen));
            this.dashLineMesh.visible = true;
          }
          this.dashLineMat.opacity = 0.28 + Math.sin(t * 28) * 0.18 + (t / 0.72) * 0.25;
          this.rig.torso.rotation.x = 0.32;
          this.rig.rightShoulder.rotation.set(-1.6, 0.5, 0.8);
        } else if (t < 0.98) {
          const s = (t - 0.72) / 0.26;
          this.dashLineMat.opacity = (1 - s) * 0.5;
          this.position.lerpVectors(this.dashStart, this.dashEnd, s);
          this.rig.torso.rotation.x = 0.45;
          this.rig.rightShoulder.rotation.set(0.4, -0.6, -0.8);
          if (this.attackStep === 1) {
            this.attackStep = 2;
            cb.onBossSwingSfx?.(true);
            cb.onScreenShake(0.5);
          }
          if (!this.dashHitApplied) {
            const dPlayer = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);
            if (dPlayer <= 4.3) {
              this.dashHitApplied = true;
              _knock.subVectors(this.dashEnd, this.dashStart).setY(0).normalize();
              cb.onDamagePlayer(this.phase === 3 ? 880 : 720, _knock, 13, 'قطع الشق البُعدي');
            }
          }
          cb.onDamageShadows?.(this.position, 4.5, 950);
        } else if (t < 1.38) {
          this.dashLineMesh.visible = false;
          this.resetPoseSmooth(dt);
        } else {
          this.finishAttack(1.3);
        }
        break;
      }

      case 'meteor-rain': {
        const count = this.phase === 3 ? 6 : 4;
        this.warningAr = 'سقوط نيازك الأوبسيديان الكونية!';
        this.yaw = dampAngle(this.yaw, desiredYaw, 5, dt);
        this.hoverOffset = THREE.MathUtils.damp(this.hoverOffset, 2.2, 4, dt);
        this.rig.leftShoulder.rotation.set(-2.1, 0, -0.35);
        this.rig.rightShoulder.rotation.set(-2.1, 0, 0.35);
        this.rig.setEyeBurst(0.85, this.elapsed);

        const spawnInterval = 0.24;
        const desiredSpawned = Math.min(count, Math.floor((t - 0.3) / spawnInterval) + 1);
        if (t >= 0.3 && desiredSpawned > this.attackStep) {
          while (this.attackStep < desiredSpawned) {
            const idx = this.attackStep;
            this.attackStep++;
            const ang = (idx / count) * Math.PI * 2 + Math.random() * 0.5;
            const rad = idx === 0 ? 0.5 : 4.2 + Math.random() * 8.5;
            const tx = playerPos.x + Math.cos(ang) * rad;
            const tz = playerPos.z + Math.sin(ang) * rad;
            this.spawnMeteor(tx, this.position.y, tz, this.phase === 3 ? 680 : 560);
          }
          cb.onBossBurstSfx?.();
        }
        if (t >= 0.45 + count * spawnInterval + 0.5) {
          this.finishAttack(1.7);
        }
        break;
      }

      case 'cross-slash': {
        this.warningAr = 'القطع النجمي المزدوج — موجات طاقة متقاطعة!';
        this.yaw = dampAngle(this.yaw, desiredYaw, 8, dt);
        this.rig.setSwordOvercharge(1.25, this.elapsed);
        if (t < 0.62) {
          this.rig.rightShoulder.rotation.set(-1.7, 0.6, 0.9);
          this.rig.torso.rotation.y = 0.65;
        } else if (this.attackStep === 0) {
          this.attackStep = 1;
          cb.onBossSwingSfx?.(true);
          cb.onScreenShake(0.65);
          this.spawnSlashWave(this.position, this.yaw, 30, 680, 0.52);
          this.spawnSlashWave(this.position, this.yaw, 30, 680, -0.52);
          this.rig.torso.rotation.y = -0.65;
        } else if (t >= 1.12 && this.attackStep === 1) {
          this.attackStep = 2;
          cb.onBossSwingSfx?.(true);
          this.spawnSlashWave(this.position, this.yaw - 0.24, 28, 640, 0);
          this.spawnSlashWave(this.position, this.yaw + 0.24, 28, 640, 0);
        } else if (t >= 1.68) {
          this.finishAttack(1.25);
        }
        break;
      }

      case 'supernova-seals': {
        this.warningAr = 'ASTRAL EYE — ثلاثية انفجار الكسوف!';
        this.yaw = dampAngle(this.yaw, desiredYaw, 6, dt);
        this.hoverOffset = THREE.MathUtils.damp(this.hoverOffset, 2.8, 4.5, dt);
        this.rig.setEyeBurst(1.4, this.elapsed);
        this.rig.wingLeft.root.rotation.y = this.rig.wingLeft.baseRotY - 0.5;
        this.rig.wingRight.root.rotation.y = this.rig.wingRight.baseRotY + 0.5;

        if (t >= 0.35 && this.attackStep === 0) {
          this.attackStep = 1;
          cb.onBossBurstSfx?.();
          cb.onImpactFrame?.('ASTRAL EYE — كسوف ثلاثي!');
          this.spawnEyeSeal(playerPos.x, this.position.y, playerPos.z, 5.8, 1.35, 880);
          const a1 = this.elapsed * 0.7;
          this.spawnEyeSeal(
            playerPos.x + Math.cos(a1) * 9.2,
            this.position.y,
            playerPos.z + Math.sin(a1) * 9.2,
            5.6,
            1.5,
            780,
          );
          this.spawnEyeSeal(
            playerPos.x + Math.cos(a1 + Math.PI * 0.85) * 9.2,
            this.position.y,
            playerPos.z + Math.sin(a1 + Math.PI * 0.85) * 9.2,
            5.6,
            1.65,
            780,
          );
        }
        if (t >= 1.85) {
          this.finishAttack(1.75);
        }
        break;
      }

      case 'dimension-collapse': {
        this.warningAr = 'انهيار البُعد — موجتا صدمة متتاليتان!';
        this.rig.setEyeBurst(1.3, this.elapsed);
        this.rig.setSwordOvercharge(1.3, this.elapsed);
        if (t < 1.05) {
          const w = t / 1.05;
          this.hoverOffset = w * 4.2;
          this.rig.rightShoulder.rotation.set(-2.4 * w, 0, 0.25);
          this.rig.leftShoulder.rotation.set(-2.0 * w, 0, -0.55);
          this.rig.torso.rotation.x = -0.25 * w;
        } else if (t < 1.3) {
          const s = (t - 1.05) / 0.25;
          this.hoverOffset = THREE.MathUtils.lerp(4.2, 0, s * s);
          this.rig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.4, 0.85, s), 0, 0);
          this.rig.torso.rotation.x = THREE.MathUtils.lerp(-0.25, 0.45, s);
          if (this.attackStep === 0 && s >= 0.7) {
            this.attackStep = 1;
            cb.onBossSlamSfx?.();
            cb.onScreenShake(1.2);
            this.spawnShockwave(this.position, 32, 22, 920, 0xf43f5e);
            cb.onDamageShadows?.(this.position, 12, 1800);
          }
        } else if (t >= 1.65 && this.attackStep === 1) {
          this.attackStep = 2;
          cb.onBossSlamSfx?.();
          cb.onScreenShake(0.85);
          this.spawnShockwave(this.position, 34, 26, 840, 0xa855f7);
        } else if (t >= 2.2) {
          this.hoverOffset = 0;
          this.finishAttack(1.75);
        }
        break;
      }
    }
  }

  private spawnEyeSeal(
    x: number,
    y: number,
    z: number,
    radius: number,
    windup: number,
    damage: number,
  ): void {
    const item = this.eyeSeals.find((s) => !s.active);
    if (!item) return;
    item.active = true;
    item.detonated = false;
    item.timer = 0;
    item.windup = windup;
    item.radius = radius;
    item.damage = damage;
    item.pos.set(x, y, z);
    item.group.position.copy(item.pos);
    item.group.visible = true;
    item.disc.scale.setScalar(radius);
    item.ring.scale.setScalar(radius);
    item.pillar.scale.set(radius * 0.86, 1, radius * 0.86);
    item.pillar.visible = false;
  }

  private spawnShockwave(
    center: THREE.Vector3,
    maxRadius: number,
    speed: number,
    damage: number,
    colorHex: number,
  ): void {
    const item = this.shockwaves.find((w) => !w.active);
    if (!item) return;
    item.active = true;
    item.radius = 1.6;
    item.maxRadius = maxRadius;
    item.speed = speed;
    item.damage = damage;
    item.hitPlayer = false;
    item.pos.set(center.x, center.y + 0.22, center.z);
    item.mat.color.setHex(colorHex);
    item.mat.opacity = 0.92;
    item.mesh.position.copy(item.pos);
    item.mesh.scale.setScalar(item.radius);
    item.mesh.visible = true;
  }

  private spawnOrb(pos: THREE.Vector3, vel: THREE.Vector3, damage: number): void {
    const item = this.orbs.find((o) => !o.active);
    if (!item) return;
    item.active = true;
    item.pos.copy(pos);
    item.vel.copy(vel);
    item.life = 3.4;
    item.damage = damage;
    item.mesh.position.copy(pos);
    item.mesh.visible = true;
  }

  private spawnMeteor(x: number, groundY: number, z: number, damage: number): void {
    const item = this.meteors.find((m) => !m.active);
    if (!item) return;
    item.active = true;
    item.impacted = false;
    item.timer = 0;
    item.fallDuration = 0.95;
    item.target.set(x, groundY, z);
    item.startY = groundY + 24;
    item.damage = damage;
    item.mesh.position.set(x, item.startY, z);
    item.mesh.visible = true;
    item.ring.position.set(x, groundY + 0.12, z);
    item.ring.scale.setScalar(item.radius);
    item.ringMat.opacity = 0.72;
    item.ring.visible = true;
  }

  private spawnSlashWave(
    origin: THREE.Vector3,
    yaw: number,
    speed: number,
    damage: number,
    rollRad: number,
  ): void {
    const item = this.slashWaves.find((s) => !s.active);
    if (!item) return;
    item.active = true;
    item.pos.set(
      origin.x + Math.sin(yaw) * 3.0,
      origin.y + 2.0,
      origin.z + Math.cos(yaw) * 3.0,
    );
    item.vel.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed);
    item.life = 1.9;
    item.damage = damage;
    item.hitPlayer = false;
    item.mesh.position.copy(item.pos);
    item.mesh.rotation.set(0, yaw, rollRad);
    item.mat.opacity = 0.92;
    item.mesh.visible = true;
  }

  private updateFxPools(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    cb: AstralTitanUpdateCallbacks,
  ): void {
    // Eye seals
    for (const s of this.eyeSeals) {
      if (!s.active) continue;
      s.timer += dt;
      s.disc.rotation.y += dt * 1.4;
      s.ring.rotation.y -= dt * 2.2;
      if (!s.detonated) {
        const p = Math.min(1, s.timer / s.windup);
        s.discMat.opacity = 0.22 + p * 0.62;
        s.ringMat.opacity = 0.45 + Math.sin(this.elapsed * 26) * 0.25;
        if (s.timer >= s.windup) {
          s.detonated = true;
          s.pillar.visible = true;
          s.pillarMat.opacity = 0.92;
          cb.onBossSlamSfx?.();
          cb.onScreenShake(0.65);
          if (playerAlive) {
            const d = Math.hypot(playerPos.x - s.pos.x, playerPos.z - s.pos.z);
            if (d <= s.radius) {
              _knock.set(playerPos.x - s.pos.x, 0, playerPos.z - s.pos.z);
              if (_knock.lengthSq() < 0.001) _knock.set(0, 0, 1);
              _knock.normalize();
              cb.onDamagePlayer(s.damage, _knock, 12, 'انفجار ASTRAL EYE');
            }
          }
          cb.onDamageShadows?.(s.pos, s.radius, s.damage * 2.5);
        }
      } else {
        const fade = 1 - (s.timer - s.windup) / 0.55;
        if (fade <= 0) {
          s.active = false;
          s.group.visible = false;
          s.pillar.visible = false;
        } else {
          s.pillarMat.opacity = fade * 0.85;
          s.discMat.opacity = fade * 0.5;
          s.ringMat.opacity = fade * 0.5;
        }
      }
    }

    // Expanding shockwaves
    for (const w of this.shockwaves) {
      if (!w.active) continue;
      w.radius += w.speed * dt;
      w.mesh.scale.setScalar(w.radius);
      const lifeRatio = 1 - w.radius / w.maxRadius;
      w.mat.opacity = Math.max(0, lifeRatio * 0.9);
      if (!w.hitPlayer && playerAlive) {
        const d = Math.hypot(playerPos.x - w.pos.x, playerPos.z - w.pos.z);
        const playerHeightAboveFloor = playerPos.y - (w.pos.y - 0.22);
        if (Math.abs(d - w.radius) <= 1.35 && playerHeightAboveFloor < 1.35) {
          w.hitPlayer = true;
          _knock.set(playerPos.x - w.pos.x, 0, playerPos.z - w.pos.z);
          if (_knock.lengthSq() < 0.001) _knock.set(0, 0, 1);
          _knock.normalize();
          cb.onDamagePlayer(w.damage, _knock, 10.5, 'موجة الجاذبية النجمية');
        }
      }
      if (w.radius >= w.maxRadius) {
        w.active = false;
        w.mesh.visible = false;
      }
    }

    // Cosmic orbs
    for (const o of this.orbs) {
      if (!o.active) continue;
      o.life -= dt;
      o.pos.addScaledVector(o.vel, dt);
      if (o.pos.y < this.position.y + 1.1) {
        o.pos.y = this.position.y + 1.1;
        o.vel.y = 0;
      }
      o.mesh.position.copy(o.pos);
      o.mesh.rotation.y += dt * 4.2;
      if (playerAlive) {
        const d = Math.hypot(playerPos.x - o.pos.x, playerPos.z - o.pos.z);
        if (d <= o.radius + 0.65 && Math.abs(playerPos.y + 1.0 - o.pos.y) < 1.9) {
          _knock.copy(o.vel).setY(0).normalize();
          cb.onDamagePlayer(o.damage, _knock, 7.5, 'كرة الطاقة الكونية');
          o.active = false;
          o.mesh.visible = false;
          continue;
        }
      }
      if (o.life <= 0) {
        o.active = false;
        o.mesh.visible = false;
      }
    }

    // Falling meteors
    for (const m of this.meteors) {
      if (!m.active) continue;
      m.timer += dt;
      if (!m.impacted) {
        const p = Math.min(1, m.timer / m.fallDuration);
        m.mesh.position.y = THREE.MathUtils.lerp(m.startY, m.target.y + 0.8, p * p);
        m.mesh.rotation.y += dt * 5;
        m.ringMat.opacity = 0.35 + p * 0.58;
        if (p >= 1) {
          m.impacted = true;
          m.mesh.visible = false;
          cb.onScreenShake(0.35);
          if (playerAlive) {
            const d = Math.hypot(playerPos.x - m.target.x, playerPos.z - m.target.z);
            if (d <= m.radius) {
              _knock.set(playerPos.x - m.target.x, 0, playerPos.z - m.target.z);
              if (_knock.lengthSq() < 0.001) _knock.set(0, 0, 1);
              _knock.normalize();
              cb.onDamagePlayer(m.damage, _knock, 9, 'نيزك الأوبسيديان');
            }
          }
          cb.onDamageShadows?.(m.target, m.radius, m.damage * 2.0);
        }
      } else {
        const fade = 1 - (m.timer - m.fallDuration) / 0.35;
        if (fade <= 0) {
          m.active = false;
          m.ring.visible = false;
        } else {
          m.ringMat.opacity = fade * 0.65;
        }
      }
    }

    // Cross-slash waves
    for (const sw of this.slashWaves) {
      if (!sw.active) continue;
      sw.life -= dt;
      sw.pos.addScaledVector(sw.vel, dt);
      sw.mesh.position.copy(sw.pos);
      sw.mat.opacity = Math.min(0.92, sw.life * 0.9);
      if (!sw.hitPlayer && playerAlive) {
        const d = Math.hypot(playerPos.x - sw.pos.x, playerPos.z - sw.pos.z);
        if (d <= sw.halfWidth + 0.45 && Math.abs(playerPos.y + 1.0 - sw.pos.y) < 2.2) {
          sw.hitPlayer = true;
          _knock.copy(sw.vel).setY(0).normalize();
          cb.onDamagePlayer(sw.damage, _knock, 11, 'موجة القطع النجمي');
        }
      }
      if (sw.life <= 0) {
        sw.active = false;
        sw.mesh.visible = false;
      }
    }
  }

  public getHudSnapshot(awaitingExtraction: boolean): BossHudSnapshot {
    const phaseLabelAr =
      this.defeated
        ? awaitingExtraction
          ? 'جاهز لاستخراج الظل — نجاح 100%'
          : 'تمت الهزيمة'
        : this.portalTransitionActive
          ? 'تفعيل ASTRAL EYE — فتح البوابة البُعدية!'
          : this.phase === 3
            ? 'الطور الأخير · انهيار الكسوف النجمي'
            : this.phase === 2
              ? 'المرحلة 2 · العالم البُعدي النجمي'
              : 'المرحلة 1 · الساحة الجنوبية (البوابة عند 5M)';

    return {
      bossId: 'astral-titan',
      status: this.status,
      nameEn: ASTRAL_TITAN_NAME_EN,
      nameAr: ASTRAL_TITAN_NAME_AR,
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr,
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.entranceBannerTimer > 0,
      isTransforming: this.portalTransitionActive,
      isEnraged: this.phase === 3 && !this.defeated,
      gateLocked: false,
      exitUnlocked: true,
      awaitingAstralExtraction: awaitingExtraction,
    };
  }

  public dispose(): void {
    this.clearAllFx();
    this.rig.dispose();
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
  }
}
