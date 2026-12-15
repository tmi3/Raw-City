import * as THREE from 'three';
import {
  MilitaryBuildingId,
  TojiInvasionHudSnapshot,
  TojiInvasionSaveState,
} from '../types/game';
import { CombatVfxSystem } from './combatVfx';
import { CollisionWorld } from './physics';
import { createTojiRig, TojiRig } from './tojiModel';
import { GojoDomainOverride } from './gojoVoidArena';

export const TOJI_INVASION_MAX_HP = 75_000_000;
export const TOJI_TRIGGER_LEVEL = 20;
export const TOJI_COMBAT_RADIUS = 1.15;

export type TojiTargetKind =
  | 'player'
  | 'soldier'
  | 'shadow'
  | 'base_wall'
  | 'base_building'
  | 'city_house';

export type TojiSpecialPhase = 'none' | 'windup' | 'flash_slashes' | 'finisher';

interface BuildingAnchor {
  id: MilitaryBuildingId;
  nameAr: string;
  kind: 'base_wall' | 'base_building' | 'city_house';
  x: number;
  z: number;
}

const INVASION_TARGETS: readonly BuildingAnchor[] = [
  { id: 'base-perimeter-walls', nameAr: 'أسوار القاعدة والبوابة المدرعة', kind: 'base_wall', x: 18, z: 92 },
  { id: 'base-watchtowers', nameAr: 'أبراج المراقبة الأربعة', kind: 'base_building', x: 42, z: 74 },
  { id: 'base-armory-silos', nameAr: 'مستودع الذخيرة ومنصات الصواريخ', kind: 'base_building', x: 33, z: 105 },
  { id: 'base-hq-barracks', nameAr: 'مجمع القيادة والثكنات', kind: 'base_building', x: 55, z: 88 },
  { id: 'city-al-yasmin', nameAr: 'حي باب السلام وساحة الياسمين', kind: 'city_house', x: 0, z: 10 },
  { id: 'city-souq-harir', nameAr: 'سوق الحرير التجاري', kind: 'city_house', x: -38, z: 14 },
  { id: 'city-jalaa', nameAr: 'أبراج جادة الجلاء الحديثة', kind: 'city_house', x: 25, z: -46 },
  { id: 'city-citadel', nameAr: 'مرتفعات قلعة حلب', kind: 'city_house', x: -62, z: -50 },
];

export interface TojiCombatSoldierTarget {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface TojiCombatShadowTarget {
  id: string;
  x: number;
  y: number;
  z: number;
  isBasePost?: boolean;
}

export interface TojiBuildingStatus {
  id: MilitaryBuildingId;
  hp: number;
  maxHp: number;
  collapsed: boolean;
}

export interface TojiInvasionUpdateContext {
  dt: number;
  elapsed: number;
  inSurfaceCity: boolean;
  playerPos: THREE.Vector3;
  playerAlive: boolean;
  physics: CollisionWorld;
  combatVfx: CombatVfxSystem;
  soldiers: TojiCombatSoldierTarget[];
  shadows: TojiCombatShadowTarget[];
  buildings: TojiBuildingStatus[];
  onDamagePlayer: (amount: number, knockPos: THREE.Vector3) => void;
  onDamageSoldier: (soldierId: string, amount: number) => void;
  onDamageShadow: (shadowId: string, amount: number, isBasePost?: boolean) => void;
  onDamageBuilding: (
    buildingId: MilitaryBuildingId,
    amount: number,
    worldPos: THREE.Vector3,
    isWallBreach: boolean,
  ) => void;
  onSpecialCue: (phase: 'windup' | 'slash' | 'finisher', pos: THREE.Vector3) => void;
  onWallBreached: (pos: THREE.Vector3) => void;
  onEscalated: (tier: number) => void;
  onDefeated: () => void;
}

const _tmpVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _debrisDirVec = new THREE.Vector3();

export class TojiInvasionSystem {
  public readonly root = new THREE.Group();
  private readonly rig: TojiRig;

  public triggered = false;
  public active = false;
  public defeated = false;
  public rewardClaimed = false;
  public hp = TOJI_INVASION_MAX_HP;
  public readonly maxHp = TOJI_INVASION_MAX_HP;
  public elapsedSec = 0;
  public wallBreached = false;
  public readonly position = new THREE.Vector3(10.5, 0.05, 92);
  public yaw = Math.PI * 0.5;

  private lastEscalationTier = 1;
  private attackCooldown = 0.65;
  private swingTimer = 0;
  private comboStep = 0;
  private hitFlashTimer = 0;
  private walkPhase = 0;

  // Smart dash & evade state
  private dashTimer = 0;
  private dashCooldown = 0.8;
  private dashVelX = 0;
  private dashVelZ = 0;
  private aggroPlayerTimer = 0;

  // Video-referenced special attack state machine
  private specialPhase: TojiSpecialPhase = 'none';
  private specialTimer = 0;
  private specialCooldown = 7.5;
  private specialSlashCount = 0;
  private specialFinisherFired = false;
  private readonly specialAnchor = new THREE.Vector3();

