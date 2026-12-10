import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  ActivePromptInfo,
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestHouseSubtype,
  CityConquestHudSnapshot,
  CityConquestMapMarker,
  CityConquestPurchasedBuilding,
  CityConquestSaveState,
  CityConquestShopSubtype,
  CityConquestStationId,
  CityConquestTaxRate,
  CityConquestWallTier,
  MilitaryBuildingHealthState,
  NpcHealthBarSnapshot,
  ShadowCompanion,
} from '../types/game';
import {
  CITY_CONQUEST_KING_MAX_HP,
  createDefaultCityConquestArmyUnits,
  createDefaultCityConquestState,
  normalizeCityConquestState,
} from '../systems/storage';
import { CityConquestActors } from './cityConquestActors';
import { CityConquestBuilder } from './cityConquestBuilder';
import { GojoDomainOverride } from './gojoVoidArena';
import {
  CITY_ADMIN_BUILDING_SPOT,
  CITY_CONQUEST_BASE_POPULATION,
  CITY_CONQUEST_BOUNDS,
  CITY_CONQUEST_BUILDABLE_LIMITS,
  CITY_CONQUEST_ENTRY_SPAWN,
  CITY_CONQUEST_INSIDE_BOUNDS,
  CITY_CONQUEST_MAIN_GATE_WORLD,
  CITY_CONQUEST_RETURN_SPAWN,
  CITY_CONQUEST_STATIONS,
  CITY_EDITOR_UNLOCK_COST,
  HOUSE_BUILDING_SPECS,
  PALACE_ROOMS,
  PALACE_UPGRADE_TIERS,
  SHOP_BUILDING_SPECS,
  TAX_RATE_CONFIG,
  WALL_TIER_SPECS,
  findCityConquestAutoSlot,
  validateCityConquestPlacement,
  worldToLocalCc,
} from './cityConquestData';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';

export interface CityConquestSystemCallbacks {
  physics: CollisionWorld;
  playerPos: THREE.Vector3;
  ownedShadows: ShadowCompanion[];
  onPlayerDamaged: (damage: number, labelAr: string, knockDir: THREE.Vector3) => void;
  onFloatingDamage: (
    worldPos: THREE.Vector3,
    damage: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ) => void;
  onToast: (msgAr: string) => void;
  onConquestSuccession: () => void;
  onStateDirty: () => void;
}

const _projTmp = new THREE.Vector3();

interface InternalEditorState {
  active: boolean;
  selectedBuildingId: string | null;
  previewX: number;
  previewZ: number;
  previewRotationY: number;
  valid: boolean;
  invalidReasonAr: string | null;
}

export class CityConquestSystem {
  public readonly root = new THREE.Group();
  public readonly surfacePortalGroup: THREE.Group;
  private readonly builder: CityConquestBuilder;
  private readonly actors: CityConquestActors;
  private readonly physics: CollisionWorld;

  private state: CityConquestSaveState = createDefaultCityConquestState();
  private inCity = false;
  private economyAccumSec = 0;
  private repopulationAccumSec = 0;
  private bombardmentEmergencyUntilMs = 0;
  private cachedOutsideHudKey = '';
  private cachedOutsideHudSnapshot: CityConquestHudSnapshot | null = null;
  private cachedDetailStateKey = '';
  private cachedPurchasedBuildings: CityConquestPurchasedBuilding[] = [];
  private cachedShadowAssignments: CityConquestHudSnapshot['shadowAssignments'] = [];
  private cachedOwnedWallTiers: CityConquestWallTier[] = [];
  private cachedArmyUnits: CityConquestHudSnapshot['armyUnits'] = [];
  private cachedArmyUnitsAtMs = 0;

  private editorState: InternalEditorState = {
    active: false,
    selectedBuildingId: null,
    previewX: 0,
    previewZ: 0,
    previewRotationY: 0,
    valid: true,
    invalidReasonAr: null,
  };

  constructor(materials: MaterialLibrary, physics: CollisionWorld) {
    this.physics = physics;
    this.root.name = 'CityConquestRoot';
    this.builder = new CityConquestBuilder(materials, physics);
    this.actors = new CityConquestActors();
    this.surfacePortalGroup = this.builder.surfacePortalGroup;

    this.root.add(this.builder.connectingRoadGroup);
    this.root.add(this.builder.root);
    this.root.add(this.actors.root);
    this.syncVisualsFromState([]);
  }

  public isPointInsideCity(pos: THREE.Vector3): boolean {
    return (
      pos.x >= CITY_CONQUEST_INSIDE_BOUNDS.minX &&
      pos.x <= CITY_CONQUEST_INSIDE_BOUNDS.maxX &&
      pos.z >= CITY_CONQUEST_INSIDE_BOUNDS.minZ &&
      pos.z <= CITY_CONQUEST_INSIDE_BOUNDS.maxZ
    );
  }

  public isInsideCity(): boolean {
    return this.inCity;
  }

  public getWallTier(): CityConquestWallTier {
    return this.state.wallTier;
  }

  public isEditorActive(): boolean {
    return this.editorState.active && this.inCity;
  }

  public getPurchasedBuildingRoots(): THREE.Object3D[] {
    return this.builder.getPurchasedBuildingRoots();
  }

  public setZoneVisibility(
    inCityConquest: boolean,
    onSurface: boolean,
    detailVisible = true,
  ): void {
    this.inCity = inCityConquest;
    if (!inCityConquest && this.editorState.active) {
      this.cancelCityEditor();
    }
    this.root.visible = onSurface || inCityConquest;
    this.actors.root.visible = inCityConquest || (onSurface && detailVisible);
    this.builder.setZoneVisibility(inCityConquest, onSurface, detailVisible);
  }

  public getEntrySpawn(): THREE.Vector3 {
    return CITY_CONQUEST_ENTRY_SPAWN.clone();
  }

  public getSurfaceReturnSpawn(): THREE.Vector3 {
    return CITY_CONQUEST_RETURN_SPAWN.clone();
  }

  public getPlayBounds(): { minX: number; maxX: number; minZ: number; maxZ: number } {
    return { ...CITY_CONQUEST_BOUNDS };
  }

  public getMaxPopulation(): number {
    let bonus = 0;
    for (const b of this.state.purchasedBuildings) {
      if (b.kind === 'house') {
        bonus += HOUSE_BUILDING_SPECS[b.subtype as CityConquestHouseSubtype]?.populationGain ?? 0;
      }
    }
    return CITY_CONQUEST_BASE_POPULATION + bonus;
  }

