import {
  DailyMissionCounters,
  DailyMissionDifficulty,
  DailyMissionEntrySnapshot,
  DailyMissionMetric,
  DailyMissionsHudSnapshot,
  DailyMissionsSaveState,
} from '../types/game';

export const DAILY_MISSIONS_CYCLE_DURATION_MS = 24 * 60 * 60 * 1000;
export const DAILY_MISSIONS_COUNT = 10;

export interface DailyMissionTemplate {
  id: string;
  titleAr: string;
  descriptionAr: string;
  difficulty: DailyMissionDifficulty;
  metric: DailyMissionMetric;
  target: number;
  rewardXp: number;
  rewardCoins: number;
  rewardShadowShards: number;
}

export const DAILY_MISSION_DIFFICULTY_LABELS_AR: Record<DailyMissionDifficulty, string> = {
  easy: 'سهلة',
  medium: 'متوسطة',
  hard: 'صعبة',
};

/**
 * Canonical 14 daily mission templates (10 core + 4 bonus).
 * Shadow Shards are strictly restricted to Hard missions only.
 * No shadow missions beyond S-rank and K+-rank extraction are included.
 */
export const DAILY_MISSION_TEMPLATES: readonly DailyMissionTemplate[] = [
  // ======================== EASY POOL (5 -> pick 4) ========================
  {
    id: 'daily_kill_monsters_20',
    titleAr: 'صياد الوحوش',
    descriptionAr: 'اقتل 20 وحشاً',
    difficulty: 'easy',
    metric: 'kill_monsters',
    target: 20,
    rewardXp: 300,
    rewardCoins: 14_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_collect_resources_30',
    titleAr: 'جامع الموارد',
    descriptionAr: 'اجمع 30 مورداً',
    difficulty: 'easy',
    metric: 'collect_resources',
    target: 30,
    rewardXp: 200,
    rewardCoins: 21_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_combo_hits_50',
    titleAr: 'خبير الكومبو',
    descriptionAr: 'نفّذ 50 ضربة كومبو',
    difficulty: 'easy',
    metric: 'combo_hits',
    target: 50,
    rewardXp: 300,
    rewardCoins: 14_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_open_chests_3',
    titleAr: 'باحث الكنوز',
    descriptionAr: 'افتح 3 صناديق',
    difficulty: 'easy',
    metric: 'open_chests',
    target: 3,
    rewardXp: 200,
    rewardCoins: 14_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_play_active_60m',
    titleAr: 'العب لمدة 60 دقيقة',
    descriptionAr: 'اقضِ 60 دقيقة في اللعب الفعلي داخل العالم',
    difficulty: 'easy',
    metric: 'active_play_minutes',
    target: 60,
    rewardXp: 0,
    rewardCoins: 60_000,
    rewardShadowShards: 0,
  },

  // ======================== MEDIUM POOL (5 -> pick 4) ======================
  {
    id: 'daily_defeat_boss_1',
    titleAr: 'قاتل الزعماء',
    descriptionAr: 'اهزم زعيماً واحداً',
    difficulty: 'medium',
    metric: 'defeat_bosses',
    target: 1,
    rewardXp: 700,
    rewardCoins: 42_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_complete_gate_1',
    titleAr: 'فاتح البوابات',
    descriptionAr: 'أكمل بوابة واحدة',
    difficulty: 'medium',
    metric: 'complete_gates',
    target: 1,
    rewardXp: 800,
    rewardCoins: 42_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_upgrade_weapon_1',
    titleAr: 'مطوّر الأسلحة',
    descriptionAr: 'طوّر سلاحاً مرة واحدة',
    difficulty: 'medium',
    metric: 'upgrade_weapons',
    target: 1,
    rewardXp: 500,
    rewardCoins: 28_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_complete_defense_1',
    titleAr: 'حامي المدينة',
    descriptionAr: 'أكمل حدث دفاع واحد',
    difficulty: 'medium',
    metric: 'complete_defense',
    target: 1,
    rewardXp: 700,
    rewardCoins: 35_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_extract_shadow_s_5',
    titleAr: 'استخرج 5 ظلال برتبة S',
    descriptionAr: 'استخرج 5 ظلال برتبة S بنجاح',
    difficulty: 'medium',
    metric: 'extract_shadow_s',
    target: 5,
    rewardXp: 2_500,
    rewardCoins: 60_000,
    rewardShadowShards: 0,
  },

  // ======================== HARD POOL (4 -> pick 2) ========================
  {
    id: 'daily_defeat_boss_3',
    titleAr: 'ساحق النخبة',
    descriptionAr: 'اهزم 3 زعماء',
    difficulty: 'hard',
    metric: 'defeat_bosses',
    target: 3,
    rewardXp: 1_300,
    rewardCoins: 70_000,
    rewardShadowShards: 5,
  },
  {
    id: 'daily_complete_gate_3',
    titleAr: 'أسطورة البوابات',
    descriptionAr: 'أكمل 3 بوابات',
    difficulty: 'hard',
    metric: 'complete_gates',
    target: 3,
    rewardXp: 1_600,
    rewardCoins: 84_000,
    rewardShadowShards: 10,
  },
  {
    id: 'daily_play_active_120m',
    titleAr: 'العب لمدة 120 دقيقة',
    descriptionAr: 'اقضِ 120 دقيقة في اللعب الفعلي داخل العالم',
    difficulty: 'hard',
    metric: 'active_play_minutes',
    target: 120,
    rewardXp: 0,
    rewardCoins: 120_000,
    rewardShadowShards: 0,
  },
  {
    id: 'daily_extract_shadow_k_plus_3',
    titleAr: 'استخرج 3 ظلال برتبة K+',
    descriptionAr: 'استخرج 3 ظلال برتبة K+ بنجاح',
    difficulty: 'hard',
    metric: 'extract_shadow_k_plus',
    target: 3,
    rewardXp: 5_000,
    rewardCoins: 150_000,
    rewardShadowShards: 0,
  },
] as const;

