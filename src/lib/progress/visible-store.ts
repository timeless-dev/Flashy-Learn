import type { ProgressStore } from "./types";

/**
 * A store that leaves out words an admin has hidden, so they stop being due
 * everywhere at once. Their progress stays saved and returns with the word.
 */
export function visibleStore(store: ProgressStore, loadHidden: (lang: string) => Promise<Set<string>>): ProgressStore {
  return {
    ...store,
    async loadStates(lang) {
      const [states, hidden] = await Promise.all([
        store.loadStates(lang),
        loadHidden(lang).catch(() => new Set<string>()), // better a word too many than no progress
      ]);
      for (const id of hidden) states.delete(id);
      return states;
    },
  };
}

const KEEP_MS = 60_000;
const lists = new Map<string, { at: number; ids: Promise<Set<string>> }>();

/** The ids of a language's hidden words, asked for at most once a minute. */
export function loadHiddenWords(lang: string): Promise<Set<string>> {
  const known = lists.get(lang);
  if (known && Date.now() - known.at < KEEP_MS) return known.ids;
  const ids = fetch(`/api/${lang}/hidden`, { signal: AbortSignal.timeout(4000) }).then(async (res) => {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return new Set(((await res.json()) as { ids: string[] }).ids);
  });
  lists.set(lang, { at: Date.now(), ids });
  return ids;
}
