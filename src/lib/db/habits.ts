import { prisma } from "./prisma";
import {
  ALL_SEED_IDS,
  STARTER_SEED_IDS,
  computeLongestStreak,
  evaluateHabit,
  evaluateUnlockedSeeds,
  isValidPlantType,
  toDateKey,
  validateCheckInAttempt,
  validateRainDayAttempt,
  validateUndoAttempt,
  type EvaluatedHabit,
  type PlantType,
} from "@/lib/game";

const DEFAULT_TARGET_DAYS = [0, 1, 2, 3, 4, 5, 6];

export class DomainError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface HabitWithEvaluation {
  id: string;
  name: string;
  plantType: string;
  status: "alive" | "dead";
  startedAt: string;
  rainDaysEarned: number;
  rainDaysUsed: number;
  bestStreak: number;
  sortOrder: number;
  targetDays: number[];
  createdAt: string;
  checkInDates: string[];
  checkInNotes: Record<string, string>;
  todayNote: string | null;
  rainDayDates: string[];
  evaluation: EvaluatedHabit;
}

export interface GardenSnapshot {
  todayKey: string;
  timezone: string;
  totalCheckIns: number;
  unlockedSeeds: string[];
  habits: HabitWithEvaluation[];
}

function resolveUserUnlockedSeeds(rawUnlocked: readonly string[]): PlantType[] {
  const merged = new Set<string>(STARTER_SEED_IDS);
  for (const seed of rawUnlocked) {
    if (seed === "monstera") {
      merged.add("lotus");
    } else if (seed === "moonflower") {
      merged.add("hibiscus");
    } else if (isValidPlantType(seed)) {
      merged.add(seed);
    }
  }
  return ALL_SEED_IDS.filter((id) => merged.has(id));
}

function normalizeTargetDays(days?: readonly number[] | null): number[] {
  if (!days || days.length === 0) return [...DEFAULT_TARGET_DAYS];
  const unique = Array.from(
    new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
  ).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [...DEFAULT_TARGET_DAYS];
}

function serializeEvaluatedHabit(
  habit: {
    id: string;
    name: string;
    plantType: string;
    status: "alive" | "dead";
    startedAt: Date;
    rainDaysEarned: number;
    rainDaysUsed: number;
    bestStreak: number;
    sortOrder: number;
    targetDays: number[];
    createdAt: Date;
    checkIns: { date: string; note: string | null }[];
    rainDayUses: { date: string }[];
  },
  now: Date,
  timezone: string,
): HabitWithEvaluation {
  const targetDays = normalizeTargetDays(habit.targetDays);
  const evaluation = evaluateHabit(
    {
      id: habit.id,
      name: habit.name,
      plantType: habit.plantType,
      status: habit.status,
      startedAt: habit.startedAt,
      rainDaysEarned: habit.rainDaysEarned,
      rainDaysUsed: habit.rainDaysUsed,
      bestStreak: habit.bestStreak,
      targetDays,
      checkInDates: habit.checkIns.map((c) => c.date),
      rainDayDates: habit.rainDayUses.map((r) => r.date),
    },
    now,
    timezone,
  );

  const checkInNotes: Record<string, string> = {};
  for (const c of habit.checkIns) {
    if (c.note && c.note.trim().length > 0) {
      checkInNotes[c.date] = c.note.trim();
    }
  }

  return {
    id: habit.id,
    name: habit.name,
    plantType: habit.plantType,
    status: evaluation.isDead ? "dead" : "alive",
    startedAt: habit.startedAt.toISOString(),
    rainDaysEarned: habit.rainDaysEarned,
    rainDaysUsed: habit.rainDaysUsed,
    bestStreak: Math.max(habit.bestStreak, evaluation.longestStreak),
    sortOrder: habit.sortOrder,
    targetDays,
    createdAt: habit.createdAt.toISOString(),
    checkInDates: habit.checkIns.map((c) => c.date),
    checkInNotes,
    todayNote: checkInNotes[evaluation.todayKey] ?? null,
    rainDayDates: habit.rainDayUses.map((r) => r.date),
    evaluation,
  };
}

export async function getUserGardenSnapshot(
  userId: string,
  now: Date,
): Promise<GardenSnapshot> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      timezone: true,
      totalCheckIns: true,
      unlockedSeeds: true,
    },
  });

  if (!user) {
    throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
  }

  const habits = await prisma.habit.findMany({
    where: { userId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      checkIns: { select: { date: true, note: true } },
      rainDayUses: { select: { date: true } },
    },
  });

  return {
    todayKey: toDateKey(now, user.timezone),
    timezone: user.timezone,
    totalCheckIns: user.totalCheckIns,
    unlockedSeeds: resolveUserUnlockedSeeds(user.unlockedSeeds),
    habits: habits.map((h) => serializeEvaluatedHabit(h, now, user.timezone)),
  };
}

