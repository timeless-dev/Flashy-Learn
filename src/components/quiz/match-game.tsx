"use client";

import { RotateCcw, Timer, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { LessonLinks } from "@/lib/lessons/links";
import type { GameBoard } from "@/lib/games";
import { useProgress } from "@/lib/progress/provider";
import { useBests } from "@/lib/progress/use-bests";
import { usePractice } from "@/lib/progress/use-practice";
import { practiceWords, type SessionWords } from "@/lib/session-words";
import { showsRomanization, spokenTerm } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { cn, dayKey, sameAnswer, scopeQuery, shuffle } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { Magpie } from "../art/illustrations";
import { LessonThatHelps } from "../lessons/lesson-link";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { SessionIntro } from "../study/session-intro";
import { buttonVariants } from "../ui/button";
import { LearnedNote } from "./quiz-results";

const PAIRS = 6;

interface Tile {
  id: string;
  cardId: string;
  side: "term" | "meaning";
  label: string;
  romanization?: string | null;
  /** What is said when the tile is tapped. */
  spoken?: string;
}

export function MatchGame({ topics, levels, lessons }: { topics: Topic[]; levels: Level[]; lessons: LessonLinks }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const { store, settings, authReady } = useProgress();
  const { load, countRight } = usePractice(lang);

  const [cards, setCards] = useState<Card[] | null>(null);
  /** The words to look through before the round; null once it is under way. */
  const [intro, setIntro] = useState<SessionWords | null>(null);
  const [left, setLeft] = useState<Tile[]>([]);
  const [right, setRight] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [loadKey, setLoadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(false);
  /** Words that were part of a wrong pair this round: matching them afterwards isn't counted as right. */
  const missed = useRef(new Set<string>());
  const [missedCards, setMissedCards] = useState<Card[]>([]);
  const [learned, setLearned] = useState(0);

  const board = useMemo<GameBoard>(() => ({ game: "match", lang, topic, level }), [lang, topic, level]);
  const { best: bestOn, saveRound } = useBests([board]);
  const best = bestOn(board);
  const topicObj = topics.find((t) => t.slug === topic);
  const levelObj = levels.find((l) => l.slug === level);
  const scopeLabel = topicObj?.name ?? (levelObj ? `${levelObj.tier ?? ""} ${levelObj.name}`.trim() : `All ${language.name}`);
  const exitHref = topicObj ? `/${lang}/topics/${topicObj.slug}` : levelObj ? `/${lang}/levels/${levelObj.slug}` : `/${lang}/practice`;

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    (async () => {
      setCards(null);
      setError(null);
      try {
        const data = await load({ topic, level, ids: null }, PAIRS, PAIRS * 4);
        if (cancelled) return;
        // Two words with a meaning in common can't share a round: either match would be right.
        const items: Card[] = [];
        const add = (c: Card) => {
          if (items.length < PAIRS && !items.some((x) => x.id === c.id || sameAnswer(x, c))) items.push(c);
        };
        data.items.forEach(add);
        if (items.length < data.items.length) {
          // Fill the gaps from the same topic or level. The pool is topped up with other words when the scope is small.
          data.pool
            .filter((c) => (!topic || c.topic_slugs.includes(topic)) && (!level || c.level_slug === level))
            .forEach(add);
        }
        setCards(items);
        setIntro(items.length > 0 ? practiceWords(items, data.met) : null);
        setLeft(shuffle(items.map((c) => ({ id: `t-${c.id}`, cardId: c.id, side: "term" as const, label: c.term, romanization: c.romanization, spoken: spokenTerm(c, lang) }))));
        setRight(shuffle(items.map((c) => ({ id: `m-${c.id}`, cardId: c.id, side: "meaning" as const, label: c.meaning }))));
        setMatched(new Set());
        setSelected(null);
        setMistakes(0);
        setStartAt(null);
        setElapsed(0);
        saved.current = false;
        missed.current.clear();
        setMissedCards([]);
        setLearned(0);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, load, lang, topic, level, loadKey]);

  const done = !!cards && cards.length > 0 && matched.size === cards.length;

  useEffect(() => {
    if (!startAt || done) return;
    const id = window.setInterval(() => setElapsed(performance.now() - startAt), 100);
    return () => window.clearInterval(id);
  }, [startAt, done]);

  useEffect(() => {
    if (!done || saved.current || !cards) return;
    saved.current = true;
    const time = startAt ? Math.round(performance.now() - startAt) : 0;
    setElapsed(time);
    const pairs = cards.length;
    saveRound(board, { tries: pairs + mistakes, pairs, ms: time });
    store
      .bumpActivity(lang, dayKey(new Date()), { quiz_answers: pairs, quiz_correct: Math.max(0, pairs - mistakes), xp: pairs })
      .catch(() => {});
  }, [done, cards, startAt, board, saveRound, mistakes, store, lang]);

  const pick = (tile: Tile, at: number) => {
    if (matched.has(tile.cardId)) return;
    if (!startAt) setStartAt(at);
    if (tile.side === "term") speak(tile.spoken ?? tile.label, { locale: language.tts_locale, rate: settings.speechRate });
    if (!selected || selected.side === tile.side) {
      setSelected(tile);
      return;
    }
    if (selected.cardId === tile.cardId) {
      setMatched((m) => new Set(m).add(tile.cardId));
      setSelected(null);
      const card = cards?.find((c) => c.id === tile.cardId);
      if (card && !missed.current.has(card.id)) {
        countRight(card)
          .then((now) => now && setLearned((n) => n + 1))
          .catch((e) => toast.error(`Couldn't count this word: ${e.message}`));
      }
    } else {
      missed.current.add(selected.cardId).add(tile.cardId);
      setMissedCards(cards?.filter((c) => missed.current.has(c.id)) ?? []);
      setMistakes((n) => n + 1);
      setWrong([selected.id, tile.id]);
      setSelected(null);
      window.setTimeout(() => setWrong([]), 450);
    }
  };

  if (error) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <div className="mx-auto max-w-md px-4 pt-24 text-center">
          <p className="text-lg font-bold text-ink">Couldn&apos;t load the words</p>
          <p className="mt-1 text-sm text-slate-500">{error}</p>
        </div>
      </>
    );
  }
  if (!cards) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={PAIRS} />
        <SessionSkeleton />
      </>
    );
  }

  if (intro) {
    const start = () => {
      setIntro(null);
      window.scrollTo(0, 0);
    };
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={cards.length} />
        <SessionIntro {...intro} activity="match" onStart={start} />
      </>
    );
  }

  const seconds = (elapsed / 1000).toFixed(1);
  const isBest = done && best !== null ? elapsed <= best : done;

  const showRoman = language.has_romanization && showsRomanization(settings.romanization, true, false);

  const renderTile = (t: Tile) => {
    const isMatched = matched.has(t.cardId);
    const isSel = selected?.id === t.id;
    const isWrong = wrong.includes(t.id);
    return (
      <motion.button
        key={t.id}
        type="button"
        layout
        onClick={(e) => pick(t, e.timeStamp)}
        disabled={isMatched}
        animate={isMatched ? { opacity: 0.25, scale: 0.96 } : { opacity: 1, scale: 1 }}
        lang={t.side === "term" ? lang : undefined}
        className={cn(
          "flex min-h-16 w-full min-w-0 flex-col items-center justify-center rounded-3xl border-2 bg-card px-3 py-3 text-center transition-colors",
          t.side === "term" ? "font-kr text-xl font-bold text-ink" : "text-sm font-semibold text-slate-700",
          isSel && "-rotate-2 border-ink bg-lemon",
          isWrong && "animate-shake border-tomato bg-pop-rose/30",
          isMatched && "border-leaf bg-pop-emerald/30",
          !isSel && !isWrong && !isMatched && "border-transparent hover:border-ink",
        )}
      >
        {t.label}
        {showRoman && t.romanization && <span lang="en" className="font-sans text-xs font-medium text-slate-600">{t.romanization}</span>}
      </motion.button>
    );
  };

  return (
    <>
      <SessionTopBar
        exitHref={exitHref}
        title={scopeLabel}
        progress={matched.size}
        total={cards.length}
        right={
          <span className="inline-flex h-9 items-center gap-1 rounded-full bg-card px-3 text-sm font-bold tabular-nums text-ink">
            <Timer className="size-4 text-slate-400" /> {seconds}s
          </span>
        }
      />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-4">
        {!done ? (
          <>
            <div className="text-center">
              <h1 className="font-display uppercase text-ink text-4xl leading-none">Match the pairs</h1>
              <p className="mt-1 text-sm text-slate-500">
                Tap a word, then its meaning. {best ? `Best: ${(best / 1000).toFixed(1)}s` : "Go as fast as you can!"}
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="space-y-3">{left.map(renderTile)}</div>
              <div className="space-y-3">{right.map(renderTile)}</div>
            </div>
            <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Volume2 className="size-3.5" /> Words are spoken when you tap them · {mistakes} mistakes
            </p>
          </>
        ) : (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="pt-6 text-center">
            <Magpie className="mx-auto w-44 animate-pop" />
            <h1 className="mt-5 font-display uppercase text-ink text-5xl leading-[0.92] sm:text-6xl">{isBest ? "New best time!" : "All matched!"}</h1>
            <LearnedNote learned={learned} />
            <div className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-3">
              <StatTile label="Time" value={`${seconds}s`} />
              <StatTile label="Mistakes" value={mistakes} />
              <StatTile label="XP" value={<span className="text-poppy">+{cards.length}</span>} />
            </div>
            <ul className="mx-auto mt-6 max-w-sm divide-y divide-slate-100 rounded-2xl bg-card text-left ">
              {cards.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span lang={lang} className="font-kr font-bold text-ink">{c.term}</span>
                  <span className="truncate text-sm text-slate-500">{c.meaning}</span>
                </li>
              ))}
            </ul>
            <div className="mx-auto max-w-sm">
              <LessonThatHelps cards={missedCards} links={lessons} />
            </div>
            <div className="mx-auto mt-8 grid max-w-sm gap-2">
              <button type="button" onClick={() => setLoadKey((k) => k + 1)} className={buttonVariants({ size: "lg" })}>
                <RotateCcw className="size-4" /> Play again
              </button>
              <Link href={`/${lang}/quiz${scopeQuery({ ids: cards.map((c) => c.id), type: "listening" })}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
                Listening quiz on these words
              </Link>
              <Link href={exitHref} className={buttonVariants({ size: "lg", variant: "ghost" })}>
                Done
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </>
  );
}
