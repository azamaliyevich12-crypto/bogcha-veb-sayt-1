# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Loyiha nomi:** SmartKids — Zamonaviy Bolalar Bog‘chasi Veb-platformasi va AI Maslahatchi **Versiya:** 1.1 (MVP — Ota-onalar uchun 3 tilli asosiy veb-sayt) **Maqsad:** Claude Code orqali yuqori konversiyali, zamonaviy dizaynga ega veb-sayt, onlayn ro‘yxatdan o‘tish tizimi hamda bog‘cha ma’lumotlari asosida **O‘zbek, Rus va Ingliz** tillarida javob beruvchi AI yordamchini ishlab chiqish. **Ekotizim rejasi:** 1-bosqich: Veb-sayt + AI (ushbu PRD) $\rightarrow$ 2-bosqich: Admin Panel $\rightarrow$ 3-bosqich: Telegram Bot.

---

## 1. Loyiha haqida umumiy ma’lumot (Product Overview)

### 1.1. Muammo va Yechim

Ota-onalar farzandlari uchun bog‘cha tanlashda ko‘pincha to‘liq ma’lumot (kun tartibi, ovqatlanish menyusi, to‘lovlar, tarbiyachilar malakasi, bo‘sh o‘rinlar) topishga qiynalishadi va bog‘cha ma’muriyatiga qo‘ng‘iroq qilib kutishlariga to‘g‘ri keladi. **Yechim:** Ota-onalarga birinchi soniyadanoq ishonch va iliqlik bag‘ishlovchi veb-sayt yaratish. Saytda bog‘cha haqidagi barcha ma’lumotlar 3 tilda (O‘zbek, Rus, Ingliz) shaffof ko‘rsatiladi, 24/7 ishlaydigan **AI Maslahatchi** ota-onalarning barcha savollariga o‘zlari tanlagan yoki yozgan tilda aniq javob beradi va **Onlayn Ariza / Ekskursiyaga yozilish** orqali bolani ro‘yxatga qo‘yish imkonini beradi.

### 1.2. Maqsadli auditoriya

* **Asosiy foydalanuvchilar:** 1.5 yoshdan 7 yoshgacha farzandi bor mahalliy va xorijiy (expat) ota-onalar (24–42 yosh).
* **Ularning asosiy ehtiyojlari:** Xavfsizlik, sifatli ta’lim va tarbiya, sog‘lom ovqatlanish, qulay narx va tezkor aloqa.

---

## 2. UI/UX Dizayn va Vizual Konsepsiya (Jalb qiluvchi dizayn)

Saytga kirgan foydalanuvchi o‘zini xavfsiz, quvnoq va professional muhitga tushgandek his qilishi shart.

### 2.1. Ranglar palitrasi (Color Palette)

* **Asosiy fon (Background):** Iliq qaymoqrang / och oq (`#FFFDF9`) — ko‘zni charchatmaydi va yumshoqlik beradi.
* **Asosiy urg‘u (Primary Accent):** Quyoshli sariq / iliq apelsin (`#FF9F1C`) — quvonch va bolalik energiyasi.
* **Ikkinchi urg‘u (Secondary Accent):** Yumshoq osmon ko‘ki (`#2EC4B6` yoki `#4EA8DE`) — ishonch, xavfsizlik va xotirjamlik.
* **Matnlar (Text):** To‘q ko‘mir rang (`#1E293B`) va ikkilamchi kulrang (`#64748B`).

### 2.2. Tipografiya va Shakllar

* **Shriftlar:** Kirill va Lotin alifbolarini mukammal qo‘llab-quvvatlovchi, sarlavhalar uchun yumaloq, do‘stona shriftlar (`Nunito` yoki `Comfortaa`), asosiy matnlar uchun o‘qishga qulay (`Plus Jakarta Sans` yoki `Inter`).
* **UI Elementlar:** Barcha kartochkalar, tugmalar va rasmlar yumaloq burchaklarga (`border-radius: 20px` – `24px`) ega bo‘lishi kerak.
* **Mikro-animatsiyalar (Framer Motion):** Sahifa skroll bo‘lganda elementlarning yumshoq paydo bo‘lishi, tugmalar bosilganda yengil prujina effekti (`spring animation`), suzib yuruvchi dekorativ shakllar (bulutlar, yulduzchalar).

### 2.3. Ko‘p tillilik (Localization — `UZ`, `RU`, `EN`)

