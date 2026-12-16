"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { STATUSES, STATUS_STYLE } from "./lead-card";
import { Btn, Select, TextInput } from "./ui";

type Filters = { q: string; status: string; lang: string; source: string; due: boolean };

export function LeadFiltersBar({ filters }: { filters: Filters }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);

  function go(next: Partial<Filters>) {
    const f = { ...filters, q, ...next };
    const sp = new URLSearchParams();
    if (f.q.trim()) sp.set("q", f.q.trim());
    if (f.status !== "ALL") sp.set("status", f.status);
    if (f.lang !== "ALL") sp.set("lang", f.lang);
    if (f.source !== "ALL") sp.set("source", f.source);
    if (f.due) sp.set("due", "1");
    const s = sp.toString();
    startTransition(() => router.push(`/admin/leads${s ? `?${s}` : ""}`));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go({});
  }

  const chip = (active: boolean, extra?: string) =>
    cn(
      "h-9 cursor-pointer rounded-full px-3.5 text-sm font-semibold ring-1 ring-inset transition whitespace-nowrap",
      active ? (extra ?? "bg-ink text-white ring-ink") : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
    );

  return (
    <div className={cn("space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4", pending && "opacity-70")}>
      <form onSubmit={onSubmit} role="search" className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <TextInput
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("leads.searchPlaceholder")}
            aria-label={t("leads.searchPlaceholder")}
            className="pl-9"
          />
        </div>
        <Btn type="submit" variant="teal" loading={pending}>
          {t("common.search")}
        </Btn>
      </form>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t("leads.filterStatus")}>
        <button type="button" className={chip(filters.status === "ALL" && !filters.due)} onClick={() => go({ status: "ALL", due: false })} aria-pressed={filters.status === "ALL" && !filters.due}>
          {t("common.all")}
        </button>
        <button type="button" className={chip(filters.status === "OPEN")} onClick={() => go({ status: "OPEN", due: false })} aria-pressed={filters.status === "OPEN"}>
          {t("leads.openOnly")}
        </button>
        <button
          type="button"
          className={chip(filters.due, "bg-berry-100 text-berry-700 ring-berry-100")}
          onClick={() => go({ due: !filters.due, status: "ALL" })}
          aria-pressed={filters.due}
        >
          {t("leads.dueOnly")}
        </button>
        {STATUSES.map((s) => (
          <button key={s} type="button" className={chip(filters.status === s, STATUS_STYLE[s])} onClick={() => go({ status: s, due: false })} aria-pressed={filters.status === s}>
            {t(`leads.statusShort.${s}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <Select aria-label={t("leads.filterLang")} value={filters.lang} onChange={(e) => go({ lang: e.target.value })}>
          <option value="ALL">
            {t("leads.filterLang")}: {t("common.all")}
          </option>
          {(["UZ", "RU", "EN"] as const).map((l) => (
            <option key={l} value={l}>
              {t(`langs.${l}`)}
            </option>
          ))}
        </Select>
        <Select aria-label={t("leads.filterSource")} value={filters.source} onChange={(e) => go({ source: e.target.value })}>
          <option value="ALL">
            {t("leads.filterSource")}: {t("common.all")}
          </option>
          {(["WEBSITE_FORM", "AI_CHAT", "TELEGRAM_BOT"] as const).map((s) => (
            <option key={s} value={s}>
              {t(`leads.sources.${s}`)}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
