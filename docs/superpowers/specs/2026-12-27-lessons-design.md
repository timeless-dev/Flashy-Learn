# Lessons

**Why:** people who don't know a language yet need to be taught before they can revise. Lessons teach; flashcards make it stay.

## Approaches considered

1. Lessons replace the flashcards as the main path: loses the learners who only want words.
2. Two separate products: simple, but mistakes in one never lead to help in the other.
3. **Separate but linked (chosen by the owner):** same words, same progress, links both ways.

## What a learner sees

- Home offers "Learn step by step" and "Practice words".
- Ten beginner lessons per language, 5–8 minutes each: goal → 4 words → quick questions → one grammar point → the other words →
  a conversation → a test of 8 questions, 6 right to pass. A checkpoint covers lessons 1–5 and 6–10.
- A right answer adds the word to the learner's flashcards, as in quizzes.
- After a mistake in a quiz, cards or a lesson test there is a way back: "Learn this in Lesson N" once the answer is shown, and one
  suggested lesson on the results page. Never before the answer.
- A failed test offers a flashcard session with only the missed words.
- Every lesson can be opened in any order. Nothing is locked.

## How it is built

- `content/<lang>/lessons.json`, read by the server from the repo. No migration, no seeding. Words are card `key`s, so a word
  edited or hidden in the admin panel changes in the lesson too.
- `scripts/lessons-lib.mjs` checks the files (`npm run content:check`).
- Lesson results are `quiz_attempts` with mode `lesson:<slug>` (`checkpoint:<n>` for checkpoints): about 100 bytes per attempt.
- `/<lang>/lessons` and `/<lang>/lessons/<slug>` are full, readable pages for people and search engines. The interactive player
  is `/<lang>/lessons/<slug>/start` and is not indexed.

## Search

Lesson pages hold the whole lesson as text, with their own title, description, canonical address and structured data. The
sitemap lists only pages worth finding. Sessions, sign-in, settings and personal pages are kept out of the index.

## Not included

Speech recognition, locked paths, more than 10 lessons per language, lesson editing in the admin panel.
