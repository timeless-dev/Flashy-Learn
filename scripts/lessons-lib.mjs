// Reads and checks the lessons of a language. Used by content:check, the readings script and the tests.
// What a full lesson needs, and why: docs/lesson-standard.md
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { decompose, joinLetters } from "../src/lib/hangul.ts";

const ROMAN = new Set(["ko", "ja", "zh"]);
const SCRIPT = { ko: /\p{Script=Hangul}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u };
/** How many lessons a language has. Languages with units follow docs/lesson-standard.md. */
export const LESSON_COUNT = { ko: 100 };
const SHORT_COURSE = 10;
export const UNIT_SIZE = 5;

const json = (path) => JSON.parse(readFileSync(path, "utf8"));

/** The units in content/<lang>/lessons/, in the order of their file names, or null when the language has one lessons.json. */
export function readUnits(dir) {
  const folder = join(dir, "lessons");
  if (!existsSync(folder)) return null;
  return readdirSync(folder).filter((f) => f.endsWith(".json")).sort().map((f) => json(join(folder, f)));
}

/** All lessons of a language, wherever they are kept. */
export function readLessons(dir) {
  const file = join(dir, "lessons.json");
  return readUnits(dir)?.flatMap((u) => u.lessons) ?? (existsSync(file) ? json(file) : []);
}

/** Problems with the units themselves. */
export function unitProblems(units) {
  const out = [];
  const slugs = new Set();
  for (const u of units) {
    for (const f of ["title", "goal", "stage"]) if (!u[f]?.trim()) out.push(`unit ${u.slug}: needs "${f}"`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(u.slug ?? "") || /^\d+$/.test(u.slug)) out.push(`unit ${u.slug}: slug must be lowercase words joined by hyphens`);
    if (slugs.has(u.slug)) out.push(`unit ${u.slug}: slug is used twice`);
    slugs.add(u.slug);
    if (u.lessons?.length !== UNIT_SIZE) out.push(`unit ${u.slug}: has ${u.lessons?.length} lessons, needs ${UNIT_SIZE}`);
  }
  return out;
}

