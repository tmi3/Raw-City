import {
  RawCityCitizenState,
  RawCityCitizenStatus,
  RawCityHouseState,
  RawCityLedgerCategory,
  RawCityLifeHudSnapshot,
  RawCityLifeSaveState,
  RawCityProfessionId,
} from '../types/game';
import {
  createDefaultRawCityLifeState,
  formatCityClockLabel,
  getDailyPhaseFromHour,
  getDailyPhaseLabelAr,
  makeExtraHouseSpec,
  normalizeRawCityLifeState,
  RAW_CITY_BASE_BUILD_HOUSE_COST,
  RAW_CITY_MAX_EXTRA_HOUSES,
  RAW_CITY_MAX_POPULATION_CAP,
  RAW_CITY_PLAY_ZONES,
  RAW_CITY_SOCIAL_SPOTS,
  RAW_CITY_WORKPLACES,
} from './rawCityLifeData';

export interface RawCityCitizenDirective {
  id: string;
  nameAr: string;
  roleAr: string;
  districtAr: string;
  familyId: string;
  houseId: string;
  houseNameAr: string;
  isChild: boolean;
  status: RawCityCitizenStatus;
  hiddenIndoors: boolean;
  isEmergency: boolean;
  homeDoorX: number;
  homeDoorZ: number;
  targetX: number;
  targetZ: number;
  speed: number;
  appearance: RawCityCitizenState['appearance'];
  ambientLineAr: string | null;
}

export interface RawCitySimulationContext {
  isEmergency: boolean;
  emergencyReasonAr: string | null;
  paused: boolean;
  citizenPositions?: ReadonlyMap<string, { x: number; z: number }>;
}

const NEW_RESIDENT_MALE_NAMES = [
  'زياد الشامي',
  'باسل الحوراني',
  'كامل الدمشقي',
  'وائل الجلاء',
  'منذر العاصي',
  'نزار القصار',
];

const NEW_RESIDENT_FEMALE_NAMES = [
  'نور الهدى',
  'ريم الحلبية',
  'لينا السعدي',
  'ديمة النوري',
  'تالا الحموية',
  'سميرة المهايني',
];

const NEW_CHILD_NAMES = [
  { nameAr: 'جود', isFemale: true },
  { nameAr: 'آدم', isFemale: false },
  { nameAr: 'تيم', isFemale: false },
  { nameAr: 'يارا', isFemale: true },
  { nameAr: 'غيث', isFemale: false },
  { nameAr: 'لين', isFemale: true },
];

const ADULT_PROFESSIONS: RawCityProfessionId[] = [
  'craftsman',
  'florist',
  'textile_merchant',
  'fashion_designer',
  'scholar',
  'baker',
  'engineer',
  'painter',
  'journalist',
  'tour_guide',
  'apothecary',
  'librarian',
  'artisan',
];

export class RawCityLifeSystem {
  private state: RawCityLifeSaveState;
  private emergency = false;
  private emergencyReasonAr: string | null = null;
  private wageAccumSec = 0;
  private shopAccumSec = 0;
  private taxAccumSec = 0;
  private serviceAccumSec = 0;
  private scheduleRollAccumSec = 0;
  private citizenShopPick = new Map<string, string>();
  private citizenSocialPick = new Map<string, number>();
  private fleeStartTimer = new Map<string, number>();
  private recoveryDelay = new Map<string, number>();
  private seqCounter = 0;
  private hudDirty = true;

  // Real-time clock rate: 24 game hours in 360 real seconds (15 sec = 1 game hour)
  private readonly HOURS_PER_REAL_SECOND = 1 / 15;

  constructor(initial?: Partial<RawCityLifeSaveState> | null) {
    this.state = initial
      ? normalizeRawCityLifeState(initial)
      : createDefaultRawCityLifeState();
    this.seqCounter = this.state.ledgerSeq || 1;
    this.recomputeAggregateMetrics();
  }

  public loadState(raw?: Partial<RawCityLifeSaveState> | null): void {
    this.state = raw ? normalizeRawCityLifeState(raw) : createDefaultRawCityLifeState();
    this.seqCounter = Math.max(this.state.ledgerSeq, this.state.ledger.reduce((m, e) => Math.max(m, e.seq), 1));
    this.citizenShopPick.clear();
    this.citizenSocialPick.clear();
    this.fleeStartTimer.clear();
    this.recoveryDelay.clear();
    this.recomputeAggregateMetrics();
    this.hudDirty = true;
  }

  public exportState(): RawCityLifeSaveState {
    this.recomputeAggregateMetrics();
    return normalizeRawCityLifeState({
      ...this.state,
      ledgerSeq: this.seqCounter,
      houses: this.state.houses.map((h) => ({ ...h, residentIds: [...h.residentIds] })),
      families: this.state.families.map((f) => ({
        ...f,
        headIds: [...f.headIds],
        memberIds: [...f.memberIds],
        childIds: [...f.childIds],
      })),
      citizens: this.state.citizens.map((c) => ({
        ...c,
        appearance: { ...c.appearance },
      })),
      shops: this.state.shops.map((s) => ({ ...s })),
      ledger: this.state.ledger.map((l) => ({ ...l })),
    });
  }

  public consumeHudDirty(): boolean {
    const dirty = this.hudDirty;
    this.hudDirty = false;
    return dirty;
  }

  public getCitizens(): readonly RawCityCitizenState[] {
    return this.state.citizens;
  }

