"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  SEEDS,
  STAGE_LABELS,
  STATE_LABELS,
  getSeedById,
  type PlantStage,
  type PlantState,
  type PlantType,
} from "@/lib/game";
import type { GardenSnapshot, HabitWithEvaluation } from "@/lib/db/habits";
import { HabitGardenScene } from "./HabitGardenScene";
import { Plant } from "./Plant";
import { RestartHabitModal } from "./RestartHabitModal";
import { SaveThirstyModal } from "./SaveThirstyModal";

interface GardenGridProps {
  initialSnapshot: GardenSnapshot;
}

type FilterOption = "all" | "due_today" | PlantState;
type SortOption = "urgent" | "custom" | "streak";
type ViewMode = "cards" | "bed";

const STATE_CHIP_CLASSES: Record<PlantState, string> = {
  growing:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  thirsty:
    "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  dying:
    "border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-300",
  dead:
    "border-stone-500/40 bg-stone-500/15 text-stone-700 dark:text-stone-300",
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_INITIAL = ["S", "M", "T", "W", "T", "F", "S"] as const;

function sameDays(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y = 1970, m = 1, d = 1] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function getDateKeyDayOfWeek(dateKey: string): number {
  const [y = 1970, m = 1, d = 1] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function formatScheduleLabel(days: readonly number[]): string {
  const sorted = Array.from(new Set(days)).sort((a, b) => a - b);
  if (sorted.length === 7 || sorted.length === 0) return "Daily";
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) {
    return "Weekdays";
  }
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return "Weekends";
  }
  return sorted.map((d) => DAY_SHORT[d] ?? "").join(", ");
}

function getNextStageInfo(stage: PlantStage, streak: number): {
  nextLabel: string | null;
  remaining: number;
  pct: number;
} {
  if (stage === "seed") {
    return { nextLabel: STAGE_LABELS.sprout, remaining: 1, pct: 0 };
  }
  if (stage === "sprout") {
    const remaining = Math.max(1, 3 - streak);
    const pct = Math.min(100, Math.round(((streak - 1) / 2) * 100));
    return { nextLabel: STAGE_LABELS.seedling, remaining, pct };
  }
  if (stage === "seedling") {
    const remaining = Math.max(1, 7 - streak);
    const pct = Math.min(100, Math.round(((streak - 3) / 4) * 100));
    return { nextLabel: STAGE_LABELS.bud, remaining, pct };
  }
  if (stage === "bud") {
    const remaining = Math.max(1, 14 - streak);
    const pct = Math.min(100, Math.round(((streak - 7) / 7) * 100));
    return { nextLabel: STAGE_LABELS.bloom, remaining, pct };
  }
  if (stage === "bloom") {
    const remaining = Math.max(1, 30 - streak);
    const pct = Math.min(100, Math.round(((streak - 14) / 16) * 100));
    return { nextLabel: STAGE_LABELS.fully_grown, remaining, pct };
  }
  return { nextLabel: null, remaining: 0, pct: 100 };
}

function urgencyRank(h: HabitWithEvaluation): number {
  if (h.evaluation.state === "dying") return 0;
  if (h.evaluation.state === "thirsty") return 1;
  if (h.evaluation.isDead) return 3;
  return 2;
}

function isHabitDueToday(h: HabitWithEvaluation): boolean {
  return (
    !h.evaluation.isDead &&
    !h.evaluation.wateredToday &&
    (h.evaluation.isScheduledToday || h.evaluation.isThirsty)
  );
}

