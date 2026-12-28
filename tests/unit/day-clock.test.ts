import { describe, expect, it } from "vitest";
import { currentActivity, startMinute, tashkentClock } from "@/lib/day-clock";

const times = ["08:00", "08:30", "09:30", "12:00", "18:00"];

describe("bosh ekrandagi \"Hozir boǵçada\"", () => {
  it("Toshkent vaqtini hisoblaydi (UTC+5), kun chegarasida ham", () => {
    expect(tashkentClock(new Date("2026-12-28T04:35:00Z"))).toBe("1:575"); // Dushanba 09:35
    expect(tashkentClock(new Date("2026-12-27T20:00:00Z"))).toBe("1:60"); // UTC yakshanba, Toshkentda dushanba
  });

  it("joriy mashg'ulotni topadi", () => {
    expect(currentActivity(times, "1:480")).toBe(0);
    expect(currentActivity(times, "3:575")).toBe(2);
    expect(currentActivity(times, "5:1079")).toBe(3);
  });

  it("ochilishdan oldin, uyga qaytishdan keyin va dam olish kuni — null", () => {
    expect(currentActivity(times, "1:479")).toBeNull();
    expect(currentActivity(times, "1:1080")).toBeNull();
    expect(currentActivity(times, "6:600")).toBeNull();
    expect(currentActivity(times, null)).toBeNull();
    expect(currentActivity([], "1:600")).toBeNull();
  });

  it("vaqt oralig'i va noto'g'ri yozuvni ham ko'taradi", () => {
    expect(startMinute("9:30 – 10:30")).toBe(570);
    expect(startMinute("ertalab")).toBeNull();
    expect(currentActivity(["08:00", "ertalab", "10:00", "18:00"], "1:610")).toBe(2);
  });
});
