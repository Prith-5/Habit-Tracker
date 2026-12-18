import type { PlantType, SeedInfo } from "./types";

export const SEEDS: readonly SeedInfo[] = [
  {
    id: "sunflower",
    name: "Sunflower",
    description: "Bright, steady, and loves morning check-ins.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "rose",
    name: "Rose",
    description: "Classic velvety petals that reward daily devotion.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "tulip",
    name: "Tulip",
    description: "Crisp petals that open wider with every streak.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "lavender",
    name: "Lavender",
    description: "Calm violet spikes built for mindful daily rituals.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "cactus",
    name: "Cactus",
    description: "Stoic desert companion that thrives on steady patience.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "sakura",
    name: "Sakura",
    description: "Delicate spring blossoms that celebrate gentle momentum.",
    starter: true,
    unlockCondition: "Starter seed — available from day one",
  },
  {
    id: "lotus",
    name: "Lotus",
    description: "Sacred water bloom rising serene and strong with practice.",
    starter: false,
    unlockCondition: "Reach 50 total check-ins across all habits",
  },
  {
    id: "hibiscus",
    name: "Hibiscus",
    description: "Vibrant tropical blossom unlocked by deep dedication.",
    starter: false,
    unlockCondition: "Reach a 21-day streak on any habit",
  },
] as const;

export const STARTER_SEED_IDS: readonly PlantType[] = SEEDS.filter(
  (s) => s.starter,
).map((s) => s.id);

export const ALL_SEED_IDS: readonly PlantType[] = SEEDS.map((s) => s.id);

export const LOTUS_CHECKIN_THRESHOLD = 50;
export const HIBISCUS_STREAK_THRESHOLD = 21;

// Backward-compatible aliases in case index.ts or tests still import the old names
export const MONSTERA_CHECKIN_THRESHOLD = LOTUS_CHECKIN_THRESHOLD;
export const MOONFLOWER_STREAK_THRESHOLD = HIBISCUS_STREAK_THRESHOLD;

export function getSeedById(id: string): SeedInfo | undefined {
  return SEEDS.find((s) => s.id === id);
}

export function isValidPlantType(id: string): id is PlantType {
  return ALL_SEED_IDS.includes(id as PlantType);
}

/**
 * Evaluates which permanent seeds should be unlocked given current stats.
 * Returns the merged, deduplicated list of unlocked seed IDs.
 */
export function evaluateUnlockedSeeds(params: {
  currentlyUnlocked: readonly string[];
  totalCheckIns: number;
  currentStreak: number;
}): PlantType[] {
  const unlocked = new Set<string>(STARTER_SEED_IDS);
  for (const seed of params.currentlyUnlocked) {
    if (seed === "monstera") {
      unlocked.add("lotus");
    } else if (seed === "moonflower") {
      unlocked.add("hibiscus");
    } else if (isValidPlantType(seed)) {
      unlocked.add(seed);
    }
  }

  if (params.totalCheckIns >= LOTUS_CHECKIN_THRESHOLD) {
    unlocked.add("lotus");
  }
  if (params.currentStreak >= HIBISCUS_STREAK_THRESHOLD) {
    unlocked.add("hibiscus");
  }

  return ALL_SEED_IDS.filter((id) => unlocked.has(id));
}