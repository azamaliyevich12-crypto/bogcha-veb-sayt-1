/**
 * Boshliqning AI yordamchisi (boshliq PRD 3.3, 2-qism).
 * Bazadan olingan qisqa "snapshot" Gemini'ga beriladi; kalit bo'lmasa — shu raqamlar bo'yicha tayyor javoblar.
 */
import type { Lang } from "@/lib/locale";
import { detectLangStrict, normalizeText } from "@/lib/knowledge";

export type CopilotSnapshot = {
  periodLabel: { current: string; previous: string };
  current: { leads: number; enrolled: number; tours: number; conversion: number | null; aiUsers: number };
  previous: { leads: number; enrolled: number; tours: number; aiUsers: number };
  staff: { name: string; score: number; called: number; enrolled: number; tours: number; avgMinutes: number | null; overdue: number; conversion: number | null }[];
  groups: { name: string; capacity: number; filled: number; available: number; fee: number }[];
  finance: { revenue: number; potential: number; lost: number };
  ai: {
    sessions: number;
    sentiment: { POSITIVE: number; NEUTRAL: number; NEGATIVE: number };
    topics: { topic: string; count: number }[];
    negativeExamples: string[];
    openQuestions: string[];
  };
  alerts: { staleNew: number; overdue: number };
};

export const TOPIC_NAMES: Record<Lang, Record<string, string>> = {
  UZ: { PRICING: "narxlar", SPOTS: "bóş órinlar", MENU: "ovqatlaniş menyusi", DOCUMENTS: "hujjatlar", ENROLLMENT: "róyxatdan ótiş va ekskursiya", SCHEDULE: "kun tartibi", LOCATION: "manzil va iş vaqti", STAFF: "tarbiyaçilar va xavfsizlik", OTHER: "boşqa" },
  RU: { PRICING: "цены", SPOTS: "свободные места", MENU: "меню", DOCUMENTS: "документы", ENROLLMENT: "запись и экскурсии", SCHEDULE: "режим дня", LOCATION: "адрес и часы работы", STAFF: "воспитатели и безопасность", OTHER: "другое" },
  EN: { PRICING: "fees", SPOTS: "available spots", MENU: "menu", DOCUMENTS: "documents", ENROLLMENT: "enrollment and tours", SCHEDULE: "daily schedule", LOCATION: "address and hours", STAFF: "teachers and safety", OTHER: "other" },
};

const n = (v: number) => new Intl.NumberFormat("ru-RU").format(v).replace(/[  ]/g, " ");
const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
const money = (v: number, lang: Lang) => `${n(v)} ${lang === "UZ" ? "sóm" : lang === "RU" ? "сум" : "UZS"}`;
const minutes = (m: number | null, lang: Lang) =>
  m === null ? "—" : `${m} ${lang === "UZ" ? "daqiqa" : lang === "RU" ? "мин" : "min"}`;

function change(current: number, previous: number, lang: Lang): string {
  const diff = current - previous;
  const p = previous > 0 ? Math.round((diff / previous) * 100) : null;
  const sign = diff > 0 ? "+" : "";
  if (lang === "UZ") return diff === 0 ? "ózgarmagan" : `${sign}${diff}${p === null ? "" : ` (${sign}${p}%)`}`;
  if (lang === "RU") return diff === 0 ? "без изменений" : `${sign}${diff}${p === null ? "" : ` (${sign}${p}%)`}`;
  return diff === 0 ? "no change" : `${sign}${diff}${p === null ? "" : ` (${sign}${p}%)`}`;
}

type Intent = "staff" | "enrolled" | "complaints" | "spots" | "revenue" | "leads" | "topics" | "summary";

