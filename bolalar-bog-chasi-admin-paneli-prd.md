# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Loyiha nomi:** SmartKids Admin — Bolalar Boǵçasi Boşqaruv Paneli (CRM & CMS) **Versiya:** 1.2 (MVP — Adminlar uchun Qo‘ńiroqlar Markazi va Boǵça Ma’lumotlari/AI CMS) **Maqsad:** Claude Code orqali asosiy veb-sayt (`kindergarten_web_prd.md`) bilan yagona ma’lumotlar bazasida işlovçi, maxsus kiriş kodi bilan himoyalangan, 3 tilli (`UZ / RU / EN`) zamonaviy Admin Panel yaratiş. **Ekotizim rejasi:** 1-bosqiç: Asosiy Veb-sayt + Gemini AI (`kindergarten_web_prd.md`) $\rightarrow$ 2-bosqiç: Admin Panel (uşbu PRD) $\rightarrow$ 3-bosqiç: Boşliq (Direktor) Paneli $\rightarrow$ 4-bosqiç: Telegram Bot.

---

## 1. Umumiy Ma’lumot va Asosiy Vazifalar

### 1.1. Tizimning maqsadi

1. **Arizalar va Qo‘ńiroqlar Boşqaruvi:** Asosiy veb-sayt va Gemini AI maslahatçi orqali róyxatdan ótgan ota-onalarning arizalarini tezkor qabul qiliş, ularga bir tugma bilan qóńiroq qiliş va suhbat natijalarini belgilab boriş.
2. **Boǵça Ma’lumotlari va AI Bilimlar Bazasini Kiritiş (CMS):** Adminlar heç qanday dasturçi yordamisiz, admin panelning ózidan boǵça haqidagi barça ma’lumotlarni (narxlar, yoş guruhlari, bóş órinlar, ovqatlaniş menyusi, kun tartibi, manzil va AI biladigan qoidalar/javoblarni) ózlari kiritib, tahrirlab turişadi. Kiritilgan ma’lumotlar bir vaqtning ózida ham **asosiy veb-saytda**, ham **Gemini AI maslahatçining javoblarida** avtomatik yangilanadi.

### 1.2. Til va Yangi O‘zbek Alifbosi Qoidasi (MUHIM!)

* Admin panel interfeysi **3 tilda** işlaydi: **O‘zbek (`uz`)**, **Rus (`ru`)** va **Ingliz (`en`)**. Yuqori panelda `UZ | RU | EN` til almaştirgiç bóladi.
* **Yangi O‘zbek Lotin Alifbosi standarti:** O‘zbek tilidagi **barça** menyular, tugmalar, statuslar, bildirişnomalar va jadval sarlavhalarida isloh qilingan yangi o‘zbek lotin alifbosi harflari işlatilişi **MAJBURIY**:
  * `sh` o‘rniga $\rightarrow$ **`ş` / `Ş`** (masalan: *Çiqiş*, *Bóş sahifa*, *Qóńiroq qiliş*, *Taşrif buyuriş*)
  * `ch` o‘rniga $\rightarrow$ **`ç` / `Ç`** (masalan: *Boǵça*, *Oçiq arizalar*, *Óçiriş*)
  * `o‘` o‘rniga $\rightarrow$ **`ó` / `Ó`** (masalan: *Róyxat*, *Tólov*, *Ózgartiriş*)
  * `g‘` o‘rniga $\rightarrow$ **`ǵ` / `Ǵ`** (masalan: *Boǵlanildi*, *Maşǵulot*, *Yangi*)

---

## 2. Kiriş va Xavfsizlik Tizimi (Access Code & Persistent Session)

Loyiha egasi (Boşliq) talabiga kóra tizimga login-parol orqali emas, balki **maxsus kiriş kodi (Access Code)** orqali kiriladi:

### 2.1. Kiriş Kodi (Access Code) Qoidalari

* **Kod formati talabi:** Kiriş kodi **kamida 6 ta belgidan** iborat bólişi va faqat **lotin harflari (`A-Z`, `a-z`) hamda raqamlardan (`0-9`)** taşkil topişi şart. Maxsus belgilar (`!@#$%...`) yoki bóşliq işlatilmaydi.
  * *Regex validatsiya:* `/^[a-zA-Z0-9]{6,}$/`
* **Kod tarqatiş mantiqi:** Loyiha egasi (Boşliq) kerakli adminlarga kiriş kodini ózi beradi. Har bir adminning óz kodi bólişi mumkin (kim qaysi arizaga qóńiroq qilganini va kim qaysi ma’lumotni ózgartirganini tarixda saqlaş uçun).
* **Login sahifasi (`/admin/login`):**
  * Minimalistik, çiroyli dizayn, til tanlaş (`UZ | RU | EN`).
  * Bitta markaziy maydon: **"Kiriş kodini kiriting"** (kórsatiş/yaşiriş kózça ikonkasi bilan) va **"Tizimga kiriş"** tugmasi.
  * Notóǵri kod kiritilganda: *"Kiriş kodi notóǵri yoki faol emas"* xabari çiqadi (Brute-force himoyasi: 5 marta xato terilsa 1 daqiqa kutiş).

