"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getDict, type Locale, type CalendarMode, type TranslationDict } from "@/lib/i18n";
import { formatAppDate } from "@/lib/bs-calendar";

export interface ClientUser {
  id: string;
  schoolId: string | null;
  name: string;
  nameNp: string;
  email: string;
  role:
    | "SUPER_ADMIN"
    | "SCHOOL_ADMIN"
    | "PRINCIPAL"
    | "ACCOUNTANT"
    | "TEACHER"
    | "STUDENT"
    | "PARENT";
  preferredLanguage: Locale;
  preferredCalendar: CalendarMode;
  phone: string;
}

export interface ClientSchool {
  id: string;
  name: string;
  nameNp: string;
  slug: string;
  district: string;
  address: string;
  phone: string;
  email: string;
  establishedBs: string;
  subscriptionStatus: "TRIAL" | "ACTIVE" | "EXPIRED" | "CANCELLED";
  plan: string;
  trialEndsAt: string;
  subscriptionEndsAt: string | null;
  daysRemaining: number;
  isAccessRestricted: boolean;
}

interface AppContextValue {
  user: ClientUser | null;
  school: ClientSchool | null;
  loading: boolean;
  locale: Locale;
  calendar: CalendarMode;
  t: TranslationDict;
  setLocale: (loc: Locale) => Promise<void>;
  setCalendar: (cal: CalendarMode) => Promise<void>;
  refreshAuth: () => Promise<void>;
  formatDate: (date: string | Date | null | undefined) => string;
  toast: (message: string, variant?: "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [school, setSchool] = useState<ClientSchool | null>(null);
  const [loading, setLoading] = useState(true);
  const [locale, setLocaleState] = useState<Locale>("en");
  const [calendar, setCalendarState] = useState<CalendarMode>("BS");
  const [toastMsg, setToastMsg] = useState<{ text: string; variant: "success" | "error" } | null>(null);

  const toast = useCallback((text: string, variant: "success" | "error" = "success") => {
    setToastMsg({ text, variant });
    setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setSchool(data.school);
        if (data.user?.preferredLanguage) {
          setLocaleState(data.user.preferredLanguage === "np" ? "np" : "en");
        }
        if (data.user?.preferredCalendar) {
          setCalendarState(data.user.preferredCalendar === "AD" ? "AD" : "BS");
        }
      } else {
        setUser(null);
        setSchool(null);
      }
    } catch {
      setUser(null);
      setSchool(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedLoc = localStorage.getItem("shikshahub_locale");
      const savedCal = localStorage.getItem("shikshahub_calendar");
      if (savedLoc === "np" || savedLoc === "en") setLocaleState(savedLoc);
      if (savedCal === "BS" || savedCal === "AD") setCalendarState(savedCal);
    } catch {
      // ignore
    }
    refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    document.documentElement.lang = locale === "np" ? "ne" : "en";
  }, [locale]);

  const setLocale = useCallback(
    async (loc: Locale) => {
      setLocaleState(loc);
      try {
        localStorage.setItem("shikshahub_locale", loc);
      } catch {
        // ignore
      }
      if (user) {
        await fetch("/api/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredLanguage: loc }),
        });
      }
    },
    [user]
  );

  const setCalendar = useCallback(
    async (cal: CalendarMode) => {
      setCalendarState(cal);
      try {
        localStorage.setItem("shikshahub_calendar", cal);
      } catch {
        // ignore
      }
      if (user) {
        await fetch("/api/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredCalendar: cal }),
        });
      }
    },
    [user]
  );

  const formatDate = useCallback(
    (date: string | Date | null | undefined) => formatAppDate(date, locale, calendar),
    [locale, calendar]
  );

  const t = getDict(locale);

  return (
    <AppContext.Provider
      value={{
        user,
        school,
        loading,
        locale,
        calendar,
        t,
        setLocale,
        setCalendar,
        refreshAuth,
        formatDate,
        toast,
      }}
    >
      {children}
      {toastMsg && (
        <div
          className={`fixed bottom-5 right-5 z-[100] rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-all no-print ${
            toastMsg.variant === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toastMsg.text}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
