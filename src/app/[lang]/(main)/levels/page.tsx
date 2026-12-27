import { FileCheck2, Headphones, BookOpenText, Languages } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Magpie } from "@/components/art/illustrations";
import { LevelsSection } from "@/components/dashboard/dashboard";
import { LevelsHeroSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { getExams, getLanguage, getLevels, getQuestionStats } from "@/lib/content";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/levels">): Promise<Metadata> {
  const { lang } = await params;
  const [language, exams, levels] = await Promise.all([getLanguage(lang), getExams(lang), getLevels(lang)]);
  if (!language) return {};
  const exam = exams[0]?.name;
  return pageMeta({
    title: exam ? `${exam} vocabulary lists and practice` : `${language.name} vocabulary by level`,
    description: `Free ${language.name} word lists for ${levels.length} levels${exam ? ` of the ${exam} exam, with grammar, reading and listening practice questions` : ""}. Every word has audio and an example sentence.`,
    path: `/${lang}/levels`,
  });
}

export default function LevelsPage({ params }: PageProps<"/[lang]/levels">) {
  return (
    <Suspense fallback={<LevelsHeroSkeleton />}>
      <LevelsBody params={params} />
    </Suspense>
  );
}

async function LevelsBody({ params }: Pick<PageProps<"/[lang]/levels">, "params">) {
  const { lang } = await params;
  const [levels, exams, qstats] = await Promise.all([getLevels(lang), getExams(lang), getQuestionStats(lang)]);
  const exam = exams[0];
  const questionTotal = qstats.reduce((n, q) => n + q.count, 0);

  return (
    <div className="space-y-8">
      <div className="poster bg-grid bg-tangerine p-6 sm:p-10">
        <Magpie className="die-cut pointer-events-none absolute bottom-6 right-10 hidden w-72 lg:block" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-bold">{exam ? exam.name : "Levels"}</p>
          <h1 className="mt-1 font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">
            {exam?.full_name ?? "Learn level by level"}
          </h1>
          {exam?.description && <p className="mt-4 max-w-xl font-medium leading-snug">{exam.description}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 text-sm">
              <Languages className="mt-0.5 size-4 shrink-0" />
              <span className="font-medium">
                <b className="text-ink">Vocabulary</b> decks for each level
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-sm">
              <BookOpenText className="mt-0.5 size-4 shrink-0" />
              <span className="font-medium">
                <b className="text-ink">Grammar &amp; reading</b> exam-style questions
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-sm">
              <Headphones className="mt-0.5 size-4 shrink-0" />
              <span className="font-medium">
                <b className="text-ink">Listening</b> practice with audio
              </span>
            </div>
          </div>
          {questionTotal > 0 && (
            <Link href={`/${lang}/exam`} className={buttonVariants({ size: "lg", variant: "dark", className: "mt-6" })}>
              <FileCheck2 className="size-4" /> Try {questionTotal} practice questions
            </Link>
          )}
        </div>
      </div>
      {levels.length ? (
        <LevelsSection lang={lang} levels={levels} examName={exam?.name} showLink={false} />
      ) : (
        <p className="surface p-10 text-center text-sm text-slate-500">No levels yet — seed some content to get started.</p>
      )}
    </div>
  );
}
