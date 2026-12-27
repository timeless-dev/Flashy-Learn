import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionSkeleton } from "@/components/session-ui";
import { StudySession } from "@/components/study/study-session";
import { getLevels, getTopics } from "@/lib/content";
import { lessonLinks } from "@/lib/lessons";
import { NO_INDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Flashcards", robots: NO_INDEX };

export default function StudyPage({ params }: PageProps<"/[lang]/study">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/study">, "params">) {
  const { lang } = await params;
  const [topics, levels] = await Promise.all([getTopics(lang), getLevels(lang)]);
  return <StudySession topics={topics} levels={levels} lessons={lessonLinks(lang)} />;
}
