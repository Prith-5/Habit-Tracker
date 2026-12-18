export interface TimezoneOption {
  id: string; // IANA timezone used by the app
  label: string; // text shown in the dropdown
}

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { id: "UTC", label: "UTC (UTC+0)" },
  { id: "Europe/London", label: "UK & Ireland — London, Dublin (UTC+0)" },
  { id: "Europe/Paris", label: "Central Europe — Paris, Berlin (UTC+1)" },
  { id: "Europe/Athens", label: "Eastern Europe — Athens, Helsinki (UTC+2)" },
  { id: "Asia/Dubai", label: "Gulf — Dubai, Muscat (UTC+4)" },
  { id: "Asia/Kolkata", label: "India — New Delhi, Mumbai (UTC+5:30)" },
  { id: "Asia/Shanghai", label: "China & Singapore — Beijing, Shanghai (UTC+8)" },
  { id: "Asia/Tokyo", label: "Japan & Korea — Tokyo, Seoul (UTC+9)" },
  { id: "Australia/Sydney", label: "Australia Eastern — Sydney, Melbourne (UTC+10)" },
  { id: "America/New_York", label: "Eastern — New York, Toronto (UTC-5)" },
  { id: "America/Chicago", label: "Central — Chicago, Dallas (UTC-6)" },
  { id: "America/Denver", label: "Mountain — Denver, Calgary (UTC-7)" },
  { id: "America/Los_Angeles", label: "Pacific — Los Angeles, Vancouver (UTC-8)" },
  { id: "America/Sao_Paulo", label: "Brasília — São Paulo, Buenos Aires (UTC-3)" },
];

function offsetMinutes(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/** Picks the listed timezone that matches the device's UTC offsets all year. */
export function matchTimezoneOption(detected: string): string {
  if (TIMEZONE_OPTIONS.some((o) => o.id === detected)) return detected;
  try {
    const year = new Date().getFullYear();
    const samples = [new Date(Date.UTC(year, 0, 1)), new Date(Date.UTC(year, 6, 1))];
    for (const option of TIMEZONE_OPTIONS) {
      if (samples.every((d) => offsetMinutes(option.id, d) === offsetMinutes(detected, d))) {
        return option.id;
      }
    }
  } catch {
    // fall through to UTC
  }
  return "UTC";
}