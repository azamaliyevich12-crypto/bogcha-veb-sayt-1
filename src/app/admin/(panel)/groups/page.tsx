import type { Metadata } from "next";
import { GroupsManager } from "@/components/admin/groups-manager";
import { LiveNoteServer } from "@/components/admin/server-ui";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("groups.title") };
}

export default async function GroupsPage() {
  const { t } = await getAdminTranslator();
  const groups = await prisma.ageGroup.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("groups.title")}</h1>
      <p className="mb-5 text-sm text-muted">{t("cms.groupsDesc")}</p>
      <LiveNoteServer liveNote={t("common.liveNote")} uzNote={t("common.uzAutoNote")} />
      <GroupsManager groups={groups} />
    </>
  );
}
