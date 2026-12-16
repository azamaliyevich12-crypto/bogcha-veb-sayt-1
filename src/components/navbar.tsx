"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Logo } from "./ui/logo";
import { Button } from "./ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { useUi } from "./ui-provider";
import { NAV_ITEMS } from "./nav-items";


export function Navbar({ name }: { name: string }) {
  const t = useTranslations("nav");
  const { openEnrollment } = useUi();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Hozir ko'rinib turgan bo'limni menyuda belgilash
  useEffect(() => {
    const sections = NAV_ITEMS.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled || open ? "bg-cream/85 shadow-[0_1px_0_rgb(30_41_59/0.06)] backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <nav className="container-x flex h-[76px] items-center justify-between gap-4">
        <a href="#top" aria-label={name} className="shrink-0" onClick={() => setOpen(false)}>
          <Logo name={name} />
        </a>

        <ul className="hidden items-center gap-1 xl:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={cn(
                  "rounded-full px-3.5 py-2 font-display text-[15px] font-bold transition-colors",
                  active === item.id ? "bg-sun-100 text-sun-600" : "text-ink/75 hover:text-ink",
                )}
              >
                {t(item.key)}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <LanguageSwitcher className="hidden sm:flex" />
          <Button size="sm" className="hidden md:inline-flex" onClick={() => openEnrollment()}>
            {t("enroll")}
          </Button>
          <button
            type="button"
            className="grid size-11 cursor-pointer place-items-center rounded-2xl bg-white shadow-soft xl:hidden"
            aria-label={open ? t("closeMenu") : t("openMenu")}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "100dvh" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden xl:hidden"
          >
            <div className="container-x flex flex-col gap-2 pt-4 pb-32">
              {NAV_ITEMS.map((item, i) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="rounded-2xl bg-white px-5 py-4 font-display text-lg font-extrabold shadow-soft"
                >
                  {t(item.key)}
                </motion.a>
              ))}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <LanguageSwitcher />
                <Button
                  onClick={() => {
                    setOpen(false);
                    openEnrollment();
                  }}
                >
                  {t("enroll")}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
