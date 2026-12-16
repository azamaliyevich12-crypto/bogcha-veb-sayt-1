import { getSiteData } from "@/lib/data";
import { routing, type Locale } from "@/i18n/routing";

/** GET /api/public/info?lang=uz|ru|en — bog'cha haqidagi barcha faol ma'lumotlar (Telegram bot va boshqa mijozlar uchun). */
export async function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get("lang")?.toLowerCase() ?? routing.defaultLocale;
  if (!routing.locales.includes(lang as Locale)) {
    return Response.json({ error: "lang must be one of: uz, ru, en" }, { status: 400 });
  }
  const data = await getSiteData(lang as Locale);
  return Response.json({ lang, ...data });
}
