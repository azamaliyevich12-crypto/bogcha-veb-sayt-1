import { cookies } from "next/headers";
import { z } from "zod";
import { logActivity } from "@/lib/admin/activity";
import { hashAccessCode, isValidAccessCodeFormat } from "@/lib/admin/codes";
import { lockedFor, registerFailure, resetFailures } from "@/lib/admin/login-guard";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { clientIp } from "@/lib/rate-limit";

const bodySchema = z.object({
  code: z.string().max(128),
  /** "director": boshliq paneli — faqat SUPER_ADMIN kodi qabul qilinadi */
  scope: z.enum(["admin", "director"]).optional(),
});

/** POST /api/admin/auth/login — kirish kodini tekshiradi va 365 kunlik sessiya cookie'sini o'rnatadi */
export async function POST(request: Request) {
  const ip = `admin-login:${clientIp(request)}`;
  const wait = lockedFor(ip);
  if (wait > 0) return Response.json({ error: "locked", retryAfter: wait }, { status: 429 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  const code = parsed.success ? parsed.data.code.trim() : "";

  const admin = isValidAccessCodeFormat(code)
    ? await prisma.adminAccessCode.findFirst({
        where: { codeHash: hashAccessCode(code), isActive: true },
        select: { id: true, label: true, role: true },
      })
    : null;

  if (!admin) {
    registerFailure(ip);
    const nowLocked = lockedFor(ip);
    return nowLocked > 0
      ? Response.json({ error: "locked", retryAfter: nowLocked }, { status: 429 })
      : Response.json({ error: "invalid" }, { status: 401 });
  }

  resetFailures(ip);
  // Oddiy admin kodi to'g'ri, lekin boshliq paneliga ruxsat yo'q: sessiya ochilmaydi
  if (parsed.data?.scope === "director" && admin.role !== "SUPER_ADMIN") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  await prisma.adminAccessCode.update({ where: { id: admin.id }, data: { lastUsedAt: new Date() } });
  await logActivity(admin, "login", parsed.data?.scope === "director" ? { details: { scope: "director" } } : undefined);

  (await cookies()).set(SESSION_COOKIE, await createSessionToken(admin.id), sessionCookieOptions);
  return Response.json({ ok: true, admin: { label: admin.label, role: admin.role } });
}
