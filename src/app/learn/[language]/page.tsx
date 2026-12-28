import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Dela_Gothic_One, ZCOOL_QingKe_HuangYou } from "next/font/google";
import { notFound } from "next/navigation";
import { MemoryArt } from "@/components/games/memory-art";
import { LandingPage } from "@/components/landing/chrome";
import { ContinueCta } from "@/components/landing/continue-cta";
import { Goodbye } from "@/components/landing/goodbye";
import { PosterHero } from "@/components/landing/hero";
import { landingFor } from "@/components/landing/languages";
import { FRIENDS } from "@/components/landing/languages/friends";
import { LevelStairs } from "@/components/landing/level-stairs";
import { PlayArea } from "@/components/landing/play-area";
import { SwipeDeck } from "@/components/landing/swipe-deck";
import { buttonVariants } from "@/components/ui/button";
import { color } from "@/lib/colors";
import { getActiveLanguages, getCardCount, getExams, getLanguages, getLevels, getTopics } from "@/lib/content";
import { landingHref, landingSlug } from "@/lib/landing";
import { getLessons, unitRefs } from "@/lib/lessons";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

/** Topic colours that are the same paint as a section under another name: such a topic would vanish on it. */
const POP: Record<string, string> = { "bg-lemon": "bg-pop-amber", "bg-tangerine": "bg-pop-orange", "bg-candy": "bg-pop-pink" };

// Poster lettering for scripts the headline font doesn't have. Browsers fetch only the pieces a page shows.
const kanaDisplay = Dela_Gothic_One({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });
const hanziDisplay = ZCOOL_QingKe_HuangYou({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });
const FONTS: Record<string, string> = { ja: kanaDisplay.variable, zh: hanziDisplay.variable };

// The language decides the whole page, and unknown ones 404, so the param is needed up front.
export const instant = false;

export async function generateStaticParams() {
  const langs = await getActiveLanguages();
  // Cache Components needs at least one param to validate the route at build time.
  return langs.length ? langs.map((l) => ({ language: landingSlug(l) })) : [{ language: "korean" }];
}

async function find(slug: string) {
  return (await getActiveLanguages()).find((l) => landingSlug(l) === slug);
}

export async function generateMetadata({ params }: PageProps<"/learn/[language]">): Promise<Metadata> {
  const language = await find((await params).language);
  if (!language) return {};
  return pageMeta({
    title: `Learn ${language.name} free: lessons and flashcards`,
    description: `Learn ${language.name} online for free: ${getLessons(language.code).length} beginner lessons, vocabulary with audio, flashcards that remember for you, quizzes and exam practice. No account needed.`,
    path: landingHref(language),
  });
}

