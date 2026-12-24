// Full mock exams ("papers") are assembled from questions whose key encodes the
// paper and the official item number: `topik1-a-07` = TOPIK I, paper A, item 7.
// Pure functions: used by the server (listing papers) and the client (scoring).

import type { MockPaper } from "./types";

interface Section {
  id: "listening" | "reading";
  label: string;
  native: string;
  from: number;
  to: number;
  minutes: number;
  points: number;
}

interface PaperFormat {
  exam: string;
  sections: Section[];
  /** Highest first: the first level whose minimum the score reaches is awarded. */
  passMarks: { level: string; min: number }[];
  /** Each section starts again at question 1 (keys keep counting: 051 = reading 1). */
  numberPerSection?: boolean;
  /** Shown with the test and its result, e.g. what the real exam has and this one doesn't. */
  note?: string;
}

/**
 * TOPIK I: 30 listening + 40 reading items, 100 points each.
 * TOPIK II: 50 listening + 50 reading items, 100 points each. Its writing section (4 items, 100
 * points) can't be marked automatically, so the official marks out of 300 (120, 150, 190, 230)
 * are scaled to the 200 points this paper has.
 */
export const PAPER_FORMATS: Record<string, PaperFormat> = {
  topik1: {
    exam: "TOPIK I",
    sections: [
      { id: "listening", label: "Listening", native: "듣기", from: 1, to: 30, minutes: 40, points: 100 },
      { id: "reading", label: "Reading", native: "읽기", from: 31, to: 70, minutes: 60, points: 100 },
    ],
    passMarks: [
      { level: "Level 2", min: 140 },
      { level: "Level 1", min: 80 },
    ],
  },
  topik2: {
    exam: "TOPIK II",
    sections: [
      { id: "listening", label: "Listening", native: "듣기", from: 1, to: 50, minutes: 60, points: 100 },
      { id: "reading", label: "Reading", native: "읽기", from: 51, to: 100, minutes: 70, points: 100 },
    ],
    passMarks: [
      { level: "Level 6", min: 154 },
      { level: "Level 5", min: 127 },
      { level: "Level 4", min: 100 },
      { level: "Level 3", min: 80 },
    ],
    numberPerSection: true,
    note: "The real TOPIK II also has a writing section, which isn't included here, so your level is estimated from listening and reading.",
  },
};

const KEY_RE = /^([a-z0-9]+)-([a-z])-(\d{2,3})$/;
export const PAPER_ID_RE = /^[a-z0-9]+-[a-z]$/;

export function parsePaperKey(key: string) {
  const m = KEY_RE.exec(key);
  if (!m || !PAPER_FORMATS[m[1]]) return null;
  return { paper: `${m[1]}-${m[2]}`, format: m[1], letter: m[2], number: Number(m[3]) };
}

const itemCount = (f: PaperFormat) => f.sections.reduce((n, s) => n + (s.to - s.from + 1), 0);

/** Only complete papers (every official item present) are offered as mock tests. */
export function buildPapers(keys: string[]): MockPaper[] {
  const groups = new Map<string, { format: string; letter: string; numbers: Set<number> }>();
  for (const key of keys) {
    const p = parsePaperKey(key);
    if (!p) continue;
    const g = groups.get(p.paper) ?? { format: p.format, letter: p.letter, numbers: new Set<number>() };
    g.numbers.add(p.number);
    groups.set(p.paper, g);
  }
  const papers: MockPaper[] = [];
  for (const [id, g] of groups) {
    const f = PAPER_FORMATS[g.format];
    if (g.numbers.size !== itemCount(f)) continue;
    const count = (s: Section) => [...g.numbers].filter((n) => n >= s.from && n <= s.to).length;
    papers.push({
      id,
      exam: f.exam,
      label: `Mock test ${g.letter.toUpperCase()}`,
      total: g.numbers.size,
      listening: count(f.sections[0]),
      reading: count(f.sections[1]),
      minutes: f.sections.reduce((n, s) => n + s.minutes, 0),
      note: f.note ?? null,
    });
  }
  return papers.sort((a, b) => a.id.localeCompare(b.id));
}

export function sectionFor(paperId: string, number: number) {
  const f = PAPER_FORMATS[paperId.split("-")[0]];
  return f?.sections.find((s) => number >= s.from && number <= s.to) ?? null;
}

/** The question number printed on the real paper for this item. */
export function questionNumber(key: string): number | null {
  const p = parsePaperKey(key);
  if (!p) return null;
  if (!PAPER_FORMATS[p.format].numberPerSection) return p.number;
  return p.number - (sectionFor(p.paper, p.number)?.from ?? 1) + 1;
}

/** Score a finished paper. Each item in a section is worth an equal share of its points. */
export function scorePaper(paperId: string, answers: { key: string; correct: boolean }[]) {
  const f = PAPER_FORMATS[paperId.split("-")[0]];
  const sections = f.sections.map((s) => {
    const items = s.to - s.from + 1;
    const correct = answers.filter((a) => {
      const n = parsePaperKey(a.key)?.number ?? 0;
      return a.correct && n >= s.from && n <= s.to;
    }).length;
    return { ...s, items, correct, score: Math.round((correct * s.points) / items) };
  });
  const total = sections.reduce((n, s) => n + s.score, 0);
  const max = sections.reduce((n, s) => n + s.points, 0);
  const level = f.passMarks.find((p) => total >= p.min)?.level ?? null;
  return {
    exam: f.exam,
    sections,
    total,
    max,
    level,
    passMarks: f.passMarks,
    topLevel: f.passMarks[0].level,
    lowestLevel: f.passMarks[f.passMarks.length - 1].level,
    note: f.note ?? null,
  };
}
