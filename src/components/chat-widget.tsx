"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ClipboardList, RotateCcw, SendHorizontal, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type ChatMessage = { id: string; role: "user" | "assistant"; content: string };

type Props = {
  open: boolean;
  pendingPrompt?: string;
  promptKey: number;
  onOpenChange: (open: boolean) => void;
  onEnroll: () => void;
};

const STORAGE_KEY = "smartkids-chat";
const newId = () => Math.random().toString(36).slice(2, 10);

function readSaved(): { messages?: ChatMessage[]; sessionId?: string } | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Saytning o'ng pastki burchagidagi AI maslahatchi. */
export function ChatWidget({ open, pendingPrompt, promptKey, onOpenChange, onEnroll }: Props) {
  const t = useTranslations("chat");
  const tn = useTranslations("nav");
  const locale = useLocale();
  // Suhbat sahifa yangilanganda yo'qolmasligi uchun sessionStorage'da saqlanadi.
  // (Panel yopiq holda render bo'ladi, shuning uchun server HTML bilan farq qilmaydi.)
  const [messages, setMessages] = useState<ChatMessage[]>(() => readSaved()?.messages ?? []);
  const [sessionId, setSessionId] = useState<string | undefined>(() => readSaved()?.sessionId);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const handledPrompt = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (loading) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, sessionId }));
  }, [messages, sessionId, loading]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || loading) return;
      setInput("");
      const userMsg: ChatMessage = { id: newId(), role: "user", content };
      const assistantId = newId();
      const history = [...messages, userMsg];
      setMessages([...history, { id: assistantId, role: "assistant", content: "" }]);
      setLoading(true);

      const update = (fn: (prev: string) => string) =>
        setMessages((list) => list.map((m) => (m.id === assistantId ? { ...m, content: fn(m.content) } : m)));

      try {
        abortRef.current = new AbortController();
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortRef.current.signal,
          body: JSON.stringify({
            locale,
            sessionId,
            messages: history.slice(-30).map(({ role, content }) => ({ role, content })),
          }),
        });
        // Limit (Gemini PRD 6): texnik kod emas, tushunarli xabar
        if (res.status === 429) {
          update(() => t("busy"));
          return;
        }
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const sid = res.headers.get("X-Chat-Session-Id");
        if (sid) setSessionId(sid);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          update((prev) => prev + chunk);
        }
        update((prev) => prev || t("error"));
      } catch (err) {
        if ((err as Error).name !== "AbortError") update(() => t("error"));
      } finally {
        setLoading(false);
        abortRef.current = null;
      }
    },
    [loading, messages, locale, sessionId, t],
  );

  // "AI Maslahatchidan so'rash" tugmasi tayyor savol bilan ochsa
  useEffect(() => {
    if (open && pendingPrompt && promptKey !== handledPrompt.current) {
      handledPrompt.current = promptKey;
      send(pendingPrompt);
    }
  }, [open, pendingPrompt, promptKey, send]);

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setSessionId(undefined);
    sessionStorage.removeItem(STORAGE_KEY);
    inputRef.current?.focus();
  };

  const quick = t.raw("quick") as string[];
  const hasUserMessages = messages.some((m) => m.role === "user");

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label={t("title")}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            style={{ transformOrigin: "bottom right" }}
            className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-cream shadow-lift sm:inset-auto sm:right-6 sm:bottom-28 sm:h-[min(640px,calc(100dvh-9rem))] sm:w-[400px] sm:rounded-[28px] sm:ring-1 sm:ring-ink/10"
          >
            <div className="flex items-center gap-3 bg-teal-700 px-5 py-4 text-white">
              <Mascot className="size-11 shrink-0 rounded-2xl bg-white/15 p-1" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg leading-tight font-black">{t("title")}</h2>
                <p className="flex items-center gap-1.5 text-sm text-white">
                  <span className="size-2 rounded-full bg-[#7CFFB2]" />
                  {t("status")}
                </p>
              </div>
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={reset}
                  aria-label={t("reset")}
                  title={t("reset")}
                  className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-white/15"
                >
                  <RotateCcw className="size-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={t("close")}
                className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-white/15"
              >
                <X className="size-5" />
              </button>
            </div>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
              <Bubble role="assistant">{t("greeting")}</Bubble>
              {messages.map((m) => (
                <Bubble key={m.id} role={m.role}>
                  {m.content ? <FormattedText text={m.content} /> : <TypingDots />}
                </Bubble>
              ))}

              {!hasUserMessages && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {quick.map((q, i) => (
                    <motion.button
                      key={q}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.06 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => send(q)}
                      className="cursor-pointer rounded-2xl bg-white px-3.5 py-2 text-left text-sm font-semibold text-teal-700 ring-1 ring-teal/40 transition-colors hover:bg-teal-100"
                    >
                      {q}
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-ink/5 bg-white px-4 pt-3 pb-4">
              <button
                type="button"
                onClick={onEnroll}
                className="mb-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-sun-100 px-3 py-1.5 text-xs font-extrabold text-sun-700 hover:bg-sun/25"
              >
                <ClipboardList className="size-3.5" />
                {tn("enroll")}
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="flex items-end gap-2"
              >
                <label htmlFor="chat-input" className="sr-only">
                  {t("placeholder")}
                </label>
                <textarea
                  id="chat-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder={t("placeholder")}
                  className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl bg-cream px-4 py-3 text-[15px] ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-sky"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.9 }}
                  disabled={loading || !input.trim()}
                  aria-label={t("send")}
                  className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-2xl bg-sun text-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <SendHorizontal className="size-5" />
                </motion.button>
              </form>
              <p className="mt-2 text-[11px] leading-snug text-muted">{t("disclaimer")}</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-label={open ? t("close") : t("open")}
        aria-expanded={open}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: "spring", stiffness: 400, damping: 20, delay: 0.6 }}
        className={cn(
          "fixed right-5 bottom-5 z-50 grid size-[68px] cursor-pointer place-items-center rounded-[24px] bg-teal-700 text-white shadow-lift sm:right-6 sm:bottom-6",
          open && "max-sm:hidden",
        )}
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-[24px] bg-teal/40 [animation-duration:2.5s]" />}
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ opacity: 0 }}>
              <X className="size-7" />
            </motion.span>
          ) : (
            <motion.span key="m" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              <Mascot className="relative size-12" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
}

function Bubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const user = role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={cn("flex", user ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed",
          user ? "rounded-br-lg bg-sun text-ink" : "rounded-bl-lg bg-white text-ink shadow-soft ring-1 ring-ink/5",
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}

function TypingDots() {
  return (
    <span className="flex gap-1 py-1.5" aria-label="...">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-2 rounded-full bg-teal"
          animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

/** Oddiy formatlash: **qalin**, "- " ro'yxat va qator ko'chirish. */
function FormattedText({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    );
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const bullet = /^\s*[-•*]\s+/.test(line);
        if (!line.trim()) return <span key={i} className="block h-2" />;
        return (
          <span key={i} className={cn("block", bullet && "relative pl-4")}>
            {bullet && <span className="absolute left-0 text-teal-700">•</span>}
            {bold(bullet ? line.replace(/^\s*[-•*]\s+/, "") : line)}
          </span>
        );
      })}
    </>
  );
}

/** Quyoshcha — maslahatchi avatari */
function Mascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="20" fill="#FF9F1C" />
      <circle cx="24" cy="25" r="14" fill="#FFC15E" />
      <circle cx="19" cy="23" r="2.2" fill="#1E293B" />
      <circle cx="29" cy="23" r="2.2" fill="#1E293B" />
      <circle cx="19.7" cy="22.3" r=".7" fill="#fff" />
      <circle cx="29.7" cy="22.3" r=".7" fill="#fff" />
      <path d="M18.5 28.5c3 3.5 8 3.5 11 0" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="15.5" cy="27.5" r="2" fill="#FF6B8B" opacity=".6" />
      <circle cx="32.5" cy="27.5" r="2" fill="#FF6B8B" opacity=".6" />
      <path d="M24 2v5M24 41v5" stroke="#FFD58A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
