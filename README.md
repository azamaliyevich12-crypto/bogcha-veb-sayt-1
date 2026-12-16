# SmartKids — bolalar bog‘chasi veb-sayti va AI maslahatchi

3 tilli (O‘zbek, Rus, Ingliz) zamonaviy bog‘cha sayti: onlayn ariza, ekskursiyaga yozilish va bog‘cha ma’lumotlari asosida javob beradigan AI maslahatchi.
Talablar: [PRD v1.3](./bolalar-bog-chasi-veb-sayti-va-ai-maslahatchi-prd.md) (1-bosqich: veb-sayt + Gemini AI).

## Imkoniyatlar

- **3 til** — `/uz`, `/ru`, `/en` (next-intl). Interfeys matnlari `src/messages/*.json` fayllarida, bog‘cha kontenti esa bazada, har bir til uchun alohida maydonlarda saqlanadi.
- **Yangi o‘zbek lotin alifbosi** — saytdagi barcha o‘zbekcha matnlar, seed ma’lumotlar va AI javoblari `ş`, `ç`, `ó`, `ǵ` harflari bilan yoziladi. Konvertor: `src/lib/uz-alphabet.ts` (`toNewUzbekLatin`). AI eski yozuvda javob bersa ham, o‘zbekcha javob oqim davomida avtomatik o‘tkaziladi. Nunito shriftida `ǵ` yo‘q, shuning uchun bu harf Inter shriftidan olinadi.
- **Bosh sahifa** — Hero, Afzalliklar, Yosh guruhlari (interaktiv tablar), Kun tartibi va haftalik menyu, Narxlar, Galereya (lightbox), Ota-onalar fikrlari (karusel), FAQ (akkordeon), xarita bilan Footer.
- **Onlayn ariza** — modal oyna, validatsiya (Zod + React Hook Form). Majburiy maydonlar: bolaning ism-familiyasi, telefon (`+998` maskasi), yashash manzili va tug‘ilgan sana; ota-ona ismi, Telegram va izoh ixtiyoriy. Guruh yoshga qarab avtomatik tanlanadi, har bir arizaga `SK-1001` ko‘rinishidagi raqam beriladi.
- **AI maslahatchi (Google Gemini)** — o‘ng pastki burchakdagi chat. Javoblar faqat bazadagi ma’lumotlar asosida, savol berilgan tilda qaytadi. **Qat’iy mavzu cheklovi:** bog‘chaga aloqasi yo‘q savollarga (kod, matematika, ob-havo va h.k.) PRD’dagi rad javobi qaytariladi. Ota-ona so‘rasa, chatning o‘zida ariza yaratadi (tool calling).
- **SEO** — `sitemap.xml` (hreflang bilan), `robots.txt`, har bir til uchun canonical va alternate havolalar, ijtimoiy tarmoqlar uchun tilga mos OG rasm (`/uz/opengraph-image`), schema.org `ChildCare` va `FAQPage` JSON-LD, manifest va ikonkalar.
- **Xato sahifalari** — 3 tilli 404 va xato sahifalari.
- **Kirish qulayligi va xavfsizlik** — axe (WCAG 2.1 AA) bo‘yicha tekshirilgan ranglar va ARIA, “Asosiy kontentga o‘tish” havolasi, xavfsizlik HTTP sarlavhalari.
- **Keyingi bosqichlarga tayyor** — Telegram'ga bildirishnoma va webhook, ochiq `GET /api/public/info` API, suhbatlar tarixi bazada saqlanadi.

## Texnologiyalar

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Framer Motion · Lucide · next-intl · PostgreSQL + Prisma 7 · Vercel AI SDK + Google Gemini (`@ai-sdk/google`) · Zod + React Hook Form

## Ishga tushirish

Kerak bo‘ladi: Node.js 20+ va PostgreSQL (lokal yoki Supabase).

```bash
npm install
cp .env.example .env        # DATABASE_URL va (ixtiyoriy) GEMINI_API_KEY ni to'ldiring
npm run db:migrate          # jadvallarni yaratadi
npm run db:seed             # 3 tildagi namunaviy ma'lumotlar
npm run dev                 # http://localhost:3000
```

