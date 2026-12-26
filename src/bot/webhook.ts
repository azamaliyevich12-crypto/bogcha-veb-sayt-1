import { createHash, timingSafeEqual } from "node:crypto";
import { BotError } from "grammy";
import type { Update } from "grammy/types";
import { createBot } from "./create-bot";
import { claimUpdate } from "./users";

export const WEBHOOK_PATH = "/api/telegram/webhook";
export const SECRET_HEADER = "X-Telegram-Bot-Api-Secret-Token";
/** Bot ishlatadigan xabar turlari — boshqalarini Telegram yubormaydi */
export const ALLOWED_UPDATES = ["message", "callback_query"] as const;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/**
 * So'rov haqiqatan Telegramdan kelganini bildiruvchi maxfiy so'z. Tokendan hisoblanadi:
 * alohida sozlama kerak emas, token yangilansa, eskisi o'z-o'zidan bekor bo'ladi.
 */
export const webhookSecret = (token: string) => sha256(`smartkids-webhook:${token}`).toString("hex");

export function isFromTelegram(request: Request, token: string): boolean {
  const sent = request.headers.get(SECRET_HEADER);
  return sent !== null && timingSafeEqual(sha256(sent), sha256(webhookSecret(token)));
}

/** Sayt manzilidan webhook manzili; Telegram faqat https qabul qiladi */
export function webhookUrl(site: string): string {
  const url = new URL(site.includes("://") ? site : `https://${site}`);
  if (url.protocol !== "https:" || url.hostname === "localhost") {
    throw new Error("Saytning internetdagi https manzili kerak, masalan: https://smartkids.vercel.app");
  }
  return `${url.origin}${WEBHOOK_PATH}`;
}

let cached: { token: string; bot: ReturnType<typeof createBot> } | null = null;

/** Bitta server nusxasida bot bir marta yaratiladi */
export async function getWebhookBot(token: string) {
  if (cached?.token !== token) cached = { token, bot: createBot(token) };
  const { bot } = cached;
  if (!bot.isInited()) await bot.init();
  return bot;
}

/**
 * Bitta xabarni ishlaydi. Javob tayyor bo'lguncha kutadi: Telegram bitta chatning keyingi xabarini
 * shundan keyin yuboradi, ya'ni navbat bir nechta server nusxasida ham buzilmaydi.
 */
export async function handleWebhookUpdate(bot: Pick<ReturnType<typeof createBot>, "handleUpdate" | "errorHandler">, update: Update) {
  if (!(await claimUpdate(update))) return;
  try {
    await bot.handleUpdate(update);
  } catch (err) {
    // bot.catch() faqat long polling'da o'zi ishlaydi, webhook'da uni biz chaqiramiz
    if (!(err instanceof BotError)) throw err;
    await bot.errorHandler(err);
  }
}
