import type { DateKey } from "./types";

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks whether an IANA timezone identifier is supported by Intl.DateTimeFormat.
 */
export function isValidTimezone(timezone: string): boolean {
  if (!timezone || typeof timezone !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates and parses a YYYY-MM-DD calendar date key into [year, month, day].
 */
export function parseDateKey(dateKey: string): [number, number, number] {
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new Error(`Invalid date key: "${dateKey}". Expected YYYY-MM-DD.`);
  }
  const parts = dateKey.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: "${dateKey}".`);
  }

  return [year, month, day];
}

export function isValidDateKey(value: string): value is DateKey {
  try {
    parseDateKey(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Converts a UTC Date instant into the YYYY-MM-DD calendar date in the user's timezone.
 */
export function toDateKey(instant: Date, timezone: string): DateKey {
  const tz = isValidTimezone(timezone) ? timezone : "UTC";
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(instant);
  let year = "";
  let month = "";
  let day = "";

  for (const part of parts) {
    if (part.type === "year") year = part.value;
    else if (part.type === "month") month = part.value;
    else if (part.type === "day") day = part.value;
  }

  return `${year}-${month}-${day}` as DateKey;
}

/**
 * Adds a whole number of calendar days to a YYYY-MM-DD DateKey without DST drift.
 */
export function addDays(dateKey: DateKey, deltaDays: number): DateKey {
  const [year, month, day] = parseDateKey(dateKey);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = String(utc.getUTCFullYear()).padStart(4, "0");
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}` as DateKey;
}

/**
 * Returns the signed integer number of calendar days from earlierDateKey to laterDateKey.
 */
export function diffDays(laterDateKey: DateKey, earlierDateKey: DateKey): number {
  const [y1, m1, d1] = parseDateKey(laterDateKey);
  const [y2, m2, d2] = parseDateKey(earlierDateKey);
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((ms1 - ms2) / 86_400_000);
}

/**
 * Returns true if dateKey is strictly in the future relative to `now` in `timezone`.
 */
export function isFutureDateKey(
  dateKey: DateKey,
  now: Date,
  timezone: string,
): boolean {
  const todayKey = toDateKey(now, timezone);
  return dateKey > todayKey;
}

/**
 * Returns all DateKeys in a given (year, month 1..12) along with leading weekday offset (0=Sun..6=Sat).
 */
export function getMonthCalendarDays(
  year: number,
  month: number,
): {
  leadingEmptyDays: number;
  days: DateKey[];
} {
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month: ${month}`);
  }
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const leadingEmptyDays = firstOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days: DateKey[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const y = String(year).padStart(4, "0");
    const m = String(month).padStart(2, "0");
    const dayStr = String(d).padStart(2, "0");
    days.push(`${y}-${m}-${dayStr}` as DateKey);
  }

  return { leadingEmptyDays, days };
}
