import { cn } from "@/lib/utils";

export function Logo({ className, name = "SmartKids" }: { className?: string; name?: string }) {
  const [first, ...rest] = name.split(/(?=[A-Z])/);
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 48 48" className="size-10 shrink-0" aria-hidden>
        <circle cx="24" cy="24" r="22" fill="#FF9F1C" />
        <g stroke="#FFD58A" strokeWidth="3" strokeLinecap="round">
          <path d="M24 3v4M24 41v4M3 24h4M41 24h4M9 9l3 3M36 36l3 3M39 9l-3 3M12 36l-3 3" />
        </g>
        <circle cx="24" cy="24" r="14" fill="#FFC15E" />
        <circle cx="19" cy="22" r="2" fill="#1E293B" />
        <circle cx="29" cy="22" r="2" fill="#1E293B" />
        <path d="M18.5 27.5c3 3.5 8 3.5 11 0" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="15.5" cy="26.5" r="2" fill="#FF6B8B" opacity=".55" />
        <circle cx="32.5" cy="26.5" r="2" fill="#FF6B8B" opacity=".55" />
      </svg>
      <span className="font-display text-2xl font-black tracking-tight">
        <span className="text-ink">{first}</span>
        <span className="text-teal-700">{rest.join("")}</span>
      </span>
    </span>
  );
}
