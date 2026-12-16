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
