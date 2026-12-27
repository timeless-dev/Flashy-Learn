import "server-only";
import de from "../../../content/de/lessons.json";
import es from "../../../content/es/lessons.json";
import ja from "../../../content/ja/lessons.json";
import ko from "../../../content/ko/lessons.json";
import zh from "../../../content/zh/lessons.json";
import { getCardsByKeys } from "../content";
import { readableLesson } from "../content/readings";
import { CHECKPOINT_EVERY, type LessonLinks, type LessonRef } from "./links";
import type { Lesson } from "./types";

// Lessons are read from the repo, not from Supabase: only their words come from there.
// The pronunciation is added to the words in their explanations here.
const LESSONS: Record<string, Lesson[]> = Object.fromEntries(
  Object.entries({ ko, ja, zh, es, de } as Record<string, Lesson[]>).map(([lang, lessons]) => [lang, lessons.map((l) => readableLesson(l, lang))]),
);

export const getLessons = (lang: string): Lesson[] => LESSONS[lang] ?? [];

/** A lesson with its number (from 1) and its neighbours. */
export function getLesson(lang: string, slug: string) {
  const all = getLessons(lang);
  const i = all.findIndex((l) => l.slug === slug);
  return i < 0 ? null : { lesson: all[i], n: i + 1, previous: all[i - 1] ?? null, next: all[i + 1] ?? null };
}

export const lessonRefs = (lang: string): LessonRef[] =>
  getLessons(lang).map((l, i) => ({ slug: l.slug, title: l.title, goal: l.goal, n: i + 1 }));

/** Which lesson teaches a word, for the links after a mistake. */
export function lessonLinks(lang: string): LessonLinks {
  const lessons = getLessons(lang);
  return {
    lessons: lessons.map((l) => ({ slug: l.slug, title: l.title })),
    words: Object.fromEntries(lessons.flatMap((l, i) => l.words.map((key) => [key, i]))),
  };
}

/** The words of some lessons, in teaching order. A word that was hidden or removed is left out. */
export function getLessonWords(lang: string, slugs: string[]) {
  const keys = getLessons(lang).filter((l) => slugs.includes(l.slug)).flatMap((l) => l.words);
  return getCardsByKeys(lang, keys);
}

/** The lessons a checkpoint covers: 1 is lessons 1–5, 2 is lessons 6–10. */
export function checkpointLessons(lang: string, n: number): Lesson[] {
  return Number.isInteger(n) && n > 0 ? getLessons(lang).slice((n - 1) * CHECKPOINT_EVERY, n * CHECKPOINT_EVERY) : [];
}
