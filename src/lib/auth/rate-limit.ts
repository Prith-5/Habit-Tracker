interface RateLimitEntry {
  timestamps: number[];
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

const globalForRateLimit = globalThis as unknown as {
  signInAttempts: Map<string, RateLimitEntry> | undefined;
};

const attemptsMap =
  globalForRateLimit.signInAttempts ?? new Map<string, RateLimitEntry>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.signInAttempts = attemptsMap;
}

function prune(timestamps: number[], nowMs: number): number[] {
  const cutoff = nowMs - WINDOW_MS;
  return timestamps.filter((t) => t > cutoff);
}

/**
 * Checks whether the given key has exceeded the allowed sign-in attempt rate.
 */
export function checkSignInRateLimit(
  key: string,
  nowMs: number = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const entry = attemptsMap.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const recent = prune(entry.timestamps, nowMs);
  if (recent.length === 0) {
    attemptsMap.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  entry.timestamps = recent;
  if (recent.length >= MAX_ATTEMPTS) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterMs = Math.max(1000, oldest + WINDOW_MS - nowMs);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedSignInAttempt(
  key: string,
  nowMs: number = Date.now(),
): void {
  const entry = attemptsMap.get(key);
  const recent = entry ? prune(entry.timestamps, nowMs) : [];
  recent.push(nowMs);
  attemptsMap.set(key, { timestamps: recent });
}

export function clearSignInRateLimit(key: string): void {
  attemptsMap.delete(key);
}

export function buildSignInRateLimitKey(ip: string, email: string): string {
  return `${ip.trim() || "unknown"}:${email.trim().toLowerCase()}`;
}
