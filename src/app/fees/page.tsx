"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Printer, Banknote, Wallet, AlertCircle, TrendingDown, Scale } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/components/providers/app-provider";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { formatNPR, getTodayISO } from "@/lib/utils";

interface InvoiceRow {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  studentNameNp: string;
  admissionNo: string;
  className: string;
  guardianName: string;
  feeType: string;
  title: string;
  titleNp: string;
  amountNpr: number;
  discountNpr: number;
  totalNpr: number;
  paidNpr: number;
  balanceNpr: number;
  status: "PAID" | "PARTIAL" | "PENDING" | "OVERDUE";
  dueDate: string;
  paidDate: string | null;
  paymentMethod: string;
  notes: string;
}

export default function FeesPage() {
  const { user, school, locale, t, formatDate, toast } = useApp();
  const [tab, setTab] = useState("invoices");
  const [data, setData] = useState<{
    summary: { totalBilled: number; totalCollected: number; totalOutstanding: number; totalExpenses: number; netBalance: number };
    invoices: InvoiceRow[];
    structures: { id: string; className: string; feeType: string; title: string; titleNp: string; amountNpr: number; frequency: string }[];
    expenses: { id: string; title: string; category: string; amountNpr: number; date: string; notes: string }[];
    students: { id: string; fullName: string; admissionNo: string }[];
    classes: { id: string; name: string }[];
  }>({
    summary: { totalBilled: 0, totalCollected: 0, totalOutstanding: 0, totalExpenses: 0, netBalance: 0 },
    invoices: [],
    structures: [],
    expenses: [],
    students: [],
    classes: [],
  });

  const [modalKind, setModalKind] = useState<"invoice" | "structure" | "expense" | null>(null);
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);
  const [printInvoice, setPrintInvoice] = useState<InvoiceRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("ESEWA");

  const [invForm, setInvForm] = useState({ studentId: "", feeType: "TUITION", title: "Poush 2083 Tuition Fee", titleNp: "पौष २०८३ शिक्षण शुल्क", amountNpr: "4500", discountNpr: "0", dueDate: getTodayISO(), notes: "" });
  const [strForm, setStrForm] = useState({ classId: "", feeType: "TUITION", title: "", titleNp: "", amountNpr: "4000", frequency: "Monthly" });
  const [expForm, setExpForm] = useState({ title: "", category: "Utilities", amountNpr: "", date: getTodayISO(), notes: "" });

  const canManage = ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT"].includes(user?.role ?? "");

  const load = useCallback(async () => {
    const res = await fetch("/api/fees", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (json.students.length > 0 && !invForm.studentId) {
        setInvForm((p) => ({ ...p, studentId: json.students[0].id }));
      }
    }
  }, [invForm.studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const submitPost = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/fees", {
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

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const res = await fetch("/api/fees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: payInvoice.id,
        payAmountNpr: Number(payAmount),
        paymentMethod: payMethod,
      }),
    });
    if (res.ok) {
      toast("Payment recorded!");
      setPayInvoice(null);
      load();
    } else {
      toast(t.common.error, "error");
    }
  };

  const outstandingInvoices = data.invoices.filter((i) => i.balanceNpr > 0);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.fees.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t.fees.subtitle}</p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            {tab === "invoices" && <Button onClick={() => setModalKind("invoice")}><Plus className="h-4 w-4" />{t.fees.createInvoice}</Button>}
            {tab === "structure" && <Button onClick={() => setModalKind("structure")}><Plus className="h-4 w-4" />{t.fees.addFeeHead}</Button>}
            {tab === "expenses" && <Button onClick={() => setModalKind("expense")}><Plus className="h-4 w-4" />{t.fees.addExpense}</Button>}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6 no-print">
        <StatCard label={t.fees.totalIncome} value={formatNPR(data.summary.totalCollected, locale)} icon={<Wallet className="h-5 w-5" />} tone="emerald" />
        <StatCard label={t.dashboard.outstandingFees} value={formatNPR(data.summary.totalOutstanding, locale)} icon={<AlertCircle className="h-5 w-5" />} tone="rose" />
        {canManage && (
          <>
            <StatCard label={t.fees.totalExpense} value={formatNPR(data.summary.totalExpenses, locale)} icon={<TrendingDown className="h-5 w-5" />} tone="amber" />
            <StatCard label={t.fees.netBalance} value={formatNPR(data.summary.netBalance, locale)} icon={<Scale className="h-5 w-5" />} tone="primary" />
          </>
        )}
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        className="mb-5 no-print"
        tabs={[
          { key: "invoices", label: t.fees.invoices, badge: data.invoices.length },
          { key: "reports", label: t.fees.reports, badge: outstandingInvoices.length },
          ...(canManage ? [{ key: "structure", label: t.fees.structure, badge: data.structures.length }] : []),
          ...(canManage ? [{ key: "expenses", label: t.fees.expenses, badge: data.expenses.length }] : []),
        ]}
      />

      {(tab === "invoices" || tab === "reports") && (
        <Card className="no-print">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.fees.invoiceNo}</th>
                  <th className="py-3 px-4 font-medium">{t.students.fullName}</th>
                  <th className="py-3 px-4 font-medium">{t.fees.feeType}</th>
                  <th className="py-3 px-4 font-medium">{t.fees.totalAmount}</th>
                  <th className="py-3 px-4 font-medium">{t.fees.balanceDue}</th>
                  <th className="py-3 px-4 font-medium">{t.common.status}</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(tab === "reports" ? outstandingInvoices : data.invoices).map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-4 font-mono text-xs">{inv.invoiceNo}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{locale === "np" && inv.studentNameNp ? inv.studentNameNp : inv.studentName}</p>
                      <p className="text-[11px] text-muted-foreground">{inv.className} • {inv.admissionNo}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium">{locale === "np" && inv.titleNp ? inv.titleNp : inv.title}</p>
                      {inv.discountNpr > 0 && (
                        <p className="text-[10px] text-emerald-700">Discount: {formatNPR(inv.discountNpr, locale)}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium">{formatNPR(inv.totalNpr, locale)}</td>
                    <td className="py-3 px-4 font-semibold text-rose-700">{formatNPR(inv.balanceNpr, locale)}</td>
                    <td className="py-3 px-4">
                      <Badge variant={inv.status === "PAID" ? "success" : inv.status === "PARTIAL" ? "info" : inv.status === "OVERDUE" ? "destructive" : "warning"}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-1.5">
                        {canManage && inv.balanceNpr > 0 && (
                          <Button size="sm" variant="success" onClick={() => { setPayInvoice(inv); setPayAmount(String(inv.balanceNpr)); }}>
                            <Banknote className="h-3.5 w-3.5" /> Pay
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setPrintInvoice(inv)}>
                          <Printer className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "structure" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.structures.map((st) => (
            <Card key={st.id} className="p-5">
              <div className="flex justify-between items-start">
                <Badge variant="info">{st.feeType}</Badge>
                <span className="text-xs text-muted-foreground">{st.frequency}</span>
              </div>
              <h3 className="mt-3 font-bold text-sm">{locale === "np" && st.titleNp ? st.titleNp : st.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{st.className}</p>
              <p className="mt-3 text-xl font-bold text-primary">{formatNPR(st.amountNpr, locale)}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "expenses" && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="py-3 px-4 font-medium">{t.common.description}</th>
                  <th className="py-3 px-4 font-medium">{t.fees.expenseCategory}</th>
                  <th className="py-3 px-4 font-medium">{t.common.amount}</th>
                  <th className="py-3 px-4 font-medium">{t.common.date}</th>
                  <th className="py-3 px-4 font-medium">{t.common.notes}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 px-4 font-semibold">{ex.title}</td>
                    <td className="py-3 px-4"><Badge variant="secondary">{ex.category}</Badge></td>
                    <td className="py-3 px-4 font-semibold text-rose-700">{formatNPR(ex.amountNpr, locale)}</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{formatDate(ex.date)}</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{ex.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <Modal open={modalKind === "invoice"} onClose={() => setModalKind(null)} title={t.fees.createInvoice}>
        <form onSubmit={(e) => { e.preventDefault(); submitPost({ kind: "invoice", ...invForm }); }} className="space-y-3">
          <div>
            <Label>Student *</Label>
            <Select required value={invForm.studentId} onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })} className="mt-1">
              {data.students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.fees.feeType}</Label>
              <Select value={invForm.feeType} onChange={(e) => setInvForm({ ...invForm, feeType: e.target.value })} className="mt-1">
                <option value="TUITION">{t.fees.tuition}</option>
                <option value="ADMISSION">{t.fees.admission}</option>
                <option value="EXAM">{t.fees.exam}</option>
                <option value="TRANSPORT">{t.fees.transport}</option>
                <option value="OTHER">{t.fees.other}</option>
              </Select>
            </div>
            <div><Label>{t.fees.dueDate}</Label><Input type="date" required value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>Title *</Label><Input required value={invForm.title} onChange={(e) => setInvForm({ ...invForm, title: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.common.amount} (NPR)</Label><Input type="number" required value={invForm.amountNpr} onChange={(e) => setInvForm({ ...invForm, amountNpr: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.fees.discount} (NPR)</Label><Input type="number" value={invForm.discountNpr} onChange={(e) => setInvForm({ ...invForm, discountNpr: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "structure"} onClose={() => setModalKind(null)} title={t.fees.addFeeHead}>
        <form onSubmit={(e) => { e.preventDefault(); submitPost({ kind: "structure", ...strForm }); }} className="space-y-3">
          <div><Label>Title *</Label><Input required value={strForm.title} onChange={(e) => setStrForm({ ...strForm, title: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.fees.feeType}</Label>
              <Select value={strForm.feeType} onChange={(e) => setStrForm({ ...strForm, feeType: e.target.value })} className="mt-1">
                <option value="TUITION">{t.fees.tuition}</option>
                <option value="ADMISSION">{t.fees.admission}</option>
                <option value="EXAM">{t.fees.exam}</option>
                <option value="TRANSPORT">{t.fees.transport}</option>
                <option value="OTHER">{t.fees.other}</option>
              </Select>
            </div>
            <div><Label>{t.common.amount} (NPR)</Label><Input type="number" required value={strForm.amountNpr} onChange={(e) => setStrForm({ ...strForm, amountNpr: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "expense"} onClose={() => setModalKind(null)} title={t.fees.addExpense}>
        <form onSubmit={(e) => { e.preventDefault(); submitPost({ kind: "expense", ...expForm }); }} className="space-y-3">
          <div><Label>{t.common.description} *</Label><Input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t.fees.expenseCategory}</Label><Input value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="mt-1" /></div>
            <div><Label>{t.common.amount} (NPR)</Label><Input type="number" required value={expForm.amountNpr} onChange={(e) => setExpForm({ ...expForm, amountNpr: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>{t.common.date}</Label><Input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="mt-1" /></div>
          <div className="flex justify-end"><Button type="submit">{t.common.save}</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(payInvoice)} onClose={() => setPayInvoice(null)} title={t.fees.recordPayment}>
        <form onSubmit={submitPayment} className="space-y-4">
          <p className="text-sm">
            {payInvoice?.invoiceNo} — {payInvoice?.studentName} ({t.fees.balanceDue}: <strong>{formatNPR(payInvoice?.balanceNpr ?? 0, locale)}</strong>)
          </p>
          <div><Label>Payment Amount (NPR)</Label><Input type="number" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="mt-1" /></div>
          <div>
            <Label>{t.fees.paymentMethod}</Label>
            <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="mt-1">
              <option value="CASH">{t.fees.cash}</option>
              <option value="BANK">{t.fees.bank}</option>
              <option value="ESEWA">{t.fees.esewa}</option>
              <option value="KHALTI">{t.fees.khalti}</option>
              <option value="STRIPE">{t.fees.stripe}</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPayInvoice(null)}>{t.common.cancel}</Button>
            <Button type="submit" variant="success">{t.common.confirm}</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice / Receipt */}
      {printInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="w-full max-w-lg">
            <div className="print-area rounded-xl border border-border bg-card p-6 shadow-2xl">
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <h2 className="text-lg font-bold text-primary">
                    {locale === "np" && school?.nameNp ? school.nameNp : school?.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">{school?.address} • {school?.phone}</p>
                </div>
                <div className="text-right">
                  <Badge variant={printInvoice.status === "PAID" ? "success" : "warning"}>{printInvoice.status}</Badge>
                  <p className="mt-1 font-mono text-xs font-semibold">{printInvoice.invoiceNo}</p>
                </div>
              </div>
              <h3 className="text-center text-sm font-bold tracking-widest py-3 uppercase">{t.fees.invoiceTitle}</h3>
              <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 rounded-lg p-3 mb-4">
                <div><span className="text-muted-foreground">{t.students.fullName}:</span> <strong>{printInvoice.studentName}</strong></div>
                <div><span className="text-muted-foreground">{t.students.admissionNo}:</span> <strong>{printInvoice.admissionNo}</strong></div>
                <div><span className="text-muted-foreground">{t.common.class}:</span> {printInvoice.className}</div>
                <div><span className="text-muted-foreground">{t.fees.dueDate}:</span> {formatDate(printInvoice.dueDate)}</div>
              </div>
              <table className="w-full text-sm border-y">
                <tbody>
                  <tr><td className="py-2">{locale === "np" && printInvoice.titleNp ? printInvoice.titleNp : printInvoice.title}</td><td className="py-2 text-right">{formatNPR(printInvoice.amountNpr, locale)}</td></tr>
                  {printInvoice.discountNpr > 0 && (
                    <tr className="text-emerald-700"><td className="py-1.5">{t.fees.discount}</td><td className="py-1.5 text-right">- {formatNPR(printInvoice.discountNpr, locale)}</td></tr>
                  )}
                  <tr className="font-bold border-t"><td className="py-2">{t.fees.totalAmount}</td><td className="py-2 text-right">{formatNPR(printInvoice.totalNpr, locale)}</td></tr>
                  <tr><td className="py-1.5">{t.fees.paidAmount} ({printInvoice.paymentMethod})</td><td className="py-1.5 text-right text-emerald-700">{formatNPR(printInvoice.paidNpr, locale)}</td></tr>
                  <tr className="font-bold text-rose-700"><td className="py-2">{t.fees.balanceDue}</td><td className="py-2 text-right">{formatNPR(printInvoice.balanceNpr, locale)}</td></tr>
                </tbody>
              </table>
              <div className="mt-6 flex justify-between text-[11px] text-muted-foreground">
                <span>Issued: {formatDate(new Date())}</span>
                <span className="font-semibold text-foreground">Accountant Signature</span>
              </div>
            </div>
            <div className="mt-3 flex justify-center gap-2 no-print">
              <Button onClick={() => window.print()}><Printer className="h-4 w-4" />{t.fees.printInvoice}</Button>
              <Button variant="outline" className="bg-card" onClick={() => setPrintInvoice(null)}>{t.common.close}</Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
