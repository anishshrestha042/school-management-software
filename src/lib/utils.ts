import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNPR(amount: number | string, locale: "en" | "np" = "en"): string {
  const num = Number(amount) || 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
  if (locale === "np") {
    return `रू ${toNepaliDigits(formatted)}`;
  }
  return `NPR ${formatted}`;
}

export function formatUSD(amount: number | string, locale: "en" | "np" = "en"): string {
  const num = Number(amount) || 0;
  const formatted = num.toFixed(num % 1 === 0 ? 0 : 2);
  if (locale === "np") {
    return `$${toNepaliDigits(formatted)}`;
  }
  return `$${formatted}`;
}

const NEPALI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function toNepaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

export function localizeNumber(value: string | number, locale: "en" | "np"): string {
  return locale === "np" ? toNepaliDigits(value) : String(value);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysUntil(dateInput: Date | string | null | undefined): number {
  if (!dateInput) return 0;
  const target = new Date(dateInput);
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function isExpiredDate(dateInput: Date | string | null | undefined): boolean {
  if (!dateInput) return true;
  return new Date(dateInput).getTime() < Date.now();
}