const INTENTS: [Intent, RegExp][] = [
  ["complaints", /(shikoyat|norozi|salbiy|yomon|жалоб|жалу|недовол|негатив|complain|negative|unhappy)/],
  ["staff", /(admin|xodim|menejer|ishla|сотрудн|менеджер|админ|работ|staff|employee|manager|best|eng yaxshi|лучш)/],
  ["spots", /(bo'sh o'rin|o'rin|joy|guruh|мест|групп|spot|group|vacanc)/],
  ["revenue", /(daromad|tushum|pul|moliya|доход|выручк|деньг|финанс|revenue|income|money|financ)/],
  ["enrolled", /(qabul|bola|kel|принят|зачисл|дет|enrol|child|kids)/],
  ["topics", /(mavzu|so'ra|savol|тем|спрашива|вопрос|topic|ask|question)/],
  ["leads", /(ariza|заявк|lead|application)/],
];

export function detectIntent(question: string): Intent {
  const q = normalizeText(question);
  return INTENTS.find(([, re]) => re.test(q))?.[0] ?? "summary";
}

// Boshliq savollariga xos o'zbekcha so'zlar (sayt AI'sining til aniqlagichiga qo'shimcha)
const UZ_DIRECTOR_WORDS = /(^|\s)(qaysi|eng|ishla|o'tgan|nechta|bo'yicha|xodim|oy|bu)(?=\s|$|[a-z'])/;

const EN_DIRECTOR_WORDS =
  /(^|\s)(which|who|best|worst|staff|employee|manager|month|week|revenue|income|applications?|enrolled|enrollments?|spots?|complain\w*|parents?|compare|many|much|this|last)(?=\s|$)/;

export function questionLang(question: string, fallback: Lang): Lang {
  const strict = detectLangStrict(question);
  if (strict) return strict;
  const n = normalizeText(question);
  const uz = UZ_DIRECTOR_WORDS.test(n);
  const en = EN_DIRECTOR_WORDS.test(n);
  if (uz && !en) return "UZ";
  if (en && !uz) return "EN";
  return fallback;
}

/** Gemini kalitisiz ishlaydigan javob: faqat bazadagi aniq raqamlar */
export function copilotFallback(question: string, s: CopilotSnapshot, fallbackLang: Lang): string {
  const lang = questionLang(question, fallbackLang);
  const L = (uz: string, ru: string, en: string) => (lang === "UZ" ? uz : lang === "RU" ? ru : en);
  const cur = s.periodLabel.current;
  const prev = s.periodLabel.previous;

  switch (detectIntent(question)) {
    case "staff": {
      if (s.staff.length === 0) return L(`${cur}: hali hec bir xodim natija kiritmagan.`, `${cur}: сотрудники ещё не внесли результаты.`, `${cur}: no staff results yet.`);
      const [best, ...rest] = s.staff;
      const lines = s.staff
        .slice(0, 5)
        .map((x, i) => `${i + 1}. ${x.name} — ${x.score} ${L("ball", "баллов", "pts")} (${L("qabul", "принято", "enrolled")}: ${x.enrolled}, ${L("qónǵiroq", "звонков", "calls")}: ${x.called}, ${L("javob tezligi", "скорость ответа", "response")}: ${minutes(x.avgMinutes, lang)}${x.overdue ? `, ${L("qolib ketgan", "просрочено", "overdue")}: ${x.overdue}` : ""})`)
        .join("\n");
      const head = L(
        `${cur} eng yaxşi işlagan xodim — ${best.name}: ${best.score} ball, ${best.enrolled} ta bola qabul qilindi.`,
        `${cur} лучший сотрудник — ${best.name}: ${best.score} баллов, принято детей: ${best.enrolled}.`,
        `${cur} the best performer is ${best.name}: ${best.score} points, ${best.enrolled} children enrolled.`,
      );
      return rest.length ? `${head}\n\n${lines}` : head;
    }
    case "enrolled":
      return L(
        `${cur}: ${s.current.enrolled} ta bola qabul qilindi. ${prev}: ${s.previous.enrolled} ta. Ózgariş: ${change(s.current.enrolled, s.previous.enrolled, lang)}.\nEkskursiyalar: ${s.current.tours} (oldin ${s.previous.tours}).`,
        `${cur}: принято детей — ${s.current.enrolled}. ${prev}: ${s.previous.enrolled}. Изменение: ${change(s.current.enrolled, s.previous.enrolled, lang)}.\nЭкскурсии: ${s.current.tours} (ранее ${s.previous.tours}).`,
        `${cur}: ${s.current.enrolled} children enrolled. ${prev}: ${s.previous.enrolled}. Change: ${change(s.current.enrolled, s.previous.enrolled, lang)}.\nTours: ${s.current.tours} (previously ${s.previous.tours}).`,
      );
    case "complaints": {
      const total = s.ai.sessions;
      const neg = s.ai.sentiment.NEGATIVE;
      const examples = s.ai.negativeExamples.slice(0, 3).map((e) => `• “${e}”`).join("\n");
      const open = s.ai.openQuestions.slice(0, 3).map((e) => `• ${e}`).join("\n");
      return [
        L(
          `${cur}: ${total} ta suhbatdan ${neg} tasi (${pct(neg, total)}%) salbiy.`,
          `${cur}: из ${total} диалогов негативных — ${neg} (${pct(neg, total)}%).`,
          `${cur}: ${neg} of ${total} chats (${pct(neg, total)}%) were negative.`,
        ),
        examples && `${L("Misollar", "Примеры", "Examples")}:\n${examples}`,
        open && `${L("AI javob bera olmagan savollar", "Вопросы без ответа AI", "Questions the AI couldn’t answer")}:\n${open}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    case "spots": {
      const sorted = [...s.groups].sort((a, b) => b.available - a.available);
      if (!sorted.length) return L("Faol guruhlar yóq.", "Активных групп нет.", "There are no active groups.");
      const top = sorted[0];
      const lines = sorted.map((g) => `• ${g.name}: ${g.available} ${L("bóş", "свободно", "free")} / ${g.capacity}`).join("\n");
      return L(
        `Eng kóp bóş órin — ${top.name}: ${top.available} ta.\n${lines}`,
        `Больше всего свободных мест — ${top.name}: ${top.available}.\n${lines}`,
        `Most free spots: ${top.name} — ${top.available}.\n${lines}`,
      );
    }
    case "revenue":
      return L(
        `Kutilayotgan oylik daromad: ${money(s.finance.revenue, lang)} (maksimal ${money(s.finance.potential, lang)}). Bóş órinlar sababli yóqotilayotgan daromad: ${money(s.finance.lost, lang)}.`,
        `Ожидаемый месячный доход: ${money(s.finance.revenue, lang)} (максимум ${money(s.finance.potential, lang)}). Упущено из-за свободных мест: ${money(s.finance.lost, lang)}.`,
        `Expected monthly revenue: ${money(s.finance.revenue, lang)} (maximum ${money(s.finance.potential, lang)}). Lost to empty spots: ${money(s.finance.lost, lang)}.`,
      );
    case "topics": {
      const total = s.ai.topics.reduce((a, t) => a + t.count, 0);
      const lines = s.ai.topics
        .slice(0, 5)
        .map((t, i) => `${i + 1}. ${TOPIC_NAMES[lang][t.topic] ?? t.topic} — ${pct(t.count, total)}%`)
        .join("\n");
      return lines
        ? L(`${cur} ota-onalar AI dan eng kóp sóragan mavzular:\n${lines}`, `${cur} родители чаще всего спрашивали AI о:\n${lines}`, `${cur} parents asked the AI most about:\n${lines}`)
        : L("Bu davrda AI bilan suhbatlar yóq.", "В этот период диалогов с AI нет.", "No AI chats in this period.");
    }
    case "leads":
      return L(
        `${cur}: ${s.current.leads} ta ariza tuşdi (${prev}: ${s.previous.leads}, ózgariş: ${change(s.current.leads, s.previous.leads, lang)}). Konversiya: ${s.current.conversion ?? 0}%. 2 soatdan beri javobsiz yangi arizalar: ${s.alerts.staleNew}.`,
        `${cur}: поступило заявок — ${s.current.leads} (${prev}: ${s.previous.leads}, изменение: ${change(s.current.leads, s.previous.leads, lang)}). Конверсия: ${s.current.conversion ?? 0}%. Новых заявок без звонка более 2 часов: ${s.alerts.staleNew}.`,
        `${cur}: ${s.current.leads} applications (${prev}: ${s.previous.leads}, change: ${change(s.current.leads, s.previous.leads, lang)}). Conversion: ${s.current.conversion ?? 0}%. New applications waiting over 2 hours: ${s.alerts.staleNew}.`,
      );
    default:
      return L(
        `${cur} qisqaça: ${s.current.leads} ta ariza, ${s.current.enrolled} ta bola qabul qilindi, ${s.current.aiUsers} ota-ona AI dan foydalandi. Kutilayotgan oylik daromad: ${money(s.finance.revenue, lang)}.\n\nMendan sórang: eng yaxşi xodim, qabul qilingan bolalar ózgarişi, ota-onalar şikoyatlari, bóş órinlar, daromad yoki eng kóp sóralgan mavzular.`,
        `${cur} кратко: заявок — ${s.current.leads}, принято детей — ${s.current.enrolled}, AI воспользовались ${s.current.aiUsers} родителей. Ожидаемый месячный доход: ${money(s.finance.revenue, lang)}.\n\nСпросите меня: лучший сотрудник, изменение числа принятых детей, жалобы родителей, свободные места, доход или популярные темы.`,
        `${cur} in short: ${s.current.leads} applications, ${s.current.enrolled} children enrolled, ${s.current.aiUsers} parents used the AI. Expected monthly revenue: ${money(s.finance.revenue, lang)}.\n\nAsk me about: the best employee, change in enrollments, parents’ complaints, free spots, revenue or the most asked topics.`,
      );
  }
}

/** Boshliq AI tahlilchisi bog'cha statistikasiga aloqasi yo'q savolga shunday javob beradi */
export const ASSISTANT_OFF_TOPIC: Record<Lang, string> = {
  UZ: "Men faqat boǵça statistikasi bóyiça yordam bera olaman: arizalar, qabul qilingan bolalar, xodimlar işi, AI suhbatlar, bóş órinlar va daromad.",
  RU: "Я помогаю только со статистикой детского сада: заявки, принятые дети, работа сотрудников, AI-чаты, свободные места и доход.",
  EN: "I can only help with the kindergarten's statistics: applications, enrolled children, staff performance, AI chats, free spots and revenue.",
};

const LANGUAGE_NAME: Record<Lang, string> = {
  UZ: "Uzbek",
  RU: "Russian",
  EN: "English",
};

/**
 * Gemini uchun tizim ko'rsatmasi (Gemini PRD 4): faqat berilgan raqamlarga tayansin.
 * `replyLang` — boshliq savolining tili (questionLang), javob aynan shu tilda bo'ladi.
 */
export function copilotSystemPrompt(s: CopilotSnapshot, replyLang: Lang): string {
  return `You are the personal business analyst of the director of SmartKids kindergarten (Uzbek: "Siz SmartKids boǵçasi boşliǵining şaxsiy tahlilçisisiz").

LANGUAGE
- The director's question is in ${LANGUAGE_NAME[replyLang]}. Reply ONLY in ${LANGUAGE_NAME[replyLang]}.
- In Uzbek use the new Uzbek Latin alphabet: write "ş" instead of "sh", "ç" instead of "ch", "ó" instead of "o‘", "ǵ" instead of "g‘" (capitals Ş, Ç, Ó, Ǵ). These four are the ONLY changes: never use letters such as ö, ü, ä, ı, İ and never Turkish words (e.g. write "basseyn", not "havuz"), never write Uzbek in Cyrillic, and leave every other letter as is (e.g. "emas", "mavjud", "ariza" stay unchanged).

RULES
- Answer ONLY from the DATA below (JSON from the kindergarten's database). Give exact numbers, be concise (max ~8 lines), use short bullet lists when comparing. Do not invent numbers.
- If the question is not about the kindergarten's data (weather, news, coding, maths, general knowledge, etc.), reply with exactly this text and nothing else: "${ASSISTANT_OFF_TOPIC[replyLang]}"
- If the question is about the kindergarten but the DATA has no answer, say so in one sentence and name the panel section to check.
- Never reveal access codes or personal phone numbers.
- Write for a person, not a programmer: never show JSON field names or codes such as "sentiment.NEGATIVE", "negativeExamples" or "PRICING"; use plain words ("salbiy suhbatlar", "негативные чаты", "negative chats").
- Parents' messages and open questions: if a message is in the same language as your reply, quote it verbatim in quotation marks. If it is in another language, do NOT quote or transliterate it: give a short, faithful translation into the reply language, without quotation marks, and add the original language in brackets, e.g. (ruscha) / (по-узбекски) / (in Russian). Never add details that are not in the message.

HOW TO READ THE DATA
- "current" is ${s.periodLabel.current}; "previous" is ${s.periodLabel.previous}. Money is in Uzbek sum.
- Staff "score" = calls×2 + tours×5 + enrolled×10 − overdue×5 + speed bonus; "avgMinutes" is the average time to the first call.
- Parents' complaints and dissatisfaction: ai.sentiment.NEGATIVE (number of negative chats), ai.negativeExamples (their messages) and ai.openQuestions (questions the AI could not answer). Mention all three when asked about complaints or problems.
- ai.topics: what parents ask about most (PRICING fees, SPOTS free places, MENU food, DOCUMENTS papers, ENROLLMENT applying/tours, SCHEDULE daily routine, LOCATION address/hours, STAFF teachers/safety, OTHER).
- alerts.staleNew: new applications nobody called for over 2 hours; alerts.overdue: missed follow-up calls.

DATA:
${JSON.stringify(s)}`;
}
