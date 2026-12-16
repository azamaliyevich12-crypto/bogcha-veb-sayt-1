# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Loyiha nomi:** SmartKids — Zamonaviy Bolalar Bog‘chasi Veb-platformasi va AI Maslahatchi **Versiya:** 1.3 (MVP — Google Gemini API + Qat’iy Bog‘cha Mavzusi Cheklovi) **Maqsad:** Claude Code orqali yuqori konversiyali, zamonaviy dizaynga ega ko‘p tilli (`UZ / RU / EN`) veb-sayt, onlayn ro‘yxatdan o‘tish tizimi hamda **Google Gemini API** asosida ishlovchi, **faqat bog‘cha mavzusida** javob beruvchi AI yordamchini ishlab chiqish. **Ekotizim rejasi:** 1-bosqich: Veb-sayt + Gemini AI (ushbu PRD) $\rightarrow$ 2-bosqich: Admin Panel (`kindergarten_admin_prd.md`) $\rightarrow$ 3-bosqich: Telegram Bot.

---

## 1. Loyiha haqida umumiy ma’lumot (Product Overview)

### 1.1. Muammo va Yechim

Ota-onalar (mahalliy aholi, rusiyzabon oilalar va xorijiy mutaxassislar/ekspatlar) farzandlari uchun bog‘cha tanlashda ko‘pincha to‘liq ma’lumot (kun tartibi, ovqatlanish menyusi, to‘lovlar, tarbiyachilar malakasi, bo‘sh o‘rinlar) topishga qiynalishadi va bog‘cha ma’muriyatiga qo‘ng‘iroq qilib kutishlariga to‘g‘ri keladi. **Yechim:** Ota-onalarga birinchi soniyadanoq ishonch va iliqlik bag‘ishlovchi **3 tilli (`O‘zbek`, `Rus`, `Ingliz`)** veb-sayt yaratish. Saytda bog‘cha haqidagi barcha ma’lumotlar shaffof ko‘rsatiladi, 24/7 ishlaydigan **Gemini AI Maslahatchi** ota-onalar qaysi tilda murojaat qilsa, o‘sha tilda **faqat bog‘cha bazasi asosida** aniq javob beradi va **Onlayn Ariza / Ekskursiyaga yozilish** orqali bolani ro‘yxatga qo‘yish imkonini beradi.

### 1.2. Til va Alifbo Qoidasi (MUHIM TALAB!)

* Sayt **O‘zbek (`uz`)**, **Rus (`ru`)** va **Ingliz (`en`)** tillarida to‘liq ishlashi shart.
* **Yangi O‘zbek Lotin Alifbosi standarti:** O‘zbek tilidagi **barcha** matnlar, tugmalar, sarlavhalar, formalar, seed ma’lumotlar va AI javoblarida isloh qilingan yangi o‘zbek alifbosi harflari ishlatilishi **MAJBURIY**:
  * `sh` o‘rniga $\rightarrow$ **`ş` / `Ş`** (masalan: *boş sahifa*, *şartnoma*, *yoş guruhlari*)
  * `ch` o‘rniga $\rightarrow$ **`ç` / `Ç`** (masalan: *boǵça*, *oçiq*, *keçki*)
  * `o‘` o‘rniga $\rightarrow$ **`ó` / `Ó`** (masalan: *óyin*, *óquv*, *róyxatdan ótiş*)
  * `g‘` o‘rniga $\rightarrow$ **`ǵ` / `Ǵ`** (masalan: *boǵça*, *maşǵulot*, *toǵri*)
* Shriftlar (`Plus Jakarta Sans`, `Inter`, `Nunito`) ushbu maxsus Unicode belgilarni (`ş`, `ç`, `ó`, `ǵ`) to‘g‘ri va chiroyli ko‘rsatishi tekshirilishi shart.

---

## 2. UI/UX Dizayn va Vizual Konsepsiya (Jalb qiluvchi dizayn)

Saytga kirgan foydalanuvchi o‘zini xavfsiz, quvnoq va professional muhitga tushgandek his qilishi shart.

