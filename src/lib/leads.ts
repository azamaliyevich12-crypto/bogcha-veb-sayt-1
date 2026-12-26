import "server-only";
import { runInBackground } from "./background";
import { prisma } from "./prisma";
import { phoneDigits, formatPhone } from "./phone";
import { ageInMonths, suggestGroup } from "./age";
import type { Lang } from "./locale";
import type { ChildGender } from "./validation";

export type CreateLeadInput = {
  type: "ENROLLMENT" | "TOUR";
  childFullName: string;
  phone: string;
  address: string;
  parentName: string;
  childGender: ChildGender;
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

/**
 * Takroriy arizadan himoya: xuddi shu telefon va bola uchun rad etilmagan ariza bormi.
 */
export function findDuplicateLead(input: { phone: string; childFullName: string }) {
  return prisma.lead.findFirst({
    where: {
      phone: formatPhone(phoneDigits(input.phone)),
      childFullName: { equals: input.childFullName.trim(), mode: "insensitive" },
      status: { not: "REJECTED" },
      ticketNumber: { not: null },
    },
    orderBy: { createdAt: "desc" },
    select: { ticketNumber: true, status: true, createdAt: true },
  });
}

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
        parentName: input.parentName.trim(),
        childGender: input.childGender,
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
  runInBackground("Lead bildirishnomasi yuborilmadi", notifyNewLead(lead));

  return lead;
}

type LeadForNotify = Awaited<ReturnType<typeof prisma.lead.findFirstOrThrow>> & { group: { nameUz: string } | null };

const SOURCE_LABEL = {
  WEBSITE_FORM: "🌐 Veb-sayt",
  AI_CHAT: "🌐 Veb-sayt (AI çat)",
  TELEGRAM_BOT: "🤖 Telegram Bot",
} as const;

/** Adminga Telegram xabari matni (Telegram bot PRD 4) */
export function leadAlertText(lead: LeadForNotify): string {
  return [
    `🆕 Yangi ariza #${lead.ticketNumber}`,
    `Manba: ${SOURCE_LABEL[lead.source]}`,
    `Ariza turi: ${lead.type === "TOUR" ? "Ekskursiya" : "Qabul"}`,
    `👤 Ota-ona: ${lead.parentName ?? "—"}`,
    `📞 Telefon: ${lead.phone}${lead.telegramUsername ? ` · ${lead.telegramUsername}` : ""}`,
    `🧒 Bola: ${lead.childFullName}${lead.childAge != null ? `, ${lead.childAge} yoş` : ""}${lead.childGender ? `, ${lead.childGender === "BOY" ? "óǵil" : "qiz"} bola` : ""}`,
    lead.group ? `👥 Guruh: ${lead.group.nameUz}` : null,
    `🏠 Manzil: ${lead.address}`,
    lead.notes ? `💬 Izoh: ${lead.notes}` : null,
    `🗣 Til: ${lead.preferredLanguage}`,
    "Holat: Yangi",
  ]
    .filter(Boolean)
    .join("\n");
}

/** fetch 4xx/5xx javobda xato bermaydi — noto'g'ri token yoki chat ID jim qolib ketmasin */
async function ensureOk(name: string, request: Promise<Response>) {
  const res = await request;
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
}

/**
 * Yangi ariza haqida bildirishnoma (saytdan ham, botdan ham):
 * - TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID bo'lsa, adminga xabar yuboriladi;
 * - LEAD_WEBHOOK_URL bo'lsa, ariza JSON ko'rinishida POST qilinadi.
 */
async function notifyNewLead(lead: LeadForNotify) {
  const tasks: Promise<unknown>[] = [];

  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    tasks.push(
      ensureOk(
        "Webhook",
        fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "lead.created", lead }),
        }),
      ),
    );
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (token && chatId) {
    tasks.push(
      ensureOk(
        "Telegram",
        fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: leadAlertText(lead) }),
        }),
      ),
    );
  }

  // Biri ishlamasa ham ikkinchisi yuboriladi
  for (const result of await Promise.allSettled(tasks)) {
    if (result.status === "rejected") console.error("Lead bildirishnomasi yuborilmadi:", result.reason);
  }
}
