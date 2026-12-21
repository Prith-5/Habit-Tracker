// src/app/api/auth/forgot-password/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseJsonBody } from "@/lib/api/http";
import { forgotPasswordSchema } from "@/lib/auth/schemas";
import {
  RESET_TOKEN_TTL_MINUTES,
  buildResetUrl,
  checkResetRequestRateLimit,
  extractRequestIp,
  generateResetToken,
} from "@/lib/auth/password-reset";
import { sendPasswordResetEmail } from "@/lib/email/mailer";

export const runtime = "nodejs";

const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email, we sent a password reset link. Check your inbox and spam folder.";

export async function POST(request: Request) {
  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = forgotPasswordSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const { email } = parsed.data;
  const ip = extractRequestIp(request);
  const rateLimit = checkResetRequestRateLimit(ip, email);

  if (!rateLimit.allowed) {
    if (rateLimit.reason === "ip") {
      return NextResponse.json(
        { error: "Too many reset requests. Please wait a few minutes and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        },
      );
    }
    // Keep email-level throttling opaque so attackers cannot probe valid accounts.
    return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE }, { status: 200 });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  if (!user) {
    return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE }, { status: 200 });
  }

  let resetUrl: string;
  try {
    const { rawToken, tokenHash, expiresAt } = generateResetToken();
    resetUrl = buildResetUrl(rawToken);

    const created = await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
      return tx.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
        select: { id: true },
      });
    });

    try {
      await sendPasswordResetEmail({
        to: user.email,
        resetUrl,
        expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
      });
    } catch (mailError) {
      await prisma.passwordResetToken
        .deleteMany({ where: { id: created.id } })
        .catch(() => {});
      console.error("[forgot-password] Failed to send email:", mailError);
      return NextResponse.json(
        { error: "Could not send the reset email right now. Please try again later." },
        { status: 500 },
      );
    }
  } catch (configError) {
    console.error("[forgot-password] Reset setup error:", configError);
    return NextResponse.json(
      { error: "Password reset is temporarily unavailable. Please try again later." },
      { status: 500 },
    );
  }

  return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE }, { status: 200 });
}