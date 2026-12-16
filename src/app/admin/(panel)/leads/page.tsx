import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LeadCard, type LeadActivity } from "@/components/admin/lead-card";
import { LeadFiltersBar } from "@/components/admin/lead-filters";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { listLeads, parseLeadFilters, type LeadFilters } from "@/lib/admin/leads";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("leads.title") };
}

function query(f: LeadFilters, overrides: Partial<LeadFilters> = {}) {
  const merged = { ...f, ...overrides };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.status !== "ALL") sp.set("status", merged.status);
  if (merged.lang !== "ALL") sp.set("lang", merged.lang);
  if (merged.source !== "ALL") sp.set("source", merged.source);
  if (merged.due) sp.set("due", "1");
  if (merged.page > 1) sp.set("page", String(merged.page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const { t } = await getAdminTranslator();
  const filters = parseLeadFilters(await searchParams);
  const { items, total, pages } = await listLeads(filters);

  const activities = items.length
    ? await prisma.adminActivity.findMany({
        where: { entity: "lead", entityId: { in: items.map((l) => l.id) } },
        orderBy: { createdAt: "desc" },
        select: { id: true, entityId: true, adminLabel: true, createdAt: true, details: true },
        take: 500,
      })
    : [];
  const historyByLead = new Map<string, LeadActivity[]>();
  for (const a of activities) {
    const list = historyByLead.get(a.entityId!) ?? [];
    if (list.length < 10) list.push(a);
    historyByLead.set(a.entityId!, list);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("leads.title")}</h1>
          <p className="mt-1 text-sm text-muted">{t("leads.subtitle")}</p>
        </div>
        <a
          href={`/api/admin/leads/export${query(filters, { page: 1 })}`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink ring-1 ring-slate-200 hover:bg-slate-50"
          download
        >
          <Download className="size-4" aria-hidden />
          {t("leads.export")}
        </a>
      </div>

      <LeadFiltersBar filters={filters} />

      <p className="mt-5 mb-3 text-sm font-semibold text-slate-600" aria-live="polite">
        {t("leads.total", { count: total })}
      </p>

      {items.length === 0 ? (
        <EmptyStateServer>{t("leads.empty")}</EmptyStateServer>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {items.map((lead) => (
            <LeadCard key={`${lead.id}-${lead.updatedAt.getTime()}`} lead={lead} history={historyByLead.get(lead.id)} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label={t("common.pageOf", { page: filters.page, pages })}>
          {filters.page > 1 && (
            <Link
              href={`/admin/leads${query(filters, { page: filters.page - 1 })}`}
              className="inline-flex h-10 items-center gap-1 rounded-xl bg-white px-3 text-sm font-semibold ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <ChevronLeft className="size-4" aria-hidden /> {t("common.prev")}
            </Link>
          )}
          <span className="px-3 text-sm text-muted">{t("common.pageOf", { page: filters.page, pages })}</span>
          {filters.page < pages && (
            <Link
              href={`/admin/leads${query(filters, { page: filters.page + 1 })}`}
              className="inline-flex h-10 items-center gap-1 rounded-xl bg-white px-3 text-sm font-semibold ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {t("common.next")} <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
