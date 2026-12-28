import { beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "test-secret-".padEnd(48, "x");
vi.stubEnv("ADMIN_SECRET", SECRET);

// next/headers cookies() — so'rovdan tashqarida ishlashi uchun oddiy ombor
const jar = new Map<string, { value: string; options?: Record<string, unknown> }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

// Kirish cheklovining o'zi haqiqiy baza bilan tests/unit/admin-login-guard.test.ts da tekshiriladi
const attempts = new Map<string, number>();
vi.mock("@/lib/admin/login-guard", () => ({
  takeAttempt: async (ip: string) => {
    const count = (attempts.get(ip) ?? 0) + 1;
    attempts.set(ip, count);
    return { allowed: count <= 5, retryAfter: count >= 5 ? 60 : 0 };
  },
  resetAttempts: async (ip: string) => void attempts.delete(ip),
}));

const findFirst = vi.fn();
const update = vi.fn();
const activity = vi.fn();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    adminAccessCode: { findFirst: (a: unknown) => findFirst(a), update: (a: unknown) => update(a) },
    adminActivity: { create: (a: unknown) => activity(a) },
  },
}));

const { hashAccessCode } = await import("@/lib/admin/codes");
const { POST: login } = await import("@/app/api/admin/auth/login/route");
const { POST: logout } = await import("@/app/api/admin/auth/logout/route");
const { getAdmin, SESSION_COOKIE, SESSION_MAX_AGE, verifySessionToken } = await import("@/lib/admin/session");

const admin = { id: "admin-1", label: "Menejer Dilnoza", role: "MANAGER" };
let ip = 0;
const req = (code: unknown, fixedIp?: string) =>
  new Request("http://localhost/api/admin/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": fixedIp ?? `10.1.0.${++ip}` },
    body: JSON.stringify({ code }),
  });

describe("admin kirish", () => {
  beforeEach(() => {
    jar.clear();
    findFirst.mockReset();
    update.mockReset().mockResolvedValue({});
    activity.mockReset().mockResolvedValue({});
  });

  it("to'g'ri kod: 365 kunlik httpOnly sessiya cookie'si va jurnal yozuvi", async () => {
    findFirst.mockResolvedValue(admin);
    const res = await login(req("Menejer2026"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, admin: { label: "Menejer Dilnoza", role: "MANAGER" } });

    // Bazada kod emas, uning xeshi qidiriladi
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { codeHash: hashAccessCode("Menejer2026", SECRET), isActive: true } }));

    const cookie = jar.get(SESSION_COOKIE)!;
    expect(cookie.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
    expect(SESSION_MAX_AGE).toBe(365 * 24 * 60 * 60);
    expect(await verifySessionToken(cookie.value)).toBe("admin-1");
    expect(activity).toHaveBeenCalledWith({ data: expect.objectContaining({ adminId: "admin-1", adminLabel: "Menejer Dilnoza", action: "login" }) });
  });

  it("noto'g'ri yoki faol bo'lmagan kod — 401", async () => {
    findFirst.mockResolvedValue(null);
    const res = await login(req("Notogri123"));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "invalid" });
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("formatga mos kelmagan kod bazaga so'rov yubormaydi", async () => {
    const res = await login(req("ab-12"));
    expect(res.status).toBe(401);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it("5 marta xato — 1 daqiqa blok (to'g'ri kod ham qabul qilinmaydi)", async () => {
    findFirst.mockResolvedValue(null);
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await login(req("Notogri123", "10.9.9.9"))).status);
    expect(statuses).toEqual([401, 401, 401, 401, 429]);
    findFirst.mockResolvedValue(admin);
    const blocked = await login(req("Menejer2026", "10.9.9.9"));
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toMatchObject({ error: "locked", retryAfter: 60 });
    // Blok paytida kod bazadan umuman tekshirilmaydi
    expect(findFirst).toHaveBeenCalledTimes(5);
  });

  it("to'g'ri kod xato urinishlar hisobini tozalaydi", async () => {
    findFirst.mockResolvedValue(null);
    for (let i = 0; i < 4; i++) await login(req("Notogri123", "10.8.8.8"));
    findFirst.mockResolvedValue(admin);
    expect((await login(req("Menejer2026", "10.8.8.8"))).status).toBe(200);
    expect(attempts.has("10.8.8.8")).toBe(false);
  });

  it("sessiya: o'chirilgan kod bilan kirib bo'lmaydi, soxta token rad etiladi", async () => {
    findFirst.mockResolvedValue(admin);
    await login(req("Menejer2026"));
    expect(await getAdmin()).toEqual(admin);

    // Kod o'chirilgan (isActive = false) — bazadan topilmaydi
    findFirst.mockResolvedValue(null);
    expect(await getAdmin()).toBeNull();

    jar.set(SESSION_COOKIE, { value: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbi0xIn0.soxta" });
    findFirst.mockResolvedValue(admin);
    expect(await getAdmin()).toBeNull();
  });

  it("chiqish cookie'ni o'chiradi", async () => {
    findFirst.mockResolvedValue(admin);
    await login(req("Menejer2026"));
    const res = await logout();
    expect(res.status).toBe(200);
    expect(jar.has(SESSION_COOKIE)).toBe(false);
    expect(activity).toHaveBeenLastCalledWith({ data: expect.objectContaining({ action: "logout" }) });
  });
});
