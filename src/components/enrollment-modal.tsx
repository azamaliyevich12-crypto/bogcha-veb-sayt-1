"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Controller, useForm, useWatch, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, CheckCircle2, GraduationCap, Loader2, Sparkles, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { GroupView } from "@/lib/data";
import { ageInMonths, suggestGroup } from "@/lib/age";
import { formatPhone } from "@/lib/phone";
import { leadFormSchema, type LeadFormValues } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

type Props = {
  open: boolean;
  initialType?: "ENROLLMENT" | "TOUR";
  initialGroupId?: string;
  groups: GroupView[];
  onClose: () => void;
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export function EnrollmentModal({ open, initialType = "ENROLLMENT", initialGroupId, groups, onClose }: Props) {
  const t = useTranslations("form");
  const tc = useTranslations("common");
  const locale = useLocale();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [ticket, setTicket] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [groupHint, setGroupHint] = useState<"suggested" | "none" | null>(null);
  const groupTouched = useRef(Boolean(initialGroupId));
  const [honeypot, setHoneypot] = useState("");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onTouched",
    defaultValues: {
      type: initialType,
      childFullName: "",
      phone: "+998 ",
      address: "",
      parentName: "",
      telegramUsername: "",
      childBirthDate: "",
      groupId: initialGroupId ?? "",
      notes: "",
    },
  });

  const type = useWatch({ control, name: "type" });
  // onClose har renderda yangi funksiya bo'lishi mumkin — effekt qayta ishlamasligi uchun ref'da saqlaymiz
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Esc bilan yopish, fokusni modal ichida ushlab turish, sahifa skrollini to'xtatish
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => panelRef.current?.querySelector<HTMLElement>('input[name="childFullName"]')?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([type=hidden]):not([tabindex="-1"]),select,textarea,a[href]',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const onBirthDateChange = (value: string) => {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return setGroupHint(null);
    const group = suggestGroup(groups, ageInMonths(date));
    if (!group) return setGroupHint("none");
    if (!groupTouched.current) {
      setValue("groupId", group.id, { shouldValidate: true });
      setGroupHint("suggested");
    }
  };

  const onSubmit = async (values: LeadFormValues) => {
    setServerError(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, locale, website: honeypot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(t(res.status === 429 ? "errors.rateLimit" : "errors.generic"));
        return;
      }
      setTicket(data.ticketNumber);
    } catch {
      setServerError(t("errors.generic"));
    }
  };

  const err = (e?: FieldError) => (e?.message ? t(`errors.${e.message}` as "errors.required") : undefined);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-[32px] bg-cream shadow-lift sm:rounded-[32px]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="absolute top-4 right-4 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-soft hover:rotate-90 hover:transition-transform"
            >
              <X className="size-5" />
            </button>

            {ticket ? (
              <Success ticket={ticket} onClose={onClose} titleId={titleId} />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 sm:p-9">
                <div className="flex items-center gap-3 pr-10">
                  <span className="grid size-12 place-items-center rounded-2xl bg-sun-100 text-sun-700">
                    <Sparkles className="size-6" />
                  </span>
                  <div>
                    <h2 id={titleId} className="text-2xl font-black">
                      {t("title")}
                    </h2>
                    <p className="text-sm text-muted">{t("subtitle")}</p>
                  </div>
                </div>

                <fieldset className="mt-6">
                  <legend className="sr-only">{t("typeLabel")}</legend>
                  <div className="grid grid-cols-2 gap-2 rounded-[20px] bg-white p-1.5 ring-1 ring-ink/5">
                    {(
                      [
                        ["ENROLLMENT", t("typeEnrollment"), GraduationCap],
                        ["TOUR", t("typeTour"), CalendarCheck],
                      ] as const
                    ).map(([value, label, Icon]) => (
                      <label
                        key={value}
                        className={cn(
                          "relative flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 py-3 text-center font-display text-sm font-extrabold transition-colors sm:text-[15px]",
                          type === value ? "text-ink" : "text-muted hover:text-ink",
                        )}
                      >
                        <input type="radio" value={value} {...register("type")} className="sr-only" />
                        {type === value && (
                          <motion.span layoutId="lead-type" className="absolute inset-0 rounded-2xl bg-sun" />
                        )}
                        <Icon className="relative size-4" />
                        <span className="relative">{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Field label={t("childFullName")} error={err(errors.childFullName)} className="sm:col-span-2">
                    {(p) => (
                      <input
                        {...p}
                        {...register("childFullName")}
                        autoComplete="off"
                        placeholder={t("childFullNamePlaceholder")}
                        className={inputClass(!!errors.childFullName)}
                      />
                    )}
                  </Field>

                  <fieldset className="sm:col-span-2" aria-describedby={errors.childGender ? `${titleId}-gender` : undefined}>
                    <legend className="mb-1.5 text-sm font-bold">{t("childGender")}</legend>
                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          ["BOY", t("genderBoy"), "👦"],
                          ["GIRL", t("genderGirl"), "👧"],
                        ] as const
                      ).map(([value, label, emoji]) => (
                        <label
                          key={value}
                          className={cn(
                            "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white text-[15px] font-bold ring-1 transition-shadow has-checked:bg-sun-100 has-checked:ring-2 has-checked:ring-sun has-focus-visible:ring-2 has-focus-visible:ring-sky",
                            errors.childGender ? "ring-berry" : "ring-ink/10",
                          )}
                        >
                          <input type="radio" value={value} {...register("childGender")} className="sr-only" />
                          <span aria-hidden>{emoji}</span>
                          {label}
                        </label>
                      ))}
                    </div>
                    {errors.childGender && (
                      <p id={`${titleId}-gender`} className="mt-1.5 text-sm font-medium text-berry-700">
                        {err(errors.childGender)}
                      </p>
                    )}
                  </fieldset>

                  <Field label={t("childBirthDate")} error={err(errors.childBirthDate)}>
                    {(p) => (
                      <input
                        {...p}
                        type="date"
                        max={todayIso()}
                        {...register("childBirthDate", { onChange: (e) => onBirthDateChange(e.target.value) })}
                        className={inputClass(!!errors.childBirthDate)}
                      />
                    )}
                  </Field>

                  <Field label={t("phone")} error={err(errors.phone)}>
                    {(p) => (
                      <Controller
                        control={control}
                        name="phone"
                        render={({ field }) => (
                          <input
                            {...p}
                            ref={field.ref}
                            name={field.name}
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={(e) => field.onChange(formatPhone(e.target.value))}
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="+998 90 123 45 67"
                            className={inputClass(!!errors.phone)}
                          />
                        )}
                      />
                    )}
                  </Field>

                  <Field label={t("address")} error={err(errors.address)} className="sm:col-span-2">
                    {(p) => (
                      <input
                        {...p}
                        {...register("address")}
                        autoComplete="street-address"
                        placeholder={t("addressPlaceholder")}
                        className={inputClass(!!errors.address)}
                      />
                    )}
                  </Field>

                  <Field label={t("parentName")} error={err(errors.parentName)}>
                    {(p) => (
                      <input
                        {...p}
                        {...register("parentName")}
                        autoComplete="name"
                        placeholder={t("parentNamePlaceholder")}
                        className={inputClass(!!errors.parentName)}
                      />
                    )}
                  </Field>

                  <Field label={t("telegram")} optional={tc("optional")} error={err(errors.telegramUsername)}>
                    {(p) => (
                      <input
                        {...p}
                        {...register("telegramUsername")}
                        autoComplete="off"
                        placeholder={t("telegramPlaceholder")}
                        className={inputClass(!!errors.telegramUsername)}
                      />
                    )}
                  </Field>

                  <Field
                    label={t("group")}
                    className="sm:col-span-2"
                    hint={groupHint === "suggested" ? t("groupSuggested") : groupHint === "none" ? t("groupNone") : undefined}
                    hintTone={groupHint === "none" ? "warn" : "ok"}
                  >
                    {(p) => (
                      <select
                        {...p}
                        {...register("groupId", {
                          onChange: () => {
                            groupTouched.current = true;
                            setGroupHint(null);
                          },
                        })}
                        className={cn(inputClass(false), "cursor-pointer")}
                      >
                        <option value="">{t("groupPlaceholder")}</option>
                        {groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({g.ageRange} {tc("years")}) — {g.feeLabel}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>

                  <Field label={t("notes")} optional={tc("optional")} error={err(errors.notes)} className="sm:col-span-2">
                    {(p) => (
                      <textarea
                        {...p}
                        {...register("notes")}
                        rows={3}
                        placeholder={t("notesPlaceholder")}
                        className={cn(inputClass(!!errors.notes), "h-auto resize-none py-3")}
                      />
                    )}
                  </Field>
                </div>

                {/* Bot-tuzoq: odamlarga ko'rinmaydi */}
                <input
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  className="absolute -left-[9999px] h-0 w-0 opacity-0"
                />

                {serverError && (
                  <p role="alert" className="mt-5 rounded-2xl bg-berry-100 px-4 py-3 text-sm font-semibold text-berry-700">
                    {serverError}
                  </p>
                )}

                <Button type="submit" size="lg" className="mt-6 w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-5 animate-spin" />
                      {t("submitting")}
                    </>
                  ) : (
                    t("submit")
                  )}
                </Button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const inputClass = (invalid: boolean) =>
  cn(
    "h-12 w-full rounded-2xl bg-white px-4 text-[15px] text-ink ring-1 transition-shadow outline-none placeholder:text-muted/60 focus:ring-2",
    invalid ? "ring-berry focus:ring-berry" : "ring-ink/10 focus:ring-sky",
  );

function Field({
  label,
  optional,
  error,
  hint,
  hintTone = "ok",
  className,
  children,
}: {
  label: string;
  optional?: string;
  error?: string;
  hint?: string;
  hintTone?: "ok" | "warn";
  className?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-msg`;
  const message = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
        {optional && <span className="ml-1 font-medium text-muted">({optional})</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": message ? messageId : undefined })}
      {message && (
        <p
          id={messageId}
          className={cn(
            "mt-1.5 text-sm font-medium",
            error ? "text-berry-700" : hintTone === "warn" ? "text-sun-700" : "text-teal-700",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}

function Success({ ticket, onClose, titleId }: { ticket: string; onClose: () => void; titleId: string }) {
  const t = useTranslations("form");
  return (
    <div className="flex flex-col items-center p-8 text-center sm:p-12">
      <motion.span
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
        className="grid size-20 place-items-center rounded-full bg-teal-100 text-teal-700"
      >
        <CheckCircle2 className="size-11" />
      </motion.span>
      <h2 id={titleId} className="mt-6 text-3xl font-black">
        {t("successTitle")}
      </h2>
      <p className="mt-3 max-w-sm text-muted">{t("successText")}</p>
      <div className="mt-7 rounded-3xl bg-white px-8 py-5 shadow-soft ring-1 ring-ink/5">
        <p className="text-sm font-semibold text-muted">{t("ticket")}</p>
        <p className="font-display text-4xl font-black tracking-wide text-sun-700" aria-live="polite">
          #{ticket}
        </p>
      </div>
      <Button className="mt-8 min-w-40" onClick={onClose}>
        {t("done")}
      </Button>
    </div>
  );
}
