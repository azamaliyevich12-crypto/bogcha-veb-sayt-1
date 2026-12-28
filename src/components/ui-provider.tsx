"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { GroupView } from "@/lib/data";
import { EnrollmentModal } from "./enrollment-modal";
import { ChatWidget } from "./chat-widget";
import { SCROLL_KEY } from "./language-switcher";
import { SiteGuide } from "./site-guide";

type EnrollmentOptions = { type?: "ENROLLMENT" | "TOUR"; groupId?: string; notes?: string };

type UiContextValue = {
  openEnrollment: (options?: EnrollmentOptions) => void;
  openChat: (prompt?: string) => void;
};

const UiContext = createContext<UiContextValue | null>(null);

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi() UiProvider ichida ishlatilishi kerak");
  return ctx;
}

/** Ariza modali va AI chatni saytning istalgan joyidan ochish uchun. */
export function UiProvider({ groups, children }: { groups: GroupView[]; children: ReactNode }) {
  const [enrollment, setEnrollment] = useState<(EnrollmentOptions & { key: number }) | null>(null);
  const [chat, setChat] = useState<{ open: boolean; prompt?: string; key: number }>({ open: false, key: 0 });

  const openEnrollment = useCallback((options: EnrollmentOptions = {}) => {
    setEnrollment({ ...options, key: Date.now() });
  }, []);
  const openChat = useCallback((prompt?: string) => {
    setChat({ open: true, prompt, key: Date.now() });
  }, []);

  // Til almashtirilgandan keyin oldingi skroll joyini tiklash
  useEffect(() => {
    const saved = sessionStorage.getItem(SCROLL_KEY);
    if (saved === null) return;
    sessionStorage.removeItem(SCROLL_KEY);
    requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: "instant" }));
  }, []);

  const value = useMemo(() => ({ openEnrollment, openChat }), [openEnrollment, openChat]);

  return (
    <UiContext.Provider value={value}>
      {children}
      <EnrollmentModal
        key={enrollment?.key ?? "closed"}
        open={enrollment !== null}
        initialType={enrollment?.type}
        initialGroupId={enrollment?.groupId}
        initialNotes={enrollment?.notes}
        groups={groups}
        onClose={() => setEnrollment(null)}
      />
      <ChatWidget
        open={chat.open}
        pendingPrompt={chat.prompt}
        promptKey={chat.key}
        onOpenChange={(open) => setChat((c) => ({ ...c, open, prompt: open ? c.prompt : undefined }))}
        onEnroll={() => openEnrollment()}
      />
      <SiteGuide />
    </UiContext.Provider>
  );
}
