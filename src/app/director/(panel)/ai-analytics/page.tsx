import { Bot, CircleHelp, Frown, Meh, MessageSquare, Plus, Smile, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/lead-card";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { ShareBars } from "@/components/director/bars";
import { ColumnChart } from "@/components/director/charts";
import { CopilotChat } from "@/components/director/copilot-chat";
import { SERIES, STATUS } from "@/components/director/palette";
import { Kpi, Panel, PeriodFilter } from "@/components/director/ui";
import { formatAdminDateTime, formatAdminNumber, formatDayLabel, formatMonthLabel } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { getAiStats } from "@/lib/director/ai-stats";
import { directorPage } from "@/lib/director/page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.ai.title") };
}

/** AI tahlil markazi (boshliq PRD 3.3) */
export default async function AiAnalyticsPage({ searchParams }: PageProps<"/director/ai-analytics">) {
  const { t, locale, now, period, periodLabels } = await directorPage(searchParams);
  const ai = await getAiStats(period, now);
  const analyzed = ai.sentiment.POSITIVE + ai.sentiment.NEUTRAL + ai.sentiment.NEGATIVE;
  const pct = (v: number) => (analyzed > 0 ? Math.round((v / analyzed) * 100) : 0);
  const topicTotal = ai.topics.reduce((s, x) => s + x.count, 0);

  const sentiments = [
    { key: "POSITIVE", icon: Smile, color: STATUS.good, value: ai.sentiment.POSITIVE },
    { key: "NEUTRAL", icon: Meh, color: SERIES[0], value: ai.sentiment.NEUTRAL },
    { key: "NEGATIVE", icon: Frown, color: STATUS.critical, value: ai.sentiment.NEGATIVE },
  ] as const;

  return (
    <>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.ai.title")}</h1>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-muted">{t("director.ai.subtitle")}</p>
      <PeriodFilter period={period} basePath="/director/ai-analytics" labels={{ ...periodLabels, label: t("director.period.label") } as never} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label={t("director.ai.users")} value={formatAdminNumber(ai.sessions, locale)} icon={Bot} tone="bg-teal-100 text-teal-800" />
        <Kpi label={t("director.ai.messages")} value={formatAdminNumber(ai.messages, locale)} icon={MessageSquare} tone="bg-sky-100 text-sky-800" />
        <Kpi label={t("director.ai.converted")} value={formatAdminNumber(ai.converted, locale)} icon={UserPlus} tone="bg-emerald-100 text-emerald-800">
          <span>{ai.sessions > 0 ? t("director.ai.convertedHint", { percent: Math.round((ai.converted / ai.sessions) * 100) }) : null}</span>
        </Kpi>
        <Kpi label={t("director.ai.unanswered")} value={formatAdminNumber(ai.openCount, locale)} icon={CircleHelp} tone="bg-amber-100 text-amber-800" />
      </div>

      <Panel className="mt-6" title={t("director.ai.activityTitle")} subtitle={t("director.ai.activitySubtitle")}>
        <ColumnChart
          rows={ai.activity.points.map((p, i) => ({
            label: ai.activity.unit === "day" ? formatDayLabel(p.key, locale) : formatMonthLabel(p.key, locale, i === 0 || p.key.endsWith("-01")),
            sessions: p.count,
          }))}
          series={[{ key: "sessions", name: t("director.ai.users"), color: SERIES[0] }]}
          ariaLabel={t("director.ai.activityTitle")}
          firstColumn={ai.activity.unit === "day" ? t("director.charts.day") : t("director.charts.month")}
          height={220}
        />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("director.ai.sentimentTitle")} subtitle={ai.pending > 0 ? t("director.ai.pending", { count: ai.pending }) : t("director.ai.sentimentSubtitle")}>
          {analyzed === 0 ? (
            <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
          ) : (
            <>
              {/* 100% ulush chizig'i: bo'laklar orasida 2px oq bo'shliq */}
              <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={t("director.ai.sentimentTitle")}>
                {sentiments
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <div key={s.key} style={{ width: `${pct(s.value)}%`, background: s.color }} />
                  ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {sentiments.map((s) => (
                  <li key={s.key} className="flex items-center gap-2">
                    <s.icon className="size-5 shrink-0" style={{ color: s.color }} aria-hidden />
                    <span className="flex-1">
                      <span className="font-semibold text-ink">{t(`director.sentiment.${s.key}`)}</span>
                      <span className="text-slate-500"> — {t(`director.sentiment.${s.key}Hint`)}</span>
                    </span>
                    <strong className="tabular-nums">{pct(s.value)}%</strong>
                    <span className="w-10 text-right text-slate-500 tabular-nums">{s.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        <Panel title={t("director.ai.topicsTitle")} subtitle={t("director.ai.topicsSubtitle", { count: topicTotal })}>
          <ShareBars
            locale={locale}
            empty={<EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>}
            items={ai.topics.map((x) => ({ key: x.topic, name: t(`director.topics.${x.topic}` as never), value: x.count }))}
          />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("director.ai.openTitle")} subtitle={t("director.ai.openSubtitle")}>
          {ai.open.length === 0 ? (
            <EmptyStateServer>{t("director.ai.openEmpty")}</EmptyStateServer>
          ) : (
            <ul className="divide-y divide-slate-100">
              {ai.open.map((o) => (
                <li key={o.id} className="flex flex-wrap items-start gap-2 py-2.5 text-sm">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-600">{o.language}</span>
                  <Link href={`/admin/chats?id=${o.id}`} className="min-w-0 flex-1 text-ink hover:underline">
                    {o.openQuestion}
                  </Link>
                  <Link
                    href={`/admin/ai-knowledge?${new URLSearchParams({ new: o.openQuestion ?? "", lang: o.language })}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700/90"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t("director.ai.addAnswer")}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t("director.ai.conversionsTitle")} subtitle={t("director.ai.conversionsSubtitle", { count: ai.converted })}>
          {ai.conversions.length === 0 ? (
            <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {ai.conversions.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <Link href={`/admin/chats?id=${c.id}`} className="font-semibold text-ink hover:underline">
                    {c.lead?.childFullName}
                  </Link>
                  {c.lead && <StatusBadge status={c.lead.status} />}
                  <span className="ml-auto text-xs text-slate-500">{formatAdminDateTime(c.createdAt, locale, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="mt-6" id="copilot" title={t("director.copilot.title")} subtitle={t("director.copilot.subtitle")}>
        <CopilotChat aiEnabled={Boolean(process.env.GEMINI_API_KEY)} />
      </Panel>
    </>
  );
}
