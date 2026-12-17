import type { Prisma } from "@/generated/prisma/client";
import { logActivity } from "@/lib/admin/activity";
import { prismaErrorResponse, readJson, refreshSiteData, validationError } from "@/lib/admin/content";
import { leadInclude } from "@/lib/admin/leads";
import { leadUpdateSchema } from "@/lib/admin/schemas";
import { adminOrUnauthorized } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/admin/leads/[id] — qo'ng'iroq natijasi: holat, izoh, keyingi qo'ng'iroq vaqti.
 * "Qabul qilindi" bo'lganda guruhdagi bo'sh o'rinlar 1 taga kamaytirilishi mumkin (PRD 3.2).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  const parsed = leadUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const { status, callNotes, nextCallAt, decrementSpots } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const before = await tx.lead.findUniqueOrThrow({ where: { id } });
      const data: Prisma.LeadUpdateInput = {};
      const details: Record<string, string | boolean | null> = {};

      if (status && status !== before.status) {
        data.status = status;
        details.from = before.status;
        details.to = status;
        // Boshliq paneli (xodimlar KPI): birinchi qo'ng'iroq, ekskursiya va qabul vaqtlari
        const now = new Date();
        if (before.status === "NEW" && !before.firstCalledAt) data.firstCalledAt = now;
        if (status === "SCHEDULED" && !before.tourScheduledAt) data.tourScheduledAt = now;
        if (status === "ENROLLED" && !before.enrolledAt) data.enrolledAt = now;
      }
      // Arizaga birinchi bo'lib natija yozgan admin uning mas'uli bo'ladi
      if (!before.assignedAdminId && (data.status || data.callNotes !== undefined)) {
        data.assignedAdmin = { connect: { id: admin.id } };
      }
      if (callNotes !== undefined && (callNotes || null) !== before.callNotes) {
        data.callNotes = callNotes || null;
        details.notes = true;
      }
      if (nextCallAt !== undefined && nextCallAt?.getTime() !== before.nextCallAt?.getTime()) {
        data.nextCallAt = nextCallAt;
        details.nextCallAt = nextCallAt ? nextCallAt.toISOString() : null;
      }

      let spotsDecremented = false;
      if (decrementSpots && (status ?? before.status) === "ENROLLED" && before.groupId) {
        // Faqat bo'sh o'rin bo'lsa kamaytiramiz — manfiy songa tushmasin
        const { count } = await tx.ageGroup.updateMany({
          where: { id: before.groupId, availableSpots: { gt: 0 } },
          data: { availableSpots: { decrement: 1 } },
        });
        spotsDecremented = count > 0;
        if (spotsDecremented) details.spotsDecremented = true;
      }

      const lead = await tx.lead.update({ where: { id }, data, include: leadInclude });
      return { lead, details, spotsDecremented };
    });

    if (Object.keys(result.details).length) {
      await logActivity(admin, "lead.update", { entity: "lead", entityId: id, details: result.details });
    }
    // Bo'sh o'rinlar soni saytda va AI javoblarida darhol yangilanishi kerak
    if (result.spotsDecremented) refreshSiteData();
    return Response.json({ lead: result.lead, spotsDecremented: result.spotsDecremented });
  } catch (err) {
    return prismaErrorResponse(err);
  }
}
