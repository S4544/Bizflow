"use client";

import { createContext, useContext, useMemo } from "react";
import { translate, type Messages } from "./index";

const Ctx = createContext<Messages>({});

export function I18nProvider({ messages, children }: { messages: Messages; children: React.ReactNode }) {
  return <Ctx.Provider value={messages}>{children}</Ctx.Provider>;
}

export function useT() {
  const messages = useContext(Ctx);
  return useMemo(() => (key: string, vars?: Record<string, string | number>) => translate(messages, key, vars), [messages]);
}
