import "server-only";
import type {
  Card,
  Exam,
  Language,
  Level,
  ListCard,
  Question,
  QuestionStats,
  ScriptCharacter,
  Topic,
} from "../types";
import { parseExample } from "../example";
import { PAPER_PREFIXES } from "../mock-papers";
import { mediaUrl } from "../supabase/config";
import { getPublicSupabase } from "../supabase/server";
import type { ContentSource } from "./source";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const onlyUuids = (ids: string[]) => ids.filter((id) => UUID.test(id));

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Supabase ${what}: ${res.error.message}`);
  return (res.data ?? []) as T;
}

function toCard(r: Row): Card {
  return {
    id: r.id,
    language_code: r.language_code,
    key: r.key,
    type: r.type ?? "word",
    term: r.term,
    romanization: r.romanization,
    pronunciation: r.pronunciation,
    ipa: r.ipa,
    meaning: r.meaning,
    part_of_speech: r.part_of_speech,
    ...parseExample(r.example),
    example_romanization: r.example_romanization,
    example_translation: r.example_translation,
    mnemonic: r.mnemonic,
    notes: r.notes,
    image_url: mediaUrl(r.image_path),
    audio_url: mediaUrl(r.audio_path),
    level_slug: r.level_slug,
    topic_slugs: r.topic_slugs ?? [],
    frequency: r.frequency,
  };
}

const PAGE = 1000;
const NO_TABLE = ["PGRST205", "PGRST200", "42P01"];

const LIST_COLUMNS = "id, type, term, romanization, meaning, audio_path, level_slug, topic_slugs";

function toListCard(r: Row): ListCard {
  return {
    id: r.id,
    type: r.type ?? "word",
    term: r.term,
    romanization: r.romanization,
    meaning: r.meaning,
    audio_url: mediaUrl(r.audio_path),
    level_slug: r.level_slug,
    topic_slugs: r.topic_slugs ?? [],
  };
}

function toQuestion(r: Row): Question {
  return {
    id: r.id,
    key: r.key,
    language_code: r.language_code,
    level_slug: r.level_slug,
    topic_slug: r.topic_slug,
    kind: r.kind,
    instruction: r.instruction,
    instruction_translation: r.instruction_translation,
    passage: r.passage,
    passage_translation: r.passage_translation,
    prompt: r.prompt,
    prompt_translation: r.prompt_translation,
    audio_text: r.audio_text,
    audio_translation: r.audio_translation,
    audio_url: mediaUrl(r.audio_path),
    options: Array.isArray(r.options) ? r.options : [],
    answer: r.answer,
    explanation: r.explanation,
  };
}

export const supabaseSource: ContentSource = {
  async languages() {
    const db = getPublicSupabase();
    return check(await db.from("languages").select("*").order("sort_order"), "languages") as Language[];
  },

  async exams(lang) {
    const db = getPublicSupabase();
    return check(await db.from("exams").select("*").eq("language_code", lang), "exams") as Exam[];
  },

  async levels(lang) {
    const db = getPublicSupabase();
    return check(
      await db.from("level_view").select("*").eq("language_code", lang).order("sort_order"),
      "levels",
    ) as Level[];
  },

  async topics(lang) {
    const db = getPublicSupabase();
    return check(
      await db.from("topic_view").select("*").eq("language_code", lang).order("sort_order"),
      "topics",
    ) as Topic[];
  },

  async cardCount(lang) {
    const db = getPublicSupabase();
    const { count, error } = await db.from("card_view").select("id", { count: "exact", head: true }).eq("language_code", lang);
    if (error) throw new Error(`Supabase cardCount: ${error.message}`);
    return count ?? 0;
  },

  async hiddenCardIds(lang) {
    const db = getPublicSupabase();
    const ids: string[] = [];
    for (;;) {
      const { data, error } = await db
        .from("hidden_cards")
        .select("card_id, cards!inner(language_code)")
        .eq("cards.language_code", lang)
        .order("card_id")
        .range(ids.length, ids.length + PAGE - 1);
      // The admin migration hasn't been run on this project yet, so nothing is hidden.
      if (error && NO_TABLE.includes(error.code)) return [];
      if (error) throw new Error(`Supabase hidden words: ${error.message}`);
      ids.push(...data.map((r) => r.card_id as string));
      if (data.length < PAGE) return ids;
    }
  },

  async listCards(lang, scope, limit, offset) {
    const db = getPublicSupabase();
    let q = db.from("card_view").select(LIST_COLUMNS).eq("language_code", lang);
    if (scope.topic) q = q.contains("topic_slugs", [scope.topic]);
    if (scope.level) q = q.eq("level_slug", scope.level);
    const rows = check(
      await q
        .order("level_order", { ascending: true, nullsFirst: false })
        .order("frequency", { ascending: true, nullsFirst: false })
        .order("key")
        .range(offset, offset + limit - 1),
      "listCards",
    ) as Row[];
    return rows.map(toListCard);
  },

  async cardsByIds(lang, ids) {
    const valid = onlyUuids(ids);
    if (!valid.length) return [];
    const db = getPublicSupabase();
    const rows = check(
      await db.from("card_view").select("*").eq("language_code", lang).in("id", valid),
      "cardsByIds",
    ) as Row[];
    const byId = new Map(rows.map((r) => [r.id, toCard(r)]));
    return valid.map((id) => byId.get(id)).filter((c): c is Card => !!c);
  },

  async cardsByKeys(lang, keys) {
    if (!keys.length) return [];
    const db = getPublicSupabase();
    const rows = check(await db.from("card_view").select("*").eq("language_code", lang).in("key", keys), "cardsByKeys") as Row[];
    const byKey = new Map(rows.map((r) => [r.key, toCard(r)]));
    return keys.map((key) => byKey.get(key)).filter((c): c is Card => !!c);
  },

  async newCards(lang, scope, excludeIds, limit) {
    const db = getPublicSupabase();
    const rows = check(
      await db.rpc("get_new_cards", {
        p_lang: lang,
        p_topic: scope.topic ?? null,
        p_level: scope.level ?? null,
        p_exclude: onlyUuids(excludeIds),
        p_limit: limit,
      }),
      "get_new_cards",
    ) as Row[];
    return rows.map(toCard);
  },

  async randomCards(lang, scope, limit) {
    const db = getPublicSupabase();
    const rows = check(
      await db.rpc("get_random_cards", {
        p_lang: lang,
        p_topic: scope.topic ?? null,
        p_level: scope.level ?? null,
        p_limit: limit,
      }),
      "get_random_cards",
    ) as Row[];
    return rows.map(toCard);
  },

  async randomQuestions(lang, filter, limit) {
    const db = getPublicSupabase();
    const rows = check(
      await db.rpc("get_random_questions", {
        p_lang: lang,
        p_level: filter.level ?? null,
        p_kind: filter.kind ?? null,
        p_limit: limit,
      }),
      "get_random_questions",
    ) as Row[];
    return rows.map(toQuestion);
  },

  async questionStats(lang) {
    const db = getPublicSupabase();
    return check(
      await db.from("question_stats").select("level_slug, kind, count").eq("language_code", lang),
      "question_stats",
    ) as QuestionStats[];
  },

  async paperKeys(lang) {
    const db = getPublicSupabase();
    const rows = check(
      await db.from("questions").select("key").eq("language_code", lang).or(PAPER_PREFIXES.map((p) => `key.like.${p}*`).join(",")),
      "paper keys",
    ) as { key: string }[];
    return rows.map((r) => r.key);
  },

  async paperQuestions(lang, paper) {
    const db = getPublicSupabase();
    const rows = check(
      await db.from("question_view").select("*").eq("language_code", lang).like("key", `${paper}-%`).order("key"),
      "paper questions",
    ) as Row[];
    return rows.map(toQuestion);
  },

  async characters(lang) {
    const db = getPublicSupabase();
    const rows = check(
      await db.from("characters").select("*").eq("language_code", lang).order("sort_order"),
      "characters",
    ) as Row[];
    return rows.map((r) => ({ ...r, audio_url: mediaUrl(r.audio_path) })) as ScriptCharacter[];
  },
};
