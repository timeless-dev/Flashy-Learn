"use client";

import { BookCheck, Brain, CalendarDays, Flame, Layers, Target, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Persimmon } from "@/components/art/illustrations";
import { useActivity, useLogs, useSrsStates } from "@/lib/progress/hooks";
import { useProgress } from "@/lib/progress/provider";
import { byDay, computeStreak, dueCount, emptyMastery, forecast, items, masteryBy, overallMastery, retention } from "@/lib/progress/stats";
import type { Level, Topic } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { addDays, cn, dayKey, pluralize } from "@/lib/utils";
import { StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { MASTERY_COLORS, MasteryBar, SectionHeader, Skeleton } from "../ui/primitives";

const WEEKS = 26;
// Sequential, one hue light → dark (activity is a magnitude).
const HEAT = ["bg-slate-100", "bg-brand-200", "bg-brand-300", "bg-brand-500", "bg-brand-700"];

function heatLevel(n: number, goal: number) {
  if (n <= 0) return 0;
  if (n < goal * 0.34) return 1;
  if (n < goal * 0.67) return 2;
  if (n < goal) return 3;
  return 4;
}

function Heatmap({ now, goal }: { now: Date; goal: number }) {
  const { activity } = useActivity(WEEKS * 7 + 7);
  const [hover, setHover] = useState<{ day: string; n: number } | null>(null);
  const { weeks, total, activeDays } = useMemo(() => {
    const map = byDay(activity);
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    const start = addDays(end, -(WEEKS * 7 - 1) - end.getDay()); // align columns to Sunday
    const cols: { date: Date; n: number; future: boolean }[][] = [];
    let total = 0;
    let activeDays = 0;
    for (let d = new Date(start), i = 0; d <= addDays(end, 6 - end.getDay()); d = addDays(d, 1), i++) {
      const n = items(map.get(dayKey(d)));
      const future = d > end;
      if (!future) {
        total += n;
        if (n > 0) activeDays++;
      }
      if (i % 7 === 0) cols.push([]);
      cols[cols.length - 1].push({ date: new Date(d), n, future });
    }
    return { weeks: cols, total, activeDays };
  }, [activity, now]);

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display uppercase text-ink text-2xl leading-none">Study activity</h3>
        <p className="text-xs text-slate-500" aria-live="polite">
          {hover
            ? `${new Date(hover.day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}: ${hover.n} items`
            : `${pluralize(total, "item")} over ${pluralize(activeDays, "day")}`}
        </p>
      </div>
      <div className="mt-4 flex gap-[3px] overflow-x-auto pb-1 scrollbar-none">
        {weeks.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map(({ date, n, future }) => (
              <div
                key={date.toISOString()}
                onMouseEnter={() => setHover({ day: date.toISOString(), n })}
                onMouseLeave={() => setHover(null)}
                className={cn(
                  "size-3 rounded-[3px] transition hover:ring-2 hover:ring-brand-300 sm:size-3.5",
                  future ? "bg-transparent" : HEAT[heatLevel(n, goal)],
                )}
                title={`${date.toLocaleDateString()}: ${n} items`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
        Less
        {HEAT.map((c) => (
          <span key={c} className={cn("size-3 rounded-[3px]", c)} />
        ))}
        More
      </div>
    </div>
  );
}

function Forecast({ counts, now }: { counts: number[]; now: Date }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...counts);
  const label = (i: number) => (i === 0 ? "Today" : i === 1 ? "Tomorrow" : addDays(now, i).toLocaleDateString(undefined, { weekday: "short" }));
  return (
    <div className="surface p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display uppercase text-ink text-2xl leading-none">Reviews coming up</h3>
        <p className="text-xs text-slate-500">
          {hover !== null ? `${label(hover)}: ${counts[hover]} reviews` : `${counts.reduce((a, b) => a + b, 0)} in the next 7 days`}
        </p>
      </div>
      <div className="mt-4 flex h-36 items-end gap-2 border-b border-slate-100">
        {counts.map((n, i) => (
          <div
            key={i}
            className="flex h-full flex-1 cursor-default flex-col items-center justify-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            {(i === 0 || n === max) && n > 0 && <span className="mb-1 text-[11px] font-semibold tabular-nums text-slate-500">{n}</span>}
            <div
              className={cn("w-full max-w-6 rounded-t-[4px] transition-all duration-500", hover === i ? "bg-brand-600" : "bg-brand-400")}
              style={{ height: `${n ? Math.max(4, (n / max) * 85) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {counts.map((_, i) => (
          <span key={i} className="flex-1 text-center text-[11px] font-medium text-slate-400">
            {label(i).slice(0, 3)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Reviews due per day</caption>
        <tbody>
          {counts.map((n, i) => (
            <tr key={i}>
              <th>{label(i)}</th>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MasteryLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("size-2.5 rounded-full", MASTERY_COLORS.mature)} /> Mastered (stable 21+ days)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("size-2.5 rounded-full", MASTERY_COLORS.young)} /> Reviewing
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("size-2.5 rounded-full", MASTERY_COLORS.learning)} /> Learning
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-slate-100 ring-1 ring-slate-200" /> Not started
      </span>
    </div>
  );
}

export function ProgressView({
  lang,
  levels,
  topics,
  totalCards,
}: {
  lang: string;
  levels: Level[];
  topics: Topic[];
  totalCards: number;
}) {
  const { settings, user } = useProgress();
  const { states, loading } = useSrsStates(lang);
  const { activity } = useActivity(400);
  const { logs } = useLogs(lang, 30);
  const now = useNow(60_000);

  const data = useMemo(() => {
    if (!now) return null;
    const overall = overallMastery(states);
    const ret = retention(logs);
    const { streak } = computeStreak(activity, now);
    const xp = activity.filter((a) => a.language_code === lang).reduce((n, a) => n + a.xp, 0);
    return {
      overall,
      ret,
      streak,
      xp,
      due: dueCount(states, now),
      fc: forecast(states, 7, now),
      byLevel: masteryBy(states, "level"),
      byTopic: masteryBy(states, "topic"),
    };
  }, [now, states, logs, activity, lang]);

  if (loading || !data || !now) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  const learned = data.overall.young + data.overall.mature;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Words learned" value={learned} sub={`of ${totalCards} · ${data.overall.seen} started`} icon={<BookCheck className="size-3.5" />} />
        <StatTile label="Mastered" value={data.overall.mature} sub="stable for 3+ weeks" icon={<Trophy className="size-3.5" />} />
        <StatTile
          label="Retention (30 days)"
          value={data.ret ? `${Math.round(data.ret.rate * 100)}%` : "—"}
          sub={data.ret ? `${data.ret.total} reviews · target 90%` : "needs a few reviews"}
          icon={<Brain className="size-3.5" />}
        />
        <StatTile label="Streak" value={pluralize(data.streak, "day")} sub={`${data.xp.toLocaleString()} XP total`} icon={<Flame className="size-3.5" />} />
      </div>

      {data.overall.seen === 0 && (
        <div className="surface flex flex-col items-center gap-3 p-8 text-center">
          <Persimmon className="w-28" />
          <p className="font-display text-4xl uppercase leading-none text-ink">Your progress will appear here</p>
          <p className="max-w-md text-sm text-slate-500">Study a few flashcards and you&apos;ll see your memory grow — mastery, retention and an activity map.</p>
          <Link href={`/${lang}/study`} className={buttonVariants()}>
            Start learning
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Heatmap now={now} goal={settings.dailyGoal} />
        <Forecast counts={data.fc} now={now} />
      </div>

      {!user && (
        <p className="flex items-center gap-2 rounded-2xl bg-pop-sky px-4 py-3 text-sm font-medium text-ink">
          <CalendarDays className="size-4 shrink-0" /> Progress is saved in this browser. Sign in to keep it safe and sync across devices.
        </p>
      )}

      {levels.length > 0 && (
        <section>
          <SectionHeader title="Mastery by level" subtitle={<MasteryLegend />} />
          <div className="surface divide-y divide-slate-100">
            {levels.map((l) => {
              const m = data.byLevel.get(l.slug) ?? emptyMastery();
              return (
                <Link key={l.slug} href={`/${lang}/levels/${l.slug}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                  <div className="w-36 shrink-0">
                    <p className="text-sm font-bold text-ink">{l.name}</p>
                    <p className="text-[11px] text-slate-400">{l.tier}</p>
                  </div>
                  <MasteryBar className="h-2.5 flex-1" learning={m.learning} young={m.young} mature={m.mature} total={l.card_count} />
                  <span className="w-20 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-500">
                    {m.young + m.mature}/{l.card_count}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {topics.length > 0 && (
        <section>
          <SectionHeader title="Mastery by topic" />
          <div className="surface grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">
            {topics.map((t) => {
              const m = data.byTopic.get(t.slug) ?? emptyMastery();
              return (
                <Link key={t.slug} href={`/${lang}/topics/${t.slug}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="text-xl">{t.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{t.name}</p>
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-400">
                        {m.young + m.mature}/{t.card_count}
                      </span>
                    </div>
                    <MasteryBar className="mt-1.5" learning={m.learning} young={m.young} mature={m.mature} total={t.card_count} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4 text-sm text-slate-600 ring-1 ring-slate-200/70">
        <Target className="size-4 text-brand-600" />
        <span>
          {data.due > 0 ? `${data.due} cards are due now.` : "Nothing is due right now."} Daily goal: {settings.dailyGoal} items · {settings.newPerDay} new cards/day.
        </span>
        <Link href="/settings" className="ml-auto font-semibold text-brand-600 hover:text-brand-700">
          Adjust
        </Link>
        <Link href={`/${lang}/study`} className={buttonVariants({ size: "sm" })}>
          <Layers className="size-3.5" /> Study
        </Link>
      </div>
    </div>
  );
}
