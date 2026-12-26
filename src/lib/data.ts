import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { prisma } from "./prisma";
import { formatFee, pick, pickList } from "./locale";

/** Admin panel ma'lumotni o'zgartirganda: revalidateTag(SITE_DATA_TAG) */
export const SITE_DATA_TAG = "site-data";

export type GroupView = {
  id: string;
  slug: string;
  name: string;
  ageRange: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  description: string;
  monthlyFee: number;
  feeLabel: string;
  capacity: number;
  availableSpots: number;
  features: string[];
};

export type SiteData = Awaited<ReturnType<typeof getSiteData>>;

/** Bog'cha haqidagi barcha faol ma'lumotlar, tanlangan tilda (sayt uchun keshlangan). */
export async function getSiteData(locale: Locale) {
  "use cache";
  cacheTag(SITE_DATA_TAG);
  cacheLife("minutes");
  return loadSiteData(locale);
}

/** Keshsiz o'qish: Telegram bot alohida jarayon, Next.js keshi unda ishlamaydi */
export async function loadSiteData(locale: Locale) {
  const [settings, groups, schedule, menu, testimonials, faq, gallery] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 1 } }),
    prisma.ageGroup.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.dailySchedule.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.weeklyMenu.findMany({ where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { sortOrder: "asc" }] }),
    prisma.testimonial.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.knowledgeBase.findMany({ where: { isActive: true, showInFaq: true }, orderBy: { sortOrder: "asc" } }),
    prisma.galleryItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  if (!settings) throw new Error("SiteSettings topilmadi — `npm run db:seed` ni ishga tushiring");

  const days = [...new Set(menu.map((m) => m.dayOfWeek))];

  return {
    settings: {
      name: settings.name,
      phonePrimary: settings.phonePrimary,
      phoneSecondary: settings.phoneSecondary,
      email: settings.email,
      address: pick(settings, "address", locale),
      landmark: pick(settings, "landmark", locale) || null,
      about: pick(settings, "about", locale) || null,
      description: pick(settings, "description", locale) || null,
      workingHours: pick(settings, "workingHours", locale),
      latitude: settings.latitude,
      longitude: settings.longitude,
      telegramUrl: settings.telegramUrl,
      instagramUrl: settings.instagramUrl,
    },
    groups: groups.map(
      (g): GroupView => ({
        id: g.id,
        slug: g.slug,
        name: pick(g, "name", locale),
        ageRange: g.ageRange,
        minAgeMonths: g.minAgeMonths,
        maxAgeMonths: g.maxAgeMonths,
        description: pick(g, "description", locale),
        monthlyFee: g.monthlyFee,
        feeLabel: formatFee(g.monthlyFee, locale),
        capacity: g.capacity,
        availableSpots: g.availableSpots,
        features: pickList(g, "features", locale),
      }),
    ),
    schedule: schedule.map((s) => ({
      id: s.id,
      time: s.time,
      icon: s.icon,
      title: pick(s, "title", locale),
      description: pick(s, "description", locale),
    })),
    menu: days.map((day) => ({
      day,
      meals: menu
        .filter((m) => m.dayOfWeek === day)
        .map((m) => ({
          id: m.id,
          mealType: m.mealType,
          title: pick(m, "title", locale),
          description: pick(m, "description", locale),
        })),
    })),
    testimonials: testimonials.map((t) => ({
      id: t.id,
      author: t.authorName,
      role: pick(t, "role", locale),
      text: pick(t, "text", locale),
      rating: t.rating,
    })),
    faq: faq.map((f) => ({ id: f.id, question: pick(f, "question", locale), answer: pick(f, "answer", locale) })),
    gallery: gallery.map((g) => ({ id: g.id, imageUrl: g.imageUrl, category: g.category, title: pick(g, "title", locale) })),
  };
}
