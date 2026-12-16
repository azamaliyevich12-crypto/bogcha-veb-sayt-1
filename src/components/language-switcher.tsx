"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { motion } from "framer-motion";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export const SCROLL_KEY = "smartkids-scroll";

const labels: Record<Locale, string> = { uz: "UZ", ru: "RU", en: "EN" };
const names: Record<Locale, string> = { uz: "O‘zbekcha", ru: "Русский", en: "English" };

/** UZ | RU | EN pill-switcher */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const change = (next: Locale) => {
    if (next === locale) return;
    // Yangi tilda ham foydalanuvchi turgan joyni saqlab qolamiz (UiProvider tiklaydi)
    sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    startTransition(() => {
      router.replace(pathname, { locale: next, scroll: false });
    });
  };

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={cn("relative flex rounded-full bg-ink/5 p-1", pending && "opacity-70", className)}
    >
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => change(l)}
          aria-pressed={l === locale}
          title={names[l]}
          lang={l}
          className={cn(
            "relative z-10 h-8 w-11 cursor-pointer rounded-full font-display text-sm font-extrabold transition-colors",
            l === locale ? "text-ink" : "text-muted hover:text-ink",
          )}
        >
          {l === locale && (
            <motion.span
              layoutId="lang-pill"
              className="absolute inset-0 -z-10 rounded-full bg-white shadow-soft"
              transition={{ type: "spring", stiffness: 500, damping: 35 }}
            />
          )}
          {labels[l]}
          <span className="sr-only"> — {names[l]}</span>
        </button>
      ))}
    </div>
  );
}
