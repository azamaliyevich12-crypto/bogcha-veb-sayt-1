/** Faqat raqamlar, har doim 998 bilan boshlanadi (maksimal 12 ta raqam). */
export function phoneDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (!digits.startsWith("998")) digits = "998" + digits.replace(/^9?9?8?/, "");
  return digits.slice(0, 12);
}

/** "998901234567" → "+998 90 123 45 67" (yozish jarayonida qisman ham ishlaydi) */
export function formatPhone(value: string): string {
  const d = phoneDigits(value);
  const parts = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  return "+" + parts.join(" ");
}

export function isValidUzPhone(value: string): boolean {
  return /^998\d{9}$/.test(value.replace(/\D/g, ""));
}
