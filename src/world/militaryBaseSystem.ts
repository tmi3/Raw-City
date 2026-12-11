import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  ActivePromptInfo,
  MilitaryBaseHudSnapshot,
  MilitaryBaseSaveState,
  MilitaryBuildingHealthState,
  MilitaryBuildingId,
  MilitaryBuildingMaterialId,
  MilitaryDefenseSystemId,
  MilitaryEventLogEntry,
  MilitaryFacilityId,
  MilitaryGearId,
  MilitaryIncomingThreat,
  MilitaryLogCategory,
  MilitaryManualStrikeTarget,
  MilitaryMissileId,
  MilitaryMissionResultEntry,
  MilitaryMissionType,
  MilitaryPostId,
  MilitaryShadowAssignment,
  MilitarySoldierState,
  MilitaryTargetRegionId,
  MilitaryWeaponId,
  ShadowCompanion,
  SoldierTacticalOrder,
} from '../types/game';
import { MaterialLibrary } from './materials';
import { buildMilitaryBaseCompound, BuiltMilitaryBase } from './militaryBaseBuilder';
import {
  computeBuildingRepairCost,
  computeBuildingUpgradeCost,
  createDefaultMilitaryBaseState,
  getMilitaryRankSpec,
  getSoldierXpForNextLevel,
  isSoldierEligibleForCompanion,
  MILITARY_ARMORY_TERMINAL_POS,
  MILITARY_BASE_BOUNDS,
  MILITARY_BASE_GATE_POS,
  MILITARY_BUILDING_MATERIALS_CATALOG,
  MILITARY_COMMAND_ROOM_POS,
  MILITARY_DEFENSE_SYSTEMS_CATALOG,
  MILITARY_GEAR_CATALOG,
  MILITARY_MISSILE_DESK_POS,
  MILITARY_MISSILES_CATALOG,
  MILITARY_MISSIONS_CATALOG,
  MILITARY_POST_ANCHORS,
  MILITARY_SILO_POSITIONS,
  MILITARY_TACTICAL_ORDERS,
  MILITARY_TRAINING_YARD_POS,
  MILITARY_WEAPONS_CATALOG,
  normalizeMilitaryBaseState,
  resolveMilitaryRankForLevel,
} from './militaryBaseData';
import { CollisionWorld } from './physics';
import type {
  TojiBuildingStatus,
  TojiCombatShadowTarget,
  TojiCombatSoldierTarget,
} from './tojiInvasion';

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
  onBuildingCollapseSfx?: (fullCollapse: boolean) => void;
  onAlarmSirenSfx: () => void;
  onTerminalBeepSfx: () => void;
  onArmoryDrawerSfx?: (open: boolean) => void;
  onAudioSettingsChanged?: (volume: number, muted: boolean) => void;
  onCameraShake: (intensity: number) => void;
  onExplosionVfx: (pos: THREE.Vector3, colorHex: number, radius: number) => void;
  onDamageHostile: (targetId: string, damage: number) => boolean;
  onDamageConquestTarget: (damage: number, worldPos?: THREE.Vector3) => void;
  onBombardmentEvacuation?: (reasonAr: string, worldPos: THREE.Vector3) => void;
  onRecordEconomyExpense?: (titleAr: string, amount: number, sourceAr: string) => void;
  onGrantCoins?: (amount: number) => void;
  onDefenseEventCompleted?: () => void;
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
  rankBadge: THREE.Mesh;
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
  threatId?: string;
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
  public readonly companionRoot = new THREE.Group();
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
  private facilityTickAccum = 0;
  private openDrawerId: string | null = 'drawer-weapons';
  private lastImpactFlashAtMs = 0;
  private externalEvacuatedCount = 0;
  private buildingsVersion = 1;
  private lastVisualBuildingsVersion = 0;
  private cachedHudFacilities: MilitaryBaseHudSnapshot['facilities'] | null = null;
  private cachedHudSoldiers: MilitaryBaseHudSnapshot['soldiers'] | null = null;
  private cachedHudShadowAssignments: MilitaryBaseHudSnapshot['shadowAssignments'] | null = null;
  private cachedHudBuildings: MilitaryBaseHudSnapshot['buildings'] | null = null;
  private cachedHudTargets: MilitaryBaseHudSnapshot['targets'] | null = null;
  private cachedHudThreats: MilitaryBaseHudSnapshot['incomingThreats'] | null = null;
  private cachedHudMissionResults: MilitaryBaseHudSnapshot['missionResults'] | null = null;
  private cachedHudLogs: MilitaryBaseHudSnapshot['logs'] | null = null;
  private cachedHudDepot: MilitaryBaseHudSnapshot['depot'] | null = null;
  private cachedHudHoldings: MilitaryBaseHudSnapshot['playerHoldings'] | null = null;
  private cachedHudArmoryOrder: MilitaryBaseHudSnapshot['armoryOrder'] | null = null;
  private cachedHudDetailsBuildingsVer = 0;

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
    this.companionRoot.name = 'MilitaryCompanionSoldiersRoot';
    this.callbacks = callbacks;
    this.state = initialState
      ? normalizeMilitaryBaseState(initialState)
      : createDefaultMilitaryBaseState();
    this.state.autoInterceptMissiles = false; // Always enforce strict manual missile control

    this.compound = buildMilitaryBaseCompound(materials, physics);
    this.root.add(this.compound.root);
    this.compound.syncArmoryVisuals(this.state.depot);
    this.callbacks.onAudioSettingsChanged?.(
      this.state.militarySfxVolume,
      this.state.militarySfxMuted,
    );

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
    this.state.autoInterceptMissiles = false;
    for (const m of this.missiles) {
      m.active = false;
      m.mesh.visible = false;
    }
    this.compound.syncArmoryVisuals(this.state.depot);
    this.callbacks.onAudioSettingsChanged?.(
      this.state.militarySfxVolume,
      this.state.militarySfxMuted,
    );
    this.rebuildSoldierRigs();
    this.buildingsVersion += 1;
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
      playerHoldings: {
        weapons: { ...this.state.playerHoldings.weapons },
        gear: { ...this.state.playerHoldings.gear },
        missiles: { ...this.state.playerHoldings.missiles },
        defenses: { ...this.state.playerHoldings.defenses },
      },
      armoryOrder: {
        weaponsOrder: [...this.state.armoryOrder.weaponsOrder],
        gearOrder: [...this.state.armoryOrder.gearOrder],
        missilesOrder: [...this.state.armoryOrder.missilesOrder],
        defensesOrder: [...this.state.armoryOrder.defensesOrder],
        pinnedDrawerId: this.state.armoryOrder.pinnedDrawerId,
      },
      buildingMaterials: { ...this.state.buildingMaterials },
      consumption: { ...this.state.consumption },
      facilities: this.state.facilities.map((f) => ({ ...f })),
      soldiers: this.state.soldiers.map((s) => ({ ...s })),
      shadowAssignments: this.state.shadowAssignments.map((sa) => ({ ...sa })),
      buildings: this.state.buildings.map((b) => ({ ...b })),
      targets: this.state.targets.map((t) => ({ ...t })),
      incomingThreats: this.state.incomingThreats.map((th) => ({ ...th })),
      missionResults: this.state.missionResults.map((mr) => ({
        ...mr,
        squadNamesAr: [...mr.squadNamesAr],
        gearLostAr: [...mr.gearLostAr],
      })),
      manualStrikeTarget: { ...this.state.manualStrikeTarget },
      logs: this.state.logs.map((l) => ({ ...l })),
    });
  }

  public consumeHudDirty(): boolean {
    const d = this.hudDirty;
    this.hudDirty = false;
    return d;
  }

  public setExternalEvacuatedCount(count: number): void {
    const safe = Math.max(0, Math.floor(count));
    if (safe !== this.state.evacuatedCitizensCount) {
      this.externalEvacuatedCount = safe;
      this.state.evacuatedCitizensCount = safe;
    }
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
    const hasPendingThreats = this.state.incomingThreats.some((th) => !th.intercepted);
    const active = (this.state.alarmActive && this.state.evacuationActive) || (this.state.evacuationActive && hasPendingThreats);
    return {
      active,
      reasonAr: active
        ? (this.state.alarmReasonAr ?? 'إنذار طوارئ — إخلاء السكان إلى الملاجئ الآمنة!')
        : null,
    };
  }

  public getNearestPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const distMissileDesk = Math.hypot(
      playerPos.x - MILITARY_MISSILE_DESK_POS.x,
      playerPos.z - MILITARY_MISSILE_DESK_POS.z,
    );
    if (distMissileDesk <= 3.0) {
      return {
        id: 'military-missile-desk',
        kind: 'military_missile_desk',
        labelAr: 'اضغط F · مكتب إدارة القذائف اليدوي',
        sublabelAr: 'خريطة المدينة والمناطق · الإطلاق والتكلفة · التحكم بالصوت',
      };
    }

    const distCmd = Math.hypot(
      playerPos.x - MILITARY_COMMAND_ROOM_POS.x,
      playerPos.z - MILITARY_COMMAND_ROOM_POS.z,
    );
    if (distCmd <= 4.6) {
      return {
        id: 'military-command-table',
        kind: 'military_command_room',
        labelAr: 'اضغط F · فتح غرفة القيادة العسكرية الموحدة',
        sublabelAr: 'الميزانية · المستودع · المجندون · المنشآت · القذائف',
      };
    }

    const distArmory = Math.hypot(
      playerPos.x - MILITARY_ARMORY_TERMINAL_POS.x,
      playerPos.z - MILITARY_ARMORY_TERMINAL_POS.z,
    );
    if (distArmory <= 4.2) {
      return {
        id: 'military-armory-shop',
        kind: 'military_armory_shop',
        labelAr: 'اضغط F · فتح خزائن مستودع الأسلحة',
        sublabelAr: 'أدراج تفاعلية 3D · استلام وإعادة وتنظيم وشراء',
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
        labelAr: 'اضغط F · ساحة التجنيد والمهام العسكرية',
        sublabelAr: 'تجنيد وتدريب وإرسال المجندين إلى المهام والحروب',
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

  /**
   * Auto missile interception is intentionally disabled per manual Missile Desk control policy.
   */
  public setAutoInterceptMissiles(_enabled: boolean): void {
    this.state.autoInterceptMissiles = false;
    this.callbacks.onTerminalBeepSfx();
    this.callbacks.onToast('🎯 إطلاق القذائف يعمل بالتحكم اليدوي فقط عبر مكتب إدارة القذائف.');
    this.hudDirty = true;
  }

  public setMilitaryAudioSettings(volume: number, muted: boolean): void {
    this.state.militarySfxVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    this.state.militarySfxMuted = Boolean(muted);
    this.callbacks.onAudioSettingsChanged?.(
      this.state.militarySfxVolume,
      this.state.militarySfxMuted,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
  }

  public selectTargetRegion(targetId: MilitaryTargetRegionId): void {
    if (!this.state.targets.some((t) => t.id === targetId)) return;
    this.state.selectedTargetId = targetId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
  }

  public selectCityZone(buildingId: MilitaryBuildingId): void {
    if (!this.state.buildings.some((b) => b.id === buildingId)) return;
    this.state.selectedCityZoneId = buildingId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
  }

  public selectMissileType(missileId: MilitaryMissileId): void {
    if (!(missileId in MILITARY_MISSILES_CATALOG)) return;
    this.state.selectedMissileId = missileId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
  }

  public setManualStrikeTarget(target: MilitaryManualStrikeTarget): void {
    this.state.manualStrikeTarget = {
      cityScope: target.cityScope,
      worldX: Math.max(-280, Math.min(280, Number(target.worldX.toFixed(1)))),
      worldZ: Math.max(-280, Math.min(320, Number(target.worldZ.toFixed(1)))),
      labelAr: target.labelAr.slice(0, 90),
      buildingId: target.buildingId,
      targetRegionId: target.targetRegionId,
    };
    if (target.buildingId && this.state.buildings.some((b) => b.id === target.buildingId)) {
      this.state.selectedCityZoneId = target.buildingId;
    }
    if (target.targetRegionId && this.state.targets.some((t) => t.id === target.targetRegionId)) {
      this.state.selectedTargetId = target.targetRegionId;
    }
    this.hudDirty = true;
  }

  public setOpenArmoryDrawer(drawerId: string | null): boolean {
    if (this.openDrawerId === drawerId) return false;
    this.openDrawerId = drawerId;
    this.callbacks.onArmoryDrawerSfx?.(drawerId !== null);
    this.hudDirty = true;
    return true;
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
    for (const f of this.state.facilities) {
      if (f.level > 0 && f.active) {
        power += f.level * 110 + f.staffCount * 25;
      }
    }
    return power;
  }

  public computeCyclePayrollCost(): number {
    let total = 0;
    for (const f of this.state.facilities) {
      if (f.level <= 0) continue;
      total += f.staffCount * f.salaryPerStaff + (f.active ? f.operatingCost : 0);
    }
    const aliveSoldiers = this.getAliveSoldiers().length;
    total += aliveSoldiers * 40;
    return total;
  }

  private resolveFundsPayment(
    cost: number,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; fromBudget: number; fromPlayerCoins: number; messageAr?: string } {
    if (cost <= 0 || hasInfiniteCoins || IS_DEVELOPER_TEST_MODE) {
      return { ok: true, fromBudget: 0, fromPlayerCoins: 0 };
    }
    if (this.state.militaryBudgetCoins >= cost) {
      this.state.militaryBudgetCoins -= cost;
      return { ok: true, fromBudget: cost, fromPlayerCoins: 0 };
    }
    const totalAvailable = this.state.militaryBudgetCoins + playerCoins;
    if (totalAvailable < cost) {
      return {
        ok: false,
        fromBudget: 0,
        fromPlayerCoins: 0,
        messageAr: `الرصيد غير كافٍ (الميزانية ${this.state.militaryBudgetCoins.toLocaleString()} + عملاتك ${playerCoins.toLocaleString()}) — المطلوب ${cost.toLocaleString()} عملة.`,
      };
    }
    const fromBudget = this.state.militaryBudgetCoins;
    const fromPlayerCoins = cost - fromBudget;
    this.state.militaryBudgetCoins = 0;
    return { ok: true, fromBudget, fromPlayerCoins };
  }

  /**
   * Purchases weapons, gear, missiles, or defense systems and immediately adds them as 3D meshes in the Armory.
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
    const pay = this.resolveFundsPayment(totalCost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'الرصيد غير كافٍ' };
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
    this.state.totalPurchasesCount += 1;
    this.compound.syncArmoryVisuals(this.state.depot);
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'shop',
      `شراء إمداد عسكري: ${itemNameAr}`,
      `أُضيف ×${addedAmount} إلى المستودع (3D) بتكلفة ${totalCost.toLocaleString()} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `تم شراء ${itemNameAr} (×${addedAmount}) وظهوره فوراً داخل المستودع ثلاثي الأبعاد.`,
    };
  }

  public takeItemFromArmory(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    quantity = 1,
  ): { ok: boolean; messageAr: string } {
    const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
    let available = 0;
    let nameAr = id;

    if (kind === 'weapon' && id in MILITARY_WEAPONS_CATALOG) {
      const k = id as MilitaryWeaponId;
      if (IS_DEVELOPER_TEST_MODE && this.state.depot.weapons[k] < qty) {
        this.state.depot.weapons[k] = qty;
      }
      available = this.state.depot.weapons[k];
      nameAr = MILITARY_WEAPONS_CATALOG[k].nameAr;
      if (available < qty) return { ok: false, messageAr: `الكمية غير متوفرة في الدرج (${nameAr}).` };
      if (!IS_DEVELOPER_TEST_MODE) this.state.depot.weapons[k] -= qty;
      this.state.playerHoldings.weapons[k] += qty;
      this.state.consumption.weaponsIssued += qty;
    } else if (kind === 'gear' && id in MILITARY_GEAR_CATALOG) {
      const k = id as MilitaryGearId;
      if (IS_DEVELOPER_TEST_MODE && this.state.depot.gear[k] < qty) {
        this.state.depot.gear[k] = qty;
      }
      available = this.state.depot.gear[k];
      nameAr = MILITARY_GEAR_CATALOG[k].nameAr;
      if (available < qty) return { ok: false, messageAr: `الكمية غير متوفرة في الدرج (${nameAr}).` };
      if (!IS_DEVELOPER_TEST_MODE) this.state.depot.gear[k] -= qty;
      this.state.playerHoldings.gear[k] += qty;
      this.state.consumption.gearIssued += qty;
    } else if (kind === 'missile' && id in MILITARY_MISSILES_CATALOG) {
      const k = id as MilitaryMissileId;
      if (IS_DEVELOPER_TEST_MODE && this.state.depot.missiles[k] < qty) {
        this.state.depot.missiles[k] = qty;
      }
      available = this.state.depot.missiles[k];
      nameAr = MILITARY_MISSILES_CATALOG[k].nameAr;
      if (available < qty) return { ok: false, messageAr: `الكمية غير متوفرة في الدرج (${nameAr}).` };
      if (!IS_DEVELOPER_TEST_MODE) this.state.depot.missiles[k] -= qty;
      this.state.playerHoldings.missiles[k] += qty;
    } else if (kind === 'defense' && id in MILITARY_DEFENSE_SYSTEMS_CATALOG) {
      const k = id as MilitaryDefenseSystemId;
      if (IS_DEVELOPER_TEST_MODE && this.state.depot.defenses[k] < qty) {
        this.state.depot.defenses[k] = qty;
      }
      available = this.state.depot.defenses[k];
      nameAr = MILITARY_DEFENSE_SYSTEMS_CATALOG[k].nameAr;
      if (available < qty) return { ok: false, messageAr: `الشحنات غير متوفرة في الرف (${nameAr}).` };
      if (!IS_DEVELOPER_TEST_MODE) this.state.depot.defenses[k] -= qty;
      this.state.playerHoldings.defenses[k] += qty;
    } else {
      return { ok: false, messageAr: 'عنصر غير صالح.' };
    }

    this.compound.syncArmoryVisuals(this.state.depot);
    this.callbacks.onArmoryDrawerSfx?.(true);
    this.appendLog(
      'armory',
      `استلام معدات: ${nameAr}`,
      `تم استلام ×${qty} من الدرج العسكري إلى حوزتك وتحديث المستودع 3D.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, messageAr: `تم استلام ${nameAr} (×${qty}) وخصمه من المستودع.` };
  }

  public returnItemToArmory(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    quantity = 1,
  ): { ok: boolean; messageAr: string } {
    const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
    let held = 0;
    let nameAr = id;

    if (kind === 'weapon' && id in MILITARY_WEAPONS_CATALOG) {
      const k = id as MilitaryWeaponId;
      held = this.state.playerHoldings.weapons[k];
      nameAr = MILITARY_WEAPONS_CATALOG[k].nameAr;
      if (held < qty) return { ok: false, messageAr: `لا تملك كمية كافية من ${nameAr} لإعادتها.` };
      this.state.playerHoldings.weapons[k] -= qty;
      this.state.depot.weapons[k] += qty;
    } else if (kind === 'gear' && id in MILITARY_GEAR_CATALOG) {
      const k = id as MilitaryGearId;
      held = this.state.playerHoldings.gear[k];
      nameAr = MILITARY_GEAR_CATALOG[k].nameAr;
      if (held < qty) return { ok: false, messageAr: `لا تملك كمية كافية من ${nameAr} لإعادتها.` };
      this.state.playerHoldings.gear[k] -= qty;
      this.state.depot.gear[k] += qty;
    } else if (kind === 'missile' && id in MILITARY_MISSILES_CATALOG) {
      const k = id as MilitaryMissileId;
      held = this.state.playerHoldings.missiles[k];
      nameAr = MILITARY_MISSILES_CATALOG[k].nameAr;
      if (held < qty) return { ok: false, messageAr: `لا تملك كمية كافية من ${nameAr} لإعادتها.` };
      this.state.playerHoldings.missiles[k] -= qty;
      this.state.depot.missiles[k] += qty;
    } else if (kind === 'defense' && id in MILITARY_DEFENSE_SYSTEMS_CATALOG) {
      const k = id as MilitaryDefenseSystemId;
      held = this.state.playerHoldings.defenses[k];
      nameAr = MILITARY_DEFENSE_SYSTEMS_CATALOG[k].nameAr;
      if (held < qty) return { ok: false, messageAr: `لا تملك شحنات كافية من ${nameAr} لإعادتها.` };
      this.state.playerHoldings.defenses[k] -= qty;
      this.state.depot.defenses[k] += qty;
    } else {
      return { ok: false, messageAr: 'عنصر غير صالح.' };
    }

    this.compound.syncArmoryVisuals(this.state.depot);
    this.callbacks.onArmoryDrawerSfx?.(false);
    this.appendLog(
      'armory',
      `إعادة للمستودع: ${nameAr}`,
      `تمت إعادة ×${qty} إلى الدرج المخصص في المستودع 3D.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, messageAr: `تمت إعادة ${nameAr} (×${qty}) إلى المستودع بنجاح.` };
  }

  public reorderArmoryItem(
    kind: 'weapon' | 'gear' | 'missile' | 'defense',
    id: string,
    direction: 'up' | 'down',
  ): void {
    const arr =
      kind === 'weapon'
        ? (this.state.armoryOrder.weaponsOrder as string[])
        : kind === 'gear'
          ? (this.state.armoryOrder.gearOrder as string[])
          : kind === 'missile'
            ? (this.state.armoryOrder.missilesOrder as string[])
            : (this.state.armoryOrder.defensesOrder as string[]);
    const idx = arr.indexOf(id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
  }

  public autoSortArmory(kind: 'weapon' | 'gear' | 'missile' | 'defense'): void {
    if (kind === 'weapon') {
      this.state.armoryOrder.weaponsOrder.sort(
        (a, b) => this.state.depot.weapons[b] - this.state.depot.weapons[a],
      );
    } else if (kind === 'gear') {
      this.state.armoryOrder.gearOrder.sort(
        (a, b) => this.state.depot.gear[b] - this.state.depot.gear[a],
      );
    } else if (kind === 'missile') {
      this.state.armoryOrder.missilesOrder.sort(
        (a, b) => this.state.depot.missiles[b] - this.state.depot.missiles[a],
      );
    } else {
      this.state.armoryOrder.defensesOrder.sort(
        (a, b) => this.state.depot.defenses[b] - this.state.depot.defenses[a],
      );
    }
    this.callbacks.onTerminalBeepSfx();
    this.appendLog('armory', 'ترتيب تلقائي للمستودع', 'تمت إعادة تنظيم الأدراج حسب الكمية المتوفرة.');
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
  }

  public pinArmoryDrawer(drawerId: string | null): void {
    this.state.armoryOrder.pinnedDrawerId =
      this.state.armoryOrder.pinnedDrawerId === drawerId ? null : drawerId;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
  }

  public upgradeTrainingDrills(
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    if (this.state.trainingDrillLevel >= 10) {
      return { ok: false, cost: 0, messageAr: 'ساحة التدريب في الحد الأقصى (مستوى 10).' };
    }
    const cost = this.state.trainingDrillLevel * 1800;
    const pay = this.resolveFundsPayment(cost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'رصيد غير كافٍ' };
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
      cost: pay.fromPlayerCoins,
      messageAr: `تمت ترقية برامج التدريب إلى المستوى ${this.state.trainingDrillLevel}!`,
    };
  }

  /**
   * Recruits an adult KIRO CITY citizen into active military service.
   * Immediately consumes 1 weapon + 1 gear set from the depot and updates 3D armory visuals.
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
    if (!IS_DEVELOPER_TEST_MODE && (this.state.depot.weapons[weaponId] ?? 0) < 1) {
      const wName = MILITARY_WEAPONS_CATALOG[weaponId].nameAr;
      return { ok: false, messageAr: `نفد مخزون السلاح (${wName})! اشترِ من المستودع أولاً.` };
    }
    if (!IS_DEVELOPER_TEST_MODE && (this.state.depot.gear[gearId] ?? 0) < 1) {
      const gName = MILITARY_GEAR_CATALOG[gearId].nameAr;
      return { ok: false, messageAr: `نفد مخزون المعدات (${gName})! اشترِ من المستودع أولاً.` };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      this.state.depot.weapons[weaponId] -= 1;
      this.state.depot.gear[gearId] -= 1;
    }
    this.state.consumption.weaponsIssued += 1;
    this.state.consumption.gearIssued += 1;
    this.compound.syncArmoryVisuals(this.state.depot);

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
      recruitedByPlayer: true,
      trainingCount: 0,
      accompanyingPlayer: false,
      activeMission: null,
      missionTargetId: null,
      missionStartedAtMs: 0,
      missionEndsAtMs: 0,
      missionLastReportAr: null,
    };

    this.state.soldiers.push(newSoldier);
    this.spawnSoldierRig(newSoldier);
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'recruit',
      `تجنيد ${nameAr}`,
      `استلم ${weaponSpec.nameAr} و${gearSpec.nameAr} (خُصمت من المستودع 3D) وتمركز في ${MILITARY_POST_ANCHORS[post].nameAr}.`,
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
    if (!s || s.activeMission) return false;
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
    if (s.activeMission) return { ok: false, messageAr: 'استدعِ الجندي من المهمة أولاً لتعديل تجهيزاته.' };

    if (weaponId !== s.weaponId && (this.state.depot.weapons[weaponId] ?? 0) < 1) {
      return { ok: false, messageAr: 'لا يوجد سلاح متاح من هذا النوع في المستودع.' };
    }
    if (gearId !== s.gearId && (this.state.depot.gear[gearId] ?? 0) < 1) {
      return { ok: false, messageAr: 'لا يوجد درع متاح من هذا النوع في المستودع.' };
    }

    if (weaponId !== s.weaponId) {
      // Living soldier returns previous intact weapon to depot before equipping new one
      this.state.depot.weapons[s.weaponId] = (this.state.depot.weapons[s.weaponId] ?? 0) + 1;
      this.state.depot.weapons[weaponId] -= 1;
      this.state.consumption.weaponsIssued += 1;
      s.weaponId = weaponId;
    }
    if (gearId !== s.gearId) {
      this.state.depot.gear[s.gearId] = (this.state.depot.gear[s.gearId] ?? 0) + 1;
      this.state.depot.gear[gearId] -= 1;
      this.state.consumption.gearIssued += 1;
      s.gearId = gearId;
      const rankSpec = getMilitaryRankSpec(s.rank);
      const gearSpec = MILITARY_GEAR_CATALOG[gearId];
      s.maxHp = 180 + gearSpec.hpBonus + rankSpec.hpBonus + (s.level - 1) * 28;
      s.hp = s.maxHp;
    }

    this.compound.syncArmoryVisuals(this.state.depot);
    this.rebuildSoldierRigs();
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'equip',
      `تحديث تسليح ${s.nameAr}`,
      `تسليح جديد: ${MILITARY_WEAPONS_CATALOG[weaponId].nameAr} + ${MILITARY_GEAR_CATALOG[gearId].nameAr}.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, messageAr: `تم تجهيز ${s.nameAr} وخصم العتاد الجديد من المستودع 3D.` };
  }

  public trainSoldierManual(
    soldierId: string,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const s = this.state.soldiers.find((x) => x.id === soldierId && x.alive);
    if (!s) return { ok: false, cost: 0, messageAr: 'الجندي غير متاح.' };
    if (s.activeMission) return { ok: false, cost: 0, messageAr: 'الجندي في مهمة حالياً.' };

    const cost = 120;
    const pay = this.resolveFundsPayment(cost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'رصيد غير كافٍ' };
    }

    const now = Date.now();
    const xpGain = 85 + this.state.trainingDrillLevel * 20;
    s.xp += xpGain;
    s.hp = s.maxHp;
    s.lastTrainedAtMs = now;
    s.trainingCount = (s.trainingCount ?? 0) + 1;
    this.state.totalSpentCoins += cost;
    this.applySoldierProgress(s, now);

    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'rank',
      `تدريب ميداني مكثف: ${s.nameAr}`,
      `اكتسب +${xpGain} خبرة واستعاد كامل صحته (المستوى ${s.level} · التدريب ×${s.trainingCount}).`,
      now,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `تم تدريب ${s.nameAr} (+${xpGain} XP) بتكلفة ${cost} عملة — مؤهل للمرافقة والقتال.`,
    };
  }

  public setSoldiersAccompany(
    soldierIds: string[],
    accompany: boolean,
    playerPos?: THREE.Vector3,
  ): { ok: boolean; messageAr: string } {
    if (soldierIds.length === 0) {
      return { ok: false, messageAr: 'اختر جندياً واحداً على الأقل من قائمتك أولاً.' };
    }

    const targets = this.state.soldiers.filter((s) => soldierIds.includes(s.id));
    if (targets.length === 0) {
      return { ok: false, messageAr: 'لم يتم العثور على الجنود المحددين.' };
    }

    if (accompany) {
      const blocked = targets.filter((s) => !isSoldierEligibleForCompanion(s));
      const eligible = targets.filter((s) => isSoldierEligibleForCompanion(s));
      if (eligible.length === 0) {
        const first = blocked[0];
        if (!first.alive) {
          return { ok: false, messageAr: 'لا يمكن إرسال جندي سقط في المعركة.' };
        }
        if (first.activeMission) {
          return { ok: false, messageAr: `الجندي ${first.nameAr} مرتبط بمهمة عسكرية حالياً.` };
        }
        if (!first.recruitedByPlayer) {
          return {
            ok: false,
            messageAr: `غير مسموح: ${first.nameAr} لم يجنّده اللاعب (لا يُسمح إلا بالجنود الذين جنّدهم ودرّبهم اللاعب).`,
          };
        }
        return {
          ok: false,
          messageAr: `يجب تدريب ${first.nameAr} يدوياً في ساحة التدريب قبل إرساله لمرافقتك.`,
        };
      }

      eligible.forEach((s, idx) => {
        s.accompanyingPlayer = true;
        const rig = this.soldierRigs.get(s.id);
        if (rig) {
          if (rig.root.parent !== this.companionRoot) {
            rig.root.parent?.remove(rig.root);
            this.companionRoot.add(rig.root);
          }
          if (playerPos) {
            const angle = (idx / Math.max(1, eligible.length)) * Math.PI * 2;
            const distFromPlayer = Math.hypot(
              rig.root.position.x - playerPos.x,
              rig.root.position.z - playerPos.z,
            );
            if (distFromPlayer > 30) {
              rig.root.position.set(
                playerPos.x + Math.cos(angle) * 2.6,
                playerPos.y,
                playerPos.z + Math.sin(angle) * 2.6,
              );
            }
          }
          rig.root.visible = true;
        }
      });

      this.callbacks.onTerminalBeepSfx();
      this.appendLog(
        'mission',
        `مرافقة ميدانية: ${eligible.length} جندي`,
        `انضم ${eligible.map((x) => x.nameAr).slice(0, 3).join('، ')} لمرافقة اللاعب والقتال بجانبه بأسلحتهم ورتبهم.`,
      );
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
      const blockedNote =
        blocked.length > 0 ? ` (تم استبعاد ${blocked.length} لعدم استيفاء التجنيد والتدريب)` : '';
      return {
        ok: true,
        messageAr: `انطلق ${eligible.length} جندي لمرافقتك والقتال بجانبك!${blockedNote}`,
      };
    }

    const returned: MilitarySoldierState[] = [];
    for (const s of targets) {
      if (!s.accompanyingPlayer) continue;
      s.accompanyingPlayer = false;
      returned.push(s);
      const rig = this.soldierRigs.get(s.id);
      if (rig) {
        if (rig.root.parent !== this.root) {
          rig.root.parent?.remove(rig.root);
          this.root.add(rig.root);
        }
        const anchor = MILITARY_POST_ANCHORS[s.post];
        rig.root.position.set(anchor.x, anchor.y, anchor.z);
        rig.root.visible = !s.activeMission && s.alive;
      }
    }

    if (returned.length === 0) {
      return { ok: false, messageAr: 'لا يوجد جنود مرافقون ضمن التحديد لإرجاعهم للقاعدة.' };
    }

    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'equip',
      `عودة ${returned.length} جندي إلى القاعدة`,
      `عاد ${returned.map((x) => x.nameAr).slice(0, 3).join('، ')} إلى مواقعهم بالقاعدة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تمت إعادة ${returned.length} جندي إلى مواقعهم في القاعدة العسكرية.`,
    };
  }

  public recallAllAccompaniedSoldiers(): { ok: boolean; messageAr: string } {
    const ids = this.state.soldiers
      .filter((s) => s.alive && s.accompanyingPlayer)
      .map((s) => s.id);
    if (ids.length === 0) {
      return { ok: false, messageAr: 'لا يوجد جنود يرافقونك حالياً.' };
    }
    return this.setSoldiersAccompany(ids, false);
  }

  public setCompanionOrder(
    order: SoldierTacticalOrder,
    anchorPos?: THREE.Vector3,
  ): { ok: boolean; messageAr: string } {
    this.state.companionOrder = order;
    if (order === 'defend' && anchorPos) {
      this.state.defendAnchor = {
        x: Number(anchorPos.x.toFixed(2)),
        z: Number(anchorPos.z.toFixed(2)),
      };
    } else if (order !== 'defend') {
      this.state.defendAnchor = null;
    }

    const orderSpec = MILITARY_TACTICAL_ORDERS.find((o) => o.id === order);
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'mission',
      `أمر تكتيكي للجنود: ${orderSpec?.labelAr ?? order}`,
      orderSpec?.shortDescAr ?? 'تم تحديث التشكيل التكتيكي للجنود المرافقين.',
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تم تنفيذ أمر "${orderSpec?.labelAr ?? order}" للجنود المرافقين.`,
    };
  }

  public deploySoldiersToMission(
    soldierIds: string[],
    missionType: MilitaryMissionType,
    targetId?: MilitaryTargetRegionId,
  ): { ok: boolean; messageAr: string } {
    const spec = MILITARY_MISSIONS_CATALOG[missionType];
    const ready = this.state.soldiers.filter(
      (s) => s.alive && !s.activeMission && soldierIds.includes(s.id),
    );
    if (ready.length === 0) {
      return { ok: false, messageAr: 'اختر جندياً حياً متاحاً غير مرتبط بمهمة حالياً.' };
    }

    const now = Date.now();
    const chosenTarget = targetId ?? this.state.selectedTargetId;
    for (const s of ready) {
      s.accompanyingPlayer = false;
      s.activeMission = missionType;
      s.missionTargetId = chosenTarget;
      s.missionStartedAtMs = now;
      s.missionEndsAtMs = now + spec.durationSec * 1000;
      const rig = this.soldierRigs.get(s.id);
      if (rig) {
        if (rig.root.parent !== this.root) {
          rig.root.parent?.remove(rig.root);
          this.root.add(rig.root);
        }
        rig.root.visible = false;
      }
    }

    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'mission',
      `انطلاق فرقة إلى مهمة: ${spec.nameAr}`,
      `تم إرسال ${ready.length} جندي (${ready.map((x) => x.nameAr).slice(0, 3).join('، ')}) — المدة ${spec.durationSec} ثانية.`,
      now,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تم إرسال ${ready.length} جندي إلى مهمة "${spec.nameAr}" بنجاح!`,
    };
  }

  public recallSoldiersFromMission(soldierIds: string[]): { ok: boolean; messageAr: string } {
    const deployed = this.state.soldiers.filter(
      (s) => s.alive && s.activeMission && soldierIds.includes(s.id),
    );
    if (deployed.length === 0) {
      return { ok: false, messageAr: 'لا يوجد جنود منتشرون من المحددين لاستدعائهم.' };
    }

    const now = Date.now();
    for (const s of deployed) {
      s.activeMission = null;
      s.missionTargetId = null;
      s.missionStartedAtMs = 0;
      s.missionEndsAtMs = 0;
      s.missionLastReportAr = 'تم استدعاء الوحدة للعودة إلى القاعدة بسلام.';
      const rig = this.soldierRigs.get(s.id);
      if (rig) rig.root.visible = true;
    }

    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'mission',
      `استدعاء ${deployed.length} جندي للقاعدة`,
      `عاد المجندون (${deployed.map((d) => d.nameAr).slice(0, 3).join('، ')}) إلى مواقعهم بالقاعدة.`,
      now,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      messageAr: `تم استدعاء ${deployed.length} جندي إلى القاعدة بنجاح.`,
    };
  }

  private resolveCompletedMissions(nowMs: number): void {
    const completedSoldiers = this.state.soldiers.filter(
      (s) => s.alive && s.activeMission && s.missionEndsAtMs > 0 && nowMs >= s.missionEndsAtMs,
    );
    if (completedSoldiers.length === 0) return;

    // Group by missionType so squad reports stay clean
    const byMission = new Map<MilitaryMissionType, MilitarySoldierState[]>();
    for (const s of completedSoldiers) {
      const mt = s.activeMission!;
      const list = byMission.get(mt) ?? [];
      list.push(s);
      byMission.set(mt, list);
    }

    const droneFacility = this.state.facilities.find((f) => f.id === 'drone-helipad' && f.active);
    const droneLootMul = 1 + (droneFacility?.level ?? 0) * 0.18;

    for (const [mType, squad] of byMission.entries()) {
      const spec = MILITARY_MISSIONS_CATALOG[mType];
      const squadPower = squad.reduce((sum, s) => {
        const w = MILITARY_WEAPONS_CATALOG[s.weaponId].attackBonus;
        const g = MILITARY_GEAR_CATALOG[s.gearId].defenseBonus;
        return sum + w + g + s.level * 14;
      }, 0);

      let coinsEarned = Math.round(spec.baseCoinsReward * squad.length * 0.72 * droneLootMul);
      const xpEarned = Math.round(spec.baseXpReward * (1 + squad.length * 0.12));
      const enemiesDefeated = Math.max(2, Math.round((squadPower / 55) * (mType === 'enemy_raid' ? 2.2 : 1.3)));

      const gearLostAr: string[] = [];
      let casualtiesCount = 0;

      for (const s of squad) {
        s.activeMission = null;
        s.missionStartedAtMs = 0;
        s.missionEndsAtMs = 0;
        s.missionsCount += 1;

        const targetId = s.missionTargetId;
        s.missionTargetId = null;

        const survivalBonus = Math.min(0.16, s.level * 0.008 + MILITARY_GEAR_CATALOG[s.gearId].defenseBonus * 0.002);
        const deathProb = Math.max(0.01, spec.casualtyRisk - survivalBonus);

        if (mType !== 'city_patrol' && Math.random() < deathProb) {
          // Casualty in mission: gear permanently lost!
          const wName = MILITARY_WEAPONS_CATALOG[s.weaponId].nameAr;
          const gName = MILITARY_GEAR_CATALOG[s.gearId].nameAr;
          gearLostAr.push(`${s.nameAr}: ${wName} + ${gName}`);
          casualtiesCount += 1;
          s.missionLastReportAr = `سقط أثناء مهمة "${spec.nameAr}" وفُقدت معداته نهائياً.`;
          this.damageSoldier(s.id, 999999);
        } else {
          s.xp += xpEarned;
          s.kills += Math.max(1, Math.round(enemiesDefeated / squad.length));
          s.missionLastReportAr = `أتم "${spec.nameAr}" بنجاح (+${xpEarned} خبرة).`;
          this.applySoldierProgress(s, nowMs);
          const rig = this.soldierRigs.get(s.id);
          if (rig) rig.root.visible = true;

          if (mType === 'war_siege') {
            this.callbacks.onDamageConquestTarget(280 + s.level * 25);
          } else if (mType === 'enemy_raid' && targetId) {
            const tgt = this.state.targets.find((t) => t.id === targetId);
            if (tgt) {
              tgt.hp = Math.max(0, tgt.hp - (360 + s.level * 30));
              tgt.strikesReceived += 1;
            }
          }
        }
      }

      if (casualtiesCount === squad.length) {
        coinsEarned = Math.round(coinsEarned * 0.2);
      }

      this.state.totalEnemiesNeutralized += enemiesDefeated;
      this.callbacks.onGrantCoins?.(coinsEarned);

      const outcome: MilitaryMissionResultEntry['outcome'] =
        casualtiesCount === 0 ? 'victory' : casualtiesCount < squad.length ? 'partial' : 'loss';

      const summaryAr =
        casualtiesCount === 0
          ? `انتصار كامل! غنيمة ${coinsEarned.toLocaleString()} عملة و+${enemiesDefeated} خسائر بالعدو دون أي فقدان للمعدات.`
          : `انتهت العملية بسقوط ${casualtiesCount} جندي وفقدان معداتهم نهائياً، مع إلحاق ${enemiesDefeated} إصابة بالعدو.`;

      this.state.missionResults.push({
        id: `mres-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        missionType: mType,
        missionTitleAr: spec.nameAr,
        squadNamesAr: squad.map((q) => q.nameAr),
        outcome,
        summaryAr,
        coinsEarned,
        xpEarned,
        enemiesDefeated,
        casualtiesCount,
        gearLostAr,
        timestampMs: nowMs,
      });
      if (this.state.missionResults.length > 20) {
        this.state.missionResults.splice(0, this.state.missionResults.length - 20);
      }

      this.appendLog('mission', `تقرير مهمة: ${spec.nameAr}`, summaryAr, nowMs);
      this.callbacks.onToast(`🎖️ ${spec.nameAr}: ${summaryAr}`);
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
    }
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
    this.appendLog('shadow', `تمركز الظل ${sh.nameAr}`, `تعيين الظل لحماية ${anchor.nameAr}.`);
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
   * Manual launch of an offensive missile from the Missile Desk against outer target regions.
   * Requires both missile stock >= 1 and payment of launchCost. Never fires automatically.
   */
  public launchOffensiveMissile(
    missileId: MilitaryMissileId,
    targetId: MilitaryTargetRegionId,
    playerCoins = 0,
    hasInfiniteCoins = true,
  ): { ok: boolean; cost: number; messageAr: string } {
    const stock = this.state.depot.missiles[missileId] ?? 0;
    const spec = MILITARY_MISSILES_CATALOG[missileId];
    if (!IS_DEVELOPER_TEST_MODE && stock < 1) {
      return {
        ok: false,
        cost: 0,
        messageAr: `نفد مخزون ${spec.nameAr}! اشترِ المزيد من مستودع الأسلحة.`,
      };
    }
    const target = this.state.targets.find((t) => t.id === targetId);
    if (!target) {
      return { ok: false, cost: 0, messageAr: 'الهدف الاستراتيجي غير موجود.' };
    }

    const armoryBldg = this.state.buildings.find((b) => b.id === 'base-armory-silos');
    if (armoryBldg?.collapsed) {
      return {
        ok: false,
        cost: 0,
        messageAr: 'منصات الصواريخ منهارة! أصلح مستودع الذخيرة ومنصات الصواريخ أولاً.',
      };
    }

    const pay = this.resolveFundsPayment(spec.launchCost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'رصيد غير كافٍ لتكلفة الإطلاق.' };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      this.state.depot.missiles[missileId] -= 1;
    }
    this.state.totalMissilesFired += 1;
    this.state.consumption.missilesFired += 1;
    this.state.totalSpentCoins += spec.launchCost;
    this.state.selectedMissileId = missileId;
    this.state.selectedTargetId = targetId;
    this.compound.syncArmoryVisuals(this.state.depot);

    const radarFac = this.state.facilities.find((f) => f.id === 'radar-array' && f.active);
    const dmgMultiplier = 1 + (radarFac?.level ?? 0) * 0.12;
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
        damage: Math.round(spec.damage * dmgMultiplier),
        blastRadius: spec.blastRadius,
        targetRegionId: target.id,
      });
    }
    this.nextSiloIdx = (this.nextSiloIdx + 1) % MILITARY_SILO_POSITIONS.length;

    this.lastImpactFlashAtMs = Date.now();
    this.callbacks.onMissileLaunchSfx(spec.category === 'orbital');
    this.callbacks.onCameraShake(spec.category === 'orbital' ? 0.52 : 0.36);
    this.appendLog(
      'missile_launch',
      `إطلاق يدوي: ${spec.nameAr}`,
      `استهداف ${target.nameAr} (تكلفة الإطلاق: ${spec.launchCost} · المتبقي بالمخزون: ${this.state.depot.missiles[missileId]}).`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `تم إطلاق ${spec.nameAr} يدوياً نحو ${target.nameAr}!`,
    };
  }

  /**
   * Manual launch of a ballistic strike to exact player-selected coordinates in any city (KIRO CITY, CITY CONQUEST, Base, or world sector).
   * Strictly manual — never triggers automatically.
   */
  public launchManualCoordinateStrike(
    missileId: MilitaryMissileId,
    target: MilitaryManualStrikeTarget,
    playerCoins = 0,
    hasInfiniteCoins = true,
  ): { ok: boolean; cost: number; messageAr: string } {
    const stock = this.state.depot.missiles[missileId] ?? 0;
    const spec = MILITARY_MISSILES_CATALOG[missileId];
    if (!spec) {
      return { ok: false, cost: 0, messageAr: 'نوع القذيفة غير صالح.' };
    }
    if (!IS_DEVELOPER_TEST_MODE && stock < 1) {
      return {
        ok: false,
        cost: 0,
        messageAr: `نفد مخزون ${spec.nameAr}! اشترِ المزيد من مستودع الأسلحة.`,
      };
    }

    const armoryBldg = this.state.buildings.find((b) => b.id === 'base-armory-silos');
    if (armoryBldg?.collapsed) {
      return {
        ok: false,
        cost: 0,
        messageAr: 'منصات الصواريخ منهارة! أصلح مستودع الذخيرة ومنصات الصواريخ من قسم BUILD & REPAIR أولاً.',
      };
    }

    const pay = this.resolveFundsPayment(spec.launchCost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'رصيد غير كافٍ لتكلفة الإطلاق.' };
    }

    this.setManualStrikeTarget(target);
    if (!IS_DEVELOPER_TEST_MODE) {
      this.state.depot.missiles[missileId] -= 1;
    }
    this.state.totalMissilesFired += 1;
    this.state.consumption.missilesFired += 1;
    this.state.totalSpentCoins += spec.launchCost;
    this.state.selectedMissileId = missileId;
    this.compound.syncArmoryVisuals(this.state.depot);

    const radarFac = this.state.facilities.find((f) => f.id === 'radar-array' && f.active);
    const dmgMultiplier = 1 + (radarFac?.level ?? 0) * 0.12;
    const warheads = spec.warheads;

    for (let w = 0; w < warheads; w++) {
      const siloIdx = (this.nextSiloIdx + w) % MILITARY_SILO_POSITIONS.length;
      this.siloTimers[siloIdx] = 2.6;
      const silo = MILITARY_SILO_POSITIONS[siloIdx];
      const spreadX = warheads > 1 ? (w - 1) * 5.5 : 0;
      const spreadZ = warheads > 1 ? (w % 2 === 0 ? -3.5 : 3.5) : 0;
      const endVec = new THREE.Vector3(
        target.worldX + spreadX,
        1.1,
        target.worldZ + spreadZ,
      );

      this.spawnMissileArc({
        isIncomingEnemy: false,
        isInterceptor: false,
        missileId,
        start: new THREE.Vector3(silo.x, 1.4, silo.z),
        end: endVec,
        peakY: spec.category === 'orbital' ? 68 : 42 + w * 4,
        duration: spec.flightDurationSec + w * 0.22,
        colorHex: spec.accentHex,
        damage: Math.round(spec.damage * dmgMultiplier),
        blastRadius: spec.blastRadius,
        targetBuildingId: target.buildingId,
        targetRegionId: target.targetRegionId,
      });
    }
    this.nextSiloIdx = (this.nextSiloIdx + 1) % MILITARY_SILO_POSITIONS.length;

    const evacReason = `إنذار قصف يدوي على ${target.labelAr} — إخلاء السكان إلى الأماكن الآمنة!`;
    this.activateAlarm(evacReason, 28);
    this.callbacks.onBombardmentEvacuation?.(
      evacReason,
      new THREE.Vector3(target.worldX, 0, target.worldZ),
    );
    this.callbacks.onRecordEconomyExpense?.(
      `تكلفة إطلاق صاروخ (${spec.nameAr})`,
      spec.launchCost,
      'مكتب القذائف العسكري',
    );

    this.lastImpactFlashAtMs = Date.now();
    this.callbacks.onMissileLaunchSfx(spec.category === 'orbital');
    this.callbacks.onCameraShake(spec.category === 'orbital' ? 0.52 : 0.36);
    this.appendLog(
      'missile_launch',
      `قصف يدوي: ${spec.nameAr} -> ${target.labelAr}`,
      `إحداثيات الهدف (${Math.round(target.worldX)}, ${Math.round(target.worldZ)}) · التكلفة ${spec.launchCost} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `🚀 تم إطلاق ${spec.nameAr} يدوياً نحو ${target.labelAr}!`,
    };
  }

  /**
   * Manual launch from the Missile Management Desk against a KIRO CITY zone or active incoming threat.
   */
  public launchManualDefenseStrike(
    missileId: MilitaryMissileId,
    options: { threatId?: string; buildingId?: MilitaryBuildingId },
    playerCoins = 0,
    hasInfiniteCoins = true,
  ): { ok: boolean; cost: number; messageAr: string } {
    const stock = this.state.depot.missiles[missileId] ?? 0;
    const spec = MILITARY_MISSILES_CATALOG[missileId];
    if (!IS_DEVELOPER_TEST_MODE && stock < 1) {
      return {
        ok: false,
        cost: 0,
        messageAr: `لا يوجد مخزون كافٍ من ${spec.nameAr}.`,
      };
    }

    const armoryBldg = this.state.buildings.find((b) => b.id === 'base-armory-silos');
    if (armoryBldg?.collapsed) {
      return {
        ok: false,
        cost: 0,
        messageAr: 'منصات الصواريخ منهارة! أصلح مستودع الذخيرة أولاً.',
      };
    }

    const threat = options.threatId
      ? this.state.incomingThreats.find((th) => th.id === options.threatId && !th.intercepted)
      : undefined;
    const bId = threat?.targetBuildingId ?? options.buildingId ?? this.state.selectedCityZoneId;
    const bldg = this.state.buildings.find((b) => b.id === bId) ?? this.state.buildings[0];

    const pay = this.resolveFundsPayment(spec.launchCost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'رصيد غير كافٍ.' };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      this.state.depot.missiles[missileId] -= 1;
    }
    this.state.totalMissilesFired += 1;
    this.state.consumption.missilesFired += 1;
    this.state.totalSpentCoins += spec.launchCost;
    this.compound.syncArmoryVisuals(this.state.depot);

    if (threat) {
      threat.intercepted = true;
    }

    const siloIdx = this.nextSiloIdx % MILITARY_SILO_POSITIONS.length;
    this.nextSiloIdx = (this.nextSiloIdx + 1) % MILITARY_SILO_POSITIONS.length;
    this.siloTimers[siloIdx] = 2.2;
    const silo = MILITARY_SILO_POSITIONS[siloIdx];

    const start = new THREE.Vector3(silo.x, 1.4, silo.z);
    const end = threat
      ? new THREE.Vector3((silo.x + bldg.x) * 0.5, 22, (silo.z + bldg.z) * 0.5)
      : new THREE.Vector3(bldg.x, 1.2, bldg.z);

    this.spawnMissileArc({
      isIncomingEnemy: false,
      isInterceptor: Boolean(threat) || spec.category === 'interceptor',
      missileId,
      start,
      end,
      peakY: threat ? 32 : 38,
      duration: spec.flightDurationSec,
      colorHex: spec.accentHex,
      damage: threat ? 0 : spec.damage,
      blastRadius: spec.blastRadius,
      threatId: threat?.id,
    });

    // Check if remaining active threats are cleared
    const stillActiveThreats = this.state.incomingThreats.some((th) => !th.intercepted);
    if (threat && !stillActiveThreats) {
      this.state.alarmActive = false;
      this.state.evacuationActive = false;
      this.state.alarmReasonAr = null;
    }

    this.lastImpactFlashAtMs = Date.now();
    this.callbacks.onMissileLaunchSfx(spec.category === 'orbital');
    this.callbacks.onCameraShake(0.45);
    this.appendLog(
      'defense_intercept',
      threat ? `اعتراض يدوي ناجح: ${threat.sourceNameAr}` : `ضربة ميدانية على قطاع ${bldg.nameAr}`,
      threat
        ? `تم إسقاط التهديد الجوي المتجه نحو ${bldg.nameAr} يدوياً بـ ${spec.nameAr}.`
        : `تم توجيه ${spec.nameAr} لحماية قطاع ${bldg.nameAr} وتطهير المغيرين.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: threat
        ? `تم اعتراض التهديد فوق ${bldg.nameAr} يدوياً!`
        : `تم إطلاق ${spec.nameAr} فوق ${bldg.nameAr}!`,
    };
  }

  /**
   * Allows external raid triggers to fire only if NOT auto-intercepted; creates manual threat or direct defense request.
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
    this.state.consumption.missilesFired += 1;
    this.compound.syncArmoryVisuals(this.state.depot);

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

    this.lastImpactFlashAtMs = Date.now();
    this.callbacks.onMissileLaunchSfx(false);
    this.appendLog(
      'defense_intercept',
      `إطلاق دفاعي يدوي: ${spec.nameAr}`,
      `استهداف موقع تهديد عند (${Math.round(targetPos.x)}, ${Math.round(targetPos.z)}).`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return true;
  }

  /**
   * Registers an incoming hostile attack/threat with a countdown so the player
   * must manually intercept it from the Missile Desk (NO automatic missile use!).
   */
  public triggerHostileAttackEvent(
    targetBuildingId?: MilitaryBuildingId,
    rawDamage = 850,
    reasonAr = 'رصد صاروخ معادٍ متجه نحو القطاع — افتح مكتب القذائف للاعتراض اليدوي!',
  ): void {
    const aliveBuildings = this.state.buildings.filter((b) => !b.collapsed);
    const chosen =
      (targetBuildingId
        ? this.state.buildings.find((b) => b.id === targetBuildingId)
        : undefined) ??
      aliveBuildings[Math.floor(Math.random() * Math.max(1, aliveBuildings.length))] ??
      this.state.buildings[0];

    const now = Date.now();
    const radarBonusSec = (this.state.facilities.find((f) => f.id === 'radar-array' && f.active)?.level ?? 0) * 3;
    const impactDelaySec = 16 + radarBonusSec;

    const threat: MilitaryIncomingThreat = {
      id: `threat-${now.toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      sourceNameAr: reasonAr.includes('من') ? reasonAr : 'هجوم معادٍ مرصود',
      targetBuildingId: chosen.id,
      targetNameAr: chosen.nameAr,
      rawDamage,
      detectedAtMs: now,
      impactAtMs: now + impactDelaySec * 1000,
      intercepted: false,
    };

    this.state.incomingThreats.push(threat);
    if (this.state.incomingThreats.length > 8) {
      this.state.incomingThreats.splice(0, this.state.incomingThreats.length - 8);
    }

    this.activateAlarm(reasonAr, impactDelaySec + 12);
    this.callbacks.onToast(`🚨 ${chosen.nameAr} تحت الاستهداف! افتح مكتب القذائف للاعتراض خلال ${impactDelaySec} ثانية!`);
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
  }

  public triggerManualAttackScenario(buildingId: MilitaryBuildingId, rawDamage = 900): void {
    const chosen = this.state.buildings.find((b) => b.id === buildingId) ?? this.state.buildings[0];
    this.triggerHostileAttackEvent(
      chosen.id,
      rawDamage,
      `مناورة/هجوم طارئ يستهدف ${chosen.nameAr}`,
    );
  }

  public toggleManualEvacuation(active: boolean): void {
    const now = Date.now();
    if (active) {
      this.state.alarmActive = true;
      this.state.evacuationActive = true;
      this.state.alarmReasonAr = 'أمر إخلاء يدوي من غرفة القيادة — انتقال السكان للملاجئ الآمنة';
      this.state.alarmExpiresAtMs = Math.max(this.state.alarmExpiresAtMs, now + 45_000);
      this.callbacks.onAlarmSirenSfx();
      this.appendLog('alarm', 'تفعيل الإخلاء المدني يدوياً', 'تم توجيه جميع مواطني KIRO CITY إلى الملاجئ والبيوت.');
    } else {
      this.clearAlarm();
      this.appendLog('alarm', 'إنهاء حالة الإخلاء والعودة للحياة الطبيعية', 'تم إعلان الأمان داخل الأحياء.');
    }
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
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

  public buyBuildingMaterial(
    materialId: MilitaryBuildingMaterialId,
    quantity: number,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const spec = MILITARY_BUILDING_MATERIALS_CATALOG[materialId];
    if (!spec) return { ok: false, cost: 0, messageAr: 'مادة البناء غير معروفة.' };
    const qty = Math.max(1, Math.min(200, Math.floor(quantity)));
    const totalCost = spec.pricePerUnit * qty;
    const pay = this.resolveFundsPayment(totalCost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'الرصيد غير كافٍ لشراء مواد البناء.' };
    }

    this.state.buildingMaterials[materialId] += qty;
    this.state.totalSpentCoins += totalCost;
    this.state.totalPurchasesCount += 1;
    this.callbacks.onTerminalBeepSfx();
    this.callbacks.onRecordEconomyExpense?.(
      `شراء مواد بناء: ${spec.nameAr} (×${qty})`,
      totalCost,
      'متجر البناء والإصلاحات',
    );
    this.appendLog(
      'build_repair',
      `شراء مواد بناء: ${spec.nameAr}`,
      `أُضيف ×${qty} للمخزون بتكلفة ${totalCost.toLocaleString()} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `✅ تم شراء ×${qty} من ${spec.nameAr} وإضافتها إلى مخزون البناء.`,
    };
  }

  public repairOrRebuildBuilding(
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

    const workshop = this.state.facilities.find((f) => f.id === 'munitions-workshop' && f.active);
    const quote = computeBuildingRepairCost(b, workshop?.level ?? 0);

    // Check required materials stock BEFORE deducting coins
    const missingMats: string[] = [];
    (Object.keys(quote.materials) as MilitaryBuildingMaterialId[]).forEach((matId) => {
      const req = quote.materials[matId];
      const have = this.state.buildingMaterials[matId] ?? 0;
      if (have < req) {
        missingMats.push(`${MILITARY_BUILDING_MATERIALS_CATALOG[matId].nameAr} (${have}/${req})`);
      }
    });
    if (!IS_DEVELOPER_TEST_MODE && missingMats.length > 0) {
      return {
        ok: false,
        cost: 0,
        messageAr: `مواد البناء غير كافية: ${missingMats.join(' · ')}. اشترِ المواد من متجر BUILD & REPAIR أولاً.`,
      };
    }

    const pay = this.resolveFundsPayment(quote.coins, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? `تكلفة العملية ${quote.coins.toLocaleString()} عملة.` };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      (Object.keys(quote.materials) as MilitaryBuildingMaterialId[]).forEach((matId) => {
        this.state.buildingMaterials[matId] = Math.max(
          0,
          (this.state.buildingMaterials[matId] ?? 0) - quote.materials[matId],
        );
      });
    }

    const wasCollapsed = b.collapsed;
    b.hp = b.maxHp;
    b.collapsed = false;
    b.lastHitAtMs = 0;
    this.buildingsVersion += 1;
    this.state.totalSpentCoins += quote.coins;
    this.state.totalMaintenancePaid += quote.coins;
    this.callbacks.onTerminalBeepSfx();
    this.callbacks.onRecordEconomyExpense?.(
      wasCollapsed ? `إعادة بناء ${b.nameAr}` : `إصلاح أضرار ${b.nameAr}`,
      quote.coins,
      'قسم BUILD & REPAIR',
    );
    this.appendLog(
      'build_repair',
      wasCollapsed ? `إعادة بناء ${b.nameAr}` : `ترميم وإصلاح ${b.nameAr}`,
      `استعادة 100% بتكلفة ${quote.coins.toLocaleString()} عملة ومواد بناء (حجر ${quote.materials.stone} · خشب ${quote.materials.wood} · فولاذ ${quote.materials.steel} · إسمنت ${quote.materials.cement}).`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: wasCollapsed
        ? `🏗️ تمت إعادة بناء ${b.nameAr} بالكامل وعادت للخدمة 100%!`
        : `🛠️ تم إصلاح ${b.nameAr} بالكامل بنسبة 100%!`,
    };
  }

  public upgradeBuildingDefense(
    buildingId: MilitaryBuildingId,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const b = this.state.buildings.find((x) => x.id === buildingId);
    if (!b) return { ok: false, cost: 0, messageAr: 'المبنى غير موجود.' };
    if (b.collapsed) {
      return { ok: false, cost: 0, messageAr: `أعد بناء ${b.nameAr} أولاً قبل التطوير!` };
    }
    if ((b.level || 1) >= 5) {
      return { ok: false, cost: 0, messageAr: `${b.nameAr} في الحد الأقصى للتطوير (المستوى 5).` };
    }

    const quote = computeBuildingUpgradeCost(b);
    const missingMats: string[] = [];
    (Object.keys(quote.materials) as MilitaryBuildingMaterialId[]).forEach((matId) => {
      const req = quote.materials[matId];
      const have = this.state.buildingMaterials[matId] ?? 0;
      if (have < req) {
        missingMats.push(`${MILITARY_BUILDING_MATERIALS_CATALOG[matId].nameAr} (${have}/${req})`);
      }
    });
    if (!IS_DEVELOPER_TEST_MODE && missingMats.length > 0) {
      return {
        ok: false,
        cost: 0,
        messageAr: `مواد التطوير غير كافية: ${missingMats.join(' · ')}.`,
      };
    }

    const pay = this.resolveFundsPayment(quote.coins, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? `تكلفة التطوير ${quote.coins.toLocaleString()} عملة.` };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      (Object.keys(quote.materials) as MilitaryBuildingMaterialId[]).forEach((matId) => {
        this.state.buildingMaterials[matId] = Math.max(
          0,
          (this.state.buildingMaterials[matId] ?? 0) - quote.materials[matId],
        );
      });
    }

    const gainedHp = Math.max(0, quote.maxHpAfter - b.maxHp);
    b.level = quote.nextLevel;
    b.maxHp = quote.maxHpAfter;
    b.hp = Math.min(b.maxHp, b.hp + gainedHp + Math.round(b.maxHp * 0.25));
    this.buildingsVersion += 1;
    this.state.totalSpentCoins += quote.coins;
    this.callbacks.onTerminalBeepSfx();
    this.callbacks.onRecordEconomyExpense?.(
      `تطوير مبنى ${b.nameAr} إلى م.${b.level}`,
      quote.coins,
      'قسم BUILD & REPAIR',
    );
    this.appendLog(
      'build_repair',
      `تطوير ${b.nameAr} -> م.${b.level}`,
      `ارتفعت المتانة القصوى إلى ${b.maxHp.toLocaleString()} HP بتكلفة ${quote.coins.toLocaleString()} عملة.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: `⬆️ تم تطوير ${b.nameAr} إلى المستوى ${b.level} (متانة ${b.maxHp.toLocaleString()} HP)!`,
    };
  }

  public repairBuilding(
    buildingId: MilitaryBuildingId,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    return this.repairOrRebuildBuilding(buildingId, playerCoins, hasInfiniteCoins);
  }

  public applyBuildingDamage(
    buildingId: MilitaryBuildingId,
    rawDamage: number,
    emitExplosionSfx = false,
  ): void {
    const b = this.state.buildings.find((x) => x.id === buildingId);
    if (!b) return;

    const armorMult = Math.max(0.62, 1 - Math.max(0, (b.level || 1) - 1) * 0.08);
    let finalDmg = Math.round(rawDamage * armorMult);
    const shelter = this.state.facilities.find((f) => f.id === 'bunker-shelter' && f.active);
    if (shelter && shelter.level > 0) {
      finalDmg = Math.round(finalDmg * Math.max(0.45, 1 - shelter.level * 0.1));
    }

    if ((this.state.depot.defenses['aegis-shield-grid'] ?? 0) > 0) {
      this.state.depot.defenses['aegis-shield-grid'] -= 1;
      this.state.consumption.defenseChargesUsed += 1;
      this.compound.syncArmoryVisuals(this.state.depot);
      finalDmg = Math.round(finalDmg * 0.4);
    }

    const wasCollapsed = b.collapsed;
    b.hp = Math.max(0, b.hp - finalDmg);
    b.lastHitAtMs = Date.now();
    if (b.hp <= 0) {
      b.collapsed = true;
    }

    // Fictional civilian injury calculation (mitigated by active evacuation & bunker shelter)
    const evacMitigation = this.state.evacuationActive ? 0.25 : 1.0;
    const shelterMitigation = shelter && shelter.level > 0 ? Math.max(0.3, 1 - shelter.level * 0.14) : 1.0;
    const zoneFactor = b.zone === 'base' ? 0.4 : 1.4;
    const newInjured = Math.round((finalDmg / 140) * evacMitigation * shelterMitigation * zoneFactor);
    if (newInjured > 0) {
      this.state.fictionalInjuredCitizens = Math.min(5000, this.state.fictionalInjuredCitizens + newInjured);
    }

    this.lastImpactFlashAtMs = Date.now();
    if (emitExplosionSfx) {
      this.callbacks.onMissileExplosionSfx(finalDmg >= 800);
    }
    this.callbacks.onBuildingCollapseSfx?.(b.collapsed && !wasCollapsed);
    this.callbacks.onCameraShake(0.65);

    this.appendLog(
      'building_damage',
      b.collapsed && !wasCollapsed ? `انهيار ${b.nameAr}!` : `تضرر ${b.nameAr}`,
      `تلقى ${finalDmg.toLocaleString()} ضرراً — المتبقي: ${b.hp.toLocaleString()}/${b.maxHp.toLocaleString()} HP${newInjured > 0 ? ` · إصابات خيالية: +${newInjured}` : ''}.`,
    );
    this.callbacks.onToast(
      b.collapsed
        ? `💥 انهار ${b.nameAr} تحت القصف! افتح BUILD & REPAIR لإعادة بنائه!`
        : `⚠️ تضرر ${b.nameAr} (-${finalDmg} HP).`,
    );
    this.buildingsVersion += 1;
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
  }

  public buildOrUpgradeFacility(
    facilityId: MilitaryFacilityId,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const f = this.state.facilities.find((x) => x.id === facilityId);
    if (!f) return { ok: false, cost: 0, messageAr: 'المنشأة غير موجودة.' };
    if (f.level >= f.maxLevel) {
      return { ok: false, cost: 0, messageAr: `${f.nameAr} وصلت للحد الأقصى (مستوى ${f.maxLevel}).` };
    }
    const cost = f.level === 0 ? f.buildCost : Math.round(f.upgradeBaseCost * Math.pow(1.45, f.level - 1));
    const pay = this.resolveFundsPayment(cost, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'الرصيد غير كافٍ للبناء/التطوير.' };
    }

    const wasUnbuilt = f.level === 0;
    f.level += 1;
    f.active = true;
    this.state.baseLevel = Math.max(
      this.state.baseLevel,
      1 + this.state.facilities.reduce((acc, item) => acc + (item.level > 0 ? 1 : 0), 0),
    );
    this.state.totalSpentCoins += cost;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'facility',
      wasUnbuilt ? `بناء منشأة: ${f.nameAr}` : `تطوير ${f.nameAr} -> م.${f.level}`,
      `بتكلفة ${cost.toLocaleString()} عملة وظهور فوري داخل القاعدة 3D.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: pay.fromPlayerCoins,
      messageAr: wasUnbuilt
        ? `تم بناء ${f.nameAr} وظهوره داخل القاعدة 3D!`
        : `تمت ترقية ${f.nameAr} إلى المستوى ${f.level}!`,
    };
  }

  public adjustFacilityStaff(facilityId: MilitaryFacilityId, delta: number): boolean {
    const f = this.state.facilities.find((x) => x.id === facilityId);
    if (!f || f.level <= 0) return false;
    const next = Math.max(0, Math.min(f.maxStaff, f.staffCount + delta));
    if (next === f.staffCount) return false;
    f.staffCount = next;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(false);
    return true;
  }

  public toggleFacilityActive(facilityId: MilitaryFacilityId): boolean {
    const f = this.state.facilities.find((x) => x.id === facilityId);
    if (!f || f.level <= 0) return false;
    f.active = !f.active;
    this.callbacks.onTerminalBeepSfx();
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return f.active;
  }

  public payPayrollCycle(
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const due = this.computeCyclePayrollCost();
    if (due <= 0) return { ok: true, cost: 0, messageAr: 'لا توجد مستحقات رواتب حالياً.' };

    const pay = this.resolveFundsPayment(due, playerCoins, hasInfiniteCoins);
    if (!pay.ok) {
      return { ok: false, cost: 0, messageAr: pay.messageAr ?? 'الميزانية لا تكفي لدفع الرواتب!' };
    }

    this.state.lastPayrollAtMs = Date.now();
    this.state.totalSalariesPaid += due;
    this.state.totalSpentCoins += due;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog(
      'facility',
      'صرف رواتب القاعدة والعاملين',
      `تم صرف ${due.toLocaleString()} عملة لرواتب المجندين وطواقم المنشآت.`,
    );
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return { ok: true, cost: pay.fromPlayerCoins, messageAr: `تم صرف الرواتب والمصاريف (${due.toLocaleString()} عملة).` };
  }

  public depositMilitaryBudget(
    amount: number,
    playerCoins: number,
    hasInfiniteCoins: boolean,
  ): { ok: boolean; cost: number; messageAr: string } {
    const val = Math.max(100, Math.floor(amount));
    if (!hasInfiniteCoins && !IS_DEVELOPER_TEST_MODE && playerCoins < val) {
      return { ok: false, cost: 0, messageAr: `رصيدك غير كافٍ لتحويل ${val.toLocaleString()} عملة.` };
    }
    this.state.militaryBudgetCoins += val;
    this.callbacks.onTerminalBeepSfx();
    this.appendLog('facility', 'تمويل الميزانية العسكرية', `تم إيداع ${val.toLocaleString()} عملة في خزينة القاعدة.`);
    this.hudDirty = true;
    this.callbacks.onStateDirty(true);
    return {
      ok: true,
      cost: hasInfiniteCoins || IS_DEVELOPER_TEST_MODE ? 0 : val,
      messageAr: `تمت إضافة ${val.toLocaleString()} عملة إلى ميزانية القاعدة العسكرية.`,
    };
  }

  /**
   * Applies damage to a soldier during base defense / raids / missions.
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
      s.accompanyingPlayer = false;
      s.activeMission = null;
      s.missionEndsAtMs = 0;
      const weaponSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
      const lostVal = weaponSpec.price + gearSpec.price;
      this.state.totalSoldiersLost += 1;
      this.state.totalGearLostValue += lostVal;
      this.state.consumption.weaponsLostInAction += 1;
      this.state.consumption.gearLostInAction += 1;

      const rig = this.soldierRigs.get(s.id);
      if (rig) {
        rig.root.parent?.remove(rig.root);
        this.soldierRigs.delete(s.id);
      }

      this.appendLog(
        'casualty',
        `سقوط الجندي ${s.nameAr}`,
        `فُقد ${weaponSpec.nameAr} و${gearSpec.nameAr} نهائياً في القتال (لم يعودا للمستودع).`,
      );
      this.callbacks.onToast(
        `🕯️ سقط ${s.nameAr} أثناء القتال! فُقدت معداته (${weaponSpec.nameAr} + ${gearSpec.nameAr}) نهائياً.`,
      );
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
      return { died: true };
    }
    return { died: false };
  }

  private applySoldierProgress(s: MilitarySoldierState, nowMs: number): boolean {
    let rankedUp = false;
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
        rankedUp = true;
        this.appendLog(
          'rank',
          `ترقية عسكرية: ${s.nameAr} -> ${rankSpec.nameAr}`,
          `وصل إلى المستوى ${s.level} بفضل التدريب والمهام.`,
          nowMs,
        );
        this.callbacks.onToast(`🎖️ ترقية الجندي ${s.nameAr} إلى رتبة ${rankSpec.nameAr}!`);
      }
      needed = getSoldierXpForNextLevel(s.level);
    }
    return rankedUp;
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
    threatId?: string;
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
    slot.threatId = params.threatId;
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
      rig.root.parent?.remove(rig.root);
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
    const rankSpec = getMilitaryRankSpec(s.rank);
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
    const rankMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(rankSpec.color),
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

    const rankBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.06, 0.08),
      rankMat,
    );
    rankBadge.position.set(0, 1.78, 0);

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

    grp.add(armorMesh, head, helmet, rankBadge, leftLeg, rightLeg, gunMesh, muzzleFlash);
    const isCompanion = Boolean(s.accompanyingPlayer && isSoldierEligibleForCompanion(s));
    const anchor = MILITARY_POST_ANCHORS[s.post];
    grp.position.set(anchor.x, anchor.y, anchor.z);
    grp.visible = !s.activeMission;
    if (isCompanion) {
      this.companionRoot.add(grp);
    } else {
      this.root.add(grp);
    }

    this.soldierRigs.set(s.id, {
      soldierId: s.id,
      root: grp,
      leftLeg,
      rightLeg,
      gunMesh,
      armorMesh,
      rankBadge,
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

  public update(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    ownedShadows: ShadowCompanion[],
    hostileTargets: MilitaryHostileTarget[],
    inRawCity: boolean,
    playerRotY = 0,
    monitorOrCommandOpen = false,
  ): void {
    const dt = Math.min(0.1, Math.max(0, delta));
    const nowMs = Date.now();
    this.state.lastSimulationAtMs = nowMs;

    if (this.sirenCooldown > 0) this.sirenCooldown = Math.max(0, this.sirenCooldown - dt);

    // 1. Process Incoming Threats countdown (STRICTLY MANUAL INTERCEPT — never auto-launches missiles)
    for (let i = this.state.incomingThreats.length - 1; i >= 0; i--) {
      const th = this.state.incomingThreats[i];
      if (th.intercepted) {
        if (nowMs - th.detectedAtMs > 120_000) {
          this.state.incomingThreats.splice(i, 1);
        }
        continue;
      }
      if (nowMs >= th.impactAtMs) {
        const b = this.state.buildings.find((x) => x.id === th.targetBuildingId) ?? this.state.buildings[0];
        this.state.incomingThreats.splice(i, 1);
        const start = new THREE.Vector3(b.x + 75, 40, b.z - 75);
        const end = new THREE.Vector3(b.x, 1.2, b.z);
        this.spawnMissileArc({
          isIncomingEnemy: true,
          isInterceptor: false,
          missileId: 'bunker-buster',
          start,
          end,
          peakY: 44,
          duration: 1.5,
          colorHex: 0xef4444,
          damage: th.rawDamage,
          blastRadius: 12,
          targetBuildingId: b.id,
        });
        this.hudDirty = true;
      }
    }

    // 2. Alarm auto-expiry (only when no active un-intercepted threats remain)
    const hasPendingThreats = this.state.incomingThreats.some((th) => !th.intercepted);
    if (this.state.alarmActive && !hasPendingThreats && nowMs >= this.state.alarmExpiresAtMs) {
      this.state.alarmActive = false;
      this.state.evacuationActive = false;
      this.state.alarmReasonAr = null;
      this.hudDirty = true;
    }

    // 3. Facility ticks (Hospital heals citizens & soldiers)
    this.facilityTickAccum += dt;
    if (this.facilityTickAccum >= 2.0) {
      this.facilityTickAccum = 0;
      const hospital = this.state.facilities.find((f) => f.id === 'field-hospital' && f.active);
      const healRate = hospital && hospital.level > 0 ? hospital.level * 2 : 0;
      if (this.state.fictionalInjuredCitizens > 0 && (healRate > 0 || !this.state.alarmActive)) {
        this.state.fictionalInjuredCitizens = Math.max(
          0,
          this.state.fictionalInjuredCitizens - Math.max(1, healRate),
        );
      }
    }

    // 4. Gate proximity auto-open (unless locked)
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

    for (let i = 0; i < 3; i++) {
      if (this.siloTimers[i] > 0) {
        this.siloTimers[i] = Math.max(0, this.siloTimers[i] - dt);
      }
    }

    // 5. Passive Automated Training & Regeneration (for stationed alive soldiers)
    let anyRankUp = false;
    const drillBonus = 1 + (this.state.trainingDrillLevel - 1) * 0.35;
    for (const s of this.state.soldiers) {
      if (!s.alive || s.activeMission) continue;
      const postBonus = s.post === 'training_yard' ? 1.65 : 1.0;
      s.xp += dt * 2.2 * drillBonus * postBonus;
      s.lastTrainedAtMs = nowMs;

      if (s.hp < s.maxHp) {
        const hospital = this.state.facilities.find((f) => f.id === 'field-hospital' && f.active);
        const bonusHeal = (hospital?.level ?? 0) * 3;
        s.hp = Math.min(s.maxHp, s.hp + dt * (6 + bonusHeal));
      }

      if (this.applySoldierProgress(s, nowMs)) {
        anyRankUp = true;
      }
    }
    if (anyRankUp) {
      this.hudDirty = true;
      this.callbacks.onStateDirty(false);
    }

    // Resolve completed military missions
    this.resolveCompletedMissions(nowMs);

    this.autoTrainSaveAccum += dt;
    if (this.autoTrainSaveAccum >= 8.0) {
      this.autoTrainSaveAccum = 0;
      this.hudDirty = true;
    }

    // 6. Target city recovery & counter-attack cooldown
    for (const t of this.state.targets) {
      if (t.counterAttackCooldownSec > 0) {
        t.counterAttackCooldownSec = Math.max(0, t.counterAttackCooldownSec - dt);
      }
      if (t.hp <= 0 && t.neutralizedUntilMs > 0 && nowMs >= t.neutralizedUntilMs) {
        t.hp = Math.round(t.maxHp * 0.65);
        t.neutralizedUntilMs = 0;
      }
    }

    // 7. Soldier, Shadow & Turret Defense Engagement (NO auto missile firing)
    this.defenseEngageAccum += dt;
    const companionOrder = this.state.companionOrder ?? 'escort';
    const accompaniedSquad = this.state.soldiers.filter(
      (s) => s.accompanyingPlayer && isSoldierEligibleForCompanion(s),
    );

    for (const s of this.state.soldiers) {
      if (!s.alive || s.activeMission) continue;
      const rig = this.soldierRigs.get(s.id);
      if (!rig) continue;

      if (rig.flashTimer > 0) {
        rig.flashTimer = Math.max(0, rig.flashTimer - dt);
        rig.muzzleFlash.visible = rig.flashTimer > 0;
      }
      if (rig.attackCooldown > 0) rig.attackCooldown = Math.max(0, rig.attackCooldown - dt);

      const rankSpec = getMilitaryRankSpec(s.rank);
      const rankMat = rig.rankBadge.material as THREE.MeshBasicMaterial;
      rankMat.color.set(rankSpec.color);

      const isCompanion = Boolean(s.accompanyingPlayer && isSoldierEligibleForCompanion(s));
      if (isCompanion) {
        if (rig.root.parent !== this.companionRoot) {
          rig.root.parent?.remove(rig.root);
          this.companionRoot.add(rig.root);
        }
        rig.root.visible = true;

        const sqIdx = Math.max(0, accompaniedSquad.findIndex((c) => c.id === s.id));
        const sqTotal = Math.max(1, accompaniedSquad.length);
        const weapon = MILITARY_WEAPONS_CATALOG[s.weaponId];

        // Compute tactical formation slot based on active order
        let slotX = playerPos.x;
        let slotZ = playerPos.z;
        const baseFwdX = Math.sin(playerRotY);
        const baseFwdZ = Math.cos(playerRotY);
        const sideX = baseFwdZ;
        const sideZ = -baseFwdX;

        if (companionOrder === 'gather') {
          const ringAngle = (sqIdx / sqTotal) * Math.PI * 2 + elapsed * 0.22;
          const rad = 1.9 + (sqIdx % 2) * 0.55;
          slotX = playerPos.x + Math.cos(ringAngle) * rad;
          slotZ = playerPos.z + Math.sin(ringAngle) * rad;
        } else if (companionOrder === 'scatter') {
          const scatterAngle = (sqIdx / sqTotal) * Math.PI * 2 + 0.35;
          const rad = 7.2 + (sqIdx % 3) * 1.65;
          slotX = playerPos.x + Math.cos(scatterAngle) * rad;
          slotZ = playerPos.z + Math.sin(scatterAngle) * rad;
        } else if (companionOrder === 'defend') {
          const anchor = this.state.defendAnchor ?? { x: playerPos.x, z: playerPos.z };
          const defAngle = (sqIdx / sqTotal) * Math.PI * 2;
          const rad = sqTotal === 1 ? 1.8 : 2.8 + (sqIdx % 2) * 1.1;
          slotX = anchor.x + Math.cos(defAngle) * rad;
          slotZ = anchor.z + Math.sin(defAngle) * rad;
        } else {
          // 'escort' — trailing V-wedge beside/behind player
          const sideSign = sqIdx % 2 === 0 ? -1 : 1;
          const row = Math.floor(sqIdx / 2) + 1;
          const backDist = 2.0 + row * 1.35;
          const latDist = (1.6 + row * 0.95) * sideSign;
          slotX = playerPos.x - baseFwdX * backDist + sideX * latDist;
          slotZ = playerPos.z - baseFwdZ * backDist + sideZ * latDist;
        }

        // Smart enemy target acquisition & combat maneuvering
        let chosenTarget: MilitaryHostileTarget | null = null;
        if (hostileTargets.length > 0) {
          const engageRange = Math.max(weapon.range, 28);
          let bestScore = Infinity;
          for (let hIdx = 0; hIdx < hostileTargets.length; hIdx++) {
            const h = hostileTargets[hIdx];
            const distSoldier = Math.hypot(h.x - rig.root.position.x, h.z - rig.root.position.z);
            const distRef =
              companionOrder === 'defend' && this.state.defendAnchor
                ? Math.hypot(h.x - this.state.defendAnchor.x, h.z - this.state.defendAnchor.z)
                : Math.hypot(h.x - playerPos.x, h.z - playerPos.z);
            if (distSoldier > engageRange + 8 && distRef > engageRange + 6) continue;
            // In scatter order, spread squad fire across different nearby threats
            const spreadBias =
              companionOrder === 'scatter' && hostileTargets.length > 1 && hIdx % sqTotal !== sqIdx % hostileTargets.length
                ? 5.0
                : 0;
            const score = distRef * 0.65 + distSoldier * 0.35 + spreadBias;
            if (score < bestScore) {
              bestScore = score;
              chosenTarget = h;
            }
          }
        }

        // Tactical positioning during combat: flank or kite slightly while respecting order
        let moveTargetX = slotX;
        let moveTargetZ = slotZ;
        if (chosenTarget && companionOrder !== 'gather') {
          const dxT = chosenTarget.x - rig.root.position.x;
          const dzT = chosenTarget.z - rig.root.position.z;
          const distT = Math.hypot(dxT, dzT);
          if (distT < 3.4 && distT > 0.05) {
            // Smartly kite back slightly from close melee danger
            moveTargetX = rig.root.position.x - (dxT / distT) * 2.2;
            moveTargetZ = rig.root.position.z - (dzT / distT) * 2.2;
          } else if (companionOrder === 'scatter' && distT > weapon.range * 0.72) {
            // Flank closer while staying within 15m of player
            const flankAngle = Math.atan2(dzT, dxT) + ((sqIdx % 2 === 0 ? 1 : -1) * 0.55);
            const candX = chosenTarget.x - Math.cos(flankAngle) * Math.min(11, weapon.range * 0.45);
            const candZ = chosenTarget.z - Math.sin(flankAngle) * Math.min(11, weapon.range * 0.45);
            if (Math.hypot(candX - playerPos.x, candZ - playerPos.z) <= 16) {
              moveTargetX = candX;
              moveTargetZ = candZ;
            }
          }
        }

        // Teleport catch-up if player entered portal or teleported far away
        const distFromSlot = Math.hypot(
          moveTargetX - rig.root.position.x,
          moveTargetZ - rig.root.position.z,
        );
        if (
          companionOrder !== 'defend' &&
          (distFromSlot > 40 || Math.abs(rig.root.position.y - playerPos.y) > 8)
        ) {
          rig.root.position.set(slotX, playerPos.y, slotZ);
        } else if (distFromSlot > 0.22) {
          const speed =
            companionOrder === 'defend'
              ? 6.4
              : distFromSlot > 10
                ? 12.2
                : distFromSlot > 4
                  ? 8.4
                  : 5.2;
          const step = Math.min(distFromSlot, dt * speed);
          rig.root.position.x += ((moveTargetX - rig.root.position.x) / distFromSlot) * step;
          rig.root.position.z += ((moveTargetZ - rig.root.position.z) / distFromSlot) * step;
          rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, playerPos.y, Math.min(1, dt * 10));
          rig.root.rotation.y = Math.atan2(
            moveTargetX - rig.root.position.x,
            moveTargetZ - rig.root.position.z,
          );
          const stride = Math.sin(elapsed * 11 + rig.patrolPhase) * 0.55;
          rig.leftLeg.rotation.x = stride;
          rig.rightLeg.rotation.x = -stride;
        } else {
          rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, playerPos.y, Math.min(1, dt * 10));
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
        }

        if (chosenTarget) {
          const distEnemy = Math.hypot(
            chosenTarget.x - rig.root.position.x,
            chosenTarget.z - rig.root.position.z,
          );
          rig.root.rotation.y = Math.atan2(
            chosenTarget.x - rig.root.position.x,
            chosenTarget.z - rig.root.position.z,
          );
          if (distEnemy <= Math.max(weapon.range, 26) && rig.attackCooldown <= 0) {
            rig.attackCooldown = weapon.fireRateSec;
            rig.flashTimer = 0.09;
            rig.muzzleFlash.visible = true;
            const trainingMult = 1 + Math.min(0.45, (s.trainingCount ?? 1) * 0.04);
            const dmg = Math.round(
              (weapon.attackBonus + s.level * 8) * rankSpec.powerMultiplier * trainingMult,
            );
            const killed = this.callbacks.onDamageHostile(chosenTarget.id, dmg);
            this.callbacks.onExplosionVfx(
              _tmpVec.set(chosenTarget.x, chosenTarget.y + 0.9, chosenTarget.z),
              weapon.accentHex,
              1.6,
            );
            if (killed) {
              s.kills += 1;
              s.xp += 35;
              this.state.totalEnemiesNeutralized += 1;
              this.applySoldierProgress(s, nowMs);
              this.hudDirty = true;
            }
          }
          if (distEnemy <= 3.6 && this.defenseEngageAccum >= 1.0) {
            this.damageSoldier(s.id, chosenTarget.damagePerSec);
          }
        }
        continue;
      }

      if (rig.root.parent !== this.root) {
        rig.root.parent?.remove(rig.root);
        this.root.add(rig.root);
      }

      const anchor = MILITARY_POST_ANCHORS[s.post];
      const idxOffset = (Math.abs(s.nameAr.charCodeAt(0)) % 5) - 2;
      let targetX = anchor.x + idxOffset * 1.15;
      let targetZ = anchor.z + (idxOffset % 2) * 1.1;
      if (s.post === 'patrol' || s.post === 'training_yard') {
        rig.patrolPhase += dt * 1.1;
        targetX += Math.cos(rig.patrolPhase) * 3.2;
        targetZ += Math.sin(rig.patrolPhase) * 2.4;
      }

      if (inRawCity && this.root.visible) {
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

      if (this.state.autoDefenseEnabled && hostileTargets.length > 0) {
        const weapon = MILITARY_WEAPONS_CATALOG[s.weaponId];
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
          if (bestDist <= 4.8 && this.defenseEngageAccum >= 1.0) {
            this.damageSoldier(s.id, closest.damagePerSec);
          }
        }
      }
    }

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

    // Gun turrets only (automated missiles removed — strictly manual via Missile Desk!)
    if (this.defenseEngageAccum >= 1.0) {
      this.defenseEngageAccum = 0;
      if (this.state.autoDefenseEnabled && hostileTargets.length > 0) {
        for (const h of hostileTargets) {
          const distBase = Math.hypot(h.x - 42, h.z - 93);
          if (distBase <= 44 && (this.state.depot.defenses['auto-turret-mk1'] ?? 0) > 0) {
            this.state.depot.defenses['auto-turret-mk1'] -= 1;
            this.state.consumption.defenseChargesUsed += 1;
            this.compound.syncArmoryVisuals(this.state.depot);
            const killed = this.callbacks.onDamageHostile(h.id, 180);
            if (killed) this.state.totalEnemiesNeutralized += 1;
            this.hudDirty = true;
            break;
          }
        }
      }
    }

    // 8. Active 3D Missile Flight & Impact Resolution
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

    // 9. Pooled Trail Puffs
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

    // 10. Update 3D Compound Dynamic Visuals only when compound is visible or command screens are active
    if (this.root.visible || monitorOrCommandOpen) {
      const distCmd = Math.hypot(
        playerPos.x - MILITARY_COMMAND_ROOM_POS.x,
        playerPos.z - MILITARY_COMMAND_ROOM_POS.z,
      );
      const shouldRedrawScreens = monitorOrCommandOpen || (this.root.visible && distCmd <= 28);
      const snap = this.buildVisualSnapshotRef(playerPos);
      const siloRatios: [number, number, number] = [
        Math.min(1, this.siloTimers[0] > 0.3 ? 1 : this.siloTimers[0] / 0.3),
        Math.min(1, this.siloTimers[1] > 0.3 ? 1 : this.siloTimers[1] / 0.3),
        Math.min(1, this.siloTimers[2] > 0.3 ? 1 : this.siloTimers[2] / 0.3),
      ];
      this.compound.updateDynamicVisuals(
        elapsed,
        dt,
        snap,
        this.gateOpenRatio,
        siloRatios,
        this.openDrawerId,
        shouldRedrawScreens,
      );
      this.lastVisualBuildingsVersion = this.buildingsVersion;
    } else if (this.lastVisualBuildingsVersion !== this.buildingsVersion) {
      this.lastVisualBuildingsVersion = this.buildingsVersion;
    }
  }

  private resolveMissileImpact(m: ActiveMissileProjectile): void {
    this.lastImpactFlashAtMs = Date.now();
    this.callbacks.onExplosionVfx(m.endPos, m.colorHex, m.blastRadius);
    // Single synchronized explosion sound at impact
    this.callbacks.onMissileExplosionSfx(m.blastRadius >= 14);
    this.callbacks.onCameraShake(m.blastRadius >= 18 ? 0.85 : 0.48);

    if (m.isIncomingEnemy && m.targetBuildingId) {
      this.applyBuildingDamage(m.targetBuildingId, m.damage, false);
      return;
    }

    if (m.hostileTargetId) {
      const killed = this.callbacks.onDamageHostile(m.hostileTargetId, m.damage);
      if (killed) this.state.totalEnemiesNeutralized += 1;
      this.hudDirty = true;
      return;
    }

    if (m.threatId) {
      this.callbacks.onToast('🛡️ انفجار اعتراضي ناجح في السماء وحماية المدينة!');
      this.callbacks.onDefenseEventCompleted?.();
      this.hudDirty = true;
      return;
    }

    // Apply physical structural damage to buildings near manual strike impact coordinates
    if (!m.isInterceptor && m.damage > 0) {
      const impactRadius = Math.max(26, m.blastRadius + 24);
      let anyBuildingHit = false;
      for (const b of this.state.buildings) {
        const dist = Math.hypot(b.x - m.endPos.x, b.z - m.endPos.z);
        const isDirect = m.targetBuildingId === b.id;
        if (isDirect || dist <= impactRadius) {
          const falloff = isDirect ? 1.0 : Math.max(0.28, 1 - dist / (impactRadius + 6));
          const dmg = Math.max(80, Math.round(m.damage * falloff));
          this.applyBuildingDamage(b.id, dmg, false);
          anyBuildingHit = true;
        }
      }
      if (anyBuildingHit) {
        this.callbacks.onBombardmentEvacuation?.(
          'إخلاء طارئ للسكان إلى الملاجئ بعد القصف الصاروخي!',
          m.endPos,
        );
      }
      // Also hit CITY CONQUEST defenders/king when impact lands within CITY CONQUEST bounds
      const inCcBounds =
        m.endPos.z >= 106 &&
        m.endPos.z <= 286 &&
        Math.abs(m.endPos.x) <= 92;
      if (inCcBounds && m.targetRegionId !== 'city-conquest-bastion') {
        this.callbacks.onDamageConquestTarget(m.damage, m.endPos);
      }
    }

    if (m.targetRegionId) {
      const target = this.state.targets.find((t) => t.id === m.targetRegionId);
      if (!target) return;
      target.hp = Math.max(0, target.hp - m.damage);
      target.strikesReceived += 1;

      if (m.targetRegionId === 'city-conquest-bastion') {
        this.callbacks.onDamageConquestTarget(m.damage, m.endPos);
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
        if (target.threatRating >= 55 && target.counterAttackCooldownSec <= 0) {
          target.counterAttackCooldownSec = 25;
          this.triggerHostileAttackEvent(
            undefined,
            680,
            `هجوم مضاد من ${target.nameAr} بعد القصف — اعترضه يدوياً!`,
          );
        }
      }
      this.hudDirty = true;
      this.callbacks.onStateDirty(true);
    }
  }

  public getSoldierTargetsForInvasion(): TojiCombatSoldierTarget[] {
    const list: TojiCombatSoldierTarget[] = [];
    for (const s of this.state.soldiers) {
      if (!s.alive || s.activeMission) continue;
      const rig = this.soldierRigs.get(s.id);
      if (!rig) continue;
      list.push({
        id: s.id,
        x: rig.root.position.x,
        y: rig.root.position.y,
        z: rig.root.position.z,
      });
    }
    return list;
  }

  public getShadowPostTargetsForInvasion(): TojiCombatShadowTarget[] {
    return this.state.shadowAssignments.map((sa) => ({
      id: sa.shadowId,
      x: sa.x,
      y: MILITARY_POST_ANCHORS[sa.post].y,
      z: sa.z,
      isBasePost: true,
    }));
  }

  public getBuildingStatusesForInvasion(): TojiBuildingStatus[] {
    return this.state.buildings.map((b) => ({
      id: b.id,
      hp: b.hp,
      maxHp: b.maxHp,
      collapsed: b.collapsed,
    }));
  }

  public damageStationedShadow(shadowId: string, rawDamage: number): void {
    const rig = this.shadowRigs.get(shadowId);
    const sa = this.state.shadowAssignments.find((x) => x.shadowId === shadowId);
    if (!rig || !sa) return;
    const anchorY = MILITARY_POST_ANCHORS[sa.post].y;
    const hitPos = _tmpVec.set(sa.x, anchorY + 1.0, sa.z);
    this.callbacks.onExplosionVfx(hitPos, 0xe11d48, 3.2);
    if (rawDamage >= 220) {
      this.appendLog(
        'shadow',
        'اشتباك ظل القاعدة مع TOJI',
        `تعرّض الظل المتمركز في ${sa.post} لضغط هجومي عنيف (${Math.round(rawDamage)} ضرر) مع بقائه صامداً في موقعه.`,
      );
      this.hudDirty = true;
    }
  }

  public getBuildingsRef(): readonly MilitaryBuildingHealthState[] {
    return this.state.buildings;
  }

  public getBuildingsVersion(): number {
    return this.buildingsVersion;
  }

  public hasActiveCompanions(): boolean {
    for (let i = 0; i < this.state.soldiers.length; i++) {
      const s = this.state.soldiers[i];
      if (s.alive && !s.activeMission && s.accompanyingPlayer && isSoldierEligibleForCompanion(s)) {
        return true;
      }
    }
    return false;
  }

  private buildVisualSnapshotRef(playerPos: THREE.Vector3): MilitaryBaseHudSnapshot {
    return {
      insideBase: this.isPointInsideBase(playerPos.x, playerPos.z),
      insideCommandRoom: this.isPointInsideCommandRoom(playerPos.x, playerPos.z),
      baseLevel: this.state.baseLevel,
      gateLocked: this.state.gateLocked,
      autoDefenseEnabled: this.state.autoDefenseEnabled,
      autoInterceptMissiles: false,
      trainingDrillLevel: this.state.trainingDrillLevel,
      alarmActive: this.state.alarmActive,
      alarmReasonAr: this.state.alarmReasonAr,
      evacuationActive: this.state.evacuationActive,
      evacuatedCitizensCount: Math.max(this.externalEvacuatedCount, this.state.evacuatedCitizensCount),
      fictionalInjuredCitizens: this.state.fictionalInjuredCitizens,
      activeMissilesInFlight: 0,
      lastImpactFlashAtMs: this.lastImpactFlashAtMs,
      aliveSoldiersCount: 0,
      totalSoldiersCount: this.state.soldiers.length,
      deployedSoldiersCount: 0,
      accompaniedSoldiersCount: 0,
      eligibleCompanionSoldiersCount: 0,
      companionOrder: this.state.companionOrder ?? 'escort',
      defendAnchor: this.state.defendAnchor ?? null,
      assignedShadowsCount: this.state.shadowAssignments.length,
      totalForcePower: 0,
      militaryBudgetCoins: this.state.militaryBudgetCoins,
      totalSpentCoins: this.state.totalSpentCoins,
      totalSalariesPaid: this.state.totalSalariesPaid,
      totalMaintenancePaid: this.state.totalMaintenancePaid,
      totalPurchasesCount: this.state.totalPurchasesCount,
      totalMissilesFired: this.state.totalMissilesFired,
      totalEnemiesNeutralized: this.state.totalEnemiesNeutralized,
      totalSoldiersLost: this.state.totalSoldiersLost,
      totalGearLostValue: this.state.totalGearLostValue,
      militarySfxVolume: this.state.militarySfxVolume,
      militarySfxMuted: this.state.militarySfxMuted,
      cyclePayrollCost: 0,
      depot: this.state.depot,
      playerHoldings: this.state.playerHoldings,
      armoryOrder: this.state.armoryOrder,
      buildingMaterials: this.state.buildingMaterials,
      consumption: this.state.consumption,
      facilities: this.state.facilities,
      soldiers: this.state.soldiers,
      shadowAssignments: this.state.shadowAssignments,
      buildings: this.state.buildings,
      targets: this.state.targets,
      incomingThreats: this.state.incomingThreats,
      missionResults: this.state.missionResults,
      selectedTargetId: this.state.selectedTargetId,
      selectedCityZoneId: this.state.selectedCityZoneId,
      selectedMissileId: this.state.selectedMissileId,
      manualStrikeTarget: this.state.manualStrikeTarget,
      logs: this.state.logs,
    };
  }

  public getHudSnapshot(
    playerPos: THREE.Vector3,
    includeDetails = false,
  ): MilitaryBaseHudSnapshot {
    const aliveSoldiers = this.getAliveSoldiers();
    const deployedSoldiers = aliveSoldiers.filter((s) => Boolean(s.activeMission));
    const accompaniedSoldiers = aliveSoldiers.filter(
      (s) => Boolean(s.accompanyingPlayer && isSoldierEligibleForCompanion(s)),
    );
    const eligibleCompanionSoldiers = aliveSoldiers.filter((s) =>
      isSoldierEligibleForCompanion(s),
    );
    const rebuildDetails = includeDetails || !this.cachedHudSoldiers;
    if (rebuildDetails) {
      this.cachedHudDepot = {
        weapons: { ...this.state.depot.weapons },
        gear: { ...this.state.depot.gear },
        missiles: { ...this.state.depot.missiles },
        defenses: { ...this.state.depot.defenses },
      };
      this.cachedHudHoldings = {
        weapons: { ...this.state.playerHoldings.weapons },
        gear: { ...this.state.playerHoldings.gear },
        missiles: { ...this.state.playerHoldings.missiles },
        defenses: { ...this.state.playerHoldings.defenses },
      };
      this.cachedHudArmoryOrder = {
        weaponsOrder: [...this.state.armoryOrder.weaponsOrder],
        gearOrder: [...this.state.armoryOrder.gearOrder],
        missilesOrder: [...this.state.armoryOrder.missilesOrder],
        defensesOrder: [...this.state.armoryOrder.defensesOrder],
        pinnedDrawerId: this.state.armoryOrder.pinnedDrawerId,
      };
      this.cachedHudFacilities = this.state.facilities.map((f) => ({ ...f }));
      this.cachedHudSoldiers = this.state.soldiers.map((s) => ({ ...s }));
      this.cachedHudShadowAssignments = this.state.shadowAssignments.map((sa) => ({ ...sa }));
      this.cachedHudTargets = this.state.targets.map((t) => ({ ...t }));
      this.cachedHudThreats = this.state.incomingThreats.map((th) => ({ ...th }));
      this.cachedHudMissionResults = [...this.state.missionResults].reverse();
      this.cachedHudLogs = [...this.state.logs].reverse();
    }
    if (
      includeDetails ||
      !this.cachedHudBuildings ||
      this.cachedHudDetailsBuildingsVer !== this.buildingsVersion
    ) {
      this.cachedHudDetailsBuildingsVer = this.buildingsVersion;
      this.cachedHudBuildings = this.state.buildings.map((b) => ({ ...b }));
    }

    return {
      insideBase: this.isPointInsideBase(playerPos.x, playerPos.z),
      insideCommandRoom: this.isPointInsideCommandRoom(playerPos.x, playerPos.z),
      baseLevel: this.state.baseLevel,
      gateLocked: this.state.gateLocked,
      autoDefenseEnabled: this.state.autoDefenseEnabled,
      autoInterceptMissiles: false,
      trainingDrillLevel: this.state.trainingDrillLevel,
      alarmActive: this.state.alarmActive,
      alarmReasonAr: this.state.alarmReasonAr,
      evacuationActive: this.state.evacuationActive,
      evacuatedCitizensCount: Math.max(this.externalEvacuatedCount, this.state.evacuatedCitizensCount),
      fictionalInjuredCitizens: this.state.fictionalInjuredCitizens,
      activeMissilesInFlight: this.missiles.filter((m) => m.active).length,
      lastImpactFlashAtMs: this.lastImpactFlashAtMs,
      aliveSoldiersCount: aliveSoldiers.length,
      totalSoldiersCount: this.state.soldiers.length,
      deployedSoldiersCount: deployedSoldiers.length,
      accompaniedSoldiersCount: accompaniedSoldiers.length,
      eligibleCompanionSoldiersCount: eligibleCompanionSoldiers.length,
      companionOrder: this.state.companionOrder ?? 'escort',
      defendAnchor: this.state.defendAnchor ? { ...this.state.defendAnchor } : null,
      assignedShadowsCount: this.state.shadowAssignments.length,
      totalForcePower: this.computeTotalForcePower(),
      militaryBudgetCoins: this.state.militaryBudgetCoins,
      totalSpentCoins: this.state.totalSpentCoins,
      totalSalariesPaid: this.state.totalSalariesPaid,
      totalMaintenancePaid: this.state.totalMaintenancePaid,
      totalPurchasesCount: this.state.totalPurchasesCount,
      totalMissilesFired: this.state.totalMissilesFired,
      totalEnemiesNeutralized: this.state.totalEnemiesNeutralized,
      totalSoldiersLost: this.state.totalSoldiersLost,
      totalGearLostValue: this.state.totalGearLostValue,
      militarySfxVolume: this.state.militarySfxVolume,
      militarySfxMuted: this.state.militarySfxMuted,
      cyclePayrollCost: this.computeCyclePayrollCost(),
      depot: this.cachedHudDepot!,
      playerHoldings: this.cachedHudHoldings!,
      armoryOrder: this.cachedHudArmoryOrder!,
      buildingMaterials: { ...this.state.buildingMaterials },
      consumption: { ...this.state.consumption },
      facilities: this.cachedHudFacilities!,
      soldiers: this.cachedHudSoldiers!,
      shadowAssignments: this.cachedHudShadowAssignments!,
      buildings: this.cachedHudBuildings!,
      targets: this.cachedHudTargets!,
      incomingThreats: this.cachedHudThreats!,
      missionResults: this.cachedHudMissionResults!,
      selectedTargetId: this.state.selectedTargetId,
      selectedCityZoneId: this.state.selectedCityZoneId,
      selectedMissileId: this.state.selectedMissileId,
      manualStrikeTarget: { ...this.state.manualStrikeTarget },
      logs: this.cachedHudLogs!,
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
