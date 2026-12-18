"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, type DateKey } from "@/lib/game";

interface DevDateControlProps {
  effectiveDateKey: DateKey;
  isFakeDate: boolean;
}

export function DevDateControl({
  effectiveDateKey,
  isFakeDate,
}: DevDateControlProps) {
  const router = useRouter();
  const [dateInput, setDateInput] = useState<string>(effectiveDateKey);
  const [busy, setBusy] = useState(false);

  async function applyDate(nextDate: string | null) {
    setBusy(true);
    try {
      const res = await fetch("/api/dev/date", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: nextDate }),
      });
      if (res.ok) {
        if (nextDate) setDateInput(nextDate);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside
      aria-label="Developer fake date control"
      className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            Dev Clock
          </span>
          <span>
            Effective today: <strong>{effectiveDateKey}</strong>{" "}
            {isFakeDate ? "(fake date active)" : "(real clock)"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="dev-fake-date-input" className="sr-only">
            Set fake today&apos;s date
          </label>
          <input
            id="dev-fake-date-input"
            type="date"
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <button
            type="button"
            disabled={busy || !dateInput}
            onClick={() => applyDate(dateInput)}
            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
          >
            Set date
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => applyDate(addDays(effectiveDateKey, 1))}
            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
          >
            +1 day
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => applyDate(addDays(effectiveDateKey, 2))}
            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
          >
            +2 days
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => applyDate(addDays(effectiveDateKey, 8))}
            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-medium hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
          >
            +8 days
          </button>
          {isFakeDate && (
            <button
              type="button"
              disabled={busy}
              onClick={() => applyDate(null)}
              className="rounded border border-amber-500/40 bg-amber-500/20 px-2 py-1 font-semibold text-amber-900 hover:bg-amber-500/30 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50 dark:text-amber-200"
            >
              Reset clock
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
