import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { ADMIN_TIME_ZONE, getAdminLocale, getAdminMessages } from "@/lib/admin/i18n";
import { THEME_COLOR } from "@/lib/site";
import { inter, nunito } from "../fonts";
import "../globals.css";

// Har bir so'rovda sessiya cookie'si va til tekshiriladi — statik qobiq kerak emas
export const instant = false;

export const metadata: Metadata = {
  title: { default: "SmartKids Admin", template: "%s · SmartKids Admin" },
  // Admin panel qidiruv tizimlarida ko'rinmasligi kerak
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

/** Admin panelning alohida root layout'i: sayt tili (URL) va admin tili (cookie) bir-biriga bog'liq emas */
export default async function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  const locale = await getAdminLocale();
  const messages = await getAdminMessages(locale);
  return (
    <html lang={locale} className={`${nunito.variable} ${inter.variable}`}>
      <body className="bg-slate-50">
        <NextIntlClientProvider locale={locale} messages={messages} timeZone={ADMIN_TIME_ZONE}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
