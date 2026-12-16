import { Home } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { StatusPage } from "@/components/status-page";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <StatusPage
      code={t("code")}
      title={t("title")}
      text={t("text")}
      actions={
        <Link
          href="/"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-sun px-7 font-display font-extrabold text-ink shadow-soft transition-transform hover:-translate-y-0.5"
        >
          <Home className="size-5" />
          {t("home")}
        </Link>
      }
    />
  );
}
