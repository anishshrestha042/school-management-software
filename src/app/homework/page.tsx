"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Calendar } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { getTodayISO } from "@/lib/utils";

interface HomeworkRow {
  id: string;
  title: string;
  description: string;
  className: string;
  subjectName: string;
  subjectNameNp: string;
  teacherName: string;
  dueDate: string;
}

export default function HomeworkPage() {
  const { user, locale, t, formatDate, toast } = useApp();
  const [items, setItems] = useState<HomeworkRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; classId: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ classId: "", subjectId: "", title: "", description: "", dueDate: getTodayISO() });

  const canManage = ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER"].includes(user?.role ?? "");

  const load = useCallback(async () => {
    const res = await fetch("/api/homework", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.homework);
      setClasses(data.classes);
      setSubjects(data.subjects);
      if (data.classes.length > 0 && !form.classId) {
        setForm((p) => ({ ...p, classId: data.classes[0].id, subjectId: data.subjects[0]?.id || "" }));
      }
    }
  }, [form.classId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast(t.common.saved);
      setOpen(false);
      setForm({ ...form, title: "", description: "" });
      load();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/homework?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Deleted");
      load();
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.homework.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.homework.subtitle}</p>
        </div>
        {canManage && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.homework.addHomework}
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((h) => (
          <Card key={h.id} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge variant="info">{locale === "np" && h.subjectNameNp ? h.subjectNameNp : h.subjectName}</Badge>
                <span className="text-[11px] font-medium text-muted-foreground">{h.className}</span>
              </div>
              <h3 className="font-bold text-base text-foreground">{h.title}</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{h.description}</p>
            </div>
            <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {t.homework.dueDate}: {formatDate(h.dueDate)}
              </span>
              {canManage && (
                <button type="button" onClick={() => handleDelete(h.id)} className="text-rose-600 hover:text-rose-700">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t.homework.addHomework}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.common.class}</Label>
              <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} className="mt-1">
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>{t.common.subject}</Label>
              <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="mt-1">
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          </div>
          <div><Label>Title *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" /></div>
          <div><Label>{t.common.description}</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" /></div>
          <div><Label>{t.homework.dueDate}</Label><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1" /></div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
