"use client";

import { Volume2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";

interface Pair {
  left: string;
  right: string;
  article: "der" | "die" | "das";
  word: string;
  meaning: string;
  literal: string;
  picture: string;
}

// Within a round no other two halves make a word.
const ROUNDS: Pair[][] = [
  [
    { left: "Hand", right: "Schuh", article: "der", word: "Handschuh", meaning: "glove", literal: "hand + shoe", picture: "🧤" },
    { left: "Schild", right: "Kröte", article: "die", word: "Schildkröte", meaning: "turtle", literal: "shield + toad", picture: "🐢" },
    { left: "Kühl", right: "Schrank", article: "der", word: "Kühlschrank", meaning: "fridge", literal: "cool + cupboard", picture: "🧊" },
    { left: "Wasch", right: "Bär", article: "der", word: "Waschbär", meaning: "raccoon", literal: "wash + bear", picture: "🦝" },
  ],
  [
    { left: "Flug", right: "Zeug", article: "das", word: "Flugzeug", meaning: "plane", literal: "flight + stuff", picture: "✈️" },
    { left: "Stink", right: "Tier", article: "das", word: "Stinktier", meaning: "skunk", literal: "stink + animal", picture: "🦨" },
    { left: "Zahn", right: "Arzt", article: "der", word: "Zahnarzt", meaning: "dentist", literal: "tooth + doctor", picture: "🦷" },
    { left: "Staub", right: "Sauger", article: "der", word: "Staubsauger", meaning: "vacuum cleaner", literal: "dust + sucker", picture: "🧹" },
  ],
  [
    { left: "Regen", right: "Schirm", article: "der", word: "Regenschirm", meaning: "umbrella", literal: "rain + screen", picture: "☔" },
    { left: "Glüh", right: "Birne", article: "die", word: "Glühbirne", meaning: "light bulb", literal: "glow + pear", picture: "💡" },
    { left: "Faul", right: "Tier", article: "das", word: "Faultier", meaning: "sloth", literal: "lazy + animal", picture: "🦥" },
    { left: "Kranken", right: "Haus", article: "das", word: "Krankenhaus", meaning: "hospital", literal: "sick people + house", picture: "🏥" },
  ],
];
/** The order of the right-hand halves, so that they never sit next to their partner. */
const RIGHT = [2, 3, 1, 0];
const ARTICLE = { der: "bg-pop-sky", die: "bg-pop-rose", das: "bg-pop-emerald" };
const say = (p: Pair) => speak(`${p.article} ${p.word}`, { locale: "de-DE", rate: 0.85 });

/** Pick two halves. If they belong together, they snap into one long word. */
export function WordSnapper() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [made, setMade] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);

  const pairs = ROUNDS[round];
  const last = made.length ? pairs[made[made.length - 1]] : null;
  const done = made.length === pairs.length;

  const join = (right: number) => {
    if (picked === null) return;
    if (picked !== right) {
      setWrong(right);
      return;
    }
    setMade([...made, right]);
    setPicked(null);
    setWrong(null);
    say(pairs[right]);
  };

  const half = "h-16 w-full px-2 text-lg font-black transition sm:h-20 sm:text-2xl disabled:opacity-25";

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:gap-x-8 sm:gap-y-3">
        {pairs.map((_, row) => {
          const l = row;
          const r = RIGHT[row];
          return [
            <button
              key={`${round}-l${l}`}
              type="button"
              lang="de"
              aria-pressed={picked === l}
              disabled={made.includes(l)}
              onClick={() => {
                setPicked(picked === l ? null : l);
                setWrong(null);
              }}
              className={cn(half, "rounded-l-[1.6rem] rounded-r-lg", picked === l ? "translate-x-1.5 bg-ink text-cream" : "bg-lemon enabled:hover:translate-x-1")}
            >
              {pairs[l].left}
            </button>,
            <button
              key={`${round}-r${r}`}
              type="button"
              lang="de"
              disabled={made.includes(r)}
              onClick={() => join(r)}
              onAnimationEnd={() => setWrong(null)}
              className={cn(half, "rounded-l-lg rounded-r-[1.6rem] bg-tangerine enabled:hover:-translate-x-1", picked === null && "enabled:opacity-80", wrong === r && "animate-shake")}
            >
              {pairs[r].right}
            </button>,
          ];
        })}
      </div>

      <div className={cn("mt-4 flex min-h-40 items-center justify-center gap-4 rounded-[1.8rem] p-5 transition-colors duration-300 sm:gap-6", last ? "bg-cream" : "bg-cream/60")} aria-live="polite">
        {last ? (
          <>
            <motion.span key={last.word} initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 12 }} className="text-6xl leading-none sm:text-8xl">
              {last.picture}
            </motion.span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xl font-black leading-tight sm:text-4xl" lang="de">
                <span className={cn("rounded-full px-2.5 py-0.5 text-lg sm:text-2xl", ARTICLE[last.article])}>{last.article}</span>
                <motion.span key={last.word} initial={{ letterSpacing: "0.18em", opacity: 0.4 }} animate={{ letterSpacing: "0em", opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
                  {last.word}
                </motion.span>
              </p>
              <p className="font-display mt-2 text-2xl uppercase leading-none sm:text-3xl">{last.meaning}</p>
              <p className="mt-1 text-sm font-semibold">{last.literal}</p>
            </div>
            <button type="button" onClick={() => say(last)} aria-label={`Hear ${last.article} ${last.word}`} className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-ink text-cream transition hover:scale-105">
              <Volume2 className="size-5" />
            </button>
          </>
        ) : (
          <p className="max-w-sm text-balance text-center font-semibold">Tap a yellow half, then the orange half that finishes it. Try Hand and Schuh.</p>
        )}
      </div>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => {
            setRound((round + 1) % ROUNDS.length);
            setPicked(null);
            setMade([]);
            setWrong(null);
          }}
          className="h-14 w-full max-w-sm rounded-full bg-ink text-base font-bold text-cream transition hover:bg-slate-700 active:scale-[0.98]"
        >
          {done ? "Four more words" : "Other words"}
        </button>
      </div>
      <p className="mt-4 text-center text-sm font-bold">
        {made.length} of {pairs.length} words snapped together
      </p>
    </div>
  );
}
