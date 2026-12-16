"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Camera, CalendarCheck, Languages, MessageCircleHeart, Utensils } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "../ui/button";
import { FloatingShapes } from "../floating-shapes";
import { useUi } from "../ui-provider";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const t = useTranslations("hero");
  const { openEnrollment, openChat } = useUi();
  const reduce = useReducedMotion();

  const fadeUp = (delay: number) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

  const trust = [
    { icon: Camera, label: t("trustCctv"), color: "bg-sky-100 text-sky-700" },
    { icon: Utensils, label: t("trustFood"), color: "bg-teal-100 text-teal-700" },
    { icon: Languages, label: t("trustEnglish"), color: "bg-berry-100 text-berry-700" },
  ];

  return (
    <section id="top" className="relative -mt-[76px] overflow-hidden pt-[76px]">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#FFECD1_0%,transparent_55%),radial-gradient(ellipse_at_bottom_left,#D5F5F2_0%,transparent_50%)]" />
      <FloatingShapes />

      <div className="relative container-x grid items-center gap-14 pt-10 pb-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-16 lg:pb-28">
        <div>
          <motion.p
            {...fadeUp(0)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-display text-sm font-extrabold text-teal-700 shadow-soft"
          >
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-teal" />
            </span>
            {t("badge")}
          </motion.p>

          <motion.h1
            {...fadeUp(0.08)}
            className="mt-6 text-[40px] leading-[1.08] font-black tracking-tight sm:text-6xl lg:text-[52px] xl:text-[64px]"
          >
            {t("titleStart")}{" "}
            <span className="box-decoration-clone bg-[linear-gradient(transparent_64%,#FFDDAE_64%,#FFDDAE_88%,transparent_88%)] text-sun-700">
              {t("titleHighlight")}
            </span>{" "}
            {t("titleEnd")}
          </motion.h1>

          <motion.p {...fadeUp(0.16)} className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            {t("subtitle")}
          </motion.p>

          <motion.div {...fadeUp(0.24)} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => openEnrollment({ type: "TOUR" })}>
              <CalendarCheck className="size-5" />
              {t("ctaTour")}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => openChat()}>
              <MessageCircleHeart className="size-5 text-teal-700" />
              {t("ctaAi")}
            </Button>
          </motion.div>

          <motion.ul {...fadeUp(0.32)} className="mt-10 flex flex-wrap gap-3">
            {trust.map(({ icon: Icon, label, color }) => (
              <li key={label} className="flex items-center gap-2.5 rounded-2xl bg-white py-2 pr-4 pl-2 shadow-soft">
                <span className={`grid size-9 place-items-center rounded-xl ${color}`}>
                  <Icon className="size-[18px]" />
                </span>
                <span className="text-sm font-semibold">{label}</span>
              </li>
            ))}
          </motion.ul>
        </div>

        <HeroCollage />
      </div>
    </section>
  );
}

function HeroCollage() {
  const t = useTranslations("hero");
  const reduce = useReducedMotion();
  const float = (dy: number, duration: number) =>
    reduce ? {} : { animate: { y: [0, -dy, 0] }, transition: { duration, repeat: Infinity, ease: "easeInOut" as const } };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.15, ease }}
      className="relative mx-auto aspect-[1/1] w-full max-w-[560px]"
    >
      <div className="absolute inset-[6%] rounded-[44%_56%_52%_48%/48%_44%_56%_52%] bg-sun-100" />

      <div className="absolute top-[4%] left-[6%] w-[62%] rotate-[-4deg] overflow-hidden rounded-[28px] border-[6px] border-white shadow-lift">
        <Image src="/gallery/playroom.svg" alt="" unoptimized width={800} height={600} priority className="h-auto w-full" />
      </div>
      <div className="absolute right-[2%] bottom-[16%] w-[54%] rotate-[5deg] overflow-hidden rounded-[28px] border-[6px] border-white shadow-lift">
        <Image src="/gallery/yard.svg" alt="" unoptimized width={800} height={600} priority className="h-auto w-full" />
      </div>
      <div className="absolute bottom-[2%] left-[10%] w-[40%] rotate-[-2deg] overflow-hidden rounded-[24px] border-[6px] border-white shadow-lift">
        <Image src="/gallery/classroom.svg" alt="" unoptimized width={800} height={600} className="h-auto w-full" />
      </div>

      <motion.div
        {...float(10, 5)}
        className="absolute top-[6%] right-[2%] rounded-3xl bg-white px-5 py-4 shadow-lift"
      >
        <p className="font-display text-3xl font-black text-teal-700">12–15</p>
        <p className="max-w-[9rem] text-sm leading-snug font-semibold text-muted">{t("statGroup")}</p>
      </motion.div>
      <motion.div
        {...float(8, 6)}
        className="absolute right-[6%] bottom-[0%] rounded-3xl bg-white px-5 py-4 shadow-lift"
      >
        <p className="font-display text-3xl font-black text-sun-700">1.5–7</p>
        <p className="max-w-[9rem] text-sm leading-snug font-semibold text-muted">{t("statAge")}</p>
      </motion.div>
    </motion.div>
  );
}
