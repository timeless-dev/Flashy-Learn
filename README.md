# Wordopus — language lessons and flashcards that stick

A language-learning site built with **Next.js 16** (App Router, Cache Components) and **Supabase**. It teaches **Korean, Japanese,
Chinese, Spanish and German**, each from the first words to the highest exam level. More languages can be added.

- **Flashcards with spaced repetition.** [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) schedules every card.
  The cards show audio, a mnemonic, details and an example sentence, plus what each language needs: the Hangul letters of a Korean word,
  the reading above Japanese and Chinese characters, tone colours, the plural of a German noun.
  You can swipe or use the keyboard, and undo your last answer.
- **Study by topic** (food, travel, family…) **or by exam level** (TOPIK 1–6, JLPT N5–N1, HSK 1–9, DELE A1–C2, Goethe A1–C2).
- **Multiple-choice quizzes.** There are four kinds: meaning, reverse recall (English → Korean), listening and fill-in-the-blank.
  The wrong answers are picked to look like the right one.
- **See the words first.** Flashcards, quizzes, Match pairs and the games offer a look at their words before they start. Exams don't.
- **Practice counts.** A right answer in a quiz or Match pairs works like pressing "Good" on that word's flashcard, so two make a
  new word learned. Wrong answers cost nothing. Without a topic or level, practice uses the words you've met, then the first ones of the language.
- **Match pairs**, to practise words against the clock. It counts as practice, not as a game.
- **Games** have their own page in each language (`/ko/games`). Memory is the first. To add one: an entry in `GAMES` (`src/lib/modes.ts`),
  an icon (`src/components/dashboard/mode-icons.ts`) and a page in `src/app/[lang]/(focus)/games/<name>/`.
- **All languages** are on `/languages`, with a search. A new language shows up there by itself.
- **Mock exams** in the style of each language's official exam (reading and listening, with explanations) and a
  **letter guide** (Hangul with a syllable builder, kana, pinyin and tones, the Spanish and German alphabet, each with a quiz).
- **Progress page.** It shows mastery by level and topic, true retention, a 6-month activity map and the reviews coming up.
  It also tracks streaks, daily goals and XP.
- **Guest mode.** Progress is saved in the browser. When the learner signs in, it moves into their account and syncs across devices.
- **Demo mode.** With no Supabase keys, the site runs on the JSON files in `/content`.