export function GardenGrid({ initialSnapshot }: GardenGridProps) {
  const [snapshot, setSnapshot] = useState<GardenSnapshot>(initialSnapshot);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [selectedBedHabitId, setSelectedBedHabitId] = useState<string | null>(
    initialSnapshot.habits[0]?.id ?? null,
  );
  const [filter, setFilter] = useState<FilterOption>("all");
  const [sortBy, setSortBy] = useState<SortOption>("urgent");

  const [busyHabitId, setBusyHabitId] = useState<string | null>(null);
  const [waterSplashHabitId, setWaterSplashHabitId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Quick "+ Plant seed" modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [newPlantType, setNewPlantType] = useState<PlantType>("sunflower");
  const [newTargetDays, setNewTargetDays] = useState<number[]>(ALL_DAYS);
  const [creatingHabit, setCreatingHabit] = useState(false);

  // Inline edit state
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftTargetDays, setDraftTargetDays] = useState<number[]>([]);

  // Inline 1-line check-in note composer state
  const [noteComposerHabitId, setNoteComposerHabitId] = useState<string | null>(
    null,
  );
  const [draftNote, setDraftNote] = useState("");

  // Delete confirmation state
  const [confirmDeleteHabitId, setConfirmDeleteHabitId] = useState<
    string | null
  >(null);

  const [saveModalHabitId, setSaveModalHabitId] = useState<string | null>(null);
  const [restartModalHabitId, setRestartModalHabitId] = useState<string | null>(
    null,
  );

  const habits = snapshot.habits;
  const saveModalHabit =
    habits.find((h) => h.id === saveModalHabitId) ?? null;
  const restartModalHabit =
    habits.find((h) => h.id === restartModalHabitId) ?? null;

  const unlockedSeedOptions = SEEDS.filter(
    (seed) => seed.starter || snapshot.unlockedSeeds.includes(seed.id),
  );

  const counts = {
    due_today: habits.filter(isHabitDueToday).length,
    growing: habits.filter((h) => h.evaluation.state === "growing").length,
    thirsty: habits.filter((h) => h.evaluation.state === "thirsty").length,
    dying: habits.filter((h) => h.evaluation.state === "dying").length,
    dead: habits.filter((h) => h.evaluation.state === "dead").length,
  };

  const bloomingCount = habits.filter(
    (h) =>
      !h.evaluation.isDead &&
      (h.evaluation.stage === "bloom" ||
        h.evaluation.stage === "fully_grown"),
  ).length;

  const totalActiveStreak = habits.reduce(
    (sum, h) => sum + h.evaluation.streak,
    0,
  );

  const visibleHabits = useMemo(() => {
    const filtered =
      filter === "all"
        ? habits
        : filter === "due_today"
          ? habits.filter(isHabitDueToday)
          : habits.filter((h) => h.evaluation.state === filter);

    return [...filtered].sort((a, b) => {
      if (sortBy === "urgent") {
        const diff = urgencyRank(a) - urgencyRank(b);
        if (diff !== 0) return diff;
        return a.sortOrder - b.sortOrder;
      }
      if (sortBy === "streak") {
        const diff = b.evaluation.streak - a.evaluation.streak;
        if (diff !== 0) return diff;
        return a.sortOrder - b.sortOrder;
      }
      return a.sortOrder - b.sortOrder;
    });
  }, [habits, filter, sortBy]);

  const selectedBedHabit =
    visibleHabits.find((h) => h.id === selectedBedHabitId) ??
    visibleHabits[0] ??
    null;

  const anyRainActive = visibleHabits.some(
    (h) => h.evaluation.rainDayYesterday && !h.evaluation.isDead,
  );

  function startEditingHabit(habit: HabitWithEvaluation) {
    setError(null);
    setConfirmDeleteHabitId(null);
    setEditingHabitId(habit.id);
    setDraftName(habit.name);
    setDraftTargetDays(habit.targetDays);
  }

  function toggleDraftDay(day: number) {
    setDraftTargetDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  }

  function toggleNewTargetDay(day: number) {
    setNewTargetDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  }

  async function refreshSnapshot() {
    const res = await fetch("/api/habits", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to refresh garden.");
    const next = (await res.json()) as GardenSnapshot;
    setSnapshot(next);
  }

  async function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newHabitName.trim();
    if (!trimmed) return;

    setError(null);
    setNotice(null);
    setCreatingHabit(true);
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          plantType: newPlantType,
          targetDays: newTargetDays,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        habit?: HabitWithEvaluation;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not plant new seed.");
        return;
      }
      setShowCreateModal(false);
      setNewHabitName("");
      setNewTargetDays(ALL_DAYS);
      await refreshSnapshot();
      if (data.habit?.id) {
        setSelectedBedHabitId(data.habit.id);
      }
      setNotice(`Planted "${data.habit?.name ?? trimmed}" in your garden!`);
    } catch {
      setError("Network error while planting new seed.");
    } finally {
      setCreatingHabit(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent, habitId: string) {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;

    setError(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          targetDays: draftTargetDays,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update habit.");
        return;
      }
      setEditingHabitId(null);
      await refreshSnapshot();
    } catch {
      setError("Network error while updating habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleDeleteHabit(habitId: string) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not delete habit.");
        return;
      }
      setConfirmDeleteHabitId(null);
      await refreshSnapshot();
    } catch {
      setError("Network error while deleting habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleWater(habitId: string, note?: string) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    const prevStage = habits.find((h) => h.id === habitId)?.evaluation.stage;

    try {
      const res = await fetch(`/api/habits/${habitId}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(note ? { note } : {}),
      });
      const data = (await res.json()) as {
        error?: string;
        habit?: HabitWithEvaluation;
        earnedRainDay?: boolean;
        newlyUnlockedSeeds?: string[];
      };
      if (!res.ok) {
        setError(data.error ?? "Could not water plant.");
        return;
      }
      setSaveModalHabitId(null);
      setNoteComposerHabitId(null);
      setDraftNote("");
      await refreshSnapshot();

      setWaterSplashHabitId(habitId);
      window.setTimeout(() => {
        setWaterSplashHabitId((curr) => (curr === habitId ? null : curr));
      }, 1100);

      const nextStage = data.habit?.evaluation.stage;
      const msgs: string[] = [];
      if (prevStage && nextStage && prevStage !== nextStage) {
        msgs.push(`Grew to ${STAGE_LABELS[nextStage]}!`);
      }
      if (data.earnedRainDay) {
        msgs.push("Earned 1 Rain Day!");
      }
      if (data.newlyUnlockedSeeds && data.newlyUnlockedSeeds.length > 0) {
        const names = data.newlyUnlockedSeeds
          .map((id) => getSeedById(id)?.name ?? id)
          .join(", ");
        msgs.push(`New seed unlocked: ${names}!`);
      }
      if (msgs.length > 0) setNotice(msgs.join(" "));
    } catch {
      setError("Network error while watering plant.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleSaveExistingNote(e: React.FormEvent, habitId: string) {
    e.preventDefault();
    setError(null);
    setBusyHabitId(habitId);
    try {
      const trimmed = draftNote.trim();
      const res = await fetch(`/api/habits/${habitId}/checkin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: trimmed.length > 0 ? trimmed : null }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save note.");
        return;
      }
      setNoteComposerHabitId(null);
      await refreshSnapshot();
    } catch {
      setError("Network error while saving note.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleUndo(habitId: string) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}/checkin`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not undo check-in.");
        return;
      }
      setNoteComposerHabitId(null);
      await refreshSnapshot();
    } catch {
      setError("Network error while undoing check-in.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleUseRainDay(habitId: string) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}/rain-day`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not apply Rain Day.");
        return;
      }
      setSaveModalHabitId(null);
      await refreshSnapshot();
      setNotice("Rain Day applied! Your streak is safe.");
    } catch {
      setError("Network error while applying Rain Day.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleRestart(habitId: string, nextPlantType: PlantType) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}/restart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plantType: nextPlantType }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not restart plant.");
        return;
      }
      setRestartModalHabitId(null);
      await refreshSnapshot();
      setNotice("Fresh seed planted! Ready to grow again.");
    } catch {
      setError("Network error while restarting plant.");
    } finally {
      setBusyHabitId(null);
    }
  }

  function renderHabitCard(habit: HabitWithEvaluation) {
    const { evaluation } = habit;
    const seed = getSeedById(habit.plantType);
    const scheduleLabel = formatScheduleLabel(habit.targetDays);
    const stageProgress = getNextStageInfo(evaluation.stage, evaluation.streak);
    const isBusy = busyHabitId === habit.id;
    const isEditing = editingHabitId === habit.id;
    const isComposingNote = noteComposerHabitId === habit.id;
    const isConfirmingDelete = confirmDeleteHabitId === habit.id;

    const currentStreakDisplay =
      evaluation.isThirsty && evaluation.atRiskStreak > 0
        ? `${evaluation.atRiskStreak}d`
        : `${evaluation.streak}d`;

    const sortedNoteDates = Object.keys(habit.checkInNotes).sort();
    const latestNoteDate = sortedNoteDates[sortedNoteDates.length - 1] ?? null;
    const latestNote =
      habit.todayNote ??
      (latestNoteDate ? habit.checkInNotes[latestNoteDate] : null);

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const dateKey = shiftDateKey(snapshot.todayKey, i - 6);
      const dow = getDateKeyDayOfWeek(dateKey);
      const isBeforeStart = dateKey < evaluation.startDateKey;
      const isWatered = habit.checkInDates.includes(dateKey);
      const isRain = habit.rainDayDates.includes(dateKey);
      const isScheduled = habit.targetDays.includes(dow);
      const isToday = dateKey === snapshot.todayKey;

      let status:
        | "before"
        | "watered"
        | "rain"
        | "rest"
        | "pending"
        | "missed" = "missed";
      if (isBeforeStart) status = "before";
      else if (isWatered) status = "watered";
      else if (isRain) status = "rain";
      else if (!isScheduled) status = "rest";
      else if (isToday) status = "pending";

      return {
        dateKey,
        initial: DAY_INITIAL[dow] ?? "",
        dayName: DAY_SHORT[dow] ?? "",
        status,
      };
    });

    return (
      <article
        key={habit.id}
        className={`grid grid-cols-1 overflow-hidden rounded-2xl border bg-[var(--surface)]/95 shadow-sm backdrop-blur-sm lg:grid-cols-[1.2fr_1fr] ${
          evaluation.isThirsty
            ? "border-amber-500/45"
            : "border-[var(--border)]"
        }`}
      >
        {/* Left Box: Actual Growth Picture with Biome & Weather Scenery */}
        <HabitGardenScene
          plantType={habit.plantType}
          stage={evaluation.stage}
          state={evaluation.state}
          wateredToday={evaluation.wateredToday}
          rainDayProtected={evaluation.rainDayYesterday}
          justWatered={waterSplashHabitId === habit.id}
        />

        {/* Right Box: Clean Stats, Stage Progress, 7-Day Circles & Icon Utilities */}
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
          <div className="space-y-4">
            {/* Title / Inline Editor + Badges */}
            {isEditing ? (
              <form
                onSubmit={(e) => void handleSaveEdit(e, habit.id)}
                className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor={`garden-edit-name-${habit.id}`}
                    className="sr-only"
                  >
                    Habit name
                  </label>
                  <input
                    id={`garden-edit-name-${habit.id}`}
                    type="text"
                    autoFocus
                    required
                    maxLength={80}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="min-w-[160px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-sm font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50 dark:text-slate-950"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingHabitId(null)}
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-medium text-[var(--text-muted)]">
                    Days:
                  </span>
                  {DAY_INITIAL.map((letter, idx) => {
                    const active = draftTargetDays.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDraftDay(idx)}
                        title={DAY_SHORT[idx] ?? ""}
                        className={`h-6 w-6 rounded-full border text-[11px] font-semibold transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-[var(--hero-heading)]">
                    {habit.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
                    {seed?.name ?? habit.plantType} ·{" "}
                    {STAGE_LABELS[evaluation.stage]}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATE_CHIP_CLASSES[evaluation.state]}`}
                  >
                    {STATE_LABELS[evaluation.state]}
                  </span>
                  {evaluation.isRestDayToday ? (
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                      Rest day
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--border)] bg-[var(--bg)]/60 px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                      {scheduleLabel}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Single Unified Metric Bar */}
            <div className="grid grid-cols-3 divide-x divide-[var(--border)]/60 rounded-xl border border-[var(--border)]/70 bg-[var(--bg)]/50 py-2">
              <div className="flex items-center justify-center gap-1.5 px-2 text-xs">
                <span className="text-[var(--text-muted)]">Streak</span>
                <span className="font-bold text-[var(--text)]">
                  {currentStreakDisplay}
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 px-2 text-xs">
                <span className="text-[var(--text-muted)]">Best</span>
                <span className="font-bold text-[var(--text)]">
                  {habit.bestStreak}d
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 px-2 text-xs">
                <span className="text-[var(--text-muted)]">Rain days</span>
                <span className="font-bold text-[var(--text)]">
                  {evaluation.rainDaysAvailable}
                </span>
              </div>
            </div>

            {/* Progress bar toward next growth stage */}
            {!evaluation.isDead && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-muted)]">
                    {stageProgress.nextLabel
                      ? `Next: ${stageProgress.nextLabel}`
                      : "Max growth reached"}
                  </span>
                  <span className="font-semibold text-[var(--text)]">
                    {stageProgress.nextLabel
                      ? `${stageProgress.remaining} day${stageProgress.remaining === 1 ? "" : "s"} left`
                      : "30+ day bloom"}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                    style={{ width: `${stageProgress.pct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Compact Last 7 Days Row with circular pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Last 7 days
              </span>
              <div className="flex items-center gap-1.5">
                {last7Days.map((d) => {
                  const dotStyle =
                    d.status === "watered"
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : d.status === "rain"
                        ? "border-sky-500 bg-sky-500 text-white"
                        : d.status === "rest"
                          ? "border-dashed border-[var(--border)] bg-[var(--bg)]/40 text-[var(--text-muted)]"
                          : d.status === "pending"
                            ? "border-[var(--accent)] bg-[var(--bg)] text-[var(--text)]"
                            : d.status === "before"
                              ? "border-transparent bg-[var(--surface-muted)]/40 text-[var(--text-muted)]/40"
                              : "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300";

                  const statusText =
                    d.status === "watered"
                      ? "Watered"
                      : d.status === "rain"
                        ? "Rain day"
                        : d.status === "rest"
                          ? "Rest day"
                          : d.status === "pending"
                            ? "Due today"
                            : d.status === "before"
                              ? "Not planted yet"
                              : "Missed";

                  return (
                    <div
                      key={d.dateKey}
                      title={`${d.dayName} (${d.dateKey}): ${statusText}`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold ${dotStyle}`}
                    >
                      {d.initial}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Urgent alert */}
            {evaluation.isThirsty && evaluation.diesInDays !== null && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-[var(--warning)]">
                Missed last scheduled day — dies in {evaluation.diesInDays} day
                {evaluation.diesInDays === 1 ? "" : "s"}
              </p>
            )}

            {evaluation.isDead && (
              <p className="rounded-lg border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-2.5 py-1.5 text-xs font-semibold text-[var(--danger)]">
                This plant withered after more than 7 days without water.
              </p>
            )}

            {/* Saved note display */}
            {latestNote && !evaluation.isDead && !isComposingNote && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)]/70 bg-[var(--bg)]/50 px-2.5 py-1 text-xs">
                <p className="truncate italic text-[var(--text-muted)]">
                  {habit.todayNote ? "Today: " : "Latest: "}
                  <span className="text-[var(--text)]">
                    &ldquo;{latestNote}&rdquo;
                  </span>
                </p>
                {evaluation.wateredToday && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setDraftNote(habit.todayNote ?? "");
                      setNoteComposerHabitId(habit.id);
                    }}
                    className="shrink-0 text-[11px] font-medium text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text)] hover:underline"
                  >
                    Edit note
                  </button>
                )}
              </div>
            )}

            {/* Collapsible 1-line check-in note composer */}
            {isComposingNote && !evaluation.isDead && (
              <form
                onSubmit={(e) => {
                  if (evaluation.wateredToday) {
                    void handleSaveExistingNote(e, habit.id);
                  } else {
                    e.preventDefault();
                    void handleWater(habit.id, draftNote.trim() || undefined);
                  }
                }}
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)]/70 px-2.5 py-1.5"
              >
                <label htmlFor={`garden-note-${habit.id}`} className="sr-only">
                  Check-in note
                </label>
                <input
                  id={`garden-note-${habit.id}`}
                  type="text"
                  autoFocus
                  maxLength={200}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Quick 1-line note..."
                  className="min-w-[140px] flex-1 bg-transparent text-xs text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50 dark:text-slate-950"
                >
                  {evaluation.wateredToday ? "Save" : "Water & save"}
                </button>
                <button
                  type="button"
                  onClick={() => setNoteComposerHabitId(null)}
                  className="rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>

          {/* Clean Two-Tier Footer: Primary Care on Left, Compact Icon Utilities on Right */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/50 pt-3.5">
            <div className="flex items-center gap-2">
              {evaluation.isDead ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setRestartModalHabitId(habit.id)}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 dark:text-slate-950"
                >
                  Restart with fresh seed
                </button>
              ) : evaluation.isThirsty ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setSaveModalHabitId(habit.id)}
                  className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
                >
                  Save it
                </button>
              ) : evaluation.wateredToday ? (
                <>
                  <span className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Watered today
                  </span>
                  {!habit.todayNote && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setDraftNote("");
                        setNoteComposerHabitId((prev) =>
                          prev === habit.id ? null : habit.id,
                        );
                      }}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)] disabled:opacity-50"
                    >
                      + Note
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleWater(
                        habit.id,
                        isComposingNote && draftNote.trim()
                          ? draftNote.trim()
                          : undefined,
                      )
                    }
                    className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 dark:text-slate-950"
                  >
                    {evaluation.isRestDayToday ? "Water early" : "Water today"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setDraftNote("");
                      setNoteComposerHabitId((prev) =>
                        prev === habit.id ? null : habit.id,
                      );
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      isComposingNote
                        ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                        : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    + Note
                  </button>
                </>
              )}
            </div>

            {/* Compact icon utility actions */}
            <div className="flex items-center gap-1">
              {evaluation.wateredToday && !evaluation.isDead && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleUndo(habit.id)}
                  title="Undo today's check-in"
                  aria-label={`Undo check-in for ${habit.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <path d="M9 14 4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                  </svg>
                </button>
              )}

              <Link
                href={`/month?habitId=${encodeURIComponent(habit.id)}`}
                title="View monthly calendar"
                aria-label={`View monthly calendar for ${habit.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <rect width="18" height="18" x="3" y="4" rx="2" />
                  <path d="M16 2v4" />
                  <path d="M8 2v4" />
                  <path d="M3 10h18" />
                </svg>
              </Link>

              {!isEditing && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => startEditingHabit(habit)}
                  title="Edit habit & schedule"
                  aria-label={`Edit ${habit.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
              )}

              {isConfirmingDelete ? (
                <div className="flex items-center gap-1 pl-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeleteHabit(habit.id)}
                    className="rounded-lg bg-[var(--danger)] px-2.5 py-1 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteHabitId(null)}
                    title="Cancel delete"
                    aria-label="Cancel delete"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteHabitId(habit.id)}
                  title="Delete habit"
                  aria-label={`Delete ${habit.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--danger)]/80 transition hover:bg-[var(--danger)]/10 hover:text-[var(--danger)] focus:outline-none focus:ring-2 focus:ring-[var(--danger)] disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    <line x1="10" x2="10" y1="11" y2="17" />
                    <line x1="14" x2="14" y1="11" y2="17" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Vitality Summary + View Switch + Quick Plant Seed + Filters */}
      <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/92 p-5 shadow-sm backdrop-blur-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--hero-heading)]">
              Garden
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Live terrarium view of every habit plant at its current growth
              stage and health state.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Total", value: habits.length },
                { label: "Thriving", value: counts.growing },
                { label: "Blooming", value: bloomingCount },
                { label: "Streak days", value: totalActiveStreak },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/65 px-3 py-1.5 text-center"
                >
                  <p className="text-base font-bold text-[var(--hero-heading)]">
                    {stat.value}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cta)] px-4 py-2.5 text-xs font-bold text-[var(--cta-fg)] shadow-sm transition hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0"
              >
                <path d="M10 4.5v11M4.5 10h11" />
              </svg>
              
              <span>Plant seed</span>
            </button>
          </div>
        </div>

        {/* Filter pills + View toggle + Sort dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)]/60 pt-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter plants by state"
          >
            {(
              [
                { key: "all", label: "All", count: habits.length },
                {
                  key: "due_today",
                  label: "Due today",
                  count: counts.due_today,
                },
                {
                  key: "growing",
                  label: STATE_LABELS.growing,
                  count: counts.growing,
                },
                {
                  key: "thirsty",
                  label: STATE_LABELS.thirsty,
                  count: counts.thirsty,
                },
                {
                  key: "dying",
                  label: STATE_LABELS.dying,
                  count: counts.dying,
                },
                {
                  key: "dead",
                  label: STATE_LABELS.dead,
                  count: counts.dead,
                },
              ] as const
            ).map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                      : item.key === "due_today" && item.count > 0
                        ? "border-[var(--cta)]/60 bg-[var(--cta)]/10 text-[var(--hero-heading)] hover:bg-[var(--cta)]/20"
                        : "border-[var(--border)] bg-[var(--bg)]/70 text-[var(--text)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  {item.label} ({item.count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Cards / Garden Bed toggle */}
            {habits.length > 0 && (
              <div
                role="group"
                aria-label="Garden layout view"
                className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    viewMode === "cards"
                      ? "bg-[var(--accent)] text-white dark:text-slate-950"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("bed")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    viewMode === "bed"
                      ? "bg-[var(--accent)] text-white dark:text-slate-950"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Garden Bed
                </button>
              </div>
            )}

            {habits.length > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
                <label
                  htmlFor="garden-sort-select"
                  className="font-medium text-[var(--text-muted)]"
                >
                  Sort:
                </label>
                <select
                  id="garden-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                >
                  <option value="urgent">Needs care first</option>
                  <option value="custom">Custom garden order</option>
                  <option value="streak">Highest streak</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          {notice}
        </div>
      )}

      {habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-base font-medium">No plants in your garden yet</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Click{" "}
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
            >
              + Plant seed
            </button>{" "}
            above to start growing your first habit.
          </p>
        </div>
      ) : visibleHabits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No plants match the &ldquo;
            {filter === "due_today" ? "Due today" : filter}&rdquo; filter right
            now.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-2 text-xs font-semibold text-[var(--accent)] underline underline-offset-2"
          >
            Show all plants
          </button>
        </div>
      ) : viewMode === "bed" ? (
        <div className="space-y-5">
          {/* Panoramic Full Garden Bed Meadow */}
          <section
            aria-label="Panoramic Garden Bed"
            className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#141d18] shadow-sm"
          >
            {/* Panoramic scenic backdrop */}
            <svg
              viewBox="0 0 1200 300"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient id="bedSkyDark" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={anyRainActive ? "#233245" : "#353347"}
                  />
                  <stop
                    offset="58%"
                    stopColor={anyRainActive ? "#314459" : "#49455c"}
                  />
                  <stop
                    offset="100%"
                    stopColor={anyRainActive ? "#243445" : "#312f40"}
                  />
                </linearGradient>
                <linearGradient id="bedSkyLight" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={anyRainActive ? "#b9cedc" : "#badec9"}
                  />
                  <stop
                    offset="60%"
                    stopColor={anyRainActive ? "#d8e5ee" : "#e1efe4"}
                  />
                  <stop
                    offset="100%"
                    stopColor={anyRainActive ? "#c7dae6" : "#cde2d3"}
                  />
                </linearGradient>
              </defs>

              <rect
                width="1200"
                height="300"
                fill="url(#bedSkyDark)"
                className="theme-show-dark"
              />
              <rect
                width="1200"
                height="300"
                fill="url(#bedSkyLight)"
                className="theme-show-light"
              />

              {/* Stars & fireflies (dark) / warm sun (light) */}
              <g className="theme-show-dark">
                {[110, 290, 480, 710, 920, 1090].map((cx, i) => (
                  <circle
                    key={cx}
                    cx={cx}
                    cy={24 + (i % 3) * 14}
                    r={i % 2 === 0 ? 1.4 : 1}
                    fill="#e2e8f0"
                    opacity="0.5"
                  />
                ))}
                {!anyRainActive &&
                  [220, 460, 740, 980].map((cx, i) => (
                    <circle
                      key={cx}
                      cx={cx}
                      cy={95 + (i % 2) * 26}
                      r="2.2"
                      fill="#fde047"
                      opacity="0.72"
                    />
                  ))}
              </g>
              {!anyRainActive && (
                <g className="theme-show-light">
                  <circle cx="1060" cy="48" r="26" fill="#fde047" opacity="0.7" />
                  <circle cx="1060" cy="48" r="52" fill="#fef08a" opacity="0.28" />
                </g>
              )}

              {/* Distant rolling hills */}
              <path
                d="M 0 128 Q 160 88 340 118 Q 560 144 760 92 Q 980 62 1200 106 L 1200 190 L 0 190 Z"
                className="theme-show-dark"
                fill="#484659"
              />
              <path
                d="M 0 128 Q 160 88 340 118 Q 560 144 760 92 Q 980 62 1200 106 L 1200 190 L 0 190 Z"
                className="theme-show-light"
                fill="#a8cbb4"
              />

              {/* Continuous garden hedgerow */}
              <path
                d="M -10 205 L -10 154 Q 65 130 140 152 Q 225 126 310 152 Q 400 128 490 152 Q 585 126 680 152 Q 775 128 870 152 Q 965 126 1060 152 Q 1135 132 1210 152 L 1210 205 Z"
                className="theme-show-dark"
                fill="#2b4234"
              />
              <path
                d="M -10 205 L -10 154 Q 65 130 140 152 Q 225 126 310 152 Q 400 128 490 152 Q 585 126 680 152 Q 775 128 870 152 Q 965 126 1060 152 Q 1135 132 1210 152 L 1210 205 Z"
                className="theme-show-light"
                fill="#629472"
              />

              {/* Wide soil terrace */}
              <rect
                x="0"
                y="194"
                width="1200"
                height="14"
                className="theme-show-dark"
                fill="#403126"
              />
              <rect
                x="0"
                y="194"
                width="1200"
                height="14"
                className="theme-show-light"
                fill="#7c5b43"
              />
              <rect
                x="0"
                y="206"
                width="1200"
                height="94"
                className="theme-show-dark"
                fill="#2f2219"
              />
              <rect
                x="0"
                y="206"
                width="1200"
                height="94"
                className="theme-show-light"
                fill="#664a36"
              />

              {/* Subtle panoramic rainfall if any plant is Rain-Day protected */}
              {anyRainActive && (
                <g stroke="#bae6fd" strokeWidth="1.4" strokeLinecap="round">
                  {[
                    120, 240, 360, 480, 600, 720, 840, 960, 1080, 180, 420, 660,
                    900,
                  ].map((x, idx) => (
                    <line
                      key={x}
                      x1={x}
                      y1={42 + (idx % 3) * 24}
                      x2={x - 5}
                      y2={58 + (idx % 3) * 24}
                      className="animate-garden-rain"
                      style={{ animationDelay: `${(idx % 5) * 0.22}s` }}
                    />
                  ))}
                </g>
              )}
            </svg>

            {/* Header strip inside panoramic bed */}
            <div className="relative z-10 flex items-center justify-between px-4 pt-3.5">
              <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                Full Garden Bed · {visibleHabits.length} plant
                {visibleHabits.length === 1 ? "" : "s"}
              </span>
              <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-sm">
                Click any plant to care for it below
              </span>
            </div>

            {/* Side-by-side interactive plants */}
            <div className="relative z-10 overflow-x-auto px-4 pb-5 pt-6">
              <div className="mx-auto flex min-w-max items-end justify-around gap-4 sm:gap-7">
                {visibleHabits.map((habit) => {
                  const { evaluation } = habit;
                  const isSelected = selectedBedHabit?.id === habit.id;
                  const isDry =
                    evaluation.isThirsty ||
                    evaluation.state === "dying" ||
                    evaluation.isDead;
                  const isLotus = habit.plantType === "lotus";
                  const isCactus = habit.plantType === "cactus";
                  const isSakuraBlooming =
                    habit.plantType === "sakura" &&
                    !evaluation.isDead &&
                    (evaluation.stage === "bud" ||
                      evaluation.stage === "bloom" ||
                      evaluation.stage === "fully_grown");

                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => setSelectedBedHabitId(habit.id)}
                      className={`group relative flex w-32 flex-col items-center rounded-2xl px-2 pb-2 pt-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)] ${
                        isSelected
                          ? "bg-white/10 ring-2 ring-[var(--cta)]/80 backdrop-blur-[2px]"
                          : "hover:bg-white/5"
                      }`}
                    >
                      {/* Watering splash inside panoramic bed */}
                      {waterSplashHabitId === habit.id && (
                        <span
                          aria-hidden="true"
                          className="animate-water-ring pointer-events-none absolute top-10 h-16 w-16 rounded-full border-2 border-sky-400/80"
                        />
                      )}

                      {/* Status indicator pill */}
                      <span
                        className={`mb-1 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
                          evaluation.isDead
                            ? "bg-stone-900/75 text-stone-300"
                            : evaluation.isThirsty
                              ? "bg-amber-600/85 text-white"
                              : evaluation.wateredToday
                                ? "bg-emerald-600/80 text-white"
                                : "bg-black/55 text-white/90"
                        }`}
                      >
                        {evaluation.isDead
                          ? "Dead"
                          : evaluation.isThirsty
                            ? "Needs care"
                            : evaluation.wateredToday
                              ? `${evaluation.streak}d · Watered`
                              : `${evaluation.streak}d`}
                      </span>

                      {/* Plant + Biome patch */}
                      <div className="relative flex h-28 w-28 items-end justify-center">
                        {/* Biome ground patch */}
                        <div
                          aria-hidden="true"
                          className={`absolute bottom-1 h-4 w-20 rounded-full ${
                            isLotus
                              ? "bg-cyan-700/85 ring-2 ring-cyan-300/40"
                              : isCactus
                                ? "bg-amber-700/85"
                                : isDry
                                  ? "bg-amber-900/80"
                                  : "bg-[#4f3626]"
                          }`}
                        />

                        {isSakuraBlooming && (
                          <span
                            aria-hidden="true"
                            className="animate-sakura-petal pointer-events-none absolute right-4 top-4 h-1.5 w-2.5 rounded-full bg-pink-200"
                          />
                        )}

                        <div
                          className={
                            !isDry && !evaluation.isDead
                              ? "animate-garden-sway relative z-10 h-28 w-28 origin-bottom"
                              : "relative z-10 h-28 w-28"
                          }
                        >
                          <Plant
                            plantType={habit.plantType}
                            stage={evaluation.stage}
                            state={evaluation.state}
                            showMound={false}
                            className="h-full w-full"
                          />
                        </div>
                      </div>

                      {/* Name & stage */}
                      <span className="mt-1.5 w-full truncate rounded-full bg-black/55 px-2.5 py-0.5 text-center text-xs font-semibold text-white backdrop-blur-sm">
                        {habit.name}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium text-white/75">
                        {STAGE_LABELS[evaluation.stage]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Selected Plant Full Care Card below the panoramic meadow */}
          {selectedBedHabit && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Selected plant controls
              </p>
              {renderHabitCard(selectedBedHabit)}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {visibleHabits.map((habit) => renderHabitCard(habit))}
        </div>
      )}

      {/* Quick "+ Plant seed" Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-plant-seed-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !creatingHabit) {
              setShowCreateModal(false);
            }
          }}
        >
          <form
            onSubmit={handleCreateHabit}
            className="w-full max-w-md space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="quick-plant-seed-title"
                  className="text-lg font-bold tracking-tight text-[var(--hero-heading)]"
                >
                  Plant a new seed
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Add a habit directly into your garden.
                </p>
              </div>
              <button
                type="button"
                disabled={creatingHabit}
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <div>
              <label
                htmlFor="quick-habit-name"
                className="block text-xs font-semibold text-[var(--text-muted)]"
              >
                Habit name
              </label>
              <input
                id="quick-habit-name"
                type="text"
                autoFocus
                required
                maxLength={80}
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                placeholder="e.g. Workout, Read 20 pages, 10k steps"
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--cta)] focus:outline-none focus:ring-2 focus:ring-[var(--cta)]/50"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Schedule
                </span>
                <div className="flex gap-1.5">
                  {[
                    { label: "Daily", days: ALL_DAYS },
                    { label: "Weekdays", days: WEEKDAYS },
                    { label: "Weekends", days: WEEKENDS },
                  ].map((preset) => {
                    const active = sameDays(newTargetDays, preset.days);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setNewTargetDays([...preset.days])}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {DAY_INITIAL.map((letter, idx) => {
                  const active = newTargetDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleNewTargetDay(idx)}
                      title={DAY_SHORT[idx] ?? ""}
                      aria-pressed={active}
                      className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--text-muted)]">
                Choose seed
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {unlockedSeedOptions.map((seed) => {
                  const active = newPlantType === seed.id;
                  return (
                    <button
                      key={seed.id}
                      type="button"
                      onClick={() => setNewPlantType(seed.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {seed.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border)]/60 pt-4">
              <button
                type="button"
                disabled={creatingHabit}
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingHabit || !newHabitName.trim()}
                className="rounded-xl bg-[var(--cta)] px-5 py-2 text-xs font-bold text-[var(--cta-fg)] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                {creatingHabit ? "Planting..." : "Plant seed"}
              </button>
            </div>
          </form>
        </div>
      )}

      {saveModalHabit && (
        <SaveThirstyModal
          habit={saveModalHabit}
          busy={busyHabitId === saveModalHabit.id}
          onUseRainDay={handleUseRainDay}
          onWaterToday={(id) => handleWater(id)}
          onClose={() => setSaveModalHabitId(null)}
        />
      )}

      {restartModalHabit && (
        <RestartHabitModal
          habit={restartModalHabit}
          unlockedSeeds={snapshot.unlockedSeeds}
          busy={busyHabitId === restartModalHabit.id}
          onRestart={handleRestart}
          onClose={() => setRestartModalHabitId(null)}
        />
      )}
    </div>
  );
}