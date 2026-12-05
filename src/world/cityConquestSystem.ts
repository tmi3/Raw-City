import * as THREE from 'three';
import {
  ActivePromptInfo,
  CityConquestArmyOrder,
  CityConquestFormation,
  CityConquestHudSnapshot,
  CityConquestMapMarker,
  CityConquestSaveState,
  CityConquestStationId,
  CityConquestTaxRate,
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
import {
  CITY_CONQUEST_BOUNDS,
  CITY_CONQUEST_CENTER,
  CITY_CONQUEST_ENTRY_SPAWN,
  CITY_CONQUEST_RETURN_SPAWN,
  CITY_CONQUEST_STATIONS,
  CITY_CONQUEST_SURFACE_PORTAL,
  PALACE_ROOMS,
  PALACE_UPGRADE_TIERS,
  TAX_RATE_CONFIG,
  ccWorldX,
  ccWorldZ,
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

export class CityConquestSystem {
  public readonly root = new THREE.Group();
  public readonly surfacePortalGroup: THREE.Group;
  private readonly builder: CityConquestBuilder;
  private readonly actors: CityConquestActors;

  private state: CityConquestSaveState = createDefaultCityConquestState();
  private inCity = false;
  private economyAccumSec = 0;

  constructor(materials: MaterialLibrary, physics: CollisionWorld) {
    this.root.name = 'CityConquestRoot';
    this.builder = new CityConquestBuilder(materials, physics);
    this.actors = new CityConquestActors();
    this.surfacePortalGroup = this.builder.surfacePortalGroup;

    this.root.add(this.builder.root);
    this.root.add(this.actors.root);
    this.syncVisualsFromState([]);
  }

  public isInsideCity(): boolean {
    return this.inCity;
  }

  public setZoneVisibility(inCityConquest: boolean, onSurface: boolean): void {
    this.inCity = inCityConquest;
    this.root.visible = inCityConquest;
    this.builder.setZoneVisibility(inCityConquest, onSurface);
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

  private syncVisualsFromState(ownedShadows: ShadowCompanion[]): void {
    this.builder.setConqueredVisuals(this.state.conquered);
    this.builder.setPalaceLevel(this.state.palaceLevel);
    this.actors.syncArmyUnits(this.state.armyUnits, this.state.conquered);
    this.actors.setConqueredState(this.state.conquered, this.state.kingHp);
    this.actors.syncShadowAssignments(this.state.shadowAssignments, ownedShadows);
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
    // Apply modest offline economy accumulation if conquered (capped at 4 hours so balanced)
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
    };
  }

  private getEconomyRatesPerSec(): { gold: number; wood: number; stone: number } {
    const tier = PALACE_UPGRADE_TIERS[this.state.palaceLevel];
    const taxMult = TAX_RATE_CONFIG[this.state.taxRate].multiplier;
    return {
      gold: (tier.goldPerMinBase * taxMult) / 60,
      wood: tier.woodPerMin / 60,
      stone: tier.stonePerMin / 60,
    };
  }

  private applyEconomyInterval(seconds: number): void {
    if (!this.state.conquered || seconds <= 0) return;
    const rates = this.getEconomyRatesPerSec();
    this.state.treasuryGold = Math.round(this.state.treasuryGold + rates.gold * seconds);
    this.state.wood = Math.round(this.state.wood + rates.wood * seconds);
    this.state.stone = Math.round(this.state.stone + rates.stone * seconds);
  }

  public update(delta: number, elapsed: number, cb: CityConquestSystemCallbacks): void {
    this.builder.updateVisuals(elapsed);

    // Continuous economy ticks while conquered (runs whether in RAW CITY or CITY CONQUEST)
    if (this.state.conquered) {
      this.economyAccumSec += delta;
      if (this.economyAccumSec >= 1.0) {
        const ticks = Math.floor(this.economyAccumSec);
        this.economyAccumSec -= ticks;
        this.applyEconomyInterval(ticks);
        this.state.economyLastTickAt = Date.now();
      }
    }

    if (!this.inCity) return;

    this.actors.step(delta, elapsed, {
      physics: cb.physics,
      playerPos: cb.playerPos,
      conquered: this.state.conquered,
      palaceLevel: this.state.palaceLevel,
      armyFormation: this.state.armyFormation,
      armyOrder: this.state.armyOrder,
      customTarget: this.state.customTarget,
      onPlayerDamaged: cb.onPlayerDamaged,
      onFloatingDamage: cb.onFloatingDamage,
      onKingPhaseChanged: (_phase, msgAr) => {
        cb.onToast(msgAr);
        cb.onStateDirty();
      },
      onKingDefeated: () => {
        this.handleKingConquered(cb);
      },
    });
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

  public findCombatTarget(
    origin: THREE.Vector3,
    maxRange: number,
  ): { kind: 'city_conquest_king' | 'city_conquest_unit'; id?: string; pos: THREE.Vector3; dist: number } | null {
    if (!this.inCity || this.state.conquered) return null;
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
    if (!this.inCity || this.state.conquered) {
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
    if (!this.state.conquered) {
      return { ok: false, msgAr: 'يجب احتلال المدينة وهزيمة الملك أولاً لتطوير القصر!' };
    }
    if (this.state.palaceLevel >= 3) {
      return { ok: false, msgAr: 'القصر الملكي وصل إلى أقصى مستوى تطوير (المستوى 3).' };
    }
    const nextLevel = (this.state.palaceLevel + 1) as 2 | 3;
    const spec = PALACE_UPGRADE_TIERS[nextLevel];
    if (
      this.state.treasuryGold < spec.goldCost ||
      this.state.wood < spec.woodCost ||
      this.state.stone < spec.stoneCost
    ) {
      return {
        ok: false,
        msgAr: `الموارد غير كافية: يلزم ${spec.goldCost.toLocaleString('en-US')} ذهب · ${spec.woodCost} خشب · ${spec.stoneCost} حجر`,
      };
    }

    this.state.treasuryGold -= spec.goldCost;
    this.state.wood -= spec.woodCost;
    this.state.stone -= spec.stoneCost;
    this.state.palaceLevel = nextLevel;
    this.builder.setPalaceLevel(nextLevel);

    // Reinforce & buff army units
    const hpBoost = 1 + spec.armyBonusHpPct / 100;
    for (const s of this.actors.soldiers) {
      const baseMax = s.state.role === 'elite' ? 3200 : s.state.role === 'knight' ? 2200 : s.state.role === 'soldier' ? 1650 : 1400;
      s.state.maxHp = Math.round(baseMax * hpBoost);
      s.state.hp = s.state.maxHp;
      s.rig.root.visible = true;
    }
    this.state.armyUnits = this.actors.soldiers.map((s) => ({ ...s.state }));
    return { ok: true, msgAr: `تمت ترقية القصر إلى ${spec.titleAr}!` };
  }

  public getSurfacePrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const d = Math.hypot(
      playerPos.x - CITY_CONQUEST_SURFACE_PORTAL.x,
      playerPos.z - CITY_CONQUEST_SURFACE_PORTAL.z,
    );
    if (d <= 4.6) {
      return {
        id: 'city-conquest-enter',
        kind: 'city_conquest_enter',
        labelAr: 'اضغط F · دخول مدينة الغزو الملكية (CITY CONQUEST)',
        sublabelAr: this.state.conquered
          ? 'مملكتك الخاصة · إدارة الجيش والظلال والاقتصاد'
          : 'تحدَّ الملك (50,000,000 HP) وجيشه لاحتلال المدينة',
      };
    }
    return null;
  }

  public getInsidePrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    if (!this.inCity) return null;
    const local = worldToLocalCc(playerPos.x, playerPos.z);

    // South Gate Exit Portal (lx=0, lz=68)
    if (Math.hypot(local.x - 0, local.z - 68) <= 4.6) {
      return {
        id: 'city-conquest-exit',
        kind: 'city_conquest_exit',
        labelAr: 'اضغط F · العودة إلى RAW CITY',
        sublabelAr: 'خروج عبر البوابة الملكية إلى المدينة الخام',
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
        labelAr: 'اضغط F · خزينة القصر والاقتصاد',
        sublabelAr: 'تحصيل الضرائب والموارد وتطوير القصر الملكي',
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
    for (const r of PALACE_ROOMS) {
      if (local.x >= r.minX && local.x <= r.maxX && local.z >= r.minZ && local.z <= r.maxZ) {
        return r.nameAr;
      }
    }
    if (local.z <= -22 && Math.abs(local.x) <= 28) return 'ساحة القصر الملكي';
    if (Math.hypot(local.x, local.z - 10) <= 18) return 'ساحة النصر والنافورة الملكية';
    if (local.z >= 52) return 'البوابة الجنوبية وسور المدينة';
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
  ): CityConquestHudSnapshot {
    const tier = PALACE_UPGRADE_TIERS[this.state.palaceLevel];
    const taxMult = TAX_RATE_CONFIG[this.state.taxRate].multiplier;
    const localPlayer = this.inCity ? worldToLocalCc(playerPos.x, playerPos.z) : { x: 0, z: 60 };

    const markers: CityConquestMapMarker[] = [
      {
        id: 'player',
        labelAr: 'أنت (الملك)',
        kind: 'player',
        roleOrRank: 'PLAYER',
        station: 'follow_player',
        x: localPlayer.x,
        z: localPlayer.z,
      },
    ];

    if (!this.actors.king.defeated) {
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

    for (const s of this.actors.soldiers) {
      if (s.state.hp <= 0) continue;
      const ls = worldToLocalCc(s.position.x, s.position.z);
      markers.push({
        id: s.state.id,
        labelAr: s.state.nameAr,
        kind: 'army',
        roleOrRank: s.state.role,
        station: s.state.station,
        x: ls.x,
        z: ls.z,
        hp: s.state.hp,
        maxHp: s.state.maxHp,
      });
    }

    let bossShadowsCount = 0;
    for (const sh of this.actors.stationedShadows) {
      const lsh = worldToLocalCc(sh.position.x, sh.position.z);
      if (sh.shadow.isBossShadow) bossShadowsCount++;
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

    // Also reflect shadow assignments when outside city
    if (this.actors.stationedShadows.length === 0 && this.state.shadowAssignments.length > 0) {
      bossShadowsCount = this.state.shadowAssignments.filter((sa) =>
        ownedShadows.find((o) => o.id === sa.shadowId)?.isBossShadow,
      ).length;
    }

    const armyAlive = this.actors.soldiers.filter((s) => s.state.hp > 0).length;

    return {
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
      goldPerMin: Math.round(tier.goldPerMinBase * taxMult),
      woodPerMin: tier.woodPerMin,
      stonePerMin: tier.stonePerMin,
      population: tier.population,
      armyAlive,
      armyTotal: this.actors.soldiers.length,
      armyFormation: this.state.armyFormation,
      armyOrder: this.state.armyOrder,
      customTarget: this.state.customTarget,
      assignedShadowsCount: this.state.shadowAssignments.length,
      bossShadowsAssignedCount: bossShadowsCount,
      armyUnits: this.actors.soldiers.map((s) => ({ ...s.state })),
      shadowAssignments: this.state.shadowAssignments.map((sa) => ({ ...sa })),
      mapMarkers: markers,
      currentRoomAr: this.getCurrentRoomNameAr(playerPos),
    };
  }

  public getPortalWorldPos(): { x: number; y: number; z: number } {
    return {
      x: ccWorldX(0),
      y: CITY_CONQUEST_CENTER.y,
      z: ccWorldZ(68),
    };
  }

  public dispose(): void {
    this.builder.dispose();
    this.actors.dispose();
  }
}
