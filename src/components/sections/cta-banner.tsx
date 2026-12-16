"use client";

import { CalendarCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "../ui/button";
import { Reveal } from "../ui/reveal";
import { FloatingShapes } from "../floating-shapes";
import { useUi } from "../ui-provider";

export function CtaBanner() {
  const t = useTranslations("cta");
  const { openEnrollment } = useUi();
  return (
    <section className="pb-20 sm:pb-28">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-sun to-[#FFB648] px-6 py-14 text-center sm:px-16 sm:py-20">
            <FloatingShapes className="opacity-70" />
            <h2 className="relative mx-auto max-w-2xl text-3xl leading-tight font-black sm:text-5xl">{t("title")}</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-ink/80">{t("text")}</p>
            <Button
              size="lg"
              variant="secondary"
              className="relative mt-8"
              onClick={() => openEnrollment({ type: "TOUR" })}
            >
              <CalendarCheck className="size-5 text-sun-600" />
              {t("button")}
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
