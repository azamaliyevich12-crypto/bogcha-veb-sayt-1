import "server-only";
import { io } from "next/cache";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { STALE_MS } from "./stats";

/** Salbiy suhbatlar qancha vaqt davomida ogohlantirish sifatida ko'rinadi */
const NEGATIVE_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * Avtomatik ogohlantirishlar (boshliq PRD 3.4):
 * 2 soatdan beri qo'ng'iroqsiz yangi arizalar, muddati o'tgan qayta qo'ng'iroqlar va norozi ota-onalar.
 */
export const getAlerts = cache(async () => {
  await io();
  const now = new Date();
  const staleBefore = new Date(now.getTime() - STALE_MS);
  const staleNewWhere = { status: "NEW" as const, createdAt: { lt: staleBefore } };
  const overdueWhere = {
    status: { in: ["CALLED" as const, "NO_ANSWER" as const, "SCHEDULED" as const] },
    nextCallAt: { lt: staleBefore },
  };
  const negativeWhere = { sentiment: "NEGATIVE" as const, createdAt: { gte: new Date(now.getTime() - NEGATIVE_WINDOW_MS) } };

  const [staleNewCount, staleNew, overdueCount, overdue, negativeCount, negative] = await Promise.all([
    prisma.lead.count({ where: staleNewWhere }),
    prisma.lead.findMany({
      where: staleNewWhere,
      orderBy: { createdAt: "asc" },
      take: 5,
      select: { id: true, ticketNumber: true, childFullName: true, phone: true, createdAt: true },
    }),
    prisma.lead.count({ where: overdueWhere }),
    prisma.lead.findMany({
      where: overdueWhere,
      orderBy: { nextCallAt: "asc" },
      take: 5,
      select: { id: true, ticketNumber: true, childFullName: true, nextCallAt: true, assignedAdmin: { select: { label: true } } },
    }),
    prisma.chatSession.count({ where: negativeWhere }),
    prisma.chatSession.findMany({
      where: negativeWhere,
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        createdAt: true,
        topic: true,
        messages: { where: { role: "USER" }, orderBy: { createdAt: "desc" }, take: 1, select: { content: true } },
      },
    }),
  ]);

  return {
    now,
    staleNewCount,
    staleNew,
    overdueCount,
    overdue,
    negativeCount,
    negative: negative.map((n) => ({ id: n.id, createdAt: n.createdAt, topic: n.topic, lastMessage: n.messages[0]?.content ?? "" })),
    total: staleNewCount + overdueCount + negativeCount,
  };
});
