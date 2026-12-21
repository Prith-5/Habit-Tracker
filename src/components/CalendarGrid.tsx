"use client";

import { getMonthCalendarDays, type DateKey } from "@/lib/game";

export type SingleHabitDayKind =
  | "watered"
  | "rain"
  | "missed"
  | "rest"
  | "due"
  | "pre_planted"
  | "future";

export interface SingleHabitDayData {
  kind: SingleHabitDayKind;
  isPlantedDay: boolean;
  hasNote: boolean;
}

export interface AllHabitsDayData {
  completedCount: number;
  wateredCount: number;
  rainCount: number;
  scheduledCount: number;
  missedCount: number;
  noteCount: number;
  allRestDay: boolean;
  beforeAllStarted: boolean;
  isFuture: boolean;
}

interface CalendarGridProps {
  year: number;
  month: number;
  todayKey: DateKey;
  mode: "habit" | "all";
  selectedDateKey: DateKey | null;
  onSelectDate: (dateKey: DateKey) => void;
  habitDays?: Record<string, SingleHabitDayData>;
  allHabitDays?: Record<string, AllHabitsDayData>;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function CalendarGrid({
  year,
  month,
  todayKey,
  mode,
  selectedDateKey,
  onSelectDate,
  habitDays,
  allHabitDays,
}: CalendarGridProps) {
  const { leadingEmptyDays, days } = getMonthCalendarDays(year, month);

  return (
    <div className="space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        {mode === "habit" ? (
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-emerald-500/40 bg-emerald-500/25"
              />
              Watered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-sky-500/40 bg-sky-500/25"
              />
              Rain day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-amber-500/35 bg-amber-500/15"
              />
              Missed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-dashed border-[var(--border)] bg-[var(--bg)]/60"
              />
              Rest day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-amber-400"
              />
              Has note
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border-2 border-[var(--accent)]"
              />
              Today
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-emerald-500/50 bg-emerald-500/35"
              />
              All done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-emerald-500/30 bg-emerald-500/15"
              />
              Partial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-amber-500/35 bg-amber-500/15"
              />
              Missed all
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-dashed border-[var(--border)] bg-[var(--bg)]/60"
              />
              Rest day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-amber-400"
              />
              Note
            </span>
          </div>
        )}

        <span className="text-[11px] opacity-80">
          Click any day to inspect or add notes
        </span>
      </div>

      {/* 7-column calendar grid */}
      <div
        className="grid grid-cols-7 gap-1.5"
        role="grid"
        aria-label="Monthly habit calendar"
      >
        {WEEKDAYS.map((dayName) => (
          <div
            key={dayName}
            role="columnheader"
            className="py-1 text-center text-xs font-semibold text-[var(--text-muted)]"
          >
            {dayName}
          </div>
        ))}

