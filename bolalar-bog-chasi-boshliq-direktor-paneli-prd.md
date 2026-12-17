# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Loyiha nomi:** SmartKids Director — Bolalar Bog‘chasi Boshliq (Direktor/Mudira) Boshqaruv va Tahlil Paneli **Versiya:** 1.0 (MVP — Xodimlar KPI, Oylik Statistika va Gemini AI Tahlil Markazi) **Maqsad:** Claude Code orqali asosiy veb-sayt (`kindergarten_web_prd.md`) va Admin panel (`kindergarten_admin_prd.md`) bilan yagona ma’lumotlar bazasida ishlovchi, faqat bog‘cha boshlig‘i (Super Admin / Direktor) uchun mo‘ljallangan tahliliy va nazorat panelini yaratish. **Ekotizim rejasi:** 1-bosqich: Asosiy Veb-sayt $\rightarrow$ 2-bosqich: Admin Panel $\rightarrow$ 3-bosqich: Boshliq Paneli (ushbu PRD) $\rightarrow$ 4-bosqich: Telegram Bot.

---

## 1. Umumiy Ma’lumot va Asosiy Vazifalar

### 1.1. Tizimning maqsadi

Boshliq (Direktor) kundalik qo‘ng‘iroqlar va texnik ishlarga chalg‘imasdan, bitta qulay ekrandan:

1. **Xodimlar (Adminlar) ishini kuzatishi** va **kim eng yaxshi ishlayotganini** (reyting va KPI bo‘yicha) aniqlashi;
2. **Bir oyda qancha bola kelganini** (yangi arizalar, ekskursiyaga kelganlar va bog‘chaga qabul qilinganlar) aniq grafiklarda ko‘rishi;
3. **Ota-onalar Gemini AI maslahatchi bilan qanday munosabatda bo‘layotganini**, nechta odam AI dan savol so‘rayotganini va **AI tahlilchisidan** foydalanib biznes qarorlari qabul qilishi;
4. Adminlar uchun kirish kodlarini boshqarishi, narx/daromad prognozini va barcha tizim o‘zgarishlarini nazorat qilishi mumkin.

### 1.2. Til va Yangi O‘zbek Alifbosi Qoidasi (MUHIM!)

* Boshliq paneli ham **3 tilda** ishlaydi: **O‘zbek (`uz`)**, **Rus (`ru`)** va **Ingliz (`en`)**.
* **Yangi O‘zbek Lotin Alifbosi standarti:** O‘zbek tilidagi **barcha** sarlavhalar, tugmalar, grafik nomlari, jadval ustunlari va AI xulosalarida isloh qilingan yangi alifbo harflari ishlatilishi **MAJBURIY**:
  * `sh` o‘rniga $\rightarrow$ **`ş` / `Ş`** (masalan: *Boşliq paneli*, *Işçilar reytingi*, *Boş órinlar*, *Çiqiş*)
  * `ch` o‘rniga $\rightarrow$ **`ç` / `Ç`** (masalan: *Boǵça*, *Oyliķ natijalar*, *Óçiriş*, *Bóyiça*)
  * `o‘` o‘rniga $\rightarrow$ **`ó` / `Ó`** (masalan: *Qóńiroqlar*, *Órtaca*, *Tólov*, *Malumot*)
  * `g‘` o‘rniga $\rightarrow$ **`ǵ` / `Ǵ`** (masalan: *Boǵlanildi*, *Maşǵulot*, *Tóǵri*, *Raǵbatlantiriş*)

---

## 2. Kirish va Xavfsizlik Tizimi (Super Admin Access)

* **Kirish sahifasi (`/director/login`):**
  * Boshliq uchun alohida maxsus **Super Admin Kiriş Kodi** (kamida **6 ta belgi**, faqat lotin harflari va sonlar: `/^[a-zA-Z0-9]{6,}$/`).
  * Adminlar o‘zlarining oddiy kodlari bilan `/director` sahifasiga kira olmaydilar (`403 Forbidden`).
* **Doimiy Sessiya (Persistent Session):**
  * Boshliq bir marta kod bilan kirgandan so‘ng, sessiya **365 kun** saqlanadi (brauzer yoki telefon yopilsa ham chiqib ketmaydi).
  * Faqatgina boshliq o‘zi **"Çiqiş" (Logout)** tugmasini bosganida sessiya tugatiladi.

---

## 3. Asosiy Funksional Modullar

### 3.1. Boshqaruv Markazi (Executive Dashboard — `/director`)

Boshliq panelga kirishi bilan bog‘chaning eng muhim raqamlarini bir qarashda ko‘radi:

