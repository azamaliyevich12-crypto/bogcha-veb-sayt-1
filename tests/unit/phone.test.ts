import { describe, expect, it } from "vitest";
import { formatPhone, isValidUzPhone, phoneDigits } from "@/lib/phone";

describe("phone", () => {
  it("raqamni +998 XX XXX XX XX ko'rinishiga keltiradi", () => {
    expect(formatPhone("901234567")).toBe("+998 90 123 45 67");
    expect(formatPhone("+998901234567")).toBe("+998 90 123 45 67");
    expect(formatPhone("998 (90) 123-45-67")).toBe("+998 90 123 45 67");
  });

  it("yozish jarayonida qisman raqamni ham formatlaydi", () => {
    expect(formatPhone("+998 9")).toBe("+998 9");
    expect(formatPhone("+998 90 12")).toBe("+998 90 12");
    expect(formatPhone("")).toBe("+998");
    // "+998" ning bir qismi o'chirilsa, prefiks tiklanadi
    expect(formatPhone("+99")).toBe("+998");
  });

  it("12 ta raqamdan ortig'ini kesadi", () => {
    expect(phoneDigits("+998 90 123 45 67 89")).toBe("998901234567");
  });

  it("faqat to'liq O'zbekiston raqamini qabul qiladi", () => {
    expect(isValidUzPhone("+998 90 123 45 67")).toBe(true);
    expect(isValidUzPhone("90 123 45 67")).toBe(true);
    expect(isValidUzPhone("+998 90 123 45")).toBe(false);
    expect(isValidUzPhone("+7 900 123 45 67")).toBe(false);
    expect(isValidUzPhone("")).toBe(false);
  });
});
