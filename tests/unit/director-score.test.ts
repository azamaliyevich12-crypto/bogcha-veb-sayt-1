import { describe, expect, it } from "vitest";
import { conversionPercent, rankStaff, speedBonus, staffScore } from "@/lib/director/score";

const row = (label: string, o: Partial<{ called: number; tours: number; enrolled: number; overdue: number; avgMinutes: number | null }>) => {
  const s = { called: 0, tours: 0, enrolled: 0, overdue: 0, avgMinutes: null, ...o };
  return { label, ...s, score: staffScore(s) };
};

describe("xodimlar reytingi", () => {
  it("ball formulasi va tezlik bonusi", () => {
    expect(speedBonus(null)).toBe(0);
    expect(speedBonus(10)).toBe(10);
    expect(speedBonus(45)).toBe(5);
    expect(speedBonus(100)).toBe(2);
    expect(speedBonus(300)).toBe(0);
    // 10×2 + 3×5 + 2×10 − 1×5 + 5
    expect(staffScore({ called: 10, tours: 3, enrolled: 2, overdue: 1, avgMinutes: 30 })).toBe(55);
  });

  it("konversiya: olgan arizalaridan qabul qilinganlar foizi", () => {
    expect(conversionPercent(4, 10)).toBe(40);
    expect(conversionPercent(0, 0)).toBeNull();
  });

  it("tartib: ball, keyin qabul, keyin tezroq javob", () => {
    const ranked = rankStaff([
      row("Sekin", { called: 5, avgMinutes: 300 }),
      row("Tez", { called: 5, avgMinutes: 200 }),
      row("Qabulchi", { enrolled: 1 }),
      row("Yetakchi", { called: 10, enrolled: 3 }),
    ]);
    expect(ranked.map((r) => r.label)).toEqual(["Yetakchi", "Qabulchi", "Tez", "Sekin"]);
  });
});
