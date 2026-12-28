# The lesson standard

How a full course is built, so that every language teaches the same way. Every language has one: Korean, Japanese, Chinese, Spanish and German. `npm run content:check` enforces the
numbers on this page (`scripts/lessons-lib.mjs`).

## The idea

A learner reads a little, then does something with it, then reads a little more. Every lesson starts from **one real sentence**,
takes it apart, and shows the grammar on top of it. Rules come from the sentence, never the other way round.

## The course

- **100 lessons in 20 units of 5.** A checkpoint closes each unit, and the fifth lesson of a unit has a short story.
- **Lessons are numbered by unit:** 2.3 is the third lesson of unit 2. The numbers follow from the order of the files.
- **Four stages of 25 lessons:** Start from zero, Everyday life, Real conversations, Speak freely.
- **One new idea per lesson.** A lesson only uses grammar from earlier lessons and its own.
- **The first units teach the script** when English speakers can't read it. Every word there uses only letters taught so far.
- **Words are cards** (`content/<lang>/cards.json`), 7 to 10 per lesson, each taught once in the whole course. The first four come
  before the grammar, so they are the ones the grammar needs.

Units live in `content/<lang>/lessons/NN-<slug>.json`, in the order of their file names.
A unit has `slug`, `title`, `goal`, `stage` and `lessons`. When a short course grows into a full one, `oldCheckpoint` (1 or 2) keeps a
checkpoint passed in the short course.

## A lesson, in the order the learner meets it

| Field | What it is |
| --- | --- |
| `slug`, `title`, `goal`, `description` | Title: at most 45 characters. Goal: what the learner can do afterwards. Description: 100–160 characters, for search results, says the language's name. |
| `intro` | 2–4 sentences: when you need this, and what is new. |
| `sentence` | The key sentence with `text`, `translation` and `parts`. A part is `{ t, means, note?, grammar? }`: a word, or a particle or ending on its own. Together the parts spell the sentence. `grammar: true` marks what this lesson is about. A form that melted together stays one part, and its note says how: 가 + 아요 → 가요. |
| `words` | Card keys. |
| `grammar` | `title`; `body` (2–4 short paragraphs); `pattern`; `table` (`head`, `rows`: the forms side by side, 2–4 columns); 3 `examples`; `tip` (a memory hook); `check` (one question). |
| `fill` | 3 sentences with a gap `__`: `text`, `translation`, `options` (3–4), `answer`, `why`. |
| `build` | 3 sentences cut into 3–7 `tiles`: practice, test, practice. `also` lists other right orders. |
| `grow` | One sentence that gets longer in 3–5 steps: `text`, `translation`, `note` (what was added and why it goes there). |
| `mistakes` | 2 mistakes learners really make: `en`, `wrong`, `right`, `why`. |
| `dialogue` | `scene`, 4–8 `lines` (`who`, `text`, `translation`) between 2 people, `check`. |
| `story` | Fifth lesson of a unit: `title`, 5–10 `lines` (`text`, `translation`), `check`. |
| `test` | 2 questions. The site adds 5 about the words and the second `build`. |
| `culture` | 2–3 sentences worth knowing. True, specific, no clichés. |

A lesson about letters has `letters` (`char`, `sound`, `hint`) and `sounds` (8–16 blocks to tap and tell apart) instead of `sentence`,
`grow`, `fill`, `mistakes` and `dialogue`. Its `build` spells words from letters (`"spell": true`).

## Japanese

Japanese has kanji and no spaces, so its lessons write both down. In every field the learner reads as Japanese (`text`, `t`, `tiles`, `also`,
`wrong`, `right`, the cells of `table`, the `options` of a `fill`):

- Words stand apart, and particles are words of their own: `{私|わたし} は {学生|がくせい} です か。` The site leaves the spaces out on screen and makes the
  romaji from them.
