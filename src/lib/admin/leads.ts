import "server-only";
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { toLegacyUzbekLatin, toNewUzbekLatin } from "@/lib/uz-alphabet";
import { LEAD_STATUSES, type LeadStatus } from "./schemas";

export const LEADS_PAGE_SIZE = 30;
/** Bog'cha Toshkentda: "bugun" Toshkent vaqti bo'yicha hisoblanadi (UTC+5) */
export const TIME_ZONE = "Asia/Tashkent";
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

export type LeadFilters = {
  q: string;
  status: LeadStatus | "ALL" | "OPEN";
  lang: "UZ" | "RU" | "EN" | "ALL";
  source: "WEBSITE_FORM" | "AI_CHAT" | "TELEGRAM_BOT" | "ALL";
  /** Qayta qo'ng'iroq vaqti kelganlar */
  due: boolean;
  page: number;
};

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

const read = (sp: ParamSource, key: string) => {
  const v = sp instanceof URLSearchParams ? sp.get(key) : sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
};

export function parseLeadFilters(sp: ParamSource): LeadFilters {
  const status = read(sp, "status");
  const lang = read(sp, "lang");
  const source = read(sp, "source");
  return {
    q: read(sp, "q").trim().slice(0, 100),
    status: (LEAD_STATUSES as readonly string[]).includes(status) || status === "OPEN" ? (status as LeadFilters["status"]) : "ALL",
    lang: ["UZ", "RU", "EN"].includes(lang) ? (lang as LeadFilters["lang"]) : "ALL",
    source: ["WEBSITE_FORM", "AI_CHAT", "TELEGRAM_BOT"].includes(source) ? (source as LeadFilters["source"]) : "ALL",
    due: read(sp, "due") === "1",
    page: Math.max(1, Math.min(1000, Number.parseInt(read(sp, "page"), 10) || 1)),
  };
}

/** Ochiq arizalar: hali yakuniy holatga (qabul / rad) yetmaganlar */
export const OPEN_STATUSES: LeadStatus[] = ["NEW", "CALLED", "NO_ANSWER", "SCHEDULED"];

export async function leadWhere(f: LeadFilters, at?: Date): Promise<Prisma.LeadWhereInput> {
  // Cache Components: joriy vaqt har so'rovda o'qiladi (prerender'ga tushmaydi)
  await io();
  const now = at ?? new Date();
  const and: Prisma.LeadWhereInput[] = [];
  if (f.status === "OPEN") and.push({ status: { in: OPEN_STATUSES } });
  else if (f.status !== "ALL") and.push({ status: f.status });
  if (f.lang !== "ALL") and.push({ preferredLanguage: f.lang });
  if (f.source !== "ALL") and.push({ source: f.source });
  if (f.due) and.push({ nextCallAt: { lte: now }, status: { in: OPEN_STATUSES } });

  if (f.q) {
    // Ota-ona "Chilonzor" deb yozgan bo'lishi mumkin, admin esa "Çilonzor" deb qidiradi — ikkala yozuvni ham tekshiramiz
    const variants = [...new Set([f.q, toNewUzbekLatin(f.q), toLegacyUzbekLatin(f.q)])];
    const text: Prisma.LeadWhereInput[] = variants.flatMap((v) => [
      { childFullName: { contains: v, mode: "insensitive" as const } },
      { parentName: { contains: v, mode: "insensitive" as const } },
      { address: { contains: v, mode: "insensitive" as const } },
      { ticketNumber: { contains: v, mode: "insensitive" as const } },
    ]);
    // Telefon "+998 90 123 45 67" ko'rinishida saqlanadi — raqamlar bo'yicha bo'sh joylarsiz qidiramiz
    const digits = f.q.replace(/\D/g, "");
    if (digits.length >= 3) {
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Lead" WHERE regexp_replace(phone, '\\D', '', 'g') LIKE ${`%${digits}%`} LIMIT 500`;
      if (rows.length) text.push({ id: { in: rows.map((r) => r.id) } });
    }
    and.push({ OR: text });
  }
  return and.length ? { AND: and } : {};
}

export const leadInclude = {
  group: { select: { id: true, nameUz: true, nameRu: true, nameEn: true, availableSpots: true, capacity: true } },
  assignedAdmin: { select: { label: true } },
} satisfies Prisma.LeadInclude;

export type AdminLead = Prisma.LeadGetPayload<{ include: typeof leadInclude }>;

export async function listLeads(f: LeadFilters) {
  const where = await leadWhere(f);
  const [items, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: leadInclude,
      // Yangi arizalar birinchi, keyin eng so'nggilari
      orderBy: [{ createdAt: "desc" }],
      take: LEADS_PAGE_SIZE,
      skip: (f.page - 1) * LEADS_PAGE_SIZE,
    }),
    prisma.lead.count({ where }),
  ]);
  return { items, total, pages: Math.max(1, Math.ceil(total / LEADS_PAGE_SIZE)) };
}

/** Toshkent vaqti bo'yicha bugungi kun boshlanishi (UTC sanasi) */
export function startOfTodayTashkent(now = new Date()): Date {
  const local = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TASHKENT_OFFSET_MS);
}

/* ------------------------------ CSV eksport ------------------------------ */

const csvCell = (value: unknown) => {
  const s = value == null ? "" : String(value);
  // Excel formulasi sifatida ishga tushmasligi uchun (= + - @ bilan boshlansa)
  const safe = /^[=+\-@\t\r]/.test(s) && !/^\+\d/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/**
 * Excel'da to'g'ri ochilishi uchun: UTF-8 BOM va ";" ajratuvchi (UZ/RU hududiy sozlamalari).
 */
export function toCsv(header: string[], rows: unknown[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

export function formatDateTime(date: Date | null | undefined, locale = "ru-RU"): string {
  if (!date) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
