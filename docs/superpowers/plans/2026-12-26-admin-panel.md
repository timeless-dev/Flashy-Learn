# Admin Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a private `/admin` panel for users, words, categories and reports, with visitor numbers fit to show ad partners.

**Architecture:** one new migration holds the tables and every admin function; each function checks the caller is an admin. The panel is a set of client pages that call those functions with the signed-in browser session, like `src/lib/ranked.ts`. Visits go through one route, `/api/visit`, which adds country and device and drops bots.

**Tech Stack:** Next.js 16.5 (App Router, Cache Components), Supabase, Tailwind 4, `node --test`. New dev dependency: `@electric-sql/pglite` (in-memory Postgres for database tests).

**Spec:** `docs/superpowers/specs/2026-12-26-admin-panel-design.md`

## Global Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- No Supabase secret key on the site. No admin data in server-rendered HTML.
- Existing migration files stay untouched. All migrations in order must run twice.
- The site must keep working before the new migration has been run, and in demo mode.
- Never store an IP address, name, email, account ID or full user agent with a visit.
- Visit gap: 30 minutes. Days: UTC, except active learners (`daily_activity.day`).
- Report limits: 1 open per account per word, 10 open per word, 200 from guests per day, note ≤ 500 characters.
- Every admin change writes one `admin_log` row with before and after.
- Do not commit unless the user has asked for commits.

## Review Focus

1. **The new migration hasn't been run yet:** every existing page works as before; `/admin` says what to run. (Tasks 4, 6)
2. **Someone learned a word that is later hidden, as a guest:** the due count and the session agree, and progress returns when it is shown again. (Task 4)
3. **Two admins, or one admin in two tabs, edit the same word:** the second save is refused with "This word changed since you opened it", not silently overwritten. (Tasks 1, 8)
4. **A visitor with blocked browser storage, or who navigates very fast:** no errors on the page and no extra visitors. (Task 5)
5. **An empty month, or the first day of counting:** pages show 0 or "not enough data yet", never NaN or a fake 100%. (Tasks 2, 7)

## Files

| File | Responsibility |
| --- | --- |
| `supabase/migrations/20261226000000_admin.sql` | Tables, views, functions, access |
| `tests/db/helper.mjs` | `openDb()`, `asUser(db, id, fn)`, `asGuest(db, fn)` on PGlite |
| `tests/db-{access,audience,content,people}.test.mjs` | Database tests, one file per area so they run in parallel |
| `src/lib/card-rules.ts` | Word checks shared by seed script and panel |
| `src/lib/visits.ts` | Pure: consent countries, bot and device detection, source, language from path |
| `src/app/api/visit/route.ts`, `src/components/visit-counter.tsx` | Counting and the notice |
| `src/app/api/[lang]/hidden/route.ts`, `src/lib/progress/visible-store.ts` | Hidden words for every progress screen |
| `src/lib/admin.ts` | Types and calls for every admin function |
| `src/app/admin/**`, `src/components/admin/**` | The panel |
| `src/components/report-word.tsx` | "Report a problem" |

---

### Task 1: Database: access, content and hidden words

**Files:** Create the migration, `tests/db/helper.mjs`, `tests/db-access.test.mjs`, `tests/db-content.test.mjs`. Modify `package.json` (dev dependency; existing `test` script already matches).

**Interfaces — Produces:**
- Tables: `admins(user_id, added_at)`, `admin_log(id, admin_id, at, action, target, label, before, after)`, `hidden_cards(card_id)`, `hidden_topics(topic_id)`
- `is_admin() → boolean` (guests get false); internal `admin_check()` raises `Not allowed.` with code `42501`; internal `admin_note(action, target, label, before, after)`
- `admin_words(p_lang, p_search, p_topic, p_level, p_hidden boolean, p_limit, p_offset) → {total, rows}`
- `admin_word(p_id) → jsonb` including `topic_slugs`, `level_slug`, `hidden`, `updated_at`
- `admin_save_word(p_id uuid, p_word jsonb, p_seen timestamptz) → uuid` (null `p_id` creates, with key `panel-<8 hex>`)
- `admin_same_term(p_lang, p_term, p_except uuid) → {id, meaning}[]`
- `admin_set_word_hidden(p_id, p_hidden)`
- `admin_topics(p_lang)`, `admin_save_topic(p_id, p_lang, p_topic jsonb) → uuid`, `admin_set_topic_hidden(p_id, p_hidden)`, `admin_order_topics(p_lang, p_ids uuid[])`, `admin_save_level(p_id, p_name, p_description)`

