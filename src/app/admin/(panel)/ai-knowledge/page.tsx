import type { Metadata } from "next";
import { KnowledgeManager } from "@/components/admin/knowledge-manager";
import { LiveNoteServer } from "@/components/admin/server-ui";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("knowledge.title") };
}

export default async function KnowledgePage({ searchParams }: PageProps<"/admin/ai-knowledge">) {
  const { t } = await getAdminTranslator();
  const sp = await searchParams;
  const items = await prisma.knowledgeBase.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });

  // AI suhbatlar sahifasidan: /admin/ai-knowledge?new=<savol>&lang=RU
  const question = typeof sp.new === "string" ? sp.new.slice(0, 300) : "";
  const lang = sp.lang === "RU" ? "Ru" : sp.lang === "EN" ? "En" : "Uz";

  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("knowledge.title")}</h1>
      <p className="mb-5 text-sm text-muted">{t("knowledge.subtitle")}</p>
      <LiveNoteServer liveNote={t("common.liveNote")} uzNote={t("common.uzAutoNote")} />
      <KnowledgeManager items={items} prefill={question ? { question, lang } : undefined} />
    </>
  );
}
