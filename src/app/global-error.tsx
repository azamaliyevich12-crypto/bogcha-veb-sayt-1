"use client";

import "./globals.css";

/** Root layout'ning o'zi xato bersa ko'rsatiladi (til ma'lum emas — uchala tilda). */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="uz">
      <body className="grid min-h-dvh place-items-center bg-cream px-5 text-center font-sans text-ink">
        <title>SmartKids</title>
        <main className="max-w-md">
          <p className="text-7xl font-black text-teal-700">500</p>
          <h1 className="mt-4 text-2xl font-black">
            Nimadir xato ketdi · Что-то пошло не так · Something went wrong
          </h1>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-8 h-12 cursor-pointer rounded-[10px] bg-sun px-6 font-bold text-ink"
          >
            Qayta uriniş · Повторить · Try again
          </button>
        </main>
      </body>
    </html>
  );
}
