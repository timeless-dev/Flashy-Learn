import type { Card } from "./types";

/** The words of a flashcard session, each once, in the order they come up: new ones apart from those met before. */
export function sessionWords<T extends { id: string } = Card>(queue: { kind: string; card: T }[]): { fresh: T[]; known: T[] } {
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
