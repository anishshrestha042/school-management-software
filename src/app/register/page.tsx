"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function RegisterPage() {
  const { t, refreshAuth, toast } = useApp();
  const router = useRouter();
  const [form, setForm] = useState({
    schoolName: "",
    schoolNameNp: "",
    district: "Kathmandu",
    phone: "",
    adminName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setSubmitting(false);
        return;
      }
      await refreshAuth();
      toast("7-day free trial started!");
      router.push("/dashboard");
    } catch {
      setError(t.common.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg p-6 sm:p-8">
        <Link href="/" className="flex items-center gap-2 mb-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm">{t.brand}</span>
        </Link>

        <h1 className="text-xl font-bold tracking-tight">{t.auth.registerTitle}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t.auth.registerSubtitle}</p>

        <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> 7-day free trial
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> No card required
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Isolated school database
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.auth.schoolName}</Label>
              <Input
                required
                placeholder="Sagarmatha Academy"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>{t.auth.schoolNameNp}</Label>
              <Input
                placeholder="सगरमाथा एकेडेमी"
                value={form.schoolNameNp}
                onChange={(e) => setForm({ ...form, schoolNameNp: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.auth.schoolCity}</Label>
              <Input
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>{t.common.phone}</Label>
              <Input
                placeholder="+977-98XXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label>{t.auth.adminName}</Label>
            <Input
              required
              placeholder="Sita Sharma"
              value={form.adminName}
              onChange={(e) => setForm({ ...form, adminName: e.target.value })}
              className="mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.auth.emailLabel}</Label>
              <Input
                type="email"
                required
                placeholder="admin@school.edu.np"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>{t.auth.passwordLabel}</Label>
              <Input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? t.common.loading : t.auth.startTrial}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          {t.auth.hasAccount}{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            {t.auth.loginLink}
          </Link>
        </p>
      </Card>
    </div>
  );
}
