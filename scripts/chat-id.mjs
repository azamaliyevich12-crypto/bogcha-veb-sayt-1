/**
 * Arizalar boradigan Telegram chat raqamini .env ga yozadi va Vercel'ga yuboradi (macOS).
 *
 *   npm run chat-id
 *
 * Buyruq kutib turadi: botga /id deb yozing va javobidan nusxa oling, raqamni o'zi oladi.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const WAIT_SECONDS = 300;

function stop(message) {
  console.log(`❌ ${message}`);
  process.exit(1);
}

/** "Chat ID: 123" (Telegram qo'shadigan ism va sana bilan ham) yoki faqat raqamning o'zi */
const findId = (text) => (text.match(/Chat ID:\s*(-?\d{5,20})(?!\d)/i) ?? text.trim().match(/^(-?\d{5,20})$/))?.[1];
const clipboard = () => execFileSync("pbpaste", { encoding: "utf8" });

let id = findId(process.argv[2] ?? clipboard());
if (!id && !process.argv[2]) {
  console.log("⏳ Telegramda botga /id deb yozing va javobidan nusxa oling. Kutyapman...");
  for (let i = 0; !id && i < WAIT_SECONDS; i++) {
    await setTimeout(1000);
    id = findId(clipboard());
  }
}
if (!id) stop("Chat raqami topilmadi. Buyruqni qayta ishga tushiring.");

const env = readFileSync(".env", "utf8");
const token = parseEnv(env).TELEGRAM_BOT_TOKEN?.trim();
if (!token) stop(".env da TELEGRAM_BOT_TOKEN bo'sh.");

const chat = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${id}`)
  .then((r) => r.json())
  .catch(() => stop("Telegramga ulanib bo'lmadi. Internetni tekshiring."));
if (!chat.ok) stop("Bot bu chatni topmadi. Avval botga /start yozing, keyin /id dan yangi nusxa oling.");

const line = `TELEGRAM_ADMIN_CHAT_ID="${id}"`;
const pattern = /^TELEGRAM_ADMIN_CHAT_ID=.*$/m;
writeFileSync(".env", pattern.test(env) ? env.replace(pattern, line) : `${env.trimEnd()}\n${line}\n`);
console.log(`✅ .env ga yozildi. Arizalar shu chatga boradi: ${chat.result.title ?? chat.result.first_name}\n`);

const { status } = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "vercel-env.mjs")], { stdio: "inherit" });
process.exitCode = status ?? 1;
