// src/lib/email/mailer.ts
import nodemailer from "nodemailer";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getGmailConfig(): { user: string; pass: string } {
  const user = process.env.SMTP_USER?.trim() ?? "";
  // Strip spaces in case the 16-char Google App Password was pasted with them.
  const pass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "");

  if (!user || !pass) {
    throw new Error("Missing SMTP_USER or SMTP_PASS environment variables.");
  }

  return { user, pass };
}

export async function sendPasswordResetEmail(options: {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
}): Promise<void> {
  const { user, pass } = getGmailConfig();
  const safeUrl = escapeHtml(options.resetUrl);

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const text = [
    "Reset your Garden password",
    "",
    `We received a request to reset the password for your Garden account. Open the link below within ${options.expiresInMinutes} minutes to choose a new password:`,
    "",
    options.resetUrl,
    "",
    "If you didn't request this, you can safely ignore this email—your password won't change.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #1f2937; line-height: 1.55;">
      <h2 style="margin: 0 0 12px; color: #15803d; font-size: 20px;">Reset your Garden password</h2>
      <p style="margin: 0 0 20px; font-size: 14px;">
        We received a request to reset the password for your Garden account. This link expires in <strong>${options.expiresInMinutes} minutes</strong> and can only be used once.
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${safeUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 10px;">
          Choose a new password
        </a>
      </p>
      <p style="margin: 0 0 8px; font-size: 12px; color: #6b7280;">
        If the button doesn&apos;t work, paste this link into your browser:
      </p>
      <p style="margin: 0 0 20px; font-size: 12px; word-break: break-all;">
        <a href="${safeUrl}" style="color: #15803d;">${safeUrl}</a>
      </p>
      <p style="margin: 0; font-size: 12px; color: #6b7280;">
        Didn&apos;t request this? You can safely ignore this email—your password won&apos;t change.
      </p>
    </div>
  `.trim();

  await transporter.sendMail({
    from: `"Garden Habit Tracker" <${user}>`,
    to: options.to,
    subject: "Reset your Garden password",
    text,
    html,
  });
}