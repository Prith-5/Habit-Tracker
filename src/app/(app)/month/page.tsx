import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getUserGardenSnapshot } from "@/lib/db/habits";
import { getServerNow } from "@/lib/time/now";
import { MonthStatsView } from "@/components/MonthStatsView";

export const dynamic = "force-dynamic";

interface MonthPageProps {
  searchParams: Promise<{ habitId?: string }>;
}

export default async function MonthPage({ searchParams }: MonthPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { habitId } = await searchParams;
  const { now } = await getServerNow(user.timezone);
  const snapshot = await getUserGardenSnapshot(user.id, now);

  return (
    <MonthStatsView
      key={`${snapshot.todayKey}-${habitId ?? ""}`}
      snapshot={snapshot}
      initialHabitId={habitId}
    />
  );
}
