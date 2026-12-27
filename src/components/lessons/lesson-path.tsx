"use client";

import { ArrowRight, Check, Flag } from "lucide-react";
import Link from "next/link";
import { CHECKPOINT_EVERY, type LessonRef } from "@/lib/lessons/links";
import { checkpointMode, lessonMode } from "@/lib/lessons/results";
import { useLessonResults } from "@/lib/progress/hooks";
import { cn } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { buttonVariants } from "../ui/button";
import { ProgressBar } from "../ui/primitives";

/** All lessons in order, with the ones already passed. Nothing is locked. */
export function LessonPath({ lessons }: { lessons: LessonRef[] }) {
  const { code } = useLanguage();
  const { results, loading } = useLessonResults(code);
  const passed = (l: LessonRef) => !!results.get(lessonMode(l.slug))?.passed;
  const upNext = loading ? null : lessons.find((l) => !passed(l));
  const count = lessons.filter(passed).length;

  return (
    <div>
      <div className="surface mb-5 flex items-center gap-4 p-4">
        <p className="shrink-0 text-sm font-bold text-ink">
          {count} of {lessons.length} passed
        </p>
        <ProgressBar value={count} max={lessons.length} className="h-3" barClassName="bg-leaf" />
      </div>
      <ol className="grid gap-3">
        {lessons.map((l) => {
          const done = passed(l);
          const best = results.get(lessonMode(l.slug));
          const checkpoint = l.n % CHECKPOINT_EVERY === 0 ? l.n / CHECKPOINT_EVERY : null;
          const check = checkpoint ? results.get(checkpointMode(checkpoint)) : undefined;
          return (
            <li key={l.slug} className="contents">
              <Link
                href={`/${code}/lessons/${l.slug}`}
                className={cn("group flex items-center gap-4 rounded-[1.75rem] border-2 bg-card p-4 transition hover:border-ink", upNext === l ? "border-tomato" : "border-transparent")}
              >
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display text-2xl leading-none text-ink", done ? "bg-leaf" : "bg-lemon")}>
                  {done ? <Check className="size-6" strokeWidth={3} aria-label="Passed" /> : l.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-snug text-ink">{l.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-slate-600">{l.goal}</span>
                </span>
                {best && !done && <span className="shrink-0 text-xs font-bold text-slate-600">Best {best.best}/{best.total}</span>}
                <ArrowRight className="size-5 shrink-0 text-ink transition group-hover:translate-x-1" />
              </Link>
              {checkpoint && (
                <Link
                  href={`/${code}/lessons/checkpoint/${checkpoint}`}
                  className="group mb-3 flex items-center gap-4 rounded-[1.75rem] border-2 border-transparent bg-pop-sky/40 p-4 transition hover:border-ink"
                >
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-full text-ink", check?.passed ? "bg-leaf" : "bg-pop-sky")}>
                    {check?.passed ? <Check className="size-6" strokeWidth={3} aria-label="Passed" /> : <Flag className="size-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug text-ink">
                      Checkpoint: lessons {l.n - CHECKPOINT_EVERY + 1}–{l.n}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-slate-700">Ten mixed questions to see what stayed.</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-ink transition group-hover:translate-x-1" />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Home page: lessons next to word practice, and where the learner is. */
export function LessonsCard({ lessons }: { lessons: LessonRef[] }) {
  const { code, name } = useLanguage();
  const { results, loading } = useLessonResults(code);
  const count = lessons.filter((l) => results.get(lessonMode(l.slug))?.passed).length;
  const next = lessons.find((l) => !results.get(lessonMode(l.slug))?.passed);
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col items-start rounded-[2rem] bg-pop-sky p-6 text-ink sm:p-7">
        <h2 className="font-display text-4xl uppercase leading-[0.92]">Learn step by step</h2>
        <p className="mt-3 text-[15px] font-medium leading-snug">
          New to {name}? {lessons.length} short lessons with words, one simple rule, a conversation and a test.
        </p>
        <p className="mt-3 min-h-5 text-sm font-bold">{!loading && (next ? (count ? `${count} of ${lessons.length} passed` : "Start with lesson 1") : "All lessons passed!")}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link href={next ? `/${code}/lessons/${next.slug}/start` : `/${code}/lessons`} className={buttonVariants({ size: "lg", variant: "dark" })}>
            {next ? `Lesson ${next.n}` : "Look back"} <ArrowRight className="size-4" />
          </Link>
          <Link href={`/${code}/lessons`} className={buttonVariants({ size: "lg", variant: "cream" })}>
            All lessons
          </Link>
        </div>
      </div>
      <div className="flex flex-col items-start rounded-[2rem] bg-leaf p-6 text-ink sm:p-7">
        <h2 className="font-display text-4xl uppercase leading-[0.92]">Practice words</h2>
        <p className="mt-3 text-[15px] font-medium leading-snug">Know some already? Flashcards, quizzes, matching and fill the blank keep words from slipping away. Miss one, and we show the lesson that teaches it.</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link href={`/${code}/study`} className={buttonVariants({ size: "lg", variant: "dark" })}>
            Flashcards <ArrowRight className="size-4" />
          </Link>
          <Link href={`/${code}/practice`} className={buttonVariants({ size: "lg", variant: "cream" })}>
            All practice
          </Link>
        </div>
      </div>
    </section>
  );
}
