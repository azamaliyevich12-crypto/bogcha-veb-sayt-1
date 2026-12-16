"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircleHeart, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SiteData } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";

export function Faq({ items }: { items: SiteData["faq"] }) {
  const t = useTranslations("faq");
  const { openChat } = useUi();
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);

  return (
    <section className="section-y">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} align="left" />
          <Reveal className="mt-8">
            <Button variant="teal" onClick={() => openChat()}>
              <MessageCircleHeart className="size-5" />
              {t("askAi")}
            </Button>
          </Reveal>
        </div>

        <div className="space-y-3">
          {items.map((item, i) => {
            const expanded = open === item.id;
            return (
              <Reveal key={item.id} delay={i * 0.04}>
                <div
                  className={cn(
                    "rounded-[var(--radius-card)] bg-white ring-1 ring-ink/5 transition-shadow",
                    expanded && "shadow-soft",
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${item.id}`}
                      aria-expanded={expanded}
                      aria-controls={`faq-a-${item.id}`}
                      onClick={() => setOpen(expanded ? null : item.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left font-display text-lg font-extrabold sm:p-6"
                    >
                      {item.question}
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full transition-all duration-300",
                          expanded ? "rotate-45 bg-sun text-ink" : "bg-sun-100 text-sun-700",
                        )}
                      >
                        <Plus className="size-5" strokeWidth={3} />
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        id={`faq-a-${item.id}`}
                        role="region"
                        aria-labelledby={`faq-q-${item.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-6 leading-relaxed text-muted sm:px-6">{item.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
