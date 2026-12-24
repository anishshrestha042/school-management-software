"use client";

import React from "react";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  Wallet,
  CalendarCheck,
  FileSpreadsheet,
  Globe,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  const { locale, setLocale, t, user } = useApp();

  const features = [
    {
      icon: <Users className="h-5 w-5 text-primary" />,
      title: locale === "np" ? "विद्यार्थी र परिचयपत्र" : "Students & ID Cards",
      desc:
        locale === "np"
          ? "भर्ना नम्बर, अभिभावक विवरण, पदोन्नति, स्थानान्तरण र प्रिन्ट गर्न मिल्ने विद्यार्थी परिचयपत्र।"
          : "Admission numbers, guardian profiles, promotions, transfers, and printable ID cards.",
    },
    {
      icon: <CalendarCheck className="h-5 w-5 text-emerald-600" />,
      title: locale === "np" ? "वि.सं. पात्रो र हाजिरी" : "BS Calendar & Attendance",
      desc:
        locale === "np"
          ? "दैनिक विद्यार्थी र शिक्षक हाजिरी, मासिक प्रतिवेदन र अनुपस्थित अभिभावकलाई सूचना।"
          : "Daily student & staff attendance in Bikram Sambat with automated parent alerts.",
    },
    {
      icon: <Wallet className="h-5 w-5 text-amber-600" />,
      title: locale === "np" ? "शुल्क, बिल र लेखा" : "Fees, Invoices & Accounting",
      desc:
        locale === "np"
          ? "शिक्षण, परीक्षा, यातायात शुल्क, छात्रवृत्ति, बाँकी प्रतिवेदन र प्रिन्ट गर्न मिल्ने रसिद।"
          : "Tuition, exam & transport fees, scholarships, expense tracking, and printable receipts.",
    },
    {
      icon: <FileSpreadsheet className="h-5 w-5 text-sky-600" />,
      title: locale === "np" ? "NEB/SEE GPA ग्रेडसिट" : "NEB / SEE GPA Marksheets",
      desc:
        locale === "np"
          ? "परीक्षा तालिका, अंक प्रविष्टि, स्वतः GPA गणना र अंग्रेजी/नेपाली ग्रेडसिट प्रिन्ट।"
          : "Automatic letter grade & GPA calculation with bilingual printable grade sheets.",
    },
    {
      icon: <Globe className="h-5 w-5 text-indigo-600" />,
      title: locale === "np" ? "द्विभाषी (EN + नेपाली)" : "Full EN & नेपाली Support",
      desc:
        locale === "np"
          ? "सबै मेनु, फारम, तालिका र प्रतिवेदन नेपाली युनिकोड फन्टमा सहज रूपमा उपलब्ध।"
          : "Per-user language preference with crisp Devanagari typography and BS/AD toggle.",
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-rose-600" />,
      title: locale === "np" ? "७ भूमिका र बहु-विद्यालय सुरक्षा" : "7 Roles & Tenant Isolation",
      desc:
        locale === "np"
          ? "सुपर एडमिन, प्रशासक, प्रधानाध्यापक, लेखापाल, शिक्षक, विद्यार्थी र अभिभावकका छुट्टै पोर्टल।"
          : "Isolated PostgreSQL data per school with dedicated dashboards for all 7 user roles.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-card/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">{t.brand}</span>
              <span className="ml-2 hidden rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 sm:inline-block">
                NEPAL SaaS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-muted/60 p-0.5">
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded px-2 py-1 text-[11px] font-medium ${
                  locale === "en" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("np")}
                className={`rounded px-2 py-1 text-[11px] font-medium ${
                  locale === "np" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                नेपाली
              </button>
            </div>
            {user ? (
              <Link href="/dashboard">
                <Button size="sm">
                  {t.nav.dashboard} <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    {t.auth.signIn}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">{t.landing.ctaPrimary}</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 text-center">
        <Badge variant="info" className="mb-5 px-3 py-1 text-xs">
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {t.landing.heroBadge}
        </Badge>
        <h1 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.15]">
          {t.landing.heroTitle}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground leading-relaxed">
          {t.landing.heroSubtitle}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/register">
            <Button size="lg" className="shadow-md">
              {t.landing.ctaPrimary} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              {t.landing.ctaSecondary}
            </Button>
          </Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">{t.auth.trialNote}</p>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight mb-8">
          {t.landing.featuresHeading}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Card key={i} className="p-6 hover:border-primary/30 transition-colors">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted mb-4">
                {f.icon}
              </div>
              <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight">{t.landing.pricingTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.landing.pricingSubtitle}</p>
        </div>
        <Card className="mx-auto max-w-md p-7 border-primary/30 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">{t.subscription.proPlan}</h3>
              <p className="text-xs text-muted-foreground">7-day free trial included</p>
            </div>
            <Badge variant="success">Popular</Badge>
          </div>
          <div className="mt-5 flex items-baseline gap-1">
            <span className="text-4xl font-bold tracking-tight">$15</span>
            <span className="text-sm text-muted-foreground">{t.landing.perMonth}</span>
          </div>
          <ul className="mt-6 space-y-2.5 text-sm text-foreground/90">
            {[
              "Unlimited students, teachers & classes",
              "English (EN) & Nepali (नेपाली) + Bikram Sambat",
              "All 7 role dashboards with isolated tenant data",
              "Fees, accounting, invoices & NEB/SEE GPA marksheets",
              "Stripe Checkout + eSewa / Khalti ready architecture",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link href="/register" className="mt-7 block">
            <Button className="w-full" size="lg">
              {t.landing.ctaPrimary}
            </Button>
          </Link>
        </Card>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © 2026 {t.brand} • Designed for Schools in Nepal (वि.सं. २०८३)
      </footer>
    </div>
  );
}
