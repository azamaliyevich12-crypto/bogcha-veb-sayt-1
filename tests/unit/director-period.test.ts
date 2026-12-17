import { describe, expect, it } from "vitest";
import {
  bucketsFor,
  growthPercent,
  monthPeriod,
  parseDateInput,
  resolvePeriod,
  shiftMonths,
  tkDayKey,
} from "@/lib/director/period";

// 2026-12-17 15:00 Toshkent = 10:00 UTC (payshanba)
const now = new Date("2026-12-17T10:00:00Z");
const tk = (d: Date) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 16);

describe("boshliq davr filtri (Toshkent vaqti)", () => {
  it("shu oy: 1-dekabr 00:00 dan hozirgacha, taqqoslash o'tgan oyning shu kunigacha", () => {
    const p = resolvePeriod({ period: "month" }, now);
    expect(tk(p.from)).toBe("2026-12-01T00:00");
    expect(p.to).toEqual(now);
    expect(tk(p.prev.from)).toBe("2026-11-01T00:00");
    expect(tk(p.prev.to)).toBe("2026-11-17T15:00");
  });

  it("bugun va shu hafta (dushanbadan)", () => {
    expect(tk(resolvePeriod({ period: "today" }, now).from)).toBe("2026-12-17T00:00");
    const week = resolvePeriod({ period: "week" }, now);
    expect(tk(week.from)).toBe("2026-12-14T00:00");
    expect(tk(week.prev.from)).toBe("2026-12-07T00:00");
  });

  it("o'tgan oy, 3 oy va yil", () => {
    const last = resolvePeriod({ period: "lastMonth" }, now);
    expect([tk(last.from), tk(last.to)]).toEqual(["2026-11-01T00:00", "2026-12-01T00:00"]);
    expect(tk(resolvePeriod({ period: "3months" }, now).from)).toBe("2026-10-01T00:00");
    const year = resolvePeriod({ period: "year" }, now);
    expect([tk(year.from), tk(year.prev.from)]).toEqual(["2026-01-01T00:00", "2025-01-01T00:00"]);
  });

  it("maxsus oraliq oxirgi kunni ham o'z ichiga oladi; noto'g'ri qiymatda — shu oy", () => {
    const p = resolvePeriod({ period: "custom", from: "2026-11-10", to: "2026-11-20" }, now);
    expect(p.key).toBe("custom");
    expect([tk(p.from), tk(p.to)]).toEqual(["2026-11-10T00:00", "2026-11-21T00:00"]);
    expect([p.fromInput, p.toInput]).toEqual(["2026-11-10", "2026-11-20"]);
    expect(resolvePeriod({ period: "custom", from: "2026-11-20", to: "2026-11-10" }, now).key).toBe("month");
    expect(resolvePeriod({ period: "custom", from: "2026-02-30", to: "2026-03-01" }, now).key).toBe("month");
    expect(resolvePeriod({ period: "hack" }, now).key).toBe("month");
  });

  it("sanalar va oylar", () => {
    expect(parseDateInput("2026-02-29")).toBeNull();
    expect(tkDayKey(shiftMonths(new Date("2026-03-30T19:00:00Z"), -1))).toBe("2026-02-28"); // 31-mart Toshkent
    expect(growthPercent(12, 10)).toBe(20);
    expect(growthPercent(5, 0)).toBeNull();
    expect(growthPercent(0, 0)).toBe(0);
  });

  it("oylik hisobot: o'tgan oy to'liq, joriy oy bugungacha, 24 oydan eskisi — joriy oy", () => {
    const nov = monthPeriod("2026-11", now);
    expect([nov.month, tk(nov.from), tk(nov.to), tk(nov.prev.from)]).toEqual(["2026-11", "2026-11-01T00:00", "2026-12-01T00:00", "2026-10-01T00:00"]);
    const dec = monthPeriod(undefined, now);
    expect(dec.month).toBe("2026-12");
    expect(dec.to).toEqual(now);
    expect(monthPeriod("2020-01", now).month).toBe("2026-12");
    expect(monthPeriod("2027-01", now).month).toBe("2026-12");
  });

  it("grafik bo'laklari: 92 kungacha — kunlar, uzunroq — oylar", () => {
    const days = bucketsFor(resolvePeriod({ period: "month" }, now), now);
    expect(days.unit).toBe("day");
    expect(days.keys[0]).toBe("2026-12-01");
    expect(days.keys.at(-1)).toBe("2026-12-17");
    const months = bucketsFor(resolvePeriod({ period: "year" }, now), now);
    expect(months.unit).toBe("month");
    expect(months.keys).toHaveLength(12);
  });
});
