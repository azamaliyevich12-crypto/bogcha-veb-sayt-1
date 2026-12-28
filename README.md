# SmartKids — bolalar bog‘chasi veb-sayti va AI maslahatchi

3 tilli (O‘zbek, Rus, Ingliz) zamonaviy bog‘cha sayti: onlayn ariza, ekskursiyaga yozilish va bog‘cha ma’lumotlari asosida javob beradigan AI maslahatchi.
Talablar: [PRD v1.3](./bolalar-bog-chasi-veb-sayti-va-ai-maslahatchi-prd.md) (1-bosqich: veb-sayt + Gemini AI) va [Admin panel PRD v1.2](./bolalar-bog-chasi-admin-paneli-prd.md) (2-bosqich), [Telegram bot PRD](./telegram-bot-prd.md) (4-bosqich).

## Imkoniyatlar

- **3 til** — `/uz`, `/ru`, `/en` (next-intl). Interfeys matnlari `src/messages/*.json` fayllarida, bog‘cha kontenti esa bazada, har bir til uchun alohida maydonlarda saqlanadi.
- **Yangi o‘zbek lotin alifbosi** — saytdagi barcha o‘zbekcha matnlar, seed ma’lumotlar va AI javoblari `ş`, `ç`, `ó`, `ǵ` harflari bilan yoziladi. Konvertor: `src/lib/uz-alphabet.ts` (`toNewUzbekLatin`). AI eski yozuvda javob bersa ham, o‘zbekcha javob oqim davomida avtomatik o‘tkaziladi. Nunito shriftida `ǵ` yo‘q, shuning uchun bu harf Inter shriftidan olinadi.
- **Bosh sahifa** — Hero, Afzalliklar, Yosh guruhlari (interaktiv tablar), Kun tartibi va haftalik menyu, Narxlar, Galereya (lightbox), Ota-onalar fikrlari (karusel), FAQ (akkordeon), xarita bilan Footer.
- **Onlayn ariza** — modal oyna, validatsiya (Zod + React Hook Form). Majburiy maydonlar: bolaning ism-familiyasi, jinsi, tug‘ilgan sanasi, ota-ona ismi, telefon (`+998` maskasi) va yashash manzili; Telegram va izoh ixtiyoriy. Guruh yoshga qarab avtomatik tanlanadi, har bir arizaga `SK-1001` ko‘rinishidagi raqam beriladi.
- **AI maslahatchi (Google Gemini)** — o‘ng pastki burchakdagi chat. Javoblar faqat bazadagi ma’lumotlar asosida, savol berilgan tilda qaytadi. **Qat’iy mavzu cheklovi:** bog‘chaga aloqasi yo‘q savollarga (kod, matematika, ob-havo va h.k.) PRD’dagi rad javobi qaytariladi. Ota-ona so‘rasa, chatning o‘zida ariza yaratadi (`create_lead` tool, `#SK-xxxx` raqami bilan). Bir IP dan daqiqasiga 10 tagacha xabar; Gemini xato bersa yoki limitga tushsa, ota-onaga “AI maslahatçimiz band” xabari va telefon raqami chiqadi ([Gemini PRD](./gemini-ai-ulash-va-o-qitish-prd.md)).
- **SEO** — `sitemap.xml` (hreflang bilan), `robots.txt`, har bir til uchun canonical va alternate havolalar, ijtimoiy tarmoqlar uchun tilga mos OG rasm (`/uz/opengraph-image`), schema.org `ChildCare` va `FAQPage` JSON-LD, manifest va ikonkalar.
- **Xato sahifalari** — 3 tilli 404 va xato sahifalari.
- **Kirish qulayligi va xavfsizlik** — axe (WCAG 2.1 AA) bo‘yicha tekshirilgan ranglar va ARIA, “Asosiy kontentga o‘tish” havolasi, xavfsizlik HTTP sarlavhalari.
- **Admin panel (`/admin`)** — menejerlar uchun 3 tilli boshqaruv paneli (pastda batafsil).
- **Telegram bot** — sayt bilan bitta baza va bitta AI (pastda batafsil).
- **Integratsiyalar** — har bir yangi ariza haqida adminga Telegram xabari va webhook, ochiq `GET /api/public/info` API, suhbatlar tarixi bazada saqlanadi.