Testlar: `npm test` (Vitest: unit, API va komponent testlari). Barcha tekshiruvlar birga: `npm run check` (lint + TypeScript + testlar).

Production: `npm run build && npm start`. Serverda migratsiyalar uchun `npm run db:deploy` ishlatiladi.

### Muhit o‘zgaruvchilari (`.env`)

| O‘zgaruvchi | Tavsif |
| --- | --- |
| `DATABASE_URL` | PostgreSQL ulanish manzili (majburiy) |
| `NEXT_PUBLIC_SITE_URL` | Saytning ochiq manzili, masalan `https://smartkids.uz` (sitemap, canonical va OG rasm uchun) |
| `GEMINI_API_KEY` | AI maslahatchi uchun Google AI Studio kaliti (https://aistudio.google.com/apikey, tekin). Bo‘sh bo‘lsa, chat bilimlar bazasidan oddiy qidiruv orqali javob beradi, mavzu cheklovi u yerda ham ishlaydi (chat ichida ariza yaratish faqat AI bilan) |
| `GEMINI_MODEL` | Standart qiymat: `gemini-2.5-flash` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID` | Yangi ariza tushganda adminga Telegram xabari (ixtiyoriy) |
| `LEAD_WEBHOOK_URL` | Yangi ariza JSON ko‘rinishida yuboriladigan manzil (ixtiyoriy) |

## API

| Endpoint | Vazifasi |
| --- | --- |
| `POST /api/leads` | Veb-formadan yangi ariza. Javob: `{ "ticketNumber": "SK-1001" }` |
| `POST /api/chat` | AI maslahatchi. Javob matn oqimi (streaming) ko‘rinishida, sessiya ID `X-Chat-Session-Id` sarlavhasida qaytadi |
| `GET /api/public/info?lang=uz\|ru\|en` | Bog‘cha haqidagi barcha faol ma’lumotlar tanlangan tilda |

## Loyiha tuzilmasi

```
prisma/
  schema.prisma        Lead, AgeGroup, DailySchedule, WeeklyMenu, KnowledgeBase,
                       ChatSession/ChatMessage, SiteSettings, Testimonial, GalleryItem
  seed.ts              3 tildagi namunaviy ma'lumotlar (20 ta savol-javob)
                       AdminAccessCode — admin panelga kirish kodlari (2-bosqich uchun)
src/
  app/[locale]/        sahifa va layout
  app/api/             leads, chat, public/info
  components/          bo'limlar, ariza modali, chat vidjeti
  i18n/                til marshrutlari (next-intl)
  lib/                 ma'lumotlar qatlami, validatsiya, AI bilimlar bazasi
  messages/            uz.json, ru.json, en.json
  proxy.ts             tilga yo'naltirish
tests/                 Vitest: unit/, api/, components/
```

Bog‘cha ma’lumotlari kodga yozilmagan, ular bazadan o‘qiladi. Sahifa ma’lumotlari bir necha daqiqa keshlanadi (`site-data` tegi). Kelajakdagi admin panel o‘zgartirish kiritgach, `revalidateTag("site-data")` chaqirsa kifoya.

## Ishga tushirishdan oldin

Seed'dagi quyidagi ma’lumotlar **namuna**, ularni bog‘changizning haqiqiy ma’lumotlari bilan almashtiring:

- `.env` dagi `NEXT_PUBLIC_SITE_URL` ni haqiqiy domen bilan almashtiring;
- telefon raqamlari, email, manzil, xarita koordinatalari, Telegram/Instagram havolalari (`SiteSettings`);
- narxlar, bo‘sh o‘rinlar, chegirmalar va savol-javoblar;
- ota-onalar fikrlari — faqat haqiqiy ota-onalarning roziligi bilan olingan fikrlarni joylang;
- galereyadagi illyustratsiyalar (`public/gallery/*.svg`) — bog‘changizning haqiqiy fotosuratlari bilan.
