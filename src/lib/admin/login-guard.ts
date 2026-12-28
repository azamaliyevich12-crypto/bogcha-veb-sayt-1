import "server-only";
import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { adminSecret } from "./codes";

/** PRD 2.1: 5 marta noto'g'ri kod kiritilsa — 1 daqiqa kutish (IP bo'yicha) */
export const MAX_FAILURES = 5;
export const LOCK_SECONDS = 60;
/** Shuncha vaqt xato qilinmasa, hisob noldan boshlanadi */
const FORGET_SECONDS = 15 * 60;

/** Bazada IP manzilning o'zi saqlanmaydi */
const keyOf = (ip: string) => createHmac("sha256", adminSecret()).update(`admin-login:${ip}`).digest("hex");

/** retryAfter > 0 — kutish kerak (soniya). allowed bilan birga kelsa: bu oxirgi urinish, kod xato bo'lsa blok kuchga kiradi */
export type Attempt = { allowed: boolean; retryAfter: number };

/**
 * Kod tekshirilishidan OLDIN urinishni hisobga oladi (to'g'ri kod bo'lsa, resetAttempts o'chiradi).
 * Hisob bazada va bitta atomar so'rovda: bir nechta server nusxasi yoki bir vaqtdagi yuzlab so'rov
 * ham 5 tadan ortiq kodni tekshira olmaydi.
 */
export async function takeAttempt(ip: string): Promise<Attempt> {
  const key = keyOf(ip);
  const [taken] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "LoginAttempt" AS a ("key", "count", "updatedAt") VALUES (${key}, 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN a."lockedUntil" IS NOT NULL OR a."updatedAt" < now() - make_interval(secs => ${FORGET_SECONDS}::int) THEN 1 ELSE a."count" + 1 END,
      "lockedUntil" = CASE WHEN a."lockedUntil" IS NULL AND a."updatedAt" >= now() - make_interval(secs => ${FORGET_SECONDS}::int) AND a."count" + 1 >= ${MAX_FAILURES}::int
        THEN now() + make_interval(secs => ${LOCK_SECONDS}::int) END,
      "updatedAt" = now()
    WHERE a."lockedUntil" IS NULL OR a."lockedUntil" <= now()
    RETURNING "count"`;
  if (taken) return { allowed: true, retryAfter: taken.count >= MAX_FAILURES ? LOCK_SECONDS : 0 };

  const [locked] = await prisma.$queryRaw<{ wait: number }[]>`
    SELECT ceil(extract(epoch FROM "lockedUntil" - now()))::int AS wait FROM "LoginAttempt" WHERE "key" = ${key}`;
  return { allowed: false, retryAfter: Math.max(1, locked?.wait ?? 1) };
}

/** To'g'ri kod kiritildi: hisob o'chadi, yo'l-yo'lakay 1 kundan eski yozuvlar ham tozalanadi */
export async function resetAttempts(ip: string) {
  await prisma.loginAttempt.deleteMany({
    where: { OR: [{ key: keyOf(ip) }, { updatedAt: { lt: new Date(Date.now() - 24 * 3_600_000) } }] },
  });
}
