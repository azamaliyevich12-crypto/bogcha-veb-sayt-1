/**
 * Botni internetdagi saytga ulash (Vercel). Token .env faylidan olinadi.
 *
 *   npm run bot:webhook -- set https://smartkids.vercel.app   → xabarlar saytga boradi
 *   npm run bot:webhook -- info                               → holati va oxirgi xato
 *   npm run bot:webhook -- delete                             → uzish (keyin npm run bot:dev ishlaydi)
 */
import { Bot, GrammyError } from "grammy";
import { setupCommands } from "./create-bot";
import { ALLOWED_UPDATES, webhookSecret, webhookUrl } from "./webhook";

async function main() {
  const [command, site] = process.argv.slice(2);
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN bo'sh. Uni .env fayliga yozing.");
  const bot = new Bot(token);

  if (command === "set") {
    if (!site) throw new Error("Sayt manzilini yozing: npm run bot:webhook -- set https://smartkids.vercel.app");
    const url = webhookUrl(site);
    // Kalitlar Vercel'ga kiritilmagan bo'lsa, ulab qo'yib botni "jim" qilib qo'ymaymiz
    const probe = await fetch(url, { method: "POST" });
    if (probe.status !== 401) {
      const hint = probe.status === 503 ? "saytda TELEGRAM_BOT_TOKEN kiritilmagan" : "sayt hali joylanmagan yoki manzil noto'g'ri";
      throw new Error(`${url} tayyor emas (HTTP ${probe.status}): ${hint}.`);
    }
    await bot.api.setWebhook(url, { secret_token: webhookSecret(token), allowed_updates: ALLOWED_UPDATES });
    await setupCommands(bot);
    console.log(`✅ Bot ulandi: ${url}`);
  } else if (command === "delete") {
    await bot.api.deleteWebhook();
    console.log("✅ Webhook uzildi. Endi botni npm run bot:dev bilan yoqish mumkin.");
  } else if (command === "info") {
    const info = await bot.api.getWebhookInfo();
    console.log(info.url ? `Ulangan: ${info.url}` : "Webhook ulanmagan (bot kompyuterda npm run bot:dev bilan ishlaydi).");
    console.log(`Navbatdagi xabarlar: ${info.pending_update_count}`);
    if (info.last_error_date) console.log(`Oxirgi xato: ${new Date(info.last_error_date * 1000).toLocaleString()} — ${info.last_error_message}`);
  } else {
    throw new Error("Buyruq: set <sayt manzili> | info | delete");
  }
}

main().catch((err) => {
  console.error("❌", err instanceof GrammyError ? `Telegram: ${err.description}` : err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
