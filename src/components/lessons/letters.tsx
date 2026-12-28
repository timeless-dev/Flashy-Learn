"use client";

import { useState } from "react";
import type { Letter } from "@/lib/lessons/types";
import { cn } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { useSay } from "./exercises";

export function LetterList({ letters }: { letters: Letter[] }) {
  const { code } = useLanguage();
  return (
    <ul className="grid gap-2.5">
      {letters.map((l) => (
        <li key={l.char} className="flex items-center gap-4 rounded-3xl bg-card p-4">
          <span lang={code} className="font-kr grid size-16 shrink-0 place-items-center rounded-2xl bg-lemon text-4xl font-black text-ink">{l.char}</span>
          <span className="min-w-0">
            <b className="block text-lg leading-snug text-ink">{l.sound}</b>
            <span className="font-kr mt-0.5 block text-sm leading-relaxed text-slate-700">{l.hint}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Blocks to tap and hear. */
export function SoundGrid({ sounds }: { sounds: string[] }) {
  const { code } = useLanguage();
  const say = useSay();
  const [heard, setHeard] = useState<string[]>([]);
  return (
    <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
      {sounds.map((s) => (
        <li key={s}>
          <button
            type="button"
            lang={code}
            aria-label={`Listen to ${s}`}
            onClick={() => {
              say.text(s);
              if (!heard.includes(s)) setHeard([...heard, s]);
            }}
            className={cn("font-kr h-16 w-full rounded-2xl border-2 text-3xl font-black text-ink transition hover:border-ink active:scale-95", heard.includes(s) ? "border-leaf bg-pop-emerald/25" : "border-transparent bg-card")}
          >
            {s}
          </button>
        </li>
      ))}
    </ul>
  );
}
