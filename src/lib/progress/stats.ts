import { addDays, dayKey } from "../utils";
import { isDue, statusOf, type CardStatus } from "./srs";
import type { DailyActivity, ReviewLogEntry, SrsRecord } from "./types";

export function items(a: Pick<DailyActivity, "reviews" | "quiz_answers"> | undefined) {
  return a ? a.reviews + a.quiz_answers : 0;
}

/** Merge per-language activity into one row per day. */
export function byDay(activity: DailyActivity[]): Map<string, DailyActivity> {
  const map = new Map<string, DailyActivity>();
  for (const a of activity) {
    const cur = map.get(a.day) ?? { ...a, language_code: "*", reviews: 0, new_cards: 0, quiz_answers: 0, quiz_correct: 0, xp: 0 };
    cur.reviews += a.reviews;
    cur.new_cards += a.new_cards;
    cur.quiz_answers += a.quiz_answers;
    cur.quiz_correct += a.quiz_correct;
    cur.xp += a.xp;
    map.set(a.day, cur);
  }
  return map;
}

/** Consecutive days with practice. Today not done yet doesn't break the streak. */
export function computeStreak(activity: DailyActivity[], now = new Date()) {
  const days = byDay(activity);
  const active = (d: Date) => items(days.get(dayKey(d))) > 0;
  let cursor = new Date(now);
  const doneToday = active(cursor);
  if (!doneToday) cursor = addDays(cursor, -1);
  let streak = 0;
  while (active(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return { streak, doneToday };
}

export function today(activity: DailyActivity[], lang?: string, now = new Date()) {
  const k = dayKey(now);
  const rows = activity.filter((a) => a.day === k && (!lang || a.language_code === lang));
  return rows.reduce(
    (acc, a) => ({
      reviews: acc.reviews + a.reviews,
      new_cards: acc.new_cards + a.new_cards,
      quiz_answers: acc.quiz_answers + a.quiz_answers,
      quiz_correct: acc.quiz_correct + a.quiz_correct,
      xp: acc.xp + a.xp,
    }),
    { reviews: 0, new_cards: 0, quiz_answers: 0, quiz_correct: 0, xp: 0 },
  );
}

export interface Mastery {
  new: number;
  learning: number;
  young: number;
  mature: number;
  seen: number;
}

export function emptyMastery(): Mastery {
  return { new: 0, learning: 0, young: 0, mature: 0, seen: 0 };
}

export function overallMastery(states: Map<string, SrsRecord>): Mastery {
  const m = emptyMastery();
  for (const r of states.values()) {
    const s = statusOf(r);
    m[s]++;
    if (s !== "new") m.seen++;
  }
  return m;
}

/** Mastery grouped by level slug or by topic slug. */
export function masteryBy(states: Map<string, SrsRecord>, by: "level" | "topic"): Map<string, Mastery> {
  const map = new Map<string, Mastery>();
  const add = (slug: string | null, s: CardStatus) => {
    if (!slug) return;
    const m = map.get(slug) ?? emptyMastery();
    m[s]++;
    if (s !== "new") m.seen++;
    map.set(slug, m);
  };
  for (const r of states.values()) {
    const s = statusOf(r);
    if (by === "level") add(r.level_slug, s);
    else for (const t of r.topic_slugs ?? []) add(t, s);
  }
  return map;
}

export function dueCount(states: Map<string, SrsRecord>, now = new Date(), filter?: (r: SrsRecord) => boolean) {
  let n = 0;
  for (const r of states.values()) if (isDue(r, now) && (!filter || filter(r))) n++;
  return n;
}

export function nextDue(states: Map<string, SrsRecord>, now = new Date()): Date | null {
  let best: number | null = null;
  for (const r of states.values()) {
    if (r.state === 0) continue;
    const t = new Date(r.due).getTime();
    if (t > now.getTime() && (best === null || t < best)) best = t;
  }
  return best ? new Date(best) : null;
}

/** Reviews due on each of the next `days` days (index 0 = today incl. overdue). */
export function forecast(states: Map<string, SrsRecord>, days = 7, now = new Date()): number[] {
  const out = new Array(days).fill(0);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  for (const r of states.values()) {
    if (r.state === 0) continue;
    const diff = Math.floor((new Date(r.due).getTime() - start.getTime()) / 86_400_000);
    const idx = Math.max(0, diff);
    if (idx < days) out[idx]++;
  }
  return out;
}

/** True retention: share of mature-ish reviews (not learning steps) you recalled. */
export function retention(logs: ReviewLogEntry[]) {
  const reviews = logs.filter((l) => l.state_before === 2);
  if (!reviews.length) return null;
  const ok = reviews.filter((l) => l.rating > 1).length;
  return { rate: ok / reviews.length, total: reviews.length };
}

export function xpFor(rating: number) {
  return rating === 1 ? 1 : rating === 2 ? 2 : 3;
}
