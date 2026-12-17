import { ArrowRight, Bot, Building2, History, MessagesSquare, Users, UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyStateServer, LiveNoteServer } from "@/components/admin/server-ui";
import { formatAdminDateTime } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("cms.title") };
}

/** PRD 3.3: bog'cha ma'lumotlari va AI bilimlar bazasi bo'limining bosh sahifasi */
export default async function KindergartenInfoPage() {
  const { t, locale } = await getAdminTranslator();

  const [groups, schedule, menu, knowledge, chats, changes] = await Promise.all([
    prisma.ageGroup.count({ where: { isActive: true } }),
    prisma.dailySchedule.count({ where: { isActive: true } }),
    prisma.weeklyMenu.count({ where: { isActive: true } }),
    prisma.knowledgeBase.count({ where: { isActive: true } }),
    prisma.chatSession.count(),
    prisma.adminActivity.findMany({
      where: { entity: { in: ["settings", "group", "schedule", "menu", "knowledge"] } },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, adminLabel: true, action: true, createdAt: true },
    }),
  ]);

  const sections = [
    { href: "/admin/settings", title: t("nav.settings"), desc: t("cms.settingsDesc"), icon: Building2, tone: "bg-sky-100 text-sky-700", count: null },
    { href: "/admin/groups", title: t("nav.groups"), desc: t("cms.groupsDesc"), icon: Users, tone: "bg-emerald-100 text-emerald-700", count: groups },
    { href: "/admin/menu", title: t("nav.menu"), desc: t("cms.menuDesc"), icon: UtensilsCrossed, tone: "bg-sun-100 text-sun-700", count: schedule + menu },
    { href: "/admin/ai-knowledge", title: t("nav.aiKnowledge"), desc: t("cms.aiKnowledgeDesc"), icon: Bot, tone: "bg-violet-100 text-violet-700", count: knowledge },
    { href: "/admin/chats", title: t("nav.chats"), desc: t("cms.chatsDesc"), icon: MessagesSquare, tone: "bg-teal-100 text-teal-700", count: chats },
  ];

  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("cms.title")}</h1>
      <p className="mb-5 max-w-2xl text-sm text-muted">{t("cms.subtitle")}</p>
      <LiveNoteServer liveNote={t("common.liveNote")} uzNote={t("common.uzAutoNote")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-3">
              <span className={`grid size-11 place-items-center rounded-xl ${s.tone}`}>
                <s.icon className="size-5" aria-hidden />
              </span>
              {s.count !== null && <span className="font-display text-2xl font-black text-ink tabular-nums">{s.count}</span>}
            </div>
            <h2 className="mt-4 font-display text-lg font-black">{s.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted">{s.desc}</p>
            <ArrowRight className="mt-3 size-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-700" aria-hidden />
          </Link>
        ))}
      </div>

      <section className="mt-10" aria-labelledby="recent-changes">
        <h2 id="recent-changes" className="mb-3 flex items-center gap-2 font-display text-xl font-black">
          <History className="size-5 text-slate-500" aria-hidden />
          {t("cms.recentChanges")}
        </h2>
        {changes.length === 0 ? (
          <EmptyStateServer>{t("leads.historyEmpty")}</EmptyStateServer>
        ) : (
          <ol className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {changes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-4 py-3 text-sm">
                <span className="font-semibold text-ink">{c.adminLabel}</span>
                <span className="text-slate-600">{t.has(`activity.${c.action}` as never) ? t(`activity.${c.action}` as never) : c.action}</span>
                <time className="ml-auto text-xs text-slate-400 tabular-nums" dateTime={c.createdAt.toISOString()}>
                  {formatAdminDateTime(c.createdAt, locale)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
