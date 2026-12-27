"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { signSides, signTextSize } from "@/lib/signs";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { CREAM, LEAF } from "../art/kit";

export interface SignWord {
  term: string;
  romanization?: string;
  meaning: string;
}

export interface SignFriend {
  /** The language, as learners call it. */
  name: string;
  locale: string;
  art: React.ReactNode;
  words: SignWord[];
  paws: string;
  /** Our own octopus, whose sign is about the page and not a word to learn. */
  host?: boolean;
}

// All sizes below are shares of a friend's own width (cqw), so the drawing is the same on a phone and a wide screen.
const WOOD = "#f0c78a";
const GRAIN = "#d79c55";
const POST = "#b5793a";

const PLANK = "M7 9C40 3 74 8 104 5c30-3 52 2 80-1 4 5 1 9 0 13l-9 5 12 6c3 9 1 16 1 22l-10 5 9 7c1 7 0 12-3 17-32 4-60-1-92 2-30 2-58 0-86-1-3-6-2-11-2-16l10-6-11-6C1 42 2 35 3 29l11-6-9-5c0-3 0-6 2-9Z";

function Plank({ painted = false }: { painted?: boolean }) {
  return (
    <svg viewBox="0 0 190 86" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
      <path d={PLANK} transform="translate(0 4)" fill={POST} />
      <path d={PLANK} fill={painted ? CREAM : WOOD} />
      <path d="M22 15c20-3 34 1 52-1M146 74c10 1 18-1 28 0M150 13c10 1 14 0 22 0M14 71c12 2 20 0 28 1" stroke={painted ? "#ead7a6" : GRAIN} strokeWidth="3" strokeLinecap="round" />
      <circle cx="95" cy="10" r="2.6" fill={POST} />
    </svg>
  );
}

function Friend({ friend, turns, onTurn }: { friend: SignFriend; turns: number; onTurn: () => void }) {
  const { word, meaning, showsMeaning } = signSides(turns, friend.words.length);
  const front = friend.words[word];
  const back = friend.words[meaning];
  const under = back.romanization ?? `in ${friend.name}`;
  const face = "absolute inset-0 flex flex-col items-center justify-center text-ink [backface-visibility:hidden]";
  // The octopus is as pink as the poster, so it is cut out in cream, paws too.
  const edge = friend.host ? { stroke: CREAM, strokeWidth: 4 } : {};
  // Two names for the same movement: changing the name is what starts it again.
  const move = turns ? (turns % 2 ? "a" : "b") : undefined;
  return (
    <button
      type="button"
      onClick={onTurn}
      aria-label={
        friend.host
          ? `${friend.name}: ${showsMeaning ? back.meaning : front.term} Turn the sign`
          : showsMeaning
            ? `${back.term} is ${friend.name} for ${back.meaning} Show the next word`
            : `${front.term}, a ${friend.name} word. Turn the sign to see what it means`
      }
      className="mascot group relative block h-[92cqw] w-full cursor-pointer touch-manipulation select-none rounded-3xl"
    >
      {/* sign and post turn as one, around the post */}
      <span className="absolute left-[21cqw] top-0 block h-[92cqw] w-[79cqw] origin-bottom transition-transform duration-300 [perspective:900px] [perspective-origin:50%_15%] group-hover:rotate-2">
        <motion.span className="absolute inset-0 block [transform-style:preserve-3d]" initial={false} animate={{ rotateY: turns * 180 }} transition={{ type: "spring", stiffness: 62, damping: 9.5, delay: 0.14 }}>
          <svg viewBox="0 0 190 221" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
            <path d="M90 60c2 40-1 80 1 120 0 14-2 28-1 41h11c1-40-2-80 0-120 1-14-1-28 0-41Z" fill={POST} />
            <path d="M98 120c8-3 12-9 15-17" stroke={POST} strokeWidth="6" strokeLinecap="round" />
            <path transform="translate(0 -8)" d="M112 113c-6-13 1-22 14-26 5 13 0 24-14 26ZM113 113c10-8 21-6 28 4-9 8-21 7-28-4Z" fill={LEAF} />
          </svg>
          <span className="absolute inset-x-0 top-0 block h-[36cqw] [transform-style:preserve-3d]">
            <span className={cn(face, "[transform:translateZ(1px)]")}>
              <Plank />
              <span lang={friend.locale} className="font-display relative whitespace-nowrap leading-none" style={{ fontSize: `${signTextSize(front.term)}cqw` }}>
                {front.term}
              </span>
              <span className="relative mt-[1.5cqw] text-[max(11px,5.6cqw)] font-bold leading-none">{friend.name}</span>
            </span>
            <span className={cn(face, "[transform:rotateY(180deg)_translateZ(1px)]")}>
              <Plank painted />
              <span className="font-display relative whitespace-nowrap uppercase leading-none" style={{ fontSize: `${signTextSize(back.meaning)}cqw` }}>
                {back.meaning}
              </span>
              <span className="relative mt-[1.5cqw] whitespace-nowrap font-bold leading-none" style={{ fontSize: `min(max(11px, 5.6cqw), ${120 / under.length}cqw)` }}>
                {under}
              </span>
            </span>
          </span>
        </motion.span>
      </span>

      <span className="mascot-hop absolute inset-0 block" data-move={move}>
        <span className={cn("mascot-breathe absolute block [&>svg]:w-full", friend.host ? "die-cut left-[3cqw] top-[41cqw] w-[52cqw]" : "left-[1cqw] top-[40cqw] w-[56cqw]")}>{friend.art}</span>
        <svg viewBox="0 0 240 221" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
          <ellipse className="mascot-wave" data-move={move} cx="8" cy="196" rx="13" ry="12" fill={friend.paws} {...edge} />
          {/* the paw that turns the post */}
          <ellipse cx="146" cy="172" rx="14" ry="12.500" fill={friend.paws} {...edge} />
          <path d="M141 164v6M148 163.500v6" stroke="#1c1210" strokeOpacity=".28" strokeWidth="2.500" strokeLinecap="round" />
        </svg>
      </span>
    </button>
  );
}

