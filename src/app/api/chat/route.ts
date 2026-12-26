import { after } from "next/server";
import { z } from "zod";
import { askAdvisor } from "@/lib/advisor";
import { analyzeChatSession } from "@/lib/director/chat-analysis-server";
import { getKnowledge } from "@/lib/knowledge";
import { toLang } from "@/lib/locale";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(60),
  locale: z.enum(["uz", "ru", "en"]),
  sessionId: z.string().max(40).optional(),
});

const SESSION_HEADER = "X-Chat-Session-Id";
/** Gemini PRD 6: bitta IP dan daqiqasiga ko'pi bilan 10 ta xabar (tekin limitga tushmaslik uchun) */
const CHAT_RATE_LIMIT = 10;

/**
 * POST /api/chat — AI maslahatchi.
 * Javob oddiy matn oqimi (streaming) ko'rinishida qaytadi, sessiya ID esa X-Chat-Session-Id sarlavhasida.
 */
export async function POST(request: Request) {
  if (!rateLimit(`chat:${clientIp(request)}`, CHAT_RATE_LIMIT, 60_000)) {
    return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Bad request", { status: 400 });

  const { messages, locale } = parsed.data;
  const last = messages[messages.length - 1];
  if (last.role !== "user") return new Response("Last message must be from the user", { status: 400 });

  const { sessionId, stream } = await askAdvisor({
    messages,
    siteLang: toLang(locale),
    knowledge: await getKnowledge(),
    sessionId: parsed.data.sessionId,
  });
  // Boshliq paneli: javob yuborilgach suhbat kayfiyati va mavzusi qayta tahlil qilinadi
  after(() => analyzeChatSession(sessionId));

  return new Response(stream.pipeThrough(new TextEncoderStream()), {
    headers: {
      [SESSION_HEADER]: sessionId,
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
