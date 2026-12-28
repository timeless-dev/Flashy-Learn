// Reads and checks the lessons of a language. Used by content:check, the readings script and the tests.
// What a full lesson needs, and why: docs/lesson-standard.md
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { markPinyin, splitPinyin } from "../src/lib/chinese.ts";
import { decompose, joinLetters } from "../src/lib/hangul.ts";
import { isKanaText, kanaText, plainText } from "../src/lib/ruby.ts";
import { heardGerman } from "../src/lib/german.ts";
import { heardSpanish } from "../src/lib/spanish.ts";

const ROMAN = new Set(["ko", "ja", "zh"]);
const SCRIPT = { ko: /\p{Script=Hangul}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u };
/** How many lessons a language has. Languages with units follow docs/lesson-standard.md. */
export const LESSON_COUNT = { ko: 100, ja: 100, zh: 100, es: 100, de: 100 };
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

const bare = (s) => plainText(s ?? "").replace(/[\s.,!?¿¡~…"'“”‘’·:。、！？「」]/g, "");

/** What is wrong with a piece of Japanese: a kanji or number without its reading, or a particle that isn't a word of its own. */
export function japaneseProblems(text) {
  if (!isKanaText(text) && !/\p{Script=Han}|[{}|]/u.test(text)) return [];
  const out = [];
  const left = text.replace(/\{[^{}|]+\|[ぁ-ゖー]+\}/g, "");
  if (/[{}|]/.test(left)) out.push("a reading must look like {漢字|かんじ}, in hiragana");
  const unread = left.match(/[\p{Script=Han}々0-9０-９]+/gu);
  if (unread) out.push(`no reading for ${unread.join(" ")}`);
  for (const word of text.replace(/[。、！？「」『』（）…〜_.,!?()/→=+-]/g, " ").trim().split(/\s+/)) {
    const kana = kanaText(word);
    if ((/を/.test(kana) && kana !== "を") || (/\}[はがをへもにでとの]$/.test(word) && kana !== "もっとも") || /^(?:では|には|とは|へは|からは|までは|こんにちは|こんばんは|それでは|ては|これは|それは|あれは|わたしは)$/.test(kana)) out.push(`"${word}" needs a space before its particle`);
  }
  return out;
}

const PINYIN_FILE = "content/zh/pinyin.json";
/** How the words of the Chinese lessons are said. `npm run readings` writes it. */
const chineseWords = existsSync(PINYIN_FILE) ? json(PINYIN_FILE) : {};

/** What is wrong with a piece of Chinese: a word without its pinyin, words that stick together, or a mark that doesn't fit. */
export function chineseProblems(text, words = chineseWords) {
  const out = [];
  if (!/[\p{Script=Han}{}|]/u.test(text)) return out;
  for (const [, word, pinyin] of text.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/g)) if (!/^\p{Script=Han}+$/u.test(word) || !splitPinyin(pinyin, [...word].length)) out.push(`{${word}|${pinyin}} must be {汉字|pinyin}`);
  if (/[{}|]/.test(text.replace(/\{[^{}|]+\|[^{}|]+\}/g, ""))) out.push("a reading must look like {长|zhǎng}");
  if (/[0-9０-９,?!]/.test(text.replace(/[A-Za-z][^\p{Script=Han}]*/gu, ""))) out.push("numbers are written in characters, and signs are ，。？！");
  const unread = markPinyin(text, words).replace(/\{[^{}|]+\|[^{}|]+\}/g, "").match(/\p{Script=Han}+/gu);
  if (unread) out.push(`no pinyin for ${unread.join(" ")}: run npm run readings`);
  return out;
}

/** The parts of a syllable as pinyin writes them, for a check against the letters taught so far: xuě is x and üe. */
export function pinyinLetters(syllable) {
  const plain = syllable.normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/g, "").normalize("NFC").toLowerCase();
  const [, first, rest] = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)(.*)$/.exec(plain);
  if (!rest || plain === "r") return ["-r"];
  if (plain === "er") return ["er"];
  if (/^(zh|ch|sh|[rzcs])$/.test(first) && rest === "i") return [first, plain];
  const final = /^[jqxy]$/.test(first) ? rest.replace(/^u/, "ü") : rest;
  return first ? [first, final] : [final];
}

