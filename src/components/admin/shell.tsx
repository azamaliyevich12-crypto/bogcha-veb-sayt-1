"use client";

import {
  Bot,
  Building2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  PhoneCall,
  Users,
  UtensilsCrossed,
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

type NavItem = { href: string; key: string; icon: LucideIcon };

const MAIN: NavItem[] = [
  { href: "/admin", key: "dashboard", icon: LayoutDashboard },
  { href: "/admin/leads", key: "leads", icon: PhoneCall },
];
const CMS: NavItem[] = [
  { href: "/admin/settings", key: "settings", icon: Building2 },
  { href: "/admin/groups", key: "groups", icon: Users },
  { href: "/admin/menu", key: "menu", icon: UtensilsCrossed },
  { href: "/admin/ai-knowledge", key: "aiKnowledge", icon: Bot },
  { href: "/admin/chats", key: "chats", icon: MessagesSquare },
];

export function AdminShell({
  admin,
  newLeads,
  children,
}: {
  admin: { label: string; role: "SUPER_ADMIN" | "MANAGER" };
  newLeads: number;
  children: ReactNode;
}) {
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
    router.replace("/admin/login");
    router.refresh();
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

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
          <span className="flex-1">{t(`nav.${item.key}`)}</span>
          {item.key === "leads" && newLeads > 0 && (
            <span className="rounded-full bg-sun px-2 py-0.5 text-xs font-bold text-ink">{newLeads}</span>
          )}
        </Link>
      </li>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-ink px-4 py-5 text-white">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="rounded-xl bg-white px-2 py-1">
          <Logo className="[&_svg]:size-8 [&>span]:text-xl" />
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

      <nav aria-label="Admin" className="flex-1 overflow-y-auto">
        <ul className="space-y-1">{MAIN.map(link)}</ul>
        <Link
          href="/admin/kindergarten-info"
          aria-current={pathname === "/admin/kindergarten-info" ? "page" : undefined}
          className={cn(
            "mt-6 mb-2 block rounded-lg px-3 py-1 text-xs font-bold tracking-wider uppercase transition",
            pathname === "/admin/kindergarten-info" ? "bg-white/15 text-white" : "text-white/45 hover:text-white/80",
          )}
        >
          {t("nav.kindergartenInfo")}
        </Link>
        <ul className="space-y-1">{CMS.map(link)}</ul>
      </nav>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="px-1">
          <p className="truncate text-sm font-bold">{admin.label}</p>
          <p className="text-xs text-white/50">{t(`roles.${admin.role}`)}</p>
        </div>
        <LocaleSwitch tone="dark" className="w-full justify-between" />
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
      <aside className="sticky top-0 hidden h-dvh lg:block">{sidebar}</aside>

      {/* Mobil: yuqori panel + chiqib keladigan menyu */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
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
        <Link href="/admin">
          <Logo className="[&_svg]:size-8 [&>span]:text-xl" />
        </Link>
        <Link
          href="/admin/leads?status=NEW"
          className="relative grid size-11 place-items-center rounded-xl text-ink hover:bg-slate-100"
          aria-label={`${t("dashboard.kpiNew")}: ${newLeads}`}
        >
          <PhoneCall className="size-5" />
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

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
