import "server-only";
import { after } from "next/server";

/**
 * Foydalanuvchini kuttirmaydigan ish (adminga xabar, suhbat tahlili).
 * Serverless hostingda (Vercel) javobdan keyin jarayon to'xtatiladi, shuning uchun `after` ish tugashini kutib turadi.
 * Next.js so'rovidan tashqarida (kompyuterdagi `npm run bot:dev`) `after` ishlamaydi — u yerda jarayon baribir doim yoqiq.
 */
export function runInBackground(name: string, work: Promise<unknown>) {
  const task = work.catch((err) => console.error(`${name}:`, err));
  try {
    after(task);
  } catch {
    // so'rovdan tashqarida: ish allaqachon boshlangan, o'zi tugaydi
  }
}
