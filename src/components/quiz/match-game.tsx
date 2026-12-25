"use client";

import { RotateCcw, Timer, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { spokenTerm } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { cn, dayKey, sameAnswer, scopeQuery, shuffle } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { Magpie } from "../art/illustrations";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";

const PAIRS = 6;

interface Tile {
  id: string;
  cardId: string;
  side: "term" | "meaning";
  label: string;
  /** What is said when the tile is tapped. */
  spoken?: string;
}

export function MatchGame({ topics, levels }: { topics: Topic[]; levels: Level[] }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const { store, settings, notifyChange } = useProgress();

  const [cards, setCards] = useState<Card[] | null>(null);
  const [left, setLeft] = useState<Tile[]>([]);
  const [right, setRight] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [loadKey, setLoadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(false);

  const bestKey = `flashy:v1:match-best:${lang}:${topic ?? ""}:${level ?? ""}`;
  const topicObj = topics.find((t) => t.slug === topic);
  const levelObj = levels.find((l) => l.slug === level);
  const scopeLabel = topicObj?.name ?? (levelObj ? `${levelObj.tier ?? ""} ${levelObj.name}`.trim() : `All ${language.name}`);
  const exitHref = topicObj ? `/${lang}/topics/${topicObj.slug}` : levelObj ? `/${lang}/levels/${levelObj.slug}` : `/${lang}/practice`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCards(null);
      setError(null);
      try {
        const params = new URLSearchParams({ count: String(PAIRS), pool: String(PAIRS * 4) });
        if (topic) params.set("topic", topic);
        if (level) params.set("level", level);
        const res = await fetch(`/api/${lang}/practice?${params}`);
        const data = (await res.json()) as { items?: Card[]; pool?: Card[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
        if (cancelled) return;
        // Two words with a meaning in common can't share a round: either match would be right.
        const items: Card[] = [];
        const add = (c: Card) => {
          if (items.length < PAIRS && !items.some((x) => x.id === c.id || sameAnswer(x, c))) items.push(c);
        };
        (data.items ?? []).forEach(add);
        if (items.length < (data.items ?? []).length) {
          // Fill the gaps from the same topic or level. The pool is topped up with other words when the scope is small.
          (data.pool ?? [])
            .filter((c) => (!topic || c.topic_slugs.includes(topic)) && (!level || c.level_slug === level))
            .forEach(add);
        }
        setCards(items);
        setLeft(shuffle(items.map((c) => ({ id: `t-${c.id}`, cardId: c.id, side: "term" as const, label: c.term, spoken: spokenTerm(c, lang) }))));
        setRight(shuffle(items.map((c) => ({ id: `m-${c.id}`, cardId: c.id, side: "meaning" as const, label: c.meaning }))));
        setMatched(new Set());
        setSelected(null);
        setMistakes(0);
        setStartAt(null);
        setElapsed(0);
        saved.current = false;
        const b = Number(localStorage.getItem(bestKey));
        setBest(Number.isFinite(b) && b > 0 ? b : null);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lang, topic, level, loadKey, bestKey]);

  useEffect(() => () => notifyChange(), [notifyChange]);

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
    if (time > 0 && (best === null || time < best)) {
      localStorage.setItem(bestKey, String(time));
    }
    const pairs = cards.length;
    store
      .bumpActivity(lang, dayKey(new Date()), { quiz_answers: pairs, quiz_correct: Math.max(0, pairs - mistakes), xp: pairs })
      .catch(() => {});
  }, [done, cards, startAt, best, bestKey, mistakes, store, lang]);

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
    } else {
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
          <p className="text-lg font-bold text-ink">Couldn&apos;t load the game</p>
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

  const seconds = (elapsed / 1000).toFixed(1);
  const isBest = done && best !== null ? elapsed <= best : done;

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
          "flex min-h-16 w-full min-w-0 items-center justify-center rounded-3xl border-2 bg-card px-3 py-3 text-center transition-colors",
          t.side === "term" ? "font-kr text-xl font-bold text-ink" : "text-sm font-semibold text-slate-700",
          isSel && "-rotate-2 border-ink bg-lemon",
          isWrong && "animate-shake border-tomato bg-pop-rose/30",
          isMatched && "border-leaf bg-pop-emerald/30",
          !isSel && !isWrong && !isMatched && "border-transparent hover:border-ink",
        )}
      >
        {t.label}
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