  private getEconomyBreakdown(): {
    palaceIncomePerMin: number;
    taxesPerMin: number;
    shopProfitsPerMin: number;
    incomePerMin: number;
    expensesPerMin: number;
    netGoldPerMin: number;
    woodPerMin: number;
    stonePerMin: number;
  } {
    const tier = PALACE_UPGRADE_TIERS[this.state.palaceLevel];
    const taxCfg = TAX_RATE_CONFIG[this.state.taxRate];
    const palaceIncomePerMin = tier.goldPerMinBase;

    let houseTaxBonus = 0;
    let shopProfitsPerMin = 0;
    let buildingUpkeep = 0;

    for (const b of this.state.purchasedBuildings) {
      if (b.kind === 'house') {
        const hs = HOUSE_BUILDING_SPECS[b.subtype as CityConquestHouseSubtype];
        if (hs) {
          houseTaxBonus += hs.taxBonusPerMin * taxCfg.multiplier;
          buildingUpkeep += hs.upkeepPerMin;
        }
      } else {
        const ss = SHOP_BUILDING_SPECS[b.subtype as CityConquestShopSubtype];
        if (ss) {
          shopProfitsPerMin += ss.incomePerMin;
          buildingUpkeep += ss.upkeepPerMin;
        }
      }
    }

    const taxesPerMin = Math.round(
      this.state.citizenPopulation * taxCfg.perCitizenPerMin + houseTaxBonus,
    );
    const incomePerMin = Math.round(palaceIncomePerMin + taxesPerMin + shopProfitsPerMin);
    const aliveSoldiers = this.actors.soldiers.filter((s) => s.state.hp > 0).length;
    const wallUpkeep = WALL_TIER_SPECS[this.state.wallTier]?.upkeepPerMin ?? 0;
    const expensesPerMin = Math.round(aliveSoldiers * 12 + wallUpkeep + buildingUpkeep);
    const netGoldPerMin = incomePerMin - expensesPerMin;

    return {
      palaceIncomePerMin,
      taxesPerMin,
      shopProfitsPerMin,
      incomePerMin,
      expensesPerMin,
      netGoldPerMin,
      woodPerMin: tier.woodPerMin,
      stonePerMin: tier.stonePerMin,
    };
  }

  private syncVisualsFromState(ownedShadows: ShadowCompanion[]): void {
    this.builder.setConqueredVisuals(this.state.conquered);
    this.builder.setPalaceLevel(this.state.palaceLevel);
    this.builder.applyWallTier(this.state.wallTier);
    this.builder.syncPurchasedBuildings(this.state.purchasedBuildings, this.physics);
    this.actors.syncArmyUnits(this.state.armyUnits, this.state.conquered);
    this.actors.setConqueredState(this.state.conquered, this.state.kingHp);
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
    const maxPop = this.getMaxPopulation();
    this.state.citizenPopulation = Math.max(0, Math.min(maxPop, this.state.citizenPopulation));
    this.actors.syncCiviliansPopulation(this.state.citizenPopulation, this.state.purchasedBuildings);
  }

  public syncOwnedShadows(ownedShadows: ShadowCompanion[]): void {
    const validIds = new Set(ownedShadows.map((s) => s.id));
    const filtered = this.state.shadowAssignments.filter((sa) => validIds.has(sa.shadowId));
    if (filtered.length !== this.state.shadowAssignments.length) {
      this.state.shadowAssignments = filtered;
    }
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
  }

  public loadState(raw: CityConquestSaveState | undefined, ownedShadows: ShadowCompanion[]): void {
    this.state = normalizeCityConquestState(raw);
    if (!this.state.armyUnits || this.state.armyUnits.length === 0) {
      this.state.armyUnits = createDefaultCityConquestArmyUnits();
    }
    this.cancelCityEditor();
    if (this.state.conquered && this.state.economyLastTickAt > 0) {
      const elapsedSec = Math.min(
        4 * 3600,
        Math.max(0, (Date.now() - this.state.economyLastTickAt) / 1000),
      );
      if (elapsedSec >= 5) {
        this.applyEconomyInterval(elapsedSec);
      }
    }
    this.state.economyLastTickAt = Date.now();
    this.syncVisualsFromState(ownedShadows);
  }

  public exportState(): CityConquestSaveState {
    this.state.kingHp = this.actors.king.defeated ? 0 : Math.round(this.actors.king.hp);
    this.state.armyUnits = this.actors.soldiers.map((s) => ({ ...s.state }));
    this.state.economyLastTickAt = Date.now();
    return {
      ...this.state,
      customTarget: this.state.customTarget ? { ...this.state.customTarget } : null,
      armyUnits: this.state.armyUnits.map((u) => ({ ...u })),
      shadowAssignments: this.state.shadowAssignments.map((sa) => ({ ...sa })),
      ownedWallTiers: [...this.state.ownedWallTiers],
      purchasedBuildings: this.state.purchasedBuildings.map((b) => ({ ...b })),
    };
  }

  private applyEconomyInterval(seconds: number): void {
    if (!this.state.conquered || seconds <= 0) return;
    const eco = this.getEconomyBreakdown();
    this.state.treasuryGold = Math.max(
      0,
      Math.round(this.state.treasuryGold + (eco.netGoldPerMin / 60) * seconds),
    );
    this.state.wood = Math.round(this.state.wood + (eco.woodPerMin / 60) * seconds);
    this.state.stone = Math.round(this.state.stone + (eco.stonePerMin / 60) * seconds);
  }

  public update(delta: number, elapsed: number, cb: CityConquestSystemCallbacks): void {
    const nearCityGate = this.inCity || (this.builder.root.visible && cb.playerPos.z > 42);
    if (nearCityGate) {
      this.builder.updateVisuals(elapsed);
    }

    if (this.state.conquered) {
      this.economyAccumSec += delta;
      if (this.economyAccumSec >= 1.0) {
        const ticks = Math.floor(this.economyAccumSec);
        this.economyAccumSec -= ticks;
        this.applyEconomyInterval(ticks);
        this.state.economyLastTickAt = Date.now();
      }

      // Gradual natural repopulation in peaceful conquered city up to maxPopulation
      const maxPop = this.getMaxPopulation();
      if (this.state.citizenPopulation < maxPop) {
        const interval = this.state.taxRate === 'low' ? 12 : this.state.taxRate === 'normal' ? 18 : 25;
        this.repopulationAccumSec += delta;
        if (this.repopulationAccumSec >= interval) {
          this.repopulationAccumSec = 0;
          this.state.citizenPopulation = Math.min(maxPop, this.state.citizenPopulation + 1);
          this.actors.syncCiviliansPopulation(
            this.state.citizenPopulation,
            this.state.purchasedBuildings,
          );
        }
      } else {
        this.repopulationAccumSec = 0;
      }
    }

    const bombardmentActive = Date.now() < this.bombardmentEmergencyUntilMs;
    if (!this.inCity && !bombardmentActive) {
      if (nearCityGate && this.actors.root.visible) {
        this.actors.stepGarrisonIdle(elapsed);
      }
      return;
    }

    this.actors.step(delta, elapsed, {
      physics: cb.physics,
      playerPos: cb.playerPos,
      conquered: this.state.conquered,
      palaceLevel: this.state.palaceLevel,
      wallTier: this.state.wallTier,
      armyFormation: this.state.armyFormation,
      armyOrder: this.state.armyOrder,
      customTarget: this.state.customTarget,
      purchasedBuildings: this.state.purchasedBuildings,
      bombardmentActive: Date.now() < this.bombardmentEmergencyUntilMs,
      onPlayerDamaged: cb.onPlayerDamaged,
      onFloatingDamage: cb.onFloatingDamage,
      onKingPhaseChanged: (_phase, msgAr) => {
        cb.onToast(msgAr);
        cb.onStateDirty();
      },
      onKingDefeated: () => {
        this.handleKingConquered(cb);
      },
      onCitizenKilled: (nameAr) => {
        this.state.citizenPopulation = Math.max(0, this.state.citizenPopulation - 1);
        this.state.citizenDeaths += 1;
        cb.onToast(`سقوط مواطن في القتال: ${nameAr} (عدد الوفيات: ${this.state.citizenDeaths})`);
        cb.onStateDirty();
      },
    });
  }

