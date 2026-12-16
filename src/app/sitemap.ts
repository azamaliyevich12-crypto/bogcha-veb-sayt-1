import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = {
    ...Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(`/${l}`)])),
    "x-default": absoluteUrl(`/${routing.defaultLocale}`),
  };
  return routing.locales.map((locale) => ({
    url: absoluteUrl(`/${locale}`),
    changeFrequency: "weekly",
    priority: locale === routing.defaultLocale ? 1 : 0.9,
    alternates: { languages },
  }));
}