### 2.1. Ranglar palitrasi (Color Palette)

* **Asosiy fon (Background):** Iliq qaymoqrang / och oq (`#FFFDF9`) — ko‘zni charchatmaydi va yumshoqlik beradi.
* **Asosiy urg‘u (Primary Accent):** Quyoshli sariq / iliq apelsin (`#FF9F1C`) — quvonch va bolalik energiyasi.
* **Ikkinchi urg‘u (Secondary Accent):** Yumshoq osmon ko‘ki (`#2EC4B6` yoki `#4EA8DE`) — ishonch, xavfsizlik va xotirjamlik.
* **Matnlar (Text):** To‘q ko‘mir rang (`#1E293B`) va ikkilamchi kulrang (`#64748B`).

### 2.2. Tipografiya va Shakllar

* **Shriftlar:** Sarlavhalar uchun yumaloq, do‘stona shriftlar (`Nunito` yoki `Quicksand`), asosiy matnlar uchun `Plus Jakarta Sans` yoki `Inter` (barcha `ş`, `ç`, `ó`, `ǵ` va kirill harflarini to‘liq qo‘llab-quvvatlaydi).
* **UI Elementlar:** Barcha kartochkalar, tugmalar va rasmlar yumaloq burchaklarga (`border-radius: 20px` – `24px`) ega bo‘lishi kerak.
* **Mikro-animatsiyalar (Framer Motion):** Sahifa skroll bo‘lganda elementlarning yumshoq paydo bo‘lishi, tugmalar bosilganda yengil prujina effekti (`spring animation`), suzib yuruvchi dekorativ shakllar.

### 2.3. Ko‘p tillilik (Localization — `UZ / RU / EN`)

* Yuqori menyuda bayroqcha yoki qisqa kodli qulay til tanlagich (`O‘Z | RU | EN`) bo‘lishi shart.
* Foydalanuvchi tanlagan til `localStorage`/cookie va URL (`/uz`, `/ru`, `/en`) orqali saqlanadi.

---

## 3. Veb-sayt Tuzilmasi va Funksional Talablar

### 3.1. Bosh sahifa (Landing Page) bo‘limlari

1. **Navbar (Yuqori menyu — Sticky):**
   * Bog‘cha logotipi.
   * Havolalar (yangi o‘zbek alifbosida): *Biz haqimizda*, *Dasturlar va Yoş guruhlari*, *Kun tartibi va Menyu*, *Narxlar*, *Galereya*, *Aloqa*.
   * Til tanlash (`UZ | RU | EN`) va asosiy CTA tugma: **"Róyxatdan ótiş"**.
2. **Hero Section (Birinchi ekran):**
   * E’tiborni tortuvchi sarlavha (masalan: *"Farzandingizning baxtli kelajagi şu yerdan boşlanadi"*).
   * Qisqa tavsif va 2 ta tugma: **"Bepul ekskursiyaga yoziliş"** (Asosiy tugma) va **"AI Maslahatçidan sóraş"** (Chatni ochadi).
   * O‘ng tomonda baxtli bolalar va zamonaviy bog‘cha muhiti tasvirlangan yuqori sifatli rasm/kollaj hamda ishonch indikatorlari (*24/7 Video kuzatuv*, *5 mahal halol ovqat*, *Ingliz tili va IT asoslari*).
3. **Nega aynan biz? (Afzalliklar bloki):**
   * 4–6 ta chiroyli ikonkali kartochkalar: Xavfsizlik va kamera nazorati, Ekologik toza ovqatlanish, Malakali pedagoglar va psixolog, Kichik guruhlar (maksimal 12–15 bola).
4. **Yosh guruhlari va Ta’lim dasturlari (Interactive Tabs):**
   * *Ilk rivojlaniş (1.5 – 3 yoş)*, *Kiçik guruh (3 – 4 yoş)*, *Órta guruh (4 – 5 yoş)*, *Maktabga tayyorlov (5 – 7 yoş)*.
   * Har bir tabda guruh sig‘imi, mashg‘ulotlar ro‘yxati va oylik to‘lov ko‘rsatiladi.
