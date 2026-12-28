"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import type { SiteData } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

const noopSubscribe = () => () => {};

export function ScheduleMenu({ schedule, menu }: { schedule: SiteData["schedule"]; menu: SiteData["menu"] }) {
  const t = useTranslations("schedule");
  const [tab, setTab] = useState<"daily" | "menu">("daily");
  // Brauzerda bugungi kun tanlanadi (Dushanba=1). Dam olish kuni bo'lsa — birinchi kun.
  const today = useSyncExternalStore(noopSubscribe, () => ((new Date().getDay() + 6) % 7) + 1, () => null);
  const [selectedDay, setDay] = useState<number | null>(null);
  const day = selectedDay ?? (menu.some((m) => m.day === today) ? today! : (menu[0]?.day ?? 1));
  const meals = menu.find((m) => m.day === day)?.meals ?? [];

  return (
    <section id="schedule" className="section-y bg-white">
      <div className="container-x">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />

        <Reveal className="mt-8">
          <div role="tablist" className="inline-flex rounded-2xl bg-white p-1 ring-1 ring-ink/15">
            {(["daily", "menu"] as const).map((key) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  "relative cursor-pointer rounded-lg px-5 py-2.5 font-display font-extrabold transition-colors",
                  tab === key ? "text-white" : "text-muted hover:text-ink",
                )}
              >
                {tab === key && (
                  <motion.span layoutId="schedule-tab" className="absolute inset-0 -z-0 rounded-lg bg-teal-700" />
                )}
                <span className="relative">{key === "daily" ? t("tabDaily") : t("tabMenu")}</span>
              </button>
            ))}
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          {tab === "daily" ? (
            <motion.ol
              key="daily"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="mt-8 gap-x-12 sm:columns-2"
            >
              {schedule.map((item) => (
                <li key={item.id} className="flex break-inside-avoid gap-6 border-t border-ink/15 py-4">
                  <span className="w-14 shrink-0 pt-0.5 font-semibold text-teal-700 tabular-nums">{item.time}</span>
                  <div>
                    <h3 className="text-lg leading-snug font-extrabold">{item.title}</h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-muted">{item.description}</p>
                  </div>
                </li>
              ))}
            </motion.ol>
          ) : (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="mt-8"
            >
              <div className="flex gap-2 overflow-x-auto p-px pb-2">
                {menu.map((m) => (
                  <button
                    key={m.day}
                    onClick={() => setDay(m.day)}
                    aria-pressed={m.day === day}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-lg px-4 py-2 font-medium transition-colors",
                      m.day === day ? "bg-teal-100 text-teal-700" : "text-muted hover:text-ink",
                    )}
                  >
                    {t(`days.${m.day}` as "days.1")}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.ul
                  key={day}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-5"
                >
                  {meals.map((meal) => (
                    <li key={meal.id} className="border-t border-ink/15 py-5">
                      <p className="font-semibold text-teal-700">{t(`meals.${meal.mealType}` as "meals.lunch")}</p>
                      <h3 className="mt-1 text-lg leading-snug font-extrabold">{meal.title}</h3>
                      <p className="mt-1 text-[15px] text-muted">{meal.description}</p>
                    </li>
                  ))}
                </motion.ul>
              </AnimatePresence>
              <p className="mt-4 text-sm text-muted">{t("menuNote")}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
