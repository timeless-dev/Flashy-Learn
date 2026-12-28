import { ArrowLeft, ArrowRight, Check, Play, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AudioButton } from "@/components/audio-button";
import { JsonLd } from "@/components/json-ld";
import { GrammarTable } from "@/components/lessons/grammar-table";
import { LetterList, SoundGrid } from "@/components/lessons/letters";
import { SentenceParts } from "@/components/lessons/sentence-parts";
import { DeckSkeleton } from "@/components/page-skeletons";
import { ScriptText } from "@/components/script-text";
import { buttonVariants } from "@/components/ui/button";
import { getLanguage, getTopics } from "@/lib/content";
import { getLesson, getLessons, getLessonWords } from "@/lib/lessons";
import { areCharacters, areLatin } from "@/lib/lessons/parts";
import { type LessonExample, lessonMinutes } from "@/lib/lessons/types";
import { breadcrumbs, ORGANIZATION, pageMeta } from "@/lib/seo";
import { absolute } from "@/lib/site";
import { spokenTerm, titleSize } from "@/lib/study-text";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/lessons/[slug]">;

export function generateStaticParams({ params }: { params: { lang: string } }) {
  const lessons = getLessons(params.lang);
  return lessons.length ? lessons.map((l) => ({ slug: l.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const [language, found] = [await getLanguage(lang), getLesson(lang, slug)];
  if (!language || !found) return { title: "Lesson" };
  return pageMeta({ title: lessonTitle(found.lesson.title, language.name, found.no), description: found.lesson.description, path: `/${lang}/lessons/${slug}` });
}

export default function LessonPage({ params }: Props) {
  return (
    <Suspense fallback={<DeckSkeleton />}>
      <LessonArticle params={params} />
    </Suspense>
  );
}

/** Says the language once: some lesson titles already name it. */
const lessonTitle = (title: string, language: string, no: string) => (title.includes(language) ? `${title} (lesson ${no})` : `${title}: ${language} lesson ${no}`);

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="font-display text-3xl uppercase leading-none text-ink sm:text-4xl">{children}</h2>;

function Sentence({ lang, line, who }: { lang: string; line: LessonExample; who?: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {who && <p className="mb-0.5 text-xs font-bold text-slate-600">{who}</p>}
        <p lang={lang} className="font-kr text-lg font-bold leading-snug text-ink"><ScriptText text={line.text} /></p>
        {line.roman && <p className="mt-0.5 text-sm italic text-slate-600">{line.roman}</p>}
        <p className="mt-0.5 text-sm text-slate-700">{line.translation}</p>
      </div>
      <AudioButton text={line.text} />
    </div>
  );
}

async function LessonArticle({ params }: Pick<Props, "params">) {
  const { lang, slug } = await params;
  const found = getLesson(lang, slug);
  const [language, words, topics] = await Promise.all([getLanguage(lang), getLessonWords(lang, [slug]), getTopics(lang)]);
  if (!language || !found) notFound();
  const { lesson, no, previous, next } = found;
  const { grammar, dialogue, sentence, letters, sounds, grow, mistakes, story } = lesson;
  const minutes = lessonMinutes(lesson);
  const path = `/${lang}/lessons/${slug}`;
  const start = (
    <Link href={`${path}/start`} className={cn(buttonVariants({ size: "xl", variant: "dark" }), "max-sm:px-5")}>
      <Play className="size-4 fill-current" /> Start the interactive lesson
    </Link>
  );
  // The topics most of this lesson's words belong to.
  const count = new Map<string, number>();
  for (const w of words) for (const t of w.topic_slugs) count.set(t, (count.get(t) ?? 0) + 1);
  const related = topics.filter((t) => count.has(t.slug)).sort((a, b) => count.get(b.slug)! - count.get(a.slug)!).slice(0, 3);

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <JsonLd
        graph={[
          {
            "@type": "LearningResource",
            name: lessonTitle(lesson.title, language.name, no),
            description: lesson.description,
            url: absolute(path),
            inLanguage: "en",
            about: { "@type": "Language", name: language.name, alternateName: lang },
            learningResourceType: "Lesson",
            educationalLevel: "Beginner",
            teaches: lesson.goal,
            timeRequired: `PT${minutes.split("–")[1]}M`,
            isAccessibleForFree: true,
            provider: ORGANIZATION,
            isPartOf: { "@type": "Course", name: `${language.name} for beginners`, description: `Short lessons for people who are new to ${language.name}.`, provider: ORGANIZATION, url: absolute(`/${lang}/lessons`) },
          },
          breadcrumbs([[`${language.name} lessons`, `/${lang}/lessons`], [lesson.title, path]]),
        ]}
      />
      <header className="rounded-[2rem] bg-pop-sky p-6 text-ink sm:p-10">
        <Link href={`/${lang}/lessons`} className="inline-flex min-h-8 items-center gap-1.5 text-sm font-bold hover:underline">
          <ArrowLeft className="size-4" /> All {language.name} lessons
        </Link>
        <p className="mt-4 text-sm font-bold">
          {language.name} lesson {no}
        </p>
        <h1 className={cn("mt-1 text-balance font-display uppercase leading-[0.9]", titleSize(lesson.title))}>{lesson.title}</h1>
        <p className="mt-4 max-w-xl text-lg font-medium leading-snug">{lesson.goal}</p>
        <div className="mt-6">{start}</div>
      </header>

      <p className="font-kr text-lg leading-relaxed text-slate-700">{lesson.intro}</p>

      {sentence && (
        <section className="space-y-4">
          <H2>Start with a sentence</H2>
          <p className="text-base text-slate-700">Tap each piece to see what it does. The yellow ones are what this lesson is about.</p>
          <SentenceParts sentence={sentence} />
        </section>
      )}

      {letters && (
        <section className="space-y-4">
          <H2>{areCharacters(letters) ? "New characters" : areLatin(letters) ? "How it sounds" : "New letters"}</H2>
          <LetterList letters={letters} />
          {sounds && (
            <>
              <p className="text-base text-slate-700">Read each one first, then tap it to hear if you were right.</p>
              <SoundGrid sounds={sounds} />
            </>
          )}
        </section>
      )}

      <section className="space-y-4">
        <H2>Words in this lesson</H2>
        <ul className="divide-y divide-slate-100 rounded-3xl bg-card">
          {words.map((w) => (
            <li key={w.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <h3 className="flex flex-wrap items-baseline gap-x-2">
                  <span lang={lang} className="font-kr text-xl font-bold text-ink">{w.term}</span>
                  {w.romanization && <span lang={language.has_romanization ? undefined : lang} className="text-sm font-normal italic text-slate-600">{w.romanization}</span>}
                </h3>
                <p className="text-base text-slate-800">{w.meaning}</p>
                {w.example && (
                  <p className="mt-1.5 text-sm text-slate-600">
                    <span lang={lang} className="font-kr font-medium text-ink">{w.example}</span> {w.example_translation}
                  </p>
                )}
              </div>
              <AudioButton text={spokenTerm(w, lang)} audioUrl={w.audio_url} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <H2>{grammar.title}</H2>
        <p className="font-kr rounded-3xl bg-lemon p-4 text-center text-lg font-bold leading-snug text-ink">{grammar.pattern}</p>
        <div className="font-kr space-y-3 text-base leading-relaxed text-slate-700">
          {grammar.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        {grammar.table && <GrammarTable table={grammar.table} />}
        <ul className="grid gap-2.5">
          {grammar.examples.map((e) => (
            <li key={e.text} className="rounded-3xl bg-card p-4">
              <Sentence lang={lang} line={e} />
            </li>
          ))}
        </ul>
        <p className="font-kr rounded-2xl bg-pop-sky/40 p-4 text-sm font-medium leading-relaxed text-ink">
          <b>Remember:</b> {grammar.tip}
        </p>
      </section>

      {grow && (
        <section className="space-y-4">
          <H2>Make it longer</H2>
          <ol className="grid gap-2.5">
            {grow.map((g) => (
              <li key={g.text} className="rounded-3xl bg-card p-4">
                <Sentence lang={lang} line={g} />
                <p className="font-kr mt-2 border-t border-slate-100 pt-2 text-sm leading-relaxed text-slate-700">{g.note}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {mistakes && (
        <section className="space-y-4">
          <H2>Easy to get wrong</H2>
          <ul className="grid gap-2.5">
            {mistakes.map((m) => (
              <li key={m.en} className="rounded-3xl bg-card p-4 text-slate-700">
                <p className="text-sm">{m.en}</p>
                <p className="font-kr mt-1.5 flex items-start gap-2 text-lg leading-snug">
                  <X className="mt-1 size-4 shrink-0 text-tomato" aria-label="Wrong" /> <s lang={lang}><ScriptText text={m.wrong} /></s>
                </p>
                <p className="font-kr mt-1 flex items-start gap-2 text-lg font-bold leading-snug text-ink">
                  <Check className="mt-1 size-4 shrink-0" strokeWidth={3} aria-label="Right" /> <span lang={lang}><ScriptText text={m.right} /></span>
                </p>
                <p className="font-kr mt-1.5 text-sm leading-relaxed">{m.why}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {dialogue && (
        <section className="space-y-4">
          <H2>Conversation</H2>
          <p className="font-kr text-base text-slate-700">{dialogue.scene}</p>
          <ul className="grid gap-4 rounded-3xl bg-card p-5">
            {dialogue.lines.map((l, i) => (
              <li key={i}>
                <Sentence lang={lang} line={l} who={l.who} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {story && (
        <section className="space-y-4">
          <H2>Read a story: {story.title}</H2>
          <ul className="grid gap-4 rounded-3xl bg-card p-5">
            {story.lines.map((l, i) => (
              <li key={i}>
                <Sentence lang={lang} line={l} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <H2>Good to know</H2>
        <p className="font-kr text-base leading-relaxed text-slate-700">{lesson.culture}</p>
      </section>

      <section className="rounded-[2rem] bg-leaf p-6 text-ink sm:p-8">
        <h2 className="font-display text-3xl uppercase leading-none sm:text-4xl">Now try it yourself</h2>
        <p className="mt-3 max-w-xl text-base font-medium leading-snug">Practise these words, build {letters ? "words from letters" : "your own sentences"} and take a short test. It takes {minutes} minutes and needs no account.</p>
        <div className="mt-5">{start}</div>
      </section>

      <nav aria-label="More lessons" className="grid gap-3 sm:grid-cols-2">
        {previous && (
          <Link href={`/${lang}/lessons/${previous.slug}`} className="rounded-3xl border-2 border-transparent bg-card p-4 hover:border-ink">
            <span className="flex items-center gap-1 text-xs font-bold text-slate-600"><ArrowLeft className="size-3.5" /> Lesson {previous.no}</span>
            <span className="mt-1 block font-bold text-ink">{previous.title}</span>
          </Link>
        )}
        {next && (
          <Link href={`/${lang}/lessons/${next.slug}`} className="rounded-3xl border-2 border-transparent bg-card p-4 hover:border-ink sm:col-start-2 sm:text-right">
            <span className="flex items-center gap-1 text-xs font-bold text-slate-600 sm:justify-end">Lesson {next.no} <ArrowRight className="size-3.5" /></span>
            <span className="mt-1 block font-bold text-ink">{next.title}</span>
          </Link>
        )}
      </nav>

      {related.length > 0 && (
        <p className="text-sm text-slate-700">
          More words like these:{" "}
          {related.map((t, i) => (
            <span key={t.slug}>
              {i > 0 && ", "}
              <Link href={`/${lang}/topics/${t.slug}`} className="font-bold text-brand-700 underline underline-offset-4">
                {language.name} {t.name.toLowerCase()} vocabulary
              </Link>
            </span>
          ))}
        </p>
      )}
    </article>
  );
}