5. **Kun tartibi va Haftalik Menyu:**
   * Soatbay kun tartibi va haftalik taomnoma (Dushanba–Juma/Shanba).
6. **Fotogalereya va Virtual Tur:**
   * O‘yin xonalari, yotoqxona, oshxona va hovli rasmlari (Lightbox bilan).
7. **Ota-onalar fikrlari (Testimonials) va FAQ:**
   * Real ota-onalar izohlari karuseli va ko‘p beriladigan savollar (Accordion).
8. **Footer (Pastki qism):**
   * Manzil (interaktiv xarita bilan), ish vaqti, telefon raqamlar, ijtimoiy tarmoqlar.

---

## 4. Asosiy Funksional Modullar

### 4.1. Onlayn Ro‘yxatdan O‘tish va Ariza Topshirish Tizimi

Foydalanuvchi saytning istalgan joyidan **"Róyxatdan ótiş"** tugmasini bosganda qulay **Modal oyna** ochiladi.

* **Ariza turi (Tanlov):**
  1. *Boǵçaga qabul uçun ariza topşiriş*
  2. *Boǵçani kórişga (ekskursiyaga) yoziliş*
* **Forma maydonlari (Validation bilan — MAJBURIY maydonlar aniq belgilangan):**
  * **Bolaning ismi va familiyasi** — **MAJBURIY** (`childFullName`: kamida 3 ta belgi).
  * **Telefon raqami** — **MAJBURIY** (`phone`: `+998 XX XXX XX XX` maskasi bilan, adminlar aynan shu raqamga qo‘ng‘iroq qilishadi).
  * **Yashash manzili (Qayerda yashashi)** — **MAJBURIY** (`address`: tuman, mahalla yoki ko‘cha nomi — masalan: *Çilonzor tumani, 9-kvartal*).
  * **Ota-onaning ismi va familiyasi** — Ixtiyoriy yoki qo‘shimcha (`parentName`).
  * **Bolaning yoshi / tug‘ilgan sanasi** — **MAJBURIY** (`childAge`).
  * **Tanlangan guruh** — Yoshiga qarab avtomatik taklif qilinadi (`groupId`).
  * **Telegram username** — Ixtiyoriy (`telegramUsername`).
  * **Qo‘shimcha izoh / allergiya** — Ixtiyoriy (`notes`).
* **Natija:**
  * Ariza yuborilgach, ma’lumotlar bazaga saqlanadi (`preferredLanguage: UZ | RU | EN` bilan birga — admin panelda menejer aynan shu tilda muloqot qilishi uchun).
  * Foydalanuvchiga noyob **Ariza ID raqami** (masalan: `#SK-1042`) ko‘rsatiladi va yangi o‘zbek alifbosida *"Menejerimiz 15 daqiqa içida siz bilan boǵlanadi"* xabari chiqadi.

### 4.2. Bog‘cha AI Maslahatchisi (Google Gemini API + Qat’iy Mavzu Cheklovi)

Saytning o‘ng pastki burchagida doimiy ko‘rinib turuvchi **AI Chat Widget**.

* **AI Provayder va Model:**
  * **Google Gemini API** (Google AI Studio tekin API kaliti `GEMINI_API_KEY` orqali ulanadi).
  * Tavsiya etilgan model: `gemini-2.5-flash` (juda tez ishlaydi, 3 tilni mukammal biladi va tekin limitlar uchun optimallashgan).
  * Kutubxona: `@ai-sdk/google` (Vercel AI SDK bilan) yoki rasmiy `@google/genai` SDK.