export async function createUserHabit(
  userId: string,
  input: { name: string; plantType: PlantType; targetDays?: number[] },
  now: Date,
): Promise<HabitWithEvaluation> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      timezone: true,
      unlockedSeeds: true,
    },
  });

  if (!user) {
    throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
  }

  const unlockedSeeds = resolveUserUnlockedSeeds(user.unlockedSeeds);
  if (!unlockedSeeds.includes(input.plantType)) {
    throw new DomainError(
      "That seed is still locked. Unlock it before planting.",
      403,
      "SEED_LOCKED",
    );
  }

  const lastHabit = await prisma.habit.findFirst({
    where: { userId },
    orderBy: [{ sortOrder: "desc" }, { createdAt: "desc" }],
    select: { sortOrder: true },
  });

  const nextSortOrder = lastHabit ? lastHabit.sortOrder + 1 : 0;
  const targetDays = normalizeTargetDays(input.targetDays);

  const created = await prisma.habit.create({
    data: {
      userId,
      name: input.name,
      plantType: input.plantType,
      status: "alive",
      startedAt: now,
      sortOrder: nextSortOrder,
      targetDays,
    },
    include: {
      checkIns: { select: { date: true, note: true } },
      rainDayUses: { select: { date: true } },
    },
  });

  return serializeEvaluatedHabit(created, now, user.timezone);
}

export async function updateUserHabit(
  userId: string,
  habitId: string,
  patch: { name?: string; targetDays?: number[] },
  now: Date,
): Promise<HabitWithEvaluation> {
  const existing = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: {
      user: { select: { timezone: true } },
    },
  });

  if (!existing) {
    throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
  }

  const data: { name?: string; targetDays?: number[] } = {};
  if (patch.name !== undefined) data.name = patch.name;
  if (patch.targetDays !== undefined) {
    data.targetDays = normalizeTargetDays(patch.targetDays);
  }

  const updated = await prisma.habit.update({
    where: { id: existing.id },
    data,
    include: {
      checkIns: { select: { date: true, note: true } },
      rainDayUses: { select: { date: true } },
    },
  });

  return serializeEvaluatedHabit(updated, now, existing.user.timezone);
}

export async function renameUserHabit(
  userId: string,
  habitId: string,
  name: string,
  now: Date,
): Promise<HabitWithEvaluation> {
  return updateUserHabit(userId, habitId, { name }, now);
}

