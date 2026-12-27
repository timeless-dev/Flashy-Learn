import type { Card } from "./types";

export interface SessionWords<T = Card> {
  /** Words the learner hasn't met yet. */
  fresh: T[];
  known: T[];
}

/** The words of a flashcard session, each once, in the order they come up: new ones apart from those met before. */
export function sessionWords<T extends { id: string } = Card>(queue: { kind: string; card: T }[]): SessionWords<T> {
  const listed = new Set<string>();
  const fresh: T[] = [];
  const known: T[] = [];
  for (const { kind, card } of queue) {
    if (listed.has(card.id)) continue;
    listed.add(card.id);
    (kind === "new" ? fresh : known).push(card);
  }
  return { fresh, known };
}

/** The same for a quiz or game, where the learner's own words say which ones were met before. */
export function practiceWords<T extends { id: string } = Card>(cards: T[], met: { has(id: string): boolean }): SessionWords<T> {
  return sessionWords(cards.map((card) => ({ kind: met.has(card.id) ? "review" : "new", card })));
}
