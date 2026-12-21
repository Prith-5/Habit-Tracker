// src/components/ForgotPasswordForm.tsx
"use client";

import { useState } from "react";
import Link from "next/link";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 transition focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      let data: { error?: string; message?: string } = {};
      try {
        data = (await res.json()) as { error?: string; message?: string };
      } catch {
        // Non-JSON response
      }

      if (!res.ok) {
        setError(data.error ?? "Could not request a reset link. Please try again.");
      } else {
        setSuccess(
          data.message ??
            "If an account exists for that email, we sent a password reset link.",
        );
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-[var(--border)]/90 bg-[var(--surface)]/85 p-6 shadow-2xl shadow-black/10 backdrop-blur-md sm:p-8 dark:shadow-black/40">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)]/12 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          Account recovery
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-[1.65rem]">
          Forgot your password?
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          Enter the email you signed up with and we&apos;ll send a link to choose
          a new password.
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

      {success && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-4 py-3 text-sm text-[var(--text)]"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="forgot-email"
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

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 disabled:opacity-60 dark:text-slate-950"
        >
          {submitting ? "Sending link..." : "Send reset link"}
        </button>
      </form>

      <div className="mt-6 border-t border-[var(--border)]/70 pt-5 text-center text-sm">
        <Link
          href="/login"
          className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}