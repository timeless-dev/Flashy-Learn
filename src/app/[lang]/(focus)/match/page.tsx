import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchGame } from "@/components/quiz/match-game";
import { SessionSkeleton } from "@/components/session-ui";
import { getLevels, getTopics } from "@/lib/content";
import { lessonLinks } from "@/lib/lessons";
import { NO_INDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Match pairs", robots: NO_INDEX };

export default function MatchPage({ params }: PageProps<"/[lang]/match">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/match">, "params">) {
  const { lang } = await params;
  const [topics, levels] = await Promise.all([getTopics(lang), getLevels(lang)]);
  return <MatchGame topics={topics} levels={levels} lessons={lessonLinks(lang)} />;
}
