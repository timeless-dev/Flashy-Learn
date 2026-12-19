import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModeGrid } from "@/components/dashboard/mode-grid";
import { DeckHeader } from "@/components/deck/deck-header";
import { DeckSkeleton } from "@/components/page-skeletons";
import { WordList } from "@/components/deck/word-list";
import { SectionHeader } from "@/components/ui/primitives";
import { color } from "@/lib/colors";
import { getDeckCards, getLanguage, getLevels, getTopic, getTopics } from "@/lib/content";

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  const topics = await getTopics(params.lang);
  return topics.length ? topics.map((t) => ({ slug: t.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/topics/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const topic = await getTopic(lang, slug);
  return { title: topic ? `${topic.name} vocabulary` : "Topic" };
}

export default function TopicPage({ params }: PageProps<"/[lang]/topics/[slug]">) {
  return (
    <Suspense fallback={<DeckSkeleton />}>
      <TopicDeck params={params} />
    </Suspense>
  );
}

async function TopicDeck({ params }: Pick<PageProps<"/[lang]/topics/[slug]">, "params">) {
  const { lang, slug } = await params;
  const [language, topic, topics, levels] = await Promise.all([getLanguage(lang), getTopic(lang, slug), getTopics(lang), getLevels(lang)]);
  if (!language || !topic) notFound();
  const cards = await getDeckCards(lang, { topic: slug });
  const c = color(topic.color);

  return (
    <div className="space-y-8">
      <DeckHeader
        lang={lang}
        backHref={`/${lang}/topics`}
        backLabel="All topics"
        eyebrow="Topic"
        title={topic.name}
        subtitle={topic.native_name}
        description={topic.description}
        icon={topic.icon ?? "📚"}
        iconClass={c.soft}
        cards={cards}
        scope={{ topic: slug }}
      />
      <section>
        <SectionHeader title="Practice this topic" />
        <ModeGrid language={language} scope={{ topic: slug }} compact />
      </section>
      <section>
        <SectionHeader title="Words" subtitle="Tap a word for its example sentence, letters, mnemonic and notes." />
        <WordList lang={lang} cards={cards} levels={levels} topics={topics} showLevel />
      </section>
    </div>
  );
}
