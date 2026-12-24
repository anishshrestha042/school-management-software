"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CreditCard, ShieldCheck, CheckCircle2, Sparkles, Clock, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUSD, localizeNumber } from "@/lib/utils";

interface BillingPayload {
  school: {
    id: string;
    name: string;
    subscriptionStatus: string;
    plan: string;
    daysRemaining: number;
    trialEndsAt: string;
    subscriptionEndsAt: string | null;
  } | null;
  payments: {
    id: string;
    amountUsd: number;
    provider: string;
    status: string;
    externalRef: string;
    description: string;
    periodStart: string;
    periodEnd: string;
    createdAt: string;
  }[];
  priceUsd: number;
  stripeConfigured: boolean;
  esewaConfigured: boolean;
  khaltiConfigured: boolean;
}

export default function SubscriptionPage() {
  const { t, locale, formatDate, refreshAuth, toast } = useApp();
  const [data, setData] = useState<BillingPayload | null>(null);
  const [provider, setProvider] = useState<"STRIPE" | "ESEWA" | "KHALTI">("STRIPE");
  const [processing, setProcessing] = useState(false);
  const [gatewayMsg, setGatewayMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/subscription", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCheckout = async () => {
    setProcessing(true);
    setGatewayMsg("");
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || t.common.error, "error");
        setProcessing(false);
        return;
      }
      if (json.mode === "live_redirect" && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }
      if (json.mode === "sandbox_instant") {
        toast(json.message);
        await refreshAuth();
        await load();
      } else {
        setGatewayMsg(json.message);
      }
    } catch {
      toast(t.common.error, "error");
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async () => {
    const res = await fetch("/api/subscription", { method: "DELETE" });
    if (res.ok) {
      toast("Subscription marked cancelled.");
      await refreshAuth();
      await load();
    }
  };

  const school = data?.school;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{t.subscription.title}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t.subscription.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-6">
        {/* Status Card */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {school?.subscriptionStatus === "ACTIVE" ? (
                  <Sparkles className="h-5 w-5 text-emerald-600" />
                ) : (
                  <Clock className="h-5 w-5 text-amber-600" />
                )}
                {school?.subscriptionStatus === "ACTIVE" ? t.subscription.proPlan : t.subscription.trialPlan}
              </CardTitle>
              <CardDescription className="mt-1">
                {school?.name} • {t.subscription.pricePerMonth}
              </CardDescription>
            </div>
            <Badge
              variant={
                school?.subscriptionStatus === "ACTIVE"
                  ? "success"
                  : school?.subscriptionStatus === "TRIAL"
                  ? "warning"
                  : "destructive"
              }
            >
              {school?.subscriptionStatus ?? "..."}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3 rounded-lg border border-border bg-muted/40 p-4 mb-5">
              <div>
                <p className="text-xs text-muted-foreground">{t.subscription.daysRemaining}</p>
                <p className="text-2xl font-bold mt-1">{localizeNumber(school?.daysRemaining ?? 0, locale)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {school?.subscriptionStatus === "ACTIVE" ? t.subscription.renewalDate : t.subscription.trialEnds}
                </p>
                <p className="text-sm font-semibold mt-2">
                  {formatDate(school?.subscriptionEndsAt ?? school?.trialEndsAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Monthly Price</p>
                <p className="text-2xl font-bold mt-1">{formatUSD(data?.priceUsd ?? 15, locale)}</p>
              </div>
            </div>

            <h3 className="text-sm font-semibold mb-3">{t.subscription.chooseGateway}</h3>
            <div className="grid gap-3 sm:grid-cols-3 mb-4">
              <button
                type="button"
                onClick={() => setProvider("STRIPE")}
                className={`rounded-lg border p-3.5 text-left transition-all ${
                  provider === "STRIPE" ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold">Stripe Card</span>
                  <CreditCard className="h-4 w-4 text-primary" />
                </div>
                <p className="text-[11px] text-muted-foreground">{data?.stripeConfigured ? "Live Mode" : "Sandbox Ready"}</p>
              </button>

              <button
                type="button"
                onClick={() => setProvider("ESEWA")}
                className={`rounded-lg border p-3.5 text-left transition-all ${
                  provider === "ESEWA" ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600" : "border-border hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-emerald-700">eSewa</span>
                  <Badge variant="success">{t.subscription.comingSoon}</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">Nepal Digital Wallet</p>
              </button>

              <button
                type="button"
                onClick={() => setProvider("KHALTI")}
                className={`rounded-lg border p-3.5 text-left transition-all ${
                  provider === "KHALTI" ? "border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600" : "border-border hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-indigo-700">Khalti</span>
                  <Badge variant="info">{t.subscription.comingSoon}</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">Nepal Digital Wallet</p>
              </button>
            </div>

            {!data?.stripeConfigured && provider === "STRIPE" && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <p>{t.subscription.simulateNote}</p>
              </div>
            )}

            {gatewayMsg && (
              <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                {gatewayMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={handleCheckout} disabled={processing}>
                {processing
                  ? t.common.loading
                  : school?.subscriptionStatus === "ACTIVE"
                  ? t.subscription.renewBtn
                  : t.subscription.upgradeBtn}
              </Button>
              {school?.subscriptionStatus === "ACTIVE" && (
                <Button variant="outline" onClick={handleCancel}>
                  {t.subscription.cancelSubscription}
                </Button>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{t.subscription.securityNote}</span>
            </div>
          </CardContent>
        </Card>

        {/* Plan Highlights */}
        <Card>
          <CardHeader>
            <CardTitle>{t.subscription.featuresTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              "Multi-tenant isolated PostgreSQL data",
              "Unlimited students, teachers & staff",
              "English (EN) & Nepali (नेपाली) Unicode",
              "Bikram Sambat (BS) calendar & dates",
              "Daily attendance & parent alerts",
              "Fees, accounting & printable invoices",
              "NEB / SEE GPA marksheet generator",
              "Student ID card printing",
              "7 role-specific dashboards",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-foreground/90">{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>{t.subscription.paymentHistory}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {!data?.payments.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t.common.noData}</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Reference</th>
                  <th className="py-2 pr-4 font-medium">Description</th>
                  <th className="py-2 pr-4 font-medium">Provider</th>
                  <th className="py-2 pr-4 font-medium">Amount</th>
                  <th className="py-2 pr-4 font-medium">Period</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{p.externalRef}</td>
                    <td className="py-2.5 pr-4">{p.description}</td>
                    <td className="py-2.5 pr-4"><Badge variant="info">{p.provider}</Badge></td>
                    <td className="py-2.5 pr-4 font-semibold">{formatUSD(p.amountUsd, locale)}</td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                      {formatDate(p.periodStart)} → {formatDate(p.periodEnd)}
                    </td>
                    <td className="py-2.5"><Badge variant="success">{p.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
