"use client";

import { ArrowRight, Clock, Dices, Flame, Layers, Lightbulb, NotebookText, Target } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useActivity, useSrsStates } from "@/lib/progress/hooks";
import { newWordsLeft } from "@/lib/progress/practice";
import { useProgress } from "@/lib/progress/provider";
import { byDay, computeStreak, dueCount, items, masteryBy, nextDue, today } from "@/lib/progress/stats";
import { GREETINGS, TIPS } from "@/lib/modes";
import { levelColor } from "@/lib/colors";
import { levelBadge } from "@/lib/study-text";
import type { Language, Level, Topic } from "@/lib/types";
import { addDays, cn, dayKey, formatInterval, pluralize } from "@/lib/utils";
import { useNow } from "@/lib/use-now";
import { MoonRabbit, Tiger } from "../art/illustrations";
import { useLanguage } from "../language-context";
import { buttonVariants } from "../ui/button";
import { Ring, SectionHeader, Skeleton } from "../ui/primitives";
import { LevelCard, TopicCard, groupLevels } from "../deck/deck-cards";

/** Someone who hasn't met a word yet: what to do first, in order. Any step can be skipped. */
function FirstSteps({ language, words }: { language: Language; words: number }) {
  const base = `/${language.code}`;
  const steps = [
    ...(language.script_name
      ? [{ href: `${base}/alphabet`, title: language.script_name === "Alphabet" ? "See the letters" : `Have a look at ${language.script_name}`, text: "Tap one to hear it. No need to memorise." }]
      : []),
    { href: `${base}/lessons`, title: "Take the first lesson", text: "Your first words, one rule and a real conversation." },
    { href: `${base}/study`, title: `Learn ${pluralize(words, "word")}`, text: "See them first, then try the cards." },
  ];
  return (
    <ol className="mt-6 grid gap-2">
      {steps.map((s, i) => (
        <li key={s.href}>
          <Link href={s.href} className="flex items-center gap-4 rounded-3xl bg-cream p-3 pr-5 text-ink transition hover:bg-card">
            <span className="font-display grid size-12 shrink-0 place-items-center rounded-full bg-lemon text-2xl leading-none">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold leading-snug">{s.title}</span>
              <span className="block text-sm font-medium leading-snug text-slate-600">{s.text}</span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function TodayCard({ language, totalCards }: { language: Language; totalCards: number }) {
  const { settings } = useProgress();
  const { states, loading } = useSrsStates(language.code);
  const { activity, loading: loadingAct } = useActivity(400);
  const now = useNow(60_000);

  const stats = useMemo(() => {
    if (!now) return { due: 0, newLeft: 0, streak: 0, doneToday: false, doneItems: 0, next: null as Date | null, started: 0 };
    const t = today(activity, language.code, now);
    const due = dueCount(states, now);
    const unseen = Math.max(0, totalCards - states.size);
    const newLeft = Math.min(unseen, newWordsLeft(settings.newPerDay, t.new_cards, states.size));
    const { streak, doneToday } = computeStreak(activity, now);
    const doneItems = items(today(activity, undefined, now));
    return { due, newLeft, streak, doneToday, doneItems, next: nextDue(states, now), started: states.size };
  }, [now, states, activity, settings.newPerDay, totalCards, language.code]);

  const busy = loading || loadingAct || !now;
  const total = stats.due + stats.newLeft;
  const minutes = Math.max(1, Math.round((stats.due * 8 + stats.newLeft * 15) / 60));
  const goalMet = stats.doneItems >= settings.dailyGoal;
  const firstVisit = !busy && stats.started === 0 && stats.newLeft > 0;

  return (
    <section className="poster bg-tomato p-6 pt-10 text-cream sm:p-10">
      <div className="relative flex h-full flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl flex-1">
          <p className="font-display text-2xl leading-none text-ink">{GREETINGS[language.code] ?? "Hello"}!</p>
          <h1 className="font-display text-balance mt-2 text-5xl uppercase leading-[0.88] sm:text-7xl">
            {busy ? "Getting your cards ready" : firstVisit ? `Start your ${language.name} here` : total > 0 ? `Your ${language.name} is ready` : "All caught up!"}
          </h1>

          {busy ? (
            <div className="mt-6 flex gap-2">
              <Skeleton className="h-9 w-24 rounded-full bg-cream/40" />
              <Skeleton className="h-9 w-24 rounded-full bg-cream/40" />
            </div>
          ) : firstVisit ? (
            <FirstSteps language={language} words={stats.newLeft} />
          ) : total > 0 ? (
            <div className="mt-6 flex flex-wrap gap-2 text-sm font-bold text-ink">
              <span className="rounded-full bg-lemon px-3.5 py-2">{stats.due} to review</span>
              <span className="rounded-full bg-candy px-3.5 py-2">{stats.newLeft} new</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2">
                <Clock className="size-4" /> about {minutes} min
              </span>
            </div>
          ) : (
            <p className="mt-5 max-w-md font-semibold text-ink">
              {stats.next && now ? `Next review in ${formatInterval(stats.next.getTime() - now.getTime())}.` : "Nothing is due."} Play a game,
              take a lesson or learn some extra words.
            </p>
          )}

          {!firstVisit && (
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link href={`/${language.code}/study${total > 0 || busy ? "" : "?extra=10"}`} className={buttonVariants({ size: "xl", variant: "cream", className: "px-5 sm:px-4" })}>
                <Layers className="size-5" /> {total > 0 || busy ? "Flashcards" : "10 more flashcards"}
              </Link>
              <Link href={`/${language.code}/lessons`} className={buttonVariants({ size: "xl", variant: "secondary", className: "px-5 sm:px-4" })}>
                <NotebookText className="size-5" /> Learn a lesson
              </Link>
              <Link href={`/${language.code}/games`} className={buttonVariants({ size: "xl", variant: "dark", className: "px-5 sm:px-4" })}>
                <Dices className="size-5" /> Go to games
              </Link>
            </div>
          )}
        </div>

        <div className="relative mt-20 shrink-0 rotate-2 rounded-[1.75rem] bg-lemon p-5 text-ink sm:mt-24">
          {!busy && total === 0 ? (
            <MoonRabbit className="absolute -top-24 left-1/2 w-28 -translate-x-1/2 sm:w-32" />
          ) : (
            <Tiger className="absolute -top-20 left-1/2 w-28 -translate-x-1/2 sm:-top-24 sm:w-32" />
          )}
          <div className="relative flex items-center gap-4 rounded-2xl bg-lemon sm:flex-col sm:gap-2">
            <Ring value={stats.doneItems} max={settings.dailyGoal} size={96} stroke={11} trackClass="stroke-ink/15" barClass="stroke-ink">
              {goalMet ? <Target className="size-8" /> : <span className="font-display text-4xl leading-none">{stats.doneItems}</span>}
              <span className="text-[11px] font-bold">of {settings.dailyGoal}</span>
            </Ring>
            <div className="sm:text-center">
              <p className="font-display text-xl uppercase leading-none">{goalMet ? "Goal done!" : "Daily goal"}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold">
                <Flame className={cn("size-4", stats.doneToday && "fill-tomato")} /> {stats.streak} day streak
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WeekStrip() {
  const { code } = useLanguage();
  const { activity } = useActivity(400);
  const { settings } = useProgress();
  const now = useNow();
  const days = useMemo(() => {
    if (!now) return [];
    const map = byDay(activity);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(now, i - 6);
      return { d, n: items(map.get(dayKey(d))), isToday: i === 6 };
    });
  }, [activity, now]);
  const max = Math.max(settings.dailyGoal, ...days.map((x) => x.n));
  return (
    <div className="surface p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display uppercase text-ink text-2xl leading-none">
          This week <span className="ml-1 font-sans text-xs font-medium normal-case text-slate-500">{days.reduce((a, b) => a + b.n, 0)} items</span>
        </h3>
        <Link href={`/${code}/progress`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          Progress
        </Link>
      </div>
      <div className="mt-4 flex h-28 items-end justify-between gap-2">
        {days.map(({ d, n, isToday }) => (
          <div key={d.toISOString()} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="relative flex h-20 w-full items-end justify-center">
              <div
                className={cn(
                  "w-full max-w-7 rounded-lg transition-all duration-500",
                  n >= settings.dailyGoal ? "bg-tomato" : n > 0 ? "bg-tangerine" : "bg-slate-100",
                )}
                style={{ height: `${Math.max(8, (n / max) * 100)}%` }}
                title={`${n} items`}
              />
            </div>
            <span className={cn("text-[11px] font-semibold", isToday ? "text-brand-600" : "text-slate-400")}>
              {d.toLocaleDateString(undefined, { weekday: "narrow" })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TipCard() {
  const language = useLanguage();
  const now = useNow();
  if (!now) return <Skeleton className="h-36 rounded-3xl" />;
  const tips = TIPS.filter((t) => !t.script || language.has_romanization);
  const tip = tips[Math.floor(now.getTime() / 86_400_000) % tips.length];
  return (
    <div className="rounded-[1.75rem] bg-candy p-5">
      <div className="flex items-center gap-2">
        <Lightbulb className="size-4" strokeWidth={2.5} />
        <span className="text-xs font-bold">Learning tip</span>
      </div>
      <h3 className="font-display mt-2 text-2xl uppercase leading-none text-ink">{tip.title}</h3>
      <p className="mt-2 text-sm font-medium leading-relaxed text-ink">{tip.body}</p>
    </div>
  );
}

export function LevelsSection({ lang, levels, examName }: { lang: string; levels: Level[]; examName?: string | null }) {
  const { states } = useSrsStates(lang);
  const mastery = useMemo(() => masteryBy(states, "level"), [states]);
  if (!levels.length) return null;
  return (
    <section>
      <SectionHeader
        title={examName ? `${examName} levels` : "Levels"}
        subtitle="Words filed under the exam level that expects them."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {groupLevels(levels).map(([tier, ls]) => (
          <div key={tier}>
            <p className="font-display mb-3 text-2xl uppercase leading-none">{tier}</p>
            <div className="grid gap-3">
              {ls.map((l) => (
                <LevelCard key={l.slug} lang={lang} level={l} mastery={mastery.get(l.slug)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The levels in short, one tap away each. Their own page tells the rest. */
export function LevelsPreview({ lang, levels, examName }: { lang: string; levels: Level[]; examName?: string | null }) {
  if (!levels.length) return null;
  return (
    <section>
      <SectionHeader
        title={examName ? `Get ready for ${examName}` : "Learn by level"}
        subtitle="Pick a level for its words and practice."
        action={
          <Link href={`/${lang}/levels`} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
            All about {examName ?? "levels"}
          </Link>
        }
      />
      <ul className="flex flex-wrap gap-2.5">
        {levels.map((l) => (
          <li key={l.slug}>
            <Link
              href={`/${lang}/levels/${l.slug}`}
              aria-label={[l.tier, l.name].filter(Boolean).join(", ")}
              className={cn("font-display grid h-16 min-w-16 place-items-center rounded-3xl px-4 text-4xl leading-none text-ink transition hover:-rotate-3 hover:scale-105", levelColor(l.sort_order).pop)}
            >
              {levelBadge(l)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopicsSection({ lang, topics, limit }: { lang: string; topics: Topic[]; limit?: number }) {
  const { states } = useSrsStates(lang);
  const mastery = useMemo(() => masteryBy(states, "topic"), [states]);
  const shown = limit ? topics.slice(0, limit) : topics;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {shown.map((t) => (
        <TopicCard key={t.slug} lang={lang} topic={t} mastery={mastery.get(t.slug)} />
      ))}
    </div>
  );
}
