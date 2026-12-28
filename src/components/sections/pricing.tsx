"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GroupView } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";
import { Savings } from "./savings";

export function Pricing({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("pricing");
  const tp = useTranslations("programs");
  const tc = useTranslations("common");
  const { openEnrollment } = useUi();
  const included = t.raw("included") as string[];

  return (
    <section id="pricing" className="section-y bg-cream">
      <div className="container-x">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />
        <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {included.map((item) => (
            <li key={item} className="flex items-center gap-3 text-lg font-medium">
              <Check className="size-5 shrink-0 text-teal-700" strokeWidth={3} aria-hidden />
              {item}
            </li>
          ))}
        </ul>

        <Reveal className="mt-10">
          <ul className="border-b border-ink/15">
            {groups.map((g) => (
              <li
                key={g.id}
                className="grid gap-x-8 gap-y-3 border-t border-ink/15 py-6 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.8fr_1.2fr_auto] lg:items-center"
              >
                <div>
                  <h3 className="text-xl font-extrabold">{g.name}</h3>
                  <p className="text-muted">{tp("ageLabel", { range: g.ageRange })}</p>
                </div>
                <p className="text-[15px] leading-relaxed text-muted sm:order-last sm:col-span-2 lg:order-none lg:col-span-1">
                  {g.features.slice(0, 4).join(", ")}
                </p>
                <div>
                  <p className="font-display text-2xl font-black whitespace-nowrap tabular-nums">
                    {g.feeLabel} <span className="font-sans text-sm font-normal text-muted">{tc("perMonth")}</span>
                  </p>
                  <p
                    className={cn(
                      "text-[15px] font-semibold",
                      g.availableSpots > 2 ? "text-teal-700" : g.availableSpots > 0 ? "text-berry-700" : "text-muted",
                    )}
                  >
                    {t(g.availableSpots === 1 || g.availableSpots === 2 ? "spotsFew" : "spotsLeft", { count: g.availableSpots })}
                  </p>
                </div>
                <Button
                  variant={g.availableSpots > 0 ? "primary" : "secondary"}
                  className="sm:justify-self-start lg:justify-self-end"
                  onClick={() => openEnrollment({ type: "ENROLLMENT", groupId: g.id })}
                >
                  {g.availableSpots > 0 ? t("apply") : tp("full")}
                </Button>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mt-12">
          <Savings groups={groups} />
        </Reveal>
      </div>
    </section>
  );
}
