/**
 * Admin panel uchun sana/son formatlari.
 * Brauzerlardagi o'zbekcha Intl ma'lumotlari to'liq emas ("2026 M12 16", "-33 s"),
 * shuning uchun o'zbek tilini o'zimiz formatlaymiz (yangi alifboda).
 */
export const ADMIN_TZ = "Asia/Tashkent";
const TZ_OFFSET_MS = 5 * 60 * 60 * 1000; // Toshkent: UTC+5, yozgi vaqt yo'q

const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

const pad = (n: number) => String(n).padStart(2, "0");
const tashkent = (d: Date) => new Date(d.getTime() + TZ_OFFSET_MS);

export function formatAdminDateTime(input: Date | string, locale: string, now = new Date()): string {
  const date = new Date(input);
  if (locale === "uz") {
    const t = tashkent(date);
    const sameYear = t.getUTCFullYear() === tashkent(now).getUTCFullYear();
    return `${sameYear ? "" : `${t.getUTCFullYear()}-yil `}${t.getUTCDate()}-${UZ_MONTHS[t.getUTCMonth()]}, ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
  }
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", {
    timeZone: ADMIN_TZ,
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatAdminRelative(input: Date | string, locale: string, now = new Date()): string {
  const diff = Math.round((now.getTime() - new Date(input).getTime()) / 1000);
  const abs = Math.abs(diff);
  // Bir haftadan eski bo'lsa — aniq sana
  if (abs >= 7 * 86400) return formatAdminDateTime(input, locale, now);
  const [value, unit] =
    abs < 60 ? [diff, "second"] : abs < 3600 ? [Math.round(diff / 60), "minute"] : abs < 86400 ? [Math.round(diff / 3600), "hour"] : [Math.round(diff / 86400), "day"];

  if (locale === "uz") {
    if (abs < 60) return "hozirgina";
    const word = { minute: "daqiqa", hour: "soat", day: "kun" }[unit as "minute" | "hour" | "day"];
    return value >= 0 ? `${value} ${word} oldin` : `${-value} ${word}dan keyin`;
  }
  return new Intl.RelativeTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", { numeric: "auto" }).format(
    -value,
    unit as Intl.RelativeTimeFormatUnit,
  );
}

export function formatAdminNumber(value: number, locale: string, maximumFractionDigits = 0): string {
  // O'zbekcha: rus uslubi (3 900 000, 3,5) — Intl "uz" vergul bilan ajratadi
  const s = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits }).format(value);
  return s.replace(/[  ]/g, " ");
}
