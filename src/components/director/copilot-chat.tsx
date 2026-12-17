"use client";

import { Bot, Send, Sparkles, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

/** Boshliqning AI biznes maslahatchisi (PRD 3.3, 2-qism) */
export function CopilotChat({ aiEnabled }: { aiEnabled: boolean }) {
  const t = useTranslations("director.copilot");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const examples = [t("example1"), t("example2"), t("example3"), t("example4")];

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || loading) return;
    const history: Message[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/director/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12) }),
      });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let answer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += value;
        setMessages([...history, { role: "assistant", content: answer }]);
      }
      if (!answer.trim()) throw new Error("empty");
    } catch {
      setError(true);
      setMessages(history);
    }
    setLoading(false);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(input);
  }

  return (
    <div className="flex flex-col">
      <p className="mb-3 text-xs text-slate-500">{aiEnabled ? t("modeAi") : t("modeFallback")}</p>
      <div ref={listRef} className="max-h-[420px] min-h-40 space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-3" aria-live="polite">
        {messages.length === 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => ask(ex)}
                className="flex cursor-pointer items-start gap-2 rounded-xl bg-white p-3 text-left text-sm text-slate-700 ring-1 ring-slate-200 transition hover:ring-teal-400"
              >
                <Sparkles className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden />
                {ex}
              </button>
            ))}
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full",
                  m.role === "user" ? "bg-ink text-white" : "bg-teal-100 text-teal-800",
                )}
                aria-hidden
              >
                {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
              </span>
              <p
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line",
                  m.role === "user" ? "bg-ink text-white" : "bg-white text-slate-800 ring-1 ring-slate-200",
                )}
              >
                <span className="sr-only">{m.role === "user" ? t("you") : t("assistant")}: </span>
                {m.content || <span className="inline-block animate-pulse text-slate-400">{t("thinking")}</span>}
              </p>
            </div>
          ))
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-berry-700">
          {t("error")}
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-3 flex gap-2">
        <label htmlFor="copilot-input" className="sr-only">
          {t("placeholder")}
        </label>
        <input
          id="copilot-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder={t("placeholder")}
          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-[15px] outline-none focus:border-sky focus:ring-3 focus:ring-sky/20"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-teal-700 text-white hover:bg-teal-700/90 disabled:opacity-50"
          aria-label={t("send")}
        >
          <Send className="size-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
