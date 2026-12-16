import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { buildSystemPrompt, detectLang, fallbackAnswer } = await import("@/lib/knowledge");
const { knowledgeFixture } = await import("../support/knowledge-fixture");

describe("detectLang", () => {
  it("kirill harflari bo'lsa — rus tili", () => {
    expect(detectLang("Сколько стоит?", "UZ")).toBe("RU");
  });

  it("o'zbek va ingliz so'zlarini ajratadi", () => {
    expect(detectLang("Oylik to'lov qancha?", "EN")).toBe("UZ");
    expect(detectLang("What is the monthly fee?", "UZ")).toBe("EN");
  });

  it("aniqlab bo'lmasa sayt tilini qaytaradi", () => {
    expect(detectLang("+998 90 123 45 67", "RU")).toBe("RU");
  });
});

describe("fallbackAnswer (OPENAI_API_KEY bo'lmaganda)", () => {
  it("savolga mos javobni savol tilida qaytaradi", () => {
    expect(fallbackAnswer(knowledgeFixture, "Oylik to‘lov qancha?", "UZ")).toEqual({
      lang: "UZ",
      text: "Oylik to‘lov 3 800 000 so‘m.",
    });
    expect(fallbackAnswer(knowledgeFixture, "Какие документы нужны?", "UZ").text).toBe(
      "Свидетельство о рождении и медсправка.",
    );
    expect(fallbackAnswer(knowledgeFixture, "Do you provide a bus?", "UZ").text).toBe("We don’t offer a bus service.");
  });

  it("salomlashuvga salom bilan javob beradi", () => {
    expect(fallbackAnswer(knowledgeFixture, "Привет!", "UZ").text).toMatch(/^Здравствуйте/);
  });

  it("yozilish istagida ariza tugmasi va telefonni taklif qiladi", () => {
    const { text } = fallbackAnswer(knowledgeFixture, "Farzandimni yozdirmoqchiman", "UZ");
    expect(text).toContain("Ro‘yxatdan o‘tish");
    expect(text).toContain("+998 71 200 00 00");
  });

  it("javob topilmasa administrator telefonini beradi", () => {
    const { lang, text } = fallbackAnswer(knowledgeFixture, "What is the capital of France?", "EN");
    expect(lang).toBe("EN");
    expect(text).toContain("+998 71 200 00 00");
  });
});

describe("buildSystemPrompt", () => {
  const prompt = buildSystemPrompt(knowledgeFixture, "RU");

  it("bazadagi narx, bo'sh o'rin va telefonni o'z ichiga oladi", () => {
    expect(prompt).toContain("3 800 000 so‘m");
    expect(prompt).toContain("available spots now: 4");
    expect(prompt).toContain("+998 71 200 00 00");
    expect(prompt).toContain("10% sibling discount");
  });

  it("uchala tildagi savol-javoblarni beradi va sayt tilini ko'rsatadi", () => {
    expect(prompt).toContain("Какие документы нужны для поступления?");
    expect(prompt).toContain("What documents are required?");
    expect(prompt).toContain("reply in Russian");
  });
});
