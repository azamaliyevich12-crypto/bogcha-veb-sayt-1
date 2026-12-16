import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";

export const alt = "SmartKids";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = join(process.cwd(), "node_modules/@fontsource/nunito/files");
// Satori bir xil nomli shriftlardan faqat birini oladi — har bir alifbo uchun alohida nom beramiz
const SUBSETS = { latin: "Nunito", "latin-ext": "NunitoExt", cyrillic: "NunitoCyr" } as const;
const FONT_FAMILY = Object.values(SUBSETS).join(", ");

const loadFonts = () =>
  Promise.all(
    (Object.keys(SUBSETS) as (keyof typeof SUBSETS)[]).flatMap((subset) =>
      ([800, 900] as const).map(async (weight) => ({
        name: SUBSETS[subset],
        data: await readFile(join(fontDir, `nunito-${subset}-${weight}-normal.woff`)),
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

  const badges = [t("trustCctv"), t("trustFood"), t("trustEnglish")];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #FFF4E3 0%, #FFFDF9 55%, #D5F5F2 100%)",
          fontFamily: FONT_FAMILY,
          padding: 64,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 720, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 64, height: 64, borderRadius: 64, background: "#FF9F1C", display: "flex" }} />
            <div style={{ display: "flex", fontSize: 44, fontWeight: 900, color: "#1E293B" }}>
              Smart<span style={{ color: "#13877D" }}>Kids</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 40,
              fontSize: 54,
              lineHeight: 1.12,
              fontWeight: 900,
              color: "#1E293B",
            }}
          >
            <div style={{ display: "flex" }}>{t("titleStart")}</div>
            <div style={{ display: "flex", color: "#F08800" }}>{t("titleHighlight")}</div>
            <div style={{ display: "flex" }}>{t("titleEnd")}</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: "auto", width: 700 }}>
            {badges.map((b) => (
              <div
                key={b}
                style={{
                  display: "flex",
                  background: "white",
                  borderRadius: 999,
                  padding: "10px 22px",
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#1E293B",
                  boxShadow: "0 8px 24px rgba(30,41,59,0.12)",
                }}
              >
                {b}
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: 56,
            top: 150,
            width: 340,
            height: 340,
            borderRadius: 340,
            background: "#FF9F1C",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 224,
              height: 224,
              borderRadius: 224,
              background: "#FFC15E",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 26,
            }}
          >
            <div style={{ display: "flex", gap: 70 }}>
              <div style={{ width: 28, height: 28, borderRadius: 28, background: "#1E293B" }} />
              <div style={{ width: 28, height: 28, borderRadius: 28, background: "#1E293B" }} />
            </div>
            <div
              style={{
                width: 110,
                height: 55,
                borderBottomLeftRadius: 110,
                borderBottomRightRadius: 110,
                border: "12px solid #1E293B",
                borderTop: "none",
                display: "flex",
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
