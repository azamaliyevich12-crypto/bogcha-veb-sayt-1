"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SiteData } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

const avatarTones = ["bg-sun-100 text-sun-700", "bg-teal-100 text-teal-700", "bg-sky-100 text-sky-700", "bg-berry-100 text-berry-700"];

export function Testimonials({ items }: { items: SiteData["testimonials"] }) {
  const t = useTranslations("testimonials");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 7000);
    return () => clearInterval(id);
  }, [paused, items.length]);

  if (items.length === 0) return null;
  const item = items[index];
  const go = (step: number) => setIndex((i) => (i + step + items.length) % items.length);

  return (
    <section className="section-y bg-white" aria-roledescription="carousel">
      <div className="container-x">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />

        <Reveal className="mx-auto mt-12 max-w-3xl">
          <div
            className="relative rounded-[32px] bg-cream p-8 ring-1 ring-ink/5 sm:p-12"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <Quote className="absolute top-8 right-8 size-14 text-sun/25" aria-hidden />
            <AnimatePresence mode="wait">
              <motion.figure
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                aria-live="polite"
              >
                <div className="flex gap-1" role="img" aria-label={`${item.rating}/5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn("size-5", i < item.rating ? "fill-sun text-sun" : "text-ink/15")}
                      aria-hidden
                    />
                  ))}
                </div>
                <blockquote className="mt-5 font-display text-xl leading-relaxed font-bold sm:text-2xl">
                  “{item.text}”
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-4">
                  <span
                    className={cn(
                      "grid size-14 place-items-center rounded-2xl font-display text-xl font-black",
                      avatarTones[index % avatarTones.length],
                    )}
                    aria-hidden
                  >
                    {item.author.charAt(0)}
                  </span>
                  <span>
                    <span className="block font-display text-lg font-extrabold">{item.author}</span>
                    <span className="text-muted">{item.role}</span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>

            <div className="mt-8 flex items-center justify-between">
              <div className="flex gap-2">
                {items.map((it, i) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={t("goTo", { index: i + 1 })}
                    aria-current={i === index}
                    className={cn(
                      "h-2.5 cursor-pointer rounded-full transition-all",
                      i === index ? "w-8 bg-sun" : "w-2.5 bg-ink/15 hover:bg-ink/30",
                    )}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("prev")}
                  className="grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-soft hover:-translate-y-0.5"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("next")}
                  className="grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-soft hover:-translate-y-0.5"
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
