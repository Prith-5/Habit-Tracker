// src/components/SeedCard.tsx
import {
  STAGE_LABELS,
  type PlantStage,
  type SeedInfo,
} from "@/lib/game";
import { Plant } from "./Plant";

interface SeedCardProps {
  seed: SeedInfo;
  unlocked: boolean;
  progressLabel?: string;
  selected?: boolean;
  onSelect?: () => void;
  compact?: boolean;
}

const GROWTH_STAGES: readonly PlantStage[] = [
  "seed",
  "sprout",
  "seedling",
  "bud",
  "bloom",
  "fully_grown",
];

export function SeedCard({
  seed,
  unlocked,
  progressLabel,
  selected = false,
  onSelect,
  compact = false,
}: SeedCardProps) {
  const isUnlocked = seed.starter || unlocked;
  const interactive = typeof onSelect === "function";

  const content = (
    <div className="flex h-full flex-col items-center justify-between text-center">
      <div className="flex w-full flex-col items-center">
        <div className={isUnlocked ? "" : "grayscale opacity-55"}>
          <Plant
            plantType={seed.id}
            stage="fully_grown"
            state="growing"
            size={compact ? "sm" : "md"}
          />
        </div>

        <div
          className={`mt-2 flex items-center justify-center gap-1.5 ${
            compact ? "flex-col" : "flex-wrap"
          }`}
        >
          <span className="text-sm font-semibold">{seed.name}</span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              isUnlocked
                ? seed.starter
                  ? "border-[var(--border)] text-[var(--text-muted)]"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-stone-500/30 bg-stone-500/10 text-[var(--text-muted)]"
            }`}
          >
            {isUnlocked ? (seed.starter ? "Starter" : "Unlocked") : "Locked"}
          </span>
        </div>

        {!compact && (
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            {seed.description}
          </p>
        )}

        {!isUnlocked && (
          <p className="mt-2 text-xs font-medium text-[var(--text-muted)]">
            {seed.unlockCondition}
          </p>
        )}

        {progressLabel && (
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {progressLabel}
          </p>
        )}
      </div>

      {!compact && (
        <div className="mt-4 w-full border-t border-[var(--border)]/70 pt-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Growth stages
          </p>
          <div
            className={`grid grid-cols-6 gap-1 ${
              isUnlocked ? "" : "grayscale opacity-55"
            }`}
          >
            {GROWTH_STAGES.map((stage) => (
              <div
                key={stage}
                title={STAGE_LABELS[stage]}
                className="flex flex-col items-center rounded-lg bg-[var(--bg)]/60 py-1"
              >
                <Plant
                  plantType={seed.id}
                  stage={stage}
                  state="growing"
                  size="xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const baseClass = `rounded-2xl border p-4 transition ${
    isUnlocked
      ? selected
        ? "border-[var(--accent)] bg-[var(--accent)]/10 ring-2 ring-[var(--accent)]"
        : "border-[var(--border)] bg-[var(--surface)]"
      : "border-dashed border-[var(--border)] bg-[var(--surface-muted)]/60 opacity-75"
  }`;

  if (interactive) {
    return (
      <button
        type="button"
        disabled={!isUnlocked}
        aria-pressed={selected}
        onClick={onSelect}
        className={`${baseClass} w-full text-left focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:cursor-not-allowed ${
          isUnlocked ? "hover:border-[var(--accent)]/70" : ""
        }`}
      >
        {content}
      </button>
    );
  }

  return <article className={baseClass}>{content}</article>;
}