* Sayt **O‘zbek (Lotin)**, **Rus** va **Ingliz** tillarida to‘liq ishlashi kerak (`next-intl` yoki i18n arxitekturasi orqali).
* Yuqori menyuda (Navbar) qulay til tanlash tugmasi (`UZ | RU | EN` dropdown yoki pill-switcher) bo‘lishi shart.
* Til almashtirilganda nafaqat interfeys matnlari, balki ma’lumotlar bazasidan keladigan guruh nomlari, kun tartibi, menyu va AI maslahatchi tili ham avtomatik shu tilga o‘tishi kerak.

---

## 3. Veb-sayt Tuzilmasi va Funksional Talablar

### 3.1. Bosh sahifa (Landing Page) bo‘limlari

1. **Navbar (Yuqori menyu — Sticky):**
   * Bog‘cha logotipi.
   * Havolalar: *Biz haqimizda*, *Dasturlar va Yosh guruhlari*, *Kun tartibi va Menyu*, *Narxlar*, *Galereya*, *Aloqa* (tanlangan tilga mos ravishda).
   * Til tanlash (`UZ | RU | EN`) va asosiy CTA tugma: **"Ro‘yxatdan o‘tish"**.
2. **Hero Section (Birinchi ekran):**
   * E’tiborni tortuvchi sarlavha (masalan: *"Farzandingizning baxtli kelajagi shu yerdan boshlanadi"*).
   * Qisqa tavsif va 2 ta tugma: **"Bepul ekskursiyaga yozilish"** (Asosiy tugma) va **"AI Maslahatchidan so‘rash"** (Chatni ochadi).
   * O‘ng tomonda baxtli bolalar va zamonaviy bog‘cha muhiti tasvirlangan yuqori sifatli rasm/kollaj hamda ishonch indikatorlari (masalan: *24/7 Video kuzatuv*, *5 mahal halol ovqat*, *Ingliz tili va IT asoslari*).
3. **Nega aynan biz? (Afzalliklar bloki):**
   * 4–6 ta chiroyli ikonkali kartochkalar: Xavfsizlik va FaceID/kamera nazorati, Ekologik toza ovqatlanish, Malakali pedagoglar va psixolog, Kichik guruhlar (maksimal 12–15 bola).
4. **Yosh guruhlari va Ta’lim dasturlari (Interactive Tabs):**
   * Foydalanuvchi farzandining yoshini tanlaydi:
     * *Ilk rivojlanish (1.5 – 3 yosh)*
     * *Kichik guruh (3 – 4 yosh)*
     * *O‘rta guruh (4 – 5 yosh)*
     * *Maktabga tayyorlov (5 – 7 yosh)*
   * Har bir tabda guruh sig‘imi, mashg‘ulotlar ro‘yxati va oylik to‘lov ko‘rsatiladi.
5. **Kun tartibi va Haftalik Menyu (Ota-onalar eng ko‘p qiziqadigan qism):**
   * Soatbay kun tartibi (08:00 Qabul $\rightarrow$ 08:30 Nonushta $\rightarrow$ 09:30 Mashg‘ulotlar $\rightarrow$ ... $\rightarrow$ 18:00 Uyga qaytish).
   * Haftalik taomnoma (Dushanba–Juma/Shanba) ko‘rish imkoniyati.
6. **Fotogalereya va Virtual Tur:**
   * O‘yin xonalari, yotoqxona, oshxona va hovli rasmlari (Lightbox — kattalashtirib ko‘rish funksiyasi bilan).
7. **Ota-onalar fikrlari (Testimonials) va FAQ:**
   * Real ota-onalar izohlari karuseli.
   * Eng ko‘p beriladigan savollar (Accordion ko‘rinishida).
8. **Footer (Pastki qism):**
   * Manzil (interaktiv xarita bilan), ish vaqti, telefon raqamlar, ijtimoiy tarmoqlar (Telegram, Instagram).

---

## 4. Asosiy Funksional Modullar

### 4.1. Onlayn Ro‘yxatdan O‘tish va Ariza Topshirish Tizimi

Foydalanuvchi saytning istalgan joyidan **"Ro‘yxatdan o‘tish"** tugmasini bosganda qulay **Modal oyna** ochiladi (yoki alohida sahifaga o‘tadi).

* **Ariza turi (Tanlov):**
  1. *Bog‘chaga qabul uchun ariza topshirish*
  2. *Bog‘chani ko‘rishga (ekskursiyaga) yozilish*
