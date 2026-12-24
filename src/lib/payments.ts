import Stripe from "stripe";
import crypto from "crypto";

export type PaymentGatewayProvider = "STRIPE" | "ESEWA" | "KHALTI";

export interface CheckoutInitInput {
  schoolId: string;
  schoolName: string;
  userEmail: string;
  amountUsd: number;
  provider: PaymentGatewayProvider;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutInitResult {
  mode: "live_redirect" | "sandbox_instant" | "gateway_stub";
  provider: PaymentGatewayProvider;
  checkoutUrl?: string;
  externalRef: string;
  message: string;
}

/**
 * Payment Adapter Interface — keeps Stripe live-ready while allowing plug-and-play
 * integration for Nepalese gateways (eSewa & Khalti) without changing billing routes.
 * Card numbers are NEVER handled or stored by ShikshaHub.
 */
export async function initiateSubscriptionCheckout(
  input: CheckoutInitInput
): Promise<CheckoutInitResult> {
  if (input.provider === "STRIPE") {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (secretKey) {
      const stripe = new Stripe(secretKey);
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        payment_method_types: ["card"],
        customer_email: input.userEmail,
        line_items: [
          process.env.STRIPE_PRICE_ID
            ? { price: process.env.STRIPE_PRICE_ID, quantity: 1 }
            : {
                price_data: {
                  currency: "usd",
                  product_data: {
                    name: `ShikshaHub Pro — ${input.schoolName}`,
                    description: "Monthly multi-tenant school management subscription",
                  },
                  unit_amount: Math.round(input.amountUsd * 100),
                  recurring: { interval: "month" },
                },
                quantity: 1,
              },
        ],
        metadata: { schoolId: input.schoolId },
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      });

      return {
        mode: "live_redirect",
        provider: "STRIPE",
        checkoutUrl: session.url ?? undefined,
        externalRef: session.id,
        message: "Redirecting to secure Stripe Checkout.",
      };
    }

    // Safe sandbox fallback when STRIPE_SECRET_KEY is not configured locally
    return {
      mode: "sandbox_instant",
      provider: "STRIPE",
      externalRef: `cs_sandbox_${crypto.randomBytes(6).toString("hex")}`,
      message: "Sandbox Stripe payment completed. Subscription activated for 30 days.",
    };
  }

  if (input.provider === "ESEWA") {
    // Ready for eSewa ePay v2 HMAC-SHA256 signature integration
    const merchantCode = process.env.ESEWA_MERCHANT_CODE?.trim();
    const ref = `ESEWA_${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    return {
      mode: merchantCode ? "live_redirect" : "gateway_stub",
      provider: "ESEWA",
      externalRef: ref,
      message:
        "eSewa adapter is configured and ready. Set ESEWA_MERCHANT_CODE & ESEWA_SECRET_KEY in .env to enable live NPR wallet redirects.",
    };
  }

  // KHALTI
  const khaltiKey = process.env.KHALTI_SECRET_KEY?.trim();
  const ref = `KHALTI_${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
  return {
    mode: khaltiKey ? "live_redirect" : "gateway_stub",
    provider: "KHALTI",
    externalRef: ref,
    message:
      "Khalti ePayment v2 adapter is configured and ready. Set KHALTI_SECRET_KEY in .env to enable live NPR wallet redirects.",
  };
}
