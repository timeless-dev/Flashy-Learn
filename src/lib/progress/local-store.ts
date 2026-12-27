"use client";

import { bestRound, isGameMode, isOldBest, keepAttempts, oldBests } from "../games.ts";
import { isLessonMode } from "../lessons/results.ts";
import { addDays, dayKey } from "../utils.ts";
import type {
  ActivityDelta,
  DailyActivity,
  ProgressStore,
  QuizAttempt,
  ReviewLogEntry,
  Settings,
  SrsRecord,
} from "./types";

// The app's first name. Renaming the key would lose the progress of everyone learning without an account.
const P = "flashy:v1";
const srsKey = (lang: string) => `${P}:srs:${lang}`;
const logsKey = (lang: string) => `${P}:logs:${lang}`;
const ACTIVITY = `${P}:activity`;
const SETTINGS = `${P}:settings`;
const QUIZ = `${P}:quiz`;
const MAX_LOGS = 5000;
const MAX_QUIZZES = 200;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("localStorage write failed", e);
  }
}

/** All attempts, after taking over best scores from when only those were saved. */
function attempts(): QuizAttempt[] {
  const all = read<QuizAttempt[]>(QUIZ, []);
  if (typeof window === "undefined") return all;
  const keys = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i) ?? "").filter(isOldBest);
  if (!keys.length) return all;
  const now = new Date().toISOString();
  const taken = oldBests(keys.map((k) => [k, window.localStorage.getItem(k) ?? ""])).map((a) => ({ ...a, created_at: now }));
  write(QUIZ, [...all, ...taken]);
  for (const k of keys) window.localStorage.removeItem(k);
  return [...all, ...taken];
}

export const localStore: ProgressStore & {
  languagesWithProgress(): string[];
  allLogs(lang: string): ReviewLogEntry[];
  allActivity(): DailyActivity[];
  attemptsToMove(): QuizAttempt[];
  clearProgress(): void;
} = {
  kind: "local",

  async loadStates(lang) {
    const obj = read<Record<string, SrsRecord>>(srsKey(lang), {});
    return new Map(Object.entries(obj));
  },

  async saveState(rec) {
    const obj = read<Record<string, SrsRecord>>(srsKey(rec.language_code), {});
    obj[rec.card_id] = rec;
    write(srsKey(rec.language_code), obj);
  },

  async deleteState(lang, cardId) {
    const obj = read<Record<string, SrsRecord>>(srsKey(lang), {});
    delete obj[cardId];
    write(srsKey(lang), obj);
  },

  async addLog(log) {
    const logs = read<ReviewLogEntry[]>(logsKey(log.language_code), []);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    logs.push({ ...log, id });
    write(logsKey(log.language_code), logs.slice(-MAX_LOGS));
    return id;
  },

  async deleteLog(lang, id) {
    const logs = read<ReviewLogEntry[]>(logsKey(lang), []);
    write(
      logsKey(lang),
      logs.filter((l) => l.id !== id),
    );
  },

  async loadLogs(lang, sinceDays) {
    const since = addDays(new Date(), -sinceDays).toISOString();
    return read<ReviewLogEntry[]>(logsKey(lang), []).filter((l) => l.reviewed_at >= since);
  },

  async bumpActivity(lang, day, delta) {
    const all = read<Record<string, DailyActivity>>(ACTIVITY, {});
    const k = `${lang}|${day}`;
    const cur: DailyActivity = all[k] ?? {
      day,
      language_code: lang,
      reviews: 0,
      new_cards: 0,
      quiz_answers: 0,
      quiz_correct: 0,
      xp: 0,
    };
    for (const [field, value] of Object.entries(delta)) {
      const f = field as keyof ActivityDelta;
      cur[f] = Math.max(0, (cur[f] ?? 0) + (value ?? 0));
    }
    all[k] = cur;
    write(ACTIVITY, all);
  },

  async loadActivity(sinceDays) {
    const since = dayKey(addDays(new Date(), -sinceDays));
    return Object.values(read<Record<string, DailyActivity>>(ACTIVITY, {})).filter((a) => a.day >= since);
  },

  async recordQuiz(attempt: QuizAttempt) {
    write(QUIZ, keepAttempts([...attempts(), { ...attempt, created_at: new Date().toISOString() }], MAX_QUIZZES));
  },

  async loadBest(board) {
    return bestRound(attempts(), board);
  },

  async loadLessonAttempts(lang) {
    return read<QuizAttempt[]>(QUIZ, []).filter((a) => a.language_code === lang && isLessonMode(a.mode));
  },

  async loadSettings() {
    return read<Partial<Settings> | null>(SETTINGS, null);
  },

  async saveSettings(settings) {
    write(SETTINGS, settings);
  },

  // Helpers used when a guest signs in and their progress is moved to the account.
  languagesWithProgress() {
    if (typeof window === "undefined") return [];
    const langs: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(`${P}:srs:`)) langs.push(k.slice(`${P}:srs:`.length));
    }
    return langs;
  },
  allLogs(lang) {
    return read<ReviewLogEntry[]>(logsKey(lang), []);
  },
  allActivity() {
    return Object.values(read<Record<string, DailyActivity>>(ACTIVITY, {}));
  },
  attemptsToMove() {
    return attempts().filter((a) => isLessonMode(a.mode) || isGameMode(a.mode));
  },
  clearProgress() {
    attempts(); // best scores from before are erased along with the rest
    for (const lang of this.languagesWithProgress()) {
      window.localStorage.removeItem(srsKey(lang));
      window.localStorage.removeItem(logsKey(lang));
    }
    window.localStorage.removeItem(ACTIVITY);
    window.localStorage.removeItem(QUIZ);
  },
};
