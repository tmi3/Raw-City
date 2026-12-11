import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus, GameItem } from '../types/game';
import {
  createEquipmentMaterials,
  createSwordModelById,
  SASUKE_DEVELOPED_SWORD_ID,
  SASUKE_SWORD_ID,
} from './items';
import { CollisionWorld } from './physics';
import { createSasukeRig, createSharinganTexture, SasukeRig } from './sasukeModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const SASUKE_ARENA_CENTER = { x: 39.5, y: 0, z: -65.5 } as const;
export const SASUKE_ARENA_RADIUS = 8.8;
export const SASUKE_ARENA_FLOOR_Y = 0.06;
export const SASUKE_BOSS_MAX_HP = 100000;
export const SASUKE_SWORD_DROP_RATE = 0.10;
export const SASUKE_DEVELOPED_SWORD_DROP_RATE = 0.03;
export const SHARINGAN_EYE_DROP_RATE = 0.15;

export interface SasukeBossDropRoll {
  swordDropped: boolean;
  developedSwordDropped: boolean;
  eyesDropped: number;
}

export function rollSasukeBossDrops(
  rng: () => number = Math.random,
  luckMultiplier = 1,
): SasukeBossDropRoll {
  const safeLuck = Number.isFinite(luckMultiplier) && luckMultiplier > 1 ? luckMultiplier : 1;
  const swordDropped = rng() < Math.min(1, SASUKE_SWORD_DROP_RATE * safeLuck);
  const developedSwordDropped = rng() < Math.min(1, SASUKE_DEVELOPED_SWORD_DROP_RATE * safeLuck);
  const eyeDropped = rng() < Math.min(1, SHARINGAN_EYE_DROP_RATE * safeLuck);
  return {
    swordDropped,
    developedSwordDropped,
    eyesDropped: eyeDropped ? 1 : 0,
  };
}

export interface SasukeBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onSharinganBurst?: (pos: THREE.Vector3) => void;
  onChidoriBurst?: (pos: THREE.Vector3) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'sword' | 'thunder' | 'magic' | 'impact') => void;
}

interface FireballProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
}

type SasukeMoveState =
  | 'idle'
  | 'chase'
  | 'combo_windup'
  | 'combo_slash'
  | 'chidori_charge'
  | 'chidori_dash'
  | 'sharingan_cast'
  | 'fireball_cast'
  | 'evade';

