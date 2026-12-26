import type { Update } from "grammy/types";
import { Prisma } from "@/generated/prisma/client";
import type { Lang } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { draftSchema, type Draft } from "./enroll";

/** Bosqich: ariza so'rovnomasi (EnrollStep), "status" — ariza raqami kutilyapti, null — oddiy holat */
export type BotUser = { telegramId: string; language: Lang | null; step: string | null; draft: Draft; chatSessionId: string | null };

export async function getUser(telegramId: string): Promise<BotUser> {
  const row = await prisma.telegramUser.upsert({ where: { telegramId }, create: { telegramId }, update: {} });
  const draft = draftSchema.safeParse(row.draft ?? {});
  return {
    telegramId,
    language: row.language,
    step: row.step,
    draft: draft.success ? draft.data : {},
    chatSessionId: row.chatSessionId,
  };
}

export async function setLanguage(telegramId: string, language: Lang) {
  await prisma.telegramUser.update({ where: { telegramId }, data: { language } });
}

export async function setStep(telegramId: string, step: string | null, draft?: Draft) {
  await prisma.telegramUser.update({
    where: { telegramId },
    data: { step, draft: draft && step ? draft : Prisma.DbNull },
  });
}

export async function setChatSession(telegramId: string, chatSessionId: string) {
  await prisma.telegramUser.update({ where: { telegramId }, data: { chatSessionId } });
}

/**
 * Webhook: javob kechiksa, Telegram o'sha xabarni qayta yuboradi. Birinchi kelganida true,
 * takrorida false — bitta savolga ikki marta javob berilmaydi, ariza ikki marta saqlanmaydi.
 */
export async function claimUpdate(update: Update): Promise<boolean> {
  const chat = (update.message ?? update.callback_query?.message)?.chat;
  if (chat?.type !== "private") return true; // guruhda faqat /id bor, takrori zararsiz
  const telegramId = String(chat.id);
  const lastUpdateId = BigInt(update.update_id);
  await prisma.telegramUser.upsert({ where: { telegramId }, create: { telegramId }, update: {} });
  // Raqamlar vaqti-vaqti bilan qaytadan boshlanadi, shuning uchun "katta-kichik" emas, tenglik tekshiriladi
  const { count } = await prisma.telegramUser.updateMany({
    where: { telegramId, OR: [{ lastUpdateId: null }, { lastUpdateId: { not: lastUpdateId } }] },
    data: { lastUpdateId },
  });
  return count === 1;
}