  public triggerBombardmentImpact(
    damage: number,
    worldPos: THREE.Vector3,
    cb?: CityConquestSystemCallbacks,
  ): void {
    this.bombardmentEmergencyUntilMs = Date.now() + 26_000;
    if (!this.state.conquered && !this.actors.king.defeated && cb) {
      const distKing = Math.hypot(
        this.actors.king.position.x - worldPos.x,
        this.actors.king.position.z - worldPos.z,
      );
      if (distKing <= 45) {
        const applied = this.actors.applyDamageToKing(damage * 1.4, {
          physics: cb.physics,
          playerPos: cb.playerPos,
          conquered: this.state.conquered,
          palaceLevel: this.state.palaceLevel,
          armyFormation: this.state.armyFormation,
          armyOrder: this.state.armyOrder,
          customTarget: this.state.customTarget,
          purchasedBuildings: this.state.purchasedBuildings,
          onPlayerDamaged: cb.onPlayerDamaged,
          onFloatingDamage: cb.onFloatingDamage,
          onKingPhaseChanged: (_p, msgAr) => {
            cb.onToast(msgAr);
            cb.onStateDirty();
          },
          onKingDefeated: () => this.handleKingConquered(cb),
        });
        if (applied > 0) {
          cb.onFloatingDamage(this.actors.king.position, applied, 'قصف صاروخي!', 'special');
        }
      }
      for (const s of this.actors.soldiers) {
        if (s.state.hp <= 0) continue;
        if (Math.hypot(s.position.x - worldPos.x, s.position.z - worldPos.z) <= 28) {
          this.actors.applyDamageToSoldier(s.state.id, damage * 0.9);
        }
      }
    }
  }

  private handleKingConquered(cb: CityConquestSystemCallbacks): void {
    if (this.state.conquered) return;
    this.state.conquered = true;
    this.state.kingHp = 0;
    this.state.economyLastTickAt = Date.now();
    this.state.treasuryGold += 10_000;
    this.state.wood += 300;
    this.state.stone += 300;
    this.actors.setConqueredState(true, 0);
    this.builder.setConqueredVisuals(true);
    cb.onConquestSuccession();
    cb.onStateDirty();
  }

  public setDomainLockedTarget(
    target: { kind: 'city_conquest_king' | 'city_conquest_unit'; id?: string } | null,
  ): void {
    if (!target) {
      this.actors.setDomainLockedTarget(null);
      return;
    }
    this.actors.setDomainLockedTarget({
      kind: target.kind === 'city_conquest_king' ? 'king' : 'soldier',
      id: target.id,
    });
  }

  public findDomainCandidate(
    origin: THREE.Vector3,
    maxRange: number,
  ): {
    kind: 'city_conquest_king' | 'city_conquest_unit';
    id?: string;
    pos: THREE.Vector3;
    dist: number;
    nameAr: string;
    rootObject: THREE.Object3D;
    hp: number;
    maxHp: number;
    yaw: number;
  } | null {
    if (!this.inCity || this.state.conquered || this.editorState.active) return null;
    const hit = this.actors.findNearestHostileTarget(origin, maxRange);
    if (!hit) return null;
    const actorKind = hit.kind === 'king' ? 'king' : 'soldier';
    const snap = this.actors.getDomainTargetSnapshot(actorKind, hit.id);
    if (!snap || !snap.alive) return null;
    return {
      kind: hit.kind === 'king' ? 'city_conquest_king' : 'city_conquest_unit',
      id: hit.id,
      pos: snap.pos,
      dist: hit.dist,
      nameAr: snap.nameAr,
      rootObject: snap.rootObject,
      hp: snap.hp,
      maxHp: snap.maxHp,
      yaw: snap.yaw,
    };
  }

  public getDomainTargetSnapshot(
    kind: 'city_conquest_king' | 'city_conquest_unit',
    id?: string,
  ): {
    pos: THREE.Vector3;
    yaw: number;
    hp: number;
    maxHp: number;
    alive: boolean;
    nameAr: string;
    rootObject: THREE.Object3D;
  } | null {
    return this.actors.getDomainTargetSnapshot(
      kind === 'city_conquest_king' ? 'king' : 'soldier',
      id,
    );
  }

  public updateSingleDomainTarget(
    kind: 'city_conquest_king' | 'city_conquest_unit',
    id: string | undefined,
    delta: number,
    elapsed: number,
    cb: CityConquestSystemCallbacks,
    override: GojoDomainOverride,
  ): void {
    this.actors.updateSingleDomainTarget(
      kind === 'city_conquest_king' ? 'king' : 'soldier',
      id,
      delta,
      elapsed,
      cb.playerPos,
      {
        physics: cb.physics,
        playerPos: cb.playerPos,
        conquered: this.state.conquered,
        palaceLevel: this.state.palaceLevel,
        wallTier: this.state.wallTier,
        armyFormation: this.state.armyFormation,
        armyOrder: this.state.armyOrder,
        customTarget: this.state.customTarget,
        purchasedBuildings: this.state.purchasedBuildings,
        bombardmentActive: false,
        onPlayerDamaged: cb.onPlayerDamaged,
        onFloatingDamage: cb.onFloatingDamage,
        onKingPhaseChanged: (_phase, msgAr) => {
          cb.onToast(msgAr);
          cb.onStateDirty();
        },
        onKingDefeated: () => {
          this.handleKingConquered(cb);
        },
      },
      override,
    );
  }

  public applyDomainTargetHit(
    kind: 'city_conquest_king' | 'city_conquest_unit',
    id: string | undefined,
    rawDamage: number,
    labelAr: string,
    cb: CityConquestSystemCallbacks,
  ): { hitApplied: boolean; finalDamage: number; hitPos: THREE.Vector3 | null; defeated: boolean } {
    return this.actors.applyDomainTargetHit(
      kind === 'city_conquest_king' ? 'king' : 'soldier',
      id,
      rawDamage,
      labelAr,
      {
        physics: cb.physics,
        playerPos: cb.playerPos,
        conquered: this.state.conquered,
        palaceLevel: this.state.palaceLevel,
        armyFormation: this.state.armyFormation,
        armyOrder: this.state.armyOrder,
        customTarget: this.state.customTarget,
        purchasedBuildings: this.state.purchasedBuildings,
        onPlayerDamaged: cb.onPlayerDamaged,
        onFloatingDamage: cb.onFloatingDamage,
        onKingPhaseChanged: (_p, msgAr) => {
          cb.onToast(msgAr);
          cb.onStateDirty();
        },
        onKingDefeated: () => this.handleKingConquered(cb),
      },
    );
  }

  public findCombatTarget(
    origin: THREE.Vector3,
    maxRange: number,
  ): { kind: 'city_conquest_king' | 'city_conquest_unit'; id?: string; pos: THREE.Vector3; dist: number } | null {
    if (!this.inCity || this.state.conquered || this.editorState.active) return null;
    const hit = this.actors.findNearestHostileTarget(origin, maxRange);
    if (!hit) return null;
    return {
      kind: hit.kind === 'king' ? 'city_conquest_king' : 'city_conquest_unit',
      id: hit.id,
      pos: hit.pos,
      dist: hit.dist,
    };
  }

