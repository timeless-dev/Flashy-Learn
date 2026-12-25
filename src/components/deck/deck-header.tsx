"use client";

import { ArrowLeft, Play } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useSrsStates } from "@/lib/progress/hooks";
import { dueCount } from "@/lib/progress/stats";
import { statusOf } from "@/lib/progress/srs";
import type { ListCard } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, scopeQuery } from "@/lib/utils";
import { buttonVariants } from "../ui/button";
import { MasteryBar } from "../ui/primitives";

export function DeckHeader({
  lang,
  backHref,
  backLabel,
  eyebrow,
  title,
  subtitle,
  description,
  icon,
  paint,
  cards,
  scope,
}: {
  lang: string;
  backHref: string;
  backLabel: string;
  eyebrow?: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  icon: React.ReactNode;
  paint: string; // poster colour, e.g. color(topic.color).pop
  cards: ListCard[];
  scope: { topic?: string; level?: string };
}) {
  const { states, loading } = useSrsStates(lang);
  const now = useNow(60_000);
  const s = useMemo(() => {
    const ids = new Set(cards.map((c) => c.id));
    const m = { learning: 0, young: 0, mature: 0, seen: 0 };
    for (const c of cards) {
      const st = statusOf(states.get(c.id));
      if (st !== "new") {
        m[st]++;
        m.seen++;
      }
    }
    const due = now ? dueCount(states, now, (r) => ids.has(r.card_id)) : 0;
    return { ...m, due };
  }, [cards, states, now]);

  const studyLabel = loading ? "Study" : s.due > 0 ? `Review ${s.due} due` : s.seen < cards.length ? "Learn new words" : "Practice again";

  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>
      <div className={cn("poster p-6 sm:p-10", paint)}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="grid size-28 shrink-0 -rotate-6 place-items-center rounded-[2rem] bg-cream text-6xl">{icon}</div>
          <div className="min-w-0 flex-1">
            {eyebrow && <p className="text-sm font-bold">{eyebrow}</p>}
            <h1 className="mt-0.5 font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">
              {title} {subtitle && <span lang={lang} className="font-kr ml-1 whitespace-nowrap text-2xl font-bold sm:text-3xl">{subtitle}</span>}
            </h1>
            {description && <p className="mt-3 max-w-2xl font-medium leading-snug">{description}</p>}
            <div className="mt-5 max-w-lg rounded-2xl bg-card p-4">
              <MasteryBar learning={s.learning} young={s.young} mature={s.mature} total={cards.length} />
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
                <span>{cards.length.toLocaleString("en-US")} cards</span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-700" /> {s.mature} mastered
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-500" /> {s.young} reviewing
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-300" /> {s.learning} learning
                </span>
              </div>
            </div>
          </div>
          <Link href={`/${lang}/study${scopeQuery(scope)}`} className={buttonVariants({ size: "xl", variant: "dark", className: "shrink-0" })}>
            <Play className="size-4 fill-current" /> {studyLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
