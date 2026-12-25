// Full mock exams ("papers") are assembled from questions whose key encodes the
// paper and the official item number: `topik1-a-07` = TOPIK I, paper A, item 7.
// Pure functions: used by the server (listing papers) and the client (scoring).

import type { MockPaper } from "./types";

interface Section {
  id: "language" | "reading" | "listening";
  label: string;
  native: string;
  from: number;
  to: number;
  minutes: number;
  points: number;
  /** Fewer points than this fails the whole paper. */
  min?: number;
}

interface PaperFormat {
  /** What the paper is called: "TOPIK I", "JLPT N5". */
  exam: string;
  /** What a result is an award of, when the paper's own name already has the level in it ("JLPT" + "N5"). */
  award?: string;
  /** Shown on the paper's button. Formats with several papers show the paper's letter instead. */
  badge?: string;
  sections: Section[];
  /** Highest first: the first level whose minimum the score reaches is awarded. */
  passMarks: { level: string; min: number }[];
  /** Each section starts again at question 1 (keys keep counting: 051 = reading 1). */
  numberPerSection?: boolean;
  /** Shown with the test and its result, e.g. what the real exam has and this one doesn't. */
  note?: string;
}

/** One section after another, numbered through. */
function sections(...list: (Omit<Section, "from" | "to"> & { items: number })[]): Section[] {
  let next = 1;
  return list.map(({ items, ...s }) => {
    const from = next;
    next += items;
    return { ...s, from, to: next - 1 };
  });
}

/** A listening + reading paper for one level, passed or failed. The writing and speaking parts can't be marked automatically. */
function levelPaper(exam: string, level: string, note: string, pass: number, ...list: Parameters<typeof sections>): PaperFormat {
  return { exam: `${exam} ${level}`, award: exam, badge: level, sections: sections(...list), passMarks: [{ level, min: pass }], numberPerSection: true, note };
}

const DELE_NOTE = "The real DELE also has writing and speaking parts, which aren't included here. You need 60% in every part, so aim for 30 of 50 points in each section.";
/** DELE groups its parts two by two, 50 points a group with a minimum of 30; here each section stands for 50. */
const dele = (level: string, reading: [items: number, minutes: number], listening: [items: number, minutes: number]) =>
  levelPaper(
    "DELE", level, DELE_NOTE, 60,
    { id: "reading", label: "Reading", native: "Comprensión de lectura", items: reading[0], minutes: reading[1], points: 50, min: 30 },
    { id: "listening", label: "Listening", native: "Comprensión auditiva", items: listening[0], minutes: listening[1], points: 50, min: 30 },
  );

const GOETHE_NOTE = "The real Goethe exam also has writing and speaking parts, which aren't included here. You need 60% to pass, from B1 on in reading and in listening.";
/** A1 and A2 give 25 points a part and are passed on the total; from B1 on every part is an exam of its own with 100 points. */
const goethe = (level: string, reading: [items: number, minutes: number], listening: [items: number, minutes: number]) => {
  const whole = level === "A1" || level === "A2";
  const part = whole ? { points: 25 } : { points: 100, min: 60 };
  return levelPaper(
    "Goethe", level, GOETHE_NOTE, whole ? 30 : 120,
    { id: "reading", label: "Reading", native: "Lesen", items: reading[0], minutes: reading[1], ...part },
    { id: "listening", label: "Listening", native: "Hören", items: listening[0], minutes: listening[1], ...part },
  );
};

/** The new HSK (syllabus of November 2025) prints listening first, 100 points a section. */
const hsk = (level: string, listening: [items: number, minutes: number], reading: [items: number, minutes: number]) =>
  levelPaper(
    "HSK", level, "This follows the new HSK 3.0. Its pass marks aren't published yet, so 60% counts as a pass. The writing and speaking parts aren't included here.", 120,
    { id: "listening", label: "Listening", native: "听力", items: listening[0], minutes: listening[1], points: 100 },
    { id: "reading", label: "Reading", native: "阅读", items: reading[0], minutes: reading[1], points: 100 },
  );

