# Site structure: learning, games and languages

**Why:** the site has grown and is hard to find your way around. "Go to games" opened a page of quizzes, and the landing page
called Match pairs a game. The motto: lessons, flashcards, matching, fill the blank and other ways of meeting a word make people
familiar with a language. Games are for playing, and have a place of their own.

**Goals:** each thing has one place; games and languages can grow without another redesign.
**Not goals:** new games, new languages, a new look.

## Approaches

1. Only fix the button: quick, but games and practice stay mixed.
2. Topics and Levels behind one "Words" link: fewer links, but the owner wants them apart.
3. **One link per kind of thing, with the exam under its own name (chosen by the owner).**

## Decisions

- **Nav in each language:** Home, Lessons, Topics, *the exam* (TOPIK, JLPT, HSK, DELE, Goethe; "Levels" without one), Practice,
  Games, *the letters*, Progress, Ranks. Phones show Home, Lessons, Topics, Practice, Games and a More button that opens the rest:
  the exam, the letters, Progress, Ranks and all languages.
- **Practice** (`/ko/practice`): flashcards, the quizzes, Match pairs and exam practice. No games.
- **Games** (`/ko/games`): a card per game with the best scores, then "More games on the way".
  Memory is at `/ko/games/memory`; `/ko/memory` redirects there and keeps its topic or level.
- **Languages** (`/languages`): all languages with a search by English name, own name, exam, letters or a common other name ("Mandarin").
- **Landing page:** small language cards leading to `/languages`; the Play section shows Memory and leads to the games of the chosen language.
- **Language page** (`/learn/korean`): links to Games, and names the exam in its nav.
- **Landing page, "Then see what stuck":** a small card per way to practise. It asks for the language, then opens the activity itself.
- **Logo:** always leads to the landing page, also inside a language, where Home in the nav leads to that language's own page.
- **Home of a language:** lessons and practice, a shortcut to every activity and game, the letters, then short previews of topics, games and exam levels.

## How it is built

- `src/lib/modes.ts`: `MODES` are ways to practise, `GAMES` are games. A new game is an entry in `GAMES`, an icon, and a page in
  `src/app/[lang]/(focus)/games/<name>/`; the games page, home and topic pages pick it up.
- `src/lib/language-search.ts`: the search, without any UI.

## Plan

1. `modes.ts`, `language-search.ts` and the redirect, test first (`tests/site-structure.test.mjs`).
2. The games page; Memory moves; everything that leads to it follows.
3. The languages page; links to `/#languages` from other pages go there.
4. Nav bars and home.
5. Landing page and language pages.
6. Sitemap, `llms.txt`, README. Then tests, types, lint, build, and a look at every nav bar in the browser.
