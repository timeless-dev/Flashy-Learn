"use client";

import { useEffect, useMemo, useState } from "react";
import { lessonResults } from "../lessons/results";
import { useProgress } from "./provider";
import type { DailyActivity, ProgressStore, ReviewLogEntry, SrsRecord } from "./types";

interface Loaded<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

// Several components on one page often need the same data (e.g. the header
// streak and the dashboard). Share one in-flight request per store + version.
const inflight = new WeakMap<ProgressStore, Map<string, Promise<unknown>>>();
function shared<T>(store: ProgressStore, key: string, load: () => Promise<T>): Promise<T> {
  let m = inflight.get(store);
  if (!m) {
    m = new Map();
    inflight.set(store, m);
  }
  let p = m.get(key) as Promise<T> | undefined;
  if (!p) {
    p = load();
    m.set(key, p);
    p.catch(() => m!.delete(key));
    // Drop stale entries so memory stays flat.
    if (m.size > 50) m.delete(m.keys().next().value as string);
  }
  return p;
}

function useStoreData<T>(key: string | null, load: (store: ProgressStore) => Promise<T>, initial: T): Loaded<T> {
  const { store, version, authReady } = useProgress();
  const [state, setState] = useState<{ base: string | null; data: T; error: string | null }>({ base: null, data: initial, error: null });
  // "base" identifies what is being loaded; the version only triggers a quiet refresh.
  const base = key && authReady ? `${key}|${store.kind}` : null;
  const fullKey = base ? `${base}@${version}` : null;

  useEffect(() => {
    if (!fullKey || !base) return;
    let cancelled = false;
    shared(store, fullKey, () => load(store))
      .then((data) => !cancelled && setState({ base, data, error: null }))
      .catch((e: Error) => !cancelled && setState((s) => ({ ...s, base, error: e.message })));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, fullKey]);

  const ready = base !== null && state.base === base;
  return { data: ready ? state.data : initial, loading: !ready, error: ready ? state.error : null };
}

const EMPTY_STATES = new Map<string, SrsRecord>();
const EMPTY: never[] = [];

/** All spaced-repetition records for a language (card id → record). */
export function useSrsStates(lang: string) {
  const r = useStoreData(`states:${lang}`, (s) => s.loadStates(lang), EMPTY_STATES);
  return { states: r.data, loading: r.loading, error: r.error };
}

export function useActivity(sinceDays = 400) {
  const r = useStoreData<DailyActivity[]>(`activity:${sinceDays}`, (s) => s.loadActivity(sinceDays), EMPTY);
  return { activity: r.data, loading: r.loading, error: r.error };
}

/** The learner's best result per lesson and checkpoint, by mode ("lesson:say-hello"). */
export function useLessonResults(lang: string) {
  const r = useStoreData<{ mode: string; total: number; correct: number }[]>(`lessons:${lang}`, (s) => s.loadLessonAttempts(lang), EMPTY);
  const results = useMemo(() => lessonResults(r.data), [r.data]);
  return { results, loading: r.loading };
}

export function useLogs(lang: string, sinceDays = 30) {
  const r = useStoreData<ReviewLogEntry[]>(`logs:${lang}:${sinceDays}`, (s) => s.loadLogs(lang, sinceDays), EMPTY);
  return { logs: r.data, loading: r.loading, error: r.error };
}
