import { describe, expect, it } from "vitest";
import en from "@/messages/admin/en.json";
import ru from "@/messages/admin/ru.json";
import uz from "@/messages/admin/uz.json";

type Json = string | { [key: string]: Json };

function flatten(value: Json, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof value === "string") out.set(prefix, value);
  else for (const [k, v] of Object.entries(value)) for (const [kk, vv] of flatten(v, prefix ? `${prefix}.${k}` : k)) out.set(kk, vv);
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{\s*([a-zA-Z]+)\s*[,}]/g)].map((m) => m[1]).sort();
const base = flatten(uz as Json);

describe("admin panel tarjimalari", () => {
  for (const [name, messages] of Object.entries({ ru, en })) {
    const current = flatten(messages as Json);
    it(`${name}.json da uz.json bilan bir xil kalitlar va o'zgaruvchilar`, () => {
      expect([...current.keys()].sort()).toEqual([...base.keys()].sort());
      for (const [key, value] of base) expect(placeholders(current.get(key)!), key).toEqual(placeholders(value));
    });
  }

  it("kalitlarda nuqta yo'q (next-intl ichma-ich kalit sifatida o'qiydi)", () => {
    const keys = (o: Json): string[] => (typeof o === "string" ? [] : Object.entries(o).flatMap(([k, v]) => [k, ...keys(v)]));
    for (const messages of [uz, ru, en]) for (const k of keys(messages as Json)) expect(k, k).not.toContain(".");
  });

  it("o'zbekcha matn yangi lotin alifbosida (PRD 1.2)", () => {
    for (const [key, value] of base) {
      // Alifbo izohida eski harflar misol sifatida keltirilgan
      if (key === "common.uzAutoNote") continue;
      const text = value.replace(/\{[^}]*\}/g, " ");
      expect(text, key).not.toMatch(/sh|ch|[oOgG][‘’ʻʼ'`]/);
    }
  });

  it("PRD'dagi asosiy matnlar", () => {
    expect(uz.login.invalid).toBe("Kiriş kodi notóǵri yoki faol emas");
    expect(uz.common.logout).toBe("Çiqiş");
  });
});
