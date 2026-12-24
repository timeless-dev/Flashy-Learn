"use client";

import { useCallback, useRef, useState } from "react";
import type { CardDetail, ListCard } from "@/lib/types";

/** Words load in fixed groups of this many, so the words next to an opened one are usually ready too. */
const GROUP = 20;

/** Examples, notes and pronunciation for a word list, loaded when they're needed. */
export function useCardDetails(lang: string, cards: ListCard[]) {
  // No entry means not loaded yet.
  const [details, setDetails] = useState<ReadonlyMap<string, CardDetail | "error">>(new Map());
  const asked = useRef(new Set<string>());

  const load = useCallback(
    async (id: string) => {
      const index = cards.findIndex((c) => c.id === id);
      if (index < 0) return;
      const start = index - (index % GROUP);
      const ids = cards.slice(start, start + GROUP).map((c) => c.id);
      const url = `/api/${lang}/cards?${new URLSearchParams({ ids: ids.join(",") })}`;
      if (asked.current.has(url)) return;
      asked.current.add(url);

      // Trying again after an error: back to loading.
      setDetails((prev) => (prev.get(id) === "error" ? new Map([...prev].filter(([key]) => !ids.includes(key))) : prev));

      let loaded: CardDetail[] = [];
      try {
        const res = await fetch(url);
        if (res.ok) loaded = ((await res.json()) as { cards: CardDetail[] }).cards;
      } catch {
        // Offline or interrupted: handled below like any other missing answer.
      }
      const byId = new Map(loaded.map((d) => [d.id, d]));
      if (byId.size < ids.length) asked.current.delete(url);
      setDetails((prev) => {
        const next = new Map(prev);
        for (const key of ids) next.set(key, byId.get(key) ?? "error");
        return next;
      });
    },
    [lang, cards],
  );

  return { details, load };
}
