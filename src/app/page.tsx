import { Brain, Ear, Search, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import { Dela_Gothic_One } from "next/font/google";
import Link from "next/link";
import { MODE_ICONS } from "@/components/dashboard/mode-icons";
import { MoreGames } from "@/components/games/more-games";
import { LandingPage } from "@/components/landing/chrome";
import { ContinueCta } from "@/components/landing/continue-cta";
import { FadingWord } from "@/components/landing/fading-word";
import { Goodbye } from "@/components/landing/goodbye";
import { PosterHero } from "@/components/landing/hero";
import { FRIENDS } from "@/components/landing/languages/friends";
import { LessonTaster } from "@/components/landing/lesson-taster";
import { MemoryTeaser } from "@/components/landing/memory-teaser";
import { WordSticker } from "@/components/landing/play-area";
import { TasterLanguages, Tasters } from "@/components/landing/tasters";
import { buttonVariants } from "@/components/ui/button";
import { color } from "@/lib/colors";
import { getLanguages } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { MODES } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { JsonLd } from "@/components/json-ld";
import { OctopusWithCards } from "@/components/art/octopus";
import { getLessons, getLessonWords } from "@/lib/lessons";
import { lessonTaster } from "@/lib/lessons/taster";
import { pageMeta, siteGraph } from "@/lib/seo";
import { OFFER, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

// Poster lettering for the Japanese and Chinese greetings. Only this page needs it.
const cjkDisplay = Dela_Gothic_One({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });

export const metadata: Metadata = pageMeta({
  title: "Learn Korean, Japanese, Chinese, Spanish or German free",
  description: "Learn with free beginner lessons, remember with flashcards and play with the words you know, in five languages. Quizzes and exam practice too. No account needed.",
  path: "/",
});

const STEPS = [
  { title: "Get a card", body: "Words you get right in a lesson become flashcards by themselves. Or pick your own, by topic or exam level.", look: "bg-lemon -rotate-1" },
  { title: "Pull it back", body: "Say the answer before you flip. Then tell Wordopus how hard it was: again, hard, good or easy.", look: "bg-cream rotate-1" },
  { title: "See it in time", body: "Easy words wait for weeks. Tricky ones return within minutes. You only review what is about to slip.", look: "bg-candy -rotate-1" },
];

const SCIENCE = [
  { icon: Brain, title: "You answer first", body: "Pulling a word out of memory strengthens it far more than reading it again.", look: "bg-lemon -rotate-1" },
  { icon: Ear, title: "You hear every word", body: "Sound, spelling and meaning are learned together, so listening doesn’t lag behind reading.", look: "bg-leaf rotate-1" },
  { icon: Undo2, title: "Mistakes lead somewhere", body: "Miss a word in a quiz or in Match pairs, and you’re shown the lesson that teaches it, if there is one.", look: "bg-candy -rotate-1" },
];

/** Flashcards have their own section; these are the other ways to practise. */
const TESTS = MODES.filter((m) => m.id !== "flashcards");

/** Languages on this page. The rest are on /languages. */
const SHOWN = 10;

const list = (names: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);

/** Short answers for someone, or an AI assistant, who has never heard of the site. */
function about(open: Language[]): [question: string, answer: string][] {
  const lessons = open.reduce((n, l) => n + getLessons(l.code).length, 0);
  return [
    ["What do I get?", `${SITE_NAME} is a website for learning a new language in three ways. Short lessons teach you words and how to use them, flashcards bring them back in time, and games make you quick with them. Memory is ready to play, and more games are on the way. Quizzes, matching and exam practice show what stuck.`],
    ["Which languages can I learn?", `${list(open.map((l) => l.name))}, with ${lessons} beginner lessons in total and word lists by topic and by level.`],
    ["Is it free?", "Yes, and you can start without an account. Your progress is saved in your browser. A free account keeps it on all your devices."],
    ["How do the flashcards help?", `After each card you say how hard it was. ${SITE_NAME} uses that to choose when you see it again, so easy words wait and tricky ones come back sooner.`],
    ["Why an octopus?", "Its arms are covered in suckers, so whatever it picks up tends to stay picked up. We want your new words to do the same."],
  ];
}

function LanguageTile({ language: l }: { language: Language }) {
  const friend = FRIENDS[l.code];
  const lessons = getLessons(l.code).length;
  return (
    <li>
      <Link href={landingHref(l)} className={cn("group relative flex h-full min-h-44 flex-col overflow-hidden rounded-[2rem] p-5 transition duration-200 hover:-rotate-1 hover:scale-[1.02] sm:min-h-52", friend?.poster ?? "bg-tomato text-cream")}>
        <h3 className="font-display text-[2.1rem] uppercase leading-[0.88] sm:text-4xl">{l.name}</h3>
        <p lang={l.code} className="font-display mt-1.5 text-xl leading-none text-ink">
          {l.native_name}
        </p>
        {lessons > 0 && <p className="mt-auto max-w-[45%] pt-4 text-sm font-bold leading-tight text-ink">{lessons} lessons</p>}
        {friend && <friend.Art className="die-cut pointer-events-none absolute -bottom-3 -right-2 w-24 rotate-6 transition duration-300 group-hover:rotate-0 sm:w-28" />}
      </Link>
    </li>
  );
}

/** The first lesson of each language, to try on this page. A language whose words can't be shown is left out. */
async function getTasters(open: Language[]) {
  const all = await Promise.all(
    open.map(async (l) => {
      const lesson = getLessons(l.code)[0];
      return lesson && lessonTaster(l, lesson, await getLessonWords(l.code, [lesson.slug]));
    }),
  );
  return all.filter((t) => t && t.words.length > 1);
}

export default async function Home() {
  const languages = await getLanguages();
  const open = languages.filter((l) => l.is_active);
  const tasters = await getTasters(open);
  const friends = languages.flatMap((l) => (FRIENDS[l.code] ? [{ l, f: FRIENDS[l.code] }] : []));
  // Four greetings are cards in the opening poster; a fifth sits on the headline.
  const fifth = friends[4];
  const cta = <ContinueCta languages={open} pickHref="#languages" />;

  const page = (
    <div className={cjkDisplay.variable}>
      <JsonLd graph={siteGraph(open.map((l) => l.name))} />
      <LandingPage
        nav={[
          ["/languages", "Languages"],
          ...(tasters.length ? [["#learn", "Learn"] as [string, string]] : []),
          ["#remember", "Remember"],
          ["#play", "Play"],
        ]}
        languages={languages}
        target={open}
        pickHref="#languages"
      >
        <PosterHero
          className="bg-candy text-ink"
          kicker={OFFER}
          title={
            <>
              Words
              <br className="sm:hidden" /> that
              <br /> stick
            </>
          }
          sticker={
            fifth && (
              <WordSticker
                say={fifth.f.hello}
                locale={fifth.l.tts_locale}
                meaning={`${fifth.f.hello} is hello in ${fifth.l.name}`}
                className="absolute -right-10 top-[52%] w-16 sm:bottom-0 sm:right-1 sm:top-auto sm:w-28 lg:right-2 lg:w-32 xl:w-40"
                bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
              >
                <fifth.f.Art className="w-full" />
              </WordSticker>
            )
          }
          blurb={
            // narrower than the hero allows, or it slips under the cards beside it
            <span className="mx-auto block max-w-96">{`Learn ${list(open.map((l) => l.name))} with short lessons, remember it with flashcards and play with the words you know.`}</span>
          }
          cta={cta}
          cards={friends.map(({ l, f }) => ({
            term: f.hello,
            romanization: f.helloRoman,
            meaning: "Hello",
            label: l.name,
            locale: l.tts_locale,
            paint: f.paint,
            art: <f.Art className="w-28 sm:w-36" />,
          }))}
        />

        <section id="languages" className="px-1 py-12 sm:px-4 sm:py-16">
          <h2 className="font-display text-balance text-center text-[clamp(3.4rem,13vw,8rem)] uppercase leading-[0.88]">Pick a language</h2>
          {open.length > 0 && (
            <p className="mx-auto mt-5 max-w-lg text-balance text-center text-lg font-medium leading-snug">
              {list(open.map((l) => l.name))} {open.length === 1 ? "is" : "are"} ready to learn now.
            </p>
          )}
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {open.slice(0, SHOWN).map((l) => (
              <LanguageTile key={l.code} language={l} />
            ))}
          </ul>
          <p className="mt-7 text-center">
            <Link href="/languages" className={buttonVariants({ variant: "dark", size: "xl" })}>
              <Search className="size-5" /> See all languages
            </Link>
          </p>
        </section>

        {tasters.length > 0 && (
          <section id="learn" className="poster bg-pop-sky px-4 py-14 text-ink sm:px-10 sm:py-20 lg:px-16">
            <div className="mx-auto max-w-6xl">
              <h2 className="font-display text-center text-[clamp(4.2rem,18vw,11rem)] uppercase leading-[0.86]">Learn it</h2>
              <p className="mx-auto mt-6 max-w-lg text-balance text-center text-lg font-medium leading-snug">
                New to the language? Start here. Short lessons teach you a few words, one simple rule and how people really use them. Try a piece of the first one.
              </p>
              <TasterLanguages className="mb-8 mt-7 justify-center" />
              <LessonTaster />
            </div>
          </section>
        )}

        <section id="remember" className="poster bg-leaf px-4 py-14 sm:px-10 sm:py-20 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="text-center lg:text-left">
              <h2 className="font-display text-[clamp(3.6rem,15vw,9rem)] uppercase leading-[0.86] lg:text-[clamp(5rem,8.4vw,9rem)]">Remember it</h2>
              <p className="mx-auto mt-6 max-w-md text-lg font-medium leading-snug lg:mx-0">
                A new word starts slipping the moment you learn it. Flashcards catch it before it fades. Move through the month, review when it blurs, and see how much slower it fades after that.
              </p>
            </div>
            <FadingWord />
          </div>
          <ol className="mt-14 grid gap-4 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className={cn("flex gap-5 rounded-[1.75rem] p-6 text-ink", s.look)}>
                <span aria-hidden className="font-display text-7xl leading-[0.8]">
                  {i + 1}
                </span>
                <span>
                  <h3 className="font-display text-3xl uppercase leading-none">{s.title}</h3>
                  <p className="mt-2 font-medium leading-snug">{s.body}</p>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="play" className="poster bg-lemon px-4 py-14 text-ink sm:px-10 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-center text-[clamp(3.6rem,15vw,10rem)] uppercase leading-[0.86]">Play with it</h2>
            <p className="mx-auto mt-6 max-w-lg text-balance text-center text-lg font-medium leading-snug">
              Games make you quick with the words you know. They have a place of their own in every language.
            </p>
            {tasters.length > 0 && <TasterLanguages className="mt-7 justify-center" />}
            <div className="mt-8 grid gap-4">
              {tasters.length > 0 && <MemoryTeaser />}
              <MoreGames />
            </div>
          </div>
        </section>

        <section id="test" className="px-3 py-10 text-center sm:px-6 sm:py-14">
          <h2 className="font-display text-balance text-4xl uppercase leading-[0.92] sm:text-6xl">Then see what stuck</h2>
          <p className="mx-auto mt-4 max-w-lg text-balance text-lg font-medium leading-snug">Quizzes, matching and fill the blank ask about each word in a new way, and exam practice shows how you’d do on the real test.</p>
          <ul className="mx-auto mt-7 flex max-w-5xl flex-wrap justify-center gap-2.5 sm:gap-3">
            {TESTS.map((m) => {
              const Icon = MODE_ICONS[m.id];
              return (
                <li key={m.id} className={cn("flex items-center gap-2.5 rounded-full px-5 py-3 font-bold text-ink", color(m.color).pop)}>
                  <Icon className="size-5" strokeWidth={2.25} /> {m.title}
                </li>
              );
            })}
          </ul>
        </section>

        <section id="why" className="poster bg-ink px-5 py-14 text-cream sm:px-10 sm:py-20">
          <h2 className="font-display text-center text-[clamp(3.6rem,16vw,11rem)] uppercase leading-[0.86]">Why it sticks</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-5 lg:grid-cols-3">
            {SCIENCE.map(({ icon: Icon, title, body, look }) => (
              <div key={title} className={cn("rounded-[1.75rem] p-6 text-ink transition duration-300 hover:rotate-0", look)}>
                <Icon className="size-9" strokeWidth={2.25} />
                <h3 className="font-display mt-6 text-balance text-3xl uppercase leading-[0.95] sm:text-4xl">{title}</h3>
                <p className="mt-3 font-medium leading-snug">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className="poster grid items-center gap-10 bg-tangerine px-5 py-14 text-ink sm:px-10 sm:py-20 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:px-16">
          <div className="text-center">
            <h2 className="font-display text-[clamp(3.4rem,13vw,7rem)] uppercase leading-[0.88]">What is {SITE_NAME}?</h2>
            <OctopusWithCards className="mx-auto mt-8 w-56 sm:w-72 lg:w-full lg:max-w-sm" />
          </div>
          <dl className="grid gap-3 sm:gap-4">
            {about(open).map(([question, answer]) => (
              <div key={question} className="rounded-[1.75rem] bg-cream p-6">
                <dt className="font-display text-3xl uppercase leading-none">{question}</dt>
                <dd className="mt-3 font-medium leading-snug">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Goodbye
          title="See you tomorrow"
          showTitle
          letterClassName="text-5xl sm:text-7xl"
          letters={friends.map(({ l, f }, i) => ({
            text: f.bye,
            meaning: f.byeMeaning,
            locale: l.tts_locale,
            paint: ["text-lemon", "text-candy", "text-ink", "text-cream"][i % 4],
            rotate: [-6, 4, -3, 6][i % 4],
          }))}
          line="A little every day is all it takes."
          cta={cta}
        />
      </LandingPage>
    </div>
  );
  return <Tasters tasters={tasters}>{page}</Tasters>;
}
