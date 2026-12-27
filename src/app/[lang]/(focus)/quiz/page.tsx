import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizSession } from "@/components/quiz/quiz-session";
import { SessionSkeleton } from "@/components/session-ui";
import { getLevels, getTopics } from "@/lib/content";
import { lessonLinks } from "@/lib/lessons";
import { NO_INDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Quiz", robots: NO_INDEX };

export default function QuizPage({ params }: PageProps<"/[lang]/quiz">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/quiz">, "params">) {
  const { lang } = await params;
  const [topics, levels] = await Promise.all([getTopics(lang), getLevels(lang)]);
  return <QuizSession topics={topics} levels={levels} lessons={lessonLinks(lang)} />;
}
