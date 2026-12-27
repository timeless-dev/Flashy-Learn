"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { boardKey, roundAttempt, SCORE, type GameBoard } from "../games";
import { useProgress } from "./provider";
import type { ProgressStore } from "./types";

/** The learner's best score on these boards, and a way to save a finished round. */
export function useBests(boards: GameBoard[]) {
  const { store, version, authReady } = useProgress();
  const [known, setKnown] = useState<{ store: ProgressStore; scores: Record<string, number> }>({ store, scores: {} });
  const wanted = JSON.stringify(boards);

  // The lower score wins, so that an answer from before a round was saved can't bring an old best back.
  const keep = useCallback(
    (key: string, score: number) =>
      setKnown((k) => {
        const scores = k.store === store ? k.scores : {};
        return key in scores && scores[key] <= score ? k : { store, scores: { ...scores, [key]: score } };
      }),
    [store],
  );

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    for (const board of JSON.parse(wanted) as GameBoard[]) {
      store
        .loadBest(board)
        .then((score) => !cancelled && score !== null && keep(boardKey(board), score))
        .catch(() => {}); // a game is no less fun without the best score
    }
    return () => {
      cancelled = true;
    };
  }, [store, version, authReady, wanted, keep]);

  const best = (board: GameBoard): number | null => (known.store === store ? (known.scores[boardKey(board)] ?? null) : null);

  const saveRound = useCallback(
    (board: GameBoard, round: { tries: number; pairs: number; ms: number }) => {
      const attempt = roundAttempt(board, round);
      const score = attempt[SCORE[board.game]];
      if (score > 0) keep(boardKey(board), score);
      store.recordQuiz(attempt).catch((e) => toast.error(`Couldn't save your round: ${e.message}`));
    },
    [store, keep],
  );

  return { best, saveRound };
}
