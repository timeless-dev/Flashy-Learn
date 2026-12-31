import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "../supabase/config";
import { buildPapers } from "../mock-papers";
import type { CardDetail, ListCard, QuestionKind, Scope } from "../types";
import { demoSource } from "./demo";
import { readableCard, readableQuestion, withReadings } from "./readings";
import { supabaseSource } from "./supabase";

// Content is public and rarely changes, so it is cached for hours and tagged
// "content". Seeding (/api/revalidate) and saving in the admin panel
// (/api/admin/refresh) refresh it right away.
const source = isSupabaseConfigured ? supabaseSource : demoSource;

export const CONTENT_TAG = "content";

export async function getLanguages() {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.languages();
}

export async function getActiveLanguages() {
  return (await getLanguages()).filter((l) => l.is_active);
}

export async function getLanguage(code: string) {
  return (await getLanguages()).find((l) => l.code === code) ?? null;
}

export async function getExams(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.exams(lang);
}

/** What the exam of each open language is called, by language code: "TOPIK" for Korean. */
export async function getExamNames(): Promise<Record<string, string>> {
  const named = await Promise.all((await getActiveLanguages()).map(async (l) => [l.code, (await getExams(l.code))[0]?.name] as const));
  return Object.fromEntries(named.filter((n): n is [string, string] => !!n[1]));
}

export async function getLevels(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.levels(lang);
}

export async function getTopics(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return (await source.topics(lang)).map((t) => ({ ...t, description: withReadings(t.description, lang) }));
}

export async function getTopic(lang: string, slug: string) {
  return (await getTopics(lang)).find((t) => t.slug === slug) ?? null;
}

export async function getLevel(lang: string, slug: string) {
  return (await getLevels(lang)).find((l) => l.slug === slug) ?? null;
}

export async function getCardCount(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.cardCount(lang);
}

export async function getHiddenCardIds(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.hiddenCardIds(lang);
}

/** Supabase returns at most this many rows per request. */
const PAGE_SIZE = 1000;

/** Every word of a topic or level, most useful first, with only what the list shows. */
export async function getDeckCards(lang: string, scope: Scope) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  const deck = { topic: scope.topic ?? null, level: scope.level ?? null };
  const cards: ListCard[] = [];
  for (;;) {
    const page = await source.listCards(lang, deck, PAGE_SIZE, cards.length);
    cards.push(...page);
    if (page.length < PAGE_SIZE) return cards.map((c) => ({ ...c, meaning: withReadings(c.meaning, lang) }));
  }
}

export async function getCharacters(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return (await source.characters(lang)).map((c) => ({
    ...c,
    sound_hint: withReadings(c.sound_hint, lang, true),
    mnemonic: withReadings(c.mnemonic, lang, true),
    example_meaning: withReadings(c.example_meaning, lang, true),
  }));
}

export async function getQuestionStats(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return source.questionStats(lang);
}

/** Complete mock papers (e.g. full TOPIK I and TOPIK II tests) available for this language. */
export async function getMockPapers(lang: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return buildPapers(await source.paperKeys(lang));
}

export async function getCardsByKeys(lang: string, keys: string[]) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return (await source.cardsByKeys(lang, keys)).map(readableCard);
}

// ── Uncached: per-session / random reads used by the API routes ──────────────

export async function getCardsByIds(lang: string, ids: string[]) {
  return (await source.cardsByIds(lang, ids)).map(readableCard);
}

/** What an opened row of a word list shows, for each id that exists. */
export async function getCardDetails(lang: string, ids: string[]): Promise<CardDetail[]> {
  const cards = await getCardsByIds(lang, ids);
  return cards.map((c) => ({
    id: c.id,
    pronunciation: c.pronunciation,
    ipa: c.ipa,
    part_of_speech: c.part_of_speech,
    example: c.example,
    example_marks: c.example_marks,
    example_romanization: c.example_romanization,
    example_translation: c.example_translation,
    mnemonic: c.mnemonic,
    notes: c.notes,
  }));
}

/** Every word of a topic or level with all its details, in the order of its list. */
export async function getFullDeck(lang: string, scope: Scope) {
  const ids = (await getDeckCards(lang, scope)).map((c) => c.id);
  const groups = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, (i + 1) * 100));
  return (await Promise.all(groups.map((g) => getCardsByIds(lang, g)))).flat();
}

export async function getNewCards(lang: string, scope: Scope, excludeIds: string[], limit: number) {
  return (await source.newCards(lang, scope, excludeIds, limit)).map(readableCard);
}

export async function getRandomCards(lang: string, scope: Scope, limit: number) {
  return (await source.randomCards(lang, scope, limit)).map(readableCard);
}

export async function getPaperQuestions(lang: string, paper: string) {
  return (await source.paperQuestions(lang, paper)).map(readableQuestion);
}

export async function getRandomQuestions(
  lang: string,
  filter: { level?: string | null; kind?: QuestionKind | null },
  limit: number,
) {
  return (await source.randomQuestions(lang, filter, limit)).map(readableQuestion);
}
