// A sentence taken apart: which pieces belong to the same written word, and what a longer version adds.

import type { SentencePart } from "./types";

const bare = (s: string) => s.replace(/[\s.,!?~…"'“”‘’·:。、！？「」]/g, "");

/** The pieces of each written word: 저는 학생이에요 → [저, 는] [학생, 이에요]. The numbers are places in `parts`. */
export function wordGroups(text: string, parts: SentencePart[]): number[][] {
  const starts = new Set<number>();
  let at = 0;
  for (const word of text.split(/\s+/)) {
    starts.add(at);
    at += bare(word).length;
  }
  const out: number[][] = [];
  at = 0;
  parts.forEach((p, i) => {
    if (starts.has(at) || !out.length) out.push([i]);
    else out.at(-1)!.push(i);
    at += bare(p.t).length;
  });
  return out;
}

/** The words of a sentence, and which of them weren't in the shorter one. */
export function added(text: string, before: string | undefined): { word: string; fresh: boolean }[] {
  const old = (before ?? "").split(/\s+/).map(bare);
  return text.split(/\s+/).map((word) => {
    const i = old.indexOf(bare(word));
    if (i >= 0) old.splice(i, 1);
    return { word, fresh: before !== undefined && i < 0 };
  });
}