* **Forma maydonlari (Validation bilan):**
  * Ota-onaning F.I.Sh (Majburiy)
  * Telefon raqami (`+998 XX XXX XX XX` maskasi bilan, majburiy)
  * Telegram username (Ixtiyoriy, bog‘lanish oson bo‘lishi uchun)
  * Farzandining ismi va tug‘ilgan sanasi / yoshi (Majburiy)
  * Tanlangan guruh (Yoshiga qarab avtomatik taklif qilinadi)
  * Qo‘shimcha izoh / allergiya yoki maxsus talablar (Ixtiyoriy)
* **Natija:**
  * Ariza yuborilgach, ma’lumotlar bazaga saqlanadi (foydalanuvchi qaysi tilda ariza topshirgani `preferredLang` ham saqlanadi).
  * Foydalanuvchiga noyob **Ariza ID raqami** (masalan: `#SK-1042`) ko‘rsatiladi va tanlangan tilda tasdiqlash xabari chiqadi.
  * *(Kelajakdagi integratsiya uchun tayyor webhook)*: Yangi ariza tushishi bilan Telegram bot orqali adminga bildirishnoma yuborishga tayyor API endpoint.

### 4.2. Bog‘cha AI Maslahatchisi (Ko‘p tilli AI Chatbot Assistant)

Saytning o‘ng pastki burchagida doimiy ko‘rinib turuvchi, yoqimli avatarli **AI Chat Widget** joylashadi.

* **AI Vazifasi:**
  * Ota-onalarning bog‘cha haqidagi istalgan savollariga (narxlar, bo‘sh o‘rinlar, kerakli hujjatlar, ovqatlanish, darslar, manzil, chegirmalar) 24/7 rejimda **O‘zbek, Rus yoki Ingliz** tillarida darhol javob berish.
  * AI foydalanuvchi qaysi tilda savol bersa (yoki saytda qaysi til tanlangan bo‘lsa), avtomatik o‘sha tilda muloyim va aniq javob qaytaradi.
* **Tezkor savol tugmalari (Quick Prompts):** Chat ochilganda foydalanuvchi tanlagan tilga (`UZ`, `RU`, `EN`) mos tayyor tugmalar chiqadi:
  * *UZ:* "Oylik to‘lov qancha?", "Qabul uchun qanday hujjatlar kerak?", "Kunlik menyuda nimalar bor?", "Bo‘sh o‘rinlar bormi?"
  * *RU:* "Сколько стоит обучение?", "Какие документы нужны?", "Какое меню на неделю?", "Есть ли свободные места?"
  * *EN:* "What is the monthly fee?", "What documents are required?", "What is the weekly menu?", "Are there available spots?"
* **Texnik ishlash prinsipi (RAG / Knowledge Base):**
  * AI faqatgina bog‘chaga oid **Bilimlar bazasi (Knowledge Base)** va ma’lumotlar bazasidagi real ma’lumotlar asosida javob berishi kerak (System Prompt orqali qat’iy chegaralanadi, bog‘chaga aloqasi bo‘lmagan mavzularda muloyimlik bilan bog‘cha mavzusiga qaytaradi).
  * **Lead Generation (AI ichida ro‘yxatga olish):** Agar ota-ona suhbat davomida farzandini yozdirmoqchi ekanligini aytsa, AI suhbatning o‘zida ism, telefon raqam va bola yoshini so‘rab, arizani to‘g‘ridan-to‘g‘ri bazaga saqlay oladi (Function Calling / Tool Use).
  * **Admin panelga moslashuvchanlik:** Bog‘cha ma’lumotlari (narxlar, menyu, qoidalar) kod ichiga qattiq yozilmasdan (hardcode qilinmasdan), ma’lumotlar bazasidagi `KnowledgeBase` va `Settings` jadvallaridan o‘qilishi shart.

---

## 5. Texnik Arxitektura va Stack (Claude Code uchun)

Loyiha kelajakda Admin Panel va Telegram Bot bilan yagona bazada muammosiz ishlashi uchun quyidagi zamonaviy va kengayuvchan (scalable) texnologiyalar tavsiya etiladi:

* **Frontend & Fullstack Framework:** Next.js 14+ (App Router) + TypeScript
* **Internationalization (i18n):** `next-intl` (URL marshrutlash `/uz`, `/ru`, `/en` yoki cookie/state orqali 3 tilli qo‘llab-quvvatlash)
* **Styling & UI:** Tailwind CSS + Shadcn/UI + Framer Motion (animatsiyalar uchun) + Lucide React (ikonkalar)
* **Database & ORM:** PostgreSQL (Supabase yoki lokal PostgreSQL) + Prisma ORM
* **AI Integratsiya:** Vercel AI SDK (`ai`) + OpenAI API (`gpt-4o-mini` yoki `gpt-4o`) — Streaming javoblar (harfma-harf yozilishi) va Tool Calling (ariza yaratish) uchun.
* **Validatsiya:** Zod + React Hook Form

