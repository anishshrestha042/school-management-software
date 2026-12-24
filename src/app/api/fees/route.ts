import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { invoices, feeStructures, expenses, students, classes } from "@/db/schema";
import { requireApiAuth, canManageFees } from "@/lib/rbac";

const postSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("invoice"),
    studentId: z.string().min(1),
    feeType: z.enum(["TUITION", "ADMISSION", "EXAM", "TRANSPORT", "OTHER"]).default("TUITION"),
    title: z.string().min(2),
    titleNp: z.string().optional().default(""),
    amountNpr: z.coerce.number().positive(),
    discountNpr: z.coerce.number().min(0).default(0),
    dueDate: z.string().min(4),
    notes: z.string().optional().default(""),
  }),
  z.object({
    kind: z.literal("structure"),
    classId: z.string().optional().nullable(),
    feeType: z.enum(["TUITION", "ADMISSION", "EXAM", "TRANSPORT", "OTHER"]).default("TUITION"),
    title: z.string().min(2),
    titleNp: z.string().optional().default(""),
    amountNpr: z.coerce.number().positive(),
    frequency: z.string().default("Monthly"),
  }),
  z.object({
    kind: z.literal("expense"),
    title: z.string().min(2),
    category: z.string().default("Operations"),
    amountNpr: z.coerce.number().positive(),
    date: z.string().optional(),
    notes: z.string().optional().default(""),
  }),
]);

const paySchema = z.object({
  invoiceId: z.string().min(1),
  payAmountNpr: z.coerce.number().positive(),
  paymentMethod: z.enum(["CASH", "BANK", "ESEWA", "KHALTI", "STRIPE"]).default("CASH"),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const schoolId = auth.ctx.school!.id;
  const db = await getDb();

  const [invRows, strRows, expRows, stuRows, clsRows] = await Promise.all([
    db.select().from(invoices).where(eq(invoices.schoolId, schoolId)).orderBy(desc(invoices.createdAt)),
    db.select().from(feeStructures).where(eq(feeStructures.schoolId, schoolId)),
    db.select().from(expenses).where(eq(expenses.schoolId, schoolId)).orderBy(desc(expenses.createdAt)),
    db.select().from(students).where(eq(students.schoolId, schoolId)),
    db.select().from(classes).where(eq(classes.schoolId, schoolId)),
  ]);

  const stuMap = new Map(stuRows.map((s) => [s.id, s]));
  const clsMap = new Map(clsRows.map((c) => [c.id, c]));

  let visibleInvoices = invRows;
  if (auth.ctx.user.role === "STUDENT") {
    const mine = stuRows.filter((s) => s.userId === auth.ctx.user.id);
    const ids = new Set((mine.length > 0 ? mine : stuRows.slice(0, 1)).map((s) => s.id));
    visibleInvoices = invRows.filter((i) => ids.has(i.studentId));
  } else if (auth.ctx.user.role === "PARENT") {
    const mine = stuRows.filter(
      (s) =>
        s.parentUserId === auth.ctx.user.id ||
        s.guardianEmail.toLowerCase() === auth.ctx.user.email.toLowerCase()
    );
    const ids = new Set(mine.map((s) => s.id));
    visibleInvoices = invRows.filter((i) => ids.has(i.studentId));
  }

  const totalCollected = visibleInvoices.reduce((s, i) => s + Number(i.paidNpr), 0);
  const totalBilled = visibleInvoices.reduce((s, i) => s + Number(i.totalNpr), 0);
  const totalOutstanding = Math.max(0, totalBilled - totalCollected);
  const totalExpenses = expRows.reduce((s, e) => s + Number(e.amountNpr), 0);

  return NextResponse.json({
    summary: {
      totalBilled,
      totalCollected,
      totalOutstanding,
      totalExpenses,
      netBalance: totalCollected - totalExpenses,
    },
    invoices: visibleInvoices.map((inv) => {
      const stu = stuMap.get(inv.studentId);
      const cls = stu ? clsMap.get(stu.classId) : undefined;
      return {
        ...inv,
        balanceNpr: Math.max(0, Number(inv.totalNpr) - Number(inv.paidNpr)),
        studentName: stu?.fullName ?? "",
        studentNameNp: stu?.fullNameNp ?? "",
        admissionNo: stu?.admissionNo ?? "",
        guardianName: stu?.guardianName ?? "",
        guardianPhone: stu?.guardianPhone ?? "",
        className: cls?.name ?? "",
        classNameNp: cls?.nameNp ?? "",
      };
    }),
    structures: strRows.map((st) => ({
      ...st,
      className: st.classId ? clsMap.get(st.classId)?.name ?? "All Classes" : "All Classes",
    })),
    expenses: expRows,
    students: stuRows,
    classes: clsRows,
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageFees(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid finance payload." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const data = parsed.data;

  if (data.kind === "structure") {
    const [created] = await db
      .insert(feeStructures)
      .values({
        id: `fs-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        classId: data.classId || null,
        feeType: data.feeType,
        title: data.title,
        titleNp: data.titleNp || data.title,
        amountNpr: data.amountNpr,
        frequency: data.frequency,
      })
      .returning();
    return NextResponse.json({ structure: created }, { status: 201 });
  }

  if (data.kind === "expense") {
    const [created] = await db
      .insert(expenses)
      .values({
        id: `exp-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        title: data.title,
        category: data.category,
        amountNpr: data.amountNpr,
        date: data.date || new Date().toISOString().slice(0, 10),
        notes: data.notes,
        recordedBy: auth.ctx.user.name,
      })
      .returning();
    return NextResponse.json({ expense: created }, { status: 201 });
  }

  const totalNpr = Math.max(0, data.amountNpr - data.discountNpr);
  const [created] = await db
    .insert(invoices)
    .values({
      id: `inv-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      studentId: data.studentId,
      invoiceNo: `INV-2083-${Math.floor(1000 + Math.random() * 9000)}`,
      feeType: data.feeType,
      title: data.title,
      titleNp: data.titleNp || data.title,
      amountNpr: data.amountNpr,
      discountNpr: data.discountNpr,
      totalNpr,
      paidNpr: 0,
      status: "PENDING",
      dueDate: data.dueDate,
      paymentMethod: "CASH",
      notes: data.notes,
    })
    .returning();

  return NextResponse.json({ invoice: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!canManageFees(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = paySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment data." }, { status: 400 });
  }

  const schoolId = auth.ctx.school!.id;
  const db = await getDb();
  const [inv] = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, parsed.data.invoiceId), eq(invoices.schoolId, schoolId)))
    .limit(1);
  if (!inv) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });

  const newPaid = Math.min(Number(inv.totalNpr), Number(inv.paidNpr) + parsed.data.payAmountNpr);
  const newStatus = newPaid >= Number(inv.totalNpr) ? "PAID" : newPaid > 0 ? "PARTIAL" : "PENDING";

  await db
    .update(invoices)
    .set({
      paidNpr: newPaid,
      status: newStatus,
      paidDate: new Date().toISOString().slice(0, 10),
      paymentMethod: parsed.data.paymentMethod,
    })
    .where(and(eq(invoices.id, inv.id), eq(invoices.schoolId, schoolId)));

  return NextResponse.json({ ok: true, paidNpr: newPaid, status: newStatus });
}