### 2.2. Doimiy Sessiya (Persistent Session — Çiqib ketmagunça saqlanadi)

* Admin tóǵri kod bilan tizimga kirgandan sóng, uning sessiyasi (HTTP-only Secure Cookie + JWT) **uzoq muddatga (365 kun)** saqlanadi.
* Brauzer yopilsa ham, kompyuter/telefon óçirib yoqilsa ham admin tizimdan **avtomatik çiqib ketmaydi**.
* Admin faqatgina ózi Admin paneldagi **"Çiqiş" (Logout)** tugmasini bosgan taqdirdagina sessiya tugatiladi va qaytadan kiriş kodi sóraladi.

---

## 3. Asosiy Funksional Modullar

### 3.1. Boşqaruvi Paneli (Dashboard — `/admin`)

Admin kirişi bilan boǵçadagi holatni bir qaraşda kóradi:

* **Asosiy kórsatkiçlar (KPI Kartoçkalar):**
  * *Yangi arizalar (Qóńiroq qilinişi kerak)* — qizil/sariq bildirişnoma bilan.
  * *Bugun tuşgan arizalar soni*.
  * *Ekskursiyaga yozilganlar*.
  * *Boǵçadagi jami bóş órinlar soni*.
* **Sónggi 5 ta yangi ariza** tezkor róyxati (şu yerning ózidan qóńiroq qiliş tugmasi bilan).

### 3.2. Arizalar va Qóńiroqlar Boşqaruvi (Leads & Call Center — `/admin/leads`)

Asosiy veb-sayt va AI chat orqali róyxatdan ótgan barça foydalanuvçilar şu yerda kórinadi.

* **Jadval / Kartoçka ma’lumotlari:**
  * Ariza ID (`#SK-1042`) va tuşgan vaqti.
  * **Bolaning ism-familiyasi** (Masalan: *Aliyev Sardor*).
  * **Telefon raqami** (Masalan: `+998 90 123 45 67`) — **1 marta bosiş bilan qóńiroq qiliş (`tel:+998901234567`)** va raqamdan nusxa oliş tugmasi bilan!
  * **Yaşaş manzili** (Masalan: *Yunusobod tumani, 4-kvartal*).
  * **Bolaning yoşi va tanlangan guruhi**.
  * **Muloqot tili badge (`UZ` / `RU` / `EN`):** Ota-ona saytga qaysi tilda kirib róyxatdan ótgan bólsa, admin qóńiroq qilişdan oldin ular bilan qaysi tilda gaplaşiş kerakligini darhol kóradi.
  * **Manba (`Source`):** Veb-sayt formasi, AI Chat yoki Telegram Bot.
* **Ariza holatlari (Status Pipeline):**
  1. `NEW` (*Yangi — Qóńiroq qilinmagan*) — Sariq badge
  2. `CALLED` (*Boǵlanildi / Gaplaşildi*) — Kók badge
  3. `NO_ANSWER` (*Javob bermadi / Qayta qóńiroq*) — Apelsin badge
  4. `SCHEDULED` (*Ekskursiyaga belgilandi*) — Binafşa badge
  5. `ENROLLED` (*Boǵçaga qabul qilindi*) — Yaşil badge (Avtomatik ravişda guruhdagi bóş órinlar sonini 1 taga kamaytiriş taklifi bilan)
  6. `REJECTED` (*Rad etildi / Bekor qilindi*) — Kulrang badge
* **Qóńiroq natijasi va Eslatma (Call Notes):**
  * Admin telefon qilib bólgach, suhbat haqida izoh yozib qóyadi va kerak bólsa qayta qóńiroq vaqtini (`nextCallAt`) belgilaydi.
* **Qidiruv, Filtr va Eksport:**
  * Bolaning ismi, telefon raqami yoki yaşaş manzili bóyiça tezkor qidiruv, status/til bóyiça filtr hamda bir tugma bilan **Excel / CSV** ga yuklab oliş.

### 3.3. Boǵça Haqida Ma’lumotlar va AI Bilimlar Bazasini Kiritiş (CMS — `/admin/kindergarten-info`) — **MUHIM BO‘LIM**

Adminlar **ózlari** boǵça haqidagi barça ma’lumotlarni kiritişlari va tahrirlaşlari uçun qulay bo‘lim. Bu yerda kiritilgan har bir ma’lumot darhol **asosiy veb-saytda** hamda **Gemini AI maslahatçi** bazasida yangilanadi (AI faqat şu yerda kiritilgan ma’lumotlar asosida ota-onalarga javob beradi):

1. **Umumiy Boǵça Ma’lumotlari (`/admin/settings`):**
   * Boǵça nomi, qisqa va tóliq tavsifi (`UZ / RU / EN`).
   * Aniq manzil, móljal, Google/Yandex xarita koordinatalari.
   * İş vaqti (masalan: *Duşanba – Şanba, 07:30 – 19:00*) va aloqa telefon raqamlari.
