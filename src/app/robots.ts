import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Admin panel qidiruv tizimlariga ko'rinmasligi kerak (sahifalarda noindex ham bor)
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/director"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
