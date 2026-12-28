"use client";

import { ArrowRight, Check, ChevronDown, Flag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CHECKPOINT_EVERY, type LessonRef, nextLesson, type UnitRef } from "@/lib/lessons/links";
import { checkpointPassed, lessonMode } from "@/lib/lessons/results";
import { useLessonResults } from "@/lib/progress/hooks";
import { cn } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { buttonVariants } from "../ui/button";
import { ProgressBar } from "../ui/primitives";

type Results = ReturnType<typeof useLessonResults>["results"];

function LessonRow({ lesson: l, results, upNext }: { lesson: LessonRef; results: Results; upNext: boolean }) {
  const { code } = useLanguage();
  const best = results.get(lessonMode(l.slug));
  const done = !!best?.passed;
  return (
    <Link
      href={`/${code}/lessons/${l.slug}`}
      className={cn("group flex items-center gap-4 rounded-[1.75rem] border-2 bg-card p-4 transition hover:border-ink", upNext ? "border-tomato" : "border-transparent")}
    >
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display leading-none text-ink", l.no.includes(".") ? "text-xl" : "text-2xl", done ? "bg-leaf" : "bg-lemon")}>
        {done ? <Check className="size-6" strokeWidth={3} aria-label="Passed" /> : l.no}
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-kr block text-lg font-bold leading-snug text-ink">{l.title}</span>
        <span className="font-kr mt-0.5 block text-sm leading-snug text-slate-600">{l.goal}</span>
      </span>
      {best && !done && <span className="shrink-0 text-xs font-bold text-slate-600">Best {best.best}/{best.total}</span>}
      <ArrowRight className="size-5 shrink-0 text-ink transition group-hover:translate-x-1" />
    </Link>
  );
}

