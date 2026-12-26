"use client";

import { CalendarClock, Check, Copy, History, MapPin, Phone, Send, UserRound } from "lucide-react";
import { useLocale, useNow, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatAdminDateTime, formatAdminNumber, formatAdminRelative } from "@/lib/admin/format";
import { cn } from "@/lib/utils";
import { adminFetch } from "./api";
import { Btn, Field, FormError, TextArea, TextInput } from "./ui";

export const STATUSES = ["NEW", "CALLED", "NO_ANSWER", "SCHEDULED", "ENROLLED", "REJECTED"] as const;
export type Status = (typeof STATUSES)[number];

/** PRD 3.2: rang kodlari */
export const STATUS_STYLE: Record<Status, string> = {
  NEW: "bg-amber-100 text-amber-800 ring-amber-200",
  CALLED: "bg-sky-100 text-sky-800 ring-sky-200",
  NO_ANSWER: "bg-orange-100 text-orange-800 ring-orange-200",
  SCHEDULED: "bg-violet-100 text-violet-800 ring-violet-200",
  ENROLLED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  REJECTED: "bg-slate-100 text-slate-600 ring-slate-200",
};

export type LeadActivity = {
  id: string;
  adminLabel: string;
  createdAt: Date;
  details: unknown;
};

export type LeadView = {
  id: string;
  ticketNumber: string | null;
  type: "ENROLLMENT" | "TOUR";
  status: Status;
  childFullName: string;
  childAge: number | null;
  childGender: "BOY" | "GIRL" | null;
  phone: string;
  address: string;
  parentName: string | null;
  telegramUsername: string | null;
  notes: string | null;
  callNotes: string | null;
  nextCallAt: Date | null;
  preferredLanguage: "UZ" | "RU" | "EN";
  source: "WEBSITE_FORM" | "AI_CHAT" | "TELEGRAM_BOT";
  createdAt: Date;
  group: { id: string; nameUz: string; nameRu: string; nameEn: string; availableSpots: number } | null;
  /** Arizaga birinchi bo'lib natija yozgan xodim */
  assignedAdmin?: { label: string } | null;
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const t = useTranslations("leads.statusShort");
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset", STATUS_STYLE[status], className)}>
      {t(status)}
    </span>
  );
}

const LANG_FLAG = { UZ: "🇺🇿", RU: "🇷🇺", EN: "🇬🇧" } as const;

export function LangBadge({ lang }: { lang: LeadView["preferredLanguage"] }) {
  const t = useTranslations();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
      <span aria-hidden>{LANG_FLAG[lang]}</span>
      {t("leads.langBadge", { lang: t(`langs.${lang}`) })}
    </span>
  );
}

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function CopyPhone({ phone }: { phone: string }) {
  const t = useTranslations("leads");
  const tc = useTranslations("common");
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(phone.replace(/\s/g, "")).catch(() => null);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-ink"
      aria-label={copied ? tc("copied") : t("copyPhone")}
      title={copied ? tc("copied") : t("copyPhone")}
    >
      {copied ? <Check className="size-5 text-teal-700" /> : <Copy className="size-5" />}
      <span className="sr-only" aria-live="polite">
        {copied ? tc("copied") : ""}
      </span>
    </button>
  );
}

export function CallButton({ phone, className }: { phone: string; className?: string }) {
  const t = useTranslations("leads");
  return (
    <a
      href={telHref(phone)}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 font-semibold text-white shadow-sm transition hover:bg-teal-700/90",
        className,
      )}
    >
      <Phone className="size-5 shrink-0" aria-hidden />
      {/* Mobilda: ikonka + katta raqam; yozuv ekran o'quvchilar uchun qoladi */}
      <span className="sr-only whitespace-nowrap sm:not-sr-only">{t("call")}</span>
      <span className="font-mono text-base font-semibold whitespace-nowrap tabular-nums sm:text-sm sm:font-medium sm:opacity-90">{phone}</span>
    </a>
  );
}

