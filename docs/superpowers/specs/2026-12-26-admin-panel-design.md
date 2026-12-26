# Admin panel and visitor numbers

**Why:** one private place to run Flashy (users, words, categories, reports), and visitor numbers solid enough to pitch ad partners later.

Points marked *(my call)* were filled in while writing and weren't discussed.

## Agreed

- Six pages: Overview, Audience, Users, Words, Categories, Reports.
- The panel is the main place to edit words. Reloading the content files only adds new words and never overwrites an edit.
- Words are hidden, not deleted, because deleting one also deletes every learner's progress on it.
- Only named accounts get in, and every admin change is logged.
- Visitors get a random ID. No name or IP address is stored with it. Bots and admins aren't counted.
- Visitors in Europe see a small notice first.
- Ads and Google Analytics come later.

## Must not happen

- Someone who isn't an admin reads an email address or changes a word.
- A content reload undoes work done in the panel.
- The numbers look better than they are. Every figure has one written definition, below.

## Approaches

1. **Checks inside the database, panel runs in the browser (chosen).** Every admin action is a Postgres function that first checks the caller is an admin. This is how ranked exams already work. The site needs no secret key, and the panel's pages hold no data until the database agrees to send it.
2. Admin pages rendered on the server with the Supabase secret key. Familiar, but one missed check would expose everything, and the key would have to live on the web host.
3. A ready-made admin tool plus Google Analytics. Least to build, but it can't follow Flashy's word rules, and the numbers would sit in a separate place.

## Access

- An `admins` table holds the account IDs. Nobody can change it from a browser. An admin is added with one SQL line, described in the README.
- Every admin function starts with the same check and refuses everyone else. The tables behind them are closed to browser roles.
- `/admin` shows a non-admin the normal "not found" page, and shows a signed-out visitor the sign-in link. It is kept out of search engines.
- `admin_log` stores who, when, what, and the values before and after. The latest 20 changes show on Overview.
- Without Supabase (demo mode), `/admin` says it needs a connected database.

## Counting visitors

**What is stored:** a random visitor ID, first and last visit, and per visit: start, last activity, pages viewed, country, device type (phone, tablet, computer), languages being learned, and the site the visitor came from. Not stored: IP address, name, email, account ID, or the full browser description.

**How:** the browser tells `/api/visit` about each page opened. That route reads the country from the web host's header, drops bots, and calls a database function. If the caller is a signed-in admin, that visitor ID is marked internal and left out of every figure, including its earlier visits.

**Consent:** on a first visit the browser asks the route whether consent is needed, before creating any ID. It is needed in the EEA, the UK and Switzerland, and when the country is unknown *(my call)*.

- Agree: the ID is created and counting starts.
- Decline: nothing is created or sent, and the notice doesn't return.
- Settings gets a switch to change this at any time. Turning it off removes the ID from the browser *(my call)*.

People who decline are missing from the numbers. Audience says so.

**Definitions** (days are UTC, except for active learners, whose study is saved by their own local day):

| Figure | Meaning |
| --- | --- |
| Visitor | One browser. The same person on a phone and a laptop counts as two. |
| Visit | Pages opened with no more than 30 minutes between them |
| New | First ever visit falls in the period |
| Returning | Active in the period, and has visited on at least two different days up to the end of it |
| Came back after 1 / 7 / 30 days | Of everyone first seen at least that many days before the month's end, the share who visited again that many days later or more. Only visits up to the month's end count, so a past month's figure never changes. For the current month, the end is today. |
| Active learner | A signed-in account that studied in that month. Goes back to before visitor counting started. Days from before the account existed and admins' own study are left out. |

A visitor can be both new and returning in one month, so the two don't add up to 100%.

**Known limit:** the browser reports its own visits, so a determined person could send false ones. Ad networks have the same problem, which is why they ask for Google Analytics as well.

## Pages

**Overview.** Visitors, returning share, visits, page views, sign-ups and open reports. This month so far is compared with the same number of days last month. Below: the revenue estimate and recent admin changes.

