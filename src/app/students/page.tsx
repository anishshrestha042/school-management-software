"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Search, IdCard, ArrowUpRight, Printer, UserMinus, GraduationCap } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { getInitials, localizeNumber } from "@/lib/utils";

interface StudentRow {
  id: string;
  admissionNo: string;
  rollNo: number;
  fullName: string;
  fullNameNp: string;
  gender: string;
  dob: string;
  classId: string;
  sectionId: string | null;
  className: string;
  classNameNp: string;
  sectionName: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  address: string;
  bloodGroup: string;
  documentsNote: string;
  status: "ACTIVE" | "PROMOTED" | "TRANSFERRED";
  admissionDate: string;
}

interface ClassRow {
  id: string;
  name: string;
  nameNp: string;
}

interface SectionRow {
  id: string;
  classId: string;
  name: string;
}

export default function StudentsPage() {
  const { user, school, locale, t, formatDate, toast } = useApp();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [addOpen, setAddOpen] = useState(false);
  const [idCardStudent, setIdCardStudent] = useState<StudentRow | null>(null);
  const [promoteStudent, setPromoteStudent] = useState<StudentRow | null>(null);
  const [promoteTargetClass, setPromoteTargetClass] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    fullNameNp: "",
    rollNo: "1",
    gender: "MALE",
    dob: "2011-05-10",
    classId: "",
    sectionId: "",
    guardianName: "",
    guardianPhone: "",
    guardianEmail: "",
    address: "",
    bloodGroup: "O+",
    documentsNote: "Birth certificate verified",
  });

  const canEdit = user?.role === "SCHOOL_ADMIN" || user?.role === "PRINCIPAL";

  const load = useCallback(async () => {
    const res = await fetch("/api/students", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStudents(data.students);
      setClasses(data.classes);
      setSections(data.sections);
      if (data.classes.length > 0 && !form.classId) {
        setForm((prev) => ({ ...prev, classId: data.classes[0].id }));
      }
    }
  }, [form.classId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast(t.common.saved);
      setAddOpen(false);
      setForm({
        ...form,
        fullName: "",
        fullNameNp: "",
        guardianName: "",
        guardianPhone: "",
        guardianEmail: "",
        address: "",
      });
      load();
    } else {
      const err = await res.json();
      toast(err.error || t.common.error, "error");
    }
  };

  const handlePromote = async () => {
    if (!promoteStudent || !promoteTargetClass) return;
    const res = await fetch("/api/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: promoteStudent.id,
        action: "PROMOTE",
        classId: promoteTargetClass,
      }),
    });
    if (res.ok) {
      toast("Student promoted!");
      setPromoteStudent(null);
      load();
    }
  };

  const handleTransfer = async (id: string) => {
    const res = await fetch("/api/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "TRANSFER" }),
    });
    if (res.ok) {
      toast("Student marked as transferred.");
      load();
    }
  };

  const filtered = students.filter((s) => {
    if (classFilter !== "ALL" && s.classId !== classFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.fullNameNp.toLowerCase().includes(q) ||
      s.admissionNo.toLowerCase().includes(q) ||
      s.guardianName.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.students.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.students.subtitle}</p>
        </div>
        {canEdit && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.students.addStudent}
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="mb-5 p-4 no-print">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t.common.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-44"
          >
            <option value="ALL">{t.common.all} {t.common.class}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "np" && c.nameNp ? c.nameNp : c.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Students Table */}
      <Card className="no-print">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="py-3 px-4 font-medium">{t.students.admissionNo}</th>
                <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                <th className="py-3 px-4 font-medium">{t.common.class}</th>
                <th className="py-3 px-4 font-medium">{t.students.guardianName}</th>
                <th className="py-3 px-4 font-medium">{t.common.status}</th>
                <th className="py-3 px-4 font-medium text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                filtered.map((st) => (
                  <tr key={st.id} className="hover:bg-muted/25">
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                      {st.admissionNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {getInitials(st.fullName)}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">
                            {locale === "np" && st.fullNameNp ? st.fullNameNp : st.fullName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {t.students.rollNo}: {localizeNumber(st.rollNo, locale)} • {st.bloodGroup}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {locale === "np" && st.classNameNp ? st.classNameNp : st.className}
                      {st.sectionName ? ` - ${st.sectionName}` : ""}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium">{st.guardianName}</p>
                      <p className="text-[11px] text-muted-foreground">{st.guardianPhone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          st.status === "ACTIVE"
                            ? "success"
                            : st.status === "TRANSFERRED"
                            ? "destructive"
                            : "info"
                        }
                      >
                        {st.status === "ACTIVE"
                          ? t.students.statusActive
                          : st.status === "TRANSFERRED"
                          ? t.students.statusTransferred
                          : t.students.statusPromoted}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIdCardStudent(st)}
                        >
                          <IdCard className="h-3.5 w-3.5" />
                          {t.students.idCard}
                        </Button>
                        {canEdit && st.status === "ACTIVE" && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              title={t.students.promote}
                              onClick={() => {
                                setPromoteStudent(st);
                                setPromoteTargetClass(classes.find((c) => c.id !== st.classId)?.id || st.classId);
                              }}
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              title={t.students.transfer}
                              onClick={() => handleTransfer(st.id)}
                            >
                              <UserMinus className="h-3.5 w-3.5 text-rose-600" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Register Student Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t.students.addStudent}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleRegister} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.students.fullName} *</Label>
              <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>{t.students.fullNameNp}</Label>
              <Input value={form.fullNameNp} onChange={(e) => setForm({ ...form, fullNameNp: e.target.value })} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>{t.common.class} *</Label>
              <Select required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value, sectionId: "" })} className="mt-1">
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t.common.section}</Label>
              <Select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} className="mt-1">
                <option value="">-</option>
                {sections.filter((s) => s.classId === form.classId).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t.students.rollNo}</Label>
              <Input type="number" min={1} value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>{t.students.gender}</Label>
              <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="mt-1">
                <option value="MALE">{t.common.male}</option>
                <option value="FEMALE">{t.common.female}</option>
                <option value="OTHER">{t.common.other}</option>
              </Select>
            </div>
            <div>
              <Label>{t.students.dob}</Label>
              <Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>{t.students.bloodGroup}</Label>
              <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} className="mt-1">
                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.students.guardianName} *</Label>
              <Input required value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>{t.students.guardianPhone} *</Label>
              <Input required value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className="mt-1" />
            </div>
          </div>
          <div>
            <Label>{t.common.address}</Label>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Promote Modal */}
      <Modal
        open={Boolean(promoteStudent)}
        onClose={() => setPromoteStudent(null)}
        title={t.students.promoteStudents}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Promote <strong>{promoteStudent?.fullName}</strong> from {promoteStudent?.className} to:
          </p>
          <Select value={promoteTargetClass} onChange={(e) => setPromoteTargetClass(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPromoteStudent(null)}>{t.common.cancel}</Button>
            <Button onClick={handlePromote}>{t.common.confirm}</Button>
          </div>
        </div>
      </Modal>

      {/* Printable Student ID Card Modal */}
      {idCardStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="w-full max-w-sm">
            <div className="print-area rounded-2xl overflow-hidden border-2 border-primary bg-card shadow-2xl">
              <div className="bg-primary px-5 py-4 text-primary-foreground text-center">
                <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wide">
                  {locale === "np" && school?.nameNp ? school.nameNp : school?.name}
                </h3>
                <p className="text-[10px] text-primary-foreground/80">{school?.address}</p>
                <div className="mt-2 inline-block rounded-full bg-rose-600 px-3 py-0.5 text-[10px] font-bold tracking-wider">
                  {t.students.studentIdTitle}
                </div>
              </div>
              <div className="p-5 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary/15 bg-primary/10 text-2xl font-bold text-primary">
                  {getInitials(idCardStudent.fullName)}
                </div>
                <h4 className="mt-3 text-lg font-bold text-foreground">
                  {locale === "np" && idCardStudent.fullNameNp ? idCardStudent.fullNameNp : idCardStudent.fullName}
                </h4>
                <p className="text-xs font-medium text-primary">
                  {locale === "np" && idCardStudent.classNameNp ? idCardStudent.classNameNp : idCardStudent.className}
                  {idCardStudent.sectionName ? ` - ${idCardStudent.sectionName}` : ""} • {t.students.rollNo}: {localizeNumber(idCardStudent.rollNo, locale)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3 text-left text-xs">
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.students.admissionNo}</p>
                    <p className="font-mono font-semibold">{idCardStudent.admissionNo}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.students.bloodGroup}</p>
                    <p className="font-semibold text-rose-600">{idCardStudent.bloodGroup}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.students.dob}</p>
                    <p className="font-medium">{formatDate(idCardStudent.dob)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.students.emergencyContact}</p>
                    <p className="font-medium">{idCardStudent.guardianPhone}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] text-muted-foreground">{t.students.guardianName}</p>
                    <p className="font-medium">{idCardStudent.guardianName}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-dashed pt-3 text-[10px] text-muted-foreground">
                  <span>{t.students.validFor}: 2083 BS</span>
                  <span className="font-semibold text-foreground">{t.exams.verifiedBy}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex justify-center gap-2 no-print">
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                {t.students.printIdCard}
              </Button>
              <Button variant="outline" className="bg-card" onClick={() => setIdCardStudent(null)}>
                {t.common.close}
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