  public getTargetPosition(
    kind: 'city_conquest_king' | 'city_conquest_unit',
    id?: string,
  ): THREE.Vector3 | null {
    if (!this.inCity || this.state.conquered) return null;
    if (kind === 'city_conquest_king') {
      return this.actors.king.defeated ? null : this.actors.king.position;
    }
    const u = this.actors.soldiers.find((s) => s.state.id === id && s.state.hp > 0);
    return u ? u.position : null;
  }

  public applyPlayerOrShadowAttack(
    origin: THREE.Vector3,
    maxRange: number,
    damage: number,
    isAoe: boolean,
    labelAr: string,
    cb: CityConquestSystemCallbacks,
  ): { hitApplied: boolean; hitPos: THREE.Vector3 | null } {
    if (!this.inCity || this.state.conquered || this.editorState.active) {
      return { hitApplied: false, hitPos: null };
    }
    let hitApplied = false;
    let firstPos: THREE.Vector3 | null = null;
    const actorCb = {
      physics: cb.physics,
      playerPos: cb.playerPos,
      conquered: this.state.conquered,
      palaceLevel: this.state.palaceLevel,
      armyFormation: this.state.armyFormation,
      armyOrder: this.state.armyOrder,
      customTarget: this.state.customTarget,
      purchasedBuildings: this.state.purchasedBuildings,
      onPlayerDamaged: cb.onPlayerDamaged,
      onFloatingDamage: cb.onFloatingDamage,
      onKingPhaseChanged: (_phase: 1 | 2 | 3, msgAr: string) => {
        cb.onToast(msgAr);
        cb.onStateDirty();
      },
      onKingDefeated: () => this.handleKingConquered(cb),
    };

    if (!this.actors.king.defeated) {
      const dk = Math.hypot(
        this.actors.king.position.x - origin.x,
        this.actors.king.position.z - origin.z,
      );
      if (dk <= maxRange + 1.8) {
        const applied = this.actors.applyDamageToKing(damage, actorCb);
        if (applied > 0) {
          hitApplied = true;
          firstPos = this.actors.king.position;
          cb.onFloatingDamage(this.actors.king.position, applied, labelAr, isAoe ? 'special' : 'normal');
        }
      }
    }

    if (isAoe || !hitApplied) {
      for (const s of this.actors.soldiers) {
        if (s.state.hp <= 0) continue;
        const ds = Math.hypot(s.position.x - origin.x, s.position.z - origin.z);
        if (ds <= maxRange + 0.9) {
          const hit = this.actors.applyDamageToSoldier(s.state.id, damage);
          if (hit) {
            hitApplied = true;
            firstPos = firstPos ?? hit.unit.position;
            cb.onFloatingDamage(hit.unit.position, hit.dmg, labelAr, 'normal');
            if (!isAoe) break;
          }
        }
      }
    }

    return { hitApplied, hitPos: firstPos };
  }

  public setArmyFormation(formation: CityConquestFormation): void {
    this.state.armyFormation = formation;
  }

  public setArmyOrder(order: CityConquestArmyOrder, customTarget?: { x: number; z: number } | null): void {
    this.state.armyOrder = order;
    if (customTarget !== undefined) {
      this.state.customTarget = customTarget
        ? {
            x: Math.max(-74, Math.min(74, Number(customTarget.x.toFixed(2)))),
            z: Math.max(-74, Math.min(74, Number(customTarget.z.toFixed(2)))),
          }
        : null;
    }
  }

  public assignArmyUnitStation(
    unitId: string,
    station: CityConquestStationId,
    targetX?: number,
    targetZ?: number,
  ): void {
    const st = CITY_CONQUEST_STATIONS[station] ?? CITY_CONQUEST_STATIONS.palace;
    const lx = targetX ?? st.x;
    const lz = targetZ ?? st.z;
    for (const u of this.actors.soldiers) {
      if (u.state.id === unitId) {
        u.state.station = station;
        u.state.x = Math.max(-74, Math.min(74, Number(lx.toFixed(2))));
        u.state.z = Math.max(-74, Math.min(74, Number(lz.toFixed(2))));
      }
    }
    this.state.armyUnits = this.actors.soldiers.map((s) => ({ ...s.state }));
  }

  public assignShadowStation(
    shadowId: string,
    station: CityConquestStationId,
    ownedShadows: ShadowCompanion[],
    targetX?: number,
    targetZ?: number,
  ): void {
    const st = CITY_CONQUEST_STATIONS[station] ?? CITY_CONQUEST_STATIONS.palace;
    const lx = Math.max(-74, Math.min(74, targetX ?? st.x));
    const lz = Math.max(-74, Math.min(74, targetZ ?? st.z));
    const existing = this.state.shadowAssignments.find((sa) => sa.shadowId === shadowId);
    if (existing) {
      existing.station = station;
      existing.targetX = Number(lx.toFixed(2));
      existing.targetZ = Number(lz.toFixed(2));
    } else {
      this.state.shadowAssignments.push({
        shadowId,
        station,
        targetX: Number(lx.toFixed(2)),
        targetZ: Number(lz.toFixed(2)),
      });
    }
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
  }

  public assignAllShadowsStation(
    station: CityConquestStationId,
    ownedShadows: ShadowCompanion[],
    targetX?: number,
    targetZ?: number,
  ): void {
    const st = CITY_CONQUEST_STATIONS[station] ?? CITY_CONQUEST_STATIONS.palace;
    const lx = Math.max(-74, Math.min(74, targetX ?? st.x));
    const lz = Math.max(-74, Math.min(74, targetZ ?? st.z));
    this.state.shadowAssignments = ownedShadows.slice(0, 40).map((sh, idx) => ({
      shadowId: sh.id,
      station,
      targetX: Number((lx + ((idx % 3) - 1) * 2.5).toFixed(2)),
      targetZ: Number((lz + Math.floor(idx / 3) * 2.2).toFixed(2)),
    }));
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
  }

  public unassignShadow(shadowId: string, ownedShadows: ShadowCompanion[]): void {
    this.state.shadowAssignments = this.state.shadowAssignments.filter((sa) => sa.shadowId !== shadowId);
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
  }

  public setTaxRate(rate: CityConquestTaxRate): void {
    this.state.taxRate = rate;
  }

  public collectTreasuryToCoins(): number {
    if (!this.state.conquered || this.state.treasuryGold <= 0) return 0;
    const amount = Math.floor(this.state.treasuryGold);
    this.state.treasuryGold = 0;
    return amount;
  }

