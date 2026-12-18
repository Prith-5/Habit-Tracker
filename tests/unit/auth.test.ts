import { describe, expect, it } from "vitest";
import {
  buildSignInRateLimitKey,
  checkSignInRateLimit,
  clearSignInRateLimit,
  recordFailedSignInAttempt,
} from "@/lib/auth/rate-limit";
import {
  signInSchema,
  signupSchema,
  timezoneSchema,
} from "@/lib/auth/schemas";

describe("Auth Schemas", () => {
  it("validates signup email, password length, and IANA timezone", () => {
    const valid = signupSchema.safeParse({
      email: "  Gardener@Example.COM ",
      password: "supersecretpassword",
      timezone: "America/Los_Angeles",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("gardener@example.com");
      expect(valid.data.timezone).toBe("America/Los_Angeles");
    }

    const badTz = signupSchema.safeParse({
      email: "a@b.com",
      password: "password123",
      timezone: "Mars/Olympus_Mons",
    });
    expect(badTz.success).toBe(false);

    const shortPw = signupSchema.safeParse({
      email: "a@b.com",
      password: "short",
      timezone: "UTC",
    });
    expect(shortPw.success).toBe(false);
  });

  it("validates signIn and timezone schemas", () => {
    expect(
      signInSchema.safeParse({ email: "a@b.com", password: "x" }).success,
    ).toBe(true);
    expect(timezoneSchema.safeParse({ timezone: "Asia/Kolkata" }).success).toBe(
      true,
    );
    expect(timezoneSchema.safeParse({ timezone: "Invalid/Zone" }).success).toBe(
      false,
    );
  });
});

describe("Sign-in Rate Limiter", () => {
  it("blocks after 10 failed attempts within 15 minutes and resets on clear", () => {
    const key = buildSignInRateLimitKey("127.0.0.1", "test@example.com");
    clearSignInRateLimit(key);

    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 10; i++) {
      expect(checkSignInRateLimit(key, t0 + i * 1000).allowed).toBe(true);
      recordFailedSignInAttempt(key, t0 + i * 1000);
    }

    const blocked = checkSignInRateLimit(key, t0 + 15_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Expires after 15 minutes
    const afterWindow = checkSignInRateLimit(key, t0 + 15 * 60 * 1000 + 1000);
    expect(afterWindow.allowed).toBe(true);

    clearSignInRateLimit(key);
  });
});
