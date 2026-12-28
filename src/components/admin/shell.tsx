"use client";

import {
  ArrowLeftRight,
  BellRing,
  Bot,
  Building2,
  ExternalLink,
  FileBarChart,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  PhoneCall,
  Sparkles,
  Trophy,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { LocaleSwitch } from "./locale-switch";
import { PanelGuide } from "./panel-guide";

/** `label` — tarjima kaliti; `badge` — yon menyuda son ko'rsatiladigan bo'lim */
type NavItem = { href: string; label: string; icon: LucideIcon; badge?: boolean };
type NavSection = { title?: { label: string; href: string }; items: NavItem[] };

export type PanelArea = "admin" | "director";

const AREAS: Record<
  PanelArea,
  {
    home: string;
    login: string;
    sections: NavSection[];
    /** Mobil yuqori paneldagi tezkor tugma (yangi arizalar / ogohlantirishlar) */
    quick: { href: string; icon: LucideIcon; label: string };
    /** Boshqa panelga o'tish havolasi (faqat boshliqqa) */
    other: { href: string; label: string };
  }
> = {
  admin: {
    home: "/admin",
    login: "/admin/login",
    sections: [
      {
        items: [
          { href: "/admin", label: "nav.dashboard", icon: LayoutDashboard },
          { href: "/admin/leads", label: "nav.leads", icon: PhoneCall, badge: true },
        ],
      },
      {
        title: { label: "nav.kindergartenInfo", href: "/admin/kindergarten-info" },
        items: [
          { href: "/admin/settings", label: "nav.settings", icon: Building2 },
          { href: "/admin/groups", label: "nav.groups", icon: Users },
          { href: "/admin/menu", label: "nav.menu", icon: UtensilsCrossed },
          { href: "/admin/ai-knowledge", label: "nav.aiKnowledge", icon: Bot },
          { href: "/admin/chats", label: "nav.chats", icon: MessagesSquare },
        ],
      },
    ],
    quick: { href: "/admin/leads?status=NEW", icon: PhoneCall, label: "dashboard.kpiNew" },
    other: { href: "/director", label: "nav.directorPanel" },
  },
  director: {
    home: "/director",
    login: "/director/login",
    sections: [
      {
        items: [
          { href: "/director", label: "director.nav.dashboard", icon: LayoutDashboard, badge: true },
          { href: "/director/staff", label: "director.nav.staff", icon: Trophy },
          { href: "/director/ai-analytics", label: "director.nav.aiAnalytics", icon: Sparkles },
          { href: "/director/finance", label: "director.nav.finance", icon: Wallet },
          { href: "/director/report", label: "director.nav.report", icon: FileBarChart },
        ],
      },
      {
        title: { label: "director.nav.control", href: "/director/audit-logs" },
        items: [
          { href: "/director/audit-logs", label: "director.nav.auditLogs", icon: History },
          { href: "/director/access-codes", label: "director.nav.accessCodes", icon: KeyRound },
        ],
      },
    ],
    quick: { href: "/director#alerts", icon: BellRing, label: "director.alerts.title" },
    other: { href: "/admin", label: "director.nav.adminPanel" },
  },
};

export function AdminShell({
  admin,
  newLeads,
  area = "admin",
  children,
}: {
  admin: { id: string; label: string; role: "SUPER_ADMIN" | "MANAGER" };
  /** Admin: yangi arizalar soni; boshliq: ogohlantirishlar soni */
  newLeads: number;
  area?: PanelArea;
  children: ReactNode;
}) {
  const config = AREAS[area];
  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  // Menyu qaysi sahifada ochilganini eslaymiz: sahifa almashsa, o'zi yopiladi
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => null);
    router.replace(config.login);
    router.refresh();
  }

  const isActive = (href: string) => (href === config.home ? pathname === config.home : pathname.startsWith(href));

  const link = (item: NavItem) => {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition",
            active ? "bg-white text-ink shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white",
          )}
        >
          <Icon className={cn("size-5 shrink-0", active ? "text-sun-600" : "")} aria-hidden />
          <span className="flex-1">{t(item.label as never)}</span>
          {item.badge && newLeads > 0 && (
            <span className="rounded-full bg-sun px-2 py-0.5 text-xs font-bold text-ink">{newLeads}</span>
          )}
        </Link>
      </li>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-ink px-4 py-5 text-white">
      <div className="flex items-center justify-between">
        <Link href={config.home} className="px-1">
          <Logo inverse className="[&_svg]:size-8 [&>span]:text-xl" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid size-10 cursor-pointer place-items-center rounded-xl text-white/70 hover:bg-white/10 lg:hidden"
          aria-label={t("common.closeMenu")}
        >
          <X className="size-5" />
        </button>
      </div>

      <nav aria-label={area === "director" ? "Director" : "Admin"} className="flex-1 overflow-y-auto">
        {area === "director" && (
          <p className="mb-3 px-3 text-xs font-bold tracking-wider text-sun uppercase">{t("director.badge")}</p>
        )}
        {config.sections.map((section, i) => (
          <div key={i}>
            {section.title && (
              <Link
                href={section.title.href}
                aria-current={pathname === section.title.href ? "page" : undefined}
                className={cn(
                  "mt-6 mb-2 block rounded-lg px-3 py-1 text-xs font-bold tracking-wider uppercase transition",
                  pathname === section.title.href ? "bg-white/15 text-white" : "text-white/45 hover:text-white/80",
                )}
              >
                {t(section.title.label as never)}
              </Link>
            )}
            <ul className="space-y-1">{section.items.map(link)}</ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="px-1">
          <p className="truncate text-sm font-bold">{admin.label}</p>
          <p className="text-xs text-white/50">{t(`roles.${admin.role}`)}</p>
        </div>
        <LocaleSwitch tone="dark" className="w-full justify-between" />
        {admin.role === "SUPER_ADMIN" && (
          <Link
            href={config.other.href}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeftRight className="size-4" aria-hidden />
            {t(config.other.label as never)}
          </Link>
        )}
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden />
          {t("common.openSite")}
        </a>
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white disabled:opacity-60"
        >
          <LogOut className="size-4" aria-hidden />
          {t("common.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      {/* Kompyuter: doimiy yon menyu */}
      <aside className="sticky top-0 hidden h-dvh lg:block print:hidden">{sidebar}</aside>

      {/* Mobil: yuqori panel + chiqib keladigan menyu */}
      <header className="sticky top-0 z-30 flex print:hidden items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid size-11 cursor-pointer place-items-center rounded-xl text-ink hover:bg-slate-100"
          aria-label={t("common.openMenu")}
          aria-expanded={open}
          aria-controls="admin-drawer"
        >
          <Menu className="size-6" />
        </button>
        <Link href={config.home}>
          <Logo className="[&_svg]:size-8 [&>span]:text-xl" />
        </Link>
        <Link
          href={config.quick.href}
          className="relative grid size-11 place-items-center rounded-xl text-ink hover:bg-slate-100"
          aria-label={`${t(config.quick.label as never)}: ${newLeads}`}
        >
          <config.quick.icon className="size-5" />
          {newLeads > 0 && (
            <span className="absolute top-1 right-1 min-w-5 rounded-full bg-sun px-1 text-center text-[11px] font-bold text-ink">
              {newLeads}
            </span>
          )}
        </Link>
      </header>
      <div
        className={cn("fixed inset-0 z-40 bg-slate-900/40 transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <aside
        id="admin-drawer"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[min(300px,85vw)] transition-transform lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        inert={!open}
      >
        {sidebar}
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 print:p-0">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <PanelGuide area={area} adminId={admin.id} />
    </div>
  );
}
