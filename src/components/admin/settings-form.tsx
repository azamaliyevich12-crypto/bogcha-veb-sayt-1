"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormEvent, ReactNode } from "react";
import { toFormValues, type SettingsValues } from "./settings-values";
import { useAdminForm } from "./use-form";
import { Btn, Field, FormError, TextInput, TriField, useFieldError } from "./ui";


const TRI = ["address", "landmark", "about", "description", "workingHours", "extraInfo"] as const;
const SINGLE = ["name", "phonePrimary", "phoneSecondary", "email", "telegramUrl", "instagramUrl", "latitude", "longitude"] as const;

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const t = useTranslations();
  const form = useAdminForm<SettingsValues>(initial);
  const err = useFieldError(form.fields);

  const single = (key: (typeof SINGLE)[number], props: { type?: string; inputMode?: "numeric" | "decimal" | "tel" | "email" | "url"; optional?: boolean; hint?: string } = {}) => (
    <Field label={t(`settings.${key}`)} error={err(key)} optional={props.optional} hint={props.hint}>
      {(a) => (
        <TextInput {...a} type={props.type ?? "text"} inputMode={props.inputMode} value={form.values[key] ?? ""} onChange={(e) => form.set(key, e.target.value)} />
      )}
    </Field>
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body = Object.fromEntries([...SINGLE, ...TRI.flatMap((f) => ["Uz", "Ru", "En"].map((l) => `${f}${l}`))].map((k) => [k, form.values[k] ?? ""]));
    const saved = await form.submit<{ settings: Record<string, unknown> }>("/api/admin/settings", "PUT", body);
    // O'zbekcha matn yangi alifboga o'tkazilgan bo'lishi mumkin — formada saqlangan ko'rinishini ko'rsatamiz
    if (saved) form.reset(toFormValues(saved.settings));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Section title={t("settings.general")}>
        {single("name")}
        <TriField label={t("settings.about")} name="about" values={form.values} onChange={form.set} errors={form.fields} multiline rows={2} optional />
        <p className="-mt-2 text-xs text-muted">{t("settings.aboutHint")}</p>
        <TriField label={t("settings.description")} name="description" values={form.values} onChange={form.set} errors={form.fields} multiline rows={6} optional />
        <p className="-mt-2 text-xs text-muted">{t("settings.descriptionHint")}</p>
      </Section>

      <Section title={t("settings.contacts")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {single("phonePrimary", { type: "tel", inputMode: "tel" })}
          {single("phoneSecondary", { type: "tel", inputMode: "tel", optional: true })}
          {single("email", { type: "email", inputMode: "email", optional: true })}
          {single("telegramUrl", { type: "url", inputMode: "url", optional: true })}
          {single("instagramUrl", { type: "url", inputMode: "url", optional: true })}
        </div>
        <TriField
          label={t("settings.workingHours")}
          name="workingHours"
          values={form.values}
          onChange={form.set}
          errors={form.fields}
          placeholder={t("settings.workingHoursPlaceholder")}
        />
      </Section>

      <Section title={t("settings.location")}>
        <TriField label={t("settings.address")} name="address" values={form.values} onChange={form.set} errors={form.fields} />
        <TriField label={t("settings.landmark")} name="landmark" values={form.values} onChange={form.set} errors={form.fields} optional />
        <div className="grid gap-4 sm:grid-cols-2">
          {single("latitude", { inputMode: "decimal" })}
          {single("longitude", { inputMode: "decimal" })}
        </div>
        <p className="text-xs text-muted">{t("settings.mapHint")}</p>
      </Section>

      <Section title={t("settings.ai")}>
        <TriField label={t("settings.extraInfo")} name="extraInfo" values={form.values} onChange={form.set} errors={form.fields} multiline rows={5} optional />
        <p className="text-xs text-muted">{t("settings.extraInfoHint")}</p>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <div className="mr-auto min-w-0 flex-1">
          <FormError error={form.error} />
        </div>
        {form.savedAt && !form.error && !form.saving && (
          <span className="flex items-center gap-1 text-sm font-semibold text-emerald-700" role="status">
            <Check className="size-4" aria-hidden /> {t("common.saved")}
          </span>
        )}
        <Btn type="submit" variant="primary" size="lg" loading={form.saving}>
          {form.saving ? t("common.saving") : t("common.save")}
        </Btn>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="font-display text-lg font-black">{title}</h2>
      {children}
    </section>
  );
}

