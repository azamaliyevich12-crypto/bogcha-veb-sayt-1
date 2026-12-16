import type { Locale } from "@/i18n/routing";

export type Lang = "UZ" | "RU" | "EN";

export const toLang = (locale: Locale): Lang => locale.toUpperCase() as Lang;
export const toLocale = (lang: Lang): Locale => lang.toLowerCase() as Locale;

const suffix = { uz: "Uz", ru: "Ru", en: "En" } as const;

/** `pick(row, "name", "ru")` → row.nameRu */
export function pick<T extends object>(row: T, field: string, locale: Locale): string {
  return String((row as Record<string, unknown>)[`${field}${suffix[locale]}`] ?? "");
}

export function pickList<T extends object>(row: T, field: string, locale: Locale): string[] {
  const value = (row as Record<string, unknown>)[`${field}${suffix[locale]}`];
  return Array.isArray(value) ? value.map(String) : [];
}

/** 3900000 → "3 900 000 so‘m" / "3 900 000 сум" / "3,900,000 UZS" */
export function formatFee(amount: number, locale: Locale): string {
  const currency = { uz: "so‘m", ru: "сум", en: "UZS" }[locale];
  const number =
    locale === "en"
      ? amount.toLocaleString("en-US")
      : amount.toLocaleString("ru-RU").replace(/ | /g, " ");
  return `${number} ${currency}`;
}
