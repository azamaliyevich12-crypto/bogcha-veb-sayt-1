import { useTranslations } from "next-intl";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import type { SiteData } from "@/lib/data";
import { Logo } from "../ui/logo";
import { InstagramIcon, TelegramIcon } from "../ui/social-icons";
import { NAV_ITEMS } from "../nav-items";
import { CurrentYear } from "../ui/current-year";

export function Footer({ settings }: { settings: SiteData["settings"] }) {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");
  const { latitude: lat, longitude: lon } = settings;
  const bbox = [lon - 0.008, lat - 0.004, lon + 0.008, lat + 0.004].join(",");
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
  const mapLink = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`;
  const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

  return (
    <footer id="contact" className="bg-ink text-white">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1fr_1.2fr] lg:py-20">
        <div>
          <div className="inline-flex rounded-2xl bg-white px-4 py-2">
            <Logo name={settings.name} />
          </div>
          <p className="mt-5 max-w-sm text-white/70">{t("tagline")}</p>

          <h2 className="mt-10 font-display text-sm font-black tracking-wider text-white/50 uppercase">{t("contacts")}</h2>
          <ul className="mt-4 space-y-4">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-sun" />
              <span>
                <span className="block text-sm text-white/50">{t("address")}</span>
                {settings.address}
                {settings.landmark && <span className="block text-sm text-white/60">{settings.landmark}</span>}
              </span>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-sun" />
              <span>
                <span className="block text-sm text-white/50">{t("hours")}</span>
                {settings.workingHours}
              </span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-sun" />
              <span>
                <span className="block text-sm text-white/50">{t("phone")}</span>
                <a href={tel(settings.phonePrimary)} className="font-semibold hover:text-sun">
                  {settings.phonePrimary}
                </a>
                {settings.phoneSecondary && (
                  <>
                    {", "}
                    <a href={tel(settings.phoneSecondary)} className="font-semibold hover:text-sun">
                      {settings.phoneSecondary}
                    </a>
                  </>
                )}
              </span>
            </li>
            {settings.email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-5 shrink-0 text-sun" />
                <span>
                  <span className="block text-sm text-white/50">{t("email")}</span>
                  <a href={`mailto:${settings.email}`} className="font-semibold hover:text-sun">
                    {settings.email}
                  </a>
                </span>
              </li>
            )}
          </ul>

          <div className="mt-8 flex gap-3" aria-label={t("follow")}>
            {settings.telegramUrl && (
              <a
                href={settings.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="grid size-12 place-items-center rounded-2xl bg-white/10 transition-colors hover:bg-sky"
              >
                <TelegramIcon className="size-5" />
              </a>
            )}
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="grid size-12 place-items-center rounded-2xl bg-white/10 transition-colors hover:bg-berry"
              >
                <InstagramIcon className="size-5" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="relative min-h-[320px] flex-1 overflow-hidden rounded-[var(--radius-card)] bg-white/5">
            <iframe
              title={t("mapTitle")}
              src={mapSrc}
              loading="lazy"
              className="absolute inset-0 h-full w-full border-0"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            href={mapLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start font-semibold text-sun hover:underline"
          >
            {t("openMap")}
            <ExternalLink className="size-4" />
          </a>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-sm text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            © <CurrentYear /> {settings.name}. {t("rights")}
          </p>
          <nav aria-label={t("nav")}>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="hover:text-white">
                    {tn(item.key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
