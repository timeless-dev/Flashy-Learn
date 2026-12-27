"use client";

// Spaced repetition with FSRS (Free Spaced Repetition Scheduler) via ts-fsrs.
// FSRS models each card's memory stability and schedules the next review right
// before you'd forget it — the most efficient way to move words into long-term memory.

import { DefaultScheduler, Rating } from "ts-fsrs";
import type { Card } from "../types";
import type { RatingValue, SrsRecord, StoredFsrsCard } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;

let schedulerPromise: Promise<Scheduler> | null = null;

export function getScheduler(): Promise<Scheduler> {
  if (!schedulerPromise) {
    schedulerPromise = DefaultScheduler({
      desiredRetention: 0.9,
      enableShortTerm: true,
      learningSteps: ["1m", "10m"],
      relearningSteps: ["10m"],
      enableFuzz: true,
      maximumInterval: 3650,
      // FSRS-7 may otherwise skip the learning steps on a brand-new card (Good → ~5 days).
      // New words should come back within the same session first: 1m → 10m → graduate.
      allowModelOverride: false,
    } as any);
  }
  return schedulerPromise;
}

export const RATINGS: { value: RatingValue; label: string; hint: string }[] = [
  { value: Rating.Again as RatingValue, label: "Again", hint: "Didn't know" },
  { value: Rating.Hard as RatingValue, label: "Hard", hint: "Barely" },
  { value: Rating.Good as RatingValue, label: "Good", hint: "Got it" },
  { value: Rating.Easy as RatingValue, label: "Easy", hint: "Instant" },
];

function hydrate(stored: StoredFsrsCard): any {
  return {
    ...stored,
    dueAt: new Date(stored.dueAt),
    lastReviewAt: stored.lastReviewAt ? new Date(stored.lastReviewAt) : null,
  };
}

function dehydrate(card: any): StoredFsrsCard {
  return JSON.parse(JSON.stringify(card)) as StoredFsrsCard;
}

function fsrsCardFor(scheduler: Scheduler, record: SrsRecord | null | undefined, cardId: string, now: Date): any {
  if (record?.fsrs) {
    try {
      return hydrate(record.fsrs);
    } catch {
      /* fall through to a fresh card */
    }
  }
  return (scheduler as any).newCard({ now, cardId });
}

function toRecord(fsrs: any, card: Card): SrsRecord {
  const stored = dehydrate(fsrs);
  return {
    card_id: card.id,
    language_code: card.language_code,
    due: stored.dueAt,
    state: stored.state,
    stability: stored.stability,
    reps: stored.reps,
    lapses: stored.lapses,
    last_review: stored.lastReviewAt,
    level_slug: card.level_slug,
    topic_slugs: card.topic_slugs,
    fsrs: stored,
  };
}

/** Milliseconds until the next review for each rating (shown on the buttons). */
export function previewIntervals(
  scheduler: Scheduler,
  record: SrsRecord | null | undefined,
  card: Card,
  now = new Date(),
): Record<RatingValue, number> {
  const fsrs = fsrsCardFor(scheduler, record, card.id, now);
  const out = { 1: 60_000, 2: 360_000, 3: 600_000, 4: 86_400_000 } as Record<RatingValue, number>;
  try {
    for (const item of (scheduler as any).preview({ card: fsrs, now })) {
      out[item.grade as RatingValue] = new Date(item.card.dueAt).getTime() - now.getTime();
    }
  } catch (e) {
    console.warn("FSRS preview failed", e);
  }
  return out;
}

export function applyRating(
  scheduler: Scheduler,
  record: SrsRecord | null | undefined,
  card: Card,
  rating: RatingValue,
  now = new Date(),
): SrsRecord {
  const fsrs = fsrsCardFor(scheduler, record, card.id, now);
  const result = (scheduler as any).review({ card: fsrs, grade: rating, now });
  return toRecord(result.card, card);
}

export type CardStatus = "new" | "learning" | "young" | "mature";

/** Mature = stable for 3+ weeks — the usual "you really know this" threshold. */
export function statusOf(record: SrsRecord | null | undefined): CardStatus {
  if (!record || record.state === 0) return "new";
  if (record.state === 1 || record.state === 3) return "learning";
  return record.stability >= 21 ? "mature" : "young";
}

export function isDue(record: SrsRecord, now = new Date()): boolean {
  return record.state !== 0 && new Date(record.due).getTime() <= now.getTime();
}