/** What is wrong with a sentence in Spanish: a ¿ or ¡ that is missing, or no sign at its end. */
export function spanishProblems(text) {
  const out = [];
  const count = (sign) => text.split(sign).length - 1;
  if (count("¿") !== count("?")) out.push("a question needs ¿ and ?");
  if (count("¡") !== count("!")) out.push("an exclamation needs ¡ and !");
  if (!/[.?!…]["”)]?$/.test(text.trim())) out.push("needs a full stop or another sign at the end");
  if (/^[a-záéíóúñ]/.test(text.trim())) out.push("starts with a small letter");
  if (/[—–]/.test(text)) out.push("has a dash");
  return out;
}

/** What is wrong with a sentence in German: no sign at its end, a small letter at its start, or a dash. */
export function germanProblems(text) {
  const out = [];
  if (!/[.?!…]["”)]?$/.test(text.trim())) out.push("needs a full stop or another sign at the end");
  if (/^[a-zäöü]/.test(text.trim())) out.push("starts with a small letter");
  if (/[—–]/.test(text)) out.push("has a dash");
  return out;
}

const SENTENCE_PROBLEMS = { es: spanishProblems, de: germanProblems };

const HAN = /\p{Script=Han}/u;
/** The fields of a lesson that hold Japanese with readings. All others are English texts, and the site adds the readings there. */
const WITH_READINGS = new Set(["text", "t", "tiles", "also", "wrong", "right", "table"]);
function strayReadings(value, key = "", inFill = false) {
  if (WITH_READINGS.has(key) || (inFill && key === "options")) return [];
  if (typeof value === "string") return value.includes("{") ? [value] : [];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => strayReadings(v, Array.isArray(value) ? key : k, inFill || k === "fill"));
}
/** Every piece of a lesson that is written in the language itself. */
function ownTexts(value, spelled, key = "", inFill = false) {
  if (typeof value === "string") return WITH_READINGS.has(key) || (inFill && key === "options") ? [value] : [];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => (value.spell && !spelled ? [] : ownTexts(v, spelled, Array.isArray(value) || key === "table" ? key : k, inFill || k === "fill")));
}
/** Every piece of Japanese in a lesson that says how it is read. */
export const japaneseTexts = (lesson) => ownTexts(lesson, true).filter(isKanaText);
/** Every piece of Chinese in a lesson, with its words apart. */
export const chineseTexts = (lesson) => ownTexts(lesson, false).filter((t) => HAN.test(t));

/** Every kana of a text. ガ and パ follow from カ and ハ once the marks are known from hiragana. */
const kanaOf = (text) => [...kanaText(text)].filter((c) => /[ぁ-ゖァ-ヺー]/.test(c)).map((c) => (/[ァ-ヺ]/.test(c) ? c.normalize("NFD")[0] : c));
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

    /** Until the katakana lessons are done, katakana has a reading too. */
    const read = (text, where) => {
      if (lang === "zh" && full) for (const p of chineseProblems(text)) e(`${where}: ${p}`);
      if (lang !== "ja" || !full) return;
      for (const p of japaneseProblems(text)) e(`${where}: ${p}`);
      const early = !l.letters && [...new Set(kanaOf(text))].filter((c) => /[ァ-ヺ]/.test(c) && !letters.has(c));
      if (early?.length) e(`${where}: ${early.join(" ")} isn't taught yet, so it needs a reading`);
    };

    const sentence = (s, where) => {
      if (!s?.text?.trim() || !s.translation?.trim()) return e(`${where}: needs text and translation`);
      if ((lang === "ko" || full) && !s.roman) {
        // Worked out by the site.
        if (SCRIPT[lang] && !SCRIPT[lang].test(s.text)) e(`${where}: text is not in the language's script`);
        if (lang !== "ko") read(s.text, where);
        // Examples can be single words.
        if (SENTENCE_PROBLEMS[lang] && !where.startsWith("grammar example")) for (const p of SENTENCE_PROBLEMS[lang](s.text)) e(`${where}: ${p}`);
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

    if ((lang === "ja" || lang === "zh") && full) {
      for (const text of strayReadings(l.letters && lang === "zh" ? { ...l, sounds: [] } : l)) e(`no readings in English texts: "${text}"`);
      for (const cell of [...(g.table?.head ?? []), ...(g.table?.rows ?? []).flat()]) read(cell, "grammar.table");
    }

    const builds = full ? 3 : 2;
    if (l.build?.length !== builds) e(`needs ${builds} sentences to build`);
    l.build?.forEach((b, i) => {
      const where = `build ${i + 1}`;
      if (!b.en?.trim()) e(`${where}: needs en`);
      if (!(b.tiles?.length >= 3 && b.tiles.length <= (b.spell ? 9 : 7))) e(`${where}: needs 3 to 7 tiles`);
      if (lang !== "ko" && !b.spell) for (const t of b.tiles ?? []) read(t, where);
      if (b.spell && lang === "ko" && !/^[\uac00-\ud7a3]+$/.test(joinLetters(b.tiles ?? []))) e(`${where}: ${joinLetters(b.tiles ?? [])} isn't made of whole blocks`);
      // A voice can't read pinyin, so the word is there in characters too.
      if (b.spell && lang === "zh" && !HAN.test(b.tiles.join("")) && !HAN.test(b.say ?? "")) e(`${where}: needs "say", the word in characters`);
      if (!((lang === "ko" || full) && !b.roman) && (ROMAN.has(lang) ? b.roman?.length !== b.tiles?.length : b.roman)) e(`${where}: roman must match the tiles`);
      for (const a of b.also ?? []) if ([...a].sort().join("|") !== [...b.tiles].sort().join("|")) e(`${where}: "also" uses other tiles`);
    });
    if (l.test?.length !== 2) e("needs 2 test questions");
    l.test?.forEach((q, i) => question(q, `test question ${i + 1}`));
    if (!full) continue;

    // ── What makes a lesson a full one ──
    if (l.letters) {
      const kanji = l.letters.some((x) => HAN.test(x.char));
      const mostLetters = lang === "ko" ? 9 : 12;
      if (!(l.letters.length >= 2 && l.letters.length <= mostLetters)) e(`has ${l.letters.length} letters, needs 2 to ${mostLetters}`);
      for (const x of l.letters) if (!x.char || !x.sound?.trim() || !x.hint?.trim()) e(`letter ${x.char}: needs char, sound and hint`);
      // One kanji has several readings, so there is no single sound to tap.
      if (kanji && lang === "ja" ? l.sounds : !(l.sounds?.length >= 8 && l.sounds.length <= 16)) e(kanji ? "a kanji lesson has no sounds" : "needs 8 to 16 sounds");
      if (lang === "es") {
        if (l.sounds?.some((s) => !/^[a-záéíóúüñ]{2,7}$/.test(s))) e("sounds are single words of 2 to 7 letters");
        const heard = (l.sounds ?? []).map(heardSpanish);
        if (new Set(heard).size !== heard.length) e("two sounds can't be told apart, at least in Latin America");
      }
      if (lang === "de") {
        if (l.sounds?.some((s) => !/^[A-ZÄÖÜa-zäöüß][a-zäöüß]{1,6}$/.test(s))) e("sounds are single words of 2 to 7 letters");
        const heard = (l.sounds ?? []).map(heardGerman);
        if (new Set(heard).size !== heard.length) e("two sounds can't be told apart");
      }
      if (new Set(l.sounds).size !== (l.sounds?.length ?? 0)) e("a sound is there twice");
      if (!l.build?.every((b) => b.spell)) e("a lesson about letters builds words from letters (spell)");
      if (lang === "ja" && !kanji) {
        for (const x of l.letters) for (const c of kanaOf(x.char)) letters.add(c);
        const read = [...(l.words ?? []).map((k) => byKey.get(k)?.pronunciation ?? byKey.get(k)?.term ?? ""), ...(l.sounds ?? []), ...(l.build ?? []).map((b) => b.tiles.join("")), ...(g.examples ?? []).map((x) => x.text)];
        for (const text of read) {
          const unknown = [...new Set(kanaOf(text))].filter((x) => !letters.has(x));
          if (unknown.length) e(`"${text}" uses ${unknown.join(" ")}, not taught yet`);
        }
      }
      if (lang === "zh" && !kanji) {
        // mā teaches m and a, all others are initials and finals.
        for (const x of l.letters) for (const c of /[\u0300\u0301\u0304\u030c]/.test(x.char.normalize("NFD")) ? pinyinLetters(x.char) : [x.char]) letters.add(c);
        const said = [...(l.words ?? []).map((k) => [byKey.get(k)?.term, byKey.get(k)?.romanization]), ...(l.sounds ?? []).map((s) => /^\{(.+)\|(.+)\}$/.exec(s)?.slice(1) ?? [s, ""]), ...(l.build ?? []).map((b) => [b.say, b.tiles.join("")])];
        for (const [term, pinyin] of said) {
          const cut = splitPinyin(pinyin ?? "", [...(term ?? "")].filter((c) => HAN.test(c)).length);
          if (!cut) e(`"${pinyin}" isn't the pinyin of ${term}`);
          const unknown = [...new Set((cut ?? []).flatMap(pinyinLetters))].filter((x) => !letters.has(x));
          if (unknown.length) e(`"${pinyin}" uses ${unknown.join(" ")}, not taught yet`);
        }
      }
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
    for (const p of s?.parts ?? []) {
      if (!p.t?.trim() || !p.means?.trim()) e(`sentence part "${p.t}": needs t and means`);
      else read(p.t, `sentence part "${p.t}"`);
    }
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
      for (const t of [f.text, ...(f.options ?? [])]) if (t) read(t, `fill ${i + 1}`);
    });

    if (l.mistakes?.length !== 2) e("needs 2 common mistakes");
    l.mistakes?.forEach((m, i) => {
      for (const f of ["en", "wrong", "right", "why"]) if (!m[f]?.trim()) e(`mistake ${i + 1}: needs "${f}"`);
      for (const t of [m.wrong, m.right]) if (t) read(t, `mistake ${i + 1}`);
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
