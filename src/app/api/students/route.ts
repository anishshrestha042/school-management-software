import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { students, classes, sections } from "@/db/schema";
import { requireApiAuth, canManageStudents } from "@/lib/rbac";

const createSchema = z.object({
  fullName: z.string().min(2).max(120),
  fullNameNp: z.string().max(120).optional().default(""),
  admissionNo: z.string().max(40).optional(),
  rollNo: z.coerce.number().int().min(1).default(1),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  dob: z.string().default("2012-01-01"),
  classId: z.string().min(1),
  sectionId: z.string().optional().nullable(),
  guardianName: z.string().min(2).max(120),
  guardianPhone: z.string().min(5).max(30),
  guardianEmail: z.string().max(120).optional().default(""),
  address: z.string().max(200).optional().default(""),
  bloodGroup: z.string().max(10).optional().default("O+"),
  documentsNote: z.string().max(200).optional().default("Birth certificate verified"),
});

const patchSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["UPDATE", "PROMOTE", "TRANSFER"]).optional().default("UPDATE"),
  classId: z.string().optional(),
  sectionId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "PROMOTED", "TRANSFERRED"]).optional(),
  fullName: z.string().optional(),
  fullNameNp: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  address: z.string().optional(),
  rollNo: z.coerce.number().int().optional(),
  documentsNote: z.string().optional(),
});

export async function GET(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const { searchParams } = new URL(req.url);
  const classFilter = searchParams.get("classId");
  const statusFilter = searchParams.get("status");

  const db = await getDb();
  const [stuRows, clsRows, secRows] = await Promise.all([
    db.select().from(students).where(eq(students.schoolId, schoolId)).orderBy(desc(students.createdAt)),
    db.select().from(classes).where(eq(classes.schoolId, schoolId)),
    db.select().from(sections).where(eq(sections.schoolId, schoolId)),
  ]);

  let filtered = stuRows;
  if (auth.ctx.user.role === "STUDENT") {
    filtered = filtered.filter((s) => s.userId === auth.ctx.user.id);
    if (filtered.length === 0 && stuRows.length > 0) filtered = [stuRows[0]];
  } else if (auth.ctx.user.role === "PARENT") {
    filtered = filtered.filter(
      (s) =>
        s.parentUserId === auth.ctx.user.id ||
        s.guardianEmail.toLowerCase() === auth.ctx.user.email.toLowerCase()
    );
  }
  if (classFilter && classFilter !== "ALL") {
    filtered = filtered.filter((s) => s.classId === classFilter);
  }
  if (statusFilter && statusFilter !== "ALL") {
    filtered = filtered.filter((s) => s.status === statusFilter);
  }

  const clsMap = new Map(clsRows.map((c) => [c.id, c]));
  const secMap = new Map(secRows.map((s) => [s.id, s]));

  return NextResponse.json({
    students: filtered.map((st) => ({
      ...st,
      className: clsMap.get(st.classId)?.name ?? "",
      classNameNp: clsMap.get(st.classId)?.nameNp ?? "",
      sectionName: st.sectionId ? secMap.get(st.sectionId)?.name ?? "" : "",
    })),
    classes: clsRows,
    sections: secRows,
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageStudents(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Only School Admin or Principal can register students." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student details.", details: parsed.error.flatten() }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  // Verify class belongs to tenant
  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, parsed.data.classId), eq(classes.schoolId, schoolId)))
    .limit(1);
  if (!cls) {
    return NextResponse.json({ error: "Class not found in this school." }, { status: 404 });
  }

  const id = `stu-${crypto.randomUUID().slice(0, 8)}`;
  const admissionNo =
    parsed.data.admissionNo?.trim() ||
    `${auth.ctx.school!.slug.slice(0, 3).toUpperCase()}-2083-${Math.floor(100 + Math.random() * 900)}`;

  const [created] = await db
    .insert(students)
    .values({
      id,
      schoolId,
      admissionNo,
      rollNo: parsed.data.rollNo,
      fullName: parsed.data.fullName.trim(),
      fullNameNp: parsed.data.fullNameNp.trim() || parsed.data.fullName.trim(),
      gender: parsed.data.gender,
      dob: parsed.data.dob,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId || null,
      guardianName: parsed.data.guardianName.trim(),
      guardianPhone: parsed.data.guardianPhone.trim(),
      guardianEmail: parsed.data.guardianEmail.trim(),
      address: parsed.data.address.trim(),
      bloodGroup: parsed.data.bloodGroup,
      documentsNote: parsed.data.documentsNote,
      status: "ACTIVE",
      admissionDate: new Date().toISOString().slice(0, 10),
    })
    .returning();

  return NextResponse.json({ student: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageStudents(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  const updates: Partial<typeof students.$inferInsert> = {};
  if (parsed.data.action === "PROMOTE") {
    if (!parsed.data.classId) {
      return NextResponse.json({ error: "Target class is required for promotion." }, { status: 400 });
    }
    updates.classId = parsed.data.classId;
    updates.sectionId = parsed.data.sectionId ?? null;
    updates.status = "ACTIVE";
  } else if (parsed.data.action === "TRANSFER") {
    updates.status = "TRANSFERRED";
  } else {
    if (parsed.data.fullName) updates.fullName = parsed.data.fullName;
    if (parsed.data.fullNameNp) updates.fullNameNp = parsed.data.fullNameNp;
    if (parsed.data.guardianName) updates.guardianName = parsed.data.guardianName;
    if (parsed.data.guardianPhone) updates.guardianPhone = parsed.data.guardianPhone;
    if (parsed.data.address) updates.address = parsed.data.address;
    if (parsed.data.rollNo) updates.rollNo = parsed.data.rollNo;
    if (parsed.data.classId) updates.classId = parsed.data.classId;
    if (parsed.data.sectionId !== undefined) updates.sectionId = parsed.data.sectionId;
    if (parsed.data.status) updates.status = parsed.data.status;
    if (parsed.data.documentsNote) updates.documentsNote = parsed.data.documentsNote;
  }

  await db
    .update(students)
    .set(updates)
    .where(and(eq(students.id, parsed.data.id), eq(students.schoolId, schoolId)));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageStudents(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Student ID required." }, { status: 400 });

  const db = await getDb();
  await db
    .delete(students)
    .where(and(eq(students.id, id), eq(students.schoolId, auth.ctx.school!.id)));
  return NextResponse.json({ ok: true });
}
