import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SCRIPT_GUIDES } from "@/components/alphabet/guides";
import { ScriptGuide } from "@/components/alphabet/script-guide";
import { AlphabetSkeleton } from "@/components/page-skeletons";
import { getCharacters, getLanguage } from "@/lib/content";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/alphabet">): Promise<Metadata> {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language?.script_name) return { title: "Alphabet" };
  const letters = language.script_name === "Alphabet" ? `${language.name} alphabet` : language.script_name;
  return pageMeta({
    title: `${letters} for beginners: chart with audio`,
    description: `See and hear every sound of the ${language.name === letters ? "script" : letters} in one free, interactive chart. Tap a character to hear it, then practise what you learned.`,
    path: `/${lang}/alphabet`,
  });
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

  if (!characters.length || !SCRIPT_GUIDES[lang]) {
    return (
      <div className="surface p-10 text-center">
        <h1 className="font-display uppercase text-ink text-3xl leading-none sm:text-4xl">{language.script_name} guide coming soon</h1>
        <p className="mt-2 text-sm text-slate-500">Until then, you can learn every word with its sound and an example.</p>
      </div>
    );
  }
  return <ScriptGuide characters={characters} />;
}