2. **Yoş Guruhlari, Narxlar va Bóş Órinlar (`/admin/groups`):**
   * Guruh qóşiş/tahrirlaş (masalan: *Kiçik guruh 3–4 yoş*).
   * **Oylik tólov narxi** (masalan: `3 500 000 sóm`).
   * **Jami órinlar va hozirgi bóş órinlar soni** (admin bóş órinlar sonini ózgartirişi bilan saytda va AI javobida yangilanadi).
   * Guruhda ótiladigan maşǵulotlar róyxati (`UZ / RU / EN`).
3. **Kun Tartibi va Haftalik Ovqatlaniş Menyusi (`/admin/menu`):**
   * Soatbay kun tartibini kiritiş (nonuşta, maşǵulotlar, sayr, tuşlik, uyqu, tógaraķlar).
   * Haftalik taomnomani (Duşanba–Şanba) kiritiş va yangilaş (`UZ / RU / EN`).
4. **AI Maslahatçi Uçun Qóşimça Bilimlar va Qoidalar (`/admin/ai-knowledge`):**
   * Admin boǵça haqidagi istalgan qóşimça ma’lumotni (masalan: *qabul uçun kerakli hujjatlar róyxati*, *transport/avtobus xizmati*, *aksiya va çegirmalar*, *tibbiy nazorat*, *ingliz tili va sport tógaraķlari*) 3 tilda yozib qóşadi.
   * Gemini AI maslahatçi ota-onalar savol berganda aynan şu bo‘limdagi ma’lumotlarga tayanib javob qaytaradi.
5. **AI Suhbatlar Tarixi (`/admin/chats`):**
   * Ota-onalar saytdagi AI maslahatçidan nimalarni sóraşayotganini óqib boriş (yangi savollar paydo bólsa, ularga javobni darhol AI Bilimlar Bazasiga qóşiş uçun).

---

## 4. UI/UX Dizayn Talablari (Admin Panel)

* **Uslub:** Toza, kózni çarçatmaydigan zamonaviy SaaS Dashboard uslubi (yoruǵ fon `#F8FAFC`, oq kartoçkalar `#FFFFFF`, asosiy urǵu `#FF9F1C` va `#2EC4B6`).
* **Mobilga moslaşuvçanlik (Mobile-First Responsive):** Adminlar telefondan kirib mijozlarga qóńiroq qilişlari uçun jadval mobil ekranda qulay **kartoçkalar (Cards)** kórişiga ótadi va **"Qóńiroq qiliş"** tugmasi barmoq bilan bosişga qulay katta ólçamda bóladi.

---

## 5. Texnik Arxitektura va API Endpointlar (Claude Code uçun)

* `POST /api/admin/auth/login` — Kiriş kodini tekşiriş (`Regex: /^[a-zA-Z0-9]{6,}$/`), HTTP-only cookie (`maxAge: 365 days`) órnatish.
* `POST /api/admin/auth/logout` — Cookie ni óçiriş (faqat admin ózi bossa).
* `GET /api/admin/leads` & `PATCH /api/admin/leads/[id]` & `GET /api/admin/leads/export` — Arizalar róyxati, status/izoh yangilaş va Excel eksport.
* `CRUD /api/admin/groups`, `/api/admin/menu`, `/api/admin/schedule`, `/api/admin/knowledge`, `/api/admin/settings` — Boǵça haqidagi ma’lumotlar va AI bilimlar bazasini 3 tilda kiritiş/tahrirlaş (bu ma’lumotlar bir vaqtda `/api/chat` dagi Gemini AI kontekstiga uzatiladi).

---

## 6. Acceptance Criteria (Qabul qiliş mezonlari)

1. Admin panelga faqat **kamida 6 ta belgi, faqat harf va raqamlardan** iborat faol kiriş kodi bilan kiriş mumkin.
2. Tizimga kirgandan sóng brauzer yopilsa ham sessiya saqlanib qoladi va admin ózi **"Çiqiş"** tugmasini bosmagunça tizimdan çiqib ketmaydi.
3. Admin panel tóliq **3 tilda (`UZ`, `RU`, `EN`)** işlaydi va o‘zbek tilidagi barça matnlarda istisnosiz yangi alifbo (`ş`, `ç`, `ó`, `ǵ`) qóllanilgan.
4. Arizalar róyxatida **bolaning ism-familiyasi, telefon raqami, yaşaş manzili va muloqot tili** aniq kórinadi hamda telefon raqamini 1 marta bosiş bilan darhol qóńiroq qiliş (`tel:`) işlaydi.
5. Adminlar panelning ózidan **boǵça haqidagi barça ma’lumotlarni** (narxlar, guruhlar, bóş órinlar, menyu, kun tartibi, AI bilimlari) kiritib tahrirlay olişadi va bu ózgarişlar darhol asosiy veb-sayt va Gemini AI maslahatçida aks etadi.