import type { ReactNode } from "react";

/** Server komponentlar uchun bo'sh holat (client hook'larsiz) */
export function EmptyStateServer({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center text-muted">{children}</p>;
}

/** Sayt va AI'ga darhol chiqishi haqidagi eslatma (server komponentlar uchun) */
export function LiveNoteServer({ liveNote, uzNote }: { liveNote: string; uzNote: string }) {
  return (
    <div className="mb-6 rounded-2xl bg-teal-100/60 px-4 py-3 text-sm text-teal-700">
      <p className="font-semibold">{liveNote}</p>
      <p className="mt-0.5">{uzNote}</p>
    </div>
  );
}
