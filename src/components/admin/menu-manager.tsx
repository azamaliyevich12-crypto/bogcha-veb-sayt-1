"use client";

import { Pencil } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MEAL_TYPES, SCHEDULE_ICONS } from "@/lib/admin/schemas";
import { cn } from "@/lib/utils";
import { CrudManager, type FormValues } from "./crud-manager";
import { Field, Select, TextInput, Toggle, TriField, useFieldError } from "./ui";

type Tri = { titleUz: string; titleRu: string; titleEn: string; descriptionUz: string; descriptionRu: string; descriptionEn: string };
export type ScheduleRow = Tri & { id: string; time: string; icon: string | null; sortOrder: number; isActive: boolean };
export type MenuRow = Tri & { id: string; dayOfWeek: number; mealType: string; sortOrder: number; isActive: boolean };

const TRI_KEYS = ["titleUz", "titleRu", "titleEn", "descriptionUz", "descriptionRu", "descriptionEn"] as const;
const pickTri = (v: FormValues) => Object.fromEntries(TRI_KEYS.map((k) => [k, v[k] ?? ""]));

function useSuffix() {
  const locale = useLocale();
  return locale === "ru" ? "Ru" : locale === "en" ? "En" : "Uz";
}

function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink"
      aria-label={label}
    >
      <Pencil className="size-4" />
    </button>
  );
}

