// src/components/AuthForm.tsx
"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { TIMEZONE_OPTIONS, matchTimezoneOption } from "@/lib/timezones";

interface AuthFormProps {
  mode: "login" | "signup";
}

const emptySubscribe = () => () => {};

function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 transition focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30";

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const detectedTimezone = useSyncExternalStore(
    emptySubscribe,
    getBrowserTimezone,
    () => "UTC",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [timezoneOverride, setTimezoneOverride] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const timezone = timezoneOverride ?? matchTimezoneOption(detectedTimezone);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, timezone }),
        });

        let data: { error?: string } = {};
        try {
          data = (await res.json()) as { error?: string };
        } catch {
          // Non-JSON response (server error)
        }
        if (!res.ok) {
          setError(data.error ?? "Could not create account. Please try again.");
          setSubmitting(false);
          return;
        }
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (!result || result.error) {
        if (result?.code === "rate_limited") {
          setError(
            "Too many sign-in attempts. Please wait a few minutes and try again.",
          );
        } else if (mode === "signup") {
          setError(
            "Your account was created, but automatic sign-in failed. Please sign in.",
          );
          router.push("/login");
          return;
        } else {
          setError("Invalid email or password.");
        }
        setSubmitting(false);
        return;
      }

      // Full navigation so the new session cookie is picked up by server components.
      window.location.assign("/today");
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-[var(--border)]/90 bg-[var(--surface)]/85 p-6 shadow-2xl shadow-black/10 backdrop-blur-md sm:p-8 dark:shadow-black/40">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)]/12 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {mode === "login" ? "Your daily patch" : "Start growing"}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-[1.65rem]">
          {mode === "login" ? "Welcome back" : "Plant your garden"}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          {mode === "login"
            ? "Sign in to water your habits and keep your streak alive."
            : "Create an account to turn daily habits into living plants."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="auth-password" className="block text-sm font-medium">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--accent)] focus:outline-none focus:underline"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={mode === "signup" ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
          />
        </div>

        {mode === "signup" && (
          <div>
            <label htmlFor="auth-timezone" className="block text-sm font-medium">
              Your timezone
            </label>
            <select
              id="auth-timezone"
              name="timezone"
              value={timezone}
              onChange={(e) => setTimezoneOverride(e.target.value)}
              className={inputClass}
            >
              {TIMEZONE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Preselected from your device. Your day resets at midnight in this
              timezone, and you can change it later.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 disabled:opacity-60 dark:text-slate-950"
        >
          {submitting
            ? mode === "login"
              ? "Signing in..."
              : "Creating account..."
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <div className="mt-6 space-y-3 border-t border-[var(--border)]/70 pt-5 text-center text-sm">
        <p className="text-[var(--text-muted)]">
          {mode === "login" ? (
            <>
              New to Garden?{" "}
              <Link
                href="/signup"
                className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </>
          )}
        </p>

        <p className="text-xs text-[var(--text-muted)]">
          Just exploring?{" "}
          <Link
            href="/try"
            className="font-medium text-[var(--text)] underline decoration-[var(--border)] underline-offset-4 transition hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
          >
            Water a sample plant without an account
          </Link>
        </p>
      </div>
    </div>
  );
}