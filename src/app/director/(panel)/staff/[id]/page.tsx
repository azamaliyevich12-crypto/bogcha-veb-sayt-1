import { AlertTriangle, ArrowLeft, Baby, CalendarCheck, Clock, PhoneCall, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { StatusBadge } from "@/components/admin/lead-card";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { ColumnChart } from "@/components/director/charts";
import { SERIES } from "@/components/director/palette";
import { Kpi, Panel, PeriodFilter } from "@/components/director/ui";
import { formatAdminDateTime, formatDayLabel, formatDuration, formatMonthLabel } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { directorPage } from "@/lib/director/page";
import { periodQuery } from "@/lib/director/period";
import { countBuckets, getStaffStats, STALE_MS } from "@/lib/director/stats";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/director/staff/[id]">): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  const { id } = await params;
  const admin = await prisma.adminAccessCode.findUnique({ where: { id }, select: { label: true } });
  return { title: admin?.label ?? t("director.staff.title") };
}

/** Xodimning individual sahifasi: izohlari, qabul qilgan bolalari va faol kunlari (PRD 3.2) */
export default async function StaffDetailPage({ params, searchParams }: PageProps<"/director/staff/[id]">) {
  const { t, locale, now, period, periodLabels } = await directorPage(searchParams);
  const { id } = await params;
  const admin = await prisma.adminAccessCode.findUnique({
    where: { id },
    select: { id: true, label: true, position: true, role: true, isActive: true, lastUsedAt: true, createdAt: true },
  });
  if (!admin) notFound();

  const inPeriod = { gte: period.from, lt: period.to };
  const [all, activity, enrolled, notes, overdue] = await Promise.all([
    getStaffStats(period, now),
    countBuckets("AdminActivity", period, now, Prisma.sql`AND "adminId" = ${id} AND action NOT IN ('login', 'logout')`),
    prisma.lead.findMany({
      where: { assignedAdminId: id, enrolledAt: inPeriod },
      orderBy: { enrolledAt: "desc" },
      select: { id: true, ticketNumber: true, childFullName: true, enrolledAt: true, group: { select: { nameUz: true, nameRu: true, nameEn: true } } },
    }),
    prisma.lead.findMany({
      where: { assignedAdminId: id, callNotes: { not: null }, updatedAt: inPeriod },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: { id: true, ticketNumber: true, childFullName: true, status: true, callNotes: true, updatedAt: true },
    }),
    prisma.lead.findMany({
      where: {
        assignedAdminId: id,
        status: { in: ["CALLED", "NO_ANSWER", "SCHEDULED"] },
        nextCallAt: { lt: new Date(now.getTime() - STALE_MS) },
      },
      orderBy: { nextCallAt: "asc" },
      take: 20,
      select: { id: true, ticketNumber: true, childFullName: true, nextCallAt: true },
    }),
  ]);
  const rank = all.findIndex((s) => s.id === id);
  const stats = all[rank];
  const groupName = (g: { nameUz: string; nameRu: string; nameEn: string } | null) =>
    g ? (locale === "ru" ? g.nameRu : locale === "en" ? g.nameEn : g.nameUz) : t("leads.noGroup");
  const activeDays = activity.points.filter((p) => p.count > 0).length;

  return (
    <>
      <Link href={`/director/staff?${periodQuery(period)}`} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        {t("director.staff.title")}
      </Link>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{admin.label}</h1>
      <p className="mt-1 mb-4 text-sm text-muted">
        {admin.position || t(`roles.${admin.role}`)}
        {" · "}
        {admin.isActive ? t("director.codes.active") : t("director.codes.blocked")}
        {admin.lastUsedAt && <> · {t("director.codes.lastUsed", { date: formatAdminDateTime(admin.lastUsedAt, locale, now) })}</>}
      </p>
      <PeriodFilter period={period} basePath={`/director/staff/${id}`} labels={{ ...periodLabels, label: t("director.period.label") } as never} />

      {stats ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">
          <Kpi label={t("director.staff.colScore")} value={stats.score} icon={Trophy} tone="bg-amber-100 text-amber-800">
            <span>{t("director.staff.place", { rank: rank + 1 })}</span>
          </Kpi>
          <Kpi label={t("director.staff.colCalled")} value={stats.called} icon={PhoneCall} tone="bg-sky-100 text-sky-800" />
          <Kpi
            label={t("director.staff.colSpeed")}
            value={stats.avgMinutes === null ? "—" : formatDuration(stats.avgMinutes, locale)}
            icon={Clock}
            tone="bg-teal-100 text-teal-800"
          />
          <Kpi label={t("director.staff.colTours")} value={stats.tours} icon={CalendarCheck} tone="bg-violet-100 text-violet-800" />
          <Kpi label={t("director.staff.colEnrolled")} value={stats.enrolled} icon={Baby} tone="bg-emerald-100 text-emerald-800">
            <span>
              {t("director.staff.colConversion")}: {stats.conversion === null ? "—" : `${stats.conversion}%`}
            </span>
          </Kpi>
        </div>
      ) : (
        <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
      )}

      <Panel className="mt-6" title={t("director.staff.activityTitle")} subtitle={t("director.staff.activeDays", { count: activeDays })}>
        <ColumnChart
          rows={activity.points.map((p, i) => ({
            label: activity.unit === "day" ? formatDayLabel(p.key, locale) : formatMonthLabel(p.key, locale, i === 0 || p.key.endsWith("-01")),
            actions: p.count,
          }))}
          series={[{ key: "actions", name: t("director.staff.actions"), color: SERIES[0] }]}
          ariaLabel={t("director.staff.activityTitle")}
          firstColumn={activity.unit === "day" ? t("director.charts.day") : t("director.charts.month")}
          height={200}
        />
      </Panel>

      {overdue.length > 0 && (
        <Panel className="mt-6 border-rose-200" title={t("director.staff.overdueTitle")}>
          <ul className="divide-y divide-slate-100 text-sm">
            {overdue.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/admin/leads?q=${encodeURIComponent(l.ticketNumber ?? l.childFullName)}`} className="font-semibold hover:underline">
                  {l.childFullName}
                </Link>
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <AlertTriangle className="size-3.5" aria-hidden />
                  {l.nextCallAt ? formatAdminDateTime(l.nextCallAt, locale, now) : ""}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("director.staff.enrolledTitle", { count: enrolled.length })}>
          {enrolled.length === 0 ? (
            <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {enrolled.map((l) => (
                <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>
                    <span className="font-semibold">{l.childFullName}</span>
                    <span className="text-slate-500"> · {groupName(l.group)}</span>
                  </span>
                  <span className="text-slate-500">{l.enrolledAt ? formatAdminDateTime(l.enrolledAt, locale, now) : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t("director.staff.notesTitle")}>
          {notes.length === 0 ? (
            <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
          ) : (
            <ul className="space-y-3 text-sm">
              {notes.map((l) => (
                <li key={l.id} className="rounded-xl bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{l.childFullName}</span>
                    <StatusBadge status={l.status} />
                    <span className="ml-auto text-xs text-slate-500">{formatAdminDateTime(l.updatedAt, locale, now)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-slate-700">{l.callNotes}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
