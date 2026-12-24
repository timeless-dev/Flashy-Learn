"use client";

import { ArrowRight, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useSrsStates } from "@/lib/progress/hooks";
import { overallMastery } from "@/lib/progress/stats";
import { RANKED_SIZE } from "@/lib/ranked-size";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Language } from "@/lib/types";
import { buttonVariants } from "../ui/button";
import { ProgressBar, Skeleton } from "../ui/primitives";
import { useRankedStatus } from "./use-ranked";

/** Learned words on this device or account, whichever is in use. */
export function useLearnedCount(lang: string) {
  const { states, loading } = useSrsStates(lang);
  return useMemo(() => {
    const m = overallMastery(states);
    return { learned: m.young + m.mature, loading };
  }, [states, loading]);
}

/** Dashboard strip: how close the next ranked exam is, or that one is waiting. */
export function RankedCard({ language }: { language: Language }) {
  const lang = language.code;
  const { status, error, loading, signedIn } = useRankedStatus(lang);
  const guest = useLearnedCount(lang);

  if (!isSupabaseConfigured || (error && !status)) return null;
  if (loading || (!signedIn && guest.loading)) return <Skeleton className="h-28 rounded-[2rem]" />;

  const board = `/${lang}/leaderboard`;
  // Exams come newest first; offer the oldest one not taken yet.
  const ready = status?.exams.filter((e) => e.tries === 0).at(-1);
  const words = Math.min(RANKED_SIZE, status ? status.waiting : guest.learned);
  const guestReady = !signedIn && guest.learned >= RANKED_SIZE;

  const title = ready
    ? `Ranked exam ${ready.number} is ready`
    : guestReady
      ? "Your first ranked exam is ready"
      : status?.exams.length
        ? "Next ranked exam"
        : "Your first ranked exam";
  const text = ready
    ? `${ready.total} words you’ve learned, one point each.`
    : guestReady
      ? `Sign in to take it and join the ${language.name} leaderboard.`
      : `${words} of ${RANKED_SIZE} words learned`;
  const [href, label] = ready
    ? [`/${lang}/ranked?exam=${ready.number}`, "Take the exam"]
    : guestReady
      ? [`/login?next=${encodeURIComponent(board)}`, "Sign in"]
      : [board, "Leaderboard"];

  return (
    <section className="flex flex-col gap-4 rounded-[2rem] bg-leaf p-5 text-ink sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <Trophy className="hidden size-12 shrink-0 -rotate-6 sm:block" strokeWidth={2} />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-3xl uppercase leading-none">{title}</h2>
        <p className="mt-1.5 font-semibold">{text}</p>
        {!ready && !guestReady && <ProgressBar value={words} max={RANKED_SIZE} className="mt-3 h-3 max-w-md bg-ink/15" barClassName="bg-ink" />}
      </div>
      <Link href={href} className={buttonVariants({ variant: ready || guestReady ? "dark" : "cream", size: "lg", className: "shrink-0" })}>
        {label} <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}
