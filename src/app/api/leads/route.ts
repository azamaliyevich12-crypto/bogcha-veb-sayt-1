import { z } from "zod";
import { createLead } from "@/lib/leads";
import { toLang } from "@/lib/locale";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { leadRequestSchema } from "@/lib/validation";

/** POST /api/leads — veb-formadan yangi ariza. */
export async function POST(request: Request) {
  if (!rateLimit(`lead:${clientIp(request)}`, 5, 10 * 60_000)) {
    return Response.json({ error: "rateLimit" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "validation", fields: z.flattenError(parsed.error).fieldErrors }, { status: 400 });
  }

  const data = parsed.data;
  try {
    const lead = await createLead({
      type: data.type,
      childFullName: data.childFullName,
      phone: data.phone,
      address: data.address,
      parentName: data.parentName,
      childGender: data.childGender,
      telegramUsername: data.telegramUsername,
      childBirthDate: new Date(data.childBirthDate),
      groupId: data.groupId,
      notes: data.notes,
      preferredLanguage: toLang(data.locale),
      source: "WEBSITE_FORM",
    });
    return Response.json({ ticketNumber: lead.ticketNumber }, { status: 201 });
  } catch (err) {
    console.error("Ariza saqlanmadi:", err);
    return Response.json({ error: "generic" }, { status: 500 });
  }
}
