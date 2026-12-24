"use client";

import React, { useState, useEffect } from "react";
import { Globe, Calendar, Building2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function SettingsPage() {
  const { user, school, locale, calendar, setLocale, setCalendar, t, refreshAuth, toast } = useApp();
  const [schoolForm, setSchoolForm] = useState({
    name: "",
    nameNp: "",
    district: "",
    address: "",
    phone: "",
    establishedBs: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (school) {
      setSchoolForm({
        name: school.name,
        nameNp: school.nameNp,
        district: school.district,
        address: school.address,
        phone: school.phone,
        establishedBs: school.establishedBs,
      });
    }
  }, [school]);

  const canEditSchool = user?.role === "SCHOOL_ADMIN" || user?.role === "PRINCIPAL";

  const saveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ school: schoolForm }),
    });
    setSaving(false);
    if (res.ok) {
      toast(t.common.saved);
      await refreshAuth();
    } else {
      toast(t.common.error, "error");
    }
  };

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{t.settings.title}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t.settings.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.settings.preferences}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label className="flex items-center gap-1.5 mb-2">
                <Globe className="h-3.5 w-3.5" />
                {t.settings.preferredLanguage}
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={locale === "en" ? "default" : "outline"}
                  onClick={async () => {
                    await setLocale("en");
                    toast("Language switched to English");
                  }}
                >
                  English (EN)
                </Button>
                <Button
                  type="button"
                  variant={locale === "np" ? "default" : "outline"}
                  onClick={async () => {
                    await setLocale("np");
                    toast("भाषा नेपालीमा परिवर्तन गरियो");
                  }}
                >
                  नेपाली (NP)
                </Button>
              </div>
            </div>

            <div>
              <Label className="flex items-center gap-1.5 mb-2">
                <Calendar className="h-3.5 w-3.5" />
                {t.settings.preferredCalendar}
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={calendar === "BS" ? "default" : "outline"}
                  onClick={async () => {
                    await setCalendar("BS");
                    toast("Calendar set to Bikram Sambat (BS)");
                  }}
                >
                  Bikram Sambat (वि.सं.)
                </Button>
                <Button
                  type="button"
                  variant={calendar === "AD" ? "default" : "outline"}
                  onClick={async () => {
                    await setCalendar("AD");
                    toast("Calendar set to Gregorian (AD)");
                  }}
                >
                  Gregorian (AD)
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {school && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                {t.settings.schoolProfile}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSchool} className="space-y-3">
                <div>
                  <Label>{t.auth.schoolName}</Label>
                  <Input
                    disabled={!canEditSchool}
                    value={schoolForm.name}
                    onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t.auth.schoolNameNp}</Label>
                  <Input
                    disabled={!canEditSchool}
                    value={schoolForm.nameNp}
                    onChange={(e) => setSchoolForm({ ...schoolForm, nameNp: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>{t.auth.schoolCity}</Label>
                    <Input
                      disabled={!canEditSchool}
                      value={schoolForm.district}
                      onChange={(e) => setSchoolForm({ ...schoolForm, district: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Est. Year</Label>
                    <Input
                      disabled={!canEditSchool}
                      value={schoolForm.establishedBs}
                      onChange={(e) => setSchoolForm({ ...schoolForm, establishedBs: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label>{t.common.address}</Label>
                  <Input
                    disabled={!canEditSchool}
                    value={schoolForm.address}
                    onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t.common.phone}</Label>
                  <Input
                    disabled={!canEditSchool}
                    value={schoolForm.phone}
                    onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                    className="mt-1"
                  />
                </div>
                {canEditSchool && (
                  <Button type="submit" disabled={saving}>
                    {saving ? t.common.loading : t.common.save}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
