"use client";

import { RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/primitives";

interface Loaded<T> {
  key: string;
  data: T | null;
  error: Error | null;
}

/** Loads again for a new key or on reload(). `last` keeps showing the previous answer meanwhile. */
export function useAdmin<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<Loaded<T> | null>(null);
  const [last, setLast] = useState<T | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (key === null) return;
    let off = false;
    load().then(
      (data) => {
        if (off) return;
        setState({ key, data, error: null });
        setLast(data);
      },
      (error: Error) => !off && setState((s) => ({ key, data: s?.key === key ? s.data : null, error })),
    );
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const now = state && state.key === key ? state : null;
  return { data: now?.data ?? null, last, error: now?.error ?? null, loading: key !== null && !now, reload };
}

type Loading<T> = ReturnType<typeof useAdmin<T>>;

/** Shows what was loaded, a placeholder before that, and a way to try again. */
export function Loaded<T>({ from, className, children }: { from: Loading<T>; className?: string; children: (data: T) => React.ReactNode }) {
  const { data, last, error, loading, reload } = from;
  if (error && !data) {
    return (
      <div role="alert" className="surface p-6">
        <p className="font-medium text-ink">{error.message}</p>
        <Button variant="outline" className="mt-4" onClick={reload}>
          <RotateCcw className="size-4" /> Try again
        </Button>
      </div>
    );
  }
  const shown = data ?? last;
  if (!shown) return <Skeleton className="h-96 rounded-[1.75rem]" />;
  return (
    <div aria-busy={loading} inert={loading} className={cn("transition-opacity", loading && "opacity-50", className)}>
      {children(shown)}
    </div>
  );
}

/** Filters that live in the address, so a view can be bookmarked and Back works. */
export function useQuery() {
  const params = useSearchParams();
  const set = useCallback((patch: Record<string, string | null>, how: "push" | "replace" = "replace") => {
    // The address itself, not `params`: two quick changes must not undo each other.
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const q = next.toString();
    window.history[how === "push" ? "pushState" : "replaceState"](null, "", q ? `?${q}` : window.location.pathname);
  }, []);
  return { params, set };
}
