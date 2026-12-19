// Shared helpers for the content scripts (validate + seed).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "..");
export const CONTENT = join(ROOT, "content");
const FILES = ["exams", "levels", "topics", "cards", "questions", "characters"];

export function readJson(path, fallback = []) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}

export function languageFolders() {
  return readdirSync(CONTENT).filter((f) => statSync(join(CONTENT, f)).isDirectory());
}

export function loadLanguage(lang) {
  const dir = join(CONTENT, lang);
  const out = { lang, dir };
  for (const f of FILES) out[f] = readJson(join(dir, `${f}.json`), []);
  return out;
}

/** Returns a list of human-readable problems (empty = valid). */
export function validate(bundle, languages) {
  const errors = [];
  const { lang } = bundle;
  const e = (msg) => errors.push(`[${lang}] ${msg}`);

  if (!languages.some((l) => l.code === lang)) e(`language "${lang}" missing from content/languages.json`);

  const dupes = (items, key, label) => {
    const seen = new Set();
    for (const it of items) {
      const k = it[key];
      if (!k) e(`${label} without "${key}": ${JSON.stringify(it).slice(0, 80)}`);
      else if (seen.has(k)) e(`duplicate ${label} ${key} "${k}"`);
      seen.add(k);
    }
    return seen;
  };

  const exams = dupes(bundle.exams, "slug", "exam");
  const levels = dupes(bundle.levels, "slug", "level");
  const topics = dupes(bundle.topics, "slug", "topic");
  dupes(bundle.cards, "key", "card");
  dupes(bundle.questions, "key", "question");
  dupes(bundle.characters, "char", "character");

  for (const l of bundle.levels) if (l.exam && !exams.has(l.exam)) e(`level ${l.slug}: unknown exam "${l.exam}"`);

  for (const c of bundle.cards) {
    if (!c.term || !c.meaning) e(`card ${c.key}: needs "term" and "meaning"`);
    if (c.type && !["word", "phrase", "grammar"].includes(c.type)) e(`card ${c.key}: bad type "${c.type}"`);
    if (c.level && !levels.has(c.level)) e(`card ${c.key}: unknown level "${c.level}"`);
    for (const t of c.topics ?? []) if (!topics.has(t)) e(`card ${c.key}: unknown topic "${t}"`);
  }

  for (const q of bundle.questions) {
    if (!["vocabulary", "grammar", "reading", "listening"].includes(q.kind)) e(`question ${q.key}: bad kind "${q.kind}"`);
    if (q.level && !levels.has(q.level)) e(`question ${q.key}: unknown level "${q.level}"`);
    if (q.topic && !topics.has(q.topic)) e(`question ${q.key}: unknown topic "${q.topic}"`);
    if (!Array.isArray(q.options) || q.options.length < 2) e(`question ${q.key}: needs at least 2 options`);
    else if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length))
      e(`question ${q.key}: answer index ${q.answer} out of range`);
    if (q.kind === "listening" && !q.audio_text && !q.audio) e(`question ${q.key}: listening needs "audio_text" or "audio"`);
  }
  return errors;
}

export function summary(bundle) {
  const count = (arr, fn) =>
    arr.reduce((m, x) => {
      for (const k of [].concat(fn(x) ?? "—")) m[k] = (m[k] ?? 0) + 1;
      return m;
    }, {});
  return {
    cards: bundle.cards.length,
    questions: bundle.questions.length,
    characters: bundle.characters.length,
    cardsPerLevel: count(bundle.cards, (c) => c.level),
    cardsPerTopic: count(bundle.cards, (c) => c.topics),
    questionsPerKind: count(bundle.questions, (q) => q.kind),
  };
}
