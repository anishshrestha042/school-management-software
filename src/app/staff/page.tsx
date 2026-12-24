"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Check, X } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { formatNPR } from "@/lib/utils";

interface StaffRow {
  id: string;
  employeeId: string;
  fullName: string;
  fullNameNp: string;
  departmentName: string;
  designation: string;
  phone: string;
  email: string;
  salaryNpr: number;
  joinDate: string;
  status: string;
}

interface DeptRow {
  id: string;
  name: string;
  nameNp: string;
  headName: string;
}

interface LeaveRow {
  id: string;
  staffName: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

interface SalaryRow {
  id: string;
  staffName: string;
  designation: string;
  monthLabel: string;
  amountNpr: number;
  paidDate: string;
  method: string;
  status: string;
}

export default function StaffPage() {
  const { user, locale, t, formatDate, toast } = useApp();
  const [tab, setTab] = useState("directory");
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [departments, setDepartments] = useState<DeptRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [salaries, setSalaries] = useState<SalaryRow[]>([]);
  const [modalKind, setModalKind] = useState<"staff" | "department" | "leave" | "salary" | null>(null);

  const [staffForm, setStaffForm] = useState({ fullName: "", fullNameNp: "", designation: "Teacher", departmentId: "", phone: "", email: "", salaryNpr: "35000" });
  const [deptForm, setDeptForm] = useState({ name: "", nameNp: "", headName: "" });
  const [leaveForm, setLeaveForm] = useState({ staffId: "", leaveType: "Casual", fromDate: "", toDate: "", reason: "" });
  const [salaryForm, setSalaryForm] = useState({ staffId: "", monthLabel: "Poush 2083", amountNpr: "35000", method: "BANK" });

  const canManage = user?.role === "SCHOOL_ADMIN" || user?.role === "PRINCIPAL";
  const canPay = canManage || user?.role === "ACCOUNTANT";

  const load = useCallback(async () => {
    const res = await fetch("/api/staff", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStaffList(data.staff);
      setDepartments(data.departments);
      setLeaves(data.leaves);
      setSalaries(data.salaries);
      if (data.staff.length > 0 && !leaveForm.staffId) {
        setLeaveForm((p) => ({ ...p, staffId: data.staff[0].id }));
        setSalaryForm((p) => ({ ...p, staffId: data.staff[0].id, amountNpr: String(data.staff[0].salaryNpr) }));
      }
    }
  }, [leaveForm.staffId]);

  useEffect(() => {
    load();
  }, [load]);

  const submitForm = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast(t.common.saved);
      setModalKind(null);
      load();
    } else {
      const err = await res.json();
      toast(err.error || t.common.error, "error");
    }
  };

  const reviewLeave = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leaveId, status }),
    });
    if (res.ok) {
      toast(`Leave ${status.toLowerCase()}`);
      load();
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.staff.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.staff.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === "directory" && canManage && (
            <Button onClick={() => setModalKind("staff")}><Plus className="h-4 w-4" />{t.staff.addStaff}</Button>
          )}
          {tab === "departments" && canManage && (
            <Button onClick={() => setModalKind("department")}><Plus className="h-4 w-4" />{t.common.add}</Button>
          )}
          {tab === "leaves" && (
            <Button onClick={() => setModalKind("leave")}><Plus className="h-4 w-4" />{t.staff.applyLeave}</Button>
          )}
          {tab === "payroll" && canPay && (
            <Button onClick={() => setModalKind("salary")}><Plus className="h-4 w-4" />{t.staff.paySalary}</Button>
          )}
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        className="mb-5"
        tabs={[
          { key: "directory", label: t.staff.staffDirectory, badge: staffList.length },
          { key: "departments", label: t.staff.departments, badge: departments.length },
          { key: "leaves", label: t.staff.leaves, badge: leaves.filter((l) => l.status === "PENDING").length },
          { key: "payroll", label: t.staff.payroll, badge: salaries.length },
        ]}
      />

      {tab === "directory" && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.staff.employeeId}</th>
                  <th className="py-3 px-4 font-medium">{t.common.name}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.designation}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.department}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.salary}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.joinDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {staffList.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground">{s.employeeId}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{locale === "np" && s.fullNameNp ? s.fullNameNp : s.fullName}</p>
                      <p className="text-[11px] text-muted-foreground">{s.phone}</p>
                    </td>
                    <td className="py-3 px-4">{s.designation}</td>
                    <td className="py-3 px-4 text-muted-foreground">{s.departmentName || "-"}</td>
                    <td className="py-3 px-4 font-medium">{formatNPR(s.salaryNpr, locale)}</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{formatDate(s.joinDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "departments" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <Card key={d.id} className="p-5">
              <h3 className="font-bold text-base">{locale === "np" && d.nameNp ? d.nameNp : d.name}</h3>
              <p className="text-xs text-muted-foreground mt-1">Head: {d.headName || "-"}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "leaves" && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.common.name}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.leaveType}</th>
                  <th className="py-3 px-4 font-medium">{t.common.date}</th>
                  <th className="py-3 px-4 font-medium">{t.staff.reason}</th>
                  <th className="py-3 px-4 font-medium">{t.common.status}</th>
                  {canManage && <th className="py-3 px-4 text-right font-medium">{t.common.actions}</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-4 font-semibold">{l.staffName}</td>
                    <td className="py-3 px-4">{l.leaveType}</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{formatDate(l.fromDate)} → {formatDate(l.toDate)}</td>
                    <td className="py-3 px-4 text-xs">{l.reason}</td>
                    <td className="py-3 px-4">
                      <Badge variant={l.status === "APPROVED" ? "success" : l.status === "REJECTED" ? "destructive" : "warning"}>
                        {l.status}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right">
                        {l.status === "PENDING" && (
                          <div className="inline-flex gap-1">
                            <Button size="sm" variant="success" onClick={() => reviewLeave(l.id, "APPROVED")}><Check className="h-3.5 w-3.5" /></Button>
                            <Button size="sm" variant="destructive" onClick={() => reviewLeave(l.id, "REJECTED")}><X className="h-3.5 w-3.5" /></Button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "payroll" && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.common.name}</th>
                  <th className="py-3 px-4 font-medium">Month</th>
                  <th className="py-3 px-4 font-medium">{t.common.amount}</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium">{t.common.date}</th>
                  <th className="py-3 px-4 font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {salaries.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-semibold">{s.staffName}</td>
                    <td className="py-3 px-4">{s.monthLabel}</td>
                    <td className="py-3 px-4 font-semibold">{formatNPR(s.amountNpr, locale)}</td>
                    <td className="py-3 px-4"><Badge variant="info">{s.method}</Badge></td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{formatDate(s.paidDate)}</td>
                    <td className="py-3 px-4"><Badge variant="success">{s.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <Modal open={modalKind === "staff"} onClose={() => setModalKind(null)} title={t.staff.addStaff}>
        <form onSubmit={(e) => { e.preventDefault(); submitForm({ kind: "staff", ...staffForm }); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.name} *</Label><Input required value={staffForm.fullName} onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })} className="mt-1" /></div>
            <div><Label>Name (NP)</Label><Input value={staffForm.fullNameNp} onChange={(e) => setStaffForm({ ...staffForm, fullNameNp: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.staff.designation}</Label><Input value={staffForm.designation} onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })} className="mt-1" /></div>
            <div>
              <Label>{t.staff.department}</Label>
              <Select value={staffForm.departmentId} onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })} className="mt-1">
                <option value="">-</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.phone}</Label><Input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.staff.salary} (NPR)</Label><Input type="number" value={staffForm.salaryNpr} onChange={(e) => setStaffForm({ ...staffForm, salaryNpr: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalKind(null)}>{t.common.cancel}</Button>
            <Button type="submit">{t.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modalKind === "department"} onClose={() => setModalKind(null)} title="Add Department">
        <form onSubmit={(e) => { e.preventDefault(); submitForm({ kind: "department", ...deptForm }); }} className="space-y-3">
          <div><Label>{t.common.name} *</Label><Input required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="mt-1" /></div>
          <div><Label>Name (NP)</Label><Input value={deptForm.nameNp} onChange={(e) => setDeptForm({ ...deptForm, nameNp: e.target.value })} className="mt-1" /></div>
          <div><Label>Department Head</Label><Input value={deptForm.headName} onChange={(e) => setDeptForm({ ...deptForm, headName: e.target.value })} className="mt-1" /></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "leave"} onClose={() => setModalKind(null)} title={t.staff.applyLeave}>
        <form onSubmit={(e) => { e.preventDefault(); submitForm({ kind: "leave", ...leaveForm }); }} className="space-y-3">
          <div>
            <Label>Staff Member</Label>
            <Select value={leaveForm.staffId} onChange={(e) => setLeaveForm({ ...leaveForm, staffId: e.target.value })} className="mt-1">
              {staffList.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.staff.fromDate} *</Label><Input type="date" required value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.staff.toDate} *</Label><Input type="date" required value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>{t.staff.reason}</Label><Textarea value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="mt-1" /></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="submit">{t.common.submit}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "salary"} onClose={() => setModalKind(null)} title={t.staff.paySalary}>
        <form onSubmit={(e) => { e.preventDefault(); submitForm({ kind: "salary", ...salaryForm }); }} className="space-y-3">
          <div>
            <Label>Staff Member</Label>
            <Select value={salaryForm.staffId} onChange={(e) => setSalaryForm({ ...salaryForm, staffId: e.target.value })} className="mt-1">
              {staffList.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({formatNPR(s.salaryNpr)})</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Month</Label><Input required value={salaryForm.monthLabel} onChange={(e) => setSalaryForm({ ...salaryForm, monthLabel: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.common.amount} (NPR)</Label><Input type="number" required value={salaryForm.amountNpr} onChange={(e) => setSalaryForm({ ...salaryForm, amountNpr: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
