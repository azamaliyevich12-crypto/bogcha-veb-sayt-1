import type { Metadata } from "next";
import { LiveNoteServer } from "@/components/admin/server-ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { toFormValues } from "@/components/admin/settings-values";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("settings.title") };
}

export default async function SettingsPage() {
  const { t } = await getAdminTranslator();
  const s = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  const initial = toFormValues(s ?? {});
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("settings.title")}</h1>
      <p className="mb-5 text-sm text-muted">{t("cms.settingsDesc")}</p>
      <LiveNoteServer liveNote={t("common.liveNote")} uzNote={t("common.uzAutoNote")} />
      <SettingsForm initial={initial} />
    </>
  );
}