  public getCitizenById(id: string): RawCityCitizenState | undefined {
    return this.state.citizens.find((c) => c.id === id);
  }

  public getFamilyForCitizen(citizenId: string): { surnameAr: string; membersCount: number; houseNameAr: string } | null {
    const c = this.state.citizens.find((x) => x.id === citizenId);
    if (!c) return null;
    const fam = this.state.families.find((f) => f.id === c.familyId);
    const house = this.state.houses.find((h) => h.id === c.houseId);
    if (!fam || !house) return null;
    return {
      surnameAr: fam.surnameAr,
      membersCount: fam.memberIds.length,
      houseNameAr: house.nameAr,
    };
  }

  public getNextBuildHouseCost(): number {
    return RAW_CITY_BASE_BUILD_HOUSE_COST + this.state.extraBuiltHouses * 1200;
  }

  public canBuildExtraHouse(): boolean {
    return this.state.extraBuiltHouses < RAW_CITY_MAX_EXTRA_HOUSES;
  }

  public setTaxRatePct(ratePct: number, nowMs = Date.now()): number {
    const clamped = Math.max(0, Math.min(300, Math.round(Number.isFinite(ratePct) ? ratePct : 15)));
    if (clamped !== this.state.taxRatePct) {
      this.state.taxRatePct = clamped;
      this.appendLedgerEntry(
        'tax',
        `تعديل نسبة الضرائب يدوياً إلى ${clamped}%`,
        0,
        'مكتب الضرائب والاقتصاد',
        nowMs,
      );
      this.hudDirty = true;
    }
    return this.state.taxRatePct;
  }

  public withdrawTreasuryToPlayer(
    amountOrAll: number | 'all',
    nowMs = Date.now(),
  ): { withdrawn: number } {
    const avail = Math.floor(Math.max(0, this.state.treasuryAvailable));
    if (avail <= 0) return { withdrawn: 0 };
    const req = amountOrAll === 'all' ? avail : Math.floor(Math.max(0, amountOrAll));
    const withdrawn = Math.min(avail, req);
    if (withdrawn <= 0) return { withdrawn: 0 };

    this.state.treasuryAvailable = Math.max(0, this.state.treasuryAvailable - withdrawn);
    this.state.treasuryCollectedByPlayer += withdrawn;
    this.appendLedgerEntry(
      'treasury_collect',
      `سحب أموال من خزينة المدينة إلى الرصيد الشخصي (${withdrawn.toLocaleString()} عملة)`,
      withdrawn,
      'مكتب الضرائب والاقتصاد',
      nowMs,
    );
    this.recomputeAggregateMetrics();
    this.hudDirty = true;
    return { withdrawn };
  }

  public collectTreasury(nowMs = Date.now()): { collected: number } {
    const res = this.withdrawTreasuryToPlayer('all', nowMs);
    return { collected: res.withdrawn };
  }

  public recordFinancialOperation(
    category: RawCityLedgerCategory,
    titleAr: string,
    amount: number,
    isExpense: boolean,
    sourceAr: string,
    nowMs = Date.now(),
  ): void {
    const safeAmt = Math.max(0, Math.round(amount));
    if (isExpense) {
      this.state.totalExpenses += safeAmt;
      this.state.todayExpenses += safeAmt;
    } else {
      this.state.treasuryAvailable += safeAmt;
      this.state.todayIncome += safeAmt;
      if (category === 'service_fee') this.state.totalServiceFees += safeAmt;
      else if (category === 'resource_prod') this.state.totalResourceIncome += safeAmt;
      else if (category === 'tax') this.state.totalTaxesCollected += safeAmt;
      else if (category === 'shop_profit') this.state.totalShopProfits += safeAmt;
    }
    this.appendLedgerEntry(category, titleAr, safeAmt, sourceAr, nowMs);
    this.recomputeAggregateMetrics();
    this.hudDirty = true;
  }

  public buildExtraHouse(
    playerCoins: number,
    infiniteCoins: boolean,
    nowMs = Date.now(),
  ): { ok: boolean; cost: number; houseNameAr?: string; reasonAr?: string } {
    if (!this.canBuildExtraHouse()) {
      return {
        ok: false,
        cost: 0,
        reasonAr: 'تم بناء جميع المجمعات السكنية الإضافية في RAW CITY بالفعل',
      };
    }
    const cost = this.getNextBuildHouseCost();
    if (!infiniteCoins && playerCoins < cost) {
      return {
        ok: false,
        cost,
        reasonAr: `تحتاج ${cost.toLocaleString('en-US')} د.س لبناء مجمع سكني جديد`,
      };
    }

    const nextIdx = this.state.extraBuiltHouses + 1;
    const spec = makeExtraHouseSpec(nextIdx);
    if (!this.state.houses.some((h) => h.id === spec.id)) {
      this.state.houses.push(spec);
    }
    this.state.extraBuiltHouses = this.state.houses.filter((h) => h.builtByPlayer).length;
    this.state.totalExpenses += cost;
    this.state.todayExpenses += cost;
    this.appendLedgerEntry(
      'investment',
      `إنشاء وحدة سكنية: ${spec.nameAr}`,
      cost,
      'تطوير الأحياء السكنية',
      nowMs,
    );
    this.recomputeAggregateMetrics();
    this.hudDirty = true;
    return { ok: true, cost, houseNameAr: spec.nameAr };
  }

