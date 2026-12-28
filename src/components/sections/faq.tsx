"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessagesSquare, Plus } from "lucide-react";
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
    <section className="section-y bg-cream">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading title={t("title")} subtitle={t("subtitle")} />
          <Reveal className="mt-8">
            <Button variant="teal" onClick={() => openChat()}>
              <MessagesSquare className="size-5" />
              {t("askAi")}
            </Button>
          </Reveal>
        </div>

        <div className="border-b border-ink/15">
          {items.map((item, i) => {
            const expanded = open === item.id;
            return (
              <Reveal key={item.id} delay={i * 0.04}>
                <div className="border-t border-ink/15">
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${item.id}`}
                      aria-expanded={expanded}
                      aria-controls={`faq-a-${item.id}`}
                      onClick={() => setOpen(expanded ? null : item.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left font-display text-lg font-extrabold hover:text-teal-700"
                    >
                      {item.question}
                      <span
                        className={cn(
                          "shrink-0 text-teal-700 transition-transform duration-200",
                          expanded && "rotate-45",
                        )}
                      >
                        <Plus className="size-5" aria-hidden />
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
                        <p className="max-w-2xl pb-6 leading-relaxed text-muted">{item.answer}</p>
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
