import { AlertTriangle, ArrowRight, Baby, Bot, FileBarChart, Frown, Inbox, Percent, PhoneMissed, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { ShareBars } from "@/components/director/bars";
import { ColumnChart, DonutChart } from "@/components/director/charts";
import { SERIES } from "@/components/director/palette";
import { Growth, Kpi, Panel, PeriodFilter, RankBadge } from "@/components/director/ui";
import { formatAdminDateTime, formatAdminNumber, formatAdminRelative, formatDuration, formatMoney, formatMonthLabel } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { getAlerts } from "@/lib/director/alerts";
import { directorPage } from "@/lib/director/page";
import { periodQuery } from "@/lib/director/period";
import { getKpis, getLanguageShare, getMonthlyDynamics, getStaffStats } from "@/lib/director/stats";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.dashboard.title") };
}

export default async function DirectorDashboard({ searchParams }: PageProps<"/director">) {
  const { director, t, locale, now, period, periodLabels } = await directorPage(searchParams);
  const [kpis, months, languages, staff, alerts] = await Promise.all([
    getKpis(period),
    getMonthlyDynamics(now, 12),
    getLanguageShare(period),
    getStaffStats(period, now),
    getAlerts(),
  ]);
  const q = periodQuery(period);
  const vsPrev = t("director.dashboard.vsPrev");

  const series = [
    { key: "leads", name: t("director.dashboard.seriesLeads"), color: SERIES[0] },
    { key: "tours", name: t("director.dashboard.seriesTours"), color: SERIES[1] },
    { key: "enrolled", name: t("director.dashboard.seriesEnrolled"), color: SERIES[2] },
  ];
  const monthRows = months.map((m, i) => ({
    label: formatMonthLabel(m.month, locale, i === 0 || m.month.endsWith("-01")),
    leads: m.leads,
    tours: m.tours,
    enrolled: m.enrolled,
  }));
  const thisMonth = months[months.length - 1];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.dashboard.greeting", { name: director.label })}</h1>
          <p className="mt-1 text-sm text-muted">{t("director.dashboard.subtitle")}</p>
        </div>
        <Link
          href={`/director/report?month=${thisMonth.month}`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"
        >
          <FileBarChart className="size-4" aria-hidden />
          {t("director.dashboard.monthlyReport")}
        </Link>
      </div>

      <PeriodFilter period={period} basePath="/director" labels={{ ...periodLabels, label: t("director.period.label") } as never} />

      {alerts.total > 0 && (
        <section id="alerts" aria-labelledby="alerts-title" className="mb-6 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:p-5">
          <h2 id="alerts-title" className="flex items-center gap-2 font-display text-lg font-black text-rose-800">
            <AlertTriangle className="size-5" aria-hidden />
            {t("director.alerts.title")}
          </h2>
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            {alerts.staleNewCount > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-rose-800">
                  <Inbox className="size-4" aria-hidden />
                  {t("director.alerts.staleNew", { count: alerts.staleNewCount })}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {alerts.staleNew.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2">
                      <Link href={`/admin/leads?q=${encodeURIComponent(l.ticketNumber ?? l.childFullName)}`} className="truncate font-semibold text-ink hover:underline">
                        {l.childFullName}
                      </Link>
                      <span className="shrink-0 text-rose-700">{formatAdminRelative(l.createdAt, locale, now)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {alerts.overdueCount > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-rose-800">
                  <PhoneMissed className="size-4" aria-hidden />
                  {t("director.alerts.overdue", { count: alerts.overdueCount })}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {alerts.overdue.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        <Link href={`/admin/leads?q=${encodeURIComponent(l.ticketNumber ?? l.childFullName)}`} className="font-semibold text-ink hover:underline">
                          {l.childFullName}
                        </Link>
                        {l.assignedAdmin && <span className="text-slate-600"> · {l.assignedAdmin.label}</span>}
                      </span>
                      <span className="shrink-0 text-rose-700">{l.nextCallAt ? formatAdminDateTime(l.nextCallAt, locale, now) : ""}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {alerts.negativeCount > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-rose-800">
                  <Frown className="size-4" aria-hidden />
                  {t("director.alerts.negative", { count: alerts.negativeCount })}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {alerts.negative.map((c) => (
                    <li key={c.id}>
                      <Link href={`/admin/chats?id=${c.id}`} className="line-clamp-1 text-ink hover:underline">
                        “{c.lastMessage}”
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-5">
        <Kpi label={t("director.kpi.enrolled")} value={formatAdminNumber(kpis.enrolled, locale)} icon={Baby} tone="bg-emerald-100 text-emerald-800">
          <Growth value={kpis.enrolledGrowth} label={vsPrev} />
          <span>{t("director.kpi.prev", { count: kpis.enrolledPrev })}</span>
        </Kpi>
        <Kpi label={t("director.kpi.leads")} value={formatAdminNumber(kpis.leads, locale)} icon={Inbox} tone="bg-sky-100 text-sky-800">
          <Growth value={kpis.leadsGrowth} label={vsPrev} />
          <span>{t("director.kpi.prev", { count: kpis.leadsPrev })}</span>
          <span>
            {t("director.kpi.bySource", { web: kpis.sources.WEBSITE_FORM, ai: kpis.sources.AI_CHAT, tg: kpis.sources.TELEGRAM_BOT })}
          </span>
        </Kpi>
        <Kpi
          label={t("director.kpi.conversion")}
          value={kpis.conversion === null ? "—" : `${kpis.conversion}%`}
          icon={Percent}
          tone="bg-violet-100 text-violet-800"
        >
          <span>{t("director.kpi.conversionHint", { enrolled: kpis.convertedFromLeads, total: kpis.leads })}</span>
        </Kpi>
        <Kpi label={t("director.kpi.aiUsers")} value={formatAdminNumber(kpis.aiUsers, locale)} icon={Bot} tone="bg-teal-100 text-teal-800" href={`/director/ai-analytics?${q}`}>
          <Growth value={kpis.aiUsersGrowth} label={vsPrev} />
          <span>{t("director.kpi.prev", { count: kpis.aiUsersPrev })}</span>
        </Kpi>
        <Kpi label={t("director.kpi.forecast")} value={formatMoney(kpis.forecast, locale)} icon={Wallet} tone="bg-amber-100 text-amber-800" href="/director/finance">
          <span>{t("director.kpi.forecastHint", { potential: formatMoney(kpis.potential, locale) })}</span>
        </Kpi>
      </div>

      <Panel className="mt-6" title={t("director.dashboard.dynamicsTitle")} subtitle={t("director.dashboard.dynamicsSubtitle")}>
        <ColumnChart
          rows={monthRows}
          series={series}
          ariaLabel={t("director.dashboard.dynamicsTitle")}
          firstColumn={t("director.charts.month")}
          height={280}
        />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("director.dashboard.sourcesTitle")} subtitle={t("director.dashboard.periodNote")}>
          <DonutChart
            ariaLabel={t("director.dashboard.sourcesTitle")}
            totalLabel={t("director.dashboard.leadsWord")}
            items={[
              { key: "WEBSITE_FORM", name: t("leads.sources.WEBSITE_FORM"), value: kpis.sources.WEBSITE_FORM, color: SERIES[0] },
              { key: "AI_CHAT", name: t("leads.sources.AI_CHAT"), value: kpis.sources.AI_CHAT, color: SERIES[1] },
              { key: "TELEGRAM_BOT", name: t("leads.sources.TELEGRAM_BOT"), value: kpis.sources.TELEGRAM_BOT, color: SERIES[2] },
            ]}
          />
        </Panel>
        <Panel title={t("director.dashboard.languagesTitle")} subtitle={t("director.dashboard.periodNote")}>
          <ShareBars
            locale={locale}
            empty={<EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>}
            items={(["UZ", "RU", "EN"] as const).map((l) => ({ key: l, name: t(`langs.${l}`), value: languages[l] }))}
          />
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title={t("director.dashboard.topStaff")}
        action={
          <Link href={`/director/staff?${q}`} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
            {t("director.common.all")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        {staff.length === 0 ? (
          <EmptyStateServer>{t("director.staff.empty")}</EmptyStateServer>
        ) : (
          <ol className="divide-y divide-slate-100">
            {staff.slice(0, 3).map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <RankBadge rank={i + 1} label={t("director.staff.place", { rank: i + 1 })} />
                <Link href={`/director/staff/${s.id}?${q}`} className="min-w-0 flex-1 font-semibold text-ink hover:underline">
                  {s.label}
                </Link>
                <span className="text-sm text-slate-600">
                  {t("director.staff.short", {
                    enrolled: s.enrolled,
                    called: s.called,
                    speed: s.avgMinutes === null ? "—" : formatDuration(s.avgMinutes, locale),
                  })}
                </span>
                <strong className="w-16 text-right font-display text-lg tabular-nums">{s.score}</strong>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </>
  );
}
