"use client";

import { ArrowRight, Layers, RotateCcw } from "lucide-react";
import Link from "next/link";
import { builtText } from "@/lib/lessons/exercises";
import { passMark } from "@/lib/lessons/results";
import { spokenTerm } from "@/lib/study-text";
import type { Card } from "@/lib/types";
import { cn, formatDuration, pluralize, scopeQuery } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { useLanguage } from "../language-context";
import { LearnedNote } from "../quiz/quiz-results";
import { StatTile } from "../session-ui";
import { Button, buttonVariants } from "../ui/button";
import { Ring } from "../ui/primitives";
import type { TestAnswer } from "./lesson-player";

export function LessonResults({
  answers,
  learned,
  xp,
  durationMs,
  lesson,
  next,
  onRetest,
}: {
  answers: TestAnswer[];
  learned: number;
  xp: number;
  durationMs: number;
  /** Null after a checkpoint. */
  lesson: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  onRetest: () => void;
}) {
  const { code: lang } = useLanguage();
  const correct = answers.filter((a) => a.correct).length;
  const needed = passMark(answers.length);
  const passed = correct >= needed;
  const wrong = answers.filter((a) => !a.correct);
  const missed = wrong.map((a) => (a.exercise.kind === "choice" ? a.exercise.card : undefined)).filter((c): c is Card => !!c);
  const notes = wrong.flatMap(({ exercise: e }): { q: string; a: string; why?: string }[] =>
    e.kind === "build" ? [{ q: e.build.en, a: builtText(e.build, e.build.tiles, lang) }] : e.type === "written" ? [{ q: e.q!, a: e.options[e.answer].text, why: e.why }] : [],
  );
  const study = `/${lang}/study${scopeQuery({ ids: missed.map((c) => c.id), lesson: lesson?.slug })}`;

  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-8">
      <div className="flex flex-col items-center text-center">
        <Ring value={correct} max={answers.length} size={132} stroke={12} barClass={passed ? "stroke-leaf" : "stroke-tangerine"}>
          <span className="font-display text-5xl leading-none text-ink">
            {correct}/{answers.length}
          </span>
        </Ring>
        <h1 className="mt-5 font-display text-5xl uppercase leading-[0.92] text-ink sm:text-6xl">{passed ? (wrong.length ? "You passed!" : "Perfect!") : "Almost there"}</h1>
        <p className="mt-2 max-w-sm text-base leading-relaxed text-slate-700">
          {passed
            ? "The words you got right are now in your flashcards, so they come back before you forget them."
            : missed.length
              ? `You need ${needed} to pass. Practise the ${missed.length === 1 ? "word" : "words"} you missed, then take the test again.`
              : `You need ${needed} to pass. Look at the answers below, then take the test again.`}
        </p>
        <LearnedNote learned={learned} />
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <StatTile label="Time" value={formatDuration(durationMs)} />
        <StatTile label="XP earned" value={<span className="text-poppy">+{xp}</span>} />
      </div>

      {wrong.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-2xl uppercase leading-none text-ink">Look at these again</h2>
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-card">
            {missed.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <p className="min-w-0 flex-1">
                  <span lang={lang} className="font-kr text-lg font-bold text-ink">{c.term}</span>
                  <span className="ml-2 text-sm text-slate-600">{c.meaning}</span>
                </p>
                <AudioButton text={spokenTerm(c, lang)} audioUrl={c.audio_url} size="sm" />
              </li>
            ))}
            {notes.map((n) => (
              <li key={n.q} className="font-kr px-4 py-3 text-sm leading-relaxed text-slate-700">
                {n.q}
                <b className="block text-base text-ink">{n.a}</b>
                {n.why}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-2">
        {passed && next && (
          <Link href={`/${lang}/lessons/${next.slug}/start`} className={cn(buttonVariants({ size: "xl" }), "h-auto min-h-14 min-w-0 whitespace-normal py-3 text-left")}>
            <span className="min-w-0">Next: {next.title}</span> <ArrowRight className="size-4 shrink-0" />
          </Link>
        )}
        {missed.length > 0 && (
          <Link href={study} className={buttonVariants({ size: "xl", variant: passed ? "secondary" : "primary" })}>
            <Layers className="size-4" /> Practise {pluralize(missed.length, "missed word")}
          </Link>
        )}
        <Button size="lg" variant={!passed && !missed.length ? "primary" : "outline"} onClick={onRetest}>
          <RotateCcw className="size-4" /> Take the test again
        </Button>
        <Link href={`/${lang}/lessons`} className={buttonVariants({ size: "lg", variant: "ghost" })}>
          All lessons
        </Link>
      </div>
    </div>
  );
}