export async function reorderUserHabits(
  userId: string,
  orderedIds: readonly string[],
): Promise<void> {
  const userHabits = await prisma.habit.findMany({
    where: { userId },
    select: { id: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const ownedSet = new Set(userHabits.map((h) => h.id));
  const seen = new Set<string>();
  const finalOrder: string[] = [];

  for (const id of orderedIds) {
    if (ownedSet.has(id) && !seen.has(id)) {
      seen.add(id);
      finalOrder.push(id);
    }
  }
  for (const h of userHabits) {
    if (!seen.has(h.id)) {
      seen.add(h.id);
      finalOrder.push(h.id);
    }
  }

  await prisma.$transaction(
    finalOrder.map((id, index) =>
      prisma.habit.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );
}

export async function deleteUserHabit(
  userId: string,
  habitId: string,
): Promise<void> {
  const result = await prisma.habit.deleteMany({
    where: { id: habitId, userId },
  });

  if (result.count === 0) {
    throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
  }
}

export async function checkInUserHabit(
  userId: string,
  habitId: string,
  targetDateKey: string | undefined,
  now: Date,
  note?: string | null,
): Promise<{
  habit: HabitWithEvaluation;
  earnedRainDay: boolean;
  newlyUnlockedSeeds: string[];
  totalCheckIns: number;
  unlockedSeeds: string[];
}> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        timezone: true,
        totalCheckIns: true,
        unlockedSeeds: true,
      },
    });

    if (!user) {
      throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
    }

    const habit = await tx.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    if (!habit) {
      throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
    }

    const targetDays = normalizeTargetDays(habit.targetDays);
    const checkInDates = habit.checkIns.map((c) => c.date);
    const rainDayDates = habit.rainDayUses.map((r) => r.date);

    const validation = validateCheckInAttempt({
      habit: {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays,
        checkInDates,
        rainDayDates,
      },
      targetDateKey,
      now,
      timezone: user.timezone,
    });

    if (!validation.ok) {
      throw new DomainError(validation.reason, 400, validation.code);
    }

    const cleanNote =
      typeof note === "string" && note.trim().length > 0
        ? note.trim().slice(0, 200)
        : null;

    await tx.checkIn.create({
      data: {
        habitId: habit.id,
        date: validation.dateKey,
        note: cleanNote,
      },
    });

    const nextCheckInDates = [...checkInDates, validation.dateKey];
    const nextEval = evaluateHabit(
      {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays,
        checkInDates: nextCheckInDates,
        rainDayDates,
      },
      now,
      user.timezone,
    );

    const earnedRainDay = nextEval.streak > 0 && nextEval.streak % 7 === 0;
    const nextRainDaysEarned = earnedRainDay
      ? habit.rainDaysEarned + 1
      : habit.rainDaysEarned;
    const nextBestStreak = Math.max(habit.bestStreak, nextEval.longestStreak);

    const resolvedCurrentUnlocked = resolveUserUnlockedSeeds(
      user.unlockedSeeds,
    );
    const nextTotalCheckIns = user.totalCheckIns + 1;
    const nextUnlockedSeeds = evaluateUnlockedSeeds({
      currentlyUnlocked: resolvedCurrentUnlocked,
      totalCheckIns: nextTotalCheckIns,
      currentStreak: nextEval.streak,
    });
    const newlyUnlockedSeeds = nextUnlockedSeeds.filter(
      (seed) => !resolvedCurrentUnlocked.includes(seed),
    );

    const updatedHabit = await tx.habit.update({
      where: { id: habit.id },
      data: {
        rainDaysEarned: nextRainDaysEarned,
        bestStreak: nextBestStreak,
      },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: {
        totalCheckIns: nextTotalCheckIns,
        unlockedSeeds: nextUnlockedSeeds,
      },
    });

    return {
      habit: serializeEvaluatedHabit(updatedHabit, now, user.timezone),
      earnedRainDay,
      newlyUnlockedSeeds,
      totalCheckIns: nextTotalCheckIns,
      unlockedSeeds: nextUnlockedSeeds,
    };
  });
}

export async function updateTodayCheckInNote(
  userId: string,
  habitId: string,
  note: string | null,
  targetDateKey: string | undefined,
  now: Date,
): Promise<HabitWithEvaluation> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  if (!user) {
    throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
  }

  const todayKey = toDateKey(now, user.timezone);
  const dateKey = targetDateKey ?? todayKey;

  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: {
      checkIns: { select: { id: true, date: true, note: true } },
      rainDayUses: { select: { date: true } },
    },
  });

  if (!habit) {
    throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
  }

  const existingCheckIn = habit.checkIns.find((c) => c.date === dateKey);
  if (!existingCheckIn) {
    throw new DomainError(
      "Water this habit first before saving a note for today.",
      400,
      "NOT_WATERED",
    );
  }

  const cleanNote =
    typeof note === "string" && note.trim().length > 0
      ? note.trim().slice(0, 200)
      : null;

  await prisma.checkIn.update({
    where: { id: existingCheckIn.id },
    data: { note: cleanNote },
  });

  const refreshed = await prisma.habit.findFirstOrThrow({
    where: { id: habit.id },
    include: {
      checkIns: { select: { date: true, note: true } },
      rainDayUses: { select: { date: true } },
    },
  });

  return serializeEvaluatedHabit(refreshed, now, user.timezone);
}

