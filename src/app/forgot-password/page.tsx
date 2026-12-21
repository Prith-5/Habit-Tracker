// src/app/forgot-password/page.tsx
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function ForgotPasswordPage() {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/today");
  }

  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  );
}