- [ ] **Step 1: Write the helper.** Fake `auth.users` (`email`, `raw_user_meta_data`, `created_at`, `last_sign_in_at`, `banned_until`), `auth.sessions(user_id)`, `auth.uid()` from `request.jwt.claim.sub`, and roles `anon`, `authenticated`, `service_role`; then all migrations in order.
- [ ] **Step 2: Write failing tests.**
  - `every migration runs twice`
  - `guests and learners are refused by every admin function`: loop over `pg_proc` names like `admin\_%`; assert no execute right for `anon`, and `42501` for an ordinary `authenticated` user. New functions are covered automatically.
  - `browser roles cannot read or write admin tables`
  - `a learner cannot add themselves to admins`
  - `hidden word leaves card_view, counts, get_new_cards and get_random_cards; user_cards row stays`
  - `hidden topic leaves topic_view and topic_slugs; its words stay`
  - `new ranked exams skip hidden words; an unlocked exam keeps all 10; hidden words are never wrong options`
  - `saving a word updates topics, level and learners' stored level_slug and topic_slugs, and logs before and after`
  - `saving with an old updated_at raises "This word changed since you opened it."`
- [ ] **Step 3: Run** `node --test tests/db-access.test.mjs tests/db-content.test.mjs`. Expected: FAIL, functions missing.
- [ ] **Step 4: Write the migration.** Replace `card_view`, `topic_view`, `level_view` with the same columns in the same order plus a filter on the hidden tables. Replace `ranked_unlock`, `ranked_build` and `ranked_status` from their newest versions, adding only the hidden filter. `hidden_cards` is publicly readable (IDs only). Revoke everything from browser roles first, then grant by name. End with `notify pgrst, 'reload schema'` and a one-line "Done" result like the previous migration.
- [ ] **Step 5: Run the same command.** Expected: PASS.

### Task 2: Database: visits and figures

**Files:** Modify the migration. Create `tests/db-audience.test.mjs`.

**Interfaces — Produces:**
- Tables: `visitors(id, first_seen, last_seen, internal)`, `visits(id, visitor_id, started_at, last_at, pages, country, device, source, languages text[])`
- `record_visit(p_visitor uuid, p_lang, p_country, p_device, p_source) → void`, callable by guests
- `admin_audience(p_month date, p_now timestamptz default now()) → jsonb`: `{visitors, new, returning, visits, pages, days:[{day,visitors}], weeks:[{week,visitors}], back:{d1,d7,d30}, countries, devices, languages, sources, learners:[{month,count}], since}`. Each `back` entry is `{of, came}`; each breakdown is `[{name, visitors}]`, largest first.
- `admin_overview(p_now default now()) → jsonb`: `{now, before}` each `{visitors, returning, visits, pages, signups}`, plus `open_reports` and `log` (latest 20)

- [ ] **Step 1: Write failing tests** on fixed dates, with expected values written by hand in the test:
  - 29-minute gap = 1 visit, 31-minute gap = 2
  - a visit from 31 January 23:50 to 1 February 00:10 counts in January
  - a visitor first seen in the month who returns another day is both new and returning
  - `back.d7`: first seen 8 days before month end and back on day 7 → came; back on day 6 only → not; first seen 3 days before the end → not in `of`
  - the figure for January is the same when asked in January's last minute and in March
  - an admin's call marks the visitor internal and removes its earlier visits from every figure
  - active learners leave out admins and days before the account existed
  - overview on 10 March compares 1–10 March with 1–10 February; on 31 March, with all of February
  - an empty month gives zeros and empty lists
  - `record_visit` keeps only known devices, two-letter countries and existing languages, and trims the source to 100 characters
- [ ] **Step 2: Run** `node --test tests/db-audience.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** `record_visit` takes an advisory lock on the visitor ID, so two tabs can't open two visits. A visit belongs to the period it started in. Index `visits(started_at)` and `visits(visitor_id, started_at)`.
- [ ] **Step 4: Run again.** Expected: PASS.

### Task 3: Database: users and reports

**Files:** Modify the migration. Create `tests/db-people.test.mjs`.

**Interfaces — Produces:**
- `word_reports(id, card_id, user_id, reason, note, status, created_at, resolved_at, resolved_by)`; reasons `meaning|reading|example|other`; statuses `open|fixed|dismissed`
- `ranked_players.locked boolean not null default false`
- `report_word(p_card uuid, p_reason text, p_note text) → void`, callable by guests
- `admin_reports(p_status) → [{card_id, language_code, term, meaning, hidden, count, reports:[{reason, note, created_at}]}]`
- `admin_resolve_reports(p_card, p_status)`: resolves every open report of that word
- `admin_users(p_search, p_limit, p_offset) → {total, rows:[{id, email, joined, last_active, languages, words, nickname, locked, blocked, admin}]}`
- `admin_set_blocked(p_user, p_blocked)`, `admin_rename_player(p_user, p_name)`

- [ ] **Step 1: Write failing tests.**
  - each limit in Global Constraints, at the limit and one past it; a second report by the same account raises `You already reported this word. Thank you!`
  - blocking sets `banned_until` 100 years ahead, deletes the account's sessions and removes it from the leaderboard; unblocking reverses the ban and the board
  - an admin can't be blocked
  - a renamed player is locked: `set_ranked_nickname` raises `Your nickname was changed by a moderator and can't be edited.`
  - renaming follows the nickname rules, including "taken"
  - search treats `%` and `_` as plain characters
