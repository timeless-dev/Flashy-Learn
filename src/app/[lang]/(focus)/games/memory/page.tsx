import type { Metadata } from "next";
import { Suspense } from "react";
import { MemoryGame } from "@/components/quiz/memory-game";
import { SessionSkeleton } from "@/components/session-ui";
import { getLevels, getTopics } from "@/lib/content";
import { NO_INDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Memory", robots: NO_INDEX };

export default function MemoryPage({ params }: PageProps<"/[lang]/games/memory">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/games/memory">, "params">) {
  const { lang } = await params;
  const [topics, levels] = await Promise.all([getTopics(lang), getLevels(lang)]);
  return <MemoryGame topics={topics} levels={levels} />;
}