## Texnologiyalar

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Framer Motion · Lucide · next-intl · PostgreSQL + Prisma 7 · Vercel AI SDK + Google Gemini (`@ai-sdk/google`) · Zod + React Hook Form

## Ishga tushirish

Kerak bo‘ladi: Node.js 24 va lokal PostgreSQL.

```bash
npm install
cp .env.example .env        # DATABASE_URL va (ixtiyoriy) GEMINI_API_KEY ni to'ldiring
npm run db:migrate          # jadvallarni yaratadi
npm run db:seed             # 3 tildagi namunaviy ma'lumotlar
npm run admin:code -- create "Direktor" --role SUPER_ADMIN   # admin panelga kirish kodi
npm run dev                 # http://localhost:3000, admin: http://localhost:3000/admin
```

Testlar: `npm test` (Vitest: unit, API va komponent testlari). Barcha tekshiruvlar birga: `npm run check` (lint + TypeScript + testlar).

Production: `npm run build && npm start`. Serverda migratsiyalar uchun `npm run db:deploy` ishlatiladi.

### Muhit o‘zgaruvchilari (`.env`)

| O‘zgaruvchi | Tavsif |
| --- | --- |
| `DATABASE_URL` | PostgreSQL ulanish manzili (majburiy) |
| `NEXT_PUBLIC_SITE_URL` | Saytning ochiq manzili, masalan `https://smartkids.uz` (sitemap, canonical va OG rasm uchun) |
| `GEMINI_API_KEY` | AI maslahatchi uchun Google AI Studio kaliti (https://aistudio.google.com/apikey, tekin). Bo‘sh bo‘lsa, chat bilimlar bazasidan oddiy qidiruv orqali javob beradi, mavzu cheklovi u yerda ham ishlaydi (chat ichida ariza yaratish faqat AI bilan) |
| `GEMINI_MODEL` | Standart qiymat: `gemini-3.5-flash-lite` (PRD’dagi `gemini-2.5-flash` yangi kalitlar uchun endi ochiq emas) |
| `TELEGRAM_BOT_TOKEN` | Telegram bot tokeni (@BotFather beradi). Bot va adminga xabarnoma uchun kerak |
| `TELEGRAM_ADMIN_CHAT_ID` | Yangi arizalar haqida xabar boradigan chat yoki guruh ID si. Bilish uchun botga `/id` yozing |
| `LEAD_WEBHOOK_URL` | Yangi ariza JSON ko‘rinishida yuboriladigan manzil (ixtiyoriy) |
| `ADMIN_SECRET` | Admin panel sessiyasi (JWT) va kirish kodlari xeshi uchun maxfiy kalit, kamida 32 belgi (majburiy). Yaratish: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. O‘zgartirilsa, barcha sessiyalar va kodlar bekor bo‘ladi |

## Admin panel

`/admin` — bog‘cha menejerlari uchun. Interfeys tili (O‘zbek | Rus | Ingliz) URL’da emas, cookie’da saqlanadi. O‘zbekcha interfeys yangi alifboda.

- **Kirish** — har bir xodimning o‘z kirish kodi (lotin harfi/raqam: paneldan yaratilsa kamida 6 ta, terminaldan kamida 4 ta). Bazada kodning o‘zi emas, `ADMIN_SECRET` bilan HMAC-SHA256 xeshi saqlanadi. 5 marta noto‘g‘ri kiritilsa, 1 daqiqa kutiladi; hisob bazada (`LoginAttempt`, IP xeshi bilan) yuritiladi, shuning uchun bir nechta server nusxasida ham ishlaydi. Sessiya 365 kun saqlanadi (HTTP-only cookie + JWT) va faqat “Çiqiş” tugmasi bilan tugaydi. Kod o‘chirilsa, uning sessiyalari ham darhol bekor bo‘ladi.
- **Boshqaruv paneli** — yangi arizalar, bugungi arizalar, ekskursiyalar, jami bo‘sh o‘rinlar; qayta qo‘ng‘iroq vaqti kelgan arizalar haqida ogohlantirish; so‘nggi 5 ta yangi ariza.
- **Arizalar va qo‘ng‘iroqlar** — mobilga mos kartalar: katta `tel:` qo‘ng‘iroq tugmasi, raqamdan nusxa olish, ota-ona bilan qaysi tilda gaplashish kerakligi. Holatlar: Yangi, Bog‘lanildi, Javob bermadi, Ekskursiya belgilandi, Qabul qilindi, Rad etildi. Qo‘ng‘iroq izohi, keyingi qo‘ng‘iroq vaqti, o‘zgarishlar tarixi (kim, qachon, nima). “Qabul qilindi” bo‘lganda guruhdagi bo‘sh o‘rinni 1 taga kamaytirish mumkin. Qidiruv (ism, telefon, manzil, ariza raqami; eski va yangi yozuvda), holat/til/manba filtrlari, Excel’da ochiladigan CSV eksport.
- **Bog‘cha ma’lumotlari (`/admin/kindergarten-info`)** — bo‘limlar va so‘nggi o‘zgarishlar ro‘yxati; umumiy ma’lumotlar (qisqa va to‘liq tavsif — saytdagi “Biz haqimizda” bo‘limida, manzil, mo‘ljal, xarita, ish vaqti, telefonlar, AI uchun qo‘shimcha ma’lumot), guruhlar va narxlar, kun tartibi va haftalik menyu, AI bilimlari (savol-javoblar, FAQ’da ko‘rsatish), AI suhbatlari (ota-onalar savolini bir bosishda bilimlar bazasiga qo‘shish). Saqlangach o‘zgarish **darhol** saytda va AI javoblarida ko‘rinadi (`revalidateTag`). O‘zbekcha maydonlar avtomatik yangi alifboga o‘tkaziladi.
- **Jurnal** — kirish/chiqish va har bir o‘zgarish `AdminActivity` jadvaliga yoziladi.

Birinchi boshliq kodini terminalda yarating; keyingi xodimlarni boshliq `/director/access-codes` sahifasidan qo‘shadi:

```bash
npm run admin:code -- create "Menejer Dilnoza"                 # tasodifiy kod (MANAGER)
npm run admin:code -- create "Direktor" --role SUPER_ADMIN
npm run admin:code -- list                                      # kodlar ro'yxati (kodning o'zi ko'rinmaydi)
npm run admin:code -- disable <id>                              # kodni o'chirish
```

Yaratilgan kod faqat bir marta ko‘rsatiladi — uni egasiga bering.

## Telegram bot

Kod `src/bot/` da ([grammY](https://grammy.dev)). Kompyuterda bot alohida jarayon bo‘lib ishlaydi (Long Polling), Vercel’da esa saytning o‘zida webhook orqali (`src/bot/webhook.ts`). Ikkalasida ham mantiq bitta: o‘sha bazani, o‘sha AI maslahatchini (`src/lib/advisor.ts`) va o‘sha tekshiruvlarni ishlatadi.

1. Telegram’da [@BotFather](https://t.me/BotFather) ga `/newbot` yozing va bergan tokenini `.env` dagi `TELEGRAM_BOT_TOKEN` ga qo‘ying.
2. `npm run bot:dev` (kod o‘zgarsa qayta ishga tushadi) yoki `npm run bot:start` (doimiy).
3. Botga (yoki bot qo‘shilgan adminlar guruhiga) `/id` yozing, chiqqan raqamni `TELEGRAM_ADMIN_CHAT_ID` ga qo‘ying, so‘ng bot va saytni qayta ishga tushiring.

- **Til** — `/start` da tanlanadi va `TelegramUser` jadvalida eslab qolinadi.
- **Menyu** — AI maslahatchi, ro‘yxatdan o‘tish, menyu va kun tartibi, bog‘cha haqida, ariza holati, tilni o‘zgartirish. Menyudan tashqari har qanday matnga AI javob beradi (daqiqasiga 10 tagacha xabar).
- **Ariza (“Róyxatga yozdiriş”)** — ota-ona ma’lumotlarni istalgan tartibda, bitta yoki bir necha xabarda yozadi; Gemini ularni ajratib oladi (`src/bot/extract.ts`), bot yetishmaganini so‘raydi va hammasi to‘lmaguncha oldinga o‘tmaydi. Gemini ishlamasa, bittalab so‘raydi. Jins ismga qarab taxmin qilinmaydi. Tasdiqlangach `TELEGRAM_BOT` manbasi bilan saqlanadi. Qoralama bazada turadi, bot qayta ishga tushsa ham yo‘qolmaydi. Shu telefon va bola uchun ariza bo‘lsa, yangisi yaratilmaydi.
- **Ariza holati** — raqam bo‘yicha faqat holat va sana ko‘rsatiladi. Raqamlar ketma-ket bo‘lgani uchun ism va telefon chiqarilmaydi.
- Guruhda bot faqat `/id` ga javob beradi. Bitta token bilan bir vaqtda faqat bitta bot jarayoni ishlashi mumkin.

### Vercel’ga joylash (sayt va bot birga)

Loyiha Vercel CLI bilan shu papkadan joylanadi (`vercel login`, keyin `vercel link --no-env-pull`), GitHub’ga push shart emas. Hudud: Frankfurt (`vercel.json`). `.vercelignore` tufayli `.env` fayllar yuborilmaydi.

1. **Baza.** Vercel Marketplace’dagi Neon. U `DATABASE_URL` (sayt uchun, *pooled*) va `DATABASE_URL_UNPOOLED` (migratsiyalar uchun) ni loyihaga o‘zi qo‘shadi. Jadvallar har joylashda avtomatik yangilanadi (`vercel-build`: `prisma migrate deploy && next build`). Ma’lumotlar build’dan oldin bazada bo‘lishi kerak: sahifalar build paytida bazadan o‘qiladi.
2. **Kalitlar.** `.env` ga `GEMINI_API_KEY` va `TELEGRAM_BOT_TOKEN` ni yozib, `npm run vercel:env` ni bajaring. Qiymatlar ekranga chiqmaydi. `ADMIN_SECRET` sayt uchun alohida yaratiladi va `.env.vercel` da saqlanadi (GitHub’ga chiqmaydi). `GEMINI_MODEL` va `NEXT_PUBLIC_SITE_URL` Vercel’da qo‘lda kiritiladi.
3. **Joylash.** `vercel deploy --prod`. Kalit o‘zgarsa, 2-qadamdan keyin qayta joylang.
4. **Botni ulash.** Kompyuterdagi botni to‘xtating (Ctrl+C), keyin `npm run bot:webhook -- set https://sayt-manzili`. `.env` dagi token Vercel’dagi bilan bir xil bo‘lishi kerak. Buyruq avval sayt tayyorligini tekshiradi.
5. **Kirish kodi.** `npm run vercel:admin-code -- create "Boshliq" --role SUPER_ADMIN` internetdagi sayt uchun kod yaratadi (`list`, `disable <id>` ham bor). Lokal kodlar internetda ishlamaydi.
6. **Admin raqami.** `npm run chat-id` ni bajaring, so‘ng botga `/id` yozib, javobidan nusxa oling: raqam `.env` ga yoziladi va Vercel’ga yuboriladi. Keyin 3-qadamni takrorlang.

`npm run bot:webhook -- info` holatni va oxirgi xatoni ko‘rsatadi, `-- delete` uzadi. Webhook ulangan paytda `npm run bot:dev` ishga tushmaydi, internetdagi bot bexosdan o‘chib qolmasligi uchun. Token yangilansa, `set` ni qayta bajaring.

So‘rov Telegramdan kelgani maxfiy sarlavha bilan tekshiriladi (tokendan hisoblanadi). Telegram xabarni qayta yuborsa, ikkinchi marta javob berilmaydi (`TelegramUser.lastUpdateId`).

## Boshliq paneli

`/director` — faqat `SUPER_ADMIN` kodi bilan (`/director/login`). Oddiy admin kodi bilan kirilsa `403`. Til va sessiya admin panel bilan umumiy (365 kun, “Çiqiş” tugmasigacha). Boshliq ikkala panel o‘rtasida bir bosishda o‘tadi.

- **Boshqaruv markazi** — davr filtri (bugun, shu hafta, shu oy, o‘tgan oy, 3 oy, yil, maxsus oraliq; Toshkent vaqti). KPI’lar o‘tgan davrga nisbatan foiz bilan: qabul qilingan bolalar, arizalar (manbalar bo‘yicha), arizadan qabulgacha konversiya, AI dan foydalangan ota-onalar, kutilayotgan oylik daromad. So‘nggi 12 oy grafigi (arizalar / ekskursiyalar / qabul), manbalar ulushi, tillar, eng yaxshi 3 xodim.
- **Ogohlantirishlar** — 2 soatdan beri qo‘ng‘iroqsiz yangi arizalar, muddati 2 soatdan oshgan qayta qo‘ng‘iroqlar, so‘nggi 48 soatda norozi bo‘lgan ota-onalar.
- **Xodimlar reytingi** — qo‘ng‘iroqlar, o‘rtacha javob tezligi, ekskursiya, qabul, konversiya, qolib ketgan arizalar va ball (formula sahifada yozilgan). Ariza unga birinchi bo‘lib natija yozgan adminga biriktiriladi (`Lead.assignedAdminId`, `firstCalledAt`, `tourScheduledAt`, `enrolledAt`). Xodim sahifasi: faol kunlar, qabul qildirgan bolalar, qo‘ng‘iroq izohlari.
- **AI tahlil markazi** — faollik, kayfiyat (ijobiy / neytral / salbiy), eng ko‘p so‘ralgan mavzular, AI javob bera olmagan savollar (bir tugma bilan bilimlar bazasiga), AI orqali ariza qoldirganlar. Har bir suhbat javobdan keyin (`after()`) tahlil qilinadi: `GEMINI_API_KEY` bo‘lsa Gemini, bo‘lmasa kalit so‘zlar bo‘yicha.
- **Boshliqning AI yordamchisi** — “Bu oy qaysi admin eng yaxshi ishladi?” kabi savollarga bazadagi aniq raqamlar bilan javob (joriy oy va o‘tgan oyning shu davri). Kalit bo‘lmasa tayyor hisob-kitoblar bilan ishlaydi.
- **Guruhlar va moliya** — to‘lish foizi, bo‘sh o‘rinlar tufayli yo‘qotilayotgan daromad, prognoz.
- **Oylik hisobot** — Excel (CSV) va PDF (brauzerda chop etish).
- **Amallar tarixi** — `AdminActivity` (xodim, bo‘lim va davr bo‘yicha filtr).
- **Kirish kodlari** — yangi admin (ismi, lavozimi, kod yoki avtomatik), kodni almashtirish, bir bosishda bloklash. Boshliq o‘zini va oxirgi faol boshliq kodini bloklay olmaydi.

## API

| Endpoint | Vazifasi |
| --- | --- |
| `POST /api/leads` | Veb-formadan yangi ariza. Javob: `{ "ticketNumber": "SK-1001" }` |
| `POST /api/chat` | AI maslahatchi. Javob matn oqimi (streaming) ko‘rinishida, sessiya ID `X-Chat-Session-Id` sarlavhasida qaytadi. Limit: daqiqasiga 10 ta xabar (429) |
| `POST /api/telegram/webhook` | Telegram xabarlari (Vercel). Faqat Telegramning maxfiy sarlavhasi bilan, aks holda `401` |
| `GET /api/public/info?lang=uz\|ru\|en` | Bog‘cha haqidagi barcha faol ma’lumotlar tanlangan tilda |
| `POST /api/admin/auth/login`, `POST /api/admin/auth/logout` | Admin kirish (`{ "code": "..." }`) va chiqish |
| `GET /api/admin/leads`, `PATCH /api/admin/leads/[id]`, `GET /api/admin/leads/export` | Arizalar ro‘yxati (filtrlar: `q`, `status`, `lang`, `source`, `due`, `page`), qo‘ng‘iroq natijasi, CSV eksport |
| `/api/admin/groups`, `/schedule`, `/menu`, `/knowledge` | `GET`, `POST`; `/[id]` uchun `PATCH`, `DELETE` |
| `GET`, `PUT /api/admin/settings` | Bog‘chaning umumiy ma’lumotlari |
| `GET`, `POST /api/director/codes`, `PATCH /api/director/codes/[id]` | Kirish kodlari (faqat boshliq) |
| `POST /api/director/assistant` | Boshliqning AI tahlilchisi (`{ "messages": [...] }`, matn oqimi). Eski manzil `/api/director/copilot` ham ishlaydi |
| `POST /api/ai/analyze-session` | Suhbatni qayta tahlil qilish (`{ "sessionId" }` → `{ sentiment, topic, unanswered, openQuestion }`), faqat admin/boshliq. Odatda chat javobidan keyin avtomatik ishlaydi |
| `GET /api/director/report?month=YYYY-MM` | Oylik hisobot, CSV |

Barcha `/api/admin/*` so‘rovlari sessiya talab qiladi (aks holda `401`); `/api/director/*` — boshliq sessiyasi (`401` / `403`).

## Loyiha tuzilmasi

```
prisma/
  schema.prisma        Lead, AgeGroup, DailySchedule, WeeklyMenu, KnowledgeBase,
                       ChatSession/ChatMessage, SiteSettings, Testimonial, GalleryItem, TelegramUser
  seed.ts              3 tildagi namunaviy ma'lumotlar (20 ta savol-javob)
                       AdminAccessCode — kirish kodlari (xesh), AdminActivity — admin jurnali
src/
  app/[locale]/        sayt sahifasi va layout
  app/admin/           admin panel (alohida root layout)
  app/director/        boshliq paneli (alohida root layout, forbidden.tsx — 403)
  app/api/             leads, chat, telegram/webhook, public/info, admin/*
  bot/                 Telegram bot (index.ts — kompyuterda, webhook.ts — Vercel’da ishga tushirish, create-bot.ts — mantiq, texts.ts — 3 til)
  components/          bo'limlar, ariza modali, chat vidjeti; admin/ — panel komponentlari
  i18n/                til marshrutlari (next-intl)
  lib/                 ma'lumotlar qatlami, validatsiya, AI bilimlar bazasi; admin/ — sessiya, kodlar, CRUD;
                       director/ — davrlar, KPI, reyting, suhbat tahlili, AI yordamchi
  messages/            uz.json, ru.json, en.json; admin/ — panel tarjimalari
  proxy.ts             tilga yo'naltirish (/admin va /director bundan mustasno)
scripts/admin-code.ts  kirish kodlarini yaratish/o'chirish
tests/                 Vitest: unit/, api/, components/
```

Bog‘cha ma’lumotlari kodga yozilmagan, ular bazadan o‘qiladi. Sahifa ma’lumotlari bir necha daqiqa keshlanadi (`site-data` tegi). Admin panel o‘zgartirish saqlagach, shu teg darhol yangilanadi.

## Ishga tushirishdan oldin

Seed'dagi quyidagi ma’lumotlar **namuna**, ularni bog‘changizning haqiqiy ma’lumotlari bilan almashtiring:

- `.env` dagi `NEXT_PUBLIC_SITE_URL` ni haqiqiy domen bilan almashtiring, `ADMIN_SECRET` ga yangi tasodifiy kalit yozing;
- telefon raqamlari, email, manzil, xarita koordinatalari, Telegram/Instagram havolalari (`SiteSettings`);
- narxlar, bo‘sh o‘rinlar, chegirmalar va savol-javoblar;
- ota-onalar fikrlari — faqat haqiqiy ota-onalarning roziligi bilan olingan fikrlarni joylang;
- galereyadagi illyustratsiyalar (`public/gallery/*.svg`) — bog‘changizning haqiqiy fotosuratlari bilan.
