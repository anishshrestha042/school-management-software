import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { notices } from "@/db/schema";
import { requireApiAuth } from "@/lib/rbac";

const createSchema = z.object({
  title: z.string().min(2),
  titleNp: z.string().optional().default(""),
  content: z.string().min(2),
  contentNp: z.string().optional().default(""),
  audience: z.enum(["ALL", "TEACHERS", "STUDENTS", "PARENTS", "ADMIN"]).default("ALL"),
  priority: z.enum(["NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
});

export async function GET() {
  const auth = await requireApiAuth({ allowWhenExpired: true });
  if (!auth.ok) return auth.response;
  const db = await getDb();

  if (auth.ctx.user.role === "SUPER_ADMIN") {
    const all = await db.select().from(notices).orderBy(desc(notices.createdAt));
    return NextResponse.json({ notices: all });
  }

  const rows = await db
    .select()
    .from(notices)
    .where(eq(notices.schoolId, auth.ctx.school!.id))
    .orderBy(desc(notices.createdAt));
  return NextResponse.json({ notices: rows });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "ACCOUNTANT", "SUPER_ADMIN"].includes(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notice payload." }, { status: 400 });
  }

  const db = await getDb();
  const [created] = await db
    .insert(notices)
    .values({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      schoolId: auth.ctx.school?.id ?? null,
      title: parsed.data.title,
      titleNp: parsed.data.titleNp || parsed.data.title,
      content: parsed.data.content,
      contentNp: parsed.data.contentNp || parsed.data.content,
      audience: parsed.data.audience,
      priority: parsed.data.priority,
      createdBy: auth.ctx.user.name,
      isTrialAlert: false,
    })
    .returning();
  return NextResponse.json({ notice: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  if (!["SCHOOL_ADMIN", "PRINCIPAL", "SUPER_ADMIN"].includes(auth.ctx.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const db = await getDb();
  if (auth.ctx.user.role === "SUPER_ADMIN") {
    await db.delete(notices).where(eq(notices.id, id));
  } else {
    await db.delete(notices).where(and(eq(notices.id, id), eq(notices.schoolId, auth.ctx.school!.id)));
  }
  return NextResponse.json({ ok: true });
}
