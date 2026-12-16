import { listLeads, parseLeadFilters } from "@/lib/admin/leads";
import { adminOrUnauthorized } from "@/lib/admin/session";

/** GET /api/admin/leads?q=&status=&lang=&source=&due=1&page= */
export async function GET(request: Request) {
  const admin = await adminOrUnauthorized();
  if (admin instanceof Response) return admin;
  const filters = parseLeadFilters(new URL(request.url).searchParams);
  return Response.json({ ...(await listLeads(filters)), page: filters.page });
}
