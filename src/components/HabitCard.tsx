"use client";

import { useState } from "react";
import Link from "next/link";
import {
  STAGE_LABELS,
  STATE_LABELS,
  getSeedById,
  type PlantStage,
  type PlantState,
} from "@/lib/game";
import type { HabitWithEvaluation } from "@/lib/db/habits";
import { Plant } from "./Plant";

interface HabitCardProps {
  habit: HabitWithEvaluation;
  busy?: boolean;
  justWatered?: boolean;
  leveledUpStage?: PlantStage | null;
  canReorder?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  onWater: (habitId: string, note?: string) => Promise<void>;
  onUndo: (habitId: string) => Promise<void>;
  onUpdateNote: (habitId: string, note: string | null) => Promise<void>;
  onUpdateHabit: (
    habitId: string,
    patch: { name?: string; targetDays?: number[] },
  ) => Promise<void>;
  onDelete: (habitId: string) => Promise<void>;
  onMoveUp?: (habitId: string) => void;
  onMoveDown?: (habitId: string) => void;
  onDragStart?: (habitId: string) => void;
  onDragOver?: (habitId: string) => void;
  onDrop?: (habitId: string) => void;
  onDragEnd?: () => void;
  onOpenSaveModal?: (habit: HabitWithEvaluation) => void;
  onOpenRestartModal?: (habit: HabitWithEvaluation) => void;
}

const STATE_BADGE_STYLES: Record<PlantState, string> = {
  growing:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  thirsty:
    "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  dying:
    "border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-300",
  dead:
    "border-stone-500/40 bg-stone-500/15 text-stone-700 dark:text-stone-300",
};

const GROWTH_STAGES: readonly PlantStage[] = [
  "seed",
  "sprout",
  "seedling",
  "bud",
  "bloom",
  "fully_grown",
];

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_INITIAL = ["S", "M", "T", "W", "T", "F", "S"] as const;

function formatScheduleLabel(days: readonly number[]): string {
  const sorted = Array.from(new Set(days)).sort((a, b) => a - b);
  if (sorted.length === 7 || sorted.length === 0) return "Daily";
  if (
    sorted.length === 5 &&
    sorted.every((d, i) => d === i + 1)
  ) {
    return "Weekdays";
  }
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return "Weekends";
  }
  return sorted.map((d) => DAY_SHORT[d]).join(", ");
}

