"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  BookOpen,
  CalendarCheck,
  Wallet,
  GraduationCap,
  NotebookPen,
  Bell,
  CreditCard,
  Settings,
  Building2,
  LogOut,
  Menu,
  X,
  Globe,
  Calendar,
  AlertTriangle,
  Lock,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { cn, getInitials, localizeNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBSDate } from "@/lib/bs-calendar";

interface NavItem {
  href: string;
  labelKey: keyof ReturnType<typeof useApp>["t"]["nav"];
  icon: React.ReactNode;
  roles: string[];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, school, loading, locale, calendar, t, setLocale, setCalendar, refreshAuth } =
    useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("shikshahub_theme");
      if (saved === "dark") {
        document.documentElement.classList.add("dark");
        setDarkMode(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("shikshahub_theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  const allNavItems: NavItem[] = [
    { href: "/dashboard", labelKey: "dashboard", icon: <LayoutDashboard className="h-4 w-4" />, roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/super-admin", labelKey: "schools", icon: <Building2 className="h-4 w-4" />, roles: ["SUPER_ADMIN"] },
    { href: "/students", labelKey: "students", icon: <Users className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "ACCOUNTANT", "PARENT", "STUDENT"] },
    { href: "/staff", labelKey: "staff", icon: <Briefcase className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER"] },
    { href: "/academics", labelKey: "academics", icon: <BookOpen className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/attendance", labelKey: "attendance", icon: <CalendarCheck className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/fees", labelKey: "fees", icon: <Wallet className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "STUDENT", "PARENT"] },
    { href: "/exams", labelKey: "exams", icon: <GraduationCap className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/homework", labelKey: "homework", icon: <NotebookPen className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/notices", labelKey: "notices", icon: <Bell className="h-4 w-4" />, roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER", "STUDENT", "PARENT"] },
    { href: "/subscription", labelKey: "subscription", icon: <CreditCard className="h-4 w-4" />, roles: ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"] },
    { href: "/settings", labelKey: "settings", icon: <Settings className="h-4 w-4" />, roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER", "STUDENT", "PARENT"] },
  ];
  const navItems = allNavItems.filter((item) => item.roles.includes(user.role));

  const isRestrictedPage =
    school?.isAccessRestricted &&
    !["/subscription", "/settings", "/notices", "/dashboard"].includes(pathname) &&
    user.role !== "SUPER_ADMIN";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAuth();
    router.replace("/login");
  };

  const todayBs = formatBSDate(new Date(), locale, "full");
  const displayName = locale === "np" && user.nameNp ? user.nameNp : user.name;
  const schoolDisplayName = school
    ? locale === "np" && school.nameNp
      ? school.nameNp
      : school.name
    : t.brand;

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-border bg-card transition-transform lg:translate-x-0 lg:static no-print",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-foreground truncate">{t.brand}</p>
              <p className="text-[11px] text-muted-foreground truncate">{schoolDisplayName}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.icon}
                <span className="truncate">{t.nav[item.labelKey]}</span>
              </Link>
            );
          })}
        </nav>

        {/* Trial / Plan Pill inside Sidebar */}
        {school && user.role !== "SUPER_ADMIN" && (
          <div className="mx-3 mb-3 rounded-lg border border-border bg-muted/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-foreground">
                {school.subscriptionStatus === "ACTIVE"
                  ? t.trial.activePlan
                  : school.subscriptionStatus === "TRIAL"
                  ? t.trial.bannerTitle
                  : t.trial.expiredTitle}
              </span>
              {school.subscriptionStatus === "ACTIVE" ? (
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {school.subscriptionStatus === "TRIAL"
                ? `${localizeNumber(school.daysRemaining, locale)} ${
                    school.daysRemaining === 1 ? t.trial.dayLeft : t.trial.daysLeft
                  }`
                : school.subscriptionStatus === "ACTIVE"
                ? `${localizeNumber(school.daysRemaining, locale)}d left`
                : t.trial.expiredDesc.slice(0, 48) + "..."}
            </p>
            {["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"].includes(user.role) && (
              <Link href="/subscription" className="mt-2 block">
                <Button size="sm" variant={school.subscriptionStatus === "ACTIVE" ? "outline" : "default"} className="w-full h-7 text-[11px]">
                  {school.subscriptionStatus === "ACTIVE" ? t.trial.manageBilling : t.trial.upgradeNow}
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* User Footer */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
              <p className="truncate text-[10px] text-muted-foreground">{t.roles[user.role]}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={t.nav.logout}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/90 backdrop-blur px-4 lg:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block min-w-0">
              <p className="text-xs font-medium text-muted-foreground truncate">{todayBs}</p>
            </div>
            <Badge variant="outline" className="hidden md:inline-flex">
              {t.roles[user.role]}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {/* BS / AD Calendar Toggle */}
            <div className="inline-flex items-center rounded-md border border-border bg-muted/60 p-0.5 text-xs">
              <Calendar className="mx-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <button
                type="button"
                onClick={() => setCalendar("BS")}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                  calendar === "BS" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.common.bsCalendar}
              </button>
              <button
                type="button"
                onClick={() => setCalendar("AD")}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                  calendar === "AD" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.common.adCalendar}
              </button>
            </div>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? "Switch to light theme" : "Switch to dark theme"}
              className="rounded-md border border-border bg-muted/60 p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {/* EN / नेपाली Language Switcher */}
            <div className="inline-flex items-center rounded-md border border-border bg-muted/60 p-0.5 text-xs">
              <Globe className="mx-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                  locale === "en" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("np")}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                  locale === "np" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                नेपाली
              </button>
            </div>
          </div>
        </header>

        {/* Trial Countdown Banner */}
        {school && school.subscriptionStatus === "TRIAL" && user.role !== "SUPER_ADMIN" && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border-b border-amber-200 px-4 lg:px-6 py-2 text-xs text-amber-900 no-print">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                <strong>{t.trial.bannerTitle}:</strong>{" "}
                {localizeNumber(school.daysRemaining, locale)}{" "}
                {school.daysRemaining === 1 ? t.trial.dayLeft : t.trial.daysLeft}.
              </span>
            </div>
            {["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"].includes(user.role) && (
              <Link href="/subscription">
                <Button size="sm" className="h-7 text-xs">
                  {t.trial.upgradeNow}
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* Expired Access Banner */}
        {school && school.isAccessRestricted && user.role !== "SUPER_ADMIN" && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border-b border-rose-200 px-4 lg:px-6 py-2.5 text-xs text-rose-900 no-print">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-rose-600 shrink-0" />
              <span>
                <strong>{t.trial.expiredTitle}:</strong> {t.trial.expiredDesc}
              </span>
            </div>
            {["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"].includes(user.role) && (
              <Link href="/subscription">
                <Button size="sm" variant="destructive" className="h-7 text-xs">
                  {t.trial.upgradeNow}
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 pb-24 lg:p-6 lg:pb-6 max-w-[1440px] w-full mx-auto">
          {isRestrictedPage ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 py-16 px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-4">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="text-xl font-bold text-foreground">{t.trial.expiredTitle}</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">{t.trial.expiredDesc}</p>
              <Link href="/subscription" className="mt-6">
                <Button size="lg">{t.trial.upgradeNow}</Button>
              </Link>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-border bg-card/95 backdrop-blur px-1 pt-1.5 pb-1.5 safe-bottom lg:hidden no-print">
          {navItems
            .filter((i) =>
              ["/dashboard", "/super-admin", "/students", "/attendance", "/fees", "/exams", "/notices"].includes(
                i.href
              )
            )
            .slice(0, 5)
            .map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.icon}
                  <span className="truncate max-w-[64px]">{t.nav[item.labelKey]}</span>
                </Link>
              );
            })}
        </nav>
      </div>
    </div>
  );
}