  public update(delta: number, nowMs: number, ctx: RawCitySimulationContext): RawCityCitizenDirective[] {
    if (!ctx.paused && delta > 0) {
      const clampedDelta = Math.min(2.5, delta);
      const prevPhase = this.state.dailyPhase;
      const prevEmergency = this.emergency;

      this.emergency = ctx.isEmergency;
      this.emergencyReasonAr = ctx.isEmergency
        ? (ctx.emergencyReasonAr || 'خطر أمني داخل حدود RAW CITY')
        : null;

      if (prevEmergency !== this.emergency) {
        this.hudDirty = true;
        if (this.emergency) {
          this.fleeStartTimer.clear();
          this.recoveryDelay.clear();
          for (const c of this.state.citizens) {
            if (c.status !== 'sleeping' && c.status !== 'sheltered') {
              c.status = 'fleeing';
            }
          }
        } else {
          // Stagger recovery cleanly so citizens gradually leave shelter after danger passes
          this.state.citizens.forEach((c, idx) => {
            if (c.status === 'sheltered' || c.status === 'fleeing') {
              this.recoveryDelay.set(c.id, 1.2 + (idx % 6) * 1.1);
            }
          });
        }
      }

      // Advance city autonomous clock even when player is far away
      const nextHour = this.state.cityClockHour + clampedDelta * this.HOURS_PER_REAL_SECOND;
      if (nextHour >= 24) {
        this.state.cityClockHour = nextHour % 24;
        this.state.cityDay += 1;
        this.state.lastDayIncome = Math.round(this.state.todayIncome);
        this.state.lastDayExpenses = Math.round(this.state.todayExpenses);
        this.state.todayIncome = 0;
        this.state.todayExpenses = 0;
        this.hudDirty = true;
      } else {
        this.state.cityClockHour = nextHour;
      }
      this.state.dailyPhase = getDailyPhaseFromHour(this.state.cityClockHour);
      if (this.state.dailyPhase !== prevPhase) {
        this.hudDirty = true;
      }

      // Periodic activity rotation
      this.scheduleRollAccumSec += clampedDelta;
      const shouldRollSchedule = this.scheduleRollAccumSec >= 7.5;
      if (shouldRollSchedule) {
        this.scheduleRollAccumSec = 0;
      }

      this.stepCitizensScheduleAndTargets(clampedDelta, shouldRollSchedule, ctx.citizenPositions);

      // Economic cycles run continuously (pause shop profits/wages growth only slightly slowed in emergencies)
      this.wageAccumSec += clampedDelta;
      if (this.wageAccumSec >= 14) {
        this.wageAccumSec -= 14;
        this.runWageCycle(nowMs);
      }

      this.shopAccumSec += clampedDelta;
      if (this.shopAccumSec >= 11) {
        this.shopAccumSec -= 11;
        this.runShoppingAndShopProfitCycle(nowMs);
      }

      this.taxAccumSec += clampedDelta;
      if (this.taxAccumSec >= 24) {
        this.taxAccumSec -= 24;
        this.runTaxCollectionCycle(nowMs);
      }

      this.serviceAccumSec += clampedDelta;
      if (this.serviceAccumSec >= 19) {
        this.serviceAccumSec -= 19;
        this.runResourceAndServiceCycle(nowMs);
      }

      if (nowMs >= this.state.nextGrowthCheckAtMs) {
        this.state.nextGrowthCheckAtMs = nowMs + 55_000;
        if (!this.emergency) {
          this.tryOrganicPopulationGrowth(nowMs);
        }
      }

      this.recomputeAggregateMetrics();
    } else {
      this.emergency = ctx.isEmergency;
      this.emergencyReasonAr = ctx.isEmergency ? ctx.emergencyReasonAr : null;
    }

    return this.buildDirectives();
  }

