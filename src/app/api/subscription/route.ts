import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { schools, subscriptionPayments, notices } from "@/db/schema";
import { requireApiAuth } from "@/lib/rbac";
import { initiateSubscriptionCheckout } from "@/lib/payments";

const checkoutSchema = z.object({
  provider: z.enum(["STRIPE", "ESEWA", "KHALTI"]).default("STRIPE"),
});

export async function GET() {
  const auth = await requireApiAuth({ allowWhenExpired: true });
  if (!auth.ok) return auth.response;

  if (!auth.ctx.school) {
    return NextResponse.json({ school: null, payments: [] });
  }

  const db = await getDb();
  const payments = await db
    .select()
    .from(subscriptionPayments)
    .where(eq(subscriptionPayments.schoolId, auth.ctx.school.id))
    .orderBy(desc(subscriptionPayments.createdAt));

  return NextResponse.json({
    school: auth.ctx.school,
    payments,
    priceUsd: Number(process.env.SUBSCRIPTION_PRICE_USD || 15),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    esewaConfigured: Boolean(process.env.ESEWA_MERCHANT_CODE?.trim()),
    khaltiConfigured: Boolean(process.env.KHALTI_SECRET_KEY?.trim()),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth({
    roles: ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"],
    allowWhenExpired: true,
  });
  if (!auth.ok) return auth.response;
  if (!auth.ctx.school) {
    return NextResponse.json({ error: "No school associated." }, { status: 400 });
  }

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment provider." }, { status: 400 });
  }

  const priceUsd = Number(process.env.SUBSCRIPTION_PRICE_USD || 15);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const result = await initiateSubscriptionCheckout({
    schoolId: auth.ctx.school.id,
    schoolName: auth.ctx.school.name,
    userEmail: auth.ctx.user.email,
    amountUsd: priceUsd,
    provider: parsed.data.provider,
    successUrl: `${appUrl}/subscription?upgraded=1`,
    cancelUrl: `${appUrl}/subscription?cancelled=1`,
  });

  if (result.mode === "sandbox_instant") {
    const db = await getDb();
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 86400000);

    await db
      .update(schools)
      .set({
        subscriptionStatus: "ACTIVE",
        plan: "PRO",
        subscriptionEndsAt: nextMonth,
      })
      .where(eq(schools.id, auth.ctx.school.id));

    await db.insert(subscriptionPayments).values({
      id: `sp-${crypto.randomUUID().slice(0, 8)}`,
      schoolId: auth.ctx.school.id,
      amountUsd: priceUsd,
      provider: parsed.data.provider,
      status: "PAID",
      externalRef: result.externalRef,
      periodStart: now,
      periodEnd: nextMonth,
      description: "ShikshaHub Pro — Monthly Subscription",
    });

    await db.insert(notices).values({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      schoolId: auth.ctx.school.id,
      title: "Pro Plan Activated!",
      titleNp: "प्रो प्लान सक्रिय भयो!",
      content: `Thank you! Your ShikshaHub Pro subscription ($${priceUsd}/month) is active until ${nextMonth.toISOString().slice(0, 10)}.`,
      contentNp: `धन्यवाद! तपाईंको शिक्षा हब प्रो सदस्यता ($${priceUsd}/महिना) सक्रिय भएको छ।`,
      audience: "ADMIN",
      priority: "NORMAL",
      createdBy: "ShikshaHub Billing",
      isTrialAlert: false,
    });
  }

  return NextResponse.json(result);
}

export async function DELETE() {
  const auth = await requireApiAuth({
    roles: ["SCHOOL_ADMIN"],
    allowWhenExpired: true,
  });
  if (!auth.ok) return auth.response;
  if (!auth.ctx.school) {
    return NextResponse.json({ error: "No school associated." }, { status: 400 });
  }

  const db = await getDb();
  await db
    .update(schools)
    .set({ subscriptionStatus: "CANCELLED" })
    .where(eq(schools.id, auth.ctx.school.id));

  return NextResponse.json({ ok: true, status: "CANCELLED" });
}
