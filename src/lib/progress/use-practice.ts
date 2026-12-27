"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Card } from "../types";
import { sample } from "../utils";
import { afterPractice, planPractice, topLevel } from "./practice";
import { useProgress } from "./provider";
import { getScheduler } from "./srs";
import type { ProgressStore, SrsRecord } from "./types";

export interface PracticeWords {
  items: Card[];
  /** More words of the same kind, for wrong answers. */
  pool: Card[];
  /** The words the learner has met before. */
  met: ReadonlySet<string>;
}

async function read<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

/** Words for a quiz or game, and a way to count the right answers toward the learner's words. */
export function usePractice(lang: string) {
  const { store, notifyChange } = useProgress();
  const loaded = useRef<{ store: ProgressStore; lang: string; states: Promise<Map<string, SrsRecord>> } | null>(null);
  const saving = useRef(new Set<Promise<unknown>>());

  /** The learner's words, read once and kept up to date here. */
  const words = useCallback(() => {
    if (loaded.current?.store !== store || loaded.current.lang !== lang) {
      const entry = { store, lang, states: store.loadStates(lang) };
      loaded.current = entry;
      entry.states.catch(() => {
        if (loaded.current === entry) loaded.current = null; // ask again next time
      });
    }
    return loaded.current.states;
  }, [store, lang]);

  const load = useCallback(
    async (scope: { topic: string | null; level: string | null; ids: string | null }, count: number, pool: number): Promise<PracticeWords> => {
      const practice = (extra: Record<string, string | null>) => {
        const params = new URLSearchParams({ count: String(count), pool: String(pool) });
        for (const [k, v] of Object.entries(extra)) if (v) params.set(k, v);
        return fetch(`/api/${lang}/practice?${params}`).then((res) => read<Partial<PracticeWords>>(res));
      };
      // Without progress to go by (it didn't load), practice still works with the first words.
      const progress = words().catch(() => new Map<string, SrsRecord>());
      if (scope.topic || scope.level || scope.ids) {
        const [data, states] = await Promise.all([practice(scope), progress]);
        return { items: data.items ?? [], pool: data.pool ?? [], met: new Set(states.keys()) };
      }
      const states = await progress;
      const plan = planPractice(states, count);
      const { due = [], fresh = [] } = await fetch(`/api/${lang}/queue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // A few more new words than needed, so that a second round isn't the same.
        body: JSON.stringify({ dueIds: plan.ids, excludeIds: [...states.keys()], newLimit: plan.fresh * 3 }),
      }).then((res) => read<{ due?: Card[]; fresh?: Card[] }>(res));
      const items = [...due, ...sample(fresh, count - due.length)];
      return { items, pool: (await practice({ level: topLevel(items) })).pool ?? [], met: new Set(states.keys()) };
    },
    [lang, words],
  );

  /** Counts a right answer. True when it made the word learned. */
  const countRight = useCallback(
    (card: Card): Promise<boolean> => {
      const work = (async () => {
        // If the learner's words didn't load this throws: saving then could overwrite real progress.
        const [scheduler, states] = await Promise.all([getScheduler(), words()]);
        const before = states.get(card.id);
        const after = afterPractice(scheduler, before, card);
        if (!after) return false;
        states.set(card.id, after);
        try {
          await store.saveState(after);
        } catch (e) {
          if (before) states.set(card.id, before);
          else states.delete(card.id);
          throw e;
        }
        return after.state === 2 && before?.state !== 2;
      })();
      const settled: Promise<unknown> = work.catch(() => {}).finally(() => saving.current.delete(settled));
      saving.current.add(settled);
      return work;
    },
    [store, words],
  );

  // The dashboard and progress page read their numbers again once the last answer is saved.
  useEffect(() => {
    const pending = saving.current;
    return () => void Promise.all(pending).then(notifyChange);
  }, [notifyChange]);

  return { load, countRight };
}