  public upgradePalace(): { ok: boolean; msgAr: string } {
    if (!IS_DEVELOPER_TEST_MODE && !this.state.conquered) {
      return { ok: false, msgAr: 'يجب احتلال المدينة وهزيمة الملك أولاً لتطوير القصر!' };
    }
    if (this.state.palaceLevel >= 3) {
      return { ok: false, msgAr: 'القصر الملكي وصل إلى أقصى مستوى تطوير (المستوى 3).' };
    }
    const nextLevel = (this.state.palaceLevel + 1) as 2 | 3;
    const spec = PALACE_UPGRADE_TIERS[nextLevel];
    if (
      !IS_DEVELOPER_TEST_MODE &&
      (this.state.treasuryGold < spec.goldCost ||
        this.state.wood < spec.woodCost ||
        this.state.stone < spec.stoneCost)
    ) {
      return {
        ok: false,
        msgAr: `الموارد غير كافية: يلزم ${spec.goldCost.toLocaleString('en-US')} ذهب · ${spec.woodCost} خشب · ${spec.stoneCost} حجر`,
      };
    }

    if (!IS_DEVELOPER_TEST_MODE) {
      this.state.treasuryGold -= spec.goldCost;
      this.state.wood -= spec.woodCost;
      this.state.stone -= spec.stoneCost;
    }
    this.state.palaceLevel = nextLevel;
    this.builder.setPalaceLevel(nextLevel);

    const prevLevel = Math.max(1, this.state.palaceLevel - 1) as 1 | 2;
    const prevBoost = 1 + PALACE_UPGRADE_TIERS[prevLevel].armyBonusHpPct / 100;
    const hpBoost = 1 + spec.armyBonusHpPct / 100;
    for (const s of this.actors.soldiers) {
      const rankFloor = s.rank === 'SSS' ? 22_000 : s.rank === 'SS' ? 9_800 : 4_200;
      const baseMax = Math.max(rankFloor, Math.round(s.state.maxHp / prevBoost));
      s.state.maxHp = Math.round(baseMax * hpBoost);
      s.state.hp = s.state.maxHp;
      s.rig.root.visible = true;
    }
    this.state.armyUnits = this.actors.soldiers.map((s) => ({ ...s.state }));
    return { ok: true, msgAr: `تمت ترقية القصر إلى ${spec.titleAr}!` };
  }

  // ==================== CITY ADMINISTRATION SHOP ACTIONS ====================

  public buyOrEquipWallTier(
    tier: CityConquestWallTier,
    playerCoins: number,
    bypassCoins: boolean,
  ): { ok: boolean; cost: number; msgAr: string } {
    if (tier === 'none') {
      return { ok: false, cost: 0, msgAr: 'اختر تصميماً دفاعياً للأسوار.' };
    }
    const spec = WALL_TIER_SPECS[tier];
    if (this.state.ownedWallTiers.includes(tier)) {
      this.state.wallTier = tier;
      this.builder.applyWallTier(tier);
      return { ok: true, cost: 0, msgAr: `تم تجهيز ${spec.nameAr} على جميع أسوار المدينة.` };
    }

    if (!bypassCoins && playerCoins < spec.price) {
      return {
        ok: false,
        cost: 0,
        msgAr: `عملاتك غير كافية! تحتاج ${spec.price.toLocaleString('en-US')} عملة لبناء ${spec.nameAr}.`,
      };
    }

    this.state.ownedWallTiers.push(tier);
    this.state.wallTier = tier;
    this.builder.applyWallTier(tier);
    return {
      ok: true,
      cost: bypassCoins ? 0 : spec.price,
      msgAr: `تم شراء وتشييد ${spec.nameAr} بنجاح (دفاع +${spec.defenseRating})!`,
    };
  }

  public buyHouseBuilding(
    subtype: CityConquestHouseSubtype,
    playerCoins: number,
    bypassCoins: boolean,
  ): { ok: boolean; cost: number; msgAr: string } {
    const spec = HOUSE_BUILDING_SPECS[subtype];
    if (!spec) {
      return { ok: false, cost: 0, msgAr: 'نوع البيت غير معروف.' };
    }
    if (!bypassCoins && playerCoins < spec.price) {
      return {
        ok: false,
        cost: 0,
        msgAr: `عملاتك غير كافية لشراء ${spec.nameAr} (${spec.price.toLocaleString('en-US')} عملة).`,
      };
    }
    if (this.state.purchasedBuildings.length >= 48) {
      return {
        ok: false,
        cost: 0,
        msgAr: 'وصلت المدينة إلى الحد الأقصى للمباني الإضافية (48 مبنى)!',
      };
    }

    // Strict slot check BEFORE spending any coins
    const slot = findCityConquestAutoSlot(spec.width, spec.depth, this.state.purchasedBuildings);
    if (!slot) {
      return {
        ok: false,
        cost: 0,
        msgAr: 'لا توجد مساحة خالية صالحة لبناء هذا المنزل دون تداخل مع الطرق أو المباني!',
      };
    }

    const building: CityConquestPurchasedBuilding = {
      id: `cc-house-${subtype}-${Date.now()}-${this.state.purchasedBuildings.length}`,
      kind: 'house',
      subtype,
      nameAr: spec.nameAr,
      x: slot.x,
      z: slot.z,
      rotationY: slot.rotationY,
      width: spec.width,
      depth: spec.depth,
      builtAt: Date.now(),
    };
    this.state.purchasedBuildings.push(building);
    this.builder.syncPurchasedBuildings(this.state.purchasedBuildings, this.physics);

    // Welcome immediate wave of new citizens up to updated maxPopulation
    const maxPop = this.getMaxPopulation();
    this.state.citizenPopulation = Math.min(
      maxPop,
      this.state.citizenPopulation + Math.ceil(spec.populationGain * 0.6),
    );
    this.actors.syncCiviliansPopulation(this.state.citizenPopulation, this.state.purchasedBuildings);

    return {
      ok: true,
      cost: bypassCoins ? 0 : spec.price,
      msgAr: `تم بناء ${spec.nameAr} في المدينة وتوسيع السكان (+${spec.populationGain} سعة)!`,
    };
  }

  public buyShopBuilding(
    subtype: CityConquestShopSubtype,
    playerCoins: number,
    bypassCoins: boolean,
  ): { ok: boolean; cost: number; msgAr: string } {
    const spec = SHOP_BUILDING_SPECS[subtype];
    if (!spec) {
      return { ok: false, cost: 0, msgAr: 'نوع المتجر غير معروف.' };
    }
    if (!bypassCoins && playerCoins < spec.price) {
      return {
        ok: false,
        cost: 0,
        msgAr: `عملاتك غير كافية لشراء ${spec.nameAr} (${spec.price.toLocaleString('en-US')} عملة).`,
      };
    }
    if (this.state.purchasedBuildings.length >= 48) {
      return {
        ok: false,
        cost: 0,
        msgAr: 'وصلت المدينة إلى الحد الأقصى للمباني الإضافية (48 مبنى)!',
      };
    }

    // Strict slot check BEFORE spending any coins
    const slot = findCityConquestAutoSlot(spec.width, spec.depth, this.state.purchasedBuildings);
    if (!slot) {
      return {
        ok: false,
        cost: 0,
        msgAr: 'لا توجد مساحة خالية صالحة لبناء هذا المتجر دون تداخل مع الطرق أو المباني!',
      };
    }

    const building: CityConquestPurchasedBuilding = {
      id: `cc-shop-${subtype}-${Date.now()}-${this.state.purchasedBuildings.length}`,
      kind: 'shop',
      subtype,
      nameAr: spec.nameAr,
      x: slot.x,
      z: slot.z,
      rotationY: slot.rotationY,
      width: spec.width,
      depth: spec.depth,
      builtAt: Date.now(),
    };
    this.state.purchasedBuildings.push(building);
    this.builder.syncPurchasedBuildings(this.state.purchasedBuildings, this.physics);
    this.actors.syncCiviliansPopulation(this.state.citizenPopulation, this.state.purchasedBuildings);

    return {
      ok: true,
      cost: bypassCoins ? 0 : spec.price,
      msgAr: `تم افتتاح ${spec.nameAr} (+${spec.incomePerMin.toLocaleString('en-US')} دخل/دقيقة)!`,
    };
  }

