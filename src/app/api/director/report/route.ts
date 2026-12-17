import { io } from "next/cache";
import { formatMonthLong } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { formatDateTime, toCsv } from "@/lib/admin/leads";
import { directorOrError } from "@/lib/director/auth";
import { buildMonthlyReport } from "@/lib/director/report";

/** GET /api/director/report?month=YYYY-MM — oylik hisobot, Excel'da ochiladigan CSV (";" ajratuvchi) */
export async function GET(request: Request) {
  const director = await directorOrError();
  if (director instanceof Response) return director;
  const { t, locale } = await getAdminTranslator();
  await io();
  const now = new Date();
  const r = await buildMonthlyReport(new URL(request.url).searchParams.get("month") ?? undefined, now);
  const gName = (g: { nameUz: string; nameRu: string; nameEn: string } | null) =>
    g ? (locale === "ru" ? g.nameRu : locale === "en" ? g.nameEn : g.nameUz) : "";
  const blank: unknown[] = [];

  const rows: unknown[][] = [
    [formatMonthLong(r.period.month, locale)],
    [t("director.kpi.leads"), r.kpis.leads],
    [t("director.dashboard.seriesTours"), r.tours],
    [t("director.kpi.enrolled"), r.kpis.enrolled],
    [t("director.kpi.conversion"), r.kpis.conversion === null ? "" : `${r.kpis.conversion}%`],
    [t("director.kpi.aiUsers"), r.kpis.aiUsers],
    [t("director.kpi.forecast"), r.kpis.forecast],
    blank,
    [t("director.staff.title")],
    [
      "#",
      t("director.staff.colName"),
      t("director.staff.colScore"),
      t("director.staff.colCalled"),
      t("director.staff.colSpeedMinutes"),
      t("director.staff.colTours"),
      t("director.staff.colEnrolled"),
      t("director.staff.colConversion"),
      t("director.staff.colOverdue"),
    ],
    ...r.staff.map((s, i) => [i + 1, s.label, s.score, s.called, s.avgMinutes ?? "", s.tours, s.enrolled, s.conversion === null ? "" : `${s.conversion}%`, s.overdue]),
    blank,
    [t("director.report.enrolledList", { count: r.enrolledList.length })],
    ...r.enrolledList.map((l) => [l.ticketNumber, l.childFullName, gName(l.group), l.assignedAdmin?.label ?? "", formatDateTime(l.enrolledAt)]),
    blank,
    [t("director.ai.title")],
    [t("director.ai.users"), r.ai.sessions],
    [t("director.ai.converted"), r.ai.converted],
    ...(["POSITIVE", "NEUTRAL", "NEGATIVE"] as const).map((s) => [t(`director.sentiment.${s}`), r.ai.sentiment[s]]),
    ...r.ai.topics.map((x) => [t(`director.topics.${x.topic}` as never), x.count]),
    blank,
    [t("director.finance.groupsTitle")],
    ...r.finance.groups.map((g) => [gName(g), `${g.filled}/${g.capacity}`, `${g.fillPercent}%`, g.revenue]),
  ];
  const [header, ...rest] = rows;
  return new Response(toCsv(header as string[], rest), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="smartkids-report-${r.period.month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
