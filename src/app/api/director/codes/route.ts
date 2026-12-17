import { logActivity } from "@/lib/admin/activity";
import { readJson, validationError } from "@/lib/admin/content";
import { directorOrError } from "@/lib/director/auth";
import { codeSelect, prepareCode } from "@/lib/director/codes";
import { codeCreateSchema } from "@/lib/director/schemas";
import { prisma } from "@/lib/prisma";

/** GET /api/director/codes — barcha kirish kodlari (kodning o'zi hech qachon qaytarilmaydi, faqat xeshi saqlanadi) */
export async function GET() {
  const director = await directorOrError();
  if (director instanceof Response) return director;
  const items = await prisma.adminAccessCode.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "asc" }], select: codeSelect });
  return Response.json({ items });
}

/** POST /api/director/codes — yangi admin; ochiq kod faqat shu javobda bir marta ko'rsatiladi */
export async function POST(request: Request) {
  const director = await directorOrError();
  if (director instanceof Response) return director;
  const parsed = codeCreateSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  const prepared = await prepareCode(parsed.data.code);
  if (!prepared) return Response.json({ error: "codeTaken", fields: { code: ["codeTaken"] } }, { status: 409 });

  const item = await prisma.adminAccessCode.create({
    data: { label: parsed.data.label, position: parsed.data.position, role: parsed.data.role, codeHash: prepared.hash },
    select: codeSelect,
  });
  await logActivity(director, "code.create", { entity: "accessCode", entityId: item.id, details: { label: item.label, role: item.role } });
  return Response.json({ item, code: prepared.code }, { status: 201 });
}
