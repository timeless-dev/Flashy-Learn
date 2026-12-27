import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lessons/lesson-player";
import { SessionSkeleton } from "@/components/session-ui";
import { getLesson, getLessonWords } from "@/lib/lessons";
import { NO_INDEX } from "@/lib/seo";

type Props = PageProps<"/[lang]/lessons/[slug]/start">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  return { title: getLesson(lang, slug)?.lesson.title ?? "Lesson", robots: NO_INDEX };
}

export default function StartLessonPage({ params }: Props) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<Props, "params">) {
  const { lang, slug } = await params;
  const found = getLesson(lang, slug);
  if (!found) notFound();
  const { lesson, n, next } = found;
  const cards = await getLessonWords(lang, [slug]);
  return <LessonPlayer key={slug} lesson={lesson} n={n} cards={cards} next={next && { slug: next.slug, title: next.title }} />;
}
