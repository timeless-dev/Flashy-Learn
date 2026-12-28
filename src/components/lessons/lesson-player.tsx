"use client";

import { ArrowLeft, ArrowRight, BookOpen, Clock, Play } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { buildExercise, checkpointTest, type Exercise, fillExercise, lessonTest, mistakeExercise, practiceRound, soundRound, writtenExercise } from "@/lib/lessons/exercises";
import { checkpointMode, lessonMode, passMark } from "@/lib/lessons/results";
import { type Lesson, lessonMinutes } from "@/lib/lessons/types";
import { useProgress } from "@/lib/progress/provider";
import { usePractice } from "@/lib/progress/use-practice";
import type { Card } from "@/lib/types";
import { titleSize } from "@/lib/study-text";
import { cn, dayKey } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { SessionSkeleton, SessionTopBar } from "../session-ui";
import { Button, buttonVariants } from "../ui/button";
import { BuildStep, ChoiceStep, MatchStep } from "./exercises";
import { LessonResults } from "./lesson-results";
import { DialogueStep, GrammarStep, GrowStep, LettersStep, SentenceStep, SoundsStep, StoryStep, WordStep } from "./teaching";

type Step =
  | { kind: "word"; card: Card; label: string }
  | { kind: "exercise"; exercise: Exercise; test: boolean }
  | { kind: "match"; cards: Card[] }
  | { kind: "sentence" | "letters" | "sounds" | "grammar" | "grow" | "dialogue" | "story" }
  | { kind: "test-intro"; count: number };

export interface TestAnswer {
  exercise: Exercise;
  correct: boolean;
}

export type LessonPlayerProps = { cards: Card[] } & (
  | { lesson: Lesson; n: number; no: string; next: { slug: string; title: string } | null; checkpoint?: undefined }
  | { checkpoint: { id: number | string; title: string; heading: string; lessons: Lesson[]; next: { slug: string; title: string } | null }; lesson?: undefined }
);

const asTest = (exercises: Exercise[]): Step[] => exercises.map((exercise) => ({ kind: "exercise", exercise, test: true }));

function lessonSteps(lesson: Lesson, cards: Card[], testOnly: boolean, lang: string): Step[] {
  const test = asTest(lessonTest(lesson, cards));
  if (testOnly) return test;
  const first = cards.slice(0, 4);
  const rest = cards.slice(4);
  const word = (card: Card, i: number): Step => ({ kind: "word", card, label: `New word ${i + 1} of ${cards.length}` });
  const practice = (exercise: Exercise): Step => ({ kind: "exercise", exercise, test: false });
  const { letters, sounds, sentence, grow, fill = [], mistakes = [], story, dialogue, build } = lesson;
  // One by one, so that there is always something to do between two things to read.
  const gap = (i: number) => fill.slice(i, i + 1).map((f) => practice(fillExercise(f, `fill-${i}`)));
  const finish: Step[] = [{ kind: "test-intro", count: test.length }, ...test];
  if (letters) {
    return [
      { kind: "letters" },
      { kind: "grammar" },
      practice(writtenExercise(lesson.grammar.check, "grammar")),
      ...(sounds ? [{ kind: "sounds" as const }, ...soundRound(sounds, 3, letters, lang).map(practice)] : []),
      ...first.map(word),
      ...practiceRound(first).map(practice),
      practice(buildExercise(build[0], "build-practice")),
      ...rest.map((c, i) => word(c, i + first.length)),
      ...(rest.length > 1 ? [{ kind: "match" as const, cards: rest }] : []),
      ...build.slice(2).map((b, i) => practice(buildExercise(b, `build-more-${i}`))),
      ...finish,
    ];
  }
  return [
    ...(sentence ? [{ kind: "sentence" as const }] : []),
    ...first.map(word),
    ...practiceRound(first).map(practice),
    { kind: "grammar" },
    practice(writtenExercise(lesson.grammar.check, "grammar")),
    ...gap(0),
    practice(buildExercise(build[0], "build-practice")),
    ...(grow ? [{ kind: "grow" as const }] : []),
    ...gap(1),
    ...rest.map((c, i) => word(c, i + first.length)),
    ...(rest.length > 1 ? [{ kind: "match" as const, cards: rest }] : []),
    ...mistakes.map((m, i) => practice(mistakeExercise(m, `mistake-${i}`))),
    ...build.slice(2).map((b, i) => practice(buildExercise(b, `build-more-${i}`))),
    ...(dialogue ? [{ kind: "dialogue" as const }, practice(writtenExercise(dialogue.check, "dialogue"))] : []),
    ...gap(2),
    ...(story ? [{ kind: "story" as const }, practice(writtenExercise(story.check, "story"))] : []),
    ...finish,
  ];
}

