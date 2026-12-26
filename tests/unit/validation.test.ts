import { describe, expect, it } from "vitest";
import { leadFormSchema, leadRequestSchema } from "@/lib/validation";

const yearsAgo = (years: number) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toISOString().slice(0, 10);
};

const valid = {
  type: "ENROLLMENT" as const,
  childFullName: "Karimov Amir",
  phone: "+998 90 123 45 67",
  address: "Çilonzor tumani, 9-kvartal",
  parentName: "Dilnoza",
  childGender: "BOY" as const,
  telegramUsername: "",
  childBirthDate: yearsAgo(4),
  groupId: "",
  notes: "",
};

const errorsOf = (input: unknown) => {
  const result = leadFormSchema.safeParse(input);
  if (result.success) return {};
  // Formadagi kabi har bir maydon uchun birinchi xato
  const out: Record<string, string> = {};
  for (const i of result.error.issues) out[i.path.join(".")] ??= i.message;
  return out;
};

describe("leadFormSchema", () => {
  it("to'g'ri arizani qabul qiladi", () => {
    expect(leadFormSchema.safeParse(valid).success).toBe(true);
    expect(leadFormSchema.safeParse({ ...valid, telegramUsername: "@smart_kids" }).success).toBe(true);
  });

  it("xato xabarlari tarjima kalitlari ko'rinishida qaytadi", () => {
    expect(errorsOf({ ...valid, childFullName: "" })).toMatchObject({ childFullName: "required" });
    expect(errorsOf({ ...valid, childFullName: "Al" })).toMatchObject({ childFullName: "childNameShort" });
    // Faqat ism yetmaydi, familiya ham kerak
    expect(errorsOf({ ...valid, childFullName: "Amir" })).toMatchObject({ childFullName: "childNameShort" });
    expect(errorsOf({ ...valid, childGender: null })).toMatchObject({ childGender: "required" });
    expect(errorsOf({ ...valid, parentName: "" })).toMatchObject({ parentName: "required" });
    expect(errorsOf({ ...valid, address: "" })).toMatchObject({ address: "required" });
    expect(errorsOf({ ...valid, address: "Ab" })).toMatchObject({ address: "addressShort" });
    expect(errorsOf({ ...valid, parentName: "A" })).toMatchObject({ parentName: "nameShort" });
    expect(errorsOf({ ...valid, phone: "+998 90 12" })).toMatchObject({ phone: "phone" });
    expect(errorsOf({ ...valid, telegramUsername: "ab" })).toMatchObject({ telegramUsername: "telegram" });
    expect(errorsOf({ ...valid, notes: "x".repeat(501) })).toMatchObject({ notes: "tooLong" });
  });

  it("bola yoshi 1 dan 8 yoshgacha bo'lishi kerak", () => {
    expect(errorsOf({ ...valid, childBirthDate: "" })).toMatchObject({ childBirthDate: "required" });
    expect(errorsOf({ ...valid, childBirthDate: yearsAgo(0) })).toMatchObject({ childBirthDate: "birthDate" });
    expect(errorsOf({ ...valid, childBirthDate: yearsAgo(10) })).toMatchObject({ childBirthDate: "birthDate" });
    expect(errorsOf({ ...valid, childBirthDate: "not-a-date" })).toMatchObject({ childBirthDate: "birthDate" });
  });

  it("majburiy maydonlar: bola ism-familiyasi, jinsi, tug'ilgan sana, ota-ona ismi, telefon, manzil", () => {
    const required = Object.keys(errorsOf({ type: "ENROLLMENT" }));
    expect(required.sort()).toEqual(["address", "childBirthDate", "childFullName", "childGender", "parentName", "phone"]);
    // Telegram va izoh — ixtiyoriy
    expect(leadFormSchema.safeParse({ ...valid, telegramUsername: undefined, notes: undefined }).success).toBe(true);
  });

  it("noma'lum ariza turini rad etadi", () => {
    expect(leadFormSchema.safeParse({ ...valid, type: "OTHER" }).success).toBe(false);
  });
});

describe("leadRequestSchema", () => {
  it("til majburiy va faqat uz/ru/en", () => {
    expect(leadRequestSchema.safeParse({ ...valid, locale: "ru" }).success).toBe(true);
    expect(leadRequestSchema.safeParse({ ...valid, locale: "de" }).success).toBe(false);
    expect(leadRequestSchema.safeParse(valid).success).toBe(false);
  });

  it("bot-tuzoq maydoni to'ldirilsa rad etadi", () => {
    expect(leadRequestSchema.safeParse({ ...valid, locale: "uz", website: "spam" }).success).toBe(false);
  });
});
