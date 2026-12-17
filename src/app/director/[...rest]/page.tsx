import { notFound } from "next/navigation";

export const instant = false;

/** /director ostidagi noma'lum manzillar panel uslubidagi 404 sahifasiga tushadi */
export default function DirectorCatchAll() {
  notFound();
}
