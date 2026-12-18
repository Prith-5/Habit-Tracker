// src/components/AuthShell.tsx
import Link from "next/link";
import { GardenBackdrop } from "@/components/GardenBackdrop";
import { ThemeSkyToggle } from "@/components/ThemeSkyToggle";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden">
      <GardenBackdrop />

      {/* Interactive Sun / Moon toggle floating in the sky (desktop & tablet) */}
      <div className="fixed right-8 top-20 z-20 hidden sm:block">
        <ThemeSkyToggle variant="sky" />
      </div>

      <header className="relative z-10 flex w-full items-center justify-between px-5 py-3.5 sm:px-8 sm:py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-lg font-bold tracking-tight text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)] ring-1 ring-[var(--accent)]/25"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path
                d="M12 20V11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M12 12C12 7.5 15.5 5 20 5C20 9.5 17 12.5 12 12Z"
                fill="currentColor"
                opacity="0.9"
              />
              <path
                d="M12 14C12 10 9 7.5 4.5 7.5C4.5 11.5 7.5 14.5 12 14Z"
                fill="currentColor"
                opacity="0.65"
              />
            </svg>
          </span>
          <span>Garden</span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeSkyToggle variant="compact" className="sm:hidden" />
          <Link
            href="/try"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] shadow-xs backdrop-blur-md transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <span>Try interactive demo</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-3 sm:py-4">
        {children}
      </main>
    </div>
  );
}