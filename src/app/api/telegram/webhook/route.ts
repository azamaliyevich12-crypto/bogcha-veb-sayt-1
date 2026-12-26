import type { Update } from "grammy/types";
import { getWebhookBot, handleWebhookUpdate, isFromTelegram } from "@/bot/webhook";

/** AI javobi uchun yetarli vaqt (sekund) */
export const maxDuration = 60;

/**
 * POST /api/telegram/webhook — Telegram har bir yangi xabarni shu yerga yuboradi (Vercel uchun).
 * Ulash: npm run bot:webhook -- set https://sayt-manzili
 */
export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return new Response("Bot is not configured", { status: 503 });
  if (!isFromTelegram(request, token)) return new Response("Unauthorized", { status: 401 });

  const update = (await request.json().catch(() => null)) as Update | null;
  if (typeof update?.update_id !== "number") return new Response("Bad request", { status: 400 });

  try {
    await handleWebhookUpdate(await getWebhookBot(token), update);
  } catch (err) {
    // Baza yoki Telegram vaqtincha ishlamayapti: 500 qaytsa, Telegram xabarni keyinroq qayta yuboradi
    console.error("Telegram webhook xatosi:", err);
    return new Response("Error", { status: 500 });
  }
  return new Response("OK");
}
