import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getSiteData } from "@/lib/data";
import { UiProvider } from "@/components/ui-provider";
import { Navbar } from "@/components/navbar";
import { OfferBar } from "@/components/offer-bar";
import { MobileCta } from "@/components/mobile-cta";
import { Hero } from "@/components/sections/hero";
import { Features } from "@/components/sections/features";
import { TourBand } from "@/components/sections/tour-band";
import { Programs } from "@/components/sections/programs";
import { ScheduleMenu } from "@/components/sections/schedule-menu";
import { Pricing } from "@/components/sections/pricing";
import { Gallery } from "@/components/sections/gallery";
import { Testimonials } from "@/components/sections/testimonials";
import { Faq } from "@/components/sections/faq";
import { CtaBanner } from "@/components/sections/cta-banner";
import { Footer } from "@/components/sections/footer";
import { StructuredData } from "@/components/structured-data";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const data = await getSiteData(locale);

  return (
    <UiProvider groups={data.groups}>
      <StructuredData data={data} locale={locale} />
      <OfferBar groups={data.groups} />
      <Navbar name={data.settings.name} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero schedule={data.schedule} groups={data.groups} />
        <Features about={data.settings.about} description={data.settings.description} />
        <TourBand />
        <Programs groups={data.groups} />
        <ScheduleMenu schedule={data.schedule} menu={data.menu} />
        <Pricing groups={data.groups} />
        <Gallery items={data.gallery} />
        <Testimonials items={data.testimonials} />
        <Faq items={data.faq} />
        <CtaBanner phone={data.settings.phonePrimary} />
      </main>
      <Footer settings={data.settings} />
      <MobileCta phone={data.settings.phonePrimary} />
    </UiProvider>
  );
}
