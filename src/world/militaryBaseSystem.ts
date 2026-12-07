import * as THREE from 'three';
import {
  ActivePromptInfo,
  MilitaryBaseHudSnapshot,
  MilitaryBaseSaveState,
  MilitaryBuildingHealthState,
  MilitaryBuildingId,
  MilitaryDefenseSystemId,
  MilitaryEventLogEntry,
  MilitaryGearId,
  MilitaryLogCategory,
  MilitaryMissileId,
  MilitaryPostId,
  MilitaryShadowAssignment,
  MilitarySoldierState,
  MilitaryTargetRegionId,
  MilitaryWeaponId,
  ShadowCompanion,
} from '../types/game';
import { MaterialLibrary } from './materials';
import { buildMilitaryBaseCompound, BuiltMilitaryBase } from './militaryBaseBuilder';
import {
  createDefaultMilitaryBaseState,
  getMilitaryRankSpec,
  getSoldierXpForNextLevel,
  MILITARY_ARMORY_TERMINAL_POS,
  MILITARY_BASE_BOUNDS,
  MILITARY_BASE_GATE_POS,
  MILITARY_COMMAND_ROOM_POS,
  MILITARY_DEFENSE_SYSTEMS_CATALOG,
  MILITARY_GEAR_CATALOG,
  MILITARY_MISSILES_CATALOG,
  MILITARY_POST_ANCHORS,
  MILITARY_SILO_POSITIONS,
  MILITARY_TRAINING_YARD_POS,
  MILITARY_WEAPONS_CATALOG,
  normalizeMilitaryBaseState,
  resolveMilitaryRankForLevel,
} from './militaryBaseData';
import { CollisionWorld } from './physics';

export interface MilitaryHostileTarget {
  id: string;
  x: number;
  y: number;
  z: number;
  damagePerSec: number;
}

export interface MilitarySystemCallbacks {
  onMissileLaunchSfx: (orbital: boolean) => void;
  onMissileExplosionSfx: (heavy: boolean) => void;
  onAlarmSirenSfx: () => void;
  onTerminalBeepSfx: () => void;
  onCameraShake: (intensity: number) => void;
  onExplosionVfx: (pos: THREE.Vector3, colorHex: number, radius: number) => void;
  onDamageHostile: (targetId: string, damage: number) => boolean; // returns true if killed
  onDamageConquestTarget: (damage: number) => void;
  onToast: (messageAr: string) => void;
  onStateDirty: (immediateCloud?: boolean) => void;
}

interface SoldierRig {
  soldierId: string;
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  gunMesh: THREE.Mesh;
  armorMesh: THREE.Mesh;
  muzzleFlash: THREE.Mesh;
  attackCooldown: number;
  flashTimer: number;
  patrolPhase: number;
}

interface ShadowPostRig {
  shadowId: string;
  root: THREE.Group;
  coreMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
}

interface ActiveMissileProjectile {
  active: boolean;
  isIncomingEnemy: boolean;
  isInterceptor: boolean;
  missileId: MilitaryMissileId;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  peakY: number;
  progress: number;
  duration: number;
  colorHex: number;
  damage: number;
  blastRadius: number;
  targetRegionId?: MilitaryTargetRegionId;
  targetBuildingId?: MilitaryBuildingId;
  hostileTargetId?: string;
  mesh: THREE.Group;
  puffAccum: number;
}

interface SmokeTrailPuff {
  active: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
  velY: number;
}

const _tmpVec = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();

