"use client";

import { ArrowRight, GraduationCap } from "lucide-react";
import Link from "next/link";
import { bestLesson, lessonFor, type LessonLinks } from "@/lib/lessons/links";
import type { Card } from "@/lib/types";
import { pluralize } from "@/lib/utils";
import { useLanguage } from "../language-context";

/** After the answer: the lesson that teaches this word. It opens in a new tab, so the session stays where it is. */
export function LearnThis({ card, links, className }: { card: Card; links: LessonLinks; className?: string }) {
  const { code } = useLanguage();
  const lesson = lessonFor(links, card.key);
  if (!lesson) return null;
  return (
    <p className={className}>
      <Link
        href={`/${code}/lessons/${lesson.slug}`}
        target="_blank"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
      >
        <GraduationCap className="size-4 shrink-0" /> Don&apos;t know it? Learn it in Lesson {lesson.no}
        <span className="sr-only">: {lesson.title} (opens in a new tab)</span>
      </Link>
    </p>
  );
}

/** On a results page: the one lesson that teaches the most of the missed words. */
export function LessonThatHelps({ cards, links }: { cards: Card[]; links: LessonLinks }) {
  const { code } = useLanguage();
  const lesson = bestLesson(links, cards.map((c) => c.key));
  if (!lesson) return null;
  return (
    <div className="mt-6 text-left">
      <h2 className="font-display text-2xl uppercase leading-none text-ink">A lesson that can help</h2>
      <Link href={`/${code}/lessons/${lesson.slug}`} className="group mt-3 flex items-center gap-4 rounded-3xl border-2 border-transparent bg-pop-sky/40 p-4 transition hover:border-ink">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-pop-sky font-display text-xl leading-none text-ink">{lesson.no}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug text-ink">{lesson.title}</span>
          <span className="block text-sm text-slate-700">Teaches {pluralize(lesson.count, "word")} you missed</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-ink transition group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
