"use client";

import { Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { kanaSound, kanaToRomaji, moras } from "@/lib/japanese";
import { speak } from "@/lib/tts";
import { cn, shuffle } from "@/lib/utils";

interface Word {
  kana: string;
  meaning: string;
  picture: string;
  /** Kana that don't belong, to fill the tray up to six. */
  extra: string;
}

const WORDS: Word[] = [
  { kana: "すし", meaning: "sushi", picture: "🍣", extra: "ねかむの" },
  { kana: "ねこ", meaning: "cat", picture: "🐱", extra: "れにぬつ" },
  { kana: "さくら", meaning: "cherry blossom", picture: "🌸", extra: "きちろ" },
  { kana: "ラーメン", meaning: "ramen", picture: "🍜", extra: "ナソ" },
  { kana: "いぬ", meaning: "dog", picture: "🐶", extra: "りめこね" },
  { kana: "さかな", meaning: "fish", picture: "🐟", extra: "たきま" },
  { kana: "ゆき", meaning: "snow", picture: "⛄", extra: "さよめら" },
  { kana: "コーヒー", meaning: "coffee", picture: "☕", extra: "ユセ" },
  { kana: "たまご", meaning: "egg", picture: "🥚", extra: "なもこ" },
  { kana: "カメラ", meaning: "camera", picture: "📷", extra: "ヌフガ" },
  { kana: "きょうと", meaning: "Kyoto", picture: "⛩️", extra: "さまこ" },
  { kana: "ありがとう", meaning: "thank you", picture: "🙇", extra: "お" },
];

const PAINT = ["bg-candy", "bg-pop-sky", "bg-tangerine", "bg-leaf", "bg-pop-violet", "bg-cream"];
const tray = (w: Word) => [...moras(w.kana), ...Array.from(w.extra)];
// The first tray is fixed, so that the server and the browser draw the same one.
const FIRST_TRAY = ["か", "す", "ね", "の", "し", "む"];
const sound = (kana: string) => (kana === "ー" ? "longer" : kanaSound(kana));
const say = (word: string) => speak(word, { locale: "ja-JP", rate: 0.85 });

/** A picture, some kana tiles, and a word to put together. */
export function KanaBuilder() {
  const [at, setAt] = useState(0);
  const [tiles, setTiles] = useState(FIRST_TRAY);
  const [used, setUsed] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [found, setFound] = useState<string[]>([]);

  const word = WORDS[at];
  const parts = moras(word.kana);
  const done = used.length === parts.length;

  const tap = (i: number) => {
    if (done || used.includes(i)) return;
    if (tiles[i] !== parts[used.length]) {
      setWrong(i);
      return;
    }
    setWrong(null);
    setUsed([...used, i]);
    if (used.length + 1 === parts.length) {
      setFound((f) => (f.includes(word.kana) ? f : [word.kana, ...f]));
      say(word.kana);
    } else if (tiles[i] !== "ー") say(tiles[i]);
  };

  const next = () => {
    const to = (at + 1) % WORDS.length;
    setAt(to);
    setTiles(shuffle(tray(WORDS[to])));
    setUsed([]);
    setWrong(null);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className={cn("flex flex-col items-center gap-4 rounded-[1.8rem] p-5 transition-colors duration-300 sm:flex-row sm:gap-6 sm:p-6", done ? "bg-lemon" : "bg-cream/80")}>
        <motion.span key={word.kana} initial={{ scale: 0.6, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="text-7xl leading-none sm:text-8xl">
          {word.picture}
        </motion.span>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="font-display text-3xl uppercase leading-none sm:text-4xl">{word.meaning}</p>
          <div className="mt-3 flex justify-center gap-1.5 sm:justify-start" aria-live="polite" aria-label={`${used.length} of ${parts.length} kana placed`}>
            {parts.map((p, i) => (
              <span key={i} className={cn("grid h-14 min-w-12 place-items-center rounded-xl px-1 sm:h-16 sm:min-w-14", i < used.length ? "bg-ink text-cream" : "border-2 border-dashed border-ink/40")}>
                <AnimatePresence>
                  {i < used.length && (
                    <motion.span initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }} lang="ja" className="font-kr text-3xl font-black sm:text-4xl">
                      {p}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            ))}
          </div>
          <p className="mt-2 min-h-6 font-bold">{done && kanaToRomaji(word.kana)}</p>
        </div>
        {done && (
          <button type="button" onClick={() => say(word.kana)} aria-label={`Hear ${word.kana}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-cream transition hover:scale-105">
            <Volume2 className="size-5" />
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {tiles.map((kana, i) => {
          const gone = used.includes(i);
          const miss = wrong === i;
          return (
            <button
              key={`${at}-${i}`}
              type="button"
              onClick={() => tap(i)}
              onAnimationEnd={() => setWrong(null)}
              disabled={gone || done}
              className={cn(
                "flex h-24 flex-col items-center justify-center rounded-[1.4rem] text-ink transition enabled:hover:-rotate-3 enabled:hover:scale-105 disabled:opacity-30",
                PAINT[i % PAINT.length],
                miss && "animate-shake",
              )}
            >
              <span lang="ja" className="font-kr text-4xl font-black leading-none">
                {kana}
              </span>
              <span className="mt-1.5 text-xs font-bold">{sound(kana)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex justify-center">
        <button type="button" onClick={next} className="h-14 w-full max-w-sm rounded-full bg-ink text-base font-bold text-cream transition hover:bg-slate-700 active:scale-[0.98]">
          {done ? "Next word" : "Try another word"}
        </button>
      </div>
      <p className="mt-4 text-center text-sm font-bold">
        {found.length} of {WORDS.length} words built
      </p>
    </div>
  );
}
