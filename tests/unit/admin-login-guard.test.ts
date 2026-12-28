import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * Hisob SQL ichida yuritiladi, shuning uchun haqiqiy PostgreSQL bilan tekshiriladi.
 * Faqat kompyuterdagi baza ishlatiladi: DATABASE_URL internetdagi bazani ko'rsatsa yoki baza yoqilmagan bo'lsa, o'tkazib yuboriladi.
 */
if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
vi.stubEnv("ADMIN_SECRET", "test-secret-".padEnd(48, "x"));

async function localDatabase() {
  try {
    if (!["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL!).hostname)) return null;
    const { prisma } = await import("@/lib/prisma");
    await prisma.loginAttempt.count();
    return prisma;
  } catch {
    return null;
  }
}
const db = await localDatabase();

describe.skipIf(!db)("login urinishlari cheklovi (PRD 2.1)", async () => {
  const { MAX_FAILURES, resetAttempts, takeAttempt } = await import("@/lib/admin/login-guard");
  const used: string[] = [];
  const newIp = () => {
    const ip = `test-${randomUUID()}`;
    used.push(ip);
    return ip;
  };
  /** Vaqtni kutmaslik uchun shu IP yozuvini orqaga suramiz */
  const rewind = async (ip: string, seconds: number) => {
    const { createHmac } = await import("node:crypto");
    const key = createHmac("sha256", process.env.ADMIN_SECRET!).update(`admin-login:${ip}`).digest("hex");
    const changed = await db!.$executeRaw`UPDATE "LoginAttempt" SET "updatedAt" = "updatedAt" - make_interval(secs => ${seconds}::int), "lockedUntil" = "lockedUntil" - make_interval(secs => ${seconds}::int) WHERE "key" = ${key}`;
    expect(changed).toBe(1);
  };
  const fail = async (ip: string, times: number) => {
    for (let i = 0; i < times; i++) await takeAttempt(ip);
  };
  afterEach(async () => {
    for (const ip of used.splice(0)) await resetAttempts(ip);
  });

  it("5 ta xatodan keyin 1 daqiqa bloklaydi, so'ng yana ruxsat beradi", async () => {
    const ip = newIp();
    for (let i = 1; i < MAX_FAILURES; i++) expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 0 });
    expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 60 });

    const blocked = await takeAttempt(ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(55);
    await rewind(ip, 30);
    expect((await takeAttempt(ip)).retryAfter).toBeLessThanOrEqual(30);

    // Blokdan keyin hisob qaytadan boshlanadi: bitta xato darhol bloklamaydi
    await rewind(ip, 31);
    for (let i = 1; i < MAX_FAILURES; i++) expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 0 });
    expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 60 });
  });

  it("bir vaqtda 40 ta so'rov kelsa ham faqat 5 tasi o'tadi", async () => {
    const ip = newIp();
    const results = await Promise.all(Array.from({ length: 40 }, () => takeAttempt(ip)));
    expect(results.filter((r) => r.allowed)).toHaveLength(MAX_FAILURES);
  });

  it("muvaffaqiyatli kirish hisobni tozalaydi", async () => {
    const ip = newIp();
    await fail(ip, MAX_FAILURES - 1);
    await resetAttempts(ip);
    expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 0 });
  });

  it("eski xatolar unutiladi: kecha adashgan xodim bugun darhol bloklanmaydi", async () => {
    const ip = newIp();
    await fail(ip, MAX_FAILURES - 1);
    await rewind(ip, 16 * 60);
    expect(await takeAttempt(ip)).toEqual({ allowed: true, retryAfter: 0 });
  });

  it("har bir IP alohida hisoblanadi", async () => {
    const [a, b] = [newIp(), newIp()];
    await fail(a, MAX_FAILURES);
    expect((await takeAttempt(a)).allowed).toBe(false);
    expect((await takeAttempt(b)).allowed).toBe(true);
  });
});
