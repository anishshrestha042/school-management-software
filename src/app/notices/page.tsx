"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Bell, AlertTriangle, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";

interface NoticeRow {
  id: string;
  title: string;
  titleNp: string;
  content: string;
  contentNp: string;
  audience: string;
  priority: "NORMAL" | "HIGH" | "URGENT";
  createdBy: string;
  isTrialAlert: boolean;
  createdAt: string;
}

export default function NoticesPage() {
  const { user, locale, t, formatDate, toast } = useApp();
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", titleNp: "", content: "", contentNp: "", audience: "ALL", priority: "NORMAL" });

  const canPost = ["SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "ACCOUNTANT"].includes(user?.role ?? "");
  const canDelete = ["SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL"].includes(user?.role ?? "");

  const load = useCallback(async () => {
    const res = await fetch("/api/notices", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setNotices(data.notices);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast(t.common.saved);
      setOpen(false);
      setForm({ title: "", titleNp: "", content: "", contentNp: "", audience: "ALL", priority: "NORMAL" });
      load();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/notices?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Notice removed");
      load();
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.notices.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.notices.subtitle}</p>
        </div>
        {canPost && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.notices.postNotice}
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {notices.map((n) => (
          <Card
            key={n.id}
            className={`p-5 ${n.isTrialAlert ? "border-amber-300 bg-amber-50/60" : ""}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {n.isTrialAlert ? (
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                ) : (
                  <Bell className="h-4 w-4 text-primary shrink-0" />
                )}
                <h3 className="font-bold text-base text-foreground">
                  {locale === "np" && n.titleNp ? n.titleNp : n.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={n.priority === "URGENT" ? "destructive" : n.priority === "HIGH" ? "warning" : "secondary"}>
                  {n.priority}
                </Badge>
                <Badge variant="outline">{n.audience}</Badge>
                {canDelete && (
                  <button type="button" onClick={() => handleDelete(n.id)} className="text-muted-foreground hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2.5 text-sm text-foreground/85 leading-relaxed">
              {locale === "np" && n.contentNp ? n.contentNp : n.content}
            </p>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{n.createdBy}</span>
              <span>{formatDate(n.createdAt)}</span>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t.notices.postNotice}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div><Label>Title (EN) *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" /></div>
          <div><Label>Title (NP)</Label><Input value={form.titleNp} onChange={(e) => setForm({ ...form, titleNp: e.target.value })} className="mt-1" /></div>
          <div><Label>Message (EN) *</Label><Textarea required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="mt-1" /></div>
          <div><Label>Message (NP)</Label><Textarea value={form.contentNp} onChange={(e) => setForm({ ...form, contentNp: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.notices.audience}</Label>
              <Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="mt-1">
                <option value="ALL">All</option>
                <option value="PARENTS">Parents</option>
                <option value="STUDENTS">Students</option>
                <option value="TEACHERS">Teachers</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </div>
            <div>
              <Label>{t.notices.priority}</Label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1">
                <option value="NORMAL">{t.notices.normal}</option>
                <option value="HIGH">{t.notices.high}</option>
                <option value="URGENT">{t.notices.urgent}</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end"><Button type="submit">{t.common.submit}</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
