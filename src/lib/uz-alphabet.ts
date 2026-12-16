/**
 * Yangi o'zbek lotin alifbosi (PRD 1.2-bo'lim):
 *   sh → ş, ch → ç, o‘ → ó, g‘ → ǵ  (bosh harflar ham: Ş, Ç, Ó, Ǵ)
 *
 * Havolalar, email, @username va {placeholder}lar o'zgartirilmaydi.
 */

/** O‘/G‘ dagi belgi turli klaviaturalarda har xil yoziladi */
const TICK = "[‘’ʻʼ'`´]";

const PROTECTED = /(https?:\/\/\S+|www\.\S+|t\.me\/\S+|\S+@\S+\.\S+|@[A-Za-z0-9_]+|\{[A-Za-z_][A-Za-z0-9_]*(?=[,}]))/g;

function convertPlain(text: string): string {
  return text
    .replace(new RegExp(`o${TICK}`, "g"), "ó")
    .replace(new RegExp(`O${TICK}`, "g"), "Ó")
    .replace(new RegExp(`g${TICK}`, "g"), "ǵ")
    .replace(new RegExp(`G${TICK}`, "g"), "Ǵ")
    .replace(/SH/g, "Ş")
    .replace(/Sh/g, "Ş")
    .replace(/sh/g, "ş")
    .replace(/CH/g, "Ç")
    .replace(/Ch/g, "Ç")
    .replace(/ch/g, "ç");
}

/** O'zbekcha matnni yangi lotin alifbosiga o'tkazadi (qayta ishlatilsa ham xavfsiz). */
export function toNewUzbekLatin(text: string): string {
  const normalized = text.normalize("NFC");
  let out = "";
  let last = 0;
  for (const m of normalized.matchAll(PROTECTED)) {
    out += convertPlain(normalized.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + convertPlain(normalized.slice(last));
}

/**
 * Qidiruv va solishtirish uchun: yangi va eski yozuvni bitta ko'rinishga keltiradi
 * ("bóş órin" va "bo'sh o'rin" → "bo'sh o'rin").
 */
export function toLegacyUzbekLatin(text: string): string {
  return text
    .normalize("NFC")
    .replace(/ş/g, "sh")
    .replace(/Ş/g, "Sh")
    .replace(/ç/g, "ch")
    .replace(/Ç/g, "Ch")
    .replace(/ó/g, "o'")
    .replace(/Ó/g, "O'")
    .replace(/ǵ/g, "g'")
    .replace(/Ǵ/g, "G'");
}

/** Yangi alifbo harflari bormi — matn o'zbekcha ekanining aniq belgisi */
export const hasNewUzbekLetters = (text: string) => /[şŞçÇǵǴ]|[óÓ](?=\S)/.test(text.normalize("NFC"));

/**
 * AI javobini oqim (stream) ko'rinishida yangi alifboga o'tkazadi.
 * "s" + "h" turli bo'laklarga tushib qolishi mumkin, shuning uchun oxirgi
 * tugallanmagan so'zni keyingi bo'lak kelguncha ushlab turamiz.
 */
export function newUzbekLatinStream(): TransformStream<string, string> {
  let pending = "";
  return new TransformStream({
    transform(chunk, controller) {
      pending += chunk;
      const cut = Math.max(pending.lastIndexOf(" "), pending.lastIndexOf("\n"));
      if (cut === -1) return;
      controller.enqueue(toNewUzbekLatin(pending.slice(0, cut + 1)));
      pending = pending.slice(cut + 1);
    },
    flush(controller) {
      if (pending) controller.enqueue(toNewUzbekLatin(pending));
    },
  });
}
