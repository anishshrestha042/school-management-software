import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { staff, departments, leaveRequests, salaryPayments } from "@/db/schema";
import { requireApiAuth, canManageStaff } from "@/lib/rbac";

const postSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("staff"),
    fullName: z.string().min(2),
    fullNameNp: z.string().optional().default(""),
    employeeId: z.string().optional(),
    departmentId: z.string().optional().nullable(),
    designation: z.string().default("Teacher"),
    phone: z.string().optional().default(""),
    email: z.string().optional().default(""),
    salaryNpr: z.coerce.number().min(0).default(30000),
    joinDate: z.string().optional(),
  }),
  z.object({
    kind: z.literal("department"),
    name: z.string().min(2),
    nameNp: z.string().optional().default(""),
    headName: z.string().optional().default(""),
  }),
  z.object({
    kind: z.literal("leave"),
    staffId: z.string().min(1),
    leaveType: z.string().default("Casual"),
    fromDate: z.string().min(4),
    toDate: z.string().min(4),
    reason: z.string().optional().default(""),
  }),
  z.object({
    kind: z.literal("salary"),
    staffId: z.string().min(1),
    monthLabel: z.string().min(2),
    amountNpr: z.coerce.number().positive(),
    method: z.string().default("BANK"),
  }),
]);

const patchLeaveSchema = z.object({
  leaveId: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  const [staffRows, deptRows, leaveRows, salaryRows] = await Promise.all([
    db.select().from(staff).where(eq(staff.schoolId, schoolId)).orderBy(desc(staff.createdAt)),
    db.select().from(departments).where(eq(departments.schoolId, schoolId)),
    db.select().from(leaveRequests).where(eq(leaveRequests.schoolId, schoolId)).orderBy(desc(leaveRequests.createdAt)),
    db.select().from(salaryPayments).where(eq(salaryPayments.schoolId, schoolId)).orderBy(desc(salaryPayments.createdAt)),
  ]);

  const deptMap = new Map(deptRows.map((d) => [d.id, d]));
  const staffMap = new Map(staffRows.map((s) => [s.id, s]));

  return NextResponse.json({
    staff: staffRows.map((s) => ({
      ...s,
      departmentName: s.departmentId ? deptMap.get(s.departmentId)?.name ?? "" : "",
      departmentNameNp: s.departmentId ? deptMap.get(s.departmentId)?.nameNp ?? "" : "",
    })),
    departments: deptRows,
    leaves: leaveRows.map((l) => ({
      ...l,
      staffName: staffMap.get(l.staffId)?.fullName ?? "",
    })),
    salaries: salaryRows.map((p) => ({
      ...p,
      staffName: staffMap.get(p.staffId)?.fullName ?? "",
      designation: staffMap.get(p.staffId)?.designation ?? "",
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const data = parsed.data;

  if (data.kind === "leave") {
    const [created] = await db
      .insert(leaveRequests)
      .values({
        id: `lv-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        staffId: data.staffId,
        leaveType: data.leaveType,
        fromDate: data.fromDate,
        toDate: data.toDate,
        reason: data.reason,
        status: "PENDING",
      })
      .returning();
    return NextResponse.json({ leave: created }, { status: 201 });
  }

  if (data.kind === "salary") {
    if (!canManageStaff(auth.ctx.user.role) && auth.ctx.user.role !== "ACCOUNTANT") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    const [created] = await db
      .insert(salaryPayments)
      .values({
        id: `sal-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        staffId: data.staffId,
        monthLabel: data.monthLabel,
        amountNpr: data.amountNpr,
        paidDate: new Date().toISOString().slice(0, 10),
        method: data.method,
        status: "PAID",
      })
      .returning();
    return NextResponse.json({ salary: created }, { status: 201 });
  }

  if (!canManageStaff(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (data.kind === "department") {
    const [created] = await db
      .insert(departments)
      .values({
        id: `dep-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        name: data.name.trim(),
        nameNp: data.nameNp.trim() || data.name.trim(),
        headName: data.headName.trim(),
      })
      .returning();
    return NextResponse.json({ department: created }, { status: 201 });
  }

  const [created] = await db
    .insert(staff)
    .values({
      id: `stf-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      employeeId: data.employeeId?.trim() || `EMP-${Math.floor(200 + Math.random() * 800)}`,
      fullName: data.fullName.trim(),
      fullNameNp: data.fullNameNp.trim() || data.fullName.trim(),
      departmentId: data.departmentId || null,
      designation: data.designation,
      phone: data.phone,
      email: data.email,
      salaryNpr: data.salaryNpr,
      joinDate: data.joinDate || new Date().toISOString().slice(0, 10),
      status: "ACTIVE",
    })
    .returning();

  return NextResponse.json({ staff: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageStaff(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchLeaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid leave update." }, { status: 400 });
  }

  const db = await getDb();
  await db
    .update(leaveRequests)
    .set({ status: parsed.data.status, reviewedBy: auth.ctx.user.name })
    .where(
      and(
        eq(leaveRequests.id, parsed.data.leaveId),
        eq(leaveRequests.schoolId, auth.ctx.school!.id)
      )
    );

  return NextResponse.json({ ok: true });
}
