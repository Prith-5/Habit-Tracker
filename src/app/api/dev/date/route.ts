import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { isValidDateKey } from "@/lib/game";
import {
  DEV_FAKE_DATE_COOKIE,
  isDevDateOverrideAllowed,
} from "@/lib/time/now";
import { parseJsonBody } from "@/lib/api/http";

const devDateSchema = z.object({
  date: z
    .string()
    .trim()
    .refine((v) => isValidDateKey(v), {
      message: "Date must be YYYY-MM-DD.",
    })
    .nullable(),
});

export async function POST(request: Request) {
  if (!isDevDateOverrideAllowed()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = devDateSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid date." },
      { status: 400 },    );
  }

  const res = NextResponse.json({ fakeDateKey: parsed.data.date });
  if (parsed.data.date === null) {
    res.cookies.delete(DEV_FAKE_DATE_COOKIE);
  } else {
    res.cookies.set(DEV_FAKE_DATE_COOKIE, parsed.data.date, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
    });
  }
  return res;
}