  public getHudSnapshot(): RawCityLifeHudSnapshot {
    this.recomputeAggregateMetrics();
    let adultsCount = 0;
    let childrenCount = 0;
    let workingCount = 0;
    let shoppingCount = 0;
    let playingCount = 0;
    let sleepingCount = 0;
    let fleeingOrShelteredCount = 0;

    for (const c of this.state.citizens) {
      if (c.isChild) childrenCount++;
      else adultsCount++;
      if (c.status === 'working' || c.status === 'commuting') workingCount++;
      else if (c.status === 'shopping') shoppingCount++;
      else if (c.status === 'playing') playingCount++;
      else if (c.status === 'sleeping') sleepingCount++;
      else if (c.status === 'fleeing' || c.status === 'sheltered') fleeingOrShelteredCount++;
    }

    const occupiedHouses = this.state.houses.filter((h) => h.occupied).length;
    const totalHouses = this.state.houses.length;

    return {
      cityDay: this.state.cityDay,
      cityClockHour: this.state.cityClockHour,
      clockLabel: formatCityClockLabel(this.state.cityClockHour),
      dailyPhase: this.state.dailyPhase,
      dailyPhaseAr: getDailyPhaseLabelAr(this.state.dailyPhase),
      isEmergency: this.emergency,
      emergencyReasonAr: this.emergencyReasonAr,
      populationCount: this.state.citizens.length,
      adultsCount,
      childrenCount,
      familiesCount: this.state.families.filter((f) => f.memberIds.length > 0).length,
      workingCount,
      shoppingCount,
      playingCount,
      sleepingCount,
      fleeingOrShelteredCount,
      totalHouses,
      occupiedHouses,
      vacantHouses: Math.max(0, totalHouses - occupiedHouses),
      citizensTotalMoneyCollected: Math.round(this.state.citizensTotalMoneyCollected),
      totalTaxesCollected: Math.round(this.state.totalTaxesCollected),
      totalShopProfits: Math.round(this.state.totalShopProfits),
      totalShopRevenue: Math.round(this.state.totalShopRevenue),
      totalCityIncome: Math.round(this.state.totalCityIncome),
      treasuryAvailable: Math.round(this.state.treasuryAvailable),
      treasuryCollectedByPlayer: Math.round(this.state.treasuryCollectedByPlayer),
      taxRatePct: this.state.taxRatePct,
      totalServiceFees: Math.round(this.state.totalServiceFees),
      totalResourceIncome: Math.round(this.state.totalResourceIncome),
      totalExpenses: Math.round(this.state.totalExpenses),
      todayIncome: Math.round(this.state.todayIncome),
      todayExpenses: Math.round(this.state.todayExpenses),
      lastDayIncome: Math.round(this.state.lastDayIncome),
      lastDayExpenses: Math.round(this.state.lastDayExpenses),
      netProfit: Math.round(this.state.netProfit),
      commercialResources: Math.round(this.state.commercialResources),
      populationGrowthPct: this.state.populationGrowthPct,
      incomeGrowthPct: this.state.incomeGrowthPct,
      lastCycleIncome: Math.round(this.state.lastCycleIncome),
      nextBuildHouseCost: this.getNextBuildHouseCost(),
      canBuildExtraHouse: this.canBuildExtraHouse(),
      houses: this.state.houses.map((h) => ({ ...h, residentIds: [...h.residentIds] })),
      families: this.state.families
        .filter((f) => f.memberIds.length > 0)
        .map((f) => ({
          ...f,
          headIds: [...f.headIds],
          memberIds: [...f.memberIds],
          childIds: [...f.childIds],
        })),
      citizens: this.state.citizens.map((c) => ({ ...c, appearance: { ...c.appearance } })),
      shops: this.state.shops.map((s) => ({ ...s })),
      ledger: this.state.ledger.slice(0, 60),
    };
  }

  private stepCitizensScheduleAndTargets(
    delta: number,
    shouldRollSchedule: boolean,
    citizenPositions?: ReadonlyMap<string, { x: number; z: number }>,
  ): void {
    const houseById = new Map<string, RawCityHouseState>(this.state.houses.map((h) => [h.id, h]));
    const hour = this.state.cityClockHour;
    const isNightSleepTime = hour >= 21.35 || hour < 6.0;
    const isEveningReturnHome = hour >= 20.1 && hour < 21.35;

    for (let idx = 0; idx < this.state.citizens.length; idx++) {
      const c = this.state.citizens[idx];
      const home = houseById.get(c.houseId) ?? this.state.houses[0];
      const pos = citizenPositions?.get(c.id);
      const distHome = pos ? Math.hypot(pos.x - home.doorX, pos.z - home.doorZ) : 0;

      // 1. Emergency behavior: flee home & stay sheltered
      if (this.emergency) {
        c.targetX = home.doorX;
        c.targetZ = home.doorZ;
        if (c.status !== 'sleeping' && c.status !== 'sheltered') {
          c.status = 'fleeing';
          const elapsedFlee = (this.fleeStartTimer.get(c.id) ?? 0) + delta;
          this.fleeStartTimer.set(c.id, elapsedFlee);
          if ((pos && distHome <= 2.35) || elapsedFlee >= 18) {
            c.status = 'sheltered';
            this.hudDirty = true;
          }
        }
        continue;
      }

      // 2. Post-emergency gradual recovery
      const recLeft = this.recoveryDelay.get(c.id) ?? 0;
      if (recLeft > 0) {
        const nextRec = recLeft - delta;
        if (nextRec > 0) {
          this.recoveryDelay.set(c.id, nextRec);
          c.targetX = home.doorX;
          c.targetZ = home.doorZ;
          continue;
        }
        this.recoveryDelay.delete(c.id);
        c.status = 'awake_home';
        this.hudDirty = true;
      }

      // 3. Nighttime sleep inside family home
      if (isNightSleepTime) {
        c.targetX = home.doorX;
        c.targetZ = home.doorZ;
        if (c.status !== 'sleeping') {
          c.status = 'returning_home';
          if ((pos && distHome <= 2.35) || hour >= 22.0 || hour < 5.7) {
            c.status = 'sleeping';
            this.hudDirty = true;
          }
        }
        continue;
      }

      // Transition from night sleep at 06:00
      if (c.status === 'sleeping' || c.status === 'sheltered') {
        c.status = 'awake_home';
        this.hudDirty = true;
      }

      // Children go home slightly earlier in the evening (19:45+)
      if ((c.isChild && hour >= 19.75) || (!c.isChild && isEveningReturnHome)) {
        c.status = 'returning_home';
        c.targetX = home.doorX;
        c.targetZ = home.doorZ;
        continue;
      }

      // Daytime & Early Evening autonomous decisions
      if (c.isChild) {
        if (shouldRollSchedule || c.status === 'awake_home' || c.status === 'returning_home') {
          const playIdx = (idx + Math.floor(hour * 0.5)) % RAW_CITY_PLAY_ZONES.length;
          const pz = RAW_CITY_PLAY_ZONES[playIdx];
          c.status = 'playing';
          c.targetX = pz.x + ((idx % 3) - 1) * 1.4;
          c.targetZ = pz.z + ((idx % 2) * 1.3 - 0.6);
        }
        continue;
      }

      // Adult routine
      if (shouldRollSchedule || c.status === 'awake_home' || c.status === 'returning_home') {
        const seed = (idx * 7 + Math.floor(hour * 2) + this.state.cityDay * 3) % 10;
        const work = RAW_CITY_WORKPLACES[c.profession];
        if (hour >= 12 && hour < 20.1 && seed <= 2 && c.walletCoins >= 20 && this.state.shops.length > 0) {
          const shop = this.state.shops[(idx + Math.floor(hour)) % this.state.shops.length];
          c.status = 'shopping';
          c.activeShopId = shop.id;
          this.citizenShopPick.set(c.id, shop.id);
          c.targetX = shop.x + ((idx % 3) - 1) * 0.9;
          c.targetZ = shop.z + 1.1;
        } else if (hour >= 17.5 && hour < 20.1 && seed >= 7) {
          const socIdx = (idx + Math.floor(hour)) % RAW_CITY_SOCIAL_SPOTS.length;
          this.citizenSocialPick.set(c.id, socIdx);
          const sp = RAW_CITY_SOCIAL_SPOTS[socIdx];
          c.status = 'socializing';
          c.activeShopId = null;
          c.targetX = sp.x + ((idx % 3) - 1) * 1.1;
          c.targetZ = sp.z + ((idx % 2) - 0.5) * 1.1;
        } else {
          c.status = hour < 7.2 && c.status === 'awake_home' ? 'commuting' : 'working';
          c.activeShopId = null;
          c.targetX = work.x + ((idx % 3) - 1) * 1.25;
          c.targetZ = work.z + (((idx + 1) % 3) - 1) * 1.25;
        }
      }
    }
  }

