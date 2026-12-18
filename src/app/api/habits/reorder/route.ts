import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError, parseJsonBody } from "@/lib/api/http";
import { reorderUserHabits } from "@/lib/db/habits";
import { reorderHabitsSchema } from "@/lib/habits/schemas";

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = reorderHabitsSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid reorder payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    await reorderUserHabits(user.id, parsed.data.orderedIds);
    return NextResponse.json({ reordered: true });
  } catch (err) {
    return handleRouteError(err);
  }
}