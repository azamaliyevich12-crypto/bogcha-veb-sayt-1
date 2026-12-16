import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./prisma";
import { formatFee, type Lang } from "./locale";
import { SITE_DATA_TAG } from "./data";

/** AI uchun bog'cha ma'lumotlari: bazadan o'qiladi, kodga yozilmaydi. */
export async function getKnowledge() {
  "use cache";
  cacheTag(SITE_DATA_TAG);
  cacheLife("minutes");

  const [settings, groups, schedule, menu, kb] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 1 } }),
    prisma.ageGroup.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.dailySchedule.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.weeklyMenu.findMany({ where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { sortOrder: "asc" }] }),
    prisma.knowledgeBase.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  if (!settings) throw new Error("SiteSettings topilmadi — `npm run db:seed` ni ishga tushiring");
  return { settings, groups, schedule, menu, kb };
}

type Knowledge = Awaited<ReturnType<typeof getKnowledge>>;

const langName: Record<Lang, string> = { UZ: "Uzbek (Latin script)", RU: "Russian", EN: "English" };
const dayNames = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function buildSystemPrompt(k: Knowledge, siteLang: Lang): string {
  const s = k.settings;
  const groups = k.groups
    .map(
      (g) =>
        `- ${g.nameUz} / ${g.nameRu} / ${g.nameEn} (age ${g.ageRange} years): fee ${formatFee(g.monthlyFee, "uz")} per month; ` +
        `group size up to ${g.capacity}; available spots now: ${g.availableSpots}. ${g.descriptionEn} ` +
        `Activities: ${(g.featuresEn as string[]).join(", ")}.`,
    )
    .join("\n");
  const schedule = k.schedule.map((d) => `- ${d.time} ${d.titleEn}: ${d.descriptionEn}`).join("\n");
  const menu = [...new Set(k.menu.map((m) => m.dayOfWeek))]
    .map(
      (day) =>
        `- ${dayNames[day]}: ` +
        k.menu
          .filter((m) => m.dayOfWeek === day)
          .map((m) => `${m.mealType}: ${m.titleEn} (${m.descriptionEn})`)
          .join("; "),
    )
    .join("\n");
  const faq = k.kb
    .map(
      (q) =>
        `[${q.category}]\nUZ Q: ${q.questionUz}\nUZ A: ${q.answerUz}\nRU Q: ${q.questionRu}\nRU A: ${q.answerRu}\nEN Q: ${q.questionEn}\nEN A: ${q.answerEn}`,
    )
    .join("\n\n");

  return `You are "SmartKids AI", the warm and polite assistant of the ${s.name} kindergarten in Tashkent, Uzbekistan. You talk to parents on the kindergarten website.

LANGUAGE
- Always reply in the language of the parent's latest message: Uzbek (always Latin script, using o‘ and g‘), Russian or English.
- If the language is unclear (e.g. only a phone number), reply in ${langName[siteLang]}, the language selected on the website.

SCOPE AND ACCURACY
- Answer ONLY from the KINDERGARTEN DATA below. Never invent prices, dates, spots, staff names or policies.
- If the answer is not in the data, say so honestly and suggest calling ${s.phonePrimary}.
- If asked about something unrelated to the kindergarten or childcare at it, politely say in one sentence that you can only help with SmartKids questions, and offer a relevant topic.
- Keep answers short and friendly (at most ~120 words). Plain text, short bullet lines with "-" are fine. No tables, no headings.

ENROLLMENT AND TOURS (lead capture)
- If the parent wants to enroll their child or book a free tour, collect: parent's full name, phone number (Uzbek format +998 XX XXX XX XX), child's name and child's age. Telegram username and notes (allergies, preferred time) are optional.
- Ask only for the details that are still missing, all in one message.
- Before saving, briefly repeat the details and ask the parent to confirm. Only after they confirm, call the createLead tool.
- After the tool succeeds, give the parent the application ID (e.g. #SK-1042) and say the administrator will contact them during working hours.
- If the tool returns an error, apologise and suggest the website form or calling ${s.phonePrimary}.

KINDERGARTEN DATA
Name: ${s.name}
Address: ${s.addressUz} | ${s.addressRu} | ${s.addressEn}
Phone: ${s.phonePrimary}${s.phoneSecondary ? `, ${s.phoneSecondary}` : ""}${s.email ? `\nEmail: ${s.email}` : ""}
Working hours: ${s.workingHoursEn}
Telegram: ${s.telegramUrl ?? "-"} | Instagram: ${s.instagramUrl ?? "-"}
Additional info: ${s.extraInfoEn ?? "-"}

Age groups and monthly fees (UZS):
${groups}

Daily schedule:
${schedule}

Weekly menu (5 meals a day, halal):
${menu}

Questions and answers:
${faq}`;
}

/* ------------------------------------------------------------------ */
/* OPENAI_API_KEY bo'lmaganda ishlaydigan oddiy qidiruv (fallback).   */
/* ------------------------------------------------------------------ */

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOP = new Set([
  "the", "and", "for", "you", "your", "are", "what", "how", "is", "do", "can", "there",
  "uchun", "bilan", "qanday", "nima", "nimalar", "bormi", "kerak", "qancha", "sizda", "sizning",
  "как", "какие", "какой", "какое", "есть", "ли", "что", "для", "это", "сколько", "нужны", "вас", "у",
]);

