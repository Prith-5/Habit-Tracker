"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  HIBISCUS_STREAK_THRESHOLD,
  LOTUS_CHECKIN_THRESHOLD,
  SEEDS,
  STAGE_LABELS,
  getSeedById,
  type PlantStage,
  type PlantType,
} from "@/lib/game";
import type { GardenSnapshot, HabitWithEvaluation } from "@/lib/db/habits";
import { HabitCard } from "./HabitCard";
import { HabitPlantPreview } from "./HabitPlantPreview";
import { PlantPicker } from "./PlantPicker";
import { RestartHabitModal } from "./RestartHabitModal";
import { SaveThirstyModal } from "./SaveThirstyModal";

interface TodayViewProps {
  initialSnapshot: GardenSnapshot;
  initialUserName?: string | null;
}

type StatusFilter = "all" | "needs_water" | "at_risk" | "watered";
type SortMode = "urgent" | "custom";

const SUGGESTED_HABITS = [
  "Workout",
  "Read for 30 minutes",
  "Drink 8 glasses of water",
  "Sleep for 8 hours",
  "10k steps",
  "Productive hour",
] as const;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_INITIAL = ["S", "M", "T", "W", "T", "F", "S"] as const;

function formatGardenHeading(name: string): string {
  return name.trim() || "Today's Garden";
}

