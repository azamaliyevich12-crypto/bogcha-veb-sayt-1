import type { ReactNode } from "react";
import { FloatingShapes } from "./floating-shapes";
import { Logo } from "./ui/logo";

/** 404 va xato sahifalari uchun umumiy ko'rinish */
export function StatusPage({
  code,
  title,
  text,
  actions,
}: {
  code: string;
  title: string;
  text: string;
  actions: ReactNode;
}) {
  return (
    <main id="main" className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-16">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#FFECD1_0%,transparent_55%),radial-gradient(ellipse_at_bottom_left,#D5F5F2_0%,transparent_50%)]" />
      <FloatingShapes />
      <div className="relative max-w-lg text-center">
        <Logo className="justify-center" />
        <p className="mt-10 font-display text-[120px] leading-none font-black text-sun sm:text-[160px]" aria-hidden>
          {code}
        </p>
        <h1 className="mt-4 text-3xl font-black sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{text}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
      </div>
    </main>
  );
}
