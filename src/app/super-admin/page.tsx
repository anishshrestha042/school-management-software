"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Building2, DollarSign, Clock, CheckCircle2, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUSD, localizeNumber } from "@/lib/utils";

interface SchoolRow {
  id: string;
  name: string;
  nameNp: string;
  district: string;
  email: string;
  subscriptionStatus: "TRIAL" | "ACTIVE" | "EXPIRED" | "CANCELLED";
  plan: string;
  studentCount: number;
  staffCount: number;
  daysRemaining: number;
  isActive: boolean;
  createdAt: string;
}

interface PaymentRow {
  id: string;
  schoolId: string;
  amountUsd: number;
  provider: string;
  status: string;
  externalRef: string;
  description: string;
  createdAt: string;
}

export default function SuperAdminPage() {
  const { t, locale, formatDate, toast } = useApp();
  const [stats, setStats] = useState({
    totalSchools: 0,
    activePaid: 0,
    trialCount: 0,
    expiredCount: 0,
    mrrUsd: 0,
    totalRevenueUsd: 0,
  });
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/super-admin/schools", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStats(data.stats);
      setSchools(data.schools);
      setPayments(data.payments);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateSchool = async (payload: Record<string, unknown>, message: string) => {
    const res = await fetch("/api/super-admin/schools", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast(message);
      load();
    } else {
      toast(t.common.error, "error");
    }
  };

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{t.nav.schools} — SaaS Control</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage all multi-tenant schools, 7-day trials, $15/mo Pro plans, and platform revenue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard label={t.dashboard.totalSchools} value={localizeNumber(stats.totalSchools, locale)} icon={<Building2 className="h-5 w-5" />} tone="primary" />
        <StatCard label={t.dashboard.activeSubscriptions} value={localizeNumber(stats.activePaid, locale)} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
        <StatCard label={t.dashboard.trialSchools} value={localizeNumber(stats.trialCount, locale)} sublabel={`${stats.expiredCount} expired`} icon={<Clock className="h-5 w-5" />} tone="amber" />
        <StatCard label={t.dashboard.mrr} value={formatUSD(stats.mrrUsd, locale)} sublabel={`Revenue: ${formatUSD(stats.totalRevenueUsd, locale)}`} icon={<DollarSign className="h-5 w-5" />} tone="sky" />
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Registered Tenant Schools</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t.common.loading}</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium">School</th>
                  <th className="py-2.5 pr-4 font-medium">District</th>
                  <th className="py-2.5 pr-4 font-medium">Users</th>
                  <th className="py-2.5 pr-4 font-medium">Subscription</th>
                  <th className="py-2.5 pr-4 font-medium">Days Left</th>
                  <th className="py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {schools.map((sc) => (
                  <tr key={sc.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-foreground">{locale === "np" && sc.nameNp ? sc.nameNp : sc.name}</p>
                      <p className="text-[11px] text-muted-foreground">{sc.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{sc.district}</td>
                    <td className="py-3 pr-4 text-xs">
                      {sc.studentCount} stu / {sc.staffCount} staff
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          sc.subscriptionStatus === "ACTIVE"
                            ? "success"
                            : sc.subscriptionStatus === "TRIAL"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {sc.subscriptionStatus} ({sc.plan})
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 font-medium">{sc.daysRemaining}d</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateSchool({ schoolId: sc.id, extendDays: 7 }, "Trial extended by 7 days")}
                        >
                          +7d Trial
                        </Button>
                        {sc.subscriptionStatus !== "ACTIVE" && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => updateSchool({ schoolId: sc.id, subscriptionStatus: "ACTIVE" }, "Activated Pro Plan")}
                          >
                            Activate Pro
                          </Button>
                        )}
                        {sc.subscriptionStatus !== "EXPIRED" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateSchool({ schoolId: sc.id, subscriptionStatus: "EXPIRED" }, "School marked expired")}
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> Expire
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SaaS Subscription Payment Ledger</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Reference</th>
                <th className="py-2 pr-4 font-medium">School ID</th>
                <th className="py-2 pr-4 font-medium">Provider</th>
                <th className="py-2 pr-4 font-medium">Amount</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs">{p.externalRef}</td>
                  <td className="py-2.5 pr-4 text-xs text-muted-foreground">{p.schoolId}</td>
                  <td className="py-2.5 pr-4"><Badge variant="info">{p.provider}</Badge></td>
                  <td className="py-2.5 pr-4 font-semibold">{formatUSD(p.amountUsd, locale)}</td>
                  <td className="py-2.5 pr-4"><Badge variant="success">{p.status}</Badge></td>
                  <td className="py-2.5 text-xs text-muted-foreground">{formatDate(p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
