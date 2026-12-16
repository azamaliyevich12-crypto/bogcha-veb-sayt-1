import type { Locale } from "@/i18n/routing";
import type { SiteData } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";

/** schema.org ma'lumotlari: qidiruv tizimlari bog'chani "ChildCare" va FAQ sifatida taniydi. */
export function StructuredData({ data, locale }: { data: SiteData; locale: Locale }) {
  const { settings, groups, faq } = data;
  const fees = groups.map((g) => g.monthlyFee);
  const url = absoluteUrl(`/${locale}`);

  const childCare = {
    "@context": "https://schema.org",
    "@type": "ChildCare",
    "@id": `${absoluteUrl("/")}#kindergarten`,
    name: settings.name,
    url,
    image: absoluteUrl(`/${locale}/opengraph-image`),
    logo: absoluteUrl("/icon.svg"),
    telephone: settings.phonePrimary,
    ...(settings.email && { email: settings.email }),
    inLanguage: locale,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressLocality: { uz: "Toşkent", ru: "Ташкент", en: "Tashkent" }[locale],
      addressCountry: "UZ",
    },
    geo: { "@type": "GeoCoordinates", latitude: settings.latitude, longitude: settings.longitude },
    ...(fees.length > 0 && {
      priceRange: `${Math.min(...fees).toLocaleString("en-US")} – ${Math.max(...fees).toLocaleString("en-US")} UZS`,
    }),
    sameAs: [settings.telegramUrl, settings.instagramUrl].filter(Boolean),
  };

  const faqPage = faq.length > 0 && {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <>
      {[childCare, faqPage].filter(Boolean).map((json, i) => (
        <script
          key={i}
          type="application/ld+json"
          // "<" belgisini qochiramiz — XSS'dan himoya (Next.js tavsiyasi)
          dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
