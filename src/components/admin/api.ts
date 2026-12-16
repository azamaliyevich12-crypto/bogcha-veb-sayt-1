"use client";

export type FieldErrors = Record<string, string[] | undefined>;
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; fields?: FieldErrors };

/** Admin API so'rovi: sessiya tugagan bo'lsa login sahifasiga qaytaradi */
export async function adminFetch<T = unknown>(url: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    if (res.status === 401) {
      // Bu yordamchi komponent emas (router yo'q): sessiya tugagani uchun sahifani to'liq qayta yuklaymiz
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin/login");
      return { ok: false, error: "unauthorized" };
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error ?? "generic", fields: json.fields };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: "generic" };
  }
}
