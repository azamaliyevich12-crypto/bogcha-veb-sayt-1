export type SettingsValues = Record<string, string>;

/** Bazadagi sozlamalar → forma qiymatlari (hammasi matn: null → "", son → satr). Server va client'da ishlaydi. */
export function toFormValues(row: Record<string, unknown>): SettingsValues {
  return Object.fromEntries(
    Object.entries(row)
      .filter(([k]) => k !== "id" && k !== "updatedAt")
      .map(([k, v]) => [k, v == null ? "" : String(v)]),
  );
}