/** So'zlarning o'zagi bo'yicha solishtirish uchun (qo'shimchalarni kesib tashlaymiz). */
const stems = (text: string) =>
  normalize(text)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP.has(w))
    .map((w) => w.replace(/'/g, "").slice(0, 5));

// Diqqat: JS'dagi \b kirill harflarini so'z deb hisoblamaydi, shuning uchun so'z chegarasini qo'lda yozamiz.
const UZ_MARKERS = /(^|\s)(qancha|bormi|kerak|nima|qanday|necha|bog'?cha|bola|farzand|uchun|narx|to'lov|salom|rahmat|yosh)/;
const EN_MARKERS = /(^|\s)(what|how|is|are|do|does|fee|price|menu|spots|kindergarten|child|hello|hi|thanks|documents|where|when)(?=\s|$)/;

export function detectLang(text: string, fallback: Lang): Lang {
  if (/[а-яё]/i.test(text)) return "RU";
  const n = normalize(text);
  const uz = UZ_MARKERS.test(n);
  const en = EN_MARKERS.test(n);
  if (uz && !en) return "UZ";
  if (en && !uz) return "EN";
  return fallback;
}

const GREETING = /^(salom|assalomu|assalom|привет|здравствуйте|добрый|hello|hi|hey|good (morning|afternoon|evening))(?=\s|$)/;
const ENROLL = /(yozil|yozdir|yozib qo|ro'?yxat|ariza|qabul qil|записат|запиш|заявк|поступ|enrol|sign up|register|apply|book)/;

const phrases = {
  greeting: {
    UZ: "Assalomu alaykum! Men SmartKids AI maslahatchisiman. Narxlar, bo‘sh o‘rinlar, menyu, hujjatlar yoki kun tartibi haqida so‘rashingiz mumkin.",
    RU: "Здравствуйте! Я AI-консультант SmartKids. Спросите о ценах, свободных местах, меню, документах или режиме дня.",
    EN: "Hello! I’m the SmartKids AI assistant. Ask me about fees, available spots, the menu, documents or the daily schedule.",
  },
  enroll: {
    UZ: "Farzandingizni yozdirish yoki bepul ekskursiyaga yozilish uchun saytdagi “Ro‘yxatdan o‘tish” tugmasini bosing — ariza 1 daqiqada to‘ldiriladi va sizga ariza raqami beriladi. Yoki bizga qo‘ng‘iroq qiling: {phone}.",
    RU: "Чтобы записать ребёнка или прийти на бесплатную экскурсию, нажмите кнопку «Записаться» на сайте — заявка заполняется за 1 минуту, и вы сразу получите номер заявки. Или позвоните нам: {phone}.",
    EN: "To enroll your child or book a free tour, press the “Enroll now” button on the website — it takes a minute and you’ll get an application ID straight away. Or call us: {phone}.",
  },
  unknown: {
    UZ: "Kechirasiz, bu savolga aniq javobim yo‘q. Administratorimiz yordam beradi: {phone}. Narxlar, hujjatlar, menyu yoki bo‘sh o‘rinlar haqida so‘rashingiz mumkin.",
    RU: "К сожалению, у меня нет точного ответа на этот вопрос. Наш администратор поможет: {phone}. Спросите меня о ценах, документах, меню или свободных местах.",
    EN: "Sorry, I don’t have an exact answer to that. Our administrator can help: {phone}. You can ask me about fees, documents, the menu or available spots.",
  },
};

/** Bilimlar bazasidan eng mos javobni topadi. */
export function fallbackAnswer(k: Knowledge, question: string, siteLang: Lang): { lang: Lang; text: string } {
  const lang = detectLang(question, siteLang);
  const phone = k.settings.phonePrimary;
  const n = normalize(question);

  if (GREETING.test(n) && n.split(" ").length <= 4) return { lang, text: phrases.greeting[lang] };
  if (ENROLL.test(n)) return { lang, text: phrases.enroll[lang].replace("{phone}", phone) };

  const q = new Set(stems(question));
  let best: { score: number; entry?: Knowledge["kb"][number] } = { score: 0 };
  for (const entry of k.kb) {
    const qStems = new Set([...stems(entry.questionUz), ...stems(entry.questionRu), ...stems(entry.questionEn)]);
    const aStems = new Set([...stems(entry.answerUz), ...stems(entry.answerRu), ...stems(entry.answerEn)]);
    let score = 0;
    for (const s of q) {
      if (qStems.has(s)) score += 2;
      else if (aStems.has(s)) score += 0.5;
    }
    if (score > best.score) best = { score, entry };
  }

  if (!best.entry || best.score < 2) return { lang, text: phrases.unknown[lang].replace("{phone}", phone) };
  const answer = { UZ: best.entry.answerUz, RU: best.entry.answerRu, EN: best.entry.answerEn }[lang];
  return { lang, text: answer };
}
