import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  students,
  staff,
  classes,
  studentAttendance,
  staffAttendance,
  notices,
} from "@/db/schema";
import { requireApiAuth, canMarkAttendance } from "@/lib/rbac";
import { getTodayISO } from "@/lib/utils";

const saveSchema = z.object({
  mode: z.enum(["STUDENT", "STAFF"]),
  date: z.string().min(8),
  classId: z.string().optional(),
  notifyParents: z.boolean().optional().default(false),
  records: z.array(
    z.object({
      targetId: z.string().min(1),
      status: z.enum(["PRESENT", "ABSENT", "LATE", "LEAVE"]),
      note: z.string().optional().default(""),
    })
  ),
});

export async function GET(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || getTodayISO();
  const classId = searchParams.get("classId");

  const db = await getDb();
  const [clsRows, stuRows, stfRows, stuAttRows, stfAttRows, allStuAtt] = await Promise.all([
    db.select().from(classes).where(eq(classes.schoolId, schoolId)),
    db.select().from(students).where(and(eq(students.schoolId, schoolId), eq(students.status, "ACTIVE"))),
    db.select().from(staff).where(eq(staff.schoolId, schoolId)),
    db.select().from(studentAttendance).where(and(eq(studentAttendance.schoolId, schoolId), eq(studentAttendance.date, date))),
    db.select().from(staffAttendance).where(and(eq(staffAttendance.schoolId, schoolId), eq(staffAttendance.date, date))),
    db.select().from(studentAttendance).where(eq(studentAttendance.schoolId, schoolId)),
  ]);

  let filteredStudents = stuRows;
  if (auth.ctx.user.role === "STUDENT") {
    filteredStudents = stuRows.filter((s) => s.userId === auth.ctx.user.id);
    if (filteredStudents.length === 0 && stuRows.length > 0) filteredStudents = [stuRows[0]];
  } else if (auth.ctx.user.role === "PARENT") {
    filteredStudents = stuRows.filter(
      (s) =>
        s.parentUserId === auth.ctx.user.id ||
        s.guardianEmail.toLowerCase() === auth.ctx.user.email.toLowerCase()
    );
  } else if (classId && classId !== "ALL") {
    filteredStudents = stuRows.filter((s) => s.classId === classId);
  }

  const stuAttMap = new Map(stuAttRows.map((a) => [a.studentId, a]));
  const stfAttMap = new Map(stfAttRows.map((a) => [a.staffId, a]));

  // Monthly summary report per student
  const reportMap = new Map<
    string,
    { present: number; absent: number; late: number; leave: number; total: number }
  >();
  for (const row of allStuAtt) {
    const cur = reportMap.get(row.studentId) ?? { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
    cur.total += 1;
    if (row.status === "PRESENT") cur.present += 1;
    else if (row.status === "ABSENT") cur.absent += 1;
    else if (row.status === "LATE") cur.late += 1;
    else cur.leave += 1;
    reportMap.set(row.studentId, cur);
  }

  const clsMap = new Map(clsRows.map((c) => [c.id, c]));

  return NextResponse.json({
    date,
    classes: clsRows,
    students: filteredStudents.map((s) => {
      const existing = stuAttMap.get(s.id);
      return {
        id: s.id,
        admissionNo: s.admissionNo,
        rollNo: s.rollNo,
        fullName: s.fullName,
        fullNameNp: s.fullNameNp,
        classId: s.classId,
        className: clsMap.get(s.classId)?.name ?? "",
        guardianPhone: s.guardianPhone,
        status: existing?.status ?? "PRESENT",
        note: existing?.note ?? "",
        marked: Boolean(existing),
        notifiedParent: existing?.notifiedParent ?? false,
      };
    }),
    staff: stfRows.map((s) => {
      const existing = stfAttMap.get(s.id);
      return {
        id: s.id,
        employeeId: s.employeeId,
        fullName: s.fullName,
        fullNameNp: s.fullNameNp,
        designation: s.designation,
        status: existing?.status ?? "PRESENT",
        note: existing?.note ?? "",
        marked: Boolean(existing),
      };
    }),
    monthlyReport: filteredStudents.map((s) => {
      const r = reportMap.get(s.id) ?? { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
      const rate = r.total > 0 ? Math.round(((r.present + r.late) / r.total) * 100) : 100;
      return {
        studentId: s.id,
        admissionNo: s.admissionNo,
        fullName: s.fullName,
        fullNameNp: s.fullNameNp,
        className: clsMap.get(s.classId)?.name ?? "",
        ...r,
        rate,
      };
    }),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canMarkAttendance(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid attendance payload." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const { mode, date, records, notifyParents } = parsed.data;

  if (mode === "STAFF") {
    for (const r of records) {
      await db
        .delete(staffAttendance)
        .where(
          and(
            eq(staffAttendance.schoolId, schoolId),
            eq(staffAttendance.staffId, r.targetId),
            eq(staffAttendance.date, date)
          )
        );
      await db.insert(staffAttendance).values({
        id: `sta-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        staffId: r.targetId,
        date,
        status: r.status,
        note: r.note,
      });
    }
    return NextResponse.json({ ok: true, count: records.length });
  }

  const stuList = await db.select().from(students).where(eq(students.schoolId, schoolId));
  const stuMap = new Map(stuList.map((s) => [s.id, s]));
  const absentNames: string[] = [];

  for (const r of records) {
    const stu = stuMap.get(r.targetId);
    if (!stu) continue;
    await db
      .delete(studentAttendance)
      .where(
        and(
          eq(studentAttendance.schoolId, schoolId),
          eq(studentAttendance.studentId, stu.id),
          eq(studentAttendance.date, date)
        )
      );
    await db.insert(studentAttendance).values({
      id: `sa-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      studentId: stu.id,
      classId: stu.classId,
      sectionId: stu.sectionId,
      date,
      status: r.status,
      note: r.note,
      notifiedParent: notifyParents && r.status === "ABSENT",
    });
    if (r.status === "ABSENT") absentNames.push(stu.fullName);
  }

  if (notifyParents && absentNames.length > 0) {
    await db.insert(notices).values({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      title: `Absence Alerts Sent (${date})`,
      titleNp: `अनुपस्थिति सूचना पठाइयो (${date})`,
      content: `Automated attendance notifications queued for parents of: ${absentNames.join(", ")}.`,
      contentNp: `निम्न विद्यार्थीहरूका अभिभावकलाई अनुपस्थिति सूचना पठाइयो: ${absentNames.join(", ")}।`,
      audience: "PARENTS",
      priority: "NORMAL",
      createdBy: auth.ctx.user.name,
      isTrialAlert: false,
    });
  }

  return NextResponse.json({ ok: true, count: records.length, absentNotified: absentNames.length });
}
