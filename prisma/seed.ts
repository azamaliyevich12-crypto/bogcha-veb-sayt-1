/**
 * SmartKids — namunaviy ma'lumotlar (UZ / RU / EN).
 * Ishga tushirish: npm run db:seed
 *
 * Diqqat: telefon, manzil, ijtimoiy tarmoqlar va ota-onalar fikrlari — NAMUNA.
 * Sayt ishga tushishidan oldin ularni bog'changizning haqiqiy ma'lumotlari bilan almashtiring.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type T3 = [uz: string, ru: string, en: string];

const settings = {
  id: 1,
  name: "SmartKids",
  phonePrimary: "+998 71 200 00 00",
  phoneSecondary: "+998 90 000 00 00",
  email: "info@smartkids.uz",
  addressUz: "Toşkent ş., Yunusobod tumani, 11-mavze, 25-uy",
  addressRu: "г. Ташкент, Юнусабадский район, 11-квартал, дом 25",
  addressEn: "25, Block 11, Yunusabad district, Tashkent",
  latitude: 41.3649,
  longitude: 69.2869,
  workingHoursUz: "Duşanba–Juma: 08:00–18:00, Şanba: 08:00–14:00",
  workingHoursRu: "Понедельник–пятница: 08:00–18:00, суббота: 08:00–14:00",
  workingHoursEn: "Monday–Friday: 08:00–18:00, Saturday: 08:00–14:00",
  telegramUrl: "https://t.me/smartkids_uz",
  instagramUrl: "https://instagram.com/smartkids_uz",
  extraInfoUz:
    "Çegirmalar: ikkinçi farzand uçun 10%, 6 oy oldindan tólovda 5%, 12 oy oldindan tólovda 1 oy bepul. Avtobus (transport) xizmati yóq. Bepul ekskursiya har kuni 10:00–12:00 va 15:00–17:00 oraliǵida.",
  extraInfoRu:
    "Скидки: 10% на второго ребёнка, 5% при оплате за 6 месяцев вперёд, 1 месяц бесплатно при оплате за 12 месяцев. Трансфера (автобуса) нет. Бесплатная экскурсия каждый день с 10:00 до 12:00 и с 15:00 до 17:00.",
  extraInfoEn:
    "Discounts: 10% for a second child, 5% when paying 6 months in advance, 1 month free when paying 12 months in advance. No bus/transport service. Free tours daily 10:00–12:00 and 15:00–17:00.",
};

const groups: {
  slug: string;
  name: T3;
  ageRange: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  description: T3;
  monthlyFee: number;
  capacity: number;
  availableSpots: number;
  features: [string[], string[], string[]];
}[] = [
  {
    slug: "early",
    name: ["Ilk rivojlaniş", "Раннее развитие", "Early Development"],
    ageRange: "1.5 – 3",
    minAgeMonths: 18,
    maxAgeMonths: 35,
    description: [
      "Boǵçaga ilk qadam: yumşoq moslaşuv, sensor óyinlar va nutqni rivojlantiriş. Har bir bolaga alohida e’tibor.",
      "Первый шаг в садик: мягкая адаптация, сенсорные игры и развитие речи. Индивидуальное внимание каждому ребёнку.",
      "A gentle first step: soft adaptation, sensory play and speech development, with individual attention for every child.",
    ],
    monthlyFee: 4_200_000,
    capacity: 10,
    availableSpots: 3,
    features: [
      ["2 haftalik moslaşuv dasturi", "Sensor va motorika óyinlari", "Nutq rivojlantiriş", "Musiqa va harakat", "Kunduzgi uyqu va parvariş"],
      ["Двухнедельная программа адаптации", "Сенсорные игры и моторика", "Развитие речи", "Музыка и движение", "Дневной сон и уход"],
      ["2-week adaptation program", "Sensory and motor-skill play", "Speech development", "Music and movement", "Nap time and care"],
    ],
  },
  {
    slug: "junior",
    name: ["Kiçik guruh", "Младшая группа", "Junior Group"],
    ageRange: "3 – 4",
    minAgeMonths: 36,
    maxAgeMonths: 47,
    description: [
      "Óyin orqali órganiş: ingliz tili bilan tanişuv, ijodkorlik va mustaqillik kónikmalari.",
      "Обучение через игру: знакомство с английским, творчество и навыки самостоятельности.",
      "Learning through play: a first taste of English, creativity and everyday independence.",
    ],
    monthlyFee: 3_800_000,
    capacity: 12,
    availableSpots: 4,
    features: [
      ["Ingliz tili (óyin orqali)", "Rasm çiziş va loydan yasaş", "Mantiqiy óyinlar", "Musiqa va raqs", "Ertak terapiyasi"],
      ["Английский язык (в игровой форме)", "Рисование и лепка", "Логические игры", "Музыка и танцы", "Сказкотерапия"],
      ["English through play", "Drawing and clay modelling", "Logic games", "Music and dance", "Fairy-tale therapy"],
    ],
  },
  {
    slug: "middle",
    name: ["Órta guruh", "Средняя группа", "Middle Group"],
    ageRange: "4 – 5",
    minAgeMonths: 48,
    maxAgeMonths: 59,
    description: [
      "Tafakkur va muloqot: matematika asoslari, IT va robototexnika óyinlari, şaxmat va sport.",
      "Мышление и общение: основы математики, IT и робототехника в игре, шахматы и спорт.",
      "Thinking and communication: early maths, IT and robotics games, chess and sports.",
    ],
    monthlyFee: 3_600_000,
    capacity: 14,
    availableSpots: 2,
    features: [
      ["Ingliz tili", "IT asoslari va robototexnika", "Matematika asoslari", "Şaxmat", "Sport va gimnastika"],
      ["Английский язык", "Основы IT и робототехника", "Основы математики", "Шахматы", "Спорт и гимнастика"],
      ["English", "IT basics and robotics", "Early mathematics", "Chess", "Sports and gymnastics"],
    ],
  },
  {
    slug: "school-prep",
    name: ["Maktabga tayyorlov", "Подготовка к школе", "School Readiness"],
    ageRange: "5 – 7",
    minAgeMonths: 60,
    maxAgeMonths: 84,
    description: [
      "Maktabga işonç bilan: óqiş va yoziş, matematika, ingliz tili va psixolog bilan tayyorgarlik.",
      "В школу уверенно: чтение и письмо, математика, английский и подготовка с психологом.",
      "Ready for school: reading and writing, maths, English and preparation with a child psychologist.",
    ],
    monthlyFee: 3_900_000,
    capacity: 15,
    availableSpots: 5,
    features: [
      ["Óqiş va yoziş", "Matematika", "Ingliz tili (kuniga)", "IT va robototexnika", "Psixolog bilan maşǵulotlar"],
      ["Чтение и письмо", "Математика", "Английский язык (ежедневно)", "IT и робототехника", "Занятия с психологом"],
      ["Reading and writing", "Mathematics", "Daily English", "IT and robotics", "Sessions with a psychologist"],
    ],
  },
];

const schedule: { time: string; icon: string; title: T3; description: T3 }[] = [
  { time: "08:00", icon: "door-open", title: ["Qabul", "Приём детей", "Arrival"], description: ["Tibbiy kórik va iliq salomlaşuv", "Утренний осмотр и тёплая встреча", "Health check and a warm welcome"] },
  { time: "08:30", icon: "coffee", title: ["Nonuşta", "Завтрак", "Breakfast"], description: ["Issiq va tóyimli nonuşta", "Горячий и сытный завтрак", "A warm, nourishing breakfast"] },
  { time: "09:00", icon: "sparkles", title: ["Badantarbiya va davra suhbati", "Зарядка и утренний круг", "Morning exercise and circle time"], description: ["Kunni harakat va kayfiyat bilan boşlaymiz", "Начинаем день с движения и хорошего настроения", "We start the day with movement and a good mood"] },
  { time: "09:30", icon: "book-open", title: ["Maşǵulotlar", "Занятия", "Lessons"], description: ["Yoşga mos ta’lim dasturi bóyiça darslar", "Занятия по программе для каждого возраста", "Age-appropriate learning sessions"] },
  { time: "10:30", icon: "apple", title: ["Meva vaqti", "Фруктовый перекус", "Fruit break"], description: ["Mavsumiy mevalar va suv", "Сезонные фрукты и вода", "Seasonal fruit and water"] },
  { time: "10:45", icon: "trees", title: ["Sayr", "Прогулка", "Outdoor play"], description: ["Hovlida oçiq havoda óyinlar", "Игры на свежем воздухе во дворе", "Games in the fresh air of our yard"] },
  { time: "12:00", icon: "utensils", title: ["Tuşlik", "Обед", "Lunch"], description: ["Birinçi va ikkinçi taom, salat", "Первое, второе и салат", "Soup, main course and salad"] },
  { time: "12:45", icon: "moon", title: ["Kunduzgi uyqu", "Дневной сон", "Nap time"], description: ["Şinam yotoqxonada dam oliş", "Отдых в уютной спальне", "Rest in a cosy bedroom"] },
  { time: "15:00", icon: "cookie", title: ["Peşinlik", "Полдник", "Afternoon snack"], description: ["Sut mahsulotlari va pişiriqlar", "Молочные продукты и выпечка", "Dairy and home-baked treats"] },
  { time: "15:30", icon: "palette", title: ["Tógaraklar", "Кружки", "Clubs"], description: ["Ingliz tili, raqs, IT, şaxmat", "Английский, танцы, IT, шахматы", "English, dance, IT and chess"] },
  { time: "16:30", icon: "blocks", title: ["Erkin óyinlar", "Свободная игра", "Free play"], description: ["Bolalar ózlari tanlagan óyinlar", "Игры по выбору детей", "Child-led play"] },
  { time: "17:00", icon: "soup", title: ["Keçki ovqat", "Ужин", "Dinner"], description: ["Yengil va foydali keçki taom", "Лёгкий и полезный ужин", "A light, healthy dinner"] },
  { time: "18:00", icon: "home", title: ["Uyga qaytiş", "Домой", "Going home"], description: ["Kun haqida ota-onalar bilan suhbat", "Рассказываем родителям о дне", "We share the day with parents"] },
];

// [kun, ovqat turi, nom UZ/RU/EN, tarkib UZ/RU/EN]
const menu: [number, string, T3, T3][] = [
  [1, "breakfast", ["Sutli guruç bótqasi", "Рисовая молочная каша", "Rice milk porridge"], ["Sariyoǵ, non, çoy", "Сливочное масло, хлеб, чай", "Butter, bread, tea"]],
  [1, "snack", ["Olma va banan", "Яблоко и банан", "Apple and banana"], ["Mavsumiy mevalar", "Сезонные фрукты", "Seasonal fruit"]],
  [1, "lunch", ["Mastava va tovuq kotleti", "Мастава и куриная котлета", "Mastava soup and chicken cutlet"], ["Sabzavotli salat, kompot", "Овощной салат, компот", "Vegetable salad, fruit compote"]],
  [1, "afternoon", ["Tvorogli zapekanka", "Творожная запеканка", "Cottage cheese bake"], ["Kefir", "Кефир", "Kefir"]],
  [1, "dinner", ["Tovuqli greçka", "Гречка с курицей", "Buckwheat with chicken"], ["Buǵda pişgan sabzavotlar", "Овощи на пару", "Steamed vegetables"]],

  [2, "breakfast", ["Asalli suli bótqasi", "Овсяная каша с мёдом", "Oatmeal with honey"], ["Pişloq, non, çoy", "Сыр, хлеб, чай", "Cheese, bread, tea"]],
  [2, "snack", ["Nok va mandarin", "Груша и мандарин", "Pear and tangerine"], ["Mavsumiy mevalar", "Сезонные фрукты", "Seasonal fruit"]],
  [2, "lunch", ["Mol góştli şórva va baliq kotleti", "Шурпа и рыбная котлета", "Beef shurpa and fish cutlet"], ["Guruç garnir, salat", "Рис, салат", "Rice, salad"]],
  [2, "afternoon", ["Qatiq va buloçka", "Катык и булочка", "Yoghurt drink and a bun"], ["Uyda pişirilgan", "Домашняя выпечка", "Home-baked"]],
  [2, "dinner", ["Sabzavotli ragu", "Овощное рагу", "Vegetable stew"], ["Tovuq góşti bilan", "С куриным мясом", "With chicken"]],

  [3, "breakfast", ["Omlet", "Омлет", "Omelette"], ["Pişloqli buterbrod, kakao", "Бутерброд с сыром, какао", "Cheese sandwich, cocoa"]],
  [3, "snack", ["Kivi va olma", "Киви и яблоко", "Kiwi and apple"], ["Mavsumiy mevalar", "Сезонные фрукты", "Seasonal fruit"]],
  [3, "lunch", ["Bolalar oşi", "Детский плов", "Kids’ plov"], ["Kam yoǵli, aççiq-çuçuk salat", "Нежирный, салат из помидоров и огурцов", "Low-fat, with tomato-cucumber salad"]],
  [3, "afternoon", ["Sut va peçenye", "Молоко и печенье", "Milk and biscuits"], ["Uyda pişirilgan peçenye", "Домашнее печенье", "Home-baked biscuits"]],
  [3, "dinner", ["Tefteli va kartoşka pyuresi", "Тефтели с картофельным пюре", "Meatballs with mashed potatoes"], ["Buǵda pişirilgan", "Приготовлено на пару", "Steamed"]],

  [4, "breakfast", ["Manniy bótqa", "Манная каша", "Semolina porridge"], ["Mevali murabbo, çoy", "Фруктовое варенье, чай", "Fruit jam, tea"]],
  [4, "snack", ["Banan va apelsin", "Банан и апельсин", "Banana and orange"], ["Mavsumiy mevalar", "Сезонные фрукты", "Seasonal fruit"]],
  [4, "lunch", ["Moşxórda va tovuq kotleti", "Машхурда и куриная котлета", "Mung bean soup and chicken cutlet"], ["Makaron garnir, salat", "Макароны, салат", "Pasta, salad"]],
  [4, "afternoon", ["Mevali yogurt", "Фруктовый йогурт", "Fruit yoghurt"], ["Quritilgan meva", "Сухофрукты", "Dried fruit"]],
  [4, "dinner", ["Baliq kotleti", "Рыбная котлета", "Fish cutlet"], ["Sabzavot pyuresi", "Овощное пюре", "Vegetable purée"]],

  [5, "breakfast", ["Sirniki (tvorogli quymoq)", "Сырники", "Cottage cheese pancakes"], ["Smetana, çoy", "Сметана, чай", "Sour cream, tea"]],
  [5, "snack", ["Olma va xurmo", "Яблоко и хурма", "Apple and persimmon"], ["Mavsumiy mevalar", "Сезонные фрукты", "Seasonal fruit"]],
  [5, "lunch", ["Sabzavotli şórva va dimlama", "Овощной суп и димляма", "Vegetable soup and dimlama stew"], ["Salat, kompot", "Салат, компот", "Salad, fruit compote"]],
  [5, "afternoon", ["Kefir va olmali pirog", "Кефир и яблочный пирог", "Kefir and apple pie"], ["Uyda pişirilgan", "Домашняя выпечка", "Home-baked"]],
  [5, "dinner", ["Buǵlangan tovuq va guruç", "Курица на пару с рисом", "Steamed chicken with rice"], ["Yangi sabzavotlar", "Свежие овощи", "Fresh vegetables"]],
];

const mealOrder = ["breakfast", "snack", "lunch", "afternoon", "dinner"];

// [kategoriya, savol UZ/RU/EN, javob UZ/RU/EN, FAQ'da ko'rsatilsinmi]
const knowledge: [string, T3, T3, boolean][] = [
  [
    "fees",
    ["Oylik tólov qança?", "Сколько стоит обучение?", "What is the monthly fee?"],
    [
      "Oylik tólov guruhga boǵliq: Ilk rivojlaniş (1.5–3 yoş) — 4 200 000 sóm, Kiçik guruh (3–4) — 3 800 000 sóm, Órta guruh (4–5) — 3 600 000 sóm, Maktabga tayyorlov (5–7) — 3 900 000 sóm. Narxga 5 mahal ovqat, barça maşǵulotlar va tógaraklar kiradi.",
      "Стоимость зависит от группы: Раннее развитие (1.5–3 года) — 4 200 000 сум, Младшая группа (3–4) — 3 800 000 сум, Средняя группа (4–5) — 3 600 000 сум, Подготовка к школе (5–7) — 3 900 000 сум. В стоимость входят 5-разовое питание, все занятия и кружки.",
      "The fee depends on the group: Early Development (1.5–3 years) — 4,200,000 UZS, Junior Group (3–4) — 3,800,000 UZS, Middle Group (4–5) — 3,600,000 UZS, School Readiness (5–7) — 3,900,000 UZS. It includes 5 meals a day, all lessons and clubs.",
    ],
    true,
  ],
  [
    "fees",
    ["Narxga nimalar kiradi?", "Что входит в стоимость?", "What does the fee include?"],
    [
      "Narxga 5 mahal halol ovqat, barça ta’lim maşǵulotlari, ingliz tili, IT/robototexnika, sport, musiqa va raqs tógaraklari, psixolog va hamşira xizmati kiradi. Qóşimça tólovlar yóq, faqat forma va óquv qurollari bir martalik.",
      "В стоимость входят 5-разовое халяльное питание, все развивающие занятия, английский, IT/робототехника, спорт, музыка и танцы, услуги психолога и медсестры. Дополнительных платежей нет, единоразово оплачиваются только форма и учебные принадлежности.",
      "The fee covers 5 halal meals a day, all lessons, English, IT/robotics, sports, music and dance clubs, plus our psychologist and nurse. There are no hidden extras — only a one-time payment for uniform and learning materials.",
    ],
    false,
  ],
  [
    "discounts",
    ["Çegirmalar bormi?", "Есть ли скидки?", "Do you offer discounts?"],
    [
      "Ha: ikkinçi farzand uçun 10% çegirma, 6 oy oldindan tólovda 5% çegirma, 12 oy oldindan tólovda esa 1 oy bepul.",
      "Да: скидка 10% на второго ребёнка, 5% при оплате за 6 месяцев вперёд, а при оплате за 12 месяцев — 1 месяц бесплатно.",
      "Yes: 10% off for a second child, 5% off when paying 6 months in advance, and 1 month free when paying 12 months in advance.",
    ],
    true,
  ],
  [
    "documents",
    ["Qabul uçun qanday hujjatlar kerak?", "Какие документы нужны для поступления?", "What documents are required?"],
    [
      "Qabul uçun: bolaning tuǵilganlik guvohnomasi nusxasi, ota-onadan birining pasporti nusxasi, 086 şakldagi tibbiy ma’lumotnoma, emlaş kartasi nusxasi va 3×4 ólçamdagi 2 ta rasm kerak.",
      "Для поступления нужны: копия свидетельства о рождении ребёнка, копия паспорта одного из родителей, медицинская справка формы 086, копия карты прививок и 2 фото 3×4.",
      "You will need: a copy of the child’s birth certificate, a copy of a parent’s passport, a form 086 medical certificate, a copy of the vaccination record and two 3×4 photos.",
    ],
    true,
  ],
  [
    "spots",
    ["Bóş órinlar bormi?", "Есть ли свободные места?", "Are there available spots?"],
    [
      "Hozirda bóş órinlar: Ilk rivojlaniş — 3 ta, Kiçik guruh — 4 ta, Órta guruh — 2 ta, Maktabga tayyorlov — 5 ta. Órinlar tez tólib qoladi, şuning uçun ariza qoldirişni tavsiya qilamiz.",
      "Сейчас свободно: Раннее развитие — 3 места, Младшая группа — 4, Средняя группа — 2, Подготовка к школе — 5. Места быстро заканчиваются, поэтому советуем оставить заявку.",
      "Currently available: Early Development — 3 spots, Junior Group — 4, Middle Group — 2, School Readiness — 5. Spots fill up quickly, so we recommend submitting an application.",
    ],
    false,
  ],
  [
    "age",
    ["Neça yoşdan qabul qilasiz?", "С какого возраста принимаете?", "From what age do you accept children?"],
    [
      "Biz 1.5 yoşdan 7 yoşgaça bólgan bolalarni qabul qilamiz. Tórtta guruh bor: Ilk rivojlaniş (1.5–3), Kiçik (3–4), Órta (4–5) va Maktabga tayyorlov (5–7).",
      "Мы принимаем детей от 1.5 до 7 лет. Есть четыре группы: Раннее развитие (1.5–3), Младшая (3–4), Средняя (4–5) и Подготовка к школе (5–7).",
      "We accept children from 1.5 to 7 years old in four groups: Early Development (1.5–3), Junior (3–4), Middle (4–5) and School Readiness (5–7).",
    ],
    true,
  ],
  [
    "schedule",
    ["Iş vaqtingiz qanday?", "Какой у вас график работы?", "What are your opening hours?"],
    [
      "Duşanba–Juma 08:00 dan 18:00 gaça, Şanba kuni 08:00 dan 14:00 gaça işlaymiz. Yakşanba — dam oliş kuni.",
      "Мы работаем с понедельника по пятницу с 08:00 до 18:00, в субботу — с 08:00 до 14:00. Воскресенье — выходной.",
      "We are open Monday–Friday 08:00–18:00 and Saturday 08:00–14:00. Sunday is a day off.",
    ],
    false,
  ],
  [
    "food",
    ["Ovqatlaniş qanday taşkil etilgan?", "Как организовано питание?", "How are meals organised?"],
    [
      "Kuniga 5 mahal halol ovqat beriladi: nonuşta, meva vaqti, tuşlik, peşinlik va keçki ovqat. Taomlar óz oşxonamizda har kuni yangi tayyorlanadi, menyuni dietolog tuzadi. Allergiyasi bor bolalar uçun alohida taom tayyorlaymiz.",
      "Мы кормим детей 5 раз в день халяльной едой: завтрак, фруктовый перекус, обед, полдник и ужин. Всё готовится ежедневно на нашей кухне, меню составляет диетолог. Для детей с аллергией готовим отдельно.",
      "Children get 5 halal meals a day: breakfast, a fruit break, lunch, an afternoon snack and dinner. Everything is cooked fresh daily in our own kitchen to a dietitian’s menu, with separate meals for children with allergies.",
    ],
    true,
  ],
  [
    "food",
    ["Kunlik menyuda nimalar bor?", "Какое меню на неделю?", "What is the weekly menu?"],
    [
      "Masalan, duşanba: sutli guruç bótqasi, mevalar, mastava va tovuq kotleti, tvorogli zapekanka, tovuqli greçka. Çorşanba kuni bolalar oşi, juma kuni sirniki va dimlama. Tóliq haftalik menyuni saytdagi “Kun tartibi va Menyu” bólimida kórişingiz mumkin.",
      "Например, в понедельник: рисовая молочная каша, фрукты, мастава и куриная котлета, творожная запеканка, гречка с курицей. В среду — детский плов, в пятницу — сырники и димляма. Полное меню на неделю — в разделе «Режим дня и меню».",
      "For example, on Monday: rice milk porridge, fruit, mastava soup with a chicken cutlet, cottage cheese bake and buckwheat with chicken. Wednesday is kids’ plov day, Friday brings cottage cheese pancakes and dimlama. The full weekly menu is in the “Schedule & Menu” section.",
    ],
    false,
  ],
  [
    "safety",
    ["Bolalar xavfsizligi qanday ta’minlanadi?", "Как обеспечивается безопасность?", "How do you keep children safe?"],
    [
      "Boǵça hududi 24/7 video kuzatuv ostida, kiriş FaceID tizimi orqali. Bolani faqat róyxatdagi işonçli şaxslarga topşiramiz. Ota-onalar mobil ilova orqali kameralarni onlayn kórişlari mumkin.",
      "Территория под видеонаблюдением 24/7, вход по системе FaceID. Ребёнка отдаём только доверенным лицам из списка. Родители могут смотреть камеры онлайн через мобильное приложение.",
      "Our premises have 24/7 CCTV and FaceID entry. Children are only handed over to authorised adults on the list, and parents can watch the cameras online in our mobile app.",
    ],
    true,
  ],
  [
    "staff",
    ["Tarbiyaçilaringiz malakasi qanday?", "Какая квалификация у воспитателей?", "How qualified are your teachers?"],
    [
      "Barça tarbiyaçilar oliy pedagogik ma’lumotga ega va kamida 3 yillik tajribaga ega. Har bir guruhda 2 ta tarbiyaçi va 1 ta yordamçi işlaydi. Şuningdek, bolalar psixologi, logoped va hamşira bor.",
      "Все воспитатели имеют высшее педагогическое образование и опыт работы от 3 лет. В каждой группе 2 воспитателя и помощник. Также работают детский психолог, логопед и медсестра.",
      "All teachers hold a degree in education and have at least 3 years of experience. Each group has 2 teachers and an assistant, and we also have a child psychologist, a speech therapist and a nurse.",
    ],
    false,
  ],
  [
    "groups",
    ["Guruhlarda neçta bola bóladi?", "Сколько детей в группе?", "How many children are in a group?"],
    [
      "Guruhlar kiçik: Ilk rivojlanişda 10 ta, Kiçik guruhda 12 ta, Órta guruhda 14 ta, Maktabga tayyorlovda 15 tagaça bola.",
      "Группы небольшие: в Раннем развитии до 10 детей, в Младшей — до 12, в Средней — до 14, в Подготовке к школе — до 15.",
      "Groups are small: up to 10 children in Early Development, 12 in Junior, 14 in Middle and 15 in School Readiness.",
    ],
    false,
  ],
  [
    "language",
    ["Maşǵulotlar qaysi tilda olib boriladi?", "На каком языке проходят занятия?", "What language are lessons taught in?"],
    [
      "Asosiy maşǵulotlar ózbek va rus tillarida olib boriladi. Ingliz tili 3 yoşdan boşlab óyin orqali, tayyorlov guruhida esa har kuni ótiladi.",
      "Основные занятия проходят на узбекском и русском языках. Английский — с 3 лет в игровой форме, а в подготовительной группе — ежедневно.",
      "Core lessons are taught in Uzbek and Russian. English starts at age 3 through play and is taught daily in the School Readiness group.",
    ],
    false,
  ],
  [
    "adaptation",
    ["Moslaşuv davri qanday ótadi?", "Как проходит адаптация?", "How does the adaptation period work?"],
    [
      "Moslaşuv 2 hafta davom etadi: birinçi kunlari bola 2–3 soat qoladi, ota-ona birga bólişi mumkin, keyin vaqt asta-sekin uzaytiriladi. Psixolog har bir bola bilan alohida işlaydi.",
      "Адаптация длится 2 недели: первые дни ребёнок остаётся на 2–3 часа, родитель может быть рядом, затем время постепенно увеличивается. Психолог работает с каждым ребёнком индивидуально.",
      "Adaptation takes 2 weeks: in the first days the child stays for 2–3 hours, a parent may stay too, and the time is extended gradually. Our psychologist works with each child individually.",
    ],
    true,
  ],
  [
    "tour",
    ["Boǵçani oldindan kórsa bóladimi?", "Можно ли посмотреть садик заранее?", "Can we visit before enrolling?"],
    [
      "Albatta! Bepul ekskursiya har kuni 10:00–12:00 va 15:00–17:00 oraliǵida. Saytdagi “Bepul ekskursiyaga yoziliş” tugmasi orqali yoki şu çatda yozilişingiz mumkin.",
      "Конечно! Бесплатная экскурсия каждый день с 10:00 до 12:00 и с 15:00 до 17:00. Записаться можно кнопкой «Записаться на бесплатную экскурсию» или прямо в этом чате.",
      "Of course! Free tours run daily 10:00–12:00 and 15:00–17:00. Book with the “Book a free tour” button or right here in this chat.",
    ],
    false,
  ],
  [
    "health",
    ["Bola kasal bólsa nima qilinadi?", "Что если ребёнок заболел?", "What happens if my child gets sick?"],
    [
      "Har kuni ertalab hamşira kórikdan ótkazadi. Isitmasi yoki kasallik belgilari bólgan bola qabul qilinmaydi. Kasallik sababli 5 kundan ortiq kelmagan kunlar uçun tólov keyingi oyga ótkaziladi (ma’lumotnoma bilan).",
      "Каждое утро медсестра проводит осмотр. Ребёнка с температурой или признаками болезни не принимаем. За пропуск по болезни более 5 дней оплата переносится на следующий месяц (при наличии справки).",
      "Our nurse checks every child each morning; children with a fever or symptoms stay home. If a child misses more than 5 days due to illness, those days are credited to the next month (with a medical note).",
    ],
    false,
  ],
  [
    "payment",
    ["Tólovni qanday amalga oşiriş mumkin?", "Как можно оплатить?", "How can I pay?"],
    [
      "Tólovni naqd, plastik karta (Uzcard, Humo, Visa), Click yoki Payme orqali har oyning 5-sanasigaça amalga oşiriş mumkin.",
      "Оплатить можно наличными, картой (Uzcard, Humo, Visa), через Click или Payme до 5-го числа каждого месяца.",
      "You can pay in cash, by card (Uzcard, Humo, Visa), or via Click or Payme by the 5th of each month.",
    ],
    false,
  ],
  [
    "address",
    ["Manzilingiz qayerda?", "Где вы находитесь?", "Where are you located?"],
    [
      "Manzilimiz: Toşkent ş., Yunusobod tumani, 11-mavze, 25-uy. Xaritani saytning pastki qismida kórişingiz mumkin. Telefon: +998 71 200 00 00.",
      "Наш адрес: г. Ташкент, Юнусабадский район, 11-квартал, дом 25. Карта — внизу сайта. Телефон: +998 71 200 00 00.",
      "We are at 25, Block 11, Yunusabad district, Tashkent. See the map at the bottom of the page. Phone: +998 71 200 00 00.",
    ],
    false,
  ],
  [
    "bring",
    ["Boǵçaga nimalar olib keliş kerak?", "Что нужно принести в садик?", "What should my child bring?"],
    [
      "Almaştiriş uçun kiyim, sport kiyimi, xona poyabzali, şaxsiy soçiq va tiş çótkasi. Kiçkintoylar uçun taglik (pampers) ham kerak bóladi.",
      "Сменную одежду, спортивную форму, сменную обувь, личное полотенце и зубную щётку. Для малышей — подгузники.",
      "Spare clothes, a sports kit, indoor shoes, a personal towel and a toothbrush. Nappies for the little ones.",
    ],
    false,
  ],
  [
    "transport",
    ["Transport xizmati bormi?", "Есть ли трансфер?", "Do you provide transport?"],
    [
      "Hozirça boǵçada avtobus (transport) xizmati yóq, bolalarni ota-onalar yoki işonçli şaxslar olib keladi.",
      "Пока трансфера (автобуса) нет — детей приводят родители или доверенные лица.",
      "We don’t offer a bus service at the moment — children are brought by parents or authorised adults.",
    ],
    false,
  ],
];

// Namuna fikrlar — haqiqiy ota-onalar fikrlari bilan almashtiring.
const testimonials: { author: string; role: T3; text: T3; rating: number }[] = [
  {
    author: "Dilnoza R.",
    role: ["Amirning onasi, órta guruh", "Мама Амира, средняя группа", "Amir’s mum, Middle Group"],
    text: [
      "Amir boǵçaga har kuni xursand bólib boradi. Ingliz tilida ilk sózlarni şu yerda órgandi, tarbiyaçilar juda mehribon.",
      "Амир каждый день идёт в садик с радостью. Первые английские слова выучил здесь, воспитатели очень заботливые.",
      "Amir goes to kindergarten happily every day. He learned his first English words here, and the teachers are so caring.",
    ],
    rating: 5,
  },
  {
    author: "Sardor T.",
    role: ["Malikaning otasi, tayyorlov guruhi", "Папа Малики, подготовительная группа", "Malika’s dad, School Readiness"],
    text: [
      "Bir yil içida Malika óqişni va hisoblaşni órgandi. Kameralar orqali kunni kuzatib boriş juda qulay.",
      "За год Малика научилась читать и считать. Очень удобно, что можно смотреть камеры в течение дня.",
      "Within a year Malika learned to read and count. Being able to check the cameras during the day is really reassuring.",
    ],
    rating: 5,
  },
  {
    author: "Anna K.",
    role: ["Lizaning onasi, kiçik guruh", "Мама Лизы, младшая группа", "Liza’s mum, Junior Group"],
    text: [
      "Moslaşuv juda yumşoq ótdi, psixolog har kuni qanday ótganini aytib turdi. Ovqat ham mazali va soǵlom.",
      "Адаптация прошла очень мягко, психолог каждый день рассказывала, как всё прошло. Еда вкусная и полезная.",
      "Adaptation was very gentle — the psychologist told us how each day went. The food is tasty and healthy too.",
    ],
    rating: 5,
  },
  {
    author: "Bekzod M.",
    role: ["Samirning otasi, ilk rivojlaniş", "Папа Самира, раннее развитие", "Samir’s dad, Early Development"],
    text: [
      "Guruhlar kiçik bólgani uçun har bir bolaga e’tibor katta. Samir kóp gapira boşladi.",
      "Группы маленькие, поэтому внимания каждому ребёнку много. Самир стал гораздо больше говорить.",
      "Groups are small, so every child gets plenty of attention. Samir has started talking so much more.",
    ],
    rating: 5,
  },
];

const gallery: { file: string; category: string; title: T3 }[] = [
  { file: "/gallery/playroom.svg", category: "playroom", title: ["Óyin xonasi", "Игровая комната", "Playroom"] },
  { file: "/gallery/classroom.svg", category: "classroom", title: ["Sinf xonasi", "Учебный класс", "Classroom"] },
  { file: "/gallery/bedroom.svg", category: "bedroom", title: ["Yotoqxona", "Спальня", "Bedroom"] },
  { file: "/gallery/kitchen.svg", category: "kitchen", title: ["Oşxona", "Кухня и столовая", "Kitchen & dining"] },
  { file: "/gallery/yard.svg", category: "yard", title: ["Hovli va óyin maydonçasi", "Двор и площадка", "Yard & playground"] },
  { file: "/gallery/sport.svg", category: "sport", title: ["Sport zali", "Спортзал", "Gym"] },
];

async function main() {
  console.log("🌱 Seed boshlandi...");

  await prisma.siteSettings.upsert({ where: { id: 1 }, update: settings, create: settings });

  for (const [i, g] of groups.entries()) {
    const data = {
      sortOrder: i,
      nameUz: g.name[0],
      nameRu: g.name[1],
      nameEn: g.name[2],
      ageRange: g.ageRange,
      minAgeMonths: g.minAgeMonths,
      maxAgeMonths: g.maxAgeMonths,
      descriptionUz: g.description[0],
      descriptionRu: g.description[1],
      descriptionEn: g.description[2],
      monthlyFee: g.monthlyFee,
      capacity: g.capacity,
      availableSpots: g.availableSpots,
      featuresUz: g.features[0],
      featuresRu: g.features[1],
      featuresEn: g.features[2],
    };
    await prisma.ageGroup.upsert({ where: { slug: g.slug }, update: data, create: { slug: g.slug, ...data } });
  }

  // Ro'yxat ko'rinishidagi kontentni qayta yozamiz (arizalar va suhbatlarga tegilmaydi).
  await prisma.dailySchedule.deleteMany();
  await prisma.dailySchedule.createMany({
    data: schedule.map((s, i) => ({
      time: s.time,
      icon: s.icon,
      sortOrder: i,
      titleUz: s.title[0],
      titleRu: s.title[1],
      titleEn: s.title[2],
      descriptionUz: s.description[0],
      descriptionRu: s.description[1],
      descriptionEn: s.description[2],
    })),
  });

  await prisma.weeklyMenu.deleteMany();
  await prisma.weeklyMenu.createMany({
    data: menu.map(([day, meal, title, description]) => ({
      dayOfWeek: day,
      mealType: meal,
      sortOrder: mealOrder.indexOf(meal),
      titleUz: title[0],
      titleRu: title[1],
      titleEn: title[2],
      descriptionUz: description[0],
      descriptionRu: description[1],
      descriptionEn: description[2],
    })),
  });

  await prisma.knowledgeBase.deleteMany();
  await prisma.knowledgeBase.createMany({
    data: knowledge.map(([category, q, a, showInFaq], i) => ({
      category,
      sortOrder: i,
      showInFaq,
      questionUz: q[0],
      questionRu: q[1],
      questionEn: q[2],
      answerUz: a[0],
      answerRu: a[1],
      answerEn: a[2],
    })),
  });

  await prisma.testimonial.deleteMany();
  await prisma.testimonial.createMany({
    data: testimonials.map((t, i) => ({
      authorName: t.author,
      sortOrder: i,
      rating: t.rating,
      roleUz: t.role[0],
      roleRu: t.role[1],
      roleEn: t.role[2],
      textUz: t.text[0],
      textRu: t.text[1],
      textEn: t.text[2],
    })),
  });

  await prisma.galleryItem.deleteMany();
  await prisma.galleryItem.createMany({
    data: gallery.map((g, i) => ({
      imageUrl: g.file,
      category: g.category,
      sortOrder: i,
      titleUz: g.title[0],
      titleRu: g.title[1],
      titleEn: g.title[2],
    })),
  });

  console.log(
    `✅ Tayyor: ${groups.length} guruh, ${schedule.length} kun tartibi bandi, ${menu.length} menyu taomi, ${knowledge.length} savol-javob, ${testimonials.length} fikr, ${gallery.length} rasm.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
