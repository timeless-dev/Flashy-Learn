"use client";

import { useEffect, useState } from "react";

/**
 * The current time, available only in the browser (null during server
 * rendering). Pages are prerendered, so anything time-based — due cards,
 * streaks, "today" — must wait for this instead of calling `new Date()` in render.
 */
export function useNow(refreshMs?: number): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    if (!refreshMs) return;
    const id = window.setInterval(() => setNow(new Date()), refreshMs);
    return () => window.clearInterval(id);
  }, [refreshMs]);
  return now;
}
