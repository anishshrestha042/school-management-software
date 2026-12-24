"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCheck, Save, BellRing, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Input, Select } from "@/components/ui/input";
import { getTodayISO, localizeNumber } from "@/lib/utils";
import { formatBSDate } from "@/lib/bs-calendar";

type AttStatus = "PRESENT" | "ABSENT" | "LATE" | "LEAVE";

interface StuAttRow {
  id: string;
  admissionNo: string;
  rollNo: number;
  fullName: string;
  fullNameNp: string;
  className: string;
  status: AttStatus;
  note: string;
  notifiedParent: boolean;
}

interface StaffAttRow {
  id: string;
  employeeId: string;
  fullName: string;
  fullNameNp: string;
  designation: string;
  status: AttStatus;
  note: string;
}

interface ReportRow {
  studentId: string;
  admissionNo: string;
  fullName: string;
  fullNameNp: string;
  className: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
  rate: number;
}

export default function AttendancePage() {
  const { user, locale, t, toast } = useApp();
  const [tab, setTab] = useState("student");
  const [date, setDate] = useState(getTodayISO());
  const [classId, setClassId] = useState("ALL");
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [students, setStudents] = useState<StuAttRow[]>([]);
  const [staff, setStaff] = useState<StaffAttRow[]>([]);
  const [report, setReport] = useState<ReportRow[]>([]);
  const [notifyParents, setNotifyParents] = useState(true);
  const [saving, setSaving] = useState(false);

  const canMark = ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER"].includes(user?.role ?? "");

  const load = useCallback(async () => {
    const res = await fetch(`/api/attendance?date=${date}&classId=${classId}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setClasses(data.classes);
      setStudents(data.students);
      setStaff(data.staff);
      setReport(data.monthlyReport);
    }
  }, [date, classId]);

  useEffect(() => {
    load();
  }, [load]);

  const setStudentStatus = (id: string, status: AttStatus) => {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  };

  const setStaffStatus = (id: string, status: AttStatus) => {
    setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  };

  const saveAttendance = async (mode: "STUDENT" | "STAFF") => {
    setSaving(true);
    const records =
      mode === "STUDENT"
        ? students.map((s) => ({ targetId: s.id, status: s.status, note: s.note }))
        : staff.map((s) => ({ targetId: s.id, status: s.status, note: s.note }));

    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, date, notifyParents: mode === "STUDENT" ? notifyParents : false, records }),
    });
    setSaving(false);
    if (res.ok) {
      const json = await res.json();
      toast(
        mode === "STUDENT" && json.absentNotified > 0
          ? `Saved! ${json.absentNotified} parent absence alert(s) created.`
          : t.common.saved
      );
      load();
    } else {
      toast(t.common.error, "error");
    }
  };

  const statusBtn = (current: AttStatus, target: AttStatus, label: string, onClick: () => void) => {
    const active = current === target;
    const style =
      target === "PRESENT"
        ? active ? "bg-emerald-600 text-white border-emerald-600" : "hover:bg-emerald-50 text-emerald-700"
        : target === "ABSENT"
        ? active ? "bg-rose-600 text-white border-rose-600" : "hover:bg-rose-50 text-rose-700"
        : target === "LATE"
        ? active ? "bg-amber-500 text-white border-amber-500" : "hover:bg-amber-50 text-amber-700"
        : active ? "bg-sky-600 text-white border-sky-600" : "hover:bg-sky-50 text-sky-700";

    return (
      <button
        type="button"
        disabled={!canMark}
        onClick={onClick}
        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${style}`}
      >
        {label}
      </button>
    );
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.attendance.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.attendance.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
          <Badge variant="info">{formatBSDate(date, locale, "long")}</Badge>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 no-print">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "student", label: t.attendance.studentAttendance },
            ...(canMark ? [{ key: "staff", label: t.attendance.teacherAttendance }] : []),
            { key: "report", label: t.attendance.monthlyReport },
          ]}
        />
        {tab === "student" && (
          <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-44">
            <option value="ALL">{t.common.all} {t.common.class}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        )}
        {tab === "report" && (
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {t.common.print}
          </Button>
        )}
      </div>

      {tab === "student" && (
        <Card>
          {canMark && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 bg-muted/30">
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline" onClick={() => setStudents((p) => p.map((s) => ({ ...s, status: "PRESENT" })))}>
                  <CheckCheck className="h-3.5 w-3.5" />
                  {t.attendance.markAllPresent}
                </Button>
                <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input type="checkbox" checked={notifyParents} onChange={(e) => setNotifyParents(e.target.checked)} className="rounded" />
                  <BellRing className="h-3.5 w-3.5 text-amber-600" />
                  {t.attendance.notifyParents}
                </label>
              </div>
              <Button size="sm" disabled={saving} onClick={() => saveAttendance("STUDENT")}>
                <Save className="h-3.5 w-3.5" />
                {saving ? t.common.loading : t.attendance.saveAttendance}
              </Button>
            </div>
          )}
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.students.rollNo}</th>
                  <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                  <th className="py-3 px-4 font-medium">{t.common.class}</th>
                  <th className="py-3 px-4 font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {students.map((st) => (
                  <tr key={st.id}>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{localizeNumber(st.rollNo, locale)}</td>
                    <td className="py-3 px-4 font-semibold">{locale === "np" && st.fullNameNp ? st.fullNameNp : st.fullName}</td>
                    <td className="py-3 px-4 text-xs">{st.className}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {statusBtn(st.status, "PRESENT", t.common.present, () => setStudentStatus(st.id, "PRESENT"))}
                        {statusBtn(st.status, "ABSENT", t.common.absent, () => setStudentStatus(st.id, "ABSENT"))}
                        {statusBtn(st.status, "LATE", t.common.late, () => setStudentStatus(st.id, "LATE"))}
                        {statusBtn(st.status, "LEAVE", t.common.leave, () => setStudentStatus(st.id, "LEAVE"))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "staff" && canMark && (
        <Card>
          <div className="flex items-center justify-end border-b p-4 bg-muted/30">
            <Button size="sm" disabled={saving} onClick={() => saveAttendance("STAFF")}>
              <Save className="h-3.5 w-3.5" />
              {t.attendance.saveAttendance}
            </Button>
          </div>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.staff.employeeId}</th>
                  <th className="py-3 px-4 font-medium">{t.common.name}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.designation}</th>
                  <th className="py-3 px-4 font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {staff.map((st) => (
                  <tr key={st.id}>
                    <td className="py-3 px-4 font-mono text-xs">{st.employeeId}</td>
                    <td className="py-3 px-4 font-semibold">{locale === "np" && st.fullNameNp ? st.fullNameNp : st.fullName}</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{st.designation}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {statusBtn(st.status, "PRESENT", t.common.present, () => setStaffStatus(st.id, "PRESENT"))}
                        {statusBtn(st.status, "ABSENT", t.common.absent, () => setStaffStatus(st.id, "ABSENT"))}
                        {statusBtn(st.status, "LATE", t.common.late, () => setStaffStatus(st.id, "LATE"))}
                        {statusBtn(st.status, "LEAVE", t.common.leave, () => setStaffStatus(st.id, "LEAVE"))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "report" && (
        <Card className="print-area">
          <div className="border-b p-4">
            <h2 className="text-base font-bold">{t.attendance.monthlyReport} — {formatBSDate(date, locale, "long")}</h2>
          </div>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.students.admissionNo}</th>
                  <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                  <th className="py-3 px-4 font-medium">{t.common.class}</th>
                  <th className="py-3 px-4 font-medium text-emerald-700">{t.attendance.presentDays}</th>
                  <th className="py-3 px-4 font-medium text-rose-700">{t.attendance.absentDays}</th>
                  <th className="py-3 px-4 font-medium text-amber-700">{t.attendance.lateDays}</th>
                  <th className="py-3 px-4 font-medium text-sky-700">{t.attendance.leaveDays}</th>
                  <th className="py-3 px-4 font-medium">{t.attendance.attendanceRate}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {report.map((r) => (
                  <tr key={r.studentId}>
                    <td className="py-3 px-4 font-mono text-xs">{r.admissionNo}</td>
                    <td className="py-3 px-4 font-semibold">{locale === "np" && r.fullNameNp ? r.fullNameNp : r.fullName}</td>
                    <td className="py-3 px-4 text-xs">{r.className}</td>
                    <td className="py-3 px-4 font-medium text-emerald-700">{localizeNumber(r.present, locale)}</td>
                    <td className="py-3 px-4 font-medium text-rose-700">{localizeNumber(r.absent, locale)}</td>
                    <td className="py-3 px-4 font-medium text-amber-700">{localizeNumber(r.late, locale)}</td>
                    <td className="py-3 px-4 font-medium text-sky-700">{localizeNumber(r.leave, locale)}</td>
                    <td className="py-3 px-4">
                      <Badge variant={r.rate >= 85 ? "success" : r.rate >= 70 ? "warning" : "destructive"}>
                        {localizeNumber(r.rate, locale)}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
