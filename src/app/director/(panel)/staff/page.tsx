import { AlertTriangle, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { PeriodFilter, RankBadge } from "@/components/director/ui";
import { formatDuration } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { getAlerts } from "@/lib/director/alerts";
import { directorPage } from "@/lib/director/page";
import { periodQuery } from "@/lib/director/period";
import { SCORE_WEIGHTS } from "@/lib/director/score";
import { getStaffStats } from "@/lib/director/stats";
import { cn } from "@/lib/utils";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.staff.title") };
}

/** Xodimlar reytingi (boshliq PRD 3.2) */
export default async function StaffPage({ searchParams }: PageProps<"/director/staff">) {
  const { t, locale, now, period, periodLabels } = await directorPage(searchParams);
  const [staff, alerts] = await Promise.all([getStaffStats(period, now), getAlerts()]);
  const q = periodQuery(period);
  const speed = (m: number | null) => (m === null ? "—" : formatDuration(m, locale));

  return (
    <>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.staff.title")}</h1>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-muted">{t("director.staff.subtitle")}</p>
      <PeriodFilter period={period} basePath="/director/staff" labels={{ ...periodLabels, label: t("director.period.label") } as never} />

      {alerts.staleNewCount > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("director.staff.unassignedStale", { count: alerts.staleNewCount })}
        </p>
      )}

      {staff.length === 0 ? (
        <EmptyStateServer>{t("director.staff.empty")}</EmptyStateServer>
      ) : (
        <>
          {/* Kompyuter: jadval */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm xl:block">
            <table className="w-full text-sm">
              <caption className="sr-only">{t("director.staff.title")}</caption>
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">{t("director.staff.colName")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colScore")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colCalled")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colSpeed")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colTours")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colEnrolled")}</th>
                  <th className="px-3 py-3 text-right font-semibold">{t("director.staff.colConversion")}</th>
                  <th className="px-4 py-3 text-right font-semibold">{t("director.staff.colOverdue")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((s, i) => (
                  <tr key={s.id} className={cn(i === 0 && "bg-amber-50/50")}>
                    <td className="px-4 py-3">
                      <RankBadge rank={i + 1} label={t("director.staff.place", { rank: i + 1 })} />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/director/staff/${s.id}?${q}`} className="font-semibold text-ink hover:underline">
                        {s.label}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {s.position || t(`roles.${s.role}`)}
                        {!s.isActive && <> · {t("director.codes.blocked")}</>}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right font-display text-lg font-black tabular-nums">{s.score}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{s.called}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{speed(s.avgMinutes)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{s.tours}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{s.enrolled}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{s.conversion === null ? "—" : `${s.conversion}%`}</td>
                    <td className="px-4 py-3 text-right">
                      {s.overdue > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                          <AlertTriangle className="size-3.5" aria-hidden />
                          {s.overdue}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Telefon: kartochkalar */}
          <ol className="grid gap-3 sm:grid-cols-2 xl:hidden">
            {staff.map((s, i) => (
              <li key={s.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <RankBadge rank={i + 1} label={t("director.staff.place", { rank: i + 1 })} />
                  <Link href={`/director/staff/${s.id}?${q}`} className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{s.label}</p>
                    <p className="text-xs text-slate-500">{s.position || t(`roles.${s.role}`)}</p>
                  </Link>
                  <strong className="font-display text-2xl tabular-nums">{s.score}</strong>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  {[
                    [t("director.staff.colCalled"), s.called],
                    [t("director.staff.colTours"), s.tours],
                    [t("director.staff.colEnrolled"), s.enrolled],
                    [t("director.staff.colSpeed"), speed(s.avgMinutes)],
                    [t("director.staff.colConversion"), s.conversion === null ? "—" : `${s.conversion}%`],
                    [t("director.staff.colOverdue"), s.overdue],
                  ].map(([label, value]) => (
                    <div key={String(label)} className={cn("rounded-xl bg-slate-50 p-2", label === t("director.staff.colOverdue") && Number(value) > 0 && "bg-rose-100 text-rose-800")}>
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="mt-0.5 text-sm font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t("director.staff.formula", {
          called: SCORE_WEIGHTS.called,
          tours: SCORE_WEIGHTS.tours,
          enrolled: SCORE_WEIGHTS.enrolled,
          overdue: -SCORE_WEIGHTS.overdue,
        })}
      </p>
    </>
  );
}
