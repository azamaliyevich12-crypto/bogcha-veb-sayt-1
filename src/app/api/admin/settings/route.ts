import { logActivity } from "@/lib/admin/activity";
import { prismaErrorResponse, readJson, refreshSiteData, uzifyFields, validationError } from "@/lib/admin/content";
import { settingsSchema } from "@/lib/admin/schemas";
import { adminOrUnauthorized } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/** GET /api/admin/settings — bog'chaning umumiy ma'lumotlari */
export async function GET() {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;
  return Response.json({ settings: await prisma.siteSettings.findUnique({ where: { id: 1 } }) });
}

/** PUT /api/admin/settings — saqlangach sayt va AI darhol yangi ma'lumotni ko'radi */
export async function PUT(request: Request) {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;
  const parsed = settingsSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  try {
    const data = uzifyFields(parsed.data);
    const settings = await prisma.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    await logActivity(admin, "settings.update", { entity: "settings", entityId: "1" });
    refreshSiteData();
    return Response.json({ settings });
  } catch (err) {
    return prismaErrorResponse(err);
  }
}
