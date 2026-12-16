"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "teal" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-sun text-ink shadow-[0_10px_24px_-10px_rgb(255_159_28/0.8)] hover:bg-sun-600",
  secondary: "bg-white text-ink ring-1 ring-ink/10 shadow-soft hover:ring-ink/20",
  teal: "bg-teal-700 text-white shadow-[0_10px_24px_-10px_rgb(19_135_125/0.7)] hover:bg-teal-700/90",
  ghost: "text-ink hover:bg-ink/5",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[15px]",
  lg: "h-14 px-7 text-base",
};

export type ButtonProps = HTMLMotionProps<"button"> & { variant?: Variant; size?: Size };

/** Bosilganda yengil prujina (spring) effekti bilan tugma. */
export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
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
