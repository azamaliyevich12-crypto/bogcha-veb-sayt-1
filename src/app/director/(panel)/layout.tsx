import { AdminShell } from "@/components/admin/shell";
import { getAlerts } from "@/lib/director/alerts";
import { requireDirector } from "@/lib/director/auth";

// Kirish va rol tekshiruvi har so'rovda bajariladi
export const instant = false;

export default async function DirectorPanelLayout({ children }: LayoutProps<"/director">) {
  const director = await requireDirector();
  const alerts = await getAlerts();
  return (
    <AdminShell area="director" admin={{ id: director.id, label: director.label, role: director.role }} newLeads={alerts.total}>
      {children}
    </AdminShell>
  );
}
