import type { Locale } from "@/i18n/routing";

/** Saytning ochiq manzili (sitemap, canonical, OG rasm va JSON-LD uchun). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

export const OG_LOCALE: Record<Locale, string> = { uz: "uz_UZ", ru: "ru_RU", en: "en_US" };

export const THEME_COLOR = "#FF9F1C";

export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
