import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { Suspense } from "react";
import { ProgressView } from "@/components/dashboard/progress-view";
import { CardGridSkeleton } from "@/components/page-skeletons";
import { getCardCount, getLevels, getTopics } from "@/lib/content";

export const metadata: Metadata = { title: "Progress", robots: NO_INDEX };

export default function ProgressPage({ params }: PageProps<"/[lang]/progress">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">Your progress</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          A word counts as <b>learned</b> once you&apos;ve got it right about twice, in flashcards, quizzes or Match pairs, and <b>mastered</b> when the scheduler predicts you&apos;ll
          remember it for three weeks or more.
        </p>
      </div>
      <Suspense fallback={<CardGridSkeleton count={4} className="h-24" />}>
        <ProgressBody params={params} />
      </Suspense>
    </div>
  );
}

async function ProgressBody({ params }: Pick<PageProps<"/[lang]/progress">, "params">) {
  const { lang } = await params;
  const [levels, topics, totalCards] = await Promise.all([getLevels(lang), getTopics(lang), getCardCount(lang)]);
  return <ProgressView lang={lang} levels={levels} topics={topics} totalCards={totalCards} />;
}
