import {
  addDays,
  diffDays,
  isFutureDateKey,
  isValidDateKey,
  toDateKey,
} from "./dates";
import type {
  DateKey,
  EvaluatedHabit,
  HabitGameInput,
  PlantStage,
  PlantState,
} from "./types";

export const DEATH_AFTER_DAYS = 7;
export const DEATH_COUNTDOWN_BASE = 8;
export const DYING_THRESHOLD_DAYS = 3;
export const RAIN_DAY_STREAK_INTERVAL = 7;
export const ALL_DAYS_OF_WEEK: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

export const STAGE_LABELS: Record<PlantStage, string> = {
  seed: "Seed",
  sprout: "Sprout",
  seedling: "Seedling",
  bud: "Bud",
  bloom: "Bloom",
  fully_grown: "Fully Grown",
};

export const STATE_LABELS: Record<PlantState, string> = {
  growing: "Growing",
  thirsty: "Thirsty",
  dying: "Dying",
  dead: "Dead",
};

/**
 * Maps a streak count to its botanical growth stage.
 * 0 = seed, 1-2 = sprout, 3-6 = seedling, 7-13 = bud, 14-29 = bloom, 30+ = fully grown.
 */
export function getStageForStreak(streak: number): PlantStage {
  if (streak <= 0) return "seed";
  if (streak <= 2) return "sprout";
  if (streak <= 6) return "seedling";
  if (streak <= 13) return "bud";
  if (streak <= 29) return "bloom";
  return "fully_grown";
}