- [ ] **Step 2: Run** `node --test tests/db-people.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use a real date for the ban, not `infinity`, which Supabase's sign-in service may not read. Move the nickname checks into one internal function used by both callers.
- [ ] **Step 4: Run again.** Expected: PASS.

### Task 4: Hidden words and safe reloads in the app

**Files:** Create `src/lib/card-rules.ts`, `src/app/api/[lang]/hidden/route.ts`, `src/lib/progress/visible-store.ts`, `tests/card-rules.test.mjs`, `tests/seed-new.test.mjs`. Modify `scripts/content-lib.mjs`, `scripts/seed.mjs`, `src/lib/content/{source,supabase,demo,index}.ts`, `src/lib/progress/provider.tsx`, `src/app/api/[lang]/cards/route.ts`.

**Interfaces — Produces:**
- `cardProblems(card, lang): string[]` moved to `card-rules.ts`; `content-lib.mjs` imports it
- `onlyNew(rows, existing: Set<string>, field): rows` in `content-lib.mjs`
- `ContentSource.hiddenCardIds(lang): Promise<string[]>`; demo returns `[]`
- `visibleStore(store, loadHidden: (lang) => Promise<Set<string>>): ProgressStore`: only `loadStates` differs

- [ ] **Step 1: Write failing tests.** `cardProblems` on one good and one bad word for ja, zh, de and ko; `onlyNew` drops existing keys; `visibleStore` leaves hidden IDs out of `loadStates`, keeps them in the wrapped store, and returns everything if the list can't load.
- [ ] **Step 2: Run** `node --test tests/card-rules.test.mjs tests/seed-new.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The context exposes the wrapped store. `moveGuestProgressToAccount` keeps the raw ones, so hidden progress moves too.
  - `cardCount` reads `card_view`, not `cards`.
  - `hiddenCardIds` returns `[]` when the table doesn't exist yet.
  - Seed: read existing keys in pages of 1,000, then insert only new cards, topics and levels, and topic links only for new cards. Questions, letters, exams and languages stay as they are. Print `N new, M already there (left alone)`.
  - Word details: `s-maxage=300, stale-while-revalidate=600`.
- [ ] **Step 4: Run** `npm test`, `npm run content:check`, `npm run typecheck` and `npm run lint` at the same time. Expected: all pass.

### Task 5: Counting visits

**Files:** Create `src/lib/visits.ts`, `tests/visits.test.mjs`, `src/app/api/visit/route.ts`, `src/components/visit-counter.tsx`. Modify `src/app/layout.tsx`, `src/components/settings-form.tsx`.

**Interfaces — Produces:**
- `needsConsent(country: string | null): boolean`: EU 27, IS, LI, NO, GB, CH, and unknown
- `isBot(ua: string): boolean`, `deviceOf(ua: string): "phone" | "tablet" | "computer"`, `sourceOf(referrer: string, ownHost: string): string` (`direct` when empty or our own site; host without `www.` otherwise), `languageOf(path: string): string | null`
- `POST /api/visit` with `{id?, agreed?, path, referrer}` → `{next: "ask" | "create" | "done"}`
- Browser keys: `flashy:v1:visitor`, `flashy:v1:visits-ok` (`yes` or `no`)

