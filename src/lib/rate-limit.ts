import "server-only";

const hits = new Map<string, number[]>();

/**
 * Oddiy xotiradagi cheklov (bitta server uchun yetarli).
 * Bir nechta server bo'lsa, Redis/Upstash kabi umumiy omborga o'tkazing.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}
