import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { signupSchema } from "@/lib/auth";
import { STARTER_SEED_IDS } from "@/lib/game";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid signup fields.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const { email, password, timezone } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "An account with that email already exists." },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      timezone,
      unlockedSeeds: [...STARTER_SEED_IDS],
    },
    select: {
      id: true,
      email: true,
      timezone: true,
    },
  });

  return NextResponse.json({ user }, { status: 201 });
}
