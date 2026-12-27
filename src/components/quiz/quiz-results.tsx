"use client";

import { Check, Layers, RotateCcw, Sparkles, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import type { LessonLinks } from "@/lib/lessons/links";
import { spokenTerm } from "@/lib/study-text";
import type { Card } from "@/lib/types";
import { formatDuration, pluralize, scopeQuery } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { LessonThatHelps } from "../lessons/lesson-link";
import { StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Ring } from "../ui/primitives";

export interface QuizAnswer {
  card: Card;
  type: string;
  correct: boolean;
  chosen: Card;
}

/** After practice: how many words it made learned, or what it takes. */
export function LearnedNote({ learned }: { learned: number }) {
  return (
    <p className="mt-4 inline-block rounded-2xl bg-leaf px-4 py-2 text-sm font-bold text-ink">
      {learned > 0 ? `${pluralize(learned, "new word")} learned!` : "Get a new word right twice and it counts as learned."}
    </p>
  );
}

export function QuizResults({
  lang,
  answers,
  learned,
  durationMs,
  mode,
  scope,
  lessons,
  onRestart,
  exitHref,
}: {
  lang: string;
  answers: QuizAnswer[];
  /** Words that became learned in this quiz. */
  learned: number;
  durationMs: number;
  mode: string;
  scope: { topic?: string | null; level?: string | null };
  lessons: LessonLinks;
  onRestart: () => void;
  exitHref: string;
}) {
  const correct = answers.filter((a) => a.correct).length;
  const pct = answers.length ? Math.round((correct / answers.length) * 100) : 0;
  const mistakes = answers.filter((a) => !a.correct);
  const mistakeIds = [...new Set(mistakes.map((m) => m.card.id))];
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const headline = pct === 100 ? "Perfect score!" : pct >= 80 ? "Excellent!" : pct >= 60 ? "Good effort!" : "Keep practising!";

  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center text-center">
        <Ring
          value={correct}
          max={answers.length}
          size={132}
          stroke={12}
          barClass={pct >= 80 ? "stroke-leaf" : pct >= 60 ? "stroke-tangerine" : "stroke-tomato"}
        >
          <span className="font-display text-5xl leading-none text-ink">{pct}%</span>
          <span className="text-xs font-semibold text-slate-400">
            {correct}/{answers.length}
          </span>
        </Ring>
        <h1 className="mt-5 font-display uppercase text-ink text-5xl leading-[0.92] sm:text-6xl">{headline}</h1>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          {mistakes.length
            ? "Mistakes are useful: reviewing them now, while the memory is fresh, makes the correction stick."
            : "Retrieval practice like this is one of the strongest ways to cement vocabulary."}
        </p>
        {correct > 0 && <LearnedNote learned={learned} />}
      </motion.div>

      <div className="mt-8 grid grid-cols-3 gap-3">
        <StatTile label="Best streak" value={best} />
        <StatTile label="Time" value={formatDuration(durationMs)} />
        <StatTile label="XP earned" value={<span className="text-poppy">+{correct * 2}</span>} />
      </div>

      {mistakes.length > 0 && (
        <div className="mt-6">
          <h2 className="font-display uppercase text-ink text-2xl leading-none">Review your mistakes</h2>
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-card">
            {mistakes.map((m, i) => (
              <li key={`${m.card.id}-${i}`} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p>
                    <span lang={lang} className="font-kr text-lg font-bold text-ink">{m.card.term}</span>
                    <span className="ml-2 text-sm text-slate-600">{m.card.meaning}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-poppy">
                    <X className="size-3" /> You chose <span lang={lang} className="font-kr font-semibold">{m.chosen.term}</span> ({m.chosen.meaning})
                  </p>
                </div>
                <AudioButton text={spokenTerm(m.card, lang)} audioUrl={m.card.audio_url} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <LessonThatHelps cards={mistakes.map((m) => m.card)} links={lessons} />

      <div className="mt-8 grid gap-2 sm:grid-cols-2">
        {mistakeIds.length > 0 ? (
          <>
            <Link href={`/${lang}/study${scopeQuery({ ids: mistakeIds })}`} className={buttonVariants({ size: "lg" })}>
              <Layers className="size-4" /> Study mistakes
            </Link>
            <Link href={`/${lang}/quiz${scopeQuery({ ids: mistakeIds, type: mode })}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
              <RotateCcw className="size-4" /> Retry mistakes
            </Link>
          </>
        ) : (
          <Link href={`/${lang}/study${scopeQuery({ topic: scope.topic, level: scope.level })}`} className={buttonVariants({ size: "lg" })}>
            <Sparkles className="size-4" /> Continue with flashcards
          </Link>
        )}
        <button type="button" onClick={onRestart} className={buttonVariants({ size: "lg", variant: "outline" })}>
          <Check className="size-4" /> New quiz
        </button>
        <Link href={exitHref} className={buttonVariants({ size: "lg", variant: "ghost", className: mistakeIds.length > 0 ? "" : "sm:col-span-2" })}>
          Done
        </Link>
      </div>
    </div>
  );
}