  private runWageCycle(nowMs: number): void {
    const phase = this.state.dailyPhase;
    if (phase === 'night') return;

    let totalWages = 0;
    const emergencyPenalty = this.emergency ? 0.25 : 1.0;

    for (const c of this.state.citizens) {
      if (c.isChild || c.status === 'sleeping' || c.status === 'sheltered' || c.status === 'fleeing') {
        continue;
      }
      const work = RAW_CITY_WORKPLACES[c.profession];
      const wage = Math.max(4, Math.round(work.wagePerCycle * emergencyPenalty));
      c.walletCoins += wage;
      c.lifetimeEarned += wage;
      totalWages += wage;

      const fam = this.state.families.find((f) => f.id === c.familyId);
      if (fam) {
        fam.sharedSavings += Math.round(wage * 0.25);
      }
    }

    if (totalWages > 0) {
      this.appendLedgerEntry(
        'wage',
        'دورة أجور وعوائد أعمال السكان',
        totalWages,
        'سوق العمل في RAW CITY',
        nowMs,
      );
      this.hudDirty = true;
    }
  }

  private runShoppingAndShopProfitCycle(nowMs: number): void {
    if (this.emergency || this.state.dailyPhase === 'night' || this.state.shops.length === 0) {
      return;
    }

    // Active shoppers first, or pick up to 2 adults with sufficient wallet coins
    const candidates = this.state.citizens.filter(
      (c) => !c.isChild && c.walletCoins >= 20 && c.status !== 'sleeping' && c.status !== 'sheltered',
    );
    if (candidates.length === 0) return;

    const shoppers = candidates.filter((c) => c.status === 'shopping');
    const selectedBuyers =
      shoppers.length > 0
        ? shoppers.slice(0, 2)
        : [candidates[(this.seqCounter + this.state.cityDay) % candidates.length]];

    let batchProfit = 0;
    let batchTax = 0;
    let lastShopName = '';
    let lastBuyerName = '';

    for (const buyer of selectedBuyers) {
      const shop =
        this.state.shops.find((s) => s.id === (buyer.activeShopId || this.citizenShopPick.get(buyer.id))) ??
        this.state.shops[this.seqCounter % this.state.shops.length];
      const spend = Math.min(buyer.walletCoins - 8, 18 + (this.seqCounter % 5) * 6);
      if (spend <= 0) continue;

      const shopProfit = Math.max(4, Math.round(spend * 0.52));
      const taxScale = Math.max(0, this.state.taxRatePct / 15);
      const salesTax = Math.max(0, Math.round(spend * 0.16 * taxScale));
      const producedRes = 1 + (this.state.families.length >= 9 ? 1 : 0);

      buyer.walletCoins -= spend;
      buyer.spentAtShops += spend;

      shop.totalRevenue += spend;
      shop.totalProfit += shopProfit;
      shop.taxPaidTotal += salesTax;
      shop.resourceUnits += producedRes;
      shop.transactionsCount += 1;
      shop.lastBuyerNameAr = buyer.nameAr;

      this.state.totalShopRevenue += spend;
      this.state.totalShopProfits += shopProfit;
      this.state.totalTaxesCollected += salesTax;
      this.state.todayIncome += shopProfit + salesTax;
      this.state.treasuryAvailable += shopProfit + salesTax;
      this.state.commercialResources += producedRes;

      batchProfit += shopProfit;
      batchTax += salesTax;
      lastShopName = shop.nameAr;
      lastBuyerName = buyer.nameAr;
    }

    // Steady background wholesale commerce scaled by population & active businesses
    const popFactor = Math.max(1, this.state.citizens.length / 24);
    const passiveCommercialProfit = Math.round(12 * popFactor);
    const mainShop = this.state.shops[this.seqCounter % this.state.shops.length];
    mainShop.totalRevenue += Math.round(passiveCommercialProfit * 1.8);
    mainShop.totalProfit += passiveCommercialProfit;
    mainShop.resourceUnits += 1;
    this.state.totalShopRevenue += Math.round(passiveCommercialProfit * 1.8);
    this.state.totalShopProfits += passiveCommercialProfit;
    this.state.todayIncome += passiveCommercialProfit;
    this.state.treasuryAvailable += passiveCommercialProfit;
    this.state.commercialResources += 1;
    this.state.lastCycleIncome = batchProfit + batchTax + passiveCommercialProfit;

    if (batchProfit > 0) {
      this.appendLedgerEntry(
        'shop_profit',
        `أرباح ومبيعات ${lastShopName} (${lastBuyerName})`,
        batchProfit + passiveCommercialProfit,
        lastShopName || 'أسواق RAW CITY',
        nowMs,
      );
    } else {
      this.appendLedgerEntry(
        'shop_profit',
        `عوائد تجارية مستمرة — ${mainShop.nameAr}`,
        passiveCommercialProfit,
        mainShop.nameAr,
        nowMs,
      );
    }
    this.hudDirty = true;
  }

