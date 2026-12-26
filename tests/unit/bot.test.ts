import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { applyAnswer, mergeExtracted, missingFields, nextStep } = await import("@/bot/enroll");
const { verifyExtracted } = await import("@/bot/extract");
const { mentionedGenders, parseGender } = await import("@/lib/gender");
const { isCancel, menuAction, siteMessages, texts } = await import("@/bot/texts");
const { confirmView, currentMenuDay, formView, isExplicitTicket, parseTicket, statusView } = await import("@/bot/views");
const { plainAnswer } = await import("@/bot/advisor");
const { leadAlertText } = await import("@/lib/leads");

describe("bot: so'rovnoma tekshiruvi", () => {
  it("telefonni bir xil ko'rinishga keltiradi, noto'g'risini rad etadi", () => {
    expect(applyAnswer("phone", "90 123-45-67", {}, "UZ")).toEqual({ ok: true, draft: { phone: "+998 90 123 45 67" } });
    expect(applyAnswer("phone", "+7 999 123 45 67", {}, "RU")).toEqual({ ok: false, error: siteMessages.RU.form.errors.phone });
  });

  it("tabiiy yozilgan yoshni tushunadi", () => {
    expect(applyAnswer("childAge", "3 yarim yosh", {}, "UZ")).toMatchObject({ draft: { childAge: 3.5 } });
    expect(applyAnswer("childAge", "18 месяцев", {}, "RU")).toMatchObject({ draft: { childAge: 1.5 } });
    for (const bad of ["kichkina", "15", "6 oy"]) expect(applyAnswer("childAge", bad, {}, "UZ").ok).toBe(false);
  });

  it("saytdagi xato matnlarini tanlangan tilda beradi va matnni tozalaydi", () => {
    expect(applyAnswer("childFullName", "Al", {}, "EN")).toEqual({ ok: false, error: siteMessages.EN.form.errors.childNameShort });
    expect(applyAnswer("notes", "x".repeat(501), {}, "UZ")).toEqual({ ok: false, error: siteMessages.UZ.form.errors.tooLong });
    expect(applyAnswer("parentName", "  Dilnoza\u0000 \n Karimova ", {}, "UZ")).toMatchObject({ draft: { parentName: "Dilnoza Karimova" } });
  });

  it("bosqichlar tartibi: guruh va izohdan keyin tasdiqlash", () => {
    const full = { childFullName: "Amir Karimov", childAge: 4, childGender: "BOY" as const, parentName: "Anvar", phone: "+998 90 123 45 67", address: "Quvasoy" };
    expect(nextStep("address", full)).toBe("group");
    expect(nextStep("form", { ...full, childGender: undefined })).toBe("childGender");
    expect(nextStep("group", full)).toBe("notes");
    expect(nextStep("group", { ...full, notes: "allergiya" })).toBe("confirm");
    expect(nextStep("notes", full)).toBe("confirm");
  });

  it("jinsni 3 tilda va turli yozuvda taniydi, noaniq bo'lsa — null", () => {
    for (const s of ["o'g'il", "O‘g‘il bola", "óǵil bola", "ogil", "👦 Óǵil bola", "мальчик", "сын", "a boy"]) expect(parseGender(s)).toBe("BOY");
    for (const s of ["qiz", "Qizim bor", "👧 Qiz bola", "девочка", "дочка", "girl"]) expect(parseGender(s)).toBe("GIRL");
    for (const s of ["Amir Karimov", "o'g'il va qiz", "qiziqarli", "Qizilqum ko'chasi"]) expect(parseGender(s)).toBeNull();
    expect([...mentionedGenders("azizjon akramov, 5 yosh")]).toEqual([]);
  });

  it("erkin matndan: matnda yo'q telefon va jins qabul qilinmaydi", () => {
    const raw = { childFullName: "Aziz Akramov", childAge: "5", childBirthDate: null, childGender: "BOY" as const, parentName: null, phone: "+998 50 111 22 33", address: null, notes: null };
    const found = verifyExtracted(raw, "aziz akramov   5 yosh\n\n\n50 111  22 33");
    expect(found.phone).toBe("+998 50 111 22 33");
    expect(found.childGender).toBeUndefined();
    expect(verifyExtracted({ ...raw, phone: "+998 90 000 00 00" }, "aziz, o'g'il bola")).toMatchObject({ childGender: "boy" });
    expect(verifyExtracted({ ...raw, phone: "+998 90 000 00 00" }, "aziz").phone).toBeUndefined();
    const born = verifyExtracted({ ...raw, childAge: null, childBirthDate: "2022-12-24" }, "24.12.2022", new Date("2026-12-25"));
    expect(Number(born.childAge)).toBeGreaterThanOrEqual(4);
  });

  it("faqat ism yozilsa — familiya va qolgan maydonlar so'raladi", () => {
    const { draft, errors, changed } = mergeExtracted({ childFullName: "Amir", childAge: "4" }, {}, "UZ");
    expect(draft).toEqual({ childAge: 4, firstName: "Amir" });
    // Familiya keyingi xabarda kelsa — ism bilan birlashadi
    expect(mergeExtracted({ childFullName: "Karimov" }, draft, "UZ").draft).toMatchObject({ childFullName: "Amir Karimov", firstName: undefined });
    expect(changed).toBe(true);
    expect(missingFields(draft)).toEqual(["childFullName", "childGender", "parentName", "phone", "address"]);
    const view = formView(draft, errors, "UZ");
    expect(errors).toEqual([]);
    expect(view).toContain(`• ${texts.UZ.form.surname}`);
    expect(view).toContain(texts.UZ.fields.phone);
    // Avval to'g'ri yozilgan ma'lumot keyingi xabardagi xato bilan o'chib ketmaydi
    expect(mergeExtracted({ childAge: "99" }, { childAge: 4 }, "UZ")).toEqual({ draft: { childAge: 4 }, errors: [], changed: false });
  });
});

