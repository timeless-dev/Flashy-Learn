import type { Language } from "./types";

/** Other names people type for a language, besides its English name, its own name, its exam and its letters. */
const ALSO: Record<string, string[]> = {
  ko: ["hangugeo", "hanguk"],
  ja: ["nihongo", "hiragana", "katakana"],
  zh: ["mandarin", "zhongwen", "putonghua", "hanyu"],
  es: ["castellano"],
};

/** Words around a name that say nothing about which language it is. */
const FILLER = new Set(["learn", "learning", "study", "language", "languages", "lessons", "the", "in"]);

/** Lower case, without the accents of Latin letters: "Español" and "espanol" are the same search. */
const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

export type SearchableLanguage = Pick<Language, "code" | "name" | "native_name" | "script_name"> & { exam?: string | null };

/** The languages with a name that starts with what was typed. An empty search gives them all. */
export function findLanguages<T extends SearchableLanguage>(languages: T[], query: string): T[] {
  if (!query.trim()) return languages;
  const typed = words(query);
  const asked = typed.filter((w) => !FILLER.has(w));
  // Only filler so far, as in "learn": the name is still to come.
  if (!asked.length) return typed.length ? languages : [];
  return languages.filter((l) => {
    const names = words([l.name, l.native_name, l.exam, l.script_name === "Alphabet" ? "" : l.script_name, ...(ALSO[l.code] ?? [])].join(" "));
    return asked.every((w) => names.some((n) => n.startsWith(w)));
  });
}
