import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetAuthenticatedUser, mockGetServerNow, mockPrisma } = vi.hoisted(
  () => ({
    mockGetAuthenticatedUser: vi.fn(),
    mockGetServerNow: vi.fn(),
    mockPrisma: {
      user: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      habit: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        deleteMany: vi.fn(),
      },
      checkIn: {
        create: vi.fn(),
        delete: vi.fn(),
      },
      rainDayUse: {
        create: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  }),
);

vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedUser: mockGetAuthenticatedUser,
}));

vi.mock("@/lib/time/now", () => ({
  getServerNow: mockGetServerNow,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

import { GET as listHabits, POST as createHabit } from "@/app/api/habits/route";
import {
  DELETE as deleteHabit,
  PATCH as renameHabit,
} from "@/app/api/habits/[id]/route";
import {
  DELETE as undoCheckIn,
  POST as checkInHabit,
} from "@/app/api/habits/[id]/checkin/route";
import { POST as rainDayHabit } from "@/app/api/habits/[id]/rain-day/route";
import { POST as restartHabit } from "@/app/api/habits/[id]/restart/route";

describe("Habit & CheckIn API — Auth, Authorization, and Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerNow.mockResolvedValue({
      now: new Date("2026-12-08T12:00:00Z"),
      isFakeDate: false,
      fakeDateKey: null,
    });
    mockPrisma.$transaction.mockImplementation(
      async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => fn(mockPrisma),
    );
  });

  it("returns 401 on all habit endpoints when unauthenticated", async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);

    const ctx = { params: Promise.resolve({ id: "habit-1" }) };
    const responses = await Promise.all([
      listHabits(),
      createHabit(
        new Request("http://localhost/api/habits", {
          method: "POST",
          body: JSON.stringify({ name: "Read", plantType: "sunflower" }),
        }),
      ),
      renameHabit(
        new Request("http://localhost/api/habits/habit-1", {
          method: "PATCH",
          body: JSON.stringify({ name: "Read 10 pages" }),
        }),
        ctx,
      ),
      deleteHabit(
        new Request("http://localhost/api/habits/habit-1", {
          method: "DELETE",
        }),
        ctx,
      ),
      checkInHabit(
        new Request("http://localhost/api/habits/habit-1/checkin", {
          method: "POST",
        }),
        ctx,
      ),
      undoCheckIn(
        new Request("http://localhost/api/habits/habit-1/checkin", {
          method: "DELETE",
        }),
        ctx,
      ),
      rainDayHabit(
        new Request("http://localhost/api/habits/habit-1/rain-day", {
          method: "POST",
        }),
        ctx,
      ),
      restartHabit(
        new Request("http://localhost/api/habits/habit-1/restart", {
          method: "POST",
        }),
        ctx,
      ),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it("enforces userId ownership on rename, delete, check-in, undo, rain-day, and restart", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-b",
      email: "b@example.com",
      timezone: "UTC",
      totalCheckIns: 0,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus", "sakura"],
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-b",
      timezone: "UTC",
      totalCheckIns: 0,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus", "sakura"],
    });
    // Query with { id: "habit-owned-by-a", userId: "user-b" } returns null / count 0
    mockPrisma.habit.findFirst.mockResolvedValue(null);
    mockPrisma.habit.deleteMany.mockResolvedValue({ count: 0 });

    const ctx = { params: Promise.resolve({ id: "habit-owned-by-a" }) };

    const r1 = await renameHabit(
      new Request("http://localhost/api/habits/habit-owned-by-a", {
        method: "PATCH",
        body: JSON.stringify({ name: "Hijack" }),
      }),
      ctx,
    );
    expect(r1.status).toBe(404);
    expect(mockPrisma.habit.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "habit-owned-by-a", userId: "user-b" },
      }),
    );

    const r2 = await deleteHabit(
      new Request("http://localhost/api/habits/habit-owned-by-a", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(r2.status).toBe(404);
    expect(mockPrisma.habit.deleteMany).toHaveBeenCalledWith({
      where: { id: "habit-owned-by-a", userId: "user-b" },
    });

    const r3 = await checkInHabit(
      new Request("http://localhost/api/habits/habit-owned-by-a/checkin", {
        method: "POST",
      }),
      ctx,
    );
    expect(r3.status).toBe(404);

    const r4 = await undoCheckIn(
      new Request("http://localhost/api/habits/habit-owned-by-a/checkin", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(r4.status).toBe(404);

    const r5 = await rainDayHabit(
      new Request("http://localhost/api/habits/habit-owned-by-a/rain-day", {
        method: "POST",
      }),
      ctx,
    );
    expect(r5.status).toBe(404);

    const r6 = await restartHabit(
      new Request("http://localhost/api/habits/habit-owned-by-a/restart", {
        method: "POST",
      }),
      ctx,
    );
    expect(r6.status).toBe(404);
  });

  it("rejects locked seeds on habit creation and rejects future check-in dates", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-a",
      email: "a@example.com",
      timezone: "UTC",
      totalCheckIns: 3,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus","sakura"],
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-a",
      timezone: "UTC",
      totalCheckIns: 3,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus", "sakura"],
    });

    const lockedRes = await createHabit(
      new Request("http://localhost/api/habits", {
        method: "POST",
        body: JSON.stringify({ name: "Meditate", plantType: "lotus" }),
      }),
    );
    expect(lockedRes.status).toBe(403);

    const badPayloadRes = await createHabit(
      new Request("http://localhost/api/habits", {
        method: "POST",
        body: JSON.stringify({ name: "   ", plantType: "sunflower" }),
      }),
    );
    expect(badPayloadRes.status).toBe(400);

    mockPrisma.habit.findFirst.mockResolvedValue({
      id: "habit-1",
      userId: "user-a",
      name: "Meditate",
      plantType: "sunflower",
      status: "alive",
      startedAt: new Date("2026-12-01T10:00:00Z"),
      rainDaysEarned: 0,
      rainDaysUsed: 0,
      bestStreak: 0,
      createdAt: new Date("2026-12-01T10:00:00Z"),
      checkIns: [],
      rainDayUses: [],
    });

    const futureCheckInRes = await checkInHabit(
      new Request("http://localhost/api/habits/habit-1/checkin", {
        method: "POST",
        body: JSON.stringify({ date: "2026-12-09" }),
      }),
      { params: Promise.resolve({ id: "habit-1" }) },
    );
    expect(futureCheckInRes.status).toBe(400);
    expect(mockPrisma.checkIn.create).not.toHaveBeenCalled();
  });

  it("evaluates seed unlocks and rain day reward inside the check-in transaction", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-a",
      email: "a@example.com",
      timezone: "UTC",
      totalCheckIns: 49,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus", "sakura"],
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-a",
      timezone: "UTC",
      totalCheckIns: 49,
      unlockedSeeds: ["sunflower", "rose", "tulip", "lavender", "cactus", "sakura"],
    });

    // 6-day streak ending yesterday -> watering today makes 7-day streak + 50th total check-in
    const priorCheckIns = [
      { date: "2026-12-02" },
      { date: "2026-12-03" },
      { date: "2026-12-04" },
      { date: "2026-12-05" },
      { date: "2026-12-06" },
      { date: "2026-12-07" },
    ];

    mockPrisma.habit.findFirst.mockResolvedValue({
      id: "habit-1",
      userId: "user-a",
      name: "Read",
      plantType: "sunflower",
      status: "alive",
      startedAt: new Date("2026-12-02T08:00:00Z"),
      rainDaysEarned: 0,
      rainDaysUsed: 0,
      bestStreak: 6,
      createdAt: new Date("2026-12-02T08:00:00Z"),
      checkIns: priorCheckIns,
      rainDayUses: [],
    });
    mockPrisma.checkIn.create.mockResolvedValue({ id: "ci-7" });
    mockPrisma.habit.update.mockResolvedValue({
      id: "habit-1",
      userId: "user-a",
      name: "Read",
      plantType: "sunflower",
      status: "alive",
      startedAt: new Date("2026-12-02T08:00:00Z"),
      rainDaysEarned: 1,
      rainDaysUsed: 0,
      bestStreak: 7,
      createdAt: new Date("2026-12-02T08:00:00Z"),
      checkIns: [...priorCheckIns, { date: "2026-12-08" }],
      rainDayUses: [],
    });
    mockPrisma.user.update.mockResolvedValue({});

    const res = await checkInHabit(
      new Request("http://localhost/api/habits/habit-1/checkin", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "habit-1" }) },
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      earnedRainDay: boolean;
      newlyUnlockedSeeds: string[];
      totalCheckIns: number;
      habit: { evaluation: { streak: number; stage: string } };
    };
    expect(json.earnedRainDay).toBe(true);
    expect(json.newlyUnlockedSeeds).toEqual(["lotus"]);
    expect(json.totalCheckIns).toBe(50);
    expect(json.habit.evaluation.streak).toBe(7);
    expect(json.habit.evaluation.stage).toBe("bud");
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-a" },
      data: {
        totalCheckIns: 50,
        unlockedSeeds: expect.arrayContaining(["lotus"]),
      },
    });
  });
});
