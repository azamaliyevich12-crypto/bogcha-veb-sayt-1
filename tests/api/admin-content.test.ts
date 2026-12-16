import { beforeEach, describe, expect, it, vi } from "vitest";

let currentAdmin: { id: string; label: string; role: "MANAGER" } | null = null;
vi.mock("@/lib/admin/session", () => ({
  adminOrUnauthorized: async () => currentAdmin ?? Response.json({ error: "unauthorized" }, { status: 401 }),
}));

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a), io: async () => {} }));

const db = {
  knowledgeBase: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  ageGroup: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  lead: { findUniqueOrThrow: vi.fn(), update: vi.fn() },
  adminActivity: { create: vi.fn() },
  $transaction: vi.fn(),
};
vi.mock("@/lib/prisma", () => ({ prisma: db }));

const knowledge = await import("@/app/api/admin/knowledge/route");
const knowledgeItem = await import("@/app/api/admin/knowledge/[id]/route");
const groups = await import("@/app/api/admin/groups/route");
const leadItem = await import("@/app/api/admin/leads/[id]/route");

const json = (body: unknown, method = "POST") =>
  new Request("http://localhost/api/admin/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const tri = (base: string, v: string) => ({ [`${base}Uz`]: v, [`${base}Ru`]: v, [`${base}En`]: v });

describe("admin kontent API", () => {
  beforeEach(() => {
    currentAdmin = { id: "a1", label: "Menejer", role: "MANAGER" };
    revalidateTag.mockReset();
    for (const model of [db.knowledgeBase, db.ageGroup, db.lead]) for (const fn of Object.values(model)) fn.mockReset();
    db.adminActivity.create.mockReset().mockResolvedValue({});
    db.$transaction.mockReset().mockImplementation((cb: (tx: typeof db) => unknown) => cb(db));
  });

  it("kirmagan foydalanuvchi — 401, bazaga tegmaydi", async () => {
    currentAdmin = null;
    expect((await knowledge.GET()).status).toBe(401);
    expect((await knowledge.POST(json({}))).status).toBe(401);
    expect((await leadItem.PATCH(json({ status: "CALLED" }, "PATCH"), params("l1"))).status).toBe(401);
    expect(db.knowledgeBase.findMany).not.toHaveBeenCalled();
  });

  it("AI bilim qo'shish: o'zbekcha yangi alifboga o'tadi, jurnal yoziladi, sayt keshi yangilanadi", async () => {
    db.knowledgeBase.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "kb1", ...data }));
    const res = await knowledge.POST(json({ category: "transport", ...tri("question", "Transport xizmati bormi?"), ...tri("answer", "Ha, bog‘chaning avtobusi bor") }));
    expect(res.status).toBe(201);
    const data = db.knowledgeBase.create.mock.calls[0][0].data;
    expect(data.questionUz).toBe("Transport xizmati bormi?");
    expect(data.answerUz).toBe("Ha, boǵçaning avtobusi bor");
    expect(data.answerRu).toBe("Ha, bog‘chaning avtobusi bor"); // rus/ingliz maydonlariga tegilmaydi
    expect(db.adminActivity.create).toHaveBeenCalledWith({ data: expect.objectContaining({ action: "knowledge.create", entity: "knowledge", entityId: "kb1" }) });
    expect(revalidateTag).toHaveBeenCalledWith("site-data", { expire: 0 });
  });

  it("noto'g'ri ma'lumot — 400 va maydon xatolari, saqlanmaydi", async () => {
    const res = await knowledge.POST(json({ category: "", ...tri("question", "Savol"), ...tri("answer", "") }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("validation");
    expect(body.fields.category).toEqual(["required"]);
    expect(body.fields.answerUz).toEqual(["required"]);
    expect(db.knowledgeBase.create).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("topilmagan yozuvni o'chirish — 404", async () => {
    db.knowledgeBase.delete.mockRejectedValue(Object.assign(new Error("not found"), { code: "P2025" }));
    const res = await knowledgeItem.DELETE(new Request("http://localhost"), params("missing"));
    expect(res.status).toBe(404);
  });

  it("yangi guruhga takrorlanmas slug beriladi", async () => {
    db.ageGroup.findUnique.mockResolvedValueOnce({ id: "x" }).mockResolvedValueOnce(null);
    db.ageGroup.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "g1", ...data }));
    const res = await groups.POST(
      json({
        ...tri("name", "Junior Group"),
        ...tri("description", "Tavsif"),
        featuresUz: ["Rasm"], featuresRu: ["Рисование"], featuresEn: ["Art"],
        ageRange: "3 – 4", minAgeMonths: 36, maxAgeMonths: 48, monthlyFee: 3800000, capacity: 12, availableSpots: 4,
      }),
    );
    expect(res.status).toBe(201);
    expect(db.ageGroup.create.mock.calls[0][0].data.slug).toBe("junior-group-2");
  });
});

describe("ariza yangilash (qo'ng'iroqlar markazi)", () => {
  const lead = { id: "l1", status: "SCHEDULED", callNotes: null, nextCallAt: null, groupId: "g1" };

  beforeEach(() => {
    db.lead.findUniqueOrThrow.mockResolvedValue(lead);
    db.lead.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...lead, ...data }));
  });

  it("qabul qilindi + bo'sh o'rinni kamaytirish: guruh yangilanadi, jurnalda tafsilot", async () => {
    db.ageGroup.updateMany.mockResolvedValue({ count: 1 });
    const res = await leadItem.PATCH(json({ status: "ENROLLED", callNotes: "Shartnoma imzolandi", decrementSpots: true }, "PATCH"), params("l1"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ spotsDecremented: true });
    expect(db.ageGroup.updateMany).toHaveBeenCalledWith({ where: { id: "g1", availableSpots: { gt: 0 } }, data: { availableSpots: { decrement: 1 } } });
    expect(db.adminActivity.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "lead.update",
        entityId: "l1",
        details: { from: "SCHEDULED", to: "ENROLLED", notes: true, spotsDecremented: true },
      }),
    });
    // Bo'sh o'rinlar soni saytda darhol yangilanishi kerak
    expect(revalidateTag).toHaveBeenCalledWith("site-data", { expire: 0 });
  });

  it("bo'sh o'rin qolmagan bo'lsa manfiyga tushmaydi", async () => {
    db.ageGroup.updateMany.mockResolvedValue({ count: 0 });
    const res = await leadItem.PATCH(json({ status: "ENROLLED", decrementSpots: true }, "PATCH"), params("l1"));
    expect(await res.json()).toMatchObject({ spotsDecremented: false });
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("boshqa holatlarda o'rin kamaytirilmaydi; o'zgarish bo'lmasa jurnal yozilmaydi", async () => {
    await leadItem.PATCH(json({ status: "SCHEDULED", decrementSpots: true }, "PATCH"), params("l1"));
    expect(db.ageGroup.updateMany).not.toHaveBeenCalled();
    expect(db.adminActivity.create).not.toHaveBeenCalled();
  });

  it("noto'g'ri holat — 400", async () => {
    const res = await leadItem.PATCH(json({ status: "CONTACTED" }, "PATCH"), params("l1"));
    expect(res.status).toBe(400);
  });
});
