"use client";

import { useCallback, useEffect, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { getLeaderboard, getRankedStatus, type Board, type RankedStatus } from "@/lib/ranked";

interface Loaded<T> {
  key: string;
  data: T | null;
  error: Error | null;
}

/** Loads again when progress changes or on reload(), and keeps the old data meanwhile. */
function useRankedData<T>(key: string | null, load: () => Promise<T>) {
  const { version } = useProgress();
  const [state, setState] = useState<Loaded<T> | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!key) return;
    let off = false;
    load()
      .then((data) => !off && setState({ key, data, error: null }))
      .catch((error: Error) => !off && setState((s) => ({ key, data: s?.key === key ? s.data : null, error })));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const now = state && state.key === key ? state : null;
  return { data: now?.data ?? null, error: now?.error ?? null, loading: key !== null && !now, reload };
}

/** The signed-in learner's exams, points and place. Null for guests. */
export function useRankedStatus(lang: string) {
  const { user, authReady } = useProgress();
  const r = useRankedData<RankedStatus>(authReady && user ? `status|${user.id}|${lang}` : null, () => getRankedStatus(lang));
  return { status: r.data, error: r.error, loading: !authReady || r.loading, reload: r.reload, signedIn: !!user };
}

export function useLeaderboard(lang: string) {
  const { user, authReady } = useProgress();
  const r = useRankedData<Board>(authReady ? `board|${user?.id ?? "guest"}|${lang}` : null, () => getLeaderboard(lang));
  return { board: r.data, error: r.error, loading: !authReady || r.loading, reload: r.reload };
}
