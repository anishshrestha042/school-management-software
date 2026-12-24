import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { homework, classes, subjects, staff } from "@/db/schema";
import { requireApiAuth, canManageExams } from "@/lib/rbac";

const createSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional().default(""),
  dueDate: z.string().min(4),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  const [hwRows, clsRows, subRows, stfRows] = await Promise.all([
    db.select().from(homework).where(eq(homework.schoolId, schoolId)).orderBy(desc(homework.createdAt)),
    db.select().from(classes).where(eq(classes.schoolId, schoolId)),
    db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
    db.select().from(staff).where(eq(staff.schoolId, schoolId)),
  ]);

  const clsMap = new Map(clsRows.map((c) => [c.id, c]));
  const subMap = new Map(subRows.map((s) => [s.id, s]));
  const stfMap = new Map(stfRows.map((s) => [s.id, s]));

  return NextResponse.json({
    homework: hwRows.map((h) => ({
      ...h,
      className: clsMap.get(h.classId)?.name ?? "",
      subjectName: subMap.get(h.subjectId)?.name ?? "",
      subjectNameNp: subMap.get(h.subjectId)?.nameNp ?? "",
      teacherName: h.teacherId ? stfMap.get(h.teacherId)?.fullName ?? "Faculty" : "Faculty",
    })),
    classes: clsRows,
    subjects: subRows,
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageExams(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid homework payload." }, { status: 400 });
  }

  const db = await getDb();
  const [created] = await db
    .insert(homework)
    .values({
      id: `hw-${crypto.randomUUID().slice(0, 8)}`,
      schoolId: auth.ctx.school!.id,
      classId: parsed.data.classId,
      subjectId: parsed.data.subjectId,
      title: parsed.data.title,
      description: parsed.data.description,
      dueDate: parsed.data.dueDate,
    })
    .returning();
  return NextResponse.json({ homework: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageExams(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const db = await getDb();
  await db.delete(homework).where(and(eq(homework.id, id), eq(homework.schoolId, auth.ctx.school!.id)));
  return NextResponse.json({ ok: true });
}
