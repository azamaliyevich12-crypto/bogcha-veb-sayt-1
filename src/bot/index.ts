/**
 * SmartKids Telegram boti kompyuterda (Long Polling). Vercel'da esa src/bot/webhook.ts ishlaydi.
 *
 *   npm run bot:dev    → kod o'zgarsa qayta ishga tushadi
 *   npm run bot:start  → doimiy ishlatish uchun
 */
import { run } from "@grammyjs/runner";
import { GrammyError } from "grammy";
import { prisma } from "@/lib/prisma";
import { createBot, setupCommands } from "./create-bot";

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("❌ TELEGRAM_BOT_TOKEN bo'sh. @BotFather'dan token olib, uni .env fayliga yozing.");
    process.exitCode = 1;
    return;
  }
  if (!process.env.TELEGRAM_ADMIN_CHAT_ID?.trim()) {
    console.warn("⚠️  TELEGRAM_ADMIN_CHAT_ID bo'sh: yangi arizalar haqida adminga xabar bormaydi. Chat ID ni bilish uchun botga /id yozing.");
  }

  const bot = createBot(token);
  try {
    await bot.init();
  } catch (err) {
    if (err instanceof GrammyError && [401, 404].includes(err.error_code)) {
      console.error("❌ Telegram tokenni qabul qilmadi. .env dagi TELEGRAM_BOT_TOKEN ni tekshiring.");
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  // Webhook ulangan bo'lsa, bot internetdagi saytda ishlayapti: uni bexosdan o'chirib qo'ymaymiz
  const { url } = await bot.api.getWebhookInfo();
  if (url) {
    console.error(`❌ Bot hozir internetda ishlayapti: ${url}\n   Kompyuterda yoqish uchun avval uni uzing: npm run bot:webhook -- delete`);
    process.exitCode = 1;
    return;
  }
  await setupCommands(bot);

  const runner = run(bot);
  console.log(`🤖 @${bot.botInfo.username} ishga tushdi. To'xtatish: Ctrl+C`);
  const stop = () => runner.isRunning() && void runner.stop();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  await runner.task();
}

main()
  .catch((err) => {
    console.error("❌ Bot to'xtadi:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
