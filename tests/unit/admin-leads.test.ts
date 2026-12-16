import { describe, expect, it, vi } from "vitest";

const queryRaw = vi.fn();
vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: (...args: unknown[]) => queryRaw(...args) } }));
vi.mock("next/cache", () => ({ io: async () => {} }));

const { leadWhere, parseLeadFilters, startOfTodayTashkent, toCsv } = await import("@/lib/admin/leads");
const { uzifyFields } = await import("@/lib/admin/content");

describe("arizalar filtri", () => {
  it("noto'g'ri qiymatlar xavfsiz standartga tushadi", () => {
    const f = parseLeadFilters(new URLSearchParams("status=HACK&lang=de&page=-3&q=%20Aziza%20"));
    expect(f).toMatchObject({ status: "ALL", lang: "ALL", source: "ALL", page: 1, q: "Aziza", due: false });
    expect(parseLeadFilters({ status: "NO_ANSWER", due: "1", page: "2" })).toMatchObject({ status: "NO_ANSWER", due: true, page: 2 });
  });

  it("qidiruv yangi va eski yozuvni, telefon raqamlarini ham qamraydi", async () => {
    const where = await leadWhere(parseLeadFilters(new URLSearchParams("q=Çilonzor")));
    const text = JSON.stringify(where);
    expect(text).toContain("Çilonzor");
    expect(text).toContain("Chilonzor");
    // Raqamsiz qidiruvda telefon bo'yicha so'rov yuborilmaydi
    expect(queryRaw).not.toHaveBeenCalled();

    queryRaw.mockResolvedValueOnce([{ id: "lead-7" }]);
    const byPhone = JSON.stringify(await leadWhere(parseLeadFilters(new URLSearchParams("q=90 123"))));
    expect(byPhone).toContain("lead-7");
  });

  it("qayta qo'ng'iroq filtri faqat ochiq arizalarni oladi", async () => {
    const now = new Date("2026-12-16T10:00:00Z");
    const where = await leadWhere(parseLeadFilters(new URLSearchParams("due=1")), now);
    expect(where).toEqual({ AND: [{ nextCallAt: { lte: now }, status: { in: ["NEW", "CALLED", "NO_ANSWER", "SCHEDULED"] } }] });
  });

  it("bugun Toshkent vaqti bo'yicha boshlanadi", () => {
    // Toshkentda 17-dekabr 01:00 (UTC 16-dekabr 20:00) → kun boshi UTC 16-dekabr 19:00
    expect(startOfTodayTashkent(new Date("2026-12-16T20:00:00Z")).toISOString()).toBe("2026-12-16T19:00:00.000Z");
  });
});

describe("CSV eksport", () => {
  it("Excel uchun BOM, ';' ajratuvchi va to'g'ri qochirish", () => {
    const csv = toCsv(["A", "B"], [["Aziza; Karimova", 'u "SK"'], ["=HYPERLINK(1)", "+998 90 123 45 67"]]);
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("A;B");
    expect(lines[1]).toBe('"Aziza; Karimova";"u ""SK"""');
    // Formula sifatida ishga tushmaydi, telefon raqami esa o'zgarmaydi
    expect(lines[2]).toBe("'=HYPERLINK(1);+998 90 123 45 67");
  });
});

describe("o'zbekcha maydonlar", () => {
  it("faqat …Uz maydonlari yangi alifboga o'tadi", () => {
    expect(
      uzifyFields({ nameUz: "O‘rta guruh", nameRu: "Средняя", featuresUz: ["Shaxmat", "Rasm chizish"], ageRange: "sh", capacity: 12 }),
    ).toEqual({ nameUz: "Órta guruh", nameRu: "Средняя", featuresUz: ["Şaxmat", "Rasm çiziş"], ageRange: "sh", capacity: 12 });
  });
});
