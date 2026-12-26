import { beforeEach, describe, expect, it, vi } from "vitest";

/* Telegram'ga haqiqiy so'rov yuborilmaydi: API chaqiruvlari ushlanadi, baza xotirada. */
type Row = { telegramId: string; language: string | null; step: string | null; draft: unknown; chatSessionId: string | null };
const users = new Map<string, Row>();
const lead = { findUnique: vi.fn() };
vi.mock("@/lib/prisma", () => ({
  prisma: {
    telegramUser: {
      upsert: async ({ where }: { where: { telegramId: string } }) => {
        const id = where.telegramId;
        if (!users.has(id)) users.set(id, { telegramId: id, language: null, step: null, draft: null, chatSessionId: null });
        return users.get(id);
      },
      update: async ({ where, data }: { where: { telegramId: string }; data: Partial<Row> }) => Object.assign(users.get(where.telegramId)!, data),
    },
    lead: { findUnique: (a: unknown) => lead.findUnique(a) },
    siteSettings: { findUnique: async () => ({ phonePrimary: "+998 71 200 00 00" }) },
  },
}));
const groups = [
  { id: "g-kichik", name: "Kiçik guruh", ageRange: "3 – 4", minAgeMonths: 36, maxAgeMonths: 47, feeLabel: "3 800 000 sóm", availableSpots: 4 },
  { id: "g-orta", name: "Órta guruh", ageRange: "4 – 5", minAgeMonths: 48, maxAgeMonths: 59, feeLabel: "3 600 000 sóm", availableSpots: 2 },
];
vi.mock("@/lib/data", () => ({
  loadSiteData: async () => ({
    settings: { name: "SmartKids", phonePrimary: "+998 71 200 00 00", address: "Toşkent", workingHours: "08:00–18:00", latitude: 41, longitude: 69 },
    groups,
    schedule: [{ time: "08:00", title: "Kutib oliş" }],
    menu: [{ day: 2, meals: [{ mealType: "lunch", title: "Oş", description: "" }] }],
  }),
}));
const createLead = vi.fn();
const findDuplicateLead = vi.fn();
vi.mock("@/lib/leads", () => ({ createLead, findDuplicateLead }));
const answerQuestion = vi.fn();
vi.mock("@/bot/advisor", () => ({ answerQuestion }));

const extractApplication = vi.fn();
vi.mock("@/bot/extract", () => ({ extractApplication }));

const { createBot } = await import("@/bot/create-bot");
const { texts } = await import("@/bot/texts");

type Call = { method: string; payload: Record<string, unknown> };
const calls: Call[] = [];
const bot = createBot("1:test", {
  botInfo: { id: 1, is_bot: true, first_name: "SmartKids", username: "test_bot" } as never,
});
bot.api.config.use(async (_prev, method, payload) => {
  calls.push({ method, payload: payload as Record<string, unknown> });
  return { ok: true, result: true } as never;
});

let update = 0;
let userId = 100;
const send = async (message: Record<string, unknown>, chat: Record<string, unknown> = { id: userId, type: "private" }) => {
  calls.length = 0;
  const text = message.text as string | undefined;
  const entities = text?.startsWith("/") ? [{ type: "bot_command", offset: 0, length: text.length }] : undefined;
  await bot.handleUpdate({
    update_id: ++update,
    message: { message_id: update, date: 0, chat, from: { id: userId, is_bot: false, first_name: "A", username: "ota_ona" }, entities, ...message },
  } as never);
};
const press = async (data: string) => {
  calls.length = 0;
  await bot.handleUpdate({
    update_id: ++update,
    callback_query: {
      id: "1", chat_instance: "1", data, from: { id: userId, is_bot: false, first_name: "A", username: "ota_ona" },
      message: { message_id: 1, date: 0, chat: { id: userId, type: "private" }, text: "x" },
    },
  } as never);
};
const replies = () => calls.filter((c) => c.method === "sendMessage").map((c) => String(c.payload.text));
const uz = texts.UZ;

beforeEach(async () => {
  userId++;
  createLead.mockReset().mockResolvedValue({ ticketNumber: "SK-1060" });
  findDuplicateLead.mockReset().mockResolvedValue(null);
  answerQuestion.mockReset().mockResolvedValue("AI javobi");
  lead.findUnique.mockReset();
  extractApplication.mockReset().mockResolvedValue({});
});

