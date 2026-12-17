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

const UZ_MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];

/** "2026-12" → "dek" / "дек." / "Dec"; `withYear` bo'lsa yil ham qo'shiladi (grafik o'qi uchun) */
export function formatMonthLabel(key: string, locale: string, withYear = false): string {
  const [y, m] = key.split("-").map(Number);
  if (locale === "uz") return `${UZ_MONTHS_SHORT[m - 1]}${withYear ? ` ${y}` : ""}`;
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", {
    timeZone: "UTC",
    month: "short",
    year: withYear ? "numeric" : undefined,
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** "2026-12" → "dekabr 2026" / "декабрь 2026" / "December 2026" */
export function formatMonthLong(key: string, locale: string): string {
  const [y, m] = key.split("-").map(Number);
  if (locale === "uz") return `${y}-yil ${UZ_MONTHS[m - 1]}`;
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", { timeZone: "UTC", month: "long", year: "numeric" })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .replace(/ г\.$/, "");
}

/** "2026-12-17" → "17-dek" / "17 дек." / "17 Dec" */
export function formatDayLabel(key: string, locale: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (locale === "uz") return `${d}-${UZ_MONTHS_SHORT[m - 1]}`;
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** Pul: "3 500 000 so'm" (o'zbekcha yangi alifboda: "sóm") */
export function formatMoney(value: number, locale: string): string {
  const unit = locale === "uz" ? "sóm" : locale === "ru" ? "сум" : "UZS";
  return `${formatAdminNumber(value, locale)} ${unit}`;
}

/** Daqiqalar: "12 daq", "1 soat 5 daq", "2 kun 3 soat" */
export function formatDuration(minutes: number, locale: string): string {
  const u =
    locale === "uz"
      ? { m: "daq", h: "soat", d: "kun" }
      : locale === "ru"
        ? { m: "мин", h: "ч", d: "дн" }
        : { m: "min", h: "h", d: "d" };
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} ${u.m}`;
  if (total < 24 * 60) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return m ? `${h} ${u.h} ${m} ${u.m}` : `${h} ${u.h}`;
  }
  const d = Math.floor(total / (24 * 60));
  const h = Math.floor((total % (24 * 60)) / 60);
  return h ? `${d} ${u.d} ${h} ${u.h}` : `${d} ${u.d}`;
}
