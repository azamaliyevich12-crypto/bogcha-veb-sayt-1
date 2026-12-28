"use client";

import { ArrowLeft, ArrowRight, Check, X, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type GuideStep = { icon: LucideIcon; title: string; text: string };

/** Qo'llanma ko'rsatilganini belgilaydi; birinchi marta bo'lsa — true */
function claimFirstVisit(key: string): boolean {
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
    return true;
  } catch {
    // Brauzer xotirasi yopiq: eslab qolib bo'lmaydi, har safar chiqavermasligi uchun ko'rsatmaymiz
    return false;
  }
}

/**
 * Birinchi kirishda bir marta chiqadigan qisqa qo'llanma.
 * `id` — qaysi sayt yoki panel (va kim) uchun: har biri alohida eslab qolinadi.
 */
export function WelcomeGuide({ id, steps }: { id: string; steps: GuideStep[] }) {
  const t = useTranslations("guide");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!claimFirstVisit(`smartkids-guide:${id}`)) return;
    dialogRef.current?.showModal();
    titleRef.current?.focus();
  }, [id]);

  const close = () => dialogRef.current?.close();
  const { icon: Icon, title, text } = steps[index];
  const last = index === steps.length - 1;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-6 text-ink shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md sm:rounded-3xl sm:p-8 print:hidden"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-bold text-muted">{t("step", { current: index + 1, total: steps.length })}</p>
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className="-mr-2 grid size-10 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div aria-live="polite" className="mt-4 min-h-56 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-teal-100 text-teal-700">
          <Icon className="size-10" aria-hidden />
        </span>
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="mt-5 font-display text-2xl font-black text-balance outline-none">
          {title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-pretty text-muted">{text}</p>
      </div>

      <div className="mt-5 flex justify-center gap-2" aria-hidden>
        {steps.map((step, i) => (
          <span key={step.title} className={cn("h-2 rounded-full transition-all", i === index ? "w-6 bg-teal-700" : "w-2 bg-slate-200")} />
        ))}
      </div>

      <div className="mt-6 flex gap-3">
        {index > 0 && (
          <button
            type="button"
            onClick={() => setIndex(index - 1)}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 font-bold ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t("back")}
          </button>
        )}
        <button
          type="button"
          onClick={() => (last ? close() : setIndex(index + 1))}
          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sun px-5 font-bold hover:bg-sun-600"
        >
          {last ? t("done") : t("next")}
          {last ? <Check className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
        </button>
      </div>
    </dialog>
  );
}
