import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamSession } from "@/components/exam/exam-session";
import { SessionSkeleton } from "@/components/session-ui";
import { getExams, getLevels, getQuestionStats } from "@/lib/content";

export const metadata: Metadata = { title: "Exam practice" };

export default function ExamPage({ params }: PageProps<"/[lang]/exam">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/exam">, "params">) {
  const { lang } = await params;
  const [exams, levels, stats] = await Promise.all([getExams(lang), getLevels(lang), getQuestionStats(lang)]);
  return <ExamSession exams={exams} levels={levels} stats={stats} />;
}
