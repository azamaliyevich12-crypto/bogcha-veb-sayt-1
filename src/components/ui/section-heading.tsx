import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <p className="inline-flex items-center gap-2 rounded-full bg-sun-100 px-4 py-1.5 font-display text-sm font-extrabold text-sun-600">
        <span aria-hidden>★</span>
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl leading-tight font-black sm:text-[42px]">{title}</h2>
      {subtitle && <p className="mt-4 text-lg leading-relaxed text-muted">{subtitle}</p>}
    </Reveal>
  );
}
