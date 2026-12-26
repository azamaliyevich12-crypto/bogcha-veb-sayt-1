import { z } from "zod";
import { ageInMonths } from "./age";
import { isValidUzPhone } from "./phone";

export const CHILD_GENDERS = ["BOY", "GIRL"] as const;
export type ChildGender = (typeof CHILD_GENDERS)[number];

/** Ism VA familiya: kamida ikkita so'z */
const hasSurname = (v: string) => v.split(/\s+/).filter(Boolean).length >= 2;

/**
 * Ariza formasi uchun yagona sxema: brauzerda ham, serverda ham ishlatiladi.
 * Xato xabarlari — tarjima kalitlari (form.errors.*).
 */
export const leadFormSchema = z.object({
  type: z.enum(["ENROLLMENT", "TOUR"]),
  /** Bolaning ism-familiyasi — majburiy (faqat ism yetmaydi) */
  childFullName: z
    .string()
    .trim()
    .min(1, { error: "required" })
    .min(3, { error: "childNameShort" })
    .max(100, { error: "tooLong" })
    .refine(hasSurname, { error: "childNameShort" }),
  childGender: z.enum(CHILD_GENDERS, { error: "required" }),
  /** Admin shu raqamga qo'ng'iroq qiladi — majburiy */
  phone: z.string().refine(isValidUzPhone, { error: "phone" }),
  /** Yashash manzili (tuman, mahalla yoki ko'cha) — majburiy */
  address: z.string().trim().min(1, { error: "required" }).min(3, { error: "addressShort" }).max(200, { error: "tooLong" }),
  /** Ota-onaning ismi — majburiy */
  parentName: z.string().trim().min(1, { error: "required" }).min(2, { error: "nameShort" }).max(100, { error: "tooLong" }),
  telegramUsername: z
    .string()
    .trim()
    .max(33, { error: "telegram" })
    .refine((v) => v === "" || /^@?[a-zA-Z0-9_]{5,32}$/.test(v), { error: "telegram" })
    .optional(),
  childBirthDate: z
    .string()
    .min(1, { error: "required" })
    .refine(
      (v) => {
        const d = new Date(v);
        if (Number.isNaN(d.getTime())) return false;
        const months = ageInMonths(d);
        return months >= 12 && months <= 96;
      },
      { error: "birthDate" },
    ),
  groupId: z.string().optional(),
  notes: z.string().trim().max(500, { error: "tooLong" }).optional(),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;

export const leadRequestSchema = leadFormSchema.extend({
  locale: z.enum(["uz", "ru", "en"]),
  /** Bot-tuzoq: odam to'ldirmaydigan yashirin maydon */
  website: z.string().max(0).optional(),
});
