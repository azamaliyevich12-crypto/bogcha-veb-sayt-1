"use client";

import { BadgePercent, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GroupView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";

const accents = ["border-berry", "border-sky", "border-teal", "border-sun"];

export function Pricing({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("pricing");
  const tp = useTranslations("programs");
  const tc = useTranslations("common");
  const { openEnrollment } = useUi();
  const discounts = t.raw("discounts") as string[];
  // Eng ko'p o'rni band bo'lgan guruhni "ko'p tanlanadi" deb belgilaymiz
  const popularId = [...groups].sort((a, b) => b.capacity - b.availableSpots - (a.capacity - a.availableSpots))[0]?.id;

  return (
    <section id="pricing" className="section-y bg-white">
      <div className="container-x">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((g, i) => {
            const popular = g.id === popularId;
            return (
              <Reveal key={g.id} delay={i * 0.06}>
                <article
                  className={cn(
                    "relative flex h-full flex-col rounded-[var(--radius-card)] border-t-[6px] bg-cream p-6 ring-1 ring-ink/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift",
                    accents[i % accents.length],
                    popular && "bg-white shadow-lift ring-2 ring-sun",
                  )}
                >
                  {popular && (
                    <span className="absolute -top-4 right-5 rounded-full bg-sun px-3 py-1 font-display text-xs font-black text-ink">
                      {t("popular")}
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold">{g.name}</h3>
                  <p className="text-sm font-semibold text-muted">{tp("ageLabel", { range: g.ageRange })}</p>
                  <p className="mt-5 font-display text-[clamp(22px,2.2vw,28px)] leading-none font-black whitespace-nowrap">{g.feeLabel}</p>
                  <p className="mt-1 text-sm text-muted">{tc("perMonth")}</p>
                  <ul className="mt-5 flex-1 space-y-2 text-[15px]">
                    {g.features.slice(0, 3).map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-teal-700" strokeWidth={3} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <p
                    className={cn(
                      "mt-5 text-sm font-bold",
                      g.availableSpots > 0 ? (g.availableSpots <= 2 ? "text-berry-700" : "text-teal-700") : "text-muted",
                    )}
                  >
                    {t("spotsLeft", { count: g.availableSpots })}
                  </p>
                  <Button
                    className="mt-4 w-full"
                    variant={popular ? "primary" : "secondary"}
                    onClick={() => openEnrollment({ type: "ENROLLMENT", groupId: g.id })}
                  >
                    {t("apply")}
                  </Button>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mx-auto mt-10 max-w-4xl">
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-teal-100 p-6 sm:flex-row sm:items-center sm:p-7">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-teal-700">
              <BadgePercent className="size-6" />
            </span>
            <div>
              <h3 className="font-display text-lg font-black">{t("discountsTitle")}</h3>
              <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-[15px] font-medium">
                {discounts.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
