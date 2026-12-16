"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Baby, Blocks, Check, GraduationCap, Puzzle, Users, Wallet, Armchair } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GroupView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Button } from "../ui/button";
import { Reveal } from "../ui/reveal";
import { useUi } from "../ui-provider";

const icons = [Baby, Blocks, Puzzle, GraduationCap];
const tones = [
  { bg: "bg-berry-100", fg: "text-berry-700", bar: "bg-berry" },
  { bg: "bg-sky-100", fg: "text-sky-700", bar: "bg-sky" },
  { bg: "bg-teal-100", fg: "text-teal-700", bar: "bg-teal" },
  { bg: "bg-sun-100", fg: "text-sun-700", bar: "bg-sun" },
];

/** Yosh guruhlari — interaktiv tablar */
export function Programs({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("programs");
  const { openEnrollment } = useUi();
  const [activeId, setActiveId] = useState(groups[0]?.id);
  const index = Math.max(0, groups.findIndex((g) => g.id === activeId));
  const group = groups[index];
  if (!group) return null;
  const tone = tones[index % tones.length];
  const Icon = icons[index % icons.length];
  const taken = group.capacity - group.availableSpots;

  return (
    <section id="programs" className="section-y bg-white">
      <div className="container-x">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />

        <Reveal className="mt-12">
          <div role="tablist" aria-label={t("title")} className="mx-auto grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            {groups.map((g, i) => {
              const selected = g.id === group.id;
              const GIcon = icons[i % icons.length];
              const gt = tones[i % tones.length];
              return (
                <button
                  key={g.id}
                  role="tab"
                  id={`tab-${g.slug}`}
                  aria-selected={selected}
                  aria-controls={selected ? `panel-${g.slug}` : undefined}
                  onClick={() => setActiveId(g.id)}
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-card)] p-4 text-center transition-all duration-300",
                    selected ? "bg-ink text-white shadow-lift" : "bg-cream text-ink ring-1 ring-ink/5 hover:-translate-y-1",
                  )}
                >
                  <span className={cn("grid size-11 place-items-center rounded-2xl", selected ? "bg-white/15" : gt.bg)}>
                    <GIcon className={cn("size-6", selected ? "text-white" : gt.fg)} />
                  </span>
                  <span className="font-display leading-tight font-extrabold">{g.name}</span>
                  <span className={cn("text-sm font-semibold", selected ? "text-white/70" : "text-muted")}>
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
            className="mx-auto mt-8 grid max-w-5xl gap-6 rounded-[32px] bg-cream p-6 ring-1 ring-ink/5 sm:p-10 lg:grid-cols-[1.3fr_1fr]"
          >
            <div>
              <div className="flex items-center gap-4">
                <span className={cn("grid size-16 place-items-center rounded-3xl", tone.bg)}>
                  <Icon className={cn("size-8", tone.fg)} />
                </span>
                <div>
                  <h3 className="text-2xl font-black sm:text-3xl">{group.name}</h3>
                  <p className={cn("font-display font-extrabold", tone.fg)}>{t("ageLabel", { range: group.ageRange })}</p>
                </div>
              </div>
              <p className="mt-5 text-lg leading-relaxed text-muted">{group.description}</p>

              <h4 className="mt-8 font-display text-sm font-extrabold tracking-wider text-muted uppercase">{t("activities")}</h4>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {group.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", tone.bg)}>
                      <Check className={cn("size-3.5", tone.fg)} strokeWidth={3} />
                    </span>
                    <span className="font-medium">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-white p-6 shadow-soft">
              <Stat icon={Wallet} label={t("fee")}>
                <span className="font-display text-2xl font-black">{group.feeLabel}</span>
              </Stat>
              <Stat icon={Users} label={t("capacity")}>
                <span className="font-display text-lg font-extrabold">{t("capacityValue", { count: group.capacity })}</span>
              </Stat>
              <Stat icon={Armchair} label={t("spots")}>
                <span className="font-display text-lg font-extrabold">{t("spotsValue", { count: group.availableSpots })}</span>
                <span className="mt-2 block h-2.5 w-full overflow-hidden rounded-full bg-ink/5">
                  <motion.span
                    className={cn("block h-full rounded-full", tone.bar)}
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
