import * as THREE from 'three';
import { BossHudSnapshot, BossPhase, BossStatus } from '../types/game';
import {
  ITACHI_BOSS_SPAWN,
  ITACHI_ARENA_CENTER,
  ITACHI_ARENA_FLOOR_Y,
  ITACHI_ARENA_RADIUS,
} from './itachiArena';
import { createItachiSusanooRig, ItachiRig } from './itachiModel';
import type { GojoDomainOverride } from './gojoVoidArena';

export const ITACHI_BOSS_MAX_HP = 1_000_000_000;
export const ITACHI_PHASE2_HP = 600_000_000;
export const ITACHI_PHASE3_HP = 250_000_000;
export const TOTSUKA_SWORD_DROP_RATE = 0.2;
export const ITACHI_RESPAWN_DELAY_SEC = 10;

export function rollTotsukaSwordDrop(
  rng: () => number = Math.random,
  luckMultiplier = 1,
): boolean {
  const safeLuck = Number.isFinite(luckMultiplier) && luckMultiplier > 1 ? luckMultiplier : 1;
  return rng() < Math.min(1, TOTSUKA_SWORD_DROP_RATE * safeLuck);
}

export interface ItachiBossCallbacks {
  onPlayerDamaged: (amount: number, labelAr: string) => void;
  onPlayerSlow?: (durationSec: number, speedMult: number) => void;
  onKnockbackPlayer?: (dir: THREE.Vector3, force: number) => void;
  onBurstVfx?: (pos: THREE.Vector3, colorHex: number, radius?: number) => void;
  onSlashVfx?: (pos: THREE.Vector3, yaw: number, colorHex: number) => void;
  onDefeated?: (pos: THREE.Vector3) => void;
  onRespawned?: () => void;
  onAudioEvent?: (kind: 'sword' | 'fire' | 'shield' | 'genjutsu' | 'clone' | 'impact') => void;
}

interface TotsukaWave {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  life: number;
}

interface AmaterasuPool {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
  life: number;
  tickTimer: number;
}

interface PhantomClone {
  group: THREE.Group;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  life: number;
  attackCooldown: number;
  dashTimer: number;
}

type ItachiMoveState =
  | 'idle'
  | 'stalk'
  | 'crow_feint'
  | 'totsuka_windup'
  | 'totsuka_slash'
  | 'yata_defense'
  | 'amaterasu_cast'
  | 'tsukuyomi_charge'
  | 'tsukuyomi_detonate'
  | 'clones_summon';

export class ItachiBoss {
  public readonly bossGroup = new THREE.Group();
  private readonly rig: ItachiRig;

  private readonly disposablesGeo: THREE.BufferGeometry[] = [];
  private readonly disposablesMat: THREE.Material[] = [];

  private readonly totsukaWaveGeo: THREE.TorusGeometry;
  private readonly totsukaWaveMat: THREE.MeshStandardMaterial;
  private readonly amaterasuPoolGeo: THREE.CircleGeometry;
  private readonly amaterasuPoolMat: THREE.MeshBasicMaterial;
  private readonly amaterasuRingGeo: THREE.RingGeometry;
  private readonly amaterasuRingMat: THREE.MeshBasicMaterial;

  private readonly telegraphMesh: THREE.Mesh;
  private readonly telegraphMat: THREE.MeshBasicMaterial;
  private readonly tsukuyomiDomeMesh: THREE.Mesh;
  private readonly tsukuyomiDomeMat: THREE.MeshBasicMaterial;
  private readonly yataBarrierDome: THREE.Mesh;
  private readonly yataBarrierMat: THREE.MeshBasicMaterial;

  private readonly cloneBodyGeo: THREE.CylinderGeometry;
  private readonly cloneHeadGeo: THREE.SphereGeometry;
  private readonly cloneEyeGeo: THREE.SphereGeometry;
  private readonly cloneBodyMat: THREE.MeshStandardMaterial;
  private readonly cloneRedMat: THREE.MeshStandardMaterial;

  private readonly totsukaWaves: TotsukaWave[] = [];
  private readonly amaterasuPools: AmaterasuPool[] = [];
  private readonly phantomClones: PhantomClone[] = [];

  private status: BossStatus = 'dormant';
  private phase: BossPhase = 1;
  private hp = ITACHI_BOSS_MAX_HP;
  private readonly maxHp = ITACHI_BOSS_MAX_HP;
  private readonly pos = new THREE.Vector3().copy(ITACHI_ARENA_BOSS_SPAWN);
  private yaw = 0;

  private state: ItachiMoveState = 'idle';
  private stateTimer = 0;
  private awakeningTimer = 0;
  private defeatedTimer = 0;
  private animTime = 0;
  private arenaActive = false;

