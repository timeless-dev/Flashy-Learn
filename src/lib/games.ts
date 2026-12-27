// Rounds of a game are saved as quiz attempts, told apart by their mode. A best score is the best of those rounds.

import { isLessonMode } from "./lessons/results.ts";
import type { QuizAttempt } from "./progress/types";

/** What a best score belongs to: rounds on the same board can be compared. */
export type GameBoard =
  | { game: "memory"; lang: string; pairs: number }
  | { game: "match"; lang: string; topic: string | null; level: string | null };

export const gameMode = (game: GameBoard["game"]) => `game:${game}`;
export const isGameMode = (mode: string) => mode.startsWith("game:");

/** Where an attempt keeps the number to beat: the tries in Memory, the time in Match pairs. Lower is better. */
export const SCORE = { memory: "total", match: "duration_ms" } as const;

export const roundAttempt = (board: GameBoard, round: { tries: number; pairs: number; ms: number }): QuizAttempt => ({
  language_code: board.lang,
  mode: gameMode(board.game),
  topic_slug: board.game === "match" ? board.topic : null,
  level_slug: board.game === "match" ? board.level : null,
  total: round.tries,
  correct: round.pairs,
  duration_ms: Math.round(round.ms),
});

function boardOf(a: QuizAttempt): GameBoard | null {
  if (a.mode === gameMode("memory")) return { game: "memory", lang: a.language_code, pairs: a.correct };
  if (a.mode === gameMode("match")) return { game: "match", lang: a.language_code, topic: a.topic_slug, level: a.level_slug };
  return null;
}

export const boardKey = (b: GameBoard): string => JSON.stringify(b.game === "memory" ? [b.game, b.lang, b.pairs] : [b.game, b.lang, b.topic, b.level]);

/** The best round on every board, by board key. */
function bestRounds(attempts: QuizAttempt[]): Map<string, { attempt: QuizAttempt; score: number }> {
  const best = new Map<string, { attempt: QuizAttempt; score: number }>();
  for (const attempt of attempts) {
    const board = boardOf(attempt);
    if (!board) continue;
    const score = attempt[SCORE[board.game]];
    const known = best.get(boardKey(board));
    if (score > 0 && (!known || score < known.score)) best.set(boardKey(board), { attempt, score });
  }
  return best;
}

export const bestRound = (attempts: QuizAttempt[], board: GameBoard): number | null => bestRounds(attempts).get(boardKey(board))?.score ?? null;

/**
 * What a browser keeps when there are more than `max` attempts: the newest ones. Lessons and the best rounds always
 * stay, since they decide which lessons show as passed and which score is the one to beat.
 */
export function keepAttempts(all: QuizAttempt[], max: number): QuizAttempt[] {
  const best = new Set([...bestRounds(all).values()].map((b) => b.attempt));
  const rest = all.filter((a) => !isLessonMode(a.mode) && !best.has(a));
  const dropped = new Set(rest.slice(0, Math.max(0, rest.length - max)));
  return all.filter((a) => !dropped.has(a));
}

const OLD_BEST = /^flashy:v1:(?:memory-best:([a-z]+):(\d+)|match-best:([a-z]+):([^:]*):([^:]*))$/;
export const isOldBest = (key: string) => OLD_BEST.test(key);

/** Browsers used to save only the best score. Those become rounds; what wasn't saved about them stays 0. */
export function oldBests(entries: [key: string, value: string][]): QuizAttempt[] {
  return entries.flatMap(([key, value]) => {
    const m = OLD_BEST.exec(key);
    const score = Math.round(Number(value));
    if (!m || !(score > 0)) return [];
    const [, memoryLang, pairs, matchLang, topic, level] = m;
    return memoryLang
      ? [roundAttempt({ game: "memory", lang: memoryLang, pairs: Number(pairs) }, { tries: score, pairs: Number(pairs), ms: 0 })]
      : [roundAttempt({ game: "match", lang: matchLang, topic: topic || null, level: level || null }, { tries: 0, pairs: 0, ms: score })];
  });
}
