// src/app/api/user/route.ts
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string") {
      return NextResponse.json(
        { error: "Name must be a string." },
        { status: 400 },
      );
    }

    const trimmed = body.name.trim();
    if (trimmed.length > 50) {
      return NextResponse.json(
        { error: "Name must be 50 characters or fewer." },
        { status: 400 },
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: trimmed.length > 0 ? trimmed : null },
      select: { name: true },
    });

    return NextResponse.json({ name: updated.name });
  } catch (err) {
    console.error("PATCH /api/user failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save user name.",
      },
      { status: 500 },
    );
  }
}