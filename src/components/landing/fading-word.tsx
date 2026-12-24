"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";

const DAYS = 30;
const MAX_REVIEWS = 6;
const WORDS = [
  { term: "¡Hola!", lang: "es" },
  { term: "안녕", lang: "ko" },
  { term: "你好", lang: "zh" },
  { term: "またね", lang: "ja" },
];

// The forgetting curve FSRS uses, with made-up starting numbers: recall is 90%
// once `strength` days have passed, and a review adds more strength the closer
// the word was to being forgotten.
const recall = (days: number, strength: number) => Math.pow(1 + (19 / 81) * (days / strength), -0.5);

function recallOn(day: number, reviews: number[]) {
  let start = 0;
  let strength = 1;
  for (const r of reviews) {
    if (r > day) break;
    strength *= 2 + 8 * (1 - recall(r - start, strength));
    start = r;
  }
  return recall(day - start, strength);
}

/** SVG path on a 100 x 100 stage, top is 100%. */
function curve(reviews: number[]) {
  let d = `M0 ${(100 - recallOn(0, reviews) * 100).toFixed(2)}`;
  const stops = [...reviews, DAYS];
  let from = 0;
  for (const to of stops) {
    const past = reviews.filter((r) => r <= from);
    for (let i = 1; i <= 24; i++) {
      const day = from + ((to - from) * i) / 24;
      // just before a review, the word is still at its faded strength
      const p = recallOn(day, day === to ? past : reviews);
      d += `L${((day / DAYS) * 100).toFixed(2)} ${(100 - p * 100).toFixed(2)}`;
    }
    d += `L${((to / DAYS) * 100).toFixed(2)} ${(100 - recallOn(to, reviews) * 100).toFixed(2)}`;
    from = to;
  }
  return d;
}

const NEVER = curve([]);
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Drag through a month and watch a word fade; review it and it fades more slowly. */
export function FadingWord() {
  const [day, setDay] = useState(6);
  const [reviews, setReviews] = useState<number[]>([]);
  const [word, setWord] = useState(0);
  const now = recallOn(day, reviews);
  const last = reviews.at(-1) ?? 0;
  const canReview = day > last && reviews.length < MAX_REVIEWS;
  const end = recallOn(DAYS, reviews);

  const restart = () => {
    setReviews([]);
    setDay(6);
    setWord((w) => (w + 1) % WORDS.length);
  };

  return (
    <div className="rounded-[2rem] bg-cream p-4 text-ink sm:p-6">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="relative grid h-28 flex-1 place-items-center overflow-hidden rounded-3xl bg-candy sm:h-36">
          <span
            lang={WORDS[word].lang}
            className="font-display text-5xl leading-none transition-[opacity,filter] duration-150 sm:text-7xl"
            style={{ opacity: Math.max(0.12, (now - 0.2) / 0.8), filter: `blur(${((1 - now) * 6).toFixed(1)}px)` }}
          >
            {WORDS[word].term}
          </span>
        </div>
        <p className="w-28 shrink-0 sm:w-36" aria-live="polite">
          <span className="font-display block text-6xl leading-none tabular-nums sm:text-7xl">{pct(now)}</span>
          <span className="mt-1 block text-sm font-bold leading-snug">chance you still know it on day {day}</span>
        </p>
      </div>

      <div className="mt-6 pl-10">
        <div className="relative h-40 rounded-xl has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink sm:h-48">
          {[100, 50, 0].map((v) => (
            <span key={v} aria-hidden className="absolute inset-x-0 border-t border-slate-200" style={{ top: `${100 - v}%` }}>
              <span className="absolute -left-10 -top-2 w-8 text-right text-xs font-semibold leading-none text-slate-600">{v}%</span>
            </span>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
            {reviews.length > 0 && <path d={NEVER} stroke="#a08e6c" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />}
            <path d={curve(reviews)} stroke="#cf2f04" strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {reviews.map((r) => (
            <span key={r} aria-hidden className="absolute top-0 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-leaf ring-2 ring-cream" style={{ left: `${(r / DAYS) * 100}%` }} />
          ))}
          <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink transition-[left] duration-100" style={{ left: `${(day / DAYS) * 100}%` }}>
            <span className="absolute left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-cream transition-[top] duration-100" style={{ top: `${100 - now * 100}%` }} />
          </span>
          {reviews.length > 0 && (
            <span aria-hidden className="absolute right-0 bg-cream py-0.5 pl-1.5 text-xs font-semibold leading-none text-slate-600" style={{ top: `calc(${100 - recallOn(DAYS, []) * 100}% + 0.4rem)` }}>
              never reviewed
            </span>
          )}
          <input
            type="range"
            min={0}
            max={DAYS}
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
            aria-label="Day"
            aria-valuetext={`Day ${day}, ${pct(now)} chance of remembering`}
            className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
          />
        </div>
        <div aria-hidden className="mt-2 flex justify-between text-xs font-semibold text-slate-600">
          <span>Day 0</span>
          <span>10</span>
          <span>20</span>
          <span>30</span>
        </div>
      </div>

      <p className="mt-4 min-h-12 text-balance text-center font-bold leading-snug" aria-live="polite">
        {reviews.length === 0
          ? "Drag across the chart to move through the month."
          : `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"} in, day 30 looks like ${pct(end)}. Without any, ${pct(recallOn(DAYS, []))}.`}
      </p>
      <div className="mt-3 flex gap-3">
        <button
          type="button"
          disabled={!canReview}
          onClick={() => setReviews((r) => [...r, day])}
          className={cn(buttonVariants({ variant: "dark", size: "xl" }), "flex-1 px-4")}
        >
          <Sparkles className="size-5" />
          {reviews.length >= MAX_REVIEWS ? "That one’s stuck" : canReview ? `Review on day ${day}` : "Move forward first"}
        </button>
        <button type="button" onClick={restart} aria-label="Start again with another word" className={buttonVariants({ variant: "secondary", size: "xl", className: "w-14 shrink-0 px-0" })}>
          <RotateCcw className="size-5" />
        </button>
      </div>
      <p className="mt-4 text-center text-xs font-medium text-slate-600">A simplified picture. In the app, timing is worked out for each word from your own answers.</p>
    </div>
  );
}
