import { en, type TranslationDict } from "./en";
import { np } from "./np";

export type Locale = "en" | "np";
export type CalendarMode = "BS" | "AD";

const dicts: Record<Locale, TranslationDict> = { en, np };

export function getDict(locale: Locale = "en"): TranslationDict {
  return dicts[locale] ?? en;
}

export type { TranslationDict };
