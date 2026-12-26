import { beforeEach, describe, expect, it, vi } from "vitest";
import { knowledgeFixture } from "../support/knowledge-fixture";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

const prisma = {
  chatSession: { findUnique: vi.fn(), create: vi.fn() },
  chatMessage: { create: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/knowledge", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/knowledge")>()),
  getKnowledge: vi.fn(async () => knowledgeFixture),
}));
const createLead = vi.fn();
vi.mock("@/lib/leads", () => ({ createLead }));
// Javobdan keyingi suhbat tahlili (boshliq paneli): so'rov konteksti tashqarisida chaqiriladi
const after = vi.fn();
const analyzeChatSession = vi.fn();
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<typeof import("next/server")>()), after }));
vi.mock("@/lib/director/chat-analysis-server", () => ({ analyzeChatSession }));

// Gemini'ga haqiqiy so'rov yubormaymiz: streamText chaqiruvini ushlab, tayyor javob oqimini qaytaramiz
const streamText = vi.fn();
vi.mock("ai", async (importOriginal) => ({ ...(await importOriginal<typeof import("ai")>()), streamText }));
type Part = { type: string; text?: string; error?: unknown };
const partsStream = (parts: Part[]) => ({
  fullStream: new ReadableStream<Part>({
    start(c) {
      parts.forEach((x) => c.enqueue(x));
      c.close();
    },
  }),
});
const fakeStream = (chunks: string[]) => partsStream(chunks.map((text) => ({ type: "text-delta", text })));

const { POST } = await import("@/app/api/chat/route");

