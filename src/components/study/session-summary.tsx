"use client";

import { ArrowRight, Clock, Repeat, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useActivity } from "@/lib/progress/hooks";
import { items, today } from "@/lib/progress/stats";
import type { RatingValue } from "@/lib/progress/types";
import type { Card } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { formatDuration, scopeQuery } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Ring } from "../ui/primitives";

export interface ReviewResult {
  card: Card;
  rating: RatingValue;
  wasNew: boolean;
  xp: number;
}

const MESSAGES = [
  { min: 0.9, title: "Outstanding!", body: "Your memory is on fire. Those words are well on their way to long-term memory." },
  { min: 0.75, title: "Great session!", body: "Solid recall. The tricky ones will come back sooner so you can nail them." },
  { min: 0.5, title: "Nice work!", body: "Struggling a little is how learning happens — effortful recall builds stronger memories." },
  { min: 0, title: "Every rep counts!", body: "Tough cards will return soon. Repetition at the right moment is what makes them stick." },
];

export function SessionSummary({
  lang,
  results,
  durationMs,
  dailyGoal,
  scope,
  onContinue,
  exitHref,
}: {
  lang: string;
  results: ReviewResult[];
  durationMs: number;
  dailyGoal: number;
  scope: { topic?: string | null; level?: string | null };
  onContinue: () => void;
  exitHref: string;
}) {
  const { activity } = useActivity(2);
  const now = useNow();
  const doneToday = now ? items(today(activity, undefined, now)) : 0;

  // Accuracy on the first time each card was seen this session.
  const firstTry = new Map<string, RatingValue>();
  for (const r of results) if (!firstTry.has(r.card.id)) firstTry.set(r.card.id, r.rating);
  const unique = firstTry.size;
  const correct = [...firstTry.values()].filter((r) => r >= 3).length;
  const accuracy = unique ? correct / unique : 0;
  const newCount = new Set(results.filter((r) => r.wasNew).map((r) => r.card.id)).size;
  const xp = results.reduce((n, r) => n + r.xp, 0);
  const dist = [1, 2, 3, 4].map((v) => results.filter((r) => r.rating === v).length);
  const struggled = [...new Map(results.filter((r) => r.rating === 1).map((r) => [r.card.id, r.card])).values()];
  const msg = MESSAGES.find((m) => accuracy >= m.min)!;
  const ids = [...firstTry.keys()];

  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-400 text-white shadow-lift animate-pop">
          <Trophy className="size-9" />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">{msg.title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">{msg.body}</p>
      </motion.div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Cards" value={unique} sub={`${results.length} reviews`} icon={<Repeat className="size-3.5" />} />
        <StatTile label="Accuracy" value={`${Math.round(accuracy * 100)}%`} sub="first try" icon={<Target className="size-3.5" />} />
        <StatTile label="New words" value={newCount} icon={<Sparkles className="size-3.5" />} />
        <StatTile label="Time" value={formatDuration(durationMs)} sub={<span className="text-amber-600">+{xp} XP</span>} icon={<Clock className="size-3.5" />} />
      </div>

      <div className="mt-3 flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <Ring value={doneToday} max={dailyGoal} size={64} stroke={7}>
          <Zap className="size-5 text-brand-600" />
        </Ring>
        <div className="flex-1">
          <p className="text-sm font-bold text-ink">
            {doneToday >= dailyGoal ? "Daily goal complete! 🎉" : `${Math.max(0, dailyGoal - doneToday)} more to reach today's goal`}
          </p>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100">
            {dist.map((n, i) => (
              <div
                key={i}
                className={["bg-rose-400", "bg-amber-400", "bg-emerald-500", "bg-sky-400"][i]}
                style={{ width: `${results.length ? (n / results.length) * 100 : 0}%` }}
              />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Again {dist[0]} · Hard {dist[1]} · Good {dist[2]} · Easy {dist[3]}
          </p>
        </div>
      </div>

      {struggled.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-bold text-ink">Words to watch</h2>
          <p className="text-xs text-slate-500">These will come back soon. Hearing them once more now helps.</p>
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200/70">
            {struggled.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="font-kr text-lg font-bold text-ink">{c.term}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-slate-500">{c.meaning}</span>
                <AudioButton text={c.term} audioUrl={c.audio_url} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 grid gap-2 sm:grid-cols-2">
        <Link href={`/${lang}/quiz${scopeQuery({ ids, type: "mixed" })}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
          Quiz these words <ArrowRight className="size-4" />
        </Link>
        <button type="button" onClick={onContinue} className={buttonVariants({ size: "lg" })}>
          Keep going
        </button>
        <Link href={exitHref} className={buttonVariants({ size: "lg", variant: "ghost", className: "sm:col-span-2" })}>
          Done for now
        </Link>
      </div>
      {scope.topic || scope.level ? null : (
        <p className="mt-6 text-center text-xs text-slate-400">Tip: a short quiz right after studying strengthens recall (the testing effect).</p>
      )}
    </div>
  );
}
