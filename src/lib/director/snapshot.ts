import "server-only";
import { formatMonthLong } from "@/lib/admin/format";
import type { AdminLocale } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";
import { getAiStats } from "./ai-stats";
import type { CopilotSnapshot } from "./copilot";
import { resolvePeriod, tkMonthKey } from "./period";
import { getGroupsFinance, getKpis, getStaffStats, STALE_MS } from "./stats";

/** Boshliq AI yordamchisi uchun bazadan qisqa ma'lumot: joriy oy (shu kungacha) va o'tgan oyning shu davri */
export async function buildSnapshot(locale: AdminLocale, now: Date): Promise<CopilotSnapshot> {
  const period = resolvePeriod({ period: "month" }, now);
  const staleBefore = new Date(now.getTime() - STALE_MS);
  const [kpis, tours, toursPrev, staff, finance, ai, negative, staleNew, overdue] = await Promise.all([
    getKpis(period),
    prisma.lead.count({ where: { tourScheduledAt: { gte: period.from, lt: period.to } } }),
    prisma.lead.count({ where: { tourScheduledAt: { gte: period.prev.from, lt: period.prev.to } } }),
    getStaffStats(period, now),
    getGroupsFinance(),
    getAiStats(period, now, { backfill: false }),
    prisma.chatSession.findMany({
      where: { sentiment: "NEGATIVE", createdAt: { gte: period.from, lt: period.to } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { messages: { where: { role: "USER" }, orderBy: { createdAt: "desc" }, take: 1, select: { content: true } } },
    }),
    prisma.lead.count({ where: { status: "NEW", createdAt: { lt: staleBefore } } }),
    prisma.lead.count({ where: { status: { in: ["CALLED", "NO_ANSWER", "SCHEDULED"] }, nextCallAt: { lt: staleBefore } } }),
  ]);
  const groupName = (g: { nameUz: string; nameRu: string; nameEn: string }) => (locale === "ru" ? g.nameRu : locale === "en" ? g.nameEn : g.nameUz);
  const day = Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Tashkent", day: "numeric" }).format(now));
  const upTo = `(1–${day})`;

  return {
    periodLabel: {
      current: `${formatMonthLong(tkMonthKey(now), locale)} ${upTo}`,
      previous: `${formatMonthLong(tkMonthKey(period.prev.from), locale)} ${upTo}`,
    },
    current: { leads: kpis.leads, enrolled: kpis.enrolled, tours, conversion: kpis.conversion, aiUsers: kpis.aiUsers },
    previous: { leads: kpis.leadsPrev, enrolled: kpis.enrolledPrev, tours: toursPrev, aiUsers: kpis.aiUsersPrev },
    staff: staff.map((s) => ({
      name: s.label,
      score: s.score,
      called: s.called,
      enrolled: s.enrolled,
      tours: s.tours,
      avgMinutes: s.avgMinutes,
      overdue: s.overdue,
      conversion: s.conversion,
    })),
    groups: finance.groups.map((g) => ({ name: groupName(g), capacity: g.capacity, filled: g.filled, available: g.availableSpots, fee: g.monthlyFee })),
    finance: { revenue: finance.totals.revenue, potential: finance.totals.potential, lost: finance.totals.lost },
    ai: {
      sessions: ai.sessions,
      sentiment: ai.sentiment,
      topics: ai.topics,
      negativeExamples: negative.map((n) => n.messages[0]?.content.slice(0, 200) ?? "").filter(Boolean),
      openQuestions: ai.open.slice(0, 10).map((o) => o.openQuestion ?? "").filter(Boolean),
    },
    alerts: { staleNew, overdue },
  };
}
