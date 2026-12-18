"use client";

import { useEffect } from "react";
import type { HabitWithEvaluation } from "@/lib/db/habits";
import { Plant } from "./Plant";

interface SaveThirstyModalProps {
  habit: HabitWithEvaluation;
  busy: boolean;
  onUseRainDay: (habitId: string) => Promise<void>;
  onWaterToday: (habitId: string) => Promise<void>;
  onClose: () => void;
}

export function SaveThirstyModal({
  habit,
  busy,
  onUseRainDay,
  onWaterToday,
  onClose,
}: SaveThirstyModalProps) {
  const { evaluation } = habit;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-modal-title"
        className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
      >
        <div className="flex items-center gap-4">
          <Plant
            plantType={habit.plantType}
            stage={evaluation.stage}
            state={evaluation.state}
            size="md"
          />
          <div>
            <h2 id="save-modal-title" className="text-lg font-bold">
              Save {habit.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--warning)] font-semibold">
              Drooping from yesterday — dies in {evaluation.diesInDays} day
              {evaluation.diesInDays === 1 ? "" : "s"}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Rain days available: {evaluation.rainDaysAvailable}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-[var(--border)] p-3.5">
            <button
              type="button"
              disabled={busy || !evaluation.canUseRainDay}
              onClick={() => onUseRainDay(habit.id)}
              className="w-full rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use a rain day (preserve {evaluation.atRiskStreak}-day streak)
            </button>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              {evaluation.canUseRainDay
                ? "Covers yesterday so your streak stays intact. Remember to also water today — rain days protect streaks, not the death countdown."
                : evaluation.rainDaysAvailable <= 0
                  ? "No rain days available. Earn one each time a streak reaches a multiple of 7."
                  : "More than one consecutive day was missed, so a rain day cannot bridge the gap."}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] p-3.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onWaterToday(habit.id)}
              className="w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 dark:text-slate-950"
            >
              Just water today (streak resets to 1)
            </button>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Your plant perks right back up and lives, starting fresh at a 1-day streak.
            </p>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
