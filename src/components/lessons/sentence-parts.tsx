"use client";

import { useState } from "react";
import { wordGroups } from "@/lib/lessons/parts";
import type { KeySentence } from "@/lib/lessons/types";
import { useProgress } from "@/lib/progress/provider";
import { cn } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { ScriptText } from "../script-text";
import { useLanguage } from "../language-context";

/** A sentence with its grammar written on top. Every piece can be tapped to see what it does. */
export function SentenceParts({ sentence }: { sentence: KeySentence }) {
  const { code, has_romanization } = useLanguage();
  const { settings } = useProgress();
  const { parts } = sentence;
  const [open, setOpen] = useState(() => Math.max(0, parts.findIndex((p) => p.grammar)));
  const part = parts[open];
  const roman = has_romanization && settings.romanization !== "never";
  return (
    <div className="rounded-[2rem] bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-stretch justify-center gap-x-3 gap-y-3">
        {wordGroups(sentence.text, parts).map((group) => (
          <span key={group[0]} className="flex max-w-full items-stretch gap-0.5">
            {group.map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={open === i}
                onClick={() => setOpen(i)}
                className={cn(
                  "flex min-w-11 flex-col items-center justify-end gap-1 rounded-xl border-2 px-2 pb-1.5 pt-2 text-center text-ink transition",
                  parts[i].grammar ? "bg-lemon" : "bg-canvas",
                  open === i ? "border-ink" : "border-transparent hover:border-ink/40",
                )}
              >
                <span className="max-w-24 text-balance text-xs font-semibold leading-tight">{parts[i].means}</span>
                <span lang={code} className="font-kr whitespace-nowrap text-2xl font-black leading-tight sm:text-3xl"><ScriptText text={parts[i].t} pinyin={roman} /></span>
              </button>
            ))}
          </span>
        ))}
      </div>
      <div aria-live="polite" className="mt-4 rounded-2xl bg-lemon/40 p-3.5 text-sm leading-relaxed text-ink">
        <b lang={code} className="font-kr text-base"><ScriptText text={part.t} /></b> <b>{part.means}</b>
        {part.note && <p className="font-kr mt-1">{part.note}</p>}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p lang={code} className="font-kr text-lg font-bold leading-snug text-ink"><ScriptText text={sentence.text} /></p>
          {roman && sentence.roman && <p className="mt-0.5 text-sm italic text-slate-600">{sentence.roman}</p>}
          <p className="mt-0.5 text-sm text-slate-700">{sentence.translation}</p>
        </div>
        <AudioButton text={sentence.text} />
      </div>
    </div>
  );
}
