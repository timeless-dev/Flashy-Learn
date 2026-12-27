import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamesList } from "@/components/games/games-list";
import { Skeleton } from "@/components/ui/primitives";
import { getLanguage } from "@/lib/content";
import { GAMES } from "@/lib/modes";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/games">): Promise<Metadata> {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language) return {};
  return pageMeta({
    title: `Free ${language.name} word games`,
    description: `Play with the ${language.name} words you know: ${GAMES.map((g) => g.title).join(", ")}, with more games on the way. Free, with audio. No account needed.`,
    path: `/${lang}/games`,
  });
}

export default function GamesPage({ params }: PageProps<"/[lang]/games">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">Games</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">Play with the words you know and get quicker with them. Every game counts for your daily goal.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-[2rem]" />}>
        <Games params={params} />
      </Suspense>
    </div>
  );
}

async function Games({ params }: Pick<PageProps<"/[lang]/games">, "params">) {
  const language = await getLanguage((await params).lang);
  if (!language) notFound();
  return <GamesList language={language} />;
}
