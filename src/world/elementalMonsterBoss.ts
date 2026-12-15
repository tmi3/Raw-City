import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus, GameItem } from '../types/game';
import {
  createEquipmentMaterials,
  createSwordModelById,
  ELEMENTAL_SWORD_ID,
} from './items';
import { CollisionWorld } from './physics';
import {
  createElementalMonsterRig,
  ElementalMonsterRig,
} from './elementalMonsterModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const ELEMENTAL_ARENA_CENTER = { x: -15, y: 0, z: -65.5 } as const;
export const ELEMENTAL_ARENA_RADIUS = 8.0;
export const ELEMENTAL_ARENA_FLOOR_Y = 0.06;
export const ELEMENTAL_BOSS_MAX_HP = 200_000;
export const ELEMENTAL_XP_REWARD = 1_000;
export const ELEMENTAL_SWORD_DROP_RATE = 0.05;

export interface ElementalMonsterDropRoll {
  swordDropped: boolean;
}

export function rollElementalMonsterDrops(
  rng: () => number = Math.random,
  luckMultiplier = 1,
): ElementalMonsterDropRoll {
  const safeLuck = Number.isFinite(luckMultiplier) && luckMultiplier > 1 ? luckMultiplier : 1;
  return {
    swordDropped: rng() < Math.min(1, ELEMENTAL_SWORD_DROP_RATE * safeLuck),
  };
}

export interface ElementalMonsterCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onWaterComboSlash?: (origin: THREE.Vector3, yaw: number, step: number) => void;
  onWaterTidalBurst?: (pos: THREE.Vector3, radius: number) => void;
  onThunderComboStrike?: (targetPos: THREE.Vector3, strikeNum: number, radius: number) => void;
  onAirVortex?: (pos: THREE.Vector3, radius: number) => void;
  onEarthQuakeSlam?: (pos: THREE.Vector3, radius: number) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (
    kind: 'water_swing' | 'water_burst' | 'thunder' | 'air' | 'earth' | 'impact',
    step?: number,
  ) => void;
}

interface AirBladeProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
}

type ElementalAiState =
  | 'idle'
  | 'chase'
  | 'water_combo_windup'
  | 'water_combo_strike'
  | 'thunder_charge'
  | 'thunder_combo_strikes'
  | 'air_vortex_cast'
  | 'earth_slam_windup'
  | 'earth_slam_recovery';

function createElementalSigilTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.46;
    ctx.clearRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
    grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.22)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0.04)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Outer rune ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    // 4-element quadrant rings (Water, Thunder, Air, Earth)
    const elemColors = ['#22d3ee', '#facc15', '#6ee7b7', '#f59e0b'];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const ex = cx + Math.cos(ang) * r * 0.62;
      const ey = cy + Math.sin(ang) * r * 0.62;
      ctx.strokeStyle = elemColors[i];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.16, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Inner diamond star
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const px = cx + Math.cos(a) * r * 0.44;
      const py = cy + Math.sin(a) * r * 0.44;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ElementalMonsterBoss {
  public readonly arenaGroup = new THREE.Group();
  public readonly bossGroup = new THREE.Group();
  private readonly rig: ElementalMonsterRig;
  private readonly sigilTex: THREE.CanvasTexture;
  private readonly arenaSealMesh: THREE.Mesh;
  private readonly arenaSealMat: THREE.MeshBasicMaterial;
  private readonly telegraphMesh: THREE.Mesh;
  private readonly telegraphMat: THREE.MeshBasicMaterial;
  private readonly airBladeGeo: THREE.TorusGeometry;
  private readonly airBladeMat: THREE.MeshBasicMaterial;
  private readonly skyBeaconMesh: THREE.Mesh;

  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];
  private readonly airBlades: AirBladeProjectile[] = [];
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
  private hp = ELEMENTAL_BOSS_MAX_HP;
  private readonly maxHp = ELEMENTAL_BOSS_MAX_HP;
  private readonly pos = new THREE.Vector3(
    ELEMENTAL_ARENA_CENTER.x,
    ELEMENTAL_ARENA_FLOOR_Y,
    ELEMENTAL_ARENA_CENTER.z,
  );
  private yaw = 0;

  private state: ElementalAiState = 'idle';
  private stateTimer = 0;
  private waterComboStep = 0;
  private waterHitApplied = false;
  private thunderStrikeStep = 0;
  private thunderStrikeCooldown = 4.6;
  private airGaleCooldown = 5.4;
  private domainOverride: GojoDomainOverride | null = null;
  private earthSlamCooldown = 6.2;
  private waterComboCooldown = 1.6;
  private earthSlamHitApplied = false;
  private awakeningTimer = 0;
  private respawnTimer = 0;
  private hitFlashTimer = 0;
  private animTime = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private readonly targetSpot = new THREE.Vector3();
  private readonly thunderTargetPos = new THREE.Vector3();
  private readonly earthSlamPos = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene, physics: CollisionWorld) {
    this.sigilTex = createElementalSigilTexture(256);

    this.rig = createElementalMonsterRig();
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

    // Open-city Elemental Arena in Boss District (no gate, 360° walkable access)
    this.arenaGroup.position.set(ELEMENTAL_ARENA_CENTER.x, 0, ELEMENTAL_ARENA_CENTER.z);

    const floorMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x1b232e,
        roughness: 0.8,
        metalness: 0.16,
      }),
    );
    const rimMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x263849,
        roughness: 0.56,
        metalness: 0.38,
      }),
    );
    const floorSlab = new THREE.Mesh(
      regG(
        new THREE.CylinderGeometry(
          ELEMENTAL_ARENA_RADIUS,
          ELEMENTAL_ARENA_RADIUS + 0.35,
          ELEMENTAL_ARENA_FLOOR_Y,
          8,
        ),
      ),
      floorMat,
    );
    floorSlab.position.y = ELEMENTAL_ARENA_FLOOR_Y * 0.5;
    floorSlab.receiveShadow = true;
    this.arenaGroup.add(floorSlab);

    const outerRing = new THREE.Mesh(
      regG(new THREE.RingGeometry(ELEMENTAL_ARENA_RADIUS - 0.55, ELEMENTAL_ARENA_RADIUS - 0.12, 8)),
      rimMat,
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.rotation.z = Math.PI / 8;
    outerRing.position.y = ELEMENTAL_ARENA_FLOOR_Y + 0.01;
    this.arenaGroup.add(outerRing);

    const aquaRingMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const innerRing = new THREE.Mesh(regG(new THREE.RingGeometry(4.0, 4.22, 48)), aquaRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = ELEMENTAL_ARENA_FLOOR_Y + 0.014;
    this.arenaGroup.add(innerRing);

    this.arenaSealMat = regM(
      new THREE.MeshBasicMaterial({
        map: this.sigilTex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    );
    this.arenaSealMesh = new THREE.Mesh(regG(new THREE.CircleGeometry(3.2, 40)), this.arenaSealMat);
    this.arenaSealMesh.rotation.x = -Math.PI / 2;
    this.arenaSealMesh.position.y = ELEMENTAL_ARENA_FLOOR_Y + 0.016;
    this.arenaGroup.add(this.arenaSealMesh);

    // 4 Elemental Obelisks (Water, Electricity, Air, Earth)
    const pillarColors = [0x0ea5e9, 0xfacc15, 0x6ee7b7, 0xf59e0b];
    const pillarOffsets: Array<[number, number]> = [
      [-5.9, -5.9],
      [5.9, -5.9],
      [-5.9, 5.9],
      [5.9, 5.9],
    ];
    pillarOffsets.forEach(([ox, oz], idx) => {
      const plinth = new THREE.Mesh(regG(new THREE.BoxGeometry(1.0, 0.45, 1.0)), floorMat);
      plinth.position.set(ox, 0.225, oz);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const shaft = new THREE.Mesh(regG(new THREE.CylinderGeometry(0.32, 0.42, 3.8, 6)), rimMat);
      shaft.position.set(ox, 2.35, oz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;

      const orbMat = regM(
        new THREE.MeshStandardMaterial({
          color: pillarColors[idx],
          emissive: new THREE.Color(pillarColors[idx]),
          emissiveIntensity: 2.1,
          roughness: 0.2,
          toneMapped: false,
        }),
      );
      const orb = new THREE.Mesh(regG(new THREE.OctahedronGeometry(0.34, 0)), orbMat);
      orb.position.set(ox, 4.65, oz);
      this.arenaGroup.add(plinth, shaft, orb);

      physics.addCenteredBox(
        ELEMENTAL_ARENA_CENTER.x + ox,
        2.1,
        ELEMENTAL_ARENA_CENTER.z + oz,
        0.95,
        4.2,
        0.95,
        'solid',
        'stone',
        'elemental-arena-pillar',
      );
    });

    // Sky Beacon visible across Boss District
    const beaconMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.skyBeaconMesh = new THREE.Mesh(
      regG(new THREE.CylinderGeometry(0.32, 0.85, 36, 16, 1, true)),
      beaconMat,
    );
    this.skyBeaconMesh.position.set(0, 18, 0);
    this.arenaGroup.add(this.skyBeaconMesh);

    // Dynamic ground telegraph ring for Lightning & Earth Slams
    this.telegraphMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.telegraphMesh = new THREE.Mesh(regG(new THREE.RingGeometry(0.55, 3.5, 36)), this.telegraphMat);
    this.telegraphMesh.rotation.x = -Math.PI / 2;
    this.telegraphMesh.position.y = ELEMENTAL_ARENA_FLOOR_Y + 0.04;
    this.telegraphMesh.visible = false;
    this.scene.add(this.telegraphMesh);

    this.airBladeGeo = regG(new THREE.TorusGeometry(0.72, 0.09, 6, 18, Math.PI * 1.15));
    this.airBladeMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xa7f3d0,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );

    this.scene.add(this.arenaGroup);
  }

  public setVisible(visible: boolean): void {
    this.arenaGroup.visible = visible;
    this.bossGroup.visible = (visible || Boolean(this.domainOverride)) && this.status !== 'defeated';
    if (!visible && !this.domainOverride) {
      this.telegraphMesh.visible = false;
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
    return 1.75;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
    this.clearProjectiles();
    this.telegraphMesh.visible = false;
    if (override) {
      this.bossGroup.visible = this.isAlive();
    } else {
      this.bossGroup.visible = this.arenaGroup.visible && this.status !== 'defeated';
    }
  }

  public isPlayerNearArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - ELEMENTAL_ARENA_CENTER.x;
    const dz = playerPos.z - ELEMENTAL_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (ELEMENTAL_ARENA_RADIUS + 4.5) ** 2;
  }

  public isPlayerInsideArena(playerPos: THREE.Vector3): boolean {
    if (this.domainOverride) return true;
    const dx = playerPos.x - ELEMENTAL_ARENA_CENTER.x;
    const dz = playerPos.z - ELEMENTAL_ARENA_CENTER.z;
    return dx * dx + dz * dz <= (ELEMENTAL_ARENA_RADIUS + 0.4) ** 2;
  }

  public getHudSnapshot(): BossHudSnapshot {
    const phaseLabelAr =
      this.phase === 3
        ? 'الطور ٣ · عاصفة العناصر الأربعة'
        : this.phase === 2
          ? 'الطور ٢ · اندفاع الرعد والموج'
          : 'الطور ١ · قوى الماء والكهرباء والهواء والأرض';

    return {
      bossId: 'elemental-monster',
      status: this.status,
      nameEn: 'ELEMENTAL MONSTER',
      nameAr: 'وحش العناصر الأربعة',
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
    callbacks: ElementalMonsterCallbacks,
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
    if (pct <= 0.35 && this.phase < 3) {
      this.phase = 3;
      this.phaseBannerAr = 'وحش العناصر يطلق كامل طاقة البرق والرعد!';
      this.phaseBannerTimer = 2.6;
      this.thunderStrikeCooldown = 0.4;
      callbacks.onAudioEvent?.('thunder');
    } else if (pct <= 0.7 && this.phase < 2) {
      this.phase = 2;
      this.phaseBannerAr = 'تفعيل كومبو الماء والرياح!';
      this.phaseBannerTimer = 2.4;
      this.waterComboCooldown = 0.4;
      callbacks.onAudioEvent?.('water_burst');
    }

    if (this.hp <= 0) {
      this.triggerDefeat(callbacks);
    }

    return applied;
  }

  private beginAwakening(
    playerPos: THREE.Vector3,
    callbacks: ElementalMonsterCallbacks,
  ): void {
    this.status = 'awakening';
    this.awakeningTimer = 1.25;
    this.entranceBannerActive = true;
    this.phaseBannerAr = 'ELEMENTAL MONSTER — زعيم العناصر الأربعة';
    this.phaseBannerTimer = 2.5;
    this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    this.rig.setActiveElement('water', 1.4);
    callbacks.onAudioEvent?.('water_burst');
    callbacks.onWaterTidalBurst?.(this.pos.clone(), 4.2);
  }

  private triggerDefeat(callbacks: ElementalMonsterCallbacks): void {
    this.status = 'defeated';
    this.hp = 0;
    this.respawnTimer = 5.0;
    this.telegraphMesh.visible = false;
    this.clearProjectiles();
    this.bossGroup.visible = false;
    this.warningAr = null;
    this.phaseBannerAr = null;
    callbacks.onDefeated?.(this.pos.clone());
  }

  private clearProjectiles(): void {
    for (const blade of this.airBlades) {
      this.scene.remove(blade.mesh);
    }
    this.airBlades.length = 0;
  }

  private resetForRematch(callbacks?: ElementalMonsterCallbacks): void {
    this.status = 'dormant';
    this.phase = 1;
    this.hp = this.maxHp;
    this.pos.set(ELEMENTAL_ARENA_CENTER.x, ELEMENTAL_ARENA_FLOOR_Y, ELEMENTAL_ARENA_CENTER.z);
    this.yaw = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.waterComboCooldown = 1.4;
    this.thunderStrikeCooldown = 4.4;
    this.airGaleCooldown = 5.2;
    this.earthSlamCooldown = 6.0;
    this.warningAr = null;
    this.phaseBannerAr = null;
    this.entranceBannerActive = false;
    this.rig.setFlash(0);
    this.rig.setActiveElement('idle', 1.0);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = 0;
    this.bossGroup.visible = this.arenaGroup.visible || Boolean(this.domainOverride);
    callbacks?.onRespawned?.();
  }

  public resetToDormant(): void {
    this.flushPendingGroundDrops();
    this.clearProjectiles();
    this.telegraphMesh.visible = false;
    this.resetForRematch();
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    shadowTargetPos: THREE.Vector3 | null,
    callbacks: ElementalMonsterCallbacks,
  ): void {
    this.animTime += dt;
    this.rig.updateEffects(dt, this.animTime);

    this.arenaSealMesh.rotation.z = this.animTime * (this.status === 'fighting' ? 0.5 : 0.14);
    this.arenaSealMat.opacity =
      this.status === 'fighting'
        ? 0.72 + Math.sin(this.animTime * 4) * 0.12
        : 0.45 + Math.sin(this.animTime * 2) * 0.08;
    this.skyBeaconMesh.visible = this.status !== 'defeated';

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
    this.updateProjectiles(dt, playerPos, playerAlive, callbacks);

    if (!this.arenaGroup.visible && !this.domainOverride) return;

    if (this.status === 'defeated') {
      if (!this.domainOverride) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.resetForRematch(callbacks);
        }
      }
      return;
    }

    if (this.status === 'dormant') {
      this.rig.hips.position.y = 0.94 + Math.sin(this.animTime * 1.9) * 0.018;
      this.rig.leftShoulder.rotation.set(0.08, 0, 0.14);
      this.rig.rightShoulder.rotation.set(-0.18, 0, -0.14);
      this.rig.leftElbow.rotation.set(-0.26, 0, 0);
      this.rig.rightElbow.rotation.set(-0.42, 0, 0);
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
      const p = 1 - Math.max(0, this.awakeningTimer) / 1.25;
      this.rig.hips.position.y = 0.94 + Math.sin(p * Math.PI) * 0.12;
      this.rig.leftShoulder.rotation.set(-1.35 * p, 0, 0.45);
      this.rig.rightShoulder.rotation.set(-1.35 * p, 0, -0.45);
      this.bossGroup.rotation.y = this.yaw;
      this.bossGroup.position.copy(this.pos);
      if (this.awakeningTimer <= 0) {
        this.status = 'fighting';
        this.state = 'chase';
        this.rig.setActiveElement('idle', 1.0);
      }
      return;
    }

    if (!this.domainOverride) {
      const pDx = playerPos.x - ELEMENTAL_ARENA_CENTER.x;
      const pDz = playerPos.z - ELEMENTAL_ARENA_CENTER.z;
      if (pDx * pDx + pDz * pDz > 18.5 * 18.5 || !playerAlive) {
        this.telegraphMesh.visible = false;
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

    this.waterComboCooldown = Math.max(0, this.waterComboCooldown - dt);
    this.thunderStrikeCooldown = Math.max(0, this.thunderStrikeCooldown - dt);
    this.airGaleCooldown = Math.max(0, this.airGaleCooldown - dt);
    this.earthSlamCooldown = Math.max(0, this.earthSlamCooldown - dt);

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
    callbacks: ElementalMonsterCallbacks,
  ): void {
    const faceSmooth = (rate = 7.5) => {
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * rate);
    };

    // 1. WATER COMBO (4 chained advancing hydro strikes)
    if (this.state === 'water_combo_windup') {
      this.stateTimer -= dt;
      faceSmooth(10);
      this.rig.setActiveElement('water', 1.6);
      const p = 1 - Math.max(0, this.stateTimer) / 0.28;
      this.rig.torso.rotation.y = (this.waterComboStep % 2 === 0 ? -0.45 : 0.45) * p;
      this.rig.rightShoulder.rotation.set(-1.45 * p, -0.35 * p, -0.4);
      this.rig.rightElbow.rotation.set(-0.6, 0, 0);
      if (this.stateTimer <= 0) {
        this.state = 'water_combo_strike';
        this.stateTimer = this.waterComboStep >= 4 ? 0.42 : 0.3;
        this.waterHitApplied = false;
        callbacks.onAudioEvent?.('water_swing', this.waterComboStep);
        callbacks.onWaterComboSlash?.(this.pos.clone(), this.yaw, this.waterComboStep);
      }
      return;
    }

    if (this.state === 'water_combo_strike') {
      this.stateTimer -= dt;
      const dur = this.waterComboStep >= 4 ? 0.42 : 0.3;
      const p = 1 - Math.max(0, this.stateTimer) / dur;
      if (dist > 2.2) {
        this.pos.x += Math.sin(this.yaw) * 4.8 * dt;
        this.pos.z += Math.cos(this.yaw) * 4.8 * dt;
      }
      const dir = this.waterComboStep % 2 === 0 ? -1 : 1;
      this.rig.torso.rotation.y = dir * (-0.42 + p * 0.98);
      this.rig.rightShoulder.rotation.set(-1.35 + p * 1.9, dir * 0.55, -0.25);
      this.rig.rightElbow.rotation.set(-0.22, 0, 0);

      if (!this.waterHitApplied && p >= 0.42) {
        this.waterHitApplied = true;
        if (this.waterComboStep >= 4) {
          callbacks.onWaterTidalBurst?.(this.pos.clone(), 4.6);
          callbacks.onAudioEvent?.('water_burst');
        }
        const hitRange = this.waterComboStep >= 4 ? 4.4 : 3.6;
        if (playerAlive && this.pos.distanceTo(playerPos) <= hitRange) {
          const dmg = this.waterComboStep >= 4 ? 300 : 180 + this.waterComboStep * 25;
          callbacks.onPlayerDamaged(dmg, 'كومبو الموج المائي');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        if (this.waterComboStep < 4 && dist <= 5.2) {
          this.waterComboStep += 1;
          this.state = 'water_combo_windup';
          this.stateTimer = this.waterComboStep === 4 ? 0.32 : 0.22;
        } else {
          this.rig.torso.rotation.y = 0;
          this.rig.setActiveElement('idle', 1.0);
          this.state = 'chase';
          this.waterComboCooldown = this.phase >= 2 ? 2.6 : 3.4;
        }
      }
      return;
    }

    // 2. LIGHTNING & THUNDER COMBO (3 sky-bolt strikes with clear telegraph)
    if (this.state === 'thunder_charge') {
      this.stateTimer -= dt;
      faceSmooth(8);
      this.rig.setActiveElement('lightning', 1.8);
      const p = 1 - Math.max(0, this.stateTimer) / 0.85;
      this.rig.hips.position.y = 0.94 - Math.sin(p * Math.PI) * 0.08;
      this.rig.leftShoulder.rotation.set(-1.75 * p, 0, 0.35);
      this.rig.rightShoulder.rotation.set(-1.75 * p, 0, -0.35);

      const floorY = this.domainOverride ? this.domainOverride.floorY : ELEMENTAL_ARENA_FLOOR_Y;
      this.telegraphMesh.visible = true;
      this.telegraphMat.color.setHex(0xfacc15);
      this.telegraphMat.opacity = 0.35 + Math.sin(this.animTime * 22) * 0.24;
      this.telegraphMesh.position.set(
        this.thunderTargetPos.x,
        floorY + 0.04,
        this.thunderTargetPos.z,
      );
      this.telegraphMesh.scale.setScalar(0.8 + p * 0.2);

      if (this.stateTimer <= 0) {
        this.state = 'thunder_combo_strikes';
        this.thunderStrikeStep = 0;
        this.stateTimer = 0.02;
      }
      return;
    }

    if (this.state === 'thunder_combo_strikes') {
      const floorY = this.domainOverride ? this.domainOverride.floorY : ELEMENTAL_ARENA_FLOOR_Y;
      this.stateTimer -= dt;
      this.rig.setActiveElement('lightning', 2.0);
      if (this.stateTimer <= 0) {
        this.thunderStrikeStep += 1;
        // Strike current marked spot, then track player slightly for next bolt
        const strikeSpot = this.thunderTargetPos.clone();
        callbacks.onThunderComboStrike?.(strikeSpot, this.thunderStrikeStep, 3.4);
        callbacks.onAudioEvent?.('thunder', this.thunderStrikeStep);

        if (playerAlive && Math.hypot(playerPos.x - strikeSpot.x, playerPos.z - strikeSpot.z) <= 3.35) {
          callbacks.onPlayerDamaged(310, 'كومبو البرق والرعد');
          callbacks.onAudioEvent?.('impact');
        }

        if (this.thunderStrikeStep < 3) {
          this.thunderTargetPos.copy(playerPos);
          this.telegraphMesh.position.set(
            this.thunderTargetPos.x,
            floorY + 0.04,
            this.thunderTargetPos.z,
          );
          this.stateTimer = 0.42;
        } else {
          this.telegraphMesh.visible = false;
          this.rig.setActiveElement('idle', 1.0);
          this.state = 'chase';
          this.thunderStrikeCooldown = this.phase >= 3 ? 4.8 : 6.4;
        }
      }
      return;
    }

    // 3. AIR VORTEX & GALE BLADES
    if (this.state === 'air_vortex_cast') {
      this.stateTimer -= dt;
      faceSmooth(10);
      this.rig.setActiveElement('air', 1.7);
      const p = 1 - Math.max(0, this.stateTimer) / 0.55;
      this.rig.torso.rotation.y = p * Math.PI * 2;
      this.rig.leftShoulder.rotation.set(-0.9, 0, 0.85);
      this.rig.rightShoulder.rotation.set(-0.9, 0, -0.85);

      if (this.stateTimer <= 0) {
        this.rig.torso.rotation.y = 0;
        callbacks.onAirVortex?.(this.pos.clone(), 4.2);
        callbacks.onAudioEvent?.('air');
        this.spawnAirBlades(playerPos);
        this.rig.setActiveElement('idle', 1.0);
        this.state = 'chase';
        this.airGaleCooldown = this.phase >= 2 ? 4.8 : 6.2;
      }
      return;
    }

    // 4. EARTH QUAKE SLAM
    if (this.state === 'earth_slam_windup') {
      this.stateTimer -= dt;
      faceSmooth(6);
      this.rig.setActiveElement('earth', 1.8);
      const p = 1 - Math.max(0, this.stateTimer) / 0.82;
      this.rig.hips.position.y = 0.94 + Math.sin(p * Math.PI * 0.5) * 0.16;
      this.rig.leftShoulder.rotation.set(-2.3 * p, 0, 0.22);
      this.rig.rightShoulder.rotation.set(-2.3 * p, 0, -0.22);

      const floorY = this.domainOverride ? this.domainOverride.floorY : ELEMENTAL_ARENA_FLOOR_Y;
      this.telegraphMesh.visible = true;
      this.telegraphMat.color.setHex(0xf59e0b);
      this.telegraphMat.opacity = 0.34 + Math.sin(this.animTime * 20) * 0.22;
      this.telegraphMesh.position.set(
        this.earthSlamPos.x,
        floorY + 0.04,
        this.earthSlamPos.z,
      );
      this.telegraphMesh.scale.setScalar(1.22);

      if (this.stateTimer <= 0) {
        this.telegraphMesh.visible = false;
        this.state = 'earth_slam_recovery';
        this.stateTimer = 0.42;
        this.earthSlamHitApplied = false;
      }
      return;
    }

    if (this.state === 'earth_slam_recovery') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer) / 0.42;
      this.rig.hips.position.y = THREE.MathUtils.lerp(0.84, 0.94, p);
      this.rig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-0.2, 0.08, p), 0, 0.22);
      this.rig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-0.2, -0.18, p), 0, -0.22);

      if (!this.earthSlamHitApplied) {
        this.earthSlamHitApplied = true;
        callbacks.onEarthQuakeSlam?.(this.earthSlamPos.clone(), 4.6);
        callbacks.onAudioEvent?.('earth');
        if (
          playerAlive &&
          Math.hypot(playerPos.x - this.earthSlamPos.x, playerPos.z - this.earthSlamPos.z) <= 4.4
        ) {
          callbacks.onPlayerDamaged(400, 'زلزال الصخور العنصري');
          callbacks.onAudioEvent?.('impact');
        }
      }

      if (this.stateTimer <= 0) {
        this.rig.hips.position.y = 0.94;
        this.rig.setActiveElement('idle', 1.0);
        this.state = 'chase';
        this.earthSlamCooldown = this.phase >= 2 ? 5.6 : 7.0;
      }
      return;
    }

    // Default Chase & Walk Stride
    faceSmooth(7.5);
    const moveSpeed = this.phase >= 3 ? 5.0 : this.phase === 2 ? 4.4 : 3.9;
    if (dist > 2.9) {
      this.pos.x += Math.sin(this.yaw) * moveSpeed * dt;
      this.pos.z += Math.cos(this.yaw) * moveSpeed * dt;
    }

    const stride = this.animTime * 6.5;
    const legSwing = dist > 2.9 ? Math.sin(stride) * 0.44 : Math.sin(this.animTime * 2) * 0.06;
    this.rig.hips.position.y = 0.94 + Math.abs(Math.sin(stride)) * (dist > 2.9 ? 0.04 : 0.01);
    this.rig.torso.rotation.x = dist > 2.9 ? 0.12 : 0.03;
    this.rig.torso.rotation.y = 0;
    this.rig.leftHip.rotation.x = legSwing;
    this.rig.rightHip.rotation.x = -legSwing;
    this.rig.leftKnee.rotation.x = Math.max(0, -legSwing * 0.65);
    this.rig.rightKnee.rotation.x = Math.max(0, legSwing * 0.65);
    this.rig.leftShoulder.rotation.set(-legSwing * 0.4, 0, 0.18);
    this.rig.rightShoulder.rotation.set(-0.2 + legSwing * 0.3, 0, -0.18);
    this.rig.leftElbow.rotation.set(-0.32, 0, 0);
    this.rig.rightElbow.rotation.set(-0.46, 0, 0);

    // Medium-difficulty varied 4-element AI rotation
    if (this.thunderStrikeCooldown <= 0 && dist >= 2.5) {
      this.state = 'thunder_charge';
      this.stateTimer = 0.85;
      this.thunderTargetPos.copy(playerPos);
      this.warningAr = 'تحذير: كومبو البرق والرعد — ابتعد عن الدائرة الذهبية!';
      this.warningTimer = 1.4;
      return;
    }

    if (this.earthSlamCooldown <= 0 && dist <= 5.6) {
      this.state = 'earth_slam_windup';
      this.stateTimer = 0.82;
      this.earthSlamPos.copy(this.pos);
      this.warningAr = 'تحذير: ضربة الأرض الزلزالية!';
      this.warningTimer = 1.0;
      return;
    }

    if (this.airGaleCooldown <= 0 && dist >= 3.8) {
      this.state = 'air_vortex_cast';
      this.stateTimer = 0.55;
      this.warningAr = 'إعصار الهواء القاطع!';
      this.warningTimer = 0.9;
      return;
    }

    if (this.waterComboCooldown <= 0 && dist <= 4.3) {
      this.state = 'water_combo_windup';
      this.waterComboStep = 1;
      this.stateTimer = 0.28;
    }
  }

  private spawnAirBlades(playerPos: THREE.Vector3): void {
    const baseDir = new THREE.Vector3(
      playerPos.x - this.pos.x,
      0,
      playerPos.z - this.pos.z,
    );
    if (baseDir.lengthSq() < 0.01) baseDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    baseDir.normalize();

    for (const spreadAngle of [-0.26, 0, 0.26]) {
      const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAngle);
      const mesh = new THREE.Mesh(this.airBladeGeo, this.airBladeMat);
      const spawnPos = new THREE.Vector3(this.pos.x + dir.x * 1.4, this.pos.y + 1.55, this.pos.z + dir.z * 1.4);
      mesh.position.copy(spawnPos);
      mesh.rotation.x = Math.PI * 0.5;
      this.scene.add(mesh);
      this.airBlades.push({
        mesh,
        pos: spawnPos,
        vel: dir.multiplyScalar(14.5),
        life: 1.4,
        damage: 260,
      });
    }
  }

  private updateProjectiles(
    dt: number,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    callbacks: ElementalMonsterCallbacks,
  ): void {
    for (let i = this.airBlades.length - 1; i >= 0; i--) {
      const blade = this.airBlades[i];
      blade.life -= dt;
      blade.pos.addScaledVector(blade.vel, dt);
      blade.mesh.position.copy(blade.pos);
      blade.mesh.rotation.z += dt * 14;

      const hitPlayer =
        playerAlive &&
        Math.hypot(blade.pos.x - playerPos.x, blade.pos.z - playerPos.z) <= 1.18;

      if (hitPlayer) {
        callbacks.onPlayerDamaged(blade.damage, 'شفرات إعصار الهواء');
        callbacks.onAudioEvent?.('impact');
      }

      if (hitPlayer || blade.life <= 0) {
        this.scene.remove(blade.mesh);
        this.airBlades.splice(i, 1);
      }
    }
  }

  private clampToArena(): void {
    const cx = this.domainOverride ? this.domainOverride.center.x : ELEMENTAL_ARENA_CENTER.x;
    const cz = this.domainOverride ? this.domainOverride.center.z : ELEMENTAL_ARENA_CENTER.z;
    const floorY = this.domainOverride ? this.domainOverride.floorY : ELEMENTAL_ARENA_FLOOR_Y;
    const maxR = (this.domainOverride ? this.domainOverride.radius : ELEMENTAL_ARENA_RADIUS) - 1.15;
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

    const ringGeo = new THREE.RingGeometry(0.4, 0.62, 28);
    geos.push(ringGeo);

    items.forEach((item, idx) => {
      const offsetX = items.length === 1 ? 0 : Math.cos((idx / items.length) * Math.PI * 2) * 1.1;
      const offsetZ = items.length === 1 ? 0 : Math.sin((idx / items.length) * Math.PI * 2) * 1.1;
      const basePos = new THREE.Vector3(
        origin.x + offsetX,
        origin.y + 0.04,
        origin.z + offsetZ,
      );

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mats.push(ringMat);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(basePos);
      batchGroup.add(ring);

      const holder = new THREE.Group();
      holder.position.set(basePos.x, basePos.y + 0.65, basePos.z);

      if (item.id === ELEMENTAL_SWORD_ID) {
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
        const orbGeo = new THREE.OctahedronGeometry(0.26, 1);
        const orbMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0xfacc15),
          emissiveIntensity: 1.9,
          roughness: 0.2,
          toneMapped: false,
        });
        geos.push(orbGeo);
        mats.push(orbMat);
        holder.add(new THREE.Mesh(orbGeo, orbMat));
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
      if (mesh.geometry && !batch.geos.includes(mesh.geometry)) mesh.geometry.dispose();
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
          entry.holder.position.y = entry.basePos.y + 0.65 + hover;
          entry.holder.rotation.y += dt * 3.1;
          entry.ring.rotation.z += dt * 2.2;
        }
      } else if (batch.age < 1.45) {
        const t = Math.min(1, (batch.age - 1.0) / 0.45);
        const ease = t * t;
        for (const entry of batch.entries) {
          entry.holder.position.set(
            THREE.MathUtils.lerp(entry.basePos.x, playerPos.x, ease),
            THREE.MathUtils.lerp(entry.basePos.y + 0.65, playerPos.y + 1.05, ease) +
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
    this.clearProjectiles();
    this.scene.remove(this.arenaGroup);
    this.scene.remove(this.bossGroup);
    this.scene.remove(this.telegraphMesh);
    this.rig.dispose();
    this.sigilTex.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
