"use client";

import { Eye, EyeOff, Layers, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BOARDS, deal, flip, hide, isBest, MAX_WORDS, memoryWords, missed, newGame, pairsFor, shortMeaning, type BoardSize, type MemoryGame as Game, type MemoryTile } from "@/lib/memory";
import type { GameBoard } from "@/lib/games";
import { useProgress } from "@/lib/progress/provider";
import { useBests } from "@/lib/progress/use-bests";
import { usePractice, type PracticeWords } from "@/lib/progress/use-practice";
import { practiceWords } from "@/lib/session-words";
import { showsRomanization, spokenTerm } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { cn, dayKey, scopeQuery } from "@/lib/utils";
import { Octopus } from "../art/octopus";
import { useLanguage } from "../language-context";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { SessionIntro } from "../study/session-intro";
import { Button, buttonVariants } from "../ui/button";

/** How long two cards that don't match stay up. Flipping another card turns them back sooner. */
const LOOK_MS = 1600;
const WIDTH: Record<BoardSize, string> = { 10: "max-w-6xl", 6: "max-w-3xl", 4: "max-w-xl" };

/** Turns the romanization on the cards on and off. */
function RomanSwitch({ name, on, onChange, className }: { name: string; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  const Icon = on ? Eye : EyeOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={name}
      title={`${name}: ${on ? "on" : "off"}`}
      onClick={() => onChange(!on)}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-2.5 text-sm font-bold text-ink transition hover:border-ink", on ? "border-ink bg-lemon" : "border-transparent bg-card", className)}
    >
      <Icon className="size-4" />
      <span className="hidden sm:inline">{name}</span>
    </button>
  );
}

