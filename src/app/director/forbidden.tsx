import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { getAdminTranslator } from "@/lib/admin/i18n";

/** 403: oddiy admin kodi bilan boshliq paneliga kirishga urinish */
export default async function DirectorForbidden() {
  const { t } = await getAdminTranslator();
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-berry-100 text-berry-700">
          <ShieldAlert className="size-8" aria-hidden />
        </span>
        <p className="mt-4 font-display text-6xl font-black text-berry">403</p>
        <h1 className="mt-2 font-display text-2xl font-black">{t("director.forbidden.title")}</h1>
        <p className="mt-2 text-muted">{t("director.forbidden.text")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/admin" className="inline-flex h-11 items-center rounded-xl bg-sun px-5 font-semibold text-ink hover:bg-sun-600">
            {t("director.forbidden.toAdmin")}
          </Link>
          <Link href="/director/login" className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 font-semibold text-ink hover:bg-slate-50">
            {t("director.forbidden.otherCode")}
          </Link>
        </div>
      </div>
    </main>
  );
}
