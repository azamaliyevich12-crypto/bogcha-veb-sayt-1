import { describe, expect, it } from "vitest";
import { formatAdminDateTime, formatAdminNumber, formatAdminRelative } from "@/lib/admin/format";

const now = new Date("2026-12-16T10:05:00Z"); // Toshkentda 15:05

describe("admin panel formatlari", () => {
  it("o'zbekcha sana Toshkent vaqtida va yangi alifboda", () => {
    expect(formatAdminDateTime(new Date("2026-12-16T10:05:00Z"), "uz", now)).toBe("16-dekabr, 15:05");
    // UTC'da hali 31-dekabr, Toshkentda esa yangi yil boshlangan
    expect(formatAdminDateTime(new Date("2026-12-31T19:30:00Z"), "uz", now)).toBe("2027-yil 1-yanvar, 00:30");
    expect(formatAdminDateTime(new Date("2025-03-08T04:00:00Z"), "uz", now)).toBe("2025-yil 8-mart, 09:00");
  });

  it("nisbiy vaqt: o'zbekcha o'zimizniki, boshqa tillar Intl", () => {
    expect(formatAdminRelative(new Date(now.getTime() - 20_000), "uz", now)).toBe("hozirgina");
    expect(formatAdminRelative(new Date(now.getTime() - 5 * 60_000), "uz", now)).toBe("5 daqiqa oldin");
    expect(formatAdminRelative(new Date(now.getTime() - 3 * 3_600_000), "uz", now)).toBe("3 soat oldin");
    expect(formatAdminRelative(new Date(now.getTime() - 2 * 86_400_000), "uz", now)).toBe("2 kun oldin");
    expect(formatAdminRelative(new Date(now.getTime() - 5 * 60_000), "ru", now)).toBe("5 минут назад");
    expect(formatAdminRelative(new Date(now.getTime() - 5 * 60_000), "en", now)).toBe("5 minutes ago");
    // Bir haftadan eski — aniq sana
    expect(formatAdminRelative(new Date("2026-12-01T10:05:00Z"), "uz", now)).toBe("1-dekabr, 15:05");
  });

  it("sonlar bo'sh joy bilan guruhlanadi", () => {
    expect(formatAdminNumber(3_900_000, "uz")).toBe("3 900 000");
    expect(formatAdminNumber(3.86, "uz", 1)).toBe("3,9");
    expect(formatAdminNumber(3_900_000, "en")).toBe("3,900,000");
  });
});
