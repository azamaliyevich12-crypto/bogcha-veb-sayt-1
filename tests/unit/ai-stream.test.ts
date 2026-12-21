import { describe, expect, it, vi } from "vitest";
import { safeTextStream } from "@/lib/ai-stream";

type Part = { type: string; text?: string; error?: unknown };
async function* parts(list: Part[], throwAtEnd = false) {
  for (const p of list) yield p;
  if (throwAtEnd) throw new Error("socket closed");
}
const read = async (stream: ReadableStream<string>) => {
  const reader = stream.getReader();
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out;
    out += value;
  }
};

describe("safeTextStream (Gemini PRD 6)", () => {
  it("oddiy javobni o'zgartirmaydi", async () => {
    const onFallback = vi.fn();
    const text = await read(
      safeTextStream(parts([{ type: "text-start" }, { type: "text-delta", text: "Salom" }, { type: "text-delta", text: "!" }]), "BAND", onFallback),
    );
    expect(text).toBe("Salom!");
    expect(onFallback).not.toHaveBeenCalled();
  });

  it("xato bo'lsa — tushunarli xabar", async () => {
    const onFallback = vi.fn();
    expect(await read(safeTextStream(parts([{ type: "error", error: "429" }]), "BAND", onFallback))).toBe("BAND");
    expect(onFallback).toHaveBeenCalledWith("BAND", "");
  });

  it("bo'sh javob yoki uzilgan oqim — ham xabar", async () => {
    expect(await read(safeTextStream(parts([{ type: "finish" }]), "BAND"))).toBe("BAND");
    expect(await read(safeTextStream(parts([{ type: "text-delta", text: "Narx" }], true), "BAND"))).toBe("Narx\n\nBAND");
  });
});

describe("safeTextStream: xabar funksiya bo'lsa", () => {
  it("xato paytida chaqiriladi (oxirgi holatni hisobga oladi)", async () => {
    let ticket: string | null = null;
    const stream = safeTextStream(
      (async function* () {
        ticket = "SK-1";
        yield { type: "error" };
      })(),
      () => (ticket ? `#${ticket}` : "BAND"),
    );
    expect(await read(stream)).toBe("#SK-1");
  });
});
