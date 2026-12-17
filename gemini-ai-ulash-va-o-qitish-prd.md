# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Loyiha nomi:** SmartKids AI — Google Gemini API Integratsiyasi, O‘qitish (RAG / Knowledge Base) va Nazorat Moduli **Versiya:** 1.2 (MVP — Backend API, Qat’iy System Prompt, Dinamik Bilimlar Bazasi va Function Calling) **Maqsad:** Claude Code orqali bog‘cha ekotizimidagi barcha AI funksiyalarini (Asosiy veb-saytdagi **Ota-onalar AI Maslahatchisi**, **Boshliqning AI Tahlilchisi** va **Suhbatlar Munosabati / Sentiment Tahlili**) **Google Gemini API** ga xavfsiz ulash va uni Admin paneldagi ma’lumotlar bilan real vaqt rejimida "o‘qitish". **Bog‘liq hujjatlar:** `kindergarten_web_prd.md`, `kindergarten_admin_prd.md`, `kindergarten_director_prd.md`.

---

## 1. Xavfsizlik va API Kalitni Ulash (MUHIM!)

### 1.1. Environment O‘zgaruvchilari (`.env`)

API kalit **hech qachon** kod ichiga (hardcode) yoki frontend fayllarga yozilmasligi shart. U faqat server tarafidagi `.env` (yoki `.env.local`) faylida saqlanadi:

```env
GEMINI_API_KEY="<Google AI Studio kalitingiz — faqat .env faylida>"
GEMINI_MODEL="gemini-2.5-flash"
```

* `.gitignore` faylida `.env` va `.env.local` borligi tekshirilishi shart (GitHub’ga yuklanmasligi uchun).
* Tavsiya etilgan kutubxonalar: `ai` + `@ai-sdk/google` (Vercel AI SDK) yoki rasmiy `@google/genai` SDK.
* **Tavsiya etilgan model:** `gemini-2.5-flash` (tezkor, tekin tier limitlariga mos, Yangi O‘zbek alifbosi, Rus va Ingliz tillarini yaxshi tushunadi).

---

## 2. AI ni "O‘qitish" Arxitekturasi (Dynamic Grounding / RAG)

Bog‘cha AI maslahatchisi modelni qayta o‘qitmasdan (fine-tuning qilmasdan), **Dinamik Kontekst Injection (RAG)** usuli bilan ishlaydi. Ya’ni har safar ota-ona savol berganda, backend ma’lumotlar bazasidan (PostgreSQL) eng so‘nggi ma’lumotlarni olib, Gemini System Prompt ichiga qo‘shadi:

1. **Asosiy Bog‘cha Ma’lumotlari (`SiteSettings`):** Bog‘cha nomi, tavsifi, manzili, ish vaqti, telefon raqamlar, kerakli hujjatlar.
2. **Yosh Guruhlari va Narxlar (`AgeGroup`):** Har bir guruh nomi, yoshi, oylik to‘lovi, jami va **bo‘sh o‘rinlar soni**.
3. **Kun tartibi va Ovqatlanish menyusi (`DailySchedule`, `WeeklyMenu`):** Haftalik taomnoma va soatbay jadval.
4. **Admin kiritgan Bilimlar Bazasi (`KnowledgeBase`):** Admin paneldan (`/admin/ai-knowledge`) kiritilgan barcha faol (`isActive: true`) savol-javoblar, chegirmalar va maxsus qoidalar.

> **Afzalligi:** Admin panelda narx, bo‘sh o‘rin yoki menyu o‘zgartirilishi bilan **o‘sha soniyadayoq** AI maslahatchi yangi ma’lumot asosida javob beradi!

---

## 3. Ota-onalar AI Maslahatchisi (`POST /api/chat`)

### 3.1. Qat’iy System Prompt (Faqat Bog‘cha Mavzusi Cheklovi)

```text
Siz SmartKids bolalar boǵçasining rasmiy AI maslahatçisisiz.

QAT’IY QOIDALAR:
1. MAVZU CHEKLOVI: Siz FAQAT SmartKids bolalar boǵçasi faoliyati (guruhlar, oylik tólovlar, bóş órinlar, menyu, kun tartibi, hujjatlar, manzil, ekskursiya va róyxatdan ótiş) haqidagi savollarga javob berasiz.
2. RAD ETIŞ: Boǵçaga aloqasi bólmagan HAR QANDAY mavzudagi savollarga (dasturlaş, matematika, ob-havo, siyosat, kino, retseptlar, sport, umumiy bilimlar) JAVOB BERMANG. Muloyimlik bilan foydalanuvçi tilida: "Kechirasiz, men faqat SmartKids bolalar boǵçasi faoliyati, guruhlar, narxlar, kun tartibi va róyxatdan ótiş masalalari bóyiça yordam bera olaman. Boǵçamiz haqida qanday savolingiz bor?" deb javob qaytaring.
3. HAQQONIYLIK: Faqat quyida berilgan bazadagi real malumotlarga tayaning. Agar javob bazada yóq bólsa, "Bu savol bóyiça aniq malumot beriş uçun ma’muriyatimizga qóńiroq qilişingiz mumkin" deb telefon raqamni bering. Narx yoki órinlarni ózingizdan tóqib çiqarmang.
4. YANGI ÓZBEK ALIFBOSI: Ózbek tilida javob berganda ISTISNOSIZ yangi ózbek lotin alifbosidan foydalaning: "sh" órniga "ş", "ch" órniga "ç", "o‘" órniga "ó", "g‘" órniga "ǵ".
5. TILGA MOSLAŞUV: Ota-ona qaysi tilda (Ózbekça / Rusça / Inglizça) yozsa, óşa tilda javob bering.
6. LEAD YIG‘IŞ: Agar ota-ona farzandini róyxatga qóymoqçi bólsa, bolaning ism-familiyasi, telefon raqami, yaşaş manzili va yoşini sórab olib, `create_lead` funksiyasini işga tuşiring.
```