export class SasukeBoss {
  public readonly arenaGroup = new THREE.Group();
  public readonly bossGroup = new THREE.Group();
  private readonly rig: SasukeRig;
  private readonly sharinganTex: THREE.CanvasTexture;
  private readonly arenaSealMesh: THREE.Mesh;
  private readonly arenaSealMat: THREE.MeshBasicMaterial;
  private readonly floatingSharinganMesh: THREE.Mesh;
  private readonly floatingSharinganMat: THREE.MeshBasicMaterial;
  private readonly telegraphMesh: THREE.Mesh;
  private readonly telegraphMat: THREE.MeshBasicMaterial;
  private readonly dashLineMesh: THREE.Mesh;
  private readonly dashLineMat: THREE.MeshBasicMaterial;
  private readonly fireballGeo: THREE.SphereGeometry;
  private readonly fireballMat: THREE.MeshStandardMaterial;

  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];
  private readonly fireballs: FireballProjectile[] = [];
  private readonly pendingGroundDrops: Array<{
    group: THREE.Group;
    entries: Array<{ holder: THREE.Group; ring: THREE.Mesh; basePos: THREE.Vector3 }>;
    items: GameItem[];
    age: number;
    collected: boolean;
    onAutoCollect: (items: GameItem[]) => void;
    geos: THREE.BufferGeometry[];
    mats: THREE.Material[];
  }> = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = SASUKE_BOSS_MAX_HP;
  private readonly maxHp = SASUKE_BOSS_MAX_HP;
  private pos = new THREE.Vector3(SASUKE_ARENA_CENTER.x, SASUKE_ARENA_FLOOR_Y, SASUKE_ARENA_CENTER.z);
  private yaw = 0;

  private state: SasukeMoveState = 'idle';
  private stateTimer = 0;
  private attackCooldown = 0.8;
  private chidoriCooldown = 4.5;
  private sharinganCooldown = 7.0;
  private fireballCooldown = 3.5;
  private evadeCooldown = 3.2;
  private comboStep = 0;
  private comboHitApplied = false;
  private chidoriHitApplied = false;
  private sharinganHitApplied = false;
  private awakeningTimer = 0;
  private defeatedTimer = 0;
  private hitFlashTimer = 0;
  private animTime = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private readonly targetSpot = new THREE.Vector3();
  private readonly dashDir = new THREE.Vector3();
  private readonly evadeDir = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();
  private domainOverride: GojoDomainOverride | null = null;

  constructor(private readonly scene: THREE.Scene, physics: CollisionWorld) {
    this.sharinganTex = createSharinganTexture(256);

    this.rig = createSasukeRig({
      variant: 'boss',
      sharinganTex: this.sharinganTex,
    });
    this.rig.root.scale.setScalar(1.14);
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

    // =========================================================================
    // OPEN-CITY SASUKE ARENA (NO GATE — walkable 360° directly from city streets)
    // =========================================================================
    this.arenaGroup.position.set(SASUKE_ARENA_CENTER.x, 0, SASUKE_ARENA_CENTER.z);

    const stoneMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x201d24,
        roughness: 0.82,
        metalness: 0.14,
      }),
    );
    const rimMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x3b232a,
        roughness: 0.62,
        metalness: 0.32,
      }),
    );
    const crimsonAccentMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: new THREE.Color(0x991b1b),
        emissiveIntensity: 1.15,
        roughness: 0.3,
        toneMapped: false,
      }),
    );
    const pillarMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x2a2530,
        roughness: 0.78,
        metalness: 0.2,
      }),
    );

    // Flush octagonal combat floor slab (walk right onto it from any street angle)
    const floorSlab = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(SASUKE_ARENA_RADIUS, SASUKE_ARENA_RADIUS + 0.35, SASUKE_ARENA_FLOOR_Y, 8)),
      stoneMat,
    );
    floorSlab.position.y = SASUKE_ARENA_FLOOR_Y * 0.5;
    floorSlab.receiveShadow = true;
    this.arenaGroup.add(floorSlab);

    // Engraved dark crimson outer ring border
    const outerRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(SASUKE_ARENA_RADIUS - 0.55, SASUKE_ARENA_RADIUS - 0.12, 8)),
      rimMat,
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.rotation.z = Math.PI / 8;
    outerRing.position.y = SASUKE_ARENA_FLOOR_Y + 0.01;
    this.arenaGroup.add(outerRing);

    const crimsonCircle = new THREE.Mesh(
      regG(new THREE.RingGeometry(4.15, 4.35, 48)),
      crimsonAccentMat,
    );
    crimsonCircle.rotation.x = -Math.PI / 2;
    crimsonCircle.position.y = SASUKE_ARENA_FLOOR_Y + 0.012;
    this.arenaGroup.add(crimsonCircle);

    // Centered Sharingan emblem inlaid on arena stone floor
    this.arenaSealMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.sharinganTex,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    );
    this.arenaSealMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(2.55, 40)),
      this.arenaSealMat,
    );
    this.arenaSealMesh.rotation.x = -Math.PI / 2;
    this.arenaSealMesh.position.y = SASUKE_ARENA_FLOOR_Y + 0.015;
    this.arenaGroup.add(this.arenaSealMesh);

    // 4 Open Corner Pillars with crimson braziers (no walls, no gate!)
    const pillarOffsets: Array<[number, number]> = [
      [-6.8, -6.8],
      [6.8, -6.8],
      [-6.8, 6.8],
      [6.8, 6.8],
    ];
    for (const [ox, oz] of pillarOffsets) {
      const plinth = new THREE.Mesh(
        regG(new THREE.BoxGeometry(1.05, 0.45, 1.05)),
        pillarMat,
      );
      plinth.position.set(ox, 0.225, oz);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const shaft = new THREE.Mesh(
        regG(new THREE.BoxGeometry(0.68, 3.6, 0.68)),
        pillarMat,
      );
      shaft.position.set(ox, 2.25, oz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;

      const cap = new THREE.Mesh(
        regG(new THREE.BoxGeometry(0.95, 0.28, 0.95)),
        rimMat,
      );
      cap.position.set(ox, 4.18, oz);
      cap.castShadow = true;

      const brazierOrb = new THREE.Mesh(
        regG(new THREE.OctahedronGeometry(0.26, 1)),
        crimsonAccentMat,
      );
      brazierOrb.position.set(ox, 4.62, oz);
      this.arenaGroup.add(plinth, shaft, cap, brazierOrb);

      // Register compact collider ONLY on the pillar base so players never walk through pillars
      physics.addCenteredBox(
        SASUKE_ARENA_CENTER.x + ox,
        2.1,
        SASUKE_ARENA_CENTER.z + oz,
        0.95,
        4.2,
        0.95,
        'solid',
        'stone',
        'sasuke-arena-pillar',
      );
    }

    // Floating Sharingan Illusion Seal (appears during entrance & Sharingan Genjutsu)
    this.floatingSharinganMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.sharinganTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.floatingSharinganMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(1.8, 36)),
      this.floatingSharinganMat,
    );
    this.floatingSharinganMesh.position.set(0, 3.6, 0);
    this.floatingSharinganMesh.visible = false;
    this.arenaGroup.add(this.floatingSharinganMesh);

    // Sharingan Genjutsu Ground Telegraph Ring
    this.telegraphMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.sharinganTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.telegraphMesh = new THREE.Mesh(
      regG(new THREE.CircleGeometry(3.4, 36)),
      this.telegraphMat,
    );
    this.telegraphMesh.rotation.x = -Math.PI / 2;
    this.telegraphMesh.position.y = SASUKE_ARENA_FLOOR_Y + 0.04;
    this.telegraphMesh.visible = false;
    this.scene.add(this.telegraphMesh);

    // Chidori Rush Ground Telegraph Line
    this.dashLineMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.dashLineMesh = new THREE.Mesh(
      regG(new THREE.PlaneGeometry(1.4, 8.5)),
      this.dashLineMat,
    );
    this.dashLineMesh.rotation.x = -Math.PI / 2;
    this.dashLineMesh.visible = false;
    this.scene.add(this.dashLineMesh);

    this.fireballGeo = regG(new THREE.SphereGeometry(0.42, 12, 10));
    this.fireballMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: new THREE.Color(0xea580c),
        emissiveIntensity: 2.3,
        roughness: 0.2,
        toneMapped: false,
      }),
    );

    this.scene.add(this.arenaGroup);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.clearFireballs();
    this.telegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.floatingSharinganMesh.visible = false;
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
      this.dashLineMesh.visible = false;
      this.clearFireballs();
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
    return 1.05;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public isPlayerNearArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - SASUKE_ARENA_CENTER.x;
    const dz = playerPos.z - SASUKE_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (SASUKE_ARENA_RADIUS + 4.5) ** 2;
  }

  public isPlayerInsideArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - SASUKE_ARENA_CENTER.x;
    const dz = playerPos.z - SASUKE_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (SASUKE_ARENA_RADIUS + 0.4) ** 2;
  }

  public getHudSnapshot(): BossHudSnapshot {
    const phaseLabelAr =
      this.phase === 3
        ? 'الطور ٣ · غينجوتسو الشارينغان'
        : this.phase === 2
          ? 'الطور ٢ · اندفاع تشيدوري'
          : 'الطور ١ · سيف كوساناغي';

    return {
      bossId: 'sasuke-boss',
      status: this.status,
      nameEn: 'SASUKE UCHIHA',
      nameAr: 'ساسكي أوتشيها',
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr,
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
    callbacks: SasukeBossCallbacks,
  ): number {
    if (this.status === 'defeated' || this.hp <= 0) return 0;

    // If player strikes Sasuke from the edge while dormant, immediately awaken him into battle
    if (this.status === 'dormant') {
      this.beginAwakening(attackerPos, callbacks);
    }

    const applied = Math.max(1, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - applied);
    this.hitFlashTimer = 0.14;
    this.rig.setFlash(1.0);

    // Phase transitions
    const pct = this.hp / this.maxHp;
    if (pct <= 0.3 && this.phase < 3) {
      this.phase = 3;
      this.phaseBannerAr = 'تفعيل الشارينغان القرمزية! (الطور النهائي)';
      this.phaseBannerTimer = 2.8;
      this.sharinganCooldown = 0.25;
      callbacks.onAudioEvent?.('magic');
      callbacks.onSharinganBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)));
    } else if (pct <= 0.65 && this.phase < 2) {
      this.phase = 2;
      this.phaseBannerAr = 'تشيدوري! سرعة البرق القاطع';
      this.phaseBannerTimer = 2.5;
      this.chidoriCooldown = 0.3;
      callbacks.onAudioEvent?.('thunder');
      callbacks.onChidoriBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)));
    }

    if (this.hp <= 0) {
      this.triggerDefeat(callbacks);
    }

    return applied;
  }

  private beginAwakening(
    playerPos: THREE.Vector3,
    callbacks: SasukeBossCallbacks,
  ): void {
    this.status = 'awakening';
    this.awakeningTimer = 1.35;
    this.entranceBannerActive = true;
    this.phaseBannerAr = 'ساسكي أوتشيها — زعيم الساحة الخاصة';
    this.phaseBannerTimer = 2.6;
    this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    this.rig.setWeaponDrawn(true);
    callbacks.onAudioEvent?.('magic');
    callbacks.onSharinganBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.7, 0)));
  }

  private triggerDefeat(callbacks: SasukeBossCallbacks): void {
    this.status = 'defeated';
    this.hp = 0;
    this.defeatedTimer = 0;
    this.telegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.floatingSharinganMesh.visible = false;
    this.rig.setChidoriIntensity(0);
    this.clearFireballs();
    this.bossGroup.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = null;
    callbacks.onDefeated?.(this.pos.clone());
  }

  private clearFireballs(): void {
    for (const fb of this.fireballs) {
      this.scene.remove(fb.mesh);
    }
    this.fireballs.length = 0;
  }

  private resetForRematch(callbacks: SasukeBossCallbacks): void {
    this.status = 'dormant';
    this.phase = 1;
    this.hp = this.maxHp;
    this.pos.set(SASUKE_ARENA_CENTER.x, SASUKE_ARENA_FLOOR_Y, SASUKE_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 0.8;
    this.chidoriCooldown = 4.2;
    this.sharinganCooldown = 6.5;
    this.fireballCooldown = 3.2;
    this.evadeCooldown = 3.0;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.rig.setFlash(0);
    this.rig.setChidoriIntensity(0);
    this.rig.setWeaponDrawn(false);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = 0;
    this.bossGroup.visible = this.arenaGroup.visible || Boolean(this.domainOverride);
    callbacks.onRespawned?.();
  }

  public resetToDormant(): void {
    this.flushPendingGroundDrops();
    this.clearFireballs();
    this.telegraphMesh.visible = false;
    this.dashLineMesh.visible = false;
    this.floatingSharinganMesh.visible = false;
    this.floatingSharinganMat.opacity = 0;
    if (this.rig.sharinganEyeBurst) {
      (this.rig.sharinganEyeBurst.material as THREE.MeshBasicMaterial).opacity = 0;
    }
    this.status = 'dormant';
    this.phase = 1;
    this.hp = this.maxHp;
    this.pos.set(SASUKE_ARENA_CENTER.x, SASUKE_ARENA_FLOOR_Y, SASUKE_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 0.8;
    this.chidoriCooldown = 4.2;
    this.sharinganCooldown = 6.5;
    this.fireballCooldown = 3.2;
    this.evadeCooldown = 3.0;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.rig.setFlash(0);
    this.rig.setChidoriIntensity(0);
    this.rig.setWeaponDrawn(false);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = 0;
    this.bossGroup.visible = this.arenaGroup.visible;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: SasukeBossCallbacks,
  ): void {
    this.animTime += dt;

    // Gentle rotation & pulse on arena floor Sharingan emblem
    this.arenaSealMesh.rotation.z = this.animTime * (this.status === 'fighting' ? 0.55 : 0.14);
    this.arenaSealMat.opacity =
      this.status === 'fighting'
        ? 0.68 + Math.sin(this.animTime * 4) * 0.14
        : 0.42 + Math.sin(this.animTime * 2) * 0.08;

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

    this.updateGroundDrops(dt, playerPos);
    this.updateFireballs(dt, playerPos, playerAlive, callbacks);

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
      // Idle proud Uchiha stance looking out over city
      this.rig.setWeaponDrawn(false);
      this.rig.setChidoriIntensity(0);
      this.rig.hips.position.y = 0.96 + Math.sin(this.animTime * 2.2) * 0.015;
      this.rig.leftShoulder.rotation.set(0.08, 0, 0.12);
      this.rig.rightShoulder.rotation.set(0.08, 0, -0.12);
      this.rig.leftElbow.rotation.set(-0.22, 0, 0);
      this.rig.rightElbow.rotation.set(-0.22, 0, 0);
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
      const p = 1 - Math.max(0, this.awakeningTimer) / 1.35;
      this.floatingSharinganMesh.visible = true;
      this.floatingSharinganMesh.lookAt(playerPos.x, 3.6, playerPos.z);
      this.floatingSharinganMesh.rotation.z = p * Math.PI * 1.5;
      this.floatingSharinganMat.opacity = Math.sin(p * Math.PI) * 0.92;
      if (this.rig.sharinganEyeBurst) {
        (this.rig.sharinganEyeBurst.material as THREE.MeshBasicMaterial).opacity =
          Math.sin(p * Math.PI) * 0.72;
        this.rig.sharinganEyeBurst.rotation.z = p * Math.PI * 2;
      }

      // Dramatic stance crouch -> draw Kusanagi -> Chidori crackle
      this.rig.hips.position.y = 0.96 - Math.sin(p * Math.PI) * 0.14;
      this.rig.rightShoulder.rotation.set(-0.7 + p * 0.9, 0, -0.35);
      this.rig.leftShoulder.rotation.set(-0.55, 0, 0.45);
      this.rig.leftElbow.rotation.set(-0.8, 0, 0);
      this.rig.setChidoriIntensity(p > 0.35 ? Math.sin(((p - 0.35) / 0.65) * Math.PI) * 1.15 : 0, this.animTime);

      this.bossGroup.rotation.y = this.yaw;
      this.bossGroup.position.copy(this.pos);

      if (this.awakeningTimer <= 0) {
        this.status = 'fighting';
        this.floatingSharinganMesh.visible = false;
        this.floatingSharinganMat.opacity = 0;
        if (this.rig.sharinganEyeBurst) {
          (this.rig.sharinganEyeBurst.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        this.rig.setChidoriIntensity(0);
        this.state = 'chase';
      }
      return;
    }

    // If player leaves far outside open arena (> 16m), return Sasuke cleanly to center & await rematch
    if (!this.domainOverride) {
      const pDx = playerPos.x - SASUKE_ARENA_CENTER.x;
      const pDz = playerPos.z - SASUKE_ARENA_CENTER.z;
      if (pDx * pDx + pDz * pDz > 17.5 * 17.5 || !playerAlive) {
        this.telegraphMesh.visible = false;
        this.dashLineMesh.visible = false;
        this.floatingSharinganMesh.visible = false;
        this.resetForRematch(callbacks);
        return;
      }
    }

    // Choose nearest valid combat target (player or summoned shadow inside arena)
    this.targetSpot.copy(playerPos);
    if (shadowTargetPos) {
      const distP = this.pos.distanceToSquared(playerPos);
      const distS = this.pos.distanceToSquared(shadowTargetPos);
      if (distS < distP * 0.72) {
        this.targetSpot.copy(shadowTargetPos);
      }
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.chidoriCooldown = Math.max(0, this.chidoriCooldown - dt);
    this.sharinganCooldown = Math.max(0, this.sharinganCooldown - dt);
    this.fireballCooldown = Math.max(0, this.fireballCooldown - dt);
    this.evadeCooldown = Math.max(0, this.evadeCooldown - dt);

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
    callbacks: SasukeBossCallbacks,
  ): void {
    const faceSmooth = (rate = 10) => {
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * rate);
    };

    if (this.state === 'combo_windup') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 0.24;
      this.rig.rightShoulder.rotation.set(-1.3 * p, 0, -0.55);
      this.rig.rightElbow.rotation.set(-0.5, 0, 0);
      this.rig.torso.rotation.y = -0.45 * p;
      if (this.stateTimer <= 0) {
        this.state = 'combo_slash';
        this.stateTimer = 0.28;
        this.comboHitApplied = false;
        callbacks.onAudioEvent?.('sword');
      }
      return;
    }

    if (this.state === 'combo_slash') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.28;
      // Forward step + brisk katana slash
      if (dist > 1.5) {
        this.pos.x += Math.sin(this.yaw) * 6.5 * dt;
        this.pos.z += Math.cos(this.yaw) * 6.5 * dt;
      }
      const dir = this.comboStep % 2 === 0 ? 1 : -1;
      this.rig.torso.rotation.y = dir * (-0.45 + p * 1.1);
      this.rig.rightShoulder.rotation.set(-1.2 + p * 2.1, dir * 0.45, -0.35);
      this.rig.rightElbow.rotation.set(-0.25, 0, 0);

      if (!this.comboHitApplied && p >= 0.38) {
        this.comboHitApplied = true;
        if (playerAlive && this.pos.distanceTo(playerPos) <= 3.15) {
          callbacks.onPlayerDamaged(this.phase >= 2 ? 210 : 165, 'سيف كوساناغي');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.comboStep += 1;
        if (this.comboStep < (this.phase >= 2 ? 3 : 2) && dist <= 3.6) {
          this.state = 'combo_windup';
          this.stateTimer = 0.18;
        } else {
          this.state = this.evadeCooldown <= 0 ? 'evade' : 'chase';
          if (this.state === 'evade') {
            this.stateTimer = 0.34;
            this.evadeCooldown = 3.5;
            this.evadeDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
            this.rig.hips.position.y = 0.96;
          }
          this.attackCooldown = this.phase >= 3 ? 0.65 : 0.95;
          this.rig.torso.rotation.y = 0;
        }
      }
      return;
    }

    if (this.state === 'chidori_charge') {
      this.stateTimer -= dt;
      faceSmooth(16);
      const p = 1 - Math.max(0, this.stateTimer) / 0.85;
      this.rig.setChidoriIntensity(0.55 + p * 0.9, this.animTime);
      this.rig.hips.position.y = 0.84;
      this.rig.torso.rotation.x = 0.25;
      this.rig.leftShoulder.rotation.set(0.45, 0, 0.55);
      this.rig.leftElbow.rotation.set(-0.65, 0, 0);
      this.rig.rightShoulder.rotation.set(-0.5, 0, -0.45);

      const floorY = this.domainOverride ? this.domainOverride.floorY : SASUKE_ARENA_FLOOR_Y;
      this.dashLineMesh.visible = true;
      this.dashLineMat.opacity = 0.35 + Math.sin(this.animTime * 24) * 0.22;
      this.dashLineMesh.position.set(
        this.pos.x + Math.sin(this.yaw) * 4.3,
        floorY + 0.04,
        this.pos.z + Math.cos(this.yaw) * 4.3,
      );
      this.dashLineMesh.rotation.y = this.yaw;

      if (this.stateTimer <= 0) {
        this.dashLineMesh.visible = false;
        this.state = 'chidori_dash';
        this.stateTimer = 0.36;
        this.chidoriHitApplied = false;
        this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        callbacks.onAudioEvent?.('thunder');
        callbacks.onChidoriBurst?.(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
      }
      return;
    }

    if (this.state === 'chidori_dash') {
      this.stateTimer -= dt;
      this.rig.setChidoriIntensity(1.35, this.animTime);
      this.pos.x += this.dashDir.x * 23 * dt;
      this.pos.z += this.dashDir.z * 23 * dt;
      this.rig.leftShoulder.rotation.set(-1.45, 0, 0.08);
      this.rig.leftElbow.rotation.set(-0.08, 0, 0);
      this.rig.torso.rotation.x = 0.38;

      if (!this.chidoriHitApplied && playerAlive && this.pos.distanceTo(playerPos) <= 2.65) {
        this.chidoriHitApplied = true;
        callbacks.onPlayerDamaged(340, 'تشيدوري القاطع');
        callbacks.onChidoriBurst?.(playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)));
      }

      if (this.stateTimer <= 0) {
        this.rig.setChidoriIntensity(0);
        this.rig.torso.rotation.x = 0;
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
        this.chidoriCooldown = this.phase >= 3 ? 4.4 : 6.0;
        this.attackCooldown = 0.7;
      }
      return;
    }

    if (this.state === 'sharingan_cast') {
      this.stateTimer -= dt;
      faceSmooth(8);
      const p = 1 - Math.max(0, this.stateTimer) / 1.05;
      this.rig.hips.position.y = 0.98;
      this.rig.leftShoulder.rotation.set(-1.05, 0, 0.2);
      this.rig.rightShoulder.rotation.set(-1.05, 0, -0.2);

      // Show vivid Sharingan eye burst & ground Sharingan illusion seal under player
      if (this.rig.sharinganEyeBurst) {
        (this.rig.sharinganEyeBurst.material as THREE.MeshBasicMaterial).opacity =
          Math.sin(p * Math.PI) * 0.95;
        this.rig.sharinganEyeBurst.rotation.z = p * Math.PI * 2.5;
      }
      this.floatingSharinganMesh.visible = true;
      this.floatingSharinganMesh.position.set(this.pos.x, this.pos.y + 3.4, this.pos.z);
      this.floatingSharinganMesh.lookAt(playerPos.x, playerPos.y + 2.8, playerPos.z);
      this.floatingSharinganMesh.rotation.z = p * Math.PI * 3;
      this.floatingSharinganMat.opacity = Math.sin(p * Math.PI) * 0.95;

      this.telegraphMesh.visible = true;
      this.telegraphMesh.rotation.z = p * Math.PI * 3;
      this.telegraphMat.opacity = 0.25 + p * 0.65;
      const scale = 0.65 + p * 0.45;
      this.telegraphMesh.scale.setScalar(scale);

      if (!this.sharinganHitApplied && p >= 0.85) {
        this.sharinganHitApplied = true;
        const dRing = Math.hypot(
          playerPos.x - this.telegraphMesh.position.x,
          playerPos.z - this.telegraphMesh.position.z,
        );
        callbacks.onSharinganBurst?.(this.telegraphMesh.position.clone().add(new THREE.Vector3(0, 1.0, 0)));
        if (playerAlive && dRing <= 3.6) {
          callbacks.onPlayerDamaged(390, 'غينجوتسو الشارينغان');
        }
      }

      if (this.stateTimer <= 0) {
        this.telegraphMesh.visible = false;
        this.floatingSharinganMesh.visible = false;
        if (this.rig.sharinganEyeBurst) {
          (this.rig.sharinganEyeBurst.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        this.state = 'chase';
        this.sharinganCooldown = this.phase >= 3 ? 6.2 : 8.5;
        this.attackCooldown = 0.75;
      }
      return;
    }

    if (this.state === 'fireball_cast') {
      this.stateTimer -= dt;
      faceSmooth(14);
      const p = 1 - Math.max(0, this.stateTimer) / 0.48;
      this.rig.leftShoulder.rotation.set(-1.35 * p, 0, 0.1);
      this.rig.rightShoulder.rotation.set(-0.9 * p, 0, -0.2);
      if (this.stateTimer <= 0) {
        this.spawnFireball(playerPos, callbacks);
        this.state = 'chase';
        this.fireballCooldown = this.phase >= 3 ? 3.2 : 4.6;
        this.attackCooldown = 0.6;
      }
      return;
    }

    if (this.state === 'evade') {
      this.stateTimer -= dt;
      faceSmooth(10);
      this.pos.x += this.evadeDir.x * 11 * dt;
      this.pos.z += this.evadeDir.z * 11 * dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.34;
      this.rig.hips.position.y = 0.96 + Math.sin(p * Math.PI) * 0.48;
      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 0.96;
        this.state = 'chase';
      }
      return;
    }

    // Default 'chase' / tactical ninja approach + strafe
    faceSmooth(12);
    const speed = this.phase >= 3 ? 7.6 : this.phase === 2 ? 6.9 : 6.1;
    if (dist > 2.45) {
      const strafe = Math.sin(this.animTime * 3.1) * 0.28;
      const fx = Math.sin(this.yaw);
      const fz = Math.cos(this.yaw);
      const rx = fz;
      const rz = -fx;
      this.pos.x += (fx + rx * strafe) * speed * dt;
      this.pos.z += (fz + rz * strafe) * speed * dt;
    }

    // Ninja sprint pose (subtle forward lean + sword back)
    const stride = this.animTime * 11;
    const legSwing = dist > 2.45 ? Math.sin(stride) * 0.62 : Math.sin(this.animTime * 3) * 0.08;
    this.rig.hips.position.y = 0.96 + Math.abs(Math.sin(stride)) * (dist > 2.45 ? 0.06 : 0.01);
    this.rig.torso.rotation.x = dist > 2.45 ? 0.24 : 0.06;
    this.rig.torso.rotation.y = 0;
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.7);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.7);
    this.rig.rightShoulder.rotation.set(0.32, 0, -0.28);
    this.rig.rightElbow.rotation.set(-0.32, 0, 0);
    this.rig.leftShoulder.rotation.set(-0.22 - legSwing * 0.35, 0, 0.24);
    this.rig.leftElbow.rotation.set(-0.45, 0, 0);
    this.rig.ropeTailL.rotation.x = 0.1 + Math.sin(stride) * 0.14;
    this.rig.ropeTailR.rotation.x = 0.1 - Math.sin(stride) * 0.14;

    // Choose next combat ability
    if (this.sharinganCooldown <= 0 && (this.phase >= 2 || dist > 3.5)) {
      const floorY = this.domainOverride ? this.domainOverride.floorY : SASUKE_ARENA_FLOOR_Y;
      this.state = 'sharingan_cast';
      this.stateTimer = 1.05;
      this.sharinganHitApplied = false;
      this.telegraphMesh.position.set(playerPos.x, floorY + 0.04, playerPos.z);
      this.warningAr = 'تحذير: شارينغان ساسكي — ابتعد عن الدائرة القرمزية!';
      this.warningTimer = 1.2;
      callbacks.onAudioEvent?.('magic');
      return;
    }

    if (this.chidoriCooldown <= 0 && dist >= 3.2 && dist <= 9.5) {
      this.state = 'chidori_charge';
      this.stateTimer = 0.85;
      this.warningAr = 'تحذير: ساسكي يشحن تشيدوري!';
      this.warningTimer = 1.1;
      callbacks.onAudioEvent?.('thunder');
      return;
    }

    if (this.fireballCooldown <= 0 && dist >= 4.2) {
      this.state = 'fireball_cast';
      this.stateTimer = 0.48;
      callbacks.onAudioEvent?.('magic');
      return;
    }

    if (this.attackCooldown <= 0 && dist <= 2.95) {
      this.state = 'combo_windup';
      this.stateTimer = 0.22;
      this.comboStep = 0;
    }
  }

  private spawnFireball(playerPos: THREE.Vector3, callbacks: SasukeBossCallbacks): void {
    const mesh = new THREE.Mesh(this.fireballGeo, this.fireballMat);
    const spawnPos = new THREE.Vector3(
      this.pos.x + Math.sin(this.yaw) * 0.85,
      this.pos.y + 1.35,
      this.pos.z + Math.cos(this.yaw) * 0.85,
    );
    mesh.position.copy(spawnPos);
    const dir = new THREE.Vector3().subVectors(
      new THREE.Vector3(playerPos.x, playerPos.y + 1.15, playerPos.z),
      spawnPos,
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();
    this.scene.add(mesh);
    this.fireballs.push({
      mesh,
      pos: spawnPos,
      vel: dir.multiplyScalar(15.5),
      life: 1.6,
      damage: 200,
    });
    callbacks.onAudioEvent?.('magic');
  }

  private updateFireballs(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: SasukeBossCallbacks,
  ): void {
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.life -= dt;
      fb.pos.addScaledVector(fb.vel, dt);
      fb.mesh.position.copy(fb.pos);
      fb.mesh.rotation.y += dt * 12;

      const hitPlayer =
        playerAlive &&
        fb.pos.distanceToSquared(new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z)) <=
          1.1 * 1.1;

      if (hitPlayer) {
        callbacks.onPlayerDamaged(fb.damage, 'كرة النار العظيمة');
        callbacks.onAudioEvent?.('impact');
      }

      if (hitPlayer || fb.life <= 0) {
        this.scene.remove(fb.mesh);
        this.fireballs.splice(i, 1);
      }
    }
  }

  private clampToArena(): void {
    const cx = this.domainOverride ? this.domainOverride.center.x : SASUKE_ARENA_CENTER.x;
    const cz = this.domainOverride ? this.domainOverride.center.z : SASUKE_ARENA_CENTER.z;
    const floorY = this.domainOverride ? this.domainOverride.floorY : SASUKE_ARENA_FLOOR_Y;
    const maxR = (this.domainOverride ? this.domainOverride.radius : SASUKE_ARENA_RADIUS) - 0.85;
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

  public spawnGroundDrops(
    items: GameItem[],
    origin: THREE.Vector3,
    onAutoCollect: (items: GameItem[]) => void,
  ): void {
    if (items.length === 0) return;

    const batchGroup = new THREE.Group();
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const entries: Array<{ holder: THREE.Group; ring: THREE.Mesh; basePos: THREE.Vector3 }> = [];

    const ringGeo = new THREE.RingGeometry(0.36, 0.56, 28);
    geos.push(ringGeo);

    const spread = items.length > 1 ? 1.15 : 0;
    items.forEach((item, idx) => {
      const offsetX =
        items.length === 1
          ? 0
          : Math.cos((idx / items.length) * Math.PI * 2) * spread;
      const offsetZ =
        items.length === 1
          ? 0
          : Math.sin((idx / items.length) * Math.PI * 2) * spread;
      const basePos = new THREE.Vector3(
        origin.x + offsetX,
        origin.y + 0.04,
        origin.z + offsetZ,
      );

      const isDevSword = item.id === SASUKE_DEVELOPED_SWORD_ID;
      const isSword = item.id === SASUKE_SWORD_ID || isDevSword;
      const accentHex = isDevSword ? 0xc084fc : isSword ? 0x38bdf8 : 0xef4444;

      const ringMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mats.push(ringMat);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(basePos);
      batchGroup.add(ring);

      const holder = new THREE.Group();
      holder.position.set(basePos.x, basePos.y + 0.58, basePos.z);

      if (isSword) {
        const equipMats = createEquipmentMaterials(4);
        const swordGroup = createSwordModelById(item.id, equipMats, geos);
        swordGroup.scale.setScalar(0.95);
        swordGroup.rotation.set(0.35, 0, Math.PI * 0.22);
        holder.add(swordGroup);
        const prevDispose = batchGroup.userData.onDispose as (() => void) | undefined;
        batchGroup.userData.onDispose = () => {
          prevDispose?.();
          equipMats.dispose();
        };
      } else {
        const orbGeo = new THREE.OctahedronGeometry(0.24, 1);
        const orbMat = new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          emissive: new THREE.Color(0xef4444),
          emissiveIntensity: 2.0,
          roughness: 0.2,
          metalness: 0.35,
          toneMapped: false,
        });
        geos.push(orbGeo);
        mats.push(orbMat);
        const orb = new THREE.Mesh(orbGeo, orbMat);
        holder.add(orb);
      }

      batchGroup.add(holder);
      entries.push({ holder, ring, basePos });
    });

    this.scene.add(batchGroup);
    this.pendingGroundDrops.push({
      group: batchGroup,
      entries,
      items: items.map((it) => ({ ...it })),
      age: 0,
      collected: false,
      onAutoCollect,
      geos,
      mats,
    });
  }

  public flushPendingGroundDrops(): void {
    for (let i = this.pendingGroundDrops.length - 1; i >= 0; i--) {
      const batch = this.pendingGroundDrops[i];
      if (!batch.collected) {
        batch.collected = true;
        batch.onAutoCollect(batch.items);
      }
      this.disposeGroundDropBatch(batch);
      this.pendingGroundDrops.splice(i, 1);
    }
  }

  private disposeGroundDropBatch(batch: {
    group: THREE.Group;
    geos: THREE.BufferGeometry[];
    mats: THREE.Material[];
  }): void {
    this.scene.remove(batch.group);
    batch.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry && !batch.geos.includes(mesh.geometry)) {
        mesh.geometry.dispose();
      }
      const rawMat = mesh.material;
      if (Array.isArray(rawMat)) {
        for (const m of rawMat) {
          if (!batch.mats.includes(m)) m.dispose();
        }
      } else if (rawMat && !batch.mats.includes(rawMat)) {
        rawMat.dispose();
      }
    });
    for (const g of batch.geos) g.dispose();
    for (const m of batch.mats) m.dispose();
    if (typeof batch.group.userData?.onDispose === 'function') {
      batch.group.userData.onDispose();
    }
  }

  private updateGroundDrops(dt: number, playerPos: THREE.Vector3): void {
    for (let i = this.pendingGroundDrops.length - 1; i >= 0; i--) {
      const batch = this.pendingGroundDrops[i];
      batch.age += dt;
      if (batch.age < 1.0) {
        const hover = Math.sin(batch.age * 5.2) * 0.12;
        for (const entry of batch.entries) {
          entry.holder.position.y = entry.basePos.y + 0.58 + hover;
          entry.holder.rotation.y += dt * 3.1;
          entry.ring.rotation.z += dt * 2.2;
        }
      } else if (batch.age < 1.45) {
        const t = Math.min(1, (batch.age - 1.0) / 0.45);
        const ease = t * t;
        for (const entry of batch.entries) {
          entry.holder.position.set(
            THREE.MathUtils.lerp(entry.basePos.x, playerPos.x, ease),
            THREE.MathUtils.lerp(entry.basePos.y + 0.58, playerPos.y + 1.05, ease) +
              Math.sin(t * Math.PI) * 0.55,
            THREE.MathUtils.lerp(entry.basePos.z, playerPos.z, ease),
          );
          entry.holder.rotation.y += dt * 7.5;
          entry.holder.scale.setScalar(Math.max(0.15, 1 - t * 0.65));
          entry.ring.scale.setScalar(Math.max(0.05, 1 - t));
        }
      } else {
        if (!batch.collected) {
          batch.collected = true;
          batch.onAutoCollect(batch.items);
        }
        this.disposeGroundDropBatch(batch);
        this.pendingGroundDrops.splice(i, 1);
      }
    }
  }

  public dispose(): void {
    this.flushPendingGroundDrops();
    this.clearFireballs();
    this.scene.remove(this.arenaGroup);
    this.scene.remove(this.bossGroup);
    this.scene.remove(this.telegraphMesh);
    this.scene.remove(this.dashLineMesh);
    this.rig.dispose();
    this.sharinganTex.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
