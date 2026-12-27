// Progress (per-learner) data. Guests keep it in localStorage; signed-in
// learners keep it in Supabase. Both stores implement ProgressStore.

import type { GameBoard } from "../games";

export type RatingValue = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy

/** The ts-fsrs card, with dates serialised as ISO strings. */
export interface StoredFsrsCard {
  stability: number;
  stabilityFast?: number;
  difficulty: number;
  state: number;
  scheduleStatus?: string;
  dueAt: string;
  lastReviewAt: string | null;
  cardId: string;
  reps: number;
  lapses: number;
  scheduledDays: number;
  learningStep?: number;
  [key: string]: unknown;
}

export interface SrsRecord {
  card_id: string;
  language_code: string;
  due: string;
  state: number; // 0 new, 1 learning, 2 review, 3 relearning
  stability: number;
  reps: number;
  lapses: number;
  last_review: string | null;
  level_slug: string | null;
  topic_slugs: string[];
  fsrs: StoredFsrsCard;
}

export interface ReviewLogEntry {
  id?: string;
  card_id: string;
  language_code: string;
  rating: RatingValue;
  state_before: number;
  reviewed_at: string;
  duration_ms: number;
  mode: string;
}

export interface DailyActivity {
  day: string; // YYYY-MM-DD (learner's local day)
  language_code: string;
  reviews: number;
  new_cards: number;
  quiz_answers: number;
  quiz_correct: number;
  xp: number;
}

export type ActivityDelta = Partial<Omit<DailyActivity, "day" | "language_code">>;

export type RomanizationMode = "always" | "after-reveal" | "never";
export type Direction = "recognition" | "production" | "mixed";

export interface Settings {
  dailyGoal: number; // items per day (reviews + quiz answers)
  newPerDay: number; // new flashcards introduced per day
  romanization: RomanizationMode;
  /** Romanization on the cards of a game, once switched there. Until then a game goes by the setting above. */
  gameRomanization?: boolean;
  autoplayAudio: boolean;
  speechRate: number;
  direction: Direction;
  sessionSize: number;
  /** Which defaults these were saved with, so that readSettings can tell an old default from a choice. */
  version: number;
}

export const DEFAULT_SETTINGS: Settings = {
  dailyGoal: 30,
  newPerDay: 10,
  romanization: "always",
  autoplayAudio: true,
  speechRate: 0.9,
  direction: "recognition",
  sessionSize: 20,
  version: 2,
};

/**
 * Saved settings on top of the defaults. Until version 2 romanization started as "after-reveal", and changing any
 * setting saved that along with it, so an old "after-reveal" is taken for the old default. "never" was always a choice.
 */
export function readSettings(saved: Partial<Settings> | null): Settings {
  const settings = { ...DEFAULT_SETTINGS, ...saved, version: DEFAULT_SETTINGS.version };
  if ((saved?.version ?? 1) < 2 && settings.romanization === "after-reveal") settings.romanization = DEFAULT_SETTINGS.romanization;
  return settings;
}

export interface QuizAttempt {
  language_code: string;
  mode: string;
  topic_slug: string | null;
  level_slug: string | null;
  total: number;
  correct: number;
  duration_ms: number;
  created_at?: string;
}

export interface ProgressStore {
  kind: "local" | "remote";
  loadStates(lang: string): Promise<Map<string, SrsRecord>>;
  saveState(rec: SrsRecord): Promise<void>;
  deleteState(lang: string, cardId: string): Promise<void>;
  addLog(log: ReviewLogEntry): Promise<string | undefined>;
  deleteLog(lang: string, id: string): Promise<void>;
  loadLogs(lang: string, sinceDays: number): Promise<ReviewLogEntry[]>;
  bumpActivity(lang: string, day: string, delta: ActivityDelta): Promise<void>;
  loadActivity(sinceDays: number): Promise<DailyActivity[]>;
  recordQuiz(attempt: QuizAttempt): Promise<void>;
  /** The best score on a board: the fewest tries or the shortest time. */
  loadBest(board: GameBoard): Promise<number | null>;
  /** Every attempt at a lesson or checkpoint in this language. */
  loadLessonAttempts(lang: string): Promise<Pick<QuizAttempt, "mode" | "total" | "correct">[]>;
  loadSettings(): Promise<Partial<Settings> | null>;
  saveSettings(settings: Settings): Promise<void>;
}
