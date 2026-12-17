import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AdminUser } from "./session";

/** Jurnalga yozadi; xato bo'lsa asosiy amalni to'xtatmaydi */
export async function logActivity(
  admin: AdminUser,
  action: string,
  target?: { entity?: string; entityId?: string | null; details?: Prisma.InputJsonValue },
) {
  try {
    await prisma.adminActivity.create({
      data: {
        adminId: admin.id,
        adminLabel: admin.label,
        action,
        entity: target?.entity ?? null,
        entityId: target?.entityId ?? null,
        details: target?.details,
      },
    });
  } catch (err) {
    console.error("Admin jurnaliga yozilmadi:", err);
  }
}
