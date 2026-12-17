import "server-only";
import { prisma } from "@/lib/prisma";
import { getAiStats } from "./ai-stats";
import { lastMonths, monthPeriod, tkMonthKey } from "./period";
import { getGroupsFinance, getKpis, getStaffStats } from "./stats";

/** Oylik hisobot (boshliq PRD 3.4): xodimlar reytingi, qabul qilingan bolalar, AI statistikasi */
export async function buildMonthlyReport(month: string | undefined, now: Date) {
  const period = monthPeriod(month, now);
  const [kpis, tours, staff, finance, ai, enrolledList] = await Promise.all([
    getKpis(period),
    prisma.lead.count({ where: { tourScheduledAt: { gte: period.from, lt: period.to } } }),
    getStaffStats(period, now),
    getGroupsFinance(),
    getAiStats(period, now, { backfill: false }),
    prisma.lead.findMany({
      where: { enrolledAt: { gte: period.from, lt: period.to } },
      orderBy: { enrolledAt: "asc" },
      select: {
        id: true,
        ticketNumber: true,
        childFullName: true,
        enrolledAt: true,
        group: { select: { nameUz: true, nameRu: true, nameEn: true } },
        assignedAdmin: { select: { label: true } },
      },
    }),
  ]);
  return { period, kpis, tours, staff, finance, ai, enrolledList, months: lastMonths(now, 12).map(tkMonthKey).reverse() };
}

export type MonthlyReport = Awaited<ReturnType<typeof buildMonthlyReport>>;
