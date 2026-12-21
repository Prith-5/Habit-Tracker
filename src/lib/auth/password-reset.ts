// src/lib/auth/password-reset.ts
import { createHash, randomBytes } from "node:crypto";

export const RESET_TOKEN_TTL_MINUTES = 60;

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_IP = 15;
const MAX_REQUESTS_PER_EMAIL = 5;

const globalForResetLimit = globalThis as unknown as {
  passwordResetAttempts: Map<string, number[]> | undefined;
};

const resetAttemptsMap =
  globalForResetLimit.passwordResetAttempts ?? new Map<string, number[]>();

if (process.env.NODE_ENV !== "production") {
  globalForResetLimit.passwordResetAttempts = resetAttemptsMap;
}

export function generateResetToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = randomBytes(32).toString("base64url");
  return {
    rawToken,
    tokenHash: hashResetToken(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000),
  };
}

export function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function buildResetUrl(rawToken: string): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const baseUrl =
    configured ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");

  if (!baseUrl) {
    throw new Error("APP_URL environment variable is missing in production.");
  }

  const parsed = new URL(baseUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("APP_URL must start with http:// or https://.");
  }

  const url = new URL("/reset-password", parsed);
  url.searchParams.set("token", rawToken);
  return url.toString();
}

export function extractRequestIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

function consumeRateSlot(
  key: string,
  maxAttempts: number,
  nowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const cutoff = nowMs - RATE_WINDOW_MS;
  const recent = (resetAttemptsMap.get(key) ?? []).filter((t) => t > cutoff);

  if (recent.length >= maxAttempts) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterMs = Math.max(1000, oldest + RATE_WINDOW_MS - nowMs);
    resetAttemptsMap.set(key, recent);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recent.push(nowMs);
  resetAttemptsMap.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkResetRequestRateLimit(
  ip: string,
  email: string,
  nowMs: number = Date.now(),
): {
  allowed: boolean;
  reason?: "ip" | "email";
  retryAfterSeconds: number;
} {
  const ipCheck = consumeRateSlot(
    `ip:${ip.trim() || "unknown"}`,
    MAX_REQUESTS_PER_IP,
    nowMs,
  );
  if (!ipCheck.allowed) {
    return {
      allowed: false,
      reason: "ip",
      retryAfterSeconds: ipCheck.retryAfterSeconds,
    };
  }

  const emailCheck = consumeRateSlot(
    `email:${email.trim().toLowerCase()}`,
    MAX_REQUESTS_PER_EMAIL,
    nowMs,
  );
  if (!emailCheck.allowed) {
    return {
      allowed: false,
      reason: "email",
      retryAfterSeconds: emailCheck.retryAfterSeconds,
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}