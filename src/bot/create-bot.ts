import { sequentialize } from "@grammyjs/runner";
import { Bot, GrammyError, InlineKeyboard, Keyboard, type BotConfig, type Context } from "grammy";
import { suggestGroup } from "@/lib/age";
import { loadSiteData } from "@/lib/data";
import { parseGender } from "@/lib/gender";
import { createLead, findDuplicateLead } from "@/lib/leads";
import { toLocale, type Lang } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";
import { answerQuestion } from "./advisor";
import { applyAnswer, completeDraftSchema, isEnrollStep, mergeExtracted, missingFields, nextStep, type Draft, type EnrollStep } from "./enroll";
import { extractApplication } from "./extract";
import { CHOOSE_LANGUAGE, LANGUAGE_BUTTONS, isCancel, menuAction, siteMessages, texts, type MenuAction } from "./texts";
import { getUser, setLanguage, setStep, type BotUser } from "./users";
import { aboutView, confirmView, currentMenuDay, esc, fill, formView, isExplicitTicket, menuView, parseTicket, scheduleView, statusView } from "./views";

const HTML = { parse_mode: "HTML", link_preview_options: { is_disabled: true } } as const;
/** Saytdagi chat bilan bir xil chegaralar */
const MAX_QUESTION = 2000;
const TELEGRAM_LIMIT = 4096;

const languageKeyboard = () => LANGUAGE_BUTTONS.reduce((kb, [lang, label]) => kb.text(label, `lang:${lang}`), new InlineKeyboard());

const mainKeyboard = (lang: Lang) => {
  const m = texts[lang].menu;
  return new Keyboard().text(m.ai).text(m.enroll).row().text(m.food).row().text(m.about).row().text(m.status).text(m.language).resized().persistent();
};
/** Ariza klaviaturasi: hali yozilmagan telefon va jins uchun tayyor tugmalar */
function formKeyboard(draft: Draft, lang: Lang, only?: EnrollStep) {
  const t = texts[lang];
  const kb = new Keyboard();
  const needs = (field: "phone" | "childGender") => (only ? only === field : draft[field] == null);
  if (needs("phone")) kb.requestContact(t.sharePhone).row();
  if (needs("childGender")) kb.text(t.gender.BOY).text(t.gender.GIRL).row();
  return kb.text(t.cancel).resized();
}

function foodKeyboard(lang: Lang) {
  const kb = new InlineKeyboard();
  Object.entries(siteMessages[lang].schedule.days).forEach(([day, name], i) => {
    kb.text(name, `menu:${day}`);
    if (i % 3 === 2) kb.row();
  });
  return kb.text(texts[lang].scheduleButton, "schedule");
}

/** AI ishlayotganda "yozmoqda..." ko'rsatib turadi */
async function withTyping<T>(ctx: Context, work: () => Promise<T>): Promise<T> {
  const typing = () => ctx.replyWithChatAction("typing").catch(() => {});
  void typing();
  const timer = setInterval(typing, 4_000);
  try {
    return await work();
  } finally {
    clearInterval(timer);
  }
}

