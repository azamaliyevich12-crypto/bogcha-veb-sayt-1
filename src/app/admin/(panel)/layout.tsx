import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

// Kirish tekshiruvi har so'rovda bajariladi
export const instant = false;

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const newLeads = await prisma.lead.count({ where: { status: "NEW" } });
  return (
    <AdminShell admin={{ id: admin.id, label: admin.label, role: admin.role }} newLeads={newLeads}>
      {children}
    </AdminShell>
  );
}
