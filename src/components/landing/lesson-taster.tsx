"use client";

import { ArrowRight, Check, Lightbulb, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Taster } from "@/lib/lessons/taster";
import type { LessonExample } from "@/lib/lessons/types";
import { cn } from "@/lib/utils";
import { plainText } from "@/lib/ruby";
import { ScriptText } from "../script-text";
import { buttonVariants } from "../ui/button";
import { sayIn, useTaster } from "./tasters";

function Say({ taster, text }: { taster: Taster; text: string }) {
  return (
    <button
      type="button"
      onClick={() => sayIn(taster, text)}
      aria-label={`Hear ${plainText(text)}`}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-lemon text-ink transition hover:bg-tangerine active:scale-95"
    >
      <Volume2 className="size-5" />
    </button>
  );
}

function Sentence({ taster, line }: { taster: Taster; line: LessonExample }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p lang={taster.code} className="font-kr text-lg font-bold leading-snug">
          <ScriptText text={line.text} />
        </p>
        {line.roman && <p className="text-sm italic text-slate-600">{line.roman}</p>}
        <p className="text-sm font-medium text-slate-700">{line.translation}</p>
      </div>
      <Say taster={taster} text={line.text} />
    </div>
  );
}

function Words({ taster }: { taster: Taster }) {
  return (
    <>
      <p className="font-medium">Tap a word to hear it.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {taster.words.map((w) => (
          <li key={w.term}>
            <button
              type="button"
              onClick={() => sayIn(taster, w.spoken, w.audio)}
              className="group flex h-full w-full items-center gap-3 rounded-3xl bg-card p-4 text-left transition hover:-rotate-1 active:scale-[0.98] sm:min-h-32"
            >
              <span className="min-w-0 flex-1">
                <span lang={taster.code} className="font-kr block text-2xl font-black leading-tight">
                  {w.term}
                </span>
                {w.romanization && <span className="mt-0.5 block text-sm italic text-slate-600">{w.romanization}</span>}
                <span className="mt-1 block font-semibold leading-snug">{w.meaning}</span>
              </span>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lemon transition group-hover:bg-tangerine">
                <Volume2 className="size-5" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Rule({ taster }: { taster: Taster }) {
  const { title, pattern, examples, tip } = taster.rule;
  return (
    <>
      <p className="font-kr text-balance text-xl font-extrabold leading-snug">{title}</p>
      <p className="font-kr mt-4 rounded-3xl bg-lemon p-4 text-center text-lg font-bold leading-snug">{pattern}</p>
      <ul className="mt-3 grid gap-3">
        {examples.map((e) => (
          <li key={e.text} className="rounded-3xl bg-card p-4">
            <Sentence taster={taster} line={e} />
          </li>
        ))}
      </ul>
      <p className="font-kr mt-3 flex gap-2.5 rounded-3xl bg-pop-sky/40 p-4 text-sm font-medium leading-relaxed">
        <Lightbulb className="mt-0.5 size-4 shrink-0" /> {tip}
      </p>
    </>
  );
}

function Conversation({ taster }: { taster: Taster }) {
  const { scene, lines } = taster.dialogue;
  return (
    <>
      <p className="font-kr font-medium leading-snug">{scene}</p>
      <ul className="mt-4 grid gap-3">
        {lines.map((l, i) => (
          <li key={i} className={cn("w-[92%] rounded-3xl p-4 sm:w-[85%]", l.who === lines[0].who ? "bg-card" : "ml-auto bg-pop-sky/40")}>
            <p className="text-xs font-bold text-slate-700">{l.who}</p>
            <Sentence taster={taster} line={l} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Question({ taster }: { taster: Taster }) {
  const { q, options, answer, why } = taster.question;
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  return (
    <>
      <p className="font-kr text-balance rounded-3xl bg-candy p-5 text-center text-xl font-bold leading-snug sm:p-7">{q}</p>
      <div className="mt-3 grid gap-3">
        {options.map((o, i) => {
          const right = answered && i === answer;
          const wrong = answered && i === picked && !right;
          return (
            <button
              key={o}
              type="button"
              disabled={answered}
              onClick={() => setPicked(i)}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-3xl border-2 bg-card px-4 py-3 text-left transition",
                !answered && "border-transparent hover:-rotate-1 hover:border-ink",
                right && "border-leaf bg-pop-emerald/25",
                wrong && "animate-shake border-tomato bg-pop-rose/25",
                answered && !right && !wrong && "border-transparent opacity-60",
              )}
            >
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", right ? "bg-leaf" : wrong ? "bg-pop-rose" : "bg-lemon")}>
                {right ? <Check className="size-4" /> : wrong ? <X className="size-4" /> : i + 1}
              </span>
              <span className="font-kr font-semibold leading-snug">{o}</span>
            </button>
          );
        })}
      </div>
      <div role="status">
        {answered && (
          <p className={cn("font-kr mt-3 animate-fade-up rounded-3xl p-4 leading-snug", picked === answer ? "bg-pop-emerald/30" : "bg-pop-rose/30")}>
            <b>{picked === answer ? "Right!" : "Not quite."}</b> {why}
          </p>
        )}
      </div>
    </>
  );
}

const STEPS = [
  { label: "A few words", View: Words },
  { label: "One simple rule", View: Rule },
  { label: "A short chat", View: Conversation },
  { label: "A question", View: Question },
];

/** The first lesson with a conversation, in short, one step at a time, as in the real one. */
export function LessonTaster() {
  const { current } = useTaster();
  const [step, setStep] = useState(0);
  const { View } = STEPS[step];
  const next = STEPS[step + 1];

  return (
    <div data-study={current.code} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <ol className="grid grid-cols-4 gap-2 lg:auto-rows-min lg:grid-cols-1 lg:gap-3">
        {STEPS.map(({ label }, i) => (
          <li key={label}>
            <button
              type="button"
              aria-current={i === step ? "step" : undefined}
              onClick={() => setStep(i)}
              className={cn(
                "flex h-full w-full flex-col items-center gap-2 rounded-3xl px-1 py-3 text-center transition lg:flex-row lg:gap-5 lg:p-5 lg:text-left",
                i === step ? "bg-ink text-cream" : "bg-cream/60 text-ink hover:bg-cream",
              )}
            >
              <span aria-hidden className="font-display text-4xl leading-[0.8] lg:w-9 lg:text-center lg:text-6xl">
                {i + 1}
              </span>
              <span className="text-balance text-xs font-bold leading-tight sm:text-sm lg:font-display lg:text-3xl lg:uppercase lg:leading-none">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="flex flex-col rounded-[2rem] bg-cream p-4 text-ink sm:p-6 lg:min-h-[36rem]">
        <p className="text-sm font-bold text-slate-700">
          A {current.name} lesson
        </p>
        <h3 className="font-display mb-4 mt-1 text-balance text-3xl uppercase leading-[0.95] sm:text-4xl">{current.lesson.title}</h3>
        {/* a new language or step starts fresh, also a question that was answered */}
        <div key={`${current.code} ${step}`} className="animate-fade-up">
          <View taster={current} />
        </div>
        <div className="mt-auto pt-5">
          {next ? (
            <button type="button" onClick={() => setStep(step + 1)} className={buttonVariants({ variant: "dark", size: "xl", className: "w-full px-4" })}>
              Next: {next.label.toLowerCase()} <ArrowRight className="size-5" />
            </button>
          ) : (
            <Link href={`/${current.code}/lessons/${current.lesson.slug}/start`} className={buttonVariants({ variant: "dark", size: "xl", className: "w-full px-4" })}>
              Do the whole lesson <ArrowRight className="size-5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
