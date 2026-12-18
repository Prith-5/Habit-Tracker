import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { signInSchema } from "./schemas";
import {
  buildSignInRateLimitKey,
  checkSignInRateLimit,
  clearSignInRateLimit,
  recordFailedSignInAttempt,
} from "./rate-limit";

class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited";
}

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Auth.js does not officially support database sessions with the Credentials
 * provider, so we use signed JWT sessions (the supported setup). The session
 * callback re-reads the user from PostgreSQL on every request, so timezone,
 * check-in totals and unlocked seeds are always fresh (never "stuck").
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const parsed = signInSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const rateKey = buildSignInRateLimitKey(extractClientIp(request), email);

        if (!checkSignInRateLimit(rateKey).allowed) {
          throw new RateLimitedSignin();
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          recordFailedSignInAttempt(rateKey);
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          recordFailedSignInAttempt(rateKey);
          return null;
        }

        clearSignInRateLimit(rateKey);

        return {
          id: user.id,
          email: user.email,
          timezone: user.timezone,
          totalCheckIns: user.totalCheckIns,
          unlockedSeeds: user.unlockedSeeds,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      const userId = token.sub;
      if (!userId) return session;

      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          timezone: true,
          totalCheckIns: true,
          unlockedSeeds: true,
        },
      });

      if (!dbUser) {
        // User was deleted: an empty id makes getAuthenticatedUser() return null.
        session.user.id = "";
        return session;
      }

      session.user.id = dbUser.id;
      session.user.email = dbUser.email;
      session.user.timezone = dbUser.timezone;
      session.user.totalCheckIns = dbUser.totalCheckIns;
      session.user.unlockedSeeds = dbUser.unlockedSeeds;
      return session;
    },
  },
});