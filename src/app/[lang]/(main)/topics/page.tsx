import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicsSection } from "@/components/dashboard/dashboard";
import { CardGridSkeleton } from "@/components/page-skeletons";
import { getCardCount, getLanguage, getTopics } from "@/lib/content";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/topics">): Promise<Metadata> {
  const { lang } = await params;
  const [language, topics] = await Promise.all([getLanguage(lang), getTopics(lang)]);
  if (!language) return {};
  const names = topics.slice(0, 3).map((t) => t.name.toLowerCase());
  return pageMeta({
    title: `${language.name} vocabulary by topic`,
    description: `${topics.length} free ${language.name} word lists for everyday situations, such as ${names.join(", ")}. Every word has audio, an example sentence and flashcards.`,
    path: `/${lang}/topics`,
  });
}

export default function TopicsPage({ params }: PageProps<"/[lang]/topics">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">Topics</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Themed decks for real-life situations. Learning words in meaningful groups makes them easier to recall — but mix topics in
          reviews so you don&apos;t rely on context alone.
        </p>
      </div>
      <Suspense fallback={<CardGridSkeleton count={12} />}>
        <TopicsBody params={params} />
      </Suspense>
    </div>
  );
}

async function TopicsBody({ params }: Pick<PageProps<"/[lang]/topics">, "params">) {
  const { lang } = await params;
  const [topics, total] = await Promise.all([getTopics(lang), getCardCount(lang)]);
  if (!topics.length) {
    return <p className="surface p-10 text-center text-sm text-slate-500">No topics yet — seed some content to get started.</p>;
  }
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-slate-400">
        {topics.length} decks · {total.toLocaleString("en-US")} cards
      </p>
      <TopicsSection lang={lang} topics={topics} />
    </div>
  );
}
