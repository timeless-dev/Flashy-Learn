import { compose } from "@/lib/hangul";

// Reel letters for "Spin a syllable" and the real words hiding in them.
export const REELS = [
  ["ㅂ", "ㅁ", "ㅅ", "ㄱ", "ㅈ", "ㅎ", "ㄴ", "ㄷ", "ㅇ"],
  ["ㅏ", "ㅜ", "ㅗ", "ㅣ", "ㅕ", "ㅓ"],
  ["ㅂ", "ㄹ", "ㄴ", "ㅇ", "ㅁ", "ㄱ", ""],
] as const;

export type Reels = [number, number, number];

export const SPIN_WORDS: Record<string, string> = {
  밥: "rice, a meal",
  밤: "night",
  발: "foot",
  방: "room",
  별: "star",
  병: "bottle",
  벽: "wall",
  벌: "bee",
  봄: "spring",
  불: "fire",
  비: "rain",
  물: "water",
  문: "door",
  몸: "body",
  목: "neck, throat",
  말: "horse; words",
  산: "mountain",
  손: "hand",
  섬: "island",
  소: "cow",
  성: "castle",
  실: "thread",
  강: "river",
  감: "persimmon",
  공: "ball",
  곰: "bear",
  국: "soup",
  길: "road",
  김: "dried seaweed",
  집: "house, home",
  종: "bell",
  잠: "sleep",
  점: "dot",
  힘: "strength",
  형: "older brother (said by a man)",
  눈: "eye; snow",
  너: "you (to a friend)",
  나: "I, me",
  달: "moon",
  돈: "money",
  돌: "stone",
  답: "answer",
  입: "mouth",
  일: "work; one",
  오: "five",
  이: "two; tooth",
};

export const WORD_COUNT = Object.keys(SPIN_WORDS).length;

export function syllableAt([i, m, f]: Reels): string {
  return compose(REELS[0][i], REELS[1][m], REELS[2][f]) ?? "";
}

const ALL: { word: string; at: Reels }[] = [];
REELS[0].forEach((_, i) =>
  REELS[1].forEach((_, m) =>
    REELS[2].forEach((_, f) => {
      const word = syllableAt([i, m, f]);
      if (SPIN_WORDS[word]) ALL.push({ word, at: [i, m, f] });
    }),
  ),
);

/** Words the reels can actually reach; the counter on the page uses this. */
export const REACHABLE = ALL.length;

/** A random real word, preferring ones not found yet. */
export function pickWord(found: string[], current: string) {
  const fresh = ALL.filter((w) => !found.includes(w.word) && w.word !== current);
  const pool = fresh.length ? fresh : ALL.filter((w) => w.word !== current);
  return pool[Math.floor(Math.random() * pool.length)];
}

export const randomIndex = (n: number) => Math.floor(Math.random() * n);
