"use client";

import { CalendarCheck, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "../ui/button";
import { Reveal } from "../ui/reveal";
import { useUi } from "../ui-provider";

/** Oxirgi chaqiriq: qabul tartibi, ekskursiya va telefon */
export function CtaBanner({ phone }: { phone: string }) {
  const t = useTranslations("cta");
  const { openEnrollment } = useUi();
  const steps = t.raw("steps") as { title: string; text: string }[];
  return (
    <section className="section-y bg-teal-700 text-white">
      <Reveal className="container-x grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 className="text-4xl leading-tight font-black sm:text-5xl">{t("title")}</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-white/85">{t("text")}</p>
          <div className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Button size="lg" onClick={() => openEnrollment({ type: "TOUR" })}>
              <CalendarCheck className="size-5" aria-hidden />
              {t("button")}
            </Button>
            <a
              href={`tel:${phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex items-center gap-2.5 text-lg font-semibold whitespace-nowrap hover:text-sun"
            >
              <Phone className="size-5 text-sun" aria-hidden />
              {phone}
            </a>
          </div>
        </div>
        <ol>
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-5 border-t border-white/20 py-4">
              <span className="w-5 shrink-0 font-display text-xl font-black text-sun" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-extrabold">{step.title}</h3>
                <p className="text-white/80">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