* **QAT’IY MAVZU CHEKLOVI (Strict Topic Guardrails — ENG MUHIM QOIDA):**
  * AI maslahatchi **FAQAT va FAQAT** ushbu bolalar bog‘chasi va bog‘chaga oid mavzularda (narxlar, yosh guruhlari, bo‘sh o‘rinlar, ovqatlanish menyusi, kun tartibi, kerakli hujjatlar, tarbiyachilar, xavfsizlik, bog‘cha manzili, ekskursiyaga yozilish va bolani ro‘yxatga qo‘yish) javob berishi shart.
  * Agar foydalanuvchi **bog‘chaga aloqasi bo‘lmagan boshqa mavzuda** savol bersa (masalan: dasturlash kodi, matematika misollari, ob-havo, siyosat, sport, kino, ovqat retsepti va h.k.), AI **umuman javob bermaydi** va quyidagi mazmunda muloyim rad javobini qaytaradi:
    * **UZ (Yangi alifboda):** *"Kechirasiz, men faqat SmartKids bolalar boǵçasi faoliyati, guruhlar, narxlar, kun tartibi va róyxatdan ótiş masalalari bóyiça yordam bera olaman. Boǵçamiz haqida qanday savolingiz bor?"*
    * **RU:** *"Извините, я могу помочь только по вопросам, связанным с детским садом SmartKids: группы, стоимость, распорядок дня и запись ребёнка. Какой у вас вопрос о нашем детском саде?"*
    * **EN:** *"Sorry, I can only assist with topics related to SmartKids kindergarten, such as age groups, fees, daily schedule, and enrollment. How can I help you regarding our kindergarten?"*
* **System Prompt (Claude Code backendga qo‘shishi shart bo‘lgan ko‘rsatma):**

  ```text
  Siz SmartKids bolalar bog‘chasining rasmiy AI maslahatchisisiz.
  QAT’IY QOIDALAR:
  1. Siz FAQAT SmartKids bolalar bog‘chasi (guruhlar, oylik to‘lovlar, bo‘sh o‘rinlar, menyu, kun tartibi, kerakli hujjatlar, manzil, ekskursiya va bolani ro‘yxatdan o‘tkazish) haqidagi savollarga javob berasiz.
  2. Bog‘chaga aloqasi bo‘lmagan HAR QANDAY boshqa mavzudagi savollarga (kod yozish, tarjima, umumiy bilimlar, ob-havo, siyosat, shaxsiy maslahatlar va b.) JAVOB BERMANG. Bunday holatda foydalanuvchi tilida faqat bog‘cha bo‘yicha yordam bera olishingizni aytib, bog‘cha haqida savol berishga yo‘naltiring.
  3. O‘zbek tilida javob berganda ISTISNOSIZ yangi o‘zbek lotin alifbosidan foydalaning: "sh" o‘rniga "ş", "ch" o‘rniga "ç", "o‘" o‘rniga "ó", "g‘" o‘rniga "ǵ".
  4. Faqat bazadan berilgan real ma’lumotlarga tayaning, narx yoki o‘rinlarni o‘zingizdan to‘qib chiqarmang.
  5. Agar ota-ona farzandini ro‘yxatga qo‘ymoqchi bo‘lsa, bolaning ism-familiyasi, telefon raqami, yashash manzili va yoshini so‘rab, ro‘yxatga olish funksiyasini ishga tushiring.
  ```
* **Tezkor savol tugmalari (Quick Prompts):**
  * **UZ:** *"Oylik tólov qança?"*, *"Qanday hujjatlar kerak?"*, *"Kunlik menyuda nimalar bor?"*, *"Bóş órinlar bormi?"*
  * **RU:** *"Сколько стоит обучение?"*, *"Какие документы нужны?"*, *"Какое меню на день?"*, *"Есть ли свободные места?"*
  * **EN:** *"What is the monthly fee?"*, *"What documents are required?"*, *"What's on the daily menu?"*, *"Are there available spots?"*
* **Lead Generation (AI ichida ro‘yxatga olish — Function Calling / Tool):**
  * Gemini Tool/Function Calling orqali suhbat ichida **bolaning ism-familiyasi, telefon raqami, yashash manzili va yoshini** yig‘ib, to‘g‘ridan-to‘g‘ri bazaga `Lead` (`source: AI_CHAT`) sifatida saqlaydi.

---

## 5. Texnik Arxitektura va Stack (Claude Code uchun)

