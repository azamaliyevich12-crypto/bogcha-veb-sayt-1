/**
 * Gemini javob oqimi uchun himoya (Gemini PRD 6): API xatosi yoki 429 bo'lsa ham
 * foydalanuvchiga texnik kod emas, tushunarli xabar yuboriladi.
 */
type StreamPart = { type: string; text?: string };

export const isAiStreamFailure = (part: StreamPart) => part.type === "error" || part.type === "abort";

/**
 * `streamText(...).fullStream` dan faqat matnni oladi.
 * Xato bo'lsa yoki model umuman matn qaytarmasa — `fallbackText` qo'shiladi
 * va `onFallback` chaqiriladi (masalan, suhbat tarixiga saqlash uchun).
 */
export function safeTextStream(
  parts: AsyncIterable<StreamPart>,
  fallbackText: string,
  onFallback?: (text: string, partial: string) => unknown,
): ReadableStream<string> {
  const iterator = parts[Symbol.asyncIterator]();
  let sent = "";
  let failed = false;
  return new ReadableStream<string>({
    async pull(controller) {
      // Bitta matn bo'lagi chiqquncha oqimni o'qiymiz (bo'laklar ota-onaga darhol boradi)
      for (;;) {
        let step: IteratorResult<StreamPart>;
        try {
          step = await iterator.next();
        } catch (err) {
          console.error("AI javob oqimi uzildi:", err);
          step = { done: true, value: undefined };
          failed = true;
        }
        if (step.done) {
          if (failed || !sent.trim()) {
            controller.enqueue(sent.trim() ? `\n\n${fallbackText}` : fallbackText);
            await onFallback?.(fallbackText, sent);
          }
          controller.close();
          return;
        }
        const part = step.value;
        if (part.type === "text-delta" && part.text) {
          sent += part.text;
          controller.enqueue(part.text);
          return;
        }
        if (isAiStreamFailure(part)) failed = true;
      }
    },
    async cancel(reason) {
      await iterator.return?.(reason);
    },
  });
}
