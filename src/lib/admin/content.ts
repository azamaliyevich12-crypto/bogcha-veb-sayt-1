import "server-only";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { SITE_DATA_TAG } from "@/lib/data";
import { toNewUzbekLatin } from "@/lib/uz-alphabet";

/** O'zbekcha maydonlar (…Uz) har doim yangi alifboda saqlanadi — admin eski yozuvda kiritsa ham (PRD 1.2) */
export function uzifyFields<T extends Record<string, unknown>>(data: T): T {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      if (!key.endsWith("Uz")) return [key, value];
      if (typeof value === "string") return [key, toNewUzbekLatin(value)];
      if (Array.isArray(value)) return [key, value.map((v) => (typeof v === "string" ? toNewUzbekLatin(v) : v))];
      return [key, value];
    }),
  ) as T;
}

/** Sayt va AI maslahatchi keshini darhol yangilaydi: keyingi so'rov yangi ma'lumotni oladi (PRD 3.3) */
export function refreshSiteData() {
  revalidateTag(SITE_DATA_TAG, { expire: 0 });
}

export function validationError(error: z.ZodError) {
  return Response.json({ error: "validation", fields: z.flattenError(error).fieldErrors }, { status: 400 });
}

export function prismaErrorResponse(err: unknown): Response {
  const code = typeof err === "object" && err && "code" in err ? (err as { code: string }).code : undefined;
  if (code === "P2002") return Response.json({ error: "duplicate" }, { status: 409 });
  if (code === "P2025") return Response.json({ error: "notFound" }, { status: 404 });
  console.error("Admin API xatosi:", err);
  return Response.json({ error: "generic" }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}
