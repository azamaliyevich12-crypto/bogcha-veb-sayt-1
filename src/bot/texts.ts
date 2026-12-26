import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import uz from "@/messages/uz.json";
import type { Lang } from "@/lib/locale";
import type { ChildGender } from "@/lib/validation";

/** Saytdagi tarjimalar: xato matnlari, kun va ovqat nomlari ikki marta yozilmaydi */
export const siteMessages: Record<Lang, typeof uz> = { UZ: uz, RU: ru, EN: en };

export type LeadStatus = "NEW" | "CALLED" | "NO_ANSWER" | "SCHEDULED" | "ENROLLED" | "REJECTED";
export type MenuAction = "ai" | "enroll" | "food" | "about" | "status" | "language";

type Texts = {
  menu: Record<MenuAction, string>;
  welcome: string;
  menuHint: string;
  aiIntro: string;
  onlyText: string;
  tooLong: string;
  rateLimit: string;
  error: string;
  expired: string;
  cancelled: string;
  cancel: string;
  skip: string;
  send: string;
  sharePhone: string;
  /** Bittalab so'rash (AI ishlamay qolsa) va oxirgi bosqichlar */
  ask: { parentName: string; phone: string; childFullName: string; childAge: string; childGender: string; address: string; group: string; notes: string };
  form: { intro: string; example: string; saved: string; missing: string; surname: string; notUnderstood: string };
  gender: Record<ChildGender, string>;
  childAgeError: string;
  childGenderError: string;
  spots: string;
  confirmTitle: string;
  fields: { parentName: string; phone: string; childFullName: string; childAge: string; childGender: string; address: string; group: string; notes: string };
  ageUnit: string;
  autoGroup: string;
  duplicate: string;
  today: string;
  scheduleButton: string;
  noData: string;
  about: { address: string; hours: string; phone: string; site: string; map: string };
  statusAsk: string;
  statusFormat: string;
  statusNotFound: string;
  statusDate: string;
  status: Record<LeadStatus, string>;
  commands: { start: string; menu: string; cancel: string };
};

export const CHOOSE_LANGUAGE = "Tilni tanlang · Выберите язык · Choose a language";
export const LANGUAGE_BUTTONS: [Lang, string][] = [
  ["UZ", "🇺🇿 Ózbekça"],
  ["RU", "🇷🇺 Русский"],
  ["EN", "🇬🇧 English"],
];

