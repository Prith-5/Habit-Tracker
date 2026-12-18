"use client";

import { useEffect, useState } from "react";
import {
  STARTER_SEED_IDS,
  isValidPlantType,
  type PlantType,
} from "@/lib/game";
import type { HabitWithEvaluation } from "@/lib/db/habits";
import { Plant } from "./Plant";
import { PlantPicker } from "./PlantPicker";

interface RestartHabitModalProps {
  habit: HabitWithEvaluation;
  unlockedSeeds: readonly string[];
  busy: boolean;
  onRestart: (habitId: string, plantType: PlantType) => Promise<void>;
  onClose: () => void;
}

function normalizePlantId(raw: string): PlantType {
  if (raw === "fern") return "rose";
  if (raw === "monstera") return "lotus";
  if (raw === "moonflower") return "hibiscus";
  return isValidPlantType(raw) ? raw : "sunflower";
}

export function RestartHabitModal({
  habit,
  unlockedSeeds,
  busy,
  onRestart,
  onClose,
}: RestartHabitModalProps) {
  const normalizedCurrent = normalizePlantId(habit.plantType);
  const canKeepCurrent =
    STARTER_SEED_IDS.includes(normalizedCurrent) ||
    unlockedSeeds.includes(normalizedCurrent);

  const initialPlant: PlantType = canKeepCurrent
    ? normalizedCurrent
    : "sunflower";
  const [selectedPlant, setSelectedPlant] = useState<PlantType>(initialPlant);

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
        aria-labelledby="restart-modal-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl sm:p-6"
      >
        <div className="flex items-center gap-4">
          <Plant
            plantType={habit.plantType}
            stage="seed"
            state="dead"
            size="md"
          />
          <div>
            <h2 id="restart-modal-title" className="text-lg font-bold">
              Restart {habit.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Life happens. Plant a fresh seed for &ldquo;{habit.name}&rdquo; at streak 0 — keep the same plant or pick any unlocked seed.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <PlantPicker
            unlockedSeeds={unlockedSeeds}
            value={selectedPlant}
            onChange={setSelectedPlant}
            label="Pick a fresh seed"
          />
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRestart(habit.id, selectedPlant)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 dark:text-slate-950"
          >
            {busy ? "Planting..." : "Plant fresh seed"}
          </button>
        </div>
      </div>
    </div>
  );
}