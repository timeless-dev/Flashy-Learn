import "server-only";
import de from "../../../content/de/lessons.json";
import es from "../../../content/es/lessons.json";
import zh from "../../../content/zh/lessons.json";
import { getCardsByKeys } from "../content";
import { readableLesson } from "../content/readings";
import { plainReading } from "../japanese";
import type { Card } from "../types";
import { JAPANESE } from "./japanese";
import { KOREAN } from "./korean";
import { CHECKPOINT_EVERY, lessonNumber, type LessonLinks, type LessonRef, type UnitRef } from "./links";
import type { Lesson, Unit } from "./types";

// Lessons are read from the repo, not from Supabase: only their words come from there.
// The pronunciation is added to the words in their explanations here.
/** Courses that are divided into units, by docs/lesson-standard.md. The other languages have one list of lessons. */
const UNITS: Record<string, Unit[]> = { ko: KOREAN, ja: JAPANESE };

const LESSONS: Record<string, Lesson[]> = Object.fromEntries(
  Object.entries({ ...Object.fromEntries(Object.entries(UNITS).map(([lang, units]) => [lang, units.flatMap((u) => u.lessons)])), zh, es, de } as Record<string, Lesson[]>).map(([lang, lessons]) => [lang, lessons.map((l) => readableLesson(l, lang))]),
);

export const getLessons = (lang: string): Lesson[] => LESSONS[lang] ?? [];

/** The number learners see for the lesson at this place, from 0. */
const numberAt = (lang: string, i: number) => lessonNumber(i, lang in UNITS);

/** A lesson with its place (from 1), the number learners see, and its neighbours. */
export function getLesson(lang: string, slug: string) {
  const all = getLessons(lang);
  const i = all.findIndex((l) => l.slug === slug);
  const at = (j: number) => (all[j] ? { slug: all[j].slug, title: all[j].title, no: numberAt(lang, j) } : null);
  return i < 0 ? null : { lesson: all[i], n: i + 1, no: numberAt(lang, i), previous: at(i - 1), next: at(i + 1) };
}

export const lessonRefs = (lang: string): LessonRef[] =>
  getLessons(lang).map((l, i) => ({ slug: l.slug, title: l.title, goal: l.goal, n: i + 1, no: numberAt(lang, i) }));

/** The units of a course, or none. */
export function unitRefs(lang: string): UnitRef[] {
  let n = 0;
  return (UNITS[lang] ?? []).map(({ slug, title, goal, stage, oldCheckpoint, lessons }) => ({ id: slug, title, goal, stage, oldCheckpoint, from: n + 1, to: (n += lessons.length) }));
}

/** The first lesson that isn't about letters: what the landing page shows. */
export const tasterLesson = (lang: string): Lesson | undefined => getLessons(lang).find((l) => l.dialogue);

/** Which lesson teaches a word, for the links after a mistake. */
export function lessonLinks(lang: string): LessonLinks {
  const lessons = getLessons(lang);
  return {
    lessons: lessons.map((l, i) => ({ slug: l.slug, title: l.title, no: numberAt(lang, i) })),
    words: Object.fromEntries(lessons.flatMap((l, i) => l.words.map((key) => [key, i]))),
  };
}

/** 家 as いえ, for someone who is still learning hiragana. */
const inKana = (c: Card): Card =>
  !c.pronunciation || !/\p{Script=Han}/u.test(c.term) ? c : { ...c, term: plainReading(c.pronunciation), pronunciation: null, notes: [`Usually written ${c.term}.`, c.notes].filter(Boolean).join(" ") };

/** The words of some lessons, in teaching order. A word that was hidden or removed is left out. */
export async function getLessonWords(lang: string, slugs: string[]) {
  const lessons = getLessons(lang).filter((l) => slugs.includes(l.slug));
  const cards = await getCardsByKeys(lang, lessons.flatMap((l) => l.words));
  if (lang !== "ja") return cards;
  const kana = new Set(lessons.filter((l) => l.letters && !l.letters.some((x) => /\p{Script=Han}/u.test(x.char))).flatMap((l) => l.words));
  return cards.map((c) => (kana.has(c.key) ? inKana(c) : c));
}

/** The lessons a checkpoint covers: 1 is lessons 1–5, 2 is lessons 6–10. */
export function checkpointLessons(lang: string, n: number): Lesson[] {
  return Number.isInteger(n) && n > 0 ? getLessons(lang).slice((n - 1) * CHECKPOINT_EVERY, n * CHECKPOINT_EVERY) : [];
}
