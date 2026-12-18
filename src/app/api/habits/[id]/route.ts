import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError, parseJsonBody } from "@/lib/api/http";
import { deleteUserHabit, updateUserHabit } from "@/lib/db/habits";
import { updateHabitSchema } from "@/lib/habits/schemas";
import { getServerNow } from "@/lib/time/now";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing habit id." }, { status: 400 });
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = updateHabitSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid habit update.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const habit = await updateUserHabit(user.id, id, parsed.data, now);
    return NextResponse.json({ habit });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing habit id." }, { status: 400 });
  }

  try {
    await deleteUserHabit(user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}