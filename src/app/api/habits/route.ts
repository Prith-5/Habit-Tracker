import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError, parseJsonBody } from "@/lib/api/http";
import { createUserHabit, getUserGardenSnapshot } from "@/lib/db/habits";
import { createHabitSchema } from "@/lib/habits/schemas";
import { getServerNow } from "@/lib/time/now";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { now, isFakeDate, fakeDateKey } = await getServerNow(user.timezone);
    const snapshot = await getUserGardenSnapshot(user.id, now);
    return NextResponse.json({
      ...snapshot,
      isFakeDate,
      fakeDateKey,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createHabitSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid habit payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const habit = await createUserHabit(user.id, parsed.data, now);
    return NextResponse.json({ habit }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
