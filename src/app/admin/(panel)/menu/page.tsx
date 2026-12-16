import type { Metadata } from "next";
import { ScheduleManager, WeeklyMenuManager } from "@/components/admin/menu-manager";
import { LiveNoteServer } from "@/components/admin/server-ui";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("menu.title") };
}

export default async function MenuPage() {
  const { t } = await getAdminTranslator();
  const [schedule, menu] = await Promise.all([
    prisma.dailySchedule.findMany({ orderBy: [{ time: "asc" }, { sortOrder: "asc" }] }),
    prisma.weeklyMenu.findMany({ orderBy: [{ dayOfWeek: "asc" }, { sortOrder: "asc" }] }),
  ]);
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("menu.title")}</h1>
      <p className="mb-5 text-sm text-muted">{t("cms.menuDesc")}</p>
      <LiveNoteServer liveNote={t("common.liveNote")} uzNote={t("common.uzAutoNote")} />

      <section aria-labelledby="schedule-title" className="mb-10">
        <h2 id="schedule-title" className="mb-2 font-display text-xl font-black">
          {t("menu.scheduleTitle")}
        </h2>
        <ScheduleManager items={schedule} />
      </section>

      <section aria-labelledby="menu-title">
        <h2 id="menu-title" className="mb-2 font-display text-xl font-black">
          {t("menu.menuTitle")}
        </h2>
        <WeeklyMenuManager items={menu} />
      </section>
    </>
  );
}
