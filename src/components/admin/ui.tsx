"use client";

import { LoaderCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FieldErrors } from "./api";

/* ------------------------------- Tugmalar ------------------------------- */

type BtnVariant = "primary" | "secondary" | "teal" | "danger" | "ghost";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-sun text-ink hover:bg-sun-600",
  secondary: "bg-white text-ink ring-1 ring-slate-200 hover:bg-slate-50",
  teal: "bg-teal-700 text-white hover:bg-teal-700/90",
  danger: "bg-white text-berry-700 ring-1 ring-berry-100 hover:bg-berry-100/60",
  ghost: "text-slate-600 hover:bg-slate-100",
};

export function Btn({
  variant = "secondary",
  size = "md",
  loading,
  className,
  children,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-sm", lg: "h-14 px-6 text-base" }[size],
        btnVariants[variant],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm", className)} {...props} />;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------- Maydonlar ------------------------------ */

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-slate-400 focus:border-sky focus:ring-3 focus:ring-sky/20 aria-invalid:border-berry aria-invalid:ring-berry/15";

export function useFieldError(errors: FieldErrors | undefined) {
  const t = useTranslations("errors");
  return (name: string) => {
    const code = errors?.[name]?.[0];
    if (!code) return undefined;
    return t.has(code as never) ? t(code as never) : code;
  };
}

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
};

export function Field({ label, error, hint, optional, className, children }: FieldProps) {
  const id = useId();
  const t = useTranslations("common");
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label} {optional && <span className="font-normal text-slate-400">{t("optional")}</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-berry-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function TextArea(props: ComponentProps<"textarea">) {
  return <textarea rows={3} {...props} className={cn(inputClass, "resize-y", props.className)} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={cn(inputClass, "cursor-pointer pr-8", props.className)} />;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700 select-none">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-teal-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      {label}
    </label>
  );
}

/** Uch tilli maydon: O'zbekcha, Ruscha, Inglizcha yonma-yon (mobil: ustma-ust) */
export function TriField({
  label,
  name,
  values,
  onChange,
  errors,
  multiline,
  optional,
  placeholder,
  rows,
}: {
  label: string;
  name: string;
  values: Record<string, unknown>;
  onChange: (key: string, value: string) => void;
  errors?: FieldErrors;
  multiline?: boolean;
  optional?: boolean;
  placeholder?: string;
  rows?: number;
}) {
  const err = useFieldError(errors);
  return (
    <fieldset className="rounded-xl border border-slate-200 p-3 sm:p-4">
      <legend className="px-1 text-sm font-bold text-slate-700">{label}</legend>
      <div className={cn("grid gap-3", multiline ? "lg:grid-cols-3" : "sm:grid-cols-3")}>
        {(["Uz", "Ru", "En"] as const).map((l) => {
          const key = `${name}${l}`;
          return (
            <Field key={key} label={l.toUpperCase()} error={err(key)} optional={optional}>
              {(a) =>
                multiline ? (
                  <TextArea
                    {...a}
                    rows={rows ?? 3}
                    value={String(values[key] ?? "")}
                    placeholder={l === "Uz" ? placeholder : undefined}
                    lang={l.toLowerCase()}
                    onChange={(e) => onChange(key, e.target.value)}
                  />
                ) : (
                  <TextInput
                    {...a}
                    value={String(values[key] ?? "")}
                    placeholder={l === "Uz" ? placeholder : undefined}
                    lang={l.toLowerCase()}
                    onChange={(e) => onChange(key, e.target.value)}
                  />
                )
              }
            </Field>
          );
        })}
      </div>
    </fieldset>
  );
}

/* --------------------------------- Oyna --------------------------------- */

/** Tahrirlash oynasi: mobilda pastdan chiqadigan to'liq ekran, kompyuterda markazda */
export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useTranslations("common");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="admin-dialog-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-white p-0 text-ink shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm sm:m-auto sm:max-h-[88dvh] sm:max-w-3xl sm:rounded-3xl"
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <h2 id="admin-dialog-title" className="font-display text-xl font-black">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="grid size-10 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100"
              aria-label={t("close")}
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export function FormError({ error }: { error?: string | null }) {
  const t = useTranslations("errors");
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl bg-berry-100/70 px-4 py-3 text-sm font-medium text-berry-700">
      {t.has(error as never) ? t(error as never) : t("generic")}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center text-muted">{children}</p>;
}

/** Saytga darhol chiqishini eslatuvchi kichik eslatma */
export function LiveNote() {
  const t = useTranslations("common");
  return (
    <div className="mb-6 rounded-2xl bg-teal-100/60 px-4 py-3 text-sm text-teal-700">
      <p className="font-semibold">{t("liveNote")}</p>
      <p className="mt-0.5">{t("uzAutoNote")}</p>
    </div>
  );
}
