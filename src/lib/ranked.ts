"use client";

import { getBrowserSupabase } from "./supabase/client";

// Ranked exams: every 25 learned words unlock one. Questions, marking and points
// all live in the database (supabase/migrations/20261224000000_ranked.sql).

export const RANKED_SIZE = 25;

export type RankedKind = "meaning" | "reverse" | "listening";

export interface RankedExam {
  number: number;
  best: number;
  tries: number;
  total: number;
  /** Started but not finished. */
  open: boolean;
}

export interface RankedStatus {
  nickname: string | null;
  /** Learned words that aren't in an exam yet. */
  waiting: number;
  points: number;
  place: number | null;
  exams: RankedExam[]; // newest first
}

export interface RankedQuestion {
  kind: RankedKind;
  prompt: string;
  pos: string;
  audio_path: string | null;
  options: string[];
}

export interface RankedAttempt {
  attempt: string;
  number: number;
  best: number;
  tries: number;
  questions: RankedQuestion[];
}

export interface RankedReview {
  card_id: string;
  kind: RankedKind;
  term: string;
  meaning: string;
  audio_path: string | null;
  options: string[];
  answer: number;
  chosen: number | null;
}

export interface RankedResult {
  number: number;
  score: number;
  total: number;
  gained: number;
  best: number;
  tries: number;
  points: number;
  place: number | null;
  review: RankedReview[];
}

export interface BoardRow {
  place: number;
  nickname: string;
  points: number;
  perfect: number;
  tries: number;
  me: boolean;
}

export interface Board {
  players: number;
  me: BoardRow | null;
  rows: BoardRow[]; // top 50
}

/** Accounts are off, or the ranked migration hasn't been run on this project yet. */
export class RankedUnavailable extends Error {
  constructor() {
    super("Ranked exams aren't switched on yet.");
  }
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const db = getBrowserSupabase();
  if (!db) throw new RankedUnavailable();
  const { data, error } = await db.rpc(fn, args);
  if (error?.code === "PGRST202" || error?.code === "42883") throw new RankedUnavailable();
  if (error) throw new Error(/failed to fetch|networkerror|load failed/i.test(error.message) ? "No connection. Check your internet and try again." : error.message);
  return data as T;
}

export const getRankedStatus = (lang: string) => call<RankedStatus>("ranked_status", { p_lang: lang });
export const getLeaderboard = (lang: string) => call<Board>("leaderboard", { p_lang: lang });
export const saveNickname = (name: string) => call<string>("set_ranked_nickname", { p_name: name });
export const startRankedExam = (lang: string, number: number, listening: boolean) =>
  call<RankedAttempt>("start_ranked_exam", { p_lang: lang, p_number: number, p_listening: listening });
export const finishRankedExam = (attempt: string, answers: (number | null)[]) =>
  call<RankedResult>("finish_ranked_exam", { p_attempt: attempt, p_answers: answers });
