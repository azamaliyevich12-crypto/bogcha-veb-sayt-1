"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { formatAdminNumber } from "@/lib/admin/format";
import { CHROME } from "./palette";

export type Series = { key: string; name: string; color: string };
export type Row = { label: string; [key: string]: string | number };

type TooltipPayload = { dataKey?: string | number; value?: number | string; color?: string; name?: string };

/** Qiymat oldinda, nomi keyin; har bir qator chiziqcha bilan belgilanadi */
function ChartTooltip({
  active,
  payload,
  label,
  series,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
  series: Series[];
}) {
  const locale = useLocale();
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-semibold text-slate-600">{label}</p>
      {series.map((s) => {
        const item = payload.find((p) => p.dataKey === s.key);
        return (
          <p key={s.key} className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded" style={{ background: s.color }} aria-hidden />
            <strong className="text-ink tabular-nums">{formatAdminNumber(Number(item?.value ?? 0), locale)}</strong>
            <span className="text-slate-600">{s.name}</span>
          </p>
        );
      })}
    </div>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/** Grafik ostidagi jadval ko'rinishi: qiymatlar rangsiz ham o'qiladi */
export function TableView({ rows, series, firstColumn }: { rows: Row[]; series: Series[]; firstColumn: string }) {
  const t = useTranslations("director.charts");
  const locale = useLocale();
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-semibold text-slate-600 hover:text-ink">{t("tableView")}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-max text-left">
          <thead className="text-xs text-slate-500">
            <tr>
              <th className="py-1.5 pr-4 font-semibold">{firstColumn}</th>
              {series.map((s) => (
                <th key={s.key} className="py-1.5 pr-4 text-right font-semibold">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="py-1.5 pr-4 text-slate-600">{r.label}</td>
                {series.map((s) => (
                  <td key={s.key} className="py-1.5 pr-4 text-right font-semibold tabular-nums">
                    {formatAdminNumber(Number(r[s.key] ?? 0), locale)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Ustunli grafik: bir yoki bir nechta qator (masalan, oylar bo'yicha arizalar / ekskursiyalar / qabul) */
export function ColumnChart({
  rows,
  series,
  ariaLabel,
  firstColumn,
  height = 260,
}: {
  rows: Row[];
  series: Series[];
  ariaLabel: string;
  firstColumn: string;
  height?: number;
}) {
  const locale = useLocale();
  const many = rows.length > 16;
  return (
    <figure>
      {series.length > 1 && (
        <div className="mb-3">
          <Legend series={series} />
        </div>
      )}
      <div role="img" aria-label={ariaLabel} style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
          <BarChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: -16 }} barGap={2} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={CHROME.grid} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: CHROME.axis }}
              tick={{ fill: CHROME.ink2, fontSize: 12 }}
              interval={many ? "preserveStartEnd" : 0}
              minTickGap={8}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: CHROME.ink2, fontSize: 12 }}
              tickFormatter={(v: number) => formatAdminNumber(v, locale)}
            />
            <Tooltip cursor={{ fill: "rgba(15,23,42,0.04)" }} content={<ChartTooltip series={series} />} />
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableView rows={rows} series={series} firstColumn={firstColumn} />
    </figure>
  );
}

/** Ulushlar: halqa diagramma + qiymat va foizli belgilar ro'yxati (PRD: manbalar ulushi) */
export function DonutChart({
  items,
  ariaLabel,
  totalLabel,
}: {
  items: { key: string; name: string; value: number; color: string }[];
  ariaLabel: string;
  totalLabel: string;
}) {
  const locale = useLocale();
  const total = items.reduce((s, i) => s + i.value, 0);
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative size-40 shrink-0" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 160, height: 160 }}>
          <PieChart>
            <Pie
              data={total > 0 ? items : [{ key: "empty", name: "", value: 1, color: CHROME.grid }]}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="100%"
              stroke={CHROME.surface}
              strokeWidth={2}
              isAnimationActive={false}
            >
              {(total > 0 ? items : [{ key: "empty", color: CHROME.grid }]).map((i) => (
                <Cell key={i.key} fill={i.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-2xl font-black tabular-nums">{formatAdminNumber(total, locale)}</p>
            <p className="text-xs text-slate-500">{totalLabel}</p>
          </div>
        </div>
      </div>
      <ul className="min-w-40 flex-1 space-y-2 text-sm">
        {items.map((i) => (
          <li key={i.key} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: i.color }} aria-hidden />
            <span className="flex-1 text-slate-600">{i.name}</span>
            <strong className="tabular-nums">{formatAdminNumber(i.value, locale)}</strong>
            <span className="w-10 text-right text-slate-500 tabular-nums">{pct(i.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
