"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Joriy yil faqat brauzerda hisoblanadi (statik HTML eskirib qolmasligi uchun). */
export function CurrentYear() {
  const year = useSyncExternalStore(subscribe, () => new Date().getFullYear(), () => null);
  return <>{year ?? ""}</>;
}
