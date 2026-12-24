"use client";

import { ChevronDown, ChevronUp, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { decompose, romanizeSyllable } from "@/lib/hangul";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { pickWord, randomIndex, REACHABLE, REELS, SPIN_WORDS, syllableAt, type Reels } from "./spin-words";

const LABELS = ["first letter", "vowel", "last letter"] as const;
const PAINT = ["bg-tomato", "bg-leaf", "bg-tangerine"] as const;
const STOP_AT = [8, 13, 18]; // tick on which each reel lands
const say = (word: string) => speak(word, { locale: "ko-KR", rate: 0.85 });

/** Three reels of Hangul letters that always stack into one readable block. */
export function SyllableSpinner() {
  const [at, setAt] = useState<Reels>([0, 0, 0]);
  const [dir, setDir] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  const syllable = syllableAt(at);
  const meaning = SPIN_WORDS[syllable];
  const parts = decompose(syllable);

  const land = (word: string) => {
    if (!SPIN_WORDS[word]) return;
    setFound((f) => (f.includes(word) ? f : [word, ...f]));
    say(word);
  };

  const step = (reel: number, by: number) => {
    const next = [...at] as Reels;
    next[reel] = (next[reel] + by + REELS[reel].length) % REELS[reel].length;
    setDir(by);
    setAt(next);
    land(syllableAt(next));
  };

  const spin = () => {
    if (spinning) return;
    const target = pickWord(found, syllable);
    if (reduced) {
      setAt(target.at);
      land(target.word);
      return;
    }
    let tick = 0;
    setDir(1);
    setSpinning(true);
    timer.current = setInterval(() => {
      tick++;
      setAt(REELS.map((letters, r) => (tick >= STOP_AT[r] ? target.at[r] : randomIndex(letters.length))) as Reels);
      if (tick >= STOP_AT[2]) {
        if (timer.current) clearInterval(timer.current);
        setSpinning(false);
        land(target.word);
      }
    }, 75);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="grid grid-cols-[1fr_1fr_1fr_1.35fr] items-stretch gap-2 sm:gap-3">
        {REELS.map((letters, r) => {
          const letter = letters[at[r]];
          return (
            <div key={LABELS[r]} role="group" aria-label={LABELS[r]} className={cn("flex flex-col items-center rounded-[1.4rem] p-1.5 sm:rounded-[1.8rem] sm:p-2", PAINT[r])}>
              <button
                type="button"
                onClick={() => step(r, -1)}
                disabled={spinning}
                aria-label={`Previous ${LABELS[r]}`}
                className="grid h-9 w-full place-items-center rounded-full text-ink transition hover:bg-ink/10 disabled:opacity-40"
              >
                <ChevronUp className="size-5" strokeWidth={3} />
              </button>
              <div className="relative grid h-24 w-full place-items-center overflow-hidden rounded-2xl bg-cream sm:h-32">
                <AnimatePresence initial={false} custom={dir}>
                  <motion.span
                    key={letter || "none"}
                    custom={dir}
                    variants={{
                      enter: (d: number) => ({ y: `${d * 100}%` }),
                      rest: { y: "0%" },
                      leave: (d: number) => ({ y: `${d * -100}%` }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="leave"
                    transition={spinning ? { duration: 0.07, ease: "linear" } : { type: "spring", stiffness: 420, damping: 30 }}
                    className="font-kr absolute text-5xl font-black sm:text-7xl"
                  >
                    {letter || <span className="font-sans text-xs font-bold text-slate-500 sm:text-sm">none</span>}
                  </motion.span>
                </AnimatePresence>
              </div>
              <button
                type="button"
                onClick={() => step(r, 1)}
                disabled={spinning}
                aria-label={`Next ${LABELS[r]}`}
                className="grid h-9 w-full place-items-center rounded-full text-ink transition hover:bg-ink/10 disabled:opacity-40"
              >
                <ChevronDown className="size-5" strokeWidth={3} />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => say(syllable)}
          disabled={spinning}
          aria-label={`Hear ${syllable}`}
          className={cn(
            "group relative grid place-items-center rounded-[1.4rem] transition-colors duration-300 sm:rounded-[1.8rem]",
            meaning && !spinning ? "bg-lemon" : "bg-cream/70",
          )}
        >
          <motion.span
            key={spinning ? "spin" : syllable}
            initial={spinning ? false : { scale: 0.7, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 14 }}
            className="font-kr text-6xl font-black sm:text-8xl"
          >
            {syllable}
          </motion.span>
          <Volume2 className="absolute bottom-3 right-3 size-4 opacity-60 transition group-hover:opacity-100 sm:size-5" />
        </button>
      </div>

      <p className="mt-5 min-h-14 text-center" aria-live="polite">
        {spinning ? (
          <span className="font-display text-2xl uppercase">Spinning…</span>
        ) : meaning ? (
          <>
            <span className="font-display block text-3xl uppercase leading-none">{meaning}</span>
            <span className="mt-1 block text-sm font-semibold">{parts && romanizeSyllable(parts)}</span>
          </>
        ) : (
          <>
            <span className="font-display block text-3xl uppercase leading-none">You can read “{parts && romanizeSyllable(parts)}”</span>
            <span className="mt-1 block text-sm font-semibold">Not one of the hidden words. Keep turning.</span>
          </>
        )}
      </p>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={spin}
          disabled={spinning}
          className="h-14 w-full max-w-sm rounded-full bg-ink text-base font-bold text-cream transition hover:bg-slate-700 active:scale-[0.98] disabled:opacity-60"
        >
          {found.length ? "Spin again" : "Spin the letters"}
        </button>
      </div>

      <div className="mt-5 flex min-h-9 flex-wrap items-center justify-center gap-2">
        <span className="text-sm font-bold">
          {found.length} of {REACHABLE} words found
        </span>
        {found.slice(0, 10).map((w) => (
          <motion.button
            layout
            key={w}
            type="button"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            onClick={() => say(w)}
            aria-label={`${w}: ${SPIN_WORDS[w]}. Play the sound`}
            title={SPIN_WORDS[w]}
            className="font-kr grid size-9 place-items-center rounded-full bg-cream text-base font-black transition hover:bg-white"
          >
            {w}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
