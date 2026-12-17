/**
 * Xodimlar reytingi (boshliq PRD 3.2). Ball oddiy va tushunarli bo'lishi uchun ochiq formula:
 *   qo'ng'iroq × 2 + ekskursiya × 5 + qabul × 10 − qolib ketgan × 5 + tezlik bonusi
 */
export const SCORE_WEIGHTS = { called: 2, tours: 5, enrolled: 10, overdue: -5 } as const;

/** Yangi arizaga o'rtacha javob tezligi uchun bonus (daqiqada) */
export function speedBonus(avgMinutes: number | null): number {
  if (avgMinutes == null) return 0;
  if (avgMinutes <= 15) return 10;
  if (avgMinutes <= 60) return 5;
  if (avgMinutes <= 120) return 2;
  return 0;
}

export type StaffNumbers = {
  called: number;
  tours: number;
  enrolled: number;
  overdue: number;
  avgMinutes: number | null;
};

export function staffScore(s: StaffNumbers): number {
  return (
    s.called * SCORE_WEIGHTS.called +
    s.tours * SCORE_WEIGHTS.tours +
    s.enrolled * SCORE_WEIGHTS.enrolled +
    s.overdue * SCORE_WEIGHTS.overdue +
    speedBonus(s.avgMinutes)
  );
}

/** Konversiya: davrda olgan arizalaridan nechtasi bog'chaga qabul qilindi (%) */
export function conversionPercent(converted: number, taken: number): number | null {
  return taken > 0 ? Math.round((converted / taken) * 100) : null;
}

/** Ball bo'yicha kamayish tartibida; teng bo'lsa — ko'proq qabul, keyin tezroq javob, keyin ism */
export function rankStaff<T extends StaffNumbers & { label: string; score: number }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      b.score - a.score ||
      b.enrolled - a.enrolled ||
      (a.avgMinutes ?? Infinity) - (b.avgMinutes ?? Infinity) ||
      a.label.localeCompare(b.label),
  );
}
