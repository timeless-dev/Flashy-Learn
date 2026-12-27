"use client";

import { ChevronDown, Lightbulb, Search, StickyNote } from "lucide-react";
import { useMemo, useState } from "react";
import { levelColor } from "@/lib/colors";
import { useSrsStates } from "@/lib/progress/hooks";
import { statusOf, type CardStatus } from "@/lib/progress/srs";
import { searcher, spokenTerm } from "@/lib/study-text";
import type { CardDetail, Level, ListCard, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Readable } from "../readable";
import { AudioButton } from "../audio-button";
import { ExampleSentence, readingOf, TermBreakdown } from "../card-bits";
import { ReportWord } from "../report-word";
import { buttonVariants } from "../ui/button";
import { Badge, Skeleton } from "../ui/primitives";
import { useCardDetails } from "./use-card-details";

const STATUS_STYLE: Record<CardStatus, { label: string; dot: string }> = {
  new: { label: "New", dot: "bg-slate-300" },
  learning: { label: "Learning", dot: "bg-emerald-300" },
  young: { label: "Reviewing", dot: "bg-emerald-500" },
  mature: { label: "Mastered", dot: "bg-emerald-700" },
};

type Filter = "all" | "new" | "learning" | "learned";

/** Rows shown at first and added by each "Show more": a level can hold more than 1,000 words. */
const STEP = 100;

