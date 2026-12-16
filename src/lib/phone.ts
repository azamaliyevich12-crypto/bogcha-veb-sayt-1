/**
 * Faqat raqamlar, har doim 998 bilan boshlanadi (maksimal 12 ta raqam).
 * "901234567", "+998 90 123 45 67" va "998901234567" — hammasi "998901234567" bo'ladi.
 */
export function phoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("998")) return digits.slice(0, 12);
  // Foydalanuvchi "+998" ning bir qismini o'chirgan bo'lsa ("+99", "+9") — prefiksni tiklaymiz
  if ("998".startsWith(digits)) return "998";
  return ("998" + digits).slice(0, 12);
}

/** "998901234567" → "+998 90 123 45 67" (yozish jarayonida qisman ham ishlaydi) */
export function formatPhone(value: string): string {
  const d = phoneDigits(value);
  const parts = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  return "+" + parts.join(" ");
}

/** To'liq O'zbekiston raqami: 998 + 9 ta raqam ("90 123 45 67" ham qabul qilinadi). */
export function isValidUzPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^998\d{9}$/.test(digits) || /^\d{9}$/.test(digits);
}
