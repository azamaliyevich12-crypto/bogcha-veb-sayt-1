import { z } from "zod";

/** Admin paneldagi kontent sxemalari: API ham, formalar ham shundan foydalanadi. */

export const LANGS = ["Uz", "Ru", "En"] as const;
export const SCHEDULE_ICONS = [
  "door-open",
  "coffee",
  "sparkles",
  "book-open",
  "apple",
  "trees",
  "utensils",
  "moon",
  "cookie",
  "palette",
  "blocks",
  "soup",
  "home",
] as const;
export const MEAL_TYPES = ["breakfast", "snack", "lunch", "afternoon", "dinner"] as const;

const text = (max: number) => z.string().trim().min(1, { error: "required" }).max(max, { error: "tooLong" });
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: "tooLong" })
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();
const list = z.array(z.string().trim().min(1).max(80)).max(15, { error: "tooMany" });
const int = (min: number, max: number) =>
  z.coerce
    .number({ error: "number" })
    .int({ error: "number" })
    .min(min, { error: "min" })
    .max(max, { error: "max" });

/** nameUz, nameRu, nameEn kabi uch tilli maydonlar */
function tri<B extends string, T extends z.ZodType>(base: B, schema: T) {
  return Object.fromEntries(LANGS.map((l) => [`${base}${l}`, schema])) as { [K in `${B}${(typeof LANGS)[number]}`]: T };
}

export const groupSchema = z
  .object({
    ...tri("name", text(60)),
    ...tri("description", text(500)),
    ...tri("features", list),
    ageRange: text(20),
    minAgeMonths: int(0, 120),
    maxAgeMonths: int(1, 120),
    monthlyFee: int(0, 100_000_000),
    capacity: int(1, 200),
    availableSpots: int(0, 200),
    sortOrder: int(0, 1000).default(0),
    isActive: z.boolean().default(true),
  })
  .refine((g) => g.maxAgeMonths > g.minAgeMonths, { error: "ageOrder", path: ["maxAgeMonths"] })
  .refine((g) => g.availableSpots <= g.capacity, { error: "spotsOverCapacity", path: ["availableSpots"] });

export const scheduleSchema = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "time" }),
  icon: z.enum(SCHEDULE_ICONS).nullable().optional(),
  ...tri("title", text(80)),
  ...tri("description", text(300)),
  sortOrder: int(0, 1000).default(0),
  isActive: z.boolean().default(true),
});

export const menuSchema = z.object({
  dayOfWeek: int(1, 6),
  mealType: z.enum(MEAL_TYPES),
  ...tri("title", text(80)),
  ...tri("description", text(300)),
  sortOrder: int(0, 1000).default(0),
  isActive: z.boolean().default(true),
});

export const knowledgeSchema = z.object({
  category: text(40),
  ...tri("question", text(300)),
  ...tri("answer", text(2000)),
  showInFaq: z.boolean().default(false),
  sortOrder: int(0, 1000).default(0),
  isActive: z.boolean().default(true),
});

export const settingsSchema = z.object({
  name: text(80),
  phonePrimary: text(30),
  phoneSecondary: optionalText(30),
  email: z
    .union([z.literal(""), z.email({ error: "email" })])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  ...tri("address", text(200)),
  ...tri("landmark", optionalText(200)),
  ...tri("about", optionalText(300)),
  ...tri("description", optionalText(3000)),
  ...tri("workingHours", text(120)),
  ...tri("extraInfo", optionalText(2000)),
  latitude: z.coerce.number({ error: "number" }).min(-90, { error: "min" }).max(90, { error: "max" }),
  longitude: z.coerce.number({ error: "number" }).min(-180, { error: "min" }).max(180, { error: "max" }),
  telegramUrl: z
    .union([z.literal(""), z.url({ error: "url" })])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  instagramUrl: z
    .union([z.literal(""), z.url({ error: "url" })])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
});

export const LEAD_STATUSES = ["NEW", "CALLED", "NO_ANSWER", "SCHEDULED", "ENROLLED", "REJECTED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  callNotes: z.string().trim().max(2000, { error: "tooLong" }).nullable().optional(),
  nextCallAt: z.iso
    .datetime({ offset: true, error: "date" })
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? new Date(v) : null)),
  /** ENROLLED bo'lganda guruhdagi bo'sh o'rinlarni 1 taga kamaytirish (PRD 3.2) */
  decrementSpots: z.boolean().optional(),
});

export type GroupInput = z.infer<typeof groupSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
export type MenuInput = z.infer<typeof menuSchema>;
export type KnowledgeInput = z.infer<typeof knowledgeSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