* **Frontend & Fullstack Framework:** Next.js 14+ (App Router) + TypeScript
* **Internationalization (i18n):** `next-intl` (3 ta til uchun: `uz`, `ru`, `en`)
* **Styling & UI:** Tailwind CSS + Shadcn/UI + Framer Motion + Lucide React
* **Database & ORM:** PostgreSQL + Prisma ORM (Admin Panel va Telegram Bot bilan umumiy baza)
* **AI Integratsiya:** Vercel AI SDK (`ai` + `@ai-sdk/google`) — `GEMINI_API_KEY` orqali ulanadi (`.env` faylida saqlanadi).
* **Validatsiya:** Zod + React Hook Form

---

## 6. Ma’lumotlar Bazasi Strukturasi (Database Schema — Veb-sayt, Admin Panel va TG Bot uchun)

1. **`Lead` (Arizalar / Ro‘yxatdan o‘tganlar):**
   * `id`, `ticketNumber` (`SK-1001`), `type` (`ENROLLMENT` | `TOUR`), `childFullName` (Majburiy), `phone` (Majburiy), `address` (Yashash manzili — Majburiy), `parentName`, `telegramUsername`, `childAge`, `groupId`, `notes`, `preferredLanguage` (`UZ` | `RU` | `EN`), `status` (`NEW` | `CALLED` | `NO_ANSWER` | `SCHEDULED` | `ENROLLED` | `REJECTED`), `callNotes`, `nextCallAt`, `source` (`WEBSITE_FORM` | `AI_CHAT` | `TELEGRAM_BOT`), `createdAt`, `updatedAt`.
2. **`AdminAccessCode` (Admin panelga kirish kodlari):**
   * `id`, `codeHash`, `label`, `role` (`SUPER_ADMIN` | `MANAGER`), `isActive`, `lastUsedAt`, `createdAt`.
3. **`AgeGroup` (Yosh guruhlari va Narxlar — 3 tilda):**
   * `id`, `nameUz`, `nameRu`, `nameEn`, `ageRange`, `descriptionUz`, `descriptionRu`, `descriptionEn`, `monthlyFee`, `capacity`, `availableSpots`, `featuresUz`, `featuresRu`, `featuresEn`.
4. **`DailySchedule` & `WeeklyMenu` (Kun tartibi va Menyu — 3 tilda):**
   * `titleUz`, `titleRu`, `titleEn`, `descriptionUz`, `descriptionRu`, `descriptionEn`.
5. **`KnowledgeBase` (AI Bilimlar bazasi — 3 tilda):**
   * `id`, `category`, `questionUz`, `answerUz`, `questionRu`, `answerRu`, `questionEn`, `answerEn`, `isActive`.
6. **`ChatSession` & `ChatMessage` (AI suhbatlar tarixi):**
   * `language` (`UZ` | `RU` | `EN`) maydoni bilan.
7. **`SiteSettings` (Umumiy sozlamalar):**
   * Bog‘cha nomi, telefon raqamlari, manzil (`addressUz`, `addressRu`, `addressEn`), koordinatalar, ish vaqti.

---

## 7. Acceptance Criteria (Qabul qilish mezonlari)

1. AI maslahatchi **Google Gemini API (`GEMINI_API_KEY`)** orqali ishlaydi va begona (bog‘chaga aloqasi bo‘lmagan) savollarga umuman javob bermay, faqat bog‘cha mavzusiga yo‘naltiradi.
2. O‘zbek tilidagi **barcha** matnlarda va AI javoblarida istisnosiz yangi o‘zbek lotin alifbosi (`ş`, `ç`, `ó`, `ǵ`) qo‘llanilgan.
3. Ro‘yxatdan o‘tish formasida **bolaning ism-familiyasi, telefon raqami va yashash manzili** majburiy maydon sifatida validatsiya qilinadi va bazaga saqlanadi.
4. Sayt 3 tilda (`UZ`, `RU`, `EN`) to‘liq ishlaydi va barcha qurilmalarga moslashgan.
5. `.env.example` faylida `GEMINI_API_KEY=""` va `DATABASE_URL=""` ko‘rsatilgan, `prisma/seed.ts` faylida esa barcha namunaviy ma’lumotlar 3 tilda tayyorlangan bo‘ladi.