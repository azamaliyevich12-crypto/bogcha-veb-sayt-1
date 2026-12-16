import { describe, expect, it } from "vitest";
import { hasNewUzbekLetters, newUzbekLatinStream, toLegacyUzbekLatin, toNewUzbekLatin } from "@/lib/uz-alphabet";

describe("toNewUzbekLatin", () => {
  it("sh → ş, ch → ç, o‘ → ó, g‘ → ǵ", () => {
    expect(toNewUzbekLatin("bosh sahifa, ochiq, o‘yin, bog‘cha, mashg‘ulot")).toBe("boş sahifa, oçiq, óyin, boǵça, maşǵulot");
  });

  it("bosh harflarni ham o'tkazadi", () => {
    expect(toNewUzbekLatin("Shanba, Chilonzor, O‘rta guruh, G‘alaba, SHAXMAT")).toBe("Şanba, Çilonzor, Órta guruh, Ǵalaba, ŞAXMAT");
  });

  it("tutuq belgisining barcha ko'rinishlarini taniydi", () => {
    expect(toNewUzbekLatin("o‘ o’ oʻ o' o`")).toBe("ó ó ó ó ó");
  });

  it("ma’lumot kabi so'zlardagi tutuq belgisiga tegmaydi", () => {
    expect(toNewUzbekLatin("ma’lumot, e’lon, Is'hoq")).toBe("ma’lumot, e’lon, Is'hoq");
  });

  it("havola, email, @username va {placeholder}larni o'zgartirmaydi", () => {
    expect(toNewUzbekLatin("https://t.me/shirinchoy va info@chaqaloq.uz, @shoh_bek")).toBe(
      "https://t.me/shirinchoy va info@chaqaloq.uz, @shoh_bek",
    );
    expect(toNewUzbekLatin("{childName} yosh")).toBe("{childName} yoş");
  });

  it("ICU plural ichidagi matnni o'tkazadi, kalit so'zlarni emas", () => {
    expect(toNewUzbekLatin("{count, plural, =0 {Bo‘sh o‘rin yo‘q} other {# ta bo‘sh o‘rin}}")).toBe(
      "{count, plural, =0 {Bóş órin yóq} other {# ta bóş órin}}",
    );
  });

  it("qayta ishlatilsa natija o'zgarmaydi", () => {
    const once = toNewUzbekLatin("Bog‘chamizga xush kelibsiz!");
    expect(toNewUzbekLatin(once)).toBe(once);
  });

  it("g + qo'shiladigan urg'u belgisini bitta ǵ harfiga birlashtiradi", () => {
    expect(toNewUzbekLatin("boǵça")).toBe("boǵça");
  });
});

describe("toLegacyUzbekLatin / hasNewUzbekLetters", () => {
  it("qidiruv uchun eski yozuvga qaytaradi", () => {
    expect(toLegacyUzbekLatin("Bóş órinlar qança?")).toBe("Bo'sh o'rinlar qancha?");
  });

  it("yangi alifbo harflarini aniqlaydi", () => {
    expect(hasNewUzbekLetters("Boǵça")).toBe(true);
    expect(hasNewUzbekLetters("Bog‘cha")).toBe(false);
  });
});

describe("newUzbekLatinStream", () => {
  it("bo'laklarga bo'lingan so'zlarni ham to'g'ri o'tkazadi", async () => {
    const parts = ["Bo", "g‘", "cha", "mizda bo‘s", "h o‘", "rin bor. ", "Ras", "hod"];
    const stream = new ReadableStream<string>({
      start(c) {
        parts.forEach((p) => c.enqueue(p));
        c.close();
      },
    }).pipeThrough(newUzbekLatinStream());
    const out = await new Response(stream.pipeThrough(new TextEncoderStream())).text();
    expect(out).toBe("Boǵçamizda bóş órin bor. Raşod");
  });
});
