"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Briefcase,
  CalendarCheck,
  Wallet,
  AlertCircle,
  GraduationCap,
  NotebookPen,
  Bell,
  Building2,
  DollarSign,
  Clock,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatNPR, formatUSD, localizeNumber } from "@/lib/utils";

interface DashboardData {
  role: string;
  stats: Record<string, number>;
  financeChart?: { month: string; monthNp: string; income: number; expense: number }[];
  attendanceChart?: { date: string; present: number; absent: number; late: number }[];
  recentNotices?: {
    id: string;
    title: string;
    titleNp: string;
    content: string;
    contentNp: string;
    priority: string;
    isTrialAlert: boolean;
    createdAt: string;
  }[];
  upcomingExamList?: { id: string; name: string; nameNp: string; startDate: string; published: boolean }[];
  recentHomework?: { id: string; title: string; dueDate: string }[];
  children?: { id: string; fullName: string; fullNameNp: string; className: string; classNameNp: string; rollNo: number; admissionNo: string }[];
  schools?: { id: string; name: string; district: string; subscriptionStatus: string; studentCount: number; daysRemaining: number }[];
}

export default function DashboardPage() {
  const { user, locale, t, formatDate } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-muted/70 animate-pulse" />
          ))}
        </div>
      </AppShell>
    );
  }

  const s = data.stats;
  const userName = locale === "np" && user?.nameNp ? user.nameNp : user?.name;

  return (
    <AppShell>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.common.welcome}, {userName}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {user ? t.roles[user.role] : ""} • {formatDate(new Date())}
          </p>
        </div>
        {["SCHOOL_ADMIN", "PRINCIPAL"].includes(user?.role ?? "") && (
          <div className="flex flex-wrap gap-2">
            <Link href="/students">
              <Button size="sm">{t.students.addStudent}</Button>
            </Link>
            <Link href="/attendance">
              <Button size="sm" variant="outline">{t.nav.attendance}</Button>
            </Link>
          </div>
        )}
      </div>

      {/* SUPER ADMIN VIEW */}
      {data.role === "SUPER_ADMIN" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard
              label={t.dashboard.totalSchools}
              value={localizeNumber(s.totalSchools, locale)}
              sublabel={`${localizeNumber(s.totalStudents, locale)} total students`}
              icon={<Building2 className="h-5 w-5" />}
              tone="primary"
            />
            <StatCard
              label={t.dashboard.activeSubscriptions}
              value={localizeNumber(s.activePaid, locale)}
              sublabel="$15 / mo per school"
              icon={<TrendingUp className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label={t.dashboard.trialSchools}
              value={localizeNumber(s.trialCount, locale)}
              sublabel={`${localizeNumber(s.expiredCount, locale)} expired`}
              icon={<Clock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label={t.dashboard.mrr}
              value={formatUSD(s.mrrUsd, locale)}
              sublabel={`Total: ${formatUSD(s.totalRevenueUsd, locale)}`}
              icon={<DollarSign className="h-5 w-5" />}
              tone="sky"
            />
          </div>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{t.dashboard.platformHealth}</CardTitle>
              <Link href="/super-admin">
                <Button variant="outline" size="sm">
                  Manage Schools <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">School</th>
                    <th className="py-2 pr-4 font-medium">District</th>
                    <th className="py-2 pr-4 font-medium">Students</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 font-medium">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.schools?.map((sc) => (
                    <tr key={sc.id}>
                      <td className="py-3 pr-4 font-medium">{sc.name}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{sc.district}</td>
                      <td className="py-3 pr-4">{localizeNumber(sc.studentCount, locale)}</td>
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
                          {sc.subscriptionStatus}
                        </Badge>
                      </td>
                      <td className="py-3 text-muted-foreground">{localizeNumber(sc.daysRemaining, locale)}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}

      {/* STUDENT / PARENT VIEW */}
      {(data.role === "STUDENT" || data.role === "PARENT") && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard
              label={t.dashboard.myAttendance}
              value={`${localizeNumber(s.myAttendanceRate, locale)}%`}
              icon={<CalendarCheck className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label={t.dashboard.myGpa}
              value={localizeNumber(s.myGpa.toFixed(2), locale)}
              sublabel="NEB 4.0 Scale"
              icon={<GraduationCap className="h-5 w-5" />}
              tone="primary"
            />
            <StatCard
              label={t.dashboard.pendingHomework}
              value={localizeNumber(s.pendingHomework, locale)}
              icon={<NotebookPen className="h-5 w-5" />}
              tone="sky"
            />
            <StatCard
              label={t.dashboard.dueFees}
              value={formatNPR(s.myDueFees, locale)}
              icon={<Wallet className="h-5 w-5" />}
              tone={s.myDueFees > 0 ? "rose" : "emerald"}
            />
          </div>

          {data.role === "PARENT" && data.children && data.children.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>{t.dashboard.childrenOverview}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {data.children.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between rounded-lg border border-border p-4"
                  >
                    <div>
                      <p className="font-semibold text-sm">
                        {locale === "np" && ch.fullNameNp ? ch.fullNameNp : ch.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {locale === "np" && ch.classNameNp ? ch.classNameNp : ch.className} •{" "}
                        {t.students.rollNo}: {localizeNumber(ch.rollNo, locale)} • {ch.admissionNo}
                      </p>
                    </div>
                    <Link href="/exams">
                      <Button size="sm" variant="outline">
                        {t.exams.results}
                      </Button>
                    </Link>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* SCHOOL ADMIN / PRINCIPAL / ACCOUNTANT / TEACHER VIEW */}
      {["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER"].includes(data.role) && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard
              label={t.dashboard.totalStudents}
              value={localizeNumber(s.totalStudents, locale)}
              sublabel={`${t.common.boys}: ${localizeNumber(s.boys, locale)} • ${t.common.girls}: ${localizeNumber(s.girls, locale)}`}
              icon={<Users className="h-5 w-5" />}
              tone="primary"
            />
            <StatCard
              label={t.dashboard.attendanceToday}
              value={`${localizeNumber(s.attendanceRate, locale)}%`}
              sublabel={`${localizeNumber(s.presentToday, locale)} / ${localizeNumber(s.totalMarkedToday, locale)}`}
              icon={<CalendarCheck className="h-5 w-5" />}
              tone="emerald"
            />
            {data.role === "TEACHER" ? (
              <StatCard
                label={t.dashboard.myClasses}
                value={localizeNumber(s.totalClasses, locale)}
                sublabel={`${localizeNumber(s.pendingHomework, locale)} ${t.nav.homework}`}
                icon={<NotebookPen className="h-5 w-5" />}
                tone="sky"
              />
            ) : (
              <StatCard
                label={t.dashboard.feeCollected}
                value={formatNPR(s.feeCollected, locale)}
                sublabel={`${t.dashboard.totalTeachers}: ${localizeNumber(s.totalStaff, locale)}`}
                icon={<Wallet className="h-5 w-5" />}
                tone="sky"
              />
            )}
            {data.role === "TEACHER" ? (
              <StatCard
                label={t.dashboard.upcomingExams}
                value={localizeNumber(s.upcomingExams, locale)}
                icon={<GraduationCap className="h-5 w-5" />}
                tone="amber"
              />
            ) : (
              <StatCard
                label={t.dashboard.outstandingFees}
                value={formatNPR(s.feeOutstanding, locale)}
                sublabel={`${t.fees.totalExpense}: ${formatNPR(s.totalExpenses, locale)}`}
                icon={<AlertCircle className="h-5 w-5" />}
                tone="rose"
              />
            )}
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-2 mb-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.dashboard.incomeVsExpense}</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.financeChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey={locale === "np" ? "monthNp" : "month"} tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => formatNPR(val, locale)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="income" name={t.fees.totalIncome} fill="#1E3A5F" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name={t.fees.totalExpense} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.dashboard.attendanceTrend}</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.attendanceChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="present" name={t.common.present} stackId="a" fill="#059669" />
                    <Bar dataKey="late" name={t.common.late} stackId="a" fill="#f59e0b" />
                    <Bar dataKey="absent" name={t.common.absent} stackId="a" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Notices & Homework Grid for All School Roles */}
      {data.role !== "SUPER_ADMIN" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                {t.dashboard.recentNotices}
              </CardTitle>
              <Link href="/notices" className="text-xs font-medium text-primary hover:underline">
                {t.common.view}
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.recentNotices?.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-lg border p-3 ${
                    n.isTrialAlert ? "border-amber-200 bg-amber-50/60" : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {locale === "np" && n.titleNp ? n.titleNp : n.title}
                    </p>
                    <Badge
                      variant={
                        n.priority === "URGENT"
                          ? "destructive"
                          : n.priority === "HIGH"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {n.priority}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {locale === "np" && n.contentNp ? n.contentNp : n.content}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-sky-600" />
                {t.nav.homework} & {t.nav.exams}
              </CardTitle>
              <Link href="/homework" className="text-xs font-medium text-primary hover:underline">
                {t.common.view}
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.recentHomework?.map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <p className="text-sm font-medium truncate pr-2">{h.title}</p>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{formatDate(h.dueDate)}</span>
                </div>
              ))}
              {data.upcomingExamList?.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-sm font-medium truncate pr-2">
                    {locale === "np" && e.nameNp ? e.nameNp : e.name}
                  </p>
                  <Badge variant={e.published ? "success" : "info"}>
                    {e.published ? t.exams.published : t.exams.draft}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
