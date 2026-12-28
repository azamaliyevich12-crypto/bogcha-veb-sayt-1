import { createHmac, randomInt } from "node:crypto";

/** Kirishda kamida 4 ta belgi: boshliq so'roviga ko'ra terminalda qisqa kod ham yaratish mumkin */
export const ACCESS_CODE_REGEX = /^[a-zA-Z0-9]{4,}$/;
/** PRD 2.1: boshliq panelidan xodimlarga beriladigan yangi kodlar — kamida 6 ta lotin harfi yoki raqam */
export const NEW_ACCESS_CODE_REGEX = /^[a-zA-Z0-9]{6,}$/;

export const isValidAccessCodeFormat = (code: string) => ACCESS_CODE_REGEX.test(code);

export function adminSecret(): string {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SECRET kamida 32 belgidan iborat bo'lishi kerak (.env faylida)");
  }
  return secret;
}

/**
 * Kodning o'zi bazada saqlanmaydi — faqat HMAC-SHA256 xeshi.
 * Maxfiy kalit (ADMIN_SECRET) bo'lmasa, baza o'g'irlansa ham kodlarni tanlab topib bo'lmaydi.
 */
export function hashAccessCode(code: string, secret = adminSecret()): string {
  return createHmac("sha256", secret).update(code).digest("hex");
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; // o'xshash belgilar (0/O, 1/l/I) yo'q

/** Tasodifiy kod: standart 10 belgi */
export function generateAccessCode(length = 10): string {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}
