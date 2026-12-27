import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { Suspense } from "react";
import { PracticeHub } from "@/components/dashboard/practice-hub";
import { SectionSkeleton } from "@/components/page-skeletons";
import { getExams, getLevels, getTopics } from "@/lib/content";

export const metadata: Metadata = { title: "Practice", robots: NO_INDEX };

export default function PracticePage({ params }: PageProps<"/[lang]/practice">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">Practice</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Pick a deck, then a mode. Switching between modes — recognising, recalling, listening — builds sturdier memories than repeating
          one drill.
        </p>
      </div>
      <Suspense fallback={<SectionSkeleton count={8} />}>
        <PracticeBody params={params} />
      </Suspense>
    </div>
  );
}

async function PracticeBody({ params }: Pick<PageProps<"/[lang]/practice">, "params">) {
  const { lang } = await params;
  const [topics, levels, exams] = await Promise.all([getTopics(lang), getLevels(lang), getExams(lang)]);
  return <PracticeHub topics={topics} levels={levels} examName={exams[0]?.name ?? null} />;
}