/** Find each word and its English among cards that lie face down. The fewest tries is the best score. */
export function MemoryGame({ topics, levels }: { topics: Topic[]; levels: Level[] }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const { store, settings, updateSettings, authReady } = useProgress();
  const { load } = usePractice(lang);

  const [data, setData] = useState<{ words: Card[]; met: PracticeWords["met"] } | null>(null);
  const [size, setSize] = useState<BoardSize>(BOARDS[0].size);
  const [tiles, setTiles] = useState<MemoryTile[] | null>(null);
  const [game, setGame] = useState<Game>(newGame);
  /** When the first card was flipped. */
  const [startAt, setStartAt] = useState(0);
  /** The best before this round, to compare with. */
  const [before, setBefore] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const board = (pairs: number): GameBoard => ({ game: "memory", lang, pairs });
  const { best, saveRound } = useBests(data ? BOARDS.map((b) => board(pairsFor(b.size, data.words.length))) : []);

  // The words of a language in Latin letters have nothing to romanize.
  const roman = language.has_romanization && (settings.gameRomanization ?? showsRomanization(settings.romanization, true, false));
  const romanSwitch = (className?: string) =>
    language.has_romanization && (
      <RomanSwitch name={lang === "zh" ? "Pinyin" : "Romanization"} on={roman} onChange={(on) => updateSettings({ gameRomanization: on })} className={className} />
    );

  const topicObj = topics.find((t) => t.slug === topic);
  const levelObj = levels.find((l) => l.slug === level);
  const scopeLabel = topicObj?.name ?? (levelObj ? `${levelObj.tier ?? ""} ${levelObj.name}`.trim() : `All ${language.name}`);
  const exitHref = topicObj ? `/${lang}/topics/${topicObj.slug}` : levelObj ? `/${lang}/levels/${levelObj.slug}` : `/${lang}/games`;

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    (async () => {
      setData(null);
      setTiles(null);
      setError(null);
      try {
        const { items, pool, met } = await load({ topic, level, ids: null }, MAX_WORDS, MAX_WORDS * 4);
        if (!cancelled) setData({ words: memoryWords([...items, ...pool], MAX_WORDS), met });
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, load, topic, level, round]);

  useEffect(() => {
    if (!tiles || !missed(game, tiles)) return;
    const t = window.setTimeout(() => setGame((g) => (g === game ? hide(g) : g)), LOOK_MS);
    return () => window.clearTimeout(t);
  }, [game, tiles]);

  const byId = useMemo(() => new Map(data?.words.map((c) => [c.id, c])), [data]);

  if (error || (data && pairsFor(4, data.words.length) === 0)) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <div className="mx-auto max-w-md px-4 pt-24 text-center">
          <p className="text-lg font-bold text-ink">Couldn&apos;t load the game</p>
          <p className="mt-1 text-sm text-slate-600">{error ?? "There aren't enough words here yet."}</p>
          <Button size="lg" className="mt-6" onClick={() => setRound((r) => r + 1)}>
            <RotateCcw className="size-4" /> Try again
          </Button>
        </div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <SessionSkeleton />
      </>
    );
  }

  const pairs = pairsFor(size, data.words.length);
  const words = data.words.slice(0, pairs);

  if (!tiles) {
    const start = () => {
      setGame(newGame);
      setTiles(deal(words.map((c) => c.id)));
      window.scrollTo(0, 0);
    };
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={pairs} />
        <SessionIntro {...practiceWords(words, data.met)} activity="game" onStart={start}>
          <div className="mt-6 w-full">
            <p className="text-sm leading-relaxed text-slate-700">Flip two cards. If one is the word and the other its English, you keep the pair. Use as few tries as you can.</p>
            <div role="group" aria-label="Board" className="mt-4 grid grid-cols-3 gap-2">
              {BOARDS.map((b) => {
                const score = best(board(pairsFor(b.size, data.words.length)));
                return (
                  <button
                    key={b.size}
                    type="button"
                    aria-pressed={b.size === size}
                    onClick={() => setSize(b.size)}
                    className={cn("rounded-3xl border-2 px-2 py-3 text-ink transition", b.size === size ? "border-ink bg-lemon" : "border-transparent bg-card hover:border-ink")}
                  >
                    <span className="font-display block text-2xl uppercase leading-none">{b.name}</span>
                    <span className="mt-1 block text-sm font-bold">
                      {b.size} × {pairsFor(b.size, data.words.length) * 2 / b.size}
                    </span>
                    <span className="mt-1 block text-xs font-medium">{score ? `Best: ${score} tries` : "No best yet"}</span>
                  </button>
                );
              })}
            </div>
            {language.has_romanization && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm leading-snug text-slate-700">Can’t read the words yet? Show them in Latin letters too.</p>
                {romanSwitch("shrink-0 [&>span]:inline")}
              </div>
            )}
          </div>
        </SessionIntro>
      </>
    );
  }

  const done = game.found.size === pairs;

  const pick = (at: number, time: number) => {
    const next = flip(game, tiles, at);
    if (next === game) return;
    if (game === newGame) setStartAt(time);
    setGame(next);
    const tile = tiles[at];
    const card = byId.get(tile.cardId)!;
    if (tile.side === "word") speak(spokenTerm(card, lang), { locale: language.tts_locale, rate: settings.speechRate, audioUrl: card.audio_url });
    if (next.found.size === game.found.size) return;
    // Pairs count for the day's goal. They don't change when a word is reviewed: finding one can be luck.
    store.bumpActivity(lang, dayKey(new Date()), { quiz_answers: 1, quiz_correct: 1, xp: 1 }).catch(() => {});
    if (next.found.size === pairs) {
      setBefore(best(board(pairs)));
      saveRound(board(pairs), { tries: next.tries, pairs, ms: time - startAt });
    }
  };

  if (done) {
    const record = isBest(game.tries, before);
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={pairs} total={pairs} />
        <div className="mx-auto w-full max-w-sm flex-1 animate-fade-up px-4 pb-16 pt-6 text-center">
          <Octopus className="mx-auto w-44 animate-pop" />
          <h1 className="mt-5 font-display text-5xl uppercase leading-[0.92] text-ink sm:text-6xl">{record ? "New best score!" : "All pairs found!"}</h1>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <StatTile label="Tries" value={game.tries} />
            <StatTile label="Best" value={record ? game.tries : before} />
            <StatTile label="XP" value={<span className="text-poppy">+{pairs}</span>} />
          </div>
          {record && before !== null && <p className="mt-4 text-sm font-bold text-ink">Your best was {before}.</p>}
          <div className="mt-8 grid gap-2">
            <button type="button" onClick={() => setRound((r) => r + 1)} className={buttonVariants({ size: "lg" })}>
              <RotateCcw className="size-4" /> Play again
            </button>
            <Link href={`/${lang}/study${scopeQuery({ ids: words.map((c) => c.id) })}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
              <Layers className="size-4" /> Study these words
            </Link>
            <Link href={exitHref} className={buttonVariants({ size: "lg", variant: "ghost" })}>
              Done
            </Link>
          </div>
        </div>
      </>
    );
  }

  const rows = tiles.length / size;
  const isMiss = missed(game, tiles);
  const isPair = game.open.length === 2 && !isMiss;

  return (
    <>
      <SessionTopBar
        exitHref={exitHref}
        title={scopeLabel}
        progress={game.found.size}
        total={pairs}
        right={
          <>
            {romanSwitch()}
            <span className="inline-flex h-9 items-center rounded-full bg-card px-3 text-sm font-bold tabular-nums text-ink">
              {game.tries} {game.tries === 1 ? "try" : "tries"}
            </span>
          </>
        }
      />
      <h1 className="sr-only">Memory</h1>
      {/* the flipped cards in full: on a phone the cards of the big board are too small to read */}
      <div role="status" className="sticky top-16 z-20 bg-canvas/90 px-3 pb-2 backdrop-blur-xl">
        <div className={cn("mx-auto grid max-w-xl grid-cols-2 gap-2", isMiss && "animate-shake")}>
          {[0, 1].map((n) => {
            const tile = tiles[game.open[n]];
            const card = tile && byId.get(tile.cardId);
            return (
              <div
                key={n}
                className={cn(
                  "flex h-[4.5rem] min-w-0 flex-col items-center justify-center overflow-hidden rounded-3xl border-2 px-2 text-center leading-tight text-ink",
                  !card ? "border-dashed border-ink/20" : isPair ? "border-leaf bg-pop-emerald/30" : isMiss ? "border-tomato bg-pop-rose/30" : "border-transparent bg-card",
                )}
              >
                {!card ? (
                  <span className="text-sm font-semibold text-slate-600">{n === 0 ? "Flip a card" : "Then another"}</span>
                ) : tile.side === "word" ? (
                  <>
                    <span lang={lang} className={cn("font-kr line-clamp-2 max-w-full font-bold", [...card.term].length > 12 ? "text-base" : "text-xl")}>
                      {card.term}
                    </span>
                    {roman && card.romanization && <span className="max-w-full truncate text-xs text-slate-600">{card.romanization}</span>}
                  </>
                ) : (
                  <span className="line-clamp-3 text-sm font-bold">{card.meaning}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className={cn("mx-auto w-full flex-1 px-3 pb-4 pt-1", WIDTH[size])}>
        <div className="grid gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {tiles.map((tile, i) => {
            const card = byId.get(tile.cardId)!;
            const up = game.open.includes(i);
            const found = game.found.has(tile.cardId);
            const text = tile.side === "word" ? card.term : shortMeaning(card);
            const reading = roman && tile.side === "word" ? card.romanization : null;
            return (
              <button
                key={i}
                type="button"
                onClick={(e) => pick(i, e.timeStamp)}
                aria-disabled={found || undefined}
                aria-label={`Card ${i + 1}: ${up || found ? text : "face down"}${found ? ", found" : ""}`}
                // The board fits the screen if it can, below the bar and the two open cards.
                style={{ height: `clamp(2.25rem, calc((100dvh - 14rem) / ${rows}), 7rem)` }}
                className={cn(
                  "@container min-w-0 touch-manipulation select-none overflow-hidden rounded-lg text-ink transition duration-200 sm:rounded-2xl",
                  up
                    ? cn("animate-pop", isPair ? "bg-leaf" : tile.side === "word" ? "bg-pop-sky" : "bg-lemon")
                    : found
                      ? "cursor-default bg-leaf/20"
                      : "bg-tomato hover:bg-poppy active:scale-95",
                )}
              >
                {up && (
                  <span
                    lang={tile.side === "word" ? lang : undefined}
                    className={cn("hidden px-1 leading-[1.1]", reading ? "@min-[4.25rem]:line-clamp-2" : "@min-[4.25rem]:line-clamp-3", tile.side === "word" ? "font-kr font-bold" : "font-bold", text.length > 12 ? "text-xs" : "text-sm @min-[6rem]:text-base")}
                  >
                    {text}
                  </span>
                )}
                {up && reading && <span className="mt-0.5 hidden truncate px-1 text-xs font-semibold leading-tight @min-[4.25rem]:block">{reading}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