const bare = (s) => (s ?? "").replace(/[\s.,!?~…"'“”‘’·:]/g, "");
/** Basic letters of a text, so that a word can be checked against the letters taught so far. */
const lettersOf = (text) => new Set([...text].flatMap((ch) => { const s = decompose(ch); return s ? [s.initial, s.medial, ...(s.final ? [s.final] : [])] : []; }));

/** Returns a list of problems (empty = valid). */
export function lessonProblems(lang, lessons, cards) {
  const out = [];
  const byKey = new Map(cards.map((c) => [c.key, c]));
  const slugs = new Set();
  const taught = new Map();
  const count = LESSON_COUNT[lang] ?? SHORT_COURSE;
  const full = lang in LESSON_COUNT;
  const letters = new Set();
  if (lessons.length !== count) out.push(`has ${lessons.length} lessons instead of ${count}`);

  for (const [at, l] of lessons.entries()) {
    const e = (msg) => out.push(`lesson ${l.slug}: ${msg}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.slug ?? "")) e("slug must be lowercase words joined by hyphens");
    if (slugs.has(l.slug)) e("slug is used twice");
    slugs.add(l.slug);
    for (const f of ["title", "goal", "description", "intro", "culture"]) if (!l[f]?.trim()) e(`needs "${f}"`);
    if (l.title?.length > 45) e(`title is ${l.title.length} characters, at most 45`);
    if (l.description?.length < 100 || l.description?.length > 160) e(`description is ${l.description.length} characters, needs 100–160`);

    const sentence = (s, where) => {
      if (!s?.text?.trim() || !s.translation?.trim()) return e(`${where}: needs text and translation`);
      if (lang === "ko" && !s.roman) {
        // Worked out by the site.
        if (!SCRIPT.ko.test(s.text)) e(`${where}: text is not in the language's script`);
      } else if (ROMAN.has(lang)) {
        if (!s.roman?.trim()) e(`${where}: needs roman`);
        else if (SCRIPT[lang].test(s.roman)) e(`${where}: roman is not in Latin letters`);
        if (!SCRIPT[lang].test(s.text)) e(`${where}: text is not in the language's script`);
      } else if (s.roman) e(`${where}: ${lang} has no romanization`);
    };
    const question = (q, where) => {
      if (!q?.q?.trim() || !q.why?.trim()) e(`${where}: needs q and why`);
      if (!Array.isArray(q?.options) || q.options.length < 3 || q.options.length > 4) return e(`${where}: needs 3 or 4 options`);
      if (new Set(q.options.map((o) => o.trim())).size !== q.options.length) e(`${where}: two options are the same`);
      if (!Number.isInteger(q.answer) || !q.options[q.answer]) e(`${where}: answer is out of range`);
    };

    const most = full ? 10 : 8;
    if (!(l.words?.length >= 7 && l.words.length <= most)) e(`has ${l.words?.length} words, needs 7 to ${most}`);
    for (const k of l.words ?? []) {
      const c = byKey.get(k);
      if (!c) e(`unknown word "${k}"`);
      else if (c.type === "grammar") e(`"${k}" is a grammar card, not a word`);
      if (taught.has(k)) e(`"${k}" is already taught in ${taught.get(k)}`);
      taught.set(k, l.slug);
    }
    const terms = (l.words ?? []).map((k) => byKey.get(k)?.term);
    if (new Set(terms).size !== terms.length) e("teaches the same term twice");
    const meanings = (l.words ?? []).map((k) => byKey.get(k)?.meaning.toLowerCase());
    if (new Set(meanings).size !== meanings.length) e("two words have the same meaning, so a question about them has two right answers");

    const g = l.grammar ?? {};
    for (const f of ["title", "pattern", "tip"]) if (!g[f]?.trim()) e(`grammar needs "${f}"`);
    if (!(g.body?.length >= 2 && g.body.length <= 4)) e("grammar.body needs 2 to 4 paragraphs");
    if (g.examples?.length !== 3) e("grammar needs 3 examples");
    g.examples?.forEach((s, i) => sentence(s, `grammar example ${i + 1}`));
    question(g.check, "grammar check");

    if (g.table) {
      if (!(g.table.head?.length >= 2 && g.table.head.length <= 4)) e("grammar.table needs 2 to 4 columns");
      if (!(g.table.rows?.length >= 2 && g.table.rows.length <= 12)) e("grammar.table needs 2 to 12 rows");
      for (const r of g.table.rows ?? []) if (r.length !== g.table.head?.length || r.some((c) => typeof c !== "string" || !c.trim())) e(`grammar.table: row "${r[0]}" doesn't fill its columns`);
    }

    if (!l.letters) {
    if (!l.dialogue?.scene?.trim()) e("dialogue needs a scene");
    const lines = l.dialogue?.lines ?? [];
    if (lines.length < 4 || lines.length > 8) e(`dialogue has ${lines.length} lines, needs 4 to 8`);
    lines.forEach((s, i) => {
      sentence(s, `dialogue line ${i + 1}`);
      if (!s.who?.trim()) e(`dialogue line ${i + 1}: needs who`);
    });
    if (new Set(lines.map((x) => x.who)).size !== 2) e("dialogue needs 2 speakers");
    question(l.dialogue?.check, "dialogue check");
    }

    const builds = full ? 3 : 2;
    if (l.build?.length !== builds) e(`needs ${builds} sentences to build`);
    l.build?.forEach((b, i) => {
      const where = `build ${i + 1}`;
      if (!b.en?.trim()) e(`${where}: needs en`);
      if (!(b.tiles?.length >= 3 && b.tiles.length <= (b.spell ? 9 : 7))) e(`${where}: needs 3 to 7 tiles`);
      if (b.spell && lang === "ko" && !/^[\uac00-\ud7a3]+$/.test(joinLetters(b.tiles ?? []))) e(`${where}: ${joinLetters(b.tiles ?? [])} isn't made of whole blocks`);
      if (!(lang === "ko" && !b.roman) && (ROMAN.has(lang) ? b.roman?.length !== b.tiles?.length : b.roman)) e(`${where}: roman must match the tiles`);
      for (const a of b.also ?? []) if ([...a].sort().join("|") !== [...b.tiles].sort().join("|")) e(`${where}: "also" uses other tiles`);
    });
    if (l.test?.length !== 2) e("needs 2 test questions");
    l.test?.forEach((q, i) => question(q, `test question ${i + 1}`));
    if (!full) continue;

    // ── What makes a lesson a full one ──
    if (l.letters) {
      if (!(l.letters.length >= 2 && l.letters.length <= 9)) e(`has ${l.letters.length} letters, needs 2 to 9`);
      for (const x of l.letters) if (!x.char || !x.sound?.trim() || !x.hint?.trim()) e(`letter ${x.char}: needs char, sound and hint`);
      if (!(l.sounds?.length >= 8 && l.sounds.length <= 16)) e("needs 8 to 16 sounds");
      if (new Set(l.sounds).size !== l.sounds?.length) e("a sound is there twice");
      if (!l.build?.every((b) => b.spell)) e("a lesson about letters builds words from letters (spell)");
      if (lang === "ko") {
        for (const x of l.letters) letters.add(x.char);
        const read = [...(l.words ?? []).map((k) => byKey.get(k)?.term ?? ""), ...(l.sounds ?? []), ...(l.build ?? []).map((b) => joinLetters(b.tiles)), ...(g.examples ?? []).map((x) => x.text)];
        for (const text of read) {
          const unknown = [...lettersOf(text)].filter((x) => !letters.has(x));
          if (unknown.length) e(`"${text}" uses ${unknown.join(" ")}, not taught yet`);
        }
      }
      continue;
    }
    const s = l.sentence;
    sentence(s, "sentence");
    if (!(s?.parts?.length >= 2 && s.parts.length <= 12)) e("sentence needs 2 to 12 parts");
    for (const p of s?.parts ?? []) if (!p.t?.trim() || !p.means?.trim()) e(`sentence part "${p.t}": needs t and means`);
    if (bare(s?.parts?.map((p) => p.t).join("")) !== bare(s?.text)) e(`sentence parts "${s?.parts?.map((p) => p.t).join("")}" don't add up to "${s?.text}"`);
    if (!s?.parts?.some((p) => p.grammar)) e("sentence marks no part as the grammar of the lesson");

    if (!(l.grow?.length >= 3 && l.grow.length <= 5)) e("grow needs 3 to 5 steps");
    l.grow?.forEach((x, i) => {
      sentence(x, `grow ${i + 1}`);
      if (!x.note?.trim()) e(`grow ${i + 1}: needs note`);
      if (i && bare(x.text).length <= bare(l.grow[i - 1].text).length) e(`grow ${i + 1}: isn't longer than the step before`);
    });

    if (l.fill?.length !== 3) e("needs 3 gaps to fill");
    l.fill?.forEach((f, i) => {
      question({ ...f, q: f.text }, `fill ${i + 1}`);
      if (!f.translation?.trim()) e(`fill ${i + 1}: needs translation`);
      if (f.text?.split("__").length !== 2) e(`fill ${i + 1}: needs one gap, written as __`);
    });

    if (l.mistakes?.length !== 2) e("needs 2 common mistakes");
    l.mistakes?.forEach((m, i) => {
      for (const f of ["en", "wrong", "right", "why"]) if (!m[f]?.trim()) e(`mistake ${i + 1}: needs "${f}"`);
      if (bare(m.wrong) === bare(m.right) && m.wrong?.trim() === m.right?.trim()) e(`mistake ${i + 1}: wrong and right are the same`);
    });

    if ((at + 1) % UNIT_SIZE === 0 && !l.story) e("ends a unit, so it needs a story");
    if (l.story) {
      if (!l.story.title?.trim()) e("story needs a title");
      if (!(l.story.lines?.length >= 5 && l.story.lines.length <= 10)) e("story needs 5 to 10 lines");
      l.story.lines?.forEach((x, i) => sentence(x, `story line ${i + 1}`));
      question(l.story.check, "story check");
    }
  }
  return out;
}
