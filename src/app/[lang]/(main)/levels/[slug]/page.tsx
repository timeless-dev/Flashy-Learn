import { FileCheck2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModeGrid } from "@/components/dashboard/mode-grid";
import { DeckHeader } from "@/components/deck/deck-header";
import { PlayLinks } from "@/components/games/play-links";
import { DeckSkeleton } from "@/components/page-skeletons";
import { WordList } from "@/components/deck/word-list";
import { buttonVariants } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/primitives";
import { levelColor } from "@/lib/colors";
import { getDeckCards, getExams, getLanguage, getLevel, getLevels, getQuestionStats, getTopics } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { levelBadge } from "@/lib/study-text";

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  const levels = await getLevels(params.lang);
  return levels.length ? levels.map((l) => ({ slug: l.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/levels/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const [language, level] = await Promise.all([getLanguage(lang), getLevel(lang, slug)]);
  if (!language || !level) return { title: "Level" };
  const name = `${level.tier ?? ""} ${level.name}`.trim();
  return pageMeta({
    title: `${name} vocabulary list: ${level.card_count} ${language.name} words`,
    description: `The ${language.name} words for ${name}: ${level.card_count} entries with audio, English meanings and example sentences. Learn them with free flashcards and quizzes.`,
    path: `/${lang}/levels/${slug}`,
  });
}

export default function LevelPage({ params }: PageProps<"/[lang]/levels/[slug]">) {
  return (
    <Suspense fallback={<DeckSkeleton />}>
      <LevelDeck params={params} />
    </Suspense>
  );
}

async function LevelDeck({ params }: Pick<PageProps<"/[lang]/levels/[slug]">, "params">) {
  const { lang, slug } = await params;
  const [language, level, levels, topics, exams, qstats] = await Promise.all([
    getLanguage(lang),
    getLevel(lang, slug),
    getLevels(lang),
    getTopics(lang),
    getExams(lang),
    getQuestionStats(lang),
  ]);
  if (!language || !level) notFound();
  const cards = await getDeckCards(lang, { level: slug });
  const c = levelColor(level.sort_order);
  const questions = qstats.filter((q) => q.level_slug === slug).reduce((n, q) => n + q.count, 0);
  const examName = exams.find((e) => e.slug === level.exam_slug)?.name ?? exams[0]?.name;

  return (
    <div className="space-y-8">
      <DeckHeader
        lang={lang}
        backHref={`/${lang}/levels`}
        backLabel="All levels"
        eyebrow={[level.tier, level.cefr ? `CEFR ${level.cefr}` : null].filter(Boolean).join(" · ")}
        title={level.name}
        description={level.description}
        icon={<span className="font-display leading-none">{levelBadge(level)}</span>}
        paint={c.pop}
        cards={cards}
        scope={{ level: slug }}
      />
      <section>
        <SectionHeader
          title="Practice this level"
          action={
            questions > 0 ? (
              <Link href={`/${lang}/exam?level=${slug}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                <FileCheck2 className="size-3.5" /> {questions} {examName ?? "exam"} questions
              </Link>
            ) : null
          }
        />
        <ModeGrid lang={lang} scope={{ level: slug }} />
        <PlayLinks lang={lang} scope={{ level: slug }} />
      </section>
      <section>
        <SectionHeader title="Words" subtitle="Ordered from most to least common, so you learn the useful ones first." />
        <WordList lang={lang} cards={cards} levels={levels} topics={topics} showLevel={false} />
      </section>
    </div>
  );
}