/** Language knowledge and reading share an exam sheet; N4 and N5 also share one score for both. */
function jlpt(level: string, pass: number, language: [items: number, minutes: number], reading: [items: number, minutes: number], listening: [items: number, minutes: number]): PaperFormat {
  const joint = level === "N4" || level === "N5";
  return {
    exam: `JLPT ${level}`,
    award: "JLPT",
    badge: level,
    sections: joint
      ? sections(
          { id: "language", label: "Language and reading", native: "言語知識・読解", items: language[0] + reading[0], minutes: language[1] + reading[1], points: 120, min: 38 },
          { id: "listening", label: "Listening", native: "聴解", items: listening[0], minutes: listening[1], points: 60, min: 19 },
        )
      : sections(
          { id: "language", label: "Language", native: "言語知識", items: language[0], minutes: language[1], points: 60, min: 19 },
          { id: "reading", label: "Reading", native: "読解", items: reading[0], minutes: reading[1], points: 60, min: 19 },
          { id: "listening", label: "Listening", native: "聴解", items: listening[0], minutes: listening[1], points: 60, min: 19 },
        ),
    passMarks: [{ level, min: pass }],
    numberPerSection: true,
    note: "The JLPT doesn't publish exact question numbers: N5 and N4 follow its official guide, N3 to N1 recent papers.",
  };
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
  jlptn5: jlpt("N5", 80, [38, 45], [5, 15], [24, 30]),
  jlptn4: jlpt("N4", 90, [49, 55], [8, 25], [28, 35]),
  jlptn3: jlpt("N3", 95, [57, 60], [16, 40], [28, 40]),
  jlptn2: jlpt("N2", 90, [52, 50], [21, 55], [32, 50]),
  jlptn1: jlpt("N1", 100, [45, 50], [22, 60], [30, 55]),
  hsk1: hsk("1", [20, 12], [20, 20]),
  hsk2: hsk("2", [25, 17], [25, 25]),
  hsk3: hsk("3", [30, 23], [30, 30]),
  hsk4: hsk("4", [32, 20], [32, 30]),
  hsk5: hsk("5", [35, 25], [35, 35]),
  hsk6: hsk("6", [40, 30], [40, 40]),
  delea1: dele("A1", [25, 45], [25, 20]),
  delea2: dele("A2", [25, 60], [25, 40]),
  deleb1: dele("B1", [30, 70], [30, 40]),
  deleb2: dele("B2", [36, 70], [30, 40]),
  delec1: dele("C1", [40, 90], [30, 50]),
  delec2: dele("C2", [26, 60], [26, 45]),
  goethea1: goethe("A1", [15, 25], [15, 20]),
  goethea2: goethe("A2", [20, 30], [20, 30]),
  goetheb1: goethe("B1", [30, 65], [30, 40]),
  goetheb2: goethe("B2", [30, 65], [30, 40]),
  goethec1: goethe("C1", [30, 65], [30, 40]),
  goethec2: goethe("C2", [30, 80], [30, 35]),
};

/** Every paper key starts with one of these; the content sources use them to find the papers. */
export const PAPER_PREFIXES = ["topik", "jlpt", "hsk", "dele", "goethe"];

const KEY_RE = /^([a-z0-9]+)-([a-z])-(\d{2,3})$/;
export const PAPER_ID_RE = /^[a-z0-9]+-[a-z]$/;

export function parsePaperKey(key: string) {
  const m = KEY_RE.exec(key);
  if (!m || !PAPER_FORMATS[m[1]]) return null;
  return { paper: `${m[1]}-${m[2]}`, format: m[1], letter: m[2], number: Number(m[3]) };
}

export const isPaperKey = (key: string) => parsePaperKey(key) !== null;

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
  const order = Object.keys(PAPER_FORMATS);
  const complete = [...groups]
    .filter(([, g]) => g.numbers.size === itemCount(PAPER_FORMATS[g.format]))
    .sort(([, a], [, b]) => order.indexOf(a.format) - order.indexOf(b.format) || a.letter.localeCompare(b.letter));
  return complete.map(([id, g]) => {
    const f = PAPER_FORMATS[g.format];
    const letter = g.letter.toUpperCase();
    const only = f.badge && complete.filter(([, o]) => o.format === g.format).length === 1;
    return {
      id,
      exam: f.exam,
      label: only ? "Mock test" : `Mock test ${letter}`,
      badge: only ? f.badge! : letter,
      total: g.numbers.size,
      sections: f.sections.map((s) => ({ label: s.label.toLowerCase(), count: s.to - s.from + 1 })),
      minutes: f.sections.reduce((n, s) => n + s.minutes, 0),
      max: f.sections.reduce((n, s) => n + s.points, 0),
      graded: f.passMarks.length > 1,
      note: f.note ?? null,
    };
  });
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
  const short = sections.filter((s) => s.score < (s.min ?? 0)).map((s) => s.label);
  const level = short.length ? null : (f.passMarks.find((p) => total >= p.min)?.level ?? null);
  return {
    exam: f.award ?? f.exam,
    /** Sections under their own minimum, which fail the paper whatever the total is. */
    short,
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
