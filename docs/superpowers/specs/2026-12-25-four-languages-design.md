# Japanese, Chinese, Spanish and German courses

Approved 2026-12-25.

**Why:** open the site to more learners than those studying Korean, with courses good enough that each language can stand on its own.

## Goal

Each new language reaches at least the Korean level, in content and in how gently it climbs:

| | Korean today | Each new language |
|---|---|---|
| Cards | 7,764 | at least 7,764 |
| Questions | 872 | at least 872 |
| Topics | 29 | the same 29 |
| Mock tests | 6 papers | one full listening + reading paper per level |
| Other | letter guide, landing page | letter or sound guide, landing page with its own art and toy |

| Language | Exam levels | Guide | Toy on the landing page |
|---|---|---|---|
| Japanese (`ja`) | JLPT N5–N1 | hiragana and katakana | build a word from kana |
| Chinese (`zh`) | HSK 1–6 and part of 7–9 (syllabus of November 2025) | pinyin, tones, first characters | bend one syllable through the tones |
| Spanish (`es`) | DELE A1–C2 | letters and sounds | spin a verb |
| German (`de`) | Goethe A1–C2 | letters and sounds | snap words together (Hand + Schuh) |

Order: shared site changes, Japanese, Chinese, Spanish, German. Each is finished before the next starts.

## Not included

Writing and speaking parts of the exams (they can't be marked automatically), recorded audio (the browser reads aloud, as for Korean), a translated interface. Nothing is published or seeded until the user says so.

## Rules

- Every card is written fresh. Word lists only decide which words to teach, and dictionaries only check readings, genders and forms. No text is copied from them.
- No source with a non-commercial licence (rules out CEFRLex), because the site may carry ads.
- No database changes: what the new languages need must fit the existing tables, so nobody has to run SQL.
- Korean must look and behave exactly as before.
- Mock tests follow the real paper's sections, item counts and times. Where an official figure couldn't be confirmed, the final report says so.
- Every card is read by a second reviewer. Every question is solved without seeing the answer.

## Approaches

1. **Write every card fresh, checked against lists (chosen).** Same method as Korean. Slowest, best and most even quality, no licence strings.
2. Import open dictionaries and example sentences. Fast, but examples are uneven, there are no notes or memory hooks, and share-alike licences are awkward with ads.
3. Translate the Korean cards. Fast, but levels, culture and grammar don't carry over.

## Decisions left to the builder, as decided

- The word being taught is marked with braces in the stored example (`Ich sehe den {Hund}.`) and stripped before display. This gives exact highlighting and fill-in-the-blank in languages without spaces or with changing endings, and needs no new column.
- Japanese and Chinese use the device's own fonts for study text. They are high quality on every platform and avoid a very large stylesheet.
- German and Spanish nouns are taught with their article (`der Hund`, `la casa`).
- For Chinese, the pinyin is also stored as the pronunciation, so ranked listening questions never offer two words that sound the same (他 / 她).
