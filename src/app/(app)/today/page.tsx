import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getUserGardenSnapshot } from "@/lib/db/habits";
import { prisma } from "@/lib/db/prisma";
import { getServerNow } from "@/lib/time/now";
import { TodayView } from "@/components/TodayView";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { now } = await getServerNow(user.timezone);
  const [snapshot, dbUser] = await Promise.all([
    getUserGardenSnapshot(user.id, now),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true },
    }),
  ]);

  return (
    <TodayView
      key={snapshot.todayKey}
      initialSnapshot={snapshot}
      initialUserName={dbUser?.name ?? null}
    />
  );
}