- [ ] **Step 1: Write failing tests** for the five pure functions, including an empty user agent (bot), iPad, Googlebot, and `/learn/korean` → `null` against `/ko/study` → `ko`.
- [ ] **Step 2: Run** `node --test tests/visits.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Country comes from `x-vercel-ip-country`. No ID and no consent needed → `create`; consent needed and not agreed → `ask`. The ID is created with `crypto.randomUUID()` only after `create` or a yes.
  - The browser sends its access token when signed in, so the database can recognise admins.
  - `/admin` paths, `navigator.webdriver` and hidden prerendered pages send nothing. Requests go one after another. Storage errors mean "don't count". A missing database function is ignored quietly.
  - Notice: "Can we count your visit? We'd use a random ID to see how many people use Flashy. No name, no ads." Buttons of equal weight: **That's fine** and **No thanks**.
  - Settings row "Count my visits". Turning it off removes the ID and stores `no`.
- [ ] **Step 4: Run the test**, then check in the browser: an unknown country shows the notice, both answers persist over a reload, and nothing is stored before an answer.

### Task 6: Panel shell and access

**Files:** Create `src/lib/admin.ts`, `src/app/admin/layout.tsx`, `src/components/admin/{admin-gate,admin-nav,use-admin}.tsx`, `src/app/api/admin/refresh/route.ts`.

**Interfaces — Produces:**
- One typed function per admin database function, all through `call<T>()`; errors `AdminUnavailable` (function missing) and `NotAdmin` (`42501`)
- `refreshSite(): Promise<void>` → `POST /api/admin/refresh` with the access token. The route asks `is_admin` with that token, then calls `revalidateTag(CONTENT_TAG, { expire: 0 })`.
- `useAdmin<T>(key, load): {data, error, loading, reload}`

- [ ] **Step 1: Implement.** Gate states: loading, demo mode, signed out (sign-in link with `?next=/admin`), migration missing (names the file to run), not an admin (the normal not-found content), admin. `robots: { index: false, follow: false }`. The nav is a row on desktop and scrolls sideways on a phone.
- [ ] **Step 2: Check** `/api/admin/refresh` answers 401 without a token and with an ordinary learner's token, and that the HTML of `/admin` holds no data.

### Task 7: Overview, Audience and partner summary

**Files:** Create `src/app/admin/page.tsx`, `src/app/admin/audience/page.tsx`, `src/app/admin/audience/summary/page.tsx`, `src/components/admin/{stat,charts,revenue,overview,audience,partner-summary}.tsx`, `src/lib/admin-figures.ts`, `tests/admin-figures.test.mjs`. Load the `dataviz` skill before the charts.

**Interfaces — Produces:** `share(part, whole): string` (`"—"` when `whole` is 0), `change(now, before): string | null`, `revenue(visits, rate): number`

- [ ] **Step 1: Write failing tests:** `share(38, 100)` is `38%`, `share(0, 0)` is `—`, `change(5, 0)` is `null`, `revenue(9800, 10)` is `98`.
- [ ] **Step 2: Implement** the three helpers and the pages as the spec lists them. The rate is kept in `flashy:admin:rate`, default 10, minimum 0. Audience names the day counting began and says that people who decline aren't included. A come-back figure with fewer than 20 people behind it shows "not enough data yet". The summary has a Print button, a print stylesheet that hides the navigation, the definitions table, and no revenue.
- [ ] **Step 3: Run** `node --test tests/admin-figures.test.mjs`. Expected: PASS.

### Task 8: Users, Words, Categories, Reports

**Files:** Create `src/app/admin/{users,words,categories,reports}/page.tsx` and `src/components/admin/{users,words,word-form,categories,reports,confirm}.tsx`.

- [ ] **Step 1: Users.** Search, 50 per page, Block and Unblock with a confirmation that names the account, Rename nickname.
- [ ] **Step 2: Words.** Filters live in the URL. The form shows `cardProblems` next to the field and blocks saving on them; `admin_same_term` only warns. A refused save keeps what was typed and offers to load the newer version. After saving: `refreshSite()`.
- [ ] **Step 3: Categories.** Topic form with name, native name, description, icon and one of the 13 `ColorKey` colours; up and down buttons for order; hide and show; level name and description.
- [ ] **Step 4: Reports.** Open, Fixed and Dismissed tabs. *Edit word* opens the word form; saving offers "Mark reports as fixed".
- [ ] **Step 5: Run** `npm run typecheck` and `npm run lint` at the same time. Expected: both pass.

### Task 9: Report a problem

**Files:** Create `src/components/report-word.tsx`. Modify `src/components/study/flashcard.tsx`, `src/components/deck/word-list.tsx`.

**Interfaces — Produces:** `<ReportWord cardId={string} term={string} />`; renders nothing in demo mode

- [ ] **Step 1: Implement** a small dialog: four reasons, optional note with a counter, Send. Typing in it must not trigger the flashcard's keyboard shortcuts, tapping it must not flip or swipe the card, and Escape closes it and returns focus. Errors keep the text. If the database function is missing, say "Reports aren't open yet."
- [ ] **Step 2: Check** on a revealed card and an opened list row, with keyboard and at phone width.

### Task 10: README and full check

**Files:** Modify `README.md`.

- [ ] **Step 1: README.** Running the migration (always finish with the newest file); adding an admin with `insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';`; what is counted; the new seed rule; the new files in the project layout.
- [ ] **Step 2: Run** `npm test`, `npm run typecheck`, `npm run lint`, `npm run content:check` at the same time, then `npm run build`. Expected: all pass.
- [ ] **Step 3: Use the panel in a browser** against a local stand-in for Supabase running these migrations with sample data, never the real project: every page at 375px and 1280px, one edit, one hide, one block, one report from start to finish, and the printed summary.
- [ ] **Step 4: Go through Review Focus** line by line and record the result of each.
