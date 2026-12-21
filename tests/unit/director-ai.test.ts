import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { analyzeHeuristic, classifyTopic } = await import("@/lib/director/chat-analysis");
const { copilotFallback, detectIntent } = await import("@/lib/director/copilot");
type Snapshot = import("@/lib/director/copilot").CopilotSnapshot;

describe("suhbat tahlili (kalit so'zlar)", () => {
  it("mavzuni uch tilda va ikkala o'zbek alifbosida aniqlaydi", () => {
    expect(classifyTopic(["Oylik to'lov qancha?"])).toBe("PRICING");
    expect(classifyTopic(["Oylik tólov qancha?"])).toBe("PRICING");
    expect(classifyTopic(["Есть ли свободные места?"])).toBe("SPOTS");
    expect(classifyTopic(["What is on the menu?"])).toBe("MENU");
    expect(classifyTopic(["Qanday hujjatlar kerak?"])).toBe("DOCUMENTS");
    expect(classifyTopic(["salom"])).toBe("OTHER");
  });

  it("kayfiyat va AI javob bera olmagan savol", () => {
    const positive = analyzeHeuristic([
      { role: "USER", content: "Narxlar qancha?" },
      { role: "ASSISTANT", content: "3 500 000 sóm" },
      { role: "USER", content: "Rahmat, zo'r!" },
    ]);
    expect(positive).toMatchObject({ sentiment: "POSITIVE", topic: "PRICING", isResolved: true, openQuestion: null });

    const negative = analyzeHeuristic([
      { role: "USER", content: "Бассейн есть?" },
      { role: "ASSISTANT", content: "К сожалению, у меня нет точного ответа на этот вопрос. Наш администратор поможет: +998 71 200 00 00." },
      { role: "USER", content: "Очень дорого и плохо" },
    ]);
    expect(negative.sentiment).toBe("NEGATIVE");
    expect(negative.isResolved).toBe(false);
    expect(negative.openQuestion).toBe("Бассейн есть?");
  });
});

const snapshot: Snapshot = {
  periodLabel: { current: "dekabr (1–17)", previous: "noyabr (1–17)" },
  current: { leads: 20, enrolled: 6, tours: 8, conversion: 30, aiUsers: 40 },
  previous: { leads: 15, enrolled: 5, tours: 4, aiUsers: 30 },
  staff: [
    { name: "Dilnoza", score: 90, called: 15, enrolled: 4, tours: 5, avgMinutes: 12, overdue: 0, conversion: 27 },
    { name: "Aziz", score: 40, called: 10, enrolled: 1, tours: 2, avgMinutes: 95, overdue: 2, conversion: 10 },
  ],
  groups: [
    { name: "Kichik guruh", capacity: 15, filled: 14, available: 1, fee: 3500000 },
    { name: "Maktabga tayyorlov", capacity: 20, filled: 12, available: 8, fee: 4200000 },
  ],
  finance: { revenue: 82400000, potential: 136500000, lost: 37100000 },
  ai: {
    sessions: 40,
    sentiment: { POSITIVE: 10, NEUTRAL: 26, NEGATIVE: 4 },
    topics: [{ topic: "PRICING", count: 17 }, { topic: "SPOTS", count: 10 }],
    negativeExamples: ["Juda qimmat"],
    openQuestions: ["Basseyn bormi?"],
  },
  alerts: { staleNew: 2, overdue: 1 },
};

describe("boshliq AI yordamchisi (kalitsiz rejim)", () => {
  it("PRD'dagi 4 savol turini taniydi", () => {
    expect(detectIntent("Bu oy qaysi admin eng yaxshi ishladi?")).toBe("staff");
    expect(detectIntent("Ótgan oyga qaraganda qabul qilingan bolalar soni qançaga ózgardi?")).toBe("enrolled");
    expect(detectIntent("Ota-onalar AI dan eng kóp nima haqida şikoyat qilişyapti?")).toBe("complaints");
    expect(detectIntent("Qaysi yoş guruhida bóş órinlar kóp qolgan?")).toBe("spots");
  });

  it("aniq raqamlar bilan, savol tilida javob beradi", () => {
    expect(copilotFallback("Bu oy qaysi admin eng yaxshi ishladi?", snapshot, "RU")).toContain("Dilnoza: 90 ball");
    expect(copilotFallback("How did enrollments change compared to last month?", snapshot, "UZ")).toContain("+1 (+20%)");
    expect(copilotFallback("На что родители жалуются?", snapshot, "UZ")).toContain("негативных — 4 (10%)");
    expect(copilotFallback("Qaysi guruhda bo'sh o'rin ko'p?", snapshot, "RU")).toContain("Maktabga tayyorlov: 8 ta");
  });
});

describe("questionLang: boshliq savolining tili", () => {
  it("o'zbek, rus va ingliz tilidagi savollarni ajratadi", async () => {
    const { questionLang } = await import("@/lib/director/copilot");
    expect(questionLang("Bu oy qaysi admin eng yaxshi ishladi?", "RU")).toBe("UZ");
    expect(questionLang("Сколько свободных мест осталось?", "UZ")).toBe("RU");
    expect(questionLang("Which staff member performed best this month?", "UZ")).toBe("EN");
    expect(questionLang("How much revenue do we expect?", "UZ")).toBe("EN");
    expect(questionLang("ok", "RU")).toBe("RU");
  });
});