export function WordList({
  lang,
  cards,
  levels,
  topics,
  showLevel = true,
}: {
  lang: string;
  cards: ListCard[];
  levels: Level[];
  topics: Topic[];
  showLevel?: boolean;
}) {
  const { states } = useSrsStates(lang);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(STEP);
  const { details, load } = useCardDetails(lang, cards);

  function toggle(id: string) {
    setOpen(open === id ? null : id);
    if (open !== id) load(id);
  }

  const levelBySlug = useMemo(() => new Map(levels.map((l) => [l.slug, l])), [levels]);
  const topicBySlug = useMemo(() => new Map(topics.map((t) => [t.slug, t])), [topics]);

  const rows = useMemo(() => {
    const matches = searcher(query, lang);
    return cards
      .map((c) => ({ card: c, status: statusOf(states.get(c.id)) }))
      .filter(({ card, status }) => {
        if (filter === "new" && status !== "new") return false;
        if (filter === "learning" && status !== "learning") return false;
        if (filter === "learned" && status !== "young" && status !== "mature") return false;
        return matches(card);
      });
  }, [cards, states, query, filter, lang]);

  const counts = useMemo(() => {
    const c = { all: cards.length, new: 0, learning: 0, learned: 0 };
    for (const card of cards) {
      const s = statusOf(states.get(card.id));
      if (s === "new") c.new++;
      else if (s === "learning") c.learning++;
      else c.learned++;
    }
    return c;
  }, [cards, states]);

  return (
    <div className="surface overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(STEP);
            }}
            placeholder={lang === "es" || lang === "de" ? "Search words, meanings, forms…" : lang === "zh" ? "Search words, meanings, pinyin…" : "Search words, meanings, romanization…"}
            className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-brand-300 focus:bg-card focus:ring-4 focus:ring-brand-100"
          />
        </label>
        <div className="flex gap-1 overflow-x-auto scrollbar-none">
          {(["all", "new", "learning", "learned"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f);
                setShown(STEP);
              }}
              className={cn(
                "h-9 shrink-0 rounded-full px-3.5 text-xs font-bold capitalize transition",
                filter === f ? "bg-ink text-cream" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {f} <span className="opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="p-10 text-center text-sm text-slate-400">No words match.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.slice(0, shown).map(({ card, status }) => {
            const isOpen = open === card.id;
            const level = card.level_slug ? levelBySlug.get(card.level_slug) : undefined;
            const lc = levelColor(level?.sort_order);
            return (
              <li key={card.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onPointerEnter={() => load(card.id)}
                  onClick={() => toggle(card.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(card.id))}
                  className={cn("flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-slate-50", isOpen && "bg-slate-50")}
                  aria-expanded={isOpen}
                >
                  <span className={cn("size-2 shrink-0 rounded-full", STATUS_STYLE[status].dot)} title={STATUS_STYLE[status].label} />
                  <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                    <span lang={lang} className="font-kr text-lg font-bold text-ink">{card.term}</span>
                    {card.romanization && <span className="ml-2 text-xs text-slate-400 sm:ml-0">{card.romanization}</span>}
                    <p className="truncate text-sm text-slate-600 sm:ml-auto sm:max-w-[45%] sm:text-right">{card.meaning}</p>
                  </div>
                  <div className="hidden shrink-0 items-center gap-1 md:flex">
                    {card.type !== "word" && <Badge className="bg-pop-violet text-ink">{card.type}</Badge>}
                    {showLevel && level && <Badge className={lc.pop}>{level.name}</Badge>}
                    {!showLevel &&
                      card.topic_slugs.slice(0, 2).map((t) => (
                        <span key={t} title={topicBySlug.get(t)?.name} className="text-base">
                          {topicBySlug.get(t)?.icon}
                        </span>
                      ))}
                  </div>
                  <AudioButton text={spokenTerm(card, lang)} audioUrl={card.audio_url} size="sm" />
                  <ChevronDown className={cn("size-4 shrink-0 text-slate-300 transition", isOpen && "rotate-180")} />
                </div>
                {isOpen && <OpenedWord lang={lang} card={card} detail={details.get(card.id)} onRetry={() => load(card.id)} />}
              </li>
            );
          })}
        </ul>
      )}

      {rows.length > shown && (
        <div className="flex flex-col items-center gap-3 border-t border-slate-100 p-5 sm:flex-row sm:justify-between">
          <p className="text-sm text-slate-600">
            Showing {shown} of {rows.length.toLocaleString("en-US")} words
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setShown((n) => n + STEP)} className={buttonVariants({ size: "sm" })}>
              Show {Math.min(STEP, rows.length - shown)} more
            </button>
            {rows.length - shown > STEP && (
              <button type="button" onClick={() => setShown(rows.length)} className={buttonVariants({ size: "sm", variant: "outline" })}>
                Show all
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** The part under an opened row. The letters come from the word itself, the rest has to load. */
function OpenedWord({ lang, card, detail, onRetry }: { lang: string; card: ListCard; detail: CardDetail | "error" | undefined; onRetry: () => void }) {
  const ready = detail && detail !== "error" ? detail : null;
  const reading = ready && readingOf(ready, lang);
  return (
    <div className="grid gap-3 bg-slate-50 px-4 pb-4 pl-9 sm:grid-cols-2" aria-busy={!detail}>
      <div className="space-y-3">
        {!detail && <Skeleton className="h-28 rounded-2xl" />}
        {detail === "error" && (
          <p role="alert" className="rounded-2xl bg-card p-3.5 text-sm text-slate-600">
            The example and notes didn’t load.{" "}
            <button type="button" onClick={onRetry} className="font-bold text-ink underline underline-offset-2">
              Try again
            </button>
          </p>
        )}
        {detail && detail !== "error" && <ExampleSentence card={{ ...detail, term: card.term }} />}
        {(detail || lang !== "ja") && (
          <TermBreakdown term={card.term} reading={ready?.pronunciation} romanization={card.romanization} />
        )}
      </div>
      {!detail && <Skeleton className="h-28 rounded-2xl" />}
      {detail && detail !== "error" && (
        <div className="space-y-2 text-sm">
          {reading && (
            <p className="text-slate-600">
              <span className="font-semibold">{lang === "ja" ? "Reading:" : "Pronounced:"}</span> <span lang={lang} className="font-kr">{reading}</span>
              {detail.ipa && <span className="ml-2 font-serif italic text-slate-400">/{detail.ipa}/</span>}
            </p>
          )}
          {detail.part_of_speech && (
            <p className="text-slate-600">
              <span className="font-semibold">Type:</span> {detail.part_of_speech}
            </p>
          )}
          {detail.mnemonic && (
            <p className="flex gap-2 rounded-xl bg-lemon/50 p-2.5 text-ink">
              <Lightbulb className="mt-0.5 size-4 shrink-0" /> <span><Readable text={detail.mnemonic} /></span>
            </p>
          )}
          {detail.notes && (
            <p className="flex gap-2 rounded-xl bg-card p-2.5 text-slate-600">
              <StickyNote className="mt-0.5 size-4 shrink-0 text-slate-400" /> <span><Readable text={detail.notes} /></span>
            </p>
          )}
          <ReportWord cardId={card.id} term={card.term} className="-ml-3" />
        </div>
      )}
    </div>
  );
}