/** datetime-local uchun: Toshkent vaqti emas, brauzer vaqti (menejer O'zbekistonda) */
function toLocalInput(date: Date | null) {
  if (!date) return "";
  const d = new Date(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LeadCard({ lead, history = [] }: { lead: LeadView; history?: LeadActivity[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const now = useNow({ updateInterval: 30_000 });
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<Status>(lead.status);
  const [callNotes, setCallNotes] = useState(lead.callNotes ?? "");
  const [nextCall, setNextCall] = useState(toLocalInput(lead.nextCallAt));
  const [decrement, setDecrement] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupName = lead.group ? lead.group[`name${locale === "ru" ? "Ru" : locale === "en" ? "En" : "Uz"}` as const] : null;
  const overdue = lead.nextCallAt && new Date(lead.nextCallAt) <= now && !["ENROLLED", "REJECTED"].includes(lead.status);
  const canDecrement = status === "ENROLLED" && lead.status !== "ENROLLED" && lead.group && lead.group.availableSpots > 0;

  function cancel() {
    setEditing(false);
    setStatus(lead.status);
    setCallNotes(lead.callNotes ?? "");
    setNextCall(toLocalInput(lead.nextCallAt));
    setError(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const res = await adminFetch(`/api/admin/leads/${lead.id}`, {
      method: "PATCH",
      body: {
        status,
        callNotes: callNotes.trim() || null,
        nextCallAt: nextCall ? new Date(nextCall).toISOString() : null,
        decrementSpots: Boolean(canDecrement && decrement),
      },
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error === "validation" ? "form" : res.error);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  return (
    <article
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-sm sm:p-5",
        lead.status === "NEW" ? "border-amber-300 ring-1 ring-amber-200" : "border-slate-200/80",
      )}
      aria-labelledby={`lead-${lead.id}`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="font-mono font-bold text-ink">#{lead.ticketNumber ?? lead.id.slice(-6)}</span>
        <StatusBadge status={lead.status} />
        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{t(`leads.types.${lead.type}`)}</span>
        <span>·</span>
        <time suppressHydrationWarning dateTime={new Date(lead.createdAt).toISOString()} title={formatAdminDateTime(lead.createdAt, locale, now)}>
          {formatAdminRelative(lead.createdAt, locale, now)}
        </time>
        <span>·</span>
        <span>{t(`leads.sources.${lead.source}`)}</span>
        {lead.assignedAdmin && (
          <>
            <span>·</span>
            <span>{t("leads.assignedTo", { name: lead.assignedAdmin.label })}</span>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`lead-${lead.id}`} className="font-display text-xl font-black text-ink">
            {lead.childFullName}
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            {lead.childAge != null && <>{t("leads.age", { age: formatAdminNumber(lead.childAge, locale, 1) })} · </>}
            {lead.childGender && <>{t(`leads.genders.${lead.childGender}`)} · </>}
            {groupName ?? t("leads.noGroup")}
          </p>
        </div>
        <LangBadge lang={lead.preferredLanguage} />
      </div>

      <div className="mt-4 flex gap-2">
        <CallButton phone={lead.phone} className="flex-1 sm:flex-none" />
        <CopyPhone phone={lead.phone} />
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
          <div>
            <dt className="sr-only">{t("leads.address")}</dt>
            <dd className="text-slate-700">{lead.address || "—"}</dd>
          </div>
        </div>
        {(lead.parentName || lead.telegramUsername) && (
          <div className="flex gap-2">
            <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
            <div>
              <dt className="sr-only">{t("leads.parent")}</dt>
              <dd className="text-slate-700">
                {lead.parentName}
                {lead.telegramUsername && (
                  <a
                    href={`https://t.me/${lead.telegramUsername.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-2 inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                  >
                    <Send className="size-3.5" aria-hidden />@{lead.telegramUsername.replace(/^@/, "")}
                  </a>
                )}
              </dd>
            </div>
          </div>
        )}
        {lead.notes && (
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold text-slate-500">{t("leads.parentNotes")}</dt>
            <dd className="mt-0.5 rounded-lg bg-slate-50 px-3 py-2 text-slate-700">{lead.notes}</dd>
          </div>
        )}
      </dl>

      {!editing && (lead.callNotes || lead.nextCallAt) && (
        <div className="mt-4 space-y-2 rounded-xl bg-sky-50 px-3 py-2.5 text-sm">
          {lead.callNotes && (
            <p className="whitespace-pre-line text-slate-700">
              <span className="font-semibold text-slate-900">{t("leads.callNotes")}: </span>
              {lead.callNotes}
            </p>
          )}
          {lead.nextCallAt && (
            <p className={cn("flex items-center gap-1.5 font-semibold", overdue ? "text-berry-700" : "text-sky-800")}>
              <CalendarClock className="size-4" aria-hidden />
              {overdue ? t("leads.nextCallOverdue") : t("leads.nextCallAt")}:{" "}
              {formatAdminDateTime(lead.nextCallAt, locale, now)}
            </p>
          )}
        </div>
      )}

      {editing ? (
        <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">{t("leads.filterStatus")}</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {STATUSES.map((s) => (
                <label
                  key={s}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition ring-inset",
                    status === s ? STATUS_STYLE[s] + " ring-2" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
                  )}
                >
                  <input type="radio" name={`status-${lead.id}`} value={s} checked={status === s} onChange={() => setStatus(s)} className="accent-teal-700" />
                  {t(`leads.statuses.${s}`)}
                </label>
              ))}
            </div>
          </fieldset>

          {canDecrement && lead.group && (
            <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-900">
              <input type="checkbox" checked={decrement} onChange={(e) => setDecrement(e.target.checked)} className="mt-0.5 accent-emerald-700" />
              {t("leads.decrementSpots", { group: groupName ?? "", spots: lead.group.availableSpots })}
            </label>
          )}

          <Field label={t("leads.callNotes")}>
            {(a) => (
              <TextArea {...a} rows={3} value={callNotes} maxLength={2000} placeholder={t("leads.callNotesPlaceholder")} onChange={(e) => setCallNotes(e.target.value)} />
            )}
          </Field>

          <Field label={t("leads.nextCallAt")} optional>
            {(a) => (
              <div className="flex gap-2">
                <TextInput {...a} type="datetime-local" value={nextCall} onChange={(e) => setNextCall(e.target.value)} className="max-w-xs" />
                {nextCall && (
                  <Btn variant="ghost" onClick={() => setNextCall("")}>
                    {t("leads.clearNextCall")}
                  </Btn>
                )}
              </div>
            )}
          </Field>

          <FormError error={error} />
          <div className="flex flex-wrap justify-end gap-2">
            <Btn variant="ghost" onClick={cancel}>
              {t("common.cancel")}
            </Btn>
            <Btn variant="primary" onClick={save} loading={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Btn>
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <History className="size-4" aria-hidden />
              {t("leads.history")}
            </h4>
            {history.length === 0 ? (
              <p className="text-sm text-muted">{t("leads.historyEmpty")}</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex flex-wrap gap-x-2 text-slate-600">
                    <time className="text-xs tabular-nums text-slate-400" dateTime={new Date(h.createdAt).toISOString()}>
                      {formatAdminDateTime(h.createdAt, locale, now)}
                    </time>
                    <span className="font-semibold text-slate-800">{h.adminLabel}</span>
                    <HistoryText details={h.details} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 flex justify-end">
          <Btn variant={lead.status === "NEW" ? "primary" : "secondary"} onClick={() => setEditing(true)} className="w-full sm:w-auto">
            {t("leads.update")}
          </Btn>
        </div>
      )}
    </article>
  );
}

function HistoryText({ details }: { details: unknown }) {
  const t = useTranslations("leads");
  const locale = useLocale();
  const d = (details ?? {}) as { from?: Status; to?: Status; notes?: boolean; nextCallAt?: string | null; spotsDecremented?: boolean };
  const parts: string[] = [];
  if (d.from && d.to) parts.push(t("statusChange", { from: t(`statusShort.${d.from}`), to: t(`statusShort.${d.to}`) }));
  if (d.notes) parts.push(t("notesChanged"));
  if (d.nextCallAt) parts.push(t("nextCallSet", { date: formatAdminDateTime(d.nextCallAt, locale) }));
  if (d.spotsDecremented) parts.push(t("spotsDecremented"));
  return <span>{parts.join(", ")}</span>;
}