function sameDays(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function urgencyRank(h: HabitWithEvaluation): number {
  if (h.evaluation.state === "dying") return 0;
  if (h.evaluation.state === "thirsty") return 1;
  if (h.evaluation.isDead) return 3;
  return 2;
}

export function TodayView({
  initialSnapshot,
  initialUserName = null,
}: TodayViewProps) {
  const [snapshot, setSnapshot] = useState<GardenSnapshot>(initialSnapshot);
  const [displayName, setDisplayName] = useState(initialUserName ?? "");
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [name, setName] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [plantType, setPlantType] = useState<PlantType>("sunflower");
  const [targetDays, setTargetDays] = useState<number[]>(ALL_DAYS);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("urgent");
  const [draggedHabitId, setDraggedHabitId] = useState<string | null>(null);
  const [dragOverHabitId, setDragOverHabitId] = useState<string | null>(null);

  const [waterSplashHabitId, setWaterSplashHabitId] = useState<string | null>(
    null,
  );
  const [leveledUp, setLeveledUp] = useState<{
    habitId: string;
    stage: PlantStage;
  } | null>(null);

  const [busyHabitId, setBusyHabitId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveModalHabitId, setSaveModalHabitId] = useState<string | null>(null);
  const [restartModalHabitId, setRestartModalHabitId] = useState<string | null>(
    null,
  );

  const habitInputWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        habitInputWrapperRef.current &&
        !habitInputWrapperRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const saveModalHabit =
    snapshot.habits.find((h) => h.id === saveModalHabitId) ?? null;
  const restartModalHabit =
    snapshot.habits.find((h) => h.id === restartModalHabitId) ?? null;

  const wateredCount = snapshot.habits.filter(
    (h) => h.evaluation.wateredToday,
  ).length;
  const scheduledTodayCount = snapshot.habits.filter(
    (h) =>
      !h.evaluation.isDead &&
      (h.evaluation.isScheduledToday ||
        h.evaluation.wateredToday ||
        h.evaluation.isThirsty),
  ).length;
  const totalCount = snapshot.habits.length;
  const progressDenominator =
    scheduledTodayCount > 0 ? scheduledTodayCount : totalCount;
  const progressPct =
    progressDenominator > 0
      ? Math.min(100, Math.round((wateredCount / progressDenominator) * 100))
      : 0;

  const hasUrgentHabits = snapshot.habits.some((h) => h.evaluation.isThirsty);
  const allWateredToday =
    scheduledTodayCount > 0 &&
    wateredCount >= scheduledTodayCount &&
    !hasUrgentHabits;

  // Next-unlock & Rain Day milestones
  const lotusUnlocked = snapshot.unlockedSeeds.includes("lotus");
  const hibiscusUnlocked = snapshot.unlockedSeeds.includes("hibiscus");
  const lotusRemaining = Math.max(
    0,
    LOTUS_CHECKIN_THRESHOLD - snapshot.totalCheckIns,
  );
  const maxBestStreak = snapshot.habits.reduce(
    (max, h) => Math.max(max, h.bestStreak, h.evaluation.streak),
    0,
  );
  const hibiscusRemaining = Math.max(
    0,
    HIBISCUS_STREAK_THRESHOLD - maxBestStreak,
  );

  const closestRainDay = useMemo(() => {
    const alive = snapshot.habits.filter((h) => !h.evaluation.isDead);
    if (alive.length === 0) return null;
    let best: { habitName: string; daysLeft: number } | null = null;
    for (const h of alive) {
      const daysLeft = 7 - (h.evaluation.streak % 7);
      if (!best || daysLeft < best.daysLeft) {
        best = { habitName: h.name, daysLeft };
      }
    }
    return best;
  }, [snapshot.habits]);

  // Filter counts
  const filterCounts = useMemo(() => {
    let needsWater = 0;
    let atRisk = 0;
    let watered = 0;
    for (const h of snapshot.habits) {
      if (h.evaluation.wateredToday) watered += 1;
      if (h.evaluation.isThirsty || h.evaluation.isDead) atRisk += 1;
      if (
        !h.evaluation.isDead &&
        !h.evaluation.wateredToday &&
        (h.evaluation.isScheduledToday || h.evaluation.isThirsty)
      ) {
        needsWater += 1;
      }
    }
    return {
      all: snapshot.habits.length,
      needs_water: needsWater,
      at_risk: atRisk,
      watered,
    };
  }, [snapshot.habits]);

  const displayedHabits = useMemo(() => {
    const filtered = snapshot.habits.filter((h) => {
      if (statusFilter === "watered") return h.evaluation.wateredToday;
      if (statusFilter === "at_risk") {
        return h.evaluation.isThirsty || h.evaluation.isDead;
      }
      if (statusFilter === "needs_water") {
        return (
          !h.evaluation.isDead &&
          !h.evaluation.wateredToday &&
          (h.evaluation.isScheduledToday || h.evaluation.isThirsty)
        );
      }
      return true;
    });

    if (sortMode === "urgent") {
      return [...filtered].sort((a, b) => {
        const diff = urgencyRank(a) - urgencyRank(b);
        if (diff !== 0) return diff;
        return a.sortOrder - b.sortOrder;
      });
    }
    return filtered;
  }, [snapshot.habits, statusFilter, sortMode]);

  const unlockedSeedOptions = SEEDS.filter(
    (seed) => seed.starter || snapshot.unlockedSeeds.includes(seed.id),
  );

  const trimmedQuery = name.trim().toLowerCase();
  const isExactPreset = SUGGESTED_HABITS.some(
    (item) => item.toLowerCase() === trimmedQuery,
  );
  const filteredSuggestions =
    !trimmedQuery || isExactPreset
      ? SUGGESTED_HABITS
      : SUGGESTED_HABITS.filter((item) =>
          item.toLowerCase().includes(trimmedQuery),
        );

  function toggleNewTargetDay(day: number) {
    setTargetDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  }

  function startEditingName() {
    setError(null);
    setDraftName(displayName);
    setEditingName(true);
  }

  function cancelEditingName() {
    setEditingName(false);
    setDraftName("");
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavingName(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName }),
      });
      const text = await res.text();
      let data: { error?: string; name?: string | null } = {};
      try {
        data = text ? (JSON.parse(text) as typeof data) : {};
      } catch {
        setError(`Server returned ${res.status} (${res.statusText}).`);
        return;
      }
      if (!res.ok) {
        setError(data.error ?? `Could not update name (${res.status}).`);
        return;
      }
      setDisplayName(data.name ?? "");
      setEditingName(false);
    } catch {
      setError("Network error while saving name.");
    } finally {
      setSavingName(false);
    }
  }

  async function refreshSnapshot() {
    const res = await fetch("/api/habits", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to refresh habits.");
    const next = (await res.json()) as GardenSnapshot;
    setSnapshot(next);
  }

  async function persistHabitOrder(reordered: HabitWithEvaluation[]) {
    const withSortOrder = reordered.map((h, idx) => ({
      ...h,
      sortOrder: idx,
    }));
    setSortMode("custom");
    setSnapshot((prev) => ({ ...prev, habits: withSortOrder }));
    try {
      const res = await fetch("/api/habits/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: withSortOrder.map((h) => h.id) }),
      });
      if (!res.ok) {
        setError("Could not save habit order.");
        await refreshSnapshot();
      }
    } catch {
      setError("Network error while saving habit order.");
      await refreshSnapshot();
    }
  }

  function handleMoveHabit(habitId: string, direction: -1 | 1) {
    const currentList =
      sortMode === "urgent"
        ? [...snapshot.habits].sort(
            (a, b) =>
              urgencyRank(a) - urgencyRank(b) || a.sortOrder - b.sortOrder,
          )
        : [...snapshot.habits];

    const idx = currentList.findIndex((h) => h.id === habitId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= currentList.length) return;

    const next = [...currentList];
    const [moved] = next.splice(idx, 1);
    if (!moved) return;
    next.splice(targetIdx, 0, moved);
    void persistHabitOrder(next);
  }

  function handleDropHabit(targetHabitId: string) {
    if (!draggedHabitId || draggedHabitId === targetHabitId) {
      setDraggedHabitId(null);
      setDragOverHabitId(null);
      return;
    }

    const currentList =
      sortMode === "urgent"
        ? [...snapshot.habits].sort(
            (a, b) =>
              urgencyRank(a) - urgencyRank(b) || a.sortOrder - b.sortOrder,
          )
        : [...snapshot.habits];

    const fromIdx = currentList.findIndex((h) => h.id === draggedHabitId);
    const toIdx = currentList.findIndex((h) => h.id === targetHabitId);
    if (fromIdx < 0 || toIdx < 0) return;

    const next = [...currentList];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);

    setDraggedHabitId(null);
    setDragOverHabitId(null);
    void persistHabitOrder(next);
  }

  async function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setShowSuggestions(false);
    setCreating(true);
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, plantType, targetDays }),
      });
      const data = (await res.json()) as {
        error?: string;
        habit?: HabitWithEvaluation;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not create habit.");
        return;
      }
      setName("");
      setTargetDays(ALL_DAYS);
      await refreshSnapshot();
      setNotice(`Planted "${data.habit?.name ?? "new habit"}".`);
    } catch {
      setError("Network error while creating habit.");
    } finally {
      setCreating(false);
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
        setError(data.error ?? "Could not use rain day.");
        return;
      }
      setSaveModalHabitId(null);
      await refreshSnapshot();
      setNotice(
        "Rain day applied! Your missed scheduled day is covered and your streak is safe.",
      );
    } catch {
      setError("Network error while using rain day.");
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
        setError(data.error ?? "Could not restart habit.");
        return;
      }
      setRestartModalHabitId(null);
      await refreshSnapshot();
      setNotice("Planted a fresh seed! Ready to grow again.");
    } catch {
      setError("Network error while restarting habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleWater(habitId: string, note?: string) {
    setError(null);
    setNotice(null);
    setBusyHabitId(habitId);
    const prevStage = snapshot.habits.find((h) => h.id === habitId)?.evaluation
      .stage;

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
        setError(data.error ?? "Could not water habit.");
        return;
      }
      setSaveModalHabitId(null);
      await refreshSnapshot();

      // Trigger watering splash micro-feedback
      setWaterSplashHabitId(habitId);
      window.setTimeout(() => {
        setWaterSplashHabitId((curr) => (curr === habitId ? null : curr));
      }, 1100);

      // Highlight newly reached growth stage if leveled up
      const nextStage = data.habit?.evaluation.stage;
      const messages: string[] = [];
      if (prevStage && nextStage && nextStage !== prevStage) {
        setLeveledUp({ habitId, stage: nextStage });
        window.setTimeout(() => {
          setLeveledUp((curr) => (curr?.habitId === habitId ? null : curr));
        }, 3200);
        messages.push(`Grew to ${STAGE_LABELS[nextStage]}!`);
      }
      if (data.earnedRainDay) {
        messages.push("Streak milestone reached: earned 1 rain day!");
      }
      if (data.newlyUnlockedSeeds && data.newlyUnlockedSeeds.length > 0) {
        const names = data.newlyUnlockedSeeds
          .map((id) => getSeedById(id)?.name ?? id)
          .join(", ");
        messages.push(`New seed unlocked: ${names}!`);
      }
      if (messages.length > 0) {
        setNotice(messages.join(" "));
      }
    } catch {
      setError("Network error while watering habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleUpdateNote(habitId: string, note: string | null) {
    setError(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}/checkin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save note.");
        return;
      }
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
      await refreshSnapshot();
    } catch {
      setError("Network error while undoing check-in.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleUpdateHabit(
    habitId: string,
    patch: { name?: string; targetDays?: number[] },
  ) {
    setError(null);
    setBusyHabitId(habitId);
    try {
      const res = await fetch(`/api/habits/${habitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update habit.");
        return;
      }
      await refreshSnapshot();
    } catch {
      setError("Network error while updating habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  async function handleDelete(habitId: string) {
    setError(null);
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
      await refreshSnapshot();
    } catch {
      setError("Network error while deleting habit.");
    } finally {
      setBusyHabitId(null);
    }
  }

  const canReorderCards = statusFilter === "all" && snapshot.habits.length > 1;

  return (
    <div className="space-y-6">
      {/* Header card with 100% watered celebration & milestone strip */}
      <div
        className={`space-y-4 rounded-2xl border p-5 shadow-sm backdrop-blur-sm transition-all ${
          allWateredToday
            ? "border-emerald-500/60 bg-gradient-to-r from-[var(--surface)]/95 via-emerald-500/[0.08] to-amber-500/[0.08] ring-2 ring-emerald-500/20"
            : "border-[var(--border)] bg-[var(--surface)]/92"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {snapshot.todayKey} · {snapshot.timezone}
            </p>

            {editingName ? (
              <form
                onSubmit={handleSaveName}
                className="mt-1 flex flex-wrap items-center gap-2"
              >
                <label htmlFor="garden-owner-name" className="sr-only">
                  Your name
                </label>
                <input
                  id="garden-owner-name"
                  type="text"
                  autoFocus
                  maxLength={50}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      cancelEditingName();
                    }
                  }}
                  placeholder="Enter your name"
                  className="w-52 rounded-lg border border-[var(--cta)] bg-[var(--bg)] px-3 py-1 text-lg font-bold text-[var(--hero-heading)] focus:outline-none focus:ring-2 focus:ring-[var(--cta)]/50"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="cursor-pointer rounded-lg bg-[var(--cta)] px-3 py-1.5 text-xs font-bold text-[var(--cta-fg)] transition hover:brightness-105 disabled:opacity-50"
                >
                  {savingName ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={cancelEditingName}
                  disabled={savingName}
                  className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={startEditingName}
                  title="Click to edit your name"
                  className="group inline-flex cursor-pointer items-center gap-2 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)]"
                >
                  <h1 className="text-2xl font-bold tracking-tight text-[var(--hero-heading)] transition group-hover:opacity-85">
                    {formatGardenHeading(displayName)}
                  </h1>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/60 text-[var(--text-muted)] transition group-hover:border-[var(--cta)]/60 group-hover:text-[var(--text)]"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-3.5 w-3.5"
                    >
                      <path d="m5.433 13.917 1.262-3.155A4 4 0 0 1 7.58 9.42l6.92-6.918a2.121 2.121 0 0 1 3 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 0 1-.65-.65Z" />
                      <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0 0 10 3H4.75A2.75 2.75 0 0 0 2 5.75v9.5A2.75 2.75 0 0 0 4.75 18h9.5A2.75 2.75 0 0 0 17 15.25V10a.75.75 0 0 0-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5Z" />
                    </svg>
                  </span>
                </button>
              </div>
            )}

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {scheduledTodayCount === 0 && totalCount > 0
                ? "Scheduled rest day — water early if you'd like bonus growth"
                : `${wateredCount} of ${progressDenominator} watered${
                    scheduledTodayCount < totalCount
                      ? ` (${totalCount - scheduledTodayCount} on rest day)`
                      : ""
                  }`}
            </p>
          </div>

          <div className="w-full sm:w-72">
            {allWateredToday ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                <span>All plants watered — your garden is thriving today</span>
                <span className="shrink-0 font-bold">100%</span>
              </div>
            ) : (
              <div className="flex justify-between text-xs font-medium text-[var(--text-muted)]">
                <span>Daily progress</span>
                <span>{progressPct}%</span>
              </div>
            )}
            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily watered habits progress"
              className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  allWateredToday
                    ? "bg-gradient-to-r from-emerald-500 to-amber-400"
                    : "bg-[var(--accent)]"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Next-unlock & milestone progress strip */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)]/60 pt-3">
          {!lotusUnlocked && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)]/70 px-3 py-1 text-xs">
              <span className="font-semibold text-[var(--text)]">
                {lotusRemaining} check-in{lotusRemaining === 1 ? "" : "s"} away
                from Lotus
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                ({Math.min(snapshot.totalCheckIns, LOTUS_CHECKIN_THRESHOLD)}/
                {LOTUS_CHECKIN_THRESHOLD})
              </span>
            </div>
          )}

          {!hibiscusUnlocked && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)]/70 px-3 py-1 text-xs">
              <span className="font-semibold text-[var(--text)]">
                {hibiscusRemaining} streak day
                {hibiscusRemaining === 1 ? "" : "s"} away from Hibiscus
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                ({Math.min(maxBestStreak, HIBISCUS_STREAK_THRESHOLD)}/
                {HIBISCUS_STREAK_THRESHOLD})
              </span>
            </div>
          )}

          {lotusUnlocked && hibiscusUnlocked && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              All rare seeds unlocked
            </div>
          )}

          {closestRainDay && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs text-sky-800 dark:text-sky-200">
              <span className="font-semibold">
                {closestRainDay.daysLeft} day
                {closestRainDay.daysLeft === 1 ? "" : "s"} to next Rain Day
              </span>
              <span className="max-w-[140px] truncate text-[11px] opacity-80">
                ({closestRainDay.habitName})
              </span>
            </div>
          )}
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

      {/* Create habit form */}
      <form
        onSubmit={handleCreateHabit}
        className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/92 p-4 shadow-sm backdrop-blur-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-stretch">
          <div className="flex">
            <HabitPlantPreview plantType={plantType} habitName={name} />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-5 sm:p-6">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--hero-heading)]">
                {totalCount === 0
                  ? "What will you grow first?"
                  : "What will you grow next?"}
              </h2>

              <div ref={habitInputWrapperRef} className="relative">
                <label
                  htmlFor="new-habit-name"
                  className="block text-xs font-semibold text-[var(--text-muted)]"
                >
                  Habit
                </label>

                <div className="relative mt-1.5">
                  <input
                    id="new-habit-name"
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="off"
                    value={name}
                    onFocus={() => setShowSuggestions(true)}
                    onClick={() => setShowSuggestions(true)}
                    onChange={(e) => {
                      setName(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setShowSuggestions(false);
                      }
                    }}
                    placeholder="e.g. Practise guitar"
                    role="combobox"
                    aria-expanded={
                      showSuggestions && filteredSuggestions.length > 0
                    }
                    aria-controls="habit-suggestions-listbox"
                    aria-autocomplete="list"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3 pl-4 pr-10 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--cta)] focus:outline-none focus:ring-2 focus:ring-[var(--cta)]/50"
                  />

                  <button
                    type="button"
                    aria-label="Toggle common habits"
                    onClick={() => setShowSuggestions((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--text-muted)] transition hover:text-[var(--text)]"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform duration-200 ${
                        showSuggestions ? "rotate-180" : ""
                      }`}
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>

                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div
                    id="habit-suggestions-listbox"
                    role="listbox"
                    aria-label="Common habits"
                    className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg"
                  >
                    <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Common habits
                    </p>
                    <ul className="max-h-56 overflow-y-auto">
                      {filteredSuggestions.map((habitOption) => {
                        const isSelected =
                          name.trim().toLowerCase() ===
                          habitOption.toLowerCase();
                        return (
                          <li
                            key={habitOption}
                            role="option"
                            aria-selected={isSelected}
                          >
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                setName(habitOption);
                                setShowSuggestions(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
                                isSelected
                                  ? "bg-[var(--cta)]/15 font-semibold text-[var(--hero-heading)]"
                                  : "text-[var(--text)] hover:bg-[var(--surface-muted)]"
                              }`}
                            >
                              <span>{habitOption}</span>
                              {isSelected && (
                                <span className="text-xs font-semibold text-[var(--cta)]">
                                  Selected
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              {/* Flexible target-days schedule picker */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Schedule
                  </p>
                  <div className="flex gap-1.5">
                    {[
                      { label: "Daily", days: ALL_DAYS },
                      { label: "Weekdays", days: WEEKDAYS },
                      { label: "Weekends", days: WEEKENDS },
                    ].map((preset) => {
                      const active = sameDays(targetDays, preset.days);
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setTargetDays([...preset.days])}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            active
                              ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                              : "border-[var(--border)] bg-[var(--surface)]/70 text-[var(--text-muted)] hover:text-[var(--text)]"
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
                    const active = targetDays.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleNewTargetDay(idx)}
                        title={DAY_SHORT[idx]}
                        aria-pressed={active}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--text-muted)]/60 hover:text-[var(--text)]"
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Its plant
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {unlockedSeedOptions.map((seed) => {
                    const active = plantType === seed.id;
                    return (
                      <button
                        key={seed.id}
                        type="button"
                        onClick={() => setPlantType(seed.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)] ${
                          active
                            ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                            : "border-[var(--border)] bg-[var(--surface)]/70 text-[var(--text-muted)] hover:border-[var(--text-muted)]/60 hover:text-[var(--text)]"
                        }`}
                      >
                        {seed.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[var(--cta)] px-5 py-2.5 text-sm font-bold text-[var(--cta-fg)] shadow-sm transition hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)] disabled:opacity-50"
                >
                  {creating ? "Planting..." : "Plant seed"}
                </button>
                {name.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setName("")}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-muted)]"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Each check-in grows your plant from seed to full bloom. Planned
                rest days protect your streak automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border)]/70 pt-5">
          <PlantPicker
            unlockedSeeds={snapshot.unlockedSeeds}
            value={plantType}
            onChange={setPlantType}
          />
        </div>
      </form>

      {/* Filter pills + sort mode bar */}
      {snapshot.habits.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter habits by status"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { id: "all", label: "All", count: filterCounts.all },
                {
                  id: "needs_water",
                  label: "Needs water",
                  count: filterCounts.needs_water,
                },
                {
                  id: "at_risk",
                  label: "At risk",
                  count: filterCounts.at_risk,
                },
                {
                  id: "watered",
                  label: "Watered",
                  count: filterCounts.watered,
                },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm dark:text-slate-950"
                      : tab.id === "at_risk" && tab.count > 0
                        ? "border-amber-500/50 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                        : "border-[var(--border)] bg-[var(--surface)]/90 text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                      active
                        ? "bg-white/20 dark:bg-black/20"
                        : "bg-[var(--surface-muted)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {snapshot.habits.length > 1 && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[var(--text-muted)]">Order:</span>
              <button
                type="button"
                onClick={() =>
                  setSortMode((prev) =>
                    prev === "urgent" ? "custom" : "urgent",
                  )
                }
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)]"
              >
                {sortMode === "urgent" ? "Urgent first" : "Custom order"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Habits list */}
      {snapshot.habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/90 p-10 text-center backdrop-blur-sm">
          <p className="text-base font-medium">Your garden is empty</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Plant your first habit seed above and water it today to start
            growing.
          </p>
        </div>
      ) : displayedHabits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/90 p-8 text-center backdrop-blur-sm">
          <p className="text-sm font-medium">
            No habits match this filter right now.
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className="mt-2 text-xs font-semibold text-[var(--accent)] underline underline-offset-2"
          >
            Show all habits
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedHabits.map((habit, idx) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              busy={busyHabitId === habit.id}
              justWatered={waterSplashHabitId === habit.id}
              leveledUpStage={
                leveledUp?.habitId === habit.id ? leveledUp.stage : null
              }
              canReorder={canReorderCards}
              isFirst={idx === 0}
              isLast={idx === displayedHabits.length - 1}
              isDragging={draggedHabitId === habit.id}
              isDragOver={
                dragOverHabitId === habit.id && draggedHabitId !== habit.id
              }
              onWater={handleWater}
              onUndo={handleUndo}
              onUpdateNote={handleUpdateNote}
              onUpdateHabit={handleUpdateHabit}
              onDelete={handleDelete}
              onMoveUp={(id) => handleMoveHabit(id, -1)}
              onMoveDown={(id) => handleMoveHabit(id, 1)}
              onDragStart={(id) => setDraggedHabitId(id)}
              onDragOver={(id) => setDragOverHabitId(id)}
              onDrop={(id) => handleDropHabit(id)}
              onDragEnd={() => {
                setDraggedHabitId(null);
                setDragOverHabitId(null);
              }}
              onOpenSaveModal={(h) => setSaveModalHabitId(h.id)}
              onOpenRestartModal={(h) => setRestartModalHabitId(h.id)}
            />
          ))}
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