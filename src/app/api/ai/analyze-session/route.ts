import { z } from "zod";
import { adminOrUnauthorized } from "@/lib/admin/session";
import { analyzeChatSession } from "@/lib/director/chat-analysis-server";

const bodySchema = z.object({ sessionId: z.string().min(1).max(40) });

/**
 * POST /api/ai/analyze-session — suhbatni qayta tahlil qilish (Gemini PRD 5).
 * Odatda chat javobidan keyin avtomatik (fon rejimida) ishlaydi; bu endpoint admin/boshliq
 * qo'lda qayta tahlil qilishi uchun. Begona odam Gemini limitini sarflamasligi uchun faqat kirganlarga.
 */
export async function POST(request: Request) {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "form" }, { status: 400 });

  const result = await analyzeChatSession(parsed.data.sessionId);
  if (!result) return Response.json({ error: "notFound" }, { status: 404 });
  return Response.json({
    sentiment: result.sentiment,
    topic: result.topic,
    unanswered: !result.isResolved,
    openQuestion: result.openQuestion,
  });
}
