"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function AcademicsPage() {
  const { user, locale, t, formatDate, toast } = useApp();
  const [tab, setTab] = useState("classes");
  const [data, setData] = useState<{
    sessions: { id: string; name: string; startDate: string; endDate: string; isCurrent: boolean }[];
    classes: { id: string; name: string; nameNp: string; gradeOrder: number }[];
    sections: { id: string; classId: string; className: string; name: string; roomNo: string; capacity: number; classTeacherName: string }[];
    subjects: { id: string; classId: string; className: string; name: string; nameNp: string; code: string; fullMarks: number; passMarks: number; teacherName: string }[];
    routines: { id: string; className: string; sectionName: string; subjectName: string; subjectNameNp: string; teacherName: string; dayOfWeek: string; startTime: string; endTime: string; roomNo: string }[];
    staff: { id: string; fullName: string }[];
  }>({ sessions: [], classes: [], sections: [], subjects: [], routines: [], staff: [] });

  const [modalKind, setModalKind] = useState<"class" | "section" | "subject" | "routine" | "session" | null>(null);
  const [classForm, setClassForm] = useState({ name: "", nameNp: "", gradeOrder: "7" });
  const [sectionForm, setSectionForm] = useState({ classId: "", name: "B", roomNo: "202", capacity: "35", classTeacherId: "" });
  const [subjectForm, setSubjectForm] = useState({ classId: "", name: "", nameNp: "", code: "", fullMarks: "100", passMarks: "35", teacherId: "" });
  const [routineForm, setRoutineForm] = useState({ classId: "", subjectId: "", teacherId: "", dayOfWeek: "Sunday", startTime: "10:00", endTime: "10:45", roomNo: "401" });
  const [sessionForm, setSessionForm] = useState({ name: "2084 BS", startDate: "2027-04-14", endDate: "2028-04-13", isCurrent: false });

  const canManage = user?.role === "SCHOOL_ADMIN" || user?.role === "PRINCIPAL";

  const load = useCallback(async () => {
    const res = await fetch("/api/academics", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (json.classes.length > 0) {
        setSectionForm((p) => ({ ...p, classId: p.classId || json.classes[0].id }));
        setSubjectForm((p) => ({ ...p, classId: p.classId || json.classes[0].id }));
        setRoutineForm((p) => ({ ...p, classId: p.classId || json.classes[0].id, subjectId: p.subjectId || json.subjects[0]?.id || "" }));
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createItem = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast(t.common.saved);
      setModalKind(null);
      load();
    } else {
      toast(t.common.error, "error");
    }
  };

  const setActiveSession = async (sessionId: string) => {
    const res = await fetch("/api/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    if (res.ok) {
      toast("Active session updated!");
      load();
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.academics.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.academics.subtitle}</p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            {tab === "classes" && (
              <>
                <Button variant="outline" onClick={() => setModalKind("section")}><Plus className="h-4 w-4" />{t.academics.addSection}</Button>
                <Button onClick={() => setModalKind("class")}><Plus className="h-4 w-4" />{t.academics.addClass}</Button>
              </>
            )}
            {tab === "subjects" && <Button onClick={() => setModalKind("subject")}><Plus className="h-4 w-4" />{t.academics.addSubject}</Button>}
            {tab === "routines" && <Button onClick={() => setModalKind("routine")}><Plus className="h-4 w-4" />{t.academics.addRoutine}</Button>}
            {tab === "sessions" && <Button onClick={() => setModalKind("session")}><Plus className="h-4 w-4" />{t.common.add}</Button>}
          </div>
        )}
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        className="mb-5"
        tabs={[
          { key: "classes", label: t.academics.classes, badge: data.classes.length },
          { key: "subjects", label: t.academics.subjects, badge: data.subjects.length },
          { key: "routines", label: t.academics.routines, badge: data.routines.length },
          { key: "sessions", label: t.academics.sessions, badge: data.sessions.length },
        ]}
      />

      {tab === "classes" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.classes.map((cls) => (
            <Card key={cls.id} className="p-5">
              <h3 className="text-base font-bold">{locale === "np" && cls.nameNp ? cls.nameNp : cls.name}</h3>
              <div className="mt-3 space-y-2">
                {data.sections.filter((s) => s.classId === cls.id).map((sec) => (
                  <div key={sec.id} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold">Section {sec.name}</span>
                      <span className="ml-2 text-muted-foreground">Room {sec.roomNo}</span>
                    </div>
                    <span className="text-muted-foreground">{sec.classTeacherName || "Unassigned"}</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "subjects" && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.academics.subjectCode}</th>
                  <th className="py-3 px-4 font-medium">{t.common.subject}</th>
                  <th className="py-3 px-4 font-medium">{t.common.class}</th>
                  <th className="py-3 px-4 font-medium">{t.academics.fullMarks} / {t.academics.passMarks}</th>
                  <th className="py-3 px-4 font-medium">Teacher</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.subjects.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-3 px-4 font-mono text-xs">{sub.code}</td>
                    <td className="py-3 px-4 font-semibold">{locale === "np" && sub.nameNp ? sub.nameNp : sub.name}</td>
                    <td className="py-3 px-4">{sub.className}</td>
                    <td className="py-3 px-4">{sub.fullMarks} / {sub.passMarks}</td>
                    <td className="py-3 px-4 text-muted-foreground">{sub.teacherName || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "routines" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const periods = data.routines.filter((r) => r.dayOfWeek === day);
            return (
              <Card key={day} className="p-4">
                <h3 className="text-sm font-bold text-primary mb-3">{day}</h3>
                {periods.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No periods scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {periods.map((p) => (
                      <div key={p.id} className="rounded-md border border-border bg-muted/30 p-2.5 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{locale === "np" && p.subjectNameNp ? p.subjectNameNp : p.subjectName}</span>
                          <span className="text-muted-foreground">{p.startTime}–{p.endTime}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {p.className} • {p.teacherName} • Room {p.roomNo}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "sessions" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.sessions.map((ses) => (
            <Card key={ses.id} className={`p-5 ${ses.isCurrent ? "border-primary/50 bg-primary/5" : ""}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{ses.name}</h3>
                {ses.isCurrent && <Badge variant="success"><CheckCircle2 className="mr-1 h-3 w-3" />{t.academics.currentSession}</Badge>}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{formatDate(ses.startDate)} → {formatDate(ses.endDate)}</p>
              {canManage && !ses.isCurrent && (
                <Button size="sm" variant="outline" className="mt-4" onClick={() => setActiveSession(ses.id)}>
                  {t.academics.setCurrent}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      <Modal open={modalKind === "class"} onClose={() => setModalKind(null)} title={t.academics.addClass}>
        <form onSubmit={(e) => { e.preventDefault(); createItem({ kind: "class", ...classForm }); }} className="space-y-3">
          <div><Label>{t.common.name} *</Label><Input required placeholder="Grade 7" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} className="mt-1" /></div>
          <div><Label>Name (NP)</Label><Input placeholder="कक्षा ७" value={classForm.nameNp} onChange={(e) => setClassForm({ ...classForm, nameNp: e.target.value })} className="mt-1" /></div>
          <div><Label>Grade Order</Label><Input type="number" value={classForm.gradeOrder} onChange={(e) => setClassForm({ ...classForm, gradeOrder: e.target.value })} className="mt-1" /></div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "section"} onClose={() => setModalKind(null)} title={t.academics.addSection}>
        <form onSubmit={(e) => { e.preventDefault(); createItem({ kind: "section", ...sectionForm }); }} className="space-y-3">
          <div><Label>{t.common.class}</Label><Select value={sectionForm.classId} onChange={(e) => setSectionForm({ ...sectionForm, classId: e.target.value })} className="mt-1">{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.section}</Label><Input required value={sectionForm.name} onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.academics.roomNo}</Label><Input value={sectionForm.roomNo} onChange={(e) => setSectionForm({ ...sectionForm, roomNo: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>{t.academics.classTeacher}</Label><Select value={sectionForm.classTeacherId} onChange={(e) => setSectionForm({ ...sectionForm, classTeacherId: e.target.value })} className="mt-1"><option value="">-</option>{data.staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</Select></div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "subject"} onClose={() => setModalKind(null)} title={t.academics.addSubject}>
        <form onSubmit={(e) => { e.preventDefault(); createItem({ kind: "subject", ...subjectForm }); }} className="space-y-3">
          <div><Label>{t.common.class}</Label><Select value={subjectForm.classId} onChange={(e) => setSubjectForm({ ...subjectForm, classId: e.target.value })} className="mt-1">{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.subject} *</Label><Input required value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} className="mt-1" /></div>
            <div><Label>Name (NP)</Label><Input value={subjectForm.nameNp} onChange={(e) => setSubjectForm({ ...subjectForm, nameNp: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>{t.academics.subjectCode}</Label><Input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.academics.fullMarks}</Label><Input type="number" value={subjectForm.fullMarks} onChange={(e) => setSubjectForm({ ...subjectForm, fullMarks: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.academics.passMarks}</Label><Input type="number" value={subjectForm.passMarks} onChange={(e) => setSubjectForm({ ...subjectForm, passMarks: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>Teacher</Label><Select value={subjectForm.teacherId} onChange={(e) => setSubjectForm({ ...subjectForm, teacherId: e.target.value })} className="mt-1"><option value="">-</option>{data.staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</Select></div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "routine"} onClose={() => setModalKind(null)} title={t.academics.addRoutine}>
        <form onSubmit={(e) => { e.preventDefault(); createItem({ kind: "routine", ...routineForm }); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.class}</Label><Select value={routineForm.classId} onChange={(e) => setRoutineForm({ ...routineForm, classId: e.target.value })} className="mt-1">{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
            <div><Label>{t.academics.day}</Label><Select value={routineForm.dayOfWeek} onChange={(e) => setRoutineForm({ ...routineForm, dayOfWeek: e.target.value })} className="mt-1">{DAYS.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
          </div>
          <div><Label>{t.common.subject}</Label><Select value={routineForm.subjectId} onChange={(e) => setRoutineForm({ ...routineForm, subjectId: e.target.value })} className="mt-1">{data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.className})</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.academics.startTime}</Label><Input type="time" value={routineForm.startTime} onChange={(e) => setRoutineForm({ ...routineForm, startTime: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.academics.endTime}</Label><Input type="time" value={routineForm.endTime} onChange={(e) => setRoutineForm({ ...routineForm, endTime: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "session"} onClose={() => setModalKind(null)} title="Add Academic Session">
        <form onSubmit={(e) => { e.preventDefault(); createItem({ kind: "session", ...sessionForm }); }} className="space-y-3">
          <div><Label>Session Name (BS)</Label><Input required value={sessionForm.name} onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start Date</Label><Input type="date" required value={sessionForm.startDate} onChange={(e) => setSessionForm({ ...sessionForm, startDate: e.target.value })} className="mt-1" /></div>
            <div><Label>End Date</Label><Input type="date" required value={sessionForm.endDate} onChange={(e) => setSessionForm({ ...sessionForm, endDate: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
