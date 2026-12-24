import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { academicSessions, classes, sections, subjects, routines, staff } from "@/db/schema";
import { requireApiAuth, canManageAcademics } from "@/lib/rbac";

const postSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("session"),
    name: z.string().min(2),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    isCurrent: z.boolean().optional().default(false),
  }),
  z.object({
    kind: z.literal("class"),
    name: z.string().min(1),
    nameNp: z.string().optional().default(""),
    gradeOrder: z.coerce.number().int().default(1),
  }),
  z.object({
    kind: z.literal("section"),
    classId: z.string().min(1),
    name: z.string().min(1),
    roomNo: z.string().optional().default(""),
    capacity: z.coerce.number().int().default(40),
    classTeacherId: z.string().optional().nullable(),
  }),
  z.object({
    kind: z.literal("subject"),
    classId: z.string().min(1),
    name: z.string().min(1),
    nameNp: z.string().optional().default(""),
    code: z.string().optional().default(""),
    fullMarks: z.coerce.number().int().default(100),
    passMarks: z.coerce.number().int().default(35),
    teacherId: z.string().optional().nullable(),
  }),
  z.object({
    kind: z.literal("routine"),
    classId: z.string().min(1),
    sectionId: z.string().optional().nullable(),
    subjectId: z.string().min(1),
    teacherId: z.string().optional().nullable(),
    dayOfWeek: z.string().min(2),
    startTime: z.string().min(3),
    endTime: z.string().min(3),
    roomNo: z.string().optional().default(""),
  }),
]);

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  const [sessionRows, classRows, sectionRows, subjectRows, routineRows, staffRows] =
    await Promise.all([
      db.select().from(academicSessions).where(eq(academicSessions.schoolId, schoolId)),
      db.select().from(classes).where(eq(classes.schoolId, schoolId)).orderBy(asc(classes.gradeOrder)),
      db.select().from(sections).where(eq(sections.schoolId, schoolId)),
      db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
      db.select().from(routines).where(eq(routines.schoolId, schoolId)),
      db.select().from(staff).where(eq(staff.schoolId, schoolId)),
    ]);

  const clsMap = new Map(classRows.map((c) => [c.id, c]));
  const secMap = new Map(sectionRows.map((s) => [s.id, s]));
  const subMap = new Map(subjectRows.map((s) => [s.id, s]));
  const stfMap = new Map(staffRows.map((s) => [s.id, s]));

  return NextResponse.json({
    sessions: sessionRows,
    classes: classRows,
    sections: sectionRows.map((s) => ({
      ...s,
      className: clsMap.get(s.classId)?.name ?? "",
      classTeacherName: s.classTeacherId ? stfMap.get(s.classTeacherId)?.fullName ?? "" : "",
    })),
    subjects: subjectRows.map((s) => ({
      ...s,
      className: clsMap.get(s.classId)?.name ?? "",
      teacherName: s.teacherId ? stfMap.get(s.teacherId)?.fullName ?? "" : "",
    })),
    routines: routineRows.map((r) => ({
      ...r,
      className: clsMap.get(r.classId)?.name ?? "",
      sectionName: r.sectionId ? secMap.get(r.sectionId)?.name ?? "" : "",
      subjectName: subMap.get(r.subjectId)?.name ?? "",
      subjectNameNp: subMap.get(r.subjectId)?.nameNp ?? "",
      teacherName: r.teacherId ? stfMap.get(r.teacherId)?.fullName ?? "" : "",
    })),
    staff: staffRows,
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageAcademics(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid academic payload." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const data = parsed.data;

  if (data.kind === "session") {
    if (data.isCurrent) {
      await db.update(academicSessions).set({ isCurrent: false }).where(eq(academicSessions.schoolId, schoolId));
    }
    const [created] = await db
      .insert(academicSessions)
      .values({
        id: `ses-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        name: data.name,
        startDate: data.startDate,
        endDate: data.endDate,
        isCurrent: data.isCurrent,
      })
      .returning();
    return NextResponse.json({ session: created }, { status: 201 });
  }

  if (data.kind === "class") {
    const [created] = await db
      .insert(classes)
      .values({
        id: `cls-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        name: data.name,
        nameNp: data.nameNp || data.name,
        gradeOrder: data.gradeOrder,
      })
      .returning();
    return NextResponse.json({ class: created }, { status: 201 });
  }

  if (data.kind === "section") {
    const [created] = await db
      .insert(sections)
      .values({
        id: `sec-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        classId: data.classId,
        name: data.name,
        roomNo: data.roomNo,
        capacity: data.capacity,
        classTeacherId: data.classTeacherId || null,
      })
      .returning();
    return NextResponse.json({ section: created }, { status: 201 });
  }

  if (data.kind === "subject") {
    const [created] = await db
      .insert(subjects)
      .values({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        classId: data.classId,
        name: data.name,
        nameNp: data.nameNp || data.name,
        code: data.code || data.name.slice(0, 3).toUpperCase(),
        fullMarks: data.fullMarks,
        passMarks: data.passMarks,
        teacherId: data.teacherId || null,
      })
      .returning();
    return NextResponse.json({ subject: created }, { status: 201 });
  }

  const [created] = await db
    .insert(routines)
    .values({
      id: `rt-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      classId: data.classId,
      sectionId: data.sectionId || null,
      subjectId: data.subjectId,
      teacherId: data.teacherId || null,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      roomNo: data.roomNo,
    })
    .returning();
  return NextResponse.json({ routine: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageAcademics(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const { sessionId } = await req.json();
  if (!sessionId) return NextResponse.json({ error: "sessionId required" }, { status: 400 });

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  await db.update(academicSessions).set({ isCurrent: false }).where(eq(academicSessions.schoolId, schoolId));
  await db
    .update(academicSessions)
    .set({ isCurrent: true })
    .where(and(eq(academicSessions.id, sessionId), eq(academicSessions.schoolId, schoolId)));
  return NextResponse.json({ ok: true });
}