export const DAILY_MISSION_TEMPLATE_MAP: Readonly<Record<string, DailyMissionTemplate>> =
  Object.fromEntries(DAILY_MISSION_TEMPLATES.map((t) => [t.id, t]));

const EASY_POOL = DAILY_MISSION_TEMPLATES.filter((t) => t.difficulty === 'easy');
const MEDIUM_POOL = DAILY_MISSION_TEMPLATES.filter((t) => t.difficulty === 'medium');
const HARD_POOL = DAILY_MISSION_TEMPLATES.filter((t) => t.difficulty === 'hard');

export function createEmptyDailyMissionCounters(): DailyMissionCounters {
  return {
    kill_monsters: 0,
    collect_resources: 0,
    combo_hits: 0,
    open_chests: 0,
    defeat_bosses: 0,
    complete_gates: 0,
    upgrade_weapons: 0,
    complete_defense: 0,
    extract_shadow_s: 0,
    extract_shadow_k_plus: 0,
  };
}

function createRandomPlayerSeed(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint32Array(2);
      crypto.getRandomValues(bytes);
      return `dm_${bytes[0].toString(36)}_${bytes[1].toString(36)}`;
    }
  } catch {
    // Fallback below
  }
  return `dm_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandomSubset<T>(items: readonly T[], count: number, rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr.slice(0, count);
}

/**
 * Picks 10 distinct daily missions preserving strict distribution:
 * 4 Easy + 4 Medium + 2 Hard, unique per playerSeed and cycleSeq.
 */
export function rollDailyMissionIds(
  playerSeed: string,
  cycleSeq: number,
  cycleStartEpochMs: number,
): string[] {
  const rng = createMulberry32(
    hashSeedString(`${playerSeed}:${cycleSeq}:${cycleStartEpochMs}`),
  );
  const easy = pickRandomSubset(EASY_POOL, 4, rng);
  const medium = pickRandomSubset(MEDIUM_POOL, 4, rng);
  const hard = pickRandomSubset(HARD_POOL, 2, rng);
  return [...easy, ...medium, ...hard].map((t) => t.id);
}

function isValidMissionSet(missionIds: unknown): missionIds is string[] {
  if (!Array.isArray(missionIds) || missionIds.length !== DAILY_MISSIONS_COUNT) {
    return false;
  }
  const seen = new Set<string>();
  let easyCount = 0;
  let mediumCount = 0;
  let hardCount = 0;
  for (const id of missionIds) {
    if (typeof id !== 'string' || seen.has(id)) return false;
    const tpl = DAILY_MISSION_TEMPLATE_MAP[id];
    if (!tpl) return false;
    seen.add(id);
    if (tpl.difficulty === 'easy') easyCount++;
    else if (tpl.difficulty === 'medium') mediumCount++;
    else if (tpl.difficulty === 'hard') hardCount++;
  }
  return easyCount === 4 && mediumCount === 4 && hardCount === 2;
}

function sanitizeCount(raw: unknown, maxVal = 1_000_000): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(maxVal, Math.floor(raw)));
}

export function normalizeDailyMissionsState(
  raw: unknown,
  playerSeedHint?: string,
  nowMs = Date.now(),
): DailyMissionsSaveState {
  const baseSeed =
    typeof playerSeedHint === 'string' && playerSeedHint.trim().length > 0
      ? playerSeedHint.trim().slice(0, 64)
      : createRandomPlayerSeed();

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    const startMs = Math.floor(nowMs);
    return {
      playerSeed: baseSeed,
      cycleSeq: 1,
      cycleStartEpochMs: startMs,
      expiresAtEpochMs: startMs + DAILY_MISSIONS_CYCLE_DURATION_MS,
      missionIds: rollDailyMissionIds(baseSeed, 1, startMs),
      counters: createEmptyDailyMissionCounters(),
      activePlaySeconds: 0,
      claimedIds: [],
    };
  }

  const parsed = raw as Partial<DailyMissionsSaveState>;
  const playerSeed =
    typeof parsed.playerSeed === 'string' && parsed.playerSeed.trim().length > 0
      ? parsed.playerSeed.trim().slice(0, 64)
      : baseSeed;

  const cycleSeq =
    typeof parsed.cycleSeq === 'number' && Number.isFinite(parsed.cycleSeq) && parsed.cycleSeq >= 1
      ? Math.floor(parsed.cycleSeq)
      : 1;

  const cycleStartEpochMs =
    typeof parsed.cycleStartEpochMs === 'number' &&
    Number.isFinite(parsed.cycleStartEpochMs) &&
    parsed.cycleStartEpochMs > 0
      ? Math.floor(parsed.cycleStartEpochMs)
      : Math.floor(nowMs);

  const rawExpires =
    typeof parsed.expiresAtEpochMs === 'number' &&
    Number.isFinite(parsed.expiresAtEpochMs) &&
    parsed.expiresAtEpochMs > cycleStartEpochMs
      ? Math.floor(parsed.expiresAtEpochMs)
      : cycleStartEpochMs + DAILY_MISSIONS_CYCLE_DURATION_MS;
  const expiresAtEpochMs = Math.min(
    rawExpires,
    cycleStartEpochMs + DAILY_MISSIONS_CYCLE_DURATION_MS,
  );

  // If 24-hour cycle expired, renew cleanly for the next 24 hours
  if (nowMs >= expiresAtEpochMs) {
    const nextSeq = cycleSeq + 1;
    const nextStart = Math.floor(nowMs);
    return {
      playerSeed,
      cycleSeq: nextSeq,
      cycleStartEpochMs: nextStart,
      expiresAtEpochMs: nextStart + DAILY_MISSIONS_CYCLE_DURATION_MS,
      missionIds: rollDailyMissionIds(playerSeed, nextSeq, nextStart),
      counters: createEmptyDailyMissionCounters(),
      activePlaySeconds: 0,
      claimedIds: [],
    };
  }

  const missionIds = isValidMissionSet(parsed.missionIds)
    ? [...parsed.missionIds]
    : rollDailyMissionIds(playerSeed, cycleSeq, cycleStartEpochMs);

  const validMissionIdSet = new Set(missionIds);
  const rawCounters =
    parsed.counters && typeof parsed.counters === 'object'
      ? (parsed.counters as Partial<DailyMissionCounters>)
      : {};

  const counters: DailyMissionCounters = {
    kill_monsters: sanitizeCount(rawCounters.kill_monsters),
    collect_resources: sanitizeCount(rawCounters.collect_resources),
    combo_hits: sanitizeCount(rawCounters.combo_hits),
    open_chests: sanitizeCount(rawCounters.open_chests),
    defeat_bosses: sanitizeCount(rawCounters.defeat_bosses),
    complete_gates: sanitizeCount(rawCounters.complete_gates),
    upgrade_weapons: sanitizeCount(rawCounters.upgrade_weapons),
    complete_defense: sanitizeCount(rawCounters.complete_defense),
    extract_shadow_s: sanitizeCount(rawCounters.extract_shadow_s),
    extract_shadow_k_plus: sanitizeCount(rawCounters.extract_shadow_k_plus),
  };

  const activePlaySeconds = sanitizeCount(parsed.activePlaySeconds, 86400);

  const claimedIds: string[] = [];
  if (Array.isArray(parsed.claimedIds)) {
    const seenClaimed = new Set<string>();
    for (const id of parsed.claimedIds) {
      if (typeof id === 'string' && validMissionIdSet.has(id) && !seenClaimed.has(id)) {
        seenClaimed.add(id);
        claimedIds.push(id);
      }
    }
  }

  return {
    playerSeed,
    cycleSeq,
    cycleStartEpochMs,
    expiresAtEpochMs,
    missionIds,
    counters,
    activePlaySeconds,
    claimedIds,
  };
}

export function createDefaultDailyMissionsState(
  playerSeedHint?: string,
  nowMs = Date.now(),
): DailyMissionsSaveState {
  return normalizeDailyMissionsState(null, playerSeedHint, nowMs);
}

/**
 * Renews the cycle in-place when 24 hours have elapsed. Returns true if renewed.
 */
export function ensureDailyMissionsCycleCurrent(
  state: DailyMissionsSaveState,
  nowMs = Date.now(),
): boolean {
  if (nowMs < state.expiresAtEpochMs && isValidMissionSet(state.missionIds)) {
    return false;
  }
  const nextSeq = Math.max(1, (state.cycleSeq || 1) + 1);
  const nextStart = Math.floor(nowMs);
  state.cycleSeq = nextSeq;
  state.cycleStartEpochMs = nextStart;
  state.expiresAtEpochMs = nextStart + DAILY_MISSIONS_CYCLE_DURATION_MS;
  state.missionIds = rollDailyMissionIds(state.playerSeed, nextSeq, nextStart);
  state.counters = createEmptyDailyMissionCounters();
  state.activePlaySeconds = 0;
  state.claimedIds = [];
  return true;
}

export type CounterDailyMissionMetric = Exclude<DailyMissionMetric, 'active_play_minutes'>;

export function getMissionMetricValue(
  state: DailyMissionsSaveState,
  metric: DailyMissionMetric,
): number {
  if (metric === 'active_play_minutes') {
    return Math.floor(Math.max(0, state.activePlaySeconds) / 60);
  }
  return Math.max(0, state.counters[metric] ?? 0);
}

/**
 * Records progress for an event-based mission metric.
 * Returns true if any active daily mission newly reached completion or changed state.
 */
export function recordDailyMissionMetric(
  state: DailyMissionsSaveState,
  metric: CounterDailyMissionMetric,
  amount = 1,
  nowMs = Date.now(),
): { updated: boolean; renewed: boolean; newlyCompleted: DailyMissionTemplate[] } {
  const renewed = ensureDailyMissionsCycleCurrent(state, nowMs);
  const delta = Math.max(0, Math.floor(amount));
  if (delta <= 0) return { updated: renewed, renewed, newlyCompleted: [] };

  const prevValue = state.counters[metric] ?? 0;
  const nextValue = Math.min(1_000_000, prevValue + delta);
  if (nextValue === prevValue) return { updated: renewed, renewed, newlyCompleted: [] };

  state.counters[metric] = nextValue;

  const newlyCompleted: DailyMissionTemplate[] = [];
  for (const id of state.missionIds) {
    const tpl = DAILY_MISSION_TEMPLATE_MAP[id];
    if (!tpl || tpl.metric !== metric) continue;
    if (prevValue < tpl.target && nextValue >= tpl.target && !state.claimedIds.includes(id)) {
      newlyCompleted.push(tpl);
    }
  }
  return { updated: true, renewed, newlyCompleted };
}

export function syncDailyMissionActivePlaySeconds(
  state: DailyMissionsSaveState,
  newActivePlaySeconds: number,
  nowMs = Date.now(),
): { renewed: boolean; minuteChanged: boolean; newlyCompleted: DailyMissionTemplate[] } {
  const renewed = ensureDailyMissionsCycleCurrent(state, nowMs);
  const clampedSec = Math.max(state.activePlaySeconds, Math.min(86400, Math.floor(newActivePlaySeconds)));
  const prevMin = Math.floor(state.activePlaySeconds / 60);
  const nextMin = Math.floor(clampedSec / 60);
  state.activePlaySeconds = clampedSec;

  if (nextMin <= prevMin) {
    return { renewed, minuteChanged: false, newlyCompleted: [] };
  }

  const newlyCompleted: DailyMissionTemplate[] = [];
  for (const id of state.missionIds) {
    const tpl = DAILY_MISSION_TEMPLATE_MAP[id];
    if (!tpl || tpl.metric !== 'active_play_minutes') continue;
    if (prevMin < tpl.target && nextMin >= tpl.target && !state.claimedIds.includes(id)) {
      newlyCompleted.push(tpl);
    }
  }
  return { renewed, minuteChanged: true, newlyCompleted };
}

export interface ClaimDailyMissionResult {
  ok: boolean;
  renewed: boolean;
  reasonAr?: string;
  template?: DailyMissionTemplate;
  rewardXp: number;
  rewardCoins: number;
  rewardShadowShards: number;
}

export function claimDailyMissionInState(
  state: DailyMissionsSaveState,
  missionId: string,
  nowMs = Date.now(),
): ClaimDailyMissionResult {
  if (ensureDailyMissionsCycleCurrent(state, nowMs)) {
    return {
      ok: false,
      renewed: true,
      reasonAr: 'انتهت مدة الـ 24 ساعة وتجددت المهام اليومية بمهام جديدة!',
      rewardXp: 0,
      rewardCoins: 0,
      rewardShadowShards: 0,
    };
  }

  if (!state.missionIds.includes(missionId)) {
    return {
      ok: false,
      renewed: false,
      reasonAr: 'هذه المهمة غير موجودة في دورتك اليومية الحالية',
      rewardXp: 0,
      rewardCoins: 0,
      rewardShadowShards: 0,
    };
  }

  const tpl = DAILY_MISSION_TEMPLATE_MAP[missionId];
  if (!tpl) {
    return {
      ok: false,
      renewed: false,
      reasonAr: 'مهمة غير صالحة',
      rewardXp: 0,
      rewardCoins: 0,
      rewardShadowShards: 0,
    };
  }

  if (state.claimedIds.includes(missionId)) {
    return {
      ok: false,
      renewed: false,
      reasonAr: 'تم استلام مكافأة هذه المهمة مسبقاً',
      rewardXp: 0,
      rewardCoins: 0,
      rewardShadowShards: 0,
    };
  }

  const current = getMissionMetricValue(state, tpl.metric);
  if (current < tpl.target) {
    return {
      ok: false,
      renewed: false,
      reasonAr: 'لم تكتمل متطلبات هذه المهمة بعد',
      rewardXp: 0,
      rewardCoins: 0,
      rewardShadowShards: 0,
    };
  }

  // Mark claimed strictly BEFORE caller grants rewards to prevent duplicate claim
  state.claimedIds.push(missionId);
  return {
    ok: true,
    renewed: false,
    template: tpl,
    rewardXp: tpl.rewardXp,
    rewardCoins: tpl.rewardCoins,
    // Enforce rule: Shadow Shards ONLY for Hard missions
    rewardShadowShards: tpl.difficulty === 'hard' ? tpl.rewardShadowShards : 0,
  };
}

export function buildDailyMissionsHudSnapshot(
  state: DailyMissionsSaveState,
  nowMs = Date.now(),
): DailyMissionsHudSnapshot {
  ensureDailyMissionsCycleCurrent(state, nowMs);
  const claimedSet = new Set(state.claimedIds);
  const missions: DailyMissionEntrySnapshot[] = [];
  let completedCount = 0;
  let claimedCount = 0;
  let claimableCount = 0;

  for (const id of state.missionIds) {
    const tpl = DAILY_MISSION_TEMPLATE_MAP[id];
    if (!tpl) continue;
    const rawCurrent = getMissionMetricValue(state, tpl.metric);
    const current = Math.min(tpl.target, rawCurrent);
    const completed = rawCurrent >= tpl.target;
    const claimed = claimedSet.has(id);
    const canClaim = completed && !claimed;

    if (completed) completedCount++;
    if (claimed) claimedCount++;
    if (canClaim) claimableCount++;

    missions.push({
      id: tpl.id,
      titleAr: tpl.titleAr,
      descriptionAr: tpl.descriptionAr,
      difficulty: tpl.difficulty,
      difficultyLabelAr: DAILY_MISSION_DIFFICULTY_LABELS_AR[tpl.difficulty],
      metric: tpl.metric,
      current,
      target: tpl.target,
      completed,
      claimed,
      canClaim,
      rewardXp: tpl.rewardXp,
      rewardCoins: tpl.rewardCoins,
      rewardShadowShards: tpl.difficulty === 'hard' ? tpl.rewardShadowShards : 0,
    });
  }

  return {
    cycleStartEpochMs: state.cycleStartEpochMs,
    expiresAtEpochMs: state.expiresAtEpochMs,
    remainingMs: Math.max(0, state.expiresAtEpochMs - nowMs),
    activePlaySeconds: state.activePlaySeconds,
    completedCount,
    claimedCount,
    claimableCount,
    totalCount: missions.length,
    missions,
  };
}
