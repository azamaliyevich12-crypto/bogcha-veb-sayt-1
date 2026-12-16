import "server-only";
import { prisma } from "./prisma";
import { phoneDigits, formatPhone } from "./phone";
import { ageInMonths, suggestGroup } from "./age";
import type { Lang } from "./locale";

export type CreateLeadInput = {
  type: "ENROLLMENT" | "TOUR";
  childFullName: string;
  phone: string;
  address: string;
  parentName?: string | null;
  telegramUsername?: string | null;
  childBirthDate?: Date | null;
  /** Yil, masalan 1.5 yoki 4. Tug'ilgan sana bo'lsa, shundan hisoblanadi. */
  childAge?: number | null;
  groupId?: string | null;
  preferredLanguage: Lang;
  notes?: string | null;
  source: "WEBSITE_FORM" | "AI_CHAT" | "TELEGRAM_BOT";
  chatSessionId?: string;
};

/** Yangi ariza yaratadi va noyob ariza raqamini (SK-1001, ...) qaytaradi. */
export async function createLead(input: CreateLeadInput) {
  const months =
    input.childBirthDate != null
      ? ageInMonths(input.childBirthDate)
      : input.childAge != null
        ? Math.round(input.childAge * 12)
        : null;

  // Guruh tanlanmagan bo'lsa (yoki noto'g'ri bo'lsa) — yoshiga qarab avtomatik.
  const groups = await prisma.ageGroup.findMany({
    where: { isActive: true },
    select: { id: true, minAgeMonths: true, maxAgeMonths: true },
  });
  let groupId = input.groupId && groups.some((g) => g.id === input.groupId) ? input.groupId : null;
  if (!groupId && months != null) groupId = suggestGroup(groups, months)?.id ?? null;

  const telegram = input.telegramUsername?.trim().replace(/^@/, "") || null;

  const lead = await prisma.$transaction(async (tx) => {
    const created = await tx.lead.create({
      data: {
        type: input.type,
        childFullName: input.childFullName.trim(),
        phone: formatPhone(phoneDigits(input.phone)),
        address: input.address.trim(),
        parentName: input.parentName?.trim() || null,
        telegramUsername: telegram ? `@${telegram}` : null,
        childBirthDate: input.childBirthDate ?? null,
        childAge: months != null ? Math.round((months / 12) * 10) / 10 : null,
        groupId,
        preferredLanguage: input.preferredLanguage,
        notes: input.notes?.trim() || null,
        source: input.source,
      },
    });
    const updated = await tx.lead.update({
      where: { id: created.id },
      data: { ticketNumber: `SK-${1000 + created.seq}` },
      include: { group: { select: { nameUz: true } } },
    });
    if (input.chatSessionId) {
      await tx.chatSession.updateMany({ where: { id: input.chatSessionId }, data: { leadId: created.id } });
    }
    return updated;
  });

  // Bildirishnoma ariza saqlanishini to'xtatib qo'ymasligi kerak.
  notifyNewLead(lead).catch((err) => console.error("Lead bildirishnomasi yuborilmadi:", err));

  return lead;
}

type LeadForNotify = Awaited<ReturnType<typeof prisma.lead.findFirstOrThrow>> & { group: { nameUz: string } | null };

/**
 * Keyingi bosqich (Telegram bot) uchun tayyor integratsiya:
 * - TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID bo'lsa, adminga xabar yuboriladi;
 * - LEAD_WEBHOOK_URL bo'lsa, ariza JSON ko'rinishida POST qilinadi.
 */
async function notifyNewLead(lead: LeadForNotify) {
  const tasks: Promise<unknown>[] = [];

  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    tasks.push(
      fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "lead.created", lead }),
      }),
    );
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (token && chatId) {
    const typeLabel = lead.type === "TOUR" ? "🗓 Ekskursiya" : "📝 Qabul";
    const sourceLabel = { WEBSITE_FORM: "Sayt formasi", AI_CHAT: "AI çat", TELEGRAM_BOT: "Telegram bot" }[lead.source];
    const text = [
      `🆕 Yangi ariza #${lead.ticketNumber}`,
      `${typeLabel} · ${sourceLabel} · ${lead.preferredLanguage}`,
      `🧒 ${lead.childFullName}${lead.childAge != null ? `, ${lead.childAge} yoş` : ""}`,
      `📞 ${lead.phone}${lead.telegramUsername ? ` · ${lead.telegramUsername}` : ""}`,
      `🏠 ${lead.address}`,
      lead.parentName ? `👤 ${lead.parentName}` : null,
      lead.group ? `👥 ${lead.group.nameUz}` : null,
      lead.notes ? `💬 ${lead.notes}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    tasks.push(
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      }),
    );
  }

  await Promise.all(tasks);
}
