// src/app/api/auth/reset-password/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { parseJsonBody } from "@/lib/api/http";
import { resetPasswordSchema } from "@/lib/auth/schemas";
import { extractRequestIp, hashResetToken } from "@/lib/auth/password-reset";
import {
  buildSignInRateLimitKey,
  clearSignInRateLimit,
} from "@/lib/auth/rate-limit";

export const runtime = "nodejs";

const INVALID_TOKEN_MESSAGE =
  "This reset link is invalid or has expired. Please request a new one.";

export async function POST(request: Request) {
  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = resetPasswordSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid password reset details." },
      { status: 400 },
    );
  }

  const tokenHash = hashResetToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      user: { select: { email: true } },
    },
  });

  if (!record || record.expiresAt <= new Date()) {
    if (record) {
      await prisma.passwordResetToken
        .deleteMany({ where: { id: record.id } })
        .catch(() => {});
    }
    return NextResponse.json({ error: INVALID_TOKEN_MESSAGE }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const updated = await prisma.$transaction(async (tx) => {
    const consumed = await tx.passwordResetToken.deleteMany({
      where: {
        id: record.id,
        expiresAt: { gt: new Date() },
      },
    });
    if (consumed.count !== 1) return false;

    await tx.passwordResetToken.deleteMany({
      where: { userId: record.userId },
    });
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });
    return true;
  });

  if (!updated) {
    return NextResponse.json({ error: INVALID_TOKEN_MESSAGE }, { status: 400 });
  }

  const ip = extractRequestIp(request);
  clearSignInRateLimit(buildSignInRateLimitKey(ip, record.user.email));

  return NextResponse.json(
    { message: "Your password has been updated. You can sign in now." },
    { status: 200 },
  );
}