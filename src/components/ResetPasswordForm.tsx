// src/components/ResetPasswordForm.tsx
"use client";

import { useState } from "react";
import Link from "next/link";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 transition focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      let data: { error?: string } = {};
      try {
        data = (await res.json()) as { error?: string };
      } catch {
        // Non-JSON response
      }

      if (!res.ok) {
        setError(data.error ?? "Could not update password. Please try again.");
      } else {
        setDone(true);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-[var(--border)]/90 bg-[var(--surface)]/85 p-6 text-center shadow-2xl shadow-black/10 backdrop-blur-md sm:p-8 dark:shadow-black/40">
        <h1 className="text-2xl font-bold tracking-tight">Invalid reset link</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          This password reset link is missing a token. Request a fresh link to
          continue.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/forgot-password"
            className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] dark:text-slate-950"
          >
            Request a new link
          </Link>
          <Link
            href="/login"
            className="text-sm font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-[var(--border)]/90 bg-[var(--surface)]/85 p-6 shadow-2xl shadow-black/10 backdrop-blur-md sm:p-8 dark:shadow-black/40">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)]/12 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          New password
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-[1.65rem]">
          {done ? "Password updated" : "Choose a new password"}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          {done
            ? "Your password has been changed. Sign in with your new password to get back to your garden."
            : "Pick a new password that is at least 8 characters long."}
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

      {done ? (
        <Link
          href="/login"
          className="block w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 dark:text-slate-950"
        >
          Sign in
        </Link>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="reset-password" className="block text-sm font-medium">
                New password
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
              id="reset-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-sm font-medium"
            >
              Confirm new password
            </label>
            <input
              id="reset-confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
              placeholder="Repeat your new password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 disabled:opacity-60 dark:text-slate-950"
          >
            {submitting ? "Updating password..." : "Update password"}
          </button>
        </form>
      )}

      {!done && (
        <div className="mt-6 flex items-center justify-center gap-4 border-t border-[var(--border)]/70 pt-5 text-sm">
          <Link
            href="/forgot-password"
            className="font-medium text-[var(--text-muted)] underline-offset-4 hover:text-[var(--accent)] hover:underline"
          >
            Request new link
          </Link>
          <span aria-hidden="true" className="text-[var(--border)]">
            ·
          </span>
          <Link
            href="/login"
            className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </div>
      )}
    </div>
  );
}