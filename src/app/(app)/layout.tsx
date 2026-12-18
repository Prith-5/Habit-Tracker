// src/app/(app)/layout.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { toDateKey } from "@/lib/game";
import { getServerNow, isDevDateOverrideAllowed } from "@/lib/time/now";
import { AppGardenBackdrop } from "@/components/AppGardenBackdrop";
import { AppNav } from "@/components/AppNav";
import { DevDateControl } from "@/components/DevDateControl";
import { ThemeSkyToggle } from "@/components/ThemeSkyToggle";
import { TimezoneSync } from "@/components/TimezoneSync";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const devAllowed = isDevDateOverrideAllowed();
  const { now, isFakeDate } = await getServerNow(user.timezone);
  const effectiveDateKey = toDateKey(now, user.timezone);

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      {/* Illustrated birds, bushes & plants backdrop */}
      <AppGardenBackdrop />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--cta)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--cta-fg)]"
      >
        Skip to main content
      </a>

      {devAllowed && (
        <div className="relative z-30">
          <DevDateControl
            key={effectiveDateKey}
            effectiveDateKey={effectiveDateKey}
            isFakeDate={isFakeDate}
          />
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-[var(--border)]/75 bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link
            href="/today"
            className="inline-flex items-center gap-2.5 rounded-lg text-base font-bold tracking-tight text-[var(--hero-heading)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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

          <div className="order-3 flex w-full justify-center md:order-2 md:w-auto">
            <AppNav />
          </div>

          <div className="order-2 flex items-center gap-2.5 text-xs text-[var(--text-muted)] md:order-3">
            <span
              className="hidden max-w-[200px] truncate lg:inline"
              title={`${user.email} · ${user.timezone}`}
            >
              {user.email}
            </span>
            <ThemeSkyToggle variant="compact" />
            <form action={handleSignOut}>
              <button
                type="submit"
                className="rounded-full border border-[var(--border)] bg-[var(--bg)]/70 px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <TimezoneSync storedTimezone={user.timezone} />

      <main
        id="main-content"
        className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pt-7 pb-44 sm:px-8 sm:pt-9 sm:pb-48"
      >
        {children}
      </main>
    </div>
  );
}