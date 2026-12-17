import "server-only";
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { bucketsFor, growthPercent, lastMonths, tkMonthKey, type Period, type Range } from "./period";
import { conversionPercent, rankStaff, staffScore } from "./score";

/** "Qolib ketgan" chegarasi: 2 soat (boshliq PRD 3.2, 3.4) */
export const STALE_MS = 2 * 60 * 60 * 1000;

const inRange = (r: Range) => ({ gte: r.from, lt: r.to });

/* ------------------------------ KPI ------------------------------ */

export async function getKpis(period: Period) {
  const [enrolled, enrolledPrev, leads, leadsPrev, bySource, convertedFromLeads, aiUsers, aiUsersPrev, groups] =
    await Promise.all([
      prisma.lead.count({ where: { enrolledAt: inRange(period) } }),
      prisma.lead.count({ where: { enrolledAt: inRange(period.prev) } }),
      prisma.lead.count({ where: { createdAt: inRange(period) } }),
      prisma.lead.count({ where: { createdAt: inRange(period.prev) } }),
      prisma.lead.groupBy({ by: ["source"], where: { createdAt: inRange(period) }, _count: { _all: true } }),
      prisma.lead.count({ where: { createdAt: inRange(period), status: "ENROLLED" } }),
      prisma.chatSession.count({ where: { createdAt: inRange(period), messages: { some: { role: "USER" } } } }),
      prisma.chatSession.count({ where: { createdAt: inRange(period.prev), messages: { some: { role: "USER" } } } }),
      getGroupsFinance(),
    ]);

  const sources = { WEBSITE_FORM: 0, AI_CHAT: 0, TELEGRAM_BOT: 0 };
  for (const row of bySource) sources[row.source] = row._count._all;

  return {
    enrolled,
    enrolledGrowth: growthPercent(enrolled, enrolledPrev),
    enrolledPrev,
    leads,
    leadsGrowth: growthPercent(leads, leadsPrev),
    sources,
    conversion: conversionPercent(convertedFromLeads, leads),
    convertedFromLeads,
    aiUsers,
    aiUsersGrowth: growthPercent(aiUsers, aiUsersPrev),
    aiUsersPrev,
    leadsPrev,
    forecast: groups.totals.revenue,
    potential: groups.totals.potential,
  };
}

/* ------------------------ Oylik dinamika ------------------------- */

type MonthRow = { m: string; c: number };

async function countByMonth(column: "createdAt" | "tourScheduledAt" | "enrolledAt", since: Date): Promise<Map<string, number>> {
  const col = Prisma.raw(`"${column}"`);
  const rows = await prisma.$queryRaw<MonthRow[]>`
    SELECT to_char(${col} + interval '5 hours', 'YYYY-MM') AS m, count(*)::int AS c
    FROM "Lead" WHERE ${col} >= ${since} GROUP BY 1`;
  return new Map(rows.map((r) => [r.m, r.c]));
}

/** So'nggi n oy: arizalar, ekskursiyalar va qabul qilinganlar (PRD 3.1) */
export async function getMonthlyDynamics(now: Date, months = 12) {
  const starts = lastMonths(now, months);
  const [leads, tours, enrolled] = await Promise.all([
    countByMonth("createdAt", starts[0]),
    countByMonth("tourScheduledAt", starts[0]),
    countByMonth("enrolledAt", starts[0]),
  ]);
  return starts.map((start) => {
    const key = tkMonthKey(start);
    return { month: key, leads: leads.get(key) ?? 0, tours: tours.get(key) ?? 0, enrolled: enrolled.get(key) ?? 0 };
  });
}

/** Arizalar tillar bo'yicha */
export async function getLanguageShare(range: Range) {
  const rows = await prisma.lead.groupBy({
    by: ["preferredLanguage"],
    where: { createdAt: inRange(range) },
    _count: { _all: true },
  });
  const result = { UZ: 0, RU: 0, EN: 0 };
  for (const r of rows) result[r.preferredLanguage] = r._count._all;
  return result;
}

/* ------------------------- Xodimlar KPI -------------------------- */

type StaffRow = {
  id: string;
  label: string;
  position: string | null;
  role: "SUPER_ADMIN" | "MANAGER";
  isActive: boolean;
  lastUsedAt: Date | null;
  called: number;
  converted: number;
  avgMinutes: number | null;
  tours: number;
  enrolled: number;
  overdue: number;
};

/**
 * Har bir admin bo'yicha davrdagi ko'rsatkichlar (PRD 3.2).
 * "Qolib ketgan": admin olgan, hali yakunlanmagan va keyingi qo'ng'iroq vaqti 2 soatdan oshib ketgan arizalar.
 */
