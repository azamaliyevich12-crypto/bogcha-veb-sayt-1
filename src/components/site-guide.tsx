"use client";

import { ClipboardList, Compass, MessageCircleQuestion, PhoneCall } from "lucide-react";
import { useTranslations } from "next-intl";
import { WelcomeGuide } from "./welcome-guide";

const STEPS = [
  { key: "explore", icon: Compass },
  { key: "ai", icon: MessageCircleQuestion },
  { key: "enroll", icon: ClipboardList },
  { key: "call", icon: PhoneCall },
] as const;

/** Ota-onalar uchun: saytdan qanday foydalanish */
export function SiteGuide() {
  const t = useTranslations("guide.site");
  return <WelcomeGuide id="site" steps={STEPS.map(({ key, icon }) => ({ icon, title: t(`${key}.title`), text: t(`${key}.text`) }))} />;
}
