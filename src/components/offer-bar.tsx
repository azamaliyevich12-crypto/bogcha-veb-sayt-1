import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { GroupView } from "@/lib/data";
import { formatFee } from "@/lib/locale";
import { offerSaving } from "@/lib/offers";

/** Sayt tepasidagi taklif: eng foydali chegirma, so'mdagi foydasi bilan */
export function OfferBar({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("offer");
  const locale = useLocale() as Locale;
  if (groups.length === 0) return null;
  const amount = formatFee(Math.max(...groups.map((g) => offerSaving("prepay12", g.monthlyFee))), locale);
  return (
    <p className="bg-sun px-5 py-2.5 text-center text-[15px] leading-snug text-ink">
      <strong className="font-bold">{t("strong")}</strong> {t("text", { amount })}{" "}
      <a href="#savings" className="font-bold whitespace-nowrap underline underline-offset-4 hover:no-underline">
        {t("link")}
      </a>
    </p>
  );
}
