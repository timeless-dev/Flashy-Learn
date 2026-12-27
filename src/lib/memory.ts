// The rules of Memory: English on one card, the word on another, all face down. Flip two; a pair stays open.

import type { Card } from "./types";
import { sameAnswer, shuffle } from "./utils.ts";

/** Cards per side of the board. */
export const BOARDS = [
  { size: 10, name: "Big" },
  { size: 6, name: "Medium" },
  { size: 4, name: "Small" },
] as const;
export type BoardSize = (typeof BOARDS)[number]["size"];
/** Enough to fill the big board. */
export const MAX_WORDS = 50;

export interface MemoryTile {
  cardId: string;
  side: "word" | "english";
}

export interface MemoryGame {
  /** The cards face up now, by their place on the board: none, one or two. A found pair stays here until the next flip. */
  open: number[];
  /** Card ids of the pairs found. */
  found: ReadonlySet<string>;
  /** Every second card flipped is a try. */
  tries: number;
}

export const newGame: MemoryGame = { open: [], found: new Set(), tries: 0 };

/** What a word's English card says: its first meaning, short enough for a small card. */
export function shortMeaning(card: Pick<Card, "type" | "meaning">): string {
  const plain = card.meaning.replace(/\([^)]*\)/g, " ");
  // A phrase may have a comma of its own: "Well, I don't know".
  const first = plain.split(card.type === "phrase" ? ";" : /[;,]/)[0].replace(/\s+/g, " ").trim();
  return first || card.meaning;
}

/**
 * Words for a board: no grammar patterns, and never two that share a meaning, because either would then be right.
 * Short ones go first, since long ones are hard to read on a small card.
 */
export function memoryWords<T extends Pick<Card, "id" | "type" | "term" | "meaning">>(cards: T[], count: number): T[] {
  const short = (c: T) => [...c.term].length <= 14 && shortMeaning(c).length <= 20;
  const words: T[] = [];
  for (const c of [...cards.filter(short), ...cards.filter((c) => !short(c))]) {
    if (words.length === count) break;
    if (c.type !== "grammar" && !words.some((w) => w.id === c.id || sameAnswer(w, c))) words.push(c);
  }
  return words;
}

/** How many pairs fill whole rows of a board when there are only so many words. */
export function pairsFor(size: BoardSize, words: number): number {
  const cards = Math.min(size * size, words * 2);
  return (cards - (cards % size)) / 2;
}

export const deal = (cardIds: string[]): MemoryTile[] =>
  shuffle(cardIds.flatMap((cardId): MemoryTile[] => [{ cardId, side: "word" }, { cardId, side: "english" }]));

/** Flips the card at a place. Two cards that don't match are turned back by the next flip, or by `hide`. */
export function flip(game: MemoryGame, tiles: MemoryTile[], at: number): MemoryGame {
  const tile = tiles[at];
  if (!tile || game.found.has(tile.cardId)) return game;
  if (game.open.length !== 1) return { ...game, open: [at] };
  const [first] = game.open;
  if (first === at) return game;
  const pair = tiles[first].cardId === tile.cardId;
  return { open: [first, at], found: pair ? new Set(game.found).add(tile.cardId) : game.found, tries: game.tries + 1 };
}

/** Two cards are up and they don't belong together. */
export const missed = (game: MemoryGame, tiles: MemoryTile[]): boolean => game.open.length === 2 && !game.found.has(tiles[game.open[0]].cardId);

export const hide = (game: MemoryGame): MemoryGame => ({ ...game, open: [] });

/** Fewer tries is better. Boards with another number of pairs have their own best. */
export const isBest = (tries: number, best: number | null): boolean => best === null || tries < best;
export const bestKey = (lang: string, pairs: number): string => `flashy:v1:memory-best:${lang}:${pairs}`;
