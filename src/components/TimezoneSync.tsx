"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

interface TimezoneSyncProps {
  storedTimezone: string;
}

const emptySubscribe = () => () => {};

function getBrowserTimezone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/** Treats aliases such as Asia/Calcutta and Asia/Kolkata as the same zone. */
function sameZone(a: string, b: string): boolean {
  if (a === b) return true;
  try {
    const year = new Date().getFullYear();
    return [new Date(Date.UTC(year, 0, 1)), new Date(Date.UTC(year, 6, 1))].every(
      (d) => {
        const fmt = (tz: string) =>
          new Intl.DateTimeFormat("en-US", {
            timeZone: tz,
            dateStyle: "short",
            timeStyle: "long",
            hour12: false,
          }).format(d);
        return fmt(a) === fmt(b);
      },
    );
  } catch {
    return false;
  }
}

export function TimezoneSync({ storedTimezone }: TimezoneSyncProps) {
  const router = useRouter();
  const detected = useSyncExternalStore(
    emptySubscribe,
    getBrowserTimezone,
    () => null,
  );
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (dismissed || !detected || sameZone(detected, storedTimezone)) return null;

  async function update() {
    if (!detected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/user/timezone", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: detected }),
      });
      if (!res.ok) {
        setError("Could not update your timezone. Please try again.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div
      role="status"
      className="border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-sm"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <span>
          Your device is in <strong>{detected}</strong>, but your garden uses{" "}
          <strong>{storedTimezone}</strong>. Your day resets at midnight in your
          garden&apos;s timezone.
        </span>
        <span className="flex items-center gap-2">
          {error && <span className="text-[var(--danger)]">{error}</span>}
          <button
            type="button"
            onClick={update}
            disabled={busy}
            className="rounded-md bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-slate-950"
          >
            {busy ? "Updating..." : `Switch to ${detected}`}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-md border border-[var(--border)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface)]"
          >
            Keep {storedTimezone}
          </button>
        </span>
      </div>
    </div>
  );
}