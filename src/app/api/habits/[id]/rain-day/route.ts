import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError } from "@/lib/api/http";
import { applyRainDayToHabit } from "@/lib/db/habits";
import { getServerNow } from "@/lib/time/now";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const { now } = await getServerNow(user.timezone);
    const habit = await applyRainDayToHabit(user.id, id, now);
    return NextResponse.json({ habit });
  } catch (err) {
    return handleRouteError(err);
  }
}
