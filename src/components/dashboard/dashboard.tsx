"use client";

import { ArrowRight, Clock, Flame, Lightbulb, PartyPopper, Play, Sparkles, Target } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useActivity, useSrsStates } from "@/lib/progress/hooks";
import { useProgress } from "@/lib/progress/provider";
import { byDay, computeStreak, dueCount, items, masteryBy, nextDue, today } from "@/lib/progress/stats";
import { GREETINGS, TIPS } from "@/lib/modes";
import type { Language, Level, Topic } from "@/lib/types";
import { addDays, cn, dayKey, formatInterval } from "@/lib/utils";
import { useNow } from "@/lib/use-now";
import { buttonVariants } from "../ui/button";
import { Ring, SectionHeader, Skeleton } from "../ui/primitives";
import { LevelCard, TopicCard, groupLevels } from "../deck/deck-cards";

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
    const newLeft = Math.min(unseen, Math.max(0, settings.newPerDay - t.new_cards));
    const { streak, doneToday } = computeStreak(activity, now);
    const doneItems = items(today(activity, undefined, now));
    return { due, newLeft, streak, doneToday, doneItems, next: nextDue(states, now), started: states.size };
  }, [now, states, activity, settings.newPerDay, totalCards, language.code]);

  const busy = loading || loadingAct || !now;
  const total = stats.due + stats.newLeft;
  const minutes = Math.max(1, Math.round((stats.due * 8 + stats.newLeft * 15) / 60));
  const goalMet = stats.doneItems >= settings.dailyGoal;

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-600 to-fuchsia-500 p-6 text-white shadow-lift sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-16 size-64 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-fuchsia-300/20 blur-3xl" />
      <span className="font-kr pointer-events-none absolute -right-4 bottom-0 select-none text-[9rem] font-black leading-none text-white/[0.07] sm:text-[12rem]">
        {language.native_name.slice(0, 1)}
      </span>

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-lg">
          <p className="font-kr text-sm font-semibold text-white/80">{GREETINGS[language.code] ?? "Hello"}! 👋</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
            {busy ? "Getting your session ready…" : total > 0 ? `Your ${language.name} session is ready` : "You're all caught up!"}
          </h1>

          {busy ? (
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-8 w-24 bg-white/20" />
              <Skeleton className="h-8 w-24 bg-white/20" />
            </div>
          ) : total > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <span className="size-2 rounded-full bg-emerald-300" /> {stats.due} to review
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <span className="size-2 rounded-full bg-sky-300" /> {stats.newLeft} new
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Clock className="size-3.5" /> ~{minutes} min
              </span>
            </div>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-white/85">
              <PartyPopper className="size-4" />
              {stats.next && now ? `Next review in ${formatInterval(stats.next.getTime() - now.getTime())}.` : "Nothing due."} Keep the momentum with a quiz
              or learn extra words.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {total > 0 || busy ? (
              <Link
                href={`/${language.code}/study`}
                className={buttonVariants({ size: "lg", className: "bg-white text-brand-700 shadow-none hover:bg-brand-50" })}
              >
                <Play className="size-4 fill-current" /> {stats.started ? "Start session" : "Start learning"}
              </Link>
            ) : (
              <Link
                href={`/${language.code}/study?extra=10`}
                className={buttonVariants({ size: "lg", className: "bg-white text-brand-700 shadow-none hover:bg-brand-50" })}
              >
                <Sparkles className="size-4" /> Learn 10 more
              </Link>
            )}
            <Link
              href={`/${language.code}/quiz?type=mixed`}
              className={buttonVariants({ size: "lg", variant: "ghost", className: "bg-white/10 text-white hover:bg-white/20 hover:text-white" })}
            >
              Quick quiz <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-3xl bg-white/10 p-4 backdrop-blur sm:flex-col sm:gap-2 sm:p-5">
          <Ring value={stats.doneItems} max={settings.dailyGoal} size={96} stroke={9} trackClass="stroke-white/20" barClass="stroke-white">
            {goalMet ? <Target className="size-7" /> : <span className="text-2xl font-black">{stats.doneItems}</span>}
            <span className="text-[10px] font-semibold text-white/70">/ {settings.dailyGoal}</span>
          </Ring>
          <div className="sm:text-center">
            <p className="text-sm font-bold">{goalMet ? "Daily goal done!" : "Daily goal"}</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-white/80">
              <Flame className={cn("size-3.5", stats.doneToday && "fill-orange-300 text-orange-300")} /> {stats.streak} day streak
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WeekStrip() {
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
        <h3 className="text-sm font-bold text-ink">This week</h3>
        <span className="text-xs text-slate-400">{days.reduce((a, b) => a + b.n, 0)} items</span>
      </div>
      <div className="mt-4 flex h-28 items-end justify-between gap-2">
        {days.map(({ d, n, isToday }) => (
          <div key={d.toISOString()} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="relative flex h-20 w-full items-end justify-center">
              <div
                className={cn(
                  "w-full max-w-7 rounded-lg transition-all duration-500",
                  n >= settings.dailyGoal ? "bg-brand-500" : n > 0 ? "bg-brand-300" : "bg-slate-100",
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
  const now = useNow();
  if (!now) return <Skeleton className="h-36 rounded-3xl" />;
  const tip = TIPS[Math.floor(now.getTime() / 86_400_000) % TIPS.length];
  return (
    <div className="surface relative overflow-hidden p-5">
      <div className="flex items-center gap-2 text-amber-600">
        <Lightbulb className="size-4" />
        <span className="text-[11px] font-bold uppercase tracking-wider">Learning tip</span>
      </div>
      <h3 className="mt-2 font-bold text-ink">{tip.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">{tip.body}</p>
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
        subtitle="Vocabulary grouped by official exam level — climb one step at a time."
        action={
          <Link href={`/${lang}/levels`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Details
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {groupLevels(levels).map(([tier, ls]) => (
          <div key={tier}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{tier}</p>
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
