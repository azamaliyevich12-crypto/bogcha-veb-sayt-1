import "server-only";
import { generateAccessCode, hashAccessCode } from "@/lib/admin/codes";
import { prisma } from "@/lib/prisma";

export const codeSelect = {
  id: true,
  label: true,
  position: true,
  role: true,
  isActive: true,
  lastUsedAt: true,
  createdAt: true,
  _count: { select: { leads: true } },
} as const;

/** Yangi kod: berilgan yoki avtomatik; boshqa kod bilan to'qnashmasligi tekshiriladi */
export async function prepareCode(requested?: string): Promise<{ code: string; hash: string } | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = requested ?? generateAccessCode(10);
    const hash = hashAccessCode(code);
    const exists = await prisma.adminAccessCode.findUnique({ where: { codeHash: hash }, select: { id: true } });
    if (!exists) return { code, hash };
    if (requested) return null; // qo'lda berilgan kod band
  }
  return null;
}
