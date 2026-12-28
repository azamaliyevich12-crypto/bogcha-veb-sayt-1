"use client";

import { CalendarCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";

/** Sahifa o'rtasidagi reklama: bepul ekskursiya va uning soatlari */
export function TourBand() {
  const t = useTranslations("tour");
  const { openEnrollment } = useUi();
  return (
    <section aria-labelledby="tour-title" className="bg-sun text-ink">
      <div className="container-x flex flex-col gap-6 py-10 lg:flex-row lg:items-center lg:justify-between lg:py-12">
        <div>
          <h2 id="tour-title" className="text-3xl leading-tight font-black sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-2 max-w-2xl text-lg text-pretty">{t("text")}</p>
        </div>
        <Button size="lg" variant="teal" className="shrink-0" onClick={() => openEnrollment({ type: "TOUR" })}>
          <CalendarCheck className="size-5" aria-hidden />
          {t("button")}
        </Button>
      </div>
    </section>
  );
}