  // ==================== CITY COUNCIL & LIVE 3D CITY EDITOR ====================

  public unlockCityEditor(
    playerCoins: number,
    bypassCoins: boolean,
  ): { ok: boolean; cost: number; msgAr: string } {
    if (this.state.cityEditorUnlocked) {
      return { ok: true, cost: 0, msgAr: 'محرر المدينة CITY EDITOR مفتوح بالفعل!' };
    }
    if (!bypassCoins && playerCoins < CITY_EDITOR_UNLOCK_COST) {
      return {
        ok: false,
        cost: 0,
        msgAr: `تحتاج ${CITY_EDITOR_UNLOCK_COST.toLocaleString('en-US')} عملة لفتح CITY EDITOR من مجلس المدينة.`,
      };
    }
    this.state.cityEditorUnlocked = true;
    return {
      ok: true,
      cost: bypassCoins ? 0 : CITY_EDITOR_UNLOCK_COST,
      msgAr: 'تم فتح محرر المدينة CITY EDITOR! يمكنك الآن تحريك وتدوير مبانيك مجاناً.',
    };
  }

  private refreshEditorPreview(): void {
    const id = this.editorState.selectedBuildingId;
    const b = id ? this.state.purchasedBuildings.find((x) => x.id === id) : undefined;
    if (!this.editorState.active || !b) {
      this.builder.setEditorPreview(null);
      return;
    }
    const check = validateCityConquestPlacement(
      this.editorState.previewX,
      this.editorState.previewZ,
      b.width,
      b.depth,
      this.editorState.previewRotationY,
      this.state.purchasedBuildings,
      b.id,
    );
    this.editorState.valid = check.valid;
    this.editorState.invalidReasonAr = check.reasonAr;

    const bh =
      b.kind === 'house'
        ? (HOUSE_BUILDING_SPECS[b.subtype as CityConquestHouseSubtype]?.height ?? 6)
        : (SHOP_BUILDING_SPECS[b.subtype as CityConquestShopSubtype]?.height ?? 6);
    this.builder.setEditorPreview({
      active: true,
      x: this.editorState.previewX,
      z: this.editorState.previewZ,
      width: b.width,
      depth: b.depth,
      height: bh,
      rotationY: this.editorState.previewRotationY,
      valid: check.valid,
    });
  }

  public startCityEditor(buildingId?: string): { ok: boolean; msgAr: string } {
    if (IS_DEVELOPER_TEST_MODE && !this.state.cityEditorUnlocked) {
      this.state.cityEditorUnlocked = true;
    }
    if (!this.state.cityEditorUnlocked) {
      return { ok: false, msgAr: 'يجب فتح CITY EDITOR من مجلس المدينة أولاً (1,000,000 عملة).' };
    }
    if (!this.inCity) {
      return { ok: false, msgAr: 'ادخل إلى CITY CONQUEST لاستخدام محرر المدينة 3D.' };
    }
    if (this.state.purchasedBuildings.length === 0) {
      return { ok: false, msgAr: 'اشترِ بيتاً أو متجراً من متجر إدارة المدينة أولاً لتحريره!' };
    }
    const target =
      (buildingId && this.state.purchasedBuildings.find((b) => b.id === buildingId)) ||
      this.state.purchasedBuildings[0];
    this.editorState = {
      active: true,
      selectedBuildingId: target.id,
      previewX: target.x,
      previewZ: target.z,
      previewRotationY: target.rotationY,
      valid: true,
      invalidReasonAr: null,
    };
    this.refreshEditorPreview();
    return {
      ok: true,
      msgAr: `محرر المدينة نشط · حرّك "${target.nameAr}" ثم اضغط تأكيد النقل.`,
    };
  }

  public selectEditorBuilding(buildingId: string): boolean {
    if (!this.editorState.active) return false;
    const b = this.state.purchasedBuildings.find((x) => x.id === buildingId);
    if (!b) return false;
    this.editorState.selectedBuildingId = b.id;
    this.editorState.previewX = b.x;
    this.editorState.previewZ = b.z;
    this.editorState.previewRotationY = b.rotationY;
    this.refreshEditorPreview();
    return true;
  }

  public moveEditorToLocal(lx: number, lz: number): void {
    if (!this.editorState.active) return;
    const snappedX = Math.round(lx * 2) / 2;
    const snappedZ = Math.round(lz * 2) / 2;
    this.editorState.previewX = Math.max(
      CITY_CONQUEST_BUILDABLE_LIMITS.minX,
      Math.min(CITY_CONQUEST_BUILDABLE_LIMITS.maxX, snappedX),
    );
    this.editorState.previewZ = Math.max(
      CITY_CONQUEST_BUILDABLE_LIMITS.minZ,
      Math.min(CITY_CONQUEST_BUILDABLE_LIMITS.maxZ, snappedZ),
    );
    this.refreshEditorPreview();
  }

  public nudgeEditor(dx: number, dz: number): void {
    if (!this.editorState.active) return;
    this.moveEditorToLocal(this.editorState.previewX + dx, this.editorState.previewZ + dz);
  }

  public rotateEditor(deltaRad = Math.PI * 0.5): void {
    if (!this.editorState.active) return;
    this.editorState.previewRotationY =
      (this.editorState.previewRotationY + deltaRad) % (Math.PI * 2);
    this.refreshEditorPreview();
  }

  public confirmCityEditor(): { ok: boolean; msgAr: string } {
    if (!this.editorState.active || !this.editorState.selectedBuildingId) {
      return { ok: false, msgAr: 'لا يوجد مبنى محدد في المحرر.' };
    }
    const idx = this.state.purchasedBuildings.findIndex(
      (b) => b.id === this.editorState.selectedBuildingId,
    );
    if (idx < 0) {
      this.cancelCityEditor();
      return { ok: false, msgAr: 'المبنى غير موجود أو محمي.' };
    }
    const b = this.state.purchasedBuildings[idx];
    const check = validateCityConquestPlacement(
      this.editorState.previewX,
      this.editorState.previewZ,
      b.width,
      b.depth,
      this.editorState.previewRotationY,
      this.state.purchasedBuildings,
      b.id,
    );
    if (!check.valid) {
      return {
        ok: false,
        msgAr: check.reasonAr ?? 'لا يمكن تثبيت المبنى في هذا الموقع!',
      };
    }

    // Zero extra cost to relocate player-purchased buildings!
    b.x = Number(this.editorState.previewX.toFixed(2));
    b.z = Number(this.editorState.previewZ.toFixed(2));
    b.rotationY = Number(this.editorState.previewRotationY.toFixed(4));

    this.builder.syncPurchasedBuildings(this.state.purchasedBuildings, this.physics);
    this.actors.syncCiviliansPopulation(this.state.citizenPopulation, this.state.purchasedBuildings);
    this.cancelCityEditor();
    return {
      ok: true,
      msgAr: `تم نقل وتثبيت ${b.nameAr} مجاناً بنجاح!`,
    };
  }

