import type { SiteData } from "@/lib/data";
import { toLocale, type Lang } from "@/lib/locale";
import { SITE_URL } from "@/lib/site";
import { missingFields, type Draft } from "./enroll";
import { siteMessages, texts, type LeadStatus } from "./texts";

/** Telegram HTML: bazadagi yoki foydalanuvchi yozgan matn teg bo'lib ketmasin */
export const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));

/** Toshkent (UTC+5) bo'yicha hafta kuni: 1 = Dushanba ... 6 = Shanba. Yakshanba — Dushanba menyusi. */
export function currentMenuDay(now = new Date()): { day: number; isToday: boolean } {
  const weekday = new Date(now.getTime() + 5 * 3_600_000).getUTCDay();
  return weekday === 0 ? { day: 1, isToday: false } : { day: weekday, isToday: true };
}

export function menuView(data: SiteData, day: number, lang: Lang, now = new Date()): string {
  const t = siteMessages[lang].schedule;
  const today = currentMenuDay(now);
  const title = `🍲 <b>${t.days[String(day) as keyof typeof t.days] ?? ""}</b>${today.isToday && today.day === day ? ` (${texts[lang].today})` : ""}`;
  const meals = data.menu.find((m) => m.day === day)?.meals ?? [];
  if (!meals.length) return `${title}\n\n${texts[lang].noData}`;
  const lines = meals.map((m) => {
    const meal = t.meals[m.mealType as keyof typeof t.meals] ?? m.mealType;
    return `<b>${esc(meal)}:</b> ${esc(m.title)}${m.description ? `\n<i>${esc(m.description)}</i>` : ""}`;
  });
  return `${title}\n\n${lines.join("\n\n")}\n\n${esc(t.menuNote)}`;
}

export function scheduleView(data: SiteData, lang: Lang): string {
  const title = `🕘 <b>${siteMessages[lang].schedule.tabDaily}</b>`;
  if (!data.schedule.length) return `${title}\n\n${texts[lang].noData}`;
  return `${title}\n\n${data.schedule.map((s) => `<b>${esc(s.time)}</b> — ${esc(s.title)}`).join("\n")}`;
}

export function aboutView({ settings: s }: SiteData, lang: Lang): string {
  const t = texts[lang].about;
  const about = s.about ?? s.description;
  return [
    `ℹ️ <b>${esc(s.name)}</b>${about ? `\n${esc(about)}` : ""}`,
    [
      `📍 <b>${t.address}:</b> ${esc(s.address)}${s.landmark ? ` (${esc(s.landmark)})` : ""}`,
      `🕒 <b>${t.hours}:</b> ${esc(s.workingHours)}`,
      `📞 <b>${t.phone}:</b> ${esc([s.phonePrimary, s.phoneSecondary].filter(Boolean).join(", "))}`,
      `🌐 <b>${t.site}:</b> ${esc(`${SITE_URL}/${toLocale(lang)}`)}`,
    ].join("\n"),
  ].join("\n\n");
}

/** Qoralamadagi to'ldirilgan maydonlar ro'yxati */
export function draftLines(draft: Draft, lang: Lang, groupName?: string): string {
  const t = texts[lang];
  const rows: [string, string | undefined][] = [
    [t.fields.childFullName, draft.childFullName ?? draft.firstName],
    [t.fields.childAge, draft.childAge == null ? undefined : fill(t.ageUnit, { age: draft.childAge })],
    [t.fields.childGender, draft.childGender && siteMessages[lang].form[draft.childGender === "BOY" ? "genderBoy" : "genderGirl"]],
    [t.fields.parentName, draft.parentName],
    [t.fields.phone, draft.phone],
    [t.fields.address, draft.address],
    [t.fields.group, groupName],
    [t.fields.notes, draft.notes],
  ];
  return rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<b>${label}:</b> ${esc(value!)}`)
    .join("\n");
}

/** Erkin ariza xabari: nima yozib olindi va yana nima kerak */
export function formView(draft: Draft, errors: string[], lang: Lang, understood = true): string {
  const t = texts[lang];
  const missing = missingFields(draft)
    .map((f) => `• ${f === "childFullName" && draft.firstName ? t.form.surname : t.fields[f]}`)
    .join("\n");
  const lines = draftLines(draft, lang);
  if (!lines && !errors.length && understood) return `${esc(t.form.intro)}\n\n${missing}\n\n<i>${esc(t.form.example)}</i>`;
  return [
    understood ? null : esc(t.form.notUnderstood),
    lines ? `${t.form.saved}\n${lines}` : null,
    errors.length ? errors.map((e) => `⚠️ ${esc(e)}`).join("\n") : null,
    `${t.form.missing}\n${missing}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function confirmView(draft: Draft, groupName: string | null, lang: Lang): string {
  const t = texts[lang];
  return `${t.confirmTitle}\n\n${draftLines(draft, lang, groupName ?? t.autoGroup)}`;
}

/** "#SK-1051", "sk 1051" yoki "1051" → "SK-1051" */
export function parseTicket(text: string): string | null {
  const m = /^#?\s*(?:SK\s*[-–—]?\s*)?(\d{4,9})$/i.exec(text.trim());
  return m ? `SK-${m[1]}` : null;
}
/** Menyudan tashqarida yozilgan matn aniq ariza raqami bo'lsa (telefon yoki yosh bilan adashmaslik uchun SK shart) */
export const isExplicitTicket = (text: string) => /^#?\s*SK\s*[-–—]?\s*\d{4,9}$/i.test(text.trim());

/**
 * Ariza holati. Raqamlar ketma-ket bo'lgani uchun uni istalgan odam yozib ko'rishi mumkin —
 * shuning uchun ism, telefon va menejer izohlari ko'rsatilmaydi.
 */
export function statusView(lead: { ticketNumber: string | null; status: LeadStatus; createdAt: Date }, lang: Lang): string {
  const t = texts[lang];
  const [y, m, d] = new Date(lead.createdAt.getTime() + 5 * 3_600_000).toISOString().slice(0, 10).split("-");
  return `<b>#${esc(lead.ticketNumber ?? "")}</b>\n${t.status[lead.status]}\n${t.statusDate}: ${d}.${m}.${y}`;
}
