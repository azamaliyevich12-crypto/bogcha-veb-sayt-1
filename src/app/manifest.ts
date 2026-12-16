import type { MetadataRoute } from "next";
import { THEME_COLOR } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SmartKids — bolalar boǵçasi",
    short_name: "SmartKids",
    description: "1.5–7 yoşli bolalar uçun zamonaviy boǵça",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFDF9",
    theme_color: THEME_COLOR,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
