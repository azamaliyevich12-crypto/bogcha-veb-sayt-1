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
const fakeStream = (chunks: string[]) => ({
  textStream: new ReadableStream<string>({
    start(c) {
      chunks.forEach((x) => c.enqueue(x));
      c.close();
    },
  }),
});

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

  it("gemini-2.5-flash modelini qat'iy qoidalar bilan chaqiradi", async () => {
    streamText.mockReturnValue(fakeStream(["Hello!"]));
    await POST(request({ locale: "en", messages: [{ role: "user", content: "What is the monthly fee?" }] }));
    const args = streamText.mock.calls[0][0];
    expect(args.model.modelId).toBe("gemini-2.5-flash");
    expect(args.instructions).toContain("Do NOT answer ANY other topic");
    expect(Object.keys(args.tools)).toEqual(["createLead"]);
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
    await POST(request({ locale: "ru", messages: [{ role: "user", content: "Хочу записать ребёнка" }] }));
    const { execute } = streamText.mock.calls[0][0].tools.createLead;

    const input = {
      type: "ENROLLMENT",
      childFullName: "Амир Каримов",
      phone: "90 123 45 67",
      address: "Чиланзар, 9-квартал",
      childAgeYears: 4,
      language: "RU",
    };
    expect(await execute(input, {})).toEqual({ ok: true, ticketNumber: "SK-1050" });
    expect(createLead).toHaveBeenCalledWith(
      expect.objectContaining({
        childFullName: "Амир Каримов",
        address: "Чиланзар, 9-квартал",
        childAge: 4,
        preferredLanguage: "RU",
        source: "AI_CHAT",
        chatSessionId: "session-2",
      }),
    );

    expect(await execute({ ...input, phone: "123" }, {})).toMatchObject({ ok: false });
  });
});
