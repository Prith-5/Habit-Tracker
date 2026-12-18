// src/app/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { GardenBackdrop } from "@/components/GardenBackdrop";
import { ThemeSkyToggle } from "@/components/ThemeSkyToggle";

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/today");
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden">
      <GardenBackdrop />

      {/* Interactive Sun / Moon toggle floating in the sky (desktop & tablet) */}
      <div className="fixed right-8 top-20 z-20 hidden sm:block">
        <ThemeSkyToggle variant="sky" />
      </div>

      {/* Corner-aligned header matching AuthShell */}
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
            href="/login"
            className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-4 py-1.5 text-xs font-semibold text-[var(--text)] shadow-xs backdrop-blur-md transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Main single-screen hero */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 pb-24 pt-4 text-center sm:pb-28">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)]/80 bg-[var(--surface)]/75 px-3.5 py-1 text-xs font-semibold text-[var(--accent)] shadow-xs backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span>Habit tracker that grows</span>
        </div>

        <h1 className="mt-6 text-4xl font-extrabold leading-[1.03] tracking-[-0.035em] text-[var(--hero-heading)] sm:text-6xl md:text-7xl">
          Every habit you
          <br />
          keep waters a plant.
        </h1>

        <p className="mt-5 max-w-xl text-base font-medium leading-relaxed text-[var(--text-muted)] sm:text-lg">
          Garden is a habit tracker that grows. Check in daily to sprout, bud,
          and bloom—missed days make plants droop, and rain days rescue your
          streak.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)] shadow-md shadow-black/10 transition hover:bg-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
          >
            Start your garden
          </Link>
          <Link
            href="/try"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 px-6 py-3 text-sm font-semibold text-[var(--text)] shadow-sm backdrop-blur-md transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
          >
            <span>Try a sample plant</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Quiet 5-stage preview row */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-muted)]">
          <span>Day 1 Sprout</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Day 3 Seedling</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Day 7 Bud</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Day 14 Bloom</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Day 30 Full Grown</span>
        </div>
      </main>
    </div>
  );
}