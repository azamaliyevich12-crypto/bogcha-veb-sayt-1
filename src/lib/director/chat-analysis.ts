/**
 * Ota-onalar va AI suhbatlari tahlili (boshliq PRD 3.3): kayfiyat, mavzu, javobsiz savol.
 * GEMINI_API_KEY bo'lsa — Gemini, bo'lmasa yoki xato bo'lsa — kalit so'zlar bo'yicha.
 */
import { isNoAnswerReply, normalizeText } from "@/lib/knowledge";

export const TOPICS = ["PRICING", "SPOTS", "MENU", "DOCUMENTS", "ENROLLMENT", "SCHEDULE", "LOCATION", "STAFF", "OTHER"] as const;
export type Topic = (typeof TOPICS)[number];
export const SENTIMENTS = ["POSITIVE", "NEUTRAL", "NEGATIVE"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export type ChatLine = { role: "USER" | "ASSISTANT"; content: string };
export type ChatAnalysis = { sentiment: Sentiment; topic: Topic; isResolved: boolean; openQuestion: string | null };

// Matn normalizeText'dan o'tgan: kichik harf, eski lotin yozuvi ("sh", "o'"), ё → е.
// Kirill harflari uchun \b ishlamaydi, shuning uchun so'z o'zaklari qidiriladi.
const TOPIC_PATTERNS: Record<Exclude<Topic, "OTHER">, RegExp> = {
  PRICING: /(narx|to'?lov|pul|so'm|chegirma|цен|стоим|оплат|плат[аиы]|скидк|сколько стоит|fee|price|cost|pay|discount|tuition)/g,
  SPOTS: /(bo'sh o'rin|o'rin|joy bor|joy qol|мест[оа]?|свободн|spot|vacanc|availab|places?\b)/g,
  MENU: /(menyu|ovqat|taom|nonushta|tushlik|allergi|меню|питан|кормят|завтрак|обед|аллерг|menu|meal|food|breakfast|lunch|allerg)/g,
  DOCUMENTS: /(hujjat|guvohnoma|tibbiy karta|spravka|документ|справк|свидетельств|медкарт|document|certificate|paperwork)/g,
  ENROLLMENT: /(yozil|yozdir|ro'?yxat|ariza|qabul|ekskursiya|записат|запис|заявк|поступ|экскурс|enrol|sign up|register|apply|tour|visit)/g,
  SCHEDULE: /(kun tartib|tartib|uyqu|uxla|sayr|mashg'?ulot|dars|режим|распоряд|прогулк|заняти|schedule|routine|nap|sleep|lesson|activit)/g,
  LOCATION: /(manzil|qayerda|mo'ljal|ish vaqt|soat nech|адрес|где наход|ориентир|время работ|часы работ|address|where|location|opening hours|open)/g,
  STAFF: /(tarbiyachi|o'qituvchi|pedagog|xavfsiz|kamera|hamshira|shifokor|psixolog|logoped|воспитат|педагог|учител|безопас|камер|медсестр|врач|психолог|логопед|teacher|staff|safe|camera|nurse|doctor|psycholog)/g,
};

const NEGATIVE =
  /(qimmat|yomon|norozi|afsus|tushunmad|javob bermad|foydasiz|shikoyat|uzoq kut|joy yo'q|o'rin yo'q|дорог|плох|ужас|недовол|жаль|бесполез|не понял|не ответ|жалоб|разочар|нет мест|expensive|too much|bad|terrible|awful|disappoint|useless|not helpful|complain|annoy|no spots)/g;
const POSITIVE =
  /(rahmat|raxmat|tashakkur|zo'r|ajoyib|yoqdi|a'lo|ofarin|спасибо|благодар|отлично|супер|класс|прекрасн|замечат|понравил|thank|great|perfect|awesome|excellent|wonderful|helpful|love it)/g;

const count = (re: RegExp, text: string) => text.match(re)?.length ?? 0;

export function classifyTopic(userTexts: string[]): Topic {
  const text = normalizeText(userTexts.join(" \n "));
  let best: Topic = "OTHER";
  let bestScore = 0;
  for (const topic of TOPICS) {
    if (topic === "OTHER") continue;
    const score = count(TOPIC_PATTERNS[topic], text);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

export function classifySentiment(userTexts: string[], unresolved: boolean): Sentiment {
  const text = normalizeText(userTexts.join(" \n "));
  const neg = count(NEGATIVE, text);
  const pos = count(POSITIVE, text);
  if (neg > pos) return "NEGATIVE";
  if (pos > neg) return "POSITIVE";
  // Teng bo'lsa: AI javob bera olmagan suhbatdagi norozilik ustun turadi
  return unresolved && neg > 0 ? "NEGATIVE" : "NEUTRAL";
}

/** AI javob bera olmagan oxirgi savol */
export function findOpenQuestion(lines: ChatLine[]): string | null {
  let open: string | null = null;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.role === "ASSISTANT" && isNoAnswerReply(line.content) && lines[i - 1].role === "USER") {
      open = lines[i - 1].content.slice(0, 500);
    }
  }
  return open;
}

/** Kalit so'zlar bo'yicha tahlil (Gemini kalitisiz ham ishlaydi) */
export function analyzeHeuristic(lines: ChatLine[]): ChatAnalysis {
  const userTexts = lines.filter((l) => l.role === "USER").map((l) => l.content);
  const openQuestion = findOpenQuestion(lines);
  return {
    topic: classifyTopic(userTexts),
    sentiment: classifySentiment(userTexts, openQuestion !== null),
    isResolved: openQuestion === null,
    openQuestion,
  };
}
