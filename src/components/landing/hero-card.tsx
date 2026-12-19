"use client";

import { Check, Lightbulb, RotateCcw, Volume2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";

const DEMO = [
  { term: "비빔밥", rom: "bibimbap", ipa: "/pi.bim.bap̚/", meaning: "Mixed rice with vegetables", jamo: ["ㅂ", "ㅣ", "ㅂ", "ㅣ", "ㅁ", "ㅂ", "ㅏ", "ㅂ"], hint: "비비다 = to mix + 밥 = rice" },
  { term: "김밥", rom: "gimbap", ipa: "/kim.bap̚/", meaning: "Seaweed rice roll", jamo: ["ㄱ", "ㅣ", "ㅁ", "ㅂ", "ㅏ", "ㅂ"], hint: "김 = seaweed + 밥 = rice" },
  { term: "배고파", rom: "bae-go-pa", ipa: "/pɛ.ɡo.pʰa/", meaning: "I'm hungry", jamo: ["ㅂ", "ㅐ", "ㄱ", "ㅗ", "ㅍ", "ㅏ"], hint: "배 = stomach + 고프다 = empty" },
];

/** A playable sample card so visitors feel the loop before committing. */
export function HeroCard() {
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState<{ term: string; ok: boolean }[]>([]);
  const card = DEMO[i % DEMO.length];

  const answer = (ok: boolean) => {
    setDone((d) => [{ term: card.term, ok }, ...d].slice(0, 3));
    setRevealed(false);
    setI((n) => n + 1);
  };

  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-pink-200/60 via-brand-200/50 to-sky-200/50 blur-2xl" />
      <div className="surface p-5 shadow-lift">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-400">
          <span>Try it · {Math.min(done.length, 3)}/3</span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">TOPIK I</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12, rotate: -1 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, x: -40, rotate: -4 }}
            transition={{ duration: 0.22 }}
          >
            <div className="mb-3 flex justify-center gap-1.5">
              {card.jamo.map((j, k) => (
                <span key={k} className="font-kr grid size-7 place-items-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600">
                  {j}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="group relative w-full rounded-3xl bg-gradient-to-br from-pink-400 to-rose-500 px-6 py-10 text-center text-white shadow-[0_18px_40px_-18px_rgb(236_72_153/0.8)]"
            >
              <span className="font-kr block text-5xl font-black tracking-tight drop-shadow-sm">{card.term}</span>
              <span className="mt-2 block text-sm font-medium text-white/85">
                {card.rom} · {card.ipa}
              </span>
              {!revealed && <span className="mt-4 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Tap to reveal</span>}
            </button>
            <div className="mt-4 min-h-[76px] text-center">
              {revealed ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p className="text-xl font-extrabold text-ink">{card.meaning}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                    <Lightbulb className="size-3.5 text-amber-500" /> {card.hint}
                  </p>
                </motion.div>
              ) : (
                <p className="pt-3 text-sm text-slate-400">Say the meaning out loud first — then check.</p>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <button
            type="button"
            onClick={() => answer(false)}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-rose-50 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
          >
            <X className="size-4" /> Can&apos;t recall
          </button>
          <button
            type="button"
            aria-label={`Play ${card.term}`}
            onClick={() => speak(card.term, { locale: "ko-KR", rate: 0.9 })}
            className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-600 transition hover:bg-slate-200"
          >
            <Volume2 className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => answer(true)}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-emerald-50 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            <Check className="size-4" /> Got it
          </button>
        </div>
        {done.length > 0 && (
          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Done</span>
            {done.map((d, k) => (
              <span
                key={k}
                className={cn("font-kr rounded-lg px-2 py-0.5 text-xs font-bold", d.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600")}
              >
                {d.term}
              </span>
            ))}
            <button
              type="button"
              onClick={() => {
                setDone([]);
                setI(0);
                setRevealed(false);
              }}
              aria-label="Restart demo"
              className="ml-auto text-slate-400 hover:text-slate-600"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