export default async function LanguageLandingPage({ params }: PageProps<"/learn/[language]">) {
  const language = await find((await params).language);
  if (!language) notFound();
  const { code, tts_locale: locale } = language;
  const [languages, cards, levels, topics, exams] = await Promise.all([getLanguages(), getCardCount(code), getLevels(code), getTopics(code), getExams(code)]);
  const { paint, hero, play, ladder, round, goodbye } = landingFor(code);
  const lessons = getLessons(code);
  // A long course shows its units, a short one its lessons.
  const units = unitRefs(code);
  const steps = units.length ? units.map((u) => ({ href: `/${code}/lessons#${u.id}`, label: u.title })) : lessons.map((l) => ({ href: `/${code}/lessons/${l.slug}`, label: l.title }));
  const topicsPaint = paint?.topics ?? "bg-lemon";
  const Mascot = FRIENDS[code]?.Art;
  const cta = <ContinueCta languages={[language]} />;
  const nav: [string, string][] = [
    ...(lessons.length ? [["#lessons", "Lessons"] as [string, string]] : []),
    ...(topics.length ? [["#topics", "Topics"] as [string, string]] : []),
    ...(levels.length ? [["#levels", exams[0]?.name ?? "Levels"] as [string, string]] : []),
    [`/${code}/games`, "Games"],
    ["/languages", "All languages"],
  ];

  const stairs = levels.length > 0 && (
    <div id="levels" className={cn("relative px-4 pb-5 pt-24 sm:px-8 sm:pb-8 sm:pt-32", play && "mt-16 sm:mt-20")}>
      {/* the hill: a wide ellipse whose top edge arcs across the poster */}
      <div className={`bg-grid absolute inset-y-0 -left-[12%] -right-[12%] ${paint?.hill ?? "bg-tangerine"} ${play ? "rounded-t-[50%_16rem] sm:rounded-t-[50%_22rem]" : ""}`} />
      <div className="relative mx-auto max-w-5xl">
        <h2 className="font-display text-center text-[clamp(3.6rem,16vw,11rem)] uppercase leading-[0.86]">{ladder?.title ?? "Climb the levels"}</h2>
        <p className="mx-auto text-balance mb-8 mt-5 max-w-md text-center text-lg font-medium leading-snug">
          {ladder?.text ?? "Words are filed by level, so you always know what comes next. Pick a step."}
        </p>
        <LevelStairs
          lang={code}
          levels={levels}
          examName={exams[0]?.name}
          script={ladder?.script && language.script_name ? { name: language.script_name, ...ladder.script } : undefined}
          mascot={ladder?.mascot ?? (Mascot && <Mascot className="die-cut w-full" />)}
        />
      </div>
    </div>
  );

  return (
    <LandingPage nav={nav} languages={languages} target={[language]} study={code} className={cn("font-sans", FONTS[code])}>
      <PosterHero
        locale={locale}
        className={paint?.hero ?? "bg-tomato text-cream"}
        title={
          hero?.title ?? (
            <>
              {language.name}
              <br /> that sticks
            </>
          )
        }
        sticker={hero?.sticker}
        blurb={hero?.blurb(cards) ?? language.tagline}
        cards={hero?.cards}
        cta={cta}
      />

      {lessons.length > 0 && (
        <section id="lessons" className="poster bg-pop-sky px-5 py-14 text-ink sm:px-10 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-4xl">
            <h2 className="font-display text-center text-[clamp(3.4rem,13vw,8rem)] uppercase leading-[0.88]">Start from zero</h2>
            <p className="mx-auto mt-5 max-w-lg text-balance text-center text-lg font-medium leading-snug">
              {units.length
                ? `${lessons.length} ${language.name} lessons in ${units.length} units, from the first letter to telling your own story. Read a little, try it, read on.`
                : `${lessons.length} short ${language.name} lessons for beginners. Each has a few words, one simple rule, a conversation and a test.`}
            </p>
            <ol className="mt-8 grid gap-2.5 sm:grid-cols-2">
              {steps.map(({ href, label }, i) => (
                <li key={href}>
                  <Link href={href} className="flex h-full items-center gap-3 rounded-3xl bg-cream p-3 pr-5 font-bold leading-snug transition hover:-rotate-1 hover:bg-card">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lemon font-display text-2xl leading-none">{i + 1}</span>
                    {label}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {play ? (
        <PlayArea id="play" locale={locale} className={paint?.play ?? "bg-candy"} tidyClassName="bottom-auto top-5">
          <div className="px-4 pt-14 sm:px-8 sm:pt-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-[clamp(3.4rem,14vw,8rem)] uppercase leading-[0.88]">{play.title}</h2>
              <p className="mx-auto mt-5 max-w-md text-lg font-medium leading-snug">{play.text}</p>
            </div>
            <div className="mx-auto mb-10 mt-8 flex max-w-xl flex-wrap items-center justify-center gap-5 xl:contents">{play.stickers}</div>
            <div className="xl:mt-10">{play.toy}</div>
          </div>
          {stairs}
        </PlayArea>
      ) : (
        stairs && <section className="poster">{stairs}</section>
      )}

      {round && (
        <section id="round" className={cn("poster grid items-center gap-12 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-2 lg:px-16", paint?.round ?? "bg-leaf")}>
          <div className="text-center lg:text-left">
            <h2 className="font-display text-[clamp(3.6rem,15vw,10rem)] uppercase leading-[0.86]">Play a round</h2>
            <p className="mx-auto mt-6 max-w-md text-balance text-lg font-medium leading-snug lg:mx-0">
              Say the meaning out loud, flip, then swipe right if you knew it and left if you didn’t. Missed ones come back.
            </p>
          </div>
          <SwipeDeck cards={round} locale={locale} href={`/${code}`} />
        </section>
      )}

      {topics.length > 0 && (
        <section id="topics" className={cn("poster py-8 sm:py-10", topicsPaint)}>
          <h2 className="font-display text-balance px-5 text-center text-4xl uppercase leading-none sm:text-5xl">{topics.length} topics to pick from</h2>
          <div className="scrollbar-none mt-6 overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
            <div className="flex w-max animate-marquee focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]">
              {[false, true].map((copy) => (
                <ul key={String(copy)} aria-hidden={copy} className="flex gap-3 pr-3">
                  {topics.map((t) => (
                    <li key={t.slug}>
                      <Link
                        href={`/${code}/topics/${t.slug}`}
                        tabIndex={copy ? -1 : undefined}
                        className={cn(
                          "flex h-16 items-center gap-3 whitespace-nowrap rounded-full pl-4 pr-6 transition hover:-rotate-2 hover:scale-105",
                          color(t.color).pop.startsWith(POP[topicsPaint] ?? topicsPaint) ? "bg-cream" : color(t.color).pop,
                        )}
                      >
                        <span className="text-3xl">{t.icon ?? "📚"}</span>
                        <span className="font-display text-2xl uppercase leading-none">{t.name}</span>
                        <span lang={locale} className="font-kr text-sm font-bold">
                          {t.native_name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="games" className="poster grid items-center gap-8 bg-pop-teal px-5 py-14 text-ink sm:px-10 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-16">
        <div className="text-center lg:text-left">
          <h2 className="font-display text-[clamp(3.4rem,13vw,8rem)] uppercase leading-[0.86]">Then play</h2>
          <p className="mx-auto mt-6 max-w-md text-balance text-lg font-medium leading-snug lg:mx-0">Games make you quick with the words you know. Memory is ready to play, and more games are on the way.</p>
          <Link href={`/${code}/games`} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-7" })}>
            Go to {language.name} games <ArrowRight className="size-5" />
          </Link>
        </div>
        <MemoryArt lang={code} term={FRIENDS[code]?.hello ?? language.native_name} meaning={FRIENDS[code] ? "Hello" : language.name} className="mx-auto w-full max-w-lg" />
      </section>

      <Goodbye
        title={goodbye?.title ?? "See you soon"}
        showTitle={!goodbye}
        letters={goodbye?.letters ?? []}
        letterClassName={goodbye?.letterClassName}
        say={goodbye?.say}
        meaning={goodbye?.meaning}
        locale={locale}
        line={goodbye?.line ?? "A little every day."}
        cta={cta}
      />
    </LandingPage>
  );
}
