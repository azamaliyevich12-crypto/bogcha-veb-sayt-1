/**
 * Maxfiy kalitlarni .env dan Vercel loyihasiga yuboradi (qiymatlar ekranga chiqmaydi).
 *
 *   npm run vercel:env
 *
 * ADMIN_SECRET internetdagi sayt uchun alohida yaratiladi va .env.vercel faylida saqlanadi (GitHub'ga chiqmaydi).
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const read = (file) => (existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {});
const local = read(".env");

let adminSecret = read(".env.vercel").ADMIN_SECRET;
if (!adminSecret) {
  adminSecret = randomBytes(48).toString("base64url");
  appendFileSync(".env.vercel", `ADMIN_SECRET="${adminSecret}"\n`, { mode: 0o600 });
}

const values = {
  GEMINI_API_KEY: local.GEMINI_API_KEY?.trim(),
  TELEGRAM_BOT_TOKEN: local.TELEGRAM_BOT_TOKEN?.trim(),
  TELEGRAM_ADMIN_CHAT_ID: local.TELEGRAM_ADMIN_CHAT_ID?.trim(),
  ADMIN_SECRET: adminSecret,
};

let failed = false;
for (const [name, value] of Object.entries(values)) {
  if (!value) {
    console.log(`➖ ${name}: .env da bo'sh, o'tkazib yuborildi`);
    continue;
  }
  const { status } = spawnSync("vercel", ["env", "add", name, "--environment", "production", "--sensitive", "--force", "--yes"], {
    input: value,
    stdio: ["pipe", "ignore", "ignore"],
  });
  if (status !== 0) failed = true;
  console.log(status === 0 ? `✅ ${name}: Vercel'ga yuborildi` : `❌ ${name}: yuborilmadi`);
}
if (failed) {
  console.log("Xato bo'ldi. `vercel whoami` bilan akkauntga kirilganini tekshiring.");
  process.exitCode = 1;
}
