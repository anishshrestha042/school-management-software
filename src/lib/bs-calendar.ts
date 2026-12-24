import { toNepaliDigits } from "./utils";

/**
 * Bikram Sambat (BS) <-> Gregorian (AD) Calendar Converter
 * Accurate month day-count lookup table for BS 2070 through BS 2090 (2013–2034 AD).
 * Anchor: BS 2070-01-01 = AD 2013-04-14 (UTC).
 */
const BS_MONTH_DAYS: Record<number, number[]> = {
  2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2071: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2072: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2074: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2089: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
};

export const BS_MONTHS_EN = [
  "Baishakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

export const BS_MONTHS_NP = [
  "बैशाख",
  "जेठ",
  "असार",
  "श्रावण",
  "भदौ",
  "आश्विन",
  "कार्तिक",
  "मंसिर",
  "पौष",
  "माघ",
  "फाल्गुन",
  "चैत्र",
] as const;

export const AD_MONTHS_NP = [
  "जनवरी",
  "फेब्रुअरी",
  "मार्च",
  "अप्रिल",
  "मे",
  "जुन",
  "जुलाई",
  "अगस्ट",
  "सेप्टेम्बर",
  "अक्टोबर",
  "नोभेम्बर",
  "डिसेम्बर",
] as const;

export const AD_MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const WEEKDAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const WEEKDAYS_NP = [
  "आइतबार",
  "सोमबार",
  "मंगलबार",
  "बुधबार",
  "बिहिबार",
  "शुक्रबार",
  "शनिबार",
] as const;

export interface BSDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..32
  monthNameEn: string;
  monthNameNp: string;
  weekdayEn: string;
  weekdayNp: string;
}

const ANCHOR_UTC_MS = Date.UTC(2013, 3, 14); // 2013-04-14 = BS 2070-01-01
const MS_PER_DAY = 86_400_000;

export function adToBS(dateInput: Date | string): BSDate {
  const d =
    typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
      ? (() => {
          const [y, m, day] = dateInput.split("-").map(Number);
          return new Date(Date.UTC(y, m - 1, day));
        })()
      : new Date(dateInput);

  const utcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const weekday = new Date(utcMs).getUTCDay();
  let diffDays = Math.floor((utcMs - ANCHOR_UTC_MS) / MS_PER_DAY);

  // Fallback for dates outside table range: approximate +56y 8m 17d
  if (diffDays < 0 || diffDays > 7700) {
    const approxYear = d.getUTCFullYear() + 57;
    const approxMonth = ((d.getUTCMonth() + 8) % 12) + 1;
    const approxDay = Math.min(28, d.getUTCDate());
    return {
      year: approxYear,
      month: approxMonth,
      day: approxDay,
      monthNameEn: BS_MONTHS_EN[approxMonth - 1],
      monthNameNp: BS_MONTHS_NP[approxMonth - 1],
      weekdayEn: WEEKDAYS_EN[weekday],
      weekdayNp: WEEKDAYS_NP[weekday],
    };
  }

  for (let year = 2070; year <= 2090; year++) {
    const months = BS_MONTH_DAYS[year];
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const daysInMonth = months[mIdx];
      if (diffDays < daysInMonth) {
        return {
          year,
          month: mIdx + 1,
          day: diffDays + 1,
          monthNameEn: BS_MONTHS_EN[mIdx],
          monthNameNp: BS_MONTHS_NP[mIdx],
          weekdayEn: WEEKDAYS_EN[weekday],
          weekdayNp: WEEKDAYS_NP[weekday],
        };
      }
      diffDays -= daysInMonth;
    }
  }

  return {
    year: 2083,
    month: 1,
    day: 1,
    monthNameEn: BS_MONTHS_EN[0],
    monthNameNp: BS_MONTHS_NP[0],
    weekdayEn: WEEKDAYS_EN[weekday],
    weekdayNp: WEEKDAYS_NP[weekday],
  };
}

export function bsToAD(year: number, month: number, day: number): Date {
  let totalDays = 0;
  for (let y = 2070; y < year; y++) {
    const months = BS_MONTH_DAYS[y];
    if (!months) break;
    totalDays += months.reduce((a, b) => a + b, 0);
  }
  const targetMonths = BS_MONTH_DAYS[year];
  if (targetMonths) {
    for (let m = 0; m < month - 1; m++) {
      totalDays += targetMonths[m];
    }
  }
  totalDays += day - 1;
  return new Date(ANCHOR_UTC_MS + totalDays * MS_PER_DAY);
}

export function formatBSDate(
  dateInput: Date | string | null | undefined,
  locale: "en" | "np" = "en",
  style: "short" | "long" | "full" = "long"
): string {
  if (!dateInput) return "-";
  const bs = adToBS(dateInput);
  if (style === "short") {
    const m = String(bs.month).padStart(2, "0");
    const d = String(bs.day).padStart(2, "0");
    const raw = `${bs.year}-${m}-${d}`;
    return locale === "np" ? `${toNepaliDigits(raw)} वि.सं.` : `${raw} BS`;
  }
  if (style === "full") {
    if (locale === "np") {
      return `${bs.weekdayNp}, ${toNepaliDigits(bs.day)} ${bs.monthNameNp} ${toNepaliDigits(bs.year)} वि.सं.`;
    }
    return `${bs.weekdayEn}, ${bs.monthNameEn} ${bs.day}, ${bs.year} BS`;
  }
  if (locale === "np") {
    return `${toNepaliDigits(bs.day)} ${bs.monthNameNp} ${toNepaliDigits(bs.year)}`;
  }
  return `${bs.monthNameEn} ${bs.day}, ${bs.year} BS`;
}

export function formatADDate(
  dateInput: Date | string | null | undefined,
  locale: "en" | "np" = "en"
): string {
  if (!dateInput) return "-";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const year = d.getFullYear();
  const monthIdx = d.getMonth();
  const day = d.getDate();
  if (locale === "np") {
    return `${toNepaliDigits(day)} ${AD_MONTHS_NP[monthIdx]} ${toNepaliDigits(year)}`;
  }
  return `${AD_MONTHS_EN[monthIdx]} ${day}, ${year}`;
}

export function formatAppDate(
  dateInput: Date | string | null | undefined,
  locale: "en" | "np" = "en",
  calendar: "BS" | "AD" = "BS"
): string {
  if (!dateInput) return "-";
  if (calendar === "BS") return formatBSDate(dateInput, locale, "long");
  return formatADDate(dateInput, locale);
}

export function getBSMonthYearLabel(
  year: number,
  month: number,
  locale: "en" | "np"
): string {
  const mIdx = Math.max(0, Math.min(11, month - 1));
  if (locale === "np") {
    return `${BS_MONTHS_NP[mIdx]} ${toNepaliDigits(year)}`;
  }
  return `${BS_MONTHS_EN[mIdx]} ${year} BS`;
}

export function getCurrentBSYear(): number {
  return adToBS(new Date()).year;
}
