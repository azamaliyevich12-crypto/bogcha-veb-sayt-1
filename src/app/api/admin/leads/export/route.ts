import { getAdminTranslator } from "@/lib/admin/i18n";
import { formatDateTime, leadInclude, leadWhere, parseLeadFilters, toCsv } from "@/lib/admin/leads";
import { adminOrUnauthorized } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

const EXPORT_LIMIT = 10_000;

/** GET /api/admin/leads/export — joriy filtrlar bo'yicha arizalar, Excel'da ochiladigan CSV */
export async function GET(request: Request) {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;

  const { t, locale } = await getAdminTranslator();
  const filters = parseLeadFilters(new URL(request.url).searchParams);
  const leads = await prisma.lead.findMany({
    where: await leadWhere(filters),
    include: leadInclude,
    orderBy: { createdAt: "desc" },
    take: EXPORT_LIMIT,
  });

  const columns = [
    "ticket", "createdAt", "type", "status", "child", "birthDate", "age", "gender", "group", "phone",
    "address", "parent", "telegram", "language", "source", "notes", "callNotes", "nextCallAt",
  ] as const;
  const groupName = { uz: "nameUz", ru: "nameRu", en: "nameEn" } as const;

  const rows = leads.map((l) => [
    l.ticketNumber,
    formatDateTime(l.createdAt),
    t(`leads.types.${l.type}`),
    t(`leads.statusShort.${l.status}`),
    l.childFullName,
    l.childBirthDate ? l.childBirthDate.toISOString().slice(0, 10) : "",
    l.childAge != null ? String(l.childAge).replace(".", ",") : "",
    l.childGender ? t(`leads.genders.${l.childGender}`) : "",
    l.group?.[groupName[locale]] ?? "",
    l.phone,
    l.address,
    l.parentName,
    l.telegramUsername?.replace(/^@/, "") ?? "",
    t(`langs.${l.preferredLanguage}`),
    t(`leads.sources.${l.source}`),
    l.notes,
    l.callNotes,
    formatDateTime(l.nextCallAt),
  ]);

  const csv = toCsv(columns.map((c) => t(`leads.csv.${c}`)), rows);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="smartkids-arizalar-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
