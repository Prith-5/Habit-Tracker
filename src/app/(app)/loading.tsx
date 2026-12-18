export default function AppLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="space-y-4 py-8"
    >
      <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <div className="h-32 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <div className="h-32 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <p className="text-center text-xs text-[var(--text-muted)]">
        Loading your garden...
      </p>
    </div>
  );
}
