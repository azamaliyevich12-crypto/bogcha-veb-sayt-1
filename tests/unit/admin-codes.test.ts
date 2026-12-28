import { afterEach, describe, expect, it, vi } from "vitest";
import { adminSecret, generateAccessCode, hashAccessCode, isValidAccessCodeFormat } from "@/lib/admin/codes";

describe("kirish kodlari", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("PRD 2.1 formati: kamida 6 belgi, faqat lotin harflari va raqamlar", () => {
    expect(isValidAccessCodeFormat("Abc123")).toBe(true);
    expect(isValidAccessCodeFormat("abcdefghijk2026")).toBe(true);
    expect(isValidAccessCodeFormat("ab12")).toBe(true);
    expect(isValidAccessCodeFormat("abc")).toBe(false);
    expect(isValidAccessCodeFormat("abc 1234")).toBe(false);
    expect(isValidAccessCodeFormat("kod-2026")).toBe(false);
    expect(isValidAccessCodeFormat("ózbek123")).toBe(false);
  });

  it("xesh barqaror, kodning o'zi saqlanmaydi va maxfiy kalitga bog'liq", () => {
    const secret = "x".repeat(32);
    const h = hashAccessCode("Menejer2026", secret);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain("Menejer2026");
    expect(hashAccessCode("Menejer2026", secret)).toBe(h);
    expect(hashAccessCode("menejer2026", secret)).not.toBe(h);
    expect(hashAccessCode("Menejer2026", "y".repeat(32))).not.toBe(h);
  });

  it("yaratilgan kod formatga mos va o'xshash belgilarsiz", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateAccessCode();
      expect(code).toHaveLength(10);
      expect(isValidAccessCodeFormat(code)).toBe(true);
      expect(code).not.toMatch(/[0O1lI]/);
    }
  });

  it("ADMIN_SECRET qisqa yoki yo'q bo'lsa — xato", () => {
    vi.stubEnv("ADMIN_SECRET", "short");
    expect(() => adminSecret()).toThrow(/32/);
    vi.stubEnv("ADMIN_SECRET", "s".repeat(40));
    expect(adminSecret()).toHaveLength(40);
  });
});
