import { notFound } from "next/navigation";

export const instant = false;

/** /admin ostidagi noma'lum manzillar admin uslubidagi 404 sahifasiga tushadi */
export default function AdminCatchAll() {
  notFound();
}
