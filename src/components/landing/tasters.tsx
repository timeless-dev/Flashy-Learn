"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { Taster } from "@/lib/lessons/taster";
import { speak } from "@/lib/tts";
import { useStoredString } from "@/lib/use-stored";
import { cn } from "@/lib/utils";
import { LAST_LANG_KEY } from "../language-context";

const TasterContext = createContext<{ tasters: Taster[]; current: Taster; pick: (code: string) => void } | null>(null);

/** Shares one language between the lesson and the games on the page: the one picked, else the visitor's last, else the first. */
export function Tasters({ tasters, children }: { tasters: Taster[]; children: React.ReactNode }) {
  const [picked, pick] = useState<string | null>(null);
  const last = useStoredString(LAST_LANG_KEY);
  const current = tasters.find((t) => t.code === picked) ?? tasters.find((t) => t.code === last) ?? tasters[0];
  const value = useMemo(() => ({ tasters, current, pick }), [tasters, current]);
  return <TasterContext value={value}>{children}</TasterContext>;
}

export function useTaster() {
  const value = useContext(TasterContext);
  if (!value) throw new Error("useTaster needs <Tasters> around it");
  return value;
}

export const sayIn = (t: Taster, text: string, audioUrl?: string | null) => speak(text, { locale: t.locale, rate: 0.85, audioUrl });

/** Which language the demo is in. */
export function TasterLanguages({ className }: { className?: string }) {
  const { tasters, current, pick } = useTaster();
  if (tasters.length < 2) return null;
  return (
    <div role="group" aria-label="Language to try" className={cn("flex flex-wrap gap-2", className)}>
      {tasters.map((t) => (
        <button
          key={t.code}
          type="button"
          aria-pressed={t === current}
          onClick={() => pick(t.code)}
          className={cn("h-11 rounded-full px-5 text-[15px] font-bold transition", t === current ? "bg-ink text-cream" : "bg-cream text-ink hover:bg-card")}
        >
          {t.name}
        </button>
      ))}
    </div>
  );
}
