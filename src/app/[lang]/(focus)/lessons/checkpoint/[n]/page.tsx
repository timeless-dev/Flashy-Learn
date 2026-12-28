import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lessons/lesson-player";
import { SessionSkeleton } from "@/components/session-ui";
import { checkpointLessons, getLessonWords, getLessons, unitRefs } from "@/lib/lessons";
import { CHECKPOINT_EVERY } from "@/lib/lessons/links";
import { NO_INDEX } from "@/lib/seo";

type Props = PageProps<"/[lang]/lessons/checkpoint/[n]">;

export const metadata: Metadata = { title: "Checkpoint", robots: NO_INDEX };

export default function CheckpointPage({ params }: Props) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<Props, "params">) {
  const { lang, n: param } = await params;
  const n = Number(param);
  const lessons = checkpointLessons(lang, n);
  if (!lessons.length) notFound();
  const from = (n - 1) * CHECKPOINT_EVERY + 1;
  const unit = unitRefs(lang)[n - 1];
  const name = unit ? { title: `Unit ${n} checkpoint`, heading: unit.title } : { title: `Checkpoint: lessons ${from}–${from + lessons.length - 1}`, heading: `Lessons ${from} to ${from + lessons.length - 1}` };
  const next = getLessons(lang)[n * CHECKPOINT_EVERY];
  const cards = await getLessonWords(lang, lessons.map((l) => l.slug));
  return (
    <LessonPlayer key={n} cards={cards} checkpoint={{ id: unit?.id ?? n, ...name, lessons, next: next ? { slug: next.slug, title: next.title } : null }} />
  );
}
