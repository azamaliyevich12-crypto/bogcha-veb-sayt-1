import type { Metadata } from "next";
import { AccessCodesManager } from "@/components/director/access-codes-manager";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { codeSelect } from "@/lib/director/codes";
import { directorPage } from "@/lib/director/page";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.codes.title") };
}

export default async function AccessCodesPage() {
  const { director, t } = await directorPage();
  const items = await prisma.adminAccessCode.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "asc" }], select: codeSelect });
  return (
    <>
      <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{t("director.codes.title")}</h1>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-muted">{t("director.codes.subtitle")}</p>
      <AccessCodesManager
        currentId={director.id}
        items={items.map((i) => ({ ...i, lastUsedAt: i.lastUsedAt?.toISOString() ?? null, createdAt: i.createdAt.toISOString() }))}
      />
    </>
  );
}
