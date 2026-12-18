import { cookies } from "next/headers";
import { diffDays, isValidDateKey, parseDateKey, toDateKey, type DateKey } from "@/lib/game";

export const DEV_FAKE_DATE_COOKIE = "garden_dev_date";

export function isDevDateOverrideAllowed(): boolean {
  return false;
}

/**
 * Converts a calendar DateKey into a UTC Date instant that maps back to
 * that exact calendar date in `timezone`.
 */
export function dateKeyToInstantInTimezone(
  dateKey: DateKey,
  timezone: string,
): Date {
  const [year, month, day] = parseDateKey(dateKey);
  let candidate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const resolved = toDateKey(candidate, timezone);
  const delta = diffDays(dateKey, resolved);
  if (delta !== 0) {
    candidate = new Date(candidate.getTime() + delta * 86_400_000);
  }
  return candidate;
}

/**
 * Returns the effective "now" instant for the current request.
 * In non-production environments, honors the dev-only fake date cookie if set.
 */
export async function getServerNow(timezone: string): Promise<{
  now: Date;
  isFakeDate: boolean;
  fakeDateKey: DateKey | null;
}> {
  if (isDevDateOverrideAllowed()) {
    try {
      const cookieStore = await cookies();
      const raw = cookieStore.get(DEV_FAKE_DATE_COOKIE)?.value;
      if (raw && isValidDateKey(raw)) {
        return {
          now: dateKeyToInstantInTimezone(raw, timezone),
          isFakeDate: true,
          fakeDateKey: raw,
        };
      }
    } catch {
      // cookies() unavailable outside request context
    }
  }

  return {
    now: new Date(),
    isFakeDate: false,
    fakeDateKey: null,
  };
}
