import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PERIODS, type Period } from "@/lib/director/period";
import { cn } from "@/lib/utils";

/** Davr filtri (PRD 3.1): oddiy havolalar + maxsus oraliq formasi — JavaScript'siz ham ishlaydi */
export function PeriodFilter({
  period,
  basePath,
  labels,
  extra,
}: {
  period: Pick<Period, "key" | "fromInput" | "toInput">;
  basePath: string;
  labels: Record<(typeof PERIODS)[number] | "from" | "to" | "apply" | "label", string>;
  /** Boshqa URL parametrlari (masalan, sahifa filtri) saqlanadi */
  extra?: Record<string, string>;
}) {
  const href = (key: string) => `${basePath}?${new URLSearchParams({ ...extra, period: key })}`;
  return (
    <div className="mb-6 space-y-3 print:hidden">
      <nav aria-label={labels.label} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {PERIODS.filter((p) => p !== "custom").map((p) => (
          <Link
            key={p}
            href={href(p)}
            aria-current={period.key === p ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap ring-1 transition",
              period.key === p ? "bg-ink text-white ring-ink" : "bg-white text-slate-600 ring-slate-200 hover:text-ink hover:ring-slate-300",
            )}
          >
            {labels[p]}
          </Link>
        ))}
      </nav>
      <form method="get" action={basePath} className="flex flex-wrap items-end gap-2 text-sm">
        {Object.entries(extra ?? {}).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <input type="hidden" name="period" value="custom" />
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">{labels.from}</span>
          <input
            type="date"
            name="from"
            defaultValue={period.fromInput}
            required
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-ink"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">{labels.to}</span>
          <input type="date" name="to" defaultValue={period.toInput} required className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-ink" />
        </label>
        <button
          type="submit"
          className={cn(
            "h-9 cursor-pointer rounded-lg px-3.5 font-semibold ring-1 transition",
            period.key === "custom" ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-slate-200 hover:bg-slate-50",
          )}
        >
          {labels.custom}
        </button>
      </form>
    </div>
  );
}

/** O'sish/kamayish foizi (o'tgan davrga nisbatan). Rang yozuv va o'q belgisi bilan birga. */
export function Growth({ value, label }: { value: number | null; label: string }) {
  // Oldingi davr 0 bo'lsa foiz ma'nosiz: kartochkada oldingi qiymat alohida ko'rsatiladi
  if (value === null) return null;
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold",
        value > 0 ? "bg-emerald-50 text-emerald-700" : value < 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600",
      )}
      title={label}
    >
      <Icon className="size-3.5" aria-hidden />
      {value > 0 ? "+" : ""}
      {value}%<span className="sr-only"> {label}</span>
    </span>
  );
}

export function Kpi({
  label,
  value,
  icon: Icon,
  tone,
  children,
  href,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone: string;
  children?: ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-600">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-black break-words text-ink tabular-nums">{value}</p>
      {children && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">{children}</div>}
    </>
  );
  const cls = "block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition hover:-translate-y-0.5 hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  id,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5", className)} aria-label={title}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-black">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Reytingdagi o'rin: 1 — oltin, 2 — kumush, 3 — bronza */
export function RankBadge({ rank, label }: { rank: number; label: string }) {
  const tone =
    rank === 1
      ? "bg-amber-400 text-amber-950 ring-amber-500"
      : rank === 2
        ? "bg-slate-300 text-slate-800 ring-slate-400"
        : rank === 3
          ? "bg-orange-300 text-orange-950 ring-orange-400"
          : "bg-slate-100 text-slate-600 ring-slate-200";
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full font-display text-sm font-black ring-1", tone)} title={label}>
      {rank}
      <span className="sr-only">{label}</span>
    </span>
  );
}