export function LessonPlayer(props: LessonPlayerProps) {
  const { cards, lesson, checkpoint } = props;
  const { code: lang, name, script_name } = useLanguage();
  const { store, authReady } = useProgress();
  const { countRight } = usePractice(lang);
  const testLink = useSearchParams().get("test") === "1";

  const [steps, setSteps] = useState<Step[] | null>(null);
  // How far the learner got, and the step on screen: an earlier one after going back.
  const [index, setIndex] = useState(0);
  const [view, setView] = useState(0);
  const [ready, setReady] = useState(false);
  // How much of a conversation or a growing sentence is on screen.
  const [lines, setLines] = useState(1);
  const [answers, setAnswers] = useState<TestAnswer[]>([]);
  const [learned, setLearned] = useState(0);
  const [right, setRight] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const startedAt = useRef(0);

  const listHref = `/${lang}/lessons`;
  const exitHref = lesson ? `${listHref}/${lesson.slug}` : listHref;
  const title = lesson ? `Lesson ${props.no}: ${lesson.title}` : checkpoint.title;
  const step = steps?.[index];
  const finished = !!steps && index >= steps.length;
  const allLines = (step?.kind === "dialogue" ? lesson?.dialogue?.lines.length : step?.kind === "grow" ? lesson?.grow?.length : 0) ?? 0;

  const start = useCallback(
    (testOnly: boolean) => {
      setSteps(lesson ? lessonSteps(lesson, cards, testOnly, lang) : asTest(checkpointTest(checkpoint.lessons, cards)));
      setIndex(0);
      setView(0);
      setReady(false);
      setLines(1);
      setAnswers([]);
      setLearned(0);
      setRight(0);
      startedAt.current = Date.now();
      window.scrollTo(0, 0);
    },
    [lesson, checkpoint, cards, lang],
  );

  const countWord = useCallback(
    (card: Card) => {
      countRight(card)
        .then((now) => now && setLearned((n) => n + 1))
        .catch((e) => toast.error(`Couldn't count this word: ${e.message}`));
    },
    [countRight],
  );

  const activity = useCallback(
    (correct: boolean) => {
      if (correct) setRight((n) => n + 1);
      store
        .bumpActivity(lang, dayKey(new Date()), { quiz_answers: 1, quiz_correct: correct ? 1 : 0, xp: correct ? 2 : 0 })
        .catch((e) => toast.error(`Couldn't save: ${e.message}`));
    },
    [store, lang],
  );

  const answer = useCallback(
    (correct: boolean) => {
      if (step?.kind !== "exercise") return;
      const { exercise, test } = step;
      activity(correct);
      if (correct && exercise.kind === "choice" && exercise.card) countWord(exercise.card);
      if (test) setAnswers((a) => [...a, { exercise, correct }]);
      setReady(true);
    },
    [step, activity, countWord],
  );

  const next = useCallback(() => {
    if (!steps) return;
    if (view < index) {
      setView(view + 1);
      window.scrollTo(0, 0);
      return;
    }
    if (lines < allLines) {
      setLines((n) => n + 1);
      return;
    }
    if (index + 1 >= steps.length) {
      const time = Date.now() - startedAt.current;
      setDurationMs(time);
      store
        .recordQuiz({
          language_code: lang,
          mode: lesson ? lessonMode(lesson.slug) : checkpointMode(checkpoint.id),
          topic_slug: null,
          level_slug: null,
          total: answers.length,
          correct: answers.filter((a) => a.correct).length,
          duration_ms: time,
        })
        .catch((e) => toast.error(`Couldn't save your result: ${e.message}`));
    }
    setReady(false);
    setLines(1);
    setIndex(index + 1);
    setView(index + 1);
    window.scrollTo(0, 0);
  }, [steps, lesson, checkpoint, lines, allLines, index, view, answers, store, lang]);

  const waits = step?.kind === "exercise" || step?.kind === "match";
  const canContinue = !!step && (view < index || !waits || ready);

  // From the test you can look back at its own questions, but not at the lesson.
  const shown = steps?.[view];
  const before = steps?.[view - 1];
  const inTest = shown?.kind === "exercise" && shown.test;
  const canStepBack = !!before && (!inTest || (before.kind === "exercise" && before.test));
  // Nothing is done yet on the first step, so it can go back to the start screen.
  const canRestart = index === 0 && !ready;
  const back = () => {
    if (canStepBack) setView(view - 1);
    else setSteps(null);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A focused button or link handles Enter itself.
      if (e.key !== "Enter" || !canContinue || (e.target as HTMLElement).closest?.("button, a")) return;
      e.preventDefault();
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canContinue, next]);

  if (!authReady) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={title} progress={0} total={1} />
        <SessionSkeleton />
      </>
    );
  }

  if (!steps) {
    const total = lesson ? passMark(Math.min(5, cards.length) + 3) : 0;
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={title} progress={0} total={1} />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 pb-16 pt-6 text-center">
          <p className="text-sm font-bold text-slate-600">{lesson ? `${name} lesson ${props.no}` : `${name}: ${checkpoint.title}`}</p>
          <h1 className={cn("mt-2 text-balance font-display uppercase leading-[0.92] text-ink", titleSize(lesson?.title ?? checkpoint!.heading))}>{lesson ? lesson.title : checkpoint.heading}</h1>
          <p className="mt-4 text-base leading-relaxed text-slate-700">
            {lesson ? lesson.goal : "Ten questions on the words, rules and sentences so far. Eight right answers pass."}
          </p>
          {lesson && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-lemon px-3.5 py-2 text-sm font-bold text-ink">
              <Clock className="size-4" /> {lessonMinutes(lesson)} min · {cards.length} words · {total} right answers pass
            </p>
          )}
          {lesson && props.n === 1 && script_name && !lesson.letters && (
            <p className="mt-5 rounded-2xl bg-pop-sky/40 p-4 text-sm leading-relaxed text-ink">
              Can&apos;t read {script_name === "Alphabet" ? "the letters" : script_name} yet? You can still do this lesson: every word has audio. Or{" "}
              <Link href={`/${lang}/alphabet`} className="font-bold underline underline-offset-4">
                look at the guide first
              </Link>
              .
            </p>
          )}
          <div className="mt-7 grid w-full gap-2">
            <Button size="xl" onClick={() => start(testLink)}>
              <Play className="size-4 fill-current" /> {lesson ? (testLink ? "Start the test" : "Start the lesson") : "Start the checkpoint"}
            </Button>
            {lesson && (
              <Button size="xl" variant="outline" onClick={() => start(!testLink)}>
                {testLink ? "Do the whole lesson again" : "I know this. Take the test"}
              </Button>
            )}
            <Link href={exitHref} className={buttonVariants({ size: "lg", variant: "ghost" })}>
              <BookOpen className="size-4" /> {lesson ? "Read it as a page instead" : "All lessons"}
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (finished) {
    return (
      <>
        <SessionTopBar exitHref={listHref} title={title} progress={steps.length} total={steps.length} />
        <LessonResults
          answers={answers}
          learned={learned}
          xp={right * 2}
          durationMs={durationMs}
          lesson={lesson ? { slug: lesson.slug, title: lesson.title } : null}
          next={lesson ? props.next : checkpoint.next}
          onRetest={() => start(true)}
        />
      </>
    );
  }

  const last = index + 1 >= steps.length;
  const moreLines = lines < allLines;
  return (
    <>
      <SessionTopBar exitHref={exitHref} title={title} progress={index + (ready ? 1 : 0)} total={steps.length} />
      {/* Earlier steps stay in place, so that going back shows them with their answers. */}
      {steps.slice(0, index + 1).map((s, i) => (
        <div key={i} hidden={i !== view} className="mx-auto w-full max-w-xl flex-1 animate-fade-up px-4 pb-36 pt-4">
          {s.kind === "word" && <WordStep card={s.card} label={s.label} />}
          {s.kind === "exercise" &&
            (s.exercise.kind === "choice" ? <ChoiceStep exercise={s.exercise} active={i === view} onAnswer={answer} /> : <BuildStep exercise={s.exercise} onAnswer={answer} />)}
          {s.kind === "match" && (
            <MatchStep
              cards={s.cards}
              onRight={(card) => {
                activity(true);
                countWord(card);
              }}
              onDone={() => setReady(true)}
            />
          )}
          {s.kind === "grammar" && lesson && <GrammarStep grammar={lesson.grammar} />}
          {s.kind === "sentence" && lesson?.sentence && <SentenceStep sentence={lesson.sentence} />}
          {s.kind === "letters" && lesson?.letters && <LettersStep letters={lesson.letters} />}
          {s.kind === "sounds" && lesson?.sounds && <SoundsStep sounds={lesson.sounds} />}
          {s.kind === "grow" && lesson?.grow && <GrowStep steps={lesson.grow} shown={i < index ? lesson.grow.length : lines} />}
          {s.kind === "dialogue" && lesson?.dialogue && <DialogueStep dialogue={lesson.dialogue} shown={i < index ? lesson.dialogue.lines.length : lines} />}
          {s.kind === "story" && lesson?.story && <StoryStep story={lesson.story} />}
          {s.kind === "test-intro" && (
            <div className="pt-16 text-center">
              <h1 className="font-display text-5xl uppercase leading-[0.92] text-ink sm:text-6xl">Ready for the test?</h1>
              <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-slate-700">
                {s.count} questions. Get {passMark(s.count)} right to pass. You can take it as often as you like.
              </p>
            </div>
          )}
        </div>
      ))}
      {(canContinue || canStepBack || canRestart) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
          <div className="mx-auto flex max-w-xl gap-2 px-4 [&>button]:pointer-events-auto">
            {(canStepBack || canRestart) && (
              <Button size="xl" variant="outline" className="shrink-0" onClick={back}>
                <ArrowLeft className="size-4" /> Back
              </Button>
            )}
            {canContinue && (
              <Button size="xl" className="min-w-0 flex-1" onClick={next}>
                {view < index ? "Continue" : last ? "See my result" : moreLines ? (step!.kind === "grow" ? "Make it longer" : "Next line") : shown!.kind === "test-intro" ? "Start the test" : shown!.kind === "word" ? "Got it" : "Continue"} <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
