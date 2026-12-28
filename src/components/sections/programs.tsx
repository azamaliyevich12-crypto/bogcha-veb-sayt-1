"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Armchair, Check, Users, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GroupView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Button } from "../ui/button";
import { Reveal } from "../ui/reveal";
import { useUi } from "../ui-provider";

/** Yosh guruhlari — interaktiv tablar */
export function Programs({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("programs");
  const { openEnrollment } = useUi();
  const [activeId, setActiveId] = useState(groups[0]?.id);
  const index = Math.max(0, groups.findIndex((g) => g.id === activeId));
  const group = groups[index];
  if (!group) return null;
  const taken = group.capacity - group.availableSpots;

  return (
    <section id="programs" className="section-y bg-cream">
      <div className="container-x">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />

        <Reveal className="mt-12">
          <div role="tablist" aria-label={t("title")} className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {groups.map((g) => {
              const selected = g.id === group.id;
              return (
                <button
                  key={g.id}
                  role="tab"
                  id={`tab-${g.slug}`}
                  aria-selected={selected}
                  aria-controls={selected ? `panel-${g.slug}` : undefined}
                  onClick={() => setActiveId(g.id)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-0.5 rounded-[var(--radius-card)] px-5 py-4 text-left transition-colors",
                    selected ? "bg-teal-700 text-white" : "bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40",
                  )}
                >
                  <span className="font-display text-lg leading-tight font-extrabold">{g.name}</span>
                  <span className={cn("text-sm", selected ? "text-white/70" : "text-muted")}>
                    {t("ageLabel", { range: g.ageRange })}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={group.id}
            role="tabpanel"
            id={`panel-${group.slug}`}
            aria-labelledby={`tab-${group.slug}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 grid gap-8 rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-ink/15 sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14"
          >
            <div>
              <h3 className="text-2xl font-black sm:text-3xl">{group.name}</h3>
              <p className="mt-1 font-semibold text-teal-700">{t("ageLabel", { range: group.ageRange })}</p>
              <p className="mt-5 text-lg leading-relaxed text-muted">{group.description}</p>

              <h4 className="mt-8 text-lg font-extrabold">{t("activities")}</h4>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {group.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-1 size-4 shrink-0 text-teal-700" strokeWidth={3} aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-4 lg:border-l lg:border-ink/15 lg:pl-14">
              <Stat icon={Wallet} label={t("fee")}>
                <span className="font-display text-2xl font-black">{group.feeLabel}</span>
              </Stat>
              <Stat icon={Users} label={t("capacity")}>
                <span className="font-display text-lg font-extrabold">{t("capacityValue", { count: group.capacity })}</span>
              </Stat>
              <Stat icon={Armchair} label={t("spots")}>
                <span className="font-display text-lg font-extrabold">{t("spotsValue", { count: group.availableSpots })}</span>
                <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-ink/5">
                  <motion.span
                    className={"block h-full rounded-full bg-teal-700"}
                    initial={{ width: 0 }}
                    animate={{ width: `${(taken / group.capacity) * 100}%` }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              </Stat>
              <Button className="mt-auto w-full" onClick={() => openEnrollment({ type: "ENROLLMENT", groupId: group.id })}>
                {group.availableSpots > 0 ? t("apply") : t("full")}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function Stat({ icon: Icon, label, children }: { icon: typeof Users; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border-b border-ink/5 pb-4 last-of-type:border-0">
      <Icon className="mt-1 size-5 shrink-0 text-muted" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-muted">{label}</p>
        {children}
      </div>
    </div>
  );
}
