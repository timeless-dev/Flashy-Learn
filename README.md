# Flashy — language flashcards that stay

A language-learning site built with **Next.js 16** (App Router, Cache Components) and **Supabase**. It starts with **Korean**
and is built for more languages. You add a language by adding content, without changing code.

- **Flashcards with spaced repetition.** [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) schedules every card.
  The cards show romanization and IPA, audio, the Hangul letters of each word, a mnemonic, details and an example sentence.
  You can swipe or use the keyboard, and undo your last answer.
- **Study by topic** (food, travel, family…) **or by exam level** (TOPIK 1–6, grouped as TOPIK I and TOPIK II).
- **Multiple-choice quizzes.** There are four kinds: meaning, reverse recall (English → Korean), listening and fill-in-the-blank.
  The wrong answers are picked to look like the right one.
- **Match game**, **TOPIK-style mock exams** (reading and listening, with explanations) and a **Hangul guide**
  (the letters, a syllable builder and a letter quiz).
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
4. **Seed the content:** `npm run seed`. You can run it again at any time, because it upserts by `key` and never duplicates.
   To seed one language, run `npm run seed -- ko`.
5. **Set up sign-in.** Open **Authentication → URL Configuration**:
   - Set **Site URL** to your domain, for example `https://your-app.vercel.app`.
   - Add these **Redirect URLs**: `http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`.
   - Email and password works by default. Magic links use the same callback.
   - Google is optional. Enable it under **Authentication → Providers** and add the Google OAuth client ID and secret. The **Continue with Google** button appears on the sign-in page once it is on.

The site switches out of demo mode automatically as soon as the Supabase URL and key are set.

## Deploy to Vercel

1. Push the repo to GitHub, then **Import** it in Vercel. The framework preset is detected as Next.js.
2. Add the environment variables in **Project → Settings → Environment Variables**.
   The **Supabase integration** in the Vercel Marketplace can fill in the Supabase ones for you.
3. Deploy. Then add the production `/auth/callback` URL to Supabase's redirect URLs, as described in step 5 above.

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
| `questions.json` | Exam-style MCQs: `kind` is `vocabulary`, `grammar`, `reading` or `listening`. `answer` is the 0-based index into `options`. Keys like `topik1-a-07` and `topik2-a-007` build full mock tests: a test appears once all its items are there (70 for TOPIK I, 100 for TOPIK II). |
| `characters.json` | Alphabet letters for the alphabet page |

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

Run `npm run content:check` after editing. It catches duplicate keys, unknown topics and levels, and bad answer indexes.

### Adding a language

1. Add an entry to `content/languages.json`: `code`, `name`, `native_name`, `flag`, `tts_locale`, `script_name`, `accent`.
2. Create `content/<code>/` with the same files as `ko`. `characters.json` is optional: without it, the alphabet page shows a script overview.
3. Set `is_active: true`, then run `npm run content:check` and `npm run seed`.
4. Optional: give it its own landing page. `/learn/<name>` works straight away from the name, tagline, levels and topics.
   To add artwork and playable sections, copy `src/components/landing/languages/korean.tsx`, list the new file in `index.ts` beside it,
   and add a character and greeting to `friends.tsx` for the home page.

The routes (`/<lang>/…`), the exam pages and the progress tracking all work per language automatically.

## Ranked exams and leaderboards

Every 10 words a signed-in learner has learned unlock a ranked exam on those words. A retry asks all 10 again, the best run
counts, and points add up on a leaderboard per language (`/ko/leaderboard`).

- **Set up:** run `supabase/migrations/20261224000000_ranked.sql` and then `20261224120000_ranked_ten.sql` in the Supabase SQL editor. Until then the page says it isn't open yet.
- **Fairness:** the database picks the questions, keeps the answers and counts the points. A browser can't write a score.
- **Nicknames** are public and not filtered. To rename or remove someone, edit the `ranked_players` table.
- **Rules and reasons:** `docs/superpowers/specs/2026-12-24-ranked-exams-design.md`

## Project layout

```
content/                 JSON content (source of truth for seeding & demo mode)
scripts/                 validate-content.mjs, seed.mjs
supabase/migrations/     schema, RLS, views, RPCs, grants
src/app/
  page.tsx               general landing page: what Flashy is and which languages it has
  learn/[language]/      landing page for one language, e.g. /learn/korean
  [lang]/(main)/         dashboard, topics, levels, practice hub, alphabet, progress, leaderboard
  [lang]/(focus)/        distraction-free study, quiz, match, exam and ranked sessions
  api/[lang]/            queue, practice, questions endpoints; api/revalidate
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
