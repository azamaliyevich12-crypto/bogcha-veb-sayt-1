import type { ReactNode } from "react";
import { formatAdminNumber } from "@/lib/admin/format";
import { cn } from "@/lib/utils";
import { SERIES } from "./palette";

/**
 * Gorizontal ulush chiziqlari (server komponent): nomi, qiymati va foizi doim yozuv bilan,
 * rang faqat qo'shimcha belgi.
 */
export function ShareBars({
  items,
  locale,
  color = SERIES[0],
  empty,
}: {
  items: { key: string; name: ReactNode; value: number; hint?: ReactNode }[];
  locale: string;
  color?: string;
  empty?: ReactNode;
}) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const max = Math.max(1, ...items.map((i) => i.value));
  if (total === 0 && empty) return <>{empty}</>;
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.key}>
          <div className="mb-1 flex items-baseline gap-2 text-sm">
            <span className="flex-1 text-slate-700">{i.name}</span>
            <strong className="tabular-nums">{formatAdminNumber(i.value, locale)}</strong>
            <span className="w-10 text-right text-slate-500 tabular-nums">{total > 0 ? Math.round((i.value / total) * 100) : 0}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
          {i.hint && <p className="mt-0.5 text-xs text-slate-500">{i.hint}</p>}
        </li>
      ))}
    </ul>
  );
}

/** To'lish foizi chizig'i (guruhlar): 90%+ — yashil, 50% dan past — to'q sariq */
export function FillBar({ percent, className }: { percent: number; className?: string }) {
  const tone = percent >= 90 ? "bg-emerald-500" : percent >= 50 ? "bg-sky-500" : "bg-amber-500";
  return (
    <div className={cn("h-2.5 rounded-full bg-slate-100", className)}>
      <div className={cn("h-2.5 rounded-full", tone)} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  );
}
