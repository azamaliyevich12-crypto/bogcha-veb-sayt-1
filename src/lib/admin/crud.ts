import "server-only";
import type { z } from "zod";
import { logActivity } from "./activity";
import { prismaErrorResponse, readJson, refreshSiteData, uzifyFields, validationError } from "./content";
import { adminOrUnauthorized } from "./session";

type Row = { id: string };
/** Prisma delegate'ining bizga kerakli qismi */
export type CrudDelegate = {
  findMany(args: { orderBy: unknown }): Promise<unknown[]>;
  create(args: { data: Record<string, unknown> }): Promise<Row>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<Row>;
  delete(args: { where: { id: string } }): Promise<Row>;
};

type IdContext = { params: Promise<{ id: string }> };

/**
 * Guruhlar, kun tartibi, menyu va AI bilimlar uchun bir xil CRUD:
 * tekshiruv → o'zbekcha matnni yangi alifboga o'tkazish → saqlash → jurnal → sayt keshini yangilash.
 */
export function crudHandlers<S extends z.ZodType<Record<string, unknown>>>(config: {
  entity: string;
  delegate: () => CrudDelegate;
  schema: S;
  orderBy: unknown;
  /** Yangi yozuv uchun qo'shimcha maydonlar (masalan, guruh slug'i) */
  beforeCreate?: (data: z.infer<S>) => Promise<Record<string, unknown>> | Record<string, unknown>;
}) {
  const { entity, delegate, schema, orderBy } = config;

  async function GET() {
    const admin = await adminOrUnauthorized();
    if (admin instanceof Response) return admin;
    return Response.json({ items: await delegate().findMany({ orderBy }) });
  }

  async function POST(request: Request) {
    const admin = await adminOrUnauthorized();
    if (admin instanceof Response) return admin;
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return validationError(parsed.error);
    try {
      const data = uzifyFields(parsed.data);
      const extra = config.beforeCreate ? await config.beforeCreate(data) : {};
      const created = await delegate().create({ data: { ...data, ...extra } });
      await logActivity(admin, `${entity}.create`, { entity, entityId: created.id });
      refreshSiteData();
      return Response.json({ item: created }, { status: 201 });
    } catch (err) {
      return prismaErrorResponse(err);
    }
  }

  async function PATCH(request: Request, { params }: IdContext) {
    const admin = await adminOrUnauthorized();
    if (admin instanceof Response) return admin;
    const { id } = await params;
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return validationError(parsed.error);
    try {
      const updated = await delegate().update({ where: { id }, data: uzifyFields(parsed.data) });
      await logActivity(admin, `${entity}.update`, { entity, entityId: id });
      refreshSiteData();
      return Response.json({ item: updated });
    } catch (err) {
      return prismaErrorResponse(err);
    }
  }

  async function DELETE(_request: Request, { params }: IdContext) {
    const admin = await adminOrUnauthorized();
    if (admin instanceof Response) return admin;
    const { id } = await params;
    try {
      await delegate().delete({ where: { id } });
      await logActivity(admin, `${entity}.delete`, { entity, entityId: id });
      refreshSiteData();
      return Response.json({ ok: true });
    } catch (err) {
      return prismaErrorResponse(err);
    }
  }

  return { list: GET, create: POST, update: PATCH, remove: DELETE };
}
