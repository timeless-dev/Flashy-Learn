# Four new languages: implementation plan

**Goal:** Japanese, Chinese, Spanish and German courses at the level of the Korean one.

**Architecture:** Shared site changes first (language-neutral study UI, exam papers, script guide). Then each language is a folder of JSON in `content/<code>/` plus one landing file, built with the same pipeline: word list → batches written by helpers → automatic checks → second reviewer / blind solving → merge.

**Tech stack:** Next.js 16.5 App Router, React 19, Tailwind 4, Node 22+ scripts, no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-25-four-languages-design.md`

## Global constraints

- At least 7,764 cards and 872 questions per language; the same 29 topic slugs as `content/ko/topics.json`.
- No SQL migrations, no new npm packages. Read `node_modules/next/dist/docs/` before changing Next-specific code.
- Korean output unchanged. Working files stay in the session scratchpad; only finished content enters the repo.
- Nothing is committed, pushed or seeded until the user asks.

## Review focus

- Japanese or Chinese sentence longer than the card: wraps instead of overflowing.
- Fill-in-the-blank on `私は水を飲む。`: only the word is blanked, not the rest of the sentence.
- Mock test with 3 options or true/false: keys 1–4 and scoring still work.
- Long Japanese or Chinese audio with no spaces: is split into short utterances.
- Two levels called A1 and B1: badges read A1 and B1, not both "1".

## Task 1: Shared site changes

**Files:** `src/lib/example.ts` (new), `src/lib/types.ts`, `src/lib/content/{demo,supabase}.ts`, `src/lib/mock-papers.ts`, `src/lib/tts.ts`, `src/lib/study-text.ts` (new), `src/components/card-bits.tsx`, `src/components/quiz/quiz-session.tsx`, `src/components/exam/exam-session.tsx`, `src/components/study/*`, `src/components/deck/*`, `src/components/settings-form.tsx`, `src/components/alphabet/*`, `src/app/[lang]/layout.tsx`, `src/app/globals.css`, `scripts/content-lib.mjs`. Test: `tests/*.test.ts`, run by `npm test` (`node --test`).

**Produces:**
- `parseExample(raw: string | null): { example: string | null; example_mark: [number, number] | null }`; `Card.example_mark`.
- `PAPER_FORMATS` entries `jlptn5…jlptn1`, `hsk1…hsk6`, `delea1…delec2`, `goethea1…goethec2`, with any number of sections; `MockPaper.sections: { label: string; count: number }[]`, `MockPaper.max`.
- `levelBadge(level: { name: string; sort_order: number }): string`: `Level 3` → `3`, `N5` → `N5`, `A1` → `A1`.
- `spokenText(text: string): string`: removes speaker labels of all five languages.

- [ ] Write failing tests for `parseExample`, `levelBadge`, `spokenText`, `speechChunks("これは一。これは二。")`, `buildPapers`/`scorePaper` for one format per exam, and unchanged TOPIK results.
- [ ] Implement until `npm test`, `npm run typecheck`, `npm run lint` and `npm run content:check` pass.
- [ ] Compare Korean study, quiz, exam and alphabet screens before and after.

## Tasks 2–5: Japanese, Chinese, Spanish, German (same steps each)

**Files:** `content/<code>/{exams,levels,topics,cards,questions,characters}.json`, `content/languages.json`, `src/components/landing/languages/<name>.tsx` and `index.ts`, `friends.tsx`, one toy in `src/components/landing/`, art in `src/components/art/`.

- [ ] Word list: every line `level | topic | term | reading or hint`, no duplicates, counts per level within 10% of plan.
- [ ] Guides for writers and reviewers, and checkers for cards and questions.
- [ ] Write cards in batches of about 150, grammar, questions, letter guide. Each batch passes its checker.
- [ ] Review: second reader for every card, blind solve for every question, dictionary check for readings (ja: JMdict; zh: official syllabus) and gender, plural and forms (de, es: Wiktionary).
- [ ] Merge, `npm run content:check`, set `is_active: true`.
- [ ] Landing page and toy; view on phone and desktop width.

## Task 6: Whole-site check

- [ ] Production build in demo mode; walk home, landing, dashboard, topic, level, study, quiz (all four types), match, exam, mock test, alphabet in all five languages at 375 px and desktop, no console errors, no horizontal scroll.
- [ ] README: languages, exam papers, how to add one.
- [ ] Fresh reviewer reads the code diff.
