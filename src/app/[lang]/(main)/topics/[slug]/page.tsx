import { Download } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModeGrid } from "@/components/dashboard/mode-grid";
import { DeckHeader } from "@/components/deck/deck-header";
import { PlayLinks } from "@/components/games/play-links";
import { DeckSkeleton } from "@/components/page-skeletons";
import { WordList } from "@/components/deck/word-list";
import { buttonVariants } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/primitives";
import { color } from "@/lib/colors";
import { getDeckCards, getLanguage, getLevels, getTopic, getTopics } from "@/lib/content";
import { pageMeta } from "@/lib/seo";

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  const topics = await getTopics(params.lang);
  return topics.length ? topics.map((t) => ({ slug: t.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/topics/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const [language, topic] = await Promise.all([getLanguage(lang), getTopic(lang, slug)]);
  if (!language || !topic) return { title: "Topic" };
  return pageMeta({
    title: `${topic.name} in ${language.name}: ${topic.card_count} words with audio`,
    description: `${language.name} ${topic.name.toLowerCase()} vocabulary: ${topic.card_count} words and phrases with audio, English meanings and example sentences. Practise them with free flashcards and quizzes.`,
    path: `/${lang}/topics/${slug}`,
  });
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
        paint={c.pop}
        cards={cards}
        scope={{ topic: slug }}
      />
      <section>
        <SectionHeader title="Practice this topic" />
        <ModeGrid lang={lang} scope={{ topic: slug }} />
        <PlayLinks lang={lang} scope={{ topic: slug }} />
      </section>
      <section>
        <SectionHeader
          title="Words"
          subtitle="Tap a word for its example sentence, letters, mnemonic and notes."
          action={
            <a href={`/api/${lang}/anki?topic=${slug}`} rel="nofollow" className={buttonVariants({ variant: "dark", className: "shrink-0" })}>
              <Download className="size-4" /> Export to Anki
            </a>
          }
        />
        <WordList lang={lang} cards={cards} levels={levels} topics={topics} showLevel />
      </section>
    </div>
  );
}
