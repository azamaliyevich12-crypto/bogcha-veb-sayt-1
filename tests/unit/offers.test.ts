import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import uz from "@/messages/uz.json";
import { OFFERS, offerSaving } from "@/lib/offers";

describe("chegirma kalkulyatori", () => {
  it("foydani to'g'ri hisoblaydi", () => {
    expect(offerSaving("prepay12", 4_200_000)).toBe(4_200_000);
    expect(offerSaving("sibling", 4_200_000)).toBe(420_000);
    expect(offerSaving("prepay6", 4_200_000)).toBe(1_260_000);
  });

  it("matnlar tartibi hisob tartibiga mos (12 oy, ikkinchi farzand, 6 oy)", () => {
    for (const { pricing } of [uz, ru, en]) {
      expect(pricing.discounts).toHaveLength(OFFERS.length);
      expect(pricing.discounts[OFFERS.indexOf("prepay12")].text).toContain("12");
      expect(pricing.discounts[OFFERS.indexOf("sibling")].value).toBe("10%");
      expect(pricing.discounts[OFFERS.indexOf("prepay6")].text).toContain("6");
    }
  });
});
