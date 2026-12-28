import { z } from "zod";
import { NEW_ACCESS_CODE_REGEX } from "@/lib/admin/codes";

const label = z.string().trim().min(2, "min").max(60, "tooLong");
const position = z
  .string()
  .trim()
  .max(60, "tooLong")
  .optional()
  .transform((v) => v || null);
/** Bo'sh qoldirilsa — kod avtomatik yaratiladi */
const code = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined)
  .refine((v) => v === undefined || NEW_ACCESS_CODE_REGEX.test(v), "codeFormat");

/** Yangi admin (boshliq PRD 3.2): ismi, lavozimi, kirish kodi (kamida 6 ta harf/raqam) */
export const codeCreateSchema = z.object({
  label,
  position,
  role: z.enum(["MANAGER", "SUPER_ADMIN"]).default("MANAGER"),
  code,
});

/** Tahrirlash, bloklash yoki kodni almashtirish */
export const codeUpdateSchema = z.object({
  label: label.optional(),
  position: position.optional(),
  role: z.enum(["MANAGER", "SUPER_ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  /** true — yangi kod yaratiladi (yoki `code` berilsa, o'sha qo'yiladi) */
  regenerate: z.boolean().optional(),
  code,
});
