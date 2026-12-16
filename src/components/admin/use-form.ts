"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetch, type FieldErrors } from "./api";

/** Oddiy forma holati + API'ga saqlash; muvaffaqiyatdan so'ng server sahifasini yangilaydi */
export function useAdminForm<T extends Record<string, unknown>>(initial: T) {
  const router = useRouter();
  const [values, setValues] = useState<T>(initial);
  const [fields, setFields] = useState<FieldErrors>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const set = (key: string, value: unknown) => setValues((v) => ({ ...v, [key]: value }));

  /** Muvaffaqiyatli bo'lsa server javobini qaytaradi, aks holda null */
  async function submit<R = unknown>(url: string, method: "POST" | "PUT" | "PATCH", body: unknown = values): Promise<R | null> {
    setSaving(true);
    setError(null);
    setFields(undefined);
    const res = await adminFetch<R>(url, { method, body });
    setSaving(false);
    if (!res.ok) {
      setError(res.fields ? "form" : res.error);
      setFields(res.fields);
      return null;
    }
    setSavedAt(Date.now());
    router.refresh();
    return res.data;
  }

  function reset(next: T) {
    setValues(next);
    setFields(undefined);
    setError(null);
  }

  return { values, set, fields, error, saving, savedAt, submit, reset, setError };
}
