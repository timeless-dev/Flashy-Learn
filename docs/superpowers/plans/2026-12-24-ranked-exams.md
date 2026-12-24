# Ranked exams implementation plan

**Goal:** ranked exams for every 25 learned words, and a leaderboard per language.
**Architecture:** one migration holds the tables and the functions that unlock, build, mark and rank. A small client module wraps those functions. Three screens use it.
**Spec:** `docs/superpowers/specs/2026-12-24-ranked-exams-design.md`

## Constraints

- Every retry has all 25 questions; the score is the best single run.
- Browser roles get no direct access to the ranked tables. Answers leave the database only after an exam is finished.
- The site must keep working before the migration has been run.

## Tasks

1. **Database** `supabase/migrations/20261224000000_ranked.sql`
   - `ranked_players`, `ranked_sets`, `ranked_words` (primary key user + card), `ranked_attempts`
   - `ranked_status(p_lang)`, `set_ranked_nickname(p_name)`, `start_ranked_exam(p_lang, p_number, p_listening)`, `finish_ranked_exam(p_attempt, p_answers)`, `leaderboard(p_lang)`
   - Tests: 24 / 25 / 50 words, best run kept, no double points, ties, resume, finishing twice, another person's exam, wrong answer count, guests, direct table access, languages kept apart, fair options.
2. **Client** `src/lib/ranked.ts`: types, calls, `RankedUnavailable` when the functions don't exist yet.
3. **Exam screen** `/[lang]/ranked?exam=N`: choose, then confirm; no feedback until the end; answers survive a refresh; failed sending can be retried.
4. **Leaderboard page** `/[lang]/leaderboard`: exams, nickname, board; guest, empty and not-set-up states.
5. **Dashboard card and navigation.**
6. **Checks:** real SQL behind the real screens, desktop and phone, keyboard, build.

## Review focus

- Someone signs in with 60 words learned as a guest: two exams unlock once the words have synced.
- A learned word is later forgotten: its exam stays as it was.
- The connection drops on "Finish": sending again must not count a second try.
- Two tabs open at once: no duplicate exams.
- Very long or Korean nicknames fit on a phone.
