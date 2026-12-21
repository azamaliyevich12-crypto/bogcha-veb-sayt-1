import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import { io } from "next/cache";
import { z } from "zod";
import { getAdminLocale } from "@/lib/admin/i18n";
import { safeTextStream } from "@/lib/ai-stream";
import { geminiModelId } from "@/lib/gemini";
import { toLang, toLocale, type Lang } from "@/lib/locale";
import { rateLimit } from "@/lib/rate-limit";
import { newUzbekLatinStream } from "@/lib/uz-alphabet";
import { directorOrError } from "./auth";
import { copilotFallback, copilotSystemPrompt, questionLang } from "./copilot";
import { buildSnapshot } from "./snapshot";


const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(30),
});

/** Gemini xato bersa (Gemini PRD 6) */
const ASSISTANT_BUSY: Record<Lang, string> = {
  UZ: "Hozirça AI tahlilçi band. Iltimos, birozdan sóng qayta urinib kóring — raqamlarni panel bólimlarida ham kóriş mumkin.",
  RU: "Сейчас AI-аналитик занят. Попробуйте чуть позже — цифры также доступны в разделах панели.",
  EN: "The AI analyst is busy right now. Please try again in a moment — the numbers are also in the panel sections.",
};

/**
 * Boshliqning shaxsiy AI tahlilchisi (Gemini PRD 4): faqat SUPER_ADMIN,
 * joriy oyning real statistikasi JSON ko'rinishida Gemini'ga beriladi, javob matn oqimi.
 */
export async function handleDirectorAssistant(request: Request): Promise<Response> {
  const director = await directorOrError();
  if (director instanceof Response) return director;
  if (!rateLimit(`copilot:${director.id}`, 30, 60_000)) return Response.json({ error: "tooMany" }, { status: 429 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "form" }, { status: 400 });
  const { messages } = parsed.data;
  const last = messages[messages.length - 1];
  if (last.role !== "user") return Response.json({ error: "form" }, { status: 400 });

  const locale = await getAdminLocale();
  await io();
  const lang = questionLang(last.content, toLang(locale));
  // Ma'lumotlar savol tilida: guruh nomlari va davrlar Gemini'ga tayyor tarjimada beriladi
  const snapshot = await buildSnapshot(toLocale(lang), new Date());
  const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(copilotFallback(last.content, snapshot, toLang(locale)), { headers });
  }

  const google = createGoogleGenerativeAI({ apiKey });
  const result = streamText({
    model: google(geminiModelId()),
    instructions: copilotSystemPrompt(snapshot, lang),
    messages: messages.slice(-12),
    temperature: 0.2,
    maxOutputTokens: 700,
    onError: ({ error }) => console.error("Boshliq AI tahlilchisi xatosi:", error),
  });
  const text = safeTextStream(result.fullStream, ASSISTANT_BUSY[lang]);
  // O'zbekcha javoblar yangi alifboda bo'lishi shart
  const body = lang === "UZ" ? text.pipeThrough(newUzbekLatinStream()) : text;
  return new Response(body.pipeThrough(new TextEncoderStream()), { headers });
}
