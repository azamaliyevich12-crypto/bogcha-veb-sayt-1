import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";

export const alt = "SmartKids";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = join(process.cwd(), "node_modules/@fontsource/onest/files");
// Satori bir xil nomli shriftlardan faqat birini oladi — har bir alifbo uchun alohida nom beramiz
const SUBSETS = { latin: "Onest", "latin-ext": "OnestExt", cyrillic: "OnestCyr" } as const;
const FONT_FAMILY = Object.values(SUBSETS).join(", ");

const loadFonts = () =>
  Promise.all(
    (Object.keys(SUBSETS) as (keyof typeof SUBSETS)[]).flatMap((subset) =>
      ([500, 700] as const).map(async (weight) => ({
        name: SUBSETS[subset],
        data: await readFile(join(fontDir, `onest-${subset}-${weight}-normal.woff`)),
        weight,
        style: "normal" as const,
      })),
    ),
  );

/** Har bir til uchun ijtimoiy tarmoqlarda ko'rinadigan rasm (1200×630). */
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requested } = await params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "hero" });

  const facts = [t("trustCctv"), t("trustFood"), t("trustEnglish")];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#0F5C5A",
          color: "white",
          fontFamily: FONT_FAMILY,
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg viewBox="0 0 48 48" width="64" height="64">
            <rect width="48" height="48" rx="11" fill="#10292D" />
            <path d="M14 31a10 10 0 0 1 20 0Z" fill="#F2A93B" />
            <path
              d="M24 11v5M11.5 17.5l3.6 3.4M36.5 17.5l-3.6 3.4M9 36.5h30"
              stroke="#F2A93B"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>
            Smart<span style={{ color: "#F2A93B" }}>Kids</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56, fontSize: 70, lineHeight: 1.12, fontWeight: 700 }}>
          <div style={{ display: "flex" }}>{t("titleStart")}</div>
          <div style={{ display: "flex", color: "#F2A93B" }}>{t("titleEnd")}</div>
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 32, fontWeight: 500 }}>{t("badge")}</div>
        <div
          style={{
            display: "flex",
            gap: 44,
            marginTop: "auto",
            paddingTop: 28,
            borderTop: "2px solid rgba(255,255,255,0.25)",
            fontSize: 27,
            fontWeight: 500,
          }}
        >
          {facts.map((fact) => (
            <div key={fact} style={{ display: "flex" }}>
              {fact}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
