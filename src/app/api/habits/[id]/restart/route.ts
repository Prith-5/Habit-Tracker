import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError, parseOptionalJsonBody } from "@/lib/api/http";
import { restartUserHabit } from "@/lib/db/habits";
import { restartHabitSchema } from "@/lib/habits/schemas";
import { getServerNow } from "@/lib/time/now";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await parseOptionalJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = restartHabitSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid restart payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const habit = await restartUserHabit(
      user.id,
      id,
      parsed.data.plantType,
      now,
    );
    return NextResponse.json({ habit });
  } catch (err) {
    return handleRouteError(err);
  }
}