  public cancelCityEditor(): void {
    this.editorState = {
      active: false,
      selectedBuildingId: null,
      previewX: 0,
      previewZ: 0,
      previewRotationY: 0,
      valid: true,
      invalidReasonAr: null,
    };
    this.builder.setEditorPreview(null);
  }

  // ==================== PROMPTS & SNAPSHOTS ====================

  public getSurfacePrompt(_playerPos: THREE.Vector3): ActivePromptInfo | null {
    return null;
  }

  public getInsidePrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (!this.inCity || this.editorState.active) return null;
    const local = worldToLocalCc(playerPos.x, playerPos.z);

    // City Administration Office Pavilion in forecourt (always accessible!)
    if (
      Math.hypot(
        local.x - CITY_ADMIN_BUILDING_SPOT.interactX,
        local.z - CITY_ADMIN_BUILDING_SPOT.interactZ,
      ) <= 4.6
    ) {
      return {
        id: 'cc-admin-shop',
        kind: 'city_conquest_admin_shop',
        labelAr: 'اضغط F · مبنى إدارة المدينة (المتجر والمشاريع)',
        sublabelAr: 'شراء الأسوار الدفاعية والبيوت والمتاجر وفتح CITY EDITOR',
      };
    }

    if (!this.state.conquered) return null;

    // Palace Interior Room Interactions (post-conquest)
    const throne = PALACE_ROOMS[0];
    if (Math.hypot(local.x - throne.interactX, local.z - throne.interactZ) <= 4.4) {
      return {
        id: 'cc-throne',
        kind: 'city_conquest_throne',
        labelAr: 'اضغط F · العرش الملكي (قيادة المملكة)',
        sublabelAr: 'افتح خريطة القيادة والتحكم بالجيش والظلال',
      };
    }

    const cmd = PALACE_ROOMS[1];
    if (Math.hypot(local.x - cmd.interactX, local.z - cmd.interactZ) <= 4.4) {
      return {
        id: 'cc-command-table',
        kind: 'city_conquest_command_table',
        labelAr: 'اضغط F · طاولة القيادة التكتيكية',
        sublabelAr: 'توزيع الظلال والجيش على الأسوار والأبراج والمداخل',
      };
    }

    const treasury = PALACE_ROOMS[2];
    if (Math.hypot(local.x - treasury.interactX, local.z - treasury.interactZ) <= 4.4) {
      return {
        id: 'cc-treasury',
        kind: 'city_conquest_treasury',
        labelAr: 'اضغط F · إدارة المدينة والخزينة',
        sublabelAr: 'متجر إدارة المدينة · الضرائب · الاقتصاد وتطوير القصر',
      };
    }

    const chamber = PALACE_ROOMS[3];
    if (Math.hypot(local.x - chamber.interactX, local.z - chamber.interactZ) <= 4.2) {
      return {
        id: 'cc-royal-bed',
        kind: 'city_conquest_royal_bed',
        labelAr: 'اضغط F · استراحة الغرف الملكية (شفاء 100%)',
        sublabelAr: 'استعد كامل الصحة والطاقة داخل جناحك الملكي',
      };
    }

