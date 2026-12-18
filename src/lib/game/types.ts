export type DateKey = `${number}-${string}-${string}`;

export type StarterPlantType =
  | "sunflower"
  | "rose"
  | "tulip"
  | "lavender"
  | "cactus"
  | "sakura";

export type EarnedPlantType = "lotus" | "hibiscus";

export type PlantType = StarterPlantType | EarnedPlantType;

export type PlantStage =
  | "seed"
  | "sprout"
  | "seedling"
  | "bud"
  | "bloom"
  | "fully_grown";

export type PlantState = "growing" | "thirsty" | "dying" | "dead";

export interface SeedInfo {
  id: PlantType;
  name: string;
  description: string;
  starter: boolean;
  unlockCondition: string;
}

export interface HabitGameInput {
  id: string;
  name: string;
  plantType: string;
  status: "alive" | "dead";
  startedAt: Date;
  rainDaysEarned: number;
  rainDaysUsed: number;
  bestStreak: number;
  targetDays?: readonly number[];
  checkInDates: readonly string[];
  rainDayDates: readonly string[];
}

export interface EvaluatedHabit {
  todayKey: DateKey;
  startDateKey: DateKey;
  wateredToday: boolean;
  rainDayYesterday: boolean;
  streak: number;
  atRiskStreak: number;
  longestStreak: number;
  stage: PlantStage;
  state: PlantState;
  isThirsty: boolean;
  isDead: boolean;
  daysSinceLastWatered: number | null;
  diesInDays: number | null;
  rainDaysAvailable: number;
  canUseRainDay: boolean;
  canUndoToday: boolean;
  lastWateredDateKey: DateKey | null;
  targetDays: number[];
  isScheduledToday: boolean;
  isRestDayToday: boolean;
  lastMissedScheduledDateKey: DateKey | null;
}