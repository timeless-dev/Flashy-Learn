// What the landing page shows of a language: its first lesson in short, and words for a round of Match pairs.

import type { Card, Language } from "../types";
import { spokenTerm } from "../study-text.ts";
import { sameAnswer } from "../utils.ts";
import type { Lesson, LessonExample, LessonLine, LessonQuestion } from "./types";

export interface TasterWord {
  term: string;
  romanization: string | null;
  meaning: string;
  /** What is read aloud. */
  spoken: string;
  audio: string | null;
}

export interface Taster {
  code: string;
  name: string;
  locale: string;
  lesson: { slug: string; title: string };
  words: TasterWord[];
  rule: { title: string; pattern: string; examples: LessonExample[]; tip: string };
  dialogue: { scene: string; lines: LessonLine[] };
  question: LessonQuestion;
}

const WORDS = 4;
const EXAMPLES = 2;
const LINES = 4;

/** The first words of a lesson, without two that mean the same ("tú" and "usted"): in Match, either would be right. */
export function tasterWords<T extends { term: string; meaning: string }>(cards: T[], n = WORDS): T[] {
  const words: T[] = [];
  for (const c of cards) if (words.length < n && !words.some((w) => sameAnswer(w, c))) words.push(c);
  return words;
}

export function lessonTaster(language: Pick<Language, "code" | "name" | "tts_locale" | "has_romanization">, lesson: Lesson, cards: Card[]): Taster {
  const { code, name, tts_locale: locale } = language;
  const { title, pattern, examples, tip, check } = lesson.grammar;
  return {
    code,
    name,
    locale,
    lesson: { slug: lesson.slug, title: lesson.title },
    words: tasterWords(cards).map((c) => ({
      term: c.term,
      // Spanish and German cards keep a word's other forms here.
      romanization: language.has_romanization ? c.romanization : null,
      meaning: c.meaning,
      spoken: spokenTerm(c, code),
      audio: c.audio_url,
    })),
    rule: { title, pattern, examples: examples.slice(0, EXAMPLES), tip },
    dialogue: { scene: lesson.dialogue.scene, lines: lesson.dialogue.lines.slice(0, LINES) },
    question: check,
  };
}

/** The same items in another order, the same one every time, so that the server and the browser agree on the first round. */
export const mixed = <T,>(items: readonly T[]): T[] => [...items.filter((_, i) => i % 2 === 1), ...items.filter((_, i) => i % 2 === 0)];
