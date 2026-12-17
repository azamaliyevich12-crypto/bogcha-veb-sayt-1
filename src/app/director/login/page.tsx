import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { getAdmin } from "@/lib/admin/session";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("director.login.title") };
}

export default async function DirectorLoginPage() {
  // Boshliq 365 kun tizimda qoladi: kirgan bo'lsa login sahifasini ko'rmaydi
  if ((await getAdmin())?.role === "SUPER_ADMIN") redirect("/director");
  return <LoginForm area="director" />;
}
