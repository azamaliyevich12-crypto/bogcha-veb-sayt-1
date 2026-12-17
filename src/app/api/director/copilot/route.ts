import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import { io } from "next/cache";
import { z } from "zod";
import { getAdminLocale } from "@/lib/admin/i18n";
import { directorOrError } from "@/lib/director/auth";
import { copilotFallback, copilotSystemPrompt, questionLang } from "@/lib/director/copilot";
import { buildSnapshot } from "@/lib/director/snapshot";
import { toLang } from "@/lib/locale";
import { rateLimit } from "@/lib/rate-limit";
import { newUzbekLatinStream } from "@/lib/uz-alphabet";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(30),
});

/** POST /api/director/copilot — boshliqning AI biznes maslahatchisi (javob matn oqimi ko'rinishida) */
export async function POST(request: Request) {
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
  const snapshot = await buildSnapshot(locale, new Date());
  const lang = questionLang(last.content, toLang(locale));
  const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(copilotFallback(last.content, snapshot, toLang(locale)), { headers });
  }

  const google = createGoogleGenerativeAI({ apiKey });
  const result = streamText({
    model: google(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL),
    instructions: copilotSystemPrompt(snapshot, toLang(locale)),
    messages: messages.slice(-12),
    temperature: 0.2,
    maxOutputTokens: 700,
    onError: ({ error }) => console.error("Boshliq AI yordamchisi xatosi:", error),
  });
  // O'zbekcha javoblar yangi alifboda bo'lishi shart
  const body = lang === "UZ" ? result.textStream.pipeThrough(newUzbekLatinStream()) : result.textStream;
  return new Response(body.pipeThrough(new TextEncoderStream()), { headers });
}