describe("bot: ko'rinishlar", () => {
  it("menyu tugmalari uchala tilda ham taniladi", () => {
    for (const t of Object.values(texts)) {
      for (const [action, label] of Object.entries(t.menu)) expect(menuAction(label)).toBe(action);
      expect(isCancel(t.cancel)).toBe(true);
    }
    expect(menuAction("Boǵça haqida / Aloqa")).toBeUndefined();
  });

  it("ariza raqamini turli yozuvda o'qiydi, telefon bilan adashtirmaydi", () => {
    for (const s of ["#SK-1051", "sk 1051", "1051", "# SK-1051"]) expect(parseTicket(s)).toBe("SK-1051");
    expect(parseTicket("+998 90 123 45 67")).toBeNull();
    expect(isExplicitTicket("1051")).toBe(false);
    expect(isExplicitTicket("#sk-1051")).toBe(true);
  });

  it("holat javobida sana Toshkent vaqtida", () => {
    const text = statusView({ ticketNumber: "SK-1051", status: "NEW", createdAt: new Date("2026-12-21T20:00:00Z") }, "UZ");
    expect(text).toContain("#SK-1051");
    expect(text).toContain("22.12.2026");
  });

  it("foydalanuvchi matni HTML teg bo'lib ketmaydi", () => {
    expect(confirmView({ parentName: "<b>Ali</b> & co" }, null, "UZ")).toContain("&lt;b&gt;Ali&lt;/b&gt; &amp; co");
  });

  it("yakshanba kuni dushanba menyusi ko'rsatiladi (Toshkent vaqti)", () => {
    expect(currentMenuDay(new Date("2026-12-20T10:00:00Z"))).toEqual({ day: 1, isToday: false });
    // UTC bo'yicha hali yakshanba, Toshkentda dushanba
    expect(currentMenuDay(new Date("2026-12-20T20:00:00Z"))).toEqual({ day: 1, isToday: true });
  });

  it("AI javobidan Markdown belgilarini olib tashlaydi", () => {
    expect(plainAnswer("**Narx**:\n* Órta guruh\n")).toBe("Narx:\n- Órta guruh");
  });
});

describe("adminga xabar (Telegram bot PRD 4)", () => {
  const lead = {
    ticketNumber: "SK-1051", type: "ENROLLMENT", source: "TELEGRAM_BOT", parentName: "Dilnoza", phone: "+998 90 123 45 67",
    telegramUsername: null, childFullName: "Amir Karimov", childAge: 3.5, group: null, address: "Çilonzor", notes: null, preferredLanguage: "UZ",
  } as unknown as Parameters<typeof leadAlertText>[0];

  it("manba, raqam, ota-ona, bola va holat bor", () => {
    const text = leadAlertText(lead);
    for (const part of ["#SK-1051", "🤖 Telegram Bot", "Dilnoza", "+998 90 123 45 67", "Amir Karimov, 3.5 yoş", "Holat: Yangi"]) expect(text).toContain(part);
    expect(leadAlertText({ ...lead, source: "WEBSITE_FORM" })).toContain("Manba: 🌐 Veb-sayt\n");
  });
});
