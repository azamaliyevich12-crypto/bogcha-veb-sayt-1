"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SiteData } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

/** Chizma rasmlar bitta rangda ko'rsatiladi; haqiqiy fotosuratlar o'z rangida qoladi */
const DRAWING = "mix-blend-luminosity";

export function Gallery({ items }: { items: SiteData["gallery"] }) {
  const t = useTranslations("gallery");
  const [index, setIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const go = useCallback(
    (step: number) => {
      setDirection(step);
      setIndex((i) => (i === null ? i : (i + step + items.length) % items.length));
    },
    [items.length],
  );
  const close = useCallback(() => {
    setIndex(null);
    lastTrigger.current?.focus();
  }, []);

  useEffect(() => {
    if (index === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, go, close]);

  const current = index !== null ? items[index] : null;

  return (
    <section id="gallery" className="section-y bg-white">
      <div className="container-x">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <Reveal key={item.id} delay={(i % 3) * 0.05} className="aspect-[3/2]">
              <button
                type="button"
                onClick={(e) => {
                  lastTrigger.current = e.currentTarget;
                  setDirection(0);
                  setIndex(i);
                }}
                aria-label={t("open", { title: item.title })}
                className="group relative h-full w-full cursor-zoom-in overflow-hidden rounded-[var(--radius-card)] bg-[#6f8f8c]"
              >
                <Image
                  src={item.imageUrl}
                  alt=""
                  fill
                  unoptimized={item.imageUrl.endsWith(".svg")}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className={cn("object-cover", item.imageUrl.endsWith(".svg") && DRAWING)}
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-ink/70 to-transparent p-4 pt-12 text-left">
                  <span className="font-display text-lg font-extrabold text-white">{item.title}</span>
                  <span className="grid size-9 place-items-center rounded-full bg-white/90 text-ink opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="size-4" />
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {current && index !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.title}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="absolute top-4 right-4 grid size-12 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="size-6" />
            </button>

            <div className="relative w-full max-w-[min(64rem,calc((100dvh-9rem)*4/3))]" onClick={(e) => e.stopPropagation()}>
              <AnimatePresence mode="popLayout" custom={direction}>
                <motion.div
                  key={current.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 60, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: direction * -60, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-[#6f8f8c]"
                >
                  <Image
                    src={current.imageUrl}
                    alt={current.title}
                    fill
                    unoptimized={current.imageUrl.endsWith(".svg")}
                    sizes="90vw"
                    className={cn("object-cover", current.imageUrl.endsWith(".svg") && DRAWING)}
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t("prev")}
                className="absolute top-1/2 left-2 grid size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-lift sm:-left-6"
              >
                <ChevronLeft className="size-6" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t("next")}
                className="absolute top-1/2 right-2 grid size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-lift sm:-right-6"
              >
                <ChevronRight className="size-6" />
              </button>
            </div>

            <p className="mt-5 font-display text-lg font-extrabold text-white" onClick={(e) => e.stopPropagation()}>
              {current.title}
              <span className="ml-3 text-white/60">{t("counter", { current: index + 1, total: items.length })}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