function formatClockSimple(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export class MilitaryBaseSystem {
  public readonly root = new THREE.Group();
  private readonly compound: BuiltMilitaryBase;
  private readonly callbacks: MilitarySystemCallbacks;
  private state: MilitaryBaseSaveState;

  private readonly soldierRigs = new Map<string, SoldierRig>();
  private readonly shadowRigs = new Map<string, ShadowPostRig>();
  private readonly missiles: ActiveMissileProjectile[] = [];
  private readonly trailPuffs: SmokeTrailPuff[] = [];
  private readonly siloTimers: [number, number, number] = [0, 0, 0];
  private nextSiloIdx = 0;

  private gateOpenRatio = 1;
  private gateOpenHoldTimer = 0;
  private hudDirty = true;
  private sirenCooldown = 0;
  private defenseEngageAccum = 0;
  private autoTrainSaveAccum = 0;

  // Shared geometries for soldier/missile/trail pooling
  private readonly soldierBodyGeo = new THREE.BoxGeometry(0.46, 0.72, 0.28);
  private readonly soldierHeadGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  private readonly soldierLegGeo = new THREE.BoxGeometry(0.18, 0.62, 0.2);
  private readonly soldierGunGeo = new THREE.BoxGeometry(0.12, 0.14, 0.72);
  private readonly flashGeo = new THREE.SphereGeometry(0.16, 6, 5);
  private readonly puffGeo = new THREE.SphereGeometry(0.38, 6, 5);
  private readonly missileBodyGeo = new THREE.CylinderGeometry(0.16, 0.2, 1.35, 8);
  private readonly missileConeGeo = new THREE.ConeGeometry(0.18, 0.48, 8);

  constructor(
    materials: MaterialLibrary,
    physics: CollisionWorld,
    callbacks: MilitarySystemCallbacks,
    initialState?: Partial<MilitaryBaseSaveState> | null,
  ) {
    this.root.name = 'MilitaryBaseSystemRoot';
    this.callbacks = callbacks;
    this.state = initialState
      ? normalizeMilitaryBaseState(initialState)
      : createDefaultMilitaryBaseState();

    this.compound = buildMilitaryBaseCompound(materials, physics);
    this.root.add(this.compound.root);

    this.initProjectilePools();
    this.rebuildSoldierRigs();
  }

  private initProjectilePools(): void {
    for (let i = 0; i < 18; i++) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        this.missileBodyGeo,
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 }),
      );
      body.rotation.x = Math.PI / 2;
      const cone = new THREE.Mesh(
        this.missileConeGeo,
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.z = 0.85;
      const thruster = new THREE.Mesh(
        this.flashGeo,
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      thruster.position.z = -0.8;
      thruster.scale.setScalar(1.4);
      grp.add(body, cone, thruster);
      grp.visible = false;
      this.root.add(grp);

      this.missiles.push({
        active: false,
        isIncomingEnemy: false,
        isInterceptor: false,
        missileId: 'viper-tac',
        startPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
        peakY: 28,
        progress: 0,
        duration: 2,
        colorHex: 0xf97316,
        damage: 900,
        blastRadius: 10,
        mesh: grp,
        puffAccum: 0,
      });
    }

    for (let i = 0; i < 72; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.trailPuffs.push({ active: false, life: 0, maxLife: 0.5, mesh, velY: 0.8 });
    }
  }

  public loadState(raw?: Partial<MilitaryBaseSaveState> | null): void {
    this.state = raw ? normalizeMilitaryBaseState(raw) : createDefaultMilitaryBaseState();
    for (const m of this.missiles) {
      m.active = false;
      m.mesh.visible = false;
    }
    this.rebuildSoldierRigs();
    this.hudDirty = true;
  }

  public exportState(): MilitaryBaseSaveState {
    return normalizeMilitaryBaseState({
      ...this.state,
      depot: {
        weapons: { ...this.state.depot.weapons },
        gear: { ...this.state.depot.gear },
        missiles: { ...this.state.depot.missiles },
        defenses: { ...this.state.depot.defenses },
      },
      soldiers: this.state.soldiers.map((s) => ({ ...s })),
      shadowAssignments: this.state.shadowAssignments.map((sa) => ({ ...sa })),
      buildings: this.state.buildings.map((b) => ({ ...b })),
      targets: this.state.targets.map((t) => ({ ...t })),
      logs: this.state.logs.map((l) => ({ ...l })),
    });
  }

  public consumeHudDirty(): boolean {
    const d = this.hudDirty;
    this.hudDirty = false;
    return d;
  }

  public isPointInsideBase(x: number, z: number): boolean {
    return (
      x >= MILITARY_BASE_BOUNDS.minX &&
      x <= MILITARY_BASE_BOUNDS.maxX &&
      z >= MILITARY_BASE_BOUNDS.minZ &&
      z <= MILITARY_BASE_BOUNDS.maxZ
    );
  }

  public isPointInsideCommandRoom(x: number, z: number): boolean {
    return (
      x >= MILITARY_COMMAND_ROOM_POS.minX &&
      x <= MILITARY_COMMAND_ROOM_POS.maxX &&
      z >= MILITARY_COMMAND_ROOM_POS.minZ &&
      z <= MILITARY_COMMAND_ROOM_POS.maxZ
    );
  }

  public isEmergencyEvacuationActive(): { active: boolean; reasonAr: string | null } {
    const active = this.state.alarmActive && this.state.evacuationActive;
    return {
      active,
      reasonAr: active
        ? (this.state.alarmReasonAr ?? 'إنذار عسكري في القاعدة — إخلاء السكان إلى الملاجئ!')
        : null,
    };
  }

  public getNearestPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const distCmd = Math.hypot(
      playerPos.x - MILITARY_COMMAND_ROOM_POS.x,
      playerPos.z - MILITARY_COMMAND_ROOM_POS.z,
    );
    if (distCmd <= 4.6) {
      return {
        id: 'military-command-table',
        kind: 'military_command_room',
        labelAr: 'اضغط F · فتح طاولة غرفة القيادة العسكرية',
        sublabelAr: 'الخريطة الاستراتيجية · الجنود · القذائف · الأضرار',
      };
    }

    const distArmory = Math.hypot(
      playerPos.x - MILITARY_ARMORY_TERMINAL_POS.x,
      playerPos.z - MILITARY_ARMORY_TERMINAL_POS.z,
    );
    if (distArmory <= 3.8) {
      return {
        id: 'military-armory-shop',
        kind: 'military_armory_shop',
        labelAr: 'اضغط F · المتجر والمستودع العسكري',
        sublabelAr: 'شراء الأسلحة والعتاد والقذائف والدفاعات',
      };
    }

    const distYard = Math.hypot(
      playerPos.x - MILITARY_TRAINING_YARD_POS.x,
      playerPos.z - MILITARY_TRAINING_YARD_POS.z,
    );
    if (distYard <= 3.8) {
      return {
        id: 'military-training-yard',
        kind: 'military_training_yard',
        labelAr: 'اضغط F · ساحة التجنيد والتدريب العسكري',
        sublabelAr: 'تجنيد سكان RAW CITY وإدارة الرتب والتدريب',
      };
    }

    const distGate = Math.hypot(
      playerPos.x - MILITARY_BASE_GATE_POS.x,
      playerPos.z - MILITARY_BASE_GATE_POS.z,
    );
    if (distGate <= 4.2) {
      return {
        id: 'military-base-gate',
        kind: 'military_base_gate',
        labelAr: this.state.gateLocked
          ? 'اضغط F · فتح بوابة القاعدة العسكرية المدرعة'
          : 'اضغط F · قفل/إدارة بوابة القاعدة العسكرية',
        sublabelAr: `الجنود الأحياء: ${this.getAliveSoldiers().length} · قوة القاعدة: ${this.computeTotalForcePower()}`,
      };
    }

    return null;
  }

  public toggleGateLock(): boolean {
    this.state.gateLocked = !this.state.gateLocked;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'alarm',
      this.state.gateLocked ? 'إغلاق البوابة المدرعة' : 'فتح بوابة القاعدة',
      this.state.gateLocked
        ? 'تم تأمين البوابة الرئيسية بقفل الطوارئ.'
        : 'تم فتح البوابة الرئيسية لحركة الدوريات.',
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return this.state.gateLocked;
  }

  public setAutoDefenseEnabled(enabled: boolean): void {
    this.state.autoDefenseEnabled = enabled;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  public setAutoInterceptMissiles(enabled: boolean): void {
    this.state.autoInterceptMissiles = enabled;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  public selectTargetRegion(targetId: MilitaryTargetRegionId): void {
    if (!this.state.targets.some((t) => t.id === targetId)) return;
    this.state.selectedTargetId = targetId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
  }

  public selectMissileType(missileId: MilitaryMissileId): void {
    if (!(missileId in MILITARY_MISSILES_CATALOG)) return;
    this.state.selectedMissileId = missileId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
  }

  private appendLog(
    category: MilitaryLogCategory,
    titleAr: string,
    detailAr: string,
    nowMs = Date.now(),
  ): void {
    const seq = this.state.eventSeq++;
    const entry: MilitaryEventLogEntry = {
      id: `mil-log-${seq}`,
      seq,
      timestampMs: nowMs,
      clockLabel: formatClockSimple(nowMs),
      category,
      titleAr,
      detailAr,
    };
    this.state.logs.push(entry);
    if (this.state.logs.length > 45) {
      this.state.logs.splice(0, this.state.logs.length - 45);
    }
  }

  public getAliveSoldiers(): MilitarySoldierState[] {
    return this.state.soldiers.filter((s) => s.alive && s.hp > 0);
  }

  public isCitizenRecruited(citizenId: string): boolean {
    return this.state.soldiers.some((s) => s.alive && s.recruitedCitizenId === citizenId);
  }

  public computeTotalForcePower(): number {
    let power = 0;
    for (const s of this.state.soldiers) {
      if (!s.alive) continue;
      const rankSpec = getMilitaryRankSpec(s.rank);
      const weapon = MILITARY_WEAPONS_CATALOG[s.weaponId];
      const gear = MILITARY_GEAR_CATALOG[s.gearId];
      power += Math.round((weapon.attackBonus + gear.defenseBonus * 2 + s.level * 12) * rankSpec.powerMultiplier);
    }
    power += this.state.shadowAssignments.length * 420;
    power += this.state.depot.defenses['auto-turret-mk1'] * 20;
    power += this.state.depot.defenses['sam-interceptor'] * 35;
    return power;
  }

  /**
   * Purchases weapons, soldier gear, missiles, or defense systems for the military depot.
   */
  public buyStockItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    quantity: number,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const qty = Math.max(1, Math.min(50, Math.floor(quantity)));
    let unitPrice = 0;
    let itemNameAr = '';

    if (kind === 'weapon' && id in MILITARY_WEAPONS_CATALOG) {
      const spec = MILITARY_WEAPONS_CATALOG[id as MilitaryWeaponId];
      unitPrice = spec.price;
      itemNameAr = spec.nameAr;
    } else if (kind === 'gear' && id in MILITARY_GEAR_CATALOG) {
      const spec = MILITARY_GEAR_CATALOG[id as MilitaryGearId];
      unitPrice = spec.price;
      itemNameAr = spec.nameAr;
    } else if (kind === 'missile' && id in MILITARY_MISSILES_CATALOG) {
      const spec = MILITARY_MISSILES_CATALOG[id as MilitaryMissileId];
      unitPrice = spec.price;
      itemNameAr = spec.nameAr;
    } else if (kind === 'defense' && id in MILITARY_DEFENSE_SYSTEMS_CATALOG) {
      const spec = MILITARY_DEFENSE_SYSTEMS_CATALOG[id as MilitaryDefenseSystemId];
      unitPrice = spec.price;
      itemNameAr = spec.nameAr;
    } else {
      return { ok: false, cost: 0, messageAr: 'عنصر عسكري غير معروف' };
    }

    const totalCost = unitPrice * qty;
    if (!hasInfiniteCoins && playerCoins < totalCost) {
      return {
        ok: false,
        cost: 0,
        messageAr: `الرصيد غير كافٍ! المطلوب ${totalCost.toLocaleString()} عملة.`,
      };
    }

    let addedAmount = qty;
    if (kind === 'weapon') {
      this.state.depot.weapons[id as MilitaryWeaponId] += qty;
    } else if (kind === 'gear') {
      this.state.depot.gear[id as MilitaryGearId] += qty;
    } else if (kind === 'missile') {
      this.state.depot.missiles[id as MilitaryMissileId] += qty;
    } else if (kind === 'defense') {
      const spec = MILITARY_DEFENSE_SYSTEMS_CATALOG[id as MilitaryDefenseSystemId];
      addedAmount = qty * spec.maxCharges;
      this.state.depot.defenses[id as MilitaryDefenseSystemId] += addedAmount;
    }

    this.state.totalSpentCoins += totalCost;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'shop',
      `شراء إمداد عسكري: ${itemNameAr}`,
      `أُضيف ×${addedAmount} إلى المستودع بتكلفة ${totalCost.toLocaleString()} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: totalCost,
      messageAr: `تم شراء ${itemNameAr} (×${addedAmount}) وتحديث المستودع فوراً.`,
    };
  }

  public upgradeTrainingDrills(
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    if (this.state.trainingDrillLevel >= 10) {
      return { ok: false, cost: 0, messageAr: 'ساحة التدريب في الحد الأقصى (مستوى 10).' };
    }
    const cost = this.state.trainingDrillLevel * 1800;
    if (!hasInfiniteCoins && playerCoins < cost) {
      return { ok: false, cost: 0, messageAr: `تحتاج ${cost.toLocaleString()} عملة لترقية التدريب.` };
    }
    this.state.trainingDrillLevel += 1;
    this.state.baseLevel = Math.max(this.state.baseLevel, this.state.trainingDrillLevel);
    this.state.totalSpentCoins += cost;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'rank',
      `ترقية برنامج التدريب إلى المستوى ${this.state.trainingDrillLevel}`,
      'ارتفعت سرعة اكتساب الخبرة والرتب لجميع الجنود تلقائياً.',
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost,
      messageAr: `تمت ترقية برامج التدريب إلى المستوى ${this.state.trainingDrillLevel}!`,
    };
  }

  /**
   * Recruits an adult RAW CITY citizen into active military service.
   * Immediately consumes 1 weapon + 1 gear set from the depot.
   */
  public recruitCitizen(
    citizenId: string,
    nameAr: string,
    districtAr: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
    post: MilitaryPostId = 'training_yard',
  ): { ok: boolean; messageAr: string } {
    if (this.getAliveSoldiers().length >= 24) {
      return { ok: false, messageAr: 'وصلت الثكنات إلى السعة القصوى (24 جندياً حياً).' };
    }
    if (this.isCitizenRecruited(citizenId)) {
      return { ok: false, messageAr: `${nameAr} مجنّد بالفعل في الخدمة العسكرية!` };
    }
    if ((this.state.depot.weapons[weaponId] ?? 0) < 1) {
      const wName = MILITARY_WEAPONS_CATALOG[weaponId].nameAr;
      return { ok: false, messageAr: `نفد مخزون السلاح (${wName})! اشترِ من المتجر أولاً.` };
    }
    if ((this.state.depot.gear[gearId] ?? 0) < 1) {
      const gName = MILITARY_GEAR_CATALOG[gearId].nameAr;
      return { ok: false, messageAr: `نفد مخزون المعدات (${gName})! اشترِ من المتجر أولاً.` };
    }

    // Strict stock deduction on enlistment
    this.state.depot.weapons[weaponId] -= 1;
    this.state.depot.gear[gearId] -= 1;

    const now = Date.now();
    const gearSpec = MILITARY_GEAR_CATALOG[gearId];
    const weaponSpec = MILITARY_WEAPONS_CATALOG[weaponId];
    const maxHp = 180 + gearSpec.hpBonus;
    const soldierId = `soldier-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const newSoldier: MilitarySoldierState = {
      id: soldierId,
      recruitedCitizenId: citizenId,
      nameAr,
      originDistrictAr: districtAr,
      level: 1,
      xp: 0,
      rank: 'recruit',
      hp: maxHp,
      maxHp,
      weaponId,
      gearId,
      post,
      kills: 0,
      missionsCount: 0,
      enlistedAtMs: now,
      lastTrainedAtMs: now,
      alive: true,
    };

    this.state.soldiers.push(newSoldier);
    this.spawnSoldierRig(newSoldier);
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'recruit',
      `تجنيد ${nameAr}`,
      `استلم ${weaponSpec.nameAr} و${gearSpec.nameAr} (خُصمت من المستودع) وتمركز في ${MILITARY_POST_ANCHORS[post].nameAr}.`,
      now,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تم تجنيد ${nameAr} وتجهيزه تلقائياً مع خصم السلاح والدرع من المستودع.`,
    };
  }

  public assignSoldierPost(soldierId: string, post: MilitaryPostId): boolean {
    const s = this.state.soldiers.find((x) => x.id === soldierId && x.alive);
    if (!s) return false;
    s.post = post;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'equip',
      `إعادة تمركز ${s.nameAr}`,
      `تم تكليفه بحراسة ${MILITARY_POST_ANCHORS[post].nameAr}.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return true;
  }

  public reequipSoldierFromDepot(
    soldierId: string,
    weaponId: MilitaryWeaponId,
    gearId: MilitaryGearId,
  ): { ok: boolean; messageAr: string } {
    const s = this.state.soldiers.find((x) => x.id === soldierId && x.alive);
    if (!s) return { ok: false, messageAr: 'الجندي غير موجود أو سقط في المعركة.' };

    if (weaponId !== s.weaponId && (this.state.depot.weapons[weaponId] ?? 0) < 1) {
      return { ok: false, messageAr: 'لا يوجد سلاح متاح من هذا النوع في المستودع.' };
    }
    if (gearId !== s.gearId && (this.state.depot.gear[gearId] ?? 0) < 1) {
      return { ok: false, messageAr: 'لا يوجد درع متاح من هذا النوع في المستودع.' };
    }

    if (weaponId !== s.weaponId) {
      this.state.depot.weapons[weaponId] -= 1;
      s.weaponId = weaponId;
    }
    if (gearId !== s.gearId) {
      this.state.depot.gear[gearId] -= 1;
      s.gearId = gearId;
      const rankSpec = getMilitaryRankSpec(s.rank);
      const gearSpec = MILITARY_GEAR_CATALOG[gearId];
      s.maxHp = 180 + gearSpec.hpBonus + rankSpec.hpBonus + (s.level - 1) * 28;
      s.hp = s.maxHp;
    }

    this.rebuildSoldierRigs();
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'equip',
      `تحديث تسليح ${s.nameAr}`,
      `تسليح جديد: ${MILITARY_WEAPONS_CATALOG[weaponId].nameAr} + ${MILITARY_GEAR_CATALOG[gearId].nameAr}.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, messageAr: `تم تجهيز ${s.nameAr} وخصم العتاد من المستودع.` };
  }

  public assignShadowToBase(
    shadowId: string,
    post: MilitaryPostId,
    ownedShadows: ShadowCompanion[],
  ): { ok: boolean; messageAr: string } {
    const sh = ownedShadows.find((x) => x.id === shadowId);
    if (!sh) return { ok: false, messageAr: 'الظل غير مملوك.' };
    const anchor = MILITARY_POST_ANCHORS[post];
    const existing = this.state.shadowAssignments.find((a) => a.shadowId === shadowId);
    const samePostCount = this.state.shadowAssignments.filter((a) => a.post === post).length;
    const offsetAngle = samePostCount * 1.4;
    const x = Number((anchor.x + Math.cos(offsetAngle) * 1.6).toFixed(2));
    const z = Number((anchor.z + Math.sin(offsetAngle) * 1.6).toFixed(2));

    if (existing) {
      existing.post = post;
      existing.x = x;
      existing.z = z;
    } else {
      this.state.shadowAssignments.push({ shadowId, post, x, z });
    }

    this.syncShadowRigs(ownedShadows);
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'shadow',
      `تمركز الظل ${sh.nameAr}`,
      `تعيين الظل لحماية ${anchor.nameAr}.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, messageAr: `تم تمركز ${sh.nameAr} في ${anchor.nameAr}.` };
  }

  public removeShadowFromBase(shadowId: string, ownedShadows: ShadowCompanion[]): void {
    this.state.shadowAssignments = this.state.shadowAssignments.filter((a) => a.shadowId !== shadowId);
    this.syncShadowRigs(ownedShadows);
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  /**
   * Launches an offensive missile strike from base silos against the selected enemy region/city.
   * Immediately deducts 1 missile from depot stock.
   */
  public launchOffensiveMissile(
    missileId: MilitaryMissileId,
    targetId: MilitaryTargetRegionId,
  ): { ok: boolean; messageAr: string } {
    const stock = this.state.depot.missiles[missileId] ?? 0;
    if (stock < 1) {
      return {
        ok: false,
        messageAr: `نفد مخزون ${MILITARY_MISSILES_CATALOG[missileId].nameAr}! اشترِ المزيد من المتجر.`,
      };
    }
    const target = this.state.targets.find((t) => t.id === targetId);
    if (!target) {
      return { ok: false, messageAr: 'الهدف الاستراتيجي غير موجود.' };
    }

    const armoryBldg = this.state.buildings.find((b) => b.id === 'base-armory-silos');
    if (armoryBldg?.collapsed) {
      return {
        ok: false,
        messageAr: 'منصات الصواريخ منهارة! أصلح مستودع الذخيرة ومنصات الصواريخ أولاً.',
      };
    }

    // Strict stock deduction immediately upon launch
    this.state.depot.missiles[missileId] -= 1;
    this.state.totalMissilesFired += 1;
    this.state.selectedMissileId = missileId;
    this.state.selectedTargetId = targetId;

    const spec = MILITARY_MISSILES_CATALOG[missileId];
    const warheads = spec.warheads;

    for (let w = 0; w < warheads; w++) {
      const siloIdx = (this.nextSiloIdx + w) % MILITARY_SILO_POSITIONS.length;
      this.siloTimers[siloIdx] = 2.6;
      const silo = MILITARY_SILO_POSITIONS[siloIdx];

      const endX = silo.x + target.worldDirX * 145 + (w - 1) * 7;
      const endZ = silo.z + target.worldDirZ * 145 + (w - 1) * 7;

      this.spawnMissileArc({
        isIncomingEnemy: false,
        isInterceptor: false,
        missileId,
        start: new THREE.Vector3(silo.x, 1.4, silo.z),
        end: new THREE.Vector3(endX, 1.0, endZ),
        peakY: spec.category === 'orbital' ? 68 : 42 + w * 4,
        duration: spec.flightDurationSec + w * 0.22,
        colorHex: spec.accentHex,
        damage: spec.damage,
        blastRadius: spec.blastRadius,
        targetRegionId: target.id,
      });
    }
    this.nextSiloIdx = (this.nextSiloIdx + 1) % MILITARY_SILO_POSITIONS.length;

    this.callbacks.onMissileLaunchSfx(spec.category === 'orbital');
    this.callbacks.onCameraShake(0.32);
    this.appendLog(
      'missile_launch',
      `إطلاق ${spec.nameAr}`,
      `استهداف ${target.nameAr} (${warheads} رأس حربي) — المتبقي بالمستودع: ${this.state.depot.missiles[missileId]}.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تم إطلاق ${spec.nameAr} نحو ${target.nameAr}!`,
    };
  }

  /**
   * Fires a defensive missile against an incoming enemy raid / frontier threat inside RAW CITY.
   */
  public fireDefensiveMissileAtWorldPoint(
    targetPos: THREE.Vector3,
    hostileTargetId?: string,
    preferInterceptor = true,
  ): boolean {
    const chosenId: MilitaryMissileId | null =
      preferInterceptor && (this.state.depot.missiles['iron-interceptor'] ?? 0) > 0
        ? 'iron-interceptor'
        : (this.state.depot.missiles['viper-tac'] ?? 0) > 0
          ? 'viper-tac'
          : (this.state.depot.missiles['iron-interceptor'] ?? 0) > 0
            ? 'iron-interceptor'
            : null;
    if (!chosenId) return false;

    this.state.depot.missiles[chosenId] -= 1;
    this.state.totalMissilesFired += 1;

    const spec = MILITARY_MISSILES_CATALOG[chosenId];
    const siloIdx = this.nextSiloIdx % MILITARY_SILO_POSITIONS.length;
    this.nextSiloIdx = (this.nextSiloIdx + 1) % MILITARY_SILO_POSITIONS.length;
    this.siloTimers[siloIdx] = 2.0;
    const silo = MILITARY_SILO_POSITIONS[siloIdx];

    this.spawnMissileArc({
      isIncomingEnemy: false,
      isInterceptor: true,
      missileId: chosenId,
      start: new THREE.Vector3(silo.x, 1.4, silo.z),
      end: targetPos.clone(),
      peakY: 26,
      duration: spec.flightDurationSec,
      colorHex: spec.accentHex,
      damage: spec.damage,
      blastRadius: spec.blastRadius,
      hostileTargetId,
    });

    this.callbacks.onMissileLaunchSfx(false);
    this.appendLog(
      'defense_intercept',
      `اعتراض دفاعي بـ ${spec.nameAr}`,
      `إطلاق دفاعي فوري لحماية المحيط (المتبقي بالمخزون: ${this.state.depot.missiles[chosenId]}).`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return true;
  }

  /**
   * Triggers a fictional enemy bombardment / raid alert against Base or City buildings,
   * activating sirens, civilian evacuation, interception checks, and physical building damage.
   */
  public triggerHostileAttackEvent(
    targetBuildingId?: MilitaryBuildingId,
    rawDamage = 850,
    reasonAr = 'رصد قصف صاروخي معادٍ على القاعدة والمدينة!',
  ): void {
    const aliveBuildings = this.state.buildings.filter((b) => !b.collapsed);
    const chosen =
      (targetBuildingId
        ? this.state.buildings.find((b) => b.id === targetBuildingId)
        : undefined) ??
      aliveBuildings[Math.floor(Math.random() * Math.max(1, aliveBuildings.length))] ??
      this.state.buildings[0];

    this.activateAlarm(reasonAr, 28);

    const start = new THREE.Vector3(chosen.x + 85, 42, chosen.z - 85);
    const end = new THREE.Vector3(chosen.x, 1.2, chosen.z);

    // Check automatic air defense interception
    if (
      this.state.autoInterceptMissiles &&
      (this.state.depot.missiles['iron-interceptor'] ?? 0) > 0 &&
      (this.state.depot.defenses['sam-interceptor'] ?? 0) > 0
    ) {
      this.state.depot.missiles['iron-interceptor'] -= 1;
      this.state.depot.defenses['sam-interceptor'] -= 1;
      this.state.totalMissilesFired += 1;

      const midPoint = new THREE.Vector3().lerpVectors(start, end, 0.45);
      const silo = MILITARY_SILO_POSITIONS[0];
      this.siloTimers[0] = 1.8;

      this.spawnMissileArc({
        isIncomingEnemy: false,
        isInterceptor: true,
        missileId: 'iron-interceptor',
        start: new THREE.Vector3(silo.x, 1.4, silo.z),
        end: midPoint,
        peakY: 30,
        duration: 1.05,
        colorHex: 0x38bdf8,
        damage: 0,
        blastRadius: 10,
      });

      this.appendLog(
        'defense_intercept',
        'نجاح الاعتراض الجوي!',
        `أسقطت منظومة القبة الحديدية القذيفة قبل إصابة ${chosen.nameAr} (المتبقي: ${this.state.depot.missiles['iron-interceptor']} صاروخ اعتراض).`,
      );
      this.callbacks.onMissileLaunchSfx(false);
      this.callbacks.onToast(`🛡️ اعترضت الدفاعات الجوية القذيفة المتجهة نحو ${chosen.nameAr}!`);
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
      return;
    }

    // Incoming enemy missile impacts building
    this.spawnMissileArc({
      isIncomingEnemy: true,
      isInterceptor: false,
      missileId: 'bunker-buster',
      start,
      end,
      peakY: 46,
      duration: 2.1,
      colorHex: 0xef4444,
      damage: rawDamage,
      blastRadius: 12,
      targetBuildingId: chosen.id,
    });
    this.hudDirty = true;
  }

  public activateAlarm(reasonAr: string, durationSec = 26): void {
    const now = Date.now();
    this.state.alarmActive = true;
    this.state.evacuationActive = true;
    this.state.alarmReasonAr = reasonAr;
    this.state.alarmExpiresAtMs = Math.max(this.state.alarmExpiresAtMs, now + durationSec * 1000);
    if (this.sirenCooldown <= 0) {
      this.callbacks.onAlarmSirenSfx();
      this.sirenCooldown = 4.2;
    }
    this.appendLog('alarm', 'تفعيل صافرات الإنذار وإخلاء السكان', reasonAr, now);
    this.hudDirty = true;
  }

  public clearAlarm(): void {
    this.state.alarmActive = false;
    this.state.evacuationActive = false;
    this.state.alarmReasonAr = null;
    this.state.alarmExpiresAtMs = 0;
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  public repairBuilding(
    buildingId: MilitaryBuildingId,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const b = this.state.buildings.find((x) => x.id === buildingId);
    if (!b) return { ok: false, cost: 0, messageAr: 'المبنى غير موجود.' };
    const missing = Math.max(0, b.maxHp - b.hp);
    if (missing <= 0 && !b.collapsed) {
      return { ok: false, cost: 0, messageAr: `${b.nameAr} سليم بالكامل ولا يحتاج إصلاحاً.` };
    }
    const cost = Math.max(120, Math.ceil((missing / 100) * b.repairCostPer100Hp));
    if (!hasInfiniteCoins && playerCoins < cost) {
      return { ok: false, cost: 0, messageAr: `تكلفة الإصلاح ${cost.toLocaleString()} عملة.` };
    }
    b.hp = b.maxHp;
    b.collapsed = false;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'repair',
      `إعادة إعمار ${b.nameAr}`,
      `تمت استعادة صحة المبنى 100% بتكلفة ${cost.toLocaleString()} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, cost, messageAr: `تم إصلاح ${b.nameAr} وعاد للعمل بنسبة 100%.` };
  }

  public applyBuildingDamage(buildingId: MilitaryBuildingId, rawDamage: number): void {
    const b = this.state.buildings.find((x) => x.id === buildingId);
    if (!b) return;

    let finalDmg = rawDamage;
    if ((this.state.depot.defenses['aegis-shield-grid'] ?? 0) > 0) {
      this.state.depot.defenses['aegis-shield-grid'] -= 1;
      finalDmg = Math.round(rawDamage * 0.4);
    }

    const wasCollapsed = b.collapsed;
    b.hp = Math.max(0, b.hp - finalDmg);
    if (b.hp <= 0) {
      b.collapsed = true;
    }

    this.appendLog(
      'building_damage',
      b.collapsed && !wasCollapsed ? `انهيار ${b.nameAr}!` : `تضرر ${b.nameAr}`,
      `تلقى ${finalDmg.toLocaleString()} ضرراً — المتبقي: ${b.hp.toLocaleString()}/${b.maxHp.toLocaleString()} HP.`,
    );
    this.callbacks.onToast(
      b.collapsed
        ? `💥 انهار ${b.nameAr} تحت القصف! افتح غرفة القيادة للإصلاح!`
        : `⚠️ تضرر ${b.nameAr} (-${finalDmg} HP).`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  /**
   * Applies damage to a soldier during base defense / raids.
   * CRITICAL RULE: On death, equipped weapon & gear are permanently lost and NEVER refunded.
   */
  public damageSoldier(soldierId: string, rawDamage: number): { died: boolean } {
    const s = this.state.soldiers.find((x) => x.id === soldierId && x.alive);
    if (!s) return { died: false };

    const gearSpec = MILITARY_GEAR_CATALOG[s.gearId];
    const mitigated = Math.max(4, Math.round(rawDamage - gearSpec.defenseBonus * 0.45));
    s.hp = Math.max(0, s.hp - mitigated);

    if (s.hp <= 0) {
      s.alive = false;
      const weaponSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
      const lostVal = weaponSpec.price + gearSpec.price;
      this.state.totalSoldiersLost += 1;
      this.state.totalGearLostValue += lostVal;

      const rig = this.soldierRigs.get(s.id);
      if (rig) {
        this.root.remove(rig.root);
        this.soldierRigs.delete(s.id);
      }

      this.appendLog(
        'casualty',
        `سقوط الجندي ${s.nameAr}`,
        `فُقد ${weaponSpec.nameAr} و${gearSpec.nameAr} نهائياً في القتال (لم يعودا للمستودع).`,
      );
      this.callbacks.onToast(
        `🕯️ سقط ${s.nameAr} أثناء الدفاع! فُقدت معداته (${weaponSpec.nameAr} + ${gearSpec.nameAr}) نهائياً.`,
      );
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
      return { died: true };
    }
    return { died: false };
  }

  private spawnMissileArc(params: {
    isIncomingEnemy: boolean;
    isInterceptor: boolean;
    missileId: MilitaryMissileId;
    start: THREE.Vector3;
    end: THREE.Vector3;
    peakY: number;
    duration: number;
    colorHex: number;
    damage: number;
    blastRadius: number;
    targetRegionId?: MilitaryTargetRegionId;
    targetBuildingId?: MilitaryBuildingId;
    hostileTargetId?: string;
  }): void {
    const slot = this.missiles.find((m) => !m.active) ?? this.missiles[0];
    slot.active = true;
    slot.isIncomingEnemy = params.isIncomingEnemy;
    slot.isInterceptor = params.isInterceptor;
    slot.missileId = params.missileId;
    slot.startPos.copy(params.start);
    slot.endPos.copy(params.end);
    slot.peakY = params.peakY;
    slot.progress = 0;
    slot.duration = Math.max(0.5, params.duration);
    slot.colorHex = params.colorHex;
    slot.damage = params.damage;
    slot.blastRadius = params.blastRadius;
    slot.targetRegionId = params.targetRegionId;
    slot.targetBuildingId = params.targetBuildingId;
    slot.hostileTargetId = params.hostileTargetId;
    slot.puffAccum = 0;
    slot.mesh.position.copy(params.start);
    slot.mesh.visible = true;
    const cone = slot.mesh.children[1] as THREE.Mesh;
    (cone.material as THREE.MeshBasicMaterial).color.setHex(params.colorHex);
  }

  private spawnTrailPuff(pos: THREE.Vector3, colorHex: number): void {
    const p = this.trailPuffs.find((x) => !x.active);
    if (!p) return;
    p.active = true;
    p.life = 0;
    p.maxLife = 0.42;
    p.velY = 0.9 + Math.random() * 0.6;
    p.mesh.position.copy(pos);
    p.mesh.scale.setScalar(0.5);
    (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.82;
    p.mesh.visible = true;
  }

  private rebuildSoldierRigs(): void {
    for (const [, rig] of this.soldierRigs) {
      this.root.remove(rig.root);
    }
    this.soldierRigs.clear();
    for (const s of this.state.soldiers) {
      if (s.alive) this.spawnSoldierRig(s);
    }
  }

  private spawnSoldierRig(s: MilitarySoldierState): void {
    if (this.soldierRigs.has(s.id)) return;
    const gearSpec = MILITARY_GEAR_CATALOG[s.gearId];
    const weaponSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
    const grp = new THREE.Group();

    const armorMat = new THREE.MeshStandardMaterial({
      color: gearSpec.accentHex,
      roughness: 0.48,
      metalness: 0.4,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a982, roughness: 0.7 });
    const gunMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: weaponSpec.accentHex,
      emissiveIntensity: 0.35,
      metalness: 0.8,
      roughness: 0.3,
    });

    const armorMesh = new THREE.Mesh(this.soldierBodyGeo, armorMat);
    armorMesh.position.y = 0.98;
    const head = new THREE.Mesh(this.soldierHeadGeo, skinMat);
    head.position.y = 1.54;
    const helmet = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.36),
      armorMat,
    );
    helmet.position.y = 1.66;

    const leftLeg = new THREE.Mesh(this.soldierLegGeo, armorMat);
    leftLeg.position.set(-0.12, 0.31, 0);
    const rightLeg = new THREE.Mesh(this.soldierLegGeo, armorMat);
    rightLeg.position.set(0.12, 0.31, 0);

    const gunMesh = new THREE.Mesh(this.soldierGunGeo, gunMat);
    gunMesh.position.set(0.28, 1.04, 0.36);

    const muzzleFlash = new THREE.Mesh(
      this.flashGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    muzzleFlash.position.set(0.28, 1.04, 0.82);
    muzzleFlash.visible = false;

    grp.add(armorMesh, head, helmet, leftLeg, rightLeg, gunMesh, muzzleFlash);
    const anchor = MILITARY_POST_ANCHORS[s.post];
    grp.position.set(anchor.x, anchor.y, anchor.z);
    this.root.add(grp);

    this.soldierRigs.set(s.id, {
      soldierId: s.id,
      root: grp,
      leftLeg,
      rightLeg,
      gunMesh,
      armorMesh,
      muzzleFlash,
      attackCooldown: Math.random() * 0.8,
      flashTimer: 0,
      patrolPhase: Math.random() * Math.PI * 2,
    });
  }

  public syncShadowRigs(ownedShadows: ShadowCompanion[]): void {
    const validIds = new Set(this.state.shadowAssignments.map((a) => a.shadowId));
    for (const [id, rig] of this.shadowRigs) {
      if (!validIds.has(id)) {
        this.root.remove(rig.root);
        this.shadowRigs.delete(id);
      }
    }

    for (const sa of this.state.shadowAssignments) {
      const sh = ownedShadows.find((x) => x.id === sa.shadowId);
      if (!sh) continue;
      const anchor = MILITARY_POST_ANCHORS[sa.post];
      let rig = this.shadowRigs.get(sa.shadowId);
      if (!rig) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.32, 0.9, 4, 8),
          new THREE.MeshStandardMaterial({
            color: 0x0b0714,
            emissive: sh.accentHex || 0xa855f7,
            emissiveIntensity: 0.75,
            roughness: 0.25,
          }),
        );
        body.position.y = 0.95;
        const auraRing = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.78, 16),
          new THREE.MeshBasicMaterial({
            color: sh.accentHex || 0xa855f7,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.65,
          }),
        );
        auraRing.rotation.x = -Math.PI / 2;
        auraRing.position.y = 0.08;
        grp.add(body, auraRing);
        this.root.add(grp);
        rig = { shadowId: sa.shadowId, root: grp, coreMesh: body, auraRing };
        this.shadowRigs.set(sa.shadowId, rig);
      }
      rig.root.position.set(sa.x, anchor.y, sa.z);
    }
  }

  /**
   * Main simulation loop — runs EVERY frame even when the player is away in other arenas
   * so soldiers continuously train, earn XP/ranks, guard the base, and missiles fly cleanly.
   */
  public update(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    ownedShadows: ShadowCompanion[],
    hostileTargets: MilitaryHostileTarget[],
    inRawCity: boolean,
  ): void {
    const dt = Math.min(0.1, Math.max(0, delta));
    const nowMs = Date.now();
    this.state.lastSimulationAtMs = nowMs;

    if (this.sirenCooldown > 0) this.sirenCooldown = Math.max(0, this.sirenCooldown - dt);

    // 1. Alarm auto-expiry
    if (this.state.alarmActive && nowMs >= this.state.alarmExpiresAtMs) {
      this.state.alarmActive = false;
      this.state.evacuationActive = false;
      this.state.alarmReasonAr = null;
      this.hudDirty = true;
    }

    // 2. Gate proximity auto-open (unless locked)
    const distGate = Math.hypot(
      playerPos.x - MILITARY_BASE_GATE_POS.x,
      playerPos.z - MILITARY_BASE_GATE_POS.z,
    );
    if (!this.state.gateLocked && distGate <= 7.5) {
      this.gateOpenHoldTimer = 1.2;
    } else if (this.gateOpenHoldTimer > 0) {
      this.gateOpenHoldTimer = Math.max(0, this.gateOpenHoldTimer - dt);
    }
    const targetOpen = !this.state.gateLocked && this.gateOpenHoldTimer > 0 ? 1 : 0;
    this.gateOpenRatio = THREE.MathUtils.lerp(this.gateOpenRatio, targetOpen, Math.min(1, dt * 4.5));

    // Silo hatches spring animation
    for (let i = 0; i < 3; i++) {
      if (this.siloTimers[i] > 0) {
        this.siloTimers[i] = Math.max(0, this.siloTimers[i] - dt);
      }
    }

    // 3. Passive Automated Training & Regeneration (always active even when player is away!)
    let anyRankUp = false;
    const drillBonus = 1 + (this.state.trainingDrillLevel - 1) * 0.35;
    for (const s of this.state.soldiers) {
      if (!s.alive) continue;
      const postBonus = s.post === 'training_yard' ? 1.65 : 1.0;
      s.xp += dt * 2.2 * drillBonus * postBonus;
      s.lastTrainedAtMs = nowMs;

      // Passive HP recovery inside base
      if (s.hp < s.maxHp) {
        s.hp = Math.min(s.maxHp, s.hp + dt * 6);
      }

      let needed = getSoldierXpForNextLevel(s.level);
      while (s.xp >= needed && s.level < 60) {
        s.xp -= needed;
        s.level += 1;
        const nextRank = resolveMilitaryRankForLevel(s.level);
        const rankSpec = getMilitaryRankSpec(nextRank);
        const gearSpec = MILITARY_GEAR_CATALOG[s.gearId];
        s.maxHp = 180 + gearSpec.hpBonus + rankSpec.hpBonus + (s.level - 1) * 28;
        s.hp = Math.min(s.maxHp, s.hp + 45);
        if (nextRank !== s.rank) {
          s.rank = nextRank;
          anyRankUp = true;
          this.appendLog(
            'rank',
            `ترقية عسكرية: ${s.nameAr} -> ${rankSpec.nameAr}`,
            `وصل إلى المستوى ${s.level} بفضل التدريب المتواصل.`,
            nowMs,
          );
          this.callbacks.onToast(`🎖️ ترقية الجندي ${s.nameAr} إلى رتبة ${rankSpec.nameAr}!`);
        }
        needed = getSoldierXpForNextLevel(s.level);
      }
    }
    if (anyRankUp) {
      this.hudDirty = true;
      this.callbacks.onStateDirty(false);
    }
    this.autoTrainSaveAccum += dt;
    if (this.autoTrainSaveAccum >= 8.0) {
      this.autoTrainSaveAccum = 0;
      this.hudDirty = true;
    }

    // 4. Target city recovery & counter-attack cadence
    for (const t of this.state.targets) {
      if (t.counterAttackCooldownSec > 0) {
        t.counterAttackCooldownSec = Math.max(0, t.counterAttackCooldownSec - dt);
      }
      if (t.hp <= 0 && t.neutralizedUntilMs > 0 && nowMs >= t.neutralizedUntilMs) {
        t.hp = Math.round(t.maxHp * 0.65);
        t.neutralizedUntilMs = 0;
      }
    }

    // 5. Soldier & Shadow & Defense Engagement against nearby Hostiles
    this.defenseEngageAccum += dt;
    for (const s of this.state.soldiers) {
      if (!s.alive) continue;
      const rig = this.soldierRigs.get(s.id);
      if (!rig) continue;

      if (rig.flashTimer > 0) {
        rig.flashTimer = Math.max(0, rig.flashTimer - dt);
        rig.muzzleFlash.visible = rig.flashTimer > 0;
      }
      if (rig.attackCooldown > 0) rig.attackCooldown = Math.max(0, rig.attackCooldown - dt);

      const anchor = MILITARY_POST_ANCHORS[s.post];
      const idxOffset = (Math.abs(s.nameAr.charCodeAt(0)) % 5) - 2;
      let targetX = anchor.x + idxOffset * 1.15;
      let targetZ = anchor.z + ((idxOffset % 2) * 1.1);
      if (s.post === 'patrol' || s.post === 'training_yard') {
        rig.patrolPhase += dt * 1.1;
        targetX += Math.cos(rig.patrolPhase) * 3.2;
        targetZ += Math.sin(rig.patrolPhase) * 2.4;
      }

      if (inRawCity) {
        const dx = targetX - rig.root.position.x;
        const dz = targetZ - rig.root.position.z;
        const distMove = Math.hypot(dx, dz);
        if (distMove > 0.15) {
          const step = Math.min(distMove, dt * 3.6);
          rig.root.position.x += (dx / distMove) * step;
          rig.root.position.z += (dz / distMove) * step;
          rig.root.position.y = anchor.y;
          rig.root.rotation.y = Math.atan2(dx, dz);
          const stride = Math.sin(elapsed * 8 + rig.patrolPhase) * 0.45;
          rig.leftLeg.rotation.x = stride;
          rig.rightLeg.rotation.x = -stride;
        } else {
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
        }
      }

      // Engage closest hostile within weapon range
      if (this.state.autoDefenseEnabled && hostileTargets.length > 0) {
        const weapon = MILITARY_WEAPONS_CATALOG[s.weaponId];
        const rankSpec = getMilitaryRankSpec(s.rank);
        let closest: MilitaryHostileTarget | null = null;
        let bestDist = weapon.range;
        for (const h of hostileTargets) {
          const d = Math.hypot(h.x - rig.root.position.x, h.z - rig.root.position.z);
          if (d <= bestDist) {
            bestDist = d;
            closest = h;
          }
        }
        if (closest) {
          rig.root.rotation.y = Math.atan2(
            closest.x - rig.root.position.x,
            closest.z - rig.root.position.z,
          );
          if (rig.attackCooldown <= 0) {
            rig.attackCooldown = weapon.fireRateSec;
            rig.flashTimer = 0.08;
            rig.muzzleFlash.visible = true;
            const dmg = Math.round((weapon.attackBonus + s.level * 6) * rankSpec.powerMultiplier);
            const killed = this.callbacks.onDamageHostile(closest.id, dmg);
            if (killed) {
              s.kills += 1;
              s.xp += 35;
              this.state.totalEnemiesNeutralized += 1;
              this.hudDirty = true;
            }
          }
          // Hostiles within melee distance (<= 4.5m) can wound or kill soldiers -> gear loss test!
          if (bestDist <= 4.8 && this.defenseEngageAccum >= 1.0) {
            this.damageSoldier(s.id, closest.damagePerSec);
          }
        }
      }
    }

    // Shadow guardians pulse & engage nearby hostiles
    for (const sa of this.state.shadowAssignments) {
      const rig = this.shadowRigs.get(sa.shadowId);
      const sh = ownedShadows.find((x) => x.id === sa.shadowId);
      if (!rig || !sh) continue;
      rig.coreMesh.position.y = 0.95 + Math.sin(elapsed * 2.8) * 0.14;
      rig.auraRing.rotation.z = elapsed * 1.4;
      if (this.state.autoDefenseEnabled && this.defenseEngageAccum >= 1.0 && hostileTargets.length > 0) {
        for (const h of hostileTargets) {
          if (Math.hypot(h.x - sa.x, h.z - sa.z) <= 28) {
            const killed = this.callbacks.onDamageHostile(h.id, Math.max(85, Math.round(sh.attackPower * 0.45)));
            if (killed) {
              this.state.totalEnemiesNeutralized += 1;
              this.hudDirty = true;
            }
            break;
          }
        }
      }
    }

    // Automated Base Defense Turret + Auto-Interceptor vs Hostiles near base
    if (this.defenseEngageAccum >= 1.0) {
      this.defenseEngageAccum = 0;
      if (this.state.autoDefenseEnabled && hostileTargets.length > 0) {
        for (const h of hostileTargets) {
          const distBase = Math.hypot(h.x - 42, h.z - 93);
          if (distBase <= 44 && (this.state.depot.defenses['auto-turret-mk1'] ?? 0) > 0) {
            this.state.depot.defenses['auto-turret-mk1'] -= 1;
            const killed = this.callbacks.onDamageHostile(h.id, 180);
            if (killed) this.state.totalEnemiesNeutralized += 1;
            this.hudDirty = true;
            break;
          }
          if (
            this.state.autoInterceptMissiles &&
            distBase <= 48 &&
            this.missiles.filter((m) => m.active).length < 2 &&
            (this.state.depot.missiles['iron-interceptor'] ?? 0) > 0
          ) {
            this.fireDefensiveMissileAtWorldPoint(new THREE.Vector3(h.x, 1.0, h.z), h.id, true);
            break;
          }
        }
      }
    }

    // 6. Active 3D Missile Flight & Impact Resolution
    for (const m of this.missiles) {
      if (!m.active) continue;
      m.progress += dt / m.duration;
      if (m.progress >= 1) {
        m.active = false;
        m.mesh.visible = false;
        this.resolveMissileImpact(m);
        continue;
      }

      const t = m.progress;
      _tmpVec.lerpVectors(m.startPos, m.endPos, t);
      const arcOffset = Math.sin(t * Math.PI) * m.peakY;
      _tmpVec.y += arcOffset;

      const nextT = Math.min(1, t + 0.04);
      _tmpLook.lerpVectors(m.startPos, m.endPos, nextT);
      _tmpLook.y += Math.sin(nextT * Math.PI) * m.peakY;

      m.mesh.position.copy(_tmpVec);
      m.mesh.lookAt(_tmpLook);

      m.puffAccum += dt;
      if (m.puffAccum >= 0.035) {
        m.puffAccum = 0;
        this.spawnTrailPuff(_tmpVec, m.colorHex);
      }
    }

    // 7. Pooled Trail Puffs
    for (const p of this.trailPuffs) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const r = p.life / p.maxLife;
      p.mesh.position.y += p.velY * dt;
      p.mesh.scale.setScalar(0.5 + r * 1.7);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r) * 0.78;
    }

    // 8. Update 3D Compound Dynamic Visuals (doors, radars, turrets, silos, displays, building damage)
    if (inRawCity) {
      const snap = this.getHudSnapshot(playerPos);
      const siloRatios: [number, number, number] = [
        Math.min(1, this.siloTimers[0] > 0.3 ? 1 : this.siloTimers[0] / 0.3),
        Math.min(1, this.siloTimers[1] > 0.3 ? 1 : this.siloTimers[1] / 0.3),
        Math.min(1, this.siloTimers[2] > 0.3 ? 1 : this.siloTimers[2] / 0.3),
      ];
      this.compound.updateDynamicVisuals(elapsed, dt, snap, this.gateOpenRatio, siloRatios);
    }
  }

  private resolveMissileImpact(m: ActiveMissileProjectile): void {
    this.callbacks.onExplosionVfx(m.endPos, m.colorHex, m.blastRadius);
    this.callbacks.onMissileExplosionSfx(m.blastRadius >= 14);
    this.callbacks.onCameraShake(m.blastRadius >= 18 ? 0.78 : 0.45);

    if (m.isIncomingEnemy && m.targetBuildingId) {
      this.applyBuildingDamage(m.targetBuildingId, m.damage);
      return;
    }

    if (m.hostileTargetId) {
      const killed = this.callbacks.onDamageHostile(m.hostileTargetId, m.damage);
      if (killed) this.state.totalEnemiesNeutralized += 1;
      this.hudDirty = true;
      return;
    }

    if (m.targetRegionId) {
      const target = this.state.targets.find((t) => t.id === m.targetRegionId);
      if (!target) return;
      target.hp = Math.max(0, target.hp - m.damage);
      target.strikesReceived += 1;

      if (m.targetRegionId === 'city-conquest-bastion') {
        this.callbacks.onDamageConquestTarget(m.damage);
      }

      if (target.hp <= 0) {
        target.neutralizedUntilMs = Date.now() + 90_000;
        this.state.totalEnemiesNeutralized += 12;
        this.appendLog(
          'missile_launch',
          `تدمير ${target.nameAr}!`,
          `أصابت الضربة الصاروخية الهدف بضرر ${m.damage.toLocaleString()} وتم تحييده بالكامل!`,
        );
        this.callbacks.onToast(`🎯 تم تدمير ${target.nameAr} بضربة صاروخية مباشرة!`);
      } else {
        this.appendLog(
          'missile_launch',
          `إصابة مباشرة على ${target.nameAr}`,
          `ضرر ${m.damage.toLocaleString()} — سلامة الهدف المتبقية: ${Math.round((target.hp / target.maxHp) * 100)}%.`,
        );
        // Strong enemy targets may retaliate against base/city!
        if (target.threatRating >= 55 && target.counterAttackCooldownSec <= 0) {
          target.counterAttackCooldownSec = 25;
          this.triggerHostileAttackEvent(
            undefined,
            680,
            `هجوم مضاد من ${target.nameAr} بعد القصف!`,
          );
        }
      }
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
    }
  }

  public getHudSnapshot(playerPos: THREE.Vector3): MilitaryBaseHudSnapshot {
    const aliveSoldiers = this.getAliveSoldiers();
    return {
      insideBase: this.isPointInsideBase(playerPos.x, playerPos.z),
      insideCommandRoom: this.isPointInsideCommandRoom(playerPos.x, playerPos.z),
      baseLevel: this.state.baseLevel,
      gateLocked: this.state.gateLocked,
      autoDefenseEnabled: this.state.autoDefenseEnabled,
      autoInterceptMissiles: this.state.autoInterceptMissiles,
      trainingDrillLevel: this.state.trainingDrillLevel,
      alarmActive: this.state.alarmActive,
      alarmReasonAr: this.state.alarmReasonAr,
      evacuationActive: this.state.evacuationActive,
      activeMissilesInFlight: this.missiles.filter((m) => m.active).length,
      aliveSoldiersCount: aliveSoldiers.length,
      totalSoldiersCount: this.state.soldiers.length,
      assignedShadowsCount: this.state.shadowAssignments.length,
      totalForcePower: this.computeTotalForcePower(),
      totalSpentCoins: this.state.totalSpentCoins,
      totalMissilesFired: this.state.totalMissilesFired,
      totalEnemiesNeutralized: this.state.totalEnemiesNeutralized,
      totalSoldiersLost: this.state.totalSoldiersLost,
      totalGearLostValue: this.state.totalGearLostValue,
      depot: {
        weapons: { ...this.state.depot.weapons },
        gear: { ...this.state.depot.gear },
        missiles: { ...this.state.depot.missiles },
        defenses: { ...this.state.depot.defenses },
      },
      soldiers: this.state.soldiers.map((s) => ({ ...s })),
      shadowAssignments: this.state.shadowAssignments.map((sa) => ({ ...sa })),
      buildings: this.state.buildings.map((b) => ({ ...b })),
      targets: this.state.targets.map((t) => ({ ...t })),
      selectedTargetId: this.state.selectedTargetId,
      selectedMissileId: this.state.selectedMissileId,
      logs: [...this.state.logs].reverse(),
    };
  }

  public dispose(): void {
    this.compound.dispose();
    this.soldierBodyGeo.dispose();
    this.soldierHeadGeo.dispose();
    this.soldierLegGeo.dispose();
    this.soldierGunGeo.dispose();
    this.flashGeo.dispose();
    this.puffGeo.dispose();
    this.missileBodyGeo.dispose();
    this.missileConeGeo.dispose();
    for (const m of this.missiles) {
      m.mesh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const mat = (o as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat.dispose();
        }
      });
    }
    for (const p of this.trailPuffs) {
      (p.mesh.material as THREE.Material).dispose();
    }
  }
}