export async function undoTodayCheckIn(
  userId: string,
  habitId: string,
  targetDateKey: string | undefined,
  now: Date,
): Promise<{
  habit: HabitWithEvaluation;
  totalCheckIns: number;
}> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        timezone: true,
        totalCheckIns: true,
      },
    });

    if (!user) {
      throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
    }

    const habit = await tx.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    if (!habit) {
      throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
    }

    const targetDays = normalizeTargetDays(habit.targetDays);
    const checkInDates = habit.checkIns.map((c) => c.date);
    const rainDayDates = habit.rainDayUses.map((r) => r.date);

    const validation = validateUndoAttempt({
      habit: {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays,
        checkInDates,
        rainDayDates,
      },
      targetDateKey,
      now,
      timezone: user.timezone,
    });

    if (!validation.ok) {
      throw new DomainError(validation.reason, 400, validation.code);
    }

    const beforeEval = evaluateHabit(
      {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays,
        checkInDates,
        rainDayDates,
      },
      now,
      user.timezone,
    );

    await tx.checkIn.delete({
      where: {
        habitId_date: {
          habitId: habit.id,
          date: validation.dateKey,
        },
      },
    });

    const remainingCheckInDates = checkInDates.filter(
      (d) => d !== validation.dateKey,
    );
    const revertRainDay =
      beforeEval.streak > 0 &&
      beforeEval.streak % 7 === 0 &&
      habit.rainDaysEarned > habit.rainDaysUsed;

    const nextRainDaysEarned = revertRainDay
      ? habit.rainDaysEarned - 1
      : habit.rainDaysEarned;
    const recomputedBest = computeLongestStreak(
      remainingCheckInDates,
      rainDayDates,
      undefined,
      targetDays,
    );

    const updatedHabit = await tx.habit.update({
      where: { id: habit.id },
      data: {
        rainDaysEarned: nextRainDaysEarned,
        bestStreak: recomputedBest,
      },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    const nextTotalCheckIns = Math.max(0, user.totalCheckIns - 1);
    await tx.user.update({
      where: { id: user.id },
      data: {
        totalCheckIns: nextTotalCheckIns,
      },
    });

    return {
      habit: serializeEvaluatedHabit(updatedHabit, now, user.timezone),
      totalCheckIns: nextTotalCheckIns,
    };
  });
}

export async function applyRainDayToHabit(
  userId: string,
  habitId: string,
  now: Date,
): Promise<HabitWithEvaluation> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    });

    if (!user) {
      throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
    }

    const habit = await tx.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    if (!habit) {
      throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
    }

    const validation = validateRainDayAttempt({
      habit: {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays: normalizeTargetDays(habit.targetDays),
        checkInDates: habit.checkIns.map((c) => c.date),
        rainDayDates: habit.rainDayUses.map((r) => r.date),
      },
      now,
      timezone: user.timezone,
    });

    if (!validation.ok) {
      throw new DomainError(validation.reason, 400, validation.code);
    }

    await tx.rainDayUse.create({
      data: {
        habitId: habit.id,
        date: validation.coveredDateKey,
      },
    });

    const updatedHabit = await tx.habit.update({
      where: { id: habit.id },
      data: {
        rainDaysUsed: habit.rainDaysUsed + 1,
      },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    return serializeEvaluatedHabit(updatedHabit, now, user.timezone);
  });
}

export async function restartUserHabit(
  userId: string,
  habitId: string,
  plantType: PlantType | undefined,
  now: Date,
): Promise<HabitWithEvaluation> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { timezone: true, unlockedSeeds: true },
    });

    if (!user) {
      throw new DomainError("User not found.", 404, "USER_NOT_FOUND");
    }

    const habit = await tx.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    if (!habit) {
      throw new DomainError("Habit not found.", 404, "HABIT_NOT_FOUND");
    }

    const evaluated = evaluateHabit(
      {
        id: habit.id,
        name: habit.name,
        plantType: habit.plantType,
        status: habit.status,
        startedAt: habit.startedAt,
        rainDaysEarned: habit.rainDaysEarned,
        rainDaysUsed: habit.rainDaysUsed,
        bestStreak: habit.bestStreak,
        targetDays: normalizeTargetDays(habit.targetDays),
        checkInDates: habit.checkIns.map((c) => c.date),
        rainDayDates: habit.rainDayUses.map((r) => r.date),
      },
      now,
      user.timezone,
    );

    if (!evaluated.isDead) {
      throw new DomainError(
        "Only dead habits can be restarted.",
        400,
        "HABIT_NOT_DEAD",
      );
    }

    const unlockedSeeds = resolveUserUnlockedSeeds(user.unlockedSeeds);
    const nextPlantType = (plantType ?? habit.plantType) as PlantType;
    if (!unlockedSeeds.includes(nextPlantType)) {
      throw new DomainError(
        "That seed is still locked.",
        403,
        "SEED_LOCKED",
      );
    }

    const updatedHabit = await tx.habit.update({
      where: { id: habit.id },
      data: {
        status: "alive",
        plantType: nextPlantType,
        startedAt: now,
        rainDaysEarned: 0,
        rainDaysUsed: 0,
      },
      include: {
        checkIns: { select: { date: true, note: true } },
        rainDayUses: { select: { date: true } },
      },
    });

    return serializeEvaluatedHabit(updatedHabit, now, user.timezone);
  });
}