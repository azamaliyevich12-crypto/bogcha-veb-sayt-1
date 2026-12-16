"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Apple, BookOpen, Blocks, Clock, Coffee, Cookie, DoorOpen, Home, Moon, Palette, Soup, Sparkles, Trees, Utensils,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { SiteData } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../ui/section-heading";
import { Reveal } from "../ui/reveal";

const scheduleIcons: Record<string, LucideIcon> = {
  "door-open": DoorOpen, coffee: Coffee, sparkles: Sparkles, "book-open": BookOpen, apple: Apple, trees: Trees,
  utensils: Utensils, moon: Moon, cookie: Cookie, palette: Palette, blocks: Blocks, soup: Soup, home: Home,
};

const mealStyle: Record<string, { icon: LucideIcon; tone: string }> = {
  breakfast: { icon: Coffee, tone: "bg-sun-100 text-sun-700" },
  snack: { icon: Apple, tone: "bg-teal-100 text-teal-700" },
  lunch: { icon: Soup, tone: "bg-sky-100 text-sky-700" },
  afternoon: { icon: Cookie, tone: "bg-berry-100 text-berry-700" },
  dinner: { icon: Utensils, tone: "bg-sun-100 text-sun-700" },
};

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
    <section id="schedule" className="section-y relative overflow-hidden">
      <div className="container-x">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />

        <Reveal className="mt-10 flex justify-center">
          <div role="tablist" className="inline-flex rounded-full bg-white p-1.5 shadow-soft ring-1 ring-ink/5">
            {(["daily", "menu"] as const).map((key) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  "relative cursor-pointer rounded-full px-6 py-3 font-display font-extrabold transition-colors",
                  tab === key ? "text-white" : "text-muted hover:text-ink",
                )}
              >
                {tab === key && (
                  <motion.span layoutId="schedule-tab" className="absolute inset-0 -z-0 rounded-full bg-teal-700" />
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
              className="relative mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {schedule.map((item, i) => {
                const Icon = scheduleIcons[item.icon ?? ""] ?? Clock;
                return (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-start gap-4 rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-100 text-teal-700">
                      <Icon className="size-6" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-black text-sun-700">{item.time}</p>
                      <h3 className="text-lg leading-snug font-extrabold">{item.title}</h3>
                      <p className="mt-0.5 text-[15px] leading-relaxed text-muted">{item.description}</p>
                    </div>
                  </motion.li>
                );
              })}
            </motion.ol>
          ) : (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="mx-auto mt-12 max-w-5xl"
            >
              <div className="flex gap-2 overflow-x-auto pb-2 sm:justify-center">
                {menu.map((m) => (
                  <button
                    key={m.day}
                    onClick={() => setDay(m.day)}
                    aria-pressed={m.day === day}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-2xl px-5 py-3 font-display font-extrabold transition-all",
                      m.day === day ? "bg-sun text-ink shadow-soft" : "bg-white text-muted ring-1 ring-ink/5 hover:text-ink",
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
                  className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                  {meals.map((meal) => {
                    const style = mealStyle[meal.mealType] ?? mealStyle.lunch;
                    const Icon = style.icon;
                    return (
                      <li key={meal.id} className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5">
                        <span className={cn("grid size-11 place-items-center rounded-2xl", style.tone)}>
                          <Icon className="size-5" />
                        </span>
                        <p className="mt-4 font-display text-xs font-black tracking-wider text-muted uppercase">
                          {t(`meals.${meal.mealType}` as "meals.lunch")}
                        </p>
                        <h3 className="mt-1 leading-snug font-extrabold">{meal.title}</h3>
                        <p className="mt-1 text-sm text-muted">{meal.description}</p>
                      </li>
                    );
                  })}
                </motion.ul>
              </AnimatePresence>
              <p className="mt-6 text-center text-sm text-muted">{t("menuNote")}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
