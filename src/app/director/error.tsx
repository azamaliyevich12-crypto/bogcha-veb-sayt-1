"use client";

import { useTranslations } from "next-intl";

export default function DirectorError({ retry }: { error: Error; retry: () => void }) {
  const t = useTranslations();
  return (
    <main className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <p className="font-display text-2xl font-black">{t("errors.generic")}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-6 inline-flex h-11 cursor-pointer items-center rounded-xl bg-sun px-5 font-semibold text-ink hover:bg-sun-600"
        >
          {t("common.retry")}
        </button>
      </div>
    </main>
  );
}
