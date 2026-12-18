import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { handleRouteError, parseOptionalJsonBody } from "@/lib/api/http";
import {
  checkInUserHabit,
  undoTodayCheckIn,
  updateTodayCheckInNote,
} from "@/lib/db/habits";
import { checkInBodySchema, checkInNoteSchema } from "@/lib/habits/schemas";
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

  const parsed = checkInBodySchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid check-in request.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const result = await checkInUserHabit(
      user.id,
      id,
      parsed.data.date,
      now,
      parsed.data.note,
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await parseOptionalJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = checkInNoteSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid check-in note.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const habit = await updateTodayCheckInNote(
      user.id,
      id,
      parsed.data.note ?? null,
      parsed.data.date,
      now,
    );
    return NextResponse.json({ habit });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await parseOptionalJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = checkInBodySchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid undo request.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const { now } = await getServerNow(user.timezone);
    const result = await undoTodayCheckIn(
      user.id,
      id,
      parsed.data.date,
      now,
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}