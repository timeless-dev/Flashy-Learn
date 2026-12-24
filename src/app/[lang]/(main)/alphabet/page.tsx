import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HangulGuide } from "@/components/alphabet/hangul-guide";
import { AlphabetSkeleton } from "@/components/page-skeletons";
import { getCharacters, getLanguage } from "@/lib/content";

export async function generateMetadata({ params }: PageProps<"/[lang]/alphabet">): Promise<Metadata> {
  const { lang } = await params;
  const language = await getLanguage(lang);
  return { title: language?.script_name ? `${language.script_name} guide` : "Alphabet" };
}

export default function AlphabetPage({ params }: PageProps<"/[lang]/alphabet">) {
  return (
    <Suspense fallback={<AlphabetSkeleton />}>
      <AlphabetBody params={params} />
    </Suspense>
  );
}

async function AlphabetBody({ params }: Pick<PageProps<"/[lang]/alphabet">, "params">) {
  const { lang } = await params;
  const [language, characters] = await Promise.all([getLanguage(lang), getCharacters(lang)]);
  if (!language?.script_name) notFound();

  if (!characters.length) {
    return (
      <div className="surface p-10 text-center">
        <h1 className="font-display uppercase text-ink text-3xl leading-none sm:text-4xl">{language.script_name} guide coming soon</h1>
        <p className="mt-2 text-sm text-slate-500">Add a characters.json file for this language and run the seed script.</p>
      </div>
    );
  }
  // The interactive builder is Hangul-specific; other scripts get the letter grid + quiz.
  return <HangulGuide characters={characters} />;
}