  private yataDefenseTimer = 0;
  private yataReflectCooldown = 0;
  private crowFeintCooldown = 2.6;
  private totsukaCooldown = 1.4;
  private yataCooldown = 6.2;
  private amaterasuCooldown = 4.2;
  private tsukuyomiCooldown = 8.5;
  private clonesCooldown = 7.2;

  private rapidHitPressureCount = 0;
  private rapidHitDecayTimer = 0;
  private stepHitApplied = false;
  private activeAttackKind: 'totsuka' | 'amaterasu' | 'tsukuyomi' | 'clones' | 'yata' | 'none' = 'none';
  private attackPulse = 0;

  private warningAr: string | null = null;
  private warningTimer = 0;
  private phaseBannerAr: string | null = null;
  private phaseBannerTimer = 0;
  private entranceBannerActive = false;

  private domainOverride: GojoDomainOverride | null = null;

  private readonly prevPlayerPos = new THREE.Vector3();
  private readonly playerVelEst = new THREE.Vector3();
  private hasPrevPlayerPos = false;
  private readonly scratchDir = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {
    this.bossGroup.name = 'ItachiSusanooBoss';
    this.bossGroup.visible = false;
    this.scene.add(this.bossGroup);

    const regG = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposablesGeo.push(g);
      return g;
    };
    const regM = <T extends THREE.Material>(m: T): T => {
      this.disposablesMat.push(m);
      return m;
    };

    this.rig = createItachiSusanooRig({ variant: 'boss', scale: 1.0 });
    this.rig.setSusanooForm(true);
    this.bossGroup.add(this.rig.root);

