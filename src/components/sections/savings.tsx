"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { GroupView } from "@/lib/data";
import { formatFee } from "@/lib/locale";
import { OFFERS, offerSaving } from "@/lib/offers";
import { Button } from "../ui/button";
import { useUi } from "../ui-provider";

type Discount = { value: string; text: string; period: string };

/** Chegirma kalkulyatori: guruh va chegirmani tanlaydi, foydani so'mda ko'radi */
export function Savings({ groups }: { groups: GroupView[] }) {
  const t = useTranslations("pricing");
  const locale = useLocale() as Locale;
  const { openEnrollment } = useUi();
  const discounts = t.raw("discounts") as Discount[];
  const [groupId, setGroupId] = useState(groups[0]?.id);
  const [offerIndex, setOfferIndex] = useState(0);

  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  if (!group) return null;
  const discount = discounts[offerIndex];
  const focus = "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white";

  return (
    <div id="savings" className="grid scroll-mt-24 overflow-hidden rounded-3xl bg-teal-700 text-white lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="p-6 sm:p-10">
        <h3 className="text-3xl font-black">{t("savingsTitle")}</h3>

        <fieldset className="mt-7">
          <legend className="font-semibold text-white/85">{t("savingsGroup")}</legend>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {groups.map((g) => (
              <label
                key={g.id}
                className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl px-3 py-2 text-center text-[15px] leading-tight font-semibold ring-1 ring-white/30 transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-ink ${focus}`}
              >
                <input
                  type="radio"
                  name="savings-group"
                  className="sr-only"
                  checked={g.id === group.id}
                  onChange={() => setGroupId(g.id)}
                />
                {g.name}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-7">
          <legend className="font-semibold text-white/85">{t("discountsTitle")}</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {discounts.map((d, i) => (
              <label
                key={d.text}
                className={`cursor-pointer rounded-xl px-4 py-4 ring-1 ring-white/30 transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-ink ${focus}`}
              >
                <input
                  type="radio"
                  name="savings-offer"
                  className="sr-only"
                  checked={i === offerIndex}
                  onChange={() => setOfferIndex(i)}
                />
                <span className="block font-display text-2xl font-black">{d.value}</span>
                <span className="mt-1 block text-[15px] leading-snug">{d.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col justify-center bg-sun p-6 text-ink sm:p-10">
        <div aria-live="polite">
          <p className="text-lg font-semibold">{t("savingsResult")}</p>
          <p className="mt-1 font-display text-4xl font-black whitespace-nowrap tabular-nums sm:text-5xl lg:text-[40px] xl:text-5xl">
            {formatFee(offerSaving(OFFERS[offerIndex], group.monthlyFee), locale)}
          </p>
          <p className="mt-2 text-lg">{discount.period}</p>
        </div>
        <Button
          size="lg"
          variant="teal"
          className="mt-7"
          onClick={() =>
            openEnrollment({
              type: "ENROLLMENT",
              groupId: group.id,
              notes: t("savingsNote", { offer: `${discount.value} (${discount.text})` }),
            })
          }
        >
          {t("savingsApply")}
        </Button>
      </div>
    </div>
  );
}
