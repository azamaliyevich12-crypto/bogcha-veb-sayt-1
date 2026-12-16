import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { adminSecret } from "./codes";

export const SESSION_COOKIE = "smartkids_admin";
/** PRD 2.2: sessiya 365 kun saqlanadi, faqat "Chiqish" tugmasi bilan tugaydi */
export const SESSION_MAX_AGE = 365 * 24 * 60 * 60;

export type AdminRole = "SUPER_ADMIN" | "MANAGER";
export type AdminUser = { id: string; label: string; role: AdminRole };

const key = () => new TextEncoder().encode(adminSecret());

export async function createSessionToken(adminId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .setAudience("smartkids-admin")
    .sign(key());
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], audience: "smartkids-admin" });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};

/**
 * Joriy admin. Kod o'chirilgan (isActive = false) bo'lsa, sessiya ham darhol bekor bo'ladi.
 */
export async function getAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = await verifySessionToken(token);
  if (!id) return null;
  const admin = await prisma.adminAccessCode.findFirst({
    where: { id, isActive: true },
    select: { id: true, label: true, role: true },
  });
  return admin;
}

/** Sahifalar uchun: kirmagan bo'lsa login sahifasiga yuboradi */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** API uchun: kirmagan bo'lsa 401 javobi */
export async function adminOrUnauthorized(): Promise<AdminUser | Response> {
  const admin = await getAdmin();
  return admin ?? Response.json({ error: "unauthorized" }, { status: 401 });
}
