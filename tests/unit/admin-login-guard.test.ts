import { describe, expect, it } from "vitest";
import { LOCK_MS, lockedFor, MAX_FAILURES, registerFailure, resetFailures } from "@/lib/admin/login-guard";

describe("login urinishlari cheklovi (PRD 2.1)", () => {
  it("5 ta xatodan keyin 1 daqiqa bloklaydi, so'ng yana ruxsat beradi", () => {
    const key = "ip-a";
    const t0 = 1_000_000;
    for (let i = 1; i < MAX_FAILURES; i++) {
      registerFailure(key, t0);
      expect(lockedFor(key, t0)).toBe(0);
    }
    registerFailure(key, t0);
    expect(lockedFor(key, t0)).toBe(60);
    expect(lockedFor(key, t0 + 30_000)).toBe(30);
    expect(lockedFor(key, t0 + LOCK_MS)).toBe(0);

    // Blokdan keyin hisob qaytadan boshlanadi: bitta xato darhol bloklamaydi
    registerFailure(key, t0 + LOCK_MS + 1);
    expect(lockedFor(key, t0 + LOCK_MS + 1)).toBe(0);
  });

  it("muvaffaqiyatli kirish hisoblagichni tozalaydi", () => {
    const key = "ip-b";
    for (let i = 0; i < MAX_FAILURES - 1; i++) registerFailure(key, 0);
    resetFailures(key);
    registerFailure(key, 0);
    expect(lockedFor(key, 0)).toBe(0);
  });

  it("har bir IP alohida hisoblanadi", () => {
    for (let i = 0; i < MAX_FAILURES; i++) registerFailure("ip-c", 0);
    expect(lockedFor("ip-c", 0)).toBeGreaterThan(0);
    expect(lockedFor("ip-d", 0)).toBe(0);
  });
});
