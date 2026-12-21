import { describe, expect, it } from "vitest";
import {
  addDays,
  computeLongestStreak,
  evaluateHabit,
  evaluateUnlockedSeeds,
  getStageForStreak,
  isFutureDateKey,
  toDateKey,
  validateCheckInAttempt,
  validateRainDayAttempt,
  validateUndoAttempt,
  type HabitGameInput,
} from "@/lib/game";

function makeHabit(overrides: Partial<HabitGameInput> = {}): HabitGameInput {
  return {
    id: "habit-1",
    name: "Drink Water",
    plantType: "sunflower",
    status: "alive",
    startedAt: new Date("2026-12-01T12:00:00Z"),
    rainDaysEarned: 0,
    rainDaysUsed: 0,
    bestStreak: 0,
    checkInDates: [],
    rainDayDates: [],
    ...overrides,
  };
}

describe("Game Logic — Dates & Timezones", () => {
  it("handles midnight across two timezones for the same UTC instant", () => {
    // 2026-12-08 04:30 UTC is Dec 7 23:30 in America/New_York (EST) and Dec 8 13:30 in Asia/Tokyo (JST)
    const instant = new Date("2026-12-08T04:30:00Z");

    expect(toDateKey(instant, "America/New_York")).toBe("2026-12-07");
    expect(toDateKey(instant, "Asia/Tokyo")).toBe("2026-12-08");

    const habit = makeHabit({
      startedAt: new Date("2026-12-01T12:00:00Z"),
      checkInDates: ["2026-12-07"],
    });

    const nyEval = evaluateHabit(habit, instant, "America/New_York");
    expect(nyEval.todayKey).toBe("2026-12-07");
    expect(nyEval.wateredToday).toBe(true);
    expect(nyEval.streak).toBe(1);

    const tokyoEval = evaluateHabit(habit, instant, "Asia/Tokyo");
    expect(tokyoEval.todayKey).toBe("2026-12-08");
    expect(tokyoEval.wateredToday).toBe(false);
    expect(tokyoEval.isThirsty).toBe(false); // yesterday (Dec 7) was watered
    expect(tokyoEval.streak).toBe(1);

    // 2026-12-08 is a future date in New York, but today in Tokyo
    expect(isFutureDateKey("2026-12-08", instant, "America/New_York")).toBe(true);
    expect(isFutureDateKey("2026-12-08", instant, "Asia/Tokyo")).toBe(false);
  });

  it("rejects future check-ins and non-today check-ins", () => {
    const now = new Date("2026-12-08T15:00:00Z");
    const habit = makeHabit({
      startedAt: new Date("2026-12-01T10:00:00Z"),
      checkInDates: ["2026-12-07"],
    });

    const futureResult = validateCheckInAttempt({
      habit,
      targetDateKey: "2026-12-09",
      now,
      timezone: "UTC",
    });
    expect(futureResult.ok).toBe(false);
    if (!futureResult.ok) {
      expect(futureResult.code).toBe("FUTURE_DATE");
    }

    const pastResult = validateCheckInAttempt({
      habit,
      targetDateKey: "2026-12-06",
      now,
      timezone: "UTC",
    });
    expect(pastResult.ok).toBe(false);
    if (!pastResult.ok) {
      expect(pastResult.code).toBe("NOT_TODAY");
    }

    const todayResult = validateCheckInAttempt({
      habit,
      targetDateKey: "2026-12-08",
      now,
      timezone: "UTC",
    });
    expect(todayResult).toEqual({ ok: true, dateKey: "2026-12-08" });
  });

  it("allows undo for today only", () => {
    const now = new Date("2026-12-08T15:00:00Z");
    const habit = makeHabit({
      checkInDates: ["2026-12-07", "2026-12-08"],
    });

    expect(
      validateUndoAttempt({
        habit,
        targetDateKey: "2026-12-07",
        now,
        timezone: "UTC",
      }),
    ).toMatchObject({ ok: false, code: "NOT_TODAY" });

    expect(
      validateUndoAttempt({
        habit,
        targetDateKey: "2026-12-08",
        now,
        timezone: "UTC",
      }),
    ).toEqual({ ok: true, dateKey: "2026-12-08" });
  });
});

