"use client";

import { useEffect } from "react";
import { Home, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("error");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="500"
      title={t("title")}
      text={t("text")}
      actions={
        <>
          <Button size="lg" onClick={() => retry()}>
            <RotateCcw className="size-5" />
            {t("retry")}
          </Button>
          <Link
            href="/"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-white px-7 font-display font-extrabold text-ink ring-1 ring-ink/10 shadow-soft"
          >
            <Home className="size-5" />
            {t("home")}
          </Link>
        </>
      }
    />
  );
}