export function HabitCard({
  habit,
  busy = false,
  justWatered = false,
  leveledUpStage = null,
  canReorder = false,
  isFirst = false,
  isLast = false,
  isDragging = false,
  isDragOver = false,
  onWater,
  onUndo,
  onUpdateNote,
  onUpdateHabit,
  onDelete,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onOpenSaveModal,
  onOpenRestartModal,
}: HabitCardProps) {
  const { evaluation } = habit;
  const seedInfo = getSeedById(habit.plantType);

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(habit.name);
  const [draftTargetDays, setDraftTargetDays] = useState<number[]>(
    habit.targetDays,
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [draftNote, setDraftNote] = useState(habit.todayNote ?? "");

  const currentStageIndex = Math.max(
    0,
    GROWTH_STAGES.indexOf(evaluation.stage),
  );
  const scheduleLabel = formatScheduleLabel(habit.targetDays);

  function toggleDraftDay(day: number) {
    setDraftTargetDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev; // Keep at least 1 active day
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    await onUpdateHabit(habit.id, {
      name: trimmed,
      targetDays: draftTargetDays,
    });
    setEditing(false);
  }

  async function handleWaterWithOptionalNote() {
    const noteToSend =
      showNoteComposer && draftNote.trim().length > 0
        ? draftNote.trim()
        : undefined;
    await onWater(habit.id, noteToSend);
    setShowNoteComposer(false);
  }

  async function handleSaveExistingNote(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draftNote.trim();
    await onUpdateNote(habit.id, trimmed.length > 0 ? trimmed : null);
    setShowNoteComposer(false);
  }

  return (
    <article
      draggable={canReorder && !editing}
      onDragStart={(e) => {
        if (!canReorder) return;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", habit.id);
        onDragStart?.(habit.id);
      }}
      onDragOver={(e) => {
        if (!canReorder) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOver?.(habit.id);
      }}
      onDrop={(e) => {
        if (!canReorder) return;
        e.preventDefault();
        onDrop?.(habit.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      className={`flex flex-col gap-4 rounded-2xl border bg-[var(--surface)] p-4 shadow-sm transition sm:p-5 ${
        isDragOver
          ? "border-[var(--cta)] ring-2 ring-[var(--cta)]/40"
          : evaluation.isThirsty
            ? "border-amber-500/45"
            : "border-[var(--border)]"
      } ${isDragging ? "opacity-50" : ""}`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Drag handle + Up/Down reorder buttons */}
          {canReorder && (
            <div className="flex flex-col items-center gap-0.5 text-[var(--text-muted)]">
              <button
                type="button"
                disabled={isFirst || busy}
                onClick={() => onMoveUp?.(habit.id)}
                title="Move up"
                aria-label={`Move ${habit.name} up`}
                className="rounded p-0.5 transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] disabled:opacity-25"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                  <path
                    fillRule="evenodd"
                    d="M14.77 12.79a.75.75 0 0 1-1.06-.02L10 8.832 6.29 12.77a.75.75 0 1 1-1.08-1.04l4.25-4.5a.75.75 0 0 1 1.08 0l4.25 4.5a.75.75 0 0 1-.02 1.06Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              <span
                title="Drag to reorder"
                aria-hidden="true"
                className="cursor-grab px-0.5 text-[10px] leading-none opacity-60 active:cursor-grabbing"
              >
                ⋮⋮
              </span>
              <button
                type="button"
                disabled={isLast || busy}
                onClick={() => onMoveDown?.(habit.id)}
                title="Move down"
                aria-label={`Move ${habit.name} down`}
                className="rounded p-0.5 transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] disabled:opacity-25"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          )}

          {/* Plant SVG with interactive water-droplet splash overlay */}
          <div className="relative shrink-0">
            <Plant
              plantType={habit.plantType}
              stage={evaluation.stage}
              state={evaluation.state}
              size="md"
            />

            {justWatered && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span className="animate-water-ring absolute h-16 w-16 rounded-full border-2 border-sky-400/80" />
                {[
                  { dx: "-22px", dy: "-26px", delay: "0ms" },
                  { dx: "0px", dy: "-32px", delay: "40ms" },
                  { dx: "22px", dy: "-24px", delay: "75ms" },
                  { dx: "-28px", dy: "-6px", delay: "90ms" },
                  { dx: "28px", dy: "-8px", delay: "110ms" },
                  { dx: "-12px", dy: "-16px", delay: "140ms" },
                  { dx: "14px", dy: "-18px", delay: "160ms" },
                ].map((drop, i) => (
                  <svg
                    key={i}
                    viewBox="0 0 12 16"
                    className="animate-water-drop absolute h-3.5 w-2.5 text-sky-400 drop-shadow-sm"
                    style={
                      {
                        "--dx": drop.dx,
                        "--dy": drop.dy,
                        animationDelay: drop.delay,
                      } as React.CSSProperties
                    }
                  >
                    <path
                      d="M6 1 C6 1 11 7.2 11 10.8 C11 13.5 8.8 15.5 6 15.5 C3.2 15.5 1 13.5 1 10.8 C1 7.2 6 1 6 1 Z"
                      fill="currentColor"
                    />
                  </svg>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            {editing ? (
              <form onSubmit={handleEditSubmit} className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={`rename-${habit.id}`} className="sr-only">
                    Rename habit
                  </label>
                  <input
                    id={`rename-${habit.id}`}
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={80}
                    required
                    className="w-48 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-sm focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-white dark:text-slate-950"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(habit.name);
                      setDraftTargetDays(habit.targetDays);
                      setEditing(false);
                    }}
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-medium"
                  >
                    Cancel
                  </button>
                </div>

                {/* Inline target-days schedule editor */}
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
                        title={DAY_SHORT[idx]}
                        className={`h-6 w-6 rounded-full border text-[11px] font-semibold transition ${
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
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold tracking-tight">
                  {habit.name}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATE_BADGE_STYLES[evaluation.state]}`}
                >
                  {STATE_LABELS[evaluation.state]}
                </span>
                {evaluation.isRestDayToday && (
                  <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                    Rest day
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
              <span>{seedInfo?.name ?? habit.plantType}</span>
              <span aria-hidden="true">·</span>
              <span>Stage: {STAGE_LABELS[evaluation.stage]}</span>
              <span aria-hidden="true">·</span>
              <span>
                {evaluation.isThirsty && evaluation.atRiskStreak > 0
                  ? `${evaluation.atRiskStreak}-day streak at risk`
                  : `${evaluation.streak}-day streak`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {evaluation.rainDaysAvailable} rain day
                {evaluation.rainDaysAvailable === 1 ? "" : "s"}
              </span>
              {scheduleLabel !== "Daily" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[var(--text)]/80">
                    {scheduleLabel}
                  </span>
                </>
              )}
            </div>

            {evaluation.isThirsty && evaluation.diesInDays !== null && (
              <p className="text-xs font-semibold text-[var(--warning)]">
                Missed last scheduled day — dies in {evaluation.diesInDays} day
                {evaluation.diesInDays === 1 ? "" : "s"}
              </p>
            )}

            {evaluation.isDead && (
              <p className="text-xs font-semibold text-[var(--danger)]">
                This plant withered after more than 7 days without water.
              </p>
            )}

            {/* Saved today's check-in note */}
            {evaluation.wateredToday && habit.todayNote && !showNoteComposer && (
              <div className="flex items-center gap-2 pt-0.5 text-xs text-[var(--text-muted)]">
                <span className="rounded-md border border-[var(--border)] bg-[var(--bg)]/70 px-2 py-0.5 italic text-[var(--text)]/90">
                  &ldquo;{habit.todayNote}&rdquo;
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDraftNote(habit.todayNote ?? "");
                    setShowNoteComposer(true);
                  }}
                  className="text-[11px] font-medium underline-offset-2 hover:text-[var(--text)] hover:underline"
                >
                  Edit note
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {evaluation.isDead ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onOpenRestartModal?.(habit)}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 dark:text-slate-950"
            >
              Restart with fresh seed
            </button>
          ) : evaluation.isThirsty ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onOpenSaveModal
                  ? onOpenSaveModal(habit)
                  : handleWaterWithOptionalNote()
              }
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
            >
              Save it
            </button>
          ) : evaluation.wateredToday ? (
            <>
              <span className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Watered today
              </span>
              {!habit.todayNote && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDraftNote("");
                    setShowNoteComposer((prev) => !prev);
                  }}
                  className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
                >
                  + Note
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => onUndo(habit.id)}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
              >
                Undo
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleWaterWithOptionalNote}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 dark:text-slate-950"
              >
                {evaluation.isRestDayToday ? "Water early" : "Water today"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDraftNote("");
                  setShowNoteComposer((prev) => !prev);
                }}
                title="Add an optional 1-line note with your check-in"
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 ${
                  showNoteComposer
                    ? "border-[var(--cta)] bg-[var(--cta)]/15 text-[var(--hero-heading)]"
                    : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                + Note
              </button>
            </>
          )}

          <Link
            href={`/month?habitId=${encodeURIComponent(habit.id)}`}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Month
          </Link>

          {!editing && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setDraftName(habit.name);
                setDraftTargetDays(habit.targetDays);
                setEditing(true);
              }}
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
            >
              Edit
            </button>
          )}

          {confirmingDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(habit.id)}
                className="rounded-lg bg-[var(--danger)] px-2.5 py-2 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[var(--danger)]"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg border border-[var(--border)] px-2.5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmingDelete(true)}
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger)]/10 focus:outline-none focus:ring-2 focus:ring-[var(--danger)] disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Collapsible 1-line check-in note composer */}
      {showNoteComposer && !evaluation.isDead && (
        <form
          onSubmit={(e) => {
            if (evaluation.wateredToday) {
              void handleSaveExistingNote(e);
            } else {
              e.preventDefault();
              void handleWaterWithOptionalNote();
            }
          }}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2"
        >
          <label htmlFor={`note-${habit.id}`} className="sr-only">
            Check-in note
          </label>
          <input
            id={`note-${habit.id}`}
            type="text"
            autoFocus
            maxLength={200}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Quick note (e.g. Hit 60 kg incline press, Read 25 pages)..."
            className="min-w-[200px] flex-1 bg-transparent text-xs text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 dark:text-slate-950"
          >
            {evaluation.wateredToday ? "Save note" : "Water & save note"}
          </button>
          <button
            type="button"
            onClick={() => setShowNoteComposer(false)}
            className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            Cancel
          </button>
        </form>
      )}

      {/* 6-stage botanical growth strip */}
      <div className="border-t border-[var(--border)]/70 pt-3">
        <div
          aria-label="Growth stages"
          className="grid grid-cols-3 gap-1.5 sm:grid-cols-6"
        >
          {GROWTH_STAGES.map((stage, idx) => {
            const isCurrent = idx === currentStageIndex;
            const isPast = idx < currentStageIndex;
            const isJustLeveledUp = leveledUpStage === stage;
            const stageState: PlantState = evaluation.isDead
              ? "dead"
              : isCurrent
                ? evaluation.state
                : "growing";

            return (
              <div
                key={stage}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex flex-col items-center rounded-xl border px-2 py-1.5 transition ${
                  isJustLeveledUp
                    ? "animate-stage-pop border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/40"
                    : isCurrent
                      ? "border-[var(--accent)]/60 bg-[var(--accent)]/10"
                      : isPast
                        ? "border-transparent bg-[var(--bg)]/60"
                        : "border-transparent bg-[var(--bg)]/35 opacity-45 grayscale"
                }`}
              >
                {isJustLeveledUp && (
                  <span className="absolute -top-2 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                    Stage up!
                  </span>
                )}
                <Plant
                  plantType={habit.plantType}
                  stage={stage}
                  state={stageState}
                  size="xs"
                />
                <span
                  className={`mt-1 text-[11px] leading-tight ${
                    isCurrent
                      ? "font-bold text-[var(--text)]"
                      : "font-medium text-[var(--text-muted)]"
                  }`}
                >
                  {STAGE_LABELS[stage]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}