import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq, count } from "drizzle-orm";
import { getDb } from "@/db";
import { schools, students, staff, subscriptionPayments } from "@/db/schema";
import { requireApiAuth } from "@/lib/rbac";
import { daysUntil } from "@/lib/utils";

const patchSchema = z.object({
  schoolId: z.string().min(1),
  subscriptionStatus: z.enum(["TRIAL", "ACTIVE", "EXPIRED", "CANCELLED"]).optional(),
  extendDays: z.number().int().min(1).max(365).optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApiAuth({ roles: ["SUPER_ADMIN"], requireTenant: false });
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const allSchools = await db.select().from(schools).orderBy(desc(schools.createdAt));
  const studentCounts = await db
    .select({ schoolId: students.schoolId, total: count() })
    .from(students)
    .groupBy(students.schoolId);
  const staffCounts = await db
    .select({ schoolId: staff.schoolId, total: count() })
    .from(staff)
    .groupBy(staff.schoolId);
  const payments = await db
    .select()
    .from(subscriptionPayments)
    .orderBy(desc(subscriptionPayments.createdAt));

  const stuMap = new Map(studentCounts.map((r) => [r.schoolId, Number(r.total)]));
  const stfMap = new Map(staffCounts.map((r) => [r.schoolId, Number(r.total)]));

  const enriched = allSchools.map((s) => ({
    ...s,
    studentCount: stuMap.get(s.id) ?? 0,
    staffCount: stfMap.get(s.id) ?? 0,
    daysRemaining:
      s.subscriptionStatus === "TRIAL"
        ? daysUntil(s.trialEndsAt)
        : s.subscriptionStatus === "ACTIVE"
        ? daysUntil(s.subscriptionEndsAt)
        : 0,
  }));

  const activePaid = enriched.filter((s) => s.subscriptionStatus === "ACTIVE").length;
  const trialCount = enriched.filter((s) => s.subscriptionStatus === "TRIAL").length;
  const expiredCount = enriched.filter(
    (s) => s.subscriptionStatus === "EXPIRED" || s.subscriptionStatus === "CANCELLED"
  ).length;
  const totalRevenueUsd = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.amountUsd), 0);

  return NextResponse.json({
    stats: {
      totalSchools: enriched.length,
      activePaid,
      trialCount,
      expiredCount,
      mrrUsd: activePaid * Number(process.env.SUBSCRIPTION_PRICE_USD || 15),
      totalRevenueUsd,
    },
    schools: enriched,
    payments,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth({ roles: ["SUPER_ADMIN"], requireTenant: false });
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid school update payload." }, { status: 400 });
  }

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(schools)
    .where(eq(schools.id, parsed.data.schoolId))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const updates: Partial<typeof schools.$inferInsert> = {};
  if (parsed.data.subscriptionStatus) {
    updates.subscriptionStatus = parsed.data.subscriptionStatus;
    if (parsed.data.subscriptionStatus === "ACTIVE") {
      updates.plan = "PRO";
      updates.subscriptionEndsAt = new Date(Date.now() + 30 * 86400000);
    }
  }
  if (parsed.data.extendDays) {
    const base =
      existing.subscriptionStatus === "ACTIVE" && existing.subscriptionEndsAt
        ? new Date(Math.max(existing.subscriptionEndsAt.getTime(), Date.now()))
        : new Date(Math.max(existing.trialEndsAt.getTime(), Date.now()));
    base.setDate(base.getDate() + parsed.data.extendDays);
    if (existing.subscriptionStatus === "ACTIVE") {
      updates.subscriptionEndsAt = base;
    } else {
      updates.trialEndsAt = base;
      updates.subscriptionStatus = "TRIAL";
    }
  }
  if (typeof parsed.data.isActive === "boolean") {
    updates.isActive = parsed.data.isActive;
  }

  await db.update(schools).set(updates).where(eq(schools.id, parsed.data.schoolId));
  return NextResponse.json({ ok: true });
}
