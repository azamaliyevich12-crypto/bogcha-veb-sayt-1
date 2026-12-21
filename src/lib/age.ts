export function ageInMonths(birthDate: Date, now = new Date()): number {
  let months = (now.getFullYear() - birthDate.getFullYear()) * 12 + (now.getMonth() - birthDate.getMonth());
  if (now.getDate() < birthDate.getDate()) months -= 1;
  return months;
}

type GroupRange = { id: string; minAgeMonths: number; maxAgeMonths: number };

/** Bola yoshiga mos guruhni topadi (oyda). */
export function suggestGroup<T extends GroupRange>(groups: T[], months: number): T | undefined {
  return groups.find((g) => months >= g.minAgeMonths && months <= g.maxAgeMonths);
}

/**
 * AI chatdagi yoshni (matn) yilga aylantiradi: "4", "4 yoş", "1,5", "3 года",
 * "2 years", "1 yil 6 oy", "18 oy" / "18 месяцев" / "18 months". Tushunilmasa — null.
 */
export function parseAgeYears(text: string): number | null {
  // "3 yarim", "3 с половиной", "3 and a half" → 3.5
  const s = text
    .toLowerCase()
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d+)\s*(yarim|с половиной|and a half|½)/g, (_, n: string) => `${Number(n) + 0.5}`);
  const nums = [...s.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  if (!nums.length) return null;
  const monthWord = /(oy|мес|month)/;
  const yearWord = /(yil|yoş|yosh|год|лет|year|yr)/;
  let years: number;
  if (nums.length >= 2 && yearWord.test(s) && monthWord.test(s)) years = nums[0] + nums[1] / 12;
  else if (monthWord.test(s) && !yearWord.test(s)) years = nums[0] / 12;
  else years = nums[0];
  years = Math.round(years * 10) / 10;
  return years > 0 && years <= 8 ? years : null;
}
