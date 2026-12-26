import { askAdvisor, type ChatTurn } from "@/lib/advisor";
import { runInBackground } from "@/lib/background";
import { analyzeChatSession } from "@/lib/director/chat-analysis-server";
import { loadKnowledge } from "@/lib/knowledge";
import type { Lang } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { setChatSession, type BotUser } from "./users";

/** Shuncha vaqt jim tursa, keyingi savol yangi suhbat hisoblanadi (boshliq panelidagi statistika uchun) */
const SESSION_IDLE_MS = 12 * 3_600_000;
const HISTORY_LIMIT = 19;

/** Oldingi suhbat davom etyaptimi: tarix saytdagi kabi umumiy bazadan olinadi */
async function loadHistory(sessionId: string | null, now: Date): Promise<{ sessionId: string | null; turns: ChatTurn[] }> {
  if (!sessionId) return { sessionId: null, turns: [] };
  const rows = await prisma.chatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    take: HISTORY_LIMIT,
    select: { role: true, content: true, createdAt: true },
  });
  if (!rows.length || now.getTime() - rows[0].createdAt.getTime() > SESSION_IDLE_MS) return { sessionId: null, turns: [] };
  const turns = rows.reverse().map((r): ChatTurn => ({ role: r.role === "USER" ? "user" : "assistant", content: r.content }));
  // Gemini suhbat foydalanuvchi xabaridan boshlanishini talab qiladi
  const first = turns.findIndex((t) => t.role === "user");
  return { sessionId, turns: first === -1 ? [] : turns.slice(first) };
}

/** Telegramda Markdown belgilari ko'rinib qolmasin (oddiy matn yuboramiz) */
export const plainAnswer = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^\s*\* /gm, "- ").trim();

/** Saytdagi AI maslahatchining o'zi (askAdvisor), javob to'liq matn ko'rinishida */
export async function answerQuestion(user: BotUser, question: string, siteLang: Lang, telegramUsername?: string): Promise<string> {
  const history = await loadHistory(user.chatSessionId, new Date());
  const { sessionId, stream } = await askAdvisor({
    messages: [...history.turns, { role: "user", content: question }],
    siteLang,
    knowledge: await loadKnowledge(),
    sessionId: history.sessionId,
    channel: "telegram",
    telegramUsername,
  });
  if (sessionId !== user.chatSessionId) await setChatSession(user.telegramId, sessionId);

  let answer = "";
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    answer += value;
  }
  // Boshliq paneli uchun kayfiyat tahlili — ota-onani kuttirmaydi (hech qachon xato tashlamaydi)
  runInBackground("Suhbat tahlili", analyzeChatSession(sessionId));
  return plainAnswer(answer);
}
