import { Banknote, PiggyBank, TrendingDown, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { FillBar } from "@/components/director/bars";
import { Kpi, Panel } from "@/components/director/ui";
import { formatAdminNumber, formatMoney } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { directorPage } from "@/lib/director/page";
import { getGroupsFinance } from "@/lib/director/stats";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.finance.title") };
}

/** Guruhlar to'lishi va moliyaviy prognoz (boshliq PRD 3.4) */
export default async function FinancePage() {
  const { t, locale } = await directorPage();
  const { groups, totals } = await getGroupsFinance();
  const name = (g: (typeof groups)[number]) => (locale === "ru" ? g.nameRu : locale === "en" ? g.nameEn : g.nameUz);

  return (
    <>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.finance.title")}</h1>
      <p className="mt-1 mb-6 max-w-2xl text-sm text-muted">{t("director.finance.subtitle")}</p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t("director.finance.revenue")} value={formatMoney(totals.revenue, locale)} icon={Banknote} tone="bg-emerald-100 text-emerald-800">
          <span>{t("director.finance.revenueHint")}</span>
        </Kpi>
        <Kpi label={t("director.finance.potential")} value={formatMoney(totals.potential, locale)} icon={PiggyBank} tone="bg-sky-100 text-sky-800">
          <span>{t("director.finance.potentialHint")}</span>
        </Kpi>
        <Kpi label={t("director.finance.lost")} value={formatMoney(totals.lost, locale)} icon={TrendingDown} tone="bg-rose-100 text-rose-800">
          <span>{t("director.finance.lostHint", { count: totals.available })}</span>
        </Kpi>
        <Kpi label={t("director.finance.fill")} value={`${totals.fillPercent}%`} icon={Users} tone="bg-violet-100 text-violet-800">
          <span>{t("director.finance.fillHint", { filled: totals.filled, capacity: totals.capacity })}</span>
        </Kpi>
      </div>

      <Panel
        className="mt-6"
        title={t("director.finance.groupsTitle")}
        action={
          <Link href="/admin/groups" className="text-sm font-semibold text-teal-700 hover:underline">
            {t("director.finance.editGroups")}
          </Link>
        }
      >
        {groups.length === 0 ? (
          <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
        ) : (
          <ul className="divide-y divide-slate-100">
            {groups.map((g) => (
              <li key={g.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {name(g)} <span className="font-normal text-slate-500">· {t("director.finance.age", { range: g.ageRange })}</span>
                  </p>
                  <p className="text-sm font-bold">
                    {t("director.finance.filled", { filled: g.filled, capacity: g.capacity, percent: g.fillPercent })}
                  </p>
                </div>
                <FillBar percent={g.fillPercent} className="mt-2" />
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-slate-500">{t("director.finance.fee")}</dt>
                    <dd className="font-semibold tabular-nums">{formatMoney(g.monthlyFee, locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t("director.finance.spots")}</dt>
                    <dd className="font-semibold tabular-nums">{formatAdminNumber(g.availableSpots, locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t("director.finance.groupRevenue")}</dt>
                    <dd className="font-semibold text-emerald-700 tabular-nums">{formatMoney(g.revenue, locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t("director.finance.groupLost")}</dt>
                    <dd className="font-semibold text-rose-700 tabular-nums">{formatMoney(g.lost, locale)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <p className="mt-3 text-xs text-slate-500">{t("director.finance.note")}</p>
    </>
  );
}
