import { z } from "zod";
import { isValidTimezone } from "@/lib/game";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please enter a valid email address."));

export const signupSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  timezone: z
    .string()
    .trim()
    .refine((tz) => isValidTimezone(tz), {
      message: "Invalid IANA timezone.",
    })
    .default("UTC"),
});

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required.").max(128),
});

export const timezoneSchema = z.object({
  timezone: z
    .string()
    .trim()
    .refine((tz) => isValidTimezone(tz), {
      message: "Invalid IANA timezone.",
    }),
});