---

## 6. Ma’lumotlar Bazasi Strukturasi (Database Schema — 3 til, Admin Panel va TG Bot uchun poydevor)

Claude Code loyihani qurayotganda barcha kontent jadvallarida **3 til (`Uz`, `Ru`, `En`)** uchun maydonlarni yaratishi shart:

1. **`Lead` (Arizalar / Ro‘yxatdan o‘tganlar):**
   * `id`, `ticketNumber` (masalan: `SK-1001`), `type` (`ENROLLMENT` | `TOUR`), `parentName`, `phone`, `telegramUsername`, `childName`, `childAge`, `groupId`, `preferredLang` (`UZ` | `RU` | `EN`), `notes`, `status` (`NEW` | `CONTACTED` | `SCHEDULED` | `ENROLLED` | `REJECTED`), `source` (`WEBSITE_FORM` | `AI_CHAT` | `TELEGRAM_BOT`), `createdAt`.
2. **`AgeGroup` (Yosh guruhlari va Narxlar):**
   * `id`, `nameUz`, `nameRu`, `nameEn`, `ageRange`, `descriptionUz`, `descriptionRu`, `descriptionEn`, `monthlyFee`, `capacity`, `availableSpots`, `featuresUz` (JSON), `featuresRu` (JSON), `featuresEn` (JSON).
3. **`DailySchedule` & `WeeklyMenu` (Kun tartibi va Menyu):**
   * Har bir band uchun `titleUz`, `titleRu`, `titleEn`, `descriptionUz`, `descriptionRu`, `descriptionEn` maydonlari bilan.
4. **`KnowledgeBase` (AI Bilimlar bazasi):**
   * `id`, `category`, `questionUz`, `answerUz`, `questionRu`, `answerRu`, `questionEn`, `answerEn`, `isActive`. (AI har bir so‘rovda faol bilimlarni kontekst sifatida oladi).
5. **`ChatSession` & `ChatMessage` (AI suhbatlar tarixi):**
   * `language` (`UZ` | `RU` | `EN`), xabarlar tarixi (keyinchalik Admin panelda tahlil qilish uchun).
6. **`SiteSettings` (Umumiy sozlamalar):**
   * Bog‘cha nomi, telefon raqamlari, manzil (`addressUz`, `addressRu`, `addressEn`), koordinatalar, ish vaqti, ijtimoiy tarmoq havolalari.

---

## 7. API Endpointlar (Keyingi bosqichlarga tayyor REST/Server Actions)

* `POST /api/leads` — Yangi ariza yaratish (Veb-forma va AI chatdan keladi).
* `POST /api/chat` — AI Maslahatchi bilan muloqot (Streaming + KnowledgeBase konteksti + `createLead` tool + tilni avtomatik aniqlash).
* `GET /api/public/info?lang=uz|ru|en` — Bog‘cha haqidagi barcha faol ma’lumotlarni tanlangan tilda olish.

---

## 8. Acceptance Criteria (Qabul qilish mezonlari)

1. Sayt barcha qurilmalarda (Mobil, Planshet, Desktop) mukammal (100% responsive) ochiladi.
2. Dizayn bolalar bog‘chasiga xos iliq, yorqin va zamonaviy ko‘rinishga ega, animatsiyalar ravon ishlaydi.
3. **O‘zbek (`UZ`), Rus (`RU`) va Ingliz (`EN`)** tillari o‘rtasida almashish saytning barcha qismlarida (statik matnlar va bazadan keladigan kontentlarda) 100% ishlaydi.
4. Ro‘yxatdan o‘tish formasi validatsiyadan o‘tadi va ma’lumotni bazaga saqlab, ariza raqamini ko‘rsatadi.
5. AI Maslahatchi bog‘cha haqidagi savollarga uchala tilda ham aniq javob beradi va chat ichidan ham ro‘yxatga ola oladi.
6. Baza seed (`prisma/seed.ts`) faylida namuna sifatida realistik bog‘cha ma’lumotlari (guruhlar, narxlar, kun tartibi, menyu va 15+ AI savol-javob bazasi) **uchala tilda (`UZ`, `RU`, `EN`)** to‘liq kiritilgan bo‘ladi.