### 3.2. Function Calling (Tool) — Chat ichida ro‘yxatga olish

* **Tool nomi:** `create_lead`
* **Majburiy parametrlar (Zod schema):**
  * `childFullName` (`string`) — Bolaning ism-familiyasi.
  * `phone` (`string`) — Telefon raqami (`+998...`).
  * `address` (`string`) — Yashash manzili.
  * `childAge` (`string`) — Bolaning yoshi.
  * `preferredLanguage` (`UZ` | `RU` | `EN`).
* **Natija:** Bazaga `Lead` (`source: AI_CHAT`, `status: NEW`) sifatida saqlaydi va ota-onaga Ariza ID (`#SK-xxxx`) ni qaytaradi.

---

## 4. Boshliqning Shaxsiy AI Tahlilchisi (`POST /api/director/assistant`)

* Faqat `DIRECTOR` roli cookie bilan tekshirilgan holda ishlaydi.
* **Kontekst:** Backend bazadan joriy oyning real statistikasini (`Lead` lar soni, `ENROLLED` bolalar, har bir adminning qo‘ng‘iroqlari va konversiyasi, AI suhbatlar soni va sentiment ulushi) JSON ko‘rinishida Gemini ga uzatadi.
* **System Prompt:** *"Siz SmartKids boǵçasi boşliǵining şaxsiy tahlilçisisiz. Faqat berilgan real raqamlar asosida qisqa, aniq va Yangi Ózbek alifbosida (`ş`, `ç`, `ó`, `ǵ`) javob bering."*

---

## 5. Avtomatik Munosabat Tahlili (Sentiment Analysis)

Boshliq panelida *"Ota-onalar AI ga qanday munosabatda bólyapti?"* statistikasi ishlashi uchun:

* `POST /api/ai/analyze-session` funksiyasi (fon rejimida yoki suhbat tugagach) suhbat matnini Gemini ga yuborib, quyidagi JSON javobni oladi:

  ```json
  {
    "sentiment": "POSITIVE", // POSITIVE | NEUTRAL | NEGATIVE
    "topic": "PRICING",      // PRICING | SCHEDULE | MENU | SPOTS | LOCATION | ENROLLMENT | OTHER
    "unanswered": false      // true bo‘lsa, boshliqqa ko‘rsatiladi
  }
  ```
* Natija `ChatSession` jadvalida saqlanadi.

---

## 6. Xatoliklar va Limitlarni Boshqarish (Rate Limiting & Fallbacks)

* Tekin Gemini API limitiga (`429 Too Many Requests`) tushib qolmaslik uchun:
  * Bitta foydalanuvchi IP siga **daqiqasiga maksimal 10 ta xabar** cheklovi (rate limit) qo‘yiladi.
  * Xatolik yuz berganda ota-onaga texnik kod emas, balki tushunarli xabar chiqadi: *"Hozirça AI maslahatçimiz band. Iltimos, birozdan sóng qayta urinib kóring yoki telefon orqali boǵlaning."*

---

## 7. Acceptance Criteria (Qabul qilish mezonlari)

1. API kalit faqat `.env` (`GEMINI_API_KEY`) faylida saqlanadi va frontendga chiqmaydi.
2. Ota-onalar AI chatida begona mavzudagi savolga (masalan: *"2+2 nechchi?"* yoki *"Python kod yozib ber"*) umuman javob berilmaydi — faqat bog‘chaga yo‘naltiriladi.
3. Admin paneldan bog‘cha narxi yoki bo‘sh o‘rin o‘zgartirilganda, AI maslahatchi keyingi xabardayoq yangi ma’lumotni aytadi.
4. Chat ichida ro‘yxatga olingan bola `Lead` sifatida Admin panelga (`source: AI_CHAT`) darhol tushadi.
5. Boshliq AI tahlilchisi bazadagi real raqamlarga tayanib hisobot beradi va barcha o‘zbekcha javoblarda yangi alifbo (`ş`, `ç`, `ó`, `ǵ`) ishlatiladi.