    return null;
  }

  public getCurrentRoomNameAr(playerPos: THREE.Vector3): string | null {
    if (!this.inCity) return null;
    const local = worldToLocalCc(playerPos.x, playerPos.z);
    if (
      Math.hypot(
        local.x - CITY_ADMIN_BUILDING_SPOT.x,
        local.z - CITY_ADMIN_BUILDING_SPOT.z,
      ) <= 7.0
    ) {
      return 'مبنى إدارة المدينة (المتجر والمشاريع)';
    }
    for (const r of PALACE_ROOMS) {
      if (local.x >= r.minX && local.x <= r.maxX && local.z >= r.minZ && local.z <= r.maxZ) {
        return r.nameAr;
      }
    }
    if (local.z <= -22 && Math.abs(local.x) <= 28) return 'ساحة القصر الملكي';
    if (Math.hypot(local.x, local.z - 10) <= 18) return 'ساحة النصر والنافورة الملكية';
    if (local.z >= 52) return 'البوابة الرئيسية وأسوار مدينة الغزو';
    return 'أحياء مدينة الغزو (CITY CONQUEST)';
  }

  public getProjectedHealthBars(
    camera: THREE.Camera,
    w: number,
    h: number,
    playerPos: THREE.Vector3,
  ): NpcHealthBarSnapshot[] {
    if (!this.inCity || this.state.conquered) return [];
    const bars: NpcHealthBarSnapshot[] = [];
    for (const s of this.actors.soldiers) {
      if (s.state.hp <= 0) continue;
      const dist = Math.hypot(s.position.x - playerPos.x, s.position.z - playerPos.z);
      if (dist > 28 || bars.length >= 6) continue;
      _projTmp.set(s.position.x, s.position.y + 2.15, s.position.z).project(camera);
      if (_projTmp.z > 0 && _projTmp.z < 1) {
        bars.push({
          id: s.state.id,
          nameAr: s.state.nameAr,
          hp: s.state.hp,
          maxHp: s.state.maxHp,
          screenX: ((_projTmp.x + 1) * 0.5) * w,
          screenY: ((-_projTmp.y + 1) * 0.5) * h,
          isEnemy: true,
        });
      }
    }
    return bars;
  }

  public getHudSnapshot(
    playerPos: THREE.Vector3,
    ownedShadows: ShadowCompanion[],
    includeDetails = false,
  ): CityConquestHudSnapshot {
    if (!this.inCity && !includeDetails) {
      const outsideKey = `${this.state.conquered ? 1 : 0}|${this.state.palaceLevel}|${this.state.wallTier}|${Math.round(this.state.treasuryGold)}|${Math.round(this.state.wood)}|${Math.round(this.state.stone)}|${this.state.citizenPopulation}|${Math.round(this.actors.king.hp)}|${this.state.purchasedBuildings.length}|${this.state.shadowAssignments.length}`;
      if (this.cachedOutsideHudSnapshot && this.cachedOutsideHudKey === outsideKey) {
        return this.cachedOutsideHudSnapshot;
      }
      this.cachedOutsideHudKey = outsideKey;
    } else if (this.inCity) {
      this.cachedOutsideHudSnapshot = null;
    }

    const eco = this.getEconomyBreakdown();
    const localPlayer = this.inCity ? worldToLocalCc(playerPos.x, playerPos.z) : { x: 0, z: 60 };
    const collectMarkers = includeDetails || this.inCity;

    const markers: CityConquestMapMarker[] = collectMarkers
      ? [
          {
            id: 'player',
            labelAr: 'أنت (الملك)',
            kind: 'player',
            roleOrRank: 'PLAYER',
            station: 'follow_player',
            x: localPlayer.x,
            z: localPlayer.z,
          },
        ]
      : [];

    if (collectMarkers && !this.actors.king.defeated) {
      const lk = worldToLocalCc(this.actors.king.position.x, this.actors.king.position.z);
      markers.push({
        id: 'cc-king',
        labelAr: 'الملك أوريليوس الأول',
        kind: 'king',
        roleOrRank: 'KING',
        station: 'palace',
        x: lk.x,
        z: lk.z,
        hp: Math.round(this.actors.king.hp),
        maxHp: CITY_CONQUEST_KING_MAX_HP,
      });
    }

    let sCount = 0;
    let ssCount = 0;
    let sssCount = 0;
    let armyAlive = 0;
    for (const s of this.actors.soldiers) {
      if (s.state.hp <= 0) continue;
      armyAlive++;
      if (s.rank === 'SSS') sssCount++;
      else if (s.rank === 'SS') ssCount++;
      else sCount++;
      if (collectMarkers && this.inCity) {
        const ls = worldToLocalCc(s.position.x, s.position.z);
        markers.push({
          id: s.state.id,
          labelAr: `${s.state.nameAr} [${s.rank}]`,
          kind: 'army',
          roleOrRank: `${s.rank} · ${s.unitKind}`,
          station: s.state.station,
          x: ls.x,
          z: ls.z,
          hp: s.state.hp,
          maxHp: s.state.maxHp,
        });
      }
    }

    let bossShadowsCount = 0;
    for (const sh of this.actors.stationedShadows) {
      if (sh.shadow.isBossShadow) bossShadowsCount++;
      if (collectMarkers && this.inCity) {
        const lsh = worldToLocalCc(sh.position.x, sh.position.z);
        markers.push({
          id: sh.shadow.id,
          labelAr: sh.shadow.nameAr,
          kind: sh.shadow.isBossShadow ? 'boss_shadow' : 'shadow',
          roleOrRank: sh.shadow.rank,
          station: sh.assignment.station,
          x: lsh.x,
          z: lsh.z,
          isBossShadow: sh.shadow.isBossShadow,
        });
      }
    }

    if (this.actors.stationedShadows.length === 0 && this.state.shadowAssignments.length > 0) {
      bossShadowsCount = this.state.shadowAssignments.filter((sa) =>
        ownedShadows.find((o) => o.id === sa.shadowId)?.isBossShadow,
      ).length;
    }

    const selectedBuilding = this.editorState.selectedBuildingId
      ? this.state.purchasedBuildings.find((b) => b.id === this.editorState.selectedBuildingId)
      : undefined;

    const wallSpec = WALL_TIER_SPECS[this.state.wallTier] ?? WALL_TIER_SPECS.none;

    const detailStateKey = `${this.state.purchasedBuildings.length}|${this.state.shadowAssignments.length}|${this.state.ownedWallTiers.length}|${this.state.wallTier}|${this.state.conquered ? 1 : 0}`;
    if (includeDetails || detailStateKey !== this.cachedDetailStateKey) {
      this.cachedDetailStateKey = detailStateKey;
      this.cachedPurchasedBuildings = this.state.purchasedBuildings.map((b) => ({ ...b }));
      this.cachedShadowAssignments = this.state.shadowAssignments.map((sa) => ({ ...sa }));
      this.cachedOwnedWallTiers = [...this.state.ownedWallTiers];
    }

    const nowMs = Date.now();
    if (this.inCity && (includeDetails || nowMs - this.cachedArmyUnitsAtMs >= 350)) {
      this.cachedArmyUnitsAtMs = nowMs;
      this.cachedArmyUnits = this.actors.soldiers.map((s) => ({ ...s.state }));
    } else if (!this.inCity && !includeDetails && this.cachedArmyUnits.length > 0) {
      this.cachedArmyUnits = [];
    }

    const snapshot: CityConquestHudSnapshot = {
      inCityConquest: this.inCity,
      conquered: this.state.conquered,
      rulerTitleAr: this.state.conquered ? 'أنت الملك الحاكم لـ CITY CONQUEST' : 'الملك أوريليوس الأول (مُحتل)',
      king: {
        nameAr: 'الملك أوريليوس الأول',
        nameEn: 'King Aurelius I',
        hp: Math.round(this.actors.king.hp),
        maxHp: CITY_CONQUEST_KING_MAX_HP,
        defeated: this.actors.king.defeated,
        phase: this.actors.king.phase,
        warningAr: this.actors.king.warningAr,
      },
      palaceLevel: this.state.palaceLevel,
      treasuryGold: Math.round(this.state.treasuryGold),
      wood: Math.round(this.state.wood),
      stone: Math.round(this.state.stone),
      taxRate: this.state.taxRate,
      goldPerMin: eco.netGoldPerMin,
      incomePerMin: eco.incomePerMin,
      expensesPerMin: eco.expensesPerMin,
      shopProfitsPerMin: eco.shopProfitsPerMin,
      taxesPerMin: eco.taxesPerMin,
      palaceIncomePerMin: eco.palaceIncomePerMin,
      woodPerMin: eco.woodPerMin,
      stonePerMin: eco.stonePerMin,
      population: this.state.citizenPopulation,
      maxPopulation: this.getMaxPopulation(),
      citizenDeaths: this.state.citizenDeaths,
      wallTier: this.state.wallTier,
      ownedWallTiers: this.cachedOwnedWallTiers,
      wallDefenseRating: wallSpec.defenseRating,
      wallDurability: wallSpec.durability,
      purchasedBuildings: this.cachedPurchasedBuildings,
      cityEditorUnlocked: this.state.cityEditorUnlocked,
      editor: {
        active: this.editorState.active,
        selectedBuildingId: this.editorState.selectedBuildingId,
        selectedBuildingNameAr: selectedBuilding?.nameAr ?? null,
        previewX: this.editorState.previewX,
        previewZ: this.editorState.previewZ,
        previewRotationY: this.editorState.previewRotationY,
        isValidPlacement: this.editorState.valid,
        invalidReasonAr: this.editorState.invalidReasonAr,
      },
      armyAlive,
      armyTotal: this.actors.soldiers.length,
      armyRankCounts: { S: sCount, SS: ssCount, SSS: sssCount },
      tacticalStanceAr: this.actors.tacticalStanceAr,
      armyFormation: this.state.armyFormation,
      armyOrder: this.state.armyOrder,
      customTarget: this.state.customTarget,
      assignedShadowsCount: this.state.shadowAssignments.length,
      bossShadowsAssignedCount: bossShadowsCount,
      armyUnits: this.inCity || includeDetails ? this.cachedArmyUnits : [],
      shadowAssignments: this.cachedShadowAssignments,
      mapMarkers: markers,
      currentRoomAr: this.getCurrentRoomNameAr(playerPos),
    };
    if (!this.inCity && !includeDetails) {
      this.cachedOutsideHudSnapshot = snapshot;
    }
    return snapshot;
  }

  public syncDestructionVisuals(buildings: readonly MilitaryBuildingHealthState[]): void {
    this.builder.syncBuildingDestruction(buildings);
  }

  public getPortalWorldPos(): { x: number; y: number; z: number } {
    return {
      x: CITY_CONQUEST_MAIN_GATE_WORLD.x,
      y: CITY_CONQUEST_MAIN_GATE_WORLD.y,
      z: CITY_CONQUEST_MAIN_GATE_WORLD.z,
    };
  }

  public dispose(): void {
    this.builder.dispose();
    this.actors.dispose();
  }
}