const ALL = {
  parentName: "Dilnoza Karimova", phone: "90 123 45 67", childFullName: "Amir Karimov",
  childAge: "4 yarim yosh", childGender: "boy", address: "Chilonzor, 9-kvartal",
};
async function fillForm() {
  await send({ text: uz.menu.enroll });
  extractApplication.mockResolvedValueOnce(ALL);
  await send({ text: "hammasi bitta xabarda" });
}

describe("bot: til tanlash", () => {
  it("/start til so'raydi, tanlangan til eslab qolinadi", async () => {
    await send({ text: "/start" });
    expect(JSON.stringify(calls[0].payload.reply_markup)).toContain("lang:RU");
    await press("lang:RU");
    expect(replies()[0]).toContain("Здравствуйте");
    await send({ text: "/menu" });
    expect(replies()[0]).toBe(texts.RU.menuHint);
  });

  it("til tanlanmaguncha savol AI'ga yuborilmaydi", async () => {
    await send({ text: "Oylik to'lov qancha?" });
    expect(answerQuestion).not.toHaveBeenCalled();
    expect(JSON.stringify(calls[0].payload.reply_markup)).toContain("lang:UZ");
  });
});

describe("bot: ariza", () => {
  beforeEach(() => press("lang:UZ"));

  it("to'liq so'rovnoma: TELEGRAM_BOT manbasi bilan saqlanadi, #SK raqami beriladi", async () => {
    await fillForm();
    // 4.5 yosh → Órta guruh tavsiya qilinadi
    expect(JSON.stringify(calls.at(-1)!.payload.reply_markup)).toContain("⭐ Órta guruh");
    await press("group:g-orta");
    await send({ text: "Yong'oqqa allergiya" });
    expect(replies()[0]).toContain("Amir Karimov");
    expect(createLead).not.toHaveBeenCalled();
    await press("send");
    expect(createLead).toHaveBeenCalledWith({
      type: "ENROLLMENT", parentName: "Dilnoza Karimova", phone: "+998 90 123 45 67", childFullName: "Amir Karimov", childAge: 4.5, childGender: "BOY",
      address: "Chilonzor, 9-kvartal", groupId: "g-orta", notes: "Yong'oqqa allergiya",
      telegramUsername: "ota_ona", preferredLanguage: "UZ", source: "TELEGRAM_BOT",
    });
    expect(replies()[0]).toContain("#SK-1060");

    // Eski xabardagi tugma qayta bosilsa, ikkinchi ariza yaratilmaydi
    await press("send");
    expect(createLead).toHaveBeenCalledTimes(1);
  });

  it("xuddi shu telefon va bola uchun ogohlantiradi", async () => {
    findDuplicateLead.mockResolvedValue({ ticketNumber: "SK-1001", status: "CALLED" });
    await fillForm();
    await press("skip:group");
    await press("skip:notes");
    await press("send");
    expect(replies()[0]).toContain("#SK-1001");
    expect(createLead).not.toHaveBeenCalled();
  });

  it("yetishmagan ma'lumotlarni so'raydi, hammasi to'lmaguncha oldinga o'tmaydi", async () => {
    await send({ text: uz.menu.enroll });
    expect(replies()[0]).toContain(uz.fields.childGender);
    extractApplication.mockResolvedValueOnce({ childFullName: "Amir Karimov" });
    await send({ text: "Amir Karimov" });
    expect(replies()[0]).toContain("Amir Karimov");
    for (const f of ["childAge", "childGender", "parentName", "phone", "address"] as const) expect(replies()[0]).toContain(`• ${uz.fields[f]}`);
    expect(replies()[0]).not.toContain(`• ${uz.fields.childFullName}`);

    await send({ text: uz.gender.GIRL }); // tugma — AI'siz
    await send({ contact: { phone_number: "998901234567", first_name: "D" } });
    expect(extractApplication).toHaveBeenCalledTimes(1);
    expect(users.get(String(userId))!.step).toBe("form");
    extractApplication.mockResolvedValueOnce({ childAge: "4", parentName: "Dilnoza", address: "Quvasoy" });
    await send({ text: "Dilnoza\n\n\n4 yosh      Quvasoy" });
    expect(users.get(String(userId))!.step).toBe("group");
    expect(users.get(String(userId))!.draft).toMatchObject({ childGender: "GIRL", phone: "+998 90 123 45 67", childAge: 4 });
  });

  it("avval ism, keyin familiya yozilsa — birlashtiradi", async () => {
    await send({ text: uz.menu.enroll });
    extractApplication.mockResolvedValueOnce({ childFullName: "Aziz" });
    await send({ text: "aziz" });
    expect(replies()[0]).toContain(`• ${uz.form.surname}`);
    await send({ text: "Akramov" });
    expect(replies()[0]).toContain("Aziz Akramov");
    expect(extractApplication).toHaveBeenCalledTimes(1);
  });

  it("AI ishlamay qolsa — bittalab so'raydi", async () => {
    await send({ text: uz.menu.enroll });
    extractApplication.mockResolvedValue(null);
    await send({ text: "Amir Karimov, 4 yosh" });
    expect(replies()[0]).toBe(uz.ask.childFullName);
    for (const text of ["Amir Karimov", "4", "o'g'il", "Dilnoza"]) await send({ text });
    await send({ text: "salom" });
    expect(users.get(String(userId))!.step).toBe("phone"); // xato javobda o'sha bosqichda qoladi
    await send({ contact: { phone_number: "998901234567", first_name: "D" } });
    await send({ text: "Quvasoy" });
    expect(users.get(String(userId))!.step).toBe("group");
  });

  it("bekor qilsa — asosiy menyu", async () => {
    await send({ text: uz.menu.enroll });
    await send({ text: uz.cancel });
    expect(replies()[0]).toBe(uz.cancelled);
    expect(users.get(String(userId))!.step).toBeNull();
    expect(answerQuestion).not.toHaveBeenCalled();
  });

  it("saqlashda xato bo'lsa, qoralama yo'qolmaydi", async () => {
    createLead.mockRejectedValueOnce(new Error("db"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await fillForm();
    await press("skip:group");
    await press("skip:notes");
    await press("send");
    expect(users.get(String(userId))!.step).toBe("confirm");
    await press("send");
    expect(replies()[0]).toContain("#SK-1060");
  });
});

describe("bot: AI, holat va menyu", () => {
  beforeEach(() => press("lang:UZ"));

  it("oddiy matn saytdagi AI maslahatchiga boradi, daqiqasiga 10 tagacha", async () => {
    for (let i = 0; i < 10; i++) await send({ text: "Oylik to'lov qancha?" });
    expect(replies()).toEqual(["AI javobi"]);
    await send({ text: "Yana savol" });
    expect(replies()).toEqual([uz.rateLimit]);
    expect(answerQuestion).toHaveBeenCalledTimes(10);
  });

  it("ariza holati: shaxsiy ma'lumotlarsiz", async () => {
    lead.findUnique.mockResolvedValue({ ticketNumber: "SK-1051", status: "SCHEDULED", createdAt: new Date() });
    await send({ text: uz.menu.status });
    await send({ text: "1051" });
    expect(replies()[0]).toContain(uz.status.SCHEDULED);
    expect(lead.findUnique.mock.calls[0][0].select).toEqual({ ticketNumber: true, status: true, createdAt: true });
    lead.findUnique.mockResolvedValue(null);
    await send({ text: "#SK-9999" });
    expect(replies()[0]).toContain("topilmadi");
  });

  it("menyu kunlari va kun tartibi tugmalari", async () => {
    await send({ text: uz.menu.food });
    await press("menu:2");
    expect(String(calls.find((c) => c.method === "editMessageText")!.payload.text)).toContain("Oş");
    await press("schedule");
    expect(String(calls.find((c) => c.method === "editMessageText")!.payload.text)).toContain("08:00");
  });

  it("guruhda jim turadi, faqat /id ishlaydi", async () => {
    const group = { id: -500, type: "group", title: "Adminlar" };
    await send({ text: "Oylik to'lov qancha?" }, group);
    expect(calls).toEqual([]);
    await send({ text: "/id" }, group);
    expect(replies()).toEqual(["Chat ID: -500"]);
  });

  it("rasm yuborilsa — matn yozishni so'raydi", async () => {
    await send({ photo: [{ file_id: "x" }] });
    expect(replies()).toEqual([uz.onlyText]);
  });
});
