import "server-only";
import { io } from "next/cache";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { requireDirector } from "./auth";
import { resolvePeriod, type PeriodKey } from "./period";

type Search = Record<string, string | string[] | undefined>;

/** Boshliq sahifalari uchun umumiy boshlanish: rol tekshiruvi, tarjimon, joriy vaqt va davr */
export async function directorPage(searchParams?: Promise<Search>, fallback: PeriodKey = "month") {
  const director = await requireDirector();
  const { t, locale } = await getAdminTranslator();
  const params = (await searchParams) ?? {};
  await io();
  const now = new Date();
  const period = resolvePeriod(params, now, fallback);
  const periodLabels = t.raw("director.period" as never) as Record<string, string>;
  return { director, t, locale, now, period, params, periodLabels };
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
