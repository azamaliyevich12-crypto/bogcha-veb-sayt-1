import { z } from "zod";
import { parseAgeYears } from "@/lib/age";
import { parseGender } from "@/lib/gender";
import type { Lang } from "@/lib/locale";
import { formatPhone } from "@/lib/phone";
import { CHILD_GENDERS, leadFormSchema } from "@/lib/validation";
import { siteMessages, texts } from "./texts";

/** Majburiy ma'lumotlar: ota-ona ularni istalgan tartibda, bitta yoki bir necha xabarda yozadi */
export const REQUIRED_FIELDS = ["childFullName", "childAge", "childGender", "parentName", "phone", "address"] as const;
export type RequiredField = (typeof REQUIRED_FIELDS)[number];

/**
 * "form" — erkin matn: AI ma'lumotlarni ajratib oladi, yetishmagani so'raladi.
 * Maydon nomi (masalan "phone") — AI ishlamay qolganda bittalab so'rash bosqichi.
 */
export const ENROLL_STEPS = ["form", ...REQUIRED_FIELDS, "group", "notes", "confirm"] as const;
export type EnrollStep = (typeof ENROLL_STEPS)[number];

export const draftSchema = z.object({
  parentName: z.string().optional(),
  phone: z.string().optional(),
  childFullName: z.string().optional(),
  childAge: z.number().optional(),
  childGender: z.enum(CHILD_GENDERS).optional(),
  address: z.string().optional(),
  groupId: z.string().optional(),
  notes: z.string().optional(),
  /** Faqat ism yozilgan bo'lsa: familiya keyingi xabarda kelishi mumkin */
  firstName: z.string().optional(),
});
export type Draft = z.infer<typeof draftSchema>;

/** Yuborishdan oldingi oxirgi tekshiruv: majburiy maydonlar to'liqmi */
export const completeDraftSchema = draftSchema.required({
  parentName: true,
  phone: true,
  childFullName: true,
  childAge: true,
  childGender: true,
  address: true,
});

export const isEnrollStep = (step: string | null): step is EnrollStep => ENROLL_STEPS.includes(step as EnrollStep);
export const missingFields = (draft: Draft): RequiredField[] => REQUIRED_FIELDS.filter((f) => draft[f] == null);

/** Hamma majburiy ma'lumot yig'ilmaguncha guruh tanlashga o'tilmaydi */
export function nextStep(step: EnrollStep, draft: Draft): EnrollStep {
  if (step === "group") return draft.notes ? "confirm" : "notes";
  if (step === "notes" || step === "confirm") return "confirm";
  return missingFields(draft)[0] ?? "group";
}

/** Boshqaruv belgilari, ortiqcha bo'shliq va qator tashlashlarni olib tashlaydi */
export const cleanText = (value: string) =>
  value
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export type StepResult = { ok: true; draft: Draft } | { ok: false; error: string };

/** Bitta javobni saytdagi bilan bir xil qoidalar (leadFormSchema) bo'yicha tekshiradi */
export function applyAnswer(field: RequiredField | "notes", raw: string, draft: Draft, lang: Lang): StepResult {
  const value = cleanText(raw);
  if (field === "childAge") {
    const age = parseAgeYears(value);
    return age != null && age >= 1 ? { ok: true, draft: { ...draft, childAge: age } } : { ok: false, error: texts[lang].childAgeError };
  }
  if (field === "childGender") {
    const childGender = parseGender(value);
    return childGender ? { ok: true, draft: { ...draft, childGender } } : { ok: false, error: texts[lang].childGenderError };
  }
  const errors = siteMessages[lang].form.errors as Record<string, string>;
  const parsed = leadFormSchema.shape[field].safeParse(value);
  if (!parsed.success) return { ok: false, error: errors[parsed.error.issues[0].message] ?? errors.generic };
  if (!value) return { ok: false, error: errors.required };
  return { ok: true, draft: { ...draft, [field]: field === "phone" ? formatPhone(value) : value } };
}

export type Extracted = Partial<Record<RequiredField | "notes", string | null>>;

/** Erkin matndan ajratilgan ma'lumotlarni tekshirib qoralamaga qo'shadi; xatolari alohida qaytadi */
export function mergeExtracted(found: Extracted, draft: Draft, lang: Lang): { draft: Draft; errors: string[]; changed: boolean } {
  let next = draft;
  const errors: string[] = [];
  let changed = false;
  for (const field of [...REQUIRED_FIELDS, "notes"] as const) {
    let value = found[field];
    if (!value?.trim()) continue;
    if (field === "childFullName" && !/\s/.test(cleanText(value))) {
      const word = cleanText(value);
      if (next.childFullName) continue;
      if (next.firstName && next.firstName.toLowerCase() !== word.toLowerCase()) value = `${next.firstName} ${word}`;
      else {
        // Xato emas: ism yozib olindi, faqat familiyasi so'raladi
        next = { ...next, firstName: word };
        changed = true;
        continue;
      }
    }
    const result = applyAnswer(field, value, next, lang);
    if (result.ok) {
      next = field === "childFullName" ? { ...result.draft, firstName: undefined } : result.draft;
      changed = true;
    } else if (next[field] == null) errors.push(result.error);
  }
  return { draft: next, errors, changed };
}
