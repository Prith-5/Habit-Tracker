import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getUserGardenSnapshot } from "@/lib/db/habits";
import { getServerNow } from "@/lib/time/now";
import { GardenGrid } from "@/components/GardenGrid";

export const dynamic = "force-dynamic";

export default async function GardenPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { now } = await getServerNow(user.timezone);
  const snapshot = await getUserGardenSnapshot(user.id, now);

  return <GardenGrid initialSnapshot={snapshot} />;
}