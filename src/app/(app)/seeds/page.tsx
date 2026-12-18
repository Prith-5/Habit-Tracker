import { redirect } from "next/navigation";
import {
  HIBISCUS_STREAK_THRESHOLD,
  LOTUS_CHECKIN_THRESHOLD,
  SEEDS,
  STARTER_SEED_IDS,
  isValidPlantType,
} from "@/lib/game";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getUserGardenSnapshot } from "@/lib/db/habits";
import { getServerNow } from "@/lib/time/now";
import { SeedCard } from "@/components/SeedCard";

export const dynamic = "force-dynamic";

export default async function SeedsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { now } = await getServerNow(user.timezone);
  const snapshot = await getUserGardenSnapshot(user.id, now);
  const maxBestStreak = snapshot.habits.reduce(
    (max, h) => Math.max(max, h.bestStreak, h.evaluation.streak),
    0,
  );

  const unlockedSet = new Set<string>(STARTER_SEED_IDS);
  for (const id of snapshot.unlockedSeeds) {
    if (id === "monstera") {
      unlockedSet.add("lotus");
    } else if (id === "moonflower") {
      unlockedSet.add("hibiscus");
    } else if (isValidPlantType(id)) {
      unlockedSet.add(id);
    }
  }

  const starters = SEEDS.filter((s) => s.starter);
  const earned = SEEDS.filter((s) => !s.starter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Seed Catalogue</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Unlock rare plants through total check-ins and habit streaks. Unlocks are permanent.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold">
          {unlockedSet.size} of {SEEDS.length} seeds unlocked
        </div>
      </div>

      <section className="space-y-3" aria-labelledby="starter-seeds-heading">
        <h2 id="starter-seeds-heading" className="text-lg font-semibold">
          Starter Seeds
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {starters.map((seed) => (
            <SeedCard
              key={seed.id}
              seed={seed}
              unlocked={unlockedSet.has(seed.id)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="earned-seeds-heading">
        <h2 id="earned-seeds-heading" className="text-lg font-semibold">
          Earned Seeds
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {earned.map((seed) => {
            const unlocked = unlockedSet.has(seed.id);
            const progressLabel =
              seed.id === "lotus"
                ? `${Math.min(snapshot.totalCheckIns, LOTUS_CHECKIN_THRESHOLD)} / ${LOTUS_CHECKIN_THRESHOLD} total check-ins`
                : `${Math.min(maxBestStreak, HIBISCUS_STREAK_THRESHOLD)} / ${HIBISCUS_STREAK_THRESHOLD} day streak`;

            return (
              <SeedCard
                key={seed.id}
                seed={seed}
                unlocked={unlocked}
                progressLabel={unlocked ? "Permanently unlocked" : progressLabel}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}