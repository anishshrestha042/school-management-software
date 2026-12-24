import { NextResponse } from "next/server";
import Stripe from "stripe";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { schools, subscriptionPayments } from "@/db/schema";

export async function POST(req: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secretKey || !webhookSecret) {
    return NextResponse.json({ received: true, mode: "unconfigured" });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const body = await req.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const db = await getDb();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const schoolId = session.metadata?.schoolId;
    if (schoolId) {
      const now = new Date();
      const nextMonth = new Date(now.getTime() + 30 * 86400000);
      await db
        .update(schools)
        .set({
          subscriptionStatus: "ACTIVE",
          plan: "PRO",
          subscriptionEndsAt: nextMonth,
          stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
          stripeSubscriptionId: typeof session.subscription === "string" ? session.subscription : null,
        })
        .where(eq(schools.id, schoolId));

      await db.insert(subscriptionPayments).values({
        id: `sp-${crypto.randomUUID().slice(0, 8)}`,
        schoolId,
        amountUsd: Number(process.env.SUBSCRIPTION_PRICE_USD || 15),
        provider: "STRIPE",
        status: "PAID",
        externalRef: session.id,
        periodStart: now,
        periodEnd: nextMonth,
        description: "ShikshaHub Pro — Stripe Checkout",
      });
    }
  }

  return NextResponse.json({ received: true });
}
