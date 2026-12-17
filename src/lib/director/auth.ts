import "server-only";
import { forbidden, redirect } from "next/navigation";
import { getAdmin, type AdminUser } from "@/lib/admin/session";

/**
 * Boshliq paneli sahifalari uchun: kirmagan bo'lsa /director/login,
 * oddiy admin (MANAGER) kodi bilan kirgan bo'lsa 403 (boshliq PRD 2).
 */
export async function requireDirector(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/director/login");
  if (admin.role !== "SUPER_ADMIN") forbidden();
  return admin;
}

/** API uchun: 401 (kirmagan) yoki 403 (boshliq emas) */
export async function directorOrError(): Promise<AdminUser | Response> {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") return Response.json({ error: "forbidden" }, { status: 403 });
  return admin;
}