* **Davr filtri:** *Bugun* | *Şu hafta* | *Şu oy* | *Ótgan oy* | *3 oy* | *Yillik* | *Maxsus sana oralig‘i*.
* **Asosiy KPI Kartochkalar:**
  * **Bir oyda qabul qilingan bolalar (`ENROLLED`)** — o‘tgan oyga nisbatan o‘sish/kamayish foizi bilan (masalan: `+18%`).
  * **Jami tuşgan arizalar (`NEW` + barcha)** — veb-sayt, AI chat va Telegram kesimida.
  * **Qóńiroqdan qabulgacha konversiya (%)** — masalan, har 10 ta arizadan 4 tasi bola bo‘lib kelgan (`40%`).
  * **AI dan foydalangan ota-onalar soni** — ushbu oyda AI bilan suhbatlashgan noyob foydalanuvchilar.
  * **Kutilayotgan oylik daromad (Prognoz)** — jami band qilingan o‘rinlar $\times$ har bir guruhning oylik to‘lovi.
* **Oylik Dinamika Grafiklari (Recharts / Chart.js):**
  * **Oylar bóyiça kelgan bolalar grafigi** (so‘nggi 6–12 oy: Arizalar vs Ekskursiyalar vs Qabul qilinganlar).
  * **Manbalar uluşi (Donut Chart):** Arizalar ko‘proq qayerdan kelyapti? (`Veb-sayt formasi`, `AI Chat`, `Telegram Bot`).
  * **Tillar bóyiça taqsimot:** Ota-onalar qaysi tilda ko‘proq murojaat qilyapti (`UZ` / `RU` / `EN`).

---

### 3.2. Xodimlar (Adminlar) Nazorati va Reytingi (`/director/staff`)

Boshliq har bir adminning ish samaradorligini aniq raqamlar orqali ko‘radi:

* **Eng yaxşi işlayotgan xodim (Leaderboard / Reyting):**
  * Barcha adminlar jadvalda yuqoridan pastga **Ball / Samaradorlik** bo‘yicha tartiblanadi (1-o‘rin: Oltin badge).
  * **Ko‘rsatkichlar:**
    * *Qóńiroq qilgan arizalari soni* (nechta ota-onaga bog‘landi);
    * *Órtaça javob beriş tezligi* (yangi ariza tushgandan necha daqiqa o‘tib qo‘ng‘iroq qildi);
    * *Ekskursiyaga olib kelganlari soni (`SCHEDULED`)*;
    * *Boǵçaga qabul qildirgan bolalari soni (`ENROLLED`)*;
    * *Konversiya foizi (%)* — (Qabul qilingan bolalar / Jami olgan arizalari $\times 100$);
    * *Javob berilmagan / qolib ketgan arizalari (`NEW` 2 soatdan ortiq turgan)* — qizil ogohlantirish bilan!
* **Xodimning individual sahifasi:**
  * Boshliq istalgan admin ustiga bosib, uning barcha qo‘ng‘iroq izohlari (`callNotes`), qabul qilgan bolalari ro‘yxati va qaysi kunlarda faol ishlaganini ko‘radi.
* **Admin Kiriş Kodlarini Boşqariş (`/director/access-codes`):**
  * Boshliq yangi admin qo‘shishi (ismi, lavozimi, kirish kodi — kamida 6 ta harf/raqam), mavjud kodni **almashtirishi** yoki ishdan ketgan xodimning kodini **bir bosishda bloklashi** mumkin.

---

### 3.3. AI Tahlil Markazi va Boshliqning Shaxsiy AI Yordamchisi (`/director/ai-analytics`)

Bu bo‘lim ikki qismdan iborat: **1) Ota-onalarning AI bilan munosabati tahlili**, **2) Boshliqning o‘ziga yordam beruvchi Gemini AI**.

1. **Ota-onalar va AI munosabati statistikasi:**
   * **Faollik:** Kunlik / haftalik / oylik AI ga savol bergan odamlar soni va jami yozilgan xabarlar soni.
   * **Ota-onalar kayfiyati va munosabati (Sentiment Analysis — Gemini orqali avtomatik):**
     * *Ijobiy (Qiziqişi yuqori / Minnatdor)* — yashil %
     * *Neytral (Oddiy malumot sóradi)* — ko‘k %
     * *Salbiy / Norozi (Narxdan, joy yóqligidan yoki AI javobidan qoniqmadi)* — qizil %
   * **Eng kóp sóralayotgan mavzular (Top Topics):** Masalan: *1. Oylik tólov narxlari (42%)*, *2. Bóş órinlar (25%)*, *3. Ovqatlanish menyusi (18%)*, *4. Manzil va iş vaqti (15%)*.
   * **AI javob bera olmagan yoki qiyin savollar:** Boshliq bu savollarni ko‘rib, bir tugma bilan **AI Bilimlar Bazasiga** yangi javob qo‘shishi mumkin.
   * **AI orqali róyxatdan ótgan bolalar:** Chat ichida muvaffaqiyatli ariza qoldirgan ota-onalar soni va suhbatlar arxivi.
