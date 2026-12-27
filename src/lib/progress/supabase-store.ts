"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { gameMode, SCORE, type GameBoard } from "../games.ts";
import { addDays, dayKey } from "../utils.ts";
import type {
  ActivityDelta,
  DailyActivity,
  ProgressStore,
  QuizAttempt,
  ReviewLogEntry,
  SrsRecord,
} from "./types";

const PAGE = 1000;

function fail(what: string, error: { message: string } | null) {
  if (error) throw new Error(`${what}: ${error.message}`);
}

export function createRemoteStore(db: SupabaseClient, userId: string): ProgressStore & {
  upsertStates(recs: SrsRecord[]): Promise<void>;
  insertLogs(logs: ReviewLogEntry[]): Promise<void>;
  insertQuizzes(attempts: QuizAttempt[]): Promise<void>;
} {
  const store = {
    kind: "remote" as const,

    async loadStates(lang: string) {
      const map = new Map<string, SrsRecord>();
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("user_cards")
          .select("card_id, language_code, due, state, stability, reps, lapses, last_review, level_slug, topic_slugs, fsrs")
          .eq("user_id", userId)
          .eq("language_code", lang)
          .range(from, from + PAGE - 1);
        fail("load progress", error);
        for (const r of data ?? []) map.set(r.card_id, r as SrsRecord);
        if (!data || data.length < PAGE) break;
      }
      return map;
    },

    async saveState(rec: SrsRecord) {
      const { error } = await db.from("user_cards").upsert({ ...rec, user_id: userId }, { onConflict: "user_id,card_id" });
      fail("save progress", error);
    },

    async upsertStates(recs: SrsRecord[]) {
      for (let i = 0; i < recs.length; i += 500) {
        const chunk = recs.slice(i, i + 500).map((r) => ({ ...r, user_id: userId }));
        const { error } = await db.from("user_cards").upsert(chunk, { onConflict: "user_id,card_id" });
        fail("sync progress", error);
      }
    },

    async deleteState(_lang: string, cardId: string) {
      const { error } = await db.from("user_cards").delete().eq("user_id", userId).eq("card_id", cardId);
      fail("undo", error);
    },

    async addLog(log: ReviewLogEntry) {
      const { id: _ignored, ...rest } = log;
      void _ignored;
      const { data, error } = await db
        .from("review_logs")
        .insert({ ...rest, user_id: userId })
        .select("id")
        .single();
      fail("log review", error);
      return data ? String(data.id) : undefined;
    },

    async insertLogs(logs: ReviewLogEntry[]) {
      for (let i = 0; i < logs.length; i += 500) {
        const chunk = logs.slice(i, i + 500).map(({ id: _id, ...l }) => {
          void _id;
          return { ...l, user_id: userId };
        });
        const { error } = await db.from("review_logs").insert(chunk);
        fail("sync logs", error);
      }
    },

    async deleteLog(_lang: string, id: string) {
      const { error } = await db.from("review_logs").delete().eq("user_id", userId).eq("id", id);
      fail("undo log", error);
    },

    async loadLogs(lang: string, sinceDays: number) {
      const since = addDays(new Date(), -sinceDays).toISOString();
      const out: ReviewLogEntry[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("review_logs")
          .select("id, card_id, language_code, rating, state_before, reviewed_at, duration_ms, mode")
          .eq("user_id", userId)
          .eq("language_code", lang)
          .gte("reviewed_at", since)
          .order("reviewed_at")
          .range(from, from + PAGE - 1);
        fail("load history", error);
        out.push(...((data ?? []) as ReviewLogEntry[]));
        if (!data || data.length < PAGE) break;
      }
      return out;
    },

    async bumpActivity(lang: string, day: string, delta: ActivityDelta) {
      const { error } = await db.rpc("bump_activity", {
        p_lang: lang,
        p_day: day,
        p_reviews: delta.reviews ?? 0,
        p_new_cards: delta.new_cards ?? 0,
        p_quiz_answers: delta.quiz_answers ?? 0,
        p_quiz_correct: delta.quiz_correct ?? 0,
        p_xp: delta.xp ?? 0,
      });
      fail("record activity", error);
    },

    async loadActivity(sinceDays: number) {
      const { data, error } = await db
        .from("daily_activity")
        .select("day, language_code, reviews, new_cards, quiz_answers, quiz_correct, xp")
        .eq("user_id", userId)
        .gte("day", dayKey(addDays(new Date(), -sinceDays)));
      fail("load activity", error);
      return (data ?? []) as DailyActivity[];
    },

    async recordQuiz(attempt) {
      const { error } = await db.from("quiz_attempts").insert({ ...attempt, user_id: userId });
      fail("save quiz", error);
    },

    async insertQuizzes(attempts: QuizAttempt[]) {
      if (!attempts.length) return;
      const { error } = await db.from("quiz_attempts").insert(attempts.map((a) => ({ ...a, user_id: userId })));
      fail("sync lessons and games", error);
    },

    async loadBest(board: GameBoard) {
      const score = SCORE[board.game];
      let q = db.from("quiz_attempts").select("total, duration_ms").eq("user_id", userId).eq("language_code", board.lang).eq("mode", gameMode(board.game));
      if (board.game === "memory") q = q.eq("correct", board.pairs);
      else {
        q = board.topic ? q.eq("topic_slug", board.topic) : q.is("topic_slug", null);
        q = board.level ? q.eq("level_slug", board.level) : q.is("level_slug", null);
      }
      const { data, error } = await q.gt(score, 0).order(score, { ascending: true }).limit(1);
      fail("load best score", error);
      return data?.[0]?.[score] ?? null;
    },

    async loadLessonAttempts(lang: string) {
      const { data, error } = await db
        .from("quiz_attempts")
        .select("mode, total, correct")
        .eq("user_id", userId)
        .eq("language_code", lang)
        .or("mode.like.lesson:*,mode.like.checkpoint:*")
        .order("correct", { ascending: false }) // past the row limit, the best ones matter
        .limit(PAGE);
      fail("load lessons", error);
      return data ?? [];
    },

    async loadSettings() {
      const { data, error } = await db.from("profiles").select("settings").eq("id", userId).maybeSingle();
      fail("load settings", error);
      const s = data?.settings;
      return s && Object.keys(s).length ? s : null;
    },

    async saveSettings(settings) {
      const { error } = await db.from("profiles").upsert({ id: userId, settings }, { onConflict: "id" });
      fail("save settings", error);
    },
  } satisfies ProgressStore & Record<string, unknown>;
  return store;
}
