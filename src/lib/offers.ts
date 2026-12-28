/** Chegirmalar. Tartibi `pricing.discounts` matnlari bilan bir xil bo'lishi kerak. */
export const OFFERS = ["prepay12", "sibling", "prepay6"] as const;
export type Offer = (typeof OFFERS)[number];

/**
 * Tejaladigan summa: 12 oy oldindan — bir oylik to'lov, 6 oy oldindan — 6 oylik to'lovning 5%,
 * ikkinchi farzand — har oy 10%.
 */
export function offerSaving(offer: Offer, monthlyFee: number) {
  if (offer === "prepay12") return monthlyFee;
  if (offer === "prepay6") return Math.round((monthlyFee * 6 * 5) / 100);
  return Math.round(monthlyFee / 10);
}
