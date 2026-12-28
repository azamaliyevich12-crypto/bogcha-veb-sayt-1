"use client";

import { Bot, Building2, KeyRound, LayoutDashboard, PhoneCall, Sparkles, SquarePen, Trophy, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { WelcomeGuide } from "@/components/welcome-guide";

const STEPS = {
  admin: [
    { key: "admin.leads", icon: PhoneCall },
    { key: "admin.result", icon: SquarePen },
    { key: "admin.info", icon: Building2 },
    { key: "admin.ai", icon: Bot },
  ],
  director: [
    { key: "director.dashboard", icon: LayoutDashboard },
    { key: "director.staff", icon: Trophy },
    { key: "director.ai", icon: Sparkles },
    { key: "director.finance", icon: Wallet },
    { key: "director.codes", icon: KeyRound },
  ],
} as const;

/** Xodim va boshliq uchun: paneldan qanday foydalanish. Har bir kirish kodi egasiga bir marta chiqadi */
export function PanelGuide({ area, adminId }: { area: keyof typeof STEPS; adminId: string }) {
  const t = useTranslations("guide");
  return (
    <WelcomeGuide
      id={`${area}:${adminId}`}
      steps={STEPS[area].map(({ key, icon }) => ({ icon, title: t(`${key}.title`), text: t(`${key}.text`) }))}
    />
  );
}
