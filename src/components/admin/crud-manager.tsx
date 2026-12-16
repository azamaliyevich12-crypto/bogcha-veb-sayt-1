"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { adminFetch, type FieldErrors } from "./api";
import { useAdminForm } from "./use-form";
import { Btn, Dialog, EmptyState, FormError } from "./ui";

export type FormValues = Record<string, unknown>;
export type FormApi = {
  values: FormValues;
  set: (key: string, value: unknown) => void;
  fields?: FieldErrors;
};

/**
 * Ro'yxat + tahrirlash oynasi + o'chirish: guruhlar, kun tartibi, menyu va AI bilimlari uchun umumiy.
 * `toBody` formadagi qiymatlarni API kutgan ko'rinishga keltiradi.
 */
export function CrudManager<T extends { id: string }>({
  endpoint,
  items,
  empty,
  toForm,
  toBody = (v) => v,
  renderItem,
  renderForm,
  addLabel,
  newTitle,
  editTitle,
  emptyText,
  list = (children) => <div className="grid gap-3">{children}</div>,
  initialOpen,
  onSaved,
}: {
  endpoint: string;
  items: T[];
  empty: () => FormValues;
  toForm: (item: T) => FormValues;
  toBody?: (values: FormValues) => unknown;
  renderItem: (item: T, edit: () => void) => ReactNode;
  renderForm: (form: FormApi) => ReactNode;
  addLabel: string;
  newTitle: string;
  editTitle: string;
  emptyText: string;
  list?: (children: ReactNode) => ReactNode;
  /** Masalan, AI suhbatidan "bilimga qo'shish" bosilganda oyna darhol ochiladi */
  initialOpen?: FormValues;
  onSaved?: () => void;
}) {
  const t = useTranslations("common");
  const router = useRouter();
  const [editing, setEditing] = useState<{ id: string | null } | null>(initialOpen ? { id: null } : null);
  const form = useAdminForm<FormValues>(initialOpen ?? empty());
  const [deleting, setDeleting] = useState(false);

  function open(item?: T) {
    form.reset(item ? toForm(item) : empty());
    setEditing({ id: item?.id ?? null });
  }

  async function save() {
    if (!editing) return;
    const saved = editing.id
      ? await form.submit(`${endpoint}/${editing.id}`, "PATCH", toBody(form.values))
      : await form.submit(endpoint, "POST", toBody(form.values));
    if (saved) {
      setEditing(null);
      onSaved?.();
    }
  }

  async function remove() {
    if (!editing?.id || !window.confirm(t("deleteConfirm"))) return;
    setDeleting(true);
    const res = await adminFetch(`${endpoint}/${editing.id}`, { method: "DELETE" });
    setDeleting(false);
    if (!res.ok) {
      form.setError(res.error);
      return;
    }
    setEditing(null);
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Btn variant="primary" onClick={() => open()}>
          <Plus className="size-4" aria-hidden />
          {addLabel}
        </Btn>
      </div>

      {items.length === 0 ? <EmptyState>{emptyText}</EmptyState> : list(items.map((item) => renderItem(item, () => open(item))))}

      <Dialog
        open={editing !== null}
        title={editing?.id ? editTitle : newTitle}
        onClose={() => setEditing(null)}
        footer={
          <>
            {editing?.id && (
              <Btn variant="danger" onClick={remove} loading={deleting} className="mr-auto">
                <Trash2 className="size-4" aria-hidden />
                {t("delete")}
              </Btn>
            )}
            <Btn variant="ghost" onClick={() => setEditing(null)}>
              {t("cancel")}
            </Btn>
            <Btn variant="primary" onClick={save} loading={form.saving}>
              {form.saving ? t("saving") : t("save")}
            </Btn>
          </>
        }
      >
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {form.error && <FormError error={form.error} />}
          {renderForm({ values: form.values, set: form.set, fields: form.fields })}
          <button type="submit" hidden />
        </form>
      </Dialog>
    </>
  );
}
