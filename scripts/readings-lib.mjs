import { scriptRuns } from "../src/lib/readings.ts";

// The English texts that get pronunciations. src/lib/content/readings.ts adds them to the same fields.
const lessonTexts = (l) => [
  l.title, l.goal, l.description, l.intro, l.culture, l.grammar.title, l.grammar.pattern, l.grammar.tip, ...l.grammar.body,
  ...l.grammar.examples.map((e) => e.translation), l.dialogue?.scene, ...(l.dialogue?.lines ?? []).map((x) => x.translation),
  ...(l.sentence?.parts ?? []).map((p) => p.note), ...(l.grow ?? []).flatMap((g) => [g.translation, g.note]), ...[...(l.fill ?? []), ...(l.mistakes ?? [])].map((x) => x.why),
  l.story?.title, ...(l.story?.lines ?? []).map((x) => x.translation),
  ...[l.grammar.check, l.dialogue?.check, l.story?.check, ...l.test].filter(Boolean).flatMap((q) => [q.q, q.why, ...q.options]),
];

export function textsWithReadings(lang, read) {
  return [
    ...read("lessons").flatMap(lessonTexts),
    ...read("cards").flatMap((c) => [c.notes, c.mnemonic, c.meaning]),
    ...read("questions").flatMap((q) => [q.explanation, q.passage_translation]),
    ...read("characters").flatMap((c) => [c.sound_hint, c.mnemonic, c.example_meaning]),
    ...read("topics").map((t) => t.description),
  ].filter(Boolean);
}

/** Pieces of Japanese and Chinese that `npm run readings` hasn't seen yet. Korean is worked out by the site itself. */
export function missingReadings(lang, read, readings) {
  if (lang !== "ja" && lang !== "zh") return [];
  const runs = new Set(textsWithReadings(lang, read).flatMap((t) => scriptRuns(t, lang).map((r) => r.run)));
  // A single character can be one we leave out on purpose: a part of a character, or a kanji with many readings.
  return [...runs].filter((r) => !(r in readings) && [...r.replace(/[^\p{L}]/gu, "")].length > 1);
}
