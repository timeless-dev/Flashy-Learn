import "server-only";
// Demo source: serves the JSON in /content when Supabase isn't configured yet.
// The same JSON files are what `npm run seed` uploads to Supabase.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  Card,
  CardType,
  ColorKey,
  Exam,
  Language,
  Level,
  Question,
  QuestionKind,
  QuestionStats,
  Scope,
  ScriptCharacter,
  Topic,
} from "../types";
import { parseExample } from "../example";
import { isPaperKey } from "../mock-papers";
import { shuffle } from "../utils";
import type { ContentSource } from "./source";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

interface Bundle {
  exams: Exam[];
  levels: Level[];
  topics: Topic[];
  cards: Card[];
  questions: Question[];
  characters: ScriptCharacter[];
}

const readJson = async (...path: string[]): Promise<Raw[]> => JSON.parse(await readFile(join(process.cwd(), "content", ...path), "utf8"));

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

function build(lang: string, raw: Record<string, Raw[]>): Bundle {
  const levelOrder = new Map<string, number>();
  for (const l of raw.levels ?? []) levelOrder.set(l.slug, l.sort_order ?? 0);

  const cards: Card[] = (raw.cards ?? []).map((c) => ({
    id: c.key,
    language_code: lang,
    key: c.key,
    type: (c.type ?? "word") as CardType,
    term: c.term,
    romanization: str(c.romanization),
    pronunciation: str(c.pronunciation),
    ipa: str(c.ipa),
    meaning: c.meaning,
    part_of_speech: str(c.part_of_speech),
    ...parseExample(c.example),
    example_romanization: str(c.example_romanization),
    example_translation: str(c.example_translation),
    mnemonic: str(c.mnemonic),
    notes: str(c.notes),
    image_url: str(c.image) && /^(https?:)?\//.test(c.image) ? c.image : null,
    audio_url: str(c.audio) && /^(https?:)?\//.test(c.audio) ? c.audio : null,
    level_slug: str(c.level),
    topic_slugs: Array.isArray(c.topics) ? c.topics : [],
    frequency: typeof c.frequency === "number" ? c.frequency : null,
  }));

  cards.sort(
    (a, b) =>
      (levelOrder.get(a.level_slug ?? "") ?? 99) - (levelOrder.get(b.level_slug ?? "") ?? 99) ||
      (a.frequency ?? 1e9) - (b.frequency ?? 1e9) ||
      a.key.localeCompare(b.key),
  );

  const countBy = (pred: (c: Card) => boolean) => cards.filter(pred).length;

  return {
    exams: (raw.exams ?? []).map((e) => ({
      id: `${lang}:${e.slug}`,
      language_code: lang,
      slug: e.slug,
      name: e.name,
      full_name: str(e.full_name),
      description: str(e.description),
    })),
    levels: (raw.levels ?? [])
      .map((l) => ({
        id: `${lang}:${l.slug}`,
        language_code: lang,
        exam_slug: str(l.exam),
        slug: l.slug,
        tier: str(l.tier),
        name: l.name,
        cefr: str(l.cefr),
        description: str(l.description),
        target_words: typeof l.target_words === "number" ? l.target_words : null,
        sort_order: l.sort_order ?? 0,
        card_count: countBy((c) => c.level_slug === l.slug),
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
    topics: (raw.topics ?? [])
      .map((t) => ({
        id: `${lang}:${t.slug}`,
        language_code: lang,
        slug: t.slug,
        name: t.name,
        native_name: str(t.native_name),
        description: str(t.description),
        icon: str(t.icon),
        color: (str(t.color) as ColorKey) ?? null,
        sort_order: t.sort_order ?? 0,
        card_count: countBy((c) => c.topic_slugs.includes(t.slug)),
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
    cards,
    questions: (raw.questions ?? []).map((q) => ({
      id: q.key,
      key: q.key,
      language_code: lang,
      level_slug: str(q.level),
      topic_slug: str(q.topic),
      kind: (q.kind ?? "vocabulary") as QuestionKind,
      instruction: str(q.instruction),
      instruction_translation: str(q.instruction_translation),
      passage: str(q.passage),
      passage_translation: str(q.passage_translation),
      prompt: str(q.prompt),
      prompt_translation: str(q.prompt_translation),
      audio_text: str(q.audio_text),
      audio_translation: str(q.audio_translation),
      audio_url: null,
      options: (q.options ?? []).map((o: Raw) => ({ text: o.text, translation: str(o.translation) })),
      answer: q.answer ?? 0,
      explanation: str(q.explanation),
    })),
    characters: (raw.characters ?? [])
      .map((ch, i) => ({
        id: `${lang}:${ch.char}`,
        language_code: lang,
        char: ch.char,
        name: str(ch.name),
        kind: ch.kind,
        romanization: str(ch.romanization),
        ipa: str(ch.ipa),
        sound_hint: str(ch.sound_hint),
        sample_syllable: str(ch.sample_syllable),
        example_term: str(ch.example_term),
        example_romanization: str(ch.example_romanization),
        example_meaning: str(ch.example_meaning),
        mnemonic: str(ch.mnemonic),
        audio_url: null,
        sort_order: ch.sort_order ?? i,
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
  };
}

// Each language is several megabytes, so it is only read once somebody opens it.
const bundles = new Map<string, Promise<Bundle>>();
function bundle(lang: string): Promise<Bundle> {
  let b = bundles.get(lang);
  if (!b) {
    b = (async () => {
      // Codes come from the address bar: only folders of listed languages are read.
      const known = (await readJson("languages.json")).some((l) => l.code === lang);
      const files = ["exams", "levels", "topics", "cards", "questions", "characters"];
      const raw = await Promise.all(files.map((f) => (known ? readJson(lang, `${f}.json`).catch(() => []) : [])));
      return build(lang, Object.fromEntries(files.map((f, i) => [f, raw[i]])));
    })();
    bundles.set(lang, b);
  }
  return b;
}

function inScope(c: Card, scope: Scope) {
  if (scope.topic && !c.topic_slugs.includes(scope.topic)) return false;
  if (scope.level && c.level_slug !== scope.level) return false;
  return true;
}

export const demoSource: ContentSource = {
  async languages() {
    return (await readJson("languages.json"))
      .map((l) => ({
        code: l.code,
        name: l.name,
        native_name: l.native_name,
        flag: str(l.flag),
        tts_locale: l.tts_locale,
        script_name: str(l.script_name),
        has_romanization: !!l.has_romanization,
        is_active: !!l.is_active,
        sort_order: l.sort_order ?? 0,
        accent: (str(l.accent) as ColorKey) ?? null,
        tagline: str(l.tagline),
      }))
      .sort((a, b) => a.sort_order - b.sort_order) as Language[];
  },
  async exams(lang) {
    return (await bundle(lang)).exams;
  },
  async levels(lang) {
    return (await bundle(lang)).levels;
  },
  async topics(lang) {
    return (await bundle(lang)).topics;
  },
  async cardCount(lang) {
    return (await bundle(lang)).cards.length;
  },
  async hiddenCardIds() {
    return [];
  },
  async listCards(lang, scope, limit, offset) {
    return (await bundle(lang))
      .cards.filter((c) => inScope(c, scope))
      .slice(offset, offset + limit)
      .map(({ id, type, term, romanization, meaning, audio_url, level_slug, topic_slugs }) => ({
        id,
        type,
        term,
        romanization,
        meaning,
        audio_url,
        level_slug,
        topic_slugs,
      }));
  },
  async cardsByIds(lang, ids) {
    const set = new Set(ids);
    const byId = new Map((await bundle(lang)).cards.filter((c) => set.has(c.id)).map((c) => [c.id, c]));
    return ids.map((id) => byId.get(id)).filter((c): c is Card => !!c);
  },
  async cardsByKeys(lang, keys) {
    return this.cardsByIds(lang, keys); // here a word's id is its key
  },
  async newCards(lang, scope, excludeIds, limit) {
    const ex = new Set(excludeIds);
    return (await bundle(lang))
      .cards.filter((c) => inScope(c, scope) && !ex.has(c.id))
      .slice(0, limit);
  },
  async randomCards(lang, scope, limit) {
    return shuffle((await bundle(lang)).cards.filter((c) => inScope(c, scope))).slice(0, limit);
  },
  async randomQuestions(lang, filter, limit) {
    return shuffle(
      (await bundle(lang)).questions.filter(
        (q) => (!filter.level || q.level_slug === filter.level) && (!filter.kind || q.kind === filter.kind),
      ),
    ).slice(0, limit);
  },
  async questionStats(lang) {
    const map = new Map<string, QuestionStats>();
    for (const q of (await bundle(lang)).questions) {
      const k = `${q.level_slug}|${q.kind}`;
      const s = map.get(k) ?? { level_slug: q.level_slug, kind: q.kind, count: 0 };
      s.count++;
      map.set(k, s);
    }
    return [...map.values()];
  },
  async paperKeys(lang) {
    return (await bundle(lang)).questions.map((q) => q.key).filter(isPaperKey);
  },
  async paperQuestions(lang, paper) {
    return (await bundle(lang))
      .questions.filter((q) => q.key.startsWith(`${paper}-`))
      .sort((a, b) => a.key.localeCompare(b.key));
  },
  async characters(lang) {
    return (await bundle(lang)).characters;
  },
};
