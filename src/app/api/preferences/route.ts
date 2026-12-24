import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, schools } from "@/db/schema";
import { requireApiAuth } from "@/lib/rbac";

const prefSchema = z.object({
  preferredLanguage: z.enum(["en", "np"]).optional(),
  preferredCalendar: z.enum(["BS", "AD"]).optional(),
  school: z
    .object({
      name: z.string().min(2).max(120).optional(),
      nameNp: z.string().max(120).optional(),
      district: z.string().max(80).optional(),
      address: z.string().max(200).optional(),
      phone: z.string().max(40).optional(),
      email: z.string().email().optional(),
      establishedBs: z.string().max(40).optional(),
    })
    .optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireApiAuth({ requireTenant: false, allowWhenExpired: true });
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = prefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preferences payload." }, { status: 400 });
  }

  const db = await getDb();
  const userUpdates: Record<string, string> = {};
  if (parsed.data.preferredLanguage) userUpdates.preferredLanguage = parsed.data.preferredLanguage;
  if (parsed.data.preferredCalendar) userUpdates.preferredCalendar = parsed.data.preferredCalendar;

  if (Object.keys(userUpdates).length > 0) {
    await db.update(users).set(userUpdates).where(eq(users.id, auth.ctx.user.id));
  }

  if (
    parsed.data.school &&
    auth.ctx.user.schoolId &&
    (auth.ctx.user.role === "SCHOOL_ADMIN" || auth.ctx.user.role === "PRINCIPAL")
  ) {
    await db
      .update(schools)
      .set(parsed.data.school)
      .where(eq(schools.id, auth.ctx.user.schoolId));
  }

  return NextResponse.json({ ok: true });
}
