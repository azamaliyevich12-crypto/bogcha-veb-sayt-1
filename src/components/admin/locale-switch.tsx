"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils";

const LOCALES = ["uz", "ru", "en"] as const;
const COOKIE = "smartkids_admin_locale";

/** Til tanlovi bir yil eslab qolinadi */
function rememberLocale(locale: string) {
  document.cookie = `${COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** Admin panel tili: cookie'da saqlanadi, sahifa qayta yuklanmasdan yangilanadi */
export function LocaleSwitch({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    rememberLocale(next);
    startTransition(() => router.refresh());
  }

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={cn(
        "inline-flex rounded-xl p-1",
        tone === "dark" ? "bg-white/10" : "bg-slate-100",
        pending && "opacity-60",
        className,
      )}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => change(l)}
          className={cn(
            "h-8 min-w-11 cursor-pointer rounded-lg px-2 text-xs font-bold tracking-wide uppercase transition",
            locale === l
              ? "bg-white text-ink shadow-sm"
              : tone === "dark"
                ? "text-white/70 hover:text-white"
                : "text-slate-500 hover:text-ink",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
