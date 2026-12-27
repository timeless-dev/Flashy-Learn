// Lesson results are saved as quiz attempts, told apart by their mode.

export const lessonMode = (slug: string) => `lesson:${slug}`;
export const checkpointMode = (n: number) => `checkpoint:${n}`;
export const isLessonMode = (mode: string) => mode.startsWith("lesson:") || mode.startsWith("checkpoint:");

/** Right answers needed: 6 of 8, 8 of 10. */
export const passMark = (total: number) => Math.ceil(total * 0.75);

export interface LessonResult {
  best: number;
  total: number;
  passed: boolean;
}

/** The best attempt per mode. */
export function lessonResults(attempts: { mode: string; total: number; correct: number }[]): Map<string, LessonResult> {
  const out = new Map<string, LessonResult>();
  for (const { mode, total, correct } of attempts) {
    if (!isLessonMode(mode) || total < 1) continue;
    const known = out.get(mode);
    const better = !known || correct / total > known.best / known.total;
    const passed = correct >= passMark(total) || !!known?.passed;
    out.set(mode, better ? { best: correct, total, passed } : { ...known, passed });
  }
  return out;
}
