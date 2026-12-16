import "server-only";
import { prisma } from "@/lib/prisma";
import { crudHandlers, type CrudDelegate } from "./crud";
import { groupSchema, knowledgeSchema, menuSchema, scheduleSchema } from "./schemas";

const asDelegate = (d: unknown) => d as CrudDelegate;

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 40) || "group"
  );
}

export const groups = crudHandlers({
  entity: "group",
  delegate: () => asDelegate(prisma.ageGroup),
  schema: groupSchema,
  orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  beforeCreate: async (data) => {
    const base = slugify(data.nameEn);
    let slug = base;
    for (let i = 2; await prisma.ageGroup.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
    return { slug };
  },
});

export const schedule = crudHandlers({
  entity: "schedule",
  delegate: () => asDelegate(prisma.dailySchedule),
  schema: scheduleSchema,
  orderBy: [{ time: "asc" }, { sortOrder: "asc" }],
});

export const menu = crudHandlers({
  entity: "menu",
  delegate: () => asDelegate(prisma.weeklyMenu),
  schema: menuSchema,
  orderBy: [{ dayOfWeek: "asc" }, { sortOrder: "asc" }],
});

export const knowledge = crudHandlers({
  entity: "knowledge",
  delegate: () => asDelegate(prisma.knowledgeBase),
  schema: knowledgeSchema,
  orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
});
