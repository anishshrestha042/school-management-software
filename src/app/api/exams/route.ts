import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { exams, examMarks, classes, subjects, students } from "@/db/schema";
import { requireApiAuth, canManageExams } from "@/lib/rbac";
import { calculateGrade, calculateOverallGPA } from "@/lib/grading";

const postSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("exam"),
    name: z.string().min(2),
    nameNp: z.string().optional().default(""),
    term: z.string().default("First Term"),
    classId: z.string().min(1),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
  }),
  z.object({
    kind: z.literal("marks"),
    examId: z.string().min(1),
    subjectId: z.string().min(1),
    fullMarks: z.coerce.number().positive().default(100),
    entries: z.array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.coerce.number().min(0),
      })
    ),
  }),
]);

export async function GET(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const { searchParams } = new URL(req.url);
  const examId = searchParams.get("examId");
  const db = await getDb();

  const [examRows, clsRows, subRows, stuRows, markRows] = await Promise.all([
    db.select().from(exams).where(eq(exams.schoolId, schoolId)).orderBy(desc(exams.createdAt)),
    db.select().from(classes).where(eq(classes.schoolId, schoolId)),
    db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
    db.select().from(students).where(eq(students.schoolId, schoolId)),
    db.select().from(examMarks).where(eq(examMarks.schoolId, schoolId)),
  ]);

  const clsMap = new Map(clsRows.map((c) => [c.id, c]));
  const subMap = new Map(subRows.map((s) => [s.id, s]));

  let visibleStudents = stuRows;
  if (auth.ctx.user.role === "STUDENT") {
    const mine = stuRows.filter((s) => s.userId === auth.ctx.user.id);
    visibleStudents = mine.length > 0 ? mine : stuRows.slice(0, 1);
  } else if (auth.ctx.user.role === "PARENT") {
    visibleStudents = stuRows.filter(
      (s) =>
        s.parentUserId === auth.ctx.user.id ||
        s.guardianEmail.toLowerCase() === auth.ctx.user.email.toLowerCase()
    );
  }

  const targetExamId = examId || examRows[0]?.id;
  const targetExam = examRows.find((e) => e.id === targetExamId);

  const examSpecificMarks = targetExamId
    ? markRows.filter((m) => m.examId === targetExamId)
    : [];

  const results = visibleStudents
    .filter((s) => !targetExam || s.classId === targetExam.classId)
    .map((stu) => {
      const stuMarks = examSpecificMarks
        .filter((m) => m.studentId === stu.id)
        .map((m) => {
          const sub = subMap.get(m.subjectId);
          const g = calculateGrade(Number(m.marksObtained), Number(m.fullMarks));
          return {
            subjectId: m.subjectId,
            subjectName: sub?.name ?? "",
            subjectNameNp: sub?.nameNp ?? "",
            subjectCode: sub?.code ?? "",
            marksObtained: Number(m.marksObtained),
            fullMarks: Number(m.fullMarks),
            grade: g.grade,
            gpa: g.gpa,
            remarkEn: g.remarkEn,
            remarkNp: g.remarkNp,
          };
        });

      const totalObtained = stuMarks.reduce((s, m) => s + m.marksObtained, 0);
      const totalFull = stuMarks.reduce((s, m) => s + m.fullMarks, 0);
      const overallGpa = calculateOverallGPA(stuMarks.map((m) => m.gpa));
      const overallGrade = calculateGrade(totalObtained, totalFull || 100);

      return {
        studentId: stu.id,
        admissionNo: stu.admissionNo,
        rollNo: stu.rollNo,
        fullName: stu.fullName,
        fullNameNp: stu.fullNameNp,
        dob: stu.dob,
        className: clsMap.get(stu.classId)?.name ?? "",
        classNameNp: clsMap.get(stu.classId)?.nameNp ?? "",
        guardianName: stu.guardianName,
        marks: stuMarks,
        totalObtained,
        totalFull,
        percentage: totalFull > 0 ? Math.round((totalObtained / totalFull) * 1000) / 10 : 0,
        overallGpa,
        finalGrade: stuMarks.length > 0 ? overallGrade.grade : "-",
        remarkEn: stuMarks.length > 0 ? overallGrade.remarkEn : "-",
        remarkNp: stuMarks.length > 0 ? overallGrade.remarkNp : "-",
      };
    })
    .filter((r) => (targetExam ? true : r.marks.length > 0));

  return NextResponse.json({
    exams: examRows.map((e) => ({
      ...e,
      className: clsMap.get(e.classId)?.name ?? "",
      classNameNp: clsMap.get(e.classId)?.nameNp ?? "",
    })),
    classes: clsRows,
    subjects: subRows,
    students: visibleStudents,
    selectedExamId: targetExamId ?? null,
    results,
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageExams(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid exam payload." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const data = parsed.data;

  if (data.kind === "exam") {
    const [created] = await db
      .insert(exams)
      .values({
        id: `exm-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        name: data.name,
        nameNp: data.nameNp || data.name,
        term: data.term,
        classId: data.classId,
        startDate: data.startDate,
        endDate: data.endDate,
        published: false,
      })
      .returning();
    return NextResponse.json({ exam: created }, { status: 201 });
  }

  for (const entry of data.entries) {
    const bounded = Math.min(data.fullMarks, Math.max(0, entry.marksObtained));
    const g = calculateGrade(bounded, data.fullMarks);
    await db
      .delete(examMarks)
      .where(
        and(
          eq(examMarks.schoolId, schoolId),
          eq(examMarks.examId, data.examId),
          eq(examMarks.studentId, entry.studentId),
          eq(examMarks.subjectId, data.subjectId)
        )
      );
    await db.insert(examMarks).values({
      id: `mk-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      examId: data.examId,
      studentId: entry.studentId,
      subjectId: data.subjectId,
      marksObtained: bounded,
      fullMarks: data.fullMarks,
      grade: g.grade,
      gpa: g.gpa,
    });
  }

  return NextResponse.json({ ok: true, count: data.entries.length });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageExams(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { examId, published } = await req.json();
  if (!examId) return NextResponse.json({ error: "examId required" }, { status: 400 });

  const db = await getDb();
  await db
    .update(exams)
    .set({ published: Boolean(published) })
    .where(and(eq(exams.id, examId), eq(exams.schoolId, auth.ctx.school!.id)));
  return NextResponse.json({ ok: true });
}