  // Persistent escalating destruction siege timer
  private siegeDamageTimer = 3.2;
  private alarmRefreshTimer = 0;
  private currentTargetKind: TojiTargetKind = 'base_wall';
  private currentTargetBuildingId: MilitaryBuildingId | null = 'base-perimeter-walls';
  private currentTargetLabelAr = 'اختراق أسوار القاعدة العسكرية';
  private damageLogTick = 0;
  private domainOverride: GojoDomainOverride | null = null;

  constructor(parentScene?: THREE.Scene) {
    this.root.name = 'TojiInvasionRoot';
    this.rig = createTojiRig({ variant: 'boss' });
    this.rig.root.scale.setScalar(1.22);
    this.rig.root.visible = false;
    this.root.add(this.rig.root);
    if (parentScene) {
      parentScene.add(this.root);
    }
  }

  public getEscalationLevel(): number {
    return Math.min(6, 1 + Math.floor(Math.max(0, this.elapsedSec) / 35));
  }

  public isFightable(): boolean {
    return this.active && !this.defeated && this.hp > 0;
  }

  public getCombatRadius(): number {
    return TOJI_COMBAT_RADIUS;
  }

  public getCombatPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.position);
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.dashTimer = 0;
    this.specialPhase = 'none';
    this.rig.setGunVisible(false);
    if (override) {
      this.rig.root.visible = this.isFightable();
    }
  }

  public getBossRootObject(): THREE.Object3D {
    return this.rig.root;
  }

  private clampPositionToBounds(): void {
    if (this.domainOverride) {
      const { center, floorY, radius } = this.domainOverride;
      const maxR = Math.max(4, radius - 1.2);
      const dx = this.position.x - center.x;
      const dz = this.position.z - center.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxR * maxR) {
        const d = Math.sqrt(dSq);
        this.position.x = center.x + (dx / d) * maxR;
        this.position.z = center.z + (dz / d) * maxR;
      }
      this.position.y = floorY;
    } else {
      this.position.x = THREE.MathUtils.clamp(this.position.x, -92, 92);
      this.position.z = THREE.MathUtils.clamp(this.position.z, -92, 128);
    }
  }

  public exportState(): TojiInvasionSaveState {
    return {
      triggered: this.triggered,
      active: this.active,
      defeated: this.defeated,
      rewardClaimed: this.rewardClaimed,
      savedHp: Math.max(0, Math.round(this.hp)),
      maxHp: TOJI_INVASION_MAX_HP,
      elapsedSec: Number(this.elapsedSec.toFixed(2)),
      escalationLevel: this.getEscalationLevel(),
      wallBreached: this.wallBreached,
      pos: {
        x: Number(this.position.x.toFixed(2)),
        y: Number(this.position.y.toFixed(2)),
        z: Number(this.position.z.toFixed(2)),
      },
    };
  }

  public loadState(
    save: TojiInvasionSaveState | undefined | null,
    physics?: CollisionWorld,
  ): void {
    const s = save;
    this.triggered = Boolean(s?.triggered);
    this.defeated = Boolean(s?.defeated);
    this.rewardClaimed = Boolean(s?.rewardClaimed);
    this.active = Boolean(s?.active) && !this.defeated;
    this.elapsedSec = Math.max(0, Number.isFinite(s?.elapsedSec) ? Number(s?.elapsedSec) : 0);
    this.wallBreached = Boolean(s?.wallBreached);
    this.lastEscalationTier = this.getEscalationLevel();

    if (this.defeated) {
      this.hp = 0;
      this.active = false;
      this.rig.root.visible = false;
      this.specialPhase = 'none';
      return;
    }

    const rawHp = typeof s?.savedHp === 'number' && Number.isFinite(s.savedHp)
      ? Math.round(s.savedHp)
      : TOJI_INVASION_MAX_HP;
    this.hp = this.active
      ? Math.max(1, Math.min(TOJI_INVASION_MAX_HP, rawHp))
      : TOJI_INVASION_MAX_HP;

    const sx = typeof s?.pos?.x === 'number' && Number.isFinite(s.pos.x) ? s.pos.x : 18;
    const sz = typeof s?.pos?.z === 'number' && Number.isFinite(s.pos.z) ? s.pos.z : 124;
    const gy = physics ? physics.getGroundAt(sx, sz, 2.5).height : 0.12;
    this.position.set(sx, gy, sz);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.rig.root.visible = this.active;
    this.rig.setGunVisible(false);
    this.specialPhase = 'none';
    this.specialTimer = 0;
    this.dashTimer = 0;
    this.attackCooldown = 0.7;
  }

  /**
   * Automatically starts TOJI INVASION once when player reaches Level 20.
   * Never repeats once defeated or already triggered.
   */
  public tryAutoTriggerAtLevel(
    playerLevel: number,
    inSurfaceCity: boolean,
    physics?: CollisionWorld,
  ): boolean {
    if (!inSurfaceCity) return false;
    if (this.triggered || this.defeated || this.active) return false;
    if (playerLevel < TOJI_TRIGGER_LEVEL) return false;

    this.triggered = true;
    this.active = true;
    this.defeated = false;
    this.rewardClaimed = false;
    this.hp = TOJI_INVASION_MAX_HP;
    this.elapsedSec = 0;
    this.lastEscalationTier = 1;
    this.wallBreached = false;
    this.attackCooldown = 0.75;
    this.specialCooldown = 5.5;
    this.specialPhase = 'none';
    this.siegeDamageTimer = 2.8;
    this.currentTargetKind = 'base_wall';
    this.currentTargetBuildingId = 'base-perimeter-walls';
    this.currentTargetLabelAr = 'اختراق أسوار القاعدة العسكرية';

    // Spawn just outside the Military Base gate facing KIRO City & Military Base walls
    const spawnX = 10.5;
    const spawnZ = 92;
    const gy = physics ? physics.getGroundAt(spawnX, spawnZ, 2.5).height : 0.05;
    this.position.set(spawnX, gy, spawnZ);
    this.yaw = Math.PI * 0.5;
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.rig.root.visible = true;
    this.rig.setGunVisible(false);
    this.rig.setOverdrive(1.1);
    return true;
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    combatVfx: CombatVfxSystem,
    onDefeated?: () => void,
  ): { hitApplied: boolean; finalDamage: number; defeatedNow: boolean } {
    if (!this.isFightable()) {
      return { hitApplied: false, finalDamage: 0, defeatedNow: false };
    }

    const dmg = Math.max(1, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlashTimer = 0.12;
    this.aggroPlayerTimer = 5.0;
    combatVfx.spawnHitSparks(this.position, dmg >= 200_000 ? 'special' : 'combo', 0xe11d48);

    // Smart counter-evade sidestep when taking heavy player burst
    if (
      this.specialPhase === 'none' &&
      this.dashCooldown <= 0 &&
      dmg >= 150_000
    ) {
      const dx = this.position.x - attackerPos.x;
      const dz = this.position.z - attackerPos.z;
      const len = Math.max(0.1, Math.hypot(dx, dz));
      const side = Math.random() < 0.5 ? 1 : -1;
      const perpX = (-dz / len) * side;
      const perpZ = (dx / len) * side;
      this.dashVelX = perpX * 26 + (dx / len) * 10;
      this.dashVelZ = perpZ * 26 + (dz / len) * 10;
      this.dashTimer = 0.16;
      this.dashCooldown = 2.1;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.active = false;
      this.defeated = true;
      this.specialPhase = 'none';
      this.dashTimer = 0;
      this.rig.setGunVisible(false);
      this.rig.root.visible = false;
      combatVfx.spawnBossDefeatPulse(this.position, true);
      combatVfx.spawnBossShockwave(this.position, 0xe11d48, 12);
      onDefeated?.();
      return { hitApplied: true, finalDamage: dmg, defeatedNow: true };
    }

    return { hitApplied: true, finalDamage: dmg, defeatedNow: false };
  }

  public update(ctx: TojiInvasionUpdateContext): { refreshAlarmReason?: string } {
    if (!this.isFightable()) {
      this.rig.root.visible = false;
      return {};
    }

    if (!ctx.inSurfaceCity && !this.domainOverride) {
      this.rig.root.visible = false;
      return {};
    }

    this.rig.root.visible = true;
    const dt = Math.min(0.05, Math.max(0, ctx.dt));
    this.elapsedSec += dt;

    // Escalation tier check (1 -> 6 every 35s)
    const tier = this.getEscalationLevel();
    if (tier > this.lastEscalationTier) {
      this.lastEscalationTier = tier;
      ctx.onEscalated(tier);
      ctx.combatVfx.spawnBossShockwave(this.position, 0xe11d48, 7.5 + tier);
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.rig.setHitFlash(this.hitFlashTimer / 0.12);
    } else {
      this.rig.setHitFlash(0);
    }

    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.aggroPlayerTimer > 0) this.aggroPlayerTimer = Math.max(0, this.aggroPlayerTimer - dt);
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.damageLogTick += dt;

    let refreshAlarmReason: string | undefined;
    if (!this.domainOverride) {
      this.alarmRefreshTimer -= dt;
      if (this.alarmRefreshTimer <= 0) {
        this.alarmRefreshTimer = 10.0;
        refreshAlarmReason = `غزو TOJI (المستوى ${tier}) — اختراق الأسوار ومهاجمة المدينة والقاعدة!`;
      }

      // Continuous escalating structural devastation across city houses & military base walls
      const siegeInterval = Math.max(2.1, 4.6 - (tier - 1) * 0.45);
      this.siegeDamageTimer -= dt;
      if (this.siegeDamageTimer <= 0) {
        this.siegeDamageTimer = siegeInterval;
        this.applyEscalationSiegePulse(ctx, tier);
      }
    }

    // Handle Special Video-Referenced Attack State Machine
    if (this.specialPhase !== 'none') {
      this.updateSpecialAttack(ctx, dt, tier);
      this.rig.root.position.copy(this.position);
      this.rig.root.rotation.y = this.yaw;
      return { refreshAlarmReason };
    }

    // Handle smart dash burst
    let moveSpeed = 0;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const nx = this.position.x + this.dashVelX * dt;
      const nz = this.position.z + this.dashVelZ * dt;
      if (this.domainOverride || !ctx.physics.isRiverWater(nx, nz, this.position.y)) {
        this.position.x = nx;
        this.position.z = nz;
      }
      moveSpeed = Math.hypot(this.dashVelX, this.dashVelZ);
      this.position.y = this.domainOverride
        ? this.domainOverride.floorY
        : ctx.physics.getGroundAt(this.position.x, this.position.z, 3.0).height;
      this.clampPositionToBounds();
      this.animateLocomotion(dt, ctx.elapsed, moveSpeed);
      this.rig.root.position.copy(this.position);
      this.rig.root.rotation.y = this.yaw;
      return { refreshAlarmReason };
    }

    // Choose Smart Target
    const target = this.selectNextTarget(ctx);
    this.currentTargetKind = target.kind;
    this.currentTargetBuildingId = target.buildingId ?? null;
    this.currentTargetLabelAr = target.labelAr;

    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const dist = Math.hypot(dx, dz);

    const desiredYaw = Math.atan2(dx, dz);
    let yDiff = desiredYaw - this.yaw;
    while (yDiff > Math.PI) yDiff -= Math.PI * 2;
    while (yDiff < -Math.PI) yDiff += Math.PI * 2;
    this.yaw += yDiff * (1 - Math.exp(-16 * dt));

    // Trigger Special Unique Video-Referenced Attack when close to combatants or structures
    const specialTriggerRange = target.kind === 'base_wall' || target.kind === 'base_building' || target.kind === 'city_house' ? 7.5 : 8.5;
    if (this.specialCooldown <= 0 && dist <= specialTriggerRange) {
      this.startSpecialAttack(target.x, target.z, ctx, tier);
      this.rig.root.position.copy(this.position);
      this.rig.root.rotation.y = this.yaw;
      return { refreshAlarmReason };
    }

    const attackReach =
      target.kind === 'base_wall' || target.kind === 'base_building' || target.kind === 'city_house'
        ? 4.6
        : 2.85;

    // Flash-step close-in dash across the city or behind target
    if (dist > 7.5 && dist < 38 && this.dashCooldown <= 0) {
      const len = Math.max(0.1, dist);
      this.dashVelX = (dx / len) * (34 + tier * 2.5);
      this.dashVelZ = (dz / len) * (34 + tier * 2.5);
      this.dashTimer = Math.min(0.24, dist / 40);
      this.dashCooldown = Math.max(1.5, 2.8 - tier * 0.2);
      ctx.combatVfx.spawnShadowSlash(this.position, this.yaw, true);
    } else if (dist > attackReach) {
      const speed = 13.8 + (tier - 1) * 1.15;
      const nx = this.position.x + Math.sin(this.yaw) * speed * dt;
      const nz = this.position.z + Math.cos(this.yaw) * speed * dt;
      // TOJI leaps over low walls/water obstacles smoothly when vaulting toward base/city
      this.position.x = nx;
      this.position.z = nz;
      moveSpeed = speed;
    }

    this.position.y = this.domainOverride
      ? this.domainOverride.floorY
      : ctx.physics.getGroundAt(this.position.x, this.position.z, 3.0).height;
    this.clampPositionToBounds();

    if (dist <= attackReach + 0.65 && this.attackCooldown <= 0) {
      this.executeStandardStrike(target, ctx, tier);
    }

    this.animateLocomotion(dt, ctx.elapsed, moveSpeed);
    this.rig.setOverdrive(0.65 + tier * 0.15);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    return { refreshAlarmReason };
  }

  private selectNextTarget(ctx: TojiInvasionUpdateContext): {
    kind: TojiTargetKind;
    id?: string;
    buildingId?: MilitaryBuildingId;
    x: number;
    z: number;
    isBasePost?: boolean;
    labelAr: string;
  } {
    const px = ctx.playerPos.x;
    const pz = ctx.playerPos.z;
    if (this.domainOverride) {
      return {
        kind: 'player',
        x: px,
        z: pz,
        labelAr: 'مبارزة داخل المجال اللانهائي',
      };
    }
    const playerDist = Math.hypot(px - this.position.x, pz - this.position.z);

    // 1. Check nearby defending soldiers & active shadows first if closer than player or swarming
    let nearestSoldier: TojiCombatSoldierTarget | null = null;
    let nearestSoldierDist = 18;
    for (const s of ctx.soldiers) {
      const d = Math.hypot(s.x - this.position.x, s.z - this.position.z);
      if (d < nearestSoldierDist) {
        nearestSoldierDist = d;
        nearestSoldier = s;
      }
    }

    let nearestShadow: TojiCombatShadowTarget | null = null;
    let nearestShadowDist = 18;
    for (const sh of ctx.shadows) {
      const d = Math.hypot(sh.x - this.position.x, sh.z - this.position.z);
      if (d < nearestShadowDist) {
        nearestShadowDist = d;
        nearestShadow = sh;
      }
    }

    // If player attacked TOJI or is actively dueling close by
    if (ctx.playerAlive && (playerDist <= 13.5 || (this.aggroPlayerTimer > 0 && playerDist <= 28))) {
      if (nearestShadow && nearestShadowDist + 2.5 < playerDist && Math.random() < 0.35) {
        return {
          kind: 'shadow',
          id: nearestShadow.id,
          isBasePost: nearestShadow.isBasePost,
          x: nearestShadow.x,
          z: nearestShadow.z,
          labelAr: 'مهاجمة ظلال اللاعب',
        };
      }
      if (nearestSoldier && nearestSoldierDist + 2.5 < playerDist && Math.random() < 0.35) {
        return {
          kind: 'soldier',
          id: nearestSoldier.id,
          x: nearestSoldier.x,
          z: nearestSoldier.z,
          labelAr: 'مهاجمة جنود القاعدة',
        };
      }
      return {
        kind: 'player',
        x: px,
        z: pz,
        labelAr: 'مطاردة اللاعب والانقضاض عليه',
      };
    }

    // 2. Actively breach Military Base perimeter walls first if intact
    const wallState = ctx.buildings.find((b) => b.id === 'base-perimeter-walls');
    if (!this.wallBreached || (wallState && !wallState.collapsed && wallState.hp > wallState.maxHp * 0.35)) {
      return {
        kind: 'base_wall',
        buildingId: 'base-perimeter-walls',
        x: 18,
        z: 92,
        labelAr: 'اختراق أسوار القاعدة العسكرية',
      };
    }

    // 3. After breaching wall or if defenders are near, fight soldiers & shadows defending base/city
    if (nearestSoldier && (!nearestShadow || nearestSoldierDist <= nearestShadowDist)) {
      return {
        kind: 'soldier',
        id: nearestSoldier.id,
        x: nearestSoldier.x,
        z: nearestSoldier.z,
        labelAr: 'تدمير جنود الدفاع',
      };
    }
    if (nearestShadow) {
      return {
        kind: 'shadow',
        id: nearestShadow.id,
        isBasePost: nearestShadow.isBasePost,
        x: nearestShadow.x,
        z: nearestShadow.z,
        labelAr: 'قتال الظلال المدافعة',
      };
    }

    // 4. Target nearest standing Military Base structure or KIRO City district houses
    let bestBuilding: BuildingAnchor | null = null;
    let bestScore = Infinity;
    for (const anchor of INVASION_TARGETS) {
      const st = ctx.buildings.find((b) => b.id === anchor.id);
      if (st && st.collapsed) continue;
      const d = Math.hypot(anchor.x - this.position.x, anchor.z - this.position.z);
      const priorityBias = anchor.kind === 'base_building' ? -14 : 0;
      const score = d + priorityBias;
      if (score < bestScore) {
        bestScore = score;
        bestBuilding = anchor;
      }
    }

    if (bestBuilding) {
      return {
        kind: bestBuilding.kind,
        buildingId: bestBuilding.id,
        x: bestBuilding.x,
        z: bestBuilding.z,
        labelAr:
          bestBuilding.kind === 'city_house'
            ? `تدمير منازل ${bestBuilding.nameAr}`
            : `ضرب ${bestBuilding.nameAr}`,
      };
    }

    // Fallback to player
    return {
      kind: 'player',
      x: px,
      z: pz,
      labelAr: 'مطاردة اللاعب',
    };
  }

  private executeStandardStrike(
    target: {
      kind: TojiTargetKind;
      id?: string;
      buildingId?: MilitaryBuildingId;
      x: number;
      z: number;
      isBasePost?: boolean;
    },
    ctx: TojiInvasionUpdateContext,
    tier: number,
  ): void {
    this.comboStep = (this.comboStep + 1) % 3;
    const baseCd = this.comboStep === 2 ? 0.72 : 0.48;
    this.attackCooldown = baseCd * Math.max(0.55, 1 - (tier - 1) * 0.08);
    this.swingTimer = 0.28;

    const strikePos = _tmpVec.set(target.x, this.position.y + 0.9, target.z);
    ctx.combatVfx.spawnSlashTrail(this.position, this.yaw, this.comboStep + 1, 'toji-inverted-spear');
    ctx.onSpecialCue('slash', this.position);

    const tierScale = 1 + (tier - 1) * 0.18;

    if (target.kind === 'player' && ctx.playerAlive) {
      const dmg = Math.round((380 + (this.comboStep === 2 ? 160 : 0)) * tierScale);
      ctx.onDamagePlayer(dmg, this.position);
      if (!this.domainOverride) {
        // Also cleave nearby shadows/soldiers within 3.2m
        for (const s of ctx.soldiers) {
          if (Math.hypot(s.x - this.position.x, s.z - this.position.z) <= 3.4) {
            ctx.onDamageSoldier(s.id, Math.round(320 * tierScale));
          }
        }
        for (const sh of ctx.shadows) {
          if (Math.hypot(sh.x - this.position.x, sh.z - this.position.z) <= 3.4) {
            ctx.onDamageShadow(sh.id, Math.round(500 * tierScale), sh.isBasePost);
          }
        }
      }
    } else if (!this.domainOverride && target.kind === 'soldier' && target.id) {
      ctx.onDamageSoldier(target.id, Math.round(550 * tierScale));
    } else if (target.kind === 'shadow' && target.id) {
      ctx.onDamageShadow(target.id, Math.round(850 * tierScale), target.isBasePost);
    } else if (target.buildingId) {
      const structDmg = Math.round((240 + tier * 115) * (1 + this.elapsedSec / 65));
      const isWall = target.buildingId === 'base-perimeter-walls';
      ctx.onDamageBuilding(target.buildingId, structDmg, strikePos, isWall);
      if (isWall) {
        const wall = ctx.buildings.find((b) => b.id === 'base-perimeter-walls');
        if (!this.wallBreached && (!wall || wall.hp - structDmg <= wall.maxHp * 0.8)) {
          this.wallBreached = true;
          _debrisDirVec.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).normalize();
          ctx.combatVfx.spawnWallBreachDebris(strikePos, _debrisDirVec, true, strikePos.y);
          ctx.onWallBreached(strikePos);
        }
      }
    }
  }

  private startSpecialAttack(
    targetX: number,
    targetZ: number,
    ctx: TojiInvasionUpdateContext,
    tier: number,
  ): void {
    this.specialPhase = 'windup';
    this.specialTimer = 0;
    this.specialSlashCount = 0;
    this.specialFinisherFired = false;
    this.specialAnchor.set(targetX, this.position.y, targetZ);
    this.specialCooldown = Math.max(5.0, 9.0 - (tier - 1) * 0.65);

    ctx.combatVfx.spawnAreaTelegraph(this.specialAnchor, 6.8, 0xe11d48);
    ctx.onSpecialCue('windup', this.position);
  }

  private updateSpecialAttack(
    ctx: TojiInvasionUpdateContext,
    dt: number,
    tier: number,
  ): void {
    this.specialTimer += dt;
    const t = this.specialTimer;
    const j = this.rig;
    const tierScale = 1 + (tier - 1) * 0.18;

    if (t < 0.25) {
      // Video Beat 1 (0.00 -> 0.25s): Predatory crouch + crimson eye flare + spear grip lock
      this.specialPhase = 'windup';
      const p = t / 0.25;
      j.setOverdrive(1.55);
      j.setGunVisible(false);
      j.hips.position.y = THREE.MathUtils.lerp(0.94, 0.72, p);
      j.torso.rotation.set(0.55 * p, -0.45 * p, 0);
      j.rightShoulder.rotation.set(-0.75 * p, -0.5 * p, -0.4);
      j.rightElbow.rotation.x = -1.1;
      j.leftShoulder.rotation.set(-0.4 * p, 0, 0.45);
      j.leftHip.rotation.x = -0.62 * p;
      j.leftKnee.rotation.x = 1.05 * p;
      return;
    }

    if (t < 0.85) {
      // Video Beat 2 (0.25 -> 0.85s): High-speed diagonal flash-step slashes around target
      this.specialPhase = 'flash_slashes';
      const subT = t - 0.25;
      const slashIndex = Math.min(2, Math.floor(subT / 0.2));
      j.setOverdrive(1.75);
      j.setGunVisible(false);

      if (slashIndex >= this.specialSlashCount) {
        this.specialSlashCount = slashIndex + 1;
        const angle = this.yaw + (slashIndex === 0 ? -0.9 : slashIndex === 1 ? 1.15 : 0.15);
        const radius = 2.15;
        const dashX = this.specialAnchor.x + Math.sin(angle) * radius;
        const dashZ = this.specialAnchor.z + Math.cos(angle) * radius;
        this.position.set(
          dashX,
          this.domainOverride
            ? this.domainOverride.floorY
            : ctx.physics.getGroundAt(dashX, dashZ, 3.0).height,
          dashZ,
        );
        this.clampPositionToBounds();
        this.yaw = Math.atan2(
          this.specialAnchor.x - this.position.x,
          this.specialAnchor.z - this.position.z,
        );

        ctx.combatVfx.spawnSlashTrail(this.specialAnchor, this.yaw, slashIndex + 1, 'toji-inverted-spear');
        ctx.onSpecialCue('slash', this.position);

        // Hit nearby player, soldiers, shadows within flash zone
        if (ctx.playerAlive && Math.hypot(ctx.playerPos.x - this.specialAnchor.x, ctx.playerPos.z - this.specialAnchor.z) <= 5.2) {
          ctx.onDamagePlayer(Math.round(420 * tierScale), this.position);
        }
        if (!this.domainOverride) {
          for (const s of ctx.soldiers) {
            if (Math.hypot(s.x - this.specialAnchor.x, s.z - this.specialAnchor.z) <= 5.5) {
              ctx.onDamageSoldier(s.id, Math.round(380 * tierScale));
            }
          }
          for (const sh of ctx.shadows) {
            if (Math.hypot(sh.x - this.specialAnchor.x, sh.z - this.specialAnchor.z) <= 5.5) {
              ctx.onDamageShadow(sh.id, Math.round(620 * tierScale), sh.isBasePost);
            }
          }
        }
      }

      const osc = Math.sin(subT * 26);
      j.hips.position.y = 0.86;
      j.torso.rotation.set(0.32, osc * 0.72, 0);
      j.rightShoulder.rotation.set(-1.3 + osc * 0.9, osc * 0.65, -0.35);
      j.rightElbow.rotation.x = -0.15;
      j.leftShoulder.rotation.set(-0.6, -osc * 0.5, 0.48);
      return;
    }

    if (t < 1.35) {
      // Video Beat 3 (0.85 -> 1.35s): Aerial Spear Slam + Handgun Burst Shot + Crimson Shockwave
      this.specialPhase = 'finisher';
      const p = (t - 0.85) / 0.5;
      j.setOverdrive(1.9);
      j.setGunVisible(true);

      const arcLift = Math.sin(Math.min(1, p * 1.35) * Math.PI) * 1.45;
      j.hips.position.y = 0.94 + arcLift;
      j.torso.rotation.set(THREE.MathUtils.lerp(-0.22, 0.42, p), 0.25, 0);
      j.rightShoulder.rotation.set(THREE.MathUtils.lerp(-2.55, -0.35, p), 0.2, -0.25);
      j.rightElbow.rotation.x = -0.12;
      // Left arm extended forward aiming the handgun like the reference clip
      j.leftShoulder.rotation.set(-1.52, 0, 0.08);
      j.leftElbow.rotation.x = -0.04;

      if (!this.specialFinisherFired && p >= 0.42) {
        this.specialFinisherFired = true;
        ctx.combatVfx.spawnBossShockwave(this.specialAnchor, 0xe11d48, 9.2);
        ctx.combatVfx.spawnHitSparks(this.specialAnchor, 'special', 0xfb7185);
        ctx.onSpecialCue('finisher', this.position);

        if (ctx.playerAlive && Math.hypot(ctx.playerPos.x - this.specialAnchor.x, ctx.playerPos.z - this.specialAnchor.z) <= 6.8) {
          ctx.onDamagePlayer(Math.round(720 * tierScale), this.position);
        }
        if (!this.domainOverride) {
          for (const s of ctx.soldiers) {
            if (Math.hypot(s.x - this.specialAnchor.x, s.z - this.specialAnchor.z) <= 6.8) {
              ctx.onDamageSoldier(s.id, Math.round(580 * tierScale));
            }
          }
          for (const sh of ctx.shadows) {
            if (Math.hypot(sh.x - this.specialAnchor.x, sh.z - this.specialAnchor.z) <= 6.8) {
              ctx.onDamageShadow(sh.id, Math.round(920 * tierScale), sh.isBasePost);
            }
          }

          // Structural impact on nearby Military Base wall or district
          for (const anchor of INVASION_TARGETS) {
            const dB = Math.hypot(anchor.x - this.specialAnchor.x, anchor.z - this.specialAnchor.z);
            if (dB <= 16) {
              const st = ctx.buildings.find((b) => b.id === anchor.id);
              if (st && !st.collapsed) {
                const burstDmg = Math.round((340 + tier * 165) * (1 + this.elapsedSec / 60));
                const isWall = anchor.id === 'base-perimeter-walls';
                ctx.onDamageBuilding(anchor.id, burstDmg, this.specialAnchor, isWall);
                if (isWall && !this.wallBreached) {
                  this.wallBreached = true;
                  _debrisDirVec.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).normalize();
                  ctx.combatVfx.spawnWallBreachDebris(this.specialAnchor, _debrisDirVec, true, this.specialAnchor.y);
                  ctx.onWallBreached(this.specialAnchor);
                }
              }
            }
          }
        }
      }
      return;
    }

    // Reset back to high-speed combat stance
    this.specialPhase = 'none';
    this.specialTimer = 0;
    this.attackCooldown = 0.52;
    j.setGunVisible(false);
    j.hips.position.y = 0.94;
    j.torso.rotation.set(0.06, 0, 0);
  }

  /**
   * Escalating Destruction: The longer TOJI remains unbeaten, the wider his devastation
   * across Military Base walls/towers and KIRO City houses/districts.
   */
  private applyEscalationSiegePulse(ctx: TojiInvasionUpdateContext, tier: number): void {
    const standing = INVASION_TARGETS.filter((anchor) => {
      const b = ctx.buildings.find((x) => x.id === anchor.id);
      return !b || !b.collapsed;
    });
    if (standing.length === 0) return;

    // Prefer perimeter walls first until breached, then cycle base + city districts
    const wallAnchor = standing.find((a) => a.id === 'base-perimeter-walls');
    const chosen =
      !this.wallBreached && wallAnchor
        ? wallAnchor
        : standing[Math.floor(Math.random() * standing.length)];

    const siegePos = _tmpVec.set(chosen.x, 1.2, chosen.z);
    const siegeDmg = Math.round((130 + tier * 110) * (1 + this.elapsedSec / 45));
    const isWall = chosen.id === 'base-perimeter-walls';

    ctx.combatVfx.spawnBossShockwave(siegePos, 0xe11d48, 5.4);
    ctx.onDamageBuilding(chosen.id, siegeDmg, siegePos, isWall);

    if (isWall && !this.wallBreached) {
      const wall = ctx.buildings.find((b) => b.id === 'base-perimeter-walls');
      if (!wall || wall.hp - siegeDmg <= wall.maxHp * 0.8) {
        this.wallBreached = true;
        _debrisDirVec.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).normalize();
        ctx.combatVfx.spawnWallBreachDebris(siegePos, _debrisDirVec, true, siegePos.y);
        ctx.onWallBreached(siegePos);
      }
    }
  }

  private animateLocomotion(dt: number, elapsed: number, moveSpeed: number): void {
    const j = this.rig;
    j.setGunVisible(false);
    if (moveSpeed > 0.35) {
      this.walkPhase += dt * Math.min(18, 10 + moveSpeed * 0.45);
      const sw = Math.sin(this.walkPhase) * 0.72;
      j.hips.position.y = 0.94 + Math.abs(Math.sin(this.walkPhase)) * 0.06;
      j.torso.rotation.set(0.32, 0, 0);
      j.leftHip.rotation.x = sw;
      j.rightHip.rotation.x = -sw;
      j.leftKnee.rotation.x = Math.max(0, -sw * 0.8);
      j.rightKnee.rotation.x = Math.max(0, sw * 0.8);
      j.leftShoulder.rotation.set(-0.28 - sw * 0.48, 0, 0.24);
      j.leftElbow.rotation.x = -0.4;
      if (this.swingTimer <= 0) {
        j.rightShoulder.rotation.set(0.34, 0, -0.28);
        j.rightElbow.rotation.x = -0.28;
      }
    } else {
      const b = Math.sin(elapsed * 2.8);
      j.hips.position.y = 0.94 + b * 0.015;
      j.torso.rotation.set(0.08, 0, 0);
      j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, 0, 12, dt);
      j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, 0, 12, dt);
      j.leftKnee.rotation.x = 0.06;
      j.rightKnee.rotation.x = 0.06;
      j.leftShoulder.rotation.set(0.1, 0, 0.16 + b * 0.02);
      j.leftElbow.rotation.x = -0.22;
      if (this.swingTimer <= 0) {
        j.rightShoulder.rotation.set(0.2, 0, -0.22);
        j.rightElbow.rotation.x = -0.26;
      }
    }

    if (this.swingTimer > 0) {
      const sp = Math.min(1, 1 - this.swingTimer / 0.28);
      const dir = this.comboStep % 2 === 0 ? 1 : -1;
      j.torso.rotation.y = dir * (-0.54 + sp * 1.32);
      j.rightShoulder.rotation.set(-1.58 + sp * 2.4, dir * 0.52, -0.32);
      j.rightElbow.rotation.x = -0.16;
    }
  }

  public getHudSnapshot(
    playerPos: THREE.Vector3,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
  ): TojiInvasionHudSnapshot | null {
    if (!this.triggered && !this.active && !this.defeated) return null;

    let screenX = -999;
    let screenY = -999;
    let onScreen = false;
    if (this.active && !this.defeated) {
      _projVec.set(this.position.x, this.position.y + 2.35, this.position.z).project(camera);
      onScreen = _projVec.z > 0 && _projVec.z < 1 && Math.abs(_projVec.x) <= 1.05 && Math.abs(_projVec.y) <= 1.05;
      screenX = ((_projVec.x + 1) * 0.5) * viewportW;
      screenY = ((-_projVec.y + 1) * 0.5) * viewportH;
    }

    const dist = Math.hypot(this.position.x - playerPos.x, this.position.z - playerPos.z);
    return {
      active: this.active,
      triggered: this.triggered,
      defeated: this.defeated,
      rewardClaimed: this.rewardClaimed,
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: TOJI_INVASION_MAX_HP,
      elapsedSec: Math.floor(this.elapsedSec),
      escalationLevel: this.getEscalationLevel(),
      wallBreached: this.wallBreached,
      currentTargetLabelAr: this.currentTargetLabelAr,
      specialPhase: this.specialPhase,
      distance: Number(dist.toFixed(1)),
      screenX,
      screenY,
      onScreen,
    };
  }

  public dispose(): void {
    this.rig.dispose();
  }
}
