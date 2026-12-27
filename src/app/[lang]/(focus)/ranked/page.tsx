import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RankedSession } from "@/components/ranked/ranked-session";
import { SessionSkeleton } from "@/components/session-ui";
import { getLanguage } from "@/lib/content";
import { NO_INDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Ranked exam", robots: NO_INDEX };

export default function RankedPage({ params }: PageProps<"/[lang]/ranked">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<PageProps<"/[lang]/ranked">, "params">) {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language) notFound();
  return <RankedSession language={language} />;
}
