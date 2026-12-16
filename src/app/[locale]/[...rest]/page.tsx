import { notFound } from "next/navigation";

/** /uz/mavjud-emas kabi barcha noma'lum yo'llar — tilga mos 404 sahifasi. */
export default function CatchAllPage() {
  notFound();
}
