# Landing page: learn, remember, play

**Why:** the site now teaches with lessons, and a game section is coming. The homepage still reads like a flashcard site, so
a complete beginner can't see that they can start from zero.

**Goals:** lessons, flashcards and games each get their own section; visitors can try a lesson and a game on the page.
**Not goals:** building new games, naming games that don't exist yet, changing the look or the language pages.

## Approaches

1. Reword the current page: quickest, but it would still feel like a flashcard site.
2. Three equal parts: promises more games than there are.
3. **Learn, Remember, Play, with lessons leading (chosen by the owner):** says what exists today and has room for games to come.

## The page, top to bottom

1. **Hero:** same headline and cards. Plain line: "Free language lessons, flashcards and games".
2. **Pick a language:** as before; each language names its lessons first.
3. **Learn it:** lesson 1 of a language in four steps: words, a rule, a conversation, a question to answer.
4. **Remember it:** the fading-word demo and three steps about flashcards.
5. **Play with it:** a round of Match pairs with the same words, the way in to Memory,
   and a card saying more games are on the way.
6. **Test yourself:** one strip for the quizzes and exam practice, instead of a tile for every mode.
7. **Why it sticks:** three cards instead of six.
8. **What is Wordopus?** and the goodbye, with the new message.

## How it is built

- The demos show the real lesson 1 (`content/<lang>/lessons.json`) and its real cards, so edits show up here too.
- `src/lib/lessons/taster.ts` picks what is shown. Words that share a meaning never appear together: either match would be right.
- Both demos share the chosen language: the one picked on the page, else the visitor's last one, else the first.
- Nothing done in the demos is saved.
- A new game goes in the list of the Play section, before the "on the way" card.
