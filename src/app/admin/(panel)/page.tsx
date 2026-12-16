import { ArrowRight, BellRing, CalendarCheck, Inbox, Sparkles, Users } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { LeadCard } from "@/components/admin/lead-card";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { leadInclude, OPEN_STATUSES, startOfTodayTashkent } from "@/lib/admin/leads";
import { requireAdmin } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("dashboard.title") };
}

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const { t } = await getAdminTranslator();
  await io();
  const now = new Date();

  const [newCount, todayCount, toursCount, spots, dueCount, latest] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count({ where: { createdAt: { gte: startOfTodayTashkent(now) } } }),
    prisma.lead.count({ where: { status: "SCHEDULED" } }),
    prisma.ageGroup.aggregate({ where: { isActive: true }, _sum: { availableSpots: true } }),
    prisma.lead.count({ where: { nextCallAt: { lte: now }, status: { in: OPEN_STATUSES } } }),
    prisma.lead.findMany({ where: { status: "NEW" }, include: leadInclude, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const kpis = [
    { label: t("dashboard.kpiNew"), hint: t("dashboard.kpiNewHint"), value: newCount, icon: Inbox, tone: "bg-amber-100 text-amber-800", href: "/admin/leads?status=NEW" },
    { label: t("dashboard.kpiToday"), hint: t("dashboard.kpiTodayHint"), value: todayCount, icon: Sparkles, tone: "bg-sky-100 text-sky-800", href: "/admin/leads" },
    { label: t("dashboard.kpiTours"), hint: t("dashboard.kpiToursHint"), value: toursCount, icon: CalendarCheck, tone: "bg-violet-100 text-violet-800", href: "/admin/leads?status=SCHEDULED" },
    { label: t("dashboard.kpiSpots"), hint: t("dashboard.kpiSpotsHint"), value: spots._sum.availableSpots ?? 0, icon: Users, tone: "bg-emerald-100 text-emerald-800", href: "/admin/groups" },
  ];

  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("dashboard.greeting", { name: admin.label })}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-600">{k.label}</p>
              <span className={`grid size-9 place-items-center rounded-xl ${k.tone}`}>
                <k.icon className="size-5" aria-hidden />
              </span>
            </div>
            <p className="mt-3 font-display text-4xl font-black text-ink tabular-nums">{k.value}</p>
            <p className="mt-1 text-xs text-muted">{k.hint}</p>
          </Link>
        ))}
      </div>

      {dueCount > 0 && (
        <Link
          href="/admin/leads?due=1"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-berry-100/70 px-4 py-3 font-semibold text-berry-700 transition hover:bg-berry-100"
        >
          <span className="flex items-center gap-2">
            <BellRing className="size-5" aria-hidden />
            {t("dashboard.due", { count: dueCount })}
          </span>
          <span className="flex items-center gap-1 text-sm">
            {t("dashboard.dueLink")} <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
      )}

      <section className="mt-8" aria-labelledby="latest-leads">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="latest-leads" className="font-display text-xl font-black">
            {t("dashboard.latest")}
          </h2>
          <Link href="/admin/leads" className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
            {t("dashboard.viewAll")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        {latest.length === 0 ? (
          <EmptyStateServer>{t("dashboard.empty")}</EmptyStateServer>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {latest.map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
