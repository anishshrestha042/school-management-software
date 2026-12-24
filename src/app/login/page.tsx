"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, ArrowRight } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

const DEMO_ACCOUNTS = [
  { role: "SUPER_ADMIN", email: "super@shikshahub.np", tag: "Platform SaaS" },
  { role: "SCHOOL_ADMIN", email: "admin@everest.edu.np", tag: "Everest (Trial 5d)" },
  { role: "PRINCIPAL", email: "principal@everest.edu.np", tag: "Operations" },
  { role: "ACCOUNTANT", email: "accountant@everest.edu.np", tag: "Fees & Ledger" },
  { role: "TEACHER", email: "teacher@everest.edu.np", tag: "Classes & Marks" },
  { role: "STUDENT", email: "student@everest.edu.np", tag: "Aarav (Gr 10)" },
  { role: "PARENT", email: "parent@everest.edu.np", tag: "2 Children (NP)" },
  { role: "SCHOOL_ADMIN", email: "admin@annapurna.edu.np", tag: "Annapurna (Pro $15)" },
  { role: "SCHOOL_ADMIN", email: "admin@lumbini.edu.np", tag: "Lumbini (Expired)" },
] as const;

export default function LoginPage() {
  const { t, locale, setLocale, refreshAuth, toast } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("admin@everest.edu.np");
  const [password, setPassword] = useState("Demo@123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setSubmitting(true);
    setError("");
    try {
      let res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      if (res.status === 404) {
        res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginEmail, password: loginPass }),
        });
      }
      let data: { error?: string; user?: { role: string } } = {};
      try {
        data = await res.json();
      } catch {
        setError("Server returned an unexpected response. Please try again in a moment.");
        setSubmitting(false);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        setSubmitting(false);
        return;
      }
      await refreshAuth();
      toast(t.common.welcome);
      router.push(data.user?.role === "SUPER_ADMIN" ? "/super-admin" : "/dashboard");
    } catch {
      setError(t.common.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-4xl grid gap-6 md:grid-cols-2 items-start">
        {/* Login Form */}
        <Card className="p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="font-bold text-sm">{t.brand}</span>
            </Link>
            <div className="inline-flex rounded-md border border-border bg-muted/60 p-0.5">
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                  locale === "en" ? "bg-card shadow-sm" : "text-muted-foreground"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("np")}
                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                  locale === "np" ? "bg-card shadow-sm" : "text-muted-foreground"
                }`}
              >
                नेपाली
              </button>
            </div>
          </div>

          <h1 className="text-xl font-bold tracking-tight">{t.auth.loginTitle}</h1>
          <p className="mt-1 text-xs text-muted-foreground">{t.auth.loginSubtitle}</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <Label htmlFor="email">{t.auth.emailLabel}</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="password">{t.auth.passwordLabel}</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>
            {error && (
              <p className="rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? t.common.loading : t.auth.signIn}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t.auth.noAccount}{" "}
            <Link href="/register" className="font-semibold text-primary hover:underline">
              {t.auth.registerLink}
            </Link>
          </p>
        </Card>

        {/* Quick Demo Accounts */}
        <Card className="p-6">
          <h2 className="text-sm font-bold text-foreground">{t.auth.demoAccounts}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.auth.demoHint} • Password: <code className="rounded bg-muted px-1 py-0.5">Demo@123</code>
          </p>
          <div className="mt-4 grid gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Demo@123");
                  submitLogin(acc.email, "Demo@123");
                }}
                className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">{t.roles[acc.role]}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{acc.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {acc.tag}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