function CheckpointRow({ n, title, passed }: { n: number; title: string; passed: boolean }) {
  const { code } = useLanguage();
  return (
    <Link href={`/${code}/lessons/checkpoint/${n}`} className="group mb-3 flex items-center gap-4 rounded-[1.75rem] border-2 border-transparent bg-pop-sky/40 p-4 transition hover:border-ink">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full text-ink", passed ? "bg-leaf" : "bg-pop-sky")}>
        {passed ? <Check className="size-6" strokeWidth={3} aria-label="Passed" /> : <Flag className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold leading-snug text-ink">
          {title}
        </span>
        <span className="mt-0.5 block text-sm leading-snug text-slate-700">Ten mixed questions to see what stayed.</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-ink transition group-hover:translate-x-1" />
    </Link>
  );
}

/** A long course: units under their stage. The one the learner is in stands open. */
function UnitList({ units, lessons, results, upNext }: { units: UnitRef[]; lessons: LessonRef[]; results: Results; upNext?: LessonRef }) {
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const current = units.find((u) => upNext && upNext.n >= u.from && upNext.n <= u.to) ?? units[0];

  // A link to a unit, such as /ko/lessons#describe, opens it.
  useEffect(() => {
    const show = () => {
      const id = window.location.hash.slice(1);
      if (!units.some((u) => u.id === id)) return;
      setToggled((t) => ({ ...t, [id]: true }));
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 50);
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [units]);

  return (
    <ol className="grid gap-3">
      {units.map((u, i) => {
        const own = lessons.slice(u.from - 1, u.to);
        const count = own.filter((l) => results.get(lessonMode(l.slug))?.passed).length;
        const open = toggled[u.id] ?? u === current;
        const newStage = u.stage !== units[i - 1]?.stage;
        return (
          <li key={u.id} id={u.id} className="scroll-mt-24">
            {newStage && (
              <h2 className={cn("mb-4 font-display text-4xl uppercase leading-none text-ink sm:text-5xl", i > 0 && "mt-8")}>
                {u.stage}
              </h2>
            )}
            <div className="rounded-[2rem] bg-lemon/50 p-2">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`${u.id}-lessons`}
                  onClick={() => setToggled({ ...toggled, [u.id]: !open })}
                  className="flex w-full items-center gap-4 rounded-[1.5rem] p-3 text-left text-ink"
                >
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display text-2xl leading-none", count === own.length ? "bg-leaf" : "bg-tangerine")}>
                    {count === own.length ? <Check className="size-6" strokeWidth={3} aria-label="Passed" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-bold leading-snug">{u.title}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-slate-700">{u.goal}</span>
                    <span className="mt-1 block text-xs font-bold text-slate-700">
                      Unit {i + 1} · {count} of {own.length} lessons passed
                    </span>
                  </span>
                  <ChevronDown className={cn("size-6 shrink-0 transition", open && "rotate-180")} />
                </button>
              </h3>
              <div id={`${u.id}-lessons`} hidden={!open}>
                <ol className="grid gap-2 pt-2">
                  {own.map((l) => (
                    <li key={l.slug}>
                      <LessonRow lesson={l} results={results} upNext={upNext === l} />
                    </li>
                  ))}
                  <li className="-mb-3">
                    <CheckpointRow n={i + 1} title={`Unit ${i + 1} checkpoint`} passed={checkpointPassed(results, u)} />
                  </li>
                </ol>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** All lessons in order, with the ones already passed. Nothing is locked. */
export function LessonPath({ lessons, units }: { lessons: LessonRef[]; units: UnitRef[] }) {
  const { code } = useLanguage();
  const { results, loading } = useLessonResults(code);
  const passed = (l: LessonRef) => !!results.get(lessonMode(l.slug))?.passed;
  const upNext = loading ? null : nextLesson(lessons, passed);
  const count = lessons.filter(passed).length;

  return (
    <div>
      <div className="surface mb-5 flex items-center gap-4 p-4">
        <p className="shrink-0 text-sm font-bold text-ink">
          {count} of {lessons.length} passed
        </p>
        <ProgressBar value={count} max={lessons.length} className="h-3" barClassName="bg-leaf" />
      </div>
      {units.length > 0 && <UnitList units={units} lessons={lessons} results={results} upNext={upNext ?? undefined} />}
      {!units.length && (
        <ol className="grid gap-3">
          {lessons.map((l) => {
            const checkpoint = l.n % CHECKPOINT_EVERY === 0 ? l.n / CHECKPOINT_EVERY : null;
            return (
              <li key={l.slug} className="contents">
                <LessonRow lesson={l} results={results} upNext={upNext === l} />
                {checkpoint && <CheckpointRow n={checkpoint} title={`Checkpoint: lessons ${l.n - CHECKPOINT_EVERY + 1}–${l.n}`} passed={checkpointPassed(results, { id: checkpoint })} />}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** Home page: lessons next to word practice, and where the learner is. */
export function LessonsCard({ lessons }: { lessons: LessonRef[] }) {
  const { code, name } = useLanguage();
  const { results, loading } = useLessonResults(code);
  const count = lessons.filter((l) => results.get(lessonMode(l.slug))?.passed).length;
  const next = nextLesson(lessons, (l) => !!results.get(lessonMode(l.slug))?.passed);
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col items-start rounded-[2rem] bg-pop-sky p-6 text-ink sm:p-7">
        <h2 className="font-display text-4xl uppercase leading-[0.92]">Learn step by step</h2>
        <p className="mt-3 text-[15px] font-medium leading-snug">
          New to {name}? {lessons.length} short lessons with words, one simple rule at a time, a conversation and a test.
        </p>
        <p className="mt-3 min-h-5 text-sm font-bold">{!loading && (next ? (count ? `${count} of ${lessons.length} passed` : `Start with lesson ${next.no}`) : "All lessons passed!")}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link href={next ? `/${code}/lessons/${next.slug}/start` : `/${code}/lessons`} className={buttonVariants({ size: "lg", variant: "dark" })}>
            {next ? `Lesson ${next.no}` : "Look back"} <ArrowRight className="size-4" />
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
