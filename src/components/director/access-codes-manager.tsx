"use client";

import { Ban, Check, Copy, KeyRound, Pencil, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Btn, Dialog, Field, FormError, Select, TextInput, useFieldError } from "@/components/admin/ui";
import { useAdminForm } from "@/components/admin/use-form";
import { formatAdminDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

export type CodeItem = {
  id: string;
  label: string;
  position: string | null;
  role: "SUPER_ADMIN" | "MANAGER";
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  _count: { leads: number };
};

type FormValues = { label: string; position: string; role: "SUPER_ADMIN" | "MANAGER"; code: string };
const EMPTY: FormValues = { label: "", position: "", role: "MANAGER", code: "" };

/** Admin kirish kodlarini boshqarish (boshliq PRD 3.2) */
export function AccessCodesManager({ items, currentId }: { items: CodeItem[]; currentId: string }) {
  const t = useTranslations("director.codes");
  const tRoles = useTranslations("roles");
  const tErr = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const form = useAdminForm<FormValues>(EMPTY);
  const fieldError = useFieldError(form.fields);
  const [editing, setEditing] = useState<CodeItem | "new" | null>(null);
  const [revealed, setRevealed] = useState<{ label: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; error: string } | null>(null);

  function openNew() {
    form.reset(EMPTY);
    setEditing("new");
  }
  function openEdit(item: CodeItem) {
    form.reset({ label: item.label, position: item.position ?? "", role: item.role, code: "" });
    setEditing(item);
  }

  async function save() {
    const isNew = editing === "new";
    const body = isNew ? form.values : { label: form.values.label, position: form.values.position, role: form.values.role, code: form.values.code || undefined };
    const res = await form.submit<{ item: CodeItem; code?: string }>(
      isNew ? "/api/director/codes" : `/api/director/codes/${(editing as CodeItem).id}`,
      isNew ? "POST" : "PATCH",
      body,
    );
    if (!res) return;
    setEditing(null);
    if (res.code) showCode(res.item.label, res.code);
  }

  function showCode(label: string, code: string) {
    setCopied(false);
    setRevealed({ label, code });
  }

  async function patch(item: CodeItem, body: Record<string, unknown>) {
    setBusy(item.id);
    setRowError(null);
    const res = await adminFetch<{ item: CodeItem; code?: string }>(`/api/director/codes/${item.id}`, { method: "PATCH", body });
    setBusy(null);
    if (!res.ok) {
      setRowError({ id: item.id, error: res.error });
      return;
    }
    if (res.data.code) showCode(res.data.item.label, res.data.code);
    router.refresh();
  }

  async function copy() {
    if (!revealed) return;
    await navigator.clipboard.writeText(revealed.code).catch(() => null);
    setCopied(true);
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Btn variant="primary" onClick={openNew}>
          <Plus className="size-4" aria-hidden />
          {t("add")}
        </Btn>
      </div>

      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={cn("rounded-2xl border bg-white p-4 shadow-sm sm:p-5", item.isActive ? "border-slate-200/80" : "border-slate-200 bg-slate-50 opacity-80")}
          >
            <div className="flex flex-wrap items-start gap-3">
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-xl",
                  item.role === "SUPER_ADMIN" ? "bg-ink text-sun" : "bg-sky-100 text-sky-800",
                )}
              >
                {item.role === "SUPER_ADMIN" ? <ShieldCheck className="size-5" aria-hidden /> : <KeyRound className="size-5" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {item.label}
                  {item.id === currentId && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{t("you")}</span>}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-bold",
                      item.isActive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800",
                    )}
                  >
                    {item.isActive ? t("active") : t("blocked")}
                  </span>
                </p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {item.position ? `${item.position} · ` : ""}
                  {tRoles(item.role)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.lastUsedAt ? t("lastUsed", { date: formatAdminDateTime(item.lastUsedAt, locale) }) : t("neverUsed")}
                  {" · "}
                  {t("leadsCount", { count: item._count.leads })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn size="sm" variant="ghost" onClick={() => openEdit(item)} aria-label={`${t("edit")}: ${item.label}`}>
                  <Pencil className="size-4" aria-hidden />
                  <span className="hidden sm:inline">{t("edit")}</span>
                </Btn>
                <Btn
                  size="sm"
                  variant="secondary"
                  loading={busy === item.id}
                  onClick={() => window.confirm(t("regenerateConfirm", { name: item.label })) && patch(item, { regenerate: true })}
                >
                  <RefreshCw className="size-4" aria-hidden />
                  {t("regenerate")}
                </Btn>
                {item.isActive ? (
                  <Btn
                    size="sm"
                    variant="danger"
                    disabled={item.id === currentId || busy === item.id}
                    onClick={() => window.confirm(t("blockConfirm", { name: item.label })) && patch(item, { isActive: false })}
                  >
                    <Ban className="size-4" aria-hidden />
                    {t("block")}
                  </Btn>
                ) : (
                  <Btn size="sm" variant="teal" disabled={busy === item.id} onClick={() => patch(item, { isActive: true })}>
                    <Check className="size-4" aria-hidden />
                    {t("unblock")}
                  </Btn>
                )}
              </div>
            </div>
            {rowError?.id === item.id && (
              <p role="alert" className="mt-3 rounded-xl bg-berry-100/70 px-3 py-2 text-sm font-medium text-berry-700">
                {tErr.has(rowError.error as never) ? tErr(rowError.error as never) : tErr("generic")}
              </p>
            )}
          </li>
        ))}
      </ul>

      <Dialog
        open={editing !== null}
        title={editing === "new" ? t("add") : t("edit")}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>
              {t("cancel")}
            </Btn>
            <Btn variant="primary" loading={form.saving} onClick={save}>
              {t("save")}
            </Btn>
          </>
        }
      >
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Field label={t("name")} error={fieldError("label")}>
            {(p) => <TextInput {...p} value={form.values.label} onChange={(e) => form.set("label", e.target.value)} maxLength={60} required />}
          </Field>
          <Field label={t("position")} optional error={fieldError("position")} hint={t("positionHint")}>
            {(p) => <TextInput {...p} value={form.values.position} onChange={(e) => form.set("position", e.target.value)} maxLength={60} />}
          </Field>
          <Field label={t("role")} error={fieldError("role")}>
            {(p) => (
              <Select {...p} value={form.values.role} onChange={(e) => form.set("role", e.target.value)}>
                <option value="MANAGER">{tRoles("MANAGER")}</option>
                <option value="SUPER_ADMIN">{tRoles("SUPER_ADMIN")}</option>
              </Select>
            )}
          </Field>
          <Field
            label={editing === "new" ? t("code") : t("newCode")}
            optional
            error={fieldError("code")}
            hint={editing === "new" ? t("codeHint") : t("newCodeHint")}
          >
            {(p) => (
              <TextInput
                {...p}
                value={form.values.code}
                onChange={(e) => form.set("code", e.target.value.replace(/\s/g, ""))}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            )}
          </Field>
          <div className="sm:col-span-2">
            <FormError error={form.error === "form" ? null : form.error} />
          </div>
          <button type="submit" hidden />
        </form>
      </Dialog>

      <Dialog open={revealed !== null} title={t("revealTitle", { name: revealed?.label ?? "" })} onClose={() => setRevealed(null)}>
        <p className="text-sm text-slate-600">{t("revealText")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-slate-900 px-4 py-4">
          <code className="flex-1 font-mono text-2xl font-bold tracking-widest break-all text-sun">{revealed?.code}</code>
          <Btn variant="primary" onClick={copy}>
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? t("copied") : t("copy")}
          </Btn>
        </div>
      </Dialog>
    </>
  );
}
