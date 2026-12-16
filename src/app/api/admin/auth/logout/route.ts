import { cookies } from "next/headers";
import { logActivity } from "@/lib/admin/activity";
import { getAdmin, SESSION_COOKIE } from "@/lib/admin/session";

/** POST /api/admin/auth/logout — faqat admin o'zi "Chiqish"ni bosganda sessiyani tugatadi */
export async function POST() {
  const admin = await getAdmin();
  if (admin) await logActivity(admin, "logout");
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
