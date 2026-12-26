import { describe, expect, it } from "vitest";
import uz from "@/messages/uz.json";
import ru from "@/messages/ru.json";
import en from "@/messages/en.json";

type Json = string | Json[] | { [key: string]: Json };

/** Barcha kalitlar: "hero.title", "chat.quick[]" ... */
function shape(value: Json, prefix = ""): Map<string, Json> {
  const out = new Map<string, Json>();
  if (Array.isArray(value)) {
    out.set(`${prefix}[]`, value.length as unknown as Json);
  } else if (typeof value === "object") {
    for (const [k, v] of Object.entries(value)) for (const [kk, vv] of shape(v, prefix ? `${prefix}.${k}` : k)) out.set(kk, vv);
  } else {
    out.set(prefix, value);
  }
  return out;
}

/** {count}, {range} kabi o'zgaruvchilar (ICU plural ichidagi # emas) */
const placeholders = (text: string) =>
  [...text.matchAll(/\{\s*([a-zA-Z]+)\s*[,}]/g)].map((m) => m[1]).sort();

const locales = { uz, ru, en } as Record<string, Json>;
const base = shape(locales.uz);

describe("tarjima fayllari", () => {
  for (const [name, messages] of Object.entries(locales)) {
    const current = shape(messages);

    it(`${name}.json da uz.json bilan bir xil kalitlar bor`, () => {
      expect([...current.keys()].sort()).toEqual([...base.keys()].sort());
    });

    it(`${name}.json dagi ro'yxatlar uzunligi va o'zgaruvchilar mos`, () => {
      for (const [key, value] of base) {
        const other = current.get(key);
        if (key.endsWith("[]")) expect(other, key).toBe(value);
        else expect(placeholders(String(other)), key).toEqual(placeholders(String(value)));
      }
    });

    it(`${name}.json da bo'sh matn yo'q`, () => {
      for (const [key, value] of current) if (!key.endsWith("[]")) expect(String(value).trim(), key).not.toBe("");
    });
  }

  it("chat tezkor savollari: ro'yxatga yozdirish va 4 ta savol", () => {
    expect(uz.chat.quick).toHaveLength(5);
  });
});
