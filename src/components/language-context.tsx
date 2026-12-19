"use client";

import { createContext, useContext, useEffect } from "react";
import type { Language } from "@/lib/types";

const LanguageContext = createContext<Language | null>(null);

export const LAST_LANG_KEY = "flashy:v1:last-lang";

export function LanguageProvider({ language, children }: { language: Language; children: React.ReactNode }) {
  useEffect(() => {
    try {
      localStorage.setItem(LAST_LANG_KEY, language.code);
    } catch {
      /* ignore */
    }
  }, [language.code]);
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): Language {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside <LanguageProvider>");
  return ctx;
}