        {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            aria-hidden="true"
            className="h-14 sm:h-[62px]"
          />
        ))}

        {days.map((dateKey) => {
          const dayNumber = Number(dateKey.slice(8, 10));
          const isToday = dateKey === todayKey;
          const isSelected = selectedDateKey === dateKey;

          if (mode === "all") {
            const info = allHabitDays?.[dateKey];
            const completed = info?.completedCount ?? 0;
            const scheduled = info?.scheduledCount ?? 0;
            const ratio = scheduled > 0 ? completed / scheduled : 0;
            const hasNotes = (info?.noteCount ?? 0) > 0;
            const isDimmed =
              (info?.isFuture ?? false) || (info?.beforeAllStarted ?? false);

            let cellStyle =
              "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]";
            let bottomLabel = "";

            if (isDimmed) {
              cellStyle =
                "border-[var(--border)]/50 bg-[var(--bg)]/40 text-[var(--text-muted)]/45";
            } else if (completed > 0 && (scheduled === 0 || ratio >= 1)) {
              cellStyle =
                "border-emerald-500/50 bg-emerald-500/25 text-emerald-950 dark:text-emerald-100";
              bottomLabel = `${completed}/${Math.max(scheduled, completed)}`;
            } else if (completed > 0 && ratio >= 0.5) {
              cellStyle =
                "border-emerald-500/35 bg-emerald-500/14 text-emerald-900 dark:text-emerald-200";
              bottomLabel = `${completed}/${scheduled}`;
            } else if (completed > 0) {
              cellStyle =
                "border-emerald-500/25 bg-emerald-500/8 text-emerald-900 dark:text-emerald-200";
              bottomLabel = `${completed}/${scheduled}`;
            } else if (info?.allRestDay) {
              cellStyle =
                "border-dashed border-[var(--border)] bg-[var(--bg)]/55 text-[var(--text-muted)]/80";
              bottomLabel = "Rest";
            } else if (isToday) {
              cellStyle =
                "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]";
              bottomLabel = scheduled > 0 ? `0/${scheduled}` : "";
            } else if (scheduled > 0) {
              cellStyle =
                "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300";
              bottomLabel = `0/${scheduled}`;
            }

            return (
              <button
                key={dateKey}
                type="button"
                role="gridcell"
                aria-selected={isSelected}
                aria-label={`${dateKey}: ${completed} of ${scheduled} completed${isToday ? " (Today)" : ""}`}
                onClick={() => onSelectDate(dateKey)}
                className={`flex h-14 flex-col justify-between rounded-xl border p-1.5 text-left text-xs transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)] sm:h-[62px] sm:p-2 ${cellStyle} ${
                  isSelected
                    ? "ring-2 ring-[var(--cta)] ring-offset-1 ring-offset-[var(--surface)]"
                    : isToday
                      ? "ring-2 ring-[var(--accent)]"
                      : ""
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold leading-none">{dayNumber}</span>
                  <div className="flex items-center gap-1">
                    {hasNotes && (
                      <span
                        title={`${info?.noteCount} check-in note${info?.noteCount === 1 ? "" : "s"}`}
                        className="h-1.5 w-1.5 rounded-full bg-amber-400"
                      />
                    )}
                    {isToday && (
                      <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--accent)]">
                        Today
                      </span>
                    )}
                  </div>
                </div>
                <span className="truncate text-[10px] font-semibold leading-none">
                  {bottomLabel}
                </span>
              </button>
            );
          }

          // Single habit cell
          const info = habitDays?.[dateKey];
          const kind: SingleHabitDayKind = info?.kind ?? "future";
          const isPlantedDay = info?.isPlantedDay ?? false;
          const hasNote = info?.hasNote ?? false;

          let cellStyle =
            "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]";
          let statusLabel = "";

          switch (kind) {
            case "watered":
              cellStyle =
                "border-emerald-500/45 bg-emerald-500/18 text-emerald-950 dark:text-emerald-100";
              statusLabel = "Watered";
              break;
            case "rain":
              cellStyle =
                "border-sky-500/45 bg-sky-500/18 text-sky-950 dark:text-sky-100";
              statusLabel = "Rain day";
              break;
            case "missed":
              cellStyle =
                "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300";
              statusLabel = "Missed";
              break;
            case "rest":
              cellStyle =
                "border-dashed border-[var(--border)] bg-[var(--bg)]/55 text-[var(--text-muted)]/80";
              statusLabel = "Rest";
              break;
            case "due":
              cellStyle =
                "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]";
              statusLabel = "Due";
              break;
            case "pre_planted":
            case "future":
              cellStyle =
                "border-[var(--border)]/50 bg-[var(--bg)]/40 text-[var(--text-muted)]/45";
              statusLabel = "";
              break;
          }

          return (
            <button
              key={dateKey}
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              aria-label={`${dateKey}: ${statusLabel || kind}${isToday ? " (Today)" : ""}${hasNote ? ", has note" : ""}`}
              onClick={() => onSelectDate(dateKey)}
              className={`flex h-14 flex-col justify-between rounded-xl border p-1.5 text-left text-xs transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)] sm:h-[62px] sm:p-2 ${cellStyle} ${
                isSelected
                  ? "ring-2 ring-[var(--cta)] ring-offset-1 ring-offset-[var(--surface)]"
                  : isToday
                    ? "ring-2 ring-[var(--accent)]"
                    : ""
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold leading-none">{dayNumber}</span>
                <div className="flex items-center gap-1">
                  {isPlantedDay && (
                    <span
                      title="Seed planted on this day"
                      aria-label="Planted day"
                      className="rounded bg-emerald-600/20 px-1 py-0.2 text-[9px] font-bold text-emerald-700 dark:text-emerald-300"
                    >
                      Seed
                    </span>
                  )}
                  {hasNote && (
                    <span
                      title="Check-in note saved"
                      className="h-1.5 w-1.5 rounded-full bg-amber-400"
                    />
                  )}
                  {isToday && (
                    <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--accent)]">
                      Today
                    </span>
                  )}
                </div>
              </div>
              <span className="truncate text-[10px] font-medium leading-none">
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}