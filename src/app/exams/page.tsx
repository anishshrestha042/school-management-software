"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Printer, Save, CheckCircle2, GraduationCap } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { calculateGrade, gradeColorClass } from "@/lib/grading";
import { getTodayISO, localizeNumber } from "@/lib/utils";

interface ExamRow {
  id: string;
  name: string;
  nameNp: string;
  term: string;
  classId: string;
  className: string;
  startDate: string;
  endDate: string;
  published: boolean;
}

interface ResultRow {
  studentId: string;
  admissionNo: string;
  rollNo: number;
  fullName: string;
  fullNameNp: string;
  dob: string;
  className: string;
  classNameNp: string;
  guardianName: string;
  marks: {
    subjectId: string;
    subjectName: string;
    subjectNameNp: string;
    subjectCode: string;
    marksObtained: number;
    fullMarks: number;
    grade: string;
    gpa: number;
    remarkEn: string;
    remarkNp: string;
  }[];
  totalObtained: number;
  totalFull: number;
  percentage: number;
  overallGpa: number;
  finalGrade: string;
  remarkEn: string;
  remarkNp: string;
}

export default function ExamsPage() {
  const { user, school, locale, t, formatDate, toast } = useApp();
  const [tab, setTab] = useState("results");
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; classId: string; name: string; fullMarks: number }[]>([]);
  const [students, setStudents] = useState<{ id: string; classId: string; fullName: string; rollNo: number }[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [results, setResults] = useState<ResultRow[]>([]);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [marksheet, setMarksheet] = useState<ResultRow | null>(null);
  const [examForm, setExamForm] = useState({ name: "", nameNp: "", term: "Third Term", classId: "", startDate: getTodayISO(), endDate: getTodayISO() });

  const canManage = ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER"].includes(user?.role ?? "");

  const load = useCallback(async (examIdParam?: string) => {
    const url = examIdParam ? `/api/exams?examId=${examIdParam}` : "/api/exams";
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setExams(data.exams);
      setClasses(data.classes);
      setSubjects(data.subjects);
      setStudents(data.students);
      setResults(data.results);
      const exId = examIdParam || data.selectedExamId || data.exams[0]?.id || "";
      setSelectedExamId(exId);
      if (data.classes.length > 0 && !examForm.classId) {
        setExamForm((p) => ({ ...p, classId: data.classes[0].id }));
      }
      const ex = data.exams.find((e: ExamRow) => e.id === exId);
      const firstSub = data.subjects.find((s: { classId: string }) => s.classId === ex?.classId);
      if (firstSub && !selectedSubjectId) setSelectedSubjectId(firstSub.id);
    }
  }, [examForm.classId, selectedSubjectId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedExam = exams.find((e) => e.id === selectedExamId);
  const examSubjects = subjects.filter((s) => s.classId === selectedExam?.classId);
  const examStudents = students.filter((s) => s.classId === selectedExam?.classId);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const r of results) {
      const found = r.marks.find((m) => m.subjectId === selectedSubjectId);
      next[r.studentId] = found ? String(found.marksObtained) : "";
    }
    setMarksDraft(next);
  }, [results, selectedSubjectId]);

  const createExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "exam", ...examForm }),
    });
    if (res.ok) {
      toast(t.common.saved);
      setCreateOpen(false);
      load();
    }
  };

  const togglePublish = async (exam: ExamRow) => {
    const res = await fetch("/api/exams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examId: exam.id, published: !exam.published }),
    });
    if (res.ok) {
      toast(exam.published ? "Unpublished" : "Results published!");
      load(selectedExamId);
    }
  };

  const saveMarks = async () => {
    if (!selectedExamId || !selectedSubjectId) return;
    const entries = examStudents
      .filter((s) => marksDraft[s.id] !== undefined && marksDraft[s.id] !== "")
      .map((s) => ({ studentId: s.id, marksObtained: Number(marksDraft[s.id]) }));

    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "marks",
        examId: selectedExamId,
        subjectId: selectedSubjectId,
        fullMarks: examSubjects.find((s) => s.id === selectedSubjectId)?.fullMarks ?? 100,
        entries,
      }),
    });
    if (res.ok) {
      toast("Marks & GPA calculated!");
      load(selectedExamId);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.exams.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.exams.subtitle}</p>
        </div>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.exams.createExam}
          </Button>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 no-print">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "results", label: t.exams.results, badge: results.length },
            ...(canManage ? [{ key: "marks", label: t.exams.marksEntry }] : []),
            { key: "schedule", label: t.exams.examList, badge: exams.length },
          ]}
        />
        <Select
          value={selectedExamId}
          onChange={(e) => {
            setSelectedExamId(e.target.value);
            load(e.target.value);
          }}
          className="w-72"
        >
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {locale === "np" && ex.nameNp ? ex.nameNp : ex.name} ({ex.className})
            </option>
          ))}
        </Select>
      </div>

      {/* Results & GPA Tab */}
      {tab === "results" && (
        <Card className="no-print">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.students.rollNo}</th>
                  <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                  <th className="py-3 px-4 font-medium">{t.common.total}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.percentage}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.overallGpa}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.finalGrade}</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {results.map((r) => (
                  <tr key={r.studentId}>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{localizeNumber(r.rollNo, locale)}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{locale === "np" && r.fullNameNp ? r.fullNameNp : r.fullName}</p>
                      <p className="text-[11px] text-muted-foreground">{r.admissionNo}</p>
                    </td>
                    <td className="py-3 px-4">{r.totalObtained} / {r.totalFull}</td>
                    <td className="py-3 px-4">{localizeNumber(r.percentage, locale)}%</td>
                    <td className="py-3 px-4 font-bold text-primary">{localizeNumber(r.overallGpa.toFixed(2), locale)}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${gradeColorClass(r.finalGrade)}`}>
                        {r.finalGrade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => setMarksheet(r)}>
                        <Printer className="h-3.5 w-3.5" />
                        {t.exams.printMarksheet}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Marks Entry Tab */}
      {tab === "marks" && canManage && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 bg-muted/30">
            <div className="flex items-center gap-2">
              <Label>{t.common.subject}:</Label>
              <Select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} className="w-56">
                {examSubjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.fullMarks})</option>
                ))}
              </Select>
            </div>
            <Button size="sm" onClick={saveMarks}>
              <Save className="h-3.5 w-3.5" />
              {t.exams.saveMarks}
            </Button>
          </div>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.students.rollNo}</th>
                  <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.marksObtained}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.grade}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.gpa}</th>
                  <th className="py-3 px-4 font-medium">{t.exams.remark}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {examStudents.map((st) => {
                  const val = Number(marksDraft[st.id] || 0);
                  const live = calculateGrade(val, examSubjects.find((s) => s.id === selectedSubjectId)?.fullMarks ?? 100);
                  return (
                    <tr key={st.id}>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{st.rollNo}</td>
                      <td className="py-2.5 px-4 font-semibold">{st.fullName}</td>
                      <td className="py-2.5 px-4">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          className="w-24 h-8"
                          value={marksDraft[st.id] ?? ""}
                          onChange={(e) => setMarksDraft((p) => ({ ...p, [st.id]: e.target.value }))}
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-bold ${gradeColorClass(live.grade)}`}>
                          {marksDraft[st.id] ? live.grade : "-"}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium">{marksDraft[st.id] ? live.gpa.toFixed(1) : "-"}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">
                        {marksDraft[st.id] ? (locale === "np" ? live.remarkNp : live.remarkEn) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Exam Schedules */}
      {tab === "schedule" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {exams.map((ex) => (
            <Card key={ex.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{locale === "np" && ex.nameNp ? ex.nameNp : ex.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{ex.className} • {ex.term}</p>
                </div>
                <Badge variant={ex.published ? "success" : "warning"}>
                  {ex.published ? t.exams.published : t.exams.draft}
                </Badge>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {formatDate(ex.startDate)} → {formatDate(ex.endDate)}
              </p>
              {canManage && (
                <Button size="sm" variant="outline" className="mt-4" onClick={() => togglePublish(ex)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {ex.published ? "Unpublish" : t.exams.publishResults}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Create Exam Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t.exams.createExam}>
        <form onSubmit={createExam} className="space-y-3">
          <div><Label>{t.exams.examName} *</Label><Input required value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} className="mt-1" /></div>
          <div><Label>Exam Name (NP)</Label><Input value={examForm.nameNp} onChange={(e) => setExamForm({ ...examForm, nameNp: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.class}</Label><Select value={examForm.classId} onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })} className="mt-1">{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
            <div><Label>{t.exams.term}</Label><Input value={examForm.term} onChange={(e) => setExamForm({ ...examForm, term: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start Date</Label><Input type="date" value={examForm.startDate} onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })} className="mt-1" /></div>
            <div><Label>End Date</Label><Input type="date" value={examForm.endDate} onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      {/* Bilingual Printable NEB/SEE Marksheet */}
      {marksheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] overflow-y-auto">
          <div className="w-full max-w-2xl">
            <div className="print-area rounded-xl border-2 border-primary bg-card p-6 sm:p-8 shadow-2xl">
              <div className="text-center border-b-2 border-primary/20 pb-4">
                <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-primary uppercase">
                  {locale === "np" && school?.nameNp ? school.nameNp : school?.name}
                </h2>
                <p className="text-xs text-muted-foreground">{school?.address} • Est. {school?.establishedBs}</p>
                <div className="mt-3 inline-block rounded-md bg-primary/10 px-4 py-1 text-xs font-bold tracking-wider text-primary">
                  {t.exams.marksheetTitle}
                </div>
                <p className="mt-1.5 text-xs font-medium text-foreground">
                  {locale === "np" && selectedExam?.nameNp ? selectedExam.nameNp : selectedExam?.name}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-muted/40 rounded-lg p-3 my-4">
                <div><span className="text-muted-foreground">{t.students.fullName}:</span> <strong>{locale === "np" && marksheet.fullNameNp ? marksheet.fullNameNp : marksheet.fullName}</strong></div>
                <div><span className="text-muted-foreground">{t.common.class}:</span> <strong>{locale === "np" && marksheet.classNameNp ? marksheet.classNameNp : marksheet.className}</strong></div>
                <div><span className="text-muted-foreground">{t.students.rollNo}:</span> <strong>{localizeNumber(marksheet.rollNo, locale)}</strong></div>
                <div><span className="text-muted-foreground">{t.students.admissionNo}:</span> <strong>{marksheet.admissionNo}</strong></div>
                <div><span className="text-muted-foreground">{t.students.dob}:</span> {formatDate(marksheet.dob)}</div>
                <div><span className="text-muted-foreground">{t.exams.issueDate}:</span> {formatDate(new Date())}</div>
              </div>

              <table className="w-full text-xs border border-border">
                <thead>
                  <tr className="bg-muted/60 text-left">
                    <th className="border-b border-r p-2 font-semibold">{t.academics.subjectCode}</th>
                    <th className="border-b border-r p-2 font-semibold">{t.common.subject}</th>
                    <th className="border-b border-r p-2 font-semibold text-center">{t.academics.fullMarks}</th>
                    <th className="border-b border-r p-2 font-semibold text-center">{t.exams.marksObtained}</th>
                    <th className="border-b border-r p-2 font-semibold text-center">{t.exams.grade}</th>
                    <th className="border-b border-r p-2 font-semibold text-center">{t.exams.gpa}</th>
                    <th className="border-b p-2 font-semibold">{t.exams.remark}</th>
                  </tr>
                </thead>
                <tbody>
                  {marksheet.marks.map((m) => (
                    <tr key={m.subjectId}>
                      <td className="border-b border-r p-2 font-mono">{m.subjectCode}</td>
                      <td className="border-b border-r p-2 font-medium">{locale === "np" && m.subjectNameNp ? m.subjectNameNp : m.subjectName}</td>
                      <td className="border-b border-r p-2 text-center">{localizeNumber(m.fullMarks, locale)}</td>
                      <td className="border-b border-r p-2 text-center font-semibold">{localizeNumber(m.marksObtained, locale)}</td>
                      <td className="border-b border-r p-2 text-center font-bold">{m.grade}</td>
                      <td className="border-b border-r p-2 text-center">{localizeNumber(m.gpa.toFixed(1), locale)}</td>
                      <td className="border-b p-2">{locale === "np" ? m.remarkNp : m.remarkEn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-primary/5 border border-primary/20 p-3 text-center">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">{t.exams.percentage}</p>
                  <p className="text-lg font-bold text-foreground">{localizeNumber(marksheet.percentage, locale)}%</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">{t.exams.overallGpa}</p>
                  <p className="text-lg font-bold text-primary">{localizeNumber(marksheet.overallGpa.toFixed(2), locale)} / 4.0</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">{t.exams.finalGrade}</p>
                  <p className="text-lg font-bold text-emerald-700">{marksheet.finalGrade}</p>
                </div>
              </div>

              <div className="mt-10 flex justify-between text-xs text-muted-foreground">
                <div className="border-t border-foreground/40 pt-1 px-4">{t.exams.preparedBy}</div>
                <div className="border-t border-foreground/40 pt-1 px-4">{t.exams.verifiedBy}</div>
              </div>
            </div>

            <div className="mt-3 flex justify-center gap-2 no-print">
              <Button onClick={() => window.print()}><Printer className="h-4 w-4" />{t.exams.printMarksheet}</Button>
              <Button variant="outline" className="bg-card" onClick={() => setMarksheet(null)}>{t.common.close}</Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
