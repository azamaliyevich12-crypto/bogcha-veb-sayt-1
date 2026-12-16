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
vi.mock("@/lib/leads", () => ({ createLead: vi.fn() }));

const { POST } = await import("@/app/api/chat/route");

let ip = 0;
const request = (body: unknown) =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.1.0.${++ip}` },
    body: JSON.stringify(body),
  });

describe("POST /api/chat (OPENAI_API_KEY'siz rejim)", () => {
  beforeEach(() => {
    vi.stubEnv("OPENAI_API_KEY", "");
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