- Every kanji and number has its reading in braces. It is shown as small kana above. Until katakana is taught (unit 4), katakana has one too.
- All other fields are English texts with normal Japanese in them. `npm run readings` adds the pronunciation there.

The script comes in three steps: hiragana in units 1 and 2, katakana in unit 4, the idea of kanji in lesson 5.2. The words of the kana lessons
are shown in kana. A kanji lesson has no `sounds`, because one kanji has several readings.

## Chinese

Chinese has no spaces, and its characters don't say how they are read. In every field the learner reads as Chinese (the same fields as in Japanese):

- Words stand apart, little words too: `我 不 是 学生 吗？` The site leaves the spaces out on screen and makes the pinyin from the words.
- `npm run readings` writes `content/zh/pinyin.json`, the pinyin of every word used. It comes from the cards, and `npm run readings -- --words` lists the
  words that are on no card, to be checked by eye. Names and exceptions are in `scripts/chinese-lib.mjs`.
- 不 and 一 change their tone by themselves, and 个, 里 and 上 get light after a number or noun. A character with another reading than usual gets it in braces: `{长|zhǎng}`, `{得|děi}`.
- Numbers are written in characters.
- All other fields are English texts with normal Chinese in them. `npm run readings` adds the pronunciation there.

Units 1 and 2 teach pinyin, the tones and the first characters, lesson 5.1 how characters are built. A voice can't read pinyin, so letters and spelled words have
`say`, a word in characters, and `sounds` look like `{妈|mā}`: the pinyin is shown and the character is said. A word in a pinyin lesson only uses first sounds
and endings taught so far.

## Spanish

Spanish has the alphabet English speakers know, so it needs no readings. Lessons 1.1 to 1.4 teach how the letters sound and which syllable is loud.

- **Spanish from Spain**, like the cards: `coche`, `vosotros`, `he comido hoy`. Say so where Latin America differs in something a learner will meet.
- Every sentence starts with a capital letter and ends with a sign. Questions and exclamations need `¿` and `¡`.
- A word that melted together (`del`, `dímelo`) stays one part of the sentence, and its note says how.
- In a lesson about letters, `sounds` are whole words of 2 to 7 letters that sound different everywhere: not `casa` next to `caza`. `src/lib/spanish.ts` works out how a word sounds. `build` puts
  syllables or letters together.

## German

German has the alphabet English speakers know, too. Lessons 1.1 to 1.4 teach how the letters sound.

- **Standard German from Germany**, like the cards. Say so where Austria or Switzerland differ in something a learner will meet.
- A noun comes with `der`, `die` or `das` and a capital letter everywhere, and with its plural from 3.3 on.
- A verb in two parts is two parts of the sentence (`rufe` … `an`), and the note of the first says that they belong together. `im` and `zum` are one part.
- Before the first past tense in unit 11, dialogues stay in the present.
- In a lesson about letters, `sounds` are whole words of 2 to 7 letters that are loud at the start and sound different: not `Rad` next to `Rat`. `src/lib/german.ts` works out how a word sounds.

## Rules for writing

- **Plain English, short sentences.** Talk to the learner as "you". No grammar terms without saying what they do: "the topic marker 는
  shows what you talk about". No dashes in the middle of sentences.
- **Correct and natural first.** A native speaker has to be happy to say every sentence. Everyday polite style unless the lesson is about another.
- **Compare with English** where it helps, and warn where it misleads.
- **One right answer.** Another option must be wrong, not just less nice. If two orders of a sentence are right, list them in `also`,
  or cut the tiles so that only one is.
- **`why` teaches.** It says the rule, not "that is correct".
- **Reuse words** from earlier lessons all the time. A new word that isn't in the lesson's list may only appear if the translation
  makes it clear, and at most twice per lesson.
- **Don't write pronunciations.** The site adds romanization to Korean sentences and to script words in English texts.
- **Write everything yourself.** Other courses can show what to cover, never how to say it.
