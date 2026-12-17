"use client";

import { Printer } from "lucide-react";

/** PDF: brauzerning "Chop etish → PDF sifatida saqlash" oynasi */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90"
    >
      <Printer className="size-4" aria-hidden />
      {label}
    </button>
  );
}