export async function getStaffStats(range: Range, now: Date) {
  const overdueBefore = new Date(now.getTime() - STALE_MS);
  const rows = await prisma.$queryRaw<StaffRow[]>`
    SELECT a.id, a.label, a.position, a.role::text AS role, a."isActive", a."lastUsedAt",
      count(l.id) FILTER (WHERE l."firstCalledAt" >= ${range.from} AND l."firstCalledAt" < ${range.to})::int AS called,
      count(l.id) FILTER (WHERE l."firstCalledAt" >= ${range.from} AND l."firstCalledAt" < ${range.to} AND l.status = 'ENROLLED')::int AS converted,
      (avg(EXTRACT(EPOCH FROM (l."firstCalledAt" - l."createdAt")) / 60)
        FILTER (WHERE l."firstCalledAt" >= ${range.from} AND l."firstCalledAt" < ${range.to}))::float AS "avgMinutes",
      count(l.id) FILTER (WHERE l."tourScheduledAt" >= ${range.from} AND l."tourScheduledAt" < ${range.to})::int AS tours,
      count(l.id) FILTER (WHERE l."enrolledAt" >= ${range.from} AND l."enrolledAt" < ${range.to})::int AS enrolled,
      count(l.id) FILTER (WHERE l.status IN ('CALLED', 'NO_ANSWER', 'SCHEDULED') AND l."nextCallAt" < ${overdueBefore})::int AS overdue
    FROM "AdminAccessCode" a
    LEFT JOIN "Lead" l ON l."assignedAdminId" = a.id
    GROUP BY a.id`;

  const staff = rows
    // Bloklangan xodim faqat shu davrda natijasi bo'lsa ko'rsatiladi
    .filter((r) => r.isActive || r.called + r.tours + r.enrolled + r.overdue > 0)
    .map((r) => ({
      ...r,
      avgMinutes: r.avgMinutes == null ? null : Math.round(r.avgMinutes),
      conversion: conversionPercent(r.converted, r.called),
      score: staffScore(r),
    }));
  return rankStaff(staff);
}

export type StaffStats = Awaited<ReturnType<typeof getStaffStats>>[number];

/* -------------------- Guruhlar va moliya (3.4) ------------------- */

export const getGroupsFinance = cache(async () => {
  const groups = await prisma.ageGroup.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, nameUz: true, nameRu: true, nameEn: true, ageRange: true, monthlyFee: true, capacity: true, availableSpots: true },
  });
  const rows = groups.map((g) => {
    const filled = Math.max(0, g.capacity - g.availableSpots);
    return {
      ...g,
      filled,
      fillPercent: g.capacity > 0 ? Math.round((filled / g.capacity) * 100) : 0,
      revenue: filled * g.monthlyFee,
      lost: g.availableSpots * g.monthlyFee,
      potential: g.capacity * g.monthlyFee,
    };
  });
  const sum = (k: "capacity" | "filled" | "availableSpots" | "revenue" | "lost" | "potential") => rows.reduce((s, r) => s + r[k], 0);
  const capacity = sum("capacity");
  const filled = sum("filled");
  return {
    groups: rows,
    totals: {
      capacity,
      filled,
      available: sum("availableSpots"),
      fillPercent: capacity > 0 ? Math.round((filled / capacity) * 100) : 0,
      revenue: sum("revenue"),
      lost: sum("lost"),
      potential: sum("potential"),
    },
  };
});

export type GroupFinance = Awaited<ReturnType<typeof getGroupsFinance>>["groups"][number];

/* ---------------------- Kunlik/oylik faollik --------------------- */

type BucketRow = { k: string; c: number };

/**
 * Jadvaldagi yozuvlar sonini kun yoki oy bo'yicha sanaydi (Toshkent vaqti).
 * `table`/`column` faqat kod ichidagi o'zgarmas qiymatlardan keladi.
 */
export async function countBuckets(
  table: "AdminActivity" | "ChatSession" | "ChatMessage",
  range: Range,
  now: Date,
  where: Prisma.Sql = Prisma.empty,
) {
  const { unit, keys } = bucketsFor(range, now);
  const fmt = unit === "day" ? "YYYY-MM-DD" : "YYYY-MM";
  const rows = await prisma.$queryRaw<BucketRow[]>`
    SELECT to_char("createdAt" + interval '5 hours', ${fmt}) AS k, count(*)::int AS c
    FROM ${Prisma.raw(`"${table}"`)}
    WHERE "createdAt" >= ${range.from} AND "createdAt" < ${range.to} ${where}
    GROUP BY 1`;
  const map = new Map(rows.map((r) => [r.k, r.c]));
  return { unit, points: keys.map((k) => ({ key: k, count: map.get(k) ?? 0 })) };
}