// How low each one stands, from the outside in, to follow the hill.
const STEPS = ["md:translate-y-[9%]", "md:translate-y-[4%]", ""];

/** The mascots behind their hill, on both sides of `children` where there is room. A tap turns a sign, to show what the word means, and says the word. */
export function SignParade({ friends, children }: { friends: SignFriend[]; children: React.ReactNode }) {
  const [turns, setTurns] = useState<number[]>(() => friends.map(() => 0));
  const count = friends.length;

  const turn = (i: number) => {
    const { words, locale, host } = friends[i];
    const next = signSides(turns[i] + 1, words.length);
    const shown = words[next.showsMeaning ? next.meaning : next.word];
    speak(host && next.showsMeaning ? shown.meaning : shown.term, { locale, rate: 0.85 });
    setTurns((all) => all.map((n, at) => (at === i ? n + 1 : n)));
  };

  const half = Math.ceil(count / 2);
  const side = (from: number, to: number) => (
    <ul className="relative mx-auto flex w-full max-w-[36rem] justify-center gap-1">
      {friends.slice(from, to).map((f, at) => {
        const i = from + at;
        return (
          <li key={f.name} className={cn("min-w-0 max-w-48 flex-1", STEPS[from ? to - 1 - i : at])}>
            <div className="mascot-sprout @container" style={{ animationDelay: `${0.25 + i * 0.09}s`, "--blink": `${-i * 1.3}s` } as React.CSSProperties}>
              <Friend friend={f} turns={turns[i]} onTurn={() => turn(i)} />
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="relative mt-3 grid md:mt-6 md:grid-cols-2 md:px-6 xl:mt-20 xl:grid-cols-[minmax(0,1fr)_20rem_minmax(0,1fr)] xl:items-end xl:gap-x-4">
      <div aria-hidden className="absolute bottom-0 left-[-20%] hidden h-28 w-[75%] rounded-t-[50%] bg-pop-lime md:block" />
      <div className="relative z-20 px-5 md:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:self-start xl:px-0 xl:pt-5">{children}</div>
      <div className="relative mt-10 px-2 pb-2.5 md:mt-14 md:px-0 md:pb-[3.1rem] xl:col-start-1 xl:row-start-1 xl:mt-0">
        {side(0, half)}
        {/* on phones the two halves stand one behind the other, each with a hill */}
        <div aria-hidden className="pointer-events-none absolute -inset-x-[20%] bottom-0 h-5 rounded-t-[50%_100%] bg-pop-lime md:hidden" />
      </div>
      <div className="relative px-2 pb-10 max-md:bg-pop-lime max-md:pt-1 md:mt-14 md:px-0 md:pb-[3.1rem] xl:col-start-3 xl:row-start-1 xl:mt-0">{side(half, count)}</div>
      <div aria-hidden className="pointer-events-none absolute -inset-x-[12%] bottom-0 z-10 h-12 rounded-t-[50%_100%] bg-leaf md:h-[3.9rem]" />
    </div>
  );
}
