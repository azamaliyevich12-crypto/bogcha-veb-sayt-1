import { ArrowLeft, Bot, BookPlus, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyStateServer } from "@/components/admin/server-ui";
import { formatAdminDateTime } from "@/lib/admin/format";
import { getAdminTranslator } from "@/lib/admin/i18n";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminTranslator();
  return { title: t("chats.title") };
}

const FLAG = { UZ: "🇺🇿", RU: "🇷🇺", EN: "🇬🇧" } as const;

export default async function ChatsPage({ searchParams }: PageProps<"/admin/chats">) {
  const { t, locale } = await getAdminTranslator();
  const sp = await searchParams;
  const selectedId = typeof sp.id === "string" ? sp.id : null;

  const [sessions, selected] = await Promise.all([
    prisma.chatSession.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        _count: { select: { messages: true } },
        lead: { select: { ticketNumber: true } },
        messages: { where: { role: "USER" }, orderBy: { createdAt: "asc" }, take: 1, select: { content: true } },
      },
    }),
    selectedId
      ? prisma.chatSession.findUnique({
          where: { id: selectedId },
          include: { messages: { orderBy: { createdAt: "asc" } }, lead: { select: { ticketNumber: true } } },
        })
      : null,
  ]);

  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-black text-ink sm:text-3xl">{t("chats.title")}</h1>
      <p className="mb-6 text-sm text-muted">{t("chats.subtitle")}</p>

      {sessions.length === 0 ? (
        <EmptyStateServer>{t("chats.empty")}</EmptyStateServer>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
          <ul className={cn("space-y-2", selected && "hidden lg:block")}>
            {sessions.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/admin/chats?id=${s.id}`}
                  aria-current={s.id === selectedId ? "page" : undefined}
                  className={cn(
                    "block rounded-2xl border bg-white p-3 shadow-sm transition hover:border-slate-300",
                    s.id === selectedId ? "border-sun ring-2 ring-sun/30" : "border-slate-200/80",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span>
                      <span aria-hidden>{FLAG[s.language]}</span> {formatAdminDateTime(s.updatedAt, locale)}
                    </span>
                    <span>{t("chats.messages", { count: s._count.messages })}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-ink">{s.messages[0]?.content ?? "—"}</p>
                  {s.lead?.ticketNumber && (
                    <span className="mt-1.5 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      {t("chats.withLead", { ticket: s.lead.ticketNumber })}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          <div className={cn(!selected && "hidden lg:block")}>
            {!selected ? (
              <EmptyStateServer>{t("chats.select")}</EmptyStateServer>
            ) : (
              <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5" aria-label={t("chats.title")}>
                <Link href="/admin/chats" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 lg:hidden">
                  <ArrowLeft className="size-4" aria-hidden /> {t("chats.back")}
                </Link>
                <ol className="space-y-3">
                  {selected.messages.map((m) => {
                    const user = m.role === "USER";
                    return (
                      <li key={m.id} className={cn("flex gap-2", user ? "justify-end" : "justify-start")}>
                        {!user && (
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-700" aria-hidden>
                            <Bot className="size-4" />
                          </span>
                        )}
                        <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm", user ? "bg-sun-100 text-ink" : "bg-slate-100 text-ink")}>
                          <p className="sr-only">{user ? t("chats.user") : t("chats.assistant")}:</p>
                          <p className="whitespace-pre-line">{m.content}</p>
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                            <time className="text-[11px] text-slate-500" dateTime={m.createdAt.toISOString()}>
                              {formatAdminDateTime(m.createdAt, locale)}
                            </time>
                            {user && (
                              <Link
                                href={`/admin/ai-knowledge?${new URLSearchParams({ new: m.content.slice(0, 300), lang: m.language ?? selected.language })}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                              >
                                <BookPlus className="size-3.5" aria-hidden />
                                {t("chats.addToKnowledge")}
                              </Link>
                            )}
                          </div>
                        </div>
                        {user && (
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sun-100 text-sun-700" aria-hidden>
                            <UserRound className="size-4" />
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}
