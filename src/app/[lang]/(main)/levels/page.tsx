import { FileCheck2, Headphones, BookOpenText, Languages } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LevelsSection } from "@/components/dashboard/dashboard";
import { LevelsHeroSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { getExams, getLevels, getQuestionStats } from "@/lib/content";

export const metadata: Metadata = { title: "Exam levels" };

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
      <div className="surface relative overflow-hidden p-6 sm:p-8">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">{exam ? exam.name : "Levels"}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {exam?.full_name ?? "Learn level by level"}
          </h1>
          {exam?.description && <p className="mt-2 text-sm leading-relaxed text-slate-500">{exam.description}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 text-sm">
              <Languages className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <span className="text-slate-600">
                <b className="text-ink">Vocabulary</b> decks for each level
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-sm">
              <BookOpenText className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <span className="text-slate-600">
                <b className="text-ink">Grammar &amp; reading</b> exam-style questions
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-sm">
              <Headphones className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <span className="text-slate-600">
                <b className="text-ink">Listening</b> practice with audio
              </span>
            </div>
          </div>
          {questionTotal > 0 && (
            <Link href={`/${lang}/exam`} className={buttonVariants({ className: "mt-6" })}>
              <FileCheck2 className="size-4" /> Try {questionTotal} practice questions
            </Link>
          )}
        </div>
      </div>
      {levels.length ? (
        <LevelsSection lang={lang} levels={levels} examName={exam?.name} />
      ) : (
        <p className="surface p-10 text-center text-sm text-slate-500">No levels yet — seed some content to get started.</p>
      )}
    </div>
  );
}
