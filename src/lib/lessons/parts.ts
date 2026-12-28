// A sentence taken apart: which pieces belong to the same written word, and what a longer version adds.

import { plainText, wordsOf } from "../ruby.ts";
import type { Letter, SentencePart } from "./types";

const bare = (s: string) => s.replace(/[\s.,!?¿¡~…"'“”‘’·:。、！？「」，：；]/g, "");

/** 人, 大 and 氵 are no letters. */
export const areCharacters = (letters: Letter[]) => letters.every((l) => /^[\u2e80-\u2fdf\u3400-\u9fff]/.test(l.char));

/** Pinyin and Spanish: an English speaker knows the shapes, but not the sounds. */
export const areLatin = (letters: Letter[]) => letters.every((l) => /^-?\p{Script=Latin}/u.test(l.char));

/** The pieces of each written word: 저는 학생이에요 → [저, 는] [학생, 이에요]. The numbers are places in `parts`. */
export function wordGroups(text: string, parts: SentencePart[]): number[][] {
  const starts = new Set<number>();
  let at = 0;
  for (const word of wordsOf(text)) {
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
  // Without the readings: 不 has another tone in front of another word.
  const same = (word: string) => bare(plainText(word)).toLowerCase();
  const old = wordsOf(before ?? "").map(same);
  return wordsOf(text).map((word) => {
    const i = old.indexOf(same(word));
    if (i >= 0) old.splice(i, 1);
    return { word, fresh: before !== undefined && i < 0 };
  });
}