## Quick start (demo mode, no backend)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Content is read from `content/`, and progress is saved in your browser's localStorage.

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run content:check` | Validate every `content/<lang>/*.json` file and print counts |
| `npm run seed` | Upsert the content into Supabase and upload media |

## Connect Supabase

1. **Create a project** at [supabase.com](https://supabase.com).
2. **Create the schema.** Open **SQL Editor**, paste the *contents* of [`supabase/migrations/20261219000000_init.sql`](supabase/migrations/20261219000000_init.sql) (not its path) and click **Run**. If Supabase warns about a destructive operation, confirm: those are only `drop … if exists` lines that make the script safe to re-run.
   With the Supabase CLI you can run `supabase link` then `supabase db push` instead.
   The migration creates:
   - the content tables, which anyone can read: `languages`, `exams`, `levels`, `topics`, `cards`, `card_topics`, `questions`, `characters`
   - the learner tables, where row-level security lets each user see only their own rows: `profiles`, `user_cards`, `review_logs`, `daily_activity`, `quiz_attempts`
   - the views and RPC functions the app uses
   - explicit table permissions, so it also works on projects that don't expose new tables automatically

   The public `media` storage bucket for audio and images is created by the seed script the first time it uploads a file.
3. **Add the environment variables.** Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the publishable key, or set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the legacy anon key instead
   - `SUPABASE_SECRET_KEY`: the secret key (`sb_secret_…`), or set `SUPABASE_SERVICE_ROLE_KEY` to the legacy service_role key instead. Only the seed script uses it. Never put it in a `NEXT_PUBLIC_` variable.
   - `REVALIDATE_SECRET` and `SITE_URL`: optional. If they are set, the seed script refreshes the site's content cache when it finishes.
4. **Seed the content:** `npm run seed`. You can run it again at any time. Words, topics and levels that are already in Supabase are left alone, because they are edited in the [admin panel](#admin-panel). Only new ones are added.
   To seed one language, run `npm run seed -- ko`.
5. **Set up sign-in.** Open **Authentication → URL Configuration**:
   - Set **Site URL** to your domain, for example `https://your-app.vercel.app`. New projects start with `http://localhost:3000`, and Supabase sends people there whenever a link's address isn't allowed.
   - Add these **Redirect URLs**: `http://localhost:3000/**` and `https://your-app.vercel.app/**`. Keep the `/**`: the app adds `?next=…` to its callback links, so an entry ending in `/auth/callback` would not match.
   - Email and password works by default. Magic links use the same callback.
   - Google is optional. Enable it under **Authentication → Providers** and add the Google OAuth client ID and secret. The **Continue with Google** button appears on the sign-in page once it is on.

The site switches out of demo mode automatically as soon as the Supabase URL and key are set.

## Deploy to Vercel

1. Push the repo to GitHub, then **Import** it in Vercel. The framework preset is detected as Next.js.
2. Add the environment variables in **Project → Settings → Environment Variables**.
   The **Supabase integration** in the Vercel Marketplace can fill in the Supabase ones for you.
3. Deploy. Then set Supabase's Site URL and redirect URLs to the production domain, as described in step 5 above. Until you do, confirmation emails link to `localhost`.

Content pages are cached for hours and tagged `content`. After seeding, the seed script calls `POST /api/revalidate` with
`Authorization: Bearer $REVALIDATE_SECRET`, so new words appear without a redeploy.

## Content format

Each language is a folder of JSON files, for example `content/ko/`:

| File | Contents |
| --- | --- |
| `../languages.json` | All languages. `is_active: false` shows a language as "coming soon". |
| `exams.json` | Exam families, for example TOPIK |
| `levels.json` | `{ slug, name, exam, tier, cefr, target_words, description, sort_order }` |
| `topics.json` | `{ slug, name, icon, color, description, sort_order }` |
| `cards.json` | Words and phrases (see below) |
| `questions.json` | Exam-style MCQs: `kind` is `vocabulary`, `grammar`, `reading` or `listening`. `answer` is the 0-based index into `options`. Keys like `topik1-a-07`, `jlptn5-a-001` or `deleb1-a-001` build full mock tests (see below). |
| `characters.json` | Letters for the alphabet page. Each `kind` is a group of `src/components/alphabet/guides.ts`. |

A card:

```json
{
  "key": "bibimbap",
  "type": "word",
  "term": "비빔밥",
  "romanization": "bibimbap",
  "ipa": "/pi.bim.bap̚/",
  "meaning": "bibimbap (mixed rice with vegetables)",
  "part_of_speech": "noun",
  "example": "점심에 비빔밥을 먹었어요.",
  "example_romanization": "jeomsime bibimbabeul meogeosseoyo.",
  "example_translation": "I ate bibimbap for lunch.",
  "mnemonic": "비비다 (to mix) + 밥 (rice): literally 'mixed rice'.",
  "topics": ["food"],
  "level": "topik-1",
  "frequency": 120,
  "audio": "bibimbap.mp3",
  "image": "bibimbap.jpg"
}
```

- `key` is the card's permanent identity. Learner progress is stored against it, so don't rename it.
- `frequency` orders new cards: lower numbers are introduced first.
- `audio` and `image` are optional. Put the files in `content/<lang>/media/` and `npm run seed` uploads them to the `media` bucket.
  A full URL also works. Cards without audio use the browser's text-to-speech in the language's `tts_locale`.

What the fields hold in each language:

| | `romanization` | `pronunciation` | `example_romanization` |
| --- | --- | --- | --- |
| Korean | romanized word | Hangul as it is said, if it differs | romanized sentence |
| Japanese | romaji | kana reading of a word with kanji | kana reading of the sentence, with spaces and every particle on its own: `わたし は みず を のみます。` |
| Chinese | pinyin with tone marks | the same pinyin, so listening quizzes keep words that sound alike apart | pinyin of the sentence |
| Spanish, German | the forms to learn: `die Hunde`, `hablo, hablé, hablado` | only for words that sound like another one | – |

Outside Korean, the taught word stands in braces in `example`: `"Ich {stehe} um sieben {auf}."` The braces aren't shown. They make the word bold and
turn the sentence into a fill-in-the-blank question.

**Mock tests** are questions whose keys count through one paper: `<paper>-<letter>-<number>`. A test appears once all its questions are there.
The papers, their sections, times and pass marks are in `src/lib/mock-papers.ts`: `topik1`, `topik2`, `jlptn5` to `jlptn1`, `hsk1` to `hsk6`,
`delea1` to `delec2` and `goethea1` to `goethec2`. The keys of other questions must not start with an exam's name.

Run `npm run content:check` after editing. It catches duplicate keys, unknown topics and levels, bad answer indexes, unfinished mock tests,
braces that don't pair up, and readings or pinyin that don't fit their sentence.

### Adding a language

1. Add an entry to `content/languages.json`: `code`, `name`, `native_name`, `flag`, `tts_locale`, `script_name`, `accent`.
2. Create `content/<code>/` with the same files as `ko`. `characters.json` is optional: without it, the alphabet page shows a script overview.
   With it, describe the letters and their groups in `src/components/alphabet/guides.ts`. For mock tests, add the exam to `src/lib/mock-papers.ts`.
3. Set `is_active: true`, then run `npm run content:check` and `npm run seed`.
4. Optional: give it its own landing page. `/learn/<name>` works straight away from the name, tagline, levels and topics.
   To add artwork and playable sections, copy `src/components/landing/languages/korean.tsx`, list the new file in `index.ts` beside it,
   and add a character and greeting to `friends.tsx` for the home page.

The routes (`/<lang>/…`), the exam pages and the progress tracking all work per language automatically.

## Lessons

**Korean has the full course: 100 lessons in 20 units,** from the first letter to telling your own story. The other languages have ten
beginner lessons each, and move to the full course one at a time. [docs/lesson-standard.md](docs/lesson-standard.md) says what a full
course is made of and how to write one.

- **Full course:** one file per unit in `content/<lang>/lessons/NN-<slug>.json`, listed in teaching order in `src/lib/lessons/korean.ts`.
- **Short course:** `content/<lang>/lessons.json`.

Lessons are read straight from the repo: no migration, no seeding.
The words in them are card `key`s, so a word edited or hidden in the admin panel changes in its lesson too.

- **Edit or add:** change the JSON, then run `npm run content:check`. It finds unknown words, missing translations and broken questions.
- **Results** are saved as quiz attempts (mode `lesson:<slug>`), about 100 bytes each.
- **Design and reasons:** `docs/superpowers/specs/2026-12-27-lessons-design.md` and `2026-12-28-korean-course-design.md`

### Pronunciation in brackets

Beginners can't read Hangul, kana or characters yet, so every Korean, Japanese or Chinese word in an English text is shown with its
pronunciation: 안녕히 (annyeonghi). This covers lessons, notes, memory tips, exam explanations, the script guide and topic descriptions.

- **Write texts without it.** The site adds it when it shows them (`src/lib/content/readings.ts`), so the database stays as it is.
- **After changing Japanese or Chinese texts,** run `npm run readings` and commit `content/<lang>/readings.json`. `npm run content:check` reminds you.
  A Japanese or Chinese text that is only changed in the admin panel shows new phrases without it until then. Korean always works.
- **A reading you write yourself wins:** "僕 (ぼく)" is shown as "僕 (boku, ぼく)", and "很 (hěn)" stays as it is.
- **Accuracy:** `npm run readings -- --test` compares the method with card examples it hasn't seen.
- Learners who turn romanization off in the settings don't see it in notes, tips and exam explanations.

### Changing lessons without losing anyone's progress

Only the result of a finished test is saved: in `quiz_attempts` for signed-in learners, in the browser for guests (it moves to
their account when they sign in). A result is tied to the lesson's `slug`. A checkpoint's is tied to its unit's `slug`, or in a short course to its number (1 is lessons 1–5).

1. **Never change a `slug` once the site is live,** of a lesson or a unit. It would show as not passed, and a lesson's web address would break.
2. **In a short course, add new lessons at the end.** In the middle, a passed checkpoint would cover different lessons. In a full course,
   lessons can move, as long as a unit keeps teaching the same things.
3. **Text, titles and questions are safe to change.**
4. **Deleting a lesson** removes it from the list and breaks its web address. Its words stay in learners' flashcards.
5. **When a language gets the full course,** add it to `LESSON_COUNT` in `scripts/lessons-lib.mjs` and to `UNITS` in `src/lib/lessons/index.ts`.
   Keep the slugs of its first ten lessons. Give two units `"oldCheckpoint": 1` and `2`: whoever passed that checkpoint in the short course keeps it there.

### Moving lessons to Supabase later

Worth doing when lessons should be edited in the admin panel, or by someone who doesn't work with code. Size is not a reason.

- Add a table with the language, the `slug`, the position and the lesson's content, and import the JSON files into it.
- Keep every `slug` and the order the same, and all progress stays: `quiz_attempts` doesn't change.
- `src/lib/lessons/index.ts` is the only file of the site that reads the JSON. Its functions would become async, so the pages that call them need an `await`.
- Run the checks in `scripts/lessons-lib.mjs` before saving an edit, so a broken question can't go live.

## Being found in search

- **Name, tagline and descriptions** are in `src/lib/site.ts`. Titles, share previews, the app manifest and structured data read them from there.
- **The octopus** is drawn in `src/components/art/octopus-shapes.ts`. The logo and share picture use it directly. Run `npm run icons` after changing it to remake the icon files.
- **Set `NEXT_PUBLIC_SITE_URL`** to your own domain (e.g. `https://example.com`) before you build. Canonical links, the sitemap and share previews use it. Without it, Vercel's production address is used.
- `/sitemap.xml` lists every lesson, topic, level and landing page. Submit it in Google Search Console and Bing Webmaster Tools.
- Sessions, sign-in, settings and personal pages carry `noindex`. `/llms.txt` is a plain list of the main pages for AI tools that look for one; Google doesn't use it.

## Ranked exams and leaderboards

Every 10 words a signed-in learner has learned unlock a ranked exam on those words. A retry asks all 10 again, the best run
counts, and points add up on a leaderboard per language (`/ko/leaderboard`).

- **Set up:** run `supabase/migrations/20261224000000_ranked.sql` and then `20261224120000_ranked_ten.sql` in the Supabase SQL editor. Until then the page says it isn't open yet.
- **Fairness:** the database picks the questions, keeps the answers and counts the points. A browser can't write a score.
- **Nicknames** are public and not filtered. To rename or remove someone, edit the `ranked_players` table.
- **Rules and reasons:** `docs/superpowers/specs/2026-12-24-ranked-exams-design.md`

## Export to Anki

Every topic page has an **Export to Anki** button. It downloads the topic as an `.apkg` file with the meaning, reading, example and notes of
every word. Anki reads the words aloud with the device's own voice.

- Importing a topic again updates its words and keeps the learner's progress in Anki.
- A word in two topics is one card in Anki. It stays in the deck that was imported first and is tagged with both topics.
- The deck is made in `src/lib/anki.ts`.

## Admin panel

`/admin` manages users, words, categories, reports and feedback, and shows how many people use the site.

- **Set up:** run [`supabase/migrations/20261226000000_admin.sql`](supabase/migrations/20261226000000_admin.sql) in the Supabase SQL editor, after the other migrations. Then run [`20261231000000_feedback.sql`](supabase/migrations/20261231000000_feedback.sql) for the feedback button. If you ever run an older migration again, finish with these two in the same order, or hidden words come back and the panel can't open feedback.
- **Add an admin:** sign up on the site first, then run this line in the SQL editor with your own email:
  ```sql
  insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
  ```
  To remove one, delete their row from `admins`. Nobody can change this table from a browser.
- **Words and categories:** Supabase is the source of truth once content is seeded. An edit in the panel does not change the JSON files, and `npm run seed` does not undo it. Questions, exams and script characters still come from the files. Hiding keeps learners' progress, and nothing is deleted.
- **Feedback:** the button at the bottom right of every page, except in the middle of a session, sends a message to `/admin/feedback` with the page it was sent from and, for someone signed in, their account. Guests can send 200 a day together, an account 20 (change it in `send_feedback`).
- **What is counted:** a random ID per browser, visits, pages per visit, country, device type, the site they came from and the languages they open. No name, email or IP address is stored with it. Bots and admins are left out, and a day counts at most 10,000 new visitors so that made-up ones can't fill the database (change it in `record_visit`). Visitors from places where the law asks for consent are asked first, and anyone can turn counting off in Settings.
- **For ad partners:** **Audience → Partner summary** prints one page without personal details or revenue. The revenue figure on the other pages is only an estimate from a rate you type in.
- **Rules and reasons:** `docs/superpowers/specs/2026-12-26-admin-panel-design.md`

## Project layout

```
content/                 JSON content (source of truth for seeding & demo mode)
scripts/                 validate-content.mjs, seed.mjs
supabase/migrations/     schema, RLS, views, RPCs, grants
src/app/
  page.tsx               general landing page: what Wordopus is and which languages it has
  learn/[language]/      landing page for one language, e.g. /learn/korean
  [lang]/(main)/         dashboard, lessons, topics, levels, practice hub, alphabet, progress, leaderboard
  [lang]/(focus)/        distraction-free lessons, study, quiz, match, exam and ranked sessions
  api/[lang]/            queue, practice, questions, anki endpoints; api/revalidate
  admin/                 the admin panel; api/admin, api/visit
  auth/callback, login, settings
src/lib/
  content/               ContentSource (demo JSON or Supabase) + cached getters
  progress/              FSRS scheduling, local & Supabase stores, stats, provider
src/components/          UI, grouped by feature
```

## The learning design, briefly

- **Spaced repetition (FSRS, 90% target retention).** The app shows reviews before new cards, introduces a capped number of
  new cards per day, and brings a failed card back within the same session.
- **Active recall before reveal.** Romanization can be hidden until the answer is revealed, so learners read Hangul instead
  of relying on it.
- **Desirable difficulty.** Learners can switch to production mode (English → Korean), listening quizzes or exam mode.
- **Dual coding.** Every card has audio, and the jamo breakdown links each word's spelling to its sound.
- **Interleaving.** Sessions mix review cards with new ones. The mixed quiz mode switches between question types.
- **Motivation without anxiety.** There is a small daily goal, a streak that you don't lose for not having studied yet today,
  XP, short sessions and undo.
