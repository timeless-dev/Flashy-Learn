// Shared helpers for the content scripts (validate + seed).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { SCRIPT_GUIDES } from "../src/components/alphabet/guides.ts";
import { lessonProblems, readLessons, readUnits, unitProblems } from "./lessons-lib.mjs";
import { missingReadings } from "./readings-lib.mjs";
import { cardProblems } from "../src/lib/card-rules.ts";
import { PAPER_FORMATS, PAPER_PREFIXES, parsePaperKey } from "../src/lib/mock-papers.ts";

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
  out.lessons = readLessons(dir);
  out.units = readUnits(dir);
  return out;
}

/** The rows whose key isn't on the site yet. Words, topics and levels are edited in the admin panel, so a reload never touches existing ones. */
export const onlyNew = (rows, existing, field) => rows.filter((r) => !existing.has(r[field]));

/** The "updated_at" of a word that is on the site but doesn't have its topics yet. */
const UNFINISHED = new Date(0).toISOString();

/**
 * Adds new words with their topics. If a run stops halfway, the next one gives the
 * words it left behind their topics. Returns how many words were added or completed.
 */
export async function addWords(store, { existing, fresh, topicsOf, topicId }) {
  const complete = async (words) => {
    const links = words.flatMap((w) => topicsOf.get(w.key).map((t) => ({ card_id: w.id, topic_id: topicId.get(t) })).filter((l) => l.topic_id));
    if (links.length) await store.link(links);
    await store.finish(words.map((w) => w.id));
  };
  const parts = (all) => Array.from({ length: Math.ceil(all.length / 200) }, (_, i) => all.slice(i * 200, i * 200 + 200));
  const left = existing.filter((w) => new Date(w.updated_at).getTime() === 0 && topicsOf.has(w.key));
  for (const part of parts(left)) await complete(part);
  for (const part of parts(fresh)) await complete(await store.insert(part.map((w) => ({ ...w, updated_at: UNFINISHED }))));
  return left.length + fresh.length;
}

/** Mock papers have to be complete: every question from 1 to the last, in the right section. */
function paperProblems(questions) {
  const out = [];
  const papers = new Map();
  for (const q of questions) {
    const p = parsePaperKey(q.key);
    if (p) papers.set(p.paper, [...(papers.get(p.paper) ?? []), { ...p, kind: q.kind }]);
    else if (PAPER_PREFIXES.some((x) => q.key?.startsWith(x))) out.push(`question ${q.key}: starts like a mock paper's key, but isn't one`);
  }
  for (const [id, items] of papers) {
    const { sections } = PAPER_FORMATS[items[0].format];
    for (const s of sections) {
      for (let n = s.from; n <= s.to; n++) {
        const q = items.find((i) => i.number === n);
        if (!q) out.push(`paper ${id}: question ${n} is missing`);
        else if ((q.kind === "listening") !== (s.id === "listening")) out.push(`paper ${id}: question ${n} is ${q.kind}, but its section is ${s.label}`);
      }
    }
    const last = sections.at(-1).to;
    for (const i of items) if (i.number > last) out.push(`paper ${id}: question ${i.number} is past the last one (${last})`);
  }
  return out;
}

/** Returns a list of human-readable problems (empty = valid). */
export function validate(bundle, languages) {
  const errors = [];
  const { lang } = bundle;
  const e = (msg) => errors.push(`[${lang}] ${msg}`);

  if (!languages.some((l) => l.code === lang)) e(`language "${lang}" missing from content/languages.json`);

  if (languages.some((l) => l.code === lang && l.is_active)) for (const part of ["cards", "questions"]) if (!bundle[part].length) e(`is open in languages.json but has no ${part}`);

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
    for (const p of cardProblems(c, lang)) e(`card ${c.key}: ${p}`);
  }

  const kinds = SCRIPT_GUIDES[lang]?.groups.map((g) => g.kind);
  if (kinds) for (const c of bundle.characters) if (!kinds.includes(c.kind)) e(`character ${c.char}: kind "${c.kind}" isn't one of ${kinds.join(", ")}`);

  if (bundle.units) for (const p of unitProblems(bundle.units)) e(p);
  if (bundle.lessons?.length) for (const p of lessonProblems(lang, bundle.lessons, bundle.cards)) e(p);

  const unread = missingReadings(lang, (file) => bundle[file] ?? [], readJson(join(CONTENT, lang, "readings.json"), {}));
  if (unread.length) e(`${unread.length} phrases have no pronunciation yet (such as ${unread[0]}): run "npm run readings"`);

  for (const p of paperProblems(bundle.questions)) e(p);

  for (const q of bundle.questions) {
    if (!["vocabulary", "grammar", "reading", "listening"].includes(q.kind)) e(`question ${q.key}: bad kind "${q.kind}"`);
    if (q.level && !levels.has(q.level)) e(`question ${q.key}: unknown level "${q.level}"`);
    if (q.topic && !topics.has(q.topic)) e(`question ${q.key}: unknown topic "${q.topic}"`);
    if (!Array.isArray(q.options) || q.options.length < 2) e(`question ${q.key}: needs at least 2 options`);
    else if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length))
      e(`question ${q.key}: answer index ${q.answer} out of range`);
    if (Array.isArray(q.options) && new Set(q.options.map((o) => o.text)).size !== q.options.length) e(`question ${q.key}: two options are the same`);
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
    lessons: bundle.lessons.length,
    cardsPerLevel: count(bundle.cards, (c) => c.level),
    cardsPerTopic: count(bundle.cards, (c) => c.topics),
    questionsPerKind: count(bundle.questions, (q) => q.kind),
  };
}
