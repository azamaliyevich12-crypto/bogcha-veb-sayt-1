"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "teal" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-sun text-ink hover:bg-sun-600",
  secondary: "bg-white text-ink ring-1 ring-ink/20 hover:ring-ink/40",
  teal: "bg-teal-700 text-white hover:bg-teal-700/90",
  ghost: "text-ink hover:bg-ink/5",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[15px]",
  lg: "min-h-14 px-5 py-3 text-base max-sm:whitespace-normal sm:px-7",
};

export type ButtonProps = HTMLMotionProps<"button"> & { variant?: Variant; size?: Size };

/** Bosilganda sal kichrayadigan tugma. */
export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-btn)] font-display font-extrabold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
