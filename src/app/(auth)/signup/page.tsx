import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function SignupPage() {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/today");
  }

  return (
    <AuthShell>
      <AuthForm mode="signup" />
    </AuthShell>
  );
}