  private runTaxCollectionCycle(nowMs: number): void {
    const ratePct = Math.max(0, Math.min(300, this.state.taxRatePct));
    const rateMult = ratePct / 15;
    let citizenTaxes = 0;
    let propertyTaxes = 0;

    if (ratePct > 0) {
      for (const c of this.state.citizens) {
        if (c.isChild || c.walletCoins < 18) continue;
        const maxTake = Math.floor(c.walletCoins * Math.min(0.45, 0.08 * Math.max(0.5, rateMult)));
        const rawTax = Math.max(2, Math.round(c.walletCoins * 0.06 * rateMult));
        const tax = Math.min(maxTake, rawTax);
        if (tax <= 0) continue;
        c.walletCoins -= tax;
        c.taxesPaid += tax;
        citizenTaxes += tax;

        const fam = this.state.families.find((f) => f.id === c.familyId);
        if (fam) fam.taxesPaidTotal += tax;
      }

      for (const h of this.state.houses) {
        if (!h.occupied) continue;
        propertyTaxes += Math.max(2, Math.round(h.monthlyRentCoins * 0.14 * rateMult));
      }
    }

    const totalTax = citizenTaxes + propertyTaxes;
    if (totalTax > 0) {
      this.state.totalTaxesCollected += totalTax;
      this.state.todayIncome += totalTax;
      this.state.treasuryAvailable += totalTax;
      this.state.lastTaxCollectionDay = this.state.cityDay;
      this.state.lastCycleIncome = Math.max(this.state.lastCycleIncome, totalTax);

      this.appendLedgerEntry(
        'tax',
        `جباية ضرائب (${ratePct}%) — اليوم ${this.state.cityDay}`,
        totalTax,
        'مكتب الضرائب والاقتصاد',
        nowMs,
      );
      this.hudDirty = true;
    }
  }

  private runResourceAndServiceCycle(nowMs: number): void {
    const occupiedCount = this.state.houses.filter((h) => h.occupied).length;
    const popCount = this.state.citizens.length;
    const resourceGain = this.emergency ? 0 : Math.round(14 + this.state.shops.length * 6 + popCount * 0.6);
    const serviceFees = Math.round(10 + occupiedCount * 4 + popCount * 0.45);
    const cityUpkeepExpense = Math.round(8 + this.state.houses.length * 1.6 + this.state.shops.length * 2.2);

    if (resourceGain > 0) {
      this.state.totalResourceIncome += resourceGain;
      this.state.todayIncome += resourceGain;
      this.state.treasuryAvailable += resourceGain;
      this.state.commercialResources += 2;
      this.appendLedgerEntry(
        'resource_prod',
        'عوائد إنتاج الموارد والتجارة',
        resourceGain,
        'منشآت الإنتاج والأسواق',
        nowMs,
      );
    }

    if (serviceFees > 0) {
      this.state.totalServiceFees += serviceFees;
      this.state.todayIncome += serviceFees;
      this.state.treasuryAvailable += serviceFees;
      this.appendLedgerEntry(
        'service_fee',
        'رسوم الخدمات البلدية والمرافق',
        serviceFees,
        'بلدية RAW CITY',
        nowMs,
      );
    }

    if (cityUpkeepExpense > 0) {
      this.state.totalExpenses += cityUpkeepExpense;
      this.state.todayExpenses += cityUpkeepExpense;
      this.appendLedgerEntry(
        'expense',
        'مصاريف تشغيل المرافق والخدمات',
        cityUpkeepExpense,
        'صيانة وتشغيل المدينة',
        nowMs,
      );
    }

    this.hudDirty = true;
  }

