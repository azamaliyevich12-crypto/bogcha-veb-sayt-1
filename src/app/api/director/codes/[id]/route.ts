import type { Prisma } from "@/generated/prisma/client";
import { logActivity } from "@/lib/admin/activity";
import { prismaErrorResponse, readJson, validationError } from "@/lib/admin/content";
import { directorOrError } from "@/lib/director/auth";
import { codeSelect, prepareCode } from "@/lib/director/codes";
import { codeUpdateSchema } from "@/lib/director/schemas";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/director/codes/[id] — ism/lavozim/rolni o'zgartirish, bloklash (isActive=false) yoki kodni almashtirish.
 * Bloklangan yoki kodi almashtirilgan xodimning sessiyasi darhol bekor bo'ladi (getAdmin har so'rovda bazani tekshiradi).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const director = await directorOrError();
  if (director instanceof Response) return director;
  const { id } = await params;
  const parsed = codeUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  const before = await prisma.adminAccessCode.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, label: true } });
  if (!before) return Response.json({ error: "notFound" }, { status: 404 });

  const losesDirector =
    before.role === "SUPER_ADMIN" && before.isActive && (input.isActive === false || (input.role && input.role !== "SUPER_ADMIN"));
  // Boshliq o'zini bloklay olmaydi va oxirgi faol boshliq kodini yo'qotib qo'ya olmaydi
  if (id === director.id && losesDirector) return Response.json({ error: "selfLock" }, { status: 409 });
  if (losesDirector) {
    const others = await prisma.adminAccessCode.count({ where: { role: "SUPER_ADMIN", isActive: true, id: { not: id } } });
    if (others === 0) return Response.json({ error: "lastDirector" }, { status: 409 });
  }

  const data: Prisma.AdminAccessCodeUpdateInput = {};
  if (input.label !== undefined) data.label = input.label;
  if (input.position !== undefined) data.position = input.position;
  if (input.role !== undefined) data.role = input.role;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  let code: string | undefined;
  if (input.regenerate || input.code) {
    const prepared = await prepareCode(input.code);
    if (!prepared) return Response.json({ error: "codeTaken", fields: { code: ["codeTaken"] } }, { status: 409 });
    data.codeHash = prepared.hash;
    code = prepared.code;
  }

  try {
    const item = await prisma.adminAccessCode.update({ where: { id }, data, select: codeSelect });
    const action =
      code !== undefined
        ? "code.regenerate"
        : input.isActive === false && before.isActive
          ? "code.block"
          : input.isActive === true && !before.isActive
            ? "code.unblock"
            : "code.update";
    await logActivity(director, action, { entity: "accessCode", entityId: id, details: { label: item.label } });
    return Response.json({ item, code });
  } catch (err) {
    return prismaErrorResponse(err);
  }
}
