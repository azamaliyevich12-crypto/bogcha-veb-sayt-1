import type { getKnowledge } from "@/lib/knowledge";

type Knowledge = Awaited<ReturnType<typeof getKnowledge>>;

const kb = (
  category: string,
  q: [string, string, string],
  a: [string, string, string],
) => ({
  id: category,
  category,
  questionUz: q[0],
  questionRu: q[1],
  questionEn: q[2],
  answerUz: a[0],
  answerRu: a[1],
  answerEn: a[2],
  showInFaq: false,
  sortOrder: 0,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

/** Testlar uchun kichik bilimlar bazasi */
export const knowledgeFixture = {
  settings: {
    id: 1,
    name: "SmartKids",
    phonePrimary: "+998 71 200 00 00",
    phoneSecondary: null,
    email: "info@example.com",
    addressUz: "Toshkent",
    addressRu: "Ташкент",
    addressEn: "Tashkent",
    latitude: 41.3,
    longitude: 69.2,
    workingHoursUz: "08:00–18:00",
    workingHoursRu: "08:00–18:00",
    workingHoursEn: "08:00–18:00",
    telegramUrl: null,
    instagramUrl: null,
    extraInfoUz: null,
    extraInfoRu: null,
    extraInfoEn: "10% sibling discount",
    updatedAt: new Date(),
  },
  groups: [
    {
      id: "g1",
      slug: "junior",
      sortOrder: 0,
      nameUz: "Kichik guruh",
      nameRu: "Младшая группа",
      nameEn: "Junior Group",
      ageRange: "3 – 4",
      minAgeMonths: 36,
      maxAgeMonths: 47,
      descriptionUz: "",
      descriptionRu: "",
      descriptionEn: "Learning through play.",
      monthlyFee: 3_800_000,
      capacity: 12,
      availableSpots: 4,
      featuresUz: [],
      featuresRu: [],
      featuresEn: ["English", "Chess"],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  schedule: [],
  menu: [],
  kb: [
    kb(
      "fees",
      ["Oylik to‘lov qancha?", "Сколько стоит обучение?", "What is the monthly fee?"],
      ["Oylik to‘lov 3 800 000 so‘m.", "Стоимость 3 800 000 сум в месяц.", "The fee is 3,800,000 UZS per month."],
    ),
    kb(
      "documents",
      ["Qabul uchun qanday hujjatlar kerak?", "Какие документы нужны для поступления?", "What documents are required?"],
      ["Tug‘ilganlik guvohnomasi va tibbiy ma’lumotnoma.", "Свидетельство о рождении и медсправка.", "Birth certificate and a medical certificate."],
    ),
    kb(
      "transport",
      ["Transport xizmati bormi?", "Есть ли трансфер?", "Do you provide transport?"],
      ["Transport xizmati yo‘q.", "Трансфера нет.", "We don’t offer a bus service."],
    ),
  ],
} as unknown as Knowledge;