  private tryOrganicPopulationGrowth(nowMs: number): void {
    if (this.state.citizens.length >= RAW_CITY_MAX_POPULATION_CAP) return;

    const existingIds = new Set(this.state.citizens.map((c) => c.id));
    // Prefer moving a new couple (+ optional child) into a vacant house first
    const vacantHouse = this.state.houses.find((h) => !h.occupied && h.capacity >= 2);
    if (vacantHouse) {
      const famIdx = this.state.families.length + 1;
      const famId = `family-grow-${famIdx}`;
      if (!this.state.families.some((f) => f.id === famId)) {
        const maleName = NEW_RESIDENT_MALE_NAMES[(famIdx - 1) % NEW_RESIDENT_MALE_NAMES.length];
        const femaleName = NEW_RESIDENT_FEMALE_NAMES[(famIdx - 1) % NEW_RESIDENT_FEMALE_NAMES.length];
        const surnameToken = maleName.split(' ').pop() || 'الشامي';
        const prof1 = ADULT_PROFESSIONS[(famIdx * 3) % ADULT_PROFESSIONS.length];
        const prof2 = ADULT_PROFESSIONS[(famIdx * 5 + 2) % ADULT_PROFESSIONS.length];
        const work1 = RAW_CITY_WORKPLACES[prof1];
        const work2 = RAW_CITY_WORKPLACES[prof2];

        const husbandId = `civ-grow-m-${famIdx}`;
        const wifeId = `civ-grow-f-${famIdx}`;
        if (!existingIds.has(husbandId) && !existingIds.has(wifeId)) {
          const husband: RawCityCitizenState = {
            id: husbandId,
            nameAr: maleName,
            roleAr: work1.titleAr,
            districtAr: vacantHouse.districtAr,
            profession: prof1,
            familyId: famId,
            houseId: vacantHouse.id,
            isChild: false,
            isFemale: false,
            spouseId: wifeId,
            walletCoins: 140,
            lifetimeEarned: 140,
            taxesPaid: 0,
            spentAtShops: 0,
            status: 'working',
            activeShopId: null,
            targetX: work1.x,
            targetZ: work1.z,
            appearance: {
              skinHex: 0xc89978,
              shirtHex: 0x3b6359,
              pantsHex: 0x262624,
              headwear: 'hair',
              headwearHex: 0x241b15,
              irisHex: 0x3b2a1d,
              hasBeard: famIdx % 2 === 1,
            },
          };
          const wife: RawCityCitizenState = {
            id: wifeId,
            nameAr: femaleName,
            roleAr: work2.titleAr,
            districtAr: vacantHouse.districtAr,
            profession: prof2,
            familyId: famId,
            houseId: vacantHouse.id,
            isChild: false,
            isFemale: true,
            spouseId: husbandId,
            walletCoins: 135,
            lifetimeEarned: 135,
            taxesPaid: 0,
            spentAtShops: 0,
            status: 'working',
            activeShopId: null,
            targetX: work2.x,
            targetZ: work2.z,
            appearance: {
              skinHex: 0xd3a787,
              shirtHex: 0x7d4658,
              pantsHex: 0x242220,
              headwear: famIdx % 2 === 0 ? 'hair' : 'hijab',
              headwearHex: 0xe6d4b3,
              irisHex: 0x453020,
              isFemale: true,
            },
          };

          this.state.citizens.push(husband, wife);
          this.state.families.push({
            id: famId,
            surnameAr: `عائلة ${surnameToken}`,
            houseId: vacantHouse.id,
            headIds: [husbandId, wifeId],
            memberIds: [husbandId, wifeId],
            childIds: [],
            sharedSavings: 260,
            taxesPaidTotal: 0,
          });
          vacantHouse.occupied = true;
          vacantHouse.familyId = famId;
          vacantHouse.residentIds = [husbandId, wifeId];

          this.appendLedgerEntry(
            'growth',
            `انتقال عائلة ${surnameToken} (+2 سكان) إلى ${vacantHouse.nameAr}`,
            0,
            vacantHouse.districtAr,
            nowMs,
          );
          this.recomputeAggregateMetrics();
          this.hudDirty = true;
          return;
        }
      }
    }

    // Otherwise add a child to an existing couple with space in their house
    for (const fam of this.state.families) {
      const house = this.state.houses.find((h) => h.id === fam.houseId);
      if (!house || house.residentIds.length >= house.capacity) continue;
      if (fam.childIds.length >= 2) continue;
      const childIdx = this.state.citizens.filter((c) => c.isChild).length + 1;
      const childId = `civ-grow-c-${childIdx}`;
      if (existingIds.has(childId)) continue;
      const tmpl = NEW_CHILD_NAMES[(childIdx - 1) % NEW_CHILD_NAMES.length];
      const surname = fam.surnameAr.replace(/^عائلة\s+/, '');
      const pz = RAW_CITY_PLAY_ZONES[childIdx % RAW_CITY_PLAY_ZONES.length];

      const child: RawCityCitizenState = {
        id: childId,
        nameAr: `${tmpl.nameAr} ${surname}`,
        roleAr: tmpl.isFemale ? 'طفلة · تلعب مع أطفال الحي' : 'طفل · يلعب مع أطفال الحي',
        districtAr: house.districtAr,
        profession: 'child',
        familyId: fam.id,
        houseId: house.id,
        isChild: true,
        isFemale: tmpl.isFemale,
        spouseId: null,
        walletCoins: 10,
        lifetimeEarned: 10,
        taxesPaid: 0,
        spentAtShops: 0,
        status: 'playing',
        activeShopId: null,
        targetX: pz.x,
        targetZ: pz.z,
        appearance: {
          skinHex: 0xd2a484,
          shirtHex: tmpl.isFemale ? 0xf43f5e : 0x22c55e,
          pantsHex: 0x27272a,
          headwear: 'hair',
          headwearHex: 0x241a14,
          irisHex: 0x3a2618,
          isFemale: tmpl.isFemale,
        },
      };

      this.state.citizens.push(child);
      fam.memberIds.push(childId);
      fam.childIds.push(childId);
      house.residentIds.push(childId);
      house.occupied = true;

      this.appendLedgerEntry(
        'growth',
        `نمو سكاني: ولادة ${child.nameAr} في ${fam.surnameAr}`,
        0,
        house.districtAr,
        nowMs,
      );
      this.recomputeAggregateMetrics();
      this.hudDirty = true;
      return;
    }
  }

