# PRD: Smart Kids — Telegram Bot (4-bosqich)

## 1. Loyiha maqsadi

Ushbu Telegram bot asosiy veb-saytning (`Bog'cha-veb-1`) to‘liq nusxasi va davomi bo‘lib, **bitta umumiy ma'lumotlar bazasi (PostgreSQL/Prisma)**, **bitta Gemini AI mantiqi** va **bitta admin/boshliq paneli** bilan ishlaydi. Ota-onalar saytda qanday imkoniyatdan foydalansa, botda ham xuddi shunday (bir xil narxlar, bo‘sh o‘rinlar, menyu, 3 til va AI maslahatchi) foydalanishlari kerak.

## 2. Asosiy qoida: Sayt bilan 100% sinxronizatsiya

* **Umumiy baza:** Alohida baza ochilmaydi. Barcha arizalar, foydalanuvchi suhbatlari, bo‘sh o‘rinlar va menyu ma'lumotlari mavjud PostgreSQL bazasidan olinadi va o‘sha yerga yoziladi.
* **Umumiy AI miya:** Botda alohida oddiy skript emas, saytdagi **Gemini AI maslahatchi** mantiqi va `guardrail` qoidalari ishlatiladi (faqat bog‘chaga oid savollarga javob beradi, "2+2 nechchi?" kabi mavzudan tashqari savollarni rad etadi).
* **Ariza manbasi:** Bot orqali yuborilgan har bir ariza bazaga `source: "TELEGRAM_BOT"` sifatida saqlanadi. Bu boshliq panelidagi diagrammada "Telegram Bot" ulushini ko‘rsatish uchun kerak.
* **Ariza raqami:** Xuddi saytdagidek noyob `#SK-...` formatida raqam beriladi.

## 3. Funksional talablar (Ota-onalar uchun)

### 3.1. Til tanlash (3 tilda)

* `/start` bosilganda til tanlash tugmalari chiqadi: **O‘zbekcha (UZ)** | **Русский (RU)** | **English (EN)**.
* Tanlangan til foydalanuvchining `telegram_id` si bilan eslab qolinadi va keyingi barcha xabarlar shu tilda boradi.

### 3.2. Asosiy menyu (Tugmalar)

Asosiy saytdagi bo‘limlarga mos keluvchi tugmalar:

* **🤖 AI Maslahatchi** — istalgan savolni yozish (narx, bo‘sh o‘rin, tartib, yosh chegarasi va h.k.).
* **📝 Ro‘yxatdan o‘tish** — bosqichma-bosqich ariza qoldirish.
* **🍲 Menyu va Kun tartibi** — bazadagi joriy menyu va kun tartibini ko‘rish.
* **ℹ️ Bog‘cha haqida / Aloqa** — manzil, ish vaqti, telefon raqami va saytga havola.
* **🔎 Arizam holati** — `#SK-...` raqami orqali ariza holatini tekshirish.
* **🌐 Tilni o‘zgartirish** — tilni qayta tanlash.

### 3.3. AI Maslahatchi (Gemini)

* Foydalanuvchi menyudan tashqari istalgan matn yozsa, bot uni to‘g‘ridan-to‘g‘ri saytdagi Gemini API servisiga yuboradi.
* **Guardrail qoidalari:**
  * Bog‘chadan tashqari savollarga (matematika, siyosat, kod va h.k.) muloyimlik bilan rad javobi beriladi.
  * "3 yarim yosh" kabi tabiiy yozilgan yoshlarni to‘g‘ri tushunadi.
  * Takroriy ariza yuborishdan himoya (bir xil telefon/bola uchun ogohlantirish) ishlaydi.

### 3.4. Botda ro‘yxatdan o‘tish (Ariza yaratish)

Bosqichma-bosqich so‘rovnoma (FSM / Conversation state):

1. Ota-onaning ismi va familiyasi.
2. Telefon raqami (`📱 Raqamni yuborish` tugmasi yoki qo‘lda yozish).
3. Bolaning ismi va yoshi.
4. Qaysi guruh / qo‘shimcha izoh (ixtiyoriy).
5. Tasdiqlash (`✅ Yuborish` / `❌ Bekor qilish`).

Ariza tasdiqlangach:

* Bazaga `source: "TELEGRAM_BOT"` bilan saqlanadi.
* Foydalanuvchiga `#SK-...` ariza raqami yuboriladi.
* Saytdagi **Admin panel**da darhol ko‘rinadi.

## 4. Adminlar uchun xabarnoma (Telegram Alerts)

* Yangi ariza tushganda — u **saytdan** bo‘ladimi yoki **botdan** — `.env` dagi `TELEGRAM_ADMIN_CHAT_ID` ga darhol xabar boradi:
  * Manba: `🌐 Veb-sayt` yoki `🤖 Telegram Bot`
  * Ariza raqami: `#SK-...`
  * Ota-ona ismi va telefoni
  * Bola ismi va yoshi
  * Holat: `Yangi`

## 5. Xavfsizlik va `.env` sozlamalari

* Bot tokeni (`TELEGRAM_BOT_TOKEN`) va admin ID (`TELEGRAM_ADMIN_CHAT_ID`) **faqat `.env` faylida** saqlanadi, kodga va GitHub’ga yozilmaydi.
* API kalitlar (Gemini, Telegram) chatga yozilmaydi, foydalanuvchi ularni o‘zi `.env` ga kiritadi.
* Foydalanuvchi kiritgan ma'lumotlar bazaga yozilishidan oldin tekshiriladi (validation / sanitization).

## 6. Texnik arxitektura

* Loyiha ichidagi mavjud texnologiyalarga mos (Node.js / TypeScript).
* Kod alohida `src/bot/` (yoki mavjud loyiha strukturasiga mos) papkada tashkil etiladi va mavjud `src/lib/` (Prisma, Gemini AI, validation) funksiyalarini qayta ishlatadi (**DRY prinsipi** — kodni ikki marta yozmaslik).
* `package.json` ga botni ishga tushirish skripti qo‘shiladi (masalan: `npm run bot:dev` va `npm run bot:start`).
* Lokal muhitda **Long Polling** rejimida ishlashi shart (ngrok/webhook talab qilmasdan `localhost` da oson sinash uchun).