// Checks content/<lang>/lessons.json. Used by content:check and the tests.
const ROMAN = new Set(["ko", "ja", "zh"]);
const SCRIPT = { ko: /\p{Script=Hangul}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u };
export const LESSON_COUNT = 10;

/** Returns a list of problems (empty = valid). */
export function lessonProblems(lang, lessons, cards) {
  const out = [];
  const byKey = new Map(cards.map((c) => [c.key, c]));
  const slugs = new Set();
  const taught = new Map();
  if (lessons.length !== LESSON_COUNT) out.push(`has ${lessons.length} lessons instead of ${LESSON_COUNT}`);

  for (const l of lessons) {
    const e = (msg) => out.push(`lesson ${l.slug}: ${msg}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.slug ?? "")) e("slug must be lowercase words joined by hyphens");
    if (slugs.has(l.slug)) e("slug is used twice");
    slugs.add(l.slug);
    for (const f of ["title", "goal", "description", "intro", "culture"]) if (!l[f]?.trim()) e(`needs "${f}"`);
    if (l.title?.length > 45) e(`title is ${l.title.length} characters, at most 45`);
    if (l.description?.length < 100 || l.description?.length > 160) e(`description is ${l.description.length} characters, needs 100–160`);

    const sentence = (s, where) => {
      if (!s?.text?.trim() || !s.translation?.trim()) return e(`${where}: needs text and translation`);
      if (ROMAN.has(lang)) {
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

    if (l.words?.length < 7 || l.words?.length > 8) e(`has ${l.words.length} words, needs 7 or 8`);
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

    if (!l.dialogue?.scene?.trim()) e("dialogue needs a scene");
    const lines = l.dialogue?.lines ?? [];
    if (lines.length < 4 || lines.length > 8) e(`dialogue has ${lines.length} lines, needs 4 to 8`);
    lines.forEach((s, i) => {
      sentence(s, `dialogue line ${i + 1}`);
      if (!s.who?.trim()) e(`dialogue line ${i + 1}: needs who`);
    });
    if (new Set(lines.map((x) => x.who)).size !== 2) e("dialogue needs 2 speakers");
    question(l.dialogue?.check, "dialogue check");

    if (l.build?.length !== 2) e("needs 2 sentences to build");
    l.build?.forEach((b, i) => {
      const where = `build ${i + 1}`;
      if (!b.en?.trim()) e(`${where}: needs en`);
      if (!(b.tiles?.length >= 3 && b.tiles.length <= 7)) e(`${where}: needs 3 to 7 tiles`);
      if (ROMAN.has(lang) ? b.roman?.length !== b.tiles?.length : b.roman) e(`${where}: roman must match the tiles`);
      for (const a of b.also ?? []) if ([...a].sort().join("|") !== [...b.tiles].sort().join("|")) e(`${where}: "also" uses other tiles`);
    });
    if (l.test?.length !== 2) e("needs 2 test questions");
    l.test?.forEach((q, i) => question(q, `test question ${i + 1}`));
  }
  return out;
}
