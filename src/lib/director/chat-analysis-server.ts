import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { analyzeHeuristic, SENTIMENTS, TOPICS, type ChatAnalysis, type ChatLine } from "./chat-analysis";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

const analysisSchema = z.object({
  sentiment: z.enum(SENTIMENTS).describe("Parent's attitude: POSITIVE (interested/grateful), NEUTRAL (just asking), NEGATIVE (unhappy about price, no spots or the AI answers)"),
  topic: z.enum(TOPICS).describe("Main topic of the parent's questions"),
  isResolved: z.boolean().describe("false if the assistant could not answer at least one real kindergarten question"),
  openQuestion: z.string().nullable().describe("The parent's question the assistant could not answer, verbatim; null if none"),
});

async function analyzeWithGemini(lines: ChatLine[], apiKey: string): Promise<ChatAnalysis> {
  const google = createGoogleGenerativeAI({ apiKey });
  const transcript = lines
    .slice(-30)
    .map((l) => `${l.role === "USER" ? "PARENT" : "ASSISTANT"}: ${l.content.slice(0, 800)}`)
    .join("\n");
  const { output } = await generateText({
    model: google(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL),
    output: Output.object({ schema: analysisSchema }),
    temperature: 0,
    instructions:
      "You analyse a chat between a parent and a kindergarten's AI assistant for the kindergarten director. Classify it strictly by the schema. Topics: PRICING fees/discounts, SPOTS available places, MENU food/allergies, DOCUMENTS required papers, ENROLLMENT applying/tours, SCHEDULE daily routine/lessons, LOCATION address/hours, STAFF teachers/safety/medical, OTHER anything else.",
    prompt: transcript,
  });
  return { ...output, openQuestion: output.openQuestion?.trim() || null };
}

/**
 * Bitta suhbatni tahlil qilib, natijani bazaga yozadi va qaytaradi.
 * Suhbat topilmasa yoki ota-ona hali yozmagan bo'lsa — null. Hech qachon xato tashlamaydi.
 */
export async function analyzeChatSession(sessionId: string): Promise<ChatAnalysis | null> {
  try {
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
      select: { role: true, content: true },
    });
    if (!messages.some((m) => m.role === "USER")) return null;
    const lines = messages.filter((m): m is ChatLine => m.role === "USER" || m.role === "ASSISTANT");

    let result = analyzeHeuristic(lines);
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        result = await analyzeWithGemini(lines, apiKey);
      } catch (err) {
        console.error("Gemini suhbat tahlili ishlamadi, kalit so'zlar ishlatildi:", err);
      }
    }
    await prisma.chatSession.update({
      where: { id: sessionId },
      data: { ...result, analyzedAt: new Date() },
    });
    return result;
  } catch (err) {
    console.error("Suhbat tahlil qilinmadi:", err);
    return null;
  }
}

/** Hali tahlil qilinmagan suhbatlar (masalan, panel ishga tushishidan oldingilar) */
export async function analyzePendingSessions(limit = 25): Promise<number> {
  const pending = await prisma.chatSession.findMany({
    where: { analyzedAt: null, messages: { some: { role: "USER" } } },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true },
  });
  // Gemini'ga bir vaqtda juda ko'p so'rov yubormaslik uchun 5 tadan
  for (let i = 0; i < pending.length; i += 5) {
    await Promise.all(pending.slice(i, i + 5).map((s) => analyzeChatSession(s.id)));
  }
  return pending.length;
}