export function ScheduleManager({ items }: { items: ScheduleRow[] }) {
  const t = useTranslations();
  const sfx = useSuffix();
  return (
    <CrudManager<ScheduleRow>
      endpoint="/api/admin/schedule"
      items={items}
      addLabel={t("menu.addSchedule")}
      newTitle={t("menu.addSchedule")}
      editTitle={t("menu.editSchedule")}
      emptyText={t("menu.emptyDay")}
      list={(children) => <ol className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm">{children}</ol>}
      empty={() => ({ time: "", icon: "", sortOrder: "0", isActive: true, ...pickTri({}) })}
      toForm={(s) => ({ ...s, icon: s.icon ?? "", sortOrder: String(s.sortOrder) })}
      toBody={(v) => ({ ...pickTri(v), time: v.time, icon: v.icon || null, sortOrder: v.sortOrder || 0, isActive: v.isActive })}
      renderItem={(s, edit) => (
        <li key={s.id} className={cn("flex items-center gap-4 px-4 py-3", !s.isActive && "opacity-50")}>
          <span className="w-14 shrink-0 font-mono text-sm font-bold text-teal-700 tabular-nums">{s.time}</span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{s[`title${sfx}`]}</p>
            <p className="truncate text-sm text-muted">{s[`description${sfx}`]}</p>
          </div>
          <EditButton onClick={edit} label={`${t("common.edit")}: ${s[`title${sfx}`]}`} />
        </li>
      )}
      renderForm={({ values, set, fields }) => <ScheduleForm values={values} set={set} fields={fields} />}
    />
  );
}

function ScheduleForm({ values, set, fields }: { values: FormValues; set: (k: string, v: unknown) => void; fields?: Record<string, string[] | undefined> }) {
  const t = useTranslations();
  const err = useFieldError(fields);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("menu.time")} error={err("time")}>
          {(a) => <TextInput {...a} type="time" value={String(values.time ?? "")} onChange={(e) => set("time", e.target.value)} />}
        </Field>
        <Field label={t("menu.icon")} error={err("icon")} optional>
          {(a) => (
            <Select {...a} value={String(values.icon ?? "")} onChange={(e) => set("icon", e.target.value)}>
              <option value="">—</option>
              {SCHEDULE_ICONS.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("common.sortOrder")} error={err("sortOrder")}>
          {(a) => <TextInput {...a} inputMode="numeric" value={String(values.sortOrder ?? "")} onChange={(e) => set("sortOrder", e.target.value)} />}
        </Field>
      </div>
      <TriField label={t("menu.itemTitle")} name="title" values={values} onChange={set} errors={fields} />
      <TriField label={t("menu.description")} name="description" values={values} onChange={set} errors={fields} multiline />
      <Toggle checked={Boolean(values.isActive)} onChange={(v) => set("isActive", v)} label={t("common.showOnSite")} />
    </>
  );
}

export function WeeklyMenuManager({ items }: { items: MenuRow[] }) {
  const t = useTranslations();
  const sfx = useSuffix();
  const days = [1, 2, 3, 4, 5, 6];
  return (
    <CrudManager<MenuRow>
      endpoint="/api/admin/menu"
      items={items}
      addLabel={t("menu.addMeal")}
      newTitle={t("menu.addMeal")}
      editTitle={t("menu.editMeal")}
      emptyText={t("menu.emptyDay")}
      // Kunlar bo'yicha guruhlab ko'rsatamiz
      list={(children) => {
        const nodes = Array.isArray(children) ? children : [children];
        return (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {days.map((d) => {
              const dayNodes = nodes.filter((_, i) => items[i]?.dayOfWeek === d);
              return (
                <section key={d} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm" aria-labelledby={`day-${d}`}>
                  <h3 id={`day-${d}`} className="mb-2 font-display text-lg font-black">
                    {t(`menu.days.${d}` as "menu.days.1")}
                  </h3>
                  {dayNodes.length ? <ul className="divide-y divide-slate-100">{dayNodes}</ul> : <p className="text-sm text-muted">{t("menu.emptyDay")}</p>}
                </section>
              );
            })}
          </div>
        );
      }}
      empty={() => ({ dayOfWeek: "1", mealType: "breakfast", sortOrder: "0", isActive: true, ...pickTri({}) })}
      toForm={(m) => ({ ...m, dayOfWeek: String(m.dayOfWeek), sortOrder: String(m.sortOrder) })}
      toBody={(v) => ({ ...pickTri(v), dayOfWeek: v.dayOfWeek, mealType: v.mealType, sortOrder: v.sortOrder || 0, isActive: v.isActive })}
      renderItem={(m, edit) => (
        <li key={m.id} className={cn("flex items-center gap-3 py-2.5", !m.isActive && "opacity-50")}>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-sun-700 uppercase">{t(`menu.meals.${m.mealType}` as "menu.meals.lunch")}</p>
            <p className="font-semibold">{m[`title${sfx}`]}</p>
            <p className="truncate text-sm text-muted">{m[`description${sfx}`]}</p>
          </div>
          <EditButton onClick={edit} label={`${t("common.edit")}: ${m[`title${sfx}`]}`} />
        </li>
      )}
      renderForm={({ values, set, fields }) => <MenuForm values={values} set={set} fields={fields} />}
    />
  );
}

function MenuForm({ values, set, fields }: { values: FormValues; set: (k: string, v: unknown) => void; fields?: Record<string, string[] | undefined> }) {
  const t = useTranslations();
  const err = useFieldError(fields);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("menu.day")} error={err("dayOfWeek")}>
          {(a) => (
            <Select {...a} value={String(values.dayOfWeek)} onChange={(e) => set("dayOfWeek", e.target.value)}>
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {t(`menu.days.${d}` as "menu.days.1")}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("menu.mealType")} error={err("mealType")}>
          {(a) => (
            <Select {...a} value={String(values.mealType)} onChange={(e) => set("mealType", e.target.value)}>
              {MEAL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {t(`menu.meals.${m}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("common.sortOrder")} error={err("sortOrder")}>
          {(a) => <TextInput {...a} inputMode="numeric" value={String(values.sortOrder ?? "")} onChange={(e) => set("sortOrder", e.target.value)} />}
        </Field>
      </div>
      <TriField label={t("menu.itemTitle")} name="title" values={values} onChange={set} errors={fields} />
      <TriField label={t("menu.description")} name="description" values={values} onChange={set} errors={fields} multiline />
      <Toggle checked={Boolean(values.isActive)} onChange={(v) => set("isActive", v)} label={t("common.showOnSite")} />
    </>
  );
}
