"use client";

import { ArrowLeft, Play } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useSrsStates } from "@/lib/progress/hooks";
import { dueCount } from "@/lib/progress/stats";
import { statusOf } from "@/lib/progress/srs";
import type { Card } from "@/lib/types";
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
  iconClass,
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
  iconClass: string;
  cards: Card[];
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
      <div className="surface relative overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className={cn("grid size-20 shrink-0 place-items-center rounded-3xl text-4xl", iconClass)}>{icon}</div>
          <div className="min-w-0 flex-1">
            {eyebrow && <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{eyebrow}</p>}
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {title} {subtitle && <span className="font-kr ml-1 text-xl font-bold text-slate-400 sm:text-2xl">{subtitle}</span>}
            </h1>
            {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
            <div className="mt-4 max-w-md">
              <MasteryBar learning={s.learning} young={s.young} mature={s.mature} total={cards.length} />
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span>{cards.length} cards</span>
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
          <Link href={`/${lang}/study${scopeQuery(scope)}`} className={buttonVariants({ size: "xl", className: "shrink-0" })}>
            <Play className="size-4 fill-current" /> {studyLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
