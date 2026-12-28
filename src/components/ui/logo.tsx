import { cn } from "@/lib/utils";

/** `inverse` — to'q fon uchun oq yozuv */
export function Logo({ className, name = "SmartKids", inverse }: { className?: string; name?: string; inverse?: boolean }) {
  const [first, ...rest] = name.split(/(?=[A-Z])/);
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 48 48" className="size-9 shrink-0" aria-hidden>
        <rect width="48" height="48" rx="11" fill="#0F5C5A" />
        <path d="M14 31a10 10 0 0 1 20 0Z" fill="#F2A93B" />
        <path
          d="M24 11v5M11.5 17.5l3.6 3.4M36.5 17.5l-3.6 3.4M9 36.5h30"
          stroke="#F2A93B"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className="font-display text-2xl font-black tracking-tight">
        <span className={inverse ? "text-white" : "text-ink"}>{first}</span>
        <span className={inverse ? "text-sun" : "text-teal-700"}>{rest.join("")}</span>
      </span>
    </span>
  );
}
