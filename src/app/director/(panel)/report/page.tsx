import { FileSpreadsheet } from "lucide-react";
import type { Metadata } from "next";
import { PrintButton } from "@/components/director/print-button";
import { Panel } from "@/components/director/ui";
import { formatAdminDateTime, formatAdminNumber, formatDuration, formatMoney, formatMonthLong } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { directorPage, one } from "@/lib/director/page";
import { buildMonthlyReport } from "@/lib/director/report";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.report.title") };
}

/** Oylik hisobot: ekranda ko'rish, Excel (CSV) va PDF (chop etish) */
export default async function ReportPage({ searchParams }: PageProps<"/director/report">) {
  const { t, locale, now, params, director } = await directorPage(searchParams);
  const r = await buildMonthlyReport(one(params.month), now);
  const monthName = formatMonthLong(r.period.month, locale);
  const groupName = (g: { nameUz: string; nameRu: string; nameEn: string } | null) =>
    g ? (locale === "ru" ? g.nameRu : locale === "en" ? g.nameEn : g.nameUz) : "—";
  const analyzed = r.ai.sentiment.POSITIVE + r.ai.sentiment.NEUTRAL + r.ai.sentiment.NEGATIVE;
  const pct = (v: number, total: number) => (total > 0 ? `${Math.round((v / total) * 100)}%` : "—");
  const summary = [
    [t("director.kpi.leads"), formatAdminNumber(r.kpis.leads, locale)],
    [t("director.dashboard.seriesTours"), formatAdminNumber(r.tours, locale)],
    [t("director.kpi.enrolled"), formatAdminNumber(r.kpis.enrolled, locale)],
    [t("director.kpi.conversion"), r.kpis.conversion === null ? "—" : `${r.kpis.conversion}%`],
    [t("director.kpi.aiUsers"), formatAdminNumber(r.kpis.aiUsers, locale)],
    [t("director.kpi.forecast"), formatMoney(r.kpis.forecast, locale)],
  ];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">
            {t("director.report.title")}: {monthName}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t("director.report.generated", { date: formatAdminDateTime(now, locale, now), name: director.label })}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2 print:hidden">
          <form method="get" className="flex items-end gap-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-xs font-semibold text-slate-500">{t("director.report.month")}</span>
              <select name="month" defaultValue={r.period.month} className="h-10 rounded-xl border border-slate-200 bg-white px-2.5">
                {r.months.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLong(m, locale)}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-10 cursor-pointer rounded-xl bg-white px-3.5 text-sm font-semibold ring-1 ring-slate-200 hover:bg-slate-50">
              {t("common.apply")}
            </button>
          </form>
          <a
            href={`/api/director/report?month=${r.period.month}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-700/90"
          >
            <FileSpreadsheet className="size-4" aria-hidden />
            {t("director.report.excel")}
          </a>
          <PrintButton label={t("director.report.pdf")} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6 print:grid-cols-3">
        {summary.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm print:shadow-none">
            <dt className="text-xs font-semibold text-slate-500">{label}</dt>
            <dd className="mt-1 font-display text-xl font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <Panel className="mt-6 break-inside-avoid" title={t("director.staff.title")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">{t("director.staff.colName")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colScore")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colCalled")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colSpeed")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colTours")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colEnrolled")}</th>
                <th className="py-2 pr-3 text-right">{t("director.staff.colConversion")}</th>
                <th className="py-2 text-right">{t("director.staff.colOverdue")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {r.staff.map((s, i) => (
                <tr key={s.id}>
                  <td className="py-2 pr-3 font-bold">{i + 1}</td>
                  <td className="py-2 pr-3 font-semibold">{s.label}</td>
                  <td className="py-2 pr-3 text-right font-bold tabular-nums">{s.score}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.called}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.avgMinutes === null ? "—" : formatDuration(s.avgMinutes, locale)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.tours}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.enrolled}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.conversion === null ? "—" : `${s.conversion}%`}</td>
                  <td className="py-2 text-right tabular-nums">{s.overdue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 print:grid-cols-2">
        <Panel className="break-inside-avoid" title={t("director.report.enrolledList", { count: r.enrolledList.length })}>
          {r.enrolledList.length === 0 ? (
            <p className="text-sm text-slate-500">{t("director.common.noData")}</p>
          ) : (
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {r.enrolledList.map((l) => (
                <li key={l.id}>
                  <span className="font-semibold">{l.childFullName}</span>
                  <span className="text-slate-500">
                    {" "}
                    · {groupName(l.group)}
                    {l.assignedAdmin && ` · ${l.assignedAdmin.label}`}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel className="break-inside-avoid" title={t("director.ai.title")}>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt>{t("director.ai.users")}</dt>
              <dd className="font-bold tabular-nums">{r.ai.sessions}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{t("director.ai.converted")}</dt>
              <dd className="font-bold tabular-nums">{r.ai.converted}</dd>
            </div>
            {(["POSITIVE", "NEUTRAL", "NEGATIVE"] as const).map((s) => (
              <div key={s} className="flex justify-between gap-2">
                <dt>{t(`director.sentiment.${s}`)}</dt>
                <dd className="font-bold tabular-nums">{pct(r.ai.sentiment[s], analyzed)}</dd>
              </div>
            ))}
          </dl>
          {r.ai.topics.length > 0 && (
            <>
              <p className="mt-3 text-xs font-semibold text-slate-500">{t("director.ai.topicsTitle")}</p>
              <ol className="mt-1 list-decimal pl-5 text-sm">
                {r.ai.topics.slice(0, 5).map((x) => (
                  <li key={x.topic}>
                    {t(`director.topics.${x.topic}` as never)} — {pct(x.count, r.ai.topics.reduce((a, b) => a + b.count, 0))}
                  </li>
                ))}
              </ol>
            </>
          )}
        </Panel>
      </div>

      <Panel className="mt-6 break-inside-avoid" title={t("director.finance.groupsTitle")} subtitle={t("director.report.groupsNow")}>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {r.finance.groups.map((g) => (
              <tr key={g.id}>
                <td className="py-2 pr-3 font-semibold">{groupName(g)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  {g.filled}/{g.capacity} ({g.fillPercent}%)
                </td>
                <td className="py-2 text-right tabular-nums">{formatMoney(g.revenue, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
