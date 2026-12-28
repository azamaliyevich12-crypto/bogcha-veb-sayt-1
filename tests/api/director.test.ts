import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("ADMIN_SECRET", "test-secret-".padEnd(48, "x"));

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

const db = {
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
};
vi.mock("@/lib/admin/login-guard", () => ({
  takeAttempt: async () => ({ allowed: true, retryAfter: 0 }),
  resetAttempts: async () => {},
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    adminAccessCode: {
      findFirst: (a: unknown) => db.findFirst(a),
      findUnique: (a: unknown) => db.findUnique(a),
      update: (a: unknown) => db.update(a),
      count: (a: unknown) => db.count(a),
      create: (a: unknown) => db.create(a),
    },
    adminActivity: { create: vi.fn() },
  },
}));

const { POST: login } = await import("@/app/api/admin/auth/login/route");
const { PATCH: patchCode } = await import("@/app/api/director/codes/[id]/route");
const { POST: createCode } = await import("@/app/api/director/codes/route");
const { POST: assistant } = await import("@/app/api/director/assistant/route");
const { POST: analyzeSession } = await import("@/app/api/ai/analyze-session/route");
const { createSessionToken, SESSION_COOKIE } = await import("@/lib/admin/session");

const manager = { id: "m1", label: "Menejer", role: "MANAGER" };
const boss = { id: "d1", label: "Direktor", role: "SUPER_ADMIN" };
let ip = 0;
const loginReq = (body: unknown) =>
  new Request("http://localhost/api/admin/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.9.0.${++ip}` },
    body: JSON.stringify(body),
  });
const json = (body: unknown) => ({ method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function signInAs(user: typeof boss) {
  jar.set(SESSION_COOKIE, await createSessionToken(user.id));
  db.findFirst.mockResolvedValue(user); // getAdmin()
}

beforeEach(() => {
  jar.clear();
  Object.values(db).forEach((f) => f.mockReset());
});

describe("boshliq paneliga kirish (/director/login)", () => {
  it("oddiy admin kodi to'g'ri bo'lsa ham 403 qaytadi va sessiya ochilmaydi", async () => {
    db.findFirst.mockResolvedValue(manager);
    const res = await login(loginReq({ code: "abc12345", scope: "director" }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "forbidden" });
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("SUPER_ADMIN kodi bilan sessiya ochiladi", async () => {
    db.findFirst.mockResolvedValue(boss);
    const res = await login(loginReq({ code: "abc12345", scope: "director" }));
    expect(res.status).toBe(200);
    expect(jar.has(SESSION_COOKIE)).toBe(true);
  });

  it("oddiy admin panelga MANAGER kodi bilan kirish o'zgarmagan", async () => {
    db.findFirst.mockResolvedValue(manager);
    expect((await login(loginReq({ code: "abc12345" }))).status).toBe(200);
  });
});

describe("kirish kodlari API", () => {
  it("kirmagan — 401, oddiy admin — 403", async () => {
    expect((await createCode(new Request("http://x", json({ label: "Ali" })))).status).toBe(401);
    await signInAs(manager as typeof boss);
    expect((await createCode(new Request("http://x", json({ label: "Ali" })))).status).toBe(403);
  });

  it("yangi admin: kod formati tekshiriladi, ochiq kod faqat javobda bir marta qaytadi", async () => {
    await signInAs(boss);
    const bad = await createCode(new Request("http://x", { ...json({ label: "Ali", code: "ab-12" }), method: "POST" }));
    expect(bad.status).toBe(400);
    expect((await bad.json()).fields.code).toEqual(["codeFormat"]);

    db.findUnique.mockResolvedValue(null);
    db.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "n1", ...data }));
    const ok = await createCode(new Request("http://x", { ...json({ label: "Ali", position: "Menejer" }), method: "POST" }));
    expect(ok.status).toBe(201);
    const body = await ok.json();
    expect(body.code).toMatch(/^[a-zA-Z0-9]{10}$/);
    expect(db.create.mock.calls[0][0].data.codeHash).not.toContain(body.code);
  });

  it("boshliq o'zini bloklay olmaydi", async () => {
    await signInAs(boss);
    db.findUnique.mockResolvedValue({ ...boss, isActive: true });
    const res = await patchCode(new Request("http://x", json({ isActive: false })), ctx("d1"));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "selfLock" });
  });

  it("oxirgi faol boshliq kodini bloklab bo'lmaydi, boshqa boshliq bo'lsa — mumkin", async () => {
    await signInAs(boss);
    db.findUnique.mockResolvedValue({ id: "d2", role: "SUPER_ADMIN", isActive: true, label: "Ikkinchi" });
    db.count.mockResolvedValueOnce(0);
    expect((await patchCode(new Request("http://x", json({ isActive: false })), ctx("d2"))).status).toBe(409);

    db.count.mockResolvedValueOnce(1);
    db.update.mockResolvedValue({ id: "d2", label: "Ikkinchi" });
    expect((await patchCode(new Request("http://x", json({ isActive: false })), ctx("d2"))).status).toBe(200);
  });

  it("xodimni bloklash va kodni almashtirish", async () => {
    await signInAs(boss);
    db.findUnique.mockResolvedValueOnce({ ...manager, isActive: true }).mockResolvedValueOnce(null);
    db.update.mockResolvedValue({ id: "m1", label: "Menejer" });
    const res = await patchCode(new Request("http://x", json({ regenerate: true })), ctx("m1"));
    expect(res.status).toBe(200);
    expect((await res.json()).code).toMatch(/^[a-zA-Z0-9]{10}$/);
    expect(db.update.mock.calls[0][0].data.codeHash).toBeTruthy();
  });
});

describe("Gemini PRD endpointlari: kirish huquqi", () => {
  const post = (url: string, body: unknown) =>
    new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  it("/api/director/assistant — kirmagan 401, oddiy admin 403", async () => {
    const ask = () => assistant(post("http://localhost/api/director/assistant", { messages: [{ role: "user", content: "Salom" }] }));
    expect((await ask()).status).toBe(401);
    await signInAs(manager);
    expect((await ask()).status).toBe(403);
  });

  it("/api/ai/analyze-session — faqat kirganlar uchun, so'rov tekshiriladi", async () => {
    expect((await analyzeSession(post("http://localhost/api/ai/analyze-session", { sessionId: "s1" }))).status).toBe(401);
    await signInAs(manager);
    expect((await analyzeSession(post("http://localhost/api/ai/analyze-session", {}))).status).toBe(400);
  });
});
