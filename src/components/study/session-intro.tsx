"use client";

import { ArrowRight, BookOpen } from "lucide-react";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import type { SessionWords } from "@/lib/session-words";
import { spokenTerm } from "@/lib/study-text";
import type { Card } from "@/lib/types";
import { pluralize } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { readingOf } from "../card-bits";
import { useLanguage } from "../language-context";
import { Button } from "../ui/button";

const COPY = {
  cards: { before: "before the cards ask you", known: "to review" },
  quiz: { before: "before the quiz asks you", known: "you've met" },
  match: { before: "before you match them", known: "you've met" },
  game: { before: "before you play", known: "you've met" },
};

/** Before cards, a quiz or a game: look through its words first, or go straight in. Nothing here counts as practice. */
export function SessionIntro({ fresh, known, activity, onStart, children }: SessionWords & { activity: keyof typeof COPY; onStart: () => void; /** Choices to make before starting. */ children?: React.ReactNode }) {
  const copy = COPY[activity];
  const [open, setOpen] = useState(false);
  const total = fresh.length + known.length;

  if (!open) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 pb-24 pt-8 text-center">
        <h1 className="font-display text-5xl uppercase leading-[0.92] text-ink sm:text-6xl">
          {pluralize(total, "word")} {total === 1 ? "is" : "are"} waiting
        </h1>
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm font-bold text-ink">
          {fresh.length > 0 && <span className="rounded-full bg-pop-sky px-3.5 py-2">{fresh.length} new</span>}
          {known.length > 0 && <span className="rounded-full bg-leaf px-3.5 py-2">{known.length} {copy.known}</span>}
        </div>
        {children}
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
          Want to see {total === 1 ? "it" : "them"} {copy.before}? Take as long as you like. It doesn&apos;t change your progress.
        </p>
        <div className="mt-8 grid w-full gap-2">
          <Button size="xl" onClick={() => { setOpen(true); window.scrollTo(0, 0); }}>
            <BookOpen className="size-5" /> See the {total === 1 ? "word" : "words"} first
          </Button>
          <Button size="xl" variant="outline" onClick={onStart}>
            {activity === "match" ? "Start matching" : `Go straight to the ${activity}`} <ArrowRight className="size-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-32 pt-4">
        <h1 className="text-center font-display text-4xl uppercase leading-none text-ink sm:text-5xl">Words in this {activity === "cards" ? "session" : activity}</h1>
        <p className="mt-2 text-center text-sm text-slate-600">Listen, say each one out loud, then start when you&apos;re ready.</p>
        {fresh.length > 0 && <Words title="New" cards={fresh} />}
        {known.length > 0 && <Words title="You've met these" cards={known} />}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <div className="mx-auto max-w-xl px-4">
          <Button size="xl" className="w-full" onClick={onStart}>
            Start the {activity} <ArrowRight className="size-5" />
          </Button>
        </div>
      </div>
    </>
  );
}

function Words({ title, cards }: { title: string; cards: Card[] }) {
  const { code, has_romanization } = useLanguage();
  const { settings } = useProgress();
  // Languages in Latin letters keep a word's other forms in this field ("die Hunde"): always worth showing here.
  const roman = !has_romanization || settings.romanization !== "never";
  return (
    <section className="mt-6">
      <h2 className="font-display text-2xl uppercase leading-none text-ink">{title}</h2>
      <ul className="mt-3 divide-y divide-slate-100 rounded-3xl bg-card">
        {cards.map((c) => {
          const kana = code === "ja" && c.pronunciation !== c.term ? readingOf(c, code) : null;
          return (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span lang={code} className="font-kr text-xl font-bold text-ink">{c.term}</span>
                  {roman && kana && <span lang={code} className="font-kr text-sm text-slate-600">{kana}</span>}
                  {roman && c.romanization && <span lang={has_romanization ? undefined : code} className="text-sm text-slate-600">{c.romanization}</span>}
                </p>
                <p className="mt-0.5 text-sm text-slate-700">{c.meaning}</p>
              </div>
              <AudioButton text={spokenTerm(c, code)} audioUrl={c.audio_url} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
