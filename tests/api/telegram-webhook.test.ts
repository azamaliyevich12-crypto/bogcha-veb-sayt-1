import { beforeEach, describe, expect, it, vi } from "vitest";

/* Telegram va baza o'rniga soxta nusxalar: xotiradagi bitta jadval va ushlab qolinadigan API chaqiruvlari. */
type Row = { telegramId: string; language: string | null; step: string | null; draft: unknown; chatSessionId: string | null; lastUpdateId: bigint | null };
const users = new Map<string, Row>();
const upsert = vi.fn();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    telegramUser: {
      upsert: (a: unknown) => upsert(a),
      update: async ({ where, data }: { where: { telegramId: string }; data: Partial<Row> }) => Object.assign(users.get(where.telegramId)!, data),
      updateMany: async ({ where, data }: { where: { telegramId: string }; data: { lastUpdateId: bigint } }) => {
        const row = users.get(where.telegramId)!;
        if (row.lastUpdateId === data.lastUpdateId) return { count: 0 };
        row.lastUpdateId = data.lastUpdateId;
        return { count: 1 };
      },
    },
    siteSettings: { findUnique: async () => ({ phonePrimary: "+998 71 200 00 00" }) },
  },
}));
vi.mock("@/lib/data", () => ({ loadSiteData: vi.fn() }));
vi.mock("@/lib/leads", () => ({ createLead: vi.fn(), findDuplicateLead: vi.fn() }));
const answerQuestion = vi.fn();
vi.mock("@/bot/advisor", () => ({ answerQuestion }));

const TOKEN = "1:test";
const { SECRET_HEADER, getWebhookBot, webhookSecret, webhookUrl } = await import("@/bot/webhook");
const { POST } = await import("@/app/api/telegram/webhook/route");

const calls: { method: string; payload: Record<string, unknown> }[] = [];
const replies = () => calls.filter((c) => c.method === "sendMessage").map((c) => String(c.payload.text));

const post = (body: unknown, secret: string | null = webhookSecret(TOKEN)) =>
  POST(
    new Request("https://smartkids.uz/api/telegram/webhook", {
      method: "POST",
      headers: secret === null ? {} : { [SECRET_HEADER]: secret },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const message = (update_id: number, text: string, chat: object = { id: 7, type: "private" }) => ({
  update_id,
  message: {
    message_id: update_id, date: 0, chat, text, from: { id: 7, is_bot: false, first_name: "A" },
    entities: text.startsWith("/") ? [{ type: "bot_command", offset: 0, length: text.length }] : undefined,
  },
});

beforeEach(async () => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
  calls.length = 0;
  users.clear();
  users.set("7", { telegramId: "7", language: "UZ", step: null, draft: null, chatSessionId: null, lastUpdateId: null });
  upsert.mockReset().mockImplementation(async ({ where }: { where: { telegramId: string } }) => {
    if (!users.has(where.telegramId)) {
      users.set(where.telegramId, { telegramId: where.telegramId, language: null, step: null, draft: null, chatSessionId: null, lastUpdateId: null });
    }
    return users.get(where.telegramId);
  });
  answerQuestion.mockReset().mockResolvedValue("Javob");
});

const { Bot } = await import("grammy");
vi.spyOn(Bot.prototype, "init").mockImplementation(async function (this: InstanceType<typeof Bot>) {
  this.botInfo = { id: 1, is_bot: true, first_name: "SmartKids", username: "test_bot" } as never;
});
(await getWebhookBot(TOKEN)).api.config.use(async (_prev, method, payload) => {
  calls.push({ method, payload: payload as Record<string, unknown> });
  return { ok: true, result: true } as never;
});

describe("POST /api/telegram/webhook", () => {
  it("faqat Telegramdan kelgan so'rovni qabul qiladi", async () => {
    for (const secret of [null, "", "x", webhookSecret("2:boshqa")]) expect((await post(message(1, "salom"), secret)).status).toBe(401);
    expect(answerQuestion).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  it("token kiritilmagan bo'lsa 503, buzuq so'rovda 400", async () => {
    expect((await post("{buzuq")).status).toBe(400);
    expect((await post({})).status).toBe(400);
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    expect((await post(message(1, "salom"))).status).toBe(503);
  });

  it("savolga javob beradi; Telegram qayta yuborsa, ikkinchi marta javob bermaydi", async () => {
    expect((await post(message(10, "Narxi qancha?"))).status).toBe(200);
    expect((await post(message(10, "Narxi qancha?"))).status).toBe(200);
    expect(answerQuestion).toHaveBeenCalledTimes(1);
    expect(replies()).toEqual(["Javob"]);
    // Telegram raqamlashni qaytadan boshlasa ham (kichik raqam) bot jim qolmaydi
    await post(message(3, "Manzil qayerda?"));
    expect(replies()).toEqual(["Javob", "Javob"]);
  });

  it("birinchi marta yozgan odamga til tanlashni taklif qiladi", async () => {
    users.clear();
    await post(message(11, "/start"));
    expect(calls.find((c) => c.method === "sendMessage")?.payload.reply_markup).toBeTruthy();
    expect(users.get("7")?.lastUpdateId).toBe(BigInt(11));
  });

  it("ishlov berishda xato bo'lsa, ota-onaga xabar boradi va Telegram qayta yubormaydi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answerQuestion.mockRejectedValue(new Error("AI yiqildi"));
    expect((await post(message(12, "Narxi qancha?"))).status).toBe(200);
    expect(replies()).toHaveLength(1);
    expect(replies()[0]).toContain("+998 71 200 00 00");
  });

  it("baza ishlamasa 500 qaytaradi — Telegram xabarni keyinroq qayta yuboradi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    upsert.mockRejectedValue(new Error("baza yo'q"));
    expect((await post(message(13, "salom"))).status).toBe(500);
  });

  it("guruhda faqat /id ishlaydi va a'zolar bazaga yozilmaydi", async () => {
    users.clear();
    await post(message(14, "/id", { id: -100, type: "supergroup" }));
    await post(message(15, "salom", { id: -100, type: "supergroup" }));
    expect(replies()).toEqual(["Chat ID: -100"]);
    expect(users.size).toBe(0);
  });
});

describe("webhook manzili", () => {
  it("sayt manzilidan yasaladi, https bo'lmasa rad etadi", () => {
    expect(webhookUrl("smartkids.vercel.app")).toBe("https://smartkids.vercel.app/api/telegram/webhook");
    expect(webhookUrl("https://smartkids.uz/uz?x=1")).toBe("https://smartkids.uz/api/telegram/webhook");
    for (const bad of ["http://smartkids.uz", "https://localhost:3000"]) expect(() => webhookUrl(bad)).toThrow();
  });

  it("maxfiy so'z tokenni oshkor qilmaydi va Telegram qoidasiga mos", () => {
    expect(webhookSecret(TOKEN)).toMatch(/^[a-f0-9]{64}$/);
    expect(webhookSecret(TOKEN)).not.toBe(webhookSecret("2:boshqa"));
  });
});
