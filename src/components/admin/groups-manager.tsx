"use client";

import { Pencil } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatAdminNumber } from "@/lib/admin/format";
import { cn } from "@/lib/utils";
import { CrudManager, type FormValues } from "./crud-manager";
import { Field, TextInput, Toggle, TriField, useFieldError } from "./ui";

export type GroupRow = {
  id: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  featuresUz: unknown;
  featuresRu: unknown;
  featuresEn: unknown;
  ageRange: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  monthlyFee: number;
  capacity: number;
  availableSpots: number;
  sortOrder: number;
  isActive: boolean;
};

const L = ["Uz", "Ru", "En"] as const;
const lines = (v: unknown) => (Array.isArray(v) ? v.join("\n") : "");
const toList = (v: unknown) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

export function GroupsManager({ groups }: { groups: GroupRow[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const sfx = locale === "ru" ? "Ru" : locale === "en" ? "En" : "Uz";

  return (
    <CrudManager<GroupRow>
      endpoint="/api/admin/groups"
      items={groups}
      addLabel={t("groups.add")}
      newTitle={t("groups.newTitle")}
      editTitle={t("groups.editTitle")}
      emptyText={t("groups.empty")}
      list={(children) => <div className="grid gap-4 md:grid-cols-2">{children}</div>}
      empty={() => ({
        nameUz: "", nameRu: "", nameEn: "", descriptionUz: "", descriptionRu: "", descriptionEn: "",
        featuresUz: "", featuresRu: "", featuresEn: "", ageRange: "", minAgeMonths: "", maxAgeMonths: "",
        monthlyFee: "", capacity: "", availableSpots: "", sortOrder: String((groups.at(-1)?.sortOrder ?? 0) + 1), isActive: true,
      })}
      toForm={(g) => ({
        ...g,
        featuresUz: lines(g.featuresUz),
        featuresRu: lines(g.featuresRu),
        featuresEn: lines(g.featuresEn),
        minAgeMonths: String(g.minAgeMonths),
        maxAgeMonths: String(g.maxAgeMonths),
        monthlyFee: String(g.monthlyFee),
        capacity: String(g.capacity),
        availableSpots: String(g.availableSpots),
        sortOrder: String(g.sortOrder),
      })}
      toBody={(v: FormValues) => ({
        ...Object.fromEntries(
          ["name", "description", "features"].flatMap((f) => L.map((l) => [`${f}${l}`, f === "features" ? toList(v[`${f}${l}`]) : v[`${f}${l}`]])),
        ),
        ageRange: v.ageRange,
        minAgeMonths: v.minAgeMonths,
        maxAgeMonths: v.maxAgeMonths,
        monthlyFee: String(v.monthlyFee ?? "").replace(/\s/g, ""),
        capacity: v.capacity,
        availableSpots: v.availableSpots,
        sortOrder: v.sortOrder || 0,
        isActive: v.isActive,
      })}
      renderItem={(g, edit) => {
        const taken = g.capacity ? Math.round(((g.capacity - g.availableSpots) / g.capacity) * 100) : 0;
        return (
          <article key={g.id} className={cn("rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm", !g.isActive && "opacity-60")}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-black">{g[`name${sfx}`]}</h3>
                <p className="text-sm text-muted">
                  {g.ageRange} {t("common.years")} · {t("groups.perMonth", { fee: `${formatAdminNumber(g.monthlyFee, locale)} ${t("common.sum")}` })}
                </p>
              </div>
              <button
                type="button"
                onClick={edit}
                className="grid size-10 cursor-pointer place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink"
                aria-label={`${t("common.edit")}: ${g[`name${sfx}`]}`}
              >
                <Pencil className="size-4" />
              </button>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm font-semibold">
                <span className={g.availableSpots === 0 ? "text-berry-700" : "text-emerald-700"}>
                  {t("groups.spots", { spots: g.availableSpots, capacity: g.capacity })}
                </span>
                {!g.isActive && <span className="text-slate-500">{t("common.inactive")}</span>}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                <div className="h-full rounded-full bg-sun" style={{ width: `${taken}%` }} />
              </div>
            </div>
          </article>
        );
      }}
      renderForm={({ values, set, fields }) => <GroupForm values={values} set={set} fields={fields} />}
    />
  );
}

function GroupForm({ values, set, fields }: { values: FormValues; set: (k: string, v: unknown) => void; fields?: Record<string, string[] | undefined> }) {
  const t = useTranslations();
  const err = useFieldError(fields);
  const num = (key: string, label: string, hint?: string) => (
    <Field label={label} error={err(key)} hint={hint}>
      {(a) => <TextInput {...a} inputMode="numeric" value={String(values[key] ?? "")} onChange={(e) => set(key, e.target.value)} />}
    </Field>
  );
  return (
    <>
      <TriField label={t("groups.name")} name="name" values={values} onChange={set} errors={fields} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("groups.ageRange")} error={err("ageRange")}>
          {(a) => <TextInput {...a} value={String(values.ageRange ?? "")} placeholder={t("groups.ageRangePlaceholder")} onChange={(e) => set("ageRange", e.target.value)} />}
        </Field>
        {num("minAgeMonths", t("groups.minAgeMonths"))}
        {num("maxAgeMonths", t("groups.maxAgeMonths"))}
      </div>
      <p className="-mt-2 text-xs text-muted">{t("groups.ageHint")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {num("monthlyFee", t("groups.monthlyFee"))}
        {num("capacity", t("groups.capacity"))}
        {num("availableSpots", t("groups.availableSpots"))}
      </div>
      <TriField label={t("groups.description")} name="description" values={values} onChange={set} errors={fields} multiline />
      <TriField label={t("groups.features")} name="features" values={values} onChange={set} errors={fields} multiline rows={5} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Toggle checked={Boolean(values.isActive)} onChange={(v) => set("isActive", v)} label={t("common.showOnSite")} />
        <div className="w-28">{num("sortOrder", t("common.sortOrder"))}</div>
      </div>
    </>
  );
}