  private appendLedgerEntry(
    category: RawCityLedgerCategory,
    titleAr: string,
    amount: number,
    sourceAr: string,
    nowMs: number,
  ): void {
    this.seqCounter += 1;
    this.state.ledgerSeq = this.seqCounter;
    const entry = {
      id: `ledger-${this.seqCounter}-${Math.floor(nowMs % 100000)}`,
      seq: this.seqCounter,
      timestampMs: Math.floor(nowMs),
      dayNumber: this.state.cityDay,
      clockLabel: formatCityClockLabel(this.state.cityClockHour),
      category,
      titleAr,
      amount: Math.round(amount),
      sourceAr,
    };
    this.state.ledger.unshift(entry);
    if (this.state.ledger.length > 60) {
      this.state.ledger.length = 60;
    }
  }

  private recomputeAggregateMetrics(): void {
    const houseMap = new Map<string, RawCityHouseState>();
    for (const h of this.state.houses) {
      h.residentIds = [];
      h.familyId = null;
      h.occupied = false;
      houseMap.set(h.id, h);
    }

    const famMap = new Map(this.state.families.map((f) => [f.id, f]));
    for (const f of famMap.values()) {
      f.memberIds = [];
      f.childIds = [];
    }

    let totalCitizenWallet = 0;
    for (const c of this.state.citizens) {
      totalCitizenWallet += Math.max(0, c.walletCoins);
      const h = houseMap.get(c.houseId);
      if (h) {
        h.residentIds.push(c.id);
        h.occupied = true;
        if (!h.familyId) h.familyId = c.familyId;
      }
      const fam = famMap.get(c.familyId);
      if (fam) {
        fam.memberIds.push(c.id);
        if (c.isChild) fam.childIds.push(c.id);
      }
    }

    this.state.citizensTotalMoneyCollected = Math.round(totalCitizenWallet);
    this.state.totalCityIncome = Math.round(
      this.state.totalTaxesCollected +
        this.state.totalShopProfits +
        this.state.totalServiceFees +
        this.state.totalResourceIncome,
    );
    this.state.netProfit = Math.round(this.state.totalCityIncome - this.state.totalExpenses);
    this.state.commercialResources = Math.round(
      this.state.shops.reduce((sum, s) => sum + s.resourceUnits, 0),
    );
    const popBase = Math.max(1, this.state.baselinePopulation);
    this.state.populationGrowthPct = Number(
      (((this.state.citizens.length - popBase) / popBase) * 100).toFixed(1),
    );
    const shopActivityBoost = Math.min(400, (this.state.totalCityIncome / 120) * 12);
    this.state.incomeGrowthPct = Number(
      Math.max(0, this.state.populationGrowthPct * 1.4 + shopActivityBoost).toFixed(1),
    );
  }

  private buildDirectives(): RawCityCitizenDirective[] {
    const houseById = new Map<string, RawCityHouseState>(this.state.houses.map((h) => [h.id, h]));
    return this.state.citizens.map((c) => {
      const home = houseById.get(c.houseId) ?? this.state.houses[0];
      const hiddenIndoors = c.status === 'sleeping' || c.status === 'sheltered';
      const speed =
        c.status === 'fleeing'
          ? (c.isChild ? 3.5 : 3.85)
          : c.status === 'playing'
            ? 2.25
            : c.status === 'returning_home'
              ? 2.15
              : 1.65;

      let ambientLineAr: string | null = null;
      if (c.status === 'fleeing') {
        ambientLineAr = c.isChild ? 'أمي! لنعد إلى البيت بسرعة!' : 'الخطر قريب، احتموا داخل المنازل!';
      } else if (c.status === 'shopping') {
        ambientLineAr = 'أشتري مؤناً ولوازم للعائلة من السوق.';
      } else if (c.status === 'playing') {
        ambientLineAr = 'ما أجمل اللعب مع الأصدقاء في RAW CITY!';
      } else if (c.status === 'returning_home') {
        ambientLineAr = 'اقترب المساء، أعود إلى عائلتي في البيت.';
      }

      return {
        id: c.id,
        nameAr: c.nameAr,
        roleAr: c.roleAr,
        districtAr: c.districtAr,
        familyId: c.familyId,
        houseId: c.houseId,
        houseNameAr: home.nameAr,
        isChild: c.isChild,
        status: c.status,
        hiddenIndoors,
        isEmergency: this.emergency,
        homeDoorX: home.doorX,
        homeDoorZ: home.doorZ,
        targetX: c.targetX,
        targetZ: c.targetZ,
        speed,
        appearance: { ...c.appearance },
        ambientLineAr,
      };
    });
  }
}
