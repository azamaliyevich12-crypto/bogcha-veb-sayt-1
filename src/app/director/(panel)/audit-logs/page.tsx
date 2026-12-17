import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { PeriodFilter } from "@/components/director/ui";
import { formatAdminDateTime } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { directorPage, one } from "@/lib/director/page";
import { periodQuery } from "@/lib/director/period";
import { prisma } from "@/lib/prisma";

export const instant = false;

const PAGE_SIZE = 50;
const ENTITIES = ["lead", "group", "schedule", "menu", "knowledge", "settings", "accessCode", "session"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.audit.title") };
}

type Details = Record<string, unknown> | null;

/** Amallar tarixi (boshliq PRD 3.4): kim, qachon, nimani o'zgartirdi */
export default async function AuditLogsPage({ searchParams }: PageProps<"/director/audit-logs">) {
  const { t, locale, now, period, periodLabels, params } = await directorPage(searchParams);
  const adminId = one(params.admin) ?? "";
  const entity = one(params.entity) ?? "";
  const page = Math.max(1, Number(one(params.page)) || 1);

  const where: Prisma.AdminActivityWhereInput = {
    createdAt: { gte: period.from, lt: period.to },
    ...(adminId ? { adminId } : {}),
    ...(entity === "session"
      ? { action: { in: ["login", "logout"] } }
      : (ENTITIES as readonly string[]).includes(entity)
        ? { entity }
        : {}),
  };
  const [admins, total, rows] = await Promise.all([
    prisma.adminAccessCode.findMany({ orderBy: { label: "asc" }, select: { id: true, label: true } }),
    prisma.adminActivity.count({ where }),
    prisma.adminActivity.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  const leadIds = rows.filter((r) => r.entity === "lead" && r.entityId).map((r) => r.entityId!);
  const leads = leadIds.length
    ? await prisma.lead.findMany({ where: { id: { in: leadIds } }, select: { id: true, ticketNumber: true, childFullName: true } })
    : [];
  const leadById = new Map(leads.map((l) => [l.id, l]));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const extra = { ...(adminId ? { admin: adminId } : {}), ...(entity ? { entity } : {}) };
  const pageHref = (p: number) => `/director/audit-logs?${new URLSearchParams({ ...extra, page: String(p) })}&${periodQuery(period)}`;

  const describe = (action: string, details: Details) => {
    const parts: string[] = [];
    if (!details) return parts;
    if (typeof details.from === "string" && typeof details.to === "string") {
      parts.push(`${t(`leads.statusShort.${details.from}` as never)} → ${t(`leads.statusShort.${details.to}` as never)}`);
    }
    if (details.notes) parts.push(t("director.audit.notesChanged"));
    if (details.nextCallAt) parts.push(t("director.audit.nextCall", { date: formatAdminDateTime(String(details.nextCallAt), locale, now) }));
    if (details.spotsDecremented) parts.push(t("director.audit.spotsDecremented"));
    if (action.startsWith("code.") && typeof details.label === "string") parts.push(details.label);
    if (details.scope === "director") parts.push(t("director.audit.directorLogin"));
    return parts;
  };

  return (
    <>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.audit.title")}</h1>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-muted">{t("director.audit.subtitle")}</p>
      <PeriodFilter period={period} basePath="/director/audit-logs" extra={extra} labels={{ ...periodLabels, label: t("director.period.label") } as never} />

      <form method="get" className="mb-4 flex flex-wrap items-end gap-2 text-sm">
        <input type="hidden" name="period" value={period.key} />
        {period.key === "custom" && (
          <>
            <input type="hidden" name="from" value={period.fromInput} />
            <input type="hidden" name="to" value={period.toInput} />
          </>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">{t("director.audit.admin")}</span>
          <select name="admin" defaultValue={adminId} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5">
            <option value="">{t("common.all")}</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">{t("director.audit.entity")}</span>
          <select name="entity" defaultValue={entity} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5">
            <option value="">{t("common.all")}</option>
            {ENTITIES.map((e) => (
              <option key={e} value={e}>
                {t(`director.audit.entities.${e}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="h-9 cursor-pointer rounded-lg bg-ink px-3.5 font-semibold text-white">
          {t("common.apply")}
        </button>
      </form>

      <p className="mb-2 text-sm text-slate-500">{t("director.audit.total", { count: total })}</p>
      {rows.length === 0 ? (
        <EmptyStateServer>{t("director.common.noData")}</EmptyStateServer>
      ) : (
        <ol className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          {rows.map((r) => {
            const lead = r.entityId ? leadById.get(r.entityId) : undefined;
            const extraParts = describe(r.action, r.details as Details);
            return (
              <li key={r.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-4 py-3 text-sm">
                <span className="font-semibold text-ink">{r.adminLabel}</span>
                <span className="text-slate-600">{t.has(`activity.${r.action}` as never) ? t(`activity.${r.action}` as never) : r.action}</span>
                {lead && (
                  <Link href={`/admin/leads?q=${encodeURIComponent(lead.ticketNumber ?? lead.childFullName)}`} className="font-semibold text-teal-700 hover:underline">
                    #{lead.ticketNumber} {lead.childFullName}
                  </Link>
                )}
                {extraParts.length > 0 && <span className="text-slate-500">· {extraParts.join(" · ")}</span>}
                <time className="ml-auto text-xs text-slate-400 tabular-nums" dateTime={r.createdAt.toISOString()}>
                  {formatAdminDateTime(r.createdAt, locale, now)}
                </time>
              </li>
            );
          })}
        </ol>
      )}

      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label={t("common.pageOf", { page, pages })}>
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">
              {t("common.prev")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-slate-500">{t("common.pageOf", { page, pages })}</span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">
              {t("common.next")}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
