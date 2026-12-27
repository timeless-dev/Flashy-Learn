import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { LeaderboardView } from "@/components/ranked/leaderboard-view";
import { getLanguage } from "@/lib/content";
import { RANKED_SIZE } from "@/lib/ranked-size";

export const metadata: Metadata = { title: "Leaderboard", robots: NO_INDEX };

export default function LeaderboardPage({ params }: PageProps<"/[lang]/leaderboard">) {
  return (
    <Suspense fallback={<Skeleton className="h-[28rem] rounded-[2rem]" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/[lang]/leaderboard">, "params">) {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language) notFound();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-5xl uppercase leading-[0.9] text-ink sm:text-6xl">{language.name} leaderboard</h1>
        <p className="mt-2 max-w-xl leading-snug text-slate-700">
          Every {RANKED_SIZE} words you learn unlock a ranked exam. Your best run counts, one point per word, and only {language.name} learners are ranked here.
        </p>
      </div>
      <LeaderboardView language={language} />
    </div>
  );
}
