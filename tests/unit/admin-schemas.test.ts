import { describe, expect, it } from "vitest";
import { groupSchema, knowledgeSchema, leadUpdateSchema, menuSchema, scheduleSchema, settingsSchema } from "@/lib/admin/schemas";

const tri = (base: string, v: unknown) => ({ [`${base}Uz`]: v, [`${base}Ru`]: v, [`${base}En`]: v });

const group = {
  ...tri("name", "Kiçik guruh"),
  ...tri("description", "Tavsif"),
  ...tri("features", ["Ingliz tili", "Rasm"]),
  ageRange: "3 – 4",
  minAgeMonths: "36",
  maxAgeMonths: "48",
  monthlyFee: "3800000",
  capacity: "12",
  availableSpots: "4",
};

const codes = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

describe("admin sxemalari", () => {
  it("guruh: formadagi satrlar songa aylanadi", () => {
    const r = groupSchema.parse(group);
    expect(r.monthlyFee).toBe(3_800_000);
    expect(r.isActive).toBe(true);
    expect(r.sortOrder).toBe(0);
  });

  it("guruh: bo'sh o'rinlar jami o'rinlardan ko'p bo'lmaydi, yosh tartibi to'g'ri", () => {
    expect(codes(groupSchema.safeParse({ ...group, availableSpots: "99" }))).toEqual({ availableSpots: "spotsOverCapacity" });
    expect(codes(groupSchema.safeParse({ ...group, maxAgeMonths: "30" }))).toEqual({ maxAgeMonths: "ageOrder" });
    expect(codes(groupSchema.safeParse({ ...group, nameRu: " " }))).toEqual({ nameRu: "required" });
  });

  it("kun tartibi: vaqt SS:DD, ikonka ro'yxatdan", () => {
    const base = { time: "08:30", icon: "coffee", ...tri("title", "Nonuşta"), ...tri("description", "Issiq") };
    expect(scheduleSchema.safeParse(base).success).toBe(true);
    expect(codes(scheduleSchema.safeParse({ ...base, time: "8:30" }))).toEqual({ time: "time" });
    expect(scheduleSchema.safeParse({ ...base, icon: "rocket" }).success).toBe(false);
  });

  it("menyu: hafta kuni 1–6, ovqatlanish turi ro'yxatdan", () => {
    const base = { dayOfWeek: "3", mealType: "lunch", ...tri("title", "Şórva"), ...tri("description", "Issiq") };
    expect(menuSchema.parse(base).dayOfWeek).toBe(3);
    expect(menuSchema.safeParse({ ...base, dayOfWeek: "7" }).success).toBe(false);
    expect(menuSchema.safeParse({ ...base, mealType: "brunch" }).success).toBe(false);
  });

  it("AI bilim: savol va javob uch tilda majburiy", () => {
    const base = { category: "transport", ...tri("question", "Avtobus bormi?"), ...tri("answer", "Ha") };
    expect(knowledgeSchema.safeParse(base).success).toBe(true);
    expect(codes(knowledgeSchema.safeParse({ ...base, answerEn: "" }))).toEqual({ answerEn: "required" });
  });

  it("sozlamalar: bo'sh ixtiyoriy maydonlar null bo'ladi, havola va email tekshiriladi", () => {
    const base = {
      name: "SmartKids",
      phonePrimary: "+998 71 200 00 00",
      phoneSecondary: "",
      email: "",
      ...tri("address", "Toşkent"),
      ...tri("landmark", ""),
      ...tri("about", ""),
      ...tri("description", ""),
      ...tri("workingHours", "07:30 – 19:00"),
      ...tri("extraInfo", ""),
      latitude: "41.31",
      longitude: "69.24",
      telegramUrl: "",
      instagramUrl: "",
    };
    const r = settingsSchema.parse(base);
    expect(r.phoneSecondary).toBeNull();
    expect(r.email).toBeNull();
    expect(r.landmarkUz).toBeNull();
    expect(r.descriptionRu).toBeNull();
    expect(codes(settingsSchema.safeParse({ ...base, aboutEn: "x".repeat(301) }))).toEqual({ aboutEn: "tooLong" });
    expect(r.latitude).toBeCloseTo(41.31);
    expect(codes(settingsSchema.safeParse({ ...base, telegramUrl: "t.me/smartkids", email: "bad" }))).toEqual({ telegramUrl: "url", email: "email" });
  });

  it("ariza yangilash: nextCallAt sanaga aylanadi, null — tozalash, yo'q — o'zgarmaydi", () => {
    expect(leadUpdateSchema.parse({ nextCallAt: "2026-12-19T04:30:00.000Z" }).nextCallAt).toEqual(new Date("2026-12-19T04:30:00.000Z"));
    expect(leadUpdateSchema.parse({ nextCallAt: null }).nextCallAt).toBeNull();
    expect(leadUpdateSchema.parse({ status: "CALLED" }).nextCallAt).toBeUndefined();
    expect(leadUpdateSchema.safeParse({ status: "CONTACTED" }).success).toBe(false);
  });
});