// O'zbekcha matnlar saytdagidek yangi alifboda (ş, ç, ó, ǵ)
export const texts: Record<Lang, Texts> = {
  UZ: {
    menu: {
      ai: "🤖 AI Maslahatçi",
      enroll: "📝 Róyxatga yozdiriş",
      food: "🍲 Menyu va Kun tartibi",
      about: "ℹ️ Boǵça haqida / Aloqa",
      status: "🔎 Arizam holati",
      language: "🌐 Tilni ózgartiriş",
    },
    welcome: "Assalomu alaykum! 👋 Bu {name} boǵçasining rasmiy boti.\n\nKerakli bólimni tanlang yoki savolingizni şunçaki yozing — AI maslahatçi javob beradi.",
    menuHint: "Kerakli bólimni tanlang yoki savolingizni yozing.",
    aiIntro: "Savolingizni yozing 👇\nMasalan: “Oylik tólov qança?”, “Bóş órinlar bormi?”, “Qanday hujjatlar kerak?”",
    onlyText: "Hozirça faqat matnli xabarlarni tuşunaman. Iltimos, savolingizni yozib yuboring.",
    tooLong: "Xabar juda uzun. Iltimos, qisqaroq yozing.",
    rateLimit: "Juda kóp xabar yubordingiz. Iltimos, bir daqiqadan sóng qayta urinib kóring.",
    error: "Xatolik yuz berdi. Iltimos, birozdan sóng qayta urinib kóring yoki qónǵiroq qiling: {phone}",
    expired: "Bu tugma eskirgan. Menyudan qaytadan tanlang.",
    cancelled: "Ariza bekor qilindi.",
    cancel: "❌ Bekor qiliş",
    skip: "⏭ Ótkazib yuboriş",
    send: "✅ Yuboriş",
    sharePhone: "📱 Raqamni yuboriş",
    ask: {
      parentName: "Ism va familiyangizni yozing (ota-ona).",
      phone: "Telefon raqamingizni yuboring: pastdagi tugmani bosing yoki yozing.\nMasalan: +998 90 123 45 67",
      childFullName: "Bolaning ism va familiyasini yozing.",
      childAge: "Bola neça yoşda? Masalan: 4, 3 yarim yoki 18 oy.",
      childGender: "Bola óǵilmi yoki qizmi?",
      address: "Yaşaş manzilingizni yozing: tuman, mahalla yoki kóça.\nMasalan: Çilonzor tumani, 9-kvartal",
      group: "Guruhni tanlang. ⭐ — bola yoşiga mos guruh.",
      notes: "Qóşimça izoh bormi? Masalan: allergiya yoki qulay vaqt.",
    },
    form: {
      intro: "Quyidagi ma’lumotlarni yozib yuboring. Tartibi muhim emas: bitta xabarda ham, bólib-bólib ham yozsangiz bóladi.",
      example: "Masalan: Amir Karimov, 4 yoş, óǵil bola, otasi Anvar Karimov, +998 90 123 45 67, Çilonzor tumani, 9-kvartal",
      saved: "✅ Yozib oldim:",
      missing: "✍️ Yana şularni yozib yuboring:",
      surname: "Bolaning familiyasi",
      notUnderstood: "Bu xabardan ariza uçun ma’lumot topa olmadim. Savol bermoqçi bólsangiz, avval arizani bekor qiling.",
    },
    gender: { BOY: "👦 Óǵil bola", GIRL: "👧 Qiz bola" },
    childGenderError: "Bola jinsini tanlang: óǵil yoki qiz.",
    childAgeError: "Yoşni tuşunmadim. Boǵça 1 yoşdan 8 yoşgaça bolalarni qabul qiladi. Masalan: 4, 3 yarim yoki 18 oy.",
    spots: "{count} ta bóş órin",
    confirmTitle: "Ma’lumotlarni tekşiring:",
    fields: {
      childFullName: "Bolaning ism va familiyasi",
      childAge: "Bola yoşi",
      childGender: "Bola jinsi",
      parentName: "Ota-onaning ismi",
      phone: "Telefon raqami",
      address: "Yaşaş manzili",
      group: "Guruh",
      notes: "Izoh",
    },
    ageUnit: "{age} yoş",
    autoGroup: "yoşiga qarab tanlanadi",
    duplicate: "⚠️ Bu telefon va bola uçun ariza allaqaçon bor: #{ticket}\nHolati: {status}\n\nQayta yuboriş şart emas — menejerimiz siz bilan boǵlanadi.",
    today: "bugun",
    scheduleButton: "🕘 Kun tartibi",
    noData: "Hozirça ma’lumot kiritilmagan.",
    about: { address: "Manzil", hours: "Iş vaqti", phone: "Telefon", site: "Sayt", map: "📍 Xaritada oçiş" },
    statusAsk: "Ariza raqamini yozing. Masalan: #SK-1001",
    statusFormat: "Raqam notóǵri yozilgan. Masalan: #SK-1001",
    statusNotFound: "#{ticket} raqamli ariza topilmadi. Raqamni tekşirib, qayta yozing.",
    statusDate: "Yuborilgan sana",
    status: {
      NEW: "🆕 Yangi — menejerimiz tez orada qónǵiroq qiladi",
      CALLED: "📞 Siz bilan boǵlanildi",
      NO_ANSWER: "📵 Qónǵiroq qildik, javob bólmadi — yana boǵlanamiz",
      SCHEDULED: "🗓 Uçraşuv belgilangan",
      ENROLLED: "🎉 Boǵçaga qabul qilindi",
      REJECTED: "Ariza yopilgan",
    },
    commands: { start: "Boşlaş va til tanlaş", menu: "Asosiy menyu", cancel: "Arizani bekor qiliş" },
  },
  RU: {
    menu: {
      ai: "🤖 AI-консультант",
      enroll: "📝 Записать ребёнка",
      food: "🍲 Меню и режим дня",
      about: "ℹ️ О садике / Контакты",
      status: "🔎 Статус заявки",
      language: "🌐 Сменить язык",
    },
    welcome: "Здравствуйте! 👋 Это официальный бот детского сада {name}.\n\nВыберите раздел или просто напишите вопрос — ответит AI-консультант.",
    menuHint: "Выберите раздел или напишите свой вопрос.",
    aiIntro: "Напишите ваш вопрос 👇\nНапример: «Сколько стоит в месяц?», «Есть ли свободные места?», «Какие документы нужны?»",
    onlyText: "Пока я понимаю только текстовые сообщения. Пожалуйста, напишите ваш вопрос.",
    tooLong: "Сообщение слишком длинное. Пожалуйста, напишите короче.",
    rateLimit: "Слишком много сообщений. Попробуйте снова через минуту.",
    error: "Произошла ошибка. Попробуйте чуть позже или позвоните нам: {phone}",
    expired: "Эта кнопка устарела. Выберите раздел в меню заново.",
    cancelled: "Заявка отменена.",
    cancel: "❌ Отменить",
    skip: "⏭ Пропустить",
    send: "✅ Отправить",
    sharePhone: "📱 Отправить номер",
    ask: {
      parentName: "Напишите ваши имя и фамилию (родитель).",
      phone: "Отправьте номер телефона: нажмите кнопку ниже или напишите.\nНапример: +998 90 123 45 67",
      childFullName: "Напишите имя и фамилию ребёнка.",
      childAge: "Сколько лет ребёнку? Например: 4, 3 с половиной или 18 месяцев.",
      childGender: "Это мальчик или девочка?",
      address: "Напишите адрес проживания: район, махалля или улица.\nНапример: Чиланзарский район, 9-й квартал",
      group: "Выберите группу. ⭐ — подходит по возрасту.",
      notes: "Есть ли комментарий? Например: аллергия или удобное время.",
    },
    form: {
      intro: "Напишите данные ниже. Порядок не важен: можно одним сообщением или по частям.",
      example: "Например: Амир Каримов, 4 года, мальчик, папа Анвар Каримов, +998 90 123 45 67, Чиланзарский район, 9-й квартал",
      saved: "✅ Записал:",
      missing: "✍️ Напишите ещё:",
      surname: "Фамилия ребёнка",
      notUnderstood: "Не нашёл в сообщении данных для заявки. Если хотите задать вопрос, сначала отмените заявку.",
    },
    gender: { BOY: "👦 Мальчик", GIRL: "👧 Девочка" },
    childGenderError: "Укажите пол ребёнка: мальчик или девочка.",
    childAgeError: "Не удалось понять возраст. Садик принимает детей от 1 до 8 лет. Например: 4, 3 с половиной или 18 месяцев.",
    spots: "свободных мест: {count}",
    confirmTitle: "Проверьте данные:",
    fields: {
      childFullName: "Имя и фамилия ребёнка",
      childAge: "Возраст ребёнка",
      childGender: "Пол ребёнка",
      parentName: "Имя родителя",
      phone: "Номер телефона",
      address: "Адрес проживания",
      group: "Группа",
      notes: "Комментарий",
    },
    ageUnit: "{age} (лет)",
    autoGroup: "подберём по возрасту",
    duplicate: "⚠️ Заявка с этим телефоном и ребёнком уже есть: #{ticket}\nСтатус: {status}\n\nОтправлять повторно не нужно — менеджер свяжется с вами.",
    today: "сегодня",
    scheduleButton: "🕘 Режим дня",
    noData: "Информация пока не добавлена.",
    about: { address: "Адрес", hours: "Часы работы", phone: "Телефон", site: "Сайт", map: "📍 Открыть на карте" },
    statusAsk: "Напишите номер заявки. Например: #SK-1001",
    statusFormat: "Номер указан неверно. Например: #SK-1001",
    statusNotFound: "Заявка #{ticket} не найдена. Проверьте номер и напишите ещё раз.",
    statusDate: "Дата отправки",
    status: {
      NEW: "🆕 Новая — менеджер скоро позвонит",
      CALLED: "📞 С вами связались",
      NO_ANSWER: "📵 Мы звонили, но не дозвонились — свяжемся ещё раз",
      SCHEDULED: "🗓 Встреча назначена",
      ENROLLED: "🎉 Ребёнок принят в садик",
      REJECTED: "Заявка закрыта",
    },
    commands: { start: "Начать и выбрать язык", menu: "Главное меню", cancel: "Отменить заявку" },
  },
  EN: {
    menu: {
      ai: "🤖 AI Assistant",
      enroll: "📝 Enroll a child",
      food: "🍲 Menu & Daily schedule",
      about: "ℹ️ About / Contacts",
      status: "🔎 My application",
      language: "🌐 Change language",
    },
    welcome: "Hello! 👋 This is the official bot of {name} kindergarten.\n\nChoose a section or simply type your question — the AI assistant will answer.",
    menuHint: "Choose a section or type your question.",
    aiIntro: "Type your question 👇\nFor example: “What is the monthly fee?”, “Are there any available spots?”, “Which documents do you need?”",
    onlyText: "I can only read text messages for now. Please type your question.",
    tooLong: "The message is too long. Please make it shorter.",
    rateLimit: "Too many messages. Please try again in a minute.",
    error: "Something went wrong. Please try again a little later or call us: {phone}",
    expired: "This button has expired. Please choose from the menu again.",
    cancelled: "Application cancelled.",
    cancel: "❌ Cancel",
    skip: "⏭ Skip",
    send: "✅ Send",
    sharePhone: "📱 Share my number",
    ask: {
      parentName: "What is your full name (parent)?",
      phone: "Share your phone number: press the button below or type it.\nFor example: +998 90 123 45 67",
      childFullName: "What is the child’s full name?",
      childAge: "How old is the child? For example: 4, 3 and a half or 18 months.",
      childGender: "Is the child a boy or a girl?",
      address: "What is your home address: district, mahalla or street?\nFor example: Chilonzor district, block 9",
      group: "Choose a group. ⭐ marks the one for the child’s age.",
      notes: "Any notes? For example: allergies or a convenient time.",
    },
    form: {
      intro: "Please send the details below. The order doesn’t matter: one message or several, both are fine.",
      example: "For example: Amir Karimov, 4 years old, boy, father Anvar Karimov, +998 90 123 45 67, Chilonzor district, block 9",
      saved: "✅ Got it:",
      missing: "✍️ Please also send:",
      surname: "Child’s last name",
      notUnderstood: "I couldn’t find any application details in that message. To ask a question, cancel the application first.",
    },
    gender: { BOY: "👦 Boy", GIRL: "👧 Girl" },
    childGenderError: "Please choose the child’s gender: boy or girl.",
    childAgeError: "I couldn’t understand the age. We accept children from 1 to 8 years old. For example: 4, 3 and a half or 18 months.",
    spots: "available spots: {count}",
    confirmTitle: "Please check the details:",
    fields: {
      childFullName: "Child’s first and last name",
      childAge: "Child’s age",
      childGender: "Child’s gender",
      parentName: "Parent’s name",
      phone: "Phone number",
      address: "Home address",
      group: "Group",
      notes: "Notes",
    },
    ageUnit: "{age} years",
    autoGroup: "chosen by age",
    duplicate: "⚠️ There is already an application for this phone and child: #{ticket}\nStatus: {status}\n\nNo need to send it again — our manager will contact you.",
    today: "today",
    scheduleButton: "🕘 Daily schedule",
    noData: "No information has been added yet.",
    about: { address: "Address", hours: "Working hours", phone: "Phone", site: "Website", map: "📍 Open in maps" },
    statusAsk: "Type your application ID. For example: #SK-1001",
    statusFormat: "That ID doesn’t look right. For example: #SK-1001",
    statusNotFound: "Application #{ticket} was not found. Please check the ID and type it again.",
    statusDate: "Sent on",
    status: {
      NEW: "🆕 New — our manager will call you soon",
      CALLED: "📞 We have contacted you",
      NO_ANSWER: "📵 We called but got no answer — we’ll try again",
      SCHEDULED: "🗓 A meeting is scheduled",
      ENROLLED: "🎉 Enrolled in the kindergarten",
      REJECTED: "Application closed",
    },
    commands: { start: "Start and choose a language", menu: "Main menu", cancel: "Cancel the application" },
  },
};

// Emoji variantlari (U+FE0F) ba'zi klientlarda tushib qoladi
const plain = (text: string) => text.replace(/\uFE0F/g, "").trim();
const MENU_LOOKUP = new Map<string, MenuAction>(
  Object.values(texts).flatMap((t) => Object.entries(t.menu).map(([action, label]) => [plain(label), action as MenuAction] as const)),
);
const CANCEL_LABELS = new Set(Object.values(texts).map((t) => plain(t.cancel)));

/** Til almashgandan keyin ham eski klaviatura tugmalari ishlaydi */
export const menuAction = (text: string) => MENU_LOOKUP.get(plain(text));
export const isCancel = (text: string) => CANCEL_LABELS.has(plain(text));
