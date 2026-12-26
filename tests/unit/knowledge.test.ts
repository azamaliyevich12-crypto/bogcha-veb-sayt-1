import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { buildSystemPrompt, detectLang, detectLangStrict, fallbackAnswer, isNoAnswerReply, OFF_TOPIC_REPLY, UNKNOWN_REPLY } =
  await import("@/lib/knowledge");
const { knowledgeFixture } = await import("../support/knowledge-fixture");

describe("detectLang", () => {
  it("kirill harflari bo'lsa — rus tili", () => {
    expect(detectLang("Сколько стоит?", "UZ")).toBe("RU");
  });

  it("o'zbek va ingliz so'zlarini ajratadi", () => {
    expect(detectLang("Oylik to'lov qancha?", "EN")).toBe("UZ");
    expect(detectLang("What is the monthly fee?", "UZ")).toBe("EN");
  });

  it("yangi alifbodagi o'zbekcha matnni taniydi", () => {
    expect(detectLang("Bóş órinlar bormi?", "EN")).toBe("UZ");
    expect(detectLang("Qança turadi?", "EN")).toBe("UZ");
  });

  it("aniqlab bo'lmasa sayt tilini qaytaradi", () => {
    expect(detectLang("+998 90 123 45 67", "RU")).toBe("RU");
    expect(detectLangStrict("+998 90 123 45 67")).toBeNull();
  });
});

describe("fallbackAnswer (GEMINI_API_KEY bo'lmaganda)", () => {
  it("savolga mos javobni savol tilida qaytaradi", () => {
    // Bazadagi savol yangi alifboda, ota-ona esa eski yozuvda so'rasa ham topiladi
    expect(fallbackAnswer(knowledgeFixture, "Oylik to‘lov qancha?", "UZ")).toEqual({
      lang: "UZ",
      text: "Oylik tólov 3 800 000 sóm.",
    });
    expect(fallbackAnswer(knowledgeFixture, "Oylik tólov qança?", "EN").text).toBe("Oylik tólov 3 800 000 sóm.");
    expect(fallbackAnswer(knowledgeFixture, "Какие документы нужны?", "UZ").text).toBe(
      "Свидетельство о рождении и медсправка.",
    );
    expect(fallbackAnswer(knowledgeFixture, "Do you provide a bus?", "UZ").text).toBe("We don’t offer a bus service.");
  });

  it("salomlashuvga salom bilan javob beradi", () => {
    expect(fallbackAnswer(knowledgeFixture, "Привет!", "UZ").text).toMatch(/^Здравствуйте/);
  });

  it("qabulga oid aniq savolga umumiy yozilish javobi emas, bazadagi javob qaytadi", () => {
    expect(fallbackAnswer(knowledgeFixture, "Какие документы нужны для поступления?", "UZ").text).toBe(
      "Свидетельство о рождении и медсправка.",
    );
  });

  it("yozilish istagida ariza tugmasi va telefonni taklif qiladi", () => {
    const { text } = fallbackAnswer(knowledgeFixture, "Farzandimni yozdirmoqchiman", "UZ");
    expect(text).toContain("Róyxatdan ótiş");
    expect(text).toContain("+998 71 200 00 00");
  });

  it("bog'chaga oid, lekin javobi yo'q savolga administrator telefonini beradi", () => {
    const { lang, text } = fallbackAnswer(knowledgeFixture, "Is there a swimming pool for kids?", "EN");
    expect(lang).toBe("EN");
    expect(text).toContain("+998 71 200 00 00");
    expect(text).toBe(UNKNOWN_REPLY.EN.replace("{phone}", "+998 71 200 00 00"));
  });

  it("javobsiz javoblar boshliq paneli uchun aniqlanadi (yangi va eski iboralar)", () => {
    for (const lang of ["UZ", "RU", "EN"] as const) {
      expect(isNoAnswerReply(UNKNOWN_REPLY[lang].replace("{phone}", "+998 71 200 00 00"))).toBe(true);
    }
    // Gemini iborani biroz boshqacha yozsa ham
    expect(isNoAnswerReply("Bu savol bo'yicha aniq ma'lumot berish uchun ma'muriyatimizga qo'ng'iroq qiling")).toBe(true);
    expect(isNoAnswerReply("Keçirasiz, bu savolga aniq javobim yóq.")).toBe(true);
    expect(isNoAnswerReply("Oylik tólov 1 500 000 sóm.")).toBe(false);
  });

  it("bog'chaga aloqasi yo'q savollarga PRD'dagi rad javobini qaytaradi", () => {
    expect(fallbackAnswer(knowledgeFixture, "What is the capital of France?", "EN").text).toBe(OFF_TOPIC_REPLY.EN);
    expect(fallbackAnswer(knowledgeFixture, "Напиши код на Python", "UZ").text).toBe(OFF_TOPIC_REPLY.RU);
    expect(fallbackAnswer(knowledgeFixture, "2+2 nechaga teng?", "UZ").text).toBe(OFF_TOPIC_REPLY.UZ);
    // Umumiy so'roq so'zi ("какая") bazadagi savolga tasodifan mos kelsa ham rad etiladi
    expect(fallbackAnswer(knowledgeFixture, "Какая погода завтра в Ташкенте?", "UZ").text).toBe(OFF_TOPIC_REPLY.RU);
  });
});

describe("buildSystemPrompt", () => {
  const prompt = buildSystemPrompt(knowledgeFixture, "RU");

  it("bazadagi narx, bo'sh o'rin va telefonni o'z ichiga oladi", () => {
    expect(prompt).toContain("3 800 000 sóm");
    expect(prompt).toContain("available spots now: 4");
    expect(prompt).toContain("+998 71 200 00 00");
    expect(prompt).toContain("10% sibling discount");
  });

  it("admin kiritgan mo'ljal va to'liq tavsifni beradi, bo'sh maydonlarni qo'shmaydi", () => {
    expect(prompt).toContain("Landmark: Metro bekati yonida");
    expect(prompt).toContain("Description: Работаем с 2015 года, методика Монтессори");
    expect(prompt).not.toContain("About:");
  });

  it("uchala tildagi savol-javoblarni beradi va sayt tilini ko'rsatadi", () => {
    expect(prompt).toContain("Какие документы нужны для поступления?");
    expect(prompt).toContain("What documents are required?");
    expect(prompt).toContain("reply in Russian");
  });

  it("qat'iy mavzu cheklovi va rad javoblarini o'z ichiga oladi", () => {
    for (const reply of Object.values(OFF_TOPIC_REPLY)) expect(prompt).toContain(reply);
    expect(prompt).toContain("Do NOT answer ANY other topic");
  });

  it("o'zbekcha javoblarda yangi alifboni talab qiladi", () => {
    expect(prompt).toContain('"ş" instead of "sh"');
    expect(prompt).toContain('"ǵ" instead of "g‘"');
  });

  it("chatda ariza uchun PRD'dagi majburiy maydonlarni so'raydi", () => {
    expect(prompt).toMatch(/Required: the child's first and last name,.*phone number.*home address.*age.*gender.*parent's name\. ALL SIX are mandatory/);
    expect(prompt).toContain("within 15 minutes");
  });
});
