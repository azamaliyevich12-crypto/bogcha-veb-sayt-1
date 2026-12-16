import { describe, expect, it } from "vitest";
import { formatFee, pick, pickList, toLang, toLocale } from "@/lib/locale";

describe("locale helpers", () => {
  it("narxni har bir tilda to'g'ri formatlaydi", () => {
    expect(formatFee(3_900_000, "uz")).toBe("3 900 000 so‘m");
    expect(formatFee(3_900_000, "ru")).toBe("3 900 000 сум");
    expect(formatFee(3_900_000, "en")).toBe("3,900,000 UZS");
  });

  it("tilga mos maydonni tanlaydi", () => {
    const row = { nameUz: "Kichik guruh", nameRu: "Младшая группа", nameEn: "Junior Group", featuresRu: ["Шахматы"] };
    expect(pick(row, "name", "uz")).toBe("Kichik guruh");
    expect(pick(row, "name", "ru")).toBe("Младшая группа");
    expect(pick(row, "name", "en")).toBe("Junior Group");
    expect(pickList(row, "features", "ru")).toEqual(["Шахматы"]);
    expect(pickList(row, "features", "en")).toEqual([]);
  });

  it("locale va Lang o'rtasida o'tkazadi", () => {
    expect(toLang("uz")).toBe("UZ");
    expect(toLocale("RU")).toBe("ru");
  });
});