    this.totsukaWaveGeo = regG(new THREE.TorusGeometry(1.65, 0.2, 8, 22, Math.PI * 0.9));
    this.totsukaWaveMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xff6b2c,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 2.6,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      }),
    );

    this.amaterasuPoolGeo = regG(new THREE.CircleGeometry(2.6, 24));
    this.amaterasuPoolMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x0b0204,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    this.amaterasuRingGeo = regG(new THREE.RingGeometry(2.25, 2.75, 24));
    this.amaterasuRingMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    this.telegraphMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.telegraphMesh = new THREE.Mesh(regG(new THREE.RingGeometry(0.4, 7.6, 36)), this.telegraphMat);
    this.telegraphMesh.rotation.x = -Math.PI / 2;
    this.telegraphMesh.visible = false;
    this.scene.add(this.telegraphMesh);

    this.tsukuyomiDomeMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0x991b1b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.tsukuyomiDomeMesh = new THREE.Mesh(regG(new THREE.SphereGeometry(8.2, 24, 18)), this.tsukuyomiDomeMat);
    this.tsukuyomiDomeMesh.visible = false;
    this.scene.add(this.tsukuyomiDomeMesh);

    this.yataBarrierMat = regM(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.yataBarrierDome = new THREE.Mesh(
      regG(new THREE.SphereGeometry(3.45, 20, 14, -Math.PI * 0.5, Math.PI, 0, Math.PI)),
      this.yataBarrierMat,
    );
    this.yataBarrierDome.position.set(0, 2.2, 0.8);
    this.yataBarrierDome.visible = false;
    this.bossGroup.add(this.yataBarrierDome);

    this.cloneBodyGeo = regG(new THREE.CylinderGeometry(0.28, 0.5, 1.48, 12));
    this.cloneHeadGeo = regG(new THREE.SphereGeometry(0.22, 12, 10));
    this.cloneEyeGeo = regG(new THREE.SphereGeometry(0.035, 6, 6));
    this.cloneBodyMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0x11070b,
        emissive: new THREE.Color(0x5c0a14),
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.88,
      }),
    );
    this.cloneRedMat = regM(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 2.3,
        toneMapped: false,
      }),
    );

    this.bossGroup.position.copy(this.pos);
  }

  public isAlive(): boolean {
    return this.status !== 'defeated';
  }

  public isFightable(inItachiArena: boolean): boolean {
    return this.arenaActive && inItachiArena && this.status !== 'defeated' && this.hp > 0;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public getYaw(): number {
    return this.yaw;
  }

  public getCombatPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.pos);
  }

  public getCombatRadius(): number {
    return 2.6;
  }

  public getStatus(): BossStatus {
    return this.status;
  }

  public isYataDefenseActive(): boolean {
    return this.yataDefenseTimer > 0;
  }

  public getActiveCloneCount(): number {
    return this.phantomClones.length;
  }

  public setArenaActive(active: boolean): void {
    this.arenaActive = active;
    this.bossGroup.visible = active && this.status !== 'defeated';
    if (!active) {
      this.clearTransients();
    }
  }

  public setDomainOverride(override: GojoDomainOverride | null): void {
    this.domainOverride = override;
  }

  public setCombatPoseForDomain(pos: THREE.Vector3, yaw: number): void {
    this.pos.copy(pos);
    this.yaw = yaw;
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
  }

  public startOfficialBattle(callbacks?: ItachiBossCallbacks): void {
    this.hp = this.maxHp;
    this.phase = 1;
    this.status = 'fighting';
    this.state = 'stalk';
    this.stateTimer = 0.55;
    this.awakeningTimer = 0;
    this.defeatedTimer = 0;
    this.yataDefenseTimer = 0;
    this.rapidHitPressureCount = 0;
    this.pos.copy(ITACHI_ARENA_BOSS_SPAWN);
    this.yaw = 0;
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    this.bossGroup.visible = this.arenaActive;
    this.rig.setSusanooForm(true);
    this.rig.setYataDefense(false);
    this.yataBarrierDome.visible = false;
    this.clearTransients();

    this.totsukaCooldown = 1.1;
    this.amaterasuCooldown = 3.2;
    this.clonesCooldown = 5.4;
    this.tsukuyomiCooldown = 7.5;
    this.yataCooldown = 6.0;
    this.crowFeintCooldown = 2.4;

    this.entranceBannerActive = true;
    this.phaseBannerAr = 'إيتاتشي أوتشيها · السوسانو القرمزي';
    this.phaseBannerTimer = 3.2;
    this.warningAr = 'احذر سيف توتسوكا ومرآة ياتا وأمانتيراسو!';
    this.warningTimer = 2.6;
    callbacks?.onBurstVfx?.(this.pos, 0xdc2626, 6.5);
    callbacks?.onAudioEvent?.('fire');
  }

  public resetForRetry(callbacks?: ItachiBossCallbacks): void {
    this.startOfficialBattle(callbacks);
  }

  private clearTransients(): void {
    for (const w of this.totsukaWaves) this.scene.remove(w.mesh);
    this.totsukaWaves.length = 0;
    for (const p of this.amaterasuPools) {
      this.scene.remove(p.mesh);
      this.scene.remove(p.ring);
    }
    this.amaterasuPools.length = 0;
    for (const c of this.phantomClones) this.scene.remove(c.group);
    this.phantomClones.length = 0;
    this.telegraphMesh.visible = false;
    this.tsukuyomiDomeMesh.visible = false;
    this.yataBarrierDome.visible = false;
  }

  public applyHit(
    rawDamage: number,
    attackerPos: THREE.Vector3,
    callbacks?: ItachiBossCallbacks,
  ): number {
    if (this.status === 'defeated' || this.hp <= 0) return 0;

    if (this.status === 'dormant') {
      this.startOfficialBattle(callbacks);
    }

    const baseDamage = Math.max(1, Math.round(rawDamage));
    let finalDamage = baseDamage;

    // Check Yata Mirror defense (blocks 80% frontal damage + reflects shockwave!)
    if (this.yataDefenseTimer > 0) {
      const toAttackerX = attackerPos.x - this.pos.x;
      const toAttackerZ = attackerPos.z - this.pos.z;
      const len = Math.hypot(toAttackerX, toAttackerZ) || 1;
      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const dot = (toAttackerX / len) * fwdX + (toAttackerZ / len) * fwdZ;

      if (dot > -0.15) {
        finalDamage = Math.max(1, Math.round(baseDamage * 0.2));
        this.warningAr = 'مرآة ياتا صدّت 80% من الهجوم! التَفّ من الخلف!';
        this.warningTimer = 1.6;
        callbacks?.onAudioEvent?.('shield');
        callbacks?.onBurstVfx?.(this.pos, 0xf97316, 4.2);

        if (this.yataReflectCooldown <= 0) {
          this.yataReflectCooldown = 0.85;
          const kbDir = new THREE.Vector3(toAttackerX / len, 0, toAttackerZ / len);
          callbacks?.onKnockbackPlayer?.(kbDir, 13.5);
          callbacks?.onPlayerDamaged(180, 'انعكاس مرآة ياتا!');
        }
      } else {
        this.warningAr = 'تم تجاوز مرآة ياتا بهجوم من الخلف!';
        this.warningTimer = 1.4;
      }
    }

    this.hp = Math.max(0, this.hp - finalDamage);
    this.rig.setHitFlash(1.0);

    // Also damage any nearby phantom clone in melee cleave
    for (let i = this.phantomClones.length - 1; i >= 0; i--) {
      const clone = this.phantomClones[i];
      if (clone.pos.distanceTo(attackerPos) < 4.5) {
        clone.hp -= finalDamage;
        if (clone.hp <= 0) {
          callbacks?.onBurstVfx?.(clone.pos, 0xdc2626, 2.5);
          callbacks?.onAudioEvent?.('clone');
          this.scene.remove(clone.group);
          this.phantomClones.splice(i, 1);
        }
      }
    }

    // Track sustained hit pressure to trigger smart Crow Feint or Yata Mirror defense
    this.rapidHitPressureCount++;
    this.rapidHitDecayTimer = 2.2;
    if (
      this.rapidHitPressureCount >= 4 &&
      this.hp > 0 &&
      this.state === 'stalk' &&
      this.yataDefenseTimer <= 0
    ) {
      this.rapidHitPressureCount = 0;
      if (this.yataCooldown <= 0) {
        this.enterYataDefense(callbacks);
      } else if (this.crowFeintCooldown <= 0) {
        this.triggerCrowFeint(attackerPos, callbacks);
      }
    }

    // Phase transitions
    if (this.phase === 1 && this.hp > 0 && this.hp <= ITACHI_PHASE2_HP) {
      this.phase = 2;
      this.phaseBannerAr = 'المرحلة 2 · اشتعال السوسانو القرمزي ونسخ الغربان!';
      this.phaseBannerTimer = 2.8;
      this.spawnPhantomClones(2, callbacks);
      callbacks?.onBurstVfx?.(this.pos, 0xef4444, 7.5);
      callbacks?.onAudioEvent?.('fire');
    } else if (this.phase < 3 && this.hp > 0 && this.hp <= ITACHI_PHASE3_HP) {
      this.phase = 3;
      this.phaseBannerAr = 'المرحلة النهائية · غضب التسوكيومي وسيف توتسوكا!';
      this.phaseBannerTimer = 3.0;
      this.enterYataDefense(callbacks);
      this.spawnPhantomClones(3, callbacks);
      callbacks?.onBurstVfx?.(this.pos, 0xff4500, 8.5);
      callbacks?.onAudioEvent?.('genjutsu');
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'defeated';
      this.defeatedTimer = ITACHI_RESPAWN_DELAY_SEC;
      this.yataDefenseTimer = 0;
      this.rig.setYataDefense(false);
      this.yataBarrierDome.visible = false;
      this.bossGroup.visible = false;
      this.clearTransients();
      this.phaseBannerAr = 'تمت هزيمة إيتاتشي أوتشيها — اقترب لاستخراج ظله (M+)!';
      this.phaseBannerTimer = 4.2;
      callbacks?.onBurstVfx?.(this.pos, 0xef4444, 9.0);
      callbacks?.onDefeated?.(this.pos.clone());
    }

    return finalDamage;
  }

  private getArenaCenterAndRadius(): { center: THREE.Vector3; floorY: number; radius: number } {
    if (this.domainOverride) {
      return {
        center: this.domainOverride.center,
        floorY: this.domainOverride.floorY,
        radius: this.domainOverride.radius,
      };
    }
    return {
      center: ITACHI_ARENA_CENTER,
      floorY: ITACHI_ARENA_FLOOR_Y,
      radius: ITACHI_ARENA_RADIUS,
    };
  }

  private clampToArena(v: THREE.Vector3): void {
    const { center, floorY, radius } = this.getArenaCenterAndRadius();
    const dx = v.x - center.x;
    const dz = v.z - center.z;
    const d = Math.hypot(dx, dz);
    const maxR = Math.max(4, radius - 2.2);
    if (d > maxR && d > 0.001) {
      v.x = center.x + (dx / d) * maxR;
      v.z = center.z + (dz / d) * maxR;
    }
    v.y = floorY;
  }

  private enterYataDefense(callbacks?: ItachiBossCallbacks): void {
    this.state = 'yata_defense';
    this.stateTimer = 2.6;
    this.yataDefenseTimer = 2.6;
    this.yataCooldown = this.phase === 3 ? 6.4 : 8.5;
    this.activeAttackKind = 'yata';
    this.rig.setYataDefense(true);
    this.yataBarrierDome.visible = true;
    this.warningAr = 'مرآة ياتا للدفاع مفعّلة — التَفّ خلفه أو تحمّل الانعكاس!';
    this.warningTimer = 2.1;
    callbacks?.onAudioEvent?.('shield');
    callbacks?.onBurstVfx?.(this.pos, 0xf97316, 4.5);
  }

  private triggerCrowFeint(playerPos: THREE.Vector3, callbacks?: ItachiBossCallbacks): void {
    this.crowFeintCooldown = this.phase >= 2 ? 3.2 : 4.5;
    this.state = 'crow_feint';
    this.stateTimer = 0.42;
    this.activeAttackKind = 'clones';
    callbacks?.onBurstVfx?.(this.pos, 0x991b1b, 3.6);
    callbacks?.onAudioEvent?.('clone');

    // Blink smartly to flanking/behind angle around player
    const toBossAngle = Math.atan2(this.pos.x - playerPos.x, this.pos.z - playerPos.z);
    const flankAngle = toBossAngle + (Math.random() < 0.5 ? 1 : -1) * (Math.PI * 0.68);
    this.pos.set(
      playerPos.x + Math.sin(flankAngle) * 7.2,
      this.pos.y,
      playerPos.z + Math.cos(flankAngle) * 7.2,
    );
    this.clampToArena(this.pos);
    this.yaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    callbacks?.onBurstVfx?.(this.pos, 0xdc2626, 3.2);
  }

  private spawnPhantomClones(count: number, callbacks?: ItachiBossCallbacks): void {
    const { floorY } = this.getArenaCenterAndRadius();
    while (this.phantomClones.length >= 4) {
      const oldest = this.phantomClones.shift();
      if (oldest) this.scene.remove(oldest.group);
    }
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.cloneBodyGeo, this.cloneBodyMat);
      body.position.y = 0.78;
      const head = new THREE.Mesh(this.cloneHeadGeo, this.cloneBodyMat);
      head.position.y = 1.68;
      const eyeL = new THREE.Mesh(this.cloneEyeGeo, this.cloneRedMat);
      eyeL.position.set(-0.07, 1.7, 0.2);
      const eyeR = new THREE.Mesh(this.cloneEyeGeo, this.cloneRedMat);
      eyeR.position.set(0.07, 1.7, 0.2);
      g.add(body, head, eyeL, eyeR);

      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.6;
      const spawnPos = new THREE.Vector3(
        this.pos.x + Math.cos(angle) * 4.5,
        floorY,
        this.pos.z + Math.sin(angle) * 4.5,
      );
      this.clampToArena(spawnPos);
      g.position.copy(spawnPos);
      this.scene.add(g);

      this.phantomClones.push({
        group: g,
        pos: spawnPos,
        yaw: 0,
        hp: 12_000_000,
        life: 9.0,
        attackCooldown: 0.9 + i * 0.35,
        dashTimer: 0,
      });
      callbacks?.onBurstVfx?.(spawnPos, 0x991b1b, 2.2);
    }
  }

  private spawnTotsukaWaves(playerPos: THREE.Vector3, callbacks?: ItachiBossCallbacks): void {
    const baseYaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
    const spreadAngles = this.phase >= 2 ? [-0.34, 0, 0.34] : [-0.22, 0.22];
    for (const offset of spreadAngles) {
      const a = baseYaw + offset;
      const wave = new THREE.Mesh(this.totsukaWaveGeo, this.totsukaWaveMat);
      wave.position.set(this.pos.x + Math.sin(a) * 2.2, this.pos.y + 1.85, this.pos.z + Math.cos(a) * 2.2);
      wave.rotation.y = a;
      wave.rotation.x = Math.PI * 0.14;
      this.scene.add(wave);

      this.totsukaWaves.push({
        mesh: wave,
        pos: wave.position.clone(),
        vel: new THREE.Vector3(Math.sin(a) * 23, 0, Math.cos(a) * 23),
        radius: 2.35,
        damage: this.phase === 3 ? 280 : 210,
        life: 1.85,
      });
    }
    callbacks?.onSlashVfx?.(this.pos, baseYaw, 0xff5a1f);
    callbacks?.onAudioEvent?.('sword');
  }

  private spawnAmaterasuPools(playerPos: THREE.Vector3, callbacks?: ItachiBossCallbacks): void {
    const { floorY } = this.getArenaCenterAndRadius();
    const predicted = this.scratchVec
      .copy(playerPos)
      .addScaledVector(this.playerVelEst, 0.42);
    const offsets = [
      { x: 0, z: 0 },
      { x: 3.4, z: -2.2 },
      { x: -3.2, z: 2.4 },
    ];
    for (const off of offsets) {
      const p = new THREE.Vector3(predicted.x + off.x, floorY + 0.05, predicted.z + off.z);
      this.clampToArena(p);
      p.y = floorY + 0.05;

      const mesh = new THREE.Mesh(this.amaterasuPoolGeo, this.amaterasuPoolMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.copy(p);
      const ring = new THREE.Mesh(this.amaterasuRingGeo, this.amaterasuRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.015, p.z);
      this.scene.add(mesh, ring);

      this.amaterasuPools.push({
        mesh,
        ring,
        pos: p,
        radius: 2.65,
        life: 4.8,
        tickTimer: 0.25,
      });
      callbacks?.onBurstVfx?.(p, 0x111111, 2.8);
    }
    callbacks?.onAudioEvent?.('fire');
  }

  public update(
    dt: number,
    inItachiArena: boolean,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    playerMaxHp: number,
    callbacks: ItachiBossCallbacks,
  ): void {
    if (!this.arenaActive || !inItachiArena) return;

    this.animTime += dt;
    if (this.warningTimer > 0) {
      this.warningTimer = Math.max(0, this.warningTimer - dt);
      if (this.warningTimer <= 0) this.warningAr = null;
    }
    if (this.phaseBannerTimer > 0) {
      this.phaseBannerTimer = Math.max(0, this.phaseBannerTimer - dt);
      if (this.phaseBannerTimer <= 0) {
        this.phaseBannerAr = null;
        this.entranceBannerActive = false;
      }
    }

    if (this.hasPrevPlayerPos && dt > 0.001) {
      this.playerVelEst
        .subVectors(playerPos, this.prevPlayerPos)
        .divideScalar(dt)
        .clampLength(0, 14);
    }
    this.prevPlayerPos.copy(playerPos);
    this.hasPrevPlayerPos = true;

    if (this.status === 'defeated') {
      this.defeatedTimer -= dt;
      if (this.defeatedTimer <= 0) {
        this.startOfficialBattle(callbacks);
        callbacks.onRespawned?.();
      }
      return;
    }

    if (this.status === 'dormant') {
      this.startOfficialBattle(callbacks);
    }

    if (this.rapidHitDecayTimer > 0) {
      this.rapidHitDecayTimer -= dt;
      if (this.rapidHitDecayTimer <= 0) this.rapidHitPressureCount = 0;
    }

    this.yataReflectCooldown = Math.max(0, this.yataReflectCooldown - dt);
    this.crowFeintCooldown = Math.max(0, this.crowFeintCooldown - dt);
    this.totsukaCooldown = Math.max(0, this.totsukaCooldown - dt);
    this.yataCooldown = Math.max(0, this.yataCooldown - dt);
    this.amaterasuCooldown = Math.max(0, this.amaterasuCooldown - dt);
    this.tsukuyomiCooldown = Math.max(0, this.tsukuyomiCooldown - dt);
    this.clonesCooldown = Math.max(0, this.clonesCooldown - dt);

    if (this.yataDefenseTimer > 0) {
      this.yataDefenseTimer = Math.max(0, this.yataDefenseTimer - dt);
      if (this.yataDefenseTimer <= 0) {
        this.rig.setYataDefense(false);
        this.yataBarrierDome.visible = false;
      }
    }

    const toPlayerX = playerPos.x - this.pos.x;
    const toPlayerZ = playerPos.z - this.pos.z;
    const dist = Math.hypot(toPlayerX, toPlayerZ);
    const desiredYaw = Math.atan2(toPlayerX, toPlayerZ);
    const speedScale = this.phase === 3 ? 1.32 : this.phase === 2 ? 1.16 : 1.0;

    let isMoving = false;
    this.attackPulse = 0;

    if (playerAlive) {
      this.stateTimer -= dt;
      switch (this.state) {
        case 'idle':
        case 'stalk': {
          this.activeAttackKind = 'none';
          this.yaw = desiredYaw;
          if (dist > 4.2) {
            isMoving = true;
            const moveSpd = 9.8 * speedScale;
            this.pos.x += (toPlayerX / Math.max(0.01, dist)) * moveSpd * dt;
            this.pos.z += (toPlayerZ / Math.max(0.01, dist)) * moveSpd * dt;
            this.clampToArena(this.pos);
          }

          if (this.stateTimer <= 0) {
            if (this.tsukuyomiCooldown <= 0 && dist < 11.5) {
              this.state = 'tsukuyomi_charge';
              this.stateTimer = 1.1;
              this.tsukuyomiCooldown = this.phase === 3 ? 9.5 : 12.0;
              this.stepHitApplied = false;
              this.activeAttackKind = 'tsukuyomi';
              this.warningAr = 'تسوكيومي قادم! ابتعد عن الدائرة القرمزية!';
              this.warningTimer = 1.6;
              this.telegraphMesh.visible = true;
              this.telegraphMesh.position.set(this.pos.x, this.pos.y + 0.08, this.pos.z);
              callbacks.onAudioEvent?.('genjutsu');
            } else if (this.amaterasuCooldown <= 0) {
              this.state = 'amaterasu_cast';
              this.stateTimer = 0.65;
              this.amaterasuCooldown = this.phase === 3 ? 5.0 : 6.8;
              this.stepHitApplied = false;
              this.activeAttackKind = 'amaterasu';
              this.warningAr = 'الأمانتيراسو — لهب أسود لا ينطفئ!';
              this.warningTimer = 1.6;
            } else if (this.clonesCooldown <= 0 && this.phantomClones.length === 0) {
              this.state = 'clones_summon';
              this.stateTimer = 0.65;
              this.clonesCooldown = this.phase === 3 ? 8.5 : 11.0;
              this.stepHitApplied = false;
              this.activeAttackKind = 'clones';
              this.warningAr = 'نسخ الغربان الوهمية تحيط بك!';
              this.warningTimer = 1.8;
            } else if (this.yataCooldown <= 0 && dist < 6.5 && Math.random() < 0.45) {
              this.enterYataDefense(callbacks);
            } else if (this.totsukaCooldown <= 0) {
              this.state = 'totsuka_windup';
              this.stateTimer = 0.42;
              this.totsukaCooldown = this.phase === 3 ? 1.9 : 2.5;
              this.stepHitApplied = false;
              this.activeAttackKind = 'totsuka';
            } else {
              this.stateTimer = 0.35;
            }
          }
          break;
        }

        case 'crow_feint': {
          this.attackPulse = 0.4;
          if (this.stateTimer <= 0) {
            this.state = 'totsuka_windup';
            this.stateTimer = 0.34;
            this.stepHitApplied = false;
            this.activeAttackKind = 'totsuka';
          }
          break;
        }

        case 'totsuka_windup': {
          this.yaw = desiredYaw;
          this.attackPulse = 0.25;
          if (this.stateTimer <= 0) {
            this.state = 'totsuka_slash';
            this.stateTimer = 0.44;
            this.stepHitApplied = false;
          }
          break;
        }

        case 'totsuka_slash': {
          this.attackPulse = Math.max(0, 1 - this.stateTimer / 0.44);
          if (!this.stepHitApplied && this.stateTimer < 0.32) {
            this.stepHitApplied = true;
            this.spawnTotsukaWaves(playerPos, callbacks);
            if (dist <= 6.2) {
              const dmg = Math.max(160, Math.round(playerMaxHp * (this.phase === 3 ? 0.22 : 0.16)));
              callbacks.onPlayerDamaged(dmg, 'ضربة سيف توتسوكا!');
              this.scratchDir.set(toPlayerX, 0, toPlayerZ).normalize();
              callbacks.onKnockbackPlayer?.(this.scratchDir, 9.5);
            }
          }
          if (this.stateTimer <= 0) {
            this.state = 'stalk';
            this.stateTimer = 0.48;
          }
          break;
        }

        case 'yata_defense': {
          this.yaw = desiredYaw;
          this.activeAttackKind = 'yata';
          if (this.stateTimer <= 0) {
            this.state = 'stalk';
            this.stateTimer = 0.45;
          }
          break;
        }

        case 'amaterasu_cast': {
          this.yaw = desiredYaw;
          this.attackPulse = 0.7;
          if (!this.stepHitApplied && this.stateTimer < 0.38) {
            this.stepHitApplied = true;
            this.spawnAmaterasuPools(playerPos, callbacks);
          }
          if (this.stateTimer <= 0) {
            this.state = 'stalk';
            this.stateTimer = 0.52;
          }
          break;
        }

        case 'tsukuyomi_charge': {
          this.attackPulse = 0.45;
          const p = 1 - Math.max(0, this.stateTimer) / 1.1;
          this.telegraphMesh.visible = true;
          this.telegraphMesh.position.set(this.pos.x, this.pos.y + 0.08, this.pos.z);
          this.telegraphMat.opacity = 0.3 + Math.sin(p * Math.PI * 6) * 0.25;
          if (this.stateTimer <= 0) {
            this.state = 'tsukuyomi_detonate';
            this.stateTimer = 0.65;
            this.stepHitApplied = false;
            this.telegraphMesh.visible = false;
            this.tsukuyomiDomeMesh.visible = true;
            this.tsukuyomiDomeMesh.position.set(this.pos.x, this.pos.y + 0.5, this.pos.z);
          }
          break;
        }

        case 'tsukuyomi_detonate': {
          const p = Math.max(0, this.stateTimer) / 0.65;
          this.tsukuyomiDomeMat.opacity = p * 0.46;
          this.tsukuyomiDomeMesh.scale.setScalar(1.0 + (1 - p) * 0.42);
          this.attackPulse = 1 - p;
          if (!this.stepHitApplied) {
            this.stepHitApplied = true;
            callbacks.onBurstVfx?.(this.pos, 0x991b1b, 8.2);
            callbacks.onAudioEvent?.('genjutsu');
            if (dist <= 8.6) {
              const dmg = Math.max(220, Math.round(playerMaxHp * (this.phase === 3 ? 0.28 : 0.21)));
              callbacks.onPlayerDamaged(dmg, 'تسوكيومي — وهم القمر القرمزي!');
              callbacks.onPlayerSlow?.(2.4, 0.56);
            }
          }
          if (this.stateTimer <= 0) {
            this.tsukuyomiDomeMesh.visible = false;
            this.state = 'stalk';
            this.stateTimer = 0.55;
          }
          break;
        }

        case 'clones_summon': {
          this.attackPulse = 0.6;
          if (!this.stepHitApplied && this.stateTimer < 0.4) {
            this.stepHitApplied = true;
            this.spawnPhantomClones(this.phase === 3 ? 3 : 2, callbacks);
            callbacks.onAudioEvent?.('clone');
          }
          if (this.stateTimer <= 0) {
            this.state = 'stalk';
            this.stateTimer = 0.45;
          }
          break;
        }
      }
    }

    // Update Totsuka sealing projectile waves
    for (let i = this.totsukaWaves.length - 1; i >= 0; i--) {
      const w = this.totsukaWaves[i];
      w.life -= dt;
      w.pos.addScaledVector(w.vel, dt);
      w.mesh.position.copy(w.pos);
      if (playerAlive && w.pos.distanceTo(playerPos) < w.radius) {
        callbacks.onPlayerDamaged(w.damage, 'موجة ختم سيف توتسوكا!');
        callbacks.onBurstVfx?.(w.pos, 0xff5a1f, 2.4);
        w.life = 0;
      }
      if (w.life <= 0) {
        this.scene.remove(w.mesh);
        this.totsukaWaves.splice(i, 1);
      }
    }

    // Update Amaterasu burning flame pools
    for (let i = this.amaterasuPools.length - 1; i >= 0; i--) {
      const pool = this.amaterasuPools[i];
      pool.life -= dt;
      pool.tickTimer -= dt;
      pool.ring.rotation.z = this.animTime * 2.2;
      if (playerAlive && pool.tickTimer <= 0) {
        pool.tickTimer = 0.55;
        const dPool = Math.hypot(playerPos.x - pool.pos.x, playerPos.z - pool.pos.z);
        if (dPool <= pool.radius) {
          callbacks.onPlayerDamaged(
            Math.max(85, Math.round(playerMaxHp * 0.08)),
            'حرق الأمانتيراسو!',
          );
        }
      }
      if (pool.life <= 0) {
        this.scene.remove(pool.mesh);
        this.scene.remove(pool.ring);
        this.amaterasuPools.splice(i, 1);
      }
    }

    // Update Phantom Crow Clones
    for (let i = this.phantomClones.length - 1; i >= 0; i--) {
      const clone = this.phantomClones[i];
      clone.life -= dt;
      clone.attackCooldown -= dt;
      const cdx = playerPos.x - clone.pos.x;
      const cdz = playerPos.z - clone.pos.z;
      const cDist = Math.hypot(cdx, cdz);
      if (cDist > 1.8) {
        const cSpd = 10.6;
        clone.pos.x += (cdx / cDist) * cSpd * dt;
        clone.pos.z += (cdz / cDist) * cSpd * dt;
        this.clampToArena(clone.pos);
        clone.yaw = Math.atan2(cdx, cdz);
      }
      clone.group.position.copy(clone.pos);
      clone.group.rotation.y = clone.yaw;

      if (playerAlive && cDist < 2.25 && clone.attackCooldown <= 0) {
        clone.attackCooldown = 1.65;
        callbacks.onPlayerDamaged(125, 'هجوم النسخة الوهمية لإيتاتشي!');
        callbacks.onBurstVfx?.(clone.pos, 0x991b1b, 1.8);
      }
      if (clone.life <= 0) {
        callbacks.onBurstVfx?.(clone.pos, 0x991b1b, 1.8);
        this.scene.remove(clone.group);
        this.phantomClones.splice(i, 1);
      }
    }

    this.bossGroup.position.copy(this.pos);
    this.bossGroup.rotation.y = this.yaw;
    this.rig.updateAnimation(dt, this.animTime, {
      isMoving,
      attackPulse: this.attackPulse,
      attackKind: this.activeAttackKind,
      yataActive: this.yataDefenseTimer > 0,
    });
  }

  public getHudSnapshot(): BossHudSnapshot | null {
    if (!this.arenaActive) return null;
    return {
      bossId: 'itachi-boss',
      status: this.status,
      nameEn: 'ITACHI UCHIHA · CRIMSON SUSANOO',
      nameAr: 'إيتاتشي أوتشيها · السوسانو القرمزي',
      rankBadge: 'M+ BOSS',
      hp: this.hp,
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabelAr:
        this.phase === 3
          ? 'المرحلة 3 · تسوكيومي القمر القرمزي'
          : this.phase === 2
            ? 'المرحلة 2 · اشتعال السوسانو والنسخ'
            : 'المرحلة 1 · سيف توتسوكا ومرآة ياتا',
      warningAr: this.warningAr,
      phaseBannerAr: this.phaseBannerAr,
      entranceBannerActive: this.entranceBannerActive,
      isEnraged: this.phase === 3,
      minionsAlive: this.phantomClones.length,
      gateLocked: false,
      exitUnlocked: true,
    };
  }

  public dispose(): void {
    this.clearTransients();
    this.scene.remove(this.telegraphMesh);
    this.scene.remove(this.tsukuyomiDomeMesh);
    this.scene.remove(this.bossGroup);
    this.rig.dispose();
    for (const g of this.disposablesGeo) g.dispose();
    for (const m of this.disposablesMat) m.dispose();
  }
}