**Audience.** Choose a month.
- Visitors per day, and daily, weekly and monthly totals
- New, returning, and came back after 1, 7 and 30 days
- Country, device, language and source, each with its count
- Active learners per month for the last 12 months
- Revenue estimate: visits ÷ 1,000 × a rate you can change. It starts at $10 and is labelled as an estimate. The rate is remembered in that browser *(my call)*.
- **Partner summary:** a one-page printable version for the chosen month, with the definitions in small print. It has no personal details and leaves out the revenue estimate *(my call)*.

**Users.** Search by email or nickname. Each row shows joined, last active, languages, words learned, nickname and blocked state.
- *Block* ends the account's sessions, stops it signing in, and takes it off the leaderboard. *Unblock* reverses that. A page that is already open can keep working for up to an hour. Admins can't be blocked *(my call)*.
- *Rename nickname* follows the same rules as choosing one, and locks it so it can't be changed straight back *(my call)*.

**Words.** Choose a language, search by word, meaning or reading, and filter by category, level or hidden. Add, edit, hide and show.
- The form applies the same checks as the content files (kana that fits the word, pinyin that fits, braces that pair up), from one shared piece of code.
- It warns when the word already exists in that language *(my call)*.
- Saving refreshes the site. Details inside word lists can take a few minutes longer.

**Categories.** The topics of each language: add, edit, reorder, hide and show. Hiding a topic doesn't hide its words. Levels can have their name and description edited, but not be added or hidden, because exams depend on them *(my call)*.

**Reports.** Learners tap "Report a problem" on a flashcard's answer side or an opened word in a list. They pick a reason (wrong meaning, wrong reading or sound, bad example, something else) and can add up to 500 characters.
- Guests can report too, since most visitors have no account *(my call)*.
- The inbox groups open reports by word, most reported first. From there: edit the word, mark as fixed, or dismiss.
- Spam limits: one open report per account per word, 10 open per word, and 200 from guests per day *(my call)*.

## What changes in the existing app

- **Hidden words** disappear from decks, quizzes, search, counts and new wrong options. A learner's progress is kept but the word is no longer due, and it returns if shown again. This holds for guests too: their progress lives in the browser, so the site publishes a list of hidden word IDs that every progress screen leaves out. Ranked exams already unlocked keep their words, because an exam's words never change. New exams don't use hidden words.
- **Hidden state** lives in its own two tables, not in a column on words or topics, because a new column would stop the first migration from being safe to run again.
- **The seed script** adds words, topics and levels it hasn't seen, and leaves existing ones, with their topic links, alone. Questions, letters and exams aren't editable in the panel, so files still update them.
- **A correction made in the files no longer reaches a word that is already on the site.** Make it in the panel instead. The files also don't receive panel edits, so demo mode can fall behind.

## Settled after review

A reviewer checked this against the code. These were settled the cautious way *(my calls)*: past months' come-back figures stay fixed, active learners leave out admins and copied guest days, hidden words also stop being due for guests, and hidden state has its own tables.

## Order of work

1. Database: tables, admin check, functions, hidden words
2. Visit counting, consent notice, settings switch
3. Seed script and shared word rules
4. Panel: Overview, Audience and partner summary, Users, Words, Categories, Reports
5. The "Report a problem" button
6. README: running the migration, adding an admin

## Checking it

- All migrations, in order, run twice in a row on a throwaway Postgres without errors. The older files stay untouched. Re-running an older one brings hidden words back until the newest is run again, so the README says to always finish with the newest.
- For every admin function: a guest and an ordinary learner are refused.
- Figures match hand-counted sample data, including the 30-minute gap, month edges and internal visitors.
- A reload after a panel edit leaves the edit in place.
- The panel is used in a real browser at phone and desktop width.

## Not included

Ads, Google Analytics, a certified ad consent banner, uploading audio or images, editing questions or letters, deleting accounts, different admin roles, and automatic deletion of old visit records.
