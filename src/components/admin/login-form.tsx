"use client";

import { Crown, Eye, EyeOff, KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/ui/logo";
import { LocaleSwitch } from "./locale-switch";
import { Btn } from "./ui";

const CODE_REGEX = /^[a-zA-Z0-9]{6,}$/;

/** `area="director"` — boshliq paneli: faqat SUPER_ADMIN kodi qabul qilinadi (boshliq PRD 2) */
export function LoginForm({ area = "admin" }: { area?: "admin" | "director" }) {
  const t = useTranslations("login");
  const tDir = useTranslations("director.login");
  const director = area === "director";
  const tErr = useTranslations("errors");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<"invalid" | "format" | "generic" | "forbidden" | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);

  const secondsLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  // Bloklangan bo'lsa, qolgan soniyalarni sanab turamiz
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= lockedUntil) {
        setLockedUntil(0);
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (secondsLeft > 0) return;
    const value = code.trim();
    if (!CODE_REGEX.test(value)) {
      setError("format");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value, scope: area }),
      });
      if (res.ok) {
        router.replace(director ? "/director" : "/admin");
        router.refresh();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (res.status === 429) {
        const until = Date.now() + (Number(json.retryAfter) || 60) * 1000;
        setNow(Date.now());
        setLockedUntil(until);
      } else {
        setError(res.status === 401 ? "invalid" : res.status === 403 ? "forbidden" : "generic");
      }
    } catch {
      setError("generic");
    }
    setLoading(false);
  }

  const message =
    secondsLeft > 0
      ? t("locked", { seconds: secondsLeft })
      : error === "generic"
        ? tErr("generic")
        : error === "forbidden"
          ? tDir("forbidden")
          : error
            ? t(error)
            : null;
  const Icon = director ? Crown : KeyRound;

  return (
    <main className="relative grid min-h-dvh place-items-center bg-[radial-gradient(circle_at_20%_10%,#ffecd1_0,transparent_40%),radial-gradient(circle_at_90%_90%,#d5f5f2_0,transparent_45%)] px-4 py-10">
      <LocaleSwitch className="absolute top-4 right-4" />
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={onSubmit} noValidate className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className={director ? "grid size-12 place-items-center rounded-2xl bg-ink text-sun" : "grid size-12 place-items-center rounded-2xl bg-sun-100 text-sun-700"}>
              <Icon className="size-6" aria-hidden />
            </span>
            <div>
              <h1 className="font-display text-2xl font-black">{director ? tDir("title") : t("title")}</h1>
              <p className="text-sm text-muted">{director ? tDir("subtitle") : t("subtitle")}</p>
            </div>
          </div>

          <label htmlFor="access-code" className="mb-1.5 block text-sm font-semibold text-slate-700">
            {t("codeLabel")}
          </label>
          <div className="relative">
            <input
              id="access-code"
              name="code"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={message ? true : undefined}
              aria-describedby="access-code-message"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 pr-14 pl-4 font-mono text-lg tracking-wider text-ink outline-none transition focus:border-sky focus:bg-white focus:ring-3 focus:ring-sky/20 aria-invalid:border-berry"
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-ink"
              aria-label={visible ? t("hide") : t("show")}
              aria-pressed={visible}
            >
              {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          <p id="access-code-message" role="alert" className="mt-2 min-h-5 text-sm font-medium text-berry-700">
            {message}
          </p>

          <Btn type="submit" variant="primary" size="lg" className="mt-3 w-full text-base" loading={loading} disabled={secondsLeft > 0}>
            {loading ? t("submitting") : t("submit")}
          </Btn>
          <p className="mt-4 text-center text-xs text-muted">{t("remember")}</p>
        </form>
      </div>
    </main>
  );
}