2. **Boshliq uchun Gemini AI Biznes Maslahatchisi (Executive AI Copilot):**
   * Boshliq chatga o‘z tilida yozib, real baza ma’lumotlaridan tezkor xulosa olishi mumkin:
     * *"Bu oy qaysi admin eng yaxşi işladi?"*
     * *"Ótgan oyga qaraganda qabul qilingan bolalar soni qançaga ózgardi?"*
     * *"Ota-onalar AI dan eng kóp nima haqida şikoyat qilişyapti?"*
     * *"Qaysi yoş guruhida bóş órinlar kóp qolgan?"*

---

### 3.4. Qo‘shimcha Foydali G‘oyalar (Tizimni kuchaytiruvchi funksiyalar)

1. **Guruhlar tólişi va Moliyaviy Prognoz (`/director/finance`):**
   * Har bir yosh guruhi bo‘yicha to‘lish foizi (masalan: *Kiçik guruh: 14/15 — 93% tóldi*), bo‘sh qolgan o‘rinlar tufayli yo‘qotilayotgan potensial oylik daromad va jami prognoz.
2. **Amallar Tarixi / Audit Log (`/director/audit-logs`):**
   * Qaysi admin qachon qaysi ma’lumotni (masalan, guruh narxini, bo‘sh o‘rinlar sonini yoki ariza statusini) o‘zgartirganini yozib boradi — shaffoflik va nazorat uchun.
3. **Avtomatik Muammo Ogohlantiruvchilari (Smart Alerts):**
   * Agar biror yangi ariza **2 soatdan beri** qo‘ng‘iroqsiz qolib ketsa yoki AI bilan suhbatda ota-ona norozilik bildirsa, boshliq ekranida darhol ogohlantirish chiqadi.
4. **Oylik Hisobotni Eksport Qilish:**
   * Boshliq bir oylik barcha xodimlar reytingi, qabul qilingan bolalar va AI statistikasini bitta tugma bilan **Excel/PDF** ko‘rinishida yuklab olishi mumkin.

---

## 4. Texnik Arxitektura va Ma’lumotlar Bazasi Qo‘shimchalari

Asosiy sayt va Admin panel bilan yagona Next.js 14+ loyihasi (`/director/*`) hamda PostgreSQL + Prisma bazasida ishlaydi. Qo‘shimcha jadvallar:

1. **`Lead` jadvaliga qo‘shimchalar:** `assignedAdminId` (qaysi admin qo‘ng‘iroq qildi), `firstCalledAt` (birinchi qo‘ng‘iroq vaqti — javob tezligini hisoblash uchun).
2. **`ChatSession` jadvaliga qo‘shimchalar:** `sentiment` (`POSITIVE` | `NEUTRAL` | `NEGATIVE`), `topic` (avtomatik aniqlangan mavzu), `isResolved` (`Boolean`), `convertedToLeadId` (agar chatdan ariza tushgan bo‘lsa).
3. **`AuditLog` (O‘zgarishlar tarixi):** `id`, `adminId`, `action`, `entityType`, `entityId`, `details`, `createdAt`.

---

## 5. Acceptance Criteria (Qabul qilish mezonlari)

1. `/director` bo‘limiga faqat `SUPER_ADMIN` roliga ega maxsus kirish kodi (kamida 6 ta harf/raqam) bilan kirish mumkin va sessiya foydalanuvchi chiqmaguncha saqlanadi.
2. Boshliq **bir oyda qancha bola kelganini**, qaysi admin **eng yaxshi ishlayotganini** (qo‘ng‘iroq tezligi, qabul soni, konversiya) va **kimning arizalari qolib ketganini** real vaqtda ko‘radi.
3. AI Tahlil Markazida nechta odam AI dan savol so‘rayotgani, ota-onalarning munosabati (`Ijobiy / Neytral / Salbiy`) va eng ko‘p so‘ralgan mavzular aniq grafiklarda chiqadi.
4. Boshliq o‘zining AI Copilot chatida baza bo‘yicha savollar berib, aniq raqamli javoblar oladi.
5. Boshliq paneli 3 tilda (`UZ`, `RU`, `EN`) ishlaydi va o‘zbek tilida istisnosiz yangi alifbo (`ş`, `ç`, `ó`, `ǵ`) ishlatilgan.