"use client";

import { getBrowserSupabase } from "./supabase/client";
import type { CardType, ColorKey } from "./types";

// The admin panel. Every function here runs in the database, which checks that the
// caller is an admin before it answers (supabase/migrations/*_admin.sql).

export const ADMIN_MIGRATION = "supabase/migrations/20261226000000_admin.sql";

/** The database is missing the admin functions. */
export class AdminUnavailable extends Error {
  constructor() {
    super("The admin panel isn’t switched on yet.");
  }
}

export class NotAdmin extends Error {
  constructor() {
    super("This account can’t do that any more. Sign in again with an admin account.");
  }
}

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const db = getBrowserSupabase();
  if (!db) throw new AdminUnavailable();
  const { data, error } = await db.rpc(fn, args);
  if (error?.code === "PGRST202" || error?.code === "42883") throw new AdminUnavailable();
  if (error?.code === "42501") throw new NotAdmin();
  if (error) throw new Error(/failed to fetch|networkerror|load failed/i.test(error.message) ? "No connection. Check your internet and try again." : error.message);
  return data as T;
}

// ── Access ───────────────────────────────────────────────────────────────────

export const isAdmin = () => call<boolean>("is_admin");

/** Makes the site show saved content now. False when it will only catch up later. */
export async function refreshSite(): Promise<boolean> {
  try {
    const { data } = (await getBrowserSupabase()?.auth.getSession()) ?? {};
    const res = await fetch("/api/admin/refresh", { method: "POST", headers: { Authorization: `Bearer ${data?.session?.access_token ?? ""}` } });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Figures ──────────────────────────────────────────────────────────────────

export interface Totals {
  visitors: number;
  new: number;
  returning: number;
  visits: number;
  pages: number;
}

export interface LogEntry {
  id: number;
  at: string;
  admin: string | null;
  action: string;
  label: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface Overview {
  now: Totals & { signups: number };
  /** The same number of days of last month. */
  before: Totals & { signups: number };
  /** The day counting began. Null before the first visitor. */
  since: string | null;
  open_reports: number;
  log: LogEntry[];
}

export interface Named {
  name: string;
  visitors: number;
}

export interface Back {
  of: number;
  came: number;
}

export interface Audience extends Totals {
  days: { day: string; visitors: number }[];
  weeks: { week: string; to: string; visitors: number }[];
  back: { d1: Back; d7: Back; d30: Back };
  countries: Named[];
  devices: Named[];
  languages: Named[];
  sources: Named[];
  learners: { month: string; count: number }[];
  /** The day counting began. Null before the first visitor. */
  since: string | null;
}

export const getOverview = () => call<Overview>("admin_overview");
/** `month` is "2026-12". */
export const getAudience = (month: string) => call<Audience>("admin_audience", { p_month: `${month}-01` });

// ── Words ────────────────────────────────────────────────────────────────────

export interface WordRow {
  id: string;
  term: string;
  romanization: string | null;
  pronunciation: string | null;
  meaning: string;
  type: CardType;
  level_slug: string | null;
  hidden: boolean;
}

export interface WordFields {
  type: CardType;
  term: string;
  meaning: string;
  romanization: string | null;
  pronunciation: string | null;
  ipa: string | null;
  part_of_speech: string | null;
  example: string | null;
  example_romanization: string | null;
  example_translation: string | null;
  mnemonic: string | null;
  notes: string | null;
  level_slug: string | null;
  topic_slugs: string[];
}

export interface Word extends WordFields {
  id: string;
  language_code: string;
  hidden: boolean;
  /** Goes back unchanged when saving, so a newer version is never overwritten. */
  updated_at: string;
}

export interface WordFilter {
  lang: string;
  search?: string | null;
  topic?: string | null;
  level?: string | null;
  hidden?: boolean | null;
}

export const PAGE = 50;

export const CHANGED = "This word changed since you opened it.";

export const getWords = (f: WordFilter, page: number) =>
  call<{ total: number; rows: WordRow[] }>("admin_words", {
    p_lang: f.lang,
    p_search: f.search || null,
    p_topic: f.topic || null,
    p_level: f.level || null,
    p_hidden: f.hidden ?? null,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
export const getWord = (id: string) => call<Word>("admin_word", { p_id: id });
export const getSameTerm = (lang: string, term: string, except: string | null) =>
  call<{ id: string; meaning: string }[]>("admin_same_term", { p_lang: lang, p_term: term, p_except: except });
/** Pass null as `old` to add a word. */
export const saveWord = (lang: string, word: WordFields, old: Word | null) =>
  call<string>("admin_save_word", { p_id: old?.id ?? null, p_word: { ...word, language_code: lang }, p_seen: old?.updated_at ?? null });
export const setWordHidden = (id: string, hidden: boolean) => call<void>("admin_set_word_hidden", { p_id: id, p_hidden: hidden });

// ── Categories ───────────────────────────────────────────────────────────────

export interface TopicFields {
  name: string;
  native_name: string | null;
  description: string | null;
  icon: string | null;
  color: ColorKey | null;
}

export interface AdminTopic extends TopicFields {
  id: string;
  slug: string;
  hidden: boolean;
  words: number;
}

export interface AdminLevel {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  words: number;
}

export const getCategories = (lang: string) => call<{ topics: AdminTopic[]; levels: AdminLevel[] }>("admin_topics", { p_lang: lang });
/** `before` is the category as it was opened: the save is refused when somebody changed it meanwhile. */
export const saveTopic = (before: AdminTopic | null, lang: string, topic: TopicFields) => call<string>("admin_save_topic", { p_id: before?.id ?? null, p_lang: lang, p_topic: { ...topic, before } });
export const setTopicHidden = (id: string, hidden: boolean) => call<void>("admin_set_topic_hidden", { p_id: id, p_hidden: hidden });
export const orderTopics = (lang: string, ids: string[]) => call<void>("admin_order_topics", { p_lang: lang, p_ids: ids });
export const saveLevel = (id: string, name: string, description: string) => call<void>("admin_save_level", { p_id: id, p_name: name, p_description: description });

// ── Reports ──────────────────────────────────────────────────────────────────

export type ReportStatus = "open" | "fixed" | "dismissed";
export type ReportReason = "meaning" | "reading" | "example" | "other";

export interface ReportedWord {
  card_id: string;
  language_code: string;
  term: string;
  meaning: string;
  hidden: boolean;
  count: number;
  reports: { reason: ReportReason; note: string | null; created_at: string }[];
}

export const getReports = (status: ReportStatus) => call<ReportedWord[]>("admin_reports", { p_status: status });
export const resolveReports = (card: string, status: "fixed" | "dismissed") => call<void>("admin_resolve_reports", { p_card: card, p_status: status });

// ── Feedback ─────────────────────────────────────────────────────────────────

export const FEEDBACK_MIGRATION = "supabase/migrations/20261231000000_feedback.sql";

export type FeedbackStatus = "open" | "done";

export interface Feedback {
  id: number;
  message: string;
  /** The page it was sent from. */
  page: string | null;
  /** Null for a guest. */
  email: string | null;
  created_at: string;
}

const feedbackCall = <T>(fn: string, args: Record<string, unknown>) =>
  call<T>(fn, args).catch((e: Error) => {
    throw e instanceof AdminUnavailable ? new Error(`Feedback isn’t switched on yet. Run ${FEEDBACK_MIGRATION} in the Supabase SQL editor.`) : e;
  });

export const getFeedback = (status: FeedbackStatus) => feedbackCall<Feedback[]>("admin_feedback", { p_status: status });
export const settleFeedback = (id: number, status: FeedbackStatus) => feedbackCall<void>("admin_settle_feedback", { p_id: id, p_status: status });

// ── Users ────────────────────────────────────────────────────────────────────

export interface UserRow {
  id: string;
  email: string | null;
  joined: string;
  last_active: string | null;
  languages: string[];
  words: number;
  nickname: string | null;
  locked: boolean;
  blocked: boolean;
  admin: boolean;
}

export const getUsers = (search: string, page: number) =>
  call<{ total: number; rows: UserRow[] }>("admin_users", { p_search: search || null, p_limit: PAGE, p_offset: page * PAGE });
export const setBlocked = (id: string, blocked: boolean) => call<void>("admin_set_blocked", { p_user: id, p_blocked: blocked });
export const renamePlayer = (id: string, name: string) => call<string>("admin_rename_player", { p_user: id, p_name: name });
