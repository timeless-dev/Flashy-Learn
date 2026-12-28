// Lesson numbers and links, shared by pages and by the sessions in the browser.

export const CHECKPOINT_EVERY = 5;

/** What a lesson is called: 2.3 is the third lesson of unit 2. A course without units just counts. `i` is its place in the course, from 0. */
export const lessonNumber = (i: number, units: boolean) => (units ? `${Math.floor(i / CHECKPOINT_EVERY) + 1}.${(i % CHECKPOINT_EVERY) + 1}` : `${i + 1}`);

export interface LessonRef {
  slug: string;
  title: string;
  goal: string;
  /** Its place in the course, from 1. */
  n: number;
  /** The number learners see: "2.3", or "8" in a course without units. */
  no: string;
}

/** A part of the course in the list of lessons: the lessons from `from` to `to`. */
export interface UnitRef {
  /** The checkpoint's name in saved results. */
  id: string;
  title: string;
  goal: string;
  stage: string;
  from: number;
  to: number;
  /** The checkpoint of the earlier short course whose pass counts here. */
  oldCheckpoint?: number;
}

/**
 * Where to go on: the first lesson not passed yet, counted from the earliest one that was. Who started further on, or before
 * lessons were added in front, isn't sent back to the beginning. What was skipped there comes last.
 */
export function nextLesson<T>(lessons: T[], passed: (lesson: T) => boolean): T | undefined {
  const open = (l: T) => !passed(l);
  return lessons.slice(Math.max(0, lessons.findIndex(passed))).find(open) ?? lessons.find(open);
}

export interface LessonLinks {
  lessons: { slug: string; title: string; no: string }[];
  /** Card key → index in lessons. */
  words: Record<string, number>;
}

export interface LessonLink {
  no: string;
  slug: string;
  title: string;
}

/** The lesson that teaches a word, if there is one. */
export function lessonFor(links: LessonLinks, key: string): LessonLink | null {
  const i = links.words[key];
  return i === undefined ? null : links.lessons[i];
}

/** The one lesson that covers the most of these words. On a tie, the earlier lesson. */
export function bestLesson(links: LessonLinks, keys: string[]): (LessonLink & { count: number }) | null {
  const counts = new Map<number, number>();
  for (const key of new Set(keys)) {
    const i = links.words[key];
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  const [best] = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return best ? { count: best[1], ...links.lessons[best[0]] } : null;
}
