import "server-only";
import { createTranslator } from "next-intl";
import { cookies } from "next/headers";
import type en from "@/messages/admin/en.json";

/** Admin panel tili URL'da emas, cookie'da saqlanadi (sayt routing'iga aralashmaydi) */
export const ADMIN_LOCALES = ["uz", "ru", "en"] as const;
export type AdminLocale = (typeof ADMIN_LOCALES)[number];
export const ADMIN_LOCALE_COOKIE = "smartkids_admin_locale";
export const ADMIN_TIME_ZONE = "Asia/Tashkent";

export type AdminMessages = typeof en;

export async function getAdminLocale(): Promise<AdminLocale> {
  const value = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  return (ADMIN_LOCALES as readonly string[]).includes(value ?? "") ? (value as AdminLocale) : "uz";
}

export async function getAdminMessages(locale: AdminLocale): Promise<AdminMessages> {
  return (await import(`@/messages/admin/${locale}.json`)).default;
}

/** Server komponentlar va API uchun tarjimon */
export async function getAdminTranslator() {
  const locale = await getAdminLocale();
  const messages = await getAdminMessages(locale);
  return { locale, messages, t: createTranslator({ locale, messages, timeZone: ADMIN_TIME_ZONE }) };
}