describe("Game Logic — Streaks & Stages", () => {
  it("handles the first day before and after watering", () => {
    const now = new Date("2026-12-01T14:00:00Z");
    const fresh = makeHabit({ startedAt: new Date("2026-12-01T09:00:00Z") });

    const beforeWater = evaluateHabit(fresh, now, "UTC");
    expect(beforeWater.streak).toBe(0);
    expect(beforeWater.stage).toBe("seed");
    expect(beforeWater.state).toBe("growing");
    expect(beforeWater.isThirsty).toBe(false);
    expect(beforeWater.isDead).toBe(false);

    const watered = evaluateHabit(
      makeHabit({
        startedAt: new Date("2026-12-01T09:00:00Z"),
        checkInDates: ["2026-12-01"],
      }),
      now,
      "UTC",
    );
    expect(watered.streak).toBe(1);
    expect(watered.stage).toBe("sprout");
    expect(watered.wateredToday).toBe(true);
    expect(watered.isThirsty).toBe(false);
  });

  it("maps streak milestones to stages including 3-day and 7-day streaks", () => {
    expect(getStageForStreak(0)).toBe("seed");
    expect(getStageForStreak(1)).toBe("sprout");
    expect(getStageForStreak(2)).toBe("sprout");
    expect(getStageForStreak(3)).toBe("seedling");
    expect(getStageForStreak(6)).toBe("seedling");
    expect(getStageForStreak(7)).toBe("bud");
    expect(getStageForStreak(13)).toBe("bud");
    expect(getStageForStreak(14)).toBe("bloom");
    expect(getStageForStreak(29)).toBe("bloom");
    expect(getStageForStreak(30)).toBe("fully_grown");

    const threeDayHabit = makeHabit({
      startedAt: new Date("2026-12-01T08:00:00Z"),
      checkInDates: ["2026-12-01", "2026-12-02", "2026-12-03"],
    });
    const eval3 = evaluateHabit(threeDayHabit, new Date("2026-12-03T18:00:00Z"), "UTC");
    expect(eval3.streak).toBe(3);
    expect(eval3.stage).toBe("seedling");

    const sevenDayHabit = makeHabit({
      startedAt: new Date("2026-12-01T08:00:00Z"),
      checkInDates: [
        "2026-12-01",
        "2026-12-02",
        "2026-12-03",
        "2026-12-04",
        "2026-12-05",
        "2026-12-06",
        "2026-12-07",
      ],
      rainDaysEarned: 1,
    });
    const eval7 = evaluateHabit(sevenDayHabit, new Date("2026-12-07T18:00:00Z"), "UTC");
    expect(eval7.streak).toBe(7);
    expect(eval7.stage).toBe("bud");
    expect(eval7.rainDaysAvailable).toBe(1);
  });
});

