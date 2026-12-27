# Memory

**Why:** the first new game for the Play section, asked for by the owner: English on one card, the word on another, on a
10 × 10 board. Flip two; if they belong together they are a pair. Tries are counted and the best score is kept.

- **Boards:** Big 10 × 10 (the default), Medium 6 × 6, Small 4 × 4. One best score per language and number of pairs.
- **Score:** every second card flipped is one try; fewer is better. Kept in the browser, like the best time in Match pairs.
- **Phones:** ten columns leave about 33 px per card, too small for words. The two open cards are shown in full above the board,
  and the small cards only show their colour.
- **Words:** the learner's own words first, or those of a topic or level. No grammar patterns, and never two words that share a
  meaning. They can be looked through before the game.
- **Progress:** each pair counts for the day's goal, 1 XP. Pairs don't change when a word is reviewed, since finding one can be luck.

Rules: `src/lib/memory.ts`. Board: `src/components/quiz/memory-game.tsx`. Page: `/<lang>/memory`.
