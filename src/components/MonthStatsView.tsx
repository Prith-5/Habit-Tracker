"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  STAGE_LABELS,
  STATE_LABELS,
  getMonthCalendarDays,
  getSeedById,
  type DateKey,
  type PlantState,
} from "@/lib/game";
import type { GardenSnapshot, HabitWithEvaluation } from "@/lib/db/habits";
import {
  CalendarGrid,
  type AllHabitsDayData,
  type SingleHabitDayData,
  type SingleHabitDayKind,
} from "./CalendarGrid";
import { Plant } from "./Plant";

interface MonthStatsViewProps {
  snapshot: GardenSnapshot;
  initialHabitId?: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const STATE_DOT_CLASS: Record<PlantState, string> = {
  growing: "bg-emerald-500",
  thirsty: "bg-amber-500",
  dying: "bg-rose-500",
  dead: "bg-stone-500",
};

function getDayOfWeek(dateKey: string): number {
  const [y = 1970, m = 1, d = 1] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function formatReadableDate(dateKey: string): string {
  const [y = 1970, m = 1, d = 1] = dateKey.split("-").map(Number);
  const dow = DAY_SHORT[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
  const monthShort = (MONTH_NAMES[m - 1] ?? "").slice(0, 3);
  return `${dow}, ${monthShort} ${d}, ${y}`;
}

function formatShortMonthDay(dateKey: string): string {
  const [, m = 1, d = 1] = dateKey.split("-").map(Number);
  const monthShort = (MONTH_NAMES[m - 1] ?? "").slice(0, 3);
  return `${monthShort} ${d}`;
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

function getSingleDayKind(
  habit: HabitWithEvaluation,
  dateKey: DateKey,
  todayKey: DateKey,
): SingleHabitDayKind {
  if (habit.checkInDates.includes(dateKey)) return "watered";
  if (habit.rainDayDates.includes(dateKey)) return "rain";
  if (dateKey > todayKey) return "future";
  if (dateKey < habit.evaluation.startDateKey) return "pre_planted";
  const dow = getDayOfWeek(dateKey);
  if (!habit.targetDays.includes(dow)) return "rest";
  if (dateKey === todayKey) return "due";
  return "missed";
}

export function MonthStatsView({
  snapshot: initialSnapshot,
  initialHabitId,
}: MonthStatsViewProps) {
  const [snapshot, setSnapshot] = useState<GardenSnapshot>(initialSnapshot);

  const todayKey = snapshot.todayKey as DateKey;
  const currentYear = Number(todayKey.slice(0, 4));
  const currentMonth = Number(todayKey.slice(5, 7));

  const matchedInitialHabit = snapshot.habits.find(
    (h) => h.id === initialHabitId,
  );
  const defaultSelection = matchedInitialHabit
    ? matchedInitialHabit.id
    : snapshot.habits.length > 1
      ? "all"
      : (snapshot.habits[0]?.id ?? "all");

  const [selectedTarget, setSelectedTarget] = useState<string>(defaultSelection);
  const [year, setYear] = useState<number>(currentYear);
  const [month, setMonth] = useState<number>(currentMonth);
  const [selectedDateKey, setSelectedDateKey] = useState<DateKey | null>(null);

  // Inline note editing inside Day Inspector
  const [editingNoteTarget, setEditingNoteTarget] = useState<{
    habitId: string;
    dateKey: DateKey;
  } | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const habits = snapshot.habits;
  const isAllMode = selectedTarget === "all" && habits.length > 0;
  const selectedHabit = !isAllMode
    ? (habits.find((h) => h.id === selectedTarget) ?? habits[0] ?? null)
    : null;

  const isCurrentMonth = year === currentYear && month === currentMonth;
  const monthPrefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
  const { days: monthDays } = useMemo(
    () => getMonthCalendarDays(year, month),
    [year, month],
  );

  const overallLongestStreak = habits.reduce(
    (max, h) => Math.max(max, h.bestStreak, h.evaluation.longestStreak),
    0,
  );

  const bloomingCount = habits.filter(
    (h) =>
      !h.evaluation.isDead &&
      (h.evaluation.stage === "bloom" ||
        h.evaluation.stage === "fully_grown"),
  ).length;

  function goPrevMonth() {
    setSelectedDateKey(null);
    setEditingNoteTarget(null);
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (isCurrentMonth) return;
    setSelectedDateKey(null);
    setEditingNoteTarget(null);
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  function jumpToToday() {
    setYear(currentYear);
    setMonth(currentMonth);
    setSelectedDateKey(todayKey);
    setEditingNoteTarget(null);
  }

  function handleSelectTarget(next: string) {
    setSelectedTarget(next);
    setEditingNoteTarget(null);
  }

  function handleToggleDate(dateKey: DateKey) {
    setEditingNoteTarget(null);
    setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey));
  }

  async function refreshSnapshot() {
    const res = await fetch("/api/habits", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to refresh stats.");
    const next = (await res.json()) as GardenSnapshot;
    setSnapshot(next);
  }

  async function handleSaveNote(
    e: React.FormEvent,
    habitId: string,
    dateKey: DateKey,
  ) {
    e.preventDefault();
    setError(null);
    setSavingNote(true);
    try {
      const trimmed = draftNote.trim();
      const res = await fetch(`/api/habits/${habitId}/checkin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: dateKey,
          note: trimmed.length > 0 ? trimmed : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save check-in note.");
        return;
      }
      setEditingNoteTarget(null);
      await refreshSnapshot();
    } catch {
      setError("Network error while saving note.");
    } finally {
      setSavingNote(false);
    }
  }

  // Compute calendar cells, consistency stats, and weekday breakdown
  const computed = useMemo(() => {
    const weekdayBuckets = Array.from({ length: 7 }, (_, idx) => ({
      dayIndex: idx,
      label: DAY_SHORT[idx] ?? "",
      scheduled: 0,
      completed: 0,
    }));

    if (isAllMode) {
      const allHabitDays: Record<string, AllHabitsDayData> = {};
      let totalWatered = 0;
      let totalRain = 0;
      let totalScheduledElapsed = 0;
      let totalCoveredElapsed = 0;
      let perfectDays = 0;

      for (const dateKey of monthDays) {
        const dow = getDayOfWeek(dateKey);
        const isFuture = dateKey > todayKey;
        const isToday = dateKey === todayKey;

        let wateredCount = 0;
        let rainCount = 0;
        let scheduledCount = 0;
        let missedCount = 0;
        let noteCount = 0;
        let activeCount = 0;

        for (const h of habits) {
          if (dateKey < h.evaluation.startDateKey) continue;
          activeCount += 1;

          const isWatered = h.checkInDates.includes(dateKey);
          const isRain = h.rainDayDates.includes(dateKey);
          const isScheduled = h.targetDays.includes(dow);

          if (isWatered) {
            wateredCount += 1;
            totalWatered += 1;
            if (h.checkInNotes[dateKey]) noteCount += 1;
          } else if (isRain) {
            rainCount += 1;
            totalRain += 1;
          }

          if (!isFuture) {
            if (isScheduled) {
              scheduledCount += 1;
              if (!isWatered && !isRain && !isToday) {
                missedCount += 1;
              }
            }
            if (isScheduled && (!isToday || isWatered || isRain)) {
              totalScheduledElapsed += 1;
              const bucket = weekdayBuckets[dow];
              if (bucket) bucket.scheduled += 1;
              if (isWatered || isRain) {
                totalCoveredElapsed += 1;
                if (bucket) bucket.completed += 1;
              }
            } else if (!isScheduled && isWatered) {
              // Bonus check-in on rest day
              totalCoveredElapsed += 1;
              const bucket = weekdayBuckets[dow];
              if (bucket) bucket.completed += 1;
            }
          }
        }

        const completedCount = wateredCount + rainCount;
        const beforeAllStarted = activeCount === 0;
        const allRestDay =
          !isFuture && !beforeAllStarted && scheduledCount === 0;

        if (!isFuture && scheduledCount > 0 && completedCount >= scheduledCount) {
          perfectDays += 1;
        }

        allHabitDays[dateKey] = {
          completedCount,
          wateredCount,
          rainCount,
          scheduledCount,
          missedCount,
          noteCount,
          allRestDay,
          beforeAllStarted,
          isFuture,
        };
      }

      const consistencyPct =
        totalScheduledElapsed > 0
          ? Math.min(
              100,
              Math.round((totalCoveredElapsed / totalScheduledElapsed) * 100),
            )
          : totalWatered > 0
            ? 100
            : null;

      return {
        habitDays: undefined,
        allHabitDays,
        consistencyPct,
        wateredCount: totalWatered,
        rainCount: totalRain,
        missedCount: Math.max(0, totalScheduledElapsed - totalCoveredElapsed),
        perfectDays,
        weekdayBuckets,
      };
    }

    // Single-habit mode
    const habitDays: Record<string, SingleHabitDayData> = {};
    let wateredCount = 0;
    let rainCount = 0;
    let missedCount = 0;
    let scheduledElapsed = 0;
    let coveredElapsed = 0;

    if (selectedHabit) {
      const wateredSet = new Set(selectedHabit.checkInDates);
      const rainSet = new Set(selectedHabit.rainDayDates);
      const scheduledSet = new Set(selectedHabit.targetDays);

      for (const dateKey of monthDays) {
        const dow = getDayOfWeek(dateKey);
        const isFuture = dateKey > todayKey;
        const isToday = dateKey === todayKey;
        const isBeforeStart = dateKey < selectedHabit.evaluation.startDateKey;
        const isWatered = wateredSet.has(dateKey);
        const isRain = rainSet.has(dateKey);
        const isScheduled = scheduledSet.has(dow);

        const kind = getSingleDayKind(selectedHabit, dateKey, todayKey);
        habitDays[dateKey] = {
          kind,
          isPlantedDay: dateKey === selectedHabit.evaluation.startDateKey,
          hasNote: Boolean(selectedHabit.checkInNotes[dateKey]),
        };

        if (isWatered) wateredCount += 1;
        if (isRain) rainCount += 1;
        if (kind === "missed") missedCount += 1;

        if (!isBeforeStart && !isFuture) {
          if (isScheduled && (!isToday || isWatered || isRain)) {
            scheduledElapsed += 1;
            const bucket = weekdayBuckets[dow];
            if (bucket) bucket.scheduled += 1;
            if (isWatered || isRain) {
              coveredElapsed += 1;
              if (bucket) bucket.completed += 1;
            }
          } else if (!isScheduled && isWatered) {
            coveredElapsed += 1;
            const bucket = weekdayBuckets[dow];
            if (bucket) bucket.completed += 1;
          }
        }
      }
    }

    const consistencyPct =
      scheduledElapsed > 0
        ? Math.min(100, Math.round((coveredElapsed / scheduledElapsed) * 100))
        : wateredCount > 0
          ? 100
          : null;

    return {
      habitDays,
      allHabitDays: undefined,
      consistencyPct,
      wateredCount,
      rainCount,
      missedCount,
      perfectDays: 0,
      weekdayBuckets,
    };
  }, [isAllMode, habits, selectedHabit, monthDays, todayKey]);

  // Strongest / most-skipped weekday insight
  const weekdayInsight = useMemo(() => {
    const withData = computed.weekdayBuckets
      .filter((b) => b.scheduled > 0)
      .map((b) => ({
        ...b,
        pct: Math.min(100, Math.round((b.completed / b.scheduled) * 100)),
      }));
    if (withData.length === 0) return null;

    const sortedByBest = [...withData].sort(
      (a, b) => b.pct - a.pct || b.completed - a.completed,
    );
    const strongest = sortedByBest[0];
    const weakestCandidate = [...withData]
      .filter((b) => b.pct < 100)
      .sort((a, b) => a.pct - b.pct || b.scheduled - a.scheduled)[0];

    return {
      strongest: strongest && strongest.completed > 0 ? strongest : null,
      weakest:
        weakestCandidate && weakestCandidate.dayIndex !== strongest?.dayIndex
          ? weakestCandidate
          : null,
    };
  }, [computed.weekdayBuckets]);

  // Notes recorded in this month (newest first)
  const monthNotes = useMemo(() => {
    const targetHabits = isAllMode
      ? habits
      : selectedHabit
        ? [selectedHabit]
        : [];
    const entries: {
      habitId: string;
      habitName: string;
      dateKey: DateKey;
      note: string;
    }[] = [];

    for (const h of targetHabits) {
      for (const [date, note] of Object.entries(h.checkInNotes)) {
        if (date.startsWith(monthPrefix) && note.trim().length > 0) {
          entries.push({
            habitId: h.id,
            habitName: h.name,
            dateKey: date as DateKey,
            note,
          });
        }
      }
    }

    return entries.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [isAllMode, habits, selectedHabit, monthPrefix]);

  return (
    <div className="space-y-5">
      {/* Compact Header + Global Garden Overview */}
      <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/92 p-5 shadow-sm backdrop-blur-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--hero-heading)]">
              Month &amp; Stats
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Track consistency, rest days, check-in notes, and streaks over
              time.
            </p>
          </div>

          {/* Compact global counters */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Total check-ins", value: snapshot.totalCheckIns },
              { label: "Best streak", value: `${overallLongestStreak}d` },
              { label: "Blooming", value: bloomingCount },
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
        </div>

        {/* Clickable Current Streaks Pills */}
        {habits.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)]/60 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Current streaks:
            </span>
            {habits.map((h) => {
              const active = !isAllMode && selectedHabit?.id === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleSelectTarget(h.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 font-semibold text-[var(--hero-heading)]"
                      : "border-[var(--border)] bg-[var(--bg)]/60 text-[var(--text)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${STATE_DOT_CLASS[h.evaluation.state]}`}
                  />
                  <span className="max-w-[140px] truncate font-medium">
                    {h.name}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {h.evaluation.streak}d
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {/* Main Calendar & Insights Card */}
      {habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-base font-medium">No habits to display yet</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Go to{" "}
            <Link
              href="/today"
              className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
            >
              Today
            </Link>{" "}
            to plant your first habit.
          </p>
        </div>
      ) : (
        <section
          aria-labelledby="month-view-heading"
          className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-5 shadow-sm backdrop-blur-sm sm:p-6"
        >
          {/* Top Bar: Habit Switcher Pills + Month Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Select habit calendar"
              className="flex flex-wrap items-center gap-1.5"
            >
              {habits.length > 1 && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={isAllMode}
                  onClick={() => handleSelectTarget("all")}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    isAllMode
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                      : "border-[var(--border)] bg-[var(--bg)]/70 text-[var(--text)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  All habits ({habits.length})
                </button>
              )}
              {habits.map((h) => {
                const active = !isAllMode && selectedHabit?.id === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectTarget(h.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950"
                        : "border-[var(--border)] bg-[var(--bg)]/70 text-[var(--text)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    {h.name}
                  </button>
                );
              })}
            </div>

            {/* Prev / Month / Today / Next */}
            <div className="flex items-center gap-1.5">
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/20"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                Prev
              </button>
              <span className="min-w-[125px] text-center text-sm font-bold text-[var(--hero-heading)]">
                {MONTH_NAMES[month - 1] ?? ""} {year}
              </span>
              <button
                type="button"
                disabled={isCurrentMonth}
                onClick={goNextMonth}
                aria-label="Next month"
                className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          {/* Focused Habit Identity + Unified Compact Metric Bar */}
          <div className="flex flex-col justify-between gap-3 border-y border-[var(--border)]/60 py-3.5 md:flex-row md:items-center">
            {isAllMode ? (
              <div>
                <h2
                  id="month-view-heading"
                  className="text-lg font-bold text-[var(--hero-heading)]"
                >
                  Garden Consistency Heatmap
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Combined daily completion across all {habits.length} habits
                </p>
              </div>
            ) : selectedHabit ? (
              <div className="flex items-center gap-3">
                <Plant
                  plantType={selectedHabit.plantType}
                  stage={selectedHabit.evaluation.stage}
                  state={selectedHabit.evaluation.state}
                  size="sm"
                />
                <div>
                  <h2
                    id="month-view-heading"
                    className="text-lg font-bold text-[var(--hero-heading)]"
                  >
                    {selectedHabit.name}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {getSeedById(selectedHabit.plantType)?.name ??
                      selectedHabit.plantType}{" "}
                    · {STAGE_LABELS[selectedHabit.evaluation.stage]} ·{" "}
                    {formatScheduleLabel(selectedHabit.targetDays)}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Unified single-row metric strip (matches /garden style) */}
            <div className="grid grid-cols-2 divide-x divide-[var(--border)]/60 rounded-xl border border-[var(--border)]/70 bg-[var(--bg)]/55 py-2 sm:grid-cols-4">
              <div className="flex flex-col items-center px-3.5 text-center">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Consistency
                </span>
                <span className="text-sm font-bold text-[var(--hero-heading)]">
                  {computed.consistencyPct !== null
                    ? `${computed.consistencyPct}%`
                    : "—"}
                </span>
              </div>

              <div className="flex flex-col items-center px-3.5 text-center">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isAllMode ? "Check-ins" : "Watered"}
                </span>
                <span className="text-sm font-bold text-[var(--text)]">
                  {computed.wateredCount}
                </span>
              </div>

              <div className="flex flex-col items-center px-3.5 text-center">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Rain days
                </span>
                <span className="text-sm font-bold text-[var(--text)]">
                  {isAllMode
                    ? computed.rainCount
                    : `${computed.rainCount} (${selectedHabit?.evaluation.rainDaysAvailable ?? 0} avail)`}
                </span>
              </div>

              <div className="flex flex-col items-center px-3.5 text-center">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isAllMode ? "Perfect days" : "Missed"}
                </span>
                <span className="text-sm font-bold text-[var(--text)]">
                  {isAllMode ? computed.perfectDays : computed.missedCount}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Calendar Grid */}
          <CalendarGrid
            year={year}
            month={month}
            todayKey={todayKey}
            mode={isAllMode ? "all" : "habit"}
            selectedDateKey={selectedDateKey}
            onSelectDate={handleToggleDate}
            habitDays={computed.habitDays}
            allHabitDays={computed.allHabitDays}
          />

          {/* Inline Day Inspector (appears when clicking any date cell) */}
          {selectedDateKey && (
            <div className="space-y-3 rounded-xl border border-[var(--cta)]/40 bg-[var(--bg)]/75 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--hero-heading)]">
                  {formatReadableDate(selectedDateKey)}
                  {selectedDateKey === todayKey ? " · Today" : ""}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(null);
                    setEditingNoteTarget(null);
                  }}
                  className="rounded-md px-2 py-0.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                >
                  Close
                </button>
              </div>

              {isAllMode ? (
                <div className="space-y-2">
                  {habits.map((h) => {
                    const kind = getSingleDayKind(h, selectedDateKey, todayKey);
                    const note = h.checkInNotes[selectedDateKey] ?? null;
                    const isEditingThis =
                      editingNoteTarget?.habitId === h.id &&
                      editingNoteTarget.dateKey === selectedDateKey;

                    const statusBadge =
                      kind === "watered"
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : kind === "rain"
                          ? "border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : kind === "missed"
                            ? "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]";

                    const statusText =
                      kind === "watered"
                        ? "Watered"
                        : kind === "rain"
                          ? "Rain day"
                          : kind === "missed"
                            ? "Missed"
                            : kind === "rest"
                              ? "Rest day"
                              : kind === "due"
                                ? "Due today"
                                : kind === "pre_planted"
                                  ? "Not planted yet"
                                  : "Upcoming";

                    return (
                      <div
                        key={h.id}
                        className="flex flex-col gap-2 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/80 px-3 py-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectTarget(h.id)}
                              className="text-xs font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                            >
                              {h.name}
                            </button>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge}`}
                            >
                              {statusText}
                            </span>
                          </div>

                          {kind === "watered" && !isEditingThis && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraftNote(note ?? "");
                                setEditingNoteTarget({
                                  habitId: h.id,
                                  dateKey: selectedDateKey,
                                });
                              }}
                              className="text-[11px] font-medium text-[var(--accent)] underline-offset-2 hover:underline"
                            >
                              {note ? "Edit note" : "+ Add note"}
                            </button>
                          )}
                        </div>

                        {note && !isEditingThis && (
                          <p className="text-xs italic text-[var(--text-muted)]">
                            &ldquo;{note}&rdquo;
                          </p>
                        )}

                        {isEditingThis && (
                          <form
                            onSubmit={(e) =>
                              void handleSaveNote(e, h.id, selectedDateKey)
                            }
                            className="flex flex-wrap items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={200}
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              placeholder="Add a 1-line note for this check-in..."
                              className="min-w-[180px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={savingNote}
                              className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50 dark:text-slate-950"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteTarget(null)}
                              className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--text-muted)]"
                            >
                              Cancel
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : selectedHabit ? (
                (() => {
                  const kind = getSingleDayKind(
                    selectedHabit,
                    selectedDateKey,
                    todayKey,
                  );
                  const note =
                    selectedHabit.checkInNotes[selectedDateKey] ?? null;
                  const isEditingThis =
                    editingNoteTarget?.habitId === selectedHabit.id &&
                    editingNoteTarget.dateKey === selectedDateKey;

                  const summary =
                    kind === "watered"
                      ? "Watered — counted toward your streak."
                      : kind === "rain"
                        ? "Protected by a Rain Day — streak preserved."
                        : kind === "missed"
                          ? "Missed scheduled day."
                          : kind === "rest"
                            ? "Planned rest day — streak automatically protected."
                            : kind === "due"
                              ? "Due today — water it from Today or Garden."
                              : kind === "pre_planted"
                                ? `Before this seed was planted (${selectedHabit.evaluation.startDateKey}).`
                                : "Upcoming date.";

                  return (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-[var(--text-muted)]">
                          {summary}
                        </p>
                        {kind === "watered" && !isEditingThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftNote(note ?? "");
                              setEditingNoteTarget({
                                habitId: selectedHabit.id,
                                dateKey: selectedDateKey,
                              });
                            }}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]"
                          >
                            {note ? "Edit note" : "+ Add note"}
                          </button>
                        )}
                      </div>

                      {note && !isEditingThis && (
                        <p className="rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/80 px-3 py-2 text-xs italic text-[var(--text)]">
                          &ldquo;{note}&rdquo;
                        </p>
                      )}

                      {isEditingThis && (
                        <form
                          onSubmit={(e) =>
                            void handleSaveNote(
                              e,
                              selectedHabit.id,
                              selectedDateKey,
                            )
                          }
                          className="flex flex-wrap items-center gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            maxLength={200}
                            value={draftNote}
                            onChange={(e) => setDraftNote(e.target.value)}
                            placeholder="Write a 1-line note for this check-in..."
                            className="min-w-[200px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={savingNote}
                            className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 dark:text-slate-950"
                          >
                            {savingNote ? "Saving..." : "Save note"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteTarget(null)}
                            className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)]"
                          >
                            Cancel
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })()
              ) : null}
            </div>
          )}

          {/* Bottom Insights Row: Weekday Pattern + Notes This Month */}
          <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)]/60 pt-4 lg:grid-cols-2">
            {/* Weekday Pattern Strip */}
            <div className="space-y-3 rounded-xl border border-[var(--border)]/70 bg-[var(--bg)]/45 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Weekday pattern
                </h3>
                {weekdayInsight?.strongest && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Strongest:{" "}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {weekdayInsight.strongest.label} (
                      {weekdayInsight.strongest.pct}%)
                    </span>
                    {weekdayInsight.weakest && (
                      <>
                        {" · "}Most missed:{" "}
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {weekdayInsight.weakest.label} (
                          {weekdayInsight.weakest.pct}%)
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {computed.weekdayBuckets.map((bucket) => {
                  const pct =
                    bucket.scheduled > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (bucket.completed / bucket.scheduled) * 100,
                          ),
                        )
                      : null;

                  return (
                    <div
                      key={bucket.label}
                      title={
                        pct !== null
                          ? `${bucket.label}: ${bucket.completed}/${bucket.scheduled} (${pct}%)`
                          : `${bucket.label}: No elapsed scheduled days`
                      }
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-[var(--surface-muted)]/70 p-0.5">
                        <div
                          className={`w-full rounded-md transition-all duration-500 ${
                            pct === null
                              ? "bg-transparent"
                              : pct >= 80
                                ? "bg-emerald-500"
                                : pct >= 40
                                  ? "bg-emerald-500/55"
                                  : "bg-amber-500/60"
                          }`}
                          style={{
                            height: pct !== null ? `${Math.max(10, pct)}%` : "0%",
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        {bucket.label}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]/80">
                        {pct !== null ? `${pct}%` : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Notes This Month Journal */}
            <div className="space-y-3 rounded-xl border border-[var(--border)]/70 bg-[var(--bg)]/45 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Notes this month
                </h3>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {monthNotes.length} entr{monthNotes.length === 1 ? "y" : "ies"}
                </span>
              </div>

              {monthNotes.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                  No check-in notes recorded for{" "}
                  {MONTH_NAMES[month - 1] ?? "this month"} yet. Click any
                  watered day above to add one.
                </p>
              ) : (
                <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {monthNotes.map((entry) => (
                    <li key={`${entry.habitId}-${entry.dateKey}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedDateKey(entry.dateKey)}
                        className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                          selectedDateKey === entry.dateKey
                            ? "border-[var(--cta)] bg-[var(--cta)]/10"
                            : "border-[var(--border)]/60 bg-[var(--surface)]/70 hover:bg-[var(--surface-muted)]/70"
                        }`}
                      >
                        <span className="shrink-0 font-semibold text-[var(--accent)]">
                          {formatShortMonthDay(entry.dateKey)}
                        </span>
                        {isAllMode && (
                          <span className="shrink-0 rounded bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--text-muted)]">
                            {entry.habitName}
                          </span>
                        )}
                        <span className="line-clamp-2 italic text-[var(--text)]">
                          &ldquo;{entry.note}&rdquo;
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}