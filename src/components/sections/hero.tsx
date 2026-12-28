"use client";

import { useSyncExternalStore } from "react";
import { Camera, CalendarCheck, Languages, MessagesSquare, Utensils } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GroupView, SiteData } from "@/lib/data";
import { currentActivity, tashkentClock } from "@/lib/day-clock";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";

export function Hero({ schedule, groups }: { schedule: SiteData["schedule"]; groups: GroupView[] }) {
  const t = useTranslations("hero");
  const { openEnrollment, openChat } = useUi();
  const spots = groups.reduce((sum, g) => sum + g.availableSpots, 0);
  const trust = [
    { icon: Camera, label: t("trustCctv") },
    { icon: Utensils, label: t("trustFood") },
    { icon: Languages, label: t("trustEnglish") },
  ];

  return (
    <section id="top" className="bg-cream">
      <div className="container-x grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold text-teal-700">
            {t("badge")}
            {spots > 0 && <span className="rounded-lg bg-sun px-3 py-1 text-ink">{t("spotsTotal", { count: spots })}</span>}
          </p>
          <h1 className="mt-4 text-[38px] leading-[1.08] font-black sm:text-6xl lg:text-[52px] xl:text-[62px]">
            <span className="block">{t("titleStart")}</span>
            <span className="block text-teal-700">{t("titleEnd")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted sm:text-xl">{t("subtitle")}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => openEnrollment({ type: "TOUR" })}>
              <CalendarCheck className="size-5" aria-hidden />
              {t("ctaTour")}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => openChat()}>
              <MessagesSquare className="size-5 text-teal-700" aria-hidden />
              {t("ctaAi")}
            </Button>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-[15px] font-medium">
                <Icon className="size-[18px] text-teal-700" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <TodayPanel schedule={schedule} groups={groups} />
      </div>
    </section>
  );
}

const ROWS = 5;
const everyHalfMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
};

/** Bog'chada hozir nima bo'layotgani va bo'sh o'rinlar — ikkalasi ham bazadagi haqiqiy ma'lumot */
function TodayPanel({ schedule, groups }: { schedule: SiteData["schedule"]; groups: GroupView[] }) {
  const t = useTranslations("hero");
  const tp = useTranslations("programs");
  const clock = useSyncExternalStore(everyHalfMinute, () => tashkentClock(), () => null);
  const current = currentActivity(schedule.map((s) => s.time), clock);
  const from = Math.max(0, Math.min(current ?? 0, schedule.length - ROWS));

  return (
    <div className="rounded-3xl bg-teal-700 p-6 text-white shadow-lift sm:p-8">
      <h2 className="text-xl font-extrabold">{current === null ? t("panelDay") : t("panelNow")}</h2>
      <ol className="mt-4">
        {schedule.slice(from, from + ROWS).map((item, i) => {
          const now = from + i === current;
          return (
            <li
              key={item.id}
              aria-current={now ? "time" : undefined}
              className={cn(
                "flex items-baseline gap-4 border-t border-white/15 py-2.5",
                now ? "text-lg font-semibold text-sun" : "text-white/85",
              )}
            >
              <span className="w-12 shrink-0 tabular-nums">{item.time.split(/\s*[–-]\s*/)[0]}</span>
              <span>{item.title}</span>
            </li>
          );
        })}
      </ol>

      <h2 className="mt-7 text-xl font-extrabold">{t("panelSpots")}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-6">
        {groups.map((g) => (
          <li key={g.id} className="flex items-center justify-between gap-3 border-t border-white/15 py-2.5">
            <span className="text-white/85">{tp("ageLabel", { range: g.ageRange })}</span>
            <span className={cn("text-lg font-bold tabular-nums", g.availableSpots > 0 ? "text-sun" : "text-white/50")}>
              {g.availableSpots}
            </span>
          </li>
        ))}
      </ul>
      <a href="#pricing" className="mt-4 inline-block font-semibold underline underline-offset-4 hover:text-sun">
        {t("panelLink")}
      </a>
    </div>
  );
}