describe("Game Logic — Thirst, Rain Day, Water Without Rain Day, and Death", () => {
  const sevenDays = [
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
    "2026-12-06",
    "2026-12-07",
  ];

  it("marks plant thirsty after one missed day and shows countdown", () => {
    // Last watered Dec 7. Dec 8 missed. Today is Dec 9.
    const habit = makeHabit({
      checkInDates: sevenDays,
      rainDaysEarned: 1,
    });

    const evalDec9 = evaluateHabit(habit, new Date("2026-12-09T10:00:00Z"), "UTC");
    expect(evalDec9.isThirsty).toBe(true);
    expect(evalDec9.state).toBe("thirsty");
    expect(evalDec9.streak).toBe(0);
    expect(evalDec9.atRiskStreak).toBe(7);
    expect(evalDec9.daysSinceLastWatered).toBe(2);
    expect(evalDec9.diesInDays).toBe(6);
    expect(evalDec9.canUseRainDay).toBe(true);
  });

  it("preserves streak when rescued with a rain day", () => {
    // User chooses (a) use a rain day on Dec 9 to cover Dec 8
    const habitBefore = makeHabit({
      checkInDates: sevenDays,
      rainDaysEarned: 1,
      rainDaysUsed: 0,
    });

    const validation = validateRainDayAttempt({
      habit: habitBefore,
      now: new Date("2026-12-09T10:00:00Z"),
      timezone: "UTC",
    });
    expect(validation).toEqual({ ok: true, coveredDateKey: "2026-12-08" });

    const habitAfterRainDay = makeHabit({
      checkInDates: sevenDays,
      rainDaysEarned: 1,
      rainDaysUsed: 1,
      rainDayDates: ["2026-12-08"],
    });

    const evalRescued = evaluateHabit(
      habitAfterRainDay,
      new Date("2026-12-09T10:00:00Z"),
      "UTC",
    );
    expect(evalRescued.isThirsty).toBe(false);
    expect(evalRescued.state).toBe("growing");
    expect(evalRescued.streak).toBe(8);
    expect(evalRescued.rainDaysAvailable).toBe(0);

    // Then watering today (Dec 9) advances streak to 9
    const habitWateredToday = makeHabit({
      ...habitAfterRainDay,
      checkInDates: [...sevenDays, "2026-12-09"],
    });
    const evalWatered = evaluateHabit(
      habitWateredToday,
      new Date("2026-12-09T12:00:00Z"),
      "UTC",
    );
    expect(evalWatered.streak).toBe(9);
    expect(evalWatered.wateredToday).toBe(true);
  });

  it("resets streak to 1 when watering a thirsty plant without a rain day", () => {
    // Missed Dec 8, user waters on Dec 9 without using a rain day
    const habit = makeHabit({
      checkInDates: [...sevenDays, "2026-12-09"],
      rainDaysEarned: 1,
      rainDaysUsed: 0,
    });

    const evalDec9 = evaluateHabit(habit, new Date("2026-12-09T12:00:00Z"), "UTC");
    expect(evalDec9.isDead).toBe(false);
    expect(evalDec9.isThirsty).toBe(false);
    expect(evalDec9.state).toBe("growing");
    expect(evalDec9.streak).toBe(1);
    expect(evalDec9.stage).toBe("sprout");
  });

  it("distinguishes 7 vs 8 days since last check-in (death boundary)", () => {
    const habit = makeHabit({
      checkInDates: ["2026-12-01"],
    });

    // 7 days after Dec 1 -> Dec 8: diesInDays = 8 - 7 = 1, still alive (dying)
    const day7 = evaluateHabit(habit, new Date("2026-12-08T12:00:00Z"), "UTC");
    expect(day7.daysSinceLastWatered).toBe(7);
    expect(day7.diesInDays).toBe(1);
    expect(day7.isDead).toBe(false);
    expect(day7.state).toBe("dying");
    expect(day7.isThirsty).toBe(true);

    // 8 days after Dec 1 -> Dec 9: more than 7 consecutive days without check-in -> dead
    const day8 = evaluateHabit(habit, new Date("2026-12-09T12:00:00Z"), "UTC");
    expect(day8.daysSinceLastWatered).toBe(8);
    expect(day8.diesInDays).toBe(0);
    expect(day8.isDead).toBe(true);
    expect(day8.state).toBe("dead");
  });

  it("does NOT let a rain day pause the death countdown", () => {
    // Last actual CheckIn was Dec 7. User used a rain day on Dec 8, then never checked in again.
    const habit = makeHabit({
      checkInDates: sevenDays,
      rainDayDates: ["2026-12-08"],
      rainDaysEarned: 1,
      rainDaysUsed: 1,
    });

    // Dec 14: 7 days since Dec 7 -> diesInDays = 1, alive (dying)
    const dec14 = evaluateHabit(habit, new Date("2026-12-14T12:00:00Z"), "UTC");
    expect(dec14.daysSinceLastWatered).toBe(7);
    expect(dec14.diesInDays).toBe(1);
    expect(dec14.isDead).toBe(false);

    // Dec 15: 8 days since Dec 7 -> dead, even though Dec 8 had a rain day
    const dec15 = evaluateHabit(habit, new Date("2026-12-15T12:00:00Z"), "UTC");
    expect(dec15.daysSinceLastWatered).toBe(8);
    expect(dec15.diesInDays).toBe(0);
    expect(dec15.isDead).toBe(true);
    expect(dec15.state).toBe("dead");
  });
});

describe("Game Logic — Longest Streak & Seed Unlocks", () => {
  it("computes longest streak across check-ins and rain days", () => {
    const dates = Array.from({ length: 10 }, (_, i) => addDays("2026-11-01", i));
    const longest = computeLongestStreak(
      [...dates.slice(0, 4), ...dates.slice(5, 10)],
      ["2026-11-05"],
    );
    expect(longest).toBe(10);
  });

  it("unlocks Lotus at 50 total check-ins and Hibiscus at 21-day streak permanently", () => {
    const starterOnly = evaluateUnlockedSeeds({
      currentlyUnlocked: [
        "sunflower",
        "rose",
        "tulip",
        "lavender",
        "cactus",
        "sakura",
      ],
      totalCheckIns: 49,
      currentStreak: 20,
    });
    expect(starterOnly).not.toContain("lotus");
    expect(starterOnly).not.toContain("hibiscus");

    const withLotus = evaluateUnlockedSeeds({
      currentlyUnlocked: starterOnly,
      totalCheckIns: 50,
      currentStreak: 5,
    });
    expect(withLotus).toContain("lotus");
    expect(withLotus).not.toContain("hibiscus");

    const withBoth = evaluateUnlockedSeeds({
      currentlyUnlocked: withLotus,
      totalCheckIns: 50,
      currentStreak: 21,
    });
    expect(withBoth).toContain("lotus");
    expect(withBoth).toContain("hibiscus");

    // Permanent: stays unlocked even if currentStreak later drops to 0
    const retained = evaluateUnlockedSeeds({
      currentlyUnlocked: withBoth,
      totalCheckIns: 50,
      currentStreak: 0,
    });
    expect(retained).toContain("lotus");
    expect(retained).toContain("hibiscus");
  });
});
