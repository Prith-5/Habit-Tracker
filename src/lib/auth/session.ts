// src/lib/auth/session.ts
import { auth } from "./config";

export async function getAuthenticatedUser() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return null;
    }
    return session.user;
  } catch {
    return null;
  }
}
