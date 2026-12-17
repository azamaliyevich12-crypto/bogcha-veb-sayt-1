import Link from "next/link";
import { getAdminTranslator } from "@/lib/admin/i18n";

export default async function DirectorNotFound() {
  const { t } = await getAdminTranslator();
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="font-display text-7xl font-black text-sun">404</p>
        <h1 className="mt-2 font-display text-2xl font-black">{t("notFound.title")}</h1>
        <Link href="/director" className="mt-6 inline-flex h-11 items-center rounded-xl bg-sun px-5 font-semibold text-ink hover:bg-sun-600">
          {t("notFound.back")}
        </Link>
      </div>
    </main>
  );
}