/** Bitta ota-onaning xabarlari navbat bilan, turli ota-onalarniki — parallel (runner bilan) */
export function createBot(token: string, config?: BotConfig<Context>) {
  const bot = new Bot(token, config);
  bot.use(sequentialize((ctx) => ctx.chat?.id.toString()));

  // TELEGRAM_ADMIN_CHAT_ID ni bilib olish uchun: shaxsiy chatda ham, guruhda ham ishlaydi
  bot.command("id", (ctx) => ctx.reply(`Chat ID: ${ctx.chat.id}`));

  // Bot faqat shaxsiy chatda gaplashadi (adminlar guruhidagi yozishmalarga aralashmaydi)
  const chat = bot.chatType("private");

  chat.command("start", async (ctx) => {
    await getUser(String(ctx.from.id));
    await setStep(String(ctx.from.id), null);
    await ctx.reply(CHOOSE_LANGUAGE, { reply_markup: languageKeyboard() });
  });

  chat.callbackQuery(/^lang:(UZ|RU|EN)$/, async (ctx) => {
    const lang = ctx.match[1] as Lang;
    const id = String(ctx.from.id);
    await getUser(id);
    await setLanguage(id, lang);
    await setStep(id, null);
    await ctx.answerCallbackQuery();
    const { settings } = await loadSiteData(toLocale(lang));
    await ctx.reply(fill(texts[lang].welcome, { name: settings.name }), { reply_markup: mainKeyboard(lang) });
  });

  /** Tili tanlangan foydalanuvchi; aks holda til so'raladi va null qaytadi */
  async function requireUser(ctx: Context): Promise<(BotUser & { language: Lang }) | null> {
    const user = await getUser(String(ctx.from!.id));
    if (user.language) return { ...user, language: user.language };
    await ctx.reply(CHOOSE_LANGUAGE, { reply_markup: languageKeyboard() });
    return null;
  }

  async function askStep(ctx: Context, step: EnrollStep, draft: Draft, lang: Lang) {
    const t = texts[lang];
    if (step === "form") return ctx.reply(formView(draft, [], lang), { ...HTML, reply_markup: formKeyboard(draft, lang) });
    if (step === "group") {
      const { groups } = await loadSiteData(toLocale(lang));
      const suggested = suggestGroup(groups, Math.round((draft.childAge ?? 0) * 12))?.id;
      const kb = new InlineKeyboard();
      for (const g of groups) {
        kb.text(`${g.id === suggested ? "⭐ " : ""}${g.name} (${g.ageRange})`, `group:${g.id}`).row();
      }
      const list = groups.map((g) => `• <b>${esc(g.name)}</b>: ${esc(g.feeLabel)}, ${fill(t.spots, { count: g.availableSpots })}`).join("\n");
      return ctx.reply(`${t.ask.group}\n\n${list}`, { ...HTML, reply_markup: kb.text(t.skip, "skip:group") });
    }
    if (step === "notes") return ctx.reply(t.ask.notes, { reply_markup: new InlineKeyboard().text(t.skip, "skip:notes") });
    if (step === "confirm") {
      const { groups } = await loadSiteData(toLocale(lang));
      const group = groups.find((g) => g.id === draft.groupId)?.name ?? null;
      const kb = new InlineKeyboard().text(t.send, "send").text(t.cancel, "cancel");
      return ctx.reply(confirmView(draft, group, lang), { ...HTML, reply_markup: kb });
    }
    return ctx.reply(t.ask[step], { reply_markup: formKeyboard(draft, lang, step) });
  }

  async function advance(ctx: Context, from: EnrollStep, draft: Draft, user: BotUser & { language: Lang }) {
    const step = nextStep(from, draft);
    await setStep(user.telegramId, step, draft);
    await askStep(ctx, step, draft, user.language);
  }

  async function cancelForm(ctx: Context, user: BotUser & { language: Lang }) {
    await setStep(user.telegramId, null);
    const t = texts[user.language];
    await ctx.reply(isEnrollStep(user.step) ? t.cancelled : t.menuHint, { reply_markup: mainKeyboard(user.language) });
  }

  async function replyStatus(ctx: Context, ticketNumber: string, lang: Lang): Promise<boolean> {
    const lead = await prisma.lead.findUnique({ where: { ticketNumber }, select: { ticketNumber: true, status: true, createdAt: true } });
    if (lead) await ctx.reply(statusView(lead, lang), { ...HTML, reply_markup: mainKeyboard(lang) });
    else await ctx.reply(fill(texts[lang].statusNotFound, { ticket: ticketNumber }));
    return Boolean(lead);
  }

  async function runMenu(ctx: Context, action: MenuAction, user: BotUser & { language: Lang }) {
    const { telegramId: id, language: lang } = user;
    const t = texts[lang];
    await setStep(id, action === "status" ? "status" : action === "enroll" ? "form" : null, action === "enroll" ? {} : undefined);
    switch (action) {
      case "ai":
        return ctx.reply(t.aiIntro, { reply_markup: mainKeyboard(lang) });
      case "enroll":
        return askStep(ctx, "form", {}, lang);
      case "status":
        return ctx.reply(t.statusAsk, { reply_markup: mainKeyboard(lang) });
      case "language":
        return ctx.reply(CHOOSE_LANGUAGE, { reply_markup: languageKeyboard() });
      case "food":
        return ctx.reply(menuView(await loadSiteData(toLocale(lang)), currentMenuDay().day, lang), { ...HTML, reply_markup: foodKeyboard(lang) });
      case "about": {
        const data = await loadSiteData(toLocale(lang));
        const kb = new InlineKeyboard().url(t.about.map, `https://maps.google.com/?q=${data.settings.latitude},${data.settings.longitude}`);
        // Telegram tugmada localhost havolasini qabul qilmaydi — sayt joylangach tugma ham chiqadi
        if (SITE_URL.startsWith("https://")) kb.url(`🌐 ${t.about.site}`, `${SITE_URL}/${toLocale(lang)}`);
        return ctx.reply(aboutView(data, lang), { ...HTML, reply_markup: kb });
      }
    }
  }

  chat.command("menu", async (ctx) => {
    const user = await requireUser(ctx);
    if (!user) return;
    await setStep(user.telegramId, null);
    await ctx.reply(texts[user.language].menuHint, { reply_markup: mainKeyboard(user.language) });
  });
  chat.command("cancel", async (ctx) => {
    const user = await requireUser(ctx);
    if (user) await cancelForm(ctx, user);
  });

  chat.callbackQuery(/^(menu:([1-6])|schedule)$/, async (ctx) => {
    const user = await requireUser(ctx);
    await ctx.answerCallbackQuery();
    if (!user) return;
    const data = await loadSiteData(toLocale(user.language));
    const view = ctx.match[2] ? menuView(data, Number(ctx.match[2]), user.language) : scheduleView(data, user.language);
    await ctx.editMessageText(view, { ...HTML, reply_markup: foodKeyboard(user.language) }).catch((err) => {
      // O'sha tugma qayta bosilsa, Telegram "message is not modified" deydi — bu xato emas
      if (!(err instanceof GrammyError && err.description.includes("not modified"))) throw err;
    });
  });

  /** So'rovnoma tugmalari: faqat o'z bosqichida ishlaydi (eski xabardagi tugma qayta bosilsa — ogohlantirish) */
  chat.callbackQuery(/^(group:(.+)|skip:(group|notes)|send|cancel)$/, async (ctx) => {
    const user = await requireUser(ctx);
    if (!user) return void (await ctx.answerCallbackQuery());
    const { language: lang, step, draft, telegramId: id } = user;
    const t = texts[lang];
    const [action, groupId, skipped] = [ctx.match[1], ctx.match[2], ctx.match[3]];
    const expected = groupId ? "group" : (skipped ?? "confirm");
    if (step !== expected) return void (await ctx.answerCallbackQuery({ text: t.expired }));

    await ctx.answerCallbackQuery();
    await ctx.editMessageReplyMarkup().catch(() => {}); // tugmalar ikkinchi marta bosilmasin
    if (action === "cancel") return cancelForm(ctx, user);
    if (groupId) return advance(ctx, "group", { ...draft, groupId }, user);
    if (skipped) return advance(ctx, skipped as "group" | "notes", draft, user);

    // ✅ Yuborish
    const data = completeDraftSchema.safeParse(draft);
    if (!data.success) {
      await setStep(id, null);
      return void (await ctx.reply(t.expired, { reply_markup: mainKeyboard(lang) }));
    }
    const duplicate = await findDuplicateLead(data.data);
    if (duplicate) {
      await setStep(id, null);
      const text = fill(t.duplicate, { ticket: duplicate.ticketNumber ?? "", status: t.status[duplicate.status] });
      return void (await ctx.reply(text, { reply_markup: mainKeyboard(lang) }));
    }
    if (!rateLimit(`tg-lead:${id}`, 5, 10 * 60_000)) {
      await askStep(ctx, "confirm", draft, lang);
      return void (await ctx.reply(siteMessages[lang].form.errors.rateLimit));
    }
    let ticket: string | null;
    try {
      const lead = await createLead({
        type: "ENROLLMENT",
        ...data.data,
        telegramUsername: ctx.from.username,
        preferredLanguage: lang,
        source: "TELEGRAM_BOT",
      });
      ticket = lead.ticketNumber;
    } catch (err) {
      console.error("Bot arizasi saqlanmadi:", err);
      // Qoralama saqlanib qoladi: ota-ona "Yuborish"ni qayta bosishi mumkin
      await ctx.reply(siteMessages[lang].form.errors.generic);
      return void (await askStep(ctx, "confirm", draft, lang));
    }
    await setStep(id, null);
    const f = siteMessages[lang].form;
    await ctx.reply(`🎉 <b>${esc(f.successTitle)}</b>\n${esc(f.ticket)}: <b>#${esc(ticket ?? "")}</b>\n\n${esc(f.successText)}`, {
      ...HTML,
      reply_markup: mainKeyboard(lang),
    });
  });
  chat.on("callback_query", (ctx) => ctx.answerCallbackQuery());

  /** Yozilganini saqlaydi; hammasi yig'ilgan bo'lsa — davom etadi, aks holda qolganini so'raydi */
  async function continueForm(ctx: Context, draft: Draft, errors: string[], user: BotUser & { language: Lang }, understood = true) {
    if (!missingFields(draft).length) return advance(ctx, "form", draft, user);
    await setStep(user.telegramId, "form", draft);
    await ctx.reply(formView(draft, errors, user.language, understood), { ...HTML, reply_markup: formKeyboard(draft, user.language) });
  }

  /** Erkin matn: istalgan tartibda, bitta yoki bir necha xabarda */
  async function handleForm(ctx: Context, text: string, user: BotUser & { language: Lang }) {
    const { language: lang, draft, telegramId: id } = user;
    const t = texts[lang];
    if (text === t.gender.BOY || text === t.gender.GIRL) {
      return continueForm(ctx, { ...draft, childGender: text === t.gender.BOY ? "BOY" : "GIRL" }, [], user);
    }
    // Ismdan keyin bitta so'z yozilsa — bu familiya (AI alohida so'zni har doim ham tanimaydi)
    if (draft.firstName && /^[\p{L}'‘’ʻʼ`-]{3,}$/u.test(text) && !parseGender(text)) {
      const merged = mergeExtracted({ childFullName: text }, draft, lang);
      return continueForm(ctx, merged.draft, merged.errors, user);
    }
    if (text.length > MAX_QUESTION) return ctx.reply(t.tooLong);
    if (!rateLimit(`tg:${id}`, 10, 60_000)) return ctx.reply(t.rateLimit);
    const found = await withTyping(ctx, () => extractApplication(text, draft));
    if (!found) {
      // AI hozir ishlamayapti — ariza to'xtab qolmasin, bittalab so'raymiz
      return advance(ctx, "form", draft, user);
    }
    const merged = mergeExtracted(found, draft, lang);
    return continueForm(ctx, merged.draft, merged.errors, user, merged.changed || merged.errors.length > 0);
  }

  async function handleAnswer(ctx: Context, text: string, user: BotUser & { language: Lang }) {
    const { language: lang, draft } = user;
    const step = user.step as EnrollStep;
    if (step === "form") return handleForm(ctx, text, user);
    if (step === "group" || step === "confirm") return askStep(ctx, step, draft, lang); // bu yerda faqat tugmalar
    const result = applyAnswer(step, text, draft, lang);
    if (!result.ok) return ctx.reply(result.error);
    return advance(ctx, step, result.draft, user);
  }

  chat.on("message:contact", async (ctx) => {
    const user = await requireUser(ctx);
    if (!user) return;
    const { step, draft, language: lang } = user;
    if (step === "form" || step === "phone") {
      const result = applyAnswer("phone", ctx.message.contact.phone_number, draft, lang);
      if (step === "phone") return void (result.ok ? await advance(ctx, step, result.draft, user) : await ctx.reply(result.error));
      await continueForm(ctx, result.ok ? result.draft : draft, result.ok ? [] : [result.error], user);
    }
    else await ctx.reply(texts[user.language].menuHint, { reply_markup: mainKeyboard(user.language) });
  });

  chat.on("message:text", async (ctx) => {
    const user = await requireUser(ctx);
    if (!user) return;
    const { language: lang, telegramId: id } = user;
    const t = texts[lang];
    const text = ctx.message.text.trim();

    if (isCancel(text)) return cancelForm(ctx, user);
    const action = menuAction(text);
    if (action) return void (await runMenu(ctx, action, user));
    if (isEnrollStep(user.step)) return void (await handleAnswer(ctx, text, user));

    if (!rateLimit(`tg:${id}`, 10, 60_000)) return void (await ctx.reply(t.rateLimit));

    if (user.step === "status" || isExplicitTicket(text)) {
      const ticket = parseTicket(text);
      if (ticket) {
        if (await replyStatus(ctx, ticket, lang)) await setStep(id, null);
        return;
      }
      // Raqam emas, savol yozilgan bo'lsa — AI javob beradi
      if (/^[#\d\s-]+$/.test(text) || /^#?\s*sk/i.test(text)) return void (await ctx.reply(t.statusFormat));
      await setStep(id, null);
    }

    if (text.length > MAX_QUESTION) return void (await ctx.reply(t.tooLong));
    const answer = await withTyping(ctx, () => answerQuestion(user, text, lang, ctx.from.username));
    await ctx.reply(answer.slice(0, TELEGRAM_LIMIT), { reply_markup: mainKeyboard(lang), link_preview_options: { is_disabled: true } });
  });

  // Rasm, ovozli xabar va h.k.
  chat.on("message", async (ctx) => {
    const user = await requireUser(ctx);
    if (user) await ctx.reply(texts[user.language].onlyText);
  });

  bot.catch(async ({ ctx, error }) => {
    // 403: ota-ona botni bloklagan — javob yozib bo'lmaydi
    if (error instanceof GrammyError && error.error_code === 403) return;
    // GrammyError ichida yuborilgan xabar matni (shaxsiy ma'lumot) bor — faqat tavsifini yozamiz
    console.error("Bot xatosi:", error instanceof GrammyError ? `${error.method}: ${error.description}` : error);
    if (ctx.chat?.type !== "private" || !ctx.from) return;
    const user = await getUser(String(ctx.from.id)).catch(() => null);
    const settings = await prisma.siteSettings.findUnique({ where: { id: 1 }, select: { phonePrimary: true } }).catch(() => null);
    await ctx.reply(fill(texts[user?.language ?? "UZ"].error, { phone: settings?.phonePrimary ?? "" })).catch(() => {});
  });

  return bot;
}

/** Telegram'dagi "/" menyusi, har bir tilda */
export async function setupCommands(bot: Bot) {
  const list = (lang: Lang) => Object.entries(texts[lang].commands).map(([command, description]) => ({ command, description }));
  await bot.api.setMyCommands(list("UZ"));
  await bot.api.setMyCommands(list("RU"), { language_code: "ru" });
  await bot.api.setMyCommands(list("EN"), { language_code: "en" });
}
