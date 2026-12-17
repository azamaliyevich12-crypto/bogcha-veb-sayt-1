import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { ADMIN_TIME_ZONE, getAdminLocale, getAdminMessages } from "@/lib/admin/i18n";
import { THEME_COLOR } from "@/lib/site";
import { inter, nunito } from "../fonts";
import "../globals.css";

// Har bir so'rovda sessiya, rol va til tekshiriladi
export const instant = false;

export const metadata: Metadata = {
  title: { default: "SmartKids Director", template: "%s · SmartKids Director" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

/** Boshliq paneli: admin panel bilan bir xil til cookie'si va tarjimalar fayli (director.* bo'limi) */
export default async function DirectorRootLayout({ children }: LayoutProps<"/director">) {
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
