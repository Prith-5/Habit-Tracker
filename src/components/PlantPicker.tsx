"use client";

import { SEEDS, type PlantType } from "@/lib/game";
import { SeedCard } from "./SeedCard";

interface PlantPickerProps {
  unlockedSeeds: readonly string[];
  value: PlantType;
  onChange: (plantType: PlantType) => void;
  label?: string;
}

export function PlantPicker({
  unlockedSeeds,
  value,
  onChange,
  label = "Choose a plant",
}: PlantPickerProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </legend>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {SEEDS.map((seed) => {
          const unlocked = seed.starter || unlockedSeeds.includes(seed.id);
          return (
            <SeedCard
              key={seed.id}
              seed={seed}
              unlocked={unlocked}
              selected={value === seed.id}
              compact
              onSelect={() => {
                if (unlocked) onChange(seed.id);
              }}
            />
          );
        })}
      </div>
    </fieldset>
  );
}