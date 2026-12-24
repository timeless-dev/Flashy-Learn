# Ranked exams and leaderboards

**Why:** give people a reason to keep learning and come back, with points that prove they know the words.

## Rules (agreed)

Exams first had 25 words. Changed to 10 on 2026-12-24; 25-word exams that already had points keep their size.

- Every 10 learned words unlock one ranked exam. "Learned" is what the app already means by it: the word passed its first reviews.
- The first 10 learned words are Exam 1, the next 10 are Exam 2, and so on. An exam's words never change, and a word belongs to one exam only.
- An exam has one question per word: meaning, recall or listening. Right and wrong answers are shown only at the end.
- A retry asks **all 10 words again**, with new wrong answers and a new order. The best run is the score, so 10 points needs a perfect run. Repeating never adds a word twice.
- Points are the best scores of all exams added up, per language. Each language has its own leaderboard.
- The board shows the top 50 and your own place. Equal points: fewer tries to reach the score ranks higher. Retaking an exam can never lower your place.
- Taking a ranked exam needs an account and a nickname. The board is public and shows nicknames and points only, never emails.

## Rules added while building

- Wrong options never overlap in meaning with the right one (네 / 응 / 예), and listening options never sound the same as it (낫다 / 낮다).
- No voice for the language on this device, or no sound wanted: the exam has no listening questions.
- Leaving an exam halfway keeps it open. Coming back shows the same questions, so quitting doesn't dodge a bad run.

## Approaches

1. **Marking inside the database (chosen).** Postgres functions pick the questions, keep the answers and count the points. The browser can only call them. No secret key is needed on Vercel.
2. Marking in Next.js API routes. Same safety, but the site would need the Supabase secret key.
3. Marking in the browser like normal quizzes. Simplest, but anyone could send themselves points.

## Not included

Seasons, friends, prizes, a time limit, or a filter for rude nicknames. A nickname can be changed or removed in the `ranked_players` table. Someone can still look words up during an exam; what they can't do is send a made-up score.
