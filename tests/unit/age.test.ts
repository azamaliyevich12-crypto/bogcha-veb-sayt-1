import { describe, expect, it } from "vitest";
import { ageInMonths, parseAgeYears, suggestGroup } from "@/lib/age";

const groups = [
  { id: "early", minAgeMonths: 18, maxAgeMonths: 35 },
  { id: "junior", minAgeMonths: 36, maxAgeMonths: 47 },
  { id: "middle", minAgeMonths: 48, maxAgeMonths: 59 },
  { id: "prep", minAgeMonths: 60, maxAgeMonths: 84 },
];

describe("ageInMonths", () => {
  const now = new Date(2026, 11, 16); // 16-dekabr 2026

  it("to'liq oylarni hisoblaydi", () => {
    expect(ageInMonths(new Date(2022, 2, 10), now)).toBe(57);
    expect(ageInMonths(new Date(2024, 11, 16), now)).toBe(24);
  });

  it("tug'ilgan kun hali kelmagan bo'lsa, oyni kamaytiradi", () => {
    expect(ageInMonths(new Date(2024, 11, 17), now)).toBe(23);
  });
});

describe("suggestGroup", () => {
  it("yoshga mos guruhni tanlaydi (chegaralar bilan)", () => {
    expect(suggestGroup(groups, 18)?.id).toBe("early");
    expect(suggestGroup(groups, 35)?.id).toBe("early");
    expect(suggestGroup(groups, 36)?.id).toBe("junior");
    expect(suggestGroup(groups, 57)?.id).toBe("middle");
    expect(suggestGroup(groups, 84)?.id).toBe("prep");
  });

  it("mos guruh bo'lmasa undefined qaytaradi", () => {
    expect(suggestGroup(groups, 12)).toBeUndefined();
    expect(suggestGroup(groups, 90)).toBeUndefined();
  });
});

describe("parseAgeYears (AI chatdagi yosh matni)", () => {
  it("turli tillardagi yozuvlarni yilga aylantiradi", () => {
    expect(parseAgeYears("4")).toBe(4);
    expect(parseAgeYears("4 yoş")).toBe(4);
    expect(parseAgeYears("1,5")).toBe(1.5);
    expect(parseAgeYears("3 года")).toBe(3);
    expect(parseAgeYears("2.5 years")).toBe(2.5);
    expect(parseAgeYears("1 yil 6 oy")).toBe(1.5);
    expect(parseAgeYears("18 oy")).toBe(1.5);
    expect(parseAgeYears("18 месяцев")).toBe(1.5);
    expect(parseAgeYears("30 months")).toBe(2.5);
  });

  it("tushunilmagan yoki real bo'lmagan yosh — null", () => {
    expect(parseAgeYears("kichkina")).toBeNull();
    expect(parseAgeYears("0")).toBeNull();
    expect(parseAgeYears("25 years")).toBeNull();
  });
});

describe("parseAgeYears: yarim yosh", () => {
  it('"3 yarim", "2 с половиной", "4 and a half" → .5', () => {
    expect(parseAgeYears("3 yarim yoşda")).toBe(3.5);
    expect(parseAgeYears("3 yarim")).toBe(3.5);
    expect(parseAgeYears("2 с половиной года")).toBe(2.5);
    expect(parseAgeYears("4 and a half years")).toBe(4.5);
  });
});
