import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function SectionHeading({ title, subtitle, className }: { title: string; subtitle?: string; className?: string }) {
  return (
    <Reveal className={cn("max-w-2xl", className)}>
      <h2 className="text-3xl leading-tight font-black sm:text-[40px]">{title}</h2>
      {subtitle && <p className="mt-4 text-lg leading-relaxed text-pretty text-muted">{subtitle}</p>}
    </Reveal>
  );
}
