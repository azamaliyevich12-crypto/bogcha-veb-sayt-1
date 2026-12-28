"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "./ui/button";
import { useUi } from "./ui-provider";

/** Telefonda bosh ekrandan pastga tushganda doim ko'rinib turadigan ariza tugmasi. O'ng tomonda chat tugmasiga joy qoldirilgan. */
export function MobileCta({ phone }: { phone: string }) {
  const t = useTranslations("tour");
  const { openEnrollment } = useUi();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("top");
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex h-20 items-center gap-2 border-t border-ink/10 bg-white pr-[88px] pl-4 sm:hidden">
      <a
        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
        aria-label={`${t("call")}: ${phone}`}
        className="grid size-14 shrink-0 place-items-center rounded-2xl text-teal-700 ring-1 ring-ink/20"
      >
        <Phone className="size-6" aria-hidden />
      </a>
      <Button className="h-14 min-w-0 flex-1 px-3 leading-tight whitespace-normal" onClick={() => openEnrollment({ type: "TOUR" })}>
        {t("short")}
      </Button>
    </div>
  );
}
