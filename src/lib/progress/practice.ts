// What quizzes and games do to a learner's words, and which words they ask about.

import type { Card } from "../types";
import { shuffle } from "../utils.ts";
import { applyRating, isDue, type getScheduler } from "./srs.ts";
import type { SrsRecord } from "./types";

/** New words in someone's very first flashcard session of a language. */
export const FIRST_SESSION = 5;

/** New words still to come today. `started` is how many words of the language the learner has met. */
export function newWordsLeft(perDay: number, newToday: number, started: number): number {
  const left = Math.max(0, perDay - newToday);
  return started === 0 ? Math.min(FIRST_SESSION, left) : left;
}

/**
 * A word after a right answer in a quiz or game: the same as pressing "Good" on its flashcard, so two right answers
 * make a new word learned. Null when nothing changes: a learned word that isn't due keeps its schedule.
 * Wrong answers never come here; they cost nothing.
 */
export function afterPractice(
  scheduler: Awaited<ReturnType<typeof getScheduler>>,
  record: SrsRecord | undefined,
  card: Card,
  now = new Date(),
): SrsRecord | null {
  if (record?.state === 2 && !isDue(record, now)) return null;
  return applyRating(scheduler, record, card, 3, now);
}

/**
 * Words for practice without a topic or level: the ones already met, unfinished and due ones first. `fresh` is how many
 * to add from the start of the language. Once every met word is settled a few new ones always join.
 */
export function planPractice(states: Map<string, SrsRecord>, count: number, now = new Date()): { ids: string[]; fresh: number } {
  const met = [...states.values()].filter((r) => r.state !== 0);
  const open = met.filter((r) => r.state !== 2 || isDue(r, now));
  const settled = met.filter((r) => r.state === 2 && !isDue(r, now));
  const room = open.length ? count : count - Math.ceil(count * 0.3);
  const ids = [...shuffle(open), ...shuffle(settled)].slice(0, room).map((r) => r.card_id);
  return { ids, fresh: count - ids.length };
}

/** The level most of these words belong to. */
export function topLevel(cards: Pick<Card, "level_slug">[]): string | null {
  const counts = new Map<string, number>();
  for (const { level_slug: l } of cards) if (l) counts.set(l, (counts.get(l) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
