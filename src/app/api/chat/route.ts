import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { isStepCount, streamText, tool } from "ai";
import { after } from "next/server";
import { z } from "zod";
import { parseAgeYears } from "@/lib/age";
import { safeTextStream } from "@/lib/ai-stream";
import { geminiModelId } from "@/lib/gemini";
import { AI_BUSY_REPLY, LEAD_SAVED_REPLY, buildSystemPrompt, detectLangStrict, fallbackAnswer, getKnowledge } from "@/lib/knowledge";
import { analyzeChatSession } from "@/lib/director/chat-analysis-server";
import { createLead } from "@/lib/leads";
import { toLang, type Lang } from "@/lib/locale";
import { isValidUzPhone, phoneDigits } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { newUzbekLatinStream, toNewUzbekLatin } from "@/lib/uz-alphabet";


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
  const siteLang = toLang(locale);
  const last = messages[messages.length - 1];
  if (last.role !== "user") return new Response("Last message must be from the user", { status: 400 });

  const knowledge = await getKnowledge();
  // Javob tili: ota-onaning tili aniq ko'ringan oxirgi xabari bo'yicha (faqat raqam yozilsa ham til saqlanadi)
  const messageLang =
    messages
      .filter((m) => m.role === "user")
      .reverse()
      .map((m) => detectLangStrict(m.content))
      .find((l) => l !== null) ?? siteLang;

  // Suhbat tarixini saqlaymiz (Admin panelda tahlil qilish uchun).
  const session =
    (parsed.data.sessionId &&
      (await prisma.chatSession.findUnique({ where: { id: parsed.data.sessionId }, select: { id: true } }))) ||
    (await prisma.chatSession.create({ data: { language: siteLang }, select: { id: true } }));
  await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "USER", content: last.content, language: messageLang },
  });

  const saveAnswer = (content: string, language: Lang) =>
    prisma.chatMessage
      .create({ data: { sessionId: session.id, role: "ASSISTANT", content, language } })
      .catch((err) => console.error("Chat javobi saqlanmadi:", err));

  const headers = { [SESSION_HEADER]: session.id, "Cache-Control": "no-store" };
  // Boshliq paneli: javob yuborilgach suhbat kayfiyati va mavzusi qayta tahlil qilinadi
  after(() => analyzeChatSession(session.id));

  // GEMINI_API_KEY yo'q bo'lsa — bilimlar bazasidan oddiy qidiruv.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const answer = fallbackAnswer(knowledge, last.content, messageLang);
    await saveAnswer(answer.text, answer.lang);
    return new Response(simulateStream(answer.text), {
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const uzbekReply = messageLang === "UZ";
  // Shu so'rovda chat orqali yaratilgan ariza (javob uzilsa ham raqami aytiladi)
  let createdTicket: string | null = null;
  const google = createGoogleGenerativeAI({ apiKey });
  const result = streamText({
    model: google(geminiModelId()),
    instructions: buildSystemPrompt(knowledge, siteLang),
    messages: messages.slice(-20),
    temperature: 0.3,
    maxOutputTokens: 600,
    stopWhen: isStepCount(4),
    tools: {
      // Gemini PRD 3.2: chat ichida ro'yxatga olish
      create_lead: tool({
        description:
          "Save an enrollment application (or a free tour booking) for the kindergarten. Call ONLY after the parent replied 'yes' to your summary of the details in a previous message, never in the same reply where you first receive them. Call it once per child. Returns the application ID (#SK-xxxx).",
        inputSchema: z.object({
          childFullName: z.string().min(3).describe("Child's first and last name (required)"),
          phone: z.string().describe("Parent's phone number, Uzbek format, e.g. +998 90 123 45 67 (required)"),
          address: z.string().min(3).describe("Home address: district, mahalla or street (required)"),
          childAge: z.string().min(1).max(40).describe('Child\'s age as the parent said it, e.g. "4", "1.5 years", "18 months" (required)'),
          preferredLanguage: z.enum(["UZ", "RU", "EN"]).describe("Language the parent is writing in"),
          type: z
            .enum(["ENROLLMENT", "TOUR"])
            .optional()
            .describe("ENROLLMENT (default) to apply for a place, TOUR to book a free visit"),
          parentName: z.string().optional().describe("Optional parent's name"),
          telegramUsername: z.string().optional().describe("Optional Telegram username"),
          notes: z.string().max(500).optional().describe("Optional notes: allergies, preferred tour time, etc."),
        }),
        execute: async (input) => {
          if (!isValidUzPhone(input.phone)) {
            // "90 123 45 67" ham qabul qilinadi — createLead uni +998 ko'rinishiga keltiradi
            return { ok: false, error: "Invalid phone number. Ask the parent for a valid +998 XX XXX XX XX number." };
          }
          // Bitta suhbatda xuddi shu bola uchun ikkinchi ariza yaratilmaydi (model vositani qayta chaqirsa)
          const previous = await prisma.chatSession.findUnique({
            where: { id: session.id },
            select: { lead: { select: { ticketNumber: true, phone: true, childFullName: true } } },
          });
          const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
          if (
            previous?.lead?.ticketNumber &&
            phoneDigits(previous.lead.phone) === phoneDigits(input.phone) &&
            same(previous.lead.childFullName, input.childFullName)
          ) {
            createdTicket = previous.lead.ticketNumber;
            return { ok: true, ticketNumber: previous.lead.ticketNumber, alreadySaved: true };
          }
          const ageYears = parseAgeYears(input.childAge);
          // Yosh tushunilmasa ham ariza yo'qolmaydi: asl matn izohga yoziladi
          const notes = [input.notes, ageYears == null ? `Yoşi: ${input.childAge}` : null].filter(Boolean).join("\n");
          try {
            const lead = await createLead({
              type: input.type ?? "ENROLLMENT",
              childFullName: input.childFullName,
              phone: input.phone,
              address: input.address,
              parentName: input.parentName,
              telegramUsername: input.telegramUsername,
              childAge: ageYears,
              notes: notes || undefined,
              preferredLanguage: input.preferredLanguage,
              source: "AI_CHAT",
              chatSessionId: session.id,
            });
            createdTicket = lead.ticketNumber;
            return { ok: true, ticketNumber: lead.ticketNumber };
          } catch (err) {
            console.error("AI chat arizasi saqlanmadi:", err);
            return { ok: false, error: "Could not save the application." };
          }
        },
      }),
    },
    onEnd: async (event) => {
      const text = event.steps
        .map((s) => s.text)
        .filter(Boolean)
        .join("\n")
        .trim();
      if (text) await saveAnswer(uzbekReply ? toNewUzbekLatin(text) : text, messageLang);
    },
    onError: ({ error }) => console.error("AI chat xatosi:", error),
  });

  // Gemini xato bersa (429, tarmoq) — ota-onaga tushunarli xabar (Gemini PRD 6)
  const busy = AI_BUSY_REPLY[messageLang].replace("{phone}", knowledge.settings.phonePrimary);
  const fallback = () =>
    createdTicket ? LEAD_SAVED_REPLY[messageLang].replace("{ticket}", createdTicket) : busy;
  const text = safeTextStream(result.fullStream, fallback, (reply, partial) =>
    saveAnswer(partial.trim() ? `${uzbekReply ? toNewUzbekLatin(partial) : partial}\n\n${reply}` : reply, messageLang),
  );
  // O'zbekcha javoblar har doim yangi alifboda bo'lishi shart (PRD) — model eski yozuvni ishlatsa ham tuzatamiz
  const body = uzbekReply ? text.pipeThrough(newUzbekLatinStream()) : text;
  return new Response(body.pipeThrough(new TextEncoderStream()), {
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
}

/** Fallback javobni ham AI kabi bo'lak-bo'lak yuboramiz. */
function simulateStream(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const chunks = text.match(/\S+\s*/g) ?? [text];
  let i = 0;
  return new ReadableStream({
    async pull(controller) {
      if (i >= chunks.length) return controller.close();
      controller.enqueue(encoder.encode(chunks.slice(i, i + 2).join("")));
      i += 2;
      await new Promise((r) => setTimeout(r, 25));
    },
  });
}
