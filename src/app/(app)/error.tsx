"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-2xl border border-[var(--danger)]/40 bg-[var(--surface)] p-6 text-center shadow-sm"
    >
      <h1 className="text-lg font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        {error.message || "An unexpected error occurred while loading your garden."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] dark:text-slate-950"
      >
        Try again
      </button>
    </div>
  );
}
