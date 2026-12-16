import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { getAdmin } from "@/lib/admin/session";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("login.title") };
}

export default async function AdminLoginPage() {
  // Sessiya 365 kun saqlanadi: kirgan admin login sahifasini ko'rmaydi
  if (await getAdmin()) redirect("/admin");
  return <LoginForm />;
}
