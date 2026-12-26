import type { ChildGender } from "./validation";

const BOY = /^(o?gil|ugil|ogl(i|im|imiz|ini|imni)?|erkak|boy|son|male|malchik|мальчик\p{L}*|сын\p{L}*|мужской|ўғил|угил|ўғл\p{L}*|эркак)$/u;
const GIRL = /^(qiz(i|im|cha|cham|aloq|imiz|ini|imni)?|ayol|girl|daughter|female|devochka|девоч\p{L}*|доч\p{L}*|женский|қиз\p{L}*)$/u;

/**
 * Matnda bola jinsini bildiruvchi so'zlar (3 tilda, eski va yangi yozuvda).
 * Jins hech qachon ismga qarab taxmin qilinmaydi — ota-ona aniq yozgan bo'lishi kerak.
 */
export function mentionedGenders(text: string): Set<ChildGender> {
  const words = text
    .toLowerCase()
    .replace(/['‘’ʻʼ`´]/g, "")
    .replace(/ó/g, "o")
    .replace(/ǵ/g, "g")
    .replace(/ç/g, "ch")
    .split(/[^\p{L}]+/u);
  const found = new Set<ChildGender>();
  for (const w of words) {
    if (BOY.test(w)) found.add("BOY");
    if (GIRL.test(w)) found.add("GIRL");
  }
  return found;
}

/** Bitta aniq javob: "O'g'il", "qiz bola", "мальчик" ... Noaniq bo'lsa — null */
export function parseGender(text: string): ChildGender | null {
  const found = mentionedGenders(text);
  return found.size === 1 ? [...found][0] : null;
}
