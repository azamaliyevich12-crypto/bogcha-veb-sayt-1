import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { analyzePendingSessions } from "./chat-analysis-server";
import { TOPICS, type Topic } from "./chat-analysis";
import type { Range } from "./period";
import { countBuckets } from "./stats";

const HAS_USER_MESSAGE = Prisma.sql`AND EXISTS (SELECT 1 FROM "ChatMessage" m WHERE m."sessionId" = "ChatSession".id AND m.role = 'USER')`;

/** Ota-onalar va AI munosabati statistikasi (boshliq PRD 3.3, 1-qism) */
export async function getAiStats(range: Range, now: Date, { backfill = true } = {}) {
  // Panel ishga tushishidan oldingi suhbatlar ham tahlil qilinsin (har safar ko'pi bilan 25 ta)
  if (backfill) await analyzePendingSessions(25);

  const where: Prisma.ChatSessionWhereInput = {
    createdAt: { gte: range.from, lt: range.to },
    messages: { some: { role: "USER" } },
  };
  const [sessions, messages, sentimentRows, topicRows, langRows, converted, openCount, open, conversions, activity, pending] =
    await Promise.all([
      prisma.chatSession.count({ where }),
      prisma.chatMessage.count({ where: { role: "USER", createdAt: { gte: range.from, lt: range.to } } }),
      prisma.chatSession.groupBy({ by: ["sentiment"], where, _count: { _all: true } }),
      prisma.chatSession.groupBy({ by: ["topic"], where, _count: { _all: true } }),
      prisma.chatSession.groupBy({ by: ["language"], where, _count: { _all: true } }),
      prisma.chatSession.count({ where: { ...where, leadId: { not: null } } }),
      prisma.chatSession.count({ where: { ...where, isResolved: false, openQuestion: { not: null } } }),
      prisma.chatSession.findMany({
        where: { ...where, isResolved: false, openQuestion: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, openQuestion: true, language: true, createdAt: true, sentiment: true },
      }),
      prisma.chatSession.findMany({
        where: { ...where, leadId: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, createdAt: true, lead: { select: { ticketNumber: true, childFullName: true, status: true } } },
      }),
      countBuckets("ChatSession", range, now, HAS_USER_MESSAGE),
      prisma.chatSession.count({ where: { ...where, analyzedAt: null } }),
    ]);

  const sentiment = { POSITIVE: 0, NEUTRAL: 0, NEGATIVE: 0 };
  for (const r of sentimentRows) if (r.sentiment) sentiment[r.sentiment] = r._count._all;
  const topics = Object.fromEntries(TOPICS.map((t) => [t, 0])) as Record<Topic, number>;
  for (const r of topicRows) {
    const key = (TOPICS as readonly string[]).includes(r.topic ?? "") ? (r.topic as Topic) : "OTHER";
    if (r.topic) topics[key] += r._count._all;
  }
  const languages = { UZ: 0, RU: 0, EN: 0 };
  for (const r of langRows) languages[r.language] = r._count._all;

  return {
    sessions,
    messages,
    sentiment,
    topics: TOPICS.map((t) => ({ topic: t, count: topics[t] }))
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count),
    languages,
    converted,
    openCount,
    open,
    conversions,
    activity,
    pending,
  };
}

export type AiStats = Awaited<ReturnType<typeof getAiStats>>;
