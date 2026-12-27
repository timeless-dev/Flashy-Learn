// Lesson numbers and links, shared by pages and by the sessions in the browser.

export const CHECKPOINT_EVERY = 5;

export interface LessonRef {
  slug: string;
  title: string;
  goal: string;
  /** From 1. */
  n: number;
}

export interface LessonLinks {
  lessons: { slug: string; title: string }[];
  /** Card key → index in lessons. */
  words: Record<string, number>;
}

export interface LessonLink {
  n: number;
  slug: string;
  title: string;
}

/** The lesson that teaches a word, if there is one. */
export function lessonFor(links: LessonLinks, key: string): LessonLink | null {
  const i = links.words[key];
  return i === undefined ? null : { n: i + 1, ...links.lessons[i] };
}

/** The one lesson that covers the most of these words. On a tie, the earlier lesson. */
export function bestLesson(links: LessonLinks, keys: string[]): (LessonLink & { count: number }) | null {
  const counts = new Map<number, number>();
  for (const key of new Set(keys)) {
    const i = links.words[key];
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  const [best] = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return best ? { n: best[0] + 1, count: best[1], ...links.lessons[best[0]] } : null;
}
