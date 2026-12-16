"use client";

import { Pencil, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toLegacyUzbekLatin } from "@/lib/uz-alphabet";
import { cn } from "@/lib/utils";
import { CrudManager, type FormValues } from "./crud-manager";
import { Field, TextInput, Toggle, TriField, useFieldError } from "./ui";

export type KnowledgeRow = {
  id: string;
  category: string;
  questionUz: string;
  questionRu: string;
  questionEn: string;
  answerUz: string;
  answerRu: string;
  answerEn: string;
  showInFaq: boolean;
  sortOrder: number;
  isActive: boolean;
};

const KEYS = ["questionUz", "questionRu", "questionEn", "answerUz", "answerRu", "answerEn"] as const;
const norm = (s: string) => toLegacyUzbekLatin(s.toLowerCase());

export function KnowledgeManager({ items, prefill }: { items: KnowledgeRow[]; prefill?: { question: string; lang: "Uz" | "Ru" | "En" } }) {
  const t = useTranslations();
  const locale = useLocale();
  const sfx = locale === "ru" ? "Ru" : locale === "en" ? "En" : "Uz";
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(items.map((i) => i.category))].sort(), [items]);
  const visible = useMemo(() => {
    const needle = norm(q.trim());
    return items.filter(
      (i) => (!category || i.category === category) && (!needle || KEYS.some((k) => norm(i[k]).includes(needle)) || norm(i.category).includes(needle)),
    );
  }, [items, q, category]);

  const empty = (): FormValues => ({ category: "", sortOrder: "0", showInFaq: false, isActive: true, ...Object.fromEntries(KEYS.map((k) => [k, ""])) });

  return (
    <>
      <div className="mb-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <TextInput type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("knowledge.search")} aria-label={t("knowledge.search")} className="pl-9" />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t("knowledge.category")}>
          {[null, ...categories].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "h-9 cursor-pointer rounded-full px-3.5 text-sm font-semibold whitespace-nowrap ring-1 ring-inset",
                category === c ? "bg-ink text-white ring-ink" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {c ?? t("common.all")}
            </button>
          ))}
        </div>
      </div>

      <CrudManager<KnowledgeRow>
        endpoint="/api/admin/knowledge"
        items={visible}
        addLabel={t("knowledge.add")}
        newTitle={prefill ? t("knowledge.fromChat") : t("knowledge.newTitle")}
        editTitle={t("knowledge.editTitle")}
        emptyText={t("knowledge.empty")}
        initialOpen={prefill ? { ...empty(), [`question${prefill.lang}`]: prefill.question } : undefined}
        // Chatdan kelgan savol saqlangach, URL tozalanadi (qayta yuklaganda oyna yana ochilmasin)
        onSaved={() => prefill && router.replace("/admin/ai-knowledge")}
        empty={empty}
        toForm={(k) => ({ ...k, sortOrder: String(k.sortOrder) })}
        toBody={(v) => ({
          ...Object.fromEntries(KEYS.map((k) => [k, v[k] ?? ""])),
          category: v.category,
          showInFaq: v.showInFaq,
          sortOrder: v.sortOrder || 0,
          isActive: v.isActive,
        })}
        renderItem={(k, edit) => (
          <article key={k.id} className={cn("rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm", !k.isActive && "opacity-55")}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{k.category}</span>
                  {k.showInFaq && <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-700">FAQ</span>}
                  {!k.isActive && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{t("common.inactive")}</span>}
                </div>
                <h3 className="font-semibold text-ink">{k[`question${sfx}`]}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{k[`answer${sfx}`]}</p>
              </div>
              <button
                type="button"
                onClick={edit}
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink"
                aria-label={`${t("common.edit")}: ${k[`question${sfx}`]}`}
              >
                <Pencil className="size-4" />
              </button>
            </div>
          </article>
        )}
        renderForm={({ values, set, fields }) => <KnowledgeForm values={values} set={set} fields={fields} categories={categories} />}
      />
    </>
  );
}

function KnowledgeForm({
  values,
  set,
  fields,
  categories,
}: {
  values: FormValues;
  set: (k: string, v: unknown) => void;
  fields?: Record<string, string[] | undefined>;
  categories: string[];
}) {
  const t = useTranslations();
  const err = useFieldError(fields);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
        <Field label={t("knowledge.category")} error={err("category")}>
          {(a) => (
            <>
              <TextInput {...a} list="kb-categories" value={String(values.category ?? "")} placeholder={t("knowledge.categoryPlaceholder")} onChange={(e) => set("category", e.target.value)} />
              <datalist id="kb-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label={t("common.sortOrder")} error={err("sortOrder")}>
          {(a) => <TextInput {...a} inputMode="numeric" value={String(values.sortOrder ?? "")} onChange={(e) => set("sortOrder", e.target.value)} />}
        </Field>
      </div>
      <TriField label={t("knowledge.question")} name="question" values={values} onChange={set} errors={fields} multiline rows={2} />
      <TriField label={t("knowledge.answer")} name="answer" values={values} onChange={set} errors={fields} multiline rows={5} />
      <div className="flex flex-wrap gap-6">
        <Toggle checked={Boolean(values.isActive)} onChange={(v) => set("isActive", v)} label={t("common.active")} />
        <Toggle checked={Boolean(values.showInFaq)} onChange={(v) => set("showInFaq", v)} label={t("knowledge.showInFaq")} />
      </div>
    </>
  );
}
