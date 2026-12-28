import type { Metadata } from "next";
import { Dela_Gothic_One } from "next/font/google";
import { LandingPage } from "@/components/landing/chrome";
import { LanguageExplorer, type LanguageEntry } from "@/components/languages/language-explorer";
import { getActiveLanguages, getCardCount, getExams, getLanguages } from "@/lib/content";
import { getLessons } from "@/lib/lessons";
import { pageMeta } from "@/lib/seo";
import type { Language } from "@/lib/types";

// Poster lettering for the Japanese and Chinese names.
const cjkDisplay = Dela_Gothic_One({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const names = new Intl.ListFormat("en-GB", { type: "conjunction" }).format((await getActiveLanguages()).map((l) => l.name));
  return pageMeta({
    title: "Languages you can learn free",
    description: `Find your language: ${names}. Each has free beginner lessons, flashcards with audio, games and exam practice. No account needed.`,
    path: "/languages",
  });
}

async function entry(l: Language): Promise<LanguageEntry> {
  if (!l.is_active) return { ...l, exam: null, facts: [] };
  const [cards, exams] = await Promise.all([getCardCount(l.code), getExams(l.code)]);
  const exam = exams[0]?.name ?? null;
  const lessons = getLessons(l.code).length;
  const facts = [lessons > 0 && `${lessons} lessons`, `${cards.toLocaleString("en-US")} cards`, "Games", exam && `${exam} practice`];
  return { ...l, exam, facts: facts.filter((f) => typeof f === "string") };
}

export default async function LanguagesPage() {
  const languages = await getLanguages();
  const entries = await Promise.all(languages.map(entry));
  return (
    <div className={cjkDisplay.variable}>
      <LandingPage
        nav={[
          ["/languages", "Languages"],
          ["/#learn", "Learn"],
          ["/#remember", "Remember"],
          ["/#play", "Play"],
        ]}
        languages={languages}
        target={languages.filter((l) => l.is_active)}
      >
        <section className="px-1 pb-10 pt-10 sm:px-4 sm:pt-14">
          <h1 className="font-display text-balance text-center text-[clamp(3.2rem,12vw,7rem)] uppercase leading-[0.88]">Find your language</h1>
          <p className="mx-auto mb-7 mt-4 max-w-lg text-balance text-center text-lg font-medium leading-snug">Look around first, or start with the first lesson right away.</p>
          <LanguageExplorer languages={entries} />
        </section>
      </LandingPage>
    </div>
  );
}
