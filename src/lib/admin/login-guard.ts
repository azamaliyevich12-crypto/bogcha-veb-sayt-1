import "server-only";

/** PRD 2.1: 5 marta noto'g'ri kod kiritilsa — 1 daqiqa kutish (IP bo'yicha) */
export const MAX_FAILURES = 5;
export const LOCK_MS = 60_000;

const failures = new Map<string, { count: number; lockedUntil: number }>();

/** Bloklangan bo'lsa, necha soniya kutish kerakligini qaytaradi */
export function lockedFor(key: string, now = Date.now()): number {
  const entry = failures.get(key);
  if (!entry || entry.lockedUntil <= now) return 0;
  return Math.ceil((entry.lockedUntil - now) / 1000);
}

export function registerFailure(key: string, now = Date.now()) {
  const entry = failures.get(key);
  const count = (entry && entry.lockedUntil <= now && entry.count >= MAX_FAILURES ? 0 : (entry?.count ?? 0)) + 1;
  failures.set(key, { count, lockedUntil: count >= MAX_FAILURES ? now + LOCK_MS : 0 });
}

export function resetFailures(key: string) {
  failures.delete(key);
}
