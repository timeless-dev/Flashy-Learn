import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/json-ld";
import { LessonPath } from "@/components/lessons/lesson-path";
import { CardGridSkeleton } from "@/components/page-skeletons";
import { getLanguage } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { getLessons, lessonRefs } from "@/lib/lessons";
import { breadcrumbs, ORGANIZATION, pageMeta } from "@/lib/seo";
import { absolute } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/lessons">): Promise<Metadata> {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language) return {};
  return pageMeta({
    title: `Free ${language.name} lessons for beginners`,
    description: `Learn ${language.name} from zero with ${getLessons(lang).length} short, free lessons: everyday words with audio, simple grammar, real conversations and a quick test. No account needed.`,
    path: `/${lang}/lessons`,
  });
}

export default function LessonsPage({ params }: PageProps<"/[lang]/lessons">) {
  return (
    <Suspense fallback={<CardGridSkeleton count={6} />}>
      <Lessons params={params} />
    </Suspense>
  );
}

async function Lessons({ params }: Pick<PageProps<"/[lang]/lessons">, "params">) {
  const { lang } = await params;
  const language = await getLanguage(lang);
  const lessons = getLessons(lang);
  if (!language || !lessons.length) notFound();
  const words = lessons.reduce((n, l) => n + l.words.length, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd
        graph={[
          {
            "@type": "Course",
            name: `${language.name} for beginners`,
            description: `${lessons.length} short lessons that teach ${words} everyday ${language.name} words, basic grammar and simple conversations.`,
            url: absolute(`/${lang}/lessons`),
            provider: ORGANIZATION,
            inLanguage: "en",
            about: { "@type": "Language", name: language.name, alternateName: lang },
            educationalLevel: "Beginner",
            isAccessibleForFree: true,
            hasPart: lessons.map((l, i) => ({ "@type": "LearningResource", position: i + 1, name: l.title, url: absolute(`/${lang}/lessons/${l.slug}`) })),
          },
          breadcrumbs([[`Learn ${language.name}`, landingHref(language)], ["Lessons", `/${lang}/lessons`]]),
        ]}
      />
      <header>
        <h1 className="font-display text-5xl uppercase leading-[0.9] text-ink sm:text-6xl">{language.name} lessons for beginners</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700">
          Start here if {language.name} is new to you. {lessons.length} lessons teach {words} everyday words, one simple rule at a time, and a short conversation to hear and read. Each takes 5 to 8
          minutes and ends with a quick test. The words you get right join your flashcards, so you keep them.
        </p>
        {language.script_name && (
          <p className="mt-3 text-base text-slate-700">
            Never seen {language.script_name === "Alphabet" ? "the letters" : language.script_name} before?{" "}
            <Link href={`/${lang}/alphabet`} className="font-bold text-brand-700 underline underline-offset-4">
              {language.script_name} guide
            </Link>
          </p>
        )}
      </header>
      <LessonPath lessons={lessonRefs(lang)} />
    </div>
  );
}
