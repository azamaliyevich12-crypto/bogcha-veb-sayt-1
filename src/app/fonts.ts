import { Inter, Nunito } from "next/font/google";

/** Admin va boshliq panellari uchun umumiy shriftlar */
export const nunito = Nunito({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-nunito", display: "swap" });
export const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-inter", display: "swap" });
