import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LevelsPreview, TipCard, TodayCard, TopicsSection, WeekStrip } from "@/components/dashboard/dashboard";
import { Shortcuts } from "@/components/dashboard/shortcuts";
import { GamesSection } from "@/components/games/games-list";
import { ScriptTile } from "@/components/alphabet/script-tile";
import { RankedCard } from "@/components/ranked/ranked-card";
import { DashboardSectionsSkeleton } from "@/components/page-skeletons";
import { LessonsCard } from "@/components/lessons/lesson-path";
import { SectionHeader, Skeleton } from "@/components/ui/primitives";
import { getCardCount, getExams, getLanguage, getLevels, getTopics } from "@/lib/content";
import { lessonRefs } from "@/lib/lessons";
import { NO_INDEX } from "@/lib/seo";

// The learner's own page. What Wordopus offers for a language is on /learn/<language>.
export const metadata: Metadata = { robots: NO_INDEX };

type Params = PageProps<"/[lang]">["params"];

export default function LanguageHome({ params }: PageProps<"/[lang]">) {
  return (
    <div className="space-y-10">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Suspense fallback={<Skeleton className="h-[340px] rounded-[28px]" />}>
          <Today params={params} />
        </Suspense>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <WeekStrip />
          <TipCard />
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-64 rounded-[2rem]" />}>
        <Lessons params={params} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-48 rounded-[2rem]" />}>
        <JumpIn params={params} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-36 rounded-[2rem]" />}>
        <Script params={params} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-28 rounded-[2rem]" />}>
        <Ranked params={params} />
      </Suspense>
      <Suspense fallback={<DashboardSectionsSkeleton />}>
        <Sections params={params} />
      </Suspense>
    </div>
  );
}

async function Today({ params }: { params: Params }) {
  const { lang } = await params;
  const [language, totalCards] = await Promise.all([getLanguage(lang), getCardCount(lang)]);
  if (!language) notFound();
  return <TodayCard language={language} totalCards={totalCards} />;
}

async function Lessons({ params }: { params: Params }) {
  const lessons = lessonRefs((await params).lang);
  return lessons.length ? <LessonsCard lessons={lessons} /> : null;
}

async function JumpIn({ params }: { params: Params }) {
  const { lang } = await params;
  const exams = await getExams(lang);
  return <Shortcuts lang={lang} examName={exams[0]?.name} />;
}

async function Script({ params }: { params: Params }) {
  const language = await getLanguage((await params).lang);
  return language?.script_name ? <ScriptTile lang={language.code} name={language.script_name} /> : null;
}

async function Ranked({ params }: { params: Params }) {
  const language = await getLanguage((await params).lang);
  return language ? <RankedCard language={language} /> : null;
}

async function Sections({ params }: { params: Params }) {
  const { lang } = await params;
  const [topics, levels, exams] = await Promise.all([getTopics(lang), getLevels(lang), getExams(lang)]);
  return (
    <div className="space-y-10">
      <section>
        <SectionHeader
          title="Learn by topic"
          subtitle="Themed decks for real-life situations."
          action={
            <Link href={`/${lang}/topics`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              All {topics.length} topics
            </Link>
          }
        />
        <TopicsSection lang={lang} topics={topics} limit={4} />
      </section>

      <GamesSection lang={lang} />

      <LevelsPreview lang={lang} levels={levels} examName={exams[0]?.name} />
    </div>
  );
}
