/**
 * Gemini modeli. PRD'dagi gemini-2.5-flash yangi foydalanuvchilarga endi berilmaydi
 * (Google 404 qaytaradi va gemini-3.5-flash-lite'ni tavsiya qiladi).
 * Boshqa modelga o'tish uchun .env dagi GEMINI_MODEL ni o'zgartiring.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export const geminiModelId = () => process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
