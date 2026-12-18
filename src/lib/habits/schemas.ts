import { z } from "zod";
import { isValidPlantType, type PlantType } from "@/lib/game";

const plantTypeSchema = z
  .string()
  .refine((val): val is PlantType => isValidPlantType(val), {
    message: "Please choose a valid plant type.",
  });

const targetDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .min(1, "Select at least one active day.")
  .max(7, "Select at most 7 days.")
  .transform((days) => Array.from(new Set(days)).sort((a, b) => a - b));

const noteSchema = z
  .string()
  .trim()
  .max(200, "Note must be 200 characters or fewer.")
  .transform((val) => (val.length > 0 ? val : null))
  .nullable()
  .optional();

export const createHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Habit name is required.")
    .max(80, "Habit name must be 80 characters or fewer."),
  plantType: plantTypeSchema,
  targetDays: targetDaysSchema.optional(),
});

export const renameHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Habit name is required.")
    .max(80, "Habit name must be 80 characters or fewer."),
});

export const updateHabitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Habit name is required.")
      .max(80, "Habit name must be 80 characters or fewer.")
      .optional(),
    targetDays: targetDaysSchema.optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.targetDays !== undefined,
    { message: "Provide a habit name or target days to update." },
  );

export const checkInBodySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .optional(),
  note: noteSchema,
});

export const checkInNoteSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .optional(),
  note: noteSchema,
});

export const reorderHabitsSchema = z.object({
  orderedIds: z
    .array(z.string().min(1))
    .min(1, "Provide at least one habit ID."),
});

export const restartHabitSchema = z.object({
  plantType: plantTypeSchema.optional(),
});