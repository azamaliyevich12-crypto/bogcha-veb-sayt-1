import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { isStepCount, streamText, tool } from "ai";
import { z } from "zod";
import { parseAgeYears } from "./age";
import { safeTextStream } from "./ai-stream";
import { geminiModelId } from "./gemini";
import { mentionedGenders } from "./gender";
import {
  AI_BUSY_REPLY,
  LEAD_SAVED_REPLY,
  buildSystemPrompt,
  detectLangStrict,
  fallbackAnswer,
  type ChatChannel,
  type Knowledge,
} from "./knowledge";
import { createLead, findDuplicateLead } from "./leads";
import type { Lang } from "./locale";
import { isValidUzPhone, phoneDigits } from "./phone";
import { prisma } from "./prisma";
import { newUzbekLatinStream, toNewUzbekLatin } from "./uz-alphabet";
import { CHILD_GENDERS } from "./validation";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type AdvisorRequest = {
  /** Suhbat tarixi; oxirgi xabar ota-onaniki */
  messages: ChatTurn[];
  /** Saytda yoki botda tanlangan til */
  siteLang: Lang;
  knowledge: Knowledge;
  sessionId?: string | null;
  channel?: ChatChannel;
  telegramUsername?: string;
};

/**
 * AI maslahatchi: sayt chati (/api/chat) va Telegram bot uchun yagona mantiq —
 * bir xil qoidalar, bir xil ma'lumotlar, bir xil ariza vositasi (Telegram bot PRD 2).
 * Suhbat bazaga yoziladi; javob tugagach analyzeChatSession(sessionId) ni chaqiruvchi ishga tushiradi.
 */
export async function askAdvisor({
  messages,
  siteLang,
  knowledge,
  sessionId,
  channel = "web",
  telegramUsername,
}: AdvisorRequest): Promise<{ sessionId: string; stream: ReadableStream<string> }> {
  const telegram = channel === "telegram";
  const last = messages[messages.length - 1];
  // Javob tili: ota-onaning tili aniq ko'ringan oxirgi xabari bo'yicha (faqat raqam yozilsa ham til saqlanadi)
  const messageLang =
    messages
      .filter((m) => m.role === "user")
      .reverse()
      .map((m) => detectLangStrict(m.content))
      .find((l) => l !== null) ?? siteLang;

  // Suhbat tarixini saqlaymiz (Admin panelda tahlil qilish uchun).
  const session =
    (sessionId &&
      (await prisma.chatSession.findUnique({ where: { id: sessionId }, select: { id: true } }))) ||
    (await prisma.chatSession.create({ data: { language: siteLang }, select: { id: true } }));
  await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "USER", content: last.content, language: messageLang },
  });

  const saveAnswer = (content: string, language: Lang) =>
    prisma.chatMessage
      .create({ data: { sessionId: session.id, role: "ASSISTANT", content, language } })
      .catch((err) => console.error("Chat javobi saqlanmadi:", err));

  // GEMINI_API_KEY yo'q bo'lsa — bilimlar bazasidan oddiy qidiruv.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const answer = fallbackAnswer(knowledge, last.content, messageLang);
    await saveAnswer(answer.text, answer.lang);
    return { sessionId: session.id, stream: simulateStream(answer.text) };
  }

  const uzbekReply = messageLang === "UZ";
  // Shu so'rovda chat orqali yaratilgan ariza (javob uzilsa ham raqami aytiladi)
  let createdTicket: string | null = null;
  const google = createGoogleGenerativeAI({ apiKey });
  const result = streamText({
    model: google(geminiModelId()),
    instructions: buildSystemPrompt(knowledge, siteLang, channel),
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
          childGender: z.enum(CHILD_GENDERS).describe("BOY or GIRL, only as the parent stated it; never guess it from the name (required)"),
          parentName: z.string().min(2).describe("Name of the parent who applies (required)"),
          preferredLanguage: z.enum(["UZ", "RU", "EN"]).describe("Language the parent is writing in"),
          type: z
            .enum(["ENROLLMENT", "TOUR"])
            .optional()
            .describe("ENROLLMENT (default) to apply for a place, TOUR to book a free visit"),
          telegramUsername: z.string().optional().describe("Optional Telegram username"),
          notes: z.string().max(500).optional().describe("Optional notes: allergies, preferred tour time, etc."),
        }),
        execute: async (input) => {
          if (!isValidUzPhone(input.phone)) {
            // "90 123 45 67" ham qabul qilinadi — createLead uni +998 ko'rinishiga keltiradi
            return { ok: false, error: "Invalid phone number. Ask the parent for a valid +998 XX XXX XX XX number." };
          }
          if (input.childFullName.trim().split(/\s+/).length < 2) {
            return { ok: false, error: "The child's last name is missing. Ask the parent for it." };
          }
          // Model jinsni ismga qarab taxmin qilmasin: ota-ona buni o'zi yozgan bo'lishi kerak
          if (!messages.some((m) => m.role === "user" && mentionedGenders(m.content).has(input.childGender))) {
            return { ok: false, error: "The parent has not said whether the child is a boy or a girl. Ask them." };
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
          // Bot: ariza tugmali so'rovnoma yoki oldingi suhbat orqali ham tushgan bo'lishi mumkin
          if (telegram) {
            const duplicate = await findDuplicateLead(input);
            if (duplicate?.ticketNumber) {
              createdTicket = duplicate.ticketNumber;
              return { ok: true, ticketNumber: duplicate.ticketNumber, alreadySaved: true };
            }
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
              childGender: input.childGender,
              telegramUsername: input.telegramUsername || telegramUsername,
              childAge: ageYears,
              notes: notes || undefined,
              preferredLanguage: input.preferredLanguage,
              source: telegram ? "TELEGRAM_BOT" : "AI_CHAT",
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
  const stream = uzbekReply ? text.pipeThrough(newUzbekLatinStream()) : text;
  return { sessionId: session.id, stream };
}

/** Fallback javobni ham AI kabi bo'lak-bo'lak yuboramiz. */
function simulateStream(text: string): ReadableStream<string> {
  const chunks = text.match(/\S+\s*/g) ?? [text];
  let i = 0;
  return new ReadableStream({
    async pull(controller) {
      if (i >= chunks.length) return controller.close();
      controller.enqueue(chunks.slice(i, i + 2).join(""));
      i += 2;
      await new Promise((r) => setTimeout(r, 25));
    },
  });
}