let ip = 0;
const request = (body: unknown) =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.1.0.${++ip}` },
    body: JSON.stringify(body),
  });

describe("POST /api/chat (GEMINI_API_KEY'siz rejim)", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "");
    prisma.chatSession.findUnique.mockResolvedValue(null);
    prisma.chatSession.create.mockResolvedValue({ id: "session-1" });
    prisma.chatMessage.create.mockResolvedValue({});
  });

  it("javobni oqim ko'rinishida qaytaradi va suhbatni saqlaydi", async () => {
    const res = await POST(request({ locale: "uz", messages: [{ role: "user", content: "Какие документы нужны?" }] }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Chat-Session-Id")).toBe("session-1");
    expect(await res.text()).toBe("Свидетельство о рождении и медсправка.");

    expect(prisma.chatMessage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sessionId: "session-1", role: "USER", language: "RU" }),
    });
    expect(prisma.chatMessage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: "ASSISTANT", language: "RU" }),
    });
  });

  it("mavjud sessiyani davom ettiradi", async () => {
    prisma.chatSession.findUnique.mockResolvedValue({ id: "existing" });
    const res = await POST(
      request({ locale: "en", sessionId: "existing", messages: [{ role: "user", content: "What is the monthly fee?" }] }),
    );
    expect(res.headers.get("X-Chat-Session-Id")).toBe("existing");
    expect(prisma.chatSession.create).not.toHaveBeenCalled();
    // Javob yuborilgach suhbat boshliq paneli uchun tahlil qilinadi
    const scheduled = after.mock.calls.at(-1)?.[0] as () => unknown;
    scheduled();
    expect(analyzeChatSession).toHaveBeenCalledWith("existing");
  });

  it("noto'g'ri so'rovlarni rad etadi", async () => {
    expect((await POST(request({ locale: "uz", messages: [] }))).status).toBe(400);
    expect((await POST(request({ locale: "de", messages: [{ role: "user", content: "hi" }] }))).status).toBe(400);
    expect(
      (await POST(request({ locale: "uz", messages: [{ role: "assistant", content: "salom" }] }))).status,
    ).toBe(400);
    expect(
      (await POST(request({ locale: "uz", messages: [{ role: "user", content: "x".repeat(2001) }] }))).status,
    ).toBe(400);
  });
});

describe("POST /api/chat (Gemini rejimi)", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "");
    streamText.mockReset();
    createLead.mockReset();
    prisma.chatSession.findUnique.mockResolvedValue(null);
    prisma.chatSession.create.mockResolvedValue({ id: "session-2" });
    prisma.chatMessage.create.mockResolvedValue({});
  });

  it("standart gemini-3.5-flash-lite modelini qat'iy qoidalar bilan chaqiradi", async () => {
    streamText.mockReturnValue(fakeStream(["Hello!"]));
    await POST(request({ locale: "en", messages: [{ role: "user", content: "What is the monthly fee?" }] }));
    const args = streamText.mock.calls[0][0];
    expect(args.model.modelId).toBe("gemini-3.5-flash-lite");
    expect(args.instructions).toContain("Do NOT answer ANY other topic");
    expect(Object.keys(args.tools)).toEqual(["create_lead"]);
    // Bazada javob yo'q bo'lsa — PRD'dagi ma'muriyat telefoni iborasi
    expect(args.instructions).toContain("Bu savol bóyiça aniq ma’lumot beriş uçun ma’muriyatimizga qónǵiroq qilişingiz mumkin");
  });

  it("o'zbekcha javobni yangi alifboga o'tkazib yuboradi", async () => {
    streamText.mockReturnValue(fakeStream(["Bog‘", "chamizda bo‘s", "h o‘rinlar bor. Ro‘yxatdan o‘tish uchun ", "qo‘ng‘iroq qiling."]));
    const res = await POST(request({ locale: "uz", messages: [{ role: "user", content: "Bo‘sh o‘rinlar bormi?" }] }));
    expect(await res.text()).toBe("Boǵçamizda bóş órinlar bor. Róyxatdan ótiş uçun qónǵiroq qiling.");
  });

  it("inglizcha va ruscha javoblarga tegmaydi", async () => {
    streamText.mockReturnValue(fakeStream(["She can choose ", "the school-prep group."]));
    const res = await POST(request({ locale: "uz", messages: [{ role: "user", content: "What is the monthly fee?" }] }));
    expect(await res.text()).toBe("She can choose the school-prep group.");
  });

  it("chatdagi ariza PRD'dagi maydonlar bilan saqlanadi", async () => {
    streamText.mockReturnValue(fakeStream(["OK"]));
    createLead.mockResolvedValue({ ticketNumber: "SK-1050" });
    await POST(request({ locale: "ru", messages: [{ role: "user", content: "Хочу записать сына" }] }));
    const { execute } = streamText.mock.calls[0][0].tools.create_lead;

    // Gemini PRD 3.2: childAge — matn, preferredLanguage — UZ | RU | EN
    const input = {
      childFullName: "Амир Каримов",
      phone: "90 123 45 67",
      address: "Чиланзар, 9-квартал",
      childAge: "4 года",
      childGender: "BOY",
      parentName: "Анвар",
      preferredLanguage: "RU",
    };
    expect(await execute(input, {})).toEqual({ ok: true, ticketNumber: "SK-1050" });
    expect(createLead).toHaveBeenCalledWith(
      expect.objectContaining({
        childFullName: "Амир Каримов",
        address: "Чиланзар, 9-квартал",
        type: "ENROLLMENT",
        childAge: 4,
        preferredLanguage: "RU",
        source: "AI_CHAT",
        chatSessionId: "session-2",
      }),
    );

    expect(await execute({ ...input, phone: "123" }, {})).toMatchObject({ ok: false });
    // Ota-ona aytmagan jins (model taxmini) va familiyasiz ism qabul qilinmaydi
    expect(await execute({ ...input, childGender: "GIRL" }, {})).toMatchObject({ ok: false });
    expect(await execute({ ...input, childFullName: "Амир" }, {})).toMatchObject({ ok: false });
    expect(createLead).toHaveBeenCalledTimes(1);

    // Yosh tushunilmasa ham ariza saqlanadi, asl matn izohga yoziladi
    createLead.mockClear();
    await execute({ ...input, childAge: "kichkina", type: "TOUR" }, {});
    expect(createLead).toHaveBeenCalledWith(
      expect.objectContaining({ type: "TOUR", childAge: null, notes: "Yoşi: kichkina" }),
    );
  });

  it("Gemini xato bersa (429) — ota-onaga tushunarli xabar, texnik kod emas", async () => {
    streamText.mockReturnValue(partsStream([{ type: "error", error: new Error("429 Too Many Requests") }]));
    const res = await POST(request({ locale: "uz", messages: [{ role: "user", content: "Oylik tólov qança?" }] }));
    const text = await res.text();
    expect(text).toContain("Hozirça AI maslahatçimiz band");
    expect(text).toContain(knowledgeFixture.settings.phonePrimary);
    expect(text).not.toContain("429");
    // Javob suhbat tarixiga ham yoziladi
    expect(prisma.chatMessage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: "ASSISTANT", content: expect.stringContaining("band") }),
    });
  });

  it("bitta suhbatda xuddi shu bola uchun ikkinchi ariza yaratilmaydi", async () => {
    streamText.mockReturnValue(fakeStream(["OK"]));
    await POST(request({ locale: "uz", messages: [{ role: "user", content: "Ha, óǵlimni yozib qóying" }] }));
    const { execute } = streamText.mock.calls[0][0].tools.create_lead;
    prisma.chatSession.findUnique.mockResolvedValue({
      lead: { ticketNumber: "SK-1049", phone: "+998 90 000 00 02", childFullName: "Test Karimova" },
    });
    const input = { childFullName: "test karimova", phone: "90 000 00 02", address: "Yunusobod", childAge: "3", childGender: "BOY", parentName: "Ota", preferredLanguage: "UZ" };
    expect(await execute(input, {})).toEqual({ ok: true, ticketNumber: "SK-1049", alreadySaved: true });
    expect(createLead).not.toHaveBeenCalled();
    // Boshqa bola — yangi ariza
    createLead.mockResolvedValue({ ticketNumber: "SK-1051" });
    expect(await execute({ ...input, childFullName: "Test Aka" }, {})).toEqual({ ok: true, ticketNumber: "SK-1051" });
  });

  it("ariza saqlangandan keyin javob uzilsa — ota-onaga ariza raqami baribir aytiladi", async () => {
    createLead.mockResolvedValue({ ticketNumber: "SK-1077" });
    // Model avval create_lead vositasini chaqiradi, keyin Google 503 qaytaradi
    streamText.mockImplementation((args) => ({
      fullStream: new ReadableStream({
        async start(c) {
          await args.tools.create_lead.execute(
            { childFullName: "Test Bola", phone: "+998 90 000 00 01", address: "Çilonzor", childAge: "4", childGender: "BOY", parentName: "Ota", preferredLanguage: "UZ" },
            {},
          );
          c.enqueue({ type: "text-delta", text: "Arizangiz qabul" });
          c.enqueue({ type: "error", error: new Error("503 high demand") });
          c.close();
        },
      }),
    }));
    const res = await POST(request({ locale: "uz", messages: [{ role: "user", content: "Ha, óǵlimni yozib qóying" }] }));
    const text = await res.text();
    expect(text).toContain("#SK-1077");
    expect(text).not.toContain("band");
  });

  it("javobning yarmida uzilsa — boshlangan matndan keyin xabar qo'shiladi", async () => {
    streamText.mockReturnValue(
      partsStream([{ type: "text-delta", text: "Our fees are" }, { type: "error", error: new Error("network") }]),
    );
    const res = await POST(request({ locale: "en", messages: [{ role: "user", content: "What is the monthly fee?" }] }));
    expect(await res.text()).toMatch(/^Our fees are\n\nOur AI assistant is busy right now/);
  });
});

describe("POST /api/chat: limit (Gemini PRD 6)", () => {
  it("bitta IP dan daqiqasiga 10 ta xabar, 11-si — 429", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    prisma.chatSession.create.mockResolvedValue({ id: "session-3" });
    const send = () =>
      POST(
        new Request("http://localhost/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": "10.2.0.1" },
          body: JSON.stringify({ locale: "uz", messages: [{ role: "user", content: "Salom" }] }),
        }),
      );
    for (let i = 0; i < 10; i++) expect((await send()).status).toBe(200);
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("60");
  });
});