function normalizeTargetDays(targetDays?: readonly number[]): number[] {
  if (!targetDays || targetDays.length === 0) {
    return [...ALL_DAYS_OF_WEEK];
  }
  const unique = Array.from(
    new Set(targetDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
  ).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [...ALL_DAYS_OF_WEEK];
}

function getDayOfWeek(dateKey: DateKey): number {
  const [y = 1970, m = 1, d = 1] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function findLastScheduledDayBefore(
  todayKey: DateKey,
  minDateKey: DateKey,
  scheduledSet: ReadonlySet<number>,
): DateKey | null {
  let cursor = addDays(todayKey, -1);
  while (cursor >= minDateKey) {
    if (scheduledSet.has(getDayOfWeek(cursor))) {
      return cursor;
    }
    cursor = addDays(cursor, -1);
  }
  return null;
}

function countConsecutiveBackward(
  endDateKey: DateKey,
  minDateKey: DateKey,
  coveredSet: ReadonlySet<DateKey>,
  scheduledSet: ReadonlySet<number>,
): number {
  let count = 0;
  let cursor = endDateKey;
  while (cursor >= minDateKey) {
    if (coveredSet.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    } else if (!scheduledSet.has(getDayOfWeek(cursor))) {
      // Planned rest day: preserve streak without incrementing
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return count;
}

function hasMissedScheduledDayBetween(
  earlier: DateKey,
  later: DateKey,
  scheduledSet: ReadonlySet<number>,
): boolean {
  const gap = diffDays(later, earlier);
  if (gap <= 1) return false;
  if (gap >= 8) return true;
  let cursor = addDays(earlier, 1);
  while (cursor < later) {
    if (scheduledSet.has(getDayOfWeek(cursor))) {
      return true;
    }
    cursor = addDays(cursor, 1);
  }
  return false;
}

/**
 * Computes the longest consecutive run of covered (watered or rain-day) dates,
 * bridging across unscheduled rest days without breaking the streak.
 */
export function computeLongestStreak(
  checkInDates: readonly string[],
  rainDayDates: readonly string[],
  minDateKey?: DateKey,
  targetDays?: readonly number[],
): number {
  const scheduledSet = new Set(normalizeTargetDays(targetDays));
  const validDates = new Set<DateKey>();

  for (const d of checkInDates) {
    if (isValidDateKey(d) && (!minDateKey || d >= minDateKey)) {
      validDates.add(d);
    }
  }
  for (const d of rainDayDates) {
    if (isValidDateKey(d) && (!minDateKey || d >= minDateKey)) {
      validDates.add(d);
    }
  }
  if (validDates.size === 0) return 0;

  const sorted = Array.from(validDates).sort();
  let best = 0;
  let current = 0;
  let prev: DateKey | null = null;

  for (const dateKey of sorted) {
    if (
      prev !== null &&
      !hasMissedScheduledDayBetween(prev, dateKey, scheduledSet)
    ) {
      current += 1;
    } else {
      current = 1;
    }
    if (current > best) best = current;
    prev = dateKey;
  }

  return best;
}

/**
 * Single source of truth for evaluating a habit's current streak, stage,
 * thirst, rain-day options, rest-day status, and death state in the user's timezone.
 */
export function evaluateHabit(
  habit: HabitGameInput,
  now: Date,
  timezone: string,
): EvaluatedHabit {
  const todayKey = toDateKey(now, timezone);
  const startDateKey = toDateKey(habit.startedAt, timezone);
  const yesterdayKey = addDays(todayKey, -1);

  const targetDays = normalizeTargetDays(habit.targetDays);
  const scheduledSet = new Set(targetDays);
  const isScheduledToday = scheduledSet.has(getDayOfWeek(todayKey));

  const activeCheckIns = new Set<DateKey>();
  let lastWateredDateKey: DateKey | null = null;

  for (const raw of habit.checkInDates) {
    if (!isValidDateKey(raw)) continue;
    if (raw < startDateKey || raw > todayKey) continue;
    activeCheckIns.add(raw);
    if (lastWateredDateKey === null || raw > lastWateredDateKey) {
      lastWateredDateKey = raw;
    }
  }

  const activeRainDays = new Set<DateKey>();
  for (const raw of habit.rainDayDates) {
    if (!isValidDateKey(raw)) continue;
    if (raw < startDateKey || raw > todayKey) continue;
    activeRainDays.add(raw);
  }

  const coveredSet = new Set<DateKey>([...activeCheckIns, ...activeRainDays]);

  const wateredToday = activeCheckIns.has(todayKey);
  const rainDayYesterday = activeRainDays.has(yesterdayKey);
  const rainDaysAvailable = Math.max(
    0,
    habit.rainDaysEarned - habit.rainDaysUsed,
  );

  // Most recent scheduled day strictly before today (equals yesterday for daily habits)
  const lastScheduledBeforeToday = findLastScheduledDayBefore(
    todayKey,
    startDateKey,
    scheduledSet,
  );
  const missedLastScheduled =
    lastScheduledBeforeToday !== null &&
    !coveredSet.has(lastScheduledBeforeToday);

  // Death countdown uses the last actual CheckIn (or startedAt if never watered in this run).
  const deathAnchorKey = lastWateredDateKey ?? startDateKey;
  const daysSinceAnchor = Math.max(0, diffDays(todayKey, deathAnchorKey));
  const daysSinceLastWatered =
    lastWateredDateKey !== null
      ? Math.max(0, diffDays(todayKey, lastWateredDateKey))
      : null;

  const isDead =
    habit.status === "dead" ||
    (!wateredToday && missedLastScheduled && daysSinceAnchor > DEATH_AFTER_DAYS);

  if (isDead) {
    const longest = Math.max(
      habit.bestStreak,
      computeLongestStreak(
        habit.checkInDates,
        habit.rainDayDates,
        undefined,
        targetDays,
      ),
    );
    return {
      todayKey,
      startDateKey,
      wateredToday: false,
      rainDayYesterday,
      streak: 0,
      atRiskStreak: 0,
      longestStreak: longest,
      stage: "seed",
      state: "dead",
      isThirsty: false,
      isDead: true,
      daysSinceLastWatered,
      diesInDays: 0,
      rainDaysAvailable,
      canUseRainDay: false,
      canUndoToday: false,
      lastWateredDateKey,
      targetDays,
      isScheduledToday,
      isRestDayToday: false,
      lastMissedScheduledDateKey: null,
    };
  }

  const streakEndKey = wateredToday ? todayKey : yesterdayKey;
  const streak =
    streakEndKey >= startDateKey
      ? countConsecutiveBackward(
          streakEndKey,
          startDateKey,
          coveredSet,
          scheduledSet,
        )
      : 0;

  // Thirsty only when the last scheduled day before today was missed and today isn't watered yet.
  const isThirsty = !wateredToday && missedLastScheduled;
  const lastMissedScheduledDateKey = isThirsty
    ? lastScheduledBeforeToday
    : null;

  const dayBeforeMissed =
    lastMissedScheduledDateKey !== null
      ? addDays(lastMissedScheduledDateKey, -1)
      : null;
  const atRiskStreak =
    isThirsty && dayBeforeMissed !== null && dayBeforeMissed >= startDateKey
      ? countConsecutiveBackward(
          dayBeforeMissed,
          startDateKey,
          coveredSet,
          scheduledSet,
        )
      : 0;

  const diesInDays = isThirsty
    ? Math.max(0, DEATH_COUNTDOWN_BASE - daysSinceAnchor)
    : null;

  let state: PlantState = "growing";
  if (isThirsty) {
    state =
      diesInDays !== null && diesInDays <= DYING_THRESHOLD_DAYS
        ? "dying"
        : "thirsty";
  }

  const canUseRainDay =
    isThirsty && rainDaysAvailable > 0 && atRiskStreak > 0;

  const currentRunLongest = computeLongestStreak(
    Array.from(activeCheckIns),
    Array.from(activeRainDays),
    startDateKey,
    targetDays,
  );
  const longestStreak = Math.max(habit.bestStreak, streak, currentRunLongest);

  const isRestDayToday = !isScheduledToday && !wateredToday && !isThirsty;

  return {
    todayKey,
    startDateKey,
    wateredToday,
    rainDayYesterday,
    streak,
    atRiskStreak,
    longestStreak,
    stage: getStageForStreak(streak),
    state,
    isThirsty,
    isDead: false,
    daysSinceLastWatered,
    diesInDays,
    rainDaysAvailable,
    canUseRainDay,
    canUndoToday: wateredToday,
    lastWateredDateKey,
    targetDays,
    isScheduledToday,
    isRestDayToday,
    lastMissedScheduledDateKey,
  };
}

/**
 * Validates whether a check-in can be recorded for `targetDateKey` at `now` in `timezone`.
 */
export function validateCheckInAttempt(params: {
  habit: HabitGameInput;
  targetDateKey?: string;
  now: Date;
  timezone: string;
}):
  | { ok: true; dateKey: DateKey }
  | {
      ok: false;
      reason: string;
      code:
        | "INVALID_DATE"
        | "FUTURE_DATE"
        | "DEAD"
        | "ALREADY_WATERED"
        | "NOT_TODAY";
    } {
  const todayKey = toDateKey(params.now, params.timezone);
  const dateKey = (params.targetDateKey ?? todayKey) as string;

  if (!isValidDateKey(dateKey)) {
    return {
      ok: false,
      reason: "Date must be a valid YYYY-MM-DD calendar date.",
      code: "INVALID_DATE",
    };
  }

  if (isFutureDateKey(dateKey, params.now, params.timezone)) {
    return {
      ok: false,
      reason: "Cannot check in for a future date.",
      code: "FUTURE_DATE",
    };
  }

  if (dateKey !== todayKey) {
    return {
      ok: false,
      reason: "Daily check-ins can only be recorded for today.",
      code: "NOT_TODAY",
    };
  }

  const evaluated = evaluateHabit(params.habit, params.now, params.timezone);
  if (evaluated.isDead) {
    return {
      ok: false,
      reason: "This plant has died. Restart it with a fresh seed first.",
      code: "DEAD",
    };
  }

  if (evaluated.wateredToday) {
    return {
      ok: false,
      reason: "This habit is already watered today.",
      code: "ALREADY_WATERED",
    };
  }

  return { ok: true, dateKey };
}

/**
 * Validates whether today's check-in can be undone.
 */
export function validateUndoAttempt(params: {
  habit: HabitGameInput;
  targetDateKey?: string;
  now: Date;
  timezone: string;
}):
  | { ok: true; dateKey: DateKey }
  | { ok: false; reason: string; code: "NOT_TODAY" | "NOT_WATERED" | "DEAD" } {
  const todayKey = toDateKey(params.now, params.timezone);
  if (params.targetDateKey && params.targetDateKey !== todayKey) {
    return {
      ok: false,
      reason: "Undo is only allowed for today's check-in.",
      code: "NOT_TODAY",
    };
  }

  const evaluated = evaluateHabit(params.habit, params.now, params.timezone);
  if (evaluated.isDead) {
    return {
      ok: false,
      reason: "Cannot undo on a dead plant.",
      code: "DEAD",
    };
  }

  if (!evaluated.wateredToday) {
    return {
      ok: false,
      reason: "Habit has not been watered today.",
      code: "NOT_WATERED",
    };
  }

  return { ok: true, dateKey: todayKey };
}

/**
 * Validates whether a rain day can be used to cover the most recent missed scheduled day.
 */
export function validateRainDayAttempt(params: {
  habit: HabitGameInput;
  now: Date;
  timezone: string;
}):
  | { ok: true; coveredDateKey: DateKey }
  | {
      ok: false;
      reason: string;
      code: "DEAD" | "NOT_THIRSTY" | "NO_RAIN_DAYS" | "NO_STREAK_TO_SAVE";
    } {
  const evaluated = evaluateHabit(params.habit, params.now, params.timezone);

  if (evaluated.isDead) {
    return {
      ok: false,
      reason: "This plant has died. Restart it with a fresh seed.",
      code: "DEAD",
    };
  }

  if (!evaluated.isThirsty || !evaluated.lastMissedScheduledDateKey) {
    return {
      ok: false,
      reason: "This plant is not thirsty right now.",
      code: "NOT_THIRSTY",
    };
  }

  if (evaluated.rainDaysAvailable <= 0) {
    return {
      ok: false,
      reason: "No rain days available for this habit.",
      code: "NO_RAIN_DAYS",
    };
  }

  if (evaluated.atRiskStreak <= 0) {
    return {
      ok: false,
      reason:
        "More than one scheduled day was missed; water today to begin a fresh streak.",
      code: "NO_STREAK_TO_SAVE",
    };
  }

  return { ok: true, coveredDateKey: evaluated.lastMissedScheduledDateKey };
}